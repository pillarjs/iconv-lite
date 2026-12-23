import assert from "node:assert/strict"
import * as codecs from "iconv-lite/codecs"
import web from "iconv-lite/web"
import getEncodings from "iconv-lite/encodings/index.js"

// WHATWG names of codecs whose registry key differs.
const keys: Record<string, string> = { big5: "big5hkscs", euckr: "cp949", ibm866: "cp866", koi8u: "koi8ru" }
const named = Object.entries(codecs) as [string, codecs.NamedCodec][]
const allBytes = Uint8Array.from({ length: 256 }, (_, i) => i)
const sample = "Hello, wörld ¥ € Ж ש 中文 日本 한국 ✓ 😀"

describe("iconv-lite/codecs", function () {
  it("exports one codec for every codec in the registry", function () {
    const registry = getEncodings()
    const expected = Object.keys(registry).filter(key => typeof registry[key] !== "string" && !key.startsWith("_"))
    assert.deepEqual(named.map(([name]) => keys[name] ?? name).sort(), expected.sort())
  })

  it("converts like the registered label on the Web backend", function () {
    for (const [name, codec] of named) {
      const label = keys[name] ?? name
      const bytes = codec.encode(sample)
      assert.equal(bytes.constructor, Uint8Array, name)
      assert.deepEqual(bytes, web.encode(sample, label), name)
      assert.equal(codec.decode(allBytes), web.decode(allBytes, label), name)
      assert.equal(codec.decode(bytes, { stripBOM: false }), web.decode(bytes, label, { stripBOM: false }), name)
    }
  })

  it("creates streams", async function () {
    for (const [name, codec] of named) {
      const encoder = codec.getEncoder()
      const decoder = codec.getDecoder()
      // Also valid base64 and hex.
      assert.equal(decoder.write(encoder.write("abcd")) + (decoder.end() ?? ""), "abcd", name)
      assert(codec.encodeWebStream() instanceof TransformStream, name)
      assert(codec.decodeWebStream() instanceof TransformStream, name)
    }
    const stream = codecs.gbk.decodeWebStream()
    const writer = stream.writable.getWriter()
    const written = writer.write(codecs.gbk.encode("中文")).then(() => writer.close())
    assert.deepEqual(await stream.readable.getReader().read(), { done: false, value: "中文" })
    await written
  })

  it("passes options through", function () {
    assert.deepEqual(codecs.windows1252.encode("a中", { defaultCharByte: 0x2A }), Uint8Array.of(0x61, 0x2A))
    assert.equal(codecs.windows1252.encode("a中", { invalidCharHandler: () => true }), null)
    assert.throws(() => codecs.utf8.decode(Uint8Array.of(0xFF), { fatal: true }), TypeError)
    assert.deepEqual(codecs.utf16le.encode("a", { addBOM: true }), Uint8Array.of(0xFF, 0xFE, 0x61, 0x00))
    assert.equal(codecs.utf16.decode(Uint8Array.of(0x00, 0x61), { defaultEncoding: "utf-16be" }), "a")
  })
})
