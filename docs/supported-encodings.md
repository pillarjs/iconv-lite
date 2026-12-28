# Supported encodings

Labels are matched case-insensitively, ignoring punctuation (see [Label matching](./encoding-internals.md#label-matching)), so `Windows-1252`, `windows1252` and `win1252` are the same. Use `iconv.encodingExists(label)` to check a label at runtime.

`iconv.getEncodings()` lists the supported encodings, for example to offer them in a menu. Each one appears once, by its name in iconv-lite, without its aliases:

```javascript
iconv.getEncodings(); // ['armscii8', 'big5hkscs', …, 'windows1252', …]
```

These names work as labels, but some differ from the usual ones: `big5hkscs` is Big5, `cp949` is EUC-KR, `cp866` is IBM866 and `koi8ru` is KOI8-U on the web. The list includes encodings added with `addEncoding()`, and also `hex`, `base64` and `binary`, which you may want to leave out of a menu.

- **Node.js-compatible**: `utf8`, `cesu8`, `ucs2` / `utf16le`, `ascii`, `binary`, `base64`, `hex`.
- **Unicode**: UTF-7, UTF-7-IMAP, UTF-16BE, UTF-16, UCS-4 / UTF-32 (with BOM), UTF-32LE, UTF-32BE.
- **Single-byte**:
  - Windows code pages: 874, 1250–1258 (aliases `cpXXX`, `winXXX`, `windowsXXX`).
  - ISO code pages: ISO-8859-1 to ISO-8859-16, except ISO-8859-12, which was never published.
  - IBM code pages: 437, 720, 737, 775, 808, 850, 852, 855–858, 860–866, 869, 922, 1046, 1124, 1125, 1129, 1133, 1161–1163 (aliases `cpXXX`, `ibmXXX`).
  - Mac code pages: maccroatian, maccyrillic, macgreek, maciceland, macroman, macromania, macthai, macturkish, macukraine, maccenteuro, macintosh.
  - KOI8 code pages: KOI8-R, KOI8-U, KOI8-RU, KOI8-T.
  - Others: ARMSCII-8, RK1048, TCVN, Georgian-Academy, Georgian-PS, PT154, VISCII, ISO646-CN, ISO646-JP, HP-Roman8, TIS-620, MIK.
  - `strict-ascii`: 7-bit ASCII only.
  - `x-user-defined`: the WHATWG encoding that maps bytes `80`–`FF` to U+F780–U+F7FF.
- **Multi-byte**:
  - Japanese: Shift_JIS, Windows-31J, Windows-932, EUC-JP, ISO-2022-JP.
  - Chinese: GB2312, GBK, GB18030, Windows-936, EUC-CN.
  - Korean: KS_C_5601, Windows-949, EUC-KR.
  - Taiwan and Hong Kong: Big5, Big5-HKSCS, Windows-950.

## Web labels

These legacy labels use the Windows mappings of the [Encoding Standard](https://encoding.spec.whatwg.org/#names-and-labels), for both encoding and decoding:

| Common labels | Encoding |
| --- | --- |
| `ascii`, `us-ascii`, `latin1`, `iso-8859-1` | Windows-1252 |
| `latin5`, `iso-8859-9` | Windows-1254 |
| `tis-620`, `iso-8859-11` | Windows-874 |
| `gb2312`, `gb_2312-80`, `csgb2312`, `chinese` | GBK |

So `iconv.decode(Uint8Array.of(0x80), 'ascii')` returns `€`, unlike Node.js `Buffer`'s `ascii` and `latin1`. Use [`binary`](#binary) for byte-preserving Latin-1, and `strict-ascii` for 7-bit ASCII: it decodes bytes above `0x7F` to `�`, or throws with `{ fatal: true }`.

Labels reject non-ASCII characters; surrounding ASCII whitespace and letter case are accepted. Numeric code pages and lenient separator matching are iconv-lite extensions, not `TextDecoder` labels.

All the [labels of the Encoding Standard](https://encoding.spec.whatwg.org/#names-and-labels) work, except those of its `replacement` encoding: `replacement`, `iso-2022-kr`, `csiso2022kr`, `iso-2022-cn`, `iso-2022-cn-ext` and `hz-gb-2312`. The standard blocks these encodings for security, so they throw a `RangeError`, as in `TextDecoder`.

## Numeric code pages

Numeric labels keep their explicit encodings, as the number or with a `cp` prefix:

| Code page | Encoding |
| --- | --- |
| `1200`, `1201` | UTF-16LE, UTF-16BE |
| `12000`, `12001` | UTF-32LE, UTF-32BE |
| `65000`, `65001` | UTF-7, UTF-8 |
| `20127` | 7-bit ASCII (also `strict-ascii`, `cp367` and `ibm367`) |
| `28591`, `28599` | ISO-8859-1, ISO-8859-9 |
| `28601` | ISO-8859-11 |

So `cp28591` decodes `0x80` to U+0080, while `iso-8859-1` decodes it to `€`. Likewise `cp936`, `windows-936` and `ms936` keep the CP936 table, while `gb2312` decodes the full GBK range. Code pages `1200`/`1201` and `12000`/`12001` use a fixed byte order, without the BOM detection of `utf32`.

## Encoding notes

### UTF-16

UTF-16LE and UTF-16BE use a fixed byte order. UTF-16 decodes as UTF-16LE, as in the Encoding Standard, even after a `FE FF` BOM; `defaultEncoding: 'utf-16be'` selects UTF-16BE. It encodes as UTF-16LE with a BOM; pass `addBOM: false` to omit it.

### UTF-32

UTF-32 decodes by the BOM, or by a heuristic on spaces without one, defaulting to UTF-32LE; `defaultEncoding: 'utf-32be'` changes the default for decoding and encoding. It encodes with a BOM; pass `addBOM: false` to omit it. Surrogate code points, values above U+10FFFF and truncated code units decode to `�`, or throw with `{ fatal: true }`. Encoding replaces an unpaired surrogate with `�`.

### UTF-7

UTF-7 ([RFC 2152](https://www.rfc-editor.org/rfc/rfc2152)) and UTF-7-IMAP ([RFC 3501](https://www.rfc-editor.org/rfc/rfc3501)) are meant for short 7-bit strings, such as mail headers and IMAP mailbox names; prefer UTF-8 for bulk text. The encoder leaves the optional "Set O" punctuation as ASCII. Ill-formed input decodes to `�`, and unpaired surrogates pass through; with `fatal`, both throw.

### EUC-JP

Follows the [Encoding Standard](https://encoding.spec.whatwg.org/#euc-jp). Decoding supports ASCII, halfwidth katakana, JIS X 0208 and JIS X 0212. Encoding uses only JIS X 0208, so characters found only in JIS X 0212 encode as `?` or reach `invalidCharHandler`, unless you pass [`encodeLegacyChars`](./options.md#encodelegacychars).

### ISO-2022-JP

The stateful 7-bit Japanese encoding common in email, following the [Encoding Standard](https://encoding.spec.whatwg.org/#iso-2022-jp).

- Decoding supports ASCII, JIS X 0201 Roman and Katakana, and JIS X 0208 (`ESC $ @` and `ESC $ B`). Escape sequences may be split across chunks. Two escape sequences in a row decode to `�`, a WHATWG rule that prevents hiding content.
- Encoding uses ASCII, JIS X 0201 Roman (for `¥` and `‾`) and JIS X 0208, and always ends in ASCII. Halfwidth katakana encode as fullwidth, unless you pass [`encodeLegacyChars`](./options.md#encodelegacychars).
- Mappings match EUC-JP and browsers. They differ from GNU iconv and Python for 6 characters: for example, `0x2141` decodes to U+FF5E (`～`), not U+301C (`〜`).

### Binary

`binary` maps each byte to the character with the same number, so any bytes survive a round trip through a string. WHATWG calls this [isomorphic decoding](https://infra.spec.whatwg.org/#isomorphic-decode) and [encoding](https://infra.spec.whatwg.org/#isomorphic-encode). Use it for strings that hold bytes, such as those of `atob()` and `btoa()`, not for text.

```javascript
iconv.decode(Uint8Array.of(0x80), 'binary'); // '\x80'
iconv.decode(Uint8Array.of(0x80), 'latin1'); // '€'
```

Characters above U+00FF don't fit in a byte, so `encode()` throws a `TypeError`, unless [`invalidCharHandler`](./options.md#invalidcharhandlerchar-index) replaces them. Node.js `Buffer` keeps only their low byte instead: `€` (U+20AC) becomes `AC`.

### Hex and Base64

These represent bytes as text, so the direction can look reversed: `encode()` turns hex or Base64 text into bytes, and `decode()` turns bytes into that text.

- **Base64** follows the WHATWG [forgiving-base64](https://infra.spec.whatwg.org/#forgiving-base64) rules, like `atob()` and `btoa()`.
- **Hex** follows [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648#section-8), since WHATWG doesn't define it. It reads both cases and writes lowercase.

Invalid text throws a `TypeError`, unless `invalidCharHandler` replaces it. See [Hex and Base64](./options.md#hex-and-base64) in the options.

## Sources

Most single-byte encodings are generated from [node-iconv](https://github.com/bnoordhuis/node-iconv); thank you, Ben Noordhuis and the libiconv authors. Multibyte encodings are generated from [Unicode.org mappings](https://www.unicode.org/Public/MAPPINGS/) and the [Encoding Standard](https://encoding.spec.whatwg.org/); thank you, respective authors.
