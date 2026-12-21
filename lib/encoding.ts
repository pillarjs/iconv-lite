import type { Backend } from "./iconv.js"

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
