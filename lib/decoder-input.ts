import type { DecoderStream } from "./iconv.js"

/* v8 ignore next -- browsers without cross-origin isolation have no SharedArrayBuffer */
const SharedBuffer: abstract new (length: number) => ArrayBufferLike = typeof SharedArrayBuffer === "function" ? SharedArrayBuffer : ArrayBuffer

// Any AllowSharedBufferSource, as TextDecoder: https://encoding.spec.whatwg.org/#dom-textdecoder-decode
// A detached buffer reads as empty. Callers check for Uint8Array first, which keeps short decodes fast.
export function toBytes (input: unknown): Uint8Array {
  if (ArrayBuffer.isView(input)) {
    return input.byteLength ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength) : new Uint8Array(0)
  }
  if (input instanceof ArrayBuffer || input instanceof SharedBuffer) {
    return input.byteLength ? new Uint8Array(input) : new Uint8Array(0)
  }
  throw new TypeError("iconv-lite can only decode a BufferSource (ArrayBuffer or ArrayBuffer view).")
}

// What getDecoder() returns. Codecs receive only Uint8Array.
export class InputDecoder implements DecoderStream<ArrayBufferLike | ArrayBufferView> {
  #decoder: DecoderStream

  constructor (decoder: DecoderStream) {
    this.#decoder = decoder
  }

  write (buf: ArrayBufferLike | ArrayBufferView) {
    return this.#decoder.write(buf instanceof Uint8Array ? buf : toBytes(buf))
  }

  end () {
    return this.#decoder.end()
  }
}
