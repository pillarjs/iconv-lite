import type { DecoderStream } from "./iconv.js"

// Starts over after an error, BOM handling included: https://encoding.spec.whatwg.org/#dom-textdecoder-decode
export class FatalDecoder implements DecoderStream {
  #create: () => DecoderStream
  #decoder: DecoderStream

  constructor (create: () => DecoderStream) {
    this.#create = create
    this.#decoder = create()
  }

  write (buf: Uint8Array) {
    try {
      return this.#decoder.write(buf)
    } catch (e) {
      this.#decoder = this.#create()
      throw e
    }
  }

  end () {
    try {
      return this.#decoder.end()
    } catch (e) {
      this.#decoder = this.#create()
      throw e
    }
  }
}
