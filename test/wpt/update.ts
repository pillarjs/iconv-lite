// Refreshes the vendored Web Platform Tests under test/wpt/upstream/ from
// upstream. Run by .github/workflows/wpt-update.yml on a schedule, which opens a
// PR when the files drift. To add/remove coverage, edit FILES below.
//
//   node test/wpt/update.ts

import { execFileSync } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"

const WPT_REPO = "https://github.com/web-platform-tests/wpt.git"

// Curated, iconv-lite-relevant tests + their support files, as WPT-root-relative
// paths. The mirror keeps WPT's layout so absolute includes (/common/...) and
// relative includes (resources/...) resolve when served from the root.
const FILES = [
  "encoding/api-basics.any.js",
  "encoding/api-invalid-label.any.js",
  "encoding/api-replacement-encodings.any.js",
  "encoding/api-surrogates-utf8.any.js",
  "encoding/iso-2022-jp-decoder.any.js",
  "encoding/textdecoder-arguments.any.js",
  "encoding/textdecoder-byte-order-marks.any.js",
  "encoding/textdecoder-copy.any.js",
  "encoding/textdecoder-eof.any.js",
  "encoding/textdecoder-fatal-single-byte.any.js",
  "encoding/textdecoder-fatal-streaming.any.js",
  "encoding/textdecoder-fatal.any.js",
  "encoding/textdecoder-ignorebom.any.js",
  "encoding/textdecoder-labels.any.js",
  "encoding/textdecoder-mistakes.any.js",
  "encoding/textdecoder-streaming.any.js",
  "encoding/textdecoder-utf16-surrogates.any.js",
  "encoding/textencoder-constructor-non-utf.any.js",
  "encoding/textencoder-utf16-surrogates.any.js",
  // Single-byte decoder mapping test — run (TextDecoder variant only) by the
  // vm-based runner in run-window.ts, following the approach Node.js uses.
  "encoding/single-byte-decoder.any.js",
  "encoding/resources/single-byte-decoder.js",
  // Multi-byte legacy decoders that use TextDecoder (shimmable). Only gbk and
  // gb18030 ship a `.any.js`; shift_jis/euc-jp/euc-kr/big5 are iframe-only.
  "encoding/legacy-mb-schinese/gbk/gbk-decoder.any.js",
  "encoding/legacy-mb-schinese/gb18030/gb18030-decoder.any.js",
  "encoding/legacy-mb-schinese/gb18030/resources/ranges.js",
  "encoding/resources/encodings.js",
  // TextDecoderStream / TextEncoderStream, shimmed over decodeWebStream() / encodeWebStream().
  "encoding/streams/backpressure.any.js",
  "encoding/streams/decode-attributes.any.js",
  "encoding/streams/decode-bad-chunks.any.js",
  "encoding/streams/decode-ignore-bom.any.js",
  "encoding/streams/decode-incomplete-input.any.js",
  "encoding/streams/decode-non-utf8.any.js",
  "encoding/streams/decode-split-character.any.js",
  "encoding/streams/decode-utf8.any.js",
  "encoding/streams/encode-bad-chunks.any.js",
  "encoding/streams/encode-utf8.any.js",
  "encoding/streams/readable-writable-properties.any.js",
  "encoding/streams/resources/readable-stream-from-array.js",
  "encoding/streams/resources/readable-stream-to-array.js",
  // Crash tests: pass when the script finishes without an uncaught error.
  "encoding/streams/crashtests/from-cross-realm.html",
  "encoding/streams/stringification-crash.html",
  // Encoder tests: an <a href> or a form submission encodes each code point. Run by run-pages.ts.
  "encoding/big5-encoder.html",
  "encoding/iso-2022-jp-encoder.html",
  "encoding/single-byte-encode-form.html",
  "encoding/resources/ranges.js",
  "encoding/resources/encode-form-common.js",
  "encoding/resources/encode-href-common.js",
  "encoding/resources/decode-common.js",
  "common/sab.js",
  "common/subset-tests.js"
]

// The legacy multi-byte encoder and decoder pages, the indexes and reference codecs they load,
// and the legacy-encoded pages that decoder pages read in an iframe.
const PATTERNS = [
  /^encoding\/legacy-mb-[^/]+\/[^/]+\/[^/]*-(en|de)coder?(-[^/]*)?\.(html|js)$/,
  /^encoding\/legacy-mb-[^/]+\/[^/]+\/[^/]*_(chars|errors)[^/]*\.html$/,
  /^encoding\/legacy-mb-[^/]+\/[^/]+\/[^/]*_index\.js$/
]

const SPARSE = ["encoding", "common"]

const upstream = path.join(import.meta.dirname, "upstream")
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wpt-"))

try {
  console.log("Cloning WPT (sparse, shallow)...")
  execFileSync("git", ["clone", "--depth", "1", "--filter=blob:none", "--sparse", WPT_REPO, tmp], { stdio: "inherit" })
  execFileSync("git", ["sparse-checkout", "set", ...SPARSE], { cwd: tmp, stdio: "inherit" })
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: tmp }).toString().trim()

  const tracked = execFileSync("git", ["ls-files", "encoding"], { cwd: tmp }).toString().split("\n")
  const files = FILES.concat(tracked.filter((f) => PATTERNS.some((p) => p.test(f))))

  fs.rmSync(upstream, { recursive: true, force: true })
  for (const file of files) {
    const dest = path.join(upstream, file)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(path.join(tmp, file), dest)
  }

  fs.writeFileSync(path.join(import.meta.dirname, "UPSTREAM_COMMIT"), `${WPT_REPO}\n${commit}\n`)
  console.log(`Updated ${files.length} files from web-platform-tests@${commit}`)
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
