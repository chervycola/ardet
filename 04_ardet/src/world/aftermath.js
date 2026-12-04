// ═══════════════════════════════════════
// ЧТО ОСТАЛОСЬ ПОСЛЕ ЧЕТЫРЁХ — раскладка (слова автора 4.12; замысел и слова — content/aftermath.js,
// рисунок — sprites/aftermath.js).
// Линия голода — дорогой равнины: борода из несжатых колосьев, плита с ценами, десятый сноп, голодный
// камень, грядка по наставлению, исправленное слово, колосья при деле, сетка на гвозде, контейнер под замком.
// Линия смерти — северной дорогой: камень в семь букв, надгробие в два яруса, гробница в поле, вывеска
// страхования, колокольчик над могилой, плита без имени, золочёная пластинка, будка с телефоном; в первом
// кольце у дороги уже стоит каменная ладья (постройка). Посылка ушла с севера на восток девятого кольца:
// нить «у возбудителя есть автор» теперь вся на восточной дороге.
// Линия войны — южной дорогой, тем же порядком: трофей, пуля для пращи, доска перемирия, статья о забвении,
// ящик военной игры, ядра у дороги (и на самой дороге — отдельной вещью в земле), надпись на стене, знак
// убежища. В девятом кольце вещь эпохи уже стояла: блокпост на пустой дороге (улица, content/ulitsa_db.js) —
// слой на него только ссылается. Дискета ушла с юга на восток восьмого кольца: южная дорога — войне.
// Линия болезни идёт одной дорогой — западной, от городка к огню: в середине каждого кольца, у самой
// дороги, стоит ответ эпохи. Идущий наружу читает их по порядку: задобрить, заговорить, отмолить,
// сосчитать, рассчитать, (починить — колонка без рычага во дворе башни, тоже запад), учесть, показать,
// пролистать. Одна вещь на кольцо; вся цепочка в один кадр не попадает никогда — между соседними
// больше двух экранов. Нить «у возбудителя есть автор» — в стороне от дороги болезни: дискета на востоке
// восьмого кольца, посылка на востоке девятого.
// Говорящие вещи — места с осмотром (zone 'street'), без действия и разговора. Молчащие (content: mute) —
// вещи поля, как находки: ни осмотра, ни имени в описи; в кадр их ставит render/aftermathProps.js.
// И те и другие стоят до прокладки дорог: дорога обходит их (main.js buildArteries — места и aftermathRects),
// пашня, деревья и ткань поля на них не ложатся.
// ═══════════════════════════════════════
import { AFTERMATH, AFTERMATH_LOOKS, AFTERMATH_USE, PHONE, KNOCK, DICE, diceText, AGE, LOCK } from '../content/aftermath.js';
import { useTexts } from './useActions.js';
import { AFTER, queueRing } from '../sprites/aftermath.js';
import { free } from './recount.js';
import { ringAt, trailPoint, rk, warpedDist } from './disc.js';
import { sideAt } from './relief.js';

// где стоит: дорога стороны, кольцо и доля пути через кольцо (0 — у внутренней кромки, по умолчанию — середина).
// Последние кольца узки: вещи седьмого — девятого разведены по своим кольцам, иначе в широком окне соседние сошлись бы в кадре
export const AT = {
  am_votive: ['west', 1], am_abra: ['west', 2], am_squint: ['west', 3], am_door: ['west', 4], am_list: ['west', 5],
  am_dish: ['west', 7, 0.25], am_quilt: ['west', 8, 0.3], am_board: ['west', 9, 0.8],
  am_floppy: ['east', 8], am_parcel: ['east', 9, 0.8],
  am_trophy: ['south', 1], am_sling: ['south', 2], am_truce: ['south', 3], am_oblivion: ['south', 4], am_wargame: ['south', 5, 0.38],
  am_balls: ['south', 6], am_stencil: ['south', 7, 0.35], am_shelter: ['south', 8],
  am_epitaph: ['north', 2], am_transi: ['north', 3], am_arcadia: ['north', 4], am_policy: ['north', 5], am_bell: ['north', 6],
  am_unknown: ['north', 7, 0.52], am_record: ['north', 8], am_phone: ['north', 9, 0.6],
  am_beard: ['plain', 1], am_prices: ['plain', 2], am_tithe: ['plain', 3], am_hunger: ['plain', 4], am_potato: ['plain', 5],
  am_word: ['plain', 6], am_ears: ['plain', 7, 0.35], am_net: ['plain', 8], am_bin: ['plain', 9, 0.6],
};
export const ROAD_OF = { 'болезнь': 'west', 'война': 'south', 'смерть': 'north', 'голод': 'plain' };   // какой дорогой идёт линия явления

