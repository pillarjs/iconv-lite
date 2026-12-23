// Generated codec exports. Don't edit manually. Regenerate using generation/gen-codecs.ts script.
// Each codec is an object literal, so bundlers drop the codecs and tables that an application doesn't import.
import type { EncodeOptions, DecodeOptions } from "./iconv.js"
import type { NamedCodec } from "./codecs.js"
import * as api from "./codecs.js"
import internal from "../encodings/internal.js"
import * as utf16Module from "../encodings/utf16.js"
import * as utf32Module from "../encodings/utf32.js"
import * as utf7Module from "../encodings/utf7.js"
import * as eucjpModule from "../encodings/eucjp.js"
import * as iso2022jpModule from "../encodings/iso2022jp.js"
import { _dbcs } from "../encodings/dbcs-codec.js"
import { _sbcs } from "../encodings/sbcs-codec.js"
import * as dbcsData from "../encodings/dbcs-data.js"
import * as sbcsData from "../encodings/sbcs-data.js"
import * as sbcsGenerated from "../encodings/sbcs-data-generated.js"
export type { NamedCodec, EncodeOptions, DecodeOptions }
export type { EncoderStream, DecoderStream } from "./iconv.js"

export const utf8: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(internal, "utf8", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(internal, "utf8", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(internal, "utf8", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(internal, "utf8", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(internal, "utf8", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(internal, "utf8", o)
}

export const cesu8: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(internal, "cesu8", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(internal, "cesu8", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(internal, "cesu8", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(internal, "cesu8", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(internal, "cesu8", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(internal, "cesu8", o)
}

export const binary: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(internal, "binary", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(internal, "binary", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(internal, "binary", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(internal, "binary", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(internal, "binary", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(internal, "binary", o)
}

export const base64: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(internal, "base64", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(internal, "base64", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(internal, "base64", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(internal, "base64", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(internal, "base64", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(internal, "base64", o)
}

export const hex: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(internal, "hex", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(internal, "hex", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(internal, "hex", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(internal, "hex", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(internal, "hex", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(internal, "hex", o)
}

export const utf32: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf32Module, "utf32", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf32Module, "utf32", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf32Module, "utf32", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf32Module, "utf32", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf32Module, "utf32", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf32Module, "utf32", o)
}

export const utf32be: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf32Module, "utf32be", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf32Module, "utf32be", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf32Module, "utf32be", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf32Module, "utf32be", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf32Module, "utf32be", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf32Module, "utf32be", o)
}

export const utf32le: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf32Module, "utf32le", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf32Module, "utf32le", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf32Module, "utf32le", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf32Module, "utf32le", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf32Module, "utf32le", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf32Module, "utf32le", o)
}

export const utf16: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf16Module, "utf16", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf16Module, "utf16", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf16Module, "utf16", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf16Module, "utf16", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf16Module, "utf16", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf16Module, "utf16", o)
}

export const utf16be: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf16Module, "utf16be", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf16Module, "utf16be", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf16Module, "utf16be", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf16Module, "utf16be", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf16Module, "utf16be", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf16Module, "utf16be", o)
}

export const utf16le: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf16Module, "utf16le", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf16Module, "utf16le", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf16Module, "utf16le", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf16Module, "utf16le", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf16Module, "utf16le", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf16Module, "utf16le", o)
}

export const utf7: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf7Module, "utf7", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf7Module, "utf7", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf7Module, "utf7", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf7Module, "utf7", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf7Module, "utf7", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf7Module, "utf7", o)
}

export const utf7imap: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(utf7Module, "utf7imap", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(utf7Module, "utf7imap", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(utf7Module, "utf7imap", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(utf7Module, "utf7imap", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(utf7Module, "utf7imap", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(utf7Module, "utf7imap", o)
}

export const eucjp: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(eucjpModule, "eucjp", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(eucjpModule, "eucjp", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(eucjpModule, "eucjp", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(eucjpModule, "eucjp", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(eucjpModule, "eucjp", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(eucjpModule, "eucjp", o)
}

export const iso2022jp: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso2022jpModule, "iso2022jp", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso2022jpModule, "iso2022jp", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso2022jpModule, "iso2022jp", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso2022jpModule, "iso2022jp", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso2022jpModule, "iso2022jp", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso2022jpModule, "iso2022jp", o)
}

const xuserdefined_ = { _sbcs, xuserdefined: sbcsData.xuserdefined }
export const xuserdefined: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(xuserdefined_, "xuserdefined", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(xuserdefined_, "xuserdefined", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(xuserdefined_, "xuserdefined", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(xuserdefined_, "xuserdefined", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(xuserdefined_, "xuserdefined", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(xuserdefined_, "xuserdefined", o)
}

const maccenteuro_ = { _sbcs, maccenteuro: sbcsData.maccenteuro }
export const maccenteuro: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(maccenteuro_, "maccenteuro", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(maccenteuro_, "maccenteuro", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(maccenteuro_, "maccenteuro", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(maccenteuro_, "maccenteuro", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(maccenteuro_, "maccenteuro", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(maccenteuro_, "maccenteuro", o)
}

const cp808_ = { _sbcs, cp808: sbcsData.cp808 }
export const cp808: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp808_, "cp808", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp808_, "cp808", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp808_, "cp808", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp808_, "cp808", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp808_, "cp808", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp808_, "cp808", o)
}

const mik_ = { _sbcs, mik: sbcsData.mik }
export const mik: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(mik_, "mik", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(mik_, "mik", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(mik_, "mik", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(mik_, "mik", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(mik_, "mik", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(mik_, "mik", o)
}

const cp720_ = { _sbcs, cp720: sbcsData.cp720 }
export const cp720: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp720_, "cp720", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp720_, "cp720", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp720_, "cp720", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp720_, "cp720", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp720_, "cp720", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp720_, "cp720", o)
}

const cp21866_ = { _sbcs, cp21866: sbcsGenerated.koi8u }
export const cp21866: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp21866_, "cp21866", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp21866_, "cp21866", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp21866_, "cp21866", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp21866_, "cp21866", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp21866_, "cp21866", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp21866_, "cp21866", o)
}

const windows874_ = { _sbcs, windows874: sbcsGenerated.windows874 }
export const windows874: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows874_, "windows874", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows874_, "windows874", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows874_, "windows874", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows874_, "windows874", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows874_, "windows874", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows874_, "windows874", o)
}

const windows1250_ = { _sbcs, windows1250: sbcsGenerated.windows1250 }
export const windows1250: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1250_, "windows1250", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1250_, "windows1250", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1250_, "windows1250", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1250_, "windows1250", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1250_, "windows1250", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1250_, "windows1250", o)
}

const windows1251_ = { _sbcs, windows1251: sbcsGenerated.windows1251 }
export const windows1251: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1251_, "windows1251", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1251_, "windows1251", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1251_, "windows1251", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1251_, "windows1251", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1251_, "windows1251", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1251_, "windows1251", o)
}

const windows1252_ = { _sbcs, windows1252: sbcsGenerated.windows1252 }
export const windows1252: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1252_, "windows1252", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1252_, "windows1252", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1252_, "windows1252", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1252_, "windows1252", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1252_, "windows1252", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1252_, "windows1252", o)
}

const windows1253_ = { _sbcs, windows1253: sbcsGenerated.windows1253 }
export const windows1253: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1253_, "windows1253", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1253_, "windows1253", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1253_, "windows1253", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1253_, "windows1253", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1253_, "windows1253", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1253_, "windows1253", o)
}

const windows1254_ = { _sbcs, windows1254: sbcsGenerated.windows1254 }
export const windows1254: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1254_, "windows1254", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1254_, "windows1254", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1254_, "windows1254", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1254_, "windows1254", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1254_, "windows1254", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1254_, "windows1254", o)
}

const windows1255_ = { _sbcs, windows1255: sbcsGenerated.windows1255 }
export const windows1255: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1255_, "windows1255", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1255_, "windows1255", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1255_, "windows1255", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1255_, "windows1255", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1255_, "windows1255", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1255_, "windows1255", o)
}

const windows1256_ = { _sbcs, windows1256: sbcsGenerated.windows1256 }
export const windows1256: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1256_, "windows1256", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1256_, "windows1256", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1256_, "windows1256", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1256_, "windows1256", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1256_, "windows1256", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1256_, "windows1256", o)
}

const windows1257_ = { _sbcs, windows1257: sbcsGenerated.windows1257 }
export const windows1257: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1257_, "windows1257", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1257_, "windows1257", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1257_, "windows1257", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1257_, "windows1257", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1257_, "windows1257", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1257_, "windows1257", o)
}

