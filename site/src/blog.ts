// The blog is made and served by cmsfor.app, in this site's look, which is kept there too. This only passes the request on.
const BLOG = "https://cmsfor.app/h/site_3f3a9062c969c997161b";

/** cmsfor gets the request without the visitor's cookies for this site. */
export async function toBlog(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.delete("cookie");
  headers.delete("authorization");
  // A post that moved answers with a redirect, which is for the reader.
  return fetch(`${BLOG}${url.pathname.slice("/blog".length)}${url.search}`, {
    method: request.method,
    headers,
    redirect: "manual",
  });
}
