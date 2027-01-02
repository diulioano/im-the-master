/** Os mapas prontos são desenhados à mão, letra por letra: aqui se confere o que o olho deixa passar. */
import { describe, expect, it } from "vitest";
import { closedDoors } from "./aim";
import { isLit } from "./light";
import { FOG, TERRAINS, cellOf, isHazard, isWall, setCells } from "./map";
import { CommandSchema, apply, emptyRoom, type RoomState, type Token } from "./room";
import { adventureInfo, withAdventure } from "./adventure";
import { EVERY_MAP, drawnInfo, stairsOf, withDrawnMap, type DrawnId } from "./every-map";
import { SAMPLE_IDS, withEverySample, withSampleMap, type SampleId } from "./sample";
import { NPC_IDS, PROP_IDS, isDoor, isForgeProp, isHauntedProp, isPalaceProp, isStair, isTavernProp, isTempleProp, monsterOf } from "./srd";
import { besideStair, exitOf } from "./stairs";
import { viewFor } from "./view";
import { pathsFrom, type Walker } from "./walk";

const ids = () => {
  let n = 0;
  return () => `id${++n}`;
};
const empty = () => emptyRoom("t", "Mesa", "", { userId: "g", name: "G" });
const lay = (id: DrawnId) => {
  const state = withDrawnMap(empty(), ids(), id);
  return { state, map: state.maps[state.activeMapId!]!, tokens: Object.values(state.tokens) };
};

