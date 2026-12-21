import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("ASCII and scratch-buffer encoding paths", function () {
  const lengths = [0, 1, 15, 16, 17, 22, 32, 33, 63, 64, 65, 66, 200, 3000, 5000]
  for (const [encoding, char, code] of [
    ["gbk", "中", [0xD6, 0xD0]], ["gb18030", "中", [0xD6, 0xD0]], ["big5", "中", [0xA4, 0xA4]],
    ["euc-kr", "가", [0xB0, 0xA1]], ["shift_jis", "日", [0x93, 0xFA]], ["euc-jp", "日", [0xC6, 0xFC]]
  ] as const) {
    it(`${encoding} gives the same bytes wherever the first non-ASCII character is`, function () {
      for (const length of lengths) {
        const ascii = "a".repeat(length)
        const bytes = new Array<number>(length).fill(0x61)
        expect(iconv.encode(ascii, encoding)).toStrictEqual(utils.bytes(bytes))
        expect(iconv.encode(ascii + char, encoding)).toStrictEqual(utils.bytes([...bytes, ...code]))
        expect(iconv.encode(char + ascii, encoding)).toStrictEqual(utils.bytes([...code, ...bytes]))
        expect(iconv.encode(ascii + char + ascii, encoding)).toStrictEqual(utils.bytes([...bytes, ...code, ...bytes]))
        // A Latin-1 character between ASCII ones, unmapped or not.
        const latin = Array.from(iconv.encode("ÿ", encoding))
        expect(iconv.encode(ascii + "ÿ" + ascii, encoding)).toStrictEqual(utils.bytes([...bytes, ...latin, ...bytes]))
      }
    })

    it(`${encoding} returns bytes that later calls don't change`, function () {
      for (const length of [10, 30, 300, 5000]) {
        const first = iconv.encode(char.repeat(length), encoding)
        const snapshot = Array.from(first)
        iconv.encode("b" + char + "b".repeat(length), encoding)
        expect(Array.from(first)).toStrictEqual(snapshot)
      }
    })
  }
})
