// ═══════════════════════════════════════
// ЗА ОГНЁМ — распад, тяга ленты, песок, падение. Счёт прежней игры (world/brainrot.js, feedPull.js, edges.js), только секундами, а не
// кадрами: распад идёт за глубиной, а не копится, шаг назад ослабляет его сразу, постоял — отпускает вдвое; падение — у дальней
// кромки. Слова автора 1.10: «эффект пустыни постепенно увеличивался, картинка начинала ломаться, а потом игрок сваливался в
// брейнрот. Но до последнего момента из него можно выйти». Канон: «Вперёд — падение; пауза или шаг назад — спасение, всегда».
// Как распад печатается — rotprint.js; кто бежит рядом — edgew.js; сцена и проводка — main.js. Чистый модуль.
// ═══════════════════════════════════════
import { pullVector } from '../src/world/feedPull.js';
import { BAND, ELEM, sideOut } from './rimgeo.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// числа прежней игры (world/brainrot.js): равенство держит проверка
export const ROT = { FROM: 0.04, SPAN: 0.93, POW: 1.15, UP: 0.05, DOWN: 0.08, CALM0: 1, CALM1: 5, CALM: 0.5, FALL: 0.97, DEEP: 0.85, FULL: 99 };
export const rotTarget = (depth, calm = 0) => (depth > ROT.FROM ? Math.min(100, Math.pow((depth - ROT.FROM) / ROT.SPAN, ROT.POW) * 100 * (1 - calm)) : 0);
export const calmOf = still => ROT.CALM * clamp((still - ROT.CALM0) / (ROT.CALM1 - ROT.CALM0), 0, 1);

export const makeRot = () => ({ level: 0, still: 0, depth: -1 });
// шаг: depth — глубина за огнём (rimgeo.js depthOut; не там — −1), still — не идёт сам (снос лентой — не ход)
export function rotStep(st, { depth, still, dt }) {
  st.depth = depth;
  st.still = still ? Math.min(10, st.still + dt) : 0;
  const want = rotTarget(depth, calmOf(st.still)), up = want > st.level;
  st.level += (want - st.level) * (1 - Math.pow(1 - (up ? ROT.UP : ROT.DOWN), dt * 60));
  if (st.level < 0.2) st.level = 0;
  return st;
}
export const fallsAt = (depth, level) => depth >= ROT.FALL || (depth > ROT.DEEP && level >= ROT.FULL);
// падают последним своим движением (слово автора 9.07: «в безвременье никто не падает — туда заходят сами, последним движением, при
// открытой дороге назад»): стоящего лента за кромку не сносит
export const PULL_STOP = 0.95;
// сколько единиц до падения, если идти прямо наружу
export const leftTo = depth => (depth < 0 ? Infinity : Math.max(0, (ROT.FALL - depth) * BAND));

// ── лента тянет (world/feedPull.js): ед/с по карте. want — куда хочет идти (ед/с), look — куда смотрит (yaw объёма: 0 — юг, π/2 — запад) ──
export const faceOf = yaw => { const x = -Math.sin(yaw), y = Math.cos(yaw); return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'E' : 'W') : (y > 0 ? 'S' : 'N'); };
export function rotPull(st, { x, y, walk, wantX, wantY, yaw }) {
  const steering = Math.hypot(wantX, wantY) > 0.01, p = pullVector(x, y, st.level, walk, wantX, wantY, faceOf(yaw));
  if (steering) return p;
  if (st.depth > PULL_STOP) return [0, 0];
  const c = Math.max(0, 1 - 2 * calmOf(st.still));                           // стоящего лента ползёт, пока покой не набрался
  return [p[0] * c, p[1] * c];
}

// ── стихия под ногами (world/edges.js): во сколько раз медленнее шаг, насколько ниже глаз, скользит ли ──
const SLOW = { sand: 0.5, lake: 0.42, junk: 0.32, ice: 0 };
const WADE = { sand: 8.5, lake: 9.5, junk: 0, ice: 0 };                      // вязнет по пояс: глаз с 21 до ≈13
export const elemAt = (x, y) => ELEM[sideOut(x, y)];
export const slowAt = (elem, depth) => (depth > 0 ? 1 - (SLOW[elem] || 0) * depth : 1);
export const wadeAt = (elem, depth) => (depth > 0 ? (WADE[elem] || 0) * smooth(depth / 0.9) : 0);
export const slideAt = (elem, depth) => (elem === 'ice' && depth > 0 ? smooth(depth / 0.15) : 0);   // лёд: разгон и остановка — не сразу

// ── падение: пять секунд, как у прежней игры (FALL_LEN 300 шагов); мир стоит ──
export const FALL = { LEN: 5, GRAB: 0.5, SINK: 2.7, WORDS: 2.75, PAGE: 3.3 };                 // PAGE — сколько идёт отъезд от тетради (marginfall.js): на столько же позже подпись и дом
export const FALL_SAY = 'вы упали в брейнрот';                                // подпись — слово автора 1.10, дословно
// на секунде t: f — доля падения для печати (rotprint.js F.sink), h — сколько кадра закрыла стихия, drop — какая доля роста ушла вниз
// (глаз — до самой земли, не под неё: дальше закрывает стихия),
// up — насколько запрокинулась голова (рад), words — сила подписи 0…1, black — кадр уже ночь
export function fallView(t, elem) {
  const s = clamp((t - FALL.GRAB) / (FALL.SINK - FALL.GRAB), 0, 1), k = s * s * (1.6 - 0.6 * s);   // сперва схватило, потом потянуло
  const wet = elem === 'sand' || elem === 'lake';
  const end = elem === 'page' ? FALL.PAGE : FALL.SINK;
  return { f: clamp(t / FALL.SINK, 0, 1), h: 1.15 * (wet ? k : s), drop: wet ? smooth(k / 0.5) : elem === 'junk' ? 0.4 * smooth(s) : 0, up: wet ? 0.34 * smooth(t / 1.6) : 0,
    words: clamp((t - end - FALL.WORDS + FALL.SINK) / 0.8, 0, 1), black: t >= end };
}
