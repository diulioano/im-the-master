import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { EmailSchema, NameSchema, type StartLoginDTO } from "../../shared/auth";
import { SRD_ATTRIBUTION } from "../../shared/srd";
import { A, go, useMe } from "../app";
import { api, ApiError } from "../net/api";
import { Btn, Field, Paper, Tape } from "../ui/kit";
import { Logo } from "../ui/Logo";
import { Hero } from "./Hero";

const SIDE = 430;

/** A entrada inteira: mapa ao fundo e um bilhete preso com fita. */
export function Entry({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-full">
      <Hero side={SIDE} />
      <div className="relative flex min-h-dvh flex-col items-center justify-between gap-6 px-4 py-6 min-[900px]:ml-auto min-[900px]:items-start min-[900px]:justify-center min-[900px]:px-0 min-[900px]:pr-10" style={{ maxWidth: window.innerWidth >= 900 ? SIDE : undefined }}>
        <h1>
          <Logo size={104} />
        </h1>
        <div className="w-full max-w-[410px]">
          <Paper seed={21} className="p-6 pt-7">
            <Tape className="-top-3 left-8 -rotate-3" />
            {children}
          </Paper>
          <p className="chalk mt-4 flex flex-wrap gap-x-5 gap-y-1 font-hand font-semibold">
            <A href="/comecar" className="reach underline decoration-desk-line underline-offset-4 hover:decoration-marker">
              Como funciona
            </A>
            <A href="/treino" className="reach underline decoration-desk-line underline-offset-4 hover:decoration-marker">
              Experimentar sem entrar
            </A>
          </p>
          <p className="chalk mt-3 text-xs leading-snug opacity-85">{SRD_ATTRIBUTION}</p>
        </div>
      </div>
    </main>
  );
}

const message = (e: unknown): string => (e instanceof Error ? e.message : "Algo deu errado. Tente de novo.");

export function useCountdown(until: number | undefined): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!until || until <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [until]);
  return until ? Math.max(0, Math.ceil((until - now) / 1000)) : 0;
}

export function LoginForm({ next, title, intro }: { next?: string; title: string; intro: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<StartLoginDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [retryAt, setRetryAt] = useState<number>();
  const wait = useCountdown(retryAt);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const parsed = EmailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Digite um e-mail válido.");
    setBusy(true);
    setError(null);
    try {
      const r = await api.start(parsed.data, next);
      setSent(r);
      setRetryAt(r.resendAt);
    } catch (err) {
      setError(message(err));
      if (err instanceof ApiError && err.retryAt) setRetryAt(err.retryAt);
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <div className="flex flex-col items-start gap-4" role="status">
        <h2 className="text-3xl text-pen">Veja seu e-mail</h2>
        <p>
          Mandamos um link para <strong className="break-all">{sent.email}</strong>. Abra neste aparelho: é nele que você entra. O link vale 15 minutos e só funciona uma vez.
        </p>
        <p className="text-sm text-graphite">Não chegou em um minuto? Olhe no spam.</p>
        {sent.devLink && (
          <p className="text-sm">
            Servidor local, sem envio de e-mail:{" "}
            <a className="link" href={sent.devLink}>
              abrir o link
            </a>
          </p>
        )}
        {error && <p className="text-sm font-semibold text-red">{error}</p>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Btn small disabled={busy || wait > 0} onClick={() => void send()}>
            {wait > 0 ? `Mandar outro em ${wait} s` : "Mandar outro"}
          </Btn>
          <button type="button" className="link text-sm" onClick={() => (setSent(null), setError(null))}>
            Trocar o e-mail
          </button>
        </div>
      </div>
    );

  return (
    <form onSubmit={(e) => void send(e)} noValidate className="flex flex-col gap-4">
      <h2 className="text-3xl text-pen">{title}</h2>
      <p>{intro}</p>
      <Field label="Seu e-mail" type="email" name="email" autoComplete="email" inputMode="email" placeholder="voce@exemplo.com" value={email} onChange={(e) => (setEmail(e.target.value), setError(null))} error={error} />
      <Btn type="submit" look="main" className="self-start text-lg" disabled={busy || wait > 0}>
        {busy ? "Mandando…" : wait > 0 ? `Espere ${wait} s` : "Receber o link"}
      </Btn>
    </form>
  );
}

export function Login({ next }: { next?: string }) {
  return (
    <Entry>
      <LoginForm {...(next ? { next } : {})} title="Puxe uma cadeira" intro="Uma mesa de D&D 5e para jogar com seus amigos: mapa, fichas e dados. Sem senha: você recebe um link por e-mail e entra." />
    </Entry>
  );
}

/** Destino do link do e-mail. Só entra com um clique: antivírus abre link sozinho e gastaria o uso único. */
export function Enter() {
  const { user, setUser } = useMe();
  const [token] = useState(() => location.hash.slice(1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : "Esse link está incompleto. Abra de novo pelo e-mail.");

  const enter = async () => {
    setBusy(true);
    try {
      const s = await api.verify(token);
      setUser(s.user);
      go(s.next ?? "/", true);
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  };
  return (
    <Entry>
      <div className="flex flex-col items-start gap-4">
        <h2 className="text-3xl text-pen">{error ? "Esse link não serve mais" : "Tudo pronto"}</h2>
        {error ? <p role="alert">{error}</p> : <p>Este é o seu link de entrada. Ele vale para este navegador.</p>}
        {error ? (
          <Btn look="main" onClick={() => go("/", true)}>
            {user ? "Ir para as mesas" : "Pedir outro link"}
          </Btn>
        ) : (
          <Btn look="main" className="text-lg" disabled={busy} onClick={() => void enter()} autoFocus>
            {busy ? "Entrando…" : "Entrar"}
          </Btn>
        )}
      </div>
    </Entry>
  );
}

export function NameForm({ initial = "", onDone, action = "Continuar" }: { initial?: string; onDone?: () => void; action?: string }) {
  const { setUser } = useMe();
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = NameSchema.safeParse(name);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Nome inválido.");
    setBusy(true);
    try {
      setUser((await api.rename(parsed.data)).user);
      onDone?.();
    } catch (err) {
      setError(message(err));
    }
    setBusy(false);
  };
  return (
    <form onSubmit={(e) => void save(e)} noValidate className="flex flex-col gap-4">
      <Field label="Como a mesa chama você" name="name" autoComplete="nickname" maxLength={28} autoFocus value={name} onChange={(e) => (setName(e.target.value), setError(null))} error={error} hint="É o seu nome, não o do personagem." />
      <Btn type="submit" look="main" className="self-start" disabled={busy}>
        {action}
      </Btn>
    </form>
  );
}

export function AskName() {
  return (
    <Entry>
      <h2 className="mb-3 text-3xl text-pen">Falta só o seu nome</h2>
      <NameForm />
    </Entry>
  );
}
