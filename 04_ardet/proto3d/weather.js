// ═══════════════════════════════════════
// ПОГОДА В ОБЪЁМЕ — дождь и красный полдень: когда идёт, сколько его и что о нём помнится. Чистый счёт: ни кадра, ни звука здесь нет
// (кадр — rainfall.js и render.js, звук — skysound.js, вещи — skythings.js). Записка — weave/SKY_3D_2026-12-31.md.
// Канон — src/content/world_cells.js WEATHER: одна погода на весь диск; первый дождь — подлинник, прочие — оттиски; красный полдень — минута.
// Слово автора 23.11: погода меняется медленно, спокойно и по нарастающей — от одной капли до дождя пять минут; резко — только внезапная гроза;
// погода не перебивает погоду. Числа оттисков — те же, что у плоской игры (src/render/weather.js, world/redNoon.js): сверяет тест.
//   Время здесь — секунды игры: игра закрыта — погода ждёт. Под землёй и в доме она идёт без странника, как и там.
//   Что в красный полдень в какую секунду — отдельным листом: noonplan.js.
// ═══════════════════════════════════════
import { NOON, noonAt, noonFlow, noonState, noonStill, NO_NOON } from './noonplan.js';
export { noonAt, noonFlow, noonStill, NO_NOON };
export const SKY = {
  // подлинник: сорок секунд. DROPS — первые капли, по одной; STEAM — пар над кольцом огня: встал, стоит, сошёл; RIM — огонь края: гаснет, его нет, возвращается.
  // Между «пар сошёл» и «огонь вернулся» — десять секунд, когда за краем видно то, что там есть: ничего.
  // Когда: ROAD секунд под открытым небом на дороге, но не раньше PLAY; кто не выходит из городка — на TOWN-й секунде
  FIRST: { LEN: 40, DROPS: [0.05, 2.4, 3.7, 4.5], RISE: [5, 11], FALL: [31, 39], STEAM: [7, 11, 50, 57], RIM: [7, 10, 66, 74], ROAD: 40, PLAY: 240, TOWN: 720 },
  // оттиски: раз в полминуты погода спрашивает, не пора ли; COOL — между началами
  COPY: { POLL: 30, COOL: 1200, P: 0.4, LEN: [450, 660], RISE: 300, FALL: 120 },
  // гроза — каждый пятый дождь; молния раз в GAP секунд, пока гроза в силе. NEG — сколько кадр негативом, BOLT — сколько видна сама молния
  STORM: { P: 0.2, LEN: [120, 210], RISE: 15, FALL: 60, GAP: [15, 45], FROM: 0.6, NEG: 0.05, BOLT: 0.34 },
  // красный полдень: жребий раз в сутки, P. Полным он становится ровно в полдень (расписание и час начала — noonplan.js). SURE — на каком прожитом под небом полдне он
  // выпадет, если жребий всё молчал: очень редкое должно случиться с каждым хоть раз. SEEN — сколько секунд надо простоять под ним, чтобы считалось, что видел
  NOON: Object.assign(NOON, { P: 0.25, SURE: 2, SEEN: 12 }),
  // мокрая земля: под полным дождём — за UP секунд, сохнет за DOWN
  WET: { UP: 15, DOWN: 210 },
  ACTS: 3,                                                 // сколько актов видно на доске: верхний и два края из-под него
};
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, ramp = (t, a, b) => sm((t - a) / (b - a));

// ── ПОДЛИННИК ── t — секунды от первой капли. k — сколько дождя; steam — пар вместо огня; rim — сколько огня на краю
export function firstAt(t) {
  const F = SKY.FIRST;
  return { k: t < 0 ? 0 : ramp(t, ...F.RISE) * (1 - ramp(t, ...F.FALL)), steam: ramp(t, F.STEAM[0], F.STEAM[1]) * (1 - ramp(t, F.STEAM[2], F.STEAM[3])), rim: 1 - ramp(t, F.RIM[0], F.RIM[1]) * (1 - ramp(t, F.RIM[2], F.RIM[3])) };
}
export const FIRST_END = SKY.FIRST.RIM[3];                  // когда от него не осталось ничего, кроме лужи

