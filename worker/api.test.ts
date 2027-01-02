import { beforeEach, describe, expect, it } from "vitest";
import { handleApi } from "./api";
import type { EmailMessage } from "./email";
import type { Env } from "./env";
import { fakeD1 } from "./fake-d1";

type Jar = Map<string, string>;
let db: D1Database;
let sent: EmailMessage[];
let rooms: Map<string, Set<string>>;
let upgrades: Request[];
let started: unknown[];

beforeEach(() => {
  db = fakeD1();
  sent = [];
  rooms = new Map();
  upgrades = [];
  started = [];
});

/** Só o contrato que a API usa do Durable Object. O de verdade roda em scripts/e2e.mjs. */
const env = (): Env =>
  ({
    DB: db,
    TABLE: {
      idFromName: (id: string) => id,
      get: (id: string) => ({
        create: async (_t: string, _n: string, _c: string, m: { userId: string }, start: unknown) => (started.push(start), void rooms.set(id, new Set([`gm:${m.userId}`]))),
        roleOf: async (u: string) => (rooms.get(id)?.has(`gm:${u}`) ? "mestre" : rooms.get(id)?.has(u) ? "jogador" : null),
        join: async (u: string) => Boolean(rooms.get(id)?.add(u)),
        leave: async (u: string) => rooms.get(id)?.delete(u) ?? false,
        destroy: async () => void rooms.delete(id),
        fetch: async (r: Request) => (upgrades.push(r), new Response("ok")),
      }),
    },
  }) as unknown as Env;

async function call(method: string, path: string, opts: { body?: unknown; jar?: Jar; now?: number; headers?: Record<string, string>; host?: string; noEmail?: boolean } = {}) {
  const headers = new Headers(opts.headers);
  if (opts.jar?.size) headers.set("Cookie", [...opts.jar].map(([k, v]) => `${k}=${v}`).join("; "));
  const request = new Request(`${opts.host ?? "https://mesa.exemplo"}${path}`, { method, headers, ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}) });
  const res = await handleApi(request, env(), opts.now ?? 1_000_000, opts.noEmail ? undefined : async (m) => void sent.push(m));
  for (const c of res.headers.getSetCookie()) {
    const [, k, v] = /^([^=]+)=([^;]*)/.exec(c)!;
    if (/Max-Age=0/.test(c)) opts.jar?.delete(k!);
    else opts.jar?.set(k!, v!);
  }
  const text = await res.text();
  return { status: res.status, data: (text.startsWith("{") ? JSON.parse(text) : {}) as Record<string, any>, cookies: res.headers.getSetCookie() };
}
const tokenIn = (m: EmailMessage): string => /\/entrar#([\w-]+)/.exec(m.text)![1]!;

async function login(email: string, name: string, now = 1_000_000): Promise<Jar> {
  const jar: Jar = new Map();
  await call("POST", "/api/auth/start", { body: { email }, now });
  expect((await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent.at(-1)!) }, jar, now })).status).toBe(200);
  await call("PUT", "/api/me", { body: { name }, jar, now });
  return jar;
}

