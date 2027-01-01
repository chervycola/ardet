// ═══════════════════════════════════════
// НА ПОЛЯХ — что делается за огнём во второй раз (weave/MARGIN_ROT_2026-12-31.md; слово автора 31.12: «пару-другую фишечек из надлома
// четвёртой стены»). Мир там — тетрадный лист, и рисует его карандаш, пока ты идёшь:
//   поле      — сколько нарисовано в каждом месте (0 — одна клетка, 85 — построения, 170 — линия, 255 — со штрихом); нарисованное остаётся;
//   карандаш  — идёт впереди и рисует; обогнали — догоняет и торопится; стоят — дорисовывает вокруг, а потом от скуки рисует на полях;
//   пропуски  — на бегу кадры редеют, глаз прыгает, а за спиной остаются фигуры, которыми странник не побыл. Постоял — догоняют и входят в него;
//   запись    — страница за страницей: какие прожиты, какие пропущены. Из неё потом листается уголок журнала (marginfall.js).
// Мера — точки карты (x — восток, y — юг), секунды; взгляд yaw 0 — на юг, π/2 — на запад. Чистый счёт: ни WebGL, ни страницы, ни случая снаружи.
// Печать — marginprint.js, формы — marginform.js, проводка — margingame.js.
// ═══════════════════════════════════════
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export const MG = {
  N: 256, CELL: 8,                                         // окно поля: N×N клеток по CELL единиц, ходит за странником по кругу (2048 единиц вширь)
  MARK: 85, LINE: 170, DONE: 255,                           // построения, линия, штрих
  AHEAD: 120, LEAD: 92, WIDE: 48,                                      // на сколько впереди идущего рисует и как далеко ходит в стороны
  PACE: 74, RUSH: 88, FLY: 300,                            // ход острия: рисуя; вдогонку (бег странника — 104: не догнать); поднятым
  BRUSH: 30, RATE: 620,                                    // охват штриха и сколько прибавляет за секунду
  HATCH: 4.6, STROKE: 24, WOB: [0.86, 1.3], PAUSE: 0.3,    // штрихов в секунду, длина штриха; ход одного против другого; передышка — во сколько раз медленнее возвращается
  THING: [1.5, 26], SEE: 430,                              // вещь рисуется THING[0] + r / THING[1] секунд; с какой дали он за неё берётся
  RUN: 64, UP: 4.2, WALK: 8, REST: 3,                      // спешка: с какой скорости растёт, за сколько секунд; шагом сходит, стоящего отпускает
  STEPS: [[0.28, 0], [0.45, 12], [0.64, 8], [0.84, 4], [9, 2.5]],   // спешка до — кадров в секунду (0 — без рывков)
  MAN: 36, MEN: 40, LANE: 18,                              // через сколько единиц остаётся пропущенная фигура, сколько их помнится; на сколько она в стороне от тропы: побежал прямо — иначе стоят в затылок, комом
  WAIT: 0.9, WAVE: 0.16, COME: 176, HOP: 8, JOIN: 12,      // постоял столько — пошли, одна за другой; ход; кадров в секунду (на тройках); с какой дали вошла
  HEAD: 18, BY: 27, OVER: 2.4, BOIL: [8, 2.7],             // ближе к голове тело карандаша не подходит; на сколько сбоку проходит мимо бегущего; во сколько раз гуще рисует перед идущим шагом; сколько раз в секунду рисунок перерисован — на ходу и перед стоящим
  BORED: 6.5, DRAW: { hand: 8, onfim: 11, snail: 11, rabbit: 12 }, AGAIN: 7.3, FAR: 60,   // когда берётся рисовать на полях, сколько рисует (по длине линий: рука не мечется), сколько отдыхает, как далеко от глаза
  THINK: 1.7, NOD: [0.95, 1.13], NODS: [4.6, 10],          // на полпути задумывается: сколько секунд; когда концом о стол — тук-тук; стоит без дела — через столько снова (нарисовал всё — втрое реже)
  KINDS: ['hand', 'onfim', 'snail', 'rabbit'], PAGES: 96,
};

