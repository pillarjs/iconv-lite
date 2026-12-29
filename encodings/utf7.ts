import type { Backend, WebIconv, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "../lib/iconv.js"

// UTF-7 (https://www.rfc-editor.org/rfc/rfc2152) and UTF-7-IMAP
// (https://www.rfc-editor.org/rfc/rfc3501#section-5.1.3), with native APIs shared by Node and browsers.

const PLUS = 0x2b // '+'
const MINUS = 0x2d // '-'
const AMP = 0x26 // '&'

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
// UTF-7-IMAP uses ',' instead of '/'.
const BASE64_IMAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+,"

// Base64 value -> output byte.
function buildBytes (alphabet: string) {
  const bytes = new Uint8Array(64)
  for (let value = 0; value < 64; value++) { bytes[value] = alphabet.charCodeAt(value) }
  return bytes
}

// Input byte -> Base64 value, or -1.
function buildInv (alphabet: string) {
  const inv = new Int8Array(256).fill(-1)
  for (let value = 0; value < alphabet.length; value++) { inv[alphabet.charCodeAt(value)] = value }
  return inv
}

const BASE64_BYTES = buildBytes(BASE64)
const BASE64_IMAP_BYTES = buildBytes(BASE64_IMAP)

const INV = buildInv(BASE64)
const INV_IMAP = buildInv(BASE64_IMAP)
// UTF-7-IMAP decoding is forgiving and also accepts a literal '/' as value 63.
INV_IMAP["/".charCodeAt(0)] = 63

// Characters written as is: RFC 2152 Set D, the optional Set O and whitespace.
const UTF7_DIRECT = new Uint8Array(128)
const UTF7_DIRECT_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789" + // letters + digits (Set D)
  "'(),-./:?" + // Set D punctuation
  "!\"#$%&*;<=>@[]^_`{|}" + // Set O (optional direct)
  " \t\n\r" // whitespace
for (let index = 0; index < UTF7_DIRECT_CHARS.length; index++) {
  UTF7_DIRECT[UTF7_DIRECT_CHARS.charCodeAt(index)] = 1
}

function utf7IsDirect (code: number) {
  return code < 128 && UTF7_DIRECT[code] === 1
}

// One native scan skips a whole direct run. Built from the same set; ] \ ^ - need escaping in a class.
const UTF7_NONDIRECT = new RegExp("[^" + UTF7_DIRECT_CHARS.replace(/[\]\\^-]/g, "\\$&") + "]", "g")

// One char per byte. "latin1" means windows-1252 here, which only differs from Latin-1 above ASCII.
const latin1Decoder = new TextDecoder("latin1")
// Below this, the backend's conversion costs less than the native call.
const LATIN1_DECODER_MIN_BYTES = 64

// Only for runs without surrogates: it would replace a lone one with U+FFFD.
const utf16leDecoder = new TextDecoder("utf-16le", { ignoreBOM: true })
// Below this, String.fromCharCode costs less than the native call.
const TEXT_DECODER_MIN_UNITS = 64

// Like utf16leDecoder, only for runs without surrogates.
const utf16beDecoder = new TextDecoder("utf-16be", { ignoreBOM: true })
// Node 25+ and modern browsers.
const HAS_FROM_BASE64 = typeof Uint8Array.fromBase64 === "function"
// Above this, fromBase64 beats atob.
const FROM_BASE64_MIN_UNITS = 128
// Below this, an inline decode beats the setup of atob and TextDecoder.
const SMALL_RUN_MAX_UNITS = 40

const NON_ASCII = /[\u0080-\uffff]/g
const HIGH_SURROGATE_AT_END = /[\uD800-\uDBFF]$/

// Bounds the argument count of String.fromCharCode.apply().
const CHARS_CHUNK = 8192

function charsFromUnits (units: Uint16Array, length: number) {
  let result = ""
  for (let offset = 0; offset < length; offset += CHARS_CHUNK) {
    result += String.fromCharCode.apply(null, units.subarray(offset, Math.min(offset + CHARS_CHUNK, length)) as unknown as number[])
  }
  return result
}

