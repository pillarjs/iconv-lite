import { expect } from "vitest"
import Iconv from "../lib/iconv.js"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()
const ascii = String.fromCharCode(...Array.from({ length: 128 }, (_, code) => code))

// Encodes one character at a time: strings this short never take the ASCII fast path.
function encodeByChar (text: string, encoding: string) {
  return utils.bytes(Array.from(text, char => [...iconv.encode(char, encoding)]).flat())
}

describe("SBCS ASCII blocks", function () {
  // The last three remap ASCII characters, so their encoders must not use native ASCII encoding.
  for (const encoding of ["windows-1251", "koi8-r", "windows-1252", "cp437", "cp864", "iso646jp", "viscii"]) {
    it(`${encoding} encodes ASCII controls around the fast-path threshold`, function () {
      for (const length of [63, 64, 65, 127, 128, 129, 1024]) {
        const text = ascii.repeat(8).slice(0, length)
        const encoded = iconv.encode(text, encoding)
        expect(encoded.constructor).toBe(utils.BytesType)
        expect(encoded).toStrictEqual(encodeByChar(text, encoding))
      }
    })
  }

  it("encodes non-ASCII characters before, after and between ASCII blocks", function () {
    const block = "A".repeat(128)
    for (const prefixLength of [0, 1, 63, 64, 128]) {
      const text = "A".repeat(prefixLength) + "Ж€" + block + "я"
      expect(utils.hex(iconv.encode(text, "windows-1251")))
        .toBe(("41 ".repeat(prefixLength) + "c6 88 " + "41 ".repeat(128) + "ff").trim())
    }
  })

  it("replaces unencodable characters and surrogates after an ASCII prefix", function () {
    const block = "A".repeat(64)
    expect(utils.hex(iconv.encode(block + "中\uD83D\uDE00\uDC00?\uFFFD", "windows-1251")))
      .toBe("41 ".repeat(64) + "3f 3f 3f 3f 3f")
    expect(utils.hex(iconv.encode(block + "中\uD83D\uDE00\uDC00?\uFFFD", "windows-1251", { defaultCharByte: 0x21 })))
      .toBe("41 ".repeat(64) + "21 21 21 3f 21")
  })

  it("flushes a pending lead surrogate before an ASCII block", function () {
    const block = "A".repeat(128)
    const encoder = iconv.getEncoder("windows-1251", { defaultCharByte: 0x21 })
    expect(encoder.write(block + "\uD83D")).toStrictEqual(utils.bytes("41 ".repeat(128)))
    expect(utils.hex(encoder.write("\uDE00" + block))).toBe("21 " + "41 ".repeat(128).trim())
    expect(encoder.write(block + "\uD83D")).toStrictEqual(utils.bytes("41 ".repeat(128)))
    expect(utils.hex(encoder.write(block))).toBe("21 " + "41 ".repeat(128).trim())
    expect(encoder.end()).toBeUndefined()
  })

  it("keeps surrogate handling for custom tables that map surrogates", function () {
    const custom = new Iconv(iconv.backend)
    const chars = Array.from({ length: 128 }, (_, i) => String.fromCharCode(0x400 + i))
    chars[0] = "\uD801" // A lead surrogate is still replaced, one byte per pair.
    chars[1] = "\uDC02" // A lone trail surrogate uses its mapping.
    custom.addEncoding({ "x-surrogates": { type: "_sbcs", chars: chars.join("") } })
    expect(utils.hex(custom.encode("\uD801\uDC02\uDC02\uD801", "x-surrogates"))).toBe("3f 81 3f")
    expect(utils.hex(iconv.encode("\uD801\uDC02", "windows-1251"))).toBe("3f")
  })
})
