import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

function decodeByByte (bytes: number[], encoding: string) {
  const decoder = iconv.getDecoder(encoding)
  return bytes.map((byte) => decoder.write(utils.bytes([byte]))).join("") + (decoder.end() ?? "")
}

describe("Long Japanese text", function () {
  const ascii = Array.from("Plain text 123\n".repeat(4), (char) => char.charCodeAt(0))

  for (const [encoding, japanese, specials] of [
    ["iso-2022-jp", [0x1B, 0x24, 0x42, ...new Array(40).fill([0x46, 0x7C, 0x4B, 0x5C]).flat()], [
      [0x1B, 0x28, 0x42], [0x1B, 0x28, 0x4A, 0x5C, 0x7E], [0x1B, 0x28, 0x49, 0x31], [0x1B, 0x24, 0x42], [0x1B], [0x1B, 0x24],
      [0x0E], [0x0F], [0x80], [0xFF], [0x00], [0x7F], [0x7E, 0x7E], [0x21]
    ]],
    ["euc-jp", new Array(40).fill([0xC6, 0xFC, 0xCB, 0xDC]).flat(), [
      [0x8E, 0xB1], [0x8F, 0xB0, 0xA1], [0x8F], [0x80], [0xFF], [0xA1], [0xC6, 0x41], [0xC6, 0xFF], [0xFE, 0xFE], [0x41]
    ]]
  ] as Array<[string, number[], number[][]]>) {
    it(`${encoding} decodes special bytes anywhere like one byte at a time`, function () {
      for (const text of [ascii, japanese, [...ascii, ...japanese]]) {
        for (const special of specials) {
          for (const at of [0, 1, 2, 3, 31, 32, text.length - 1, text.length]) {
            const input = [...text.slice(0, at), ...special, ...text.slice(at)]
            const expected = decodeByByte(input, encoding)
            expect(iconv.decode(utils.bytes(input), encoding)).toBe(expected)
          }
        }
      }
    })
  }

  it("decodes a plain array of ISO-2022-JP bytes", function () {
    expect(iconv.getDecoder("iso-2022-jp").write(ascii as unknown as Uint8Array)).toBe("Plain text 123\n".repeat(4))
  })

  it("keeps the ISO-2022-JP state after plain ASCII", function () {
    const text = utils.bytes(ascii)
    const escape = utils.bytes([0x1B, 0x28, 0x42])
    const decoder = iconv.getDecoder("iso-2022-jp")
    // Two escape sequences with nothing between them are an error; ASCII text between them is not.
    expect([escape, text, escape, escape].map((chunk) => decoder.write(chunk)).join("")).toBe(iconv.decode(text, "ascii") + "\uFFFD")
  })
})
