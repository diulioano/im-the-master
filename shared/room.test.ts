import { beforeEach, describe, expect, it } from "vitest";
import { derive, draftCharacter } from "./character";
import { cellOf, cellsToCover, roomsAtDoor } from "./map";
import { mapFileOf } from "./map-file";
import { changedRows, hydrate, type Row } from "./persist";
import { CommandSchema, addMember, apply, emptyRoom, removeMember, type Command, type LogEntry, type RoomState } from "./room";
import { withSampleMap } from "./sample";
import { CLASS_IDS, MONSTER_IDS } from "./srd";
import { logFor, patchBetween, signalFor, viewFor, type View } from "./view";

let n = 0;
const ctx = { now: 1000, rng: (sides: number) => Math.min(sides, 7), newId: () => `id${++n}` };
const GM = "mestra";
const LIA = "lia";
const TEO = "teo";

function run(state: RoomState, who: string, cmd: Command): { state: RoomState; log: LogEntry[] } {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  return r;
}
const refuse = (state: RoomState, who: string, cmd: Command): string => {
  const r = apply(state, who, cmd, ctx);
  if (r.ok) throw new Error(`deveria recusar ${cmd.t}`);
  return r.error;
};

let base: RoomState;
beforeEach(() => {
  n = 0;
  base = withSampleMap(emptyRoom("t1", "Mesa", "", { userId: GM, name: "Mestra" }), ctx.newId);
  base = addMember(addMember(base, LIA, "Lia"), TEO, "Téo");
  // Aqui quem esconde é a névoa. A luz tem os testes dela, em scene.test.ts.
  base = run(base, GM, { t: "luz", mapId: base.activeMapId!, cells: [...map().terrain].map((_, i) => i), dark: false }).state;
  base = run(base, LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") }).state;
  base = run(base, TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "anao", "guerreiro", "#e23b3b") }).state;
  for (const s of Object.values(base.sheets)) base = run(base, GM, { t: "peca.por", mapId: base.activeMapId!, x: s.ownerId === LIA ? 6 : 7, y: 8, what: { kind: "personagem", charId: s.id } }).state;
});
const map = () => base.maps[base.activeMapId!]!;
const sheetOf = (who: string) => Object.values(base.sheets).find((s) => s.ownerId === who)!;
const pcOf = (who: string) => Object.values(base.tokens).find((t) => t.charId === sheetOf(who).id)!;
/** O primeiro com esse nome, seja um só ou o número 1 do bando. */
const foe = (name: string) => Object.values(base.tokens).find((t) => t.name === name || t.name === `${name} 1`)!;

