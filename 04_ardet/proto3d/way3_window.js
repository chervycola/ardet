// ═══════════════════════════════════════
// ИЗ ОКНА — Прага, 23 мая 1618 (кольцо 4, запад).
//   Как было: в Чешской канцелярии на Граде двух королевских наместников, Славату и Мартиница, и писаря, Филиппа Фабриция, выбросили из окна. До земли шестнадцать — двадцать метров (источники расходятся,
//   бывает и двадцать один). Остались живы все трое, тяжело разбился один Славата. Католики говорили: подхватили ангелы, сама Богородица; протестанты — упали в навоз. Навоз, похоже, сочинён в ответ ангелам:
//   современники о нём не знали, а были крутой откос рва и широкие плащи. Писаря император потом возвёл в дворянство с именем «фон Хоэнфалль» — «с высокого падения». Началась Тридцатилетняя война
//   (en.wikipedia.org/wiki/Defenestrations_of_Prague, /Filip_Fabricius — со ссылками на Beaulac 2000, MacKay 1995, Vehse 1896).
//   Здесь обе версии на месте, и никто не спорит. Угол дома, вырванный из замка; в нём под самым верхом окно настежь. Внизу навозная куча, в ней три вмятины: двое господ — как упали, а между ними писарь, ровно, руки
//   по швам. Из кучи идёт пар. На ней лежат белые перья. Вилы прислонены к стене, зубьями вверх.
//   F у средней вмятины: лёг на место писаря и смотришь, откуда летели: над тобой нависает угол дома, рядом чёрное небо. Руки сами делают то, что делает всякий, кто лёг спиной в мягкое. Из окна выпадает белое, качается, летит долго — и втыкается рядом, остриём в навоз, как в
//   чернильницу: перо очинено. Встал — в куче ангел. Каждый следующий раз — ещё перо, и встают они крыльями.
//   Кто обошёл стену, видит, что комнаты за окном нет: угол пола, на нём конторка писаря и на ней стакан с перьями; шляпа осталась на гвозде. Ночью у конторки горит свеча.
//   Дальше, у самой дороги, заколоченная дверь 1665 года (am_door), до неё двести единиц: там не шумим — пока странник у неё, занавеска висит и куча молчит.
//   Подходит огонь — перья поднимаются одно за другим вдоль стены, туда, откуда упали. Потом дерево наверху сгорает, стена стоит в копоти, а навоз не горит, он тлеет: в чёрной куче ещё долго видны трое, углями.
//   Наше: степь вместо рва, угол дома вместо крыла, одна комната, конторка у окна; что перья — его; ангел.
// Свои оси: +z — от стены к дороге, +x — вправо, если смотреть на стену; ноль — у подножия стены. В мире повёрнуто на TURN. Чистый модуль (test/way3_window.mjs)
// ═══════════════════════════════════════
import * as OSND from './oversound.js';
import { ready } from './undersound.js';
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, hear } from './roadkit.js';
import { aimBy } from './ride.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.9, code: C.CANDLE, emis: 2 };

// меры: окно — W полуширина, SILL — подоконник, HEAD — верх проёма; D — толщина стены; X — угол дома; FLOOR — пол той комнаты
// место: до заколоченной двери 1665 года — двести с лишним (стояло в ста шестидесяти семи, и от края щит двери приходился прямо на кучу)
export const WIN = { AT: [6296, 11648], TURN: -0.18, D: 19, W: 15, SILL: 250, HEAD: 304, X: 38, FLOOR: 233, DOOR: [6104, 11723], HUSH: 96 };
const cT = Math.cos(WIN.TURN), sT = Math.sin(WIN.TURN);
export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];          // свои оси → мир от подошвы, и обратно
const land = g => (x, z) => g(...out(x, z)), line = (P, y) => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]]; return mix(a[1], b[1], cl((y - a[0]) / (b[0] - a[0]))); };

