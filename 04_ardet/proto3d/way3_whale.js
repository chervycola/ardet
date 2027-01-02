// ═══════════════════════════════════════
// ПЯТЬДЕСЯТ ДВА ГЕРЦА — кольцо 8, запад, 1989. Слово автора 01.01.2027: «я думаю, безысходность и одиночество - тренд сезона». Ответ на него один: музыка.
//   Как было: в 1989 году гидрофоны в северной части Тихого океана записали кита, который поёт на 50–52 герцах; его родня — синие киты и финвалы — поёт на 15–25. Флот слушал океан ради подводных лодок, китов отдал учёным, когда
//   холодная война кончилась; с 1992 года его вели двенадцать лет. «No other calls with similar characteristics have been identified in the acoustic data from any hydrophone system in the North Pacific basin»; зовы шли по одному и
//   никогда не накладывались (Watkins, Daher, George, Rodriguez, Twelve years of tracking 52-Hz whale calls…, Deep-Sea Research I 51, 2004, 1889–1901). Зов — пять-семь секунд, по нескольку подряд, с августа по февраль.
//   Чего не знаем: слышат ли его свои (поёт он на их языке, только выше) и один ли он: в 2010 году датчик у Калифорнии записал похожее. С годами голос стал чуть ниже, к 2004 году — около пятидесяти: вырос (en.wikipedia.org, 52-hertz whale; по выдаче поиска —
//   New York Times, 2004, со слов соавтора Дахер).
//   Что видно: в пустом поле у дороги фанерная будка, открытая спереди. Из земли выходит толстый кабель, идёт под стол. На столе самописец и один динамик, на полу у порога стакан воды. Перо чертит всё ту же строку: волосок, и на нём полоса там, где был зов.
//   Зов почти не слышен: 52 герца — это уже не звук, а дрожь; зато видно, как ходит конус (по светлым кольцам на чёрной бумаге) и как по воде в стакане стоят круги. Бумага сходит с барабана, складывается в кучу, сползает с порога и тянется полем до самой дороги:
//   кто идёт мимо, сперва находит под ногами край ленты. Строка на ней одна, а места — на две. Второе перо есть, и оно поднято.
//   Что случается: в треке или на живом входе держится соль-диез контроктавы, 51,9 герца, — второе перо опускается и ведёт рядом вторую строку. Нота смолкла — он зовёт снова, сразу, не дожидаясь своего часа.
//   Поднимать перо некому: вторая строка остаётся насовсем и с каждым ответом видна на ленте в поле дальше от будки.
//   Красная черта: заглавная тема игры (assets/music/title.mp3) — по спектру соль-диез минор, бас ходит ре-диез — соль-диез, и та самая нота в нём есть: около пятой части времени, кусками до четырёх секунд. Кит поёт тонику темы,
//   написанной не о нём; никто этого не подстраивал.
//   Огонь: сгорают будка и вся бумага, и первая строка, и вторая. Стоят железный стол и пустой барабан, динамик нем. А кабель выходит из земли, где выходил, и на каждый зов по пеплу вокруг него расходятся круги: записывать некому, он поёт.
// Наше: будка, лента через поле, второе перо, круги по пеплу. Чего мир не говорит: кого здесь слушали на самом деле и был ли ответ ответом.
// Слух мира — heard.js, HEAR.deep (0…1, доля этой ноты); поля нет — кит поёт один. Свои оси: +z — открытая сторона и дорога. Чистый модуль (test/way3_whale.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, hear, sound } from './roadkit.js';
import { mould } from './postsound.js';
import { play } from './oversound.js';
import { ctx, ready } from './undersound.js';
import { HEAR } from './heard.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// будка W × D, открыта вперёд (+z); DESK — верх стола; DRUM — середина барабана и радиус; ROW — где на ленте первая строка, а где — место для второй; CABLE — откуда выходит кабель
export const POST = { AT: [2150, 12046], TURN: Math.PI, W: 15, D: 9, H: 35, DESK: 13.4, DRUM: [-3.4, 17.3, 0.4, 3.1], WIDE: 7.4, ROW: [-1.75, 1.75], CABLE: [-27, 11] };
const { W, D: DD, H, DESK, DRUM, WIDE, ROW } = POST, CA = Math.cos(POST.TURN), SA = Math.sin(POST.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const SEEN = new WeakMap(), level = g => { let y = SEEN.get(g); if (y === undefined) { y = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) y = Math.max(y, g(...out(i / 2 * W, j / 2 * (DD + 2)))); SEEN.set(g, y += 0.5); } return y; };
const at = (m, g, f) => { m.push().move(0, level(g), 0).rotY(POST.TURN); f(m, (x, z) => g(...out(x, z)) - level(g)); m.pop(); return m; };

