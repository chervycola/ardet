// ═══════════════════════════════════════
// НАРОД МИРА — ЖИТЕЛИ (пул FOLK, волна III; слово автора 28.11: «погнали жителей FOLK»).
// Двадцать жителей пула: Дежурный криосклепа уже стоит в изнанке (world/underside.js); здесь —
// девятнадцать. Каждый — фигура общего кроя (sprites/npcs/folkFigure.js) со своей работой и
// вещью сцены; осмотр — по сцене пула, разговор — реплика пула (content/folk_residents.js).
// Механика — та, что не требует новых систем (п):
//  · Фонарщица — подержал лестницу: её фонарь горит навсегда (раз за путь; выбор столба — позже);
//  · Обходчик — стук по рельсу, через паузу звон возвращается тише (обошёл стороны света);
//  · Переписчик — без места: раз на кольцо, постоял — за спиной «Перепись. Вы дома?»; дальше
//    сверяет и называет место словами описи — без карты и координат;
//  · Смотритель нилометра — уровень в локтях: сколько странник смотрел на юг (минута — локоть);
//  · Обжигальщица — продиктовал обиду: табличка сохнет; на другие сутки — треснула, удовлетворена;
//  · Смотрительница сада — досмотрел разглаживание (двадцать секунд не отходя) — пятнадцатый камень;
//  · Экзаменатор — сел в келью: билет; просидел над листом — печать «ДОПУЩЕН К СЛУЖБЕ»;
//  · Пограничник — в сумерки церемония флагов; после — две чашки на черте: берёшь со своей стороны;
//  · Ремонтник — вывеска горит через один, каждую ночь по-новому;
//  · Будка суфлёра — шёпотом подаёт найденное в мире, по одной;
//  · Маячник — говорит однажды; дальше молчит.
// Позже (решение автора): ночлег у Ключницы, лодка Перевозчика по реке, прописка Переписчика,
// луч Маячника по кольцам, выбор столба Фонарщицы, обиды из журнала (weave/DECISIONS_2026-11-25.md).
// ═══════════════════════════════════════
import { RESIDENT_TEXT as TX, cubits, CENSUS } from '../content/folk_residents.js';
import { drawFolkFigure, NI, BO, AS, CIN, SPARK, SKIN } from '../sprites/npcs/folkFigure.js';
import { useTexts } from './useActions.js';
import { free } from './recount.js';
import { ringAt, trailPoint, warpedDist, TOWN, RINGS, rk } from './disc.js';
import { sideAt } from './relief.js';
import { idealRiver, idealArcs } from './arteries.js';
import { phaseAt, skyAt, dayIndex } from './sky.js';
import { placeStamp } from './placeStamp.js';
import { getCollectedIds, loreTextOf } from './lore.js';

const q = Math.round;
const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(q(x), q(y), w, h); };
const phaseName = t => skyAt(phaseAt(t)).name;
const isNight = t => phaseName(t) === 'ночь';
const isDusk = t => phaseName(t) === 'сумерки';

// состояние жителей (сохраняется)
export const R = { lamp: false, census: new Set(), south: 0, kiln: null, kilnDone: 0, garden: false, gardenT: 0,
  exam: null, prompt: 0, cur: null, echo: [], said: [] };

