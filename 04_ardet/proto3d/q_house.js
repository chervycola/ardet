// ═══════════════════════════════════════
// ДОМ СНАРУЖИ — «Единственный целый дом на старых улицах: стены, крыша, дверь. Окна тёмные, внутри никого. Здесь просыпаются» (src/world/house.js:243). Слово автора 02.01.2027: «делай дальше по очереди
// объекты на качество»; мерка — weave/QUALITY_2027-01-02.md. Комната, дверь, проёмы и упоры — прежние, в wakehouse.js; здесь то, что видно с улицы. Движение и мелочь вблизи — q_house_live.js.
//   Цел он потому, что сложен из чужого. Нигде это не сказано; кто обошёл городок, узнаёт сам — у каждой вещи недостача видна на месте:
//     барабан под низким углом — от шестой колонны библиотеки: стоит огрызок, на ступенях лежит один барабан, остального нет; та же толщина, те же каннелюры;
//     ступень — полка оттуда же, из пролёта, где «книг — 0» и полок нет: как раз от колонны до колонны; по кромке держатели ярлыков;
//     жесть на крыше — щит товара с упавшего билборда: «продукта уже нет», на месте его пустая рамка, 23 на 7, и четыре болта (townroad_a.js buildBillboard). Лежит лицом вниз: что на нём, с улицы не видно;
//     труба на углу — вторая у канцелярии: такая же висит у неё слева, а справа нет (buildOffice); ставня на одной петле — дверца её приёмного окна: «Других окон нет»;
//     косяки и полка над дверью — церковная скамья: в церкви цел алтарь, а скамей нет; кирпич печной трубы — с каланчи, побелкой куда попало;
//     светлое окно сзади — холст из театра, где стоит дверь, нарисованная той же рукой (theater.js doorForm). Из всех окон дома горит одно, и то написано краской.
//   Своё у дома — дверь и дощечка над ней: наряд, с чем отсюда бежать на пожар. Такие прибивали над входом в каждой избе: «over each doorway there is a rough-fir board, on which is branded… the rudest resemblance of
//   a bucket, a hatchet, a saw, a ladder» (Household Words, XIV, с. 545). На нашей лестница; она висит на западной стене, и ступеньки у неё не хватает.
//   Кренится дом к востоку, под горку: барабан тяжёлый, ушёл в землю и потянул угол за собой. Прямо стоят двое — дверь и печная труба: у них своё основание.
//   Доски разного возраста; свежая — одна, и после каждого возвращения другая: чинят, пока спишь.
//   Пожар берёт чужое и оставляет своё: дверь, а над ней — с чем бежать (houseAfter; развалина — ruin_home.js). Чинить больше нечего, а на обугленной ступени лежит новая доска.
// Наше: что всё это сошлось в одном доме. Меры — дома (wakehouse.js HS): единица — четырнадцать сантиметров, строка ×2; x — вправо для смотрящего с улицы, z — к улице, ноль — середина фасада у земли. Чистый модуль
// (test/q_house.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, TAU } from './inks.js';
import { HS, buildWakeHouse } from './wakehouse.js';
import { cl, mix, smooth, roll } from './roadkit.js';
import { burnMem } from './burn.js';

// ── МЕЛОЧЬ ЛЕПКИ ── грань сама встаёт лицом в сторону out: обход точек любой
export const NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export function F(m, P, out, o) {
  let x = 0, y = 0, z = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return m.poly(x * out[0] + y * out[1] + z * out[2] < 0 ? P.slice().reverse() : P, o);
}
export const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], disc = (x, y, r, n = 7, q = r) => Array.from({ length: n }, (_, k) => [x + r * Math.cos(k / n * TAU), y + q * Math.sin(k / n * TAU)]), seq = (n, f) => Array.from({ length: n }, (_, k) => f(k));
const ink = (m, tone, more) => T(tone, { id: m.id(), ...more }), mid = L => [0, 1, 2].map(i => L.reduce((s, p) => s + p[i], 0) / L.length);
// тело между контурами P и Q: бока и торцы ('p', 'q'), лицом от середины; part(k) — во сколько раз грань светлее краски, 0 — нет её
export function body(m, P, Q, o, part = () => 1, caps = 'q') {
  const id = o.id ?? m.id(), c = mid([...P, ...Q]), put = (L, k) => { const q = part(k); if (q) F(m, L, mid(L).map((v, i) => v - c[i]), { ...o, tone: Math.min(1, o.tone * q), id }); };
  P.forEach((p, k) => { const l = (k + 1) % P.length; put([p, P[l], Q[l], Q[k]], k); }); for (const k of caps) put(k === 'p' ? P : Q, k); return m;
}
// полоса выпуклого контура: от a до b по первой координате
const slice = (L, a, b) => { for (const [v, s] of [[a, 1], [b, -1]]) L = L.flatMap((p, i) => { const q = L[(i + 1) % L.length], P = (p[0] - v) * s >= 0, Q = (q[0] - v) * s >= 0; return [...(P ? [p] : []), ...(P !== Q ? [[v, p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0])]] : [])]; }); return L; };

// ── КРЕН ── оболочка повёрнута целиком: верх ушёл к востоку, восточный край ниже
export const LEAN = 0.034; const LC = Math.cos(LEAN), LS = Math.sin(LEAN);
export const tilted = (m, f) => { m.push().move(0, 3, 0).rotZ(-LEAN).move(0, -3, 0); f(m); m.pop(); return m; };
const own = (x, y) => [x * LC - (y - 3) * LS, x * LS + (y - 3) * LC + 3];  // точка дома → в осях оболочки
// стены: at — точка по (вдоль, вверх, наружу), out — куда смотрит; вдоль — вправо для того, кто перед ней стоит. К стене подходят в упор, на полединицы, поэтому тёс утоплен в толщу (IN): на высоте глаз за упор
// не торчит ничего. С запада стена кренится внутрь, запаса меньше
const IN = 0.46;
export const WALL = {
  s: { at: (u, v, n) => [u, v, n - IN], out: [0, 0, 1], u: [-HS.W, HS.W] }, n: { at: (u, v, n) => [-u, v, -HS.D - n + IN], out: [0, 0, -1], u: [-HS.W, HS.W] },
  w: { at: (u, v, n) => [-HS.W - n + 0.08, v, u - HS.D], out: [-1, 0, 0], u: [0, HS.D] }, e: { at: (u, v, n) => [HS.W + n - IN, v, -u], out: [1, 0, 0], u: [0, HS.D] },
};
export const on = (m, w, L, n, o) => F(m, L.map(p => w.at(p[0], p[1], p[2] ?? n)), w.out, o);  // рисунок на стене: [вдоль, вверх] на вылете n
// доска: середина (u, v), полуразмеры, поворот, от стены, толщина
function plank(m, w, u, v, a, b, rot, n, t, o) { const c = Math.cos(rot), s = Math.sin(rot), L = rect(-a, -b, a, b).map(([x, y]) => [u + x * c - y * s, v + x * s + y * c]); body(m, L.map(p => w.at(...p, n)), L.map(p => w.at(...p, n + t)), o, k => (k === 'q' ? 1 : k === 2 ? 1.2 : 0.55)); }
// брус с фаской: ребро у толстого — двойное
function beam(m, w, u0, u1, v0, v1, n, o) { const c = 0.16, S = u => [[v0, 0], [v0, n], [v1 - c, n], [v1, n - c], [v1, 0]].map(([v, k]) => w.at(u, v, k)), A = S(u0), B = S(u1); body(m, A, B, o, k => (k === 0 ? 0.4 : k === 2 || k === 4 ? 0 : 1), 'pq'); F(m, [A[2], B[2], B[3], A[3]], [w.out[0], 1, w.out[2]], ink(m, Math.min(1, o.tone + 0.16))); }

