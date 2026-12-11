import { expect } from "vitest"
import utils from "./helpers/utils.js"
import { addSequenceEncoding, sequenceEncoding } from "./helpers/sequence-table.js"

const iconv = utils.requireIconv()
addSequenceEncoding(iconv)
const spaced = (hex: string) => hex.replace(/ /g, "").replace(/..(?!$)/g, "$& ")

// Each case interrupts the table-only loops with input that needs the general path, then resumes.
describe("DBCS fast loops and their fallback", function () {
  const encodeCases: [string, string, string][] = [
    ["gbk", "中\0中", "d6d0 00 d6d0"],
    ["gbk", "中😱中", "d6d0 3f d6d0"],
    ["gb18030", "中\u0080中😱中", "d6d0 81308130 d6d0 95308335 d6d0"],
    [sequenceEncoding, "中Ê̄中𠕇中Ê中", "a4a4 8862 a4a4 fa40 a4a4 8866 a4a4"],
    ["shift_jis", "あ\uD800あ😀あ", "82a0 3f 82a0 3f 82a0"],
    ["cp949", "한abc\u0080한", "c7d1 616263 3f c7d1"]
  ]
  for (const [encoding, text, hex] of encodeCases) {
    it(`${encoding} encodes ${JSON.stringify(text)}`, function () {
      expect(utils.hex(iconv.encode(text, encoding))).toBe(spaced(hex))
      // The same output when every character arrives in its own write().
      const encoder = iconv.getEncoder(encoding)
      const chunks = [...text.split("").map(char => encoder.write(char)), encoder.end()]
      expect(utils.hex(utils.bytes(chunks.flatMap(chunk => Array.from(chunk ?? []))))).toBe(spaced(hex))
    })
  }

  const decodeCases: [string, string, string][] = [
    ["gbk", "d6d0 ff d6d0 81", "中�中�"],
    ["gb18030", "d6d0 81308130 d6d0", "中\u0080中"],
    ["big5", "a4a4 8862 a4a4 fa40 a4a4", "中Ê̄中𠕇中"],
    ["shift_jis", "82a0 a0 82a0 85 40 82a0", "あ�あ�@あ"],
    ["cp949", "c7d1 ff c7d1", "한�한"]
  ]
  for (const [encoding, hex, text] of decodeCases) {
    it(`${encoding} decodes ${hex}`, function () {
      const bytes = utils.bytes(hex)
      expect(iconv.decode(bytes, encoding)).toBe(text)
      // Every split point, including a lead byte at the end of a chunk.
      for (let split = 0; split <= bytes.length; split++) {
        const decoder = iconv.getDecoder(encoding)
        const result = decoder.write(bytes.subarray(0, split)) + decoder.write(bytes.subarray(split)) + (decoder.end() ?? "")
        expect(result, `split at ${split}`).toBe(text)
      }
    })
  }
})