const windows1258_ = { _sbcs, windows1258: sbcsGenerated.windows1258 }
export const windows1258: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(windows1258_, "windows1258", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(windows1258_, "windows1258", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(windows1258_, "windows1258", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(windows1258_, "windows1258", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(windows1258_, "windows1258", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(windows1258_, "windows1258", o)
}

const cp28591_ = { _sbcs, cp28591: sbcsGenerated.iso88591 }
export const cp28591: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp28591_, "cp28591", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp28591_, "cp28591", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp28591_, "cp28591", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp28591_, "cp28591", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp28591_, "cp28591", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp28591_, "cp28591", o)
}

const iso88592_ = { _sbcs, iso88592: sbcsGenerated.iso88592 }
export const iso88592: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88592_, "iso88592", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88592_, "iso88592", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88592_, "iso88592", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88592_, "iso88592", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88592_, "iso88592", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88592_, "iso88592", o)
}

const iso88593_ = { _sbcs, iso88593: sbcsGenerated.iso88593 }
export const iso88593: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88593_, "iso88593", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88593_, "iso88593", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88593_, "iso88593", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88593_, "iso88593", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88593_, "iso88593", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88593_, "iso88593", o)
}

const iso88594_ = { _sbcs, iso88594: sbcsGenerated.iso88594 }
export const iso88594: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88594_, "iso88594", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88594_, "iso88594", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88594_, "iso88594", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88594_, "iso88594", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88594_, "iso88594", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88594_, "iso88594", o)
}

