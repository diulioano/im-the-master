/**
 * O bilhete da vez, preso na tampa dos dados. Embaixo fica o que é da pessoa, no
 * alto o que é da mesa: a mira e o dano que vem depois dela ocupam este lugar.
 */
import { useMemo, useState } from "react";
import { Undo2 } from "lucide-react";
import { deathState } from "../../shared/life";
import { METERS_PER_TILE, formatMeters } from "../../shared/map";
import { metersApart } from "../../shared/aim";
import { magicOf } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { CONDITION_RULES } from "../../shared/rules";
import type { ConditionId } from "../../shared/srd";
import type { TokenView } from "../../shared/view";
import { Btn, Cutout, InkIcon, Paper } from "../ui/kit";
import { FollowRow, type Follow } from "./Attacks";
import { ConditionTags } from "./Conditions";
import { useDeathRoll } from "./Death";
import { Economy } from "./Economy";
import { EndFocus } from "./Focus";
import { Spend } from "./Inspiration";
import { insideOf, nextUp, rowsOf, speedOf } from "./hand";
import { CloseX } from "./Notices";
import { useTable } from "./ctx";

/** Um quadradinho por quadrado do mapa: cheio dá para andar, riscado já foi. */
function Paces({ walked, total }: { walked: number; total: number }) {
  const [n, used] = [Math.round(total / METERS_PER_TILE), Math.round(walked / METERS_PER_TILE)];
  const all = Math.max(n, used);
  // Dragão em disparada: seriam 32 quadradinhos. O número ao lado já diz.
  if (all > 24) return null;
  return (
    <span aria-hidden className="flex">
      {Array.from({ length: all }, (_, i) => (
        <i key={i} className="pace" data-used={i < used || undefined} data-over={i >= n || undefined} data-tight={all > 8 || undefined} />
      ))}
    </span>
  );
}

type Props = {
  token: TokenView;
  /** Usou a ação para correr: nesta vez, o dobro. */
  dash: boolean;
  setDash: (on: boolean) => void;
  follow: Follow | null;
  dropFollow: () => void;
  slim: boolean;
  /** Celular deitado: tudo numa linha só. */
  low: boolean;
};