describe("login por link", () => {
  it("manda o link, cria a conta e entra; não existe senha", async () => {
    const start = await call("POST", "/api/auth/start", { body: { email: " Lia@Exemplo.com " } });
    expect(start.status).toBe(201);
    expect(start.data).not.toHaveProperty("devLink");
    expect(sent[0]!.to).toBe("lia@exemplo.com");
    const jar: Jar = new Map();
    const verify = await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent[0]!) }, jar });
    expect(verify.data.user).toMatchObject({ email: "lia@exemplo.com", name: null });
    expect(verify.cookies.join("\n")).toMatch(/itm_at=.+HttpOnly; SameSite=Lax; Secure/);
    expect((await call("GET", "/api/auth/session", { jar })).status).toBe(200);
  });
  it("vale uma vez só, mesmo com dois cliques ao mesmo tempo", async () => {
    await call("POST", "/api/auth/start", { body: { email: "a@b.co" } });
    const token = tokenIn(sent[0]!);
    const both = await Promise.all([1, 2].map(() => call("POST", "/api/auth/verify", { body: { token } })));
    expect(both.map((r) => r.status).sort()).toEqual([200, 400]);
  });
  it("vence em 15 minutos e o pedido novo cancela o antigo", async () => {
    await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, now: 0 });
    expect((await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent[0]!) }, now: 15 * 60_000 })).data.code).toBe("LINK_EXPIRED");
    await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, now: 20 * 60_000 });
    await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, now: 21 * 60_000 });
    expect((await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent[1]!) }, now: 21 * 60_000 })).status).toBe(400);
    expect((await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent[2]!) }, now: 21 * 60_000 })).status).toBe(200);
  });
  it("limita pedidos por e-mail e por IP", async () => {
    await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, now: 0 });
    expect((await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, now: 1000 })).status).toBe(429);
    const headers = { "CF-Connecting-IP": "203.0.113.7" };
    const codes: number[] = [];
    for (let i = 0; i < 31; i++) codes.push((await call("POST", "/api/auth/start", { body: { email: `p${i}@b.co` }, now: 0, headers })).status);
    expect(codes.filter((c) => c === 429).length).toBe(1);
  });
  it("leva o convite até depois do login, mas nunca para fora do site", async () => {
    await call("POST", "/api/auth/start", { body: { email: "a@b.co", next: "/convite/abc123" } });
    expect((await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent[0]!) } })).data.next).toBe("/convite/abc123");
    // A TV entra na conta e volta para a tela da mesa, não para a mesa com tudo à vista.
    await call("POST", "/api/auth/start", { body: { email: "tv@b.co", next: "/mesa/abc123/tela" } });
    expect((await call("POST", "/api/auth/verify", { body: { token: tokenIn(sent[1]!) } })).data.next).toBe("/mesa/abc123/tela");
    for (const next of ["https://mau.exemplo", "//mau.exemplo", "/convite/../x", "/convite/abc/tela", "/mesa/abc/tela/x"]) expect((await call("POST", "/api/auth/start", { body: { email: "c@b.co", next } })).status).toBe(400);
  });
  it("sem Resend: em produção recusa, no servidor local devolve o link", async () => {
    expect((await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, noEmail: true })).status).toBe(503);
    expect((await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, noEmail: true, host: "http://localhost:8787" })).data.devLink).toMatch(/^http:\/\/localhost:8787\/entrar#/);
  });
  it("renova a sessão, tolera corrida entre abas e derruba cópia antiga", async () => {
    const jar = await login("a@b.co", "Ana", 0);
    const old = new Map(jar);
    expect((await call("GET", "/api/tables", { jar, now: 16 * 60_000 })).status).toBe(401);
    expect((await call("POST", "/api/auth/refresh", { jar, now: 16 * 60_000 })).status).toBe(200);
    expect((await call("POST", "/api/auth/refresh", { jar: new Map(old), now: 16 * 60_000 + 5000 })).status).toBe(200);
    expect((await call("POST", "/api/auth/refresh", { jar: new Map(old), now: 30 * 60_000 })).status).toBe(401);
    expect((await call("GET", "/api/tables", { jar, now: 30 * 60_000 })).status).toBe(401);
  });
  it("recusa pedido vindo de outro site", async () => {
    expect((await call("POST", "/api/auth/start", { body: { email: "a@b.co" }, headers: { Origin: "https://mau.exemplo" } })).status).toBe(403);
  });
});

