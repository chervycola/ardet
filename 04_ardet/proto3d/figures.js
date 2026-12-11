// ═══════════════════════════════════════
// ФИГУРЫ В ОБЪЁМЕ — те, кто стоит в мире пробы: Sol, Старец, Лунный и жители (пул FOLK). Из граней, по рисункам
// игры: sprites/npcs/sol.js, elder.js, nocturnal.js, folkFigure.js и world/folkResidents.js (крой и работа жителя
// берутся прямо из таблицы игры RESIDENTS). Слово автора 11.12: «делай фигуры объёмом».
// Каждая — в своих осях: ноги на земле в начале, лицом по +z (на юг, как нарисована); меры — точки рисунка.
// Тело стоит на месте, к идущему не поворачивается; живёт то же, что в рисунке: лучи и пламя Sol, перо Старца,
// звёзды, нити и песок Лунного, рука жителя с вещью. Имён фигуры не носят (world/names.js) — имена ставит игра.
// ═══════════════════════════════════════
import { C, inkOf } from './mesh.js';
import { T, wall, spot, disc, hh, BONE, BONE_D, ASH, NIGHT, DARK, RED_S, CANDLE, FLAME, WOOD } from './models.js';
import { RESIDENTS } from '../src/world/folkResidents.js';

const TAU = Math.PI * 2;
const NIGHT_S = { tone: 0, code: C.NIGHT, emis: 0 }, BONE_S = { tone: 1, code: C.BONE, emis: 0 };
const ball = (m, x, y, z, r, ink, n = 6) => m.push().move(x, y, z).lathe([[0, -r], [r * 0.8, -r * 0.6], [r, 0], [r * 0.8, r * 0.6], [0, r]], n, { smooth: true, ...ink }).pop();
// плоская отметина на поверхности, глядящей на юг: прямоугольник в плоскости z
const mark = (m, x0, y0, x1, y1, z, ink) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], ink);

