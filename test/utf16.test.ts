import { expect } from "vitest"
import utils from "./helpers/utils.js"
const iconv = utils.requireIconv()
const hex = utils.hex

// prettier-ignore
const testStr = "1aя中文☃💩"
const utf16leBuf = utils.bytes("31 00 61 00 4f 04 2d 4e 87 65 03 26 3d d8 a9 dc")
const utf16beBuf = utils.bytes("00 31 00 61 04 4f 4e 2d 65 87 26 03 d8 3d dc a9")
const utf16leBOM = utils.bytes("ff fe")
const utf16beBOM = utils.bytes("fe ff")
const sampleStr = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<数据>נְתוּנִים</数据>"
const weirdBuf = utils.bytes("15 16 17 18") // Can't automatically detect whether it's LE or BE.

describe("UTF-16 encoder chunk boundaries", function () {
  for (const encoding of ["utf16le", "utf16be"]) {
    it(`${encoding} gives the same output across every split, including empty writes`, function () {
      const text = "\uFEFF\0日本\uD83D\uDCA9\uD800x\uDC00\uD800"
      const expected = iconv.encode("\uFEFF\0日本💩�x��", encoding, { addBOM: true })
      expect(iconv.encode(text, encoding, { addBOM: true })).toStrictEqual(expected)
      for (let split = 0; split <= text.length; split++) {
        const encoder = iconv.getEncoder(encoding, { addBOM: true })
        const chunks = [encoder.write(text.slice(0, split)), encoder.write(""), encoder.write(text.slice(split))]
        const end = encoder.end()
        if (end) chunks.push(end)
        expect(utils.bytes(chunks.flatMap(chunk => Array.from(chunk!)))).toStrictEqual(expected)
      }
    })
  }
})

describe("UTF-16 encoder surrogates at every length", function () {
  // The byte, native and Uint16Array paths must agree with toWellFormed().
  const units = ["a", "中", "\uD83D", "\uDCA9", "\uD800", "\uDC00", "\uD83D\uDCA9", "\uD83D", "\uD800"]
  for (const encoding of ["utf-16le", "utf-16be"]) {
    it(`${encoding} matches String#toWellFormed()`, function () {
      for (const length of [0, 1, 2, 3, 15, 16, 17, 18, 63, 64, 65, 66, 1000]) {
        for (let offset = 0; offset < units.length; offset++) {
          const text = (units.slice(offset).join("") + units.join("").repeat(100)).slice(0, length)
          const expected = Array.from(text.toWellFormed().split(""), char => {
            const code = char.charCodeAt(0)
            return encoding === "utf-16le" ? [code & 0xFF, code >> 8] : [code >> 8, code & 0xFF]
          }).flat()
          expect(iconv.encode(text, encoding), JSON.stringify(text)).toStrictEqual(utils.bytes(expected))
        }
      }
    })
  }
})

describe("ucs2 alias", function () {
  it("decodes identically to utf-16le", function () {
    expect(iconv.decode(utf16leBuf, "ucs2")).toBe(iconv.decode(utf16leBuf, "utf-16le"))
  })

  it("encodes identically to utf-16le", function () {
    expect(hex(iconv.encode(testStr, "ucs2"))).toBe(hex(iconv.encode(testStr, "utf-16le")))
  })

  it("resolves the 'ucs-2' label too", function () {
    expect(iconv.decode(utf16leBuf, "ucs-2")).toBe(iconv.decode(utf16leBuf, "utf-16le"))
  })
})

describe("WHATWG utf-16 label aliases", function () {
  for (const label of ["unicode", "csunicode", "iso-10646-ucs-2", "unicodefeff"]) {
    it(`'${label}' decodes as UTF-16LE`, function () {
      expect(iconv.decode(utf16leBuf, label)).toBe(iconv.decode(utf16leBuf, "utf-16le"))
    })
  }

  it("'unicodefffe' decodes as UTF-16BE", function () {
    expect(iconv.decode(utf16beBuf, "unicodefffe")).toBe(iconv.decode(utf16beBuf, "utf-16be"))
  })
})

