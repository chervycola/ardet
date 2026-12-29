// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Заколочено (равнина 7). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   «Победа над солнцем», Петербург, «Луна-парк», 3 и 5 декабря 1913 (ст. ст.): силачи срывают солнце и грозят заколотить его в бетонный дом. Дом серый, с досками опалубки;
//   единственный проём забит щитом, а щит — холст 1915 года: 79,5 на 79,5, чёрное — две трети стороны, и ни одного прямого угла. На обороте холста автор поставил «1913».
//   Солнце внутри одно, и всё считается от него: щель между досками → луч → выжженная полоса на земле. Щелей восемь, и полос восемь. У одной на пути стоит столб — дальше
//   столба трава цела. Встал в луч сам — за спиной темно. На крыше гиря: чтобы крышка не поднялась.
//   Взошёл Сол — щит лежит лицом вниз, и на изнанке прожжён круг. Гиря рядом, в траве.
// Оси: +x — восток, +z — юг. Дом повёрнут: лицо (+z его осей) смотрит на северо-восток, к дороге впереди идущего, — от городка видны две глухие стены и полосы.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { roll, smooth, cl, hit } from './roadkit.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, SUN = { tone: 0.9, code: C.CANDLE, emis: 2 }, TAU = Math.PI * 2;
// W, H, D — полуширина, высота стен, полуглубина; LID — плита сверху; O — полусторона проёма, Q — полусторона щита, SY — середина проёма; TH — толщина стены
export const SQ = { AT: [21468, 7405], AZ: 38 * Math.PI / 180, W: 23, H: 37, D: 20, LID: 7, O: 14.5, Q: 13.5, SY: 18.6, TH: 5, BASE: 1.2 };
const TURN = Math.PI - SQ.AZ, sT = Math.sin(TURN), cT = Math.cos(TURN);
const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];      // оси дома → мир вещи и обратно
// щит: семь досок разной ширины, щели между ними; по краям — зазор до бетона
const PL = [-13.5, -9.3, -5.7, -1.5, 2.5, 6.3, 10.2, 13.5], GAP = 0.2;
// лучи: [где щель, угловая ширина, длина, до чего дошёл]. Солнце — в середине дома
const SLITS = [[-14.05, 0.05, 300], [-9.3, 0.03, 255], [-5.7, 0.036, 290], [-1.5, 0.026, 215], [2.5, 0.04, 270], [6.3, 0.028, 74], [10.2, 0.044, 250], [14.05, 0.036, 205]];
const POST = 5;                                                                            // которому лучу достался столб
export const RAYS = SLITS.map(([t, w, L], i) => { const a = Math.atan2(t, SQ.D), [dx, dz] = out(Math.sin(a), Math.cos(a)); return { i, dx, dz, w, L, r0: SQ.D / Math.cos(a) + 1.5 }; });
export const POST_AT = [RAYS[POST].dx * (RAYS[POST].L + 1.8), RAYS[POST].dz * (RAYS[POST].L + 1.8)];

