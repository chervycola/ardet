// ═══════════════════════════════════════
// АВТОБЕГАЛКА — странник идёт сам (?auto=1). Слово автора 01.01.2027: «можешь сделать автобегалку, чтобы я накидывал музыку, пока ты проходишь?» Записка — weave/AUTORUN_2027-01-01.md.
//   Проходит он по-настоящему, теми же ногами: отсюда выходит только то, что у гостя в руках, — куда шагнуть (f, s), куда повернуть голову, когда нажать F. Упоры, швы, погода, пожар, разговор, край — те же, и
//   ничего из правил здесь не обходится. Просыпается, выходит к костру, говорит с W, идёт дорогой через девять колец, у огня играет с W партию, выходит в пустыню, падает — и снова дома, другой стороной.
//   Каждое место длится столько, сколько его трек (tape): странник считает, сколько осталось, сколько ещё идти до черты, и на разницу ходит смотреть вещи. Кончился трек — переступает. Трека нет — NONE секунд.
//   Ход расписан сценариями — генераторами: строка за строкой, что он делает; каждый шаг мира сценарий просыпается на один yield. Сменилось место — начинается сценарий нового места.
//   Дорога — autopath.js, взгляд — autogaze.js, файлы — autotracks.js, опись и строка — autoui.js, память и мышь — autoearly.js. Без ключа здесь не зовётся ничего (main.js: AUTO — null).
// Чистый модуль: мир и руки приходят снаружи (H — main.js), ни страницы, ни случая (test/autorun.mjs).
// ═══════════════════════════════════════
import { RINGS, RINGS_D, RING_EDGE, TOWN, warpedDist, ringAt, rimPoint, rimPerim, rimFrac } from '../src/world/disc.js';
import { waterAt } from '../src/world/lake.js';
import { GATE_PTS, OUTER, BAND, depthOut } from './rimgeo.js';
import { PATH_THINGS, PATH_BUILDS } from './pathways.js';
import { burnMem, loadBurn, saveBurn, allWalked, TOWN_S } from './burn.js';
import { edgeMem, saveEdge } from './edge.js';
import { makeField, route, follow, lenOf } from './autopath.js';
import { makeGazer, gazeTurn, gazeFree, breathe, yawTo, pitchTo, fitDist, tiltFor, wrap } from './autogaze.js';
import { PLACES, SIDES } from './autotracks.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const WALK = 46, RUN = 104;                         // шаг и бег гостя (main.js)
// NONE — сколько длится место без трека; HANDS — через сколько после рук странник идёт дальше сам; PAPER — сколько стоит бумага, открывшаяся сама; STOP — сколько смотрят на вещь; HOLD — за сколько единиц до черты ждут конца трека: переступают её, когда доиграл последний такт, и новый трек вступает тут же, вместе с первым распустившимся стежком
// FIRE — сколько нужно у огня края: разговор, партия, проход; с других сторон — ещё постоять перед своим огнём и шов
export const AUTO = { NONE: 90, HANDS: 6, PAPER: 5.5, STOP: [7, 14], HOLD: 84, STUCK: 1.1, LID: 50, FIRE: [62, 84] };
export const autoOn = Q => Q.get('auto') === '1' || Q.get('stage') === '1' || (typeof window !== 'undefined' && window.ARDET_AUTO === 1);

// ── ЛЕНТА ── что играет на этом месте и сколько осталось. audio() — ArdetAudio (или null), has(id) — есть ли файл. Часы — самого трека; встали (звук ещё не разрешён) — свои
export function makeTape({ audio = () => null, has = () => false, lost = () => {}, none = AUTO.NONE } = {}) {
  // pace — во сколько раз часы трека быстрее часов мира: на слабой машине шаг мира укорочен, и «осталась минута» трека — это сорок секунд ходьбы. left — в секундах мира
  const T = { id: null, t: 0, st: 'none', len: null, at: 0, still: 0, wait: 0, pace: 1, sum: [0, 0] }, A = () => { const a = audio(); return a && a.auto ? a : null; };
  // место сменилось — его трек сразу и с начала; файла нет — тишина. Звук ещё не разрешён (страница обновилась сама, нажатия не было) — трек вступит с первым нажатием, а время идёт
  T.enter = (id, hold = false) => { const a = A(); Object.assign(T, { id, t: 0, len: null, at: 0, still: 0, wait: 0, asked: false, more: false, st: 'none' }); if (!a) return; a.auto.onend = (q, gone) => { if (gone) lost(q); if (q === T.id) { T.more = false; T.st = gone ? 'none' : 'over'; } }; if (has(id)) { T.st = 'load'; ask(a); } else if (!hold) a.auto.stop(); };      // hold — своего трека здесь нет: пусть доигрывает прежний
  const ask = a => { if (a.unlocked && !T.asked) { T.asked = true; T.wait = 0; a.auto.play(T.id); } };
  // трек кончился, а идти ещё далеко (у девятого кольца проход один, и с востока к нему три километра вдоль огня) — он же ещё раз, а не тишина. Место от этого дольше не длится: осталось — ноль
  T.encore = () => { const a = A(); if (T.st !== 'over' || !a || !a.unlocked || !has(T.id)) return false; T.more = true; a.auto.play(T.id); return true; };
  T.next = id => { const a = A(); if (a && id && has(id)) a.auto.next(id); };
  T.step = dt => {
    T.t += dt; const a = A(); if (!a || T.st === 'none' || T.st === 'over') return;
    if (T.st === 'load') { ask(a); if (!T.asked) return; T.wait += dt; if (a.nowPlaying === T.id) { T.st = 'play'; T.t = 0; } else if (T.wait > 15) T.st = 'none'; return; }
    const at = a.time || 0; if (at > T.at && at - T.at < 2) T.sum[0] += at - T.at; T.sum[1] += dt; if (T.sum[1] > 4) { T.pace += (clamp(T.sum[0] / T.sum[1], 0.8, 5) - T.pace) * 0.5; T.sum = [0, 0]; }
    T.len = a.auto.len; T.still = at > T.at + 1e-4 ? 0 : T.still + dt; T.at = at; if (T.still < 3) T.t = at; else if (T.len && T.t >= T.len) { T.st = 'over'; a.auto.stop(); }
  };
  Object.defineProperty(T, 'left', { get: () => (T.st === 'over' ? 0 : T.st === 'play' ? (T.len ? Math.max(0, T.len - T.t) / Math.max(1, T.pace) : none) : Math.max(0, none - T.t)) });
  Object.defineProperty(T, 'whole', { get: () => (T.st === 'play' && T.len ? T.len : none) });
  T.none = none; return T;
}

