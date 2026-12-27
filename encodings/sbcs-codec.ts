import type { Backend, WebIconv, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "../lib/iconv.js"
import { EncodingHandler, EncodingBuffer, getDefaultCharByte } from "../lib/encoding-handler.js"
import { getDefaultCharUnicode, asciiPrefixLength, getUnits, NATIVE_ASCII_MIN_BYTES } from "../lib/decoding.js"
import { encodeAscii, NATIVE_UNITS_LENGTH } from "../lib/encoding.js"

interface SBCSOptions { encodingName: string, type?: string, chars: string }

/** A single-byte encoding: 256 characters, one per byte, or 128 for bytes 0x80–0xFF. */
export interface SBCSDefinition { type: "_sbcs", chars: string }

// Shorter strings are cheaper to encode in the table loop than to scan first.
const ASCII_RUN_LENGTH = 64
const NON_ASCII = /[\u0080-\uFFFF]/

// Flags above the byte in `encodeBuf`, so one comparison finds every special character.
const UNMAPPED = 0x100
const LEAD_SURROGATE = 0x200

class SBCSCodec {
  declare decodeBuf: Uint16Array
  declare encodingName: string
  declare encodeBuf: Uint16Array
  declare asciiCompatible: boolean

  constructor (codecOptions: SBCSOptions, iconv: WebIconv) {
    if (!codecOptions.chars || (codecOptions.chars.length !== 128 && codecOptions.chars.length !== 256)) {
      throw new Error("Encoding '" + codecOptions.type + "' has incorrect 'chars' (must be of len 128 or 256)")
    }

    if (codecOptions.chars.length === 128) {
      let asciiString = ""
      for (let i = 0; i < 128; i++) {
        asciiString += String.fromCharCode(i)
      }
      codecOptions.chars = asciiString + codecOptions.chars
    }

    const decodeBuf = new Uint16Array(codecOptions.chars.length)

    for (let i = 0; i < codecOptions.chars.length; i++) {
      decodeBuf[i] = codecOptions.chars.charCodeAt(i)
    }

    this.decodeBuf = decodeBuf
    this.encodingName = codecOptions.encodingName

    // Shared table; replacement bytes belong to encoders.
    const encodeBuf = new Uint16Array(65536).fill(UNMAPPED)
    for (let i = 0; i < decodeBuf.length; i++) {
      const code = decodeBuf[i]
      // U+FFFD marks unassigned bytes. Of several bytes for a character, use the one equal to it, or else the last.
      if (code !== 0xFFFD && (i === code || decodeBuf[code] !== code)) encodeBuf[code] = i
    }
    for (let code = 0xD800; code < 0xDC00; code++) encodeBuf[code] |= LEAD_SURROGATE
    this.encodeBuf = encodeBuf

    // ASCII runs can use native conversions only when ASCII bytes decode to themselves;
    // the characters then encode back to those bytes, by the rule above.
    let asciiCompatible = true
    for (let i = 0; i < 0x80; i++) {
      if (decodeBuf[i] !== i) asciiCompatible = false
    }
    this.asciiCompatible = asciiCompatible
  }

  get encoder () { return SBCSEncoder }
  get decoder () { return SBCSDecoder }

  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    return new SBCSEncoder(options, this, iconv.backend)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return new SBCSDecoder(options, this, iconv.backend)
  }
}

// Replaces the units with their bytes in place and returns how many bytes there are.
// Output trails input by a constant between surrogates, which keeps both loops tight.
function mapUnits (units: Uint16Array, end: number, table: Uint16Array, defaultCharByte: number) {
  let i = 0
  let length = 0
  while (i < end) {
    const shift = length - i
    for (; i + 3 < end; i += 4) {
      const a = table[units[i]]
      const b = table[units[i + 1]]
      const c = table[units[i + 2]]
      const d = table[units[i + 3]]
      const all = a | b | c | d
      if (all >= LEAD_SURROGATE) break
      const out = i + shift
      if (all < UNMAPPED) {
        units[out] = a
        units[out + 1] = b
        units[out + 2] = c
        units[out + 3] = d
      } else {
        units[out] = a < UNMAPPED ? a : defaultCharByte
        units[out + 1] = b < UNMAPPED ? b : defaultCharByte
        units[out + 2] = c < UNMAPPED ? c : defaultCharByte
        units[out + 3] = d < UNMAPPED ? d : defaultCharByte
      }
    }
    for (; i < end; i++) {
      const byte = table[units[i]]
      if (byte >= LEAD_SURROGATE) break
      units[i + shift] = byte < UNMAPPED ? byte : defaultCharByte
    }
    length = i + shift
    if (i < end) {
      // One replacement per surrogate pair.
      i += i + 1 < end && (units[i + 1] & 0xFC00) === 0xDC00 ? 2 : 1
      units[length++] = defaultCharByte
    }
  }
  return length
}

class SBCSEncoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare encodeBuf: Uint16Array

  #defaultCharByte: number
  #handler: EncodingHandler | undefined
  #pendingSurrogate = false
  #asciiCompatible: boolean

  constructor (opts: EncodeOptions | undefined, codec: SBCSCodec, backend: Backend<Bytes>) {
    this.backend = backend
    this.encodeBuf = codec.encodeBuf
    this.#asciiCompatible = codec.asciiCompatible
    this.#defaultCharByte = getDefaultCharByte(opts)
    if (typeof opts?.invalidCharHandler === "function") {
      this.#handler = new EncodingHandler(opts.invalidCharHandler, codec.encodingName)
    }
  }

  write (str: string) {
    if (this.#handler) return this.#writeWithHandler(str, false)
    return this.#encode(str, false)
  }

  /** Encodes complete input: equivalent to write(str) followed by end(), in one result. */
  encode (str: string) {
    if (this.#handler) return this.#writeWithHandler(str, true)
    return this.#encode(str, true)
  }

  #encode (str: string, final: boolean) {
    // Long ASCII runs use the backend's native encoder; its output equals this codec's for ASCII.
    if (str.length > ASCII_RUN_LENGTH && this.#asciiCompatible && !this.#pendingSurrogate) {
      const ascii = encodeAscii(this.backend, str)
      if (ascii) return ascii
      const nonAscii = str.search(NON_ASCII)
      if (nonAscii >= ASCII_RUN_LENGTH) {
        const prefix = this.backend.encodeString(str.slice(0, nonAscii), "utf8")
        return this.backend.concatByteResults([prefix, this.#encodeUnits(str.slice(nonAscii), final)])
      }
    }
    return this.#encodeUnits(str, final)
  }

  #encodeUnits (str: string, final: boolean) {
    let end = str.length
    const bytes = this.backend.allocBytes(end + Number(this.#pendingSurrogate))
    const table = this.encodeBuf
    const defaultCharByte = this.#defaultCharByte
    let offset = 0
    let length = 0
    // A lead surrogate left by an earlier write() is replaced once its successor is known.
    if (this.#pendingSurrogate && (end > 0 || final)) {
      this.#pendingSurrogate = false
      bytes[length++] = defaultCharByte
      if ((str.charCodeAt(0) & 0xFC00) === 0xDC00) offset++
    }
    if (!final && end > offset && (str.charCodeAt(end - 1) & 0xFC00) === 0xD800) {
      this.#pendingSurrogate = true
      end--
    }
    if (end - offset >= NATIVE_UNITS_LENGTH && this.backend.readUnits) {
      while (offset < end) {
        const units = this.backend.readUnits(str, offset)
        let count = Math.min(units.length, end - offset)
        // Leave a lead surrogate for the next read, which also has its successor.
        if (offset + count < end && (units[count - 1] & 0xFC00) === 0xD800) count--
        const written = mapUnits(units, count, table, defaultCharByte)
        bytes.set(units.subarray(0, written), length)
        offset += count
        length += written
      }
      return this.backend.bytesToResult(bytes, length)
    }
    while (offset < end) {
      const shift = length - offset
      let code = 0
      for (; offset < end; offset++) {
        code = str.charCodeAt(offset)
        const byte = table[code]
        if (byte >= UNMAPPED) break
        bytes[offset + shift] = byte
      }
      length = offset + shift
      if (offset === end) break
      // One replacement per surrogate pair.
      if ((code & 0xFC00) === 0xD800 && offset + 1 < end && (str.charCodeAt(offset + 1) & 0xFC00) === 0xDC00) offset++
      bytes[length++] = defaultCharByte
      offset++
    }
    return this.backend.bytesToResult(bytes, length)
  }

  #isRepresentable (char: string) {
    return char.length === 1 && (this.encodeBuf[char.charCodeAt(0)] & UNMAPPED) === 0
  }

  #writeWithHandler (str: string, final: boolean) {
    const output = new EncodingBuffer(this.backend, str.length)
    try {
      for (const { char, index } of this.#handler!.read(str, final)) {
        if (this.#isRepresentable(char)) {
          output.writeByte(this.encodeBuf[char.charCodeAt(0)])
          continue
        }
        const replacement = this.#handler!.resolve(char, index)
        if (replacement === null) {
          this.#handler!.clear()
          return null
        }
        if (replacement === undefined) {
          output.writeByte(this.#defaultCharByte)
        } else {
          for (const replacementChar of replacement) {
            if (!this.#isRepresentable(replacementChar)) throw this.#handler!.replacementError(replacementChar, index)
            output.writeByte(this.encodeBuf[replacementChar.charCodeAt(0)])
          }
        }
      }
      return output.finish()
    } catch (error) {
      this.#handler!.clear()
      throw error
    }
  }

  end () {
    if (this.#handler?.hasPending) return this.#writeWithHandler("", true)
    if (this.#pendingSurrogate) {
      this.#pendingSurrogate = false
      return this.backend.bytesToResult(this.backend.allocBytes(1, this.#defaultCharByte), 1)
    }
  }
}

class SBCSDecoder {
  declare decodeBuf: Uint16Array
  declare backend: Backend
  declare fatal: boolean
  declare encodingName: string
  #defaultCharUnicode: string
  #asciiCompatible: boolean

  constructor (opts: DecodeOptions | undefined, codec: SBCSCodec, backend: Backend) {
    this.decodeBuf = codec.decodeBuf
    this.#asciiCompatible = codec.asciiCompatible
    this.backend = backend
    this.fatal = !!opts?.fatal
    this.encodingName = codec.encodingName
    this.#defaultCharUnicode = getDefaultCharUnicode(opts)
  }

  write (buf: Uint8Array) {
    // Long ASCII runs decode natively: ASCII bytes are never invalid or replaced.
    // Checking the first run first keeps mixed text from paying for a full scan.
    const firstRun = Math.min(buf.length, ASCII_RUN_LENGTH)
    if (firstRun >= NATIVE_ASCII_MIN_BYTES && this.#asciiCompatible && !Array.isArray(buf) && asciiPrefixLength(buf, firstRun) === firstRun) {
      if (buf[buf.length - 1] < 0x80 && this.backend.isAscii?.(buf)) {
        return this.backend.decodeBytes(buf, "ascii")
      }
      const asciiLength = asciiPrefixLength(buf)
      if (asciiLength === buf.length) return this.backend.decodeBytes(buf, "ascii")
      return this.backend.decodeBytes(buf.subarray(0, asciiLength), "ascii") + this.#decodeBytes(buf.subarray(asciiLength))
    }
    return this.#decodeBytes(buf)
  }

  #decodeBytes (buf: Uint8Array) {
    const decodeBuf = this.decodeBuf
    const chars = getUnits(this.backend, buf.length)

    if (this.fatal) {
      for (let i = 0; i < buf.length; i++) {
        const code = decodeBuf[buf[i]]
        if (code === 0xFFFD) throw new TypeError("Invalid byte in " + this.encodingName)
        chars[i] = code
      }
    } else {
      for (let i = 0; i < buf.length; i++) {
        chars[i] = decodeBuf[buf[i]]
      }
    }
    const result = this.backend.rawCharsToResult(chars, buf.length)
    // Keep U+FFFD markers in the table; insert replacement text literally.
    return this.fatal || this.#defaultCharUnicode === "\uFFFD"
      ? result
      : result.replace(/\uFFFD/g, () => this.#defaultCharUnicode)
  }

  end (): undefined {}
}

export const _sbcs = SBCSCodec
