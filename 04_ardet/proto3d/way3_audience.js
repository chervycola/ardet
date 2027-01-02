// ═══════════════════════════════════════
// ГОСУДАРЬ ПРИНИМАЕТ — кольцо 2, восток, лето 210 года до н. э. Закон дня — weave/PHILOSOPHY_MAP.md §0¼; общее для дорог — roadkit.js
//   Как было: Цинь Шихуан объезжал страну и умер в Шацю. Министр Ли Сы побоялся смуты и скрыл: гроб положили в крытую повозку, рядом посадили евнуха, которому тот верил; «куда прибывали — подавали еду, чиновники докладывали, как прежде, и
//   евнух изнутри повозки утверждал их доклады». Знали младший сын Ху Хай, Чжао Гао и ещё пять-шесть евнухов («獨子胡亥、趙高及所幸宦者五六人知上死», гл. 6; в гл. 87 назван и сам Ли Сы). Стояла жара, из повозки пошёл запах — велели чиновникам везти на возах по ши солёной рыбы, «чтобы его заглушить» (Сыма Цянь, «Исторические записки», гл. 6:
//   «百官奏事如故，宦者輒從轀涼車中可其奏事… 乃詔從官令車載一石鮑魚，以亂其臭» — ctext.org/shiji/qin-shi-huang-ben-ji; пересказ — en.wikipedia.org/wiki/Qin_Shi_Huang).
//   Повозка — по бронзовой, найденной у его гробницы в 1980 году: крытый кузов, окна задвижные, решёткой, дверь сзади, овальный навес «как зонт» (en.wikipedia.org/wiki/Qin_bronze_chariots; travelchinaguide.com). Её зовут и тем же словом, что у Сыма Цяня, —
//   «вэньлян» (музейные и газетные статьи); на вожжах самой повозки, по одной из них, написано «安车第一», «аньчэ» — по выдаче поиска, отчёта о раскопках мы не видели. Спиц у неё тридцать (cssn.cn/skgz/bwyc/202508/t20250827_5912762.shtml, по выдержке). Тридцать их и у Лао-цзы: «тридцать спиц сходятся в одной ступице; где пусто — там и польза повозки» («Дао дэ цзин», 11), — а книгу ту, по преданию, записали
//   на заставе, что стоит на этой же дороге кольцом раньше (ar_12, st_16).
//   Что видно: у дороги повозка без лошадей, ставни задвинуты. К окну по лавке — очередь дощечек-докладов. Столик с едой: остыла, не тронута; палочки стоят в каше — так ставят мёртвым. За повозкой воз с рыбой. Мухи над рыбой — и над повозкой.
//   Что случается: F у окна — подал. Дощечка съезжает к щели, изнутри её берут; тихо; удар; отдают с печатью. Принимают всех: за минуту четверых, и без тебя тоже, и ночью при плошке. Обошёл — рыба остаётся сбоку, дверь отошла: внутри темно, и всё.
//   И в этой темноте опять ударила печать.
//   Огонь: сгорят и повозка, и доклады. Печати на них были из глины, а глина от огня твердеет: на пепле лежит горка «утверждаю» — без единого слова о том, что утверждено. Сколько раз подал ты, помнит его браузер: твои лежат там же.
// Наше: повозка на треть больше настоящей, дощечки — вдвое; что очередь движется сама; росчерки на дощечках — не письмо. Палочки стоймя — обычай народный, и был ли он при Цинь, неизвестно (folklore.usc.edu/chopstick-in-rice-bowl).
//   Печати в огне: о находке в Линьцзы 1898 года писали, что там стояла канцелярия, дощечки сгорели, а глина осталась (news.ifeng.com/c/8MIK4FchcrX); что обожгло её пожаром — наша догадка.
import { C, Mesh, spline } from './mesh.js';
import { woodMark } from './matter_wood.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt, burnsAt, timeOf } from './burn.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
// Свои оси: −x — вперёд, куда едут (на запад, домой, к городку); −z — к дороге; ноль — середина кузова на земле. В мире повёрнуто на TURN, вдоль дороги.
// BODY — кузов [x0, x1, полуширина, пол, верх]; BOX — место возницы; HOOD — навес: середина, полуоси, край, верх; WHEEL — [x, z, r]; WIN — окно к дороге [x0, x1, y0, y1]; SILL — полка под ним; ROW — ряд докладов: где первый, шаг, сколько
export const AU = { AT: [16996, 11924], TURN: -0.39, BODY: [-12, 17, 12.5, 11.5, 30], BOX: [-28, -12, 18.5], HOOD: [-4, 35, 24, 31, 39.5], WHEEL: [8, 18.6, 12.6], WIN: [-10.6, -2.6, 20.4, 28], SILL: 19.4, ROW: [-13.6, 3.3, 11], SPOKES: 30, AJAR: 0.8, DROP: [-6.6, -23.6] };
const cT = Math.cos(AU.TURN), sT = Math.sin(AU.TURN); export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];
const land = g => (x, z) => g(...out(x, z));

