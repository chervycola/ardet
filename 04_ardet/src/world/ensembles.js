// ═══════════════════════════════════════
// СЛЕДЫ АНСАМБЛЯ — доминанта не стоит в голом поле: вокруг неё остаётся то, чем она была
// окружена (слово автора 4.12: «около эйфелевой башни могли остаться следы величественного парка»).
// Первый ансамбль — регулярный парк у башни (кольцо «пар и тени», запад). Он разбит по оси от
// подножия вниз по кадру, как его видели с Марсова поля: терраса с балюстрадой и ступенями, партеры
// с чашей фонтана и статуями в зимних коробах, дальше — газоны в два звена между двойными рядами аллей
// до ворот. Всё симметрично и на равном
// шаге: величие читается по порядку. Потом пришли другие: дорогу проложили поперёк, не спросив оси,
// аркада прошла по дальнему краю, вдоль дороги посадили свои тополя — парк их не обходит, это они
// прошли по нему. Что попало под дорогу — того нет; лежащее в земле обрывается у обочины.
// Слов и осмотра нет: читается по месту, как находки (world/finds.js).
// Порядок сборки (main.js): planEnsembles — до пашен (поле на парк не ложится; дворы для пашен
// приманка, поэтому запрет отдельный — world/fields.js keep) и до ткани поля; buildEnsembles —
// после дорог, утвари дворов и деревьев.
// Рисунок — sprites/ensembles.js, вещь в земле — render/ensembleProps.js.
// ═══════════════════════════════════════
import { locations } from './locations.js';
import { onArtery } from './arteries.js';
import { warpedDist, ringOfD } from './disc.js';
import { sideAt } from './relief.js';
import { floraIn } from './flora.js';

export const ensembles = [];        // { id, kind, host, x, gy — подножие доминанты; x0, y0, x1, y1 — что занято }
export const ensembleItems = [];    // { ens, kind, x, gy, seed, ring, side, d, w?, h? } — w, h у дорожки и партера (свой рисунок на место)

// какой доминанте — какой ансамбль (по имени постройки; доминанта — одна на мир)
export const SPEC = { 'Эйфелева башня': 'park' };
// парк: полуширина; от подножия вниз по кадру — с какой точки и по какую
export const PARK = { hw: 104, top: 28, len: 338, pitch: 19, rows: [84, 98], trees: 15 };