const asciiEncoder = new TextEncoder()
// Below this, copying per character is cheaper than encodeInto().
const DIRECT_BULK_MIN = 16

// Node 25+ and modern browsers.
const HAS_TO_BASE64 = typeof Uint8Array.prototype.toBase64 === "function"
// Above this, toBase64 beats the bit accumulator.
const TO_BASE64_MIN_UNITS = 64
// Reused UTF-16BE input for toBase64; grows lazily.
let base64Scratch = new Uint8Array(0)

// Writes the leftover bits (fewer than 6), padded with zeros.
function flushBase64Tail (out: Uint8Array, pos: number, bits: number, nbits: number, bytes: Uint8Array) {
  if (nbits > 0) { out[pos++] = bytes[(bits << (6 - nbits)) & 0x3f] }
  return pos
}

function copyDirectRun (str: string, from: number, to: number, out: Uint8Array, pos: number) {
  if (to - from >= DIRECT_BULK_MIN) {
    return pos + asciiEncoder.encodeInto(str.slice(from, to), out.subarray(pos)).written
  }
  for (let index = from; index < to; index++) { out[pos++] = str.charCodeAt(index) }
  return pos
}

// Writes a run as "+<Base64 of its UTF-16BE bytes>-".
function encodeBase64Run (str: string, from: number, to: number, out: Uint8Array, pos: number, bytes: Uint8Array) {
  // Serializing to UTF-16BE lets the native encoder pack the sextets.
  if (HAS_TO_BASE64 && to - from >= TO_BASE64_MIN_UNITS) {
    const byteCount = (to - from) * 2
    if (base64Scratch.length < byteCount) { base64Scratch = new Uint8Array(byteCount) }
    let bytePos = 0
    for (let index = from; index < to; index++) {
      const code = str.charCodeAt(index)
      base64Scratch[bytePos++] = code >> 8
      base64Scratch[bytePos++] = code & 0xff
    }
    out[pos++] = PLUS
    const view = byteCount === base64Scratch.length ? base64Scratch : base64Scratch.subarray(0, byteCount)
    pos += asciiEncoder.encodeInto(view.toBase64({ omitPadding: true }), out.subarray(pos)).written
    out[pos++] = MINUS
    return pos
  }

  out[pos++] = PLUS
  let bits = 0
  let nbits = 0
  for (let index = from; index < to; index++) {
    bits = (bits << 16) | str.charCodeAt(index)
    nbits += 16
    while (nbits >= 6) {
      nbits -= 6
      out[pos++] = bytes[(bits >> nbits) & 0x3f]
      bits &= (1 << nbits) - 1
    }
  }
  pos = flushBase64Tail(out, pos, bits, nbits, bytes)
  out[pos++] = MINUS
  return pos
}

class Utf7Codec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    return new Utf7Encoder(iconv.backend)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return new Utf7Decoder("+", INV, false, !!options?.fatal, iconv.backend)
  }

  get bomAware () { return true }
}

class Utf7IMAPCodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    return new Utf7IMAPEncoder(iconv.backend)
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return new Utf7Decoder("&", INV_IMAP, true, !!options?.fatal, iconv.backend)
  }

  get bomAware () { return true }
}

