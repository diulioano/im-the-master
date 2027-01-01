import { createContext, useCallback, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import type { UserDTO } from "../shared/auth";
import { api, ApiError } from "./net/api";
import { Btn, Paper } from "./ui/kit";
import { Waiting } from "./ui/Waiting";
import { AskName, Enter, Login } from "./pages/Login";
import { Invite } from "./pages/Invite";
import { Practice, Start } from "./pages/Start";
import { Tables } from "./pages/Tables";
import { StageRoute, TableRoute } from "./pages/TableRoute";

/* ---------- rotas: oito endereços, sem biblioteca ---------- */

export function go(path: string, replace = false): void {
  if (path !== location.pathname) history[replace ? "replaceState" : "pushState"](null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
function usePath(): string {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return path;
}
export function A({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        go(href);
      }}
      {...rest}
    />
  );
}

/* ---------- quem está usando ---------- */

type Me = { user: UserDTO | null; setUser: (u: UserDTO | null) => void; logout: () => Promise<void> };
const MeContext = createContext<Me | null>(null);
export const useMe = (): Me => useContext(MeContext)!;

export function App() {
  const path = usePath();
  const [user, setUser] = useState<UserDTO | null | undefined>(undefined);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(() => {
    setProblem(null);
    api
      .session()
      .then((s) => setUser(s.user))
      .catch((e: unknown) => (e instanceof ApiError && e.status === 401 ? setUser(null) : setProblem(e instanceof Error ? e.message : "Algo deu errado.")));
  }, []);
  useEffect(load, [load]);

  const me = useMemo<Me>(
    () => ({
      user: user ?? null,
      setUser,
      logout: async () => {
        await api.logout().catch(() => undefined);
        setUser(null);
        go("/");
      },
    }),
    [user],
  );

  let page: ReactNode;
  const [, first, second, third] = path.split("/");
  // O folheto e o treino não dependem do servidor.
  if (first === "comecar") page = <Start />;
  else if (first === "treino") page = <Practice />;
  else if (problem)
    page = (
      <Notice title="A mesa não abriu">
        <p>{problem}</p>
        <Btn look="main" onClick={load}>
          Tentar de novo
        </Btn>
      </Notice>
    );
  else if (first === "entrar") page = <Enter />;
  else if (user === undefined) page = <Waiting slow="Está demorando. Confira a internet.">Arrumando a mesa…</Waiting>;
  else if (first === "convite" && second) page = <Invite code={second} />;
  else if (!user) page = <Login {...(first === "mesa" && second ? { next: path } : {})} />;
  else if (!user.name) page = <AskName />;
  else if (first === "mesa" && second) page = third === "tela" ? <StageRoute key={`${second}tela`} id={second} /> : <TableRoute key={second} id={second} />;
  else page = <Tables />;
  return <MeContext.Provider value={me}>{page}</MeContext.Provider>;
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="desk grid min-h-full place-items-center p-4">
      <Paper seed={12} className="w-full max-w-md p-7">
        <h1 className="mb-3 text-3xl text-pen">{title}</h1>
        <div className="flex flex-col items-start gap-4">{children}</div>
      </Paper>
    </main>
  );
}
