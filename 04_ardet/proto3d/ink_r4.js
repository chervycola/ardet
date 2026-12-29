// ═══════════════════════════════════════
// НАДПИСИ ЭПОХ · кольцо 4: два очага. Правила записи — epochink.js; логика каждой постройки, образцы и источники — weave/WRITING_2026-12-29.md
// ═══════════════════════════════════════
import { C, PAINT, write, draw, bars, skin, rule, paper, setType, dressed, MARKS as K, own, cut, nick, column, titlo, turned } from './epochkit.js';
import { handLines } from './ink.js';
const SOLID = { tone: 1, code: C.BONE, emis: 0 }, WOOD = { tone: 0.16, code: 0, emis: 0 }, IRON = { tone: 0.7, code: 0, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };   // киноварь сплошная: у PAINT.red — растр, тонкая черта в нём пропадает
const ring = (K1, x, y, a, b, t, n, A, k = 10) => K1.strip(Array.from({ length: k + 1 }, (_, i) => [x + a * Math.cos(i / k * 6.2832), y + b * Math.sin(i / k * 6.2832)]), () => [t, t], n, A);
const box = (K1, x0, y0, x1, y1, n, A) => K1.fan([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], n, A);

// ── ЮГ ──
// цепь: зодчий смерил ею стены, отдал шаху и пропал; вернулся — цепь длиннее стен: осели. Лишнее лежит на песке, киноварью — где она кончалась (предание)
const chain = (m, at) => {
  const o = own(m, SOLID), S = skin(m, at), A = m.st8(o), x = 3, L = 1.9; let y = 76.6; ring(S, x, 77.2, 0.75, 0.75, 0.16, 0.3, A);
  for (let i = 0; y > 13.6; i++, y -= L * 0.76) if (i & 1) S.strip([[x, y - L / 2], [x, y + L / 2]], () => [0.17, 0.17], 0.5, A); else ring(S, x, y, 0.5, L / 2, 0.15, 0.3, A, 8);
  for (const [u, v, r] of [[0.6, 11.6, 0.5], [1.9, 12.4, -0.35], [3.4, 12, 0.1], [4.8, 12.5, -0.2], [6.2, 11.9, 0.3], [2.8, 13.3, 0.3], [4.1, 13.4, -0.4]]) { const f = turned(at, u, v, r), Q = skin(m, f); ring(Q, 0, 0, 0.95, 0.46, 0.15, 0.6, A, 8); }
  const r = m.st8(own(m, RED)); box(S, x - 1, 19.4, x + 1, 20.6, 0.7, r); S.fan([[x + 0.3, 19.4], [x + 1, 19.4], [x + 1.8, 15.8], [x + 1.1, 16.3], [x + 0.7, 15.6]], 0.7, r);
};
// картуш мастера: чёрное поле, белая кайма с мысками
const lobe = (m, at, x, y, w, h) => { const S = skin(m, at), e = 0.7, P = [[x + e, y], [x + w - e, y], [x + w - e * 0.9, y + e * 0.9], [x + w, y + e], [x + w, y + h - e], [x + w - e * 0.9, y + h - e * 0.9], [x + w - e, y + h], [x + e, y + h], [x + e * 0.9, y + h - e * 0.9], [x, y + h - e], [x, y + e], [x + e * 0.9, y + e * 0.9]], A = m.st8(own(m, PAINT.black)); box(S, x + e * 0.8, y, x + w - e * 0.8, y + h, 0.12, A); box(S, x, y + e, x + w, y + h - e, 0.12, A); S.strip([...P, P[0]], () => [0.11, 0.11], 0.2, m.st8(own(m, SOLID))); };

// ── СЕВЕР ──
// иней на стекле изнутри: лист кости с оплывшим краем; писано пальцем изнутри, оттого с улицы — наизнанку
const Ec = [0.1, 2, 2.6, 2.1, 2.3, 3.4, 1.3, 3.9, 0.4, 3.3, 0, 1.9, 0.4, 0.5, 1.5, 0, 2.5, 0.7], ACC = { è: [Ec, [0.7, 5.7, 1.7, 4.7]], é: [Ec, [0.9, 4.7, 1.9, 5.7]] };
const frost = (m, at, x, y, w, h, text, seed) => {
  paper(m, at, { x, y, w, h, seed, torn: 0.45, n: 0.25, o: own(m, SOLID) }); const b = own(m, PAINT.black), S = skin(m, at), A = m.st8(b);
  if (!text) { S.fan(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832, r = 1 + 0.07 * Math.sin(a * 3 + 1); return [x + w * 0.5 + 1.5 * r * Math.cos(a), y + h * 0.52 + 1.9 * r * Math.sin(a)]; }), 0.32, A); return; }
  const rows = text.split('-'), two = rows.length > 1; rows.forEach((t, i) => { const q0 = { seed: seed + i, dance: 0.5, size: 0.06, gap: 0.9, forms: ACC }, line = t + (two && !i ? '-' : ''); let H = two ? 3.6 : 4.2, q = handLines(line, H, q0); const lim = w - 0.6; if (q.w > lim) { H *= lim / q.w; q = handLines(line, H, q0); } const x1 = x + w / 2 + q.w / 2, y1 = y + (two ? (i ? 1.2 : 4.7) : h * 0.32); draw(m, at, q.lines, b, { pen: 'finger', w: Math.max(0.34, H * 0.15), flip: -1, x: x1, y: y1, n: 0.32, seed: seed + i }); if (i === rows.length - 1) { const L = q.lines[0]; S.strip([[x1 - L[0][0], y1], [x1 - L[0][0], y + 0.4]], () => [0.1, 0.1], 0.32, A); } });   // потекло
};

