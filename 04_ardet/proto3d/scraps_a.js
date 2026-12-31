// ЗАПИСКИ, группа A: бумага и канцелярия (scraps.js — поля вещи; scrapkit.js — чем лепить; weave/NOTES_3D_2026-12-30.md — что это и что её держит)
//   Почти всё здесь — листы, и у каждого своя рука: печать, машинка, копирка, газета, школьная тетрадь, бланк, касса, папка. Канцелярия серьёзна и не шутит.
//   Настоящие буквы — только слова из текста этой же записки и только у самой вещи (print, hand); издали — полоса той же длины, остальное — штрихи (write).
//   Лист, который держит дерево, ткань или пластик, уносит жар: его ведёт движок (paper). Лист, который держат камень, железо, вода или клей, вещь рисует сама (page): он никуда не летит.
import { C, PAPER, INK, WOOD, OLD, STONE, IRON, TIN, WHITE, T, TAU, FLAT, cl, mix, smooth, roll, sheet, write, patch, stroke, stampOn, rock, stool, cinders, pose, at, aloft, kick, sway, soot } from './scrapkit.js';
import { setType, typeWidth } from './type.js';
import { handLines } from './ink.js';

// ── ОБЩЕЕ ГРУППЫ ──
const own = (m, o = INK) => ({ ...o, id: m.id() }), flat = (x, y, up = 0) => [x, y, up], by = q => q.near && q.d < 64;
// серое без контура: размокшее, выцветшее, сырое место на земле
const haze = (m, tone) => ({ tone, code: C.GROUND, emis: 0.002, id: m.id() });
// самая высокая земля под листом: чтобы лежал сверху, а не тонул краем
const over = (q, x, z, r = 2) => Math.max(q.ground(x, z), q.ground(x - r, z), q.ground(x + r, z), q.ground(x, z - r), q.ground(x, z + r));
// лист на земле: ложится по склону, а не по уровню, и приподнят ровно настолько, чтобы земля нигде не проступила; yaw — куда верхом, r — размах; ON_ASH — поверх головешек
const ON_ASH = 0.36;
function lies(q, x, z, yaw = 0, up = 0.14, r = 3) {
  const g = q.ground, a = (g(x + r, z) - g(x - r, z)) / (2 * r), b = (g(x, z + r) - g(x, z - r)) / (2 * r), tilt = Math.atan(Math.hypot(a, b)), way = tilt > 0.01 ? Math.atan2(-a, -b) : 0; let lift = 0;
  for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) lift = Math.max(lift, g(x + u * r, z + v * r) - g(x, z) - (a * u + b * v) * r);
  return { ...pose(x, g(x, z) + lift + up, z, way, FLAT + (tilt > 0.01 ? tilt : 0), yaw - way), lies: true };
}
const tagAt = (x, z) => q => ({ p: [x, Math.max(q.ground(x, z), over(q, x + 0.8, z + 2.1, 1.3)) + 0.12, z], lies: true });
// пятно на земле двумя поясами, чтобы земля не проступала бугром: edge(k, доля) — точка от середины до края
const pool = (m, N, edge, o) => { for (let k = 0; k < N; k++) { m.tri(edge(0, 0), edge(k, 0.5), edge(k + 1, 0.5), o); m.quad(edge(k, 0.5), edge(k, 1), edge(k + 1, 1), edge(k + 1, 0.5), o); } };
const ashes = (m, q, x, z, r = 1.6, seed = 1) => { m.push().move(x, q.ground(x, z), z); cinders(m, r, seed); m.pop(); };
// слово набором: x, y — начало и низ строки
function print(m, on, q, text, face, h, x, y, { al = 'l', fit = 0, sx = 1, o = null, up = 0.045 } = {}) {
  const a = o || own(m); if (by(q)) { setType(m, on, text, a, { face, h, x, y, align: al, fit, sx, n: up }); return; }
  const w = fit || typeWidth(text, face, h, { sx }), l = al === 'c' ? x - w / 2 : al === 'r' ? x - w : x; patch(m, on, l, y + h * 0.1, l + w, y + h * 0.7, a, up);
}
// слово рукой: одной чертой, со своим наклоном и пляской
function hand(m, on, q, text, h, x, y, { w = 0.11, fit = 0, rot = 0, seed = 1, slant = 0.14, dance = 0.7, size = 0.08, o = null, up = 0.045 } = {}) {
  const a = o || own(m), L = handLines(text, h, { seed, slant, dance, size, gap: 1.3, space: 2.6 }), k = fit && L.w > fit ? fit / L.w : 1, c = Math.cos(rot), s = Math.sin(rot), P = (u, v) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k];
  if (!by(q)) { stroke(m, on, [P(0, h * 0.3), P(L.w, h * 0.3)], h * 0.3, a, up); return; } for (const l of L.lines) stroke(m, on, l.map(p => P(...p)), w, a, up);
}
// под настоящие буквы сетка листа мельче: буква идёт по самой кривизне, а крупная грань листа выгнутой бумаги её закрывала
const FINE = { nx: 4, ny: 5 };
// лист, который держит то, что не горит: вещь рисует его сама — дышит на ветру, как главный лист у движка
function page(m, q, p, look, words, draw) {
  m.push(); at(m, p); const on = sheet(m, { seed: q.seed, ...look, curl: (look.curl ?? 0.3) * (1 + (q.near && !q.calm ? (0.08 + 0.35 * q.wind) * Math.sin(q.t * 3.1 + q.seed) : 0)) });
  if (words) write(m, on, { text: q.text, near: q.near, seed: q.seed, ...words }); if (draw) draw(m, on, q); m.pop(); return on;
}
// сделано раз — и так осталось: 0 → 1 с первым E; пока рядом, помнит сама вещь, потом — номер в описи. count — сколько раз взялись, пока рядом
const count = ({ mem }) => { mem.k = (mem.k || 0) + 1; }, once = (q, a = 0, b = 0.5) => (q.got ? 1 : !q.mem.k ? 0 : q.open < 0 || q.mem.k > 1 ? 1 : smooth((q.open - a) / (b - a)));
// деревянное в огне: чернеет, садится, и остаётся зола. Рядом — на глазах, издали — уже после
const burnt = q => (!q.state && !q.ash ? 0 : !q.near ? (q.ash ? 1 : 0) : cl((q.age - 0.5) / 7));
const fire = q => { const k = burnt(q); return { gone: k >= 1, sit: 1 - 0.95 * smooth((k - 0.35) / 0.65), ink: o => (k ? { ...o, tone: o.tone * (1 - 0.88 * smooth(k * 3)) } : o) }; };
// упоры: у целой и у сгоревшей — свои
const stand = (whole, left = []) => q => (q.ash ? left : whole);
const post = (m, x, z, y1, t, o, y0 = -0.6) => m.box(x - t, y0, z - t, x + t, y1, z + t, { ...own(m, o), skip: 'd' });

// ── l3 ── рядом с вратами, открытыми всем, — такие же, ростом с ребёнка, для тебя одного. Эти закрыты; сбоку табурет: велели подождать. Листок держит один гвоздь, от двух других остались
// дыры — приказывали трижды. Створка сгорит, проход свободен, а на пороге лежит «закрыто»
const creak = q => 0.2 * kick(q, 0.03, 0.85);
const l3 = {
  r: 11, eye: q => (q.ash ? [0, 1.5, 4] : [0, 9, 0.6]), hit: 'hinge', soft: 1.1, lv: 0.05, before: 0.9, tag: q => { const a = creak(q), c = Math.cos(a), s = Math.sin(a); return { p: [-4.4 + 7.5 * c + 0.72 * s, 6.35, 0.72 * c - 7.5 * s], yaw: a }; }, tagAsh: tagAt(4.6, 4.4),
  feet: stand([[-6.4, 0, 2], [-2.3, 0, 2.4], [2.3, 0, 2.4], [6.4, 0, 2], [-12, 2.4, 2.2]], [[-6.4, 0, 2], [6.4, 0, 2]]),
  paper: {
    look: { w: 4.4, h: 5.9, curl: 0.18, ...FINE }, words: { ink: 'print', size: 0.4, lead: 0.6, top: 0.55, bottom: -1.1, left: -1.6, right: 1.6 },
    held(q) { const a = creak(q), r = -0.07 + 0.1 * kick(q, 0.1, 1.2) * Math.sin(q.open * 17) + sway(q, 0.03), u = 4.8 - 0.3 * Math.cos(r) + 2.5 * Math.sin(r), y = 11.7 - 0.3 * Math.sin(r) - 2.5 * Math.cos(r); return { p: [-4.4 + Math.cos(a) * u + 0.5 * Math.sin(a), y, 0.5 * Math.cos(a) - Math.sin(a) * u], yaw: a, pitch: 0, roll: r }; },
    ash: q => lies(q, 0.2, 5, 0.16),
    draw(m, on, q) {
      print(m, on, q, 'Закон', 'book', 0.92, 0, 1.15, { al: 'c' }); stampOn(m, on, 0.75, -1.9, 1.35, 1.35, 0.2, true); stroke(m, on, [[-1.6, -1.8], [-1.1, -1.5], [-0.9, -2.1], [-0.5, -1.6], [-0.2, -1.9]], 0.1, own(m));
      for (const [x, y, r] of [[-1.75, 2.6, 0.5], [1.8, 2.5, -0.7], ...(q.state ? [[0.3, 2.5, 0.2]] : [])]) { const a = own(m); patch(m, on, x - 0.17, y - 0.17, x + 0.17, y + 0.17, a); stroke(m, on, [[x, y], [x + 0.3 * r, y - 0.36]], 0.07, a); }
      if (!q.state) m.box(0.12, 2.32, 0.02, 0.48, 2.68, 0.4, own(m, IRON));
    },
  },
  build(m, q) {
    const F = fire(q), S = soot(STONE, q);
    for (const s of [-1, 1]) { m.push().move(s * 6.4, q.ground(s * 6.4, 0) - 0.3, 0); m.box(-1.8, -0.5, -1.8, 1.8, 1.7, 1.8, own(m, soot(T(0.36), q))); for (let k = 0; k < 4; k++) m.box(-1.4, 1.7 + k * 3.3, -1.4, 1.4, 5 + k * 3.3, 1.4, { ...own(m, { ...S, tone: S.tone * (0.88 + 0.2 * roll(k, s + 3)) }), skip: 'ud' }); m.box(-1.8, 14.9, -1.8, 1.8, 15.8, 1.8, own(m, S)); m.lathe([[0.5, 15.8], [1.15, 16.8], [0.7, 17.8], [0, 18]], 7, own(m, S)); m.pop(); }
    // кованая арка с табличкой без слов — как у больших
    for (const r of [0, 1]) { const P = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; P.push([-Math.cos(a) * 5.2, 13.4 + r * 1.1 + Math.sin(a) * 3, 0]); } m.tube(P, 0.16, 3, own(m, T(0.14))); } m.box(-1.7, 15.7, -0.2, 1.7, 17.9, 0.2, own(m, T(0.2))); m.quad([-1.3, 16.1, 0.24], [1.3, 16.1, 0.24], [1.3, 17.5, 0.24], [-1.3, 17.5, 0.24], own(m, soot(T(0.74), q)));
    m.box(-4.8, -0.8, -1.3, 4.8, q.ground(0, 0) + 0.35, 1.7, own(m, soot(T(0.5), q)));
    if (F.gone) { for (const y of [3, 12.6]) m.box(-4.7, y - 0.35, -0.1, -1.6 - 0.1 * y, y + 0.35, 0.15, own(m, T(0.1))); ashes(m, q, 0.5, -1, 2.6, 3); ashes(m, q, -12, 2.4, 1.4, 5); m.tube([[2.9, q.ground(2.9, 2.2) + 0.15, 2.2], [3.9, q.ground(3.9, 2.6) + 0.15, 2.5]], 0.12, 4, own(m, T(0.16))); return; }
    m.push().move(-4.4, 0.4, 0).rotY(creak(q)).scale(1, F.sit, 1); for (let k = 0; k < 4; k++) m.box(k * 2.2 + 0.05, 0.2, -0.3, k * 2.2 + 2.15, 13.3 + 0.35 * roll(k, 7), 0.3, own(m, F.ink(T(0.34 + 0.13 * roll(k, 2)))));
    for (const y of [2.6, 12.4]) m.box(-0.3, y - 0.35, 0.3, 7.6, y + 0.35, 0.48, own(m, T(0.12))); const R = []; for (let k = 0; k <= 8; k++) R.push([7.5 + 0.62 * Math.sin(k / 8 * TAU), 6.6 + 0.62 * Math.cos(k / 8 * TAU), 0.55]); m.tube(R, 0.12, 3, own(m, T(0.12))); m.pop();
    m.push().move(-12, q.ground(-12, 2.4), 2.4).rotY(0.3).scale(1, F.sit, 1); stool(m, 3.8, 4.4, F.ink(WOOD)); m.pop();
  },
};

// ── l12 ── комната в один кирпич высотой. Стены прямые, углов пять; с тропы видится четыре. Вчера стена шла иначе: от кирпичей остались сырые следы. Тетрадь стоит в пятом углу —
// раскрыта ровно настолько, насколько он раскрыт
const ROOM = [[-10.6, 12.4], [9.6, 12.8], [10.8, -1.2], [0.9, -7.4], [-10, -2.8]], NOOK = [0.9, -5.6], LEAF_R = Math.atan2(6.2, 9.9), LEAF_L = Math.PI - Math.atan2(4.6, 10.9);
function brickRow(m, q, [x0, z0], [x1, z1], gap, seed, trace) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3.7), a = Math.atan2(z0 - z1, x1 - x0); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; if (gap && u > gap[0] && u < gap[1]) continue; const x = mix(x0, x1, u), z = mix(z0, z1, u);
    m.push().move(x, q.ground(x, z), z).rotY(a + 0.06 * (roll(seed, i + 9) - 0.5)); if (trace) m.quad([-1.7, 0.08, 0.8], [1.7, 0.08, 0.8], [1.7, 0.08, -0.8], [-1.7, 0.08, -0.8], haze(m, 0.1)); else m.box(-1.76, -0.4, -0.85, 1.76, 1.1 + 0.12 * roll(seed, i + 5), 0.85, { ...own(m, soot(T(0.32 + 0.2 * roll(seed, i)), q)), skip: 'd' }); m.pop(); }
}
const l12 = {
  r: 8, eye: [0.9, 2.6, -4.6], hit: 'string', soft: 4, lv: 0.012, before: 0.85, tag: tagAt(5, 0.6), tagAsh: tagAt(5, 0.6),
  build(m, q) {
    ROOM.forEach((p, i) => brickRow(m, q, p, ROOM[(i + 1) % 5], i ? null : [0.4, 0.66], i + 3)); brickRow(m, q, ROOM[4], ROOM[2], null, 9, true);
    const turn = q.open < 0 ? 0 : smooth(q.open / 0.6) - smooth((q.open - 3.1) / 0.7), leaf = (a, d, w = 3.7, h = 5.2) => { m.push().rotY(-a).move(1.9 * (d || 1), 2.65, 0); const on = sheet(m, { w, h, curl: 0.1, nx: 2, ny: 2 }); return on; };
    m.push().move(NOOK[0], over(q, ...NOOK, 1.5) + 0.1, NOOK[1]).rotX(-0.17);
    for (const [a, s] of [[LEAF_R, 1], [LEAF_L - Math.PI, -1]]) { m.push().rotY(-a).box(Math.min(0, s * 3.95), 0, -0.26, Math.max(0, s * 3.95), 5.45, -0.1, own(m, T(0.14))).pop(); leaf(a, s); m.pop(); }
    const on = leaf(mix(LEAF_R + 0.05, LEAF_L - 0.05, turn)); let y = 1.75; for (const s of ['Углов', 'в комнате', 'пять.']) { hand(m, on, q, s, 0.6, -1.45, y, { seed: y * 7, w: 0.11, fit: 2.95 }); y -= 0.88; }
    write(m, on, { text: q.text.split('пять.')[1] || '', ink: 'hand', near: q.near, size: 0.4, lead: 0.56, top: -0.75, bottom: -2.35, left: -1.35, right: 1.55, seed: 5 }); m.pop(); m.pop();
  },
};

