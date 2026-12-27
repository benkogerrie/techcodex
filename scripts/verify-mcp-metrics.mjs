/**
 * Unit tests for optional MCP_METRICS Analytics Engine telemetry on /mcp.
 * Wired from scripts/verify-mcp.mjs so CI runs them automatically.
 */
const SENTINEL_QUERY = "PII_SENTINEL_QUERY_DO_NOT_LOG_xyz";
const SENTINEL_AUTH = "Bearer secret-token-do-not-log";
const SENTINEL_IP = "203.0.113.50";
const SENTINEL_COOKIE = "session=super-secret-cookie";
const FORBIDDEN = [SENTINEL_QUERY, SENTINEL_AUTH, SENTINEL_IP, SENTINEL_COOKIE];

function createSink() {
  const points = [];
  return {
    points,
    writeDataPoint(event) {
      points.push(event);
    },
  };
}

function rpc(method, params, id = 1) {
  const body = { jsonrpc: "2.0", method };
  if (id !== undefined) body.id = id;
  if (params !== undefined) body.params = params;
  return body;
}

function pointDump(point) {
  return JSON.stringify(point);
}

function assertPointShape(point, expect, label) {
  expect(Boolean(point), `${label} wrote a data point`, point);
  if (!point) return;
  expect(Array.isArray(point.blobs) && point.blobs.length === 5, `${label} blobs length 5`, point.blobs);
  expect(Array.isArray(point.doubles) && point.doubles.length === 2, `${label} doubles length 2`, point.doubles);
  expect(Array.isArray(point.indexes) && point.indexes.length === 1, `${label} indexes length 1`, point.indexes);
  const [latencyMs, statusCode] = point.doubles ?? [];
  expect(
    typeof latencyMs === "number" && Number.isFinite(latencyMs) && latencyMs >= 0,
    `${label} latencyMs non-negative finite`,
    latencyMs,
  );
  expect(typeof statusCode === "number" && Number.isFinite(statusCode), `${label} statusCode finite`, statusCode);
}

function assertNoPii(point, expect, label) {
  const dump = pointDump(point);
  for (const secret of FORBIDDEN) {
    expect(!dump.includes(secret), `${label} must not contain ${secret}`, dump);
  }
  expect(!/"authorization"/i.test(dump), `${label} must not record auth headers`, dump);
  expect(!/x-forwarded-for/i.test(dump), `${label} must not record X-Forwarded-For`, dump);
}

async function callOnRequest(onRequest, request, env) {
  const context = env === undefined ? { request } : { request, env };
  const response = await onRequest(context);
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { _raw: text };
  }
  return { status: response.status, json, text, response };
}

function postRequest(payload, extraHeaders = {}) {
  return new Request("https://techcodex.org/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: SENTINEL_AUTH,
      "X-Forwarded-For": SENTINEL_IP,
      Cookie: SENTINEL_COOKIE,
      ...extraHeaders,
    },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}

