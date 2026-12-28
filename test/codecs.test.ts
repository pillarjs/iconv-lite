import { expect } from "vitest"
import * as codecs from "iconv-lite/codecs"
import utils from "./helpers/utils.js"
import getEncodings from "../encodings/index.js"

const iconv = utils.requireIconv()

// WHATWG names of codecs whose registry key differs.
const keys: Record<string, string> = { big5: "big5hkscs", euckr: "cp949", ibm866: "cp866", koi8u: "koi8ru" }
const named = Object.entries(codecs) as [string, codecs.NamedCodec][]
const allBytes = Uint8Array.from({ length: 256 }, (_, i) => i)
const sample = "Hello, wörld ¥ € Ж ש 中文 日本 한국 ✓ 😀"

describe("iconv-lite/codecs", function () {
  it("exports one codec for every codec in the registry", function () {
    const registry = getEncodings()
    const expected = Object.keys(registry).filter(key => typeof registry[key] !== "string" && !key.startsWith("_"))
    expect(named.map(([name]) => keys[name] ?? name).sort()).toStrictEqual(expected.sort())
  })

  it("converts like the registered label on the same backend", function () {
    for (const [name, codec] of named) {
      const label = keys[name] ?? name
      const text = name === "hex" || name === "base64" ? "abcd" : sample
      const bytes = codec.encode(text)
      expect(bytes.constructor, name).toBe(utils.BytesType)
      expect(bytes, name).toStrictEqual(iconv.encode(text, label))
      expect(codec.decode(allBytes), name).toBe(iconv.decode(allBytes, label))
      expect(codec.decode(bytes, { stripBOM: false }), name).toBe(iconv.decode(bytes, label, { stripBOM: false }))
    }
  })

  it("creates streams", async function () {
    for (const [name, codec] of named) {
      const encoder = codec.getEncoder()
      const decoder = codec.getDecoder()
      // Also valid base64 and hex.
      expect(decoder.write(encoder.write("abcd")) + (decoder.end() ?? ""), name).toBe("abcd")
      expect(codec.encodeWebStream(), name).toBeInstanceOf(TransformStream)
      expect(codec.decodeWebStream(), name).toBeInstanceOf(TransformStream)
    }
    const stream = codecs.gbk.decodeWebStream()
    const writer = stream.writable.getWriter()
    const written = writer.write(codecs.gbk.encode("中文")).then(() => writer.close())
    expect(await stream.readable.getReader().read()).toStrictEqual({ done: false, value: "中文" })
    await written
  })

  it("passes options through", function () {
    expect(codecs.windows1252.encode("a中", { defaultCharByte: 0x2A })).toStrictEqual(utils.bytes("61 2a"))
    expect(codecs.windows1252.encode("a中", { invalidCharHandler: () => true })).toBeNull()
    expect(() => codecs.utf8.decode(Uint8Array.of(0xFF), { fatal: true })).toThrow(TypeError)
    expect(codecs.utf16le.encode("a", { addBOM: true })).toStrictEqual(utils.bytes("ff fe 61 00"))
    expect(codecs.utf16.decode(Uint8Array.of(0x00, 0x61), { defaultEncoding: "utf-16be" })).toBe("a")
  })

  it("resolves defaultEncoding among the codec's own byte orders", function () {
    expect(codecs.utf16.decode(Uint8Array.of(0x00, 0x61), { defaultEncoding: "unicodeFFFE" })).toBe("a")
    expect(codecs.utf32.decode(Uint8Array.of(0x00, 0x00, 0x00, 0x61), { defaultEncoding: "UCS-4BE" })).toBe("a")
    expect(() => codecs.utf16.decode(Uint8Array.of(0x61, 0x00), { defaultEncoding: "utf-8" })).toThrow("Encoding not recognized: 'utf-8'")
  })
})
