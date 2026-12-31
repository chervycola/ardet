// ═══════════════════════════════════════
// КАПЛЯ У ВЕЩИ — та же рука, что у дождя (rainfall.js): толщина считается в точках кадра, а не в единицах мира, поэтому вблизи капля не становится бруском. Подлинник —
// сплошной линией по его косому сносу, оттиск — отвесным пунктиром. Всплеск — кольцо лёжа. Чистый модуль: ничего не ввозит.
// ═══════════════════════════════════════
export const hair = d => Math.max(0.016, Math.min(0.13, 0.0013 * d));     // полуширина нитки на расстоянии d: точка с небольшим при 540 рядах
// y — низ капли, l — длина; line — подлинник (lean — его снос на единицу высоты)
export function dropAt(m, x, y, z, l, d, o, line = false, lean = null) {
  const h = hair(d);
  if (line) { const a = lean ? -lean[0] * l : 0, b = lean ? -lean[1] * l : 0; for (const [p, q] of [[h, 0], [0, h]]) { m.quad([x - p, y, z - q], [x + p, y, z + q], [x + a + p, y + l, z + b + q], [x + a - p, y + l, z + b - q], o); m.quad([x + p, y, z + q], [x - p, y, z - q], [x + a - p, y + l, z + b - q], [x + a + p, y + l, z + b + q], o); } return; }
  const s = l / 5; for (let j = 0; j < 3; j++) m.box(x - h, y + 2 * j * s, z - h, x + h, y + (2 * j + 1) * s, z + h, o);
}
// кольцо на земле: v — 0…1 его жизни
export function ringAt(m, x, y, z, v, d, o, n = 8) {
  if (!(v < 1)) return; const r = 0.3 + 1.6 * Math.sqrt(v), w = hair(d) * 1.4 * (1 - 0.6 * v), P = (a, q) => [x + Math.cos(a) * q, y, z + Math.sin(a) * q];
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; m.quad(P(b, r - w), P(b, r + w), P(a, r + w), P(a, r - w), o); }
}
