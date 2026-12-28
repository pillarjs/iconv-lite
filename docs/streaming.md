# Streaming

Use streams when the input arrives in chunks: a multibyte character can be split across two chunks, and the stream decoder handles that boundary.

## Node streams

`encodeStream()` and `decodeStream()` return Node streams, from the `iconv-lite` entry point only.

```javascript
import fs from 'node:fs';
import iconv from 'iconv-lite';

fs.createReadStream('file-in-win1251.txt')
  .pipe(iconv.decodeStream('win1251'))
  .pipe(iconv.encodeStream('utf8'))
  .pipe(fs.createWriteStream('file-in-utf8.txt'));

// Node streams have .collect(cb) to accumulate the output.
req.pipe(iconv.decodeStream('win1251')).collect((err, body) => {
  console.log(body); // The full request body as a string.
});
```

Both functions also accept Node's `Transform` options, such as `highWaterMark`. The decoder emits one string per chunk it receives, so the source sets the chunk size: to decode bigger chunks, raise `highWaterMark` on the source, as in `fs.createReadStream(path, { highWaterMark: 1 << 20 })`.

## Web Streams

`encodeWebStream()` and `decodeWebStream()` return a `TransformStream`, in Node.js and browsers. They work with `fetch()`, `pipeThrough()` and `pipeTo()`:

```javascript
import iconv from 'iconv-lite/web'; // Or 'iconv-lite' in Node.js.

const response = await fetch('/file-in-win1251.txt');
const text = await new Response(response.body
  .pipeThrough(iconv.decodeWebStream('win1251'))
  .pipeThrough(new TextEncoderStream())).text();
```

`encodeWebStream()` turns strings into bytes (`Buffer` with the Node backend, `Uint8Array` with the Web backend); `decodeWebStream()` turns bytes into strings. As with `TextDecoderStream` and `TextEncoderStream`, the decoder accepts any `ArrayBuffer` or view, and the encoder converts other chunks to strings. Closing the writable side flushes buffered output, and errors, cancellation and backpressure follow the native stream pipeline. `iconv.supportsWebStreams` reports whether a global `TransformStream` exists; older environments can install a polyfill.

## Low-level encoders and decoders

`getEncoder()` and `getDecoder()` return objects with `write()` and `end()`. Consume the output of `end()` too: it flushes buffered characters. Unlike `decode()`, the decoder's `write()` takes only `Uint8Array` or `Buffer`: wrap an `ArrayBuffer` in `new Uint8Array()` first.

See [Incremental encoding](./options.md#incremental-encoding) for how `invalidCharHandler` behaves across writes.
