import { describe, expect, it } from "vitest"
import type { EncodeOptions } from "iconv-lite"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()
const { bytes } = utils
const hex = (encoded: Uint8Array) => utils.hex(encoded).replaceAll(" ", "")

const legacy = { encodeLegacyChars: true }

// Every one-, two- and three-byte code the encoding can hold.
function * codes (encoding: string) {
  for (let lead = 0; lead < 0x100; lead++) {
    yield [lead]
    if (lead < 0x80) continue
    for (let trail = 0x40; trail < 0xFF; trail++) yield [lead, trail]
  }
  if (encoding !== "euc-jp") return
  for (let row = 0xA1; row < 0xFF; row++) {
    for (let cell = 0xA1; cell < 0xFF; cell++) yield [0x8F, row, cell]
  }
}

function encodeChunks (chunks: string[], encoding: string, options: EncodeOptions) {
  const encoder = iconv.getEncoder(encoding, options)
  return [...chunks.map(chunk => encoder.write(chunk)), encoder.end()].map(chunk => chunk ? hex(chunk) : "").join("")
}

describe("encodeLegacyChars", function () {
  for (const encoding of ["big5", "euc-jp", "shift_jis"]) {
    it(`encodes every character that ${encoding} decodes`, function () {
      const lost = []
      let standard = 0
      for (const code of codes(encoding)) {
        const text = iconv.decode(Uint8Array.from(code), encoding)
        if (text.includes("\uFFFD")) continue
        const encoded = iconv.encode(text, encoding, legacy)
        if (iconv.decode(encoded, encoding) !== text) lost.push(code)
        // Characters that the standard encodes keep their bytes.
        const byDefault = iconv.encode(text, encoding)
        if (iconv.decode(byDefault, encoding) !== text) continue
        standard++
        expect(hex(encoded)).toBe(hex(byDefault))
      }
      expect(lost).toEqual([])
      expect(standard).toBeGreaterThan(6000)
    })
  }

  for (const [encoding, text, legacyBytes, defaultBytes] of [
    ["big5", "À中𡩣", "8859a4a48761", "3fa4a43f"],
    ["big5", "Ê̄Êê̌", "8862886688a5", "3f3f3f3f3f"],
    ["euc-jp", "a¡あ˘ｱ", "618fa2c2a4a28fa2af8eb1", "613fa4a23f8eb1"],
    ["gbk", "中€\uE7C7😀é", "d6d0808135f4379439fc36a8a6", "d6d0803f3fa8a6"],
    ["shift_jis", "あ\uE000\uE757", "82a0f040f9fc", "82a03f3f"]
  ] as const) {
    it(`writes the original bytes of ${text} in ${encoding}, however the text is split`, function () {
      expect(hex(iconv.encode(text, encoding))).toBe(defaultBytes)
      expect(hex(iconv.encode(text, encoding, legacy))).toBe(legacyBytes)
      expect(hex(iconv.encode(text, encoding, { encodeLegacyChars: false }))).toBe(defaultBytes)
      expect(iconv.decode(bytes(legacyBytes), encoding)).toBe(text)
      expect(encodeChunks(text.split(""), encoding, legacy)).toBe(legacyBytes)
      // Long input takes the paths that copy runs of characters.
      expect(hex(iconv.encode(text.repeat(100), encoding, legacy))).toBe(legacyBytes.repeat(100))
      expect(hex(iconv.encode("a".repeat(100) + text, encoding, legacy))).toBe("61".repeat(100) + legacyBytes)
    })

    it(`calls invalidCharHandler only for what ${encoding} can't encode in ${text}`, function () {
      const chars: string[] = []
      const options = { ...legacy, invalidCharHandler: (char: string) => { chars.push(char) } }
      expect(hex(iconv.encode(text + "\uD83D", encoding, options)!)).toBe(legacyBytes + "3f")
      expect(chars).toHaveLength(1)
    })
  }

  // https://encoding.spec.whatwg.org/#gbk-decoder is the GB18030 decoder.
  it("encodes to GB18030 four-byte codes in GBK", function () {
    for (let start = 0x80; start < 0x110000; start += 0x1000) {
      let text = ""
      for (let code = start; code < Math.min(start + 0x1000, 0x110000); code++) {
        if (code < 0xD800 || code > 0xDFFF) text += String.fromCodePoint(code)
      }
      const encoded = iconv.encode(text, "gbk", legacy)
      // Decodes to the same text as GB18030, which differs only in the euro sign.
      expect(iconv.decode(encoded, "gbk") === iconv.decode(iconv.encode(text, "gb18030"), "gbk")).toBe(true)
      if (!text.includes("€")) expect(hex(encoded) === hex(iconv.encode(text, "gb18030"))).toBe(true)
    }
  })

  it("does not change encodings that encode everything they decode", function () {
    for (const encoding of ["windows-1252", "euc-kr", "gb18030", "cp950", "utf-8", "iso-2022-jp"]) {
      expect(hex(iconv.encode("aé中À", encoding, legacy))).toBe(hex(iconv.encode("aé中À", encoding)))
    }
  })

  it("replaces unpaired surrogates", function () {
    for (const encoding of ["big5", "euc-jp", "gbk", "shift_jis"]) {
      expect(hex(iconv.encode("À\uD800a\uDC00", encoding, { ...legacy, defaultCharByte: 0x23 })).slice(-6)).toBe("236123")
    }
  })
})
