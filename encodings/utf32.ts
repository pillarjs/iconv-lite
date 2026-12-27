import type { Backend, WebIconv, EncodeOptions, DecodeOptions, DecoderStream, EncoderStream } from "../lib/iconv.js"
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
const UTF32LE_BOM = [0xFF, 0xFE, 0x00, 0x00] as const
const UTF32BE_BOM = [0x00, 0x00, 0xFE, 0xFF] as const

// Writes of up to this many units share one scratch buffer: a typed array over 64 bytes takes V8 longer
// to allocate than a short input to decode. write() is synchronous and copies the units into a string.
const SHARED_UNITS = 8192
let sharedUnits: Uint16Array | undefined

// Below this many bytes, single byte accesses cost less than creating a view.
const DATA_VIEW_MIN_BYTES = 256

class Utf32LECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> { return createEncoder(options, iconv, true) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream { return new Utf32Decoder(true, options, iconv.backend) }
  get bomAware () { return true }
}

class Utf32BECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> { return createEncoder(options, iconv, false) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream { return new Utf32Decoder(false, options, iconv.backend) }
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
    if (this.highSurrogate !== 0) {
      str = String.fromCharCode(this.highSurrogate) + str
      this.highSurrogate = 0
    }
    let length = str.length
    const last = str.charCodeAt(length - 1)
    if ((last & 0xFC00) === 0xD800) {
      this.highSurrogate = last
      length--
    }

    const isLE = this.isLE
    const out = this.backend.allocBytes(length * 4)
    let pos = 0
    if (out.length < DATA_VIEW_MIN_BYTES) {
      for (let index = 0; index < length; index++) {
        let code = str.charCodeAt(index)
        if ((code & 0xF800) === 0xD800) {
          code = surrogateCodepoint(str, index)
          if (code > 0xFFFF) index++
        }
        // The highest byte is always 0, as allocated.
        out[isLE ? pos : pos + 3] = code
        out[isLE ? pos + 1 : pos + 2] = code >> 8
        out[isLE ? pos + 2 : pos + 1] = code >> 16
        pos += 4
      }
    } else {
      const view = new DataView(out.buffer, out.byteOffset, out.length)
      let index = 0
      if (this.backend.encodeUtf16 && out.byteOffset % 4 === 0) {
        // Reading native UTF-16 is faster than charCodeAt(), up to the first surrogate.
        const utf16 = this.backend.encodeUtf16(str, false)
        const units = new Uint16Array(utf16.buffer, utf16.byteOffset, length)
        const codepoints = new Uint32Array(out.buffer, out.byteOffset, length)
        while (index < length && (units[index] & 0xF800) !== 0xD800) index++
        if (isLE) codepoints.set(units.subarray(0, index))
        else for (let k = 0; k < index; k++) codepoints[k] = (units[k] << 24) | ((units[k] & 0xFF00) << 8)
        pos = index * 4
      }
      for (; index < length; index++) {
        let code = str.charCodeAt(index)
        if ((code & 0xF800) === 0xD800) {
          code = surrogateCodepoint(str, index)
          if (code > 0xFFFF) index++
        }
        view.setUint32(pos, code, isLE)
        pos += 4
      }
    }

    return this.backend.bytesToResult(out, pos)
  }

  end () {
    if (this.highSurrogate === 0) { return }
    this.highSurrogate = 0
    return this.write("\uFFFD")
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

    const count = (end - i) >> 2
    if (count >= 32 && (src.byteOffset + i) % 4 === 0) {
      // One unit per code point, up to the first that is not a BMP character.
      const codepoints = new Uint32Array(src.buffer, src.byteOffset + i, count)
      let k = 0
      if (isLE) {
        while (k < count && codepoints[k] <= 0xFFFF && (codepoints[k] & 0xF800) !== 0xD800) k++
        units.set(codepoints.subarray(0, k), pos)
      } else {
        for (; k < count; k++) {
          const swapped = codepoints[k]
          if ((swapped & 0xFFFF) !== 0 || (swapped & 0xF80000) === 0xD80000) break
          units[pos + k] = ((swapped >>> 8) & 0xFF00) | (swapped >>> 24)
        }
      }
      pos += k
      i += k * 4
    }

    if (end - i < DATA_VIEW_MIN_BYTES) {
      for (; i < end; i += 4) {
        pos = pushCodepoint(units, pos, readCodepoint(src, i, isLE), fatal, errors)
      }
    } else {
      const view = new DataView(src.buffer, src.byteOffset, end)
      for (; i < end; i += 4) {
        const codepoint = view.getUint32(i, isLE)
        if (codepoint < 0xD800) units[pos++] = codepoint
        else pos = pushCodepoint(units, pos, codepoint, fatal, errors)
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

// The code point of the pair that starts at `index`, or U+FFFD for a lone surrogate.
function surrogateCodepoint (str: string, index: number) {
  const code = str.charCodeAt(index)
  const next = str.charCodeAt(index + 1)
  if (code >= 0xDC00 || (next & 0xFC00) !== 0xDC00) return REPLACEMENT
  return ((code - 0xD800) << 10) + (next - 0xDC00) + 0x10000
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
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    const { addBOM = true, defaultEncoding } = options || {}
    return iconv.getEncoder(defaultEncoding || "utf-32le", { ...options, addBOM, defaultEncoding })
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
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

  // Complete input: no need to copy it while waiting for more.
  decode (buf: Uint8Array) {
    this.initialBufs.push(buf)
    this.initialBufsLen += buf.length
    return this.end() as string
  }

  end () {
    if (this.decoder) { return this.decoder!.end() }
    // Fewer than 32 bytes arrived: decide with those.
    const res = this._chooseDecoder()
    const trail = this.decoder!.end()
    return trail ? res + trail : res
  }

  _chooseDecoder () {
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
    this.decoder = this.iconv.getDecoder(detectEncoding(input, this.options.defaultEncoding), this.options)
    return this.decoder.write(input)
  }
}

// 1 for a BMP character, -1 above U+10FFFF, 0 otherwise.
function plausibility (codepoint: number) {
  if (codepoint > 0x10FFFF) return -1
  return codepoint > 0 && codepoint <= 0xFFFF ? 1 : 0
}

// Without a BOM, counts the code units that look like BMP characters in each byte order.
function detectEncoding (buf: Uint8Array, defaultEncoding: string | number | undefined) {
  let score = 0 // Positive for little-endian.
  const end = Math.min(buf.length - 3, 400)
  for (let i = 0; i < end; i += 4) {
    const le = readCodepoint(buf, i, true)
    const be = readCodepoint(buf, i, false)
    if (i === 0) {
      if (le === 0xFEFF) { return "utf-32le" }
      if (be === 0xFEFF) { return "utf-32be" }
    }
    score += plausibility(le) - plausibility(be)
  }

  if (score < 0) { return "utf-32be" }
  if (score > 0) { return "utf-32le" }

  return defaultEncoding || "utf-32le"
}

export const utf32le = Utf32LECodec
export const utf32be = Utf32BECodec
export const ucs4le = "utf32le"
export const ucs4be = "utf32be"

export const utf32 = Utf32Codec
export const ucs4 = "utf32"
