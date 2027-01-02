import { describe, expect, it } from "vitest";
import { closedDoors } from "./aim";
import { emptyRoom } from "./room";
import { EVERY_MAP, withDrawnMap } from "./every-map";
import { MONSTERS } from "./srd";
import { metersNear, metersTo, onFoot, pathsFrom, routeTo, stopsWithin, type Ground, type Walker } from "./walk";

/** `#` parede, `-` mureta, `.` vazio, `?` névoa, `2` degrau, `~` água, `l` lava; o resto é piso. */
const ground = (rows: string[]): Ground => {
  const all = rows.join("");
  return {
    w: rows[0]!.length,
    h: rows.length,
    terrain: [...all].map((c) => ({ "#": "r", "-": "r", ".": ".", "?": "?", "~": "a", l: "l" })[c] ?? "p").join(""),
    height: [...all].map((c) => ({ "#": "3", ".": "0", "?": "0", "~": "0", l: "0", "2": "2", "-": "2" })[c] ?? "1").join(""),
    revealed: [...all].map((c) => (c === "?" ? "0" : "1")).join(""),
  };
};
const piece = (id: string, x: number, y: number, o: Partial<Walker> = {}): Walker => ({ id, x, y, size: 1, kind: "personagem", look: "personagem", down: false, ...o });
const foe = (id: string, x: number, y: number, o: Partial<Walker> = {}) => piece(id, x, y, { kind: "monstro", look: "goblin", ...o });
const from = (m: Ground, who: Walker, ...others: Walker[]) => pathsFrom(m, who, [who, ...others]);
const at = (m: Ground, x: number, y: number) => y * m.w + x;
/** Desenha onde dá para parar, para o teste ser lido como mapa. */
const drawn = (m: Ground, stops: Map<number, number>): string[] => Array.from({ length: m.h }, (_, y) => Array.from({ length: m.w }, (_, x) => (stops.has(at(m, x, y)) ? "x" : "·")).join(""));

