import type { Iconv } from "./iconv-node.js"
import NodeIconv from "./iconv-node.js"
export type { Iconv } from "./iconv-node.js"
export type { WebIconv, Backend, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream, Encoding, BuiltinEncoding } from "./iconv.js"
export type { Codec, FactoryCodec, ConstructorCodec, CodecOptions, CodecConstructor, EncodingDefinition, EncodingDefinitions, AddEncodingOptions } from "./encoding-registry.js"

// Preserve the core entry point used by Node and callers configuring a backend.
const iconv: Iconv = new NodeIconv<Buffer>()
export default iconv

export const encode: Iconv["encode"] = iconv.encode
export const decode: Iconv["decode"] = iconv.decode
export const encodingExists: Iconv["encodingExists"] = iconv.encodingExists
export const getEncodings: Iconv["getEncodings"] = iconv.getEncodings
export const addEncoding: Iconv["addEncoding"] = iconv.addEncoding
export const toEncoding: Iconv["toEncoding"] = iconv.toEncoding
export const fromEncoding: Iconv["fromEncoding"] = iconv.fromEncoding
export const getCodec: Iconv["getCodec"] = iconv.getCodec
export const getEncoder: Iconv["getEncoder"] = iconv.getEncoder
export const getDecoder: Iconv["getDecoder"] = iconv.getDecoder
export const encodeStream: Iconv["encodeStream"] = iconv.encodeStream
export const decodeStream: Iconv["decodeStream"] = iconv.decodeStream
export const encodeWebStream: Iconv["encodeWebStream"] = iconv.encodeWebStream
export const decodeWebStream: Iconv["decodeWebStream"] = iconv.decodeWebStream
export const setBackend: Iconv["setBackend"] = iconv.setBackend
