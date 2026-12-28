// The WPT checkout the runners read, and the tests in it that they can't run.

import fs from "node:fs"
import path from "node:path"

export const upstream = path.join(import.meta.dirname, "../external/wpt")

if (!fs.existsSync(path.join(upstream, "encoding"))) {
  throw new Error("Web Platform Tests are not checked out. Run: node test/wpt/checkout.ts")
}

const UNSUPPORTED = [
  // iconv-lite has no encodeInto().
  "encoding/encodeInto.any.html",
  "encoding/encodeInto-tail-unmodified.any.html",
  // Checks the browser's own interfaces.
  "encoding/idlharness.any.html",
  // Load pages from the WPT server.
  "encoding/replacement-encodings.any.html",
  "encoding/unsupported-encodings.any.html"
]

export function isUnsupportedTest (testPath: string) {
  return UNSUPPORTED.includes(testPath)
}
