import type { TableRoom } from "./table-room";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  TABLE: DurableObjectNamespace<TableRoom>;
  /** `wrangler secret put RESEND_API_KEY`. Sem ela, só o servidor local deixa entrar. */
  RESEND_API_KEY?: string;
  /** Remetente verificado no Resend, ex.: "I'm the Master <entrar@seu-dominio>". */
  EMAIL_FROM?: string;
}
