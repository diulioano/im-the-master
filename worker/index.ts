import { handleApi } from "./api";
import { resendSender } from "./email";
import type { Env } from "./env";
import { fail } from "./http";

export { TableRoom } from "./table-room";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      const email = env.RESEND_API_KEY && env.EMAIL_FROM ? resendSender(env.RESEND_API_KEY, env.EMAIL_FROM) : undefined;
      return await handleApi(request, env, Date.now(), email);
    } catch (err) {
      console.error("Erro na API", err);
      return fail(500, "INTERNAL_ERROR", "Algo quebrou do nosso lado. Tente de novo.");
    }
  },
} satisfies ExportedHandler<Env>;