// ── SOL INVICTUS ── вместо головы — пылающий диск, четырнадцать лучей медленно вращаются; под диском — лицо
// с закрытыми глазами и застывшими потёками; мантия — позолота по тёмному дереву, к подолу тлен и пепел; в прорехах
// рёбра (дышат — вдох на шестнадцать секунд); в руке ветка: горит, не сгорает; у ног — вторая, уже сгоревшая.
// Золото Sol в красках пробы — свеча (сплошным, без растра). Рост — 44.
export function buildSol(m, tk) {
  const WOODD = T(0.17), EMBER = T(0.1), breath = Math.sin(tk * TAU / 960) > 0.3 ? 1 : 0;
  // у ног: сгоревшая ветка — уголь и пепел
  m.tube([[-13, 0.5, 2.5], [-9, 0.7, 3.2], [-4.5, 0.5, 3.6]], 0.5, 4, { ...EMBER, cap: true });
  m.tube([[-8.5, 0.7, 3.2], [-8, 2.6, 3.0]], 0.3, 3, EMBER); m.tube([[-10.2, 0.6, 3.0], [-10.6, 1.8, 2.6]], 0.28, 3, EMBER);
  { const id = m.id(); for (const [x, z] of [[-12, 4.2], [-9, 4.6], [-7, 2.2], [-5.4, 4.8]]) m.box(x, 0.05, z, x + 0.7, 0.3, z + 0.6, T(0.55, { id })); }
  // мантия: сверху позолота — рваным краем, ниже тёмное дерево с хлопьями, у подола пепел
  const prof = [[9.1, 0], [8.4, 5], [7.1, 14], [5.9, 23], [5.0, 29]], SZ = 0.62, N = 10;
  m.lathe(prof, N, { ...WOODD, sz: SZ, cap: 'u', inks: (k, j) => (j === 3 ? (hh(k, 2, 5) > 0.22 ? CANDLE : WOODD) : j === 2 ? (hh(k, 3, 5) > 0.72 ? CANDLE : WOODD) : T(j ? 0.15 : 0.12)) });
  const rad = y => { for (let k = 0; k < prof.length - 1; k++) if (y <= prof[k + 1][1]) { const a = prof[k], b = prof[k + 1]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 5; };
  const zf = (x, y) => Math.sqrt(Math.max(0.04, 1 - (x / rad(y)) ** 2)) * rad(y) * SZ * 0.94 + 0.12;       // перёд мантии в точке (x, y)
  { const id = m.id(); for (let i = 0; i < 16; i++) { const x = (hh(i, 1, 7) * 2 - 1) * 7, y = 0.6 + hh(i, 2, 7) * 7; if (Math.abs(x) < rad(y) - 0.8) spot(m, [[x, y], [x + 0.7, y], [x + 0.7, y + 0.6], [x, y + 0.6]], zf, T(0.52, { id })); } }   // пепел у подола
  { const id = m.id(); for (let i = 0; i < 9; i++) { const x = (hh(i, 4, 9) * 2 - 1) * 5, y = 13 + hh(i, 5, 9) * 9; spot(m, [[x, y], [x + 0.6, y], [x + 0.6, y + 0.7], [x, y + 0.7]], zf, { ...CANDLE, id }); } }      // хлопья позолоты
  // прорехи: в них рёбра; на вдохе раздаются
  for (const [x0, y1, w, h] of [[-4, 23, 3, 6], [2, 17, 3, 5]]) {
    spot(m, [[x0 - 0.6, y1 - h - 0.6], [x0 + w + 0.6, y1 - h - 0.6], [x0 + w + 0.6, y1 + 0.6], [x0 - 0.6, y1 + 0.6]], zf, { ...NIGHT_S, id: m.id() });
    const id = m.id(); for (let k = 1; k < h - 1; k += 2) spot(m, [[x0 - (breath ? 0.5 : 0), y1 - k - 0.8], [x0 + w + (breath ? 0.5 : 0), y1 - k - 0.8], [x0 + w + (breath ? 0.5 : 0), y1 - k], [x0 - (breath ? 0.5 : 0), y1 - k]], (x, y) => zf(x, y) + 0.1, { ...BONE, id });
  }
  // застёжка-подсолнух: золотые лепестки, в сердцевине — череп
  { const cy = 26, z0 = zf(0, cy) + 0.12, id = m.id();
    m.poly(disc(0, cy, 3.4, 3.2, 10).map(([x, y]) => [x, y, z0]), { ...NIGHT_S, id });
    for (let a = 0; a < 8; a++) { const u = a / 8 * TAU, x = Math.cos(u) * 2.7, y = cy + Math.sin(u) * 2.5; mark(m, x - 0.55, y - 0.55, x + 0.55, y + 0.55, z0 + 0.1, { ...CANDLE, id: m.id() }); }
    mark(m, -1.1, cy - 0.1, 1.1, cy + 1.1, z0 + 0.12, { ...BONE_S, id }); mark(m, -0.9, cy - 1.0, -0.3, cy - 0.2, z0 + 0.12, { ...BONE_S, id }); mark(m, 0.3, cy - 1.0, 0.9, cy - 0.2, z0 + 0.12, { ...BONE_S, id }); }
  // левая рука (для смотрящего): из рукава — кость
  m.tube([[-5.4, 27.2, 0.6], [-6.9, 20, 1.4], [-7.4, 14.6, 1.6]], u => 1.5 - 0.35 * u, 5, WOODD);
  m.tube([[-7.4, 14.6, 1.6], [-7.6, 12.2, 1.8]], 0.45, 4, { ...BONE, cap: true });
  // правая держит ветку: горит, не сгорает
  m.tube([[5.4, 27.2, 0.6], [6.6, 21, 1.6], [7.3, 15.2, 2.2]], u => 1.5 - 0.35 * u, 5, WOODD);
  ball(m, 7.7, 14.6, 2.4, 0.9, BONE, 5);
  const tw = [[8.6, 15.2], [9.6, 17.6], [10, 20], [11, 22.2], [12, 24.2], [12.2, 26.4], [13, 28.4]].map(([x, y]) => [x, y, 2.4]);
  m.tube(tw, u => 0.5 - 0.22 * u, 4, { ...EMBER, cap: true });
  m.tube([tw[3], [12.6, 23.4, 2.6], [13.6, 24.4, 2.4]], 0.24, 3, EMBER); m.tube([tw[2], [9, 21.6, 2.8], [8.2, 22.4, 2.6]], 0.24, 3, EMBER);
  const fl = (Math.floor(tk) >> 3) & 3;
  for (const [x, y, ph] of [[13.2, 29.0, 0], [14.0, 25.0, 2], [8.0, 23.0, 1]]) {
    const h = 1.5 + ((fl + ph) & 1) * 1.1 + 0.3 * Math.sin(tk * 0.21 + ph * 2.1);
    m.push().move(x, y, 2.5).lathe([[0, -0.5], [0.75, 0.1], [0.5, h * 0.55], [0, h]], 5, { smooth: true, ...CANDLE, emis: 2 }).pop();
    m.box(x - 0.35, y - 0.75, 2.15, x + 0.35, y - 0.35, 2.85, { ...FLAME, id: m.id() });
  }
  // диск вместо головы: монета лицом на юг; с изнанки — гладкая тёмная бронза
  const HY = 37, R = 7.2, D = disc(0, HY, R, R, 20), zF = 0.85, zB = -0.85;
  { const id = m.id();
    m.poly(D.map(([x, y]) => [x, y, zF]), { ...CANDLE, emis: 2, id });
    m.poly(D.slice().reverse().map(([x, y]) => [x, y, zB]), T(0.3));
    for (let k = 0; k < D.length; k++) { const a = D[k], b = D[(k + 1) % D.length]; m.quad([a[0], a[1], zB], [b[0], b[1], zB], [b[0], b[1], zF], [a[0], a[1], zF], T(0.26, { id: (id % 250) + 1 })); } }
  { const id = m.id(), z = zF + 0.06;                                                    // блик слева и трещины позолоты
    for (let k = 7; k <= 11; k++) { const a = D[k], b = D[k + 1]; m.quad([a[0], a[1], z], [b[0], b[1], z], [b[0] * 0.9, HY + (b[1] - HY) * 0.9, z], [a[0] * 0.9, HY + (a[1] - HY) * 0.9, z], { ...BONE_S, id }); }
    for (const [x, y, l, s] of [[-5, 40, 3, 0.35], [3, 42, 2.2, -0.3], [4, 35, 3, 0.3], [-4, 33, 2, -0.4]]) m.quad([x, y, z], [x + l, y + l * s, z], [x + l, y + l * s + 0.4, z], [x, y + 0.4, z], T(0.3, { id: m.id() })); }
  { const id = m.id(), z = zF + 0.09, BR = { ...NIGHT_S, id };                           // лицо: веки тяжёлые, нос, рот прямой, уголки вниз; потёки застыли
    mark(m, -4.2, 36.6, -1.2, 37.3, z, BR); mark(m, 1.2, 36.6, 4.2, 37.3, z, BR);
    mark(m, -0.35, 34.2, 0.35, 37.0, z, BR); mark(m, -1.2, 33.6, 0.35, 34.2, z, BR);
    mark(m, -2.4, 31.4, 2.4, 32.0, z, BR); mark(m, -3.0, 30.7, -2.4, 31.4, z, BR); mark(m, 2.4, 30.7, 3.0, 31.4, z, BR);
    for (const sx of [-3, 3]) { mark(m, sx - 0.3, 33.0, sx + 0.3, 36.4, z, T(0.34, { id: m.id() })); mark(m, sx - 0.4, 32.2, sx + 0.4, 33.0, z, { ...BONE_S, id: m.id() }); } }
  // четырнадцать лучей: число несущее; вращаются медленно
  { const rot = tk * 0.0008, id = m.id();
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU + rot, c = Math.cos(a), s = Math.sin(a), px = -s * 0.55, py = c * 0.55;
      m.tri([c * 8.0 + px, HY + s * 8.0 + py, 0], [c * 8.0 - px, HY + s * 8.0 - py, 0], [c * 11.8, HY + s * 11.8, 0], { ...CANDLE, emis: 2, id });
    } }
  // увядающий венок колосьев — под диском, ворохом; колосья никнут
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.12 + i * 0.095), wilt = hh(i, 4, 3) < 0.4, ex = Math.cos(a) * 8, ey = HY - Math.sin(a) * 7;
    const dx = Math.cos(a) * (wilt ? 0.6 : 1), dy = -(Math.sin(a) + (wilt ? 0.9 : 0.2));
    m.tube([[ex, ey, 1.2], [ex + dx * 2.6, ey + dy * 2.6, 1.5]], 0.22, 3, T(wilt ? 0.24 : 0.45));
    m.tube([[ex + dx * 2.6, ey + dy * 2.6, 1.5], [ex + dx * 5.4, ey + dy * 5.4, 1.5]], u => 0.5 - 0.2 * u, 4, { ...T(wilt ? 0.3 : 0.72), cap: true });
  }
  return m;
}