// ── вещи сцены (рисунок: x, y — угол места, gy — земля, t — шаг мира) ──
const WOOD = '#5a4632', WOOD2 = '#3a2818', IRON = '#4a4c4e', CLAY = '#9a6a4a', CLAY2 = '#7a5038', STONE = '#5e5e5d', STONE2 = '#474442';
function ellipseRing(c, cx, cy, rx, ry, col, a) {
  c.globalAlpha = a; c.fillStyle = col;
  for (let i = 0; i < 28; i++) { const u = i / 28 * Math.PI * 2; c.fillRect(q(cx + Math.cos(u) * rx), q(cy + Math.sin(u) * ry), 1, 1); }
  c.globalAlpha = 1;
}
function lampPost(c, x, gy, lit, trod) {
  if (trod) ellipseRing(c, x, gy, 7, 2, NI, 0.45);                          // протоптано кругом — примерялась
  r(c, x, gy - 36, 1, 36, IRON); r(c, x - 1, gy - 1, 3, 1, IRON);
  r(c, x - 2, gy - 42, 5, 6, '#2a2620'); r(c, x - 1, gy - 41, 3, 4, lit ? SPARK : '#3a3a38');
  if (lit) r(c, x, gy - 40, 1, 2, '#ffd9a0');
  r(c, x - 2, gy - 43, 5, 1, IRON); r(c, x - 3, gy - 34, 7, 1, IRON);       // крышка, перекладина для лестницы
}
const PROPS = {
  folk_lamplighter(c, l, gy, t) {
    const px = l.x + 6;
    lampPost(c, px, gy, R.lamp, true);
    lampPost(c, l.x + l.w - 2, gy, false, true);                             // соседний — тёмный, протоптан
    if (!R.lamp) {                                                           // стремянка у столба
      const a = l.x + 9, b = l.x + 17;
      for (let k = 0; k < 24; k++) { r(c, a + k * 0.12, gy - k, 1, 1, WOOD); r(c, b - k * 0.12, gy - k, 1, 1, WOOD); }
      for (const k of [5, 10, 15, 20]) r(c, a + k * 0.12, gy - k, b - a - k * 0.24, 1, WOOD2);
    } else { r(c, l.x + 9, gy - 22, 2, 22, WOOD); r(c, l.x + 9, gy - 22, 1, 22, WOOD2); }   // сложена у столба
  },
  folk_ferryman(c, l, gy, t) {
    const x = l.x;
    r(c, x + 1, gy - 15, 1, 15, WOOD); r(c, x - 2, gy - 17, 9, 4, BO); r(c, x - 1, gy - 16, 7, 1, NI); r(c, x - 1, gy - 14, 5, 1, NI);   // «ПРИСТАНЬ»
    c.globalAlpha = 0.3; for (let i = 0; i < 6; i++) r(c, x + 36 + i * 2, gy - 2 + (i & 1), 2, 1, '#8a7a5a'); c.globalAlpha = 1;   // след затягивает пылью
    r(c, x + 8, gy - 3, 28, 1, WOOD2); r(c, x + 6, gy - 7, 32, 4, WOOD); r(c, x + 6, gy - 7, 32, 1, '#7a6040'); r(c, x + 5, gy - 6, 1, 2, WOOD);
    r(c, x + 9, gy - 1, 24, 1, IRON);                                       // полозья
    for (let i = 0; i < 4; i++) r(c, x + 2 + i, gy - 4 - (i >> 1), 2, 1, WOOD2);   // сходни поданы
  },
  folk_lineman(c, l, gy, t) {
    for (let i = 0; i < l.w; i += 4) r(c, l.x + i, gy - 3, 2, 4, WOOD2);
    r(c, l.x, gy - 3, l.w, 1, IRON); r(c, l.x, gy, l.w, 1, IRON);
    r(c, l.x + 2, gy - 8, 3, 4, '#2a2620'); r(c, l.x + 3, gy - 7, 1, 2, isNight(t) ? SPARK : '#4a4030');   // фонарь у ног
  },
  folk_postwoman(c, l, gy, t) {},
  folk_weather(c, l, gy, t) {
    const x0 = l.x + 14, x1 = l.x + 26, top = gy - 34;
    for (let k = 0; k <= 34; k++) { r(c, x0 + k * 0.08, gy - k, 1, 1, IRON); r(c, x1 - k * 0.08, gy - k, 1, 1, IRON); }
    for (const k of [8, 16, 24]) { const a = x0 + k * 0.08, b = x1 - k * 0.08; for (let i = 0; i <= b - a; i++) { r(c, a + i, gy - k - q(i * 8 / (b - a)), 1, 1, STONE2); } }
    r(c, x0 - 2, top, 17, 1, IRON); r(c, x0 - 2, top - 4, 1, 4, IRON); r(c, x1 + 2, top - 4, 1, 4, IRON); r(c, x0 - 2, top - 4, 17, 1, STONE);
    r(c, x1, top - 7, 2, 3, CIN);                                            // термос на перилах
    const mx = x0 + 6; r(c, mx, top - 13, 1, 9, IRON);
    const a = t * 0.25; for (let i = 0; i < 3; i++) { const u = a + i * 2.094; r(c, mx + Math.cos(u) * 3, top - 13 + Math.sin(u) * 1, 2, 1, BO); }   // анемометр
    r(c, x0 + 1, gy - 22, 6, 7, BO); r(c, x0 + 1, gy - 20, 6, 1, AS); r(c, x0 + 1, gy - 18, 6, 1, AS); r(c, x0 + 3, gy - 19, 1, 1, CIN);   // лист: одна точка
  },
  folk_keykeeper(c, l, gy, t) {
    const x = l.x + 16;
    r(c, x - 1, gy - 22, 13, 22, '#8a6a4a'); r(c, x - 1, gy - 22, 13, 2, '#9a7a5a');
    r(c, x + 1, gy - 19, 9, 19, '#1d1610');
    r(c, x + 2, gy - 6, 6, 2, BO); r(c, x + 7, gy - 13, 2, 3, '#a86a4a'); r(c, x + 7, gy - 13, 1, 1, BO);   // подушка, кувшин запотел
    r(c, x + 10, gy - 19, 3, 19, WOOD); r(c, x + 11, gy - 10, 1, 1, IRON);    // створка отперта
    r(c, x + 3, gy - 24, 5, 2, BO); r(c, x + 5, gy - 24, 1, 2, NI);          // «6»
  },
  folk_kiln(c, l, gy, t) {
    const day = dayIndex(t);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const tx = l.x + 13 + i * 4 + (row & 1), ty = gy - 2 - row * 3;
      r(c, tx, ty, 3, 2, (i + row) & 1 ? CLAY : CLAY2);
      if (((i * 7 + row * 3 + day) % 9) === 0) r(c, tx + 1, ty, 1, 2, NI);   // треснула
    }
    if (R.kiln) r(c, l.x + 30, gy - 9, 3, 2, '#b07a58');                     // твоя — свежая, светлее
  },
  folk_nilometer(c, l, gy, t) {
    r(c, l.x + l.w - 7, gy - 3, 5, 3, BO); r(c, l.x + l.w - 6, gy - 4, 3, 2, '#1a1a14');   // ведомость и скарабей
  },
  folk_translator(c, l, gy, t) {
    const x = l.x + 12;
    r(c, x, gy - 9, 13, 2, WOOD); r(c, x + 1, gy - 7, 1, 7, WOOD2); r(c, x + 11, gy - 7, 1, 7, WOOD2);
    for (let i = 0; i < 3; i++) { r(c, x + 1 + i * 4, gy - 13 + (i & 1), 3, 4 - (i & 1), ['#5a3a2a', '#3a4a5a', '#6a5a3a'][i]); r(c, x + 2 + i * 4, gy - 15 + (i & 1), 1, 2, i === 1 ? CIN : BO); }   // книги в закладках
    for (let i = 0; i < 4; i++) r(c, l.x + l.w - 3, gy - 4 - i * 3, 3, 3, i & 1 ? '#4a3a2a' : '#3a2a1a');   // тома корешками внутрь
  },
  folk_embankment(c, l, gy, t) {
    r(c, l.x + 1, gy - 9, 6, 9, WOOD); r(c, l.x, gy - 10, 8, 1, '#7a6040'); r(c, l.x + 2, gy - 12, 2, 2, CIN);   // конторка, штамп
    for (const sx of [l.x + 19, l.x + 25]) { for (let k = 0; k < 5; k++) r(c, sx + k, gy - 2 - k, 1, 1, WOOD); r(c, sx + 1, gy - 3, 4, 1, '#3D4A3A'); }   // шезлонги
    for (let i = 0; i < 3; i++) { const b = Math.sin(t * 0.04 + i) > 0 ? 1 : 0; r(c, l.x + 31 + i * 2, gy - 6 + i * 2 - b, 2, 2, CIN); }   // бакены пунктиром
  },
  folk_garden(c, l, gy, t) {
    c.globalAlpha = 0.5; for (let k = 0; k < 4; k++) r(c, l.x, gy - 1 - k * 2, l.w, 1, AS); c.globalAlpha = 1;   // борозды гравия
  },
  folk_sweeper(c, l, gy, t) {
    for (let s = 0; s < 4; s++) { r(c, l.x + 14 + s * 3, gy - 3 - s * 3, l.w - 14 - s * 3, 3, s & 1 ? STONE : STONE2); r(c, l.x + 14 + s * 3, gy - 3 - s * 3, l.w - 14 - s * 3, 1, '#6e6e6c'); }
    r(c, l.x + 21, gy - 11, 3, 1, BO); r(c, l.x + 22, gy - 11, 1, 1, '#5a7a9a');   // блюдце с дождевой водой
  },
  folk_examiner(c, l, gy, t) {
    const x = l.x + 12;
    r(c, x, gy - 9, 16, 2, WOOD); r(c, x + 1, gy - 7, 1, 7, WOOD2); r(c, x + 14, gy - 7, 1, 7, WOOD2);
    r(c, x + 1, gy - 12, 5, 3, BO); r(c, x + 9, gy - 11, 5, 2, BO); r(c, x + 1, gy - 12, 5, 1, AS);   // «поступившие», «зачтено»
    r(c, x + 7, gy - 13, 1, 4, IRON); r(c, x + 6, gy - 15, 3, 2, isNight(t) ? SPARK : '#4a4030');      // лампа — единственный освещённый стол
  },
  folk_border(c, l, gy, t) {
    const hx = l.x + 11, mid = l.x + 20, lowered = isNight(t) || (isDusk(t) && ceremony(t) > 0.6);
    r(c, hx, gy - 14, 18, 14, '#6a5a4a'); r(c, hx - 2, gy - 17, 22, 3, WOOD2); r(c, hx + 7, gy - 9, 5, 9, '#1d1610');
    r(c, mid, gy - 14, 1, 15, BO); c.globalAlpha = 0.7; r(c, mid, gy + 1, 1, 3, BO); c.globalAlpha = 1;   // меловая черта: порог, комната, стол
    for (const [fx, col] of [[l.x + 2, CIN], [l.x + l.w - 3, '#2b3550']]) { r(c, fx, gy - 30, 1, 30, IRON); const fy = lowered ? gy - 6 : gy - 30; r(c, fx + 1, fy, 5, 3, col); }
    r(c, mid - 1, gy + 1, 3, 2, '#2a2620'); r(c, mid + 2, gy + 1, 1, 1, '#2a2620');   // чайник на черте
    if (isNight(t)) { r(c, mid - 4, gy + 2, 2, 1, BO); r(c, mid + 3, gy + 2, 2, 1, BO); }   // две чашки
  },
  folk_neon(c, l, gy, t) {
    const sx = l.x + 11, top = gy - 66, night = isNight(t) || isDusk(t), day = dayIndex(t);
    r(c, sx, top, 9, 62, '#1d1a1a'); r(c, sx, top, 9, 1, AS);
    for (let i = 0; i < 6; i++) {
      const on = ((i + day) & 1) === 0, y = top + 2 + i * 10;
      r(c, sx + 2, y, 5, 1, on && night ? '#ff6a5a' : '#3a2a2a'); r(c, sx + 2 + (i % 3), y + 1, 1, 6, on && night ? '#ff6a5a' : '#3a2a2a'); r(c, sx + 2, y + 4, 5, 1, on && night ? '#ff8a6a' : '#3a2a2a');
    }
    const fixY = top + 4 + (day % 6) * 10;                                  // люлька — у трубки, что чинят этой ночью
    r(c, l.x + 1, fixY + 8, 9, 2, IRON); r(c, l.x + 1, top - 4, 1, fixY + 12 - top, AS); r(c, l.x + 9, top - 4, 1, fixY + 12 - top, AS);
    r(c, l.x + 1, gy - 3, 3, 3, '#1a1414'); r(c, l.x + 1, gy - 4, 1, 1, '#1a1414'); r(c, l.x + 3, gy - 4, 1, 1, '#1a1414');   // кошка читает
  },
  folk_lostfound(c, l, gy, t) {
    r(c, l.x, gy - 22, l.w, 22, '#6a5a4a'); r(c, l.x - 1, gy - 24, l.w + 2, 2, WOOD2);
    r(c, l.x + 4, gy - 17, 12, 8, '#1d1610');
    for (let i = 0; i < 3; i++) r(c, l.x + 5 + i * 4, gy - 16, 2, 2, [CIN, BO, AS][i]);   // бирки на стеллаже в глубине
    const k = ((t + 900) % 1800) < 1500;                                    // ушёл вглубь сверять — и вернулся
    if (k) { r(c, l.x + 8, gy - 14, 5, 5, SKIN[1]); r(c, l.x + 8, gy - 15, 5, 1, AS); r(c, l.x + 7, gy - 10, 7, 1, '#474442'); }   // голова и плечи в окошке
    r(c, l.x + 3, gy - 9, 14, 1, WOOD);                                     // подоконник
  },
  folk_prompter(c, l, gy, t) {
    r(c, l.x, gy - 7, l.w, 7, '#2a2620'); for (let i = 0; i < l.w; i++) { const k = Math.abs(i - l.w / 2) / (l.w / 2); r(c, l.x + i, gy - 7 - q((1 - k * k) * 5), 1, q((1 - k * k) * 5), '#2a2620'); }
    c.globalAlpha = 0.6; r(c, l.x + 3, gy - 6, l.w - 6, 2, '#a88a5a'); c.globalAlpha = 1;   // свечение
    r(c, l.x + 5, gy - 5, 4, 2, '#3a3328');                                  // макушка
    const k = Math.sin(t * 0.06) > 0 ? 1 : 0; r(c, l.x + 10 + k, gy - 4, 2, 2, BO); r(c, l.x + 9 + k, gy - 3, 1, 1, SKIN[0]);   // рука с тетрадью
  },
  folk_beacon(c, l, gy, t) {
    const x = l.x + 6, top = gy - 66;
    for (let y = top; y < gy; y++) { const w = 10 + q((y - top) / 66 * 2); r(c, x + 5 - (w >> 1), y, w, 1, ((y >> 2) & 1) ? '#7a3a2a' : '#6a3222'); }
    r(c, x - 3, top - 2, 16, 2, WOOD2); r(c, x - 3, top - 6, 1, 4, WOOD2); r(c, x + 12, top - 6, 1, 4, WOOD2); r(c, x - 3, top - 6, 16, 1, WOOD);
    r(c, x + 2, top - 12, 6, 6, '#2a2620'); r(c, x + 3, top - 11, 4, 4, isNight(t) ? '#e8d8a8' : '#5a5a50'); r(c, x + 2, top - 13, 6, 1, IRON);   // прожектор — внутрь мира
  },
};

