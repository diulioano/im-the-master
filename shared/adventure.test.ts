/** A aventura pronta passa pela mesma conferência dos mapas prontos, e ainda precisa fechar como história. */
import { describe, expect, it } from "vitest";
import { adventureInfo, withAdventure } from "./adventure";
import { ADVENTURE_SCRIPTS } from "./adventure.text";
import { closedDoors } from "./aim";
import { FOG, TERRAINS, cellOf, isHazard, type Terrain } from "./map";
import { OWN_MONSTER_IDS } from "./own";
import { DraftSchema, PAPERS_MAX } from "./papers";
import { CommandSchema, apply, emptyRoom, type RoomState } from "./room";
import { withEverySample } from "./sample";
import { NPC_IDS, PROP_IDS, isCoastProp, monsterOf } from "./srd";
import { viewFor } from "./view";
import { pathsFrom, type Walker } from "./walk";

const ids = () => {
  let n = 0;
  return () => `id${++n}`;
};
const empty = () => emptyRoom("t", "Mesa", "", { userId: "g", name: "G" });
const NEW_GROUND = [..."$,|<>{}'ãéõúçâêá"] as Terrain[];
const NEW_FOLK = NPC_IDS.slice(NPC_IDS.indexOf("mestraobras"));

// A Casa do Penhor é conferida em sample.test.ts.
describe.each(["coro"] as const)("aventura pronta: %s", (id) => {
  const state = withAdventure(empty(), ids(), id);
  const maps = Object.values(state.maps);
  const tokens = Object.values(state.tokens);

  it("traz os mapas na ordem e abre o primeiro", () => {
    expect(maps.map((m) => m.name)).toEqual(adventureInfo(id).maps);
    expect(state.activeMapId).toBe(maps[0]!.id);
  });
  it("usa todo terreno, objeto, monstro e pessoa que nasceu com ela", () => {
    const ground = new Set(maps.flatMap((m) => [...m.terrain]));
    expect(NEW_GROUND.filter((t) => !ground.has(t))).toEqual([]);
    const looks = new Set(tokens.map((t) => t.look as string));
    expect(PROP_IDS.filter((p) => isCoastProp(p) && !looks.has(p))).toEqual([]);
    expect(NEW_FOLK).toHaveLength(26);
    expect(NEW_FOLK.filter((n) => !looks.has(n))).toEqual([]);
    const foes = new Set(tokens.map((t) => t.monster as string));
    expect(OWN_MONSTER_IDS.filter((m) => !foes.has(m))).toEqual([]);
  });
  it("folhas valem como folha, nascem guardadas, e o relógio nasce escondido", () => {
    const papers = Object.values(state.papers);
    expect(papers).toHaveLength(adventureInfo(id).leaves);
    for (const p of papers) {
      expect(DraftSchema.safeParse(p).success, p.title).toBe(true);
      expect(p.shown, p.title).toBeUndefined();
    }
    expect(state.clocks).toMatchObject([{ filled: 0, hidden: true }]);
  });
  it("nenhum roteiro sobra, e nenhuma sala repete nome", () => {
    const names = maps.flatMap((m) => m.rooms.map((r) => r.name));
    expect(new Set(names).size).toBe(names.length);
    expect(Object.keys(ADVENTURE_SCRIPTS).sort()).toEqual([...names].sort());
  });
  it("quem joga não recebe guia, folha, relógio nem o nome dos outros mapas", () => {
    const view = viewFor({ ...state, members: { ...state.members, lia: { userId: "lia", name: "Lia", role: "jogador" } } }, "lia")!;
    const seen = JSON.stringify(view);
    for (const m of maps) expect(seen).not.toContain(m.name);
    for (const p of Object.values(state.papers)) expect(seen).not.toContain(p.title);
    for (const c of state.clocks) expect(seen).not.toContain(c.name);
  });

  describe.each(maps.map((m) => [m.name, m] as const))("%s", (_, map) => {
    const here = tokens.filter((t) => t.mapId === map.id);
    it("camadas do tamanho do mapa, só terreno que existe, e nada fora de sala", () => {
      for (const layer of [map.terrain, map.height, map.revealed, map.dark!]) expect(layer).toHaveLength(map.w * map.h);
      for (const t of new Set(map.terrain)) expect(t !== FOG && t in TERRAINS, t).toBe(true);
      expect(new Set(map.rooms.flatMap((r) => r.cells)).size).toBe(map.w * map.h);
    });
    it("cada peça cabe, sem dividir quadrado nem nascer num perigo", () => {
      const taken = new Map<number, string>();
      const wrong: string[] = [];
      for (const t of here)
        for (let y = t.y; y < t.y + t.size; y++)
          for (let x = t.x; x < t.x + t.size; x++) {
            const c = cellOf(map, x, y);
            if (x >= map.w || y >= map.h) wrong.push(`${t.name} sai do mapa em ${x},${y}`);
            else if (taken.has(c)) wrong.push(`${t.name} sobre ${taken.get(c)} em ${x},${y}`);
            else if (isHazard(map.terrain[c]!)) wrong.push(`${t.name} no perigo em ${x},${y}`);
            taken.set(c, t.name);
          }
      expect(wrong).toEqual([]);
    });
    it("toda sala tem roteiro que cabe e não entrega quem está escondido", () => {
      for (const r of map.rooms) {
        expect(r.aloud && r.notes, r.name).toBeTruthy();
        expect(CommandSchema.safeParse({ t: "sala.anotar", mapId: map.id, roomId: r.id, aloud: r.aloud, notes: r.notes }).success, r.name).toBe(true);
        for (const t of here.filter((q) => q.kind === "monstro" && r.cells.includes(cellOf(map, q.x, q.y)))) expect(r.aloud!.toLowerCase(), r.name).not.toContain(monsterOf(t.monster!).name.toLowerCase());
      }
      const open = [...map.revealed].flatMap((v, c) => (v === "1" ? [c] : []));
      expect(open).toEqual([...map.rooms[0]!.cells].sort((a, b) => a - b));
    });
    it("com as portas abertas, dá para ir a pé da primeira sala a todas as outras", () => {
      const all = here.map((t): Walker => ({ ...t, down: false }));
      const guide = all.find((t) => t.kind === "npc")!;
      expect(map.rooms[0]!.cells).toContain(cellOf(map, guide.x, guide.y));
      const { steps } = pathsFrom({ ...map, doors: new Set<number>() }, guide, all);
      expect(map.rooms.filter((r) => !r.cells.some((c) => steps[c]! > 0)).map((r) => r.name)).toEqual([]);
      expect(closedDoors(map, all).size).toBe(here.filter((t) => t.look === "porta").length);
    });
  });
});

