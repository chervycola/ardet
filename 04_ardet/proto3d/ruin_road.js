// ═══════════════════════════════════════
// ТРАССА И РЕЛЬСЫ НА ВОСТОКЕ В РАЗВАЛИНАХ — мост, поезд, столбы ЛЭП, билборд, транспарант, последний указатель
// (weave/TOWN_RUINS_2026-12-24.md §4). Концы у них разные: мост и поезд разобрали до костей, столб сломался, от билборда осталась лежащая рама,
// от транспаранта — трос, указатель ушёл в песок. Места стоят тесно — поезд, за ним столбы, за ними мост, — и с тропы видны вместе:
// чёрное тело, за ним кружево, над ним одна ровная линия провода.
// Меры — единицы мира (строки ×1): странник 24. Начало — середина места на линии земли; x на восток, z на юг, к идущему.
// Развалина — масса одним номером, целая вещь начерчена: у каждой грани свой.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, TAU, BONE, BONE_D, NIGHT } from './inks.js';
import { TOWN_INK, chalk, pencil } from './townink.js';
import { PAINT, write } from './ink.js';
import { setType } from './type.js';
import { lanternForm } from './q_billboard.js';                                     // билборд: каркас фонарика
import { plate, plateOutline, rebar, chunk, heap, span, ibeam, wire, drift, mossPad, tin, dice, spline, CONC, IRONW, CUT, HOLE, FLAT, KIT } from './ruinkit.js';

const lerp = (a, b, t) => a + (b - a) * t;
const LINE = { tone: 1, code: C.BONE, emis: 0 };                                  // сплошная кость: мел и краска знаков читаются при любом свете
const EARTH = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more });       // насыпь: растром, как земля двора
const WOODY = (v = 0, more) => T(0.2 + v, more);                                  // серое дерево столбов, шпал и досок

// ── ОБЛОМАННЫЙ СТОЛБ БЕТОНА ── низ — контур A [[x, z], …] с юго-западного угла на восток, верх — контур top (уже низа — слом наклонный) на высоте
// H(x, z) с рваным краем. cut — номера сторон, что сломаны: они светлые; прочие — одна масса
function broken(m, A, y0, H, { top = A, cut = [], step = 7, rough = 2.4, seed = 1, ink = CONC(-0.02), brk = CUT(-0.06) } = {}) {
  const F = { ...ink, id: ink.id ?? m.id() }, K = { ...brk, id: m.id() }, rim = [], h = (x, z) => H(x, z) + (hh(Math.round(x * 3), Math.round(z * 3), seed) - 0.5) * 2 * rough;
  A.forEach((a, k) => { const b = A[(k + 1) % A.length], ta = top[k], tb = top[(k + 1) % A.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), at = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    for (let i = 0; i < n; i++) { const p = at(a, b, i / n), q = at(a, b, (i + 1) / n), P = at(ta, tb, i / n), Q = at(ta, tb, (i + 1) / n); m.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [Q[0], h(...Q), Q[1]], [P[0], h(...P), P[1]], cut.includes(k) ? K : F); rim.push([P[0], h(...P), P[1]]); } });
  const c = [0, 1, 2].map(i => rim.reduce((s, p) => s + p[i], 0) / rim.length); c[1] -= rough * 0.8; for (let k = 0; k < rim.length; k++) m.tri(rim[k], rim[(k + 1) % rim.length], c, K);
  return m;
}
const boxAt = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
// упоры повёрнутого тела: ломти вдоль его оси x — лесенкой из прямоугольников (упоры в игре стоят по осям карты). c — середина, ry — поворот, тело — x0…x1 × z0…z1
function slices([cx, cz], ry, x0, x1, z0, z1, n) {
  const c = Math.cos(ry), s = Math.sin(ry), out = []; for (let k = 0; k < n; k++) { const P = [[k / n, z0], [k / n, z1], [(k + 1) / n, z0], [(k + 1) / n, z1]].map(([u, z]) => { const x = lerp(x0, x1, u); return [cx + x * c + z * s, cz - x * s + z * c]; }), X = P.map(p => p[0]).sort((a, b) => a - b), Z = P.map(p => p[1]).sort((a, b) => a - b); out.push([X[0] * 0.8 + X[1] * 0.2, X[3] * 0.8 + X[2] * 0.2, Z[0] * 0.8 + Z[1] * 0.2, Z[3] * 0.8 + Z[2] * 0.2]); } return out;
}
// обломки россыпью: одно пятно под одним номером — крошка, а не камни
function crumbs(m, n, box, size, seed, { g, tone = 0.34, skip = () => false } = {}) {
  const q = dice(seed), o = T(tone, { id: m.id() }); for (let k = 0; k < n; k++) { const x = q(box[0], box[1]), z = q(box[2], box[3]), s = q(size[0], size[1]), a = q(0, TAU); if (skip(x, z)) continue; m.push().move(x, g(x, z), z).rotY(a).rotZ(q(-0.3, 0.3)); chunk(m, s, seed * 17 + k, o); m.pop(); }
}