// ── l21 ── столик с доской, на клетках бусины вместо фигур, партия брошена посередине. Один стул придвинут — на него так и не сели; другой отодвинут. Протокол лежит под низкой
const TOP = 10, CELL = 1.02, SQ = (c, r) => [-5.4 + (c + 0.5) * CELL, (r - 3.5) * CELL], SIDE_A = [[0, 0], [0, 2], [0, 5], [0, 7], [1, 1], [1, 4], [1, 6], [2, 2], [2, 6]], SIDE_B = [[7, 1], [7, 3], [7, 6], [7, 7], [6, 0], [6, 2], [6, 5], [5, 3], [5, 6]], MOVES = [[3, 5], [4, 4], [3, 3], [2, 4]];
const STRING = Array.from({ length: 13 }, (_, k) => { const u = k / 12; return u < 0.72 ? [3.2 + 4.6 * u / 0.72, 0, -1.2 + 0.9 * Math.sin(u * 5)] : [7.9 + 0.1 * (u - 0.72), -(u - 0.72) * 13, -0.4]; });
const bead = (m, q, x, y, z, o, r = 0.46) => { m.push().move(x, y, z); if (q.near) m.lathe([[r * 0.6, -r * 0.8], [r, -r * 0.1], [r * 0.82, r * 0.6], [0, r]], 7, { ...own(m, o), smooth: true }); else m.box(-r * 0.8, -r, -r * 0.8, r * 0.8, r * 0.7, r * 0.8, { ...own(m, o), skip: 'db' }); m.pop(); };
function chair(m, o, w = 5.8, h = 6.4, b = 13.4) { const s = w / 2; post(m, -s + 0.4, s - 0.4, h, 0.34, o); post(m, s - 0.4, s - 0.4, h, 0.34, o); post(m, -s + 0.4, -s + 0.4, b, 0.34, o); post(m, s - 0.4, -s + 0.4, b, 0.34, o); m.box(-s, h - 0.5, -s, s, h + 0.2, s, own(m, o)); for (const y of [b - 2, b - 4.6]) m.box(-s + 0.6, y, -s + 0.2, s - 0.6, y + 1.5, -s + 0.6, own(m, o)); }
const l21 = {
  r: 10, eye: q => (q.ash ? [0, 1, 1] : [0, 10, 0]), hit: 'shell', soft: 1.4, lv: 0.04, before: 0.75, onOpen: count, tag: { p: [6.6, 9.5, 5.4] }, tagAsh: tagAt(9, 5), feet: stand([[-3.4, 0, 4.6], [4, 0, 4.6], [-8.6, 0.4, 3], [14.4, -1.6, 3]]),
  paper: { look: { w: 3.9, h: 5.2, curl: 0.16, ...FINE }, words: { ink: 'hand', size: 0.36, lead: 0.5, top: 0, bottom: -2.3, left: -1.55, right: 1.6 }, held: pose(5.6, TOP + 0.5, 0.9, -0.12, FLAT), ash: q => lies(q, 6.2, 2.2, -0.2, ON_ASH), draw(m, on, q) { hand(m, on, q, 'Партия №7', 0.66, -1.6, 0.72, { fit: 3.3, seed: 7 }); stroke(m, on, [[-1.6, 0.46], [1.6, 0.5]], 0.07, own(m)); } },
  build(m, q) {
    const F = fire(q), g = (x, z) => (F.gone ? q.ground(x, z) + 0.05 : TOP * F.sit), WH = T(F.gone ? 0.7 : 0.9), BK = T(F.gone ? 0.24 : 0.1);
    if (F.gone) { ashes(m, q, 0, 0, 5, 3); ashes(m, q, -8.5, 0.4, 2, 8); ashes(m, q, 14.4, -1.6, 2, 12); } else {
      m.push().scale(1, F.sit, 1); m.box(-6.4, TOP - 0.7, -5.2, 8.2, TOP, 5.2, own(m, F.ink(WOOD))); for (const [x, z] of [[-5.6, -4.4], [7.4, -4.4], [7.4, 4.4], [-5.6, 4.4]]) post(m, x, z, TOP - 0.7, 0.45, F.ink(OLD)); m.push().move(-8.5, 0, 0.4).rotY(Math.PI / 2); chair(m, F.ink(OLD)); m.pop(); m.push().move(14.4, q.ground(14.4, -1.6), -1.6).rotY(-2.1); chair(m, F.ink(OLD)); m.pop();
      const a = own(m, F.ink(T(0.92))), b = own(m, T(0.04)), on = (x, z, y = 0.05) => [x, TOP + y, z], sq = (x0, z0, x1, z1, o, y) => m.quad(on(x0, z1, y), on(x1, z1, y), on(x1, z0, y), on(x0, z0, y), o); sq(-5.6, -4.3, -5.2 + 8 * CELL, 4.3, a, 0.04); for (let c = 0; c < 8; c++) for (let r = 0; r < 8; r++) if ((c + r) % 2) { const [x, z] = SQ(c, r); sq(x - CELL / 2, z - CELL / 2, x + CELL / 2, z + CELL / 2, b, 0.07); } m.pop(); }
    const put = ([c, r], o, hop = 0) => { const [x, z] = SQ(c, r); bead(m, q, x, g(x, z) + 0.48 + hop, z, o); }; for (const s of SIDE_A) put(s, WH); for (const s of SIDE_B) put(s, BK);
    // ход: одна бусина скатилась на соседнюю клетку и там осталась
    const k = q.mem.k || 0, u = q.open < 0 ? 1 : smooth(q.open / 0.55), A = MOVES[(k + 3) % 4], B = MOVES[k % 4]; put(k ? [mix(A[0], B[0], u), mix(A[1], B[1], u)] : B, WH, 0.35 * Math.sin(Math.PI * u));
    if (q.near) for (const [i, [x, y, z]] of STRING.entries()) bead(m, q, x, F.gone ? q.ground(x, z) + 0.4 : TOP * F.sit + 0.75 + y, F.gone ? z + 1.4 + 0.2 * y : z, i % 3 ? WH : BK, 0.34); else if (!F.gone) m.tube(STRING.filter((_, i) => i % 3 === 0).map(([x, y, z]) => [x, TOP + 0.75 + y, z]), 0.3, 4, own(m, WH));
  },
};

// ── l37 ── гора скрепок по колено; план выполнен. Наверху один лист — без скрепки: бумаг к скреплению не поступало
const HEAP = [[0, 7.4], [1.2, 7], [2.8, 6], [5.4, 3.7], [7.6, 1.3], [8.8, -0.5]], LUMP = [[0, 4.7], [1.4, 4.5], [3.6, 3.6], [6.2, 2.1], [8, 0.7], [8.8, -0.5]];
const CLIP = [[-0.2, -0.46], [-0.2, 0.34], [-0.06, 0.5], [0.12, 0.5], [0.26, 0.34], [0.26, -0.32], [0.14, -0.44], [0.02, -0.44], [-0.07, -0.32], [-0.07, 0.24]], CLIP_FAR = [[-0.2, -0.46], [-0.2, 0.46], [0.24, 0.46], [0.24, -0.3]];
const slopeAt = (H, r) => { let i = 0; while (i < H.length - 2 && r > H[i + 1][0]) i++; const [a, y0] = H[i], [b, y1] = H[i + 1]; return [y0 + (y1 - y0) * (r - a) / (b - a), Math.atan2(y0 - y1, b - a)]; };
function clip(m, q, H, A, r, rot, o, k = 2.3, up = 0.16, tip = 0) { const [h, s] = slopeAt(H, r); m.push().rotY(A).move(0, h + up, r).rotX(FLAT + s + tip).rotZ(rot).scale(k); stroke(m, flat, q.near ? CLIP : CLIP_FAR, 0.07, own(m, o), 0); m.pop(); }
const l37 = {
  r: 9, eye: [0, 6, 1.5], hit: 'chain', soft: 2.2, lv: 0.03, before: 0.8, tag: tagAt(9.8, 5), tagAsh: tagAt(9.8, 5), feet: [[0, 0, 7]],
  paper: { look: { w: 4.8, h: 6.4, curl: 0.2, ...FINE }, held: pose(0.2, 9.3, 0.9, 0.12, -0.66, 0.05), ash: pose(0.3, 6.4, 1, -0.1, -0.9),
    // машинный столбец: строки ровные до знака, поля одинаковые — человек так не печатает
    words: { size: 0.38, lead: 0.5, top: 1.05, bottom: -2.5, left: -1.9, right: 1.9 }, draw(m, on, q) { print(m, on, q, 'Рапорт', 'type', 0.7, 0, 1.75, { al: 'c' }); } },
  build(m, q) {
    const k = smooth(burnt(q)), H = HEAP.map((p, i) => p.map((v, j) => mix(v, LUMP[i][j], k))), n = q.near ? 66 : 40; m.push().move(0, q.ground(0, 0), 0); m.lathe([...H].reverse(), 11, k > 0.5 ? { ...own(m, T(0.1)), smooth: true } : haze(m, 0.05));
    // россыпью, витком от вершины: дыр в горе нет; каждая — со своим контуром. В огне оседают в ком: три из пяти тонут совсем
    for (let i = 0; i < n; i++) { if (i % 5 < 3 && k > 0.2 + 0.7 * roll(45, i)) continue; const r = 0.7 + 7.7 * Math.sqrt((i + 0.5) / n); clip(m, q, H, i * 2.4 + 0.5 * roll(37, i), r, roll(39, i) * TAU, k > 0.5 ? T(0.42) : i % 4 ? PAPER : T(0.7), 2.1 + 0.7 * roll(40, i), mix(0.14 + 0.3 * roll(41, i), 0.02 - 0.16 * roll(41, i), k), mix(0.7, 0.24, k) * (roll(42, i) - 0.5)); }
    if (k < 0.5) { // ручеёк: каждая скрепка съезжает на место следующей, и гора та же
      const go = q.open < 0 ? 0 : 3 * smooth(q.open / 0.9), N = 9; for (let i = 0; i < N; i++) { const u = ((i + go) % N) / N; clip(m, q, H, 0.55 + 0.1 * Math.sin(u * 5), 1.8 + 6.8 * u, 0.4 + 1.3 * i + go, PAPER, 2.4, 0.5); }
      for (let i = 0; i < 7; i++) { const A = roll(42, i) * TAU, d = 9.4 + 2.6 * roll(43, i), x = Math.sin(A) * d, z = Math.cos(A) * d; m.push().move(x, q.ground(x, z) - q.ground(0, 0) + 0.12, z).rotX(FLAT).rotZ(roll(44, i) * TAU).scale(2.2); stroke(m, flat, q.near ? CLIP : CLIP_FAR, 0.07, own(m, PAPER), 0); m.pop(); } }
    m.pop();
  },
};

// ── l40 ── унитаз на свалке; крышку закрыли и придавили тетрадью. Записано дословно: на обе страницы, до последней строчки. Приподнимается сама
const lidUp = q => (burnt(q) ? 0 : 0.46 * kick(q, 0, 0.5) + 0.16 * kick(q, 0.55, 0.88)), LID = [0, 6.7, -2.9];
const l40 = {
  r: 7, eye: [0, 7, 0.4], hit: 'plank', soft: 1.6, lv: 0.05, before: 0.95, tag: { p: [2.7, 5.2, 3.1], yaw: 0.5, string: 0.8 }, tagAsh: tagAt(5, 4.4), feet: [[0, 0.4, 4]],
  paper: { look: { w: 6.8, h: 4.7, curl: 0.12, fold: -0.2, nx: 4 }, held(q) { const a = lidUp(q), y = 0.6, z = 3.5; return { p: [0.1, LID[1] + y * Math.cos(a) + z * Math.sin(a), LID[2] + z * Math.cos(a) - y * Math.sin(a)], yaw: -0.1, pitch: FLAT - a, roll: 0 }; }, ash: pose(0.1, 6.5, 0.7, 0.14, FLAT),
    words: { ink: 'hand', size: 0.36, lead: 0.5, top: 1.8, bottom: -2.05, left: -2.95, right: -0.35 },
    draw(m, on, q) { write(m, on, { text: q.text.split('\n').slice(2).join('\n'), ink: 'hand', near: q.near, size: 0.36, lead: 0.5, top: 1.8, bottom: -2.05, left: 0.75, right: 3.05, seed: 4 }); const a = own(m); stroke(m, on, [[0, -2.2], [0, 2.2]], 0.07, a); stroke(m, on, [[0.55, -2.2], [0.55, 2.2]], 0.05, a); if (!q.state) { m.push().move(...on(1.2, -1.2, 0.22)).rotZ(0.42); m.tube([[-1.9, 0, 0], [1.6, 0, 0]], 0.15, 5, own(m, T(0.1))); m.tube([[1.6, 0, 0], [2.1, 0, 0]], u => 0.15 * (1 - u) + 0.02, 5, own(m, T(0.8))); m.pop(); } } },
  build(m, q) {
    const W = soot(WHITE, q), F = fire(q); m.push().move(0, q.ground(0, 0) - 0.1, 0.6); m.lathe([[2.5, -0.3], [2.3, 0.6], [1.6, 2], [1.75, 3.2], [3, 5.2], [3.3, 6.2]], 14, { ...own(m, W), sz: 1.28, smooth: true }); m.poly(m.ring(14, 5.6, 2.7, 2.7 * 1.28), own(m)); { const a = own(m, W); for (let k = 0; k < 14; k++) { const R = (j, r) => [Math.sin(j / 14 * TAU) * r, 6.2, Math.cos(j / 14 * TAU) * r * 1.28]; m.quad(R(k, 3.3), R(k + 1, 3.3), R(k + 1, 2.4), R(k, 2.4), a); } } m.pop();
    m.box(-1.5, 0, -5, 1.5, 6.2, -2.6, own(m, W)); m.box(-3.4, 6.2, -5.7, 3.4, 11.9, -3.3, own(m, W)); m.box(-3.7, 11.9, -5.9, 3.7, 12.6, -3.1, own(m, W)); m.lathe([[0.55, 12.6], [0.5, 13.2], [0, 13.3]], 7, own(m, soot(TIN, q)));
    if (F.gone) return; m.push().move(...LID).rotX(-lidUp(q)).move(0, -0.45, 3.5); m.lathe([[3.45, 0], [3.5, 0.3], [3.2, 0.62], [0, 0.66]], 14, { ...own(m, F.ink(T(0.16))), sz: 1.26 }); m.pop(); m.lathe([[3.4, 6.2], [3.4, 6.5]], 14, { ...own(m, F.ink(T(0.3))), sz: 1.26 });
  },
};