// ── ОГИБАЮЩАЯ ОТТИСКА ── q: { storm, t, len }: подъём, держится, спад
export function envelope(q) {
  if (!q || !(q.t >= 0) || q.t >= q.len) return 0;
  const S = q.storm ? SKY.STORM : SKY.COPY;
  return cl(Math.min(q.t / S.RISE, (q.len - q.t) / S.FALL));
}
// сколько капель: от одной — куб силы (первая минута — капля в секунду-две, к середине — редкий дождь, к пятой — дождь)
export const dropsOf = k => cl(k) ** 3;

// ── ПАМЯТЬ ──
const KEY = 'ardet3d_sky', num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
export const pickSky = d => {
  const o = d && typeof d === 'object' && !Array.isArray(d) ? d : {}, c = o.cur && typeof o.cur === 'object' ? o.cur : null, s = o.bolt && typeof o.bolt === 'object' && [o.bolt.x, o.bolt.y].every(Number.isFinite) ? o.bolt : null;
  return { play: num(o.play), road: num(o.road), first: o.first === true, rains: Math.floor(num(o.rains)), cool: Math.min(num(o.cool), SKY.COPY.COOL),
    cur: c && num(c.len) > 0 && num(c.t) < num(c.len) ? { storm: c.storm === true, t: num(c.t), len: Math.min(num(c.len), SKY.COPY.LEN[1]) } : null,
    wet: cl(num(o.wet)), noons: Math.floor(num(o.noons)), seen: Math.floor(num(o.seen)), lot: Number.isInteger(o.lot) ? o.lot : null, red: o.red === true, nd: Number.isInteger(o.nd) ? o.nd : null, run: Number.isInteger(o.run) ? o.run : null,      // nd — сутки, чей полдень уже сочтён; run — в какие сутки он красный и идёт
    acts: Array.isArray(o.acts) ? [...new Set(o.acts.filter(Number.isInteger))].sort((a, b) => a - b).slice(-SKY.ACTS) : [],
    bolt: s ? { x: s.x, y: s.y, id: typeof s.id === 'string' ? s.id : null } : null, sub: o.sub === true, roofed: num(o.roofed), rained: num(o.rained), fish: Number.isInteger(o.fish) ? o.fish : null, blue: o.blue === true, film: Array.isArray(o.film) && o.film.length === 2 && o.film.every(v => Number.isFinite(v) && v >= 0 && v <= 1.5) ? o.film.slice() : null, lean: Array.isArray(o.lean) && o.lean.length === 2 && o.lean.every(v => Number.isFinite(v) && Math.abs(v) < 1) ? o.lean.slice() : null };   // roofed, rained — сколько этого дождя переждал под крышей и сколько он шёл; fish — сутки, в которые он кончился для того, кто его не видел; blue — в лужах вода подлинника, с дневным небом; film — насколько её затянуло бензином и как мокро было на пике (oilfilm.js); lean — куда косил подлинник: он один, и лист Хиросигэ у вокзала помнит его угол
};
export const skyMem = pickSky(null);
let still = false;                                         // снимок (?rain=, ?noon=, ?wet=, ?tk=): в память ни слова
export function loadSky(d) { Object.assign(skyMem, pickSky(d)); }
try { loadSky(JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'null')); } catch (e) { /* не помнится */ }
export function saveSky() { if (still) return; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...skyMem })); } catch (e) { /* не помнится */ } }
export const SKY_KEY = KEY;

