import fs from "node:fs"
import { readFile, mkdir, writeFile as writeFileAsync } from "node:fs/promises"
import path from "node:path"
import { forEachDerivedRun } from "../encodings/vlq-runs.ts"

// Common utilities used in scripts.

export type CodePoint = number | CodePoint[]
export type DBCSMap = Record<string, CodePoint | undefined>
type Table = (string | number)[][]

export async function getFile (url: string) {
  const sourceDataFolder = path.join(import.meta.dirname, "source-data")
  const fullpath = path.join(sourceDataFolder, path.basename(url))
  try {
    return await readFile(fullpath, "utf8")
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err
  }

  const response = await fetch(url)
  if (response.status !== 200) {
    await response.body?.cancel()
    throw new Error("GET " + url + " returned HTTP " + response.status)
  }
  const text = await response.text()
  await mkdir(sourceDataFolder, { recursive: true })
  await writeFileAsync(fullpath, text)
  return text
}

// Returns array of arrays.
export function parseText (text: string, splitChar?: string | RegExp) {
  return text.split("\n").map(function (line) {
    return line.split("#")[0].trim()
  }).filter(Boolean).map(function (line) {
    return line.split(splitChar || /\s+/).map(function (s) { return s.trim() }).filter(Boolean)
  })
}

// Convert array of character codes to string. Character codes can be > 0xFFFF,
// so we emit surrogates when needed. Also, some character codes are actually
// sequences (arrays) - we emit them prepended with U+0FFF-(length-2).
// U+0FFF was chosen because it's small and unassigned, as well as 32 chars before it
function arrToStr (arr: CodePoint[]): string {
  let s = ""
  for (let i = 0; i < arr.length; i++) {
    const code = arr[i]
    if (Array.isArray(code)) {
      if (code.length === 1) { s += arrToStr(code) } else if (code.length > 1) {
        s += String.fromCharCode(0xFFF - (code.length - 2)) +
                    arrToStr(code)
      }
    } else if (code > 0xFFFF) {
    // Surrogates
      s += String.fromCharCode(0xD800 + Math.floor((code - 0x10000) / 0x400)) +
               String.fromCharCode(0xDC00 + (code - 0x10000) % 0x400)
    } else {
    // Basic characters.
      s += String.fromCharCode(code)
    }
  }

  return s
}

// Input: map <dbcs num> -> <unicode num>
// Resulting format: Array of chunks, each chunk is:
// [0] = address of start of the chunk, hex string.
// <str> - characters of the chunk.
// <num> - increasing sequence of the length num, starting with prev character.
export function generateTable (dbcs: DBCSMap, maxBytes?: number) {
  const minSeqLen = 4
  const table: Table = []
  let range: (string | number)[] | null = null
  let block: CodePoint[] = []
  let seqLen = 0
  const max = 1 << ((maxBytes || 2) * 8)
  for (let i = 0x0000; i < max; i++) {
    const current = dbcs[i]
    const previous = dbcs[i - 1]
    if (current !== undefined) {
      if (previous === undefined) { // Range started.
        range = [i.toString(16)] // Range[0] is starting address.
        block = [] // Current block of character codes.
        seqLen = 0 // Increasing sequence length at the end of the block.
      } else if (typeof previous === "number" &&  // We have arrays as elements of dbcs - check against it.
                     typeof current === "number" &&
                     previous + 1 === current) { // Increasing sequence continues - track its length.
        seqLen++
      } else { // Increasing sequence ended (or not started at all).
        if (seqLen >= minSeqLen) {
        // Seq is long enough: write prev segment and its length.
          range!.push(arrToStr(block.slice(0, -seqLen)), seqLen)
          block = []
        }
        seqLen = 0
      }

      block.push(current)
    } else if (range) { // Range finished, write last segments.
      if (seqLen >= minSeqLen) { range.push(arrToStr(block.slice(0, -seqLen)), seqLen) } else { range.push(arrToStr(block)) }

      table.push(range)
      range = null
    }
  }

  return table
}