// какое падение впереди: первое — своей стороны (песок юга), дальше через раз — тетрадь. q — ?beyond=margin|side
export const marginKind = (falls, q = null) => (q === 'margin' ? 'margin' : q === 'side' ? null : (Math.max(0, falls | 0) % 2 ? 'margin' : null));

// ── поле рисунка ── окно по кругу: клетка мира (i, j) лежит в data по остаткам; ушло из окна — чистый лист.
// 1 — за чертой полей: там и клетки нет, и штрих не берётся (blank(x, y, запас) — за чертой ли место; margingame.js). Глубину каждой клетки не считать: сперва — середину куска 16×16, с запасом
export const BLANK = 1;
export const makeField = (blank = null) => ({ n: MG.N, cell: MG.CELL, data: new Uint8Array(MG.N * MG.N), i0: 0, j0: 0, set: false, ver: 0, blank, far: new Map() });
const nil = (f, i, j) => { if (!f.blank) return 0; const a = i >> 4, b = j >> 4, k = a * 65536 + b; let q = f.far.get(k); if (q === undefined) f.far.set(k, q = f.blank((a * 16 + 8) * f.cell, (b * 16 + 8) * f.cell, 0.14)); return q && f.blank((i + 0.5) * f.cell, (j + 0.5) * f.cell, 0) ? BLANK : 0; };
const slot = (f, i, j) => (((j % f.n) + f.n) % f.n) * f.n + (((i % f.n) + f.n) % f.n);
export function fieldTo(f, x, y) {
  const i1 = Math.floor(x / f.cell) - (f.n >> 1), j1 = Math.floor(y / f.cell) - (f.n >> 1), di = i1 - f.i0, dj = j1 - f.j0;
  if (f.set && !di && !dj) return;
  if (!f.set || Math.abs(di) >= f.n || Math.abs(dj) >= f.n) { if (!f.blank) f.data.fill(0); else for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) f.data[slot(f, i1 + i, j1 + j)] = nil(f, i1 + i, j1 + j); }
  else {
    for (let k = 0; k < Math.abs(di); k++) { const i = di > 0 ? f.i0 + f.n + k : f.i0 - 1 - k; for (let j = 0; j < f.n; j++) f.data[slot(f, i, j1 + j)] = nil(f, i, j1 + j); }
    for (let k = 0; k < Math.abs(dj); k++) { const j = dj > 0 ? f.j0 + f.n + k : f.j0 - 1 - k; for (let i = 0; i < f.n; i++) f.data[slot(f, i1 + i, j)] = nil(f, i1 + i, j); }
  }
  f.i0 = i1; f.j0 = j1; f.set = true; f.ver++;
}
export function fieldAt(f, x, y) { const i = Math.floor(x / f.cell), j = Math.floor(y / f.cell); return f.set && i >= f.i0 && i < f.i0 + f.n && j >= f.j0 && j < f.j0 + f.n ? f.data[slot(f, i, j)] : 0; }
// прибавить вокруг точки: add — в середине, к краю сходит (hard — ровно до края); не выше cap
export function fieldAdd(f, x, y, r, add, cap = 255, hard = false) {
  const c = f.cell, a = Math.floor((x - r) / c), b = Math.floor((x + r) / c), p = Math.floor((y - r) / c), q = Math.floor((y + r) / c); let any = false;
  for (let j = Math.max(p, f.j0); j <= Math.min(q, f.j0 + f.n - 1); j++) for (let i = Math.max(a, f.i0); i <= Math.min(b, f.i0 + f.n - 1); i++) {
    const d = Math.hypot((i + 0.5) * c - x, (j + 0.5) * c - y); if (d > r) continue;
    const s = slot(f, i, j), v = f.data[s], w = Math.min(cap, v + add * (hard ? 1 : 1 - smooth(d / r))); if (v !== BLANK && w > v) { f.data[s] = Math.max(BLANK + 1, w); any = true; }
  }
  if (any) f.ver++;
}