// ═══════════════════ ОБРУШЕННЫЙ МОСТ ═══════════════════
// Настила нет — над провалом пусто, и прутья с двух опор тянутся друг к другу. Западная опора стоит у всех, как стояла: аэрозоль, маркер,
// записка в плёнке и стопка под ней — на том же месте, лицом туда же (townroad_b.js buildOverpass, мера ×3). Верёвки под мостом нет: снята.
// Восточная раскололась наискось, вдоль прежней тропы к ракете: половина ушла, по сколу идут. Нынешняя тропа огибает опору с востока (townbend.js) — между нею и упавшим пролётом
const PIER_W = { x0: -57, x1: -21, z0: -46.5, z1: -7.5, y: 66 }, SIGN = [25, -3];
// второй и третий абзацы сцены «ВЕРЁВКА ПОД МОСТОМ» — дословно src/world/useActions.js overpass_rope: верёвка снята, а слова на опоре и записка остались
export const NOTE = 'На бетонной опоре, аэрозолем: «ПРЫГАТЬ ОБРАТНО НЕЛЬЗЯ». Рядом, маркером: «Можно. Но больно.»\n\nТам же, ламинированная записка — чужим почерком, ровным: «Тебе не обязательно сегодня. Пожалуйста.» Ламинат свежий. Под ним, стопкой, прежние: почерк тот же, буквы с каждой крупнее.';
const pierNote = m => { m.push().scale(3, 3, 3); TOWN_INK.pier(m, { z: PIER_W.z1 / 3 }); m.pop(); };                             // те же надписи, что до огня
export function buildRuinOverpass(m, g = FLAT) {
  const { x0, x1, z0, z1, y } = PIER_W;
  // ── западная опора: чёрное тело, оголовок со сколотым углом, из него — прутья в сторону восточной ──
  broken(m, boxAt(x0, x1, z0, z1), -18, () => y, { rough: 0, step: 60, ink: CONC(-0.1) });
  broken(m, [[x0 - 3, z1 + 4.2], [x1 + 3, z1 + 4.2], [x1 + 3, z0 + 9], [x1 - 9, z0 - 4.2], [x0 - 3, z0 - 4.2]], y, (x, z) => 71 - Math.max(0, x - x1 + 16) * 0.16, { cut: [2], rough: 1, step: 9, seed: 4, ink: CONC(0.08) });
  rebar(m, [x1 + 2.4, 68, -26], [1, 0.34, 0], [0, 0, 34], 8, 24, 3, IRONW(0.06), 0.42); rebar(m, [-40, 70, -27], [0.2, 1, 0], [26, 0, 24], 5, 9, 7, IRONW(0.06), 0.36);
  pierNote(m);
  // ── восточная опора: скол от верха до земли идёт вдоль тропы, из скола — арматура; выше роста, чтобы не мести по лицу ──
  { const E = [[90, 40], [98, 43], [101, 54], [107, 57], [110, 63], [114, 61]], top = x => { let k = 1; while (k < E.length - 1 && E[k][0] < x) k++; const [a, u] = E[k - 1], [b, v] = E[k]; return lerp(u, v, Math.max(0, Math.min(1, (x - a) / (b - a)))); };
    broken(m, [[90, -1], [114, -1], [114, -40], [90, -16]], -14, (x, z) => top(x) - z * 0.1, { top: [[93, -1], [114, -1], [114, -38], [95, -19]], cut: [2, 3], rough: 1.6, step: 3.4, seed: 9, ink: CONC(-0.1) }); }
  rebar(m, [96, 40.5, -8], [-1, 0.36, 0.05], [2, 1.6, 12], 6, 21, 11, IRONW(0.06), 0.42); rebar(m, [104, 36, -27], [-0.7, 0.1, -0.7], [13, 12, -13], 5, 9, 13, IRONW(0.06), 0.36);
  // ── средний пролёт: плиты на дне провала, на верхней — стёртая разметка ──
  const slab = (x, z, dy, w, d, t, ry, rz, rx, broke, seed, bars, dash = 0) => { m.push().move(x, g(x, z) + dy, z).rotY(ry).rotZ(rz).rotX(rx); plate(m, plateOutline(w, d, { broke, seed, bite: 0.16 }), t, CONC(0.02), CUT(-0.14));
    if (dash) { const id = m.id(); for (let k = 0; k < dash; k++) { const u = lerp(-w * 0.34, w * 0.2, dash > 1 ? k / (dash - 1) : 0); m.quad([u, 0.08, 1.2], [u + 8, 0.08, 1.2], [u + 8, 0.08, -1.2], [u, 0.08, -1.2], { ...BONE_D, tone: 0.62, id }); } }
    for (const [sx, n, len] of bars) rebar(m, [sx * w * 0.42, -t * 0.5, 0], [sx, 0.24, 0], [0, 0, d * 0.7], n, len, seed + 5, IRONW(0.06), 0.4); m.pop(); };
  slab(6, -31, 10.5, 47, 40, 8, 0.05, -0.13, 0.05, 'e', 3, [[1, 7, 13]], 2); slab(45, -47, 15, 40, 34, 7, -0.28, 0.42, -0.07, 'w', 6, [[-1, 6, 12]], 1); slab(28, -26, 5, 24, 18, 6, 0.7, 0.16, 0.22, 'ew', 8, []);
  crumbs(m, 15, [-16, 58, -62, -8], [2, 5.4], 5, { g, skip: (x, z) => x + z > 42 });
  // ── восточный пролёт: лёг за опорой плашмя, одним краем на обломок ──
  slab(171, -18, 9, 50, 38, 7, 0.06, 0.13, 0.04, 'we', 11, [[-1, 6, 11]]); crumbs(m, 4, [147, 189, 1, 7], [2, 4.6], 7, { g });
  // ── западный пролёт: съехал с устоя одним концом; устой обломан, насыпь оплыла ──
  { const X = [-204, -176, -152, -140], Z = [-62, -46, -28, -9, 6], hgt = (i, j) => [0, 13, 24, 25][i] * [0, 0.8, 1, 0.84, 0][j] - (i && j % 4 ? 0 : 2), id = m.id(); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const P = (a, b) => [X[a] + (b === 0 || b === 4 ? -a * 2 : 0), g(X[a], Z[b]) + hgt(a, b), Z[b]]; m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), EARTH(0.36, { id })); } }
  broken(m, boxAt(-150, -128, -52, -2), -16, (x, z) => 26 + (z + 52) * 0.2 - (x + 150) * 0.1, { rough: 2.6, step: 9, seed: 15 });
  slab(-101, -28, 20.5, 58, 36, 7, 0.02, -0.52, 0.04, 'e', 14, [[1, 6, 9]], 2);
  // гнездо щита: прежний столб спилен, пята со шпильками осталась (в ней и встаёт целое)
  { const [sx, sz] = SIGN, gy = g(sx, sz); m.push().move(sx, gy, sz).rotY(-0.2); m.box(-4.4, -6, -4.4, 4.4, 1.8, 4.4, CONC(0.1)); const id = m.id(); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) m.box(a - 0.3, 1.8, b - 0.3, a + 0.3, 3.4, b + 0.3, IRONW(0.1, { id })); m.pop(); }
  drift(m, -40, z1 + 0.6, 40, 8, 2.6, { g, seed: 4 }); drift(m, 103, -0.6, 28, 9, 4, { g, seed: 6 }); mossPad(m, -6, -40, 6, { g: (x, z) => g(x, z) + 12.4, h: 1.2, seed: 3, tufts: 7 }); mossPad(m, x0 - 2, z0 + 8, 5, { g, h: 1.6, seed: 5, tufts: 6 }); mossPad(m, 181, -25, 5, { g: (x, z) => g(x, z) + 10.6, h: 1, seed: 8, tufts: 5 });
  return m;
}
// целое: щит, что висел на краю пролёта, — теперь на земле, у начала моста, которого нет; табличка под словами новее
export const SHIELD = ['ПЕРЕХОД НАД', 'ПРОПАСТЬЮ'];                                                       // дословно — осмотр моста (looks.js overpass)
export function wholeOverpass(m, g = FLAT) {
  const [sx, sz] = SIGN; m.push().move(sx, g(sx, sz), sz).rotY(-0.2).rotZ(-0.018);
  m.box(-1.5, 1.9, -3, 1.5, 47, -0.2, T(0.42)); m.box(-3.2, 1.9, -3.4, 3.2, 2.7, 3, T(0.3));                                                  // столб на прежней пяте
  m.box(-20.8, 27.6, -0.2, 20.8, 51, 0.9, T(0.24)); m.quad([-19.4, 29, 1], [19.4, 29, 1], [19.4, 49.6, 1], [-19.4, 49.6, 1], EARTH(0.95)); for (const y of [32, 45]) m.box(-18, y, -1.4, 18, y + 1.6, -0.2, T(0.3));
  const row = (x0, y, n, on, ink, w, h, st, z) => { for (let k = 0; k < n; k++) if (on(k)) m.quad([x0 + k * st, y, z], [x0 + k * st + w, y, z], [x0 + k * st + w, y + h, z], [x0 + k * st, y + h, z], ink); };
  { const o = { ...NIGHT, id: m.id() }, W0 = 34, W1 = 30, ln = (s, w, y) => setType(m, (u, v, n) => [u, y + v, 1.12 + n], s, o, { face: 'sign', h: 3.9, x: 0, y: 0, align: 'c', fit: w, n: 0 });     // крупные слова — словами: щит теперь у самых глаз; ниже, как и были, — чертами
    ln(SHIELD[0], W0, 44, 0); ln(SHIELD[1], W1, 38.6, 1); const id = m.id(); for (let k = 0; k < 2; k++) row(-16.6, 34.4 - k * 3.6, 12, x => hh(x + 29, k + 1, 179) < 0.6, T(0.26, { id }), 2.1, 1.6, 2.8, 1.12); }
  m.box(-12.6, 11.6, -0.2, 12.6, 23.4, 1, T(0.3)); m.quad([-11, 13.2, 1.1], [11, 13.2, 1.1], [11, 21.8, 1.1], [-11, 21.8, 1.1], EARTH(1)); { const id = m.id(); row(-8.6, 15.4, 6, x => hh(x + 32, 9, 181) < 0.7, { ...NIGHT, id }, 2, 2.1, 2.9, 1.28); for (const x of [-10.2, 9]) m.box(x, 19.8, 1.2, x + 1.2, 21, 1.7, T(0.5)); }   // отдельная табличка, на двух винтах
  mossPad(m, 3.4, 2.6, 3, { y: 1.9, h: 0.9, seed: 4, tufts: 7 }); m.pop();
}
const OVERPASS_FEET = [[-57.6, -20.4, -47, -7], [-20.4, 30, -53, -10], [30, 69, -66, -26], [90, 114.5, -15.5, -0.5], [96, 114.5, -22, -15.5], [102, 114.5, -28, -22], [108, 114.5, -34, -28], [112, 114.5, -40.5, -34], [145, 197, -38, 2], [-151, -127, -54, 0], [-128, -78, -47, -9], [-190, -150, -56, -1], [SIGN[0], SIGN[1], 4.6]];

