import { z } from "zod";

export const AUTH_COOKIE_ACCESS = "itm_at";
export const AUTH_COOKIE_REFRESH = "itm_rt";
export const ACCESS_TTL_MS = 15 * 60_000;
export const REFRESH_TTL_MS = 30 * 86_400_000;
export const LINK_TTL_MS = 15 * 60_000;
export const LINK_COOLDOWN_MS = 45_000;
export const LINK_MAX_PER_HOUR = 5;
export const LINK_MAX_PER_HOUR_IP = 30;

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "E-mail longo demais.")
  .pipe(z.email("Digite um e-mail válido."));
export const NameSchema = z.string().trim().min(2, "Use pelo menos 2 letras.").max(28, "Use no máximo 28 letras.");

/** Destino depois do login. Só caminhos nossos, para o link não virar redirecionador. */
export const NextSchema = z.string().regex(/^\/(convite\/[A-Za-z0-9_-]{1,64}|mesa\/[A-Za-z0-9_-]{1,64}(\/tela)?)$/);

export const StartLoginSchema = z.object({ email: EmailSchema, next: NextSchema.optional() });
export const VerifyLoginSchema = z.object({ token: z.string().min(20).max(100) });

export type UserDTO = { id: string; email: string; name: string | null };
export type StartLoginDTO = { email: string; resendAt: number; expiresAt: number; /** Só no servidor local. */ devLink?: string };
export type SessionDTO = { user: UserDTO; next?: string };
export type TableDTO = { id: string; name: string; campaign: string; role: "mestre" | "jogador"; master: string; players: number; updatedAt: number };
export type InviteDTO = { code: string; table: { name: string; campaign: string }; master: string; tableId?: string };
export type ApiErrorDTO = { error: string; code: string; retryAt?: number };