const iso88595_ = { _sbcs, iso88595: sbcsGenerated.iso88595 }
export const iso88595: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88595_, "iso88595", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88595_, "iso88595", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88595_, "iso88595", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88595_, "iso88595", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88595_, "iso88595", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88595_, "iso88595", o)
}

const iso88596_ = { _sbcs, iso88596: sbcsGenerated.iso88596 }
export const iso88596: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88596_, "iso88596", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88596_, "iso88596", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88596_, "iso88596", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88596_, "iso88596", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88596_, "iso88596", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88596_, "iso88596", o)
}

const iso88597_ = { _sbcs, iso88597: sbcsGenerated.iso88597 }
export const iso88597: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88597_, "iso88597", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88597_, "iso88597", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88597_, "iso88597", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88597_, "iso88597", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88597_, "iso88597", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88597_, "iso88597", o)
}

const iso88598_ = { _sbcs, iso88598: sbcsGenerated.iso88598 }
export const iso88598: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso88598_, "iso88598", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso88598_, "iso88598", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso88598_, "iso88598", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso88598_, "iso88598", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso88598_, "iso88598", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso88598_, "iso88598", o)
}

const cp28599_ = { _sbcs, cp28599: sbcsGenerated.iso88599 }
export const cp28599: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp28599_, "cp28599", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp28599_, "cp28599", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp28599_, "cp28599", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp28599_, "cp28599", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp28599_, "cp28599", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp28599_, "cp28599", o)
}

