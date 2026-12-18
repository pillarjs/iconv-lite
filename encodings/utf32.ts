import type { Backend, WebIconv, EncodeOptions, DecodeOptions, DecoderStream } from "../lib/iconv.js"
/**
 * UTF-32LE / UTF-32BE / UTF-32 (auto) codecs.
 *
 * Browser-native: the conversion uses only plain Uint8Array byte I/O, never the Node Buffer (the
 * backend is touched only for the encoder's final "bytes -> result" step, so encoding keeps returning
 * a Buffer in Node, like the utf16 codec). There is no TextDecoder for UTF-32 (the WHATWG Encoding
 * Standard dropped it), so the code unit <-> UTF-16 conversion is done by hand here.
 *
 * Unlike UTF-8 (RFC 3629) and UTF-16 (RFC 2781), UTF-32 has no dedicated IETF RFC. It is defined by
 * The Unicode Standard, Chapter 3: the encoding form in Section 3.9 (definition D90, each Unicode
 * scalar value <-> one 32-bit code unit) and the byte-order serialization in Section 3.10 (D99 UTF-32,
 * D100 UTF-32BE, D101 UTF-32LE); also ISO/IEC 10646 (UCS-4). (The former UAX #19 has been retired into
 * the core standard.) Conformance: a UTF-32 code unit must be a Unicode scalar value (definition D76),
 * i.e. 0..0x10FFFF EXCLUDING the surrogate range 0xD800..0xDFFF (surrogate code points are not scalar
 * values, so they cannot appear in UTF-32). On decode, any other value - a surrogate code point, a
 * value above 0x10FFFF, or a truncated trailing code unit - is replaced with the bad-char (U+FFFD by
 * default), or throws with { fatal: true }. On encode, a lone (unpaired) surrogate in the input is
 * replaced with U+FFFD so the output is always well-formed UTF-32.
 *
 * @see https://www.unicode.org/versions/latest/core-spec/chapter-3/ (The Unicode Standard, ch. 3: Sections 3.9 and 3.10)
 * @see https://unicode.org/faq/utf_bom#utf32-7
 */

import { TextEncoderWithHandler, isUnicodeScalar } from "../lib/encoding-handler.js"
import { getDefaultCharUnicode, replaceDecodeErrors } from "../lib/decoding.js"
import { BOM_BYTES } from "../lib/bom-handling.js"

function createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>, isLE: boolean) {
  const encoder = new Utf32Encoder(iconv.backend, isLE)
  return typeof options?.invalidCharHandler === "function"
    ? new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, isLE ? "utf32le" : "utf32be", isUnicodeScalar, "\uFFFD")
    : encoder
}

/** Unicode replacement character, emitted by the encoder for ill-formed input. */
const REPLACEMENT = 0xFFFD
/** U+FFFD byte-swapped, for big-endian output through a little-endian Uint32Array view. */
const REPLACEMENT_SWAPPED = 0xFDFF0000
const UTF32LE_BOM = [0xFF, 0xFE, 0x00, 0x00] as const
const UTF32BE_BOM = [0x00, 0x00, 0xFE, 0xFF] as const

/**
 * Decoded UTF-16 units of one write() of up to this many units go to a scratch buffer shared by all
 * decoders. Allocating a typed array over 64 bytes takes V8 longer than decoding a short input.
 * Sharing is safe: write() is synchronous and copies the units into a string before it returns.
 */
const SHARED_UNITS = 8192
let sharedUnits: Uint16Array | undefined

/** UTF-32LE codec. */
class Utf32LECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) { return createEncoder(options, iconv, true) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) { return new Utf32Decoder(true, options, iconv.backend) }
  get bomAware () { return true }
}

/** UTF-32BE codec. */
class Utf32BECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) { return createEncoder(options, iconv, false) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) { return new Utf32Decoder(false, options, iconv.backend) }
  get bomAware () { return true }
}