// где на пути луча тень бугра: [с какой дали, по какую]. Земля видна с верха щели — значит, светло; за гребнем ни полосы, ни луча. Счёт — раз на луч и на землю
const shade = new WeakMap(), STEP = 4, FADE = 28;
function darkOf(g, q) {
  let all = shade.get(g); if (!all) shade.set(g, all = []); if (all[q.i]) return all[q.i];
  const S = all[q.i] = [], ys = g(0, 0) + SQ.BASE + SQ.SY + SQ.O; let top = -1e9, was = true;
  for (let r = q.r0; r <= q.L + STEP * 2; r += STEP) { const e = (g(q.dx * r, q.dz * r) - ys) / Math.max(1, r - q.r0 + 1.5), on = e >= top - 0.006; top = Math.max(top, e); if (was && !on) S.push([r - STEP / 2, 1e9]); if (on && !was) S.at(-1)[1] = r - STEP / 2; was = on; }
  return S;
}
// сколько света на дали r: у гребня луч скользит и сходит на нет заранее — и шириной, и яркостью, — и так же набирает силу за тенью. Кончался разом — на бугре висел светлый лист
const glow = (g, q, r) => darkOf(g, q).reduce((k, [a, b]) => Math.min(k, smooth((r < a ? a - r : r > b ? r - b : 0) / FADE)), 1);
// полоса на земле от r0 до r1 вдоль луча: ложится по рельефу; edge — рваный ли край
function strip(m, g, q, r0, r1, k, up, o, rag = 0, dim = null) {
  const n = Math.max(1, Math.ceil((r1 - r0) / 5)), P = [], K = [], nx = -q.dz, nz = q.dx, hill = darkOf(g, q).length > 0, at = j => r0 + (r1 - r0) * j / n;
  for (let j = 0; j <= n; j++) { const r = at(j), end = rag ? cl((q.L - r) / 26) : 1, cx = q.dx * r, cz = q.dz * r, wide = (0.35 + r * q.w * 0.5) * k * (rag ? 0.35 + 0.65 * Math.sqrt(end) : 1);
    // у луча, что лезет на бугор, ширина — по земле, а не по плану: на крутом боку план давал полосу вдвое шире
    const half = hill ? wide * (K[j] = glow(g, q, r)) / Math.hypot(1, (g(cx + nx * wide, cz + nz * wide) - g(cx - nx * wide, cz - nz * wide)) / (2 * wide)) : wide, a = rag * half * (roll(j, q.i) - 0.5), b = rag * half * (roll(j, q.i + 9) - 0.5);
    P.push([-half + a, 0, half + b].map(s => { const x = cx + nx * s, z = cz + nz * s; return [x, g(x, z) + up, z]; })); }
  for (let j = 0; j < n; j++) if (!hill || K[j] + K[j + 1] > 0.08) for (let s = 0; s < 2; s++) m.quad(P[j][s], P[j + 1][s], P[j + 1][s + 1], P[j][s + 1], dim ? { ...o, emis: Math.max(0.002, dim(at(j + 0.5)) * (hill ? glow(g, q, at(j + 0.5)) : 1)) } : o);
}
// ── стена: бетон, залитый в опалубку ── три захватки по высоте, щиты по полстены; стык — неглубокая канавка, а не край доски: контур стену не режет (один номер на стену). Дырки стяжек — рядами
const LIFT = [12.3, 24.7];                                                                 // где кончались захватки
function boards(m, W, y0, y1, seed, hole) {
  const id = m.id(), ys = [y0, ...LIFT, y1], put = (l, r, lo, hi, o) => { if (r - l > 0.05 && hi - lo > 0.05) m.quad([l, lo, 0], [r, lo, 0], [r, hi, 0], [l, hi, 0], o); };
  for (let r = 0; r < 3; r++) for (const [L, R, k] of [[-W, 0, 0], [0, W, 1]]) { const a = ys[r], b = ys[r + 1], o = T(0.45 + 0.06 * roll(r * 2 + k, seed), { id });
    if (!hole || hole.y1 <= a || hole.y0 >= b) { put(L, R, a, b, o); continue; }
    put(L, Math.min(R, -hole.w), a, b, o); put(Math.max(L, hole.w), R, a, b, o); const l = Math.max(L, -hole.w), q = Math.min(R, hole.w); put(l, q, a, Math.min(b, hole.y0), o); put(l, q, Math.max(a, hole.y1), b, o); }
  const dark = T(0.2, { id }), z = 0.05, line = (x0, a, x1, b, w) => { const d = Math.hypot(x1 - x0, b - a) || 1, nx = -(b - a) / d * w, ny = (x1 - x0) / d * w; m.quad([x0 - nx, a - ny, z], [x1 - nx, b - ny, z], [x1 + nx, b + ny, z], [x0 + nx, a + ny, z], dark); };
  for (const y of LIFT) for (const [l, r] of hole && y > hole.y0 && y < hole.y1 ? [[-W, -hole.w], [hole.w, W]] : [[-W, W]]) line(l, y, r, y, 0.17);
  if (!hole) line(0, y0, 0, y1, 0.17);
}
const TIES = [[-17.5, 6.2], [-6.4, 6.2], [6.4, 6.2], [17.5, 6.2], [-17.5, 18.5], [-6.4, 18.5], [6.4, 18.5], [17.5, 18.5], [-17.5, 30.8], [-6.4, 30.8], [6.4, 30.8], [17.5, 30.8]].map(q => [...q, Math.abs(q[0]) < 14.8]);   // третье — на лице это место занято проёмом
const tie = (m, x, y, r, o) => m.poly(Array.from({ length: 6 }, (_, k) => [x + Math.cos(k / 6 * TAU) * r, y + Math.sin(k / 6 * TAU) * r, 0.06]), o);
const walls = [[0, SQ.D, SQ.W, 0], [Math.PI / 2, SQ.W, SQ.D, 1], [Math.PI, SQ.D, SQ.W, 2], [-Math.PI / 2, SQ.W, SQ.D, 3]];   // поворот, вынос, полуширина
const low = g => Math.min(...[-1, 1].flatMap(a => [-1, 1].map(b => g(...out(a * SQ.W, b * SQ.D)))));
const house = (m, g) => m.push().rotY(TURN).move(0, g(0, 0) + SQ.BASE, 0);