// Every run shifts in and out within one write(), so a trailing high surrogate waits for its pair.
class Utf7Encoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  #highSurrogate = ""

  constructor (backend: Backend<Bytes>) {
    this.backend = backend
  }

  write (str: string) {
    str = this.#highSurrogate + str
    const end = (str.charCodeAt(str.length - 1) & 0xFC00) === 0xD800 ? str.length - 1 : str.length
    this.#highSurrogate = str.slice(end)
    return this.encode(str.slice(0, end))
  }

  // A complete input has nothing to wait for.
  encode (str: string) {
    const length = str.length
    // Worst case: single shifted characters between direct ones, 6 bytes for every 2, such as "+AOk-a".
    const out = this.backend.allocBytes(length * 3 + 2)
    let pos = 0
    let cursor = 0

    while (cursor < length) {
      // Most direct runs are short: copy while scanning, and use the native scan only for the rest.
      const near = Math.min(length, cursor + DIRECT_BULK_MIN)
      let next = 0
      while (cursor < near && utf7IsDirect(next = str.charCodeAt(cursor))) {
        out[pos++] = next
        cursor++
      }
      if (cursor === near && cursor < length) {
        const directStart = cursor
        UTF7_NONDIRECT.lastIndex = cursor
        const match = UTF7_NONDIRECT.exec(str)
        cursor = match ? match.index : length
        pos = copyDirectRun(str, directStart, cursor, out, pos)
      }
      if (cursor >= length) { break }

      const code = str.charCodeAt(cursor)
      if (code === PLUS && (cursor + 1 >= length || utf7IsDirect(str.charCodeAt(cursor + 1)))) {
        // RFC 2152, Rule 2: a "+" before a direct character or the end is "+-".
        out[pos++] = PLUS
        out[pos++] = MINUS
        cursor++
        continue
      }

      let runEnd = cursor + 1
      while (runEnd < length && !utf7IsDirect(str.charCodeAt(runEnd))) { runEnd++ }
      pos = encodeBase64Run(str, cursor, runEnd, out, pos, BASE64_BYTES)
      cursor = runEnd
    }

    return this.backend.bytesToResult(out, pos)
  }

  end () {
    const str = this.#highSurrogate
    this.#highSurrogate = ""
    return str ? this.encode(str) : undefined
  }
}

// RFC 3501: only printable ASCII is direct, and every run ends with "-".
// Keeps a run open across writes, until a direct character or end().
class Utf7IMAPEncoder<Bytes extends Uint8Array> {
  declare backend: Backend<Bytes>
  declare inBase64: boolean
  declare bits: number
  declare nbits: number

  constructor (backend: Backend<Bytes>) {
    this.backend = backend
    this.inBase64 = false
    this.bits = 0
    this.nbits = 0
  }

  write (str: string) { return this.#encode(str, false) }

  // Closes the run in the same output, without a second result to concatenate.
  encode (str: string) { return this.#encode(str, true) }

  #encode (str: string, final: boolean) {
    // Worst case: single shifted characters between "&", 7 bytes for every 2, plus the end of an open run.
    const out = this.backend.allocBytes(str.length * 4 + 4)
    let { inBase64, bits, nbits } = this
    let pos = 0

    for (let cursor = 0; cursor < str.length; cursor++) {
      const code = str.charCodeAt(cursor)

      if (code >= 0x20 && code <= 0x7e) {
        if (inBase64) {
          pos = flushBase64Tail(out, pos, bits, nbits, BASE64_IMAP_BYTES)
          out[pos++] = MINUS
          inBase64 = false
          bits = nbits = 0
        }
        out[pos++] = code
        if (code === AMP) { out[pos++] = MINUS }
      } else {
        if (!inBase64) {
          out[pos++] = AMP
          inBase64 = true
        }
        // With 0, 2 or 4 bits left over, 16 more complete two or three Base64 characters.
        bits = (bits << 16) | code
        if (nbits === 0) {
          out[pos++] = BASE64_IMAP_BYTES[code >> 10]
          out[pos++] = BASE64_IMAP_BYTES[(code >> 4) & 0x3f]
          nbits = 4
        } else {
          nbits -= 2
          out[pos++] = BASE64_IMAP_BYTES[(bits >> (nbits + 12)) & 0x3f]
          out[pos++] = BASE64_IMAP_BYTES[(bits >> (nbits + 6)) & 0x3f]
          out[pos++] = BASE64_IMAP_BYTES[(bits >> nbits) & 0x3f]
        }
      }
    }

    if (final && inBase64) {
      pos = flushBase64Tail(out, pos, bits, nbits, BASE64_IMAP_BYTES)
      out[pos++] = MINUS
      inBase64 = false
      bits = nbits = 0
    }
    this.inBase64 = inBase64
    this.bits = bits
    this.nbits = nbits
    return this.backend.bytesToResult(out, pos)
  }

  end () {
    return this.inBase64 ? this.#encode("", true) : undefined
  }
}

// A run split across chunks decodes its aligned prefix and carries fewer than 8 characters.
// Ill-formed input (RFC 2152) becomes U+FFFD; lone surrogates pass through.
class Utf7Decoder {
  declare backend: Backend
  declare shiftIn: string
  declare inv: Int8Array<ArrayBufferLike>
  declare imap: boolean
  declare inBase64: boolean
  declare pending: string
  declare sawBase64: boolean
  declare units: Uint16Array<ArrayBuffer>
  #fatal: boolean
  #highSurrogate: string

