// ═══════════════════════════════════════
// ПЕТУХ НИ НА ЧЁМ — живое у хлеба под бородой (way3_beard.js), путь «Пустое место» (кольцо 1, равнина). Слово автора 01.01: «Ставить спорынью». Замысел — weave/SPORYNYA_2026-12-31.md.
//   Как было: «The Cock sits in the last sheaf» — «петух сидит в последнем снопе», говорили жнецы Северной Германии (Дж. Фрэзер, «Золотая ветвь», гл. XLVIII); лужичане кричат над ним «Źins jo kokot!»; под Жешувом петуха привязывали к жатвенному
//   венку, и когда он пропоёт трижды, хозяин выходил на крыльцо. У русских петух — не дух поля, а дар ему: полевому несли ко рву, чтобы никто не видел, пару яиц и старого безголосого петуха, «украденного у добрых соседей» (С. Максимов, «Нечистая,
//   неведомая и крестная сила», 1903). Спорынью петухом и проверяли: давали птице и смотрели, чернеет ли гребень (Э. М. Хоутон, Therapeutic Gazette, 1898; потом — фармакопея США). А ergot, спорынья, — по-французски шпора.
//   Что видно: у обочины, на высоте глаз, сидит петух — ни на чём. Живот лёг на лапы, цевки ушли в перо, видны одни когти — сжаты кольцом вокруг пустоты. Ветка, которой нет, под ним качается: тело ходит вперёд и назад, крылья врозь, как локти у канатоходца,
//   хвост ловит, а голова стоит в воздухе на одном месте. Переступит вбок; потеряет равновесие и поймает его крылом. Гребень с концов чёрный — и чёрного в нём много. Шпоры старые, длинные — той же формы, что рога в колосе: их видно, когда он на земле.
//   Прежде он сидел на вытянутых ногах, и прохожему казался великаном, который стоит на дальнем поле: лапы всего на четыре с половиной единицы ниже глаза, луч через них уходит впятеро дальше (проверка 1.01). Отсюда посадка и тёмный пух за когтями.
//   Что случается: раз в минуту-другую он спрыгивает, идёт к крошкам у полотенца, клюёт, косится — и взлетает обратно, и невидимое под ним прогибается и качается. Подойдёшь вплотную — отходит по своей нити, вбок; не улетает и к тебе не поворачивается.
//   Ночью спит там же, голова под крылом, гребнем к дороге, — но не у того, кто ел: ему кричать. В дождь нахохлился. На рассвете вытягивает шею, разевает клюв — и ни звука: он безголосый. Слышит его только тот, кто ел, и кричит он тогда на весь мир (MEAL.crow; звучит из main.js).
//   Подходит огонь — улетает. Поднялась рожь, завили бороду — сидит на своём месте. Съевшему виден целым, как W (eater, main.js): мир рассыпан на точки, а этот напечатан, — и под когтями у него красная нить пути, от узла бороды к палатке Старца.
// Наше: петух на нити; он на четверть крупнее настоящего. Чего мир не говорит: на чём он сидит и почему цел тот, кто клевал этот хлеб.
// Оси птицы: +z — куда смотрит грудь, +y — вверх; ноль — нить меж когтей, а на земле — земля под лапами. Нить идёт вдоль x. Чистый модуль (test/way3_beard.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { CLUCK, ALARM, cryOf, beakOf } from './eatgrain.js';
import { aloud } from './eatsound.js';
import { AIR } from './skyair.js';
import { burnAt, burnNow, burnsAt } from './burn.js';
import { BEARD, CRUMBS, MEAL, NIT, RYE, cord, nitAt, out, into } from './way3_beard.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, RED = { tone: 0.6, code: C.CINNABAR, emis: 0 };
const GOLD = T(1, { emis: 0.28 }), DARK = T(0.13, { emis: 0.02 }), HORN = T(0.62, { emis: 0.2 });
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ── ТЕЛО ── грудь колесом: [вдоль, середина, полуширина, вверх, вниз]
const TRUNK = [[-3, 1.15, 0.5, 0.4, 0.45], [-2.1, 0.8, 1.15, 0.75, 1], [-0.9, 0.3, 1.66, 1.1, 1.55], [0.5, 0.02, 1.86, 1.35, 1.85], [1.8, 0.22, 1.7, 1.45, 1.95], [2.75, 0.85, 1.2, 1.3, 1.55], [3.25, 1.55, 0.6, 0.75, 0.85]];
const girth = z => { let i = 0; while (i < TRUNK.length - 2 && z > TRUNK[i + 1][0]) i++; const a = TRUNK[i], b = TRUNK[i + 1], k = smooth((z - a[0]) / (b[0] - a[0])); return a.map((v, q) => mix(v, b[q], k)); };
const onBody = (z, a, up = 0) => { const [, c, w, u, d] = girth(z), q = Math.cos(a); return [Math.sin(a) * (w + up), c + q * ((q > 0 ? u : d) + up), z]; };
// перо: от корня к концу, n — наружу; w — полуширина. Три грани
function feather(m, a, b, n, w, o, tip = 0.62) { const t = unit(sub(b, a)), s = unit(cross(n, t)), c = mix3(a, b, tip); m.poly([add(a, s, -w * 0.55), add(c, s, -w), b, add(c, s, w), add(a, s, w * 0.55)], o); }
// перо по телу: из точки (z0, a0) в (z1, a1)
const laid = (m, z0, a0, z1, a1, w, l0, l1, o, tip) => { const a = onBody(z0, a0, l0), b = onBody(z1, a1, l1); feather(m, a, b, unit([Math.sin(a0), Math.cos(a0), 0.15]), w, o, tip); };
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
// СИДИТ — то же тело, но живот лёг на лапы. Ног не видно: спереди грудь нависает над самыми когтями, сзади пух свисает за ветку и ниже её, и между ними — выемка, в которой ветка и проходит. Поэтому за когтями, с какой точки дороги ни смотри, глухая тень пера,
// а не галька поля дальше впятеро. [вдоль, середина, полуширина, вверх, где низ — над веткой]; UP, BACK, TIP — середина тела над веткой, за ней и наклон
const SIT = { UP: 2.95, BACK: -0.35, TIP: 0.16, HEAD: [0, 7.2, 2.1] }, HEN = [[-3.05, 1.2, 0.45, 0.4, 3.2], [-2.5, 0.95, 1.1, 0.72, 1.45], [-1.75, 0.55, 1.66, 0.95, 0.05], [-1.05, 0.3, 1.92, 1.12, -0.95], [-0.42, 0.15, 2, 1.2, -1.3], [-0.28, 0.1, 2.02, 1.24, 0.64], [0.5, 0.02, 2.06, 1.35, 0.58], [1.35, 0.15, 2, 1.42, 0.62], [2.2, 0.5, 1.64, 1.4, 1.1], [2.85, 1, 1.05, 1.2, 2.15], [3.25, 1.5, 0.55, 0.78, 3.4]];
function trunk(m, d, sit = 0) {
  const id = m.id(), K = d ? 10 : 7, L = sit ? HEN.filter((_, i) => d || (i !== 1 && i !== 7 && i !== 9)) : d ? TRUNK : TRUNK.filter((_, i) => i !== 1 && i !== 5), low = (z, c, y) => c - (y - SIT.UP - z * Math.sin(SIT.TIP)) / Math.cos(SIT.TIP);
  m.loft(L.map(q => Array.from({ length: K }, (_, k) => { const a = k / K * TAU, p = onBody(q[0], a); if (!sit) return p; const [z, c, w, u, y] = q, n = Math.cos(a), e = Math.sin(a); return mix3(p, [Math.sign(e) * w * Math.abs(e) ** (n > 0 ? 1 : z < -0.3 && z > -1.5 ? 0.48 : 0.72), c + (n > 0 ? n * u : -low(z, c, y) * (z < -0.3 && z > -1.5 ? Math.abs(n) ** 0.62 : -n)), z], sit); })), { ...DARK, id, hatch: 'ring', slant: 0.3, cap: 'ab' }); if (!d) return;
  // пух снизу — концами перьев, вразнобой
  if (sit === 1) for (const [x, y, l] of [[-1.25, -3.5, 0.34], [-0.62, -3.88, 0.42], [0.08, -4.02, 0.3], [0.7, -3.85, 0.44], [1.3, -3.45, 0.3]]) m.tri([x - 0.36, y + 0.3, -0.52], [x + 0.36, y + 0.3, -0.52], [x * 1.1 + 0.08, y - l, -0.8], { ...DARK, id });
  // седло: длинные перья с поясницы по обе стороны хвоста
  const ids = [m.id(), m.id(), m.id()]; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) laid(m, 0.5 - i * 0.55, s * (0.2 + 0.1 * i), -2 - i * 0.32, s * (1.15 + 0.1 * i), 0.36, 0.12 + 0.03 * i, 0.32 + 0.04 * i, { ...GOLD, id: ids[i % 3] }, 0.45);
}
// крыло сложено: плечо, перевязь, маховые. s — сторона: у каждого своя заготовка, потому что сидящий отводит их от тела порознь, как локти
function folded(m, d, s) {
  const A = [m.id(), m.id()], B = [m.id(), m.id()], D = [m.id(), m.id()], n = d ? 5 : 3;
  for (let i = 0; i < n; i++) { const k = i / (n - 1); laid(m, 0.9 - 0.2 * k, s * mix(1.05, 1.85, k), -2.9 + 0.5 * k, s * mix(1.25, 1.75, k), d ? 0.34 : 0.6, 0.24, 0.42, { ...T(0.86, { emis: 0.18 }), id: D[i % 2] }, 0.7); }
  for (let i = 0; i < n; i++) { const k = i / (n - 1); laid(m, 1.5 - 0.15 * k, s * mix(1, 1.9, k), 0.1 - 0.2 * k, s * mix(1.1, 1.88, k), d ? 0.36 : 0.6, 0.4, 0.5, { ...NIGHT, id: B[i % 2] }, 0.75); }
  for (let i = 0; i < n; i++) { const k = i / (n - 1); laid(m, 2.35 - 0.3 * Math.abs(k - 0.5), s * mix(0.95, 1.85, k), 0.95 - 0.1 * k, s * mix(1.05, 1.85, k), d ? 0.38 : 0.62, 0.42, 0.6, { ...GOLD, id: A[i % 2] }, 0.7); }
}
// крыло раскрыто: a — плечо вверх, b — кисть, open 0…1 — насколько развёрнуто, s — сторона
function wing(m, s, { a = 0, b = a, open = 1 }, d) {
  const A = 2.6, H = 4.6, al = mix(1.25, 0.3, open), be = mix(1.5, 0.15, open), root = [1.35, 1.2, 1.2], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), wx = A * Math.cos(al), wz = A * Math.sin(al) * 0.5, hx = H * Math.cos(be), hz = -H * Math.sin(be);
  const at = (p, q, o = 0) => { const p0 = Math.min(p, wx), e = p - p0; return [s * (root[0] + p0 * ca + e * cb - o * (e > 0 ? sb : sa)), root[1] + p0 * sa + e * sb + o * (e > 0 ? cb : ca), root[2] + q]; }, n = d ? 9 : 5, ids = [m.id(), m.id(), m.id()], put = (P, o) => m.poly(s > 0 ? P : P.slice().reverse(), o);
  // перья веером от руки: второстепенные назад, первостепенные — наружу
  const ray = k => { const u = k / n, x = u < 0.5 ? wx * u * 2 : wx + hx * 0.32 * (u - 0.5) * 2, z = u < 0.5 ? wz * u * 2 : wz + hz * 0.3 * (u - 0.5) * 2, f = mix(0.05, Math.PI / 2 - be, smooth((u - 0.35) / 0.65)), l = mix(3.1, H * 0.78, smooth((u - 0.3) / 0.5)) * (1 - 0.16 * smooth((u - 0.8) / 0.2)); return [x, z, Math.sin(f) * l, -Math.cos(f) * l]; };
  for (let k = 0; k < n; k++) { const [x0, z0, dx, dz] = ray(k), [x1, z1, ex, ez] = ray(k + 1), P = (f, g) => at(mix(x0, x1, g) + mix(dx, ex, g) * f, mix(z0, z1, g) + mix(dz, ez, g) * f, 0.05 * (k % 2)); put([P(0, 0), P(0, 1), P(0.86, 0.96), P(1, 0.5), P(0.82, 0.04)], { ...(k > n * 0.55 ? DARK : T(0.9, { emis: 0.2 })), id: ids[k % 2] }); if (d && k % 2 === 0) put([P(0.1, 0.44), P(0.1, 0.56), P(0.9, 0.53), P(0.9, 0.47)].map(q => [q[0], q[1] + 0.06, q[2]]), { ...(k > n * 0.55 ? BONE : NIGHT), id: ids[k % 2] }); }
  // кроющие
  for (let k = 0; k < 4; k++) { const p = k / 4 * (wx + hx * 0.34), q = (k + 1) / 4 * (wx + hx * 0.34), zz = v => (v < wx ? wz * v / wx : wz + hz * 0.3 * (v - wx) / (hx * 0.34 + 0.01)); put([at(p, zz(p) + 0.5, 0.1), at(q, zz(q) + 0.45, 0.1), at(q, zz(q) - 1.2, 0.12), at((p + q) / 2, zz((p + q) / 2) - 1.5, 0.12), at(p, zz(p) - 1.25, 0.12)], { ...GOLD, id: ids[2] }); }
}
// хвост серпами: два больших, по бокам косицы, под ними — веер рулевых. up — поднят, fan — распущен
const SICKLE = [[0, 0], [1.9, -1.2], [3.9, -2.9], [4.3, -4.5], [3, -5.9], [0.9, -6.6]];
function tail(m, up, fan, d) {
  m.push().move(0, 1.35, -2.5).rotX(up); const ids = [m.id(), m.id(), m.id()], out3 = s => [s, 0.35, 0];
  for (const s of [-1, 1]) for (let i = 0; i < (d ? 3 : 1); i++) { const a = 0.25 + 0.34 * i + fan * 0.2 * i, l = 3.9 - 0.35 * i, x = s * (0.16 + 0.1 * i); m.poly([[x, 0.3, 0.2], [x, -0.5, -0.1], [x + s * 0.24 * (1 + 2 * fan), Math.cos(a + 0.36) * l * 0.74 - 0.3, -Math.sin(a + 0.36) * l * 0.86], [x + s * 0.27 * (1 + 2 * fan), Math.cos(a + 0.2) * l * 1.02 - 0.15, -Math.sin(a + 0.2) * l * 1.04], [x + s * 0.2 * (1 + 2 * fan), Math.cos(a) * l * 0.93, -Math.sin(a) * l * 0.9]], { ...DARK, id: ids[i % 3] }); }
  const one = (s, k, sp, w, o, n) => { const P = spline(SICKLE.map(([y, z], j) => [s * (0.12 + sp * (j / 5) ** 1.3), y * k, z * k * (0.94 + 0.06 * sp)]), n); m.leaf(P, u => w * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.66))) * (u > 0.86 ? (1 - u) / 0.14 : 1), [0, 0.35, -1], out3(s), { ...o, thin: true, fold: 0.35, hatch: 'along' }); };
  for (const s of [-1, 1]) { one(s, 1.06, 0.55 + fan, 0.62, { ...DARK, id: ids[0] }, d ? 2 : 1); if (d) for (let i = 0; i < 4; i++) one(s, 0.86 - 0.13 * i, 0.9 + 0.35 * i + fan, 0.46 - 0.04 * i, i % 2 ? { ...T(0.92, { emis: 0.2 }), id: ids[1] } : { ...DARK, id: ids[2] }, 1); }
  m.pop();
}
// ── ГОЛОВА ── в своих осях: клюв к +z. open — клюв, lid — веко; гребень — пять зубцов: [рост, назад, вбок, где кончается красное]
const COMB = [[0.8, 0.02, 0.06, 0.44], [1.15, 0.1, -0.13, 0.48], [1.36, 0.2, 0.12, 0.5], [1.26, 0.34, -0.17, 0.46], [0.95, 0.48, 0.14, 0.42]];
function head(m, { open = 0, lid = 0 }, d) {
  const id = m.id(), red = { ...RED, id: m.id() }; m.push().scale(0.6, 0.66, 0.86).lathe([[0, -1], [0.8, -0.6], [1, 0.05], [0.72, 0.72], [0, 1]], d ? 8 : 5, { smooth: true, ...GOLD, id }).pop();
  // лицо голое, красное; белая мочка
  for (const s of [-1, 1]) { const x = s * 0.6, P = [[x * 0.95, 0.38, 0.5], [x * 1.04, 0.36, 0.05], [x * 1.05, -0.12, -0.12], [x * 0.95, -0.42, 0.15], [x * 0.72, -0.25, 0.66]]; m.poly(s > 0 ? P : P.slice().reverse(), red); if (!d) continue; const E = (r, e) => Array.from({ length: 7 }, (_, k) => { const a = -s * k / 7 * TAU; return [s * (0.65 + e), 0.12 + Math.cos(a) * r, 0.24 + Math.sin(a) * r]; }); if (lid < 0.9) { m.poly(E(0.2, 0.02), { ...BONE, id }); m.poly(E(0.1, 0.05), { ...NIGHT, id }); } else m.quad([s * 0.68, 0.16, 0.06], [s * 0.68, 0.1, 0.06], [s * 0.68, 0.1, 0.44], [s * 0.68, 0.16, 0.44], { ...NIGHT, id }); m.quad([x * 1.06, -0.18, -0.16], [x * 1.06, -0.2, -0.46], [x * 1.02, -0.56, -0.42], [x * 1.02, -0.5, -0.14], { ...BONE, id: m.id() }); }
  const bk = { ...HORN, id: m.id() }, lift = 0.3 * open, low = -0.62 * open; for (const s of [-1, 1]) { const Q = [[s * 0.26, 0.08, 0.66], [0, 0.3, 0.72], [0, 0.16 + lift * 0.6, 1.3], [0, -0.22 + lift, 1.66], [s * 0.2, -0.06 + lift * 0.3, 1.0]]; m.poly(s > 0 ? Q : Q.reverse(), bk); const R = [[s * 0.22, -0.1, 0.62], [s * 0.13, -0.16 + low * 0.5, 1.05], [0, -0.2 + low, 1.44], [0, -0.3 + low * 0.5, 0.85]]; m.poly(s > 0 ? R : R.reverse(), bk); }
  if (open > 0.15) m.quad([-0.17, -0.06, 0.7], [0.17, -0.06, 0.7], [0.08, -0.1 + low * 0.4, 1.15], [-0.08, -0.1 + low * 0.4, 1.15], { ...RED, id: bk.id });
  // гребень: мясистая пластина и пять зубцов — толстых, тупых, чуть врозь. Верхняя половина зубца чёрная: с концов гребень и чернеет у того, кто клюёт такой хлеб. Тонкий кончик на чёрном небе печатался бы одной обводкой — белой иголкой; здесь чёрному есть место и внутри обводки
  const black = { ...NIGHT, id: red.id }, root = u => [mix(1.08, -1.25, u), 0.46 + 0.3 * Math.sin(Math.PI * mix(0.1, 0.78, u))]; COMB.forEach(([h, back, side, k0], i) => {
    const [za, ya] = root(i / 5), [zb, yb] = root((i + 1) / 5), c = (za + zb) / 2, y = (ya + yb) / 2, w = (za - zb) / 2, at = (q, k, x) => [x * mix(0.25, 0.18, k) + side * k * k, y + 0.16 + h * k, c + q * w - back * k * k], k1 = k0 + 0.1;
    // зубец в сечении — чечевица: и ребром к глазу он чёрный столбик, а не две нитки
    const F = [at(1.3, -0.3, 0), at(0.9, k0, 0), at(0.72, 0.88, 0)], B = [at(-1.3, -0.3, 0), at(-0.9, k1, 0), at(-0.7, 0.9, 0)], T = at(0, 1.05, 0); for (const e of [-1, 1]) { const M = [at(0, -0.3, e), at(0, k0 + 0.05, e), at(0, 0.89, e)], face = (P, o) => m.poly(e > 0 ? P : P.reverse(), o); face([B[0], M[0], M[1], B[1]], red); face([M[0], F[0], F[1], M[1]], red); face([B[1], M[1], M[2], B[2]], black); face([M[1], F[1], F[2], M[2]], black); face([B[2], M[2], T], black); face([M[2], F[2], T], black); } });
  // серёжки
  for (const s of [-1, 1]) for (const e of [-0.07, 0.07]) m.poly([[s * 0.2 + e * 0.4, -0.3, 0.72], [s * 0.26 + e, -0.62, 0.92], [s * 0.28 + e, -1.15, 0.84], [s * 0.26 + e, -1.42, 0.56], [s * 0.26 + e, -1.1, 0.34], [s * 0.2 + e * 0.4, -0.4, 0.36]], red);
}
// ── НОГА ── бедро в пере, пятка назад, цевка, шпора. hip — откуда; foot — середина кольца когтей (нить) или земля под лапой; grip: когти кольцом вокруг нити (вдоль x) или врозь по земле
const GRIP = 0.45;
function leg(m, s, hip, ring0, grip, d, lift = 0, hid = false) {
  const foot = add(ring0, [0, grip * (GRIP + 0.1), 0]), A = 2.15, B = 2.35, v = sub(hip, foot), l = Math.min(A + B - 0.02, Math.hypot(...v)), q = (B * B - A * A + l * l) / (2 * l), h = Math.sqrt(Math.max(0, B * B - q * q)), t = unit(v), back = unit(sub([0, 0, -1], t.map(c => c * -t[2]))), hock = add(add(foot, t, q), back, h), skin = { ...HORN, id: m.id() };
  // сидит (hid) — бедро, пятка и цевка в пуху: видны одни когти
  if (!hid) { m.sweep([add(hip, [0, 0.6, 0.2]), add(hip, [0, -0.2, 0]), mix3(hip, hock, 0.6), add(hock, t, 0.12)], u => mix(0.95, 0.24, smooth(u * 1.05)), d ? 6 : 4, { ...DARK, id: m.id(), hatch: 'ring', slant: 0.5 });
  m.tube([hock, mix3(hock, foot, 0.5), add(foot, t, 0.1)], u => 0.2 - 0.03 * Math.sin(Math.PI * u), d ? 4 : 3, { ...skin, hatch: 'ring' });
  // шпора: старая, длинная, загнута вверх — той же формы, что рог в колосе
  const sp = mix3(hock, foot, 0.62), bk = unit([-s * 0.45, 0.1, -1]); m.sweep([sp, add(add(sp, bk, 0.55), [0, 0.02, 0]), add(add(sp, bk, 1), [0, 0.2, 0]), add(add(sp, bk, 1.32), [0, 0.52, 0])], u => 0.17 * (1 - u) ** 0.8 + 0.02, d ? 4 : 3, { ...NIGHT, id: m.id(), cap: 'a' }); }
  if (!d) { if (grip < 0.5) for (const z of [-0.5, 0, 0.5]) m.tri(add(foot, [-0.08, 0.05, 0]), add(foot, [0.08, 0.05, 0]), add(foot, [Math.sin(z) * 1.3, 0.04, Math.cos(z) * 1.3]), skin); else m.tube([0, 1, 2, 3, 4].map(i => { const a = mix(2.6, -1.2, i / 4), r = GRIP + 0.08; return add(ring0, [0, Math.sin(a) * r, Math.cos(a) * r]); }), 0.15, 3, { ...BONE, id: skin.id }); return; }
  // пальцы: три вперёд, один назад, дальше — когти, длинные и чёрные. На нити они сжаты в кольцо, и в кольце — ничего
  for (const [dir, side, L, turn] of [[1, -0.5, 1.6, 2.95], [1, 0, 1.85, 3.25], [1, 0.5, 1.6, 2.95], [-1, 0, 1.05, 1.9]]) { const at = u => { const a = Math.PI / 2 - dir * u * turn, R = GRIP + 0.14 - 0.05 * u, ring = [ring0[0] + side * 0.95 * Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.12)), ring0[1] + Math.sin(a) * R, ring0[2] + Math.cos(a) * R], flat = [ring0[0] + Math.sin(side) * u * L, ring0[1] + (0.14 + 0.16 * Math.sin(Math.PI * u) - 0.1 * u) + lift * (1 - u) * 0.3 - lift * u * 0.25, ring0[2] + dir * Math.cos(side) * u * L]; return mix3(flat, ring, grip); }; m.tube([0, 0.34, 0.67].map(at), u => 0.155 - 0.02 * u, 4, { ...BONE, id: skin.id }); m.tube([0.67, 0.85, 1].map(at), u => 0.12 * (1 - u) + 0.015, 3, { ...NIGHT, id: skin.id }); }
}