// ── l41 ── тест на половине листа, под кнопкой. Галочку в обоих квадратиках стирали и ставили снова. Поднимет ветром — с оборота третий, пустой
const box = (m, on, x, y, s, a, up) => stroke(m, on, [[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s], [x - s, y - s]], 0.1, a, up), tick = (m, on, x, y, s, w, a) => stroke(m, on, [[x - s * 0.8, y + s * 0.1], [x - s * 0.1, y - s * 0.7], [x + s * 1.2, y + s * 1.3]], w, a, 0.05);
const l41 = {
  r: 6, eye: q => (q.ash ? [0.6, 1, 4] : [0, 8.6, 0.6]), hit: 'string', soft: 3, lv: 0.015, before: 1, tag: { p: [0.5, 5.7, 0.7], yaw: 0.2, string: 0.9 }, tagAsh: tagAt(4.6, 4.8), feet: stand([[0, 0, 0.9]]),
  paper: { look: { w: 5.8, h: 4.2, curl: 0.2, torn: 'b' }, words: { size: 0.4, lead: 0.6, top: 0.85, bottom: 0.2, left: -2.4, right: 2.5 },
    held(q) { const a = -2.75 * (smooth((q.open < 0 ? 0 : q.open) / 0.4) - smooth((Math.max(0, q.open) - 0.95) / 0.35)) - 0.05 + sway(q, 0.05), h = 1.9; return pose(0.1, 10.9 - h * Math.cos(a), 0.95 - h * Math.sin(a), 0, a, 0.03); }, ash: q => lies(q, 0.6, 4.5, -0.24),
    draw(m, on, q) { const a = own(m); print(m, on, q, 'Тест', 'type', 0.62, -2.4, 1.3); for (const [x, s] of [[-2.05, 'да'], [0.3, 'нет']]) { box(m, on, x, -0.9, 0.5, a); for (const [dx, dy] of [[-0.2, -0.16], [-0.14, 0.02]]) tick(m, on, x + dx, -0.95 + dy, 0.42, 0.05, a); tick(m, on, x + 0.08, -0.85, 0.6, 0.2, a); print(m, on, q, s, 'type', 0.6, x + 0.8, -1.15); }
      box(m, on, 0, 0.1, 0.62, own(m), -0.05); if (!q.state) m.push().move(0, 1.85, 0.03).rotX(Math.PI / 2).lathe([[0.34, 0], [0.28, 0.14], [0, 0.18]], 7, own(m)).pop(); else patch(m, on, -0.1, 1.8, 0.1, 2, a); } },
  build(m, q) { const F = fire(q); if (F.gone) { ashes(m, q, 0, 0, 1.3, 4); return; } m.push().rotZ(0.03).scale(1, F.sit, 1); m.taper(-0.75, -0.75, 0.75, 0.75, -1.2, -0.6, -0.6, 0.6, 0.6, 12.4, own(m, F.ink(WOOD))); m.pop(); },
};

// ── l45 ── скала с флажком: её и присоединили. Указ прижат ею. Вокруг мокро, а дальше по земле — две черты: докуда лёд доходил раньше
const SHORE = (q, A, r, up) => { const d = r * (1 + 0.09 * Math.sin(2 * A + 1.1) + 0.07 * Math.sin(3 * A + 2.4) + 0.03 * Math.sin(7 * A)), x = -0.4 + Math.sin(A) * d * 1.2, z = 1 + Math.cos(A) * d; return [x, q.ground(x, z) + up, z]; };
const l45 = {
  r: 11, eye: [0, 3, 3], hit: 'string', soft: 3.4, lv: 0.025, before: 0.8, tag: tagAt(6.4, 7.6), tagAsh: tagAt(6.4, 7.6), feet: [[-0.8, -2, 5.2]],
  build(m, q) {
    const N = 26, P = (k, r, up) => SHORE(q, k / N * TAU, r, up), wet = { tone: 0.03, code: C.GROUND, emis: 0, id: m.id() };
    pool(m, N, (k, u) => P(k, 9.4 * u, 0.12), wet); for (const r of [11.4, 13.8]) { const a = own(m, PAPER); for (let k = 0; k < N; k++) m.quad(P(k, r, 0.12), P(k + 1, r, 0.12), P(k + 1, r + 0.11, 0.12), P(k, r + 0.11, 0.12), a); }
    m.push().move(-0.8, q.ground(-0.8, -2) - 0.4, -2); rock(m, 5.6, 6, 4, soot(T(0.62), q)); m.pop();
    // флажок висит тряпкой; дёрнуло — развернулся, и обвис снова
    const top = 15, F = fire(q); m.tube([[-1.4, 4.6, -2], [-1.1, top, -1.9]], 0.16, 5, own(m, T(0.12))); if (!F.gone) { const k = kick(q, 0, 0.78), b = own(m, F.ink(T(0.6))), S = (i, j) => { const fly = [1.3 * i, -1.6 * j, 0.32 * Math.sin(i * 1.4 - q.t * 11) * i * 0.5], sag = [0.1 + [0, 0.5, 0.95, 1.25, 1.35][i] - 0.12 * j, -1.6 * j - [0, 0.75, 1.7, 2.75, 3.6][i] * (1 - 0.1 * j), [0, 0.45, -0.3, 0.4, -0.15][i]]; return [-1.1 + mix(sag[0], fly[0], k), top - 0.2 + mix(sag[1], fly[1], k), -1.9 + mix(sag[2], fly[2], k)]; }; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) m.quad(S(i, j + 1), S(i + 1, j + 1), S(i + 1, j), S(i, j), b); }
    page(m, q, lies(q, 0.8, 5.9, -0.1, 0.24, 3.2), { w: 5, h: 6.8, curl: 0.14, ...FINE }, { ink: 'print', size: 0.42, lead: 0.62, top: 0.3, bottom: -1.4, left: -1.8, right: 1.8 }, (m2, on) => { const a = own(m2); for (const [d, w] of [[0.24, 0.12], [0.46, 0.06]]) stroke(m2, on, [[-2.5 + d, -3.4 + d], [2.5 - d, -3.4 + d], [2.5 - d, 3.4 - d], [-2.5 + d, 3.4 - d], [-2.5 + d, -3.4 + d]], w, a); print(m2, on, q, 'Указ', 'book', 1.05, 0, 0.95, { al: 'c' }); stampOn(m2, on, 1.1, -2, 1.4, 1.4, 0.1, true); stroke(m2, on, [[-1.7, -2], [-1.2, -1.6], [-1, -2.3], [-0.6, -1.7], [-0.4, -2.2], [0, -1.9]], 0.1, a); });
  },
};

// ── l51 ── каталог на пюпитре: перелистан до последней страницы, и она пустая. Кто перелистывал — остался отпечаток, ещё мокрый
const DESK = [0, 13, 0], DA = FLAT + 0.62, onDesk = (x, y, z) => [DESK[0] + x, DESK[1] + y * Math.cos(DA) - z * Math.sin(DA), DESK[2] + y * Math.sin(DA) + z * Math.cos(DA)];
function thumb(m, on, q, x, y) {
  const dry = haze(m, 0.3), wet = own(m), run = once(q, 0.05, 0.6), drop = once(q, 0.4, 1.1), L = r => { const P = []; for (let k = 0; k <= 9; k++) { const A = mix(-2.5 + 0.2 * r, 2.4, k / 9); P.push([x + Math.sin(A) * r * 0.76 + 0.1 * r, y + Math.cos(A) * r]); } return P; };
  const R = q.near ? [0.22, 0.47, 0.72, 0.97, 1.22] : [0.5, 0.95]; R.forEach((r, i) => stroke(m, on, L(r), q.near ? 0.13 : 0.3, run * R.length > i + 0.5 ? wet : dry, 0.04)); if (q.near) for (const k of [0, 1, 2]) stroke(m, on, [[x - 0.8, y - 0.68 - k * 0.23], [x, y - 0.48 - k * 0.27], [x + 0.92, y - 0.74 - k * 0.23]], 0.12, run > 0.9 ? wet : dry, 0.04);
  if (drop > 0) { stroke(m, on, [[x + 0.1, y - 1.05], [x + 0.13, y - 1.1 - 0.95 * drop]], 0.13, wet, 0.05); patch(m, on, x, y - 1.32 - 0.95 * drop, x + 0.27, y - 1.02 - 0.95 * drop, wet, 0.05); }
}
const l51 = {
  r: 9, eye: q => (q.ash ? [0, 1, 2] : [0, 13, 0]), hit: 'string', soft: 4, lv: 0.012, before: 0.9, onOpen: count, tag: { p: [4.7, 10.3, 3.2] }, tagAsh: tagAt(6.4, 4.6), feet: stand([[0, 0, 2.6]], [[-3, 1.4, 2.4]]),
  paper: { look: { w: 4.5, h: 6, curl: 0.2 }, words: null, held: { p: onDesk(2.45, 0.1, 0.55), yaw: 0, pitch: DA, roll: 0 }, ash: q => lies(q, 3.6, 3.8, 0.3), draw(m, on, q) { thumb(m, on, q, 0.55, -0.55); } },
  build(m, q) {
    const F = fire(q), left = (on, w) => { const a = own(m); for (let k = 0; k < (q.near ? 9 : 5); k++) { const y = 2.2 - k * (q.near ? 0.52 : 0.95); stroke(m, on, [[-w, y], [-w + 0.7, y]], 0.16, a); stroke(m, on, [[-w + 1, y], [-w + 1 + 1.6 * (0.5 + 0.5 * roll(51, k)), y]], 0.16, a); stroke(m, on, [[w - 0.6, y], [w, y]], 0.16, a); } };
    if (F.gone) { ashes(m, q, 0, -1, 2.4, 6); m.push().move(-3, over(q, -3, 1.4, 2), 1.4).rotY(0.25); m.box(-2.4, 0, -3.1, 2.4, 0.2, 3.1, own(m, T(0.08))); m.box(-2.25, 0.2, -2.95, 2.25, 1.5, 2.95, own(m, PAPER)); for (const y of [0.55, 0.9, 1.2]) m.box(-2.27, y, 2.9, 2.27, y + 0.06, 2.97, own(m)); m.push().move(0, 1.53, 0).rotX(FLAT); left((x, y, up = 0.04) => [x, y, up], 1.7); m.pop(); m.pop(); return; }
    m.push().scale(1, F.sit, 1); m.box(-0.9, 0, -1.6, 0.9, 12, 0.2, own(m, F.ink(WOOD))); m.box(-3.6, -0.6, -1.5, 3.6, 0.9, 0.1, own(m, F.ink(OLD))); m.box(-0.8, -0.6, -4, 0.8, 0.9, 2.8, own(m, F.ink(OLD)));
    m.push().move(...DESK).rotX(DA); m.box(-5.4, -3.6, -0.7, 5.4, 3.7, 0, own(m, F.ink(WOOD))); m.box(-5.4, -4, -0.7, 5.4, -3.5, 0.9, own(m, F.ink(OLD)));
    m.box(-4.95, -3.2, 0, 4.95, 3.3, 0.16, own(m, T(0.1))); m.box(-4.75, -3, 0.16, 0, 3.1, 1.35, own(m, PAPER)); for (const z of [0.45, 0.75, 1.05]) m.box(-4.78, -3.03, z, -0.05, 3.1, z + 0.06, { ...own(m), skip: 'ufb' }); m.push().move(-2.38, 0.05, 1.38); left(flat, 1.8); m.pop();
    for (const [x, z] of [[-2.4, 1.5], [2.5, 0.62]]) m.tube([[x - 0.5, -3.7, 0.9], [x - 0.5, -3.5, z + 0.5], [x - 0.3, -2.3, z + 0.12], [x + 0.3, -2.3, z + 0.12], [x + 0.5, -3.5, z + 0.5], [x + 0.5, -3.7, 0.9]], 0.1, 3, own(m, T(0.16))); m.pop(); m.pop();
  },
};