// ══ КРИК ══ одинаковый. SEC — сколько длится, PER — круг, ON — когда в нём звучит: четыре раза и молчание
export const CALL = { HZ: 51.75, SEC: 6, ON: [0, 16.5, 33, 49.5], PER: 78, FEED: 0.9 };
export const bandAt = t => { const u = ((t % CALL.PER) + CALL.PER) % CALL.PER; for (const a of CALL.ON) if (u >= a && u < a + CALL.SEC) { const k = (u - a) / CALL.SEC; return Math.min(1, k / 0.1, (1 - k) / 0.16) * (0.86 + 0.14 * Math.sin(u * 1.7)); } return 0; };

// ── БУДКА ── фанера на рейках, крыша из волнистого железа
function booth(m, G) {
  const wall = T(0.44), t = 0.6, y0 = -3; for (const s of [-1, 1]) m.box(s * W - (s > 0 ? t : 0), y0, -DD, s * W + (s > 0 ? 0 : t), H - 1 - 2.2, DD - 1.5, { ...wall, id: m.id() }); m.box(-W, y0, -DD - t, W, H - 4.6, -DD, { ...wall, id: m.id() }); m.box(-W, -3, -DD, W, 0, DD, { ...T(0.5), id: m.id() });
  for (const s of [-1, 1]) for (const z of [-DD + 0.4, DD - 1]) m.box(s * (W - 0.6) - 0.6, y0, z - 0.6, s * (W - 0.6) + 0.6, H - 1.6, z + 0.6, { ...T(0.3), id: m.id() }); for (const y of [9, 20]) for (const s of [-1, 1]) m.box(s * W + (s > 0 ? 0 : -0.35), y, -DD, s * W + (s > 0 ? 0.35 : 0), y + 1.1, DD - 1.5, { ...T(0.3), id: m.id() });
  const n = 22, P = (i, z, e) => { const x = mix(-W - 2.4, W + 2.4, i / n); return [x, mix(H - 3.4, H + 1.4, (z + DD + 2) / (2 * DD + 7)) + 0.34 * (i % 2) + e, z]; }, z0 = -DD - 2, z1 = DD + 5, id = m.id(), id2 = m.id(); for (let i = 0; i < n; i++) { m.quad(P(i, z1, 0), P(i + 1, z1, 0), P(i + 1, z0, 0), P(i, z0, 0), T(i % 2 ? 0.62 : 0.5, { id })); m.quad(P(i, z0, -0.25), P(i + 1, z0, -0.25), P(i + 1, z1, -0.25), P(i, z1, -0.25), T(0.12, { id: id2 })); m.quad(P(i, z1, -0.25), P(i + 1, z1, -0.25), P(i + 1, z1, 0), P(i, z1, 0), T(0.3, { id: id2 })); }
}
// ── ПРИБОРЫ ── железный стол, самописец, динамик. Второе перо есть и поднято
const SPK = [9, DESK, -0.6];
function desk(m, hot = false) {
  const g = T(0.4); for (const s of [-1, 1]) m.box(s * 12.6 - 1.2, hot ? -6 : 0 /* пол сгорел: под ним склон */, -7, s * 12.6 + 1.2, DESK - 1.1, 3.6, { ...T(0.32), id: m.id() }); m.box(-13.8, DESK - 1.1, -7.4, 13.8, DESK, 4.4, { ...g, id: m.id() }); m.box(-13, 4, -7.2, 13, DESK - 1.1, -6.6, { ...T(0.24) });
  const [dx, dy, dz, dr] = DRUM, h = WIDE / 2 + 0.9; for (const s of [-1, 1]) m.box(dx + s * h - 0.45, DESK, dz - 3.9, dx + s * h + 0.45, dy + 1.5, dz + 2.3, { ...T(0.5), id: m.id() });  m.push().move(dx, dy, dz).rotZ(Math.PI / 2); m.lathe([[0.5, -h - 1.4], [0.5, h + 1.4]], 8, { ...T(0.7), smooth: true, cap: 'ud' }); m.pop();
  if (!hot) m.push().move(dx, DESK + 2.1, dz - 5.1).rotZ(Math.PI / 2).lathe([[1.9, -WIDE / 2], [1.9, WIDE / 2]], 14, { ...T(0.86), smooth: true, cap: 'ud' }).pop();                                                        // запас бумаги
  m.box(dx - h + 0.2, dy + 2.4, dz - 4.2, dx + h - 0.2, dy + 3.4, dz - 3.2, { ...T(0.6), id: m.id() }); for (const s of [-1, 1]) m.box(dx + s * (h - 0.5) - 0.3, DESK, dz - 4.1, dx + s * (h - 0.5) + 0.3, dy + 3.2, dz - 3.3, { ...T(0.5), id: m.id() });       // рейка с перьями
  // динамик: в лице ящика круглая дыра, за ней колодец; конус в нём живой (livePost), а в огне он сгорел первым — бумажный
  { const [x, y, z] = SPK, n = 24, wood = { ...T(0.34), id: m.id() }; m.box(x - 4.3, y, z - 4, x + 4.3, y + 11.4, z + 2.4, { ...wood, skip: 'f' }); m.push().move(x, y + 6.3, z + 2.42); const at = (r, k, e) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r, e], side = k => { const c = Math.cos(k / n * TAU), q = Math.sin(k / n * TAU), t = Math.min(4.3 / (Math.abs(c) || 1e-9), (q > 0 ? 5.1 : 6.3) / (Math.abs(q) || 1e-9)); return [c * t, q * t, -0.02]; }, ring = (r0, r1, e0, e1, o) => { for (let k = 0; k < n; k++) m.quad(at(r1, k, e1), at(r1, k + 1, e1), at(r0, k + 1, e0), at(r0, k, e0), o); };
    for (let k = 0; k < n; k++) { const p = side(k), q = side(k + 1); m.quad(p, q, at(3.2, k + 1, -0.02), at(3.2, k, -0.02), wood); if (Math.abs(p[0] - q[0]) > 1e-6 && Math.abs(p[1] - q[1]) > 1e-6) m.tri(p, [Math.sign(p[0] + q[0]) * 4.3, p[1] + q[1] > 0 ? 5.1 : -6.3, -0.02], q, wood); }
    const dark = { ...NIGHT, id: m.id() }; ring(3.2, 3.2, -3.4, 0, dark); m.poly(Array.from({ length: n }, (_, k) => at(3.2, k, -3.4)), dark); ring(3.2, 3.8, 0.12, 0.12, { ...T(0.66), id: m.id() }); m.pop(); for (let k = 0; k < 3; k++) m.push().move(x - 2.4 + 2.4 * k, y + 1.1, z + 2.4).rotX(Math.PI / 2).lathe([[0.55, 0], [0.45, 0.7]], 8, { ...T(0.7), smooth: true, cap: 'u' }).pop(); }
  // кружка: здесь сидели
  m.push().move(-11.3, DESK, 2.2).lathe([[1, 0], [1.1, 2.3]], 10, { ...BONE, smooth: true }).pop(); m.push().move(-11.3, DESK + 2.1, 2.2); m.poly(Array.from({ length: 10 }, (_, k) => [Math.sin(k / 10 * TAU), 0, Math.cos(k / 10 * TAU)]), { ...NIGHT, id: m.id() }); m.pop();
}
// кабель: из бетонного воротника в земле, петлёй по траве — и под стол
const WIRE = (G, [x, z] = POST.CABLE) => spline([[x, G(x, z) - 5, z], [x, G(x, z) + 3.4, z], [x + 2.2, G(x, z) + 6.2, z - 0.4], [x + 5.6, G(x + 5, z) + 3.2, z - 1], [x + 8.5, G(x + 8, z - 2) + 1, z - 2], [x + 11, G(x + 11, z + 2.5) + 1, z + 3], [x + 14.5, G(x + 14, z - 1) + 1, z], [x + 13.4, G(x + 13, z - 7) + 1, z - 7.5], [-W - 1.2, 1.6, -3], [-W + 2, 1.2, -5], [-9, 1.1, -5.2], [-8, DESK - 2, -6.2]], 4);
function cable(m, G, hot = false) { const P = WIRE(G), [x, z] = POST.CABLE, y = G(x, z), id = m.id(); m.tube(P, 0.92, 9, { ...T(hot ? 0.1 : 0.16, { id }) }); for (let k = 4; k < P.length - 3; k += 3) m.tube([P[k], P[k + 1]], 1.06, 9, { ...T(hot ? 0.2 : 0.5), id: m.id() }); m.push().move(x, y, z); m.lathe([[4.6, -3], [4.6, 0.9], [4, 1.5], [2.1, 1.5], [1.9, 0.6]], 16, { ...T(0.58), id: m.id() }); m.pop(); }