export function writeTable (name: string, table: Table) {
  writeFile(name, "[\n" + table.map(function (a) { return JSON.stringify(a) }).join(",\n") + "\n]\n")
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"

function encodeVlq (n: number) {
  // Zig-zag encoded, 5 data bits per base64 character with a continuation bit.
  // Four-byte DBCS addresses need 33 bits after the sign bit is added.
  let v = n < 0 ? -n * 2 + 1 : n * 2
  let s = ""
  do {
    let digit = v & 31
    v = Math.floor(v / 32)
    if (v > 0) { digit |= 32 }
    s += B64[digit]
  } while (v > 0)
  return s
}

// Convert a dbcs map into a VLQ-encoded run-length payload, decoded at load time by decodeVlqRuns in encodings/vlq-runs.ts.
//
// Consecutive dbcs codes with consecutive unicode code points collapse into a single run;
// gap columns hold the distance from the end of one run to the start of the next.
export function generateVlqTable (dbcs: DBCSMap) {
  const codes = Object.keys(dbcs).map(Number).filter((code) => dbcs[code] !== undefined).sort((a, b) => a - b)
  if (codes.length === 0) { throw new Error("Empty table") }
  for (const code of codes) {
    if (typeof dbcs[code] !== "number") { throw new Error("VLQ tables do not support sequences at 0x" + code.toString(16)) }
  }

  const values = dbcs as Record<string, number>
  const uCodeGaps = []
  const lengths = []
  const dbcsGaps = []
  let start = 0
  for (let i = 1; i <= codes.length; i++) {
    if (i < codes.length &&
        codes[i] === codes[i - 1] + 1 &&
        values[codes[i]] === values[codes[i - 1]] + 1) { continue } // Run continues.

    lengths.push(i - start)
    if (i < codes.length) {
      uCodeGaps.push(values[codes[i]] - (values[codes[start]] + (i - start)))
      dbcsGaps.push(codes[i] - (codes[start] + (i - start)))
    } else {
      uCodeGaps.push(0)
      dbcsGaps.push(0)
    }
    start = i
  }

  return [
    encodeVlq(values[codes[0]]),
    encodeVlq(codes[0]),
    uCodeGaps.map(encodeVlq).join(""),
    lengths.map(encodeVlq).join(""),
    dbcsGaps.map(encodeVlq).join("")
  ].join(".")
}

export function writeVlqTable (name: string, dbcs: DBCSMap) {
  writeFile(name, JSON.stringify(generateVlqTable(dbcs)))
}

// Write a VLQ table without the codes that forEachDerivedRun() computes at load time:
// the code points in [from, to] the rest of the table leaves out, assigned in order to the codes of `rows`.
export function writeDerivedVlqTable (name: string, dbcs: DBCSMap, rows: number[][], from: number, to: number) {
  const full = dbcs as Record<string, number>
  const derived: Record<string, number> = {}
  // Simulate the derivation over the full table: codes in `rows` take the next code point not used outside them.
  const inRows = new Set<number>()
  for (const row of rows) {
    for (let lead = row[0]; lead <= row[1]; lead++) {
      for (let k = 2; k < row.length; k += 2) {
        for (let trail = row[k]; trail <= row[k + 1]; trail++) inRows.add((lead << 8) | trail)
      }
    }
  }
  const used = new Set(Object.keys(full).filter((code) => !inRows.has(+code)).map((code) => full[code]))
  let next = from
  for (const code of [...inRows].sort((a, b) => a - b)) {
    while (next <= to && used.has(next)) next++
    if (next > to) break
    if (full[code] !== next) throw new Error(name + ": 0x" + code.toString(16) + " breaks the derivation order")
    derived[code] = next++
  }

  const reduced = Object.fromEntries(Object.entries(full).filter(([code]) => derived[code] === undefined))
  const payload = generateVlqTable(reduced)

  // The runtime must rebuild exactly the full table.
  const rebuilt: Record<number, number> = {}
  const addRun = (code: number, uCode: number, length: number) => {
    for (let i = 0; i < length; i++) rebuilt[code + i] = uCode + i
  }
  forEachDerivedRun(payload, rows, from, to, addRun)
  if (Object.keys(rebuilt).length !== Object.keys(full).length ||
      Object.keys(full).some((code) => rebuilt[+code] !== full[code])) {
    throw new Error(name + ": the derived table does not match the source")
  }

  const hex = (n: number) => "0x" + n.toString(16).toUpperCase()
  const rowsSource = "[" + rows.map((row) => "[" + row.map(hex).join(", ") + "]").join(", ") + "]"
  fs.writeFileSync(path.join(import.meta.dirname, "../encodings/tables", name + ".ts"),
    "// Generated encoding table. Its data is built on first use.\n" +
    "// " + Object.keys(derived).length + " codes are computed from the rest of the table by forEachDerivedRun().\n" +
    "import { forEachDerivedRun } from \"../vlq-runs.js\"\n" +
    "import type { AddRun } from \"../vlq-runs.js\"\n\n" +
    "const payload = " + JSON.stringify(payload) + "\n" +
    "function table (addRun: AddRun) {\n" +
    "  forEachDerivedRun(payload, " + rowsSource + ", " + hex(from) + ", " + hex(to) + ", addRun)\n" +
    "}\n\n" +
    "export default function getTable () {\n" +
    "  return table\n" +
    "}\n")
}

export function writeFile (name: string, body: string) {
  const type = body.startsWith("{") ? "{ uChars: number[], gbChars: number[] }" : body.startsWith("[") ? "(string | number)[][]" : "string"
  fs.writeFileSync(path.join(import.meta.dirname, "../encodings/tables", name + ".ts"),
    "// Generated encoding table. Allocate and cache its data on first use.\nlet table: " + type + " | undefined\n\n" +
        "export default function getTable () {\n  return table ||= " + body.trimEnd() + "\n}\n")
}
