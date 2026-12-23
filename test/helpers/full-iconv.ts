import type { Backend } from "../../lib/iconv.js"
import type { EncodingDefinitions } from "../../lib/encoding-registry.js"
import Iconv from "../../lib/iconv.js"
import getEncodings from "../../encodings/index.js"

// Every built-in encoding, as the package entry points register them.
export default class FullIconv<Bytes extends Uint8Array = Uint8Array> extends Iconv<Bytes> {
  constructor (backend?: Backend<Bytes>, encodings: () => EncodingDefinitions<Bytes> = getEncodings) {
    super(backend, encodings)
  }
}
