import type { Iconv } from "iconv-lite"

// Big5-HKSCS codes for Ê and ê, where one code can stand for two characters. WHATWG Big5 no longer
// encodes them, so this custom table exercises the DBCS sequence encoder instead.
// https://encoding.spec.whatwg.org/#index-big5-pointer
export const sequenceEncoding = "x-big5-seq"

export function addSequenceEncoding (iconv: Pick<Iconv<Uint8Array>, "addEncoding">) {
  iconv.addEncoding({
    [sequenceEncoding]: {
      type: "_dbcs",
      table: () => [
        ["0", "\u0000", 127],
        ["8862", "\u0FFF\u00CA\u0304", "\u1EBE", "\u0FFF\u00CA\u030C", "\u1EC0", "\u00CA"],
        ["88a3", "\u0FFF\u00EA\u0304", "\u1EBF", "\u0FFF\u00EA\u030C", "\u1EC1", "\u00EA"],
        ["a4a4", "中"],
        ["fa40", "\uD841\uDD47"]
      ]
    }
  })
}
