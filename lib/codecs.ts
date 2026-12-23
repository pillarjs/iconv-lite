import type { EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "./iconv.js"
import type { EncodingDefinitions } from "./encoding-registry.js"
import Iconv from "./iconv.js"
import backend from "../backends/web.js"

/** The conversion API of one encoding, from `iconv-lite/codecs`. */
export interface NamedCodec {
  /** Encodes a `string` into a `Uint8Array`. */
  encode(str: string, options?: EncodeOptions & { invalidCharHandler?: undefined }): Uint8Array;
  encode(str: string, options?: EncodeOptions): Uint8Array | null;
  /** Decodes a `Uint8Array` into a `string`. */
  decode(bytes: Uint8Array, options?: DecodeOptions): string;
  /** Creates a low-level encoder stream. */
  getEncoder(options?: EncodeOptions & { invalidCharHandler?: undefined }): EncoderStream<Uint8Array, false>;
  getEncoder(options?: EncodeOptions): EncoderStream<Uint8Array>;
  /** Creates a low-level decoder stream. */
  getDecoder(options?: DecodeOptions): DecoderStream;
  /** Creates a Web TransformStream from strings to encoded bytes. */
  encodeWebStream(options?: EncodeOptions): ReturnType<Iconv<Uint8Array>["encodeWebStream"]>;
  /** Creates a Web TransformStream from encoded bytes to strings. */
  decodeWebStream(options?: DecodeOptions): ReturnType<Iconv<Uint8Array>["decodeWebStream"]>;
}

/** {@link NamedCodec} without overloads, so the generated codecs need no parameter types. */
export interface CodecMethods {
  encode(str: string, options?: EncodeOptions): Uint8Array;
  decode(bytes: Uint8Array, options?: DecodeOptions): string;
  getEncoder(options?: EncodeOptions): EncoderStream<Uint8Array, false>;
  getDecoder(options?: DecodeOptions): DecoderStream;
  encodeWebStream(options?: EncodeOptions): ReturnType<NamedCodec["encodeWebStream"]>;
  decodeWebStream(options?: DecodeOptions): ReturnType<NamedCodec["decodeWebStream"]>;
}

// The shared instance as codecs call it. Only an invalidCharHandler can cancel encoding,
// so the non-null results are narrowed back by NamedCodec's overloads.
interface CodecIconv {
  encode(str: string, label: string, options?: EncodeOptions): Uint8Array;
  decode(bytes: Uint8Array, label: string, options?: DecodeOptions): string;
  getEncoder(label: string, options?: EncodeOptions): EncoderStream<Uint8Array, false>;
  getDecoder(label: string, options?: DecodeOptions): DecoderStream;
  encodeWebStream(label: string, options?: EncodeOptions): ReturnType<NamedCodec["encodeWebStream"]>;
  decodeWebStream(label: string, options?: DecodeOptions): ReturnType<NamedCodec["decodeWebStream"]>;
}

let iconv: Iconv<Uint8Array> | undefined
const registered = new WeakSet<object>()

/** Returns the shared instance, after registering `definitions` once; importing a codec runs no code. */
export function use (definitions: object) {
  iconv ??= new Iconv(backend)
  if (!registered.has(definitions)) {
    iconv.addEncoding(definitions as EncodingDefinitions<Uint8Array>)
    registered.add(definitions)
  }
  return iconv as CodecIconv
}
