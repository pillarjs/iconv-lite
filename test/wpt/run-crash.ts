import { pathToFileURL } from "node:url"
// Runs WPT crash tests: a page passes when its scripts finish without an uncaught error.
// Each page runs in a worker thread with iconv-lite's streams and the few browser APIs
// the tests use. window.open() returns the same realm: Node has no second realm with streams.

import fs from "node:fs"
import path from "node:path"
import vm from "node:vm"
import { resolveObjectURL } from "node:buffer"
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"

const upstream = path.join(import.meta.dirname, "upstream")

const CRASH_TESTS = [
  "encoding/streams/crashtests/from-cross-realm.html",
  "encoding/streams/stringification-crash.html"
]
const TIMEOUT = 10_000

interface CrashResult { file: string, pass: number, fail: number, failures: string[] }

function runCrashTest (file: string): Promise<CrashResult> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { mode: "page", file } })
    const finish = (error?: string) => {
      clearTimeout(timer)
      worker.terminate()
      resolve({ file, pass: error ? 0 : 1, fail: error ? 1 : 0, failures: error ? [error] : [] })
    }
    const timer = setTimeout(() => finish("timed out"), TIMEOUT)
    worker.once("message", () => finish())
    worker.once("error", (e) => finish(`uncaught ${e}`))
  })
}

async function runCrashTests (target = "") {
  const results = []
  for (const file of CRASH_TESTS.filter((f) => f.includes(target))) results.push(await runCrashTest(file))
  return results
}

export { runCrashTests }

async function installStreams () {
  // A rejected stream promise that a page leaves unhandled only logs in a browser.
  process.on("unhandledRejection", () => {})
  const { setupStreams } = await import("./shim.ts")
  const global = globalThis as unknown as Record<string, unknown>
  global.self = global.window = globalThis
  setupStreams(global)
  return global
}

if (!isMainThread && workerData.mode === "worker") {
  // A page's dedicated worker: postMessage() reaches the page's Worker object.
  const global = await installStreams()
  global.postMessage = (message: unknown) => parentPort!.postMessage(message)
  vm.runInThisContext(workerData.src)
} else if (!isMainThread) {
  const global = await installStreams()
  const html = fs.readFileSync(path.join(upstream, workerData.file), "utf8")
  const scripts = Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g), (m) => ({
    id: /id="([^"]+)"/.exec(m[1])?.[1],
    run: !/type=/.test(m[1]),
    src: m[2]
  }))
  const done = () => parentPort!.postMessage("done")
  global.open = () => globalThis
  global.document = {
    getElementById: (id: string) => ({ textContent: scripts.find((s) => s.id === id)?.src }),
    // A page with class="test-wait" finishes when it removes the class.
    documentElement: { classList: { remove: (name: string) => { if (name === "test-wait") done() } } }
  }
  global.Worker = class {
    onmessage: ((event: { data: unknown }) => void) | null = null
    #worker: Worker | undefined
    constructor (url: string) {
      resolveObjectURL(url)!.text().then((src) => {
        this.#worker = new Worker(new URL(import.meta.url), { workerData: { mode: "worker", src } })
        this.#worker.on("message", (data) => this.onmessage?.({ data }))
        this.#worker.on("error", (e) => { throw e })
      })
    }

    terminate () { this.#worker?.terminate() }
  }
  for (const script of scripts) if (script.run) vm.runInThisContext(script.src, { filename: workerData.file })
  if (!/class="test-wait"/.test(html)) setTimeout(done, 100)
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of await runCrashTests(process.argv[2])) {
    console.log(`${r.file} — ${r.pass} pass, ${r.fail} fail`)
    for (const f of r.failures) console.log(`  × ${f}`)
  }
}
