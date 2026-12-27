import { pathToFileURL } from "node:url"
// Runs the WPT encoder and decoder pages. Encoder pages encode code points through an <a href>
// or a form submission; decoder pages read the text of a legacy-encoded page in an iframe.
// One worker thread per page, with testharness.js and a minimal DOM backed by iconv-lite.

import fs from "node:fs"
import path from "node:path"
import vm from "node:vm"
import { createRequire } from "node:module"
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"

const upstream = path.join(import.meta.dirname, "upstream")

function findPages (dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return findPages(full)
    return /-(en|de)code(r|-[^/]*)?\.html$/.test(entry.name) ? [path.relative(upstream, full).split(path.sep).join("/")] : []
  })
}

const PAGE_TESTS = findPages(path.join(upstream, "encoding")).sort()

interface PageResult { file: string, pass: number, fail: number, failures: string[] }

function runPageTest (file: string): Promise<PageResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { file } })
    worker.once("message", (result) => { worker.terminate(); resolve(result) })
    worker.once("error", reject)
  })
}

async function runPageTests (target = "") {
  const results = []
  for (const file of PAGE_TESTS.filter((f) => f.includes(target))) results.push(await runPageTest(file))
  return results
}

export { PAGE_TESTS, runPageTests }

interface Element {
  tagName: string
  children: Element[]
  [key: string]: unknown
}

