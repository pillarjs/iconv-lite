# Options

`encode()`, `decode()`, `getEncoder()`, `getDecoder()` and the stream functions accept the same options. Each encoder or decoder captures its options when it is created.

## Unrepresentable characters

### `defaultCharByte`

The byte that replaces a character the target encoding can't represent, in table-based single-byte and multibyte encodings. It must be an integer from `0x00` to `0xFF`; the default is `0x3F` (`?`).

```javascript
iconv.encode('Hello 世界', 'windows-1252', { defaultCharByte: 0x21 }); // "Hello !!"
```

Single-byte encoders emit one byte per unrepresentable code point: `iconv.encode('🙂', 'windows-1252')` returns one `0x3F`. ISO-2022-JP accepts only ASCII bytes other than ESC, SO and SI.

### `encodeLegacyChars`

The [Encoding Standard](https://encoding.spec.whatwg.org/) decodes some characters that it never encodes, so text read from a file may not survive saving it again. Pass `encodeLegacyChars: true` to write these characters too, for example in an editor. The default is `false`.

```js
const text = iconv.decode(Buffer.from('8859', 'hex'), 'big5'); // "À"

iconv.encode(text, 'big5'); // Byte 3F ("?")
iconv.encode(text, 'big5', { encodeLegacyChars: true }); // Bytes 88 59
```

| Encoding | Characters it adds |
| --- | --- |
| Big5 | Hong Kong characters (HKSCS) with a lead byte below `A1` |
| EUC-JP | JIS X 0212, in three bytes |
| GBK | The rest of Unicode, such as emoji, in the four-byte codes of GB18030 |
| ISO-2022-JP | Halfwidth katakana, such as `ｱ`, which otherwise encode as fullwidth `ア` |
| Shift_JIS | Private use characters, U+E000–U+E757 |

The text survives, but its bytes can change: a character with several codes always encodes to the same one. Other encodings ignore the option. Browsers read these codes but never write them, and older programs may not read them. Use the option to save files, not to send text to others.

### `invalidCharHandler(char, index)`

Runs when encoding would replace a character. `index` counts code points in the input of the current write. ISO-2022-JP passes `"\uFFFD"` for SO, SI and ESC, as the Encoding Standard does. Its result decides what happens:

| Handler result | Behavior |
| --- | --- |
| A string | Encode that text instead; `""` omits the character. |
| `false` or `undefined` | Keep the default: replacement bytes, or an error in `binary`, hex and Base64. |
| `true` | Discard the current write and return `null`. |
| Throw an error | Propagate the error to the caller or stream. |

```javascript
const replaced = iconv.encode('Hola 🙂', 'latin1', { invalidCharHandler: () => ':)' }); // "Hola :)"

const checked = iconv.encode('Hello 世界', 'latin1', {
  invalidCharHandler (char, index) {
    console.warn(`Unsupported character ${char} at index ${index}`);
    return true;
  }
}); // null
```

The replacement must be representable in the target encoding; otherwise, or for any other return value, the encoder throws a `TypeError`.

The handler covers unmappable characters in single-byte and multibyte encodings, unpaired surrogates in UTF-8, UTF-16 and UTF-32, and characters above U+00FF in `binary`. CESU-8 and UTF-7 preserve unpaired surrogates and never call it.

#### Hex and Base64

Both throw a `TypeError` for text that isn't valid:

- **`base64`** follows the WHATWG [forgiving-base64](https://infra.spec.whatwg.org/#forgiving-base64-decode) rules, like `atob()`. It ignores ASCII whitespace, such as the line breaks of a MIME body, and may omit its padding.
- **`hex`** follows [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648#section-8). It accepts both cases and rejects whitespace.

The handler receives the invalid characters first. It can omit or replace them; if it returns `false` or `undefined`, the error is thrown:

```javascript
iconv.encode('41 42', 'hex', { invalidCharHandler: () => '' }); // Bytes 41 42

// base64url uses "-" and "_" instead of "+" and "/".
const invalidCharHandler = char => ({ '-': '+', _: '/' })[char];
iconv.encode('Q_8-', 'base64', { invalidCharHandler }); // Bytes 43 FF 3E
```

Incomplete input always throws: an odd number of hex digits, a single leftover Base64 character, or part of the padding.

#### Transliteration

To replace unsupported characters with similar text, call a transliteration library such as [unidecode-plus](https://www.npmjs.com/package/unidecode-plus) from the handler. Characters the target encoding supports stay as they are:

```javascript
import unidecode from 'unidecode-plus';

// A few emoji, such as 😂, transliterate to text with a non-ASCII hyphen (U+2011).
const invalidCharHandler = char => unidecode(char).replaceAll('\u2011', '-');

iconv.encode('Café 北京', 'iso-8859-1', { invalidCharHandler }); // "Café Bei Jing "
```

The handler receives one code point at a time, so it can't adjust spacing or read an emoji sequence as a whole.

## Invalid encoded input

### `fatal`

Throw a `TypeError` on invalid input instead of inserting `�`. Supported by UTF-8, UTF-16, UTF-32, UTF-7, ISO-2022-JP and the table-based single-byte and multibyte encodings.

```javascript
iconv.decode(Uint8Array.of(0xAA), 'windows-1253'); // '\uFFFD'
iconv.decode(Uint8Array.of(0xAA), 'windows-1253', { fatal: true }); // Throws TypeError.
```

When a decoder from `getDecoder()` throws, it starts over, as [`TextDecoder` does](https://encoding.spec.whatwg.org/#dom-textdecoder-decode). It discards the rest of the failed chunk and any pending bytes, and handles a BOM again:

```javascript
const decoder = iconv.getDecoder('gbk', { fatal: true });
try {
  decoder.write(Uint8Array.of(0xFF, 0x42, 0x81)); // Throws TypeError.
} catch {}
decoder.write(Uint8Array.of(0x41)); // 'A'
```

Node streams and Web Streams end with the error instead.

### `defaultCharUnicode`

The text inserted for each decoding error, in table-based single-byte and multibyte encodings, ISO-2022-JP, CESU-8 and UTF-32. The default is `U+FFFD` (`�`); `""` omits invalid input. `fatal` takes precedence.

```javascript
iconv.decode(Uint8Array.of(0xAA), 'windows-1253', { defaultCharUnicode: '<invalid>' });
```

## Byte order marks

- **`stripBOM`**: decoding strips the BOM by default. Pass `false` to keep it, or a function to be called when a BOM was found.
- **`addBOM`**: encoding adds no BOM by default, except UTF-16 and UTF-32. Pass `true` to add one.
- **`defaultEncoding`**: the byte order of UTF-16, and of UTF-32 without a BOM, such as `'utf-16be'`.

To detect a UTF-8 BOM in other encodings, use [node-autodetect-decoder-stream](https://github.com/danielgindi/node-autodetect-decoder-stream).

## Incremental encoding

Encoders with an `invalidCharHandler` buffer a trailing high surrogate until the next nonempty write or `end()`, so a split surrogate pair is one character. Consume the bytes that `end()` returns. A handler that cancels during `write()` or `end()` makes `encode()` return `null`; in a stream, it drops the current chunk without ending the stream.
