import { expect } from "vitest"
import utils from "./helpers/utils.js"
import encodings from "./wpt/data/whatwg-labels.json" with { type: "json" }

const iconv = utils.requireIconv()
const { replacement, ...supported } = encodings

// https://encoding.spec.whatwg.org/#names-and-labels
describe("WHATWG labels", function () {
  for (const [name, labels] of Object.entries(supported)) {
    it(`${name} labels reach the same codec`, function () {
      const codec = iconv.getCodec(name)
      for (const label of labels) {
        // "utf-16" has its own codec, because it adds a BOM when encoding.
        if (label !== "utf-16") expect(iconv.getCodec(label), label).toBe(codec)
      }
    })
  }

  it("each encoding has its own codec, except ISO-8859-8-I", function () {
    const names = new Map<unknown, string>()
    for (const name of Object.keys(supported)) {
      const codec = iconv.getCodec(name)
      // ISO-8859-8-I differs from ISO-8859-8 only in text direction.
      expect(names.get(codec), name).toBe(name === "ISO-8859-8-I" ? "ISO-8859-8" : undefined)
      names.set(codec, name)
    }
  })

  it("utf-16 decodes as UTF-16LE", function () {
    expect(iconv.decode(utils.bytes("61 00 ac 20"), "utf-16")).toBe("a€")
  })

  it("rejects the replacement labels, as TextDecoder does", function () {
    for (const label of replacement) {
      expect(iconv.encodingExists(label), label).toBe(false)
      expect(() => iconv.getCodec(label), label).toThrow(RangeError)
    }
  })
})