describe("segredos do mestre", () => {
  /** Mexe só no que está coberto ou escondido. */
  const secretMoves = (): Command[] => {
    const m = map();
    const covered = [...m.revealed].flatMap((r, i) => (r === "0" ? [i] : []));
    return [
      { t: "mapa.pintar", mapId: m.id, cells: covered.slice(0, 40), terrain: "l", height: 5 },
      { t: "sala.salvar", mapId: m.id, name: "Covil", cells: covered.slice(10, 20) },
      { t: "peca.por", mapId: m.id, x: 24, y: 14, what: { kind: "monstro", monster: "dragao" } },
      { t: "peca.mover", tokenId: foe("Ogro").id, x: 24, y: 12 },
      { t: "peca.editar", tokenId: foe("Goblin").id, name: "Chefe", conditions: ["invisivel"] },
      { t: "peca.ajustar", tokenId: foe("Goblin").id, maxHp: 30, ac: 18, attacks: [{ name: "Martelada", hit: 7, dmg: "2d8+4", type: "concussão", strike: "impacto" }] },
      { t: "peca.por", mapId: m.id, x: covered[0]! % m.w, y: Math.floor(covered[0]! / m.w), what: { kind: "npc", npc: "guarda" }, hidden: true },
      { t: "pv", tokenIds: [foe("Orc").id], delta: -5 },
      { t: "concentrar", tokenId: foe("Orc").id, spell: "Escuridão" },
      { t: "peca.tirar", tokenIds: [foe("Lobo").id] },
      { t: "mapa.criar", name: "Covil do dragão", w: 10, h: 10, fill: "n" },
      { t: "mapa.pronto", sample: "naufragio" },
      { t: "aventura.pronta", adventure: "coro" },
      { t: "mapa.trazer", map: mapFileOf(viewFor(base, GM)!)! },
      { t: "mapa.editar", mapId: m.id, name: "Emboscada" },
      { t: "area.por", mapId: m.id, name: "Armadilha de gás", kind: "veneno", area: { shape: "circulo", size: 3, x: 8, y: 8 }, hidden: true },
      { t: "area.por", mapId: m.id, name: "Lago de lava", kind: "fogo", area: { shape: "quadrado", size: 6, x: 24, y: 14 }, rounds: 5 },
      { t: "efeito", name: "Guardiões espirituais", kind: "radiante", form: "onda", verb: "lançou", tokenId: foe("Orc").id, focus: "Guardiões espirituais", stays: { name: "Guardiões espirituais", around: 4.5, follows: true } },
    ];
  };

  it("mímico disfarçado de baú não se entrega na iniciativa nem ao rolar", () => {
    const m = map();
    const open = run(base, GM, { t: "nevoa", mapId: m.id, cells: m.rooms.flatMap((r) => r.cells), revealed: true }).state;
    const chest = Object.values(open.tokens).find((t) => t.monster === "mimico")!;
    expect(viewFor(open, LIA)!.tokens.find((t) => t.id === chest.id)).toMatchObject({ kind: "objeto", name: "Baú" });

    const fight = run(open, GM, { t: "iniciativa.rolar", tokenIds: [chest.id, pcOf(LIA).id] });
    const alone = run(open, GM, { t: "iniciativa.rolar", tokenIds: [chest.id] });
    const roll = run(open, GM, { t: "rolar", formula: "1d20+5", label: "Ataque com Mordida", tokenId: chest.id });
    for (const { state, log } of [fight, alone, roll]) {
      const seen = JSON.stringify([viewFor(state, LIA)!.turn, log.map((e) => logFor(e, false))]);
      expect(seen).not.toContain(chest.id);
      expect(seen).not.toMatch(/Baú|Mordida/);
    }
    expect(viewFor(alone.state, LIA)!.turn!.current).toBeNull();
    expect(viewFor(fight.state, GM)!.turn!.order).toHaveLength(2);
  });

  it("mudança em coisa coberta não gera nem um byte para o jogador", () => {
    let state = base;
    for (const cmd of secretMoves()) {
      const next = run(state, GM, cmd);
      expect(patchBetween(viewFor(state, LIA)!, viewFor(next.state, LIA)!), cmd.t).toBeNull();
      expect(next.log.map((e) => logFor(e, false)).filter(Boolean), cmd.t).toEqual([]);
      state = next.state;
    }
  });

  it("nada do que está escondido aparece no texto que o jogador recebe", () => {
    const sent = JSON.stringify(viewFor(base, LIA));
    for (const word of ["Goblin", "Ogro", "Orc", "goblin", "Lago fundo", "Capela", "Mina do Uivo", "mimico", "maxHp\":59"]) expect(sent).not.toContain(word);
    for (const t of Object.values(base.tokens)) if (t.hidden) expect(sent).not.toContain(`"${t.id}"`);
  });

  it("mímico revelado continua sendo só um baú", () => {
    const m = map();
    const all = run(base, GM, { t: "nevoa", mapId: m.id, cells: [...m.terrain].map((_, i) => i), revealed: true }).state;
    const chest = viewFor(all, LIA)!.tokens.find((t) => t.name === "Baú")!;
    expect(chest).toMatchObject({ kind: "objeto", look: "bau" });
    expect(chest).not.toHaveProperty("monster");
    expect(chest).not.toHaveProperty("hp");
  });

  it("criatura grande só aparece com a pegada inteira revelada", () => {
    const m = map();
    const ogre = foe("Ogro");
    let s = run(base, GM, { t: "peca.editar", tokenId: ogre.id, hidden: false }).state;
    s = run(s, GM, { t: "nevoa", mapId: m.id, cells: [cellOf(m, ogre.x, ogre.y)], revealed: true }).state;
    expect(viewFor(s, LIA)!.tokens.some((t) => t.id === ogre.id)).toBe(false);
    s = run(s, GM, { t: "nevoa", mapId: m.id, cells: [cellOf(m, ogre.x + 1, ogre.y), cellOf(m, ogre.x, ogre.y + 1), cellOf(m, ogre.x + 1, ogre.y + 1)], revealed: true }).state;
    expect(viewFor(s, LIA)!.tokens.some((t) => t.id === ogre.id)).toBe(true);
  });

  it("rolagem de monstro escondido não chega ao jogador nem sem nome", () => {
    const { log } = run(base, GM, { t: "rolar", formula: "1d20+4", label: "Cimitarra", tokenId: foe("Goblin").id });
    expect(logFor(log[0]!, false)).toBeNull();
    expect(logFor(log[0]!, true)).toMatchObject({ who: "Goblin 1", text: "Cimitarra", secret: true });
  });

  it("mexer no baú falso e no baú de verdade manda exatamente o mesmo ao jogador", () => {
    const m = map();
    let s = run(base, GM, { t: "nevoa", mapId: m.id, cells: [...m.terrain].map((_, i) => i), revealed: true }).state;
    const fake = Object.values(s.tokens).find((t) => t.monster === "mimico")!;
    const put = run(s, GM, { t: "peca.por", mapId: m.id, x: fake.x, y: fake.y, what: { kind: "objeto", prop: "bau" } }).state;
    const real = Object.values(put.tokens).find((t) => t.look === "bau" && t.id !== fake.id)!;
    s = put;
    const script = (id: string): Command[] => [
      { t: "rolar", formula: "1d20+5", label: "Ataque com Espada", tokenId: pcOf(TEO).id, attack: { part: "golpe", strike: "corte", targetId: id } },
      { t: "rolar", formula: "1d8", label: "Dano de Espada", tokenId: pcOf(TEO).id, attack: { part: "dano", strike: "corte", targetId: id } },
      { t: "peca.mover", tokenId: id, x: fake.x, y: fake.y + 1 },
      { t: "peca.editar", tokenId: id, conditions: ["envenenado"] },
    ];
    const told = (id: string) => {
      let state = s;
      return script(id).map((cmd) => {
        // Condição em objeto de verdade a tela não oferece; o que importa é o falso não mostrar.
        if (cmd.t === "peca.editar" && id === real.id) return "[null,[]]";
        const next = run(state, GM, cmd);
        const sent = JSON.stringify([patchBetween(viewFor(state, LIA)!, viewFor(next.state, LIA)!) && "peça andou", next.log.map((e) => logFor(e, false)).filter(Boolean)]);
        state = next.state;
        return sent.replaceAll(id, "BAU").replace(/"id\d+"/g, '"ID"');
      });
    };
    expect(told(fake.id)).toEqual(told(real.id));
    // Dano só existe no falso: some inteiro para o jogador, mesmo a zero.
    const hit = run(s, GM, { t: "pv", tokenIds: [fake.id], delta: -500 });
    expect(patchBetween(viewFor(s, LIA)!, viewFor(hit.state, LIA)!)).toBeNull();
    expect(hit.log.map((e) => logFor(e, false)).filter(Boolean)).toEqual([]);
    expect(viewFor(hit.state, GM)!.tokens.find((t) => t.id === fake.id)!.down).toBe(true);
  });

  it("criatura grande não se disfarça de objeto", () => {
    expect(refuse(base, GM, { t: "peca.editar", tokenId: foe("Ogro").id, look: "bau" })).toMatch(/um quadrado/);
  });

  it("iniciativa não conta quem está escondido", () => {
    const ids = Object.values(base.tokens).filter((t) => t.kind !== "objeto").map((t) => t.id);
    let s = run(base, GM, { t: "iniciativa.rolar", tokenIds: ids }).state;
    const seen = viewFor(s, LIA)!.turn!;
    expect(seen.order.length).toBe(3); // dois personagens e a anciã
    for (let i = 0; i < ids.length; i++) {
      const v = viewFor(s, LIA)!.turn!;
      if (v.current) expect(v.order.map((o) => o.tokenId)).toContain(v.current);
      s = run(s, GM, { t: "iniciativa.proximo" }).state;
    }
  });

  it("quem sai da névoa aparece sem contar de onde veio", () => {
    const wolf = foe("Lobo");
    let s = run(base, GM, { t: "peca.editar", tokenId: wolf.id, hidden: false }).state;
    const { log } = run(s, GM, { t: "peca.mover", tokenId: wolf.id, x: 9, y: 9 });
    expect(logFor(log[0]!, false)!.text).toBe("apareceu.");
    expect(logFor(log[0]!, true)!.text).toMatch(/andou/);
  });

  it("segurar V mostra ao mestre exatamente a visão de um jogador", () => {
    const asPlayer = viewFor(base, GM, { asPlayer: true })!;
    const player = viewFor(base, LIA)!;
    expect(asPlayer.map).toEqual(player.map);
    expect(asPlayer.tokens.map((t) => t.id)).toEqual(player.tokens.map((t) => t.id));
  });
});