describe("UTF-16LE encoder", function () {
  const enc = "utf16-le"
  it("encodes basic strings correctly", function () {
    expect(hex(iconv.encode("", enc))).toBe("")
    expect(hex(iconv.encode(testStr, enc))).toBe(hex(utf16leBuf))
  })

  it("adds BOM if asked", function () {
    expect(hex(iconv.encode(testStr, enc, { addBOM: true }))).toBe(hex(utf16leBOM) + " " + hex(utf16leBuf))
  })

  // Like TextEncoder does for UTF-8.
  it("replaces unpaired surrogates with U+FFFD", function () {
    expect(hex(iconv.encode(" \uD800 \uDE00 \uDE00\uD800 \uD800", enc))).toBe(hex(utils.bytes("2000 fdff 2000 fdff 2000 fdff fdff 2000 fdff")))
  })

  it("encodes every non-surrogate BMP code point as its code unit", function () {
    let s = ""
    const arr = []
    for (let i = 0; i < 65536; i++) {
      if (i >= 0xD800 && i <= 0xDFFF) continue
      s += String.fromCharCode(i)
      arr.push(i & 0xff, i >> 8)
    }
    expect(hex(iconv.encode(s, enc))).toBe(hex(utils.bytes(arr)))
  })

  it("joins a surrogate pair split on a chunk boundary", function () {
    const encoder = iconv.getEncoder(enc)
    expect(hex(encoder.write("\uD83D"))).toBe("")
    expect(hex(encoder.write("\uDCA9"))).toBe("3d d8 a9 dc")
    expect(encoder.end()).toBe(undefined)
  })

  it("replaces a trailing high surrogate at end(), then stays usable", function () {
    const encoder = iconv.getEncoder(enc)
    expect(hex(encoder.write("a\uD83D"))).toBe("61 00")
    expect(hex(encoder.end()!)).toBe("fd ff")
    expect(hex(encoder.write("\uDCA9"))).toBe("fd ff")
    expect(encoder.end()).toBe(undefined)
  })
})

describe("UTF-16LE decoder", function () {
  const enc = "utf16-le"
  it("decodes basic buffers correctly", function () {
    expect(iconv.decode(utf16leBuf, enc)).toBe(testStr)
  })

  it("decodes uneven length buffers showing an error", function () {
    expect(iconv.decode(utils.bytes("61 00 00"), enc)).toBe("a�")
  })

  it("decodes very short buffers correctly", function () {
    expect(iconv.decode(utils.bytes([]), enc)).toBe("")
    expect(iconv.decode(utils.bytes([0x61]), enc)).toBe("�")
  })

  // Per the WHATWG Encoding Standard, the UTF-16 decoder replaces unpaired/invalid surrogates with
  // U+FFFD. (This behaves identically across the Node and Web backends.)
  it("replaces unpaired surrogates with U+FFFD (per WHATWG)", function () {
    // prettier-ignore
    const buf = utils.bytes("2000 00d8 2000 00de 2000 00de 00d8 2000 00d8")
    expect(iconv.decode(buf, enc)).toBe(" � � �� �")
  })

  it("round-trips all non-surrogate BMP code points", function () {
    let s = ""
    for (let i = 0; i < 0x10000; i++) {
      if (i >= 0xD800 && i <= 0xDFFF) continue // Surrogates aren't round-trippable per WHATWG.
      s += String.fromCharCode(i)
    }
    expect(iconv.decode(iconv.encode(s, enc), enc)).toBe(s)
  })

  it(
    "handles chunks with uneven lengths correctly",
    utils.checkDecoderChunks(enc, {
      inputs: [[], [0x61], [], [0x00], [0x61], [0x00, 0x61], [0x00, 0x00]],
      outputs: ["", "", "", "a", "", "a", "a", "�"]
    })
  )

  it(
    "doesn't split valid surrogate pairs between chunks",
    utils.checkDecoderChunks(enc, [
      {
        inputs: [[0x3d, 0xd8, 0x3b], [0xde]],
        outputs: ["", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0x3d, 0xd8], [0x3b], [0xde]],
        outputs: ["", "", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0x3d], [0xd8, 0x3b], [0xde]],
        outputs: ["", "", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0x3d], [0xd8], [0x3b], [0xde]],
        outputs: ["", "", "", "\uD83D\uDE3B"]
      }
    ])
  )

  it(
    "handles complex surrogate pairs cases",
    utils.checkDecoderChunks(enc, [
      {
        inputs: [[0x3e], [0xd9], [0x3d], [0xd8], [0x3b], [0xde]],
        outputs: ["", "", "", "\uFFFD", "", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0x3e, 0xd9, 0x3d], [0xd8], [0x3b, 0xde]],
        outputs: ["", "\uFFFD", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0x3e, 0xd9, 0x3d]],
        outputs: ["", "�"]
      },
      {
        inputs: [[0x3e, 0xd9], [0x3d]],
        outputs: ["", "", "�"]
      },
      {
        inputs: [[0x3e, 0xd9]],
        outputs: ["", "�"]
      }
    ])
  )
})

