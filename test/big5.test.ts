import { expect } from "vitest"
import utils from "./helpers/utils.js"
const iconv = utils.requireIconv()

const testString = "中文abc" // unicode contains Big5-code and ascii
const testStringBig5Buffer = utils.bytes([0xa4, 0xa4, 0xa4, 0xe5, 0x61, 0x62, 0x63])
const testString2 = "測試"
const testStringBig5Buffer2 = utils.bytes([0xb4, 0xfa, 0xb8, 0xd5])

describe("Big5 tests", function () {
  it("Big5 correctly encoded/decoded", function () {
    expect(iconv.encode(testString, "big5")).toStrictEqual(testStringBig5Buffer)
    expect(iconv.decode(testStringBig5Buffer, "big5")).toBe(testString)
    expect(iconv.encode(testString2, "big5")).toStrictEqual(testStringBig5Buffer2)
    expect(iconv.decode(testStringBig5Buffer2, "big5")).toBe(testString2)
  })

  it("cp950 correctly encoded/decoded", function () {
    expect(iconv.encode(testString, "cp950")).toStrictEqual(testStringBig5Buffer)
    expect(iconv.decode(testStringBig5Buffer, "cp950")).toBe(testString)
  })

  // https://www.unicode.org/Public/MAPPINGS/VENDORS/MICSFT/WindowsBestFit/bestfit950.txt
  it("cp950 encodes characters with two codes as Windows and Big5 do", function () {
    const text = "═╞╡╪十卅"
    expect(utils.hex(iconv.encode(text, "cp950"))).toBe("f9 f9 f9 e9 f9 eb f9 ea a4 51 a4 ca")
    expect(iconv.encode(text, "big5")).toStrictEqual(iconv.encode(text, "cp950"))
    expect(iconv.decode(utils.bytes("a2a4a2a5a2a7a2a6a2cca2ce"), "cp950")).toBe(text)
  })

  it("Big5 correctly decodes and encodes characters · and ×", function () {
    // https://github.com/ashtuchkin/iconv-lite/issues/13
    // Reference: http://www.unicode.org/Public/MAPPINGS/VENDORS/MICSFT/WINDOWS/CP950.TXT
    const chars = "·×"
    const big5Chars = utils.bytes([0xA1, 0x50, 0xA1, 0xD1])
    expect(iconv.encode(chars, "big5")).toStrictEqual(big5Chars)
    expect(iconv.decode(big5Chars, "big5")).toBe(chars)
  })

  // https://encoding.spec.whatwg.org/#index-big5-pointer
  it("Big5 does not encode HKSCS characters with a lead byte below 0xA1", function () {
    expect(utils.hex(iconv.encode("\u00C0\u00CA\u0304\u00EA\u030C", "big5"))).toBe("3f 3f 3f 3f 3f")
    expect(utils.hex(iconv.encode("\u00CA\uD841\uDD47", "big5"))).toBe("3f fa 40")
    expect(iconv.decode(utils.bytes("8859"), "big5")).toBe("\u00C0")
  })

  it("Big5 decodes sequences", function () {
    expect(iconv.decode(utils.bytes("8862"), "big5")).toBe("\u00CA\u0304")
    expect(iconv.decode(utils.bytes("8866"), "big5")).toBe("\u00CA")
    expect(iconv.decode(utils.bytes("8866fa40"), "big5")).toBe("\u00CA𠕇")
  })

  it("Big5 correctly encodes 十", function () {
    expect(utils.hex(iconv.encode("十", "big5"))).toBe("a4 51")
  })

  it("Big5 correctly encodes 起 (issue #264)", function () {
    expect(utils.hex(iconv.encode("起", "big5"))).toBe("b0 5f")
  })
})
