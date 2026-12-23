// Generated codec exports. Don't edit manually. Regenerate using generation/gen-codecs.ts script.
// Each codec is an object literal, so bundlers drop the codecs and tables that an application doesn't import.
import type { NamedCodec, CodecMethods } from "./codecs.js"
import { use } from "./codecs.js"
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
export type { NamedCodec }
export type { EncodeOptions, DecodeOptions, EncoderStream, DecoderStream } from "./iconv.js"

export const utf8: NamedCodec = {
  encode: (s, o) => use(internal).encode(s, "utf8", o),
  decode: (b, o) => use(internal).decode(b, "utf8", o),
  getEncoder: o => use(internal).getEncoder("utf8", o),
  getDecoder: o => use(internal).getDecoder("utf8", o),
  encodeWebStream: o => use(internal).encodeWebStream("utf8", o),
  decodeWebStream: o => use(internal).decodeWebStream("utf8", o)
} satisfies CodecMethods

export const cesu8: NamedCodec = {
  encode: (s, o) => use(internal).encode(s, "cesu8", o),
  decode: (b, o) => use(internal).decode(b, "cesu8", o),
  getEncoder: o => use(internal).getEncoder("cesu8", o),
  getDecoder: o => use(internal).getDecoder("cesu8", o),
  encodeWebStream: o => use(internal).encodeWebStream("cesu8", o),
  decodeWebStream: o => use(internal).decodeWebStream("cesu8", o)
} satisfies CodecMethods

export const binary: NamedCodec = {
  encode: (s, o) => use(internal).encode(s, "binary", o),
  decode: (b, o) => use(internal).decode(b, "binary", o),
  getEncoder: o => use(internal).getEncoder("binary", o),
  getDecoder: o => use(internal).getDecoder("binary", o),
  encodeWebStream: o => use(internal).encodeWebStream("binary", o),
  decodeWebStream: o => use(internal).decodeWebStream("binary", o)
} satisfies CodecMethods

export const base64: NamedCodec = {
  encode: (s, o) => use(internal).encode(s, "base64", o),
  decode: (b, o) => use(internal).decode(b, "base64", o),
  getEncoder: o => use(internal).getEncoder("base64", o),
  getDecoder: o => use(internal).getDecoder("base64", o),
  encodeWebStream: o => use(internal).encodeWebStream("base64", o),
  decodeWebStream: o => use(internal).decodeWebStream("base64", o)
} satisfies CodecMethods

export const hex: NamedCodec = {
  encode: (s, o) => use(internal).encode(s, "hex", o),
  decode: (b, o) => use(internal).decode(b, "hex", o),
  getEncoder: o => use(internal).getEncoder("hex", o),
  getDecoder: o => use(internal).getDecoder("hex", o),
  encodeWebStream: o => use(internal).encodeWebStream("hex", o),
  decodeWebStream: o => use(internal).decodeWebStream("hex", o)
} satisfies CodecMethods

export const utf32: NamedCodec = {
  encode: (s, o) => use(utf32Module).encode(s, "utf32", o),
  decode: (b, o) => use(utf32Module).decode(b, "utf32", o),
  getEncoder: o => use(utf32Module).getEncoder("utf32", o),
  getDecoder: o => use(utf32Module).getDecoder("utf32", o),
  encodeWebStream: o => use(utf32Module).encodeWebStream("utf32", o),
  decodeWebStream: o => use(utf32Module).decodeWebStream("utf32", o)
} satisfies CodecMethods

export const utf32be: NamedCodec = {
  encode: (s, o) => use(utf32Module).encode(s, "utf32be", o),
  decode: (b, o) => use(utf32Module).decode(b, "utf32be", o),
  getEncoder: o => use(utf32Module).getEncoder("utf32be", o),
  getDecoder: o => use(utf32Module).getDecoder("utf32be", o),
  encodeWebStream: o => use(utf32Module).encodeWebStream("utf32be", o),
  decodeWebStream: o => use(utf32Module).decodeWebStream("utf32be", o)
} satisfies CodecMethods

export const utf32le: NamedCodec = {
  encode: (s, o) => use(utf32Module).encode(s, "utf32le", o),
  decode: (b, o) => use(utf32Module).decode(b, "utf32le", o),
  getEncoder: o => use(utf32Module).getEncoder("utf32le", o),
  getDecoder: o => use(utf32Module).getDecoder("utf32le", o),
  encodeWebStream: o => use(utf32Module).encodeWebStream("utf32le", o),
  decodeWebStream: o => use(utf32Module).decodeWebStream("utf32le", o)
} satisfies CodecMethods

export const utf16: NamedCodec = {
  encode: (s, o) => use(utf16Module).encode(s, "utf16", o),
  decode: (b, o) => use(utf16Module).decode(b, "utf16", o),
  getEncoder: o => use(utf16Module).getEncoder("utf16", o),
  getDecoder: o => use(utf16Module).getDecoder("utf16", o),
  encodeWebStream: o => use(utf16Module).encodeWebStream("utf16", o),
  decodeWebStream: o => use(utf16Module).decodeWebStream("utf16", o)
} satisfies CodecMethods

export const utf16be: NamedCodec = {
  encode: (s, o) => use(utf16Module).encode(s, "utf16be", o),
  decode: (b, o) => use(utf16Module).decode(b, "utf16be", o),
  getEncoder: o => use(utf16Module).getEncoder("utf16be", o),
  getDecoder: o => use(utf16Module).getDecoder("utf16be", o),
  encodeWebStream: o => use(utf16Module).encodeWebStream("utf16be", o),
  decodeWebStream: o => use(utf16Module).decodeWebStream("utf16be", o)
} satisfies CodecMethods

export const utf16le: NamedCodec = {
  encode: (s, o) => use(utf16Module).encode(s, "utf16le", o),
  decode: (b, o) => use(utf16Module).decode(b, "utf16le", o),
  getEncoder: o => use(utf16Module).getEncoder("utf16le", o),
  getDecoder: o => use(utf16Module).getDecoder("utf16le", o),
  encodeWebStream: o => use(utf16Module).encodeWebStream("utf16le", o),
  decodeWebStream: o => use(utf16Module).decodeWebStream("utf16le", o)
} satisfies CodecMethods

export const utf7: NamedCodec = {
  encode: (s, o) => use(utf7Module).encode(s, "utf7", o),
  decode: (b, o) => use(utf7Module).decode(b, "utf7", o),
  getEncoder: o => use(utf7Module).getEncoder("utf7", o),
  getDecoder: o => use(utf7Module).getDecoder("utf7", o),
  encodeWebStream: o => use(utf7Module).encodeWebStream("utf7", o),
  decodeWebStream: o => use(utf7Module).decodeWebStream("utf7", o)
} satisfies CodecMethods

export const utf7imap: NamedCodec = {
  encode: (s, o) => use(utf7Module).encode(s, "utf7imap", o),
  decode: (b, o) => use(utf7Module).decode(b, "utf7imap", o),
  getEncoder: o => use(utf7Module).getEncoder("utf7imap", o),
  getDecoder: o => use(utf7Module).getDecoder("utf7imap", o),
  encodeWebStream: o => use(utf7Module).encodeWebStream("utf7imap", o),
  decodeWebStream: o => use(utf7Module).decodeWebStream("utf7imap", o)
} satisfies CodecMethods

export const eucjp: NamedCodec = {
  encode: (s, o) => use(eucjpModule).encode(s, "eucjp", o),
  decode: (b, o) => use(eucjpModule).decode(b, "eucjp", o),
  getEncoder: o => use(eucjpModule).getEncoder("eucjp", o),
  getDecoder: o => use(eucjpModule).getDecoder("eucjp", o),
  encodeWebStream: o => use(eucjpModule).encodeWebStream("eucjp", o),
  decodeWebStream: o => use(eucjpModule).decodeWebStream("eucjp", o)
} satisfies CodecMethods