// ── КОЛЕСО ── тридцать спиц: столько их у бронзовой повозки из гробницы
export function wheel(m, r, n, { rim = T(0.16), spoke = T(0.2), w = 1.1, hub = 1.9 } = {}) {
  const K = 30, id = m.id(), ring = (q, z) => Array.from({ length: K }, (_, k) => { const a = k / K * TAU; return [Math.sin(a) * q, Math.cos(a) * q, z]; }), A = ring(r, -w / 2), B = ring(r, w / 2), D = ring(r - 1.5, w / 2), E = ring(r - 1.5, -w / 2); for (let k = 0; k < K; k++) { const i = (k + 1) % K; m.quad(A[k], A[i], B[i], B[k], { ...rim, id }); m.quad(B[k], B[i], D[i], D[k], { ...rim, tone: rim.tone + 0.35, id }); m.quad(D[k], D[i], E[i], E[k], { ...rim, id }); m.quad(E[k], E[i], A[i], A[k], { ...rim, tone: rim.tone + 0.35, id }); }
  const s = m.id(); for (let k = 0; k < n; k++) { const a = k / n * TAU, c = Math.cos(a), q = Math.sin(a), P = (d, e, z) => [q * d + c * e, c * d - q * e, z]; for (const z of [-0.28, 0.28]) m.quad(P(hub * 0.8, -0.17, z * 1.6), P(hub * 0.8, 0.17, z * 1.6), P(r - 1.3, 0.3, z), P(r - 1.3, -0.3, z), { ...spoke, id: s }); }
  m.push().rotX(Math.PI / 2).lathe([[hub * 0.55, -3.4], [hub * 0.8, -2.2], [hub, -0.8], [hub, 0.8], [hub * 0.8, 2.2], [hub * 0.6, 3.6], [0, 3.7]], 12, { ...T(0.5), smooth: true, id: m.id() }).pop();
}
// ── НАВЕС ── овальный, с выгибом, как панцирь; снизу спицы. Тот же зонт, только на одного
function hood(m) {
  const [cx, rx, rz, y0, y1] = AU.HOOD, K = 36, R = [[1, 0], [0.97, 0.12], [0.82, 0.42], [0.6, 0.7], [0.34, 0.9], [0.1, 0.99], [0.01, 1]], P = (f, h, k) => { const a = k / K * TAU, c = Math.cos(a), s = Math.sin(a), e = 0.86; return [cx + Math.sign(s) * Math.abs(s) ** e * rx * f, mix(y0, y1, h), Math.sign(c) * Math.abs(c) ** e * rz * f]; };
  m.loft(R.map(([f, h]) => Array.from({ length: K }, (_, k) => P(f, h, k))), { ...T(0.8, { emis: 0.05 }), hatch: 'along', id: m.id() }); m.loft([[0.96, -0.16], [1.01, -0.14], [1, 0]].map(([f, h]) => Array.from({ length: K }, (_, k) => P(f, h, k))), { ...T(0.92, { emis: 0.14 }), id: m.id() }); m.loft([[0.02, 0.9], [0.6, 0.56], [0.96, -0.16]].map(([f, h]) => Array.from({ length: K }, (_, k) => P(f, h, k))), { ...T(0.12), id: m.id() });
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * K; m.tube([P(0.04, 0.8, a), P(0.6, 0.48, a), P(0.96, -0.2, a)], 0.32, 3, T(0.55, { id: m.id() })); }
}
// ── КУЗОВ ── лак; окна задвинуты, в них решётка ромбами; дверь сзади отошла
const lattice = (m, x0, x1, y0, y1, z, o, n = 4) => { const w = x1 - x0, h = y1 - y0, id = m.id(), bar = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l * 0.2, s = (b[1] - a[1]) / l * 0.2; m.quad([a[0] + s, a[1] - c, z], [b[0] + s, b[1] - c, z], [b[0] - s, b[1] + c, z], [a[0] - s, a[1] + c, z], { ...o, id }); }; const k = h / w; for (let i = -n; i <= n; i++) for (const s of [1, -1]) { const f = x => y0 + h / 2 + s * ((x - (x0 + x1) / 2) + i * w / n) * k * 1.0, L = [x0, x1].map(x => [x, f(x)]), clip = ([x, y], [X, Y]) => { const t = y < y0 ? (y0 - y) / (Y - y) : y > y1 ? (y1 - y) / (Y - y) : 0; return [x + (X - x) * t, y + (Y - y) * t]; }; if (Math.max(L[0][1], L[1][1]) <= y0 || Math.min(L[0][1], L[1][1]) >= y1) continue; bar(clip(L[0], L[1]), clip(L[1], L[0])); } };
export function buildCart(m, g) {
  const G = land(g), { BODY: [x0, x1, w, y0, y1], BOX: [b0, b1, by], WIN, SILL, WHEEL: [wx, wz, wr] } = AU, lac = T(0.45, { emis: 0.1 }), back = T(0.66, { emis: 0.1 }), edge = T(0.62, { emis: 0.05 }); m.push().rotY(AU.TURN);
  // рама, ось, дышло с ярмом на подпорке
  m.box(b0, y0 - 2.4, -w, x1 + 1, y0, w, T(0.3)); m.push().move(wx, wr, 0).rotX(Math.PI / 2); m.lathe([[1, -wz - 3], [1, wz + 3]], 8, { ...T(0.3), smooth: true, id: m.id() }); m.pop();
  m.tube(spline([[x1 - 4, y0 - 3.2, 0], [b0 + 4, y0 - 3.4, 0], [b0 - 8, y0 - 2, 0], [-46, 14.6, 0], [-58, 18.4, 0], [-63, 18.8, 0]], 3), 1.1, 7, { ...T(0.34), id: m.id(), cap: true }); m.tube([[-60, 20, -15], [-60.6, 20.9, -8], [-60, 20, 0], [-60.6, 20.9, 8], [-60, 20, 15]], 0.95, 6, { ...T(0.3), id: m.id(), cap: true }); for (const s of [-1, 1]) for (const d of [-3.4, 3.4]) m.tube(spline([[-60, 21.2, s * 8], [-60, 17, s * 8 + d], [-59.6, 11, s * 8 + d * 1.25]], 2), 0.55, 5, { ...T(0.5), id: m.id(), cap: true });
  for (const s of [-1, 1]) m.tube([[-57 + s * 3, G(-57, s * 5) - 1, s * 6], [-57.6, 19.4, -s * 1]], 0.7, 5, { ...T(0.5), id: m.id(), cap: true });
  // возница: борта и передок
  for (const s of [-1, 1]) m.box(b0, y0, s * w - 0.6, b1, by, s * w + 0.6, { ...lac, id: m.id() }); m.box(b0 - 0.6, y0, -w, b0 + 0.6, by + 1.5, w, { ...lac, id: m.id() }); m.tube([[b0, by + 3.4, -w], [b0, by + 3.4, w]], 0.55, 5, { ...edge, id: m.id(), cap: true }); for (const s of [-1, 1]) m.tube([[b0, by, s * w], [b0, by + 3.4, s * w]], 0.5, 4, { ...edge, id: m.id() });
  // стены: к дороге — с окном; к полю — глухая; перёд; зад — со щелью у двери
  const side = (s, hole) => { const z = s * w, q = (a, b, c, d, o) => m.quad(...(s > 0 ? [[a, c, z], [b, c, z], [b, d, z], [a, d, z]] : [[b, c, z], [a, c, z], [a, d, z], [b, d, z]]), o); const id = m.id(), o = { ...lac, id }; if (!hole) { q(x0, x1, y0, y1, o); return; } const [a, b, c, d] = hole; q(x0, a, y0, y1, o); q(b, x1, y0, y1, o); q(a, b, y0, c, o); q(a, b, d, y1, o); }; side(-1, WIN); side(1, null);
  // доски в рамах, по тёмному лаку — костью в одну линию: без них под навесом чернело, и с дороги повозка казалась пустой беседкой
  { const pane = (s, a, b, c, d) => { const z = s * (w + 0.04), e = 0.15, id = m.id(), q = (X0, X1, Y0, Y1) => m.quad(...(s > 0 ? [[X0, Y0, z], [X1, Y0, z], [X1, Y1, z], [X0, Y1, z]] : [[X1, Y0, z], [X0, Y0, z], [X0, Y1, z], [X1, Y1, z]]), { ...BONE, id }); q(a, b, c, c + e); q(a, b, d - e, d); q(a, a + e, c, d); q(b - e, b, c, d); }, lo = [y0 + 1.5, 18.2], hi = [20.4, y1 - 1.9]; for (const [a, b] of [[-1.1, 7], [8.2, x1 - 1.6]]) for (const r of [lo, hi]) pane(-1, a, b, ...r); pane(-1, WIN[0], WIN[1], lo[0], 17.4); for (const [a, b] of [[x0 + 1.5, -3], [-1.8, 7], [8.2, x1 - 1.6]]) for (const r of [lo, hi]) pane(1, a, b, ...r); }
  m.quad([x0, y0, w], [x0, y0, -w], [x0, y1, -w], [x0, y1, w].map(v => v), { ...lac, id: m.id() }); { const d = 9; m.quad([x1, y0, -d], [x1, y0, -w], [x1, y1, -w], [x1, y1, -d], { ...back, id: m.id() }); m.quad([x1, y0, w], [x1, y0, d], [x1, y1, d], [x1, y1, w], { ...back, id: m.id() }); m.quad([x1 - 0.5, y0, d], [x1 - 0.5, y0, -d], [x1 - 0.5, y1, -d], [x1 - 0.5, y1, d], { ...NIGHT, id: m.id() }); m.push().move(x1 + 0.3, 0, -d).rotY(AU.AJAR); m.box(-0.5, y0 + 0.4, 0, 0.5, y1 - 0.6, 2 * d - 0.5, { ...back, id: m.id() }); m.push().rotY(Math.PI / 2); lattice(m, -2 * d + 2, -2, y0 + 4, y1 - 3, 0.62, { ...NIGHT }, 5); m.pop(); m.pop(); }
  for (const x of [x0, x1]) for (const s of [-1, 1]) m.box(x - 0.8, y0, s * w - 0.8, x + 0.8, y1 + 1, s * w + 0.8, { ...edge, id: m.id() }); for (const s of [-1, 1]) m.box(x0, y1 - 0.9, s * w - 0.7, x1, y1 + 0.3, s * w + 0.7, { ...edge, id: m.id() });
  m.quad([x1, y1, w], [x0, y1, w], [x0, y1, -w], [x1, y1, -w], { ...NIGHT, id: m.id() });
  // окно: ночь, на ней задвинутая решётка; под ней — щель в палец и полка
  { const [a, b, c, d] = WIN, z = -w; m.quad([b, c, z + 0.6], [a, c, z + 0.6], [a, d, z + 0.6], [b, d, z + 0.6], { ...NIGHT, id: m.id() }); m.push().rotY(Math.PI); lattice(m, -b, -a, c + 1.5, d, w - 0.3, { ...BONE }, 4); m.pop(); for (const x of [a, b]) m.box(x - 0.5, c - 0.6, z - 0.9, x + 0.5, d + 0.6, z + 0.2, { ...edge, id: m.id() }); m.box(a - 0.5, c + 1.1, z - 0.9, b + 0.5, c + 1.9, z + 0.2, { ...edge, id: m.id() }); m.box(a - 0.5, d, z - 0.9, b + 0.5, d + 0.8, z + 0.2, { ...edge, id: m.id() }); m.box(a - 1.4, SILL, z - 5.2, b + 1.4, SILL + 0.9, z, { ...edge, id: m.id() }); for (const x of [a, b]) m.tube([[x, SILL, z - 4.6], [x, SILL - 4.4, z - 0.2]], 0.35, 4, { ...edge, id: m.id() }); }
  lampDish(m); for (const s of [-1, 1]) { m.push().move(wx, wr, s * wz); if (s < 0) m.rotY(Math.PI); wheel(m, wr, AU.SPOKES); m.pop(); }
  hood(m); m.pop(); return m;
}
// ── ДОКЛАДЫ ── дощечка о двух столбцах, вверху пусто — место под печать; печать — ком глины, на нём решётка в квадрате. Ноль — низ, лицом к −z. Слов нет: росчерки, по три-четыре на знак
const LH = 6.6, LW = 1.25, SEALAT = 5.5;
const made = new Map(), part = (k, f) => { let q = made.get(k); if (!q) { q = new Mesh(); f(q); made.set(k, q); } return q; };
function slipForm(m, v, near) {
  const t = 0.28, z = -t - 0.03; m.box(-LW, 0, -t, LW, LH, t, { ...T(0.86, { emis: 0.1 }), id: m.id() }); const ink = { ...NIGHT, id: m.id() }, bar = (x0, x1, y0, y1) => m.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], ink);
  for (const c of [0.58, -0.58]) { if (!near) { bar(c - 0.13, c + 0.13, 0.7 + 0.8 * roll(v, c > 0 ? 1 : 2), 4.3); continue; } const n = 5 + Math.floor(2 * roll(v, c > 0 ? 3 : 4)); for (let k = 0; k < n; k++) { const y = 4.3 - k * 0.62, r = i => roll(v * 31 + k * 7 + i, c > 0 ? 5 : 9), w = 0.24 + 0.1 * r(1); bar(c - w, c + w, y - 0.1, y - 0.03); if (r(2) < 0.75) bar(c - w * 0.8, c + w * 0.9, y - 0.32, y - 0.26); { const x = c + 0.3 * (r(3) - 0.5); bar(x - 0.035, x + 0.035, y - 0.48, y + 0.02); } if (r(4) < 0.5) { const s = r(5) < 0.5 ? 1 : -1; m.quad([c + s * 0.28, y - 0.5, z], [c + s * 0.2, y - 0.5, z], [c, y - 0.22, z], [c + s * 0.08, y - 0.2, z], ink); } } }
}
// v — какая; sealed — с печатью
export function slip(m, v, sealed = 0, near = true) { v = ((v % 9) + 9) % 9; m.stamp(part('доклад' + v + near, q => slipForm(q, v, near))); if (sealed) { m.push().move(0, SEALAT, -0.45).rotX(-Math.PI / 2); m.stamp(part('печать' + near, q => seal(q, 0.42, near ? 1 : 1.1))); m.pop(); } }
// печать лежит лицом вверх (+y): ком, на нём квадрат в четыре клетки — рамка всех печатей той канцелярии
export function seal(m, tone = 0.42, s = 1) { m.push().scale(s); m.lathe([[0.95, -0.28], [1.02, 0], [0.9, 0.3]], 9, { ...T(tone, { emis: 0.04 }), smooth: true, id: m.id(), cap: 'u' }); const id = m.id(), o = { ...NIGHT, id }; m.quad([-0.62, 0.34, 0.62], [0.62, 0.34, 0.62], [0.62, 0.34, -0.62], [-0.62, 0.34, -0.62], o); for (const x of [-0.53, 0.05]) for (const z of [-0.53, 0.05]) m.quad([x, 0.38, z + 0.48], [x + 0.48, 0.38, z + 0.48], [x + 0.48, 0.38, z], [x, 0.38, z], { ...BONE, id: o.id }); m.pop(); }
export const DESK = { Z: -18.4, Y: 15.2, YAW: -0.42, LEAN: -0.12 };
export function buildDesk(m, g, o = {}) {
  const G = land(g), [x0, dx, n] = AU.ROW, { Z: z, Y: y } = DESK; m.push().rotY(AU.TURN); const x1 = x0 - dx * n; for (const s of [-1, 1]) m.box(x1 - 8.4, y - 0.5, z + s * 1.5 - 0.4, x0 + 1.8, y + 0.7, z + s * 1.5 + 0.4, { ...T(0.5), id: m.id() }); m.box(x1 - 8.4, y - 1, z - 1.9, x0 + 1.8, y - 0.5, z + 1.9, { ...T(0.34), id: m.id() }); for (const x of [x0 - 1, (x0 + x1) / 2, x1 - 5]) for (const s of [-1, 1]) m.tube([[x, y - 1, z + s * 1.5], [x, G(x, z + s * 3) - 0.6, z + s * 3]], 0.45, 4, { ...T(0.4), id: m.id() });
  if (!o.live) for (let i = 0; i < n; i++) { m.push().move(x0 - dx * i, y - 0.4, z).rotY(DESK.YAW).rotX(DESK.LEAN); slip(m, i); m.pop(); }
  // хвост очереди: ещё не вставшие лежат стопкой на конце лавки
  for (let i = 0; i < 7; i++) { m.push().move(x1 - 5.4 + 0.5 * (roll(i, 37) - 0.5), y + 0.9 + i * 0.58, z + 3.3).rotY(0.12 * (roll(i, 39) - 0.5)).rotX(-Math.PI / 2); slip(m, i + 100, 0, false); m.pop(); } m.pop(); return m;
}
// плошка на полке: государь работает и ночью
export const LAMP = [-1.9, AU.SILL + 0.9, -AU.BODY[2] - 3.4];
const lampDish = m => { m.push().move(...LAMP).lathe([[0.9, 0], [0.5, 0.4], [0.32, 1.3], [0.45, 1.9], [1.15, 2.4], [1.1, 2.7]], 10, { ...T(0.4), smooth: true, id: m.id() }).pop(); };
// ── РЫБА ── солёная, вяленая: висит за хвосты на жерди и лежит навалом. Плоская, боком к дороге
const FISH = [[0, 0.02], [0.07, 0.075], [0.2, 0.13], [0.4, 0.148], [0.6, 0.11], [0.78, 0.055], [0.87, 0.04]];
function fish(m, l, s, far = false) {
  const id = m.id(), th = 0.05 * l, o = far ? T(0.34 + 0.16 * roll(s, 3), { id, emis: 0.02 }) : T(0.72 + 0.24 * roll(s, 3), { id, emis: 0.12 }), dark = { ...NIGHT, id: m.id() }; for (const q of [-1, 1]) for (let j = 0; j + 1 < FISH.length; j++) { const [u, h] = FISH[j], [U, H] = FISH[j + 1], w = q * th * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08)), W = q * th * Math.sin(Math.PI * Math.min(1, U * 1.1 + 0.08)); m.quad([0, h * l, u * l], [w, 0, u * l], [W, 0, U * l], [0, H * l, U * l], o); m.quad([w, 0, u * l], [0, -h * l, u * l], [0, -H * l, U * l], [W, 0, U * l], { ...o, tone: o.tone * 0.9 }); }
  for (const q of [-1, 1]) m.poly([[0, 0, 0.84 * l], [0, q * 0.19 * l, 1.08 * l], [0, q * 0.06 * l, 0.98 * l], [0, 0, 0.95 * l]], o); m.tri([0, 0.16 * l, 0.28 * l], [0, 0.27 * l, 0.44 * l], [0, 0.135 * l, 0.6 * l], o);
  for (const q of [-1, 1]) { m.push().move(q * 0.034 * l, 0.03 * l, 0.1 * l).rotY(q * 1.35); m.poly(Array.from({ length: 6 }, (_, k) => [Math.cos(k / 6 * TAU) * 0.026 * l, Math.sin(k / 6 * TAU) * 0.026 * l, 0.02 * l]), dark); m.pop(); if (!far) { const a = (h, u) => [q * (th * 0.72 * Math.cos(h * 3.2) + 0.05), h * l, u * l]; for (let k = 0; k < 4; k++) { const h0 = -0.1 + k * 0.05, h1 = h0 + 0.05, c = h => 0.215 + 0.035 * Math.cos(h * 14); m.quad(a(h0, c(h0)), a(h1, c(h1)), a(h1, c(h1) + 0.018), a(h0, c(h0) + 0.018), dark); } } }
}
export const DRAY = { AT: [58, -9], TURN: 0.16, TOP: 11, RAIL: 30 };
export function buildFish(m, g) {
  const G = land(g), [dx, dz] = DRAY.AT; m.push().rotY(AU.TURN).move(dx, G(dx, dz), dz).rotY(DRAY.TURN); for (const s of [-1, 1]) { m.push().move(0, 8, s * 9.2); if (s < 0) m.rotY(Math.PI); wheel(m, 8, 12, { rim: T(0.3), spoke: T(0.36), hub: 1.5 }); m.pop(); m.tube([[14, 9, s * 6.5], [-14, 9, s * 6.5], [-30, 1, s * 4.4]], 0.65, 5, { ...T(0.5), id: m.id(), cap: true }); } for (let i = 0; i < 6; i++) { const x = mix(-12, 12, i / 5); m.box(x - 1.9, 9.4, -7.4, x + 1.9, 10.4, 7.4, { ...T(0.4 + 0.2 * roll(i, 5)), id: m.id() }); }
  // козлы и жердь: связка висит хвостами вверх
  for (const s of [-1, 1]) { for (const q of [-1, 1]) m.tube([[s * 13, 9, q * 6], [s * 12.4, DRAY.RAIL + 1.2, -q * 0.8]], 0.5, 5, { ...T(0.5), id: m.id(), cap: true }); } m.tube([[-15, DRAY.RAIL, 0], [15, DRAY.RAIL, 0]], 0.5, 5, { ...T(0.66), id: m.id(), cap: true });
  for (let i = 0; i < 5; i++) { const x = mix(-10.6, 10.6, i / 4) + 0.6 * (roll(i, 27) - 0.5), l = 10.2 + 1.8 * roll(i, 21), y = DRAY.RAIL - 1.2 - 1.2 * roll(i, 23); m.tube([[x, DRAY.RAIL + 0.6, 0], [x + 0.2, y + 0.6, 0]], 0.14, 3, { ...BONE, id: m.id() }); m.push().move(x + 0.2, y - 0.9 * l, 0).rotY(Math.PI / 2 + 0.34 * (roll(i, 25) - 0.5)).rotX(-Math.PI / 2); fish(m, l, i); m.pop(); }
  let n = 20; for (let L = 0; L < 3; L++) { const c = [5, 4, 2][L]; for (let i = 0; i < c; i++, n++) { const x = mix(-8 + L * 2.4, 8 - L * 2.4, c > 1 ? i / (c - 1) : 0.5) + roll(n, 7) - 0.5, y = DRAY.TOP + 0.4 + L * 1.9, back = (i + L) % 2 ? 1 : -1; m.push().move(x - back * 6, y, -3.4 + L * 1.2 + 2 * roll(n, 9)).rotY(back * (Math.PI / 2) + 0.3 * (roll(n, 11) - 0.5)).rotZ(0.5 * (roll(n, 15) - 0.5)); fish(m, 11 + 2 * roll(n, 17), n, true); m.pop(); } } m.pop(); return m;
}
// ── ПРИЁМ ── дощечка съезжает к щели, изнутри её берут; тихо; удар печати; отдают — и она падает в корзину, к принятым. Идёт сам, как и при нём шёл; подал ты — возьмут и у тебя
export const ACT = { SLIDE: 0.7, TAKE: 0.95, STAMP: 1.75, BACK: 2.5, TIP: 3.05, LAND: 3.45, END: 4, EVERY: [9, 8], ASK: 3 };
export const courtNew = () => ({ n: 0, tau: null, wait: 5, ask: 0, mine: false });
// dt — шаг; asked — нажали сейчас. Отдаёт, что случилось: take, stamp, back, land
export function courtStep(K, dt, asked = false) {
  const ev = []; if (asked) K.ask = Math.min(ACT.ASK, K.ask + 1); if (K.tau === null) { K.wait -= dt; if (K.ask > 0 || K.wait <= 0) { K.mine = K.ask > 0; if (K.mine) K.ask--; K.tau = 0; } return ev; }
  const was = K.tau; K.tau += dt; for (const [at, e] of [[ACT.TAKE, 'take'], [ACT.STAMP, 'stamp'], [ACT.BACK, 'back'], [ACT.LAND, 'land']]) if (was < at && K.tau >= at) ev.push(e); if (K.tau >= ACT.END) { K.tau = null; K.n++; K.wait = ACT.EVERY[0] + ACT.EVERY[1] * roll(K.n, 31); } return ev;
}
// где дощечка на пути: q — секунд с начала; отдаёт [x, y, z, поворот, наклон] низа
export function pathOf(q) {
  const [x0] = AU.ROW, z0 = -AU.BODY[2], X = -6.6, top = AU.SILL + 1.15, A = [x0, DESK.Y - 0.4, DESK.Z, DESK.YAW, DESK.LEAN], B = [X, top, z0 - 6.9, 0, Math.PI / 2], L = (P, Q, k) => P.map((v, i) => mix(v, Q[i], k));
  if (q < ACT.SLIDE) { const k = smooth(q / ACT.SLIDE), P = L(A, B, k); P[1] += 2.6 * Math.sin(Math.PI * k); return P; } if (q < ACT.TAKE) return L(B, [X, top, z0 + 0.9, 0, Math.PI / 2], ((q - ACT.SLIDE) / (ACT.TAKE - ACT.SLIDE)) ** 2); if (q < ACT.BACK - 0.35) return null;
  if (q < ACT.BACK) return L([X, top, z0 + 0.9, 0, Math.PI / 2], [X, top, z0 - 6.2, 0, Math.PI / 2], smooth((q - ACT.BACK + 0.35) / 0.35)); const E = [X, top - 0.3, z0 - 8.8, 0, 1.05]; if (q < ACT.TIP) return L([X, top, z0 - 6.2, 0, Math.PI / 2], E, smooth((q - ACT.BACK) / (ACT.TIP - ACT.BACK)) ** 2);
  const k = cl((q - ACT.TIP) / (ACT.LAND - ACT.TIP)); return [mix(X, AU.DROP[0], k), mix(E[1], PILE.LOW, k * k), mix(E[2], AU.DROP[1] - 0.6, k), 0.2 * k, mix(E[4], 0.16, smooth(k * 1.3))];
}
// принятые: корзина на земле, в ней стоймя дощечки, печатями вверх
export const PILE = { LOW: 2.4, N: 12 }; const stand = (m, i, r, y) => { const a = i * 2.39996; return m.push().move(AU.DROP[0] + Math.sin(a) * r, y + PILE.LOW - 0.5 * roll(i, 41), AU.DROP[1] + Math.cos(a) * r * 0.8).rotY(0.9 * (roll(i, 45) - 0.5)).rotX(0.2 * (roll(i, 47) - 0.5) - 0.06 * Math.cos(a) * r).rotZ(-0.07 * Math.sin(a) * r); };
export function buildPile(m, g) {
  const G = land(g), [x, z] = AU.DROP, y = G(x, z); m.push().rotY(AU.TURN); m.push().move(x, y, z).scale(1.15, 1, 0.95); m.lathe([[3.4, 0], [4, 1.6], [4.3, 4], [4.4, 4.8]], 16, { ...T(0.5), smooth: true, id: m.id() }); m.lathe([[4.4, 4.5], [4.8, 4.9], [4.4, 5.3]], 16, { ...T(0.74), smooth: true, id: m.id() }); m.lathe([[4.1, 4.5], [3.9, 2.4], [0, 2.3]], 16, { ...T(0.1), smooth: true, id: m.id() }); m.pop();
  for (let i = 0; i < PILE.N; i++) { stand(m, i + 3, 1.6 + 1.9 * roll(i, 43), y); slip(m, i, 1, false); m.pop(); } m.pop(); return m;
}
const KEY = 'ardet3d_audience'; let mine = null; export const signed = () => { if (mine === null) { mine = 0; try { mine = cl(Math.floor(+localStorage.getItem(KEY)) || 0, 0, 40); } catch (e) { /* не помнится */ } } return mine; }; const note = () => { mine = Math.min(40, signed() + 1); try { localStorage.setItem(KEY, String(mine)); } catch (e) { /* не помнится */ } };
export const SND = { take: [0.3, b => b.hiss(1, 500, 2600, 0.24, 0, 0.7, 1.2, 40).hit(0.5, [[520, 0.6, 0.012], [1180, 0.5, 0.008]], 0.9, 0.2)], stamp: [0.4, b => b.hit(1, [[86, 1, 0.05], [172, 0.8, 0.035], [330, 0.5, 0.02], [610, 0.3, 0.01]], 7).hiss(0.25, 120, 900, 0.1, 0.01)], back: [0.3, b => b.hiss(1, 600, 3000, 0.22, 0, 0.3, 1.5, 46)], land: [0.25, b => b.hit(1, [[640, 0.8, 0.02], [1130, 0.7, 0.014], [1870, 0.5, 0.009]], 0.7).hit(0.6, [[590, 0.7, 0.016], [1240, 0.6, 0.011]], 0.7, 0.09)], tick: [0.06, b => b.hit(1, [[900, 0.8, 0.008], [1650, 0.6, 0.005]], 0.6)], fly: [1.9, b => b.rub(1, [[420, 0.5, 0.004], [880, 1, 0.003], [1900, 0.6, 0.0016]], u => 186 + 26 * Math.sin(u * 7) + 14 * Math.sin(u * 19), 1.85, 0, u => Math.sin(Math.PI * u) ** 0.8 * (0.6 + 0.4 * Math.sin(u * 23)), 0)] };
const say = (E, key, x, z, o) => sound(E, 'приём: ' + key, SND[key], ...out(x, z), o);
export function liveCourt(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper || E.seam ? 0 : cl(t - mem.t, 0, 0.1), K = mem.K ||= courtNew(), age = E.deed ?? Infinity, asked = age < 0.6 && age < (mem.age ?? Infinity) - 1e-4, [x0, dx, n] = AU.ROW, [ex, ez] = into(E.x, E.z), D = Math.hypot(ex + 10, ez + 16); mem.t = t; mem.age = age;
  for (const e of courtStep(K, dt, asked)) { if (e === 'land' && K.mine) note(); if (D < 260) say(E, e, -6.6, e === 'stamp' ? 0 : -16, { lv: { take: 0.045, stamp: 0.13, back: 0.035, land: 0.06 }[e], R: e === 'stamp' ? 240 : 170, rate: 0.95 + 0.1 * roll(K.n, 33) }); if (e === 'take' && D < 120) for (let i = 1; i < n; i++) say(E, 'tick', x0 - dx * i, DESK.Z, { lv: 0.012, R: 120, at: 0.1 + 0.085 * i, rate: 0.9 + 0.2 * roll(i, K.n) }); }
  if (D > 900) return; m.push().rotY(AU.TURN); const q = K.tau, near = D < 95;
  if (E.sky && (E.sky.night || E.sky.moon > 0.5)) { const f = 1 + (E.calm ? 0.04 : 0.12) * Math.sin(tk * 0.23) * Math.sin(tk * 0.11); m.push().move(LAMP[0], LAMP[1] + 2.5, LAMP[2]).lathe([[0.12, 0], [0.42, 0.55], [0.3, 1.3 * f], [0, 2.2 * f]], 6, { smooth: true, tone: 1, code: C.CANDLE, emis: 2, id: 250 }).pop(); }
  // ряд: ушёл первый — подвигаются по одному, последним выходит новый из корзины
  for (let i = q === null ? 0 : 1; i <= (q === null ? n - 1 : n); i++) { const u = q === null ? 0 : smooth((q - ACT.TAKE - 0.1 - 0.085 * i) / (i === n ? 0.5 : 0.26)); if (i === n) { const up = [x0 - dx * n - 5.4, DESK.Y + 5, DESK.Z + 3.3]; m.push().move(mix(up[0], x0 - dx * (n - 1), u), mix(up[1], DESK.Y - 0.4, u) + 1.6 * Math.sin(Math.PI * u), mix(up[2], DESK.Z, u)).rotY(DESK.YAW * u).rotX(mix(-Math.PI / 2, DESK.LEAN, u)); } else m.push().move(x0 - dx * (i - u), DESK.Y - 0.4 + 0.5 * Math.sin(Math.PI * u), DESK.Z).rotY(DESK.YAW).rotX(DESK.LEAN); slip(m, K.n + i, 0, near); m.pop(); }
  if (q !== null) { const P = pathOf(q); if (P) { m.push().move(P[0], P[1], P[2]).rotY(P[3]).rotX(P[4]); slip(m, K.n, q > ACT.STAMP ? 1 : 0, near); m.pop(); } }
  // в середине корзины — последние принятые: новая встала, прежнюю потеснила
  const y = land(g)(...AU.DROP), push = q === null ? 0 : smooth((q - ACT.LAND + 0.12) / 0.2); for (let i = 1; i <= 3; i++) { const k = K.n - i; if (k < 0) break; const r = (i - 1 + push) * 0.8; stand(m, k * 3, r, y); m.move(0, 0.4, 0); slip(m, k, 1, near); m.pop(); } m.pop();
}
// ── МУХИ ── над рыбой, над навесом — и у щели, где рыбы нет. Ночью сидят, в дождь их нет
const SWARM = [...Array.from({ length: 9 }, (_, i) => [58, 21, -9, 13, 7, 9, i]), ...Array.from({ length: 6 }, (_, i) => [-4, 44, 0, 20, 4, 14, i + 20]), ...Array.from({ length: 7 }, (_, i) => [23, 24, 9, 6, 6, 6, i + 40])];
export const flyAt = ([cx, cy, cz, rx, ry, rz, s], t) => { const w = 0.9 + 0.7 * roll(s, 51), a = t * w + roll(s, 53) * TAU, b = t * w * 1.37 + roll(s, 55) * TAU, c = t * w * 0.83 + roll(s, 57) * TAU; return [cx + rx * (0.7 * Math.sin(a) + 0.3 * Math.sin(3.1 * b)), cy + ry * (0.6 * Math.sin(b) + 0.4 * Math.sin(2.3 * c + a)), cz + rz * (0.7 * Math.cos(c) + 0.3 * Math.cos(2.7 * a))]; };
export function liveFlies(m, tk, E, g, mem) {
  const t = tk / 60 * (E.calm ? 0.45 : 1), night = !!(E.sky && E.sky.night), [ex, ez] = into(E.x, E.z), d = Math.hypot(ex - 30, ez), few = night ? 5 : SWARM.length; if (d > 260 || AIR.rain > 0.3 || E.due < 140) return; m.push().rotY(AU.TURN); for (let i = 0; i < few; i++) { const q = SWARM[night ? i * 4 : i], [x, y, z] = flyAt(q, t), [X, Y, Z] = flyAt(q, t + 0.05), yaw = Math.atan2(X - x, Z - z), hi = y > 32, o = hi ? { ...BONE, id: 249 } : { ...NIGHT, id: 249 }, s = Math.max(0.34, Math.hypot(x - ex, y - 21, z - ez) * 0.0052); m.push().move(x, y, z).rotY(yaw).scale(s); m.tri([0, 0.35, -0.9], [0.45, 0, 0.7], [-0.45, 0, 0.7], o); m.tri([0, 0.3, 0.2], [1.1, 0.75 * Math.sin(tk * 2.1 + i), -0.5], [0.3, 0.3, -0.6], o); m.tri([0, 0.3, 0.2], [-0.3, 0.3, -0.6], [-1.1, 0.75 * Math.sin(tk * 2.1 + i), -0.5], o); m.pop(); } m.pop();
  if (!night && !E.paper && !E.seam && !(tk / 60 < mem.b && tk / 60 > mem.b - 9)) { const k = mem.n = (mem.n || 0) + 1; mem.b = tk / 60 + 1.1 + 1.6 * roll(k, 61); const [x, , z] = k % 3 ? [58, 0, -9] : [22, 0, 8]; say(E, 'fly', x + 8 * (roll(k, 63) - 0.5), z, { lv: k % 3 ? 0.03 : 0.022, R: 85, rate: 0.85 + 0.35 * roll(k, 65) }); }
}

