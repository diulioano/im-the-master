/** O clima de um mapa: o que cai por cima dele e o que se ouve ali. Só enfeite: nenhuma regra olha para isto. */
import type { GameMap } from "./map";

export const WEATHERS = { neve: "Neve", chuva: "Chuva", folhas: "Folhas", polen: "Pólen", brasas: "Brasas" } as const;
export type Weather = keyof typeof WEATHERS;
export const WEATHER_IDS = Object.keys(WEATHERS) as [Weather, ...Weather[]];

/** Os fundos sonoros. Dá para juntar: chuva com mar, caverna com fogueira. */
export const BEDS = { chuva: "Chuva", vento: "Vento", mar: "Mar", fogueira: "Fogueira", caverna: "Caverna" } as const;
export type Bed = keyof typeof BEDS;
export const BED_IDS = Object.keys(BEDS) as [Bed, ...Bed[]];
export const BEDS_MAX = 3;

/** Chão que costuma ficar a céu aberto. Piso de pedra, madeira, tapete e mármore são de dentro. */
const OUTDOORS = new Set("ghtdaobnislvwxqyzFACERVNBDUWGPSHL*~^/[]!()-$,|<>{}'ãéõúçâêáô");
/** De onde sobe brasa, quando o mapa tem. */
const EMBERS = new Set("lfC!");

/**
 * Onde o clima cai, um caractere por quadrado. O que o mestre pintou escuro é coberto: não neva no
 * lago da mina. Se tudo ao ar livre está escuro, o mapa é de noite, e a noite não é teto.
 */
export function skyOf(map: Pick<GameMap, "terrain" | "dark" | "weather">): string {
  const cells = [...map.terrain];
  if (map.weather === "brasas") {
    const source = cells.some((t) => EMBERS.has(t));
    return cells.map((t) => (source ? EMBERS.has(t) : t !== ".") ? "1" : "0").join("");
  }
  const day = cells.some((t, c) => OUTDOORS.has(t) && map.dark?.[c] !== "1");
  return cells.map((t, c) => (OUTDOORS.has(t) && !(day && map.dark?.[c] === "1") ? "1" : "0")).join("");
}