describe("UTF-16BE encoder", function () {
  const enc = "utf16-be"
  it("encodes basic strings correctly", function () {
    expect(hex(iconv.encode("", enc))).toBe("")
    expect(hex(iconv.encode(testStr, enc))).toBe(hex(utf16beBuf))
  })

  it("adds BOM if asked", function () {
    expect(hex(iconv.encode(testStr, enc, { addBOM: true }))).toBe(hex(utf16beBOM) + " " + hex(utf16beBuf))
  })

  it("replaces unpaired surrogates with U+FFFD", function () {
    expect(hex(iconv.encode(" \uD800 \uDE00 \uDE00\uD800 \uD800", enc))).toBe(hex(utils.bytes("0020 fffd 0020 fffd 0020 fffd fffd 0020 fffd")))
  })

  it("joins a surrogate pair split on a chunk boundary", function () {
    const encoder = iconv.getEncoder(enc)
    expect(hex(encoder.write("\uD83D"))).toBe("")
    expect(hex(encoder.write("\uDCA9"))).toBe("d8 3d dc a9")
    expect(encoder.end()).toBe(undefined)
  })
})

describe("UTF-16BE decoder", function () {
  const enc = "utf16-be"
  it("decodes basic buffers correctly", function () {
    expect(iconv.decode(utf16beBuf, enc)).toBe(testStr)
  })

  it("decodes uneven length buffers showing an error", function () {
    expect(iconv.decode(utils.bytes([0, 0x61, 0]), enc)).toBe("a�")
  })

  it("decodes very short buffers correctly", function () {
    expect(iconv.decode(utils.bytes([]), enc)).toBe("")
    expect(iconv.decode(utils.bytes([0x61]), enc)).toBe("�")
  })

  // See note in the UTF-16LE decoder above.
  it("replaces unpaired surrogates with U+FFFD (per WHATWG)", function () {
    // prettier-ignore
    const buf = utils.bytes("0020 d800 0020 de00 0020 de00 d800 0020 d800")
    expect(iconv.decode(buf, enc)).toBe(" � � �� �")
  })

  it("round-trips all non-surrogate BMP code points", function () {
    let s = ""
    for (let i = 0; i < 0x10000; i++) {
      if (i >= 0xD800 && i <= 0xDFFF) continue // Surrogates aren't round-trippable per WHATWG.
      s += String.fromCharCode(i)
    }
    expect(iconv.decode(iconv.encode(s, enc), enc)).toBe(s)
  })

  it(
    "handles chunks with uneven lengths correctly",
    utils.checkDecoderChunks(enc, {
      inputs: [[], [0x00], [], [0x61], [0x00], [0x61, 0x00], [0x61, 0x00]],
      outputs: ["", "", "", "a", "", "a", "a", "�"]
    })
  )

  it(
    "doesn't split valid surrogate pairs between chunks",
    utils.checkDecoderChunks(enc, [
      {
        inputs: [[0xd8, 0x3d, 0xde], [0x3b]],
        outputs: ["", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0xd8, 0x3d], [0xde], [0x3b]],
        outputs: ["", "", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0xd8], [0x3d, 0xde], [0x3b]],
        outputs: ["", "", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0xd8], [0x3d], [0xde], [0x3b]],
        outputs: ["", "", "", "\uD83D\uDE3B"]
      }
    ])
  )

  it(
    "handles complex surrogate pairs cases",
    utils.checkDecoderChunks(enc, [
      {
        inputs: [[0xd9], [0x3e], [0xd8], [0x3d], [0xde], [0x3b]],
        outputs: ["", "", "", "\uFFFD", "", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0xd9, 0x3e, 0xd8], [0x3d], [0xde, 0x3b]],
        outputs: ["", "\uFFFD", "\uD83D\uDE3B"]
      },
      {
        inputs: [[0xd9, 0x3e, 0xd8]],
        outputs: ["", "�"]
      },
      {
        inputs: [[0xd9, 0x3e], [0xd8]],
        outputs: ["", "", "�"]
      },
      {
        inputs: [[0xd9, 0x3e]],
        outputs: ["", "�"]
      }
    ])
  )
})

