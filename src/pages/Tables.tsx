import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { Plus } from "lucide-react";
import type { TableDTO } from "../../shared/auth";
import { SRD_ATTRIBUTION } from "../../shared/srd";
import { A, go, useMe } from "../app";
import { api } from "../net/api";
import { Btn, Cutout, Dialog, Field, Paper } from "../ui/kit";
import { Logo } from "../ui/Logo";
import { Rolling } from "../ui/Waiting";
import { useTab } from "../ui/notice";
import { hash } from "../ink/ink";
import { NameForm } from "./Login";

/** A tampa de cada caixa: o monstro e a cor da coleção. */
const COVERS = [
  ["dragao", "#a81c26"],
  ["ogro", "#2a6e39"],
  ["manticora", "#ad4a16"],
  ["lobo", "#2456b8"],
  ["urso", "#6b3d1d"],
  ["esqueleto", "#5b3aa6"],
  ["aranha", "#26356f"],
  ["gosma", "#0f6a5b"],
] as const;
/** Duas mesas seguidas nunca saem iguais: quem repetiria passa para a próxima da coleção. */
function covers(ids: string[]): number[] {
  const out: number[] = [];
  for (const id of ids) {
    let i = hash(id) % COVERS.length;
    while (out.slice(-3).includes(i)) i = (i + 1) % COVERS.length;
    out.push(i);
  }
  return out;
}
/** "Hoje" e "ontem" dizem mais que a data; o ano só aparece quando não é este. */
const when = (ts: number): string => {
  const [at, now] = [new Date(ts), new Date()];
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days <= 1) return days < 1 ? "hoje" : "ontem";
  return at.toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...(at.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) });
};

export function Tables() {
  const { user, logout } = useMe();
  useTab("Suas mesas");
  const [tables, setTables] = useState<TableDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [doomed, setDoomed] = useState<TableDTO | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.tables().then((r) => setTables(r.tables), (e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const remove = async (t: TableDTO) => {
    try {
      await (t.role === "mestre" ? api.deleteTable(t.id) : api.leave(t.id, user!.id));
      setDoomed(null);
      load();
    } catch (e) {
      setError((e as Error).message);
      setDoomed(null);
    }
  };

  const picks = covers(tables?.map((t) => t.id) ?? []);
  return (
    <div className="desk min-h-full">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-6 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <Logo size={46} inline />
          <div className="chalk flex flex-wrap items-center gap-x-4 gap-y-1 font-hand font-semibold">
            <A href="/comecar" className="reach underline decoration-desk-line underline-offset-4 hover:decoration-marker">
              Como usar
            </A>
            <button type="button" className="reach underline decoration-desk-line underline-offset-4 hover:decoration-marker" onClick={() => setRenaming(true)}>
              {user?.name}
            </button>
            <button type="button" className="reach underline decoration-desk-line underline-offset-4 hover:decoration-marker" onClick={() => void logout()}>
              Sair
            </button>
          </div>
        </header>

        <main className="flex-1 pt-4">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <h1 className="chalk text-5xl">Suas mesas</h1>
            <Btn look="main" onClick={() => setCreating(true)}>
              <Plus size={19} strokeWidth={3} /> Nova mesa
            </Btn>
          </div>
          {error && (
            <p role="alert" className="mb-6 w-fit bg-paper px-3 py-2 font-semibold text-red">
              {error}{" "}
              <button type="button" className="link" onClick={load}>
                Tentar de novo
              </button>
            </p>
          )}
          {!tables && !error && (
            <div className="pt-16">
              <Rolling slow="Está demorando. Confira a internet.">Procurando suas mesas…</Rolling>
            </div>
          )}
          {tables?.length === 0 && (
            <Paper seed={33} className="flex max-w-2xl items-center gap-6 p-7 max-sm:flex-col">
              <Cutout look="aldeao" h={120} />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                <h2 className="text-2xl text-pen">Nenhuma mesa ainda</h2>
                <p>Crie uma para mestrar, ou abra o link de convite que alguém mandou para jogar.</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Btn onClick={() => setCreating(true)}>Criar a primeira</Btn>
                  <A href="/comecar" className="link">
                    Como funciona
                  </A>
                  <A href="/treino" className="link">
                    Treinar antes
                  </A>
                </div>
              </div>
            </Paper>
          )}
          {tables && tables.length > 0 && (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,225px),1fr))] gap-x-10 gap-y-9 pr-3">
              {tables.map((t, i) => (
                <li key={t.id}>
                  <Box t={t} cover={COVERS[picks[i]!]!} onDoom={() => setDoomed(t)} />
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setCreating(true)} className="chalk grid aspect-[5/7] w-full place-items-center rounded-[7px] max-sm:aspect-[5/2] border-[2.5px] border-dashed border-desk-line transition-colors hover:border-marker hover:text-marker">
                  <span className="flex flex-col items-center gap-2">
                    <Plus size={54} strokeWidth={2.6} />
                    <span className="font-title text-2xl">Nova mesa</span>
                  </span>
                </button>
              </li>
            </ul>
          )}
        </main>
        <footer className="chalk mt-12 max-w-3xl text-xs opacity-85">{SRD_ATTRIBUTION}</footer>
      </div>

      <NewTable open={creating} onClose={() => setCreating(false)} />
      <Dialog open={renaming} onClose={() => setRenaming(false)} title="Seu nome na mesa">
        <NameForm initial={user?.name ?? ""} action="Salvar" onDone={() => setRenaming(false)} />
      </Dialog>
      <Dialog open={doomed !== null} onClose={() => setDoomed(null)} title={doomed?.role === "mestre" ? `Apagar “${doomed.name}”?` : `Sair de “${doomed?.name ?? ""}”?`}>
        <p className="mb-5">{doomed?.role === "mestre" ? "Mapas, fichas e diário somem para todo mundo. Não dá para desfazer." : "Sua ficha fica com o mestre. Para voltar, você precisa de um convite novo."}</p>
        <div className="flex gap-3">
          <Btn look="red" onClick={() => doomed && void remove(doomed)}>
            {doomed?.role === "mestre" ? "Apagar a mesa" : "Sair da mesa"}
          </Btn>
          <Btn onClick={() => setDoomed(null)}>Deixar como está</Btn>
        </div>
      </Dialog>
    </div>
  );
}

