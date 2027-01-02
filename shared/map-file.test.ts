/** O mapa que vai e volta num arquivo. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "./character";
import { MapFileSchema, aboutMap, mapFileName, mapFileOf, readMapFile, toMapFile, type MapFile } from "./map-file";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type RoomState } from "./room";
import { EVERY_MAP, withDrawnMap } from "./every-map";
import { withSampleMap } from "./sample";
import { viewFor } from "./view";

const [GM, LIA] = ["mestra", "lia"];
let n = 0;
let state: RoomState;
const ctx = { now: 1000, rng: (sides: number) => Math.min(sides, 7), newId: () => `id${++n}` };
const act = (cmd: Command, who = GM) => {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  state = r.state;
};
const start = () => addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia");
const fileNow = (mapId?: string): MapFile => mapFileOf(viewFor(state, GM, mapId ? { mapId } : undefined)!)!;
const bring = (m: MapFile): string => {
  const before = new Set(Object.keys(state.maps));
  const read = readMapFile(toMapFile(m));
  if (!read.ok) throw new Error(read.error);
  act({ t: "mapa.trazer", map: read.map });
  return Object.keys(state.maps).find((id) => !before.has(id))!;
};
const named = (name: string) => Object.values(state.tokens).find((t) => t.name === name)!;

beforeEach(() => {
  n = 0;
  state = withSampleMap(start(), ctx.newId);
});

describe("mapa em arquivo", () => {
  it("todos os mapas prontos vão e voltam iguais, em outra mesa", () => {
    for (const id of EVERY_MAP) {
      state = withDrawnMap(start(), ctx.newId, id);
      const out = fileNow();
      expect(out.pieces.length, id).toBe(Object.keys(state.tokens).length);
      state = start();
      const mapId = bring(out);
      expect(state.activeMapId).toBe(mapId);
      expect(fileNow(), id).toEqual(out);
      // Nada do que já foi visto na outra mesa chega visto nesta.
      expect(state.maps[mapId]!.revealed).not.toContain("1");
      expect(viewFor(state, LIA)!.tokens).toEqual([]);
    }
  });

  it("leva o que o mestre preparou, e não o que aconteceu no jogo", () => {
    const m = Object.values(state.maps)[0]!;
    act({ t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") }, LIA);
    act({ t: "peca.por", mapId: m.id, x: 6, y: 8, what: { kind: "personagem", charId: Object.keys(state.sheets)[0]! } });
    const wolf = named("Lobo");
    act({ t: "peca.ajustar", tokenId: wolf.id, maxHp: 40, ac: 16 });
    act({ t: "pv", tokenIds: [wolf.id], delta: -30 });
    act({ t: "peca.editar", tokenId: wolf.id, name: "Uivo Velho", hidden: false, conditions: ["caido"] });
    act({ t: "area.por", mapId: m.id, name: "Gás", kind: "veneno", area: { shape: "circulo", size: 3, x: 8, y: 8 }, hidden: true });
    act({ t: "area.por", mapId: m.id, name: "Névoa", kind: "energia", area: { shape: "circulo", size: 6, x: 9, y: 8 }, rounds: 10 });
    const out = fileNow();
    expect(out.pieces.some((p) => p.name === "Aurora")).toBe(false);
    expect(out.zones.map((q) => q.name)).toEqual(["Gás"]);
    expect(JSON.stringify(out)).not.toMatch(/caido|revealed|mestra/);

    const mapId = bring(out);
    const back = Object.values(state.tokens).find((t) => t.name === "Uivo Velho" && t.mapId === mapId)!;
    expect(back).toMatchObject({ monster: "lobo", hp: 40, maxHp: 40, ac: 16, hidden: true, conditions: [] });
    expect(back.id).not.toBe(wolf.id);
    expect(state.zones.find((q) => q.mapId === mapId)).toMatchObject({ name: "Gás", hidden: true });
    // O mímico chega disfarçado e à vista, como estava.
    expect(Object.values(state.tokens).find((t) => t.mapId === mapId && t.monster === "mimico")).toMatchObject({ look: "bau", hidden: false });
  });

  it("o mesmo arquivo entra duas vezes sem misturar as peças", () => {
    const out = fileNow();
    const [a, b] = [bring(out), bring(out)];
    const of = (id: string) => Object.values(state.tokens).filter((t) => t.mapId === id).length;
    expect(of(a)).toBe(out.pieces.length);
    expect(of(b)).toBe(out.pieces.length);
    expect(state.maps[a]!.rooms[0]!.id).not.toBe(state.maps[b]!.rooms[0]!.id);
  });

  it("quem joga não baixa mapa nem traz um", () => {
    expect(mapFileOf(viewFor(state, LIA)!)).toBeNull();
    expect(apply(state, LIA, { t: "mapa.trazer", map: fileNow() }, ctx)).toMatchObject({ ok: false });
  });

  it("arquivo mexido, cortado ou de outra coisa diz o que há de errado", () => {
    const good = fileNow();
    const why = (raw: string) => (readMapFile(raw) as { error?: string }).error;
    const with_ = (part: object) => why(toMapFile({ ...good, ...part } as MapFile));
    expect(why(toMapFile(good).slice(0, 200))).toMatch(/cortado/);
    expect(why(`{"kind":"im-the-master/ficha"}`)).toMatch(/é uma ficha/);
    for (const other of ["{}", "[]", "null", `"oi"`]) expect(why(other), other).toMatch(/Não reconheci/);
    for (const part of [{ w: good.w + 1 }, { terrain: "¿".repeat(good.w * good.h) }, { height: "9".repeat(good.w * good.h) }, { w: 9000 }, { pieces: [{ kind: "monstro", monster: "tarrasca-rosa", look: "bau", x: 1, y: 1, name: "x" }] }, { pieces: [{ ...good.pieces[0]!, x: good.w }] }, { rooms: [{ name: "x", cells: [good.w * good.h] }] }]) expect(with_(part), JSON.stringify(part).slice(0, 60)).toMatch(/foi alterado/);
    // O servidor confere de novo: o arquivo não é a única porta de entrada.
    expect(CommandSchema.safeParse({ t: "mapa.trazer", map: { ...good, w: good.w + 1 } }).success).toBe(false);
  });

  it("o tamanho da peça vem do bestiário, não do arquivo", () => {
    const read = MapFileSchema.parse({ ...fileNow(), pieces: [{ kind: "monstro", monster: "ogro", look: "ogro", x: 0, y: 0, name: "Ogro", size: 4 }] });
    const mapId = bring(read);
    expect(Object.values(state.tokens).find((t) => t.mapId === mapId)).toMatchObject({ size: 2, hp: 59 });
  });

  it("conta o que há nele, e o nome do arquivo serve em todo sistema", () => {
    const m = { ...fileNow(), name: "Mina do Uivo: nível 2/3" };
    expect(mapFileName(m)).toBe("mina-do-uivo-nivel-2-3.mapa.json");
    expect(aboutMap({ ...m, w: 24, h: 16, rooms: m.rooms.slice(0, 1), pieces: m.pieces.filter((p) => p.kind === "monstro").slice(0, 2) })).toBe("24 por 16 quadrados, 1 sala e 2 monstros");
  });
});
