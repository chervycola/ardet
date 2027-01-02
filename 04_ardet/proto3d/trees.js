// ═══════════════════════════════════════
// ДЕРЕВЬЯ В ОБЪЁМЕ — по породам игры (рисунок — render/floraProps.js, раскладка — world/flora.js): тот же ствол
// и та же крона, тех же мер, но дерево можно обойти. Слово автора: «делай остальных жителей и деревья объёмом».
// Меры формы — точки рисунка; в мир дерево встаёт крупнее рисунка (TREE_K), как постройки: в рисунке дуб —
// в рост с небольшим, в объёме ему положено быть деревом. Крона — тёмной массой гранями (свет кладёт по ним
// штрих, контур — только по силуэту кома), ствол — бурым, берёза — костью в чёрных штрихах; мёртвое — углём;
// на севере с третьего кольца — снег по верху (tr.snow). d: 1 — вблизи, полная форма; 0 — вдали, проще.
// Ветер (слово автора 11.12: «делай ветер в деревьях»): как в рисунке игры — ствол стоит, крону ведёт ветер, гибкие
// сильнее; пряди ив гуляют низом. Дерево — одна неподвижная форма, поэтому качает его краска (render.js MODEL_VS):
// у каждой вершины в графе узора лежат основание дерева (x, z), размах пряди (со знаком минус) и вес качания.
// ═══════════════════════════════════════
import { T, hh, BONE, BONE_D, NIGHT } from './inks.js';                                       // краски — из inks.js, а не через models.js: иначе круг ввозов, и вещь городка не может взять звук из roadkit.js

const TAU = Math.PI * 2;
// крона и кора — «бумагой» (тон от 0,28): на свету по ним ложится тёмный штрих по форме, в тени — перекрёстный и ночь;
// темнее — и дерево выходит чёрной вырезкой с контуром, без объёма. Горелое остаётся углём
// и свой малый свет (emis): в тени крона не глохнет в сплошную ночь, а держится густым перекрёстным штрихом
const L = (tone, emis) => ({ ...T(tone), emis });
const FOL = L(0.27, 0.19), FOL_D = L(0.24, 0.15), DRYF = L(0.46, 0.08), BARK = L(0.26, 0.16), COAL = T(0.07), SILV = L(0.5, 0.08), SNOW = T(0.95), PALE = L(0.5, 0.08);

// крона-ком: неровный эллипсоид гранями — одна краска и один номер на весь ком; snow — снег по верхнему поясу
function blob(m, cx, cy, cz, rx, ry, rz, v, ink, d = 1, snow = false) {
  const n = d ? 7 : 5, rings = d ? 4 : 3, id = m.id(), P = [];
  for (let j = 0; j <= rings; j++) {
    const ph = Math.PI * j / rings, sy = Math.cos(ph), sr = Math.sin(ph), row = [];
    for (let k = 0; k < n; k++) {
      const a = TAU * k / n, lump = 1 + 0.16 * Math.sin(3 * a + v * 1.7 + j) + 0.1 * Math.sin(5 * a + v * 2.3) + 0.14 * (hh(k + v * 3, j, 11) - 0.5);
      row.push([cx + Math.cos(a) * rx * sr * lump, cy + ry * sy + ry * 0.12 * sr * (hh(k, j + v, 5) - 0.5), cz + Math.sin(a) * rz * sr * lump]);
    }
    P.push(row);
  }
  const sid = (id % 250) + 1;
  for (let j = 0; j < rings; j++) for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, a = P[j][k], b = P[j][k2], c = P[j + 1][k2], e = P[j + 1][k], o = snow && j === 0 ? { ...SNOW, id: sid } : { ...ink, id };
    if (j === 0) m.tri(a, c, e, o); else if (j === rings - 1) m.tri(a, b, e, o); else m.quad(a, b, c, e, o);
  }
}
// ель: ярусы-юбки один над другим, к верху уже; snow — снег по верху яруса
function tiers(m, y0, h, wMax, v, d, snow, ink) {
  const n = d ? 7 : 5, count = d ? Math.max(3, Math.round((h - y0) / 6)) : 2, step = (h - y0) / count;
  for (let i = 0; i < count; i++) {
    const ya = y0 + i * step, last = i === count - 1, wb = wMax * (1 - i / count) + 0.9, wt = last ? 0 : Math.max(0.5, wMax * (1 - (i + 1) / count) * 0.55), yb = ya + step * (last ? 1 : 1.15);
    m.lathe([[wb, ya], [wt, yb]], n, { ...ink, ph: i * 0.4 + v, id: m.id() });
    if (snow) { const f = 0.45, wm = wb + (wt - wb) * f + 0.25; m.lathe([[wm, ya + (yb - ya) * f], [last ? 0 : wt + 0.25, yb + 0.05]], n, { ...SNOW, ph: i * 0.4 + v, id: m.id() }); }
  }
}
// кипарис и тополь: веретено
function spindle(m, y0, h, wMax, pw, v, d, ink) {
  const steps = d ? 7 : 4, prof = [];
  for (let k = 0; k <= steps; k++) { const t = k / steps; prof.push([k === steps ? 0 : wMax * Math.sin(Math.PI * Math.pow(t, pw)) + 0.3, y0 + (h - y0) * t]); }
  m.lathe(prof, d ? 7 : 5, { ...ink, ph: v, id: m.id() });
}
const dot = (m, x, y, z, r, ink) => m.box(x - r, y - r, z - r, x + r, y + r, z + r, { ...ink, id: m.id() });
// прядь ивы: вершины от s0 до конца — висят от высоты top на длину len (меры рисунка); buildTree даст им размах
let STRANDS = null;
const strand = (m, s0, top, len) => { if (STRANDS) STRANDS.push([s0, m.p.length / 3, top, len]); };

