// ═══════════════════════════════════════
// ЧТО ОСТАЛОСЬ ПОСЛЕ ЧЕТЫРЁХ — раскладка (слова автора 4.12; замысел и слова — content/aftermath.js,
// рисунок — sprites/aftermath.js).
// Линия болезни идёт одной дорогой — западной, от городка к огню: в середине каждого кольца, у самой
// дороги, стоит ответ эпохи. Идущий наружу читает их по порядку: задобрить, заговорить, отмолить,
// сосчитать, рассчитать, (починить — колонка без рычага во дворе башни, тоже запад), учесть, показать,
// пролистать. Одна вещь на кольцо; вся цепочка в один кадр не попадает никогда — между соседними
// больше двух экранов. Нить «у возбудителя есть автор» — в стороне от дороги болезни: дискета на юге
// восьмого кольца, посылка на севере девятого.
// Вещи — места с осмотром (zone 'street'), без действия и разговора. Стоят до прокладки дорог: дорога
// обходит их, как любое место (main.js buildArteries).
// ═══════════════════════════════════════
import { AFTERMATH, AFTERMATH_LOOKS } from '../content/aftermath.js';
import { AFTER, queueRing } from '../sprites/aftermath.js';
import { free } from './recount.js';
import { ringAt, trailPoint, rk } from './disc.js';

// где стоит: дорога стороны, кольцо и доля пути через кольцо (0 — у внутренней кромки, по умолчанию — середина).
// Последние кольца узки: вещи седьмого — девятого разведены по своим кольцам, иначе в широком окне соседние сошлись бы в кадре
export const AT = {
  am_votive: ['west', 1], am_abra: ['west', 2], am_squint: ['west', 3], am_door: ['west', 4], am_list: ['west', 5],
  am_dish: ['west', 7, 0.25], am_quilt: ['west', 8, 0.3], am_board: ['west', 9, 0.8],
  am_floppy: ['south', 8], am_parcel: ['north', 9],
};
export const ROAD_OF = { 'болезнь': 'west' };            // какой дорогой идёт линия явления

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
      if (free(box, locations)) return box;
    }
  }
  return null;
}

function drawOf(id) {
  const K = AFTER[id];
  return (c, l) => {
    const x = l.x + l.w / 2, gy = l.y + l.h;
    if (id === 'am_board') for (const dy of [5, 12, 19]) queueRing(c, x, gy + dy);   // круги на земле — перед табло, к окошку
    K.draw(c, x, gy);
  };
}

export const aftermath = [];        // поставленные места
export function buildAftermath(locations) {
  aftermath.length = 0;
  for (const [id, [side, ring, frac]] of Object.entries(AT)) {
    const K = AFTER[id], T = AFTERMATH[id];
    if (!K || !T) continue;
    const box = beside(side, ring, K.w, K.h, locations, frac);
    if (!box) continue;
    // осмотр — сразу при месте, как у вещей улицы; правка в редакторе приходит через общий словарь (attachContent)
    const l = { id, name: T.name, zone: 'street', ...box, look: AFTERMATH_LOOKS[id], drawSelf: drawOf(id), aftermath: T.of };
    aftermath.push(l); locations.push(l);
  }
  return aftermath;
}
