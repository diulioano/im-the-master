import { describe, expect, it } from "vitest";
import { mapFileOf, unpackMap } from "./map-file";
import { blankMap } from "./map";
import { addMember, apply, emptyRoom, type Command, type RoomState } from "./room";
import { withSampleMap } from "./sample";
import { viewFor } from "./view";
import { skyOf } from "./weather";

let n = 0;
const newId = () => `w${++n}`;
const ctx = { now: 1, rng: () => 1, newId, history: () => [] };
const room = (): RoomState => {
  const empty = emptyRoom("t", "Mesa", "", { userId: "gm", name: "Nina" });
  return addMember(withSampleMap(empty, newId), "lia", "Lia");
};
const act = (s: RoomState, who: string, cmd: Command): RoomState => {
  const r = apply(s, who, cmd, ctx);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe("clima do mapa", () => {
  it("cai só a céu aberto: nem no piso da sala, nem no que foi pintado escuro", () => {
    expect(skyOf({ terrain: "gpna", weather: "neve" })).toBe("1011");
    expect(skyOf({ terrain: "gpna", dark: "0001", weather: "neve" })).toBe("1010");
    expect(skyOf({ terrain: "ôèàìíó", weather: "neve" })).toBe("100000");
  });
  it("noite não é teto: se tudo lá fora está escuro, continua caindo", () => {
    expect(skyOf({ terrain: "gpna", dark: "1111", weather: "chuva" })).toBe("1011");
    expect(skyOf({ terrain: "gpna", dark: "1011", weather: "chuva" })).toBe("1011");
  });
  it("brasa sobe da lava e do fogo; sem eles, do chão todo", () => {
    expect(skyOf({ terrain: "plf.", weather: "brasas" })).toBe("0110");
    expect(skyOf({ terrain: "pgr.", weather: "brasas" })).toBe("1110");
    expect(skyOf({ terrain: "p!l.", weather: "brasas" })).toBe("0110");
    expect(skyOf({ terrain: "/[(-%_&;", weather: "chuva" })).toBe("11110000");
  });

  it("quem joga não descobre pela neve o que a névoa cobre, e não recebe o nome do mapa", () => {
    const s = room();
    const [gm, lia] = [viewFor(s, "gm")!.map!, viewFor(s, "lia")!.map!];
    expect(gm.air).toMatchObject({ weather: "neve" });
    expect(lia.air!.weather).toBe("neve");
    expect([...lia.air!.sky].some((c) => c === "1")).toBe(true);
    for (const [c, on] of [...lia.air!.sky].entries()) if (on === "1") expect(lia.revealed[c]).toBe("1");
    expect(lia.sounds).toEqual(["vento"]);
  });

  it("o mestre muda e tira; o que é igual não repete", () => {
    const s = room();
    const mapId = s.activeMapId!;
    const next = act(s, "gm", { t: "mapa.clima", mapId, weather: "chuva", sounds: ["mar", "mar", "chuva"] });
    expect(next.maps[mapId]).toMatchObject({ weather: "chuva", sounds: ["mar", "chuva"] });
    const none = act(next, "gm", { t: "mapa.clima", mapId, weather: null, sounds: [] });
    expect(none.maps[mapId]).not.toHaveProperty("weather");
    expect(none.maps[mapId]).not.toHaveProperty("sounds");
    expect(viewFor(none, "lia")!.map).not.toHaveProperty("air");
  });

  it("vai junto no arquivo do mapa", () => {
    const file = mapFileOf(viewFor(room(), "gm")!)!;
    expect(file).toMatchObject({ weather: "neve", sounds: ["vento"] });
    expect(unpackMap(file, newId).map).toMatchObject({ weather: "neve", sounds: ["vento"] });
    const { weather: _, sounds: __, ...old } = file;
    expect(unpackMap(old, newId).map).not.toHaveProperty("weather");
    expect(blankMap("m", "x", 6, 6, "g")).not.toHaveProperty("weather");
  });
});
