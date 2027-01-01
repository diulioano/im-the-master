/** Os mapas prontos são desenhados à mão, letra por letra: aqui se confere o que o olho deixa passar. */
import { describe, expect, it } from "vitest";
import { closedDoors } from "./aim";
import { isLit } from "./light";
import { FOG, TERRAINS, cellOf, isHazard, isWall } from "./map";
import { CommandSchema, apply, emptyRoom, type RoomState } from "./room";
import { SAMPLE_IDS, sampleInfo, withEverySample, withSampleMap, type SampleId } from "./sample";
import { PROP_IDS, isForgeProp, isPalaceProp, isTavernProp, isTempleProp, monsterOf } from "./srd";
import { viewFor } from "./view";
import { pathsFrom, type Walker } from "./walk";

const ids = () => {
  let n = 0;
  return () => `id${++n}`;
};
const empty = () => emptyRoom("t", "Mesa", "", { userId: "g", name: "G" });
const lay = (id: SampleId) => {
  const state = withSampleMap(empty(), ids(), id);
  return { state, map: state.maps[state.activeMapId!]!, tokens: Object.values(state.tokens) };
};

describe.each(SAMPLE_IDS)("mapa pronto: %s", (id) => {
  const { state, map, tokens } = lay(id);

  it("as camadas têm o tamanho do mapa e só usam terreno que existe", () => {
    for (const layer of [map.terrain, map.height, map.revealed, map.dark!]) expect(layer).toHaveLength(map.w * map.h);
    for (const t of new Set(map.terrain)) expect(t !== FOG && t in TERRAINS, t).toBe(true);
    expect(sampleInfo(id)).toMatchObject({ name: map.name, w: map.w, h: map.h, rooms: map.rooms.length });
  });
  it("cada peça cabe no mapa, sem dividir quadrado, e ninguém nasce num perigo", () => {
    const taken = new Set<number>();
    for (const t of tokens)
      for (let y = t.y; y < t.y + t.size; y++)
        for (let x = t.x; x < t.x + t.size; x++) {
          expect(x < map.w && y < map.h, t.name).toBe(true);
          const c = cellOf(map, x, y);
          expect(taken.has(c), `${t.name} em ${x},${y}`).toBe(false);
          taken.add(c);
          expect(isHazard(map.terrain[c]!), t.name).toBe(false);
        }
  });
  it("toda sala tem roteiro, e o que se lê em voz alta não entrega quem está escondido", () => {
    for (const r of map.rooms) {
      expect(r.aloud && r.notes, r.name).toBeTruthy();
      expect(CommandSchema.safeParse({ t: "sala.anotar", mapId: map.id, roomId: r.id, aloud: r.aloud, notes: r.notes }).success, r.name).toBe(true);
      const inside = tokens.filter((t) => t.kind === "monstro" && r.cells.includes(cellOf(map, t.x, t.y)));
      for (const t of inside) expect(r.aloud!.toLowerCase().split(/[^a-zà-ú-]+/), r.name).not.toContain(monsterOf(t.monster!).name.toLowerCase());
    }
  });
  it("toda sala tem quadrado, e só a primeira começa à vista", () => {
    for (const r of map.rooms) expect(r.cells.length, r.name).toBeGreaterThan(0);
    const open = [...map.revealed].flatMap((v, c) => (v === "1" ? [c] : []));
    expect(open).toEqual([...map.rooms[0]!.cells].sort((a, b) => a - b));
  });
  it("com as portas abertas, dá para ir a pé da primeira sala a todas as outras", () => {
    const all = tokens.map((t): Walker => ({ ...t, down: false }));
    const guide = all.find((t) => t.kind === "npc")!;
    const { steps } = pathsFrom({ ...map, doors: new Set<number>() }, guide, all);
    for (const r of map.rooms) expect(r.cells.some((c) => steps[c]! > 0), r.name).toBe(true);
    expect(closedDoors(map, all).size).toBe(tokens.filter((t) => t.look === "porta").length);
  });
  it("quem joga só recebe a primeira sala e o que está nela", () => {
    const view = viewFor({ ...state, members: { ...state.members, lia: { userId: "lia", name: "Lia", role: "jogador" } } }, "lia")!;
    const first = new Set(map.rooms[0]!.cells);
    for (const t of view.tokens) expect(first.has(cellOf(map, t.x, t.y)) && t.name, t.name).toBeTruthy();
    expect(JSON.stringify(view)).not.toContain(map.name);
    for (const r of map.rooms) for (const secret of [r.aloud!, r.notes!]) expect(JSON.stringify(view), r.name).not.toContain(secret.slice(0, 30));
    for (const t of tokens.filter((q) => q.hidden)) expect(view.tokens.some((q) => q.id === t.id), t.name).toBe(false);
  });
});

