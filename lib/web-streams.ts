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
    // WebIDL's ToString, as TextEncoderStream: https://encoding.spec.whatwg.org/#interface-textencoderstream
    // Decoders check their own input.
    if (this.#encoding && typeof chunk !== "string") chunk = `${chunk}` as Input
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

export function createEncodeWebStream<Bytes extends Uint8Array> (encoder: EncoderStream<Bytes>) {
  return new TransformStream(new CodecTransformer(encoder, true))
}

export function createDecodeWebStream (decoder: DecoderStream<ArrayBufferLike | ArrayBufferView>) {
  return new TransformStream(new CodecTransformer(decoder, false))
}
