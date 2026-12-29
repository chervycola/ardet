// ═══════════════════════════════════════
// НА ЧЁМ ПИСАНО — носители надписей: табличка, доска, мраморная плита, полотнище, печать, неоновая трубка, буквы на крыше, записка с отрывными язычками.
// Чем писано — ink.js, набор — type.js. at(u, v, n) — точка поверхности; каждый носитель отдаёт свою поверхность тем же видом.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { PAINT, skin, rnd, rule, frame, soft, walk } from './ink.js';
import { setType, typeWidth } from './type.js';
// ящик на поверхности: лицо и четыре бока
const slab = (m, at, x, y, w, h, d, o, side) => { const p = (u, v, n) => at(x + u, y + v, n); m.quad(p(0, 0, d), p(w, 0, d), p(w, h, d), p(0, h, d), o); for (const [a, b, c, e] of [[0, 0, w, 0], [w, 0, w, h], [w, h, 0, h], [0, h, 0, 0]]) m.quad(p(a, b, 0), p(c, e, 0), p(c, e, d), p(a, b, d), side); };
// табличка: жесть или эмаль; tone — цвет поля, line — рамка по краю, screws — винты, rust — отколы эмали по краям
export function plate(m, at, { x, y, w, h, d = 0.35, o = PAINT.white, line = null, inset = 0.5, screws = true, rust = 0, seed = 1 }) {
  const id = m.id(), f = (u, v, n) => at(x + u, y + v, n + d + 0.03); slab(m, at, x, y, w, h, d, { ...o, id }, { ...PAINT.ash, id: m.id() }); if (line) frame(m, f, { ...line, id }, inset, inset, w - inset * 2, h - inset * 2, 0.2, 0);
  const K = skin(m, f), D = m.st8({ ...PAINT.soot, id }), R = rnd(seed); if (screws) for (const [a, b] of [[inset * 0.9, inset * 0.9], [w - inset * 0.9, inset * 0.9], [w - inset * 0.9, h - inset * 0.9], [inset * 0.9, h - inset * 0.9]]) K.dot(a, b, 0.17, 0.02, D, 6);
  for (let i = 0; i < rust; i++) { const e = R() < 0.5, a = e ? R() * w : R() < 0.5 ? 0.2 : w - 0.2, b = e ? (R() < 0.5 ? 0.2 : h - 0.2) : R() * h, r = 0.25 + 0.5 * R(); K.fan(Array.from({ length: 7 }, (_, k) => [Math.max(0, Math.min(w, a + Math.cos(k / 7 * 6.283) * r * (0.6 + 0.6 * R()))), Math.max(0, Math.min(h, b + Math.sin(k / 7 * 6.283) * r * (0.6 + 0.6 * R())))]), 0.015, D); }
  f.id = id; return f;
}
// доска из досок: n — сколько; гвозди
export function board(m, at, { x, y, w, h, n = 3, d = 0.6, o = { tone: 0.24, code: 0, emis: 0 }, seed = 1, along = true }) {
  const R = rnd(seed), dot = [], L = along ? h / n : w / n; for (let i = 0; i < n; i++) { const j = () => (R() - 0.5) * 0.5, t = o.tone * (0.85 + 0.3 * R()), O = { ...o, tone: t, id: m.id() }; along ? slab(m, at, x + j(), y + i * L + 0.05, w + j(), L - 0.1, d, O, { ...O, tone: t * 0.7 }) : slab(m, at, x + i * L + 0.05, y + j(), L - 0.1, h + j(), d, O, { ...O, tone: t * 0.7 }); for (const e of [0.5, (along ? w : h) - 0.5]) dot.push(along ? [e, (i + 0.5) * L] : [(i + 0.5) * L, e]); }
  const f = (u, v, nn) => at(x + u, y + v, nn + d + 0.03), K = skin(m, f), A = m.st8({ ...PAINT.soot, id: m.id() }); for (const [a, b] of dot) K.dot(a, b, 0.14, 0.01, A, 5); return f;
}
// мраморная доска: фаска тонкой чертой, четыре бронзовых гвоздя
export function plaque(m, at, { x, y, w, h, d = 0.5, o = { tone: 0.9, code: 0, emis: 0 }, inset = 0.7 }) { const id = m.id(); slab(m, at, x, y, w, h, d, { ...o, id }, { ...o, tone: o.tone * 0.6, id: m.id() }); const f = (u, v, n) => at(x + u, y + v, n + d + 0.03); frame(m, f, { ...PAINT.ash, id }, inset, inset, w - inset * 2, h - inset * 2, 0.12, 0); const K = skin(m, f), A = m.st8({ ...PAINT.ash, id: m.id() }); for (const [a, b] of [[inset * 1.8, inset * 1.8], [w - inset * 1.8, inset * 1.8], [w - inset * 1.8, h - inset * 1.8], [inset * 1.8, h - inset * 1.8]]) K.dot(a, b, 0.22, 0.02, A, 7); f.id = id; return f; }
// полотнище: провисает по верху и отходит от стены; ties — верёвки к углам. Отдаёт поверхность ткани
export function banner(m, at, { x, y, w, h, o = PAINT.red, sag = 0.8, belly = 1.2, d = 0.8, seed = 1, ties = true }) {
  const R = rnd(seed), ph = R() * 6, f = (u, v, n) => { const a = u / w, b = v / h, s = Math.sin(Math.PI * a); return at(x + u, y + v - sag * s * (0.6 + 0.4 * b), d + belly * s * (1 - 0.6 * b) + 0.35 * Math.sin(a * 17 + ph) * (1 - b * 0.7) + n); }, id = m.id(), N = Math.max(6, Math.round(w / 3)), M = 3;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u0 = w * i / N, u1 = w * (i + 1) / N, v0 = h * j / M, v1 = h * (j + 1) / M; m.quad(f(u0, v0, 0), f(u1, v0, 0), f(u1, v1, 0), f(u0, v1, 0), { ...o, id }); m.quad(f(u1, v0, -0.05), f(u0, v0, -0.05), f(u0, v1, -0.05), f(u1, v1, -0.05), { ...o, id }); }
  if (ties) for (const [u, v, a, b] of [[0, h, -2.2, 1.4], [w, h, 2.2, 1.4], [0, 0, -1.6, -1], [w, 0, 1.6, -1]]) m.tube([f(u, v, 0), at(x + u + a, y + v + b, 0.1)], 0.1, 3, { ...PAINT.ash, id: m.id() });
  f.id = id; return f;
}
// печать: рамка и строки, поставлена криво, местами не пропечаталась
export function stamp(m, at, rows, { x, y, w, h, rot = -0.12, o = PAINT.red, face = 'sign', n = 0.05, id }) { const c = Math.cos(rot), s = Math.sin(rot), f = (u, v, d) => at(x + u * c - v * s, y + u * s + v * c, d + n), O = { ...o, id: id ?? m.id() }, lead = (h - 0.5) / rows.length; frame(m, f, O, 0, 0, w, h, 0.17, 0); rows.forEach((r, i) => { let k = lead * 0.62; const W = typeWidth(r, face, k); if (W > w - 0.8) k *= (w - 0.8) / W; setType(m, f, r, O, { face, h: k, x: w / 2, y: h - 0.25 - lead * (i + 0.5) - k / 2, align: 'c', n: 0 }); }); return f; }
// неон: трубка по линиям на ножках от щита. on — горит; погасшая — серое стекло
export function neon(m, at, lines, { x = 0, y = 0, k = 1, r = 0.22, off = 0.9, o = PAINT.white, on = true, id }) { const O = on ? { ...o, code: o.code || C.BONE, id: id ?? m.id() } : { ...PAINT.ash, id: id ?? m.id() }; for (const L of lines) { const P = soft(L.map(([a, b]) => [x + a * k, y + b * k]), 2); if (P.length < 2) continue; m.tube(P.map(([a, b]) => at(a, b, off)), r, 5, O); for (const q of [P[0], P.at(-1)]) m.tube([at(q[0], q[1], 0), at(q[0], q[1], off)], r * 0.7, 4, { ...PAINT.soot, id: m.id() }); } }
// буквы на крыше или на фризе: литые, стоят на рейках, за ними — раскосы. put(x, y, z) — точка постройки
export function standing(m, at, text, { face, h, x, y, align = 'c', depth = 1.6, o = PAINT.white, side = { tone: 0.3, code: 0, emis: 0 }, rail = true, track = 0.12, strut = 3, sx = 1, miss = [] }) {
  const W = typeWidth(text, face, h, { track, sx }), x0 = align === 'c' ? x - W / 2 : x; let u = x0; [...text].forEach((ch, i) => { const w = typeWidth(ch, face, h, { track: 0, sx }); if (ch !== ' ' && !miss.includes(i)) setType(m, at, ch, { ...o, id: m.id() }, { face, h, x: u, y, sx, n: 0.3, way: 'cast', depth, side: { ...side, id: m.id() } }); u += w + track * h; });
  if (rail) { const id = m.id(), S = { tone: 0.26, code: 0, emis: 0, id }; for (const v of [y + h * 0.18, y + h * 0.82]) m.tube([at(x0 - h * 0.2, v, 0), at(x0 + W + h * 0.2, v, 0)], h * 0.025, 4, S); const n = Math.max(2, Math.round(W / (h * 1.3))); for (let i = 0; i <= n; i++) { const a = x0 + W * i / n; m.tube([at(a, y - h * 0.1, 0), at(a, y + h, 0)], h * 0.025, 4, S); if (strut) m.tube([at(a, y + h * 0.8, 0), at(a, y - h * 0.1, -strut)], h * 0.02, 3, S); } }
  return W;
}
// записка: лист от руки, снизу — язычки с телефоном, часть оторвана
export function tearOff(m, f, o, { w, n = 7, h = 2.2, gone = [2, 5] }) { const K = skin(m, f), A = m.st8(o), B = m.st8({ ...PAINT.soot, id: o.id }); for (let i = 1; i < n; i++) rule(m, f, { ...PAINT.ash, id: o.id }, w * i / n, 0, w * i / n, h, 0.07, 0.02); for (const i of gone) K.fan([[w * i / n, -0.02], [w * (i + 1) / n, -0.02], [w * (i + 1) / n, h * 0.9], [w * (i + 0.5) / n, h], [w * i / n, h * 0.85]], 0.03, B); for (let i = 0; i < n; i++) if (!gone.includes(i)) for (let k = 0; k < 4; k++) K.bit(w * (i + 0.5) / n, h * (0.2 + 0.2 * k), w / n * 0.2, 0.09, 0.03, A); }
export { slab, walk };