export const iso2022jp: NamedCodec = {
  encode: (s, o) => use(iso2022jpModule).encode(s, "iso2022jp", o),
  decode: (b, o) => use(iso2022jpModule).decode(b, "iso2022jp", o),
  getEncoder: o => use(iso2022jpModule).getEncoder("iso2022jp", o),
  getDecoder: o => use(iso2022jpModule).getDecoder("iso2022jp", o),
  encodeWebStream: o => use(iso2022jpModule).encodeWebStream("iso2022jp", o),
  decodeWebStream: o => use(iso2022jpModule).decodeWebStream("iso2022jp", o)
} satisfies CodecMethods

const xuserdefined_ = { _sbcs, xuserdefined: sbcsData.xuserdefined }
export const xuserdefined: NamedCodec = {
  encode: (s, o) => use(xuserdefined_).encode(s, "xuserdefined", o),
  decode: (b, o) => use(xuserdefined_).decode(b, "xuserdefined", o),
  getEncoder: o => use(xuserdefined_).getEncoder("xuserdefined", o),
  getDecoder: o => use(xuserdefined_).getDecoder("xuserdefined", o),
  encodeWebStream: o => use(xuserdefined_).encodeWebStream("xuserdefined", o),
  decodeWebStream: o => use(xuserdefined_).decodeWebStream("xuserdefined", o)
} satisfies CodecMethods

const maccenteuro_ = { _sbcs, maccenteuro: sbcsData.maccenteuro }
export const maccenteuro: NamedCodec = {
  encode: (s, o) => use(maccenteuro_).encode(s, "maccenteuro", o),
  decode: (b, o) => use(maccenteuro_).decode(b, "maccenteuro", o),
  getEncoder: o => use(maccenteuro_).getEncoder("maccenteuro", o),
  getDecoder: o => use(maccenteuro_).getDecoder("maccenteuro", o),
  encodeWebStream: o => use(maccenteuro_).encodeWebStream("maccenteuro", o),
  decodeWebStream: o => use(maccenteuro_).decodeWebStream("maccenteuro", o)
} satisfies CodecMethods

const cp808_ = { _sbcs, cp808: sbcsData.cp808 }
export const cp808: NamedCodec = {
  encode: (s, o) => use(cp808_).encode(s, "cp808", o),
  decode: (b, o) => use(cp808_).decode(b, "cp808", o),
  getEncoder: o => use(cp808_).getEncoder("cp808", o),
  getDecoder: o => use(cp808_).getDecoder("cp808", o),
  encodeWebStream: o => use(cp808_).encodeWebStream("cp808", o),
  decodeWebStream: o => use(cp808_).decodeWebStream("cp808", o)
} satisfies CodecMethods

const mik_ = { _sbcs, mik: sbcsData.mik }
export const mik: NamedCodec = {
  encode: (s, o) => use(mik_).encode(s, "mik", o),
  decode: (b, o) => use(mik_).decode(b, "mik", o),
  getEncoder: o => use(mik_).getEncoder("mik", o),
  getDecoder: o => use(mik_).getDecoder("mik", o),
  encodeWebStream: o => use(mik_).encodeWebStream("mik", o),
  decodeWebStream: o => use(mik_).decodeWebStream("mik", o)
} satisfies CodecMethods

const cp720_ = { _sbcs, cp720: sbcsData.cp720 }
export const cp720: NamedCodec = {
  encode: (s, o) => use(cp720_).encode(s, "cp720", o),
  decode: (b, o) => use(cp720_).decode(b, "cp720", o),
  getEncoder: o => use(cp720_).getEncoder("cp720", o),
  getDecoder: o => use(cp720_).getDecoder("cp720", o),
  encodeWebStream: o => use(cp720_).encodeWebStream("cp720", o),
  decodeWebStream: o => use(cp720_).decodeWebStream("cp720", o)
} satisfies CodecMethods

const cp21866_ = { _sbcs, cp21866: sbcsGenerated.koi8u }
export const cp21866: NamedCodec = {
  encode: (s, o) => use(cp21866_).encode(s, "cp21866", o),
  decode: (b, o) => use(cp21866_).decode(b, "cp21866", o),
  getEncoder: o => use(cp21866_).getEncoder("cp21866", o),
  getDecoder: o => use(cp21866_).getDecoder("cp21866", o),
  encodeWebStream: o => use(cp21866_).encodeWebStream("cp21866", o),
  decodeWebStream: o => use(cp21866_).decodeWebStream("cp21866", o)
} satisfies CodecMethods

const windows874_ = { _sbcs, windows874: sbcsGenerated.windows874 }
export const windows874: NamedCodec = {
  encode: (s, o) => use(windows874_).encode(s, "windows874", o),
  decode: (b, o) => use(windows874_).decode(b, "windows874", o),
  getEncoder: o => use(windows874_).getEncoder("windows874", o),
  getDecoder: o => use(windows874_).getDecoder("windows874", o),
  encodeWebStream: o => use(windows874_).encodeWebStream("windows874", o),
  decodeWebStream: o => use(windows874_).decodeWebStream("windows874", o)
} satisfies CodecMethods

const windows1250_ = { _sbcs, windows1250: sbcsGenerated.windows1250 }
export const windows1250: NamedCodec = {
  encode: (s, o) => use(windows1250_).encode(s, "windows1250", o),
  decode: (b, o) => use(windows1250_).decode(b, "windows1250", o),
  getEncoder: o => use(windows1250_).getEncoder("windows1250", o),
  getDecoder: o => use(windows1250_).getDecoder("windows1250", o),
  encodeWebStream: o => use(windows1250_).encodeWebStream("windows1250", o),
  decodeWebStream: o => use(windows1250_).decodeWebStream("windows1250", o)
} satisfies CodecMethods

const windows1251_ = { _sbcs, windows1251: sbcsGenerated.windows1251 }
export const windows1251: NamedCodec = {
  encode: (s, o) => use(windows1251_).encode(s, "windows1251", o),
  decode: (b, o) => use(windows1251_).decode(b, "windows1251", o),
  getEncoder: o => use(windows1251_).getEncoder("windows1251", o),
  getDecoder: o => use(windows1251_).getDecoder("windows1251", o),
  encodeWebStream: o => use(windows1251_).encodeWebStream("windows1251", o),
  decodeWebStream: o => use(windows1251_).decodeWebStream("windows1251", o)
} satisfies CodecMethods

const windows1252_ = { _sbcs, windows1252: sbcsGenerated.windows1252 }
export const windows1252: NamedCodec = {
  encode: (s, o) => use(windows1252_).encode(s, "windows1252", o),
  decode: (b, o) => use(windows1252_).decode(b, "windows1252", o),
  getEncoder: o => use(windows1252_).getEncoder("windows1252", o),
  getDecoder: o => use(windows1252_).getDecoder("windows1252", o),
  encodeWebStream: o => use(windows1252_).encodeWebStream("windows1252", o),
  decodeWebStream: o => use(windows1252_).decodeWebStream("windows1252", o)
} satisfies CodecMethods

const windows1253_ = { _sbcs, windows1253: sbcsGenerated.windows1253 }
export const windows1253: NamedCodec = {
  encode: (s, o) => use(windows1253_).encode(s, "windows1253", o),
  decode: (b, o) => use(windows1253_).decode(b, "windows1253", o),
  getEncoder: o => use(windows1253_).getEncoder("windows1253", o),
  getDecoder: o => use(windows1253_).getDecoder("windows1253", o),
  encodeWebStream: o => use(windows1253_).encodeWebStream("windows1253", o),
  decodeWebStream: o => use(windows1253_).decodeWebStream("windows1253", o)
} satisfies CodecMethods

const windows1254_ = { _sbcs, windows1254: sbcsGenerated.windows1254 }
export const windows1254: NamedCodec = {
  encode: (s, o) => use(windows1254_).encode(s, "windows1254", o),
  decode: (b, o) => use(windows1254_).decode(b, "windows1254", o),
  getEncoder: o => use(windows1254_).getEncoder("windows1254", o),
  getDecoder: o => use(windows1254_).getDecoder("windows1254", o),
  encodeWebStream: o => use(windows1254_).encodeWebStream("windows1254", o),
  decodeWebStream: o => use(windows1254_).decodeWebStream("windows1254", o)
} satisfies CodecMethods

