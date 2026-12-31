// ЗАПИСКИ, группа B: экраны, приборы, механизмы (scraps.js — поля вещи; scrapkit.js — чем лепить; weave/NOTES_3D_2026-12-30.md — что это и что её держит).
// Почти всё здесь работает само для себя: крутится, тикает, загружается, снимает. Экран ночью — это свет: кость по ночи, без цвета и без мигания чаще двух раз в секунду.
import { C, PAPER, INK, WOOD, OLD, STONE, IRON, RUST, TIN, WHITE, MOSS, T, TAU, FLAT, cl, mix, smooth, roll, pose, at, blend, stool, peg, cinders, kick, done, sway, sheet, write, patch, stroke } from './scrapkit.js';
import { Mesh } from './mesh.js';
import { GLYPH } from './wallfont.js';

// ── СВОЁ ── чего нет в наборе
const G = (emis, tone = 0) => ({ tone, code: C.GROUND, emis });                                                                      // свет растром, без контура: печатается по emis, а не по солнцу
const LIT = { tone: 1, code: C.LIT, emis: 1 };                                                                                       // светится сплошь
const pane = (w, h, z = 0) => { const on = (x, y, up = 0.05) => [x, y, z + up]; on.w = w; on.h = h; return on; };                    // ровный лист: точка на нём
const rect = (m, x0, y0, x1, y1, z, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
const flat = (m, P, z, o) => P.length > 2 && m.poly(P.map(([x, y]) => [x, y, z]), o);
const disc = (m, x, y, z, r, n, o, ry = r) => m.poly(Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU) * r, y + Math.sin(k / n * TAU) * ry, z]), o);
const hoop = (m, x, y, z, r0, r1, n, o) => { const a = { ...o, id: o.id ?? m.id() }, p = (k, r) => [x + Math.cos(k / n * TAU) * r, y + Math.sin(k / n * TAU) * r, z]; for (let k = 0; k < n; k++) m.quad(p(k, r1), p(k + 1, r1), p(k + 1, r0), p(k, r0), a); };
// прямоугольник со скруглёнными углами: двенадцать точек против часовой
const round = (w, h, c) => { const X = w / 2, Y = h / 2, d = c * 0.3; return [[-X + c, -Y], [X - c, -Y], [X - d, -Y + d], [X, -Y + c], [X, Y - c], [X - d, Y - d], [X - c, Y], [-X + c, Y], [-X + d, Y - d], [-X, Y - c], [-X, -Y + c], [-X + d, -Y + d]]; };
// рамка вокруг стекла: кольцо шириной t и скос внутрь на d
function mask(m, w, h, c, t, z, d, o) { const A = round(w + 2 * t, h + 2 * t, c + t * 0.7), B = round(w, h, c), a = { ...o, id: m.id() }, b = { ...o, tone: o.tone * 0.5, id: m.id() }; for (let k = 0; k < 12; k++) { const j = (k + 1) % 12; m.quad([...A[k], z], [...A[j], z], [...B[j], z], [...B[k], z], a); m.quad([...B[k], z], [...B[j], z], [...B[j], z - d], [...B[k], z - d], b); } }
// короб от лица к тылу: R0 = [x0, y0, x1, y1] на глубине z0, R1 — на z1 (дальше)
function hull(m, [x0, y0, x1, y1], z0, [X0, Y0, X1, Y1], z1, o) { m.quad([x0, y1, z0], [x1, y1, z0], [X1, Y1, z1], [X0, Y1, z1], o); m.quad([X0, Y0, z1], [X1, Y0, z1], [x1, y0, z0], [x0, y0, z0], o); m.quad([X0, Y0, z1], [x0, y0, z0], [x0, y1, z0], [X0, Y1, z1], o); m.quad([x1, y0, z0], [X1, Y0, z1], [X1, Y1, z1], [x1, y1, z0], o); m.quad([X1, Y0, z1], [X0, Y0, z1], [X0, Y1, z1], [X1, Y1, z1], o); }
// колба кинескопа без корпуса: стекло лицом к +z, за ним воронка и горло
function bulb(m, w, h, c, d, o) { const A = round(w, h, c), id = m.id(), B = A.map(([x, y]) => { const l = Math.hypot(x, y); return [x / l * 1.1, y / l * 1.1]; }); for (let k = 0; k < 12; k++) { const j = (k + 1) % 12; m.quad([...A[j], 0], [...A[k], 0], [...B[k], -d], [...B[j], -d], { ...o, id }); } m.push().move(0, 0, -d).rotX(-Math.PI / 2); m.lathe([[1.1, 0], [1, 2.4], [0, 2.5]], 7, { ...o, id: m.id() }); m.pop(); flat(m, A, 0, { ...INK, id: m.id() }); }
// край выпуклого многоугольника на высоте y; половина многоугольника по одну сторону прямой a·x + b·y = c
const span = (P, y) => { let l = Infinity, r = -Infinity; for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length]; if (y0 === y1 || (y0 - y) * (y1 - y) > 0) continue; const x = x0 + (x1 - x0) * (y - y0) / (y1 - y0); l = Math.min(l, x); r = Math.max(r, x); } return l < r ? [l, r] : null; };
const cut = (P, a, b, c) => { const out = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 0) out.push(p); if (u * v < 0) { const k = u / (u - v); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } } return out; };
const stripe = (P, a, b, c0, c1) => cut(cut(P, a, b, c1), -a, -b, -c0);
// слово прописями (wallfont.js): h — рост, w — толщина черты, x — левый край; отдаёт правый
const wide = c => Math.max(0, ...(GLYPH[c] || [[2.4]]).flatMap(S => S.filter((_, i) => i % 2 === 0)));
const wordW = (s, h, gap = 1.4) => ([...s].reduce((a, c) => a + (c === ' ' ? 2.2 : wide(c) + gap), -gap)) * h / 6;
function word(m, on, s, x, y, h, w, o = INK, up, gap = 1.4) { const k = h / 6, a = { ...o, id: o.id ?? m.id() }; for (const c of s) { if (c === ' ') { x += 2.2 * k; continue; } for (const S of GLYPH[c] || []) { const P = []; for (let i = 0; i < S.length; i += 2) P.push([x + S[i] * k, y + S[i + 1] * k]); stroke(m, on, P, w, a, up); } x += (wide(c) + gap) * k; } return x; }
// тренога: n ног от (0, h) до круга r
const legs = (m, h, r, o, n = 3, w = 0.42, ph = 0.5) => { for (let k = 0; k < n; k++) { const A = ph + k / n * TAU; m.tube([[Math.sin(A) * 0.4, h, Math.cos(A) * 0.4], [Math.sin(A) * r, -0.4, Math.cos(A) * r]], w, 4, { ...o, id: m.id() }); } };
// на неровной земле: лист ложится по склону и не тонет ни одним углом; бирка — не ниже самой высокой точки под собой
const laid = (x, z, yaw = 0, w = 4.6, h = 6) => q => { const s = (q.ground(x, z + h / 2) - q.ground(x, z - h / 2)) / h; let y = -Infinity; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.max(y, q.ground(x + a * w / 2, z + b * h / 2) - s * b * h / 2); return pose(x, y + 0.14, z, yaw, FLAT - Math.atan(s)); };
const tagOn = (x, z) => q => ({ p: [x, Math.max(...[[0, 0], [0.5, 1.4], [-0.8, 2], [2, 2.2], [-0.3, 3.4], [2.4, 3.2]].map(([a, b]) => q.ground(x + a, z + b))) + 0.14, z], lies: true });
// ящик из планок
function crate(m, w, h, d, near, o = WOOD) {
  const X = w / 2, Z = d / 2; if (!near) { m.box(-X, -0.5, -Z, X, h, Z, { ...o, skip: 'd' }); return; }
  m.box(-X + 0.35, -0.4, -Z + 0.35, X - 0.35, h - 0.2, Z - 0.35, { ...T(0.03), id: m.id(), skip: 'd' }); const n = 3, g = 0.4, s = (h + g) / n;
  for (let i = 0; i < n; i++) { const y0 = i * s - (i ? 0 : 0.5), y1 = i * s + s - g; m.box(-X, y0, Z - 0.3, X, y1, Z, { ...o, id: m.id(), skip: 'b' }); m.box(-X, y0, -Z, X, y1, -Z + 0.3, { ...o, id: m.id(), skip: 'f' }); for (const S of [-1, 1]) m.box(S * X - (S > 0 ? 0.3 : 0), y0, -Z + 0.3, S * X + (S > 0 ? 0 : 0.3), y1, Z - 0.3, { ...o, id: m.id() }); }
  for (const S of [-1, 1]) m.box(S * (X - 0.5) - 0.45, -0.5, Z, S * (X - 0.5) + 0.45, h, Z + 0.25, { ...o, id: m.id(), skip: 'b' }); for (let i = 0; i < 4; i++) m.box(-X, h - 0.3, -Z + i * d / 4 + 0.08, X, h, -Z + (i + 1) * d / 4 - 0.08, { ...o, id: m.id(), skip: 'd' });
}
// где странник был sec секунд назад: след живёт в памяти вещи, пока он рядом
function ago(q, sec) {
  const L = q.mem.way ||= []; if (L.length && L[L.length - 1][0] > q.t) L.length = 0; if (!L.length || q.t - L[L.length - 1][0] > 0.07) { L.push([q.t, q.ex, q.ez]); while (L.length > 2 && L[1][0] < q.t - 4) L.shift(); }
  const t = q.t - sec; let k = L.length - 1; while (k > 0 && L[k][0] > t) k--; const a = L[k], b = L[k + 1]; if (!b || a[0] > t) return { x: a[1], z: a[2] }; const u = cl((t - a[0]) / (b[0] - a[0])); return { x: mix(a[1], b[1], u), z: mix(a[2], b[2], u) };
}
// очерк человека: [доля роста, полуширина в долях роста]. man рисует его рядами внутри стекла P: x — где стоит, y — где ступни, h — рост
const MAN = [[0, 0.075], [0.03, 0.085], [0.3, 0.105], [0.33, 0.14], [0.55, 0.118], [0.72, 0.132], [0.79, 0.142], [0.825, 0.11], [0.845, 0.046], [0.868, 0.044], [0.888, 0.062], [0.93, 0.074], [0.972, 0.058], [1, 0.012]];
const girth = v => { let k = 1; while (k < MAN.length - 1 && MAN[k][0] < v) k++; const [a, p] = MAN[k - 1], [b, r] = MAN[k]; return mix(p, r, cl((v - a) / (b - a))); };
function man(m, P, x, y, h, z, o, n = 28) {
  for (let j = 0; j < n; j++) { const v0 = j / n, v1 = (j + 1) / n, y0 = y + h * v0, y1 = y + h * v1, A = span(P, y0), B = span(P, y1); if (!A || !B) continue; const w0 = girth(v0) * h, w1 = girth(v1) * h, g = v1 < 0.31 ? 0.018 * h : 0;
    for (const [a0, b0, a1, b1] of g ? [[-w0, -g, -w1, -g], [g, w0, g, w1]] : [[-w0, w0, -w1, w1]]) { const l0 = Math.max(A[0], x + a0), r0 = Math.min(A[1], x + b0), l1 = Math.max(B[0], x + a1), r1 = Math.min(B[1], x + b1); if (r0 > l0 && r1 > l1) m.quad([l0, y0, z], [r0, y0, z], [r1, y1, z], [l1, y1, z], o); } }
}
// сколько раз странник уже брался за вещь (память живёт, пока он рядом); clock — свои часы вещи: после E стоят H секунд и идут дальше с того же места
function taken(q) { const M = q.mem, now = q.open < 0 ? null : q.t - q.open; M.times ||= 0; if (M.at !== undefined && M.at !== null && (now === null || Math.abs(now - M.at) > 0.15)) { M.times++; M.at = null; } if (now !== null) M.at ??= now; return M.times; }
const clock = (q, H) => q.t - H * taken(q) - (q.open < 0 ? 0 : Math.min(q.open, H));

// ── ОГОНЬ ПО ВЕЩИ ── движок меняет вид разом: с листом вещь стоит целой, пока он в воздухе (34 с), без листа — сгорает в миг, как подошёл фронт. Здесь между «цела» и «сгорела» — четыре секунды.
// c — сколько накоптило, f — сколько сгорело (0…1): то, что горит, чернеет и оседает сверху вниз (pyre), то, что не горит, падает на своё место (blend). Издали — сразу готовое
const HOT = [1.2, 4.4], burns = K => ({ ...K, build: (m, q) => { const hot = q.near && q.age < HOT[1], c = !q.state ? 0 : hot ? cl(q.age / HOT[0]) : 1, f = !q.state ? 0 : hot ? cl((q.age - HOT[0]) / (HOT[1] - HOT[0])) ** 2 : 1; K.build(m, { ...q, c, f, ash: f >= 1 }); } });
// стекло выпадает вперёд, съезжает перед горящим корпусом и в конце ложится на своё место: его видно всё время
const slid = (a, b, f, z) => { const p = blend(a, b, f); p.p[2] = mix(mix(a.p[2], z, smooth(f / 0.12)), b.p[2], smooth((f - 0.72) / 0.28)); return p; };
const soot = (o, q, k = 0.38) => (q.c ? { ...o, tone: o.tone * mix(1, k, q.c) } : o);
function pyre(m, q, top, draw, f = q.f) {
  if (f >= 1) return; const v = m.p.length, a = m.a.length, H = m.M[10] + top * (1 - f); draw(); if (!q.c) return;
  for (let i = v + 1; i < m.p.length; i += 3) if (m.p[i] > H) m.p[i] = H + 0.3 * Math.sin(m.p[i - 1] * 3 + m.p[i + 1] * 2); for (let i = a; i < m.a.length; i += 4) { m.a[i] *= 1 - 0.93 * q.c; if (q.c > 0.5 && m.a[i + 1] > 0.3 && m.a[i + 1] < 0.5) m.a[i + 1] = C.NIGHT; }
}

// ── l9 ── старый монитор на ящике. Экран погас, а в стекле выгорел тот, кто за ним сидел: строками развёртки, светло там, где была голова. На корпусе — кактус, от излучения. Держит стекло
const SAT = y => Math.max(Math.abs(y - 1.1) < 1.6 ? 1.22 * Math.sqrt(1 - ((y - 1.1) / 1.6) ** 2) : 0, y < -0.2 && y > -1 ? 0.56 : 0, y < -0.7 ? 0.7 + 2.3 * smooth((-0.7 - y) / 1.15) + 0.12 * (-0.7 - y) : 0);
const l9 = {
  r: 9, size: 9, eye: q => [0, q.ash ? 4 : 11.8, 0], hit: 'glass', soft: 1.6, lv: 0.035, before: 0.85, feet: [[0, -0.8, 6.2]], tag: { p: [5, 7.45, 4.85] }, tagAsh: tagOn(7.6, 4.6),
  build(m, q) {
    const k = kick(q, 0.06, 0.85), W = 9.4, H = 7.2;
    const glass = z => { const a = { ...PAPER, id: m.id() }; if (!q.near) { flat(m, [[-2.9, -3.2], [2.9, -3.2], [2.6, -1.9], [0.8, -0.8], [-0.8, -0.8], [-2.6, -1.9]], z, G(0.44)); disc(m, 0.1, 1.1, z, 1.2, 8, G(0.44), 1.6); return; }
      const th = 0.1 + 0.15 * k; for (let i = 0; i < 21; i++) { const y = -3.3 + i * 0.295, w = SAT(y), x = 0.15 + 0.05 * roll(i, 3); if (w > 0.1) rect(m, x - w, y - th / 2, x + w, y + th / 2, z, a); }
      stroke(m, pane(W, H, z), [[-4.1, 1.6], [-4.05, 2.6], [-3.5, 3.05], [-2.5, 3.1]], 0.09, a);                                         // блик на стекле
      const o = q.open; if (o >= 0 && o < 0.13) rect(m, -4.4, -0.16, 4.4, 0.16, z + 0.03, a); if (k > 0.05) for (let i = 0; i < 34; i++) { const y = -3.4 + 6.8 * ((roll(i, 1) + o * 0.9) % 1), x = -4.3 + 8.2 * roll(i, 2), l = 0.25 + 1.3 * roll(i, 5) * k; rect(m, x, y - 0.07, Math.min(4.4, x + l), y + 0.07, z + 0.02, a); } };
    // клавиатура — на земле, как её сняли с колен
    { const x = -2.4, z = 9.4; m.push().move(x, q.ground(x, z) + 0.1, z).rotY(0.3).rotX(0.06); const hot = q.c > 0.6; m.taper(-5.6, -1.9, 5.6, 1.9, -0.6, -5.4, -1.7, 5.4, 1.7, 0.7, { ...T(mix(0.6, 0.05, q.c)) }); const a = { ...(hot ? T(0.12) : INK), id: m.id() }, c = { ...(hot ? T(0.3) : PAPER), id: m.id() }; m.quad([-5.1, 0.74, 1.4], [5.1, 0.74, 1.4], [5.1, 0.74, -1.4], [-5.1, 0.74, -1.4], a);
      for (let r = 0; r < 4; r++) for (let i = 0; i < (q.near ? 13 : 1); i++) { if (hot && roll(r, i) < 0.55) continue; const x0 = -4.95 + i * 0.765, w = q.near ? 0.62 : 9.9, z0 = 1.25 - r * 0.68, w1 = q.near && r === 0 && i > 3 && i < 9 ? (i === 4 ? 0.62 + 4 * 0.765 : 0) : w; if (w1) m.quad([x0, 0.8, z0], [x0 + w1, 0.8, z0], [x0 + w1, 0.8, z0 - 0.5], [x0, 0.8, z0 - 0.5], c); } m.pop();
      if (!hot) m.tube([[-2.6, q.ground(-2.6, 7.6) + 0.4, 7.7], [-4.4, q.ground(-4.4, 7) + 0.2, 7.2], [-6.4, 1.6, 5], [-6.2, 5, 2.4], [-5.2, 8, 1.4]], 0.13, 3, { ...T(0.12), id: m.id() }); }
    const g = q.ground(0, 0); if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 5, 9); m.lathe([[6.4, 0], [5.9, 0.45], [3.6, 0.9], [0, 1.1]], 11, { ...T(0.07), id: m.id() }); m.pop(); }
    if (q.c) { m.push(); at(m, slid(pose(-0.3, 13.9, 3.88, -0.09), pose(0.4, g + 4.3, 1.2, -0.16, -0.52), q.f, 5.6)); bulb(m, W + 0.7 * q.f, H + 0.7 * q.f, 0.9 + 0.2 * q.f, 6, T(0.12)); glass(0.05); m.pop(); }                    // корпус горит, а стекло с тем, кто сидел, садится на землю целым
    pyre(m, q, 22, () => { crate(m, 11, 7.6, 9, q.near); m.push().move(0, 7.6, 0.4).rotY(-0.09); const P = T(0.62);
    m.lathe([[2.6, 0], [2.2, 0.6]], 8, { ...T(0.3), id: m.id() }); m.push().move(0, 6.1, 0); m.box(-5.9, -5.5, 1.6, 5.9, 4.7, 3.4, { ...P }); hull(m, [-5.6, -5, 5.6, 4.5], 1.6, [-3.6, -4, 3.6, 2.8], -5.4, { ...P, id: undefined }); m.push().move(0, 0.2, 0); mask(m, W, H, 0.9, 0.34, 3.62, 0.3, T(0.16)); flat(m, round(W, H, 0.9), 3.42, { ...INK, id: m.id() }); if (!q.c) glass(3.46); m.pop();
    if (q.near) { for (const x of [3.4, 4.6]) disc(m, x, -4.5, 3.46, 0.34, 7, { ...T(0.2), id: m.id() }); stroke(m, pane(1, 1, 3.4), [[-5.1, -4.5], [-3.1, -4.5]], 0.16); const id = m.id(); for (let i = 0; i < 5; i++) m.quad([-4.4 + i * 1.7, 4.58, 1], [-3.4 + i * 1.7, 4.58, 1], [-3.6 + i * 1.6, 4, -1.6], [-4.4 + i * 1.6, 4, -1.6], { ...T(0.12), id }); }
    // кактус: ставили у экрана, от излучения
    m.push().move(-3.7, 4.7, 2.5); m.taper(-0.7, -0.7, 0.7, 0.7, 0, -0.95, -0.95, 0.95, 0.95, 1.3, { ...T(0.5), id: m.id() }); m.lathe([[0.6, 1.2], [0.95, 2.1], [0.85, 3], [0, 3.6]], 8, { ...MOSS }); if (q.near) { const id = m.id(); for (let i = 0; i < 9; i++) { const A = i / 9 * TAU + 0.2, y = 1.8 + (i % 3) * 0.6; m.tube([[Math.sin(A) * 0.85, y, Math.cos(A) * 0.85], [Math.sin(A) * 1.35, y + 0.2, Math.cos(A) * 1.35]], 0.05, 3, { ...PAPER, id }); } } m.pop();
    m.pop(); m.pop(); });
  },
};

