/**
 * After static/Function handling, rewrite 404s on .json and /.well-known/
 * so Cloudflare Pages never stamps application/json on the HTML 404 page.
 * Variant .md/.json responses get a Link canonical to the HTML page.
 */
import { canonicalLinkHeader } from "../src/lib/canonical.mjs";
import { jsonNotFoundResponse, wantsJsonNotFound } from "../src/lib/mcp/not-found";

export async function onRequest(context: {
  request: Request;
  next: () => Promise<Response>;
}): Promise<Response> {
  const response = await context.next();
  const path = new URL(context.request.url).pathname;
  if (response.status === 404) {
    if (!wantsJsonNotFound(path)) return response;
    return jsonNotFoundResponse();
  }
  if (response.status !== 200) return response;
  const link = canonicalLinkHeader(path);
  if (!link) return response;
  const headers = new Headers(response.headers);
  headers.set("Link", link);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
