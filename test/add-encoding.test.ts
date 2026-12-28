import type { Backend, WebIconv, EncodeOptions, DecodeOptions, ConstructorCodec, CodecOptions, EncodingDefinitions } from "iconv-lite"
import { expect } from "vitest"
import Iconv from "./helpers/full-iconv.js"
import utils from "./helpers/utils.js"
import * as utf7 from "../encodings/utf7.js"
import dbcsData from "../encodings/dbcs-data.js"

const defaultIconv = utils.requireIconv()

class DelegatingCodec {
  #encoding

  constructor (options: CodecOptions) { this.#encoding = options.encoding as string || "utf8" }
  createEncoder (options: EncodeOptions | undefined, iconv: WebIconv) { return iconv.getEncoder(this.#encoding, options) }
  createDecoder (options: DecodeOptions | undefined, iconv: WebIconv) { return iconv.getDecoder(this.#encoding, options) }
}

async function collect<T> (stream: ReadableStream<T>) {
  const chunks: T[] = []
  await stream.pipeTo(new WritableStream({ write (chunk) { chunks.push(chunk) } }))
  return chunks
}

describe("External encodings", function () {
  let iconv: Iconv<Uint8Array<ArrayBufferLike>>
  beforeEach(function () { iconv = new Iconv(defaultIconv.backend) })

  it("registers codecs and normalizes aliases on an unused instance", function () {
    const { addEncoding } = iconv
    addEncoding({ "X-Alias": "X-Codec", "X-Codec": DelegatingCodec })
    expect(iconv.encodingExists(" x-alias ")).toBeTruthy()
    expect(iconv.decode(iconv.encode("A🙂", "X-Codec"), "x-alias")).toBe("A🙂")
  })

  it("keeps registration local to the instance and preserves UTF-7", function () {
    iconv.addEncoding({ custom: DelegatingCodec })
    expect(new Iconv(iconv.backend).encodingExists("custom")).toBe(false)
    for (const name of ["utf7", "unicode11utf7", "utf7imap"]) {
      expect(iconv.decode(iconv.encode("£中", name), name)).toBe("£中")
    }
    iconv.addEncoding(utf7)
    expect(iconv.decode(iconv.encode("£中", "utf7"), "utf7")).toBe("£中")
  })

  it("repeats equivalent registrations without discarding cached codecs", function () {
    const definitions = Object.freeze({ custom: DelegatingCodec, alias: "custom", variant: Object.freeze({ type: "custom", encoding: "utf16be" }) })
    iconv.addEncoding(definitions as Parameters<Iconv["addEncoding"]>[0])
    const codec = iconv.getCodec("variant")
    const cache = iconv._codecDataCache
    iconv.addEncoding(definitions as Parameters<Iconv["addEncoding"]>[0])
    iconv.addEncoding({ variant: { type: "CUSTOM", encoding: "utf16be" } }, { replace: true })
    expect(iconv._codecDataCache).toBe(cache)
    expect(iconv.getCodec("variant")).toBe(codec)
  })

  it("rejects conflicts atomically, including normalized built-in labels", function () {
    const codec = iconv.getCodec("utf8")
    const registry = iconv.encodings
    expect(() => iconv.addEncoding({ fresh: DelegatingCodec, "UTF-8": "utf16be" })).toThrowError(/already registered/)
    expect(iconv.encodings).toBe(registry)
    expect(iconv.getCodec("utf8")).toBe(codec)
    expect(iconv.encodingExists("fresh")).toBe(false)
    expect(() => iconv.addEncoding({ "X-New": "utf8", xnew: "utf16be" })).toThrowError(/Duplicate/)
  })

  it("replaces codecs and aliases and invalidates their dependent caches", function () {
    iconv.addEncoding({ custom: DelegatingCodec, alias: "custom", variant: { type: "custom" } })
    const encoder = iconv.getEncoder("custom")
    iconv.getCodec("alias")
    iconv.getCodec("variant")
    iconv.addEncoding({ custom: "utf16be" }, { replace: true })
    for (const name of ["custom", "alias", "variant"]) {
      expect(Array.from(iconv.encode("A", name))).toStrictEqual([0, 65])
    }
    expect(Array.from(encoder.write("A"))).toStrictEqual([65])
    iconv.addEncoding({ alias: "utf8" }, { replace: true })
    expect(Array.from(iconv.encode("A", "alias"))).toStrictEqual([65])
  })

  it("keeps variant options when the base codec is already cached", function () {
    iconv.addEncoding({ custom: DelegatingCodec, variant: { type: "custom", encoding: "utf16be" }, override: { type: "variant", encoding: "utf8" } })
    const base = iconv.getCodec("custom")
    expect(Array.from(iconv.encode("A", "variant"))).toStrictEqual([0, 65])
    expect(iconv.getCodec("custom")).toBe(base)
    expect(iconv.getCodec("variant")).not.toBe(base)
    expect(Array.from(iconv.encode("A", "override"))).toStrictEqual([65])
  })

  it("does not expose a cached internal codec key as an encoding label", function () {
    iconv.addEncoding({ _sbcs: DelegatingCodec, custom: "_sbcs" }, { replace: true })
    expect(Array.from(iconv.encode("A", "custom"))).toStrictEqual([65])
    expect(iconv.encodingExists("_sbcs")).toBe(false)
    expect(() => iconv.getCodec("_sbcs")).toThrowError(/not recognized/)
  })

  it("copies definition objects and ignores inherited registry entries", function () {
    const variant = { type: "custom", encoding: "utf16be" }
    const definitions = Object.assign(Object.create({ inherited: "utf8" }), { custom: DelegatingCodec, variant })
    iconv.addEncoding(definitions as Parameters<Iconv["addEncoding"]>[0])
    variant.type = "missing"
    definitions.custom = null
    expect(iconv.encodingExists("inherited")).toBe(false)
    expect(Array.from(iconv.encode("A", "variant"))).toStrictEqual([0, 65])
    iconv.addEncoding({ constructor: "utf8", ["__proto__"]: "utf8" })
    expect(Array.from(iconv.encode("A", "__proto__"))).toStrictEqual([65])
    expect(Object.getPrototypeOf(iconv.encodings)).toBe(null)
  })

  it("rejects malformed definitions without invoking constructors", function () {
    for (const definitions of [null, [], "package-name", { custom: null }, { custom: 1 }, { custom: {} }, { custom: [] }, { custom: () => ({}) }, { "---": "utf8" }]) {
      expect(() => iconv.addEncoding(definitions as never)).toThrowError(TypeError)
      expect(iconv.encodings).toBe(null)
    }
    for (const options of [null, [], true, { replace: "true" }]) {
      expect(() => iconv.addEncoding({ custom: DelegatingCodec }, options as never)).toThrowError(TypeError)
    }
    iconv.addEncoding({ custom: class { constructor () { throw new Error("lazy") } } } as never)
    expect(() => iconv.getCodec("custom")).toThrowError(/lazy/)
    iconv.addEncoding({ incomplete: class {} } as never)
    expect(() => iconv.getCodec("incomplete")).toThrowError(/must provide encoder and decoder/)
    expect(iconv.encodingExists("incomplete")).toBe(false)
  })

  it("rejects missing targets and cycles, including replacements of existing aliases", function () {
    for (const definitions of [{ a: "missing" }, { a: "a" }, { a: "b", b: { type: "a" } }]) {
      expect(() => iconv.addEncoding(definitions as Parameters<Iconv["addEncoding"]>[0])).toThrowError(/target not found|alias cycle/)
      expect(iconv.encodings).toBe(null)
    }
    iconv.addEncoding({ a: "utf8", b: "a" })
    expect(() => iconv.addEncoding({ a: "b" }, { replace: true })).toThrowError(/alias cycle/)
    expect(Array.from(iconv.encode("A", "a"))).toStrictEqual([65])
  })

  it("detects cycles introduced through the legacy mutable registry", function () {
    iconv.addEncoding({ a: "utf8" })
    iconv.encodings!.a = "a"
    expect(() => iconv.getCodec("a")).toThrowError(/alias cycle/)
    expect(iconv.encodingExists("a")).toBe(false)
  })

  it("supports constructor-based codecs with the current backend", function () {
    class Encoder {
      #backend: Backend
      constructor (options: EncodeOptions | undefined, codec: ConstructorCodec, backend: Backend) { this.#backend = backend }
      write (text: string) { return this.#backend.encodeString(text, "utf8") }
      end (): undefined {}
    }
    class Decoder {
      #decoder = new TextDecoder()
      write (bytes: Uint8Array) { return this.#decoder.decode(bytes, { stream: true }) }
      end () { return this.#decoder.decode() }
    }
    class Codec {
      encoder = Encoder
      decoder = Decoder
      bomAware = true
    }
    iconv.addEncoding({ custom: Codec })
    const encoded = iconv.encode("A🙂", "custom", { addBOM: true })
    expect(encoded.constructor).toBe(iconv.encode("", "utf8").constructor)
    expect(iconv.decode(encoded, "custom")).toBe("A🙂")
  })

  it("handles external codec state across every Web Stream chunk boundary", async function () {
    iconv.addEncoding({ custom: DelegatingCodec })
    const text = "A🙂£"
    const bytes = iconv.encode(text, "custom")
    for (let split = 0; split <= text.length; split++) {
      const transform = iconv.encodeWebStream("custom")
      const output = collect(transform.readable)
      const writer = transform.writable.getWriter()
      await writer.write(text.slice(0, split))
      await writer.write(text.slice(split))
      await writer.close()
      expect(iconv.backend.concatByteResults(await output)).toStrictEqual(bytes)
    }
    for (let split = 0; split <= bytes.length; split++) {
      const transform = iconv.decodeWebStream("custom")
      const output = collect(transform.readable)
      const writer = transform.writable.getWriter()
      await writer.write(bytes.subarray(0, split))
      await writer.write(bytes.subarray(split))
      await writer.close()
      expect((await output).join("")).toBe(text)
    }
  })
})

describe("Extending a double-byte encoding with extraChars", function () {
  const extraChars = [["fa40", "\uE000", 62], ["faa1", "\uE03F", 93]]

  it("adds private-use characters to CP950 and keeps the rest of it", function () {
    const instance = new Iconv(defaultIconv.backend)
    const text = "中文 十═ \uE000\uE03E\uE03F\uE09C"
    const builtin = "a4a4a4e520a451f9f920"
    instance.addEncoding({ big5pua: { type: "cp950", extraChars } })
    expect(utils.hex(instance.encode(text, "big5pua")).replaceAll(" ", "")).toBe(builtin + "fa40fa7efaa1fafe")
    expect(instance.decode(instance.encode(text, "big5pua"), "big5pua")).toBe(text)
    // CP950 itself doesn't change.
    expect(utils.hex(instance.encode(text, "cp950")).replaceAll(" ", "")).toBe(builtin + "3f3f3f3f")
    expect(instance.decode(utils.bytes("fa 40"), "cp950")).toBe("\uFFFD@")
  })

  it("encodes characters added where Big5 only decodes", function () {
    const instance = new Iconv(defaultIconv.backend)
    instance.addEncoding({ big5pua: { type: "big5", extraChars: [["8140", "\uEEB8", 62]] } })
    expect(utils.hex(instance.encode("\uEEB8\uEEF6", "big5pua"))).toBe("81 40 81 7e")
    // Other codes with a lead byte below A1 still only decode, as in Big5.
    expect(instance.decode(utils.bytes("88 59"), "big5pua")).toBe("À")
    expect(utils.hex(instance.encode("À", "big5pua"))).toBe("3f")
  })

  it("streams the added characters one byte at a time", function () {
    const instance = new Iconv(defaultIconv.backend)
    instance.addEncoding({ big5pua: { type: "cp950", extraChars } })
    const decoder = instance.getDecoder("big5pua", { fatal: true })
    let text = ""
    for (const byte of [0x41, 0xFA, 0x40, 0xA4, 0xA4]) text += decoder.write(utils.bytes([byte]))
    expect(text + (decoder.end() ?? "")).toBe("A\uE000中")
  })

  it("replaces a built-in mapping, and extends an alias or another extension", function () {
    const instance = new Iconv(defaultIconv.backend)
    instance.addEncoding({
      "sjis-custom": { type: "sjis", extraChars: [["82a0", "Ω"]] },
      "sjis-custom-2": { type: "sjis-custom", extraChars: [["82a2", "Ж"]] }
    })
    const bytes = utils.bytes("82 a0 82 a2")
    expect(instance.decode(bytes, "sjis")).toBe("あい")
    expect(instance.decode(bytes, "sjis-custom")).toBe("Ωい")
    // The options of the outer definition replace the inner ones, as in any layered definition.
    expect(instance.decode(bytes, "sjis-custom-2")).toBe("あЖ")
  })
})

describe("Malformed custom tables", function () {
  const ascii = ["0", "\u0000", 127]
  const gb18030 = dbcsData.gb18030 as { table: () => unknown[] }

  for (const [name, definition, message] of [
    ["a single-byte table of the wrong length", { type: "_sbcs", chars: "abc" }, "has incorrect 'chars' (must be of len 128 or 256)"],
    ["a double-byte encoding without a table", { type: "_dbcs" }, "has no data"],
    ["a byte that is both a character and a lead byte", { type: "_dbcs", table: () => [ascii, ["80", "€"], ["8040", "中"]] }, "Overwrite byte"],
    ["a lone surrogate in a row", { type: "_dbcs", table: () => [ascii, ["8140", "\uD840x"]] }, "Incorrect surrogate pair"],
    ["a hole in a generated row", { type: "_dbcs", table: () => [ascii, ["8140", "中", null]] }, "Incorrect type 'object'"],
    ["a row that runs past its lead byte", { type: "_dbcs", table: () => [ascii, ["81f0", "中".repeat(17)]] }, "too long"],
    ["an extra pair that starts with an assigned byte", { type: "cp950", extraChars: [["4140", "中"]] }, "Overwrite byte"],
    ["a GB18030 variant with a two-byte code where four-byte codes start", { ...gb18030, table: () => [...gb18030.table(), ["8130", "中"]] }, "gb18030 decode tables conflict at byte 2"],
    ["a GB18030 variant with a three-byte code where four-byte codes start", { ...gb18030, table: () => [...gb18030.table(), ["813081", "中"]] }, "gb18030 decode tables conflict at byte 3"]
  ] as const) {
    it(`reports ${name} on first use`, function () {
      const instance = new Iconv(defaultIconv.backend)
      instance.addEncoding({ "x-broken": definition } as unknown as EncodingDefinitions<Uint8Array>)
      expect(() => instance.encode("a", "x-broken")).toThrow(message)
    })
  }
})