// ── УГОЛ ДОМА ── две стены под прямым углом: лицо с окнами и отворот, что ушёл вглубь. Угол целый, с тёсаными камнями; дальше стены вырваны рядами кладки. Низ — глухой, как во рву: камень; выше пояса — штукатурка,
// местами обвалилась. Ряды общие у обеих стен: [низ, верх]
const ROWS_Y = [[-14, 46, 5], [46, 108, 5], [108, 114, 1], [114, 150, 3], [150, 204, 5], [204, WIN.SILL, 4], [WIN.SILL, WIN.HEAD, 5], [WIN.HEAD, 317, 1]].flatMap(([a, b, n]) => Array.from({ length: n }, (_, k) => [mix(a, b, k / n), mix(a, b, (k + 1) / n)])), TOPY = 317;
const TORN = [[[-14, 50], [46, 48], [108, 45], [150, 43], [204, 33], [230, 26], [256, 31], [304, 28], [317, 24]], [[-14, 62], [46, 57], [108, 45], [150, 38], [190, 44], [232, 47], [262, 33], [304, 27], [317, 21]]];        // где рвётся: лицо — влево от окна, отворот — вглубь
const torn = (w, i) => { const y = (ROWS_Y[i][0] + ROWS_Y[i][1]) / 2; return line(TORN[w], y) + (i % 2 ? 2.8 : -2) + 5.5 * (roll(i, 3 + w * 4) - 0.5); };
const proud = y => (y < 46 ? 0.5 + (46 - y) * 0.1 : 0.5);                                  // к земле стена толще
const WALLED = [150, 204];                                                                // окно под ним заложено
// открыт ли камень: штукатурка держится выше пояса и не у самого обрыва
const bare = (w, u, y, i, end) => y < 110 || Math.abs(end - u) < 4 + 9 * roll(i, 11 + w) || Math.sin(u * 0.1 + y * 0.034 + 1.1 + w * 2) + Math.sin(u * 0.067 - y * 0.05 + 0.3) + 0.6 * (roll(Math.round(u / 11), i + w * 50) - 0.5) > 1.3;
// одна стена: P(u, y, n) — точка: u — вдоль, от угла, n — наружу. way — куда растёт u относительно «вправо»
function face(m, w, P, soot) {
  const D = WIN.D, { W, SILL, HEAD } = WIN, lime = m.id(), room = m.id(), flip = w === 0, Q = (a, b, c, d, o) => m.quad(...(flip ? [b, a, d, c] : [a, b, c, d]), o), k0 = soot ? 0.5 : 1, cx = WIN.X;      // лицо: u идёт влево от угла
  ROWS_Y.forEach(([y0, y1], i) => {
    const end = torn(w, i) + (w ? 0 : cx), band = y0 >= 108 && y1 <= 114.1, n0 = proud(y0) + (band ? 2.2 : 0), n1 = proud(y1) + (band ? 2.2 : 0), quoin = i % 2 ? 9 : 17, cuts = [0, w === (i % 2 ? 0 : 1) ? 9 : quoin]; cuts[1] = (i + w) % 2 ? 10 : 17;
    let u = cuts[1] + 9 + 8 * roll(i, 21 + w); while (u < end - 7) { cuts.push(u); u += 12 + 9 * roll(i, Math.round(u) + w); } cuts.push(end);
    const gap = w === 0 && ((y0 >= SILL - 0.1 && y1 <= HEAD + 0.1) || (y0 >= WALLED[0] - 0.1 && y1 <= WALLED[1] + 0.1)) ? [cx - W, cx + W] : null, parts = (a, b) => (gap ? [[a, Math.min(b, gap[0])], [Math.max(a, gap[1]), b]] : [[a, b]]).filter(([a, b]) => b - a > 0.05);
    for (let k = 0; k + 1 < cuts.length; k++) for (const [a, b] of parts(cuts[k], cuts[k + 1])) {
      const open = k === 0 || band || bare(w, (a + b) / 2, (y0 + y1) / 2, i, end), d = k === 0 ? 0.9 : open ? 0.35 * roll(k, i) : 0.75, o = k === 0 ? T(0.82 * k0, { id: m.id() }) : open ? T((band ? 0.8 : 0.5 + 0.26 * roll(k, i + 40 + w * 9)) * k0, { id: m.id() }) : T(0.9 * k0, { id: lime });
      const a0 = k ? a : -n0 - d, a1 = k ? a : -n1 - d; Q(P(a0, y0, n0 + d), P(b, y0, n0 + d), P(b, y1, n1 + d), P(a1, y1, n1 + d), o);
    }
    // изнанка: комнаты белёные, под полом первой — камень
    const from = w ? D : D - 1; for (let k = 0; k + 1 < cuts.length; k++) for (const [a, b] of parts(Math.max(from, cuts[k]), cuts[k + 1])) { if (b - a < 0.05) continue; const open = y0 < 130 || bare(w + 2, (a + b) / 2, (y0 + y1) / 2, i, end); Q(P(b, y0, -D), P(a, y0, -D), P(a, y1, -D), P(b, y1, -D), open ? T((0.36 + 0.24 * roll(k, i + 60 + w * 9)) * k0, { id: m.id() }) : T(0.74 * k0, { id: room })); }
    // обрыв: торец ряда и полки там, где соседний ряд короче или длиннее
    Q(P(end, y0, n0), P(end, y0, -D), P(end, y1, -D), P(end, y1, n1), T((0.4 + 0.2 * roll(i, 70 + w)) * k0, { id: m.id() }));
    const next = ROWS_Y[i + 1] ? torn(w, i + 1) + (w ? 0 : cx) : 0; if (next < end) Q(P(next, y1, n1), P(end, y1, n1), P(end, y1, -D), P(next, y1, -D), T(0.84 * k0, { id: m.id() })); else Q(P(end, y1, -D), P(next, y1, -D), P(next, y1, n1), P(end, y1, n1), T(0.1, { id: m.id() }));
  });
}
const front = (u, y, n) => [WIN.X - u, y, n], back = (u, y, n) => [WIN.X + n, y, -u];
// тёсаная рама: откосы, перемычка с карнизом, подоконник
function frame(m, a, b, soot) {
  const W = WIN.W, k = soot ? 0.5 : 1, o = () => T(0.95 * k, { id: m.id(), skip: 'b' }); for (const s of [-1, 1]) m.box(Math.min(s * W, s * (W + 4.2)), a, 0.5, Math.max(s * W, s * (W + 4.2)), b, 3.2, o());
  m.box(-W - 4.2, b, 0.5, W + 4.2, b + 4.6, 3.4, o()); m.taper(-W - 5, 0.5, W + 5, 3.6, b + 4.6, -W - 7.4, 0.5, W + 7.4, 6.4, b + 7.4, o()); m.box(-W - 6.2, a - 3.6, 0.5, W + 6.2, a, 5.6, o());
}
export function buildWall(m, g, o = {}) {
  const soot = !!o.hot, { W, SILL: a, HEAD: b, D } = WIN, k = soot ? 0.5 : 1; m.push().rotY(WIN.TURN); face(m, 0, front, soot); face(m, 1, back, soot);
  // заложенное
  frame(m, ...WALLED, soot); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const sh = j % 2 ? 4 : 0, x0 = Math.max(-W, -W + i * 8.4 - sh), x1 = i === 3 ? W : Math.min(W, -W + (i + 1) * 8.4 - sh), y0 = mix(...WALLED, j / 6), y1 = mix(...WALLED, (j + 1) / 6), q = T((0.34 + 0.2 * roll(j, i + 80)) * k, { id: m.id() }); m.quad([x0, y0, -2], [x1, y0, -2], [x1, y1, -2], [x0, y1, -2], q); m.quad([x1, y0, -D + 2], [x0, y0, -D + 2], [x0, y1, -D + 2], [x1, y1, -D + 2], q); }
  // открытое: откосы насквозь
  frame(m, a, b, soot); { const q = t => T(t * k, { id: m.id() }); m.quad([-W, a, 1], [-W, a, -D], [-W, b, -D], [-W, b, 1], q(0.62)); m.quad([W, a, -D], [W, a, 1], [W, b, 1], [W, b, -D], q(0.5)); m.quad([-W, b, 1], [-W, b, -D], [W, b, -D], [W, b, 1], q(0.3)); m.quad([-W, a, 1], [W, a, 1], [W, a, -D], [-W, a, -D], q(0.9)); }
  // карниз: цел у угла, к обрыву отломан
  const x0 = -12, q = () => T(0.92 * k, { id: m.id() }), X = WIN.X; m.box(x0, TOPY - 4, 0, X + 2.4, TOPY, 2.6, { ...q(), skip: 'b' }); m.taper(x0 + 3, 0, X + 3.4, 3.6, TOPY, x0 + 4, 0, X + 8, 8.4, TOPY + 5, q()); m.box(x0 + 5, TOPY + 5, -D, X + 8.6, TOPY + 7.6, 9, q());
  m.box(X, TOPY - 4, -24, X + 2.6, TOPY, 2.6, { ...q(), skip: 'l' }); m.taper(X - 1, -22, X + 3.6, 3.4, TOPY, X - 1, -20, X + 8.2, 8, TOPY + 5, q());
  m.box(X - D, TOPY, -22, X, TOPY + 5, -D, T(0.5 * k, { id: m.id() })); m.pop(); return m;
}