// ── жители: где, как одеты, что делают ──
const D = { dir: 1 };
export const RESIDENT_PROPS = PROPS;   // вещь жителя без фигуры — для пробы в объёме (proto3d): там фигура встаёт формой
export const RESIDENTS = [
  { id: 'folk_lamplighter', w: 34, h: 46, at: { ring: 6, side: 'west', near: /газов|ящик в газовом|пансион|касса/i },
    fig: (l, t) => R.lamp ? { x: l.x + 22, gy: 0, o: { coat: '#2b3550', coat2: '#1d2438', head: 'kerchief', headC: '#5a4a3a', len: 'long', act: 'idle', dir: -1, belt: '#3a2818' } }
      : { x: l.x + 15, gy: -10, o: { coat: '#2b3550', coat2: '#1d2438', head: 'kerchief', headC: '#5a4a3a', len: 'long', tool: 'cloth', act: 'wipe', dir: -1, belt: '#3a2818' } },
    light: { dx: 6, dy: 4, r: 72, color: [255, 190, 110], flicker: 0.08, when: () => R.lamp } },
  { id: 'folk_ferryman', w: 44, h: 32, at: { river: 9 }, overTrail: true,
    fig: l => ({ x: l.x + 28, gy: -6, o: { coat: '#4a3a2a', coat2: '#2a2018', head: 'hat', headC: '#2a2620', len: 'short', tool: 'pole', act: 'pole', dir: -1 } }) },
  { id: 'folk_lineman', w: 26, h: 30, at: { rail: true }, overTrail: true,
    fig: l => ({ x: l.x + 13, gy: -3, o: { coat: '#2a2a2a', coat2: '#1a1a1a', head: 'cap', headC: '#1a1a1a', len: 'short', tool: 'hammer', act: 'tap', dir: 1, ph: 3 } }),
    light: { dx: 3, dy: 22, r: 40, color: [255, 180, 90], flicker: 0.12, when: () => R.night } },
  { id: 'folk_postwoman', w: 18, h: 28, at: { trail: 'south', ring: 2 },
    fig: l => ({ x: l.x + 9, gy: 0, o: { coat: '#2b3550', coat2: '#1d2438', head: 'cap', headC: '#1d2438', len: 'short', tool: 'book', act: 'idle', dir: 1, belt: '#5a4632', ph: 5 } }),
    over: (c, l, gy) => { r(c, l.x + 3, gy - 13, 4, 5, '#5a4632'); r(c, l.x + 4, gy - 13, 2, 1, BO); } },
  { id: 'folk_weather', w: 32, h: 52, at: { ring: 7, side: 'plain', near: /котлован|столб|убежищ|построени/i },
    fig: l => ({ x: l.x + 6, gy: 0, o: { coat: '#5e5e5d', coat2: '#3a3a38', head: 'bun', hair: '#3a2a1a', len: 'long', tool: 'board', act: 'write', dir: 1, ph: 2 } }) },
  { id: 'folk_keykeeper', w: 30, h: 34, at: { ring: 4, side: 'south', near: /кофейн|мечеть|указ/i },
    fig: l => ({ x: l.x + 8, gy: 0, o: { coat: '#6a3a2a', coat2: '#4a2418', head: 'kerchief', headC: '#9a7a4a', len: 'long', tool: 'keys', act: 'idle', dir: 1, ph: 4 } }) },
  { id: 'folk_kiln', w: 36, h: 28, at: { ring: 1, side: 'south', near: /стол мер|аташкад|обменн|храм/i },
    fig: l => ({ x: l.x + 7, gy: 0, o: { coat: '#7a5a3a', coat2: '#5a4028', head: 'kerchief', headC: '#d0b890', len: 'short', apronC: '#b09a70', tool: 'paddle', act: 'flip', dir: 1, skin: SKIN[2] } }) },
  { id: 'folk_nilometer', w: 18, h: 28, at: { anchor: 'nilometer' },
    fig: l => ({ x: l.x + 6, gy: 0, o: { coat: '#c8b89a', coat2: '#9a8a6a', head: 'kerchief', headC: '#e0d4b8', len: 'long', tool: 'book', act: 'idle', dir: 1, skin: SKIN[2], ph: 6 } }) },
  { id: 'folk_translator', w: 30, h: 28, at: { ring: 3, side: 'south', near: /дом бумаги/i },
    fig: l => ({ x: l.x + 7, gy: 0, o: { coat: '#3a4a5a', coat2: '#2a3444', head: 'kerchief', headC: '#e8dcc8', len: 'long', tool: 'book', act: 'write', dir: 1, skin: SKIN[2], ph: 1 } }) },
  { id: 'folk_embankment', w: 38, h: 28, at: { ring: 9, side: 'south', near: /промерн|стеклянным дном|смотров/i },
    fig: l => ({ x: l.x + 12, gy: 0, o: { coat: '#3D4A3A', coat2: '#2a3428', head: 'hat', headC: '#3a3328', len: 'long', tool: 'stamp', act: 'idle', dir: 1, ph: 7 } }) },
  { id: 'folk_garden', w: 26, h: 28, at: { ring: 3, side: 'east', near: /сад камней/i },
    fig: (l, t) => ({ x: l.x + 13 + q(Math.sin(t * 0.004) * 6), gy: 0, o: { coat: '#5a5a50', coat2: '#3a3a34', head: 'bun', hair: '#1a1a1a', len: 'long', tool: 'rake', act: 'rake', dir: Math.cos(t * 0.004) > 0 ? -1 : 1, belt: NI, ph: 2 } }) },
  { id: 'folk_sweeper', w: 30, h: 32, at: { ring: 4, side: 'east', near: /хижин|застав/i },
    fig: l => ({ x: l.x + 8, gy: 0, o: { coat: '#9a6a2a', coat2: '#7a4a18', head: 'shaven', len: 'long', tool: 'broom', act: 'sweep', dir: 1, skin: SKIN[1], ph: 5 } }) },
  { id: 'folk_examiner', w: 30, h: 28, at: { ring: 5, side: 'east', near: /экзамен/i },
    fig: l => ({ x: l.x + 7, gy: 0, o: { coat: '#2a2a2a', coat2: '#1a1a1a', head: 'hat', headC: '#141414', len: 'long', tool: 'leaf', act: 'leaf', dir: 1, skin: SKIN[1], ph: 3 } }),
    light: { dx: 19, dy: 14, r: 38, color: [255, 200, 120], flicker: 0.05, when: () => R.night } },
  { id: 'folk_border', w: 42, h: 40, at: { ring: 7, side: 'east', near: /глух|узкая дверь|каморк|мост/i },
    fig: (l, t) => {
      const k = ceremony(t), cer = isDusk(t) && k > 0 && k < 0.6;
      const off = cer ? q(Math.sin(k * Math.PI * 6) * 9) : -6;
      return { x: l.x + 21 + off, gy: 2, o: { coat: '#4a5a3a', coat2: '#34402a', head: 'peaked', headC: '#3a4a2a', len: 'short', act: cer ? (Math.sin(k * Math.PI * 12) > 0.7 ? 'salute' : 'march') : 'idle', dir: cer && Math.cos(k * Math.PI * 6) < 0 ? -1 : 1, ph: 8 } };
    } },
  { id: 'folk_neon', w: 22, h: 74, at: { ring: 8, side: 'east', near: /соты|капсульн|прачечн/i },
    fig: (l, t) => { const fixY = (l.y + l.h - 66) + 4 + (dayIndex(t) % 6) * 10; return { x: l.x + 5, gy: fixY + 8 - (l.y + l.h), o: { coat: '#3a4a5a', coat2: '#2a3444', head: 'helmet', headC: '#c8a040', len: 'short', act: 'grease', tool: 'oilcan', dir: 1, ph: 4 } }; },
    light: { dx: 15, dy: 20, r: 54, color: [255, 110, 100], flicker: 0.1, when: () => R.night } },
  // правее доски объявлений и очереди канцелярии (её рисунок шире её места: sprites/locations/canon.js officeBody):
  // флигель их не закрывает — на доске висят акты (world/noonAct.js)
  { id: 'folk_lostfound', w: 20, h: 26, at: { anchor: 'office', dir: 1, gap: 24 } },
  { id: 'folk_prompter', w: 16, h: 14, at: { anchor: 'theater' } },
  { id: 'folk_beacon', w: 24, h: 86, at: { anchor: 'ruins', dir: -1, gap: 36 },   // каланча у пожарища (п)
    fig: l => ({ x: l.x + 14, gy: -68, o: { coat: '#2a2a2a', coat2: '#1a1a1a', head: 'cap', headC: '#1a1a1a', len: 'short', tool: 'oilcan', act: 'grease', dir: -1, ph: 6 } }),
    light: { dx: 11, dy: 8, r: 64, color: [232, 216, 168], flicker: 0.04, when: () => R.night } },
];
// пограничник: где в сумерках церемония (0…1 от начала сумерек; после 0,6 — флаги спущены)
// сумерки — от 0,42 до 0,55 суток (world/sky.js); церемония — первые 0,6 сумерек
function ceremony(t) {
  const p = phaseAt(t);
  return p < 0.42 ? 0 : p >= 0.55 ? 1 : (p - 0.42) / 0.13;
}

