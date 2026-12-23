import { expect } from "vitest"
import Iconv from "./helpers/full-iconv.js"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("Codec label cache", function () {
  it("returns the same codec for repeated and differently spelled labels", function () {
    const instance = new Iconv(iconv.backend)
    const codec = instance.getCodec("windows-1251")
    expect(instance.getCodec("windows-1251")).toBe(codec)
    expect(instance.getCodec(" Windows-1251 ")).toBe(codec)
    expect(instance.getCodec("windows1251")).toBe(codec)
  })

  it("resolves labels again after addEncoding replaces an alias", function () {
    const instance = new Iconv(iconv.backend)
    instance.addEncoding({ "X-Cyrillic": "windows1251" })
    expect(utils.hex(instance.encode("Ж", "X-Cyrillic"))).toBe("c6")
    instance.addEncoding({ "X-Cyrillic": "koi8r" }, { replace: true })
    expect(utils.hex(instance.encode("Ж", "X-Cyrillic"))).toBe("f6")
  })

  it("creates codecs for the new backend after setBackend", function () {
    const instance = new Iconv(iconv.backend)
    const codec = instance.getCodec("Windows-1251")
    instance.setBackend(iconv.backend)
    expect(instance.getCodec("Windows-1251")).not.toBe(codec)
  })

  it("keeps resolving labels past the cache limit", function () {
    const instance = new Iconv(iconv.backend)
    const codec = instance.getCodec("windows-1251")
    for (let i = 0; i < 1000; i++) expect(instance.getCodec(" ".repeat(i) + "windows-1251")).toBe(codec)
  })
})