// ── НАВЕРХУ ── от комнаты остался угол пола: балки, доски, конторка у окна, опрокинутый табурет, шляпа на гвозде
function room(m, hot) {
  const F = WIN.FLOOR, X = WIN.X - WIN.D, D = WIN.D, oak = (t, more) => T(t, { id: m.id(), ...more });
  const beam = (x, L, y = F, s = 1) => { const z0 = -D + 2; m.box(x - 2.1, y - 9, z0 - L, x + 2.1, y - 2, z0, { ...oak(0.3), skip: 'f' }); m.taper(x - 2.1, z0 - L - 5 * s, x + 0.6, z0 - L, y - 7, x - 1.8, z0 - L - 2 * s, x + 1, z0 - L, y - 2.4, oak(0.62)); };
  beam(-19, 21); beam(-3, 37); beam(12, 31); for (const [x, L] of [[-30, 5], [-13, 11], [3, 7], [15, 15]]) beam(x, L, 133, 0.6);
  for (let k = 0; k < 8; k++) { const z1 = -D - k * 4.7, x0 = -24 + 4.9 * k + 9 * (roll(k, 5) - 0.5), o = oak(0.44 + 0.22 * roll(k, 6)); m.box(x0, F - 2, z1 - 4.6, X + 1, F, z1, o); }
  for (let k = 0; k < 3; k++) { const z1 = -D - k * 4.7; m.box(-1 + 7 * k + 5 * roll(k, 7), 131, z1 - 4.6, X + 1, 133, z1, oak(0.44 + 0.2 * roll(k, 8))); }
  // конторка: писали стоя, лицом к окну; доска покатая, к окну выше
  const dk = oak(0.36), lid = oak(0.6); for (const [x, z, h] of [[-8, -25, 15], [8, -25, 15], [-8, -35, 12.4], [8, -35, 12.4]]) m.box(x - 0.8, F, z - 0.8, x + 0.8, F + h, z + 0.8, { ...dk, skip: 'd' }); m.box(-8, F + 4, -35.4, 8, F + 5, -24.6, oak(0.3)); m.box(-8.6, F + 10, -25.4, 8.6, F + 15.6, -24.4, dk);
  { const A = [-10, F + 13, -37.6], B = [10, F + 13, -37.6], c = [10, F + 17, -24], d = [-10, F + 17, -24], lo = v => [v[0], v[1] - 1.1, v[2]]; m.quad(A, B, c, d, lid); m.quad(lo(d), lo(c), lo(B), lo(A), oak(0.14)); m.quad(lo(A), lo(B), B, A, oak(0.5)); m.quad(lo(B), lo(c), c, B, oak(0.4)); m.quad(lo(d), lo(A), A, d, oak(0.4)); m.quad(lo(c), lo(d), d, c, oak(0.4)); }
  const on = z => F + 17 + (z + 24) * 4 / 13.6 + 0.12; for (const [x, z, a, w, h] of [[-3.4, -32, 0.16, 3.1, 4.3], [3.6, -31, -0.22, 3.1, 4.3]]) { const c = Math.cos(a), s = Math.sin(a), P = [[-w, h], [w, h], [w, -h], [-w, -h]].map(([u, v]) => { const X = x + u * c - v * s, Z = z + u * s + v * c; return [X, on(Z) + (v < 0 && u > 0 ? 0.5 : 0), Z]; }); m.poly(P, { ...BONE, id: m.id() }); }
  m.push().move(6.6, on(-25.6), -25.6).lathe([[1.2, 0], [1.5, 0.3], [1.35, 2.4], [1.6, 2.8]], 9, { ...T(0.8), cap: 'd', id: m.id() }).pop();        // стакан; перья в нём — живое: сколько упало, столько убыло
  m.push().move(-7.4, on(-25.4), -25.4).lathe([[1.5, 0], [1.5, 0.3], [0.5, 0.6], [0.5, 4.6]], 8, { ...T(0.86), cap: 'u', id: m.id() }).pop();                                          // свеча; огонь — живое
  // табурет опрокинут, две ноги за краем
  m.push().move(13, F + 3.4, -46).rotY(0.5).rotX(1.45); m.lathe([[3.6, 0], [3.7, 1]], 10, { ...oak(0.6), cap: 'ud' }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4; m.tube([[Math.sin(a) * 2.2, 0, Math.cos(a) * 2.2], [Math.sin(a) * 3.6, -9, Math.cos(a) * 3.6]], 0.5, 4, oak(0.44)); } m.pop();
  // шляпа: широкие поля, тулья; на гвозде, на отвороте
  m.push().move(X - 0.6, F + 28, -33).rotZ(Math.PI / 2 - 0.14).rotX(0.1); m.lathe([[0, 0], [6.4, 0.25], [6.5, 0.55], [3.2, 0.9], [2.9, 4.2], [2.5, 4.8], [0, 5]], 14, { ...T(0.1), id: m.id() }); m.lathe([[3.25, 1], [3.15, 1.9]], 14, { ...T(0.8), id: m.id() }); m.pop();
  // ставни рамы — наружу, в мелкую клетку; одна повисла на нижней петле
  for (const s of [-1, 1]) leafOf(m, s, s < 0 ? 1.98 : 1.72, s < 0 ? 0.1 : 0);
  // вилы у стены, зубьями вверх
  { const o = { ...NIGHT, id: m.id() }, G = [-33, 4, 11], H = [-36, 35, 2.6]; m.tube([G, H], 0.85, 5, o); m.tube([[H[0] - 4.2, H[1] + 1.2, H[2]], [H[0], H[1] + 0.2, H[2]], [H[0] + 4.2, H[1] + 2, H[2]]], 0.7, 4, o); for (const s of [-1, 0, 1]) m.tube([[H[0] + s * 4, H[1] + (s ? 1.6 : 0), H[2]], [H[0] + s * 4.4 - 0.4, H[1] + 7, H[2] + 0.5], [H[0] + s * 4.2 - 1, H[1] + 14, H[2] + 2]], u => 0.66 - 0.45 * u, 4, o); }
  if (hot) { m.push(); curtain(m, 3.1, 0.35, 1); m.pop(); }
}
function leafOf(m, s, turn, drop) {
  const { W, SILL, HEAD } = WIN, H = HEAD - SILL - 2, L = W - 0.4, wd = T(0.56, { id: m.id() }); m.push().move(s * (W - 0.2), SILL + 1, 2.8).rotY(s > 0 ? turn : -turn).rotZ(s * drop); const X = (a, b) => (s > 0 ? [-b, -a] : [a, b]), bar = (a, b, y0, y1, o = wd) => { const [p, q] = X(a, b); m.box(p, y0, -0.6, q, y1, 0.6, o); };
  bar(0, 1.4, 0, H); bar(L - 1.4, L, 0, H); bar(1.4, L - 1.4, 0, 1.6); bar(1.4, L - 1.4, H - 1.6, H); bar(1.4, L - 1.4, H * 0.62, H * 0.62 + 1.2); { const o = { ...NIGHT, id: m.id() }, [p, q] = X(1.4, L - 1.4); m.quad([p, 1.6, 0.1], [q, 1.6, 0.1], [q, H - 1.6, 0.1], [p, H - 1.6, 0.1], o); m.quad([q, 1.6, -0.1], [p, 1.6, -0.1], [p, H - 1.6, -0.1], [q, H - 1.6, -0.1], o); }
  const lead = T(0.8, { id: m.id() }); for (let k = 1; k < 3; k++) { const x = mix(1.4, L - 1.4, k / 3); bar(x - 0.16, x + 0.16, 1.6, H - 1.6, lead); } for (let k = 1; k < 8; k++) { const y = mix(1.6, H - 1.6, k / 8); bar(1.4, L - 1.4, y - 0.16, y + 0.16, lead); } m.pop();
}

// ── ЗАНАВЕСКА ── подхвачена у косяка; ветер вынул её наружу. t — часы, w — сколько ветра (0 — висит через подоконник), s — в какую сторону несёт, up — тянет вверх (внизу горит)
export function curtain(m, t, w, s, up = 0) {
  const J = 6, N = 20, L = 104, ids = [m.id(), m.id(), m.id()], hx = 0.66 * s, hz = 0.75, mid = [], R = [];
  // середина полотна: шаг за шагом от перемычки; th — насколько ветер отвёл его от отвеса
  { let x = s * (WIN.W - 7), y = WIN.HEAD - 2.4, z = -1.5; for (let n = 0; n <= N; n++) { const v = n / N, th = mix(0.1, 0.3 + 1.34 * smooth(v * 2.4) + 1.1 * up * smooth(v * 1.6), w) + w * (0.3 * Math.sin(v * 5.2 - t * 2.6) * v + 0.1 * Math.sin(t * 1.3)); mid.push([x, y, z, th]); const d = L / N, h = Math.sin(th) * d; x += hx * h * smooth(w * 3); z += hz * h + (y > WIN.SILL - 2 ? 0.15 * (1 - w) * d : 0); y -= Math.cos(th) * d; } }
  // поперёк — по отвесу к ходу ветра: висит — складки рядом, летит — полотнище стоймя
  for (let n = 0; n <= N; n++) { const v = n / N, [x, y, z, th] = mid[n], W = mix(9, mix(24, 30, v), smooth(v * 3)), c = Math.cos(th), q = Math.sin(th), row = []; for (let j = 0; j <= J; j++) { const u = j / J - 0.5, f = w * v * (4.4 * Math.sin(v * 9 - t * 4.6 + u * 2) + 1.5 * Math.sin(v * 17 - t * 7.7 + u * 5)) + 1.3 * Math.sin(u * 15 + 1) * (1 - 0.45 * v); row.push([x - hx * c * u * W * 1.5 + hz * s * f * 0.9, y - q * u * W - 0.6 * Math.cos(u * 9) * v, z - hz * c * u * W * 0.3 * w + 0.66 * f]); } R.push(row); }
  for (let n = 0; n < N; n++) for (let j = 0; j < J; j++) { const a = R[n][j], b = R[n][j + 1], c = R[n + 1][j + 1], d = R[n + 1][j], o = { ...BONE, id: ids[j % 3] }; m.quad(a, b, c, d, o); m.quad(b, a, d, c, o); }
  return m;
}