// ── l53 ── вырезка в луже: заголовок цел, остальное прочла вода. Толкнёшь — повернётся и встанет по-новому. Высохла лужа — вырезка присохла
const HEADLINE = ['THE SOCIAL RESPONSIBILITY', 'OF BUSINESS IS TO', 'INCREASE ITS PROFITS'];
const l53 = {
  r: 9, eye: [0, 0.6, 0.4], hit: 'clay', soft: 2.2, lv: 0.03, before: 0.95, onOpen: count, tag: tagAt(9.4, 5), tagAsh: tagAt(9.4, 5),
  build(m, q) {
    const N = 26, R = (k, d, up = 0.09, even = false) => { const A = k / N * TAU, e = even ? d : d * (1 + 0.1 * Math.sin(2 * A + 0.7) + 0.08 * Math.sin(3 * A + 2) + 0.03 * Math.sin(6 * A)), x = Math.sin(A) * e * (even ? 1.12 : 1.3), z = Math.cos(A) * e; return [x, q.ground(x, z) + up, z]; }, w = q.ash ? haze(m, 0.36) : { tone: 0.3, code: C.WATER, emis: 0, id: m.id() };
    pool(m, N, (k, u) => R(k, 8 * u, 0.1), w);
    if (q.ash) { const a = own(m); for (let k = 0; k < 7; k++) { const A = k * 0.9 + roll(53, k), P = [4.4, 5.6, 6.9].map((d, i) => { const x = Math.sin(A + 0.16 * (i % 2)) * d * 1.2, z = Math.cos(A + 0.16 * (i % 2)) * d; return [x, q.ground(x, z) + 0.14, z]; }); m.tube(P, 0.07, 3, a); } }
    else if (q.open >= 0 && q.open < 1.7) for (const [t0, a] of [[0.05, own(m, PAPER)], [0.4, own(m, PAPER)]]) { const u = (q.open - t0) / 1.25; if (u > 0 && u < 1) for (let k = 0; k < N; k++) m.quad(...[[k, 0], [k + 1, 0], [k + 1, 1], [k, 1]].map(([j, e]) => R(j, 4 + 2.9 * u + e * (0.03 + 0.15 * (1 - u)), 0.12, true)), a); }
    const k = q.mem.k || 0, a = 0.13 + 0.62 * (q.ash ? 0 : q.open < 0 ? k : k - 1 + smooth(q.open / 1.5)) + (q.ash ? 0 : sway(q, 0.02));
    page(m, q, lies(q, 0, 0.2, a, 0.22, 5), { w: 9, h: 7.8, curl: q.ash ? 0.7 : 0.03, torn: 'b', nx: 5 }, null, (m2, on) => {
      const c = own(m2); stroke(m2, on, [[-3.9, 3.05], [3.8, 3.05]], 0.07, c); stroke(m2, on, [[-3.9, 0.55], [3.8, 0.55]], 0.09, c); HEADLINE.forEach((s, i) => print(m2, on, q, s, 'poster', 0.62, -3.85, 2.3 - i * 0.78, { fit: i ? 0 : 7.6 }));
      const rows = q.near ? 7 : 3, lead = q.near ? 0.5 : 1.1; for (let g = 0; g < 3; g++) { const x0 = -3.85 + g * 2.65, x1 = x0 + 2.35; if (q.near) write(m2, on, { text: q.text, ink: 'print', size: 0.3, lead: 0.42, top: 0.2, bottom: -9, max: 1 + (g !== 1), left: x0, right: x1 }); // верхние строки ещё держатся, ниже — каша
        for (let i = q.near ? 1 : 0; i < rows; i++) { const t = i / rows, b = haze(m2, 0.2 + 0.4 * t), yy = 0.2 - i * lead - 0.2 * roll(g, i), l = x0 + 0.5 * t * roll(i, g), r = x1 - 0.7 * roll(g + 5, i) * t, H = 0.1 + 0.2 * t; m2.poly([on(l, yy - H, 0.04), on(mix(l, r, 0.5), yy - H * (1 + roll(i, 3)), 0.04), on(r, yy - H * 0.6, 0.04), on(r + 0.1, yy + H * 0.7, 0.04), on(mix(l, r, 0.4), yy + H * (0.6 + roll(i, 4)), 0.04), on(l - 0.05, yy + H, 0.04)], b); } }
      if (q.near) for (const [x, z, r] of [[-1.3, -2.6, 0.9], [2.4, -1.9, 0.7], [0.6, -3.1, 0.6]]) m2.poly(Array.from({ length: 9 }, (_, j) => { const A = -j / 9 * TAU, e = r * (0.75 + 0.4 * roll(x, j)); return on(x + Math.sin(A) * e, Math.max(-3.5, z + Math.cos(A) * e), 0.05); }).reverse(), haze(m2, 0.3)); });
  },
};

// ── l68 ── каталожный ящик, вынутый из шкафа. Карточек в нём сорок семь: сорок шесть лежат, одна стоит
const l68 = {
  r: 9, eye: [0, 4, 0], hit: 'shell', soft: 1.8, lv: 0.035, before: 1, tag: { p: [6.5, 4.9, 5.55], yaw: 0.5, string: 0.6 }, tagAsh: tagAt(7.4, 5), feet: stand([[2, 3.6, 3.9], [-1.6, -3, 3.9]]),
  build(m, q) {
    const F = fire(q), O = q.open, fan = i => (O < 0 || O > 1 ? 0.5 : O < 0.14 ? mix(0.5, -0.1, O / 0.14) : mix(-0.1, 0.5, smooth((O - 0.2 - 0.55 * (1 - i / 22)) / 0.13))); m.push().rotY(0.5).move(0, over(q, 0, 0, 5) - (F.gone ? 0.6 : 0), 0);
    if (!F.gone) { m.push().scale(1, F.sit, 1); m.box(-3.3, 0, -7.6, 3.3, 0.4, 7.2, own(m, F.ink(OLD))); for (const s of [-1, 1]) m.box(s * 3.1 - 0.2, 0, -7.6, s * 3.1 + 0.2, 3.5, 7.2, own(m, F.ink(WOOD))); m.box(-3.3, 0, -7.9, 3.3, 3.5, -7.5, own(m, F.ink(WOOD))); m.box(-3.6, -0.1, 7.1, 3.6, 5, 7.7, own(m, F.ink(WOOD)));
      m.box(-1.8, 2.7, 7.7, 1.8, 4.3, 7.85, own(m, T(0.2))); m.quad([-1.5, 2.95, 7.9], [1.5, 2.95, 7.9], [1.5, 4.05, 7.9], [-1.5, 4.05, 7.9], own(m, PAPER)); m.tube([[-0.7, 1.9, 7.7], [-0.6, 1.3, 8.3], [0.6, 1.3, 8.3], [0.7, 1.9, 7.7]], 0.15, 4, own(m, T(0.14))); m.pop(); }
    else { ashes(m, { ground: () => 0.5 }, 2.6, 4, 2, 4); ashes(m, { ground: () => 0.5 }, -2.8, -4, 2, 9); }
    m.tube([[0, 0.9, -8.2], [0, 0.9, 8.1]], 0.16, 5, own(m, T(0.2))); m.push().move(0, 0.9, 8.1).lathe([[0.01, -0.4], [0.45, -0.2], [0.45, 0.2], [0.01, 0.4]], 6, own(m, T(0.3))).pop();
    const card = (z, a, y0) => { const y1 = y0 + 3.9 * Math.cos(a), z1 = z + 3.9 * Math.sin(a); const o = own(m, PAPER); m.quad([-2.7, y0, z], [2.7, y0, z], [2.7, y1, z1], [-2.7, y1, z1], o); m.quad([-2.7, y1, z1], [2.7, y1, z1], [2.7, y1, z1 - 0.17], [-2.7, y1, z1 - 0.17], o); }, step = q.near ? 1 : 3, low = F.gone ? 0.75 : 0.5;
    for (let i = 0; i < 23; i += step) { card(0.75 + i * 0.205, F.gone ? 1.2 : fan(i), low); card(-0.75 - i * 0.205, F.gone ? -1.2 : -0.5, low); }
    page(m, q, pose(0, 4.4 + (F.gone ? 0.3 : 0), 0, 0, -0.03), { w: 5.4, h: 4.3, curl: 0.05, nx: 3, ny: 3 }, { size: 0.32, lead: 0.42, top: 0.55, bottom: -1.7, left: -2.35, right: 2.4 }, (m2, on) => { print(m2, on, q, '47', 'type', 0.95, -2.35, 0.95); stroke(m2, on, [[-0.5, 1.2], [2.35, 1.2]], 0.07, own(m2)); }); m.pop();
  },
};

// ── l73 ── пять копий одного листа на верёвке: на первой печать и подпись, на каждой следующей хуже, последняя — каша, но в рамке. Держат прищепки
const COPIES = [-13.6, -6.8, 0, 6.8, 13.6], lineY = x => 13 - 1.7 * (1 - (x / 19) ** 2);
const copyHeld = (q, i) => { const x = COPIES[i], a = q.ash ? 0 : 0.12 * Math.sin(q.t * 1.8 + x * 0.3) * (q.near && !q.calm ? 0.6 + 2 * q.wind : 0.3) + 0.55 * kick(q, 0.09 * i, 0.75 + 0.09 * i); return pose(x, lineY(x) - 3.25 * Math.cos(a), 3.25 * Math.sin(a), 0, -a); };
const copyAsh = (q, i) => lies(q, COPIES[i] * 0.86, 1.6 + 0.9 * roll(i, 4), 0.3 * (roll(i, 3) - 0.5), 0.14 + 0.02 * i);
function copy(m, on, q, i) {
  const a = own(m), bad = i / 4, F = 0.1 + 0.05 * i, skew = [0, 0.012, -0.03, 0.05, 0.02][i], tilt = (x, y) => [x + y * skew, y - x * skew], lean = Object.assign((x, y, up) => on(...tilt(x, y), up), { w: on.w, h: on.h });
  stroke(m, lean, [[-2, -2.75], [2, -2.75], [2, 2.75], [-2, 2.75], [-2, -2.75]], F, a);
  if (i < 4) write(m, lean, { text: q.text, near: q.near, size: 0.4 + 0.1 * bad, lead: 0.56 + 0.12 * bad, top: 2.2, bottom: i < 2 ? -0.6 : -2.2, left: -1.7, right: 1.7, seed: 7 });
  if (i === 0) { stampOn(m, on, 0.9, -1.7, 1.5, 1.5, -0.2, true); stroke(m, on, [[-1.6, -1.9], [-1.2, -1.4], [-1, -2.2], [-0.5, -1.5], [-0.3, -2.1], [0.1, -1.8]], 0.12, a); }
  if (i === 1) { const g = haze(m, 0.45); m.poly(Array.from({ length: 9 }, (_, k) => on(0.9 + Math.sin(k / 9 * TAU) * 0.72, -1.7 + Math.cos(k / 9 * TAU) * 0.72, 0.04)), g); }
  if (i >= 2) patch(m, on, i === 2 ? 2.1 : -2.35, -3, i === 2 ? 2.35 : -2.1 + 0.2 * (i - 2), 3, a);                                   // полоса от крышки копира
  // пыль от стекла: точек всё больше, к последней — одни они
  const n = q.near ? [0, 6, 20, 46, 90][i] : [0, 0, 6, 14, 26][i], B = i === 4 ? 0.36 : 0.12; for (let k = 0; k < n; k++) { const x = -1.8 + 3.6 * roll(q.seed + i, k), y = -2.5 + 5 * roll(q.seed + i + 9, k), s = B * (0.45 + roll(k, i)) * (q.near ? 1 : 1.5); patch(m, on, x - s, y - s * 0.55, x + s, y + s * 0.55, a, 0.04 + 0.002 * (k % 3)); }
}
const l73 = {
  r: 14, eye: q => (q.ash ? [0, 1, 2] : [0, 8.5, 0]), reach: 70, hit: 'plank', soft: 1.6, before: 0.95, tag: { p: [19.6, 11.2, 0.62] }, tagAsh: tagAt(16.5, 3.6), feet: stand([[-19, 0, 1.2], ...COPIES.map(x => [x, 0, 2.2]), [19, 0, 1.2]]),
  paper: COPIES.map((x, i) => ({ look: { w: 4.8, h: 6.4, curl: 0.26, ...FINE }, words: null, held: q => copyHeld(q, i), ash: q => copyAsh(q, i), draw: (m, on, q) => copy(m, on, q, i) })),
  build(m, q) {
    const F = fire(q); if (F.gone) for (const s of [-1, 1]) ashes(m, q, s * 19, 0, 1.5, 3 + s);
    else { m.push().scale(1, F.sit, 1); for (const s of [-1, 1]) { m.push().move(s * 19, 0, 0).rotZ(-s * 0.06); m.taper(-0.65, -0.65, 0.65, 0.65, -1.5, -0.5, -0.5, 0.5, 0.5, 14, own(m, F.ink(WOOD))); m.pop(); } const P = []; for (let k = 0; k <= 12; k++) P.push([-19 + 38 * k / 12, lineY(-19 + 38 * k / 12) + 0.2, 0]); m.tube(P, 0.1, 3, own(m, F.ink(T(0.4)))); if (!q.state) for (const x of COPIES) for (const s of [-1, 1]) m.box(x + s * 1.7 - 0.17, lineY(x) - 0.7, -0.22, x + s * 1.7 + 0.17, lineY(x) + 0.7, 0.24, own(m, WOOD)); m.pop(); }
  },
};

