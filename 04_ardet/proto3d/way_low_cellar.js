// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · винный погреб (st_152 указатель «УКРЫТИЕ», юг 7). Канон: «Стрелка вниз. Краска свежее стены.» На обороте: «Лестница приводит к двери винного подвала. Хозяйская табличка: „ТЕМНО. ПРОХЛАДНО.
// СТЕНЫ — МЕТР“. Претензий за весь век не поступало.» От дома осталась стена в метр: указатель — её торец, ширина у них одна. За углом, у подошвы, — наклонные створки погреба; на правую с бархана
// сыплется песок, поэтому ходят левой. Створку держит противовес, чтобы в тревогу её поднял и ребёнок; противовес — оплетённая бутыль, она висит в пустом окне: издали это вывеска. На ступени, в
// бутылке, горит свеча. Одно место хвалят за одно и то же и бутылкам, и людям: словами этого вещь не говорит.
// Ответ: щеколда отпускает, бутыль идёт вниз, левая створка — вверх и отваливается набок.
// ═══════════════════════════════════════
import { frame, feet, tray, smooth } from './waykit.js';
import { C, T, NIGHT, BONE, TAU, cl, mix, roll, soil, face, down, along, DIRT } from './way_low_kit.js';

// указатель стоит лицом к городку; стена идёт от него назад, створки — у её правого бока
const SIGN = [16547, 20565], FS = frame([-0.4047, -0.9144]), side = FS.world(1, 0), S0 = [33.3, -7];
export const AT = SIGN.map((v, i) => Math.round((v + FS.world(...S0)[i]) * 10) / 10), F = frame(side);
// стена: лицо на ZW, толщина — метр; торец с указателем — на X0. Столбы — [откуда, докуда, сколько рядов]; между седьмым рядом и перемычкой — окно
const ZW = -26, DEEP = 14.6, X0 = -6.6, ROW = 4.1, Y0 = -13, COLS = [[X0, -3.4, 12], [-3.4, 0.6, 11], [0.6, 3.4, 10], [3.4, 6.6, 12], [6.6, 11.4, 13], [11.4, 25.4, 7], [25.4, 29.6, 13], [29.6, 32.4, 11], [32.4, 36.6, 10], [36.6, 39.4, 8], [39.4, 43, 7]], WIN = 5;
// створки: скат от порога к стене; шов между ними — на SEAM: ходовая — левая, шире
const HW = 7.5, SEAM = 2, SILL = 1.7, HEAD = 13, SL = Math.hypot(HEAD - SILL, -ZW - 0.6), DIR = [0, (HEAD - SILL) / SL, (ZW + 0.6) / SL], NRM = [0, -DIR[2], DIR[1]], WIDE = { [-1]: SEAM + HW, 1: HW - SEAM };
const PULL = [[-4.4, 32.6, -22], [18.8, 34.6, -22]], TIE = 0.7, MAXT = 1.98, ARCH = { x: -0.8, r: 6.2, y: 2.6 }, CANDLE = [0.4, -4.9, -11.4];
// точка створки: u — вверх по скату, v — поперёк от петель, w — над плоскостью; s — чья створка (−1 — левая), th — насколько поднята
const leafAt = (s, th) => (u, v, w) => { const c = Math.cos(th), q = Math.sin(th); return [s * HW - s * c * v + s * q * w, SILL + DIR[1] * u + NRM[1] * (q * v + c * w), -0.6 + DIR[2] * u + NRM[2] * (q * v + c * w)]; };
const slab = (m, P, u0, u1, v0, v1, w0, w1, ink) => { m.quad(P(u0, v0, w1), P(u0, v1, w1), P(u1, v1, w1), P(u1, v0, w1), ink); m.quad(P(u0, v0, w0), P(u1, v0, w0), P(u1, v1, w0), P(u0, v1, w0), ink); const L = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]; for (let k = 0; k < 4; k++) { const [a, b] = [L[k], L[(k + 1) % 4]]; m.quad(P(...a, w0), P(...b, w0), P(...b, w1), P(...a, w1), ink); } };