// породы: m — сборщик, v — вариант 0…5, d — подробно ли, snow — снег
const SPEC = {
  oak(m, v, d, snow) {
    const h = 13 + (v % 3);
    m.tube([[0, 0, 0], [0.3, h * 0.5, 0.2], [0, h + 2, 0]], u => 1.7 - 0.5 * u, d ? 6 : 4, BARK);
    if (d) { m.lathe([[3.3, 0], [1.8, 1.9]], 6, { ...BARK, id: m.id() }); m.tube([[-0.5, h - 1, 0], [-4.6, h + 1.6, 0.6]], 0.6, 4, BARK); m.tube([[0.8, h, 0], [5, h + 1.4, -0.8]], 0.6, 4, BARK); }
    blob(m, -4 + (v % 2), h + 7, 0.5, 7, 6, 6, v, FOL, d, snow);
    blob(m, 5, h + 6, -0.8, 6, 5, 5.4, v + 1, FOL, d, snow);
    blob(m, 0, h + 12, 0, 8, 6, 7, v + 2, FOL, d, snow);
    if (d) blob(m, 0.5, h + 7, -4.2, 6, 5, 4.6, v + 3, FOL_D, d, false);
  },
  birch(m, v, d, snow) {
    const h = 26 + (v % 3) * 2, lean = v % 2 ? 1 : -1, pts = [], at = y => lean * y * y / (h * h) * 3;
    for (let k = 0; k <= 5; k++) { const y = (h - 6) * k / 5; pts.push([at(y), y, 0]); }
    m.tube(pts, u => 1.0 - 0.35 * u, d ? 5 : 3, { ...BONE, tone: 0.9 });
    if (d) { const id = m.id(); for (let k = 0; k < 7; k++) { const y = 2 + hh(v, k, 9) * (h - 12), a = hh(v, k, 4) * TAU, r = 1.0 - 0.3 * y / h, x = at(y) + Math.cos(a) * r, z = Math.sin(a) * r; m.box(x - 0.34, y, z - 0.34, x + 0.34, y + 0.9, z + 0.34, { ...NIGHT, id }); } }   // чёрные штрихи по бересте
    const tx = at(h - 6);
    blob(m, tx - 2, h - 6, 0, 5, 6, 4.6, v, FOL, d, snow);
    blob(m, tx + 3, h - 9, 0.6, 4, 5, 4, v + 1, FOL, d, snow);
    if (d) for (let k = 0; k < 4; k++) m.tube([[tx - 4 + k * 3, h - 12 - (k & 1) * 3, 1.5 - k], [tx - 3.7 + k * 3, h - 15.6 - (k & 1) * 3, 1.7 - k]], 0.22, 3, FOL);   // свисающие ветки
  },
  spruce(m, v, d, snow) { const h = 26 + (v % 3) * 3; m.tube([[0, 0, 0], [0, 4, 0]], 1.0, d ? 5 : 3, BARK); tiers(m, 3, h, 7.5, v, d, snow, FOL_D); },
  pine(m, v, d, snow) {
    // сосна востока: кривой ствол, крона плоскими подушками ярусами
    const h = 16 + (v % 3) * 2, pts = [];
    for (let k = 0; k <= 5; k++) { const y = h * k / 5; pts.push([Math.sin(y * 0.22 + v) * 2.2, y, Math.cos(y * 0.17 + v) * 0.8]); }
    m.tube(pts, u => 1.1 - 0.3 * u, d ? 5 : 3, BARK);
    const bx = pts[5][0], bz = pts[5][2];
    blob(m, bx - 4, h + 2, bz, 8, 2.2, 6, v, FOL, d, snow); blob(m, bx + 6, h - 4, bz + 1, 6, 2, 4.6, v + 1, FOL, d, snow); blob(m, bx - 1, h + 6, bz - 0.5, 5, 2, 4, v + 2, FOL, d, snow);
    if (d) m.tube([pts[3], [bx + 5, h - 4.6, bz + 1]], 0.45, 3, BARK);
  },
  cypress(m, v, d) { const h = 24 + (v % 3) * 3; m.tube([[0, 0, 0], [0, 3, 0]], 0.6, 3, BARK); spindle(m, 2, h, 3.4, 0.75, v, d, FOL_D); },
  poplar(m, v, d) { const h = 34 + (v % 3) * 2; m.tube([[0, 0, 0], [0, 6, 0]], 0.6, 3, BARK); spindle(m, 4, h, 3.6, 0.6, v, d, FOL); },
  palm(m, v, d, snow, bare) {
    const h = 22 + (v % 3) * 3, lean = (v % 2 ? 1 : -1) * (2 + v % 3), pts = [], at = y => lean * (y / h) ** 2 * 2;
    for (let k = 0; k <= 6; k++) { const y = h * k / 6; pts.push([at(y), y, 0]); }
    m.tube(pts, u => 1.15 - 0.25 * u, d ? 6 : 4, T(0.26));
    if (d) { const id = m.id(); for (let y = 1.5; y < h; y += 3) m.push().move(at(y), y, 0).lathe([[1.28 - 0.25 * y / h, 0], [1.28 - 0.25 * y / h, 0.5]], 6, { ...T(0.5), id, smooth: true }).pop(); }   // ствол кольцами
    if (bare) return;                                                            // обгорела: один гнутый ствол
    const tx = at(h), leaves = [[-9, -2], [-7, -5], [-3, -7], [3, -7], [7, -5], [9, -2], [-5, 1], [5, 1]], n = d ? 4 : 2;
    leaves.forEach(([lx, ly], i) => {                                            // листья веером: дугой вверх и вниз
      const az = i / leaves.length * TAU + v, pp = [];
      for (let k = 0; k <= n; k++) { const t = k / n, r = Math.abs(lx) * t * 1.05 + 0.3; pp.push([tx + Math.cos(az) * r, h - (ly * t + 5 * t * t) * 0.9, Math.sin(az) * r]); }
      m.tube(pp, u => 1.3 - 1.0 * u, 3, { ...FOL, flat: 0.3 });
    });
    dot(m, tx, h - 0.6, 0, 0.9, BARK);
  },
  olive(m, v, d, snow) {
    // олива: низкая, ствол перекручен надвое, крона серебром — плоско
    m.tube([[-1.6, 0, 0], [-0.6, 3, 0.6], [-1.4, 6.4, 0]], 0.95, d ? 5 : 3, BARK); m.tube([[1.4, 0, 0.3], [0.6, 3.4, -0.5], [1.8, 7.2, 0]], 0.95, d ? 5 : 3, BARK);
    blob(m, -3, 10, 0, 6, 3, 5, v, SILV, d, snow); blob(m, 4, 11, -0.6, 5, 3, 4.4, v + 1, SILV, d, snow);
  },
  bamboo(m, v, d) {
    const n = 4 + (v % 3);
    for (let k = 0; k < n; k++) {
      const bx = -6 + k * 12 / n + (k & 1), h = 20 + hh(v, k, 3) * 12, bend = (hh(v, k, 5) - 0.5) * 3, bz = (hh(v, k, 8) - 0.5) * 5;
      m.tube([[bx, 0, bz], [bx + bend * 0.25, h * 0.5, bz], [bx + bend, h, bz + bend * 0.3]], 0.42, 3, k % 2 ? PALE : FOL);
      if (d) for (let y = h * 0.5; y < h; y += 4) { const s = k % 2 ? 1 : -1, px = bx + bend * (y / h) ** 2; m.tri([px, y, bz], [px + s * 2.6, y + 1.6, bz + 0.6], [px + s * 1.2, y + 0.2, bz - 0.4], { ...FOL, id: m.id() }); }   // листья наискось
    }
  },
  willow(m, v, d, snow) {
    m.tube([[0, 0, 0], [0.4, 5, 0], [0, 10, 0]], u => 1.7 - 0.4 * u, d ? 6 : 4, BARK);
    blob(m, 0, 16, 0, 10, 6, 9, v, FOL, d, snow);
    const n = d ? 12 : 4;                                                        // плакучие пряди до земли: тонкие — контур делает из них светлую нить
    for (let k = 0; k < n; k++) { const a = k / n * TAU + v, len = 6 + hh(v, k, 7) * 7, x = Math.cos(a) * 8.6, z = Math.sin(a) * 7.8, s0 = m.p.length / 3; m.tube([[x, 13.5, z], [x * 1.04, 13.5 - len, z * 1.04]], 0.17, 3, FOL); strand(m, s0, 13.5, len); }
  },
  weeper(m, v, d, snow) {
    // плакучая ива у Тёплого озера: ствол с развилкой, широкий низкий купол, пряди до воды
    const lean = v % 2 ? 1 : -1;
    m.tube([[0, 0, 0], [lean * 0.5, 8, 0], [lean * 1.8, 16, 0]], u => 1.8 - 0.5 * u, d ? 6 : 4, BARK);
    m.tube([[lean * 1.8, 15, 0], [-7, 20.5, 1]], 0.7, 4, BARK); m.tube([[lean * 1.8, 15, 0], [8.5, 20, -1]], 0.7, 4, BARK);
    blob(m, -9, 22, 0.6, 8, 4, 7, v, FOL, d, snow); blob(m, 9, 22, -0.6, 8, 4, 7, v + 1, FOL, d, snow); blob(m, 0, 26, 0, 14, 5, 11, v + 2, FOL, d, snow);
    const n = d ? 16 : 5;
    for (let k = 0; k < n; k++) { const a = k / n * TAU + v * 0.7, x = Math.cos(a) * 13.5, z = Math.sin(a) * 10.5, len = 12 + hh(v, k, 4) * 8, s0 = m.p.length / 3; m.tube([[x, 22.5, z], [x * 1.03, 22.5 - len * 0.5, z * 1.03], [x * 1.02, 22.5 - len, z * 1.02]], 0.16, 3, k % 3 ? FOL_D : FOL); strand(m, s0, 22.5, len); }
  },
  fruit(m, v, d, snow) {
    m.tube([[0.5, 0, 0], [0.8, 6.5, 0]], 0.9, d ? 5 : 3, BARK);
    blob(m, 1, 10, 0, 6, 4, 5.4, v, FOL, d, snow);
    if (d) for (let k = 0; k < 5; k++) { const a = hh(v, k, 1) * TAU, e = hh(v, k, 2) * 1.6 - 0.4; dot(m, 1 + Math.cos(a) * 5.7 * Math.cos(e), 10 + Math.sin(e) * 3.7, Math.sin(a) * 5.1 * Math.cos(e), 0.45, BONE); }   // цвет или плоды — костью
  },
  street(m, v, d, snow) {
    if (d) { const id = m.id(); for (const [x0, z0, x1, z1] of [[-3.5, -3.5, 3.5, -2.9], [-3.5, 2.9, 3.5, 3.5], [-3.5, -2.9, -2.9, 2.9], [2.9, -2.9, 3.5, 2.9]]) m.box(x0, 0, z0, x1, 0.7, z1, T(0.45, { id })); m.tube([[2.2, 0, 0.6], [1.6, 9, 0.2]], 0.3, 3, T(0.3)); }   // решётка и кол-подпорка
    m.tube([[0, 0, 0], [0.2, 10.5, 0]], 0.6, d ? 5 : 3, BARK);
    blob(m, 0, 15, 0, 5, 5, 4.6, v, FOL, d, snow);
  },
  dead(m, v, d, snow) {
    // мёртвое: ствол углём, сучья врозь, обломанная верхушка
    const h = 18 + (v % 3) * 3;
    m.tube([[0, 0, 0], [0.3, h * 0.5, 0], [-0.2, h, 0.2]], u => 1.2 - 0.45 * u, d ? 5 : 3, COAL);
    if (d) m.lathe([[2.4, 0], [1.2, 2]], 5, { ...COAL, id: m.id() });
    [[0.55, 6, 4], [0.45, 5, 5], [0.8, 4, 3], [0.72, 4, 2]].forEach(([f, len, up], k) => { const a = k * 1.9 + v, y0 = h * f; m.tube([[0, y0, 0], [Math.cos(a) * len * 0.5, y0 + up * 0.35, Math.sin(a) * len * 0.5], [Math.cos(a) * len, y0 + up, Math.sin(a) * len]], u => 0.5 - 0.3 * u, 3, COAL); });
    if (d) m.tri([-0.6, h, 0], [0.5, h, 0.3], [0.1, h + 2.2, 0], { ...COAL, id: m.id() });
    if (snow) m.box(-0.8, h, -0.6, 0.8, h + 0.5, 0.8, { ...SNOW, id: m.id() });
  },
  deadspruce(m, v, d) {
    // сухая ель: тонкий ствол, ветки-огрызки свисают, к верху короче; кое-где обломаны
    const h = 26 + (v % 3) * 3;
    m.tube([[0, 0, 0], [0.2, h * 0.6, 0], [0, h, 0]], u => 0.85 - 0.6 * u, d ? 4 : 3, COAL);
    let i = 0;
    for (let y = 6; y < h - 1; y += d ? 2.5 : 6) {
      const len = Math.max(1, (h - y) / h * 6 * (0.6 + 0.4 * hh(v, y | 0, 3)));
      for (const s of [0, 1, 2]) { if (hh(v + s, y | 0, 5) < 0.28) { i++; continue; } const a = i++ * 2.4 + v; m.tube([[0, y, 0], [Math.cos(a) * len, y - len * 0.5, Math.sin(a) * len]], 0.2, 3, COAL); }
    }
  },
  snag(m, v, d) {
    // обломанный ствол: зубчатый слом, светлая щепа, сучок, корни
    const h = 10 + (v % 3) * 3;
    m.tube([[0, 0, 0], [0.2, h, 0]], u => 1.6 - 0.3 * u, d ? 6 : 4, BARK);
    m.lathe([[3.2, 0], [1.6, 2]], 6, { ...COAL, id: m.id() });
    const id = m.id();
    for (let k = 0; k < 4; k++) { const a = k * 1.7 + v; m.tri([Math.cos(a) * 1.2 + 0.2, h - 0.2, Math.sin(a) * 1.2], [Math.cos(a + 1.3) * 1.2 + 0.2, h - 0.2, Math.sin(a + 1.3) * 1.2], [Math.cos(a + 0.6) * 0.8 + 0.2, h + 1.2 + hh(v, k, 2) * 2, Math.sin(a + 0.6) * 0.8], k ? { ...BARK, id } : { ...BONE_D, id }); }
    m.tube([[1.2, h * 0.6, 0], [3.2, h * 0.6 + 0.6, 0.4]], 0.35, 3, COAL);
  },
  log(m, v, d) {
    // бурелом: ствол лёжа; на одном конце — вывороченный корень диском; сучья торчат; мох по низу
    const L = 22 + (v % 3) * 3, s = v % 2 ? 1 : -1;
    m.tube([[-L / 2, 2, 0], [0, 2.1, 0.3], [L / 2, 2, 0]], 1.7, d ? 6 : 4, { ...BARK, cap: true });
    m.push().move(s * L / 2, 2.6, 0).rotZ(Math.PI / 2).lathe([[4.6, -0.6], [4.6, 0.6]], 7, { ...T(0.12), cap: 'ud', id: m.id() }).pop();
    for (let k = 0; k < 3; k++) { const x = -L / 2 + 4 + hh(v, k, 7) * (L - 9); m.tube([[x, 3.2, 0], [x + s * 0.8, 6.4, 0.6 * (k - 1)]], 0.3, 3, COAL); }
    if (d) { const id = m.id(); for (const x of [-L / 2 + 3, L / 2 - 9]) m.box(x, 0.2, 1.4, x + 4, 1.4, 1.9, T(0.25, { id })); }
  },
  stump(m, v) {
    m.lathe([[3.6, 0], [3.0, 1.2], [2.9, 4]], 7, { ...BARK, id: m.id() });
    m.poly(m.ring(7, 4, 2.9, 2.9), { ...BONE_D, id: m.id() }); m.poly(m.ring(6, 4.04, 1.1, 1.1), { ...T(0.4), id: m.id() });   // спил светлый, сердцевина
  },
  bush(m, v, d, snow) { blob(m, 0, 3.4, 0, 5, 3.2, 4.4, v, v % 2 ? FOL : DRYF, d, snow); },
  reed(m, v, d) {
    // камыш: 4–6 стеблей, у двух — початки
    const n = 4 + (v % 3);
    for (let k = 0; k < n; k++) {
      const h = 7 + hh(v, k, 3) * 6, bx = -3 + k * 6 / n, bz = (hh(v, k, 6) - 0.5) * 4, bend = (hh(v, k, 2) - 0.3) * 2;
      m.tube([[bx, 0, bz], [bx + bend * 0.3, h * 0.6, bz], [bx + bend, h, bz]], 0.22, 3, k % 2 ? FOL : PALE);
      if (k === 1 || k === n - 2) m.tube([[bx + bend, h, bz], [bx + bend, h + 2.6, bz]], 0.45, 3, { ...BARK, cap: true });
    }
  },
  deadreed(m, v, d) {
    // мёртвый камыш: сухие стебли, иные переломлены и свисают
    const n = 5 + (v % 3);
    for (let k = 0; k < n; k++) {
      const h = 7 + hh(v, k, 3) * 7, bx = -4 + k * 8 / n, bz = (hh(v, k, 6) - 0.5) * 4, lean = hh(v, k, 5) < 0.5 ? -1 : 1, brk = hh(v, k, 7) < 0.35 ? h * (0.45 + 0.25 * hh(v, k, 9)) : 0, ink = k % 2 ? BARK : T(0.5);
      if (brk) { m.tube([[bx, 0, bz], [bx, brk, bz]], 0.2, 3, ink); m.tube([[bx, brk, bz], [bx + lean * Math.min(4, h - brk), brk - 1.6, bz + 0.4]], 0.18, 3, ink); }
      else m.tube([[bx, 0, bz], [bx + lean * 0.3, h * 0.6, bz], [bx + lean, h, bz]], 0.2, 3, ink);
    }
  },
};

