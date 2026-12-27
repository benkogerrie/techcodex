/**
 * Cloudflare Pages Function for POST/GET/OPTIONS /mcp.
 * Bundled at deploy time from src/lib/mcp + the TypeScript datasets.
 * No Node filesystem APIs — data is imported and inlined by esbuild.
 */
import { handleMcpRequest } from "../src/lib/mcp/handler";

export async function onRequest(context: { request: Request }): Promise<Response> {
  return handleMcpRequest(context.request);
}