// ── расстановка ──
function cellLocs(locations, ring, side) {
  return locations.filter(l => (l.archDraw && l.archRing === ring && l.archSide === side) || (l.streetForm && l.streetSeg === ring && (l.streetSide || 'south') === side));
}
const footOf = l => (l.archDraw ? { x: l.archX, y: l.archGy, hw: l.w / 2 } : { x: l.x + l.w / 2, y: l.y + l.h, hw: l.w / 2 });
function around(foot, w, h, locations, ok) {
  for (const gap of [10, 22, 36, 54, 76]) for (const dir of [1, -1]) for (const dy of [0, 12, -12, 24]) {
    const cx = foot.x + dir * (foot.hw + gap + w / 2);
    const box = { x: q(cx - w / 2), y: q(foot.y + dy - h), w, h };
    if (free(box, locations) && (!ok || ok(box))) return box;
  }
  return null;
}
const ringOk = n => b => ringAt(b.x + b.w / 2, b.y + b.h) === n;
function place(S, locations) {
  const A = S.at, w = S.w, h = S.h;
  if (A.anchor) {
    const a = locations.find(l => l.id === A.anchor);
    if (!a) return null;
    if (A.gap) {                                                             // место выбрано: в стороне от троп и русла городка
      const cx = a.x + a.w / 2 + A.dir * (a.w / 2 + A.gap + w / 2), box = { x: q(cx - w / 2), y: q(a.y + a.h - h), w, h };
      if (free(box, locations)) return box;
    }
    return around({ x: a.x + a.w / 2, y: a.y + a.h, hw: a.w / 2 }, w, h, locations);
  }
  if (A.river) {                                                             // сухое русло: середина витка кольца
    const P = idealRiver().filter(p => ringAt(p.x, p.y) === A.river);
    for (let k = 0; k < P.length; k += 7) {
      const p = P[(P.length >> 1) + (k % 2 ? 1 : -1) * (k >> 1)];
      if (!p) continue;
      const box = { x: q(p.x - w / 2), y: q(p.y - h + 4), w, h };
      if (free(box, locations)) return box;
    }
    return null;
  }
  if (A.rail) {                                                              // кольцевая железная дорога пара — на равнине
    const arc = idealArcs().find(a => a.id === 'rail');
    if (!arc) return null;
    const P = arc.pts;
    for (let k = 0; k < P.length; k++) {
      const p = P[(P.length >> 1) + (k % 2 ? 1 : -1) * (k >> 1)];
      if (!p) continue;
      const box = { x: q(p.x - w / 2), y: q(p.y - h + 3), w, h };
      if (free(box, locations)) return box;
    }
    return null;
  }
  if (A.trail) {                                                             // у дороги стороны, в середине кольца
    for (let d = 200; d < rk(3000); d += 20) {
      const p = trailPoint(A.trail, d);
      if (ringAt(p.x, p.y) !== A.ring) continue;
      const b = around({ x: p.x, y: p.y, hw: 8 }, w, h, locations, ringOk(A.ring));
      if (b) return b;
    }
    return null;
  }
  const cell = cellLocs(locations, A.ring, A.side);
  const cands = [...cell.filter(l => A.near && A.near.test(l.name || '')), ...cell.filter(l => !(A.near && A.near.test(l.name || '')))];
  for (const b of cands) { const box = around(footOf(b), w, h, locations, ringOk(A.ring)); if (box) return box; }
  return null;
}

