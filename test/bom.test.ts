import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

const sampleStr = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<俄语>данные</俄语>"
const strBOM = "\ufeff"
const utf8BOM = utils.bytes([0xEF, 0xBB, 0xBF])
const utf16beBOM = utils.bytes([0xFE, 0xFF])
const utf16leBOM = utils.bytes([0xFF, 0xFE])

describe("BOM Handling", function () {
  it("strips UTF-8 BOM", function () {
    const body = utils.concatBufs([utf8BOM, utils.bytes(new TextEncoder().encode(sampleStr))])
    expect(iconv.decode(body, "utf8")).toBe(sampleStr)
  })

  it("strips UTF-16 BOM", function () {
    let body = utils.concatBufs([utf16leBOM, iconv.encode(sampleStr, "utf16le")])
    expect(iconv.decode(body, "utf16")).toBe(sampleStr)
    expect(iconv.decode(body, "utf16le")).toBe(sampleStr)

    body = utils.concatBufs([utf16beBOM, iconv.encode(sampleStr, "utf16be")])
    expect(iconv.decode(body, "utf16be")).toBe(sampleStr)
  })

  it("doesn't strip BOMs when stripBOM=false", function () {
    let body = utils.concatBufs([utf8BOM, utils.bytes(new TextEncoder().encode(sampleStr))])
    expect(iconv.decode(body, "utf8", { stripBOM: false })).toBe(strBOM + sampleStr)

    body = utils.concatBufs([utf16leBOM, iconv.encode(sampleStr, "utf16le")])
    expect(iconv.decode(body, "utf16", { stripBOM: false })).toBe(strBOM + sampleStr)
    expect(iconv.decode(body, "utf16le", { stripBOM: false })).toBe(strBOM + sampleStr)

    body = utils.concatBufs([utf16beBOM, iconv.encode(sampleStr, "utf16be")])
    expect(iconv.decode(body, "utf16be", { stripBOM: false })).toBe(strBOM + sampleStr)
  })

  it("adds/strips UTF-7 BOM", function () {
    const bodyWithBOM = iconv.encode(sampleStr, "utf7", { addBOM: true })
    const body = iconv.encode(sampleStr, "utf7")
    expect(body).not.toStrictEqual(bodyWithBOM)
    expect(iconv.decode(body, "utf7")).toBe(sampleStr)
  })

  it("strips the BOM of short UTF-7 text without a closing \"-\"", function () {
    for (const [encoding, text] of [["utf7", "+/v8AYQ"], ["utf7imap", "&,v8AYQ"]]) {
      const input = utils.bytes(new TextEncoder().encode(text))
      for (const fatal of [false, true]) {
        let calls = 0
        expect(iconv.decode(input, encoding, { fatal })).toBe("a")
        expect(iconv.decode(input, encoding, { fatal, stripBOM: () => { calls++ } })).toBe("a")
        expect(calls).toBe(1)
        expect(iconv.decode(input, encoding, { fatal, stripBOM: false })).toBe(strBOM + "a")
      }
    }
  })

  it("strips only the first BOM of UTF-7 text that ends in an open run", function () {
    const decoder = iconv.getDecoder("utf7")
    const write = (text: string) => decoder.write(utils.bytes(new TextEncoder().encode(text)))
    expect(write("b+/v8")).toBe("b")
    expect(decoder.end()).toBe(strBOM)
    expect(write("+/v8")).toBe("")
    expect(decoder.end()).toBe("")
  })

  it("keeps a U+FEFF replacement text at the end of the input", function () {
    expect(iconv.decode(utils.bytes([0xE3, 0x81]), "cesu8", { defaultCharUnicode: strBOM })).toBe(strBOM)
  })

  it("adds UTF-8 BOM when addBOM=true", function () {
    const body = utils.concatBufs([utf8BOM, utils.bytes(new TextEncoder().encode(sampleStr))])
    expect(iconv.encode(sampleStr, "utf8", { addBOM: true })).toStrictEqual(body)
  })

  it("adds UTF-16 BOMs when addBOM=true", function () {
    let body = utils.concatBufs([utf16leBOM, iconv.encode(sampleStr, "utf16le")])
    expect(iconv.encode(sampleStr, "utf16le", { addBOM: true })).toStrictEqual(body)

    body = utils.concatBufs([utf16beBOM, iconv.encode(sampleStr, "utf16be")])
    expect(iconv.encode(sampleStr, "utf16be", { addBOM: true })).toStrictEqual(body)
  })

  it("'UTF-16' encoding adds BOM by default, but can be overridden with addBOM=false", function () {
    let body = utils.concatBufs([utf16leBOM, iconv.encode(sampleStr, "utf16le")])
    expect(iconv.encode(sampleStr, "utf16")).toStrictEqual(body)

    body = iconv.encode(sampleStr, "utf16le")
    expect(iconv.encode(sampleStr, "utf16", { addBOM: false })).toStrictEqual(body)
  })

  it("when stripping BOM, calls callback 'stripBOM' if provided", function () {
    let bomStripped = false
    const stripBOM = function () { bomStripped = true }

    let body = utils.concatBufs([utf8BOM, utils.bytes(new TextEncoder().encode(sampleStr))])
    expect(iconv.decode(body, "utf8", { stripBOM })).toBe(sampleStr)
    expect(bomStripped).toBeTruthy()

    bomStripped = false

    body = utils.bytes(new TextEncoder().encode(sampleStr))
    expect(iconv.decode(body, "utf8", { stripBOM })).toBe(sampleStr)
    expect(!bomStripped).toBeTruthy()
  })

  // https://encoding.spec.whatwg.org/#dom-textdecoder-decode
  it.each(["utf8", "cesu8", "utf7", "utf16le", "utf16be", "utf16", "utf32le", "utf32be", "utf32"])("strips the BOM of each %s text when a decoder is reused after end()", function (encoding) {
    const body = iconv.encode(sampleStr, encoding, { addBOM: true })
    for (let split = 0; split <= body.length; split++) {
      let boms = 0
      const decoder = iconv.getDecoder(encoding, { stripBOM: () => { boms++ } })
      for (let i = 0; i < 3; i++) {
        const text = decoder.write(body.subarray(0, split)) + decoder.write(body.subarray(split)) + (decoder.end() ?? "")
        expect(text, `split at ${split}`).toBe(sampleStr)
      }
      expect(boms).toBe(3)
    }
  })

  it("keeps a U+FEFF inside a text, and strips one after a text without a BOM", function () {
    const decoder = iconv.getDecoder("utf8")
    expect(decoder.write(utils.bytes("41 ef bb bf 42"))).toBe("A\uFEFFB")
    decoder.end()
    expect(decoder.write(utils.bytes("ef bb bf 41"))).toBe("A")
  })

  it("detects the byte order of each UTF-32 text when a decoder is reused after end()", function () {
    const decoder = iconv.getDecoder("utf32")
    for (const text of ["short", "longer than the 32 bytes that detection needs"]) {
      for (const encoding of ["utf32le", "utf32be"]) {
        expect(decoder.write(iconv.encode(text, encoding, { addBOM: true })) + (decoder.end() ?? "")).toBe(text)
      }
    }
  })
})