// ── СЕЙЧАС ── first — секунды подлинника (или −1), noon — секунды полудня (или −1), under — сколько простоял под ним; bolt — секунды от удара и куда; next — до
// следующего; fix — постоянные числа снимка
export const skyNow = { first: -1, noon: -1, under: 0, bolt: null, next: 0, poll: SKY.COPY.POLL, fix: null, saveIn: 5 };
// ?rain=first | storm | copy | 0…1 (стоит на этой силе) | off · &rainT=сек — с какой секунды · ?noon=1 — сейчас, 0…1 — стоит на доле, off · ?noonT=сек — полдень с этой секунды · ?wet=0…1 · ?first=done — подлинник уже был
export function flagSky(Q) {
  const g = k => { try { return Q.get(k); } catch (e) { return null; } }, r = g('rain'), n = g('noon') ?? (g('noonT') !== null ? '1' : null), w = g('wet'), at = +g('rainT') || 0, f = {};
  if (r === null && n === null && w === null && g('first') === null && g('bolt') === null && g('acts') === null) { if (g('tk') !== null) { still = true; Object.assign(skyMem, pickSky(null)); } return; }   // стоящий мир (?tk=) — всегда ясный, что бы ни помнилось
  still = true; Object.assign(skyMem, pickSky(null), { first: g('first') !== null || (r !== null && r !== 'first') });
  if (w !== null && !isNaN(+w)) { skyMem.wet = cl(+w); f.wet = skyMem.wet; }
  if (r === 'first') { skyMem.first = false; skyNow.first = at; }
  else if (r === 'storm') skyMem.cur = { storm: true, t: Math.max(at, 0), len: SKY.STORM.LEN[1] };
  else if (r === 'copy') skyMem.cur = { storm: false, t: at || SKY.COPY.RISE, len: SKY.COPY.LEN[1] };
  else if (r !== null && r !== '' && !isNaN(+r)) { f.k = cl(+r); if (w === null) skyMem.wet = f.wet = cl(+r * 1.4); }
  if (+g('acts') > 0) skyMem.acts = Array.from({ length: Math.min(SKY.ACTS, +g('acts')) }, (_, i) => i - 9);          // ?acts=2 — два красных полдня уже были (доска канцелярии, журнал гномона)
  if (r === 'off' || r === '0') f.off = true;
  if (g('bolt') !== null) { skyMem.cur ||= { storm: true, t: SKY.STORM.RISE + 1, len: SKY.STORM.LEN[1] }; f.k ??= 0.9; skyMem.wet = f.wet ??= 0.9; skyNow.bolt = { t: +g('bolt') || 0, seed: +g('seed') || 7, at: null }; }   // ?bolt=сек — столько после удара
  if (n === '1') skyNow.noon = cl(+g('noonT') || 0, 0, NOON.LEN); else if (n === 'off') f.noNoon = true; else if (n !== null && n !== '' && !isNaN(+n)) f.noon = cl(+n);
  if (Object.keys(f).length) skyNow.fix = f;
}

