import type { SizeLimitConfig } from "size-limit"

export default [
  {
    name: "Web bundle (Brotli)",
    path: "dist/lib/index-web.js",
    limit: "85.7 kB"
  },
  {
    name: "Node bundle (Brotli)",
    path: "dist/lib/index-node.js",
    limit: "85.8 kB",
    // Select the Node backend and leave Node's built-in modules external.
    modifyRolldownConfig: config => ({ ...config, platform: "node" })
  },
  {
    // codec() must stay free of side effects, so an application bundles only the codecs it imports.
    name: "UTF-8 codec bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    import: "{ utf8 }",
    limit: "3.7 kB"
  },
  {
    name: "GBK codec bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    import: "{ gbk }",
    limit: "20.9 kB"
  },
  {
    name: "All codecs bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    limit: "84.4 kB"
  },
  {
    // Generated code, published whole even when bundlers drop the codecs.
    name: "Published codecs module",
    path: "dist/lib/index-codecs.js",
    rolldown: false,
    brotli: false,
    limit: "9.5 kB"
  },
  {
    name: "All encodings bundle (Brotli)",
    path: "dist/encodings/index.js",
    limit: "82.9 kB"
  },
  {
    name: "Published encodings and declarations",
    path: "dist/encodings/**/*",
    rolldown: false,
    brotli: false,
    limit: "359.4 kB"
  },
  {
    name: "Published JavaScript and declarations",
    path: "dist/**/*",
    rolldown: false,
    brotli: false,
    limit: "438.3 kB"
  }
] satisfies SizeLimitConfig