function h01(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// место под ансамбли — до пашен и ткани поля
export function planEnsembles() {
  ensembles.length = 0; ensembleItems.length = 0;
  for (const l of locations) {
    const kind = l.archDraw && l.archLandmark ? SPEC[l.name] : null;
    if (kind !== 'park') continue;
    ensembles.push({ id: 'ens:' + l.id, kind, host: l, x: l.archX, gy: l.archGy,
      x0: l.archX - PARK.hw, y0: l.archGy + PARK.top, x1: l.archX + PARK.hw, y1: l.archGy + PARK.len });
  }
  return ensembles;
}
export const ensembleRects = () => ensembles.map(e => ({ x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1 }));
export const inEnsemble = (x, y) => ensembles.some(e => x > e.x0 && x < e.x1 && y > e.y0 && y < e.y1);

// парк по оси доминанты. avoid — утварь двора ({ x, gy, w, h }): парк её не трогает
function park(E, avoid) {
  const X = E.x, G = E.gy, s0 = (X * 31 + G * 17) | 0;
  const meta = (x, gy) => { const d = warpedDist(x, gy); return { ring: ringOfD(d), side: sideAt(x, gy), d }; };
  const push = (kind, x, gy, k, extra) => ensembleItems.push({ ens: E.id, kind, x, gy, seed: (s0 + k * 101) | 0, ...meta(x, gy), ...extra });
  // стоящее: не на дороге и не под аркадой, не на утвари двора, не в дереве
  const stand = (kind, dx, dy, w, k) => {
    const x = X + dx, gy = G + dy;
    for (const ox of [-w / 2, 0, w / 2]) if (onArtery(x + ox, gy, 3) || onArtery(x + ox, gy - 4, 3)) return false;
    for (const p of avoid) if (Math.abs(p.x - x) < (p.w + w) / 2 + 3 && gy > p.gy - 9 && gy < p.gy + 9) return false;
    if (floraIn(x - w / 2 - 3, gy - 5, x + w / 2 + 3, gy + 5).length) return false;
    push(kind, x, gy, k);
    return true;
  };
  // лежащее в земле: кладётся как есть, дорога вырежет своё (render/ensembleProps.js)
  const lay = (kind, dx, dy, k, extra) => push(kind, X + dx, G + dy, k, extra);

  // терраса: балюстрада кусками по обе стороны от ступеней, у ступеней — тумбы с вазами
  lay('steps', 0, 47, 1);
  stand('urn', -13, 40, 9, 2); stand('urn', 13, 40, 9, 3);
  [[-66, 'balustrade'], [-46, 'balustradeEnd'], [-26, 'balustrade'], [26, 'balustrade'], [46, null], [66, 'balustradeEnd']]
    .forEach(([dx, kind], i) => { if (kind) stand(kind, dx, 40, 19, 4 + i); });
  // верхний партер: дорожка к чаше, по сторонам — два газона в бордюре, посреди каждого — статуя в зимнем коробе
  // (пустого пьедестала и скамьи в парке нет: сквозные предметы канона, у них в этом кольце свои клетки)
  lay('walk', 0, 63, 10, { w: 22, h: 16 });
  lay('basin', 0, 82, 11);
  lay('parterre', -49, 102, 12, { w: 56, h: 54 }); lay('parterre', 49, 102, 13, { w: 56, h: 54 });
  stand('statueBox', -49, 78, 11, 14); stand('statueBoxOpen', 49, 78, 11, 15);
  // ось до ворот: одна дорожка от чаши (дорога вырезает своё), по сторонам — газоны в два звена,
  // между звеньями — поперечная дорожка; фонари — по оси на равном шаге
  lay('walk', 0, 314, 20, { w: 22, h: 231 });
  lay('parterre', -38, 206, 21, { w: 44, h: 78 }); lay('parterre', 38, 206, 22, { w: 44, h: 78 });
  lay('parterre', -38, 300, 23, { w: 44, h: 78 }); lay('parterre', 38, 300, 24, { w: 44, h: 78 });
  let k = 30;
  [[-15, 101, 'lamp'], [15, 101, 'lamp'], [-15, 158, 'lamp'], [15, 158, 'lamp'], [-15, 215, 'lamp'], [24, 217, 'lampDown'],
    [-15, 272, 'lamp'], [15, 272, 'lamp']].forEach(([dx, dy, kind]) => stand(kind, dx, dy, kind === 'lamp' ? 7 : 26, k++));
  stand('urn', -31, 216, 9, k++); stand('urn', 31, 216, 9, k++);
  // аллеи: двойной ряд с каждой стороны, шаг равный; спилены по описи — редкий держит стрижку, редкий пошёл от корня
  k = 50;
  for (const sx of [-1, 1]) for (const rx of PARK.rows) for (let i = 0; i < PARK.trees; i++, k++) {
    const dx = sx * rx, dy = 50 + i * PARK.pitch, v = h01(dx, dy, s0);
    const kind = v < 0.1 ? null : v < 0.26 ? 'topiary' : v < 0.42 ? 'stumpShoots' : 'stump';   // каждый десятый выкорчеван
    if (kind) stand(kind, dx, dy, kind === 'topiary' ? 11 : 8, k);
  }
  // ворота: два столба, створка лежит у оси
  stand('pier', -16, 322, 11, 120); stand('pier', 16, 322, 11, 121);
  stand('gateLeaf', 3, 331, 22, 122);
}

// вещи ансамблей — после дорог, утвари дворов и деревьев
export function buildEnsembles(avoid = []) {
  ensembleItems.length = 0;
  for (const E of ensembles) if (E.kind === 'park') park(E, avoid);
  return ensembleItems;
}