// ── l13 ── проигрыватель на табурете: песня кончилась, а шорох нет — игла ходит в последней канавке. Конверт пластинки прислонён к ножке
const HUB = [-1, 0];
const l13 = {
  r: 8, eye: [0, 8, 0], hit: 'bakelite', soft: 0.8, before: 0.6, tag: { p: [3.4, 6.9, 4.62] }, feet: [[0, 0, 5]], tagAsh: tagOn(5.6, 4),
  loop: { every: 1.8, body: 'shell', soft: 2.6, lv: 0.014, R: 80, rate: 0.55 },
  paper: { look: { w: 7.4, h: 7.4, curl: 0.05 }, words: { size: 0.5, lead: 0.74, top: -1.1, left: -3, right: 3, max: 4 }, held: pose(-6.6, 3.6, 4.4, 0.35, -0.28), ash: laid(-7.4, 5, 0.5, 7.4, 7.4),
    draw(m, on) { const a = { ...INK, id: m.id() }; for (const r of [2.1, 1.35, 0.5]) { const P = []; for (let k = 0; k <= 12; k++) P.push([Math.sin(k / 12 * TAU) * r, 1.2 + Math.cos(k / 12 * TAU) * r]); for (let k = 0; k < 12; k++) m.quad(on(P[k][0] * 0.94, 1.2 + (P[k][1] - 1.2) * 0.94), on(P[k + 1][0] * 0.94, 1.2 + (P[k + 1][1] - 1.2) * 0.94), on(...P[k + 1]), on(...P[k]), a); } } },
  build(m, q) {
    const g = q.ground(0, 0), y = q.f * (g - 7), turn = q.t * TAU * 0.55, up = 0.5 * kick(q, 0, 0.55); if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 4, 5); m.pop(); } pyre(m, q, 7, () => stool(m, 9, 7));
    m.push().move(0, y + 7, 0); m.box(-5, 0, -4, 5, 1.9, 4, { ...soot(WOOD, q), id: m.id() });
    m.push().move(HUB[0], 1.9, HUB[1]).rotY(turn); m.lathe([[3.5, 0], [3.5, 0.3], [0, 0.32]], 18, { ...T(0.05), id: m.id() }); m.push().move(0, 0.33, 0); m.lathe([[1.1, 0], [0, 0.02]], 10, { ...PAPER, id: m.id() }); m.box(-0.5, 0.03, -0.09, 0.9, 0.05, 0.09, { ...INK, id: m.id() }); m.pop();
    for (const r of [1.7, 2.4, 3]) m.box(r - 0.05, 0.32, -0.02, r + 0.05, 0.345, 0.9, { ...T(0.3), id: m.id() }); m.pop();
    // тонарм: на каждом обороте чуть отходит и возвращается
    m.push().move(3.8, 2.2, -2.6).rotY(-0.42 + 0.02 * Math.sin(turn)).rotX(-up * 0.6); m.lathe([[0.6, -0.3], [0.6, 0.5], [0, 0.6]], 8, { ...soot(TIN, q), id: m.id() }); m.tube([[0, 0.45, 0], [-0.3, 0.5, 2.4], [-1.4, 0.35, 4]], 0.13, 5, { ...soot(TIN, q), id: m.id() }); m.box(-1.75, 0.02, 3.8, -1.05, 0.42, 4.6, { ...soot(IRON, q), id: m.id() }); m.pop(); m.pop();
  },
};

// ── l15 ── осколок зеркала, воткнут в землю. В нём — тёмный очерк идущего, и он опаздывает на две секунды. Держит земля
const SHARD = [[-2.5, -1.2], [2.2, -1.2], [3.7, 3.8], [1.6, 10.4], [-1.5, 8.2], [-3.3, 3.3]];
const l15 = {
  r: 6, eye: [0, 4.8, 0], hit: 'glass', soft: 1, lv: 0.035, before: 0.8, feet: [[0, 0, 2.6]], tag: tagOn(5.2, 2.6), tagAsh: tagOn(5.2, 2.6),
  build(m, q) {
    // земля треснула и держит: комья у излома, трещины от него
    const S = { tone: mix(0.3, 0.1, q.c), code: C.GROUND, emis: 0 }; for (let i = 0; i < (q.near ? 9 : 5); i++) { const A = i * 2.4 + 0.5, d = 2.7 + 1.5 * roll(i, 1), x = Math.sin(A) * d * 1.2, z = Math.cos(A) * d * 0.75, r = 0.9 + 0.7 * roll(i, 2); m.push().move(x, q.ground(x, z), z).rotX(0.5 * (roll(i, 4) - 0.5)).rotZ(0.6 * (roll(i, 5) - 0.5)); m.lathe([[r, -0.5], [r * 0.95, 0.35 * r], [r * 0.45, 0.9 * r], [0, 0.95 * r]], 5, { ...S, id: m.id(), ph: i }); m.pop(); }
    { const a = { ...INK, id: m.id() }; for (let i = 0; i < 7; i++) { const A = i / 7 * TAU + 0.35, L = 4.4 + 3.6 * roll(i, 8), p = (d, s) => { const B = A + 0.16 * Math.sin(d * 1.7 + i), x = Math.sin(B) * d, z = Math.cos(B) * d; return [x + Math.cos(B) * s, q.ground(x, z) + 0.09, z - Math.sin(B) * s]; }; for (let j = 0; j < 3; j++) { const d0 = 2 + (L - 2) * j / 3, d1 = 2 + (L - 2) * (j + 1) / 3, w0 = 0.17 * (1 - j / 3), w1 = 0.17 * (1 - (j + 1) / 3); m.quad(p(d0, -w0), p(d0, w0), p(d1, w1), p(d1, -w1), a); } } }
    for (const [x, z, a, s] of [[-5.4, 1.4, 0.4, 1], [4.2, -2.6, 2, 0.8]]) { m.push().move(x, q.ground(x, z) + 0.16, z).rotY(a).rotX(FLAT + 0.12); flat(m, [[-1.1 * s, -0.7 * s], [1.3 * s, -0.4 * s], [0.2 * s, 1.2 * s]], 0, { ...PAPER, id: m.id() }); m.pop(); }
    m.push().rotZ(0.1).rotX(-0.16); flat(m, SHARD, 0, { ...G(q.night ? 0.42 : 0.5), id: m.id() }); flat(m, [...SHARD].reverse(), -0.4, { ...T(0.1), id: m.id() });
    for (const [c0, c1] of [[-1.3, -0.5], [0.1, 0.35], [4.4, 5.1]]) flat(m, stripe(SHARD, -0.72, 0.69, c0 + 1.6, c1 + 1.6), 0.03, { ...PAPER, id: m.id() });
    if (q.near) { const near = kick(q, 0, 0.75), p = ago(q, 2 * (1 - smooth(near * 1.6))), d = Math.hypot(p.x, p.z), h = cl(6.8 * 22 / Math.max(8, d), 1.6, 11) * (1 + 0.9 * near), x = cl(p.x * 0.2, -3.4, 3.2); man(m, SHARD, x, 1.35 - 0.6 * near, h, 0.07, { ...INK, id: m.id() }, 22); }
    // кромка: скол светлый, после огня — в копоти, неровно
    for (let i = 0; i < 6; i++) { const a = SHARD[i], b = SHARD[(i + 1) % 6]; m.quad([a[0], a[1], -0.4], [b[0], b[1], -0.4], [b[0], b[1], 0], [a[0], a[1], 0], { ...T(0.8), id: m.id() }); if (!i) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], id = m.id(), N = q.c ? 5 : 1, P = u => [mix(a[0], b[0], u), mix(a[1], b[1], u)], e = j => (q.c ? 0.12 + q.c * 1.15 * roll(i * 5 + j, 2) ** 1.5 : 0.17); for (let j = 0; j < N; j++) { const p0 = P(j / N), p1 = P((j + 1) / N), e0 = j === 0 && q.c ? 0.12 : e(j), e1 = j === N - 1 && q.c ? 0.12 : e(j + 1); m.quad([...p0, 0.1], [...p1, 0.1], [p1[0] + n[0] * e1, p1[1] + n[1] * e1, 0.1], [p0[0] + n[0] * e0, p0[1] + n[1] * e0, 0.1], { ...(q.c ? INK : PAPER), id }); } }
    m.pop();
  },
};

// ── l20 ── телевизор на ножках в лесу. Экран чёрный; подойдёшь — свет выбирает из темноты лицо, старше твоего, и пока смотришь, оно стареет: волосы седеют и отступают, щёки западают. Подойдёшь рассмотреть — экран снова чёрный. Держит экран
// голова — высотой над стеклом: x, y — от переносицы, old — доля старости; дальше — свет слева сверху и строки гравюры, толще там, где светлее
const HEAD = [[-3.5, 0.02], [-3.3, 0.62], [-2.9, 1.02], [-2.3, 1.38], [-1.5, 1.74], [-0.6, 2.02], [0.3, 2.12], [1.3, 2.14], [2.2, 1.98], [2.9, 1.52], [3.35, 0.9], [3.6, 0.02]];
const bell = (d, s) => Math.exp(-((d / s) ** 2)), offLine = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, u = cl(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - x0 - dx * u, y - y0 - dy * u); };
function headAt(x, y, old) {
  let k = 1; while (k < HEAD.length - 1 && HEAD[k][0] < y) k++; const a = Math.abs(x), w = mix(HEAD[k - 1][1], HEAD[k][1], cl((y - HEAD[k - 1][0]) / (HEAD[k][0] - HEAD[k - 1][0]))); if (a >= w || w < 0.03) return -9;
  let z = 1.7 * Math.sqrt(1 - (a / w) ** 2.6) * Math.sqrt(Math.max(0, 1 - ((y - 0.1) / 3.9) ** 2)); z += 0.5 * bell(y - 1.02, 0.24) * bell(a - 0.8, 0.7) - 0.95 * bell(y - 0.4, 0.34) * bell(a - 0.9, 0.46) + 0.34 * bell(y - 0.4, 0.17) * bell(a - 0.9, 0.3);   // надбровье, глазница, яблоко
  const t = cl((0.95 - y) / 1.8); if (y < 1.05 && y > -1.05) z += (0.28 + 0.95 * t) * bell(x, 0.17 + 0.2 * t * t) * cl((y + 1.05) / 0.14); z += 0.36 * bell(y + 0.76, 0.18) * bell(a - 0.38, 0.15);                                          // нос, крылья
  z += 0.42 * bell(y + 0.42, 0.36) * bell(a - 1.3, 0.4) - (0.75 * old - 0.1) * bell(y + 1.4, 0.5) * bell(a - 1.28, 0.32) - 0.4 * old * bell(y - 1.55, 0.55) * bell(a - 1.7, 0.28);                                                       // скулы, щёки, виски
  z += -0.55 * bell(y + 1.74 + 0.16 * a, 0.09) * smooth((1 - a) / 0.2) + 0.2 * bell(y + 1.5, 0.13) * bell(a, 0.75) + 0.26 * bell(y + 2.02, 0.13) * bell(a, 0.55) - 0.3 * bell(y + 2.33, 0.14) * bell(a, 0.75) + 0.45 * bell(y + 2.82, 0.32) * bell(a, 0.6);   // рот, губы, подбородок
  z -= (0.1 + 0.5 * old) * bell(offLine(a, y, 0.55, -0.7, 1.12, -1.95), 0.12) + 0.35 * old * bell(offLine(a, y, 0.5, -0.08, 1.4, -0.02), 0.08) + 0.35 * old * bell(offLine(a, y, 0.15, 0.9, 0.2, 1.35), 0.06);                             // складки
  for (const y0 of [1.6, 2.02]) z -= 0.2 * old * bell(y - y0 - 0.12 * Math.cos(x * 1.5), 0.07) * smooth((1.4 - a) / 0.3); return z;
}
const LINE = 0.215, STEP = 0.18, ROWS = 32, COLS = 24, lineY = r => -3.4 + r * LINE, stepX = c => -2.16 + c * STEP; let LOOK = null;
const looks = () => LOOK ||= [0, 1].map(old => Array.from({ length: ROWS + 1 }, (_, r) => Array.from({ length: COLS + 1 }, (_, c) => { const x = stepX(c), y = lineY(r), z = headAt(x, y, old); if (z < -5) return [0, 0];
  const f = (u, v) => Math.max(z - 0.6, headAt(u, v, old)), zx = (f(x + 0.06, y) - f(x - 0.06, y)) / 0.12, zy = (f(x, y + 0.06) - f(x, y - 0.06)) / 0.12, hair = mix(1.75, 2.6, old) + 0.35 * Math.cos(x * 1.1) - 0.9 * Math.max(0, Math.abs(x) - 1.35);
  return [cl((0.5 * zx - 0.5 * zy + 0.7) / Math.hypot(zx, zy, 1) / 0.995) * (y > hair ? mix(0.62, 0.86, old) + mix(0.12, 0.3, old) * Math.sin(x * 9 + y * 3) : 1), z]; })));
