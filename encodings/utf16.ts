import type { Backend, WebIconv, EncodeOptions, DecodeOptions, DecoderStream } from "../lib/iconv.js"
import { TextEncoderWithHandler, isUnicodeScalar } from "../lib/encoding-handler.js"

// == UTF16-LE / UTF16-BE codecs ===============================================
//
// Decoding follows the WHATWG-standard TextDecoder (available in both Node and browsers), so it
// conforms to the Encoding Standard's "shared UTF-16 decoder": invalid input (lone/unpaired
// surrogates, a trailing odd byte) is replaced with U+FFFD ('�'). This also makes the Node and Web
// backends behave identically, so the decoder no longer depends on the backend.
//
// Note: the Encoding Standard defines no UTF-16 *encoder* (only UTF-8), so the encoders below are an
// iconv-lite extension; like TextEncoder, they replace lone surrogates with U+FFFD. Node uses native UTF-16 encoding;
// other backends use the code-unit loops below and convert the final bytes to their result type.

// == UTF16-LE codec. ==========================================================

class Utf16LECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
    return createEncoder(true, options, iconv)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) {
    return new Utf16EndianDecoder("utf-16le", options, iconv.backend)
  }

  get bomAware () { return true }
}

// == UTF16-BE codec. ==========================================================

class Utf16BECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
    return createEncoder(false, options, iconv)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) {
    return new Utf16EndianDecoder("utf-16be", options, iconv.backend)
  }

  get bomAware () { return true }
}

// == Encoder (shared between LE and BE) =======================================

function createEncoder<Bytes extends Uint8Array> (isLE: boolean, options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
  const encoder = new Utf16EndianEncoder(iconv.backend, isLE)
  return typeof options?.invalidCharHandler === "function"
    ? new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, isLE ? "utf16le" : "utf16be", isUnicodeScalar, "\uFFFD")
    : encoder
}

// Shorter text writes bytes one by one: a Uint16Array view would force V8 to create an ArrayBuffer.
const UNIT_VIEW_MIN_LENGTH = 33

// A lone surrogate becomes U+FFFD, so the output is always well formed.
class Utf16EndianEncoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare isLE: boolean
  declare highSurrogate: string

  constructor (backend: Backend<Bytes>, isLE: boolean) {
    this.backend = backend
    this.isLE = isLE
    this.highSurrogate = ""
  }

  write (str: string) {
    if (this.highSurrogate) {
      str = this.highSurrogate + str
      this.highSurrogate = ""
    }
    if ((str.charCodeAt(str.length - 1) & 0xFC00) === 0xD800) {
      this.highSurrogate = str[str.length - 1]
      str = str.slice(0, -1)
    }
    str = str.toWellFormed()

    if (this.backend.encodeUtf16) return this.backend.encodeUtf16(str, !this.isLE)
    const length = str.length
    const isLE = this.isLE
    const bytes = this.backend.allocBytes(length * 2)
    if (length < UNIT_VIEW_MIN_LENGTH) {
      for (let i = 0, pos = 0; i < length; i++, pos += 2) {
        const char = str.charCodeAt(i)
        bytes[isLE ? pos : pos + 1] = char
        bytes[isLE ? pos + 1 : pos] = char >> 8
      }
    } else {
      // Assumes a little-endian platform, like the rest of this library.
      const chars = new Uint16Array(bytes.buffer, bytes.byteOffset, length)
      if (isLE) {
        for (let i = 0; i < length; i++) chars[i] = str.charCodeAt(i)
      } else {
        for (let i = 0; i < length; i++) {
          const char = str.charCodeAt(i)
          chars[i] = (char << 8) | (char >> 8)
        }
      }
    }
    return this.backend.bytesToResult(bytes, bytes.length)
  }

  end () {
    if (!this.highSurrogate) return
    this.highSurrogate = ""
    return this.write("\uFFFD")
  }
}

