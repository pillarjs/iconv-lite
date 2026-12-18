import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("Decoding around the size limits of the native and shared-buffer paths", function () {
  const samples = {
    "windows-1251": "Привет, мир! ",
    shift_jis: "日本語 text ",
    gb18030: "中文😀 text ",
    "euc-jp": "日本語 text ",
    "iso-2022-jp": "日本語 text "
  }
  const lengths = [1, 31, 32, 33, 34, 63, 64, 65, 255, 256, 257, 8190, 8191, 8192, 8193, 10000]

  for (const [encoding, sample] of Object.entries(samples)) {
    it(`${encoding} decodes mixed and ASCII text of every length`, function () {
      for (const length of lengths) {
        for (const text of [sample, "ASCII text. "]) {
          const expected = text.repeat(length).slice(0, length).toWellFormed().replace(/\uFFFD$/, "?")
          expect(iconv.decode(iconv.encode(expected, encoding), encoding)).toBe(expected)
        }
      }
    })

    it(`${encoding} decoders used in turns don't change each other's output`, function () {
      const first = sample.repeat(20)
      const second = "ASCII, " + sample.repeat(10)
      const inputs = [first, second].map(text => iconv.encode(text, encoding))
      const decoders = inputs.map(() => iconv.getDecoder(encoding))
      const output = ["", ""]
      for (let start = 0; start < inputs[0].length; start += 41) {
        decoders.forEach((decoder, i) => { output[i] += decoder.write(inputs[i].subarray(start, start + 41)) })
      }
      decoders.forEach((decoder, i) => { output[i] += decoder.end() ?? "" })
      expect(output).toStrictEqual([first, second])
    })
  }

  it("decodes correctly after a fatal error leaves units behind", function () {
    const bytes = utils.bytes("41 ".repeat(40) + "98")
    expect(() => iconv.decode(bytes, "windows-1253", { fatal: true })).not.toThrow()
    expect(() => iconv.decode(utils.bytes("c1 ".repeat(40) + "aa"), "windows-1253", { fatal: true })).toThrow(TypeError)
    expect(iconv.decode(utils.bytes("c2 ".repeat(35)), "windows-1253")).toBe("Β".repeat(35))
  })
})
