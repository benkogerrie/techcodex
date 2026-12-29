import { mcpDiscovery } from "./discovery";
import { withFreshness } from "./freshness";
import {
  CORS_HEADERS,
  DEFAULT_PROTOCOL_VERSION,
  emptyResponse,
  JSONRPC_INVALID_PARAMS,
  JSONRPC_INVALID_REQUEST,
  JSONRPC_METHOD_NOT_FOUND,
  JSONRPC_PARSE_ERROR,
  jsonResponse,
  negotiateProtocol,
  rpcError,
  rpcResult,
  SERVER_INFO,
  type JsonRpcId,
  type JsonRpcRequest,
  type JsonRpcResponse,
} from "./protocol";
import { findTool, listToolDescriptors, TOOL_NAMES, type ToolContext } from "./tools";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseMessage(value: unknown): JsonRpcRequest | JsonRpcResponse {
  if (!isObject(value) || value.jsonrpc !== "2.0") {
    return rpcError(null, JSONRPC_INVALID_REQUEST, "Invalid Request");
  }
  if (typeof value.method !== "string" || !value.method) {
    const id = "id" in value ? (value.id as JsonRpcId) : null;
    return rpcError(id ?? null, JSONRPC_INVALID_REQUEST, "Invalid Request: missing method");
  }
  const msg: JsonRpcRequest = {
    jsonrpc: "2.0",
    method: value.method,
    params: value.params,
  };
  if ("id" in value) msg.id = value.id as JsonRpcId;
  return msg;
}

function asRequest(msg: JsonRpcRequest | JsonRpcResponse): msg is JsonRpcRequest {
  return "method" in msg && typeof (msg as JsonRpcRequest).method === "string" && !("error" in msg) && !("result" in msg);
}

function paramsObject(params: unknown): Record<string, unknown> {
  if (params === undefined || params === null) return {};
  if (!isObject(params)) return { _invalid: true, _value: params };
  return params;
}

function initializeResult(params: Record<string, unknown>) {
  const protocolVersion = negotiateProtocol(params.protocolVersion);
  return {
    protocolVersion,
    capabilities: {
      tools: { listChanged: false },
    },
    serverInfo: SERVER_INFO,
    instructions:
      "Read-only European technical and regulatory reference. Tools return only published TechCodex datasets. Whether the Official Journal cites an edition of a harmonised standard on a date (machinery, personal protective equipment, ATEX, pressure equipment): verify_claim with rule harmonised-standard. Whether a safety system is compulsory on new cars, vans, trucks, buses or trailers on a date: verify_claim with rule vehicle-safety. Which testing standards and transition dates apply to marine equipment (lifejackets, radar, fire doors): rule marine-equipment. Who is accredited for a method: search_eu_accreditations. The authentic, legally binding text is the Official Journal on EUR-Lex. Answers carry a freshness field computed at request time. If its status is not current, open the official source before relying on the answer. Whether an EU country is on the official lists of digital identity wallets (EUDI) or Cyber Resilience Act bodies: get_country_progress. get_data_freshness lists every source. Do not treat this server as legal advice.",
  };
}

function toolCallResult(data: unknown, isError = false) {
  const text = JSON.stringify(data, null, 2);
  return {
    content: [{ type: "text", text }],
    structuredContent: data,
    isError,
  };
}

