// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Две мухи (север 8). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Рейкьявик, конец августа 1972 года: искали, чем воздействуют на чемпиона мира, — просветили оба кресла, разобрали свет. В огромном светильнике над доской, в котором
//   девяносто восемь матовых пластин, нашли двух мёртвых мух.
//   Ящик — 14 × 7 пластин. Мухи сидят внутри, у самых ламп, поэтому тень каждой — с собаку. Взошёл на помост — обе лежат кверху лапками; сменяется это, пока на
//   стекло не смотрят, а если смотрят — лампы моргнут. Отошёл и подождал — ходят опять.
//   На доске первая партия, 11 июля, после 30.g3: чёрный слон взял на h2 и не выйдет.
// Оси помоста: +z — к дороге, +x — вправо для сидящего в зале; начало — середина помоста, земля под ней.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound, hit } from './roadkit.js';
import { RUN as MICE, mouse, mouseStep, KEY as MOUSE } from './way3_mouse.js';                                  // третья тень, один раз за игру

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export const AT = [12632, 2700], YAW = 0.62, ST = { W: 47, D: 37, F: 13 };                                  // W, D — полуширина и полуглубина помоста, F — пол
// ящик: W × H — стекло, Y — середина над полом, TILT — насколько стекло опущено от стены к полу; NX × NY — пластины
export const BOX = { W: 91, H: 45.5, Y: 62, Z: -9, TILT: 0.62, T: 9, NX: 14, NY: 7 };
const CS = Math.cos(YAW), SN = Math.sin(YAW);
export const onStage = (x, z) => [x * CS - z * SN, x * SN + z * CS], offStage = (a, b) => [a * CS + b * SN, -a * SN + b * CS];          // мир ↔ помост
const STEPS = 4, SW = 13, SD = 6.5;                                                                          // ступени к дороге
export function stageFloor(x, z) { const [a, b] = onStage(x, z); if (Math.abs(a) <= ST.W && Math.abs(b) <= ST.D) return ST.F; if (Math.abs(a) <= SW && b > ST.D && b < ST.D + STEPS * SD) return ST.F * (1 - (Math.floor((b - ST.D) / SD) + 1) / (STEPS + 1)); return undefined; }
const base = (m, f) => { m.push().rotY(YAW); f(); m.pop(); };
// оси стекла: x — вправо, y — вверх по стеклу, z — наружу, к залу и вниз
const pane = (m, f) => { m.push().rotY(YAW).move(0, ST.F + BOX.Y, BOX.Z).rotX(BOX.TILT); f(); m.pop(); };

