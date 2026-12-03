// ═══════════════════════════════════════
// СЛЕДЫ ЖИЛЬЯ И РЯДОВЫЕ ДОМА — для партитур клеток (content/cells/*,
// world/pilot.js). След дома — сырцовые стены в один-три ряда по плану
// комнаты; у каждого зерна свой план, двух одинаковых в кадре нет. Рядовой
// дом — тот же план, пока стоит: набором материалов, как постройки эпох
// (sprites/arch/kit.js). Постамент без обелиска — у луксорского пилона:
// второй обелиск увезён в Париж в 1831 году.
// Свет — слева, кромка пеплом справа, как у обломков (sprites/fragments.js).
// Контракт тот же: x — середина, gy — линия земли, рисунок строго в w×h.
// ═══════════════════════════════════════
import { kitKind } from './arch/kit.js';

const AS = '#8A8D8F', K0 = '#15100c', K1 = '#241c14', K3 = '#34302a', K4 = '#3a3328', L1 = '#c8b89a', L2 = '#b0a284';
const q = Math.round;
function r(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }
const hh = (s, i) => { const v = Math.sin(s * 127.1 + i * 311.7) * 43758.5453; return v - Math.floor(v); };

// ── след дома ──
const FOOT = new Map();
export function footprint(seed) {
  if (FOOT.has(seed)) return FOOT.get(seed);
  const W = 22 + q(hh(seed, 1) * 18), D = 8 + q(hh(seed, 2) * 6), hb = 3 + q(hh(seed, 3) * 3);
  const gone = hh(seed, 4) < 0.5 ? -1 : 1;                                   // какой бок осыпался
  const door = q((0.25 + hh(seed, 5) * 0.5) * W);
  const part = hh(seed, 6) > 0.5 ? q((0.35 + hh(seed, 7) * 0.3) * W) : 0;    // перегородка — не у всех
  const draw = (c, X, G) => {
    const x0 = q(X) - (W >> 1), g = q(G), yb = g - D;
    // бока уходят вглубь: целый — до переднего угла, осыпавшийся — на треть
    for (const s of [-1, 1]) {
      const x = s < 0 ? x0 : x0 + W - 3, len = s === gone ? Math.max(3, q(D * 0.35)) : D - 1;
      r(c, K4, x, yb, 3, len); r(c, s < 0 ? L2 : K3, x, yb, 1, len); if (s > 0) r(c, AS, x + 2, yb, 1, len);
      for (let y = 3; y < len; y += 4) r(c, K1, x, yb + y, 3, 1);
      if (s === gone) { r(c, K4, x + (s < 0 ? 1 : -2), yb + len, 3, 1); r(c, K3, x + (s < 0 ? 3 : -3), yb + len + 2, 2, 1); }   // осыпь
    }
    if (part) { r(c, K4, x0 + part, yb, 2, q(D * 0.6)); r(c, L2, x0 + part, yb, 1, q(D * 0.6)); }
    // задняя стена: выше прочих, верх рваный
    for (let i = 0; i < W; i++) {
      const t = hb - (hh(seed, 20 + (i >> 2)) > 0.66 ? 1 : 0) - (hh(seed, 40 + (i >> 3)) > 0.8 ? 1 : 0);
      if (t <= 0) continue;
      r(c, K4, x0 + i, yb - t, 1, t); r(c, L2, x0 + i, yb - t, 1, 1);
    }
    for (let i = 3; i < W - 2; i += 5) r(c, K1, x0 + i + (hh(seed, 60 + i) > 0.5 ? 1 : 0), yb - 2, 1, 2);
    r(c, AS, x0 + W - 1, yb - hb + 1, 1, hb - 1);
    // передняя стена: по сторонам от порога, с прорехами; порог — светлый камень
    for (let i = 0; i < W; i++) {
      if (Math.abs(i - door) < 4 || hh(seed, 80 + (i >> 2)) < 0.34) continue;
      r(c, K4, x0 + i, g - 2, 1, 2); r(c, L2, x0 + i, g - 2, 1, 1);
    }
    r(c, L1, x0 + door - 2, g - 1, 5, 1);
    r(c, K0, x0 + q(W * 0.6), yb + 2, 3, 2); r(c, K3, x0 + q(W * 0.6) + 1, yb + 2, 1, 1);   // очаг: пятно золы
  };
  const K = { name: 'след дома', w: W, h: D + hb, draw };
  FOOT.set(seed, K);
  return K;
}

