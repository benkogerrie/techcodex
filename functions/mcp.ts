/**
 * Cloudflare Pages Function for POST/GET/OPTIONS /mcp.
 * Bundled at deploy time from src/lib/mcp + slim TypeScript datasets.
 * No Node filesystem APIs. Full article verbatim texts and the Module 11
 * NANDO snapshot are NOT inlined; get_article / get_section load static
 * JSON via env.ASSETS.fetch.
 *
 * Optional Analytics Engine binding `MCP_METRICS` records anonymous, non-PII
 * edge telemetry. Absent bindings (local, tests, CI, preview) are a no-op.
 */
import { handleMcpRequest } from "../src/lib/mcp/handler";

const CLIENT_NAME_MAX = 64;
const RPC_TOKEN_MAX = 64;
const HTTP_METHOD_MAX = 16;

/** Minimal structural type so we do not depend on @cloudflare/workers-types. */
export type AnalyticsEngineDataset = {
  writeDataPoint(event?: {
    blobs?: string[];
    doubles?: number[];
    indexes?: string[];
  }): void;
};

export type Env = {
  MCP_METRICS?: AnalyticsEngineDataset;
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
};

export type PagesContext = {
  request: Request;
  env?: Env;
};

function sanitizeBlob(value: unknown, max: number): string {
  if (typeof value !== "string" || !value) return "";
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned.slice(0, max);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Extract only non-PII JSON-RPC metadata. Never reads `arguments`, query
 * strings, request bodies, IPs, or auth headers.
 */
function peekRpcMeta(text: string): {
  rpcMethod: string;
  toolName: string;
  clientInfoName: string;
} {
  const empty = { rpcMethod: "", toolName: "", clientInfoName: "" };
  try {
    const parsed: unknown = JSON.parse(text);
    const msg = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!isPlainObject(msg)) return empty;
    const rpcMethod = sanitizeBlob(msg.method, RPC_TOKEN_MAX);
    let toolName = "";
    let clientInfoName = "";
    if (isPlainObject(msg.params)) {
      if (rpcMethod === "tools/call") {
        toolName = sanitizeBlob(msg.params.name, RPC_TOKEN_MAX);
      }
      if (rpcMethod === "initialize" && isPlainObject(msg.params.clientInfo)) {
        clientInfoName = sanitizeBlob(msg.params.clientInfo.name, CLIENT_NAME_MAX);
      }
    }
    return { rpcMethod, toolName, clientInfoName };
  } catch {
    return empty;
  }
}

function clientNameFor(
  rpcMethod: string,
  clientInfoName: string,
  request: Request,
): string {
  if (rpcMethod === "initialize" && clientInfoName) return clientInfoName;
  return sanitizeBlob(request.headers.get("user-agent") ?? "", CLIENT_NAME_MAX);
}

async function classifyOutcome(httpMethod: string, response: Response): Promise<string> {
  if ((httpMethod === "GET" || httpMethod === "HEAD") && response.status < 400) {
    return "discovery";
  }
  if (response.status >= 400) return "http_error";
  if (response.status === 202 || response.status === 204) return "ok";
  try {
    const text = await response.clone().text();
    if (!text) return "ok";
    const parsed: unknown = JSON.parse(text);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of items) {
      if (isPlainObject(item) && item.error) return "rpc_error";
    }
  } catch {
    /* non-JSON body is still a successful HTTP response */
  }
  return "ok";
}

function finiteNonNeg(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function writeMetric(
  env: Env | undefined,
  event: { blobs: string[]; doubles: number[]; indexes: string[] },
): void {
  try {
    env?.MCP_METRICS?.writeDataPoint(event);
  } catch {
    /* writeDataPoint must never fail the request */
  }
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const startMs = Date.now();
  const request = context.request;
  const httpMethod = sanitizeBlob(request.method.toUpperCase(), HTTP_METHOD_MAX) || "GET";

  let rpcMethod = "";
  let toolName = "";
  let clientInfoName = "";

  if (httpMethod === "POST") {
    try {
      const text = await request.clone().text();
      const peeked = peekRpcMeta(text);
      rpcMethod = peeked.rpcMethod;
      toolName = peeked.toolName;
      clientInfoName = peeked.clientInfoName;
    } catch {
      /* peek failures leave empty rpc metadata */
    }
  }

  const clientName = clientNameFor(rpcMethod, clientInfoName, request);
  const response = await handleMcpRequest(request, context.env);
  const outcome = await classifyOutcome(httpMethod, response);
  const latencyMs = finiteNonNeg(Date.now() - startMs);

  writeMetric(context.env, {
    blobs: [httpMethod, rpcMethod, toolName || "", clientName || "", outcome],
    doubles: [latencyMs, response.status],
    indexes: [toolName || rpcMethod || httpMethod],
  });

  return response;
}