// ── ПЕРО ── гусиное, очиненное: остриё в нуле, вверх — стержень, дальше опахало: одна сторона шире. Две стороны — два номера: между ними стержень чертой
const VANE = [[0.24, 0.1, 0.06], [0.3, 0.6, 0.34], [0.42, 0.95, 0.5], [0.5, 0.8, 0.52], [0.55, 1.05, 0.5], [0.72, 1.02, 0.48], [0.86, 0.74, 0.36], [0.95, 0.36, 0.2], [1, 0.03, 0.03]];
export function quill(m, L = 8.5) {
  const bend = v => 0.055 * L * v * v, a = { ...BONE, id: m.id() }, b = { ...BONE, id: m.id() }, w = L * 0.125; m.tube([[0, 0.75, 0], [0, L * 0.28, 0]], 0.17, 4, { ...b }); m.tube([[0, 0, 0], [0, 0.85, 0]], u => 0.05 + 0.16 * u, 4, { ...NIGHT, id: m.id() });
  for (let i = 0; i + 1 < VANE.length; i++) { const [v0, l0, r0] = VANE[i], [v1, l1, r1] = VANE[i + 1], y0 = v0 * L, y1 = v1 * L, z0 = bend(v0), z1 = bend(v1), dy = 0.05 * L; for (const [s, p, q, o] of [[-1, l0, l1, a], [1, r0, r1, b]]) { const A = [0, y0, z0], B = [s * p * w, y0 + dy * p, z0 - 0.12 * p], c = [s * q * w, y1 + dy * q * (1 - v1), z1 - 0.12 * q], d = [0, y1, z1], f = s > 0 ? [A, B, c, d] : [B, A, d, c]; m.poly(f, o); m.poly(f.slice().reverse(), o); } }
  return m;
}