const windows1255_ = { _sbcs, windows1255: sbcsGenerated.windows1255 }
export const windows1255: NamedCodec = {
  encode: (s, o) => use(windows1255_).encode(s, "windows1255", o),
  decode: (b, o) => use(windows1255_).decode(b, "windows1255", o),
  getEncoder: o => use(windows1255_).getEncoder("windows1255", o),
  getDecoder: o => use(windows1255_).getDecoder("windows1255", o),
  encodeWebStream: o => use(windows1255_).encodeWebStream("windows1255", o),
  decodeWebStream: o => use(windows1255_).decodeWebStream("windows1255", o)
} satisfies CodecMethods

const windows1256_ = { _sbcs, windows1256: sbcsGenerated.windows1256 }
export const windows1256: NamedCodec = {
  encode: (s, o) => use(windows1256_).encode(s, "windows1256", o),
  decode: (b, o) => use(windows1256_).decode(b, "windows1256", o),
  getEncoder: o => use(windows1256_).getEncoder("windows1256", o),
  getDecoder: o => use(windows1256_).getDecoder("windows1256", o),
  encodeWebStream: o => use(windows1256_).encodeWebStream("windows1256", o),
  decodeWebStream: o => use(windows1256_).decodeWebStream("windows1256", o)
} satisfies CodecMethods

const windows1257_ = { _sbcs, windows1257: sbcsGenerated.windows1257 }
export const windows1257: NamedCodec = {
  encode: (s, o) => use(windows1257_).encode(s, "windows1257", o),
  decode: (b, o) => use(windows1257_).decode(b, "windows1257", o),
  getEncoder: o => use(windows1257_).getEncoder("windows1257", o),
  getDecoder: o => use(windows1257_).getDecoder("windows1257", o),
  encodeWebStream: o => use(windows1257_).encodeWebStream("windows1257", o),
  decodeWebStream: o => use(windows1257_).decodeWebStream("windows1257", o)
} satisfies CodecMethods

const windows1258_ = { _sbcs, windows1258: sbcsGenerated.windows1258 }
export const windows1258: NamedCodec = {
  encode: (s, o) => use(windows1258_).encode(s, "windows1258", o),
  decode: (b, o) => use(windows1258_).decode(b, "windows1258", o),
  getEncoder: o => use(windows1258_).getEncoder("windows1258", o),
  getDecoder: o => use(windows1258_).getDecoder("windows1258", o),
  encodeWebStream: o => use(windows1258_).encodeWebStream("windows1258", o),
  decodeWebStream: o => use(windows1258_).decodeWebStream("windows1258", o)
} satisfies CodecMethods

const cp28591_ = { _sbcs, cp28591: sbcsGenerated.iso88591 }
export const cp28591: NamedCodec = {
  encode: (s, o) => use(cp28591_).encode(s, "cp28591", o),
  decode: (b, o) => use(cp28591_).decode(b, "cp28591", o),
  getEncoder: o => use(cp28591_).getEncoder("cp28591", o),
  getDecoder: o => use(cp28591_).getDecoder("cp28591", o),
  encodeWebStream: o => use(cp28591_).encodeWebStream("cp28591", o),
  decodeWebStream: o => use(cp28591_).decodeWebStream("cp28591", o)
} satisfies CodecMethods

const iso88592_ = { _sbcs, iso88592: sbcsGenerated.iso88592 }
export const iso88592: NamedCodec = {
  encode: (s, o) => use(iso88592_).encode(s, "iso88592", o),
  decode: (b, o) => use(iso88592_).decode(b, "iso88592", o),
  getEncoder: o => use(iso88592_).getEncoder("iso88592", o),
  getDecoder: o => use(iso88592_).getDecoder("iso88592", o),
  encodeWebStream: o => use(iso88592_).encodeWebStream("iso88592", o),
  decodeWebStream: o => use(iso88592_).decodeWebStream("iso88592", o)
} satisfies CodecMethods

const iso88593_ = { _sbcs, iso88593: sbcsGenerated.iso88593 }
export const iso88593: NamedCodec = {
  encode: (s, o) => use(iso88593_).encode(s, "iso88593", o),
  decode: (b, o) => use(iso88593_).decode(b, "iso88593", o),
  getEncoder: o => use(iso88593_).getEncoder("iso88593", o),
  getDecoder: o => use(iso88593_).getDecoder("iso88593", o),
  encodeWebStream: o => use(iso88593_).encodeWebStream("iso88593", o),
  decodeWebStream: o => use(iso88593_).decodeWebStream("iso88593", o)
} satisfies CodecMethods

const iso88594_ = { _sbcs, iso88594: sbcsGenerated.iso88594 }
export const iso88594: NamedCodec = {
  encode: (s, o) => use(iso88594_).encode(s, "iso88594", o),
  decode: (b, o) => use(iso88594_).decode(b, "iso88594", o),
  getEncoder: o => use(iso88594_).getEncoder("iso88594", o),
  getDecoder: o => use(iso88594_).getDecoder("iso88594", o),
  encodeWebStream: o => use(iso88594_).encodeWebStream("iso88594", o),
  decodeWebStream: o => use(iso88594_).decodeWebStream("iso88594", o)
} satisfies CodecMethods

const iso88595_ = { _sbcs, iso88595: sbcsGenerated.iso88595 }
export const iso88595: NamedCodec = {
  encode: (s, o) => use(iso88595_).encode(s, "iso88595", o),
  decode: (b, o) => use(iso88595_).decode(b, "iso88595", o),
  getEncoder: o => use(iso88595_).getEncoder("iso88595", o),
  getDecoder: o => use(iso88595_).getDecoder("iso88595", o),
  encodeWebStream: o => use(iso88595_).encodeWebStream("iso88595", o),
  decodeWebStream: o => use(iso88595_).decodeWebStream("iso88595", o)
} satisfies CodecMethods

const iso88596_ = { _sbcs, iso88596: sbcsGenerated.iso88596 }
export const iso88596: NamedCodec = {
  encode: (s, o) => use(iso88596_).encode(s, "iso88596", o),
  decode: (b, o) => use(iso88596_).decode(b, "iso88596", o),
  getEncoder: o => use(iso88596_).getEncoder("iso88596", o),
  getDecoder: o => use(iso88596_).getDecoder("iso88596", o),
  encodeWebStream: o => use(iso88596_).encodeWebStream("iso88596", o),
  decodeWebStream: o => use(iso88596_).decodeWebStream("iso88596", o)
} satisfies CodecMethods

const iso88597_ = { _sbcs, iso88597: sbcsGenerated.iso88597 }
export const iso88597: NamedCodec = {
  encode: (s, o) => use(iso88597_).encode(s, "iso88597", o),
  decode: (b, o) => use(iso88597_).decode(b, "iso88597", o),
  getEncoder: o => use(iso88597_).getEncoder("iso88597", o),
  getDecoder: o => use(iso88597_).getDecoder("iso88597", o),
  encodeWebStream: o => use(iso88597_).encodeWebStream("iso88597", o),
  decodeWebStream: o => use(iso88597_).decodeWebStream("iso88597", o)
} satisfies CodecMethods

const iso88598_ = { _sbcs, iso88598: sbcsGenerated.iso88598 }
export const iso88598: NamedCodec = {
  encode: (s, o) => use(iso88598_).encode(s, "iso88598", o),
  decode: (b, o) => use(iso88598_).decode(b, "iso88598", o),
  getEncoder: o => use(iso88598_).getEncoder("iso88598", o),
  getDecoder: o => use(iso88598_).getDecoder("iso88598", o),
  encodeWebStream: o => use(iso88598_).encodeWebStream("iso88598", o),
  decodeWebStream: o => use(iso88598_).decodeWebStream("iso88598", o)
} satisfies CodecMethods

const cp28599_ = { _sbcs, cp28599: sbcsGenerated.iso88599 }
export const cp28599: NamedCodec = {
  encode: (s, o) => use(cp28599_).encode(s, "cp28599", o),
  decode: (b, o) => use(cp28599_).decode(b, "cp28599", o),
  getEncoder: o => use(cp28599_).getEncoder("cp28599", o),
  getDecoder: o => use(cp28599_).getDecoder("cp28599", o),
  encodeWebStream: o => use(cp28599_).encodeWebStream("cp28599", o),
  decodeWebStream: o => use(cp28599_).decodeWebStream("cp28599", o)
} satisfies CodecMethods