// ── СТОЛИК ── подали, остыло, не тронуто; палочки стоят в каше
export const MEAL = { AT: [29, -22.5], Y: 7 };
export function buildMeal(m, g) {
  const G = land(g), [x, z] = MEAL.AT, y = G(x, z), Y = MEAL.Y, lac = T(0.18, { emis: 0.05 }); m.push().rotY(AU.TURN).move(x, y, z); m.box(-8.4, Y - 1, -4.8, 8.4, Y, 4.8, { ...lac, id: m.id() }); for (const s of [-1, 1]) { m.box(-8.4, Y, s * 4.8 - 0.35, 8.4, Y + 0.7, s * 4.8 + 0.35, { ...T(0.6), id: m.id() }); m.box(s * 8.4 - 0.35, Y, -4.8, s * 8.4 + 0.35, Y + 0.7, 4.8, { ...T(0.6), id: m.id() }); for (const q of [-1, 1]) m.tube([[s * 7, Y - 1, q * 3.6], [s * 7.8, 0, q * 4.2]], 0.5, 4, { ...lac, id: m.id() }); }
  const bowl = (bx, bz, r, h, o) => m.push().move(bx, Y, bz).lathe([[r * 0.5, 0], [r * 0.6, 0.3], [r * 0.95, h * 0.7], [r, h]], 12, { ...o, smooth: true, id: m.id() }).pop(); bowl(-3.2, -0.6, 2.5, 2.6, T(0.3)); m.push().move(-3.2, Y + 2.3, -0.6).lathe([[2.4, 0], [1.9, 0.9], [1, 1.5], [0, 1.7]], 12, { ...T(0.95, { emis: 0.1 }), smooth: true, id: m.id() }).pop(); for (const s of [-1, 1]) m.tube([[-3.2 + s * 0.35, Y + 2.6, -0.5], [-3.2 + s * 0.55, Y + 8.6, -0.3]], 0.17, 4, { ...BONE, id: m.id(), cap: true });
  bowl(2.4, 1.2, 1.7, 1.5, T(0.34)); bowl(5.9, -1.6, 1.5, 1.2, T(0.34)); bowl(2, -2.8, 1.3, 1.1, T(0.34)); for (const [bx, bz] of [[2.4, 1.2], [5.9, -1.6], [2, -2.8]]) m.push().move(bx, Y + 0.95, bz).poly(Array.from({ length: 10 }, (_, k) => [Math.sin(k / 10 * TAU) * 1.15, 0, Math.cos(k / 10 * TAU) * 1.15]), T(0.7, { id: m.id() })).pop(); m.pop(); return m;
}
// ── ОГОНЬ ── дощечки и корзины сгорят; печати упадут на землю и обожгутся: глина от огня твердеет. Их столько, сколько принято, — и твои среди них
const FLOW = 46; let b0 = null; const passed = () => { const F = burnNow(); return burnsAt(F) ? F - (b0 ??= burnAt(...AU.AT)) : -1e9; };
export function buildStones(m, g) { const G = land(g); m.push().rotY(AU.TURN); let n = 0; for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = AU.WHEEL[0] + q * 6.6, z = s * AU.WHEEL[1]; m.push().move(x, G(x, z) - 0.5, z).rotY(0.3 * (roll(n, 71) - 0.5)); m.taper(-1.7, -2.3, 1.7, 2.3, 0, -1.1, -1.9, 1.1, 1.9, 3 + roll(n, 73), { ...T(0.5 + 0.2 * roll(n, 75)), id: m.id(), skip: 'd' }); m.pop(); n++; }
  // колея: приехали с востока, домой; дальше пока не едут
  { const id = m.id(); for (const s of [-1, 1]) for (let k = 0; k < 15; k++) { const p = (x, d) => { const z = s * AU.WHEEL[1] + d + 1.6 * Math.sin(x * 0.02) * smooth((x - 30) / 60); return [x, G(x, z) + 0.14, z]; }, a = 22 + k * 6.4, b = a + 6.5; m.quad(p(a, 0.75), p(b, 0.75), p(b, -0.75), p(a, -0.75), { tone: mix(0.2, 0.66, k / 15), code: C.GROUND, emis: 0, id }); } }
  // бронза на осях: наконечники ступиц и чеки
  for (const s of [-1, 1]) { m.push().move(AU.WHEEL[0], AU.WHEEL[2], s * (AU.WHEEL[1] + 3.2)).rotX(s * Math.PI / 2); m.lathe([[1.5, 0], [1.6, 1.2], [1.2, 1.7], [1.25, 2.6], [0, 2.8]], 12, { ...T(0.66), smooth: true, id: m.id() }); m.box(-0.3, 1.9, -1.9, 0.3, 2.5, 1.9, { ...T(0.8), id: m.id() }); m.pop(); } m.pop(); return m; }