function drawResident(S) {
  return (c, l, t) => {
    const gy = l.y + l.h;
    PROPS[S.id](c, l, gy, t);
    if (S.over) S.over(c, l, gy, t);
    if (S.fig) { const F = S.fig(l, t); drawFolkFigure(c, F.x, gy + F.gy, F.o, t); }
  };
}

export function buildResidents(locations) {
  const out = [];
  for (const S of RESIDENTS) {
    const T = TX[S.id], box = place(S, locations);
    if (!T || !box) continue;
    const l = { id: S.id, name: T.name, zone: 'street', npc: S.id, ...box, drawSelf: drawResident(S) };
    if (S.overTrail) l.overTrail = true;
    if (S.light) l.light = S.light;
    l.talkLines = typeof T.talk === 'function' ? T.talk(cubits(nileLevel())) : T.talk;
    l.talkName = T.name;
    if (S.id === 'folk_nilometer') Object.defineProperty(l, 'talkLines', { get: () => T.talk(cubits(nileLevel())), set() {}, enumerable: true, configurable: true });
    if (T.silent) l.talkLinesSecond = T.silent;                              // маячник: сказал однажды — дальше молчит
    Object.defineProperty(l, 'look', { get: () => lookOf(S.id), set() {}, enumerable: true, configurable: true });
    if (T.use) { l.useAction = S.id; l.useLabel = T.use.label; useTexts[S.id] = useOf(S.id); }
    out.push(l); locations.push(l);
  }
  return out;
}

