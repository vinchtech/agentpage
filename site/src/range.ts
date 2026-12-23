/**
 * Sends a part of a file when the browser asks for one. Static assets always come whole, and Safari doesn't play a film
 * without this. `whole` is the answer with the complete file, and `size` its length: online, that answer doesn't say it.
 */
export function ranged(request: Request, whole: Response, size: number): Response {
  if (whole.status !== 200) return whole;
  const headers = new Headers(whole.headers);
  headers.set("accept-ranges", "bytes");
  headers.set("content-length", String(size));
  const asked = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range")?.trim() ?? "");
  const same = request.headers.get("if-range");
  // No range, several ranges, or a range of an older version of the file: the whole file, as the rules of HTTP allow.
  if (request.method !== "GET" || !asked || (!asked[1] && !asked[2]) || (same && same !== whole.headers.get("etag"))) return new Response(whole.body?.pipeThrough(new FixedLengthStream(size)) ?? null, { status: 200, headers });
  // "bytes=-500" means the last 500.
  const start = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
  const end = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    void whole.body?.cancel();
    headers.delete("content-length");
    headers.set("content-range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(whole.body && part(whole.body, start, end), { status: 206, headers });
}

/** Bytes `start` to `end`, without keeping the file in memory. */
function part(body: ReadableStream<Uint8Array>, start: number, end: number): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  let at = 0;
  const { readable, writable } = new FixedLengthStream(end - start + 1);
  const writer = writable.getWriter();
  void (async () => {
    try {
      while (at <= end) {
        const { done, value } = await reader.read();
        if (done) break;
        const piece = value.subarray(Math.max(0, start - at), Math.max(0, end + 1 - at));
        at += value.byteLength;
        if (piece.byteLength) await writer.write(piece);
      }
      await writer.close();
    } catch (error) {
      // The visitor stopped watching.
      await writer.abort(error).catch(() => {});
    } finally {
      await reader.cancel().catch(() => {});
    }
  })();
  return readable;
}