// ═══════════════════ РЖАВЫЙ ПОЕЗД ═══════════════════
// Разобран до костей. Прежняя поза узнаётся по раме: носом в землю, корма задрана — на двух колёсных парах; котёл скатился с неё на север и
// лёг на бок, будка стоит отдельно, пустая, в передней стенке — круглая дыра от котла; от вагона — рёбра. Труба лежит. Пара нет.
// Рельсы дошли до тупика и загнулись вверх. Трава у колёс не росла — «боится потревожить»; теперь некого: выросла в рост колеса и ходит на ветру.
// Целая вещь: борт второго вагона прислонён к рёбрам первого, на нём мелом — те же слова; под ними вагонная скамья, посередине протёртая
const TR = { AX: -7, HALF: 10, R: 8.6, FRAME: [-52, -7, 0.2], AXLES: [14, 37], BOILER: [[-70, -24], [-33, -49]], CAR: [33, -22, -0.37], CAB: [-10, -39], STACK: [[-47, 12], [-30, 19.5]] };   // ось пути и полуколея; колесо; рама (нос, крен) и её оси; котёл; вагон; будка; труба
export const CHALK = ['Нет правильного', 'в неправильном.', 'Но сидеть — можно.'];                          // дословно — осмотр поезда (locations.js train)
// рельс вдоль точек p (с востока на запад): бок смотрит поперёк пути, tw — скручивание к концу. До точки bend — брусок в песке, дальше — своим
// профилем (подошва, шейка, головка): загнутый рельс виден вблизи, и без шейки он — доска
const RAIL = [[-1.5, 0], [1.5, 0], [0.4, 0.8], [0.4, 1.9], [0.9, 2.8], [-0.9, 2.8], [-0.4, 1.9], [-0.4, 0.8]], RAIL_LOW = [[-0.9, 0], [0.9, 0], [0.9, 2.4], [-0.9, 2.4]];
function railBar(m, p, bend, ink, tw = 0) {
  const o = { ...ink, id: m.id() }, web = { ...ink, tone: ink.tone * 0.6, id: m.id() }, n = p.length, ring = (q, k, S) => {
    const a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), w = tw * (k / (n - 1)) ** 2, sl = Math.hypot(t[2], t[0]) || 1, s1 = [t[2] / sl, 0, -t[0] / sl], u0 = [-s1[2] * t[1], s1[2] * t[0] - s1[0] * t[2], s1[0] * t[1]];
    const c = Math.cos(w), sn = Math.sin(w), s = s1.map((v, i) => v * c + u0[i] * sn), u = u0.map((v, i) => v * c - s1[i] * sn); return S.map(([e, h]) => q.map((v, i) => v + s[i] * e + u[i] * h)); };
  for (let k = 0; k < n - 1; k++) { const S = k < bend ? RAIL_LOW : RAIL, a = ring(p[k], k, S), b = ring(p[k + 1], k + 1, S), N = S.length; for (let i = k < bend ? 1 : 0; i < N; i++) { const j = (i + 1) % N; m.quad(a[i], a[j], b[j], b[i], N > 4 && (i === 2 || i === 6) ? web : o); } }
  { const e = ring(p[n - 1], n - 1, RAIL), c = { ...CUT(-0.1), id: m.id() }; m.quad(e[7], e[0], e[1], e[2], c); m.quad(e[7], e[2], e[3], e[6], c); m.quad(e[6], e[3], e[4], e[5], c); }
}
// паровозное колесо: обод, спицы, ступица, противовес; ось — вдоль z, середина — начало
function driver(m, R, turn = 0) {
  const n = 12, w = 1, id = m.id(), id2 = id, P = (r, k, z) => [Math.sin(k / n * TAU) * r, Math.cos(k / n * TAU) * r, z], rim = IRONW(0.1, { id }), sp = IRONW(0.11, { id: id2 });
  for (let k = 0; k < n; k++) { m.quad(P(R, k, w), P(R, k + 1, w), P(R, k + 1, -w), P(R, k, -w), rim); for (const z of [w, -w]) m.quad(P(R, k, z), P(R * 0.83, k, z), P(R * 0.83, k + 1, z), P(R, k + 1, z), rim); }
  for (let k = 0; k < 9; k++) { const a = turn + k / 9 * TAU, s = Math.sin(a), c = Math.cos(a), h = 0.5, q = R * 0.86; m.quad([-c * h, s * h, 0.2], [c * h, -s * h, 0.2], [s * q + c * h, c * q - s * h, 0.2], [s * q - c * h, c * q + s * h, 0.2], sp); }
  { const a = turn + 0.35; m.poly([[0.84, -0.62], [0.86, 0], [0.84, 0.62], [0.5, 0.46], [0.5, -0.46]].map(([r, d]) => [Math.sin(a + d) * r * R, Math.cos(a + d) * r * R, 0.32]), IRONW(0.06, { id })); }
  m.box(-1.5, -1.5, -w - 0.5, 1.5, 1.5, w + 0.7, IRONW(0.3, { id }));
}
// колёсная пара: ось поперёк пути, колёса по краям; начало — середина оси
function wheelset(m, x, y, z, turn) {
  m.push().move(x, y, z); m.tube([[0, 0, -TR.HALF], [0, 0, TR.HALF]], 1.1, 4, IRONW(0.1)); for (const s of [1, -1]) { m.push().move(0, 0, s * TR.HALF); if (s < 0) m.rotY(Math.PI); driver(m, TR.R, turn * s); m.pop(); } m.pop();
}
// куст высокой травы: узкие листья, каждый — две грани, кончик клонится наружу; sway — куда он ушёл по ветру
function grass(m, x, z, h, n, R, seed, g, sway = 0) {
  if (!KIT.moss) return;                                                        // на свежем пепелище травы ещё нет
  const q = dice(seed), ids = [m.id(), m.id()];
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + q(-0.4, 0.4), r = R * q(0.1, 0.8), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r * 0.6, H = h * q(0.45, 1.15), lx = Math.sin(a) * H * q(0.12, 0.5) + sway * H / h, lz = Math.cos(a) * H * q(0.02, 0.2), b = q(-0.7, 0.7), w = q(0.15, 0.27), cx = Math.cos(b) * w, cz = Math.sin(b) * w, y = g(px, pz) - 0.5, o = T(0.26, { id: ids[k & 1] });
    const M = [px + lx * 0.24, y + H * 0.58, pz + lz * 0.24]; m.quad([px - cx, y, pz - cz], [px + cx, y, pz + cz], [M[0] + cx, M[1], M[2] + cz], [M[0] - cx, M[1], M[2] - cz], o); m.tri([M[0] - cx, M[1], M[2] - cz], [M[0] + cx, M[1], M[2] + cz], [px + lx, y + H * (1 - Math.abs(lx) / H * 0.4), pz + lz], o);
  }
}
const TUFTS = [[-44.4, 6.4, 24, 7, 5], [-33.6, 6, 15, 5, 3.6], [-21.4, 6.8, 26, 8, 5], [-11, 5.8, 15, 6, 3.6], [-55, -16, 16, 8, 3.8], [-27.4, 24.6, 12, 8, 3.4], [-80, 7.4, 14, 8, 3.2], [-24.6, -23, 17, 8, 3.6], [0.6, -23.4, 20, 10, 3.4], [44, 4.4, 9, 8, 3.6], [8, 5.4, 9, 8, 3.4]];   // у колёс, у носа, у трубы, у рельса, у будки, у вагона
const trainGrass = (m, g, sway) => TUFTS.forEach(([x, z, h, n, R], k) => grass(m, x, z, h, n, R, 60 + k, g, sway(k)));
export const grassSway = (tk, wind = 0) => k => Math.sin(Math.max(0, tk) * 0.017 + k * 1.9) * (0.5 + wind * 2.2) + Math.sin(Math.max(0, tk) * 0.041 + k) * wind * 0.8;
export function liveRuinTrain(m, tk, E, g = FLAT) { trainGrass(m, g, grassSway(tk, E.wind || 0)); }
export function buildRuinTrain(m, g = FLAT, opt = {}) {
  const { AX, HALF, R } = TR, on = (x, z, h = 0) => [x, g(x, z) + h, z];
  // ── путь: рельсы идут из песка к тупику и загибаются в небо; шпалы — где видны ──
  railBar(m, [on(66, AX - HALF, -2.6), on(40, AX - HALF, 1), on(4, AX - HALF, 1), on(-34, AX - HALF, 1), ...[[-64, 1], [-74, 2.4], [-82, 6.4], [-89, 13], [-93.6, 21.5], [-94.6, 30], [-91, 36.4], [-85, 38.6]].map(([x, h]) => on(x, AX - HALF, h))], 4, IRONW(0.1), 0.5);
  railBar(m, [on(60, AX + HALF, -2.6), on(36, AX + HALF, 1), on(0, AX + HALF, 1), on(-36, AX + HALF, 1), ...[[-70, 1, 3], [-80, 2.6, 3.4], [-87, 7, 4.6], [-93, 13.4, 7], [-97.4, 20.4, 10.6], [-99, 26, 14]].map(([x, h, z]) => on(x, z, h))], 4, IRONW(0.1), -0.9);
  { const id = m.id(); for (const [x, r, w, lift] of [[-66, 0.03, 27, 0], [-30, -0.05, 26, 0], [-4, 0.06, 27, 0], [8, -0.04, 26, 0], [22, 0.05, 27, 0], [-78, 0.34, 24, 0.7]]) { m.push().move(x, g(x, AX) + lift, AX).rotY(r); m.box(-1.9, -2, -w / 2, 1.9, 1, w / 2, WOODY(0, { id, skip: 'd' })); m.pop(); } }
  // ── рама паровоза: носом в землю, кормой на колёсах ──
  { const [fx, fz, lean] = TR.FRAME; m.push().move(fx, g(fx, fz) + 0.4, fz).rotZ(lean); const o = IRONW(0.08, { id: m.id() }), o2 = IRONW(0.02, { id: o.id });                          // рама — масса: одним номером, линию даёт силуэт
    for (const s of [-1, 1]) { const z0 = s * 6.4 - 0.7, z1 = z0 + 1.4; m.box(0, 5.4, z0, 46, 10, z1, o); for (const ax of TR.AXLES) for (const d of [-5.2, 3]) m.box(ax + d, 0, z0, ax + d + 2.2, 5.4, z1, { ...o, skip: 'u' }); }
    for (const x of [25, 43]) m.box(x, 6.2, -5.7, x + 2, 9.2, 5.7, { ...o2, skip: 'fb' }); m.box(-2.4, 3.4, -11.6, 0, 10.6, 11.6, IRONW(0.12, { id: o.id })); m.box(46, 6.4, -0.8, 50, 8, 0.8, o2);                       // поперечины, буферный брус, крюк
    m.push().move(-2.4, 7, -8).rotZ(Math.PI / 2).lathe([[1.1, 0], [1.1, 3.2], [2.9, 3.3], [2.9, 4.3]], 7, { smooth: true, cap: 'u', ...IRONW(0.16), id: m.id() }).pop();                                               // буфер — в песок
    m.push().move(2, 6.4, 10.4).rotZ(-Math.PI / 2).lathe([[3.7, 0], [3.7, 9]], 9, { smooth: true, cap: 'ud', ...IRONW(0.06), id: m.id() }).pop(); m.pop(); }                                                          // цилиндр
  const [xa, xb] = TR.AXLES.map(a => TR.FRAME[0] + a * Math.cos(TR.FRAME[2])), wy = x => g(x, AX) + 3.2 + R; wheelset(m, xa, wy(xa), AX, 0.2); wheelset(m, xb, wy(xb), AX, 0.62);
  span(m, [xa + 3.2, wy(xa) - 2.6, AX + HALF + 1.9], [xb + 3.2, wy(xb) - 2.6, AX + HALF + 1.9], L => m.box(-0.35, -0.8, -1.6, 0.35, 0.8, L + 1.6, IRONW(0.34)));                                                      // спарник — ещё держит два колеса вместе
  // ── котёл: на боку, купол и дыра трубы смотрят на юг; дымовая коробка раскрыта — видны дымогарные трубы ──
  { const [A, B] = TR.BOILER, r = 11.6, N = 14, a = [A[0], g(...A) + r - 1.4, A[1]], b = [B[0], g(...B) + r - 2, B[1]], disc = (n, x, y, z, q) => Array.from({ length: n }, (_, k) => [x + Math.sin(k / n * TAU) * q, y + Math.cos(k / n * TAU) * q, z]);
    span(m, a, b, L => {
      m.push().rotX(Math.PI / 2); m.lathe([[12.3, 0], [12.3, 8.4]], N, { smooth: true, ...IRONW(-0.03), id: m.id() }); m.lathe([[r, 8.4], [r, L]], N, { smooth: true, ...IRONW(0), id: m.id() }); { const id = m.id(); for (const y of [19, 34]) m.lathe([[r + 0.5, y], [r + 0.5, y + 1.8]], N, { smooth: true, ...IRONW(0.2), id }); }
      m.lathe([[12.3, 0], [10.2, 0]], N, { smooth: true, ...IRONW(0.34), id: m.id() }); m.lathe([[10.2, 0], [10.2, 3.6]], N, { smooth: true, ...HOLE, id: m.id() }); m.pop();
      m.poly(disc(N, 0, 0, L, r), IRONW(0.1)); m.poly(disc(7, 0, 3.4, L + 0.1, 3), HOLE); m.poly(disc(N, 0, 0, 3.6, 10.2), IRONW(0.12));                                                              // топка сзади; решётка труб спереди
      { const h = { ...HOLE, id: m.id() }; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = (i + (j & 1) * 0.5) * 3.6, y = j * 3.3 - 0.4; if (Math.hypot(x, y) < 8.2) m.poly(disc(5, x, y, 3.5, 1.2), h); } }
      m.push().rotZ(1.22); m.push().move(0, r - 1, 27).lathe([[4.8, 0], [4.8, 4.4], [0, 6.8]], 8, { smooth: true, ...IRONW(0.08), id: m.id() }).pop(); m.push().move(0, r - 1, 6).lathe([[3.8, 0], [3.8, 3]], 8, { ...IRONW(0.2), smooth: true, id: m.id() }).pop(); m.poly(m.ring(8, r + 1.9, 3.7).map(([x, y, z]) => [x, y, z + 6]), HOLE); m.pop();   // сухопарник; на месте трубы — дыра
      m.push().move(-11.4, 1, 0.4).rotY(-1.9).move(10, 0, 0); m.push().rotX(-Math.PI / 2).lathe([[9.6, 0], [0, 2.2]], 11, { smooth: true, ...IRONW(0.14), id: m.id() }).pop(); m.poly(disc(11, 0, 0, 0, 9.6), IRONW(0.24)); m.pop();   // дверца — настежь
    }); }
  // ── труба: сорвана, лежит раструбом к тропе ──
  { const [a, b] = TR.STACK; span(m, [a[0], g(...a) + 2.6, a[1]], [b[0], g(...b) + 4.8, b[1]], L => { m.push().rotX(Math.PI / 2); m.lathe([[3.3, 0], [3.3, L * 0.7], [5.4, L * 0.84], [6.6, L]], 11, { smooth: true, ...IRONW(0.06), id: m.id() }); m.lathe([[6.6, L], [5.6, L]], 11, { smooth: true, ...IRONW(0.4), id: m.id() }); m.poly(m.ring(11, L - 0.6, 5.7), HOLE); m.pop(); }); }
  // ── будка: пустая коробка; окна навылет, в передней стенке круглая дыра — тут сидел котёл; подножка машиниста на месте ──
  { const [bx, bz] = TR.CAB, X = 14.2, Z = 12.6, H = 32, W = [-8.6, 9, 15, 29], cab = IRONW(0.04, { id: m.id() }), f = IRONW(0.34, { id: cab.id }); m.push().move(bx, g(bx, bz) - 3, bz).rotY(-0.16).rotZ(0.09).rotX(0.04);
    for (const z of [Z, -Z]) { const w = (a, b, c, d) => m.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], cab); w(-X, 0, X, W[2]); w(-X, W[3], X, H); w(-X, W[2], W[0], W[3]); w(W[1], W[2], X, W[3]); }
    { const fr = (a, b, c, d) => m.box(a, b, Z, c, d, Z + 0.7, { ...f, skip: 'b' }); fr(W[0] - 1, W[2] - 1, W[1] + 1, W[2]); fr(W[0] - 1, W[3], W[1] + 1, W[3] + 1); fr(W[0] - 1, W[2], W[0], W[3]); fr(W[1], W[2], W[1] + 1, W[3]); }
    { const n = 12, cy = 13.5, r = 9.4, as = [...Array.from({ length: n }, (_, k) => k / n * TAU), ...[[-Z, 0], [Z, 0], [Z, H], [-Z, H]].map(([p, q]) => (Math.atan2(q - cy, p) + TAU) % TAU)].sort((p, q) => p - q), e = a => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(Math.abs(c) > 1e-9 ? Z / Math.abs(c) : 1e9, s > 1e-9 ? (H - cy) / s : s < -1e-9 ? -cy / s : 1e9); return [-X, cy + s * t, c * t]; }, c = a => [-X, cy + Math.sin(a) * r, Math.cos(a) * r]; for (let k = 0; k < as.length; k++) { const a = as[k], b = k + 1 < as.length ? as[k + 1] : as[0] + TAU; if (b - a > 1e-6) m.quad(c(a), e(a), e(b), c(b), cab); } }
    m.quad([X, 0, -Z], [X, 0, Z], [X, 11, Z], [X, 14, -Z], cab); m.box(0, 1, Z - 6.4, 9, 4.6, Z - 1, IRONW(0.1)); m.push().move(0.6, H + 1.1, 0).rotZ(-0.05); plate(m, plateOutline(33, 30, { broke: 'es', seed: 5, bite: 0.2 }), 1.2, IRONW(0.1), IRONW(0.42)); m.pop(); m.pop(); }
  // ── вагон: пол на колёсах и рёбра; второе обломано, шестое отогнуло наружу ──
  { const [cx, cz, ry] = TR.CAR; m.push().move(cx, g(cx, cz) - 0.4, cz).rotY(ry); const o = IRONW(0.06, { id: m.id() }), rb = IRONW(0.1, { id: o.id });
    for (const z of [-8, 7]) m.box(-27, 4, z, 27, 6.6, z + 1.2, o); for (const x of [-27, -9, 9, 25.8]) m.box(x, 4.2, -7, x + 1.4, 6.2, 7, { ...o, skip: 'fb' });
    for (const x of [-17, 17]) { m.tube([[x, 2.4, -9.4], [x, 2.4, 9.4]], 0.9, 3, o); m.push().move(x, 2.4, 8.6).rotX(Math.PI / 2).lathe([[5, 0], [5, 1.1]], 10, { smooth: true, cap: 'ud', ...IRONW(0.16), id: o.id }).pop(); }
    [-24, -16, -8, 0, 8, 16, 24].forEach((x, k) => { const b = k === 5 ? 1 : 0, P = [[7.7, 6], [7.9, 21], [5.6, 28.4], [0, 31], [-5.6, 28.4], [-7.9, 21], [-7.7, 6]].map(([z, y]) => [x + (b ? (y - 6) * 0.16 : (hh(k, 3, 5) - 0.5) * 0.8), y - b * (y - 6) * 0.1, z + (b && y > 20 ? 3.6 : 0)]); m.tube(k === 1 ? P.slice(3) : P, 0.72, 3, rb); if (k === 1) m.tube([P[0], [P[1][0] - 1, 15.4, 8.4]], 0.72, 3, rb); });
    m.tube([[-9, 31, 0], [9, 31.2, 0], [17, 27.6, 2.4]], 0.6, 3, rb); m.tube([[-24, 21, -7.9], [10, 21, -7.9]], 0.6, 3, rb); m.pop(); }
  if (!opt.live) trainGrass(m, g, () => 0);
  drift(m, -44, -1.4, 24, 9, 2.4, { g, seed: 3, n: 5 }); drift(m, -10, -25.6, 30, 8, 3.6, { yaw: 0.1, g, seed: 5, n: 5 }); mossPad(m, -48, -40.6, 6, { g: (x, z) => g(x, z) + 20.4, h: 1.4, seed: 4, tufts: 6 }); mossPad(m, 35, -21, 4.6, { g: (x, z) => g(x, z) + 6, h: 1, seed: 6, tufts: 4 });
  return m;
}
export function wholeTrain(m, g = FLAT) {
  const [cx, cz, ry] = TR.CAR, t = 0.5, y0 = g(cx, cz) - 0.4; m.push().move(cx, y0, cz).rotY(ry).move(0, 0, 10.2).rotX(-0.05);
  // борт: внизу глухой лист, над ним окна навылет, у правого края дверной проём; карниз и поясок
  const X0 = -29, X1 = 30, YB = 24.4, YT = 32.8, win = [[-26, -16.6], [-13.4, -4], [-0.8, 8.6], [11.8, 19.6]], D = [22, 27.6], b = (x0, y0, x1, y1, v, skip = '') => m.box(x0, y0, -t, x1, y1, t, T(v, { skip }));
  b(X0, 0.6, D[0], YB, 0.17, 'du'); b(D[1], 0.6, X1, YT, 0.2, 'du'); m.box(X0 - 0.6, YT, -t - 0.8, X1 + 0.6, YT + 2.4, t + 1.2, T(0.34)); m.box(X0, YB, -t, D[0], YB + 1.1, t + 0.5, T(0.36, { skip: 'b' }));
  { const xs = [X0, ...win.flat(), D[0]]; for (let k = 0; k < xs.length; k += 2) b(xs[k], YB + 1.1, xs[k + 1], YT, 0.2, 'du'); }
  m.tri([win[2][0], YT, 0], [win[2][0] + 5, YT, 0], [win[2][0], YT - 5.4, 0], T(0.55)); m.box(D[0] - 1.1, 8, t, D[0] - 0.5, 20, t + 0.9, T(0.5, { skip: 'b' }));                                  // осколок в третьем окне; поручень у двери
  { const ink = { ...PAINT.white, id: m.id() }; CHALK.forEach((s, i) => write(m, (u, v, n) => [-27 + i * 0.9 + u, 19.6 - i * 5.1 + v + u * 0.012, t + 0.06 + n], s, ink, { ...chalk, h: 3.8, w: 0.13, fit: [40, 40, 50][i], n: 0, seed: 351 + i })); }                       // мелом, от руки
  m.pop();
  // скамья из того же вагона: сиденье в рейку, середина протёрта; на краю — огрызок мела
  m.push().move(cx, y0, cz).rotY(ry).move(-3, 0, 22).move(0, g(cx - 11, cz + 19.5) - y0, 0);
  for (const x of [-10.6, 9.4]) m.box(x, -2, -2.6, x + 1.2, 5.6, 2.6, T(0.16)); for (const [z, v] of [[-3.4, 0.3], [-1.1, 0.36], [1.2, 0.3]]) m.box(-13, 5.6, z, 13, 6.3, z + 2.1, T(v)); { const id = m.id(); for (const z of [-3.3, -1, 1.3]) m.quad([-4.6, 6.36, z + 1.9], [4.8, 6.36, z + 1.9], [4.4, 6.36, z], [-4.2, 6.36, z], { ...BONE_D, tone: 0.66, id }); }
  m.box(9, 6.3, 0.2, 10.7, 6.8, 0.8, { ...LINE, id: m.id() }); m.pop();
  mossPad(m, 10.4, -20.6, 3.4, { g, h: 1.4, seed: 7, tufts: 8, sx: 1.4 });
}
const boilerYaw = Math.atan2(TR.BOILER[0][1] - TR.BOILER[1][1], TR.BOILER[1][0] - TR.BOILER[0][0]);
const TRAIN_FEET = [...slices(TR.BOILER[0], boilerYaw, -1, 46, -12, 12.4, 4), [-39.4, -29, 5.4], [-58.6, -46, -24, -11], [-56.4, -4.6, -19, 5.4], ...slices(TR.CAB, -0.16, -15, 16, -13.4, 14, 2), [-47, -23, -38, -18.6], ...slices(TR.CAR, TR.CAR[2], -29.4, 27, -9.4, 10.8, 6),
  [-50.4, -39, 8, 16.4], [-39, -27, 10, 25.6], [-97, -83, -19, -15], [-95, -84.6, 1.6, 9], [-101, -93, 7, 16]];

