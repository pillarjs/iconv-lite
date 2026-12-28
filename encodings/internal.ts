import type { Backend, WebIconv, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "../lib/iconv.js"
import type { CodecConstructor } from "../lib/encoding-registry.js"
// Keep streaming state here and delegate platform-specific conversions to the
// backend: native Buffer operations in Node, Web APIs and typed arrays in browsers.

import { TextEncoderWithHandler, LONE_SURROGATES, NON_BINARY } from "../lib/encoding-handler.js"
import { getDefaultCharUnicode } from "../lib/decoding.js"
import { BOM_BYTES } from "../lib/bom-handling.js"

// ------------------------------------------------------------------------------

interface InternalOptions { encodingName: string, bomAware?: boolean }

// One codec class per encoding family, so iconv-lite/codecs bundles only the classes a codec uses.
class Utf8Codec {
  declare bomAware: boolean | undefined

  constructor (codecOptions: InternalOptions) {
    this.bomAware = codecOptions.bomAware
  }

  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    const encoder = new InternalEncoderUtf8(iconv.backend)
    return typeof options?.invalidCharHandler === "function"
      ? new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, "utf8", LONE_SURROGATES, "\uFFFD")
      : encoder
  }

  createDecoder (options: DecodeOptions | undefined): DecoderStream {
    return new InternalDecoder(options)
  }
}

class Cesu8Codec {
  declare bomAware: boolean | undefined

  constructor (codecOptions: InternalOptions) {
    this.bomAware = codecOptions.bomAware
  }

  createEncoder<Bytes extends Uint8Array> (_options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    return new InternalEncoderCesu8(iconv.backend)
  }

  createDecoder (options: DecodeOptions | undefined): DecoderStream {
    return new InternalDecoderCesu8(getDefaultCharUnicode(options), !!options?.fatal)
  }
}

class BytesCodec {
  declare enc: "binary" | "hex" | "base64"

  constructor (codecOptions: InternalOptions) {
    this.enc = codecOptions.encodingName as BytesCodec["enc"]
  }

  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    const encoder = this.enc === "binary"
      ? new InternalEncoderBinary(iconv.backend)
      : new InternalEncoderBaseN(iconv.backend, this.enc)
    if (typeof options?.invalidCharHandler !== "function") return encoder
    const invalid = this.enc === "binary" ? NON_BINARY : this.enc === "hex" ? NON_HEX_CHARACTERS : NON_BASE64_CHARACTERS
    return new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, this.enc, invalid)
  }

  createDecoder (_options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return this.enc === "base64" ? new InternalDecoderBase64(iconv.backend) : new InternalDecoderBytes(iconv.backend, this.enc)
  }
}

// ------------------------------------------------------------------------------

class InternalDecoder {
  declare decoder: TextDecoder

  constructor (options: DecodeOptions | undefined) {
    // Leave BOM handling to iconv-lite's wrapper, including stripBOM callbacks.
    this.decoder = new TextDecoder("utf-8", { ignoreBOM: true, fatal: !!options?.fatal })
  }

  write (buf: Uint8Array) {
    return this.decoder.decode(buf, { stream: true })
  }

  end () {
    // Final flush (stream: false) so a trailing incomplete sequence is finalized: replaced with
    // U+FFFD, or (in fatal mode) raised as an error, per the WHATWG Encoding Standard.
    return this.decoder.decode()
  }
}

// Binary and hex convert each chunk independently.
class InternalDecoderBytes {
  declare backend: Backend
  declare enc: "binary" | "hex" | "base64"

  constructor (backend: Backend, encoding: "binary" | "hex" | "base64") {
    this.backend = backend
    this.enc = encoding
  }

  // A complete input can be converted directly without retaining a copy.
  decode (buf: Uint8Array) {
    return this.backend.decodeBytes(buf, this.enc)
  }

  write (buf: Uint8Array) {
    return this.decode(buf)
  }

  end () {
    return ""
  }
}

// Base64 retains at most two bytes so padding appears only on final flush.
class InternalDecoderBase64 extends InternalDecoderBytes {
  #pending = new Uint8Array(3)
  #pendingLength = 0

  constructor (backend: Backend) {
    super(backend, "base64")
  }

