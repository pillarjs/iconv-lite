import type { Backend, WebIconv, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "../lib/iconv.js"
import { TextEncoderWithHandler, LONE_SURROGATES } from "../lib/encoding-handler.js"

// == UTF16-LE / UTF16-BE codecs ===============================================
// Decoding follows https://encoding.spec.whatwg.org/#shared-utf-16-decoder
// The standard defines no UTF-16 encoder; ours replaces lone surrogates with U+FFFD, as TextEncoder does.

// == UTF16-LE codec. ==========================================================

class Utf16LECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    return createEncoder(true, options, iconv)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return new Utf16EndianDecoder("utf-16le", options, iconv.backend)
  }

  get bomAware () { return true }
}

// == UTF16-BE codec. ==========================================================

class Utf16BECodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    return createEncoder(false, options, iconv)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return new Utf16EndianDecoder("utf-16be", options, iconv.backend)
  }

  get bomAware () { return true }
}

// == Encoder (shared between LE and BE) =======================================

function createEncoder<Bytes extends Uint8Array> (isLE: boolean, options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
  const encoder = new Utf16EndianEncoder(iconv.backend, isLE)
  return typeof options?.invalidCharHandler === "function"
    ? new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, isLE ? "utf16le" : "utf16be", LONE_SURROGATES, "\uFFFD")
    : encoder
}

// For shorter text, creating a Uint16Array view costs more than it saves.
const UNIT_VIEW_MIN_LENGTH = 65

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
      // Assumes a little-endian platform.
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
// TextDecoder handles errors and split input; `ignoreBOM` leaves the BOM to iconv-lite's own handling.
// The fast paths need whole code units and nothing pending.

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
    this.fatal = !!(options && options.fatal)
    this.backend = backend
    this.decoder = null
    this.clean = true
    this.odd = 0
  }

  write (buf: Uint8Array): string {
    if (this.clean && (buf.length & 1) === 0) {
      if (!this.backend.decodeUtf16) {
        const last = buf[buf.length - (this.bigEndian ? 2 : 1)]
        // Only a trailing lead surrogate has to wait for the next chunk.
        return (last & 0xFC) === 0xD8 ? this.#decodeStream(buf) : decodeComplete(buf, this.bigEndian, this.fatal)
      }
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
    // After whole code units, TextDecoder only holds back a lead surrogate.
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

// Safari's TextDecoder fails after 2 GiB of input: https://github.com/rustwasm/wasm-bindgen/issues/4471
const SHARED_DECODER_MAX_BYTES = 0x1000000
const sharedDecoders: TextDecoder[] = []
let sharedDecoderBytes = 0

// Reuses one TextDecoder per mode: creating it costs more than decoding short text.
function decodeComplete (buf: Uint8Array, bigEndian: boolean, fatal: boolean) {
  sharedDecoderBytes += buf.length
  if (sharedDecoderBytes > SHARED_DECODER_MAX_BYTES) {
    sharedDecoders.length = 0
    sharedDecoderBytes = buf.length
  }
  const index = (bigEndian ? 2 : 0) + (fatal ? 1 : 0)
  const decoder = sharedDecoders[index] ??= new TextDecoder(bigEndian ? "utf-16be" : "utf-16le", { ignoreBOM: true, fatal })
  return decoder.decode(buf)
}

// == UTF-16 codec =============================================================
// The "utf-16" label is UTF-16LE: https://encoding.spec.whatwg.org/#names-and-labels
// `defaultEncoding` can pick UTF-16BE. The encoder is an iconv-lite extension: it adds a BOM unless `addBOM` is false.

class Utf16Codec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    const { addBOM = true } = options || {}
    return iconv.getEncoder("utf-16le", { ...options, addBOM })
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return iconv.getDecoder(options?.defaultEncoding || "utf-16le", options)
  }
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