// ══ ЛЕНТА ══ строка: волосок и полоса там, где был крик. Вторая половина ленты пуста: на ней ждали второго
// кусок ленты по точкам P (середина, вбок e, вверх n); s — место на ленте в единицах: оно и решает, что на ней
function tape(m, at, s0, s1, step, marks, o = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), id = m.id(), q = (u, x, e) => { const [p, a, b] = at(u); return [p[0] + a[0] * x + b[0] * e, p[1] + a[1] * x + b[1] * e, p[2] + a[2] * x + b[2] * e]; }, h = WIDE / 2, ink = { ...NIGHT, id }; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; m.quad(q(a, -h, 0), q(b, -h, 0), q(b, h, 0), q(a, h, 0), { ...BONE, id }); if (!o.one) m.quad(q(a, h, -0.03), q(b, h, -0.03), q(b, -h, -0.03), q(a, -h, -0.03), { ...T(0.8, { emis: 0.1 }), id });
    const sa = mix(s0, s1, a), sb = mix(s0, s1, b); for (const [x, f] of [[ROW[0], 0], [ROW[1], 1]]) { const wa = marks(sa, f), wb = marks(sb, f); if (wa > 0 || wb > 0) m.quad(q(a, x - wa, 0.05), q(b, x - wb, 0.05), q(b, x + wb, 0.05), q(a, x + wa, 0.05), ink); } }
  if (o.ticks) for (let w = o.shift || 0, s = Math.ceil((s0 + 0.1 - w) / 2) * 2 + w; s < s1 - 0.1; s += 2) for (const e of [-1, 1]) { const u = (s - s0) / (s1 - s0), d = 0.05 / (s1 - s0) * 2; m.quad(q(u - d, e * h - (e > 0 ? 0.55 : 0), 0.05), q(u + d, e * h - (e > 0 ? 0.55 : 0), 0.05), q(u + d, e * h + (e > 0 ? 0 : 0.55), 0.05), q(u - d, e * h + (e > 0 ? 0 : 0.55), 0.05), ink); }
}
const lineOf = s => { const b = bandAt(s / CALL.FEED); return 0.07 + 0.62 * b * (0.72 + 0.28 * Math.sin(s * 9)); };
// куча под столом и у порога: лента сложилась гармошкой; дальше её растащил ветер
const PILES = [[-3.4, 7, 15, 0.1], [-10.5, 13.5, 11, 0.7], [-12.5, 21.5, 7, -0.5]], SPILL = [
  [[-4, 9, 2.5], [-9, 15, 6], [-14, 25, 0.8], [-8, 42, 0.5], [6, 60, 0.5], [20, 88, 0.5], [27, 122, 0.5], [17, 154, 0.5], [2, 184, 0.5], [8, 214, 0.5], [24, 236, 0.5], [26, 260, 0.5], [21, 279, 0.5]], [[0, 9, 3.5], [6, 14.5, 1.6], [15, 21, 0.5], [27, 21, 0.5], [35, 29, 0.5], [32, 43, 0.5], [40, 55, 0.5]], [[-12, 15, 5], [-18, 19, 1.6], [-25, 27, 0.5], [-37, 24, 0.5], [-45, 34, 0.5]]];
