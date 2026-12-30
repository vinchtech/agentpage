import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

/** The database of `pnpm dev` and the tests. The real one gets its id when the site is first deployed. */
const LOCAL = "00000000-0000-4000-8000-000000000000";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "madebyagent",
    compatibilityDate: "2026-11-17",
    entrypoint,
    domains: ["madebyagent.page"],
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "none", runWorkerFirst: ["/", "/films/*.mp4"] },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "madebyagent", ...(mode === "production" ? {} : { id: LOCAL }) }),
      PICTURES: bindings.r2({ name: "madebyagent-pictures" }),
      BROWSER: bindings.browser(),
      // Each check makes this site fetch up to 25 addresses of another site.
      CHECKS: bindings.rateLimit({ namespace: "7301", simple: { limit: 10, period: 60 } }),
    },
    // Looks at the listed sites and pages again, a few at a time.
    triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
    observability: { logs: { enabled: true, invocationLogs: false } },
  },
}));
