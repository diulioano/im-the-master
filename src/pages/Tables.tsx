import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import type { TableDTO } from "../../shared/auth";
import { SRD_ATTRIBUTION } from "../../shared/srd";
import { A, go, useMe } from "../app";
import { api } from "../net/api";
import { Btn, Cutout, Dialog, Field, Paper, Tape } from "../ui/kit";
import { Logo } from "../ui/Logo";
import { hash } from "../ink/ink";
import { NameForm } from "./Login";

const COVERS = ["dragao", "ogro", "manticora", "lobo", "urso", "esqueleto", "aranha", "gosma"];
const when = (ts: number): string => new Date(ts).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });

export function Tables() {
  const { user, logout } = useMe();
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

  return (
    <div className="mat min-h-full">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-6 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <Logo size={46} inline />
          <div className="chalk flex items-center gap-4 font-hand font-semibold">
            <button type="button" className="underline decoration-mat-line underline-offset-4 hover:decoration-marker" onClick={() => setRenaming(true)}>
              {user?.name}
            </button>
            <button type="button" className="underline decoration-mat-line underline-offset-4 hover:decoration-marker" onClick={() => void logout()}>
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
          {tables?.length === 0 && (
            <Paper seed={33} className="flex max-w-2xl flex-wrap items-center gap-6 p-7">
              <Cutout look="aldeao" h={120} />
              <div className="flex min-w-60 flex-1 flex-col items-start gap-3">
                <h2 className="text-2xl text-pen">Nenhuma mesa ainda</h2>
                <p>Crie uma para mestrar, ou abra o link de convite que alguém mandou para jogar.</p>
                <Btn onClick={() => setCreating(true)}>Criar a primeira</Btn>
              </div>
            </Paper>
          )}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-7">
            {tables?.map((t) => {
              const seed = hash(t.id);
              return (
                <li key={t.id} style={{ rotate: `${((seed % 5) - 2) * 0.45}deg` }} className="transition-transform duration-150 hover:-translate-y-1">
                  <Paper seed={seed} graph className="h-full">
                    <Tape className="-top-3 left-1/2 -translate-x-1/2" style={{ rotate: `${(seed % 7) - 3}deg` }} />
                    <A href={`/mesa/${t.id}`} className="block px-5 pt-6 pb-3">
                      <span className="flex h-36 items-end justify-center">
                        <Cutout look={COVERS[seed % COVERS.length]!} h={136} maxW={210} />
                      </span>
                      <span className="mt-4 block font-title text-3xl leading-tight text-pen">{t.name}</span>
                      <span className="block min-h-6 text-graphite">{t.campaign}</span>
                    </A>
                    <div className="flex items-center justify-between gap-2 px-5 pb-4 text-sm">
                      <span>
                        <span className={`font-hand font-semibold ${t.role === "mestre" ? "marked px-1" : "text-pen"}`}>{t.role === "mestre" ? "Você mestra" : `Mestre: ${t.master}`}</span>
                        <span className="ml-2 text-graphite">
                          {t.players === 1 ? "1 jogador" : `${t.players} jogadores`} · {when(t.updatedAt)}
                        </span>
                      </span>
                      <button type="button" className="link shrink-0" onClick={() => setDoomed(t)}>
                        {t.role === "mestre" ? "Apagar" : "Sair"}
                      </button>
                    </div>
                  </Paper>
                </li>
              );
            })}
          </ul>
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

function NewTable({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [campaign, setCampaign] = useState("");
  const [sample, setSample] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("A mesa precisa de um nome.");
    setBusy(true);
    try {
      go(`/mesa/${(await api.createTable({ name, campaign, sample })).id}`);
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
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-1 size-5 accent-pen" checked={sample} onChange={(e) => setSample(e.target.checked)} />
          <span>
            <span className="label block">Começar com um mapa pronto</span>
            <span className="text-sm text-graphite">Uma mina na neve com cinco salas e monstros escondidos. Dá para apagar depois.</span>
          </span>
        </label>
        <Btn type="submit" look="main" className="self-start" disabled={busy}>
          {busy ? "Abrindo…" : "Criar mesa"}
        </Btn>
      </form>
    </Dialog>
  );
}
