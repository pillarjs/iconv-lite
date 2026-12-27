import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("CESU-8 codec", function () {
  it("encodes correctly", function () {
    expect(utils.hex(iconv.encode("E", "cesu8"))).toBe("45")
    expect(utils.hex(iconv.encode("¢", "cesu8"))).toBe("c2 a2")
    expect(utils.hex(iconv.encode("ȅ", "cesu8"))).toBe("c8 85")
    expect(utils.hex(iconv.encode("€", "cesu8"))).toBe("e2 82 ac")
    expect(utils.hex(iconv.encode("𐐀", "cesu8"))).toBe("ed a0 81 ed b0 80")
    expect(utils.hex(iconv.encode("😱", "cesu8"))).toBe("ed a0 bd ed b8 b1")
    expect(utils.hex(iconv.encode("a😱a", "cesu8"))).toBe("61 ed a0 bd ed b8 b1 61")
    expect(utils.hex(iconv.encode("😱😱", "cesu8"))).toBe("ed a0 bd ed b8 b1 ed a0 bd ed b8 b1")
  })
  it("decodes correctly", function () {
    expect(iconv.decode(utils.bytes("45"), "cesu8")).toBe("E")
    expect(iconv.decode(utils.bytes("c2a2"), "cesu8")).toBe("¢")
    expect(iconv.decode(utils.bytes("c885"), "cesu8")).toBe("ȅ")
    expect(iconv.decode(utils.bytes("e282ac"), "cesu8")).toBe("€")
    expect(iconv.decode(utils.bytes("eda081edb080"), "cesu8")).toBe("𐐀")
    expect(iconv.decode(utils.bytes("eda0bdedb8b1"), "cesu8")).toBe("😱")
  })

  it("replaces overlong and stray bytes but keeps the Modified UTF-8 NUL", function () {
    expect(iconv.decode(utils.bytes("41 c0 80 42"), "cesu8")).toBe("A\u0000B")
    expect(iconv.decode(utils.bytes("41 c1 81 42"), "cesu8")).toBe("A\uFFFDB")
    expect(iconv.decode(utils.bytes("41 80 42"), "cesu8")).toBe("A\uFFFDB")
  })

  it.each([
    ["a stray continuation byte", "41 80"],
    ["an overlong two-byte code", "c1 81"],
    ["an overlong three-byte code", "e0 81 81"],
    ["a four-byte lead", "f0 9f 98 80"],
    ["a lead byte cut short by another lead", "e2 82 41"],
    ["a truncated code at the end", "e2 82"]
  ])("throws on %s when fatal", function (_, hex) {
    expect(() => iconv.decode(utils.bytes(hex), "cesu8", { fatal: true })).toThrow(TypeError)
  })

  it("keeps the Modified UTF-8 NUL and surrogates valid when fatal", function () {
    expect(iconv.decode(utils.bytes("41 c0 80 42 ed a0 bd ed b8 b1"), "cesu8", { fatal: true })).toBe("A\u0000B😱")
  })

  it("rejects a fatal write without losing the decoder's state", function () {
    const decoder = iconv.getDecoder("cesu8", { fatal: true })
    expect(decoder.write(utils.bytes("e2"))).toBe("")
    expect(decoder.write(utils.bytes("82"))).toBe("")
    expect(decoder.write(utils.bytes("ac"))).toBe("€")
    expect(() => decoder.write(utils.bytes("41 80"))).toThrow(TypeError)
    expect(decoder.write(utils.bytes("42"))).toBe("B")
    expect(decoder.write(utils.bytes("e2 82"))).toBe("")
    expect(() => decoder.end()).toThrow(TypeError)
    expect(decoder.end()).toBeUndefined()
  })
})