// место у дороги стороны в середине кольца: от середины — в обе стороны по дороге, пока не найдётся свободное;
// у обочины (в десяти точках), по ту или другую руку
function beside(side, ring, w, h, locations, frac = 0.5) {
  const ds = [];
  for (let d = 100; d < rk(3400); d += 20) { const p = trailPoint(side, d); if (ringAt(p.x, p.y) === ring) ds.push(d); }
  if (!ds.length) return null;
  const mid = ds[Math.min(ds.length - 1, Math.floor(ds.length * frac))];
  ds.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
  const across = side === 'west' || side === 'east';       // дорога идёт по x — вещь встаёт выше или ниже неё
  for (const d of ds) {
    const p = trailPoint(side, d);
    for (const gap of [12, 22, 34]) for (const dir of [-1, 1]) {
      const cx = across ? p.x : p.x + dir * (gap + w / 2), gy = across ? (dir < 0 ? p.y - gap : p.y + gap + h) : p.y + 6;
      const box = { x: Math.round(cx - w / 2), y: Math.round(gy - h), w, h };
      if (ringAt(box.x + w / 2, box.y + h) !== ring) continue;
      if (free(box, locations)) return { ...box, road: { x: Math.round(p.x), y: Math.round(p.y) } };
    }
  }
  return null;
}

// рисунок места: вещь в земле, если её дали (render/aftermathProps.js через setAftermathDraw), иначе — как нарисована
let drawHook = null;
export function setAftermathDraw(fn) { drawHook = fn; }
function drawOf(id) {
  const K = AFTER[id];
  return (c, l) => {
    if (drawHook && drawHook(c, l.id)) return;
    const x = l.x + l.w / 2, gy = l.y + l.h;
    if (id === 'am_board') for (const dy of [5, 12, 19]) queueRing(c, x, gy + dy);   // круги на земле — перед табло, к окошку
    K.draw(c, x, gy);
  };
}

// Дорога равнины ложится под углом, где свободнее (world/arteries.js plainAngle): до прокладки её линии нет.
// Вещи таких дорог встают у обочины уже проложенной дороги — buildAftermathLate, сразу за артериями.
export const LATE = new Set(['plain']);
// место у проложенной дороги: pts — её точки от городка; onRoad(x, y, запас) — занято ли артерией; busy — дворы и утварь
function alongRoad(pts, ring, w, h, locations, frac, onRoad, busy) {
  const idx = [];
  for (let i = 0; i < pts.length; i++) if (ringAt(pts[i].x, pts[i].y) === ring) idx.push(i);
  if (!idx.length) return null;
  const mid = idx[Math.min(idx.length - 1, Math.floor(idx.length * frac))];
  idx.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
  const clear = box => {
    if (!free(box, locations)) return false;
    for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5], [0.5, 1]]) if (onRoad(box.x + box.w * fx, box.y + box.h * fy, 4)) return false;
    return !busy.some(r => box.x < r.x1 + 3 && box.x + box.w > r.x0 - 3 && box.y < r.y1 + 3 && box.y + box.h > r.y0 - 3);
  };
  for (let n = 0; n < idx.length; n += 3) {                  // точки дороги — через шесть: шаг в три точки
    const i = idx[n], p = pts[i], a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    for (const gap of [14, 22, 32]) for (const dir of [-1, 1]) {
      const r = gap + Math.max(w, h) / 2, cx = p.x + nx * r * dir, cy = p.y + ny * r * dir;
      const box = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
      if (ringAt(box.x + w / 2, box.y + h) !== ring) continue;
      if (clear(box)) return { ...box, road: { x: Math.round(p.x), y: Math.round(p.y) } };
    }
  }
  return null;
}

