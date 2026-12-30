import type { TableRoom } from "./table-room";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  TABLE: DurableObjectNamespace<TableRoom>;
  /** Endereço de quem envia, em `vars` no wrangler.jsonc. O domínio precisa estar verificado em quem envia. */
  EMAIL_FROM?: string;
  /** Envio pelo Cloudflare. É o que vale quando não há chave do Resend. */
  EMAIL?: SendEmail;
  /** `wrangler secret put RESEND_API_KEY`, se preferir enviar pelo Resend. */
  RESEND_API_KEY?: string;
}