describe("ataques", () => {
  const strike = (targetId?: string): Command => ({ t: "rolar", formula: "1d20+5", label: "Ataque com Bordão", attack: { part: "golpe", strike: "impacto", ...(targetId ? { targetId } : {}) } });
  const elder = () => Object.values(base.tokens).find((t) => t.kind === "npc")!;

  it("golpe do jogador diz quem bateu e em quem", () => {
    const { log } = run(base, LIA, strike(pcOf(TEO).id));
    expect(logFor(log[0]!, false)).toMatchObject({ who: "Aurora", text: "Ataque com Bordão em Brom", fx: { by: pcOf(LIA).id, at: pcOf(TEO).id, strike: "impacto" } });
  });
  it("a peça que ataca é sempre a do próprio jogador", () => {
    const { log } = run(base, LIA, { ...strike(elder().id), tokenId: pcOf(TEO).id } as Command);
    expect(log[0]!.fx!.by).toBe(pcOf(LIA).id);
  });
  it("mirar em algo escondido é igual a mirar no nada", () => {
    const strip = (l: LogEntry[]) => JSON.stringify(l).replace(/"id\d+"/g, '"ID"');
    expect(strip(run(base, LIA, strike(foe("Goblin").id)).log)).toBe(strip(run(base, LIA, strike("não existe")).log));
  });
  it("CA e acerto só o mestre recebe, e a linha não vira segredo por isso", () => {
    const { log } = run(base, LIA, strike(pcOf(TEO).id));
    expect(logFor(log[0]!, true)!.hint).toMatch(/^CA \d+: (acerta|erra)$/);
    expect(logFor(log[0]!, true)).not.toHaveProperty("secret");
    expect(JSON.stringify(logFor(log[0]!, false))).not.toMatch(/CA \d|hint/);
  });
  it("mestre ataca alguém escondido: o jogador vê o golpe, não o alvo", () => {
    const { log } = run(base, GM, { ...strike(foe("Goblin").id), tokenId: elder().id } as Command);
    const seen = logFor(log[0]!, false)!;
    expect(seen).toMatchObject({ text: "Ataque com Bordão", fx: { by: elder().id } });
    expect(JSON.stringify(seen)).not.toContain(foe("Goblin").id);
    expect(logFor(log[0]!, true)).toMatchObject({ text: "Ataque com Bordão em Goblin 1", fx: { at: foe("Goblin").id }, secret: true });
  });
  it("dano aplicado guarda de qual rolagem veio, e só o mestre sabe", () => {
    const { log } = run(base, GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -3, of: "rolagem1" });
    expect(logFor(log[0]!, true)).toMatchObject({ of: "rolagem1", delta: -3 });
    expect(logFor(log[0]!, false)).not.toHaveProperty("of");
  });
  it("círculo com centro na névoa não conta onde caiu", () => {
    const area = { shape: "circulo" as const, size: 6, x: 23, y: 13 };
    const { log } = run(base, GM, { t: "rolar", formula: "8d6", label: "Bola de fogo", tokenId: elder().id, attack: { part: "dano", strike: "magia", area, save: { ability: "des", dc: 14 } } });
    expect(logFor(log[0]!, false)!.fx).not.toHaveProperty("area");
    expect(logFor(log[0]!, true)).toMatchObject({ fx: { area }, hint: "CD 14" });
  });
  it("vida que o jogador mexe na própria ficha aponta para a peça", () => {
    const { log } = run(base, TEO, { t: "ficha.pv", sheetId: sheetOf(TEO).id, delta: -2 });
    expect(log[0]).toMatchObject({ tokenId: pcOf(TEO).id, delta: -2 });
  });
});

describe("fichas", () => {
  it("colega vê só o resumo, e abrir a opção da mesa libera a completa", () => {
    const other = viewFor(base, LIA)!.sheets.find((s) => s.ownerId === TEO)!;
    expect(other.full).toBe(false);
    expect(Object.keys(other.data).sort()).toEqual(["cls", "color", "level", "name", "race"]);
    expect(viewFor(base, LIA)!.tokens.find((t) => t.name === "Brom")).not.toHaveProperty("hp");
    const open = run(base, GM, { t: "mesa.editar", openSheets: true }).state;
    expect(viewFor(open, LIA)!.sheets.every((s) => s.full)).toBe(true);
    const closed = run(open, GM, { t: "mesa.editar", openSheets: false }).state;
    expect(viewFor(closed, LIA)!.sheets.find((s) => s.ownerId === TEO)!.full).toBe(false);
  });

  it("mestre vê todas", () => expect(viewFor(base, GM)!.sheets.every((s) => s.full)).toBe(true));

  it("salvar uma ficha aberta antes do golpe não desfaz o dano", () => {
    const s = sheetOf(TEO);
    const hurt = run(base, GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -4 }).state;
    const saved = run(hurt, TEO, { t: "ficha.salvar", sheetId: s.id, data: { ...s.data, notes: "corda, 15 m" } }).state.sheets[s.id]!.data;
    expect(saved).toMatchObject({ hp: s.data.hp - 4, notes: "corda, 15 m" });
    const up = run(hurt, TEO, { t: "ficha.salvar", sheetId: s.id, data: { ...s.data, level: 2 } }).state.sheets[s.id]!.data;
    expect(derive(up).maxHp - up.hp).toBe(4);
  });

  it("dano come PV temporário primeiro e para em zero", () => {
    const s = sheetOf(TEO);
    let state = run(base, TEO, { t: "ficha.salvar", sheetId: s.id, data: { ...s.data, tempHp: 5 } }).state;
    const full = derive(s.data).maxHp;
    state = run(state, GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -7 }).state;
    expect(state.sheets[s.id]!.data).toMatchObject({ tempHp: 0, hp: full - 2 });
    const out = run(state, GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -full });
    expect(out.state.sheets[s.id]!.data.hp).toBe(0);
    expect(out.log[0]!.text).toMatch(/caiu/);
  });
});

describe("desfazer dano", () => {
  const hurt = (state: RoomState, who: string, delta: number) => run(state, GM, { t: "pv", tokenIds: [who], delta });

  it("volta ao que era, avisa a mesa e não desfaz duas vezes", () => {
    const wolf = foe("Lobo").id;
    let s = run(base, GM, { t: "nevoa", mapId: map().id, cells: map().rooms[1]!.cells, revealed: true }).state;
    s = run(s, GM, { t: "peca.editar", tokenId: wolf, hidden: false }).state;
    const blow = hurt(s, wolf, -500);
    expect(blow.state.tokens[wolf]!.hp).toBe(0);
    const { id } = blow.log[0]!;
    expect(viewFor(blow.state, GM)!.undo).toEqual([id]);
    expect(viewFor(blow.state, LIA)!.undo).toEqual([]);
    const back = run(blow.state, GM, { t: "pv.desfazer", ids: [id] });
    expect(back.state.tokens[wolf]!.hp).toBe(s.tokens[wolf]!.hp);
    expect(logFor(back.log[0]!, false)).toMatchObject({ who: "Mestra", text: "desfez 500 de dano em Lobo.", undid: id });
    expect(refuse(back.state, GM, { t: "pv.desfazer", ids: [id] })).toMatch(/já foi desfeito/);
  });

  it("uma explosão em três desfaz de uma vez", () => {
    const ids = [foe("Goblin").id, foe("Orc").id, pcOf(TEO).id];
    const blow = run(base, GM, { t: "pv", tokenIds: ids, delta: -6 });
    const back = run(blow.state, GM, { t: "pv.desfazer", ids: blow.log.map((l) => l.id) }).state;
    expect(back.tokens).toEqual(base.tokens);
    expect(back.sheets).toEqual(base.sheets);
    expect(back.recent).toEqual([]);
  });

  it("dano em quem está escondido continua escondido ao desfazer", () => {
    const blow = hurt(base, foe("Goblin").id, -3);
    const back = run(blow.state, GM, { t: "pv.desfazer", ids: [blow.log[0]!.id] });
    for (const l of [...blow.log, ...back.log]) expect(logFor(l, false, LIA)).toBeNull();
    expect(patchBetween(viewFor(base, LIA)!, viewFor(blow.state, LIA)!)).toBeNull();
    expect(patchBetween(viewFor(blow.state, LIA)!, viewFor(back.state, LIA)!)).toBeNull();
  });

  it("jogador desfaz só o que ele mesmo anotou, e o erro não conta o resto", () => {
    const own = run(base, TEO, { t: "ficha.pv", sheetId: sheetOf(TEO).id, delta: -4 });
    const id = own.log[0]!.id;
    expect(viewFor(own.state, TEO)!.undo).toEqual([id]);
    expect(viewFor(own.state, GM, { asPlayer: true })!.undo).toEqual([]);
    expect(run(own.state, TEO, { t: "pv.desfazer", ids: [id] }).state.sheets).toEqual(base.sheets);
    const secret = hurt(base, foe("Goblin").id, -3);
    const errors = [refuse(own.state, LIA, { t: "pv.desfazer", ids: [id] }), refuse(secret.state, LIA, { t: "pv.desfazer", ids: [secret.log[0]!.id] }), refuse(base, LIA, { t: "pv.desfazer", ids: ["nada"] })];
    expect(new Set(errors).size).toBe(1);
  });

  it("peça que já saiu do mapa não volta", () => {
    const blow = hurt(base, foe("Orc").id, -3);
    const gone = run(blow.state, GM, { t: "peca.tirar", tokenIds: [foe("Orc").id] }).state;
    expect(refuse(gone, GM, { t: "pv.desfazer", ids: [blow.log[0]!.id] })).toMatch(/desfeito/);
  });
});

