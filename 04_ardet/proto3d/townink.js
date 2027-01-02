// ═══════════════════════════════════════
// НАДПИСИ ГОРОДКА — кто, чем и на чём их оставил. Слово автора 29.12: «надписи по городу должны выглядеть, как естественно созданные людьми, жившими в то время». Городок — наш, после
// всего: мел, уголь, баллончик, малярная кисть, трафарет, эмаль, машинопись, нож по дереву, палка по глине. Величина — от руки: на стене — на высоте глаз и сколько достаёт рука, у таблички —
// сколько положено табличке. Слова — утверждённые (looks.js, inscriptions.js, eggs_transfer.js, useActions.js), новых тут нет; не показанное здесь остаётся в осмотре.
// Всякая запись — в осях своей формы (сборщик зовёт её сам): x — вправо, y — вверх, z — к идущему; меры — до меры места (k). Чем писано — ink.js, набор — type.js, носители — signs.js.
// Чистый модуль: ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { bend, PAINT, write, draw, paper, bars, skin, rnd, rule, turned } from './ink.js';
import { setType, stack, typeWidth } from './type.js';
import { plate, board, tearOff, slab } from './signs.js';
import { FISH, HARE, MILL, BOATLET, RABBIT } from './marks.js';
import { lay, legend } from './q_altar.js';
const D = Math.PI / 180, own = (m, p) => ({ ...p, id: m.id() });
// ── плоскости: начало — левый нижний угол места для читающего ──
export const front = (x, y, z) => (u, v, n) => [x + u, y + v, z + n];                                   // лицом к идущему
export const back = (x, y, z) => (u, v, n) => [x - u, y + v, z - n];                                    // лицом от него
export const left = (x, y, z) => (u, v, n) => [x - n, y + v, z + u];                                    // лицом к −x
export const right = (x, y, z) => (u, v, n) => [x + n, y + v, z - u];                                   // лицом к +x
export const lying = (x, y, z) => (u, v, n) => [x + u, y + n, z - v];                                   // лежит, верх букв — от идущего
export const soil = (g, x, z, up = 0.1) => (u, v, n) => [x + u, g(x + u, z - v) + up + n, z - v];       // по земле, как она лежит
export const round = (x, y, z, r, a) => Object.assign((u, v, n) => { const t = a * D + u / r; return [x + Math.sin(t) * (r + n), y + v, z + Math.cos(t) * (r + n)]; }, { fine: 1.6 });   // вокруг столба: a — откуда, в градусах от идущего
// табличка со строками: q — место, величина, t — рост букв; строка — слово или [слово, гарнитура, рост, {…}]
const sign = (m, at, q, rows, ink = PAINT.black, line = ink) => { const f = plate(m, at, { line, rust: 2, ...q }), b = q.pad ?? 0.7; stack(m, f, { ...ink, id: f.id }, { x: b, y: q.h - b, w: q.w - b * 2, gap: q.gap ?? 0.4 }, rows.map(r => (typeof r === 'string' ? [r, q.face || 'sign', q.t] : r))); return f; };
// лист: rows — машинопись слева, h — рост
const sheet = (m, at, q, o = PAINT.paper) => { const id = m.id(), S = paper(m, at, { torn: 0.12, ...q, o: { ...o, id } }); return { S, id, o: { ...PAINT.black, id }, red: { ...PAINT.red, id } }; };
const typed = (m, s, rows, { x, y, h, lead = 1.8, w = 0, face = 'type' }) => { const W = Math.max(...rows.map(r => typeWidth(r, face, h))), k = w && W > w ? w / W : 1; rows.forEach((r, i) => setType(m, s.S, r, s.o, { face, h: h * k, x, y: y - i * h * lead, n: 0.02 })); };
// строка, которой уже не прочесть: рука та же, слов нет; cut — перечёркнута
const scrawl = (m, at, o, { x, y, w, h = 0.8, seed = 1, cut = false, pen = 'chalk', t = 0.16 }) => { const R = rnd(seed), P = []; let u = x; while (u < x + w) { const L = [], k = 3 + Math.floor(R() * 5); for (let i = 0; i < k * 2; i++) { L.push([u, y + (i & 1 ? h * (0.35 + 0.65 * R()) : h * 0.1 * R())]); u += h * (0.16 + 0.12 * R()); } P.push(L); u += h * 0.55; } if (cut) P.push([[x - 0.4, y + h * 0.3], [u, y + h * 0.55]]); draw(m, at, P, o, { pen, w: t, n: 0.05, seed, crumb: 0.1 }); };
// где на стене канцелярии висит единственная рамка (меры стены): правее двери, на высоте глаз. Печать на неё кладёт sky_town.js
export const PERMIT = { x: 21.35, y: 8.2, w: 4.5, h: 6 };
// слова транспаранта: из этих же мерок растут подтёки в дождь (sky_town.js RUNS) — [слово, как написано, краска, насколько охотно течёт]
export const BANNER_WORDS = [['COMING', { h: 9.4, dance: 0.35, size: 0.03, gap: 1.6, x: -83, y: 6, seed: 341, fit: 84 }, PAINT.lime, 1], ['SOON', { h: 9.4, dance: 0.35, size: 0.03, gap: 1.6, x: 21.6, y: 6.1, seed: 343, fit: 60 }, PAINT.white, 1.4]];
const chalk = { pen: 'chalk', w: 0.14, slant: 0.12, dance: 0.5, size: 0.05, crumb: 0.12 }, coal = { pen: 'chalk', w: 0.19, slant: 0.1, dance: 0.4, size: 0.05, crumb: 0.06, grain: 2 }, pencil = { pen: 'finger', w: 0.1, slant: 0.18, dance: 0.35 };

