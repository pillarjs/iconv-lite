import { pathToFileURL } from "node:url"
// Runs WPT tests in the realm of iconv-lite, as a browser would, one worker thread per
// file. jsdom runs tests in another realm, where awaiting a stream promise takes extra
// microtasks: even Node's native TextDecoderStream then fails the backpressure tests.

import fs from "node:fs"
import path from "node:path"
import vm from "node:vm"
import { createRequire } from "node:module"
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { metaScripts } from "./run-window.ts"

const upstream = path.join(import.meta.dirname, "upstream")
const streamsDir = path.join(upstream, "encoding", "streams")

const REALM_TESTS = fs.readdirSync(streamsDir).filter((f) => f.endsWith(".any.js")).sort()
  .map((f) => `encoding/streams/${f}`)

// Exclude these tests from jsdom.
function isRealmTest (testPath: string) {
  return REALM_TESTS.some((file) => file.replace(/\.js$/, ".html") === testPath)
}

interface RealmResult { file: string, pass: number, fail: number, failures: string[] }

function runRealmTest (file: string): Promise<RealmResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { file } })
    worker.once("message", resolve)
    worker.once("error", reject)
  })
}

async function runRealmTests (target = "") {
  const results = []
  for (const file of REALM_TESTS.filter((f) => f.includes(target))) results.push(await runRealmTest(file))
  return results
}

export { REALM_TESTS, isRealmTest, runRealmTests }

if (!isMainThread) {
  // A rejected stream promise that a test leaves unhandled only logs in a browser.
  process.on("unhandledRejection", () => {})
  const { file } = workerData as { file: string }
  const { setupStreams } = await import("./shim.ts")
  const global = globalThis as unknown as Record<string, unknown>
  global.self = globalThis
  setupStreams(global)

  const result: RealmResult = { file, pass: 0, fail: 0, failures: [] }
  const harness = path.join(path.dirname(createRequire(import.meta.url).resolve("wpt-runner")), "../testharness/testharness.js")
  const full = path.join(upstream, file)
  const src = fs.readFileSync(full, "utf8")
  // The shell environment collects the tests declared in the same task as testharness.js.
  vm.runInThisContext(fs.readFileSync(harness, "utf8"), { filename: harness })
  const add = global as { add_result_callback: Function, add_completion_callback: Function }
  add.add_result_callback((test: { status: number, name: string, message: string }) => {
    if (test.status === 0) { result.pass++; return }
    result.fail++
    if (result.failures.length < 15) result.failures.push(`${test.name}: ${test.message}`.replace(/\s+/g, " ").trim())
  })
  add.add_completion_callback(() => parentPort!.postMessage(result))
  for (const script of metaScripts(src, path.dirname(full))) vm.runInThisContext(fs.readFileSync(script, "utf8"), { filename: script })
  vm.runInThisContext(src, { filename: full })
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of await runRealmTests(process.argv[2])) {
    console.log(`${r.file} — ${r.pass} pass, ${r.fail} fail`)
    for (const f of r.failures) console.log(`  × ${f}`)
  }
}
