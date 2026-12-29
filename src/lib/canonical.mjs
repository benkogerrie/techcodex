/** HTML canonical URL for a .md / .json variant. Machine endpoints stay themselves. */
export const SITE_ORIGIN = "https://techcodex.org";

const SKIP = new Set([
  "/catalog.json",
  "/openapi.json",
  "/verification.json",
  "/freshness.json",
  "/.well-known/mcp.json",
  "/llms.txt",
  "/llms-full.txt",
]);

export function variantHtmlUrl(pathname) {
  const path = decodeURIComponent(String(pathname).split("?")[0]).replace(/\/+$/, "") || "/";
  if (SKIP.has(path)) return null;
  if (
    path.startsWith("/.well-known/") ||
    path.startsWith("/verification-data/") ||
    path.startsWith("/eu-data/")
  ) {
    return null;
  }
  if (!path.endsWith(".md") && !path.endsWith(".json")) return null;
  const html = path.replace(/\.(md|json)$/, "") || "/";
  if (html === "/catalog" || html === "/openapi") return null;
  return SITE_ORIGIN + html;
}

export function canonicalLinkHeader(pathname) {
  const url = variantHtmlUrl(pathname);
  return url ? `<${url}>; rel="canonical"` : null;
}