const iso885910_ = { _sbcs, iso885910: sbcsGenerated.iso885910 }
export const iso885910: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso885910_, "iso885910", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso885910_, "iso885910", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso885910_, "iso885910", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso885910_, "iso885910", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso885910_, "iso885910", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso885910_, "iso885910", o)
}

const cp28601_ = { _sbcs, cp28601: sbcsGenerated.iso885911 }
export const cp28601: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp28601_, "cp28601", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp28601_, "cp28601", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp28601_, "cp28601", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp28601_, "cp28601", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp28601_, "cp28601", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp28601_, "cp28601", o)
}

const iso885913_ = { _sbcs, iso885913: sbcsGenerated.iso885913 }
export const iso885913: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso885913_, "iso885913", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso885913_, "iso885913", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso885913_, "iso885913", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso885913_, "iso885913", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso885913_, "iso885913", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso885913_, "iso885913", o)
}

const iso885914_ = { _sbcs, iso885914: sbcsGenerated.iso885914 }
export const iso885914: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso885914_, "iso885914", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso885914_, "iso885914", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso885914_, "iso885914", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso885914_, "iso885914", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso885914_, "iso885914", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso885914_, "iso885914", o)
}

const iso885915_ = { _sbcs, iso885915: sbcsGenerated.iso885915 }
export const iso885915: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso885915_, "iso885915", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso885915_, "iso885915", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso885915_, "iso885915", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso885915_, "iso885915", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso885915_, "iso885915", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso885915_, "iso885915", o)
}

const iso885916_ = { _sbcs, iso885916: sbcsGenerated.iso885916 }
export const iso885916: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso885916_, "iso885916", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso885916_, "iso885916", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso885916_, "iso885916", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso885916_, "iso885916", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso885916_, "iso885916", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso885916_, "iso885916", o)
}

const cp437_ = { _sbcs, cp437: sbcsGenerated.cp437 }
export const cp437: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp437_, "cp437", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp437_, "cp437", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp437_, "cp437", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp437_, "cp437", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp437_, "cp437", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp437_, "cp437", o)
}

const cp737_ = { _sbcs, cp737: sbcsGenerated.cp737 }
export const cp737: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp737_, "cp737", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp737_, "cp737", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp737_, "cp737", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp737_, "cp737", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp737_, "cp737", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp737_, "cp737", o)
}

const cp775_ = { _sbcs, cp775: sbcsGenerated.cp775 }
export const cp775: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp775_, "cp775", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp775_, "cp775", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp775_, "cp775", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp775_, "cp775", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp775_, "cp775", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp775_, "cp775", o)
}

const cp850_ = { _sbcs, cp850: sbcsGenerated.cp850 }
export const cp850: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp850_, "cp850", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp850_, "cp850", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp850_, "cp850", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp850_, "cp850", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp850_, "cp850", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp850_, "cp850", o)
}

const cp852_ = { _sbcs, cp852: sbcsGenerated.cp852 }
export const cp852: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp852_, "cp852", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp852_, "cp852", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp852_, "cp852", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp852_, "cp852", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp852_, "cp852", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp852_, "cp852", o)
}

const cp855_ = { _sbcs, cp855: sbcsGenerated.cp855 }
export const cp855: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp855_, "cp855", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp855_, "cp855", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp855_, "cp855", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp855_, "cp855", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp855_, "cp855", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp855_, "cp855", o)
}

const cp856_ = { _sbcs, cp856: sbcsGenerated.cp856 }
export const cp856: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp856_, "cp856", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp856_, "cp856", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp856_, "cp856", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp856_, "cp856", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp856_, "cp856", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp856_, "cp856", o)
}

const cp857_ = { _sbcs, cp857: sbcsGenerated.cp857 }
export const cp857: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp857_, "cp857", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp857_, "cp857", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp857_, "cp857", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp857_, "cp857", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp857_, "cp857", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp857_, "cp857", o)
}

