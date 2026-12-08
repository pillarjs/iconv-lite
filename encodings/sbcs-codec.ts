import type { Backend, WebIconv, EncodeOptions, DecodeOptions } from "../lib/iconv.js"
import { EncodingHandler, EncodingBuffer, getDefaultCharByte, DEFAULT_CHAR_BYTE } from "../lib/encoding-handler.js"
import { getDefaultCharUnicode, asciiPrefixLength } from "../lib/decoding.js"

interface SBCSOptions { encodingName: string, type?: string, chars: string }

// Shorter strings are cheaper to encode in the table loop than to scan first.
const ASCII_RUN_LENGTH = 64
const NON_ASCII = /[\u0080-\uFFFF]/

class SBCSCodec {
  declare decodeBuf: Uint16Array
  declare encodingName: string
  declare encodeBuf: Uint8Array
  declare unitTable: Uint8Array
  declare asciiCompatible: boolean
  declare asciiDecodes: boolean

  constructor (codecOptions: SBCSOptions, iconv: WebIconv) {
    if (!codecOptions) {
      throw new Error("SBCS codec is called without the data.")
    }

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
    const encodeBuf = iconv.backend.allocBytes(65536, DEFAULT_CHAR_BYTE)
    for (let i = 0; i < decodeBuf.length; i++) {
      const code = decodeBuf[i]
      // U+FFFD marks unassigned bytes, not an encodable character.
      if (code !== 0xFFFD) encodeBuf[code] = i
    }
    this.encodeBuf = encodeBuf

    // The encoder's inner loop leaves only on DEFAULT_CHAR_BYTE, so lead surrogates must map to it.
    // Only a custom table can map one; give it a copy instead of changing the shared table.
    let unitTable = encodeBuf
    for (let code = 0xD800; code < 0xDC00; code++) {
      if (encodeBuf[code] !== DEFAULT_CHAR_BYTE) {
        unitTable = encodeBuf.slice()
        unitTable.fill(DEFAULT_CHAR_BYTE, 0xD800, 0xDC00)
        break
      }
    }
    this.unitTable = unitTable

    // ASCII runs can use native conversions only when ASCII bytes decode to themselves,
    // and, for encoding, ASCII characters also encode back to those bytes.
    let asciiDecodes = true
    let asciiCompatible = true
    for (let i = 0; i < 0x80; i++) {
      if (decodeBuf[i] !== i) asciiDecodes = asciiCompatible = false
      else if (encodeBuf[i] !== i) asciiCompatible = false
    }
    this.asciiDecodes = asciiDecodes
    this.asciiCompatible = asciiCompatible
  }

  get encoder () { return SBCSEncoder }
  get decoder () { return SBCSDecoder }

  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>) {
    return new SBCSEncoder(options, this, iconv.backend)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) {
    return new SBCSDecoder(options, this, iconv.backend)
  }
}

class SBCSEncoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare encodeBuf: Uint8Array
  declare unitTable: Uint8Array
  declare decodeBuf: Uint16Array

  #defaultCharByte: number
  #handler: EncodingHandler | undefined
  #pendingSurrogate = false
  #asciiCompatible: boolean

  constructor (opts: EncodeOptions | undefined, codec: SBCSCodec, backend: Backend<Bytes>) {
    this.backend = backend
    this.encodeBuf = codec.encodeBuf
    this.unitTable = codec.unitTable
    this.decodeBuf = codec.decodeBuf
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
    if (str.length >= ASCII_RUN_LENGTH && this.#asciiCompatible && !this.#pendingSurrogate) {
      const nonAscii = str.search(NON_ASCII)
      if (nonAscii === -1) return this.backend.encodeString(str, "utf8")
      if (nonAscii >= ASCII_RUN_LENGTH) {
        const prefix = this.backend.encodeString(str.slice(0, nonAscii), "utf8")
        return this.backend.concatByteResults([prefix, this.#encodeUnits(str.slice(nonAscii), final)])
      }
    }
    return this.#encodeUnits(str, final)
  }

  #encodeUnits (str: string, final: boolean) {
    const strLength = str.length
    const bytes = this.backend.allocBytes(strLength + Number(this.#pendingSurrogate))
    const unitTable = this.unitTable
    const defaultCharByte = this.#defaultCharByte
    let offset = 0
    let length = 0
    // A lead surrogate left by an earlier write() is replaced once its successor is known.
    if (this.#pendingSurrogate && (strLength > 0 || final)) {
      this.#pendingSurrogate = false
      bytes[length++] = defaultCharByte
      if ((str.charCodeAt(0) & 0xFC00) === 0xDC00) offset++
    }
    while (offset < strLength) {
      // Mapped characters take the tight loop, where output trails input by a constant.
      const shift = length - offset
      let code = 0
      for (; offset < strLength; offset++) {
        code = str.charCodeAt(offset)
        const byte = unitTable[code]
        if (byte === DEFAULT_CHAR_BYTE) break
        bytes[offset + shift] = byte
      }
      length = offset + shift
      if (offset === strLength) break

      // DEFAULT_CHAR_BYTE marks "?" itself, unassigned characters and lead surrogates.
      if ((code & 0xFC00) === 0xD800) {
        if (offset + 1 === strLength) {
          // Complete input has no successor to wait for.
          if (final) bytes[length++] = defaultCharByte
          else this.#pendingSurrogate = true
          break
        }
        // One replacement per surrogate pair.
        if ((str.charCodeAt(offset + 1) & 0xFC00) === 0xDC00) offset++
        bytes[length++] = defaultCharByte
      } else {
        bytes[length++] = code !== 0xFFFD && code === this.decodeBuf[DEFAULT_CHAR_BYTE] ? DEFAULT_CHAR_BYTE : defaultCharByte
      }
      offset++
    }
    return this.backend.bytesToResult(bytes, length)
  }

  #isRepresentable (char: string) {
    const code = char.charCodeAt(0)
    return char.length === 1 && code !== 0xFFFD &&
      (this.encodeBuf[code] !== DEFAULT_CHAR_BYTE || code === this.decodeBuf[DEFAULT_CHAR_BYTE])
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
  #asciiDecodes: boolean

  constructor (opts: DecodeOptions | undefined, codec: SBCSCodec, backend: Backend) {
    this.decodeBuf = codec.decodeBuf
    this.#asciiDecodes = codec.asciiDecodes
    this.backend = backend
    this.fatal = !!opts?.fatal
    this.encodingName = codec.encodingName
    this.#defaultCharUnicode = getDefaultCharUnicode(opts)
  }

  write (buf: Uint8Array) {
    // Long ASCII runs decode natively: ASCII bytes are never invalid or replaced.
    // Checking the first run first keeps mixed text from paying for a full scan.
    if (buf.length >= ASCII_RUN_LENGTH && this.#asciiDecodes && !Array.isArray(buf) &&
        asciiPrefixLength(buf, ASCII_RUN_LENGTH) === ASCII_RUN_LENGTH) {
      if (buf[buf.length - 1] < 0x80 && this.backend.isAscii?.(buf)) {
        return this.backend.decodeBytes(buf, "binary")
      }
      const asciiLength = asciiPrefixLength(buf)
      if (asciiLength === buf.length) return this.backend.decodeBytes(buf, "binary")
      if (asciiLength >= ASCII_RUN_LENGTH) {
        return this.backend.decodeBytes(buf.subarray(0, asciiLength), "binary") + this.#decodeBytes(buf.subarray(asciiLength))
      }
    }
    return this.#decodeBytes(buf)
  }

  #decodeBytes (buf: Uint8Array) {
    const decodeBuf = this.decodeBuf
    const chars = this.backend.allocRawChars(buf.length)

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
    const result = this.backend.rawCharsToResult(chars, chars.length)
    // Keep U+FFFD markers in the table; insert replacement text literally.
    return this.fatal || this.#defaultCharUnicode === "\uFFFD"
      ? result
      : result.replace(/\uFFFD/g, () => this.#defaultCharUnicode)
  }

  end (): undefined {}
}

export const _sbcs = SBCSCodec