/**
 * UTF-32 encoder. Applies the UTF-32 encoding form (Unicode Standard, Section 3.9, definition D90:
 * each Unicode scalar value -> one 32-bit code unit). The input is UTF-16, so per code unit:
 *  1. A high surrogate followed by a low surrogate is combined into its supplementary scalar value.
 *  2. A lone (unpaired) surrogate is not a scalar value (definition D76), so it is replaced with
 *     U+FFFD, keeping the output well-formed UTF-32.
 *  3. Any other code unit is already a scalar value and is written unchanged.
 * Each scalar value is written as one 32-bit code unit (little-endian; big-endian is byte-swapped at
 * the end). Stateful across writes: a high surrogate at the end of one write() is held for the next.
 */
class Utf32Encoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare isLE: boolean
  declare highSurrogate: number

  /**
   * @param {object} backend The iconv-lite backend (bytesToResult turns bytes into a Buffer/Uint8Array).
   * @param {boolean} isLE Little-endian when true.
   */
  constructor (backend: Backend<Bytes>, isLE: boolean) {
    this.backend = backend
    this.isLE = isLE
    this.highSurrogate = 0
  }

  /**
   * @param {string} str
   * @returns {Buffer|Uint8Array}
   */
  write (str: string) {
    const length = str.length
    // Worst case is one code point per code unit, plus one for a high surrogate held over from a
    // prior write(). The Uint32Array view writes each code point in one store (native little-endian);
    // for BE output each code point is byte-swapped before it is stored.
    // allocBytes pools short output in Node; such a Buffer may start at any multiple of 8 bytes.
    let out = this.backend.allocBytes(length * 4 + 4)
    if (out.byteOffset % 4 !== 0) out = new Uint8Array(length * 4 + 4)
    const codepoints = new Uint32Array(out.buffer, out.byteOffset, length + 1)
    let pos = 0 // code-point count
    let highSurrogate = this.highSurrogate
    const be = !this.isLE

    for (let index = 0; index < length; index++) {
      const code = str.charCodeAt(index)

      if (highSurrogate !== 0) {
        if (code >= 0xDC00 && code <= 0xDFFF) {
          // Step 1: combine the high + low surrogate into its supplementary scalar value.
          const codepoint = (((highSurrogate - 0xD800) << 10) | (code - 0xDC00)) + 0x10000
          codepoints[pos++] = be ? swap32(codepoint) : codepoint
          highSurrogate = 0
          continue
        }
        // Step 2: the held high surrogate is unpaired -> U+FFFD, then handle the current unit below.
        codepoints[pos++] = be ? REPLACEMENT_SWAPPED : REPLACEMENT
        highSurrogate = 0
      }

      if (code < 0xD800 || code > 0xDFFF) {
        // Step 3: a BMP scalar value, written as-is. Its two high bytes are zero, so swapping it
        // only moves the two low bytes up.
        codepoints[pos++] = be ? ((code & 0xFF) << 24) | ((code & 0xFF00) << 8) : code
      } else if (code <= 0xDBFF) {
        highSurrogate = code // High surrogate: hold for the next unit (its low half, step 1).
      } else {
        codepoints[pos++] = be ? REPLACEMENT_SWAPPED : REPLACEMENT // Step 2: unpaired low surrogate.
      }
    }
    this.highSurrogate = highSurrogate

    const byteLength = pos * 4
    return this.backend.bytesToResult(out, byteLength)
  }

  /** @returns {Buffer|Uint8Array|undefined} U+FFFD for a high surrogate left unpaired at end of input. */
  end () {
    if (this.highSurrogate === 0) { return }
    const out = this.backend.allocBytes(4)
    out.set(this.isLE ? [0xFD, 0xFF, 0, 0] : [0, 0, 0xFF, 0xFD])
    this.highSurrogate = 0
    return this.backend.bytesToResult(out, 4)
  }
}

/**
 * UTF-32 decoder. Inverts the UTF-32 encoding form (Unicode Standard, Section 3.9, definition D90).
 * Per 32-bit code unit:
 *  1. Read its numeric value.
 *  2. Validate it is a Unicode scalar value (definition D76: 0..D7FF or E000..10FFFF). A surrogate
 *     code point (D800..DFFF) or a value above 0x10FFFF is ill-formed -> replaced with the bad-char
 *     (U+FFFD by default), or throws when `fatal`. A code unit truncated at end of input is treated
 *     the same way.
 *  3. Emit the scalar value as UTF-16 (a surrogate pair for supplementary code points).
 * Streaming: a code unit split across a chunk boundary is buffered (`overflow`) and finished on the
 * next write.
 */