// ── помост ──
function stage(m, g) {
  base(m, () => {
    const G = (a, b) => g(...offStage(a, b)), { W, D, F } = ST;
    // ковёр во весь помост, с каймой; свешивается через край
    m.box(-W, F - 1.6, -D, W, F, D, { ...T(0.2), skip: 'u' });
    m.quad([-W, F, D], [W, F, D], [W, F, -D], [-W, F, -D], T(0.5)); const k = { ...T(0.85), id: m.id() }; for (const [x0, x1, z0, z1] of [[-W + 3, W - 3, D - 4.4, D - 3], [-W + 3, W - 3, -D + 3, -D + 4.4], [-W + 3, -W + 4.4, -D + 4.4, D - 4.4], [W - 4.4, W - 3, -D + 4.4, D - 4.4]]) m.quad([x0, F + 0.06, z1], [x1, F + 0.06, z1], [x1, F + 0.06, z0], [x0, F + 0.06, z0], k);
    // ноги и косые; спереди — драпировка складками
    for (const x of [-W + 2, -W / 3, W / 3, W - 2]) for (const z of [-D + 2, 0]) m.box(x - 1, Math.min(G(x, z), F) - 4, z - 1, x + 1, F - 1.6, z + 1, T(0.3));
    for (const s of [-1, 1]) { const n = 13, id = m.id(); for (let k = 0; k < n; k++) { const x0 = s * mix(SW, W, k / n), x1 = s * mix(SW, W, (k + 1) / n), z0 = D + (k % 2 ? 0.9 : 0), z1 = D + (k % 2 ? 0 : 0.9), A = [x0, G(x0, D) - 1, z0], B = [x1, G(x1, D) - 1, z1], C1 = [x1, F, z1], D1 = [x0, F, z0]; m.quad(...(s > 0 ? [A, B, C1, D1] : [B, A, D1, C1]), T(k % 2 ? 0.34 : 0.2, { id })); } }
    for (const s of [-1, 1]) { const n = 16, id = m.id(); for (let k = 0; k < n; k++) { const z0 = mix(-D, D, k / n), z1 = mix(-D, D, (k + 1) / n), x0 = s * (W + (k % 2 ? 0.9 : 0)), x1 = s * (W + (k % 2 ? 0 : 0.9)), A = [x0, G(x0, z0) - 1, z0], B = [x1, G(x1, z1) - 1, z1], C1 = [x1, F, z1], D1 = [x0, F, z0]; m.quad(...(s > 0 ? [B, A, D1, C1] : [A, B, C1, D1]), T(k % 2 ? 0.34 : 0.2, { id })); } }
    for (let k = 0; k < STEPS; k++) { const y = F * (1 - (k + 1) / (STEPS + 1)), z = D + k * SD; m.box(-SW, Math.min(y, G(0, z + SD)) - 5, z, SW, y, z + SD, T(0.55)); m.box(-SW, y - 0.9, z + SD, SW, y, z + SD + 0.5, T(0.25)); }
    rails(m, G);
  });
}
// перила помоста: стойки, поручень и нижняя труба — по всему краю, кроме лесенки, и вниз вдоль неё: где они стоят, там странник и упирается. IN — на сколько от края
const RAIL = { H: 11, IN: 1.1, STEP: 11.5 };
function rails(m, G) {
  const { W, D, F } = ST, w = W - RAIL.IN, d = D - RAIL.IN, e = SW + 0.6, { H } = RAIL, o = { ...T(0.14), id: m.id() }, low = { ...T(0.14), id: m.id() }, L = STEPS * SD;
  for (const s of [-1, 1]) { const P = [[s * e, d], [s * w, d], [s * w, -d], [0, -d]]; m.tube([...P.slice(0, 3).map(([x, z]) => [x, F + H, z]), [0, F + H, -d]], 0.46, 6, { ...o, cap: true }); m.tube(P.map(([x, z]) => [x, F + H * 0.52, z]), 0.28, 5, low);
    P.slice(0, 3).forEach(([x, z], i) => { const [x1, z1] = P[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x, z1 - z) / RAIL.STEP)); for (let k = i ? 1 : 0; k <= n; k++) { if (i === 2 && k === n && s > 0) continue; const X = mix(x, x1, k / n), Z = mix(z, z1, k / n); m.box(X - 0.42, F, Z - 0.42, X + 0.42, F + H, Z + 0.42, { ...o, skip: 'ud' }); } });
    // вдоль ступеней — вниз до земли
    const z1 = D + L - 1, y1 = Math.max(G(s * e, z1), F / (STEPS + 1)); m.tube([[s * e, F + H, d], [s * e, F + H, D + 1], [s * e, y1 + H - 1, z1], [s * e, y1 + H - 1.6, z1 + 1.6]], 0.46, 6, { ...o, cap: true }); m.box(s * e - 0.42, G(s * e, z1) - 3, z1 - 0.42, s * e + 0.42, y1 + H - 1, z1 + 0.42, { ...o, skip: 'ud' }); }
}
// ── стол, доска, кресла ── меры настоящие: стол 1,5 м
const TBL = { H: 10.4, W: 11.5, D: 8, S: 1.32 };                                                              // S — клетка
// позиция после 30.g3 — FEN 5k2/pp4pp/4pp2/1P6/8/P2KP1P1/5P1b/2B5: [буква 0…7, ряд 1…8, фигура, белая ли]
export const FEN = '5k2/pp4pp/4pp2/1P6/8/P2KP1P1/5P1b/2B5';
export const PIECES = FEN.split('/').flatMap((row, i) => { let f = 0; const L = []; for (const c of row) if (/\d/.test(c)) f += +c; else L.push([f++, 8 - i, c.toLowerCase(), c !== c.toLowerCase()]); return L; });
function piece(m, kind, white) {
  const o = { ...(white ? BONE : NIGHT), id: m.id() }, lat = P => m.lathe(P, 9, { smooth: true, cap: 'u', ...o });
  if (kind === 'p') { lat([[0.4, 0], [0.4, 0.16], [0.2, 0.36], [0.14, 0.8], [0.3, 0.9]]); m.lathe([[0.12, 0.88], [0.27, 1.04], [0.27, 1.24], [0.02, 1.42]], 8, { smooth: true, ...o }); }
  else if (kind === 'b') { lat([[0.46, 0], [0.46, 0.2], [0.24, 0.45], [0.16, 1.3], [0.36, 1.42]]); m.lathe([[0.14, 1.4], [0.33, 1.68], [0.26, 1.98], [0.06, 2.24], [0.1, 2.34], [0.02, 2.44]], 8, { smooth: true, ...o }); m.push().move(0.17, 1.98, 0.17).rotZ(-0.6); m.box(-0.3, -0.05, -0.32, 0.3, 0.05, 0.32, white ? NIGHT : BONE); m.pop(); }   // прорезь митры
  else { lat([[0.5, 0], [0.5, 0.22], [0.27, 0.5], [0.19, 1.6], [0.42, 1.74]]); m.lathe([[0.2, 1.7], [0.42, 2.3], [0.3, 2.46]], 9, { smooth: true, cap: 'u', ...o }); m.box(-0.08, 2.4, -0.08, 0.08, 3.1, 0.08, o); m.box(-0.26, 2.68, -0.08, 0.26, 2.86, 0.08, o); }   // крест
}
function table(m) {
  const { H, W, D, S } = TBL, R = 2.4, ring = (y, k) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], q) => [0, 1, 2, 3].map(j => { const a = (q + j / 3) * Math.PI / 2; return [sx * (W - R) + Math.cos(a) * R * k + 0, y, sz * (D - R) + Math.sin(a) * R * k]; }));
  // столешница со скруглёнными углами, тяжёлое подстолье на двух щеках
  const up = ring(H, 1).reverse(), dn = ring(H - 1.5, 1).reverse(), id = m.id(); m.poly(up, T(0.2)); m.poly([...dn].reverse(), T(0.12)); up.forEach((p, k) => { const j = (k + 1) % up.length; m.quad(dn[k], dn[j], up[j], up[k], T(0.36, { id })); });
  for (const s of [-1, 1]) { m.box(s * 7.6 - 0.9, 0, -5.6, s * 7.6 + 0.9, H - 1.5, 5.6, T(0.24)); m.box(s * 7.6 - 1.4, 0, -6.6, s * 7.6 + 1.4, 1.1, 6.6, T(0.18)); } m.box(-6.7, 3.2, -0.8, 6.7, 5, 0.8, T(0.2));
  // доска: белые — слева от зрителя, у них a1 — чёрная слева
  const half = S * 4, y = H + 0.42, P = (f, r) => [-half + (r - 0.5) * S, (f + 0.5) * S - half];                // вертикаль f — вдоль z, ряд — вдоль x
  m.box(-half - 0.7, H, -half - 0.7, half + 0.7, y - 0.04, half + 0.7, T(0.3)); const b = { ...NIGHT, id: m.id() }, w = { ...BONE, id: m.id() };
  for (let f = 0; f < 8; f++) for (let r = 1; r <= 8; r++) { const [x, z] = P(f, r), h = S / 2; m.quad([x - h, y, z + h], [x + h, y, z + h], [x + h, y, z - h], [x - h, y, z - h], (f + r) % 2 ? b : w); }
  for (const [f, r, k, wh] of PIECES) { const [x, z] = P(f, r); m.push().move(x, y + 0.02, z).rotY(wh ? Math.PI / 2 : -Math.PI / 2); piece(m, k, wh); m.pop(); }
}
// кресло на ножке: крестовина, сиденье и спинка валиками, подлокотники. Оба — одно и то же
function chair(m) {
  for (let k = 0; k < 4; k++) { m.push().rotY(k * Math.PI / 2 + 0.4); m.taper(-0.6, 0, 0.6, 5.2, 0.7, -0.45, 0, 0.45, 4.9, 1.7, T(0.7)); m.box(-0.5, 0, 4.2, 0.5, 0.8, 5.2, NIGHT); m.pop(); }
  m.lathe([[0.75, 1.2], [0.75, 5.2]], 8, { smooth: true, ...T(0.75) }); m.box(-3.4, 5, -3, 3.4, 5.6, 3, T(0.4));
  const roll_ = (y, z, r, w) => { m.push().move(0, y, z).rotZ(Math.PI / 2); m.lathe([[r * 0.6, -w], [r, -w + 0.5], [r, w - 0.5], [r * 0.6, w]], 10, { smooth: true, cap: 'ud', ...T(0.13) }); m.pop(); };
  for (let k = 0; k < 4; k++) roll_(6.5, -2.9 + k * 2, 1.12, 3.9); for (let k = 0; k < 4; k++) roll_(8.4 + k * 1.9, -4.1 - k * 0.38, 1.12, 3.9);
  for (const s of [-1, 1]) { m.tube([[s * 4, 6, 2.4], [s * 4.5, 9.4, 2.6], [s * 4.5, 9.8, -1], [s * 4.1, 9.4, -4.4]], 0.34, 5, T(0.75)); m.box(s * 4.5 - 0.6, 9.7, -2.2, s * 4.5 + 0.6, 10.4, 2.6, T(0.13)); }
}
function set(m) { base(m, () => { m.push().move(0, ST.F, 6); table(m); m.pop(); for (const [x, z, a] of [[-24, 8, -2.3], [23, 2, 2.0]]) { m.push().move(x, ST.F, z).rotY(a); chair(m); m.pop(); } }); }