// ── КРЫША ── скаты крутые, свес короткий; щепа между стропилами просела, посередине провис и конёк
export const ROOF = { TOP: 36, WALL: 18.6, EAVE: 1.5, SIDE: 19.3 };
const SLOPE = (ROOF.TOP - ROOF.WALL) / (HS.D / 2), RUN = HS.D / 2 + ROOF.EAVE, RL = Math.hypot(RUN, RUN * SLOPE); export const NY = RUN / RL, NZ = RUN * SLOPE / RL, EDGE = ROOF.TOP - RUN * SLOPE;  // длина ската, нормаль к нему, высота свеса
const sagX = x => 1.35 * Math.max(0, 1 - (x / ROOF.SIDE) ** 2), between = x => (Math.abs(x) >= 18 ? 0 : 0.42 * Math.sin(Math.PI * (x + 18) / 6) ** 2), skew = (s, z) => (s > 0 ? z : -HS.D - z);  // s — скат: 1 к улице, −1 назад
const lineY = (z, d = 0) => ROOF.TOP - Math.abs(HS.D / 2 + z) * SLOPE - d;  // плоскость ската над точкой, без провиса
// точка ската: u — от свеса к коньку, t — над обрешёткой; stiff — жёсткое: между стропилами не проседает
function onRoof(s, x, u, t = 0, stiff = false) { const y = mix(EDGE, ROOF.TOP, u) - sagX(x) * smooth(u) - (stiff ? 0 : between(x) * (1 - 0.3 * u)); return [x, y + t * NY, skew(s, mix(ROOF.EAVE, -HS.D / 2, u) + t * NZ)]; }
function shingles(m, s, rows, cols, seed, tone, bald = 0) {
  const X = i => mix(-ROOF.SIDE, ROOF.SIDE, i), lay = (a, b, u, v, t0, t1, o, stiff) => F(m, [onRoof(s, a, u, t0, stiff), onRoof(s, b, u, t0, stiff), onRoof(s, b, v, t1, stiff), onRoof(s, a, v, t1, stiff)], [0, NY, s * NZ], o), deck = ink(m, 0.05);
  for (let i = 0; i < 6; i++) lay(X(i / 6), X((i + 1) / 6), 0, 1, -0.35, -0.35, deck, true);  // обрешётка: в щель не видно неба
  for (let k = 0; k < rows; k++) { const cut = seq(cols + 1, i => X(i / cols) + (i && i < cols ? (roll(i + k * 31, seed) - 0.5) * 1.9 : 0)), v = (k + 1) / rows; let id = m.id();
    for (let i = 0; i < cols; i++) { if (i && roll(i * 7 + k, seed + 1) < 0.5) id = m.id();  // щепа от щепы — чертой, но не каждая: гладь тоже нужна
      const a = cut[i], b = cut[i + 1], u = k / rows + (roll(i + k * 17, seed + 2) - 0.5) * 0.026 - 0.012; if (bald && k && roll(i * 3 + k * 5, seed + 4) < bald) { lay(a, b, k / rows, v, 0.1, 0.1, { ...NIGHT, id: m.id() }); continue; }
      lay(a, b, u, v, 0.62, 0.2, T(tone + 0.07 * (roll(i + k * 13, seed + 3) - 0.5), { id })); if (!k) F(m, [onRoof(s, a, u, 0.62), onRoof(s, b, u, 0.62), onRoof(s, b, u, 0.05), onRoof(s, a, u, 0.05)], [0, -0.4, s], T(0.34, { id })); } }
}
// щит товара: 23 на 7, дыры — против болтов рамки. Щепа под ним просела, он — нет. Точка: a — вдоль, b — к коньку. Левый нижний угол отстал — он живой (q_house_live.js)
export const PANEL = { W: 23, H: 7, X: -3.4, U: 0.56, ROT: 0.045, BOLTS: [[1.4, 1.4], [21.4, 1.4], [1.4, 5.4], [21.4, 5.4]], LOOSE: [3.6, 2.8] };
export const panelAt = (a, b, t = 0.95) => { const { W, H, X, U, ROT } = PANEL, c = Math.cos(ROT), q = Math.sin(ROT); return onRoof(1, X + (a - W / 2) * c - (b - H / 2) * q, U + ((a - W / 2) * q + (b - H / 2) * c) / RL, t, true); };
function panel(m) {
  const { W, H, LOOSE: [la, lb] } = PANEL, P = panelAt, half = [ink(m, 0.36), ink(m, 0.33)], edge = m.id(), put = (L, t, o) => F(m, L.map(p => P(...p, t)), [0, NY, NZ], o), of = (a, tone) => T(tone, { id: half[a < W / 2 ? 0 : 1].id }), rim = (a, b, c, d, out, tone) => F(m, [P(a, b), P(c, d), P(c, d, 0.3), P(a, b, 0.3)], out, T(tone, { id: edge }));
  for (let i = 0; i < 6; i++) { const a = W * i / 6, b = W * (i + 1) / 6; put(i ? rect(a, 0, b, H) : [[la, 0], [b, 0], [b, H], [0, H], [0, lb]], 0.95, half[i < 3 ? 0 : 1]); rim(i ? a : la, 0, b, 0, [0, -0.4, 1], 0.3); } rim(0, lb, 0, H, [-1, 0, 0], 0.5); rim(W, 0, W, H, [1, 0, 0], 0.3);
  // изнанка: цинк местами светлее, от кромок ржа; из-под дыр потёк
  for (const [a, b, w, h, t] of [[2.6, 3.9, 5.2, 1.5, 0.5], [7.4, 1.6, 3.6, 0.9, 0.46], [13, 3.2, 6.4, 1.7, 0.46], [17.2, 1.2, 2.6, 1, 0.5], [4.2, 0, 3.4, 0.6, 0.22], [18.8, 6.2, 4.2, 0.8, 0.22], [21.8, 2.6, 1.2, 1.6, 0.22]]) put(rect(a, b, a + w, b + h), 0.97, of(a, t));
  for (const [a, b] of PANEL.BOLTS.slice(1)) { put(disc(a, b, 0.36), 0.99, { ...NIGHT, id: m.id() }); if (b > 3) put([[a - 0.14, b - 0.3], [a + 0.2, b - 0.3], [a + 0.06, b - 3.2]], 0.98, of(a, 0.3)); }
}
function roof(m) {
  shingles(m, 1, 9, 11, 3, 0.17); shingles(m, -1, 8, 10, 8, 0.14, 0.05); panel(m); const S = ROOF.SIDE;
  for (const s of [1, -1]) {  // изнанка свеса, хвосты стропил, причелины
    const q = (x, z, d) => [x, lineY(z, d), skew(s, z)]; F(m, [q(-S, 1.5, 0.1), q(S, 1.5, 0.1), q(S, -0.6, 0.1), q(-S, -0.6, 0.1)], [0, -1, 0], T(0.1));
    for (const [i, x] of [-12, -6, 0, 6, 12].entries()) { const e = 1.15 + 0.5 * roll(i + 1, s + 5), w = 0.46, X = x * 0.975, R = (z, d, f) => [q(X - w, z, 0.1), q(X + w, z, 0.1), q(X + w, f, d), q(X - w, f, d)]; body(m, R(-0.2, 1.6, -0.2), R(e, 1.5, e - 0.3), T(0.3), k => (k === 'q' ? 2 : k === 2 ? 0.5 : k ? 1 : 0)); }
    for (const k of [-1, 1]) { const L = x => [[1.65, -0.25], [-15, -0.35], [-15, 2.15], [1.65, 1.85]].map(([z, d]) => q(x, z, d)); body(m, L(k * S), L(k * (S + 0.28)), T(k < 0 ? 0.5 : 0.42), j => (j === 1 ? 0 : j === 2 || j === 'p' ? 0.3 : 1), 'pq'); }
  }
  m.tube(seq(7, i => { const x = mix(-20.9, 19.4, i / 6); return [x, ROOF.TOP + 0.55 - sagX(x), -HS.D / 2]; }), u => 0.86 - 0.1 * u, 6, { ...T(0.34), cap: true, hatch: 'along' });  // конёк — бревно с торчащим концом
}