const iso885910_ = { _sbcs, iso885910: sbcsGenerated.iso885910 }
export const iso885910: NamedCodec = {
  encode: (s, o) => use(iso885910_).encode(s, "iso885910", o),
  decode: (b, o) => use(iso885910_).decode(b, "iso885910", o),
  getEncoder: o => use(iso885910_).getEncoder("iso885910", o),
  getDecoder: o => use(iso885910_).getDecoder("iso885910", o),
  encodeWebStream: o => use(iso885910_).encodeWebStream("iso885910", o),
  decodeWebStream: o => use(iso885910_).decodeWebStream("iso885910", o)
} satisfies CodecMethods

const cp28601_ = { _sbcs, cp28601: sbcsGenerated.iso885911 }
export const cp28601: NamedCodec = {
  encode: (s, o) => use(cp28601_).encode(s, "cp28601", o),
  decode: (b, o) => use(cp28601_).decode(b, "cp28601", o),
  getEncoder: o => use(cp28601_).getEncoder("cp28601", o),
  getDecoder: o => use(cp28601_).getDecoder("cp28601", o),
  encodeWebStream: o => use(cp28601_).encodeWebStream("cp28601", o),
  decodeWebStream: o => use(cp28601_).decodeWebStream("cp28601", o)
} satisfies CodecMethods

const iso885913_ = { _sbcs, iso885913: sbcsGenerated.iso885913 }
export const iso885913: NamedCodec = {
  encode: (s, o) => use(iso885913_).encode(s, "iso885913", o),
  decode: (b, o) => use(iso885913_).decode(b, "iso885913", o),
  getEncoder: o => use(iso885913_).getEncoder("iso885913", o),
  getDecoder: o => use(iso885913_).getDecoder("iso885913", o),
  encodeWebStream: o => use(iso885913_).encodeWebStream("iso885913", o),
  decodeWebStream: o => use(iso885913_).decodeWebStream("iso885913", o)
} satisfies CodecMethods

const iso885914_ = { _sbcs, iso885914: sbcsGenerated.iso885914 }
export const iso885914: NamedCodec = {
  encode: (s, o) => use(iso885914_).encode(s, "iso885914", o),
  decode: (b, o) => use(iso885914_).decode(b, "iso885914", o),
  getEncoder: o => use(iso885914_).getEncoder("iso885914", o),
  getDecoder: o => use(iso885914_).getDecoder("iso885914", o),
  encodeWebStream: o => use(iso885914_).encodeWebStream("iso885914", o),
  decodeWebStream: o => use(iso885914_).decodeWebStream("iso885914", o)
} satisfies CodecMethods

const iso885915_ = { _sbcs, iso885915: sbcsGenerated.iso885915 }
export const iso885915: NamedCodec = {
  encode: (s, o) => use(iso885915_).encode(s, "iso885915", o),
  decode: (b, o) => use(iso885915_).decode(b, "iso885915", o),
  getEncoder: o => use(iso885915_).getEncoder("iso885915", o),
  getDecoder: o => use(iso885915_).getDecoder("iso885915", o),
  encodeWebStream: o => use(iso885915_).encodeWebStream("iso885915", o),
  decodeWebStream: o => use(iso885915_).decodeWebStream("iso885915", o)
} satisfies CodecMethods

const iso885916_ = { _sbcs, iso885916: sbcsGenerated.iso885916 }
export const iso885916: NamedCodec = {
  encode: (s, o) => use(iso885916_).encode(s, "iso885916", o),
  decode: (b, o) => use(iso885916_).decode(b, "iso885916", o),
  getEncoder: o => use(iso885916_).getEncoder("iso885916", o),
  getDecoder: o => use(iso885916_).getDecoder("iso885916", o),
  encodeWebStream: o => use(iso885916_).encodeWebStream("iso885916", o),
  decodeWebStream: o => use(iso885916_).decodeWebStream("iso885916", o)
} satisfies CodecMethods

const cp437_ = { _sbcs, cp437: sbcsGenerated.cp437 }
export const cp437: NamedCodec = {
  encode: (s, o) => use(cp437_).encode(s, "cp437", o),
  decode: (b, o) => use(cp437_).decode(b, "cp437", o),
  getEncoder: o => use(cp437_).getEncoder("cp437", o),
  getDecoder: o => use(cp437_).getDecoder("cp437", o),
  encodeWebStream: o => use(cp437_).encodeWebStream("cp437", o),
  decodeWebStream: o => use(cp437_).decodeWebStream("cp437", o)
} satisfies CodecMethods

const cp737_ = { _sbcs, cp737: sbcsGenerated.cp737 }
export const cp737: NamedCodec = {
  encode: (s, o) => use(cp737_).encode(s, "cp737", o),
  decode: (b, o) => use(cp737_).decode(b, "cp737", o),
  getEncoder: o => use(cp737_).getEncoder("cp737", o),
  getDecoder: o => use(cp737_).getDecoder("cp737", o),
  encodeWebStream: o => use(cp737_).encodeWebStream("cp737", o),
  decodeWebStream: o => use(cp737_).decodeWebStream("cp737", o)
} satisfies CodecMethods

const cp775_ = { _sbcs, cp775: sbcsGenerated.cp775 }
export const cp775: NamedCodec = {
  encode: (s, o) => use(cp775_).encode(s, "cp775", o),
  decode: (b, o) => use(cp775_).decode(b, "cp775", o),
  getEncoder: o => use(cp775_).getEncoder("cp775", o),
  getDecoder: o => use(cp775_).getDecoder("cp775", o),
  encodeWebStream: o => use(cp775_).encodeWebStream("cp775", o),
  decodeWebStream: o => use(cp775_).decodeWebStream("cp775", o)
} satisfies CodecMethods

const cp850_ = { _sbcs, cp850: sbcsGenerated.cp850 }
export const cp850: NamedCodec = {
  encode: (s, o) => use(cp850_).encode(s, "cp850", o),
  decode: (b, o) => use(cp850_).decode(b, "cp850", o),
  getEncoder: o => use(cp850_).getEncoder("cp850", o),
  getDecoder: o => use(cp850_).getDecoder("cp850", o),
  encodeWebStream: o => use(cp850_).encodeWebStream("cp850", o),
  decodeWebStream: o => use(cp850_).decodeWebStream("cp850", o)
} satisfies CodecMethods

const cp852_ = { _sbcs, cp852: sbcsGenerated.cp852 }
export const cp852: NamedCodec = {
  encode: (s, o) => use(cp852_).encode(s, "cp852", o),
  decode: (b, o) => use(cp852_).decode(b, "cp852", o),
  getEncoder: o => use(cp852_).getEncoder("cp852", o),
  getDecoder: o => use(cp852_).getDecoder("cp852", o),
  encodeWebStream: o => use(cp852_).encodeWebStream("cp852", o),
  decodeWebStream: o => use(cp852_).decodeWebStream("cp852", o)
} satisfies CodecMethods

const cp855_ = { _sbcs, cp855: sbcsGenerated.cp855 }
export const cp855: NamedCodec = {
  encode: (s, o) => use(cp855_).encode(s, "cp855", o),
  decode: (b, o) => use(cp855_).decode(b, "cp855", o),
  getEncoder: o => use(cp855_).getEncoder("cp855", o),
  getDecoder: o => use(cp855_).getDecoder("cp855", o),
  encodeWebStream: o => use(cp855_).encodeWebStream("cp855", o),
  decodeWebStream: o => use(cp855_).decodeWebStream("cp855", o)
} satisfies CodecMethods

const cp856_ = { _sbcs, cp856: sbcsGenerated.cp856 }
export const cp856: NamedCodec = {
  encode: (s, o) => use(cp856_).encode(s, "cp856", o),
  decode: (b, o) => use(cp856_).decode(b, "cp856", o),
  getEncoder: o => use(cp856_).getEncoder("cp856", o),
  getDecoder: o => use(cp856_).getDecoder("cp856", o),
  encodeWebStream: o => use(cp856_).encodeWebStream("cp856", o),
  decodeWebStream: o => use(cp856_).decodeWebStream("cp856", o)
} satisfies CodecMethods