describe.each(EVERY_MAP)("mapa pronto: %s", (id) => {
  const { state, map, tokens } = lay(id);

  it("as camadas têm o tamanho do mapa e só usam terreno que existe", () => {
    for (const layer of [map.terrain, map.height, map.revealed, map.dark!]) expect(layer).toHaveLength(map.w * map.h);
    for (const t of new Set(map.terrain)) expect(t !== FOG && t in TERRAINS, t).toBe(true);
    expect(drawnInfo(id)).toMatchObject({ name: map.name, w: map.w, h: map.h, rooms: map.rooms.length });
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
    const been = new Set<number>();
    // Cada escada leva a um pedaço do mapa que não tem caminho a pé até este.
    const stairs = stairsOf(id).flatMap(([ax, ay, bx, by]) => [[[ax, ay], [bx, by]], [[bx, by], [ax, ay]]] as const);
    const starts = [[guide.x, guide.y] as const];
    for (let at = starts.pop(); at; at = starts.pop()) {
      if (been.has(cellOf(map, at[0], at[1]))) continue;
      const { steps } = pathsFrom({ ...map, doors: new Set<number>() }, { ...guide, x: at[0], y: at[1] }, all);
      steps.forEach((n, c) => n >= 0 && been.add(c));
      for (const [from, to] of stairs) if (been.has(cellOf(map, from[0], from[1]))) starts.push(to);
    }
    for (const r of map.rooms) expect(r.cells.some((c) => been.has(c)), r.name).toBe(true);
    for (const [[x, y]] of stairs) expect(been.has(cellOf(map, x, y)), `escada em ${x},${y}`).toBe(true);
    expect(closedDoors(map, all).size).toBe(tokens.filter((t) => t.kind === "objeto" && isDoor(t.look) && !t.open).length);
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

describe("casa do penhor", () => {
  const [village, house, under] = (["penhor-vila", "penhor-casa", "penhor-subsolo"] as const).map(lay) as [ReturnType<typeof lay>, ReturnType<typeof lay>, ReturnType<typeof lay>];
  const room = (at: ReturnType<typeof lay>, name: string) => at.map.rooms.find((r) => r.name.startsWith(name))!;
  const asPlayer = (state: RoomState) => viewFor({ ...state, members: { ...state.members, lia: { userId: "lia", name: "Lia", role: "jogador" } } }, "lia")!;

  it("todo quadrado desenhado está numa sala, e todo terreno, objeto e gente novos aparecem", () => {
    const [ground, looks] = [new Set<string>(), new Set<string>()];
    for (const { map, tokens } of [village, house, under]) {
      const cells = new Set(map.rooms.flatMap((r) => r.cells));
      for (const [c, t] of [...map.terrain].entries()) {
        ground.add(t);
        if (t !== ".") expect(cells.has(c), `${map.name}: ${c % map.w},${Math.floor(c / map.w)}`).toBe(true);
      }
      for (const t of tokens) looks.add(t.look);
    }
    for (const t of ["à", "è", "ì", "í", "ó", "ô"]) expect(ground, t).toContain(t);
    for (const p of PROP_IDS.filter(isHauntedProp)) expect(looks, p).toContain(p);
    for (const n of NPC_IDS.slice(NPC_IDS.indexOf("menina"), NPC_IDS.indexOf("mestraobras"))) expect(looks, n).toContain(n);
  });
  it("traz os inimigos da história, escondidos ou disfarçados", () => {
    const foes = [house, under].flatMap(({ tokens }) => tokens.filter((t) => t.kind === "monstro"));
    const count = (m: string) => foes.filter((t) => t.monster === m).length;
    for (const [m, n] of [["animated-armor", 1], ["flying-sword", 1], ["specter", 1], ["ghost", 2], ["swarm-of-rats", 3], ["swarm-of-insects", 1], ["grick", 1], ["ghoul", 4], ["shadow", 5], ["mimico", 1], ["ghast", 2], ["shambling-mound", 1]] as const) expect(count(m), m).toBe(n);
    for (const t of foes) expect(t.hidden || PROP_IDS.some((p) => p === t.look), t.name).toBe(true);
    expect(foes.find((t) => t.look === "vassoura")!.attacks).toMatchObject([{ type: "concussão" }]);
  });
  it("toda escada leva a algum lugar, com chão livre do outro lado para um grupo de seis", () => {
    let k = 0;
    const state = withAdventure(emptyRoom("t", "Mesa", "", { userId: "g", name: "Mestra" }), () => `e${++k}`, "penhor");
    const floors = Object.fromEntries(Object.values(state.maps).map((m) => [m.id, m]));
    const spot = (t: Token) => `${Object.values(state.maps).findIndex((m) => m.id === t.mapId)}:${floors[t.mapId]!.rooms.find((r) => r.cells.includes(cellOf(floors[t.mapId]!, t.x, t.y)))!.name}`;
    const stairs = Object.values(state.tokens).filter((t) => isStair(t.look) && t.to !== undefined);
    const ways = stairs.map((t) => `${spot(t)} > ${spot(exitOf(state.tokens, t)!)}`);
    for (const way of ["1:Salão de entrada > 1:Salão de cima", "1:Salão de cima > 1:Patamar", "1:Escada do sótão > 1:Escada do sótão", "1:Cofre > 2:Pé da escada", "1:Loja de penhores > 2:Escada de serviço"]) expect(ways).toContain(way);
    expect(ways).toHaveLength(12);
    for (const look of ["escadasobe", "escadadesce", "caracol"]) for (const t of Object.values(state.tokens).filter((q) => q.look === look)) expect(exitOf(state.tokens, t), t.name).not.toBe(null);
    for (const t of stairs) expect(besideStair(floors[t.mapId]!, Object.values(state.tokens), t, 1, 6, new Set()), t.name).toHaveLength(6);
  });
  it("são treze penhores e treze devedores, e as notas dizem onde estão os que faltam", () => {
    const named = (re: RegExp) => under.tokens.filter((t) => re.test(t.name)).length;
    expect([named(/^Penhor nº/), named(/^Devedor nº/)]).toEqual([11, 13]);
    for (const [name, n] of [["Quarto do berço", 12], ["Sala de leilão", 13]] as const) expect(room(house, name).notes).toContain(`PENHOR Nº ${n}`);
  });
  it("nenhuma luz está acesa dentro da casa nem no subsolo", () => {
    for (const { tokens } of [house, under]) expect(tokens.filter((t) => isLit(t)).map((t) => t.name)).toEqual([]);
  });
  it("porta secreta é parede para quem joga, e deixa de ser quando o mestre abre", () => {
    const { state, map, tokens } = house;
    const attic = { ...state, maps: { [map.id]: { ...map, revealed: setCells(map.revealed, room(house, "Corredor do sótão").cells, "1") } } };
    const secret = tokens.find((t) => t.name === "Tábua solta")!;
    const at = cellOf(map, secret.x, secret.y);
    const before = asPlayer(attic);
    expect([map.terrain[at], before.map!.terrain[at], before.map!.height[at]]).toEqual(["è", "à", "3"]);
    expect(before.tokens.some((t) => t.id === secret.id)).toBe(false);
    expect(viewFor(attic, "g")!.map!.terrain[at]).toBe("è");
    // No escuro também: um quadrado de breu no meio da parede entregaria o segredo.
    expect([before.shade![at], before.shade![at - map.w]]).toEqual(["0", "0"]);
    const r = apply(attic, "g", { t: "porta", tokenId: secret.id, open: true }, { now: 1, rng: () => 1, newId: () => crypto.randomUUID() });
    if (!r.ok) throw new Error(r.error);
    expect(asPlayer(r.state).shade![at]).toBe("3");
    // Com luz, a porta aberta aparece.
    const { dark: _, ...bright } = r.state.maps[map.id]!;
    const after = asPlayer({ ...r.state, maps: { [map.id]: bright } });
    expect(after.map!.terrain[at]).toBe("è");
    expect(after.tokens.find((t) => t.id === secret.id)).toMatchObject({ open: true });
  });
  it("laje de cripta e levadiça abrem como porta", () => {
    for (const name of ["Laje dos Quaresma", "Comporta de ferro"]) {
      const t = under.tokens.find((q) => q.name === name)!;
      const r = apply(under.state, "g", { t: "porta", tokenId: t.id, open: true }, { now: 1, rng: () => 1, newId: () => crypto.randomUUID() });
      expect(r.ok && r.state.tokens[t.id]!.open, name).toBe(true);
      expect(closedDoors(under.map, under.tokens).has(cellOf(under.map, t.x, t.y)), name).toBe(true);
    }
    expect(under.tokens.find((t) => t.name === "Laje sem nome")!.open).toBe(true);
  });
});

describe.each(["penhor"] as const)("aventura pronta: %s", (adventure) => {
  const { maps } = adventureInfo(adventure);
  const ctx = { now: 1, rng: () => 1, newId: () => crypto.randomUUID() };
  it("em mesa nova abre no começo, com os outros mapas e as folhas esperando", () => {
    const state = withAdventure(empty(), ids(), adventure);
    expect(Object.values(state.maps).map((m) => m.name)).toEqual(maps);
    expect(state.maps[state.activeMapId!]!.name).toBe(maps[0]);
    expect(Object.values(state.papers).length).toBeGreaterThan(0);
    for (const p of Object.values(state.papers)) expect(CommandSchema.safeParse({ t: "folha.criar", ...p }).success || p.title.length <= 60, p.title).toBe(true);
  });
  it("numa mesa em andamento chega sem tirar ninguém do lugar, e não repete as folhas", () => {
    const before = withSampleMap(empty(), ids());
    const bring = (state: RoomState) => {
      const r = apply(state, "g", CommandSchema.parse({ t: "aventura.pronta", adventure }), ctx);
      if (!r.ok) throw new Error(r.error);
      return r;
    };
    const { state, log } = bring(before);
    expect(state.activeMapId).toBe(before.activeMapId);
    expect(Object.keys(state.maps)).toHaveLength(1 + maps.length);
    expect(state.tokens).toMatchObject(before.tokens);
    expect(log).toEqual([]);
    expect(Object.keys(bring(state).state.papers)).toHaveLength(Object.keys(state.papers).length);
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
