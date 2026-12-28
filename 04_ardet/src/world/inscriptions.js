// ═══════════════════════════════════════
// НАДПИСИ СТЕН — проступают тому, кто постоял рядом.
// На вещи — рука, а не шрифт (render/hand.js): штрихи красками канона, в городке и на
// кольцах одинаково; слова читаются в осмотре (world/potemkin.js lookText).
// У построек колец строки ложатся на стену по рисунку (wallMask, placeLines) — мелом.
// У мест городка поверхность и инструмент выбраны руками, место за местом (TOWN).
// ═══════════════════════════════════════
import { t } from '../core/time.js';
import { X } from '../render/context.js';
import { scaler } from '../render/scaler.js';
import { handWrite, handWidth, BONE, ASH, COAL, CINNABAR } from '../render/hand.js';

export const hiddenInscriptions = {
  graffiti: ['мох помнит', 'поколения сходятся', 'стены читают тебя', '.dna → мох'],
  church: ['LASCIATE OGNI SPERANZA', 'вобла не горит (проверено)', 'бога нет. мха — да', 'iä не пишется через у', 'запись #99 в каталоге'],
  crypt: ['девять ярусов. ниже нет.', 'лёд тает', 'предатели всплывают'],
  library: ['полка 3.14', 'книга другого цвета', '14 млн единиц — было', 'короткое замыкание', 'тушили водой', 'мох читает'],
  ruins: ['жильцы съехали раньше пожара', 'счётчик остановился в среду', 'ключ под ковриком ждёт', 'окна помнят свет внутри', 'дом горит изнутри тише'],
  fountain: ['ПОМНИ', 'рьё ушёл первым', 'крысы умнее', 'ангел без головы', 'голова в чаше'],
  altar: ['мох помнит', 'мох всегда помнил', 'подпись оформлена', 'до рождения', 'продолжай'],
};

// перенос пасхального фонда — строки добавляются к своим локациям
import { EGG_INSCRIPTIONS } from '../content/eggs_transfer.js';
for (const [loc, lines] of Object.entries(EGG_INSCRIPTIONS)) {
  (hiddenInscriptions[loc] = hiddenInscriptions[loc] || []).push(...lines);
}

// Стена — это строки; фраза бывает разбита на несколько. Сами собой склеиваются строки после
// запятой в конце и внутри незакрытых «кавычек»; где фраза разбита без знаков, она записана здесь
// руками: номера строк одной фразы (что не названо — отдельной строкой). Всю стену одной фразой — 'all'
const GROUPS = {
  tent: [[0, 1, 2], [3]], posterwall: [[0], [1], [2], [3], [4], [5], [6, 7, 8], [9, 10], [11], [12]],
  ar_40: 'all', ar_43: 'all',
  ar_2: 'all', ar_12: 'all', ar_16: 'all', ar_18: 'all', ar_21: [[0], [1, 2]], ar_25: 'all', ar_27: 'all', ar_30: [[0], [1, 2]],
  ar_31: 'all', ar_41: 'all', ar_50: 'all', ar_63: 'all', ar_66: [[0, 1], [2]], ar_67: 'all', ar_68: 'all', ar_69: [[0], [1, 2]],
  ar_70: 'all', ar_73: 'all', ar_78: 'all', ar_79: [[0], [1, 2]], ar_84: 'all', ar_85: [[0, 1], [2]],
  ar_107: 'all', ar_109: 'all', ar_117: 'all', ar_118: 'all', ar_159: 'all',
};
const count = (s, ch) => s.split(ch).length - 1;
// фразы стены рядами: по ручной разметке или по запятым и кавычкам — [[ряд, ряд], [ряд], …]
function phraseRows(id) {
  const lines = hiddenInscriptions[id] || [];
  const g = GROUPS[id];
  if (g === 'all') return lines.length ? [lines.slice()] : [];
  if (Array.isArray(g)) return g.map(ix => ix.map(i => lines[i]).filter(Boolean)).filter(r => r.length);
  const out = [];
  let cur = null;
  for (const l of lines) {
    if (cur) cur.push(l); else cur = [l];
    const s = cur.join(' '), open = count(s, '«') > count(s, '»');
    if (!open && !/,$/.test(String(l).trim())) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}
// фразы стены — мыслями на сцене (world/heard.js): ряды одной фразы идут подряд
export const wallPhrases = id => phraseRows(id).map(r => r.join(' '));
// они же рядами: в объёме буквы на стене настоящие, и разбивка строк своя (proto3d/wallhand.js)
export const wallRows = phraseRows;
const wallProx = {};
// локации по id — один раз (надписей на постройках эпох сотня)
let byId = null;
const locOf = (locations, id) => {
  if (!byId || byId.size !== locations.length) byId = new Map(locations.map(l => [l.id, l]));
  return byId.get(id);
};

// проступившее (world/heard.js — мысли на сцене театра): ловушку ставит main.js
let revealHook = null;
export function setRevealHook(fn) { revealHook = typeof fn === 'function' ? fn : null; }

export function updateProximity(player, locations) {
  for (const locId of Object.keys(hiddenInscriptions)) {
    const l = locOf(locations, locId);
    if (!l) continue;
    const dx = player.x - (l.x + l.w / 2);
    const dy = player.y - (l.archDraw ? l.archGy - Math.min(l.h / 2, 30) : l.y + l.h / 2);   // у высокой постройки — от подножия, не от середины рамки
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 60 && !player.moving && (wallProx[locId] || 0) < SHOW_AT + 120) {   // счёт до проявления, дальше не растёт
      wallProx[locId] = (wallProx[locId] || 0) + 1;
      if (wallProx[locId] === SHOW_AT && revealHook) revealHook('i', locId, l);   // проступила при нём
    }
  }
}

