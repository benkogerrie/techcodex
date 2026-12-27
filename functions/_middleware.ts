/**
 * After static/Function handling, rewrite 404s on .json and /.well-known/
 * so Cloudflare Pages never stamps application/json on the HTML 404 page.
 */
import { jsonNotFoundResponse, wantsJsonNotFound } from "../src/lib/mcp/not-found";

export async function onRequest(context: {
  request: Request;
  next: () => Promise<Response>;
}): Promise<Response> {
  const response = await context.next();
  if (response.status !== 404) return response;
  const path = new URL(context.request.url).pathname;
  if (!wantsJsonNotFound(path)) return response;
  return jsonNotFoundResponse();
}
