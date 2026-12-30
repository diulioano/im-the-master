/**
 * Login sem senha por link de uso único. A parte de sessão (cookies de acesso e
 * renovação, rotação, detecção de cópia) vem do No Bet No Life.
 */
import {
  ACCESS_TTL_MS,
  AUTH_COOKIE_ACCESS,
  AUTH_COOKIE_REFRESH,
  LINK_COOLDOWN_MS,
  LINK_MAX_PER_HOUR,
  LINK_MAX_PER_HOUR_IP,
  LINK_TTL_MS,
  REFRESH_TTL_MS,
  StartLoginSchema,
  VerifyLoginSchema,
  type SessionDTO,
  type StartLoginDTO,
  type UserDTO,
} from "../shared/auth";
import { randomId, randomToken, sha256Hex } from "./crypto";
import { loginEmail, type EmailSender } from "./email";
import { fail, isLocalHost, json, readJson } from "./http";

/** O mesmo token antigo dentro desta janela é corrida entre abas, não cópia. */
export const ROTATION_GRACE_MS = 30_000;
const HOUR_MS = 3_600_000;

type UserRow = { id: string; email: string; name: string | null };
type SessionRow = { id: string; user_id: string; refresh_hash: string; expires_at: number; revoked_at: number | null };
export type Auth = { sessionId: string; user: UserDTO };

const dto = (u: UserRow): UserDTO => ({ id: u.id, email: u.email, name: u.name });

export function parseCookies(header: string | null): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (header ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    const key = part.slice(0, at).trim();
    if (key && !out.has(key)) out.set(key, part.slice(at + 1).trim());
  }
  return out;
}

function cookie(request: Request, name: string, value: string, maxAgeSec: number, path: string): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${name}=${value}; Path=${path}; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${secure}`;
}
const sessionCookies = (r: Request, access: string, refresh: string): string[] => [
  cookie(r, AUTH_COOKIE_ACCESS, access, ACCESS_TTL_MS / 1000, "/api"),
  cookie(r, AUTH_COOKIE_REFRESH, refresh, REFRESH_TTL_MS / 1000, "/api/auth"),
];
const clearCookies = (r: Request): string[] => [cookie(r, AUTH_COOKIE_ACCESS, "", 0, "/api"), cookie(r, AUTH_COOKIE_REFRESH, "", 0, "/api/auth")];

export async function authFromRequest(request: Request, db: D1Database, now: number): Promise<Auth | null> {
  const token = parseCookies(request.headers.get("Cookie")).get(AUTH_COOKIE_ACCESS);
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT s.id AS session_id, u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.access_hash = ?1 AND s.revoked_at IS NULL AND s.access_expires_at > ?2 AND s.expires_at > ?2`,
    )
    .bind(await sha256Hex(token), now)
    .first<UserRow & { session_id: string }>();
  return row ? { sessionId: row.session_id, user: dto(row) } : null;
}

