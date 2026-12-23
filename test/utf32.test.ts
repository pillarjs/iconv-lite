import { expect } from "vitest"
import type { Backend } from "iconv-lite"
import Iconv from "./helpers/full-iconv.js"
import utils from "./helpers/utils.js"
const iconv = utils.requireIconv()
const hex = utils.hex

const testStr = "1a\u044F\u4E2D\u6587\u2603\uD83D\uDCA9"
const testStr2 = "\u275DStray high \uD977\uD83D\uDE31 and low\uDDDD\u2614 surrogate values.\u275E"
// Strict UTF-32: the lone surrogates (U+D977 high, U+DDDD low) can't be represented and become U+FFFD;
// the valid pair (\uD83D\uDE31) survives.
const testStr2Fixed = testStr2.replace("\uD977", "\uFFFD").replace("\uDDDD", "\uFFFD")
const utf32leBuf = utils.bytes("31 00 00 00 61 00 00 00 4f 04 00 00 2d 4e 00 00 87 65 00 00 03 26 00 00 a9 f4 01 00")
const utf32beBuf = utils.bytes("00 00 00 31 00 00 00 61 00 00 04 4f 00 00 4e 2d 00 00 65 87 00 00 26 03 00 01 f4 a9")
const utf32leBufWithBOM = utils.concatBufs([utils.bytes("ff fe 00 00"), utf32leBuf])
const utf32beBufWithBOM = utils.concatBufs([utils.bytes("00 00 fe ff"), utf32beBuf])
// 0x12345678 is above the U+10FFFF maximum -> ill-formed.
const utf32leBufWithInvalidChar = utils.concatBufs([utf32leBuf, utils.bytes("12 34 56 78")])
const utf32beBufWithInvalidChar = utils.concatBufs([utf32beBuf, utils.bytes("12 34 56 78")])
const sampleStr = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<\u4FC4\u8BED>\u0434\u0430\u043D\u043D\u044B\u0435</\u4FC4\u8BED>"

