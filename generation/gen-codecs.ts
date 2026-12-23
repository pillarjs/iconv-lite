import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"

// Generate lib/index-codecs.ts: one export per codec of the built-in registry.
// Reads the built registry, so run `npm run build` first.
const root = path.join(import.meta.dirname, "..")
const destFileName = "lib/index-codecs.ts"
const load = (file: string) => import(pathToFileURL(path.join(root, "dist/encodings", file)).href)

const registry = (await load("index.js")).default()
const internal = (await load("internal.js")).default
// Codec classes that need their whole module, such as UTF-16's BOM detection using UTF-16LE.
const codecModules = ["utf16", "utf32", "utf7", "eucjp", "iso2022jp"]
const namespaces: Record<string, Record<string, unknown>> = {}
for (const name of [...codecModules, "dbcs-data", "sbcs-data", "sbcs-data-generated"]) {
  namespaces[name] = await load(name + ".js")
}
const dataImports: Record<string, string> = { "dbcs-data": "dbcsData", "sbcs-data": "sbcsData", "sbcs-data-generated": "sbcsGenerated" }

// WHATWG names for encodings whose iconv-lite codec name differs (https://encoding.spec.whatwg.org/#names-and-labels).
const exportNames: Record<string, string> = { big5hkscs: "big5", cp949: "euckr", cp866: "ibm866", koi8ru: "koi8u" }

function findExport (modules: string[], value: unknown) {
  for (const module of modules) {
    const name = Object.keys(namespaces[module]).find(key => key !== "default" && namespaces[module][key] === value)
    if (name) return { module, name }
  }
  throw new Error("Definition not exported by name: " + JSON.stringify(value).slice(0, 60))
}

const codecs: string[] = []
const used = new Set<string>()
for (const [key, definition] of Object.entries(registry)) {
  if (typeof definition === "string" || key.startsWith("_")) continue
  let definitions
  if (typeof definition === "function") {
    const module = codecModules.find(module => namespaces[module][key] === definition)
    if (!module) throw new Error("Codec not found in a codec module: " + key)
    definitions = module + "Module"
    used.add(module)
  } else if (internal[key] === definition) {
    definitions = "internal"
    used.add("internal")
  } else {
    const type = (definition as { type: string }).type
    const source = findExport(type === "_dbcs" ? ["dbcs-data"] : ["sbcs-data-generated", "sbcs-data"], definition)
    used.add(type).add(source.module)
    definitions = `{ ${type}, ${key}: ${dataImports[source.module]}.${source.name} }`
  }
  const name = exportNames[key] ?? key
  // Inline definitions get a constant, so every method registers the same object.
  const inline = definitions.startsWith("{")
  const ref = inline ? name + "_" : definitions
  const args = `${ref}, ${JSON.stringify(key)}`
  codecs.push(
    (inline ? `const ${ref} = ${definitions}\n` : "") +
    `export const ${name}: NamedCodec = {\n` +
    `  encode: (s: string, o?: EncodeOptions) => api.encode(${args}, s, o),\n` +
    `  decode: (b: Uint8Array, o?: DecodeOptions) => api.decode(${args}, b, o),\n` +
    `  getEncoder: (o?: EncodeOptions) => api.getEncoder(${args}, o),\n` +
    `  getDecoder: (o?: DecodeOptions) => api.getDecoder(${args}, o),\n` +
    `  encodeWebStream: (o?: EncodeOptions) => api.encodeWebStream(${args}, o),\n` +
    `  decodeWebStream: (o?: DecodeOptions) => api.decodeWebStream(${args}, o)\n` +
    "}\n"
  )
}

const imports = [
  "import type { EncodeOptions, DecodeOptions } from \"./iconv.js\"",
  "import type { NamedCodec } from \"./codecs.js\"",
  "import * as api from \"./codecs.js\"",
  ...(used.has("internal") ? ["import internal from \"../encodings/internal.js\""] : []),
  ...codecModules.filter(module => used.has(module)).map(module => `import * as ${module}Module from "../encodings/${module}.js"`),
  ...(used.has("_dbcs") ? ["import { _dbcs } from \"../encodings/dbcs-codec.js\""] : []),
  ...(used.has("_sbcs") ? ["import { _sbcs } from \"../encodings/sbcs-codec.js\""] : []),
  ...Object.keys(dataImports).filter(module => used.has(module)).map(module => `import * as ${dataImports[module]} from "../encodings/${module}.js"`)
]

fs.writeFileSync(path.join(root, destFileName),
  "// Generated codec exports. Don't edit manually. Regenerate using generation/gen-codecs.ts script.\n" +
  "// Each codec is an object literal, so bundlers drop the codecs and tables that an application doesn't import.\n" +
  imports.join("\n") + "\n" +
  "export type { NamedCodec, EncodeOptions, DecodeOptions }\n" +
  "export type { EncoderStream, DecoderStream } from \"./iconv.js\"\n\n" +
  codecs.join("\n"))
console.log(`Generated ${codecs.length} codecs in ${destFileName}`)
