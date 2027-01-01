/** /comecar: o que é e como se usa, sem precisar entrar. */
import { SRD_ATTRIBUTION } from "../../shared/srd";
import { A, go, useMe } from "../app";
import { Demo } from "../demo";
import { Guide } from "../table/Guide";
import { Btn, Paper, Tape } from "../ui/kit";
import { Logo } from "../ui/Logo";
import { useTab } from "../ui/notice";

export function Start() {
  const { user } = useMe();
  useTab("Como começar");
  const home = user ? "Suas mesas" : "Entrar";
  return (
    <div className="desk min-h-full">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-8 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <A href="/" aria-label="I'm the Master, início">
            <Logo size={46} inline />
          </A>
          <A href="/" className="chalk font-hand font-semibold reach underline decoration-desk-line underline-offset-4 hover:decoration-marker">
            {home}
          </A>
        </header>
        <main className="flex-1">
          <h1 className="chalk text-5xl">Como começar</h1>
          <p className="chalk mt-2 mb-7 max-w-[60ch] text-lg">Uma mesa de D&D 5e no navegador, para jogar à distância. O mestre conta a história; o site cuida do mapa, das contas e dos dados.</p>
          <Paper seed={71} className="p-6 pt-8 sm:p-8">
            <Tape className="-top-3 left-10 -rotate-2" />
            <Guide start="jogador" wide page />
          </Paper>
          <Paper seed={83} className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-6">
            <div className="min-w-0 flex-1 basis-72">
              <h2 className="text-[1.9rem] leading-tight text-pen">Experimente antes</h2>
              <p className="mt-1">Uma mesa de treino, só no seu navegador. Troque de lugar entre a mestra e dois jogadores e mexa em tudo: nada fica salvo.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Btn look="main" className="text-lg" onClick={() => go("/treino")}>
                Abrir a mesa de treino
              </Btn>
              <Btn onClick={() => go("/")}>{home}</Btn>
            </div>
          </Paper>
        </main>
        <footer className="chalk mt-10 max-w-3xl text-xs opacity-85">{SRD_ATTRIBUTION}</footer>
      </div>
    </div>
  );
}

export const Practice = () => <Demo name="Treino" onLeave={() => go("/comecar")} />;