const l20 = {
  r: 10, size: 10, eye: q => [0, q.ash ? 5 : 13, 0], hit: 'glass', soft: 2, lv: 0.03, before: 0.75, feet: [[-3.4, -0.6, 4], [3.4, -0.6, 4]], tag: { p: [5.8, 14.25, 3.7] }, tagAsh: tagOn(8, 4),
  build(m, q) {
    const W = 9.8, H = 8.6, M = q.mem; if (q.near && q.d < 32) M.since ??= q.t;
    const face = z => { const on = pane(W, H, z), a = { ...PAPER, id: m.id() }; const show = q.near ? smooth((44 - q.d) / 22) * smooth((q.d - 16) / 6) : 0, near = show * (1 - 0.8 * kick(q, 0.12, 0.62)), shiver = (1 - show) * kick(q, 0, 0.6) * 0.16 * Math.sin(q.open * 40); stroke(m, on, [[-4.35, 2], [-4.25, 3.2], [-3.6, 3.75], [-2.4, 3.8]].map(([x, y]) => [x + shiver, y - shiver]), 0.09 + 0.12 * q.f, a); if (near < 0.05) return;                         // рассмотреть нельзя: ближе шестнадцати темно, и на E вздрагивает только блик. Моргнул — весь: ушёл в темноту и вернулся чуть старше
      const [A, B] = looks(), old = Math.min(1, 0.2 + (M.since === undefined ? 0 : 0.8 * cl((q.t - M.since) / 34)) + 0.12 * (taken(q) + (q.open < 0 ? 0 : 1))), lo = mix(0.98, 0.5, near), X = 0.45, shut = q.open >= 0 && q.open < 0.62;
      for (let r = 0; r <= ROWS; r++) { let b0 = 0, d0 = 0; for (let c = 0; c <= COLS; c++) { const p = A[r][c], s = B[r][c], b1 = p[1] ? 0.2 * cl((mix(p[0], s[0], old) - lo) / 0.48) ** 1.1 : 0, d1 = p[1] ? 0.12 * mix(p[1], s[1], old) : 0, y = lineY(r), x = X + stepX(c); if (c && Math.max(b0, b1) > 0.03) m.quad([x - STEP, y + d0 - b0 / 2, z], [x, y + d1 - b1 / 2, z], [x, y + d1 + b1 / 2, z], [x - STEP, y + d0 + b0 / 2, z], a); b0 = b1; d0 = d1; } }
      if (near > 0.6) for (const s of [-1, 1]) { const x = X + s * 0.84, y = 0.78; if (!shut) rect(m, x - 0.1, y - 0.09, x + 0.1, y + 0.09, z + 0.02, a); else for (const [dy, l, h] of [[0.1, 0.34, 0.1], [-0.08, 0.44, 0.13]]) flat(m, [[x - l, y + dy - 0.06], [x, y + dy - h], [x + l, y + dy - 0.06], [x + l * 0.8, y + dy + 0.02], [x, y + dy + 0.03], [x - l * 0.8, y + dy + 0.02]], z + 0.02, a); } };
    const g = q.ground(0, 0); if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 6, 3); for (const [x, z] of [[-6.6, 2], [6.9, 1.4], [5.6, -4]]) m.tube([[x, 0.2, z], [x * 1.25, 0.25, z + 2.6]], 0.2, 4, { ...T(0.12), id: m.id() }); m.tube([[-7.6, q.ground(-7.6, 5) - g + 0.2, 5], [-5, q.ground(-5, 6) - g + 0.3, 6.2], [-2.2, q.ground(-2.2, 6) - g + 0.25, 5.8]], 0.12, 3, { ...T(0.3), id: m.id() }); m.pop(); }
    if (q.c) { m.push(); at(m, slid(pose(-1.7, 13.2, 3.38), pose(-0.3, g + 4.9, 0, 0.12, -0.24, 0.05), q.f, 4.4)); bulb(m, W + 0.8 * q.f, H + 0.8 * q.f, 2, 6.4, T(0.1)); face(0.05); m.pop(); }
    pyre(m, q, 26, () => { for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.tube([[x * 5.4, 7.8, z * 2.4 - 0.4], [x * 7.2, -0.5, z * 3.4 - 0.4]], u => 0.42 - 0.18 * u, 5, { ...T(0.24), id: m.id() });
    m.push().move(0, 13.2, 0); m.box(-7.8, -5.5, -3.6, 7.8, 5.5, 3.2, { ...WOOD }); if (q.near) { hull(m, [-5, -4, 5, 4], -3.6, [-3, -2.4, 3, 2.4], -5.6, { ...T(0.12), id: m.id() }); const a = { ...T(0.7), id: m.id() }; for (let i = 0; i < 7; i++) m.quad([2.4 - i * 0.8, 0.4, -5.65], [2.1 - i * 0.8, 0.4, -5.65], [2.1 - i * 0.8, 1.9, -5.65], [2.4 - i * 0.8, 1.9, -5.65], a); }
    m.push().move(-1.7, 0, 0); mask(m, W, H, 2, 0.42, 3.6, 0.35, T(0.72)); flat(m, round(W, H, 2), 3.3, { ...INK, id: m.id() }); if (!q.c) face(3.34); m.pop();
    // комнатная антенна, на усе — фольга
    { const a = { ...TIN, id: m.id() }; m.push().move(-3, 5.5, -0.8); m.lathe([[1.2, 0], [0.9, 0.7], [0, 0.8]], 8, { ...T(0.2), id: m.id() }); m.tube([[-0.2, 0.6, 0], [-2, 3.4, -0.2], [-3.9, 6.6, -0.5]], 0.11, 3, a); m.tube([[0.2, 0.6, 0], [2.8, 3, -0.3], [4.4, 5.6, -0.4], [5.5, 5.9, -0.4]], 0.11, 3, a); m.push().move(-3.9, 6.5, -0.5); m.lathe([[0.2, -0.5], [0.55, 0], [0.4, 0.5], [0, 0.6]], 5, { ...PAPER, id: m.id() }); m.pop(); m.pop(); }
    for (const y of [3.6, 1.7]) { m.push().move(5.8, y, 3.2).rotX(Math.PI / 2); m.lathe([[0.75, 0], [0.62, 0.6], [0, 0.62]], 8, { ...T(0.7), id: m.id() }); m.pop(); } if (q.near) { const a = { ...T(0.05), id: m.id() }; for (let i = 0; i < 7; i++) rect(m, 4.6, -4.4 + i * 0.68, 7, -4.1 + i * 0.68, 3.25, a); }
    m.pop(); });
  },
};

// ── l25 ── пропуск на шнурке, висит на столбике ограды. Фотография заросла мхом — ровно по лицу. Держит шнурок
const PIC = [[0, 1.05, 0.54], [0.44, 1.45, 0.46], [-0.44, 1.45, 0.46], [0.42, 0.85, 0.42], [-0.44, 0.86, 0.42], [0, 1.85, 0.48], [0, 0.32, 0.38], [-0.5, -0.22, 0.46], [0.5, -0.22, 0.46], [0, -0.3, 0.46], [-1.02, -0.5, 0.46], [1.02, -0.5, 0.46], [-0.45, -0.72, 0.42], [0.45, -0.72, 0.42], [-1.32, -0.82, 0.36], [1.32, -0.82, 0.36]];
const spun = q => (q.open < 0 ? 0 : Math.PI * (smooth(q.open / 0.34) - smooth((q.open - 0.52) / 0.36))), clear = q => 1.9 * Math.sin(spun(q));      // оборотной стороной — и обратно; ребром к столбу не задевает его: отходит
const l25 = {
  r: 8, eye: q => [0, q.ash ? 1 : 8.6, 1], hit: 'string', soft: 2, lv: 0.022, before: 0.9, feet: q => (q.ash ? [[0, 0, 0.8]] : [[0, 0, 1.2], [6, -0.4, 1.2]]), tag: { p: [6.6, 9.3, 0.4], yaw: 0.1, string: 0.9 }, tagAsh: tagOn(3.4, 3.4),
  paper: { look: { w: 5, h: 7.2, curl: 0 }, words: { ink: 'print', size: 0.44, lead: 0.62, top: -2.55, left: -2, right: 2, bottom: -3.4, max: 2 }, ash: laid(-1.6, 5.6, -0.3, 5, 7.2),
    held: q => pose(-0.4, 8.5, 1.5 + clear(q), spun(q) + sway(q, 0.22, 0.7), sway(q, 0.05, 1.1), sway(q, 0.05, 0.9, 1)),
    draw(m, on, q) { const a = { ...INK, id: m.id() }; patch(m, on, -0.8, 2.95, 0.8, 3.22, a); stroke(m, on, [[-1.95, -1.25], [1.95, -1.25], [1.95, 2.6], [-1.95, 2.6], [-1.95, -1.25]], 0.1, a);
      if (!q.near) { flat(m, [[-1.5, -1.1], [1.5, -1.1], [1, -0.1], [0.8, 1.7], [0, 2.25], [-0.8, 1.7], [-1, -0.1]], 0.07, { ...T(0.16), id: m.id() }); return; }
      const id = m.id(); for (const [x, y, r] of PIC) { m.push().move(x, y, 0.03).rotX(Math.PI / 2); m.lathe([[r * 1.15, 0], [r * 0.95, 0.3], [0, 0.5]], 6, { ...T(0.2), id, ph: x * 9 }); m.pop(); }
      const x = word(m, on, '4.7', -1.9, -2.08, 0.56, 0.085, a), S = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.14 : 0.34, A = k / 10 * TAU; S.push([x + 0.3 + Math.sin(A) * r, -1.8 + Math.cos(A) * r]); } for (let k = 0; k < 10; k += 2) m.poly([on(...S[(k + 9) % 10]), on(...S[k + 1]), on(...S[k])], a); m.poly([1, 3, 5, 7, 9].map(k => on(...S[k])).reverse(), a); } },
  build(m, q) {
    if (q.f > 0.8) { m.push().move(0, q.ground(0, 0), 0); cinders(m, 1.6, 4); m.taper(-0.75, -0.65, 0.75, 0.65, -0.5, -0.3, -0.4, 0.5, 0.2, 2.4, { ...T(0.05), id: m.id() }); m.pop(); m.push().move(8, q.ground(8, 0), 0); cinders(m, 2.4, 8); m.pop(); }
    pyre(m, q, 17, () => { m.push().rotZ(0.04); m.box(-0.8, -1.5, -0.7, 0.8, 16.4, 0.7, { ...WOOD }); m.taper(-0.8, -0.7, 0.8, 0.7, 16.4, -0.2, -0.3, 0.2, 0.3, 17, { ...WOOD }); m.pop();
    m.push().move(0.4, 11.4, -0.2).rotZ(-0.34); m.box(0, -0.7, -0.3, 11.6, 0.7, 0.3, { ...OLD }); m.pop();
    // обе стороны шнурка сходятся у вертлюга и висят смирно: крутится то, что ниже него
    const s = sway(q, 0.12, 0.7), z = 1.5 + clear(q), a = { ...T(0.12), id: m.id() }; for (const x of [-1, 1]) m.tube([[-0.62 + x * 0.5, 15.9, -0.95], [-0.62 + x * 0.98, 15.8, 0], [-0.6 + x * 0.84, 15.2, 0.95], [-0.5 + x * 0.46, 14.1, mix(1, z, 0.45) + s * 0.6], [-0.4 + x * 0.1, 13, z - 0.05 + s]], 0.17, 4, a);
    m.push().move(-0.4, 12.75, z + s * 0.8); m.lathe([[0.2, -0.3], [0.4, -0.12], [0.4, 0.14], [0.2, 0.32]], 7, { ...TIN, cap: 'ud', id: m.id() }); m.pop(); m.push().move(-0.4, 0, z).rotY(spun(q)); m.box(-0.24, 12.1, -0.1, 0.24, 12.6, 0.1, { ...T(0.12), id: m.id() }); m.box(-0.34, 11.5, -0.16, 0.34, 12.2, 0.16, { ...TIN, id: m.id() }); m.pop(); });
  },
};

// ── l27 ── дверца платяного шкафа стоит в поле, прислонена к столбику. В зеркале — странник, на две секунды позже. Прочёл и пошёл — он ещё стоит; вернулся — пусто. Держит столбик
const PIER = [[-4.8, 2.4], [4.8, 2.4], [4.8, 26.8], [-4.8, 26.8]];
const l27 = {
  r: 14, size: 13, from: 30, eye: q => [0, q.ash ? 1 : 14, 0], reach: 72, view: 150, hit: 'glass', soft: 2.2, lv: 0.03, before: 0.95, feet: q => (q.ash ? [] : [[-5.2, -1.8, 2.4], [0, -1.8, 2.4], [5.2, -1.8, 2.4], [2.6, -5.2, 1.4]]), tag: { p: [5.5, 14.2, -0.62], yaw: 0.2 }, tagAsh: tagOn(8.6, 3),
  build(m, q) {
    const M = q.mem, W = soot(T(0.5), q, 0.14); if (q.near && M.gone === undefined) M.gone = !!q.got;
    const door = (E, who, lies) => { const id = m.id(); for (const [x0, y0, x1, y1] of [[-6.8, 0, -4.8, 29.6], [4.8, 0, 6.8, 29.6], [-4.8, 0, 4.8, 2.4], [-4.8, 26.8, 4.8, 29.6]]) m.box(x0, y0, -0.7, x1, y1, 0.6, { ...W, id }); m.box(-7.3, 29.6, -0.9, 7.3, 30.5, 0.9, { ...W, id: m.id() }); m.box(-4.8, 2.4, -0.7, 4.8, 26.8, -0.5, { ...T(0.1), id: m.id(), skip: 'f' });
      const z = 0.15, gid = m.id(); if (lies) flat(m, PIER, z, { ...G(E), id: gid }); else { flat(m, cut(PIER, 0, 1, 20.6), z, { ...G(E * 0.8), id: gid }); flat(m, cut(PIER, 0, -1, -20.6), z, { ...G(E * 1.12), id: gid }); stroke(m, pane(1, 1, z), [[-4.8, 20.6], [4.8, 20.6]], 0.08, INK, 0.03); } for (const [a, b, c, d] of [[-4.8, 2.4, 4.8, 2.4], [4.8, 2.4, 4.8, 26.8], [4.8, 26.8, -4.8, 26.8], [-4.8, 26.8, -4.8, 2.4]]) stroke(m, pane(1, 1, z), [[a, b], [c, d]], 0.22, INK, 0.05);
      for (const [c0, c1] of [[6.3, 7.5], [8.3, 8.7], [17, 17.9]]) flat(m, stripe(PIER, -0.7, 0.71, c0, c1), z + 0.03, { ...PAPER, id: m.id() }); if (who) who(z + 0.07); m.push().move(-4.1, 8.3, z + 0.35).rotZ(0.13); rect(m, -1.3, -1.8, 1.3, 1.8, 0, { ...PAPER, id: m.id() }); const c = { ...INK, id: m.id() }; for (const [y, l] of [[0.9, 1.7], [0.3, 1.5], [-0.3, 1.8], [-0.9, 0.8]]) stroke(m, pane(1, 1, 0), [[-0.9, y], [-0.9 + l, y]], 0.12, c); m.pop();
      m.push().move(5.8, 14.6, 0.6).rotX(Math.PI / 2); m.lathe([[0.5, 0], [0.62, 0.7], [0, 0.9]], 7, { ...soot(TIN, q), id: m.id() }); m.pop(); };
    // столбик сгорел — дверца падает на спину; кто в ней стоял, того уже нет
    const g = Math.max(q.ground(0, 0), q.ground(0, -14), q.ground(0, -26), q.ground(-6, -14), q.ground(6, -14)); if (q.f > 0.5) { m.push().move(2.6, q.ground(2.6, -5), -5); cinders(m, 1.6, 2); m.pop(); }
    pyre(m, q, 34, () => { m.push().move(2.6, 0, -5.2).rotZ(-0.03); peg(m, 34, 0.8, OLD); m.pop(); }, cl(q.f * 6));
    m.push(); at(m, blend(pose(0, 0, 0, 0, -0.135, 0.022), pose(0, g + 0.9, 2, 0, FLAT + 0.05), q.f)); door(q.night ? 0.42 : mix(0.64, 0.48, q.f), !q.near || M.gone || q.c ? null : z => { if (q.open > 0.4 && q.open < 0.68) return; if (q.got) M.stay ??= ago(q, 2); const p = M.stay || ago(q, 2), ez = Math.max(4, q.ez), s = ez / (ez + Math.max(4, p.z)); man(m, PIER, (q.ex + (p.x - q.ex) * s) * 0.6, q.ey * (1 - s) + 0.4, 25.5 * s, z, { ...INK, id: m.id() }, 30); }, q.f > 0.5); m.pop();
  },
};