const state = { a: 0, hot: false };                                                          // hot — кольцо сгорело: створок нет, вход открыт

// кладка: ряды камня на плоскости; at(x, y) → точка, spans(r) — где в ряду есть стена. Шов — тёмной нитью
function courses(m, at, spans, n, seed, tone) {
  const A = [m.id(), m.id(), m.id(), m.id()], o = { ...T(0.12), id: m.id() }, line = (x0, y0, x1, y1) => m.quad(at(x0, y0, 0.05), at(x1, y0, 0.05), at(x1, y1, 0.05), at(x0, y1, 0.05), o);
  for (let r = 0; r < n; r++) { const y = Y0 + r * ROW; for (const [a, b] of spans(r)) { let x = a, k = 0; while (x < b - 0.05) { let w = 4.6 + 6.4 * roll(k + r * 13, seed); if (b - x - w < 3) w = b - x; m.quad(at(x, y), at(x + w, y), at(x + w, y + ROW), at(x, y + ROW), { ...T(tone + 0.2 * (roll(k * 3 + r, seed + 5) - 0.5)), id: A[(r & 1) * 2 + (k & 1)] }); if (x + w < b - 0.1) line(x + w - 0.13, y, x + w + 0.13, y + ROW); if (r) line(x, y - 0.12, x + w, y + 0.12); x += w; k++; } } }
}
const topOf = i => Y0 + (COLS[i] ? COLS[i][2] : 0) * ROW;
function wall(m) {
  const most = 13, xe = COLS.at(-1)[1], spans = (r, cut) => { const L = []; for (const [a, b, n] of COLS) { if (r >= n) continue; const q = L.at(-1); if (q && q[1] === a) q[1] = b; else L.push([a, b]); } if (!cut || Y0 + (r + 0.5) * ROW > HEAD) return L; return L.flatMap(([a, b]) => [[a, Math.min(b, -HW)], [Math.max(a, HW), b]].filter(([p, q]) => q - p > 0.05)); };
  courses(m, (x, y, d = 0) => [x, y, ZW + d], r => spans(r, true), most, 3, 0.8); courses(m, (x, y, d = 0) => [xe + X0 - x, y, ZW - DEEP - d], r => spans(r).map(([a, b]) => [xe + X0 - b, xe + X0 - a]), most, 7, 0.6);
  courses(m, (x, y, d = 0) => [X0 - d, y, ZW - DEEP + x], r => (r < COLS[0][2] ? [[0, DEEP]] : []), COLS[0][2], 11, 0.66);                                                 // торец: в нём и сидит указатель
  const cap = { ...T(0.84), id: m.id() }, cut = m.id(), stone = m.id(); COLS.forEach(([a, b], i) => { const y = topOf(i), e = topOf(i + 1); face(m, [[a, y, ZW], [b, y, ZW], [b, y, ZW - DEEP], [a, y, ZW - DEEP]], cap, [0, 1, 0]);
    if (e === y) return; const s = e < y ? 1 : -1, lo = Math.min(y, e), hi = Math.max(y, e), jamb = i === WIN || i === WIN - 1; face(m, [[b, lo, ZW], [b, lo, ZW - DEEP], [b, hi, ZW - DEEP], [b, hi, ZW]], T(jamb ? 0.7 : 0.5, { id: jamb ? m.id() : cut }), [s, 0, 0]);
    if (!jamb) for (let y1 = lo + 1.1, k = 0; y1 < hi - 0.5; y1 += 2.1, k++) for (let z = ZW - 1.6 - 1.4 * (k & 1), j = 0; z > ZW - DEEP + 1.2; z -= 2.7, j++) { const q = roll(k * 7 + j, i + 31), r = 0.75 + 0.55 * q; if (q < 0.3) continue; m.poly(Array.from({ length: 5 }, (_, c) => { const w = c / 5 * TAU + q * 5, l = r * (0.75 + 0.5 * roll(c + k, j + i)); return [b + s * 0.12, y1 + Math.sin(w) * l * 0.72, z + Math.cos(w) * l]; }), T(0.62, { id: stone })); } });      // излом: в толще — бут
  for (let k = 0; k < 13; k++) { const i = [0, 1, 1, 2, 3, 4, 6, 7, 8, 8, 9, 10, 10][k], [a, b] = COLS[i], r = 1.2 + 1.3 * roll(k, 91), x = mix(a + 0.8, b - 0.8, roll(k, 93)), z = ZW - 1.4 - (DEEP - 3) * roll(k, 95); m.push().move(x, topOf(i) - 0.2, z).rotY(roll(k, 97) * 3).rotZ(0.3 * (roll(k, 99) - 0.5)).taper(-r, -r * 0.8, r, r * 0.8, 0, -r * 0.6, -r * 0.5, r * 0.7, r * 0.4, r * 1.1, { ...T(0.7), id: stone, skip: 'd' }).pop(); }   // камни, что расшатались наверху
  m.box(COLS[WIN][0] - 1.4, topOf(WIN), ZW - DEEP, COLS[WIN][1] + 1.2, topOf(WIN) + 1.1, ZW + 1.4, T(0.86));                    // подоконник
  m.box(X0 - 0.5, Y0, ZW - DEEP - 0.3, X0 + 6, 6.2, ZW + 0.3, T(0.56));                                                          // под указателем — цоколь: он стоит на нём
}
// под створками: порог, щёки, задняя стенка с аркой, ступени под стену
function pit(m) {
  const st = { ...T(0.66), id: m.id() }, dk = m.id(), y1 = -24;
  m.box(-HW - 3, -9, -1.2, HW + 0.2, SILL - 0.5, 1.8, T(0.7));                                                                  // порог
  face(m, [[-HW, y1, -0.6], [-HW, SILL, -0.6], [-HW, HEAD, ZW], [-HW, y1, ZW]], T(0.34, { id: m.id() }), [1, 0, 0]); face(m, [[-HW - 3, -9, 0], [-HW - 3, SILL - 0.4, 0], [-HW - 3, 9.2, -20], [-HW - 3, -9, -20]], st, [-1, 0, 0]); face(m, [[-HW - 3, SILL - 0.4, 0], [-HW, SILL - 0.4, 0], [-HW, HEAD - 0.4, ZW], [-HW - 3, 9.2, -20]], T(0.8), [0, 1, 0.4]); face(m, [[-HW - 3, -9, -20], [-HW, -9, ZW], [-HW, HEAD - 0.4, ZW], [-HW - 3, 9.2, -20]], st, [-0.6, 0, -1]);   // левая щека — по скату
  // правая — подпорная: за ней бархан
  m.box(HW, -9, ZW, HW + 3.6, HEAD + 0.6, 4.6, { ...T(0.64), skip: 'd' }); m.box(HW - 0.4, HEAD + 0.6, ZW, HW + 4.2, HEAD + 2.2, 5.2, T(0.82)); face(m, [[HW - 0.02, y1, -0.6], [HW - 0.02, SILL, -0.6], [HW - 0.02, HEAD, ZW], [HW - 0.02, y1, ZW]], T(0.4, { id: m.id() }), [-1, 0, 0]);
  { const o = { ...T(0.14), id: m.id() }; for (let r = 0; r < 4; r++) { const y = -3 + r * 4.4; m.quad([HW + 0.1, y, 4.66], [HW + 3.5, y, 4.66], [HW + 3.5, y + 0.25, 4.66], [HW + 0.1, y + 0.25, 4.66], o); m.quad([HW + 1 + 1.4 * (r & 1), y, 4.66], [HW + 1.25 + 1.4 * (r & 1), y, 4.66], [HW + 1.25 + 1.4 * (r & 1), y + 4.4, 4.66], [HW + 1 + 1.4 * (r & 1), y + 4.4, 4.66], o); } }
  // задняя стенка и арка: свод раствором, камни клином
  { const n = 12, { x: cx, r, y } = ARCH, back = { ...T(0.56), id: m.id() }, P = k => { const a = Math.PI - k / n * Math.PI; return [cx + Math.cos(a) * r, y + Math.sin(a) * r]; }, z = ZW + 0.02; m.quad([-HW, y1, z], [cx - r, y1, z], [cx - r, y, z], [-HW, y, z], back); m.quad([cx + r, y1, z], [HW, y1, z], [HW, y, z], [cx + r, y, z], back); for (let k = 0; k < n; k++) { const [a, ya] = P(k), [b, yb] = P(k + 1), xa = k ? a : -HW, xb = k < n - 1 ? b : HW; m.poly([[a, ya, z], [b, yb, z], [xb, HEAD, z], [xa, HEAD, z]], back); }
    const A = m.id(), B = m.id(); for (let k = 0; k < 9; k++) { const Q = (q, R) => { const a = Math.PI - q / 9 * Math.PI; return [cx + Math.cos(a) * R, y + Math.sin(a) * R, z + 0.35]; }; m.quad(Q(k, r), Q(k + 1, r), Q(k + 1, r + 2.2), Q(k, r + 2.2), T(0.74, { id: k & 1 ? A : B })); }
    // толща стены видна в проходе: метр камня, потом темно
    const Z = [ZW, ZW - 5, ZW - 10, ZW - DEEP, ZW - DEEP - 9]; for (let i = 0; i < 4; i++) { const q = 1 - i / 3, dy = v => (v - ZW) * 0.62, ink = i === 3 ? { ...NIGHT, id: dk } : { ...T(0.5 * q, { emis: 0.12 * q }), id: dk }; for (let k = -1; k <= n; k++) { const [a, ya] = k < 0 ? [cx - r, y1] : P(k), [b, yb] = k >= n ? [cx + r, y1] : P(k + 1); m.quad([a, ya + dy(Z[i]), Z[i]], [a, ya + dy(Z[i + 1]), Z[i + 1]], [b, yb + dy(Z[i + 1]), Z[i + 1]], [b, yb + dy(Z[i]), Z[i]], ink); } }
    const e = Z[4]; m.quad([cx - r, y1 - 26, e], [cx + r, y1 - 26, e], [cx + r, 12, e], [cx - r, 12, e], NIGHT); }
  down(m, -HW, HW, SILL - 1.7, -2, 7, 3.6, 2.7, { tone: 0.66, fade: 11 }); down(m, ARCH.x - ARCH.r, ARCH.x + ARCH.r, SILL - 1.7 - 18.9, -27.2, 4, 3.6, 2.7, { tone: 0.3, fade: 4 });
  // бутылки лежат в боковой стенке — донцами наружу
  { const o = { ...T(0.62), id: m.id() }, d = { ...NIGHT, id: m.id() }; for (let r = 0; r < 3; r++) for (let k = 0; k < 5 - (r === 2 ? 2 : 0); k++) { const z = -23.4 + k * 3 + (r & 1) * 1.5, y = -6.4 + r * 2.7, R = (q, l) => Array.from({ length: 9 }, (_, j) => { const a = j / 9 * TAU; return [HW - 0.1 - l, y + Math.sin(a) * q, z + Math.cos(a) * q]; }); if (y > SILL - z * 0.44 - 2) continue; m.poly(R(1.15, 0.1), o); m.poly(R(0.66, 0.2), d); } }
}
// бутылка со свечой — на ступени
function bottle(m) { m.push().move(...CANDLE); m.lathe([[1.15, 0], [1.2, 0.5], [1.2, 3.2], [0.5, 4.4], [0.45, 5.6]], 9, { smooth: true, ...T(0.2) }); m.lathe([[0.62, 5.3], [0.5, 5.9], [0.42, 6], [0.4, 8.2]], 7, { smooth: true, cap: 'u', ...BONE, id: m.id() }); m.tube([[0.6, 5.7, 0.2], [0.9, 4.9, 0.3], [1, 3.9, 0.3]], 0.2, 4, { ...BONE, id: m.id() }); m.pop(); }
// лоток: с верха стены по лицу — под створки, в арку и дальше
function cable(m) { const x = 4.6, top = topOf(3); tray(m, [[x, top + 0.6, ZW - DEEP + 1], [x, top + 0.6, ZW + 0.8]], { up: [0, 1, 0] }); tray(m, [[x, top + 0.6, ZW + 0.8], [x, HEAD + 0.6, ZW + 0.8], [x, 3, ZW + 0.8], [x, 1, ZW - 1]], { up: [0, 0, 1], led: false }); const o = { ...T(0.3), id: m.id() }; for (const y of [HEAD + 2.4, 24]) m.box(x - 2.2, y, ZW, x + 2.2, y + 0.9, ZW + 0.9, o); }
// перемычка окна цела — три бруса на всю толщину стены
function beam(m) { const A = m.id(), B = m.id(), y0 = Y0 + 12 * ROW; for (let k = 0; k < 3; k++) { const z1 = ZW + 0.5 - k * 5; m.box(8.6, y0 + 0.1 * k, z1 - 4.5, 28.4, y0 + 3.4 - 0.2 * k, z1, T(0.4 - k * 0.06, { id: k & 1 ? A : B })); } }
// блоки на железных кронштейнах
function blocks(m) { const ir = { ...T(0.2), id: m.id() };
  for (const [x, y, z] of PULL) { m.box(x - 0.5, y + 1.6, ZW - 0.4, x + 0.5, y + 2.7, z + 1.4, ir); m.tube([[x, y + 5.6, ZW + 0.4], [x, y + 2, z + 0.9]], 0.36, 4, ir); m.push().move(x, y, z).rotX(Math.PI / 2).lathe([[1.6, -0.6], [1.15, -0.2], [1.15, 0.2], [1.6, 0.6]], 10, { smooth: true, cap: 'ud', ...T(0.66) }).pop(); }
}
function leaf(m, s, th) {
  const P = leafAt(s, th), W = WIDE[s] - 0.22, n = s < 0 ? 4 : 3, w = W / n, a = m.id(), b = m.id(), ir = { ...T(0.66), id: m.id() }; for (let k = 0; k < n; k++) slab(m, P, -0.4, SL + 0.2, k * w + 0.06, (k + 1) * w - 0.06, 0, 1.3, T(0.34 + 0.08 * roll(k, s + 9), { id: k & 1 ? a : b }));
  for (const u of [4.4, SL - 5]) slab(m, P, u, u + 1.5, 0, W - 1.4, 1.3, 1.65, ir);
  { const o = T(0.46, { id: m.id() }); for (const u of [3.4, SL - 6]) slab(m, P, u, u + 2.6, 0.8, W - 0.8, -1.1, 0, o); m.quad(P(6, W - 1, -0.9), P(6, W - 3, -0.9), P(SL - 6, 1, -0.9), P(SL - 6, 3, -0.9), o); }                                   // снизу — планки и укосина
  if (s < 0) m.tube(Array.from({ length: 11 }, (_, k) => { const q = k / 10 * TAU; return P(SL * 0.36 + Math.cos(q) * 1.5, W - 2 + Math.sin(q) * 1.5, 1.9); }), 0.3, 4, { ...BONE, id: m.id() });                                                                 // кольцо
}
// верёвка и бутыль: на сколько створка поднялась — на столько бутыль опустилась
const tieAt = th => leafAt(-1, th)(SL * TIE, WIDE[-1] - 0.8, th > 1.6 ? 0 : 1.6), ropeL = th => Math.hypot(...tieAt(th).map((v, i) => v - PULL[0][i])), FREE = ropeL(0);
function weight(m, h, th, sway) {
  const [[x, y, z], [X1, y2]] = PULL, rope = { ...BONE, id: m.id() }, X = X1 + 1.6, drop = Math.max(0, FREE - ropeL(th)), ground = Math.max(h(X, z), h(X, z + 3)), hang = Math.max(ground + 12.4, y2 - 3.4 - drop);
  m.tube([tieAt(th), [x - 1.2, y + 0.6, z], [x, y + 1.6, z], [X1, y2 + 1.6, z], [X - 0.2, y2 + 0.8, z]], 0.3, 4, rope); m.tube([[X, y2 + 0.4, z], [X + sway * 0.4, hang, z]], 0.3, 4, rope); demijohn(m, X + sway * 0.4, hang, z, sway * 0.05);
}
// бутыль: стекло в плетёнке, горло и пробка — наружу; верх горла — на y
function demijohn(m, x, y, z, lean, bare = false) {
  m.push().move(x, y, z).rotZ(lean); const w = m.id(), glass = { ...T(0.16), id: m.id() };
  m.lathe([[0.75, -0.5], [0.75, 0.5]], 7, { smooth: true, cap: 'u', ...T(0.7) }); m.lathe([[1.25, -1.1], [1.25, -0.4]], 9, { smooth: true, cap: 'ud', ...BONE, id: m.id() }); m.lathe([[1.5, -4], [1, -3], [0.95, -1]], 9, { smooth: true, ...glass });            // пробка, венчик, горло
  m.lathe([[4.3, -6.6], [3.4, -5], [1.5, -4]], 12, { smooth: true, ...glass }); m.lathe([[0, -12.3], [3.1, -12.2], [3.9, -11.2], [4.5, -8.8], [4.4, -6.5]], 12, { smooth: true, ...(bare ? glass : { ...T(0.74), id: w }) });
  if (!bare) { const o = { ...T(0.2), id: m.id() }; for (const [r, yy] of [[4.45, -6.5], [4.6, -8.6], [4.15, -10.8]]) m.tube(Array.from({ length: 13 }, (_, k) => [Math.cos(k / 12 * TAU) * r, yy, Math.sin(k / 12 * TAU) * r]), 0.24, 3, o); for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * TAU, P = (r, yy) => [Math.cos(a) * r, yy, Math.sin(a) * r]; m.tube([P(4.45, -6.5), P(4.56, -8.6), P(3.98, -11.2), P(3.1, -12.2)], 0.13, 3, o); }
    for (const s of [-1, 1]) m.tube([[s * 4.2, -6.8, 0], [s * 5.6, -6, 0], [s * 5.7, -7.6, 0], [s * 4.5, -8.8, 0]], 0.36, 5, { ...T(0.74), id: w }); }                                                                                      // плетёнка: стояки, пояса, ушки
  m.pop();
}
// песок с бархана — на правой створке и у подпорной стенки
function drift(m, h) {
  const id = m.id(), P = leafAt(1, 0), G = DIRT(h.tone, id, 0.004), N = 9, K = 6, W = WIDE[1], R = (i, j) => { const q = i / N, u = -2.6 + (SL - 3) * q, wide = W * (0.25 + 0.72 * Math.sin(Math.PI * (0.12 + 0.76 * q)) * (0.86 + 0.2 * roll(i, 61))), v = -0.1 + wide * j / K; return P(u, v, 1.28 + 3.4 * (1 - j / K) ** 1.5 * Math.sin(Math.PI * (0.06 + 0.88 * q))); };
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) face(m, [R(i, j), R(i, j + 1), R(i + 1, j + 1), R(i + 1, j)], G, [0, 1, 0]);
}
export function build(m, g, o = {}) { const h = soil(F, g); state.hot = !!o.hot; F.into(m); wall(m); pit(m); cable(m); blocks(m); if (!o.live) { leaf(m, -1, 0); weight(m, h, 0, 0); } m.pop(); return m; }
export function buildWood(m, g) { const h = soil(F, g); F.into(m); beam(m); bottle(m); leaf(m, 1, 0); drift(m, h); m.pop(); return m; }