describe("alcance a pé", () => {
  it("em campo aberto é um quadrado, diagonal incluída", () => {
    const m = ground(Array(7).fill("       "));
    expect(drawn(m, stopsWithin(from(m, piece("a", 3, 3)), 3))).toEqual(["·······", "·xxxxx·", "·xxxxx·", "·xx·xx·", "·xxxxx·", "·xxxxx·", "·······"]);
  });
  it("7,5 m são cinco quadrados; meio quadrado não vale", () => {
    const m = ground(["            "]);
    const p = from(m, piece("a", 0, 0));
    expect([1.4, 1.5, 7.5, 9].map((s) => stopsWithin(p, s).size)).toEqual([0, 1, 5, 6]);
  });
  it("contorna a parede e cobra a volta inteira", () => {
    const m = ground(["     ", "  #  ", "  #  ", "  #  "]);
    const p = from(m, piece("a", 1, 3));
    expect(metersTo(p, at(m, 3, 3))).toBe(12);
    expect(routeTo(p, at(m, 3, 3))).toEqual([[1, 2], [1, 1], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3]].map(([x, y]) => at(m, x!, y!)));
  });
  it("não corta quina de parede", () => {
    const m = ground(["  ", " #"]);
    // De (0,1) a (1,0) passaria raspando no canto do bloco.
    expect(metersTo(from(m, piece("a", 0, 1)), at(m, 1, 0))).toBe(3);
  });
  it("sobe um degrau, não dois; água é um passo para baixo, lava ninguém pisa sem querer", () => {
    const m = ground([" 2#~l "]);
    expect(drawn(m, stopsWithin(from(m, piece("a", 0, 0)), 30))).toEqual(["·x····"]);
    expect(drawn(m, stopsWithin(from(m, piece("a", 5, 0)), 30))).toEqual(["······"]);
    const lake = ground([" ~ "]);
    expect(drawn(lake, stopsWithin(from(lake, piece("a", 0, 0)), 30))).toEqual(["·xx"]);
  });
  it("na parede só anda quem já está em cima; mureta se pula", () => {
    const m = ground(["2##  "]);
    expect(stopsWithin(from(m, piece("a", 0, 0)), 30).size).toBe(0);
    expect(drawn(m, stopsWithin(from(m, piece("a", 1, 0)), 30))).toEqual(["x·x··"]);
    const low = ground([" -  "]);
    expect(stopsWithin(from(low, piece("a", 0, 0)), 30).size).toBe(3);
  });
  it("vazio e névoa não são chão", () => {
    const m = ground([" .   ?  "]);
    expect(stopsWithin(from(m, piece("a", 2, 0)), 30).size).toBe(2);
  });
  it("porta fechada para a pessoa; aberta, não", () => {
    const m = ground(["     "]);
    const door = { x: 2, y: 0, kind: "objeto", look: "porta" };
    expect(stopsWithin(from({ ...m, doors: closedDoors(m, [door]) }, piece("a", 0, 0)), 30).size).toBe(1);
    expect(stopsWithin(from({ ...m, doors: closedDoors(m, [{ ...door, open: true }]) }, piece("a", 0, 0)), 30).size).toBe(4);
  });
  it("portão, levadiça e laje fecham como porta; a porta que é monstro, não", () => {
    const m = ground(["     "]);
    for (const look of ["portaoferro", "levadica", "lajecripta"]) {
      const gate = { x: 2, y: 0, kind: "objeto", look };
      expect(stopsWithin(from({ ...m, doors: closedDoors(m, [gate]) }, piece("a", 0, 0)), 30).size, look).toBe(1);
      expect(stopsWithin(from({ ...m, doors: closedDoors(m, [{ ...gate, open: true }]) }, piece("a", 0, 0)), 30).size, look).toBe(4);
      expect(closedDoors(m, [{ ...gate, kind: "monstro" }]).size, look).toBe(0);
    }
  });
  it("tijolo bloqueia como parede, e ácido, chamas e abismo ninguém pisa num clique", () => {
    const row = (terrain: string, height: string): Ground => ({ w: terrain.length, h: 1, terrain, height, revealed: "1".repeat(terrain.length) });
    for (const [t, h] of [["k", "3"], ["v", "0"], ["f", "1"], ["x", "0"]] as const) {
      const m = row(`p${t}p`, `1${h}1`);
      expect(stopsWithin(from(m, piece("a", 0, 0)), 30).size, t).toBe(0);
    }
    const open = row("pdchbouejw", "1111001111");
    expect(stopsWithin(from(open, piece("a", 0, 0)), 30).size).toBe(9);
    for (const wall of ["I", "J", "#", "^"] as const) {
      const m = row(`p${wall}p`, "131");
      expect(stopsWithin(from(m, piece("a", 0, 0)), 30).size, wall).toBe(0);
    }
    const palaceOpen = row("pQYZ=+*~@", "111111011");
    expect(stopsWithin(from(palaceOpen, piece("a", 0, 0)), 30).size).toBe(8);
    for (const wall of [":", "/", "]", ")"] as const) {
      const m = row(`p${wall}p`, "131");
      expect(stopsWithin(from(m, piece("a", 0, 0)), 30).size, wall).toBe(0);
    }
    for (const [h, lvl] of [["!", "0"], ["-", "0"]] as const) {
      const m = row(`p${h}p`, `1${lvl}1`);
      expect(stopsWithin(from(m, piece("a", 0, 0)), 30).size, h).toBe(0);
    }
    const newOpen = row("p%_[&(;p", "11111111");
    expect(stopsWithin(from(newOpen, piece("a", 0, 0)), 30).size).toBe(7);
    for (const wall of ["à", "ì"] as const) expect(stopsWithin(from(row(`p${wall}p`, "131"), piece("a", 0, 0)), 30).size, wall).toBe(0);
    expect(stopsWithin(from(row("p'p", "111"), piece("a", 0, 0)), 30).size, "névoa").toBe(0);
    expect(stopsWithin(from(row("p,}}>", "11110"), piece("a", 0, 0)), 30).size).toBe(4);
    // Objetos sólidos barram o caminho; os baixos ou planos, não.
    const hall = ground(["     "]);
    for (const solid of ["balcao", "fornalha", "sarcofago"] as const) {
      expect(stopsWithin(from(hall, piece("a", 0, 0), piece("o", 2, 0, { kind: "objeto", look: solid })), 30).size, solid).toBe(1);
    }
    for (const flat of ["alcapao", "trilho", "urna"] as const) {
      expect(stopsWithin(from(hall, piece("a", 0, 0), piece("o", 2, 0, { kind: "objeto", look: flat })), 30).size, flat).toBe(4);
    }
  });
});

