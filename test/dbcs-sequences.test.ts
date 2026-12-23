import { expect } from "vitest"
import Iconv from "./helpers/full-iconv.js"
import utils from "./helpers/utils.js"

const defaultIconv = utils.requireIconv()

// A vendor table: one code stands for three characters that also have codes of their own. Other
// sequences share a prefix, start with or contain a character without a code (ő, ẽ), or start
// with a three- or four-byte code, as in EUC-TW.
const definitions = {
  "x-seq": {
    type: "_dbcs",
    table: () => [
      ["0", "\u0000", 127],
      ["8140", "\u0FFEáâã", "á", "â", "ã", "\u0FFEáẽ\u0303", "\u0FFEáâ\u0303"],
      ["8150", "\u0FFFő\u0301", "\u0FFEůůů", "\u0FFFůů", "\u0FFFūū", "\u0FFEūūū"],
      ["8fa1a1", "ǘ", "\u0FFFǘ\u0300"],
      ["8ea2a1a1", "ǜ", "\u0FFFǜ\u0300"]
    ]
  }
}

function encodeChunks (iconv: Iconv<Uint8Array>, chunks: string[], options = {}) {
  const encoder = iconv.getEncoder("x-seq", options)
  return utils.hex(utils.concatBufs([...chunks.map(chunk => encoder.write(chunk)), encoder.end() ?? utils.bytes([])]))
}

describe("DBCS sequences in custom tables", function () {
  let iconv: Iconv<Uint8Array>
  beforeEach(function () {
    iconv = new Iconv(defaultIconv.backend)
    iconv.addEncoding(definitions)
  })

  it("decodes a code that stands for three characters", function () {
    expect(iconv.decode(utils.bytes("8140"), "x-seq")).toBe("áâã")
    expect(iconv.decode(utils.bytes("41 8140 42"), "x-seq")).toBe("AáâãB")
    expect(iconv.decode(utils.bytes("8140".repeat(10)), "x-seq")).toBe("áâã".repeat(10))
  })

  it("decodes a three-character code split across chunks", function () {
    const bytes = utils.bytes("41 8140 8140 42")
    const decoder = iconv.getDecoder("x-seq")
    let text = ""
    for (const byte of bytes) text += decoder.write(Uint8Array.of(byte))
    expect(text + (decoder.end() ?? "")).toBe("AáâãáâãB")
  })

  for (const [name, options] of [
    ["default encoder", {}],
    ["invalidCharHandler encoder", { invalidCharHandler: () => undefined }]
  ] as const) {
    describe(name, function () {
      it("encodes a whole three-character sequence as one code", function () {
        expect(encodeChunks(iconv, ["áâã"], options)).toBe("81 40")
        expect(encodeChunks(iconv, ["á", "â", "ã"], options)).toBe("81 40")
        expect(encodeChunks(iconv, ["áâ\u0303"], options)).toBe("81 45")
      })

      it("keeps sequences apart when a later character differs", function () {
        expect(encodeChunks(iconv, ["ááã"], options)).toBe("81 41 81 41 81 43")
      })

      it("encodes an unfinished sequence prefix one character at a time", function () {
        expect(encodeChunks(iconv, ["áâB"], options)).toBe("81 41 81 42 42")
        expect(encodeChunks(iconv, ["á", "â", "B"], options)).toBe("81 41 81 42 42")
        expect(encodeChunks(iconv, ["áâ"], options)).toBe("81 41 81 42")
      })

      it("encodes a sequence that is the start of a longer one", function () {
        for (const [char, long, short] of [["ů", "81 51", "81 52"], ["ū", "81 54", "81 53"]]) {
          expect(encodeChunks(iconv, [char.repeat(3)], options)).toBe(long)
          expect(encodeChunks(iconv, [char.repeat(2)], options)).toBe(short)
          expect(encodeChunks(iconv, [char.repeat(2) + "x"], options)).toBe(short + " 78")
        }
      })

      it("replaces a prefix character without a code of its own", function () {
        expect(encodeChunks(iconv, ["áẽ\u0303"], options)).toBe("81 44")
        expect(encodeChunks(iconv, ["áẽx"], options)).toBe("81 41 3f 78")
        expect(encodeChunks(iconv, ["áẽ"], options)).toBe("81 41 3f")
      })

      it("writes the three- and four-byte code of an unfinished prefix", function () {
        expect(encodeChunks(iconv, ["ǘ\u0300ǘx"], options)).toBe("8f a1 a2 8f a1 a1 78")
        expect(encodeChunks(iconv, ["ǘ"], options)).toBe("8f a1 a1")
        expect(encodeChunks(iconv, ["ǜ\u0300", "ǜ"], options)).toBe("8e a2 a1 a2 8e a2 a1 a1")
      })

      it("replaces a sequence's first character when it has no code of its own", function () {
        expect(encodeChunks(iconv, ["ő\u0301"], options)).toBe("81 50")
        expect(encodeChunks(iconv, ["őx"], options)).toBe("3f 78")
        expect(encodeChunks(iconv, ["ő"], options)).toBe("3f")
      })
    })
  }

  it("asks invalidCharHandler only about characters without a code", function () {
    const seen: string[] = []
    const invalidCharHandler = (char: string) => { seen.push(char) }
    expect(encodeChunks(iconv, ["áâB", "őx", "áẽx"], { invalidCharHandler })).toBe("81 41 81 42 42 3f 78 81 41 3f 78")
    expect(seen).toStrictEqual(["ő", "ẽ"])
  })

  it("cancels the write when invalidCharHandler cancels inside an unfinished prefix", function () {
    const invalidCharHandler = () => true
    expect(iconv.encode("őx", "x-seq", { invalidCharHandler })).toBeNull()
    expect(iconv.encode("áẽx", "x-seq", { invalidCharHandler })).toBeNull()
    expect(iconv.encode("xő", "x-seq", { invalidCharHandler })).toBeNull()
  })

  it("cancels the write when the prefix fails after a replacement for the next character", function () {
    // The handler keeps the default for ☃ or replaces it with "x", then cancels on the prefix's ő.
    for (const replacement of [undefined, "x"]) {
      const invalidCharHandler = (char: string) => char === "ő" ? true : replacement
      expect(iconv.encode("ő☃", "x-seq", { invalidCharHandler })).toBeNull()
    }
  })

  it("replaces each byte of a three-byte code cut off at the end", function () {
    expect(iconv.decode(utils.bytes("41 8f a1"), "x-seq")).toBe("A\uFFFD\uFFFD")
  })
})
