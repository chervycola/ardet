// ═══════════════════════════════════════
// НАДПИСИ ЭПОХ · кольцо 8: неон. Правила записи — epochink.js; логика каждой постройки, образцы и источники — weave/WRITING_2026-12-29.md
// ═══════════════════════════════════════
import { C, PAINT, write, draw, skin, rule, setType, stack, plate, banner, turned, neon, MARKS as K, own, cut, leaf } from './epochkit.js';
const letters = { D: [[0, 0, 0, 6, 1.6, 6, 3, 4.6, 3, 1.4, 1.6, 0, 0, 0]], E: [[3, 6, 0, 6, 0, 0, 3, 0], [0, 3, 2.4, 3]], N: [[0, 0, 0, 6, 3, 0, 3, 6]], T: [[0, 6, 3.2, 6], [1.6, 6, 1.6, 0]], I: [[0.3, 0, 0.3, 6]], S: [[3, 5, 2.2, 6, 0.9, 6, 0.1, 5, 0.4, 3.7, 1.5, 3.1, 2.7, 2.4, 3, 1.2, 2.1, 0, 0.9, 0, 0, 1]], 2: [[0, 4.8, 0.8, 6, 2.2, 6, 3, 4.8, 2.6, 3.4, 0, 0, 3.1, 0]], '/': [[0, -0.6, 2, 6.6]], F: [[3, 6, 0, 6, 0, 0], [0, 3, 2.4, 3]], '→': [[0, 3, 4.6, 3], [3, 4.8, 4.8, 3, 3, 1.2]] };
const tubes = (s, k, x, y) => { let u = x; return [...s].flatMap(c => { const g = letters[c]; if (!g) { u += 2.2 * k; return []; } const L = g.map(l => { const P = []; for (let i = 0; i < l.length; i += 2) P.push([u + l[i] * k, y + l[i + 1] * k]); return P; }), w = Math.max(...g.flatMap(l => l.filter((_, i) => i % 2 === 0))); u += (w + 1.3) * k; return L; }); };

const BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };   // сплошные: строки экрана рвут тонкую черту
// рука, что учится заново: строка набора, сдвинутая дрожью; k — насколько трясёт
const shaky = (at, k, s = 0) => (u, v, n) => at(u + Math.sin(v * 5.1 + s) * k * 0.6 + Math.sin(u * 2.3 + s * 3) * k * 0.3, v + Math.sin(u * 3.7 + s) * k + Math.sin(u * 9.1 + s * 2) * k * 0.5, n);
// вниз головой: лежат на крыше и пишут, свесившись, — для них верх там, где земля
const over = (at, w, h) => (u, v, n) => at(w - u, h - v, n);
// обод: тридцать две буквы палиндрома, по две на каждую из шестнадцати люлек; снизу вверх и снова вниз — с любой стороны одно и то же
const GIRUM = 'INGIRUMIMUSNOCTEETCONSUMIMURIGNI';