// ── СТАРЕЦ ── сидит на камне, на коленях раскрытая книга — пишет: перо идёт по строке, макает в чернильницу;
// лица нет — тьма под капюшоном (изредка в ней будто проступают глаза); у ног раскрытые книги, справа стопка.
// Без золота. Земля — ноль; макушка капюшона — 35.
export function buildElder(m, tk) {
  const breath = Math.sin(tk * 0.005) > 0.55 ? 0.6 : 0, CL = T(0.15), CL2 = T(0.19), PAGE = T(0.84);
  const P = 360, qp = ((tk % P) + P) % P / P, writing = qp < 0.6, prog = writing ? qp / 0.6 : 1;
  // раскрытая книга: две страницы, строки почерком; lie — как лежит (поворот вокруг отвеса)
  const openBook = (x, y, z, w, d, lines, seed, lie = 0, tilt = 0) => {
    m.push().move(x, y, z).rotY(lie).rotX(tilt);
    m.box(-w - 0.6, 0, -d / 2 - 0.4, w + 0.6, 0.5, d / 2 + 0.4, T(0.16));
    const id = m.id(); for (const sd of [-1, 1]) m.box(sd < 0 ? -w : 0.25, 0.5, -d / 2, sd < 0 ? -0.25 : w, 0.85, d / 2, { ...PAGE, id });
    const lid = m.id(); for (let k = 0; k < lines; k++) for (const sd of [-1, 1]) { if (hh(k, sd, seed) > 0.85) continue; const x0 = sd < 0 ? -w + 0.5 : 0.7, l = (w - 1.2) * (0.55 + hh(k, sd, seed + 1) * 0.45), zz = -d / 2 + 0.7 + k * (d - 1.2) / Math.max(1, lines - 1); m.quad([x0, 0.9, zz + 0.22], [x0 + l, 0.9, zz + 0.22], [x0 + l, 0.9, zz], [x0, 0.9, zz], T(0.2, { id: lid })); }
    m.pop();
  };
  openBook(-15, 0, 9, 4, 5, 4, 3, 0.5); openBook(6, 0, 12, 3.4, 4.4, 3, 5, -0.3);
  // камень-сиденье
  { const id = m.id(); m.box(-10, 0, -6, 11, 6, 4.6, T(0.34)); m.box(-10.2, 5.6, -6.2, 11.2, 6.2, 4.8, T(0.46, { id })); for (const [x, z] of [[-9, 4.7], [8, 4.7], [3, 4.7]]) m.box(x, 4.2 + hh(x, 1, 2), z, x + 1.4, 5.2 + hh(x, 1, 2), z + 0.1, T(0.2, { id: m.id() })); }
  // стопка книг справа; верхняя — закрыта на застёжку
  { let y = 0; const B = [[9, 4, 0.2, 0.74], [8, 3, 0.22, 0.4], [9, 2, 0.26, 0.74], [8, 2, 0.15, 0.3]];
    B.forEach(([w, h, tone, edge], k) => { const x0 = 16 + (w < 9 ? 1 : 0) + (k & 1) * 0.4; m.box(x0, y, -2 - (k & 1), x0 + w, y + h, 4.5 - (k & 1), T(tone)); m.box(x0 + w - 0.02, y + 0.4, -1.6 - (k & 1), x0 + w + 0.08, y + h - 0.4, 4.1 - (k & 1), T(edge, { id: m.id() })); y += h; });
    m.box(20, y - 1.4, 4.5, 20.8, y - 0.5, 4.7, T(0.55, { id: m.id() })); }
  // плащ: ниспадает с колен к земле; колени подняты
  m.push().move(0, 0, 3.2);
  m.lathe([[9.8, 0.4], [9.2, 5], [7.6, 12.4], [6.6, 16.2]], 9, { ...CL, sz: 0.74, cap: 'u', inks: k => (k % 3 ? CL : CL2) });
  for (const sx of [-1, 1]) ball(m, sx * 4.6, 15.6, 3.4, 2.5, CL2, 6);
  m.pop();
  // стан — сгорблен к книге
  m.push().move(0, -breath, 1.2).rotX(0.2);
  m.lathe([[7.2, 15.4], [6.3, 21], [5.4, 26.4], [4.2, 27.6]], 9, { ...CL, sz: 0.72, cap: 'u', inks: k => (k % 3 ? CL : CL2) });
  m.pop();
  // книга на коленях: строка растёт, пока он пишет
  m.push().move(0, 16.4, 7.4).rotX(0.62);
  { m.box(-6.4, 0, -2.6, 6.6, 0.7, 2.6, T(0.14)); const id = m.id(); m.box(-5.6, 0.7, -2.1, -0.3, 1.0, 2.1, { ...PAGE, id }); m.box(0.3, 0.7, -2.1, 5.6, 1.0, 2.1, { ...PAGE, id });
    const lid = m.id(); for (let k = 0; k < 3; k++) m.quad([-5.1, 1.05, -1.3 + k * 1.2 + 0.25], [-1.0, 1.05, -1.3 + k * 1.2 + 0.25], [-1.0, 1.05, -1.3 + k * 1.2], [-5.1, 1.05, -1.3 + k * 1.2], T(0.2, { id: lid }));
    m.quad([0.8, 1.05, -1.05], [0.8 + 4.4 * prog, 1.05, -1.05], [0.8 + 4.4 * prog, 1.05, -1.3], [0.8, 1.05, -1.3], T(0.2, { id: lid })); }
  m.pop();
  // руки: левая держит книгу, правая — перо; чернильница на камне
  m.tube([[-5.6, 24.4 - breath, 3.4], [-7.4, 19, 6.4], [-6.6, 16.6, 8.6]], u => 1.5 - 0.3 * u, 5, CL);
  ball(m, -6.6, 16.6, 8.8, 0.95, T(0.78), 5);
  m.box(9.2, 6.2, 1.4, 11.8, 8.2, 3.8, T(0.08)); m.box(9.9, 8.2, 2.1, 11.1, 8.8, 3.1, T(0.2, { id: m.id() }));
  let qx, qy, qz;
  if (writing) { qx = 0.8 + prog * 4.4; qy = 17.0; qz = 8.2; }
  else if (qp < 0.85) { const w = (qp - 0.6) / 0.25; qx = 5.2 + w * 5.3; qy = 17.0 - w * 6.6; qz = 8.2 - w * 5.6; }
  else { const w = (qp - 0.85) / 0.15; qx = 10.5; qy = 10.4 - Math.sin(w * Math.PI) * 1.4; qz = 2.6; }
  m.tube([[5.6, 24.4 - breath, 3.4], [8.4, 20 - breath * 0.5, 6.2], [qx + 0.6, qy + 1.2, qz + 0.4]], u => 1.5 - 0.35 * u, 5, CL);
  ball(m, qx + 0.5, qy + 0.9, qz + 0.3, 0.9, T(0.78), 5);
  m.tube([[qx, qy - 0.9, qz], [qx + 0.7, qy + 3.4, qz + 0.3]], 0.16, 3, T(0.16)); m.tube([[qx + 0.7, qy + 3.4, qz + 0.3], [qx + 1.5, qy + 6.6, qz + 0.5]], u => 0.5 - 0.35 * u, 3, { ...BONE, flat: 0.3 });
  // капюшон: лица нет — тьма; лёг на плечи
  m.push().move(0, -breath, 3.6).rotX(0.26);
  m.lathe([[6.6, 24.0], [6.9, 25.6], [5.7, 27.0], [5.8, 30.2], [4.9, 33.0], [2.6, 34.7], [0, 35.1]], 9, { smooth: true, sz: 0.92, ...CL });
  { const id = m.id(), z = 5.42; m.poly(disc(0, 29.6, 3.5, 3.3, 10).map(([x, y]) => [x, y, z - (y > 31.4 ? (y - 31.4) * 0.5 : 0)]), { ...NIGHT_S, id });
    const g = ((tk % 2400) + 2400) % 2400; if (g < 150 && Math.sin(g / 150 * Math.PI) > 0.5) for (const sx of [-1.5, 1.5]) mark(m, sx - 0.3, 29.2, sx + 0.3, 29.8, z + 0.06, T(0.5, { id: m.id() })); }
  m.pop();
  return m;
}