// ── l34 ── проектор для слайдов на треноге светит в пустоту: экрана нет. В барабане один слайд, край обгорел. Держит рамка
const l34 = {
  r: 9, size: 9, eye: q => [0, q.ash ? 5 : 16.2, 0], reach: 62, view: 150, hit: 'latch', soft: 0.9, before: 0.95, feet: [[0, 0, 3.4]], tag: { p: [0.85, 14.2, 6.7], yaw: 0.45 }, tagAsh: tagOn(6.6, 4.4),
  build(m, q) {
    const o = q.open, dip = o < 0 ? 0 : smooth(o / 0.22) - smooth((o - 0.55) / 0.25), step = done(q, 0.24, 0.5), yaw = 0.78, g = q.ground(0, 0); if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 5, 6); m.pop(); } pyre(m, q, 13.4, () => { legs(m, 13.4, 5.4, WOOD, 3, 0.42, 0.9); m.lathe([[1.4, 12.6], [1.4, 13.4]], 6, { ...IRON, cap: 'u', id: m.id() }); }); m.push(); at(m, blend(pose(0, 13.4, 0, yaw), pose(0, g + 0.3, 0, yaw, 0, -0.07), q.f));
    const B = soot(T(0.34), q); m.box(-4.4, 0, -4.8, 4.4, 3, 4.8, { ...B }); m.box(-4.4, 0, 4.8, 4.4, 1.1, 5.1, { ...soot(T(0.7), q), id: m.id() }); m.push().move(0, 1.7, -4.8).rotX(-Math.PI / 2); m.lathe([[1.7, 0], [1.7, 1.2], [1.35, 1.3], [1.35, 3]], 10, { ...soot(T(0.6), q), id: m.id() }); m.lathe([[1.2, 2.9], [0, 2.95]], 10, { ...(q.c > 0.4 ? INK : PAPER), id: m.id() }); m.pop();
    if (q.near) { const a = { ...soot(T(0.8), q), id: m.id() }; for (let i = 0; i < 5; i++) m.quad([4.45, 0.6, 3.6 - i * 1.1], [4.45, 0.6, 3 - i * 1.1], [4.45, 2.4, 3 - i * 1.1], [4.45, 2.4, 3.6 - i * 1.1], a); }
    // барабан: гнёзда пустые, кроме одного
    m.push().move(0, 3, -0.2).rotY(-step * TAU / 20); const n = q.near ? 20 : 10; m.lathe([[4.1, 0], [4.3, 0.3], [4.3, 1.9], [4, 2.1]], n, { ...soot(T(0.16), q), id: m.id() }); m.lathe([[4, 2.1], [2.7, 1.8]], n, { ...soot(T(0.16), q), id: m.id() }); m.lathe([[2.7, 1.8], [1.2, 1.9], [1.1, 2.6], [0, 2.7]], 10, { ...soot(T(0.4), q), id: m.id() }); if (q.near) { const id = m.id(); for (let k = 0; k < 20; k++) { const A = (k + 0.5) / 20 * TAU, c = Math.cos(A), s = Math.sin(A), w = 0.09; m.quad([s * 2.9 - c * w, 1.95, c * 2.9 + s * w], [s * 2.9 + c * w, 1.95, c * 2.9 - s * w], [s * 3.95 + c * w, 2.18, c * 3.95 - s * w], [s * 3.95 - c * w, 2.18, c * 3.95 + s * w], { ...soot(T(0.9), q, 0.7), id }); } } m.pop();
    // слайд: картон, плёнка; последняя стрелка упирается в горелый край
    m.push().move(0, 7 - 3.4 * dip, -3.6).rotY(-0.36); const on = sheet(m, { w: 5, h: 5, curl: 0, torn: 'r', seed: q.seed }); sheet(m, { w: 5, h: 5, curl: 0, torn: 'r', seed: q.seed, z: () => -0.16, face: T(0.5) }); rect(m, -1.9, -1.35, 1.75, 1.45, 0.05, { ...INK, id: m.id() });
    const a = { ...PAPER, id: m.id() }; ['Homo Sapiens →', 'Homo Deus →', 'Homo Datus →'].forEach((s, i) => { const y = 0.75 - i * 0.78; if (q.near) { const x = word(m, on, s.slice(0, -2), -1.76, y, 0.42, 0.055, a, 0.09, 0.7); stroke(m, on, [[x + 0.02, y + 0.2], [i === 2 ? 1.75 : x + 0.46, y + 0.2]], 0.06, a, 0.09); if (i < 2) stroke(m, on, [[x + 0.28, y + 0.34], [x + 0.46, y + 0.2], [x + 0.28, y + 0.06]], 0.055, a, 0.09); } else rect(m, -1.7, y, 0.4 + 0.4 * (i === 0), y + 0.26, 0.09, a); });
    { const id = m.id(), Y = [-2.6, -1.7, -0.9, 0, 0.8, 1.7, 2.6], X = [1.9, 1.35, 1.75, 1.3, 1.6, 1.55, 2]; for (let i = 0; i < 6; i++) m.quad([X[i], Y[i], 0.11], [2.62, Y[i], 0.11], [2.62, Y[i + 1], 0.11], [X[i + 1], Y[i + 1], 0.11], { ...INK, id }); } stroke(m, on, [[-1.5, -1.95], [0.6, -1.95]], 0.13, INK); m.pop();
    // луч: светит, а лечь ему не на что. Веер лезвий с просветами — сквозь него видно поле; в нём ходит пыль
    if (q.c < 0.4 && dip < 0.55) { const F = q.near ? 15 : 7, id = m.id(); for (let i = 0; i < F; i++) { const A = -0.2 + 0.47 * i / (F - 1), L = 38 + 20 * roll(i, 6), sx = (roll(i, 7) - 0.5) * 0.26, h = q.near ? 0.075 : 0.16, p = (r, e) => [sx * r, 1.7 + Math.sin(A) * r + e * Math.cos(A), -7.8 - Math.cos(A) * r + e * Math.sin(A)]; for (const [a, b, k] of [[0.01, 0.46, 1], [0.49, 0.64, 1], [0.69, 0.79, 0], [0.87, 0.92, 0]]) { const w = h * (k ? 1 : 0.8); m.quad(p(L * a, -w), p(L * b, -w), p(L * b, w), p(L * a, w), { ...(k ? LIT : G(0.7)), id }); } const c = 0.47 / (F - 1) / 2, R1 = 5 + 4 * roll(i, 9), o = r => 0.55 + c * r; m.quad(p(0, -o(0)), p(R1, -o(R1) * 0.8), p(R1, o(R1) * 0.8), p(0, o(0)), { ...LIT, id }); }
      if (q.near) { const ray = { ...LIT, id: m.id() }, c = Math.cos(-yaw), s = Math.sin(-yaw); for (let i = 0; i < 30; i++) { const u = (roll(i, 1) + q.t * 0.01 * (0.4 + roll(i, 2))) % 1, r = 3 + 44 * u, x = (roll(i, 3) - 0.5) * 0.34 * r, y = 1.7 + (roll(i, 4) * 0.56 - 0.22) * r + 0.3 * Math.sin(q.t * 0.7 + i), z = -7.8 - r, d = 0.1 + 0.07 * u; m.quad([x - c * d, y - d, z + s * d], [x + c * d, y - d, z - s * d], [x + c * d, y + d, z - s * d], [x - c * d, y + d, z + s * d], ray); } } }
    m.pop();
  },
};

// ── l35 ── телефон на подставке, над ним машинка с резиновым пальцем: листает сама, ровно и без конца. Держит подставка
const TURN = 2.3, CARD = 3.5, THUMB = [[0, 0.74, 0.62], [0.12, 0.92, 0.74], [0.32, 0.9, 0.72], [0.48, 0.78, 0.66], [0.6, 0.86, 0.68], [0.76, 1.02, 0.62], [0.88, 0.94, 0.5], [0.96, 0.62, 0.32], [1, 0.16, 0.1]];
const girthOf = u => { let k = 1; while (k < THUMB.length - 1 && THUMB[k][0] < u) k++; const a = THUMB[k - 1], b = THUMB[k], v = cl((u - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], v), mix(a[2], b[2], v)]; };
const l35 = {
  r: 9, size: 9, eye: q => [0, q.ash ? 4 : 12, 1], hit: 'shell', soft: 1.4, lv: 0.03, before: 0.95, feet: q => (q.ash ? [[3, 0, 2.4]] : [[0, 0, 5]]), tag: { p: [-3.2, 7.2, 5.25] }, tagAsh: tagOn(6.6, 3.6), loop: { every: TURN, body: 'shell', soft: 3, lv: 0.008, R: 60, rate: 0.7 },
  build(m, q) {
    const g = q.ground(0, 0), H = mix(7.6, g, q.f), T0 = clock(q, 0.95) / TURN, u = T0 - Math.floor(T0), o = q.open, tap = kick(q, 0.08, 0.42), hit = o < 0.42 || o > 0.92 ? 0 : (o - 0.42) / 0.5; if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 4, 8); m.pop(); } pyre(m, q, 7.6, () => stool(m, 10, 7.6));
    // кривошип ведёт ползунок вверх и вниз; вверх палец идёт по стеклу, вниз — над ним
    const A = u * TAU, hx = 3, cx = 3.2, cy = 2.5, px = cx + 1.6 * Math.sin(A), py = cy - 1.6 * Math.cos(A), by = py + Math.sqrt(2.6 ** 2 - (px - hx) ** 2), off = Math.max(0, -Math.sin(A)) * 1.1 + 1.1 * tap, scroll = CARD * (Math.floor(T0) + smooth(u / 0.55)), FX = -2.1, S = o2 => soot(o2, q);
    const tipY = by + 1.25, glass = 0.9 - 0.266 * (tipY - 0.3), root = [hx - 0.5, by, glass + off + 1.15];
    const phone = lit => { m.box(-2.7, 0, -0.42, 2.7, 10, 0, { ...T(0.06), id: m.id() }); if (!lit) { rect(m, -2.4, 0.45, 2.4, 9.5, 0.04, { ...PAPER, id: m.id() }); const on = pane(4, 9, 0.05), a = { ...INK, id: m.id() }, c = [0.55, 5.1]; word(m, on, '23:47', -2.1, 8.76, 0.52, 0.085, a);      // экран треснул, а светит: белый, и время то же
        for (const P of [[[-0.5, 6.1], [-1.1, 6.3], [-2.4, 7.9]], [[-0.2, 4.3], [-1.3, 3.7], [-2.4, 3.9]], [[0.3, 4], [-0.2, 2.6], [-0.9, 0.45]], [[1.2, 4.2], [1.5, 2.9], [2.4, 2.1]], [[1.5, 5.4], [2.4, 5.6]], [[1, 6.2], [1.5, 7.4], [1.2, 9.5]]]) stroke(m, on, [c, ...P], 0.11, a); for (const P of [[[-0.75, 6.17], [-0.95, 4.9], [-0.55, 4.1]], [[1.02, 4.45], [1.33, 3.6], [0.05, 3.1]]]) stroke(m, on, P, 0.09, a);
        flat(m, [[1.05, 0.45], [2.4, 0.45], [2.4, 2.1]], 0.1, a); return; }
      rect(m, -2.4, 0.45, 2.4, 9.5, 0.04, { ...PAPER, id: m.id() }); const a = { ...INK, id: m.id() }, on = pane(4, 9, 0.05), lo = 0.5, hi = 8.5, bar = (x0, y0, x1, y1, z = 0.09, o2 = a) => { y0 = Math.max(lo, y0); y1 = Math.min(hi, y1); if (y1 > y0 + 0.02) rect(m, x0, y0, x1, y1, z, o2); };
      word(m, on, '23:47', -2.1, 8.76, 0.52, 0.085, a); stroke(m, on, [[1.35, 8.85], [2.05, 8.85], [2.05, 9.2], [1.35, 9.2], [1.35, 8.85]], 0.06, a); const i0 = Math.floor(scroll / CARD);
      for (let i = i0 - 1; i < i0 + 4; i++) { const t = 8.35 - (i * CARD - scroll), k = roll(i, 7); bar(-2.1, t - 2.15, 2.1, t, 0.09); if (q.near) { const p = { ...PAPER, id: a.id }, c = -1.2 + 2.4 * roll(i, 3); if (k < 0.34) { bar(c - 0.42, t - 1.05, c + 0.42, t - 0.35, 0.12, p); bar(c - 0.8, t - 2.15, c + 0.8, t - 1.25, 0.12, p); } else if (k < 0.67) for (let j = 0; j < 4; j++) bar(-1.75 + j * 0.97, t - 1.9, -1.15 + j * 0.97, t - 1.9 + 0.4 + 1.1 * roll(i, j), 0.12, p); else { bar(-1.75, t - 1.8, 0.2 + c * 0.5, t - 0.4, 0.12, p); bar(0.5 + c * 0.5, t - 1.8, 1.75, t - 1.2, 0.12, p); } bar(-2.1, t - 2.6, -2.1 + 2 + 2 * roll(i, 5), t - 2.42); bar(-2.1, t - 3, -2.1 + 1 + 2 * roll(i, 6), t - 2.82); } }
      if (hit > 0) hoop(m, 0.1, (tipY - 0.3) / 0.966 - 0.3, 0.14, 0.5 + 1.2 * hit, 0.7 + 1.25 * hit, 16, { ...INK, id: m.id() }); };
    // телефон: на проволочной подставке; после огня — на земле, сам по себе
    if (q.f < 0.6) { m.push().move(FX, H + 0.3, 0.9); for (const x of [-1.6, 1.6]) m.tube([[x, 0.1, 1.2], [x, 0, -0.4], [x, 4.4, -2.2], [x, 0, -2.6]], 0.13, 3, { ...IRON, id: m.id() }); m.pop(); }
    m.push(); at(m, blend(pose(FX, H + 0.3, 0.9, 0, -0.26), pose(-4.4, Math.max(q.ground(-4.4, 4), q.ground(-4.4, 9), q.ground(-2, 6)) + 0.5, 9, 0.35, FLAT), q.f)); phone(q.c < 0.5); m.pop(); m.push().move(0, H, 0);
    // машинка
    m.box(1.7, 0, -3, 4.9, 1.3, -0.5, { ...S(T(0.5)) }); m.tube([[hx, 1.2, -1.7], [hx, 10.6, -1.7]], 0.26, 5, { ...S(TIN), id: m.id() }); m.push().move(cx, cy, -0.7).rotX(Math.PI / 2); m.lathe([[2.1, -0.35], [2.1, 0.1]], q.near ? 18 : 10, { ...S(T(0.4)), id: m.id() }); m.pop(); disc(m, cx, cy, -0.58, 2.1, q.near ? 18 : 10, { ...S(T(0.74)), id: m.id() }); disc(m, cx, cy, -0.5, 0.42, 8, { ...S(T(0.2)), id: m.id() }); if (q.near) for (let k = 0; k < 3; k++) { const B = -A + Math.PI / 2 + (k + 0.5) / 3 * TAU; disc(m, cx + Math.cos(B) * 1.2, cy + Math.sin(B) * 1.2, -0.52, 0.36, 7, { ...INK, id: m.id() }); }
    m.tube([[px, py, -0.2], [hx, by, -0.2]], 0.2, 4, { ...S(TIN), id: m.id() }); disc(m, px, py, 0.05, 0.34, 7, { ...S(T(0.2)), id: m.id() }); m.box(hx - 0.7, by - 0.65, -2.4, hx + 0.7, by + 0.65, -0.1, { ...S(T(0.36)) }); m.tube([[hx, by, -0.2], [hx, by, root[2]], [root[0], by, root[2]]], 0.28, 4, { ...S(TIN), id: m.id() });
    // палец: резиновый, с ногтем
    m.push().move(...root).rotZ(Math.PI - 0.25).rotY(0.1); const L = 5.1, sk = T(mix(0.8, 0.1, q.c)), N = q.near ? 12 : 7; m.lathe([[0.8, 0], [0.8, 0.1]], 3, { ...sk, id: m.id() }); { const P = []; for (let i = 0; i <= N; i++) P.push([L * (1 - (1 - i / N) ** 1.25), 0, 0]); m.sweep(P, w => { const [a, d] = girthOf(w); return [a, d]; }, q.near ? 10 : 7, { ...sk, id: m.id(), cap: 'a' }); }
    m.push().rotZ(-Math.PI / 2); m.lathe([[0.95, -0.5], [0.95, 0.55]], 9, { ...S(T(0.3)), cap: 'd', id: m.id() }); m.pop();
    { const Z = (w, a) => { const [A, D] = girthOf(w); return D * Math.sqrt(Math.max(0, 1 - (a / A) ** 2)) + 0.07; }, E = [[0.66, 0.44], [0.72, 0.62], [0.81, 0.66], [0.9, 0.6], [0.965, 0.36]], id = m.id(), on = (x, y, h = 0) => [x, y, Z(x / L, y) + h]; for (let i = 0; i < E.length - 1; i++) { const [w, a] = E[i], [v, b] = E[i + 1]; for (const s of [-1, 1]) m.poly(s > 0 ? [on(w * L, 0), on(v * L, 0), on(v * L, b), on(w * L, a)] : [on(w * L, -a), on(v * L, -b), on(v * L, 0), on(w * L, 0)], { ...(q.c > 0.6 ? T(0.5) : PAPER), id }); }
      if (q.near) { const a = { ...INK, id: m.id() }; stroke(m, on, [[E[0][0] * L, -E[0][1]], [0.625 * L, 0], [E[0][0] * L, E[0][1]]], 0.08, a, 0.04); for (const s of [-1, 1]) stroke(m, on, E.map(([w, b]) => [w * L, s * b]), 0.08, a, 0.04); for (const [w, h] of [[0.42, 0.45], [0.47, 0.56], [0.52, 0.4]]) stroke(m, on, [[w * L, -h], [(w + 0.012) * L, 0], [w * L, h]], 0.075, a, 0.02); } }
    m.pop(); m.pop();
  },
};