// ── СТЕНЫ ── тёс внахлёст: низ доски отстаёт, верх уходит под соседнюю; возраст — тоном
const SILL = 2.7, ROW0 = 3.9, ROW_H = 1.7, hole = (x0, x1, y0, y1, f = 1) => { const c = own((x0 + x1) / 2, (y0 + y1) / 2), w = (x1 - x0) / 2 + 0.3, h = (y1 - y0) / 2 + 0.3; return [f * c[0] - w, f * c[0] + w, c[1] - h, c[1] + h]; };  // проём — в осях стены, с припуском под наличник
const HOLES = { s: [[-6.4, 6.4, -4, HS.DOOR.y1 + 2.3], ...HS.WIN_S.map(([a, b]) => hole(a, b, ...HS.WIN_Y))], n: [hole(...HS.WIN_N, ...HS.WIN_Y, -1)], w: [], e: [] }, SEED = { s: 21, n: 34, w: 45, e: 56 }, AGE = r => (r < 0.18 ? 0.36 : r < 0.42 ? 0.64 : 0.49);
// свежая доска одна, и такой останется: вещей, что меняются, пока странника нет, уже четыре (weave/LINKS.md). [стена, ряд, кусок]; freshAt — 0: прибита только что, null — старая
export const FRESH = [['s', 1, 2], ['w', 1, 1], ['n', 4, 0]];
export const freshAt = (trips, k) => (k ? null : 0);
// одной доски нет: с востока, у самой земли — нижние гниют первыми; в дыре кладка
export const GONE = { side: 'e', k: 1, i: 1, y: ROW0 + ROW_H };
// куски досок стены: k — ряд, i — который в ряду, p, q — от и до, y, t — низ и верх, tl — перекос, dn — отстал, tone, age — возраст свежей
export function boardsOf(side) {
  const [U0, U1] = WALL[side].u, seed = SEED[side], out = [];
  for (let k = 0; k < 9; k++) { const a = ROW0 + k * ROW_H, cuts = [U0]; while (cuts.at(-1) < U1 - 9) cuts.push(cuts.at(-1) + 8 + 9 * roll(k * 5 + cuts.length, seed)); if (U1 - cuts.at(-1) < 6 && cuts.length > 1) cuts.pop(); cuts.push(U1);
    for (let i = 0; i + 1 < cuts.length; i++) { if (side === GONE.side && k === GONE.k && i === GONE.i) continue; const f = FRESH.findIndex(q => q[0] === side && q[1] === k && q[2] === i), age = f < 0 ? null : freshAt(burnMem.trips || 0, f); let L = [[cuts[i], cuts[i + 1], a, a + ROW_H]];
      for (const [x0, x1, y0, y1] of HOLES[side]) L = L.flatMap(([p, q, y, t]) => (q <= x0 || p >= x1 || t <= y0 || y >= y1 ? [[p, q, y, t]] : [[p, x0, y, t], [x1, q, y, t], [Math.max(p, x0), Math.min(q, x1), y, y0], [Math.max(p, x0), Math.min(q, x1), y1, t]].filter(([b, c, d, e]) => c - b > 0.1 && e - d > 0.12)));
      const tl = (roll(k * 3 + i, seed + 4) - 0.5) * 0.16 / (cuts[i + 1] - cuts[i]), dn = age === 0 ? 0.1 : 0.07 * (roll(k + i * 3, seed + 5) - 0.5), tone = age === null ? AGE(roll(k * 11 + i, seed + 2)) + 0.06 * (roll(k + i * 7, seed + 3) - 0.5) : mix(0.86, 0.5, cl(age / 4)); for (const [p, q, y, t] of L) out.push({ k, i, p, q, y, t, tl: tl * (q - p), dn, age, tone }); } }
  return out;
}
export const rise = (B, v) => mix(0.46, 0.19, (v - B.y) / (ROW_H + 0.2)) + B.dn;  // вылет доски на высоте v
function walls(m) {
  for (const side in WALL) { const w = WALL[side], ids = {}; for (const B of boardsOf(side)) { const { p, q, y, t, tl, dn } = B, id = ids[B.k * 9 + B.i] ||= m.id(), fresh = B.age === 0; on(m, w, [[p, y - tl, 0.44 + dn], [q, y + tl, 0.44 + dn], [q, t + 0.2 + tl, 0.17 + dn], [p, t + 0.2 - tl, 0.17 + dn]], 0, fresh ? { ...BONE, id } : T(B.tone, { id }));
    if (y > 9) F(m, [[p, y - tl, 0.44 + dn], [q, y + tl, 0.44 + dn], [q, y + tl, 0], [p, y - tl, 0]].map(c => w.at(...c)), [0, -1, 0], T(0.1, { id }));  // ниже глаз испода не видно
    if (fresh && q - p > 4 && t - y > 1) { const L = q - p, o = T(0.3, { id }), P = (u, v) => [u, v, rise(B, v) + 0.01]; for (const [a, b, v, d, h] of [[0.03, 0.55, 0.5, 0.06, 0.05], [0.4, 0.98, 0.92, -0.05, 0.05], [0.12, 0.8, 1.3, 0.03, 0.04]]) on(m, w, [P(p + L * a, y + v), P(p + L * b, y + v + d), P(p + L * b, y + v + d + h), P(p + L * a, y + v + h)], 0, o); on(m, w, disc(p + L * 0.66, y + 0.72, 0.26, 7, 0.16).map(c => P(...c)), 0, o); } } }  // волокно и сучок
  for (const [w, a, b, n, t] of [['s', -18.3, -6.3, 1, 0.4], ['s', 6.3, 18.3, 1, 0.4], ['n', -18.3, 18.3, 1, 0.34], ['w', -0.5, 30.5, 0.64, 0.3], ['e', -0.5, 30.5, 1, 0.34]]) beam(m, WALL[w], a, b, SILL, ROW0 + 0.2, n, T(t));  // обвязка: у двери прервана
  for (const side in WALL) for (const i of [0, 1]) plank(m, WALL[side], side === 's' || side === 'n' ? (i ? 17.55 : -17.55) : i ? 29.65 : 0.35, 11, 0.85, 7.1, i ? 0.006 : -0.006, 0.2, 0.28, T(0.66 + 0.1 * roll(i, side.charCodeAt(0))));  // углы — по две доски
}
// фронтоны: над поясом доски стоймя, через одну внахлёст, нижние концы пикой; слуховое окно
function gable(m, side) {
  const w = WALL[side], BELT = 18.5, top = u => lineY(u - HS.D, 0.25), P = (L, n, o) => on(m, w, L, n, o); P([[0.3, 17.5], [29.7, 17.5], [29.7, top(0.3)], [15, top(15)], [0.3, top(0.3)]], 0.12, ink(m, 0.42));
  for (let i = 0; i < 11; i++) { const a = 0.5 + 29 * i / 11, b = a + 29 / 11, over = i % 2, e = over ? 0.28 : 0, k = over ? 0.62 : 0.3, v = BELT + 0.3 + (roll(i, 61) - 0.5) * 0.5, r = roll(i, 62), o = ink(m, r < 0.16 ? 0.42 : r > 0.76 ? 0.6 : 0.5 + 0.06 * (roll(i, 63) - 0.5)); if (top(a) < v + 0.6 && top(b) < v + 0.6) continue;
    P([[a - e, v], [(a + b) / 2, v - 0.9], [b + e, v], [b + e, top(b + e)], ...(a < 15 && b > 15 ? [[15, top(15)]] : []), [a - e, top(a - e)]], k, o); if (over) for (const [x, d] of [[a - e, -1], [b + e, 1]]) F(m, [[x, v, k], [x, top(x), k], [x, top(x), 0.3], [x, v, 0.3]].map(c => w.at(...c)), side === 'w' ? [0, 0, d] : [0, 0, -d], T(0.2, { id: o.id })); }
  const h = 1.9, L = [[-h, 23.2], [h, 23.2], [h, 27.6], [0, 29.1], [-h, 27.6]], big = L.map(([x, y]) => [x * 1.26, 25.7 + (y - 25.7) * 1.17]), at = (c, n) => w.at(15 + c[0], c[1], n), o = ink(m, 0.6); P(L.map(([x, y]) => [15 + x, y]), 0.7, NIGHT);
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; F(m, [at(L[i], 1.02), at(L[j], 1.02), at(big[j], 1.02), at(big[i], 1.02)], w.out, o); F(m, [at(L[i], 1.02), at(L[j], 1.02), at(L[j], 0.66), at(L[i], 0.66)], i ? [0, -1, 0] : [0, 1, 0], T(0.2, { id: o.id })); } for (let k = 0; k < 4; k++) { const y = 23.9 + k * 1.05; P([[13.3, y, 0.96], [16.7, y + 0.06 * (k % 2), 0.96], [16.7, y + 0.62, 0.72], [13.3, y + 0.62, 0.72]], 0, ink(m, 0.4)); }
  beam(m, w, 0.2, 29.8, BELT - 1.1, BELT - 0.1, 0.74, T(side === 'w' ? 0.52 : 0.4));
}