describe("naufrágio", () => {
  const { map, tokens } = lay("naufragio");
  const room = (name: string) => map.rooms.find((r) => r.name === name)!.cells;

  it("não sobra quadrado fora de sala: o mestre revela tudo por clique", () => {
    expect(new Set(map.rooms.flatMap((r) => r.cells)).size).toBe(map.w * map.h);
  });
  it("do mar se vê o casco, mas não o que há dentro", () => {
    const sea = room("Mar aberto");
    expect(sea.some((c) => map.terrain[c] === "K")).toBe(true);
    for (const c of sea) expect(map.dark![c], String(c)).toBe("0");
    // As paredes de dentro, entre uma sala e outra, não aparecem de fora.
    for (const [x, y] of [[14, 9], [31, 13], [36, 14]] as const) expect(isWall(map.terrain[cellOf(map, x, y)]!) && !sea.includes(cellOf(map, x, y))).toBe(true);
  });
  it("um lampião ficou aceso na cabine; o do alojamento, não", () => {
    expect(tokens.filter((t) => t.look === "lampiao").map((t) => [t.x, isLit(t)])).toEqual([[13, true], [35, false]]);
  });
});

describe("palácio", () => {
  const { map, tokens } = lay("palacio");
  const room = (name: string) => map.rooms.find((r) => r.name === name)!.cells;

  it("não sobra quadrado fora de sala e todos os terrenos e objetos novos aparecem no palácio", () => {
    expect(new Set(map.rooms.flatMap((r) => r.cells)).size).toBe(map.w * map.h);
    for (const t of ["Q", "Y", "I", "J", "Z", "=", "+", "#", "*", "~", "^", "@"]) expect(map.terrain, t).toContain(t);
    const looks = new Set(tokens.map((t) => t.look));
    for (const p of PROP_IDS.filter(isPalaceProp)) expect(looks.has(p), p).toBe(true);
  });
  it("dos jardins externos se veem as muralhas e vitrais, mas não as paredes de dentro", () => {
    const outside = room("Muralhas e jardins");
    expect(outside.some((c) => map.terrain[c] === "I")).toBe(true);
    expect(outside.some((c) => map.terrain[c] === "J")).toBe(true);
    for (const c of outside) expect(map.dark![c], String(c)).toBe("0");
    for (const [x, y] of [[15, 10], [29, 10], [20, 16]] as const) expect(isWall(map.terrain[cellOf(map, x, y)]!) && !outside.includes(cellOf(map, x, y))).toBe(true);
  });
  it("candelabros e braseiros combinam acesos e apagados, e emboscadas nascem disfarçadas", () => {
    const litStates = (look: string) => tokens.filter((t) => t.look === look).map((t) => isLit(t));
    expect(litStates("candelabro")).toContain(true);
    expect(litStates("candelabro")).toContain(false);
    expect(litStates("braseiro")).toContain(true);
    expect(litStates("braseiro")).toContain(false);
    expect(tokens.some((t) => t.monster === "animated-armor" && t.look === "armadura" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "flying-sword" && t.look === "panoplia" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "gargoyle" && t.look === "leao" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "mimico" && t.look === "bau" && !t.hidden)).toBe(true);
  });
});

describe("estalagem", () => {
  const { map, tokens } = lay("estalagem");
  const room = (name: string) => map.rooms.find((r) => r.name === name)!.cells;

  it("não sobra quadrado fora de sala e todos os terrenos e objetos novos aparecem na estalagem", () => {
    expect(new Set(map.rooms.flatMap((r) => r.cells)).size).toBe(map.w * map.h);
    for (const t of ["%", ":", "/", "_"]) expect(map.terrain, t).toContain(t);
    const looks = new Set(tokens.map((t) => t.look));
    for (const p of PROP_IDS.filter(isTavernProp)) expect(looks.has(p), p).toBe(true);
  });
  it("do quintal se veem as paredes de fora sem escuro nem paredes internas", () => {
    const outside = room("Quintal e Trigal");
    expect(outside.some((c) => map.terrain[c] === ":" || map.terrain[c] === "/")).toBe(true);
    for (const c of outside) expect(map.dark![c], String(c)).toBe("0");
    for (const [x, y] of [[16, 4], [24, 4], [20, 11]] as const) expect(isWall(map.terrain[cellOf(map, x, y)]!) && !outside.includes(cellOf(map, x, y))).toBe(true);
  });
  it("castiçais combinam acesos e apagados, e o mímico nasce disfarçado de baú", () => {
    const litStates = (look: string) => tokens.filter((t) => t.look === look).map((t) => isLit(t));
    expect(litStates("castical")).toContain(true);
    expect(litStates("castical")).toContain(false);
    expect(tokens.some((t) => t.monster === "mimico" && t.look === "bau" && !t.hidden)).toBe(true);
  });
});

