# Migration

To move from 0.7 to 1.0, most applications only need Node.js 20 and a look at the labels they use. The changes that raise no error are the ones to check first: some labels now convert to different characters or bytes.

## Checklist

1. **Run Node.js 20 or later**. To load the package with `require()`, run 20.19 or later, or 22.12 or later ([Loading the package](#loading-the-package)).
2. **Search for the labels in [Changed encodings](#changed-encodings)**, mainly `latin1`, `ascii`, `gb2312` and `utf-16`.
3. **Pass bytes to `decode()` and strings to `encode()`** ([Input types](#input-types)).
4. **Replace the [removed API](#removed-api)**: `toEncoding()`, `fromEncoding()`, default characters, `enableStreamingAPI()` and imports from `iconv-lite/lib`.
5. **In browsers, expect `Uint8Array`** instead of `Buffer` ([Browsers](#browsers)).
6. **In TypeScript, import the types by name** ([TypeScript](#typescript)).

## Loading the package

iconv-lite is now an ES module. The default export has the whole API, and the functions are also named exports:

```js
import iconv from "iconv-lite"
import { encode, decode } from "iconv-lite"
```

In CommonJS, it depends on the Node.js version:

| Node.js | `require("iconv-lite")` | `await import("iconv-lite")` |
| --- | --- | --- |
| 20.19 or later in Node.js 20, 22.12 or later | Works | Works |
| 20.0 to 20.18, 21, 22.0 to 22.11 | Throws `ERR_REQUIRE_ESM` | Works |

Add `.default` to `require()`: without it you get only the functions, not properties such as `supportsStreams`.

```js
const iconv = require("iconv-lite").default
```

## Input types

`decode()` accepted strings with a warning. It now throws a `TypeError`, because a string has already been decoded, often with the wrong encoding. Pass the original bytes ([why](./working-with-encodings.md#use-bytes-when-decoding)).

`encode()` converted other values to strings. It now throws a `TypeError` for anything but a string:

| Call | 0.7 | 1.0 |
| --- | --- | --- |
| `decode("abc", "utf8")` | `"abc"`, with a warning | `TypeError` |
| `encode(undefined, "utf8")`, `encode(null, "utf8")` | Empty buffer | `TypeError` |
| `encode(12, "utf8")` | `"12"` as bytes | `TypeError` |

To keep the old result, convert the value first: `iconv.encode(String(value || ""), "utf8")`.

An unknown label now throws a `RangeError`, which is still an `Error`. The message is the same.

## Changed encodings

Every label of 0.7 still works, but these follow the [Encoding Standard](https://encoding.spec.whatwg.org/) now, as browsers do. **Nothing throws, so check them by hand.** The last column gives the 0.7 mappings:

| Label | 1.0 uses | Example | For the 0.7 mappings, use |
| --- | --- | --- | --- |
| `latin1`, `iso-8859-1` | Windows-1252 | Byte `80` decodes to `€`, not U+0080 | `cp28591` |
| `ascii`, `us-ascii` | Windows-1252 | `é` encodes to `E9`, not `?` | `strict-ascii` |
| `latin5`, `iso-8859-9` | Windows-1254 | Byte `80` decodes to `€`, not U+0080 | `cp28599` |
| `iso-8859-11` | Windows-874 | Byte `80` decodes to `€`, not U+0080 | `cp28601` |
| `tis-620` | Windows-874 | Byte `80` decodes to `€`, not `�` | No equivalent |
| `gb2312`, `gb_2312-80`, `csgb2312` | GBK | `⺁` encodes to `FE 50`, not `?` | `cp936` |
| `chinese` | GBK | `€` encodes to `80`, not `A2 E3` | `gb18030` |
| `koi8-u` | KOI8-RU | Byte `AE` decodes to `ў`, not `╝` | `cp21866` |
| `macintosh` | The standard's table | Byte `DB` decodes to `€`, not `¤` | `macroman` |

If you used `latin1` to turn bytes into a string and back, use `cp28591` or `binary`. They differ on characters above U+00FF: `cp28591` encodes them to `?`, and `binary` throws a `TypeError`.

### UTF-16

`utf-16` no longer guesses the byte order when decoding: it is always UTF-16LE, even after a UTF-16BE BOM. For big-endian input, use `utf-16be`:

```js
const bytes = Uint8Array.of(0xFE, 0xFF, 0x00, 0x41)

iconv.decode(bytes, "utf-16")   // 0.7: "A"   1.0: "\uFFFE\u4100"
iconv.decode(bytes, "utf-16be") // "A" in both
```

If your input can be in either order, check the BOM yourself:

```js
const label = bytes[0] === 0xFE && bytes[1] === 0xFF ? "utf-16be" : "utf-16le"
iconv.decode(bytes, label)
```

Encoding still writes little-endian bytes with a BOM.

### Encoding to bytes

These encoders write different bytes for some characters. Most only matter if you compare bytes, hashes or snapshots, or if the text has characters that now encode to `?`.

| Encoding | Change |
| --- | --- |
| Single-byte encodings | An emoji encodes to one `?`, not two |
| Big5 | 3,837 Hong Kong characters, such as `À`, encode to `?` |
| EUC-JP | 5,786 rare characters, such as `¡`, encode to `?`. Some others use a shorter code: `～` is `A1 C1`, not `8F A2 B7` |
| CP950 | `═`, `╞`, `╪`, `╡`, `十` and `卅` use the codes Windows writes |
| Shift_JIS, EUC-JP | `−` (U+2212) encodes to `81 7C` and `A1 DD` |
| GBK, GB18030 | 18 characters, such as `龴`, use their two-byte codes |
| ARMSCII-8 | `(`, `)`, `,`, `-` and `.` encode as ASCII |
| UTF-7 | Punctuation such as `!` and `"` stays as ASCII |
| UTF-16, UTF-32 | An unpaired surrogate encodes to U+FFFD |

Characters that now encode to `?` still decode. To find or replace them, use [`invalidCharHandler`](./options.md#invalidcharhandlerchar-index). To encode those of Big5 and EUC-JP as before, use [`encodeLegacyChars`](./options.md#encodelegacychars).

### Hex and Base64

`encode(text, "hex")` and `encode(text, "base64")` skipped invalid characters or stopped at them. They now throw a `TypeError`. Base64 still ignores spaces and line breaks, but no longer accepts the base64url characters `-` and `_`. To accept other characters, use [`invalidCharHandler`](./options.md#hex-and-base64):

```js
const invalidCharHandler = char => ({ "-": "+", _: "/" })[char]
iconv.encode(base64url, "base64", { invalidCharHandler })
```

### Binary

`encode(text, "binary")` kept only the low byte of characters above U+00FF. It now throws a `TypeError`. If you need the old bytes on Node.js, use `Buffer.from(text, "latin1")`. To replace those characters, use [`invalidCharHandler`](./options.md#invalidcharhandlerchar-index).

### Decoding invalid or unusual input

- **Input types**: `decode()` and `getDecoder().write()` accept any `ArrayBuffer` or view, and throw a `TypeError` for anything else. Plain arrays worked in some encodings; wrap them: `Uint8Array.from(array)`.
- **Windows code pages** (874 and 1250–1258): unassigned bytes from `80` to `9F` decode to control characters instead of `�`. For example, `81` in Windows-1252 decodes to U+0081.
- **Double-byte encodings**, such as Shift_JIS and GBK: an invalid pair counts as one error, so the text after it is no longer misread. `81 E9 41 42` in Shift_JIS decodes to `�AB`, not `�顴B`.
- **UTF-16, UTF-32 and UTF-7**: invalid input decodes to `�`. Before, it could pass through or disappear.

## Removed API

| 0.7 | 1.0 |
| --- | --- |
| `iconv.toEncoding()`, `iconv.fromEncoding()` | `iconv.encode()`, `iconv.decode()` |
| `iconv.defaultCharSingleByte = "!"` | `encode(text, label, { defaultCharByte: 0x21 })` |
| `iconv.defaultCharUnicode = "?"` | `decode(bytes, label, { defaultCharUnicode: "?" })` |
| `iconv.skipDecodeWarning` | Delete it: strings now throw |
| `iconv.enableStreamingAPI(stream)` | Delete it in Node.js. In browsers, use Web Streams |
| Adding encodings to `iconv.encodings` | [`iconv.addEncoding()`](./encoding-packages.md) |
| `iconv-lite/encodings`, to load the encodings early | Delete it: `iconv-lite` loads them |
| `iconv-lite/encodings`, to list the encodings | `iconv.getEncodings()` |
| `iconv-lite/encodings/tables/*`, to extend an encoding | [`extraChars` in `addEncoding()`](./encoding-packages.md#extending-a-double-byte-encoding) |
| Other files in `iconv-lite/encodings/` | Not available: import from `iconv-lite` or `iconv-lite/codecs` |
| `iconv-lite/lib/*` | Not available: import from `iconv-lite` |

**Assigning `defaultCharSingleByte` or `defaultCharUnicode` doesn't throw, but has no effect.** Search your code for both names.

### Incremental encoders

If you use `getEncoder()` directly, always write the bytes that `end()` returns. Single-byte and UTF-16 encoders now hold half of a surrogate pair until the next `write()` or `end()`.

## Browsers

Bundlers now pick a build that returns `Uint8Array` and needs no `Buffer` polyfill. Replace `Buffer` methods on the result of `encode()`:

```js
const bytes = iconv.encode("Olá", "windows-1252")

bytes.toString("hex") // 0.7: "4f6ce1"   1.0 in browsers: "79,108,225"
Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("") // "4f6ce1" in both
```

`encodeStream()` and `decodeStream()` exist only in Node.js. In browsers, use [`encodeWebStream()` and `decodeWebStream()`](./streaming.md#web-streams).

If you know which encodings you need, [`iconv-lite/codecs`](./browsers-and-bundles.md#smaller-bundles) makes the bundle much smaller.

## TypeScript

The types are named exports, no longer members of an `iconv` namespace:

```ts
// 0.7
import iconv from "iconv-lite"
const options: iconv.DecodeOptions = { stripBOM: false }

// 1.0
import iconv, { type DecodeOptions } from "iconv-lite"
const options: DecodeOptions = { stripBOM: false }
```

- **`encode()` can return `null`** when you pass it an `EncodeOptions` value, because `invalidCharHandler` can cancel the conversion. Check for `null`, or leave out the options if you don't need them.
- **`import iconv = require("iconv-lite")`** needs `"module": "nodenext"`. With `node16`, use `import` from an ES module.
