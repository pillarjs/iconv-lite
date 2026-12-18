import type { Backend, DecodeOptions } from "./iconv.js"

// Creating an ArrayBuffer dominates short decodes, so decoders share one for their output units.
// Small arrays live on V8's heap and don't need it.
const SMALL_UNITS = 32
const SHARED_UNITS = 8192
let sharedUnits: Uint16Array | undefined

// Shorter input converts to a string without a native decoder, which is cheaper.
export const NATIVE_ASCII_MIN_BYTES = SMALL_UNITS + 1

// Returns at least `length` units, valid only until the next call: convert them to a string before returning.
export function getUnits (backend: Backend, length: number) {
  return length <= SMALL_UNITS || length > SHARED_UNITS
    ? backend.allocRawChars(length)
    : (sharedUnits ??= new Uint16Array(SHARED_UNITS))
}

export function getDefaultCharUnicode (options: DecodeOptions | undefined) {
  const replacement = options?.defaultCharUnicode
  if (replacement === undefined) return "\uFFFD"
  if (typeof replacement !== "string") throw new TypeError("defaultCharUnicode must be a string")
  return replacement
}

// Replace only recorded errors, preserving U+FFFD decoded from valid input.
// Positions refer to UTF-16 code units before inserting replacement text.
export function replaceDecodeErrors (text: string, errors: number[] | undefined, replacement: string) {
  if (!errors?.length) return text
  const parts = []
  let start = 0
  for (const index of errors) {
    parts.push(text.slice(start, index), replacement)
    start = index + 1
  }
  parts.push(text.slice(start))
  return parts.join("")
}

// Below this many bytes, creating the word view costs more than it saves.
const WORD_SCAN_MIN_BYTES = 256
const NON_ASCII_WORD = 0x80808080 | 0

// Reject mixed blocks early; the byte view may have a nonzero offset.
// Scans at most the first `end` bytes.
export function asciiPrefixLength (bytes: Uint8Array, end = bytes.length) {
  let i = 0
  if (end >= WORD_SCAN_MIN_BYTES) {
    // Int32Array needs 4-byte alignment.
    for (; (bytes.byteOffset + i) % 4 !== 0; i++) if (bytes[i] & 0x80) return i
    const words = new Int32Array(bytes.buffer, bytes.byteOffset + i, (end - i) >> 2)
    let k = 0
    while (k + 3 < words.length && ((words[k] | words[k + 1] | words[k + 2] | words[k + 3]) & NON_ASCII_WORD) === 0) k += 4
    i += k * 4
  }
  for (; i + 7 < end; i += 8) {
    if ((bytes[i] | bytes[i + 1] | bytes[i + 2] | bytes[i + 3] |
      bytes[i + 4] | bytes[i + 5] | bytes[i + 6] | bytes[i + 7]) & 0x80) break
  }
  for (; i < end; i++) if (bytes[i] & 0x80) return i
  return end
}