// ── l55 ── очки на болванке, стёклами к тебе. Один глазок разбит, другой светит: в нём луг, и луг сдвигается, когда сдвигаешься ты. Держит резинка
const l55 = {
  r: 8, eye: q => [0, q.ash ? 4 : 15.4, 3], hit: 'shell', soft: 1.6, lv: 0.03, before: 0.8, feet: [[0, 0, 3]], tag: { p: [4.9, 12.7, 6.4], yaw: 0.2, string: 0.9 }, tagAsh: tagOn(7, 5),
  build(m, q) {
    const g = q.ground(0, 0), D = T(mix(0.52, 0.05, q.c)), base = q.f * (g - 11); if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 3, 7); m.pop(); } pyre(m, q, 10.5, () => m.lathe([[3.6, -0.6], [3.6, 0.35], [2.7, 0.8], [1.1, 1.2], [0.6, 2.2], [0.55, 6], [0.95, 6.5], [0.55, 7], [0.6, 9.6], [1.7, 10.5]], q.near ? 12 : 8, { ...WOOD, id: m.id() }));
    m.push().move(0, base + 11, 0).rotX(-0.12 * q.f).rotZ(0.08 * q.f).move(0, -11, 0); m.lathe([[1.7, 10.4], [1.8, 11.6], [1.6, 12.2], [2.5, 13], [3.3, 14.8], [3.5, 17], [3, 19.2], [1.7, 20.7], [0, 21.2]], q.near ? 14 : 9, { ...D, sz: 1.1, id: m.id() }); m.pop();
    if (q.c < 1) m.tube([[-5.1, 15.8, 3.8], [-4.2, 17.4, 0.8], [-2.5, 18.9, -2.2], [0, 19.6, -3.4], [2.5, 18.9, -2.2], [4.2, 17.4, 0.8], [5.1, 15.8, 3.8]], 0.55, 4, { ...T(0.14), flat: 0.35, id: m.id() });                                                         // резинка сгорела — очки упали
    at(m, blend(pose(0, 15.2, 6.2, 0, -0.05), pose(0.8, g + 3, 4.4, 0, -0.5, -0.07), q.f)); const L = [[-5.4, -1], [-4.7, -2.8], [-1.7, -2.9], [-0.7, -1.3], [-0.7, 3], [-4.3, 3], [-5.2, 2.1]], K = { ...T(mix(0.1, 0.04, q.c)), id: m.id() };
    flat(m, L, 0, K); flat(m, L.map(([x, y]) => [-x, y]).reverse(), 0, K); rect(m, -0.7, -1.3, 0.7, 3, 0, K); const E = [[-5.4, -1], [-4.7, -2.8], [-1.7, -2.9], [-0.7, -1.3], [0.7, -1.3], [1.7, -2.9], [4.7, -2.8], [5.4, -1], [5.2, 2.1], [4.3, 3], [-4.3, 3], [-5.2, 2.1]], W = { ...T(mix(0.26, 0.06, q.c)), id: m.id() }; for (let i = 0; i < 12; i++) { const a = E[i], b = E[(i + 1) % 12]; m.quad([a[0] * 0.94, a[1] * 0.94, -2.8], [b[0] * 0.94, b[1] * 0.94, -2.8], [...b, 0], [...a, 0], W); }
    const R = 1.95, n = q.near ? 18 : 10; for (const s of [-1, 1]) { hoop(m, s * 2.75, 0.2, 0.22, R, R + 0.38, n, soot(T(0.7), q)); }
    // разбитый
    disc(m, -2.75, 0.2, 0.1, R, n, { ...INK, id: m.id() }); if (q.near) { const on = pane(1, 1, 0.12), a = { ...PAPER, id: m.id() }, c = [-3.2, 0.7]; for (const [A, r] of [[0.2, 2.1], [1.1, 1.3], [2, 1.1], [3, 1.2], [4.1, 1.9], [5, 2.4], [5.7, 2.4]]) stroke(m, on, [c, [c[0] + Math.cos(A) * r * 0.5 + 0.08, c[1] + Math.sin(A) * r * 0.5], [c[0] + Math.cos(A + 0.06) * r, c[1] + Math.sin(A + 0.06) * r]], 0.06, a); stroke(m, on, [[-2.3, 0.95], [-2.55, 0.1], [-3.3, -0.35]], 0.06, a); }
    // целый: луг с низкой точки, будто лежишь в траве. Два склона внахлёст, солнце наполовину за дальним; трава растёт от нижнего обода, бабочка — над ней, ниже холмов. Глазок — окно: ближнее уходит дальше
    disc(m, 2.75, 0.2, 0.1, R, n, { ...LIT, id: m.id() }); const a = { ...INK, id: m.id() }, rim = x => 0.03 - Math.sqrt(Math.max(0, (R - 0.05) ** 2 - x * x)), P2 = L => L.map(([x, y]) => [x + 2.75, y + 0.2]);
    const blade = (x, h, l, w) => { const y = rim(x), b = l * 0.35; flat(m, P2([[x - w, y], [x + w, y], [x + b + w * 0.7, y + h * 0.55], [x + b - w * 0.7, y + h * 0.55]]), 0.14, a); flat(m, P2([[x + b - w * 0.7, y + h * 0.55], [x + b + w * 0.7, y + h * 0.55], [x + l, y + h]]), 0.14, a); };
    if (!q.near) { for (const [x, h, l] of [[-1.3, 1.1, 0.2], [-0.6, 0.9, -0.2], [0.1, 0.7, 0.2], [0.8, 0.9, 0.2], [1.4, 1, -0.2]]) blade(x, h, l, 0.2); flat(m, P2([[-1.8, 0.42], [1.8, -0.44], [1.8, -0.3], [-1.8, 0.58]]), 0.12, a); return; }
    const on = pane(1, 1, 0.12), dx = cl(-(q.ex - 2.75) / Math.max(8, q.ez) * 2.2, -1.6, 1.6) + (q.open < 0 ? 0 : 1.1 * Math.sin(q.open * 6) * Math.max(0, 1 - q.open / 1.3)), dy = cl((q.ey - 15) / Math.max(8, q.ez) * 0.5, -0.4, 0.4), put = (L, w = 0.075) => { const Q = L.filter(([x, y]) => Math.hypot(x, y) < R - 0.06); if (Q.length > 1) stroke(m, on, P2(Q), w, a); };
    const far = x => 0.3 + dy * 0.2 + 0.24 * Math.sin((x - dx * 0.2) * 1.15 + 0.35), slope = x => { const u = x - dx * 0.45; return 0.02 + dy * 0.45 - 0.27 * u + 0.07 * Math.sin(u * 2.3); }, X = Array.from({ length: 23 }, (_, k) => -1.92 + k * 0.1745); put(X.map(x => [x, slope(x)]), 0.09); put(X.filter(x => far(x) > slope(x) + 0.03).map(x => [x, far(x)]));
    { const x = 0.95 + dx * 0.12, y = far(x) + 0.05, r = 0.4, L = []; for (let k = 0; k <= 12; k++) { const p = [x + Math.cos(k / 12 * Math.PI) * r, y + Math.sin(k / 12 * Math.PI) * r]; if (p[1] > far(p[0])) L.push(p); } put(L, 0.085); for (const A of [0.3, 0.94, 1.57, 2.2, 2.84]) put([[x + Math.cos(A) * r * 1.4, y + Math.sin(A) * r * 1.4], [x + Math.cos(A) * r * 1.95, y + Math.sin(A) * r * 1.95]], 0.075); }
    for (let i = 0; i < 15; i++) { const f = 0.8 + 0.5 * roll(i, 1), x = ((i + 0.7 * roll(i, 2)) * 0.26 + dx * f + 19.5) % 3.9 - 1.95; const l = (0.55 * (roll(i, 4) - 0.5) + 0.06 * Math.sin(q.t * 1.3 + i)) * cl(3.6 - 1.9 * Math.abs(x)), h = Math.min((0.55 + 0.8 * roll(i, 3)) * (0.72 + 0.16 * x * x), Math.sqrt(Math.max(0, (R - 0.1) ** 2 - (x + l) ** 2)) - rim(x)) * smooth((1.88 - Math.abs(x)) / 0.4); if (h > 0.06) blade(x, h, l, 0.055 + 0.03 * roll(i, 5)); }                         // у обода сходит на нет: сдвинулся — не мигает
    { const w = 0.42 + 0.58 * Math.abs(Math.sin(q.t * (q.calm ? 1.2 : 3))), x = -0.66 + dx * 0.45 + 0.2 * Math.sin(q.t * 0.6), y = -0.38 + dy * 0.45 + 0.07 * Math.sin(q.t * 0.9), c = Math.cos(0.42), s = Math.sin(0.42), k = 0.68 * smooth((R - 0.45 - Math.hypot(x, y)) / 0.4), at2 = L => P2(L.map(([u, v]) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k])); if (k > 0.05) { flat(m, at2([[-0.06, -0.3], [0.06, -0.3], [0.05, 0.26], [-0.05, 0.26]]), 0.2, a); for (const e of [-1, 1]) { stroke(m, on, at2([[0, 0.24], [e * 0.16, 0.52]]), 0.05, a, 0.08); for (const W of [[[0, 0.02], [0.52, 0.1], [0.78, 0.36], [0.72, 0.6], [0.4, 0.5], [0, 0.18]], [[0, -0.24], [0.26, -0.56], [0.5, -0.46], [0.5, -0.12], [0, 0]]]) { const L = at2(W.map(([u, v]) => [e * u * w, v])); flat(m, e > 0 ? L : L.reverse(), 0.19, a); } } } }
  },
};

// ── l56 ── маленький имплант лежит в подушке мха: два ряда контактов, усики вросли, и мох уже перевалил через край. Мох не возвращает. Держит мох
const LUMPS = [[0, -0.6, 5.2, 2.3], [-4.4, 1, 3.7, 2.1], [4.3, 1.6, 3.4, 1.9], [-1.8, 4.6, 3.3, 1.6], [2.4, 4.4, 2.9, 1.4], [2.2, -3.6, 3.8, 2.7], [-3.2, -3.4, 3.6, 2.9], [6.8, -1.2, 2.6, 1.5], [-7.2, -0.8, 2.4, 1.5], [6, 4.6, 1.9, 0.9], [-5.6, 4.4, 2.1, 1.1], [0.4, 7, 1.8, 0.8], [-8.9, 2.6, 1.3, 0.7], [8.6, 2.2, 1.2, 0.6]];
const mossY = (x, z) => LUMPS.reduce((y, [a, b, r, h]) => { const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r); return d < 1 ? Math.max(y, h * Math.sqrt(1 - d)) : y; }, 0);
const HAIRS = Array.from({ length: 112 }, (_, i) => { const A = i * 2.39996, r = 8.6 * Math.sqrt((i + 0.5) / 112), x = Math.sin(A) * r * 1.05, z = Math.cos(A) * r * 0.82; return [x, z, r, 0.45 + 0.6 * roll(i, 3), roll(i, 5), mossY(x, z)]; }).filter(([x, z, , , , y]) => Math.hypot(x, z - 0.9) > (z > 0 && Math.abs(x) < 3 ? 5.4 : 3.2) && y > 0.25);
const l56 = {
  r: 9, eye: [0, 3, 0], hit: 'clay', soft: 2.4, lv: 0.03, before: 0.85, feet: [[0, 0, 6]], tag: tagOn(8.8, 4.6), tagAsh: tagOn(8.8, 4.6),
  build(m, q) {
    const o = q.open, wave = r => (o < 0 ? 0 : Math.exp(-(((o * 12 - r + 1) / 1.6) ** 2)));
    // мох — одна тёмная масса: между кочками черты нет. Пока по нему не идёт волна, он неподвижен — собран раз и ставится готовым
    const mid = m.id(), M = { ...T(0.24), id: mid, smooth: true }, bed = to => LUMPS.forEach(([x, z, r, h], i) => { if (!q.near && i > 8) return; const k = 1 + 0.45 * wave(Math.hypot(x, z)), n = q.near ? 10 : 7; to.push().move(x, q.ground(x, z), z).scale(1, 1, 0.92); to.lathe(q.near ? [[r * 1.02, -0.9], [r, 0], [r * 0.92, h * 0.42 * k], [r * 0.7, h * 0.76 * k], [r * 0.36, h * 0.96 * k], [0, h * k]] : [[r * 1.02, -0.8], [r * 0.88, h * 0.55], [r * 0.45, h * 0.94], [0, h]], n, { ...M, ph: i }); to.pop(); });
    if (!q.near || (o >= 0 && o < 1.4)) bed(m); else { if (!q.mem.bed) bed(q.mem.bed = new Mesh()); m.stamp(q.mem.bed, { id: mid }); }
    // стебельки с коробочками
    { const a = { ...T(0.55), id: m.id() }, b = { ...PAPER, id: m.id() }; HAIRS.forEach(([x, z, r, s, v, top], i) => { if (!q.near && i % 6) return; const w = wave(r), y = q.ground(x, z) + top * (1 + 0.42 * w) - 0.1, h = s * (1 + 2.2 * w), l = 0.1 * Math.sin(q.t * 1.2 + i) + 0.25 * (v - 0.5) + 1.1 * w * x / r, W = q.near ? 0.075 : 0.18; m.tri([x - W, y, z], [x + W, y, z], [x + l, y + h, z + 0.1], a); if (v > 0.3) m.quad([x + l - 0.12, y + h - 0.12, z + 0.12], [x + l + 0.12, y + h - 0.12, z + 0.12], [x + l + 0.09, y + h + 0.26, z + 0.12], [x + l - 0.09, y + h + 0.26, z + 0.12], b); }); }
    // сам он: шайба с ладонь, на лице — строка по кругу и два ряда контактов
    m.push().move(0.2, 2.7, 1).rotZ(-0.16).rotX(0.66); const N = q.near ? 22 : 10; m.lathe([[2.6, -0.6], [2.95, -0.25], [2.95, 0.3], [2.65, 0.62]], N, { ...T(0.9), smooth: q.near }); m.push().move(0, 0.62, 0); m.lathe([[2.65, 0], [0, 0.03]], N, { ...PAPER, id: m.id() }); const a = { ...INK, id: m.id() }, p = (x, z, w, d) => m.quad([x - w, 0.07, z + d], [x + w, 0.07, z + d], [x + w, 0.07, z - d], [x - w, 0.07, z - d], a); for (const z of [0.5, 1.3]) for (let i = 0; i < (q.near ? 6 : 1); i++) q.near ? p(-1.25 + i * 0.5, z, 0.16, 0.24) : p(0, z, 1.4, 0.24);
    if (q.near) for (let i = 0; i < 9; i++) { if (i === 5) continue; const A = Math.PI + (i - 4) * 0.36, c = Math.cos(A), s = Math.sin(A), r = 2.15, w = 0.27, h = 0.08; m.quad([s * (r - h) - c * w, 0.07, c * (r - h) + s * w], [s * (r + h) - c * w, 0.07, c * (r + h) + s * w], [s * (r + h) + c * w, 0.07, c * (r + h) - s * w], [s * (r - h) + c * w, 0.07, c * (r - h) - s * w], a); } m.pop(); m.pop();
    // мох перевалил через край; усики — в мох
    for (const [x, z, r, y] of [[-2.7, 2.2, 1.25, 1.7], [-1.9, 3.2, 0.95, 1.1]]) { m.push().move(x, y + q.ground(x, z), z); m.lathe([[r, -0.8], [r * 0.95, 0.25], [r * 0.55, 0.75], [0, 0.95 + 0.5 * wave(3)]], q.near ? 10 : 6, { ...M }); m.pop(); }
    for (let row = 0; row < 2; row++) { const u = { ...PAPER, id: m.id() }, K = q.near ? 7 : 3; for (let i = 0; i < K; i++) { const x = -1.2 + i * 3.4 / (K - 1), z0 = 1 + Math.sqrt(Math.max(0.4, 7.6 - x * x)) * 0.78, y0 = 1.35 + 0.3 * row + q.ground(0, 2), l = 1.2 + 1.3 * row + 0.5 * roll(i, row), X = 0.2 + x * (1.4 + 0.12 * row), Z = z0 + l; m.tube([[x + 0.2, y0, z0], [x * 1.15 + 0.2, y0 + 0.35, z0 + 0.5], [X, q.ground(X, Z) + mossY(X, Z) - 0.05, Z]], q.near ? 0.075 : 0.12, 3, u); } }
  },
};

// ── l66 ── банкомат врос в поле по колено. Экран светится, кнопки стёрты до гладкого, из щели торчит чужая карта. Держит щель
const l66 = {
  r: 11, size: 11, eye: [0, 13.6, 2], reach: 66, hit: 'latch', soft: 1.2, before: 1, feet: [[-3, -1, 4.6], [3, -1, 4.6]], tag: { p: [-5.7, 9.85, 5], yaw: -0.2 }, tagAsh: { p: [-5.7, 9.85, 5], yaw: -0.2 },
  build(m, q) {
    m.push().rotZ(0.05).rotX(-0.035); const B = soot(T(0.6), q, 0.3), X = 6, id = m.id(), sid = m.id(), S = [[-4.8, -2], [3.4, -2], [3.4, 9.2], [5.2, 10], [2.2, 12.4], [1.3, 18.9], [3.8, 19.2], [3.8, 22.6], [-4.8, 22.6]];
    for (let i = 0; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length]; m.quad([-X, a[1], a[0]], [X, a[1], a[0]], [X, b[1], b[0]], [-X, b[1], b[0]], { ...B, id: m.id() }); } for (const s of [-1, 1]) for (const P of [[[-4.8, -2], [3.4, -2], [3.4, 9.2], [-4.8, 9.2]], [[-4.8, 9.2], [3.4, 9.2], [5.2, 10], [2.2, 12.4], [-4.8, 12.4]], [[-4.8, 12.4], [2.2, 12.4], [1.3, 18.9], [-4.8, 18.9]], [[-4.8, 18.9], [1.3, 18.9], [3.8, 19.2], [3.8, 22.6], [-4.8, 22.6]]]) { const L = P.map(([z, y]) => [s * X, y, z]); m.poly(s < 0 ? L : L.reverse(), { ...B, tone: B.tone * 0.7, id: s < 0 ? id : sid }); }
    // верхняя полоса: вывеска, без имени
    { const on = pane(12, 3, 3.86), a = { ...INK, id: m.id() }; rect(m, -5.3, 19.9, 5.3, 21.9, 3.84, { ...T(0.16), id: m.id() }); stroke(m, on, [[-4.2, 20.9], [1.6, 20.9]], 0.5, { ...PAPER, id: m.id() }); stroke(m, on, [[2.4, 20.9], [4.2, 20.9]], 0.5, { ...PAPER, id: m.id() }); void a; }
    // экран: последний работающий сервис
    const lean = Math.atan2(0.9, 6.5); m.push().move(-1, 12.4 + 3.5, 2.2 - 0.48).rotX(-lean); rect(m, -4.4, -2.7, 4, 2.7, 0.06, { ...T(0.05), id: m.id() }); rect(m, -4.05, -2.35, 3.65, 2.35, 0.1, { ...LIT, id: m.id() }); const on = pane(8, 5, 0.12);
    if (q.near) { const h = 0.72, a = { ...INK, id: m.id() }; word(m, on, 'НЕДОСТАТОЧНО', -0.2 - wordW('НЕДОСТАТОЧНО', h) / 2, 1.1, h, 0.13, a); word(m, on, 'СРЕДСТВ.', -0.2 - wordW('СРЕДСТВ.', h) / 2, -0.05, h, 0.13, a); word(m, on, '0.00', -0.2 - wordW('0.00', 0.9) / 2, -1.7, 0.9, 0.13, a); } else { rect(m, -3.1, 1, 2.9, 1.7, 0.14, INK); rect(m, -2, -0.1, 1.8, 0.6, 0.14, INK); rect(m, -1, -1.7, 0.8, -0.9, 0.14, INK); } m.pop();
    // карта: высунулась на палец — и обратно. Щель подсвечена: сюда
    const o = q.open, push = 1 + (o < 0 ? 0 : 1.7 * smooth(o / 0.28) * (1 - smooth((o - 0.6) / 0.16)) - 0.8 * kick(q, 0.6, 1.05)), hum = o >= 0 && o < 0.9 && !q.calm ? 0.05 * Math.sin(o * 90) : 0; m.push().move(4.65, 14.3, 1.95).rotX(0.2); rect(m, -1.28, -0.95, 1.28, 0.75, 0.06, { ...T(0.04), id: m.id() }); { const a = { ...LIT, id: m.id() }; for (const [x0, y0, x1, y1] of [[-1.12, 0.45, 1.12, 0.59], [-1.12, -0.79, 1.12, -0.65], [-1.12, -0.65, -0.99, 0.45], [0.99, -0.65, 1.12, 0.45]]) rect(m, x0, y0, x1, y1, 0.09, a); }
    m.box(-0.85 + hum, -0.16, -0.6, 0.85 + hum, 0.02, 0.1 + push, { ...PAPER, id: undefined }); m.quad([-0.85 + hum, 0.05, push - 0.25], [0.85 + hum, 0.05, push - 0.25], [0.85 + hum, 0.05, push - 0.6], [-0.85 + hum, 0.05, push - 0.6], { ...INK, id: m.id() }); m.pop();
    // кнопки: стёрты до гладкого
    m.push().move(0, 11.2, 3.72).rotX(-0.9); rect(m, -2.5, -1.62, 2.5, 1.62, 0.03, { ...T(0.12), id: m.id() }); for (let r = 0; r < 4; r++) for (let c = 0; c < (q.near ? 4 : 0); c++) { const x = -1.8 + c * 1.2, y = -1.17 + r * 0.78, w = c === 3 ? 0.46 : 0.42; m.box(x - w, y - 0.28, 0, x + w, y + 0.28, r === 1 && c === 1 ? 0.1 : 0.3, { ...soot(WHITE, q, 0.8), id: m.id(), skip: 'b' }); } m.pop();
    m.box(-3.6, 5.4, 3.3, 3.6, 7, 3.75, { ...soot(T(0.4), q) }); rect(m, -3.1, 5.95, 3.1, 6.4, 3.8, { ...INK, id: m.id() }); m.pop();
    if (q.near) { const a = { ...soot(T(0.8), q), id: m.id() }, b = (x0, y0, x1, y1) => m.quad([x1, y0, -4.86], [x0, y0, -4.86], [x0, y1, -4.86], [x1, y1, -4.86], a); m.push().rotZ(0.05).rotX(-0.035); for (const [x0, y0, x1, y1] of [[-4.6, 3, 4.6, 3.2], [-4.6, 19.4, 4.6, 19.6], [-4.6, 3, -4.4, 19.6], [4.4, 3, 4.6, 19.6], [-3.9, 11.2, -3.1, 12.6]]) b(x0, y0, x1, y1); m.pop(); }
    pyre(m, q, 4, () => { const a = { ...T(0.4), id: m.id() }; for (let i = 0; i < (q.near ? 26 : 9); i++) { const A = i * 2.4, r = 1 + 0.16 * roll(i, 1), x = Math.sin(A) * 7 * r, z = -0.6 + Math.cos(A) * 5.2 * r, y = q.ground(x, z) - 0.2, h = 1.4 + 2.4 * roll(i, 2) ** 2, b = 0.9 * (roll(i, 3) - 0.5) + sway(q, 0.15, 1, i); m.quad([x - 0.2, y, z], [x + 0.2, y, z], [x + 0.14 + b * 0.4, y + h * 0.6, z], [x - 0.14 + b * 0.4, y + h * 0.6, z], a); m.tri([x - 0.14 + b * 0.4, y + h * 0.6, z], [x + 0.14 + b * 0.4, y + h * 0.6, z], [x + b, y + h, z], a); } });
  },
};

