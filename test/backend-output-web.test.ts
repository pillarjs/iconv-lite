import { expect } from "vitest"
import backend from "../backends/web.js"

describe("Web backend byte output", function () {
  for (const length of [0, 1, 63, 64, 65, 200]) {
    it(`returns the written prefix of ${length} bytes in its own memory`, function () {
      const bytes = backend.allocBytes(length, 0xA5)
      expect(Array.from(bytes)).toEqual(new Array(length).fill(0xA5))
      for (let i = 0; i < length; i++) bytes[i] = i & 0xFF
      const written = Math.max(0, length - 3)
      const result = backend.bytesToResult(bytes, written)
      expect(Array.from(result)).toEqual(Array.from(bytes.subarray(0, written)))
      expect(backend.bytesToResult(bytes, length)).toBe(bytes)
      // Results never share memory with later allocations.
      backend.allocBytes(length, 0xFF)
      expect(Array.from(result)).toEqual(Array.from({ length: written }, (_, i) => i & 0xFF))
    })
  }

  it("concatenates results", function () {
    const result = backend.concatByteResults([new Uint8Array([1, 2]), new Uint8Array(0), new Uint8Array([3])])
    expect(Array.from(result)).toEqual([1, 2, 3])
  })
})

describe("Web backend character output", function () {
  // BMP only: cutting a surrogate pair would leave a lone surrogate.
  const text = "a\0\uFEFF\u4E2D\u00E9".repeat(40)
  for (const capacity of [1, 8, 32, 33, 64, 200]) {
    for (const finalLen of [0, 1, Math.min(capacity, 32), capacity]) {
      it(`converts ${finalLen} of ${capacity} code units`, function () {
        const chars = backend.allocRawChars(capacity)
        for (let i = 0; i < capacity; i++) chars[i] = text.charCodeAt(i)
        expect(backend.rawCharsToResult(chars, finalLen)).toBe(text.slice(0, finalLen))
      })
    }
  }

  it("keeps lone surrogates in short output and replaces them in long output", function () {
    const short = backend.allocRawChars(2)
    short.set([0xD800, 0x61])
    expect(backend.rawCharsToResult(short, 2)).toBe("\uD800a")
    const long = backend.allocRawChars(40)
    long.fill(0x61).set([0xD800])
    expect(backend.rawCharsToResult(long, 40)).toBe("�" + "a".repeat(39))
  })
})

describe("Web backend without native hex and base64", function () {
  // Node.js 22-24 and older browsers lack Uint8Array#toHex and #toBase64.
  for (const [method, encoding, expected] of [["toHex", "hex", "000fff7a"], ["toBase64", "base64", "AA//eg=="]] as const) {
    it(`decodes bytes to ${encoding} without Uint8Array#${method}`, function () {
      const bytes = Uint8Array.of(0x00, 0x0F, 0xFF, 0x7A)
      Object.defineProperty(bytes, method, { value: undefined })
      expect(backend.decodeBytes(bytes, encoding)).toBe(expected)
    })
  }
})