export const aftermath = [];        // говорящие: места с осмотром
export const aftermathProps = [];   // молчащие: вещи поля { id, x — середина, gy, w, h, ring, side, d, seed }
export const aftermathAll = [];     // все по порядку раскладки: { id, x, gy, w, h, ring, side, d, seed, mute, road — точка дороги рядом }
// рамки молчащих вещей — в обход для дорог, запрет для пашни, деревьев и ткани поля
export const aftermathRects = () => aftermathProps.map(p => ({ x0: p.x - p.w / 2 - 3, y0: p.gy - p.h - 3, x1: p.x + p.w / 2 + 3, y1: p.gy + 4 }));
export function buildAftermath(locations) {
  aftermath.length = 0; aftermathProps.length = 0; aftermathAll.length = 0;
  const taken = [];                                        // молчащие — не места: их рамки помним сами
  let k = 0;
  for (const [id, [side, ring, frac]] of Object.entries(AT)) {
    const K = AFTER[id], T = AFTERMATH[id];
    k++;
    if (!K || !T || LATE.has(side)) continue;                // дорога равнины ещё не проложена — её вещи встанут позже
    const found = beside(side, ring, K.w, K.h, [...locations, ...taken], frac);
    if (!found) continue;
    const box = { x: found.x, y: found.y, w: found.w, h: found.h };
    const road = found.road;
    const x = box.x + box.w / 2, gy = box.y + box.h;
    const it = { id, x, gy, w: K.w, h: K.h, ring: ringAt(x, gy), side: sideAt(x, gy), d: warpedDist(x, gy), seed: k * 97 + 5, mute: !!T.mute, road };
    aftermathAll.push(it);
    if (T.mute) { aftermathProps.push(it); taken.push(box); continue; }
    // осмотр — сразу при месте, как у вещей улицы; правка в редакторе приходит через общий словарь (attachContent)
    const l = { id, name: T.name, zone: 'street', ...box, look: AFTERMATH_LOOKS[id], drawSelf: drawOf(id), aftermath: T.of };
    const U = AFTERMATH_USE[id];
    if (U) { l.useAction = U.action; l.useLabel = U.label; }       // у вещи есть своё дело (наполнение)
    aftermath.push(l); locations.push(l);
  }
  return aftermath;
}
// ── наполнение ──
// будка с телефоном помнит сказанное в трубку: три последние строки. Слова лежат в сохранении странника и никуда
// не уходят. Возвращает их будка шёпотом (world/whisper.js), двумя путями:
//   — вернувшемуся: сказал, ушёл дальше AWAY, вернулся и встал у будки — строка сказанного, раз на приход
//     (шёпот по случаю: phoneReturn → sayAt → phoneAnswered); сперва сказанное последним, потом прежнее;
//   — по общему расписанию шёпотов (раз в несколько минут): тот же круг, и в нём своя строка будки (phoneWhisper).
// без строки ответа (читающий без глаз, проверки): трубку снимают молча
useTexts.phone_say = { get title() { return PHONE.title; }, get text() { return PHONE.silent; } };
// заколоченная дверь: стук — простое дело с одним ответом
useTexts.door_knock = { get title() { return KNOCK.title; }, get text() { return KNOCK.text; } };
// ящик военной игры: бросок — число выпадает настоящее (main.js); без случая (проверки) — единица
useTexts.dice_roll = { get title() { return DICE.title; }, get text() { return diceText(1); } };
// вывеска страхования: возраст называют в строке ответа (main.js); без неё — таблица висит, как висела
useTexts.age_ask = { get title() { return AGE.title; }, get text() { return AGE.silent; } };
// контейнер под замком: рывок — простое дело с одним ответом
useTexts.bin_lock = { get title() { return LOCK.title; }, get text() { return LOCK.text; } };
const SAID_MAX = 3, SAY_LEN = 60, AWAY = 260, NEARBY = 70;
let said = [], turn = 0, gone = false;
export function sayToPhone(text) {
  const s = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SAY_LEN).trim();
  if (!s) return false;
  said.push(s); if (said.length > SAID_MAX) said.shift();
  turn = 0; gone = false;                                     // только что сказанное будка вернёт первым — когда вернёшься
  return true;
}
// строка круга шёпотом: без заглавных и без знака в конце
function lineOf(k) {
  const s = (said[said.length - 1 - k] || '').toLowerCase().replace(/^[.…\s]+|[.…!?\s]+$/g, '');
  return s ? `...${s}...` : null;
}
// что шепчет будка по расписанию; null — свою строку
export function phoneWhisper() {
  if (!said.length) return null;
  const k = turn++ % (said.length + 1);
  return k === said.length ? null : lineOf(k);
}
// вернулся ли сказавший: что шепнуть и где, или null. still — странник стоит
export function phoneReturn(player, still) {
  const b = said.length ? aftermath.find(l => l.id === 'am_phone') : null;
  if (!b || !player) return null;
  const d = Math.hypot(player.x + 6 - (b.x + b.w / 2), player.y + 23 - (b.y + b.h));
  if (d > AWAY) { gone = true; return null; }
  if (!gone || !still || d > NEARBY) return null;
  if (turn % (said.length + 1) === said.length) turn++;      // своя строка будки — по расписанию, здесь её очередь пропускается
  const text = lineOf(turn % (said.length + 1));
  return text ? { text, x: b.x + b.w / 2, y: b.y - 10 } : null;
}
export function phoneAnswered() { turn++; gone = false; }      // шёпот начат: этот приход отвечен
export const savePhone = () => said.slice();
export function loadPhone(d) {
  said = Array.isArray(d) ? d.filter(x => typeof x === 'string' && x.trim()).map(x => x.slice(0, SAY_LEN)).slice(-SAID_MAX) : [];
  turn = 0; gone = said.length > 0;                           // вернулся в игру — вернулся
}
export const _resetPhone = () => { said = []; turn = 0; gone = false; };
// молчащие вещи — не места, но постоять у них можно: рамки для внимания (world/attention.js) — вещь узнаёт вернувшегося
export const aftermathAttend = () => aftermathProps.map(p => ({ id: p.id, x: p.x - p.w / 2, y: p.gy - p.h, w: p.w, h: p.h }));