function buildHouse(m, g) {
  const { W, H, D, LID, O, SY, TH } = SQ, hole = { w: O, y0: SY - O, y1: SY + O }, y0 = low(g) - g(0, 0) - SQ.BASE - 2;
  for (const [a, off, half, s] of walls) { m.push().rotY(a).move(0, 0, off); boards(m, half, 0, H, s * 31 + 3, s ? null : hole); m.quad([-half - 1.4, y0, 1.4], [half + 1.4, y0, 1.4], [half + 1.4, 0, 1.4], [-half - 1.4, 0, 1.4], T(0.34)); m.quad([-half - 1.4, 0, 1.4], [half + 1.4, 0, 1.4], [half, 0, 0], [-half, 0, 0], T(0.6)); for (const [x, y, face] of TIES) if (Math.abs(x) < half - 2 && !(face && !s)) tie(m, x * (s % 2 ? 0.8 : 1), y, 0.8, { ...NIGHT, id: m.id() });
    // время: потёк из-под плиты и скол с прутами — по одному на глухую стену, каждый на своём месте
    if (s) { const x = [0, -11.5, 9, 12.5][s], id = m.id(); m.poly([[x - 0.9, H, 0.07], [x + 0.7, H, 0.07], [x + 0.35, H - 9 - 6 * roll(s, 4), 0.07], [x - 0.2, H - 13 - 7 * roll(s, 6), 0.07], [x - 0.5, H - 8, 0.07]].reverse(), T(0.26, { id })); }
    if (s === 1 || s === 3) { const q = s === 1 ? 1 : -1, X = q * (half - 0.1), id = m.id(), Y = 9.5; m.poly((q > 0 ? P => P : P => P.reverse())([[X, Y - 5.2, 0.09], [X, Y + 4.6, 0.09], [X - q * 2.4, Y + 2.9, 0.09], [X - q * 4.3, Y - 0.4, 0.09], [X - q * 2.9, Y - 3.6, 0.09]]), T(0.16, { id })); for (const [u, v] of [[0.9, 0], [2.3, -0.6]]) m.tube([[X - q * u, Y - 4.4 + v, 0.35], [X - q * u, Y + 3.4 + v, 0.35]], 0.2, 4, T(0.62, { id: m.id() })); }
    m.pop(); }
  // проём: щёки в толщину стены, за ними — темнота
  const z0 = D - TH, zi = -D + 3, y = hole.y0, Y = hole.y1, d = T(0.3);
  m.quad([-O, y, D], [O, y, D], [O, y, z0], [-O, y, z0], T(0.5)); m.quad([-O, Y, z0], [O, Y, z0], [O, Y, D], [-O, Y, D], d); m.quad([-O, y, D], [-O, y, z0], [-O, Y, z0], [-O, Y, D], d); m.quad([O, y, z0], [O, y, D], [O, Y, D], [O, Y, z0], d);
  const w = W - 3, id = m.id(), n = { ...NIGHT, id }; m.quad([-w, 0.6, z0], [w, 0.6, z0], [w, 0.6, zi], [-w, 0.6, zi], n); m.quad([-w, 0.6, zi], [w, 0.6, zi], [w, H, zi], [-w, H, zi], n); m.quad([-w, 0.6, z0], [-w, 0.6, zi], [-w, H, zi], [-w, H, z0], n); m.quad([w, 0.6, zi], [w, 0.6, z0], [w, H, z0], [w, H, zi], n); m.quad([-w, H, zi], [w, H, zi], [w, H, z0], [-w, H, z0], n);
  // плита сверху: её край не обрублен по линейке
  m.push().move(0, H, 0); m.taper(-W - 1.6, -D - 1.6, W + 1.6, D + 1.6, 0.35, -W - 1.9, -D - 1.7, W + 1.8, D + 1.9, LID, T(0.5)); m.pop();
}
// гиря: пудовая, с дужкой
function weight(m, s = 1) { m.push().scale(s); m.lathe([[1.9, 0], [2.5, 0.5], [2.75, 1.9], [2.3, 3.4], [1.35, 4.2], [0, 4.35]], 10, { smooth: true, cap: 'd', ...T(0.5) }); m.tube(Array.from({ length: 9 }, (_, k) => { const a = Math.PI * k / 8; return [Math.cos(a) * 1.55, 3.5 + Math.sin(a) * 2.5, 0]; }), 0.42, 6, T(0.56)); m.pop(); }