// ── l69 ── рупор на ящике, перед ним три складных стула. К рупору прикручен лист. Держит проволока
const CHAIRS = [[-6.4, -3.6, 0.2], [-9.4, 5, -0.3], [-17.6, -0.6, 0.05]];
const l69 = {
  r: 16, size: 11, from: 32, eye: q => [2, q.ash ? 2 : 8.5, 1], reach: 66, hit: 'tin', soft: 3, lv: 0.03, before: 1, feet: q => (q.ash ? [[8, -1, 2.4]] : [[6, 0, 4.6], ...CHAIRS.map(([x, z]) => [x, z, 3])]), tag: { p: [9.4, 6.7, 3.9] }, tagAsh: tagOn(12.4, 4),
  paper: { look: { w: 5.4, h: 6.2, curl: 0.12, nx: 4, ny: 4 }, words: { ink: 'print', size: 0.46, lead: 0.7, top: 0.9 }, held: q => pose(5.4, 5.1, 3.85, 0, -0.03 - 0.1 * kick(q, 0.1, 0.9) + sway(q, 0.02), 0.03), ash: laid(2.6, 5.4, 0.35, 5.4, 6.2), draw(m, on, q) { if (q.near) { word(m, on, "We're Not Gonna", -2.25, 2.1, 0.5, 0.09, INK, 0.06); word(m, on, 'Take It', -2.25, 1.4, 0.5, 0.09, INK, 0.06); } else { patch(m, on, -2.25, 2.1, 2.1, 2.5); patch(m, on, -2.25, 1.4, -0.2, 1.8); } } },
  build(m, q) {
    const k = kick(q, 0, 0.95), horn = (n, B, br = 0) => { const s = 1 + 0.2 * br, a = { ...B, id: m.id() }; m.lathe([[1.5, -1.9], [1.7, -1.6], [1.7, 0], [1, 0.3], [1.05, 2.2], [1.6 * (1 + br * 0.05), 4.4], [2.8 * s, 6.5], [4.7 * s, 8.2], [5 * s, 8.3]], n, { ...a, cap: 'd' }); m.lathe([[0.7, 2.6], [1.4, 4.5], [2.6 * s, 6.6], [4.6 * s, 8.24]], n, { ...INK, id: m.id() }); m.lathe([[1.5, 6.1], [1.15, 7.5], [0, 8]], 8, { ...B, id: m.id() }); };
    if (q.f > 0.5) for (const [x, z] of [[6, 0], ...CHAIRS]) { m.push().move(x, q.ground(x, z), z); cinders(m, 3, x + 30); m.pop(); }
    m.push(); at(m, blend(pose(8, 11 + 0.35 * k, 0, 0, 0, Math.PI / 2 - 0.1 - 0.15 * k), pose(8, q.ground(8, -1) + 1.7, -1, 0, 0.1, 0.09), q.f)); horn(q.near ? 16 : 10, T(mix(0.66, 0.16, q.c)), k); m.pop();                       // ящик сгорел — рупор упал и лёг раструбом вверх
    pyre(m, q, 13, () => { m.push().move(6, 0, 0); crate(m, 8, 7, 7, q.near); m.pop(); m.box(5.6, 7, -0.8, 7, 9.4, 0.8, { ...IRON });
    for (const x of [3.1, 7.7]) m.tube([[x, 8.05, 3.9], [mix(x, 5.4, 0.5), 9.6, 2.6], [5.4 + (x - 5.2) * 0.16, 12.2, 0], [5.4 + (x - 5.2) * 0.16, 11, -1.1]], 0.1, 3, { ...IRON, id: m.id() });
    for (const [x, z, a] of CHAIRS) { m.push().move(x, 0, z).rotY(a); for (const s of [-1, 1]) { m.tube([[-2.9, 12.6, s * 2.5], [-1.1, 6.6, s * 2.5], [2.9, q.ground(x, z), s * 2.5]], 0.26, 4, { ...T(0.3), id: m.id() }); m.tube([[2.6, 6.5, s * 2.2], [-3.1, q.ground(x, z), s * 2.2]], 0.26, 4, { ...T(0.3), id: m.id() }); } m.push().move(0.6, 6.5, 0).rotZ(0.05); m.box(-2.5, 0, -2.6, 2.5, 0.45, 2.6, { ...WOOD }); m.pop(); m.push().move(-2.25, 10.3, 0).rotZ(0.29); m.box(-0.2, 0, -2.7, 0.2, 2.2, 2.7, { ...WOOD }); m.pop(); m.pop(); } });
  },
};

// ── l72 ── кольцевая лампа на штативе снимает горящую мусорку: в держателе телефон, под ним зажим с листком. Держит зажим
const l72 = {
  r: 10, size: 9, eye: q => [0, q.ash ? 2 : 13.5, 0], reach: 62, hit: 'shell', soft: 1, lv: 0.03, before: 0.8, feet: q => (q.ash ? [] : [[-3, -1.6, 2.6], [0, 0, 3], [3, 1.6, 2.6]]), tag: { p: [3.35, 13.45, 1.9], yaw: -0.1, string: 0.9 }, tagAsh: tagOn(5.4, 5),
  paper: { look: { w: 4.6, h: 5.8, curl: 0.25, nx: 4, ny: 5 }, words: { ink: 'type', size: 0.42, lead: 0.62 }, held: q => pose(0, 7.1, 1.1, sway(q, 0.08), -0.04 + sway(q, 0.05, 1.3)), ash: laid(-1.8, 6.4, 0.2, 4.6, 5.8),
    draw(m) { m.box(-1.5, 2.35, -0.3, 1.5, 3.1, 0.3, { ...T(0.12), id: m.id() }); m.box(-0.5, 2.05, 0.1, 0.5, 3.3, 0.5, { ...TIN, id: m.id() }); } },
  build(m, q) {
    const N = q.near ? 24 : 14, R = 5.6, t = 0.75, off = q.c > 0.3 || (q.open > 0.12 && q.open < 0.4), lamp = off ? T(0.12) : LIT, g = q.ground(0, 0), was = pose(0, 18.4, 0, -0.49, 0.05);
    const ring = () => { const p = (k, r, z) => [Math.sin(k / N * TAU) * r, Math.cos(k / N * TAU) * r, z], a = { ...soot(T(0.2), q), id: m.id() }, b = { ...lamp, id: m.id() }, c = { ...soot(T(0.34), q), id: m.id() }; for (let k = 0; k < N; k++) { m.quad(p(k + 1, R - t * 0.5, 0.35), p(k, R - t * 0.5, 0.35), p(k, R + t, 0.2), p(k + 1, R + t, 0.2), c); m.quad(p(k + 1, R + t, 0.2), p(k, R + t, 0.2), p(k, R + t, -0.7), p(k + 1, R + t, -0.7), a); m.quad(p(k, R - t * 0.5, 0.35), p(k + 1, R - t * 0.5, 0.35), p(k + 1, R - t, -0.7), p(k, R - t, -0.7), b); m.quad(p(k, R + t, -0.7), p(k + 1, R + t, -0.7), p(k + 1, R - t, -0.7), p(k, R - t, -0.7), b); } };
    if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 3.4, 5); m.lathe([[2.6, 0], [2, 0.5], [0, 0.8]], 8, { ...T(0.05), id: m.id() }); m.pop(); }
    pyre(m, q, 12.6, () => { legs(m, 6.4, 5.2, T(0.14), 3, 0.3, Math.PI / 3); m.tube([[0, 4, 0], [0, 12.6, 0]], 0.32, 5, { ...T(0.3), id: m.id() }); m.box(-0.35, 9.5, 0, 0.35, 10.1, 0.95, { ...T(0.3), id: m.id() }); });
    m.push(); at(m, blend(was, pose(1.4, g + 1.5, -1.6, 0.3, FLAT + 0.22), q.f)); ring(); if (q.f < 0.5) m.box(-0.3, -5, -0.2, 0.3, -3.2, 0.2, { ...T(0.3), id: m.id() }); m.pop();
    // телефон: экраном к нам, глазком — к мусорке. В ленте она горит так же
    m.push(); at(m, blend(was, pose(5.6, g + 0.5, -1, 1, FLAT), q.f)); m.box(-1.9, -3.5, -0.35, 1.9, 3.5, 0, { ...T(0.05), id: m.id() }); if (q.f < 0.5) for (const y of [-2.2, 2.2]) m.box(-2.3, y - 0.3, -0.5, 2.3, y + 0.3, -0.3, { ...soot(T(0.4), q), id: m.id() }); if (q.c > 0.4) { m.pop(); return; } rect(m, -1.7, -3.2, 1.7, 3.2, 0.03, { ...INK, id: m.id() }); const a = { ...PAPER, id: m.id() }, z = 0.08; flat(m, [[-0.95, -2], [0.75, -2], [0.95, -0.6], [-1.15, -0.6]], z, a); rect(m, -1.25, -0.62, 1.05, -0.4, z, a);
    if (q.near) { stroke(m, pane(1, 1, z), [[-0.6, -1.3], [0.4, -1.3]], 0.2, { ...INK, id: m.id() }); const s = q.calm ? 0.3 : 1; for (let i = 0; i < 5; i++) { const x = -0.95 + i * 0.42, h = (0.9 + 0.8 * roll(i, 2)) * (1 + 0.22 * s * Math.sin(q.t * 3.1 + i * 2)), l = 0.18 * s * Math.sin(q.t * 2 + i); flat(m, [[x - 0.26, -0.35], [x + 0.26, -0.35], [x + 0.16 + l * 0.5, -0.35 + h * 0.55], [x + l, -0.35 + h], [x - 0.2 + l * 0.4, -0.35 + h * 0.5]], z, a); } for (const y of [0.2, -0.6, -1.4]) disc(m, 1.42, y, z, 0.15, 6, a); stroke(m, pane(1, 1, z), [[-1.4, -2.6], [0.6, -2.6]], 0.16, a); stroke(m, pane(1, 1, z), [[-1.4, -2.92], [-0.1, -2.92]], 0.12, a); if (!off) disc(m, -1.25, 2.75, z, 0.2, 8, a); stroke(m, pane(1, 1, z), [[-0.85, 2.75], [0.2, 2.75]], 0.16, a); } else flat(m, [[-0.9, -0.35], [0.7, -0.35], [0.5, 0.6], [0, 1.4], [-0.5, 0.8]], z, a);
    m.pop();
  },
};

// ── l76 ── старый компьютер в нише с двускатной крышей, как ставят у дороги. Храм на экране складывается по точке. Без шутки. Держит ниша
const TEMPLE = ['......................', '..........##..........', '.........####.........', '.......########.......', '.....############.....', '...################...', '.####################.', '.####################.', '..##..##..##..##..##..'.slice(0, 22), '..##..##..##..##..##..', '..##..##..##..##..##..', '..##..##..##..##..##..', '..##..##..##..##..##..', '..##..##..##..##..##..', '.####################.', '######################'];
const STONES = TEMPLE.flatMap((r, j) => [...r].flatMap((c, i) => (c === '#' ? [[i, TEMPLE.length - 1 - j]] : []))).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const l76 = {
  r: 12, size: 11, eye: q => [0, q.ash ? 5 : 13.4, 0], reach: 66, hit: 'plank', soft: 2.2, lv: 0.028, before: 0.9, feet: q => (q.ash ? [[0, 0, 4]] : [[-4.8, 1.2, 3.6], [4.8, 1.2, 3.6], [-4.8, -1.2, 3.6], [4.8, -1.2, 3.6], [0, 2.4, 3.8]]), tag: { p: [8.5, 17.8, 5] }, tagAsh: tagOn(7.6, 4),
  build(m, q) {
    const BEAT = 1.1, o = q.open, quick = o >= 0 && o < 1.6, on = quick ? Math.floor(o / 0.26) % 2 === 0 : q.t % BEAT < BEAT * 0.55, n = q.near ? Math.min(STONES.length, (Math.floor(q.t / BEAT) + 130 + 9 * taken(q) + (o < 0 ? 0 : Math.floor(9 * smooth(o / 1.1)))) % (STONES.length + 40)) : 150;
    const screen = z => { rect(m, -4, -3, 4, 3, z, { ...INK, id: m.id() }); const a = { ...PAPER, id: m.id() }, s = 0.32, x0 = -11 * s, y0 = -2.55; if (q.near) { for (let i = 0; i < n; i++) { const [x, y] = STONES[i]; rect(m, x0 + x * s + 0.035, y0 + y * s + 0.035, x0 + (x + 1) * s - 0.035, y0 + (y + 1) * s - 0.035, z + 0.04, a); } const [cx, cy] = STONES[Math.min(n, STONES.length - 1)]; if (on) rect(m, x0 + cx * s - 0.02, y0 + cy * s, x0 + (cx + 1) * s + 0.02, y0 + (cy + 1.7) * s, z + 0.06, a); } else { rect(m, x0, y0, -x0, y0 + 2 * s, z + 0.04, a); for (let i = 0; i < 5; i++) rect(m, x0 + (2 + i * 4) * s, y0 + 2 * s, x0 + (4 + i * 4) * s, y0 + 6 * s, z + 0.04, a); } };
    const box = () => { const P = soot(T(0.66), q, 0.2); m.box(-5.2, -4.4, 1.2, 5.2, 4, 3, { ...P }); hull(m, [-4.9, -4, 4.9, 3.8], 1.2, [-3.2, -3.2, 3.2, 2.4], -3.6, { ...P }); mask(m, 8, 6, 0.4, 0.4, 3.24, 0.3, soot(T(0.2), q)); screen(3.04); m.box(-5.6, -6, -3.4, 5.6, -4.4, 3.4, { ...P }); rect(m, 1.6, -5.4, 4.6, -5.1, 3.45, { ...INK, id: m.id() }); };
    const g = q.ground(0, 0); if (q.f > 0.5) { m.push().move(0, g, 0); cinders(m, 6, 4); m.pop(); } m.push(); at(m, blend(pose(-0.5, 14.3, -0.3), pose(0, g + 6.1, 0, 0.05), q.f)); box(); m.pop();                                    // ниша горит, а он загружается
    // тумба, полка, стенки, крыша
    pyre(m, q, 25.5, () => { const A = { ...OLD }; m.box(-6.4, -1, -4.4, 6.4, 7.4, 3.6, { ...A }); if (q.near) { const a = { ...INK, id: m.id() }; for (const x of [-3.2, 0, 3.2]) rect(m, x - 0.07, -0.6, x + 0.07, 7, 3.64, a); } m.box(-7.2, 7.4, -4.8, 7.2, 8.2, 4.6, { ...WOOD }); for (const s of [-1, 1]) m.box(s * 6.7 - 0.45, 8.2, -4.4, s * 6.7 + 0.45, 19.2, 3.8, { ...WOOD }); m.box(-6.4, 8.2, -4.4, 6.4, 19.2, -4, { ...T(0.08), id: m.id() });
    { const Y = 19.2, r = 25.4, X = 8.6; for (const s of [-1, 1]) { const w = { ...WOOD, id: m.id() }; m.quad([s * X, Y - 0.6, 5], [0, r, 5], [0, r, -5], [s * X, Y - 0.6, -5], w); m.quad([s * X, Y - 1.4, 5], [0, r - 0.9, 5], [0, r, 5], [s * X, Y - 0.6, 5], { ...T(0.62), id: m.id() }); m.quad([s * X, Y - 1.4, -5], [0, r - 0.9, -5], [0, r - 0.9, 5], [s * X, Y - 1.4, 5], { ...T(0.1), id: m.id() }); m.quad([s * X, Y - 1.4, 5], [s * X, Y - 0.6, 5], [s * X, Y - 0.6, -5], [s * X, Y - 1.4, -5], w); if (q.near) for (const u of [0.25, 0.5, 0.75]) m.tube([[s * X * u, mix(r, Y - 0.6, u) + 0.05, 5], [s * X * u, mix(r, Y - 0.6, u) + 0.05, -5]], 0.06, 3, { ...INK, id: m.id() }); } m.tri([-7, Y, 3.6], [7, Y, 3.6], [0, r - 1, 3.6], { ...OLD, id: m.id() }); m.push().move(0, 0, 3.7); disc(m, 0, 21.4, 0, 0.8, 9, { ...INK, id: m.id() }); m.pop(); }
    // в банке — трава с поля: кто-то ставит
    m.push().move(5.4, 8.2, 3.6); m.lathe([[0.7, 0], [0.75, 1.5], [0.6, 1.7]], 7, { ...T(0.8), id: m.id() }); { const a = { ...T(0.3), id: m.id() }; for (let i = 0; i < 5; i++) { const x = -0.9 + i * 0.45, h = 3.4 + 0.9 * roll(i, 4); m.tube([[0, 0.4, 0], [x * 0.4, h * 0.6, 0.1], [x + sway(q, 0.12, 1, i), h, 0.3]], 0.07, 3, a); if (i % 2 === 0) { m.push().move(x + sway(q, 0.12, 1, i), h, 0.3); m.lathe([[0.1, -0.1], [0.42, 0.25], [0, 0.42]], 6, { ...PAPER, id: m.id() }); m.pop(); } } } m.pop(); });
  },
};