async function handleRequest(
  msg: JsonRpcRequest,
  ctx: ToolContext,
): Promise<JsonRpcResponse | null> {
  const id = msg.id ?? null;
  const isNote = !Object.prototype.hasOwnProperty.call(msg, "id");
  const rawParams = paramsObject(msg.params);

  if (rawParams._invalid) {
    if (isNote) return null;
    return rpcError(id, JSONRPC_INVALID_PARAMS, "params must be an object");
  }

  switch (msg.method) {
    case "initialize": {
      if (isNote) return null;
      return rpcResult(id, initializeResult(rawParams));
    }
    case "notifications/initialized":
    case "notifications/cancelled":
      return null;
    case "ping": {
      if (isNote) return null;
      return rpcResult(id, {});
    }
    case "tools/list": {
      if (isNote) return null;
      return rpcResult(id, { tools: listToolDescriptors() });
    }
    case "tools/call": {
      if (isNote) return null;
      const name = typeof rawParams.name === "string" ? rawParams.name : "";
      if (!name) {
        return rpcError(id, JSONRPC_INVALID_PARAMS, "Missing required parameter: name", {
          expected: TOOL_NAMES,
        });
      }
      const tool = findTool(name);
      if (!tool) {
        return rpcError(id, JSONRPC_METHOD_NOT_FOUND, `Unknown tool: ${name}`, {
          tool: name,
          expected: TOOL_NAMES,
        });
      }
      const args = isObject(rawParams.arguments) ? rawParams.arguments : {};
      if (rawParams.arguments !== undefined && !isObject(rawParams.arguments)) {
        return rpcError(id, JSONRPC_INVALID_PARAMS, "arguments must be an object");
      }
      const outcome = await tool.handler(args, ctx);
      if (!outcome.ok) {
        if (outcome.error.code === "invalid_params") {
          return rpcError(id, JSONRPC_INVALID_PARAMS, outcome.error.message, outcome.error.data);
        }
        return rpcResult(id, toolCallResult({ error: outcome.error.message, ...((outcome.error.data as object) ?? {}) }, true));
      }
      return rpcResult(id, toolCallResult(await withFreshness(name, args, outcome.data, ctx)));
    }
    default: {
      if (isNote) return null;
      return rpcError(id, JSONRPC_METHOD_NOT_FOUND, `Unknown method: ${msg.method}`);
    }
  }
}

function discoveryBody() {
  return mcpDiscovery();
}

function protocolHeader(request: Request): Record<string, string> {
  const requested = request.headers.get("MCP-Protocol-Version");
  return {
    "MCP-Protocol-Version": negotiateProtocol(requested ?? DEFAULT_PROTOCOL_VERSION),
  };
}

async function handlePost(request: Request, ctx: ToolContext): Promise<Response> {
  const extra = protocolHeader(request);
  const text = await request.text();
  if (!text.trim()) {
    return jsonResponse(
      rpcError(null, JSONRPC_INVALID_REQUEST, "Empty request body"),
      400,
      extra,
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return jsonResponse(
      rpcError(null, JSONRPC_PARSE_ERROR, "Parse error"),
      400,
      extra,
    );
  }

  const batch = Array.isArray(parsed);
  const messages = batch ? parsed : [parsed];
  if (messages.length === 0) {
    return jsonResponse(
      rpcError(null, JSONRPC_INVALID_REQUEST, "Invalid Request"),
      400,
      extra,
    );
  }

  const responses: JsonRpcResponse[] = [];
  for (const item of messages) {
    const msg = parseMessage(item);
    if (!asRequest(msg)) {
      responses.push(msg);
      continue;
    }
    const result = await handleRequest(msg, ctx);
    if (result) responses.push(result);
  }

  if (responses.length === 0) {
    return emptyResponse(202);
  }
  return jsonResponse(batch ? responses : responses[0], 200, extra);
}

export async function handleMcpRequest(
  request: Request,
  env?: ToolContext["env"],
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return emptyResponse(204);
  }
  if (method === "GET" || method === "HEAD") {
    const accept = request.headers.get("accept") ?? "";
    if (accept.includes("text/event-stream")) {
      return new Response(null, {
        status: 405,
        headers: {
          Allow: "POST, OPTIONS, GET",
          ...CORS_HEADERS,
        },
      });
    }
    const body = discoveryBody();
    if (method === "HEAD") {
      return new Response(null, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Allow: "POST, OPTIONS, GET",
          ...CORS_HEADERS,
        },
      });
    }
    return jsonResponse(body, 200, { Allow: "POST, OPTIONS, GET" });
  }
  if (method === "POST") {
    return handlePost(request, { request, env });
  }
  return new Response(JSON.stringify({ error: "Method Not Allowed" }) + "\n", {
    status: 405,
    headers: {
      Allow: "POST, OPTIONS, GET",
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}
