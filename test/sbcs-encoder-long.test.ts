import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

// The Node backend reads long text 4096 characters at a time.
const READ_LENGTH = 4096

function encodeByOne (text: string, defaultChar = 0x3F) {
  return Array.from(text, (char) => char === "я" ? 0xFF : char.codePointAt(0)! < 0x80 ? char.charCodeAt(0) : defaultChar)
}

describe("Long single-byte text", function () {
  for (const [name, special] of Object.entries({
    "a surrogate pair": "😀",
    "a lone lead surrogate": "\uD83D",
    "a lone trail surrogate": "\uDE00",
    "an unmapped character": "漢",
    "a question mark": "?"
  })) {
    it(`encodes ${name} at every position around a read boundary`, function () {
      for (const length of [255, 256, READ_LENGTH, 2 * READ_LENGTH]) {
        for (let before = length - 3; before <= length + 3; before++) {
          for (const after of ["", "я", "я".repeat(300)]) {
            const text = "я".repeat(before) + special + after
            expect(Array.from(iconv.encode(text, "windows-1251"))).toStrictEqual(encodeByOne(text))

            const encoder = iconv.getEncoder("windows-1251", { defaultCharByte: 0x21 })
            const chunks = [encoder.write(text.slice(0, before + 1)), encoder.write(text.slice(before + 1)), encoder.end()]
            expect(chunks.flatMap((chunk) => Array.from(chunk ?? []))).toStrictEqual(encodeByOne(text, 0x21))
          }
        }
      }
    })
  }

  it("does not change earlier results", function () {
    const first = iconv.encode("я".repeat(500), "windows-1251")
    iconv.encode("б".repeat(500), "windows-1251")
    expect(new Set(first)).toStrictEqual(new Set([0xFF]))
  })
})