const cp857_ = { _sbcs, cp857: sbcsGenerated.cp857 }
export const cp857: NamedCodec = {
  encode: (s, o) => use(cp857_).encode(s, "cp857", o),
  decode: (b, o) => use(cp857_).decode(b, "cp857", o),
  getEncoder: o => use(cp857_).getEncoder("cp857", o),
  getDecoder: o => use(cp857_).getDecoder("cp857", o),
  encodeWebStream: o => use(cp857_).encodeWebStream("cp857", o),
  decodeWebStream: o => use(cp857_).decodeWebStream("cp857", o)
} satisfies CodecMethods

const cp858_ = { _sbcs, cp858: sbcsGenerated.cp858 }
export const cp858: NamedCodec = {
  encode: (s, o) => use(cp858_).encode(s, "cp858", o),
  decode: (b, o) => use(cp858_).decode(b, "cp858", o),
  getEncoder: o => use(cp858_).getEncoder("cp858", o),
  getDecoder: o => use(cp858_).getDecoder("cp858", o),
  encodeWebStream: o => use(cp858_).encodeWebStream("cp858", o),
  decodeWebStream: o => use(cp858_).decodeWebStream("cp858", o)
} satisfies CodecMethods

const cp860_ = { _sbcs, cp860: sbcsGenerated.cp860 }
export const cp860: NamedCodec = {
  encode: (s, o) => use(cp860_).encode(s, "cp860", o),
  decode: (b, o) => use(cp860_).decode(b, "cp860", o),
  getEncoder: o => use(cp860_).getEncoder("cp860", o),
  getDecoder: o => use(cp860_).getDecoder("cp860", o),
  encodeWebStream: o => use(cp860_).encodeWebStream("cp860", o),
  decodeWebStream: o => use(cp860_).decodeWebStream("cp860", o)
} satisfies CodecMethods

const cp861_ = { _sbcs, cp861: sbcsGenerated.cp861 }
export const cp861: NamedCodec = {
  encode: (s, o) => use(cp861_).encode(s, "cp861", o),
  decode: (b, o) => use(cp861_).decode(b, "cp861", o),
  getEncoder: o => use(cp861_).getEncoder("cp861", o),
  getDecoder: o => use(cp861_).getDecoder("cp861", o),
  encodeWebStream: o => use(cp861_).encodeWebStream("cp861", o),
  decodeWebStream: o => use(cp861_).decodeWebStream("cp861", o)
} satisfies CodecMethods

const cp862_ = { _sbcs, cp862: sbcsGenerated.cp862 }
export const cp862: NamedCodec = {
  encode: (s, o) => use(cp862_).encode(s, "cp862", o),
  decode: (b, o) => use(cp862_).decode(b, "cp862", o),
  getEncoder: o => use(cp862_).getEncoder("cp862", o),
  getDecoder: o => use(cp862_).getDecoder("cp862", o),
  encodeWebStream: o => use(cp862_).encodeWebStream("cp862", o),
  decodeWebStream: o => use(cp862_).decodeWebStream("cp862", o)
} satisfies CodecMethods

const cp863_ = { _sbcs, cp863: sbcsGenerated.cp863 }
export const cp863: NamedCodec = {
  encode: (s, o) => use(cp863_).encode(s, "cp863", o),
  decode: (b, o) => use(cp863_).decode(b, "cp863", o),
  getEncoder: o => use(cp863_).getEncoder("cp863", o),
  getDecoder: o => use(cp863_).getDecoder("cp863", o),
  encodeWebStream: o => use(cp863_).encodeWebStream("cp863", o),
  decodeWebStream: o => use(cp863_).decodeWebStream("cp863", o)
} satisfies CodecMethods

const cp864_ = { _sbcs, cp864: sbcsGenerated.cp864 }
export const cp864: NamedCodec = {
  encode: (s, o) => use(cp864_).encode(s, "cp864", o),
  decode: (b, o) => use(cp864_).decode(b, "cp864", o),
  getEncoder: o => use(cp864_).getEncoder("cp864", o),
  getDecoder: o => use(cp864_).getDecoder("cp864", o),
  encodeWebStream: o => use(cp864_).encodeWebStream("cp864", o),
  decodeWebStream: o => use(cp864_).decodeWebStream("cp864", o)
} satisfies CodecMethods

const cp865_ = { _sbcs, cp865: sbcsGenerated.cp865 }
export const cp865: NamedCodec = {
  encode: (s, o) => use(cp865_).encode(s, "cp865", o),
  decode: (b, o) => use(cp865_).decode(b, "cp865", o),
  getEncoder: o => use(cp865_).getEncoder("cp865", o),
  getDecoder: o => use(cp865_).getDecoder("cp865", o),
  encodeWebStream: o => use(cp865_).encodeWebStream("cp865", o),
  decodeWebStream: o => use(cp865_).decodeWebStream("cp865", o)
} satisfies CodecMethods

const ibm866_ = { _sbcs, cp866: sbcsGenerated.cp866 }
export const ibm866: NamedCodec = {
  encode: (s, o) => use(ibm866_).encode(s, "cp866", o),
  decode: (b, o) => use(ibm866_).decode(b, "cp866", o),
  getEncoder: o => use(ibm866_).getEncoder("cp866", o),
  getDecoder: o => use(ibm866_).getDecoder("cp866", o),
  encodeWebStream: o => use(ibm866_).encodeWebStream("cp866", o),
  decodeWebStream: o => use(ibm866_).decodeWebStream("cp866", o)
} satisfies CodecMethods

const cp869_ = { _sbcs, cp869: sbcsGenerated.cp869 }
export const cp869: NamedCodec = {
  encode: (s, o) => use(cp869_).encode(s, "cp869", o),
  decode: (b, o) => use(cp869_).decode(b, "cp869", o),
  getEncoder: o => use(cp869_).getEncoder("cp869", o),
  getDecoder: o => use(cp869_).getDecoder("cp869", o),
  encodeWebStream: o => use(cp869_).encodeWebStream("cp869", o),
  decodeWebStream: o => use(cp869_).decodeWebStream("cp869", o)
} satisfies CodecMethods

const cp922_ = { _sbcs, cp922: sbcsGenerated.cp922 }
export const cp922: NamedCodec = {
  encode: (s, o) => use(cp922_).encode(s, "cp922", o),
  decode: (b, o) => use(cp922_).decode(b, "cp922", o),
  getEncoder: o => use(cp922_).getEncoder("cp922", o),
  getDecoder: o => use(cp922_).getDecoder("cp922", o),
  encodeWebStream: o => use(cp922_).encodeWebStream("cp922", o),
  decodeWebStream: o => use(cp922_).decodeWebStream("cp922", o)
} satisfies CodecMethods

const cp1046_ = { _sbcs, cp1046: sbcsGenerated.cp1046 }
export const cp1046: NamedCodec = {
  encode: (s, o) => use(cp1046_).encode(s, "cp1046", o),
  decode: (b, o) => use(cp1046_).decode(b, "cp1046", o),
  getEncoder: o => use(cp1046_).getEncoder("cp1046", o),
  getDecoder: o => use(cp1046_).getDecoder("cp1046", o),
  encodeWebStream: o => use(cp1046_).encodeWebStream("cp1046", o),
  decodeWebStream: o => use(cp1046_).decodeWebStream("cp1046", o)
} satisfies CodecMethods

const cp1124_ = { _sbcs, cp1124: sbcsGenerated.cp1124 }
export const cp1124: NamedCodec = {
  encode: (s, o) => use(cp1124_).encode(s, "cp1124", o),
  decode: (b, o) => use(cp1124_).decode(b, "cp1124", o),
  getEncoder: o => use(cp1124_).getEncoder("cp1124", o),
  getDecoder: o => use(cp1124_).getDecoder("cp1124", o),
  encodeWebStream: o => use(cp1124_).encodeWebStream("cp1124", o),
  decodeWebStream: o => use(cp1124_).decodeWebStream("cp1124", o)
} satisfies CodecMethods