describe("trazer a aventura para a mesa", () => {
  const bring = (state: RoomState) => apply(state, "g", CommandSchema.parse({ t: "aventura.pronta", adventure: "coro" }), { now: 1, rng: () => 1, newId: () => crypto.randomUUID() });

  it("numa mesa em andamento, ninguém sai do mapa em que está", () => {
    const before = withEverySample(empty(), ids());
    const r = bring(before);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.activeMapId).toBe(before.activeMapId);
    expect(Object.keys(r.state.maps)).toHaveLength(Object.keys(before.maps).length + 5);
    expect(r.log).toEqual([]);
  });
  it("trazer de novo não repete folha nem relógio, e os mapas param no limite da mesa", () => {
    let state = empty();
    for (let i = 0; i < 8; i++) {
      const r = bring(state);
      if (!r.ok) throw new Error(r.error);
      state = r.state;
    }
    expect(Object.keys(state.papers)).toHaveLength(adventureInfo("coro").leaves);
    expect(state.clocks).toHaveLength(1);
    expect(bring(state)).toMatchObject({ ok: false });
  });
  it("sem lugar para as folhas, não traz nada pela metade", () => {
    const papers = Object.fromEntries(Array.from({ length: PAPERS_MAX - 2 }, (_, i) => [`p${i}`, { id: `p${i}`, title: `Folha ${i}`, text: "x", look: "carta" as const, at: i }]));
    expect(bring({ ...empty(), papers })).toMatchObject({ ok: false });
  });
});