// ── ПОД ДОМОМ ── камни в ряд, где высоко — в два; под низким углом — барабан колонны
export const DRUM = { X: 16.8, Z: -1.2, R: 3.5, TOP: 2.35 };
function stones(m, g, bare = false) {
  const one = (w, u0, u1, lo, hi, seed, low = false) => { const r = k => roll(seed, 70 + k), h = hi - lo, n = (w === WALL.w ? 0.5 : 0.9) + 0.5 * r(1), o = ink(m, 0.36 + 0.44 * r(2)), P = [[u0 + 0.05 + 0.3 * r(3), lo], [u1 - 0.05 - 0.3 * r(4), lo], [u1, lo + h * (0.35 + 0.4 * r(5))], [u1 - 0.05 - 0.42 * r(6) ** 2, hi - 0.16 * r(7)], [u0 + 0.05 + 0.42 * r(8) ** 2, hi - 0.16 * r(9)], [u0, lo + h * (0.35 + 0.4 * r(10))]];
    on(m, w, P, n, o); if (!low) F(m, [[...P[4], n], [...P[3], n], [P[3][0] - 0.2, P[3][1] + 0.25, n - 0.7], [P[4][0] + 0.2, P[4][1] + 0.25, n - 0.7]].map(c => w.at(...c)), [w.out[0], 1, w.out[2]], { ...o, tone: o.tone + 0.16 }); };
  for (const [side, a, b, seed, a0, b0] of [['s', -18.2, -5.9, 11, -18, -5.9], ['s', 5.9, 13, 12, 5.9, 18], ['n', -18.2, 18.2, 13, -18, 18], ['w', 0, 30, 14, 0, 30], ['e', 5.2, 30, 15, 0, 30]]) { const w = WALL[side]; on(m, w, rect(a0, -4, b0, bare ? 2.2 : SILL + 0.4), 0.2, { ...NIGHT, id: m.id() });  // между камнями темно
    for (let i = 0, u = a; u < b - 0.01; i++) { let e = u + 2.3 + 2.9 * roll(i, seed); if (b - e < 1.9) e = b; const c = w.at((u + e) / 2, SILL, 0), low = v => { const p = w.at(v, 0, 0.7); return g(p[0], p[2]); }, lo = Math.min(low(u), low(e)) - 0.5, hi = 3.1 + (c[1] - 3) * LC - c[0] * LS, k = seed * 50 + i, v = mix(lo, hi, 0.42 + 0.16 * roll(i, seed + 2)), q = e - u > 3.2 ? u + (e - u) * (0.35 + 0.3 * roll(i, seed + 3)) : e;
      if (hi - lo > 3.1 && roll(i, seed + 1) < 0.6) { one(w, u + 0.04, e - 0.04, lo, v, k, true); one(w, u + 0.04, q - 0.04, v, hi, k + 20); if (q < e) one(w, q + 0.04, e - 0.04, v, hi, k + 30); } else if (hi - lo > 0.4) one(w, u + 0.04, e - 0.04, lo, hi, k); u = e; } }
  // барабан ушёл в землю. В сени он не заходит: что под стеной, не лепится; стен не стало (bare) — виден весь
  const { X, Z, R, TOP } = DRUM, y = Math.min(g(X + R, Z), g(X, Z + R)) - 1, q = (k, h, e = 1) => { const a = (k + 0.5) / 24 * TAU + 0.2, r = R * (k % 2 ? 0.9 : 1) * e; return [X + Math.sin(a) * r, h, Z + Math.cos(a) * r]; }, seen = ([x, , z]) => bare || z > -0.95 || x > 17.05, side = [m.id(), m.id()], rim = m.id(), top = ink(m, 0.68), lid = seq(24, k => q(k, 0, 0.93)).map(p => [p[0], p[2]]), swap = L => L.map(([a, b]) => [b, a]);
  for (let k = 0; k < 24; k++) { const A = q(k, 0), B = q(k + 1, 0), d = [A[0] + B[0] - 2 * X, 0, A[2] + B[2] - 2 * Z]; if (!seen(A) || !seen(B)) continue; F(m, [q(k, y), q(k + 1, y), q(k + 1, TOP - 0.34), q(k, TOP - 0.34)], d, T(k & 1 ? 0.94 : 0.62, { id: side[k & 1] })); F(m, [q(k, TOP - 0.34), q(k + 1, TOP - 0.34), q(k + 1, TOP, 0.93), q(k, TOP, 0.93)], [d[0], 3, d[2]], T(0.84, { id: rim })); }
  for (const L of bare ? [lid] : [swap(slice(swap(lid), -0.5, 9)), swap(slice(swap(slice(lid, 17.45, 99)), -99, -0.5))]) if (L.length > 2) F(m, L.map(([x, z]) => [x, TOP, z]), [0, 1, 0], top);
}

