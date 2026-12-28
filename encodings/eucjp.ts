import type { Backend, WebIconv, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "../lib/iconv.js"
import { getDefaultCharByte, TextEncoderWithHandler } from "../lib/encoding-handler.js"
import { getDefaultCharUnicode, replaceDecodeErrors, asciiPrefixLength, getUnits, NATIVE_ASCII_MIN_BYTES } from "../lib/decoding.js"
import { encodeAscii, writeCodes } from "../lib/encoding.js"
import { getJis0208, getJis0212 } from "./jis.js"

type EncodeTable = Uint16Array[]
let encodeTable: EncodeTable | undefined
let legacyTable: Uint16Array | undefined

function getEncodeTable () {
  if (encodeTable) return encodeTable
  const empty = new Uint16Array(256)
  const table: EncodeTable = new Array(256).fill(empty)
  function set (code: number, value: number) {
    const page = code >>> 8
    if (table[page] === empty) table[page] = new Uint16Array(256)
    table[page][code & 0xFF] = value
  }
  // U+0000 stays 0, like unmapped characters: the encoder checks for ASCII first.
  for (let code = 1; code < 0x80; code++) set(code, code)
  // The encoder uses only index jis0208, its first pointer for duplicates.
  // https://encoding.spec.whatwg.org/#euc-jp-encoder
  const jis0208 = getJis0208()
  for (let pointer = 0; pointer < jis0208.length; pointer++) {
    const code = jis0208[pointer]
    if (code && !table[code >>> 8][code & 0xFF]) {
      set(code, ((0xA1 + Math.floor(pointer / 94)) << 8) | (0xA1 + pointer % 94))
    }
  }
  for (let code = 0xFF61; code <= 0xFF9F; code++) set(code, 0x8EA1 + code - 0xFF61)
  set(0xA5, 0x5C)
  set(0x203E, 0x7E)
  // WHATWG EUC-JP encoder maps MINUS SIGN to FULLWIDTH HYPHEN-MINUS.
  set(0x2212, 0xA1DD)
  encodeTable = table
  return table
}

// The second and third byte of each character that only JIS X 0212 holds, for `encodeLegacyChars`.
function getLegacyTable () {
  if (legacyTable) return legacyTable
  const table = new Uint16Array(0x10000)
  const jis0212 = getJis0212()
  for (let pointer = 0; pointer < jis0212.length; pointer++) {
    table[jis0212[pointer]] ||= ((0xA1 + Math.floor(pointer / 94)) << 8) | (0xA1 + pointer % 94)
  }
  table[0] = 0 // Unassigned cells.
  legacyTable = table
  return table
}

function encodeUnit (table: EncodeTable, code: number) {
  return table[code >>> 8][code & 0xFF]
}

class EucJpCodec {
  createEncoder<Bytes extends Uint8Array> (options: EncodeOptions | undefined, iconv: WebIconv<Bytes>): EncoderStream<Bytes> {
    const table = getEncodeTable()
    const legacy = options?.encodeLegacyChars ? getLegacyTable() : undefined
    const encoder = new EucJpEncoder(table, legacy, iconv.backend, getDefaultCharByte(options))
    return typeof options?.invalidCharHandler === "function"
      ? new TextEncoderWithHandler(encoder, iconv.backend, options.invalidCharHandler, "eucjp",
        char => {
          const code = char.charCodeAt(0)
          return char.length === 1 && (code < 0x80 || table[code >>> 8][code & 0xFF] !== 0 || !!legacy?.[code])
        }, "\uFFFD")
      : encoder
  }

  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv): DecoderStream {
    return new EucJpDecoder(iconv.backend, options)
  }
}

class EucJpEncoder<Bytes extends Uint8Array> {
  #table: EncodeTable
  #legacy: Uint16Array | undefined
  #backend: Backend<Bytes>
  #replacement: number
  #lead = false

  constructor (table: EncodeTable, legacy: Uint16Array | undefined, backend: Backend<Bytes>, replacement: number) {
    this.#table = table
    this.#legacy = legacy
    this.#backend = backend
    this.#replacement = replacement
  }

