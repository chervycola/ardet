// ═══════════════════════════════════════
// ЧТО ОСТАЁТСЯ ОТ ЭПОХ (weave/BURN_2026-12-27.md) — в кольцах огонь идёт по материалу: дерево, солома, войлок, холст сгорают дотла, кровля
// проваливается, камень и кирпич стоят рваными стенами в копоти, скала и гранит только чернеют, у стеклянных башен остаётся остов.
// Меры постройки — из плана набора (src/sprites/arch/kit.js): у каждой части свой материал. Вещи без плана — по имени: каменное стоит,
// прочее сгорает. Земля и вода не горят, спуски в изнанку — тоже: под сгоревшим миром она цела; костёр W у края — его огонь, а не этот.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { MAT } from '../src/sprites/arch/kit.js';
import { partsOf, inPoly } from './archvol.js';
import { scrapOf, isMemory } from './burnwords.js';

// доля своей высоты, что остаётся от части из этого материала; чего нет в списке — камень вполовину
const LEFT = {
  GRANITE: 1.3, ROCK: 1.3, STRATA: 1.3, SAND: 1.3, GRAVEL: 1.3, SOOTSAND: 1.3, SANDSTONE: 0.86, BASALT: 1.3, DRYSTONE: 0.95, ASHLAR: 0.78, MARBLE: 0.72, RUBBLE: 0.62, OCHRE: 0.7, REDSAND: 0.7,
  BAKED: 0.74, BRICK: 0.62, RAMMED: 0.6, MUD: 0.46, KASHI: 0.6, MOSAIC: 0.6, MADARA: 0.4, QING: 0.5, CONCRETE: 0.8, PANEL: 0.62, CERAMIC: 0.55, PLASTER: 0.44, NAMAKO: 0.3, SHIKKUI: 0.16, OILCLAY: 0.4,
  WROUGHT: 0.72, STEEL: 0.6, PLATE: 0.85, REDLEAD: 1, WARSHIP: 0.85, IRON: 0.36, DIAGRID: 0.5, CURTAIN: 0.42, TINT: 0.42, MIRROR: 0.42, GLASS: 0.22, MOSS: 1.3, ICE: 1.3, SNOW: 1.3,
  BOARD: 0.05, LOGS: 0.12, TIMBER: 0.1, THATCH: 0, WATTLE: 0.08, FELT: 0, TARRED: 0.06, SPON: 0, CLINKER: 0.2, CLAPBOARD: 0.08, FALU: 0.1, RUSTBOARD: 0.1, LEMEKH: 0, ENVELOPE: 0, KAWARA: 0, SLATE: 0, TILE: 0, ROOFIRON: 0, TAR: 0.2,
};
const SHARE = new Map(Object.entries(LEFT).filter(([k]) => MAT[k] !== undefined).map(([k, v]) => [MAT[k], v]));
export const leftOf = mat => SHARE.get(mat) ?? 0.5;

