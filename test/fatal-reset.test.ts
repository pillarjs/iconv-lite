import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

// https://encoding.spec.whatwg.org/#dom-textdecoder-decode
describe("Decoders start over after a fatal error", function () {
  // [encoding, invalid input followed by bytes that must be discarded, "A" in that encoding]
  const cases = [
    ["utf-8", "ff e2 82", "41"],
    ["utf-8", "e2 82 41", "41"],
    ["cesu8", "80 e2 82", "41"],
    ["utf-16le", "00 dc 42 00 43", "41 00"],
    ["utf-16be", "dc 00 00 42 00", "00 41"],
    ["utf-16", "00 dc 42 00 43", "41 00"],
    ["utf-32le", "00 d8 00 00 42 00", "41 00 00 00"],
    ["utf-32be", "00 00 d8 00 00 00", "00 00 00 41"],
    ["utf-7", "2b 41 47 21 42", "41"],
    ["utf-7-imap", "26 41 47 21 42", "41"],
    ["windows-1253", "aa 42", "41"],
    ["gbk", "ff 42 81", "41"],
    ["gb18030", "81 30 ff 42", "41"],
    ["big5", "81 40 a1", "41"],
    ["shift_jis", "81 7f 81", "41"],
    ["euc-kr", "c7 41 b0", "41"],
    ["euc-jp", "8f a2 20 a4", "41"],
    ["iso-2022-jp", "1b 24 42 ff 34", "41"],
    ["iso-2022-jp", "1b 28 4a ff 42", "41"]
  ]

  it.each(cases)("%s after %s, at every chunk boundary", function (encoding, invalid, letter) {
    const input = utils.bytes(invalid)
    for (let split = 0; split < input.length; split++) {
      const decoder = iconv.getDecoder(encoding, { fatal: true })
      // The error may come in either write; what follows it in the same write is discarded.
      let failed = false
      for (const chunk of [input.subarray(0, split), input.subarray(split)]) {
        if (failed) break
        try { decoder.write(chunk) } catch (e) {
          expect(e).toBeInstanceOf(TypeError)
          failed = true
        }
      }
      expect(failed, `split at ${split}`).toBe(true)
      expect(decoder.write(utils.bytes(letter)) + (decoder.end() ?? ""), `split at ${split}`).toBe("A")
    }
  })

  it.each([
    ["utf-8", "e2 82", "41"],
    ["utf-16le", "41", "41 00"],
    ["utf-32le", "41 00", "41 00 00 00"],
    ["gbk", "81", "41"],
    ["euc-jp", "8f a2", "41"],
    ["iso-2022-jp", "1b 24 42 34", "41"]
  ])("%s after end() rejects the truncated input %s", function (encoding, truncated, letter) {
    const decoder = iconv.getDecoder(encoding, { fatal: true })
    decoder.write(utils.bytes(truncated))
    expect(() => decoder.end()).toThrow(TypeError)
    expect(decoder.write(utils.bytes(letter)) + (decoder.end() ?? "")).toBe("A")
  })

  it.each([
    ["utf-8", "ef bb bf", "ff", "41"],
    ["utf-16le", "ff fe", "00 dc", "41 00"],
    ["utf-16be", "fe ff", "dc 00", "00 41"],
    ["utf-32le", "ff fe 00 00", "00 d8 00 00", "41 00 00 00"]
  ])("%s strips a BOM again", function (encoding, bom, invalid, letter) {
    let boms = 0
    const decoder = iconv.getDecoder(encoding, { fatal: true, stripBOM: () => { boms++ } })
    expect(decoder.write(utils.bytes(bom + letter))).toBe("A")
    expect(() => decoder.write(utils.bytes(invalid))).toThrow(TypeError)
    expect(decoder.write(utils.bytes(bom + letter))).toBe("A")
    expect(boms).toBe(2)
  })

  it("detects the byte order of UTF-32 again", function () {
    const decoder = iconv.getDecoder("utf-32", { fatal: true })
    expect(decoder.write(iconv.encode("A".repeat(8), "utf-32le"))).toBe("A".repeat(8))
    expect(() => decoder.write(utils.bytes("00 d8 00 00"))).toThrow(TypeError)
    expect(decoder.write(iconv.encode("B".repeat(8), "utf-32be"))).toBe("B".repeat(8))
  })

  it("keeps the options given at creation", function () {
    const options = { fatal: true, stripBOM: false }
    const decoder = iconv.getDecoder("utf-8", options)
    options.fatal = false
    options.stripBOM = true
    for (let i = 0; i < 2; i++) expect(() => decoder.write(utils.bytes("ff"))).toThrow(TypeError)
    expect(decoder.write(utils.bytes("ef bb bf 41"))).toBe("\uFEFFA")
  })

  it("covers the decoders of external codecs", function () {
    const instance = utils.requireIconv()
    instance.addEncoding({
      counter: class {
        encoder = class { write () { return new Uint8Array(0) } end () { return undefined } }
        decoder = class {
          count = 0
          write (bytes: Uint8Array) {
            this.count += bytes.length
            if (bytes[0] === 0xFF) throw new TypeError("Invalid byte")
            return String(this.count)
          }

          end () { return undefined }
        }
      }
    } as never)
    const decoder = instance.getDecoder("counter", { fatal: true })
    expect(decoder.write(utils.bytes("01 02"))).toBe("2")
    expect(() => decoder.write(utils.bytes("ff"))).toThrow(TypeError)
    expect(decoder.write(utils.bytes("01"))).toBe("1")
  })
})
