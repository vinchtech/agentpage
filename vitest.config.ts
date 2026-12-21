import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The playground imports agentpage by name, as an app would; tests run it on the source.
  resolve: { alias: [{ find: /^agentpage(?=\/|$)/, replacement: fileURLToPath(new URL("./src", import.meta.url)) }] },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});