// ── КУЧА ── отлого от стены к дороге, в ней трое вмятин. e — сколько осела, истлевая
const HEAP = { X: 54, Z0: 1, Z1: 61, TOP: 17 };
const lumps = (x, z) => 0.75 * Math.sin(x * 0.33 + z * 0.19 + 0.6 * Math.sin(z * 0.21)) + 0.6 * Math.sin(x * 0.17 - z * 0.43 + 2) + 0.34 * Math.sin(x * 0.71 + z * 0.58);
export const heapH = (x, z, e = 0) => { const s = 1 - smooth((Math.abs(x + 2 * Math.sin(z * 0.12)) - 36) / (17 + 2.5 * Math.sin(z * 0.37 + (x > 0 ? 1 : 4)))), t = z < 12 ? 1 : cl(1.04 - (z - 12) / (46 + 2.4 * Math.sin(x * 0.23) + 1.6 * Math.sin(x * 0.52 + 1)), -0.12, 1); return (HEAP.TOP * s * t + 0.9 * s * cl(t * 5) * lumps(x, z)) * (1 - 0.42 * e) - 0.5; };
// тело: капсулы [u, v, u, v, r0, r1]; u — поперёк, v — к голове, а голова — к стене
const BODY = {
  lord: [[0, 10.4, 0, 9.6, 2.5, 2.4], [0, 6.4, 0, -0.5, 3.5, 3], [2.6, 6.4, 8.4, 9.6, 1.5, 1.2], [8.4, 9.6, 11.2, 5.6, 1.2, 1], [-2.6, 6.2, -9, 4.2, 1.5, 1.2], [-9, 4.2, -12.6, 7.4, 1.2, 1], [1.4, -1, 5.4, -6.4, 1.8, 1.5], [5.4, -6.4, 4.4, -12, 1.5, 1.2], [-1.4, -1, -5.6, -6.6, 1.8, 1.5], [-5.6, -6.6, -10.6, -9.6, 1.5, 1.2]],
  lord2: [[1, 10.2, 1, 9.4, 2.5, 2.4], [0.6, 6.4, -0.6, -0.5, 3.6, 3.1], [3, 6.2, 9.6, 5, 1.5, 1.2], [9.6, 5, 13, 1.4, 1.2, 1], [-2.2, 6.4, -7, 10.4, 1.5, 1.2], [-7, 10.4, -6, 14.4, 1.2, 1], [0.8, -1, 3.2, -7, 1.8, 1.5], [3.2, -7, 8.4, -9.8, 1.5, 1.2], [-1.8, -1, -4, -7.4, 1.8, 1.5], [-4, -7.4, -3.4, -13, 1.5, 1.2]],
  neat: [[0, 10, 0, 9.4, 2.3, 2.2], [0, 5.6, 0, -0.6, 2.7, 2.3], [3, 6, 5.2, -1.4, 1.15, 0.95], [-3, 6, -5.2, -1.4, 1.15, 0.95], [1.15, -1, 1.7, -11.6, 1.45, 1.1], [-1.15, -1, -1.7, -11.6, 1.45, 1.1]],
};
const ray = (s, x, y, a, l, r0, r1) => [s * x, y, s * (x + Math.cos(a) * l), y + Math.sin(a) * l, r0, r1], deg = a => a * Math.PI / 180;
BODY.angel = [...BODY.neat.slice(0, 2), ...[-1, 1].flatMap(s => [...[-64, -50, -36, -22, -8, 6, 20].map(a => ray(s, 2.4, 5.4, deg(a), 8.8, 1.3, 1.5)), ...[-86, -79, -72, -65].map(a => ray(s, 0.9, -1, deg(a), 10.4, 1.5, 1.4))])];
const caps = (L, u, v) => { let d = 1e9; for (const [ax, ay, bx, by, r0, r1] of L) { const dx = bx - ax, dy = by - ay, t = cl(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1)), q = Math.hypot(u - ax - dx * t, v - ay - dy * t) - mix(r0, r1, t); if (q < d) d = q; } return d; };
export const DENTS = [{ x: -27, z: 33, a: 0.34, k: 'lord' }, { x: 0, z: 31.5, a: -0.05, k: 'neat' }, { x: 27.5, z: 32, a: -0.3, k: 'lord2' }];
export const inDent = (q, x, z, k = q.k) => { const c = Math.cos(q.a), s = Math.sin(q.a), dx = x - q.x, dz = z - q.z; return caps(BODY[k], dx * c - dz * s, -(dx * s + dz * c)); };
// корка кучи с прорезями: снаружи вмятины — верх, внутри — дно, по кромке — стенка. Упавший ушёл глубоко: дно — ночь, дальняя стенка светлая, как рез у букв, — видно, что это дыра, а не лежащий.
// soft — ангел: мелко, верхний чёрный слой смели руками, под ним чистая солома. Клетка мельчает у вмятины; тон у каждой свой
const TOP_ID = 236, LOW_ID = 237;
function crust(m, H, F, [x0, x1, z0, z1], st, k = 1, soft = false) {
  const up = ([x, z, d]) => [x, H(x, z) + (d < 8 ? 0.9 * Math.exp(-Math.max(0, d) / 1.2) : 0), z], lo = ([x, z, d]) => [x, H(x, z) - (soft ? 0.75 + 0.9 * smooth(-d / 3) : 3.4), z], low = soft ? T(0.44 * k, { id: LOW_ID, emis: 0.15 * k }) : { ...NIGHT, id: LOW_ID }, side = soft ? T(0.05, { id: LOW_ID + 1 }) : T(0.8 * k, { id: LOW_ID + 1, emis: 0.2 * k });
  const top = (x, z) => T(cl(0.2 + 0.03 * lumps(x * 1.7, z * 1.7) + 0.05 * (roll(Math.round(x * 0.9), Math.round(z * 0.9)) - 0.5), 0.12, 0.265) * k, { id: TOP_ID });
  const cell = (a, b, c, d) => {
    const Q = [[a, d], [b, d], [b, c], [a, c]].map(([x, z]) => [x, z, F ? F(x, z) : 9]), A = [], B = [], cut = [];
    for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4]; (p[2] >= 0 ? A : B).push(p); if ((p[2] >= 0) !== (q[2] >= 0)) { const t = p[2] / (p[2] - q[2]), e = [mix(p[0], q[0], t), mix(p[1], q[1], t), 0]; A.push(e); B.push(e); cut.push([e, p[2] >= 0]); } }
    if (A.length > 2) m.poly(A.map(up), top((a + b) / 2, (c + d) / 2)); if (B.length > 2) m.poly(B.map(lo), low); if (cut.length === 2) { const [p, q] = cut[0][1] ? [cut[0][0], cut[1][0]] : [cut[1][0], cut[0][0]]; m.quad(lo(q), lo(p), up(p), up(q), side); }
  };
  const nx = Math.max(1, Math.round((x1 - x0) / (2 * st))), nz = Math.max(1, Math.round((z1 - z0) / (2 * st))); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = mix(x0, x1, i / nx), b = mix(x0, x1, (i + 1) / nx), c = mix(z0, z1, j / nz), d = mix(z0, z1, (j + 1) / nz), p = (a + b) / 2, q = (c + d) / 2, f = F ? F(p, q) : 9; if (f > st * 1.5 + 0.6) m.poly([[a, d], [p, d], [b, d], [b, q], [b, c], [p, c], [a, c], [a, q]].map(([x, z]) => up([x, z, F ? F(x, z) : 9])), top(p, q)); else { cell(a, p, c, q); cell(p, b, c, q); cell(a, p, q, d); cell(p, b, q, d); } }
}
const CORE = [-45, 45, 11.5, 48.5], MID = [-15, 15, 11.5, 48.5], lords = (x, z) => Math.min(inDent(DENTS[0], x, z), inDent(DENTS[2], x, z)), heightOn = (G, e = 0) => (x, z) => G(x, z) + heapH(x, z, e);
function heap(m, G, e) {
  const H = heightOn(G, e), k = 1 - 0.55 * e, [a, b, c, d] = CORE; for (const r of [[-HEAP.X, a, HEAP.Z0, HEAP.Z1], [b, HEAP.X, HEAP.Z0, HEAP.Z1], [a, b, HEAP.Z0, c], [a, b, d, HEAP.Z1]]) crust(m, H, null, r, 1.9, k); crust(m, H, lords, [a, MID[0], c, d], 1.5, k); crust(m, H, lords, [MID[1], b, c, d], 1.5, k);
  // швы между кусками корки: у них клетка разная — снизу подложена полоса той же земли, иначе ночью стыки светятся точками
  const o = T(0.2 * k, { id: TOP_ID }), all = (x, z) => Math.min(lords(x, z), inDent(DENTS[1], x, z, 'angel')), strip = (n, f) => { for (let i = 0; i < n; i++) { const P = [f(i / n, -1.7), f((i + 1) / n, -1.7), f((i + 1) / n, 1.7), f(i / n, 1.7)]; if (P.some(([x, z]) => all(x, z) < 1)) continue; const q = P.map(([x, z]) => [x, H(x, z) - 0.3, z]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; m.poly(up ? q : q.reverse(), o); } };
  for (const x of [a, MID[0], MID[1], b]) strip(20, (u, w) => [x + w, mix(HEAP.Z0 + 1, HEAP.Z1 - 1, u)]); for (const z of [c, d]) strip(36, (u, w) => [mix(-HEAP.X + 2, HEAP.X - 2, u), z + w]);
}
const bed = (m, G, k, e = 0) => crust(m, heightOn(G, e), (x, z) => inDent(DENTS[1], x, z, k), MID, 1, 1 - 0.55 * e, k === 'angel');
// солома: торчит и лежит; комья у подножия
function straw(m, G) {
  const H = heightOn(G); for (let i = 0; i < 230; i++) { const x = mix(-50, 50, roll(i, 1)), z = mix(3, 58, roll(i, 2)), h = heapH(x, z), a = TAU * roll(i, 3), l = 2 + 4.6 * roll(i, 4) ** 1.5, X = x + Math.cos(a) * l, Z = z + Math.sin(a) * l, F = (u, v) => Math.min(lords(u, v), inDent(DENTS[1], u, v, 'angel')); if (h < 0.6 || F(x, z) < 1 || F(X, Z) < 0.6 || F((x + X) / 2, (z + Z) / 2) < 0.8) continue;
    const up = roll(i, 5) < 0.3 ? 1.2 + 2 * roll(i, 6) : 0.16, w = 0.13 + 0.1 * roll(i, 7), nx = -Math.sin(a) * w, nz = Math.cos(a) * w, y0 = H(x, z) + 0.12, y1 = H(X, Z) + up, o = roll(i, 8) < 0.72 ? { tone: 0.8, code: C.BONE, emis: 0, id: TOP_ID } : { ...NIGHT, id: TOP_ID }, q = [[x + nx, y0, z + nz], [X + nx, y1, Z + nz], [X - nx, y1, Z - nz], [x - nx, y0, z - nz]]; m.poly(q, o); if (up > 0.2) m.poly(q.slice().reverse(), o); }
  for (let i = 0; i < 15; i++) { const x = mix(-52, 52, roll(i, 31)), z = 56 + 11 * roll(i, 32), r = 0.9 + 1.5 * roll(i, 33); m.push().move(x, G(x, z) + r * 0.3, z).rotY(6 * roll(i, 34)).lathe([[r, -r * 0.5], [r * 1.1, 0], [r * 0.6, r * 0.6], [0, r * 0.75]], 6, T(0.13 + 0.12 * roll(i, 35), { id: m.id() })); m.pop(); }
}

// ── память ── сколько раз вставал отсюда: есть ли ангел и сколько перьев стоит
const KEY = 'ardet3d_window'; let been = null;
export const lain = () => { if (been === null) { been = 0; try { been = Math.max(0, Math.floor(+localStorage.getItem(KEY)) || 0); } catch (e) { /* не помнится */ } } return been; };
const note = () => { been = lain() + 1; try { localStorage.setItem(KEY, String(been)); } catch (e) { /* не помнится */ } };
export const forget = () => { been = null; };
const shape = () => (lain() > 0 || (NOW.ride && NOW.ride.angel) ? 'angel' : 'neat');

export function buildHeap(m, g, o = {}) { if (o.hot) return m; m.push().rotY(WIN.TURN); const G = land(g); heap(m, G, 0); straw(m, G); if (!o.live) bed(m, G, shape()); m.pop(); return m; }
// дно меняется раз за ход, а спрашивают о нём трижды в секунду: слеплено однажды, дальше — копия
let BED = null; export function liveBed(m, tk, E, g) {
  const k = shape(); if (!BED || BED.k !== k || BED.g !== g) { const q = new Mesh(); q.rotY(WIN.TURN); bed(q, land(g), k); BED = { k, g, q }; }
  const q = BED.q, M = m.M, at = m.p.length / 3, P = q.p, N = q.n; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], a = N[i], b = N[i + 1], c = N[i + 2]; m.p.push(M[0] * x + M[3] * y + M[6] * z + M[9], M[1] * x + M[4] * y + M[7] * z + M[10], M[2] * x + M[5] * y + M[8] * z + M[11]); m.n.push(M[0] * a + M[3] * b + M[6] * c, M[1] * a + M[4] * b + M[7] * c, M[2] * a + M[5] * b + M[8] * c); } for (const v of q.a) m.a.push(v); for (const v of q.q) m.q.push(v); for (const v of q.i) m.i.push(at + v);
}

