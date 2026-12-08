import { expect } from "vitest"
import Iconv from "../lib/iconv.js"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

describe("Iconv backend", function () {
  it("throws a helpful error until a backend is set", function () {
    const instance = new Iconv()
    expect(() => instance.backend).toThrow("iconv-lite backend is not set. Please use iconv.setBackend().")
    expect(() => instance.encode("a", "utf8")).toThrow("iconv-lite backend is not set")
    instance.setBackend(iconv.backend)
    expect(instance.backend).toBe(iconv.backend)
    expect(utils.hex(instance.encode("a", "utf8"))).toBe("61")
  })

  it("accepts a backend in the constructor or by assignment", function () {
    expect(new Iconv(iconv.backend).backend).toBe(iconv.backend)
    const instance = new Iconv()
    instance.backend = iconv.backend
    expect(instance.backend).toBe(iconv.backend)
  })

  it("does not store the backend as an own property", function () {
    // Replacing an own property would put instances in V8's slow dictionary mode.
    const instance = new Iconv(iconv.backend)
    instance.setBackend(iconv.backend)
    expect(Object.hasOwn(instance, "backend")).toBe(false)
    expect(Object.hasOwn(iconv, "backend")).toBe(false)
  })
})
