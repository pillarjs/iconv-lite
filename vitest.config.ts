import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"

export default defineConfig({
  test: {
    maxWorkers: 2,
    projects: ["node", "web"].map(backend => ({
      // Exercise TypeScript sources; native import tests exercise dist.
      resolve: {
        alias: [
          { find: /^iconv-lite$/, replacement: fileURLToPath(new URL("./lib/index-node.ts", import.meta.url)) },
          { find: /^iconv-lite\/web$/, replacement: fileURLToPath(new URL("./lib/index-web.ts", import.meta.url)) },
          { find: /^iconv-lite\/codecs$/, replacement: fileURLToPath(new URL("./lib/index-codecs.ts", import.meta.url)) },
          { find: /^iconv-lite\/encodings\/tables\//, replacement: fileURLToPath(new URL("./encodings/tables/", import.meta.url)) }
        ]
      },
      test: {
        name: backend,
        environment: "node",
        globals: true,
        include: ["test/*.test.ts"],
        setupFiles: ["./test/env/" + backend + "-backend.ts"],
        allowOnly: false
      }
    })),
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts", "encodings/**/*.ts", "backends/**/*.ts"],
      exclude: ["**/*.d.ts"],
      reporter: ["text", "lcov", "html"],
      // Set from Node.js 24, the lowest: Node.js 22-24 skip the Uint8Array.fromBase64 and #toBase64 paths.
      thresholds: { statements: 98, branches: 98, functions: 100, lines: 98 }
    }
  }
})