describe("gente no caminho", () => {
  const hall = ground(["     "]);
  it("aliado deixa passar, mas não dá para parar em cima; inimigo segura", () => {
    expect(drawn(hall, stopsWithin(from(hall, piece("a", 0, 0), piece("b", 2, 0)), 30))).toEqual(["·x·xx"]);
    expect(drawn(hall, stopsWithin(from(hall, piece("a", 0, 0), foe("g", 2, 0)), 30))).toEqual(["·x···"]);
    expect(drawn(hall, stopsWithin(from(hall, foe("g", 0, 0), foe("h", 2, 0)), 30))).toEqual(["·x·xx"]);
    expect(drawn(hall, stopsWithin(from(hall, foe("g", 0, 0), piece("a", 2, 0)), 30))).toEqual(["·x···"]);
  });
  it("quem caiu não atrapalha, e NPC não é inimigo de ninguém", () => {
    expect(stopsWithin(from(hall, piece("a", 0, 0), foe("g", 2, 0, { down: true })), 30).size).toBe(4);
    expect(drawn(hall, stopsWithin(from(hall, piece("a", 0, 0), piece("n", 2, 0, { kind: "npc", look: "aldeao" })), 30))).toEqual(["·x·xx"]);
  });
  it("coluna e árvore se contornam; baú, não precisa", () => {
    expect(stopsWithin(from(hall, piece("a", 0, 0), piece("c", 2, 0, { kind: "objeto", look: "coluna" })), 30).size).toBe(1);
    expect(stopsWithin(from(hall, piece("a", 0, 0), piece("c", 2, 0, { kind: "objeto", look: "bau" })), 30).size).toBe(4);
  });
  it("mestre movendo um herói não desvia do que só ele vê", () => {
    const wide = ground(["     ", "     "]);
    const straight = [1, 2, 3, 4];
    const hero = piece("a", 0, 0);
    expect(routeTo(from(wide, hero, foe("g", 2, 0, { hidden: true })), 4)).toEqual(straight);
    expect(routeTo(from(wide, hero, foe("g", 2, 0, { unseen: true })), 4)).toEqual(straight);
    // Mímico com cara de baú: para a mesa, um baú.
    expect(routeTo(from(wide, hero, foe("m", 2, 0, { look: "bau" })), 4)).toEqual(straight);
    expect(routeTo(from(wide, hero, foe("g", 2, 0)), 4)).not.toEqual(straight);
    // E sala coberta não é caminho: o herói ainda não a viu.
    expect(routeTo(from({ ...wide, revealed: "1111100000" }, hero, foe("g", 2, 0)), 4)).toBeNull();
  });
  it("entre caminhos iguais, o que não passa por cima de ninguém", () => {
    const wide = ground(["     ", "     "]);
    expect(routeTo(from(wide, piece("a", 0, 0), piece("b", 2, 0)), 4)).not.toContain(2);
  });
});