// ── ПЕРЬЯ ── лежат с самого начала: [x, z, поворот, рост]. Встают — крыльями, по одному с боку: [вбок, вверх от середины вмятины, наклон наружу]
const LYING = [[-21, 25, 0.6, 9.4], [-36, 45, 2.5, 8.2], [9.5, 47, 1.1, 8.8], [33, 23, -0.9, 9.6], [17, 20.5, 2.9, 8.4], [-8.5, 15, 1.9, 8.8]];
export const SPOT = [[13.2, 3.4, 0.5], [13.4, 8, 0.38], [12, 12.2, 0.22], [12.6, -1.4, 0.62], [9.4, 15, 0.1], [11.2, -5.8, 0.74]].flatMap(([u, v, a]) => [1, -1].map(s => { const q = DENTS[1], c = Math.cos(q.a), n = Math.sin(q.a); return { x: q.x + s * u * c - v * n, z: q.z - s * u * n - v * c, lean: s * a, turn: -0.75 * s }; }));       // turn — лицом и к дороге, и к тому, кто лежит
function lying(m, G, [x, z, a, L], up = 0, k = 0) { const H = heightOn(G), c = Math.cos(a), s = Math.sin(a), X = x + c * L, Z = z + s * L, y0 = H(x, z) + 0.5, y1 = H(X, Z) + 0.7; m.push().move(x * (1 - 0.6 * k) + 5 * Math.sin(k * 7) * k, y0 + up, z * (1 - 0.7 * k)).rotY(-a + Math.PI / 2 + 6 * k).rotX(Math.PI / 2 - Math.atan2(y1 - y0, L)).rotY(0.5); quill(m, L); m.pop(); }
const DESK = z => WIN.FLOOR + 17 + (z + 24) * 4 / 13.6 + 0.12, JAR = [6.6, -25.6], WICK = [-7.4, -25.4], LAMP = { x: 0, y: 0, z: 0, k: 0 };
{ const [x, z] = out(...WICK); Object.assign(LAMP, { x, y: DESK(WICK[1]) + 7, z }); }
export const candleOf = ph => smooth((ph - 0.45) / 0.03) * (1 - smooth((ph - 0.95) / 0.03));                                                                   // свеча: с сумерек до рассвета
function flame(m, [x, z], k, t) { const y = DESK(z) + 4.7, o = { ...FIRE, id: m.id() }, R = [[0.15, 0], [0.62, 0.8], [0.5, 1.7], [0.05, 3.1]].map(([r, h]) => { const q = h * k * (0.92 + 0.1 * Math.sin(t * 5.1 + h)), dx = 0.18 * h * Math.sin(t * 2.3) * 0.5; return Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return [x + dx + Math.sin(a) * r * k, y + q, z + Math.cos(a) * r * k]; }); }); m.loft(R, o); }

// ── ПАДЕНИЕ ПЕРА ── u — доля пути: из окна — и плашмя, качаясь, прямо на лежащего; под конец соскальзывает вбок, встаёт остриём вниз и втыкается
const LOOSE = [2, WIN.SILL + 9, 12], SWING = 3.5, ASIDE = 26;      // ASIDE — летит чуть правее лежащего: там за углом дома чёрное небо, и белое видно с первой секунды
export function fallAt(G, i, u) {
  const q = SPOT[i % SPOT.length], end = [q.x, heightOn(G)(q.x, q.z) - 1.3, q.z], a = TAU * SWING * u + 0.6, A = mix(19, 8, u) * smooth(u * 6) * (1 - smooth((u - 0.86) / 0.12)), v = cl(u + 0.03 * Math.sin(a) * (1 - u) * smooth(u * 8)), e = smooth((u - 0.84) / 0.14), over = smooth((u - 0.72) / 0.26);
  return { p: [mix(mix(LOOSE[0], ASIDE, smooth(u * 2)), end[0], over) + A * Math.sin(a), mix(LOOSE[1], end[1], v), mix(mix(LOOSE[2], 25.5, smooth(u * 3)), end[2], over) + 0.4 * A * Math.cos(a * 0.9)], head: (5.5 * u + 0.7) * (1 - e), tilt: mix(1.22 + 0.4 * Math.sin(a + 1.2), q.lean, e), spin: mix(Math.PI / 2 + 0.4 * Math.sin(a), q.turn, e), nod: -0.12 * e };
}
const plant = (m, f) => m.push().move(...f.p).rotY(f.head).rotZ(-f.tilt).rotX(f.nod).rotY(f.spin);

// ── ДЕЛО F ── лёг на место писаря: глаз у самой соломы, взгляд — вверх по стене; что-то белое летит, взгляд идёт за ним. Всё в осях мира от подошвы (ride.js)
export const LIE = { IN: 1.3, WAIT: 1.55, FALL: 7.2, STICK: 1.6, RISE: 2.2, WAVE: [0.3, 0.9] }, NOW = { ride: null, fly: null };      // fly — перо, что ещё летит, когда лежавший уже встал
const YAW = (() => { const [x, z] = out(0, -1); return Math.atan2(-x, z); })(), UPYAW = YAW + 0.6;      // YAW — лицом к стене. Лёжа смотрят не в лоб — сходясь в точку, стена выходит ступенчатой пирамидой, — а к углу дома: он нависает, справа от него небо
export function makeLie(g, E) {
  const G = land(g), H = heightOn(G), W = (x, y, z) => { const [X, Z] = out(x, z); return [X, y, Z]; }, from = [E.x, E.y, E.z], bed0 = W(0.4, H(0, 27) + 4.6, 27), up0 = W(0, H(0, 34) + 15, 40), stand = W(0, G(0, 77) + 21, 77), n = lain(), left = n < SPOT.length;
  const R = { st: 'in', t: 0, eye: from, roll: 0, turn: null, ev: ['in'], done: false, n, u: null, age: null, calm: !!E.calm }, go = st => { R.st = st; R.t = 0; }, mid = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const look = (p, k) => { const [x, z] = out(p[0], p[2]), dx = x - R.eye[0], dz = z - R.eye[2], dy = p[1] - R.eye[1], up = Math.atan2(dy, Math.hypot(dx, dz)), d = Math.atan2(-dx, dz) - UPYAW; return { yaw: UPYAW + Math.atan2(Math.sin(d), Math.cos(d)) * smooth((1.3 - up) / 0.45), pitch: cl(up, -1.2, 1.2), k }; };      // над головой взгляд не крутит: к углу дома, пока перо не спустится
  const DO = {
    in(t) { const k = smooth(t / LIE.IN); R.eye = mid(from, bed0, k); R.eye[1] += 2.5 * Math.sin(Math.PI * k); R.roll = R.calm ? 0 : 0.05 * Math.sin(Math.PI * k); R.turn = { yaw: UPYAW, pitch: 1.2, k: 3.2 }; if (t >= LIE.IN) go('wait'); },
    // дважды повёл руками: какой бы ни была вмятина, встанет из неё ангел
    wait(t, dt) { for (const q of LIE.WAVE) if (t >= q && t - dt < q) { R.ev.push('wave'); R.angel = true; } const s = R.calm ? 0 : Math.sin(TAU * cl((t - LIE.WAVE[0]) / 1.2)); R.eye = [bed0[0], bed0[1] + 0.25 * Math.abs(s), bed0[2]]; R.roll = 0.014 * s; R.turn = { yaw: UPYAW, pitch: 1.2, k: 3.2 }; if (t >= LIE.WAIT + (left ? 0 : 2.4)) { if (!left) R.ev.push('up'); go(left ? 'fall' : 'rise'); } },
    fall(t) { R.u = Math.min(1, t / LIE.FALL); R.eye = bed0; R.turn = look(fallAt(G, n, R.u).p.map((v, i) => (i === 1 ? v + 4 : v)), mix(1.6, 4.5, R.u)); if (R.u >= 1) { R.ev.push('stick'); R.age = 0; go('stick'); } },
    stick(t) { R.age = t; R.turn = look(fallAt(G, n, 1).p.map((v, i) => (i === 1 ? v + 4 : v)), 4.5); if (t >= LIE.STICK) { R.ev.push('up'); go('rise'); } },
    rise(t) { const a = smooth(t / 0.9), b = smooth((t - 0.5) / (LIE.RISE - 0.5)); R.eye = mid(mid(bed0, up0, a), stand, b); R.turn = b < 0.15 ? { yaw: YAW, pitch: 0.2, k: 2.5 } : look([0, H(0, 30) + 2, 30], 4); if (t >= LIE.RISE) { R.eye = stand; R.done = true; } },
  };
  R.step = (dt, back = false) => { if (back && R.st !== 'rise' && R.st !== 'in') { R.ev.push('up'); if (R.u !== null && R.age === null) { NOW.fly = { n, u: R.u }; R.u = null; } go('rise'); } R.t += dt; R.turn = null; R.roll = 0; DO[R.st](R.t, dt); return R.done; };
  return R;
}
// ход, прожитый до секунды: для снимков и проверок
export function lieAt(g, sec, from = {}) { const [x, z] = out(0, 84), R = makeLie(g, { x, z, y: g(x, z) + 21, ...from }), S = { yaw: YAW, pitch: 0 }; for (let t = 0; t < sec && !R.done; t += 1 / 60) { R.step(1 / 60); aimBy(S, R.turn, 1 / 60); S.pitch = cl(S.pitch, -1.2, 1.2); } return { R, ...S }; }