// ── ящик ── кожух, решётка пластин, две решётчатые мачты, балка и тросы. broken — после огня: стекла нет, в нижнем углу один осколок
function mast(m, x, z, y0, y1) { const r = 2, o = T(0.4); for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) m.box(x + a - 0.35, y0, z + b - 0.35, x + a + 0.35, y1, z + b + 0.35, o); const n = Math.max(3, Math.round((y1 - y0) / 8)), id = m.id(); for (let k = 0; k < n; k++) { const u = y0 + (y1 - y0) * k / n, w = y0 + (y1 - y0) * (k + 1) / n, s = k % 2 ? 1 : -1; for (const q of [-r, r]) { m.tube([[x - r * s, u, z + q], [x + r * s, w, z + q]], 0.22, 3, { ...o, id }); m.tube([[x + q, u, z - r * s], [x + q, w, z + r * s]], 0.22, 3, { ...o, id }); } } }
function rig(m, g, broken) {
  const { W, H, Y, Z, T: th, NX, NY } = BOX, top = ST.F + Y + 34, MX = W / 2 + 7;
  base(m, () => { for (const s of [-1, 1]) { const y = g(...offStage(s * MX, Z)); m.box(s * MX - 5, y - 6, Z - 5, s * MX + 5, y + 1.6, Z + 5, T(0.55)); mast(m, s * MX, Z, y + 1, top); m.tube([[s * MX, top - 8, Z], [s * MX, g(...offStage(s * MX, Z - 34)), Z - 34]], 0.4, 4, T(0.3)); }
    m.box(-MX - 3, top - 1.4, Z - 1.4, MX + 3, top + 1.4, Z + 1.4, T(0.34)); m.box(-MX - 3, top - 6, Z - 0.8, MX + 3, top - 4.6, Z + 0.8, T(0.34)); { const id = m.id(); for (let k = 0; k < 16; k++) { const a = mix(-MX, MX, k / 16), b = mix(-MX, MX, (k + 1) / 16); m.tube([[a, k % 2 ? top : top - 5, Z], [b, k % 2 ? top - 5 : top, Z]], 0.3, 3, { ...T(0.34), id }); } }
    // тросы: к верхней кромке ящика спереди и к нижней сзади
    const c = Math.cos(BOX.TILT), s = Math.sin(BOX.TILT), at = (y, z) => [ST.F + Y + y * c - z * s, Z + y * s + z * c]; for (const x of [-W * 0.36, W * 0.36]) for (const y of [H / 2, -H / 2]) { const [yy, zz] = at(y, -th); m.tube([[x, top, Z], [x, yy, zz]], 0.26, 4, T(0.5)); } });
  pane(m, () => {
    const w = W / 2 + 1.6, h = H / 2 + 1.6;
    // кожух: неглубокая усечённая крышка сзади, борт вокруг стекла
    const B = [[-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0]], K = [[-w + 5, -h + 5, -th], [w - 5, -h + 5, -th], [w - 5, h - 5, -th], [-w + 5, h - 5, -th]];
    if (!broken) { for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; m.quad(B[j], B[k], K[k], K[j], T(0.26)); } m.quad(K[1], K[0], K[3], K[2], T(0.36)); const a = w - 5, b = h - 5, id = m.id(), o = { ...T(0.2), id }, bar = { tone: 0.2, code: C.GROUND, emis: 0.36, id }; for (let k = 1; k < NX; k++) { const x = -a + 2 * a * k / NX; m.box(x - 0.2, -b, -th - 0.8, x + 0.2, b, -th - 0.3, { ...bar, skip: 'udf' }); } for (let k = 1; k < NY; k++) { const y = -b + 2 * b * k / NY; m.box(-a, y - 0.2, -th - 0.8, a, y + 0.2, -th - 0.3, { ...bar, skip: 'lrf' }); } for (const s of [-1, 1]) { m.box(-a, s * b - 0.5, -th - 0.9, a, s * b + 0.5, -th, o); m.box(s * a - 0.5, -b, -th - 0.9, s * a + 0.5, b, -th, o); } }
    else { const id = m.id(); for (let k = 0; k < 4; k++) m.tube([B[k], K[k]], 0.5, 4, { ...T(0.3), id }); for (let k = 0; k < 4; k++) m.tube([K[k], K[(k + 1) % 4]], 0.5, 4, { ...T(0.3), id }); }
    const o = T(0.24); m.box(-w, -h, -0.6, w, -h + 1.8, 1.6, o); m.box(-w, h - 1.8, -0.6, w, h, 1.6, o); m.box(-w, -h + 1.8, -0.6, -w + 1.8, h - 1.8, 1.6, o); m.box(w - 1.8, -h + 1.8, -0.6, w, h - 1.8, 1.6, o);
    // решётка пластин
    const id = m.id(), bar = broken ? T(0.3, { id }) : { ...NIGHT, id }; for (let k = 1; k < NX; k++) { const x = -W / 2 + W * k / NX; m.box(x - 0.16, -H / 2, broken ? -0.3 : 0.3, x + 0.16, H / 2, 0.45, { ...bar, skip: 'udb' }); } for (let k = 1; k < NY; k++) { const y = -H / 2 + H * k / NY; m.box(-W / 2, y - 0.16, broken ? -0.3 : 0.3, W / 2, y + 0.16, 0.45, { ...bar, skip: 'lrb' }); }
    if (broken) { const s = W / NX, q = (a, b, P) => m.poly(P.map(([x, y]) => [-W / 2 + (a + x) * s, -H / 2 + (b + y) * s, 0.1]), T(0.9)); q(0, 0, [[0.05, 0.05], [0.95, 0.05], [0.7, 0.5], [0.3, 0.8], [0.05, 0.95]]); q(1, 0, [[0.05, 0.05], [0.8, 0.05], [0.1, 0.4]]); q(13, 6, [[0.4, 0.95], [0.95, 0.2], [0.95, 0.95]]); q(9, 0, [[0.05, 0.05], [0.95, 0.05], [0.95, 0.6], [0.6, 0.2]]); }
  });
}