describe("UTF-32LE codec", function () {
  it("encodes basic strings correctly", function () {
    expect(hex(iconv.encode(testStr, "UTF32-LE"))).toBe(hex(utf32leBuf))
  })

  it("decodes basic buffers correctly", function () {
    expect(iconv.decode(utf32leBuf, "ucs4le")).toBe(testStr)
  })

  it("decodes an empty buffer to an empty string", function () {
    expect(iconv.decode(utils.bytes([]), "utf-32le")).toBe("")
  })

  it("emits U+FFFD for a trailing incomplete code unit", function () {
    expect(iconv.decode(utils.bytes("61 00 00 00 00"), "UTF32-LE")).toBe("a\uFFFD")
  })

  it("replaces a surrogate code point with U+FFFD when decoding", function () {
    // 0x0000D800 is a (high) surrogate code point: invalid in UTF-32.
    expect(iconv.decode(utils.bytes("00 d8 00 00"), "utf-32le")).toBe("\uFFFD")
  })

  it("replaces an out-of-range code point with U+FFFD when decoding", function () {
    expect(iconv.decode(utf32leBufWithInvalidChar, "utf-32le")).toBe(testStr + "\uFFFD")
    // A code point with the high bit set (0x80000000) is far above U+10FFFF.
    expect(iconv.decode(utils.bytes("00 00 00 80"), "utf-32le")).toBe("\uFFFD")
  })

  it("validates the Unicode scalar-value boundaries (D76)", function () {
    // Valid scalar values: 0..D7FF and E000..10FFFF.
    expect(iconv.decode(utils.bytes("ff d7 00 00"), "utf-32le")).toBe("\uD7FF") // last before surrogates
    expect(iconv.decode(utils.bytes("00 e0 00 00"), "utf-32le")).toBe("\uE000") // first after surrogates
    expect(iconv.decode(utils.bytes("ff ff 10 00"), "utf-32le")).toBe("\uDBFF\uDFFF") // U+10FFFF, the maximum
    // Not scalar values: surrogate code points (D800..DFFF) and anything above U+10FFFF.
    expect(iconv.decode(utils.bytes("ff df 00 00"), "utf-32le")).toBe("\uFFFD") // U+DFFF, last surrogate
    expect(iconv.decode(utils.bytes("00 00 11 00"), "utf-32le")).toBe("\uFFFD") // U+110000, just past the maximum
  })

  it("replaces an ill-formed code unit at any offset", function () {
    // a surrogate code point and an out-of-range value are
    // each replaced with U+FFFD wherever they appear, regardless of how much valid data precedes them.
    for (const bad of ["00 d8 00 00", "00 00 11 00"]) { // U+D800 (surrogate), U+110000 (above U+10FFFF)
      for (let n = 0; n <= 40; n++) {
        const input = utils.bytes("41 00 00 00 ".repeat(n) + bad + " 42 00 00 00")
        expect(iconv.decode(input, "utf-32le")).toBe("A".repeat(n) + "\uFFFDB")
      }
    }
  })

  it("replaces lone surrogates with U+FFFD when encoding", function () {
    expect(escape(iconv.decode(iconv.encode(testStr2, "UTF32-LE"), "UTF32-LE"))).toBe(escape(testStr2Fixed))
  })

  it("replaces a trailing unpaired high surrogate with U+FFFD", function () {
    // 'a' is written, the lone high surrogate is held, then end() flushes it as U+FFFD.
    expect(hex(iconv.encode("a\uD800", "UTF32-LE"))).toBe(hex(utils.bytes("61 00 00 00 fd ff 00 00")))
  })

  it("replaces a mid-string lone surrogate with U+FFFD when encoding", function () {
    // A high surrogate not followed by a low one, and a lone low surrogate: each -> U+FFFD (fd ff 00 00).
    expect(hex(iconv.encode("\uD800x", "utf-32le"))).toBe(hex(utils.bytes("fd ff 00 00 78 00 00 00")))
    expect(hex(iconv.encode("\uDC00x", "utf-32le"))).toBe(hex(utils.bytes("fd ff 00 00 78 00 00 00")))
  })

  it("throws on ill-formed input in fatal mode", function () {
    expect(function () { iconv.decode(utils.bytes("00 d8 00 00"), "utf-32le", { fatal: true }) }).toThrowError(TypeError)
    expect(function () { iconv.decode(utils.bytes("61 00 00"), "utf-32le", { fatal: true }) }).toThrowError(TypeError) // truncated
  })

  it("decodes a code point split across chunk boundaries", utils.checkDecoderChunks("utf-32le", [
    { inputs: ["61", "00 00", "00 62 00 00 00"], outputs: ["", "", "ab"] }
  ]))

  it("decodes correctly when split at every byte boundary", function () {
    for (let at = 1; at < utf32leBuf.length; at++) {
      const decoder = iconv.getDecoder("utf-32le")
      const res = decoder.write(utf32leBuf.slice(0, at)) + decoder.write(utf32leBuf.slice(at)) + (decoder.end() || "")
      expect(res, "split at byte " + at).toBe(testStr)
    }
  })

  it("decodes both 4-byte-aligned and unaligned input", function () {
    // The fast path views aligned input as a Uint32Array; unaligned input falls back to byte reads.
    const ab = new ArrayBuffer(utf32leBuf.length + 4)
    const aligned = new Uint8Array(ab, 0, utf32leBuf.length)
    aligned.set(utf32leBuf)
    const unaligned = new Uint8Array(ab.slice(0), 2, utf32leBuf.length) // byteOffset 2 -> not 4-aligned
    unaligned.set(utf32leBuf)
    expect(iconv.decode(aligned, "utf-32le")).toBe(testStr)
    expect(iconv.decode(unaligned, "utf-32le")).toBe(testStr)
  })
})