// ── СТУПЕНЬ ── полка библиотеки на двух стопках кирпича; правый конец обуглен — книги горели. Стёрта двумя ямками: одной парой ног
export const STEP = [-6, 6, 0, 2]; const worn = x => 0.3 * Math.exp(-(((Math.abs(x) - 1.02) / 0.5) ** 2));
function step(m, g, burnt = false) {
  const [x0, x1, z0, z1] = STEP, y = HS.FL, b = y - 0.84, lo = Math.min(g(x0, z1), g(x1, z1)) - 0.6, top = ink(m, burnt ? 0.16 : 0.6), nose = ink(m, burnt ? 0.34 : 0.86), face = ink(m, burnt ? 0.1 : 0.5), half = [0, 0.4, 0.75, 1.02, 1.25, 1.6, 2.3, x1], X = [...half.slice(1).map(v => -v).reverse(), ...half];
  for (let i = 0; i + 1 < X.length; i++) { const q = (x, h, z) => [x, y - worn(x) * h, z], [u, v] = [X[i], X[i + 1]], nz = z1 - 0.12, lip = x => [x, y - worn(x) - 0.13, z1]; F(m, [q(u, 0.3, z0), q(v, 0.3, z0), q(v, 1, nz), q(u, 1, nz)], [0, 1, 0], { ...top, tone: top.tone * (1 - 0.75 * (worn(u) + worn(v))) }); F(m, [q(u, 1, nz), q(v, 1, nz), lip(v), lip(u)], [0, 1, 1], nose); F(m, [[u, b, z1], [v, b, z1], lip(v), lip(u)], [0, 0, 1], face); }
  for (const x of [x0, x1]) F(m, [[x, b, z0], [x, b, z1], [x, y - 0.13, z1], [x, y, z0]], [x, 0, 0], x > 0 ? ink(m, 0.07) : face); F(m, [[4.3, y + 0.01, z1 - 0.13], [x1, y + 0.01, z1 - 0.13], [x1, y + 0.01, z0], [5.1, y + 0.01, z0 + 0.4]], [0, 1, 0], { ...top, tone: 0.12 });
  if (!burnt) for (const a of [-5.2, 3.4]) for (const k of [0, 1]) m.box(a + 0.14 * k, mix(lo, b, k / 2), 0.2, a + 1.9 - 0.1 * k, mix(lo, b, (k + 1) / 2), 1.75, T(0.44 - 0.1 * k, { skip: 'bd' })); m.box(-5.8, lo, 0, 5.8, b, 0.35, { ...NIGHT, skip: 'bud' });
}

// ── ПЕЧНАЯ ТРУБА ── кирпич с каланчи: белёные бока смотрят куда попало. after — после пожара: { y0, top } — от печи до слома
const FLUE = [(HS.STOVE.x0 + HS.STOVE.x1) / 2, (HS.STOVE.z0 + HS.STOVE.z1) / 2];
export function chimney(m, after = null) {
  const [cx, cz] = FLUE, r = 2.45, y0 = after ? after.y0 : 29.6, y1 = after ? after.top : 40.2, n = after ? 15 : 8, h = (y1 - y0) / n, box = (a, b, c, d, y, t, o) => m.box(cx + a, y, cz + b, cx + c, y + t, cz + d, o);
  for (let k = 0; k < n; k++) for (let d = 0; d < 4; d++) { const s = Math.sin(d * TAU / 4), c = Math.cos(d * TAU / 4), q = r + 0.05 * (roll(k, 82) - 0.5), y = y0 + k * h, J = (k + d) % 2 ? [-1, -0.3, 0.42, 1] : [-1, 0.14, 1]; for (let i = 0; i + 1 < J.length; i++) { const v = roll(k * 7 + i, d + 81), P = (a, b) => [cx + (c * a + s) * q, b, cz + (c - s * a) * q]; F(m, [P(J[i], y), P(J[i + 1], y), P(J[i + 1], y + h), P(J[i], y + h)], [s, 0, c], ink(m, v < 0.24 ? 0.94 : v < 0.6 ? 0.46 : 0.32)); } }
  if (after) { box(-r, -r, 0.3, r, y1, 1.3, T(0.4, { skip: 'd' })); box(0.3, -0.6, r, r, y1, 0.5, T(0.4, { skip: 'd' })); box(-0.4, -r, r, -0.6, y1, 2.1, T(0.4, { skip: 'd' })); return m; }
  for (const [y, q, t] of [[y1, r + 0.4, 0.5], [y1 + 0.9, r + 0.8, 0.62]]) box(-q, -q, q, q, y, 0.9, T(t)); for (const a of [-2.1, 2.1]) for (const b of [-2.1, 2.1]) box(a - 0.5, b - 0.5, a + 0.5, b + 0.5, y1 + 1.8, 0.7, T(0.34, { skip: 'ud' }));
  m.push().move(cx + 0.15, y1 + 2.5, cz).rotZ(0.03).rotY(0.08).box(-3.1, 0, -3.1, 3.1, 0.5, 3.1, T(0.62)).pop(); box(-2.9, -2.9, 2.9, 2.9, 27, 5.2, T(0.5, { skip: 'udb' })); return m;  // плита на четырёх кирпичах; у кровли — жестяной воротник
}

