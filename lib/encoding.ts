import type { Backend } from "./iconv.js"

// Shorter strings are cheaper to read with charCodeAt() than with `backend.readUnits()`.
export const NATIVE_UNITS_LENGTH = 256

const NON_LATIN1 = /[\u0100-\uFFFF]/

// Encodes text that is entirely ASCII natively; returns undefined for any other text.
export function encodeAscii<Bytes extends Uint8Array> (backend: Backend<Bytes>, str: string) {
  const length = str.length
  // A scratch buffer is faster than native encoding for up to 64 bytes.
  if (length < (backend.allocScratch ? 65 : 16)) return
  if (length <= 64) {
    for (let i = 0; i < length; i++) if (str.charCodeAt(i) >= 0x80) return
    return backend.encodeString(str, "utf8")
  }
  if ((str.charCodeAt(0) | str.charCodeAt(length - 1)) >= 0x80 || NON_LATIN1.test(str)) return
  const bytes = backend.encodeString(str, "utf8")
  // Any other Latin-1 character takes two bytes in UTF-8.
  if (bytes.length === length) return bytes
}

// Writes four one- or two-byte codes at `pos` and returns the position after them.
export function writeCodes (bytes: Uint8Array, pos: number, a: number, b: number, c: number, d: number) {
  if (a > 0xFF && b > 0xFF && c > 0xFF && d > 0xFF) {
    bytes[pos] = a >> 8
    bytes[pos + 1] = a
    bytes[pos + 2] = b >> 8
    bytes[pos + 3] = b
    bytes[pos + 4] = c >> 8
    bytes[pos + 5] = c
    bytes[pos + 6] = d >> 8
    bytes[pos + 7] = d
    return pos + 8
  }
  // Mixed lengths defeat branch prediction: advance past the high byte only when there is one.
  bytes[pos] = a >> 8
  pos += (0xFF - a) >>> 31
  bytes[pos++] = a
  bytes[pos] = b >> 8
  pos += (0xFF - b) >>> 31
  bytes[pos++] = b
  bytes[pos] = c >> 8
  pos += (0xFF - c) >>> 31
  bytes[pos++] = c
  bytes[pos] = d >> 8
  pos += (0xFF - d) >>> 31
  bytes[pos++] = d
  return pos
}