// пора ли подлиннику: наиграно и пройдено довольно. Ждёт он только странника под открытым небом (env.open: крышу над ним спрашивают заранее — main.js weatherStep)
export const firstDue = () => !skyMem.first && skyNow.first < 0 && skyMem.play >= SKY.FIRST.PLAY && (skyMem.road >= SKY.FIRST.ROAD || skyMem.play >= SKY.FIRST.TOWN);
// ── ШАГ ── env: { sky — странник под открытым небом и ничем не занят, out — под небом, ring, phase, day, rnd }. Отдаёт события: 'first', 'firstEnd', 'rain', 'rainEnd',
// 'strike', 'noon', 'noonEnd'. hold — съел спорынью (main.js eatStep): идущее идёт своим чередом, нового погода не начинает, сегодняшний полдень пропадает
export function skyStep(dt, env) {
  const M = skyMem, N = skyNow, ev = [], rnd = env.rnd || Math.random, fix = N.fix || {}, done = () => { if (ev.length || (N.saveIn -= dt) <= 0) { N.saveIn = 5; saveSky(); } return ev; };
  M.play += dt; if (env.sky && env.ring >= 1) M.road += dt;
  // подлинник
  if (N.first >= 0) {
    const was = N.first; N.first += dt;
    if (was < SKY.FIRST.LEN && N.first >= SKY.FIRST.LEN) { M.first = true; M.cool = SKY.COPY.COOL; ev.push('firstEnd'); }
    if (N.first >= FIRST_END) N.first = -1;
  } else if (!M.first && !fix.off && fix.k === undefined && N.noon < 0 && !env.hold && env.sky && env.open !== false && firstDue()) { N.first = 0; ev.push('first'); }
  // оттиски: пока подлинника не было, копировать нечего
  if (M.cool > 0) M.cool = Math.max(0, M.cool - dt);
  if (M.cur) { M.cur.t += dt; if (envelope(M.cur) > 0.4) { M.rained += dt; if (env.roof) M.roofed += dt; } if (M.cur.t >= M.cur.len) { M.fish = M.rained > 20 && M.roofed > 0.8 * M.rained ? env.day : null; M.rained = M.roofed = 0; M.cur = null; N.bolt = null; ev.push('rainEnd'); } }
  else if (M.first && !fix.off && !env.hold && fix.k === undefined && N.first < 0 && N.noon < 0 && (N.poll -= dt) <= 0) {
    N.poll = SKY.COPY.POLL;
    if (M.cool <= 0 && rnd() < SKY.COPY.P) {
      const storm = rnd() < SKY.STORM.P, [a, b] = storm ? SKY.STORM.LEN : SKY.COPY.LEN;
      M.cur = { storm, t: 0, len: a + (b - a) * rnd() }; M.cool = SKY.COPY.COOL; M.rains++; N.next = SKY.STORM.GAP[0] * (0.4 + rnd()); ev.push('rain');
    }
  }
  // молния: только в грозу, когда она в силе
  if (N.bolt && (N.bolt.t += dt) > 12) N.bolt = null;
  if (M.cur && M.cur.storm && !N.next) N.next = SKY.STORM.GAP[0] * (0.4 + rnd());                              // гроза пережила закрытую игру: удар — не в первую же секунду
  if (M.cur && M.cur.storm && !env.hold && envelope(M.cur) > SKY.STORM.FROM && (N.next -= dt) <= 0) { const [a, b] = SKY.STORM.GAP; N.next = a + (b - a) * rnd(); N.bolt = { t: 0, seed: Math.floor(rnd() * 1e6), at: null }; ev.push('strike'); }
  // мокрая земля
  const k = rainNow();
  M.wet = fix.wet !== undefined ? fix.wet : cl(M.wet + (k > 0.02 ? dt / SKY.WET.UP * k * k : -dt / SKY.WET.DOWN));
  // красный полдень: жребий — на рассвете суток; дождь его не пускает: погода не перебивает погоду. Полдень под небом прожит — считается
  const Z = SKY.NOON, rain = !!M.cur || N.first >= 0;
  if (M.lot !== env.day) { M.lot = env.day; M.red = rnd() < Z.P; }
  const due = (env.phase - Z.AT) * Z.DAY;                                                                    // какая сейчас секунда полудня по часам мира
  if (N.noon >= 0) {
    const was = N.noon; N.noon += dt; if (N.clock && due - N.noon > 0.5) N.noon = Math.min(due, Z.LEN);      // погода стояла, а часы шли (веки, перенос) — догоняет: полным он становится ровно в полдень
    if (env.out && noonFlow(N.noon) > 0.5) N.under += dt;
    if (was < Z.LEN && N.noon >= Z.LEN) { M.acts = [...new Set([...M.acts, env.day])].sort((a, b) => a - b).slice(-SKY.ACTS); if (N.under >= Z.SEEN) M.seen++; N.noon = -1; N.clock = false; M.run = null; N.under = 0; ev.push('noonEnd'); }
  } else if (!fix.noNoon && fix.noon === undefined && due >= 0 && N.noonDay !== env.day && (env.phase < Z.END || (M.run === env.day && due < Z.LEN))) {      // страницу перезагрузили посреди полдня — он идёт с той же секунды
    N.noonDay = env.day; if (env.hold && M.run !== env.day) return done(); if (M.nd !== env.day) { M.nd = env.day; if (env.out) M.noons++; }
    if (M.run === env.day || (!rain && (M.red || (env.out && !M.seen && M.noons >= Z.SURE)))) { M.run = env.day; N.noon = due; N.clock = true; N.under = 0; ev.push('noon'); }
  }
  return done();
}
// сила дождя сейчас: у подлинника — своя кривая, у оттиска — огибающая
export const rainNow = () => { const f = skyNow.fix; if (f && f.k !== undefined) return f.k; return skyNow.first >= 0 ? firstAt(skyNow.first).k : envelope(skyMem.cur); };
export const isFirst = () => skyNow.first >= 0;
export const redNow = () => { const f = skyNow.fix; return f && f.noon !== undefined ? f.noon : noonAt(skyNow.noon); };
// всё о полдне сейчас (noonplan.js noonState): фронт, ровный ход, уход, съезд чёрной формы, свет, ветер, слова
export const noonNow = (calm = false) => { const f = skyNow.fix; return f && f.noon !== undefined ? noonStill(f.noon) : skyNow.noon >= 0 ? noonState(skyNow.noon, calm) : NO_NOON; };
// текст на время полудня: буквы — точками, форма строки остаётся, чтения нет (world/redNoon.js smear — та же мерка)
export const smear = s => String(s).replace(/[\p{L}\p{N}]/gu, '·');
export function _resetSky(d = null) { still = false; Object.assign(skyMem, pickSky(d)); Object.assign(skyNow, { first: -1, noon: -1, under: 0, bolt: null, next: 0, poll: SKY.COPY.POLL, fix: null, saveIn: 5, noonDay: undefined }); }