describe("UTF-32BE codec", function () {
  it("encodes basic strings correctly", function () {
    expect(hex(iconv.encode(testStr, "UTF32-BE"))).toBe(hex(utf32beBuf))
  })

  it("decodes basic buffers correctly", function () {
    expect(iconv.decode(utf32beBuf, "ucs4be")).toBe(testStr)
  })

  it("emits U+FFFD for a trailing incomplete code unit", function () {
    expect(iconv.decode(utils.bytes("00 00 00 61 00"), "UTF32-BE")).toBe("a\uFFFD")
  })

  it("replaces a surrogate code point with U+FFFD when decoding", function () {
    expect(iconv.decode(utils.bytes("00 00 d8 00"), "utf-32be")).toBe("\uFFFD")
  })

  it("replaces an out-of-range code point with U+FFFD when decoding", function () {
    expect(iconv.decode(utf32beBufWithInvalidChar, "utf-32be")).toBe(testStr + "\uFFFD")
  })

  it("replaces lone surrogates with U+FFFD when encoding", function () {
    expect(escape(iconv.decode(iconv.encode(testStr2, "UTF32-BE"), "UTF32-BE"))).toBe(escape(testStr2Fixed))
  })

  it("replaces a trailing unpaired high surrogate with U+FFFD", function () {
    expect(hex(iconv.encode("a\uD800", "UTF32-BE"))).toBe(hex(utils.bytes("00 00 00 61 00 00 ff fd")))
  })

  it("decodes a code point split across chunk boundaries", utils.checkDecoderChunks("utf-32be", [
    { inputs: ["00 00", "00 61 00 00 00 62"], outputs: ["", "ab"] }
  ]))

  it("decodes correctly when split at every byte boundary", function () {
    for (let at = 1; at < utf32beBuf.length; at++) {
      const decoder = iconv.getDecoder("utf-32be")
      const res = decoder.write(utf32beBuf.slice(0, at)) + decoder.write(utf32beBuf.slice(at)) + (decoder.end() || "")
      expect(res, "split at byte " + at).toBe(testStr)
    }
  })
})