// ── ДВЕРЬ СНАРУЖИ ── косяки — боковины скамьи, резанные башенками с того же фасада: уступ, два света и круг, щипец, шпиль с краббами; левая цела, правая сломана — как там (town.js buildChurch). Над дверью спинка, аркадой
const lancet = (x, y, w, h) => { const R = seq(4, i => [w * (1 - (i / 3) ** 2), h * (0.55 + 0.15 * i)]); return [[x - w, y], [x + w, y], ...R.map(([a, b]) => [x + a, y + b]), ...R.slice(0, 3).reverse().map(([a, b]) => [x - a, y + b])]; };
const END = { C: 5.5, W: 0.95, STEP: 9.5, TOP: 12.7, TIP: 16.5, N: 0.42 };
export function pew(m, burnt = false) {
  const oak = burnt ? 0.12 : 0.46, pale = burnt ? 0.3 : 0.72, { C, W: w, STEP: sy, TOP, TIP, N } = END, v = w * 0.8, dark = () => ({ ...NIGHT, id: m.id() });
  for (const s of [-1, 1]) { const id = m.id(), q = (L, k, o) => F(m, L.map(p => [s * C + p[0], p[1], N + (p[2] ?? k)]), [0, 0, 1], o), P = [[-w, HS.FL], [w, HS.FL], [w, sy], [v, sy + 0.5], [v, TOP], [-v, TOP], [-v, sy + 0.5], [-w, sy]], f = T(oak, { id });
    for (const L of [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]) q(L.map(i => P[i]), 0, f); for (const i of [1, 2, 3, 5, 6, 7]) { const a = P[i], b = P[(i + 1) % 8]; F(m, [[s * C + a[0], a[1], -0.4], [s * C + b[0], b[1], -0.4], [s * C + b[0], b[1], N], [s * C + a[0], a[1], N]], [b[1] - a[1], a[0] - b[0], 0], T(oak * (i === 2 || i === 6 ? 1.4 : 0.7), { id })); }
    { const l = ink(m, pale), k = dark(); for (const x of [-0.62, -0.22, 0.2, 0.6]) q(rect(x - 0.05, 1.7, x + 0.05, 5.9 - 0.5 * Math.abs(x)), 0.03, l); q(rect(-0.74, 6.3, 0.74, 6.5), 0.03, l); for (const d of [-0.33, 0.33]) q(lancet(d, 7, 0.27, 3.9), 0.03, k); q(disc(0, 11.5, 0.36, 8, 0.42), 0.03, k); }  // внизу складки «льном»
    { const g = ink(m, oak + 0.1); for (const k of [-1, 1]) q([[k * 0.86, TOP - 0.5], [k * 0.66, TOP - 0.5], [-k * 0.06, TOP + 1.35], [k * 0.06, TOP + 1.6]], 0.14, { ...g, tone: g.tone * (k < 0 ? 1 : 0.7) }); q(disc(0, TOP + 0.1, 0.2, 6, 0.24), 0.06, dark()); }
    const tip = s < 0 ? TIP : 14.1, at = y => 0.56 * (TIP + 0.2 - y) / (TIP + 0.2 - TOP), low = tip - (s > 0 ? 0.55 : 0), top = [0, s > 0 ? tip - 0.2 : tip, -0.2], e = m.id(); q([[-at(TOP), TOP, -0.34], [0, TOP, 0.02], top, [-at(tip), low, -0.34]], 0, T(oak + 0.1, { id: e })); q([[at(TOP), TOP, -0.34], [0, TOP, 0.02], top, [at(tip), tip, -0.34]], 0, T((oak + 0.1) * 0.66, { id: e }));
    for (const k of [-1, 1]) for (let i = 0; i < (s < 0 ? 3 : 1); i++) { const y = TOP + 0.95 + i * 0.85, x = k * at(y); q([[x, y], [x + k * 0.36, y + 0.12], [x + k * 0.3, y + 0.5], [x, y + 0.34]], -0.26, ink(m, pale)); }
    if (s < 0) { if (!burnt) m.push().move(-C, TIP, N - 0.24).lathe([[0.06, -0.1], [0.24, 0.16], [0, 0.5]], 5, { smooth: true, ...T(pale) }).pop(); } else F(m, [[C - at(tip), low, N - 0.34], [C, tip - 0.2, N - 0.2], [C + at(tip), tip, N - 0.34], [C, tip - 0.1, 0.1]], [0, 1, 0.5], T(burnt ? 0.2 : 0.95)); }
  m.box(4.55, 9.45, N, 4.95, 9.95, N + 0.16, T(0.16)); m.box(-4.9, 14.15, -0.2, 4.9, 16.35, 0.5, T(oak, { skip: 'bu' })); m.box(-5, 16.35, -0.3, 5, 16.69, 0.9, T(oak + 0.14, { skip: 'b' })); const a = dark(); for (let c = -4; c < 5; c++) if (burnt || Math.abs(c) > 1.7) F(m, lancet(c, 14.45, 0.34, 1.6).map(p => [...p, 0.52]), [0, 0, 1], a);  // скоба для засова; спинка
  return m;
}
// наряд на пожар: еловая дощечка, лестница выжжена и подкрашена красным
export function duty(m) {
  m.push().move(0.1, 15.1, 0.56).rotZ(-0.05); m.box(-1.55, -1.1, 0, 1.55, 1.1, 0.24, ink(m, 0.9)); m.rotZ(-0.5); const r = { tone: 1, code: C.CINNABAR, emis: 0, id: m.id() }, bar = (L) => F(m, L.map(p => [...p, 0.27]), [0, 0, 1], r);
  for (const s of [-1, 1]) bar([[s * 0.45, -1], [s * 0.28, -1], [s * 0.18, 1], [s * 0.35, 1]]); for (let k = 0; k < 5; k++) { const y = -0.78 + k * 0.39, w = mix(0.34, 0.27, k / 4); bar(rect(-w, y - 0.07, w, y + 0.07)); } m.pop(); return m;
}

// ── ОКНА ── наличники: в кренящейся стене окно отвесно
function casing(m, side, x0, x1, rot = 0, tone = 0.6, cap = true) {
  const w = WALL[side], f = side === 'n' ? -1 : 1, [a, b] = own((x0 + x1) / 2, (HS.WIN_Y[0] + HS.WIN_Y[1]) / 2), h = (x1 - x0) / 2, L = f * LEAN, put = (x, y, p, q, r, n, t, d) => plank(m, w, f * a + x - L * y, b + y + L * x, p, q, L + r, n, t, T(tone + d));
  put(-h - 0.52, 0, 0.5, 4.05, 0, 0.04, 0.68, 0); put(h + 0.52, 0, 0.5, 4.05, 0, 0.04, 0.68, -0.06); put(0, h + 0.56, h + 1.2, 0.56, rot, 0.04, 0.74, 0.04); if (cap) put(0, h + 1.26, h + 1.5, 0.16, rot, 0.1, 1.1, 0.14); put(0, -h - 0.3, h + 1.4, 0.2, -rot * 0.4, 0.04, 1.36, 0.16); put(0, -h - 0.78, h + 0.9, 0.28, 0, 0.1, 0.5, -0.14);
}
const casings = m => { casing(m, 's', ...HS.WIN_S[0], 0.012); casing(m, 's', ...HS.WIN_S[1], -0.02, 0.7, false); casing(m, 'n', ...HS.WIN_N, 0.01, 0.5); };

