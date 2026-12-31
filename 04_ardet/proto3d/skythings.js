// ═══════════════════════════════════════
// ВЕЩИ ОТВЕЧАЮТ ПОГОДЕ — свод. «Слова уже обещали — погода исполняет»: в утверждённых текстах игры о дожде, солнце и тени сказано у десятков вещей; здесь те, что делают
// ровно то, что о них сказано. Новых слов нет. Записка и список — weave/SKY_3D_2026-12-31.md §4. Что в небе — skyair.js AIR.
//   BUILDS — новые формы вместо прежних карточек: строки того же вида, что у field*.js: [id, сборщик, мера, сдвиг, упоры, поляна, { live, … }];
//   ARCH — живое на постройках эпох: { id: [live(m, tk, A, q)] } в мерах стены (archadds.js: x вправо по лицу, y вверх, z от лица); q — куда встала постройка;
//   THINGS — вещи, которых в плоской игре нет: [id, [x, y] — подошва на карте, { stone, … }, сборщик, мера, сдвиг, упоры, поляна, { live, … }] — как у вещей путей
//   (pathways.js): без имени и осмотра. DRY — где сухо без крыши: { id места: [радиус, сдвиг x, сдвиг z] };
//   TIPS — куда бьёт молния, если у постройки есть остриё: { ar_78: q => [x, y, z] } в мерах её стены;
//   SPOTS — живое у мест, чья форма или карточка остаётся прежней: { id: live(m, tk, A, o) }, начало — середина подошвы места, x — восток, z — юг; o.g(x, z) — земля от подошвы.
// A — это AIR; когда в небе ничего нет, живое не зовут вовсе (кроме тех, кто сам просит: live.always = true).
// ═══════════════════════════════════════
import { AIR } from './skyair.js';
import PAPER from './sky_paper.js';
import TOWN from './sky_town.js';
import WEST from './sky_west.js';                          // запад: гонг на волосе, ратуша, десятичные часы, насос, газон, дождемер, телефон
import SOUTH from './sky_south.js';                       // кольца 1 и 2 юга: тень руки, дневной фонарь, гномон, оба Пантеона, нилометр, обжигальщица
import EAST from './sky_east.js';                         // восток и равнина
const PARTS = [PAPER, TOWN, WEST, SOUTH, EAST];
export const SKY_THINGS = [], SKY_ROWS = [];
for (const [id, [x, y], more, ...row] of PARTS.flatMap(p => p.THINGS || [])) { SKY_THINGS.push({ id, name: '', look: '', x: x - 10, y: y - 10, w: 20, h: 10, zone: 'street', path: true, ...more }); SKY_ROWS.push([id, ...row]); }
export const SKY_BUILDS = PARTS.flatMap(p => p.BUILDS || []);
export const SKY_DRY = Object.assign({}, ...PARTS.map(p => p.DRY || {})), SKY_TIPS = Object.assign({}, ...PARTS.map(p => p.TIPS || {}));
const join = k => { const o = {}; for (const p of PARTS) for (const [id, v] of Object.entries(p[k] || {})) (o[id] ||= []).push(...(Array.isArray(v) ? v : [v])); return o; };
export const SKY_ARCH = join('ARCH'), SKY_SPOTS = join('SPOTS');
export const stirring = (A = AIR) => A.rain > 0 || A.wet > 0 || A.noon > 0 || A.bolt < 12;
export const wants = (live, A = AIR) => !!live.always || stirring(A);