describe("UTF-32 general codec", function () {
  it("matches the example from The Unicode Standard, Section 3.9", function () {
    // The standard's encoding-forms example: U+004D U+0430 U+4E8C U+10302. Per definition D90, each
    // scalar value maps to a 32-bit code unit with the same numeric value.
    const example = "M\u0430\u4E8C\uD800\uDF02"
    expect(hex(iconv.encode(example, "utf-32le"))).toBe(hex(utils.bytes("4d 00 00 00 30 04 00 00 8c 4e 00 00 02 03 01 00")))
    expect(hex(iconv.encode(example, "utf-32be"))).toBe(hex(utils.bytes("00 00 00 4d 00 00 04 30 00 00 4e 8c 00 01 03 02")))
    expect(iconv.decode(utils.bytes("4d 00 00 00 30 04 00 00 8c 4e 00 00 02 03 01 00"), "utf-32le")).toBe(example)
    expect(iconv.decode(utils.bytes("00 00 00 4d 00 00 04 30 00 00 4e 8c 00 01 03 02"), "utf-32be")).toBe(example)
  })

  it("uses the Section 3.10 byte order mark signatures", function () {
    // The BOM (U+FEFF) serializes to FF FE 00 00 (LE) and 00 00 FE FF (BE).
    expect(hex(iconv.encode("\uFEFF", "utf-32le"))).toBe(hex(utils.bytes("ff fe 00 00")))
    expect(hex(iconv.encode("\uFEFF", "utf-32be"))).toBe(hex(utils.bytes("00 00 fe ff")))
  })

  it("treats a non-leading U+FEFF as content (ZERO WIDTH NO-BREAK SPACE)", function () {
    // Only a leading BOM is a signature (stripped by default); elsewhere U+FEFF is kept.
    expect(iconv.decode(utils.bytes("ff fe 00 00 41 00 00 00"), "utf-32le")).toBe("A")
    expect(iconv.decode(utils.bytes("41 00 00 00 ff fe 00 00"), "utf-32le")).toBe("A\uFEFF")
  })

  it("adds a BOM when encoding, defaulting to UTF-32LE", function () {
    expect(hex(iconv.encode(testStr, "utf-32"))).toBe(hex(utf32leBufWithBOM))
  })

  it("doesn't change encoding options reused for other encodings", function () {
    const options = {}
    expect(hex(iconv.encode(testStr, "utf-32", options))).toBe(hex(utf32leBufWithBOM))
    expect(hex(iconv.encode("A", "utf8", options))).toBe("41")
    expect(options).toStrictEqual({})
  })

  it("accepts frozen encoding options when adding the default BOM", function () {
    expect(hex(iconv.encode(testStr, "utf-32", Object.freeze({})))).toBe(hex(utf32leBufWithBOM))
  })

  it("honors BOM defaults and explicit settings in frozen encoding options", function () {
    for (const [addBOM, includeBOM] of [[undefined, true], [null, false], [false, false], [true, true]] as const) {
      const expected = includeBOM ? utf32beBufWithBOM : utf32beBuf
      const options = Object.freeze({ addBOM, defaultEncoding: "utf-32be" })
      expect(hex(iconv.encode(testStr, "utf-32", options))).toBe(hex(expected))
    }
  })

  it("preserves inherited encoding options", function () {
    class Options {
      get addBOM () { return false }
      get defaultEncoding () { return "utf-32be" }
    }
    const inherited = Object.create({ addBOM: false, defaultEncoding: "utf-32be" })
    for (const options of [inherited, new Options()]) {
      expect(hex(iconv.encode(testStr, "utf-32", options))).toBe(hex(utf32beBuf))
      expect(Object.keys(options)).toStrictEqual([])
    }
  })

  it("doesn't add a BOM and uses UTF-32BE when specified", function () {
    expect(hex(iconv.encode(testStr, "ucs4", { addBOM: false, defaultEncoding: "ucs4be" }))).toBe(hex(utf32beBuf))
  })

  it("decodes UTF-32LE using the BOM", function () {
    expect(iconv.decode(utf32leBufWithBOM, "utf-32")).toBe(testStr)
  })

  it("decodes UTF-32LE without a BOM (heuristic)", function () {
    expect(iconv.decode(iconv.encode(sampleStr, "utf-32-le"), "utf-32")).toBe(sampleStr)
  })

  it("decodes UTF-32BE using the BOM (keeping it with stripBOM: false)", function () {
    expect(iconv.decode(utf32beBufWithBOM, "utf-32", { stripBOM: false })).toBe("\uFEFF" + testStr)
  })

  it("decodes UTF-32BE without a BOM (heuristic)", function () {
    expect(iconv.decode(iconv.encode(sampleStr, "utf-32-be"), "utf-32")).toBe(sampleStr)
  })

  it("decodes short input, deciding endianness only at end()", function () {
    // 8 bytes is below the 32-byte detection threshold, so the codec is chosen only at end().
    expect(iconv.decode(iconv.encode("1a", "utf-32le"), "utf-32")).toBe("1a")
  })

  it("flushes a trailing incomplete code unit as U+FFFD when deciding at end()", function () {
    // 5 bytes (< 32): decided at end(), and the chosen decoder's end() yields the trailing U+FFFD.
    expect(iconv.decode(utils.bytes("31 00 00 00 00"), "utf-32")).toBe("1\uFFFD")
  })

  it("decodes across multiple chunks once endianness is decided", function () {
    const encoded = iconv.encode(sampleStr, "utf-32le")
    const decoder = iconv.getDecoder("utf-32")
    let res = decoder.write(encoded.slice(0, 40)) // >= 32 bytes: chooses + decodes
    res += decoder.write(encoded.slice(40)) // already chosen: decodes directly
    res += decoder.end() || ""
    expect(res).toBe(sampleStr)
  })

  it("falls back to UTF-32LE for ambiguous (all-zero) input", function () {
    expect(iconv.decode(utils.bytes(new Array(32).fill(0)), "utf-32")).toBe("\0\0\0\0\0\0\0\0")
  })

  it("uses only the first 100 code units to detect endianness", function () {
    for (const [encoding, opposite] of [["utf-32le", "utf-32be"], ["utf-32be", "utf-32le"]] as const) {
      const input = utils.concatBufs([
        iconv.encode("a".repeat(100), encoding),
        iconv.encode("b".repeat(150), opposite)
      ])
      const expected = iconv.decode(input, encoding)
      expect(iconv.decode(input, "utf-32")).toBe(expected)
      for (const split of [1, 2, 3, 31]) {
        const decoder = iconv.getDecoder("utf-32")
        const result = decoder.write(input.subarray(0, split)) + decoder.write(input.subarray(split)) + (decoder.end() || "")
        expect(result).toBe(expected)
      }
    }
  })
})