// ── ПТИЦА ЦЕЛИКОМ ── P: body — [x, y, z] середины тела над нулём, pitch — грудью вверх, roll; head — [x, y, z] головы; hy, hp, ht — голова: вбок, вниз, набок; feet — две точки; grip 0…1 — держит нить;
// perch — насколько сел (0 — стоит, 1 — живот на лапах); arms — на сколько отведены сложенные крылья, рад; tuck — голова под крылом, puff — нахохлился, wings — [левое, правое] или null, tail — [поднят, распущен], open — клюв, lid — веко
export function cock(m, P, d = 2) {
  const fine = d > 1, { body: b, pitch = 0.2, roll: rl = 0, head: h, hy = 0, hp = 0, ht = 0, feet, grip = 1, lift = [0, 0], perch = 0, arms = [0, 0], tuck = 0, puff = 0, wings = null, tail: [tu, tf] = [0, 0], open = 0, lid = 0 } = P;
  const cp = Math.cos(-pitch), sp = Math.sin(-pitch), cr = Math.cos(rl), sr = Math.sin(rl), K = 1 + 0.09 * puff, W = v => { const x = v[0] * K, y = v[1] * K, z = v[2]; const y1 = y * cp - z * sp, z1 = y * sp + z * cp; return [b[0] + x * cr - y1 * sr, b[1] + x * sr + y1 * cr, b[2] + z1]; };
  for (const [i, s] of [[0, -1], [1, 1]]) leg(m, s, W([s * 0.9, -1.05, -0.35]), feet[i], grip, fine, lift[i], perch > 0.9);
  m.push().move(...b).rotZ(rl).rotX(-pitch).scale(K, K, 1); if (perch > 0.02 && perch < 0.98) trunk(m, fine, perch); else m.stamp(part('тело' + d + Math.round(perch), q => trunk(q, fine, Math.round(perch)))); if (!wings) for (const [s, a] of [[1, arms[0]], [-1, arms[1]]]) { m.push().move(s * 1.2, 1.25, 1.7).rotZ(s * a).rotY(-0.55 * s * a).move(-s * 1.2, -1.25, -1.7); m.stamp(part('крыло' + s + d, q => folded(q, fine, s))); m.pop(); } else { wing(m, 1, wings[0], fine); wing(m, -1, wings[1], fine); } tail(m, tu, tf, fine); m.pop();
  // шея: от груди к голове; перо вдоль неё, внизу — воротник острыми концами на плечи. Спит — шея сложена назад, под крыло
  const n0 = W([0, 1.2, 1.75]), dir = unit(sub(W([0, 1, 0.55]), W([0, 0, 0]))), hx = h, far = Math.hypot(...sub(h, n0)), thin = cl(4.6 / Math.max(3.4, far), 0.72, 1), mid = mix3(add(mix3(n0, hx, 0.52), dir, 0.45), W([0.75, 2.35, 1.2]), tuck), N = [add(n0, dir, -0.9), n0, mid, add(hx, [0, -0.25, -0.12 + 0.3 * tuck])], R = u => mix(mix(1.42, 0.5, smooth(u * 1.1)), 1.15, puff * 0.5 * (1 - u)) * (1 + 0.1 * puff) * mix(1, thin, smooth(u * 1.6));
  m.sweep(N, R, fine ? 9 : 6, { ...T(0.8, { emis: 0.1 }), id: m.id(), fine: fine ? 2 : 1, hatch: 'along', front: [0, 0.3, 1] });
  if (fine) { const ids = [m.id(), m.id()], c = W([0, 0.95, 1.55]); for (let i = 0; i < 13; i++) { const a = (i / 13 - 0.5) * TAU * 0.9 + Math.PI, e = W([Math.sin(a) * (1.95 + 0.1 * puff), 0.55 - Math.cos(a) * 1.15, 1.75 + Math.cos(a) * -1.35]), t = mix3(c, W([0, 2.1, 2.2]), 0.9), s = add(t, [Math.sin(a) * 0.95, -Math.cos(a) * 0.3, Math.cos(a) * -0.9]); feather(m, s, e, unit(sub(e, c)), 0.42, { ...GOLD, id: ids[i % 2] }, 0.4); } }
  m.push().move(...hx).rotY(hy).rotZ(ht).rotX(hp); head(m, { open, lid: Math.max(lid, tuck) }, fine); m.pop();
  return m;
}