export function TurnCard({ token: t, dash, setDash, follow, dropFollow, slim, low }: Props) {
  const { view, gm, run, passTurn } = useTable();
  const mine = !gm || t.mine === true;
  const sheet = view.sheets.find((s) => s.id === t.charId);
  const base = speedOf(view, t) ?? 0;
  const speed = base * (dash ? 2 : 1);
  const walked = view.turn?.walk?.meters ?? 0;
  const left = speed - walked;
  const held = view.table.locked && !gm;
  const next = nextUp(view);
  const dying = sheet?.death !== undefined && deathState(sheet.death) === "caido";
  /** Já rolou nesta vez (o bilhete é outro a cada vez): um segundo clique não pode custar uma falha. */
  const [saved, setSaved] = useState(false);

  const pass = (
    <span className={`flex shrink-0 flex-col items-center justify-center ${slim ? "" : "min-w-[118px]"}`}>
      <Btn small look={dying && !saved ? "plain" : "main"} onClick={passTurn} title={`Passar a vez${next ? ` para ${next.name}` : ""} (${gm ? "N" : "N, duas vezes"})`} className="whitespace-nowrap">
        Passar a vez
      </Btn>
      {!slim && next && <span className="mt-1 max-w-[118px] truncate text-xs text-graphite">depois: {next.name}</span>}
    </span>
  );
  const steps = !t.down && base > 0 && (
    <span className="flex shrink-0 items-center gap-1.5">
      <Btn small icon disabled={!walked || held} onClick={() => void run({ t: "peca.voltar", tokenId: t.id })} title="Voltar a peça para onde a vez começou" aria-label="Voltar para onde a vez começou">
        <Undo2 size={16} strokeWidth={2.6} />
      </Btn>
      <Btn small aria-pressed={dash} disabled={held} onClick={() => setDash(!dash)} title={`Disparada: gasta a ação e anda ${formatMeters(base * 2)} nesta vez`} aria-label="Disparada" className="!px-2">
        <InkIcon name="bota" size={17} /> <span className={slim ? "sr-only" : ""}>Disparada</span>
      </Btn>
    </span>
  );
  const marks = !t.down && <Economy token={t} />;
  const star = sheet && <Spend sheetId={sheet.id} bare />;
  const pace = t.down ? (
    <span className="text-sm font-semibold text-red">no chão</span>
  ) : held ? (
    <span className="text-sm text-graphite">movimento travado</span>
  ) : base > 0 ? (
    <span className={`flex ${slim ? "flex-col gap-0.5" : "items-center gap-2"}`} role="img" aria-label={left >= 0 ? `Ainda anda ${formatMeters(left)} de ${formatMeters(speed)}` : `Passou ${formatMeters(-left)} do deslocamento`}>
      <Paces walked={walked} total={speed} />
      <span className={`text-sm leading-tight whitespace-nowrap ${left < 0 ? "font-semibold text-red" : "text-graphite"}`}>{left < 0 ? `passou ${formatMeters(-left)}` : !walked ? `anda ${formatMeters(speed)}` : left ? `ainda ${formatMeters(left)}` : "já andou tudo"}</span>
    </span>
  ) : null;
  const act = follow ? <FollowRow follow={follow} slim={slim} onDone={dropFollow} /> : dying ? <Dying sheetId={sheet!.id} ok={sheet!.death!.ok} fail={sheet!.death!.fail} saved={saved} onSaved={() => setSaved(true)} /> : t.down ? <span className="text-sm text-graphite">Sem sentidos nesta vez.</span> : <Strikes token={t} slim={slim} low={low} />;

  return (
    <Paper seed={91} className={`animate-drop-in pointer-events-auto w-full pb-3.5 ${low ? "max-w-[820px] px-2.5 pt-1.5" : `max-w-[690px] pt-2 ${slim ? "px-2.5" : "px-3.5"}`}`} role="region" aria-label={mine ? `Sua vez, com ${t.name}` : `Vez de ${t.name}`}>
      <span aria-hidden className="tray-pin left-5" />
      <span aria-hidden className="tray-pin right-5" />
      <div className={`flex items-center ${slim ? "gap-2" : "gap-3.5"}`}>
        <span className="grid shrink-0 place-items-center" style={{ minWidth: slim ? 34 : 52 }}>
          {t.doll ? <Cutout of={t.doll} h={slim ? 40 : 68} maxW={slim ? 36 : 58} down={t.down} /> : <Cutout look={t.look} h={slim ? 38 : 62} maxW={slim ? 38 : 60} down={t.down} />}
        </span>
        {low ? (
          <>
            {pace}
            <div className="min-w-0 flex-1 border-l-[1.4px] border-grid pl-2">{act}</div>
            {star}
            {steps}
          </>
        ) : (
          <div className="min-w-0 flex-1">
            <div className="flex min-h-9 items-center gap-3">
              {!slim && <h2 className="max-w-[170px] shrink-0 truncate text-[1.5rem] leading-none text-pen">{mine && !gm ? "Sua vez" : t.name}</h2>}
              {pace}
              <span className={slim ? "ml-auto flex gap-1.5" : "flex gap-1.5"}>
                {!slim && star}
                {steps}
              </span>
            </div>
            {!slim && <div className="mt-1.5">{act}</div>}
            {!slim && marks && <div className="-mb-1 -ml-1.5 mt-0.5">{marks}</div>}
          </div>
        )}
        {pass}
      </div>
      {slim && !low && <div className="mt-1.5 border-t-[1.4px] border-grid pt-1.5">{act}</div>}
      {slim && !low && marks && (
        <div className="-mb-1 mt-1 flex items-center justify-center gap-1">
          {marks}
          {star}
        </div>
      )}
    </Paper>
  );
}