const cp1125_ = { _sbcs, cp1125: sbcsGenerated.cp1125 }
export const cp1125: NamedCodec = {
  encode: (s, o) => use(cp1125_).encode(s, "cp1125", o),
  decode: (b, o) => use(cp1125_).decode(b, "cp1125", o),
  getEncoder: o => use(cp1125_).getEncoder("cp1125", o),
  getDecoder: o => use(cp1125_).getDecoder("cp1125", o),
  encodeWebStream: o => use(cp1125_).encodeWebStream("cp1125", o),
  decodeWebStream: o => use(cp1125_).decodeWebStream("cp1125", o)
} satisfies CodecMethods

const cp1129_ = { _sbcs, cp1129: sbcsGenerated.cp1129 }
export const cp1129: NamedCodec = {
  encode: (s, o) => use(cp1129_).encode(s, "cp1129", o),
  decode: (b, o) => use(cp1129_).decode(b, "cp1129", o),
  getEncoder: o => use(cp1129_).getEncoder("cp1129", o),
  getDecoder: o => use(cp1129_).getDecoder("cp1129", o),
  encodeWebStream: o => use(cp1129_).encodeWebStream("cp1129", o),
  decodeWebStream: o => use(cp1129_).decodeWebStream("cp1129", o)
} satisfies CodecMethods

const cp1133_ = { _sbcs, cp1133: sbcsGenerated.cp1133 }
export const cp1133: NamedCodec = {
  encode: (s, o) => use(cp1133_).encode(s, "cp1133", o),
  decode: (b, o) => use(cp1133_).decode(b, "cp1133", o),
  getEncoder: o => use(cp1133_).getEncoder("cp1133", o),
  getDecoder: o => use(cp1133_).getDecoder("cp1133", o),
  encodeWebStream: o => use(cp1133_).encodeWebStream("cp1133", o),
  decodeWebStream: o => use(cp1133_).decodeWebStream("cp1133", o)
} satisfies CodecMethods

const cp1161_ = { _sbcs, cp1161: sbcsGenerated.cp1161 }
export const cp1161: NamedCodec = {
  encode: (s, o) => use(cp1161_).encode(s, "cp1161", o),
  decode: (b, o) => use(cp1161_).decode(b, "cp1161", o),
  getEncoder: o => use(cp1161_).getEncoder("cp1161", o),
  getDecoder: o => use(cp1161_).getDecoder("cp1161", o),
  encodeWebStream: o => use(cp1161_).encodeWebStream("cp1161", o),
  decodeWebStream: o => use(cp1161_).decodeWebStream("cp1161", o)
} satisfies CodecMethods

const cp1162_ = { _sbcs, cp1162: sbcsGenerated.cp1162 }
export const cp1162: NamedCodec = {
  encode: (s, o) => use(cp1162_).encode(s, "cp1162", o),
  decode: (b, o) => use(cp1162_).decode(b, "cp1162", o),
  getEncoder: o => use(cp1162_).getEncoder("cp1162", o),
  getDecoder: o => use(cp1162_).getDecoder("cp1162", o),
  encodeWebStream: o => use(cp1162_).encodeWebStream("cp1162", o),
  decodeWebStream: o => use(cp1162_).decodeWebStream("cp1162", o)
} satisfies CodecMethods

const cp1163_ = { _sbcs, cp1163: sbcsGenerated.cp1163 }
export const cp1163: NamedCodec = {
  encode: (s, o) => use(cp1163_).encode(s, "cp1163", o),
  decode: (b, o) => use(cp1163_).decode(b, "cp1163", o),
  getEncoder: o => use(cp1163_).getEncoder("cp1163", o),
  getDecoder: o => use(cp1163_).getDecoder("cp1163", o),
  encodeWebStream: o => use(cp1163_).encodeWebStream("cp1163", o),
  decodeWebStream: o => use(cp1163_).decodeWebStream("cp1163", o)
} satisfies CodecMethods

const maccroatian_ = { _sbcs, maccroatian: sbcsGenerated.maccroatian }
export const maccroatian: NamedCodec = {
  encode: (s, o) => use(maccroatian_).encode(s, "maccroatian", o),
  decode: (b, o) => use(maccroatian_).decode(b, "maccroatian", o),
  getEncoder: o => use(maccroatian_).getEncoder("maccroatian", o),
  getDecoder: o => use(maccroatian_).getDecoder("maccroatian", o),
  encodeWebStream: o => use(maccroatian_).encodeWebStream("maccroatian", o),
  decodeWebStream: o => use(maccroatian_).decodeWebStream("maccroatian", o)
} satisfies CodecMethods

const maccyrillic_ = { _sbcs, maccyrillic: sbcsGenerated.maccyrillic }
export const maccyrillic: NamedCodec = {
  encode: (s, o) => use(maccyrillic_).encode(s, "maccyrillic", o),
  decode: (b, o) => use(maccyrillic_).decode(b, "maccyrillic", o),
  getEncoder: o => use(maccyrillic_).getEncoder("maccyrillic", o),
  getDecoder: o => use(maccyrillic_).getDecoder("maccyrillic", o),
  encodeWebStream: o => use(maccyrillic_).encodeWebStream("maccyrillic", o),
  decodeWebStream: o => use(maccyrillic_).decodeWebStream("maccyrillic", o)
} satisfies CodecMethods

const macgreek_ = { _sbcs, macgreek: sbcsGenerated.macgreek }
export const macgreek: NamedCodec = {
  encode: (s, o) => use(macgreek_).encode(s, "macgreek", o),
  decode: (b, o) => use(macgreek_).decode(b, "macgreek", o),
  getEncoder: o => use(macgreek_).getEncoder("macgreek", o),
  getDecoder: o => use(macgreek_).getDecoder("macgreek", o),
  encodeWebStream: o => use(macgreek_).encodeWebStream("macgreek", o),
  decodeWebStream: o => use(macgreek_).decodeWebStream("macgreek", o)
} satisfies CodecMethods

const maciceland_ = { _sbcs, maciceland: sbcsGenerated.maciceland }
export const maciceland: NamedCodec = {
  encode: (s, o) => use(maciceland_).encode(s, "maciceland", o),
  decode: (b, o) => use(maciceland_).decode(b, "maciceland", o),
  getEncoder: o => use(maciceland_).getEncoder("maciceland", o),
  getDecoder: o => use(maciceland_).getDecoder("maciceland", o),
  encodeWebStream: o => use(maciceland_).encodeWebStream("maciceland", o),
  decodeWebStream: o => use(maciceland_).decodeWebStream("maciceland", o)
} satisfies CodecMethods

const macroman_ = { _sbcs, macroman: sbcsGenerated.macroman }
export const macroman: NamedCodec = {
  encode: (s, o) => use(macroman_).encode(s, "macroman", o),
  decode: (b, o) => use(macroman_).decode(b, "macroman", o),
  getEncoder: o => use(macroman_).getEncoder("macroman", o),
  getDecoder: o => use(macroman_).getDecoder("macroman", o),
  encodeWebStream: o => use(macroman_).encodeWebStream("macroman", o),
  decodeWebStream: o => use(macroman_).decodeWebStream("macroman", o)
} satisfies CodecMethods

const macromania_ = { _sbcs, macromania: sbcsGenerated.macromania }
export const macromania: NamedCodec = {
  encode: (s, o) => use(macromania_).encode(s, "macromania", o),
  decode: (b, o) => use(macromania_).decode(b, "macromania", o),
  getEncoder: o => use(macromania_).getEncoder("macromania", o),
  getDecoder: o => use(macromania_).getDecoder("macromania", o),
  encodeWebStream: o => use(macromania_).encodeWebStream("macromania", o),
  decodeWebStream: o => use(macromania_).decodeWebStream("macromania", o)
} satisfies CodecMethods

const macthai_ = { _sbcs, macthai: sbcsGenerated.macthai }
export const macthai: NamedCodec = {
  encode: (s, o) => use(macthai_).encode(s, "macthai", o),
  decode: (b, o) => use(macthai_).decode(b, "macthai", o),
  getEncoder: o => use(macthai_).getEncoder("macthai", o),
  getDecoder: o => use(macthai_).getDecoder("macthai", o),
  encodeWebStream: o => use(macthai_).encodeWebStream("macthai", o),
  decodeWebStream: o => use(macthai_).decodeWebStream("macthai", o)
} satisfies CodecMethods