// ══ ПОЗЫ ══ одно и то же — числами: их можно смешивать, и птица не прыгает из позы в позу
const REST = { bx: 0, by: 4.35, bz: -0.2, pitch: 0.3, roll: 0, hx: 0, hy: 9.15, hz: 2.35, turn: 0, nod: 0.1, tilt: 0, lx: -0.66, ly: 0, lz: 0, rx: 0.66, ry: 0, rz: 0, ll: 0, rl: 0, grip: 1, perch: 0, al: 0, ar: 0, tuck: 0, puff: 0, wl: 0, wr: 0, fl: 0, tu: 0.42, tf: 0, open: 0, lid: 0 }, KEYS = Object.keys(REST);
const blend = (a, b, k) => { const o = {}; for (const q of KEYS) o[q] = a[q] + (b[q] - a[q]) * k; return o; }, pose = (...L) => Object.assign({}, REST, ...L);
function show(m, q, d) { const one = k => ({ a: q.fl * k, b: (q.fl * 1.25 - 0.1) * k, open: smooth((k - 0.15) / 0.85) }), w = q.wl > 0.3 || q.wr > 0.3 ? [one(q.wl), one(q.wr)] : null; cock(m, { body: [q.bx, q.by, q.bz], pitch: q.pitch, roll: q.roll, head: [q.hx, q.hy, q.hz], hy: q.turn, hp: q.nod, ht: q.tilt, feet: [[q.lx, q.ly, q.lz], [q.rx, q.ry, q.rz]], grip: q.grip, lift: [q.ll, q.rl], perch: q.perch, arms: [q.al, q.ar], tuck: q.tuck, puff: q.puff, wings: w, tail: [q.tu, q.tf], open: q.open, lid: q.lid }, d); }
// сидит: ветка, которой нет, ходит под ним, и он ходит вокруг неё: живот на когтях, тело — вперёд и назад на три четверти единицы, крылья чуть врозь, как локти у канатоходца, а голова висит в одной точке мира. Хвост ловит: тело клюнуло вперёд —
// он взлетел, откинулось — упал и распустился, и каждый раз на миг позже тела. lean — наклон, рад (плюс — назад), late — он же мгновением раньше: им живёт хвост; rl — крен; sag — на сколько нить просела против ровного
const sitting = ({ lean, late, heel, sag, breath, look, tilt, cry, gape = 0, nap, wet, caught, side, fl }) => { const up = SIT.UP - 0.12 * nap - 0.1 * wet + 0.3 * sag + 0.45 * cry, [hx, hy, hz] = mix3(mix3(mix3(SIT.HEAD, [0, 5.9, 1.9], wet), [0, 9.7, 3], cry), [0.8, 5.35, 0.8], nap), e = Math.abs(lean), back = lean + 0.3 * cry, c = Math.cos(back), n = Math.sin(back);
  return pose({ by: up * c + SIT.BACK * n + 0.04 * breath, bz: SIT.BACK * c - up * n, pitch: SIT.TIP + back - 0.04 * nap, roll: heel, bx: -up * Math.sin(heel), hx, hy: hy - 0.6 * sag, hz, lx: -0.77, rx: 0.77, turn: look * (1 - cry) * (1 - nap) + 1.75 * nap, nod: 0.1 - 0.6 * cry + 0.2 * wet + 0.5 * nap, tilt: tilt * (1 - cry) * (1 - nap), perch: 1, al: (0.1 + 1.1 * e - 0.5 * heel) * (1 - nap) * (1 - 0.7 * wet), ar: (0.1 + 1.1 * e + 0.5 * heel) * (1 - nap) * (1 - 0.7 * wet), tuck: nap, puff: Math.max(0.85 * nap, wet), wl: caught * (side > 0 ? 1 : 0.35), wr: caught * (side > 0 ? 0.35 : 1), fl, tu: -0.3 - 1.7 * late - 0.75 * wet - 0.3 * nap - 0.2 * cry, tf: Math.max(0.5 * caught, cl(1.6 * late, 0, 0.5)), open: gape, lid: wet > 0.6 ? 1 : 0 }); };