export const INK = {
  // ── юг ──
  // Бейрут: в доме снайперов по всей длине коридора — «ад», одной чертой. Шёл и не отпускал кнопку; колонны вестибюля режут слово
  'neon:south:отель-пластина': [
    { cites: ['جهنم'], W: 144, rect: [47, 118, 113, 143], px: true, far: true, draw(m, at) { const id = m.id(), o = { ...PAINT.white, id, dust: id }, p = { pen: 'spray', w: 1.55, n: 0.14, drip: 0.75, dust: 0.7 };
      draw(m, at, [[[52, 18.2], [56, 18.6], [60.5, 17.4], [57, 14.4], [53.5, 11.6], [45.6, 11]]], o, { ...p, seed: 901 }); draw(m, at, [[[55.6, 7.6], [55.7, 7.5]]], o, { ...p, w: 2.3, seed: 902 });
      draw(m, at, [[[41.6, 11], [37.4, 11], [35.4, 15.4], [31.8, 18], [28.4, 16.2], [29.6, 12.8], [32.8, 10], [35, 7], [33, 3.8], [29.2, 4], [28, 7.4], [30.4, 10.6], [28, 11.2], [24.4, 11.2]]], o, { ...p, seed: 903 });
      draw(m, at, [[[20.6, 11.2], [18, 11.2], [17.4, 16], [16.8, 11.2], [11.4, 11.2], [9.6, 15.2], [6, 15.4], [4.8, 12], [7.2, 9.6], [10, 10.8]], [[5, 12], [3.6, 9.4], [3.2, 2.4]]], o, { ...p, seed: 904 }); draw(m, at, [[[17.4, 20], [17.5, 19.9]]], o, { ...p, w: 2.3, seed: 905 }); } }],
  // «Сен-Жорж» говорит своим плакатом
  'neon:south:отель-пластина#2': [],
  // Каир: «в долг нельзя, дядюшка Авось помер» — промасленный картон у двери; а столик с биркой наливают даром
  'neon:south:кофейня Махфуза': [
    { cites: ['الشكك ممنوع', 'عم عشم مات'], W: 96, rect: [60.4, 72.2, 67.2, 78.4], px: true, flat: true, draw(m, at) { const s = leaf(m, at, { w: 6.6, h: 5.8, seed: 911, torn: 0.05, rot: -0.03, nails: 1, o: BONE });   // гвоздь один, в просвете: над буквой он читался бы точкой
      setType(m, s.S, 'الشكك ممنوع', s.o, { face: 'arab', h: 1.5, x: 3.3, y: 3.2, align: 'c', fit: 5.4 }); setType(m, s.S, 'عم عشم مات', s.o, { face: 'arab', h: 1.5, x: 3.3, y: 1.1, align: 'c', fit: 5 }); } }],
  // после ножа старик заново учился писать: каждое утро — своё имя и имена дочерей
  'neon:south:кофейня Махфуза#2': [
    { cites: ['نجيب محفوظ', 'أم كلثوم نجيب محفوظ', 'فاطمة نجيب محفوظ', '١٩٩٥/٩/٤'], W: 96, rect: [19.8, 67.8, 26.2, 76], px: true, flat: true, draw(m, at) { const s = leaf(m, at, { w: 6, h: 7.8, seed: 921, torn: 0, rot: 0.03, nails: 0, o: BONE }); for (let i = 1; i < 7; i++) rule(m, s.S, { ...PAINT.lime, id: s.id }, 0.3, i * 1.08, 5.7, i * 1.08, 0.05, 0.01); [['نجيب محفوظ', 3.5, 0.17], ['أم كلثوم نجيب محفوظ', 5.1, 0.1], ['فاطمة نجيب محفوظ', 4.8, 0.08], ['١٩٩٥/٩/٤', 2.4, 0.05]].forEach(([t, w, k], i) => setType(m, shaky(s.S, k, i * 1.7), t, s.o, { face: 'arab', h: 1, x: 5.6 - w, y: 5.9 - i * 1.72, fit: w, n: 0.03 })); } }],
  // Паломарес, 1966: в море потеряли водородную бомбу, министр вышел купаться перед камерами. Пляж так и звался — Сдирайшкуру
  'neon:south:пляж «аренда солнца»': [
    { cites: ['PLAYA DE QUITAPELLEJOS'], W: 114, rect: [4, 56.4, 29, 67], px: true, draw(m, at) { const o = own(m, BONE), p = { pen: 'brush', w: 0.2, dance: 0.16, size: 0.03, n: 0.12, drip: 0.25 }; write(m, at, 'PLAYA DE', o, { ...p, h: 2.6, x: 12.5, y: 6.6, align: 'c', seed: 931 }); write(m, at, 'QUITAPELLEJOS', o, { ...p, h: 4.2, x: 12.5, y: 2.4, align: 'c', fit: 23.4, seed: 932 }); } }],
  // ── север ──
  // геологическая служба, 1958: «можно исключить, что там найдутся уголь, нефть или сера» — по кромке палубы, где у платформы имя; под палубой — полотнище 1995-го. Обе стороны потом поправили свои цифры
  'neon:north:нефтяная платформа': [
    { cites: ['MAN KAN SE BORT FRA MULIGHETEN FOR AT DET SKAL FINNES'], W: 126, rect: [3, 77, 113, 81], px: true, flat: true, far: true, draw(m, at) { setType(m, at, 'MAN KAN SE BORT FRA MULIGHETEN FOR AT DET SKAL FINNES', own(m, PAINT.black), { face: 'poster', h: 2.5, x: 55, y: 0.75, align: 'c', track: 0.16, fit: 104, n: 0.4 }); } },
    { cites: ['KULL, OLJE ELLER SVOVEL'], W: 126, rect: [27, 102, 92, 105], px: true, flat: true, far: true, draw(m, at) { for (const [s, x, al, w] of [['KULL, OLJE', 18, 'r', 10.8], ['ELLER SVOVEL', 40.7, 'l', 11]]) setType(m, at, s, own(m, PAINT.black), { face: 'poster', h: 2, x, y: 0.5, align: al, track: 0.05, fit: w, n: 0.4 }); } },
    { cites: ['SAVE THE NORTH SEA'], W: 126, rect: [27.6, 83, 53.6, 99], px: true, flat: true, far: true, draw(m, at) { const f = banner(m, at, { x: 2.8, y: 2.6, w: 20.4, h: 11.6, sag: 0.4, belly: 0.8, seed: 941, o: BONE }), o = own(m, PAINT.black); setType(m, f, 'SAVE THE', o, { face: 'poster', h: 4, x: 10.2, y: 6.5, align: 'c', fit: 16.4, n: 0.7 }); setType(m, f, 'NORTH SEA', o, { face: 'poster', h: 4, x: 10.2, y: 1.3, align: 'c', fit: 18, n: 0.7 }); } }],
  // та, что легла на бок 27 марта 1980 года. Только имя
  'neon:north:нефтяная платформа#2': [
    { cites: ['ALEXANDER L. KIELLAND'], W: 126, rect: [55, 88, 61, 91], px: true, flat: true, far: true, draw(m, at) { const f = turned(at, -38.6, 18.1, -0.371), q = { face: 'poster', h: 4.3, track: 0.16, x: 0, y: -2.1 }, k = own(m, PAINT.black);
      // по всей кромке, под её уклоном; тёмная кайма — чтобы имя держалось и на светлой палубе
      for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) setType(m, (u, v, n) => f(u + a, v + b, n), 'ALEXANDER L. KIELLAND', k, { ...q, n: 1.8 }); setType(m, f, 'ALEXANDER L. KIELLAND', own(m, BONE), { ...q, n: 2.6 }); } }],
  // дом собран для французского консула: «R F» с фригийским колпаком, имя и год — над дверью
  'neon:north:домик Хёвди': [
    { cites: ['R F'], W: 114, rect: [54, 50, 74, 60], px: true, flat: true, far: true, draw(m, at) { const id = m.id(), q = { face: 'roman', h: 7.6, y: 1.1, align: 'c', n: 0.5, way: 'cast', depth: 1, side: { ...PAINT.black, id } }; setType(m, at, 'R', { ...PAINT.black, id }, { ...q, x: 4.2 }); setType(m, at, 'F', { ...PAINT.black, id }, { ...q, x: 16 });
      const S = skin(m, at), A = m.st8(own(m, RED)), k = (u, v) => [10.7 + u * 1.5, 2.4 + v * 1.9]; S.fan([k(-1.2, 0.4), k(1.2, 0.4), k(1.3, 1.4), k(0.8, 2.5), k(-0.2, 2.9), k(-1, 2)], 0.7, A); S.fan([k(-1, 2), k(-0.2, 2.9), k(-1, 3.1), k(-1.6, 2.6), k(-1.7, 1.7), k(-1.3, 1.5)], 0.72, A); rule(m, at, { ...PAINT.black, id }, ...k(-1.3, 0.15), ...k(1.35, 0.15), 0.9, 0.8); } },
    { cites: ['BRILLOUIN', '1909'], W: 114, rect: [30, 78.2, 59, 85.8], px: true, flat: true, far: true, draw(m, at) { const k = own(m, PAINT.black), o = own(m, BONE); for (const [t, h, y, fit] of [['BRILLOUIN', 3.3, 3.9, 25], ['1909', 2.7, 0.5, 8.6]]) { const q = { face: 'roman', h, x: 15, y, align: 'c', track: 0.12, fit };
      // литые, с тенью: черта вдвое, кайма ночью стены
      for (const [a, b] of [[-0.4, -0.45], [0.55, -0.45], [0.55, 0.3], [-0.4, 0.3]]) setType(m, (u, v, n) => at(u + a, v + b, n), t, k, { ...q, n: 0.5 }); for (const a of [0, 0.18]) setType(m, (u, v, n) => at(u + a, v, n), t, o, { ...q, n: 1.2 }); } } }],
  // министерство устало отвечать журналистам: лист у двери второго дома
  'neon:north:домик Хёвди#2': [
    { cites: ['We do not confirm or deny that the Höfði has a ghost.'], W: 114, rect: [75, 91.6, 80.8, 100.4], px: true, flat: true, draw(m, at) { const s = leaf(m, at, { w: 5.5, h: 8.4, seed: 951, torn: 0, rot: 0.015, nails: 2, o: BONE }); ['We do not', 'confirm or', 'deny that', 'the Höfði', 'has a', 'ghost.'].forEach((r, i) => setType(m, s.S, r, s.o, { face: 'type', h: 0.53, x: 0.42, y: 6.5 - i * 1.02, n: 0.03 })); } }],
  // Москва, 2000: метро этот плакат не взяло — на ангаре он во весь пояс
  'neon:north:мебельный ангар': [
    { cites: ['КАЖДЫЙ ДЕСЯТЫЙ ЕВРОПЕЕЦ СДЕЛАН НА НАШЕЙ КРОВАТИ'], W: 144, rect: [21, 43.8, 129, 50], px: true, flat: true, far: true, draw(m, at) { setType(m, at, 'КАЖДЫЙ ДЕСЯТЫЙ ЕВРОПЕЕЦ СДЕЛАН НА НАШЕЙ КРОВАТИ', own(m, PAINT.black), { face: 'poster', h: 3.7, x: 53, y: 1.25, align: 'c', track: 0.1, fit: 99, n: 0.4 }); } }],
  // ── запад ──
  // щит штата Калифорния, 1998: те же два всадника, на том же месте. Говорит левый, кашляет правый; шов щита между ними
  'neon:west:щит с ковбоями': [
    { cites: ['I MISS MY LUNG,'], W: 114, rect: [6, 50.4, 57, 61.6], px: true, flat: true, far: true, draw(m, at) { setType(m, at, 'I miss my lung,', own(m, BONE), { face: 'poster', h: 6.2, x: 10.4, y: 2.2, track: 0.03, fit: 38.6, n: 0.4 }); } },
    { cites: ['BOB.'], W: 114, rect: [59, 50.4, 108, 61.6], px: true, flat: true, far: true, draw(m, at) { setType(m, at, 'Bob.', own(m, BONE), { face: 'poster', h: 6.2, x: 24.5, y: 2.2, align: 'c', track: 0.03, n: 0.4 }); } }],
  // стояли на карнизе, лицом к нарисованному рту: австралийцы правили рекламу баллончиком и подписывались
  'neon:west:щит с ковбоями#2': [
    { cites: ["YOU'RE COUGHING", 'BUGA UP'], W: 114, rect: [62, 44, 109, 65], px: true, flat: true, far: true, draw(m, at) { const id = m.id(), o = { ...RED, id, dust: id }, p = { pen: 'spray', w: 0.17, slant: 0.1, dance: 0.5, size: 0.07, gap: 1.5, n: 0.14, drip: 0.7 }; write(m, at, "YOU'RE", o, { ...p, h: 5.4, x: 3, y: 13, seed: 961 }); write(m, at, 'COUGHING', o, { ...p, h: 5.4, x: 5, y: 5.8, fit: 38, rot: 0.02, seed: 962 }); const jd = m.id(); write(m, at, 'BUGA UP', { ...PAINT.black, id: jd, dust: jd }, { ...p, h: 2.4, w: 0.2, x: 30, y: 13.2, drip: 0.2, seed: 963 }); } }],
  // парк, который не открылся: доска под аркой и обод. Палиндром старый, фильм с этим именем — 1978 года: «кружим в ночи, и нас пожирает огонь»
  'neon:west:колесо обозрения': [
    { cites: ['IN GIRUM IMUS NOCTE ET CONSUMIMUR IGNI'], W: 88, rect: [15, 10, 86.2, 56], px: true, flat: true, far: true, draw(m, at) { const o = own(m, RED), sd = own(m, PAINT.soot), R = 29.8; [...GIRUM].forEach((ch, i) => { const bay = Math.floor(i / 2), a = -Math.PI / 2 - (bay * 22.5 + 11.25 + (i % 2 ? 2.9 : -2.9)) * Math.PI / 180; setType(m, turned(at, 35.6 + Math.cos(a) * R, 10.4 + Math.sin(a) * R, a - Math.PI / 2), ch, o, { face: 'poster', h: 3.6, x: 0, y: 0, align: 'c', sx: 1.05, n: 1.6, way: 'cast', depth: 0.9, side: sd }); }); } },
    { says: ['ОТКРЫТИЕ 1 МАЯ'], W: 88, rect: [40.6, 63.6, 60.8, 67.4], px: true, flat: true, far: true, draw(m, at) { setType(m, at, 'ОТКРЫТИЕ 1 МАЯ', own(m, BONE), { face: 'poster', h: 2.5, x: 10.1, y: 0.65, align: 'c', fit: 18.6, n: 0.2 }); } },
    { says: ['СТАЛКЕР БЫЛ ТУТ'], W: 88, rect: [76, 87.4, 86, 91], px: true, draw(m, at) { const id = m.id(), o = { ...PAINT.white, id, dust: id }, p = { pen: 'spray', w: 0.17, slant: 0.16, dance: 0.4, size: 0.06, gap: 1.5, n: 0.1, drip: 0.3, dust: 0.4 }; write(m, at, 'СТАЛКЕР', o, { ...p, h: 1.15, x: 0.6, y: 1.9, seed: 971 }); write(m, at, 'БЫЛ ТУТ', o, { ...p, h: 1.15, x: 1.8, y: 0.3, seed: 972 }); } }],
  // ── восток ──
  // «император Коулуна»: старик на костылях полвека писал тушью свой род и титул на высоте глаз, столбцами, без пустого места; закрасят — вернётся. Под вывесками одна трубка ещё жива
  'neon:east:город-соты': [
    { says: ['GAU LUNG WONG DAI'], cites: ['曾灶財'], W: 72, rect: [46.8, 81.8, 65.2, 89], px: true, draw(m, at) { const o = own(m, PAINT.black), put = (ch, x, y, h) => setType(m, at, ch, o, { face: 'pencjk', h, x, y, align: 'c', n: 0.1 }), J = (x, i) => Math.sin(x * 7.3 + i * 4.1) * 0.12;
      const col = (t, x, top, h, g = 1.08) => [...t].forEach((c, i) => { const k = h * (1 + J(x, i)); for (const d of h > 1.3 ? [0, 0.09] : [0]) put(c, x + J(x, i + 3) + d, top - (i + 1) * h * g, k); });
      col('九龍皇帝', 16.6, 7.15, 1.72, 1.02); col('曾灶財', 14.5, 6.9, 1.6); col('一二三四五六', 12.8, 7, 1.02); col('九龍皇帝', 11.1, 7, 1.62); col('七八十', 9.5, 5.6, 1.1); col('曾灶財', 8, 7, 1.5); col('九龍皇', 6, 6.7, 1.6); col('一二三四五', 4.3, 7, 1); col('皇帝', 2.7, 5.4, 1.5); col('財', 1.1, 3.2, 1.1); } },
    { says: ['DENTIST 2/F →'], w: 42, h: 21, rect: [0.6, 75, 13, 83], W: 72, grow: 1.05, far: true, draw(m, at) { const f = plate(m, at, { x: 0, y: 0, w: 42, h: 21, d: 2.4, o: { tone: 0.06, code: 0, emis: 0 }, line: PAINT.ash, inset: 0.8, screws: false, seed: 903 }); neon(m, f, tubes('DENTIST', 1.12, 5, 11.4), { r: 0.42, off: 0.9, o: RED }); neon(m, f, tubes('2/F →', 1.12, 9, 2.6), { r: 0.42, off: 0.9, o: RED }); } }],
  // «южные ворота» — в самом камне притолоки (1847), справа налево; а ямэнь за ними давно без службы. Рядом — рыбные шарики: стрела к прилавку
  'neon:east:город-соты#2': [
    { says: ['NAAM MUN'], W: 72, rect: [31.3, 80, 41.3, 81.6], px: true, flat: true, far: true, draw(m, at) { [...'門南'].forEach((c, i) => setType(m, at, c, own(m, PAINT.black), { face: 'kanji', h: 1.4, x: 3 + i * 4, y: 0.12, align: 'c', n: 0.12, way: 'cut', lit: PAINT.white, edge: 0.05 })); } },
    { says: ['FISHBALLS ↓'], W: 72, rect: [56.6, 82.8, 70.8, 88.6], px: true, draw(m, at) { const o = own(m, RED); write(m, at, 'FISHBALLS', o, { pen: 'brush', h: 2, w: 0.19, x: 0.4, y: 3.3, fit: 13.2, dance: 0.35, gap: 1.6, drip: 0.35, n: 0.1, seed: 911 }); draw(m, at, [[[4, 2.7], [4.1, 0.4]], [[3, 1.4], [4.1, 0.3], [5.1, 1.5]]], o, { pen: 'brush', w: 0.4, n: 0.16, seed: 912 }); } }],
  // имя дома — литыми буквами по поясу цоколя, на ширину дверей. Капсулы обещали менять раз в 25 лет
  'neon:east:капсульная башня': [
    { cites: ['中銀カプセルタワービル'], W: 70, rect: [22, 116.6, 51, 120], px: true, flat: true, far: true, draw(m, at) { setType(m, at, '中銀カプセルタワービル', own(m, BONE), { face: 'gothic', h: 2.1, x: 14.5, y: 0.65, align: 'c', track: 0.1, n: 0.5, way: 'cast', depth: 0.8, side: own(m, PAINT.soot) }); } }],
  // ── равнина ──
  // эмаль на ноге конуса, у служебной двери, на высоте глаз
  'neon:plain:Останкинская башня': [
    { says: ['НЕ ВЛЕЗАЙ — УБЬЁТ'], w: 20, h: 26, W: 72, rect: [38.3, 190.6, 41.1, 194.4], grow: 1, flat: true, draw(m, at) { const f = plate(m, at, { x: 0, y: 0, w: 20, h: 26, line: PAINT.red, inset: 0.9, rust: 5, seed: 921 }), o = own(m, PAINT.black); draw(m, f, K.SKULL, o, { pen: 'finger', w: 0.42, x: 10, y: 11.4, k: 1.7, n: 0.03, seed: 922 }); skin(m, f).fan([[11, 24.4], [8.4, 17.6], [10.2, 18]], 0.06, m.st8(own(m, PAINT.red))); skin(m, f).fan([[10.2, 18], [8.4, 17.6], [9.2, 11.4], [11.9, 18.8]], 0.06, m.st8(own(m, PAINT.red))); stack(m, f, o, { x: 1.8, y: 9.4, w: 16.4, gap: 0.9 }, [['НЕ ВЛЕЗАЙ —', 'sign', 3, { fit: true }], ['УБЬЁТ', 'sign', 3.8]]); } }],
  'neon:plain:кочегарка «Камчатка»': [
    { says: ['ЦОЙ ЖИВ'], W: 96, rect: [54, 3, 58, 45], px: true, far: true, draw(m, at) { const o = own(m, PAINT.white); [...'ЦОЙ ЖИВ'].forEach((c, i) => { if (c !== ' ') write(m, at, c, o, { pen: 'brush', h: 4.3, w: 0.17, x: 1.95, y: 36.6 - i * 5.7 + (i > 3 ? 2.2 : 0), align: 'c', fit: 3.3, dance: 0.12, drip: 0.7, n: 0.12, seed: 931 + i }); }); } },
    { says: ['КИНО'], W: 96, rect: [64, 51.5, 79, 63], px: true, draw(m, at) { const o = own(m, PAINT.black); [...'КИНО'].forEach((c, i) => write(m, at, c, o, { pen: 'spray', h: 7.4, w: 0.2, x: [2, 5.4, 9.5, 12.9][i], y: 2.4, align: 'c', fit: 2.9, dance: 0.1, drip: 0.5, n: 0.12, seed: 941 + i })); } },
    { says: ['Виктор, мы с тобой'], w: 15, h: 17, W: 96, rect: [36.4, 60.4, 40.4, 65], grow: 1, flat: true, draw(m, at) { const s = leaf(m, at, { w: 15, h: 17, seed: 933, rot: 0.03, torn: 0.05, o: BONE }); for (let i = 1; i < 11; i++) { rule(m, s.S, s.ash, 0.2, i * 1.55, 14.8, i * 1.55, 0.06); if (i < 10) rule(m, s.S, s.ash, i * 1.55, 0.2, i * 1.55, 16.8, 0.06); } rule(m, s.S, s.ash, 7.5, 0.2, 7.5, 16.8, 0.16); const p = { pen: 'finger', w: 0.16, slant: 0.2, dance: 0.2, gap: 1.2, n: 0.04 }; write(m, s.S, 'Виктор,', s.o, { ...p, h: 2.8, x: 1.6, y: 10, fit: 11, seed: 934 }); write(m, s.S, 'мы с тобой', s.o, { ...p, h: 2.8, x: 1.4, y: 5, fit: 12, seed: 935 }); } }],
  // Вася мазал швы из люльки и расписался той же мазкой — там, где больше никто не был. Лена и Серёжа — с крыши, лёжа, вниз головой. «Спартак» — у земли, малярной кистью
  'neon:plain:панельная девятиэтажка': [
    { says: ['Лена + Серёжа'], W: 76, rect: [20.6, 13.4, 29.6, 18.8], px: true, far: true, draw(m, at0) { const at = over(at0, 9, 5.4), o = own(m, BONE), p = { pen: 'brush', w: 0.2, slant: 0.1, dance: 0.3, size: 0.05, gap: 1.3, n: 0.12, drip: 0 }; write(m, at, 'Лена +', o, { ...p, h: 2.2, x: 0.5, y: 2.9, fit: 8, seed: 944 }); write(m, at, 'Серёжа', o, { ...p, h: 2.2, x: 0.7, y: 0.3, fit: 8, seed: 945 }); } },
    { says: ['ЗДЕСЬ БЫЛ ВАСЯ'], W: 76, rect: [2.6, 44, 13.6, 50.6], px: true, far: true, draw(m, at) { const o = own(m, BONE), p = { pen: 'finger', w: 0.26, dance: 0.2, n: 0.14 }; write(m, at, 'ЗДЕСЬ БЫЛ', o, { ...p, h: 1.9, x: 0.6, y: 4.2, fit: 10, seed: 941 }); write(m, at, 'ВАСЯ', o, { ...p, h: 2.9, x: 1.4, y: 0.6, fit: 9, seed: 942 }); } },
    { says: ['СПАРТАК — ЧЕМПИОН'], W: 76, rect: [2.6, 71.4, 13.8, 78.8], px: true, draw(m, at) { const o = own(m, RED), p = { pen: 'brush', h: 2.6, w: 0.17, dance: 0.4, size: 0.06, drip: 0.25, n: 0.12 }; write(m, at, 'СПАРТАК —', o, { ...p, x: 0.3, y: 4.3, fit: 10.4, seed: 942 }); write(m, at, 'ЧЕМПИОН', o, { ...p, x: 0.5, y: 1.3, fit: 10, seed: 943 }); } }],
  // та же рука, что на первом доме, — с крыши и вниз головой: Лена теперь + Дима. КИНО — четыре квартиры по одной стене, у каждой простыня с буквой. Вите — над его дверью, с козырька: идёт домой — прочтёт
  'neon:plain:панельная девятиэтажка#2': [
    { says: ['Лена + Дима'], W: 76, rect: [48.6, 13.4, 57.4, 18.8], px: true, far: true, draw(m, at0) { const at = over(at0, 8.8, 5.4), o = own(m, BONE), p = { pen: 'brush', w: 0.2, slant: 0.1, dance: 0.3, size: 0.05, gap: 1.3, n: 0.12, drip: 0 }; write(m, at, 'Лена +', o, { ...p, h: 2.2, x: 0.5, y: 2.9, fit: 8, seed: 944 }); write(m, at, 'Дима', o, { ...p, h: 2.2, x: 0.7, y: 0.3, fit: 8, seed: 951 }); } },
    { says: ['КИНО'], W: 76, rect: [29.6, 40.4, 36, 72], px: true, flat: true, far: true, draw(m, at) { [...'КИНО'].forEach((c, i) => { const f = banner(m, at, { x: 0.2 + (i & 1) * 0.3, y: 25.2 - i * 8, w: 5.6, h: 5.9 - (i % 3) * 0.3, sag: 0.12, belly: 0.8, d: 1.6, seed: 953 + i, ties: false, o: BONE }); write(m, f, c, own(m, PAINT.black), { pen: 'brush', h: 4, w: 0.19, x: 2.8, y: 0.9, align: 'c', fit: 4, drip: 0.5, n: 0.12, seed: 957 + i }); }); } },
    { says: ['ВИТЯ, ВЕРНИ КАССЕТУ'], W: 76, rect: [20.6, 70.2, 29.2, 74.6], px: true, draw(m, at) { const o = own(m, BONE), p = { pen: 'brush', w: 0.2, dance: 0.35, size: 0.05, gap: 1.4, n: 0.12, drip: 0.15 }; write(m, at, 'ВИТЯ, ВЕРНИ', o, { ...p, h: 1.6, x: 4.3, y: 2.5, align: 'c', fit: 8.2, seed: 981 }); write(m, at, 'КАССЕТУ', o, { ...p, h: 1.8, x: 4.3, y: 0.4, align: 'c', fit: 8, seed: 982 }); } }],
};