export async function handleAuth(request: Request, path: string, db: D1Database, now: number, email: EmailSender | undefined): Promise<Response> {
  const url = new URL(request.url);
  const route = `${request.method} ${path}`;

  if (route === "POST /api/auth/start") {
    const parsed = StartLoginSchema.safeParse(await readJson(request));
    if (!parsed.success) return fail(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "E-mail inválido.");
    const address = parsed.data.email;
    const ip = request.headers.get("CF-Connecting-IP");
    const ipHash = ip ? await sha256Hex(`ip:${ip}`) : "";

    const recent = await db
      .prepare("SELECT COUNT(*) AS n, MAX(created_at) AS last FROM login_links WHERE email = ?1 AND created_at > ?2")
      .bind(address, now - HOUR_MS)
      .first<{ n: number; last: number | null }>();
    if (recent?.last != null && now - recent.last < LINK_COOLDOWN_MS)
      return fail(429, "RATE_LIMITED", "Acabei de mandar um. Espere uns segundos para pedir outro.", { retryAt: recent.last + LINK_COOLDOWN_MS });
    const perIp = ipHash
      ? await db.prepare("SELECT COUNT(*) AS n FROM login_links WHERE ip_hash = ?1 AND created_at > ?2").bind(ipHash, now - HOUR_MS).first<{ n: number }>()
      : null;
    if ((recent?.n ?? 0) >= LINK_MAX_PER_HOUR || (perIp?.n ?? 0) >= LINK_MAX_PER_HOUR_IP)
      return fail(429, "RATE_LIMITED", "Muitos pedidos seguidos. Tente de novo daqui a uma hora.", { retryAt: now + HOUR_MS });

    const local = !email && isLocalHost(url.hostname);
    if (!email && !local) return fail(503, "EMAIL_UNAVAILABLE", "O envio de e-mail não está configurado.");

    const id = randomId("l_");
    const token = randomToken();
    const expiresAt = now + LINK_TTL_MS;
    await db.batch([
      db.prepare("UPDATE login_links SET consumed_at = ?1 WHERE email = ?2 AND consumed_at IS NULL").bind(now, address),
      db
        .prepare("INSERT INTO login_links (id, email, token_hash, next, ip_hash, expires_at, consumed_at, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL, ?7)")
        .bind(id, address, await sha256Hex(token), parsed.data.next ?? null, ipHash, expiresAt, now),
    ]);
    // Depois do # o token não vai para o servidor nem para logs de acesso.
    const link = `${request.headers.get("Origin") ?? url.origin}/entrar#${token}`;
    if (email) {
      try {
        await email({ to: address, ...loginEmail(`${url.origin}/entrar#${token}`, LINK_TTL_MS / 60_000) });
      } catch (err) {
        console.error("Falha ao enviar o link de login", err);
        await db.prepare("DELETE FROM login_links WHERE id = ?1").bind(id).run();
        return fail(502, "EMAIL_UNAVAILABLE", "Não consegui enviar o e-mail agora. Confira o endereço e tente de novo.");
      }
    }
    const out: StartLoginDTO = { email: address, expiresAt, resendAt: now + LINK_COOLDOWN_MS, ...(local ? { devLink: link } : {}) };
    return json(out, 201);
  }

  if (route === "POST /api/auth/verify") {
    const parsed = VerifyLoginSchema.safeParse(await readJson(request));
    if (!parsed.success) return fail(400, "LINK_INVALID", "Esse link está incompleto. Abra de novo pelo e-mail.");
    // Quem ganha o UPDATE entra; o segundo clique perde a corrida.
    const link = await db
      .prepare("UPDATE login_links SET consumed_at = ?1 WHERE token_hash = ?2 AND consumed_at IS NULL AND expires_at > ?1 RETURNING email, next")
      .bind(now, await sha256Hex(parsed.data.token))
      .first<{ email: string; next: string | null }>();
    if (!link) return fail(400, "LINK_EXPIRED", "Esse link já foi usado ou venceu. Peça outro.");

    await db.prepare("INSERT OR IGNORE INTO users (id, email, name, created_at, last_login_at) VALUES (?1, ?2, NULL, ?3, ?3)").bind(randomId("u_"), link.email, now).run();
    const user = await db.prepare("UPDATE users SET last_login_at = ?1 WHERE email = ?2 RETURNING id, email, name").bind(now, link.email).first<UserRow>();
    if (!user) return fail(500, "INTERNAL_ERROR", "Não consegui abrir sua conta.");

    const access = randomToken();
    const refresh = randomToken();
    await db
      .prepare(
        `INSERT INTO sessions (id, user_id, access_hash, access_expires_at, refresh_hash, rotated_at, expires_at, revoked_at, user_agent, created_at, last_used_at)
         VALUES (?1, ?2, ?3, ?4, ?5, NULL, ?6, NULL, ?7, ?8, ?8)`,
      )
      .bind(randomId("s_"), user.id, await sha256Hex(access), now + ACCESS_TTL_MS, await sha256Hex(refresh), now + REFRESH_TTL_MS, (request.headers.get("User-Agent") ?? "").slice(0, 160), now)
      .run();
    const out: SessionDTO = { user: dto(user), ...(link.next ? { next: link.next } : {}) };
    return json(out, 200, sessionCookies(request, access, refresh));
  }

  if (route === "POST /api/auth/refresh") {
    const gone = () => fail(401, "UNAUTHORIZED", "Sua sessão venceu. Entre de novo.", {}, clearCookies(request));
    const token = parseCookies(request.headers.get("Cookie")).get(AUTH_COOKIE_REFRESH);
    if (!token) return gone();
    const hash = await sha256Hex(token);
    let session = await db.prepare("SELECT * FROM sessions WHERE refresh_hash = ?1 AND revoked_at IS NULL AND expires_at > ?2").bind(hash, now).first<SessionRow>();
    if (!session) {
      const old = await db
        .prepare("SELECT s.*, h.rotated_at AS token_rotated_at FROM session_refresh_history h JOIN sessions s ON s.id = h.session_id WHERE h.refresh_hash = ?1")
        .bind(hash)
        .first<SessionRow & { token_rotated_at: number }>();
      if (!old || old.revoked_at !== null || old.expires_at <= now) return gone();
      if (now - old.token_rotated_at > ROTATION_GRACE_MS) {
        await db.prepare("UPDATE sessions SET revoked_at = ?1 WHERE id = ?2").bind(now, old.id).run();
        return gone();
      }
      session = old;
    }
    const access = randomToken();
    const refresh = randomToken();
    const res = await db
      .prepare(
        `UPDATE sessions SET access_hash = ?1, access_expires_at = ?2, refresh_hash = ?3, rotated_at = ?4, expires_at = ?5, last_used_at = ?4
         WHERE id = ?6 AND refresh_hash = ?7 AND revoked_at IS NULL`,
      )
      .bind(await sha256Hex(access), now + ACCESS_TTL_MS, await sha256Hex(refresh), now, now + REFRESH_TTL_MS, session.id, session.refresh_hash)
      .run();
    if (Number(res.meta.changes) !== 1) return gone();
    await db.prepare("INSERT OR IGNORE INTO session_refresh_history (refresh_hash, session_id, rotated_at) VALUES (?1, ?2, ?3)").bind(session.refresh_hash, session.id, now).run();
    const user = await db.prepare("SELECT id, email, name FROM users WHERE id = ?1").bind(session.user_id).first<UserRow>();
    if (!user) return gone();
    return json({ user: dto(user) } satisfies SessionDTO, 200, sessionCookies(request, access, refresh));
  }

  if (route === "GET /api/auth/session") {
    const auth = await authFromRequest(request, db, now);
    return auth ? json({ user: auth.user } satisfies SessionDTO) : fail(401, "UNAUTHORIZED", "Você não está logado.");
  }

  if (route === "POST /api/auth/logout") {
    const cookies = parseCookies(request.headers.get("Cookie"));
    const access = cookies.get(AUTH_COOKIE_ACCESS);
    const refresh = cookies.get(AUTH_COOKIE_REFRESH);
    await db
      .prepare("UPDATE sessions SET revoked_at = ?1 WHERE revoked_at IS NULL AND (access_hash = ?2 OR refresh_hash = ?3)")
      .bind(now, access ? await sha256Hex(access) : "-", refresh ? await sha256Hex(refresh) : "-")
      .run();
    return json({ ok: true }, 200, clearCookies(request));
  }

  return fail(404, "NOT_FOUND", "Endpoint não encontrado.");
}