// ═══════════════════ СТОЛБЫ ЛЭП ═══════════════════
// Стоят на прежних местах, за поездом. Западный переломился — верх с траверсой улетел, сам покосился; восточный клонится, как клонился, но короче.
// Траверса лежит у тропы, изоляторы вразброс; провод, что гудел, свёрнут и молчит. Целая вещь — провод между двумя столбами: вокруг всё
// кривое, а он — точная парабола, стрела — сорок пятая доля пролёта (метр десять на пятьдесят метров, как в осмотре). Держат его два новых крюка
const LP = { Z: -70, ZP: -62.9, XL: -48, XR: 48, HL: 66, HR: 62, LEAN: [-3.4, 15] };
export const SAG = 1.1 / 50;                                                                       // стрела провеса в долях пролёта — из осмотра
const lepTop = (g, s) => (s < 0 ? [LP.XL + LP.LEAN[0], g(LP.XL, LP.Z) + LP.HL, LP.ZP] : [LP.XR + LP.LEAN[1], g(LP.XR, LP.Z) + LP.HR, LP.ZP]);
// концы провода: на крюках, чуть ниже слома, со стороны тропы
export function lepWire(g = FLAT) { const at = s => { const t = lepTop(g, s), u = 0.95, x0 = s < 0 ? LP.XL : LP.XR, y0 = g(x0, LP.Z) + 2; return [lerp(x0, t[0], u) - s * 0.6, lerp(y0, t[1], u) + 3.8, LP.ZP + 5.4]; }; return [at(-1), at(1)]; }
// изолятор: две юбки на штыре; стоит, где стоит начало
function insulator(m, h = 1, ink = BONE_D) { m.lathe([[0.6, 0], [1.8 * h, 0.5], [1.2 * h, 2], [1.7 * h, 2.4], [1.1 * h, 4], [0.5, 4.8]], 7, { smooth: true, cap: 'u', ...ink, id: m.id() }); }
// бревно с рваной щепой на конце b (и на a, если both)
function logOf(m, a, b, r0, r1, seed, { ink = WOODY(), both = false } = {}) {
  m.tube([a, b], u => lerp(r0, r1, u), 7, { ...ink, id: m.id(), cap: true }); const fresh = T(0.42, { id: m.id() });
  const ends = both ? [[a, b, r1], [b, a, r0]] : [[a, b, r1]]; ends.forEach(([p, q0, r], e) => span(m, p, q0, L => { const q = dice(seed + e * 7); for (let k = 0; k < 6; k++) { const t = k / 6 * TAU + q(-0.2, 0.2), d = 0.52, len = r * q(0.8, k % 3 ? 2 : 4.2); m.tri([Math.sin(t - d) * r, Math.cos(t - d) * r, L - 0.3], [Math.sin(t + d) * r, Math.cos(t + d) * r, L - 0.3], [Math.sin(t) * r * 0.75, Math.cos(t) * r * 0.75, L + len], fresh); } }));
}
export function buildRuinPowerline(m, g = FLAT) {
  // пасынки бетонные стоят, как стояли; к ним хомутами — то, что осталось от столбов
  for (const s of [-1, 1]) { const x = s < 0 ? LP.XL : LP.XR, y = g(x, LP.Z), t = lepTop(g, s), id = m.id(); broken(m, boxAt(x - 4.5, x + 4.5, LP.Z - 4.5, LP.Z + 4.5), y - 6, () => y + 18, { rough: 0.8, step: 5, seed: 20 + s, ink: CONC(-0.1) });
    for (const h of [6, 14]) m.box(x - 5, y + h, LP.Z - 5, x + 5, y + h + 1.3, LP.Z + 10.4, IRONW(0.1, { id })); logOf(m, [x, y - 3, LP.ZP], t, 2.8, 2.3, 30 + s); }
  // верх западного — за ним, на склоне; у восточного сорван один конец хомута с половиной траверсы
  logOf(m, [-58, g(-58, -56) + 2, -56], [-98, g(-98, -45) + 2.2, -45], 2.3, 1.9, 41, { both: true });
  { const t = lepTop(g, 1), y = t[1] - 11; m.push().move(t[0] - 2.6, y, LP.ZP + 2.6).rotZ(-1.12); m.box(0, -1.8, -1.8, 24, 1.8, 1.8, WOODY(0.06)); m.push().move(19, -1.8, 0).rotZ(Math.PI); insulator(m); m.pop(); m.pop(); }                     // половина траверсы повисла, изолятор вниз
  // траверса у тропы: лежит, как упала; один изолятор на штыре цел, у другого осталась юбка, третий откатился
  m.push().move(12, g(12, -10) + 0.2, -10).rotY(-0.13).rotZ(0.03).rotX(-0.12); m.box(-24, 0, -2, 24, 4, 2, WOODY(0.08)); m.box(-1.6, -0.3, -3, 1.8, 4.4, 3.4, IRONW(0.12)); m.push().move(-19, 4, 0).rotZ(0.12); insulator(m); m.pop(); m.push().move(19.6, 4, 0).rotZ(-0.3); m.lathe([[0.6, 0], [1.8, 0.5], [1.2, 2]], 7, { smooth: true, ...BONE_D, id: m.id() }); m.pop(); m.tube([[7, 4, 0], [7.2, 6.4, 0.2]], 0.3, 4, IRONW(0.2)); m.pop();
  m.push().move(24, g(24, -5) + 1.5, -5).rotY(0.7).rotX(1.45); insulator(m); m.pop();
  // провод, что гудел: лежит кольцами, конец ушёл в песок
  { const P = []; for (let k = 0; k <= 26; k++) { const u = k / 26, a = u * TAU * 2.2 + 0.6, r = lerp(6.4, 3.2, u), x = -13 + Math.cos(a) * r, z = -5 + Math.sin(a) * r * 0.86; P.push([x, g(x, z) + 0.5 + u * 1.1, z]); } m.tube([[-6, g(-6, -14) + 1, -14], [-6.4, g(-6.4, -9) + 0.5, -9], ...P], 0.42, 3, IRONW(0.12)); }
  { const t = lepTop(g, -1); m.tube([[-1.6, -8, 1.6], [-5, -9.6, 2], [-7.6, -14, 2.2], [-8.2, -20, 2], [-7, -26, 1.6], [-7.6, -31, 2.2], [-9.6, -34, 2.6]].map(q => q.map((v, i) => v + t[i])), 0.34, 3, IRONW(0.1)); }                              // обрывок с западного
  drift(m, LP.XL, -57.6, 22, 8, 3, { g, seed: 12, n: 5 }); drift(m, LP.XR, -57.6, 20, 7, 2.6, { g, seed: 14, n: 5 }); mossPad(m, LP.XL - 5, -74, 4, { g, h: 2, seed: 9, tufts: 6 });
  return m;
}
export function wholePowerline(m, g = FLAT) {
  const [A, B] = lepWire(g), L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  wire(m, A, B, L * SAG, 0.42, T(0.7, { id: m.id() }), 32);
  for (const p of [A, B]) { m.tube([[p[0], p[1] - 8.4, p[2] - 5], [p[0], p[1] - 9, p[2] - 1.6], [p[0], p[1] - 6, p[2]]], 0.5, 4, T(0.5)); m.push().move(p[0], p[1] - 6.2, p[2]).scale(1.3); insulator(m, 1, BONE); m.pop(); m.box(p[0] - 0.9, p[1] - 0.6, p[2] - 0.9, p[0] + 0.9, p[1] + 0.5, p[2] + 0.9, T(0.56)); }   // крюк, изолятор, вязка
}
const POWER_FEET = [[LP.XL, -67, 8.4], [LP.XR, -67, 8.4]];