// ── осмотр и действия по состоянию ──
function lookOf(id) {
  const T = TX[id];
  if (id === 'folk_lamplighter' && R.lamp) return T.lookLit;
  if (id === 'folk_garden' && R.garden) return T.lookSeen;
  if (id === 'folk_border' && R.dusk) return T.lookEvening;
  return T.look;
}
let nowT = 0;                                                                // шаг мира для действий (stepResidents)
function useOf(id) {
  const U = TX[id].use;
  const title = U.title;
  switch (id) {
    case 'folk_lamplighter': return { title, get text() { if (R.lamp) return U.again; R.lamp = true; return U.text; } };
    case 'folk_kiln': return { title, get text() {
      const day = dayIndex(nowT);
      if (!R.kiln) { R.kiln = { day }; return U.dictate; }
      if (day > R.kiln.day) { R.kiln = null; R.kilnDone++; return U.cracked; }
      return U.wait;
    } };
    case 'folk_examiner': return { title, get text() {
      if (!R.exam) { R.exam = { sat: 0, done: false }; return U.ticket; }
      if (R.exam.done || R.exam.sat >= EXAM_SIT) { R.exam.done = true; return U.stamp; }
      return U.early;
    } };
    case 'folk_border': return { title, get text() { if (!isNight(nowT)) return U.day; return U.cup(R.leftOfLine ? 'левую' : 'правую'); } };
    case 'folk_prompter': return { title, get text() {
      const ids = getCollectedIds();
      if (!ids.length) return U.none;
      const s = firstSentence(loreTextOf(ids[R.prompt++ % ids.length]) || '');
      return s ? U.give(s) : U.none;
    } };
    case 'folk_weather': return { title, text: `${U.text} «ветер — есть. направление — уточняется».` };
    default: return { title, text: U.text };
  }
}
function firstSentence(s) {
  const t = String(s).replace(/[«»]/g, '').replace(/\s+/g, ' ').trim();
  const m = /^(.+?[.!?…])(\s|$)/.exec(t);
  return (m ? m[1] : t).slice(0, 140);
}
// нилометр: минута на юге — локоть; с первого шага — один
export const nileLevel = () => Math.min(12, 1 + Math.floor(R.south / 3600));