// где не пашут: места вещей, вставших после прокладки дорог (сетка артерий о них не знает — пашня легла бы поверх)
export const aftermathKeep = () => aftermathAll.filter(a => LATE.has(AT[a.id][0]))
  .map(a => ({ x0: a.x - a.w / 2 - 10, y0: a.gy - a.h - 10, x1: a.x + a.w / 2 + 10, y1: a.gy + 10 }));
// вещи дорог, проложенных под своим углом: зовётся сразу за buildArteries (main.js)
export function buildAftermathLate(locations, pts, onRoad = () => false, busy = []) {
  const ids = Object.keys(AT), taken = aftermathProps.map(p => ({ x: p.x - p.w / 2, y: p.gy - p.h, w: p.w, h: p.h }));
  for (const [id, [side, ring, frac = 0.5]] of Object.entries(AT)) {
    const K = AFTER[id], T = AFTERMATH[id];
    if (!K || !T || !LATE.has(side) || aftermathAll.some(a => a.id === id)) continue;
    const found = alongRoad(pts, ring, K.w, K.h, [...locations, ...taken], frac, onRoad, busy);
    if (!found) continue;
    const box = { x: found.x, y: found.y, w: found.w, h: found.h };
    const x = box.x + box.w / 2, gy = box.y + box.h;
    const it = { id, x, gy, w: K.w, h: K.h, ring: ringAt(x, gy), side: sideAt(x, gy), d: warpedDist(x, gy), seed: (ids.indexOf(id) + 1) * 97 + 5, mute: !!T.mute, road: found.road };
    aftermathAll.push(it);
    if (T.mute) { aftermathProps.push(it); taken.push(box); continue; }
    const l = { id, name: T.name, zone: 'street', ...box, look: AFTERMATH_LOOKS[id], drawSelf: drawOf(id), aftermath: T.of };
    const U = AFTERMATH_USE[id];
    if (U) { l.useAction = U.action; l.useLabel = U.label; }       // у вещи есть своё дело (наполнение)
    aftermath.push(l); locations.push(l);
  }
  return aftermath;
}
