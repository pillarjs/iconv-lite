import type { WebIconv } from "./iconv.js"
import Iconv from "./iconv.js"
import backend from "../backends/web.js"
import createRegistry from "../encodings/index.js"
export type { WebIconv as Iconv, Backend, EncodeOptions, DecodeOptions, EncoderStream, DecoderStream, Encoding, BuiltinEncoding } from "./iconv.js"
export type { Codec, FactoryCodec, ConstructorCodec, CodecOptions, CodecConstructor, EncodingDefinition, EncodingDefinitions, AddEncodingOptions } from "./encoding-registry.js"

const iconv: WebIconv = new Iconv(backend, createRegistry)
export default iconv

export const encode: WebIconv["encode"] = iconv.encode
export const decode: WebIconv["decode"] = iconv.decode
export const encodingExists: WebIconv["encodingExists"] = iconv.encodingExists
export const getEncodings: WebIconv["getEncodings"] = iconv.getEncodings
export const addEncoding: WebIconv["addEncoding"] = iconv.addEncoding
export const toEncoding: WebIconv["toEncoding"] = iconv.toEncoding
export const fromEncoding: WebIconv["fromEncoding"] = iconv.fromEncoding
export const getCodec: WebIconv["getCodec"] = iconv.getCodec
export const getEncoder: WebIconv["getEncoder"] = iconv.getEncoder
export const getDecoder: WebIconv["getDecoder"] = iconv.getDecoder
export const encodeWebStream: WebIconv["encodeWebStream"] = iconv.encodeWebStream
export const decodeWebStream: WebIconv["decodeWebStream"] = iconv.decodeWebStream
export const setBackend: WebIconv["setBackend"] = iconv.setBackend