  constructor (shiftIn: string, inv: Int8Array, imap: boolean, fatal: boolean, backend: Backend) {
    this.backend = backend
    this.shiftIn = shiftIn
    this.inv = inv
    this.imap = imap
    this.#fatal = fatal
    this.#highSurrogate = "" // With fatal: a high surrogate whose pair may come in the next write.

    this.inBase64 = false
    this.pending = "" // Base64 carried from the previous chunk, fewer than 8 characters.
    this.sawBase64 = false // Whether the current run has had any Base64 char (vs the "+-" literal).
    this.units = new Uint16Array(0) // Reused across runs; grows lazily.
  }

  #invalid () {
    if (this.#fatal) throw new TypeError("Invalid UTF-7 sequence")
    return "\uFFFD"
  }

  // With fatal, unpaired surrogates are errors too, as in UTF-16.
  #checkSurrogates (result: string, final: boolean) {
    result = this.#highSurrogate + result
    this.#highSurrogate = ""
    if (!final && HIGH_SURROGATE_AT_END.test(result)) {
      this.#highSurrogate = result.slice(-1)
      result = result.slice(0, -1)
    }
    return result.isWellFormed() ? result : this.#invalid()
  }

  // `length % 4` must not be 1: atob() and fromBase64() reject it. Lone surrogates pass through.
  _decodeBase64 (base64: string) {
    const length = base64.length

    // Short runs, the common case: no atob, typed array or TextDecoder setup.
    // `inv` already maps IMAP's ',' to 63.
    if (((length * 3) >> 3) < SMALL_RUN_MAX_UNITS) {
      const inv = this.inv
      let bits = 0
      let nbits = 0
      let result = ""
      for (let pos = 0; pos < length; pos++) {
        bits = (bits << 6) | inv[base64.charCodeAt(pos)]
        nbits += 6
        if (nbits >= 16) {
          nbits -= 16
          result += String.fromCharCode((bits >> nbits) & 0xffff)
          bits &= (1 << nbits) - 1
        }
      }
      return result
    }

    const std = this.imap ? base64.replace(/,/g, "/") : base64

    // Long runs: native from Base64 to string, unless a surrogate needs pairing by hand.
    if (HAS_FROM_BASE64 && ((std.length * 3) >> 3) >= FROM_BASE64_MIN_UNITS) {
      const bytes = Uint8Array.fromBase64(std, { lastChunkHandling: "loose" })
      const unitCount = bytes.length >> 1
      let hasSurrogate = false
      for (let bytePos = 0; bytePos < unitCount * 2; bytePos += 2) {
        if (bytes[bytePos] >= 0xd8 && bytes[bytePos] <= 0xdf) { hasSurrogate = true; break }
      }
      if (!hasSurrogate) {
        // Drops the odd byte of an incomplete last unit.
        return utf16beDecoder.decode(bytes.subarray(0, unitCount * 2))
      }
      if (this.units.length < unitCount) { this.units = new Uint16Array(unitCount) }
      const units = this.units
      for (let unitPos = 0, bytePos = 0; unitPos < unitCount; unitPos++, bytePos += 2) {
        units[unitPos] = (bytes[bytePos] << 8) | bytes[bytePos + 1]
      }
      return charsFromUnits(units, unitCount)
    }

    // Without fromBase64, or for medium runs.
    const bytes = atob(std)
    const unitCount = bytes.length >> 1
    if (this.units.length < unitCount) { this.units = new Uint16Array(unitCount) }
    const units = this.units
    let hasSurrogate = false
    for (let unitPos = 0, bytePos = 0; unitPos < unitCount; unitPos++, bytePos += 2) {
      const unit = (bytes.charCodeAt(bytePos) << 8) | bytes.charCodeAt(bytePos + 1)
      if (unit >= 0xd800 && unit <= 0xdfff) { hasSurrogate = true }
      units[unitPos] = unit
    }
    if (!hasSurrogate && unitCount >= TEXT_DECODER_MIN_UNITS) {
      return utf16leDecoder.decode(new Uint8Array(units.buffer, units.byteOffset, unitCount * 2))
    }
    return charsFromUnits(units, unitCount)
  }

