import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("Long multibyte text", function () {
  const specials = ["", "a", "ab c", "\0", "😀", "\uD83D", "\uDE00", "\uFFFF", "ê\u0304"]
  for (const [encoding, text] of [
    ["gbk", "中文"], ["gb18030", "中文"], ["big5hkscs", "中文"], ["euc-kr", "한국"],
    ["shift_jis", "日本"], ["euc-jp", "日本"]
  ]) {
    it(`${encoding} encodes long text like short chunks`, function () {
      // The Node backend reads long text 4096 characters at a time.
      for (const length of [4, 256, 4096]) {
        for (let before = length - 4; before <= length + 1; before++) {
          for (const special of specials) {
            const input = text.repeat(before).slice(0, before) + special
            for (const str of [input, input + text.repeat(5)]) {
              const encoder = iconv.getEncoder(encoding)
              // Chunks of three never reach the loop that reads four characters.
              const expected = (str.match(/[^]{1,3}/g) ?? []).map((chunk) => utils.hex(encoder.write(chunk), true))
              expected.push(utils.hex(encoder.end() ?? [], true))
              expect(utils.hex(iconv.encode(str, encoding), true)).toBe(expected.filter(Boolean).join(" "))
            }
          }
        }
      }
    })
  }
})