describe("UTF-32 fatal error types", function () {
  it("keeps decoding after a fatal error, at every chunk boundary", function () {
    // Only writes that complete the invalid code point throw; later code points stay aligned.
    const bytes = utils.bytes("41 00 00 00 00 00 11 11 42 00 00 00 43 00 00 00 44 00 00 00 45 00 00 00 46 00 00 00 47 00 00 00 48 00 00 00")
    for (const encoding of ["utf-32le", "utf-32be", "utf-32"]) {
      const input = encoding === "utf-32be" ? Uint8Array.from(bytes, (_, i) => bytes[i ^ 3]) : bytes
      for (let first = 0; first <= 12; first++) {
        for (let second = Math.max(first, 8); second <= 16; second++) {
          const decoder = iconv.getDecoder(encoding, { fatal: true })
          let failures = 0
          const write = (chunk: Uint8Array) => {
            try { return decoder.write(chunk) } catch (error) {
              expect(error).toBeInstanceOf(TypeError)
              failures++
              return ""
            }
          }
          write(input.subarray(0, first))
          write(input.subarray(first, second))
          write(input.subarray(second, 32))
          const message = `${encoding} split at ${first} and ${second}`
          expect(failures, message).toBe(1)
          expect(write(input.subarray(32)), message).toBe("H")
          expect(decoder.end(), message).toBe(undefined)
        }
      }
    }
  })

  for (const [encoding, byteOrder] of [
    ["utf32le", "utf32le"], ["utf32be", "utf32be"],
    ["utf32", "utf32le"], ["utf32", "utf32be"]
  ]) {
    for (const prefix of ["", "A".repeat(8)]) {
      it(`${encoding} (${byteOrder}) throws TypeError for invalid scalars after ${prefix.length} characters`, function () {
        for (const invalid of ["00 d8 00 00", "ff df 00 00", "00 00 11 00", "00 00 00 80", "ff ff ff ff"]) {
          const bytes = utils.bytes(invalid)
          if (byteOrder === "utf32be") bytes.reverse()
          const input = utils.concatBufs([iconv.encode(prefix, byteOrder, { addBOM: true }), bytes])
          const options = { fatal: true, defaultCharUnicode: "" }
          expect(() => iconv.decode(input, encoding, options)).toThrowError(TypeError)
          for (let split = 0; split <= input.length; split++) {
            const decoder = iconv.getDecoder(encoding, options)
            expect(() => {
              decoder.write(input.subarray(0, split))
              decoder.write(input.subarray(split))
              decoder.end()
            }, "split " + split).toThrowError(TypeError)
          }
        }
      })

      it(`${encoding} (${byteOrder}) throws TypeError at end for truncated input after ${prefix.length} characters`, function () {
        for (const trailingLength of [1, 2, 3]) {
          const input = utils.concatBufs([
            iconv.encode(prefix, byteOrder, { addBOM: true }),
            iconv.encode("B", byteOrder).subarray(0, trailingLength)
          ])
          const options = { fatal: true, defaultCharUnicode: "<invalid>" }
          expect(() => iconv.decode(input, encoding, options)).toThrowError(TypeError)
          for (let split = 0; split <= input.length; split++) {
            const decoder = iconv.getDecoder(encoding, options)
            decoder.write(input.subarray(0, split))
            decoder.write(input.subarray(split))
            expect(() => decoder.end(), "split " + split).toThrowError(TypeError)
          }
        }
      })
    }
  }
})