describe("forja", () => {
  const { map, tokens } = lay("forja");
  const room = (name: string) => map.rooms.find((r) => r.name === name)!.cells;

  it("não sobra quadrado fora de sala e todos os terrenos e objetos novos aparecem na forja", () => {
    expect(new Set(map.rooms.flatMap((r) => r.cells)).size).toBe(map.w * map.h);
    for (const t of ["[", "]", "&", "!"]) expect(map.terrain, t).toContain(t);
    const looks = new Set(tokens.map((t) => t.look));
    for (const p of PROP_IDS.filter(isForgeProp)) expect(looks.has(p), p).toBe(true);
  });
  it("das fendas externas se veem as paredes de obsidiana sem escuro nem paredes internas", () => {
    const outside = room("Fendas de Obsidiana");
    expect(outside.some((c) => map.terrain[c] === "]")).toBe(true);
    for (const c of outside) expect(map.dark![c], String(c)).toBe("0");
    for (const [x, y] of [[22, 3], [27, 18], [14, 16]] as const) expect(isWall(map.terrain[cellOf(map, x, y)]!) && !outside.includes(cellOf(map, x, y))).toBe(true);
  });
  it("fornalhas, cadinhos e runas combinam acesos e apagados, e emboscadas nascem disfarçadas", () => {
    const litStates = (look: string) => tokens.filter((t) => t.look === look).map((t) => isLit(t));
    for (const lamp of ["fornalha", "cadinho", "runa"]) {
      expect(litStates(lamp), lamp).toContain(true);
      expect(litStates(lamp), lamp).toContain(false);
    }
    expect(tokens.some((t) => t.monster === "gargoyle" && t.look === "estatua" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "animated-armor" && t.look === "armadura" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "mimico" && t.look === "bau" && !t.hidden)).toBe(true);
  });
});

describe("templo", () => {
  const { map, tokens } = lay("templo");
  const room = (name: string) => map.rooms.find((r) => r.name === name)!.cells;

  it("não sobra quadrado fora de sala e todos os terrenos e objetos novos aparecem no templo", () => {
    expect(new Set(map.rooms.flatMap((r) => r.cells)).size).toBe(map.w * map.h);
    for (const t of ["(", ")", ";", "-"]) expect(map.terrain, t).toContain(t);
    const looks = new Set(tokens.map((t) => t.look));
    for (const p of PROP_IDS.filter(isTempleProp)) expect(looks.has(p), p).toBe(true);
  });
  it("das dunas externas se veem os muros de arenito sem escuro nem paredes internas", () => {
    const outside = room("Dunas e Espinheiros");
    expect(outside.some((c) => map.terrain[c] === ")")).toBe(true);
    for (const c of outside) expect(map.dark![c], String(c)).toBe("0");
    for (const [x, y] of [[23, 12], [24, 3], [31, 14]] as const) expect(isWall(map.terrain[cellOf(map, x, y)]!) && !outside.includes(cellOf(map, x, y))).toBe(true);
  });
  it("piras e incensários combinam acesos e apagados, e emboscadas nascem disfarçadas", () => {
    const litStates = (look: string) => tokens.filter((t) => t.look === look).map((t) => isLit(t));
    for (const lamp of ["pira", "incensario"]) {
      expect(litStates(lamp), lamp).toContain(true);
      expect(litStates(lamp), lamp).toContain(false);
    }
    expect(tokens.some((t) => t.monster === "gargoyle" && t.look === "esfinge" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "esqueleto" && t.look === "pilhaossos" && !t.hidden)).toBe(true);
    expect(tokens.some((t) => t.monster === "mimico" && t.look === "bau" && !t.hidden)).toBe(true);
  });
});

describe("trazer um mapa pronto", () => {
  const bring = (state: RoomState, sample: SampleId) => {
    const r = apply(state, "g", CommandSchema.parse({ t: "mapa.pronto", sample }), { now: 1, rng: () => 1, newId: () => crypto.randomUUID() });
    if (!r.ok) throw new Error(r.error);
    return r;
  };
  it("numa mesa em andamento, ninguém sai do mapa em que está e nada vai para o diário", () => {
    const before = withSampleMap(empty(), ids());
    const { state, log } = bring(before, "naufragio");
    expect(state.activeMapId).toBe(before.activeMapId);
    expect(Object.values(state.maps).map((m) => m.name)).toEqual(["Mina do Uivo", "Naufrágio da Andorinha"]);
    expect(state.tokens).toMatchObject(before.tokens);
    expect(log).toEqual([]);
  });
  it("em mesa sem mapa, ele já abre", () => {
    const { state } = bring(empty(), "naufragio");
    expect(state.maps[state.activeMapId!]!.name).toBe("Naufrágio da Andorinha");
  });
  it("mesa nova com exemplos abre na mina, com os outros esperando", () => {
    const state = withEverySample(empty(), ids());
    expect(Object.keys(state.maps)).toHaveLength(SAMPLE_IDS.length);
    expect(state.maps[state.activeMapId!]!.name).toBe("Mina do Uivo");
  });
});