// ═══════════════════ УПАВШИЙ БИЛБОРД ═══════════════════
// В целом городке щит лежал на обрубках ног, лицом к небу (townroad_a.js). Жесть сорвало и растащило, рама осталась лежать, где лежал он: угол
// ушёл в песок, другой ещё держит обрубок — решётка, сквозь которую видна земля. На дальнем углу уцелел лист с клеткой распечаток.
// Целая вещь: отдельный клочок на отдельном гвозде, у самых глаз. Почерк кого-то уставшего; первое слово он зачеркнул сам
const BL = { Z: -36, YAW: -0.1, X0: -66, X1: 62, D: 46, SCRAP: [-13, 9.5] };                             // SCRAP — где стойка с клочком: по раме, перед ней
const billAt = (x, z = 0) => [x * Math.cos(BL.YAW) + z * Math.sin(BL.YAW), BL.Z - x * Math.sin(BL.YAW) + z * Math.cos(BL.YAW)];     // точка рамы → точка формы
const billH = (x, z) => { const u = (x - BL.X0) / (BL.X1 - BL.X0), v = -z / BL.D; return lerp(lerp(5.4, 2.4, u), lerp(20, -1.6, u), v); };     // высота рамы над землёй: дальний левый угол на обрубке, дальний правый в песке
export const BILL_WORDS = ['WAGMI', 'NGMI.', 'всё же'];                                                 // дословно — осмотр билборда (looks.js), последний абзац
export function buildRuinBillboard(m, g = FLAT) {
  const { Z, YAW, X0, X1, D } = BL, gy = (x, z = 0) => g(...billAt(x, z)) - g(0, Z), P = (x, z, up = 0) => [x, gy(x, z) + billH(x, z) + up, z];
  m.push().move(0, g(0, Z), Z).rotY(YAW); const br = IRONW(0.1, { id: m.id() }), bar = (a, b, r = 1.25) => m.tube([P(...a), P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), P(...b)], r, 4, br);
  // рама: четыре балки, поперечины — одна выбита и торчит; вдоль — рейка обрешётки, у правого края её уже нет
  bar([X0, 0], [X1, 0], 1.5); bar([X0, -D], [X1, -D], 1.5); for (const x of [X0, -23, 20, X1]) bar([x, 0], [x, -D], x === X0 || x === X1 ? 1.5 : 1.1); bar([X0, -D * 0.52], [8, -D * 0.5], 0.8);
  { const p = P(-2, -D), q = P(-2, -D * 0.5); m.tube([p, [q[0] + 3, q[1] + 9, q[2] - 2], [q[0] + 9, q[1] + 15, q[2] + 5]], 1.1, 4, br); }
  // ноги — двутавры: левая обломана под углом рамы, правая сложилась и легла
  { const x = X0 + 14, y = gy(x, -D - 3); ibeam(m, [x, y - 8, -D - 3], [x + 2.4, y + 21, -D - 4], 5.4, IRONW(0.02)); m.tri([x - 1, y + 21, -D - 6], [x + 5.4, y + 21, -D - 5], [x + 1.4, y + 27, -D - 5], IRONW(0.14)); m.box(x - 5, y - 6, -D - 8, x + 5, y + 2.4, -D + 2, CONC(0)); }
  { const x = X1 - 14, y = gy(x, -D - 4); ibeam(m, [x, y - 8, -D - 4], [x + 1, y + 7.6, -D - 4], 5.4, IRONW(0.02)); ibeam(m, [x + 1, y + 7, -D - 4], [x + 38, gy(x + 38, -D - 16) + 2.4, -D - 16], 5.2, IRONW(-0.02)); m.box(x - 5, y - 6, -D - 9, x + 5, y + 2, -D + 1, CONC(0)); }
  // фонарик, что горел под щитом: тряпки и щита нет, каркас без стёкол висит на той же балке, где висел (q_billboard.js, мера ×2)
  { const [x, y, z] = P(-10, -D); m.tube([[x, y - 1, z], [x + 0.2, y - 2.6, z]], 0.14, 3, br); m.push().move(x + 0.2, y - 6.4, z).rotY(0.5).scale(2); lanternForm(m, 0.5); m.pop(); }
  // лист, что ещё держится: по дальнему левому углу, лежит по раме; на нём — клетка распечаток
  { const x = X0 + 23, z = -D * 0.66, c = P(x, z, 1.6), sx = (P(x + 10, z)[1] - P(x - 10, z)[1]) / 20, sz = (P(x, z + 8)[1] - P(x, z - 8)[1]) / 16; m.push().move(...c).rotZ(Math.atan(sx)).rotX(-Math.atan(sz)); plate(m, plateOutline(43, 30, { broke: 'es', seed: 4, bite: 0.24 }), 0.8, IRONW(-0.03), IRONW(0.3)); const id = m.id();
    for (let k = 0; k < 12; k++) { if (hh(k, 3, 7) < 0.3) continue; const u = -19 + (k % 6) * 6 + hh(k, 1, 4), v = -10 + (k / 6 | 0) * 8; m.quad([u, 0.1, v + 6], [u + 4.8, 0.1, v + 6], [u + 4.8, 0.1, v], [u, 0.1, v], { ...BONE_D, tone: 0.56 + hh(k, 5, 4) * 0.2, id }); } m.pop(); }
  m.pop();
  // прочая жесть — где её бросил ветер; под рамой комом полотно; бумажки сдуло
  const lay = (x, z, dy, ry, rx, rz, fn) => { m.push().move(x, g(x, z) + dy, z).rotY(ry).rotX(rx).rotZ(rz); fn(); m.pop(); };
  lay(82, -52, 0.4, -0.5, 0.05, -0.04, () => tin(m, 34, 30, { curl: 0.9, waves: 4, seed: 5, ink: IRONW(0.06) })); lay(34, -10, 0.3, 2.5, 0.03, 0.04, () => tin(m, 26, 18, { curl: 0.8, waves: 3, seed: 8, ink: IRONW(0.12) })); lay(-84, -34, 0.4, 0.4, -0.05, 0.05, () => tin(m, 28, 22, { curl: 0.8, waves: 3, seed: 3, ink: IRONW(0.1) }));
  heap(m, 6, -58, 12, 4.6, 9, { g, n: 5, size: [2, 4.4], tone: 0.2, slabs: 2, long: 0, sx: 1.5, sz: 0.7 });
  for (const [x, z, a, q] of [[-30, 2, 0.4, 0], [22, 12, 2.1, 1], [-52, -2, 1.2, 2], [50, -28, 0.8, 3]]) lay(x, z, 0.35, a, 0.05 - q * 0.03, 0.04, () => { m.quad([-3.6, 0, 3.6], [3.6, 0, 3.6], [3.4, 0.4, -3.6], [-3.6, 0, -3.4], { ...BONE_D, tone: 0.6, id: m.id() }); });
  drift(m, ...billAt(X1 - 8, -D + 6), 34, 12, 3.4, { g, seed: 7, n: 5 }); drift(m, ...billAt(-30, 3), 40, 8, 2.4, { g, seed: 6, n: 5 }); mossPad(m, ...billAt(26, -20), 6, { g, h: 1.6, seed: 3, tufts: 7 });
  return m;
}
export function wholeBillboard(m, g = FLAT) {
  const [x, z] = billAt(...BL.SCRAP), y = g(x, z); m.push().move(x, y, z).rotY(BL.YAW + 0.12);
  // стойка из той же обрешётки, забита в песок; на гвозде — клочок: край оборван, низ отогнуло ветром
  m.push().rotZ(0.035); m.box(-1.3, -6, -1, 1.3, 25.4, 0.4, WOODY(0.08)); m.pop();
  const H = 13.6, W = 14.4, Y = 9.4, bend = v => 0.9 + 0.7 * (1 - v) * (1 - v), at = (u, v, up = 0) => [u - W / 2, Y + v, bend(v / H) + up], N = 5, id = m.id(), paper = { ...BONE, id };
  const L = v => 0.5 * Math.sin(v * 2.1) + 0.3, R = v => W - 0.4 - 0.7 * Math.abs(Math.sin(v * 1.7 + 1)); for (let k = 0; k < N; k++) { const v0 = H * k / N, v1 = H * (k + 1) / N; m.quad(at(L(v0), v0), at(R(v0), v0), at(R(v1), v1), at(L(v1), v1), paper); m.quad(at(L(v1), v1, -0.1), at(R(v1), v1, -0.1), at(R(v0), v0, -0.1), at(L(v0), v0, -0.1), { ...BONE_D, id }); }
  const ink = { ...NIGHT, id: m.id() }, line = (str, u, v, k, seed) => write(m, (a, b, n) => at(u + a, v + b, 0.12 + n), str, ink, { ...pencil, h: 6 * k, w: 0.13, n: 0, seed: 88 + seed });
  const wide = line(BILL_WORDS[0], 2, 8.6, 0.47, 5); { const q = (u, v) => at(u, v, 0.2); for (const [a, b, c, d] of [[1.2, 9.6, wide + 2.6, 10.5], [1.6, 10.6, wide + 2.2, 9.4]]) m.quad(q(a, b - 0.16), q(c, d - 0.16), q(c, d + 0.16), q(a, b + 0.16), ink); }                                                                                   // зачёркнуто дважды
  line(BILL_WORDS[1], 2.2, 4.4, 0.47, 8); line(BILL_WORDS[2], 3.8, 1.2, 0.4, 11, 0.32);
  m.box(-0.5, Y + H - 1.6, 0.4, 0.5, Y + H - 0.6, 1.6, T(0.4)); m.pop();
}
const BILL_FEET = [[-70, -26, BL.Z - 46, BL.Z - 1], [-26, 6, BL.Z - 48, BL.Z - 24], [...billAt(BL.X1 - 14, -BL.D - 4), 6]];