const cp858_ = { _sbcs, cp858: sbcsGenerated.cp858 }
export const cp858: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp858_, "cp858", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp858_, "cp858", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp858_, "cp858", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp858_, "cp858", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp858_, "cp858", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp858_, "cp858", o)
}

const cp860_ = { _sbcs, cp860: sbcsGenerated.cp860 }
export const cp860: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp860_, "cp860", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp860_, "cp860", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp860_, "cp860", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp860_, "cp860", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp860_, "cp860", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp860_, "cp860", o)
}

const cp861_ = { _sbcs, cp861: sbcsGenerated.cp861 }
export const cp861: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp861_, "cp861", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp861_, "cp861", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp861_, "cp861", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp861_, "cp861", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp861_, "cp861", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp861_, "cp861", o)
}

const cp862_ = { _sbcs, cp862: sbcsGenerated.cp862 }
export const cp862: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp862_, "cp862", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp862_, "cp862", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp862_, "cp862", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp862_, "cp862", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp862_, "cp862", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp862_, "cp862", o)
}

const cp863_ = { _sbcs, cp863: sbcsGenerated.cp863 }
export const cp863: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp863_, "cp863", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp863_, "cp863", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp863_, "cp863", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp863_, "cp863", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp863_, "cp863", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp863_, "cp863", o)
}

const cp864_ = { _sbcs, cp864: sbcsGenerated.cp864 }
export const cp864: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp864_, "cp864", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp864_, "cp864", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp864_, "cp864", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp864_, "cp864", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp864_, "cp864", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp864_, "cp864", o)
}

const cp865_ = { _sbcs, cp865: sbcsGenerated.cp865 }
export const cp865: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp865_, "cp865", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp865_, "cp865", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp865_, "cp865", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp865_, "cp865", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp865_, "cp865", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp865_, "cp865", o)
}

const ibm866_ = { _sbcs, cp866: sbcsGenerated.cp866 }
export const ibm866: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(ibm866_, "cp866", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(ibm866_, "cp866", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(ibm866_, "cp866", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(ibm866_, "cp866", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(ibm866_, "cp866", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(ibm866_, "cp866", o)
}

const cp869_ = { _sbcs, cp869: sbcsGenerated.cp869 }
export const cp869: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp869_, "cp869", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp869_, "cp869", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp869_, "cp869", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp869_, "cp869", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp869_, "cp869", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp869_, "cp869", o)
}

const cp922_ = { _sbcs, cp922: sbcsGenerated.cp922 }
export const cp922: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp922_, "cp922", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp922_, "cp922", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp922_, "cp922", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp922_, "cp922", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp922_, "cp922", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp922_, "cp922", o)
}

const cp1046_ = { _sbcs, cp1046: sbcsGenerated.cp1046 }
export const cp1046: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1046_, "cp1046", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1046_, "cp1046", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1046_, "cp1046", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1046_, "cp1046", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1046_, "cp1046", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1046_, "cp1046", o)
}

const cp1124_ = { _sbcs, cp1124: sbcsGenerated.cp1124 }
export const cp1124: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1124_, "cp1124", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1124_, "cp1124", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1124_, "cp1124", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1124_, "cp1124", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1124_, "cp1124", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1124_, "cp1124", o)
}

const cp1125_ = { _sbcs, cp1125: sbcsGenerated.cp1125 }
export const cp1125: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1125_, "cp1125", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1125_, "cp1125", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1125_, "cp1125", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1125_, "cp1125", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1125_, "cp1125", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1125_, "cp1125", o)
}

const cp1129_ = { _sbcs, cp1129: sbcsGenerated.cp1129 }
export const cp1129: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1129_, "cp1129", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1129_, "cp1129", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1129_, "cp1129", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1129_, "cp1129", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1129_, "cp1129", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1129_, "cp1129", o)
}

const cp1133_ = { _sbcs, cp1133: sbcsGenerated.cp1133 }
export const cp1133: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1133_, "cp1133", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1133_, "cp1133", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1133_, "cp1133", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1133_, "cp1133", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1133_, "cp1133", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1133_, "cp1133", o)
}