// ── СТРАННИК ──
export function makeAuto(H) {
  const { S, W, keys } = H, sideOrder = SIDES.map(q => q[0]);
  let N = null, CX = 0, CY = 0, dt = 0, F = null, fieldOf = null, fieldN = -1, life = null, lifeKey = '', seed = 20270101, was = null, late = 0;
  const G = makeGazer(), run = { x: 0, y: 0, v: 0, on: false }, log = { stuck: 0, plans: 0, lids: 0, deeds: 0, lost: 0, way: 0, visits: [], rings: [], say: '', turns: 0, top: 0 };
  const me = { side: 'south', loop: 0, metW: false, hands: 0, gazeHands: 0, stand: false, paper: 0, byHand: false, special: null, guard: null, jump: null, ashes: false, leapt: false, from: null, next: null, fell: false, gate: false, far: null, high: 0 };      // ashes — идёт среди развалин; leapt — в этот поход автор его переносил; high — самое дальнее кольцо этого похода; far — сколько секунд ещё идти до смены места, если трек уже кончился
  const tape = H.tape || makeTape({ audio: H.audio, has: id => A.has(id), lost: id => A.onlost(id) });
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, among = (a, b) => a + (b - a) * rnd();

  // ── МИР ГЛАЗАМИ ИДУЩЕГО ── упоры этой сцены: пересобралась — собираются заново
  // guard — { n, side, e0, e1, at }: пока гуляет, за черты этого кольца не заходит. Наружу и назад черты разные (main.js LINES, lineStep): назад эпоха меняется и в сотнях единиц за кромкой, но только если идти к городку, —
  // поэтому из той полосы (strip) выходят вдоль и наружу, а вошедшему в кольцо обратно в неё хода нет (stepOk): черта у дороги дальше, чем в поле, и к дороге полоса сама набегает сбоку. Стоит уже за чертой — дальше нельзя, обратно можно. out — пора уходить: наружу открыто, а назад по-прежнему нет
  const fence = (n, side) => ({ n, side, e0: RING_EDGE[n - 1], e1: RING_EDGE[n], at: warpedDist(S.x, S.y) });
  const inside = (x, y) => x > TOWN.x0 + 14 && x < TOWN.x1 - 14 && y > TOWN.y0 + 14 && y < TOWN.y1 - (nearest(road('south'), x, y, 0, 20)[1] < 300 ? 175 : 14);      // у южных ворот эпоха меняется ещё в городке (main.js GATE)
  const zoneOk = (x, y) => { const g = me.guard; if (!g) return true; if (g.n === 0) return inside(x, y) || !inside(S.x, S.y); if (H.sideOf(x, y) !== g.side) return false; const d = warpedDist(x, y); if (d > g.e0 + 480 && d < g.e1 - 400) return true;
    if (d <= g.e0 + 480 && d < Math.min((g.n > 1 ? H.linesAt(g.n - 1, g.side, x, y)[2] : 0) + 30, g.at - 2)) return false; return g.out || d < g.e1 - 400 || d < Math.max(g.n < RINGS ? H.linesAt(g.n, g.side, x, y)[0] - 46 : RINGS_D - 24, g.at + 2); };
  const strip = (x, y, d = warpedDist(x, y)) => { const g = me.guard; return !!g && g.n > 1 && d <= g.e0 + 480 && d <= H.linesAt(g.n - 1, g.side, x, y)[1] + 30; };
  const stepOk = (x0, y0, x1, y1) => { const g = me.guard; if (!g || g.n < 2) return true; const d = warpedDist(x1, y1); if (!strip(x1, y1, d)) return true; const d0 = warpedDist(x0, y0); return strip(x0, y0, d0) && d - d0 > -0.22 * dist(x0, y0, x1, y1); };
  // у огня края жар вяжет ноги: ближе тридцати единиц к нему не подходят, пока не пора в проход (me.gate)
  const shut = (x, y) => waterAt(x, y) === 2 || H.fire(x, y) || !zoneOk(x, y) || (!me.gate && N.zone.ring === RINGS && warpedDist(x, y) > RINGS_D - 30);
  function field() {
    if (F && fieldOf === N.blockers && Math.abs(fieldN - N.blockers.length) < 1) return F; const extra = F && fieldOf === N.blockers ? F.extra : [];
    F = makeField({ blockers: N.blockers, solids: N.solids, holds: H.holds, inSlab: H.inSlab, blocked: (x, y, list) => W.isBlocked(x - 6, y - 23, list, null), mid: [CX, CY], foot: H.foot, shut, step: stepOk, door: b => b.door }); F.extra = extra; if (N.zone.ring <= RINGS) sights = allSights(); fieldOf = N.blockers; fieldN = N.blockers.length; return F;
  }
  const eyeY = () => S.camY || H.foot(S.x, S.y) + 21;

  // ── ВЗГЛЯД ── на что смотрит: way — вперёд по дороге, at — на точку (x, y, z), thing — на вещь. Поверх — короткие взгляды в сторону, пока идёт
  const eyes = { on: null, k: 1, glance: null, next: 3, seen: new Map(), pan: null };
  const look = (on, k = 1) => { eyes.on = on; eyes.k = k; };
  let sights = [];                                         // что видно с дороги: постройки, вещи путей, фигуры — { id, x, y, z, r }
  function gazeStep() {
    const o = eyes.on, e = eyeY(); let to = null;
    if (run.on && !eyes.pan) { eyes.next -= dt; if (!eyes.glance && eyes.next <= 0) { eyes.glance = pickGlance(); eyes.next = among(3.5, 8); } } else if (!run.on) eyes.glance = null;
    if (eyes.glance) { const g = eyes.glance; g.t -= dt; const a = Math.abs(wrap(yawTo(S.x, S.y, g.x, g.y) - Math.atan2(-run.x, run.y))), d = dist(S.x, S.y, g.x, g.y); if (g.t <= 0 || a > 1.45 || d < g.r + 12) eyes.glance = null; else to = { yaw: yawTo(S.x, S.y, g.x, g.y), pitch: pitchTo(d, g.z - e), k: 0.8 }; }
    if (!to && o) { if (o.yaw !== undefined) to = { yaw: o.yaw, pitch: o.pitch || 0, k: eyes.k }; else { const d = Math.max(6, dist(S.x, S.y, o.x, o.y)); to = { yaw: yawTo(S.x, S.y, o.x, o.y), pitch: o.tilt !== undefined ? o.tilt : pitchTo(d, o.z - e), k: eyes.k }; } }
    if (!to) to = { yaw: S.yaw, pitch: 0, k: 0.5 };
    if (N.talk) to.pitch -= 0.24;                            // лист беседы занимает низ кадра: лицо W — над ним
    if (o && o.down !== undefined && !eyes.glance) to.down = o.down; const b = breathe(S.t, me.loop), p = eyes.pan ? eyes.pan(S.t) : [0, 0]; to.yaw += b[0] + p[0]; to.pitch += b[1] + p[1];
    const w = gazeTurn(G, S, to, dt, H.calm); log.top = Math.max(log.top, w);
  }
  // падает: рядом встал W — взгляд на нём; нет его — голова докатывается и стоит
  function fallGaze() { const w = N.dog; gazeTurn(G, S, w ? { yaw: yawTo(S.x, S.y, w.x + CX, w.z + CY), pitch: 0.06, k: 0.8 } : { yaw: S.yaw, pitch: S.pitch }, dt, H.calm); }
  function pickGlance() {
    const way = Math.atan2(-run.x, run.y); let best = null, bs = 0;
    for (const q of sights) { const d = dist(S.x, S.y, q.x, q.y); if (d < q.r + 40 || d > 620 + q.r) continue; const a = Math.abs(wrap(yawTo(S.x, S.y, q.x, q.y) - way)); if (a < 0.2 || a > 1.25) continue; const old = S.t - (eyes.seen.get(q.id) ?? -1e9); if (old < 40) continue; const s = (q.w || 1) * (q.r + 30) / (d + 60) * (1.3 - a * 0.6) * (0.7 + 0.6 * rnd()); if (s > bs) { bs = s; best = q; } }
    if (!best || bs < 0.12 || hidden(S.x, S.y, { x: best.x, y: best.y, z: best.z - 30, h: 60, r: best.r }) > 0.7) return null; eyes.seen.set(best.id, S.t); return { ...best, t: among(1.9, 3.4) };
  }

  // ── НОГИ ── куда хочет идти (единичный вектор) и как быстро: скорость набирается и сходит, а не щёлкает
  const go = (x, y, v) => { const l = Math.hypot(x, y); if (l > 1e-6) { const k = run.on ? 1 - Math.exp(-dt * 7) : 1, nx = run.x + (x / l - run.x) * k, ny = run.y + (y / l - run.y) * k, n = Math.hypot(nx, ny) || 1; run.x = nx / n; run.y = ny / n; } run.to = v; run.on = v > 0; };
  const halt = () => { run.to = 0; run.on = false; };
  const moved = () => (was ? dist(S.x, S.y, was[0], was[1]) : 0);

  const quiet = () => Math.hypot(G.w[0], G.w[1]) < 0.05;   // голова остановилась: за дело берутся, досмотрев
  // ── СЦЕНАРИИ: мелкое ── ждать sec секунд (или пока fn не скажет «хватит»)
  function* wait(sec, fn = null) { for (let t = 0; t < sec; t += dt) { if (fn && fn(t)) return; yield; } }
  // путь по точкам P (дорога, дуга, одна цель): кусками впереди себя, в обход упоров. o: near — как близко подойти; speed — ед/с (число или функция); stop — хватит ли; eye — куда смотреть (нет — вперёд по дороге);
  // tight — узкое место (дом). Отдаёт 'ok', 'stop' или 'lost'
  function* walk(P, o = {}) {
    let k = ahead(P), w = null, job = null, kj = 0, stuck = 0, tries = 0, lastF = null, left = 0, hung = 0; const near = o.near ?? 9, pad = o.tight ? 1.5 : 5, cell = o.tight ? 3 : 9, end = P[P.length - 1];
    for (;;) {
      if (N.talk) { halt(); yield; continue; }
      const f = field(); if (o.stop && o.stop()) { halt(); return 'stop'; }
      if (f !== lastF) { if (lastF) k = ahead(P); lastF = f; w = null; job = null; }                              // мир пересобрался — путь заново, от того места, где он
      if (!job && k < P.length && (!w || left < 150)) { const from = w ? w.P[w.P.length - 1] : [S.x, S.y], L = []; let s = 0, at = from, i = k; while (i < P.length && (s < 380 || !L.length || (s < 1500 && !f.free(at[0], at[1], pad + 2)))) { s += dist(at[0], at[1], P[i][0], P[i][1]); at = P[i]; L.push(at); i++; } log.plans++; kj = k; job = weave(f, from, L, { pad, cell, last: i >= P.length, near }); }
      if (job) { const r = job.next(); if (r.done) { job = null; const q = r.value; k = kj + q.used; if (q.pts.length > 1) { if (w) w.P.push(...q.pts.slice(1)); else w = { P: q.pts, i: 0, off: 0 }; hung = q.broken ? hung + 1 : 0; } else if (q.broken) hung++; if (hung > 2 && !w) { halt(); return lost('не сложился путь'); } if (q.broken && hung > 2) k = P.length; } }
      if (!w) { halt(); if (!job && k >= P.length) return lost('пути нет'); yield; continue; }
      const q = follow(f, w, S.x, S.y, clamp(16 + Math.hypot(S.vx, S.vz) * 0.5, 20, 62)), more = k < P.length || !!job, d = dist(S.x, S.y, end[0], end[1]); left = q.left;
      if (!more && (left < near || d < near)) { halt(); return d < near * 3 + 14 ? 'ok' : lost('путь короче цели: ' + Math.round(d)); }                  // путь кончился раньше цели — ближе не подойти
      const v0 = typeof o.speed === 'function' ? o.speed() : o.speed || WALK, v = more && left > 30 ? v0 : Math.min(v0, Math.max(14, Math.sqrt(84 * Math.max(0, left - near * 0.5)))); go(q.to[0] - S.x, q.to[1] - S.y, v);
      if (o.eye) o.eye(q); else look(far(q), 0.75);
      // упёрся: хочет идти, а стоит. Здесь поле соврало — запомнить место и обойти
      stuck = run.v > 10 && moved() < 0.28 * Math.min(v, run.v, N.drag > 0 ? 12 : 999) * dt ? stuck + dt : Math.max(0, stuck - dt * 2);      // засмотрелся на ладонь (ember.js) — шаг замедляет сама игра
      if (stuck > AUTO.STUCK || w.off > 60) { stuck = 0; log.stuck++; log.at = [Math.round(S.x), Math.round(S.y)]; if (++tries > 3) { halt(); return lost('упёрся четырежды'); } f.extra.push({ x: S.x + run.x * 9, y: S.y + run.y * 9, r: 8 }); if (f.extra.length > 12) f.extra.shift(); w = null; job = null; k = ahead(P); }
      yield;
    }
  }
  const lost = why => { log.why = [why, Math.round(S.x), Math.round(S.y)]; return 'lost'; };
  const far = q => { const a = q.at(190); return { x: a[0], y: a[1], z: H.ground(a[0], a[1]) + 20 }; };       // вперёд по дороге, на уровне глаз того, кто там встал бы
  // первая точка P, что ещё впереди
  const ahead = P => { let b = 0, bd = Infinity; for (let i = 0; i < P.length; i++) { const d = dist(S.x, S.y, P[i][0], P[i][1]); if (d < bd) { bd = d; b = i; } } return b < P.length - 1 && (bd < 30 || dist(S.x, S.y, P[b + 1][0], P[b + 1][1]) < dist(P[b][0], P[b][1], P[b + 1][0], P[b + 1][1])) ? b + 1 : b; };
  // сложить свободный путь из from через L: где прямая видна — прямо, где нет — в обход (A*). Отдаёт { pts, used — сколько точек L позади, broken — дальше не пройти }
  function* weave(f, from, L, { pad, cell, last, near }) {
    const pts = [from]; let a = from, i = 0;
    while (i < L.length) {
      const b = L[i]; if (f.free(b[0], b[1], pad) && f.sees(a[0], a[1], b[0], b[1], pad)) { pts.push(b); a = b; i++; continue; }
      // точка в упоре или за углом — искать до следующей свободной; и та бывает карманом внутри постройки, куда не войти, — тогда до той, что за ней
      let j = i, got = null; const skip = d => { while (j < L.length - 1 && (!f.free(L[j][0], L[j][1], pad + 2) || dist(a[0], a[1], L[j][0], L[j][1]) < d)) j++; };
      for (const [d, pd, mg] of [[70, pad, 240], [230, pad, 300], [420, pad, 420], [70, Math.min(pad, 2), 460]]) { if (d === 70) j = i; const j0 = j; skip(d); if (d > 70 && j === j0) continue; const job = route(f, a, L[j], { pad: pd, cell, near: j === L.length - 1 && last ? Math.max(cell, near * 0.8) : cell * 1.6, margin: mg, burst: 260 }); for (;;) { const r = job.next(); if (r.done) { got = r.value; break; } yield; } if (got.whole) break; }
      if (got.pts.length > 1) { pts.push(...got.pts.slice(1)); a = pts[pts.length - 1]; } i = j + 1; if (!got.whole) return { pts, used: i, broken: true };
    }
    return { pts, used: i, broken: false };
  }
  // дойти до точки. Не вышло — под веком, на полсотни единиц ближе
  function* reach(x, y, o = {}) { const r = yield* walk([[x, y]], o); if (r === 'lost') { log.lost++; if (o.must) { yield* blink(x, y); return yield* walk([[x, y]], o); } } return r; }
  // веко: закрылось, странник на LID единиц ближе к (x, y), открылось. Последнее средство: застрять нельзя нигде. Моргает сам по себе (tick), а сценарий ждёт: сменись он на полпути — веко осталось бы закрытым
  let wink = null, dark = 0;
  function* blink(x, y) { halt(); if (N.lid.to > 0 || N.seam || wink) { yield* wait(1); return; } wink = winkTo(x, y); while (wink) yield; }
  function* winkTo(x, y) {
    const L = N.lid; log.lids++; log.winks = [...(log.winks || []).slice(-9), [Math.round(S.x), Math.round(S.y), lifeKey, (log.why || [])[0]]]; L.to = 1; L.sp = 3.2; for (let t = 0; t < 2 && N.lid.v < 1; t += dt) yield;
    const f = field(), d = dist(S.x, S.y, x, y) || 1; let best = null; f.extra.length = 0; for (const s of [AUTO.LID, 70, 100, 140, 30]) { if (s > d + 20) continue; for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const ux = (x - S.x) / d, uy = (y - S.y) / d, c = Math.cos(a), n = Math.sin(a), X = S.x + (ux * c - uy * n) * s, Y = S.y + (ux * n + uy * c) * s; if (f.free(X, Y, 6) && Math.abs(H.foot(X, Y) - H.foot(S.x, S.y)) < 60) { best = [X, Y]; break; } } if (best) break; }
    if (best) { S.x = best[0]; S.y = best[1]; S.vx = S.vz = 0; S.camY = H.foot(S.x, S.y) + 21; } N.lid.to = 0; N.lid.sp = 1.6;
  }

  // ── ДОРОГИ ── линия дороги стороны: точки, длина по ней, глубина
  const roads = {}, looked = new Map();                    // looked — что на этом месте уже смотрели: постоял, повели рукой, сменили трек — дальше идёт к другому
  function road(side) {
    if (roads[side]) return roads[side]; const l = W.arteryLines.find(q => q.id === 'road:' + side), P = l.pts.filter((_, i) => i % 3 === 0).map(p => [p.x, p.y]), s = [0], ring = P.map(p => ringAt(p[0], p[1])); for (let i = 1; i < P.length; i++) s.push(s[i - 1] + dist(P[i][0], P[i][1], P[i - 1][0], P[i - 1][1]));
    return roads[side] = { side, P, s, ring };
  }
  const nearest = (R, x, y, i0 = 0, i1 = R.P.length - 1) => { let b = i0, bd = Infinity; for (let i = i0; i <= i1; i++) { const d = dist(R.P[i][0], R.P[i][1], x, y); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
  // где на дороге сменится место после кольца n: первая точка за чертой (main.js linesAt — та же черта, что у гостя)
  function exitOf(R, n) { for (let i = 0; i < R.P.length; i++) { const [x, y] = R.P[i]; if (n === 0 ? R.ring[i] >= 1 : n >= RINGS ? warpedDist(x, y) > RINGS_D : warpedDist(x, y) > H.linesAt(n, R.side, x, y)[0]) if (R.ring[i] >= n) return i; } return R.P.length - 1; }
  // где ждать конца трека в городке: до ворот своей стороны не доходя. У южных эпоха меняется ещё в городке, за сто тридцать единиц (main.js GATE)
  function waitAt(side) { const [x, y] = road(side).P[0], d = side === 'south' ? 225 : 90, L = { south: [0, -1], north: [0, 1], east: [-1, 0], west: [1, 0], plain: [-0.7, 0.7] }[side], f = field(); for (const s of [0, 20, -20, 45, -45, 80, -80, 120, -120]) for (const e of [0, 30, -25, 70]) { const X = x + L[0] * (d + e) - L[1] * s, Y = y + L[1] * (d + e) + L[0] * s; if (f.free(X, Y, 8)) return [X, Y]; } return [x + L[0] * d, y + L[1] * d]; }
  const back0 = (R, i, d) => { let j = i; while (j > 0 && R.s[i] - R.s[j] < d) j--; return j; }, slice = (R, a, b) => (a <= b ? R.P.slice(a, b + 1) : R.P.slice(b, a + 1).reverse());
  // дорогой до точки to: с поля на неё выходят наискось вперёд, а не возвращаются к ближайшему месту
  const onward = (R, to) => { const [i, gap] = nearest(R, S.x, S.y); let j = i; if (i < to) while (j < to && R.s[j] - R.s[i] < gap * 0.9) j++; return slice(R, j, to); };
  // сколько секунд отсюда до точки i дороги шагом
  const toRoad = (R, i) => { const [k, gap] = nearest(R, S.x, S.y); return (Math.abs(R.s[i] - R.s[k]) + gap * 1.15) / WALK; };

  // ── ВЕЩИ ЭТОГО КОЛЬЦА ── постройки эпохи, вещи путей, жители с делом: где стоит, велика ли, с какой стороны на неё смотрят
  const rowOf = l => PATH_BUILDS[PATH_THINGS.indexOf(l)];
  function gather(n, side) {
    const out = [], R = road(side), here = (x, y) => ringAt(x, y) === n && H.sideOf(x, y) === side;
    for (const q of N.arch) { const x = q.X + CX, y = q.Z - q.D / 2 + CY; if (!here(x, y)) continue; out.push({ id: q.id, kind: 'arch', x, y, z: q.Y, h: q.h, r: Math.max(q.w, q.D) / 2, face: q.rot, far: fitDist(q.h, q.w / 2), w: 1 }); }
    for (const l of PATH_THINGS) { if (l.of) continue; const x = l.x + 10, y = l.y + 10; if (!here(x, y)) continue; const row = rowOf(l), o = row[6] || {}, [far, up] = o.view ? [Math.abs(o.view[0]), o.view[1]] : [120, 4], c = row[5] || [-30, 30, -30, 30], r = Math.max(c[1] - c[0], c[3] - c[2]) * row[2] / 2;
      const [k, gap] = nearest(R, x, y), j = back0(R, k, Math.max(0, Math.sqrt(Math.max(0, far * far - gap * gap)))), p = R.P[j]; out.push({ id: l.id, kind: 'path', x, y, z: H.ground(x, y), h: clamp(2 * Math.tan(up * Math.PI / 180) * far + 34, 24, 300), r: Math.min(r, 90), face: o.view && o.view[0] < 0 ? Math.PI : Math.atan2(p[0] - x, p[1] - y), far, w: 1.5, stay: o.stay || 0 }); }
    for (const q of N.targets) { if (!q.deed || !/^(folk_|am_)/.test(q.id || '')) continue; const x = q.X + CX, y = q.Z + CY; if (!here(x, y) || out.some(t => dist(t.x, t.y, x, y) < 60)) continue; const [k] = nearest(R, x, y), p = R.P[back0(R, k, 60)]; out.push({ id: q.id, kind: 'folk', x, y, z: H.ground(x, y), h: 34, r: 14, face: Math.atan2(p[0] - x, p[1] - y), far: 76, w: 0.9 }); }
    // мелочь вдоль дороги: велосипед у стены, витрина, указатель — когда трек длинный, а крупного мало
    for (const q of N.targets) { if (!q.name || q.room || !/^(st_|am_|trap_|act_)/.test(q.id || '')) continue; const x = q.X + CX, y = q.Z + CY; if (!here(x, y) || out.some(t => dist(t.x, t.y, x, y) < 70 + (t.kind === 'arch' ? t.r : 0))) continue; const [k, gap] = nearest(R, x, y); if (gap > 700) continue; const p = R.P[back0(R, k, 60)], g = H.ground(x, y); out.push({ id: q.id, kind: 'small', x, y, z: g, h: clamp((q.Y - g) * 2 + 8, 22, 70), r: 14, face: q.back && q.back.dir ? q.back.dir() + Math.PI : Math.atan2(p[0] - x, p[1] - y), far: 78, w: 0.5 }); }
    for (const t of out) { t.road = nearest(R, t.x, t.y)[0]; t.gap = dist(R.P[t.road][0], R.P[t.road][1], t.x, t.y); t.seen = looked.get(t.id) || 0; }
    return out.sort((a, b) => a.road - b.road);
  }
  // откуда смотреть: кругом по лицу вещи, с дали, где она вся в кадре; чистое место, ни стены, ни бугра между. Чем меньше крюк от (x, y) — тем лучше. turn — который раз смотрим: второй — с другого бока
  function spotOf(t, x, y, turn = 0) {
    const f = field(), L = [], side = turn ? (turn % 2 ? 1 : -1) * (t.kind === 'arch' ? 0.75 + 0.3 * Math.floor(turn / 2) : 0.55) : 0, brink = t.kind === 'arch' ? 3 : 1.15, low = strip(S.x, S.y);
    for (const m of [1, 0.82, 1.22, 0.66]) for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3, 1.7, -1.7]) { if (turn && Math.abs(side + a) > brink) continue; const A = t.face + side + a, d = Math.max(t.r + 26, t.far * m * (turn > 1 ? 0.8 : 1)), X = t.x + Math.sin(A) * d, Y = t.y + Math.cos(A) * d; if (!zoneOk(X, Y) || (!low && strip(X, Y))) continue; L.push({ x: X, y: Y, a: A, d, cost: dist(X, Y, x, y) * 0.6 + Math.abs(a) * t.far * 0.35 + Math.abs(m - 1) * t.far * 0.5 }); }
    L.sort((p, q) => p.cost - q.cost); let n = 0, best = null, bs = Infinity;
    for (const v of L) { if (v.cost >= bs) break; if (!f.free(v.x, v.y, 9) || waterAt(v.x, v.y)) continue; if (++n > 12) break; const h = hidden(v.x, v.y, t); if (h > 0.5) continue; const w = f.veil(v.x, v.y, t.x, t.y, t.r + 14); if (w > 1) continue;
      // стволы перед вещью: одна линия взгляда — к середине, две — к её краям
      const ux = (t.y - v.y) / v.d * t.r * 0.55, uy = (v.x - t.x) / v.d * t.r * 0.55, c = v.cost + h * (160 + t.far) + (w * 0.22 + (f.veil(v.x, v.y, t.x + ux, t.y + uy, t.r + 14) + f.veil(v.x, v.y, t.x - ux, t.y - uy, t.r + 14)) * 0.12) * (60 + t.far); if (c < bs) { bs = c; best = v; } }
    return best;
  }
  // сколько вещи прячет земля: 0 — видна от подошвы, 1 — вся за бугром. Глаз — у того, кто стоит в (x, y)
  function hidden(x, y, t, e = H.foot(x, y) + 21) { const L = dist(x, y, t.x, t.y), till = L - (t.r || 0) * 0.8 - 4; let m = -9; for (let u = 14; u < till; u += clamp(u * 0.13, 8, 40)) m = Math.max(m, (H.ground(x + (t.x - x) * u / L, y + (t.y - y) * u / L) - e) / u); return clamp((e + m * Math.max(till, 1) - (t.z || 0)) / (t.h || 40), 0, 1); }
  // далеко ли видно кругом: 0 — чистый горизонт, больше — стоишь в яме и смотришь в склон
  function pit(x, y) { const e = H.foot(x, y) + 21; let s = 0; for (let k = 0; k < 12; k++) { const sn = Math.sin(k * Math.PI / 6), c = Math.cos(k * Math.PI / 6); let m = 0; for (const u of [26, 50, 85, 140, 220]) m = Math.max(m, (H.ground(x + sn * u, y + c * u) - e) / u); s += m; } return s / 12; }

  // ── СТОЯНКА ── дойти, постоять, медленно обойти дугой (или повести взглядом), у высокого — поднять голову; есть дело — сделать
  function* visit(t, sec) {
    const v = t.spot; log.visits.push([me.side, N.zone.ring, t.id]); t.seen++; looked.set(t.id, t.seen); const z = t.z + Math.min(t.h * 0.42, 120), aim = { x: t.x, y: t.y, z };
    const r = yield* walk([[v.x, v.y]], { near: 10, speed: () => pace(v), eye: q => { const d = dist(S.x, S.y, t.x, t.y); if (q.left < 130 && Math.abs(wrap(yawTo(S.x, S.y, t.x, t.y) - Math.atan2(-run.x, run.y))) < 1.5) look({ ...aim, tilt: tiltFor(d, t.z - eyeY(), t.h) }, 0.85); else { const a = q.at(190); look({ x: a[0], y: a[1], z: H.ground(a[0], a[1]) + 20 }, 0.75); } } });
    if (r === 'lost') { log.lost++; t.seen += 2; looked.set(t.id, t.seen); return false; }
    yield* watch(t, sec); const q = deedOf(t); if (q && tape.left > 14) yield* deed(t, q); return true;
  }
  function* watch(t, sec) {
    halt(); const d0 = dist(S.x, S.y, t.x, t.y), a0 = Math.atan2(S.x - t.x, S.y - t.y), f = field(), tilt = () => tiltFor(dist(S.x, S.y, t.x, t.y), t.z - eyeY(), t.h), t0 = S.t;
    const tall = Math.atan2(t.z + t.h - eyeY(), d0) > 0.5; look({ x: t.x, y: t.y, z: 0, tilt: tilt() }, 0.9); yield* wait(Math.min(3, sec * 0.35), () => { eyes.on.tilt = tilt(); });
    // дуга: в какую сторону дальше можно уйти, не потеряв вещь из виду
    const brink = t.kind === 'arch' ? 1.5 : 0.95, off0 = Math.abs(wrap(a0 - t.face));
    const arc = s => { const P = []; for (let k = 1; k <= 9; k++) { const a = a0 + s * k * 0.1, off = Math.abs(wrap(a - t.face)); if (off > brink && off > off0) break; const x = t.x + Math.sin(a) * d0, y = t.y + Math.cos(a) * d0; if (!f.free(x, y, 8) || waterAt(x, y) || !f.sees(P.length ? P[P.length - 1][0] : S.x, P.length ? P[P.length - 1][1] : S.y, x, y, 6) || f.veil(x, y, t.x, t.y, t.r + 14) > 1) break; P.push([x, y]); } return P; };
    const L = arc(1), M = arc(-1), P = L.length >= M.length ? L : M, rest = sec - (S.t - t0);
    if (P.length > 2) { const v = clamp(lenOf([[S.x, S.y], ...P]) / Math.max(3, rest - 1), 9, 24); let n = 0; yield* walk(P, { near: 6, speed: v, eye: () => { n += dt; look({ x: t.x, y: t.y, z: 0, tilt: tilt() + (tall ? 0.16 * smooth((n - 2) / 4) : 0) }, 0.8); }, stop: () => S.t - t0 > sec }); halt(); }
    else { const wide = clamp(Math.atan2(t.r, d0) * 0.5, 0.08, 0.3), s = L.length > M.length ? 1 : -1; eyes.pan = T => { const u = T - t0 - 2; return u > 0 ? [s * wide * Math.sin(u * 0.45), tall ? 0.12 * (1 - Math.cos(u * 0.4)) : 0] : [0, 0]; }; yield* wait(Math.max(0, sec - (S.t - t0))); eyes.pan = null; }
    yield* wait(Math.max(0, Math.min(t.stay ? 99 : 3, sec - (S.t - t0))));
  }
  // ── ДЕЛО ── F у этой вещи: то же ACT.use, что у гостя. Спусков под землю и чужих дверей не трогает
  const DO = new Set(['act', 'press', 'scene']);
  // Хлеб под бородой — раз за поход равнины и только если дошёл до него сам, а в первых пяти кольцах нет треков, брошенных автором: съеденное держится почти шесть минут, и места за точками не увидеть. Примеряют трек к месту, каким оно стоит
  const did = new Map();
  const deedOf = t => { if (did.get(t.id) === me.loop || (t.id === 'path_beard' && (me.leapt || PLACES.slice(2, 7).some(p => A.mine(p.id))))) return null; const L = N.targets.filter(q => (q.act ? dist(q.X + CX, q.Z + CY, t.x, t.y) < t.r + 70 && (!q.act.can || q.act.can()) : q.id === t.id) && (q.act || q.deed || q.use === 'press')); return L.sort((a, b) => dist(a.X + CX, a.Z + CY, S.x, S.y) - dist(b.X + CX, b.Z + CY, S.x, S.y))[0] || null; };
  function* deed(t, q) {
    const X = q.X + CX, Y = q.Z + CY, hand = q.act ? q.act.reach * (q.k || 1) * 0.72 : q.use === 'press' ? q.near || 26 : Math.max(60, (q.r || 30) + 30) * 0.7, f = field(); did.set(t.id, me.loop); let p = null, bs = Infinity;
    // у вещи с ходом своё «перед ней»: от её подошвы через место, до которого дотягиваются (ride.js act.at), — оттуда её ход и начинается, и голову он не дёргает
    const b = q.act && q.p ? [X - q.p[0] - CX, Y - q.p[2] - CY] : null, front = b && Math.hypot(...b) > 3 ? Math.atan2(b[0], b[1]) : q.use === 'press' ? q.from ?? null : null;      // from — с какой стороны жмут: экран ямы смотрит на север, сзади плита
    for (let k = 0; k < 24; k++) for (const d of front === null ? [hand, hand * 0.75] : [hand * 1.15, hand, hand * 0.75]) { const a = (front || 0) + k * Math.PI / 12, x = X + Math.sin(a) * d, y = Y + Math.cos(a) * d; if (!f.free(x, y, 3)) continue; const c = dist(x, y, S.x, S.y) * (front === null ? 1 : 0.1) + (front === null ? 0 : Math.abs(wrap(a - front)) * 60); if (c < bs) { bs = c; p = [x, y]; } }
    if (!p) return; const aim = { x: X, y: Y, z: q.Y, down: -0.9 }; if ((yield* walk([p], { near: front === null ? 5 : 2.5, tight: dist(...p, S.x, S.y) < 90, eye: () => look(aim, 0.9) })) === 'lost') return; look(aim, 1.1);
    let ok = false; yield* wait(4, () => (ok = !!(S.focus && (S.focus === q || (S.focus.id && S.focus.id === q.id)) && DO.has(S.focus.use)))); if (!ok) return;
    yield* wait(0.5); yield* wait(3, quiet); if (!S.focus || !DO.has(S.focus.use) || N.seam || S.busy) return; const u = S.focus.use; H.act.use(); log.deeds++;
    if (u === 'press' && q.times) { for (let k = q.times; k > 0 && S.focus && S.focus.use === 'press'; k--) { yield* wait(0.27); H.act.use(); } yield* wait(3.2); return; }      // вещь просит жать и жать (way3_pit.js)
    if (u === 'press') { yield* wait(3.2); if (S.focus && S.focus.use === 'press') { H.act.use(); yield* wait(4.5); } return; }
    yield* wait(0.3); while (S.ride) yield; yield* wait(u === 'act' ? 3 : AUTO.PAPER + 1.2);                                          // ведёт вещь — ждёт её; сцена дела — досматривает
  }
  // стоит и смотрит вокруг: дали, верхушки, дорога назад
  function* idle(sec, until = null) {
    halt(); const t0 = S.t; while (S.t - t0 < sec && !(until && until())) {
      const far = sights.filter(q => { const d = dist(S.x, S.y, q.x, q.y); return d > q.r + 50 && d < 2200 && S.t - (eyes.seen.get(q.id) ?? -1e9) > 30 && hidden(S.x, S.y, { x: q.x, y: q.y, z: q.z - 30, h: 60, r: q.r }) < 0.6 && !field().veil(S.x, S.y, S.x + (q.x - S.x) * Math.min(1, 110 / d), S.y + (q.y - S.y) * Math.min(1, 110 / d)); }).sort((a, b) => Math.abs(wrap(yawTo(S.x, S.y, a.x, a.y) - S.yaw)) - Math.abs(wrap(yawTo(S.x, S.y, b.x, b.y) - S.yaw))), q = far[Math.floor(rnd() * Math.min(4, far.length))];
      if (q) { eyes.seen.set(q.id, S.t); look({ x: q.x, y: q.y, z: q.z }, 0.6); } else look({ yaw: S.yaw + (rnd() < 0.5 ? -1 : 1) * among(0.5, 1.1), pitch: among(-0.02, 0.1) }, 0.55); yield* wait(among(4.5, 7.5), () => S.t - t0 > sec || (until && until()));
    }
  }
  // куда отойти, чтобы постоять с видом: из дюжины мест у дороги — то, откуда дальше видно
  function outlook(R, i, hold, slack) { const f = field(), here0 = pit(S.x, S.y); let best = null, bs = here0 * 9 + 0.25; for (let n = 0; n < 12; n++) { const q = R.P[clamp(i + Math.round(among(-20, 24)), 0, hold)], x = q[0] + among(-110, 110), y = q[1] + among(-110, 110), d = dist(x, y, S.x, S.y); if (d < 40 || d / WALK > slack * 0.5 || !f.free(x, y, 12) || waterAt(x, y) || !zoneOk(x, y)) continue; const s = pit(x, y) * 9 + d / 900; if (s < bs) { bs = s; best = [x, y]; } } return best; }
  // прогулка: место в трёхстах — восьмистах единицах отсюда, в этом же кольце и стороне, откуда далеко видно; где уже бродил — туда не тянет. Идти — не дольше половины того, что осталось
  const beaten = []; function ramble(R, n, slack) {
    const f = field(), far1 = Math.min(800, slack * 0.45 * WALK); let best = null, bs = Infinity; if (far1 < 200) return null;
    for (let k = 0; k < 40; k++) { const a = rnd() * Math.PI * 2, l = among(Math.min(300, far1 * 0.6), far1), x = S.x + Math.sin(a) * l, y = S.y + Math.cos(a) * l; if (ringAt(x, y) !== n || !zoneOk(x, y) || strip(x, y) || (n === RINGS && warpedDist(x, y) > RINGS_D - 110) || waterAt(x, y) || !f.free(x, y, 12)) continue;
      const s = pit(x, y) * 9 + Math.abs(wrap(yawTo(S.x, S.y, x, y) - S.yaw)) * 0.35 + nearest(R, x, y)[1] / 900 + beaten.reduce((q, p) => q + Math.max(0, 1 - dist(p[0], p[1], x, y) / 260), 0); if (s < bs) { bs = s; best = [x, y]; } }
    if (best) { beaten.push(best); if (beaten.length > 8) beaten.shift(); } return best;
  }
  // как быстро идти к вещи: спешит, когда трек короткий, а идти далеко
  const pace = v => { const d = dist(S.x, S.y, v.x, v.y); return d > 420 ? 78 : d > 240 ? 60 : WALK; };

  // ── КОЛЬЦО ── дорогой, от вещи к вещи; трек к концу — к черте; кончился — переступить
  function* ring(n, side) {
    const R = road(side), ex = exitOf(R, n), hold = back0(R, ex, AUTO.HOLD); me.guard = fence(n, side);
    if (n === RINGS && !me.from && tape.st === 'none' && tape.t < 10) tape.t = -AUTO.FIRE[0] * (side === 'south' ? 0.6 : 1);      // без трека: разговор, партия и проход съели бы всё время последнего кольца, и самого его не увидеть
    const L = gather(n, side), t0 = S.t; log.rings.push([side, n, +S.t.toFixed(1)]); sights = allSights();
    const fireTime = n === RINGS ? AUTO.FIRE[side === 'south' ? 0 : 1] : 0, out = () => toRoad(R, hold) + AUTO.HOLD / WALK + fireTime;
    // первые шаги: дорогой, огляделся — и тем временем решает, что смотреть
    { const [i, gap] = nearest(R, S.x, S.y); let j = i; while (j < hold && R.s[j] - R.s[i] < 130 + gap) j++; if (j > i) yield* walk(onward(R, j), { near: 20, stop: () => S.t - t0 > 14 }); }
    let turn = 0, tramp = 0;
    for (;;) {
      const slack = tape.left - out(); if (slack < 9) break;
      let best = null, bs = Infinity; const open = L.filter(t => t.seen <= turn);
      const low = strip(S.x, S.y); for (const t of open) { if (!t.spot || t.at !== turn || (!low && strip(t.spot.x, t.spot.y))) { t.at = turn; t.spot = spotOf(t, S.x, S.y, turn); yield; } if (!t.spot) { t.seen = 99; continue; } const go0 = dist(S.x, S.y, t.spot.x, t.spot.y) * 1.12, on = dist(t.spot.x, t.spot.y, ...R.P[hold]) * 1.1, extra = Math.max(0, go0 + on - dist(S.x, S.y, ...R.P[hold])) / WALK + AUTO.STOP[0]; if (extra > slack) continue; const s = extra / t.w + (nearest(R, S.x, S.y)[0] - t.road > 25 ? 14 : 0) + go0 / 60 + Math.abs(wrap(yawTo(S.x, S.y, t.spot.x, t.spot.y) - S.yaw)) * 3; if (s < bs) { bs = s; best = t; } }
      if (best) { const rest = open.filter(t => t.spot && t !== best && t.gap < 900).length, sec = clamp((slack - bs) / (rest + 1), ...AUTO.STOP) + (best.h > 400 ? 3 : 0) + (turn ? 3 : 0); yield* visit(best, Math.max(sec, turn ? 0 : Math.min(best.stay || 0, slack - 9))); continue; }      // stay — у какой вещи надо постоять дольше (way3_sheep.js)
      // всё осмотрено. Второй раз к вещи — сразу, с другого бока; третий и дальше — только побродив: в бедном кольце он иначе топчется вокруг одной. Четыре прогулки — потом опять вещи
      if (tape.seen) tape.seen();                            // сцена (stage.js): треков нет, место длится, пока есть на что смотреть
      if (turn < 1 && open.length < L.length && slack > 20) { turn++; continue; }
      if (slack > 26 && tramp < 4) { tramp++; const at = ramble(R, n, slack); if (at) { yield* walk([at], { near: 18, stop: () => tape.left - out() < 6 }); yield* idle(clamp(slack * 0.1, 7, 12), () => tape.left - out() < 2); continue; } }
      if (turn < 6 && slack > 20) { turn++; tramp = 0; continue; }
      // смотреть больше нечего или некогда: пройтись и постоять
      const [i] = nearest(R, S.x, S.y), at = slack > 16 ? outlook(R, i, hold, slack) : null; if (at) yield* walk([at], { near: 14, stop: () => tape.left - out() < 6 }); yield* idle(Math.min(slack - 4, among(7, 12)), () => tape.left - out() < 2);
    }
    me.guard.out = true; if (n === RINGS) { yield* toFire(side); return; } me.far = () => toRoad(R, ex) * WALK / (RUN * 0.9);
    { const at = waitBy(R, hold, ex); yield* walk([...onward(R, hold).slice(0, -1), at], { near: 12, speed: () => hurry(R, hold) }); }
    look({ x: R.P[Math.min(R.P.length - 1, ex + 14)][0], y: R.P[Math.min(R.P.length - 1, ex + 14)][1], z: H.ground(...R.P[ex]) + 22 }, 0.6); yield* idle(600, () => tape.left <= Math.max(0, dist(S.x, S.y, ...R.P[ex])) / WALK);
    yield* cross(R, ex);
  }
  // где у черты ждать конца трека: на дороге или чуть в стороне — чтобы впереди не стояло дерево
  function waitBy(R, hold, ex) { const f = field(), E = R.P[Math.min(R.P.length - 1, ex + 14)]; let best = R.P[hold], bs = Infinity; for (let j = 0; j <= 12; j += 3) for (const s of [0, 26, -26, 52, -52]) { const k = Math.max(1, hold - j), p = R.P[k], q = R.P[k - 1], l = dist(...p, ...q) || 1, x = p[0] - (p[1] - q[1]) / l * s, y = p[1] + (p[0] - q[0]) / l * s; if (!f.free(x, y, 10) || waterAt(x, y) || !zoneOk(x, y)) continue; const d = dist(x, y, ...E), ux = (E[0] - x) / d, uy = (E[1] - y) / d, u = Math.min(150, d); let wood = 0; for (const [o, w] of [[0, 2], [15, 1], [-15, 1], [32, 0.5], [-32, 0.5]]) wood += w * f.veil(x - uy * o, y + ux * o, x + ux * u - uy * o, y + uy * u + ux * o);      // крона шире ствола: смотрим полосой, а не линией
        const c = wood + pit(x, y) * 7 + j * 0.05 + Math.abs(s) * 0.012; if (c < bs) { bs = c; best = [x, y]; } } return best; }
  const hurry = (R, i) => { const need = toRoad(R, i) * WALK / Math.max(1, tape.left - AUTO.HOLD / WALK); return clamp(need, WALK, RUN * 0.9); };
  // через черту и дальше дорогой: шов начнётся сам; место сменится — начнётся другой сценарий
  function* cross(R, ex) { for (let go1 = 0; go1 < 6; go1++) { const [i] = nearest(R, S.x, S.y), to = Math.min(R.P.length - 1, Math.max(ex + 40, i + 30)); const r = yield* walk(onward(R, to), { near: 12 }); if (r === 'lost') { log.lost++; yield* blink(...R.P[Math.min(R.P.length - 1, i + 6)]); } } }
  // соскользнул назад, в пройденное кольцо: трек не сменился, и задерживаться здесь незачем — обратно наружу
  function* outAgain(n, side) { const R = road(side); me.guard = null; sights = allSights(); yield* cross(R, exitOf(R, n)); }
  function allSights() {
    const L = []; for (const q of N.arch) L.push({ id: q.id, x: q.X + CX, y: q.Z - q.D / 2 + CY, z: q.Y + Math.min(q.h * 0.5, 180), r: Math.max(q.w, q.D) / 2, w: 1 });
    for (const l of PATH_THINGS) if (!l.of && dist(l.x, l.y, S.x, S.y) < 2600) { const row = rowOf(l), v = (row[6] && row[6].view) || [120, 4]; L.push({ id: l.id, x: l.x + 10, y: l.y + 10, z: H.ground(l.x + 10, l.y + 10) + 14 + Math.abs(v[0]) * Math.tan(v[1] * Math.PI / 180), r: 24, w: 2.2 }); }
    for (const q of N.targets) if (/^folk_/.test(q.id || '')) L.push({ id: q.id, x: q.X + CX, y: q.Z + CY, z: q.Y, r: 10, w: 2.6 });
    if (N.zone.ring === RINGS) { const D = RINGS_D + 30, P = rimPerim(D), at = rimFrac(S.x, S.y, D) * P; for (let k = Math.round(at / 420) - 4, n = k + 8; k <= n; k++) { const q = rimPoint(k * 420, D); L.push({ id: 'fire:' + k, x: q.x, y: q.y, z: H.ground(q.x, q.y) + 44, r: 70, w: 0.9 }); } }      // огонь края — тоже вид
    return L;
  }

  // ── К ОГНЮ ── проход один — у костра W, на южной дороге. С других сторон доходят до своего огня, стоят перед ним — и тем же швом к W: бежать к проходу вдоль огня — до шести минут.
  // Трек при этом не прерывается, и сторона похода та же (me.from): после падения — следующая за ней
  function* toFire(side) {
    me.guard = null; me.far = () => (H.open() ? 0 : 40);
    if (side !== 'south') {
      const R0 = road(side), ex = exitOf(R0, RINGS), q = R0.P[Math.min(R0.P.length - 1, ex + 12)], S0 = road('south'), k = back0(S0, exitOf(S0, RINGS), 300), a = S0.P[k], b = S0.P[k + 12];
      yield* walk([R0.P[back0(R0, ex, 70)]], { near: 14 }); look({ x: q[0], y: q[1], z: H.ground(...q) + 44 }, 0.6); yield* wait(10, () => tape.left < AUTO.FIRE[0] + 9);
      for (;;) { me.jump = { id: PLACES[RINGS + 1].id, t: 0, keep: true, from: me.from || side, at: { x: a[0], y: a[1] }, yaw: yawTo(a[0], a[1], b[0], b[1]) }; while (me.jump) yield; yield* wait(2); }      // перенёсся — сценарий начался другой; не вышло — ещё раз
    }
    const R = road('south'), P = GATE_PTS.map(p => [p.x, p.y]), on = [...P, ...slice(R, nearest(R, ...P[P.length - 1])[0], R.P.length - 1).slice(1, 22)], back1 = { P }, through = { x: on[on.length - 1][0], y: on[on.length - 1][1], z: H.ground(...P[P.length - 1]) + 34 };
    for (let n = 0; n < 6; n++) {
      if (!H.open()) { yield* talkW('jester_fire'); look(through, 0.6); yield* wait(6, () => H.open()); if (!H.open()) continue; }      // сыграли — огонь ложится две с половиной секунды
      // огонь лёг: встать перед проходом и ждать конца трека; к рассвету он встаёт опять — тогда ещё одна партия
      if (dist(S.x, S.y, ...P[0]) > 40) yield* reach(P[0][0], P[0][1], { near: 14, must: n > 1 }); look(through, 0.6); yield* idle(600, () => tape.left <= 6.5 || !H.open()); if (!H.open()) continue;
      me.gate = true; const r = yield* walk(on.slice(Math.min(nearest(back1, S.x, S.y)[0] + 1, P.length - 1)), { near: 12, speed: 52 }); me.gate = false; if (r === 'lost') { log.lost++; if (H.open()) yield* blink(...on[Math.min(on.length - 1, nearest(back1, S.x, S.y)[0] + 4)]); }
    }
    // W нет на месте или просили пройти, а не сыграли — до рассвета огонь не ляжет: дослушать — и за него швом
    yield* idle(600, () => tape.left <= 1); goTo('edge', me.side);
  }

  // разговор идёт сам, кто бы его ни начал: реплики стоят столько, сколько их читать; последняя — с ходами: у огня — ходить (сел играть — играть), у прочих — первый. Сценарии ждут, пока договорят
  let chat = null;
  function* talkOn() { const quick = clamp(tape.left / 90, 0.5, 0.75); for (let n = 0; N.talk && n < 60; n++) { const T = N.talk, line = String(T.lines[T.i] || ''), o = T.i >= T.lines.length - 1 && !T.done ? T.opts || [] : []; yield* wait(clamp(1.1 + line.length / 19, 2.1, 7.5) * quick, () => !N.talk); if (!N.talk) break; if (o.length) H.choose((o.find(c => c.key === 'fire_move') || o.find(c => c.key === 'fire_play') || o[0]).key); else H.talkNext(); yield* wait(0.2); } }

  // ── РАЗГОВОР С W ── подойти, посмотреть в лицо, F; реплики — столько, сколько их читать. У огня края — партия: сыграть и ходить, тогда огонь ложится
  function* talkW(id) {
    let q = N.targets.find(t => t.id === id); if (!q) return; const X = q.X + CX, Y = q.Z + CY, f = field(), C = [], used = [];      // у самого костра не встаёт: его тренога приходится поперёк лица W
    for (let k = 0; k < 24; k++) for (const d of [56, 46, 68]) { const a = k * Math.PI / 12, x = X + Math.sin(a) * d, y = Y + Math.cos(a) * d; if (!f.free(x, y, 6)) continue; const v = f.veil(x, y, X, Y, 16); if (v > 1) continue; const c = dist(x, y, S.x, S.y) * 0.7 + Math.abs(d - 56) + (v || beside(f, x, y, X, Y) ? 90 : 0) + Math.max(0, 74 - dist(x, y, H.heart.x, H.heart.y)) * 3; C.push([x, y, c]); }
    C.sort((a, b) => a[2] - b[2]); const aim = { x: X, y: Y, z: q.Y + 7 };
    for (let n = 0; n < 4; n++) {
      const p = C.find(c => !used.some(u => dist(u[0], u[1], c[0], c[1]) < 34)) || [X, Y + 56]; used.push(p);      // между ними оказалась табличка или кто-то ещё — с другого места
      if ((yield* reach(p[0], p[1], { near: 9, must: n > 0, eye: w => (w.left < 170 ? look(aim, 0.85) : look({ x: w.at(190)[0], y: w.at(190)[1], z: H.ground(...w.at(190)) + 20 }, 0.75)) })) === 'lost') continue;
      look(aim, 1); let ok = false; yield* wait(5, () => (ok = !!(S.focus && S.focus.id === id && S.focus.use === 'talk' && !N.seam && !S.lookOpen))); if (!ok) { q = N.targets.find(t => t.id === id) || q; continue; }
      yield* wait(0.7); H.act.use(); yield* wait(0.3); if (!N.talk) continue;
      while (N.talk) yield;
      return;
    }
  }

  // не стоит ли что у самой линии взгляда: столб сбоку от лица режет кадр не хуже стены
  const beside = (f, x, y, X, Y) => { const d = dist(x, y, X, Y), ux = (X - x) / d, uy = (Y - y) / d; for (const s of [-7, 7]) if (f.veil(x - uy * s, y + ux * s, X - uy * s * 0.5, Y + ux * s * 0.5, 18)) return true; return false; };

  // ── ГОРОДОК ── проснулся, осмотрелся, вышел; к костру, поговорил, посидел; пока играет трек — по городку; к воротам своей стороны
  function* town(side) {
    me.guard = null; const t0 = S.t; if (S.wake || S.seated || H.hst.inside) yield* rise(); me.guard = { n: 0 }; sights = allSights(); log.rings.push([side, 0, +t0.toFixed(1)]);
    let busy = true; me.far = () => (busy ? 60 : 0);        // проснуться, выйти и поговорить — полторы минуты: трек короче — он же ещё раз, а не тишина
    const R = road(side); let at = waitAt(side); const walk1 = () => dist(S.x, S.y, ...at) * 1.24 / WALK, door = () => walk1() + 3;
    if (me.metW !== me.loop) { me.metW = me.loop; yield* talkW('jester_home'); const s = N.targets.find(t => t.id === 'firelog'); if (s && tape.left - door() > 12) yield* sit(s, clamp((tape.left - door()) * 0.25, 9, 26)); }
    busy = false; const L = townThings(); let turn = 0;
    for (;;) {
      const slack = tape.left - door(); if (slack < 10) break; let best = null, bs = Infinity; const open = L.filter(t => t.seen <= turn);
      for (const t of open) { const c = dist(S.x, S.y, t.x, t.y) * 1.25, on = dist(t.x, t.y, ...at) * 1.24, extra = Math.max(0, c + on - dist(S.x, S.y, ...at) * 1.24) / WALK + 8; if (extra > slack) continue; const s = extra + c / 40 + rnd() * 6; if (s < bs) { bs = s; best = t; } }
      if (!best && tape.seen) tape.seen();
      if (!best) { if (open.length < L.length && slack > 40 && turn < 4) { turn++; continue; } yield* idle(Math.min(slack, 9), () => tape.left - door() < 2); continue; }
      if (!best.spot || best.at !== turn) { best.at = turn; best.spot = spotOf(best, S.x, S.y, turn); } if (!best.spot) { best.seen = 99; yield; continue; } yield* visit(best, clamp(slack / 5, ...AUTO.STOP));
    }
    me.guard = null; at = waitAt(side); for (let k = 0; k < 4; k++) { const r = yield* walk([at], { near: 16, speed: () => clamp(walk1() * WALK / Math.max(1, tape.left - 3), WALK, 92) }); if (r === 'ok') break; log.lost++; yield* blink(...at); }
    const q = R.P[20]; look({ x: q[0], y: q[1], z: H.ground(...q) + 22 }, 0.6); yield* idle(600, () => tape.left <= 2);
    for (let k = 0; k < 5; k++) { const r = yield* walk(R.P.slice(0, 50), { near: 12 }); if (r === 'lost') { log.lost++; yield* blink(...R.P[Math.min(49, nearest(R, S.x, S.y)[0] + 5)]); } }
  }
  // что смотреть в городке: те же места, что в обходе городка (main.js TOUR), и встают у них там же, где встаёт обход (sceneOf)
  const townThings = () => sceneThings(H.tour).filter(t => t.id !== 'wake_house' && ringAt(t.x, t.y) === 0);
  function sceneThings(ids) {
    const out = []; for (const id of ids) { const q = H.sceneOf('at:' + id); if (!q || !q.start) continue; const far1 = Math.hypot(q.start.x, q.start.y), x = q.cx, y = q.cy; out.push({ id, kind: 'place', x, y, z: H.ground(x, y), h: clamp(2 * Math.tan(Math.max(1, q.start.pitch) * Math.PI / 180) * far1 + 30, 26, 320), r: clamp(far1 * 0.4, 14, 90), face: Math.atan2(q.start.x, q.start.y), far: far1, w: 1, seen: looked.get(id) || 0 }); }
    return out;
  }
  // встать с кровати и выйти: сперва оглядеться — окно, вторая кровать, дверь
  function* rise() {
    while (S.wake) yield; const A = H.hst.at; if (!A) return; const P = (x, z) => [A.gx + x * A.k, A.gy + z * A.k], o = { tight: true, near: 4 }, rest = tape.left > 150 ? 2.2 : 1, at = (x, z, h) => look({ x: P(x, z)[0], y: P(x, z)[1], z: A.p[1] + h * A.k }, 0.7);
    at(-3.5, -29, 9); yield* wait(2.4 * rest); at(7, -22, 5); yield* wait(2.2 * rest); at(-2.5, -9, 8); yield* wait(1.4);
    const way = [[-5.5, -17.5], [-2.5, -12.5], [-2.5, -6.5], [0, -4], [0, 4], [0, 16]].map(q => P(...q)); for (let k = 0; k < 4; k++) { const i = nearest({ P: way }, S.x, S.y)[0], r = yield* walk(way.slice(Math.min(i + (dist(S.x, S.y, ...way[i]) < 8 ? 1 : 0), way.length - 1)), { ...o, speed: 34 }); if (r === 'ok') break; log.lost++; yield* blink(...way[way.length - 1]); }
  }
  // сесть на бревно: подойти к самому месту и повернуться к огню — тогда F только опускает глаз, а не переставляет странника
  function* sit(q, sec) {
    const fire = H.heart, on = { x: fire.x, y: fire.y, z: H.ground(fire.x, fire.y) + 14 }; if ((yield* walk([[q.seat.x, q.seat.y]], { near: 3, speed: 34, tight: true, eye: w => look(w.left < 90 ? on : far(w), 0.9) })) === 'lost') return;
    look({ yaw: q.seat.yaw, pitch: -0.08 }, 1.2); let ok = false; yield* wait(5, t => (ok = t > 1.2 && Math.abs(wrap(S.yaw - q.seat.yaw)) < 0.03)); if (!ok || N.talk || S.lookOpen) return; gazeFree(G); H.sit(q.seat); if (!S.seated) return;      // прямо на бревно: под взглядом тут всегда W
    const w = N.live && N.live.w; look(on, 0.6); yield* wait(sec * 0.45); if (w) look({ x: w[0] + CX, y: w[2] + CY, z: w[1] + 30 }, 0.5); yield* wait(sec * 0.3); look({ ...on, z: on.z + 46 }, 0.45); yield* wait(sec * 0.25);
  }

  // ── ЗА ОГНЁМ ── пустыня: от вещи к вещи вглубь, распад нарастает вместе с треком; к концу — последние шаги наружу, и падение
  function* beyond() {
    me.guard = null; const L = sceneThings(['ws_0', 'ws_1', 'ws_2', 'ws_3', 'ws_4', 'ws_5']); sights = L.map(t => ({ ...t, z: t.z + t.h * 0.45, w: 1.4 })); let way = rnd() < 0.5 ? 1 : -1, n = 0; const whole = tape.whole, D0 = Math.max(0, depthOut(S.x, S.y));
    // оглянуться на стену огня, из которой вышел
    { const o = H.outward(S.x, S.y); yield* walk([[S.x + o[0] * 90, S.y + o[1] * 90]], { near: 14 }); halt(); look({ x: S.x - o[0] * 200, y: S.y - o[1] * 200, z: H.ground(S.x, S.y) + 46 }, 0.55); yield* wait(Math.min(5, tape.left * 0.1)); }
    for (;;) {
      const o = H.outward(S.x, S.y), d = depthOut(S.x, S.y), need = Math.max(0, 0.975 - d) * BAND / 31;
      if (tape.left <= need + 2 || tape.id === 'brainrot') { look({ x: S.x + o[0] * 300, y: S.y + o[1] * 300, z: H.ground(S.x, S.y) + 24 }, 0.6); yield* walk([[S.x + o[0] * 130, S.y + o[1] * 130]], { near: 20, speed: 50, eye: () => look({ x: S.x + o[0] * 300, y: S.y + o[1] * 300, z: H.ground(S.x, S.y) + 24 }, 0.6) }); continue; }      // наружу, до конца
      // вещь: самая близкая из невиденных, от которой ещё успеть к краю
      let best = null, bs = Infinity; for (const t of L) { if (t.seen) continue; if (!t.spot || t.from !== n) { t.from = n; t.spot = spotOf(t, S.x, S.y); yield; } if (!t.spot) { t.seen = 9; continue; } const c = dist(S.x, S.y, t.spot.x, t.spot.y) * 1.15 / WALK, e = depthOut(t.spot.x, t.spot.y); if (e < 0 || c + AUTO.STOP[0] + 3 + Math.max(0, 0.975 - e) * BAND / 31 > tape.left) continue; const s = c + Math.max(0, e - d) * 14; if (s < bs) { bs = s; best = t; } }
      if (best) { n++; yield* visit(best, clamp((tape.left - need) / 5, 6, 11)); continue; }
      const u = clamp(1 - tape.left / Math.max(1, whole), 0, 1), deep = clamp(D0 + 0.06 + (0.8 - D0) * u ** 1.25, 0.05, 0.8), leg = among(150, 260), x = S.x - o[1] * way * leg + o[0] * (deep - d) * BAND, y = S.y + o[0] * way * leg + o[1] * (deep - d) * BAND;
      const r = yield* walk([[x, y]], { near: 16, stop: () => tape.left <= Math.max(0, 0.975 - depthOut(S.x, S.y)) * BAND / 31 }); if (r === 'lost') way = -way; if (r === 'stop') continue; if (++n % 3 === 0) way = -way;
      const back1 = n % 2 === 0; halt(); look(back1 ? { x: S.x - o[0] * 260, y: S.y - o[1] * 260, z: H.ground(S.x, S.y) + 50 } : { x: S.x + o[0] * 400, y: S.y + o[1] * 400, z: H.ground(S.x, S.y) + 30 }, 0.5); yield* wait(among(3, 5.5), () => tape.left <= need + 2);
    }
  }

  // ── ЧТО СЕЙЧАС ЗА МЕСТО ── по земле под ногами — те же зоны, что у игры: за огнём — край; упал — брейнрот, и дома он доигрывает. Щёлкнули по строке «брейнрот» — он с первого шага к краю
  // Ткань ещё распускается, а место уже другое (N.next): его трек вступает сразу
  // Дома звучит то, с чем проснулся, — до двери; за дверью место — городок: есть его трек — вступает он. Нет — заставка доигрывает своё, а брейнрот звучит дальше уже в городке (в нём почти девять минут, столько у костра не ходят)
  const placeNow = z => {
    if (S.fall) return 'brainrot'; const r = z.ring; if (me.special === 'brainrot' && r > RINGS) return 'brainrot';
    if (me.special && r <= 0) { const on = tape.id !== me.special || tape.st === 'play' || tape.st === 'load'; if (S.wake || (on && (S.seated || H.hst.inside || (me.special === 'title' && !A.has('townlet'))))) return me.special; }
    me.special = null; return r <= 0 ? 'townlet' : r <= RINGS ? PLACES[Math.max(r, me.high) + 1].id : 'edge';
  };
  const scene = () => { const r = N.zone.ring; return r <= 0 ? ['town', town] : r < me.high && r <= RINGS ? ['back' + r, s => outAgain(r, s)] : r <= RINGS ? ['ring' + r, s => ring(r, s)] : ['beyond', beyond]; };
  const sideNow = () => (N.zone.ring >= 1 && N.zone.ring <= RINGS && SIDES.some(q => q[0] === N.zone.side) ? N.zone.side : me.side);
  // ── ПОЖАР ── городок горит по своим правилам: с каждым походом больше, а обойдены все пять сторон — дочиста. Дальше по правилам огонь съел бы и девять колец (часа за полтора), ушёл бы и W от края, и примерять
  // музыку стало бы не к чему. Поэтому за первое кольцо огонь здесь не выходит, а пройден один поход среди развалин — упал, проснулся, и мир снова целый
  const ASHES = TOWN_S + 1500;
  function ember() { if (burnMem.t > ASHES) burnMem.t = ASHES; }
  function afterFall() { if (!allWalked()) { me.ashes = false; return; } if (!me.ashes) { me.ashes = true; return; } me.ashes = false; loadBurn(null); burnMem.out = 1; edgeMem.falls = 0; saveBurn(true); saveEdge(); }      // out — «ещё не вернулся к костру»: тогда падение не зачтётся первым походом
  const fresh = () => { life = null; me.gate = false; me.far = null; lifeKey = ''; halt(); eyes.pan = null; eyes.glance = null; };

  // ── ПЕРЕНОС ── щёлкнули по строке, нажали цифру: тем же швом, что между эпохами. id — место; side — сторона
  function goTo(id, side = me.next || me.side) { me.stand = false; me.jump = { id, side, t: 0 }; }
  function jumpStep() {
    const J = me.jump; if (!J || S.busy || N.seam || S.fall || S.held || wink) return false; if (!J.at) { me.side = J.side; me.next = null; } const no = PLACES.findIndex(p => p.id === J.id), ring = PLACES[no].ring; let at = J.at || null, yaw = J.at ? J.yaw : null;
    if (J.id === 'title') at = 'wake'; else if (J.id === 'townlet') at = 'fire';
    else if (!at) { const R = road(ring > RINGS ? 'south' : J.side); let i = 0; if (ring <= RINGS) { i = R.ring.findIndex((r, k) => r === ring && (ring === 1 || warpedDist(...R.P[k]) > H.linesAt(ring - 1, R.side, ...R.P[k])[0] + 40)); if (i < 0) i = R.ring.indexOf(ring); i = Math.min(R.P.length - 20, i + 4); } else { const deep = J.id === 'brainrot' ? 0.74 : 0.02; i = R.P.findIndex(p => warpedDist(...p) > Math.max(OUTER + 12, H.linesAt(RINGS, 'south', ...p)[0] + 30) && depthOut(...p) >= deep); if (i < 0) { const o = H.outward(...R.P[R.P.length - 1]), e = R.P[R.P.length - 1]; let u = 0; while (depthOut(e[0] + o[0] * u, e[1] + o[1] * u) < deep && u < 1400) u += 20; at = { x: e[0] + o[0] * u, y: e[1] + o[1] * u }; yaw = Math.atan2(-o[0], o[1]); } }
      if (!at) { const p = R.P[i], q = R.P[Math.min(R.P.length - 1, i + 12)]; at = { x: p[0], y: p[1] }; yaw = yawTo(p[0], p[1], q[0], q[1]); } }
    if (!H.jump(at, yaw)) { if ((J.t += dt) > 30) me.jump = null; return false; }
    me.jump = null; was = null; me.high = 0; me.from = J.from || null; gazeFree(G); fresh(); if (J.keep) return true; me.special = J.id === 'title' || J.id === 'brainrot' ? J.id : null; me.metW = J.id === 'townlet' || J.id === 'title' ? -1 : me.metW; me.leapt = true; looked.clear(); tape.enter(J.id); return true;      // трек — с начала и сразу, пока ткань поворачивается
  }

  const A = {
    has: () => false, mine: () => false, onlost: () => {},  // есть ли на это место файл и брошен ли он автором — знает опись (autoui.js); файл не прочёлся — ей же
    bye: () => true,                                        // страница сейчас обновится сама: запомнить, что входить без нажатия (autoui.js). Отдаёт, можно ли
    tape, log, me, goTo, get side() { return me.next || me.side; }, get place() { return tape.id; },
    // за каким местом останется брошенный файл: едем — там, куда едем; дома, пока доигрывает брейнрот, — городок
    get spot() { return me.jump ? me.jump.id : me.special && N && N.zone.ring <= 0 && !S.fall ? 'townlet' : tape.id; }, get hands() { return me.hands > 0; }, get standing() { return me.stand; },
    // вошёл с заглавной: своя заставка автора — звучит; игровая — нет (в доме тихо, ждём его треков)
    enter(own) { me.special = own ? 'title' : null; },
    // за огнём и в падении стороны нет: выбранная — для следующего похода
    setSide(s) { if (!sideOrder.includes(s) || s === A.side) return; const r = N ? N.zone.ring : 0; if (r > RINGS || S.fall) { me.next = s; return; } me.side = s; me.next = null; if (r >= 1 && r <= RINGS) { goTo(PLACES[r + 1].id, s); me.jump.keep = true; } else fresh(); },
    // файл на месте сменился: нынешнему — играть сейчас же
    changed(id) { if (id === 'townlet' && me.special && N && N.zone.ring <= 0 && !S.fall) { me.special = null; return; } if (id !== tape.id) return; tape.enter(id); if (!S.fall) fresh(); },
    // клавиша хода или мышь: ведёт автор; отпустил — через HANDS секунд идёт сам. gaze — повернули только голову
    touch(gaze = false) { if (gaze) me.gazeHands = 3.5; else { me.hands = AUTO.HANDS; me.stand = false; } gazeFree(G); }, held: false,
    stand() { me.stand = !me.stand; fresh(); },            // и «постоять», и «идти» начинают сценарий заново: иначе отпущенный стоял бы в прежнем
    byHand() { me.byHand = true; },
    // шаг мира: раз в step(), до ног
    tick(d) {
      dt = d; N = H.now(); CX = N.mid[0]; CY = N.mid[1]; if (was) log.way += Math.min(20, moved());
      const settled = !N.seam || N.seam.stage === 'assemble';
      if (me.hands > 0 || N.zone.ring < 1) me.high = 0; else if (settled && N.zone.ring <= RINGS) me.high = Math.max(me.high, N.zone.ring);
      { if (S.fall && !me.fell) { me.fell = true; afterFall(); me.leapt = false; me.high = 0; me.special = 'brainrot'; me.loop++; me.side = me.next || sideOrder[(sideOrder.indexOf(me.side) + 1) % sideOrder.length]; me.next = me.from = null; fresh(); } const p = placeNow(settled ? N.zone : N.next); if (p !== tape.id) { const old = tape.id; if (old !== 'brainrot' || p !== 'townlet') looked.clear(); tape.enter(p, old === 'brainrot' && p === 'townlet'); if (old === 'brainrot' && p === 'townlet') lifeKey = ''; } }
      if (!S.fall) me.fell = false; ember(); tape.step(dt); if (jumpStep()) return;                 // всё, что он знал о мире, — уже о прежнем месте
      if (wink && !S.busy && wink.next().done) wink = null;
      dark = N.lid.to > 0 && !wink && !N.lid.go && !N.lid.under && !S.busy ? dark + dt : 0; if (dark > 4) { dark = 0; N.lid.to = 0; }      // веко закрыли и забыли — так не бывает, но темнота у идущего сама собой — хуже
      late = tape.st === 'over' && !tape.more && me.far && (!N.talk || N.zone.ring < 1) ? late + dt : 0; if (late > 1.5) { late = 0; if (me.far() > 20) tape.encore(); } if (me.guard) me.guard.at = warpedDist(S.x, S.y);
      if (tape.left < 25 && !tape.warm) { tape.warm = true; const r = N.zone.ring; tape.next(r <= 0 && me.special && A.has('townlet') ? 'townlet' : r < RINGS ? PLACES[r + 2].id : r === RINGS ? 'edge' : 'brainrot'); } else if (tape.left > 30) tape.warm = false;
      // бумага открылась сама — несколько секунд, и закрыть
      if (S.lookOpen && !N.talk) { me.paper += dt; if (me.paper > (me.byHand ? 30 : AUTO.PAPER)) { me.paper = 0; me.byHand = false; H.closeLook(); } } else { me.paper = 0; if (!S.lookOpen && !N.sheet) me.byHand = false; }
      if (A.held) { me.hands = AUTO.HANDS; } else if (me.hands > 0) me.hands -= dt; if (me.gazeHands > 0) me.gazeHands -= dt;
      // автор сошёл под землю или уехал в вагонетке: там ведёт он; оставил — через сорок секунд странник снова наверху
      if (N.und) { if (life) fresh(); run.v = 0; keys.delete('ShiftLeft'); if (me.hands > 0) me.under = 0; else if ((me.under = (me.under || 0) + dt) > 40) { me.under = 0; goTo(PLACES[clamp(N.zone.ring, 0, RINGS + 1) + 1].id); } was = [S.x, S.y]; return; }
      const free = !S.fall && !S.held && !S.busy; if (S.fall && !S.busy && me.gazeHands <= 0) fallGaze();
      if (!free || me.hands > 0) { if (life) fresh(); if (run.v > WALK) keys.delete('ShiftLeft'); run.v = 0; was = [S.x, S.y]; return; }
      // сменилось место — другой сценарий (девятое кольцо — одно на все стороны: к проходу идут вдоль огня). Ведёт вещь, открыт план — ждать
      if (!N.sheet && !S.ride) {
        const [k, f] = scene(), key = k + ':' + sideNow(), same = key === lifeKey || (k === 'ring' + RINGS && lifeKey.startsWith(k + ':'));
        if (settled && (!life || !same)) { lifeKey = key; eyes.pan = null; eyes.glance = null; me.gate = false; me.far = null; if (k !== 'town' && N.zone.ring <= RINGS) me.side = me.from || sideNow(); life = me.stand ? idle(1e9) : f(k === 'town' ? me.side : sideNow()); }
        if (N.talk && !chat) chat = talkOn(); if (chat && chat.next().done) chat = null;
        if (life) { const r = life.next(); if (r.done) life = null; }
      }
      if (me.stand) halt();
      if (S.ride || S.wake) gazeFree(G); else if (me.gazeHands <= 0) gazeStep();
      was = [S.x, S.y];
    },
    // ноги: f и s — от взгляда. Руки автора — как есть
    walk(f, s) {
      if (me.hands > 0 || S.fall) return [f, s]; const to = run.on ? run.to : 0, k = to > run.v ? 62 : 90; run.v += clamp(to - run.v, -k * dt, k * dt); if (run.v < 1.5 && !run.on) return [0, 0];
      const top = run.v > WALK * 1.02 ? RUN : WALK; if (top === RUN) keys.add('ShiftLeft'); else { keys.delete('ShiftLeft'); keys.delete('ShiftRight'); } const m = clamp(run.v / top, 0, 1), sn = Math.sin(S.yaw), cs = Math.cos(S.yaw); return [(-sn * run.x + cs * run.y) * m, (-cs * run.x - sn * run.y) * m];
    },
    // для проверок и строки: чем занят
    info: () => ({ place: tape.id, left: tape.left, st: tape.st, side: me.side, loop: me.loop, life: lifeKey, run: { ...run }, hands: me.hands, ...log }),
  };
  return A;
}
