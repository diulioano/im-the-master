import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { draftCharacter } from "./character";
import { countersOf, featuresOf } from "./classes";
import { FEATURE_TEXT } from "./classes.text";
import { parseFormula, rollFormula } from "./dice";
import {
  EFFECT_FORMS,
  EFFECT_KINDS,
  EFFECT_STYLE,
  featureAction,
  featureEffect,
  guessEffectKind,
  monsterAttackEffect,
  powerAction,
  powerEffect,
  spellEffect,
  traitAction,
  traitEffect,
  type EffectSpec,
} from "./effects";
import { poolsOf } from "./rest";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type RoomState } from "./room";
import { withSampleMap } from "./sample";
import spellsData from "./spells.gen.json";
import type { Spell } from "./spells";
import { CLASS_IDS, MONSTERS, MONSTER_IDS, RACES, RACE_IDS } from "./srd";
import { logFor } from "./view";

const SPELLS = spellsData as unknown as Spell[];
const KINDS = new Set<string>(EFFECT_KINDS);
const FORMS = new Set<string>(EFFECT_FORMS);

const readSrd = <T>(name: string): T => JSON.parse(readFileSync(new URL(`../public/srd/${name}.json`, import.meta.url), "utf8")) as T;

const assertSpec = (spec: EffectSpec, label: string) => {
  expect(KINDS.has(spec.kind), `${label}: tema inválido ${spec.kind}`).toBe(true);
  expect(FORMS.has(spec.form), `${label}: forma inválida ${spec.form}`).toBe(true);
  expect(EFFECT_STYLE[spec.kind].label.length, `${label}: sem rótulo`).toBeGreaterThan(0);
};