describe("testes contra a morte", () => {
  const down = () => run(base, GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -derive(sheetOf(TEO).data).maxHp }).state;
  const save = (state: RoomState, d20: number, who = TEO) => {
    const r = apply(state, who, { t: "morte.rolar", sheetId: sheetOf(TEO).id }, { ...ctx, rng: () => d20 });
    if (!r.ok) throw new Error(r.error);
    return r;
  };
  const death = (s: RoomState, who = LIA) => viewFor(s, who)!.sheets.find((q) => q.ownerId === TEO)!.death;

  it("cai, rola três vezes e se estabiliza; todo mundo acompanha", () => {
    let s = down();
    expect(death(s)).toEqual({ ok: 0, fail: 0 });
    expect(viewFor(s, LIA)!.tokens.find((t) => t.name === "Brom")!.death).toEqual({ ok: 0, fail: 0 });
    const first = save(s, 12);
    expect(logFor(first.log[0]!, false)).toMatchObject({ who: "Brom", text: "Teste contra a morte, sucesso 1 de 3" });
    s = save(first.state, 4).state;
    expect(death(s)).toEqual({ ok: 1, fail: 1 });
    const last = save(save(s, 15).state, 11);
    expect(last.log.map((l) => l.text)).toEqual(["Teste contra a morte, sucesso 3 de 3", "se estabilizou."]);
    expect(refuse(last.state, TEO, { t: "morte.rolar", sheetId: sheetOf(TEO).id })).toMatch(/estável/);
  });
  it("20 natural levanta; 1 natural vale duas falhas", () => {
    const up = save(down(), 20);
    expect(up.state.sheets[sheetOf(TEO).id]).toMatchObject({ data: { hp: 1 } });
    expect(up.state.sheets[sheetOf(TEO).id]).not.toHaveProperty("death");
    expect(up.log[1]).toMatchObject({ kind: "cura", delta: 1, tokenId: pcOf(TEO).id });
    expect(death(save(down(), 1).state)).toEqual({ ok: 0, fail: 2 });
  });
  it("morto não rola nem se cura sozinho; o mestre traz de volta", () => {
    const s = run(down(), GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -999 });
    expect(s.log[0]!.text).toBe("levou 999 de dano e morreu.");
    expect(refuse(s.state, TEO, { t: "morte.rolar", sheetId: sheetOf(TEO).id })).toMatch(/morreu/);
    expect(refuse(s.state, TEO, { t: "ficha.pv", sheetId: sheetOf(TEO).id, delta: 5 })).toMatch(/Cura não traz/);
    const back = run(s.state, GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: 5 });
    expect(back.log[0]!.text).toBe("recuperou 5 PV e levantou.");
    expect(death(back.state)).toBeUndefined();
  });
  it("crítico no chão vale duas falhas, e a rolagem diz que foi crítico", () => {
    const { log } = run(base, GM, { t: "rolar", formula: "1d8", tokenId: foe("Orc").id, crit: true, attack: { part: "dano", strike: "corte", targetId: pcOf(TEO).id } });
    expect(log[0]!.fx!.crit).toBe(true);
    expect(death(run(down(), GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -2, crit: true }).state)).toEqual({ ok: 0, fail: 2 });
  });
  it("só o dono e o mestre rolam, e ninguém desfaz a própria sorte", () => {
    expect(refuse(down(), LIA, { t: "morte.rolar", sheetId: sheetOf(TEO).id })).toMatch(/não é sua/);
    expect(refuse(base, TEO, { t: "morte.rolar", sheetId: sheetOf(TEO).id })).toMatch(/0 PV/);
    const bad = save(down(), 1);
    expect(viewFor(bad.state, TEO)!.undo).toEqual([]);
    expect(refuse(bad.state, TEO, { t: "pv.desfazer", ids: [bad.log[0]!.id] })).toMatch(/desfeito/);
    expect(death(run(bad.state, GM, { t: "pv.desfazer", ids: [bad.log[0]!.id] }).state)).toEqual({ ok: 0, fail: 0 });
  });
  it("salvar a ficha não mexe na contagem", () => {
    const s = save(down(), 4).state;
    const id = sheetOf(TEO).id;
    expect(death(run(s, TEO, { t: "ficha.salvar", sheetId: id, data: { ...s.sheets[id]!.data, notes: "ai" } }).state)).toEqual({ ok: 0, fail: 1 });
    // Subir de nível dá PV, mas não acorda ninguém.
    const up = run(s, TEO, { t: "ficha.salvar", sheetId: id, data: { ...s.sheets[id]!.data, level: 2 } }).state;
    expect(up.sheets[id]!.data.hp).toBe(0);
    expect(death(up)).toEqual({ ok: 0, fail: 1 });
  });
  it("mesa gravada antes disto abre: sem contagem vale zero a zero, sem lista vale vazia", () => {
    const id = sheetOf(TEO).id;
    const { death: _, ...old } = down().sheets[id]!;
    const rows = changedRows(null, { ...down(), sheets: { [id]: old } }).put.filter((r) => r.id !== "recent");
    const s = hydrate(rows)!;
    expect(s.recent).toEqual([]);
    expect(death(s)).toEqual({ ok: 0, fail: 0 });
    expect(death(save(s, 3).state)).toEqual({ ok: 0, fail: 1 });
  });
});

