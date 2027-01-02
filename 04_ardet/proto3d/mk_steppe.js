// ═══════════════════════════════════════
// ПРИМЕТЫ РАВНИНЫ И СЕВЕРА — формами (landmarks3.js). Пока образец — гурий.
// ═══════════════════════════════════════
import { T } from './inks.js';
import { dice } from './ruinkit.js';
import { mix } from './roadkit.js';

// плоский камень: неровный многоугольник с толщиной; низ — на y
export function slab(m, r, x, y, z, w, d, h, tone, o = {}) { const n = 6 + Math.floor(r(0, 2.9)), a0 = r(0, 6.28), id = m.id(), R = Array.from({ length: n }, () => r(0.78, 1.08)), at = (k, e, yy) => { const a = a0 + k / n * 6.2832; return [x + Math.cos(a) * w * R[k % n] * e, yy, z + Math.sin(a) * d * R[k % n] * e]; }, t = (k, v) => T(tone + 0.14 * Math.sin(k * 1.9 + a0) + v, { id, ...o }); for (let k = 0; k < n; k++) m.quad(at(k + 1, 0.94, y), at(k, 0.94, y), at(k, 1, y + h * 0.8), at(k + 1, 1, y + h * 0.8), t(k, -0.06)); m.poly(Array.from({ length: n }, (_, k) => at(n - k, 0.96, y + h)), t(0, 0.2)); for (let k = 0; k < n; k++) m.quad(at(k + 1, 1, y + h * 0.8), at(k, 1, y + h * 0.8), at(k, 0.96, y + h), at(k + 1, 0.96, y + h), t(k, 0.12)); }
function cairn(m, g, l, near) { const r = dice(l.seed + 11), N = near ? 9 : 5; let y = Math.min(g(0, 0), g(6, 0), g(-6, 0)) - 1, w = 9.5; for (let k = 0; k < N; k++) { const h = mix(4.4, 2.4, k / N) * (near ? 1 : 1.7) * r(0.85, 1.15); slab(m, r, r(-0.8, 0.8), y, r(-0.8, 0.8), w, w * r(0.75, 0.95), h, 0.42); y += h * 0.97; w *= near ? 0.86 : 0.76; } }
export const STEPPE = { cairn: { r: 10, h: 30, V: 1, build: cairn, feet: () => [[0, 0, 9.5]], after: 'stone', face: 'free' } };