// ── l80 ── кухонный таймер-яйцо в наушниках, на обломке подоконника. Тикает; прозвенел — завёлся сам. Держит шнур: дважды обмотан вокруг листка
const l80 = {
  r: 9, size: 9, eye: q => [0.4, q.ash ? 8 : 9.5, 1], hit: 'cup', soft: 0.7, lv: 0.05, before: 1, feet: [[-3.6, -0.4, 3.4], [2.8, -0.4, 3.4]], tag: { p: [-6.4, 7.95, 4.05] }, tagAsh: tagOn(8, 5), loop: { every: 1, body: 'latch', soft: 2.6, lv: 0.012, R: 70, rate: 0.8 },
  paper: { look: { w: 4.2, h: 5.6, curl: 0.18, nx: 4, ny: 4 }, words: { ink: 'hand', size: 0.46, lead: 0.7 }, held: q => pose(3.4, 4.6, 3.75, sway(q, 0.05), sway(q, 0.03, 1.2), -0.05), ash: laid(3.4, 6, -0.25, 4.2, 5.6),
    draw(m, on, q) { if (q.state) return; const a = { ...T(0.06), id: m.id() }; for (const [y0, y1] of [[0.75, 1.35], [1.05, 0.35]]) m.tube([on(-2.25, y0, 0.02), on(-1, mix(y0, y1, 0.3), 0.18), on(1, mix(y0, y1, 0.7), 0.18), on(2.25, y1, 0.02)], 0.13, 4, a); } },
  build(m, q) {
    const o = q.open, ring = o < 0 ? 0 : Math.max(0, 1 - o / 0.45), shake = q.calm ? 0 : 0.17 * ring * Math.sin(o * 62), tick = Math.floor(q.t), f = q.t - tick, wind = o < 0 ? 0 : -TAU * smooth((o - 0.4) / 0.5), beat = -(tick + smooth(f / 0.12)) * TAU / 24;
    // кусок стены и подоконник
    const B = soot(STONE, q, 0.35), id = m.id(); m.poly([[-6.2, -1, 2.6], [6, -1, 2.6], [5.4, 3.4, 2.6], [5.9, 7.4, 2.6], [-5.6, 7.4, 2.6], [-6.4, 4.2, 2.6]], { ...B, id }); m.poly([[6, -1, -2.6], [-6.2, -1, -2.6], [-6.4, 4.2, -2.6], [-5.6, 7.4, -2.6], [5.9, 7.4, -2.6], [5.4, 3.4, -2.6]], { ...B, id: m.id() }); for (const L of [[[-6.2, -1], [-6.4, 4.2], [-5.6, 7.4]], [[5.9, 7.4], [5.4, 3.4], [6, -1]]]) for (let i = 0; i < 2; i++) { const a = L[i], b = L[i + 1]; m.quad([a[0], a[1], -2.6], [a[0], a[1], 2.6], [b[0], b[1], 2.6], [b[0], b[1], -2.6], { ...B, tone: B.tone * 0.7, id: m.id() }); }
    if (q.near) { const on = pane(1, 1, 2.6), a = { ...INK, id: m.id() }; for (let r = 0; r < 4; r++) { const y = 0.9 + r * 1.75; stroke(m, on, [[-6, y], [5.5, y]], 0.1, a); for (let k = 0; k < 4; k++) { const x = -5.2 + k * 3.2 + (r % 2) * 1.6; if (x < 5.4) stroke(m, on, [[x, y - 1.75], [x, y]], 0.1, a); } } }
    m.push().move(0, 7.4, 0.3).rotZ(-0.015); if (q.ash) m.box(-6.8, 0, -2.7, 4.4, 0.45, 2.9, { ...T(0.05) }); else { const T2 = t => T(mix(t, 0.05, q.c)); m.poly([[-7.4, 0.9, 3.6], [7, 0.9, 3.6], [6.2, 0.9, 1], [7.6, 0.9, -0.8], [6.6, 0.9, -3], [-7.4, 0.9, -3]], { ...T2(0.74), id: m.id() }); m.quad([-7.4, 0, 3.6], [7, 0, 3.6], [7, 0.9, 3.6], [-7.4, 0.9, 3.6], { ...T2(0.6), id: m.id() }); m.quad([-7.4, 0, -3], [-7.4, 0, 3.6], [-7.4, 0.9, 3.6], [-7.4, 0.9, -3], { ...T2(0.4), id: m.id() }); }
    // яйцо: низ стоит, верх ходит
    m.move(-2.2, 0.9 - 0.45 * q.f + 1.6 * Math.abs(shake), 0.2).rotZ(shake).rotX(0.05); const N = q.near ? 14 : 9, E = soot(T(0.92), q, 0.55); m.lathe([[1.5, 0], [2.4, 0.9], [2.85, 2.35]], N, { ...E, smooth: true, id: m.id() }); m.lathe([[2.96, 2.3], [2.96, 2.62]], N, { ...T(0.04), id: m.id() }); m.push().rotY(beat + wind); m.lathe([[2.9, 2.55], [2.75, 3.9], [2.05, 5.5], [1, 6.5], [0, 6.8]], N, { ...E, smooth: true, id: m.id() }); { const a = { ...INK, id: m.id() }, K = q.near ? 24 : 8; for (let k = 0; k < K; k++) { const A = k / K * TAU, c = Math.cos(A), s = Math.sin(A), h = k % 6 ? 0.3 : 0.6, w = 0.06, r0 = 2.95, r1 = 2.95 - h * 0.12; m.quad([s * r0 - c * w, 2.75, c * r0 + s * w], [s * r0 + c * w, 2.75, c * r0 - s * w], [s * r1 + c * w, 2.75 + h, c * r1 - s * w], [s * r1 - c * w, 2.75 + h, c * r1 + s * w], a); } } m.pop(); m.quad([-0.1, 1.5, 2.72], [0.1, 1.5, 2.72], [0.1, 2.3, 2.98], [-0.1, 2.3, 2.98], { ...INK, id: m.id() });
    // наушники: дуга через макушку, чашки по бокам
    const H = T(mix(0.1, 0.05, q.c)), P = []; for (let k = 0; k <= 10; k++) { const A = (k / 10 - 0.5) * Math.PI * 1.08; P.push([Math.sin(A) * 3.5, 3.7 + Math.cos(A) * 3.75 * (q.ash ? 0.97 : 1), -0.1]); } m.tube(P, 0.36, 5, { ...H, flat: 0.6, id: m.id() }); for (const s of [-1, 1]) { m.push().move(s * 2.75, 3.3, 0).rotZ(-s * Math.PI / 2); m.lathe([[1.7, 0], [1.8, 0.5]], 10, { ...T(mix(0.34, 0.05, q.c)), id: m.id() }); m.lathe([[1.6, 0.5], [1.5, 1.2], [0.6, 1.35], [0, 1.4]], 10, { ...H, id: m.id() }); m.pop(); }
    m.pop(); if (q.c < 1) { const s = sway(q, 0.05); m.tube([[0.9, 9.6, 0.6], [1.5, 8.5, 2.6], [2.1, 8.35, 3.9], [2.5, 7.4, 4.1], [1.9, 6, 4.05 + s], [1.25, 5.5, 3.8]], 0.13, 4, { ...T(0.06), id: m.id() }); m.tube([[5.55, 5, 3.8], [6, 3.8, 3.9], [5.9, 2.2, 3.8 + s], [6.4, 1.4, 4]], 0.13, 4, { ...T(0.06), id: m.id() }); }
  },
};

// ── l82 ── хлопушка на штативе, открыта: пауза. На грифеле графы, и они пусты. Держит пружина
const l82 = {
  r: 9, size: 9, eye: q => [0, q.ash ? 1.5 : 17, 0], reach: 62, hit: 'plank', soft: 0.8, lv: 0.05, before: 0.95, live: false, feet: q => (q.ash ? [] : [[-4, 0.2, 2.6], [0, 0, 3.2], [4, 0.2, 2.6]]), tag: { p: [5.8, 12.4, 0.6], yaw: 0.2 }, tagAsh: tagOn(8.6, 4),
  build(m, q) {
    const o = q.open, open = 0.52 - 0.4 * (o < 0 ? 0 : smooth(o / 0.13) * (1 - smooth((o - 0.2) / 0.55))) + (o > 0.75 && !q.calm ? 0.03 * Math.exp(-(o - 0.75) * 5) * Math.sin(o * 26) : 0), W = 13.4, H = 8.6;
    if (q.f > 0.5) { m.push().move(0, q.ground(0, 0), 0); cinders(m, 4, 6); m.pop(); } pyre(m, q, 12.7, () => { legs(m, 12.4, 5, WOOD, 3, 0.4, 0.5); m.lathe([[1.1, 11.6], [1.1, 12.7]], 6, { ...IRON, id: m.id() }); });
    m.push(); at(m, blend(pose(0, 12.6, 0, -0.12, -0.06, 0.02), pose(0.6, Math.max(q.ground(0, 4), q.ground(-5, 1), q.ground(5, 1)) + 0.35, 5, -0.14, FLAT + 0.04), q.f));
    // грифель
    m.box(-W / 2, 0, -0.5, W / 2, H, 0, { ...T(0.12), id: m.id() }); rect(m, -W / 2 + 0.3, 0.3, W / 2 - 0.3, H - 0.3, 0.04, { ...INK, id: m.id() }); const on = pane(W, H, 0.05), a = { ...PAPER, id: m.id() }, X = W / 2 - 0.5; for (const [x0, y0, x1, y1] of [[-X, 6.2, X, 6.2], [-X, 3.4, X, 3.4], [-1.9, 6.2, -1.9, 3.4], [2.2, 6.2, 2.2, 3.4], [0.4, 3.4, 0.4, 0.5], [-X, 0.5, X, 0.5], [-X, 8.1, X, 8.1], [-X, 0.5, -X, 8.1], [X, 0.5, X, 8.1]]) stroke(m, on, [[x0, y0], [x1, y1]], 0.13, a);
    if (q.near) { const d = { ...PAPER, id: a.id }; for (const [x, y, l] of [[-5.9, 7.7, 1.9], [-5.9, 5.8, 1.2], [-1.5, 5.8, 1.1], [2.6, 5.8, 1.3], [-5.9, 3, 1.6], [0.8, 3, 1.5]]) stroke(m, on, [[x, y], [x + l, y]], 0.13, d); for (const [x, y, w, h] of [[-4.6, 4.1, 1.9, 0.9], [3.1, 4, 2.4, 1], [-4.4, 1.3, 3, 1], [2, 1.2, 2.6, 0.9]]) flat(m, [[x, y], [x + w, y + 0.16], [x + w * 0.9, y + h], [x + 0.2, y + h * 0.8]], 0.05, G(0.13, 0.1)); }                     // стёртый мел
    if (q.c < 0.8) { const x = -W / 2 + 0.5; m.tube([[x, 0.2, 0.1], [x - 0.12, -1.3, 0.25], [x, -2.6, 0.2]], 0.05, 3, { ...PAPER, id: m.id() }); m.push().move(x, -3.2, 0.2).rotZ(0.1); m.lathe([[0.2, -0.6], [0.2, 0.6]], 6, { ...PAPER, cap: 'ud', id: m.id() }); m.pop(); }
    // нижняя планка и верхняя — полосами
    const bar = () => { m.box(-W / 2, 0, -0.55, W / 2, 1.5, 0.15, { ...PAPER, id: m.id() }); const b = { ...INK, id: m.id() }; for (let k = 0; k < 6; k++) { const x = -W / 2 + 0.3 + k * 2.3, x1 = Math.min(W / 2, x + 1.15); m.quad([x, 0, 0.19], [x1, 0, 0.19], [Math.min(W / 2, x1 + 0.9), 1.5, 0.19], [Math.min(W / 2, x + 0.9), 1.5, 0.19], b); } };
    m.push().move(0, H, 0); bar(); m.pop(); m.push().move(-W / 2, H + 1.55, 0).rotZ(open).move(W / 2, 0, 0); bar(); m.pop(); m.push().move(-W / 2 + 0.6, H + 1.5, 0.2).rotX(Math.PI / 2); m.lathe([[0.55, 0], [0.45, 0.3], [0, 0.35]], 8, { ...soot(TIN, q), id: m.id() }); m.pop();
    { const P = [], n = q.near ? 18 : 6, r = 2.4; for (let k = 0; k <= n; k++) { const u = k / n, A = u * open, l = r + 0.28 * Math.sin(u * TAU * 5); P.push([-W / 2 + Math.cos(A) * l, H + 1.52 + Math.sin(A) * l, 0.45 + (q.near ? 0.22 * Math.cos(u * TAU * 5) : 0)]); } m.tube(P, 0.09, 3, { ...T(0.75), id: m.id() }); } m.pop();
  },
};

// ── l88 ── стойка капельницы. Вместо пакета — моток кабеля, трубка кончается вилкой, а вилка — в земле. На втором крючке бирка регистратуры. Держит крючок
// верх трубки держится за нижний виток мотка: сгорела изоляция — нижних витков нет, и жила тянется до того, что остался
const dripOf = q => { const g = q.ground(-6.7, 6.9), up = (a, b) => a.map((v, i) => mix(v, b[i], q.f || 0)); return [up([-3.5, 18.6, 0.6], q.near ? [-4.03, 20.95, 0.3] : [-3.88, 19.55, 0.1]), up([-3.58, 17.5, 0.82], [-3.84, 18.6, 0.66]), [-3.7, 16.4, 1], [-3.9, 12, 1.4], [-4.6, 7 + g * 0.35, 2.8], [-5.6, 3.6 + g * 0.8, 5], [-6.5, 2 + g, 6.5]]; };
const l88 = {
  r: 11, size: 10, eye: q => [0, q.ash ? 13 : 15, 1], reach: 64, hit: 'tin', soft: 1.6, lv: 0.035, before: 0.85, feet: [[0, 0, 3.4], [-4.6, 0.3, 1.7], [4.4, 0.2, 1.7]], tag: { p: [0.4, 12.4, 0.4], yaw: 0.2 }, tagAsh: { p: [0.4, 12.4, 0.4], yaw: 0.2 },
  build(m, q) {
    const I = soot(T(0.66), q, 0.3); for (let k = 0; k < 5; k++) { const A = k / 5 * TAU + 0.3, x = Math.sin(A) * 5.2, z = Math.cos(A) * 5.2; m.tube([[0, 1.7, 0], [x, 1.1, z]], 0.32, 4, { ...I, id: m.id() }); m.push().move(x, 0.55, z).rotY(A).rotZ(Math.PI / 2); m.lathe([[0.55, -0.25], [0.55, 0.25]], 7, { ...T(0.1), cap: 'ud', id: m.id() }); m.pop(); }
    m.tube([[0, 1.2, 0], [0, 25.6, 0]], 0.3, 6, { ...I, id: m.id() }); m.lathe([[0.6, 12], [0.6, 13.2]], 6, { ...soot(T(0.2), q), id: m.id() }); for (const s of [-1, 1]) m.tube([[0, 25.4, 0], [s * 2.6, 25.4, 0], [s * 3.6, 25, 0.1], [s * 4, 24.4, 0.1], [s * 4.3, 25.3, 0.1]], 0.24, 5, { ...I, id: m.id() });
    // моток
    const DRIP = dripOf(q), n = q.near ? 6 : 2, seg = q.near ? 16 : 10; for (let k = 0; k < (q.ash ? Math.min(3, n) : n); k++) { const P = [], r = (q.near ? 1.25 + 0.34 * k : 1.7 + 1.05 * k) * (1 - 0.1 * q.f), x0 = -4 + 0.12 * Math.sin(k * 1.7), y0 = 24.5 - r - 0.05 * k, a = 0.5 * (k / Math.max(1, n - 1) - 0.5) + 0.1; for (let i = 0; i <= seg; i++) { const A = i / seg * TAU, u = Math.sin(A) * r * (1 + 0.05 * Math.sin(A * 3 + k)); P.push([x0 + u * Math.cos(a), y0 + Math.cos(A) * r * (1 + 0.04 * Math.sin(A * 2 + k)), 0.4 + u * Math.sin(a) + 0.2 * (k - 2.5)]); } m.tube(P, mix(q.near ? 0.25 : 0.5, k < 3 ? 0.1 : 0.03, q.f), 4, { ...(q.f > 0.5 ? RUST : soot(T(k % 2 ? 0.08 : 0.2), q)), id: m.id() }); }                       // горит изоляция — остаётся жила
    // трубка, камера, вилка
    m.tube(DRIP, mix(0.2, 0.08, q.f), 4, { ...(q.f > 0.5 ? RUST : T(0.1)), id: m.id() }); if (q.c < 1) { m.push().move(-3.75, 14.4, 1.2); m.lathe([[0.3, -1.5], [0.75, -1], [0.75, 1], [0.35, 1.5]], 8, { ...T(0.85), id: m.id() }); m.pop(); }
    m.push().move(-6.7, q.ground(-6.7, 6.9) + 0.9, 6.9).rotX(0.35).rotZ(-0.2); m.taper(-1, -0.75, 1, 0.75, -0.9, -0.5, -0.5, 0.5, 0.5, 1.3, { ...soot(T(0.12), q) }); if (q.near) for (const s of [-1, 1]) m.box(s * 0.5 - 0.13, -1.9, -0.13, s * 0.5 + 0.13, -0.9, 0.13, { ...TIN, id: m.id() }); m.pop();
    // огонёк: сбежал и погас
    if (q.open >= 0 && q.open < 0.72) { const u = smooth(q.open / 0.72) * (DRIP.length - 1), i = Math.min(DRIP.length - 2, Math.floor(u)), p = DRIP[i].map((v, c) => mix(v, DRIP[i + 1][c], u - i)); m.push().move(...p); m.lathe([[0.3, -0.75], [0.62, -0.4], [0.66, 0.25], [0.35, 0.7]], 8, { ...LIT, cap: 'ud', id: m.id() }); m.pop(); }
    // бирка регистратуры
    m.push().move(4.05, 24.5, 0.2).rotY(sway(q, 0.3, 0.6)).rotZ(sway(q, 0.05, 1)); m.tube([[0, 0, 0], [0.12, -1.6, 0.05], [0, -2.8, 0.05]], 0.09, 3, { ...PAPER, id: m.id() }); m.push().move(0, -6, 0); const on = sheet(m, { w: 5, h: 6.8, curl: 0.05, seed: q.seed }), a = { ...INK, id: m.id() }; hoop(m, 0, 2.75, 0.05, 0.16, 0.34, 8, a); stroke(m, on, [[-2.2, 2.1], [2.2, 2.1]], 0.12, a); for (const [i, x] of [1.6, 1.9, 1.2, 0.2].entries()) { const y = 1.1 - i * 1.15; stroke(m, on, [[-2.1, y], [-0.6, y]], 0.17, a); stroke(m, on, [[-0.3, y - 0.24], [2.1, y - 0.24]], 0.05, a); if (i < 2 && q.near) write(m, on, { text: 'chronically online', ink: 'hand', near: true, size: 0.42, top: y + 0.1, left: -0.2, right: 2, max: 1, bottom: -9, seed: 5 + i }); if (i === 2) stroke(m, on, [[0.5, y], [1.3, y]], 0.13, a); void x; } m.pop(); m.pop();
  },
};

