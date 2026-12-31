// ═══════════════════════════════════════
// КАТАЛОЖНЫЙ ШКАФ — у ступеней сгоревшей библиотеки: сто тридцать два ящика, по одному на записку архива (scraps.js). Вынесли из огня и поставили, где стоял; кто-то искал в нём и вытащил всё.
// Внёс записку — её ящик (по номеру находки) задвинут, и на нём карточка с номером. Шкаф из взъерошенного становится ровным: видно без цифр и полос. E — раскрывается опись (opisform.js): клавишу I знать не нужно.
// Городок сгорел — от шкафа рядами лежат карточки внесённого, на местах остальных — пустые жестяные рамки: учёт пережил учтённое. Мир этого не говорит (weave/NOTES_3D_2026-12-30.md §3в).
// ═══════════════════════════════════════
import { WOOD, OLD, TIN, PAPER, INK, T, roll, kick, soot, digits, stroke, cinders } from './scrapkit.js';

export const COLS = 12, ROWS = 11, DRAWERS = COLS * ROWS, DW = 2.5, DH = 1.74, LEGS = 3.6, DEEP = 7.4, W2 = COLS * DW / 2;
// насколько вытащен ящик, пока его записку не внесли; те, что вынули совсем, лежат рядом
export const LOST = new Map([[17, [-19.5, 5.5, 0.5]], [40, [20.5, 7.5, -0.7]], [71, [-15, 12, 1.9]], [101, [17, 14.5, 0.25]]]);
export const pulled = i => (LOST.has(i) ? Infinity : roll(i, 41) < 0.16 ? 0.35 : 0.9 + 5.2 * roll(i, 7) ** 1.5);
const at = i => [-W2 + (i % COLS) * DW, LEGS + 0.8 + (ROWS - 1 - Math.floor(i / COLS)) * DH];
const face = (m, x, y, z, q, i, n) => { const id = m.id(); m.quad([x + 0.14, y + 0.12, z], [x + DW - 0.14, y + 0.12, z], [x + DW - 0.14, y + DH - 0.12, z], [x + 0.14, y + DH - 0.12, z], { ...T(0.62 + 0.2 * roll(i, 3)), id });
  if (n) { m.quad([x + 0.5, y + 0.62, z + 0.05], [x + DW - 0.5, y + 0.62, z + 0.05], [x + DW - 0.5, y + DH - 0.34, z + 0.05], [x + 0.5, y + DH - 0.34, z + 0.05], { ...PAPER, id: m.id() }); if (q.near && q.d < 60) digits(m, (a, b) => [x + DW / 2 + a, y + 1.02 + b, z + 0.08], n, { h: 0.74, w: 0.09, up: 0 }); }
  if (q.near) m.box(x + DW / 2 - 0.16, y + 0.28, z, x + DW / 2 + 0.16, y + 0.46, z + 0.22, { ...TIN, id: m.id() }); };
// открытый ящик длиной L: стенки, дно и пустота внутри; карточек в нём нет — их унесло
function drawer(m, x, y, z, L, q, i) { const o = { ...WOOD, id: m.id() }; m.box(x + 0.14, y + 0.12, z, x + DW - 0.14, y + DH - 0.12, z + L, o); m.quad([x + 0.34, y + DH - 0.1, z + L - 0.2], [x + DW - 0.34, y + DH - 0.1, z + L - 0.2], [x + DW - 0.34, y + DH - 0.1, z], [x + 0.34, y + DH - 0.1, z], { ...INK, id: m.id() }); face(m, x, y, z + L + 0.03, q, i, 0); }