class Utf32Decoder {
  declare isLE: boolean
  declare fatal: boolean
  declare overflow: number[]
  declare backend: Backend
  declare units: Uint16Array | undefined

  #defaultCharUnicode: string

  get [BOM_BYTES] () { return this.isLE ? UTF32LE_BOM : UTF32BE_BOM }

  /**
   * @param {boolean} isLE Little-endian when true.
   * @param {DecodeOptions} options Replacement text and fatal decoding settings.
   * @param {Backend} backend Turns the decoded UTF-16 units into a string.
   */
  constructor (isLE: boolean, options: DecodeOptions | undefined, backend: Backend) {
    this.backend = backend
    this.isLE = isLE
    this.#defaultCharUnicode = getDefaultCharUnicode(options)
    this.fatal = !!options?.fatal
    this.overflow = []
    this.units = undefined // Units of writes too long for the shared buffer, reused across writes.
  }

  /**
   * @param {Buffer|Uint8Array} src
   * @returns {string}
   */
  write (src: Buffer | Uint8Array) {
    if (src.length === 0) { return "" }

    const isLE = this.isLE
    const overflow = this.overflow
    const errors: number[] | undefined = this.#defaultCharUnicode === "\uFFFD" ? undefined : []
    const fatal = this.fatal
    // Each code point yields at most 2 UTF-16 units; +2 of slack covers rounding and a finished overflow.
    const maxUnits = (((overflow.length + src.length) >> 2) + 1) * 2
    let units
    if (maxUnits <= SHARED_UNITS) {
      units = sharedUnits ??= new Uint16Array(SHARED_UNITS)
    } else {
      units = this.units
      if (units === undefined || units.length < maxUnits) { units = this.units = new Uint16Array(maxUnits) }
    }
    let pos = 0
    let i = 0

    // Finish a code point that was split across the previous chunk boundary.
    let split = -1
    if (overflow.length > 0) {
      for (; i < src.length && overflow.length < 4; i++) { overflow.push(src[i]) }
      if (overflow.length < 4) return ""
      split = readCodepoint(overflow, 0, isLE)
      overflow.length = 0
    }

    // Keep the trailing bytes that don't complete a code point for the next chunk. Do it before
    // decoding, which throws when fatal: the next write must start on a code point boundary.
    const end = src.length - ((src.length - i) & 3)
    for (let k = end; k < src.length; k++) { overflow.push(src[k]) }

    if (split !== -1) pos = pushCodepoint(units, pos, split, fatal, errors)

    // Main loop. View aligned input as code points (one read each, byte-swapped for big-endian)
    // instead of assembling them byte by byte; fall back to byte reads for unaligned input.
    const count = (end - i) >> 2
    if (count > 0 && (src.byteOffset + i) % 4 === 0) {
      const codepoints = new Uint32Array(src.buffer, src.byteOffset + i, count)
      if (isLE) {
        for (let k = 0; k < count; k++) {
          pos = pushCodepoint(units, pos, codepoints[k], fatal, errors)
        }
      } else {
        for (let k = 0; k < count; k++) {
          const x = codepoints[k]
          pos = pushCodepoint(units, pos, swap32(x) >>> 0, fatal, errors)
        }
      }
    } else {
      for (; i < end; i += 4) {
        pos = pushCodepoint(units, pos, readCodepoint(src, i, isLE), fatal, errors)
      }
    }

    return replaceDecodeErrors(this.backend.rawCharsToResult(units, pos), errors, this.#defaultCharUnicode)
  }

  /** @returns {string|undefined} Replacement text for a truncated code point (or throws when fatal). */
  end () {
    if (this.overflow.length === 0) { return }
    this.overflow.length = 0
    if (this.fatal) { throw new TypeError("Truncated UTF-32 code unit at end of input") }
    return this.#defaultCharUnicode
  }
}

/**
 * Reverses the byte order of a 32-bit value. Stored in a Uint32Array, the result wraps to unsigned.
 * @param {number} x
 * @returns {number}
 */
function swap32 (x: number) {
  return (x << 24) | ((x & 0xFF00) << 8) | ((x >>> 8) & 0xFF00) | (x >>> 24)
}

/**
 * Reads a 4-byte code point (unsigned, 0..0xFFFFFFFF) from a byte source in the given endianness. The
 * high byte is added with `* 0x1000000` rather than `<< 24` to avoid the signed-int32 wrap of `|`.
 * @param {Uint8Array|number[]} src
 * @param {number} pos
 * @param {boolean} isLE
 * @returns {number}
 */
function readCodepoint (src: Uint8Array | number[], pos: number, isLE: boolean) {
  if (isLE) {
    return (src[pos] | (src[pos + 1] << 8) | (src[pos + 2] << 16)) + src[pos + 3] * 0x1000000
  }
  return (src[pos + 3] | (src[pos + 2] << 8) | (src[pos + 1] << 16)) + src[pos] * 0x1000000
}

/**
 * Decode steps 2 and 3: validate one code point as a Unicode scalar value (definition D76) and append
 * its UTF-16 form. A surrogate code point (D800..DFFF) or a value above 0x10FFFF is not a scalar value,
 * so it becomes U+FFFD and is recorded for custom replacement, or throws when `fatal`.
 * Code points are read unsigned, so a value with the high bit set is just > 0x10FFFF.
 * @param {Uint16Array} units
 * @param {number} pos Current code-unit write position.
 * @param {number} codepoint An unsigned value in 0..0xFFFFFFFF.
 * @param {boolean} fatal
 * @param {number[]|undefined} errors Optional positions to replace with custom text.
 * @returns {number} The new code-unit write position.
 */
function pushCodepoint (units: Uint16Array, pos: number, codepoint: number, fatal: boolean, errors: number[] | undefined) {
  // Step 3 fast path: a BMP scalar value below the surrogate range (the common case for real text).
  if (codepoint < 0xD800) {
    units[pos++] = codepoint
    return pos
  }

  // Step 2: reject non-scalar values. Past the check above, codepoint >= 0xD800, so codepoint <= 0xDFFF
  // means a surrogate code point; codepoint > 0x10FFFF is out of range.
  if (codepoint > 0x10FFFF || codepoint <= 0xDFFF) {
    if (fatal) { throw new TypeError("Invalid UTF-32 code unit: 0x" + codepoint.toString(16)) }
    errors?.push(pos)
    units[pos++] = REPLACEMENT
    return pos
  }

  // Step 3: emit the remaining scalar values (E000..10FFFF) as UTF-16.
  if (codepoint > 0xFFFF) {
    // Supplementary code point -> surrogate pair.
    const offset = codepoint - 0x10000
    units[pos++] = 0xD800 | (offset >> 10)
    units[pos++] = 0xDC00 | (offset & 0x3FF)
  } else {
    units[pos++] = codepoint
  }
  return pos
}

/**
 * UTF-32 auto codec. The encoder defaults to UTF-32LE and prepends a BOM (override with addBOM: false
 * or defaultEncoding). The decoder picks UTF-32LE vs UTF-32BE from the BOM, falling back to a
 * space/zero heuristic, defaulting to UTF-32LE.
 * Decoder default can be changed: iconv.decode(buf, 'utf32', { defaultEncoding: 'utf-32be' }).
 */
class Utf32Codec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
    const { addBOM = true, defaultEncoding } = options || {}
    return iconv.getEncoder(defaultEncoding || "utf-32le", { ...options, addBOM, defaultEncoding })
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) {
    return new Utf32AutoDecoder(options, iconv)
  }
}