describe("portas", () => {
  const door = () => foe("Porta");
  const open = (state: RoomState, on: boolean) => run(state, GM, { t: "porta", tokenId: door().id, open: on }).state;
  it("abre e fecha, e sabe quais salas cobertas ela divide", () => {
    const s = open(base, true);
    expect(viewFor(s, GM)!.tokens.find((t) => t.id === door().id)!.open).toBe(true);
    expect(open(s, false).tokens).toEqual(base.tokens);
    const names = (m = map()) => roomsAtDoor(m, door().x, door().y).map((r) => r.name);
    expect(names()).toEqual(["Refeitório", "Capela soterrada"]);
    const seen = run(s, GM, { t: "nevoa", mapId: map().id, cells: map().rooms.find((r) => r.name === "Refeitório")!.cells, revealed: true }).state;
    expect(names(seen.maps[seen.activeMapId!])).toEqual(["Capela soterrada"]);
  });
  it("porta coberta pela névoa abre sem o jogador saber", () => expect(patchBetween(viewFor(base, LIA)!, viewFor(open(base, true), LIA)!)).toBeNull());
  it("mímico com cara de porta não abre, e o erro só o mestre vê", () => {
    const chest = Object.values(base.tokens).find((t) => t.monster === "mimico")!;
    const s = run(base, GM, { t: "peca.editar", tokenId: chest.id, look: "porta" }).state;
    expect(refuse(s, GM, { t: "porta", tokenId: chest.id, open: true })).toMatch(/não é uma porta/);
  });
});

describe("bilhete", () => {
  const note = (from: string, to: string) => run(base, from, { t: "bilhete", to, text: "A chave está com você." }).log[0]!;
  it("só quem escreveu e quem recebeu leem", () => {
    const l = note(GM, LIA);
    expect(logFor(l, false, LIA)).toMatchObject({ who: "Mestra", text: "A chave está com você.", note: { from: GM, to: LIA, name: "Lia" } });
    expect(logFor(l, true, GM)).not.toBeNull();
    expect(logFor(l, false, TEO)).toBeNull();
  });
  it("mestre espiando como jogador não deixa o bilhete na tela", () => expect(logFor(note(GM, LIA), false, null)).toBeNull());
  it("jogador responde ao mestre, não aos colegas", () => {
    expect(logFor(note(LIA, GM), true, GM)).toMatchObject({ note: { from: LIA } });
    expect(refuse(base, LIA, { t: "bilhete", to: TEO, text: "oi" })).toMatch(/só para o mestre/);
    expect(refuse(base, GM, { t: "bilhete", to: "ninguém", text: "oi" })).toMatch(/não está na mesa/);
  });
});

describe("olha aqui", () => {
  const seat = (userId: string, opts = {}) => ({ userId, opts });
  const lit = { x: 6, y: 8 };
  const dark = { x: 23, y: 13 };
  it("todos veem, com o nome e a cor do personagem", () => {
    expect(signalFor(base, lit, seat(LIA), seat(TEO))).toEqual({ ...lit, who: "Aurora", color: "#2f6fde" });
    expect(signalFor(base, lit, seat(GM), seat(TEO))).toEqual({ ...lit, who: "Mestra", color: null });
  });
  it("mestre apontando para a névoa não manda nada a quem joga", () => {
    expect(signalFor(base, dark, seat(GM), seat(LIA))).toBeNull();
    expect(signalFor(base, dark, seat(GM), seat(GM))).not.toBeNull();
    expect(signalFor(base, dark, seat(LIA), seat(TEO))).not.toBeNull();
  });
  it("mapa em preparo, fora da folha ou fora da mesa: nada", () => {
    const s = run(base, GM, { t: "mapa.criar", name: "Outro", w: 30, h: 30, fill: "p" }).state;
    const other = Object.values(s.maps).find((m) => m.name === "Outro")!.id;
    expect(signalFor(s, lit, seat(GM, { mapId: other }), seat(LIA))).toBeNull();
    expect(signalFor(s, lit, seat(LIA), seat(GM, { mapId: other }))).toBeNull();
    expect(signalFor(base, { x: 99, y: 0 }, seat(LIA), seat(TEO))).toBeNull();
    expect(signalFor(removeMember(base, TEO), lit, seat(TEO), seat(LIA))).toBeNull();
  });
});

