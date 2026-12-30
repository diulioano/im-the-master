import { afterEach, describe, expect, it, vi } from "vitest";
import { cloudflareSender, resendSender } from "./email";
import type { Env } from "./env";
import worker from "./index";
import { fakeD1 } from "./fake-d1";

vi.mock("./table-room", () => ({ TableRoom: class {} }));

const message = { to: "lia@b.co", subject: "Oi", html: "<p>oi</p>", text: "oi" };

describe("envio de e-mail", () => {
  it("pelo Cloudflare vai com nome e endereço separados", async () => {
    const send = vi.fn(async () => ({ messageId: "1" }));
    await cloudflareSender({ send } as unknown as SendEmail, "entrar@a.co")(message);
    expect(send).toHaveBeenCalledWith({ from: { email: "entrar@a.co", name: "I'm the Master" }, ...message });
  });
  it("pelo Resend, falha vira erro", async () => {
    const ok = vi.fn(async (_u: string, _i: RequestInit) => new Response("{}"));
    await resendSender("k", "entrar@a.co", ok as unknown as typeof fetch)(message);
    expect(JSON.parse(ok.mock.calls[0]![1].body as string)).toMatchObject({ from: "I'm the Master <entrar@a.co>", to: ["lia@b.co"] });
    await expect(resendSender("k", "entrar@a.co", (async () => new Response("não", { status: 403 })) as unknown as typeof fetch)(message)).rejects.toThrow(/Resend 403/);
  });
});

describe("quem envia o link de entrada", () => {
  afterEach(() => vi.unstubAllGlobals());
  const start = async (host: string, extra: Partial<Env>) => {
    const send = vi.fn(async () => ({ messageId: "1" }));
    const env = { DB: fakeD1(), EMAIL: { send }, EMAIL_FROM: "entrar@a.co", ...extra } as unknown as Env;
    const res = await worker.fetch(new Request(`${host}/api/auth/start`, { method: "POST", body: JSON.stringify({ email: "lia@b.co" }) }), env);
    return { status: res.status, data: (await res.json()) as { devLink?: string }, send };
  };
  it("no ar: Cloudflare, sem mostrar o link na tela", async () => {
    const r = await start("https://mesa.exemplo", {});
    expect(r.status).toBe(201);
    expect(r.data.devLink).toBeUndefined();
    expect(r.send).toHaveBeenCalledOnce();
  });
  it("com chave do Resend, ele tem preferência", async () => {
    const fetched = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetched);
    const r = await start("https://mesa.exemplo", { RESEND_API_KEY: "k" });
    expect(r.status).toBe(201);
    expect(fetched).toHaveBeenCalledOnce();
    expect(r.send).not.toHaveBeenCalled();
  });
  it("na própria máquina mostra o link e não envia nada", async () => {
    const r = await start("http://localhost:8787", {});
    expect(r.data.devLink).toMatch(/\/entrar#/);
    expect(r.send).not.toHaveBeenCalled();
  });
});