// Renders a string as \uXXXX escapes so surrogate mismatches are readable in assertion output.
function escape (s: string) {
  let out = ""
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i)
    if (code >= 32 && code < 127 && code !== 0x5C) {
      out += s.charAt(i)
    } else {
      out += "\\u" + ("000" + code.toString(16).toUpperCase()).slice(-4)
    }
  }
  return out
}

describe("UTF-32 shared buffers and alignment", function () {
  const text = "a﻿\0日💩􏿿z"
  for (const encoding of ["utf-32le", "utf-32be"]) {
    const bytes = iconv.encode(text, encoding)

    it(`${encoding} decodes the same at every byte offset`, function () {
      for (let offset = 0; offset < 4; offset++) {
        const backing = new Uint8Array(bytes.length + 4)
        backing.set(bytes, offset)
        const snapshot = backing.slice()
        expect(iconv.decode(backing.subarray(offset, offset + bytes.length), encoding)).toBe(text)
        expect(backing).toStrictEqual(snapshot)
      }
    })

    it(`${encoding} results are not changed by later calls`, function () {
      const decoded = iconv.decode(bytes, encoding)
      const encoded = iconv.encode(text, encoding)
      const encodedCopy = encoded.slice()
      for (let i = 0; i < 50; i++) {
        iconv.decode(iconv.encode("x".repeat(i), encoding), encoding)
      }
      expect(decoded).toBe(text)
      expect(encoded).toStrictEqual(encodedCopy)
    })

    it(`${encoding} decodes long input across the shared buffer limit`, function () {
      const long = text.repeat(2000)
      expect(iconv.decode(iconv.encode(long, encoding), encoding)).toBe(long)
      const decoder = iconv.getDecoder(encoding)
      const longBytes = iconv.encode(long, encoding)
      expect(decoder.write(longBytes.subarray(0, 33)) + decoder.write(longBytes.subarray(33)) + (decoder.end() ?? "")).toBe(long)
    })
  }
})

describe("UTF-32 with large chunks and custom backends", function () {
  it("decodes a large file streamed in chunks of falling size", function () {
    const text = "Grüße, 世界 😀 ".repeat(2000)
    const bytes = iconv.encode(text, "utf32le")
    const decoder = iconv.getDecoder("utf32le")
    const chunks = [bytes.subarray(0, 65536), bytes.subarray(65536, 98304), bytes.subarray(98304)]
    expect(chunks.map(chunk => decoder.write(chunk)).join("") + (decoder.end() ?? "")).toBe(text)
  })

  it("encodes into a custom backend whose output starts at an odd offset", function () {
    const backend: Backend = Object.assign(Object.create(iconv.backend), {
      // A pooling backend may hand out views that are not 4-byte aligned.
      allocBytes (numBytes: number, fill?: number) { return iconv.backend.allocBytes(numBytes + 1, fill).subarray(1) }
    })
    const instance = new Iconv(backend)
    expect(hex(instance.encode("a😀", "utf32be"), true)).toBe("00 00 00 61 00 01 f6 00")
    const long = "a😀".repeat(50)
    expect(hex(instance.encode(long, "utf32be"), true)).toBe(hex(iconv.encode(long, "utf32be")))
  })
})