// ── l74 ── три рамки на одной доске: ссылка — на доске только невыгоревший след; скриншот — при каждом взгляде пересохраняется хуже; подпись к нему сохранена полностью
const shotDark = (u, v) => (v < 0.11 ? (u > 0.86 ? 0.2 : 1) : v < 0.56 && v > 0.17 && u > 0.06 && u < 0.94 ? (v > 0.43 - 0.13 * Math.sin(u * 5.4 + 0.5) ? 1 : (u - 0.72) ** 2 + (v - 0.27) ** 2 < 0.006 ? 0 : 0.34) : v > 0.62 && v < 0.96 && u > 0.06 && u < (v > 0.87 ? 0.55 : 0.92) && (v - 0.62) * 8.8 % 1 < 0.55 ? 0.95 : 0), GRID = [[14, 16], [10, 12], [7, 8], [4, 5], [2, 3]];
function mosaic(m, w, h, level, loose) {
  const [nx, ny] = GRID[level], a = own(m), cw = w / nx, ch = h / ny; m.quad([-w / 2, -h / 2, 0.03], [w / 2, -h / 2, 0.03], [w / 2, h / 2, 0.03], [-w / 2, h / 2, 0.03], own(m, PAPER));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let k = 0; k < 9; k++) s += shotDark((i + (k % 3 + 0.5) / 3) / nx, (j + ((k / 3 | 0) + 0.5) / 3) / ny); s = Math.sqrt(s / 9); if (s < 0.22) continue; if (s > 0.9) s = 1; const e = loose * roll(i, j) * 0.8, x = -w / 2 + cw * (i + 0.5), y = h / 2 - ch * (j + 0.5) - e, z = 0.07 + 0.5 * e; m.quad([x - cw * s / 2, y - ch * s / 2, z], [x + cw * s / 2, y - ch * s / 2, z], [x + cw * s / 2, y + ch * s / 2, z], [x - cw * s / 2, y + ch * s / 2, z], a); }
}
// сколько раз пересохранили — помнит страница, а не вещь (q.mem живёт, лишь пока странник рядом): ушёл и вернулся — картинка не лучше
const WORN = {}, worn = (id, got) => Math.max(WORN[id] || 0, got ? 1 : 0);
const FRAMES = [-7.7, 0, 7.7], frameAsh = [[-7.6, 2.4, 0.14], [0.3, 3.1, -0.1], [7.9, 2.2, -0.22]];
const l74 = {
  r: 13, eye: q => (q.ash ? [0, 0.6, 2.5] : [0, 11.4, 0.6]), reach: 66, hit: 'plank', soft: 1.4, lv: 0.04, before: 0.9, onOpen: ({ got }) => { WORN.l74 = worn('l74', got) + 1; }, tag: { p: [11.6, 7.9, 0.5] }, tagAsh: tagAt(12.4, 4.4), feet: stand([-10.6, -6.4, -2.1, 2.1, 6.4, 10.6].map(x => [x, 0, 1.1])),
  build(m, q) {
    const F = fire(q); if (F.gone) { ashes(m, q, -10.6, 0, 1.6, 2); ashes(m, q, 10.6, 0, 1.6, 7); ashes(m, q, 1, -0.6, 3, 5); } else { m.push().scale(1, F.sit, 1); for (const s of [-1, 1]) post(m, s * 10.6, -0.7, 17.6, 0.6, F.ink(OLD)); for (let k = 0; k < 3; k++) m.box(-12.2 + 0.4 * roll(74, k), 6.6 + k * 3.4, -0.35, 12.2 - 0.4 * roll(75, k), 9.9 + k * 3.4, 0.35, own(m, F.ink(T(0.3 + 0.08 * (k % 2))))); m.pop(); }
    // огонь — тоже пересохранение, и сразу на три ступени; вернётся городок целым — картинка останется, какой была
    if (F.gone && q.near) WORN.l74 = Math.max(worn('l74', q.got), 3); const n = worn('l74', q.got), lost = Math.min(4, q.near ? n : Math.max(F.gone ? 3 : 1, n)), shake = kick(q, 0, 0.8);
    FRAMES.forEach((x, i) => {
      m.push(); if (F.gone) at(m, lies(q, frameAsh[i][0], frameAsh[i][1], frameAsh[i][2], ON_ASH, 3.4)); else m.move(x, 15.2 * F.sit, 0.55).rotZ(0.13 * shake * Math.sin(q.open * 13 + i * 1.4) + [0.012, -0.02, 0.03][i]).scale(1, F.sit, 1).move(0, -3.8, 0);
      const O = own(m, soot(T(0.86), q)); for (const [x0, y0, x1, y1] of [[-3.1, 2.8, 3.1, 3.5], [-3.1, -3.5, 3.1, -2.8], [-3.1, -2.8, -2.5, 2.8], [2.5, -2.8, 3.1, 2.8]]) m.box(x0, y0, -0.1, x1, y1, 0.32, { ...O, skip: 'b' });
      if (!F.gone) m.tube([[-1.6, 3.5, 0.1], [0, 4.5, 0.1], [1.6, 3.5, 0.1]], 0.08, 3, own(m, T(0.5)));
      if (i === 0 && !F.gone) { const a = haze(m, 0.1); m.quad([-2.5, -2.8, -0.02], [2.5, -2.8, -0.02], [2.5, 2.8, -0.02], [-2.5, 2.8, -0.02], a); const c = own(m, PAPER); m.tri([-2.1, 2.4, 0.03], [-2.1, 1.5, 0.03], [-1.1, 2.4, 0.03], c); m.tri([2.1, -2.4, 0.03], [2.1, -1.7, 0.03], [1.4, -2.4, 0.03], c); }
      if (i === 1) mosaic(m, 5, 5.6, q.near && q.open >= 0 && q.open < 0.4 ? Math.min(4, Math.max(0, n - 1)) : lost, q.open >= 0 && q.open < 0.8 ? shake : 0);
      if (i === 2) { m.quad([-2.5, -2.8, 0.03], [2.5, -2.8, 0.03], [2.5, 2.8, 0.03], [-2.5, 2.8, 0.03], own(m, PAPER)); print(m, flat, q, 'скриншот', 'type', 0.52, 0, 0.35, { al: 'c', fit: 4.3, up: 0.07 }); print(m, flat, q, 'статьи', 'type', 0.52, 0, -0.55, { al: 'c', up: 0.07 }); }
      m.pop(); });
    // высыпавшиеся квадраты: чем больше потеряно, тем больше на земле
    if (q.near) for (let k = 0; k < 3 + lost * 4; k++) { const x = -3.4 + 6.8 * roll(76, k), z = 1.4 + 2.6 * roll(77, k), s = 0.2 + 0.22 * roll(78, k); m.push().move(x, q.ground(x, z) + 0.1, z).rotY(roll(79, k) * 3).quad([-s, 0, s], [s, 0, s], [s, 0, -s], [-s, 0, -s], own(m, k % 3 ? PAPER : INK)).pop(); }
  },
};

// ── l75 ── столб с объявлением. Бахрома снизу оборвана вся, до последнего язычка, ровно. На столбе — клочки прежних; держит клей
const POLE = 2.3, wrap = (y0, R = POLE) => Object.assign((x, y, up = 0.035) => [Math.sin(x / R) * (R + 0.06 + up), y0 + y, Math.cos(x / R) * (R + 0.06 + up)], { w: 6, h: 6.4 });
const l75 = {
  r: 8, eye: [0, 16, 2.4], reach: 66, view: 170, hit: 'plank', soft: 2.4, lv: 0.03, before: 0.8, tag: { p: [0.88, 12.1, 2.16], yaw: 0.5, string: 0.9 }, tagAsh: { p: [0.88, 12.1, 2.16], yaw: 0.5, string: 0.9 }, feet: [[0, 0, 2.6]],
  build(m, q) {
    const S = o => soot(o, q, 0.3), H = q.ash ? 33 : 47, n = 10; m.push().rotZ(0.025); m.lathe([[POLE + 0.35, -1], [POLE, 1.5], [POLE, 22], [POLE * 0.9, H - 4], [q.ash ? 0.7 : POLE * 0.86, H]], n, { ...own(m, S(T(0.4))), smooth: true, cap: 'u' });
    if (!q.ash) { for (const [e, y] of [[1, 43.6], [-1, 41.4], [1, 39.2], [-1, 37]]) { m.tube([[e * 1.8, y, 0], [e * 3.6, y - 0.3, 0], [e * 4.2, y + 0.7, 0]], 0.22, 4, own(m, T(0.14))); m.push().move(e * 4.2, y + 0.6, 0).lathe([[0.3, 0], [0.8, 0.6], [0.5, 1.3], [0.75, 1.9], [0, 2.4]], 6, own(m, WHITE)).pop(); }
      const w = sway(q, 0.7, 0.6), W = [[4.2, 39.9, 0.6], [5 + w * 0.2, 37, 1], [4.3 + w * 0.5, 33, 1.3], [4.9 + w * 0.8, 29.4, 1.5], [4.4 + w, 26.6, 1.6]]; m.tube(W, 0.12, 3, own(m, T(0.5))); for (const e of [-0.5, 0.1, 0.6]) m.tube([W[4], [W[4][0] + e, 25.4 - 0.3 * Math.abs(e), 1.6 + 0.4 * e]], 0.06, 3, own(m, T(0.8))); }
    // клочки прежних объявлений под гвоздями и скобами
    for (let k = 0; k < (q.near ? 13 : 6); k++) { const A = -1.9 + 3.8 * roll(80, k), y = 8 + 17 * roll(81, k); if (Math.abs(A) < 1.45 && y > 11 && y < 21) continue; const on = wrap(y), x = A * POLE, s = 0.35 + 0.5 * roll(82, k); m.poly([on(x - s, -s * 0.7), on(x + s * 0.8, -s), on(x + s, s * 0.5), on(x + 0.1, s * 0.9), on(x - s * 0.8, s)], own(m, PAPER)); patch(m, on, x - 0.1, -0.1, x + 0.1, 0.1, own(m), 0.07); }
    const on = wrap(16.2), P = own(m, PAPER), N = 7; for (let i = 0; i < N; i++) { const x0 = -3 + 6 * i / N, x1 = -3 + 6 * (i + 1) / N; for (const [a, b] of [[-3.2, 0], [0, 3.2]]) m.quad(on(x0, a, 0.01), on(x1, a, 0.01), on(x1, b, 0.01), on(x0, b, 0.01), P); }
    write(m, on, { text: q.text, ink: 'hand', near: q.near, size: 0.58, lead: 0.8, top: 2.4, bottom: -2.4, left: -2.35, right: 2.4, seed: 9 }); const a = own(m); stroke(m, on, [[-2.9, -2.75], [2.9, -2.75]], 0.06, a);
    // бахрома: язычков не осталось, только корешки
    const T9 = 10; for (let k = 0; k < T9; k++) { const x0 = -3 + 6 * k / T9 + 0.09, x1 = -3 + 6 * (k + 1) / T9 - 0.09, l = 0.55 + 0.12 * roll(83, k), b = q.near ? 0.55 * kick(q, 0.02 * k, 0.75) * (0.6 + 0.4 * Math.sin(q.open * 38 + k * 1.9)) : 0; m.quad(on(x0, -3.2 - l, 0.02 + b), on(x1, -3.2 - l - 0.1 * (roll(84, k) - 0.5), 0.02 + b), on(x1, -3.18, 0.01), on(x0, -3.18, 0.01), P); }
    m.pop();
  },
};

// ── l79 ── парта, на ней классный журнал; чернильница прижимает угол. Перо в ней качается: шесть — семь
const LIDP = [0, 11, -1.4], LA = FLAT + 0.2, onLid = (x, y, z) => [LIDP[0] + x, LIDP[1] + y * Math.cos(LA) - z * Math.sin(LA), LIDP[2] + y * Math.sin(LA) + z * Math.cos(LA)];
const l79 = {
  r: 10, eye: q => (q.ash ? [0, 0.8, 1.4] : [0, 10.8, -1]), hit: 'cup', soft: 1.2, lv: 0.035, before: 0.95, tag: { p: [6.4, 9.6, 2.4] }, tagAsh: tagAt(8.6, 0.4), feet: stand([[-3.4, 1.8, 5.6], [3.4, 1.8, 5.6]]),
  paper: { look: { w: 9.6, h: 6, curl: 0.1, fold: -0.24, nx: 4 }, held: { p: onLid(-0.6, 0.1, 0.32), yaw: 0, pitch: LA, roll: 0.03 }, ash: q => lies(q, -0.4, 1.4, 0.12, ON_ASH, 4.6),
    words: { ink: 'hand', size: 0.38, lead: 0.5, top: 2.2, bottom: -2.6, left: -4.5, right: -2.9 },
    draw(m, on, q) { const a = own(m), n = q.near ? 10 : 5; for (let k = 0; k <= n; k++) stroke(m, on, [[-4.6, 2.5 - 5 * k / n], [-0.3, 2.5 - 5 * k / n]], 0.05, a); for (const x of q.near ? [-2.8, -2.45, -2.1, -1.75, -1.4, -1.05, -0.7] : [-2.8, -1.4]) stroke(m, on, [[x, -2.5], [x, 2.5]], 0.05, a); stroke(m, on, [[0, -2.95], [0, 2.95]], 0.08, a);
      if (q.near) for (let k = 0; k < 16; k++) { const x = -2.62 + 0.35 * Math.floor(6 * roll(85, k)), y = 2.25 - 0.5 * Math.floor(10 * roll(86, k)); stroke(m, on, [[x - 0.07, y - 0.12], [x + 0.08, y + 0.12]], 0.09, a); }
      hand(m, on, q, 'Нарушение', 0.72, 0.5, 0.75, { fit: 3.9, seed: 3, w: 0.12 }); hand(m, on, q, 'дисциплины', 0.72, 0.5, -0.35, { fit: 3.9, seed: 4, w: 0.12 }); for (const y of [2.1, 1.7, -1.2, -1.7]) stroke(m, on, [[0.5, y], [y < -1.5 ? 2.4 : 4.4, y]], 0.05, a); } },
  build(m, q) {
    const F = fire(q); if (F.gone) { for (const [x, z, s] of [[-6, -1, 2], [6, -1, 5], [-6, 6, 8], [6, 6, 3]]) ashes(m, q, x, z, 1.5, s); m.push().move(4.6, over(q, 4.6, -0.8, 1) + 0.7, -0.8).rotZ(1.35); m.lathe([[0.75, -0.7], [0.85, 0], [0.5, 0.7], [0.55, 0.8]], 8, { ...own(m, soot(WHITE, q)), cap: 'du' }); m.pop(); return; }
    m.push().scale(1, F.sit, 1); for (const s of [-1, 1]) { const x = s * 6.6; m.box(x - 0.4, -0.8, -4.8, x + 0.4, 0.7, 8.4, own(m, F.ink(OLD))); m.taper(x - 0.35, -2.8, x + 0.35, 0.4, 0.7, x - 0.35, -4, x + 0.35, 1.2, 10.3, own(m, F.ink(OLD))); m.box(x - 0.35, 0.7, 5, x + 0.35, 6, 6.6, own(m, F.ink(OLD))); }
    m.box(-6.9, 6, 4, 6.9, 6.7, 7.8, own(m, F.ink(WOOD))); m.box(-6.4, 1.6, 0.6, 6.4, 2.1, 2.6, own(m, F.ink(OLD))); m.box(-6.4, 7.4, -4.2, 6.4, 9.6, 1.2, own(m, F.ink(OLD)));
    m.push().move(...LIDP).rotX(LA); m.box(-7.2, -4.2, -0.7, 7.2, 3.6, 0, own(m, F.ink(WOOD))); m.box(-7.2, 3.6, -0.7, 7.2, 4.6, 0.05, own(m, F.ink(OLD))); m.pop();
    if (!q.state) { m.push().move(...onLid(4.5, 3.1, 0.42)); m.lathe([[0.85, 0], [0.95, 0.35], [0.6, 1.1], [0.66, 1.3]], 9, own(m, WHITE)); m.poly(m.ring(9, 1.2, 0.5), own(m));
      // шесть — семь: две стороны, как ладони
      const k = q.open < 0 || q.open > 1.05 ? 0 : Math.sin(q.open / 1.05 * Math.PI * 4) * (1 - 0.4 * q.open); m.push().move(0, 0.6, 0).rotZ(-0.34 + 0.62 * k).rotX(-0.18); m.tube([[0, 0, 0], [0, 3.4, 0]], 0.14, 5, own(m, T(0.24))); m.tube([[0, 3.4, 0], [0, 4.1, 0], [0, 5, 0]], u => [0.17, 0.2, 0.03][Math.round(u * 2)], 5, own(m, TIN)); m.pop(); m.pop(); }
    m.pop();
  },
};

