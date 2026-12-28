# Web Platform Tests

Checks iconv-lite against the [WHATWG Encoding Standard](https://encoding.spec.whatwg.org/)
using unmodified [WPT tests](https://github.com/web-platform-tests/wpt) and an
iconv-lite-backed [`TextDecoder` / `TextEncoder` shim](./shim.ts).

Use the current Node.js LTS from the repository root:

```sh
node test/wpt/checkout.ts                         # Fetch the pinned tests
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

## Test corpus

The tests are a git submodule, [`test/external/wpt`](../external), pinned to a commit. `checkout.ts` fetches only `encoding/` and `common/` of that commit, in a few seconds. Avoid a plain `git submodule update --init` before it: that writes all of WPT, over 160,000 files. Run `checkout.ts` again after pulling a change that moves the pin.

Dependabot opens a weekly PR that moves the pin to the latest WPT commit. To move it by hand:

```sh
git -C test/external/wpt fetch --depth 1 --filter=blob:none origin master
git -C test/external/wpt checkout FETCH_HEAD
git add test/external/wpt
```

Every test in `encoding/` that the runners support runs, so a new upstream test runs as soon as the pin moves. [`corpus.ts`](./corpus.ts) lists the ones they can't run and why.

The mapping tables and labels in [`data/`](./data) come from the Encoding Standard. CI checks them for updates weekly; to refresh them, run `node test/wpt/gen-indexes.ts`.

## Labels

WPT's `textdecoder-labels` test checks only that iconv-lite accepts each label: the shim takes the encoding name from WPT's own table. [`whatwg-labels.test.ts`](../whatwg-labels.test.ts), part of `npm test`, checks that each label reaches the codec of its encoding.