// идёт: шаг — стоит нога, пока тело над ней проходит; голова рывком вперёд — и ждёт тело. ph — кругов шага, go 0…1 — насколько идёт
const STRIDE = 2.5, tread = p => { const u = p - Math.floor(p); return u < 0.6 ? [mix(1, -1, u / 0.6), 0] : [mix(-1, 1, smooth((u - 0.6) / 0.4)), Math.sin(Math.PI * (u - 0.6) / 0.4)]; }, thrust = p => { const u = p - Math.floor(p); return u < 0.62 ? mix(0.5, -0.45, u / 0.62) : mix(-0.45, 0.5, smooth((u - 0.62) / 0.38)); };
const walking = (ph, go) => { const [l, a] = tread(ph), [r, b] = tread(ph + 0.5), k = STRIDE * 0.5 * go; return pose({ by: 4.75 + 0.12 * Math.cos(ph * 2 * TAU) * go, bz: 0, pitch: 0.22, roll: 0.05 * Math.sin(ph * TAU) * go, hy: 9.2, hz: 2.9 + 1.15 * thrust(ph * 2) * go, lz: l * k, ly: 0.95 * a * go, rz: r * k, ry: 0.95 * b * go, ll: a * go, rl: b * go, grip: 0, tu: 0.38 + 0.06 * Math.sin(ph * 2 * TAU) * go }); };
// клюёт: вся птица — коромысло: голова до земли, хвост вверх
const pecking = k => pose({ by: 4.35 - 0.5 * k, bz: 0.3 * k, pitch: 0.22 - 1.02 * k, hy: mix(9.1, 0.95, k), hz: mix(2.9, 4.7, k), nod: 1.05 * k, lz: -0.3, rz: 0.5, grip: 0, tu: 0.38 + 0.35 * k });
// летит: ноги поджаты или вытянуты к нити, крылья бьют
const flying = (beat, land) => pose({ by: 4.5, bz: -0.3, pitch: mix(0.5, 0.85, land), hy: 9.4, hz: 2.9, ly: mix(1.7, 0.1, land), ry: mix(1.5, 0.1, land), lz: mix(-0.9, 0.5, land), rz: mix(-1.1, 0.5, land), grip: 0.25, wl: 1, wr: 1, fl: 0.25 + 1.05 * Math.cos(beat * TAU), tu: mix(0.1, -0.25, land), tf: mix(0.5, 1, land) });