// ── l81 ── словарик толщиной в палец, на цепочке, как телефонная книга в будке: чтобы не унесли. Срок хранения — до лета
const l81 = {
  r: 6, eye: q => (q.ash ? [0.5, 1, 2.6] : [0, 9.6, 2.8]), hit: 'chain', soft: 1.6, lv: 0.035, before: 0.95, tag: { p: [2.3, 7.75, 6.2], yaw: 0.15 }, tagAsh: tagAt(5.2, 4), feet: stand([[0, 0, 1.3], [0, 3, 1.6]]),
  build(m, q) {
    const F = fire(q), O = q.open, turn = O < 0 ? 0 : 2.75 * (smooth(O / 0.32) - (O < 0.62 ? 0 : cl((O - 0.62) / 0.13) ** 2)), steel = T(0.6);
    // звенья — через одно поперёк
    const chain = (P, n) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(...P[i].map((v, j) => v - P[i - 1][j]))); const pt = s => { let i = 0; while (i < P.length - 2 && L[i + 1] < s) i++; const u = (s - L[i]) / (L[i + 1] - L[i] || 1); return P[i].map((v, j) => mix(v, P[i + 1][j], u)); }; if (!q.near) { m.tube(P, 0.16, 3, own(m, soot(steel, q))); return; } for (let i = 0; i < n; i++) { const a = pt(L.at(-1) * (i + 0.08) / n), b = pt(L.at(-1) * (i + 0.92) / n); m.tube([a, b], 0.22, 4, { ...own(m, soot(steel, q)), flat: i % 2 ? 0.6 : 0.24 }); } };
    const book = open => { const o = own(m, PAPER), c = own(m, soot(T(0.14), q)); m.box(-1.95, -2.7, -0.08, 1.95, 2.7, 0.06, c); m.box(-1.85, -2.6, 0.06, 1.85, 2.6, 0.5, o); if (open > 0.05) { const on = (x, y, up = 0.03) => [x, y, 0.5 + up]; on.w = 3.7; on.h = 5.2; write(m, on, { text: q.text, near: q.near, ink: 'print', size: 0.3, lead: 0.42, top: 2.1, left: -1.5, right: 1.6 }); }
      m.push().move(-1.9, 0, 0.5).rotY(-open); m.box(0.05, -2.6, 0.02, 3.75, 2.6, 0.44, own(m, PAPER)); m.box(-0.05, -2.7, 0.44, 3.85, 2.7, 0.58, own(m, soot(T(0.14), q)));
      const on = (x, y, up = 0.03) => [x, y, 0.58 + up]; m.quad(on(0.45, -0.9), on(3.4, -0.9), on(3.4, 2.1), on(0.45, 2.1), own(m, PAPER)); [['краткий', 1.3, 0.5], ['словарь', 0.5, 0.62], ['brainrot', -0.45, 0.5]].forEach(([s, y, h]) => print(m, on, q, s, 'sign', h, 1.92, y, { al: 'c', fit: 2.5, up: 0.07 })); if (open > 0.05) { const back = (x, y, up = 0.03) => [3.8 - x, y, 0.02 - up]; back.w = 3.7; back.h = 5.2; write(m, back, { text: q.text.split('mid')[1] || q.text, near: q.near, ink: 'print', size: 0.3, lead: 0.42, top: 2.1, left: 0.4, right: 3.4 }); } m.pop(); };
    if (F.gone) { const y = over(q, 0.6, 2.6, 2) + 0.2; m.push().move(-3.4, q.ground(-3.4, 0) + 0.5, 0).rotY(0.5).rotZ(1.4); m.taper(-0.6, -0.6, 0.6, 0.6, -2, -0.2, -0.2, 0.2, 0.2, 1.9, own(m, T(0.05))); m.pop(); chain([[-3, q.ground(-3, 0.4) + 0.8, 0.5], [-2.6, q.ground(-2.6, 1.4) + 0.2, 1.4], [-1.9, q.ground(-1.9, 2) + 0.2, 2.2], [-1.2, y + 0.4, 2.4]], 8); m.push().move(0.8, y, 2.8).rotY(0.2).rotX(FLAT); book(turn); m.pop(); return; }
    m.push().scale(1, F.sit, 1); m.box(-0.85, -1, -0.85, 0.85, 12.6, 0.85, own(m, F.ink(WOOD))); m.taper(-0.85, -0.85, 0.85, 0.85, 12.6, -0.5, -0.6, 0.5, 0.2, 13.5, own(m, F.ink(WOOD)));
    // полочка — перед столбиком, на подкосе: раскрытую книжку он не задевает
    m.tube([[0, 6.3, 0.7], [0, 8.9, 3.2]], 0.42, 4, own(m, F.ink(OLD))); m.push().move(0, 9.6, 3.05).rotX(FLAT + 0.75); m.box(-2.9, -3.1, -0.5, 2.9, 2.9, 0, own(m, F.ink(WOOD))); m.box(-2.9, -3.5, -0.5, 2.9, -3.05, 0.75, own(m, F.ink(OLD))); m.push().move(0, -0.3, 0.08); book(turn); m.pop(); m.pop();
    const s = sway(q, 0.12); m.lathe([[0.3, 6.6], [0.3, 7]], 6, own(m, T(0.2))); chain([[-0.95, 7.2, 0.6], [-1.6 + s, 4.8, 2.1], [-2.5 + s, 3.6, 3.6], [-3.1 + s * 0.6, 4.6, 4.7], [-3, 7.4, 5.05], [-2.1, 9, 4.45]], 13); m.pop();
  },
};

// ── eg_И3 ── межевой колышек: не вбит, а стоит. На гвозде сбоку бирка; шпагат завязан тремя узлами, каждый новее прежнего
const wob = q => { const u = q.state || q.open < 0 || q.open > 1.6 ? 0 : 0.3 * Math.exp(-2.2 * q.open) * smooth(q.open / 0.08), f = 1.1 + q.open * 11; return [0.03 + u * Math.cos(f), -0.045 + u * Math.sin(f), u]; }, tipped = (q, [x, y, z]) => { const [a, b, u] = wob(q), X = x * Math.cos(b) - y * Math.sin(b), Y = x * Math.sin(b) + y * Math.cos(b); return [X, Y * Math.cos(a) - z * Math.sin(a) + 0.8 * u, Y * Math.sin(a) + z * Math.cos(a)]; };
// бирка висит на гвозде HOOK и качается по-своему: d — на сколько ниже гвоздя
const HOOK = [2.6, 11.9, 0.8], TWINE = 5, hung = (q, d) => { const [x, y, z] = tipped(q, HOOK), a = sway(q, 0.05, 0.9) + 1.1 * wob(q)[2] * Math.sin(Math.max(0, q.open) * 8); return [[x + Math.sin(a) * d, y - Math.cos(a) * d, z + 0.12], a]; };
const KNOTS = [T(0.08), T(0.5), PAPER], knot = (m, [x, y, z], o, side) => { m.push().move(x, y, z).lathe([[0.16, -0.36], [0.36, -0.14], [0.36, 0.14], [0.16, 0.36], [0, 0.38]], 6, { ...own(m, o), smooth: true }).pop(); for (const e of [0.34, -0.3]) m.tube([[x, y, z], [x + side * 0.72, y + e, z + 0.05]], 0.075, 3, own(m, o)); };
const twine = (m, a, b, bow = 0) => { const P = u => a.map((v, i) => mix(v, b[i], u) + (i === 0 ? bow * Math.sin(Math.PI * u) : 0)); m.tube([0, 0.25, 0.5, 0.75, 1].map(P), 0.1, 3, own(m, PAPER)); KNOTS.forEach((o, k) => knot(m, P(0.8 - 0.3 * k), o, k % 2 ? -1 : 1)); };
const eg_И3 = {
  r: 7, eye: q => (q.ash ? [0.4, 1, 3] : [1.4, 7, 1]), hit: 'plank', soft: 1.8, lv: 0.035, before: 0.9, tag: tagAt(-4.4, 3), tagAsh: tagAt(4.8, 4.4), feet: stand([[0, 0, 1.2]]),
  paper: { look: { w: 6.8, h: 4.1, curl: 0.1, ...FINE }, words: { ink: 'hand', size: 0.42, lead: 0.62, top: -0.3, bottom: -1.8, left: -2.8, right: 2.9 }, held(q) { const [p, a] = hung(q, TWINE + 1.6); return { p, yaw: 0, pitch: 0, roll: a }; }, ash: q => lies(q, 0.3, 3.6, 0.22),
    draw(m, on, q) { const a = own(m); stroke(m, on, [[-3.2, -1.85], [3.2, -1.85], [3.2, 1.85], [-3.2, 1.85], [-3.2, -1.85]], 0.06, a); m.push().move(...on(0, 1.5, 0.04)).rotX(Math.PI / 2).lathe([[0.4, 0], [0.4, 0.05], [0.15, 0.05]], 8, a).pop(); hand(m, on, q, 'К., землемер', 0.76, -2.7, 0.2, { fit: 5.5, seed: 6, w: 0.12 }); if (q.state) twine(m, on(3.4, 4.2, 0.14), on(0, 1.5, 0.1), 1.2); } },
  build(m, q) {
    const F = fire(q); if (F.gone) { ashes(m, q, 0, 0, 1.2, 7); return; } const [a, b, u] = wob(q); m.push().scale(1, F.sit, 1).move(0, 0.8 * u + 0.05, 0).rotX(a).rotZ(b); m.box(-0.95, 0, -0.95, 0.95, 9.4, 0.95, own(m, F.ink(WOOD))); for (const [y, t] of [[9.4, 0.95], [10.8, 0.05], [12.2, 0.95]]) m.box(-0.97, y, -0.97, 0.97, y + 1.4, 0.97, own(m, F.ink(T(t)))); m.taper(-0.95, -0.95, 0.95, 0.95, 13.6, -0.3, -0.3, 0.3, 0.3, 14.9, own(m, F.ink(T(0.95))));
    m.tube([[0.9, 11.4, 0.6], [2.9, 12.05, 0.85]], 0.14, 4, own(m, T(0.3))); m.pop(); if (!q.state) twine(m, tipped(q, HOOK), hung(q, TWINE)[0]);
  },
};

// ── eg_Л16 ── секция откидных кресел у канцелярии: очередь разошлась, на среднем висит папка. Страница в ней почти вся закрашена; один прямоугольник закрашен наспех — его докрасят
const BARS = [[-1.9, 1.95, 1.2, 0.52], [-1.9, 1.18, 3.8, 0.52], [-1.9, 0.41, 2.5, 0.52], [0.9, 0.41, 1, 0.52], [-1.9, -0.36, 3.2, 0.52], [-1.9, -1.35, 3.8, 0.74]];
const eg_Л16 = {
  r: 11, eye: q => (q.ash ? [0, 1, 2] : [0, 10, 0]), hit: 'latch', soft: 2, lv: 0.03, before: 0.8, onOpen: count, tag: { p: [9.7, 5.75, 2.46], string: 1 }, tagAsh: { p: [9.7, 5.75, 2.46], string: 1 }, feet: [[-8, 0, 2.8], [-4, 0, 2.8], [0, 0, 2.8], [4, 0, 2.8], [8, 0, 2.8]],
  paper: { look: { w: 4.7, h: 6.4, curl: 0.05, ...FINE }, words: null, held: pose(0, 10.3, -1.25, 0, -0.13, -0.035), ash: q => lies(q, 0.4, 3.6, -0.2, ON_ASH),
    draw(m, on, q) { const a = own(m), k = once(q, 0.1, 0.55); write(m, on, { text: q.text, near: q.near, size: 0.34, lead: 0.3, top: 2.75, bottom: 2.6, left: -1.9, right: 1.9, max: 1 }); BARS.forEach(([x, y, w, h], i) => { if (i !== 4) { patch(m, on, x, y, x + w, y + h, a); return; } for (let j = 0; j < 4; j++) patch(m, on, x + 0.12 * (j % 2), y + j * h / 4 + 0.02, x + w - 0.2 * ((j + 1) % 2), y + (j + 0.55) * h / 4 + 0.02, a); if (k > 0) patch(m, on, x, y, x + w * k, y + h, a, 0.05); });
      stroke(m, on, [[-1.7, -2.1], [-1.3, -1.7], [-1.1, -2.4], [-0.7, -1.8], [-0.4, -2.3], [-0.1, -1.9], [0.3, -2.2]], 0.1, a); const s = own(m); stroke(m, on, [[0.35, -2.95], [2.1, -2.85], [2.05, -1.75], [0.3, -1.85], [0.35, -2.95]], 0.08, s); print(m, (x, y, up) => on(x, y + 0.05 * (x - 1.2), up), q, 'прозрачность', 'sign', 0.34, 1.22, -2.25, { al: 'c', fit: 1.55, o: s }); print(m, (x, y, up) => on(x, y + 0.05 * (x - 1.2), up), q, 'обеспечена', 'sign', 0.34, 1.22, -2.75, { al: 'c', fit: 1.55, o: s });
      if (!q.state) { const g = own(m, PAPER); for (const [x, w] of [[0.95, 0.15], [1.45, 0.07]]) stroke(m, on, [[x - 0.55, 1.35], [x + 0.3, 3.1]], w, g, 0.12); } } },
  build(m, q) {
    const F = fire(q), I = own(m, soot(T(0.16), q)); for (const x of [-9.7, -3.23, 3.23, 9.7]) { m.box(x - 0.3, 0.4, -2.6, x + 0.3, 6.2, -2, { ...I, id: m.id() }); m.push().move(x, 6, -2.3).rotX(-0.13); m.box(-0.3, 0, -0.3, 0.3, 8, 0.3, { ...I, id: m.id() }); m.pop(); m.box(x - 0.35, -0.5, -3.6, x + 0.35, 0.5, 3, { ...I, id: m.id() }); m.box(x - 0.25, 5.6, -2, x + 0.25, 6.2, 2.4, { ...I, id: m.id() }); }
    m.box(-9.7, 5.7, -2.5, 9.7, 6.2, -2.1, { ...I, id: m.id() }); if (F.gone) { ashes(m, q, -6.4, 0, 2.2, 4); ashes(m, q, 0.4, -0.6, 2, 6); ashes(m, q, 6.4, 0, 2.2, 9); m.push().move(-3.6, q.ground(-3.6, 3) + 0.05, 3); m.lathe([[1.7, 0], [1.3, 0.3], [0.4, 0.45], [0, 0.4]], 7, { ...own(m, T(0.5)), sz: 0.6 }); m.pop(); return; }
    m.push().scale(1, F.sit, 1); for (const [i, x] of [-6.45, 0, 6.45].entries()) { m.push().move(x, 8.6, -2.35).rotX(-0.13); m.box(-2.95, 0, -0.16, 2.95, 5.3, 0.16, own(m, F.ink(T(0.4 + 0.05 * i)))); m.pop(); m.push().move(x, 6.3, -1.7).rotX(i === 1 ? 0.05 : -1.36); m.box(-2.9, 0, 0, 2.9, 0.34, 5, own(m, F.ink(T(0.46 - 0.04 * i)))); m.pop(); }
    if (!q.state) { m.push().move(0, 10.3, -1.38).rotX(-0.13).rotZ(-0.035); const e = own(m, T(0.72)); for (const [x0, y0, x1, y1] of [[-2.7, -3.5, 2.7, -3.38], [-2.7, 3.38, 2.7, 3.5], [2.58, -3.5, 2.7, 3.5]]) m.quad([x0, y0, 0.02], [x1, y0, 0.02], [x1, y1, 0.02], [x0, y1, 0.02], e); m.quad([-3.3, -3.5, 0.03], [-2.5, -3.5, 0.03], [-2.5, 3.5, 0.03], [-3.3, 3.5, 0.03], own(m, PAPER)); const d = own(m); for (let k = 0; k < 8; k++) m.quad([-3.06, -3.12 + k * 0.86, 0.07], [-2.78, -3.12 + k * 0.86, 0.07], [-2.78, -2.84 + k * 0.86, 0.07], [-3.06, -2.84 + k * 0.86, 0.07], d); m.box(-0.18, 3.3, -0.2, 0.18, 3.66, 0.7, own(m, IRON)); m.pop(); }
    m.pop();
  },
};

