import type { SizeLimitConfig } from "size-limit"

export default [
  {
    name: "Web bundle (Brotli)",
    path: "dist/lib/index-web.js",
    limit: "85.5 kB"
  },
  {
    name: "Node bundle (Brotli)",
    path: "dist/lib/index-node.js",
    limit: "85.5 kB",
    // Select the Node backend and leave Node's built-in modules external.
    modifyRolldownConfig: config => ({ ...config, platform: "node" })
  },
  {
    // Each codec must stay an object literal, so an application bundles only the codecs it imports.
    name: "UTF-8 codec bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    import: "{ utf8 }",
    limit: "4.3 kB"
  },
  {
    name: "GBK codec bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    import: "{ gbk }",
    limit: "20.8 kB"
  },
  {
    name: "All codecs bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    limit: "86.1 kB"
  },
  {
    // Generated code: six methods per codec are published even when bundlers drop them.
    name: "Published codecs module",
    path: "dist/lib/index-codecs.js",
    rolldown: false,
    brotli: false,
    limit: "50 kB"
  },
  {
    name: "All encodings bundle (Brotli)",
    path: "dist/encodings/index.js",
    limit: "83 kB"
  },
  {
    name: "Published encodings and declarations",
    path: "dist/encodings/**/*",
    rolldown: false,
    brotli: false,
    limit: "362.8 kB"
  },
  {
    name: "Published JavaScript and declarations",
    path: "dist/**/*",
    rolldown: false,
    brotli: false,
    limit: "481.2 kB"
  }
] satisfies SizeLimitConfig
