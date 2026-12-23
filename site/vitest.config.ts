import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [cloudflareTest({ config: true })],
  test: { include: ["test/**/*.test.ts"], provide: { migrations: await readD1Migrations({ migrationsDir: `${import.meta.dirname}/migrations` }) } },
});