// == Decoder (shared between LE and BE) =======================================
// Built on the WHATWG TextDecoder, which implements the Encoding Standard's shared UTF-16 decoder.
// Streaming (chunk boundaries, split code units and split surrogate pairs) and U+FFFD replacement
// of invalid input are handled by TextDecoder itself.
// `ignoreBOM: true` leaves BOM stripping to iconv-lite's BOM handling (these codecs are bomAware).
//
// Backends with native UTF-16 decoding (Node) take a fast path when no bytes are pending and the
// chunk holds whole code units. A well-formed result is exactly what TextDecoder would return. In
// non-fatal mode, lone surrogates are replaced with U+FFFD as TextDecoder does, except a lead
// surrogate at the end of the chunk, which TextDecoder holds back to pair with the next chunk.
// Everything else goes through TextDecoder, which is only created when first needed.

class Utf16EndianDecoder {
  declare label: string
  declare bigEndian: boolean
  declare fatal: boolean
  declare backend: Backend
  declare decoder: TextDecoder | null
  // True when TextDecoder holds no pending bytes or lead surrogate.
  declare clean: boolean
  // Parity of the bytes written since the last flush (1: an odd byte is pending).
  declare odd: number

  constructor (label: string, options: DecodeOptions | undefined, backend: Backend) {
    this.label = label
    this.bigEndian = label === "utf-16be"
    // Opt-in WHATWG "fatal" mode: throw on invalid input instead of replacing with U+FFFD.
    // Default (fatal: false) matches TextDecoder's default and iconv-lite's lenient behavior.
    this.fatal = !!(options && options.fatal)
    this.backend = backend
    this.decoder = null
    this.clean = true
    this.odd = 0
  }

  write (buf: Uint8Array): string {
    if (this.clean && (buf.length & 1) === 0 && this.backend.decodeUtf16) {
      const str = this.backend.decodeUtf16(buf, this.bigEndian)
      if (str.isWellFormed()) return str
      if (!this.fatal) {
        if ((str.charCodeAt(str.length - 1) & 0xFC00) !== 0xD800) return str.toWellFormed()
        return str.slice(0, -1).toWellFormed() + this.#decodeStream(buf.subarray(buf.length - 2))
      }
    }
    return this.#decodeStream(buf)
  }

  #decodeStream (buf: Uint8Array) {
    const decoder = this.decoder ??= new TextDecoder(this.label, { ignoreBOM: true, fatal: this.fatal })
    this.clean = false
    let res
    try {
      res = decoder.decode(buf, { stream: true })
    } catch (e) {
      // An error discards pending input: start over with a fresh TextDecoder.
      this.decoder = null
      this.odd = 0
      this.clean = true
      throw e
    }
    this.odd ^= buf.length & 1
    // With an even byte count the chunk ends on a code unit boundary, so its last unit is the
    // stream's last one: TextDecoder only holds it back if it is a lead surrogate.
    if (this.odd === 0 && buf.length >= 2) {
      const last = this.bigEndian ? buf[buf.length - 2] : buf[buf.length - 1]
      this.clean = (last & 0xFC) !== 0xD8
    }
    return res
  }

  end () {
    if (this.clean) return undefined
    this.odd = 0
    this.clean = true
    const res = this.decoder!.decode()
    return res.length > 0 ? res : undefined
  }
}

// == UTF-16 codec =============================================================
// iconv-lite extension (NOT WHATWG: the Encoding Standard maps the "utf-16" label straight to
// UTF-16LE). The decoder chooses automatically from UTF-16LE and UTF-16BE using the BOM and a
// space-based heuristic, defaulting to UTF-16LE (prevalent and the default in Node).
// http://en.wikipedia.org/wiki/UTF-16 and http://encoding.spec.whatwg.org/#utf-16le
// Decoder default can be changed: iconv.decode(buf, 'utf16', {defaultEncoding: 'utf-16be'});

// Encoder uses UTF-16LE and prepends BOM (which can be overridden with addBOM: false).