  write (buf: Uint8Array) {
    let result = ""
    if (this.#pendingLength > 0) {
      const length = Math.min(3 - this.#pendingLength, buf.length)
      this.#pending.set(buf.subarray(0, length), this.#pendingLength)
      this.#pendingLength += length
      if (this.#pendingLength < 3) return ""
      result = this.decode(this.#pending)
      this.#pendingLength = 0
      buf = buf.subarray(length)
    }

    const completeLength = buf.length - (buf.length % 3)
    if (completeLength > 0) result += this.decode(buf.subarray(0, completeLength))
    this.#pending.set(buf.subarray(completeLength))
    this.#pendingLength = buf.length - completeLength
    return result
  }

  end () {
    const result = this.decode(this.#pending.subarray(0, this.#pendingLength))
    this.#pendingLength = 0
    return result
  }
}

// ------------------------------------------------------------------------------
// Binary accepts only characters up to U+00FF: https://infra.spec.whatwg.org/#isomorphic-encode

// Finds the same characters as NON_BINARY, about 5x faster without the "u" flag.
const ABOVE_BYTE = /[\u0100-\uFFFF]/

function invalidCharacter (char: string, encoding: string, index: number) {
  return new TypeError("Invalid character " + JSON.stringify(char) + " in " + encoding + " at index " + index)
}

class InternalEncoderBinary<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>

  constructor (backend: Backend<Bytes>) {
    this.backend = backend
  }

  write (str: string) {
    // Backends keep the low byte of other characters.
    const index = str.search(ABOVE_BYTE)
    if (index >= 0) throw invalidCharacter(String.fromCodePoint(str.codePointAt(index)!), "binary", index)
    return this.backend.encodeString(str, "binary")
  }

  end (): undefined {}
}

// ------------------------------------------------------------------------------
// Invalid text is an error. Base64 follows https://infra.spec.whatwg.org/#forgiving-base64-decode, which
// ignores ASCII whitespace; hex follows https://www.rfc-editor.org/rfc/rfc4648#section-8.

const HEX_GROUP = /^[0-9A-Fa-f]*$/
const BASE64_GROUP = /^[A-Za-z0-9+/]*={0,2}$/
const WHITESPACE = /[\t\n\f\r ]+/g
// For invalidCharHandler. Misplaced padding is left for the encoder to report.
const NON_HEX_CHARACTERS = /[^0-9A-Fa-f]/gu
const NON_BASE64_CHARACTERS = /[^A-Za-z0-9+/=\t\n\f\r ]/gu

// atob() applies the same rules natively, faster than removing the whitespace.
function isForgivingBase64 (str: string, bytes: number) {
  try { return atob(str).length === bytes } catch { return false }
}

class InternalEncoderBaseN<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare enc: "hex" | "base64"
  #pending = "" // Checked characters of an incomplete group, or the padded last one.

  constructor (backend: Backend<Bytes>, encoding: "hex" | "base64") {
    this.backend = backend
    this.enc = encoding
  }

  // A complete input needs no split into groups.
  encode (str: string) {
    const bytes = this.backend.encodeString(str, this.enc)
    if (this.#isValid(str, bytes.length) || (this.enc === "base64" && isForgivingBase64(str, bytes.length))) return bytes
    return this.#reject(str, 0)
  }

  write (str: string) {
    const pending = this.#pending
    return this.#writeGroups(pending + str) ??
      (this.enc === "base64" ? this.#writeGroups(pending + str.replace(WHITESPACE, "")) : undefined) ??
      this.#reject(pending + str, pending.length)
  }

  end () {
    const text = this.#pending
    this.#pending = ""
    return text === "" ? undefined : this.encode(text)
  }

  // Backends skip invalid characters or stop at them, so only valid text gives every byte.
  // False also for valid Base64 with whitespace.
  #isValid (str: string, bytes: number) {
    if (this.enc === "hex") return bytes === str.length / 2
    const padding = !str.endsWith("=") ? 0 : str.endsWith("==") ? 2 : 1
    // Base64 may omit its padding, but not part of it.
    const extra = str.length % 4
    return bytes === Math.floor((str.length - padding) * 3 / 4) && extra !== 1 && (padding === 0 || extra === 0) &&
      // Backends also accept the base64url alphabet.
      !str.includes("-") && !str.includes("_")
  }

  // Returns undefined, and keeps the state, if the text is invalid or has whitespace.
  #writeGroups (text: string) {
    const size = this.enc === "hex" ? 2 : 4
    // Hold a padded group until end(), so that any later character is rejected.
    const length = this.enc === "base64" && text.endsWith("=") ? text.length - 1 : text.length
    const complete = length - length % size
    const head = text.slice(0, complete)
    const rest = text.slice(complete)
    if (head.endsWith("=") || !(this.enc === "hex" ? HEX_GROUP : BASE64_GROUP).test(rest)) return undefined
    const bytes = this.backend.encodeString(head, this.enc)
    if (!this.#isValid(head, bytes.length)) return undefined
    this.#pending = rest
    return bytes
  }

  // `offset` is where the current write starts in `text`.
  #reject (text: string, offset: number): never {
    const invalid = this.enc === "hex" ? NON_HEX_CHARACTERS : NON_BASE64_CHARACTERS
    let index = -offset
    let padding = 0
    for (const char of text) {
      // Padding can only be last: after it, any character above the space is invalid too.
      if (char.search(invalid) >= 0 || (char === "=" ? ++padding > 2 : padding > 0 && char > " ")) {
        throw invalidCharacter(char, this.enc, index)
      }
      index += char.length
    }
    throw new TypeError("Incomplete " + this.enc + " input")
  }
}

// ------------------------------------------------------------------------------
// CESU-8 encoder is also special.

class InternalEncoderCesu8<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>

  constructor (backend: Backend<Bytes>) {
    this.backend = backend
  }

  write (str: string) {
    const buf = new Uint8Array(str.length * 3); let bufIdx = 0
    for (let i = 0; i < str.length; i++) {
      const charCode = str.charCodeAt(i)
      // Naive implementation, but it works because CESU-8 is especially easy
      // to convert from UTF-16 (which all JS strings are encoded in).
      if (charCode < 0x80) { buf[bufIdx++] = charCode } else if (charCode < 0x800) {
        buf[bufIdx++] = 0xC0 + (charCode >>> 6)
        buf[bufIdx++] = 0x80 + (charCode & 0x3f)
      } else { // charCode will always be < 0x10000 in javascript.
        buf[bufIdx++] = 0xE0 + (charCode >>> 12)
        buf[bufIdx++] = 0x80 + ((charCode >>> 6) & 0x3f)
        buf[bufIdx++] = 0x80 + (charCode & 0x3f)
      }
    }
    return this.backend.bytesToResult(buf, bufIdx)
  }

  end (): undefined {}
}

// ------------------------------------------------------------------------------
// CESU-8 preserves UTF-16 code units, including lone surrogates. TextDecoder's
// UTF-8 decoder rejects these, so decode CESU-8 directly from bytes.

const CESU8_BOM = [0xEF, 0xBB, 0xBF] as const

class InternalDecoderCesu8 {
  declare acc: number
  declare contBytes: number
  declare accBytes: number
  #defaultCharUnicode: string
  #fatal: boolean

