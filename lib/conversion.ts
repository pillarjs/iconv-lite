import type { Backend, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream, Encoding, WebIconv } from "./iconv.js"
import type { Codec, CodecOptions, ConstructorCodec, EncodingDefinitions } from "./encoding-registry.js"
import { canonicalizeEncoding } from "./utils.js"
import { PrependBOM, StripBOM } from "./bom-handling.js"
import { FatalDecoder } from "./fatal-decoder.js"
import { InputDecoder, toBytes } from "./decoder-input.js"
import { createEncodeWebStream, createDecodeWebStream } from "./web-streams.js"

// The conversion API on top of `backend` and `getCodec()`. Iconv adds the registry and label handling;
// iconv-lite/codecs extends this class directly, so its bundles leave Iconv out.
// `Args` is `[]` only in types: NamedCodec reuses these signatures without the encoding parameter.
export default abstract class Converter<Bytes extends Uint8Array = Uint8Array, Args extends [] | [encoding: Encoding] = [encoding: Encoding]> {
  /** The backend that creates byte and string results. */
  abstract get backend (): Backend<Bytes>

  /**
   * Returns a codec object for the given `encoding`.
   * @throws {RangeError} If the `encoding` is not recognized.
   */
  abstract getCodec (encoding: Encoding): Codec<Bytes>

  /** Finds the codec for `encoding` in `definitions`, creating it if `cache` lacks it. Returns its key in `cache`. */
  protected resolveCodec (definitions: EncodingDefinitions<Bytes>, cache: Record<string, Codec<Bytes>>, encoding: Encoding): string {
    // Canonicalize encoding name: strip all non-alphanumeric chars and appended year.
    let enc = canonicalizeEncoding(encoding)
    if (cache[enc]) return enc

    // Traverse definitions to find actual codec.
    let codecOptions = {} as CodecOptions
    const seen = new Set()
    let optionsName
    while (true) {
      if (seen.has(enc)) throw new Error("Encoding alias cycle: " + enc)
      seen.add(enc)
      // An alias with options needs its own codec, even if its base is cached.
      if (optionsName === undefined && cache[enc]) return enc

      const codecDef = definitions[enc]

      switch (typeof codecDef) {
        case "string": // Direct alias to other encoding.
          enc = codecDef
          break

        case "object": // Alias with options. Can be layered.
          if (!codecDef) throw new Error("Invalid encoding definition: " + enc)
          if (optionsName === undefined) optionsName = enc
          codecOptions = { ...codecDef, ...codecOptions }
          enc = codecDef.type
          break

        case "function": { // Codec itself.
          const Codec = codecDef
          codecOptions.encodingName = optionsName === undefined ? enc : optionsName

          // Codecs provide encoder/decoder factories or constructors.
          // It'll be called only once (for each different options object).
          const codec = new Codec(codecOptions, this as unknown as WebIconv<Bytes>)
          if ((!("createEncoder" in codec && typeof codec.createEncoder === "function") && !("encoder" in codec && typeof codec.encoder === "function")) ||
              (!("createDecoder" in codec && typeof codec.createDecoder === "function") && !("decoder" in codec && typeof codec.decoder === "function"))) {
            throw new TypeError("Codec must provide encoder and decoder factories or constructors: " + enc)
          }

          cache[codecOptions.encodingName] = codec // Save it to be reused later.
          return codecOptions.encodingName
        }

        default:
          throw new RangeError("Encoding not recognized: '" + encoding + "' (searched as: '" + enc + "')")
      }
    }
  }

  /** Encodes a `string` into bytes. */
  encode (str: string, ...args: [...Args, options?: EncodeOptions & { invalidCharHandler?: undefined }]): Bytes
  encode (str: string, ...args: [...Args, options?: EncodeOptions]): Bytes | null
  encode (this: Converter<Bytes>, str: string, encoding?: Encoding | EncodeOptions, options?: EncodeOptions): Bytes | null {
    if (typeof str !== "string") {
      throw new TypeError("iconv-lite can only encode() strings.")
    }

    const encoder = this.getEncoder(encoding as Encoding, options)
    // Codecs with a complete-input path can avoid streaming state and concatenation.
    if (encoder.encode) return encoder.encode(str)

    const res = encoder.write(str)
    if (res === null) return null
    const trail = encoder.end()
    if (trail === null) return null

    return (trail && trail.length > 0) ? this.backend.concatByteResults([res, trail]) : res
  }