// ── щит ── семь досок; лицо — белое поле и чёрный квадрат, изнанка — сырая доска, две перекладины и прожжённый круг. Середина щита — ноль, лицо — +z
const BLACK = [[-9.15, -8.75], [8.95, -9.1], [9.2, 9.0], [-8.85, 9.25]];                    // чёрное: ни один угол не прямой
function shield(m, back) {
  const Q = SQ.Q, th = 1.5, id = m.id(), top = k => Q + (roll(k, 3) - 0.5) * 0.7, bot = k => -Q + (roll(k, 5) - 0.5) * 0.7, side = T(0.36);
  for (let k = 0; k < PL.length - 1; k++) { const x0 = PL[k], x1 = PL[k + 1], t = top(k), b = bot(k);
    m.quad([x0, b, 0], [x1, b, 0], [x1, t, 0], [x0, t, 0], { ...BONE, id });
    m.quad([x1, b, -th], [x0, b, -th], [x0, t, -th], [x1, t, -th], T(0.5 + 0.12 * roll(k, 8), { id: m.id() })); m.quad([x0, t, 0], [x1, t, 0], [x1, t, -th], [x0, t, -th], side); m.quad([x0, b, -th], [x1, b, -th], [x1, b, 0], [x0, b, 0], side); }
  for (const s of [-1, 1]) { const k = s < 0 ? 0 : 6, t = top(k), b = bot(k); s < 0 ? m.quad([-Q, b, -th], [-Q, b, 0], [-Q, t, 0], [-Q, t, -th], side) : m.quad([Q, b, 0], [Q, b, -th], [Q, t, -th], [Q, t, 0], side); }
  m.poly(BLACK.map(([x, y]) => [x, y, 0.07]), { ...NIGHT, id });
  // щели между досками: волосом, местами сходятся — как трещины в краске
  if (!back) for (let k = 1; k < PL.length - 1; k++) { const y0 = Math.max(bot(k), bot(k - 1)) + 0.1, y1 = Math.min(top(k), top(k - 1)) - 0.1, n = 14, W = j => (roll(k * 7 + j, 13) < 0.42 ? 0 : GAP * (0.4 + 0.6 * roll(k * 7 + j, 15))), X = j => PL[k] + (roll(k + j * 3, 17) - 0.5) * 0.22; for (let j = 0; j < n; j++) { const a = y0 + (y1 - y0) * j / n, b = y0 + (y1 - y0) * (j + 1) / n; if (W(j) + W(j + 1) > 0) m.quad([X(j) - W(j), a, 0.13], [X(j) + W(j), a, 0.13], [X(j + 1) + W(j + 1), b, 0.13], [X(j + 1) - W(j + 1), b, 0.13], { ...SUN, id }); } }
  if (!back) return;
  const disc = (r, z, o) => m.poly(Array.from({ length: 26 }, (_, k) => { const a = -k / 26 * TAU, q = r * (1 + 0.05 * (roll(k, 21) - 0.5)); return [Math.cos(a) * q, Math.sin(a) * q, z]; }), o);
  for (const y of [-8.6, 8.4]) m.box(-Q + 0.6, y - 1.3, -th - 1.3, Q - 0.6, y + 1.3, -th, T(0.42)); disc(8.9, -th - 0.05, { ...NIGHT, id: m.id() });
  for (const y of [-8.6, 8.4]) { const c = Math.sqrt(Math.max(0, 8.9 ** 2 - (Math.abs(y) - 1.3) ** 2)); if (c > 1) m.quad([c, y - 1.3, -th - 1.36], [-c, y - 1.3, -th - 1.36], [-c, y + 1.3, -th - 1.36], [c, y + 1.3, -th - 1.36], { ...NIGHT, id: m.id() }); }
}
// скобы: держат щит за край, по две на сторону
const DOGS = [-1, 1].flatMap(s => [[s * 14, 8, 0], [s * 14, -7.4, 0], [-6.8, s * 14, 1], [7.4, s * 14, 1]]);
const dogs = m => { for (const [x, y, v] of DOGS) m.box(...(v ? [x - 0.45, y - 2.1, 0, x + 0.45, y + 2.1, 0.75] : [x - 2.1, y - 0.45, 0, x + 2.1, y + 0.45, 0.75]), T(0.12)); };