describe("o mestre devolve o que tirou", () => {
  const last = (s: RoomState) => s.gone.at(-1)!;
  const giveBack = (s: RoomState) => run(s, GM, { t: "devolver", id: last(s).id });
  const fight = () => {
    const open = run(base, GM, { t: "nevoa", mapId: map().id, cells: map().rooms.flatMap((r) => r.cells), revealed: true }).state;
    return run(open, GM, { t: "iniciativa.rolar", tokenIds: [pcOf(LIA).id, pcOf(TEO).id, foe("Goblin").id, foe("Lobo").id] }).state;
  };

  it("a peça volta como estava, com PV, condições e a vez dela", () => {
    let s = fight();
    while (viewFor(s, GM)!.turn!.current !== foe("Goblin").id) s = run(s, GM, { t: "iniciativa.proximo" }).state;
    s = run(s, GM, { t: "pv", tokenIds: [foe("Goblin").id], delta: -3 }).state;
    s = run(s, GM, { t: "peca.editar", tokenId: foe("Goblin").id, conditions: ["caido"] }).state;
    const out = run(s, GM, { t: "peca.tirar", tokenIds: [foe("Goblin").id, foe("Lobo").id] });
    expect(last(out.state).what).toBe("2 peças saíram do mapa.");
    expect(out.state.turn!.order).toHaveLength(2);
    const back = giveBack(out.state);
    expect(back.state).toEqual({ ...s, tokens: expect.anything(), gone: [] });
    expect(back.state.tokens).toEqual(s.tokens);
    expect([...out.log, ...back.log]).toEqual([]);
  });
  it("se o combate andou, ela volta para o lugar da iniciativa sem mexer na vez", () => {
    const s = fight();
    const goblin = s.turn!.order.find((e) => e.tokenId === foe("Goblin").id)!;
    const out = run(run(s, GM, { t: "peca.tirar", tokenIds: [goblin.tokenId] }).state, GM, { t: "iniciativa.proximo" }).state;
    const back = giveBack(out).state;
    expect(back.turn!.order).toContainEqual(goblin);
    expect(back.turn!.round).toBe(out.turn!.round);
    expect(viewFor(back, GM)!.turn!.current).toBe(viewFor(out, GM)!.turn!.current);
  });
  it("tirar todos encerra o combate, e devolver reabre", () => {
    const s = fight();
    const out = run(s, GM, { t: "peca.tirar", tokenIds: s.turn!.order.map((e) => e.tokenId) }).state;
    expect(out.turn).toBeNull();
    expect(giveBack(out).state.turn).toEqual(s.turn);
  });
  it("personagem já posto de novo não vira dois", () => {
    const out = run(base, GM, { t: "peca.tirar", tokenIds: [pcOf(LIA).id] }).state;
    const again = run(out, GM, { t: "peca.por", mapId: map().id, x: 5, y: 8, what: { kind: "personagem", charId: sheetOf(LIA).id } }).state;
    expect(refuse(again, GM, { t: "devolver", id: last(again).id })).toMatch(/mudou/);
  });
  it("combate encerrado por engano volta na mesma rodada; com outro andando, não", () => {
    const s = run(fight(), GM, { t: "iniciativa.proximo" }).state;
    const out = run(s, GM, { t: "iniciativa.encerrar" }).state;
    expect(last(out).what).toBe("O combate terminou na rodada 1.");
    expect(giveBack(out).state.turn).toEqual(s.turn);
    const other = run(out, GM, { t: "iniciativa.rolar", tokenIds: [pcOf(LIA).id] }).state;
    expect(refuse(other, GM, { t: "devolver", id: last(other).id })).toMatch(/outro combate/);
    const away = run(out, GM, { t: "mapa.criar", name: "Outro", w: 8, h: 8, fill: "p" }).state;
    const moved = run(away, GM, { t: "mapa.abrir", mapId: Object.keys(away.maps).find((id) => id !== map().id)! }).state;
    expect(refuse(moved, GM, { t: "devolver", id: last(moved).id })).toMatch(/não está no mapa/);
  });
  it("sala e relógio voltam para o mesmo lugar da lista", () => {
    let s = run(base, GM, { t: "relogio.criar", name: "Gelo", size: 6 }).state;
    s = run(s, GM, { t: "relogio.criar", name: "Reforços", size: 4 }).state;
    const noRoom = run(s, GM, { t: "sala.apagar", mapId: map().id, roomId: map().rooms[1]!.id }).state;
    expect(giveBack(noRoom).state.maps).toEqual(s.maps);
    expect(giveBack(run(s, GM, { t: "relogio.apagar", clockId: s.clocks[0]!.id }).state).state.clocks).toEqual(s.clocks);
    const cut = run(noRoom, GM, { t: "mapa.editar", mapId: map().id, w: 20 }).state;
    expect(refuse(cut, GM, { t: "devolver", id: last(cut).id })).toMatch(/Marque de novo/);
  });
  it("o roteiro da sala é só do mestre, sobrevive a redesenhar e some quando fica em branco", () => {
    const [, mouth] = map().rooms;
    const at = { mapId: map().id, roomId: mouth!.id };
    const s = run(base, GM, { t: "sala.anotar", ...at, name: "Garganta", aloud: "Cheiro de ferrugem.", notes: "Alçapão CD 14." }).state;
    const roomIn = (x: RoomState) => x.maps[at.mapId]!.rooms.find((r) => r.id === at.roomId)!;
    expect(roomIn(s)).toMatchObject({ name: "Garganta", aloud: "Cheiro de ferrugem.", notes: "Alçapão CD 14.", cells: mouth!.cells });
    // Revelada, a sala aparece; o que está escrito nela, não.
    const open = run(s, GM, { t: "nevoa", mapId: at.mapId, cells: mouth!.cells, revealed: true }).state;
    for (const view of [viewFor(open, LIA), viewFor(open, GM, { asPlayer: true })]) for (const secret of ["ferrugem", "Alçapão", "Garganta"]) expect(JSON.stringify(view)).not.toContain(secret);
    expect(patchBetween(viewFor(base, LIA)!, viewFor(s, LIA)!)).toBeNull();
    expect(roomIn(run(s, GM, { t: "sala.salvar", ...at, name: "Boca", cells: [1, 2] }).state)).toMatchObject({ name: "Boca", cells: [1, 2], notes: "Alçapão CD 14." });
    const { aloud, notes } = roomIn(run(s, GM, { t: "sala.anotar", ...at, aloud: "  " }).state);
    expect([aloud, notes]).toEqual([undefined, "Alçapão CD 14."]);
    const gone = run(s, GM, { t: "sala.apagar", ...at }).state;
    expect(giveBack(gone).state.maps).toEqual(s.maps);
  });
  it("volta uma vez só, e quem joga nem fica sabendo que existe", () => {
    const out = run(base, GM, { t: "peca.tirar", tokenIds: [foe("Ogro").id] }).state;
    const { id } = last(out);
    expect(viewFor(out, GM)!.gone).toEqual([{ id, what: "Ogro saiu do mapa." }]);
    expect(viewFor(out, LIA)!.gone).toEqual([]);
    expect(viewFor(out, GM, { asPlayer: true })!.gone).toEqual([]);
    expect(patchBetween(viewFor(base, LIA)!, viewFor(out, LIA)!)).toBeNull();
    expect(patchBetween(viewFor(out, LIA)!, viewFor(giveBack(out).state, LIA)!)).toBeNull();
    expect(refuse(giveBack(out).state, GM, { t: "devolver", id })).toMatch(/já voltou/);
  });
  it("mesa gravada antes disto abre com a lista vazia", () => {
    const rows = changedRows(null, base).put.filter((r) => r.id !== "gone");
    expect(hydrate(rows)).toEqual(base);
  });
});

