import type { Backend, WebIconv, EncodeOptions, DecodeOptions, DecoderStream } from "../lib/iconv.js"
import { TextEncoderWithHandler, isUnicodeScalar } from "../lib/encoding-handler.js"
import { getDefaultCharUnicode, replaceDecodeErrors } from "../lib/decoding.js"
import { BOM_BYTES } from "../lib/bom-handling.js"

// UTF-32 (https://www.unicode.org/versions/latest/core-spec/chapter-3/, sections 3.9 and 3.10).
// The Encoding Standard doesn't define it, so there is no TextDecoder for it.

function createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>, isLE: boolean) {
  const encoder = new Utf32Encoder(iconv.backend, isLE)
  return typeof options?.invalidCharHandler === "function"
    ? new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, isLE ? "utf32le" : "utf32be", isUnicodeScalar, "\uFFFD")
    : encoder
}

const REPLACEMENT = 0xFFFD
// U+FFFD as stored for big-endian output through a little-endian Uint32Array.
const REPLACEMENT_SWAPPED = 0xFDFF0000
const UTF32LE_BOM = [0xFF, 0xFE, 0x00, 0x00] as const
const UTF32BE_BOM = [0x00, 0x00, 0xFE, 0xFF] as const

// Writes of up to this many units share one scratch buffer: a typed array over 64 bytes takes V8 longer
// to allocate than a short input to decode. write() is synchronous and copies the units into a string.
const SHARED_UNITS = 8192
let sharedUnits: Uint16Array | undefined

class Utf32LECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) { return createEncoder(options, iconv, true) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) { return new Utf32Decoder(true, options, iconv.backend) }
  get bomAware () { return true }
}

class Utf32BECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) { return createEncoder(options, iconv, false) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) { return new Utf32Decoder(false, options, iconv.backend) }
  get bomAware () { return true }
}

// A lone surrogate becomes U+FFFD, so the output is always well formed.
class Utf32Encoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare isLE: boolean
  declare highSurrogate: number

  constructor (backend: Backend<Bytes>, isLE: boolean) {
    this.backend = backend
    this.isLE = isLE
    this.highSurrogate = 0
  }

  write (str: string) {
    const length = str.length
    // One code point per unit, plus a surrogate held from the previous write.
    // A pooled Buffer may not be 4-byte aligned, which Uint32Array requires.
    let out = this.backend.allocBytes(length * 4 + 4)
    if (out.byteOffset % 4 !== 0) out = new Uint8Array(length * 4 + 4)
    const codepoints = new Uint32Array(out.buffer, out.byteOffset, length + 1)
    let pos = 0
    let highSurrogate = this.highSurrogate
    const be = !this.isLE

    for (let index = 0; index < length; index++) {
      const code = str.charCodeAt(index)

      if (highSurrogate !== 0) {
        if (code >= 0xDC00 && code <= 0xDFFF) {
          const codepoint = (((highSurrogate - 0xD800) << 10) | (code - 0xDC00)) + 0x10000
          codepoints[pos++] = be ? swap32(codepoint) : codepoint
          highSurrogate = 0
          continue
        }
        codepoints[pos++] = be ? REPLACEMENT_SWAPPED : REPLACEMENT
        highSurrogate = 0
      }

      if (code < 0xD800 || code > 0xDFFF) {
        // The two high bytes are zero, so a swap only moves the low ones up.
        codepoints[pos++] = be ? ((code & 0xFF) << 24) | ((code & 0xFF00) << 8) : code
      } else if (code <= 0xDBFF) {
        highSurrogate = code
      } else {
        codepoints[pos++] = be ? REPLACEMENT_SWAPPED : REPLACEMENT
      }
    }
    this.highSurrogate = highSurrogate

    const byteLength = pos * 4
    return this.backend.bytesToResult(out, byteLength)
  }

  end () {
    if (this.highSurrogate === 0) { return }
    const out = this.backend.allocBytes(4)
    out.set(this.isLE ? [0xFD, 0xFF, 0, 0] : [0, 0, 0xFF, 0xFD])
    this.highSurrogate = 0
    return this.backend.bytesToResult(out, 4)
  }
}

// Surrogates, values above U+10FFFF and a truncated code unit become the replacement text, or throw when fatal.
class Utf32Decoder {
  declare isLE: boolean
  declare fatal: boolean
  declare overflow: number[]
  declare backend: Backend
  declare units: Uint16Array | undefined

  #defaultCharUnicode: string

  get [BOM_BYTES] () { return this.isLE ? UTF32LE_BOM : UTF32BE_BOM }

  constructor (isLE: boolean, options: DecodeOptions | undefined, backend: Backend) {
    this.backend = backend
    this.isLE = isLE
    this.#defaultCharUnicode = getDefaultCharUnicode(options)
    this.fatal = !!options?.fatal
    this.overflow = []
    this.units = undefined // For writes too long for the shared buffer.
  }