// надпись проступает одним ответом: постоял у стены 2,5 с (тот же срок, что у шва подделки,
// world/potemkin.js STILL_DELAY) — видны все строки разом; дольше стоять — больше не прибавится
// (таблица покоя: ответ короткий, твёрдый, убывающий; .claude/skills/ardet-scene-accept §4)
const SHOW_AT = 150;
const revealedOf = (locId, n) => ((wallProx[locId] || 0) < SHOW_AT ? 0 : n);
// проступившие строки — для осмотра постройки (world/potemkin.js lookText): на стене штрихи, прочесть — там
export function wallLines(locId) {
  const lines = hiddenInscriptions[locId];
  return lines ? lines.slice(0, revealedOf(locId, lines.length)) : [];
}
// строки, которых игра словами не приводит (weave/VOICES.md §1, «Права»: охраняются до конца 2059 года —
// «в игре — не цитировать, только устройство»): на вещи они остаются царапиной, в осмотр не идут
const UNQUOTED = new Set(['не могу продолжать', 'продолжаю']);
// то же для осмотра места: фразами в кавычках; фраза, разбитая на ряды, — одной, ряды через косую черту;
// кавычки внутри — лапками
export function wallShown(locId) {
  const lines = hiddenInscriptions[locId];
  if (!lines || !revealedOf(locId, lines.length)) return [];
  return phraseRows(locId).map(r => r.filter(l => !UNQUOTED.has(l))).filter(r => r.length)
    .map(r => '«' + r.join(' / ').replace(/«/g, '„').replace(/»/g, '“') + '»');
}
// где написано — началом строки осмотра: у постройки колец — на стене, у места городка — своё
export const wallWhere = loc => (loc && !loc.archDraw && TOWN[loc.id] && TOWN[loc.id].on) || 'На стене';

// штрихи вместо букв (слово автора 25.10): на фасаде — рука, а не шрифт; по знаку на букву,
// пробел — просвет; каждая надпись всегда одними и теми же штрихами (render/hand.js). Стены колец — мелом
const scribble = (ctx, text, x, y, seed, maxW) => handWrite(ctx, text, x, y, seed, maxW, 'chalk', 1);
// ширина строки штрихами — та же, что у руки
const strokeW = (text, seed) => handWidth(text, seed, 'chalk');

