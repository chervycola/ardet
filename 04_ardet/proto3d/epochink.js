// ═══════════════════════════════════════
// НАДПИСИ ЭПОХ — чем и как их делали люди своего времени. Слово автора 29.12: «надписи по городу должны выглядеть, как естественно созданные людьми, жившими в то время:
// наскальные рисунки, графити, афиши, архитектурные решения». Слова — утверждённые (src/content/arch_walls.js); здесь — рука, инструмент, место и величина. Менять можно письмо
// (руны, арамейский, иероглифы — те же слова), но не слова.
//   Запись: { w, h — сколько стены нужно (единица — семь сантиметров); up: [от, до, лучше] — высота низа над землёй, место ищется само (wallhand.js placeAreas);
//     или at: [сторона f b l r, x, y, наклон°] — рукой: x от середины вправо, y от подошвы; или rect: [x0, y0, x1, y1], W — по чертежу постройки в точках (src/sprites/arch), тогда w и h
//     приходят в draw; px: true — мерить внутри места точками чертежа (низ слева — ноль), а не единицами; far — видна издали (буквы на крыше, полотнище, борт); draw(m, at, q) — рисует: at(u, v, n) от левого нижнего угла места, q: { w, h, lum — светла ли стена, seed };
//     body(m, put) — вещь постройки целиком, в её осях: put(x, y, z) }
//   Чем рисовать: перья и бумага — ink.js, набор — type.js, таблички и полотнища — signs.js, рисунки без слов — marks.js.
// Чистый модуль: ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
import { SEGMENTS } from '../src/content/ulitsa_db.js';
import { INK as R1 } from './ink_r1.js';
import { INK as R2 } from './ink_r2.js';
import { INK as R3 } from './ink_r3.js';
import { INK as R4 } from './ink_r4.js';
import { INK as R5 } from './ink_r5.js';
import { INK as R6 } from './ink_r6.js';
import { INK as R7 } from './ink_r7.js';
import { INK as R8 } from './ink_r8.js';
import { INK as R9 } from './ink_r9.js';
export const EPOCH_INK = { ...R1, ...R2, ...R3, ...R4, ...R5, ...R6, ...R7, ...R8, ...R9 };
export const archInkKey = l => (l && l.archDraw ? `${SEGMENTS[l.archRing - 1].id}:${l.archSide}:${l.name}${l.archNth > 1 ? '#' + l.archNth : ''}` : '');
// у второй и третьей такой же постройки без своих слов — слова первой (как в осмотре: world/architecture.js own)
export const inkOfArch = l => { const k = archInkKey(l); return EPOCH_INK[k] || EPOCH_INK[k.replace(/#\d+$/, '')] || []; };