// ── ЛУННЫЙ ── невозможно высокий; вместо головы — полумесяц потемневшего серебра, в изгибе лицо с закрытыми
// глазами; одна рука поднята — от пальцев к звёздам идут нити, по ним бежит блеск; другая опущена — из раскрытой
// ладони ровно сыплется чёрный песок; плащ — звёздное поле. Не шевелится. Ни золота, ни киновари. Рост до серпа — 62.
export function buildNocturnal(m, tk) {
  const prof = [[12.2, 0], [9.7, 15], [7.0, 32], [4.6, 46], [4.0, 49]], SZ = 0.6, CLO = T(0.05);
  m.lathe(prof, 10, { ...CLO, sz: SZ, cap: 'u', inks: k => (k === 7 || k === 8 ? T(0.09) : CLO) });
  const rad = y => { for (let k = 0; k < prof.length - 1; k++) if (y <= prof[k + 1][1]) { const a = prof[k], b = prof[k + 1]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 4; };
  const zf = (x, y) => Math.sqrt(Math.max(0.03, 1 - (x / rad(y)) ** 2)) * rad(y) * SZ * 0.95 + 0.12;
  { const id = m.id(); for (let k = 0; k < 6; k++) { const x = -12 + k * 4.4 + hh(k, 2, 5) * 2; m.box(x, 0.02, 5.5 + hh(k, 3, 5) * 2, x + 2.2, 0.3, 6.6 + hh(k, 3, 5) * 2, T(0.07, { id })); } }   // подол лёг на песок
  // звёзды плаща: стоят на месте, мерцают каждая в свой черёд
  for (let i = 0; i < 34; i++) {
    const y = 49 - (4 + hh(i, 3, 7) * 42), w = rad(y) - 1.5, x = (hh(i, 3, 9) * 2 - 1) * w, bright = hh(i, 3, 11) < 0.22;
    if (hh(i, Math.floor((tk + i * 53) / 140), 13) <= 0.18) continue;
    spot(m, [[x - 0.4, y - 0.4], [x + 0.4, y - 0.4], [x + 0.4, y + 0.4], [x - 0.4, y + 0.4]], zf, bright ? { ...BONE_S, id: m.id() } : T(hh(i, 3, 15) < 0.5 ? 0.6 : 0.4, { id: m.id() }));
  }
  // созвездие на груди: четыре звезды, связаны еле видно
  { const Cc = [[-3, 44], [0, 41], [3, 43], [2, 37]], id = m.id();
    for (let i = 0; i < Cc.length - 1; i++) { const [ax, ay] = Cc[i], [bx, by] = Cc[i + 1]; spot(m, [[ax, ay - 0.12], [bx, by - 0.12], [bx, by + 0.12], [ax, ay + 0.12]], zf, T(0.3, { id })); }
    for (const [x, y] of Cc) spot(m, [[x - 0.45, y - 0.45], [x + 0.45, y - 0.45], [x + 0.45, y + 0.45], [x - 0.45, y + 0.45]], (a, b) => zf(a, b) + 0.06, { ...BONE_S, id: m.id() }); }
  // опущенная рука: рукав вдоль бока, ладонь раскрыта — сыплется песок: зерно падает с ускорением, струя книзу редеет
  m.tube([[7.6, 46, 1.6], [8.6, 36, 3.2], [9.4, 25, 4.4]], u => 1.6 - 0.3 * u, 5, CLO);
  { const hx = 9.6, hy = 23.6, hz = 4.8, SK = T(0.34), id = m.id();
    m.box(hx - 1.4, hy - 0.9, hz - 0.5, hx + 1.4, hy + 0.9, hz + 0.6, SK);
    for (const fx of [-1.1, -0.35, 0.4, 1.15]) m.tube([[hx + fx, hy - 0.9, hz + 0.2], [hx + fx * 1.25, hy - 2.9, hz + 0.5]], 0.26, 3, T(0.3, { id }));
    const FALL = 0.62, G2 = 2 * (hy - 3.4) / (FALL * FALL), gid = m.id();
    for (let j = 0; j < 14; j++) { const tau = (((tk / 60 + j * FALL / 14) % FALL) + FALL) % FALL, y = hy - 3.0 - 0.5 * G2 * tau * tau, jx = (hh(j, 1, 3) - 0.5) * 0.5; if (y > 0.6) m.box(hx + jx - 0.22, y - 0.3, hz + 0.3, hx + jx + 0.22, y + 0.3, hz + 0.7, T(j % 3 ? 0.34 : 0.5, { id: gid })); }
  }
  // поднятая рука: рукав вверх, кисть костистая, пальцы врозь; от пальцев — нити к звёздам, гаснут в высоте
  m.tube([[-5.6, 47, 0.8], [-7.6, 55, 1.2], [-9.6, 64, 1.4]], u => 1.6 - 0.45 * u, 5, CLO);
  m.box(-11.2, 64.2, 0.8, -8.2, 66.4, 2.0, T(0.34));
  [[-12, 68], [-11, 69.2], [-9, 69.2], [-8, 68]].forEach(([fx, fy], i) => {
    m.tube([[fx * 0.5 - 4.9, 66.2, 1.4], [fx, fy, 1.5]], 0.26, 3, T(0.32));
    const dx = (i - 1.5) * 9, L = 96 + i * 11, at = u => [fx + dx * u + Math.sin(u * Math.PI) * (i - 1.5) * 1.5, fy + L * u, 1.5 - u * 3], id = m.id();
    for (let s = 0; s < 7; s++) { const u0 = s / 7, u1 = (s + 1) / 7; m.tube([at(u0), at(u1)], 0.17, 3, T(0.55 * (1 - u0) * (1 - u0) + 0.04, { id: (id + s) % 250 + 1 })); }
    const run = ((tk * 0.25 + i * 37) % L + L) % L / L, g = at(run);
    if (run < 0.8) m.box(g[0] - 0.4, g[1] - 0.5, g[2] - 0.4, g[0] + 0.4, g[1] + 0.5, g[2] + 0.4, { ...BONE_S, id: m.id() });       // блеск бежит вверх по нити
  });
  // ворот и голова: серп; в изгибе — лицо, глаза закрыты. С изнанки серп гладкий
  m.box(-5, 48.6, -2.6, 5, 50.6, 2.8, T(0.08));
  { const CY = 56, R1 = 6.16, R2 = 4.9, bx = 3, by = 1, n = 14, zF = 0.7, zB = -0.7, d2r = Math.PI / 180;
    const O = t => { const a = (70.5 + 255.85 * t) * d2r; return [Math.cos(a) * R1, CY + Math.sin(a) * R1]; }, I = t => { const a = (101.1 + 194.65 * t) * d2r; return [bx + Math.cos(a) * R2, CY + by + Math.sin(a) * R2]; };
    const rid = m.id();
    for (let k = 0; k < n; k++) {
      const a = O(k / n), b = O((k + 1) / n), c = I((k + 1) / n), e = I(k / n), tone = 0.56 + hh(k, 5, 17) * 0.2 - (k > 9 ? 0.12 : 0);
      m.quad([a[0], a[1], zF], [e[0], e[1], zF], [c[0], c[1], zF], [b[0], b[1], zF], T(tone, { id: rid }));
      m.quad([a[0], a[1], zB], [b[0], b[1], zB], [c[0], c[1], zB], [e[0], e[1], zB], T(0.36, { id: rid }));
      m.quad([a[0], a[1], zB], [a[0], a[1], zF], [b[0], b[1], zF], [b[0], b[1], zB], T(0.44, { id: rid })); m.quad([e[0], e[1], zF], [e[0], e[1], zB], [c[0], c[1], zB], [c[0], c[1], zF], T(0.22, { id: rid }));
    }
    m.box(1.0, CY - 3.2, 0.1, 3.9, CY + 2.4, 1.05, T(0.4, { id: rid }));                    // лицо в изгибе — одним куском с серпом, без рамки
    mark(m, 1.2, CY + 0.7, 3.2, CY + 1.2, 1.1, { ...NIGHT_S, id: m.id() }); mark(m, 1.3, CY - 2.2, 2.4, CY - 1.8, 1.1, { ...NIGHT_S, id: m.id() }); }
  // горка песка у ног — под ладонью
  m.push().move(9.6, 0, 5.1).lathe([[3.3, 0], [2.0, 1.3], [0.6, 2.5], [0, 2.7]], 7, { smooth: true, tone: 0.07, code: 0, emis: 0 }).pop();
  return m;
}

// ── ЖИТЕЛЬ ── общий крой (sprites/npcs/folkFigure.js): ноги, пальто или фартук до колен или до земли, голова, убор;
// лица без черт; рука с вещью — по работе. o — крой из таблицы игры: { coat, coat2, legs, skin, hair, head, headC,
// len, apronC, belt, tool, act, ph, lit }. Рост — 25, как у странника. Смотрит и работает вперёд, по +z.
function folkHand(o, tk) {
  const u = tk + (o.ph || 0) * 97;
  switch (o.act) {
    case 'sweep': { const s = Math.sin(u * 0.09); return { f: 3 + s * 2, y: 13, s }; }
    case 'rake': { const s = Math.sin(u * 0.05); return { f: 4 + s * 3, y: 13, s }; }
    case 'wipe': { const a = u * 0.12; return { f: 4 + Math.cos(a) * 1.5, y: 24 - Math.sin(a) * 1.5, s: 0 }; }
    case 'tap': { const k = ((u % 150) + 150) % 150 / 150, up = k < 0.75 ? Math.min(1, k / 0.6) : 1 - (k - 0.75) / 0.25; return { f: 5, y: 19 - (1 - up) * 6, s: up }; }
    case 'write': { const k = ((u % 200) + 200) % 200 / 200; return { f: 1 + (k < 0.7 ? k * 4 : 2.8 - (k - 0.7) * 9), y: 14, s: k }; }
    case 'pole': { const k = Math.sin(u * 0.035); return { f: 4, y: 17 - k * 2, s: k }; }
    case 'flip': { const k = ((u % 240) + 240) % 240 / 240, up = k < 0.2 ? k / 0.2 : k < 0.35 ? 1 : 0; return { f: 5 + up, y: 12 + up * 3, s: up }; }
    case 'leaf': { const k = ((u % 300) + 300) % 300 / 300, e = k < 0.5 ? k * 2 : 1; return { f: -3 + e * 8, y: 13 + Math.sin(e * Math.PI) * 3, s: e }; }
    case 'salute': return { f: 2, y: 23, s: 1 };
    case 'grease': { const a = u * 0.08; return { f: 5 + Math.cos(a), y: 20 - Math.sin(a), s: 0 }; }
    default: return { f: 0.6, y: 11, s: 0 };
  }
}
export function buildFolk(m, o, tk) {
  // одежда теплом не красится: жёлтая каска — светлая, не «свеча» (тепло — только у огня и света); киноварь на одежде остаётся
  const ink = (hex, d) => { const k = inkOf(hex || d); return { tone: k.tone, code: k.code === C.CINNABAR ? k.code : 0, emis: 0 }; };
  const coat = ink(o.coat, '#3a3328'), coat2 = ink(o.coat2, '#2a2620'), legs = ink(o.legs, '#241c14'), skin = ink(o.skin, '#c8b89a'), hc = ink(o.headC, '#3a3328'), hair = ink(o.hair, '#2a2620');
  const long = o.len === 'long', breath = (((tk + (o.ph || 0) * 131) % 360) + 360) % 360 < 40 ? 0.5 : 0, bend = o.act === 'flip' ? 2 : 0;
  const top = 25 - breath - bend, sh = top - 6, hem = long ? 1 : 6, h = folkHand(o, tk);
  // ноги (под длинным пальто не видны): марш — колено по очереди
  if (!long) {
    const mk = o.act === 'march' ? Math.sin((tk + (o.ph || 0) * 131) * 0.12) : 0;
    for (const sd of [-1, 1]) { const lift = (sd < 0 ? mk > 0.3 : mk < -0.3) ? 4 : 0; m.tube([[sd * 1.5, lift, lift * 0.6], [sd * 1.5, 6.4, 0]], 0.75, 4, legs); m.box(sd * 1.5 - 0.8, lift, -0.7 + lift * 0.6, sd * 1.5 + 0.8, lift + 0.8, 1.8 + lift * 0.6, { ...NIGHT, id: m.id() }); }
  } else m.box(-3, 0, -1.4, 3.2, 0.7, 2.0, { ...NIGHT, id: m.id() });
  // пальто: от плеч к подолу шире; спина темнее
  const wHem = 3.6 + (long ? 2 : 1), tilt = bend ? 0.22 : 0;
  m.push().move(0, 0, 0).rotX(tilt);
  m.lathe([[wHem, hem], [3.5, sh - 0.6], [2.7, sh + 0.5]], 8, { ...coat, sz: 0.62, cap: 'u', inks: k => (k >= 2 && k <= 5 ? coat2 : coat) });
  if (o.len === 'apron' || o.apronC) m.quad([-2.2, hem + (long ? 0 : -1), 2.5 + (long ? 1.1 : 0.4)], [2.4, hem + (long ? 0 : -1), 2.5 + (long ? 1.1 : 0.4)], [2.2, sh - 5, 2.45], [-2.0, sh - 5, 2.45], { ...ink(o.apronC, '#8a7a5a'), id: m.id() });
  if (o.belt) m.lathe([[3.75, sh - 6.6], [3.75, sh - 5.6]], 8, { smooth: true, sz: 0.64, ...ink(o.belt) });
  // голова и убор
  m.tube([[0, sh + 0.3, 0], [0, sh + 1.4, 0.1]], 0.8, 4, skin);
  const hy = top - 2.5;
  ball(m, 0, hy, 0.2, 2.6, skin, 7);
  switch (o.head) {
    case 'kerchief': m.push().move(0, hy + 0.5, 0).lathe([[2.9, -0.6], [2.95, 0.8], [2.0, 2.2], [0, 2.5]], 7, { smooth: true, ...hc }).pop(); m.tube([[0, hy - 0.2, -2.6], [0.4, hy - 2.6, -3.0]], u => 0.9 - 0.4 * u, 4, hc); break;
    case 'cap': m.push().move(0, hy + 1.5, 0).lathe([[2.8, -0.2], [2.7, 0.9], [0, 1.2]], 7, { smooth: true, ...hc }).pop(); m.box(-1.6, hy + 1.3, 2.2, 1.6, hy + 1.7, 4.0, { ...NIGHT, id: m.id() }); break;
    case 'peaked': m.push().move(0, hy + 1.3, 0).lathe([[2.9, -0.2], [3.4, 1.6], [0, 1.9]], 7, { smooth: true, ...hc }).pop(); m.box(-1.8, hy + 1.1, 2.3, 1.8, hy + 1.5, 4.4, { ...NIGHT, id: m.id() }); m.box(-0.35, hy + 1.9, 2.95, 0.35, hy + 2.6, 3.2, { ...RED_S, id: m.id() }); break;
    case 'hat': m.push().move(0, hy + 1.6, 0).lathe([[4.6, 0], [4.6, 0.4], [2.7, 0.4], [2.6, 3.0], [0, 3.2]], 8, hc).pop(); break;
    case 'hood': m.push().move(0, hy, 0).lathe([[3.2, -2.9], [3.5, 0], [2.6, 2.5], [0, 3.2]], 7, { smooth: true, ...hc }).pop(); m.poly(disc(0, hy - 0.2, 1.9, 2.1, 8).map(([x, y]) => [x, y, 3.1]), { ...NIGHT_S, id: m.id() }); break;
    case 'shaven': break;
    case 'bun': m.push().move(0, hy + 0.9, -0.2).lathe([[2.75, -0.4], [2.6, 1.0], [0, 1.9]], 7, { smooth: true, ...hair }).pop(); ball(m, 0, hy + 2.3, -1.9, 1.1, hair, 5); break;
    case 'helmet': m.push().move(0, hy + 1.0, 0).lathe([[3.9, 0], [3.9, 0.35], [2.95, 0.35], [2.6, 1.9], [0, 2.4]], 8, hc).pop(); break;
    default: m.push().move(0, hy + 1.2, -0.2).lathe([[2.7, -0.3], [2.4, 0.9], [0, 1.5]], 7, { smooth: true, ...hair }).pop(); break;
  }
  m.pop();
  // руки: свободная — вдоль тела, рабочая — к вещи
  const S0 = [-3.4, sh, 0.2], S1 = [3.4, sh, 0.2], H = [2.6, h.y - bend * 0.4, 2.4 + h.f];
  m.tube([S0, [-4.0, sh - 4, 0.6], [-3.9, sh - 7.2, 0.8]], 0.7, 4, coat2); ball(m, -3.9, sh - 7.6, 0.8, 0.7, skin, 4);
  m.tube([S1, [(S1[0] + H[0]) / 2 + 0.8, (S1[1] + H[1]) / 2 - 1.4, (S1[2] + H[2]) / 2], H], 0.7, 4, coat2); ball(m, H[0], H[1], H[2], 0.75, skin, 4);
  if (o.act === 'salute') m.tube([H, [1.2, top - 1.4, 2.6]], 0.5, 3, skin);
  // вещь в руке
  const [hx, hy2, hz] = H, WD = WOOD, IR = T(0.42);
  switch (o.tool) {
    case 'broom': { const fz = hz + 5 + h.s * 2; m.tube([[hx, hy2 + 4, hz - 1], [hx, 2.6, fz]], 0.3, 3, WD); m.box(hx - 2, 0, fz - 1, hx + 2, 2.6, fz + 1.4, T(0.5)); break; }
    case 'rake': { const fz = hz + 7 + h.s * 2; m.tube([[hx, hy2 + 3, hz - 1], [hx, 0.8, fz]], 0.3, 3, WD); m.box(hx - 3.2, 0, fz - 0.3, hx + 3.2, 0.9, fz + 0.3, WD); break; }
    case 'pole': m.tube([[hx, hy2 + 12, hz], [hx, -1, hz + 2]], 0.32, 3, WD); break;
    case 'hammer': { const e = [hx, hy2 - 3 - (1 - h.s) * 3, hz + 6]; m.tube([[hx, hy2, hz], e], 0.26, 3, WD); m.box(e[0] - 0.9, e[1] - 0.8, e[2] - 0.6, e[0] + 0.9, e[1] + 0.8, e[2] + 0.9, IR); break; }
    case 'lantern': m.box(hx - 1.1, hy2 - 4.6, hz - 1.1, hx + 1.1, hy2 - 0.9, hz + 1.1, T(0.16)); m.box(hx - 0.5, hy2 - 3.8, hz + 1.1, hx + 0.5, hy2 - 1.8, hz + 1.2, o.lit ? { ...CANDLE, emis: 2, id: m.id() } : T(0.3, { id: m.id() })); break;
    case 'board': m.box(hx - 3.6, hy2 - 0.6, hz + 0.2, hx - 0.2, hy2 + 4.2, hz + 0.6, { ...BONE, id: m.id() }); m.tube([[hx, hy2, hz + 0.6], [hx + 0.8, hy2 + 2.8, hz + 1.0]], 0.14, 3, DARK); break;
    case 'book': m.box(hx - 3.8, hy2 - 1.0, hz, hx - 0.2, hy2 + 3.6, hz + 0.9, WD); m.box(hx - 3.4, hy2 - 0.6, hz + 0.9, hx - 0.6, hy2 + 3.2, hz + 1.0, { ...BONE_D, id: m.id() }); break;
    case 'paddle': m.tube([[hx, hy2, hz], [hx, hy2 - 3, hz + 5]], 0.26, 3, WD); m.box(hx - 1.5, hy2 - 3.5, hz + 4.6, hx + 1.5, hy2 - 3.1, hz + 7.2, T(0.5)); break;
    case 'cloth': m.box(hx - 0.9, hy2 - 0.9, hz + 0.4, hx + 0.9, hy2 + 0.9, hz + 0.9, { ...BONE, id: m.id() }); break;
    case 'leaf': m.quad([hx - 1, hy2 - 1, hz + 0.6], [hx + 1, hy2 - 1, hz + 0.6], [hx + 1, hy2 + 1.2, hz + 0.6], [hx - 1, hy2 + 1.2, hz + 0.6], { ...RED_S, id: m.id() }); break;
    case 'keys': { const id = m.id(); for (const kx of [-0.7, 0, 0.7]) m.box(hx + kx - 0.15, hy2 - 3 - Math.abs(kx), hz + 0.3, hx + kx + 0.15, hy2 - 0.9, hz + 0.5, T(0.5, { id })); break; }
    case 'stamp': m.box(hx - 0.7, hy2 - 0.4, hz - 0.2, hx + 0.7, hy2 + 2.4, hz + 1.2, WD); m.box(hx - 0.9, hy2 - 1.0, hz - 0.4, hx + 0.9, hy2 - 0.4, hz + 1.4, { ...RED_S, id: m.id() }); break;
    case 'oilcan': m.box(hx - 0.9, hy2 - 0.2, hz + 0.2, hx + 0.9, hy2 + 1.6, hz + 1.8, IR); m.tube([[hx, hy2 + 1.2, hz + 1.8], [hx, hy2 + 3, hz + 4.2]], 0.16, 3, IR); break;
    default: break;
  }
  return m;
}

// ── ВЕЩИ ЖИТЕЛЕЙ ── то, что в рисунке стоит при жителе; меры — точки рисунка, лицом по +z
// флигель бюро находок: окошко без номера, за ним стеллаж с бирками и приёмщик — голова и плечи (уходит вглубь сверять
// и возвращается). k — во сколько раз флигель крупнее рисунка (он — часть Канцелярии); человек в окне — в свой рост
export function buildAnnex(m, tk, k = 2) {
  const W2 = 10 * k, Hh = 22 * k, Dp = 13 * k, WALL = T(0.62);
  m.box(-W2, 0, -Dp, W2, Hh, 0, { ...WALL, skip: 'f' }); m.box(-W2 - 0.8 * k, Hh, -Dp - 0.8 * k, W2 + 0.8 * k, Hh + 1.6 * k, 0.8 * k, T(0.2));
  const hole = { x0: -6 * k, x1: 6 * k, y0: 9 * k, y1: 17 * k, depth: 5 * k, back: { ...NIGHT, tone: 0.03 }, jamb: T(0.24) };
  wall(m, -W2, W2, 0, Hh, 0, [hole], WALL);
  m.box(-7 * k, 8.4 * k, 0, 7 * k, 9 * k, 1.2 * k, WOOD);                                       // подоконник
  // стеллаж в глубине: полки и бирки — киноварь, кость, пепел
  { const zs = -5 * k + 0.3, id = m.id(); for (const y of [11.6, 14.4]) m.box(-5.6 * k, y * k, zs, 5.6 * k, y * k + 0.3 * k, zs + 1.6 * k, T(0.3, { id }));
    [RED_S, BONE, ASH].forEach((ink, i) => m.box((-4.6 + i * 3.6) * k, 14.7 * k, zs + 1.0 * k, (-3.2 + i * 3.6) * k, 16.1 * k, zs + 1.3 * k, { ...ink, id: m.id() })); }
  if ((((tk + 900) % 1800) + 1800) % 1800 < 1500) {                                             // приёмщик у окна
    const y0 = 9 * k - 19 + 0.4;                                                                // плечи — над подоконником
    m.push().move(0.5 * k, y0, -2.6 * k);
    m.lathe([[3.9, 14], [3.5, 18.4], [2.7, 19.5]], 8, { sz: 0.62, cap: 'u', ...T(0.3) });
    ball(m, 0, 22.5, 0.2, 2.6, T(0.72), 7);
    m.push().move(0, 23.7, -0.2).lathe([[2.7, -0.3], [2.4, 0.9], [0, 1.5]], 7, { smooth: true, ...T(0.5) }).pop();
    m.pop();
  }
  return m;
}
// будка суфлёра: низкий козырёк раковиной, внутри тёплый отсвет, видна макушка и рука с тетрадью (листает)
export function buildPrompterBox(m, tk) {
  const SH = T(0.17), n = 8;
  for (let k = 0; k < n; k++) {                                                                   // раковина: сзади выше, к залу раскрыта
    const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n, P = (a, r, y) => [Math.cos(a) * r, y, -Math.sin(a) * r * 0.8];
    m.quad(P(a0, 8, 0), P(a1, 8, 0), P(a1, 6.6, 9.5), P(a0, 6.6, 9.5), T(k % 2 ? 0.17 : 0.2, { id: m.id() }));
    m.tri(P(a0, 6.6, 9.5), P(a1, 6.6, 9.5), [0, 12, -2.2], SH);
  }
  m.box(-8, 0, -0.4, 8, 2.2, 0.4, T(0.2));
  m.box(-5, 2.4, -3.2, 5, 4.2, -2.8, { tone: 0.72, code: 0, emis: 0.45, id: m.id() });           // отсвет страниц
  m.push().move(-2.2, 1.2, -1.6).lathe([[2.5, 2.4], [2.3, 4.6], [0, 5.6]], 7, { smooth: true, ...T(0.2) }).pop();   // макушка
  const kx = Math.sin(tk * 0.06) > 0 ? 0.9 : 0;
  m.box(2.2 + kx, 3.4, -1.2, 5.0 + kx, 5.6, -0.9, { ...BONE, id: m.id() }); ball(m, 2.0 + kx, 3.2, -1.0, 0.7, T(0.72), 4);
  return m;
}
// таблички у обжигальщика: три ряда сырой глины сохнут на земле; иные треснули
export function buildKilnRows(m, tk) {
  const day = Math.floor(tk / 43200);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const x = i * 4 + (row & 1), z = -row * 3.4, id = m.id();
    m.box(x, 0, z - 2.2, x + 3, 0.7, z, T((i + row) & 1 ? 0.6 : 0.46, { id }));
    if ((((i * 7 + row * 3 + day) % 9) + 9) % 9 === 0) m.quad([x + 1.3, 0.74, z - 2.2], [x + 1.7, 0.74, z - 2.2], [x + 1.5, 0.74, z], [x + 1.1, 0.74, z], { ...NIGHT_S, id });
  }
  return m;
}