// ═══════════════════ ТРАНСПАРАНТ ═══════════════════
// Полотнища нет. Два столба и трос между ними: провис до роста человека и качается двумя половинами — одна к тебе, другая от тебя, середина стоит.
// На тросе — петли, которыми было привязано полотнище. Целая вещь: лоскут на конце троса, у самых глаз, — нижний угол с последней строкой
const BN = { X: 132, H: 60, SAG: 25.6, END: [1.6, 5.4] };                                                 // столбы, высота, провис; конец троса, что свисает с середины
const ropeAt = (g, u, sw = 0) => { const y0 = g(-BN.X, 0) + BN.H, y1 = g(BN.X, 0) + BN.H - 3, w = Math.sin(u * TAU); return [lerp(-BN.X + 2.4, BN.X - 2.4, u), lerp(y0, y1, u) - BN.SAG * 4 * u * (1 - u) + Math.abs(w) * sw * 0.12, w * sw]; };
export const ropeSway = (tk, wind = 0) => Math.sin(Math.max(0, tk) * 0.021) * (1.2 + wind * 5) + Math.sin(Math.max(0, tk) * 0.047 + 1) * wind * 1.6;
function rope(m, g, sw) {
  const N = 28, id = m.id(); m.tube(Array.from({ length: N + 1 }, (_, k) => ropeAt(g, k / N, sw)), 0.5, 3, T(0.4, { id })); const o = T(0.6, { id: m.id() });
  for (let k = 0; k < 17; k++) { const u = 0.06 + k * 0.055; if (Math.abs(u - 0.5) < 0.03 || hh(k, 2, 9) < 0.2) continue; const p = ropeAt(g, u, sw), l = 2.2 + hh(k, 4, 9) * 3.6, b = sw * Math.sin(u * TAU) * 0.12; m.tri([p[0] - 0.42, p[1] + 0.7, p[2] + 0.3], [p[0] + 0.42, p[1] + 0.7, p[2] + 0.3], [p[0] + (hh(k, 5, 9) - 0.5) * 2, p[1] - l, p[2] + b], o); }   // завязки
}
// с середины свисает конец с узлом: на нём ничего не осталось. Держится на тросе — и приходит вместе с ним, а не раньше
function knotEnd(m, g) { const p = ropeAt(g, 0.5), [ex, el] = BN.END, id = m.id(); m.tube([p, [p[0] + ex * 0.5, p[1] - el * 0.5, 0.5], [p[0] + ex, p[1] - el, 0.4]], 0.36, 4, T(0.5, { id })); m.push().move(p[0], p[1], p[2]).lathe([[0, -1.1], [1.1, -0.4], [1, 0.6], [0, 1.1]], 6, { smooth: true, ...T(0.5), id }).pop(); }
export function liveRuinBanner(m, tk, E, g = FLAT) { rope(m, g, ropeSway(tk, E.wind || 0)); knotEnd(m, g); }
export function buildRuinBanner(m, g = FLAT, opt = {}) {
  for (const s of [-1, 1]) { const x = s * BN.X, y = g(x, 0), H = BN.H + (s < 0 ? 2 : -1), id = m.id(), o = IRONW(0.06, { id });
    // столб тянуло тросом: покосился внутрь, пята вывернула землю
    m.push().move(x, y, 0).rotZ(s * 0.035).rotX(s * 0.02); m.taper(-3, -3, 3, 3, -7, -2.6, -2.6, 2.6, 2.6, H, o); m.box(-3.4, H, -3.4, 3.4, H + 1.6, 3.4, IRONW(0.24)); { const b = m.id(); for (const h of [10, 30, 46]) m.box(-3.5, h, -3.5, 3.5, h + 1.2, 3.5, IRONW(0.16, { id: b })); }
    m.tube([[-s * 2.6, H - 3.4, 0], [-s * 4.6, H - 3, 0], [-s * 4.4, H - 5, 0]], 0.5, 4, IRONW(0.3)); m.box(-6, -6, -5, 6, 1.6 - (s > 0 ? 0.6 : 0), 5, CONC(-0.02)); m.pop();
    drift(m, x, 3.4, 26, 10, 3.4, { g, seed: 21 + s, n: 5 }); }
  if (!opt.live) { rope(m, g, 0); knotEnd(m, g); }
  // клочья полотна в песке — под тросом
  for (const [x, z, w, a, sd] of [[-74, 6, 9, 0.4, 2], [58, -7, 12, -0.5, 5], [88, 8, 7, 1.1, 8]]) { m.push().move(x, g(x, z) + 0.5, z).rotY(a); const q = dice(sd), id = m.id(), P = Array.from({ length: 5 }, (_, k) => [[w * (k / 4 - 0.5), q(0, 1.4), q(1.4, 2.6)], [w * (k / 4 - 0.5), q(0.6, 2.4), q(-1, 0.4)], [w * (k / 4 - 0.5), 0, q(-3, -1.6)]]); for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) m.quad(P[k][j], P[k + 1][j], P[k + 1][j + 1], P[k][j + 1], T(0.6, { id })); m.pop(); }
  mossPad(m, -128, -6, 4, { g, h: 1.4, seed: 5, tufts: 6 });
  return m;
}
export const LAST_LINE = 'реальность уточняется.';                                                          // дословно — осмотр транспаранта, «Внизу мелко»
const RAG = [-3, -0.9, 0.6, -1.1, -2.3, -2.1, -3.2, -2.6, -3.4, -2.4, -1.9, -0.6, -0.9];                              // рваный верх — по столбцам: выше там, где держат завязки
export function wholeBanner(m, g = FLAT) {
  const p = ropeAt(g, 0.5), [ex, el] = BN.END, W = 25, H = 12.6, N = 12, M = 3; m.push().move(p[0] + ex, p[1] - el, 0.4).rotZ(-0.07);
  // лоскут: левый верх в узле, правый — на второй завязке; нижняя и правая кромки подшиты, верхняя и левая оборваны. Низ отдувает к идущему:
  // так на ткань ложится день, и она светлее земли за ней. Красится растром, как земля: строке не мешает штрих
  const X = u => (u - 2 / N) * W, top = u => { const k = Math.min(N - 1, Math.floor(u * N)); return lerp(RAG[k], RAG[k + 1], u * N - k); }, bot = u => -H + 0.5 * Math.sin(u * 5);
  const P = (u, v, n = 0) => [X(u) + (u === 0 ? hh(Math.round(v * 6), 2, 5) * 1.8 : 0), lerp(top(u), bot(u), v), Math.sin(u * 9 + 0.6) * 0.5 * (0.35 + 0.65 * v) + v * 5.4 + n], R = (u0, v0, u1, v1, n, o) => m.quad(P(u0, v1, n), P(u1, v1, n), P(u1, v0, n), P(u0, v0, n), o);
  { const o = EARTH(0.95, { id: m.id() }); for (let k = 0; k < N; k++) for (let j = 0; j < M; j++) R(k / N, j / M, (k + 1) / N, (j + 1) / M, 0, o); }
  { const o = T(0.5, { id: m.id() }); for (let k = 0; k < N; k++) R(k / N, 0.915, (k + 1) / N, 0.94, 0.05, o); for (let j = 0; j < M; j++) R(0.975, j / M, 0.982, (j + 1) / M, 0.05, o); }                                   // шов подгиба
  // от больших букв остались низы — потёками; строка мелкая, той же краской
  { const o = { ...NIGHT, id: m.id() }; for (const [u, w, d] of [[0.2, 0.05, 0.36], [0.36, 0.035, 0.22], [0.54, 0.06, 0.3], [0.79, 0.04, 0.2]]) m.quad(P(u, d, 0.08), P(u + w * 0.6, d * 0.9, 0.08), P(u + w, 0.03, 0.08), P(u - w * 0.2, 0.03, 0.08), o); }
  setType(m, (x, y, n) => P(0.075 + x / 92 * 0.87, 0.8 - y * 0.32 / H, 0.1 + n), LAST_LINE, { tone: 0, code: C.NIGHT, emis: 0, id: m.id() }, { face: 'sign', h: 6.4, x: 0, y: 0, fit: 92, n: 0 });
  m.tube([[X(11 / 12), RAG[11] - 0.4, 0.4], [X(11 / 12) + 1.2, 3, 0.2], [X(11 / 12) + 0.4, el + 1.9, -0.4]], 0.24, 3, T(0.6)); m.pop();                                                        // вторая завязка — к тросу
}
const BANNER_FEET = [[-BN.X - 5, -BN.X + 5, -4.6, 4.6], [BN.X - 5, BN.X + 5, -4.6, 4.6]];