// ── постамент без обелиска ──
function plinthDraw(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 7, g - 3, 14, 3); r(c, L2, x - 7, g - 3, 14, 1); r(c, AS, x + 6, g - 3, 1, 3);
  r(c, K4, x - 5, g - 7, 10, 4); r(c, L2, x - 5, g - 7, 10, 1); r(c, AS, x + 4, g - 7, 1, 4);
  r(c, L1, x - 2, g - 7, 5, 1); r(c, K1, x - 3, g - 7, 1, 1); r(c, K1, x + 3, g - 7, 1, 1);     // след подошвы: светлый квадрат
  r(c, K1, x - 1, g - 5, 1, 2); r(c, K1, x + 2, g - 2, 1, 2);
}
export const PLINTH = { name: 'постамент без обелиска', w: 14, h: 7, fine: true, draw: plinthDraw };

// ── рядовой дом: сырец, плоская кровля, балки наружу; у эллинов — черепица на каменном цоколе ──
const HOUSE = new Map();
const PLANS = [
  { w: 34, h: 22, build: (P, M) => { P.box(0, 3, 34, 19, M.MUD); P.box(0, 2, 34, 1, M.PLASTER); for (let i = 3; i < 32; i += 5) P.box(i, 6, 1, 1, M.TIMBER); P.box(13, 11, 7, 11, M.DARK); P.box(25, 9, 3, 3, M.DARK); } },
  { w: 26, h: 17, build: (P, M) => { P.box(0, 3, 26, 14, M.MUD); P.box(0, 2, 26, 1, M.PLASTER); for (let i = 2; i < 25; i += 4) P.box(i, 5, 1, 1, M.TIMBER); P.box(4, 8, 6, 9, M.DARK); P.box(16, 7, 2, 3, M.DARK); } },
  { w: 44, h: 26, build: (P, M) => { P.box(0, 3, 28, 23, M.MUD); P.box(0, 2, 28, 1, M.PLASTER); for (let i = 3; i < 26; i += 5) P.box(i, 6, 1, 1, M.TIMBER); P.box(10, 14, 7, 12, M.DARK); P.box(21, 9, 3, 3, M.DARK);
    P.box(28, 12, 16, 14, M.MUD); P.box(28, 11, 16, 1, M.PLASTER); P.box(33, 17, 6, 9, M.DARK); P.box(29, 14, 14, 2, M.THATCH); } },
  { w: 36, h: 20, build: (P, M) => { P.box(0, 6, 36, 11, M.MUD); P.box(0, 17, 36, 3, M.RUBBLE); P.box(0, 2, 36, 4, M.TILE); P.box(15, 9, 6, 11, M.DARK); P.box(5, 9, 3, 3, M.DARK); P.box(27, 9, 3, 3, M.DARK); } },
  { w: 28, h: 19, build: (P, M) => { P.box(0, 4, 20, 15, M.MUD); P.box(0, 3, 20, 1, M.PLASTER); for (let i = 2; i < 19; i += 4) P.box(i, 6, 1, 1, M.TIMBER); P.box(7, 10, 6, 9, M.DARK); P.box(20, 9, 8, 10, M.THATCH); P.box(22, 13, 4, 6, M.DARK); } },
  { w: 40, h: 18, build: (P, M) => { P.box(0, 4, 40, 14, M.MUD); P.box(0, 3, 40, 1, M.PLASTER); for (let i = 3; i < 38; i += 5) P.box(i, 6, 1, 1, M.TIMBER); P.box(6, 9, 6, 9, M.DARK); P.box(26, 9, 6, 9, M.DARK); P.box(17, 8, 3, 3, M.DARK); } },
  { w: 32, h: 22, build: (P, M) => { P.box(0, 8, 32, 11, M.MUD); P.box(0, 19, 32, 3, M.RUBBLE); P.box(0, 3, 32, 5, M.TILE); P.box(4, 11, 6, 11, M.DARK); P.box(20, 11, 4, 3, M.DARK); } },
  { w: 30, h: 24, build: (P, M) => { P.box(0, 10, 30, 14, M.MUD); P.box(0, 9, 30, 1, M.PLASTER); P.box(16, 3, 14, 7, M.MUD); P.box(16, 2, 14, 1, M.PLASTER); for (let i = 2; i < 29; i += 5) P.box(i, 12, 1, 1, M.TIMBER); P.box(5, 15, 6, 9, M.DARK); P.box(21, 5, 3, 3, M.DARK); } },
];
export function mudHouse(v) {
  v = ((v % PLANS.length) + PLANS.length) % PLANS.length;
  if (HOUSE.has(v)) return HOUSE.get(v);
  const p = PLANS[v];
  const K = { name: 'дом из сырца', w: p.w, h: p.h, draw: kitKind(p.w, p.h, p.build), house: true };
  HOUSE.set(v, K);
  return K;
}