function piles(m, G) { for (const [x, z, n, a] of PILES) { let y = Math.max(G(x, z), z < DD ? 0 : -9); for (let i = 0; i < n; i++) { const r = a + 0.5 * (roll(i, x + 9) - 0.5), ox = 1.3 * (roll(i, 3 + z) - 0.5), oz = 1.5 * (roll(i, 5 + x) - 0.5), t = 0.34 + 0.16 * roll(i, 7), l = 4.2 + 0.8 * roll(i, 8); m.push().move(x + ox, y, z + oz).rotY(r).rotX(0.05 * (roll(i, 9) - 0.5)); m.box(-WIDE / 2, 0, -l, WIDE / 2, t, l, { ...(i % 2 ? BONE : T(0.84, { emis: 0.08 })), id: m.id(), skip: i < n - 1 ? 'd' : '' }); if (i === n - 1) tape(m, u => [[0, t + 0.03, mix(-l, l, u)], [1, 0, 0], [0, 1, 0]], x * 7, x * 7 + 2 * l, 0.7, (s, f) => (f ? 0 : lineOf(s)), { one: true, ticks: true }); m.pop(); y += t; } } }
export function strip(k, G) { const Q = spline(SPILL[k].map(([x, z, e]) => [x, Math.max(G(x, z), z < DD ? 0 : -99) + e, z]), k ? 6 : 14), L = [0]; for (let i = 1; i < Q.length; i++) { if (Q[i][2] > 24) Q[i][1] = Math.max(Q[i][1], G(Q[i][0], Q[i][2]) + 0.45); L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2])); } const all = L[L.length - 1]; return { all, at: u => { const s = cl(u) * all; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const A = Q[i - 1], B = Q[i], w = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), e = [t[2], 0, -t[0]], el = Math.hypot(...e) || 1, tw = 0.35 * Math.sin(s * 0.09 + k * 2), a = [e[0] / el * Math.cos(tw), Math.sin(tw) * (i > 8 ? 0.2 : 0.8), e[2] / el * Math.cos(tw)], n = [a[1] * t[2] - a[2] * t[1], a[2] * t[0] - a[0] * t[2], a[0] * t[1] - a[1] * t[0]]; return [[0, 1, 2].map(c => mix(A[c], B[c], w)), a, n[1] < 0 ? n.map(v => -v) : n]; } }; }

