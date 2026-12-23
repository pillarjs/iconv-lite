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

let iconv: Iconv<Uint8Array> | undefined
const registered = new WeakSet<object>()

// Codecs register their definitions on first use, so importing one runs no code.
function use (definitions: object) {
  iconv ??= new Iconv(backend)
  if (!registered.has(definitions)) {
    iconv.addEncoding(definitions as EncodingDefinitions<Uint8Array>)
    registered.add(definitions)
  }
  return iconv
}

// Casts match NamedCodec's overloads: only an invalidCharHandler can cancel and return null.
export function encode (definitions: object, label: string, str: string, options?: EncodeOptions) {
  return use(definitions).encode(str, label, options) as Uint8Array
}

export function decode (definitions: object, label: string, bytes: Uint8Array, options?: DecodeOptions) {
  return use(definitions).decode(bytes, label, options)
}

export function getEncoder (definitions: object, label: string, options?: EncodeOptions) {
  return use(definitions).getEncoder(label, options) as EncoderStream<Uint8Array, false>
}

export function getDecoder (definitions: object, label: string, options?: DecodeOptions) {
  return use(definitions).getDecoder(label, options)
}

export function encodeWebStream (definitions: object, label: string, options?: EncodeOptions) {
  return use(definitions).encodeWebStream(label, options)
}

export function decodeWebStream (definitions: object, label: string, options?: DecodeOptions) {
  return use(definitions).decodeWebStream(label, options)
}