  write (str: string): Bytes {
    if (!this.#lead) {
      const ascii = encodeAscii(this.#backend, str)
      if (ascii) return ascii
      const nonAscii = str.length > 64 ? str.search(/[\u0080-\uFFFF]/) : 0
      if (nonAscii >= 64) {
        return this.#backend.concatByteResults([
          this.#backend.encodeString(str.slice(0, nonAscii), "utf8"), this.write(str.slice(nonAscii))
        ])
      }
    }
    const legacy = this.#legacy
    const maxLength = (str.length + Number(this.#lead)) * (legacy ? 3 : 2)
    const bytes = this.#backend.allocScratch?.(maxLength) ?? this.#backend.allocBytes(maxLength)
    const table = this.#table
    const replacement = this.#replacement
    let pos = 0
    let start = 0
    if (this.#lead && str.length) {
      this.#lead = false
      bytes[pos++] = replacement
      const first = str.charCodeAt(0)
      if (first >= 0xDC00 && first <= 0xDFFF) start = 1
    }
    let i = start
    while (i < str.length) {
      for (; i + 3 < str.length; i += 4) {
        const a = encodeUnit(table, str.charCodeAt(i))
        const b = encodeUnit(table, str.charCodeAt(i + 1))
        const c = encodeUnit(table, str.charCodeAt(i + 2))
        const d = encodeUnit(table, str.charCodeAt(i + 3))
        if (a === 0 || b === 0 || c === 0 || d === 0) break
        pos = writeCodes(bytes, pos, a, b, c, d)
      }
      for (const stop = Math.min(i + 4, str.length); i < stop; i++) {
        const code = str.charCodeAt(i)
        if (code < 0x80) { bytes[pos++] = code; continue }
        const mapped = table[code >>> 8][code & 0xFF]
        if (mapped === 0) {
          const legacyCode = legacy?.[code]
          if (legacyCode) {
            bytes[pos++] = 0x8F
            bytes[pos++] = legacyCode >>> 8
            bytes[pos++] = legacyCode
            continue
          }
          // Only unmapped characters can be surrogates. Keep their state handling
          // out of the common mapped-character path, replacing a pair just once.
          if (code >= 0xD800 && code <= 0xDBFF) {
            if (i + 1 === str.length) { this.#lead = true; continue }
            const next = str.charCodeAt(i + 1)
            if (next >= 0xDC00 && next <= 0xDFFF) i++
          }
          bytes[pos++] = replacement
          continue
        }
        if (mapped > 0xFF) bytes[pos++] = mapped >>> 8
        bytes[pos++] = mapped
      }
    }
    return this.#backend.bytesToResult(bytes, pos)
  }

  end () {
    if (!this.#lead) return undefined
    this.#lead = false
    return this.#backend.bytesToResult(new Uint8Array([this.#replacement]), 1)
  }
}

class EucJpDecoder {
  #backend: Backend
  #jis0208 = getJis0208()
  #jis0212 = getJis0212()
  #lead = 0
  #plane = false
  #replacement: string
  #fatal: boolean

  constructor (backend: Backend, options: DecodeOptions | undefined) {
    this.#backend = backend
    this.#replacement = getDefaultCharUnicode(options)
    this.#fatal = !!options?.fatal
  }

  write (input: Uint8Array): string {
    if (!input.length) return ""
    if (!this.#lead && input.length >= NATIVE_ASCII_MIN_BYTES) {
      if ((input[0] | input[input.length - 1]) < 0x80 && this.#backend.isAscii?.(input)) {
        return this.#backend.decodeBytes(input, "ascii")
      }
      const prefix = asciiPrefixLength(input)
      if (prefix === input.length) return this.#backend.decodeBytes(input, "ascii")
      if (prefix >= 64) return this.#backend.decodeBytes(input.subarray(0, prefix), "ascii") + this.write(input.subarray(prefix))
    }
    const chars = getUnits(this.#backend, input.length + Number(this.#lead !== 0))
    const errors = this.#replacement === "\uFFFD" ? undefined : [] as number[]
    let pos = 0
    let lead = this.#lead
    let plane = this.#plane
    const jis0208 = this.#jis0208
    const jis0212 = this.#jis0212
    for (let i = 0; i < input.length; i++) {
      if (!lead) {
        // Complete, assigned characters need no state; the first other byte takes the path below.
        for (; i + 1 < input.length; i++) {
          let code = input[i]
          if (code >= 0x80) {
            const row = code - 0xA1
            const cell = input[i + 1] - 0xA1
            if ((cell >>> 0) > 93) break
            if ((row >>> 0) <= 93) {
              code = jis0208[row * 94 + cell]
            } else if (code === 0x8E && cell <= 0xDF - 0xA1) {
              code = 0xFF61 + cell
            } else if (code === 0x8F && i + 2 < input.length && input[i + 2] >= 0xA1 && input[i + 2] <= 0xFE) {
              code = jis0212[cell * 94 + input[i + 2] - 0xA1]
              if (code !== 0) i++
            } else break
            if (code === 0) break
            i++
          }
          chars[pos++] = code
        }
        if (i === input.length) break
      }
      const byte = input[i]
      let code = 0
      if (lead) {
        if (lead === 0x8F && byte >= 0xA1 && byte <= 0xFE) {
          lead = byte
          plane = true
          continue
        }
        if (lead === 0x8E) {
          if (byte >= 0xA1 && byte <= 0xDF) code = 0xFF61 + byte - 0xA1
        } else if (lead >= 0xA1 && byte >= 0xA1 && byte <= 0xFE) {
          code = (plane ? jis0212 : jis0208)[(lead - 0xA1) * 94 + byte - 0xA1]
        }
        lead = 0
        plane = false
        if (!code && byte < 0x80) i-- // Restore ASCII after an invalid sequence.
      } else if (byte < 0x80) {
        chars[pos++] = byte
        continue
      } else if (byte === 0x8E || byte === 0x8F || (byte >= 0xA1 && byte <= 0xFE)) {
        lead = byte
        continue
      }
      if (!code) {
        if (this.#fatal) throw new TypeError("Invalid multibyte sequence")
        code = 0xFFFD
        errors?.push(pos)
      }
      chars[pos++] = code
    }
    this.#lead = lead
    this.#plane = plane
    return replaceDecodeErrors(this.#backend.rawCharsToResult(chars, pos), errors, this.#replacement)
  }

  end () {
    if (!this.#lead) return ""
    if (this.#fatal) throw new TypeError("Invalid multibyte sequence")
    this.#lead = 0
    this.#plane = false
    return this.#replacement
  }
}

export const eucjp = EucJpCodec