describe("UTF-16 encoder", function () {
  const enc = "utf-16"
  it("uses UTF-16LE and adds BOM when encoding", function () {
    expect(hex(iconv.encode(testStr, enc))).toBe(hex(utf16leBOM) + " " + hex(utf16leBuf))
  })

  it("doesn't change encoding options reused for other encodings", function () {
    const options = {}
    expect(hex(iconv.encode(testStr, enc, options))).toBe(hex(utf16leBOM) + " " + hex(utf16leBuf))
    expect(hex(iconv.encode("A", "utf8", options))).toBe("41")
    expect(options).toStrictEqual({})
  })

  it("accepts frozen encoding options when adding the default BOM", function () {
    expect(hex(iconv.encode(testStr, enc, Object.freeze({})))).toBe(hex(utf16leBOM) + " " + hex(utf16leBuf))
  })

  it("honors BOM defaults and explicit settings in frozen encoding options", function () {
    for (const [addBOM, includeBOM] of [[undefined, true], [null, false], [false, false], [true, true]] as const) {
      const expected = (includeBOM ? hex(utf16leBOM) + " " : "") + hex(utf16leBuf)
      expect(hex(iconv.encode(testStr, enc, Object.freeze({ addBOM })))).toBe(expected)
    }
  })

  it("preserves inherited encoding options", function () {
    class Options {
      get addBOM () { return false }
    }
    for (const options of [Object.create({ addBOM: false }), new Options()]) {
      expect(hex(iconv.encode(testStr, enc, options))).toBe(hex(utf16leBuf))
      expect(Object.keys(options)).toStrictEqual([])
    }
  })

  it("can skip BOM", function () {
    expect(hex(iconv.encode(testStr, enc, { addBOM: false }))).toBe(hex(utf16leBuf))
  })
})

describe("UTF-16 decoder", function () {
  const enc = "utf-16"
  const encLE = "utf-16le"
  const encBE = "utf-16be"

  it("uses BOM to determine encoding", function () {
    expect(iconv.decode(utils.concatBufs([utf16leBOM, utf16leBuf]), enc)).toBe(testStr)
    expect(iconv.decode(utils.concatBufs([utf16beBOM, utf16beBuf]), enc)).toBe(testStr)
  })

  it("handles very short buffers", function () {
    expect(iconv.decode(utils.bytes([]), enc)).toBe("")
    expect(iconv.decode(utils.bytes([0x61]), enc)).toBe("�")
  })

  // https://encoding.spec.whatwg.org/#names-and-labels maps "utf-16" to UTF-16LE.
  it("uses UTF-16LE without a BOM, whatever the text looks like", function () {
    for (const text of [sampleStr, testStr, "　一倀", "䄀䈀一"]) {
      expect(iconv.decode(iconv.encode(text, encLE), enc)).toBe(text)
    }
    const beBytes = iconv.encode(sampleStr, encBE)
    expect(iconv.decode(beBytes, enc)).toBe(iconv.decode(beBytes, encLE))
  })

  it("prefers the BOM over the default encoding", function () {
    for (const [encoding, defaultEncoding] of [[encLE, encBE], [encBE, encLE]] as const) {
      expect(iconv.decode(iconv.encode("a中", encoding, { addBOM: true }), enc, { defaultEncoding })).toBe("a中")
    }
  })

  it("can be given a different default encoding", function () {
    expect(iconv.decode(weirdBuf, enc, { defaultEncoding: encBE })).toBe(iconv.decode(weirdBuf, encBE))
  })

  it("gives the same output across every pair of split points", function () {
    for (const encoding of [encLE, encBE]) {
      const input = iconv.encode("a中💩", encoding, { addBOM: true })
      for (let i = 0; i <= input.length; i++) {
        for (let j = i; j <= input.length; j++) {
          const decoder = iconv.getDecoder(enc)
          const res = decoder.write(input.subarray(0, i)) + decoder.write(input.subarray(i, j)) +
            decoder.write(input.subarray(j)) + (decoder.end() || "")
          expect(res, `${encoding}, splits ${i}, ${j}`).toBe("a中💩")
        }
      }
    }
  })

  it("returns text as soon as it has two bytes", function () {
    const decoder = iconv.getDecoder(enc)
    expect(decoder.write(utils.bytes([0x61]))).toBe("")
    expect(decoder.write(utils.bytes([]))).toBe("")
    expect(decoder.write(utils.bytes([0x00]))).toBe("a")
    expect(decoder.end()).toBeUndefined()
  })

  it("rejects a single byte in fatal mode", function () {
    expect(() => iconv.decode(utils.bytes([0x61]), enc, { fatal: true })).toThrow(TypeError)
  })
})

