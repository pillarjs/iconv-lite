import { expect } from "vitest"
import Iconv from "./helpers/full-iconv.js"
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

  it("armscii8 encodes ASCII punctuation as ASCII and still decodes its duplicates", function () {
    for (const text of ["(a), b-c.", "(a), b-c. ".repeat(20)]) {
      expect(iconv.encode(text, "armscii8")).toStrictEqual(iconv.encode(text, "ascii"))
    }
    expect(iconv.decode(utils.bytes("a5a4abaca9"), "armscii8")).toBe("(),-.")
  })

  it("prefers the byte equal to the character only when it decodes to it", function () {
    const custom = new Iconv(iconv.backend)
    const chars = Array.from({ length: 256 }, (_, i) => String.fromCharCode(i))
    chars[0x3F] = "\u00BF"
    chars[0xA1] = "?"
    chars[0xA2] = "!"
    chars[0xA3] = chars[0xA4] = "Ж"
    custom.addEncoding({ "x-duplicates": { type: "_sbcs", chars: chars.join("") } })
    expect(utils.hex(custom.encode("?!Ж", "x-duplicates"))).toBe("a1 21 a4")
  })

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

describe("SBCS ASCII decoding", function () {
  // The last three remap ASCII bytes, so their decoders must not use native ASCII decoding.
  for (const encoding of ["windows-1251", "koi8-r", "windows-1252", "cp437", "cp864", "iso646jp", "viscii"]) {
    it(`${encoding} decodes ASCII controls around the fast-path threshold, including offset views`, function () {
      for (const length of [63, 64, 65, 127, 128, 129, 1024]) {
        const bytes = Array.from({ length }, (_, i) => i % 128)
        // Single bytes are below the threshold, so they always use the table.
        const expected = bytes.map(byte => iconv.decode(utils.bytes([byte]), encoding)).join("")
        const padded = new Uint8Array(length + 6).fill(0xFF)
        padded.set(bytes, 3)
        expect(iconv.decode(utils.bytes(bytes), encoding)).toBe(expected)
        expect(iconv.decode(padded.subarray(3, 3 + length), encoding)).toBe(expected)
      }
    })
  }

  it("finds a non-ASCII byte at every position, alignment and length of long input", function () {
    for (const length of [255, 256, 257, 300]) {
      for (let offset = 0; offset < 4; offset++) {
        const bytes = new Uint8Array(length + offset).subarray(offset).fill(0x41)
        expect(iconv.decode(bytes, "windows-1251")).toBe("A".repeat(length))
        for (let i = 0; i < length; i++) {
          bytes[i] = 0xC6
          expect(iconv.decode(bytes, "windows-1251")).toBe("A".repeat(i) + "Ж" + "A".repeat(length - i - 1))
          bytes[i] = 0x41
        }
      }
    }
  })

  it("uses the table for ASCII bytes that a codec remaps", function () {
    expect(iconv.decode(utils.bytes("41 ".repeat(64) + "5c 41"), "iso646jp")).toBe("A".repeat(64) + "\u00A5A")
  })

  it("decodes non-ASCII bytes before, after and between ASCII blocks", function () {
    for (const prefixLength of [0, 1, 63, 64, 128]) {
      const bytes = utils.bytes("41 ".repeat(prefixLength) + "c6 " + "41 ".repeat(128) + "ff")
      expect(iconv.decode(bytes, "windows-1251")).toBe("A".repeat(prefixLength) + "Ж" + "A".repeat(128) + "я")
    }
  })

  it("applies fatal mode and defaultCharUnicode after an ASCII prefix", function () {
    // 0xAA is unassigned in windows-1253.
    const bytes = utils.bytes("41 ".repeat(64) + "aa 41")
    expect(iconv.decode(bytes, "windows-1253")).toBe("A".repeat(64) + "\uFFFDA")
    expect(iconv.decode(bytes, "windows-1253", { defaultCharUnicode: "<?>" })).toBe("A".repeat(64) + "<?>A")
    expect(() => iconv.decode(bytes, "windows-1253", { fatal: true })).toThrow(TypeError)
    expect(iconv.decode(utils.bytes("41 ".repeat(128)), "windows-1253", { fatal: true })).toBe("A".repeat(128))
  })

  it("decodes streamed ASCII blocks", function () {
    const decoder = iconv.getDecoder("windows-1251")
    expect(decoder.write(utils.bytes("41 ".repeat(100)))).toBe("A".repeat(100))
    expect(decoder.write(utils.bytes("c6 " + "42 ".repeat(100)))).toBe("Ж" + "B".repeat(100))
    expect(decoder.end()).toBeUndefined()
  })
})

describe("SBCS complete-input encode", function () {
  it("matches write() followed by end()", function () {
    for (const text of ["", "A", "Жя", "\uD83D", "A\uD83D", "\uD83D\uDE00", "\uDE00A", "A".repeat(64) + "\uD83D", "Ж".repeat(100) + "\uD83D"]) {
      for (const options of [undefined, { defaultCharByte: 0x21 }, { invalidCharHandler: () => "*" }]) {
        const streamed = iconv.getEncoder("windows-1251", options)
        const parts = [streamed.write(text), streamed.end()]
        const expected = utils.hex(utils.bytes(parts.flatMap(part => part ? [...part] : [])))
        const encoder = iconv.getEncoder("windows-1251", options)
        expect(utils.hex(encoder.encode!(text))).toBe(expected)
        expect(utils.hex(iconv.encode(text, "windows-1251", options))).toBe(expected)
      }
    }
  })

  it("replaces a lead surrogate left pending by an earlier write()", function () {
    const encoder = iconv.getEncoder("windows-1251", { defaultCharByte: 0x21 })
    expect(encoder.write("A\uD83D")).toStrictEqual(utils.bytes("41"))
    expect(utils.hex(encoder.encode!(""))).toBe("21")
    const pair = iconv.getEncoder("windows-1251", { defaultCharByte: 0x21 })
    expect(pair.write("\uD83D")).toStrictEqual(utils.bytes([]))
    expect(utils.hex(pair.encode!("\uDE00B"))).toBe("21 42")
  })

  it("returns null when an invalidCharHandler cancels", function () {
    expect(iconv.encode("A中", "windows-1251", { invalidCharHandler: () => true })).toBeNull()
  })
})