// ── l102 ── аппарат у радиовышки: из него ползёт бумажная лента и ложится петлями у ног. Запись продолжается. Держит сама лента
const LOOPS = (() => { const P = []; for (let i = 0; i <= 64; i++) { const u = i / 64, A = u * TAU * 4.2; P.push([0.6 + 5.4 * Math.sin(A) * (0.75 + 0.3 * u) - 3 * u, 8.6 + 2.3 * Math.cos(A * 1.02) * (0.8 + 0.35 * u) + 1.6 * u, u]); } return P; })();
const l102 = {
  r: 10, eye: [0, 7, 3], hit: 'latch', soft: 0.7, before: 0.85, feet: [[0, 0, 4.2]], tag: { p: [4.2, 9.4, 3.3] }, tagAsh: tagOn(9, 3), loop: { every: 1.7, body: 'latch', soft: 1.8, lv: 0.012, R: 80, rate: 1.2 },
  build(m, q) {
    const run = q.t * 0.55 + (q.open < 0 ? 0 : 9.6 * smooth(q.open / 1)), type = q.near && !q.calm ? 0.12 * Math.max(0, Math.sin(q.t * 3.7)) + 0.3 * Math.abs(Math.sin(q.open * 26)) * kick(q, 0, 0.9) : 0, S = o => soot(o, q, 0.32);
    // станина и короб
    for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) m.tube([[x * 3.4, 9, z * 2.2], [x * 4.3, -0.5, z * 3]], 0.3, 4, { ...S(IRON), id: m.id() }); m.box(-4.8, 9, -3.2, 4.8, 9.7, 3.2, { ...S(T(0.5)) }); m.box(-4, 9.7, -2.6, 2.6, 13, 2, { ...S(T(0.3)) }); m.box(-3.4, 13, -2, 0.6, 13.4, 1.4, { ...S(T(0.16)), id: m.id() });
    // бобина
    m.push().move(3.7, 13.6, -0.4).rotY(-0.25).rotX(Math.PI / 2).rotY(-run * 0.4); m.lathe([[2.9, -0.55], [2.9, 0.55]], 16, { ...PAPER, id: m.id() }); m.lathe([[2.9, 0.55], [0.8, 0.56]], 16, { ...PAPER, id: m.id() }); m.lathe([[3.1, 0.6], [3.1, 0.62]], 3, { ...S(TIN), id: m.id() }); m.lathe([[0.9, 0.5], [0.8, 0.95], [0, 1]], 8, { ...S(IRON), id: m.id() }); for (let k = 0; k < 3; k++) { m.push().rotY(k / 3 * TAU); m.box(-0.14, 0.58, 0.7, 0.14, 0.7, 2.6, { ...S(IRON), id: m.id() }); m.pop(); } m.pop(); m.box(3.4, 9.7, -1, 4, 13.6, -0.6, { ...S(IRON), id: m.id() });
    // печатающая головка, ключ
    m.box(-1.6, 10.4, 2, 1.8, 12, 2.7, { ...S(T(0.62)) }); m.push().move(-0.2, 12.4 - type, 2.5); m.box(-0.5, -0.4, -0.3, 0.5, 0.5, 0.5, { ...S(T(0.1)), id: m.id() }); m.tube([[0, 0.2, 0], [0, 0.9, -1.6]], 0.13, 4, { ...S(TIN), id: m.id() }); m.pop(); for (const [x, y] of [[-3.1, 11.9], [-3.1, 10.7]]) { m.push().move(x, y, 2).rotX(Math.PI / 2); m.lathe([[0.42, 0], [0.42, 0.25], [0, 0.3]], 8, { ...S(T(0.75)), id: m.id() }); m.pop(); }
    // лента: выходит из-под головки, падает и ложится петлями. По ней бегут точки и тире
    const w = 0.62, id = m.id(), L = [], fall = [[-0.2, 11.2, 2.75], [-0.2, 11.35, 3.8], [-0.15, 10.8, 4.9], [0, 9.2, 5.6], [0.15, 6.5, 6], [0.4, 3.4, 6.4], [0.8, 1.2, 7.3]]; for (const p of fall) L.push([p, [1, 0, 0]]); const n = LOOPS.length, sk = q.near ? 1 : 3; for (let i = 0; i < n; i += sk) { const [x, z, u] = LOOPS[i], a = LOOPS[Math.max(0, i - 1)], b = LOOPS[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; L.push([[x, q.ground(x, z) + 0.22 + 0.55 * (1 - u) + 0.32 * Math.abs(Math.sin(i * 0.41)), z], [-dz / l, 0.35 * Math.sin(i * 0.5), dx / l]]); }
    let arc = 0; const E = []; for (let i = 0; i < L.length; i++) { if (i) arc += Math.hypot(...L[i][0].map((v, c) => v - L[i - 1][0][c])); const [p, d] = L[i], f = i < fall.length ? 1 : cl((i - fall.length + 1) / 3); void f; E.push([p.map((v, c) => v - d[c] * w), p.map((v, c) => v + d[c] * w), arc]); } for (let i = 0; i + 1 < E.length; i++) m.quad(E[i][0], E[i][1], E[i + 1][1], E[i + 1][0], { ...PAPER, id });
    if (q.near) { const a = { ...INK, id: m.id() }, SIG = [1, 0.35, 0.35, 0, 0.35, 1, 0, 1, 1, 0.35, 0, 0.35, 0.35, 1, 0.35, 0], P = 9.6; const pt = (s, v) => { let i = 0; while (i < E.length - 2 && E[i + 1][2] < s) i++; const k = cl((s - E[i][2]) / (E[i + 1][2] - E[i][2] || 1)), A = E[i], B = E[i + 1], p = c => mix(mix(A[0][c], A[1][c], v), mix(B[0][c], B[1][c], v), k); return [p(0), p(1) + (i > 4 ? 0.06 : 0.02), p(2) + (i > 4 ? 0 : 0.06)]; }; for (let c = -1; c * P < arc; c++) { let s = c * P + run % P; for (const g of SIG) { if (g && s > 0.2 && s + g * 0.55 < arc) m.quad(pt(s, 0.38), pt(s, 0.62), pt(s + g * 0.55, 0.62), pt(s + g * 0.55, 0.38), a); s += 0.6; } } }
  },
};

// ── eg_Л4 ── компакт-диск на веточке, рядом стоит раскрытая коробка. Небо в нём есть, а край зацвёл. Держит веточка в дырке
const BLOOM = Array.from({ length: 26 }, (_, i) => [i / 26 * TAU + 0.3 * roll(i, 1), 0.25 + 0.75 * roll(i, 2) ** 2, 0.25 + 0.38 * roll(i, 3)]);
const eg_Л4 = {
  r: 9, eye: q => [q.ash ? 1.5 : 2.4, q.ash ? 1.4 : 8.6, 0], hit: 'glass', soft: 1.8, lv: 0.03, before: 0.85, feet: q => (q.ash ? [] : [[0, 0, 1], [9.4, 0.6, 2.2]]), tag: { p: [0.15, 5.6, 0.02], yaw: 0.1, string: 0.8 }, tagAsh: tagOn(-6.2, 3.4),
  build(m, q) {
    const R = 4.1, N = q.near ? 28 : 14, turn = o => (o < 0 ? 0 : TAU * smooth(o / 0.95)), face = (rot, look, full) => { m.push().rotZ(rot); const z = 0.09, p = (A, r, up) => [Math.cos(A) * r, Math.sin(A) * r, up]; hoop(m, 0, 0, z, 1.2, R, N, soot(T(0.5), q, 0.8)); hoop(m, 0, 0, z, 0.42, 1.2, q.near ? 14 : 8, T(0.9)); hoop(m, 0, 0, -z, 0.42, R, N, T(0.8));
      { const id = m.id(); for (let k = 0; k < N; k++) { const A = k / N * TAU, B = (k + 1) / N * TAU; m.quad(p(A, R, -z), p(B, R, -z), p(B, R, z), p(A, R, z), { ...T(0.8), id }); } }
      // небо в диске: два светлых клина, ходят за взглядом
      m.rotZ(-rot); const g = { ...PAPER, id: m.id() }; for (const [c, h] of [[0, 0.2], [0.5, 0.05], [-0.42, 0.045], [Math.PI, 0.17], [Math.PI + 0.45, 0.05]]) { const A = look + c; m.poly([p(A - h, 1.3, z + 0.03), p(A - h, R - 0.05, z + 0.03), p(A, R - 0.02, z + 0.03), p(A + h, R - 0.05, z + 0.03), p(A + h, 1.3, z + 0.03)], g); } m.rotZ(rot);
      // зацвёл с края
      const b = { ...INK, id: m.id() }; for (const [i, [A, d, r]] of BLOOM.entries()) { if (!full && (Math.sin(A - 0.6) < -0.15 || (!q.near && i % 2))) continue; const c = full ? mix(R - 0.2, 1.5, d) : R - 0.15 - 1.5 * d * Math.max(0, Math.sin(A - 0.6)), n = 6, P = []; for (let k = 0; k < n; k++) { const B = k / n * TAU, s = r * (0.7 + 0.6 * roll(i, k + 4)) * (full ? 1.5 : 1.15), x = Math.cos(A) * c + Math.cos(B) * s, y = Math.sin(A) * c + Math.sin(B) * s, l = Math.hypot(x, y), f = l > R ? R / l : 1; P.push([x * f, y * f]); } flat(m, P, z + 0.06, b); } m.pop(); };
    const sky = Math.PI / 2 - 0.5 + cl(q.ex / Math.max(8, q.ez), -1.2, 1.2) * 1.3, W0 = 7.8, H0 = 7.2;
    // коробка стоит, раскрытая, как книга: слева обещание, справа пустое гнездо. После огня коробка сплавилась, а бумажка с обещанием цела
    const note = on => { rect(m, -3.5, -3.2, 3.5, 3.2, 0, { ...PAPER, id: m.id() }); const a = { ...INK, id: m.id() }; if (q.near) { word(m, on, 'данные —', -2.9, 1.2, 1.15, 0.14, a, 0.05); word(m, on, 'сто лет', -2.9, -0.6, 1.15, 0.14, a, 0.05); } else { patch(m, on, -2.9, 1.2, 2.1, 2, INK, 0.05); patch(m, on, -2.9, -0.6, 0.9, 0.2, INK, 0.05); } stroke(m, on, [[-2.9, -1.9], [0.7, -1.9]], 0.13, a, 0.05); stroke(m, on, [[-2.9, -2.45], [-0.5, -2.45]], 0.13, a, 0.05); };
    const lid = () => { const on = pane(W0, H0, 0); m.box(0, 0, -0.35, W0, H0, 0, { ...T(0.8) }); if (!q.c) { m.push().move(W0 / 2 + 0.08, H0 / 2, 0.05); note(on); m.pop(); } }, tray = () => { m.box(-W0, 0, -0.35, 0, H0, 0, { ...T(0.8) }); rect(m, -W0 + 0.3, 0.35, -0.75, H0 - 0.35, 0.05, { ...INK, id: m.id() }); const a = { ...PAPER, id: m.id() }; hoop(m, -W0 / 2 - 0.2, H0 / 2, 0.09, 3.05, 3.17, q.near ? 24 : 12, a); hoop(m, -W0 / 2 - 0.2, H0 / 2, 0.09, 0.45, 0.95, 9, a); };
    { const hx = 9.4, hz = -0.6, y = Math.min(q.ground(hx, hz), q.ground(4, 4), q.ground(14, 4)) - 0.1; if (q.f > 0.7) { const x = 7.2, z = 1.8, Y = Math.max(q.ground(4, 1), q.ground(10, 1), q.ground(7, 4), q.ground(7, -1)) + 0.12; m.push().move(x, Y, z).rotX(FLAT); flat(m, [[-6, -2.6], [-1, -3.2], [0.6, -2.4], [5.6, -3], [6.3, 1.2], [5.2, 2.9], [0.4, 2.3], [-4.6, 3.1], [-6.6, 0.6]], 0, { ...T(0.05), id: m.id() }); hoop(m, 4.4, 1.2, 0.06, 0.5, 0.95, 9, T(0.4)); m.pop(); }
      if (q.c) { m.push(); at(m, blend(pose(hx - 2.95, y + H0 / 2, hz + 2.46, 0.66), laid(8, 4.6, -0.2, 6.6, 6.2)(q), q.f)); note(pane(1, 1, 0)); m.pop(); }
      pyre(m, q, 7.4, () => { m.push().move(hx, y, hz); m.push().rotY(0.66).move(-W0, 0, 0); lid(); m.pop(); m.push().rotY(-0.74).move(W0, 0, 0); tray(); m.pop(); m.pop(); }); }
    const g = q.c ? Math.max(q.ground(-1, 1.6), q.ground(-4, 1.6), q.ground(2, 1.6), q.ground(-1, 4.6), q.ground(-1, -1.4)) : 0; if (q.f > 0.5) { m.push().move(0, q.ground(0, 0), 0); cinders(m, 1.2, 4); m.pop(); }
    m.push(); at(m, blend(pose(-0.1, 9.55, 0.7, sway(q, 0.1, 0.8), -0.1), pose(-1.4, g + 0.3, 1.8, 0, FLAT + 0.05), q.f)); face(sway(q, 0.12, 0.5) * (1 - q.f) + 0.4 * q.f + turn(q.open), sky + (q.open < 0 || q.f ? 0 : 2.4 * kick(q, 0, 0.95)), q.f > 0.5); m.pop();
    // веточка
    pyre(m, q, 17.2, () => { const W = { ...WOOD, id: m.id() }; m.tube([[0.4, -1, -0.6], [0.1, 4, -0.5], [0.3, 7.4, -0.3], [0, 9.6, 0], [-0.2, 10.1, 1.5]], u => 0.42 - 0.2 * u, 5, W); m.tube([[0.15, 3.4, -0.5], [-2.6, 4.9, -0.7], [-5.4, 5.5, -0.5]], u => 0.2 - 0.12 * u, 4, W); m.tube([[-3.4, 5.1, -0.7], [-4.6, 6.9, -0.9]], 0.09, 3, W); m.tube([[0.25, 7, -0.35], [1.2, 10.8, -1.2], [0.9, 14.6, -1.6], [2, 17.2, -1.5]], u => 0.26 - 0.16 * u, 4, W); m.tube([[1.02, 13.6, -1.5], [-0.7, 15.6, -1.8]], 0.1, 3, W); m.tube([[1.3, 15.6, -1.55], [3, 16, -1.8]], 0.09, 3, W); });
  },
};

export const THINGS = Object.fromEntries(Object.entries({ l9, l13, l15, l20, l25, l27, l34, l35, l55, l56, l66, l69, l72, l76, l80, l82, l88, l102, eg_Л4 }).map(([id, K]) => [id, burns(K)]));
