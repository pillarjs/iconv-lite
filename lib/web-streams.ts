import type { EncoderStream, DecoderStream } from "./iconv.js"

// TransformStream owns backpressure, cancellation and error propagation. The
// transformer only adapts the codec's synchronous write/end lifecycle.
type StreamCodec<Input, Output> = { write: (chunk: Input) => Output | null, end: () => Output | null | undefined }

class CodecTransformer<Input, Output extends string | Uint8Array> {
  #codec: { write: (chunk: Input) => Output | null, end: () => Output | null | undefined }
  #encoding: boolean

  constructor (codec: StreamCodec<Input, Output>, encoding: boolean) {
    this.#codec = codec
    this.#encoding = encoding
  }

  transform (chunk: Input, controller: TransformStreamDefaultController<Output>) {
    if (this.#encoding) {
      // WebIDL's ToString, as TextEncoderStream: https://encoding.spec.whatwg.org/#interface-textencoderstream
      if (typeof chunk !== "string") chunk = `${chunk}` as Input
    } else if (!(chunk instanceof Uint8Array)) {
      chunk = toBytes(chunk) as Input
    }
    this.#enqueue(this.#codec.write(chunk), controller)
  }

  flush (controller: TransformStreamDefaultController<Output>) {
    this.#enqueue(this.#codec.end(), controller)
  }

  #enqueue (result: Output | null | undefined, controller: TransformStreamDefaultController<Output>) {
    // A handler returning true discards the current write; it does not cancel
    // the stream. Throwing from a codec or handler errors both stream sides.
    if (result?.length) controller.enqueue(result)
  }
}

/* v8 ignore next -- browsers without cross-origin isolation have no SharedArrayBuffer */
const SharedBuffer: abstract new (length: number) => ArrayBufferLike = typeof SharedArrayBuffer === "function" ? SharedArrayBuffer : ArrayBuffer

// Any BufferSource, as TextDecoderStream: https://encoding.spec.whatwg.org/#interface-textdecoderstream
// A detached buffer reads as empty.
function toBytes (chunk: unknown) {
  if (ArrayBuffer.isView(chunk)) {
    return chunk.byteLength ? new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength) : new Uint8Array(0)
  }
  if (chunk instanceof ArrayBuffer || chunk instanceof SharedBuffer) {
    return chunk.byteLength ? new Uint8Array(chunk) : new Uint8Array(0)
  }
  throw new TypeError("Iconv decoding stream needs a BufferSource (ArrayBuffer or ArrayBuffer view) as its input.")
}

export function createEncodeWebStream<Bytes extends Uint8Array> (encoder: EncoderStream<Bytes>) {
  return new TransformStream(new CodecTransformer(encoder, true))
}

export function createDecodeWebStream (decoder: DecoderStream) {
  return new TransformStream(new CodecTransformer(decoder, false))
}