// сколько останется от постройки, в точках плана от земли, — у каждой части своё. Дерево и кровля сгорают до пеньков. Скала, гранит, песок, мох и лёд
// только чернеют. Кладка, бетон и железо обрушены одной рваной чертой keep: доля роста, что оставляет им огонь (LEFT), а рост у кладки — под
// сколькими точками лежит SOLID её: шпиль, крест и мачта не делают стену выше; если выше кладки горело другое, верх её цел больше чем наполовину.
// Часть стоит, пока стоит то, что прямо под ней: держалась за одно горючее — падает вместе с ним. Проём — как стена, в которой он.
// Мох низкой насыпью — дёрн, высокий или наверху — крона: крона горит. tops — по планам: до какой высоты стоит каждая часть (номер — как у partsOf)
const HOLDS = 0.36, SOLID = 0.88, STUB = 5;
// massif — сплошная каменная гора (MASSIF): тоже только чернеет
export const MASSIF = /пирамид|сфинкс|курган|пещерн|ступа|брох|сейд/i;
export function keepOfPlans(plans, massif = false) {
  const P = plans.map(pl => partsOf(pl.log).map(p => ({ x0: p.x0, x1: p.x1, y0: Math.max(0, pl.h - p.y1), y1: pl.h - p.y0, s: (q => (massif && q >= 0.7 ? 1.3 : q))(p.mat === MAT.MOSS && !(p.w > p.h * 1.1 && pl.h - p.y1 <= 6) ? 0 : leftOf(p.mat)), skip: p.op === 'cut' || p.op === 'clear' || p.mat === MAT.DARK, no: p.op === 'clear', poly: p.poly, cx: (p.x0 + p.x1) / 2, cy: (p.y0 + p.y1) / 2, top: 0 }))), real = [];
  let H = 0;
  for (const L of P) {
    const wide = 0.4 * (Math.max(...L.map(p => p.x1)) - Math.min(...L.map(p => p.x0))), Q = L.filter(p => !p.skip && p.x1 > p.x0 && p.y1 > p.y0).sort((a, b) => a.y0 - b.y0), over = (p, q) => q !== p && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > (p.x1 - p.x0) * 0.3;
    for (const p of Q) {
      H = Math.max(H, p.y1); p.under = []; real.push(p); if (p.y0 <= 4) { p.up = true; continue; }
      let U = Q.filter(q => over(p, q) && q.y0 <= p.y0 - 1 && q.y1 >= p.y0 - 1);                                 // что прямо под ней или в чём она
      if (!U.length) { const near = Q.filter(q => over(p, q) && q.y1 < p.y0 && q.y1 >= p.y0 - 6), t = Math.max(...near.map(q => q.y1)); U = near.filter(q => q.y1 === t); }
      p.under = U;
      p.up = U.length ? U.some(q => q.up && q.s >= HOLDS) : p.x1 - p.x0 >= wide;                                 // под ней пусто: широкое стоит на том, чего в плане нет, узкое — висело
    }
  }
  const wall = real.filter(p => p.up && p.s >= HOLDS && p.s < 1), rows = []; let mass = 0, sum = 0, base = Infinity, top = 0;
  for (const p of wall) { const w = p.x1 - p.x0, m = w * (p.y1 - p.y0); mass += m; sum += m * p.s; base = Math.min(base, p.y0); top = Math.max(top, p.y1); for (let y = Math.floor(p.y0); y < p.y1; y++) rows[y] = (rows[y] || 0) + w * (Math.min(p.y1, y + 1) - Math.max(p.y0, y)); }
  let y = 0, acc = 0; while (y < rows.length && acc < mass * SOLID) acc += rows[y++] || 0;
  let keep = 0; if (mass) { let s = sum / mass; if (H > top * 1.15 + 6) s += (1 - s) * 0.6; keep = base + (y - base) * s; }
  for (const p of real) p.top = !p.up ? 0 : p.s >= 1 ? H * 1.3 : p.s >= HOLDS ? keep : p.s > 0 && p.x1 - p.x0 >= STUB && (p.y0 <= 4 || p.y0 <= keep + 2) ? p.y0 + (p.y1 - p.y0) * p.s : 0;
  for (const p of real) if (p.s >= 1 && p.under.length && !p.under.some(q => Math.min(q.top, q.y1) >= p.y0 - 6)) p.top = 0;      // скала на обрушенной стене падает вместе с её верхом
  for (const L of P) L.forEach((p, i) => { if (!p.skip || p.no) return; for (let k = i - 1; k >= 0; k--) { const q = L[k]; if (!q.skip && p.cx >= q.x0 && p.cx <= q.x1 && inPoly(q.poly, p.cx, p.cy)) { p.top = q.top; break; } } });
  // rest — самая высокая точка того, что осталось: у скалы — её верх, у стен — черта, у дерева — пенёк; полоса песка или снега у земли — ещё не остаток, и меньше
  // десятой доли роста — тоже
  const rest = Math.max(0, ...real.map(p => (p.top > p.y0 && !(p.s >= 1 && p.y1 <= 8) ? Math.min(p.y1, p.top) : 0))), solid = real.some(p => p.top > 0 && p.s >= 1 && p.y1 >= H * 0.6);
  return { keep, rest, H, share: !H ? 0 : solid && !wall.length ? 1.3 : rest / H < 0.1 ? 0 : rest / H, parts: P, tops: P.map(L => L.map(p => p.top)) };
}
// остаток каждой вершины объёма, единиц от подошвы: part — номер части (archvol.js), g0 — где земля плана над подошвой рисунка, k — крупность
export const keepAt = (left, plans, cardH, k) => n => { if (n < 0) return 0; const li = n >> 12, top = left.tops[li][n & 4095]; return top > 0 ? (top + cardH - plans[li].h - plans[li].oy) * k : 0; };
// упор обгоревшей постройки: столбцы рисунка cols (1 — у земли стена), где и после огня стоит не ниже WAIST единиц
const WAIST = 14;
export const colsLeft = (left, plans, cols, k) => cols.map((q, x) => (q && left.parts.some((L, i) => L.some(p => !p.skip && p.y0 < 10 && x + 1 > p.x0 + plans[i].ox && x < p.x1 + plans[i].ox && Math.min(p.top, p.y1) * k >= WAIST)) ? 1 : 0));

