# Browsers and bundles

## Browsers

Bundlers select the Web backend automatically. You can also import it explicitly:

```javascript
import iconv from 'iconv-lite/web';
const bytes = iconv.encode('Hello', 'utf8'); // Uint8Array, without a Buffer polyfill.
```

For native browser modules, import `dist/lib/index-web.js` from a served copy of the package. The Web entry point provides Web Streams only; `encodeStream()` and `decodeStream()` belong to the Node entry point. Serve the bundle as UTF-8 ([why](./working-with-encodings.md#serve-bundles-as-utf-8)).

## Smaller bundles

`iconv-lite` and `iconv-lite/web` bundle every built-in encoding, about 85 kB minified and Brotli-compressed, because the encoding is a label chosen at runtime. When the encodings are known in advance, import them from `iconv-lite/codecs`, and Rollup, rolldown and Vite leave out the rest: about 3.4 kB for UTF-8, 4.9 kB for Windows-1252 and 21 kB for GBK. esbuild can't drop unused codecs, so it bundles all of them.

```javascript
import * as codecs from 'iconv-lite/codecs';

const text = codecs.gbk.decode(bytes);
const encoded = codecs.windows1252.encode('Olá', { defaultCharByte: 0x3F });
const stream = codecs.shiftjis.decodeWebStream();
```

Each codec has `encode()`, `decode()`, `getEncoder()`, `getDecoder()`, `encodeWebStream()` and `decodeWebStream()`, with the same [options](./options.md) as the label-based functions. They use the Web backend and return `Uint8Array`, also in Node.js.

Codecs are named by their WHATWG name without punctuation, such as `utf8`, `utf16le`, `shiftjis`, `euckr`, `big5`, `iso88592` and `xmaccyrillic`, and by their iconv-lite name otherwise, such as `cp437` and `utf7`. Aliases are not exported: `latin1` and `ascii` are `windows1252` on the web.
