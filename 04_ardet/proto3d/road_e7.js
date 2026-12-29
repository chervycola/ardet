// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Сад за стеной (восток 7). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Пекин, 19–21 апреля 1958: три дня город гремел посудой, чтобы воробьи не могли сесть. Рассказывают, что птицы укрылись в саду посольства; сад окружили барабаны, и потом
//   внутри работали лопатами. Круглая стена и верёвки с посудой — наш образ: у посольства такой ограды не знают, она — с алтаря Солнца той же улицы.
//   В поле чучела, у обочины на бечеве посуда, поперёк дороги верёвка. Задел — волна звона, стая срывается с дерева за стеной. Стихло — садятся; один падает. Больше ничего.
//   road_e7_flock.js — птицы, road_e7_yard.js — стена, ворота, дерево, двор, road_e7_din.js — верёвки, посуда, чучела.
// Сад — на лугу слева от дороги, на полроста ниже неё: с дороги видно кольцо стены и дерево в середине, а земли за стеной не видно.
// ═══════════════════════════════════════
import { yardStone, yardWood, treeSites, graves, YARD, GRAVES, WALL_FEET, GATE_FEET } from './road_e7_yard.js';
import { FLOCK, flockNew, flockStep, flockDraw, scare, sparrowsLeft, deadBird } from './road_e7_flock.js';
import { DIN, ROWS_AT, rowPosts, rowDraw, rowRing, rowFallen, rowGlades, crossed, scarecrows, POST_FEET, SCARE_FEET, SCARE_AT } from './road_e7_din.js';
import { Mesh } from './mesh.js';
import { roll, cl, sound } from './roadkit.js';

export const AT = [22170, 11823];
const lost = n => GRAVES.OLD + FLOCK.N - n;                                              // сколько холмиков: по одному на птицу, и три было
const build = (m, g) => { yardWood(m, g); rowPosts(m, g); scarecrows(m, g); return m; };
const buildStone = (m, g, o = {}) => { yardStone(m, g, { hot: o.hot, n: lost(sparrowsLeft()) }); if (o.hot) rowFallen(m, g); return m; };

// ── голоса ── чириканье из кроны, пока сидят; срыв стаи — дробь крыльев. Падение беззвучно
const CHIRP = [0.12, b => { const f = b.R(3000, 4300); b.rub(0.9, [[f, 1, 0.004], [f * 1.32, 0.5, 0.003]], 520, b.R(0.035, 0.07), 0.004).hit(0.5, [[f * 1.1, 1, 0.007]], 0.5, 0.006); }];
const WHIRR = [0.9, b => { for (let k = 0; k < 9; k++) b.hiss(0.5 * b.R(0.5, 1), 300, 2600, 0.42, b.R(0, 0.36), 0.12, 1.4, 34); }];
const FAR = 1500;
export function live(m, tk, E, g, mem) {
  const t = tk / 60, d = Math.hypot(E.x, E.z); if (d > FAR) { mem.F = null; mem.at = null; return; }
  const F = mem.F || (mem.F = flockNew(treeSites())), J = mem.J || (mem.J = ROWS_AT.map(() => null)), dt = mem.t === undefined || t < mem.t ? 0 : t - mem.t, was = mem.at; mem.t = t;
  if (mem.J.some(q => q && q.t > t)) mem.J = ROWS_AT.map(() => null);
  if (was && !E.paper) ROWS_AT.forEach((q, i) => { if (mem.J[i] && t - mem.J[i].t < DIN.REST) return; const c = crossed(q, was[0], was[1], E.x, E.z); if (!c) return; mem.J[i] = { t, ...c }; scare(F, t); mem.up = t + 0.3; }); mem.at = [E.x, E.z];
  F.asleep = !!(E.sky && E.sky.night); flockStep(F, t, E, g, E.calm);
  if (mem.up && t >= mem.up) { mem.up = 0; sound(E, 'срыв', WHIRR, 0, 0, { R: 460, lv: 0.05 }); }
  if (!F.asleep && d < 240 && (F.noise === null || t - F.noise > FLOCK.QUIET + FLOCK.SIT + 2) && t > (mem.say || 0)) { mem.say = t + 0.1 + (26 / Math.max(3, F.n)) * 0.42 * roll(Math.floor(t * 9), 5) ** 1.5; const s = treeSites()[Math.floor(roll(Math.floor(t * 11), 7) * F.n)]; sound(E, 'чирик', CHIRP, s[0], s[2], { R: 240, lv: 0.018 + 0.014 * roll(Math.floor(t * 5), 9), rate: 0.9 + 0.25 * roll(Math.floor(t * 7), 11) }); }
  ROWS_AT.forEach((q, i) => { const dq = Math.hypot(E.x - q.mid[0], E.z - q.mid[1]); if (mem.J[i] && t - mem.J[i].t < 6) rowRing(q, t, dt, mem.J[i], E); if (dq < DIN.FAR) rowDraw(m, g, q, t, mem.J[i], dq, E.calm); });
  mem.key = [F.n, ...['sit', 'air', 'land', 'fall'].map(k => F.B.filter(b => b.st === k).length), F.down.length].join();   // для проверок (__p3 life)
  flockDraw(m, F, t, E.calm, d);
  // холмики — сколько было к приходу; упавшие при страннике лежат, где упали, до другого раза
  if (d < 420) { if (mem.dug === undefined) { mem.dug = lost(F.n); mem.G = new Mesh(); graves(mem.G, g, mem.dug); } if (E.x * Math.sin(YARD.G) - E.z * Math.cos(YARD.G) > 0) { m.stamp(mem.G); for (const [x, y, z, a] of F.down) { m.push().move(x, y, z).rotY(a); deadBird(m); m.pop(); } } } else mem.dug = undefined;   // видно их только сквозь ворота
}

const near = SCARE_AT.map(q => [q.x - 13, q.x + 13, q.z - 13, q.z + 13]);
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_garden', AT, {}, build, 1, [0, 0], [...GATE_FEET, ...POST_FEET, ...SCARE_FEET], [-64, 64, -72, 64], { live, lives: [], view: [130, 3], clears: [...rowGlades(), ...near] }],
  ['path_garden_wall', AT, { stone: true, of: 'path_garden' }, buildStone, 1, [0, 0], WALL_FEET, null, {}],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [FLOCK.KEY];