/** Uma mesa é uma caixa de jogo: a tampa abre, e o que é de arrumação fica embaixo, na madeira. */
function Box({ t, cover: [look, hue], onDoom }: { t: TableDTO; cover: readonly [string, string]; onDoom: () => void }) {
  const mine = t.role === "mestre";
  return (
    <>
      <A href={`/mesa/${t.id}`} className="gamebox" style={{ "--hue": hue } as CSSProperties}>
        <span className="flex aspect-[5/7] flex-col max-sm:aspect-[5/4]">
          <span className="block py-2.5 pr-4 pl-7">
            <span className={`-mb-[0.16em] line-clamp-3 pb-[0.16em] font-title ${t.name.length > 26 ? "text-[1.6rem]" : "text-[2.1rem]"} leading-[1.02] text-balance break-words text-white [text-shadow:0_2.5px_0_rgb(10_12_50/.55)]`}>{t.name}</span>
            {t.campaign && <span className="mt-0.5 line-clamp-2 font-hand leading-tight font-semibold text-white/95">{t.campaign}</span>}
          </span>
          <span className="gamebox-art">
            <Cutout look={look} h={172} maxW={222} />
            <span className="absolute bottom-2 left-2 grid size-[70px] -rotate-[8deg] place-items-center rounded-full border-[2px] border-pen bg-marker text-center font-hand text-[0.68rem] leading-[1.05] font-bold text-pen">
              <span>
                <span className="block font-title text-[1.6rem] leading-[0.85]">{t.players}</span>
                {t.players === 1 ? "jogador" : "jogadores"}
              </span>
            </span>
          </span>
          <span className="flex items-center justify-between gap-2 py-2 pr-3 pl-6 font-hand text-[0.95rem] font-semibold text-white">
            <span className={`truncate ${mine ? "shrink-0 bg-marker px-1.5 text-pen" : ""}`}>{mine ? "Você mestra" : `Mestre: ${t.master}`}</span>
            <span className="shrink-0 text-sm">{when(t.updatedAt)}</span>
          </span>
        </span>
      </A>
      <p className="mt-4 pl-1">
        <button type="button" className="chalk font-hand text-sm font-semibold reach underline decoration-desk-line underline-offset-4 hover:decoration-marker" onClick={onDoom} aria-label={mine ? `Apagar a mesa ${t.name}` : `Sair da mesa ${t.name}`}>
          {mine ? "Apagar" : "Sair da mesa"}
        </button>
      </p>
    </>
  );
}

/** O que já vem na mesa. Os textos moram aqui: esta página não precisa carregar os mapas. */
const STARTS = {
  coro: { name: "Aventura: O Coro do Trovão", about: "Para 4 ou 5 personagens de nível 7: cinco mapas na ordem, com gente, monstros, roteiro de cada sala, cartas e o guia de quem mestra." },
  penhor: { name: "Aventura: A Casa do Penhor", about: "Para personagens de nível 1 a 3: a vila, uma casa de penhores de quatro andares e o subsolo, com gente, monstros, roteiro de cada sala e folhas." },
  mapas: { name: "Mapas prontos", about: "Seis cenários avulsos: mina na neve, navio naufragado, palácio real, estalagem, forja vulcânica e templo no deserto, com salas marcadas e monstros escondidos." },
  vazia: { name: "Mesa vazia", about: "Você desenha tudo. Mapas e aventura também dá para trazer depois." },
} as const;
type Start = keyof typeof STARTS;

function NewTable({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [campaign, setCampaign] = useState("");
  const [start, setStart] = useState<Start>("mapas");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("A mesa precisa de um nome.");
    setBusy(true);
    try {
      go(`/mesa/${(await api.createTable({ name, campaign, sample: start === "mapas", ...(start === "coro" || start === "penhor" ? { adventure: start } : {}) })).id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title="Nova mesa">
      <form onSubmit={(e) => void create(e)} noValidate className="flex flex-col gap-4">
        <Field label="Nome da mesa" autoFocus maxLength={60} placeholder="Quinta à noite" value={name} onChange={(e) => (setName(e.target.value), setError(null))} error={error} />
        <Field label="Campanha (opcional)" maxLength={120} value={campaign} onChange={(e) => setCampaign(e.target.value)} />
        <fieldset className="flex flex-col gap-3">
          <legend className="label mb-2">Começar com</legend>
          {(Object.keys(STARTS) as Start[]).map((s) => (
            <label key={s} className="flex cursor-pointer items-start gap-3">
              <input type="radio" name="comeco" className="mt-1 size-5 shrink-0 accent-pen" checked={start === s} onChange={() => setStart(s)} />
              <span>
                <span className="label block">{STARTS[s].name}</span>
                <span className="text-sm text-graphite">{STARTS[s].about}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <Btn type="submit" look="main" className="self-start" disabled={busy}>
          {busy ? "Abrindo…" : "Criar mesa"}
        </Btn>
      </form>
    </Dialog>
  );
}
