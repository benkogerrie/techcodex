import { CORS_HEADERS } from "./protocol";

export const JSON_NOT_FOUND = { error: "Not found", status: 404 } as const;

export function wantsJsonNotFound(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path.endsWith(".json") || path === "/.well-known" || path.startsWith("/.well-known/");
}

export function jsonNotFoundResponse(): Response {
  return new Response(JSON.stringify(JSON_NOT_FOUND) + "\n", {
    status: 404,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

export function bodyLooksLikeHtml(body: string): boolean {
  const trimmed = body.trimStart();
  return trimmed.startsWith("<") || /<!doctype html/i.test(trimmed);
}