// ── ЗВУК ──
const GRAIN = {
  in: [0.8, b => b.hiss(1, u => 260 + 300 * u, u => 2200 - 900 * u, 0.62, 0, 0.3, 1.5, 70).grit(0.8, 60, 700, 3400, 0.7, 0.55, 0.02).hit(0.5, [[74, 1, 0.05], [150, 0.5, 0.03]], 12, 0.3)], wave: [0.6, b => b.hiss(1, u => 380 + 700 * Math.sin(Math.PI * u), u => 1700 + 2300 * Math.sin(Math.PI * u), 0.52, 0, 0.45, 1, 110).grit(0.5, 34, 900, 4200, 0.5, 0.5)],
  stick: [0.16, b => b.hit(1, [[310, 0.8, 0.012], [720, 0.7, 0.007], [1650, 0.4, 0.004]], 1.4).grit(0.5, 7, 900, 3200, 0.6, 0.05, 0.004)], up: [0.7, b => b.hiss(0.8, 300, u => 1400 + 1600 * u, 0.55, 0, 0.5, 1.2, 80).grit(0.9, 46, 800, 3600, 0.6, 0.6)],
  seethe: [1.5, b => b.grit(1, 26, 1500, 5200, 0.35, 1.4).drops(0.35, 5, 260, 900, 1.3)], flap: [0.5, b => { for (const [t, a] of [[0, 0.8], [0.13, 1], [0.29, 0.6]]) b.hiss(a, 140, 1500, 0.12, t, 0.25, 1.6).hit(a * 0.3, [[92, 1, 0.03]], 9, t); }],
}, play = (key, o) => { if (ready()) OSND.play(OSND.grain('окно:' + key, GRAIN[key]), o); };
const HEARD = { in: 0.09, wave: 0.085, stick: 0.05, up: 0.07 };
// у заколоченной двери тихо: 0 — странник у неё, 1 — далеко. x, z — глаз в мерах вещи
export const loudAt = (x, z) => smooth((Math.hypot(x - WIN.DOOR[0] + WIN.AT[0], z - WIN.DOOR[1] + WIN.AT[1]) - WIN.HUSH) / 34);

export function buildWood(m, g, o = {}) { m.push().rotY(WIN.TURN); room(m, !!o.hot); m.pop(); return m; }
// огонь рядом — перья уходят вверх, по одному, вдоль стены. due — сколько ему пути сюда. Отдаёт [на сколько поднялось, снос] или null — уже ушло
export const liftOf = (i, due) => { const p = (128 - i * 6.2 - due) / 13; return p <= 0 ? [0, 0] : p > 1.05 ? null : [300 * p ** 1.7, p]; };
export function liveWood(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.1), G = land(g), H = heightOn(G), R = NOW.ride, D = Math.hypot(E.x, E.z), hush = 1 - loudAt(E.x, E.z), due = E.due ?? Infinity; mem.t = t;
  // ветер у занавески свой: порывы мира, сглаженные; у двери — стихает
  const gust = cl(0.5 + 0.75 * (E.wind || 0) + 0.16 * Math.sin(t * 0.37) + 0.1 * Math.sin(t * 0.83 + 2), 0, 1) * (1 - hush) * (E.calm ? 0.8 : 1), hot = smooth((130 - due) / 120), side = Math.sign((E.wx || 0) * cT || 1) || 1; mem.w = mix(mem.w ?? gust, gust, 1 - Math.exp(-dt * 0.8)); mem.s ??= side; if (side !== mem.s) { mem.w = mix(mem.w, 0, 1 - Math.exp(-dt * 2.4)); if (mem.w < 0.06) mem.s = side; } mem.c = (mem.c ?? t) + dt * mix(0.35, 1, mem.w) * (E.calm ? 0.4 : 1);
  m.push().rotY(WIN.TURN); if (D < 1900) curtain(m, mem.c, Math.max(mem.w, hot), mem.s, hot);
  const k = candleOf(E.phase ?? 0.3); LAMP.k = 0.85 * k; if (k > 0.02) flame(m, WICK, k, t);
  if (NOW.fly) { NOW.fly.u += dt / LIE.FALL; if (NOW.fly.u >= 1) { NOW.fly = null; const q = hear(E, ...out(0, 30), 120); if (q) play('stick', { lv: HEARD.stick * q.lv, pan: q.pan, back: q.back }); note(); } }
  const n = lain(), fly = R && R.u !== null && R.age === null ? R : NOW.fly, full = Math.min(n - (R && R.age !== null ? 1 : 0), SPOT.length); let i = 0;
  if (D < 900) { for (const q of LYING) { const u = liftOf(i++, due); if (u) lying(m, G, q, u[0], u[1]); }
    for (let j = 0; j < full; j++) { const q = SPOT[j], u = liftOf(i++, due); if (!u) continue; m.push().move(q.x * (1 - 0.6 * u[1]), H(q.x, q.z) - 1.3 + u[0], q.z * (1 - 0.7 * u[1])).rotZ(-q.lean * (1 - u[1])).rotX(-0.12).rotY(q.turn + 5 * u[1]); quill(m, 9.4); m.pop(); } }
  if (fly) { plant(m, fallAt(G, fly.n, fly.u)); quill(m, 9.4); m.pop(); }
  else if (R && R.age !== null) { const f = fallAt(G, R.n, 1); f.tilt += R.calm ? 0 : 0.3 * Math.exp(-3.4 * R.age) * Math.sin(27 * R.age); plant(m, f); quill(m, 9.4); m.pop(); }
  for (let j = 0, L = Math.min(7, SPOT.length - n - (fly ? 1 : 0)); j < L; j++) { m.push().move(JAR[0], DESK(JAR[1]) + 0.6, JAR[1]).rotY(j * 2.4).rotX(0.16 + 0.2 * roll(j, 9)); quill(m, 8.2); m.pop(); } m.pop();
  // ── слышно ──
  if (R) for (const q of R.ev.splice(0)) { play(q, { lv: HEARD[q], rate: 0.94 + 0.1 * roll(R.n, 3) }); if (q === 'stick') note(); }
  if (!dt || E.seam || hush > 0.5) return; const near = hear(E, ...out(0, 32), 95); if (near && !R && (mem.b = (mem.b ?? 0) - dt) <= 0) { mem.b = 1.5 + 2.4 * roll(mem.bn = (mem.bn || 0) + 1, 5); play('seethe', { lv: 0.02 * near.lv, pan: near.pan, back: near.back, rate: 0.85 + 0.3 * roll(mem.bn, 7) }); }
  const high = hear(E, 0, 0, 330); if (high && mem.w > 0.45 && (mem.f = (mem.f ?? 1) - dt) <= 0) { mem.f = 1.3 + 3.2 * roll(mem.fn = (mem.fn || 0) + 1, 15); play('flap', { lv: 0.03 * high.lv * mem.w * (R ? 1.5 : 1), pan: high.pan, back: high.back, top: 1500, rate: 0.9 + 0.2 * roll(mem.fn, 17) }); }
}

