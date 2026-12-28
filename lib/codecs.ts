import type { EncodeOptions, DecodeOptions, EncoderStream, DecoderStream, Encoding } from "./iconv.js"
import type { Codec, EncodingDefinitions } from "./encoding-registry.js"
import Converter from "./conversion.js"
import backend from "../backends/web.js"

/** The conversion API of one encoding, from `iconv-lite/codecs`. */
export interface NamedCodec extends Pick<Converter<Uint8Array, []>, keyof CodecMethods> {}

// NamedCodec without overloads, so codec() needs no parameter types. Only an
// invalidCharHandler can cancel encoding, so NamedCodec's overloads narrow the non-null results back.
interface CodecMethods<Args extends [] | [label: string] = []> {
  encode(str: string, ...args: [...Args, options?: EncodeOptions]): Uint8Array;
  decode(bytes: ArrayBufferLike | ArrayBufferView, ...args: [...Args, options?: DecodeOptions]): string;
  getEncoder(...args: [...Args, options?: EncodeOptions]): EncoderStream<Uint8Array, false>;
  getDecoder(...args: [...Args, options?: DecodeOptions]): DecoderStream<ArrayBufferLike | ArrayBufferView>;
  encodeWebStream(...args: [...Args, options?: EncodeOptions]): ReturnType<NamedCodec["encodeWebStream"]>;
  decodeWebStream(...args: [...Args, options?: DecodeOptions]): ReturnType<NamedCodec["decodeWebStream"]>;
}

// Converts with the codecs of one definitions object, without Iconv's registry and label cache.
// Built-in codecs use only `backend`, `getEncoder` and `getDecoder` of the instance they receive.
class CodecRunner extends Converter<Uint8Array> {
  #definitions: EncodingDefinitions<Uint8Array>
  #codecs: Record<string, Codec<Uint8Array>> = Object.create(null)

  constructor (definitions: EncodingDefinitions<Uint8Array>) {
    super()
    this.#definitions = definitions
  }

  get backend () { return backend }

  getCodec (encoding: Encoding) {
    return this.#codecs[this.resolveCodec(this.#definitions, this.#codecs, encoding)]
  }
}

const runners = new WeakMap<object, CodecRunner>()

// Returns the runner for `definitions`, created on first use.
function use (definitions: object) {
  let runner = runners.get(definitions)
  if (!runner) {
    runner = new CodecRunner(definitions as EncodingDefinitions<Uint8Array>)
    runners.set(definitions, runner)
  }
  return runner as unknown as CodecMethods<[label: string]>
}

/** Creates the codec that converts `label` with `definitions`. */
// It has no side effects, so bundlers that analyze function bodies drop the codecs an application doesn't import.
export function codec (definitions: object, label: string): NamedCodec {
  return {
    encode: (s, o) => use(definitions).encode(s, label, o),
    decode: (b, o) => use(definitions).decode(b, label, o),
    getEncoder: o => use(definitions).getEncoder(label, o),
    getDecoder: o => use(definitions).getDecoder(label, o),
    encodeWebStream: o => use(definitions).encodeWebStream(label, o),
    decodeWebStream: o => use(definitions).decodeWebStream(label, o)
  } satisfies CodecMethods
}