describe("mesas e convites", () => {
  it("quem cria é mestre; convidado entra como jogador; estranho não acha a mesa", async () => {
    const gm = await login("mestra@b.co", "Mestra");
    const lia = await login("lia@b.co", "Lia");
    const stranger = await login("x@b.co", "Xis");
    const { id } = (await call("POST", "/api/tables", { jar: gm, body: { name: "Quinta" } })).data;
    const { code } = (await call("POST", `/api/tables/${id}/invites`, { jar: gm, body: {} })).data;

    const preview = await call("GET", `/api/invites/${code}`);
    expect(preview.data).toEqual({ code, table: { name: "Quinta", campaign: "" }, master: "Mestra" });
    expect((await call("POST", `/api/invites/${code}/accept`, { jar: lia })).data.tableId).toBe(id);
    expect((await call("GET", "/api/tables", { jar: lia })).data.tables).toMatchObject([{ id, role: "jogador", master: "Mestra", players: 1 }]);
    expect((await call("POST", `/api/tables/${id}/invites`, { jar: lia, body: {} })).status).toBe(403);
    expect((await call("GET", `/api/tables/${id}/ws`, { jar: stranger, headers: { Upgrade: "websocket", Origin: "https://mesa.exemplo" } })).status).toBe(404);
  });
  it("convite trocado deixa de valer", async () => {
    const gm = await login("mestra@b.co", "Mestra");
    const { id } = (await call("POST", "/api/tables", { jar: gm, body: { name: "Quinta" } })).data;
    const a = (await call("POST", `/api/tables/${id}/invites`, { jar: gm, body: {} })).data.code;
    expect((await call("POST", `/api/tables/${id}/invites`, { jar: gm, body: {} })).data.code).toBe(a);
    const b = (await call("POST", `/api/tables/${id}/invites`, { jar: gm, body: { renew: true } })).data.code;
    expect(b).not.toBe(a);
    expect((await call("GET", `/api/invites/${a}`)).status).toBe(404);
  });
  it("mesa nova começa vazia, com os mapas soltos ou com uma aventura, que dá o nome da campanha", async () => {
    const gm = await login("gm@b.co", "Mestra");
    const make = (body: object) => call("POST", "/api/tables", { jar: gm, body: { name: "Quinta", ...body } });
    await make({});
    await make({ sample: true });
    await make({ adventure: "penhor" });
    await make({ adventure: "penhor", campaign: "Inverno" });
    expect(started).toEqual([false, true, "penhor", "penhor"]);
    expect((await call("GET", "/api/tables", { jar: gm })).data.tables.map((t: { campaign: string }) => t.campaign).sort()).toEqual(["", "", "A Casa do Penhor", "Inverno"]);
    expect((await make({ adventure: "outra" })).status).toBe(400);
  });
  it("convite por e-mail leva o nome da mesa escapado", async () => {
    const gm = await login("mestra@b.co", "Mestra");
    const { id } = (await call("POST", "/api/tables", { jar: gm, body: { name: "<b>Quinta</b>" } })).data;
    expect((await call("POST", `/api/tables/${id}/invites`, { jar: gm, body: { email: "lia@b.co" } })).data.sent).toBe(true);
    expect(sent.at(-1)!.html).not.toContain("<b>Quinta");
  });
  it("WebSocket exige origem exata, inclusive contra subdomínio irmão", async () => {
    const gm = await login("mestra@b.co", "Mestra");
    const { id } = (await call("POST", "/api/tables", { jar: gm, body: { name: "Quinta" } })).data;
    const open = (Origin?: string) => call("GET", `/api/tables/${id}/ws`, { jar: gm, headers: { Upgrade: "websocket", ...(Origin ? { Origin } : {}) } });
    expect((await open()).status).toBe(403);
    expect((await open("https://outro.exemplo")).status).toBe(403);
    expect((await open("https://mesa.exemplo")).status).toBe(200);
    expect(upgrades).toHaveLength(1);
  });
  it("mestre tira jogador; jogador não tira ninguém além de si", async () => {
    const gm = await login("mestra@b.co", "Mestra");
    const lia = await login("lia@b.co", "Lia");
    const { id } = (await call("POST", "/api/tables", { jar: gm, body: { name: "Quinta" } })).data;
    const { code } = (await call("POST", `/api/tables/${id}/invites`, { jar: gm, body: {} })).data;
    await call("POST", `/api/invites/${code}/accept`, { jar: lia });
    const liaId = (await call("GET", "/api/auth/session", { jar: lia })).data.user.id;
    const gmId = (await call("GET", "/api/auth/session", { jar: gm })).data.user.id;
    expect((await call("DELETE", `/api/tables/${id}/members/${gmId}`, { jar: lia })).status).toBe(403);
    expect((await call("DELETE", `/api/tables/${id}/members/${liaId}`, { jar: gm })).status).toBe(200);
    expect((await call("GET", "/api/tables", { jar: lia })).data.tables).toEqual([]);
  });
});