const cp1161_ = { _sbcs, cp1161: sbcsGenerated.cp1161 }
export const cp1161: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1161_, "cp1161", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1161_, "cp1161", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1161_, "cp1161", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1161_, "cp1161", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1161_, "cp1161", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1161_, "cp1161", o)
}

const cp1162_ = { _sbcs, cp1162: sbcsGenerated.cp1162 }
export const cp1162: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1162_, "cp1162", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1162_, "cp1162", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1162_, "cp1162", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1162_, "cp1162", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1162_, "cp1162", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1162_, "cp1162", o)
}

const cp1163_ = { _sbcs, cp1163: sbcsGenerated.cp1163 }
export const cp1163: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp1163_, "cp1163", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp1163_, "cp1163", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp1163_, "cp1163", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp1163_, "cp1163", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp1163_, "cp1163", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp1163_, "cp1163", o)
}

const maccroatian_ = { _sbcs, maccroatian: sbcsGenerated.maccroatian }
export const maccroatian: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(maccroatian_, "maccroatian", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(maccroatian_, "maccroatian", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(maccroatian_, "maccroatian", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(maccroatian_, "maccroatian", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(maccroatian_, "maccroatian", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(maccroatian_, "maccroatian", o)
}

const maccyrillic_ = { _sbcs, maccyrillic: sbcsGenerated.maccyrillic }
export const maccyrillic: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(maccyrillic_, "maccyrillic", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(maccyrillic_, "maccyrillic", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(maccyrillic_, "maccyrillic", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(maccyrillic_, "maccyrillic", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(maccyrillic_, "maccyrillic", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(maccyrillic_, "maccyrillic", o)
}

const macgreek_ = { _sbcs, macgreek: sbcsGenerated.macgreek }
export const macgreek: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macgreek_, "macgreek", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macgreek_, "macgreek", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macgreek_, "macgreek", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macgreek_, "macgreek", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macgreek_, "macgreek", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macgreek_, "macgreek", o)
}

const maciceland_ = { _sbcs, maciceland: sbcsGenerated.maciceland }
export const maciceland: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(maciceland_, "maciceland", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(maciceland_, "maciceland", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(maciceland_, "maciceland", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(maciceland_, "maciceland", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(maciceland_, "maciceland", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(maciceland_, "maciceland", o)
}

const macroman_ = { _sbcs, macroman: sbcsGenerated.macroman }
export const macroman: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macroman_, "macroman", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macroman_, "macroman", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macroman_, "macroman", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macroman_, "macroman", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macroman_, "macroman", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macroman_, "macroman", o)
}

const macromania_ = { _sbcs, macromania: sbcsGenerated.macromania }
export const macromania: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macromania_, "macromania", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macromania_, "macromania", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macromania_, "macromania", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macromania_, "macromania", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macromania_, "macromania", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macromania_, "macromania", o)
}

const macthai_ = { _sbcs, macthai: sbcsGenerated.macthai }
export const macthai: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macthai_, "macthai", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macthai_, "macthai", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macthai_, "macthai", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macthai_, "macthai", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macthai_, "macthai", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macthai_, "macthai", o)
}

const macturkish_ = { _sbcs, macturkish: sbcsGenerated.macturkish }
export const macturkish: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macturkish_, "macturkish", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macturkish_, "macturkish", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macturkish_, "macturkish", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macturkish_, "macturkish", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macturkish_, "macturkish", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macturkish_, "macturkish", o)
}

const macukraine_ = { _sbcs, macukraine: sbcsGenerated.macukraine }
export const macukraine: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macukraine_, "macukraine", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macukraine_, "macukraine", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macukraine_, "macukraine", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macukraine_, "macukraine", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macukraine_, "macukraine", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macukraine_, "macukraine", o)
}