// Adapted from @exodus/bytes' utf16 tests: unpaired/invalid surrogates must be replaced with
// U+FFFD regardless of where they sit in the input. We re-check each case at a range of offsets,
// which shifts the bad code unit around and guards against position/alignment-specific bugs.
describe("UTF-16 decoder robustness", function () {
  const orphans = [
    { invalid: [0x61, 0x62, 0xD800, 0x77, 0x78], replaced: [0x61, 0x62, 0xFFFD, 0x77, 0x78] },
    { invalid: [0xD800], replaced: [0xFFFD] },
    { invalid: [0xD800, 0xD800], replaced: [0xFFFD, 0xFFFD] },
    { invalid: [0x61, 0x62, 0xDFFF, 0x77, 0x78], replaced: [0x61, 0x62, 0xFFFD, 0x77, 0x78] },
    { invalid: [0xDFFF, 0xD800], replaced: [0xFFFD, 0xFFFD] }
  ]

  function unitsToBytes (units: number[], littleEndian: boolean) {
    const bytes = []
    for (const u of units) {
      if (littleEndian) { bytes.push(u & 0xff, u >> 8) } else { bytes.push(u >> 8, u & 0xff) }
    }
    return utils.bytes(bytes)
  }

  for (const enc of ["utf-16le", "utf-16be"]) {
    const le = enc === "utf-16le"
    for (const { invalid, replaced } of orphans) {
      const label = invalid.map((u) => u.toString(16)).join(",")
      it(`replaces unpaired surrogates [${label}] at any offset (${enc})`, function () {
        const expectedTail = String.fromCharCode.apply(null, replaced)
        for (let p = 0; p <= 40; p++) {
          const prefix = new Array(p).fill(0x20) // p spaces, shifting the bad unit's position.
          const buf = unitsToBytes(prefix.concat(invalid), le)
          expect(iconv.decode(buf, enc)).toBe(" ".repeat(p) + expectedTail)
        }
      })
    }
  }
})

// Opt-in WHATWG "fatal" mode: { fatal: true } throws on invalid input instead of replacing with
// U+FFFD. The default stays lenient (replacement), matching TextDecoder's own default.
describe("UTF-16 decoder fatal mode (opt-in)", function () {
  for (const enc of ["utf-16le", "utf-16be"]) {
    const lone = enc === "utf-16le" ? utils.bytes("00d8") : utils.bytes("d800") // Lone high surrogate.
    const odd = enc === "utf-16le" ? utils.bytes("610000") : utils.bytes("006100") // Truncated code unit.

    it(`throws on invalid input when { fatal: true } (${enc})`, function () {
      expect(function () { iconv.decode(lone, enc, { fatal: true }) }).toThrowError()
      expect(function () { iconv.decode(odd, enc, { fatal: true }) }).toThrowError()
    })

    it(`still decodes valid input when { fatal: true } (${enc})`, function () {
      expect(iconv.decode(iconv.encode(testStr, enc), enc, { fatal: true })).toBe(testStr)
    })

    it(`replaces instead of throwing by default (${enc})`, function () {
      expect(iconv.decode(lone, enc)).toBe("�")
    })
  }
})