class Utf32AutoDecoder {
  declare decoder: DecoderStream | null
  declare initialBufs: Uint8Array[]
  declare initialBufsLen: number
  declare options: DecodeOptions
  declare iconv: WebIconv

  constructor (options: DecodeOptions | undefined, iconv: WebIconv) {
    this.decoder = null
    this.initialBufs = []
    this.initialBufsLen = 0
    this.options = { ...options, defaultCharUnicode: getDefaultCharUnicode(options) }
    this.iconv = iconv
  }

  write (buf: Uint8Array) {
    if (!this.decoder) {
      if (buf.length === 0) return ""
      // Codec not chosen yet: accumulate initial bytes until the heuristic has enough to work with.
      this.initialBufsLen += buf.length
      // Own bytes retained after write(); the chunk that triggers detection is consumed now.
      this.initialBufs.push(this.initialBufsLen < 32 ? new Uint8Array(buf) : buf)
      if (this.initialBufsLen < 32) { return "" }
      return this._chooseDecoder()
    }
    return this.decoder.write(buf)
  }

  end () {
    if (this.decoder) { return this.decoder!.end() }
    // Endianness wasn't decided during write() (fewer than 32 bytes): decide and decode the buffered
    // bytes now, then flush any trailing replacement char from the chosen decoder.
    const res = this._chooseDecoder()
    const trail = this.decoder!.end()
    return trail ? res + trail : res
  }