export async function runMetricsSuite(onRequest, expect) {
  console.log("\n== MCP_METRICS telemetry ==");

  // (b) Binding absent / undefined: /mcp works with zero errors.
  const noEnvGet = await callOnRequest(
    onRequest,
    new Request("https://techcodex.org/mcp", { method: "GET" }),
  );
  expect(noEnvGet.status === 200, "no env GET /mcp 200", noEnvGet.status);
  expect(noEnvGet.json?.transport === "streamable-http", "no env GET discovery body");

  const noEnvPost = await callOnRequest(
    onRequest,
    postRequest(rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "metrics-absent", version: "0" },
    })),
  );
  expect(noEnvPost.status === 200, "no env POST initialize 200", noEnvPost.status);
  expect(noEnvPost.json?.result?.serverInfo?.name === "techcodex", "no env initialize serverInfo");

  const emptyEnvGet = await callOnRequest(
    onRequest,
    new Request("https://techcodex.org/mcp", { method: "GET" }),
    {},
  );
  expect(emptyEnvGet.status === 200, "empty env GET /mcp 200", emptyEnvGet.status);

  // (a) Binding present: exact blobs / doubles / indexes.
  {
    const sink = createSink();
    const client = "metrics-init-client";
    const res = await callOnRequest(
      onRequest,
      postRequest(
        rpc("initialize", {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: client, version: "1.0.0" },
        }),
        { "User-Agent": "Should-Not-Win/9.9" },
      ),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics initialize HTTP 200", res.status);
    expect(sink.points.length === 1, "metrics initialize wrote once", sink.points.length);
    const point = sink.points[0];
    assertPointShape(point, expect, "initialize");
    expect(point.blobs[0] === "POST", "initialize httpMethod POST", point.blobs);
    expect(point.blobs[1] === "initialize", "initialize rpcMethod", point.blobs);
    expect(point.blobs[2] === "", "initialize toolName empty", point.blobs);
    expect(point.blobs[3] === client, "initialize clientName from clientInfo.name", point.blobs);
    expect(point.blobs[4] === "ok", "initialize outcome ok", point.blobs);
    expect(point.doubles[1] === 200, "initialize statusCode 200", point.doubles);
    expect(point.indexes[0] === "initialize", "initialize index rpcMethod", point.indexes);
    assertNoPii(point, expect, "initialize");
  }

  {
    const sink = createSink();
    const ua = "CodexAgent/0.1";
    const res = await callOnRequest(
      onRequest,
      postRequest(
        rpc("tools/call", {
          name: "search_codex",
          arguments: { query: SENTINEL_QUERY, limit: 3 },
        }),
        { "User-Agent": ua },
      ),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics search_codex HTTP 200", res.status);
    expect(!res.json?.error, "metrics search_codex not rpc_error", res.json?.error);
    expect(sink.points.length === 1, "metrics search_codex wrote once", sink.points.length);
    const point = sink.points[0];
    assertPointShape(point, expect, "search_codex");
    expect(point.blobs[0] === "POST", "search_codex httpMethod POST", point.blobs);
    expect(point.blobs[1] === "tools/call", "search_codex rpcMethod", point.blobs);
    expect(point.blobs[2] === "search_codex", "search_codex toolName", point.blobs);
    expect(point.blobs[3] === ua, "search_codex clientName from User-Agent", point.blobs);
    expect(point.blobs[4] === "ok", "search_codex outcome ok", point.blobs);
    expect(point.doubles[1] === 200, "search_codex statusCode 200", point.doubles);
    expect(point.indexes[0] === "search_codex", "search_codex index toolName", point.indexes);
    assertNoPii(point, expect, "search_codex");
  }

  {
    const sink = createSink();
    const res = await callOnRequest(
      onRequest,
      postRequest(rpc("nope/method")),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics rpc_error HTTP 200", res.status);
    expect(res.json?.error?.code === -32601, "metrics rpc_error JSON-RPC -32601", res.json?.error);
    const point = sink.points[0];
    assertPointShape(point, expect, "rpc_error");
    expect(point.blobs[0] === "POST", "rpc_error httpMethod POST", point.blobs);
    expect(point.blobs[1] === "nope/method", "rpc_error rpcMethod", point.blobs);
    expect(point.blobs[2] === "", "rpc_error toolName empty", point.blobs);
    expect(point.blobs[4] === "rpc_error", "rpc_error outcome", point.blobs);
    expect(point.doubles[1] === 200, "rpc_error statusCode 200", point.doubles);
    expect(point.indexes[0] === "nope/method", "rpc_error index rpcMethod", point.indexes);
    assertNoPii(point, expect, "rpc_error");
  }

  {
    const sink = createSink();
    const res = await callOnRequest(
      onRequest,
      postRequest(
        rpc("tools/call", { name: "search_codex", arguments: { query: SENTINEL_QUERY } }),
      ),
      { MCP_METRICS: sink },
    );
    // missing query is a different case; this one has a query. Use missing query:
    expect(res.status === 200, "metrics search with sentinel still 200", res.status);
    assertNoPii(sink.points[0], expect, "search with sentinel");
  }

  {
    const sink = createSink();
    const res = await callOnRequest(
      onRequest,
      postRequest(rpc("tools/call", { name: "search_codex", arguments: {} })),
      { MCP_METRICS: sink },
    );
    expect(res.json?.error?.code === -32602, "metrics missing query JSON-RPC -32602", res.json?.error);
    const point = sink.points[0];
    assertPointShape(point, expect, "tools/call rpc_error");
    expect(point.blobs[1] === "tools/call", "tools/call rpc_error rpcMethod", point.blobs);
    expect(point.blobs[2] === "search_codex", "tools/call rpc_error toolName", point.blobs);
    expect(point.blobs[4] === "rpc_error", "tools/call missing query outcome rpc_error", point.blobs);
    expect(point.indexes[0] === "search_codex", "tools/call rpc_error index toolName", point.indexes);
    assertNoPii(point, expect, "tools/call rpc_error");
  }

  {
    const sink = createSink();
    const res = await callOnRequest(
      onRequest,
      postRequest("{not-json"),
      { MCP_METRICS: sink },
    );
    expect(res.status === 400, "metrics http_error malformed JSON 400", res.status);
    const point = sink.points[0];
    assertPointShape(point, expect, "http_error parse");
    expect(point.blobs[0] === "POST", "http_error parse httpMethod POST", point.blobs);
    expect(point.blobs[1] === "", "http_error parse rpcMethod empty", point.blobs);
    expect(point.blobs[2] === "", "http_error parse toolName empty", point.blobs);
    expect(point.blobs[4] === "http_error", "http_error parse outcome", point.blobs);
    expect(point.doubles[1] === 400, "http_error parse statusCode 400", point.doubles);
    expect(point.indexes[0] === "POST", "http_error parse index httpMethod", point.indexes);
    assertNoPii(point, expect, "http_error parse");
  }

  {
    const sink = createSink();
    const res = await callOnRequest(
      onRequest,
      new Request("https://techcodex.org/mcp", {
        method: "PUT",
        headers: {
          Authorization: SENTINEL_AUTH,
          "X-Forwarded-For": SENTINEL_IP,
        },
      }),
      { MCP_METRICS: sink },
    );
    expect(res.status === 405, "metrics http_error PUT 405", res.status);
    const point = sink.points[0];
    assertPointShape(point, expect, "http_error PUT");
    expect(point.blobs[0] === "PUT", "http_error PUT httpMethod", point.blobs);
    expect(point.blobs[1] === "", "http_error PUT rpcMethod empty", point.blobs);
    expect(point.blobs[4] === "http_error", "http_error PUT outcome", point.blobs);
    expect(point.doubles[1] === 405, "http_error PUT statusCode 405", point.doubles);
    expect(point.indexes[0] === "PUT", "http_error PUT index httpMethod", point.indexes);
    assertNoPii(point, expect, "http_error PUT");
  }

  {
    const sink = createSink();
    const ua = "DiscoveryClient/2.0";
    const res = await callOnRequest(
      onRequest,
      new Request("https://techcodex.org/mcp", {
        method: "GET",
        headers: { "User-Agent": ua },
      }),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics GET discovery 200", res.status);
    expect(res.json?.transport === "streamable-http", "metrics GET discovery body");
    expect(sink.points.length === 1, "metrics GET wrote once", sink.points.length);
    const point = sink.points[0];
    assertPointShape(point, expect, "discovery");
    expect(point.blobs[0] === "GET", "discovery httpMethod GET", point.blobs);
    expect(point.blobs[1] === "", "discovery rpcMethod empty", point.blobs);
    expect(point.blobs[2] === "", "discovery toolName empty", point.blobs);
    expect(point.blobs[3] === ua, "discovery clientName from User-Agent", point.blobs);
    expect(point.blobs[4] === "discovery", "discovery outcome", point.blobs);
    expect(point.doubles[1] === 200, "discovery statusCode 200", point.doubles);
    expect(point.indexes[0] === "GET", "discovery index httpMethod", point.indexes);
    assertNoPii(point, expect, "discovery");
  }

  {
    const sink = createSink();
    const longName = `A${"b".repeat(80)}`;
    const res = await callOnRequest(
      onRequest,
      postRequest(rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: longName, version: "1" },
      })),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics truncated clientName HTTP 200", res.status);
    const point = sink.points[0];
    const clientName = point?.blobs?.[3] ?? "";
    expect(clientName.length === 64, "clientName truncated to 64", clientName.length);
    expect(clientName === longName.slice(0, 64), "clientName is first 64 chars", clientName);
    expect(clientName.length <= 64, "clientName <= 64");
  }

  {
    const sink = createSink();
    const messy = "Foo\u0000Bar\nBaz   Qux";
    const res = await callOnRequest(
      onRequest,
      postRequest(rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: messy, version: "1" },
      })),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics sanitized clientName HTTP 200", res.status);
    expect(sink.points[0]?.blobs?.[3] === "Foo Bar Baz Qux", "clientName strips controls and collapses whitespace", sink.points[0]?.blobs?.[3]);
  }

  {
    let threw = false;
    const res = await callOnRequest(
      onRequest,
      postRequest(rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "throwing-sink", version: "1" },
      })),
      {
        MCP_METRICS: {
          writeDataPoint() {
            threw = true;
            throw new Error("analytics engine unavailable");
          },
        },
      },
    );
    expect(threw, "throwing writeDataPoint was invoked");
    expect(res.status === 200, "throwing writeDataPoint does not break HTTP 200", res.status);
    expect(res.json?.result?.serverInfo?.name === "techcodex", "throwing writeDataPoint still returns initialize result");
  }

  {
    const sink = createSink();
    const ua = "A".repeat(80);
    const res = await callOnRequest(
      onRequest,
      new Request("https://techcodex.org/mcp", {
        method: "GET",
        headers: { "User-Agent": ua },
      }),
      { MCP_METRICS: sink },
    );
    expect(res.status === 200, "metrics GET long UA 200", res.status);
    const clientName = sink.points[0]?.blobs?.[3] ?? "";
    expect(clientName.length <= 64, "User-Agent clientName truncated to <= 64", clientName.length);
    expect(clientName === "A".repeat(64), "User-Agent clientName first 64 chars", clientName);
  }
}