// ══ ОТВЕТ ══ соль-диез контроктавы, 51,9 герца: в треке, что сейчас играет, или на живом входе (HEAR.deep — доля этой ноты, heard.js). Зазвучала и держится — второе перо опускается и ведёт рядом вторую строку; смолкла — и он отвечает сразу,
//   не дожидаясь своего часа. С тех пор второе перо не поднимается больше никогда: вторая строка на ленте — насовсем, и на той, что лежит в поле, она тоже есть, от будки — тем дальше, чем чаще отвечали
const KEY = 'ardet3d_52', NEED = 0.8 /* отвечает на протянутое: одиночной бочке мало. Частая бочка, настроенная на эту ноту, тоже считается (замер 01.01: от 150 ударов в минуту). В заглавной теме нота занимает около пятой части времени, кусками до четырёх секунд; в брейнроте её нет */, NEAR = 130 /* отвечает тот, кто пришёл: музыка издали не в счёт */, S0 = { t: -4, n: undefined, had: false, hot: 0, on: null, ans: [], base: [[-1e9, 0]], first: null, cool: 0 }; export const S = { ...S0, ans: [], base: [[-1e9, 0]] }, forget = () => Object.assign(S, S0, { ans: [], base: [[-1e9, 0]] });
const count = () => { if (S.n === undefined) { try { const v = +(localStorage.getItem(KEY) || 0); S.n = Number.isFinite(v) && v > 0 ? Math.min(99, Math.floor(v)) : 0; } catch (e) { S.n = 0; } S.had = S.n > 0; } return S.n; };
const keep = () => { try { localStorage.setItem(KEY, String(S.n)); } catch (e) { /* не помнится */ } };
// круг криков идёт от своего начала; ответили — круг начинается заново
const baseAt = t => { let b = 0; for (const [from, a] of S.base) if (t >= from) b = a; return b; }; export const callAt = t => bandAt(t - baseAt(t));
// насколько громок ответ в миг t
export const replyAt = t => { let b = 0; for (const [a, e, f] of S.ans) if (t >= a && t < (e ?? S.t + 1e-6)) b = Math.max(b, f * Math.min(1, (t - a) / 0.3, e === null ? 1 : (e - t) / 0.3)); return b; };
// шаг: dt — секунд, deep — доля ноты. Отдаёт, что начало звучать: 'зов'
export function stepPost(dt, deep = 0) {
  const ev = [], t = S.t += dt; count(); if (callAt(t) > 0 || callAt(t - 0.6) > 0) deep = 0; /* микрофон слышит и наш динамик: сам себе он не отвечает */ S.hot = cl(S.hot + (deep > NEED ? dt : -2 * dt), 0, 1); if (S.on === null && S.hot > 0.6) { S.on = t - 0.6; S.cool = 0; S.ans.push([S.on, null, cl(deep, 0.5, 1)]); if (S.ans.length > 24) S.ans.shift(); S.first ??= S.on; }
  if (S.on !== null) { const q = S.ans[S.ans.length - 1]; S.cool = deep < NEED * 0.7 ? S.cool + dt : 0; if (S.cool > 0.7) { q[1] = t - 0.7; S.on = null; S.hot = 0; if (q[1] - q[0] > 0.5) { S.n++; keep(); let a = t + 1.1; if (callAt(a) > 0) { while (callAt(a) > 0) a += 0.25; a += 1.2; } S.base.push([a, a]); if (S.base.length > 6) S.base.shift(); } } }
  const u = (((t - baseAt(t)) % CALL.PER) + CALL.PER) % CALL.PER; for (const a of CALL.ON) if (u >= a && u < a + dt) ev.push('зов'); return ev;
}
// вторая строка: есть ли она в миг t на бегущей ленте
const second = t => S.had || (S.first !== null && t >= S.first), inkOf = (t, s) => 0.07 + 0.62 * callAt(t) * (0.72 + 0.28 * Math.sin(s * 9)), ink2 = (t, s) => (second(t) ? 0.07 + 0.62 * replyAt(t) * (0.72 + 0.28 * Math.sin(s * 9 + 1)) : 0);
// на ленте в поле: s — от будки. Ответов n — вторая строка дотянулась на столько
const FIELD = (s, n) => { if (!n || s > 12 + 15 * n) return 0; const k = s - 6, i = Math.floor(k / 15), u = k - i * 15; return 0.07 + (i >= 0 && i < n && u < 5.4 ? 0.58 * Math.min(1, u / 0.5, (5.4 - u) / 0.8) : 0); };
// гул: сам тон почти не слышен, он чувствуется; над ним — коробка динамика
const HUM = [CALL.SEC + 0.1, null, v => v.sing({ t: 0, len: CALL.SEC, f: u => CALL.HZ * (1.004 - 0.008 * u), a: u => Math.min(1, u / 0.1, (1 - u) / 0.16), h: [1, 0.16, 0.07, 0.03], wob: [1.2, 0.004], rasp: [6.5, 0.12] }), 12000]; export const _hum = HUM; let hum = null;
// перо на бумаге: мелкая дрожь, пока он зовёт. Малый динамик пятидесяти двух герц не отдаст, а перо слышно и на нём
const SCRATCH = [CALL.SEC, b => { for (let t = 0.05; t < CALL.SEC - 0.5;) { const l = b.R(0.1, 0.16), v = b.R(0.88, 1.16), e = Math.min(1, t / 0.4, (CALL.SEC - 0.3 - t) / 0.9) * b.R(0.6, 1); b.hiss(0.75 * e, 1500 * v, 5200 * v, l, t, 0.4, 0.7, 420).grit(0.35 * e, Math.round(l * 420), 1900 * v, 5200 * v, 0.3, l, t).hit(0.16 * e, [[210, 1, 0.012], [430, 0.5, 0.007]], 4, t); t += l * b.R(0.95, 1.2); } }]; export const _grain = { 'перо': SCRATCH };
const moan = (lv, pan = 0, back = 0) => { if (!ready() || lv <= 0) return; if (!hum || hum.c !== ctx) { const d = mould('52', HUM[3], Math.random, HUM), b = ctx.createBuffer(1, d.length, HUM[3]); b.getChannelData(0).set(d); hum = { c: ctx, b }; } play(hum.b, { lv, pan, back, top: 900 }); };
function call(E) { if (E.paper) return; sound(E, 'пятьдесят два', SCRATCH, ...out(DRUM[0], DRUM[2]), { R: 70, lv: 0.018 }); const h = hear(E, ...out(SPK[0], SPK[2]), 170); if (h) moan(0.11 * h.lv, h.pan * 0.3, h.back * 0.3); }