// ── состояние ── seed — случай; out — куда наружу от огня: карандаш уже там, за AHEAD единиц, и рисует — бегущий сперва видит его впереди и догоняет
export function makeMargin({ seed = 1, x = 0, y = 0, blank = null, out = [0, 1] } = {}) {
  const st = { t: 0, rnd: (seed * 2654435761) >>> 0, field: makeField(blank), haste: 0, fps: 0, rest: 0, eye: { x, y }, from: null, jump: 9, wait: 0, men: [], doodles: [], bored: 0, kind: 0, stop: false, log: [], run: 0, ph: 0, far: 0, boil: 0,
    c: { x: x + out[0] * MG.AHEAD, y: y + out[1] * MG.AHEAD }, job: null, side: 1, weave: 0, arm: null, hn: -1, set: 5, pace: 1, rate: MG.HATCH, rests: false, muse: 0, mused: -9, tip: { x: x + out[0] * MG.AHEAD, y: y + out[1] * MG.AHEAD, h: 0, up: 0, az: 2.35, tilt: 0.62, press: 0, mode: 'lead' }, was: { x, y }, dir: [...out] };
  fieldTo(st.field, x, y); return st;
}
const rnd = st => { st.rnd = (st.rnd + 0x6D2B79F5) >>> 0; let t = st.rnd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// перелёт: поднял, перенёс, опустил; пока летит — не рисует
function fly(st, x, y, h = 0) { const c = st.c, d = Math.hypot(x - c.x, y - c.y); st.arm = d < 14 ? null : { x0: c.x, y0: c.y, h0: st.tip.h, x, y, h, t: 0, T: Math.max(0.16, d / MG.FLY) }; if (!st.arm) { c.x = x; c.y = y; } }
// что ещё не дорисовано впереди (или вокруг — стоящему): [x, y, r, h]
function thingFor(st, E, all) {
  let best = null, bs = Infinity;
  for (const T of E.things || []) {
    const dx = T[0] - E.x, dy = T[1] - E.y, d = Math.hypot(dx, dy); if (d > MG.SEE + T[2] || fieldAt(st.field, T[0], T[1]) >= 250) continue;
    const c = (dx * st.dir[0] + dy * st.dir[1]) / (d || 1); if (all ? d > T[2] + 150 : c < 0.45) continue;                       // стоящему — только то, что рядом
    const s = d - (all ? 0 : 120 * c); if (s < bs) { bs = s; best = T; }
  }
  return best;
}
// рука, а не станок: у каждого штриха свой ход, а через пять–девять — передышка: остриё задерживается над листом. Ровный ход и глазу виден, и слышен дробью
function hand(st) { const n = Math.floor(st.ph); if (n === st.hn) return; st.hn = n; st.pace = MG.WOB[0] + (MG.WOB[1] - MG.WOB[0]) * rnd(st); st.rests = st.set-- <= 0; if (st.rests) st.set = 4 + Math.floor(5 * rnd(st)); }
// задумался — постучал о стол, дважды: q — секунда раздумья, was — какой была шаг назад; отдаёт, какая доля высоты осталась
function nod(q, was, ev) { let k = 0; for (const t of MG.NOD) { k = Math.max(k, 1 - Math.abs(q - t) / 0.11); if (was < t && q >= t) ev.push('tap'); } return 1 - smooth(k); }
// острие штрихует: штрих проводится, возвращается поднятым. s — мера штриха: по земле наискось, у вещи — отвесно
function stroke(st, dt, x, y, { h = 0, len = MG.STROKE, tall = 0, quick = 1 } = {}) {
  hand(st); st.ph += dt * MG.HATCH * quick * st.pace * (st.rests && st.ph % 1 >= 0.62 ? MG.PAUSE : 1); hand(st); st.rate = MG.HATCH * quick * st.pace; const u = st.ph % 1, down = u < 0.62, k = down ? smooth(u / 0.62) : 1 - smooth((u - 0.62) / 0.38), t = st.tip;
  t.press = down ? 0.55 + 0.45 * Math.sin(Math.PI * u / 0.62) : 0; const L = (k - 0.5) * len;
  t.x = x + 0.71 * L * (tall ? 0.12 : 1); t.y = y - 0.71 * L * (tall ? 0.12 : 1); t.up = down ? 0 : 2.6 * Math.sin(Math.PI * (u - 0.62) / 0.38); t.h = h + (tall ? tall * k : 0) + t.up;
  return down;
}

// мимо плеча, а не сквозь глаз: тело карандаша на высоте глаз к голове ближе HEAD не подходит — ни к той, что идёт, ни к той, что на спешке отстала кадром
const leanOf = T => [Math.sin(T.az), Math.cos(T.az)];
function shoulder(st, E) {
  const T = st.tip, L = leanOf(T), h = clamp((21 - T.h) / Math.cos(T.tilt), 0, 230) * Math.sin(T.tilt);
  for (const q of st.fps ? [E, st.eye] : [E]) { let dx = T.x + L[0] * h - q.x, dy = T.y + L[1] * h - q.y, d = Math.hypot(dx, dy); if (d >= MG.HEAD) continue; if (d < 0.5) { [dx, dy] = L; d = 1; T.x += dx * MG.HEAD; T.y += dy * MG.HEAD; continue; } T.x += dx / d * (MG.HEAD - d); T.y += dy / d * (MG.HEAD - d); }
}
// куда лечь рисунку. Широкий кадр — рядом, справа и слева от середины; узкий (телефон стоймя) — столбиком, как на полях тетради, и дальше от глаза: влезает целиком. Ложится на чистое место:
// не поверх вещи (разве что она во весь кадр: стоишь внутри купола), не поверх прежнего рисунка и не на W. Рука показывает домой: лист с ней повёрнут к дому, насколько её ещё можно прочесть (TURN)
const HALF = 15.6, TALL = 26, TURN = 1.02;
export function placeFor(st, E, kind) {
  const s = st.side = -st.side, a = E.look || 0, f = [-Math.sin(a), Math.cos(a)], tall = E.tan > 0 && MG.FAR * E.tan < 34, far = tall ? clamp(32 / E.tan, MG.FAR, 126) : MG.FAR, half = Math.atan(E.tan || 1);
  const L = kind === 'hand' ? (tall ? [[5, 0, 0.58], [5, 32, 1]] : [[30, 0, 1], [16, 0, 1], [52, 0, 1], [74, 0, 1]]) : tall ? [[0, 0, 1], [0, 32, 1], [0, 60, 1], [32, 0, 1]] : [[16, 0, 1], [52, 0, 1], [88, 0, 1]];
  // тень вещи в кадре: куда от взгляда, полширины, низ и верх — всё углами
  const seen = (x, y, r, lo, hi) => { const dx = x - E.x, dy = y - E.y, d = Math.max(1, Math.hypot(dx, dy)); return [Math.atan2(-dx * f[1] + dy * f[0], dx * f[0] + dy * f[1]), Math.asin(Math.min(1, r / d)), (lo - 21) / d, (hi - 21) / d, d]; };
  const busy = [...(E.things || []).map(q => seen(q[0], q[1], q[2], 0, q[3] || 30)).filter(q => q[4] < 330 && q[1] < 0.6), ...st.doodles.map(d => seen(d.x, d.y, 13, d.up || 0, (d.up || 0) + TALL - 2)), ...(E.w ? [seen(E.w.x, E.w.y, 16, 0, 40)] : [])];
  let best = null; L.forEach(([k, up, z], i) => { for (const sg of k ? [s, -s] : [s]) {
    const q = far * z, x = E.x + f[0] * q - f[1] * sg * k, y = E.y + f[1] * q + f[0] * sg * k, me = seen(x, y, HALF, up, up + TALL), face = Math.atan2(-(E.x - x), E.y - y); let cost = i * 0.4 + (sg === s ? 0 : 0.1) + (Math.abs(me[0]) + 0.6 * me[1] > half ? 3 : 0), yaw = face, flip = null;
    for (const o of busy) { const over = me[1] + o[1] - Math.abs(wrap(me[0] - o[0])); if (over > 0.02 && o[2] < me[3] && o[3] > me[2]) cost += 10 + over; }
    if (kind === 'hand' && E.home) { let d = 9; for (const g of [1, -1]) { const q2 = wrap(Math.atan2(g * (E.home[1] - y), g * (E.home[0] - x)) - face); if (Math.abs(q2) < Math.abs(d)) { d = q2; flip = g > 0; } } yaw = face + clamp(d, -TURN, TURN); cost += Math.max(0, Math.abs(d) - TURN) / 0.17; }
    if (!best || cost < best.cost) best = { cost, x, y, up, yaw, flip };
  } }); return best;
}
// ── шаг ── E: { dt, x, y — ноги, vx, vy — ход (ед/с), look — взгляд (yaw), tan — сколько кадра вбок от середины, going — идёт сам, depth — доля пустыни, calm, w — { x, y } бегущего W, things, home: [x, y] }
export function marginStep(st, E) {
  const ev = []; let left = Math.min(0.25, E.dt); st.E = E;
  while (left > 1e-6) { const h = Math.min(1 / 30, left); left -= h; tick(st, E, h, ev); if (!st.stop && st.tip.mode !== 'doodle') shoulder(st, E); }
  return ev;
}
function tick(st, E, dt, ev) {
  st.t += dt; const v = Math.hypot(E.vx, E.vy), f = st.field, T = st.tip; fieldTo(f, E.x, E.y); st.far = Math.max(st.far, E.depth || 0);
  if (v > 8) { const k = 1 - Math.exp(-dt / 0.35); st.dir[0] += (E.vx / v - st.dir[0]) * k; st.dir[1] += (E.vy / v - st.dir[1]) * k; const l = Math.hypot(st.dir[0], st.dir[1]) || 1; st.dir[0] /= l; st.dir[1] /= l; }
  // спешка
  st.rest = E.going || v > 8 ? 0 : st.rest + dt; if (!E.calm) st.boil += dt * MG.BOIL[st.rest > 2 ? 1 : 0];
  st.haste = clamp(st.haste + dt * (st.rest > 0.25 ? -1 / MG.REST : v > MG.RUN ? (v / 104) / MG.UP : -1 / MG.WALK), 0, 1);
  // ── глаз: на спешке стоит и прыгает ──
  const fps = E.calm ? 0 : MG.STEPS.find(q => st.haste <= q[0])[1]; st.fps = fps; st.jump += dt;
  if (!fps || st.rest > 0.4) { st.eye.x = E.x; st.eye.y = E.y; st.wait = 0; }
  else if ((st.wait += dt) >= 1 / fps) { st.wait = Math.min(1 / fps, st.wait - 1 / fps); if (Math.hypot(E.x - st.eye.x, E.y - st.eye.y) > 3) { st.from = { ...st.eye }; st.jump = 0; st.eye.x = E.x; st.eye.y = E.y; ev.push('jump'); } }
  // ── что осталось за спиной ── через каждые MAN единиц пути — страница; на спешке страница пропущена, и на её месте остаётся фигура
  { const dx = E.x - st.was.x, dy = E.y - st.was.y, d = Math.hypot(dx, dy); if (d > 400) st.was = { x: E.x, y: E.y }; else if (d >= MG.MAN) {
    const skip = st.haste > MG.STEPS[0][0]; st.log.push(skip ? 1 : 0); st.run++; if (st.log.length > MG.PAGES) { st.log.shift(); for (const m of st.men) m.i--; for (const d of st.doodles) d.i--; }
    if (skip) { const p = st.men.at(-1); if (!p || st.t - p.t > 1.5) st.lane = -(st.lane || 1); const o = MG.LANE * st.lane / d;      // новый бег — с другой стороны
      st.men.push({ x: st.was.x + dx * 0.5 - dy * o, y: st.was.y + dy * 0.5 + dx * o, yaw: Math.atan2(-dx, dy), ph: (st.run % 12) / 12, run: 1, head: 0, i: st.log.length - 1, t: st.t, go: false, acc: 0, wait: true }); ev.push('men'); if (st.men.length > MG.MEN) st.men.shift(); }
    st.was = { x: E.x, y: E.y }; } }
  // постоял — догоняют: ближние первыми, рывками; пошёл — встали, где были
  if (st.men.length) {
    const near = st.rest > MG.WAIT && !st.stop ? [...st.men].sort((a, b) => Math.hypot(a.x - E.x, a.y - E.y) - Math.hypot(b.x - E.x, b.y - E.y)) : null;
    st.men = st.men.filter(m => {
      const k = near ? near.indexOf(m) : -1; m.go = k >= 0 && st.rest > MG.WAIT + k * MG.WAVE;
      if (E.w) { const a = Math.atan2(-(E.w.x - m.x), E.w.y - m.y), far = Math.hypot(E.w.x - m.x, E.w.y - m.y); m.head += (clamp(far < 170 ? wrap(a - m.yaw) : 0, -1.25, 1.25) - m.head) * (1 - Math.exp(-dt / 0.12)); } else m.head *= Math.exp(-dt / 0.3);
      // проступает, когда глаз уже впереди неё: перед глазами пропущенного не бывает. Бежит спиной вперёд — она в кадре, и встаёт поодаль
      if (m.wait && (st.eye.x - m.x) * -Math.sin(m.yaw) + (st.eye.y - m.y) * Math.cos(m.yaw) > 16) { const dx = m.x - st.eye.x, dy = m.y - st.eye.y, d = Math.hypot(dx, dy), a = E.look || 0; if (-Math.sin(a) * dx + Math.cos(a) * dy < 0.5 * d || d > 90) m.wait = false; }
      if (!m.go) { m.acc = 0; return true; }
      m.wait = false;
      m.acc += dt; const hop = E.calm ? dt : 1 / MG.HOP; if (!E.calm && m.acc < hop) return true; m.acc = E.calm ? 0 : m.acc - hop;
      const dx = E.x - m.x, dy = E.y - m.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, MG.COME * hop); m.x += dx / d * s; m.y += dy / d * s; m.yaw = Math.atan2(-dx, dy); m.ph = (m.ph + s / 88) % 1;
      if (d - s > MG.JOIN) return true;
      if (m.i >= 0 && m.i < st.log.length) st.log[m.i] = 0;       // вошёл — страница прожита
      ev.push('join'); return false;
    });
  }
  // ── карандаш ──
  if (st.stop) { T.press = 0; T.mode = 'stop'; return; }
  if (st.arm) {                                                  // перелёт
    const a = st.arm; a.t += dt; const u = clamp(a.t / a.T, 0, 1), k = smooth(u); st.c.x = mix(a.x0, a.x, k); st.c.y = mix(a.y0, a.y, k); T.x = st.c.x; T.y = st.c.y; T.h = mix(a.h0, a.h, k) + Math.min(34, 7 + 60 * a.T) * Math.sin(Math.PI * u); T.up = T.h; T.press = 0;
    if (u >= 1) st.arm = null; return;
  }
  const c = st.c, ahead = (c.x - E.x) * st.dir[0] + (c.y - E.y) * st.dir[1], still = st.rest > 0.8, J = st.job;
  const done = () => { st.job = null; };
  // W перед глазами — карандаш в стороне, и наклонён от него; right — куда от взгляда вправо
  const la = E.look || 0, lean = leanOf(T), wd = E.w ? Math.hypot(E.w.x - E.x, E.w.y - E.y) : 1e9, by = wd < 150 && -Math.sin(la) * (E.w.x - E.x) + Math.cos(la) * (E.w.y - E.y) > 0.3 * wd, wr = by ? -Math.cos(la) * (E.w.x - E.x) - Math.sin(la) * (E.w.y - E.y) : 0, lr = -Math.cos(la) * lean[0] - Math.sin(la) * lean[1], bs = Math.abs(lr) > 0.25 ? Math.sign(lr) : wr > 0 ? -1 : 1;
  // бегущего — мимо плеча, с той стороны, куда он от него наклонён
  const ls = -st.dir[1] * lean[0] + st.dir[0] * lean[1]; if (Math.abs(ls) > 0.2) st.sd = Math.sign(ls); const sd = st.sd || 1;
  if (J && J.kind === 'thing' && !still && ahead < -40) done();    // обогнали — бросил недорисованным
  if (J && J.kind === 'doodle' && !still && Math.hypot(J.d.x - E.x, J.d.y - E.y) > 150) done();      // ушёл — рисунок брошен на полуслове
  if (!st.job) {
    const th = st.haste > 0.45 || v > MG.RUN || by ? null : thingFor(st, E, still && st.rest > 2.5), bored = still && st.rest > MG.BORED + (th ? 4 : 0) && st.t > st.bored && st.kind < MG.KINDS.length;      // соскучился — рисует на полях, даже если рядом что-то ещё не дорисовано
    if (still && st.rest < 2.6 && !by) { st.job = { kind: 'round', a: Math.atan2(c.y - E.y, c.x - E.x), r: 45 }; T.mode = 'fill'; }
    else if (th && !bored && (still || st.ground > 1.3)) { st.job = { kind: 'thing', T: th, t: 0, n: MG.THING[0] + th[2] / MG.THING[1], a0: Math.atan2(E.y - th[1], E.x - th[0]), v0: fieldAt(f, th[0], th[1]) }; st.ground = 0; T.mode = still ? 'fill' : 'lead'; const a = st.job.a0 - 0.9; fly(st, th[0] + Math.cos(a) * (th[2] + 3), th[1] + Math.sin(a) * (th[2] + 3)); if (!st.arm) return; ev.push('scratch'); return; }
    else if (bored) {
      const kind = MG.KINDS[st.kind++], { x, y, up, yaw, flip } = placeFor(st, E, kind), d = { kind, x, y, up, yaw, u: 0, t: st.t, i: st.log.length, flip: flip === null ? rnd(st) < 0.5 : flip };
      st.doodles.push(d); st.job = { kind: 'doodle', d, t: 0 }; T.mode = 'doodle'; ev.push('doodle'); const p = E.doodleAt && E.doodleAt(d); if (p) { fly(st, p.x, p.y, p.h); if (st.arm) return; }      // к рисунку — перелётом, а не скачком
    } else st.job = { kind: 'ground', t: 0 };
  }
  const K = st.job;
  if (K.kind === 'round') {                                        // стоят: обводит вокруг, всё шире, и дорисовывает до штриха
    const w = MG.PACE * 1.95 / Math.max(20, K.r); K.a += w * dt; K.r += 12 * w * dt; c.x = E.x + Math.cos(K.a) * K.r; c.y = E.y + Math.sin(K.a) * K.r;
    if (stroke(st, dt, c.x, c.y, { quick: 0.8 })) fieldAdd(f, c.x, c.y, MG.BRUSH + 14, MG.RATE * 1.9 * dt); T.mode = 'fill'; if (K.r > 125 || !still) done();
  } else if (K.kind === 'thing') {                                 // вещь: ведёт отвесные штрихи по стороне, что видна, а проступает она вся — слоями
    const [tx, ty, r, hh] = K.T, slow = 1 + 0.8 * st.haste; K.t += dt / slow; const u = clamp(K.t / K.n, 0, 1), a = K.a0 - 0.95 + 1.9 * (0.5 - 0.5 * Math.cos(u * Math.PI * 5)); c.x = tx + Math.cos(a) * (r + 3); c.y = ty + Math.sin(a) * (r + 3);
    stroke(st, dt, c.x, c.y, { len: 6, tall: Math.min(hh || 30, 90) }); const want = mix(K.v0, st.haste > 0.45 ? MG.MARK : 255, u); fieldAdd(f, tx, ty, r + 14, Math.max(0, want - fieldAt(f, tx, ty)), 255, true); T.mode = still ? 'fill' : 'lead';
    if (u >= 1) { ev.push('done'); done(); st.ground = 0; }
  } else if (K.kind === 'doodle') {                                // рисует на полях: остриё ведёт линию (точку даёт margingame.js по marginform.js doodleAt)
    if (K.hold > 0) K.hold = Math.max(0, K.hold - dt); else K.t += dt; K.d.u = clamp(K.t / MG.DRAW[K.d.kind], 0, 1); const p = E.doodleAt ? E.doodleAt(K.d) : null; T.press = 0.7; T.mode = 'doodle';
    if (p) { T.x = p.x; T.y = p.y; T.h = p.h + (p.down ? 0 : 1.6); T.up = p.down ? 0 : 1.6; T.press = p.down ? 0.8 : 0; c.x = p.x; c.y = p.y; }
    if (!K.mused && K.d.u > 0.36 && (!p || !p.down || K.d.u > 0.62)) { K.mused = true; K.hold = MG.THINK; }                                   // между линиями — подумать: поднял, постучал о стол перед рисунком, вернулся
    if (K.hold > 0 && p) { const q = MG.THINK - K.hold, a = smooth(q / 0.4) * smooth(K.hold / 0.35); T.press = 0; T.x = mix(p.x, mix(p.x, E.x, 0.22), a); T.y = mix(p.y, mix(p.y, E.y, 0.22), a); T.h = T.up = mix(p.h + 1.6, 5, a) * nod(q, q - dt, ev); }
    if (K.d.u >= 1) { st.bored = st.t + MG.AGAIN; ev.push('done'); done(); }
  } else {                                                         // земля: впереди идущего, из стороны в сторону; обогнали — вдогонку, наспех
    K.t += dt; st.ground = (st.ground || 0) + dt; const chase = !still && ahead < 24 && v > 30, idle = still && st.rest > 2.6, pass = !still && !chase && v > MG.RUN && ahead < 100;
    st.weave += dt * (chase ? 1.1 : 2.1); const wv = Math.sin(st.weave * 1.35), sw = chase || pass ? sd * (MG.BY + 5 * wv) : wv * MG.WIDE, le = chase ? 34 : idle ? 60 : clamp(MG.LEAD * (0.55 + 0.45 * v / 46), 46, 130);
    st.aside = idle && st.doodles.length ? st.aside || [E.x - Math.sin(la) * 34 - Math.cos(la) * 80 * st.side, E.y + Math.cos(la) * 34 - Math.sin(la) * 80 * st.side] : null;       // нарисовал — отошёл в сторону, чтобы было видно
    const wa = by && !chase && !pass ? [64, bs * (46 + 8 * wv)] : null, gx = wa ? E.x - Math.sin(la) * wa[0] - Math.cos(la) * wa[1] : st.aside ? st.aside[0] : E.x + st.dir[0] * le - st.dir[1] * sw, gy = wa ? E.y + Math.cos(la) * wa[0] - Math.sin(la) * wa[1] : st.aside ? st.aside[1] : E.y + st.dir[1] * le + st.dir[0] * sw;
    const d = Math.hypot(gx - c.x, gy - c.y), sp = chase ? MG.RUSH : Math.min(MG.PACE * (d > 60 ? 1.5 : 1), v > MG.RUN ? MG.PACE * 1.1 : 999);       // бегущего не держит: тот его и обгоняет
    if (!chase && d > 190) { fly(st, gx, gy); if (st.arm) { T.mode = 'lead'; return; } }
    if (d > 0.5 && !(idle && st.muse > 0.2)) { const q = Math.min(1, sp * dt / d); c.x += (gx - c.x) * q; c.y += (gy - c.y) * q; }
    if (idle) { if (st.t - st.mused > 0.5) st.muse = 0; st.mused = st.t; const q = st.muse; st.muse += dt; T.x = c.x; T.y = c.y; T.h = T.up = (5 + 0.9 * Math.sin(st.t * 2.1)) * nod(st.muse, q, ev); if (q > MG.NOD[1] + 0.4) st.muse -= mix(...MG.NODS, rnd(st)) * (st.kind < MG.KINDS.length ? 1 : 3); T.press = 0; T.mode = 'fill'; }              // дорисовал и ждёт: стоит над листом, постукивает
    else if (stroke(st, dt, c.x, c.y, { quick: chase ? 1.7 : 1, len: chase ? 34 : MG.STROKE })) fieldAdd(f, c.x, c.y, chase ? MG.BRUSH * 0.75 : MG.BRUSH + 6, MG.RATE * (chase ? 0.5 : v > MG.RUN ? 1 : MG.OVER) * dt, chase ? mix(MG.LINE, MG.MARK, st.haste) : 255);
    if (!idle) T.mode = chase ? 'chase' : 'lead';
    if (K.t > 0.6) done();
  }
}
// падение: карандаш встал на полуштрихе. Отдаёт запись хода: n — страниц, skip — какие пропущены, far — докуда дошёл, met — видел ли рисунки на полях, at — на каких страницах
export function marginEnd(st) { st.stop = true; st.tip.mode = 'stop'; if (!st.log.length) st.log.push(0); return { n: st.log.length, skip: st.log.join(''), far: +st.far.toFixed(2), met: st.doodles.map(d => d.kind[0]).join(''), at: st.doodles.map(d => Math.max(0, d.i)) }; }