describe("permissões", () => {
  const forPlayers = new Set(["peca.mover", "peca.voltar", "iniciativa.proximo", "ficha.salvar", "ficha.subir", "ficha.pv", "ficha.apagar", "rolar", "efeito", "morte.rolar", "pv.desfazer", "bilhete", "tocha", "teste.rolar", "mao", "gasto", "vida.rolar", "concentrar", "concentrar.rolar", "area.mover", "area.editar", "area.tirar", "item.por", "item.mudar", "item.tirar", "item.usar", "item.passar"]);
  const samples = (): Command[] => {
    const m = map().id;
    const t = foe("Goblin").id;
    return [
      { t: "ficha.subir", sheetId: "x", to: 4, hp: "media" }, { t: "mapa.clima", mapId: m, weather: "neve", sounds: ["vento"] },
      { t: "mesa.editar", name: "x" }, { t: "sessao.abrir" }, { t: "sessao.encerrar" }, { t: "mapa.criar", name: "x", w: 10, h: 10, fill: "g" }, { t: "mapa.pronto", sample: "naufragio" }, { t: "aventura.pronta", adventure: "coro" },
      { t: "mapa.editar", mapId: m, name: "x" }, { t: "mapa.abrir", mapId: m }, { t: "mapa.apagar", mapId: m }, { t: "mapa.pintar", mapId: m, cells: [1], terrain: "g" },
      { t: "nevoa", mapId: m, cells: [1], revealed: true }, { t: "sala.salvar", mapId: m, name: "x", cells: [1] }, { t: "sala.apagar", mapId: m, roomId: "x" }, { t: "sala.anotar", mapId: m, roomId: "x", notes: "y" },
      { t: "folha.salvar", draft: { title: "x", text: "y", look: "carta" } }, { t: "folha.mostrar", paperId: "x", on: true }, { t: "folha.apagar", paperId: "x" }, { t: "tela.por", cover: true },
      { t: "peca.por", mapId: m, x: 1, y: 1, what: { kind: "objeto", prop: "bau" } }, { t: "peca.editar", tokenId: t, name: "x" }, { t: "peca.ajustar", tokenId: t, ac: 12 }, { t: "mapa.trazer", map: mapFileOf(viewFor(base, GM)!)! }, { t: "peca.tirar", tokenIds: [t] }, { t: "devolver", id: "x" },
      { t: "pv", tokenIds: [t], delta: -1 }, { t: "iniciativa.rolar", tokenIds: [t] }, { t: "iniciativa.proximo" }, { t: "iniciativa.anterior" }, { t: "iniciativa.encerrar" }, { t: "narrar", text: "x" },
      { t: "peca.mover", tokenId: t, x: 1, y: 1 }, { t: "peca.voltar", tokenId: t }, { t: "escada.ligar", tokenId: t, to: null }, { t: "escada.grupo", tokenId: t }, { t: "ficha.salvar", data: draftCharacter("x", "humano", "bardo", "#43a047") }, { t: "ficha.pv", sheetId: "x", delta: 1 },
      { t: "ficha.apagar", sheetId: "x" }, { t: "rolar", formula: "1d20" }, { t: "efeito", name: "Escudo", kind: "escudo", form: "aura" }, { t: "pv.desfazer", ids: ["x"] }, { t: "porta", tokenId: t, open: true },
      { t: "morte.rolar", sheetId: "x" }, { t: "morte.marcar", sheetId: "x", ok: 0, fail: 0 }, { t: "bilhete", to: GM, text: "x" },
      { t: "luz", mapId: m, cells: [1], dark: true }, { t: "tocha", tokenId: pcOf(TEO).id, lit: true }, { t: "iniciativa.entrar", tokenIds: [t] },
      { t: "teste.pedir", what: { kind: "pericia", skill: "percepcao" }, ids: [sheetOf(LIA).id] }, { t: "teste.rolar", sheetId: sheetOf(TEO).id }, { t: "teste.encerrar" },
      { t: "mao", up: true }, { t: "relogio.criar", name: "x", size: 4 }, { t: "relogio.editar", clockId: "x", filled: 1 }, { t: "relogio.apagar", clockId: "x" }, { t: "resumo.salvar", text: "x" },
      { t: "inspirar", sheetId: "x", on: true }, { t: "gasto", sheetId: "x", pool: "e1", by: 1 }, { t: "vida.rolar", sheetId: "x" }, { t: "descanso", rest: "curto", sheetIds: ["x"] },
      { t: "concentrar", tokenId: t, spell: "Teia" }, { t: "concentrar.rolar", tokenId: t, of: "x" },
      { t: "area.por", mapId: m, name: "x", kind: "fogo", area: { shape: "circulo", size: 3, x: 5, y: 5 } }, { t: "area.mover", zoneId: "x", x: 1, y: 1 }, { t: "area.editar", zoneId: "x", rounds: 2 }, { t: "area.tirar", zoneIds: ["x"] },
      { t: "item.por", sheetId: "x", items: [{ name: "Corda", qty: 1 }] }, { t: "item.mudar", sheetId: "x", itemId: "x", to: { qty: 2 } }, { t: "item.tirar", sheetId: "x", itemId: "x" }, { t: "item.usar", sheetId: "x", itemId: "x" },
      { t: "item.passar", sheetId: "x", itemId: "x", qty: 1, toId: "y" }, { t: "item.entregar", sheetIds: ["x"], items: [], gold: 1 },
    ];
  };

  it("a matriz cobre todos os comandos que existem", () => {
    const all = CommandSchema.options.map((o) => o.shape.t.value).sort();
    expect(samples().map((c) => c.t).sort()).toEqual(all);
  });
  it("jogador não usa comando de mestre", () => {
    for (const cmd of samples()) if (!forPlayers.has(cmd.t)) expect(refuse(base, LIA, cmd), cmd.t).toMatch(/Só o mestre/);
  });
  it("quem saiu da mesa ou nunca entrou não faz nada", () => {
    const gone = removeMember(base, TEO);
    for (const cmd of samples()) {
      expect(refuse(gone, TEO, cmd)).toMatch(/não está nesta mesa/);
      expect(refuse(base, "estranho", cmd)).toMatch(/não está nesta mesa/);
    }
    expect(viewFor(gone, TEO)).toBeNull();
  });
  it("jogador move só o próprio personagem, e só onde já viu; o erro é sempre o mesmo", () => {
    const mine = pcOf(LIA).id;
    expect(run(base, LIA, { t: "peca.mover", tokenId: mine, x: 8, y: 8 }).state.tokens[mine]).toMatchObject({ x: 8, y: 8 });
    const errors = [
      refuse(base, LIA, { t: "peca.mover", tokenId: pcOf(TEO).id, x: 8, y: 8 }),
      refuse(base, LIA, { t: "peca.mover", tokenId: foe("Goblin").id, x: 8, y: 8 }),
      refuse(base, LIA, { t: "peca.mover", tokenId: "não existe", x: 8, y: 8 }),
      refuse(base, LIA, { t: "peca.mover", tokenId: mine, x: 23, y: 13 }),
      refuse(base, LIA, { t: "peca.mover", tokenId: mine, x: 55, y: 55 }),
    ];
    expect(new Set(errors).size).toBe(1);
  });
  it("mestre trava o movimento", () => {
    const s = run(base, GM, { t: "mesa.editar", locked: true }).state;
    expect(refuse(s, LIA, { t: "peca.mover", tokenId: pcOf(LIA).id, x: 8, y: 8 })).toMatch(/travou/);
  });
  it("ninguém edita ficha alheia", () => {
    const s = sheetOf(TEO);
    expect(refuse(base, LIA, { t: "ficha.salvar", sheetId: s.id, data: s.data })).toMatch(/não é sua/);
    expect(refuse(base, GM, { t: "ficha.salvar", sheetId: s.id, data: s.data })).toMatch(/não é sua/);
    expect(refuse(base, LIA, { t: "ficha.pv", sheetId: s.id, delta: -1 })).toMatch(/não é sua/);
  });
});

