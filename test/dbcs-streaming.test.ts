import { expect } from "vitest"
import utils from "./helpers/utils.js"
import { addSequenceEncoding, sequenceEncoding } from "./helpers/sequence-table.js"
const iconv = utils.requireIconv()
addSequenceEncoding(iconv)

describe("DBCS streaming", function () {
  const encodeCases = [
    [sequenceEncoding, "Ê中", "88 66 a4 a4"],
    [sequenceEncoding, "Ê𠕇", "88 66 fa 40"],
    [sequenceEncoding, "Ê\uD800", "88 66 3f"],
    [sequenceEncoding, "Ê\u0304", "88 62"],
    ["eucjp", "\uD800日", "3f c6 fc"],
    ["gb18030", "😱", "95 30 83 35"],
    ["gbk", "a\uE7C7b", "61 3f 62"]
  ]

  for (const [encoding, text, expected] of encodeCases) {
    it(`encodes ${JSON.stringify(text)} as ${encoding} at every chunk boundary`, function () {
      for (let split = 0; split <= text.length; split++) {
        const encoder = iconv.getEncoder(encoding)
        const chunks = [encoder.write(text.slice(0, split)), encoder.write(""), encoder.write(text.slice(split))]
        const tail = encoder.end()
        if (tail) chunks.push(tail)
        expect(utils.hex(utils.concatBufs(chunks)), `split at ${split}`).toBe(expected)
        expect(encoder.end()).toBe(undefined)
      }
    })
  }

  const invalidSequenceSuffixes: [string, (number | null)[]][] = [
    ["\uDC00", [null]],
    ["\uD800", [null]],
    ["\uD800A", [null, 0x41]],
    ["\uD800\u0304", [null, null]],
    ["\uDC00\u030C", [null, null]],
    ["\uD800\uD800", [null, null]],
    ["\uDC00\uD800A", [null, null, 0x41]],
    ["\uD800\uD841\uDD47", [null, 0xFA, 0x40]],
    ["\uD800Ê\u0304", [null, 0x88, 0x62]]
  ]
  for (const [prefix, prefixBytes] of [["Ê", [0x88, 0x66]], ["ê", [0x88, 0xA7]]] as const) {
    for (const [suffix, suffixBytes] of invalidSequenceSuffixes) {
      it(`keeps DBCS sequence order before ${JSON.stringify(prefix + suffix)} at every chunk boundary`, function () {
        const input = prefix + suffix
        for (const defaultCharByte of [undefined, 0, 0x21, 0xFF]) {
          const expected = utils.bytes([...prefixBytes, ...suffixBytes.map(byte => byte ?? defaultCharByte ?? 0x3F)])
          for (const handler of [undefined, { invalidCharHandler () {} }]) {
            const options = { ...handler, defaultCharByte }
            expect(iconv.encode(input, sequenceEncoding, options)).toStrictEqual(expected)
            for (let first = 0; first <= input.length; first++) {
              for (let second = first; second <= input.length; second++) {
                const encoder = iconv.getEncoder(sequenceEncoding, options)
                const chunks = [
                  encoder.write(input.slice(0, first)), encoder.write(""),
                  encoder.write(input.slice(first, second)), encoder.write(input.slice(second))
                ]
                const tail = encoder.end()
                if (tail) chunks.push(tail)
                expect(utils.concatBufs(chunks), `splits at ${first}, ${second}`).toStrictEqual(expected)
                expect(encoder.end()).toBeUndefined()
              }
            }
          }
        }
      })
    }
  }

  it("handles GBK U+E7C7 errors and positions at every chunk boundary", function () {
    const text = "a\uE7C7\uE7C7中b"
    for (let split = 0; split <= text.length; split++) {
      const calls: unknown[] = []
      const encoder = iconv.getEncoder("gbk", {
        invalidCharHandler (char, index) { calls.push([char, index]); return "!" }
      })
      const chunks = [encoder.write(text.slice(0, split)), encoder.write(""), encoder.write(text.slice(split))]
      const tail = encoder.end()
      if (tail) chunks.push(tail)
      expect(utils.hex(utils.concatBufs(chunks)), `split at ${split}`).toBe("61 21 21 d6 d0 62")
      // Handler positions are relative to the write where each character starts.
      const expectedCalls = [1, 2].map(index => ["\uE7C7", index < split ? index : index - split])
      expect(calls, `split at ${split}`).toStrictEqual(expectedCalls)
      expect(encoder.end()).toBe(undefined)
    }
  })

  const chunkedEncodeCases: [string, string[], string, string][] = [
    [sequenceEncoding, ["Ê", "中", "ABC"], "88 66 a4 a4 41 42 43", "Ê中ABC"],
    [sequenceEncoding, ["ê", "中"], "88 a7 a4 a4", "ê中"],
    ["gb18030", ["\uD884", "\uC240"], "3f 83 32 93 31", "?\uC240"]
  ]

  for (const [encoding, inputs, expected, decoded] of chunkedEncodeCases) {
    it(`preserves ${encoding} encoder output across chunks ${JSON.stringify(inputs)}`, function () {
      const encoder = iconv.getEncoder(encoding)
      const chunks = inputs.map(input => encoder.write(input))
      const tail = encoder.end()
      if (tail) chunks.push(tail)
      const output = utils.concatBufs(chunks)
      expect(utils.hex(output)).toBe(expected)
      expect(iconv.decode(output, encoding)).toBe(decoded)
      expect(encoder.end()).toBe(undefined)
    })
  }

  const decodeCases = [
    ["big5", "81", "�"],
    ["big5", "81 40", "�@"],
    ["big5", "81 81", "�"],
    ["big5", "87 87 40", "�@"],
    ["big5", "81 7f", "�\u007f"],
    ["big5", "87 80", "�"],
    ["big5", "87 ff", "�"],
    ["big5", "88 62", "Ê\u0304"],
    ["big5", "88 a5", "ê\u030C"],
    ["big5", "fa 40", "𠕇"],
    ["gb18030", "95 30 83 35", "😱"],
    ["gb18030", "82 31 82 20", "�1� "],
    ["gb18030", "82 31", "�"],
    ["gb18030", "82 31 82", "�"],
    ["gb18030", "81 30 ff 41", "�0�A"],
    ["gb18030", "81 30 81 ff 41", "�0�A"],
    ["cp936", "81 ff 41", "�A"],
    ["cp950", "a1 ff 41", "�A"],
    ["gbk", "d6 20", "� "],
    ["gbk", "81 ff", "�"],
    ["gbk", "95 30 83 35", "😱"],
    ["gbk", "82 31", "�"],
    ["gbk", "82 31 82", "�"],
    ["gbk", "82 31 82 20", "�1� "],
    ["gbk", "81 30 ff 41", "�0�A"],
    ["gbk", "81 30 81 ff 41", "�0�A"],
    ["gb18030", "81 ff", "�"],
    ["gb18030", "fe ff", "�"],
    ["shiftjis", "82 20", "� "],
    ["shiftjis", "81 00 41", "�\u0000A"],
    ["shiftjis", "82 9b 41", "�A"],
    ["shiftjis", "81 ad 41", "�A"],
    ["shiftjis", "81 e9 41 42", "�AB"],
    ["shiftjis", "85 81 41", "�A"],
    ["shiftjis", "eb 40", "�@"],
    ["shiftjis", "f0 40 41", "\uE000A"],
    ["shiftjis", "f9 40 41", "\uE69CA"],
    ["shiftjis", "f9 41 41", "\uE69DA"],
    ["shiftjis", "f9 7e 41", "\uE6DAA"],
    ["shiftjis", "f9 80 41", "\uE6DBA"],
    ["shiftjis", "f9 fc 41", "\uE757A"],
    ["shiftjis", "fa 40 41", "\u2170A"],
    ["shiftjis", "f9", "�"],
    ["shiftjis", "f9 7f 41", "�\u007fA"],
    ["shiftjis", "f9 fd 41", "�A"],
    ["shiftjis", "f9 fe 41", "�A"],
    ["shiftjis", "f9 ff 41", "�A"],
    ["eucjp", "8f a2 af", "\u02D8"],
    ["eucjp", "8f a2", "�"],
    ["eucjp", "8f a1", "�"],
    ["eucjp", "8f a2 ff 41", "�A"],
    ["eucjp", "8f a2 22 41", "�\"A"],
    ["eucjp", "8f a2 a1 41", "�A"],
    ["eucjp", "8f a1 a1 41", "�A"],
    ["eucjp", "8f fe fe 41", "�A"],
    ["eucjp", "8f a2 8e a4 a2", "�あ"],
    ["eucjp", "a1 22 41", "�\"A"],
    ["eucjp", "a1 ff 41", "�A"],
    ["eucjp", "8e e0 41", "�A"],
    ["eucjp", "a9 a1 41", "�A"],
    ["cp949", "b0 a1", "가"],
    ["cp949", "81 7f 41", "�\u007fA"],
    ["cp949", "a5 ab 41", "�A"],
    ["cp949", "81 80 41", "�A"],
    ["cp949", "c9 a1 41", "�A"]
  ]

  const leadBytes: [string, [number, number][]][] = [
    ["shiftjis", [[0x81, 0x9F], [0xE0, 0xFC]]],
    ["eucjp", [[0x8E, 0x8F], [0xA1, 0xFE]]],
    ["cp949", [[0x81, 0xFE]]],
    ["gbk", [[0x81, 0xFE]]],
    ["gb18030", [[0x81, 0xFE]]]
  ]

  for (const [encoding, ranges] of leadBytes) {
    it(`buffers every ${encoding} lead byte and consumes a non-ASCII trail byte with it`, function () {
      for (const [from, to] of ranges) {
        for (let lead = from; lead <= to; lead++) {
          const decoder = iconv.getDecoder(encoding)
          expect(decoder.write(utils.bytes([lead])), `lead ${lead.toString(16)}`).toBe("")
          expect(decoder.end()).toBe("�")
          expect(iconv.decode(utils.bytes([lead, 0xFF, 0x41]), encoding), `lead ${lead.toString(16)}`).toBe("�A")
        }
      }
    })
  }

  it("buffers every Big5 lead byte until a trail byte or end-of-input", function () {
    for (let lead = 0x81; lead <= 0xFE; lead++) {
      const decoder = iconv.getDecoder("big5")
      expect(decoder.write(utils.bytes([lead])), `lead ${lead.toString(16)}`).toBe("")
      expect(decoder.write(utils.bytes([]))).toBe("")
      expect(decoder.end()).toBe("�")
      expect(decoder.end()).toBe("")
    }
  })

  it("buffers every EUC-JP JIS X 0212 row until its third byte", function () {
    for (let row = 0xA1; row <= 0xFE; row++) {
      const decoder = iconv.getDecoder("eucjp")
      expect(decoder.write(utils.bytes([0x8F, row])), `row ${row.toString(16)}`).toBe("")
      expect(decoder.write(utils.bytes([0xFF, 0x41]))).toBe("�A")
      expect(decoder.end()).toBe("")
    }
  })

  for (const [encoding, pending, valid, expected] of [
    ["gb18030", "82 31 82", "95 30 83 35", "😱"],
    ["gbk", "82 31 82", "95 30 83 35", "😱"],
    ["eucjp", "8f a2", "a4 a2", "あ"]
  ] as const) {
    it(`resets ${encoding} after replacing an incomplete sequence once`, function () {
      const decoder = iconv.getDecoder(encoding)
      expect(decoder.write(utils.bytes(pending))).toBe("")
      expect(decoder.end()).toBe("�")
      expect(decoder.end()).toBe("")
      expect(decoder.write(utils.bytes(valid))).toBe(expected)
      expect(decoder.end()).toBe("")
    })
  }

  for (const [encoding, hex, expected] of decodeCases) {
    it(`decodes ${hex} as ${encoding} while the caller reuses its input buffer`, function () {
      const decoder = iconv.getDecoder(encoding)
      const chunk = new Uint8Array(1)
      let actual = ""
      for (const byte of utils.bytes(hex)) {
        chunk[0] = byte
        actual += decoder.write(chunk)
        chunk[0] = 0xff
        expect(decoder.write(new Uint8Array(0))).toBe("")
      }
      expect(actual + decoder.end()).toBe(expected)
      expect(decoder.end()).toBe("")
    })

    it(`decodes ${hex} as ${encoding} at every chunk boundary`, function () {
      const input = utils.bytes(hex)
      for (let split = 0; split <= input.length; split++) {
        const decoder = iconv.getDecoder(encoding)
        const actual = decoder.write(input.subarray(0, split)) + decoder.write(new Uint8Array(0)) +
          decoder.write(input.subarray(split)) + decoder.end()
        expect(actual, `split at ${split}`).toBe(expected)
        expect(decoder.end()).toBe("")
      }
    })
  }
})

describe("DBCS exhaustive two-byte chunk boundaries", { timeout: 30000 }, function () {
  for (const encoding of ["shiftjis", "eucjp", "cp936", "gbk", "gb18030", "cp949", "cp950", "big5hkscs"]) {
    it(`decodes ${encoding} identically when split`, function () {
      const bytes = utils.bytes([0, 0])
      for (let b1 = 0x81; b1 <= 0xFE; b1++) {
        bytes[0] = b1
        for (let b2 = 0x00; b2 <= 0xFF; b2++) {
          bytes[1] = b2
          const whole = iconv.decode(bytes, encoding)
          const decoder = iconv.getDecoder(encoding)
          const split = decoder.write(bytes.subarray(0, 1)) + decoder.write(bytes.subarray(1)) + decoder.end()
          if (split !== whole) throw new Error(`${utils.hex(bytes)}: whole ${utils.strToHex(whole)}, split ${utils.strToHex(split)}`)
        }
      }
    })
  }
})