// ═══════════════════ ВЫХОД В ПУСТОШЬ ═══════════════════
// Указатель ушёл в песок: торчит верхняя кромка с отогнутым углом и остриё белой стрелы — теперь она показывает в небо. Стрелы с других
// указателей лежат на земле кто куда; одна легла остриём к костру. Последний столб линии сломан, верх с траверсой рядом.
// Целая вещь: последний указатель — доска на колышке, на ней тонко нацарапано то, что почти стёрто
const EX = { SIGN: [-22, -2], LAST: [30, 5], TO_FIRE: Math.atan2(103, -1576) };                            // поворот стрелы к костру: он на 1576 западнее и на 103 севернее
export const SCRATCH = '@ardet_mirror';                                                                      // дословно — осмотр указателя (locations.js exit)
// стрела-доска: лежит лицом вверх, остриё — на +x
function arrow(m, L, W, ink, face) { const p = [[-L / 2, W / 2], [L / 2 - W * 0.8, W / 2], [L / 2, 0], [L / 2 - W * 0.8, -W / 2], [-L / 2, -W / 2]]; plate(m, p, 0.8, ink, T(0.4)); const id = m.id(), q = (x0, x1, z) => m.quad([x0, 0.06, z + 0.5], [x1, 0.06, z + 0.5], [x1, 0.06, z - 0.5], [x0, 0.06, z - 0.5], { ...face, id }); q(-L * 0.4, L * 0.24, -W * 0.16); q(-L * 0.4, L * 0.05, W * 0.18); }
export function buildRuinExit(m, g = FLAT) {
  // щит: 68 на 26, стоит в песке по плечи, откинулся и задрал восточный край
  { const [sx, sz] = EX.SIGN, W = 68, H = 26, up = 15; m.push().move(sx, g(sx, sz) + up - H, sz).rotZ(0.12).rotX(-0.2); const id = m.id(), bd = T(0.18, { id }), x0 = -W / 2, x1 = W / 2;
    m.poly([[x0, 0, 1], [x1, 0, 1], [x1, H - 6, 1], [x1 - 6, H, 1], [x0, H, 1]], bd); m.poly([[x1, 0, -1], [x0, 0, -1], [x0, H, -1], [x1 - 6, H, -1], [x1, H - 6, -1]], bd); m.quad([x0, H, 1], [x1 - 6, H, 1], [x1 - 6, H, -1], [x0, H, -1], T(0.4)); m.quad([x0, 0, -1], [x0, 0, 1], [x0, H, 1], [x0, H, -1], T(0.3)); m.quad([x1, 0, 1], [x1, 0, -1], [x1, H - 6, -1], [x1, H - 6, 1], T(0.3));
    const ln = { ...LINE, id: m.id() }, r = (a, b, c, d) => m.quad([a, b, 1.1], [c, b, 1.1], [c, d, 1.1], [a, d, 1.1], ln); r(x0, H - 1.4, x1 - 6, H); r(x0, 4, x0 + 1.4, H - 1.4); r(x1 - 1.4, 4, x1, H - 6);                             // кайма
    m.tri([x1 - 6, H, 1], [x1, H - 6, 1], [x1 - 4.4, H - 4.4, 3.8], T(0.5)); m.poly([[14, 4, 1.12], [22.8, 12, 1.12], [14, 20, 1.12]], ln); m.quad([-4, 10, 1.12], [14, 10, 1.12], [14, 14, 1.12], [-4, 14, 1.12], ln);                         // угол отогнут; стрела — остриём вверх из песка
    for (const y of [H - 8]) m.box(x0 + 2, y, -2, x1 - 2, y + 2, -1, IRONW(0.14)); m.pop(); }
  drift(m, -30, 0.6, 62, 11, 5.4, { yaw: 0.02, g, seed: 5, n: 8 }); drift(m, 6, 0.4, 26, 8, 2.6, { g, seed: 9, n: 5 }); drift(m, -26, -5, 62, -10, 6, { g, seed: 7, n: 7 });
  // стрелы на земле
  for (const [x, z, a, L, W, dy, tilt] of [[-49, 11.4, EX.TO_FIRE, 25, 6.4, 0.9, 0.03], [6, 10.6, 0.75, 21, 5.6, 0.7, -0.05], [53, 6.4, -2.5, 22, 6, 0.9, 0.05]]) { m.push().move(x, g(x, z) + dy, z).rotY(a).rotZ(tilt); arrow(m, L, W, WOODY(0.06), { ...BONE_D, tone: 0.6 }); m.pop(); }
  // последний столб линии: пень с щепой, рядом верх — траверса, изоляторы
  { const x = 39, z = -2.4, y = g(x, z); logOf(m, [x, y - 6, z], [x + 0.9, y + 9.6, z + 0.2], 2.7, 2.6, 51); const a = [45, g(45, -7) + 2, -7], b = [65, g(65, -20) + 2.2, -20]; logOf(m, a, b, 2.3, 2.2, 53, { both: true });
    m.push().move(60.6, g(60.6, -17.4) + 4.2, -17.4).rotY(-0.86).rotZ(0.33).rotX(0.1); m.box(-15, -0.2, -1.8, 13, 3.4, 1.8, WOODY(0.08)); m.push().move(10, 3.4, 0).rotZ(-0.12); insulator(m); m.pop(); m.pop(); m.push().move(50, g(50, -1.4) + 1.6, -1.4).rotY(2).rotX(1.4); insulator(m); m.pop(); }                       // траверса одним концом на бревне; второй изолятор откатился
  crumbs(m, 7, [-56, 58, 6, 14], [1.2, 2.4], 9, { g, tone: 0.3 }); mossPad(m, 43, -5.6, 3.4, { g, h: 1.4, seed: 4, tufts: 6 });
  return m;
}
export function wholeExit(m, g = FLAT) {
  const [x, z] = EX.LAST; m.push().move(x, g(x, z), z).rotY(-0.1).rotZ(-0.03); m.box(-1.2, -4, -1.2, 1.2, 25.4, 0, T(0.26));
  // доска-стрела: трещины вдоль, два гвоздя; царапины тонкие, местами сошли
  const X0 = -16, X1 = 17, Y0 = 15.6, Y1 = 24.6, z1 = 1; m.poly([[X0, Y0, z1], [X1 - 5, Y0, z1], [X1, (Y0 + Y1) / 2, z1], [X1 - 5, Y1, z1], [X0, Y1, z1]], T(0.18)); m.poly([[X1 - 5, Y0, 0], [X0, Y0, 0], [X0, Y1, 0], [X1 - 5, Y1, 0], [X1, (Y0 + Y1) / 2, 0]], T(0.24));
  for (const [a, b] of [[[X0, Y0], [X1 - 5, Y0]], [[X1 - 5, Y0], [X1, (Y0 + Y1) / 2]], [[X1, (Y0 + Y1) / 2], [X1 - 5, Y1]], [[X1 - 5, Y1], [X0, Y1]], [[X0, Y1], [X0, Y0]]]) m.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], z1], [a[0], a[1], z1], T(0.4));
  write(m, (u, v, n) => [X0 + 2.6 + u, 18.7 + v + u * 0.01, z1 + 0.04 + n], SCRATCH, { ...LINE, id: m.id() }, { pen: 'scratch', h: 3.2, w: 0.1, fit: 23, slant: 0.1, dance: 0.3, n: 0, seed: 201 });
  for (const [u, v] of [[-0.6, 17], [0.4, 23.2]]) m.box(u - 0.35, v - 0.35, z1, u + 0.35, v + 0.35, z1 + 0.3, T(0.62)); mossPad(m, -1.4, 1.2, 2.8, { h: 1.3, seed: 6, tufts: 7 }); m.pop();
}
const EXIT_FEET = [[-57, 13, -10, -3], [39, -2.4, 3.6], ...slices([60.6, -17.4], -0.86, -5, 13, -2.6, 2.6, 3)];