// игра в объёме ведёт свои сутки: шаг мира для дел жителей ставит она (proto3d/main.js), stepResidents там не идёт
export function residentsNow(t) { nowT = t; R.night = isNight(t); R.dusk = isDusk(t); }

// ── шаг мира ──
export const EXAM_SIT = 60 * 15, GARDEN_SEE = 60 * 20, CENSUS_STILL = 60 * 4;
const CEN_IN = 40, CEN_STAY = 300, CEN_OUT = 60;
let byId = null;
export function stepResidents(player, t, locations, quiet = false) {
  nowT = t; R.night = isNight(t); R.dusk = isDusk(t);
  if (!byId) { byId = {}; for (const l of locations) if (l.id && l.id.startsWith('folk_')) byId[l.id] = l; }
  const fx = player.x + 6, fy = player.y + 23, ring = ringAt(fx, fy), still = !player.moving;
  const ev = [];
  if (ring >= 1 && ring <= RINGS && sideAt(fx, fy) === 'south') R.south++;
  const near = (id, rad) => { const l = byId[id]; return l && Math.hypot(fx - (l.x + l.w / 2), (fy - (l.y + l.h)) * 1.4) < rad; };
  // сад: досмотреть разглаживание, не отходя и не двигаясь
  if (!R.garden) {
    if (still && near('folk_garden', 80)) { if (++R.gardenT >= GARDEN_SEE) { R.garden = true; ev.push({ say: TX.folk_garden.seen }); } }
    else R.gardenT = 0;
  }
  // келья: просидел над листом
  if (R.exam && !R.exam.done && still && near('folk_examiner', 70)) R.exam.sat++;
  // граница: с какой стороны черты стоишь
  const bl = byId.folk_border; if (bl) R.leftOfLine = fx < bl.x + 20;
  // обходчик: стук — звон; через паузу возвращается тише, с другой стороны
  const ln = byId.folk_lineman;
  if (ln && near('folk_lineman', 220) && ((t + 3 * 97) % 150) === 146) { ev.push({ tone: [1568, 0.5, 0.03] }); R.echo.push(t + 100); }
  if (R.echo.length && R.echo[0] <= t) { R.echo.shift(); ev.push({ tone: [1480, 0.9, 0.012] }); }
  // переписчик: раз на кольцо — постоял, и за спиной стук карандаша
  const C = R.cur;
  if (C) {
    C.t++;
    if (C.t === CEN_IN + 120 && C.line) ev.push({ say: C.line });
    if (C.t > CEN_IN + CEN_STAY + CEN_OUT) R.cur = null;
  } else if (!quiet && ring >= 1 && ring <= RINGS && !R.census.has(ring)) {
    R.stillT = still ? (R.stillT || 0) + 1 : 0;
    if (R.stillT >= CENSUS_STILL) {
      const first = R.census.size === 0;
      R.census.add(ring); R.stillT = 0;
      const pl = placeStamp({ x: fx, y: fy, w: 0, h: 0 });
      const place = pl.charAt(0).toUpperCase() + pl.slice(1);
      // за спиной: идёт лицом к нам — сзади выше; спиной — ниже
      R.cur = { t: 0, x: player.x + 6 - 14, y: player.y + 23 + (player.face === 'N' ? 10 : -10), line: first ? CENSUS.first : CENSUS.again(place) };
      ev.push({ say: CENSUS.knock });
    }
  }
  return ev;
}
// переписчик в кадре: где и насколько виден
export function censusAt() {
  const C = R.cur;
  if (!C) return null;
  const a = C.t < CEN_IN ? C.t / CEN_IN : C.t > CEN_IN + CEN_STAY ? 1 - (C.t - CEN_IN - CEN_STAY) / CEN_OUT : 1;
  return { x: q(C.x), gy: q(C.y), a: Math.max(0, Math.min(1, a)) };
}
export function drawCensus(c, t) {
  const p = censusAt();
  if (!p) return;
  c.globalAlpha = p.a;
  drawFolkFigure(c, p.x, p.gy, { coat: '#474442', coat2: '#33302e', head: 'cap', headC: '#2a2620', len: 'short', tool: 'board', act: 'write', dir: 1, belt: '#3a2818' }, t);
  c.globalAlpha = 1;
}

export const saveResidents = () => ({ lamp: R.lamp, census: [...R.census], south: R.south, kiln: R.kiln, kilnDone: R.kilnDone, garden: R.garden, exam: R.exam, prompt: R.prompt });
export function loadResidents(d) {
  if (!d) return;
  R.lamp = !!d.lamp; R.census = new Set((d.census || []).filter(n => n >= 1 && n <= RINGS));
  R.south = Number.isFinite(d.south) ? d.south : 0; R.kiln = d.kiln && Number.isFinite(d.kiln.day) ? { day: d.kiln.day } : null;
  R.kilnDone = d.kilnDone | 0; R.garden = !!d.garden; R.exam = d.exam ? { sat: d.exam.sat | 0, done: !!d.exam.done } : null; R.prompt = d.prompt | 0;
  R.cur = null; R.echo = [];
}
export function _resetResidents() { R.lamp = false; R.census = new Set(); R.south = 0; R.kiln = null; R.kilnDone = 0; R.garden = false; R.gardenT = 0; R.exam = null; R.prompt = 0; R.cur = null; R.echo = []; R.stillT = 0; byId = null; }
