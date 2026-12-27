import type { SizeLimitConfig } from "size-limit"

export default [
  {
    name: "Web bundle (Brotli)",
    path: "dist/lib/index-web.js",
    limit: "86 kB"
  },
  {
    name: "Node bundle (Brotli)",
    path: "dist/lib/index-node.js",
    limit: "86 kB",
    // Select the Node backend and leave Node's built-in modules external.
    modifyRolldownConfig: config => ({ ...config, platform: "node" })
  },
  {
    // Each codec must stay an object literal, so an application bundles only the codecs it imports.
    name: "UTF-8 codec bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    import: "{ utf8 }",
    limit: "6 kB"
  },
  {
    name: "GBK codec bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    import: "{ gbk }",
    limit: "23 kB"
  },
  {
    name: "All codecs bundle (Brotli)",
    path: "dist/lib/index-codecs.js",
    limit: "87 kB"
  },
  {
    // Generated code: six methods per codec are published even when bundlers drop them.
    name: "Published codecs module",
    path: "dist/lib/index-codecs.js",
    rolldown: false,
    brotli: false,
    limit: "50.5 kB"
  },
  {
    name: "All encodings bundle (Brotli)",
    path: "dist/encodings/index.js",
    limit: "83.5 kB"
  },
  {
    name: "Published encodings and declarations",
    path: "dist/encodings/**/*",
    rolldown: false,
    brotli: false,
    limit: "375 kB"
  },
  {
    name: "Published JavaScript and declarations",
    path: "dist/**/*",
    rolldown: false,
    brotli: false,
    limit: "495 kB"
  }
] satisfies SizeLimitConfig
