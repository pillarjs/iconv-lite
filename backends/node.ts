// NOTE: This backend uses Buffer APIs that are only available in Node v4.5+ and v5.10+.
import type { Backend } from "../lib/iconv.js"
import { isAscii } from "node:buffer"

// Up to this length, writing the bytes here is faster than a native call.
const SHORT_UTF16_LENGTH = 16
const units = new Uint16Array(4096)
const unitBytes = Buffer.from(units.buffer)
// Before Node.js 22.24, hex and Base64 read "\u0141" as "A", its low byte, instead of rejecting it.
const READS_LOW_BYTE = Buffer.from("\u0141a", "hex").length > 0
const fillBytes = Uint8Array.prototype.fill as (this: Buffer, value: number) => Buffer

export default {
  isAscii,
  encodeUtf16 (str, bigEndian) {
    if (str.length <= SHORT_UTF16_LENGTH) return encodeShortUtf16(str, bigEndian)
    const bytes = Buffer.from(str, "utf16le")
    return bigEndian ? bytes.swap16() : bytes
  },
  decodeUtf16 (bytes, bigEndian) {
    // Swap a copy: the input belongs to the caller.
    if (bigEndian) return Buffer.from(bytes).swap16().toString("ucs2")
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    return buf.toString("ucs2")
  },
  readUnits (str, start) {
    unitBytes.write(start === 0 && str.length <= units.length ? str : str.slice(start, start + units.length), "utf16le")
    return units
  },
  // Keep the internal encodings on Node's native conversion paths.
  encodeString (str, encoding) {
    /* v8 ignore next -- depends on the Node.js version */
    if (READS_LOW_BYTE && (encoding === "hex" || encoding === "base64") && Buffer.byteLength(str) !== str.length) return Buffer.alloc(0)
    return Buffer.from(str, encoding)
  },
  decodeBytes (bytes, encoding) {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    // For ASCII bytes both give the same text, and "binary" is faster.
    return buf.toString(encoding === "ascii" ? "binary" : encoding)
  },
  copyBytes (bytes) {
    return Buffer.from(bytes)
  },

  // Encoder string input: use str directly, .length, .charCodeAt(i).
  // Encoder bytes output: allocBytes() -> use Uint8Array -> bytesToResult().
  allocBytes (numBytes, fill) {
    // Buffer is also a Uint8Array, so callers can write into it directly.
    // Pool small allocations and initialize every byte before returning them.
    // This also avoids materializing a separate backing store in bytesToResult.
    // TypedArray fill skips Buffer#fill's argument handling, which dominates for short output.
    if (numBytes <= 1024) return fillBytes.call(Buffer.allocUnsafe(numBytes), fill ?? 0)
    return Buffer.alloc(numBytes, fill)
  },
  bytesToResult (bytes, finalLen) {
    // Do not retain the backing allocation when no bytes were produced.
    if (finalLen === 0) return Buffer.alloc(0)
    // Encoders allocate fresh bytes per call, so a fully written Buffer needs no extra view.
    if (finalLen === bytes.length && Buffer.isBuffer(bytes)) return bytes
    return Buffer.from(bytes.buffer, bytes.byteOffset, finalLen)
  },
  concatByteResults (bufs) {
    return Buffer.concat(bufs)
  },

  // Decoder bytes input: use only array access + .length, so both Buffer-s and Uint8Array-s work.
  // Decoder string output: allocRawChars -> use Uint16Array -> rawCharsToResult().
  allocRawChars (numChars) {
    return new Uint16Array(numChars)
  },
  rawCharsToResult (rawChars, finalLen) {
    if (finalLen === 0) {
      return ""
    }
    // Avoid exposing the backing ArrayBuffer for short outputs. Native UCS-2
    // conversion is faster once the character buffer exceeds 64 bytes.
    if (rawChars.length <= 32) {
      // Copying a short prefix is faster than creating a subarray view here.
      const chars = finalLen === rawChars.length ? rawChars : rawChars.slice(0, finalLen)
      return String.fromCharCode.apply(null, chars as unknown as number[])
    }
    return Buffer.from(rawChars.buffer, rawChars.byteOffset, finalLen * Uint16Array.BYTES_PER_ELEMENT)
      .toString("ucs2")
  }

} satisfies Backend<Buffer>

function encodeShortUtf16 (str: string, bigEndian: boolean) {
  const bytes = Buffer.alloc(str.length * 2)
  const low = bigEndian ? 1 : 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    bytes[i * 2 + low] = char
    bytes[i * 2 + 1 - low] = char >> 8
  }
  return bytes
}
