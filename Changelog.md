## Unreleased

### 🐞 Bug fixes

- Keep a surrogate pair together when two writes to a UTF-7 encoder or encoder stream split it. Each half was written in its own Base64 run: `"😀"` encoded to `+2D0-+3gA-`, which glibc rejects and Python decodes to two unpaired surrogates. It now encodes to `+2D3eAA-`, as `encode()` does. The encoder keeps a trailing high surrogate until the next nonempty write or `end()`, so also use the bytes that `end()` returns.

## 1.1.0

### 🚀 Improvements

- Add the `encodeLegacyChars` option to `encode()`, `getEncoder()` and encoder streams, for editors and other programs that write back the text they read. The Encoding Standard decodes some characters of Big5, EUC-JP, GBK and Shift_JIS that it never encodes, so `À` read from a Big5 file (`88 59`) was saved as `?`. With the option, these characters keep an encoding, and halfwidth katakana stay halfwidth in ISO-2022-JP. The default doesn't change.

## 1.0.0

This is the first stable release of 1.0. To move from 0.7, follow the [migration guide](https://github.com/pillarjs/iconv-lite/blob/HEAD/docs/migration.md). The entries below list what changed since 1.0.0-beta.4; the alpha and beta sections list the rest.

### ⚠️ Breaking changes

- Reject invalid hex and Base64 text in `encode()` and encoder streams. Corrupt input used to lose data without an error: `encode("4142zz43", "hex")` returned only `41 42`, and Base64 skipped unknown characters. Base64 now follows the WHATWG [forgiving-base64](https://infra.spec.whatwg.org/#forgiving-base64-decode) rules, like `atob()`: it still ignores ASCII whitespace, such as the line breaks of a MIME body, and may omit its padding. Hex follows [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648#section-8). Any other character throws a `TypeError`, and so does incomplete input, such as an odd number of hex digits. `invalidCharHandler` now works with both encodings: for example, map `-` and `_` to `+` and `/` for base64url. Encoder streams also join hex digits split between chunks, which were lost. The check makes `encode(text, "base64")` up to about 1.3x slower on Node.js, and on the Web backend for text of a few characters. Text with line breaks takes longer on Node.js, about 17 µs instead of 7 µs for a 66 kB MIME body, but is about 13x faster on the Web backend. See [#231](https://github.com/pillarjs/iconv-lite/issues/231).

- Reject characters above U+00FF when encoding to `binary`. They used to lose data without an error: `encode("€", "binary")` returned `AC`, the low byte of U+20AC. They now throw a `TypeError`, since [isomorphic encode](https://infra.spec.whatwg.org/#isomorphic-encode) is only defined up to U+00FF. To replace them, use `invalidCharHandler`. The check adds about 10 ns per call. On Node.js, long text that V8 stores as two bytes per character takes up to 6x longer, about 25 µs instead of 4.5 µs for 65,536 characters.

- Throw a `TypeError` when `decode()` or the `write()` of a decoder from `getDecoder()` gets something other than an `ArrayBuffer` or a view, as `TextDecoder` does. Plain arrays such as `[0x61]` worked in some encodings and failed in others; use `Uint8Array.from(array)`. Views with wider elements, such as `Uint16Array`, now decode their bytes in every encoding.

- Start over when a decoder from `getDecoder()` throws with `fatal`, as the Encoding Standard [now requires](https://github.com/whatwg/encoding/pull/369) of `TextDecoder`. The next `write()` decodes only its own bytes and handles a BOM again. Before, each encoding behaved differently: GBK, EUC-JP and other multibyte decoders kept the unread bytes of the failed chunk, ISO-2022-JP stayed in its character set, and UTF-32 could misread or reject everything that followed. For example, after `FF 42 81` failed in GBK, writing `41 42` returned `B丄B`; it now returns `AB`. To keep the text around an error, decode without `fatal`. `decode()` and streams are unaffected.

- Stop exporting `iconv-lite/encodings/*.js`. These files are now internal, so they can change without breaking applications. Importing `iconv-lite` already loads every encoding. To list them, use `getEncodings()`; to import only some, use `iconv-lite/codecs`; to extend a double-byte encoding, use the new `extraChars` option of `addEncoding()`.

- Remove `toEncoding()` and `fromEncoding()`, the original names of `encode()` and `decode()`. They were undocumented aliases of the same functions, so rename the calls: the arguments and results are the same.

- Stop encoding Big5 characters to Hong Kong Supplementary Character Set (HKSCS) codes with a lead byte below `A1`, as the Encoding Standard requires. The 3,837 characters that exist only there, such as `À` (`88 59`) and the sequence `Ê̄` (`88 62`), now encode as `?` or reach `invalidCharHandler`. Browsers and other WHATWG encoders already reject them. Decoding is unchanged, and HKSCS codes with a lead byte from `A1` up, such as `FA 40` (`𠕇`), still encode.

- Stop encoding EUC-JP characters to three-byte JIS X 0212 codes, as the Encoding Standard requires: its EUC-JP encoder uses only JIS X 0208. The 5,786 characters that exist only in JIS X 0212, such as `¡` (`8F A2 C2`) and `˘` (`8F A2 AF`), now encode as `?` or reach `invalidCharHandler`. Browsers already reject them. Decoding is unchanged, and the encoder's lookup table shrinks from about 100 KB to 50 KB.

- Encode `═`, `╞`, `╪`, `╡`, `十` and `卅` in CP950 to the codes that Windows and the Encoding Standard's Big5 encoder use: `F9 F9`, `F9 E9`, `F9 EA`, `F9 EB`, `A4 51` and `A4 CA`. They encoded to the duplicates `A2 A4`–`A2 A7`, `A2 CC` and `A2 CE`. Decoding is unchanged and still accepts both.

- Encode `(`, `)`, `,`, `-` and `.` in ARMSCII-8 as ASCII bytes, as glibc does. They encoded to the duplicates `A5`, `A4`, `AB`, `AC` and `A9`, as in GNU libiconv, so plain ASCII text did not stay ASCII. Decoding is unchanged. Custom single-byte tables follow the same rule: a byte that decodes to itself wins over its duplicates.

- Replace unpaired surrogates with U+FFFD when encoding UTF-16LE, UTF-16BE and UTF-16, as `TextEncoder` does for UTF-8. `"a\ud800b"` encoded to `61 00 00 d8 62 00`, which is not valid UTF-16; it now encodes to `61 00 fd ff 62 00`. `invalidCharHandler` also receives these characters. Incremental encoders keep a trailing high surrogate until the next nonempty write or `end()`, so also use the bytes that `end()` returns. Well-formed text encodes as before.

- Decode `utf-16` input as UTF-16LE, as the Encoding Standard requires, instead of guessing its byte order. The guess counted zero bytes, so it misread valid UTF-16LE text with characters such as `一` (U+4E00) or the ideographic space (U+3000): `　一倀` decoded to `0NP`. A UTF-16BE BOM no longer switches to UTF-16BE either: `FE FF 00 41` decoded to `A` and now decodes to `\uFFFE\u4100`, as `TextDecoder` does. For UTF-16BE, use `utf-16be` or pass `defaultEncoding: "utf-16be"`. Streams also return text from the second byte instead of waiting for 16. Input without a BOM decodes about 3–11x faster from 8 to 1,000 characters.

### 🚀 Improvements

- Decode an `ArrayBuffer`, a `SharedArrayBuffer` or any view of one with `decode()` and `getDecoder()`, as `TextDecoder` does. For example, `iconv.decode(await response.arrayBuffer(), "win1252")` needs no `new Uint8Array()`. Before, the result depended on the encoding: UTF-8 worked, Windows-1252 returned wrong text without an error, and GBK threw a `RangeError`.

- Support Node.js 20. The minimum was Node.js 22, although every encoding already gave the same output on Node.js 20. `require("iconv-lite")` works from Node.js 20.19 in that release line; use `import()` in earlier versions.

- Extend a double-byte encoding with your own characters through `extraChars` in `addEncoding()`. For example, `{ big5pua: { type: "cp950", extraChars: [["fa40", "\uE000", 62]] } }` adds private-use characters to CP950. Before, you had to import its table and copy its other settings.

- Speed up `invalidCharHandler` in UTF-8, UTF-16, UTF-32 and `binary` about 5–9x for text with few or no invalid characters. Short UTF-32 text gains about 2x on the Web backend. Valid text between two invalid characters is now copied whole instead of character by character. `binary` text made only of invalid characters takes about 1.4x longer.

- Parse longer hex and Base64 text faster on the Web backend, where `Uint8Array.fromHex()` and `Uint8Array.fromBase64()` exist. Base64 encodes about 1.7x faster at 256 characters and 7x at 65,536, and hex about 1.3x and 1.8x. A regular expression checked the text before the native methods, which already validate it.

- Add `iconv-lite/codecs`, which exports one codec per built-in encoding, such as `codecs.gbk.decode(bytes)` and `codecs.utf8.encode(text)`. With Rollup, rolldown and Vite production builds, an application bundles only the codecs it imports: about 3.4 kB for UTF-8, 4.9 kB for Windows-1252 and 21 kB for GBK, instead of 85 kB for `iconv-lite/web`, minified and Brotli-compressed. These bundles leave out `iconv-lite`'s encoding registry and label cache. esbuild can't drop unused codecs, so it bundles all of them, about 300 kB minified.

- Add `getEncodings()`, which lists the supported encodings, for example to offer them in a menu. Each one appears once, by its name in iconv-lite, such as `windows1252`, without aliases. Encodings added with `addEncoding()` are included. Fixes [#289](https://github.com/pillarjs/iconv-lite/issues/289).

- Shrink the published package from 465 kB to 444 kB unpacked, even with `iconv-lite/codecs` added, and `iconv-lite/web` from 88.5 kB to 85.2 kB after Brotli compression. The GBK, GB18030 and EUC-KR tables now compute the ideographs and Hangul syllables they hold in Unicode order instead of storing them. Type declarations no longer describe internal encoder and decoder classes: the `createEncoder()` and `createDecoder()` methods of built-in codecs return the public `EncoderStream` and `DecoderStream` types. Conversion output is unchanged.

- Declare `"sideEffects": false`, so bundlers drop the modules an application doesn't use.

- Speed up UTF-7 and UTF-7-IMAP for short text, their main use. On Node.js, 6–12 characters encode about 4–14x faster, because output uses pooled buffers and UTF-7-IMAP no longer joins two results. Input shorter than 64 bytes decodes about 1.2–1.6x faster on both backends. Output buffers also reserve less memory: at most 3 bytes per character in UTF-7 and 4 in UTF-7-IMAP, instead of 5.

- Decode short text much faster on both backends. With single-byte, double-byte and EUC-JP codecs, text of 33–63 characters decodes about 4–11x faster. Double-byte and Japanese text gains from about 17 characters. These decoders, and ISO-2022-JP at about 2–3x, now share one buffer instead of allocating an `ArrayBuffer` per call.

- Decode longer ASCII text about 5–8x faster on the Web backend with single-byte, double-byte and EUC-JP codecs. The check for non-ASCII bytes now reads four at a time, and checked text goes through the native UTF-8 decoder.

- Speed up UTF-32. Long text without emoji decodes about 1.6–2.2x faster on both backends and encodes about 1.8–3.6x faster on Node.js, through native copies and UTF-16 conversion. Six characters encode about 1.4–1.5x faster on Node.js and 11–16x faster on the Web backend, where short output no longer allocates its own `ArrayBuffer`. They also decode about 4x faster with the `utf-32` label, which no longer copies complete input to detect its byte order.

- Decode UTF-16LE and UTF-16BE about 3–4.5x faster on the Web backend for up to 48 characters, and about 1.4–1.5x faster at 1,000. Calls now share a `TextDecoder` instead of each creating one.

- Speed up UTF-16 encoding of short text. On the Web backend, UTF-16LE encodes about 4–5x faster up to 12 characters, 1.4–2.8x faster from 33 to 64, and 1.3x faster at 1,000. On Node.js, up to 9 characters encode about 1.1–1.5x faster in both byte orders. The new check for unpaired surrogates slows down longer non-ASCII text on Node.js, up to about 2x.

- Encode text faster in GBK, GB18030, Big5, EUC-KR, Shift_JIS and EUC-JP. On Node.js, ASCII text encodes about 1.1–1.6x faster from 24 to 128 characters and about 2x faster at 1,000, and other text about 1.2–1.5x faster at 5,000. On the Web backend, output of up to 64 bytes no longer allocates an oversized `ArrayBuffer`: GBK text of 24–48 characters with ASCII encodes about 3–5x faster. Chinese and Japanese text of 5,000 characters encodes about 1.2–1.3x faster there, and Korean text with spaces is unchanged.

- Encode text faster in single-byte encodings such as Windows-1251. On Node.js, Cyrillic text encodes about 1.2–1.4x faster from 1,000 characters, and text with `?` or unmapped characters about 1.2–1.9x faster from 100. ASCII text encodes about 1.6–4.5x faster on Node.js from 100 characters, and about 2.8–3.8x faster on the Web backend from 5,000.

- Decode ISO-2022-JP and EUC-JP faster on both backends. Long Japanese text decodes about 3–4.5x faster in ISO-2022-JP and 1.3–1.6x in EUC-JP, or 1.7–2.2x in EUC-JP with half-width katakana or JIS X 0212 characters. Plain ASCII in ISO-2022-JP, common in email, decodes about 17x faster on Node.js and 5x on the Web backend at 5,000 characters.

- Support `fatal` in UTF-7 and UTF-7-IMAP. The option was ignored, so ill-formed input such as `abc+` or a non-ASCII byte decoded to `�` without an error; it now throws a `TypeError`. With `fatal`, unpaired surrogates throw too, as in UTF-16; without it they still pass through.

### 🐞 Bug fixes

- Throw a `RangeError` instead of a plain `Error` for an unknown encoding label, as `TextDecoder` does, so code can tell it apart from other errors, such as the `TypeError` for invalid input. The message is unchanged, and `instanceof Error` checks still work.

- Throw a `TypeError` on invalid CESU-8 input when `fatal` is set, as the documentation says. The CESU-8 decoder ignored the option and returned `U+FFFD`, so `fatal` could not detect corrupt input. A truncated character at the end throws from `end()`. Valid input, including the Modified UTF-8 NUL (`C0 80`) and surrogate pairs, decodes as before.

- Pass `"\uFFFD"` to `invalidCharHandler` for the control characters SO, SI and ESC in ISO-2022-JP, as the Encoding Standard reports these errors. A handler that writes HTML character references, as browsers do in forms and URLs, now gives `&#65533;` instead of `&#14;`. Output without a handler is unchanged.

- Accept the same chunks in Web Streams as `TextDecoderStream` and `TextEncoderStream`. `decodeWebStream()` rejected an `ArrayBuffer`, `SharedArrayBuffer`, `DataView` or any view other than `Uint8Array`; it now decodes them, and a detached buffer as no bytes. `encodeWebStream()` rejected chunks that are not strings; it now encodes their string conversion, so `42` encodes as `"42"`.

- Fix Base64 input with line breaks, such as MIME bodies wrapped at 76 characters. `encode(text, "base64")` could drop the last bytes, and encoder streams could also corrupt every byte after a chunk boundary, because the line breaks counted towards each group of four characters. The output no longer depends on where they fall between chunks.

- Keep the text before a dangling Base64 character when decoding UTF-7 and UTF-7-IMAP. A run such as `+AGEAYgBjA-`, with one character too many, decoded to a single `�` and lost the whole run; it now decodes to `abc�`, however the input is split into chunks.

- Replace a shift character (`+` in UTF-7, `&` in UTF-7-IMAP) at the end of the input with `�`, as the decoder already did before any other invalid character. `abc+` decoded to `abc` with no sign of the error.

- Strip the BOM of every text when a decoder from `getDecoder()` is reused after `end()`, as `TextDecoder` does. Only the first BOM was stripped, so decoding `EF BB BF 41` twice returned `A` and then `\uFEFFA`. The `utf-32` decoder also detects the byte order of each text again: a UTF-32BE text after a UTF-32LE one decoded to `�`. `decode()` and streams were not affected.

## 1.0.0-beta.4

### 🚀 Improvements

- Speed up the double-byte codecs (Shift_JIS, GBK, GB18030, Big5 and EUC-KR) on both backends: long CJK text encodes about 1.4–2.8x and decodes about 1.8–2.9x faster. Characters and byte pairs with a one- or two-byte mapping now take a tight loop over flat typed-array tables; everything else keeps the previous path. GB18030 four-byte characters also encode about 1.6–2.7x faster in long text. Each codec in use takes up to about 250 KB more memory.

- Speed up short inputs on the Web backend about 1.8–4x for single-byte, double-byte, EUC-JP and ISO-2022-JP codecs. Output arrays of up to 64 bytes no longer allocate their own `ArrayBuffer`, and up to 32 decoded characters become a string without `TextDecoder`. As on Node, such short decoded output keeps a lone surrogate instead of replacing it with U+FFFD; no built-in codec produces one there.

- Speed up UTF-32 encoding and decoding, about 4–6x for short input in Node.js. Decoders share one buffer for the decoded characters instead of allocating one per call, encoders use the backend's pooled output, and big-endian input and output are byte-swapped one code point at a time.

### 🐞 Bug fixes

- Fix custom double-byte tables registered with `addEncoding()` that map one code to three or more characters. Decoding dropped characters. Encoding matched such sequences by their first character only, so `ááã` encoded as the code for `áâã`, and a shorter sequence could erase a longer one that starts with it. Encoders also dropped an unfinished sequence prefix, such as `áâ` followed by another character, and the character after a sequence start without its own code; they now encode each character of the prefix on its own. Built-in encodings are unchanged.

## 1.0.0-beta.3

### 🚀 Improvements

- Decode UTF-16LE and UTF-16BE natively on Node when the input is whole code units, about 2–5x faster. The output is unchanged, including U+FFFD for lone surrogates and the `fatal` option. Other input, and the Web backend, use `TextDecoder`, which is now created only when needed. Backends can provide the new optional `decodeUtf16()` method.

- Decode runs of 64 or more ASCII bytes natively in ASCII-compatible single-byte codecs, such as windows-1252 and windows-1251. Codecs that remap ASCII bytes, such as ISO646-JP, keep using their tables.

- Add an optional complete-input `encode()` to encoder streams, which `iconv.encode()` uses instead of `write()` and `end()`. Single-byte codecs implement it.

- Keep `Iconv` instances out of V8's slow dictionary mode. `setBackend()` deleted and recreated an own `backend` property, which slowed every call that reads instance state, such as `getCodec()` and `getEncoder()`. The backend now lives in a private field behind a `backend` accessor.

- Initialize small pooled Node.js output buffers with `TypedArray#fill`, which skips `Buffer#fill`'s argument handling.

- Speed up single-byte encoding, such as windows-1251, KOI8-R and windows-1252. ASCII-compatible codecs encode runs of 64 or more ASCII characters natively, and other characters take a tighter table loop that still emits one replacement per surrogate pair.

- Return fully written encoder output in Node.js as is, instead of creating another `Buffer` view over it.

- Cache resolved encoding labels per instance, so repeated labels that need normalization, such as `windows-1251` or `Shift_JIS`, are no longer lowercased and stripped on every call. Replacing `_codecDataCache`, calling `setBackend()` or `addEncoding()` still takes effect.

## 1.0.0-beta.2

### ⚠️ Breaking changes

- Prefer JIS X 0208 when encoding EUC-JP characters also present in JIS X 0212: for example, U+FF5E now encodes as `A1 C1` instead of `8F A2 B7`, and U+2116 as `AD E2` instead of `8F A2 F1`. JIS X 0212-only characters remain supported, and decoding is unchanged. Addresses [#145](https://github.com/pillarjs/iconv-lite/issues/145).

- Resolve the WHATWG GBK labels `gb2312`, `gb_2312`, `gb_2312-80`, `csgb2312`, `csiso58gb231280` and `chinese` to GBK.

    The GB2312 labels used the smaller CP936 table, so GBK-only codes such as `FE 50` (`⺁`), `A1 40` and GB18030 four-byte sequences decoded to `U+FFFD`, and those characters encoded as `?`. `chinese` used the GB18030 encoder, so `€` encoded as `A2 E3` and unencodable characters as four-byte codes instead of `80` and `?`. Explicit `cp936`, `windows-936`, `ms936`, `936`, `euc-cn` and `gb2312-1980` keep the CP936 table.

### 🚀 Improvements

- Speed up UTF-16 encoding in Node.js with native UTF-16LE conversion and an in-place byte swap for UTF-16BE, preserving lone surrogates and the Web fallback.

- Speed up short conversions by pooling and fully initializing small Node.js byte buffers, and reusing cached canonical encoding labels without repeating normalization.

- Reduce temporary allocations when loading VLQ mapping tables by reading compressed columns directly. EUC-JP encoders store only populated Unicode blocks instead of allocating a table for the entire BMP.

- Reduce package size by sharing Shift_JIS's compressed JIS X 0208 mappings with EUC-JP and ISO-2022-JP, and storing only JIS X 0212 separately in VLQ format. Dedicated EUC-JP conversion loops preserve existing mappings, streaming, fatal mode and replacement options, and decode complete JIS X 0208 pairs directly without buffering a lead byte.

- Speed up long ASCII blocks and prefixes in ASCII-compatible multibyte codecs, including GBK, GB18030, Shift_JIS and Big5. Node.js uses native ASCII detection when decoding complete ASCII blocks; Web retains a JavaScript fallback. Incremental conversion and custom table mappings are preserved.

- Add `strict-ascii` as a readable alias for 7-bit ASCII (`cp20127`). Addresses [#468](https://github.com/pillarjs/iconv-lite/issues/468).

- Speed up short decoded output in Node.js by allocating character arrays directly and converting buffers of up to 32 UTF-16 code units with `String.fromCharCode`. Larger buffers retain native UCS-2 conversion.

### 🐞 Bug fixes

- Encode U+2212 MINUS SIGN as `A1 DD` in EUC-JP, following the WHATWG substitution to U+FF0D instead of replacing it with `?`.

- Encode the 18 private-use characters in the WHATWG gb18030 encoder table, such as U+E78D, with their two-byte codes in GBK instead of `?`. The GBK encoder is the gb18030 encoder with the GBK flag set, so it uses the same table.
- Encode U+2212 MINUS SIGN in Shift_JIS as U+FF0D FULLWIDTH HYPHEN-MINUS (`81 7C`) instead of `?`, as the WHATWG Shift_JIS encoder and the ISO-2022-JP encoder here already do.

## 1.0.0-beta.1

### ⚠️ Breaking changes

- Emit one replacement byte per unencodable Unicode code point in single-byte encoders. Fixes [#368](https://github.com/pillarjs/iconv-lite/issues/368).

    Supplementary characters such as `🙂` now encode as `?` instead of `??`, including with `defaultCharByte` or a handler that keeps the default replacement. Incremental encoders buffer a trailing high surrogate until the next nonempty write or `end()`, so pairs split between chunks also produce one replacement.

- Remove the public `iconv.defaultCharSingleByte` and `iconv.defaultCharUnicode` properties.

    Use the per-conversion `defaultCharByte` and `defaultCharUnicode` options instead.

- Align KOI8-U, Macintosh and x-mac-cyrillic web labels with the WHATWG indexes.

    `koi8-u` now uses the KOI8-RU mappings for `AE` / `BE` (`ў` / `Ў`). Macintosh labels decode `BD` as Greek omega (`U+03A9`), `DB` as `€`, and `F0` as the Apple private-use character (`U+F8FF`). `x-mac-cyrillic` and `x-mac-ukrainian` map `A2` / `B6` to `Ґ` / `ґ` and `FF` to `€`. Encoding uses the same tables without Unicode normalization. Explicit KOI8-U code pages (`21866`, `cp21866`, `ibm1168`) and legacy `macroman`, `maccyrillic`, `macukraine`, `10000` and `10007` retain their original mappings.

- Reject encoding labels containing non-ASCII characters instead of stripping them or folding them into ASCII (for example, the Kelvin sign in `Koi8-r`). Surrounding ASCII whitespace and case-insensitive ASCII matching remain supported.

- Resolve legacy ASCII, Latin-1, Latin-5 and Thai labels to their WHATWG Windows encodings.

    `ascii` and `iso-8859-1` (including `us-ascii` and `latin1`) now use Windows-1252. `iso-8859-9` and `latin5` use Windows-1254; `iso-8859-11` and `tis-620` use Windows-874. This applies to encoding, decoding, handlers, fatal mode and streams. For example, byte `80` decodes to `€` with `ascii` or `latin1`, and encoding `€` produces `80`. Explicit ISO code pages `28591`, `28599` and `28601` (including their `cp` forms) retain their original tables; `cp367` and `ibm367` retain 7-bit ASCII. Use `binary` for byte-preserving Latin-1 conversion.

### 🚀 Improvements

- Add `x-user-defined` encoding and decoding following the WHATWG Encoding Standard.

    ASCII is preserved and bytes `80`–`FF` map to `U+F780`–`U+F7FF`. The codec supports incremental conversions, Node and Web Streams, configurable encoding replacements and handlers. Every byte is valid, including in fatal decoding mode.

- Support `{ fatal: true }` in table-based multibyte decoders, including Big5, Shift_JIS, EUC-JP, EUC-KR, GBK and GB18030.

    Invalid and truncated sequences throw `TypeError` in one-shot decoding, incremental decoders and streams. After a fatal write, bytes restored by the WHATWG decoder algorithm and unread input remain available to subsequent writes; finalization resets the decoder even when it throws.

- Add the ISO-2022-JP codec - by [@cadelass](https://github.com/cadelass) in [#425](https://github.com/pillarjs/iconv-lite/pull/425)

    `iso-2022-jp` (alias `csiso2022jp`) is now supported for decoding and encoding, following the WHATWG Encoding Standard. It reuses the EUC-JP tables without adding another mapping table.

- Configure replacement text for SBCS, DBCS, CESU-8 and UTF-32 decoders with `{ defaultCharUnicode: "<invalid>" }`.

    Accept literal strings, including empty text, with `U+FFFD` as the default. Each decoder and stream captures its own replacement. Valid `U+FFFD` input is preserved, and fatal decoding still rejects invalid input where supported.

- Configure the replacement byte for table-based single-byte and multibyte encoders with `{ defaultCharByte: 0x21 }`.

    Accept integers from `0` to `255`, with `0x3F` (`?`) as the default. Each encoder and stream captures its own replacement.

### 🐞 Bug fixes

- Throw `TypeError` consistently for invalid or truncated UTF-32 input in fatal mode, including incremental decoding and streams.

- Preserve Big5 encoding order when an isolated UTF-16 surrogate follows a pending character sequence. Emit the pending character before its replacement and prevent combining marks from joining across the invalid input.

- Stop treating `U+FEFF` replacement text as an input BOM when decoding CESU-8 and UTF-32.

- Keep caller options unchanged in Node encoding and decoding streams, including frozen option objects.

- Add Windows code page aliases `65000` / `cp65000` for UTF-7 and `65001` / `cp65001` for UTF-8. Addresses [#109](https://github.com/pillarjs/iconv-lite/issues/109).

- Add Windows code page aliases `1200` / `1201` for UTF-16LE/BE, `12000` / `12001` for UTF-32LE/BE and `20127` for 7-bit ASCII, including their `cp` forms. Unicode code pages preserve fixed byte order, BOM options and fatal decoding.

- Respect changes to `defaultCharSingleByte` after a single-byte codec is cached - by [@bjohansebas](https://github.com/bjohansebas) in [#451](https://github.com/pillarjs/iconv-lite/pull/451)

    New encoders and streams validate and capture the current replacement byte, including after `encodingExists()` or decoding has initialized the codec. Existing encoders retain their original table and fallback, including during handler callbacks and finalization. The codec reuses its latest encoding table until the replacement changes.

- Respect `defaultCharUnicode` when decoding table-based single-byte encodings - by [@bjohansebas](https://github.com/bjohansebas) in [#451](https://github.com/pillarjs/iconv-lite/pull/451)

    Undefined bytes in Windows-874, Windows-1253, Windows-1255, Windows-1257 and other SBCS encodings now use the configured replacement instead of always producing `U+FFFD`. Each decoder captures its instance's setting at creation, including when its table is already cached. Replacement text is inserted literally and in full; valid mappings and encoding are unaffected, and `{ fatal: true }` still throws.

- Preserve the WHATWG C1 control mappings in Windows-874 and Windows-125x - by [@bjohansebas](https://github.com/bjohansebas) in [#451](https://github.com/pillarjs/iconv-lite/pull/451)

    The 86 previously unassigned positions in the `0x80`–`0x9F` range now decode to their corresponding control characters and encode back to the same bytes. For example, Windows-1252 byte `81` now decodes to `U+0081` instead of `U+FFFD`, and `U+0081` encodes as `81` instead of `3F`. Encoding these controls no longer invokes `invalidCharHandler`, and they can be used in its replacements.

- Support opt-in fatal decoding for table-based single-byte encodings - by [@bjohansebas](https://github.com/bjohansebas) in [#451](https://github.com/pillarjs/iconv-lite/pull/451)

    `{ fatal: true }` now throws `TypeError` for undefined bytes, including the 23 undefined positions in Windows-874, Windows-1253, Windows-1255 and Windows-1257. Valid C1 controls remain accepted, and the default remains replacement decoding. The option works with direct decoding, incremental decoders, Node streams and Web Streams, and is declared in `DecodeOptions`.

- Decode the whole Shift_JIS EUDC block - by [@b84330808](https://github.com/b84330808) in [#445](https://github.com/pillarjs/iconv-lite/pull/445)

    The 187 valid byte pairs from `F941` to `F9FC` now decode to `U+E69D` to `U+E757`, as the Encoding Standard specifies. Previously, only `F940` was mapped in that row; the remaining pairs produced a replacement character, with an ASCII trail byte decoded again. For example, `F9 FC 41` now decodes to `U+E757 A` instead of `U+FFFD A`. EUDC characters remain decode-only: encoding uses the configured replacement byte or invokes `invalidCharHandler`.

- Stop GBK from encoding U+E7C7 - by [@b84330808](https://github.com/b84330808) in [#446](https://github.com/pillarjs/iconv-lite/pull/446)

    `U+E7C7` only has the GB18030 four-byte code `81 35 F4 37`, which the Encoding Standard's GBK encoder does not produce. The GBK encoder only reserves three bytes per character, so depending on the space left in its output buffer the code came out whole, cut to `81 35 F4`, or as a `RangeError` from the Node backend. It now encodes as `?`, like other characters that GBK cannot represent. Decoding `81 35 F4 37` is unchanged.

- Apply the WHATWG GB18030 asymmetric encoder table - by [@superbot-helper](https://github.com/superbot-helper) in [#443](https://github.com/pillarjs/iconv-lite/pull/443)

    Encode the 18 private-use characters in the table to their specified two-byte forms, including when `invalidCharHandler` is enabled. These mappings intentionally decode to different characters under the GB18030-2022 index. U+E5E5 now uses the configured replacement byte or invokes `invalidCharHandler`.

- Treat an invalid DBCS byte pair as one error - by [@b84330808](https://github.com/b84330808) in [#442](https://github.com/pillarjs/iconv-lite/pull/442)

    Shift_JIS, EUC-KR, GBK, GB18030 and EUC-JP now handle an invalid two-byte sequence the way the Encoding Standard specifies, as Big5 already did: a non-ASCII second byte is consumed with the lead, and only an ASCII one is decoded again. CP936 and CP950 use the same error-recovery rule. Every lead byte that the standard defines is buffered, including rows with no assigned characters. Before, the second byte was read again as a new lead, so `81 E9 41 42` in Shift_JIS decoded to `U+FFFD 顴 B` and the `A` was lost.

- Align additional GBK, GB18030 and EUC-JP decoding behavior with the Encoding Standard. GBK accepts GB18030 four-byte sequences while retaining its encoder. Incomplete GB18030 and EUC-JP sequences produce one replacement character at end-of-input. EUC-JP buffers every JIS X 0212 row and consumes invalid three-byte sequences as one error, reprocessing only an ASCII final byte.

## 1.0.0-alpha.4

### ⚠️ Breaking changes

- Remove Node-style streams from the Web entry point.

    `iconv-lite/web` no longer exposes `encodeStream()`, `decodeStream()`, or `supportsStreams`. Use the native `encodeWebStream()` and `decodeWebStream()` methods and `supportsWebStreams` instead. The Node entry point continues to offer both stream APIs. `enableStreamingAPI()` has been removed from both entry points; Node streams initialize automatically.

- Restrict public package entry points.

    Only `iconv-lite`, `iconv-lite/web`, and `iconv-lite/encodings/*.js` are exported. Direct package imports of `lib/*`, `backends/*`, and `package.json` are no longer supported. Encoding label normalization is now an internal utility rather than the `_canonicalizeEncoding` instance method; public encoding operations continue to normalize labels internally.

### 🚀 Improvements

- Compress dense DBCS tables with VLQ-encoded runs.

    Reduce compressed table size while preserving existing mappings and support for traditional table rows.

- Register external encoding packages with `addEncoding(definitions, options)`.

    Support codec constructors, aliases, and configured variants on the Node and Web instances. Registration is atomic and idempotent; replacements require `{ replace: true }` and invalidate dependent caches. Publish codec and backend contracts and types for external labels. Addresses [#253](https://github.com/pillarjs/iconv-lite/issues/253).

- Add native Web Streams support - by [@bjohansebas](https://github.com/bjohansebas), following [#340](https://github.com/pillarjs/iconv-lite/discussions/340)

    Add `encodeWebStream()` and `decodeWebStream()` in Node.js and browsers, using the global `TransformStream` without setup. The streams preserve codec options, buffered output, and invalid character handling, with native backpressure and error propagation. Node.js callers can choose these methods or the existing Node-style `encodeStream()` and `decodeStream()`. `supportsWebStreams` reports native or polyfilled availability.

- Support `invalidCharHandler` across text encodings - by [@DecimalTurn](https://github.com/DecimalTurn) and [@bjohansebas](https://github.com/bjohansebas) in [#388](https://github.com/pillarjs/iconv-lite/pull/388)

    Add custom handling for unrepresentable characters in single-byte, multibyte, UTF-8, UTF-32, and binary encoding. Handlers can return replacement text, skip characters, keep default fallback bytes, cancel a write, or throw. Streaming preserves split surrogate pairs and original character positions. Supported by both Node and Web backends; `hex` and `base64` reject the option.

### 🐞 Bug fixes

- Preserve configured codec variants when their base codec is cached.

    Configured aliases use their own options and cache entries, with variant options taking precedence over base options. Cyclic aliases fail with an error instead of looping indefinitely.

- Match root import types to the selected runtime entry point.

    Browser and default resolution expose the Web API with Uint8Array results. Node resolution retains Buffer results and Node stream methods.

- Decode binary, hex and Base64 streams incrementally.

    Emit output during writes instead of retaining the entire input until close. Base64 keeps at most two pending bytes and adds padding only on final flush, allowing stream backpressure to bound queued output.

- Preserve buffered UTF-16 and UTF-32 input during endianness detection.

    Reusing or transferring input buffers after a streaming write no longer corrupts or discards bytes retained for autodetection.

- Isolate the Node and Web entry points.

    Importing `iconv-lite/web` alongside `iconv-lite` no longer changes the Node backend or enables Node streams on the Web instance. Each instance has its own codec cache and mutable settings; `setBackend()` affects only that instance.

## 1.0.0-alpha.3

### ⚠️ Breaking changes

- Migrate to native ES modules.

    Use `import iconv from "iconv-lite"` or dynamic `import()` from CommonJS. `require("iconv-lite")` also works from Node.js 22.12; earlier versions throw `ERR_REQUIRE_ESM`. Node.js 22 remains the minimum version. Browser consumers can use `iconv-lite/web` or `lib/index-web.js`. Encoding modules now load at import time; DBCS table data and codecs are still initialized on demand. Mutable settings remain on the default export.

- Extend custom backend requirements for internal codecs - by [@bjohansebas](https://github.com/bjohansebas) in [#429](https://github.com/pillarjs/iconv-lite/pull/429)

    Custom backends must implement `encodeString`, `decodeBytes` and `copyBytes`. The built-in Node and Web backends provide these methods.

### 🚀 Improvements

- Refactor DBCS codecs for Node and browsers - by [@bjohansebas](https://github.com/bjohansebas)

    DBCS codecs, including GBK/GB18030, Big5, Shift_JIS, EUC-JP and EUC-KR, now use classes and backend allocations and conversions. Node encoders retain Buffer results, while Web encoders return Uint8Array without requiring a Buffer polyfill. Conversions reuse the Web UTF-16 decoder and DBCS pending-byte storage, and avoid redundant Node buffer views.

- Refactor internal codecs for Node and browsers - by [@bjohansebas](https://github.com/bjohansebas) in [#429](https://github.com/pillarjs/iconv-lite/pull/429)

    UTF-8, CESU-8, binary, hex and Base64 now use classes and backend conversions. Node retains native Buffer conversions, while Web encoders return Uint8Array without requiring a Buffer polyfill. Binary, hex and Base64 decoding avoids input copies for complete inputs, and Web conversions use native hex/Base64 methods where available and beneficial.

### 🐞 Bug fixes

- Reject unassigned GB18030 four-byte pointers - by [@binggao1230](https://github.com/binggao1230) and [@bjohansebas](https://github.com/bjohansebas) in [#417](https://github.com/pillarjs/iconv-lite/pull/417)

    Unassigned pointers now emit the configured replacement character instead of unrelated characters or unpaired surrogates. Supplementary characters decode directly without a range search. Exhaustive pointer and chunk-boundary tests run with both backends and in browsers.

- Preserve DBCS output across chunk boundaries - by [@bjohansebas](https://github.com/bjohansebas)

    Streaming encoders and decoders reserve space for pending input as well as the new chunk. This prevents truncated output when completing surrogate pairs, Big5 combining sequences, or reprocessing malformed multibyte input.

- Use the default byte when encoding U+FFFD in SBCS - by [@mamicicekel](https://github.com/mamicicekel) in [#424](https://github.com/pillarjs/iconv-lite/pull/424)

    Single-byte encoders now consistently encode `U+FFFD` using `defaultCharSingleByte` (`?` by default), instead of mapping it to an unassigned byte from the decoding table.

- Preserve caller options in UTF-16 and UTF-32 auto encoders - by [@KennyMcSimpson](https://github.com/KennyMcSimpson) and [@bjohansebas](https://github.com/bjohansebas) in [#427](https://github.com/pillarjs/iconv-lite/pull/427)

    The automatic UTF-16 and UTF-32 encoders no longer modify the caller's options or throw when those options are frozen. Reusing the options for another encoding no longer adds an unexpected BOM. Explicit and inherited `addBOM` values, and UTF-32's `defaultEncoding`, remain respected.

- Correct UTF-8 BOM handling - by [@bjohansebas](https://github.com/bjohansebas) in [#429](https://github.com/pillarjs/iconv-lite/pull/429)

    UTF-8 decoding strips only one leading BOM and calls `stripBOM` callbacks once.

- Correct CESU-8 finalization - by [@spokodev](https://github.com/spokodev) and [@bjohansebas](https://github.com/bjohansebas) in [#429](https://github.com/pillarjs/iconv-lite/pull/429)

    Incomplete CESU-8 sequences emit one replacement character on final flush, without a spurious `0` or repeated output on subsequent flushes.

## 1.0.0-alpha.2

### ⚠️ Breaking changes

- Remove support for Node <22 - by [@bjohansebas](https://github.com/bjohansebas) in [#396](https://github.com/pillarjs/iconv-lite/pull/396)

    Node.js versions prior to 22 are no longer supported. This allows us to migrate to ESM and rely on `require(esm)`, which does not work correctly on earlier versions.

- Make the UTF-16 decoder WHATWG-conformant by [@bjohansebas](https://github.com/bjohansebas) in [#402](https://github.com/pillarjs/iconv-lite/pull/402)

    UTF-16LE/BE (and the `ucs2`/`ucs-2` aliases) now decode through the standard `TextDecoder`, matching the Encoding Standard's shared UTF-16 decoder. As a result, unpaired/invalid surrogates and a trailing odd byte are replaced with U+FFFD instead of being passed through, and the Node and Web backends now behave identically. The decoder also no longer depends on the backend.

    The `utf-16` label still auto-detects endianness (UTF-16LE vs UTF-16BE) from the BOM and a space-based heuristic, defaulting to UTF-16LE. This is kept as an iconv-lite extension even though it is not spec-compliant — the Encoding Standard maps the `utf-16` label directly to UTF-16LE.

- Reject encoding labels with forbidden characters, per WHATWG - by [@bjohansebas](https://github.com/bjohansebas) in [#403](https://github.com/pillarjs/iconv-lite/pull/403)

    Following the Encoding Standard's label-trimming rules, only ASCII whitespace (tab, LF, FF, CR, space) may surround an encoding label. Labels wrapped in other control or separator characters — NUL, vertical tab, NBSP, or the line/paragraph separators — are now rejected instead of being silently stripped and accepted. Punctuation such as dashes and underscores within an otherwise-valid label is still normalized.

- Make the UTF-7 and UTF-7-IMAP codecs RFC 2152 conformant - by [@bjohansebas](https://github.com/bjohansebas) in [#406](https://github.com/pillarjs/iconv-lite/pull/406)

    When decoding, ill-formed input — an incomplete code unit, non-zero Base64 padding bits, a shift-in ("+"/"&") not followed by Base64 or "-", or a non-ASCII byte outside a shifted run — is now replaced with U+FFFD instead of being passed through (lone surrogates still pass through as raw 16-bit code units). When encoding UTF-7, the optional "Set O" punctuation is now left as direct ASCII, so the output differs byte-for-byte for those characters, though it still decodes to the same text.

- Make the UTF-32 codecs strict and browser-native - by [@bjohansebas](https://github.com/bjohansebas) in [#407](https://github.com/pillarjs/iconv-lite/pull/407)

    UTF-32LE/BE and the auto-detecting `utf-32` codec now decode strictly per the Unicode Standard: a code unit that is a surrogate code point (U+D800–U+DFFF), is above U+10FFFF, or is a truncated trailing code unit is replaced with U+FFFD instead of being passed through. Encoding likewise replaces a lone (unpaired) surrogate with U+FFFD. The opt-in `{ fatal: true }` decoding option makes ill-formed input throw instead. The codecs no longer use the Node `Buffer` internally, so they also work on the Web backend (browsers), like UTF-16. The internal `_utf32` codec name (a private, undocumented implementation detail of the old codec-options indirection) was removed.

### 🚀 Improvements

- Speed up the UTF-32 codecs - by [@bjohansebas](https://github.com/bjohansebas) in [#407](https://github.com/pillarjs/iconv-lite/pull/407)

    UTF-32 decoding and encoding are noticeably faster, and encoding no longer allocates a Node `Buffer`.

- Recognize more WHATWG encoding labels - by [@bjohansebas](https://github.com/bjohansebas) in [#403](https://github.com/pillarjs/iconv-lite/pull/403)

    Added the WHATWG label aliases for encodings iconv-lite already implements: `unicode`/`csunicode`/`iso-10646-ucs-2`/`unicodefeff` (UTF-16LE) and `unicodefffe` (UTF-16BE); `x-cp1250`–`x-cp1258` (windows-1250–1258); `dos-874`; `koi`/`koi8` (KOI8-R); `x-mac-cyrillic`/`x-mac-ukrainian`/`x-mac-roman`; `x-euc-jp`/`cseucpkdfmtjapanese` (EUC-JP); the `iso-8859-6`/`iso-8859-8` `-e`/`-i` and `visual`/`logical` variants; `csisolatin9`; `sun_eu_greek`; `unicode-2.0-utf-8`; and more. (Labels whose encoding iconv-lite does not implement, such as `iso-2022-jp` and `x-user-defined`, remain unsupported.)

- Add an opt-in `fatal` decoding option - by [@bjohansebas](https://github.com/bjohansebas) in [#402](https://github.com/pillarjs/iconv-lite/pull/402)

    Passing `{ fatal: true }` to `iconv.decode(...)` makes the TextDecoder-backed encodings (UTF-8, UTF-16LE/BE) throw on invalid input, per the WHATWG Encoding Standard, instead of replacing it with U+FFFD. The default stays lenient (replacement).

## 1.0.0-alpha.1

### ⚠️ Breaking changes

- Remove support for Node <18 and safe-buffer dependency - by [@bjohansebas](https://github.com/bjohansebas), [@Phillip9587](https://github.com/Phillip9587) and [@TheThing](https://github.com/TheThing) in [#265](https://github.com/pillarjs/iconv-lite/pull/265) [#349](https://github.com/pillarjs/iconv-lite/pull/349)

    Node.js versions prior to 18 are no longer supported. This allows us to remove the safe-buffer dependency and use native Buffer methods available in Node 18 and later. 

- Use native TextDecoder for decoding - by [@JohnGu9](https://github.com/JohnGu9) and [@bjohansebas](https://github.com/bjohansebas) in [#316](https://github.com/pillarjs/iconv-lite/pull/316)

    While this improves compatibility with web standards, some edge cases may behave differently because the implementation of TextDecoder in Node.js or other JavaScript runtimes has issues with the specification.

- Throw a `TypeError` when `encode()` receives anything but a string.

    `undefined`, `null` and other falsy values encoded to an empty buffer, and the rest to their string conversion, so `12` encoded as `"12"`. This could hide a missing value. To keep that result, convert the value first: `iconv.encode(String(value || ""), "utf8")`.

### 🚀 Improvements

- Introduce backend abstraction layer to support to Uint8Array buffer implementation - by [@ashtuchkin](https://github.com/ashtuchkin)

    This paves the way for supporting environments without Node.js Buffer, such as browsers using Uint8Array.
    This is a work in progress, so many parts still rely on Buffer internally, but the goal is to eventually have full support for a Uint8Array based implementation.

- Update of the GBK encoding table according to changes in the specification - by [@bjohansebas](https://github.com/bjohansebas) in [#371](https://github.com/pillarjs/iconv-lite/pull/371)

    The GBK encoding table was updated to reflect the latest changes in the Encoding Standard:

    * A6D9–A6DF: Assigned 7 vertical presentation punctuation characters (︐︒︑︓︔︕︖) that were previously unmapped
    * A6EC–A6ED: Assigned 2 presentation characters (︗︘) that were previously unmapped
    * A6F3: Assigned a punctuation character (︙) that was previously unmapped
    * FE50: Inserted characters 龴, 龵, 龶, 龷, 龸, 龹 at specific positions in the sequence
    * FE80: Inserted characters 龺, 龻 at specific positions in the sequence

## 0.7.2

### 🐞 Bug fixes

* Correction of CommonJS exports in TypeScript definitions - by [@plbstl](https://github.com/plbstl) in [#366](https://github.com/pillarjs/iconv-lite/pull/366)

    Fixed the TypeScript definitions to correctly represent the CommonJS exports of the library. 
    This resolves issues where consumers using TypeScript would encounter errors due to incorrect 
    type definitions that did not align with the actual module exports.

## 0.7.1

### 🚀 Improvements

* types: improve type definitions and add missing APIs - by [@plbstl](https://github.com/plbstl) and [@bjohansebas](https://github.com/bjohansebas) in [#330](https://github.com/pillarjs/iconv-lite/pull/330)

## 0.7.0

### 🐞 Bug fixes

* Handle split surrogate pairs when encoding utf8 - by [@yosion-p](https://github.com/yosion-p) and [@ashtuchkin](https://github.com/ashtuchkin) in [#282](https://github.com/ashtuchkin/iconv-lite/pull/282):

    Handle a case where streaming utf8 encoder (converting js strings -> buffers) encounters 
    surrogate pairs split between chunks (last character of one chunk is high surrogate and first
    character of the next chunk is a low surrogate).

* Avoid false positives in encodingExists by using objects without a prototype - by [@bjohansebas](https://github.com/bjohansebas) in [#328](https://github.com/ashtuchkin/iconv-lite/pull/328)

    The encodingExists method could return incorrect results if the lookup matched properties inherited
    from the prototype of the object that stores the encodings, such as constructor and others. This change
    replaces that object with one that has no prototype, ensuring that only explicitly defined valid encodings
    in the library are considered. In addition, the fix is applied to the internal cache system to avoid the same
    kind of false positives

### 🚀 Improvements

* Make explicit that decode() method supports Uint8Array input - by [@jardicc](https://github.com/jardicc) in [#271](https://github.com/ashtuchkin/iconv-lite/pull/271)
* Remove compatibility check for StringDecoder.end method - by [@bjohansebas](https://github.com/bjohansebas) in [#331](https://github.com/ashtuchkin/iconv-lite/pull/331)

## 0.6.3 / 2021-05-23
  * Fix HKSCS encoding to prefer Big5 codes if both Big5 and HKSCS codes are possible (#264)


## 0.6.2 / 2020-07-08
  * Support Uint8Array-s decoding without conversion to Buffers, plus fix an edge case.


## 0.6.1 / 2020-06-28
  * Support Uint8Array-s directly when decoding (#246, by @gyzerok)
  * Unify package.json version ranges to be strictly semver-compatible (#241)
  * Fix minor issue in UTF-32 decoder's endianness detection code.


## 0.6.0 / 2020-06-08
  * Updated 'gb18030' encoding to :2005 edition (see https://github.com/whatwg/encoding/issues/22).
  * Removed `iconv.extendNodeEncodings()` mechanism. It was deprecated 5 years ago and didn't work 
    in recent Node versions.
  * Reworked Streaming API behavior in browser environments to fix #204. Streaming API will be 
    excluded by default in browser packs, saving ~100Kb bundle size, unless enabled explicitly using 
    `iconv.enableStreamingAPI(require('stream'))`.
  * Updates to development environment & tests:
    * Added ./test/webpack private package to test complex new use cases that need custom environment. 
      It's tested as a separate job in Travis CI.
    * Updated generation code for the new EUC-KR index file format from Encoding Standard.
    * Removed Buffer() constructor in tests (#197 by @gabrielschulhof).


## 0.5.2 / 2020-06-08
  * Added `iconv.getEncoder()` and `iconv.getDecoder()` methods to typescript definitions (#229).
  * Fixed semver version to 6.1.2 to support Node 8.x (by @tanandara).
  * Capped iconv version to 2.x as 3.x has dropped support for older Node versions.
  * Switched from instanbul to c8 for code coverage.


## 0.5.1 / 2020-01-18

  * Added cp720 encoding (#221, by @kr-deps)
  * (minor) Changed Changelog.md formatting to use h2. 


## 0.5.0 / 2019-06-26

  * Added UTF-32 encoding, both little-endian and big-endian variants (UTF-32LE, UTF32-BE). If endianness
    is not provided for decoding, it's deduced automatically from the stream using a heuristic similar to
    what we use in UTF-16. (great work in #216 by @kshetline)
  * Several minor updates to README (#217 by @oldj, plus some more)
  * Added Node versions 10 and 12 to Travis test harness.


## 0.4.24 / 2018-08-22

  * Added MIK encoding (#196, by @Ivan-Kalatchev)


## 0.4.23 / 2018-05-07

  * Fix deprecation warning in Node v10 due to the last usage of `new Buffer` (#185, by @felixbuenemann)
  * Switched from NodeBuffer to Buffer in typings (#155 by @felixfbecker, #186 by @larssn)


## 0.4.22 / 2018-05-05

  * Use older semver style for dependencies to be compatible with Node version 0.10 (#182, by @dougwilson)
  * Fix tests to accomodate fixes in Node v10 (#182, by @dougwilson)


## 0.4.21 / 2018-04-06

  * Fix encoding canonicalization (#156)
  * Fix the paths in the "browser" field in package.json (#174 by @LMLB)
  * Removed "contributors" section in package.json - see Git history instead.


## 0.4.20 / 2018-04-06

  * Updated `new Buffer()` usages with recommended replacements as it's being deprecated in Node v10 (#176, #178 by @ChALkeR)


## 0.4.19 / 2017-09-09

  * Fixed iso8859-1 codec regression in handling untranslatable characters (#162, caused by #147)
  * Re-generated windows1255 codec, because it was updated in iconv project
  * Fixed grammar in error message when iconv-lite is loaded with encoding other than utf8


## 0.4.18 / 2017-06-13

  * Fixed CESU-8 regression in Node v8.


## 0.4.17 / 2017-04-22

 * Updated typescript definition file to support Angular 2 AoT mode (#153 by @larssn)


## 0.4.16 / 2017-04-22

 * Added support for React Native (#150)
 * Changed iso8859-1 encoding to usine internal 'binary' encoding, as it's the same thing (#147 by @mscdex)
 * Fixed typo in Readme (#138 by @jiangzhuo)
 * Fixed build for Node v6.10+ by making correct version comparison
 * Added a warning if iconv-lite is loaded not as utf-8 (see #142)


## 0.4.15 / 2016-11-21

 * Fixed typescript type definition (#137)


## 0.4.14 / 2016-11-20

 * Preparation for v1.0
 * Added Node v6 and latest Node versions to Travis CI test rig
 * Deprecated Node v0.8 support
 * Typescript typings (@larssn)
 * Fix encoding of Euro character in GB 18030 (inspired by @lygstate)
 * Add ms prefix to dbcs windows encodings (@rokoroku)


## 0.4.13 / 2015-10-01

 * Fix silly mistake in deprecation notice.


## 0.4.12 / 2015-09-26

 * Node v4 support:
   * Added CESU-8 decoding (#106)
   * Added deprecation notice for `extendNodeEncodings`
   * Added Travis tests for Node v4 and io.js latest (#105 by @Mithgol)


## 0.4.11 / 2015-07-03

 * Added CESU-8 encoding.


## 0.4.10 / 2015-05-26

 * Changed UTF-16 endianness heuristic to take into account any ASCII chars, not
   just spaces. This should minimize the importance of "default" endianness.


## 0.4.9 / 2015-05-24

 * Streamlined BOM handling: strip BOM by default, add BOM when encoding if 
   addBOM: true. Added docs to Readme.
 * UTF16 now uses UTF16-LE by default.
 * Fixed minor issue with big5 encoding.
 * Added io.js testing on Travis; updated node-iconv version to test against.
   Now we just skip testing SBCS encodings that node-iconv doesn't support.
 * (internal refactoring) Updated codec interface to use classes.
 * Use strict mode in all files.


## 0.4.8 / 2015-04-14
 
 * added alias UNICODE-1-1-UTF-7 for UTF-7 encoding (#94)


## 0.4.7 / 2015-02-05

 * stop official support of Node.js v0.8. Should still work, but no guarantees.
   reason: Packages needed for testing are hard to get on Travis CI.
 * work in environment where Object.prototype is monkey patched with enumerable 
   props (#89).


## 0.4.6 / 2015-01-12
 
 * fix rare aliases of single-byte encodings (thanks @mscdex)
 * double the timeout for dbcs tests to make them less flaky on travis


## 0.4.5 / 2014-11-20

 * fix windows-31j and x-sjis encoding support (@nleush)
 * minor fix: undefined variable reference when internal error happens


## 0.4.4 / 2014-07-16

 * added encodings UTF-7 (RFC2152) and UTF-7-IMAP (RFC3501 Section 5.1.3)
 * fixed streaming base64 encoding


## 0.4.3 / 2014-06-14

 * added encodings UTF-16BE and UTF-16 with BOM


## 0.4.2 / 2014-06-12

 * don't throw exception if `extendNodeEncodings()` is called more than once


## 0.4.1 / 2014-06-11

 * codepage 808 added


## 0.4.0 / 2014-06-10

 * code is rewritten from scratch
 * all widespread encodings are supported
 * streaming interface added
 * browserify compatibility added
 * (optional) extend core primitive encodings to make usage even simpler
 * moved from vows to mocha as the testing framework