// заднее стекло меньше переднего: кожух сужается; BACK — во сколько раз
const BACK = (BOX.W / 2 - 3.4) / (BOX.W / 2);
// ── муха ── тень на стекле: крылья, брюшко, грудь, голова с глазами, шесть лап в три колена. s — рост тела; walk — фаза шага, rub — трёт передние
const seg = (m, a, b, w0, w1, z, o) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; m.quad([a[0] - nx * w0, a[1] - ny * w0, z], [b[0] - nx * w1, b[1] - ny * w1, z], [b[0] + nx * w1, b[1] + ny * w1, z], [a[0] + nx * w0, a[1] + ny * w0, z], o); };
const oval = (m, x, y, rx, ry, z, o, n = 12, k = 0) => m.poly(Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [x + Math.cos(a) * rx * (1 + k * Math.sin(a)), y + Math.sin(a) * ry, z]; }), o);
// голова — к +y. Лапы: [где на груди, колено, стопа] для правой стороны
const LEGS = [{ h: [0.7, 1.5], k: [2.6, 3.1], f: [3.2, 5.6], t: 0 }, { h: [1.0, 0.4], k: [3.6, 1.2], f: [5.6, -0.2], t: 0.5 }, { h: [0.8, -0.7], k: [2.9, -1.6], f: [4.5, -4.9], t: 0 }];
export function fly(m, z, { walk = 0, amp = 0, rub = -1, wing = 0, ink = NIGHT } = {}) {
  const id = m.id(), o = { ...ink, id }, thin = { ...ink, id: m.id() };
  for (const s of [-1, 1]) { m.push().rotZ(s * wing); wingOf(m, z, s, o); m.pop(); }
  oval(m, 0, -2.1, 1.65, 2.5, z + 0.1, o, 14, 0.1); oval(m, 0, 1.0, 1.5, 1.6, z + 0.1, o); oval(m, 0, 3.0, 1.35, 0.9, z + 0.1, o); for (const s of [-1, 1]) { oval(m, s * 1.0, 3.15, 0.72, 0.9, z + 0.12, o, 8); seg(m, [s * 0.3, 3.8], [s * 0.7, 4.6], 0.12, 0.05, z, thin); }
  LEGS.forEach((L, i) => { for (const s of [-1, 1]) {
    // тройка опор: передняя и задняя с одной стороны, средняя — с другой
    const u = (walk + (((i + (s > 0 ? 1 : 0)) % 2) ? 0.5 : 0)) * TAU, st = Math.sin(u) * amp, lift = Math.max(0, Math.cos(u)) * amp; let k = [s * (L.k[0] - 0.3 * lift), L.k[1] + st * 0.6], f = [s * (L.f[0] - 0.7 * lift), L.f[1] + st * 1.5];
    if (i === 0 && rub >= 0) { const q = Math.sin(rub * TAU) * 0.55; k = [s * 1.9, 3.9]; f = [s * 0.22 + 0.12, 5.7 + s * q]; }
    seg(m, [s * L.h[0], L.h[1]], k, 0.34, 0.24, z, thin); seg(m, k, f, 0.22, 0.12, z, thin); seg(m, f, i === 0 && rub >= 0 ? [f[0] - s * 0.1, f[1] + 0.8] : [f[0] + s * 0.7, f[1] + (i === 0 ? 0.7 : i === 1 ? -0.4 : -0.9)], 0.12, 0.08, z, thin); } });
}
// мёртвая — сбоку: съехала по наклонному стеклу к нижней кромке и лежит на ней спиной, лапки кверху крючками. y = 0 — кромка; q — дёргается ли, 0…1
export function deadFly(m, z, q = 0, t = 0, ink = NIGHT) {
  const o = { ...ink, id: m.id() }, thin = { ...ink, id: m.id() };
  for (const [k, l] of [[0, 6.4], [0.5, 5.4]]) { const P = [[-0.6, 0.75], [1.2, 0.95 + k], [3.4, 0.8 + k], [l, 0.35 + k * 0.6], [l - 0.8, 0.08 + k * 0.2], [1.6, 0.1]]; P.forEach((p, i) => seg(m, p, P[(i + 1) % P.length], 0.11, 0.11, z, o)); }
  oval(m, 2.7, 1.75, 2.35, 1.35, z + 0.1, o, 14); oval(m, 0, 1.8, 1.65, 1.5, z + 0.1, o); oval(m, -2.15, 1.65, 1.0, 1.2, z + 0.1, o, 10); seg(m, [-2.6, 2.6], [-2.9, 3.4], 0.18, 0.1, z, thin);
  [[-1.0, -2.3, 5.0, -1.2, 6.3], [-0.6, -1.0, 5.6, 0.1, 6.5], [0.0, 0.2, 5.9, 1.3, 6.4], [0.4, 1.3, 5.4, 0.3, 5.0], [0.9, 2.6, 5.3, 2.1, 6.4], [1.2, 3.4, 4.6, 2.7, 4.2]].forEach(([x, kx, ky, fx, fy], i) => { const w = q * 0.55 * Math.sin(t * (31 + i * 3) + i * 2), h = [x, 2.8], k = [kx + w, ky], f = [fx + w * 1.8, fy + w * 0.4]; seg(m, h, k, 0.27, 0.19, z, thin); seg(m, k, f, 0.18, 0.11, z, thin); seg(m, f, [f[0] + (fx < kx ? -0.55 : 0.5), f[1] - 0.5], 0.11, 0.07, z, thin); });
}
// крыло на просвет: край, жилки и сетка — между ними светло
function wingOf(m, z, s, o) {
  const P = [[0.7, 1.3], [2.1, 0.4], [3.3, -1.7], [3.5, -4.3], [2.7, -6.0], [1.6, -5.9], [0.9, -4.2], [0.5, -1.2]].map(([x, y]) => [x * s, y]), n = P.length; for (let k = 0; k < n; k++) seg(m, P[k], P[(k + 1) % n], k < 4 ? 0.2 : 0.11, k < 3 ? 0.2 : 0.11, z, o);
  for (const [a, b] of [[[0.8, 0.8], [2.6, -5.9]], [[0.8, 0.6], [1.7, -5.8]], [[1.0, 0.8], [3.3, -3.6]], [[2.2, -3.0], [3.4, -4.2]], [[1.35, -3.4], [2.05, -3.9]]]) seg(m, [a[0] * s, a[1]], [b[0] * s, b[1]], 0.1, 0.07, z, o);
}