const koi8r_ = { _sbcs, koi8r: sbcsGenerated.koi8r }
export const koi8r: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(koi8r_, "koi8r", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(koi8r_, "koi8r", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(koi8r_, "koi8r", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(koi8r_, "koi8r", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(koi8r_, "koi8r", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(koi8r_, "koi8r", o)
}

const koi8u_ = { _sbcs, koi8ru: sbcsGenerated.koi8ru }
export const koi8u: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(koi8u_, "koi8ru", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(koi8u_, "koi8ru", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(koi8u_, "koi8ru", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(koi8u_, "koi8ru", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(koi8u_, "koi8ru", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(koi8u_, "koi8ru", o)
}

const koi8t_ = { _sbcs, koi8t: sbcsGenerated.koi8t }
export const koi8t: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(koi8t_, "koi8t", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(koi8t_, "koi8t", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(koi8t_, "koi8t", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(koi8t_, "koi8t", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(koi8t_, "koi8t", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(koi8t_, "koi8t", o)
}

const armscii8_ = { _sbcs, armscii8: sbcsGenerated.armscii8 }
export const armscii8: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(armscii8_, "armscii8", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(armscii8_, "armscii8", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(armscii8_, "armscii8", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(armscii8_, "armscii8", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(armscii8_, "armscii8", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(armscii8_, "armscii8", o)
}

const rk1048_ = { _sbcs, rk1048: sbcsGenerated.rk1048 }
export const rk1048: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(rk1048_, "rk1048", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(rk1048_, "rk1048", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(rk1048_, "rk1048", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(rk1048_, "rk1048", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(rk1048_, "rk1048", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(rk1048_, "rk1048", o)
}

const tcvn_ = { _sbcs, tcvn: sbcsGenerated.tcvn }
export const tcvn: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(tcvn_, "tcvn", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(tcvn_, "tcvn", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(tcvn_, "tcvn", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(tcvn_, "tcvn", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(tcvn_, "tcvn", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(tcvn_, "tcvn", o)
}

const georgianacademy_ = { _sbcs, georgianacademy: sbcsGenerated.georgianacademy }
export const georgianacademy: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(georgianacademy_, "georgianacademy", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(georgianacademy_, "georgianacademy", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(georgianacademy_, "georgianacademy", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(georgianacademy_, "georgianacademy", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(georgianacademy_, "georgianacademy", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(georgianacademy_, "georgianacademy", o)
}

const georgianps_ = { _sbcs, georgianps: sbcsGenerated.georgianps }
export const georgianps: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(georgianps_, "georgianps", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(georgianps_, "georgianps", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(georgianps_, "georgianps", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(georgianps_, "georgianps", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(georgianps_, "georgianps", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(georgianps_, "georgianps", o)
}

const pt154_ = { _sbcs, pt154: sbcsGenerated.pt154 }
export const pt154: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(pt154_, "pt154", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(pt154_, "pt154", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(pt154_, "pt154", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(pt154_, "pt154", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(pt154_, "pt154", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(pt154_, "pt154", o)
}

const viscii_ = { _sbcs, viscii: sbcsGenerated.viscii }
export const viscii: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(viscii_, "viscii", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(viscii_, "viscii", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(viscii_, "viscii", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(viscii_, "viscii", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(viscii_, "viscii", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(viscii_, "viscii", o)
}

const iso646cn_ = { _sbcs, iso646cn: sbcsGenerated.iso646cn }
export const iso646cn: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso646cn_, "iso646cn", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso646cn_, "iso646cn", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso646cn_, "iso646cn", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso646cn_, "iso646cn", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso646cn_, "iso646cn", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso646cn_, "iso646cn", o)
}

const iso646jp_ = { _sbcs, iso646jp: sbcsGenerated.iso646jp }
export const iso646jp: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(iso646jp_, "iso646jp", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(iso646jp_, "iso646jp", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(iso646jp_, "iso646jp", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(iso646jp_, "iso646jp", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(iso646jp_, "iso646jp", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(iso646jp_, "iso646jp", o)
}

const hproman8_ = { _sbcs, hproman8: sbcsGenerated.hproman8 }
export const hproman8: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(hproman8_, "hproman8", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(hproman8_, "hproman8", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(hproman8_, "hproman8", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(hproman8_, "hproman8", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(hproman8_, "hproman8", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(hproman8_, "hproman8", o)
}

const macintosh_ = { _sbcs, macintosh: sbcsGenerated.macintosh }
export const macintosh: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(macintosh_, "macintosh", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(macintosh_, "macintosh", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(macintosh_, "macintosh", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(macintosh_, "macintosh", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(macintosh_, "macintosh", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(macintosh_, "macintosh", o)
}

const xmaccyrillic_ = { _sbcs, xmaccyrillic: sbcsGenerated.xmaccyrillic }
export const xmaccyrillic: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(xmaccyrillic_, "xmaccyrillic", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(xmaccyrillic_, "xmaccyrillic", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(xmaccyrillic_, "xmaccyrillic", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(xmaccyrillic_, "xmaccyrillic", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(xmaccyrillic_, "xmaccyrillic", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(xmaccyrillic_, "xmaccyrillic", o)
}

const shiftjis_ = { _dbcs, shiftjis: dbcsData.shiftjis }
export const shiftjis: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(shiftjis_, "shiftjis", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(shiftjis_, "shiftjis", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(shiftjis_, "shiftjis", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(shiftjis_, "shiftjis", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(shiftjis_, "shiftjis", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(shiftjis_, "shiftjis", o)
}

const cp936_ = { _dbcs, cp936: dbcsData.cp936 }
export const cp936: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp936_, "cp936", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp936_, "cp936", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp936_, "cp936", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp936_, "cp936", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp936_, "cp936", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp936_, "cp936", o)
}

const gbk_ = { _dbcs, gbk: dbcsData.gbk }
export const gbk: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(gbk_, "gbk", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(gbk_, "gbk", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(gbk_, "gbk", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(gbk_, "gbk", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(gbk_, "gbk", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(gbk_, "gbk", o)
}

const gb18030_ = { _dbcs, gb18030: dbcsData.gb18030 }
export const gb18030: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(gb18030_, "gb18030", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(gb18030_, "gb18030", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(gb18030_, "gb18030", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(gb18030_, "gb18030", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(gb18030_, "gb18030", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(gb18030_, "gb18030", o)
}

const euckr_ = { _dbcs, cp949: dbcsData.cp949 }
export const euckr: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(euckr_, "cp949", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(euckr_, "cp949", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(euckr_, "cp949", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(euckr_, "cp949", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(euckr_, "cp949", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(euckr_, "cp949", o)
}

const cp950_ = { _dbcs, cp950: dbcsData.cp950 }
export const cp950: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp950_, "cp950", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp950_, "cp950", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp950_, "cp950", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp950_, "cp950", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp950_, "cp950", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp950_, "cp950", o)
}

const big5_ = { _dbcs, big5hkscs: dbcsData.big5hkscs }
export const big5: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(big5_, "big5hkscs", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(big5_, "big5hkscs", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(big5_, "big5hkscs", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(big5_, "big5hkscs", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(big5_, "big5hkscs", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(big5_, "big5hkscs", o)
}

const cp20127_ = { _sbcs, cp20127: sbcsGenerated.ascii }
export const cp20127: NamedCodec = {
  encode: (s: string, o?: EncodeOptions) => api.encode(cp20127_, "cp20127", s, o),
  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(cp20127_, "cp20127", b, o),
  getEncoder: (o?: EncodeOptions) => api.getEncoder(cp20127_, "cp20127", o),
  getDecoder: (o?: DecodeOptions) => api.getDecoder(cp20127_, "cp20127", o),
  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(cp20127_, "cp20127", o),
  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(cp20127_, "cp20127", o)
}