// ── заколочено ── свет, щит, гиря на крыше. night — 0…1
const SEAMS = [];                                                                          // канавки, что светятся в темноте, кусками: [стена, x0, y0, x1, y1]; под плитой — кругом
for (let s = 0; s < 4; s++) { const half = walls[s][2]; for (const y of LIFT) for (let k = 0; k < 6; k++) { const x0 = -half + 1 + (2 * half - 2) * k / 6, x1 = x0 + (2 * half - 2) / 6 * (0.35 + 0.6 * roll(k, s + 50)); if (roll(k + y, s + 40) < 0.35 || (!s && x1 > -15.4 && x0 < 15.4)) continue; SEAMS.push([s, x0, y, x1, y]); } if (s) for (let k = 0; k < 5; k++) if (roll(k, s + 44) > 0.4) SEAMS.push([s, 0, 2 + 7 * k, 0, 2 + 7 * k + 3 + 3 * roll(k, s + 46)]); }
export function shut(m, night) {
  const { W, H, D, O, SY, TH } = SQ; m.quad([-O, SY - O, D - TH + 1], [O, SY - O, D - TH + 1], [O, SY + O, D - TH + 1], [-O, SY + O, D - TH + 1], { ...SUN, id: m.id() });
  m.push().move(0, SY, D + 0.1).rotZ(0.012); shield(m, false); dogs(m); m.pop();
  if (night > 0.02) { const id = m.id(), o = { ...SUN, id }; for (const [a, off, half] of walls) { m.push().rotY(a).move(0, H, off + 0.12); m.quad([-half, -0.1, 0], [half, -0.1, 0], [half, 0.5, 0], [-half, 0.5, 0], o); m.pop(); }
    for (const [s, x0, y0, x1, y1] of SEAMS) if (roll(x0 + y0, 77) < night) { const [a, off] = walls[s], w = 0.18 + 0.16 * roll(y0 + x1, s), v = y1 > y0, X = (x0 + x1) / 2, Y = (y0 + y1) / 2; m.push().rotY(a).move(0, 0, off + 0.1); m.poly([[x0, y0, 0], [X + (v ? w : 0), Y - (v ? 0 : w), 0], [x1, y1, 0], [X - (v ? w : 0), Y + (v ? 0 : w), 0]], o); m.pop(); }
    for (const [a, off, half, s] of walls) for (const [i, [x, y, face]] of TIES.entries()) if (Math.abs(x) < half - 2 && !(face && !s) && roll(i, s + 90) < 0.6 * night) { m.push().rotY(a).move(0, 0, off + 0.05); tie(m, x * (s % 2 ? 0.8 : 1), y, 0.5, o); m.pop(); } }
  m.push().move(-W * 0.42, H + SQ.LID, D * 0.35).rotY(0.7); weight(m, 2); m.pop();
}
// ── выбито ── щит лицом вниз, как упал: одним краем на кочке; скобы разогнуты, гиря в траве
export function broken(m, g) {
  const lay = (x, z, a, f) => { const [X, Z] = out(x, z), e = 9, gx = (g(X + e, Z) - g(X - e, Z)) / (2 * e), gz = (g(X, Z + e) - g(X, Z - e)) / (2 * e); m.push().move(X, g(X, Z), Z).rotX(Math.atan(gz)).rotZ(-Math.atan(-gx)).rotY(a); f(); m.pop(); };
  lay(3, 47, TURN + 0.31, () => { m.move(0, 0.9, 0).rotX(Math.PI / 2 + 0.05); shield(m, true); });
  lay(-31, 9, 0.8, () => { m.move(0, 2.6, 0).rotX(1.35); weight(m, 1.7); });
  for (const [x, z, a] of [[9, 29, 0.4], [-8, 27, 2.1], [15, 34, 1.2]]) lay(x, z, a, () => { m.tube([[-2, 1.4, 0], [-1.8, 0.4, 0.2], [0.6, 0.35, 0], [2.4, 0.6, -0.5], [2.8, 1.7, -0.6]], 0.4, 4, T(0.12)); });
}
// ── неподвижное ── полосы, дом. Сгорело кольцо — проём пуст: щит был деревянный
export function buildSquare(m, g, o = {}) {
  for (const q of RAYS) strip(m, g, q, q.r0, q.L, 1, 0.42, { ...NIGHT, id: 0 }, 0.5);
  { const n = 10, a = SQ.D + 1.6; for (let k = 0; k < n; k++) { const x0 = -15 + 30 * k / n, x1 = -15 + 30 * (k + 1) / n, d = x => 5 + 3.6 * roll(Math.round(x * 3), 71), P = (x, z) => { const [X, Z] = out(x, z); return [X, g(X, Z) + 0.4, Z]; }; m.quad(P(x0, a + d(x0)), P(x1, a + d(x1)), P(x1, a), P(x0, a), { ...NIGHT, id: 0 }); } }   // нижняя щель выжгла полоску под самым щитом
  house(m, g); buildHouse(m, g); m.pop();
  if (o.hot) { const q = out(-31, 9); m.push().move(q[0], g(...q) + 2.6, q[1]).rotX(1.35); weight(m, 1.7); m.pop(); }
  return m;
}
// ── столб ── остаток изгороди на пути луча: сторона к дому сгорела в уголь, за ним трава цела
export function buildPost(m, g) {
  const [x, z] = POST_AT, q = RAYS[POST], a = Math.atan2(-q.dx, -q.dz), y = g(x, z); m.push().move(x, y, z).rotZ(0.05).rotY(a); const r = 1.35, h = 21;
  m.box(-r, -2, -r, r, h, r, { ...T(0.62), skip: 'dfu' }); m.quad([-r, h, r], [r, h, r], [r, h + 0.8, -r], [-r, h + 0.8, -r], T(0.7)); m.quad([-r, -2, r], [r, -2, r], [r, h, r], [-r, h, r], { ...NIGHT, id: m.id() });
  for (const [yy, s] of [[16, 1], [8, -1]]) { m.box(s > 0 ? r : -r - 3.5, yy - 0.9, -0.6, s > 0 ? r + 6 : -r, yy + 0.9, 0.6, T(0.5)); }                     // обломки прожилин
  m.tube([[-r - 0.2, 12.4, 0.5], [0, 12.7, -r - 0.25], [r + 0.2, 12.3, 0.4], [r + 1.6, 11.2, 0.9], [r + 2.3, 8.6, 0.6], [r + 1.7, 5.4, 1.4], [r + 3.2, 2.4, 2.2], [r + 5.4, 1.2, 1.6]], 0.16, 4, T(0.3));                                                  // проволока, что держала прожилину
  m.pop(); return m;
}
// ── живое ── света два состояния и сумерки между ними; лучи по земле, и в луче — сам странник
export const nightOf = E => { const s = E.sky; return s ? (s.night ? 1 : smooth(cl(1 - (s.sun ?? 1) / 0.5))) : 0; };
const N = 12;                                                                              // ступеней у сумерек
export function liveSquare(m, tk, E, g, mem) {
  const up = (E.rise || 0) > 0, night = up ? 0 : nightOf(E), k = Math.round(night * N) / N, key = up ? 'up' : 'in' + k; lit = up ? 0 : 1;
  if (mem.key !== key) { mem.key = key; mem.m = (mem.m || new Mesh()).clear(); if (up) broken(mem.m, g); else { house(mem.m, g); shut(mem.m, k); mem.m.pop(); } } m.stamp(mem.m, { keep: true });
  if (up) return;
  const d = Math.hypot(E.x, E.z);
  if (k > 0 && d < 900) for (const q of RAYS) {
    const along = E.x * q.dx + E.z * q.dz, off = Math.abs(E.x * q.dz - E.z * q.dx), half = 0.35 + along * q.w * 0.5, end = q.i === POST ? q.L : q.L - 8;
    const lay = (M, r1) => strip(M, g, q, q.r0, r1, 0.62, 0.75, { tone: 0.32, code: C.GROUND, emis: 0, id: 0 }, 0, r => k * (0.2 + 0.62 * Math.exp(-(r - 20) / 95)));
    if (along > q.r0 && along < end && off < half + 2.4) lay(m, Math.max(q.r0 + 1, along - 2));                                                             // он в луче: дальше темно
    else { const M = (mem.rays ||= [])[q.i] ||= { k: -1, m: new Mesh() }; if (M.k !== k) { M.k = k; lay(M.m.clear(), end); } m.stamp(M.m, { id: 0 }); }
  }
  // нагретый бетон потрескивает — изредка, и только вблизи
  const t = tk / 60; if (mem.next === undefined) mem.next = t + 4; if (t > mem.next) { mem.next = t + 5 + roll(tk, 3) * 9; if (d < 95 && !E.paper) hit(E, 'stone', 0, 0, { R: 100, lv: 0.05, rate: 1.7 + roll(tk, 5) * 0.8, soft: 0.6 }); }
}
let lit = 1;
// упор — по периметру, кругами с нахлёстом: глаз не подходит к бетону ближе трёх единиц (кругами в середине стена оставалась «мягкой», и в неё входили)
const FEET = (() => { const r = 6, X = SQ.W + 3.4 - r, Z = SQ.D + 3.4 - r, P = []; for (let x = -X; x <= X + 0.01; x += X / 4) P.push([x, -Z], [x, Z]); for (let z = -Z + Z / 3; z < Z - 0.01; z += Z / 3) P.push([-X, z], [X, z]); return [...P.map(q => [...q, r]), [0, 0, 14]].map(([x, z, k]) => { const [a, b] = out(x, z); return [+a.toFixed(1), +b.toFixed(1), k]; }); })();
const [lx, lz] = out(0, SQ.D + 30), dusk = p => (p < 0.42 ? 0.05 : p < 0.55 ? 0.05 + (p - 0.42) / 0.13 * 0.33 : p < 0.92 ? 0.38 : 0.38 - (p - 0.92) / 0.08 * 0.33);
export const ROWS = [
  ['path_square', SQ.AT, { stone: true }, buildSquare, 1, [0, 0], FEET, [-60, 74, -74, 60], { live: liveSquare, lives: [], view: [150, 6], lamps: [{ x: lx, y: 2, z: lz, r: 58, k: 0.5, breath: 0, flicker: 0, ph: 0, dot: false, at: k => ({ x: lx, y: 2, z: lz, k }), stop: (p, hot) => (hot || !lit ? 0 : dusk(p)) }] }],
  ['path_square_post', SQ.AT, { of: 'path_square' }, buildPost, 1, [0, 0], [[+POST_AT[0].toFixed(1), +POST_AT[1].toFixed(1), 2.4]], null, {}],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
