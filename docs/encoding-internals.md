# Encoding internals

How built-in encodings are matched, defined and stored. To ship a codec in your own package instead, see [External encoding API](./encoding-packages.md).

## Label matching

`canonicalizeEncoding()` in `lib/utils.ts` turns a label into a registry key:

1. Trim ASCII whitespace, as the WHATWG Encoding Standard does.
2. If the label contains a control character or any non-ASCII character, keep it as is, so the lookup fails. This check runs before lowercasing because Unicode case folding can turn some non-ASCII characters, such as U+212A KELVIN SIGN, into ASCII.
3. Lowercase it, then remove a trailing `:YYYY` year and every character other than `a`–`z` and `0`–`9`.

So `Windows-1251`, `windows1251` and ` WIN-1251 ` all resolve to the same codec. Each `Iconv` instance caches resolved labels; `addEncoding()` and `setBackend()` clear that cache.

## Adding an alias or a variant

Use `addEncoding()`; never write to the registry directly:

```js
iconv.addEncoding({ "my-alias": "windows1251" })
iconv.addEncoding({ "my-variant": { type: "cp950", encodeSkipVals: [0xa2cc] } })
```

A built-in alias goes in the data file that defines its encoding: `encodings/sbcs-data.ts`, `encodings/dbcs-data.ts`, `encodings/whatwg-aliases.ts` for WHATWG labels, or the generator for generated encodings. `test/whatwg-labels.test.ts` checks every WHATWG label against the standard's list.

## Adding a single-byte encoding

A single-byte encoding is an `_sbcs` definition with `chars`: a string of 256 characters, one per byte, or of 128 characters for bytes `0x80`–`0xFF`, with bytes `0x00`–`0x7F` mapped to ASCII. Export it by name and list it in the default export, like `maccenteuro` in `encodings/sbcs-data.ts`:

```js
export const maccenteuro = {
  type: "_sbcs",
  chars: "ÄĀāÉĄÖÜáąČäčĆćéŹźĎíďĒēĖóėôöõúĚěü†°Ę£§•¶ß®©™ę¨≠ģĮįĪ≤≥īĶ∂∑łĻļĽľĹĺŅņŃ¬√ńŇ∆«»… ňŐÕőŌ–—“”‘’÷◊ōŔŕŘ‹›řŖŗŠ‚„šŚśÁŤťÍŽžŪÓÔūŮÚůŰűŲųÝýķŻŁżĢˇ"
}
```

Encodings that the native `iconv` library supports are generated instead: add them to `encodingFamilies` in `generation/gen-sbcs.ts` and run `npm run generate`, which rewrites `encodings/sbcs-data-generated.ts`.

## Adding a multi-byte encoding

The `_dbcs` codec in `encodings/dbcs-codec.ts` handles most double-byte encodings, including the four-byte sequences of GB18030. To add one:

1. Add its mapping source to `sources` in `generation/gen-dbcs.ts`. A key starting with `$` is only used to compute other tables and isn't written.
2. Run `npm run generate`, which writes `encodings/tables/<name>.ts`.
3. Add a `_dbcs` definition to `encodings/dbcs-data.ts` as a named export, pointing `table` to the new file, and list it with its aliases in the default export.
4. Add tests: round trips, invalid sequences and streaming one byte per chunk.

## Adding a stateful or other encoding

An encoding that doesn't reduce to a byte-to-character table, such as UTF-7 or ISO-2022-JP, needs its own codec. Start from `encodings/internal.ts`, `encodings/utf7.ts` or `encodings/iso2022jp.ts`; the interface it implements is in [Codec interface](./encoding-packages.md#codec-interface). Register it in `encodings/index.ts`, add its module to `codecModules` in `generation/gen-codecs.ts`, and test it on both backends.

Keep a codec module free of code that runs on import, such as loops, `new TextDecoder()` or calls that build lookup tables: bundlers can't prove it has no side effects, so it would stay in every `iconv-lite/codecs` bundle. Build such values on first use instead, as `getB64Value()` in `encodings/vlq-runs.ts` does.

## Exporting it from `iconv-lite/codecs`

Every built-in encoding is also a codec of `iconv-lite/codecs`. After any change to the registry, run `npm run generate`, or only `node generation/gen-codecs.ts`, which rewrites `lib/index-codecs.ts`; `test/codecs.test.ts` fails until you do. The generator finds each definition by identity, so it must be a named export of its data file. A codec is exported under its registry key; when the WHATWG name differs, as for `big5hkscs` exported as `big5`, add the name to `exportNames` in the generator and to `keys` in the test.

## Table formats

Each file in `encodings/tables/` exports a function that builds its table on first use and caches it, so importing iconv-lite stays cheap. A `_dbcs` definition's `table` returns one table or an array of tables, applied in order. A table uses one of three formats.

### VLQ runs

Full tables such as `cp950`, `shiftjis` and `jis0212` are a single string, decoded by `forEachVlqRun()` in `encodings/vlq-runs.ts`:

```text
<first Unicode>.<first DBCS code>.<Unicode gaps>.<run lengths>.<DBCS gaps>
```

A run is a range of consecutive DBCS codes that map to consecutive code points. Each number is zig-zag encoded and written in base64 digits of 5 bits plus a continuation bit. `generateVlqTable()` in `generation/utils.ts` writes the format.

### Derived runs

`cp936` and `cp949` are functions that receive the codec's `addRun` callback. Each passes a VLQ payload to `forEachDerivedRun()`, which writes its runs and then computes a region the payload leaves out:

- In `cp936`, GBK/3 and GBK/4 hold the ideographs U+4E00–U+9FA5 that GB2312 lacks, in Unicode order.
- In `cp949`, the Unified Hangul Code extension holds the syllables U+AC00–U+D7A3 that KS X 1001 lacks, in Unicode order.

Each code in the region takes the next code point that the payload doesn't map. This saves about 4.7 kB of Brotli-compressed data. `writeDerivedVlqTable()` in `generation/utils.ts` writes these tables, and fails if the derived table differs from the source mapping.

### Chunks

Small tables, such as `big5-added` and `gbk-added`, are a JSON-like array of chunks. Each chunk is a continuous range of the mapping from DBCS codes to Unicode:

```js
["a140", "", 62] // From gbk-added: a140 → U+E4C6, then 62 more codes → U+E4C7…U+E504.
```

- The first element is the hexadecimal DBCS code where the chunk starts.
- A string gives the characters for the next DBCS codes, one per code.
- A number gives the length of a run of incrementing code points, continuing from the last character of the previous string.

The format is easy to read and check by eye. `generateTable()` in `generation/utils.ts` writes it.

## Extending a built-in table

To add mappings to an existing double-byte encoding, such as Big5 with private-use characters, register a new `_dbcs` encoding whose `table` returns the built-in table followed by your chunks. The built-in tables are importable from `iconv-lite/encodings/tables/*.js`:

```js
import iconv from "iconv-lite"
import cp950 from "iconv-lite/encodings/tables/cp950.js"

const privateUse = [
  ["fa40", "", 62],
  ["faa1", "", 93]
]

iconv.addEncoding({
  big5pua: {
    type: "_dbcs",
    table: () => [cp950(), privateUse],
    // Two codes decode to the same character; encode it as the second one.
    encodeSkipVals: [0xa2cc, 0xa2ce]
  }
})

const text = iconv.decode(Buffer.from("fa40a2cc", "hex"), "big5pua") // "十"
```