// ═══════════════════ ТАБЛИЦА ═══════════════════
export const RUIN_ROAD = [
  ['overpass', buildRuinOverpass, 1, [0, 0], OVERPASS_FEET, [-206, 199, -70, 16], { view: [150, 9],
    things: [{ id: 'overpass_note', at: [-33, 22, -7], r: 9, words: () => NOTE }],
    whole: { feet: [[13, 37, -5, 2]], at: [SIGN[0], 24, SIGN[1]], r: 22, size: 21, build: wholeOverpass, words: ['Эстакада'] } }],
  ['train', buildRuinTrain, 1, [0, 0], TRAIN_FEET, [-112, 82, -62, 24], { view: [120, 4], live: liveRuinTrain, whole: { feet: [[6, 36, -10, 4]], at: [30, 16, -11], r: 30, size: 30, build: wholeTrain, words: ['На боку вагона, мелом'] } }],
  // смотреть — на середину пролёта; высота точки — не выше роста: бумага открывается с той земли, где стоишь (main.js T.shown)
  ['powerline', buildRuinPowerline, 1, [0, 0], POWER_FEET, [-104, 112, -80, -40], { view: [175, 13], whole: { at: [6, 26, -63], r: 40, size: 52, build: wholePowerline, words: ['Между двумя столбами'] } }],
  ['billboard', buildRuinBillboard, 1, [0, 0], BILL_FEET, [-108, 112, -104, 8], { view: [118, 5], whole: { feet: [[...billAt(...BL.SCRAP), 2.6]], at: [billAt(...BL.SCRAP)[0], 16, billAt(...BL.SCRAP)[1]], r: 14, size: 11, build: wholeBillboard, words: ['На отдельном клочке'] } }],
  ['banner', buildRuinBanner, 1, [0, 0], BANNER_FEET, [-140, 140, -12, 14], { view: [150, 6], live: liveRuinBanner, whole: { feet: [[-6, 24, 1, 8]], at: [8, 22, 0], r: 22, size: 14, hangs: true, build: wholeBanner, words: ['Внизу мелко'] } }],
  ['exit', buildRuinExit, 1, [0, 0], EXIT_FEET, [-64, 66, -24, 14], { view: [96, 5], whole: { feet: [[12, 48, 3, 8]], at: [EX.LAST[0], 20, EX.LAST[1]], r: 22, size: 17, build: wholeExit, words: ['На последнем указателе'] } }],
];