// вещи без плана — по имени: каменное, бетонное и чугунное стоит (чернеет), прочее сгорает. Слова — целые: «журнал» — не урна, «дом с печью» — не печь
const W = q => '(?:^|[^а-яё])' + q, E = '(?![а-яё])';
const STONE = new RegExp([W('кам(?:ень' + E + '|ни' + E + '|ней' + E + '|енн)'), W('стел[аы]' + E), W('рунн'), W('плит[аы]' + E), W('цокол'), W('колонн[аы]' + E), W('ростра'), W('стена' + E + '(?! ставкирки)'), '^стены' + E, 'на (?:последней )?стене' + E, W('руин'), '^печь' + E, W('бункер'), W('гурий'), W('столпн'), W('аташкад'), W('сейд'), W('баб[аы]' + E), W('урна' + E),
  W('постамент'), W('пьедестал'), '^портик', W('надгроби'), W('гробниц'), W('градирн'), W('трансформаторн'), W('подстанц'), W('люк' + E), W('колодец' + E), '^остров', W('лабиринт'), '^стол мер', W('фонтан')].join('|'), 'i'), STONE_ID = /^(?:am_abra|folk_scales)$/, PAPER = /^(?:указ|норма|надпись) /i;
const EARTH_NAME = /^(?:река|провал|котлован|пещера|мох|тропа|раскоп|погреб|поле гари|бомбоубежищ|нора|гроза|озеро|пруд)/i;
const EARTH_ID = /^(?:lake_|ws_|trap_puddle|jester_fire|burrow|nilometer|gas_grate|horizon_pole|fork_stone|gate_)/;
const holy = new WeakMap(), memoryAt = l => { if (!holy.has(l)) holy.set(l, isMemory(l.look)); return holy.get(l); };
// горит ли место в кольце. earth — ids, что остаются по своей роли (спуски в изнанку: main.js DOWN); места памяти огонь обходит (burnwords.js)
export function ringBurns(l, earth = null) { return !!l && !l.spared && !EARTH_ID.test(l.id || '') && !(earth && earth.has(l.id)) && l.npc !== 'jester' && !EARTH_NAME.test(l.name || '') && !memoryAt(l); }
// доля роста, что останется от вещи без плана
export const ringShare = l => (l && (l.stone || (STONE.test(l.name || '') && !PAPER.test(l.name || '')) || STONE_ID.test(l.id || '')) ? 1.3 : 0);
// мелочь поля и линия неба: камень, бетон и железо стоят в копоти, прочее сгорает дотла. T — вещь world.js thingsIn
const FIELD_STONE = /aqueduct|pipe|ruin|arcade|flyover|pylon|pillbox|celltower|baba|turbine|cairn|seid|cross|trig|khachkar|menhir|stupa|calvary|bridge|бетон|плита с|рельс|обломок трубы|стена|балюстрад|^тумба|фонар|фронтон|черепк|колонн|камень|камни|каменн|кладк|якор|нефтекачалк|чаша|пушк|оруди|амфор|кнехт|колокол|гурий|блок|курильниц|кувшин|остов машины|джип|гараж|вагонетк|дрезин|знак без|^бочка$|бочки горючего|светофор|антитаран|кабестан|арка сада|кирпич/i;
export const fieldStone = T => T.kind !== 'место' && T.kind !== 'дерево' && T.kind !== 'вещь жителя' && FIELD_STONE.test(T.name || '');
// что уцелело на бумаге обгоревшего места: одна фраза прежних слов, дословно (burnwords.js)
export const lastWords = scrapOf;