// последняя ночь Браге: строка по два слова в ряд — [слова, x, y, рост, уклон]
const FADE = [['Ne frustra', 0.4, 10.05, 1.35, -0.01], ['vixisse videar', 1.5, 8.95, 1.35, -0.015], ['ne frustra', 0.9, 7.3, 1.2, -0.02], ['vixisse videar', 2, 6.2, 1.15, -0.03], ['ne frustra', 1.5, 4.75, 1.05, -0.035], ['vixisse vi', 2.7, 3.75, 1, -0.05], ['ne frustra', 2.2, 2.45, 0.95, -0.06], ['ne', 3.1, 1.1, 0.9, -0.08]];

// ── ЗАПАД ──
// восемь свидетелей Левенгука — восемь почерков: рука, наклон, нажим, рост, росчерк. f — низ листка, ширина 2.5
const BURCH = [[0.4, 5.4, 0.9, 6.2, 1, 3, 0.6, 0.2], [0.2, 6, 2, 6.8, 3, 5.6, 2, 3.8, 1, 3.4, 2.6, 3.2, 3.5, 1.7, 2.2, 0, 0, 0.3], [3.2, 0.9, 4.4, 3.6, 4.2, 0.8, 5, 0.1, 6.1, 1.2, 6.4, 3.6, 6.4, 0.6, 7.2, 0.6, 7.9, 3.8, 8.5, 3, 9.2, 3.2, 8.9, 0.8, 9.6, 0.3, 10.8, 1.6, 12, 3.4, 11, 3.9, 10.4, 1.8, 11, 0.2, 12.4, 0.7, 14, 4.4, 14.4, 6.8, 13.6, 6.9, 13.3, 4, 13.2, 0], [13.2, 1.6, 14.4, 3.5, 15.1, 2.4, 15, 0.4, 16.6, 0.5]];
const HANDS = [
  // пастор: ровно, с лёгким наклоном, как проповедь
  (m, f, b) => setType(m, f, 'Haan', b, { face: 'script', h: 0.95, x: 0.35, y: 0.5, fit: 1.95, n: 0.03 }),
  // нотариус: ломаным письмом, как в бумагах
  (m, f, b) => { setType(m, f, 'Cordes', b, { face: 'goth', h: 0.85, x: 0.3, y: 0.62, fit: 2.05, n: 0.03 }); rule(m, f, b, 0.3, 0.32, 2.35, 0.32, 0.07, 0.03); },
  // шотландец: прямо, врозь, без нажима
  (m, f, b) => write(m, f, 'Gordon', b, { pen: 'finger', h: 0.95, w: 0.13, x: 0.25, y: 0.55, fit: 2.1, gap: 2.1, n: 0.03, seed: 451 }),
  // жирно, валится влево, буквы лезут друг на друга
  (m, f, b) => write(m, f, 'Boogert', b, { pen: 'nib', h: 1.1, w: 0.19, thin: 0.4, x: 0.62, y: 0.42, fit: 1.95, gap: 1, slant: -0.28, dance: 0.3, n: 0.03, seed: 452 }),
  // француз: круто вперёд, мелко, и росчерк петлёй под именем
  (m, f, b) => { write(m, f, 'Poitevin', b, { pen: 'nib', h: 0.95, w: 0.14, thin: 0.3, x: 0.2, y: 0.78, fit: 2, gap: 1, slant: 0.5, n: 0.03, seed: 453 }); draw(m, f, [[[2.3, 0.8], [1.9, 0.42], [0.7, 0.4], [0.45, 0.62], [0.9, 0.7], [1.6, 0.3], [2.4, 0.2]]], b, { pen: 'finger', w: 0.09, n: 0.03, seed: 454 }); },
  // старик: слитно, петлями, и строка ползёт вниз
  (m, f, b) => draw(m, turned(f, 0.28, 0.66, -0.12), BURCH, b, { pen: 'finger', w: 0.1, k: 0.128, n: 0.03, seed: 455 }),
  // врач: скоро, строка вверх, конец слова уходит чертой
  (m, f, b) => { write(m, f, 'Hodenpijl', b, { pen: 'finger', h: 1, w: 0.1, x: 0.12, y: 0.45, rot: 0.11, fit: 2.1, gap: 0.8, slant: 0.42, n: 0.03, seed: 456 }); draw(m, f, [[[2.2, 0.62], [2.5, 0.6], [2.4, 0.32], [0.8, 0.18]]], b, { pen: 'finger', w: 0.08, n: 0.03, seed: 457 }); },
  // едва грамотный: каждую букву отдельно, с нажимом, как на морозе
  (m, f, b) => write(m, f, 'Petrie', b, { pen: 'finger', h: 1.1, w: 0.19, slant: -0.05, x: 0.3, y: 0.42, fit: 2.1, gap: 1.7, dance: 0.9, size: 0.12, n: 0.03, seed: 458 })];
