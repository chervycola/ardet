// ═══════════════════════════════════════
// ПОЕЗДКА НА ВАГОНЕТКЕ — правила посадки, стоянки и выхода (слово автора 30.12: «Начать с вагонетки»; план — weave/UNDERGROUND_CART_2026-12-19.md §4.3–4.4, §5.6, §6, §7).
// Спустился — сел у той станции, под которой спустился. Встал у станции — можно наверх. В городке открыто всегда; прочие станции открываются только сверху: дошёл ногами, спустился —
// дальше приедешь руками. Падение их не закрывает. Место вагонетки не помнится: она там, где садишься.
// Чистый модуль: сеть — cart.js, рисунок — cartmap.js, входы — cartways.js, люки внизу — way_under.js, проводка — main.js.
// ═══════════════════════════════════════
import { SEAM, seamKind } from './seam.js';
import { CART, STATIONS, stationUnder } from './cart.js';
import { MURMURS } from '../src/world/underside.js';

export const STEP = 0.3, LEAST = 8;                        // шаг по ступени или скобе, с; у места без счёта в каноне ступеней не меньше восьми
// подвалы, чьё дело — сцена канона дословно, раз за заход; второе дело — вниз. station — у какой станции садишься, steps — счёт канона: «Ступени ведут вниз. Ты считаешь: девять», «Ты спускаешься
// до девятого яруса», «Люк за стойкой, тринадцать ступеней»; у решётки — скобы. Затопленный подвал и гауптвахта — только выход: за дверью «Если откроют — не заходи», а в яме живут
export const CELLARS = {
  crypt: { station: 'crypt', steps: 9, how: 'stairs' }, church: { station: 'crypt', steps: 9, how: 'stairs' },
  pizzeria: { station: 'pizzeria', steps: 13, how: 'stairs' }, gas_grate: { station: 'gas_grate', steps: LEAST, how: 'rungs' },
};
const CLIMB = { crypt: 9, pizzeria: 13 };                  // сколько ступеней наверх: у прочих — по двери (cartways.js steps) или LEAST
export const climbOf = (id, door) => (door && door.steps) || CLIMB[id] || LEAST;

// ── открытые станции ── помнятся в кармане изнанки (ardet3d_under, поле stations): белый список — станции сети, кроме городских
// (у собора и ставкирки номер места даёт мир — в STATIONS они по upKey)
export const farOf = locs => new Set(STATIONS.filter(s => !s.town).map(s => (locs.find(l => l.id === s.id || l.upKey === s.id) || s).id));
export const stationsFrom = (d, known) => (Array.isArray(d) ? [...new Set(d.filter(id => typeof id === 'string' && known.has(id)))] : []);

// ── посадка ── где встаёт вагонетка у станции id и куда смотрит: к узлу — все дороги идут через него; на самом кольце — по часовой. Нет такой станции — null
export function seatOf(net, id) {
  if (net.hub && net.hub.id === id) return { edge: null, s: 0, dir: 1 };
  for (const E of Object.values(net.edges)) for (const q of E.stations || []) if (q.id === id) return { edge: E.id, s: q.s, dir: E.kind === 'arc' ? 1 : -1 };
  return null;
}
// какое устье выбрано в узле: первая труба, где есть открытая дальняя станция, — сперва юг: туда идут после падения. Сел в узле и нигде не был — запад, там крипта. from — приехал сюда по этой
// трубе: назад круг не ставит (нигде не был — напротив, прямо по ходу), иначе следующее «вперёд» увозило, откуда приехал
export const mouthOf = (net, open, from = null) => ['S', 'N', 'E', 'P', 'W'].find(k => k !== from && net.tubes[k] && net.tubes[k].far && open.has(net.tubes[k].far.id)) || (from && net.tubes[from] ? across(net, from) : 'W');
const across = (net, from) => { const b = net.tubes[from].bearing, off = k => Math.abs(((net.tubes[k].bearing - b) % 360 + 540) % 360 - 180); return net.mouths.filter(k => k !== from).sort((p, q) => off(q) - off(p))[0]; };

// ── стоянка ── что можно: { id, up — наверх, room — сойти в подземелье, что здесь есть, blow — подуть на уголёк (там, где сел, пока не здоровался) } или { id, shut: true } — закрыта; null — едет или
// станции рядом нет. Круг в узле — тоже стоянка
export function stopOf(net, st, open, q = {}) {
  if (st.at !== 'hub' && st.v >= 1) return null;
  const S = stationUnder(net, st); if (!S) return null;
  if (!open.has(S.id)) return { id: S.id, shut: true };
  return { id: S.id, up: true, room: !!(q.rooms && q.rooms(S.id)), blow: !q.greeted && q.from === S.id };
}

// едет мимо открытой станции — видно её имя: станция ещё впереди, и есть когда затормозить. У закрытой имени нет
export const NAMED = 560;
export function passOf(net, st, open) {
  if (st.at === 'hub' || st.v < 1) return null; let id = null, best = NAMED;
  for (const S of net.edges[st.edge].stations) { const d = (S.s - st.s) * st.dir; if (open.has(S.id) && d > -CART.CATCH && Math.abs(d) < best) { best = Math.abs(d); id = S.id; } }
  return id;
}

// ── шов ── посадка (board): изнанка держится, пока идут ступени; прибытие — по тому, что сменилось: кольцо, сторона или ничего (городок → городок: свой короткий шов)
export const boardHold = steps => Math.max(SEAM.board.under, steps * STEP + 0.2);
export const arriveKind = (from, to) => { const k = seamKind(from, to); return k === 'recenter' ? 'lane' : k; };
export const arriveHold = (kind, steps) => Math.max(SEAM[kind].under, steps * STEP + 0.2);

// ── шёпот ── на карте — единственный текст: строки места, что рядом, дословно (плоская игра — MURMURS). У новых станций строк нет — тихо
const SAYS = { pizzeria: MURMURS.cellar, crypt: MURMURS.crypt, basement: MURMURS.base, pit: MURMURS.guard, factory_cellar: MURMURS.u4, gas_grate: MURMURS.u3, nilometer: MURMURS.u1, stave: MURMURS.u1, cathedral: MURMURS.u2, park_freezer: MURMURS.u7n };
export const EAR = 700;                                    // ближе стольких единиц место слышно
export function murmursAt(net, p, keyOf = id => id) {
  let best = null, bd = EAR; for (const S of net.stations) { const q = SAYS[keyOf(S.id)] || SAYS[S.id]; if (!q) continue; const d = Math.hypot(S.x - p.x, S.y - p.y); if (d < bd) { bd = d; best = q; } }
  return best;
}

// ── лист ── карандаш проступает от уголька: сколько точек кадра вокруг него уже видно через t секунд после поворота ткани; far — до дальнего угла кадра
export const REVEAL = { AT: 0.45, SEC: 1.9 };
export const revealAt = (t, far) => { const k = Math.max(0, Math.min(1, (t - REVEAL.AT) / REVEAL.SEC)); return k >= 1 ? Infinity : far * k * k * (3 - 2 * k); };