// ── eg_Л17 ── тумбочка из кабинета, на ней наколка. Запросы на штыре одинаковые, ответ на каждом один. Тронешь — пачка съедет на палец
const KNOB = [[0.42, 0], [0.38, 0.3], [0, 0.36]], SPIKE = [0.2, 9.6, 0.1], slip = q => { const k = once(q, 0.05, 0.42); return 1.5 * (1 - k) + (q.open >= 0 && q.open < 1 ? 0.35 * Math.abs(Math.sin(q.open * 11)) * Math.exp(-4 * q.open) * k : 0); };
const eg_Л17 = {
  r: 8, eye: q => (q.ash ? [0, 3, 0] : [0, 11, 0.4]), hit: 'shell', soft: 2.4, lv: 0.03, before: 0.8, onOpen: count, tag: { p: [4.1, 9.2, 3.75], string: 0.6 }, tagAsh: tagAt(5.6, 4), feet: stand([[-2, 0, 3.4], [2.2, 0, 3.4]], [[0.2, 0, 1.7]]),
  build(m, q) {
    const F = fire(q), y0 = F.gone ? q.ground(0.2, 0) - 9.45 : 9.6 * (F.sit - 1); if (F.gone) { ashes(m, q, 0, 0, 3.6, 3); m.lathe([[0.01, 0.15], [0.35, 0.4], [0.01, 0.65]], 6, own(m, T(0.16))); } else {
      m.push().scale(1, F.sit, 1); for (const [x, z] of [[-3.9, -2.9], [3.9, -2.9], [3.9, 2.7], [-3.9, 2.7]]) post(m, x, z, 1.2, 0.35, F.ink(OLD)); m.box(-4.4, 1, -3.4, 4.4, 9, 3.1, own(m, F.ink(WOOD))); m.box(-4.9, 9, -3.8, 4.9, 9.6, 3.5, own(m, F.ink(WOOD))); m.quad([-3.9, 1.5, 3.14], [3.9, 1.5, 3.14], [3.9, 6.6, 3.14], [-3.9, 6.6, 3.14], own(m, T(0.03)));
      m.box(-4, 6.9, 3.1, 4, 8.7, 3.5, own(m, F.ink(OLD))); m.push().move(-3.9, 0, 3.2).rotY(-0.32); m.box(0, 1.5, 0, 7.7, 6.6, 0.35, own(m, F.ink(OLD))); m.push().move(7, 4.3, 0.35).rotX(Math.PI / 2); m.lathe(KNOB, 8, own(m, TIN)); m.pop(); m.pop(); m.push().move(0, 7.8, 3.5).rotX(Math.PI / 2); m.lathe(KNOB, 8, own(m, TIN)); m.pop(); m.pop(); }
    m.push().move(SPIKE[0], SPIKE[1] + y0, SPIKE[2]); m.lathe([[1.7, 0], [1.6, 0.3], [0.3, 0.45]], 11, own(m, T(0.14))); m.tube([[0, 0.3, 0], [0, 5.6, 0]], 0.11, 5, own(m, soot(T(0.7), q))); m.tube([[0, 5.6, 0], [0, 6.3, 0]], u => 0.11 * (1 - u), 5, own(m, soot(T(0.7), q)));
    const n = q.near ? 9 : 5, up = slip(q); for (let k = 0; k < n; k++) { const j = q.near ? k : k * 1.9; m.push(); at(m, pose(0, 0.62 + j * 0.2 + up * (0.35 + 0.65 * k / n), 0.1, 0.9 * (roll(17, k) - 0.5), FLAT + 0.04)); sheet(m, { w: 4.6, h: 6, curl: -0.42 - 0.1 * roll(18, k), nx: 2, ny: 2 }); m.pop(); }
    page(m, q, pose(0.05, 2.65 + up, 0.2, 0.14, FLAT + 0.1), { w: 4.7, h: 6.2, curl: -0.4, ...FINE }, { size: 0.38, lead: 0.52, top: 1, bottom: -1.2, left: -1.8, right: 1.8 }, (m2, on) => { /* в машинописном наборе нет кириллической «А»: здесь латинская, рисунок тот же */ print(m2, on, q, 'Aкт', 'type', 0.7, -1.8, 1.4); print(m2, on, q, 'не найдены', 'type', 0.5, -1.8, -2.1, { fit: 3.6 }); stroke(m2, on, [[-1.8, -2.35], [1.8, -2.35]], 0.1, own(m2)); }); m.pop();
  },
};

// ── eg_Д4 ── плакат упал лицом в грязь, и грязь его держит. На обороте — рукой, свежее печати. Край отлипнет — мелькнёт лицо
const FOLD = 0.9, BEND = 2.4;
function sheetDown(q, k) {
  const c = Math.cos(0.12), s = Math.sin(0.12), E = 2.15 * Math.max(k, 1e-3), R = BEND / E; return (x, y, up = 0) => { const l = FOLD - y; let Y = y, h = 0, a = 0; if (l > 0) { a = Math.min(l, BEND) / R; Y = FOLD - R * Math.sin(a); h = R * (1 - Math.cos(a)); if (l > BEND) { Y -= (l - BEND) * Math.cos(a); h += (l - BEND) * Math.sin(a); } } Y += up * Math.sin(a); const X = x * c - Y * s, Z = -Y * c - x * s; return [X, q.ground(X, Z) + 0.16 + h + up * Math.cos(a), Z]; };
}
const eg_Д4 = {
  r: 9, eye: [0, 0.6, 1.4], hit: 'clay', soft: 1.6, lv: 0.05, before: 1, tag: tagAt(7.4, 6.4), tagAsh: tagAt(7.4, 6.4),
  build(m, q) {
    const O = q.open, k = O < 0 ? 0 : smooth(O / 0.42) - smooth((O - 0.74) / 0.26), S = sheetDown(q, k), W = 10.6, H = 14, X = [0, 0.25, 0.5, 0.75, 1].map(u => (u - 0.5) * W), P = own(m, PAPER), Y = [H / 2, 4, FOLD, ...[1, 2, 3, 4].map(j => FOLD - BEND * j / 4), -4, -H / 2], rows = (o, up, from, edge = 0) => { for (let j = from; j < Y.length - 1; j++) for (let i = 0; i < 4; i++) { const f = x => cl(x, -W / 2 + edge, W / 2 - edge), g = y => cl(y, -H / 2 + edge, H / 2); m.quad(S(f(X[i]), g(Y[j + 1]), up), S(f(X[i + 1]), g(Y[j + 1]), up), S(f(X[i + 1]), g(Y[j]), up), S(f(X[i]), g(Y[j]), up), o); } };
    rows(P, 0, 0); [['без меня', 3.2], ['народ', 0.6], ['неполный', -2.2]].forEach(([s, y], i) => hand(m, S, q, s, 1.8, -4.1 + 0.3 * i, y, { w: 0.25, seed: 11 + i, rot: 0.05, fit: 8.1, slant: 0.2, up: 0.07 }));
    // лицо: чёрное поле, строка на нём — белая. Видно полсекунды
    if (k > 0.1) { rows(own(m), -0.07, 2, 0.4); const F = (u, v, n = 0) => S(u, FOLD - v, -0.12 - n), w = own(m, PAPER); if (q.near) { setType(m, F, 'ПЕРЕПИСЬ', w, { face: 'poster', h: 1.9, x: 0, y: 5.2, align: 'c', fit: 8.6, n: 0.02 }); setType(m, F, 'НАСЕЛЕНИЯ', w, { face: 'poster', h: 1.9, x: 0, y: 2.8, align: 'c', fit: 8.6, n: 0.02 }); } }
    // грязь по краям
    for (const [x, z, a, b] of [[-6.1, -6.3, 1.7, 1.7], [-6.1, 1.4, 0.9, 2], [4.6, -6.7, 2.2, 1.1], [6.1, -2.6, 0.9, 1.7], [-1, -7.7, 2.6, 0.8], [-4.6, 6.8, 1.8, 1.2]]) { const o = haze(m, 0.03), n = 14, blot = (x0, z0, s) => { const R = k => { const A = k / n * TAU, e = s * (0.8 + 0.2 * Math.sin(2 * A + x * 3) + 0.16 * Math.sin(3 * A + z * 5) + 0.1 * Math.sin(5 * A + x)), X = x0 + Math.sin(A) * a * e, Z = z0 + Math.cos(A) * b * e; return [X, q.ground(X, Z) + 0.25, Z]; }; for (let k = 0; k < n; k++) m.tri([x0, q.ground(x0, z0) + 0.27, z0], R(k), R(k + 1), o); }; blot(x, z, 1); if (q.near) for (let k = 0; k < 2; k++) blot(x + Math.sign(x) * (0.6 + a * (0.9 + 0.5 * roll(x, k))), z + (roll(z, k) - 0.5) * 2.6 * b, 0.2 + 0.1 * k); }
  },
};

// ── eg_Д32 ── машинка на табурете, в каретке закладка: лист, копирка, лист, копирка. Четвёртый — слепой; на полях от руки, и под рукой — галочки: кто прочёл. Прочтёшь — прибавится твоя
const MY = 8.5, ride = q => (q.state || q.open < 0 ? 0 : -2.1 * (Math.min(5, Math.floor(q.open / 0.09)) / 5) * (1 - smooth((q.open - 2.4) / 0.5))), LAY = [[1.9, PAPER, 0.55], [2.15, INK, 0.68], [2.6, PAPER, 0.38], [2.85, INK, 0.5], [3.3, PAPER, 0.2], [3.55, INK, 0.32]];
const eg_Д32 = {
  r: 9, eye: q => (q.ash ? [0.6, 2, 2] : [0, 13.4, -0.4]), hit: 'glass', soft: 1.8, lv: 0.03, before: 0.95, onOpen: count, tag: { p: [3.9, 8.1, 4.3] }, tagAsh: tagAt(10.4, 4.6), feet: [[0, 0, 4.4]],
  paper: { look: { w: 5.7, h: 8.4, curl: 0.06, ...FINE }, held: q => pose(-0.1 + ride(q), MY + 7.6, -3.35, 0, -0.2, 0.015), ash: q => lies(q, 6.4, 3.6, -0.3, ON_ASH, 4),
    words: null, draw(m, on, q) { const g = own(m, { tone: 0.62, code: C.GROUND, emis: 0.002 }); write(m, on, { text: q.text, near: q.near, face: g, id: g.id, size: 0.4, lead: 0.56, top: 0.05, bottom: -3.7, left: -2.2, right: 2.3 });
      hand(m, on, q, 'прочёл —', 0.95, -2.3, 2.9, { seed: 3, w: 0.14, fit: 4.6 }); hand(m, on, q, 'передай', 0.95, -1.9, 1.75, { seed: 5, w: 0.14, fit: 4.4 }); const a = own(m), k = once(q, 0.55, 0.85); for (let i = 0; i < 4; i++) { if (i === 3 && k <= 0) continue; const x = -1.9 + 1.15 * i, y = 0.75 + 0.12 * roll(33, i), s = 0.42 + 0.1 * roll(32, i); if (i < 3 || k >= 1) tick(m, on, x, y, s, 0.13, a); else stroke(m, on, [[x - s * 0.8, y + s * 0.1], [x - s * 0.1, y - s * 0.7], [x - s * 0.1 + s * 1.3 * k, y - s * 0.7 + s * 2 * k]], 0.13, a); } } },
  build(m, q) {
    const F = fire(q), y = F.gone ? over(q, 0, 0, 3) - 0.1 : MY * F.sit, B = T(q.ash ? 0.05 : 0.12), dark = () => own(m, B); if (F.gone) ashes(m, q, 0, 0, 4.4, 6); else { m.push().scale(1, F.sit, 1); stool(m, 9, MY, F.ink(WOOD)); m.pop(); }
    m.push().move(0, y, 0.2).rotY(F.gone ? 0.1 : 0); m.taper(-4, -2.8, 4, 3.4, 0, -3.8, -2.8, 3.8, 3.2, 0.9, dark()); m.taper(-3.8, -2.8, 3.8, 0.6, 0.9, -3.4, -2.7, 3.4, -0.4, 3.1, dark()); m.taper(-2.3, 0.4, 2.3, 1.1, 0.9, -1.9, -0.6, 1.9, 0.1, 2.9, own(m, T(q.ash ? 0.1 : 0.26))); for (const s of [-1, 1]) { m.push().move(s * 2.5, 3.1, -1.4); m.lathe([[0.95, 0], [0.95, 0.35], [0, 0.42]], 9, dark()); m.pop(); }
    const K = own(m, soot(PAPER, q)); if (q.ash) K.code = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < (q.near ? 10 : 5); c++) { const s = q.near ? 0.24 : 0.44, x = q.near ? -3 + c * 0.66 + (r % 2) * 0.2 : -2.8 + c * 1.4, z = 3 - r * 0.62, yy = 1.05 + r * 0.3; m.quad([x - s, yy, z + s], [x + s, yy, z + s], [x + s, yy + 0.1, z - s], [x - s, yy + 0.1, z - s], K); } m.box(-1.8, 0.9, 3.25, 1.8, 1.12, 3.6, K);
    m.push().move(ride(q), 0, 0); m.box(-4.4, 3.1, -2.9, 4.4, 3.45, -1.3, dark()); m.tube([[-4.7, 4, -2], [4.7, 4, -2]], 0.62, 8, { ...own(m, T(q.ash ? 0.04 : 0.2)), cap: true }); for (const s of [-1, 1]) m.tube([[s * 4.7, 4, -2], [s * 5.4, 4, -2]], 0.8, 8, { ...dark(), cap: true }); m.tube([[-4.6, 4.2, -1.4], [-5.2, 4.9, -0.6], [-5.5, 5, 0.6]], 0.17, 4, own(m, soot(TIN, q)));
    if (!q.state) for (const [i, [h, o, x]] of LAY.entries()) { m.push().move(x, 4.1, -2.15 - 0.09 * i).rotX(-0.2).rotZ(-0.025 * (6 - i)); m.quad([-2.75, 0, 0], [2.75, 0, 0], [2.75, h, 0], [-2.75, h, 0], own(m, o)); if (i === 0 && q.near) write(m, Object.assign((a, b, up = 0.03) => [a, b, up], { w: 5.5, h: 2.7 }), { text: q.text, near: true, size: 0.4, lead: 0.5, top: 1.4, bottom: 0.3, left: -2.2, right: 2.3 }); m.pop(); }
    m.pop(); m.pop();
  },
};