// ══ ЧТО ДЕЛАЕТ ══ сидит (sit), спрыгивает (drop), идёт (walk), клюёт (peck), взлетает (rise); подходит огонь — улетает (flee) и его нет (gone), пока под новой рожью снова не завили бороду
export const COCK = { HOME: 27, REST: [24, 30], ENDS: [19, 44], SHY: 17, FAR: 46, TRIP: [55, 60], DROP: 1.0, RISE: 1.15, V: 6.4, LEAVE: 140 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PERCH = () => Math.atan2(-NIT.DIR[1], NIT.DIR[0]), ON = s => nitAt(s);
export const hatch = () => ({ st: 'sit', t: 0, s: COCK.HOME, to: null, k: 0, p: null, yaw: PERCH(), ph: 0, go: 0, land: 99, trip: 24, shift: 9, slip: 17, slipAt: 99, side: 1, cryAt: 99, cry: 1, dawn: 5, n: 0, nap: 0, wet: 0, look: 0, tilt: 0, lookAt: 0, meals: 0, ate: 0, cue: 0, cueAt: 0, was: null, from: null, mixT: 1 });
// один шаг птицы: e — где глаз странника (в своих осях вещи), W — { night, rain, noon, due, dawn, calm, eaten, back }; отдаёт события — что слышно
export function cockStep(B, dt, e, W, g) {
  const ev = [], go = st => { B.from = B.was; B.mixT = 0; B.st = st; B.t = 0; }, R = (k = 0) => roll(B.n, k + 3); B.t += dt; B.mixT += dt; B.land += dt; B.slipAt += dt; B.cryAt += dt;
  if (W.cry) { B.cue = W.cry; B.cueAt = 0; W.cry = 0; } else if (B.cue && (B.cueAt += dt) > 6) B.cue = 0;       // крик велен, а он на земле: дойдёт до нити — крикнет
  const ease = (k, to, up, dn = up) => B[k] + cl(to - B[k], -dt * dn, dt * up), awake = B.nap < 0.15 && B.wet < 0.4;
  if (B.st === 'gone') { if (W.back) { Object.assign(B, hatch()); ev.push('back'); } return ev; }
  if (W.due < COCK.LEAVE && B.st !== 'flee' && !W.back) { B.p0 = placeOf(B, g); go('flee'); B.n++; ev.push('flap'); return ev; }
  B.nap = ease('nap', W.night && !W.eaten && B.st === 'sit' ? 1 : 0, 0.3, 1.2); B.wet = ease('wet', W.rain && B.st === 'sit' ? 1 : 0, 0.5, 0.4);
  // взгляд — рывками, в свою сторону: на странника он не оборачивается
  if ((B.lookAt -= dt) < 0) { B.n++; B.lookAt = 0.5 + 1.7 * R(1); B.look = 1.9 * (R(2) - 0.5); B.tilt = R(4) < 0.3 ? 0.7 * (R(5) - 0.5) : 0; }
  if (B.st === 'sit') {
    const P = ON(B.s), d = Math.hypot(P[0] - e[0], P[2] - e[2]), se = e[0] * NIT.DIR[0] + e[2] * NIT.DIR[1], [lo, hi] = COCK.ENDS;
    if (B.cue) { B.cryAt = 0; B.cry = B.cue; B.cue = 0; B.nap = Math.min(B.nap, 0.3); }
    if (d < COCK.SHY && B.to === null && B.cryAt > 3.7) { const way = B.s >= se ? 1 : -1, to = cl(B.s + way * 4, lo, hi); if (Math.abs(to - B.s) > 0.6) { B.to = to; B.fast = d < 10 ? 2.2 : 1.4; B.k = 0; B.s0 = B.s; } }
    else if (B.to === null && awake && B.land > 3 && B.cryAt > 3.7) {
      if ((B.shift -= dt) < 0) { B.n++; B.shift = 7 + 11 * R(6); const [a, b] = COCK.REST, far = B.s < a - 0.5 || B.s > b + 0.5, to = far ? (d > COCK.FAR ? COCK.HOME : B.s) : cl(B.s + (R(7) < 0.5 ? -1 : 1) * (0.9 + 0.9 * R(8)), a, b); if (Math.abs(to - B.s) > 0.4) { B.to = to; B.fast = 1; B.k = 0; B.s0 = B.s; } }
      else if ((B.slip -= dt) < 0) { B.n++; B.slip = 19 + 22 * R(9); B.slipAt = 0; B.side = R(10) < 0.5 ? -1 : 1; ev.push('slip'); }
      else if (W.dawn && (B.dawn -= dt) < 0) { B.n++; B.dawn = 16 + 14 * R(11); B.cryAt = 0; B.cry = 1; }
      else if (!W.noon && !W.eaten && !W.night && !W.rain && W.due > 400 && (B.trip -= dt) < 0) { if (CRUMBS.some(([x, z]) => Math.hypot(x - e[0], z - e[2]) < 9)) B.trip = 6; else { B.n++; B.p0 = P; B.trip = COCK.TRIP[0] + COCK.TRIP[1] * R(12); B.meals = 0; B.ate = Math.floor(3 * R(13)); go('drop'); ev.push('flap'); } } }
    if (B.to !== null) { const L = Math.abs(B.to - B.s0), n = Math.max(1, Math.round(L / 0.85)), was = Math.floor(B.k * n); B.k = Math.min(1, B.k + dt * B.fast * 2 / n); B.s = mix(B.s0, B.to, B.k); if (Math.floor(B.k * n) > was) ev.push('grip'); if (B.k >= 1) B.to = null; }
  } else if (B.st === 'drop') { if (B.t >= COCK.DROP) { B.p = spotAfter(B, g); B.yaw = Math.atan2(...aim(B.p, CRUMBS[B.ate])); ev.push('land'); go('walk'); } }
  else if (B.st === 'walk') {
    const home = ON(COCK.HOME), lift = [home[0] - 6, home[2] + 3.4], near = Math.hypot(B.p[0] - e[0], B.p[2] - e[2]), shy = near < 8.5; if (shy && !B.back) B.back = true; const [tx, tz] = B.back ? lift : CRUMBS[(B.ate + B.meals) % 3], dx = tx - B.p[0], dz = tz - B.p[2], l = Math.hypot(dx, dz);
    B.yaw += cl(wrap(Math.atan2(dx, dz) - B.yaw), -dt * 4.5, dt * 4.5); const v = (shy ? 1.7 : 1) * COCK.V * cl(Math.cos(wrap(Math.atan2(dx, dz) - B.yaw))) * cl(l / 1.4, 0.25, 1); B.go += (cl(v / COCK.V, 0, 1) - B.go) * Math.min(1, dt * 8); B.p[0] += Math.sin(B.yaw) * v * dt; B.p[2] += Math.cos(B.yaw) * v * dt; const was = Math.floor(B.ph * 2 + 0.2); B.ph += v * dt / (STRIDE * 2 * 0.833); if (Math.floor(B.ph * 2 + 0.2) > was) ev.push('step');
    if (l < (B.back ? 0.7 : 4.4)) { if (B.back) { B.back = false; B.p0 = B.p.slice(); B.s = COCK.HOME; go('rise'); ev.push('flap'); } else go('peck'); }
  } else if (B.st === 'peck') { B.go = 0; const was = Math.floor(B.t / 0.62), n = 3 + (B.n + B.meals) % 2; if (B.t % 0.62 > 0.2 && (B.t - dt) % 0.62 <= 0.2 && was < n) ev.push('peck'); if (B.t > n * 0.62 + 1.7 || Math.hypot(B.p[0] - e[0], B.p[2] - e[2]) < 8.5) { B.meals++; if (B.meals > 1) B.back = true; go('walk'); } }
  else if (B.st === 'rise') { if (B.t >= COCK.RISE) { B.land = 0; B.yaw = PERCH(); B.shift = 6; B.slip = Math.max(B.slip, 9); go('sit'); ev.push('grip', 'catch'); } }
  else if (B.st === 'flee' && B.t > 4.2) go('gone');
  // крылья бьют — слышно на каждый взмах
  const f = flapOf(B); if (f !== null) { const q = Math.floor(f); if (q !== B.flap) { if (B.flap !== undefined && B.st !== 'sit') ev.push('flap'); B.flap = q; } } else B.flap = undefined; return ev;
}
const aim = (p, [x, z]) => [x - p[0], z - p[2]], flapOf = B => (B.st === 'drop' ? B.t * 5.2 : B.st === 'rise' ? (B.t > 0.22 ? (B.t - 0.22) * 6.6 : null) : B.st === 'flee' ? B.t * 6.2 : null);
function spotAfter(B, g) { const [x, , z] = B.p0, c = CRUMBS[B.ate || 0], l = Math.hypot(c[0] - x, c[1] - z) || 1, X = x + (c[0] - x) / l * 6.5, Z = z + (c[1] - z) / l * 6.5; return [X, g(X, Z), Z]; }
// как нить держит: сел — просела, качнулась, успокоилась
export const sagOf = t => (t > 5 ? 0 : -1.5 * Math.exp(-1.25 * t) * Math.sin(t * TAU * 0.92)), swayOf = t => (t > 7 ? 0 : 0.55 * Math.exp(-0.8 * t) * Math.sin(t * TAU * 0.55));
// где он: место и куда стоит
export function placeOf(B, g) {
  if (B.st === 'sit') { const P = ON(B.s); return [P[0], P[1] + sagOf(B.land), P[2] + swayOf(B.land)]; }
  if (B.st === 'drop') { const G = spotAfter(B, g), u = cl(B.t / COCK.DROP), A = B.p0; return [mix(A[0], G[0], smooth(u)), mix(A[1], G[1], u ** 1.6) + 1.6 * Math.sin(Math.PI * u) * (1 - u), mix(A[2], G[2], smooth(u))]; }
  if (B.st === 'rise') { const A = B.p0, P = ON(B.s), u = cl((B.t - 0.22) / (COCK.RISE - 0.22)), h = u < 0.78 ? 1.12 * smooth(u / 0.78) : mix(1.12, 1, smooth((u - 0.78) / 0.22)); return [mix(A[0], P[0], smooth(u)), mix(A[1], P[1], h), mix(A[2], P[2], smooth(u))]; }
  if (B.st === 'flee') { const t = B.t, s = 30 * Math.max(0, t - 0.25 * (1 - Math.exp(-t * 4))), A = B.p0; return [A[0] - 0.62 * s, A[1] + 9 * smooth(t / 1.2) + 2.5 * t, A[2] - 0.78 * s]; }
  return [B.p[0], g(B.p[0], B.p[2]), B.p[2]];
}
export function poseOf(B, t, W = {}) {
  const calm = W.calm ? 0.35 : 1; let q;
  if (B.st === 'sit') {
    const u = B.slipAt, c = u < 1.9 ? smooth(u / 0.14) * (1 - smooth((u - 0.85) / 0.9)) : 0, l = B.land < 2.4 ? (1 - smooth((B.land - 0.5) / 1.7)) : 0, big = Math.max(c, l) * (W.calm ? 0.7 : 1), y = B.cryAt, cry = cryOf(B.cry, y), gape = beakOf(B.cry, y);      // поза — по той же кривой, что и голос (eatgrain.js): вдох, «ку», тишина, «ка-ре-ку-у»
    // ветка качается: раз в две с половиной секунды, то тише, то сильнее; оступился или сел — качнуло разом. Спит — качает едва
    const sway = z => calm * (1 - 0.75 * B.nap) * (1 - 0.45 * B.wet) * ((0.19 + 0.06 * Math.sin(z * 0.37 + 1) + 0.05 * (W.wind || 0)) * Math.sin(z * 2.45 + 0.6 * Math.sin(z * 0.53)) + 0.02 * Math.sin(z * 5.3 + 2)), jolt = (v, k, rate, w, f) => (v > 0 && v < 3 ? k * calm * Math.exp(-rate * v) * f(v * w) : 0), lean = z => sway(t - z) + jolt(u - z, 0.42 * B.side, 1.5, 5.2, Math.sin) + jolt(B.land - z, -0.36, 1.2, 5, Math.cos);
    q = sitting({ lean: lean(0), late: lean(0.17), heel: calm * (1 - 0.8 * B.nap) * 0.07 * Math.sin(t * 1.31 + 0.8), sag: sagOf(B.land), breath: Math.sin(t * (1.9 - 0.9 * B.nap)), look: B.look, tilt: B.tilt, cry, gape, nap: smooth(B.nap), wet: smooth(B.wet), caught: big, side: B.side, fl: 0.35 + 0.75 * big * Math.sin(t * 19) * calm });
    // шаг вбок: одна лапа отпускает, другая держит
    if (B.to !== null) { const L = B.to - B.s0, n = Math.max(1, Math.round(Math.abs(L) / 0.85)), f = (B.k * n) % 1, one = L / n, w = Math.sign(L), a = smooth(f * 2), b = smooth(f * 2 - 1), A = one * (a - f), Z = one * (b - f), up = [Math.sin(Math.PI * cl(f * 2)), Math.sin(Math.PI * cl(f * 2 - 1))], [l, r] = w > 0 ? [Z, A] : [A, Z], [ul, ur] = w > 0 ? [up[1], up[0]] : up; q.lx += l; q.rx += r; q.ly += 0.45 * ul; q.ry += 0.45 * ur; q.roll += 0.06 * w * Math.sin(Math.PI * 2 * f); q.bx += 0.1 * w; }
  } else if (B.st === 'walk') { q = walking(B.ph, B.go); q.turn = 0.25 * B.look * (1 - B.go); }
  else if (B.st === 'peck') { const n = 3 + (B.n + B.meals) % 2, f = B.t / 0.62, k = f < n ? Math.sin(Math.PI * cl((f % 1) / 0.72)) ** 1.4 : 0, eye = cl((f - n) * 3) * (1 - smooth((B.t - n * 0.62 - 1.3) / 0.4)); q = blend(pecking(f < n ? mix(0.5, 1, k) : 0.5 * (1 - cl((f - n) * 3))), pose({ by: 4.6, pitch: 0.05, hy: 7.6, hz: 3.5, turn: 1.15 * (B.look < 0 ? -1 : 1), tilt: 0.55 * (B.look < 0 ? 1 : -1), nod: 0.25, lz: -0.3, rz: 0.5, grip: 0 }), eye); }
  else if (B.st === 'drop') q = flying(flapOf(B), smooth((B.t / COCK.DROP - 0.6) / 0.4));
  else if (B.st === 'rise') { const c = smooth(B.t / 0.16) * (1 - smooth((B.t - 0.16) / 0.1)); q = B.t < 0.24 ? blend(walking(B.ph, 0), pose({ by: 3.3, bz: -0.4, pitch: 0.15, hy: 7.6, hz: 2.8, grip: 0, wl: 0.3, wr: 0.3, fl: 0.9 }), c) : flying(flapOf(B), smooth((B.t / COCK.RISE - 0.62) / 0.38)); }
  else q = flying(flapOf(B) || 0, 0);
  const out = B.from && B.mixT < 0.22 ? blend(B.from, q, smooth(B.mixT / 0.22)) : q; B.was = out; return out;
}
export const yawOf = B => (B.st === 'walk' || B.st === 'peck' ? B.yaw : B.st === 'sit' ? PERCH() : B.st === 'flee' ? mixA(PERCH(), Math.atan2(-0.62, -0.78), smooth(B.t / 0.5)) : B.st === 'drop' ? mixA(PERCH(), Math.atan2(...aim(B.p0, CRUMBS[B.ate || 0])), smooth(B.t / 0.6)) : mixA(B.yaw, PERCH(), smooth(B.t / 0.8)));
const mixA = (a, b, k) => a + wrap(b - a) * k;

// ── СЛЫШНО ── лапы, крылья, клевок. Голоса у него нет: петуха полю носили старого, безголосого; крик — только в ходу (main.js), его слышит тот, кто ел
export const SND = {
  flap: [0.24, b => b.hiss(1, u => 110 + 160 * u, u => 620 + 700 * Math.sin(Math.PI * u), 0.13, 0, 0.28, 1.5).hit(0.55, [[74, 1, 0.03], [150, 0.5, 0.02]], 14, 0.012).hiss(0.35, 700, 3000, 0.09, 0.03, 0.4, 1.4, 90)],
  grip: [0.1, b => b.grit(1, 9, 1400, 4200, 0.7, 0.05).hit(0.35, [[310, 1, 0.008], [720, 0.5, 0.005]], 1.4)],
  peck: [0.09, b => b.hit(1, [[420, 0.8, 0.008], [980, 1, 0.006], [2100, 0.5, 0.003]], 0.7).grit(0.5, 7, 900, 3200, 0.6, 0.05, 0.004)],
  step: [0.1, b => b.grit(1, 12, 700, 3200, 0.6, 0.06).hiss(0.3, 400, 1900, 0.06)],
  land: [0.3, b => b.hit(1, [[82, 1, 0.03], [170, 0.5, 0.018]], 9).grit(0.6, 26, 500, 2600, 0.9, 0.16).hiss(0.35, 200, 1500, 0.14)],
};
const LOUD = { flap: [0.05, 260], grip: [0.016, 90], peck: [0.028, 110], step: [0.011, 70], land: [0.045, 180] };

// где он сейчас — упору: в птицу не входят. Три круга по длине — грудь, спина, хвост (main.js: roam); летит или улетел — далеко
export const SPOT = { R: 4.8, ALONG: [0.9, -2.6, -6.3], at: [[1e5, 1e5], [1e5, 1e5], [1e5, 1e5]] };
let HOT = null; const dueNow = () => { if (!burnsAt(burnNow())) return 1e9; HOT ??= burnAt(...BEARD.AT); return HOT - burnNow(); };
export function buildCock(m) { return m; }
export function liveCock(m, tk, E, g0, mem) {
  const t = tk / 60, B = mem.B ||= hatch(), [ex, ez] = into(E.x, E.z), e = [ex, E.y ?? 21, ez], g = (x, z) => g0(...out(x, z)), D = Math.hypot(E.x, E.z), sky = E.sky, W = { night: !!(sky && sky.night), rain: AIR.rain > 0.2, noon: AIR.noon > 0.12, dawn: !!sky && (sky.name === 'рассвет' || (sky.name === 'день' && (E.phase ?? 0.3) < 0.03)), due: Math.min(E.due ?? 1e9, dueNow()), back: RYE.tied && dueNow() < 0, calm: !!E.calm, eaten: MEAL.k() > 0.02, wind: E.wind || 0, cry: MEAL.crow || 0 };
  if (mem.t === undefined && W.due < COCK.LEAVE && !W.back) B.st = 'gone'; if (mem.t === undefined && B.st === 'sit') { B.nap = W.night && !W.eaten ? 1 : 0; B.wet = W.rain ? 1 : 0; }
  let dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.8); mem.t = t; if (W.cry) { MEAL.crow = 0; B.cue = W.cry; B.cueAt = 0; W.cry = 0; } const ev = []; while (dt > 1e-6) { const q = Math.min(dt, 1 / 30); ev.push(...cockStep(B, q, e, W, g)); dt -= q; }
  const P = B.st === 'gone' ? null : placeOf(B, g), yaw = yawOf(B), firm = P && (B.st === 'sit' || B.st === 'walk' || B.st === 'peck'); SPOT.ALONG.forEach((l, i) => { SPOT.at[i] = firm ? out(P[0] + Math.sin(yaw) * l, P[2] + Math.cos(yaw) * l) : [1e5, 1e5]; }); if (!P || (B.st === 'flee' && B.t > 4)) return;
  m.push().rotY(BEARD.TURN).move(...P).rotY(yaw); show(m, poseOf(B, t, W), D < 62 || Math.hypot(P[0] - ex, P[2] - ez) < 62 ? 2 : 1); m.pop();
  // съевший видит нить, на которой он сидит; но сам петух напечатан целиком и закрыл бы её своим пухом — поэтому тот её отрезок, что у него в когтях, печатается вместе с ним: к ближнему боку длиннее, там за нитью виден пух
  if (W.eaten && B.st === 'sit') { const side = ((e[0] - P[0]) * NIT.DIR[0] + (e[2] - P[2]) * NIT.DIR[1]) / (Math.hypot(e[0] - P[0], e[2] - P[2]) || 1), l = s => s * (1.75 + 1.1 * Math.max(0, s * side)) * smooth(MEAL.k() / 0.4); m.push().rotY(BEARD.TURN); cord(m, [nitAt(B.s + l(-1)), P, nitAt(B.s + l(1))], e, () => 0.085, { tone: 0.6, code: C.CINNABAR, emis: 2, id: 243 }); m.pop(); }
  const [X, Z] = out(P[0], P[2]); let had = {}; for (const q of ev) if (SND[q] && !had[q]) { had[q] = 1; sound(E, 'петух ' + q, SND[q], X, Z, { lv: LOUD[q][0], R: LOUD[q][1], rate: 0.92 + 0.16 * roll(B.n, 21) }); }
  // голос вблизи — только съевшему: покоен — «ко-ко», соскользнул или спугнули — «кр-р»
  if (W.eaten && B.cryAt > 4.5 && !(t < mem.say)) { const shout = !!(had.flap || ev.includes('slip')); if (shout || (B.n !== mem.n && B.n % 4 === 0 && B.nap < 0.2)) { mem.say = t + 3.5; aloud(E, shout ? 'петух кр-р' : 'петух ко-ко', shout ? ALARM : CLUCK, X, Z, { R: 260, lv: shout ? 0.07 : 0.06, rate: 0.96 + 0.08 * roll(B.n, 23) }); } mem.n = B.n; }
}
// строка вещи — функцией: way3_beard.js берёт её в свои ROWS, а этот файл берёт у него нить и место; круг ввозов рвётся на том, что здесь при загрузке ничего чужого не читается
export function cockRows(AT) { return [['path_beard_cock', AT, { of: 'path_beard', spared: true }, buildCock, 1, [0, 0], [], null, { live: liveCock, own: d => (d < 90 ? 0 : d < 180 ? 1 : d < 420 ? 4 : 30), eater: true, roam: { r: 4.8, stop: p => p, at: () => SPOT.at } }]]; }