// ── ВТОРАЯ ТРУБА КАНЦЕЛЯРИИ ── тот же диаметр и те же скобы; идёт по самому углу, отвесно, — по ней и видно, как ушёл дом. Воронка ловит с угла крыши, внизу колено в обход цоколя
export const PIPE = { X: -18.3, Z: 0.16, R: 0.62, Y1: 14.9, OUT: [-20.4, 1.5] };
function pipe(m, g) {
  const { X, Z, R, Y1, OUT: [ox, oz] } = PIPE, lo = g(ox, oz) + 0.95; m.tube([[X, Y1, Z], [X, 5.2, Z], [X - 0.9, 3.9, Z + 0.3], [X - 1, lo + 0.9, Z + 0.4], [ox + 0.3, lo + 0.1, oz - 0.5], [ox, lo, oz]], R, 7, { ...T(0.62), hatch: 'along' }); m.push().move(X, Y1 - 0.2, Z + 0.3).lathe([[R * 0.95, 0], [1.15, 1], [1.2, 1.3]], 7, { ...T(0.56), smooth: true }); m.poly(m.ring(7, 1.15, 1.12), NIGHT); m.pop();
  for (const y of [5.6, 13]) m.box(X - 0.74, y, Z - 0.74, X + 0.74, y + 0.8, Z + 0.74, T(0.16, { skip: 'rb' })); F(m, disc(ox, lo, R * 0.8).map(p => [...p, oz + 0.03]), [0, 0, 1], NIGHT);
}
// ── ЛЕСТНИЦА ── на двух крюках по западной стене, выше роста; одной ступеньки нет
export const LADDER = { Y: 13.1, A: 4.6, B: 25.4, GONE: 6, HOOKS: [8.4, 21.8] }, rung = k => mix(LADDER.A + 1.1, LADDER.B - 1.1, k / 9);
function ladder(m) {
  const w = WALL.w, { Y: y, A: a, B: b } = LADDER, o = { ...ink(m, 0.2), cap: true }; for (const [v, d] of [[y, 0], [y + 2.9, 0.06]]) m.tube([w.at(a, v, 0.8), w.at((a + b) / 2, v - 0.4 + d, 0.85), w.at(b, v + 0.1, 0.8)], 0.33, 4, o);
  for (let k = 0; k < 10; k++) if (k !== LADDER.GONE) { const u = rung(k), s = -0.38 * Math.sin(Math.PI * (u - a) / (b - a)), e = 0.12 * (roll(k, 91) - 0.5); m.tube([w.at(u + e, y + s - 0.2, 0.82), w.at(u - e, y + 3.1 + s, 0.82)], 0.2, 3, { ...o, cap: false }); } hooks(m, u => (v, n) => w.at(u, y + v, n));
}
const hooks = (m, at) => { for (const u of LADDER.HOOKS) { const p = at(u); m.tube([p(1.5, 0.3), p(-0.72, 0.5), p(-0.72, 1.25), p(0.3, 1.32)], 0.18, 3, ink(m, 0.66)); } };

// ── СВЕТЛОЕ ОКНО ── сзади, у восточного угла: чёрный холст на подрамнике, окно написано на нём белым — как дверь в театре
export const FLAT = { X: 9.6, Y: 9.4, W: 4.3, H: 4.9, ROT: 0.03 }, flatAt = (u, v, n = 0.82) => { const c = Math.cos(FLAT.ROT), s = Math.sin(FLAT.ROT); return [-FLAT.X + u * c - v * s, FLAT.Y + u * s + v * c, n]; };
function flat(m) {
  plank(m, WALL.n, -FLAT.X, FLAT.Y, FLAT.W, FLAT.H, FLAT.ROT, 0.46, 0.36, T(0.1)); const put = (L, n, o) => on(m, WALL.n, L.map(p => flatAt(...p, n)), 0, o), lit = { ...BONE, id: m.id() }, k = { ...NIGHT, id: lit.id }, leaf = (u, v, r, n = 7, e = 0.22) => put(seq(n * 2, i => { const a = i / n * Math.PI, q = r * (i % 2 ? 1 - e : 1); return [u + q * Math.cos(a), v + q * Math.sin(a) * 0.86]; }), 0.87, k);
  for (const a of [-2.7, 0.16]) for (const [b, c] of [[-2.9, 0.1], [0.42, 3.3]]) put(rect(a, b, a + 2.54, c), 0.84, lit);
  // герань — чёрным по свету: горшок с венчиком, листья низом, головки на длинных стеблях
  put([[-2, -2.9], [-1.1, -2.9], [-0.92, -1.9], [-2.18, -1.9]], 0.87, k); put(rect(-2.3, -1.95, -0.8, -1.66), 0.87, k); for (const q of [[-2.05, -1.2, 0.5], [-1.2, -1.25, 0.46], [-1.6, -0.86, 0.5]]) leaf(...q); for (const [a, b, c, d, r] of [[-1.7, -0.9, -2.1, 0.75, 0.3], [-1.5, -0.8, -1.35, 1.35, 0.34], [-1.3, -1, -0.72, 0.62, 0.26]]) { put([[a - 0.04, b], [a + 0.04, b], [c + 0.04, d], [c - 0.04, d]], 0.87, k); leaf(c, d, r, 5, 0.34); }
}

// ── ВСЁ ВМЕСТЕ ──
export function shell(m, g = () => 0) { stones(m, g); tilted(m, () => { walls(m); gable(m, 'w'); gable(m, 'e'); roof(m); casings(m); ladder(m); flat(m); }); step(m, g); chimney(m); pew(m); duty(m); pipe(m, g); return m; }
export const buildHouse = (m, g = () => 0, opt = {}) => { buildWakeHouse(m, g, opt); return shell(m, g); };