describe("UTF-32 short and long paths", function () {
  // Reference written one code point at a time, independent from the codec.
  function reference (text: string, isLE: boolean) {
    const codepoints = [...text].map(char => {
      const codepoint = char.codePointAt(0)!
      return codepoint >= 0xD800 && codepoint <= 0xDFFF ? 0xFFFD : codepoint
    })
    const bytes = new Uint8Array(codepoints.length * 4)
    const view = new DataView(bytes.buffer)
    codepoints.forEach((codepoint, i) => view.setUint32(i * 4, codepoint, isLE))
    return bytes
  }

  const sample = "a\u00E9\u4E2D\uD83D\uDE00\uD800b\uDC00\uFFFD"
  for (const encoding of ["utf-32le", "utf-32be"]) {
    const isLE = encoding === "utf-32le"

    it(`${encoding} encodes and decodes text of every length around the limit`, function () {
      for (let length = 0; length <= 150; length++) {
        const text = sample.repeat(20).slice(0, length)
        const bytes = reference(text, isLE)
        expect(hex(iconv.encode(text, encoding))).toBe(hex(bytes, true))
        for (let offset = 0; offset < 4; offset++) {
          const backing = new Uint8Array(bytes.length + offset)
          backing.set(bytes, offset)
          expect(iconv.decode(backing.subarray(offset), encoding)).toBe(text.toWellFormed())
        }
      }
    })

    it(`${encoding} keeps a surrogate pair split between writes`, function () {
      for (const padding of ["", "x".repeat(100)]) {
        const text = padding + "\uD83D\uDE00" + padding
        const encoder = iconv.getEncoder(encoding)
        const parts = [text.slice(0, padding.length + 1), "", text.slice(padding.length + 1)].map(part => encoder.write(part))
        expect(hex(utils.concatBufs(parts))).toBe(hex(reference(text, isLE), true))
        expect(encoder.end()).toBeUndefined()
      }
    })

    it(`${encoding} replaces invalid code points in long input`, function () {
      const bytes = reference("a".repeat(100), isLE)
      const view = new DataView(bytes.buffer)
      view.setUint32(40, 0xD800, isLE)
      view.setUint32(80, 0xFFFFFFFF, isLE)
      expect(iconv.decode(bytes, encoding)).toBe("a".repeat(10) + "\uFFFD" + "a".repeat(9) + "\uFFFD" + "a".repeat(79))
      expect(() => iconv.decode(bytes, encoding, { fatal: true })).toThrow("Invalid UTF-32 code unit: 0xd800")
    })

    it(`${encoding} handles the first surrogate or invalid code point at every position`, function () {
      for (const special of ["\u{1F600}", "\uD800", "\uDC00", "\uE000", "\uFFFF"]) {
        for (let position = 0; position <= 100; position += 5) {
          const text = "\u4E2D".repeat(position) + special + "\u6587".repeat(100 - position)
          const bytes = reference(text, isLE)
          expect(hex(iconv.encode(text, encoding))).toBe(hex(bytes, true))
          expect(iconv.decode(bytes, encoding)).toBe(text.toWellFormed())
        }
      }
    })

    it(`utf-32 detects ${encoding} the same for complete and streamed input`, function () {
      for (const text of ["", "ab", "Hello, \u4E16\u754C", "ab\uD83D\uDE00 ".repeat(50)]) {
        const bytes = reference("\uFEFF" + text, isLE)
        expect(iconv.decode(bytes, "utf-32")).toBe(text)
        const decoder = iconv.getDecoder("utf-32")
        let streamed = ""
        for (const byte of bytes) streamed += decoder.write(Uint8Array.of(byte))
        expect(streamed + (decoder.end() ?? "")).toBe(text)
      }
    })
  }
})
