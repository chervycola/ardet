// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ — свод (слово автора 30.12: «Начать с вагонетки»; план — weave/UNDERGROUND_CART_2026-12-19.md §4, §6).
// Дверь станции: station — id места (cart.js STATIONS), thing — её форма (way_*.js), at — порог на карте, out — куда смотрит (наружу, единичный), steps — сколько ступеней или скоб
// до низа, how — чем спускаются: stairs, rungs, lift, hatch. Встают перед порогом; вышел — стоишь там же, лицом наружу.
// after — вход открылся в пепле: стоит, когда места с этим id уже нет. Строки форм — как у вещей путей (pathways.js): [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }].
// Внизу у линии свои люки — way_under.js. Чистый модуль.
// ═══════════════════════════════════════
import { WAYS as TOWERS } from './way_towers.js';
import { WAYS as YARDS } from './way_yards.js';
import { WAYS as LOWS } from './way_lows.js';

export const WAY_THINGS = [], WAY_BUILDS = [], DOORS = {};
const put = (id, [x, y], more, ...row) => { WAY_THINGS.push({ id, name: '', look: '', x: x - 10, y: y - 10, w: 20, h: 10, zone: 'street', path: true, way: true, ...more }); WAY_BUILDS.push([id, ...row]); };
for (const q of [...TOWERS, ...YARDS, ...LOWS]) { for (const r of q.rows) put(...r); if (q.door) { const main = q.rows.find(r => r[0] === q.door.thing); DOORS[q.door.station] = { ...q.door, ...(main && main[2] && main[2].after ? { after: main[2].after } : null) }; } }   // после чего открылась вещь, после того и дверь
export const STAND = 30, DOOR_REACH = 52;                                                  // где встают перед порогом; откуда достают до двери
// где стоит вышедший и куда смотрит (yaw — как у S.yaw: 0 — на юг)
export const standOf = d => ({ x: d.at[0] + d.out[0] * STAND, y: d.at[1] + d.out[1] * STAND, yaw: Math.atan2(-d.out[0], d.out[1]) });