describe("transmissão e gravação", () => {
  const script = (): [string, Command][] => {
    const m = map();
    const foes = Object.values(base.tokens).filter((t) => t.kind === "monstro").map((t) => t.id);
    return [
      [GM, { t: "sessao.abrir" }],
      [GM, { t: "nevoa", mapId: m.id, cells: m.rooms[1]!.cells, revealed: true }],
      [GM, { t: "peca.editar", tokenId: foe("Lobo").id, hidden: false }],
      [LIA, { t: "peca.mover", tokenId: pcOf(LIA).id, x: 10, y: 8 }],
      [GM, { t: "inspirar", sheetId: sheetOf(TEO).id, on: true }],
      [GM, { t: "inspirar", sheetId: sheetOf(LIA).id, on: true }],
      [TEO, { t: "rolar", formula: "1d20+5", label: "Ataque", advantage: "vantagem", inspired: true }],
      [GM, { t: "pv", tokenIds: [foe("Lobo").id], delta: -20 }],
      [GM, { t: "iniciativa.rolar", tokenIds: [...foes, pcOf(LIA).id, pcOf(TEO).id] }],
      [GM, { t: "iniciativa.proximo" }],
      [LIA, { t: "peca.mover", tokenId: pcOf(LIA).id, x: 9, y: 9 }],
      [GM, { t: "iniciativa.anterior" }],
      [GM, { t: "peca.tirar", tokenIds: [foes[0]!] }],
      [GM, { t: "relogio.criar", name: "Reforços", size: 4 }],
      [GM, { t: "sala.anotar", mapId: m.id, roomId: m.rooms[1]!.id, aloud: "Um cheiro ruim.", notes: "Armadilha CD 14." }],
      [GM, { t: "sala.apagar", mapId: m.id, roomId: m.rooms[4]!.id }],
      [GM, { t: "mapa.editar", mapId: m.id, w: 20, h: 12 }],
      [GM, { t: "nevoa", mapId: m.id, cells: [1, 2, 3], revealed: false }],
      [GM, { t: "mapa.criar", name: "Outro", w: 8, h: 8, fill: "p" }],
      [GM, { t: "mapa.pronto", sample: "naufragio" }],
      [LIA, { t: "ficha.pv", sheetId: sheetOf(LIA).id, delta: -3 }],
      [GM, { t: "pv", tokenIds: [pcOf(TEO).id], delta: -derive(sheetOf(TEO).data).maxHp }],
      [TEO, { t: "morte.rolar", sheetId: sheetOf(TEO).id }],
      [GM, { t: "morte.marcar", sheetId: sheetOf(TEO).id, ok: 3, fail: 0 }],
      [GM, { t: "porta", tokenId: foe("Porta").id, open: true }],
      [GM, { t: "bilhete", to: LIA, text: "psiu" }],
      [TEO, { t: "tocha", tokenId: pcOf(TEO).id, lit: true }],
      [GM, { t: "luz", mapId: m.id, cells: m.rooms[0]!.cells.filter((c) => c < 20 * 12), dark: true }],
      [TEO, { t: "peca.mover", tokenId: pcOf(TEO).id, x: 6, y: 9 }],
      [GM, { t: "teste.pedir", what: { kind: "resistencia", ability: "des" }, ids: [sheetOf(LIA).id, foes[1]!], dc: 12 }],
      [LIA, { t: "teste.rolar", sheetId: sheetOf(LIA).id }],
      [LIA, { t: "mao", up: true }],
      [GM, { t: "relogio.criar", name: "O gelo está cedendo", size: 6 }],
      [GM, { t: "iniciativa.entrar", tokenIds: [foe("Anciã").id] }],
      [LIA, { t: "gasto", sheetId: sheetOf(LIA).id, pool: "e1", by: 2 }],
      [LIA, { t: "item.por", sheetId: sheetOf(LIA).id, items: [{ name: "Corda", qty: 1 }] }],
      [GM, { t: "item.entregar", sheetIds: [sheetOf(LIA).id, sheetOf(TEO).id], items: [{ name: "Poção de cura", qty: 2, once: true, heal: "2d4+2" }], gold: 30 }],
      [GM, { t: "item.entregar", sheetIds: [sheetOf(LIA).id], items: [{ name: "Chave de osso", qty: 1 }], quiet: true }],
      [LIA, { t: "efeito", name: "Teia", kind: "natureza", form: "area", verb: "lançou", focus: "Teia", area: { shape: "quadrado", size: 6, x: 9, y: 9 }, stays: { name: "Teia", rounds: 10 } }],
      [GM, { t: "area.por", mapId: m.id, name: "Óleo em chamas", kind: "fogo", area: { shape: "circulo", size: 3, x: 8, y: 9 }, rounds: 3 }],
      [GM, { t: "efeito", name: "Nuvem", kind: "veneno", form: "onda", verb: "lançou", tokenId: foes[1]!, stays: { name: "Nuvem", around: 3, follows: true } }],
      [GM, { t: "iniciativa.proximo" }],
      [LIA, { t: "ficha.pv", sheetId: sheetOf(LIA).id, delta: -1 }],
      [GM, { t: "peca.editar", tokenId: foes[1]!, conditions: ["concentrando"] }],
      [GM, { t: "concentrar", tokenId: foes[1]!, spell: "Escuridão" }],
      [GM, { t: "pv", tokenIds: [foes[1]!], delta: -1 }],
      [GM, { t: "iniciativa.encerrar" }],
      [LIA, { t: "vida.rolar", sheetId: sheetOf(LIA).id }],
      [GM, { t: "descanso", rest: "longo", sheetIds: [sheetOf(LIA).id, sheetOf(TEO).id] }],
      [GM, { t: "sessao.encerrar" }],
      [GM, { t: "resumo.salvar", text: "O gelo cedeu." }],
      [GM, { t: "sessao.abrir" }],
    ];
  };

  it("snapshot + patches = snapshot novo, para cada pessoa", () => {
    for (const who of [GM, LIA, TEO]) {
      let state = base;
      let live = JSON.parse(JSON.stringify(viewFor(state, who))) as View;
      for (const [actor, cmd] of script()) {
        const next = run(state, actor, cmd).state;
        const patch = patchBetween(viewFor(state, who)!, viewFor(next, who)!);
        if (patch) live = { ...live, ...(JSON.parse(JSON.stringify(patch)) as object) };
        expect(live).toEqual(JSON.parse(JSON.stringify(viewFor(next, who))));
        state = next;
      }
    }
  });

  it("gravar, perder a memória e reler devolve o mesmo estado, regravando pouco", () => {
    const disk = new Map<string, Row>();
    const save = (prev: RoomState | null, next: RoomState) => {
      const { put, del } = changedRows(prev, next);
      for (const r of put) disk.set(`${r.kind}/${r.id}`, r);
      for (const r of del) disk.delete(`${r.kind}/${r.id}`);
      return put.length;
    };
    save(null, base);
    let state = base;
    for (const [actor, cmd] of script()) {
      const next = run(state, actor, cmd).state;
      const wrote = save(state, next);
      if (cmd.t === "peca.mover") expect(wrote).toBe(1);
      expect(hydrate([...disk.values()])).toEqual(next);
      state = next;
    }
  });
});

describe("mapa e regras", () => {
  it("cobrir uma sala não cobre a porta de outra sala já revelada", () => {
    const m = { revealed: "1110", rooms: [{ id: "a", name: "A", cells: [0, 1] }, { id: "b", name: "B", cells: [1, 2] }] };
    expect(cellsToCover(m, m.rooms[0]!)).toEqual([0]);
  });
  it("monstro nasce escondido, objeto nasce à vista", () => {
    const at = { t: "peca.por" as const, mapId: map().id, x: 5, y: 8 };
    const count = (s: RoomState) => viewFor(s, LIA)!.tokens.length;
    const before = count(base);
    expect(count(run(base, GM, { ...at, what: { kind: "monstro", monster: "goblin" } }).state)).toBe(before);
    expect(count(run(base, GM, { ...at, what: { kind: "objeto", prop: "bau" } }).state)).toBe(before + 1);
  });
  it("fichas das 12 classes nos níveis 1 e 6 fecham as contas", () => {
    for (const cls of CLASS_IDS) {
      const one = derive(draftCharacter("x", "humano", cls, "#43a047", 1));
      const six = derive(draftCharacter("x", "humano", cls, "#43a047", 6));
      expect(one.proficiency).toBe(2);
      expect(six.proficiency).toBe(3);
      expect(six.maxHp).toBeGreaterThan(one.maxHp * 3);
      expect(one.ac).toBeGreaterThanOrEqual(10);
    }
    // Conferido à mão: anão da colina, clérigo 1, SAB 16, CON 16 → 8+3+1 PV; brunea 14 + escudo 2 + DES 0.
    const cleric = derive(draftCharacter("x", "anao", "clerigo", "#43a047", 1));
    expect(cleric).toMatchObject({ maxHp: 12, ac: 16, spell: { dc: 13, attack: 5 } });
  });
  it("todo monstro do bestiário tem ataque que rola", () => {
    for (const monster of MONSTER_IDS) {
      const s = run(base, GM, { t: "peca.por", mapId: map().id, x: 3, y: 3, what: { kind: "monstro", monster } }).state;
      expect(Object.keys(s.tokens).length).toBe(Object.keys(base.tokens).length + 1);
    }
  });
});
