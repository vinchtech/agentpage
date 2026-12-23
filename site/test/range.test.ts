import { expect, test } from "vitest";
import { ranged } from "../src/range.ts";

const file = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
/** The file in uneven pieces and without its length, as it comes online. */
const whole = () => {
  let at = 0;
  const body = new ReadableStream({
    pull(c) {
      if (at >= file.length) return c.close();
      c.enqueue(file.slice(at, (at += 333)));
    },
  });
  return new Response(body, { headers: { "content-type": "video/mp4", etag: '"a"' } });
};
const ask = (range?: string, more: Record<string, string> = {}) => ranged(new Request("https://madebyagent.page/films/forms.mp4", { headers: { ...(range ? { range } : {}), ...more } }), whole(), 1000);

test.each([
  ["bytes=0-1", 0, 1],
  ["bytes=0-", 0, 999],
  ["bytes=300-700", 300, 700],
  ["bytes=999-", 999, 999],
  ["bytes=-10", 990, 999],
  ["bytes=500-99999", 500, 999],
  ["bytes=-5000", 0, 999],
])("%s gives those bytes", async (range, start, end) => {
  const answer = ask(range);
  expect(answer.status).toBe(206);
  expect(answer.headers.get("content-range")).toBe(`bytes ${start}-${end}/1000`);
  expect(answer.headers.get("content-type")).toBe("video/mp4");
  expect(new Uint8Array(await answer.arrayBuffer())).toEqual(file.slice(start, end + 1));
});
test("the whole file without a range, with one it can't read, or for an older version", async () => {
  for (const answer of [ask(), ask("bytes=0-1,5-6"), ask("bytes=-"), ask("lines=1-2"), ask("bytes=0-1", { "if-range": '"b"' })]) {
    expect(answer.status).toBe(200);
    expect(answer.headers.get("accept-ranges")).toBe("bytes");
    expect((await answer.arrayBuffer()).byteLength).toBe(1000);
  }
  expect(ask("bytes=0-1", { "if-range": '"a"' }).status).toBe(206);
});
test("a range outside the file", () => {
  expect(ask("bytes=1000-").status).toBe(416);
  expect(ask("bytes=9-5").status).toBe(416);
  expect(ask("bytes=-0").status).toBe(416);
});
