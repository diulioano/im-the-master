import { handleApi } from "./api";
import { cloudflareSender, resendSender, type EmailSender } from "./email";
import type { Env } from "./env";
import { fail, isLocalHost } from "./http";

export { TableRoom } from "./table-room";

function senderOf(env: Env, hostname: string): EmailSender | undefined {
  // Na própria máquina o link aparece na tela, em vez de ir para um e-mail de mentira.
  if (!env.EMAIL_FROM || isLocalHost(hostname)) return undefined;
  if (env.RESEND_API_KEY) return resendSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  return env.EMAIL && cloudflareSender(env.EMAIL, env.EMAIL_FROM);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      return await handleApi(request, env, Date.now(), senderOf(env, url.hostname));
    } catch (err) {
      console.error("Erro na API", err);
      return fail(500, "INTERNAL_ERROR", "Algo quebrou do nosso lado. Tente de novo.");
    }
  },
} satisfies ExportedHandler<Env>;