export const TOWN_INK = {
  // ── у костра ── камень у огня, бирка канцелярии на колышке; на закопчённом камне кольца — «принято», давно и ровно
  campfire(m, { g }) {
    { const id = m.id(), P = [[-9.4, 22.6], [-5, 21.4], [3.4, 21.6], [9.2, 23], [9.8, 26.4], [5.6, 28.4], [-3.6, 28.6], [-9, 26.8]].map(([x, z]) => [x - 27, z + 6]), y = Math.max(...P.map(([x, z]) => g(x, z))) + 0.5, o = { tone: 0.62, code: 0, emis: 0, id }; m.poly(P.map(([x, z]) => [x, y, z]).reverse(), o); P.forEach(([x, z], i) => { const [a, b] = P[(i + 1) % P.length]; m.quad([a, y - 2, b], [x, y - 2, z], [x, y, z], [a, y, b], { ...o, tone: 0.3 }); });
      const at = lying(-35.6, y + 0.03, 33.6), k = own(m, PAINT.black); write(m, at, 'извлечению', k, { ...coal, h: 1.9, x: 1.2, y: 2.7, fit: 13, seed: 401 }); write(m, at, 'не подлежит', k, { ...coal, h: 1.9, x: 1.9, y: 0.1, fit: 13.6, seed: 402 }); }
    { const y = g(-30, 14), at = front(-34, y + 6.6, 14.1); m.box(-30.4, y - 3, 13.3, -29.6, y + 16.4, 14.1, { tone: 0.2, code: 0, emis: 0, id: m.id() }); const s = sheet(m, at, { x: 0, y: 0, w: 8, h: 8.6, seed: 403, rot: 0.012 });
      typed(m, s, ['СОЖЖЕНО:', 'ПРОТОПОП, 1 ШТ.', 'ПРИЛОЖЕНИЕ', '(ЖИТИЕ): НЕ ИЗЪЯТО'], { x: 0.6, y: 6.7, h: 0.62, lead: 1.95, w: 6.8 }); rule(m, s.S, s.o, 0.6, 2.8, 7.4, 2.8, 0.08); write(m, s.S, 'ходит по рукам', s.o, { ...pencil, h: 0.95, x: 0.8, y: 1.2, fit: 6.4, n: 0.03, seed: 404 }); }
  },
  // ── фонтан ── на борту чаши отметились прохожие, каждый своим; спереди — казённая табличка
  fountain(m) {
    const rim = (a, y) => round(0, y, 0, 20.06, a);                                                            // чаша — в своих осях: середина в нуле
    write(m, rim(-41, 3), 'рьё ушёл первым', own(m, PAINT.black), { ...coal, h: 1.5, fit: 10.8, seed: 101 }); write(m, rim(15, 3.1), 'голова в чаше', own(m, PAINT.white), { ...chalk, h: 1.4, fit: 7.4, seed: 102 });
    write(m, rim(40, 1.1), 'крысы умнее', own(m, PAINT.white), { pen: 'scratch', h: 1.2, w: 0.1, fit: 8, slant: 0.1, dance: 0.4, seed: 103 }); write(m, rim(-76, 2.4), 'ангел без головы', own(m, PAINT.black), { ...coal, h: 1.4, fit: 9.8, slant: 0.2, seed: 104 });
    sign(m, front(0, 0, 19.9), { x: -4.6, y: 1.2, w: 9.2, h: 3.9, t: 0.6, seed: 5, pad: 0.65, gap: 0.34 }, [['Желания принимаются.', 'sign', 0.74], 'Исполнение —', 'в порядке очереди']);
  },
  // ── церковь ── плита над входом резана в town.js; ниже, где достаёт рука, — остальные
  church(m) {
    const w = front(0, 0, 0.12), id = m.id();
    // отвечают прямо под девизом: стоял на дуге портала, писал по её спине, сверху вниз, пока не съехал
    const on = bend(w, Array.from({ length: 24 }, (_, i) => { const a = (54 - 46 * i / 23) * Math.PI / 180; return [-11 + 23 * Math.cos(a), 20 + 23 * Math.sin(a)]; })); write(m, on, 'А шо, были?', { ...PAINT.red, id, dust: id }, { pen: 'spray', h: 3.3, w: 0.16, x: 0.4, y: 0.7, fit: 16.6, slant: 0.1, dance: 0.6, size: 0.08, gap: 1.6, n: 0.08, seed: 67, drip: 0.5 });
    write(m, w, 'вобла не горит', own(m, PAINT.black), { ...coal, h: 1.3, x: -29.6, y: 7.4, fit: 11.6, seed: 111 }); write(m, w, '(проверено)', own(m, PAINT.black), { ...coal, h: 1.05, x: -28.4, y: 5.5, fit: 7.6, seed: 112 }); draw(m, w, FISH, own(m, PAINT.black), { pen: 'chalk', w: 0.24, x: -25.6, y: 11.2, k: 0.9, seed: 113, crumb: 0.08 });
    write(m, front(0, 0, 8.12), 'бога нет. мха — да', own(m, PAINT.black), { ...coal, h: 1.25, x: -50.6, y: 5.6, fit: 11, slant: 0, dance: 0.8, seed: 114 });
    { const o = own(m, PAINT.white), q = { ...chalk, h: 1, slant: 0.2 }; write(m, w, 'iä не', o, { ...q, x: 31.2, y: 6, seed: 115 }); write(m, w, 'пишется', o, { ...q, x: 31, y: 4.2, fit: 6.4, seed: 116 }); write(m, w, 'через у', o, { ...q, x: 31.3, y: 2.4, fit: 6.4, seed: 117 }); }
    sign(m, front(0, 0, 0.1), { x: -16.9, y: 8.6, w: 5, h: 2.7, t: 0.62, pad: 0.55, gap: 0.3, inset: 0.28, seed: 7 }, ['запись #99', 'в каталоге']);
    { const s = sheet(m, front(0, 0, 0.12), { x: -16.6, y: 5.2, w: 4.6, h: 3, seed: 118, rot: -0.02 }); typed(m, s, ['аренда:', '800 лет.'], { x: 0.4, y: 2, h: 0.46, w: 3.8 }); setType(m, turned(s.S, 0.9, 0.35, 0.08), 'продлено', s.red, { face: 'sign', h: 0.66, n: 0.03, track: 0.06 }); }
  },
  // ── склеп ── ярусы — эмалью, как в подъезде; над входом — резьбой; на столбах — от руки
  crypt(m, { HW }) {
    const enamel = (at, w, h, rows, o = PAINT.white, t = 0.5) => sign(m, at, { x: 0, y: 0, w, h, t, o, d: 0.12, pad: 0.4, gap: 0.22, inset: 0.18, rust: 5, seed: w * 7 + h }, rows);
    enamel(right(-HW + 0.3, 6, -7), 4, 3.5, ['некрещёные —', 'ожидание', 'продлено'], { ...PAINT.white, emis: 0.16 }); enamel(left(HW - 0.3, -3, -20), 3.8, 3.4, ['скупцы и', 'расточители —', 'взаимозачёт', 'произведён'], { ...PAINT.old, emis: 0.3 }, 0.44); enamel(right(-HW + 0.3, -12, -26.4), 4, 3.4, ['предатели —', 'хранятся во льду.', 'Лёд кончается.'], { ...PAINT.ash, tone: 0.5, emis: 0.24 }, 0.46);
    { const id = m.id(), at = front(0, 31.1, 1.52); setType(m, at, 'девять ярусов. ниже нет.', { ...PAINT.black, id }, { face: 'book', h: 1.55, x: 0, y: 0, align: 'c', track: 0.08, way: 'cut', lit: { ...PAINT.white, id }, n: 0.03, edge: 0.1 }); }
    const w = front(0, 0, 0.1), b = own(m, PAINT.black); write(m, w, 'лёд', b, { ...coal, h: 1.3, x: -16.1, y: 13.3, seed: 121 }); write(m, w, 'тает', b, { ...coal, h: 1.3, x: -16.3, y: 11.5, fit: 4.2, seed: 122 });
    write(m, w, 'предатели', b, { ...coal, h: 0.95, x: 12, y: 7.6, fit: 4.3, seed: 123 }); write(m, w, 'всплывают', b, { ...coal, h: 0.95, x: 12.1, y: 6, fit: 4.4, seed: 124 }); write(m, w, ')', b, { ...coal, h: 1.3, x: 15, y: 3.8, seed: 125 });
  },
  // ── библиотека ── ярлыки тушью в жестяных держателях, инвентарная табличка, уголь на ступенях: кто-то писал, пока горело
  library(m) {
    const tag = (x, y, s, o = PAINT.paper) => { const q = sheet(m, front(0, 0, -6.36), { x, y, w: 4.8, h: 1.7, seed: 131 + x, torn: 0.05 }, o); m.box(x - 0.15, y - 0.2, -6.5, x + 4.95, y + 1.9, -6.38, { tone: 0.34, code: 0, emis: 0, id: m.id() }); write(m, q.S, s, q.o, { pen: 'nib', h: 0.92, w: 0.15, x: 2.4, y: 0.42, align: 'c', fit: 4.2, slant: 0, dance: 0.05, n: 0.03, seed: 132 }); };
    tag(-0.4, 17.1, 'полка 3.14'); tag(-32.4, 17.1, 'полка 7-G'); tag(-0.4, 47.1, 'Архив');
    { const q = sheet(m, front(0, 0, -6.46), { x: 1, y: 11.9, w: 5.2, h: 1.9, seed: 133, rot: -0.05, torn: 0.2 }); write(m, q.S, 'книга другого', { ...PAINT.soot, id: q.id }, { ...pencil, h: 0.62, x: 0.3, y: 1.02, fit: 4.6, n: 0.03, seed: 134 }); write(m, q.S, 'цвета', { ...PAINT.soot, id: q.id }, { ...pencil, h: 0.62, x: 0.4, y: 0.25, n: 0.03, seed: 135 }); }
    { const at = front(0, 0, -7.8), o = own(m, PAINT.white), q = { face: 'poster', h: 1.75, align: 'c', x: 16.6, bridge: { ...PAINT.black, id: o.id }, track: 0.08, n: 0.02 }; setType(m, at, 'книг — 0.', o, { ...q, y: 28.6 }); setType(m, at, 'нагрузка', o, { ...q, y: 25.8, fit: 6.4 }); setType(m, at, '— полная', o, { ...q, y: 23, fit: 6.4 }); }
    { const f = plate(m, front(0, 0, 0.12), { x: 7.6, y: 14.2, w: 4.8, h: 3.4, d: 0.2, line: PAINT.black, inset: 0.25, rust: 2, seed: 9 }); stack(m, f, { ...PAINT.black, id: f.id }, { x: 0.5, y: 2.9, w: 3.8, gap: 0.35 }, [['14 млн единиц', 'sign', 0.62, { fit: true }], ['— было', 'sign', 0.8]]); }
    write(m, front(0, 0, 4.06), 'короткое замыкание', own(m, PAINT.black), { ...coal, h: 1.05, x: -26.4, y: 3.9, fit: 13.4, seed: 136 }); write(m, front(0, 0, 4.06), 'тушили водой', own(m, PAINT.black), { ...coal, h: 0.95, x: -13.2, y: 3.4, fit: 8.2, slant: 0.3, dance: 0.2, seed: 137 });
    { const at = round(26, 0, -3, 3.08, -44), o = own(m, PAINT.white); write(m, at, 'мох', o, { ...chalk, h: 1.3, x: 1.1, y: 15.1, seed: 138 }); write(m, at, 'читает', o, { ...chalk, h: 1.2, x: 0.3, y: 13.1, fit: 4.8, seed: 139 }); }
  },
  // ── дом №7 ── западный торец: детям по росту
  ruins(m, { X0 }) {
    write(m, left(X0 - 0.06, 5, -20.6), 'окна помнят свет внутри', own(m, PAINT.black), { ...coal, h: 0.85, fit: 13, seed: 141 }); write(m, left(X0 - 0.06, 3.3, -19.4), 'счётчик остановился в среду', own(m, PAINT.black), { ...coal, h: 0.78, fit: 13.4, slant: 0.24, dance: 0.3, seed: 142 });
  },
  // ── камень во мху ── выбито по кругу: читается, если обойти
  altar(m, { g }) { lay(m, g); const o = own(m, PAINT.white); [['мох помнит', 0.15, 7.8], ['мох всегда помнил', 1.23, 13], ['подпись оформлена', 2.81, 13], ['до рождения', 4.38, 8.6], ['продолжай', 5.52, 6.4]].forEach(([s, a, fit], i) => write(m, legend(10.25, a), s, o, { pen: 'peck', h: 1.05, w: 0.14, fit, dance: 0.3, size: 0.05, gap: 1.5, n: 0.05, seed: 151 + i })); m.pop(); },                          // по фаске камня, по ходу солнца: начало — у вершины; между строками мох перевалил через край (q_altar.js TONGUES)
  // ── яма ── слов нет: место памяти (q_pit.js). Щиток про астрономов — у колодца, «я опаздываю» — у заклеенного входа метро
  // ── колодец ── щиток кистью: в колодец упал Фалес, глядя на звёзды (Платон, «Теэтет», 174a; src/assets/MEME_MAP.md, Ж6). Днём звезда стоит в ведре (q_well.js)
  town_well(m, { g }) {
    const x = -19, z = -3, y = g(x, z); m.box(x - 0.5, y - 3, z - 1, x + 0.5, y + 15, z, { tone: 0.22, code: 0, emis: 0, id: m.id() }); const f = board(m, turned(front(x, y + 9, z), 0, 0, 0.05), { x: -7.2, y: 0, w: 14.4, h: 5.2, n: 2, seed: 16, o: { tone: 0.6, code: 0, emis: 0 } }), o = own(m, PAINT.black);
    write(m, f, 'ОСТОРОЖНО:', o, { pen: 'brush', h: 1.7, w: 0.17, x: 0.8, y: 2.9, fit: 12.6, n: 0.05, dance: 0.4, seed: 161 }); write(m, f, 'АСТРОНОМЫ', o, { pen: 'brush', h: 1.7, w: 0.17, x: 0.8, y: 0.6, fit: 13, n: 0.05, dance: 0.4, seed: 162 });
  },
  // ── вышка наблюдения ── кистью по настилу, к городку; служебная дощечка; ножом по ногам — вопрос и ответ
  watchtower(m) {
    const o = own(m, PAINT.black), at = left(-14.54, 0, -9.6); write(m, at, 'отсюда виден пожар', o, { pen: 'brush', h: 1.45, w: 0.16, x: 0, y: 42.1, fit: 16.4, n: 0.06, dance: 0.3, seed: 171 }); write(m, at, 'за 400 вёрст', o, { pen: 'brush', h: 1.45, w: 0.16, x: 1.6, y: 40.3, n: 0.06, dance: 0.3, seed: 172 });
    { const f = board(m, front(-14.2, 12.8, 6.05), { x: 0, y: 0, w: 9, h: 4.6, n: 2, d: 0.4, seed: 17, o: { tone: 0.72, code: 0, emis: 0 } }), id = m.id(), k = { ...PAINT.black, id }; setType(m, f, 'сверено: и. кант, 1759', k, { face: 'sign', h: 1.05, x: 4.5, y: 2.7, align: 'c', fit: 8, n: 0.04 }); setType(m, f, 'сверка продолжается', { ...PAINT.red, id }, { face: 'sign', h: 1.05, x: 4.5, y: 0.75, align: 'c', fit: 8, n: 0.04 }); }
    const cut = { pen: 'scratch', h: 1.25, w: 0.12, n: 0.03, dance: 0.2, over: 0.1 }; write(m, turned(front(0, 0, 6.02), -10.3, 3, Math.PI / 2), 'они смотрят', own(m, PAINT.white), { ...cut, fit: 9.6, seed: 173 }); write(m, turned(front(0, 0, 6.02), 11.7, 3, Math.PI / 2), 'нет. мы смотрим', own(m, PAINT.white), { ...cut, fit: 13, slant: 0.2, seed: 174 });
  },
  // ── озеро ── доска рыбинспекции (рыба под чертой — в townfar.js); ниже — своя, самодельная
  lake(m, { x, z, wl }) {
    const f = front(x - 0.6, wl + 12.5, z + 1.2), id = m.id(); stack(m, f, { ...PAINT.black, id }, { x: 0, y: 6.3, w: 6.7, gap: 0.42 }, [['ВОДОЁМ', 'sign', 1.1, { fit: true }], ['ЗАРЫБЛЕН.', 'sign', 1.1, { fit: true }], ['ЛОВ', 'sign', 1.1], ['ЗАПРЕЩЁН', 'sign', 1.1, { fit: true }]]);
    const b = board(m, front(x - 6, wl + 5.6, z + 0.9), { x: 0, y: 0, w: 12.4, h: 5.2, n: 2, d: 0.4, seed: 18, o: { tone: 0.3, code: 0, emis: 0 } }), o = own(m, PAINT.white); write(m, b, '70 000 САЖЕНЕЙ', o, { pen: 'brush', h: 1.7, w: 0.16, x: 0.7, y: 2.9, fit: 11, n: 0.05, dance: 0.3, seed: 181 }); write(m, b, 'держаться верой', o, { ...chalk, h: 1.05, x: 1.5, y: 0.9, fit: 9.4, n: 0.05, seed: 182 });
  },
  // ── русло ── казённый щит (буква «м» закрашена в тон), прокат по соседству; по глине дна — палкой
  riverbed(m, { x, y, f, g, bed }) {
    const at = front(x - 8.5, y + 7.5, f + 0.08), id = m.id(), k = { ...PAINT.black, id }; setType(m, at, 'КУПАНИЕ ЗАПРЕЩЕНО.', k, { face: 'sign', h: 2, x: 8.5, y: 4, align: 'c', fit: 15.4, n: 0.03 }); setType(m, at, 'ГЛУБИНА 4', k, { face: 'sign', h: 2, x: 2.4, y: 1.1, n: 0.03 });
    { const u = 2.4 + typeWidth('ГЛУБИНА 4 ', 'sign', 2); setType(m, at, 'м', { ...PAINT.ash, id }, { face: 'sign', h: 2, x: u, y: 1.1, n: 0.03 }); const K = skin(m, at), A = m.st8({ tone: 0.52, code: 0, emis: 0, id }), R = rnd(19); for (let i = 0; i < 5; i++) K.strip([[u - 0.5, 0.9 + i * 0.4], [u + 1.2, 1 + i * 0.4 + 0.1 * R()], [u + 2.1 + 0.4 * R(), 0.95 + i * 0.4]], () => [0.23, 0.23], 0.06, A); }
    { const X = 12.5, Z = -27.6, gy = g(X, Z); for (const px of [X - 5, X + 5]) m.box(px - 0.4, gy - 2, Z - 0.4, px + 0.4, gy + 11.6, Z + 0.4, { tone: 0.2, code: 0, emis: 0, id: m.id() }); const b = board(m, front(X - 7, gy + 6.6, Z + 0.4), { x: 0, y: 0, w: 14, h: 4.6, n: 1, d: 0.3, seed: 20, o: { tone: 0.44, code: 0, emis: 0 } }), o = own(m, PAINT.white); write(m, b, 'ПРОКАТ ЛОДОК', o, { pen: 'brush', h: 1.8, w: 0.17, x: 0.8, y: 2.1, fit: 12.4, n: 0.05, dance: 0.3, seed: 191 }); draw(m, b, BOATLET, o, { pen: 'brush', w: 0.24, x: 3.6, y: 0.7, k: 0.8, n: 0.05, seed: 192 });
      sign(m, turned(front(X - 1.4, gy + 4.6, Z + 0.9), 0, 0, -0.13), { x: 0, y: 0, w: 7.4, h: 2.1, t: 1.05, d: 0.2, pad: 0.5, inset: 0.24, rust: 3, seed: 21 }, ['ЗАКРЫТО']); }
    // по глине — палкой, по дальнему склону: он лицом к идущему, и читают его с южного берега. Строки идут, как идёт берег; стрелка от «вы здесь» — в самую лужу
    const c = { pen: 'scratch', w: 0.15, n: 0.03, dance: 0.6, size: 0.07 }, o = own(m, PAINT.white), clay = (u, v, n) => [u, (bed || g)(u, -v) + 0.07 + n, -v], shore = (e, x0) => bend(clay, Array.from({ length: 30 }, (_, i) => { const x = x0 + i * 0.7; return [x, 15 + 10 * Math.sqrt(Math.max(0, e * e - (x / 27) ** 2))]; }));
    write(m, shore(0.7, -17.6), 'вы здесь', o, { ...c, h: 1.5, fit: 7.4, seed: 193 }); draw(m, clay, [[[-9.1, 20.4], [-8.5, 18.2]], [[-9.5, 19], [-8.45, 18.05], [-7.8, 19.1]]], o, { ...c, w: 0.2, seed: 194 });
    write(m, shore(0.79, 0.4), 'река не согласилась', o, { ...c, h: 1.4, fit: 16.6, seed: 195 }); write(m, shore(0.62, 2.4), 'войти дважды', o, { ...c, h: 1.4, fit: 11.6, seed: 196 });
  },
  // ── выезд ── щит трассы набран трафаретом; на столбе — мел снизу вверх; три дощечки прибили разные люди; на жести — гвоздём, почти стёрто
  exit(m, { PX, zf }) {
    { const id = m.id(), o = { ...PAINT.white, id }, b = { tone: 0.2, code: 0, emis: 0, id }; [['ВЫХОД', 36.4 - 3], ['ЧЕРЕЗ', 30.7], ['СУВЕНИРНУЮ', 28], ['ЛАВКУ', 25.3]].forEach(([s, y]) => setType(m, front(0, 0, zf + 0.04), s, o, { face: 'poster', h: 1.95, x: -26.4, y, fit: s.length > 8 ? 12.4 : 0, track: 0.1, n: 0.03, bridge: b })); }
    { const id = m.id(), o = { tone: 0.6, code: 0, emis: 0, id }; write(m, front(PX - 4, 13, 1.72), '@ardet_mirror', o, { pen: 'scratch', h: 1.1, w: 0.1, x: 0.5, y: 1.9, fit: 7, slant: 0.1, dance: 0.3, seed: 201, dark: PAINT.dim }); }
    write(m, turned(front(0, 0, 1.52), PX + 0.8, 2.4, Math.PI / 2), 'привяжись сам', own(m, PAINT.white), { ...chalk, h: 1.3, fit: 10, seed: 202 });
    for (const [y, rows, k] of [[14.4, ['есть / нет'], 1], [10.6, ['и то и другое /', 'ни то ни другое'], 2], [6.9, ['тропа протоптана', 'прямо'], 3]]) { const id = m.id(), o = { tone: [0, 0.3, 0.22, 0.34][k], code: 0, emis: 0, id }, h = 3.2, x0 = -28 - k * 0.4, x1 = -16.6 + k * 0.5, tilt = [0, 0.03, -0.04, 0.02][k], at = turned(front(0, 0, -0.48), -22, y, tilt), P = [[x0 + 22, h / 2], [x0 + 23.8, 0], [x1 + 22, 0], [x1 + 22, h], [x0 + 23.8, h]]; m.poly(P.map(([u, v]) => at(u, v, 0.4)), o); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; m.quad(at(...p, 0), at(...q, 0), at(...q, 0.4), at(...p, 0.4), { ...o, tone: 0.16 }); });
      const w = { ...PAINT.white, id: m.id() }; rows.forEach((s, i) => write(m, at, s, w, { pen: k === 2 ? 'finger' : 'brush', h: rows.length > 1 ? 1.1 : 1.6, w: 0.15, x: 1, y: rows.length > 1 ? 1.75 - i * 1.4 : 0.8, align: 'c', fit: 9.4, n: 0.44, dance: 0.4, slant: k * 0.06, seed: 203 + k * 3 + i })); }
  },
  // ── ЛЭП ── паспорт нагрузки на левом столбе; на правом пасынке — из баллончика
  powerline(m, { yl, yr }) {
    sign(m, front(-55, yl + 20.4, -60.1), { x: 0, y: 0, w: 14, h: 9.4, t: 1.15, pad: 1, gap: 0.62, rust: 5, seed: 22 }, ['НАГРУЗКА:', 'ПАРК — 0%', 'ОСВЕЩЕНИЕ — 0%', ['ПРОЧЕЕ — 100%', 'sign', 1.35, { fit: true }]]);
    const id = m.id(), o = { ...PAINT.white, id, dust: id }, at = front(43.8, yr, -65.46), q = { pen: 'spray', w: 0.15, n: 0.05, slant: 0.1, dance: 0.5, gap: 1.6 }; write(m, at, 'это не', o, { ...q, h: 1.7, x: 0.5, y: 3.4, fit: 6, seed: 211 }); write(m, at, 'мельницы', o, { ...q, h: 1.7, x: 0.3, y: 1, fit: 7.8, seed: 212 }); draw(m, at, MILL, o, { pen: 'spray', w: 0.2, x: 7.2, y: 4.4, k: 0.4, n: 0.05, dust: 0.4, drip: 0, seed: 213 });
  },
  // ── дуб ── лист прибит гвоздём: исключён; восстановлен карандашом; по коре — ножом
  raven(m) {
    const s = sheet(m, front(-3.1, 6.4, 3.24), { x: -0.3, y: 0, w: 5.6, h: 5.1, seed: 221, rot: 0.02 }); typed(m, s, ['воробей', 'исключён', 'из числа', 'жильцов'], { x: 0.6, y: 4, h: 0.54, lead: 1.55, w: 4.4 }); { const r = { ...pencil, h: 0.66, n: 0.03, w: 0.15 }; write(m, s.S, 'восстановлен', s.red, { ...r, x: 0.4, y: 0.95, fit: 4.8, rot: 0.03, seed: 222 }); write(m, s.S, 'посмертно', s.red, { ...r, x: 0.9, y: 0.15, fit: 4, rot: 0.03, seed: 223 }); } skin(m, s.S).dot(2.4, 4.6, 0.16, 0.05, m.st8(own(m, PAINT.soot)));
    const o = own(m, PAINT.white), at = Object.assign((u, v, n) => { const r = (v < 6 ? 3.5 - (v - 5) * 0.31 : 3.2) + 0.1 + n, a = -0.56 + u / 3.5; return [-0.5 + Math.sin(a) * r, v, Math.cos(a) * r]; }, { fine: 0.8 }), q = { pen: 'scratch', h: 0.62, w: 0.13, n: 0.04, dance: 0.4, over: 0.06 }; write(m, at, 'урожай не', o, { ...q, x: 0.3, y: 5.3, fit: 3.4, seed: 224 }); write(m, at, 'восстановлен', o, { ...q, x: 0, y: 4.4, fit: 4, seed: 225 });
  },
  // ── врата ── две жестяные таблички на прутьях распахнутых створок; поверхность даёт сама створка (q_gates.js wing): правую толкают, и слова идут с ней
  gates(m, { left = null, right = null }) {
    const wing = (at, w, h, rows, seed) => at && sign(m, at, { x: 0, y: 0, w, h, t: 1.3, o: { tone: 0.16, code: 0, emis: 0 }, d: 0.16, pad: 0.8, gap: 0.6, inset: 0.3, rust: 4, seed }, rows, PAINT.white);
    wing(left, 10.2, 7.4, [['ЭТИ ВРАТА', 'poster', 1.45], ['ПРЕДНАЗНАЧАЛИСЬ', 'poster', 1.1, { fit: true }], ['ТОЛЬКО ТЕБЕ', 'poster', 1.45]], 23); wing(right, 9.6, 4.9, [['ЗАКРЫТО', 'poster', 1.35], ['НЕ БУДЕТ', 'poster', 1.35]], 24);
  },
  // ── автобус ── маршрут над лобовым стеклом; на борту — углём. Имена — внутри, в осмотре
  bus(m, { X0, D: W }) {
    { const at = left(X0 - 0.24, 28.4, -W + 3.4), id = m.id(), w = W - 6.8; slab(m, at, 0, 0, w, 3, 0.2, { ...PAINT.soot, id }, { ...PAINT.black, id: m.id() }); const o = { ...PAINT.white, id }; draw(m, at, [[[0, 0], [2.4, 0]], [[1.6, 0.7], [2.5, 0], [1.6, -0.7]]], o, { pen: 'finger', w: 0.3, x: 0.7, y: 1.5, n: 0.24 }); setType(m, at, 'НА КРАЙ НОЧИ', o, { face: 'poster', h: 1.6, x: 4, y: 0.7, fit: w - 4.8, n: 0.24 }); }
    const o = own(m, PAINT.black); write(m, front(0, 0, 0.06), 'отправление: ...', o, { ...coal, h: 1.05, x: -8.6, y: 10.5, fit: 11, seed: 231 }); write(m, front(0, 0, 0.06), 'прибытие: ...', o, { ...coal, h: 1.05, x: 4.4, y: 10.3, fit: 9.6, seed: 232 });
  },
  // ── канцелярия ── №3 над окном, объявление эмалью, «Приём» на верёвочке; на доске актов — утеряно
  office(m) {
    sign(m, front(-15.2, 30.2, 0.62), { x: 0, y: 0, w: 6.2, h: 3, t: 1.6, d: 0.2, pad: 0.7, inset: 0.3, rust: 3, seed: 25 }, [['№3', 'sign', 1.6]]);
    sign(m, front(-19.4, 6.3, 0.92), { x: 0, y: 0, w: 13.8, h: 6.6, t: 0.68, d: 0.16, pad: 0.7, gap: 0.3, rust: 4, seed: 26 }, [['Приём бланков', 'sign', 1.05], ['о выдаче бланков.', 'sign', 0.9], 'Часы работы: почти.', 'Очередь начинается не отсюда.', 'Откуда — уточняется в окне №3']);
    { const at = turned(front(-13.4, 23.4, -0.4), 0, 0, 0.05), id = m.id(), o = { ...PAINT.soot, id: m.id() }; slab(m, at, 0, 0, 4, 2.2, 0.12, { ...PAINT.paper, id }, o); setType(m, at, 'Приём', { ...PAINT.black, id }, { face: 'sign', h: 1.15, x: 2, y: 0.55, align: 'c', n: 0.16 }); m.tube([at(0.3, 2.2, 0.06), at(2, 4.6, 0.06), at(3.7, 2.2, 0.06)], 0.05, 3, o); }
    { const s = sheet(m, front(30.7, 14.2, -2.32), { x: 0, y: 0, w: 3.5, h: 7, seed: 251, rot: 0.01 }); stack(m, s.S, s.o, { x: 0.35, y: 5.9, w: 2.8, gap: 0.5 }, [['УТЕРЯНО:', 'fat', 0.62, { fit: true }], ['СМЫСЛ', 'fat', 1, { fit: true }]]); bars(m, s.S, { ...PAINT.ash, id: s.id }, { x: 0.45, y: 3.2, w: 2.6, rows: 2, lead: 0.42, t: 0.12, seed: 3 }); tearOff(m, s.S, s.o, { w: 3.5, n: 6, h: 1.5, gone: [1, 4] }); }
  },
  // ── ходатайство ── «Стена, единственная рамка» (folk.js FILES): бланк под мутным стеклом. Печатное — книжным набором, ответы — машинкой; бумага пожелтела, стекло не мыли. Слова — world_folk.js:97
  permit(m) {
    const { x, y, w, h } = PERMIT, b = 0.4, wood = { tone: 0.14, code: 0, emis: 0 }, wid = m.id(); for (const [x0, y0, x1, y1] of [[0, 0, w, b], [0, h - b, w, h], [0, b, b, h - b], [w - b, b, w, h - b]]) m.box(x + x0, y + y0, 0, x + x1, y + y1, 0.55, { ...wood, id: wid });
    m.tube([[x + w * 0.3, y + h, 0.2], [x + w * 0.5, y + h + 0.9, 0.1], [x + w * 0.7, y + h, 0.2]], 0.05, 3, { tone: 0.2, code: 0, emis: 0 }); m.box(x + w * 0.5 - 0.12, y + h + 0.8, 0, x + w * 0.5 + 0.12, y + h + 1.02, 0.3, { tone: 0.1, code: 0, emis: 0 });
    const s = sheet(m, front(x + b, y + b, 0.12), { x: 0.06, y: 0.06, w: w - b * 2 - 0.12, h: h - b * 2 - 0.12, seed: 252, torn: 0.02 }, { tone: 1, code: 0, emis: 0.1 }), W = w - b * 2 - 0.12, H = h - b * 2 - 0.12, k = s.o, g = { ...PAINT.ash, id: s.id };
    // пожелтела с краёв: кромка темнее, неровно, и рыжие крапины
    { const K = skin(m, s.S), A = m.st8({ tone: 0.5, code: 0, emis: 0, id: s.id }), R = rnd(254), run = (x0, y0, x1, y1, nx, ny) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 0.35), P = [], Q = []; for (let i = 0; i <= n; i++) { const t = i / n, d = 0.09 + 0.17 * R(); P.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); Q.push([P[i][0] + nx * d, P[i][1] + ny * d]); if (i) K.fan([P[i - 1], P[i], Q[i], Q[i - 1]], 0, A); } }; run(0, 0, W, 0, 0, 1); run(0, H, W, H, 0, -1); run(0, 0, 0, H, 1, 0); run(W, 0, W, H, -1, 0); for (let i = 0; i < 12; i++) K.dot(R() * W, R() * H, 0.03 + 0.05 * R(), 0, A, 6); }
    const ask = (yy, a, c) => { setType(m, s.S, a, k, { face: 'book', h: 0.285, x: 0.26, y: yy, n: 0.02 }); setType(m, s.S, c, k, { face: 'type', h: 0.28, x: 0.32, y: yy - 0.66, n: 0.02 }); rule(m, s.S, g, 0.2, yy - 0.8, W - 0.2, yy - 0.8, 0.04, 0.015); }; ask(4.42, 'Испрашивается:', 'дождь, один.'); ask(3.0, 'Разрешено:', 'один.');
    ['Графа повторного', 'ходатайства бланком', 'не предусмотрена.'].forEach((r, i) => setType(m, s.S, r, k, { face: 'book', h: 0.222, x: 0.26, y: 1.46 - i * 0.4, n: 0.02 }));
    // стекло: два косых блика и пыль в углах
    { const K = skin(m, front(x + b, y + b, 0.4)), A = m.st8({ ...PAINT.paper, id: s.id }), D = m.st8({ ...PAINT.old, id: s.id }), R = rnd(253); for (const [u, v, l, t] of [[3.15, 5.12, 0.6, 0.05], [3.35, 5.12, 0.38, 0.03], [0.05, 0.6, 0.45, 0.03]]) K.strip([[u, v], [u + l * 0.78, v - l]], () => [t, t], 0, A); for (let i = 0; i < 46; i++) { const e = R() < 0.6, u = e ? R() * (w - b * 2) : R() < 0.5 ? 0.25 * R() : w - b * 2 - 0.25 * R(), v = e ? 0.45 * R() * R() : R() * (h - b * 2); K.dot(u, v, 0.02 + 0.045 * R(), 0, D, 5); } }
  },
  // ── театр ── по доске под афишей — мелом; в углу листа — печать пожарного надзора: слов её не дано, одни чёрточки по кругу
  theater(m, { S, id }) {
    write(m, front(-27, 6.8, -0.68), 'все листы — один месяц', own(m, PAINT.white), { ...chalk, h: 1.5, x: 0.6, y: 0.3, fit: 13.6, seed: 241 });
    const K = skin(m, S), A = m.st8({ ...PAINT.red, id }), ring = (r, w, gap = 0) => { for (let k = 0; k < 20; k++) if (!gap || k % 5) K.strip([0, 1].map(q => { const a = (k + q * (gap ? 0.62 : 1.05)) / 20 * Math.PI * 2; return [10.6 + Math.cos(a) * r, 6.1 + Math.sin(a) * r]; }), () => [w, w], 0.05, A); }; ring(1.75, 0.09); ring(1.32, 0.2, 1); ring(0.86, 0.07); K.strip([[9.9, 5.9], [11.3, 6.3]], () => [0.12, 0.12], 0.05, A);
  },
  // ── ракета ── рекламная табличка
  rocket(m) { const id = m.id(), o = { ...PAINT.black, id }; stack(m, front(-19.8, 12.2, 3.1), o, { x: 0.5, y: 3.2, w: 6.6, gap: 0.42 }, [['MARS: A FRESH START.', 'poster', 0.95, { fit: true }], ['$250,000 / ticket', 'sign', 0.8]]); },
  // ── мусорка ── трафарет на баке: краска села, снизу закоптилась; вывеска на колышке
  dumpster(m, { DX }) {
    TOWN_INK.stencil(m, v => 10 + (v - 8) / 27 * 1.5 + 0.1);
    { const k = own(m, PAINT.black); stack(m, front(DX(-23), 16, 9.92), k, { x: 0.7, y: 3.9, w: 7.6, gap: 0.55 }, [['основано', 'book', 0.95], ['выжившими', 'book', 0.95]]); }
  },
  stencil(m, z, low = 0) {   // low — на сколько ниже: у сгоревшего бака стенка короче
    const wall = (u, v, n) => [u, v, z(v) + n], id = m.id(), o = { ...PAINT.white, id }, rust = { tone: 0.26, code: 0, emis: 0, id }; for (const [s, y] of [['SYSTEM', 24 - low], ['SUICIDE', 17 - low]]) setType(m, wall, s, o, { face: 'poster', h: 5, x: 0, y, align: 'c', track: 0.14, sx: 1.05, n: 0.03, bridge: rust });
    { const K = skin(m, wall), A = m.st8(rust), B = m.st8({ ...PAINT.soot, id }), R = rnd(27); for (let i = 0; i < 90; i++) { const x = -15 + 30 * R(), y = 16.6 - low + 13 * R() ** 1.7, r = 0.12 + 0.5 * R() * R(); K.fan(Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * 1.047) * r * (0.6 + 0.8 * R()), y + Math.sin(k * 1.047) * r * (0.5 + 0.6 * R())]), 0.07, R() < 0.5 ? A : B); } }
  },
  // ── свалка ── пресс: имя трафаретом, номер накладными; у машины — номер тиснением и экран
  press(m, { Y, z }) { const at = front(0, 0, z), id = m.id(), o = { ...PAINT.white, id }; setType(m, at, 'УНИФИКАТОР', o, { face: 'poster', h: 2.3, x: -31, y: Y(33.4), align: 'c', fit: 16, n: 0.03, bridge: { tone: 0.2, code: 0, emis: 0, id } }); setType(m, at, '3000', { ...PAINT.white, id: m.id() }, { face: 'poster', h: 4, x: -31, y: Y(28.2), align: 'c', track: 0.16, way: 'cast', depth: 0.5, side: { tone: 0.24, code: 0, emis: 0 }, n: 0 }); },
  car(m, { zr }) {
    { const id = m.id(), at = front(-4.5, 6, 26.5); setType(m, at, 'AUTOPILOT', { ...PAINT.black, id }, { face: 'sign', h: 1.4, x: 4.5, y: 0.6, align: 'c', fit: 8, way: 'cast', depth: 0.1, side: { ...PAINT.ash }, n: 0 }); }
    { const at = (u, v, n) => [-4.6 + u, 16.9 + v, zr(16.9 + v) + 0.12 + n], id = m.id(); slab(m, at, 0, 0, 7.8, 3.4, 0.06, { ...PAINT.white, code: C.BONE, emis: 2, id }, { ...PAINT.soot, id: m.id() }); const o = { ...PAINT.black, id }; setType(m, at, 'KEEP HANDS', o, { face: 'sign', h: 1, x: 3.9, y: 1.85, align: 'c', n: 0.12 }); setType(m, at, 'ON WHEEL', o, { face: 'sign', h: 1, x: 3.9, y: 0.5, align: 'c', n: 0.12 }); }
  },
  // ── эстакада ── щит стройки, табличка новее; на опоре — три руки, и последняя ровнее всех
  overpass(m, { TOP, f }) {
    const id = m.id(), o = { ...PAINT.black, id }; stack(m, front(-22, TOP + 14, f + 0.02), o, { x: 0.8, y: 6.4, w: 12.4, gap: 0.5 }, [['ПЕРЕХОД НАД ПРОПАСТЬЮ.', 'sign', 1.5, { fit: true, gap: 0.7 }], ['Канат: человек.', 'sign', 0.92], ['Натянут между зверем и сверхчеловеком.', 'sign', 0.92], ['Движение открыто', 'sign', 0.92]]);
    const i2 = m.id(); stack(m, front(-19, TOP + 7, f + 0.44), { ...PAINT.black, id: i2 }, { x: 0.5, y: 2.3, w: 7, gap: 0.36 }, [['Сдача объекта переносится.', 'poster', 0.7], ['Сверхчеловек задерживается', 'poster', 0.7]]);
  },
  pier(m, { z }) {
    const at = front(0, 0, z + 0.05), r = m.id(), o = { ...PAINT.red, id: r, dust: r }, q = { pen: 'spray', h: 1.75, w: 0.16, slant: 0.06, dance: 0.4, gap: 1.6, n: 0.04 }; write(m, at, 'ПРЫГАТЬ', o, { ...q, x: -18.7, y: 8.6, fit: 5.4, seed: 261 }); write(m, at, 'ОБРАТНО', o, { ...q, x: -18.7, y: 6.2, fit: 5.4, seed: 262 }); write(m, at, 'НЕЛЬЗЯ', o, { ...q, x: -18.6, y: 3.8, fit: 5.2, seed: 263 });
    const k = own(m, PAINT.black); write(m, at, 'Можно.', k, { ...pencil, w: 0.13, h: 0.8, x: -12, y: 3.4, seed: 264, n: 0.05 }); write(m, at, 'Но больно.', k, { ...pencil, w: 0.13, h: 0.8, x: -12, y: 2.2, fit: 4.4, seed: 265, n: 0.05 });
    // записка в плёнке: из-под неё — края прежних, тем же почерком
    for (let i = 0; i < 3; i++) { const id = m.id(); paper(m, at, { x: -12.9 + i * 0.28, y: 5 + i * 0.22, w: 5.4, h: 4.6, rot: [0.05, -0.04, 0.02][i], seed: 266 + i, torn: 0.1, n: 0.04 + i * 0.03, o: { ...PAINT.old, id } }); }
    const s = sheet(m, at, { x: -12.4, y: 5.4, w: 5.6, h: 4.6, seed: 269, n: 0.16 }); const c = { pen: 'finger', h: 0.72, w: 0.15, n: 0.04, slant: 0.08, dance: 0.12, seed: 270 }; write(m, s.S, 'Тебе не', s.o, { ...c, x: 0.6, y: 3.3 }); write(m, s.S, 'обязательно', s.o, { ...c, x: 0.6, y: 2.3, fit: 4.6 }); write(m, s.S, 'сегодня.', s.o, { ...c, x: 0.6, y: 1.35 }); write(m, s.S, 'Пожалуйста.', s.o, { ...c, x: 0.6, y: 0.4, fit: 4.6 });
  },
  // ── газопровод ── складская этикетка; мелом по бетону — дата, час, место; версии перечёркнуты, пятая пуста
  pipe(m, { R, CY }) { const at = (u, v, n) => { const a = 0.46 + v / R, r = R + 0.13 + n; return [-15.4 + u, CY + Math.sin(a) * r, Math.cos(a) * r]; }, id = m.id(); setType(m, at, 'NS2 — 2021', { ...PAINT.black, id }, { face: 'sign', h: 1.1, x: 0, y: -0.2, fit: 4.8, n: 0.02 }); bars(m, at, { ...PAINT.black, id }, { x: 0, y: -0.7, w: 4.2, rows: 2, lead: 0.5, t: 0.14, seed: 4 }); },
  slab(m, { y }) {
    const at = lying(0, y, 0), o = own(m, PAINT.white); write(m, at, '26.09.2022', o, { ...chalk, h: 1.2, x: -12.6, y: 3.5, fit: 9, seed: 281 }); write(m, at, '02:03', o, { ...chalk, h: 1.2, x: -1.4, y: 3.5, seed: 282 }); write(m, at, '54.88°N, 15.41°E', o, { ...chalk, h: 1.2, x: -12.6, y: 1.9, fit: 15, seed: 283 }); draw(m, at, [[[-13, 1.3], [-4, 1.15], [8, 1.3]]], o, { pen: 'chalk', w: 0.18, crumb: 0.08 });
    for (let k = 0; k < 5; k++) { const v = 0.1 - k * 1.12; draw(m, at, [[[-13.3, v + 0.4], [-12.8, v + 0.4]]], o, { pen: 'chalk', w: 0.2 }); if (k < 4) scrawl(m, at, o, { x: -12, y: v, w: 8 + (k * 3) % 4 * 2, h: 0.75, seed: 284 + k, cut: true }); }
  },
  // ── затопленный подвал ── пальцем, мокрой золой; рука съехала. Над дверью — жилец, карандашом
  basement(m) {
    const at = front(0, 0, -34.88), o = { tone: 0.62, code: 0, emis: 0, id: m.id() }; write(m, at, 'Iä! Iä! Shub', o, { pen: 'finger', h: 3.1, w: 0.16, x: -7.4, y: -4.8, fit: 13.6, rot: 0.03, slant: 0.1, dance: 0.9, size: 0.1, seed: 291 }); draw(m, at, [[[6.7, -2.9], [8, -3.1], [8.6, -5.4], [8.4, -8.2]]], o, { pen: 'finger', w: 0.42, seed: 292 });
    { const K = skin(m, at), A = m.st8(o), R = rnd(29); for (let i = 0; i < 9; i++) { const x = -7 + 13.5 * R(), l = 1 + 3 * R(); K.strip([[x, -4.4], [x + 0.05, -4.4 - l]], t => [0.13 * (1 - 0.6 * t), 0.13 * (1 - 0.6 * t)], 0.08, A); } }
    const p = own(m, PAINT.white); write(m, at, 'Звонить три раза.', p, { ...pencil, h: 0.85, w: 0.11, x: 9.4, y: -2.2, fit: 7, seed: 293 }); write(m, at, 'Если откроют —', p, { ...pencil, h: 0.85, w: 0.11, x: 9.4, y: -3.7, fit: 6.6, seed: 294 }); write(m, at, 'не заходи.', p, { ...pencil, h: 0.85, w: 0.11, x: 9.5, y: -5.2, seed: 295 });
  },
  // ── радиовышка ── последний диск — прозрачный: прислонён к стопке, на нём маркером
  // at — сам диск (q_radio.js): v — от нижнего края вверх
  disc(m, at) { const o = { tone: 1, code: C.BONE, emis: 0, id: m.id() }; write(m, at, '$0.003', o, { ...pencil, h: 2.9, w: 0.26, x: 0.1, y: 5.2, align: 'c', fit: 13.4, n: 0.02, seed: 301 }); write(m, at, '/ stream', o, { ...pencil, h: 2.3, w: 0.24, x: 0.2, y: 2.3, align: 'c', fit: 10.8, n: 0.02, seed: 302 }); },
  // ── автомат ── «под копотью — „ОБМЕН“»: буквы на стекле короба, копоть — поверх; ниже — эмалевая табличка правил. Обе лежат на выгнутом лице (q_vending.js FACE): top — поверхность короба, face — лица
  vending(m, { top, face, xc }) {
    { const id = m.id(), W = typeWidth('ОБМЕН', 'poster', 2.9, { track: 0.34, sx: 1.2 }); setType(m, top, 'ОБМЕН', { ...PAINT.white, id }, { face: 'poster', h: 2.9, x: 0, y: -1.5, align: 'c', track: 0.34, sx: 1.2, n: 0.03 }); const K = skin(m, top), A = m.st8({ ...PAINT.soot, id }), R = rnd(31); for (let i = 0; i < 40; i++) { const u = R(), x = -W / 2 - 0.6 + (W + 1.2) * u, low = i < 30, y = low ? -1.85 + 0.75 * R() * R() + 1.5 * Math.max(0, u - 0.8) * 5 * R() : -1.2 + 2.5 * R(), r = low ? 0.16 + 0.34 * R() : 0.07 + 0.1 * R(); K.dot(x, y, r, 0.05, A, 6, 0.6); } }           // копоть легла по низу и с правого края, выше — крапом: слово под ней читается
    TOWN_INK.rules(m, face(xc + 2.05, 33.7));
  },
  // табличка правил; sooted — верхние четыре строки закопчены, остались мелкие (ruin_west.js)
  rules(m, at, sooted = false) {
    const f = plate(m, at, { x: 0, y: 0, w: 9.2, h: 11.8, d: 0.34, line: PAINT.black, inset: 0.3, rust: 4, seed: 32 }), o = { ...PAINT.black, id: f.id }, four = ['1. Крутите педали.', '2. Получайте мериты.', '3. Меняйте мериты на еду.', '4. См. п. 1.'], put = (L, h, y, gap) => stack(m, f, o, { x: 0.8, y, w: 7.6, gap }, L.map(s => [s, 'sign', h, { align: 'l' }]));
    let y = 10.9 - 4 * (0.92 + 0.55); if (sooted) four.forEach((s, i) => bars(m, f, { ...PAINT.soot, id: f.id }, { x: 0.8, y: 10.4 - i * 1.47, w: 0.36 * s.length, rows: 1, t: 0.84, seed: 51 + i })); else y = put(four, 0.92, 10.9, 0.55); rule(m, f, o, 0.8, y, 8.4, y, 0.1);
    put(['Выход из цикла — через шоу талантов.', 'Приз: больше не крутить.', 'Победителю — комната с окном на лес.', 'Лес лиственный. Птицы включены'], 0.62, y - 0.5, 0.34);
  },
  // ── бирка о луне ── три руки по очереди
  tag(m, { z }) {
    const id = m.id(), S = paper(m, front(-0.3, 5.6, z), { x: 0, y: 0, w: 7.6, h: 9.4, seed: 311, torn: 0.15, rot: -0.02, o: { ...PAINT.paper, id } }), q = { h: 0.72, w: 0.12, x: 0.5, n: 0.03, fit: 6.6 }, o = { ...PAINT.black, id }; write(m, S, 'Луна, 1 шт.', o, { ...q, pen: 'nib', y: 7.9, h: 0.9, seed: 312 }); write(m, S, 'Цвет не по нормативу.', o, { ...q, pen: 'nib', y: 6.7, seed: 313 }); write(m, S, 'Замена запрошена', o, { ...q, pen: 'nib', y: 5.6, seed: 314 });
    const a = { ...PAINT.ash, id }, r = { ...PAINT.red, id }, p = { ...q, pen: 'finger', slant: 0.24, dance: 0.3 }; write(m, S, 'Ответ: луна единственная,', a, { ...p, y: 4.1, seed: 315 }); write(m, S, 'замены нет', a, { ...p, y: 3.1, seed: 316 }); write(m, S, 'Приказы руководства', r, { ...p, slant: 0, y: 1.6, seed: 317 }); write(m, S, 'не обсуждаются', r, { ...p, slant: 0, y: 0.6, seed: 318 });
  },
  // ── условия дороги ── заголовок виден, пункты — мелким: в этом и лист
  clause(m, { z }) { const id = m.id(), at = front(-5, 11, z + 0.02), o = { ...PAINT.black, id }; stack(m, at, o, { x: 0.8, y: 12.2, w: 8.4, gap: 0.35 }, [['Условия пользования', 'book', 0.78], ['дорогой', 'book', 0.78]]); for (let k = 0; k < 5; k++) { setType(m, at, `${k + 1}.`, o, { face: 'book', h: 0.42, x: 0.7, y: 9.1 - k * 1.25, n: 0.02 }); bars(m, at, { ...PAINT.ash, id }, { x: 1.4, y: 9.3 - k * 1.25, w: 7.8, rows: 2, lead: 0.5, t: 0.2, seed: 33 + k }); } },
  // ── стол находок ── бирки на полке
  annex(m, { k, z }) { const at = front(0, 0, z), t = (i, ink, rows, face, o) => { const q = sheet(m, at, { x: (-4.7 + i * 3.6) * k, y: 14.65 * k, w: 1.6 * k, h: 1.6 * k, seed: 321 + i, torn: 0.06 }, ink); rows.forEach((s, j) => (face ? setType(m, q.S, s, { ...o, id: q.id }, { face, h: 0.52, x: 0.8 * k, y: 1.7 - j * 0.95, align: 'c', n: 0.03 }) : write(m, q.S, s, q.o, { ...pencil, h: 0.5, w: 0.13, x: 0.8 * k, y: 1.8 - j * 0.85, align: 'c', fit: 2.7, n: 0.03, seed: 322 + i * 3 + j }))); }; t(0, PAINT.paper, ['потеряно', 'при беге']); t(1, PAINT.old, ['потеряно', 'вместе', 'с интересом']); t(2, PAINT.red, ['УТЕРЯНО:', 'СМЫСЛ'], 'poster', PAINT.white); },
  // ── палатка ── «к егрессу» — трафаретом по скату; у стойки — инвентарная бирка на бечёвке
  tent(m, { slope, back }) {
    const o = own(m, PAINT.white);
    setType(m, slope, 'К ЕГРЕССУ', o, { face: 'poster', h: 3, x: 0, y: 2.2, track: 0.12, n: 0.12, bridge: { tone: back, code: 0, emis: 0, id: o.id } }); draw(m, slope, [[[0, 0], [4.4, 0]], [[2.8, 1.3], [4.6, 0], [2.8, -1.3]]], o, { pen: 'finger', w: 0.55, x: typeWidth('К ЕГРЕССУ', 'poster', 3, { track: 0.12 }) + 1.6, y: 3.7, n: 0.12 });
    const at = turned(front(21.4, 24.6, 1.6), 0, 0, 0.04), s = sheet(m, at, { x: 0, y: 0, w: 7, h: 8.4, seed: 331 }); typed(m, s, ['бубен; роспись:', 'городок в центре,', 'девять колец,', 'по краю зубцы;', 'трещина поперёк', 'внешнего.'], { x: 0.5, y: 7.2, h: 0.5, lead: 1.75, w: 6 }); setType(m, s.S, 'ЦЕННОСТЬ', s.o, { face: 'sign', h: 0.72, x: 3.5, y: 1.55, align: 'c', n: 0.03 }); setType(m, s.S, 'НЕ УСТАНОВЛЕНА', s.o, { face: 'sign', h: 0.72, x: 3.5, y: 0.5, align: 'c', n: 0.03, fit: 6 }); m.tube([at(3.5, 8.2, 0.1), [27, 36, 1.4]], 0.07, 3, { ...PAINT.old, id: m.id() });
  },
  // ── транспарант ── малярной кистью по брезенту; последнее слово обводили не раз — старые обводки торчат по краю
  banner(m, { TY, sag }) {
    const at = (u, v, n) => [u, TY + v - sag(u), 0.12 + n], o = own(m, PAINT.lime), b = { pen: 'brush', h: 9.4, w: 0.15, dance: 0.35, size: 0.03, gap: 1.6, hair: 7, n: 0.06, fit: 0 }, [[w1, q1], [w2, q2]] = BANNER_WORDS; write(m, at, w1, o, { ...b, ...q1, drip: 0.6 });
    write(m, at, 'SOON', own(m, PAINT.ash), { ...b, x: 20.6, y: 5.2, seed: 342, drip: 0.2, fit: 60, n: 0.05 }); write(m, at, w2, own(m, PAINT.white), { ...b, ...q2, drip: 0.9, n: 0.1 });
    setType(m, at, 'дата уточняется. место уточняется. реальность уточняется.', own(m, PAINT.lime), { face: 'sign', h: 1.9, x: 0, y: 1.6, align: 'c', track: 0.08, n: 0.06 });
  },
  // ── поезд ── мел сцепщика по вагону, приписка трафаретом, мел кондуктора — старой орфографией, мел обходчика
  wagon(m, { x, y, z }) { const at = lying(0, y, 0), o = own(m, PAINT.white), q = { ...chalk, h: 1.7, w: 0.14, n: 0.05 }; write(m, at, 'Нет правильного', o, { ...q, x: x + 1.6, y: -z - 9.3 + 3, fit: 13.4, seed: 351 }); write(m, at, 'в неправильном.', o, { ...q, x: x + 1.9, y: -z - 9.3 + 0.4, fit: 13, seed: 352 }); write(m, at, 'Но сидеть —', o, { ...q, x: x + 21.4, y: -z - 9.3 + 3, fit: 12, seed: 353 }); write(m, at, 'можно.', o, { ...q, x: x + 21.8, y: -z - 9.3 + 0.4, seed: 354 }); },
  station(m, { x, y, z }) { const o = own(m, PAINT.white); setType(m, lying(0, y, 0), 'АСТАПОВО', o, { face: 'poster', h: 2.2, x, y: -z, track: 0.14, n: 0.05, bridge: { tone: 0.3, code: 0, emis: 0, id: o.id } }); },
  engine(m, { z }) { const at = front(0, 0, z), o = own(m, PAINT.white), q = { ...chalk, h: 1.15, w: 0.13, slant: 0.2, dance: 0.2, n: 0.06 }; write(m, at, 'пассажиръ сошелъ. дальше не поѣхалъ', o, { ...q, x: 11.4, y: 18.2, fit: 17.6, seed: 361 }); write(m, at, 'дѣло закрыто', o, { ...q, x: 12.4, y: 16.4, fit: 8, seed: 362 }); },
  cab(m, { z }) { const at = front(0, 0, z), o = own(m, PAINT.white); write(m, at, 'расхождение: 18 мин.', o, { ...chalk, h: 1.05, x: 30, y: 16.6, fit: 13, n: 0.06, seed: 371 }); write(m, at, 'прав поезд', o, { ...chalk, h: 1.05, x: 30.6, y: 14.8, fit: 7.4, n: 0.06, seed: 372 }); },
  // ── метро, заклеенный вход ── трафарет над входом полустёрт; рядом мелом — белый кролик
  metro(m, { z, zs, g }) { if (g) { write(m, soil(g, -19, z + 12), 'я опаздываю', own(m, PAINT.white), { pen: 'scratch', h: 1.7, w: 0.16, fit: 12.6, rot: 0.07, slant: 0.3, dance: 0.7, size: 0.08, n: 0.02, seed: 163 }); const o2 = own(m, PAINT.black); for (let k = 0; k < 4; k++) draw(m, soil(g, 0, z + 21), HARE, o2, { pen: 'finger', w: 0.42, x: -3.4 + 1.5 * (k % 2) + k * 0.9, y: k * 5.6, k: 0.8, rot: k % 2 ? -0.1 : 0.14, n: 0.02, seed: 164 + k }); }      // на бегу, палкой; следы — под ленту
    const id = m.id(), at = front(0, 20.15, z), o = { ...PAINT.lime, id }; setType(m, at, 'LASCIATE OGNI SPERANZA', o, { face: 'roman', h: 1.25, x: 0, y: 0.3, align: 'c', track: 0.16, n: 0.05 }); const K = skin(m, at), A = m.st8({ tone: 0.4, code: 0, emis: 0, id }), R = rnd(38); for (let i = 0; i < 34; i++) { const x = -13 + 26 * R(), r = 0.3 + 0.9 * R() * R(); K.fan(Array.from({ length: 7 }, (_, k) => [x + Math.cos(k * 0.9) * r * (0.6 + 0.7 * R()), 0.9 + (R() - 0.5) * 1.1 + Math.sin(k * 0.9) * 0.4]), 0.08, A); } draw(m, front(0, 0, zs), RABBIT, own(m, PAINT.white), { pen: 'chalk', w: 0.16, x: 20.95, y: 7, k: 0.62, n: 0.05, crumb: 0.08, seed: 381 }); },
  // ── пиццерия ── коврик, меню под стеклом у витрины, чек на коробке
  mat(m, { y }) { const o = own(m, PAINT.white); setType(m, lying(0, y, 0), 'Welcome', o, { face: 'fat', h: 1.7, x: 13.9, y: -4.6, align: 'c', track: 0.08, n: 0.02 }); const K = skin(m, lying(0, y, 0)), A = m.st8({ tone: 0.2, code: 0, emis: 0, id: o.id }), R = rnd(39); for (let i = 0; i < 22; i++) K.dot(13.9 + (R() - 0.5) * 6, -3.8 + (R() - 0.5) * 1.6, 0.2 + 0.4 * R(), 0.05, A, 6, 0.7); },
  menu(m, { x, y, z }) { const id = m.id(), at = lying(x - 1.3, y, z + 1.7), o = { ...PAINT.black, id }; setType(m, at, 'маргарита —', o, { face: 'book', h: 0.3, x: 1.3, y: 1.9, align: 'c', n: 0.02, fit: 2.2 }); setType(m, at, '0.0001 BTC', o, { face: 'book', h: 0.3, x: 1.3, y: 1.3, align: 'c', n: 0.02 }); },
  receipt(m) { const id = m.id(), o = { ...PAINT.ash, id }, at = lying(-1.6, 0.08, 2.2); [['22.05.2010', 3.5], ['2 pizzas', 2.7], ['10 000 BTC', 1.9], ['L.H.', 0.8]].forEach(([s, y]) => setType(m, at, s, o, { face: 'type', h: 0.46, x: 0.3, y, n: 0.02, fit: s.length > 9 ? 2.6 : 0 })); },
};
// запись сеанса — построчно, как ломает её экран; где они на стекле — q_terminal.js
export const TERM_ROWS = ['How can I help', 'you today?', 'I would prefer', 'not to.', 'Session expired.', 'Reconnect?', 'Prefer. Not. To.'];
export { typed, sheet, sign, scrawl, chalk, coal, pencil };
