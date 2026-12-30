import type { ApiErrorDTO } from "../shared/auth";

export function json(data: unknown, status = 200, cookies: string[] = []): Response {
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(JSON.stringify(data), { status, headers });
}

export function fail(status: number, code: string, error: string, extra: Partial<ApiErrorDTO> = {}, cookies: string[] = []): Response {
  return json({ error, code, ...extra }, status, cookies);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    const raw = await request.text();
    return raw.trim() ? (JSON.parse(raw) as unknown) : {};
  } catch {
    return null;
  }
}

export const isLocalHost = (hostname: string): boolean => hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";

function originMatches(request: Request, origin: string): boolean {
  try {
    const o = new URL(origin);
    const u = new URL(request.url);
    return o.host === u.host || (isLocalHost(o.hostname) && isLocalHost(u.hostname));
  } catch {
    return false;
  }
}

/** Cookie vai sozinho no pedido, então quem muda algo precisa vir da nossa página. */
export function isSameOrigin(request: Request): boolean {
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return false;
  const origin = request.headers.get("Origin");
  return !origin || originMatches(request, origin);
}

/**
 * WebSocket é um GET e não passa por CORS. Um site irmão em outro subdomínio
 * levaria o cookie junto, então aqui a origem precisa existir e bater.
 */
export function isExactOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && originMatches(request, origin);
}
