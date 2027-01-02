import { z } from "zod";
import { ADVENTURE_IDS, adventureInfo } from "../shared/adventure";
import { EmailSchema, NameSchema, type InviteDTO, type TableDTO } from "../shared/auth";
import { authFromRequest, handleAuth, type Auth } from "./auth";
import { randomId, randomInviteCode } from "./crypto";
import { inviteEmail, type EmailSender } from "./email";
import type { Env } from "./env";
import { fail, isExactOrigin, isSameOrigin, json, readJson } from "./http";

const INVITE_TTL_MS = 30 * 86_400_000;
const MAX_TABLES = 30;
const MAX_PLAYERS = 12;

const CreateTableSchema = z.object({
  name: z.string().trim().min(1, "A mesa precisa de um nome.").max(60, "Nome longo demais."),
  campaign: z.string().trim().max(120).default(""),
  sample: z.boolean().default(false),
  /** Uma aventura inteira no lugar dos mapas avulsos. */
  adventure: z.enum(ADVENTURE_IDS).optional(),
});

type InviteRow = { code: string; table_id: string; name: string; campaign: string; master: string | null };

export async function handleApi(request: Request, env: Env, now: number, email: EmailSender | undefined): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const db = env.DB;
  if (request.method !== "GET" && !isSameOrigin(request)) return fail(403, "FORBIDDEN", "Origem não permitida.");
  if (path.startsWith("/api/auth/")) return handleAuth(request, path, db, now, email);

  const room = (tableId: string) => env.TABLE.get(env.TABLE.idFromName(tableId));
  const auth = await authFromRequest(request, db, now);
  const parts = path.split("/").slice(2);
  const route = `${request.method} ${parts[0]}`;

  // A prévia do convite é pública e só diz o nome da mesa e do mestre.
  if (route === "GET invites" && parts.length === 2) {
    const invite = await findInvite(db, parts[1]!, now);
    if (!invite) return fail(404, "INVITE_GONE", "Esse convite não vale mais. Peça outro ao mestre.");
    const mine = auth ? await db.prepare("SELECT 1 AS ok FROM table_members WHERE table_id = ?1 AND user_id = ?2").bind(invite.table_id, auth.user.id).first() : null;
    const out: InviteDTO = { code: invite.code, table: { name: invite.name, campaign: invite.campaign }, master: invite.master ?? "Mestre", ...(mine ? { tableId: invite.table_id } : {}) };
    return json(out);
  }

  if (!auth) return fail(401, "UNAUTHORIZED", "Entre para continuar.");
  if (route === "PUT me" && parts.length === 1) {
    const parsed = z.object({ name: NameSchema }).safeParse(await readJson(request));
    if (!parsed.success) return fail(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Nome inválido.");
    await db.prepare("UPDATE users SET name = ?1 WHERE id = ?2").bind(parsed.data.name, auth.user.id).run();
    return json({ user: { ...auth.user, name: parsed.data.name } });
  }
  const myName = auth.user.name;
  if (!myName) return fail(409, "NAME_REQUIRED", "Diga como a mesa deve chamar você.");

  if (route === "POST invites" && parts.length === 3 && parts[2] === "accept") {
    const invite = await findInvite(db, parts[1]!, now);
    if (!invite) return fail(404, "INVITE_GONE", "Esse convite não vale mais. Peça outro ao mestre.");
    const count = await db.prepare("SELECT COUNT(*) AS n FROM table_members WHERE table_id = ?1 AND user_id <> ?2").bind(invite.table_id, auth.user.id).first<{ n: number }>();
    if ((count?.n ?? 0) > MAX_PLAYERS) return fail(409, "TABLE_FULL", "Essa mesa já está cheia.");
    if (!(await room(invite.table_id).join(auth.user.id, myName))) return fail(404, "INVITE_GONE", "Essa mesa não existe mais.");
    await db.prepare("INSERT OR IGNORE INTO table_members (table_id, user_id, role, joined_at) VALUES (?1, ?2, 'jogador', ?3)").bind(invite.table_id, auth.user.id, now).run();
    return json({ tableId: invite.table_id });
  }

  if (parts[0] !== "tables") return fail(404, "NOT_FOUND", "Endpoint não encontrado.");
  if (parts.length === 1) return request.method === "POST" ? createTable(request, env, auth, myName, now) : listTables(db, auth);

  // Daqui para baixo é uma mesa específica. Mesa alheia e mesa inexistente respondem igual.
  const tableId = parts[1]!;
  const listed = await db.prepare("SELECT 1 AS ok FROM table_members WHERE table_id = ?1 AND user_id = ?2").bind(tableId, auth.user.id).first();
  const role = listed ? await room(tableId).roleOf(auth.user.id) : null;
  if (!role) return fail(404, "TABLE_NOT_FOUND", "Mesa não encontrada.");

  if (route === "GET tables" && parts[2] === "ws") {
    if (request.headers.get("Upgrade") !== "websocket") return fail(426, "UPGRADE_REQUIRED", "Use WebSocket.");
    if (!isExactOrigin(request)) return fail(403, "FORBIDDEN", "Origem não permitida.");
    const headers = new Headers({ Upgrade: "websocket", "X-User-Id": auth.user.id, "X-Session-Id": auth.sessionId, "X-User-Name": encodeURIComponent(myName) });
    return room(tableId).fetch(new Request(request.url, { headers }));
  }

  if (route === "DELETE tables" && parts[2] === "members" && parts[3]) {
    const target = parts[3];
    if (role !== "mestre" && target !== auth.user.id) return fail(403, "FORBIDDEN", "Só o mestre pode tirar alguém da mesa.");
    if (!(await room(tableId).leave(target))) return fail(400, "BAD_REQUEST", "Não dá para tirar essa pessoa.");
    await db.prepare("DELETE FROM table_members WHERE table_id = ?1 AND user_id = ?2 AND role = 'jogador'").bind(tableId, target).run();
    return json({ ok: true });
  }

  if (role !== "mestre") return fail(403, "FORBIDDEN", "Só o mestre pode fazer isso.");

  if (route === "POST tables" && parts[2] === "invites") {
    const parsed = z.object({ email: EmailSchema.optional(), renew: z.boolean().optional() }).safeParse(await readJson(request));
    if (!parsed.success) return fail(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Convite inválido.");
    if (parsed.data.renew) await db.prepare("UPDATE invites SET revoked_at = ?1 WHERE table_id = ?2 AND revoked_at IS NULL").bind(now, tableId).run();
    let code = (await db.prepare("SELECT code FROM invites WHERE table_id = ?1 AND revoked_at IS NULL AND expires_at > ?2 ORDER BY created_at DESC").bind(tableId, now + 86_400_000).first<{ code: string }>())?.code;
    if (!code) {
      code = randomInviteCode(12);
      await db.prepare("INSERT INTO invites (code, table_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)").bind(code, tableId, now, now + INVITE_TTL_MS).run();
    }
    if (parsed.data.email) {
      if (!email) return fail(503, "EMAIL_UNAVAILABLE", "O envio de e-mail não está configurado. Copie o link e mande você.");
      const table = await db.prepare("SELECT name FROM tables WHERE id = ?1").bind(tableId).first<{ name: string }>();
      try {
        await email({ to: parsed.data.email, ...inviteEmail(`${url.origin}/convite/${code}`, table?.name ?? "", myName) });
      } catch (err) {
        console.error("Falha ao enviar convite", err);
        return fail(502, "EMAIL_UNAVAILABLE", "Não consegui enviar agora. Copie o link e mande você.");
      }
    }
    return json({ code, sent: Boolean(parsed.data.email) });
  }

  if (route === "DELETE tables" && parts.length === 2) {
    await room(tableId).destroy();
    await db.prepare("DELETE FROM tables WHERE id = ?1 AND master_id = ?2").bind(tableId, auth.user.id).run();
    return json({ ok: true });
  }

  return fail(404, "NOT_FOUND", "Endpoint não encontrado.");
}

function findInvite(db: D1Database, code: string, now: number): Promise<InviteRow | null> {
  return db
    .prepare(
      `SELECT i.code, i.table_id, t.name, t.campaign, u.name AS master FROM invites i JOIN tables t ON t.id = i.table_id JOIN users u ON u.id = t.master_id
       WHERE i.code = ?1 AND i.revoked_at IS NULL AND i.expires_at > ?2`,
    )
    .bind(code.slice(0, 40), now)
    .first<InviteRow>();
}

async function listTables(db: D1Database, auth: Auth): Promise<Response> {
  const { results } = await db
    .prepare(
      `SELECT t.id, t.name, t.campaign, t.updated_at, m.role, u.name AS master,
         (SELECT COUNT(*) FROM table_members x WHERE x.table_id = t.id AND x.role = 'jogador') AS players
       FROM table_members m JOIN tables t ON t.id = m.table_id JOIN users u ON u.id = t.master_id
       WHERE m.user_id = ?1 ORDER BY t.updated_at DESC`,
    )
    .bind(auth.user.id)
    .all<{ id: string; name: string; campaign: string; updated_at: number; role: TableDTO["role"]; master: string | null; players: number }>();
  const tables: TableDTO[] = results.map((r) => ({ id: r.id, name: r.name, campaign: r.campaign, role: r.role, master: r.master ?? "Mestre", players: r.players, updatedAt: r.updated_at }));
  return json({ tables });
}

async function createTable(request: Request, env: Env, auth: Auth, myName: string, now: number): Promise<Response> {
  const parsed = CreateTableSchema.safeParse(await readJson(request));
  if (!parsed.success) return fail(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Mesa inválida.");
  const owned = await env.DB.prepare("SELECT COUNT(*) AS n FROM tables WHERE master_id = ?1").bind(auth.user.id).first<{ n: number }>();
  if ((owned?.n ?? 0) >= MAX_TABLES) return fail(409, "LIMIT", `Você já tem ${MAX_TABLES} mesas.`);
  const id = randomId("m_");
  const { name, sample, adventure } = parsed.data;
  const campaign = parsed.data.campaign || (adventure ? adventureInfo(adventure).name : "");
  await env.TABLE.get(env.TABLE.idFromName(id)).create(id, name, campaign, { userId: auth.user.id, name: myName }, adventure ?? sample);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO tables (id, name, campaign, master_id, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)").bind(id, name, campaign, auth.user.id, now),
    env.DB.prepare("INSERT INTO table_members (table_id, user_id, role, joined_at) VALUES (?1, ?2, 'mestre', ?3)").bind(id, auth.user.id, now),
  ]);
  return json({ id }, 201);
}
