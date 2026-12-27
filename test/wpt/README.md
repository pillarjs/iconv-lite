# Web Platform Tests

Checks iconv-lite against the [WHATWG Encoding Standard](https://encoding.spec.whatwg.org/)
using unmodified [WPT tests](https://github.com/web-platform-tests/wpt) and an
iconv-lite-backed [`TextDecoder` / `TextEncoder` shim](./shim.ts).

Use the current Node.js LTS from the repository root:

```sh
npm run build
npm run test:wpt                                  # Run supported tests
node test/wpt/run.ts textdecoder-mistakes --strict # Filter by filename
node test/wpt/run.ts "" --strict                   # Fail on any assertion failure
node test/wpt/report.ts                           # Markdown conformance report
WPT_BACKEND=web npm run test:wpt                  # Same, against iconv-lite/web
```

The tests use the Node backend by default; `WPT_BACKEND=web` switches to `iconv-lite/web`.
API and mapping checks run in Node. The `streams/` tests run in a worker thread, in iconv-lite's own realm: from jsdom's realm, even Node's native streams fail the backpressure tests. Crash tests run there too, and pass when their scripts finish without an uncaught error. The encoder and decoder pages also run in worker threads, with a minimal DOM backed by iconv-lite. It encodes `<a href>` URLs and form submissions following the URL Standard's [percent-encode after encoding](https://url.spec.whatwg.org/#string-percent-encode-after-encoding), and decodes each page that a decoder page loads in an iframe. The XHR and `?document` variants are not covered.
CI fails on any assertion failure (`--strict`) and generates the conformance report.

To refresh tests and mapping tables:

```sh
node test/wpt/update.ts
node test/wpt/gen-indexes.ts
```

Vendored tests live in [`upstream/`](./upstream); their source revision is recorded
in [`UPSTREAM_COMMIT`](./UPSTREAM_COMMIT). CI checks for updates weekly.