  write (src: Buffer | Uint8Array) {
    if (src.length === 0) { return "" }

    const isLE = this.isLE
    const overflow = this.overflow
    const errors: number[] | undefined = this.#defaultCharUnicode === "\uFFFD" ? undefined : []
    const fatal = this.fatal
    // At most 2 units per code point, plus 2 for rounding and a split code point.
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

    let split = -1
    if (overflow.length > 0) {
      for (; i < src.length && overflow.length < 4; i++) { overflow.push(src[i]) }
      if (overflow.length < 4) return ""
      split = readCodepoint(overflow, 0, isLE)
      overflow.length = 0
    }

    // Keep the incomplete tail before decoding, which can throw: the next write must stay aligned.
    const end = src.length - ((src.length - i) & 3)
    for (let k = end; k < src.length; k++) { overflow.push(src[k]) }

    if (split !== -1) pos = pushCodepoint(units, pos, split, fatal, errors)

    // One read per code point when the input is aligned.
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

  end () {
    if (this.overflow.length === 0) { return }
    this.overflow.length = 0
    if (this.fatal) { throw new TypeError("Truncated UTF-32 code unit at end of input") }
    return this.#defaultCharUnicode
  }
}

// The result can be negative; a Uint32Array stores it as unsigned.
function swap32 (x: number) {
  return (x << 24) | ((x & 0xFF00) << 8) | ((x >>> 8) & 0xFF00) | (x >>> 24)
}

// Multiplies the high byte instead of shifting it, which would give a negative number.
function readCodepoint (src: Uint8Array | number[], pos: number, isLE: boolean) {
  if (isLE) {
    return (src[pos] | (src[pos + 1] << 8) | (src[pos + 2] << 16)) + src[pos + 3] * 0x1000000
  }
  return (src[pos + 3] | (src[pos + 2] << 8) | (src[pos + 1] << 16)) + src[pos] * 0x1000000
}

// Appends one code point; `errors` records the positions to replace with custom text.
function pushCodepoint (units: Uint16Array, pos: number, codepoint: number, fatal: boolean, errors: number[] | undefined) {
  if (codepoint < 0xD800) {
    units[pos++] = codepoint
    return pos
  }

  // Surrogates (0xD800 and up, after the check above) or out of range.
  if (codepoint > 0x10FFFF || codepoint <= 0xDFFF) {
    if (fatal) { throw new TypeError("Invalid UTF-32 code unit: 0x" + codepoint.toString(16)) }
    errors?.push(pos)
    units[pos++] = REPLACEMENT
    return pos
  }

  if (codepoint > 0xFFFF) {
    const offset = codepoint - 0x10000
    units[pos++] = 0xD800 | (offset >> 10)
    units[pos++] = 0xDC00 | (offset & 0x3FF)
  } else {
    units[pos++] = codepoint
  }
  return pos
}

// Encodes as UTF-32LE with a BOM by default. Decodes by BOM, or by a heuristic without one.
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
      // The heuristic needs 32 bytes.
      this.initialBufsLen += buf.length
      // Copy what outlives this call; the caller may reuse its buffer.
      this.initialBufs.push(this.initialBufsLen < 32 ? new Uint8Array(buf) : buf)
      if (this.initialBufsLen < 32) { return "" }
      return this._chooseDecoder()
    }
    return this.decoder.write(buf)
  }

  end () {
    if (this.decoder) { return this.decoder!.end() }
    // Fewer than 32 bytes arrived: decide with those.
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

// Without a BOM, counts the code units that look like BMP characters in each byte order.
function detectEncoding (bufs: Uint8Array[], defaultEncoding: string | number | undefined) {
  const b = []
  let charsProcessed = 0
  let invalidLE = 0; let invalidBE = 0 // Above U+10FFFF in each byte order.
  let bmpCharsLE = 0; let bmpCharsBE = 0

  for (let i = 0; i < bufs.length && charsProcessed < 100; i++) {
    const buf = bufs[i]
    for (let j = 0; j < buf.length && charsProcessed < 100; j++) {
      b.push(buf[j])
      if (b.length === 4) {
        if (charsProcessed === 0) {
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

  if (bmpCharsBE - invalidBE > bmpCharsLE - invalidLE) { return "utf-32be" }
  if (bmpCharsBE - invalidBE < bmpCharsLE - invalidLE) { return "utf-32le" }

  return defaultEncoding || "utf-32le"
}

export const utf32le = Utf32LECodec
export const utf32be = Utf32BECodec
export const ucs4le = "utf32le"
export const ucs4be = "utf32be"

export const utf32 = Utf32Codec
export const ucs4 = "utf32"
