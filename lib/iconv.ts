import type { BuiltinEncoding } from "../encodings/index.js"
import type { Codec, EncodingDefinitions, AddEncodingOptions } from "./encoding-registry.js"
import Converter from "./conversion.js"
import EncodingRegistry from "./encoding-registry.js"

/** Built-in suggestions and labels supplied by external encoding packages. */
export type { BuiltinEncoding }
export type Encoding = BuiltinEncoding | (string & {}) | number

export interface DecodeOptions {
  /**
   * Throw a TypeError on invalid input instead of inserting U+FFFD. @default false
   * Supported by UTF-8, UTF-16, UTF-32, UTF-7, ISO-2022-JP and table-based single-byte and multibyte codecs.
   */
  fatal?: boolean;
  /**
   * Strip the Byte Order Mark (BOM) from the input,
   * when decoding, if the codec is BOM-aware. @default true
   */
  stripBOM?: boolean | (() => void);
  /** Override the default endianness for `UTF-16` and `UTF-32` decodings. */
  defaultEncoding?: Encoding;
  /**
   * Literal replacement text for decoding errors in SBCS, DBCS, ISO-2022-JP, CESU-8 and UTF-32.
   * May be empty. @default "�"
   * Fatal decoding still throws where supported.
   */
  defaultCharUnicode?: string;
}

export interface EncodeOptions {
  /**
   * Add a Byte Order Mark (BOM) to the output if the codec is BOM-aware.
   * @default `true` for `utf-16` and `utf-32`, `false` otherwise.
   */
  addBOM?: boolean | null;
  /** Override the default endianness for `UTF-32` encoding. */
  defaultEncoding?: Encoding;
  /**
   * Replacement byte for unrepresentable characters in table-based single-byte and multibyte encodings.
   * Must be an integer in 0x00–0xFF. @default 0x3F
   * ISO-2022-JP accepts only ASCII bytes other than ESC, SO and SI.
   */
  defaultCharByte?: number;
  /**
   * Called when encoding a character that cannot be represented in the target encoding.
   * Return `true` to discard the current write (or buffered end output) and return `null`.
   * Later writes may still succeed. A cancellation also makes `iconv.encode()` return `null`.
   * Return a string to encode it instead (an empty string omits the character).
   * An unencodable replacement or any other return value throws a TypeError,
   * without invoking the handler recursively.
   * Return `false` or nothing to keep the default replacement bytes.
   * Thrown errors propagate to the caller or become errors on `encodeStream()`.
   *
   * Used by single-byte and multibyte encoders, UTF-8, UTF-16, UTF-32, and binary.
   * These encoders buffer a trailing high surrogate until the next nonempty write or `end()`.
   * CESU-8 and UTF-7 preserve all UTF-16 code units and never invoke it.
   * Hex and Base64 reject this option.
   *
   * @param char - The unencodable character.
   * @param index - The zero-based code-point position in the original write where the character starts.
   */
  invalidCharHandler?: (char: string, index: number) => string | boolean | void;
}

export interface EncoderStream<Bytes extends Uint8Array = Buffer, CanCancel extends boolean = boolean> {
  /** Encodes a chunk. A cancelling handler discards this write's output and returns `null`. */
  write(str: string): CanCancel extends true ? Bytes | null : Bytes;
  /** Flushes buffered characters. A cancelling handler may return `null` here too. */
  end(): (CanCancel extends true ? Bytes | null : Bytes) | undefined;
  /** Optional complete-input fast path, used by encode() instead of write()/end(). */
  encode?(str: string): CanCancel extends true ? Bytes | null : Bytes;
}

export interface DecoderStream {
  write(buf: Buffer | Uint8Array): string;
  end(): string | undefined;
  /** Optional complete-input fast path, used by decode() instead of write()/end(). */
  decode?(buf: Buffer | Uint8Array): string;
}

export interface Backend<Bytes extends Uint8Array = Uint8Array> {
  allocBytes(numBytes: number, fill?: number): Uint8Array;
  /**
   * Optional shared output buffer for `bytesToResult()`, which copies it. Valid until the next call.
   * For output usually much shorter than `numBytes`.
   */
  allocScratch?(numBytes: number): Uint8Array;
  /**
   * Optional native read of UTF-16 code units from `start`, up to the length of the returned array.
   * The array is shared: valid until the next call.
   */
  readUnits?(str: string, start: number): Uint16Array;
  bytesToResult(bytes: Uint8Array, finalLen: number): Bytes;
  concatByteResults(bufs: Bytes[]): Bytes;
  allocRawChars(numChars: number): Uint16Array;
  rawCharsToResult(rawChars: Uint16Array, finalLen: number): string;
  encodeString(str: string, encoding: "utf8" | "binary" | "hex" | "base64"): Bytes;
  /** `"ascii"` is only for bytes already known to be below 0x80, so a backend may treat it like `"binary"`. */
  decodeBytes(bytes: Uint8Array, encoding: "ascii" | "binary" | "hex" | "base64"): string;
  /** Optional native check for bytes entirely within the ASCII range. */
  isAscii?(bytes: Uint8Array): boolean;
  copyBytes(bytes: Uint8Array): Uint8Array;
  /** Optional native UTF-16 encoding, preserving every code unit, including lone surrogates. */
  encodeUtf16?(str: string, bigEndian: boolean): Bytes;
  /** Optional native UTF-16 decoding of an even number of bytes, keeping lone surrogates as is. */
  decodeUtf16?(bytes: Uint8Array, bigEndian: boolean): string;
}

