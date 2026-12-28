## iconv-lite: Pure JS character encoding conversion

[![NPM Version][npm-version-image]][npm-url]
[![NPM Downloads][npm-downloads-image]][npm-downloads-url]
[![License][license-image]][license-url]
[![NPM Install Size][npm-install-size-image]][npm-install-size-url]
[![Socket Badge][socket-badge-image]][socket-badge-url]

* No need for native code compilation. Quick to install, works on Windows, Web, and in sandboxed environments.
* Used in popular projects like [Express.js (body_parser)](https://github.com/expressjs/body-parser), 
  [Grunt](http://gruntjs.com/), [Nodemailer](http://www.nodemailer.com/), [Yeoman](http://yeoman.io/) and others.
* Faster than [node-iconv](https://github.com/bnoordhuis/node-iconv) ([benchmarks](./performance/README.md)).
* Intuitive encode/decode API, including Streaming support.
* Native ES modules for Node.js and browsers, with automatic backend selection in compatible bundlers.
* Typescript [type definition file](https://github.com/ashtuchkin/iconv-lite/blob/master/lib/index.ts) included.
* In React Native, import `iconv-lite/web`. [Web Streams](./docs/streaming.md#web-streams) require a global `TransformStream`, either built in or provided by a polyfill.

## Usage

```sh
npm install iconv-lite
```

This package uses ES modules and requires Node.js 20 or later. In CommonJS, use
`const iconv = require('iconv-lite').default` from Node.js 20.19 or 22.12, or
`const { default: iconv } = await import('iconv-lite')` inside an async function
in earlier versions. Encoding and decoding are synchronous once the module has loaded.

```javascript
import iconv from 'iconv-lite';

// Decode bytes into a string.
const str = iconv.decode(Buffer.from([0x68, 0x65, 0x6c, 0x6c, 0x6f]), 'win1251');

// Encode a string into bytes.
const buf = iconv.encode('Sample input string', 'win1251');

// Replace characters the target encoding can't represent.
const replaced = iconv.encode('Hola 🙂', 'latin1', { invalidCharHandler: () => ':)' });

// Throw on invalid input instead of inserting �.
iconv.decode(Uint8Array.of(0xAA), 'windows-1253', { fatal: true }); // Throws TypeError.

// Check if an encoding is supported.
iconv.encodingExists('us-ascii');

// List the supported encodings, without aliases.
iconv.getEncodings(); // ['armscii8', 'big5hkscs', …]
```

Always pass the original bytes to `decode()`, never a string ([why](./docs/working-with-encodings.md#use-bytes-when-decoding)).
The functions are also named exports: `import { encode, decode } from 'iconv-lite'`.

### Entry points

| Import | Use it for |
| --- | --- |
| `iconv-lite` | Node.js: returns `Buffer`, adds Node streams. Bundlers pick the Web build for browsers. |
| `iconv-lite/web` | Browsers and other runtimes: returns `Uint8Array`, without a `Buffer` polyfill. |
| `iconv-lite/codecs` | Smaller bundles: import only the encodings you use, such as `codecs.gbk.decode(bytes)`. |
| `iconv-lite/encodings/tables/*.js` | The built-in double-byte tables, to [extend one](./docs/encoding-internals.md#extending-a-built-in-table). |

### Smaller bundles

When you know the encodings in advance, import them from `iconv-lite/codecs`. Bundlers leave out every other encoding:

```javascript
import { gbk, utf8 } from 'iconv-lite/codecs';

const text = gbk.decode(Uint8Array.of(0xc4, 0xe3, 0xba, 0xc3)); // '你好'
const bytes = utf8.encode(text); // Uint8Array, also in Node.js.
```

See [Browsers and bundles](./docs/browsers-and-bundles.md#smaller-bundles) for codec names and sizes.

## Documentation

- [Migration](./docs/migration.md): moving from 0.7 to 1.0.
- [Working with encodings](./docs/working-with-encodings.md): bytes, strings and common mistakes.
- [Options](./docs/options.md): replacement characters, `fatal` decoding and BOM handling.
- [Streaming](./docs/streaming.md): Node streams and Web Streams.
- [Browsers and bundles](./docs/browsers-and-bundles.md): the Web backend and `iconv-lite/codecs`.
- [Supported encodings](./docs/supported-encodings.md): every encoding, the WHATWG labels and per-encoding notes.
- [External encoding API](./docs/encoding-packages.md): adding encodings with `addEncoding()`.

[npm-downloads-image]: https://badgen.net/npm/dm/iconv-lite
[npm-downloads-url]: https://npmcharts.com/compare/iconv-lite?minimal=true
[npm-url]: https://npmjs.org/package/iconv-lite
[npm-version-image]: https://badgen.net/npm/v/iconv-lite
[npm-install-size-image]: https://badgen.net/packagephobia/install/iconv-lite
[npm-install-size-url]: https://packagephobia.com/result?p=iconv-lite
[license-image]: https://img.shields.io/npm/l/iconv-lite.svg
[license-url]: https://github.com/ashtuchkin/iconv-lite/blob/HEAD/LICENSE
[socket-badge-image]: https://badge.socket.dev/npm/package/iconv-lite
[socket-badge-url]: https://socket.dev/npm/package/iconv-lite
