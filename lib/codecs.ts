import type { EncodeOptions, DecodeOptions, EncoderStream, DecoderStream, Encoding } from "./iconv.js"
import type { Codec, EncodingDefinitions } from "./encoding-registry.js"
import Converter from "./conversion.js"
import backend from "../backends/web.js"

/** The conversion API of one encoding, from `iconv-lite/codecs`. */
export interface NamedCodec extends Pick<Converter<Uint8Array, []>, keyof CodecMethods> {}

// NamedCodec without overloads, so the generated codecs need no parameter types. Only an
// invalidCharHandler can cancel encoding, so NamedCodec's overloads narrow the non-null results back.
export interface CodecMethods<Args extends [] | [label: string] = []> {
  encode(str: string, ...args: [...Args, options?: EncodeOptions]): Uint8Array;
  decode(bytes: Uint8Array, ...args: [...Args, options?: DecodeOptions]): string;
  getEncoder(...args: [...Args, options?: EncodeOptions]): EncoderStream<Uint8Array, false>;
  getDecoder(...args: [...Args, options?: DecodeOptions]): DecoderStream;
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

/** Returns the runner for `definitions`, created on first use; importing a codec runs no code. */
export function use (definitions: object) {
  let runner = runners.get(definitions)
  if (!runner) {
    runner = new CodecRunner(definitions as EncodingDefinitions<Uint8Array>)
    runners.set(definitions, runner)
  }
  return runner as unknown as CodecMethods<[label: string]>
}
