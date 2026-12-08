# Working with encodings

Read [Joel Spolsky's guide to Unicode and character sets](https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/) first if encodings are new to you.

## Bytes in, strings out

Files, HTTP responses and sockets carry **bytes**. In Node.js they arrive as `Buffer`s or streams of `Buffer`s, in browsers as `Uint8Array`s, never as strings.

When you **read** from an external source:

- **Know the encoding of the data.** In general it can't be detected automatically.
- **Pass the original bytes to `decode()`**, with the correct encoding name.
- **A string means decoding already happened**, most likely as UTF-8. You can't convert it to another encoding at that point: get the original bytes and decode those.
- **Use the streaming API for streams** (`iconv.decodeStream()` or `iconv.decodeWebStream()`). A multi-byte character can be split across two chunks; the stream decoder handles that boundary.

When you **write** to an external resource:

- **Choose the encoding.** UTF-8 is the most common and safest choice, and Node's default.
- **Use the streaming API for streams** (`iconv.encodeStream()` or `iconv.encodeWebStream()`).
- Strings you don't encode yourself are encoded by Node.js with its default, UTF-8.

## Use bytes when decoding

Decoding a string instead of bytes is the most common mistake with legacy encodings. This is wrong:

```js
import http from "node:http"
import iconv from "iconv-lite"

http.get("http://example.com/", (res) => {
  let body = ""
  res.on("data", (chunk) => { body += chunk })
  res.on("end", () => {
    console.log(iconv.decode(body, "win1252")) // Throws: body is already a string.
  })
})
```

`decode()` throws a `TypeError` for string input. The real bug is earlier: `body += chunk` converts each `Buffer` to a string as UTF-8, so the data is decoded before it reaches `iconv.decode()`. It is the same as:

```js
res.on("data", (chunk) => { body += chunk.toString("utf8") })
```

`res.setEncoding("utf8")` does the same conversion behind the scenes.

Converting the string back doesn't help: UTF-8 decoding replaced invalid sequences with U+FFFD, so the original bytes are lost and `iconv.decode(Buffer.from(body, "utf8"), "win1252")` returns the wrong text.

**Keep the original `Buffer`s and pass them to `decode()`**, joined with `Buffer.concat()` if needed:

```js
http.get("http://example.com/", (res) => {
  const chunks = []
  res.on("data", (chunk) => { chunks.push(chunk) })
  res.on("end", () => {
    console.log(iconv.decode(Buffer.concat(chunks), "win1252"))
  })
})
```

Or pipe the response through a decoder stream:

```js
http.get("http://example.com/", (res) => {
  res.pipe(iconv.decodeStream("win1252")).collect((err, body) => {
    if (err) throw err
    console.log(body)
  })
})
```

With `fetch()`, read the body as bytes, never with `response.text()`:

```js
const response = await fetch("https://example.com/")
const body = iconv.decode(new Uint8Array(await response.arrayBuffer()), "win1252")
```

## JavaScript strings are UTF-16

JavaScript stores strings in memory as [UTF-16](https://en.wikipedia.org/wiki/UTF-16). Characters outside the [Basic Multilingual Plane](https://en.wikipedia.org/wiki/Plane_(Unicode)#Basic_Multilingual_Plane), such as emoji and rare CJK ideographs, take two code units, a surrogate pair: `"😀".length` is 2. Learn how [surrogate pairs](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String#utf-16_characters_unicode_code_points_and_grapheme_clusters) work before splitting or indexing such strings.

## Serve bundles as UTF-8

iconv-lite's source contains non-ASCII characters in its encoding tables. Node.js and ES module scripts always load JavaScript as UTF-8, but a browser can load a classic `<script>` with another encoding, which corrupts those tables. iconv-lite detects this on load and prints a warning linking here. When you bundle iconv-lite into a classic script, make sure the browser reads it as UTF-8, with any of:

- `<meta charset="utf-8">` in the HTML page.
- `<script src="bundle.js" charset="utf-8"></script>`.
- A `Content-Type: text/javascript; charset=utf-8` response header for the script.
