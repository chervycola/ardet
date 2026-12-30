// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ — общее для форм входов (way_*.js; свод — cartways.js; слово автора 30.12: «Начать с вагонетки»; план — weave/UNDERGROUND_CART_2026-12-19.md §6).
// Вход стоит там, где канон уже назвал низ: шахту, лестницу, лифт, дверь, решётку. Ни имени, ни стрелки: что здесь ходят, видно по самой вещи.
// Оси входа: x — вдоль стены (вправо для стоящего к входу лицом), z — наружу от стены, начало — у порога на земле. frame(out) переводит их в оси вещи (x — восток, z — юг) и обратно.
// Чистый модуль.
// ═══════════════════════════════════════
import { C } from './mesh.js';
export const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export const cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); };
export const roll = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };
// out — куда смотрит вход: [восток, юг], единичный
export function frame(out) {
  const l = Math.hypot(out[0], out[1]) || 1, s = out[0] / l, c = out[1] / l;
  return { rot: Math.atan2(s, c), world: (x, z) => [x * c + z * s, -x * s + z * c], own: (u, v) => [u * c - v * s, u * s + v * c], into: m => m.push().rotY(Math.atan2(s, c)) };
}
// упор-круг по осям входа → по осям вещи
export const feet = (F, list) => list.map(([x, z, r]) => [...F.world(x, z).map(v => +v.toFixed(2)), r]);
// Примета всех входов, одна на мир и без слов: кабельный лоток уходит вниз, в темноту, — «Под сводом — кабельный лоток» (канон, weave/UNDERGROUND.md:74), а наверху лоток откуда-то берётся. И под соборной
// стеной, и в саду шестнадцатого века он один и тот же: дырчатая полоса, в ней кабель, у верхнего конца — мёртвый диод. pts — ломаная [[x, y, z], …] сверху вниз, up — куда смотрит дно лотка
export function tray(m, pts, o = {}) {
  const w = o.w ?? 1.5, up = o.up || [0, 0, 1], id = m.id(), steel = { ...T(0.62), id }, dark = { ...T(0.1), id: m.id() }, slot = { ...NIGHT, skip: 'd', id };
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = b.map((v, k) => v - a[k]), l = Math.hypot(...d); if (l < 0.01) continue; const t = d.map(v => v / l), s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], q = Math.hypot(...s) || 1, e = s.map(v => v / q * w), n = up;
    const P = (u, side, h) => [0, 1, 2].map(k => a[k] + d[k] * u + e[k] * side + n[k] * h);
    m.quad(P(0, -1, 0), P(0, 1, 0), P(1, 1, 0), P(1, -1, 0), steel); for (const g of [-1, 1]) m.quad(P(0, g, 0), P(1, g, 0), P(1, g, 0.9), P(0, g, 0.9), steel);
    // прорези дна — в два ряда по сторонам кабеля: по ним лоток и узнают издали, полоса без них читается доской; ниже трёх единиц под порогом темно — там их нет
    for (let k = 1, n0 = Math.floor(l / 3.4); k < n0; k++) for (const g of [-1, 1]) { const u0 = (k - 0.24 + g * 0.12) / n0, u1 = (k + 0.24 + g * 0.12) / n0; if (P(u0, 0, 0)[1] < -3) continue; m.quad(P(u0, g * 0.44, 0.04), P(u1, g * 0.44, 0.04), P(u1, g * 0.8, 0.04), P(u0, g * 0.8, 0.04), slot); }
    m.tube([P(0, 0.2, 0.45), P(0.5, -0.15, 0.4), P(1, 0.1, 0.45)], 0.34, 4, dark);
  }
  if (o.led === false) return;                                                             // продолжение того же лотка за перегибом: диод у него один, у верхнего конца
  const p = pts[0]; m.push().move(p[0] + up[0] * 0.9, p[1] + up[1] * 0.9 - 0.8, p[2] + up[2] * 0.9).box(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, { ...BONE, id: m.id() }).pop();
}