export function buildPost(m, g, o = {}) { return at(m, g, (m, G) => { booth(m, G); piles(m, G); for (let k = 0; k < 3; k++) { const q = strip(k, G); tape(m, q.at, 0, q.all, k ? 1.2 : 1.5, (s, f) => (f ? 0 : lineOf(1000 - s - 40 * k)), { ticks: k > 0 }); } if (o.hot) { count(); feed(m, S.t, true); } }); }
// вторая строка на ленте в поле: её дописывают при страннике, поэтому она не в камне сборки, а живая
function second2(m, G, n, mem) { if (mem.n2 !== n) { const q = mem.q2 ??= strip(0, G), L = []; for (let s = 5; s < Math.min(q.all, 12 + 15 * n); s += 1.5) { const [p, a, b] = q.at(s / q.all), w = FIELD(s, n), P = e => [0, 1, 2].map(c => p[c] + a[c] * (ROW[1] + e) + b[c] * 0.07); L.push([P(-w), P(w)]); } mem.n2 = n; mem.l2 = L; } const id = m.id(), L = mem.l2; for (let i = 1; i < L.length; i++) m.quad(L[i - 1][0], L[i][0], L[i][1], L[i - 1][1], { ...NIGHT, id }); }
export function buildIron(m, g, o = {}) { return at(m, g, (m, G) => { desk(m, o.hot); cable(m, G, o.hot); if (o.hot) { drum(m); pen(m, 0, 0, 0); pen(m, 1, count() ? 0 : 1, 0); } }); }
// бумага на барабане: сверху, по барабану и вниз, в кучу. Что начертило перо, то и уезжает
function feed(m, t, near) {
  const [dx, dy, dz, dr] = DRUM, A0 = -0.5, A1 = Math.PI * 0.62, L1 = dr * (A1 - A0), yB = dy - Math.sin(A1 - Math.PI / 2) * dr, drop = yB - 5, all = L1 + drop, PEN = dr * (NIB - A0), z1 = dz + Math.sin(A1) * dr;
  const place = u => { const s = u * all; if (s < L1) { const a = A0 + s / dr, c = Math.cos(a), q = Math.sin(a); return [[dx, dy + c * (dr + 0.04), dz + q * (dr + 0.04)], [1, 0, 0], [0, c, q]]; } const k = (s - L1) / drop; return [[dx, yB - (s - L1), z1 + 3.1 * k * k], [1, 0, 0], [0, 0.25 * k, 1]]; };
  tape(m, place, 0, all, near ? 0.62 : 1.6, (s, f) => { const q = t - (s - PEN) / CALL.FEED; return s < PEN ? 0 : f ? ink2(q, q * CALL.FEED) : inkOf(q, q * CALL.FEED); }, { ticks: near, shift: (t * CALL.FEED) % 2 });
}
// перо: рычаг дугой через барабан, чернильница и кончик — к тому, кто подошёл. up — поднято: на бумаге его нет, а место ему есть
const NIB = 0.84, pen = (m, f, up, dx1) => { const [dx, dy, dz, dr] = DRUM, x = dx + ROW[f], P = (a, r, e = 0) => [x + e, dy + Math.cos(a) * (dr + r), dz + Math.sin(a) * (dr + r)], id = m.id(); m.tube(spline([P(-0.85, 1.5), P(-0.3, 2 + 0.4 * up), P(0.22, 1.7 + 1.5 * up, 0.5 * dx1), P(0.6, 0.95 + 1.9 * up, dx1), P(NIB, 0.1 + 2 * up, dx1)], 4), u => (u > 0.7 && u < 0.9 ? 0.42 : mix(0.2, 0.06, cl((u - 0.6) / 0.4))), 6, { ...NIGHT, id, cap: true }); };
const drum = m => { const [dx, dy, dz, dr] = DRUM; m.push().move(dx, dy, dz).rotZ(Math.PI / 2); m.lathe([[dr - 0.1, -WIDE / 2 - 0.5], [dr - 0.1, WIDE / 2 + 0.5]], 18, { ...T(0.24), smooth: true, cap: 'ud' }); m.pop(); };