describe("UTF-16 decoder fast path and fallback", function () {
  // Well-formed text, lone surrogates, a split pair and a lone lead surrogate at the end.
  const text = "a﻿\0日💩b\uDC00c\uD800d😻e\uD83D"
  for (const encoding of ["utf-16le", "utf-16be"]) {
    // Built by hand: the encoder would replace the lone surrogates.
    const bytes = utils.bytes(text.split("").flatMap(char => {
      const code = char.charCodeAt(0)
      return encoding === "utf-16le" ? [code & 0xFF, code >> 8] : [code >> 8, code & 0xFF]
    }))
    const expected = new TextDecoder(encoding, { ignoreBOM: true }).decode(bytes)

    it(`${encoding} matches TextDecoder across every pair of split points`, function () {
      for (let i = 0; i <= bytes.length; i++) {
        for (let j = i; j <= bytes.length; j++) {
          const decoder = iconv.getDecoder(encoding, { stripBOM: false })
          const res = decoder.write(bytes.subarray(0, i)) + decoder.write(bytes.subarray(i, j)) +
            decoder.write(bytes.subarray(j)) + (decoder.end() ?? "")
          expect(res, `splits ${i}, ${j}`).toBe(expected)
        }
      }
    })

    it(`${encoding} can be reused after end() and after a fatal error`, function () {
      const decoder = iconv.getDecoder(encoding, { stripBOM: false, fatal: true })
      expect(decoder.write(bytes.subarray(0, 3))).toBe("a")
      expect(() => decoder.end()).toThrow(TypeError)
      expect(decoder.write(bytes.subarray(0, 8))).toBe("a﻿\0日")
      expect(decoder.end()).toBeUndefined()
      // A lone trail surrogate throws; pending input is discarded.
      expect(decoder.write(bytes.subarray(0, 1))).toBe("")
      expect(() => decoder.write(bytes.subarray(1, 18))).toThrow(TypeError)
      expect(decoder.write(bytes.subarray(0, 4))).toBe("a﻿")
      expect(decoder.end()).toBeUndefined()
    })

    it(`${encoding} decodes offset views without modifying them`, function () {
      const backing = new Uint8Array(bytes.length + 3)
      backing.set(bytes, 1)
      const snapshot = backing.slice()
      const view = backing.subarray(1, 1 + 14)
      expect(iconv.decode(view, encoding, { stripBOM: false })).toBe(text.slice(0, 7))
      expect(backing).toStrictEqual(snapshot)
    })
  }
})

describe("UTF-16 decoder reuse across calls", function () {
  for (const encoding of ["utf-16le", "utf-16be"]) {
    it(`${encoding} keeps no state between decoders`, function () {
      const lead = encoding === "utf-16le" ? [0x3D, 0xD8] : [0xD8, 0x3D]
      const trail = encoding === "utf-16le" ? [0xA9, 0xDC] : [0xDC, 0xA9]
      const letter = encoding === "utf-16le" ? [0x61, 0] : [0, 0x61]
      for (const fatal of [false, true]) {
        const first = iconv.getDecoder(encoding, { fatal })
        const second = iconv.getDecoder(encoding, { fatal })
        expect(first.write(utils.bytes([...letter, ...lead]))).toBe("a")
        expect(second.write(utils.bytes(letter))).toBe("a")
        expect(first.write(utils.bytes(trail))).toBe("\uD83D\uDCA9")
        expect(second.end()).toBeUndefined()
      }
      expect(() => iconv.decode(utils.bytes([...trail, ...letter]), encoding, { fatal: true })).toThrow(TypeError)
      expect(iconv.decode(utils.bytes(letter), encoding, { fatal: true })).toBe("a")
    })
  }

  it("decodes more input than one TextDecoder is used for", function () {
    const bytes = new Uint8Array(0x900000).fill(0x20)
    for (let i = 0; i < 2; i++) {
      expect(iconv.decode(bytes, "utf-16le") === "\u2020".repeat(bytes.length / 2)).toBe(true)
    }
    expect(iconv.decode(utils.bytes([0x61, 0]), "utf-16le")).toBe("a")
  })
})
