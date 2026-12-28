import { expect } from "vitest"
import utils from "./helpers/utils.js"

const iconv = utils.requireIconv()

// Independent references: https://www.rfc-editor.org/rfc/rfc4648#section-8, and atob(), which
// implements https://infra.spec.whatwg.org/#forgiving-base64-decode.
const references = {
  hex (text: string) {
    if (!/^([0-9A-Fa-f]{2})*$/.test(text)) return "rejected"
    return (text.match(/../g) ?? []).join(" ").toLowerCase()
  },
  base64 (text: string) {
    // atob() in Node.js 22.0.0 reads the low byte of these characters.
    if (/[^ -~\s]/.test(text)) return "rejected"
    let binary
    try { binary = atob(text) } catch { return "rejected" }
    return Array.from(binary, char => char.charCodeAt(0).toString(16).padStart(2, "0")).join(" ")
  }
}

function encodeChunks (chunks: string[], encoding: string, options = {}) {
  const encoder = iconv.getEncoder(encoding, options)
  const parts = chunks.map(chunk => encoder.write(chunk)!)
  return utils.hex(utils.concatBufs([...parts, encoder.end() ?? new Uint8Array()]))
}

function outcome (run: () => string) {
  try { return run() } catch (error) {
    expect(error).toBeInstanceOf(TypeError)
    return "rejected"
  }
}

describe("Hex and Base64", function () {
  for (const [encoding, reference] of Object.entries(references)) {
    it(`${encoding} matches its spec for every short text, whole or split at every position`, function () {
      let texts = [""]
      for (let length = 0; length <= 5; length++) {
        for (const text of texts) {
          const whole = outcome(() => utils.hex(iconv.encode(text, encoding)))
          expect(whole, JSON.stringify(text)).toBe(reference(text))
          for (let split = 0; split <= length; split++) {
            const chunks = [text.slice(0, split), text.slice(split)]
            expect(outcome(() => encodeChunks(chunks, encoding)), JSON.stringify(chunks)).toBe(whole)
          }
        }
        texts = texts.flatMap(text => ["A", "=", "-", "\n", "\u0141"].map(char => text + char))
      }
    })

    it(`${encoding} reports the first invalid character in long text`, function () {
      for (const length of [128, 1024, 4096]) {
        for (const char of ["!", "_", "\u0141", "😀"]) {
          const text = "A".repeat(length) + char + "A".repeat(8 - char.length)
          expect(() => iconv.encode(text, encoding)).toThrow(`Invalid character ${JSON.stringify(char)} in ${encoding} at index ${length}`)
        }
      }
    })
  }

  it("reports incomplete input", function () {
    for (const [text, encoding] of [["abc", "hex"], ["Q", "base64"], ["QUJDR", "base64"], ["QQ=", "base64"], ["QUI==", "base64"]] as const) {
      expect(() => iconv.encode(text, encoding), text).toThrow(`Incomplete ${encoding} input`)
    }
  })

  it("rejects text after Base64 padding", function () {
    expect(() => iconv.encode("QQ==QUJD", "base64")).toThrow("Invalid character \"Q\" in base64 at index 4")
    expect(() => iconv.encode("QQ===", "base64")).toThrow("Invalid character \"=\" in base64 at index 4")
  })

  it("accepts both cases in hex and nonzero Base64 pad bits", function () {
    expect(utils.hex(iconv.encode("00aAFF", "hex"))).toBe("00 aa ff")
    expect(utils.hex(iconv.encode("QR==", "base64"))).toBe("41")
  })

  it("keeps an encoder usable after a rejected write, and resets it when end() rejects", function () {
    const encoder = iconv.getEncoder("hex")
    expect(encoder.write("414")).toHaveLength(1)
    expect(() => encoder.write("2z")).toThrow("Invalid character \"z\" in hex at index 1")
    expect(utils.hex(encoder.write("2"))).toBe("42")
    encoder.write("4")
    expect(() => encoder.end()).toThrow("Incomplete hex input")
    expect(encoder.end()).toBeUndefined()
    expect(utils.hex(encoder.write("43"))).toBe("43")
  })

  it("ignores ASCII whitespace in Base64, without calling the handler", function () {
    const text = "QUJD".repeat(19) + "\r\nSG Vs\tbG\f8=\r\n"
    const expected = "41 42 43 ".repeat(19) + "48 65 6c 6c 6f"
    const invalidCharHandler = vi.fn()
    for (const options of [{}, { invalidCharHandler }]) {
      expect(utils.hex(iconv.encode(text, "base64", options)!)).toBe(expected)
      for (let split = 0; split <= text.length; split++) {
        expect(encodeChunks([text.slice(0, split), text.slice(split)], "base64", options), `split at ${split}`).toBe(expected)
      }
    }
    expect(invalidCharHandler).not.toHaveBeenCalled()
    expect(() => iconv.encode("41 42", "hex")).toThrow("Invalid character \" \" in hex at index 2")
    expect(() => iconv.encode("QU\r\nI!", "base64")).toThrow("Invalid character \"!\" in base64 at index 5")
  })

  describe("invalidCharHandler", function () {
    it("translates the base64url alphabet", function () {
      const invalidCharHandler = (char: string) => ({ "-": "+", _: "/" })[char]
      expect(utils.hex(iconv.encode("Q_8-", "base64", { invalidCharHandler })!)).toBe("43 ff 3e")
      expect(() => iconv.encode("Q_8!", "base64", { invalidCharHandler })).toThrow("Invalid character \"!\" in base64")
    })

    it("receives each invalid character with its position", function () {
      const calls: unknown[] = []
      const invalidCharHandler = (char: string, index: number) => { calls.push([char, index]); return "" }
      expect(utils.hex(iconv.encode("4😀1 4\u01412", "hex", { invalidCharHandler })!)).toBe("41 42")
      expect(calls).toStrictEqual([["😀", 1], [" ", 3], ["\u0141", 5]])
    })

    it("cancels, and rejects an invalid replacement", function () {
      expect(iconv.encode("41 42", "hex", { invalidCharHandler: () => true })).toBeNull()
      expect(() => iconv.encode("41 42", "hex", { invalidCharHandler: () => "z" })).toThrow("Replacement \"z\" cannot be encoded in hex")
    })

    it("can't complete incomplete input", function () {
      expect(() => iconv.encode("41 4", "hex", { invalidCharHandler: () => "" })).toThrow("Incomplete hex input")
    })
  })
})
