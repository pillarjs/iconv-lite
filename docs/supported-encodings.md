# Supported encodings

Labels are matched case-insensitively, ignoring punctuation (see [Label matching](./encoding-internals.md#label-matching)), so `Windows-1252`, `windows1252` and `win1252` are the same. Use `iconv.encodingExists(label)` to check a label at runtime.

- **Node.js-compatible**: `utf8`, `cesu8`, `ucs2` / `utf16le`, `ascii`, `binary`, `base64`, `hex`.
- **Unicode**: UTF-7, UTF-7-IMAP, UTF-16BE, UTF-16 (with BOM), UCS-4 / UTF-32 (with BOM), UTF-32LE, UTF-32BE.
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

The WHATWG legacy labels follow the [Encoding Standard](https://encoding.spec.whatwg.org/#names-and-labels); the README lists [where they differ from other libraries](../README.md#supported-encodings).
