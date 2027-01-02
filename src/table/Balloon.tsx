import { forwardRef, useState } from "react";
import type { TokenView } from "../../shared/view";
import { Btn, Paper } from "../ui/kit";
import { useTable } from "./ctx";
import { isLamp } from "../../shared/light";
import { Torch } from "./Column";
import { Conditions } from "./Conditions";
import { Economy } from "./Economy";
import { HpBar, HpInput } from "./Sheet";
import { StairLink } from "./Stairs";
import { isStair } from "../../shared/srd";

/** Preso à porta, ao lampião ou à escada: um clique na peça, outro no botão. */
export const PropBalloon = forwardRef<HTMLDivElement, { prop: TokenView }>(function PropBalloon({ prop: t }, ref) {
  const { setDoor, run } = useTable();
  const out = t.lit === false;
  return (
    <div ref={ref} className="pointer-events-auto absolute top-0 left-0 z-20 will-change-transform" style={{ visibility: "hidden" }}>
      <Paper seed={93} className={isStair(t.look) ? "w-64 px-3 py-2.5" : "px-3 py-2.5"}>
        {isStair(t.look) ? (
          <StairLink t={t} />
        ) : isLamp(t.look) ? (
          <Btn small look="main" onClick={() => void run({ t: "tocha", tokenId: t.id, lit: out })}>
            {out ? "Acender" : "Apagar"}
          </Btn>
        ) : (
          <Btn small look="main" onClick={() => setDoor(t, !t.open)}>
            {t.open ? "Fechar" : "Abrir"}{t.look === "porta" ? " a porta" : ""}
          </Btn>
        )}
      </Paper>
    </div>
  );
});

/** Bilhete preso à peça: vida e condições sem tirar o olho do mapa. */
export const Balloon = forwardRef<HTMLDivElement>(function Balloon(_, ref) {
  const { selection, run, gm, view } = useTable();
  const [more, setMore] = useState(false);
  const alive = selection.filter((t) => t.kind !== "objeto" && t.hp !== undefined && (gm || t.mine));
  const [first] = alive;
  if (!first) return null;
  const hurt = (delta: number) => {
    if (gm) void run({ t: "pv", tokenIds: alive.map((t) => t.id), delta });
    else if (first.charId) void run({ t: "ficha.pv", sheetId: first.charId, delta });
  };
  return (
    <div ref={ref} className="pointer-events-auto absolute top-0 left-0 z-20 will-change-transform" style={{ visibility: "hidden" }}>
      <Paper seed={91} className="w-56 px-3 py-2.5">
        <p className="flex items-baseline justify-between gap-2">
          <span className="truncate font-hand font-semibold text-pen">{alive.length > 1 ? `${alive.length} peças` : first.name}</span>
          {alive.length === 1 && (
            <span className="shrink-0 font-semibold tabular-nums">
              {first.hp}/{first.maxHp}
            </span>
          )}
        </p>
        {alive.length === 1 && (
          <div className="my-1.5">
            <HpBar hp={first.hp!} maxHp={first.maxHp!} h={10} />
          </div>
        )}
        {!gm && alive.length === 1 && first.charId && <Torch t={first} />}
        <HpInput full key={alive.map((t) => t.id).join()} id="pv-rapido" onDelta={hurt} />
        {/* Na própria vez as três marcas estão no bilhete; aqui é a reação, que se gasta na vez dos outros. */}
        {alive.length === 1 && view.turn && view.turn.current !== first.id && view.turn.order.some((e) => e.tokenId === first.id) && (
          <div className="mt-1 -ml-1.5">
            <Economy token={first} only="reacao" />
          </div>
        )}
        {gm && (
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <button type="button" className="link text-sm" aria-expanded={more} onClick={() => setMore(!more)}>
              {more ? "Fechar condições" : "Condições"}
            </button>
            {alive.length === 1 && first.charId && <Torch short t={first} />}
          </div>
        )}
        {gm && more && (
          <div className="mt-1.5 max-h-40 overflow-y-auto">
            <Conditions tokens={alive} />
          </div>
        )}
      </Paper>
    </div>
  );
});