// во сколько раз дерево в мире крупнее рисунка: дерево — в три с половиной раза (дуб выходит в пять ростов странника),
// то, что от дерева осталось, и кусты — в два с половиной, камыш — в два с небольшим
export const TREE_K = 3.5;
const LOW_K = { stump: 2.5, bush: 2.5, log: 2.5, snag: 2.8, reed: 2.2, deadreed: 2.2 };
export const treeScale = sp => LOW_K[sp] ?? TREE_K;
export const TREE_SPECIES = Object.keys(SPEC);
// мелочь, которой издали не видно: в дальнем круге не ставится
export const TREE_SMALL = new Set(['stump', 'bush', 'log', 'snag', 'reed', 'deadreed']);
// ствол, в который упирается идущий (радиус в мерах мира); куст, камыш и бурелом — не преграда
const TRUNK = { oak: 1.7, birch: 1.0, spruce: 1.0, pine: 1.1, cypress: 1.2, poplar: 1.2, palm: 1.15, olive: 2.2, bamboo: 0, willow: 1.7, weeper: 1.8, fruit: 0.9, street: 0.8, dead: 1.2, deadspruce: 0.85, snag: 1.6, stump: 3.2 };
export const treeFoot = tr => (TRUNK[tr.sp] || 0) * treeScale(tr.sp);

