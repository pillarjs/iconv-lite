// Vendors the WHATWG indexes needed by decode-compare.ts and SBCS tests, from
// the canonical source the spec (and WPT) derive from:
//   https://encoding.spec.whatwg.org/indexes.json
//
// These drive a `new TextDecoder(enc).decode(canonicalBytes)` conformance check
// for shift_jis / euc-jp / euc-kr / big5 — the legacy multi-byte encodings that
// ship no TextDecoder `.any.js` test upstream (only iframe/XHR ones), and full
// Windows single-byte encode/decode checks in Node.js and Vitest Browser Mode.
//
// Also vendors the labels of every encoding, for whatwg-labels.test.ts, from
//   https://encoding.spec.whatwg.org/encodings.json
//
//   node test/wpt/gen-indexes.ts

import fs from "fs"
import path from "path"

const SPEC = "https://encoding.spec.whatwg.org/"
const TABLES = {
  "whatwg-multibyte-indexes.json": ["jis0208", "jis0212", "big5", "euc-kr"],
  "whatwg-windows-indexes.json": [874, 1250, 1251, 1252, 1253, 1254, 1255, 1256, 1257, 1258]
    .map(cp => "windows-" + cp),
  "whatwg-koi8-mac-indexes.json": ["koi8-u", "macintosh", "x-mac-cyrillic"]
}

async function fetchJson (file: string): Promise<unknown> {
  const res = await fetch(SPEC + file)
  if (!res.ok) throw new Error(`GET ${SPEC + file} -> ${res.status}`)
  return res.json()
}

function write (file: string, data: object) {
  const dest = path.join(import.meta.dirname, "data", file)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, JSON.stringify(data) + "\n")
  console.log(`Wrote ${Object.keys(data).join(", ")} to ${path.relative(process.cwd(), dest)}`)
}

async function main () {
  const indexes = await fetchJson("indexes.json") as Record<string, (number | null)[]>

  for (const [file, keys] of Object.entries(TABLES)) {
    const out: Record<string, (number | null)[]> = {}
    for (const k of keys) {
      if (!Array.isArray(indexes[k])) throw new Error(`missing index: ${k}`)
      out[k] = indexes[k]
    }
    write(file, out)
  }

  const sections = await fetchJson("encodings.json") as { encodings: { name: string, labels: string[] }[] }[]
  const encodings = sections.flatMap(section => section.encodings)
  write("whatwg-labels.json", Object.fromEntries(encodings.map(({ name, labels }) => [name, labels])))
}

main().catch((err) => { console.error(err); process.exit(1) })