if (!isMainThread) {
  const { backend } = await import("./shim.ts")
  const { default: iconv } = backend === "web" ? await import("iconv-lite/web") : await import("iconv-lite")
  const { file } = workerData as { file: string }
  const global = globalThis as unknown as Record<string, unknown>
  global.self = global.window = globalThis
  global.location = { search: "" }

  // Load testharness.js before `document` exists, so it picks the shell environment.
  const result: PageResult = { file, pass: 0, fail: 0, failures: [] }
  const harness = path.join(path.dirname(createRequire(import.meta.url).resolve("wpt-runner")), "../testharness/testharness.js")
  vm.runInThisContext(fs.readFileSync(harness, "utf8"), { filename: harness })
  const add = global as { add_result_callback: Function, add_completion_callback: Function }
  add.add_result_callback((test: { status: number, name: string, message: string }) => {
    if (test.status === 0) { result.pass++; return }
    result.fail++
    if (result.failures.length < 15) result.failures.push(`${test.name}: ${test.message}`.replace(/\s+/g, " ").trim())
  })
  // A harness error (status 1 or more) stops the page early: count it as a failure.
  add.add_completion_callback((_: unknown, harnessStatus: { status: number, message: string }) => {
    if (harnessStatus.status !== 0) { result.fail++; result.failures.push(`harness error: ${harnessStatus.message}`) }
    parentPort!.postMessage(result)
  })

  // https://url.spec.whatwg.org/#string-percent-encode-after-encoding
  // U+0001 and U+0002 enclose each error's code point: ASCII in every encoder state, and absent from the tests.
  const querySet = (b: number) => b < 0x21 || b > 0x7E || [0x22, 0x23, 0x27, 0x3C, 0x3E].includes(b)
  const formSet = (b: number) => !(/[0-9A-Za-z*\-._]/.test(String.fromCharCode(b)))
  function percentEncodeAfterEncoding (input: string, encoding: string, inSet: (b: number) => boolean, spaceAsPlus = false) {
    const bytes = iconv.encode(input, encoding, { invalidCharHandler: (char) => `\u0001${char.codePointAt(0)}\u0002` })!
    let out = ""
    let inError = false
    for (const b of bytes) {
      if (b === 1) { out += "%26%23"; inError = true } else if (b === 2) { out += "%3B"; inError = false } else if (inError || !inSet(b)) out += String.fromCharCode(b)
      else out += spaceAsPlus && b === 0x20 ? "+" : "%" + b.toString(16).toUpperCase().padStart(2, "0")
    }
    return out
  }
  const percentDecode = (s: string) => Uint8Array.from(s.replace(/\+/g, " ").match(/%[0-9A-F]{2}|[^]/g)!, (t) => t.length === 3 ? parseInt(t.slice(1), 16) : t.charCodeAt(0))

  const html = fs.readFileSync(path.join(upstream, file), "utf8")
  const charset = /<meta charset="?([\w-]+)/i.exec(html)![1]
  const listeners: Record<string, Function[]> = { load: [], message: [] }
  const body: Element[] = []

  function createElement (tag: string) {
    const element: Element = {
      tagName: tag.toUpperCase(),
      children: [],
      appendChild: (child: Element) => element.children.push(child),
      append: (...children: Element[]) => element.children.push(...children),
      remove: () => { body.splice(body.indexOf(element), 1) }
    }
    if (tag === "a") {
      // <a> encodes its URL's query in the document's encoding.
      Object.defineProperty(element, "href", {
        get () { return "https://example.com/" + element.search },
        set (href: string) { element.search = "?" + percentEncodeAfterEncoding(href.slice(href.indexOf("?") + 1), charset, querySet) }
      })
    } else if (tag === "iframe") {
      element.contentWindow = { location: { search: "" } }
    } else if (tag === "form") {
      element.submit = () => {
        const encoding = (element.acceptCharset as string) || charset
        const query = element.children.map((input) =>
          percentEncodeAfterEncoding(input.name as string, encoding, formSet, true) + "=" +
          percentEncodeAfterEncoding(input.value as string, encoding, formSet, true)).join("&")
        if ((element.action as string).startsWith("data:")) {
          // The data: page posts back its own text and URL, with the query in the form's encoding.
          const bytes = percentDecode(query.slice(query.indexOf("=") + 1))
          const data = { utf16: iconv.decode(bytes, encoding), iso2022jp: String.fromCharCode(...bytes) }
          setTimeout(() => { for (const listener of listeners.message) listener({ data }) })
          return
        }
        const frame = body.find((e) => e.tagName === "IFRAME" && e.name === element.target)!
        frame.contentWindow = { location: { search: "?" + query } }
        setTimeout(() => (frame.onload as Function | undefined)?.())
      }
    }
    return element
  }

  // A framed page is decoded whole, as a browser decodes the bytes before parsing the HTML.
  const frames = Array.from(html.matchAll(/<iframe src="([^"]+)"[^>]*id="([^"]+)"/g), ([, src, id]) => {
    const bytes = fs.readFileSync(path.join(upstream, path.dirname(file), src))
    const text = iconv.decode(bytes, /<meta charset="?([\w-]+)/i.exec(bytes.toString("latin1"))![1])
    const spans = Array.from(text.matchAll(/<span([^>]*)>([^]*?)<\/span>/g), ([, attributes, textContent]) => ({
      textContent,
      dataset: Object.fromEntries(Array.from(attributes.matchAll(/data-(\w+)="([^"]*)"/g), ([, name, value]) => [name, value]))
    }))
    return { id, contentWindow: { document: { querySelectorAll: () => spans } } }
  })

  const append = (...elements: Element[]) => { body.push(...elements) }
  global.document = {
    readyState: "complete",
    querySelector: () => ({ getAttribute: () => charset }),
    createElement,
    getElementById: (id: string) => frames.find((frame) => frame.id === id),
    getElementsByTagName: (tag: string) => body.flatMap((e) => [e, ...e.children]).filter((e) => e.tagName === tag.toUpperCase()),
    body: { appendChild: append, append, insertBefore: append, firstChild: null }
  }
  global.addEventListener = (type: string, listener: Function) => listeners[type]?.push(listener)

  const onload = /^<body onload="([^"]+)">/m.exec(html)?.[1]
  if (onload) listeners.load.push(() => vm.runInThisContext(onload, { filename: file }))

  for (const [, attributes, inline] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    const src = /src="?([^" >]+)/.exec(attributes)?.[1]
    if (src?.includes("testharness")) continue
    const script = src ? path.join(upstream, src.startsWith("/") ? src : path.join(path.dirname(file), src)) : file
    vm.runInThisContext(src ? fs.readFileSync(script, "utf8") : inline, { filename: script })
  }
  setTimeout(() => { for (const listener of listeners.load) listener() })
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of await runPageTests(process.argv[2])) {
    console.log(`${r.file} — ${r.pass} pass, ${r.fail} fail`)
    for (const f of r.failures) console.log(`  × ${f}`)
  }
}
