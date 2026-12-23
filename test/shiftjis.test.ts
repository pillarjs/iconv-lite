import { expect } from "vitest"
import Iconv from "./helpers/full-iconv.js"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("ShiftJIS tests", function () {
  it("ShiftJIS correctly encoded/decoded", function () {
    const testString = "中文abc" // unicode contains ShiftJIS-code and ascii
    const testStringBig5Buffer = utils.bytes([0x92, 0x86, 0x95, 0xb6, 0x61, 0x62, 0x63])
    const testString2 = "測試"
    const testStringBig5Buffer2 = utils.bytes([0x91, 0xaa, 0x8e, 0x8e])

    expect(iconv.encode(testString, "shiftjis")).toStrictEqual(testStringBig5Buffer)
    expect(iconv.decode(testStringBig5Buffer, "shiftjis")).toBe(testString)
    expect(iconv.encode(testString2, "shiftjis")).toStrictEqual(testStringBig5Buffer2)
    expect(iconv.decode(testStringBig5Buffer2, "shiftjis")).toBe(testString2)
  })

  it("ShiftJIS extended chars are decoded, but not encoded", function () {
    const buf = utils.bytes("ed40eefceeef"); const str = "纊＂ⅰ"; const res = "fa 5c fa 57 fa 40" // repeated block (these same chars are repeated in the different place)
    const buf2 = utils.bytes("f040f2fcf940"); const str2 = ""; const res2 = "3f 3f 3f"   // non-repeated, UA block.

    expect(iconv.decode(buf, "shiftjis")).toBe(str)
    expect(iconv.decode(buf2, "shiftjis")).toBe(str2)

    expect(utils.hex(iconv.encode(str, "shiftjis"))).toBe(res)
    expect(utils.hex(iconv.encode(str2, "shiftjis"))).toBe(res2)
  })

  it("ShiftJIS decodes the whole EUDC block, but does not encode it", function () {
    // https://encoding.spec.whatwg.org/#shift_jis-decoder: pointers 8836 to 10715 (0xF040 to 0xF9FC)
    // decode to U+E000 to U+E757.
    for (let pointer = 8836; pointer <= 10715; pointer++) {
      const lead = Math.floor(pointer / 188)
      const trail = pointer % 188
      const bytes = utils.bytes([lead + (lead < 0x1F ? 0x81 : 0xC1), trail + (trail < 0x3F ? 0x40 : 0x41)])
      const char = String.fromCharCode(0xE000 + pointer - 8836)

      expect(iconv.decode(bytes, "shiftjis"), utils.hex(bytes)).toBe(char)
      expect(utils.hex(iconv.encode(char, "shiftjis")), utils.hex(bytes)).toBe("3f")
    }
  })

  it("ShiftJIS reports EUDC characters to the handler and encodes or skips replacements", function () {
    const text = "A\uE000\uE69D\uE757B"
    for (const [replacement, expected] of [
      [undefined, "41 3f 3f 3f 42"],
      ["!", "41 21 21 21 42"],
      ["", "41 42"],
      ["①", "41 87 40 87 40 87 40 42"]
    ] as const) {
      const calls: unknown[] = []
      const encoded = iconv.encode(text, "shiftjis", {
        invalidCharHandler (char, index) { calls.push([char, index]); return replacement }
      })
      expect(utils.hex(encoded)).toBe(expected)
      expect(calls).toStrictEqual([["\uE000", 1], ["\uE69D", 2], ["\uE757", 3]])
    }
  })

  it("ShiftJIS uses the configured replacement byte for EUDC in both encoder paths", function () {
    const custom = new Iconv(iconv.backend)
    for (const options of [undefined, { invalidCharHandler () {} }]) {
      expect(utils.hex(custom.encode("A\uE000\uE69D\uE757B", "shiftjis", { ...options, defaultCharByte: 0x21 }))).toBe("41 21 21 21 42")
    }
  })

  it("ShiftJIS includes extensions", function () {
    expect(iconv.decode(utils.bytes("8740"), "shiftjis")).toBe("①")
    expect(utils.hex(iconv.encode("①", "shiftjis"))).toBe("87 40")
  })

  it("ShiftJIS encodes U+2212 MINUS SIGN as U+FF0D", function () {
    // https://encoding.spec.whatwg.org/#shift_jis-encoder
    for (const encoding of ["shiftjis", "windows-31j", "cp932"]) {
      expect(utils.hex(iconv.encode("1\u22122", encoding)), encoding).toBe("31 81 7c 32")
      expect(utils.hex(iconv.encode("1\u22122", encoding, {
        invalidCharHandler () { throw new Error("representable character") }
      })), encoding).toBe("31 81 7c 32")
    }
    expect(utils.hex(iconv.encode("\uFF0D", "shiftjis"))).toBe("81 7c")
    expect(iconv.decode(utils.bytes("81 7c"), "shiftjis")).toBe("\uFF0D")
  })

  for (const useHandler of [false, true]) {
    it(`ShiftJIS preserves minus signs and errors across every split ${useHandler ? "with" : "without"} a handler`, function () {
      const text = "A\uD800\u2212😀\u2212\uDC00B\u2212\uD800"
      const expected = "41 21 81 7c 21 81 7c 21 42 81 7c 21"

      function encodeChunks (chunks: string[]) {
        const calls: string[] = []
        const encoder = iconv.getEncoder("shiftjis", {
          defaultCharByte: 0x21,
          ...(useHandler ? { invalidCharHandler (char: string) { calls.push(char) } } : {})
        })
        const output = chunks.map(chunk => encoder.write(chunk))
        const tail = encoder.end()
        if (tail) output.push(tail)
        expect(encoder.end()).toBeUndefined()
        if (useHandler) expect(calls).toStrictEqual(["\uD800", "😀", "\uDC00", "\uD800"])
        return utils.hex(utils.concatBufs(output))
      }

      for (let split = 0; split <= text.length; split++) {
        expect(encodeChunks([text.slice(0, split), "", text.slice(split)]), `split ${split}`).toBe(expected)
      }
      expect(encodeChunks(text.split(""))).toBe(expected)
    })
  }

  it("ShiftJIS accepts U+2212 in handler replacements without reporting it as an error", function () {
    for (const encoding of ["shiftjis", "windows-31j", "cp932"]) {
      const calls: unknown[] = []
      const encoded = iconv.encode("A😀\u2212\uE000B", encoding, {
        invalidCharHandler (char, index) {
          calls.push([char, index])
          return "\u2212"
        }
      })
      expect(utils.hex(encoded), encoding).toBe("41 81 7c 81 7c 81 7c 42")
      expect(calls, encoding).toStrictEqual([["😀", 1], ["\uE000", 3]])
    }
  })
})