  // A run must end on a 16-bit boundary with at most 4 padding bits, all zero; otherwise U+FFFD follows it.
  _decodeRun (base64: string) {
    const length = base64.length
    if (length === 0) { return "" }
    const leftover = (6 * length) % 16
    let bad = leftover > 4
    if (!bad && leftover > 0 && (this.inv[base64.charCodeAt(length - 1)] & ((1 << leftover) - 1)) !== 0) {
      bad = true
    }
    // A dangling char (length % 4 === 1) never completes a code unit, and atob() would reject the run.
    const decoded = this._decodeBase64(length % 4 === 1 ? base64.slice(0, -1) : base64)
    return bad ? decoded + this.#invalid() : decoded
  }

  write (buf: Uint8Array) {
    const chars = buf.length < LATIN1_DECODER_MIN_BYTES
      ? this.backend.decodeBytes(buf, "binary")
      : latin1Decoder.decode(buf)
    const length = chars.length
    let result = ""
    let cursor = 0
    // Valid UTF-7 is pure ASCII, so scan once, and only when a direct segment needs it.
    let hasNonAscii = -1

    while (cursor < length) {
      if (!this.inBase64) {
        const shift = chars.indexOf(this.shiftIn, cursor)
        const directEnd = shift === -1 ? length : shift
        if (directEnd > cursor) {
          if (hasNonAscii === -1) { hasNonAscii = chars.search(NON_ASCII) !== -1 ? 1 : 0 }
          const segment = chars.slice(cursor, directEnd)
          if (hasNonAscii === 0) {
            result += segment
          } else {
            result += this.#fatal && segment.search(NON_ASCII) !== -1 ? this.#invalid() : segment.replace(NON_ASCII, "�")
          }
        }
        if (shift === -1) { break }
        this.inBase64 = true
        this.sawBase64 = false
        cursor = shift + 1
      } else {
        let runEnd = cursor
        while (runEnd < length && this.inv[buf[runEnd]] !== -1) { runEnd++ }
        if (runEnd > cursor) { this.sawBase64 = true }
        if (runEnd === length) {
          // The run continues in the next chunk: decode whole groups of 8 characters (3 code units)
          // and carry the rest, so memory stays bounded.
          const accumulated = this.pending + chars.slice(cursor)
          const aligned = accumulated.length - (accumulated.length % 8)
          result += this._decodeBase64(accumulated.slice(0, aligned))
          this.pending = accumulated.slice(aligned)
          return this.#fatal ? this.#checkSurrogates(result, false) : result
        }
        const runChars = this.pending + chars.slice(cursor, runEnd)
        this.pending = ""
        const terminator = buf[runEnd]
        if (!this.sawBase64) {
          // "+-" is a literal "+"; any other non-Base64 character after the shift is ill-formed.
          result += terminator === MINUS ? this.shiftIn : this.#invalid()
        } else {
          result += this._decodeRun(runChars)
        }
        // A closing "-" is absorbed; any other terminator is read again as direct.
        cursor = terminator === MINUS ? runEnd + 1 : runEnd
        this.inBase64 = false
        this.sawBase64 = false
      }
    }

    return this.#fatal ? this.#checkSurrogates(result, false) : result
  }

  end () {
    // The closing "-" is optional at the end of input.
    let result = ""
    if (this.inBase64) result = this.sawBase64 ? this._decodeRun(this.pending) : this.#invalid()
    if (this.#fatal) result = this.#checkSurrogates(result, true)
    this.inBase64 = false
    this.pending = ""
    this.sawBase64 = false
    return result.length > 0 ? result : undefined
  }
}

export const utf7 = Utf7Codec
export const unicode11utf7 = "utf7"

export const utf7imap = Utf7IMAPCodec
