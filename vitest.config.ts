import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The playground imports pagebyagent by name, as an app would; tests run it on the source.
  resolve: { alias: [{ find: /^pagebyagent(?=\/|$)/, replacement: fileURLToPath(new URL("./src", import.meta.url)) }] },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});