describe("catálogo de animações para toda a base SRD", () => {
  it("cobre todas as 319 magias de shared/spells.gen.json e public/srd/magias.json", () => {
    const raw = readSrd<{ index: string; school: { name: string }; range: string; attack_type?: string; damage?: { damage_type?: { name: string } }; heal_at_slot_level?: Record<string, string> }[]>("magias");
    expect(SPELLS.length).toBe(raw.length);
    expect(SPELLS.length).toBeGreaterThanOrEqual(319);

    const byId = new Map(SPELLS.map((s) => [s.id, s]));
    const kindsUsed = new Set<string>();
    const formsUsed = new Set<string>();

    for (const item of raw) {
      const s = byId.get(item.index);
      expect(s, `magia ausente em spells.gen.json: ${item.index}`).toBeDefined();
      const fx = spellEffect(s!);
      assertSpec(fx, s!.id);
      kindsUsed.add(fx.kind);
      formsUsed.add(fx.form);
    }

    // As 319 magias exercitam todas as 7 formas e quase todos os 19 temas (furia/musica vêm principalmente de habilidades/bardo).
    for (const form of EFFECT_FORMS) expect(formsUsed.has(form), `forma não usada por nenhuma magia: ${form}`).toBe(true);
    expect(kindsUsed.size).toBeGreaterThanOrEqual(16);
  });

  it("mapeia corretamente magias icônicas de todos os tipos", () => {
    const byId = (id: string) => SPELLS.find((s) => s.id === id)!;
    expect(spellEffect(byId("fireball"))).toMatchObject({ kind: "fogo", form: "area" });
    expect(spellEffect(byId("fire-bolt"))).toMatchObject({ kind: "fogo", form: "projetil" });
    expect(spellEffect(byId("magic-missile"))).toMatchObject({ kind: "energia", form: "projetil" });
    expect(spellEffect(byId("ray-of-frost"))).toMatchObject({ kind: "gelo", form: "raio" });
    expect(spellEffect(byId("shocking-grasp"))).toMatchObject({ kind: "raio", form: "toque" });
    expect(spellEffect(byId("lightning-bolt"))).toMatchObject({ kind: "raio", form: "area" });
    expect(spellEffect(byId("call-lightning"))).toMatchObject({ kind: "raio", form: "area" });
    expect(spellEffect(byId("sacred-flame"))).toMatchObject({ kind: "radiante", form: "queda" });
    expect(spellEffect(byId("blight"))).toMatchObject({ kind: "necrotico", form: "queda" });
    expect(spellEffect(byId("cure-wounds"))).toMatchObject({ kind: "cura", form: "toque", self: true });
    expect(spellEffect(byId("healing-word"))).toMatchObject({ kind: "cura", form: "raio", self: true });
    expect(spellEffect(byId("shield"))).toMatchObject({ kind: "escudo", form: "aura", instant: true });
    expect(spellEffect(byId("misty-step"))).toMatchObject({ kind: "portal", form: "aura", instant: true });
    expect(spellEffect(byId("thunderwave"))).toMatchObject({ kind: "trovao", form: "area" });
    expect(spellEffect(byId("acid-arrow"))).toMatchObject({ kind: "acido", form: "projetil" });
    expect(spellEffect(byId("vampiric-touch"))).toMatchObject({ kind: "necrotico", form: "toque" });
    expect(spellEffect(byId("vicious-mockery"))).toMatchObject({ kind: "psiquico", form: "raio" });
    expect(spellEffect(byId("entangle"))).toMatchObject({ kind: "natureza", form: "area" });
    expect(spellEffect(byId("invisibility"))).toMatchObject({ kind: "ilusao", form: "toque", self: true });
    expect(spellEffect(byId("detect-magic"))).toMatchObject({ kind: "visao", form: "onda", instant: true });
    expect(spellEffect(byId("polymorph"))).toMatchObject({ kind: "mutacao", form: "raio", self: true });
  });

  it("cobre todas as 407 características de public/srd/caracteristicas.json e todas de shared/classes.text.ts", () => {
    const raw = readSrd<{ index: string; name: string }[]>("caracteristicas");
    expect(raw.length).toBeGreaterThanOrEqual(400);
    for (const item of raw) assertSpec(featureEffect(item.index), `caracteristicas.json:${item.index}`);
    for (const key of Object.keys(FEATURE_TEXT)) assertSpec(featureEffect(key), `classes.text.ts:${key}`);

    // Confere efeitos distintos por classe.
    expect(featureEffect("rage")).toMatchObject({ kind: "furia", form: "aura", instant: true });
    expect(featureEffect("bardic-inspiration-d6")).toMatchObject({ kind: "musica", form: "raio", self: true });
    expect(featureEffect("channel-divinity-turn-undead")).toMatchObject({ kind: "radiante", form: "onda", instant: true });
    expect(featureEffect("dragon-ancestor-blue---lightning-damage")).toMatchObject({ kind: "raio", form: "aura" });
    expect(featureEffect("dragon-ancestor-white---cold-damage")).toMatchObject({ kind: "gelo", form: "aura" });
    expect(featureEffect("eldritch-invocation-devils-sight")).toMatchObject({ kind: "visao" });
  });

  it("cobre todos os 38 traços de public/srd/tracos.json e todos os traços de RACES", () => {
    const raw = readSrd<{ index: string; name: string }[]>("tracos");
    expect(raw.length).toBeGreaterThanOrEqual(38);
    for (const item of raw) assertSpec(traitEffect(item.index), `tracos.json:${item.index}`);
    for (const id of RACE_IDS) {
      for (const t of RACES[id].traits) assertSpec(traitEffect(t.name), `RACES.${id}:${t.name}`);
    }
    expect(traitEffect("draconic-ancestry-silver")).toMatchObject({ kind: "gelo", form: "aura" });
    expect(traitEffect("breath-weapon")).toMatchObject({ kind: "fogo", form: "area" });
    expect(traitEffect("Sopro")).toMatchObject({ kind: "fogo", form: "area" });
  });

  it("gera ações e fórmulas válidas para poderes, traços, características e contadores em todas as classes/raças/níveis", () => {
    const rng = () => 0.5;
    for (const cls of CLASS_IDS) {
      for (const race of RACE_IDS) {
        for (const level of [1, 3, 5, 11, 17, 20]) {
          const c = draftCharacter("Heroi", race, cls, "#2f6fde", level);
          for (const p of poolsOf(c)) {
            assertSpec(powerEffect(p.id, c.cls), `pool:${cls}:${race}:${level}:${p.id}`);
            const act = powerAction(c, p.id);
            if (act) {
              assertSpec(act.effect, `powerAction:${p.id}`);
              if (act.roll) {
                expect(parseFormula(act.roll.formula), `fórmula inválida em powerAction(${p.id}): ${act.roll.formula}`).not.toBeNull();
                expect(rollFormula(act.roll.formula, rng)).not.toBeNull();
              }
            }
          }
          for (const n of countersOf(c)) assertSpec(powerEffect(n.id, c.cls), `counter:${cls}:${n.id}`);
          for (const f of featuresOf(c)) {
            const act = featureAction(c, f.key);
            if (act) {
              assertSpec(act.effect, `featureAction:${f.key}`);
              if (act.roll) {
                expect(parseFormula(act.roll.formula), `fórmula inválida em featureAction(${f.key}): ${act.roll.formula}`).not.toBeNull();
                expect(rollFormula(act.roll.formula, rng)).not.toBeNull();
              }
            }
          }
          for (const t of RACES[race].traits) {
            const act = traitAction(c, t.name);
            if (act) {
              assertSpec(act.effect, `traitAction:${t.name}`);
              if (act.roll) {
                expect(parseFormula(act.roll.formula), `fórmula inválida em traitAction(${t.name}): ${act.roll.formula}`).not.toBeNull();
                expect(rollFormula(act.roll.formula, rng)).not.toBeNull();
              }
            }
          }
        }
      }
    }
  });

  it("cobre monstros do bestiário e inferência por nome para magias avulsas", () => {
    for (const id of MONSTER_IDS) {
      for (const a of MONSTERS[id].attacks) {
        const fx = monsterAttackEffect(a);
        if (fx) assertSpec(fx, `monster:${id}:${a.name}`);
      }
    }
    const breath = MONSTERS.dragao.attacks.find((a) => "area" in a)!;
    expect(monsterAttackEffect(breath)).toEqual({ kind: "gelo", form: "area" });
    expect(guessEffectKind("Bola de fogo")).toBe("fogo");
    expect(guessEffectKind("Cone de frio")).toBe("gelo");
    expect(guessEffectKind("Relâmpago")).toBe("raio");
    expect(guessEffectKind("Palavra curativa")).toBe("cura");
    expect(guessEffectKind("Escudo arcano")).toBe("escudo");
    expect(guessEffectKind("Algo desconhecido")).toBe("energia");
  });
});