// ══ ЖИВОЕ ══ барабан тянет бумагу, перо чертит, конус ходит, вода в стакане стоит кругами: слышно почти ничего, а видно
const GLASS = [6.5, 0, 7.3];      // на полу у порога: глаз над водой, а на столе она была выше глаза, и кругов не видел никто
export function livePost(m, tk, E, g, mem) {
  const now = tk / 60, dt = mem.t === undefined ? 0 : cl(now - mem.t, 0, 0.12); mem.t = now; const D = Math.hypot(E.x, E.z); for (const e of stepPost(dt, E.paper || D > NEAR ? 0 : HEAR.deep || 0)) call(E); const t = S.t, b = callAt(t), b2 = replyAt(t), [dx, dy, dz, dr] = DRUM, two = second(t), shake = E.calm ? 0 : 0.42 /* пять качаний в секунду; кто просил меньше движения, видит одни чернила */; mem.down = mix(mem.down ?? (two ? 1 : 0), two ? 1 : 0, 1 - Math.exp(-dt * 4)); if (D > 700) return;
  at(m, g, (m, G) => {
    if (S.n && D < 420) second2(m, G, S.n, mem);
    feed(m, t, D < 60); drum(m);
    for (const f of [0, 1]) pen(m, f, f ? 1 - mem.down : 0, shake * (f ? b2 : b) * Math.sin(tk * 0.55 + f));
    // конус уходит в глубину, как у настоящего; на чёрной бумаге его видно по светлым кольцам — они и ходят
    { const [x, y, z] = SPK, e = -2 + shake * Math.max(b, 0.7 * b2) * Math.sin(tk * 0.55 + 0.7), n = 24, H = r => mix(-0.12, e, cl((3.1 - r) / 2)), P = (r, k, h) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r, h]; m.push().move(x, y + 6.3, z + 2.42); const id = m.id(), ink = { ...NIGHT, id }, line = { ...BONE, id }; for (let k = 0; k < n; k++) { m.quad(P(3.1, k, H(3.1)), P(3.1, k + 1, H(3.1)), P(1.1, k + 1, e), P(1.1, k, e), ink); for (const r of [2.72, 2.2, 1.68]) m.quad(P(r + 0.07, k, H(r + 0.07) + 0.04), P(r + 0.07, k + 1, H(r + 0.07) + 0.04), P(r - 0.07, k + 1, H(r - 0.07) + 0.04), P(r - 0.07, k, H(r - 0.07) + 0.04), line); }
      m.push().move(0, 0, e).rotX(Math.PI / 2).lathe([[1.1, 0], [0.9, 0.5], [0, 0.75]], 12, { ...T(0.62), smooth: true, id: m.id() }).pop(); m.pop(); }
    { const [x, y, z] = GLASS, n = 18, R = 1.4, H = 3.5; m.push().move(x, y, z); const id = m.id(); m.lathe([[R - 0.2, 0], [R, H]], n, { ...T(0.5, { emis: 0.06 }), id, smooth: true }); m.poly(Array.from({ length: n }, (_, k) => [Math.sin(k / n * TAU) * (R - 0.06), H + 0.02, Math.cos(k / n * TAU) * (R - 0.06)]), { ...NIGHT, id: m.id() }); const q = m.id(); for (let j = 0; j < 3; j++) { const u = ((t * 1.3 + j / 3) % 1), r = 0.14 + 1.12 * u, w = 0.13 * Math.max(b, b2) * (1 - u * 0.5); if (w > 0.01) for (let k = 0; k < n; k++) { const a = k / n * TAU, c = (k + 1) / n * TAU, P = (e, v) => [Math.sin(v) * e, H + 0.05, Math.cos(v) * e]; m.quad(P(r + w, a), P(r + w, c), P(r - w, c), P(r - w, a), { ...BONE, id: q }); } } m.pop(); }
  });
}
// ══ ОГОНЬ ══ сгорели будка и вся бумага — и та, что в поле. Стоят стол, пустой барабан, оба пера; динамик молчит. А кабель выходит из земли, где выходил, и вокруг него на каждый зов по пеплу идут круги: он поёт по-прежнему, записывать некому
let b0 = null, far = 1e9, sung = null; const passed = () => burnNow() - (b0 ??= burnAt(...POST.AT));
export function flowIron(m, g) {
  if (passed() < 60 || far > 500) return m; const t = AIR.t || 0, b = bandAt(t), c = Math.floor(t / CALL.PER), k = CALL.ON.findIndex(a => t - c * CALL.PER >= a && t - c * CALL.PER < a + 0.6); if (k >= 0 && sung !== c * 4 + k) { sung = c * 4 + k; moan(0.13 * Math.max(0, 1 - far / 170) ** 2); } return b < 0.03 ? m : at(m, g, (m, G) => { const [x, z] = POST.CABLE, id = m.id(); for (let j = 0; j < 4; j++) { const u = ((t * 0.42 + j / 4) % 1), r = 5.2 + 24 * u, w = (0.7 - 0.45 * u) * b, n = 40, ink = { tone: 0.5, code: C.GROUND, emis: 0.42 * (1 - u) * b + 0.02, id }; for (let k = 0; k < n; k++) { const a = k / n * TAU, c = (k + 1) / n * TAU, P = (e, v) => { const X = x + Math.sin(v) * e, Z = z + Math.cos(v) * e; return [X, G(X, Z) + 0.3, Z]; }; m.quad(P(r + w, a), P(r + w, c), P(r - w, c), P(r - w, a), ink); } } });
}
const rect = (a, b, c, d) => { const p = out(a, c), q = out(b, d); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])].map(v => +v.toFixed(2)); }, spot = (x, z, r) => [...out(x, z).map(v => +v.toFixed(2)), r];
export const ROWS = [
  ['path_whale', POST.AT, {}, buildPost, 1, [0, 0], [rect(-W - 2.6, W + 2.6, -DD - 3.4, 10.6), spot(-10.5, 13.5, 6.5), spot(-12.5, 21.5, 5.6)], rect(-50, 46, -22, 64), { live: livePost, lives: [], own: d => (d < 80 ? 0 : d < 300 ? 2 : 20), view: [90, 14] }],
  ['path_whale_iron', POST.AT, { stone: true, of: 'path_whale' }, buildIron, 1, [0, 0], [spot(...POST.CABLE, 6.2), rect(-15, 15, -9, 6)], null, { flow: flowIron, own: d => { far = d; return passed() < 60 ? 30 : d < 300 ? 0 : 20; } }],
];
// что вещь помнит в браузере странника: сколько раз ему ответили
export const KEYS = [KEY];