export function buildCabinet(m, q) {
  const n = Math.min(DRAWERS, q.count || 0), top = LEGS + 0.8 + ROWS * DH + 0.4;
  if (q.ash) {
    // ряды на земле: где стоял — там и легли; внесённое — карточками, остальное — рамками с ящиков
    for (let i = 0; i < DRAWERS; i++) { const x = -W2 + (i % COLS + 0.5) * DW * 1.12 + 0.3 * (roll(i, 5) - 0.5), z = -9 + (Math.floor(i / COLS) + 0.5) * 2.1 + 0.3 * (roll(i, 6) - 0.5), a = 0.3 * (roll(i, 8) - 0.5); m.push().move(x, q.ground(x, z) + 0.1, z).rotY(a);
      if (i < n) { m.box(-0.95, -0.2, -0.62, 0.95, 0.22 + 0.16 * roll(i, 9), 0.62, { ...PAPER, id: m.id() }); if (q.near && q.d < 60) digits(m, (u, v) => [u, 0.42, -v], i + 1, { h: 0.8, w: 0.1, up: 0 }); }
      else if (!(q.near && q.d < 60)) m.quad([-0.8, 0.06, 0.4], [0.8, 0.06, 0.4], [0.8, 0.06, -0.4], [-0.8, 0.06, -0.4], { ...soot(TIN, q, 0.4), id: m.id() });
      else { const o = { ...soot(TIN, q, 0.4), id: m.id() }; m.box(-0.8, -0.1, -0.4, 0.8, 0.08, -0.26, o); m.box(-0.8, -0.1, 0.26, 0.8, 0.08, 0.4, o); m.box(-0.8, -0.1, -0.4, -0.66, 0.08, 0.4, o); m.box(0.66, -0.1, -0.4, 0.8, 0.08, 0.4, o); } m.pop(); }
    for (const [x, z, s] of [[-W2 - 2, -8, 3], [W2 + 2.4, -6, 8], [W2 - 2, 14, 5]]) { m.push().move(x, q.ground(x, z), z); cinders(m, 2.2, s); m.pop(); }
    return m;
  }
  const o = { ...OLD, id: m.id() }; for (const sx of [-1, 1]) for (const z of [-DEEP + 0.6, -0.8]) m.box(sx * (W2 - 0.5) - 0.7, q.ground(sx * W2, z) - 1, z - 0.6, sx * (W2 - 0.5) + 0.7, LEGS, z + 0.6, o);
  m.box(-W2 - 0.6, LEGS, -DEEP, W2 + 0.6, LEGS + 0.8, 0, { ...OLD, id: m.id() }); m.box(-W2 - 0.6, LEGS + 0.8, -DEEP, -W2, top - 0.4, 0, { ...OLD, id: m.id() }); m.box(W2, LEGS + 0.8, -DEEP, W2 + 0.6, top - 0.4, 0, { ...OLD, id: m.id() }); m.box(-W2, LEGS + 0.8, -DEEP, W2, top - 0.4, -DEEP + 0.5, { ...OLD, id: m.id() }); m.box(-W2 - 1.1, top - 0.4, -DEEP - 0.3, W2 + 1.1, top + 0.5, 0.5, { ...WOOD, id: m.id() });
  m.quad([-W2, LEGS + 0.8, -0.6], [W2, LEGS + 0.8, -0.6], [W2, top - 0.4, -0.6], [-W2, top - 0.4, -0.6], { ...INK, id: m.id() });                                            // глубина за ящиками
  for (let i = 0; i < DRAWERS; i++) { const [x, y] = at(i); if (i < n) { const out = i === n - 1 ? 1.7 * kick(q, 0, 0.9) : 0; if (out > 0.02) drawer(m, x, y, -0.4, out + 0.4, q, i); face(m, x, y, 0.02 + out, q, i, i + 1); continue; }
    const L = pulled(i); if (L < Infinity) { drawer(m, x, y, -0.4, L + 0.4, q, i); continue; } const [gx, gz, a] = LOST.get(i); m.push().move(gx, q.ground(gx, gz) - 0.05, gz).rotY(a); drawer(m, -DW / 2, 0, -3, 6.2, q, i); m.pop(); }
  // внесены все: на последнем ящике вместо номера — палец, тот же, что на последнем листе описи. Во всю карточку: видно от шага
  if (n === DRAWERS) { const [x, y] = at(DRAWERS - 1), cx = x + DW / 2, cy = y + DH / 2 + 0.12, on = (a, b, up = 0) => [cx + a, cy + b, 0.12 + up]; m.quad([x + 0.2, y + 0.24, 0.1], [x + DW - 0.2, y + 0.24, 0.1], [x + DW - 0.2, y + DH - 0.1, 0.1], [x + 0.2, y + DH - 0.1, 0.1], { ...PAPER, id: m.id() });
    const a = { ...INK, id: m.id() }; if (!q.near) m.quad(on(-0.34, -0.5), on(0.34, -0.5), on(0.34, 0.5), on(-0.34, 0.5), a); else for (const [r, from, to] of [[0.13, -2.6, 2.4], [0.27, -2.2, 2.6], [0.41, -2.5, 1.9], [0.55, -1.9, 2.3]]) { const P = []; for (let k = 0; k <= 9; k++) { const A = from + (to - from) * k / 9; P.push([Math.sin(A) * r * 0.76, Math.cos(A) * r * 1.02 - 0.03]); } stroke(m, on, P, 0.075, a, 0.02); } }
  // спина: четыре доски и две планки поперёк — с тропы у библиотеки шкаф видят именно отсюда
  { const z = -DEEP - 0.04, a = { ...INK, id: m.id() }; for (const x of [-W2 / 2, 0, W2 / 2]) m.quad([x + 0.07, LEGS + 0.8, z], [x - 0.07, LEGS + 0.8, z], [x - 0.07, top - 0.4, z], [x + 0.07, top - 0.4, z], a); for (const y of [LEGS + 3.4, top - 4]) m.box(-W2 - 0.3, y, -DEEP - 0.45, W2 + 0.3, y + 1.5, -DEEP, { ...WOOD, id: m.id() }); }
  return m;
}
// вещь для хода записок (scrapgame.js): opis — раскрывает опись, а не карточку
export const CABINET = ['opis_cabinet', 11542, 11606, 38];
export const CABINET_K = { opis: true, r: 16, size: 14, eye: q => (q.ash ? [0, 1, 4] : [0, 15, 0]), reach: 74, view: 190, hit: 'plank', soft: 2, lv: 0.035, before: 0.55, build: buildCabinet, // упоры — по корпусу; пока не всё внесено, ящики торчат вперёд, и упор стоит перед ними
  feet: q => (q.ash ? [] : [-13, -7.8, -2.6, 2.6, 7.8, 13].flatMap(x => (q.count < DRAWERS ? [[x, -3.6, 4.4], [x, 1.2, 4]] : [[x, -3.6, 4.4]]))) };