describe("protocolo e visibilidade de efeito e rolagens temáticas", () => {
  const GM = "gm";
  const LIA = "lia";
  const TEO = "teo";
  let seq = 0;
  const ctx = () => ({ now: 1_700_000_000_000 + seq * 1000, rng: () => 0.5, newId: () => `id_${++seq}` });
  const run = (s: RoomState, by: string, cmd: Command) => {
    const parsed = CommandSchema.parse(cmd);
    const r = apply(s, by, parsed, ctx());
    if (!r.ok) throw new Error(r.error);
    return r;
  };
  const setup = () => {
    seq = 0;
    let s = withSampleMap(emptyRoom("r", "Mesa", "Aventura", { userId: GM, name: "Mestra" }), ctx().newId);
    s = addMember(s, LIA, "Lia");
    s = addMember(s, TEO, "Téo");
    s = run(s, GM, { t: "sessao.abrir" }).state;
    s = run(s, LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde", 3) }).state;
    s = run(s, TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "anao", "guerreiro", "#e23b3b", 3) }).state;
    const mapId = s.activeMapId!;
    const liaSheet = Object.values(s.sheets).find((q) => q.ownerId === LIA)!;
    const teoSheet = Object.values(s.sheets).find((q) => q.ownerId === TEO)!;
    s = run(s, GM, { t: "peca.por", mapId, x: 8, y: 7, what: { kind: "personagem", charId: liaSheet.id } }).state;
    s = run(s, GM, { t: "peca.por", mapId, x: 9, y: 7, what: { kind: "personagem", charId: teoSheet.id } }).state;
    // Revela e ilumina a sala de teste e põe um goblin visível e outro escondido.
    const map = s.maps[mapId]!;
    const open = Array.from({ length: 6 * 6 }, (_, i) => (6 + Math.floor(i / 6)) * map.w + (6 + (i % 6)));
    s = run(s, GM, { t: "nevoa", mapId, cells: open, revealed: true }).state;
    s = run(s, GM, { t: "luz", mapId, cells: open, dark: false }).state;
    s = run(s, GM, { t: "peca.por", mapId, x: 10, y: 7, what: { kind: "monstro", monster: "goblin" } }).state;
    const g1 = Object.values(s.tokens).find((t) => t.monster === "goblin" && t.x === 10 && t.y === 7)!;
    s = run(s, GM, { t: "peca.editar", tokenId: g1.id, hidden: false }).state;
    s = run(s, GM, { t: "peca.por", mapId, x: 10, y: 8, what: { kind: "monstro", monster: "goblin" } }).state;
    const g2 = Object.values(s.tokens).find((t) => t.monster === "goblin" && t.x === 10 && t.y === 8)!;
    const aurora = Object.values(s.tokens).find((t) => t.charId === liaSheet.id)!;
    const brom = Object.values(s.tokens).find((t) => t.charId === teoSheet.id)!;
    return { s, aurora, brom, g1, g2 };
  };

  it("dispara efeito sem rolagem com tema e forma e impede jogador de falsificar peça alheia", () => {
    const { s, aurora, brom } = setup();
    const { log } = run(s, LIA, { t: "efeito", name: "Escudo", kind: "escudo", form: "aura", tokenId: brom.id, targetId: aurora.id, verb: "lançou" });
    expect(log).toHaveLength(1);
    const line = log[0]!;
    expect(line.who).toBe("Aurora");
    expect(line.text).toBe("lançou Escudo.");
    expect(line.fx).toEqual({ part: "efeito", strike: "magia", kind: "escudo", form: "aura", by: aurora.id, at: aurora.id });
    expect(logFor(line, false, TEO)?.fx).toEqual(line.fx);
  });

  it("não vaza lançador escondido, alvo escondido, CD de resistência nem área na névoa", () => {
    const { s, aurora, g1, g2 } = setup();
    // 1. Monstro escondido usando efeito: só o mestre vê.
    const hiddenCast = run(s, GM, { t: "efeito", name: "Invisibilidade", kind: "ilusao", form: "aura", tokenId: g2.id, verb: "lançou" }).log[0]!;
    expect(logFor(hiddenCast, false, LIA)).toBeNull();
    expect(logFor(hiddenCast, true, GM)?.fx?.kind).toBe("ilusao");

    // 2. Monstro visível usando efeito num alvo escondido + CD: jogador não vê o alvo nem a CD.
    const partial = run(s, GM, { t: "efeito", name: "Bênção", kind: "radiante", form: "raio", tokenId: g1.id, targetId: g2.id, save: { ability: "sab", dc: 14 }, verb: "lançou" }).log[0]!;
    const playerView = logFor(partial, false, LIA)!;
    const gmView = logFor(partial, true, GM)!;
    expect(playerView.text).not.toContain(g2.name);
    expect(playerView.fx?.at).toBeUndefined();
    expect(playerView.hint).toBeUndefined();
    expect(gmView.text).toContain(g2.name);
    expect(gmView.fx?.at).toBe(g2.id);
    expect(gmView.hint).toBe("CD 14");

    // 3. Círculo com centro na névoa: jogador não recebe as coordenadas da área.
    const fogArea = run(s, GM, { t: "efeito", name: "Teia", kind: "natureza", form: "area", tokenId: aurora.id, area: { shape: "circulo", size: 6, x: 25, y: 15 }, verb: "lançou" }).log[0]!;
    expect(logFor(fogArea, false, LIA)?.fx?.area).toBeUndefined();
    expect(logFor(fogArea, true, GM)?.fx?.area).toEqual({ shape: "circulo", size: 6, x: 25, y: 15 });
  });

  it("permite cura em si mesmo e preserva kind/form/cast em rolagens de dano e cura", () => {
    const { s, aurora, g1 } = setup();
    const heal = run(s, LIA, {
      t: "rolar",
      formula: "1d8+3",
      label: "Cura de Curar ferimentos",
      attack: { part: "cura", strike: "magia", kind: "cura", form: "toque", targetId: aurora.id },
    }).log[0]!;
    expect(heal.text).toBe("Cura de Curar ferimentos");
    expect(heal.fx).toEqual({ part: "cura", strike: "magia", kind: "cura", form: "toque", by: aurora.id, at: aurora.id });

    const direct = run(s, LIA, {
      t: "rolar",
      formula: "1d8",
      label: "Dano de Chama sagrada",
      attack: { part: "dano", strike: "magia", kind: "radiante", form: "queda", cast: true, targetId: g1.id, save: { ability: "des", dc: 13 } },
    }).log[0]!;
    expect(direct.text).toContain("resistência de Destreza");
    expect(direct.fx).toMatchObject({ part: "dano", kind: "radiante", form: "queda", cast: true, by: aurora.id, at: g1.id });
    expect(logFor(direct, false, LIA)?.hint).toBeUndefined();
    expect(logFor(direct, true, GM)?.hint).toBe("CD 13");
  });
});
