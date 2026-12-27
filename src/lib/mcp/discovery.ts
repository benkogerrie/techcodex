import { SITE } from "../../data/site";
import {
  DEFAULT_PROTOCOL_VERSION,
  MCP_URL,
  PROTOCOL_VERSIONS,
  SERVER_INFO,
} from "./protocol";
import { TOOL_NAMES } from "./tools";

export const MCP_WELL_KNOWN_PATH = "/.well-known/mcp.json";
export const MCP_WELL_KNOWN_URL = `${SITE.url}${MCP_WELL_KNOWN_PATH}`;

/** Shared descriptor for GET /mcp and GET /.well-known/mcp.json. */
export function mcpDiscovery() {
  return {
    name: SERVER_INFO.name,
    title: `${SITE.name} MCP`,
    version: SERVER_INFO.version,
    description:
      "Public read-only MCP server for TechCodex. Streamable HTTP / JSON-RPC 2.0. No authentication.",
    url: MCP_URL,
    endpoint: MCP_URL,
    transport: "streamable-http",
    protocol: "JSON-RPC 2.0",
    protocolVersion: DEFAULT_PROTOCOL_VERSION,
    protocolVersions: PROTOCOL_VERSIONS,
    auth: false,
    tools: TOOL_NAMES,
    methods: ["initialize", "notifications/initialized", "ping", "tools/list", "tools/call"],
    wellKnown: MCP_WELL_KNOWN_URL,
    disclaimer: SITE.disclaimer,
  };
}