class Utf16Codec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
    const { addBOM = true } = options || {}
    return iconv.getEncoder("utf-16le", { ...options, addBOM })
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) {
    return new Utf16Decoder(options, iconv)
  }
}

class Utf16Decoder {
  declare decoder: DecoderStream | null
  declare initialBufs: Uint8Array[]
  declare initialBufsLen: number
  declare options: DecodeOptions
  declare iconv: WebIconv

  constructor (options: DecodeOptions | undefined, iconv: WebIconv) {
    this.decoder = null
    this.initialBufs = []
    this.initialBufsLen = 0

    this.options = options || {}
    this.iconv = iconv
  }

  write (buf: Uint8Array) {
    if (!this.decoder) {
      if (buf.length === 0) return ""
      // Codec is not chosen yet. Accumulate initial bytes.
      this.initialBufsLen += buf.length
      // Own bytes retained after write(); the chunk that triggers detection is consumed now.
      this.initialBufs.push(this.initialBufsLen < 16 ? new Uint8Array(buf) : buf)

      // We need more bytes to use space heuristic (see below)
      if (this.initialBufsLen < 16) {
        return ""
      }

      // We have enough bytes -> detect endianness.
      return this._detectEndiannessAndSetDecoder()
    }

    return this.decoder.write(buf)
  }

  end () {
    if (!this.decoder) {
      return this._detectEndiannessAndSetDecoder() + (this.decoder!.end() || "")
    }
    return this.decoder!.end()
  }

  _detectEndiannessAndSetDecoder () {
    const encoding = detectEncoding(this.initialBufs, this.options.defaultEncoding)
    this.decoder = this.iconv.getDecoder(encoding, this.options)

    const resStr = this.initialBufs.reduce((a, b) => a + this.decoder!.write(b), "")
    this.initialBufs.length = this.initialBufsLen = 0
    return resStr
  }
}

function detectEncoding (bufs: Uint8Array[], defaultEncoding: string | number | undefined) {
  const b = []
  let charsProcessed = 0
  let asciiCharsLE = 0; let asciiCharsBE = 0 // Number of ASCII chars when decoded as LE or BE.

  for (let i = 0; i < bufs.length && charsProcessed < 100; i++) {
    const buf = bufs[i]
    for (let j = 0; j < buf.length && charsProcessed < 100; j++) {
      b.push(buf[j])
      if (b.length === 2) {
        if (charsProcessed === 0) {
          // Check BOM first.
          if (b[0] === 0xFF && b[1] === 0xFE) return "utf-16le"
          if (b[0] === 0xFE && b[1] === 0xFF) return "utf-16be"
        }

        if (b[0] === 0 && b[1] !== 0) asciiCharsBE++
        if (b[0] !== 0 && b[1] === 0) asciiCharsLE++

        b.length = 0
        charsProcessed++
      }
    }
  }

  // Make decisions.
  // Most of the time, the content has ASCII chars (U+00**), but the opposite (U+**00) is uncommon.
  // So, we count ASCII as if it was LE or BE, and decide from that.
  if (asciiCharsBE > asciiCharsLE) return "utf-16be"
  if (asciiCharsBE < asciiCharsLE) return "utf-16le"

  // Couldn't decide (likely all zeros or not enough data).
  return defaultEncoding || "utf-16le"
}

// == Exports ==================================================================

export const utf16le = Utf16LECodec
// Aliases that the WHATWG Encoding Standard maps to UTF-16LE (keys are canonicalized labels).
export const ucs2 = "utf16le"
export const unicode = "utf16le"
export const csunicode = "utf16le"
export const iso10646ucs2 = "utf16le"
export const unicodefeff = "utf16le"

export const utf16be = Utf16BECodec
// Alias that the WHATWG Encoding Standard maps to UTF-16BE.
export const unicodefffe = "utf16be"

export const utf16 = Utf16Codec
