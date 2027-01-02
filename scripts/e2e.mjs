/**
 * Percorre o caminho real contra um `wrangler dev` já aberto: login, convite,
 * sockets, revelar, mover, rolar, desfazer, teste contra a morte, porta, bilhete,
 * sinal no mapa, figurinha, mão, teste pedido, escuridão, relógio, devolver o que
 * saiu da mesa, reforço no combate, a vez de quem joga, gastos e descanso, tesouro, folha avulsa, tela da mesa, bando, mapa em arquivo, resumo, cair e voltar.
 *   pnpm dev:cf            (num terminal)
 *   node scripts/e2e.mjs   (em outro)
 */
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://localhost:8787";
const stamp = Date.now();

async function person(name) {
  const jar = new Map();
  const api = async (method, path, body) => {
    const res = await fetch(BASE + path, { method, headers: { Origin: BASE, Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") }, ...(body ? { body: JSON.stringify(body) } : {}) });
    for (const c of res.headers.getSetCookie()) jar.set(...c.split(";")[0].split("="));
    return { status: res.status, data: await res.json() };
  };
  const start = await api("POST", "/api/auth/start", { email: `${name}-${stamp}@exemplo.com` });
  assert.equal(start.status, 201, JSON.stringify(start.data));
  await api("POST", "/api/auth/verify", { token: start.data.devLink.split("#")[1] });
  await api("PUT", "/api/me", { name });
  return { name, api, jar };
}

function connect(who, tableId, origin = BASE, query = "") {
  const ws = new WebSocket(`${BASE.replace("http", "ws")}/api/tables/${tableId}/ws${query}`, { headers: { Origin: origin, Cookie: [...who.jar].map(([k, v]) => `${k}=${v}`).join("; ") } });
  const seat = { view: null, log: [], frames: [], out: null, ws };
  const waiting = new Map();
  let opened;
  seat.ready = new Promise((ok, no) => ((opened = ok), ws.addEventListener("error", () => no(new Error("recusado")))));
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    seat.frames.push(m);
    if (m.t === "tudo") (seat.view = m.view), (seat.log = m.log), opened();
    if (m.t === "mudou") Object.assign(seat.view, m.patch), seat.log.push(...(m.log ?? []));
    if (m.t === "fora") seat.out = m.reason;
    if (m.cmdId) waiting.get(m.cmdId)?.(m);
  });
  seat.send = (cmd, cmdId = crypto.randomUUID()) =>
    new Promise((ok) => {
      waiting.set(cmdId, ok);
      ws.send(JSON.stringify({ t: "cmd", cmdId, cmd }));
    });
  return seat;
}
const settle = () => new Promise((r) => setTimeout(r, 120));

const gm = await person("Mestra");
const lia = await person("Lia");
const table = (await gm.api("POST", "/api/tables", { name: "Teste", sample: true })).data.id;

// Mesa que já nasce com a aventura inteira.
{
  const made = await gm.api("POST", "/api/tables", { name: "Aventura", adventure: "coro" });
  const seat = connect(gm, made.data.id);
  await seat.ready;
  assert.equal(seat.view.maps.length, 5, "a aventura chega com os cinco mapas");
  assert.equal(seat.view.papers.length, 7, "e com as sete folhas");
  assert.equal(seat.view.clocks[0].hidden, true, "o relógio dela nasce escondido");
  seat.ws.close();
}
const { code } = (await gm.api("POST", `/api/tables/${table}/invites`, {})).data;
await assert.rejects(connect(lia, table).ready, "quem não foi convidado não conecta");
await lia.api("POST", `/api/invites/${code}/accept`);
await assert.rejects(connect(lia, table, "https://mau.exemplo").ready, "outra origem não conecta");
console.log("ok  login, mesa, convite, origem");

const g = connect(gm, table);
const p = connect(lia, table);
await Promise.all([g.ready, p.ready]);
assert.ok(g.view.map.terrain.includes("r") && !p.view.map.terrain.includes("a"), "jogador não recebe o que está coberto");
await settle();
assert.equal(g.frames.findLast((f) => f.t === "presentes").online.length, 2);

const sheet = { name: "Aurora", race: "elfo", cls: "mago", level: 1, color: "#2f6fde", base: { for: 8, des: 14, con: 13, int: 15, sab: 12, car: 10 }, freeBonus: [], skills: ["arcanismo", "historia"], armor: "nenhuma", shield: false, weapons: ["bordao"], hp: 7, tempHp: 0, gold: 10, notes: "" };
assert.equal((await p.send({ t: "ficha.salvar", data: sheet })).t, "mudou");
await settle();
const map = g.view.map;
await g.send({ t: "peca.por", mapId: map.id, x: 6, y: 8, what: { kind: "personagem", charId: g.view.sheets[0].id } });
await settle();
const me = p.view.tokens.find((t) => t.mine);
assert.ok(me, "jogador vê o próprio recorte");
assert.equal((await p.send({ t: "peca.mover", tokenId: me.id, x: 25, y: 14 })).t, "erro");
await p.send({ t: "peca.mover", tokenId: me.id, x: 9, y: 8 });
await settle();
assert.equal(g.view.tokens.find((t) => t.id === me.id).x, 9, "mestre vê o movimento");
console.log("ok  ficha, recorte, movimento");

const quiet = p.frames.length;
await g.send({ t: "mapa.pintar", mapId: map.id, cells: [map.w * 13 + 24], terrain: "l" });
await settle();
assert.equal(p.frames.length, quiet, "pintar debaixo da névoa não manda nada ao jogador");
const room = map.rooms.find((r) => r.name === "Boca da mina");
await g.send({ t: "nevoa", mapId: map.id, cells: room.cells, revealed: true });
await settle();
assert.equal(p.frames.length, quiet + 1, "revelar chega num frame só");
console.log("ok  névoa");

const cmdId = crypto.randomUUID();
await p.send({ t: "rolar", formula: "1d20+5", label: "Ataque" }, cmdId);
await p.send({ t: "rolar", formula: "1d20+5", label: "Ataque" }, cmdId);
await settle();
const rolls = g.log.filter((e) => e.kind === "rolagem");
assert.equal(rolls.length, 1, "o mesmo comando reenviado rola uma vez só");
assert.deepEqual(rolls[0].roll, p.log.find((e) => e.kind === "rolagem").roll, "todos veem o mesmo resultado");
console.log("ok  dados iguais para todos, sem rolagem dupla");

await g.send({ t: "peca.por", mapId: map.id, x: 10, y: 8, what: { kind: "monstro", monster: "goblin" } });
await settle();
const foe = g.view.tokens.find((t) => t.monster === "goblin" && t.x === 10 && t.y === 8);
const golpe = { t: "rolar", formula: "1d20+4", label: "Ataque com Cimitarra", tokenId: foe.id, attack: { part: "golpe", strike: "corte", targetId: me.id } };
const before = p.frames.length;
await g.send({ t: "peca.editar", tokenId: foe.id, hidden: true });
await settle();
const unseen = p.frames.length;
await g.send(golpe);
await settle();
assert.equal(p.frames.length, unseen, "ataque de quem está escondido não manda nada ao jogador");
await g.send({ t: "peca.editar", tokenId: foe.id, hidden: false });
await g.send(golpe);
await settle();
const [seenByGm, seenByPlayer] = [g, p].map((s) => s.log.findLast((e) => e.kind === "rolagem"));
assert.equal(seenByPlayer.fx.at, me.id, "jogador sabe quem foi atacado");
assert.match(seenByGm.hint, /^CA \d+: (acerta|erra)$/);
assert.ok(!JSON.stringify(p.frames.slice(before)).includes("CA "), "a conta da CA é só do mestre");
await g.send({ t: "pv", tokenIds: [me.id], delta: -2, of: seenByGm.id });
await settle();
const wound = p.log.at(-1);
assert.equal(wound.delta, -2);
assert.ok(!("of" in wound), "de onde veio o dano é anotação do mestre");
console.log("ok  ataque, alvo e segredo");

const hpOf = (s) => s.view.sheets.find((x) => x.ownerId === p.view.you.userId).data.hp;
assert.equal(hpOf(g), 5);
assert.deepEqual(p.view.undo, [], "jogador não desfaz o que o mestre fez");
assert.equal((await p.send({ t: "pv.desfazer", ids: [wound.id] })).t, "erro");
await g.send({ t: "pv.desfazer", ids: [wound.id] });
await settle();
assert.equal(hpOf(p), 7, "o dano voltou");
assert.equal(p.log.at(-1).undid, wound.id);
assert.equal((await g.send({ t: "pv.desfazer", ids: [wound.id] })).t, "erro", "não desfaz duas vezes");
console.log("ok  desfazer");

await g.send({ t: "pv", tokenIds: [me.id], delta: -7 });
await settle();
assert.deepEqual(p.view.sheets.find((s) => s.ownerId === p.view.you.userId).death, { ok: 0, fail: 0 });
assert.equal((await p.send({ t: "morte.marcar", sheetId: g.view.sheets[0].id, ok: 3, fail: 0 })).t, "erro", "só o mestre mexe na conta");
await p.send({ t: "morte.rolar", sheetId: g.view.sheets[0].id });
await settle();
const [saveG, saveP] = [g, p].map((s) => s.log.findLast((e) => e.kind === "rolagem"));
assert.match(saveP.text, /contra a morte/);
assert.deepEqual(saveG.roll, saveP.roll);
await g.send({ t: "pv", tokenIds: [me.id], delta: 7 });
await settle();
assert.equal(p.view.sheets.find((s) => s.ownerId === p.view.you.userId).death, undefined, "curado, a contagem some");
console.log("ok  teste contra a morte");

const teo = await person("Teo");
await teo.api("POST", `/api/invites/${code}/accept`);
const t = connect(teo, table);
await t.ready;
await settle();
const letter = "Você reconhece a letra do seu irmão";
await g.send({ t: "bilhete", to: p.view.you.userId, text: letter });
await settle();
assert.equal(p.log.at(-1).text, letter);
assert.ok(!JSON.stringify(t.frames).includes(letter), "bilhete só chega a quem foi endereçado");
assert.equal((await p.send({ t: "bilhete", to: t.view.you.userId, text: "psiu" })).t, "erro", "jogador só escreve ao mestre");
const late = connect(teo, table);
await late.ready;
assert.ok(!JSON.stringify(late.frames).includes(letter), "nem para quem entra depois");
late.ws.close();
await settle();
console.log("ok  bilhete");

const door = g.view.tokens.find((x) => x.look === "porta" && g.view.map.revealed[x.y * map.w + x.x] !== "1");
const still = p.frames.length;
await g.send({ t: "porta", tokenId: door.id, open: true });
await settle();
assert.equal(g.view.tokens.find((x) => x.id === door.id).open, true);
assert.equal(p.frames.length, still, "porta aberta debaixo da névoa não manda nada ao jogador");
assert.equal((await p.send({ t: "porta", tokenId: door.id, open: false })).t, "erro");
console.log("ok  porta");

const signals = (s) => s.frames.filter((f) => f.t === "sinal").map((f) => f.signal);
const point = (s, x, y) => s.ws.send(JSON.stringify({ t: "sinal", x, y }));
point(p, 9, 8);
await settle();
assert.deepEqual([g, p, t].map((s) => signals(s).at(-1)?.who), ["Aurora", "Aurora", "Aurora"], "todos veem quem apontou");
point(g, door.x, door.y);
await settle();
assert.equal(signals(g).length, 2);
assert.deepEqual([signals(p).length, signals(t).length], [1, 1], "apontar lugar coberto só aparece para o mestre");
t.ws.close();
console.log("ok  olha aqui");

p.ws.send(JSON.stringify({ t: "figurinha", sticker: "risada" }));
p.ws.send(JSON.stringify({ t: "figurinha", sticker: "<img>" }));
assert.equal((await p.send({ t: "mao", up: true })).t, "mudou");
await settle();
assert.deepEqual(g.frames.filter((f) => f.t === "figurinha").map((f) => [f.userId, f.sticker]), [[p.view.you.userId, "risada"]], "só passa figurinha da lista");
assert.deepEqual(g.view.hands, [p.view.you.userId]);
await g.send({ t: "mao", up: false, userId: p.view.you.userId });
await settle();
assert.deepEqual(p.view.hands, []);
console.log("ok  figurinha e quero falar");

const mine = g.view.sheets.find((s) => s.ownerId === p.view.you.userId).id;
const asked = p.frames.length;
await g.send({ t: "teste.pedir", what: { kind: "pericia", skill: "percepcao" }, ids: [mine], dc: 13, secret: true });
await settle();
assert.equal(p.view.trial.name, "Percepção");
assert.equal((await g.send({ t: "teste.pedir", what: { kind: "pericia", skill: "voar" }, ids: [mine] })).t, "erro");
await p.send({ t: "teste.rolar", sheetId: mine });
await settle();
assert.equal(p.view.trial, null, "rolou, o papel some");
assert.ok(Number.isInteger(g.view.trial.seats[0].total));
assert.ok(!/"dc"|"total"|CD 13/.test(JSON.stringify(p.frames.slice(asked))), "nem a CD nem o número chegam a quem rolou no escuro");
await g.send({ t: "teste.encerrar" });
console.log("ok  pedir teste");

const spot = (await g.send({ t: "peca.por", mapId: map.id, x: 2, y: 2, what: { kind: "monstro", monster: "lobo" }, hidden: false })).patch.tokens.find((x) => x.monster === "lobo" && x.x === 2 && x.y === 2);
await settle();
assert.ok(p.view.tokens.some((x) => x.id === spot.id), "no claro, a Lia vê o lobo");
await g.send({ t: "nevoa", mapId: map.id, cells: [map.w * 2 + 2], revealed: true });
await g.send({ t: "mapa.pintar", mapId: map.id, cells: [map.w * 1 + 2, map.w * 1 + 3, map.w * 2 + 3, map.w * 3 + 3, map.w * 3 + 2], terrain: "r", height: 3 });
await g.send({ t: "mapa.pintar", mapId: map.id, cells: [map.w * 1 + 1, map.w * 2 + 1, map.w * 3 + 1], terrain: "r", height: 3 });
const lit = p.frames.length;
await g.send({ t: "luz", mapId: map.id, cells: [map.w * 2 + 2], dark: true });
await settle();
assert.equal(p.view.shade[map.w * 2 + 2], "3");
assert.ok(!p.view.tokens.some((x) => x.id === spot.id), "no breu, o lobo some da visão dela");
assert.ok(!JSON.stringify(p.frames.slice(lit)).includes(spot.id), "e nem o identificador chega");
assert.ok(g.view.tokens.some((x) => x.id === spot.id));
await g.send({ t: "tocha", tokenId: spot.id, lit: true });
await settle();
assert.ok(p.view.tokens.some((x) => x.id === spot.id), "com tocha na mão, aparece");
assert.equal((await p.send({ t: "luz", mapId: map.id, cells: [0], dark: true })).t, "erro");
console.log("ok  luz e escuridão");

await g.send({ t: "relogio.criar", name: "O gelo está cedendo", size: 4 });
// O quadro deste relógio pode chegar à jogadora depois da resposta ao mestre.
await settle();
const hush = p.frames.length;
await g.send({ t: "relogio.criar", name: "Reforço dos goblins", size: 6, hidden: true });
await settle();
assert.equal(p.frames.length, hush, "relógio secreto não manda nada ao jogador");
await g.send({ t: "relogio.editar", clockId: g.view.clocks[0].id, filled: 3 });
await settle();
assert.deepEqual(p.view.clocks.map((c) => [c.name, c.filled]), [["O gelo está cedendo", 3]]);
console.log("ok  relógio de perigo");

const secret = g.view.clocks[1];
const calm = p.frames.length;
await g.send({ t: "relogio.apagar", clockId: secret.id });
await settle();
assert.match(g.view.gone.at(-1).what, /Reforço dos goblins/);
assert.equal(p.frames.length, calm, "apagar o relógio secreto não manda nada ao jogador");
await g.send({ t: "devolver", id: g.view.gone.at(-1).id });
await settle();
assert.deepEqual(g.view.clocks[1], secret);
assert.equal(p.frames.length, calm, "nem devolver");
await g.send({ t: "peca.tirar", tokenIds: [foe.id] });
const taken = g.view.gone.at(-1).id;
assert.equal((await p.send({ t: "devolver", id: taken })).t, "erro", "quem devolve é o mestre");
assert.deepEqual(p.view.gone, []);
await g.send({ t: "devolver", id: taken });
assert.ok(g.view.tokens.some((x) => x.id === foe.id), "a peça volta com o mesmo identificador");
console.log("ok  devolver o que saiu da mesa");

await g.send({ t: "iniciativa.rolar", tokenIds: [me.id, foe.id] });
await g.send({ t: "iniciativa.proximo" });
await g.send({ t: "iniciativa.proximo" });
await settle();
const [round, playing] = [g.view.turn.round, g.view.turn.current];
await g.send({ t: "iniciativa.entrar", tokenIds: [spot.id] });
await settle();
assert.deepEqual([g.view.turn.round, g.view.turn.current, g.view.turn.order.length], [round, playing, 3], "reforço entra sem mexer na rodada nem na vez");
await g.send({ t: "iniciativa.encerrar" });
console.log("ok  reforço no combate");

const turnTo = async (tokenId) => {
  for (let i = 0; i < 4 && g.view.turn.current !== tokenId; i++) await g.send({ t: "iniciativa.proximo" });
  await settle();
  assert.equal(p.view.turn.current, tokenId);
};
const placeOf = (s, id) => (({ x, y }) => [x, y])(s.view.tokens.find((t) => t.id === id));
await g.send({ t: "iniciativa.rolar", tokenIds: [me.id, foe.id] });
await turnTo(foe.id);
const den = placeOf(g, foe.id);
await g.send({ t: "peca.mover", tokenId: foe.id, x: den[0] + 1, y: den[1] });
await settle();
assert.equal(g.view.turn.walk.meters, 1.5);
assert.equal(p.view.turn.walk, undefined, "quanto o monstro andou é só do mestre");
assert.equal((await p.send({ t: "iniciativa.proximo" })).t, "erro", "fora da própria vez ninguém passa");
await g.send({ t: "peca.voltar", tokenId: foe.id });
await settle();
assert.deepEqual([placeOf(g, foe.id), g.view.turn.walk], [den, undefined], "volta a peça e os metros");
await turnTo(me.id);
const start = placeOf(p, me.id);
const [sx, sy] = start;
const step = (x, y) => map.w * y + x;
await p.send({ t: "peca.mover", tokenId: me.id, x: sx - 2, y: sy, via: [step(sx - 1, sy - 1), step(sx - 2, sy - 1), step(sx - 2, sy)] });
await settle();
assert.deepEqual([g.view.turn.walk.meters, p.view.turn.walk.meters], [4.5, 4.5], "quem dá a volta anda a volta inteira");
await p.send({ t: "peca.voltar", tokenId: me.id });
await settle();
assert.deepEqual(placeOf(g, me.id), start, "o jogador volta ao começo da própria vez");
await p.send({ t: "peca.mover", tokenId: me.id, x: sx - 2, y: sy, via: [step(sx - 2, sy)] });
await settle();
assert.equal(p.view.turn.walk.meters, 3, "caminho que não encaixa vale como linha reta");
await p.send({ t: "peca.voltar", tokenId: me.id });
await Promise.all([p, g].map((s) => s.send({ t: "iniciativa.proximo", from: me.id })));
await settle();
assert.equal(g.view.turn.current, foe.id, "os dois passaram juntos: vale uma vez só");
assert.equal((await p.send({ t: "iniciativa.anterior" })).t, "erro", "quem volta a vez é o mestre");
await g.send({ t: "iniciativa.anterior" });
await settle();
assert.equal(p.view.turn.current, me.id);
await g.send({ t: "iniciativa.encerrar" });
console.log("ok  a vez de quem joga: caminho, voltar e passar");

const own = () => p.view.sheets.find((s) => s.ownerId === p.view.you.userId);
const full = own().data.hp;
await p.send({ t: "gasto", sheetId: own().id, pool: "vida", by: 1 });
await g.send({ t: "ficha.pv", sheetId: own().id, delta: -1 });
await settle();
assert.deepEqual([own().spent, own().data.hp], [{ vida: 1 }, full - 1]);
assert.equal((await p.send({ t: "descanso", rest: "longo", sheetIds: [own().id] })).t, "erro", "quem chama o descanso é o mestre");
await g.send({ t: "descanso", rest: "longo", sheetIds: [own().id] });
await settle();
assert.deepEqual([own().spent, own().data.hp], [undefined, full]);
const slept = g.log.findLast((e) => e.kind === "descanso")?.id;
assert.ok(slept, "o descanso entra no diário");
await g.send({ t: "pv.desfazer", ids: [slept] });
await settle();
assert.deepEqual([own().spent, own().data.hp], [{ vida: 1 }, full - 1], "desfazer o descanso devolve o gasto");
await g.send({ t: "descanso", rest: "longo", sheetIds: [own().id] });
console.log("ok  gastos e descanso");

assert.equal((await p.send({ t: "item.entregar", sheetIds: [own().id], items: [], gold: 999 })).t, "erro", "só o mestre entrega tesouro");
await g.send({ t: "item.entregar", sheetIds: [own().id], items: [{ name: "Poção de cura", qty: 2, once: true, heal: "2d4+2" }], gold: 30 });
await settle();
const potion = own().data.items.find((i) => i.name === "Poção de cura");
assert.ok(potion?.qty === 2 && p.log.some((e) => e.kind === "tesouro"), "quem recebe vê na mochila e no diário");
await p.send({ t: "ficha.salvar", sheetId: own().id, data: { ...own().data, items: [] } });
await p.send({ t: "ficha.pv", sheetId: own().id, delta: -3 });
await settle();
assert.equal(own().data.items[0].qty, 2, "salvar a ficha não apaga a mochila");
await p.send({ t: "item.usar", sheetId: own().id, itemId: potion.id });
await settle();
assert.ok(own().data.items[0].qty === 1 && own().data.hp > full - 3, "beber cura e gasta uma");
console.log("ok  tesouro e mochila");

await g.send({ t: "folha.salvar", draft: { title: "Carta do barão", text: "Queime depois de ler.", look: "carta" } });
await settle();
const leaf = g.view.papers.find((l) => l.title === "Carta do barão");
assert.ok(leaf && !p.view.papers.length, "folha guardada, só o mestre sabe");
assert.equal((await p.send({ t: "folha.mostrar", paperId: leaf.id, on: true })).t, "erro", "quem mostra é o mestre");
await g.send({ t: "folha.mostrar", paperId: leaf.id, on: true });
await settle();
assert.ok(p.view.papers[0]?.text === "Queime depois de ler." && p.log.at(-1).paper === leaf.id, "mostrada, chega a quem joga");
await g.send({ t: "folha.mostrar", paperId: leaf.id, on: false });
await settle();
assert.equal(p.view.papers.length, 0, "recolhida, sai da mão");
console.log("ok  folha avulsa");

// A TV, aberta com a conta do mestre e com a de quem joga: as duas mostram a mesma coisa.
const tv = connect(gm, table, BASE, "?tela");
const tablet = connect(lia, table, BASE, "?tela");
await Promise.all([tv.ready, tablet.ready]);
await settle();
assert.ok(!/Refeitório|Mina do Uivo|"monster"|"maxHp"/.test(JSON.stringify(tv.frames)), "nem na primeira mensagem a visão do mestre chega à TV");
assert.ok(!JSON.stringify(tablet.frames).includes(letter), "bilhete de quem abriu a tela não aparece nela");
assert.deepEqual({ ...tv.view, you: 0 }, { ...tablet.view, you: 0 });
const present = g.frames.findLast((f) => f.t === "presentes");
assert.ok(present?.stage && present.online.length === 2, "a TV não conta como gente");
assert.equal((await tv.send({ t: "tela.por", cover: true })).t, "erro", "a tela só mostra");
await g.send({ t: "tela.por", cover: true });
await settle();
assert.deepEqual([tv.view.stage, tablet.view.stage, p.view.stage], [{ cover: true }, { cover: true }, null]);
await g.send({ t: "tela.por", cover: false });
tv.ws.close();
tablet.ws.close();
await settle();
assert.equal(g.frames.findLast((f) => f.t === "presentes").stage, false);
console.log("ok  tela da mesa");

// O maior mapa que existe, para caber numa mensagem só; e um bando posto num clique.
const big = { name: "Campo aberto", w: 60, h: 60, terrain: "g".repeat(3600), height: "0".repeat(3600), dark: "01".repeat(1800), rooms: [{ name: "Tudo", cells: [...Array(3600).keys()], notes: "n".repeat(2000) }], zones: [], pieces: Array.from({ length: 290 }, (_, i) => ({ kind: "monstro", monster: "orc", look: "orc", x: i % 60, y: Math.floor(i / 60), name: `Orc ${i + 1}`, hidden: true, ac: 14, attacks: [{ name: "Machado grande", hit: 6, dmg: "1d12+4", type: "cortante", strike: "corte" }] })) };
await g.send({ t: "mapa.trazer", map: big });
await settle();
const field = g.view.maps.find((m) => m.name === big.name);
assert.ok(field && !field.active, "chega sem sair da mesa onde estão");
assert.ok(!JSON.stringify(p.view).includes("Campo aberto"), "quem joga não sabe que há outro mapa");
await g.send({ t: "peca.por", mapId: field.id, x: 30, y: 30, what: { kind: "monstro", monster: "goblin" }, count: 4 });
g.ws.send(JSON.stringify({ t: "ver", mapId: field.id }));
await settle();
assert.equal(g.view.tokens.filter((t) => /^Goblin [1-4]$/.test(t.name)).length, 4);
assert.equal(g.view.tokens.length, 294);
await g.send({ t: "mapa.apagar", mapId: field.id });
g.ws.send(JSON.stringify({ t: "ver" }));
await settle();
console.log("ok  bando e mapa em arquivo");

await g.send({ t: "sessao.abrir" });
await g.send({ t: "narrar", text: "A ponte range." });
await g.send({ t: "pv", tokenIds: [spot.id], delta: -50 });
await g.send({ t: "sessao.encerrar" });
await settle();
assert.match(g.view.recap.text, /A ponte range\.[\s\S]*Lobo/);
assert.equal(p.view.recap, null, "o rascunho do resumo é só do mestre");
await g.send({ t: "resumo.salvar", text: "O lobo caiu e a ponte aguentou." });
await g.send({ t: "sessao.abrir" });
await settle();
assert.ok(p.log.some((e) => e.kind === "resumo" && e.text === "O lobo caiu e a ponte aguentou."));
assert.equal(g.view.recap, null);
console.log("ok  na sessão passada");

p.ws.close();
await g.send({ t: "nevoa", mapId: map.id, cells: map.rooms.find((r) => r.name === "Refeitório").cells, revealed: true });
const back = connect(lia, table);
await back.ready;
assert.ok(back.view.map.revealed.split("1").length > p.view.map.revealed.split("1").length, "volta já com o que perdeu");
assert.ok(back.log.some((e) => e.kind === "rolagem"));
console.log("ok  queda e reconexão");

await gm.api("DELETE", `/api/tables/${table}/members/${back.view.you.userId}`);
await settle();
assert.match(back.out ?? "", /não está mais/);
const after = back.frames.length;
await g.send({ t: "rolar", formula: "1d20" });
await settle();
assert.equal(back.frames.length, after, "removido não recebe mais nada");
assert.equal((await lia.api("GET", "/api/tables")).data.tables.length, 0);
console.log("ok  remoção com socket aberto");

if (process.argv.includes("--deixar")) console.log(JSON.stringify({ table }));
else assert.equal((await gm.api("DELETE", `/api/tables/${table}`)).status, 200);
g.ws.close();
console.log("tudo certo");