// ── eg_И2 ── ветер нанизал бланк на чертополох. Рвётся, но остаётся: явка не обязательна
const STEMS = [[-2.6, 0.4, 13.5, -0.5, 2], [0.4, -0.6, 17.5, 0.2, 3], [2.9, 0.2, 11.5, 0.8, 2], [-0.8, 1.1, 8, -0.3, 1], [4.2, -0.9, 14.5, 0.6, 2]];
const eg_И2 = {
  r: 8, eye: q => (q.ash ? [0, 1, 2] : [0.4, 9.6, 1.6]), hit: 'string', soft: 2.6, lv: 0.025, before: 0.95, tag: q => ({ p: q.near ? [5.1, 6.42, -0.2] : [4.75, 7.6, 0.4], yaw: 0.2, string: 0.8 }), tagAsh: tagAt(4.6, 4.6), feet: stand([[0.6, 0, 2.6]]),
  paper: { look: { w: 5.6, h: 7.4, curl: 0.36, ...FINE }, words: { ink: 'print', size: 0.36, lead: 0.72, top: 1.6, bottom: -1.3, left: -2.1, right: 2.2 }, held(q) { const k = kick(q, 0, 0.95), w = k * Math.sin(q.open * 23); return pose(0.6 + 0.5 * k, 9.4 + 0.5 * k + sway(q, 0.08, 1.3), 2 + 0.5 * k, 0.16 + 0.5 * w + sway(q, 0.1, 0.9), -0.08 - 0.55 * k, 0.14 + 0.22 * w + sway(q, 0.05, 1.1, 2)); }, ash: q => lies(q, 0.6, 2.4, 0.24, ON_ASH, 3.6),
    draw(m, on, q) { const a = own(m); print(m, on, q, 'Дело № K', 'sign', 0.62, -2.2, 2.55); stroke(m, on, [[1.25, 2.55], [2.3, 2.6]], 0.06, a); for (const y of [1.25, 0.53, -0.19, -0.91]) stroke(m, on, [[-2.2, y], [2.3, y]], 0.04, a); print(m, on, q, 'УТВЕРЖДАЮ', 'sign', 0.46, -2.2, -2.25); const P = []; for (let k = 0; k <= 16; k++) P.push([0.5 + k * 0.105, -2.9 + 0.34 * Math.sin(k * 1.25) * (1 - k / 24) + 0.1 * (k % 3)]); stroke(m, on, P, 0.09, a); stroke(m, on, [[0.3, -3.1], [2.4, -2.85]], 0.05, a);
      const [x, y] = [-0.5, 0.9]; m.poly([on(x - 0.3, y - 0.12, 0.05), on(x + 0.06, y - 0.34, 0.05), on(x + 0.32, y + 0.06, 0.05), on(x + 0.02, y + 0.4, 0.05)], a); if (!q.state) { m.tube([on(x, y, -0.6), on(x + 0.16, y + 0.36, 1.5)], u => 0.24 * (1 - 0.9 * u), 4, own(m, T(0.16))); stroke(m, on, [[x, y + 0.2], [x - 0.1, y + 1]], 0.07, a); } } },
  build(m, q) {
    const F = fire(q); if (F.gone) { ashes(m, q, 0.4, 0, 3, 3); return; } m.push().scale(1, F.sit, 1);
    for (const [i, [x, z, h, dx, n]] of STEMS.entries()) {
      const sw = sway(q, 0.25, 0.8, i) + 0.5 * kick(q, 0, 0.95) * Math.sin(q.open * 23 + i), P = [[x * 0.35, -0.4, z * 0.4], [x * 0.7, h * 0.4, z * 0.8], [x + dx * 0.4, h * 0.8, z], [x + dx + sw, h, z]], at2 = u => { const s = u * 3, k = Math.min(2, Math.floor(s)); return P[k].map((v, j) => mix(v, P[k + 1][j], s - k)); }; m.tube(P, u => 0.3 * (1 - 0.45 * u), 4, own(m, F.ink(T(0.3))));
      // листья зубьями, по стеблю винтом
      const L = q.near ? 5 : 3; for (let j = 0; j < L; j++) { const u = 0.1 + 0.7 * j / L, b = at2(u), A = i * 1.7 + j * 2.3, l = (3.6 - 2 * u) * (0.8 + 0.4 * roll(i, j)), c = Math.sin(A), d = Math.cos(A), o = own(m, F.ink(T(0.36 + 0.1 * (j % 2)))), pt = (t, w, y) => [b[0] + c * l * t + d * w, b[1] + y, b[2] + d * l * t - c * w]; m.tri(pt(0, 0, 0), pt(0.42, 0.62, 0.55), pt(1, 0, 1.3), o); m.tri(pt(0, 0, 0), pt(1, 0, 1.3), pt(0.42, -0.62, 0.55), o); if (q.near) { m.tri(pt(0.3, 0.3, 0.35), pt(0.5, 1.05, 1.1), pt(0.62, 0.4, 0.8), o); m.tri(pt(0.3, -0.3, 0.35), pt(0.5, -1.05, 1.1), pt(0.62, -0.4, 0.8), o); } }
      for (let j = 0; j < Math.min(n, q.near ? 3 : 2); j++) { const b = j ? at2(0.62 - 0.16 * j) : P[3], s = j ? (j % 2 ? 1.5 : -1.5) : 0, r = j ? 0.8 : 1.15, c = [b[0] + s, b[1] + (j ? 1.6 : 0.5), b[2] + 0.2]; if (j) m.tube([b, [c[0], c[1] - r * 0.6, c[2]]], 0.14, 3, own(m, F.ink(T(0.3)))); m.push().move(...c); m.lathe([[0.25, -r], [r, -0.25 * r], [r * 0.95, 0.3 * r], [0.5 * r, 0.85 * r]], 7, own(m, F.ink(T(0.2))));
        const w = own(m, F.ink(T(0.86))), M = q.near ? 9 : 5; for (let k = 0; k < M; k++) { const A = k / M * TAU, B = A + 0.35; m.tri([Math.sin(A) * r * 0.5, r * 0.8, Math.cos(A) * r * 0.5], [Math.sin(B) * r * 0.5, r * 0.8, Math.cos(B) * r * 0.5], [Math.sin(A + 0.17) * r * 0.95, r * 1.9, Math.cos(A + 0.17) * r * 0.95], w); if (q.near) m.tri([Math.sin(A) * r * 0.95, -0.15 * r, Math.cos(A) * r * 0.95], [Math.sin(B) * r * 0.95, 0.1 * r, Math.cos(B) * r * 0.95], [Math.sin(A + 0.17) * r * 1.6, 0.35 * r, Math.cos(A + 0.17) * r * 1.6], w); } m.pop(); } }
    m.pop();
  },
};

// ── eg_К13 ── отрывной календарь на вкопанной дощечке. Все клетки будни; одна пятница закрашена до дыры, и сквозь дыру видно следующий месяц: там то же
const PADY = 10.2, PADH = 7.6, PADW = 6.6;
function month(m, on, q) {
  const a = own(m), X = c => -2.8 + c * 1.12, Y = r => 1.95 - r * 0.86; for (let r = 0; r <= 6; r++) stroke(m, on, [[X(0), Y(r)], [X(5), Y(r)]], 0.07, a); for (let c = 0; c <= 5; c++) stroke(m, on, [[X(c), Y(0)], [X(c), Y(6)]], 0.07, a); stroke(m, on, [[-1.5, 2.75], [1.5, 2.75]], 0.42, a);
  if (q.near) for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) if (!(c === 4 && r === 3)) stroke(m, on, [[X(c) + 0.3, Y(r) - 0.34], [X(c) + 0.62 + 0.14 * (r > 1), Y(r) - 0.34]], 0.2, a);
  const cx = X(4) + 0.56, cy = Y(3) - 0.43; for (let k = 0; k < (q.near ? 7 : 1); k++) { const y = cy - 0.42 + k * 0.14; if (q.near) stroke(m, on, [[cx - 0.62 - 0.3 * roll(k, 1), y - 0.08], [cx + 0.64 + 0.22 * roll(k, 2), y + 0.12]], 0.22, a); else patch(m, on, cx - 0.7, cy - 0.5, cx + 0.7, cy + 0.5, a); }
  { const R = (r, o, up) => m.poly(Array.from({ length: 8 }, (_, k) => { const A = -k / 8 * TAU, e = r * (0.78 + 0.4 * roll(r * 9, k)); return on(cx + 0.02 + Math.sin(A) * e, cy + Math.cos(A) * e * 0.8, up); }).reverse(), o); R(0.36, own(m, PAPER), 0.05); R(0.24, own(m), 0.06); }
}
const eg_К13 = {
  r: 7, eye: q => (q.ash ? [0, 1, 2] : [0, 10, 1]), hit: 'shell', soft: 2.6, lv: 0.025, before: 0.95, tag: { p: [3.3, 5, 0.55], string: 1 }, tagAsh: tagAt(5.2, 4), feet: stand([[-2, 0, 2.1], [2, 0, 2.1]]),
  paper: { look: { w: PADW, h: PADH, curl: 0.14, ...FINE }, words: null, held(q) { const a = -0.05 - 2.6 * (smooth(Math.max(0, q.open) / 0.35) - smooth((Math.max(0, q.open) - 0.8) / 0.3)) * (q.open < 0 ? 0 : 1), h = PADH / 2; return pose(0, PADY + h * (1 - Math.cos(a)), 1.12 - h * Math.sin(a), 0, a); }, ash: q => lies(q, 0.4, 2.8, 0.18, 1.1, 3.8), draw(m, on, q) { month(m, on, q); } },
  build(m, q) {
    const F = fire(q), pad = () => { m.box(-PADW / 2 - 0.2, -PADH / 2 - 0.2, 0, PADW / 2 + 0.2, PADH / 2 + 0.5, 0.12, own(m, T(0.2))); m.box(-PADW / 2, -PADH / 2, 0.12, PADW / 2, PADH / 2, 0.62, own(m, PAPER)); const on = Object.assign((x, y, up = 0.035) => [x, y, 0.63 + up], { w: PADW, h: PADH }); month(m, on, q); m.box(-1.5, PADH / 2 - 0.3, 0.1, 1.5, PADH / 2 + 0.3, 0.8, own(m, soot(TIN, q))); };
    if (F.gone) { ashes(m, q, 0, 0, 2.2, 5); m.push(); at(m, lies(q, 0.4, 2.8, 0.18, 0.12, 3.8)); pad(); m.pop(); return; }
    m.push().scale(1, F.sit, 1).rotZ(-0.03); m.box(-4.6, -1.4, -0.4, 4.6, 15.6, 0.4, own(m, F.ink(WOOD))); if (!q.state) { m.push().move(0, PADY, 0.42); pad(); m.pop(); m.tube([[0, 14.6, 0.3], [0, 14.6, 1]], 0.16, 5, own(m, IRON)); } m.pop();
  },
};

// ── eg_К23 ── стойка в три доски, посреди поля. В торец вбит гвоздь — основательно, — и на нём чеки: сверху наш, под ним пачка таких же
const slipAt = (m, q, k, n, draw) => { const u = k / (n - 1), w = kick(q, 0.04, 0.55) + 0.5 * kick(q, 0.5, 0.85); m.push().move(0, 0, 0.35 + 1.7 * u + (draw ? 0.14 : 0)).rotZ(0.1 * (roll(24, k) - 0.5) + 0.62 * w * (0.5 - u) + sway(q, 0.02, 1, k * 0.4)).move(0.1 * (roll(23, k) - 0.5), -3.1, 0); const on = sheet(m, { w: 3, h: 7.2, curl: 0.13, nx: draw ? 4 : 2, ny: draw ? 5 : 2, seed: k }); if (draw) draw(on); m.pop(); };
const eg_К23 = {
  r: 10, eye: q => (q.ash ? [0, 1.5, 2] : [0, 9.6, 3.4]), hit: 'shell', soft: 1.6, lv: 0.04, before: 0.9, tag: { p: [5.4, 13.2, 3.35] }, tagAsh: tagAt(3.6, 5), feet: stand([[-7.2, 0, 2.6], [-3.6, 0, 2.4], [0, 0, 2.4], [3.6, 0, 2.4], [7.2, 0, 2.6]], [[0, 0.6, 2]]),
  build(m, q) {
    const F = fire(q), n = q.near ? 14 : 5, bill = on => { const a = own(m); write(m, on, { text: q.text, ink: 'print', near: q.near, size: 0.3, lead: 0.42, top: 0.78, bottom: -1.2, left: -1.15, right: 1.15 }); print(m, on, q, 'ночь', 'type', 0.66, 0, 1.25, { al: 'c' }); stroke(m, on, [[-1.2, 1.08], [1.2, 1.08]], 0.06, a); stroke(m, on, [[-1.2, -1.35], [1.2, -1.35]], 0.06, a);
      const s = own(m), P = (x, y, up) => on(x * 0.95 - y * 0.3, y * 0.95 + x * 0.3 - 2.35, up); stroke(m, P, [[-1.35, -0.42], [1.35, -0.42], [1.35, 0.42], [-1.35, 0.42], [-1.35, -0.42]], 0.09, s, 0.05); print(m, P, q, 'ПОГАШЕНО', 'poster', 0.5, 0, -0.25, { al: 'c', fit: 2.3, o: s, up: 0.05 }); }, nailUp = () => { m.tube([[0, 0, -0.4], [0, 0, 3]], 0.2, 6, own(m, soot(T(0.5), q))); m.push().move(0, 0, 3).rotX(Math.PI / 2); m.lathe([[0.55, 0], [0.55, 0.22]], 8, { ...own(m, soot(T(0.5), q)), cap: 'ud' }); m.pop(); };
    if (F.gone) { ashes(m, q, -7, 0, 2, 3); ashes(m, q, 7, 0, 2, 8); m.push().move(0, over(q, 0, 1, 3) + 0.9, 0.6); m.push().rotY(0.12).rotZ(0.06); m.taper(-2.6, -1, 2.3, 1, -0.8, -2, -0.8, 1.7, 0.7, 0.55, own(m, T(0.04))); m.pop(); m.move(0, 0.25, 0.4).rotX(-1.38); nailUp(); for (let k = 0; k < n; k++) slipAt(m, q, k, n, k === n - 1 ? bill : null); m.pop(); return; }
    m.push().scale(1, F.sit, 1); for (const s of [-1, 1]) m.box(s * 7.4 - 0.6, -0.8, -2.6, s * 7.4 + 0.6, 13, 2.6, own(m, F.ink(OLD))); m.box(-9, 13, -3, 9, 14.3, 3, own(m, F.ink(WOOD))); m.push().move(0, 13.65, 3).rotX(-0.1); nailUp(); m.pop(); m.push().move(0, 13.65, 3).rotX(-0.02); for (let k = 0; k < n; k++) slipAt(m, q, k, n, k === n - 1 ? bill : null); m.pop(); m.pop();
  },
};

export const THINGS = { l3, l12, l21, l37, l40, l41, l45, l51, l53, l68, l73, l74, l75, l79, l81, eg_И3, eg_Л16, eg_Л17, eg_Д4, eg_Д32, eg_И2, eg_К13, eg_К23 };