  _chooseDecoder () {
    const encoding = detectEncoding(this.initialBufs, this.options.defaultEncoding)
    this.decoder = this.iconv.getDecoder(encoding, this.options)
    let input = this.initialBufs[0] ?? new Uint8Array(0)
    if (this.initialBufs.length > 1) {
      // One write: when fatal, an error in one buffer must not drop the ones after it.
      input = new Uint8Array(this.initialBufsLen)
      let offset = 0
      for (const buf of this.initialBufs) {
        input.set(buf, offset)
        offset += buf.length
      }
    }
    this.initialBufs.length = this.initialBufsLen = 0
    return this.decoder.write(input)
  }
}

/**
 * Detects UTF-32 endianness from the leading bytes: a BOM if present, otherwise a heuristic counting
 * how many code units look like valid BMP characters when read as LE vs BE.
 * @param {Array<Buffer|Uint8Array>} bufs
 * @param {string} [defaultEncoding]
 * @returns {string} "utf-32le" or "utf-32be".
 */
function detectEncoding (bufs: Uint8Array[], defaultEncoding: string | number | undefined) {
  const b = []
  let charsProcessed = 0
  let invalidLE = 0; let invalidBE = 0 // Code units out of the 0..0x10FFFF range when read LE / BE.
  let bmpCharsLE = 0; let bmpCharsBE = 0 // Code units that look like BMP characters when read LE / BE.

  for (let i = 0; i < bufs.length && charsProcessed < 100; i++) {
    const buf = bufs[i]
    for (let j = 0; j < buf.length && charsProcessed < 100; j++) {
      b.push(buf[j])
      if (b.length === 4) {
        if (charsProcessed === 0) {
          // Check the BOM first.
          if (b[0] === 0xFF && b[1] === 0xFE && b[2] === 0 && b[3] === 0) { return "utf-32le" }
          if (b[0] === 0 && b[1] === 0 && b[2] === 0xFE && b[3] === 0xFF) { return "utf-32be" }
        }

        if (b[0] !== 0 || b[1] > 0x10) { invalidBE++ }
        if (b[3] !== 0 || b[2] > 0x10) { invalidLE++ }
        if (b[0] === 0 && b[1] === 0 && (b[2] !== 0 || b[3] !== 0)) { bmpCharsBE++ }
        if ((b[0] !== 0 || b[1] !== 0) && b[2] === 0 && b[3] === 0) { bmpCharsLE++ }

        b.length = 0
        charsProcessed++
      }
    }
  }

  // Decide from the heuristic.
  if (bmpCharsBE - invalidBE > bmpCharsLE - invalidLE) { return "utf-32be" }
  if (bmpCharsBE - invalidBE < bmpCharsLE - invalidLE) { return "utf-32le" }

  // Couldn't decide (likely all zeros or not enough data).
  return defaultEncoding || "utf-32le"
}

export const utf32le = Utf32LECodec
export const utf32be = Utf32BECodec
// Aliases.
export const ucs4le = "utf32le"
export const ucs4be = "utf32be"

export const utf32 = Utf32Codec
export const ucs4 = "utf32"