export function flowSeals(m, g, u = passed(), count = PILE.N + signed()) {
  if (u < FLOW) return m; const G = land(g), s = Math.max(0, timeOf(burnNow()) - timeOf((b0 ?? 0) + FLOW)), k = cl(s / 0.5); m.push().rotY(AU.TURN); for (let i = 0; i < count; i++) { const r = 1.1 + 1.55 * Math.sqrt(i), a = i * 2.39996, x = AU.DROP[0] + Math.sin(a) * r, z = AU.DROP[1] + Math.cos(a) * r * 0.85, y1 = G(x, z) + 0.35; m.push().move(mix(AU.DROP[0], x, k), mix(y1 + 4, y1, k * k), mix(AU.DROP[1], z, k)).rotY(roll(i, 81) * TAU).rotX(0.5 * (roll(i, 83) - 0.5)).rotZ(0.5 * (roll(i, 85) - 0.5)); seal(m, 0.5 + 0.2 * roll(i, 87), 1.25); m.pop(); } m.pop(); return m;
}

// ── УПОРЫ ── кузов, колёса, дышло с ярмом, лавка с докладами, корзина принятых, столик, воз. Дело F — у полки под окном
const FEET = (() => { const L = [], put = (x, z, r) => L.push([...out(x, z).map(v => +v.toFixed(1)), r]); for (const x of [-20, -8, 4, 11]) put(x, 0, 15.5); for (const s of [-1, 1]) for (const x of [0.5, 8, 15.5]) put(x, s * 19.6, 5.4); for (const x of [-34, -40, -46, -52]) put(x, 0, 3.2); for (const z of [-14, -8, 0, 8, 14]) put(-60, z, 4); for (const k of [0.25, 0.6, 0.95]) put(AU.BODY[1] + 0.3 + Math.sin(AU.AJAR) * 17.5 * k, -9 + Math.cos(AU.AJAR) * 17.5 * k, 4.4); return L; })();                                  // последние — по отошедшей двери
const DESKFEET = (() => { const L = [], [x0, dx, n] = AU.ROW; for (let x = x0 + 1; x > x0 - dx * n - 9; x -= 4.6) L.push([...out(x, DESK.Z).map(v => +v.toFixed(1)), 4.2]); L.push([...out(...AU.DROP).map(v => +v.toFixed(1)), 7.2]); return L; })();
const spot = (x, z) => out(x, z).map(v => +v.toFixed(2)), ASK = [[-6.6, -16], [-9, -19.5], [-3.4, -19.5]].map(([x, z]) => { const [X, Z] = spot(x, z); return { x: X, z: Z, y: 21, r: 9, size: 7, reach: 40 }; });
export const ROWS = [
  ['path_audience', AU.AT, {}, buildCart, 1, [0, 0], FEET, [-76, 76, -56, 46], { view: [-100, 4], clears: [[68, 120, -6, 24]] /* две купы бамбука: стояли на самой колее, по которой она приехала, и закрывали её от идущего домой */, live: liveCourt, lives: [], own: d => (d < 260 ? 0 : 12), press: ASK, lamps: [{ x: out(...[LAMP[0], LAMP[2] - 2])[0], y: LAMP[1] + 3.6, z: out(...[LAMP[0], LAMP[2] - 2])[1], r: 74, k: 0.75, breath: 0.06, flicker: 0.1, ph: 0.3, dot: false }] }],
  ['path_audience_desk', AU.AT, { of: 'path_audience' }, buildDesk, 1, [0, 0], DESKFEET, null, { live: () => {}, lives: [], own: () => 1e9 }],
  ['path_audience_pile', AU.AT, { of: 'path_audience' }, buildPile, 1, [0, 0], [], null, {}],
  ['path_audience_fish', AU.AT, { of: 'path_audience' }, buildFish, 1, [0, 0], [[-9, 0], [0, 0], [9, 0]].map(([x]) => [...spot(DRAY.AT[0] + x, DRAY.AT[1] - x * 0.16), 11]), null, { live: liveFlies, lives: [] }],
  ['path_audience_meal', AU.AT, { of: 'path_audience' }, buildMeal, 1, [0, 0], [-4.5, 4.5].map(x => [...spot(MEAL.AT[0] + x, MEAL.AT[1]), 6.4]), null, {}],
  ['path_audience_stones', AU.AT, { stone: true, of: 'path_audience' }, buildStones, 1, [0, 0], [], null, { flow: flowSeals, own: () => 20 }],
];
export const KEYS = [KEY];