// Стена — по рисунку, а не по рамке: рисунок постройки прогоняется вхолостую (запись fillRect,
// без холста) в карту «светлое / тёмное / почти чёрное / пусто» в координатах рамки; строка ищет
// сперва светлую стену, у тёмных построек — тёмную, и только потом почти чёрную (там и проёмы).
// Карта — одна на вид и размер.
const MASKS = new Map();
function lum(c) {
  if (typeof c !== 'string') return 128;
  let m = c.match(/^#([0-9a-f]{6})$/i);
  if (m) { const n = parseInt(m[1], 16); return ((n >> 16 & 255) + (n >> 8 & 255) + (n & 255)) / 3; }
  if ((m = c.match(/^#([0-9a-f]{3})$/i))) return [...m[1]].reduce((a, h) => a + parseInt(h + h, 16), 0) / 3;
  if ((m = c.match(/^rgba?\(([^)]+)\)/))) { const v = m[1].split(',').map(Number); return (v[0] + v[1] + v[2]) / 3; }
  return 128;
}
function wallMask(l) {
  const key = l.archDraw;
  let byDim = MASKS.get(key);
  if (!byDim) MASKS.set(key, byDim = new Map());
  const dk = l.w + 'x' + l.h;
  if (byDim.has(dk)) return byDim.get(dk);
  const W = l.w, H = l.h, M = new Int8Array(W * H).fill(-1);       // -1 пусто, 0 почти чёрное, 1 тёмное, 2 светлое
  const st = { fillStyle: '#000', globalAlpha: 1 };
  let tx = 0, ty = 0;
  const stack = [];
  const ctx = new Proxy(st, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'fillRect') return (x, y, w, h) => {
        if (o.globalAlpha < 0.5) return;
        const L = lum(o.fillStyle), v = L > 40 ? 2 : L > 18 ? 1 : 0;
        const x0 = Math.max(0, Math.round(x + tx - l.x)), y0 = Math.max(0, Math.round(y + ty - l.y));
        const x1 = Math.min(W, Math.round(x + w + tx - l.x)), y1 = Math.min(H, Math.round(y + h + ty - l.y));
        for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) M[j * W + i] = v;
      };
      if (k === 'translate') return (a, b) => { tx += a; ty += b; };
      if (k === 'save') return () => stack.push([tx, ty, o.globalAlpha, o.fillStyle]);
      if (k === 'restore') return () => { const v = stack.pop(); if (v) [tx, ty, o.globalAlpha, o.fillStyle] = v; };
      if (k === 'setTransform') return (a, b, c, d, e, f) => { tx = e || 0; ty = f || 0; };
      if (k === 'measureText') return () => ({ width: 0 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(Math.max(0, w * h * 4)) });
      if (k === 'canvas') return { width: 0, height: 0 };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  try { l.archDraw(ctx, l.archX, l.archGy, 0); } catch (e) { /* без карты — по рамке */ }
  const RW = l.archDraw.wall;                                      // [x0, y0, x1, y1] в рамке: строки — только сюда (борт, а не насыпь)
  if (RW) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (i < RW[0] || i >= RW[2] || j < RW[1] || j >= RW[3]) M[j * W + i] = -2;   // −2: туда строке нельзя ни одним рядом
  byDim.set(dk, M);
  return M;
}

// места строк постройки: строка (четыре ряда штрихов) ложится на самый длинный отрезок, где из
// четырёх рядов хотя бы три — стена (светлая, если есть), — ниже и шире лучше, верхняя треть —
// только если ниже негде (арки, решётки); строки не налезают друг на друга. Нет такого отрезка — нижняя треть рамки, как прежде.
const PLACES = new Map();
function placeLines(l, lines) {
  const W = l.w, H = l.h, M = wallMask(l), out = [], used = new Uint8Array(H);
  for (let i = 0; i < lines.length; i++) {
    const need = strokeW(lines[i], i + l.id.length * 7);
    let best = null;
    // сперва — где стена во всех четырёх рядах, потом — хотя бы в трёх (у крупной постройки край перрона
    // или карниза ложится через ряд: строка там висела бы в воздухе)
    for (const [lo, rows] of [[2, 4], [1, 4], [0, 4], [2, 3], [1, 3], [0, 3]]) {   // светлая стена, тёмное тело, хоть что-то, но не воздух
      const ok = (x, b) => { let n = 0; for (let j = b; j < b + 4; j++) { const v = M[j * W + x]; if (v === -2) return false; if (v >= lo) n++; } return n >= rows; };
      if (best && best.take >= Math.min(need, 24)) break;
    for (let b = H - 5; b >= 0; b--) {
      let clash = false;
      for (let j = b - 1; j < b + 5; j++) if (j >= 0 && j < H && used[j]) clash = true;
      if (clash) continue;
      for (let x = 0; x < W;) {
        if (!ok(x, b)) { x++; continue; }
        let e = x;
        while (e < W && ok(e, b)) e++;
        const L = e - x, take = Math.min(L, need);
        if (L >= 10) {
          const score = take + (take >= need ? 20 : 0) + 6 * b / H - (b < H * 0.3 ? 12 : 0);   // верх — только если ниже негде
          if (!best || score > best.score) best = { score, x0: x + ((L - take) >> 1), b, take };
        }
        x = e;
      }
    }
    }
    if (best) {
      for (let j = best.b - 1; j < best.b + 5; j++) if (j >= 0 && j < H) used[j] = 1;
      out.push({ lx: l.x + best.x0, ly: l.y + best.b + 4, mw: Math.max(12, best.take) });
    } else {
      out.push({ lx: l.x + 3 + (i % 2) * Math.max(0, W - 60), ly: l.y + Math.round(H * 0.62) + i * 6, mw: Math.max(12, W - 8) });
    }
  }
  return out;
}
export function wallPlace(l, i) {
  let p = PLACES.get(l.id);
  if (!p || p.draw !== l.archDraw) PLACES.set(l.id, p = { draw: l.archDraw, at: placeLines(l, hiddenInscriptions[l.id] || []) });
  return p.at[i] || p.at[p.at.length - 1];
}
export const _scribble = scribble, _wallMask = wallMask;

// ── МЕСТА ГОРОДКА: где и чем проступает (рамка места: x вправо, y вниз; ряд — [x, y, ширина, инструмент, краска]) ──
// y — низ ряда: знаки стоят над ним в четыре точки. Ряд на строку, по порядку строк места; строк больше,
// чем рядов, — лишние читаются только в осмотре. on — где написано, началом строки осмотра.
// Инструмент — по поверхности и по голосу строки: человек пишет мелом, углём или царапает,
// казённое и вывески набиты трафаретом; вымаранное — плашкой.
const C = 'chalk', U = 'coal', S = 'scratch', T = 'stencil';
export const TOWN = {
  graffiti:   { on: 'На стене', rows: [[40, 30, 17, C], [37, 9, 20, U], [41, 16, 16, U], [40, 35, 17, C], [4, 39, 53, T], [4, 44, 42, T]] },
  church:     { on: 'На камне', rows: [[66, 66, 26, S], [66, 72, 26, C], [66, 78, 26, C], [66, 84, 24, C], [5, 68, 16, C], [5, 76, 15, C]] },
  crypt:      { on: 'На камне', rows: [[4, 6, 32, S], [13, 13, 15, C], [5, 32, 26, S], [33, 32, 4, S]] },
  library:    { on: 'На фризе и ступенях', rows: [[5, 24, 18, C], [26, 24, 18, C], [47, 24, 18, C], [85, 24, 14, C], [10, 77, 26, U], [44, 77, 26, U], null, null] },
  ruins:      { on: 'На стене', rows: [[10, 29, 34, C], [65, 89, 17, C], [65, 85, 17, C], [46, 29, 34, C], [10, 47, 34, C], [46, 47, 34, C]] },
  fountain:   { on: 'На борту чаши', rows: [[15, 37, 15, S], [31, 37, 9, S], [7, 35, 7, S], [41, 35, 5, S], [18, 42, 14, S]] },
  altar:      { on: 'На камне', rows: [[18, 22, 20, S], [17, 27, 22, S], [20, 32, 16, S], [9, 33, 5, S], [46, 31, 5, S]] },
  pit:        { on: 'У края, по земле', rows: [[4, 29, 16, S], [22, 29, 16, S]] },
  watchtower: { on: 'На досках', rows: [[3, 21, 4, S], [8, 21, 4, S], [13, 21, 4, S], [18, 21, 4, S], [23, 21, 4, S]] },
  exit:       { on: 'На щите', rows: [[4, 9, 12, C], [4, 14, 12, C], [17, 8, 9, C], [17, 15, 9, C], [45, 27, 8, T, COAL], [10, 38, 16, S], [13, 43, 10, S]] },
  theater:    { on: 'На доске объявлений', rows: [[16, 42, 10, U], [16, 46, 8, U]] },
  riverbed:   { on: 'На дне, по глине', rows: [[22, 12, 16, S], [29, 19, 3, S], [8, 26, 22, S], [34, 26, 18, S], [10, 31, 40, S]] },
  tent:       { on: 'На брезенте', rows: [[6, 9, 26, U], [34, 9, 26, U], [6, 14, 28, U], [38, 14, 22, T]] },
  lake:       { on: 'На табличке', rows: [[84, 35, 6, U], null] },
  train:      { on: 'На борту', rows: [[92, 27, 26, T, BONE], [12, 29, 17, C], [12, 34, 17, C], [32, 24, 13, C], [32, 29, 13, C]] },
  billboard:  { on: 'На щите', rows: [[51, 14, 21, C], [55, 35, 22, C], [6, 43, 40, C], [50, 43, 40, C]] },
  powerline:  { on: 'На земле', rows: [[2, 39, 24, S], [4, 44, 24, S], null] },
  campfire:   { on: 'На земле', rows: [[4, 45, 22, S], [28, 45, 24, S], [8, 50, 40, S], [14, 55, 28, S]] },
  raven:      { on: 'На стволе', rows: [[20, 22, 6, S], [20, 28, 6, S], [21, 34, 5, S]] },
  posterwall: { on: 'На афишах', rows: [[5, 9, 14, U], [24, 9, 12, U], [42, 12, 14, U], [45, 24, 20, T], [45, 29, 20, T], [45, 34, 18, U], [5, 28, 16, U], [5, 32, 14, U], [24, 30, 14, U], [24, 34, 12, U], [8, 36, 12, U], [44, 16, 18, U], [6, 44, 56, T, BONE]] },
  gates:      { on: 'На створке', rows: [[9, 22, 22, T, BONE], [11, 28, 18, T, BONE]] },
  bus:        { on: 'На борту', rows: [[26, 27, 34, T, COAL], [26, 33, 16, U], [44, 33, 16, U]] },
};
// краска ряда по умолчанию — краска инструмента (мел — КОСТЬ, уголь — почти НОЧЬ, царапина — КОСТЬ с тенью, трафарет — КИНОВАРЬ)
export const _colors = { BONE, ASH, COAL, CINNABAR };

export function draw(camera, locations) {
  const ctx = X;
  for (const locId of Object.keys(hiddenInscriptions)) {
    const prox = wallProx[locId] || 0;
    if (prox < SHOW_AT) continue;
    const l = locOf(locations, locId);
    if (!l) continue;
    const sx = l.x - camera.x;
    const sy = l.y - camera.y;
    if (sx < -100 || sx > scaler.vw + 100 || sy < -60 || sy > scaler.vh + 60) continue;

    const lines = hiddenInscriptions[locId];
    const revealed = revealedOf(locId, lines.length);
    const rows = l.archDraw ? null : (TOWN[locId] && TOWN[locId].rows) || [];
    const lineAge = prox - SHOW_AT;
    const alpha = Math.min(0.5, lineAge / 120) * 0.9;
    for (let i = 0; i < revealed; i++) {
      const A = alpha * (0.85 + 0.15 * Math.sin(t * 0.01 + i * 2));
      const seed = i + locId.length * 7;
      if (rows) {                                                  // место городка: свой ряд, свой инструмент
        const r = rows[i];
        if (r) handWrite(ctx, lines[i], l.x + r[0], l.y + r[1], seed, r[2], r[3], A, r[4]);
      } else {                                                     // постройка эпохи: по стене, строка под строкой — мелом
        const w = wallPlace(l, i);
        handWrite(ctx, lines[i], w.lx, w.ly, seed, w.mw, 'chalk', A);
      }
    }
  }
}
// для проверок и листа-пробы: надпись места проступила целиком; этим же объём говорит осмотру, что стена прочитана
export function _revealNow(locId) { wallProx[locId] = SHOW_AT + 120; }
export function _hideAll() { for (const k of Object.keys(wallProx)) delete wallProx[k]; }