// ── ПОСЛЕ ПОЖАРА ── (ruin_home.js) чужое взял огонь: ни крыши, ни тёса, ни ставни, скамья у двери обуглена. Стоит своё — дверь и дощечка с лестницей над ней. Самой лестницы нет, в стене торчат крюки. Барабан снова сам по себе, как у библиотеки; труба канцелярии легла.
// Жесть съехала с крыши, шов разошёлся, и половина встала у стены — лицом. Видно, что за товар: ботинок, новый. Такие же, стоптанные, — за дверью
const SHEET = { X: -12.3, Z: 3.1, W: 10.6, H: 7, TILT: -0.3 };
function goods(m, g) {
  const { X, Z, W, H, TILT } = SHEET, h = W / 2, N = 8, id = m.id(), bow = x => 0.3 * Math.sin(x * 0.55 + 0.6), P = (u, v, n = 0) => [u, v, bow(u) + n]; m.push().move(X, Math.min(g(X - 5, Z), g(X + 5, Z)) + 0.05, Z).rotY(0.04).rotZ(-0.03).rotX(TILT);
  const put = (L, o, n = 0.05) => { for (let i = 0; i < N; i++) { const q = slice(L, mix(-h, h, i / N), mix(-h, h, (i + 1) / N)); if (q.length > 2) F(m, q.map(([u, v]) => P(u, v, n)), [0, 0, 1], o); } };  // лист повело волной: рисунок идёт по ней
  put(rect(-h, 0, h, H), T(0.6, { id }), 0); for (let i = 0; i < 4; i++) F(m, rect(mix(-h, h, i / 4), 0, mix(-h, h, (i + 1) / 4), H).map(([u, v]) => P(u, v, -0.1)), [0, 0, -1], T(0.2, { id })); for (let i = 0; i < 5; i++) F(m, [[h - 0.05, i * 1.4], [h + 0.2 + 0.7 * roll(i, 95), i * 1.4 + 0.5], [h - 0.05, i * 1.4 + 1.3]].map(([u, v]) => P(u, v)), [0, 0, 1], T(0.5, { id }));
  // ботинок в профиль, носком к двери: голенище, носок, каблук, рант, пять шнурков — ни одной складки
  const k = { ...NIGHT, id: m.id() }, pale = { ...BONE, id: m.id() }; for (const L of [[[-3.1, 1.3], [-0.1, 1.3], [0.1, 3.4], [-0.55, 6.1], [-3, 6.1], [-3.25, 3.4]], [[-0.15, 1.3], [3.5, 1.3], [3.95, 1.75], [3.8, 2.4], [2.6, 2.95], [0.1, 3.4]], [[-3.25, 0.45], [-1.3, 0.45], [-1.4, 1], [-3.35, 1]], [[0.3, 0.78], [3.7, 0.78], [4, 1], [0, 1]]]) put(L, k); put([[-3.35, 1], [4, 1], [3.95, 1.3], [-3.2, 1.3]], pale);
  for (let i = 0; i < 5; i++) { const x = mix(1.25, -0.5, i / 4), v = mix(3, 5.6, i / 4); put([[x - 1.1, v - 0.25], [x + 0.05, v], [x + 0.05, v + 0.17], [x - 1.1, v - 0.08]], pale, 0.08); } for (const L of [[[2.3, 2.6], [3.3, 2.15], [3.4, 2.28], [2.45, 2.72]], [[-2.95, 5.7], [-0.5, 5.7], [-0.52, 5.86], [-2.95, 5.86]]]) put(L, pale, 0.08);
  for (const v of [1.4, 5.4]) put(disc(-h + 1.4, v, 0.36), { ...NIGHT, id: m.id() }, 0.06); for (const L of [[[-h, 6.1], [-h + 1.6, 7], [-h, 7]], [[h - 2.6, 7], [h, 5.2], [h, 7]], [[h - 3, 0], [h, 0], [h, 1]]]) put(L, T(0.16, { id })); m.pop();
}
export function houseAfter(m, g = () => 0) {
  stones(m, g, true); step(m, g, true); pew(m, true); duty(m); goods(m, g); hooks(m, u => (v, n) => [-HS.W + 0.5 - n, LADDER.Y + v, u - HS.D]);
  const Q = [[-20.8, -12.4, 0.5], [-20.2, -7.6, 0.55], [-20.9, -4.2, 1.5], [-19.9, -0.6, 0.6], [-21, 2.6, 0.5]].map(([x, z, h]) => [x, g(x, z) + h, z]); m.tube(Q, PIPE.R, 6, { ...T(0.34), hatch: 'along' }); F(m, disc(Q[4][0], Q[4][1], 0.5).map(p => [...p, Q[4][2] + 0.04]), [0, 0, 1], NIGHT);
  // новая доска — на ступени, где выходят: ниже дверного полотна, дверь над ней ходит свободно
  { const c = Math.cos(0.03), s = Math.sin(0.03), id = m.id(), at = ([x, z], h) => [0.3 + x * c + z * s, HS.FL + h, 1.06 - x * s + z * c], L = rect(-4.9, -0.74, 4.7, 0.74), put = (P, o) => F(m, P.map(p => at(p, h1 + 0.01)), [0, 1, 0], o), h1 = 0.24; body(m, L.map(p => at(p, 0.02)), L.map(p => at(p, h1)), T(0.72), () => 1, ''); F(m, L.map(p => at(p, h1)), [0, 1, 0], { ...BONE, id });
    for (const [a, b, z, w] of [[-4.5, 1.2, -0.36, 0.05], [-1.6, 4.4, 0.1, 0.06], [-3.9, 3, 0.44, 0.04]]) put([[a, z], [b, z + 0.07], [b, z + 0.07 + w], [a, z + w]], T(0.3, { id })); for (const x of [-4.55, 4.35]) for (const z of [-0.42, 0.4]) put(disc(x, z, 0.1, 5), { ...NIGHT, id }); }
  const coal = ink(m, 0.12); for (const [w, u, v, a, r] of [['w', 5, 5.6, 4.2, 0.03], ['w', 18.6, 7.4, 3.9, -0.2], ['s', -15.6, 4.9, 2.2, 0.06], ['n', 13.4, 6.2, 4.2, -0.05]]) plank(m, WALL[w], u, v, a, 0.75, r, w === 'n' ? 0.94 : 0.54, 0.2, coal); return m;  // две-три доски обгорели, да не упали
}
// кладка: кирпич проступает кучками, остальное — копоть. L — [вдоль, вверх, рядов, зерно], n — вылет лица стены, [lo, hi] — докуда она, f — её высота: за слом кирпич не выходит
export function bricks(m, side, L, n, lo, hi, f) {
  for (const [u, v, rows, seed] of L) for (let r = 0; r < rows; r++) { const a = u + (r % 2 ? 1.1 : 0) - 2.2 * Math.round(roll(r, seed)), k = 2 + Math.floor(2.4 * roll(r, seed + 1)) - (r === 0 || r === rows - 1 ? 1 : 0); for (let i = 0; i < k; i++) { const t = roll(r * 5 + i, seed + 2), x0 = Math.max(lo, a + i * 2.2 + 0.06), x1 = Math.min(hi, a + i * 2.2 + 2.14), y = v + r * 1.02; if (x1 - x0 < 0.4 || Math.min(f(x0), f(x1)) < y + 2.4) continue; on(m, WALL[side], rect(x0, y, x1, y + 0.92), n, t < 0.16 ? { ...NIGHT, id: m.id() } : ink(m, t < 0.5 ? 0.34 : t < 0.8 ? 0.5 : 0.66)); } }
}
// по частям, в осях дома, — для проверок
export const PARTS = { stones, walls: m => tilted(m, walls), roof: m => tilted(m, roof), casings: m => tilted(m, casings), step, chimney: m => chimney(m), pew: m => pew(m), duty };