const macturkish_ = { _sbcs, macturkish: sbcsGenerated.macturkish }
export const macturkish: NamedCodec = {
  encode: (s, o) => use(macturkish_).encode(s, "macturkish", o),
  decode: (b, o) => use(macturkish_).decode(b, "macturkish", o),
  getEncoder: o => use(macturkish_).getEncoder("macturkish", o),
  getDecoder: o => use(macturkish_).getDecoder("macturkish", o),
  encodeWebStream: o => use(macturkish_).encodeWebStream("macturkish", o),
  decodeWebStream: o => use(macturkish_).decodeWebStream("macturkish", o)
} satisfies CodecMethods

const macukraine_ = { _sbcs, macukraine: sbcsGenerated.macukraine }
export const macukraine: NamedCodec = {
  encode: (s, o) => use(macukraine_).encode(s, "macukraine", o),
  decode: (b, o) => use(macukraine_).decode(b, "macukraine", o),
  getEncoder: o => use(macukraine_).getEncoder("macukraine", o),
  getDecoder: o => use(macukraine_).getDecoder("macukraine", o),
  encodeWebStream: o => use(macukraine_).encodeWebStream("macukraine", o),
  decodeWebStream: o => use(macukraine_).decodeWebStream("macukraine", o)
} satisfies CodecMethods

const koi8r_ = { _sbcs, koi8r: sbcsGenerated.koi8r }
export const koi8r: NamedCodec = {
  encode: (s, o) => use(koi8r_).encode(s, "koi8r", o),
  decode: (b, o) => use(koi8r_).decode(b, "koi8r", o),
  getEncoder: o => use(koi8r_).getEncoder("koi8r", o),
  getDecoder: o => use(koi8r_).getDecoder("koi8r", o),
  encodeWebStream: o => use(koi8r_).encodeWebStream("koi8r", o),
  decodeWebStream: o => use(koi8r_).decodeWebStream("koi8r", o)
} satisfies CodecMethods

const koi8u_ = { _sbcs, koi8ru: sbcsGenerated.koi8ru }
export const koi8u: NamedCodec = {
  encode: (s, o) => use(koi8u_).encode(s, "koi8ru", o),
  decode: (b, o) => use(koi8u_).decode(b, "koi8ru", o),
  getEncoder: o => use(koi8u_).getEncoder("koi8ru", o),
  getDecoder: o => use(koi8u_).getDecoder("koi8ru", o),
  encodeWebStream: o => use(koi8u_).encodeWebStream("koi8ru", o),
  decodeWebStream: o => use(koi8u_).decodeWebStream("koi8ru", o)
} satisfies CodecMethods

const koi8t_ = { _sbcs, koi8t: sbcsGenerated.koi8t }
export const koi8t: NamedCodec = {
  encode: (s, o) => use(koi8t_).encode(s, "koi8t", o),
  decode: (b, o) => use(koi8t_).decode(b, "koi8t", o),
  getEncoder: o => use(koi8t_).getEncoder("koi8t", o),
  getDecoder: o => use(koi8t_).getDecoder("koi8t", o),
  encodeWebStream: o => use(koi8t_).encodeWebStream("koi8t", o),
  decodeWebStream: o => use(koi8t_).decodeWebStream("koi8t", o)
} satisfies CodecMethods

const armscii8_ = { _sbcs, armscii8: sbcsGenerated.armscii8 }
export const armscii8: NamedCodec = {
  encode: (s, o) => use(armscii8_).encode(s, "armscii8", o),
  decode: (b, o) => use(armscii8_).decode(b, "armscii8", o),
  getEncoder: o => use(armscii8_).getEncoder("armscii8", o),
  getDecoder: o => use(armscii8_).getDecoder("armscii8", o),
  encodeWebStream: o => use(armscii8_).encodeWebStream("armscii8", o),
  decodeWebStream: o => use(armscii8_).decodeWebStream("armscii8", o)
} satisfies CodecMethods

const rk1048_ = { _sbcs, rk1048: sbcsGenerated.rk1048 }
export const rk1048: NamedCodec = {
  encode: (s, o) => use(rk1048_).encode(s, "rk1048", o),
  decode: (b, o) => use(rk1048_).decode(b, "rk1048", o),
  getEncoder: o => use(rk1048_).getEncoder("rk1048", o),
  getDecoder: o => use(rk1048_).getDecoder("rk1048", o),
  encodeWebStream: o => use(rk1048_).encodeWebStream("rk1048", o),
  decodeWebStream: o => use(rk1048_).decodeWebStream("rk1048", o)
} satisfies CodecMethods

const tcvn_ = { _sbcs, tcvn: sbcsGenerated.tcvn }
export const tcvn: NamedCodec = {
  encode: (s, o) => use(tcvn_).encode(s, "tcvn", o),
  decode: (b, o) => use(tcvn_).decode(b, "tcvn", o),
  getEncoder: o => use(tcvn_).getEncoder("tcvn", o),
  getDecoder: o => use(tcvn_).getDecoder("tcvn", o),
  encodeWebStream: o => use(tcvn_).encodeWebStream("tcvn", o),
  decodeWebStream: o => use(tcvn_).decodeWebStream("tcvn", o)
} satisfies CodecMethods

const georgianacademy_ = { _sbcs, georgianacademy: sbcsGenerated.georgianacademy }
export const georgianacademy: NamedCodec = {
  encode: (s, o) => use(georgianacademy_).encode(s, "georgianacademy", o),
  decode: (b, o) => use(georgianacademy_).decode(b, "georgianacademy", o),
  getEncoder: o => use(georgianacademy_).getEncoder("georgianacademy", o),
  getDecoder: o => use(georgianacademy_).getDecoder("georgianacademy", o),
  encodeWebStream: o => use(georgianacademy_).encodeWebStream("georgianacademy", o),
  decodeWebStream: o => use(georgianacademy_).decodeWebStream("georgianacademy", o)
} satisfies CodecMethods

const georgianps_ = { _sbcs, georgianps: sbcsGenerated.georgianps }
export const georgianps: NamedCodec = {
  encode: (s, o) => use(georgianps_).encode(s, "georgianps", o),
  decode: (b, o) => use(georgianps_).decode(b, "georgianps", o),
  getEncoder: o => use(georgianps_).getEncoder("georgianps", o),
  getDecoder: o => use(georgianps_).getDecoder("georgianps", o),
  encodeWebStream: o => use(georgianps_).encodeWebStream("georgianps", o),
  decodeWebStream: o => use(georgianps_).decodeWebStream("georgianps", o)
} satisfies CodecMethods

const pt154_ = { _sbcs, pt154: sbcsGenerated.pt154 }
export const pt154: NamedCodec = {
  encode: (s, o) => use(pt154_).encode(s, "pt154", o),
  decode: (b, o) => use(pt154_).decode(b, "pt154", o),
  getEncoder: o => use(pt154_).getEncoder("pt154", o),
  getDecoder: o => use(pt154_).getDecoder("pt154", o),
  encodeWebStream: o => use(pt154_).encodeWebStream("pt154", o),
  decodeWebStream: o => use(pt154_).decodeWebStream("pt154", o)
} satisfies CodecMethods

const viscii_ = { _sbcs, viscii: sbcsGenerated.viscii }
export const viscii: NamedCodec = {
  encode: (s, o) => use(viscii_).encode(s, "viscii", o),
  decode: (b, o) => use(viscii_).decode(b, "viscii", o),
  getEncoder: o => use(viscii_).getEncoder("viscii", o),
  getDecoder: o => use(viscii_).getDecoder("viscii", o),
  encodeWebStream: o => use(viscii_).encodeWebStream("viscii", o),
  decodeWebStream: o => use(viscii_).decodeWebStream("viscii", o)
} satisfies CodecMethods