// ответ: щеколда, потом бутыль тянет — створка идёт сперва туго, за отвесом падает сама и встаёт на упор
export const lift = t => { const k = cl((t - 0.2) / 2.3, 0, 1); return MAXT * (0.025 * smooth(t / 0.15) + 0.975 * (k < 0.72 ? 0.78 * smooth(k / 0.72) ** 1.15 : 0.78 + 0.22 * ((k - 0.72) / 0.28) ** 1.8)); };
export function live(m, tk, E, g, mem) {
  const t = E.deed ?? Infinity, on = Number.isFinite(t), th = on ? lift(t) : 0, h = soil(F, g), s = tk / 60; state.a = th / MAXT;
  if (on && !mem.said) { mem.said = true; if (t < 0.6 && E.sfx) { E.sfx.clank?.(); E.sfx.creak?.(); } } if (on && t > 2.45 && !mem.down) { mem.down = true; if (t < 3 && E.sfx) E.sfx.thud?.(0.5); }
  const sway = (E.calm ? 0.2 : 1) * (0.5 * Math.sin(s * 0.9) * (0.4 + (E.wind || 0)) + (on ? 2.2 * Math.exp(-Math.max(0, t - 2.4) * 1.1) * smooth(t - 2.2) * Math.sin((t - 2.2) * 5) : 0)) * (on ? 0.4 : 1);
  F.into(m); leaf(m, -1, th); weight(m, h, th, sway);
  const f = 0.86 + 0.1 * Math.sin(s * 7.3) + 0.06 * Math.sin(s * 13.1 + 1), [x, y, z] = CANDLE, fire = { tone: 1, code: C.CANDLE, emis: 2, id: m.id() }; m.push().move(x, y + 8, z).lathe([[0.1, 0], [0.55 * f, 0.7], [0.3, 1.6 * f], [0, 2.5 * f]], 6, { smooth: true, ...fire }).pop();
  if (th < 0.3) { const P = leafAt(-1, 0), dusk = !!E.sky && (E.sky.night || E.sky.moon > 0 || E.sky.sun < 0.4), a = P(1.4, WIDE[-1], 0.9), b = P(SL - 1.4, WIDE[-1], 0.9), w = 0.24; m.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], dusk ? fire : NIGHT); }              // щель между створками: стемнело — видно, что внизу горит свеча
  m.pop();
}
export function floor(x, z) { const [u, v] = F.own(x, z); if (u > -HW && u < SEAM && v < -1 && v > -16) return Math.max(-11, SILL - 1.7 + (v + 2) * 0.75); return undefined; }
// SHUT держит, пока левая створка закрыта, — это упоры дерева: сгорела створка — нет и их. ASIDE — пока она открыта и лежит на боку
const SHUT = [...along([-5.2, -2], [-5.2, -13], 4.2), ...along([-0.6, -2], [-0.6, -13], 4.2)], ASIDE = [...along([-12.6, 1.4], [-12.6, -22], 4.4)], HOLD = [...along([-9, -2], [-9, -24], 2.6, 3), ...along([5.4, -2], [5.4, -24], 4), ...along([-5, -20], [2, -20], 5), ...along([9.8, 3.4], [9.8, -24], 5), ...along([-1.6, -33], [42, -33], 11, 8)];
const FEET = feet(F, [...ASIDE, ...HOLD]);
export const CELLAR = ['way_cellar', AT, { stone: true }, build, 1, [0, 0], FEET, [-70, 20, -44, 56], { live, floor, floorBox: [-34, 34, -34, 34], holes: [['p', ...[[-HW - 0.4, -1], [HW + 0.4, -1], [HW + 0.4, ZW - DEEP + 1], [-HW - 0.4, ZW - DEEP + 1]].map(([x, z]) => F.world(x, z))]], feetOn: i => i >= ASIDE.length || (state.a > 0.8 && !state.hot), view: [120, 4], clears: [[20, 62, -18, 40]],
  lamps: [{ x: 0, y: 0, z: 0, r: 46, k: 0.7, breath: 0.1, flicker: 0.12, ph: 0.4, dot: false, stop: p => p, at: p => { const [x, z] = F.world(CANDLE[0] - 2, CANDLE[2] - 1); return { x, y: CANDLE[1] + 9, z, k: smooth(state.a * 1.4) * (0.2 + 0.45 * smooth((p - 0.4) / 0.08) * (1 - smooth((p - 0.93) / 0.05))) }; } }] }];
export const WOOD = ['way_cellar_wood', AT, { of: 'way_cellar' }, buildWood, 1, [0, 0], feet(F, SHUT), null, { feetOn: () => state.a < 0.6 }];
export const DOOR = { station: 'st_152', thing: 'way_cellar', at: AT, out: F.world(-0.3, 0.954), steps: 10, how: 'hatch', h: 8 };