// три тюльпана на камне: «пламя» по лепесткам — пёстрый, самый дорогой
const TULIP = [[0, 0], [0.9, 0.25], [1.35, 1.1], [1.3, 2.3], [1.55, 3.4], [0.75, 2.6], [0, 3.7], [-0.75, 2.6], [-1.55, 3.4], [-1.3, 2.3], [-1.35, 1.1], [-0.9, 0.25]];
const tulip = (m, at, x, y, rot, A, D) => { const f = turned(at, x, y, rot), S = skin(m, f); S.strip([[0, 0.1], [0.05, -1.6], [0, -3.2]], () => [0.12, 0.12], 0.3, A); S.fan([[0, 1.3], ...TULIP, TULIP[0]], 0.5, A); for (const s of [-1, 1]) { S.fan([[0, -2.9], [s * 0.9, -1.5], [s * 1.25, -0.1], [s * 0.35, -1.6]], 0.4, A); S.strip([[s * 0.95, 0.75], [s * 0.72, 1.6], [s * 1.02, 2.7]], t => [0.1 * (1 - t * 0.6), 0.1 * (1 - t * 0.6)], 0.6, D); } S.strip([[0, 0.5], [0.12, 1.5], [0, 2.9]], t => [0.2 * (1 - t * 0.8), 0.2 * (1 - t * 0.8)], 0.6, D); };

// ── ВОСТОК ──
const hina = (m, at, x, y, k, robe, hat) => { const S = skin(m, at), R1 = m.st8(own(m, robe)), W = m.st8(own(m, SOLID)), B = m.st8(own(m, PAINT.black)), p = L => L.map(([a, b]) => [x + a * k, y + b * k]); S.fan(p([[-1.5, 0], [1.5, 0], [1.15, 1], [0.35, 1.7], [-0.35, 1.7], [-1.15, 1]]), 0.3, R1); S.fan(p([[0, 0.7], [0.3, 1.7], [-0.3, 1.7]]), 0.36, W); S.dot(x, y + 2.05 * k, 0.42 * k, 0.4, W, 9); if (hat) S.fan(p([[-0.3, 2.35], [0.3, 2.35], [0.2, 3.1], [-0.12, 3.1]]), 0.44, B); else S.fan(p([[-0.5, 1.75], [-0.42, 2.4], [0, 2.62], [0.42, 2.4], [0.5, 1.75], [0.3, 2.25], [-0.3, 2.25]]), 0.44, B); };
// метки каменотёсов на песчанике: рыба, звезда, цветок, угол — по одной на камень, кто где клал
const FISHM = [[-1.6, 0.9, -1.6, -0.7, 0.2, 0.75, 1.3, 0.5, 1.8, 0, 1.3, -0.5, 0.2, -0.75, -1.6, 0.9], [1.1, 0.1, 1.25, 0.1]], STARM = [Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 2 + i * 4 * Math.PI / 5; return [1.25 * Math.cos(a), 1.25 * Math.sin(a)]; }).flat()], BLOOM = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3, p = (r, d) => [r * Math.cos(a + d), r * Math.sin(a + d)]; return [0, 0, ...p(0.8, 0.42), ...p(1.35, 0), ...p(0.8, -0.42), 0, 0]; }), TRI = [[-1.2, -0.8, 1.2, -0.8, 0, 1.2, -1.2, -0.8], [0, -0.8, 0, 1.2]], GRID = [[-1, -1, 1, -1, 1, 1, -1, 1, -1, -1], [-1, 0, 1, 0], [0, -1, 0, 1]];