const iso646cn_ = { _sbcs, iso646cn: sbcsGenerated.iso646cn }
export const iso646cn: NamedCodec = {
  encode: (s, o) => use(iso646cn_).encode(s, "iso646cn", o),
  decode: (b, o) => use(iso646cn_).decode(b, "iso646cn", o),
  getEncoder: o => use(iso646cn_).getEncoder("iso646cn", o),
  getDecoder: o => use(iso646cn_).getDecoder("iso646cn", o),
  encodeWebStream: o => use(iso646cn_).encodeWebStream("iso646cn", o),
  decodeWebStream: o => use(iso646cn_).decodeWebStream("iso646cn", o)
} satisfies CodecMethods

const iso646jp_ = { _sbcs, iso646jp: sbcsGenerated.iso646jp }
export const iso646jp: NamedCodec = {
  encode: (s, o) => use(iso646jp_).encode(s, "iso646jp", o),
  decode: (b, o) => use(iso646jp_).decode(b, "iso646jp", o),
  getEncoder: o => use(iso646jp_).getEncoder("iso646jp", o),
  getDecoder: o => use(iso646jp_).getDecoder("iso646jp", o),
  encodeWebStream: o => use(iso646jp_).encodeWebStream("iso646jp", o),
  decodeWebStream: o => use(iso646jp_).decodeWebStream("iso646jp", o)
} satisfies CodecMethods

const hproman8_ = { _sbcs, hproman8: sbcsGenerated.hproman8 }
export const hproman8: NamedCodec = {
  encode: (s, o) => use(hproman8_).encode(s, "hproman8", o),
  decode: (b, o) => use(hproman8_).decode(b, "hproman8", o),
  getEncoder: o => use(hproman8_).getEncoder("hproman8", o),
  getDecoder: o => use(hproman8_).getDecoder("hproman8", o),
  encodeWebStream: o => use(hproman8_).encodeWebStream("hproman8", o),
  decodeWebStream: o => use(hproman8_).decodeWebStream("hproman8", o)
} satisfies CodecMethods

const macintosh_ = { _sbcs, macintosh: sbcsGenerated.macintosh }
export const macintosh: NamedCodec = {
  encode: (s, o) => use(macintosh_).encode(s, "macintosh", o),
  decode: (b, o) => use(macintosh_).decode(b, "macintosh", o),
  getEncoder: o => use(macintosh_).getEncoder("macintosh", o),
  getDecoder: o => use(macintosh_).getDecoder("macintosh", o),
  encodeWebStream: o => use(macintosh_).encodeWebStream("macintosh", o),
  decodeWebStream: o => use(macintosh_).decodeWebStream("macintosh", o)
} satisfies CodecMethods

const xmaccyrillic_ = { _sbcs, xmaccyrillic: sbcsGenerated.xmaccyrillic }
export const xmaccyrillic: NamedCodec = {
  encode: (s, o) => use(xmaccyrillic_).encode(s, "xmaccyrillic", o),
  decode: (b, o) => use(xmaccyrillic_).decode(b, "xmaccyrillic", o),
  getEncoder: o => use(xmaccyrillic_).getEncoder("xmaccyrillic", o),
  getDecoder: o => use(xmaccyrillic_).getDecoder("xmaccyrillic", o),
  encodeWebStream: o => use(xmaccyrillic_).encodeWebStream("xmaccyrillic", o),
  decodeWebStream: o => use(xmaccyrillic_).decodeWebStream("xmaccyrillic", o)
} satisfies CodecMethods

const shiftjis_ = { _dbcs, shiftjis: dbcsData.shiftjis }
export const shiftjis: NamedCodec = {
  encode: (s, o) => use(shiftjis_).encode(s, "shiftjis", o),
  decode: (b, o) => use(shiftjis_).decode(b, "shiftjis", o),
  getEncoder: o => use(shiftjis_).getEncoder("shiftjis", o),
  getDecoder: o => use(shiftjis_).getDecoder("shiftjis", o),
  encodeWebStream: o => use(shiftjis_).encodeWebStream("shiftjis", o),
  decodeWebStream: o => use(shiftjis_).decodeWebStream("shiftjis", o)
} satisfies CodecMethods

const cp936_ = { _dbcs, cp936: dbcsData.cp936 }
export const cp936: NamedCodec = {
  encode: (s, o) => use(cp936_).encode(s, "cp936", o),
  decode: (b, o) => use(cp936_).decode(b, "cp936", o),
  getEncoder: o => use(cp936_).getEncoder("cp936", o),
  getDecoder: o => use(cp936_).getDecoder("cp936", o),
  encodeWebStream: o => use(cp936_).encodeWebStream("cp936", o),
  decodeWebStream: o => use(cp936_).decodeWebStream("cp936", o)
} satisfies CodecMethods

const gbk_ = { _dbcs, gbk: dbcsData.gbk }
export const gbk: NamedCodec = {
  encode: (s, o) => use(gbk_).encode(s, "gbk", o),
  decode: (b, o) => use(gbk_).decode(b, "gbk", o),
  getEncoder: o => use(gbk_).getEncoder("gbk", o),
  getDecoder: o => use(gbk_).getDecoder("gbk", o),
  encodeWebStream: o => use(gbk_).encodeWebStream("gbk", o),
  decodeWebStream: o => use(gbk_).decodeWebStream("gbk", o)
} satisfies CodecMethods

const gb18030_ = { _dbcs, gb18030: dbcsData.gb18030 }
export const gb18030: NamedCodec = {
  encode: (s, o) => use(gb18030_).encode(s, "gb18030", o),
  decode: (b, o) => use(gb18030_).decode(b, "gb18030", o),
  getEncoder: o => use(gb18030_).getEncoder("gb18030", o),
  getDecoder: o => use(gb18030_).getDecoder("gb18030", o),
  encodeWebStream: o => use(gb18030_).encodeWebStream("gb18030", o),
  decodeWebStream: o => use(gb18030_).decodeWebStream("gb18030", o)
} satisfies CodecMethods

const euckr_ = { _dbcs, cp949: dbcsData.cp949 }
export const euckr: NamedCodec = {
  encode: (s, o) => use(euckr_).encode(s, "cp949", o),
  decode: (b, o) => use(euckr_).decode(b, "cp949", o),
  getEncoder: o => use(euckr_).getEncoder("cp949", o),
  getDecoder: o => use(euckr_).getDecoder("cp949", o),
  encodeWebStream: o => use(euckr_).encodeWebStream("cp949", o),
  decodeWebStream: o => use(euckr_).decodeWebStream("cp949", o)
} satisfies CodecMethods

const cp950_ = { _dbcs, cp950: dbcsData.cp950 }
export const cp950: NamedCodec = {
  encode: (s, o) => use(cp950_).encode(s, "cp950", o),
  decode: (b, o) => use(cp950_).decode(b, "cp950", o),
  getEncoder: o => use(cp950_).getEncoder("cp950", o),
  getDecoder: o => use(cp950_).getDecoder("cp950", o),
  encodeWebStream: o => use(cp950_).encodeWebStream("cp950", o),
  decodeWebStream: o => use(cp950_).decodeWebStream("cp950", o)
} satisfies CodecMethods

const big5_ = { _dbcs, big5hkscs: dbcsData.big5hkscs }
export const big5: NamedCodec = {
  encode: (s, o) => use(big5_).encode(s, "big5hkscs", o),
  decode: (b, o) => use(big5_).decode(b, "big5hkscs", o),
  getEncoder: o => use(big5_).getEncoder("big5hkscs", o),
  getDecoder: o => use(big5_).getDecoder("big5hkscs", o),
  encodeWebStream: o => use(big5_).encodeWebStream("big5hkscs", o),
  decodeWebStream: o => use(big5_).decodeWebStream("big5hkscs", o)
} satisfies CodecMethods

const cp20127_ = { _sbcs, cp20127: sbcsGenerated.ascii }
export const cp20127: NamedCodec = {
  encode: (s, o) => use(cp20127_).encode(s, "cp20127", o),
  decode: (b, o) => use(cp20127_).decode(b, "cp20127", o),
  getEncoder: o => use(cp20127_).getEncoder("cp20127", o),
  getDecoder: o => use(cp20127_).getDecoder("cp20127", o),
  encodeWebStream: o => use(cp20127_).encodeWebStream("cp20127", o),
  decodeWebStream: o => use(cp20127_).decodeWebStream("cp20127", o)
} satisfies CodecMethods
