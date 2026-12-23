import { expect } from "vitest"
import Iconv from "./helpers/full-iconv.js"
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

describe("Backend copies for external codecs", function () {
  // A line-based codec that keeps an unfinished line across writes, as external codecs may.
  class LineCodec {
    createEncoder (_options: unknown, instance: Iconv) { return instance.getEncoder("latin1") }
    createDecoder (_options: unknown, instance: Iconv) {
      let pending: Uint8Array | undefined
      return {
        write (bytes: Uint8Array) {
          const input = pending ? instance.backend.concatByteResults([pending, bytes]) : bytes
          const end = input.lastIndexOf(0x0A) + 1
          pending = end < input.length ? instance.backend.copyBytes(input.subarray(end)) : undefined
          return instance.decode(input.subarray(0, end), "latin1")
        },
        end () { return pending ? instance.decode(pending, "latin1") : undefined }
      }
    }
  }

  it("keeps retained input independent of the caller's reused buffer", function () {
    const instance = new Iconv(iconv.backend)
    instance.addEncoding({ "x-lines": LineCodec })
    const decoder = instance.getDecoder("x-lines")
    const buffer = utils.bytes("6f6e 650a 7477")
    expect(decoder.write(buffer)).toBe("one\n")
    buffer.set([0x58, 0x58, 0x58, 0x58, 0x58, 0x58])
    expect(decoder.write(utils.bytes("6f0a"))).toBe("two\n")
    expect(decoder.end()).toBeUndefined()
  })
})
