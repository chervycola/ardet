// ═══════════════════════════════════════
// ЧТО ОГОНЬ ОБОШЁЛ (ruins.js RUIN_KEEP) — земля, вода, железо и камень: место стоит, но дерево, бумага, ткань и лёд на нём огня не переживают.
// passedBy(место) — прошёл ли его фронт: вещь лепит себя целой или обгоревшей (q_river.js, q_ice.js, q_lake.js, q_cross.js …). Копоть на уцелевшее кладёт main.js (KEEP_SOOT).
// SPARED.whole — мир съевшего хлеб под бородой (eatghost.js): для него городок стоит целым, и на этих местах не занялось ничего. Ставит main.js — на время лепки призрака и на кадр.
// Чистый модуль. Проверка — test/proto3d.mjs, «обойдённое огнём».
// ═══════════════════════════════════════
import { burnAt, burnNow } from './burn.js';
import { locations } from '../src/world/locations.js';

export const SPARED = { whole: false };
const at = new Map();
export function passedBy(id) {
  if (SPARED.whole) return false; let b = at.get(id);
  if (b === undefined) { const l = locations.find(q => q.id === id); at.set(id, b = l ? burnAt(l.x + l.w / 2, l.y + l.h) : Infinity); }
  return burnNow() > b;
}