// ── КТО ГДЕ СТОИТ ── по роли места (loc.npc): at(l) — где ноги на карте мира, yaw — куда повёрнута (от юга к востоку),
// build(m, tk, l) — фигура и её вещи в своих осях, r — упор, h — на какой высоте взгляд; named — место носит своё
// название (это не имя человека). Жители с кроем из таблицы игры встают общим кроем; кого здесь нет — остаётся карточкой
const resident = id => RESIDENTS.find(r => r.id === id);
const folkOf = (id, l, tk) => { const S = resident(id), F = S && S.fig ? S.fig(l, tk) : null; return F ? { x: F.x - (l.x + l.w / 2), up: -F.gy, o: F.o } : null; };
const folkYaw = o => (o.dir || 1) * (o.act && o.act !== 'idle' ? 1.15 : 0.45);                   // работает — боком к работе, стоит — вполоборота
export const FIGURES = {
  sol: { at: l => [l.x + 14, l.y + 44], yaw: 0, r: 7, h: 30, build: (m, tk) => buildSol(m, tk) },
  elder: { at: l => [l.x + 12, l.y + 35 + 10], yaw: 0, r: 12, h: 24, build: (m, tk) => buildElder(m, tk) },   // на десять точек ближе: сидит у входа, перед полотном палатки
  nocturnal: { at: l => [l.x + 16, l.y + 62], yaw: 0, r: 9, h: 40, build: (m, tk) => buildNocturnal(m, tk) },
  folk_lostfound: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, rect: [-21, 21, -26, 2], h: 26, named: true, build: (m, tk) => buildAnnex(m, tk, 2) },
  folk_prompter: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, r: 8, h: 6, named: true, build: (m, tk) => buildPrompterBox(m, tk) },
  folk_kiln: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, r: 0, h: 16, named: true,
    build: (m, tk, l) => { m.push().move(13 - l.w / 2, 0, 0); buildKilnRows(m, tk); m.pop(); const F = folkOf('folk_kiln', l, tk); if (F) { m.push().move(F.x, F.up, 1).rotY(folkYaw(F.o)); buildFolk(m, F.o, tk); m.pop(); } } },
};
// житель на своей вещи, собранной отдельно (смотритель на Каланче): только фигура — в осях места, выше земли на up
export function folkOn(id, l, tk) { return folkOf(id, l, tk); }
export { folkYaw };