// гибкость пород — числа рисунка игры (render/floraProps.js FLEX): ствол стоит, крону ведёт ветер, гибкие сильнее;
// камыш в игре гнётся своей строкой, чуть сильнее кроны, — здесь он в той же таблице
export const FLEX = { weeper: 0.55, oak: 0.25, birch: 0.6, spruce: 0.2, pine: 0.35, cypress: 0.3, palm: 0.55, olive: 0.2, bamboo: 0.9, willow: 0.5, poplar: 0.45, fruit: 0.3, street: 0.3, dead: 0.05, stump: 0, bush: 0.25, deadspruce: 0.04, snag: 0, log: 0, deadreed: 0.5, reed: 1.1 };
// размах в объёме: в рисунке крона ходит на точку-другую при росте в тридцать — в объёме дерево крупнее (своя мера k)
// и качается во столько же раз шире; сверх того — ещё в SWAY раз, иначе издали ветра не видно
export const SWAY = 3.5;
// вес качания по высоте (0 — у земли, 1 — у макушки): ствол почти стоит, крона идёт вся, макушка — дальше
export const swayAt = t => Math.pow(Math.max(0, Math.min(1, t)), 1.6);

// дерево в начале осей: tr — запись игры { sp, x, gy, v, snow }; поворот — свой у каждого (по месту).
// Графа узора вершин дерева (узора на деревьях нет): [основание x, основание z, −размах пряди, вес качания] — в мерах
// сцены на единицу «точки рисунка»; читает её краска (render.js MODEL_VS), ветер — общий, из игры
export function buildTree(m, tr, d = 1) {
  const sp = SPEC[tr.sp] ? tr.sp : 'bush', k = treeScale(sp), v0 = m.p.length / 3;
  m.push().rotY(hh(Math.round(tr.x), Math.round(tr.gy), 7) * TAU).scale(k);
  const px = m.M[9], by = m.M[10], pz = m.M[11];
  STRANDS = [];
  SPEC[sp](m, tr.v | 0, d, !!tr.snow, !!tr.bare);
  m.pop();
  const strands = STRANDS, flex = FLEX[sp] || 0, v1 = m.p.length / 3; m.hang = strands.map(([a, b, top]) => [a, b, top * k]);   // плети этого дерева: с какой высоты висят (костёр: main.js plant)
  STRANDS = null;
  if (flex > 0) {
    let H = 1;
    for (let i = v0; i < v1; i++) H = Math.max(H, (m.p[i * 3 + 1] - by) / k);
    const w = yl => flex * k * SWAY * swayAt(yl / H);
    for (let i = v0; i < v1; i++) { const q = i * 4; m.q[q] = px; m.q[q + 1] = pz; m.q[q + 2] = 0; m.q[q + 3] = w((m.p[i * 3 + 1] - by) / k); }
    // прядь едет вместе с куполом (вес — по высоте её верха) и гуляет низом: размах растёт к концу квадратом
    for (const [s0, s1, top, len] of strands) for (let i = s0; i < s1; i++) {
      const t = Math.max(0, Math.min(1, (top - (m.p[i * 3 + 1] - by) / k) / len));
      m.q[i * 4 + 2] = -k * t * t; m.q[i * 4 + 3] = w(top);
    }
  }
  return m;
}

// что остаётся от дерева за огнём (burn.js): крупное — голым остовом, хвойное — сухой елью, сухостой — обломком; кусты, камыш, пни и бурелом — дотла (null)
const CHARRED = { spruce: 'deadspruce', pine: 'deadspruce', cypress: 'deadspruce', dead: 'snag', deadspruce: 'snag', snag: 'snag', stump: null, bush: null, log: null, reed: null, deadreed: null, bamboo: null };
export const charredOf = tr => { if (tr.sp === 'palm') return { ...tr, bare: true }; const sp = tr.sp in CHARRED ? CHARRED[tr.sp] : 'dead'; return sp ? { ...tr, sp, snow: false } : null; };
