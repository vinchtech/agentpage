import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { expect, it } from "vitest";

const file = "examples/quick-start.mjs";

it("shows the quick start in the README exactly as it is tested", () => {
  expect(readFileSync("README.md", "utf8")).toContain(`\`\`\`js\n${readFileSync(file, "utf8")}\`\`\``);
});

// It imports the built package, like an app does.
it.skipIf(!existsSync("dist/mcp/index.js"))("runs the quick start: guide, preview, publish, visit", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "quick-start-"));
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const app = spawn(process.execPath, [resolve(file)], { cwd, env: { ...process.env, PORT: String(port) } });
  try {
    await new Promise((ready, failed) => {
      app.stdout.once("data", ready);
      app.once("exit", (code) => failed(new Error(`stopped with ${code}`)));
    });
    const client = new Client({ name: "test", version: "1" });
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://localhost:${port}/mcp`)));
    const call = async (name: string, args: Record<string, unknown>) =>
      (await client.callTool({ name, arguments: { target: "ann", ...args } })).structuredContent as Record<string, string>;
    const visit = async (url: string) => {
      const res = await fetch(url);
      return { status: res.status, robots: res.headers.get("x-robots-tag"), html: await res.text() };
    };

    expect((await call("get_design_guide", { format: "markdown" })).markdown).toContain("contact");
    expect(await call("get_design", { target: "bob" })).toMatchObject({ status: "not_found" });
    expect(await visit(`http://localhost:${port}/ann`)).toMatchObject({ status: 404 });

    const html = '<h1>Ann</h1><p>I make bowls.</p><ap-slot name="contact"></ap-slot>';
    const preview = await call("preview_design", { html, css: "h1{color:#234}" });
    expect(preview).toMatchObject({ status: "ok" });
    expect(await visit(preview.preview_url!)).toMatchObject({ status: 200, robots: "noindex" });

    const published = await call("publish_design", { from_preview: preview.preview_id });
    expect(published).toMatchObject({ status: "ok", url: `http://localhost:${port}/ann` });
    const live = await visit(published.url!);
    expect(live).toMatchObject({ status: 200, robots: null });
    for (const part of ["I make bowls.", 'href="/contact/ann"', 'name="agent-page"', "h1{color:#234}"]) expect(live.html).toContain(part);

    // The stored basedOn protects newer work.
    const edit = (replacement: string) => ({ from_live: true, edits: { html: [{ target: "bowls", replacement }] } });
    const [older, newer] = [await call("preview_design", edit("cups")), await call("preview_design", edit("plates"))];
    expect(await call("publish_design", { from_preview: newer.preview_id })).toMatchObject({ status: "ok" });
    expect(await call("publish_design", { from_preview: older.preview_id })).toMatchObject({ status: "invalid" });

    // Finding the page, and going back to how it was.
    expect(await call("list_design_pages", {})).toMatchObject({ pages: [{ target: "ann", live: true }] });
    const { versions } = (await call("get_design", { include_versions: true })) as unknown as { versions: { version_id: string }[] };
    const back = await call("preview_design", { from_version: versions.at(-1)!.version_id, head: { title: "Ann & co", lang: "nl" } });
    expect(await call("publish_design", { from_preview: back.preview_id })).toMatchObject({ status: "ok" });
    const again = await visit(published.url!);
    for (const part of ["I make bowls.", "<title>Ann &amp; co</title>", '<html lang="nl">']) expect(again.html).toContain(part);
    await client.close();
  } finally {
    app.kill();
    rmSync(cwd, { recursive: true, force: true });
  }
}, 20_000);
