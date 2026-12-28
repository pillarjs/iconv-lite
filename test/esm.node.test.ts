import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { build } from "vite"
import iconv, { encode, decode, encodeStream, encodeWebStream, decodeWebStream } from "iconv-lite"
import utils from "./helpers/utils.js"

utils.requireIconv()

describe("ES module entry points", function () {
  it("exports the Node API as default and named functions", async function () {
    const node = await import("iconv-lite")
    assert.equal("enableStreamingAPI" in node, false)
    assert.equal("enableStreamingAPI" in iconv, false)
    assert.equal(encode, iconv.encode)
    assert.equal(decode, iconv.decode)
    assert.equal(node.addEncoding, iconv.addEncoding)
    assert.equal(node.getEncodings, iconv.getEncodings)
    assert.equal(encodeStream, iconv.encodeStream)
    assert.equal(encodeWebStream, iconv.encodeWebStream)
    assert.equal(decodeWebStream, iconv.decodeWebStream)
    assert.equal(encode("hello", "utf8").constructor, utils.BytesType)
    assert.equal(decode(encode("hello", "utf8"), "utf8"), "hello")
    assert.equal(typeof encodeStream("utf8").pipe, "function")
    assert(encodeWebStream("utf8") instanceof TransformStream)
    assert(decodeWebStream("utf8") instanceof TransformStream)
  })

  it("supports dynamic import from CommonJS", function () {
    execFileSync(process.execPath, ["--input-type=commonjs", "-e", `
      (async () => {
        const assert = require("node:assert/strict")
        const { default: iconv, encode } = await import("iconv-lite")
        const { default: web } = await import("iconv-lite/web")
        assert.equal(encode, iconv.encode)
        assert.notEqual(iconv, web)
        assert.equal(web.encode("hello", "utf8").constructor, Uint8Array)
        assert.equal("encodeStream" in web, false)
        if (!Buffer.isBuffer(iconv.encode("hello", "utf8"))) throw new Error("Default Node backend must return Buffer")
        if (iconv.decode(iconv.encode("中文", "gbk"), "gbk") !== "中文") throw new Error("Round trip failed")
      })().catch(error => { console.error(error); process.exitCode = 1 })
    `], { cwd: fileURLToPath(new URL("..", import.meta.url)), stdio: "pipe" })
  })

  it("selects the compiled Web entry point under browser conditions", function () {
    execFileSync(process.execPath, ["--conditions=browser", "--input-type=module", "-e", `
      import assert from "node:assert/strict"
      import iconv from "iconv-lite"
      import web from "iconv-lite/web"
      assert.equal(iconv, web)
      assert.equal(iconv.encode("hello", "utf8").constructor, Uint8Array)
      assert.equal("encodeStream" in iconv, false)
    `], { cwd: fileURLToPath(new URL("..", import.meta.url)), stdio: "pipe" })
  })

  it("keeps its backend when bundled for Node", async function () {
    const cwd = fileURLToPath(new URL("..", import.meta.url))
    const source = `
      import assert from "node:assert/strict"
      import iconv, { decode } from "iconv-lite"
      assert(Buffer.isBuffer(iconv.encode("中文", "gbk")))
      assert.equal(decode(iconv.encode("中文", "gbk"), "gbk"), "中文")
    `
    const result = await build({
      root: cwd,
      configFile: false,
      logLevel: "silent",
      ssr: { noExternal: true },
      build: { ssr: "app.js", write: false },
      plugins: [{
        name: "app",
        enforce: "pre",
        resolveId: id => id.endsWith("app.js") ? "\0app.js" : undefined,
        load: id => id === "\0app.js" ? source : undefined
      }]
    })
    assert("output" in result)
    execFileSync(process.execPath, ["--input-type=module"], { cwd, input: result.output[0].code, stdio: "pipe" })
    // The library must be inside the bundle, not imported by it.
    assert.doesNotMatch(result.output[0].code, /from\s*["']iconv-lite/)
  })

  it("keeps Node and Web entry points independent", async function () {
    const nodeCodec = iconv.getCodec("windows1251")
    const web = await import("iconv-lite/web")
    const { default: webIconv, encode: webEncode, encodeWebStream: webEncodeStream, decodeWebStream: webDecodeStream } = web

    assert.notEqual(iconv, webIconv)
    assert.equal(webEncode, webIconv.encode)
    assert.equal(web.addEncoding, webIconv.addEncoding)
    assert.equal(web.getEncodings, webIconv.getEncodings)
    assert.equal(encode("hello", "windows1251").constructor, utils.BytesType)
    assert.equal(webEncode("hello", "windows1251").constructor, Uint8Array)
    assert.equal(iconv.getCodec("windows1251"), nodeCodec)
    assert.equal(iconv.supportsStreams, true)
    for (const name of ["encodeStream", "decodeStream", "enableStreamingAPI", "supportsStreams"]) {
      assert.equal(name in web, false)
      assert.equal(name in webIconv, false)
    }
    assert.equal(webIconv.supportsWebStreams, true)
    assert.equal(webEncodeStream, webIconv.encodeWebStream)
    assert.equal(webDecodeStream, webIconv.decodeWebStream)
    assert(webEncodeStream("utf8") instanceof TransformStream)
    assert(webDecodeStream("utf8") instanceof TransformStream)
  })

  it("exports a codec for each encoding", function () {
    execFileSync(process.execPath, ["--input-type=module", "-e", `
      import assert from "node:assert/strict"
      import * as codecs from "iconv-lite/codecs"
      assert.equal("decode" in codecs, false)
      assert.equal(codecs.utf8.encode("hello").constructor, Uint8Array)
      assert.equal(codecs.gbk.decode(codecs.gbk.encode("中文")), "中文")
    `], { cwd: fileURLToPath(new URL("..", import.meta.url)), stdio: "pipe" })
  })

  it("exports package.json", async function () {
    const { default: packageJson } = await import("iconv-lite/package.json", { with: { type: "json" } })
    assert.equal(typeof packageJson, "object")
    assert.ok(packageJson.name === "iconv-lite")
  })

  it("blocks imports of internal package paths", function () {
    // Check Node's package exports directly, outside Vitest's module resolver.
    execFileSync(process.execPath, ["--input-type=module", "-e", `
      import assert from "node:assert/strict"
      for (const path of ["utils", "lib/index.js", "lib/iconv.js", "lib/utils.js", "backends/node.js", "backends/web.js", "encodings", "encodings/index.js", "encodings/internal.js", "encodings/tables/cp950.js"]) {
        await assert.rejects(import("iconv-lite/" + path), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" })
      }
    `], { cwd: fileURLToPath(new URL("..", import.meta.url)), stdio: "pipe" })
  })

  it("loads the web module graph without Node globals and initializes DBCS codecs on demand", function () {
    execFileSync(process.execPath, [
      "--experimental-vm-modules",
      "--experimental-import-meta-resolve", // For import.meta.resolve() before Node.js 20.6.
      fileURLToPath(new URL("./fixtures/esm-web.mjs", import.meta.url))
    ], { stdio: "pipe" })
  })
})