// ── ПАР ── тёплые завитки над кучей, у самой стены: вмятин не закрывают. Светлые нити с чёрной каймой, как режут пар на доске: выходят из кучи, вьются, тончают и отрываются. После огня — дым: выше и шире
export function steam(m, tk, calm, g, E) {
  const D = Math.hypot(E.x, E.z); if (D > 1100) return; const G = land(g), hot = E.hot ? 1 : 0, H = heightOn(G, hot), t = tk / 60 * (calm ? 0.35 : 1), wind = (E.wind || 0) * 10, [ex, ez] = into(E.x, E.z), eye = [ex, E.y, ez], N = D < 320 ? 22 : 12; m.push().rotY(WIN.TURN);
  // пар идёт тонко и парами: две нити вьются одна вокруг другой. Одной толстой лентой с острым концом он был бивнем, воткнутым в навоз. Дым — по-прежнему лентой
  for (let i = 0; i < 6; i++) for (let y = 0; y < (hot ? 1 : 2); y++) { const x0 = [-31, -19, -6, 8, 20, 32][i], z0 = [15, 9, 12, 8, 13, 10][i], life = (hot ? 11 : 7.5) * (0.85 + 0.3 * roll(i, 45)), c = t / life + roll(i, 47) + 0.05 * y, u = c - Math.floor(c), no = Math.floor(c) + i * 31, h = (hot ? 84 : 30) * (0.75 + 0.5 * roll(no, 43)) * (1 - 0.2 * y), a = smooth((u - 0.34) / 0.66) * 0.97, b = smooth(u / 0.62), y0 = H(x0, z0) - 0.5, side = (roll(no, 49) < 0.5 ? -1 : 1) * (y ? -1 : 1), o = { ...BONE, id: 246 + i % 3 }; if (b - a < 0.06) continue;
    const turns = hot ? 6.6 : 10.5, at = s => { const A = hot ? (1 + 3.6 * s) * 1.5 : 0.5 + 2.6 * s; return [x0 + wind * s ** 1.5 + side * A * Math.sin(s * turns - u * 2.2 + no), y0 + h * s, z0 - 2 * s + side * 0.5 * A * Math.cos(s * turns * 0.8 + no)]; }; let was = null;
    for (let j = 0; j <= N; j++) { const q = j / N, s = mix(a, b, q), p = at(s), n = at(s + 0.01), d = n.map((v, k) => v - p[k]), v = eye.map((e, k) => e - p[k]), l = Math.hypot(...v) || 1, w3 = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], ln = Math.hypot(...w3) || 1, w = cl(hot ? 1.95 : 0.62, l * 0.003, l * 0.011) * Math.sin(Math.PI * cl(q * 0.97 + 0.015)) ** 0.8 * (1 - 0.35 * s) * Math.min(1, (b - a) * 2.6), e = w3.map(c => c / ln * w), P = [p.map((c, k) => c - e[k]), p.map((c, k) => c + e[k])]; if (was) m.quad(was[0], was[1], P[1], P[0], o); was = P; } }
  m.pop();
}

// ── ОГОНЬ ПРОШЁЛ ── навоз не горит, он тлеет: оседает и чернеет, а слежавшееся под телами держит жар дольше всего. u — сколько огонь отошёл отсюда
let b0 = null; const past = () => burnNow() - (b0 ??= burnAt(...WIN.AT)), SINK = 70;
export function flowHeap(m, g) { const e = smooth(past() / SINK); m.push().rotY(WIN.TURN); heap(m, land(g), e); bed(m, land(g), shape(), e); m.pop(); return m; }
export function embers(m, tk, calm, g, E) {
  if (!E.hot || Math.hypot(E.x, E.z) > 700) return; const u = past(), t = tk / 60 * (calm ? 0.3 : 1), G = land(g), H = heightOn(G, smooth(u / SINK)), old = mix(0.42, 0.62, smooth(u / 1500)), o = { ...FIRE, id: 250 }; m.push().rotY(WIN.TURN);
  for (const q of DENTS) { const k = q === DENTS[1] ? shape() : q.k, deep = k === 'angel' ? 0.5 : 3.1; for (let a = -15; a < 15; a += 1.5) for (let b = -15; b < 15; b += 1.5) { const x = q.x + a, z = q.z + b, d = inDent(q, x + 0.75, z + 0.75, k); if (d > -0.5) continue; const n = 0.5 + 0.28 * Math.sin(a * 0.9 + b * 0.5 + t * 0.21) + 0.28 * Math.sin(a * 0.43 - b * 0.8 - t * 0.17 + q.x); if (n < old + 0.12 * roll(a, b)) continue; const e = (i, j) => [x + 0.75 + (i - 0.5) * (0.9 + 1.1 * roll(a + i * 7, b + j * 3)), z + 0.75 + (j - 0.5) * (0.9 + 1.1 * roll(a + i * 5, b + j * 11))], P = [e(0, 1), e(1, 1), e(1, 0), ...(roll(a, b + 5) < 0.45 ? [] : [e(0, 0)])]; m.poly(P.map(([p, r]) => [p, H(p, r) - deep, r]), o); } }
  m.pop();
}

// ── УПОРЫ ── кругами: стена с отворотом и куча до подошвы
const FEET = (() => { const L = [], put = (x, z, r) => L.push([...out(x, z).map(v => +v.toFixed(1)), r]); for (const x of [-44, -30, -15, 0, 15, 30, 44]) put(x, 46, 12.5); for (const s of [-1, 1]) for (const z of [30, 14]) put(s * 45, z, 12); for (const x of [-42, -28, -14, 0, 14, 28]) put(x, -5, 19); for (const z of [-17, -29, -41, -53]) put(31.5, z, 19); for (const x of [-34, -12, 12, 34]) put(x, 24, 15); return L; })();
export const ROWS = [
  ['path_window', WIN.AT, { stone: true }, buildWall, 1, [0, 0], FEET, [-66, 60, -66, 74], { view: [130, 8], glow: [{ build: steam, every: d => (d < 300 ? 0 : d < 620 ? 4 : 90) }, { build: embers, every: d => (d < 320 ? 7 : 60) }], act: { at: [out(0, 40)[0], 7, out(0, 40)[1]], r: 13, size: 14, reach: 62, can: () => !NOW.ride && burnAt(...WIN.AT) - burnNow() > 150, go: (g, E) => (NOW.ride = makeLie(g, E)), end: () => { NOW.ride = null; }, still: (g, sec, E) => { const q = lieAt(g, sec, E); NOW.ride = q.R; return q; } } }],
  ['path_window_heap', WIN.AT, { stone: true, of: 'path_window' }, buildHeap, 1, [0, 0], [], null, { live: liveBed, lives: [], flow: flowHeap, own: d => { const u = past(); return u > SINK + 8 ? 1e9 : u > 0 ? (d < 500 ? 8 : 30) : d < 200 ? 20 : 60; } }],
  ['path_window_wood', WIN.AT, { of: 'path_window' }, buildWood, 1, [0, 0], [], null, { live: liveWood, lives: [], own: d => (d < 260 ? 0 : 8), lamps: [{ x: LAMP.x, y: LAMP.y, z: LAMP.z, r: 84, k: 0.85, breath: 0.08, flicker: 0.1, ph: 0.3, at: () => LAMP, stop: p => p }] }],
];
export const KEYS = [KEY];
