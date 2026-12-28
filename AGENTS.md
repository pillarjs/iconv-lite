# iconv-lite Development Guide

## Conventions in this guide

A `> [!REQUIRED]` callout under a heading makes the whole section **mandatory**: follow it exactly, never paraphrase or skip it. Sections without the callout are guidance: use judgement.

**Editing this guide.** Every session loads this file whole, so each line costs every task:

- **Keep here** what every task needs: "never" rules, conventions touching every edit, gotchas that look safe but aren't. Move workflows for one kind of task to `docs/` or the README next to the code, and link them.
- **One fact, one place**: link instead of restating; don't copy what the repo already says (a directory listing, the `package.json` scripts, a signature).

## Project values

> [!REQUIRED]

1. **Performance.** Codecs are as fast as reasonably possible, even at some cost in memory and code simplicity.
2. **Only pay for what you use.** Importing the library is quick and light. A codec's tables are built on first use, never at import: generated tables are lazy factories (`encodings/tables/*.ts`).
3. **Compatibility.** Node.js ≥ 20 and all major browsers, with the same output on both ([Both backends behave the same](#both-backends-behave-the-same)).
4. **Simple, boring code and no runtime dependencies.** `package.json` has no `dependencies`; never add one.
5. **Simple, convenient API.** Starting to use the library takes little time; a new option or entry point must earn its place.

## Working style

### Plan first

> [!REQUIRED]

**Every task opens with a short plan before the first edit**:

- **Goal as a check**: "fix the bug" → "a test reproduces it, then passes"; "make X faster" → "the benchmark for X improves, output unchanged"; "refactor X" → "tests pass before and after".
- **Steps**, each with its check: `1. [step] → verify: [check]`.
- **Assumptions and open questions**: never pick silently between readings that lead to different work. When missing information could waste the work, ask one specific question and wait; otherwise state the assumption and flag it in the report.
- **Critique of the solution**: name its weakest points (a missed input, a hot-path cost, a WHATWG divergence, a bundle-size cost) and at least one real alternative, compared on evidence, not taste.
- **The fastest approach, researched**: for any change to code that runs per call or per byte, look for the most performant way before writing it: a native API (`TextDecoder`, `Buffer` methods, `TypedArray#set` / `fill`), a table lookup instead of branches, a fast path for ASCII runs, fewer allocations. Benchmark the candidates on **both backends** ([Verifying a performance change](#verifying-a-performance-change)) and state in the plan which one won and by how much.

**Skip the plan for small tasks** (a typo, a test, a short docs change): state the goal in one line and go.

### Habits

- **Simplicity first.** Write the minimum that solves the ask: no unrequested feature, no abstraction for single-use code, no error handling for impossible cases. Performance outranks size: on a hot path, longer code that measurably saves CPU or allocations wins, but weigh the gain against the code it costs.
- **Always look for the faster way.** Performance is the first project value: never settle for the first working version of hot code. Check how the existing fast paths in `encodings/` and `backends/` do it, and measure before choosing. **The web backend matters as much as Node**: a Node-only fast path doesn't finish the job; find the fastest way with web APIs too (`TextDecoder`, `TypedArray` methods) for `backends/web.ts` and the codecs it runs.
- **Keep the package small.** Every byte ships to browsers. Prefer compact data (VLQ or chunk tables over expanded arrays, computed ranges over listed ones), reuse existing helpers and tables, and add no runtime dependency. Declarations ship too: give an exported method an explicit public return type (`EncoderStream<Bytes>`, `DecoderStream`), or `tsc` declares every internal class it returns. Run `npm run size` and report the size change in the PR; a speedup that grows the bundle must show the gain is worth the bytes.
- **Surgical changes.** Every changed line traces to the request. Don't "improve" adjacent code, comments or formatting; match the existing style. Remove what your change made unused.
- **Push back.** Say when a simpler approach exists or the request looks wrong.

### Write plainly

Applies to replies, docs, code comments, commit messages, changelog entries and PR bodies.

- **Active voice.** One idea per sentence; aim for under 20 words.
- **Only what the reader needs to act**: facts, code, steps. Lead with what couldn't be verified, a failed test or a skipped step; never round partial work up to done.
- **Show rather than describe**: before/after code or output, a table for benchmark results. Cite code as `path:line`.

## Commands

Use **npm**. Every repository task is a `package.json` script; the ones whose use isn't obvious from the name:

- `npm test` — Vitest, every test file twice: once per backend (`node` and `web` projects). `test:node` / `test:web` run one.
- `npx vitest run test/<file>.test.ts` — Targeted tests; `-t "<name>"` filters by test name.
- `npm run test:cov` — Tests with the coverage thresholds from `vitest.config.ts` (what CI runs as `test:ci`).
- `npm run test:wpt` — WHATWG Encoding conformance against the built `dist/`; see [test/wpt/README.md](./test/wpt/README.md).
- `npm run size` — Builds, then checks the bundle limits in `.size-limit.ts`.
- `npm run test:performance` — Benchmarks against the published release and competitors; see [performance/README.md](./performance/README.md).
- `npm run generate` — Regenerates the encoding tables from `generation/`.

**CI must come back fully green**; read the job list from `.github/workflows/ci.yml`, not memory. It runs lint, size, typecheck, tests with coverage on Node 20.0.0 through 26 and the Node 27 alpha (which may fail) on Linux, macOS and Windows, WPT conformance and benchmarks.

## Architecture

- `lib/` — Public API and core. Two entry points: `index-node.ts` (default on Node, adds Node streams) and `index-web.ts` (`iconv-lite/web`).
- `backends/` — Turn codec output into what callers get (`Buffer` on Node, `Uint8Array` on the web). Interface: [backends/README.md](./backends/README.md).
- `encodings/` — Codecs and the built-in registry, `encodings/index.ts`.
- `generation/` — An npm workspace with the table generators and their source data.
- `docs/` — Documentation. Read [docs/encoding-internals.md](./docs/encoding-internals.md) before adding an encoding or touching a table: it covers label matching, where definitions live and both table formats. User guides: [working with encodings](./docs/working-with-encodings.md), [supported encodings](./docs/supported-encodings.md) and the [external encoding API](./docs/encoding-packages.md).

Rules that apply everywhere:

- **`encodings/index.ts` keeps explicit static imports**, so the registry works in browsers and bundlers.
- **A new public entry point** updates `exports` in `package.json`, the aliases in `vitest.config.ts` and `paths` in `tsconfig.json`, `.size-limit.ts`, and a test that imports it.

## Code conventions

### TypeScript that Node can run as is

> [!REQUIRED]

`tsconfig.json` sets `erasableSyntaxOnly` and `verbatimModuleSyntax`: **no `enum`, `namespace` or constructor parameter properties**, and type-only imports use `import type`. Scripts under `test/wpt/`, `generation/` and `performance/` run directly with `node file.ts`.

**Imports inside `lib/`, `backends/` and `encodings/` end in `.js`**, never `.ts`: the build (`tsconfig.build.json`) refuses `.ts` extensions. Scripts and tests outside the build may import `.ts`.

### Style

ESLint with neostandard: double quotes, no semicolons, no trailing commas. Run `npm run lint:fix` rather than formatting by hand.

### Code comments

> [!REQUIRED]

- **Keep comments short**: one or two lines, three at most. Longer explanations go in the PR body or `docs/`.
- Each comment carries what the code can't: a hidden invariant, an ordering constraint, a workaround. **Never** restate the next line or narrate the diff.
- **Link the source in encoding code** when a mapping, label or branch follows an outside reference: the WHATWG algorithm (`// https://encoding.spec.whatwg.org/#shift_jis-encoder`), a Unicode mapping file or the issue behind a deviation. Link the exact section, not the spec's front page, over `https://`.

## Behavior and performance

### Follow the WHATWG Encoding Standard

> [!REQUIRED]

For every encoding the [Encoding Standard](https://encoding.spec.whatwg.org/) defines, its labels, mappings and error handling decide the output. **WPT conformance must not regress**: run `npm run build && npm run test:wpt` after touching a codec, a label or `encodings/whatwg-aliases.ts`. A deliberate divergence is a breaking change (`fix!:`) and gets a changelog entry saying why.

**When references disagree on a mapping, the spec wins** over other implementations (glibc, GNU libiconv, Python). For an encoding the standard doesn't define, follow the vendor's own table, such as Microsoft's [best-fit files](https://www.unicode.org/Public/MAPPINGS/VENDORS/MICSFT/WindowsBestFit/) for Windows code pages. If neither settles it, say so in the PR.

### Both backends behave the same

> [!REQUIRED]

Every test file runs once per backend (`test/env/node-backend.ts`, `test/env/web-backend.ts`). **A codec never reaches for `Buffer` or a Node API**: go through the backend. A Node-only fast path (such as native UTF-16 decoding) lives in `backends/node.ts` behind an optional backend method, with the web backend's fallback producing the same output, including U+FFFD and the `fatal` option. Node-only tests are named `*.node.test.ts`.

### Verifying a performance change

> [!REQUIRED]

A `perf:` change states measured numbers, never estimates: run `npm run test:performance` before and after on the same machine, on the latest Node.js LTS, and report the cases that moved for **both `iconv-lite (node)` and `iconv-lite (web)`**; a change that speeds up one backend must not slow down the other. Check short and long inputs, and streaming one byte per chunk for DBCS codecs: per-call overhead often dominates short inputs. Output must stay byte-identical; prove it with the existing tests, not a benchmark.

## Testing

- **Bug fix: test first**, confirm it fails, then fix and re-run.
- **Cover every line you add or change**: `npm run test:cov` must stay above the thresholds in `vitest.config.ts`. Every fast path needs a test that reaches it and one for its fallback.
- **Build before testing exports**: Vitest runs the TypeScript sources through aliases, but `test/esm.node.test.ts`, `npm run size` and `npm run test:wpt` use `dist/`. Run `npm run build` after changing an entry point or `exports`.
- **Run targeted tests while working**, then `npm test`, `npm run typecheck` and `npm run lint` before pushing.

## Git & PR rules

> [!REQUIRED]

- **Commits and PR titles** use Conventional Commits: `feat:`, `fix:`, `perf:`, `test:`, `docs:`, `chore:`, `ci:`, `build(deps):`; `!` marks a breaking change (`fix!:`).
- **Branch** `<type>/<short-description>`, the type matching the commit (`docs/agents-md`).
- **Changelog**: every user-facing change adds an entry under `## Unreleased` in `Changelog.md`, in its section (such as `### 🚀 Improvements`). Write complete sentences that say what changed and why it matters to users; a performance entry gives the measured gain.
- **PRs target `master`**, one topic per PR.
- **PR body**: `## Summary`, then `## Verification`.
  - **Summary**: per change, one sentence on what was wrong or missing, then before/after from real runs (output, bytes, or a benchmark table for `perf:`). Group related changes under one heading.
  - **Verification**: the commands you ran and their result; lead with anything not verified.
  - Say when a change is breaking and why, and link the issue it fixes (`Fixes #123`).
- **Never post to GitHub on your own initiative**: comments, reviews, PR edits. Bring the draft into the session.

## Do not touch

> [!REQUIRED]

Generated; never edit by hand. Change the generator and re-run it:

- `encodings/tables/*.ts` and `encodings/sbcs-data-generated.ts`, from `generation/` (`npm run generate`).
- `lib/index-codecs.ts`, from `generation/gen-codecs.ts`, after any change to the built-in registry.
- `test/tables/sbcs-data.json`, from `generation/gen-sbcs-test.ts`.
- `test/wpt/data/**`, from `test/wpt/gen-indexes.ts`.
- `test/external/wpt`, a git submodule of WPT: this repository only pins its commit, which Dependabot updates. Check it out with `node test/wpt/checkout.ts`.
- `dist/` and `coverage/`, build output.

These files are large: never read one whole. Search for the symbol, then read that range.

## Gotchas

### Target the Node baseline

`package.json` `engines` is **Node ≥ 20**, and CI tests 20.0.0 itself. Don't use a JavaScript or Node API newer than Node 20.0.0 in `lib/`, `backends/` or `encodings/`: it passes locally and fails that job. The Node 20 and 22.0.0 jobs also skip WPT, since they can't run `.ts` files directly.

### Keep the hot path lean

`encode()` and `decode()` run once per call for many small inputs. Watch per-call costs: allocations, closures, `TextDecoder` creation, label normalization (cached per instance) and V8 shape changes on `Iconv` instances (the backend lives in a private field so `setBackend()` doesn't deoptimize them).