/** Com o que atacar, a um clique. O alvo guardado aparece antes: rola nele, sem perguntar. */
function Strikes({ token, slim, low }: { token: TokenView; slim: boolean; low: boolean }) {
  const { view, attack, preview, targetOf, dropTarget, toSpells } = useTable();
  const [open, setOpen] = useState<ConditionId | null>(null);
  const sheet = view.sheets.find((s) => s.id === token.charId);
  const casts = sheet?.full && (magicOf(sheet.data) !== null || (sheet.data.spells?.length ?? 0) > 0);
  // O ataque de magia sem nome não rola dano nem gasta espaço: aqui, quem conjura vai à lista das suas magias.
  const rows = useMemo(() => rowsOf(view, token).filter((k) => !casts || k.name !== "Magia"), [view.sheets, token.id, token.monster, casts]);
  const zones = useMemo(() => view.zones.filter((z) => insideOf(view, z).some((t) => t.id === token.id)), [view.zones, view.map, view.tokens, token.id]);
  const to = targetOf(token.id);
  const told = open && token.conditions.includes(open) ? open : null;
  return (
    <>
    <div data-fade={slim || undefined} className={`flex items-center gap-1.5 ${slim ? `no-bar overflow-x-auto ${low ? "" : "-mx-2.5 pl-2.5"}` : "flex-wrap"}`} role="group" aria-label="Atacar">
      {zones.length > 0 && (
        <span className="shrink-0 text-sm whitespace-nowrap">
          dentro de <strong className="text-pen">{zones.map((z) => z.name).join(" e ")}</strong>
        </span>
      )}
      <ConditionTags of={token} open={told} setOpen={setOpen} />
      {!rows.length && !casts && <span className="text-sm text-graphite">Sem ataque na ficha.</span>}
      {to && (
        <span className="flex shrink-0 items-center text-sm whitespace-nowrap">
          em <strong className="marked mx-1 max-w-[120px] truncate px-1 text-pen">{to.name}</strong> {formatMeters(metersApart(token, to))}
          <CloseX onClick={() => dropTarget(token.id)} label="Trocar de alvo" />
        </span>
      )}
      {rows.map((k) => (
        <span key={k.name} className="shrink-0" onPointerEnter={(e) => e.pointerType === "mouse" && preview(k)} onPointerLeave={() => preview(null)}>
          <Btn small className="!gap-1.5 !px-2 whitespace-nowrap" title={k.hit !== undefined ? `Atacar com ${k.name}. ${k.damage ? `Dano ${k.damage}, ` : ""}${k.detail}` : `${k.name}: ${k.damage}, ${k.detail}`} onClick={() => attack(k, k.hit === undefined ? "dano" : "golpe")}>
            <InkIcon name={k.strike} size={18} /> {k.name} <strong className="tabular-nums">{k.hit !== undefined ? signed(k.hit) : k.damage}</strong>
          </Btn>
        </span>
      ))}
      {casts && (
        <Btn small className="shrink-0 !gap-1.5 !px-2 whitespace-nowrap" title="Abrir as magias na ficha" onClick={() => toSpells(token)}>
          <InkIcon name="magia" size={18} /> Magias
        </Btn>
      )}
    </div>
    {told && (
      <p className="mt-1.5 text-sm leading-snug">
        {CONDITION_RULES[told].text} {told === "concentrando" && <EndFocus token={token} />}
      </p>
    )}
    </>
  );
}

/** No chão, a vez é uma rolagem só. */
function Dying({ sheetId, ok, fail, saved, onSaved }: { sheetId: string; ok: number; fail: number; saved: boolean; onSaved: () => void }) {
  const [busy, roll] = useDeathRoll(sheetId);
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      {!saved && (
        <Btn small look="main" disabled={busy} onClick={() => void roll().then((done) => done && onSaved())}>
          Rolar contra a morte
        </Btn>
      )}
      <span className="text-sm">
        {saved && "Rolado nesta vez. "}
        {ok} {ok === 1 ? "sucesso" : "sucessos"}, {fail} {fail === 1 ? "falha" : "falhas"}
      </span>
    </span>
  );
}

/** Para a pessoa chegar na vez já sabendo o que vai fazer. */
export function NextUp({ onPlan }: { onPlan: (tokenId: string) => void }) {
  const { view, gm, selection } = useTable();
  const next = nextUp(view);
  if (gm || !next?.mine || view.you.role !== "jogador") return null;
  const now = view.tokens.find((t) => t.id === view.turn?.current);
  const plan = !next.down && !view.table.locked && !selection.some((t) => t.id === next.id);
  return (
    <p role="status" className="animate-drop-in pointer-events-auto bg-marker px-3 py-1 text-center font-hand font-semibold text-pen">
      Você é o próximo{now ? `, depois de ${now.name}` : ""}.{" "}
      {plan && (
        <button type="button" className="underline underline-offset-2" onClick={() => onPlan(next.id)}>
          Já marcar o caminho
        </button>
      )}
    </p>
  );
}