export const INK = {
  // ═ юг ═
  'twohearths:south:мечеть Исфахана': [{ W: 132, rect: [30, 60.4, 37.6, 138], px: true, flat: true, far: true, draw: chain }],
  // подпись строителя мечети шейха Лотфоллы: два малых картуша по сторонам арки, на высоте глаз; читать справа налево
  'twohearths:south:мечеть Исфахана#2': [
    { cites: ['محمد رضا', 'بن استاد حسین'], W: 132, rect: [36.2, 119, 42, 126.6], px: true, flat: true, draw(m, at) { lobe(m, at, 0.1, 0, 5.6, 7.4); const o = own(m, SOLID), q = { face: 'naskh', align: 'c', x: 2.9, n: 0.24 }; setType(m, at, 'محمد رضا', o, { ...q, h: 1.3, y: 4.5, fit: 4.5 }); setType(m, at, 'بن استاد حسین', o, { ...q, h: 1.3, y: 1.8, fit: 4.8 }); } },
    { cites: ['بنا اصفهانی', '۱۰۲۸'], W: 132, rect: [6, 119, 11.8, 126.6], px: true, flat: true, draw(m, at) { lobe(m, at, 0.1, 0, 5.6, 7.4); const o = own(m, SOLID), q = { face: 'naskh', align: 'c', x: 2.9, n: 0.24 }; setType(m, at, 'بنا اصفهانی', o, { ...q, h: 1.3, y: 4.5, fit: 4.7 }); setType(m, at, '۱۰۲۸', o, { ...q, h: 1.45, y: 1.7, fit: 3 }); } }],
  // кости брошены, партия не доиграна: последняя строка рубаи — по слову на арку, справа налево
  'twohearths:south:кофейня с бадгиром': [{ cites: ['رفتیم به صندوق عدم یک یک باز'], W: 96, rect: [16, 57, 76, 66], px: true, far: true, draw(m, at) { const o = own(m, SOLID); [['رفتیم به', 52], ['صندوق عدم', 31], ['یک یک باز', 10]].forEach(([w, x], i) => setType(m, at, w, o, { face: 'nast', h: 3, x, y: 3.2, align: 'c', n: 0.16 })); } }],
  // чашка вверх дном и сорок черт: память о чашке кофе — сорок лет; писал тот, кто сидел на лавке, — мелом
  'twohearths:south:кофейня с бадгиром#2': [{ W: 96, rect: [33.6, 75.6, 38.8, 89.4], px: true, draw(m, at) { const o = own(m, SOLID), S = skin(m, at), A = m.st8(o); S.fan([[1.1, 11.2], [4, 11.2], [3.5, 13.1], [1.6, 13.1]], 0.12, A); S.strip([[0.6, 10.8], [4.5, 10.8]], () => [0.16, 0.16], 0.12, A); S.strip([[4, 12.6], [4.7, 12.4], [4.5, 11.6], [3.9, 11.5]], () => [0.14, 0.14], 0.12, A); for (let i = 0; i < 40; i++) { const g = Math.floor(i / 5), k = i % 5, x0 = 0.55 + (g % 2) * 2.35, y0 = 8 - Math.floor(g / 2) * 2.5; draw(m, at, [k < 4 ? [x0 + k * 0.44, y0, x0 + k * 0.44 + 0.08, y0 + 1.6] : [x0 - 0.2, y0 + 0.4, x0 + 1.65, y0 + 1.25]], o, { pen: 'finger', w: 0.2, n: 0.12, seed: 401 + i }); } } }],
  // занавес сказителя: художник подписал бойцов у голов — имена видят все, кроме этих двоих; по нижней кромке — строка Фирдоуси
  // правую половину занавеса закрывает соседний портал: всё стоит на левой, чёрным по полотну, мимо красного коня
  'twohearths:south:кофейня с бадгиром#3': [
    { cites: ['رستم', 'سهراب'], W: 96, rect: [24, 44, 69, 66], px: true, flat: true, far: true, draw(m, at) { const o = own(m, PAINT.black), q = { face: 'nast', align: 'c', n: 1.6 }; for (const [a, b] of [[-0.17, 0], [0.17, 0], [0, 0.17], [0, -0.17]]) { setType(m, turned(at, 4.7 + a, 13 + b, 0.05), 'رستم', o, { ...q, h: 4.7 }); setType(m, turned(at, 17.8 + a, 11.7 + b, -0.05), 'سهراب', o, { ...q, h: 3.2 }); } } },
    { cites: ['یکی داستان است پر آب چشم'], W: 96, rect: [24, 65.8, 69, 69.2], px: true, flat: true, far: true, draw(m, at) { const o = own(m, SOLID); for (const a of [-0.05, 0.05]) setType(m, at, 'یکی داستان است پر آب چشم', o, { face: 'nast', h: 1.62, x: 10.9 + a, y: 0.95, align: 'c', n: 0.8 }); } }],
  // ═ север ═
  // «не слыть, но быть» — во всю перемычку, как архитрав
  'twohearths:north:островная обсерватория': [{ says: ['NON HABERI SED ESSE'], W: 80, rect: [22.3, 32.9, 57.7, 38], px: true, flat: true, far: true, draw(m, at) { dressed(m, at, 0, 0, 35.4, 5.1); const o = own(m, PAINT.black); for (const y of [0.45, 4.65]) rule(m, at, o, 0, y, 35.4, y, 0.12, 0.08); cut(m, at, 'NON·HABERI·SED·ESSE', { h: 2.6, x: 17.7, y: 1.25, fit: 31.6, track: 0.05, edge: 0.05, n: 0.1 }); } }],
  // «глядя вверх» — над входом, «вижу низ» — по слогу на ступень; с тыла — та же мысль навыворот. На белёной стене — последняя ночь: одно и то же, как слагают стихи
  'twohearths:north:островная обсерватория#2': [
    { says: ['SUSPICIENDO DESPICIO'], W: 80, rect: [30, 47.2, 42, 69.6], px: true, flat: true, far: true, draw(m, at) { dressed(m, at, 0.1, 19.4, 11.8, 2.8); cut(m, at, 'SUSPICIENDO', { h: 1.75, x: 6, y: 19.95, fit: 10.8, edge: 0.05, n: 0.1 }); const o = own(m, SOLID); [['DE', 12.5], ['SPI', 9.85], ['CI', 6.55], ['O', 3.85]].forEach(([s, y]) => setType(m, at, s, o, { face: 'roman', h: 1.5, x: 6.35, y, align: 'c', track: 0.1, n: 0.2 })); } },
    // пять раз одно и то же, с каждым разом короче и ниже; на последнем слове перо сползло по стене
    { says: ['NE FRUSTRA VIXISSE VIDEAR'], W: 80, rect: [43.4, 57, 55, 68.6], px: true, draw(m, at) { const o = own(m, PAINT.black); FADE.forEach(([s, x, y, h, rot], i) => write(m, at, s, o, { pen: 'nib', h, w: 0.13, thin: 0.42, x, y, rot, slant: 0.16 + 0.04 * (i % 3), dance: 0.7 + i * 0.15, size: 0.07 + i * 0.012, gap: 1.2, space: 2.8, n: 0.14, seed: 361 + i })); draw(m, at, [[[3.95, 1.05], [4.35, 0.95], [4.6, 0.5], [4.68, -0.3], [4.62, -1.4]]], o, { pen: 'finger', w: 0.13, n: 0.14, seed: 370 }); } },
    { cites: ['DESPICIENDO SUSPICIO'], w: 70, h: 7, at: ['b', 36, 40], far: true, flat: true, draw(m, at) { dressed(m, at, 0, 0, 70, 7); const o = own(m, PAINT.black); for (const y of [0.7, 6.3]) rule(m, at, o, 0, y, 70, y, 0.25, 0.08); setType(m, at, 'DESPICIENDO·SUSPICIO', o, { face: 'roman', x: 35, align: 'c', n: 0.12, h: 3.8, y: 1.6, fit: 65 }); } }],
  // Декарт в библиотеке, январь 1650, пять утра: «мысли людей замерзают здесь, как вода». По слову на окно; крайнее протёрто — смотрел
  'twohearths:north:замок-библиотека': [{ cites: ['les pensées des hommes se gèlent ici'], W: 126, rect: [10, 89.6, 120, 99.4], px: true, flat: true, far: true, draw(m, at) { [[2, 5.2, ''], [13, 4.2, 'ici'], [23, 5.2, 'gè-lent'], [34, 4.2, 'se'], [73, 4.2, 'hom-mes'], [83, 5.2, 'des'], [93, 5.2, 'pen-sées'], [103, 6.2, 'les']].forEach(([x, w, s], i) => frost(m, at, x, 0.8, w, 8.4, s, 420 + i)); } }],
  // Кодекс Гигас выбросили из окна, книга зашибла прохожего: подошвы из-под переплёта и шляпа поодаль
  'twohearths:north:замок-библиотека#2': [{ W: 126, rect: [64, 134, 98, 143.8], px: true, flat: true, draw(m, at) {
    const S = skin(m, at), o = own(m, PAINT.black), e = own(m, SOLID); for (const [x, r] of [[18.2, 0.3], [21, -0.4]]) { const g = turned(at, x, 0.15, r), f = (u, v, n) => g(u * 0.78, v * 0.78, n), Q = skin(m, f), P = [[-0.75, 0], [0.75, 0], [0.62, 1], [1, 2], [0.75, 3.3], [0, 3.8], [-0.75, 3.3], [-1, 2], [-0.62, 1]]; Q.fan(P, 0.5, m.st8(own(m, IRON))); Q.strip([...P, P[0]], () => [0.13, 0.13], 0.6, m.st8(o)); Q.strip([[-0.62, 1], [0.62, 1]], () => [0.12, 0.12], 0.6, m.st8(o)); for (const [a, b] of [[-0.35, 0.4], [0.35, 0.4], [-0.35, 2.4], [0.35, 2.4], [0, 1.8], [0, 3]]) Q.dot(a, b, 0.11, 0.6, m.st8(o), 6); }
    const g = turned(at, 5, 0.7, -0.38), f = (u, v, n) => g(u * 1.35, v * 1.35, n), H = skin(m, f), B = m.st8(o), W = m.st8(e); H.fan([[-1.3, 0.2], [1.3, 0.2], [1.05, 2], [0.2, 2.25], [-1.05, 2]], 0.4, B); H.fan([[-2.7, 0], [2.7, 0], [2.2, 0.45], [-2.2, 0.45]], 0.5, B); H.strip([[-1.28, 0.7], [1.28, 0.7]], () => [0.14, 0.14], 0.6, W); H.strip([[-1.3, 0.4], [-1.05, 2], [0.2, 2.25], [1.05, 2], [1.3, 0.4]], () => [0.09, 0.09], 0.6, W); H.strip([[-2.7, 0], [2.7, 0]], () => [0.09, 0.09], 0.6, W); } }],
  // ═ запад ═
  // дом, отданный за три тюльпана (Хорн, 1633): камень с ними — в щипце, где дома носят имя
  'twohearths:west:дом с печью': [
    { W: 48, rect: [16.6, 26, 31.4, 36.6], px: true, flat: true, far: true, draw(m, at) { dressed(m, at, 0, 0, 14.8, 10.6, { n: 0.3 }); const S = skin(m, at), D = m.st8(own(m, PAINT.black)), A = m.st8(own(m, SOLID)); box(S, 0.8, 0.8, 14, 9.8, 0.4, D); const f = (u, v, n) => at(u, v, n + 0.45); tulip(m, f, 7.4, 5, 0, A, D); tulip(m, f, 3.7, 4.5, 0.2, A, D); tulip(m, f, 11.1, 4.5, -0.2, A, D); S.strip([[1.6, 1.35], [13.2, 1.35]], () => [0.16, 0.16], 0.8, A); } },
    { cites: ['bene vixit, bene qui latuit'], w: 38, h: 9.4, side: 'lr', up: [10, 40, 17], draw(m, at) { const id = m.id(); for (const [o, d, w, n] of [[PAINT.black, 0.2, 0.25, 0.1], [SOLID, 0, 0.17, 0.2]]) { const q = { pen: 'finger', w, dance: 0.4, size: 0.06, n, slant: 0.1, h: 3.2 }; write(m, at, 'BENE VIXIT', { ...o, id }, { ...q, x: 0.6 + d, y: 5.4 - d, seed: 431 }); write(m, at, 'BENE QUI LATUIT', { ...o, id }, { ...q, x: 1.4 + d, y: 0.8 - d, fit: 35, seed: 432 }); } } }],
  // «Бог, или природа» — железными анкерами: так в Голландии стягивают стены с балками и ставят год. Дверь заперта снаружи; в фрамуге — его лист
  'twohearths:west:мастерская линз': [
    { says: ['DEUS SIVE NATURA'], w: 80, h: 64, side: 'r', up: [30, 130, 64], far: true, draw(m, at) { const S = skin(m, at), o = own(m, PAINT.black), A = m.st8(o), B = m.st8(own(m, SOLID)); [['DEUS', 46, 13, 16], ['SIVE', 25, 15, 15.5], ['NATURA', 4, 4, 12.6]].forEach(([t, y, x0, d]) => [...t].forEach((c, i) => { const x = x0 + i * d; write(m, at, c, o, { pen: 'finger', h: 13, w: 0.2, x, y, n: 0.5, seed: 470 + i }); S.dot(x + 3.8, y + 6.5, 1.7, 0.7, A, 8); S.dot(x + 3.8, y + 6.5, 0.7, 0.8, B, 6); })); } },
    { cites: ['VLTIMI BARBARORVM'], W: 76, rect: [55, 66, 64, 96], px: true, flat: true, draw(m, at) {
      dressed(m, at, 0.3, 26.2, 8.4, 2.8, { n: 2.6 }); const b = own(m, PAINT.black); setType(m, at, 'VLTIMI', b, { face: 'roman', h: 0.95, x: 4.5, y: 27.75, align: 'c', track: 0.12, n: 2.7 }); setType(m, at, 'BARBARORVM', b, { face: 'roman', h: 0.95, x: 4.5, y: 26.5, align: 'c', fit: 7.7, n: 2.7 });
      const S = skin(m, at), I = m.st8(own(m, SOLID)), N = m.st8(own(m, PAINT.black)); box(S, -1.4, 13.4, 10.2, 14.4, 0.8, I); for (const x of [-0.8, 9.6]) S.dot(x, 13.9, 0.26, 0.9, N, 6); S.strip([[6.5, 13.9], [6.5, 12.5], [8.1, 12.5], [8.1, 13.9]], () => [0.17, 0.17], 1, I); box(S, 6, 10.1, 8.6, 12.4, 1, I); S.dot(7.3, 11.4, 0.36, 1.1, N, 7); S.strip([[7.3, 11.3], [7.3, 10.5]], () => [0.14, 0.14], 1.1, N); ring(S, 7.3, 8.6, 0.5, 0.55, 0.15, 1.3, I, 8); S.strip([[7.3, 9.1], [7.3, 10.7]], () => [0.15, 0.15], 1.3, I); } }],
  // «ни с чьих слов» — а под девизом на бечёвке восемь свидетельств: пастор, нотариус, врач… подписались, что видели (1677)
  'twohearths:west:мастерская линз#2': [
    { says: ['NULLIUS IN VERBA'], W: 50, rect: [7.4, 39.5, 34.8, 41.4], px: true, flat: true, far: true, draw(m, at) { setType(m, at, 'NULLIUS IN VERBA', own(m, SOLID), { face: 'roman', h: 1.3, x: 13.7, y: 0.32, align: 'c', fit: 24, n: 1 }); } },
    { cites: ['Haan', 'Cordes', 'Gordon', 'Boogert', 'Poitevin', 'Burch', 'Hodenpijl', 'Petrie'], W: 50, rect: [8.6, 41.2, 34.2, 44.8], px: true, flat: true, draw(m, at) { const s0 = own(m, SOLID); rule(m, at, s0, 0, 3.3, 25.6, 3.35, 0.08, 0.3); HANDS.forEach((hand, i) => { const f = paper(m, at, { x: 0.3 + i * 3.16, y: 0.05 + (i % 3) * 0.1, w: 2.75 - (i === 2 ? 0.25 : 0), h: 3.15 - (i % 3 === 1 ? 0.3 : 0), seed: 440 + i, torn: 0.06, rot: [0.02, -0.03, 0.015, -0.01, 0.035, -0.02, 0.01, -0.03][i], n: 0.4, o: { ...SOLID, id: m.id() } }), b = { ...PAINT.black, id: m.id() }; bars(m, f, b, { x: 0.3, y: 2.5, w: 1.9, rows: 2 + (i % 3 === 1 ? 0 : 1), lead: 0.36, t: 0.1, seed: 450 + i }); hand(m, f, b); }); } },
    { says: ['DIERTGENS'], W: 50, rect: [37.6, 46.4, 41.4, 51.6], px: true, flat: true, draw(m, at) { const id = m.id(), f = paper(m, at, { x: 0.15, y: 0.1, w: 3.5, h: 5, seed: 343, torn: 0.08, rot: 0.02, n: 0.3, o: { ...SOLID, id } }), b = { ...PAINT.black, id: m.id() }; setType(m, f, 'diertgens', b, { face: 'script', h: 0.95, x: 0.3, y: 3.75, fit: 2.9, n: 0.03 }); draw(m, f, K.ANIMALCULES, b, { pen: 'finger', w: 0.09, x: 0.35, y: 0.75, k: 0.47, n: 0.03, seed: 344 }); } }],
  // ═ восток ═
  // лист на столбе: первая строфа справа, прочие семь не дошли. На окне уже куклы — дом стал таким, как сказано
  'twohearths:east:хижина Басё': [
    { says: ['kusa no to mo', 'sumikawaru yo zo', 'hina no ie'], W: 66, rect: [31, 30.4, 36.6, 36.4], px: true, flat: true, draw(m, at) { const id = m.id(), f = paper(m, at, { x: 0.1, y: 0.1, w: 5.4, h: 5.7, seed: 301, torn: 0.07, rot: -0.025, n: 0.5, o: { ...SOLID, id } }), b = { ...PAINT.black, id: m.id() }, q = { h: 0.9, gap: 0.02, wob: 0.1, n: 0.04 }; column(m, f, '草の戸も', b, { ...q, x: 4.55, top: 5.3, seed: 302 }); column(m, f, '住替る代ぞ', b, { ...q, x: 3.45, top: 5, seed: 303 }); column(m, f, 'ひなの家', b, { ...q, x: 2.35, top: 4.7, seed: 304 }); skin(m, f).dot(2.7, 5.45, 0.14, 0.05, m.st8(b), 6); } },
    { W: 66, rect: [22, 33.2, 30.6, 38], px: true, flat: true, draw(m, at) { hina(m, at, 2.3, 0.5, 1.25, RED, true); hina(m, at, 6.1, 0.5, 1.2, { tone: 0.5, code: 0, emis: 0 }, false); } }],
  // указ заставы: «проходящим — снять шляпы и платки… женщин — сличать»; под ним, на заборе, ребёнок оставил лицо
  'twohearths:east:застава сэкисё': [
    { cites: ['定', '關所を出入る輩', '笠頭巾をとらせて', '通すへき事', '乘物にて出入る輩', '戸をひらかせて', '通すへき事'], W: 120, rect: [8, 24, 32, 35], px: true, flat: true, far: true, draw(m, at) { dressed(m, at, 0, 0, 24, 11, { n: 0.25 }); const f = (u, v, n) => at(u, v, n + 0.3), b = own(m, PAINT.black), q = { gap: 0.02, wob: 0.05, n: 0.05 }; for (const y of [3.7, 7.4]) rule(m, f, { ...PAINT.ash, id: m.id() }, 0, y, 24, y, 0.07, 0.01); column(m, f, '定', b, { ...q, x: 17.9, top: 8.9, h: 2.2, seed: 310 }); [['一關所を出入る輩', 15], ['笠頭巾をとらせて', 12.6], ['通すへき事', 10.2], ['一乘物にて出入る', 6.8], ['輩戸をひらかせて', 4.4], ['通すへき事', 2]].forEach(([s, x], i) => column(m, f, s, b, { ...q, x, top: 10.4, h: 1.22, seed: 311 + i })); } },
    { W: 120, rect: [12, 60, 24, 73], px: true, draw(m, at) { draw(m, at, K.HENOHENO, own(m, SOLID), { pen: 'chalk', w: 0.42, x: 1.4, y: 1.6, k: 1.25, crumb: 0.05, seed: 305 }); } }],
  // под мавзолеем подписался один — каллиграф; каменотёсы, кто не знал грамоты, — рыбой, звездой, цветком: по метке на камень кромки
  'twohearths:east:Тадж-Махал': [{ W: 192, rect: [40, 299, 152, 304.6], px: true, flat: true, draw(m, at) { [[FISHM, 9, 1.25], [STARM, 19.4, 1.3], [BLOOM, 39.2, 1.25], [TRI, 49.6, 1.2], [FISHM, 59.4, -1.25], [GRID, 69.2, 1.15], [BLOOM, 79.4, 1.25], [STARM, 99.2, 1.3]].forEach(([L, x, k], i) => { const Q = { pen: 'finger', x, y: 2.9, k: Math.abs(k), flip: Math.sign(k), seed: 460 + i }; draw(m, (u, v, n) => at(u + 0.16, v - 0.16, n), L, own(m, PAINT.black), { ...Q, w: 0.42, n: 0.1 }); draw(m, at, L, own(m, SOLID), { ...Q, w: 0.32, n: 0.2 }); }); } }],
  // ═ равнина ═
  // острог: «до самыя смерти» — в яме, при свече; ответ — её рукой по тыну, буква на бревно, прочь по дороге. У ворот — бердыш, в топорище заклеен лист
  'twohearths:plain:острог с ямой': [
    { says: ['МАРКОВНА, ДО САМЫЯ', 'СМЕРТИ!'], W: 92, rect: [15.8, 64, 32, 73.4], px: true, flat: true, far: true, draw(m, at) { const o = own(m, SOLID), q = { pen: 'nib', w: 0.17, n: 0.2, dance: 0.35, size: 0.05, gap: 1.3 }; write(m, at, 'Марковна,', o, { ...q, h: 2.5, x: 0.6, y: 6.5, fit: 11.4, seed: 323 }); write(m, at, 'до самыя', o, { ...q, h: 2.4, x: 1.4, y: 3.5, fit: 11.4, seed: 324 }); write(m, at, 'смерти!', o, { ...q, h: 2.4, x: 4.6, y: 0.5, fit: 11, seed: 325 }); } },
    { says: ['ИНО ЕЩЁ ПОБРЕДЁМ'], W: 92, rect: [39, 44, 91, 50.6], px: true, far: true, draw(m, at) { const o = own(m, SOLID); [...'ИНО ЕЩЕ ПОБРЕДЕМЪ'].forEach((c, i) => { if (c !== ' ') write(m, at, c, o, { pen: 'chalk', h: 2.7, w: 0.17, x: 1.5 + i * 3, y: 1.6 + (i & 1 ? 0.5 : 0) + 0.06 * i, align: 'c', fit: 2.3, dance: 0.2, crumb: 0.07, n: 0.12, seed: 340 + i }); }); } },
    { W: 92, rect: [35.6, 41, 39.6, 62], px: true, flat: true, draw(m, at) { const S = skin(m, at), I = m.st8(own(m, SOLID)), D = m.st8(own(m, PAINT.black)), O = m.st8(own(m, { tone: 0.62, code: 0, emis: 0 })); S.strip([[1.2, 0.2], [2.4, 19.6]], () => [0.26, 0.26], 0.6, O); S.fan([[2.55, 19.9], [2.1, 20.6], [0.9, 20.2], [0.1, 18.4], [-0.1, 16], [0.5, 13.6], [1.75, 12.6], [1.6, 14.4], [1.75, 17], [2.25, 18.6]], 0.7, I); box(S, 1.2, 6.6, 1.9, 9.6, 0.75, D); const f = turned(at, 1.62, 7.3, 0.14), Q = skin(m, f); box(Q, -0.2, 0, 0.75, 3.1, 0.9, I); Q.strip([[0.28, 0.1], [0.28, 3]], () => [0.05, 0.05], 1, D); } }],
  // погост стоит своей формой (ringthings.js), чертежа у него нет: места — рукой. Иван — ножом по одному венцу, на высоте глаз; колхоз — трафаретом над задней дверью, что вровень с землёй: туда подъезжали возы
  'twohearths:plain:шатровая церковь': [
    { says: ['ГОСПОДИ ПОМОЗИ РАБУ', 'СВОЕМУ ИВАНУ'], w: 88, h: 5.6, at: ['f', 0, 23.2], draw(m, at) { write(m, at, 'ГИ ПОМОЗИ РАБУ СВОЕМУ ИВАНУ', own(m, SOLID), { pen: 'scratch', dark: SOLID, h: 3.7, w: 0.14, x: 2, y: 0.4, fit: 76, dance: 0.3, size: 0.05, gap: 1.35, n: 0.14, seed: 332 }); titlo(m, at, own(m, SOLID), 1.8, 7.6, 4.7, 0.4); draw(m, at, K.CROSS8, own(m, SOLID), { pen: 'finger', w: 0.42, x: 82, y: 0.1, k: 0.62, n: 0.1, seed: 331 }); } },
    { says: ['СКЛАД № 2'], w: 32, h: 25, at: ['r', 0, 31], far: true, draw(m, at) { const o = own(m, SOLID), b = { tone: 0.2, code: 0, emis: 0, id: o.id }; setType(m, at, 'СКЛАД', o, { face: 'poster', h: 10, x: 16, y: 13.4, align: 'c', fit: 29, track: 0.08, bridge: b, n: 0.14 }); setType(m, at, '№ 2', o, { face: 'poster', h: 10, x: 16, y: 0.8, align: 'c', track: 0.12, n: 0.14 }); } }],
};