  get [BOM_BYTES] () { return CESU8_BOM }

  constructor (defaultCharUnicode: string, fatal: boolean) {
    this.acc = 0
    this.contBytes = 0
    this.accBytes = 0
    this.#defaultCharUnicode = defaultCharUnicode
    this.#fatal = fatal
  }

  #invalid () {
    if (this.#fatal) throw new TypeError("Invalid CESU-8 sequence")
    return this.#defaultCharUnicode
  }

  write (buf: Uint8Array) {
    let acc = this.acc; let contBytes = this.contBytes; let accBytes = this.accBytes
    let res = ""
    for (let i = 0; i < buf.length; i++) {
      const curByte = buf[i]
      if ((curByte & 0xC0) !== 0x80) { // Leading byte
        if (contBytes > 0) { // Previous code is invalid
          res += this.#invalid()
          contBytes = 0
        }

        if (curByte < 0x80) { // Single-byte code
          res += String.fromCharCode(curByte)
        } else if (curByte < 0xE0) { // Two-byte code
          acc = curByte & 0x1F
          contBytes = 1; accBytes = 1
        } else if (curByte < 0xF0) { // Three-byte code
          acc = curByte & 0x0F
          contBytes = 2; accBytes = 1
        } else { // Four or more are not supported for CESU-8.
          res += this.#invalid()
        }
      } else { // Continuation byte
        if (contBytes > 0) { // We're waiting for it.
          acc = (acc << 6) | (curByte & 0x3f)
          contBytes--; accBytes++
          if (contBytes === 0) {
            // Check for overlong encoding, but support Modified UTF-8 (encoding NULL as C0 80)
            if (accBytes === 2 && acc < 0x80 && acc > 0) {
              res += this.#invalid()
            } else if (accBytes === 3 && acc < 0x800) {
              res += this.#invalid()
            } else {
              // Actually add character.
              res += String.fromCharCode(acc)
            }
          }
        } else { // Unexpected continuation byte
          res += this.#invalid()
        }
      }
    }
    this.acc = acc; this.contBytes = contBytes; this.accBytes = accBytes
    return res
  }

  end () {
    if (this.contBytes > 0) {
      this.contBytes = 0
      return this.#invalid()
    }
  }
}

// ------------------------------------------------------------------------------
// check the chunk boundaries for surrogate pair

class InternalEncoderUtf8<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare highSurrogate: string

  constructor (backend: Backend<Bytes>) {
    this.backend = backend
    this.highSurrogate = ""
  }

  write (str: string) {
    if (this.highSurrogate) {
      str = this.highSurrogate + str
      this.highSurrogate = ""
    }

    if (str.length > 0) {
      const charCode = str.charCodeAt(str.length - 1)
      if (charCode >= 0xd800 && charCode < 0xdc00) {
        this.highSurrogate = str[str.length - 1]
        str = str.slice(0, str.length - 1)
      }
    }

    return this.backend.encodeString(str, "utf8")
  }

  end () {
    if (this.highSurrogate) {
      const str = this.highSurrogate
      this.highSurrogate = ""
      return this.backend.encodeString(str, "utf8")
    }
  }
}

// Export the internal encodings shared by Node and browsers.
// iconv-lite/codecs imports each codec class by name; see generation/gen-codecs.ts.

export const utf8 = { type: "_utf8", bomAware: true }
export const cesu8 = { type: "_cesu8", bomAware: true }
export const unicode11utf8 = "utf8"

// NOTE: utf-16le/ucs2 are in utf16.js.

export const binary = { type: "_bytes" }
export const base64 = { type: "_bytes" }
export const hex = { type: "_bytes" }

export const _utf8: CodecConstructor = Utf8Codec
export const _cesu8: CodecConstructor = Cesu8Codec
export const _bytes: CodecConstructor = BytesCodec