describe("quanto falta para chegar", () => {
  const cell = (x: number, y: number) => ({ x, y, size: 1 });
  it("conta a volta na parede, não a linha reta", () => {
    const m = ground(["     ", " ### ", "     "]);
    expect(metersNear(from(m, piece("a", 2, 0)), cell(2, 2), false)).toBe(9);
  });
  it("até uma criatura, basta encostar; colado, já chegou", () => {
    const m = ground(["        "]);
    const orc = foe("o", 6, 0);
    expect(metersNear(from(m, piece("a", 0, 0), orc), orc, true)).toBe(7.5);
    expect(metersNear(from(m, piece("a", 5, 0), orc), orc, true)).toBe(0);
  });
  it("criatura grande chega quando qualquer parte dela chega", () => {
    const m = ground(Array(3).fill("        "));
    expect(metersNear(from(m, foe("ogro", 0, 0, { size: 2 })), cell(6, 0), false)).toBe(7.5);
  });
  it("sem caminho, não inventa número", () => {
    const m = ground(["  #  "]);
    expect(metersNear(from(m, piece("a", 0, 0)), cell(4, 0), false)).toBeNull();
  });
});

describe("criatura grande", () => {
  const ogre = (x: number, y: number) => foe("o", x, y, { size: 2, look: "ogro" });
  it("não cabe num corredor de um quadrado", () => {
    const m = ground(["   ##  ", "       ", "   ##  "]);
    const p = from(m, ogre(0, 0));
    expect(metersTo(p, at(m, 1, 1))).toBe(1.5);
    expect(routeTo(p, at(m, 5, 0))).toBeNull();
  });
  it("clicar em qualquer quadrado que ela vai ocupar serve", () => {
    const m = ground(Array(5).fill("      "));
    const stops = stopsWithin(from(m, ogre(0, 0)), 1.5);
    expect(drawn(m, stops)).toEqual(["··x···", "··x···", "xxx···", "······", "······"]);
    expect(stops.get(at(m, 2, 2))).toBe(at(m, 1, 1));
  });
});

describe("mesa de verdade", () => {
  it.each(EVERY_MAP)("no mapa pronto (%s), ninguém fica preso e o caminho sempre liga um quadrado ao vizinho", (sample) => {
    let n = 0;
    const s = withDrawnMap(emptyRoom("t", "Mesa", "", { userId: "g", name: "G" }), () => `id${++n}`, sample);
    const map = s.maps[s.activeMapId!]!;
    const all = Object.values(s.tokens).map((t): Walker => ({ ...t, down: false }));
    const m = { ...map, doors: closedDoors(map, all) };
    for (const who of all.filter((t) => t.kind !== "objeto")) {
      const p = pathsFrom(m, who, all);
      const stops = stopsWithin(p, 9);
      expect(stops.size, who.look).toBeGreaterThan(3);
      for (const goal of stops.values()) {
        const route = routeTo(p, goal)!;
        expect(route.at(-1)).toBe(goal);
        expect(route.length * 1.5).toBe(metersTo(p, goal));
        let [x, y] = [who.x, who.y];
        for (const c of route) {
          const [nx, ny] = [c % m.w, Math.floor(c / m.w)];
          expect(Math.max(Math.abs(nx - x), Math.abs(ny - y))).toBe(1);
          [x, y] = [nx, ny];
        }
      }
    }
  });
  it("lê o deslocamento a pé do bestiário inteiro", () => {
    expect(["9 m", "4,5 m", "9 m, escalada 9 m", "3 m, voo 15 m", "voo 12 m"].map(onFoot)).toEqual([9, 4.5, 9, 3, 12]);
    // O guinchador é um cogumelo: o único que não sai do lugar.
    for (const m of Object.values(MONSTERS)) if (m.speed !== "0 m") expect(onFoot(m.speed), m.name).toBeGreaterThan(0);
    expect(Object.values(MONSTERS).filter((m) => m.speed === "0 m").map((m) => m.en)).toEqual(["Shrieker"]);
  });
});
