/** Todo mapa desenhado aqui, solto ou de uma aventura, para os testes conferirem o desenho um a um. */
import { HAUNTED } from "./haunted";
import type { RoomState } from "./room";
import { SAMPLE_IDS, layMap, sampleInfo, summaryOf, withSampleMap, type SampleId } from "./sample";

type PartId = keyof typeof HAUNTED;
export type DrawnId = SampleId | PartId;
export const EVERY_MAP: DrawnId[] = [...SAMPLE_IDS, ...(Object.keys(HAUNTED) as PartId[])];
const isPart = (id: DrawnId): id is PartId => id in HAUNTED;
export const drawnInfo = (id: DrawnId) => (isPart(id) ? summaryOf(HAUNTED[id]) : sampleInfo(id));
export const stairsOf = (id: DrawnId) => (isPart(id) ? (HAUNTED[id].stairs ?? []) : []);
export const withDrawnMap = (state: RoomState, newId: () => string, id: DrawnId = "mina"): RoomState => (isPart(id) ? layMap(state, newId, HAUNTED[id], {}, []) : withSampleMap(state, newId, id));