/** The public API, derived from the shared implementation without its private members. */
export interface WebIconv<Bytes extends Uint8Array = Uint8Array> extends Pick<Iconv<Bytes>, keyof Iconv<Bytes>> {}

const MAX_CACHED_LABELS = 256

// Each instance owns its backend, codec cache, settings and streaming API.
export default class Iconv<Bytes extends Uint8Array = Uint8Array> extends Converter<Bytes> {
  // A private field, not an own property replaced later: deleting an own property
  // would switch every instance to slow dictionary-mode property lookups.
  #backend: Backend<Bytes> | undefined
  #getEncodings: () => EncodingDefinitions<Bytes>
  /** A cache of all loaded encoding definitions. */
  declare encodings: EncodingDefinitions<Bytes> | null
  /** A cache of initialized codec objects. */
  declare _codecDataCache: Record<string, Codec<Bytes>>
  /** `_codecDataCache` keys by the label callers pass, so repeated labels skip normalization. */
  #labelKeys = new Map<string, string>()
  /** The registry `#labelKeys` was resolved against. */
  #labelRegistry: EncodingDefinitions<Bytes> | null = null
  /** The `_codecDataCache` key of the codec `#resolveCodec` returned last. */
  #resolvedKey = ""
  /** Legacy alias for {@link Iconv.encode}. */
  declare readonly toEncoding: Iconv<Bytes>["encode"]
  /** Legacy alias for {@link Iconv.decode}. */
  declare readonly fromEncoding: Iconv<Bytes>["decode"]
  /** `getEncodings` creates the registry on first use. */
  constructor (backend: Backend<Bytes> | undefined, getEncodings: () => EncodingDefinitions<Bytes>) {
    super()
    // Load the registry on first use; DBCS table factories defer data allocation.
    this.encodings = null
    this.#getEncodings = getEncodings
    this._codecDataCache = Object.create(null)

    // Preserve standalone calls through named exports and destructured methods.
    for (const method of [
      "encode", "decode", "encodingExists", "getEncodings", "addEncoding", "getCodec",
      "getEncoder", "getDecoder", "encodeWebStream", "decodeWebStream", "setBackend"
    ] as const) {
      // A mapped assignment keeps each bound method's overloads intact.
      Object.assign(this, { [method]: this[method].bind(this) })
    }

    this.toEncoding = this.encode
    this.fromEncoding = this.decode

    if (backend !== undefined) this.setBackend(backend)
  }

  /** The backend that creates byte and string results. */
  get backend (): Backend<Bytes> {
    // Preserve the unconfigured core entry point and its helpful error message.
    if (this.#backend === undefined) throw new Error("iconv-lite backend is not set. Please use iconv.setBackend().")
    return this.#backend
  }

  set backend (backend: Backend<Bytes>) {
    this.#backend = backend
  }

  /** Checks if a given encoding is supported by `iconv-lite`. */
  encodingExists (enc: string | number): enc is Encoding {
    try {
      this.getCodec(enc)
      return true
    } catch (e) {
      return false
    }
  }

  /**
   * Lists the supported encodings by their name in iconv-lite, such as `"windows1252"`, in alphabetical order.
   * Leaves out aliases.
   */
  getEncodings (): string[] {
    const registry = this.encodings ??= this.#getEncodings()
    // Keys that start with "_" are internal codecs, and strings are aliases.
    return Object.keys(registry).filter(name => name[0] !== "_" && typeof registry[name] !== "string").sort()
  }

  /** Registers codec definitions atomically. Repeating equivalent definitions is a no-op. */
  addEncoding (definitions: EncodingDefinitions<Bytes>, options?: AddEncodingOptions) {
    const registry = this.encodings || this.#getEncodings()
    const next = EncodingRegistry.extend(registry, definitions, options)
    this.encodings = next
    if (next !== registry) this._codecDataCache = Object.create(null)
  }

  /**
   * Returns a codec object for the given `encoding`.
   * @throws {RangeError} If the `encoding` is not recognized.
   */
  getCodec (encoding: Encoding): Codec<Bytes> {
    // Labels seen before, such as "windows-1251", need no normalization on each call.
    // Codecs stay in _codecDataCache, so replacing it or the backend still takes effect.
    if (typeof encoding === "string" && this.encodings === this.#labelRegistry) {
      const key = this.#labelKeys.get(encoding)
      const codec = key === undefined ? undefined : this._codecDataCache[key]
      if (codec) return codec
    }

    const codec = this.#resolveCodec(encoding)
    if (typeof encoding === "string") {
      // A label may resolve differently after the registry changes.
      if (this.#labelRegistry !== this.encodings) {
        this.#labelKeys.clear()
        this.#labelRegistry = this.encodings
      }
      // Bound the cache: arbitrary spellings of a label must not grow it without limit.
      if (this.#labelKeys.size < MAX_CACHED_LABELS) this.#labelKeys.set(encoding, this.#resolvedKey)
    }
    return codec
  }

  #resolveCodec (encoding: Encoding): Codec<Bytes> {
    if (!this.encodings) {
      this.encodings = this.#getEncodings()
    }

    this.#resolvedKey = this.resolveCodec(this.encodings, this._codecDataCache, encoding)
    return this._codecDataCache[this.#resolvedKey]
  }

  setBackend (backend: Backend<Bytes>) {
    this.#backend = backend
    this._codecDataCache = Object.create(null)
  }
}