// ── жизнь на стекле ── каждая ходит сама: рывок, стоит, повернулась, рывок; раз в четверть минуты сходятся голова к голове, трут лапки и расходятся
export const SIZE = 1.75; const LX = BOX.W / 2 - 12, LY = BOX.H / 2 - 11;
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function newFlies() { return [{ x: -20, y: 5, a: -0.6, go: 0, wait: 0.6, rub: 0, step: 0, n: 0, sp: 0 }, { x: 19, y: -4, a: 1.2, go: 0, wait: 1.3, rub: 0, step: 0, n: 50, sp: 0 }]; }
// шаг жизни: dt — секунды; W — память пары { F, meet (сколько до встречи), met (сколько ещё стоят вместе) }
export function stepFlies(W, dt, calm, tap) {
  const F = W.F; W.meet -= dt; if (W.meet < 0 && !W.met) { W.met = 1; W.t = 0; const mx = mix(-LX * 0.55, LX * 0.55, roll(W.n = (W.n || 0) + 1, 1)), my = mix(-LY * 0.4, LY * 0.4, roll(W.n, 2)), a = roll(W.n, 3) * 0.9 - 0.45 + (F[0].x > F[1].x ? Math.PI : 0); F.forEach((f, i) => { const s = i ? 1 : -1; f.to = [cl(mx + Math.cos(a) * s * 10.5, -LX, LX), cl(my + Math.sin(a) * s * 10.5, -LY, LY)]; f.wait = Math.min(f.wait, 0.3); f.rub = 0; }); }
  F.forEach((f, i) => {
    const o = F[1 - i], pace = calm ? 0.45 : 1; f.sp *= Math.exp(-dt * 14);
    if (f.turn) { const d = turn(f.a, f.turn[0]), q = cl(d, -9 * dt * pace, 9 * dt * pace); f.a += q; f.step += Math.abs(q) * 0.9; f.sp = Math.max(f.sp, 9 * Math.abs(q) / Math.max(dt, 1e-4) / 9); if (Math.abs(d) < 0.03) f.turn = null; return; }
    if (f.go > 0) { const v = f.v * pace, nx = f.x - Math.sin(f.a) * v * dt, ny = f.y + Math.cos(f.a) * v * dt; f.go -= v * dt;
      if (Math.abs(nx) > LX || Math.abs(ny) > LY || (Math.hypot(nx - o.x, ny - o.y) < 20.5 && Math.hypot(nx - o.x, ny - o.y) < Math.hypot(f.x - o.x, f.y - o.y))) f.go = 0; else { f.x = nx; f.y = ny; f.step += v * dt / 7; f.sp = 1; } if (f.go <= 0) { f.wait = f.to ? 0.12 + 0.2 * roll(f.n, 4) : 0.5 + 2.2 * roll(f.n, 4) ** 2; if (tap) tap(f, i); } return; }
    if (f.rub > 0) { f.rub -= dt; f.rt = (f.rt || 0) + dt * (calm ? 1.2 : 3.4); return; }
    f.wait -= dt; if (f.wait > 0) return; f.n++;
    if (f.to) { const dx = f.to[0] - f.x, dy = f.to[1] - f.y, d = Math.hypot(dx, dy); if (d < 2.5 || W.t > 7) { f.to = null; f.here = true; f.turn = [Math.atan2(-(o.x - f.x), o.y - f.y)]; f.wait = 0.4; f.rub = 0; f.next = 2.4 + roll(f.n, 6); } else { const a = Math.atan2(-dx, dy); if (Math.abs(turn(f.a, a)) > 0.12) { f.turn = [a]; f.wait = 0.06; } else { f.go = Math.min(d, 9 + 9 * roll(f.n, 5)); f.v = 62; } } return; }
    if (f.next) { f.rub = f.next; f.next = 0; f.wait = 0.5; return; }
    const r = roll(f.n, 7); if (r < 0.32 && !f.here) { f.rub = 0.9 + 1.6 * roll(f.n, 8); f.wait = 0.3; return; }
    // разошлись — каждая в свою сторону; у края поворачивает внутрь
    let a = f.here ? Math.atan2(-(f.x - o.x), f.y - o.y) + 0.8 * (roll(f.n, 9) - 0.5) : f.a + (roll(f.n, 9) - 0.5) * 2.6; if (Math.abs(f.x) > LX * 0.7 || Math.abs(f.y) > LY * 0.6) a = Math.atan2(f.x - (roll(f.n, 10) - 0.5) * LX, -f.y + (roll(f.n, 11) - 0.5) * LY); f.here = false; f.turn = [a]; f.go = 8 + 20 * roll(f.n, 12); f.v = 48 + 34 * roll(f.n, 13); f.wait = 0;
  });
  W.t += dt; if (W.met && F.every(f => !f.to && !f.next && !(f.rub > 0) && !f.here)) { W.met = 0; W.meet = 9 + 9 * roll(W.n, 14); }
}
const DEAD = [[-19, 1], [11, -1]];                                                     // где они на самом деле: у нижней кромки; [где, куда головой]
// видно ли стекло: по взгляду — тупой конус вокруг ящика
function looking(E) { const [bx, bz] = offStage(0, BOX.Z), dx = bx - E.x, dz = bz - E.z, l = Math.hypot(dx, dz) || 1, h = Math.hypot(E.fx || 0, E.fz || 0) || 1; if (l < 30) return h < 0.9 || true; return (dx * E.fx + dz * E.fz) / l / h > 0.45; }
let lit = 1;
export function liveBox(m, tk, E, gm, mem) {
  const W = mem.W || (mem.W = { F: newFlies(), meet: 3, met: 0, t: 0 }), t = tk / 60, dt = cl(t - (mem.t ?? t), 0, 0.1); mem.t = t;
  const [a, b] = onStage(E.x, E.z), up = Math.abs(a) < ST.W + 2 && Math.abs(b) < ST.D + 3, away = Math.hypot(Math.max(0, Math.abs(a) - ST.W), Math.max(0, Math.abs(b) - ST.D));
  if (mem.dead === undefined) { mem.dead = up; mem.gone = 0; }
  // взошёл: стекла не видно — сменилось молча; видно — лампы моргнули. blink — секунды от начала
  if (up) { mem.gone = 0; mem.wake = 0; if (!mem.dead && mem.blink === undefined) { mem.on = (mem.on || 0) + dt; if (E.calm || !looking(E)) { mem.dead = true; } else if (mem.on > 0.35) mem.blink = 0; } }
  else { mem.on = 0; if (mem.dead && mem.blink === undefined && !mem.wake) { mem.gone = away > 55 ? mem.gone + dt : 0; if (mem.gone > 9) { if (!looking(E)) { mem.dead = false; mem.gone = 0; } else mem.wake = 1e-3; } } }
  let on = 1; if (mem.blink !== undefined) { const q = mem.blink; mem.blink += dt; on = q < 0.09 ? 0 : q < 0.17 ? 1 : q < 0.42 ? 0 : q < 0.5 ? 0.6 : q < 0.58 ? 0 : 1; if (q > 0.2) mem.dead = true; if (!mem.click) { mem.click = 1; sound(E, 'дроссель', [0.2, k => k.hit(1, [[118, 0.7, 0.03], [760, 0.5, 0.012], [1860, 0.6, 0.008]], 0.9).hiss(0.12, 90, 420, 0.16, 0, 0.1, 1.2, 100)], ...offStage(0, BOX.Z), { R: 260, lv: 0.05 }); } if (q > 0.7) { mem.blink = undefined; mem.click = 0; } }
  lit = on;
  if (mem.wake) { mem.wake += dt; if (mem.wake > 2.2) { mem.dead = false; mem.wake = 0; mem.gone = 0; W.F.forEach((f, i) => { f.x = DEAD[i][0]; f.y = -LY; f.a = i ? 0.9 : -0.7; f.go = 0; f.wait = 0.5 + i * 0.4; f.rub = 0; f.to = null; f.next = 0; f.here = false; f.turn = null; }); W.met = 0; W.meet = 8; } }
  const third = mouseStep(mem, dt, !mem.dead && !up && on === 1 && away < 210 && !E.paper && !E.seam && looking(E), W.F, E.calm);      // пробежала — мухи застыли
  if (third && Math.floor(third.ph * 2) !== mem.patter) { mem.patter = Math.floor(third.ph * 2); hit(E, 'shell', ...offStage(third.x, BOX.Z), { R: 190, lv: 0.018, rate: 1.25 }); }
  if (!mem.dead && !third) stepFlies(W, dt, E.calm, (f, i) => { const d = Math.hypot(E.x, E.z); if (d < 150) hit(E, 'shell', ...offStage(f.x, BOX.Z), { R: 150, lv: 0.02, rate: 0.7 + 0.3 * roll(f.n, 15) }); });
  pane(m, () => {
    const w = BOX.W / 2, h = BOX.H / 2; m.quad([-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0], on > 0.8 ? { ...BONE, id: m.id() } : { tone: 0.4, code: C.GROUND, emis: 0.02 + 0.5 * on, id: m.id() });
    // то же — на заднем стекле, для идущих от края: матовое, светит слабее переднего, тени на нём бледнее и, раз смотрят с другой стороны, наоборот
    const bw = w * BACK, bh = h * BACK, bz = -BOX.T - 0.25, pale = { tone: 0.12, code: C.GROUND, emis: 0.03 }; m.quad([bw, -bh, bz], [-bw, -bh, bz], [-bw, bh, bz], [bw, bh, bz], { tone: 0.3, code: C.GROUND, emis: 0.02 + 0.68 * on, id: m.id() });
    if (on < 0.3) return;
    const both = f => { f(0.62, NIGHT); m.push().scale(BACK, BACK, 1); f(bz - 0.75, pale); m.pop(); };
    if (mem.dead) DEAD.forEach(([x, dir], i) => { const q = mem.wake ? cl((mem.wake - 0.3 - i * 0.5) * 3) : 0, flip = cl((mem.wake - 1.7 - i * 0.15) / 0.2); both((z, ink) => { m.push().move(x, -h + 0.3 + flip * 7, 0).scale(dir * SIZE * 1.15, SIZE * 1.15 * (1 - 0.6 * flip), 1); deadFly(m, z, q, t, ink); m.pop(); }); });
    else W.F.forEach(f => both((z, ink) => { m.push().move(f.x, f.y, 0).rotZ(f.a).scale(SIZE, SIZE, 1); fly(m, z, { walk: f.step, amp: Math.min(1, f.sp), rub: f.rub > 0 ? (f.rt || 0) % 1 : -1, wing: 0, ink }); m.pop(); }));
    if (third) both((z, ink) => { m.push().move(third.x, -h + 0.3, 0).scale(MICE.K, MICE.K, 1); mouse(m, z + 0.15, { ...third, ink, x0: (-w - third.x) / MICE.K, x1: (w - third.x) / MICE.K }); m.pop(); });
  });
}
// ── неподвижное ──
export const buildStage = (m, g) => { stage(m, g); set(m); return m; };
export function buildBox(m, g, o = {}) {
  rig(m, g, !!o.hot); if (o.hot) { const y = 0.5; base(m, () => { for (const [x, z, a] of [[-6, 4, 0.5], [3, 9, 2.1]]) { m.push().move(x, g(...offStage(x, z)) + y, z).rotY(a); m.box(-1.5, 0, -0.3, 1.5, 0.35, 0.3, BONE); m.pop(); } }); } else if (!o.live) liveBox(m, 0, { x: 0, z: 400, fx: 0, fz: -1 }, g, {});
  return m;
}
// край помоста держит с обеих сторон — там, где стоят перила: ступени — единственный вход
const EDGE = (() => { const L = [], add = (a, b, r) => { const [x, z] = offStage(a, b); L.push([+x.toFixed(1), +z.toFixed(1), r]); }, { W, D } = ST; for (let k = 0; k <= 16; k++) { add(mix(-W, W, k / 16), -D, 4.4); const x = mix(-W, W, k / 16); if (Math.abs(x) > SW + 4) add(x, D, 4.4); } for (let k = 1; k < 13; k++) for (const s of [-1, 1]) add(s * W, mix(-D, D, k / 13), 4.4); for (const s of [-1, 1]) for (const k of [0.5, 1.5]) add(s * (SW + 3), D + SD * k * 1.4, 3); return L; })();
const IN = (() => { const at = (a, b, r) => { const [x, z] = offStage(a, b); return [+x.toFixed(1), +z.toFixed(1), r]; }; return [at(-6, 6, 7), at(6, 6, 7), at(0, 6, 7), at(-24, 8, 5), at(23, 2, 5)]; })(), POLES = [-1, 1].map(s => { const [x, z] = offStage(s * (BOX.W / 2 + 7), BOX.Z); return [+x.toFixed(1), +z.toFixed(1), 4]; });
const [lx, lz] = offStage(0, 14);
export const ROWS = [
  ['path_flies', AT, {}, buildStage, 1, [0, 0], [...EDGE, ...IN], [-74, 74, -74, 78], { floor: stageFloor, step: 'wood', floorBox: [-80, 80, -80, 84], view: [150, 3] }],
  ['path_flies_box', AT, { stone: true, of: 'path_flies' }, buildBox, 1, [0, 0], POLES, null, { live: liveBox, lives: [], lamps: [{ x: lx, y: ST.F + 44, z: lz, r: 150, k: 0.9, dot: false, at: () => ({ x: lx, y: ST.F + 44, z: lz, k: 0.9 * lit }), stop: p => p }] }],
];
export const KEYS = [MOUSE];