  /** Decodes bytes into a `string`. Accepts any `ArrayBuffer`, `SharedArrayBuffer` or view of one, such as `Buffer`. */
  decode (buf: ArrayBufferLike | ArrayBufferView, ...args: [...Args, options?: DecodeOptions]): string
  decode (this: Converter<Bytes>, buf: ArrayBufferLike | ArrayBufferView, encoding?: Encoding | DecodeOptions, options?: DecodeOptions): string {
    if (typeof buf === "string") {
      throw new TypeError("iconv-lite can't decode() strings. Please pass Buffer or Uint8Array instead.")
    }
    const bytes = buf instanceof Uint8Array ? buf : toBytes(buf)
    const decoder = this.#createDecoder(this.getCodec(encoding as Encoding), options)
    // Codecs with a complete-input path can avoid streaming buffers and copies.
    if (decoder.decode) return decoder.decode(bytes)
    const res = decoder.write(bytes)
    const trail = decoder.end()

    return trail ? (res + trail) : res
  }

  /** Creates and returns a low-level encoder stream. */
  getEncoder (...args: [...Args, options?: EncodeOptions & { invalidCharHandler?: undefined }]): EncoderStream<Bytes, false>
  getEncoder (...args: [...Args, options?: EncodeOptions]): EncoderStream<Bytes>
  getEncoder (encoding?: Encoding | EncodeOptions, options?: EncodeOptions): EncoderStream<Bytes> {
    if (options?.invalidCharHandler !== undefined && typeof options.invalidCharHandler !== "function") {
      throw new TypeError("invalidCharHandler must be a function")
    }
    const codec = this.getCodec(encoding as Encoding)

    let encoder
    if ("createEncoder" in codec && codec.createEncoder) {
      encoder = codec.createEncoder(options, this as unknown as WebIconv<Bytes>)
    } else {
      const Encoder = (codec as ConstructorCodec<Bytes>).encoder
      encoder = new Encoder(options, codec as ConstructorCodec<Bytes>, this.backend)
    }

    if (codec.bomAware && options && options.addBOM) { encoder = new PrependBOM(encoder) }

    return encoder
  }

  /** Creates and returns a low-level decoder stream, which accepts the same input as `decode()`. */
  getDecoder (...args: [...Args, options?: DecodeOptions]): DecoderStream<ArrayBufferLike | ArrayBufferView>
  getDecoder (encoding?: Encoding | DecodeOptions, options?: DecodeOptions): DecoderStream<ArrayBufferLike | ArrayBufferView> {
    const codec = this.getCodec(encoding as Encoding)
    if (!options?.fatal) return new InputDecoder(this.#createDecoder(codec, options))

    const captured = { ...options }
    return new InputDecoder(new FatalDecoder(() => this.#createDecoder(codec, captured)))
  }

  #createDecoder (codec: Codec<Bytes>, options: DecodeOptions | undefined): DecoderStream {
    let decoder
    if ("createDecoder" in codec && codec.createDecoder) {
      decoder = codec.createDecoder(options, this as unknown as WebIconv<Bytes>)
    } else {
      const Decoder = (codec as ConstructorCodec<Bytes>).decoder
      decoder = new Decoder(options, codec as ConstructorCodec<Bytes>, this.backend)
    }

    if (codec.bomAware && !(options && options.stripBOM === false)) { decoder = new StripBOM(decoder, options) }

    return decoder
  }

  /** @readonly Whether the environment provides the TransformStream used by Web Streams. */
  get supportsWebStreams () {
    return typeof TransformStream === "function"
  }

  /** Creates a Web TransformStream from strings to encoded bytes. Available without setup. */
  encodeWebStream (...args: [...Args, options?: EncodeOptions]): TransformStream<string, Bytes>
  encodeWebStream (this: Converter<Bytes>, encoding?: Encoding | EncodeOptions, options?: EncodeOptions) {
    this.#checkWebStreams()
    return createEncodeWebStream(this.getEncoder(encoding as Encoding, options))
  }

  /** Creates a Web TransformStream from encoded bytes to strings. Available without setup. */
  decodeWebStream (...args: [...Args, options?: DecodeOptions]): ReturnType<typeof createDecodeWebStream>
  decodeWebStream (this: Converter<Bytes>, encoding?: Encoding | DecodeOptions, options?: DecodeOptions) {
    this.#checkWebStreams()
    return createDecodeWebStream(this.getDecoder(encoding as Encoding, options))
  }

  #checkWebStreams () {
    if (!this.supportsWebStreams) throw new Error("iconv-lite Web Streams require a global TransformStream implementation.")
  }
}

// Some environments, such as browsers, may not load JavaScript files as UTF-8
/* v8 ignore next 3 -- only a bundle served in the wrong charset reaches this */
if ("Ā".charCodeAt(0) !== 0x100) {
  console.error("iconv-lite warning: js files use non-utf8 encoding. See https://github.com/pillarjs/iconv-lite/blob/HEAD/docs/working-with-encodings.md#serve-bundles-as-utf-8 for more info.")
}
