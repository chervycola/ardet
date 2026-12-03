// ═══════════════════════════════════════
// СТРАННИК — по ART_BIBLE §05. «Лица нет — капюшон и тьма; рваная ткань слоями; огонёк у
// сердца... следы на пыли — единственная биография.» Здесь — поза кадра; рисунок — крой
// из гардероба (sprites/wardrobe.js): по умолчанию пыльник (слово автора 28.10), другие
// крои висят в местах мира и надеваются там (world/garments.js).
// Огонёк — в центре груди, на оси фигуры (слово автора 29.10): свеча, без растра; свет
// вокруг даёт слой света (lighting.sources[0]). Свет слева, кромка пеплом справа.
// Слово автора (23.10): в тьме капюшона — два глаза-уголька, тлеют и изредка моргают.
// Две плоскости — к нам и от нас (слово автора 29.10): идёт вверх — спиной (огонька не
// видно, только отсвет по краям), вниз — лицом; вбок — в той плоскости, в какой был
// (player.face: S · N, main.js heroStep). Ни профиля, ни трёх четвертей.
// Ноги — только у пелерины (слово автора 29.10); у прочих кроёв ткань до земли.
// Походка (world/gait.js, ROADMAP Г8): шаг по пройденному пути; вес несёт верх — на
// опоре плечи и капюшон садятся на точку; шагнувшая сторона подола отходит. Остановился —
// дошагал, осел, пола по инерции ушла и опала. Стоя дышит раз в шесть секунд (как угли):
// сперва плечи, потом капюшон и огонёк. Оборот — сразу из лица в спину, после доворота.
// Оступился — позой: камень — клюёт верхом; яма — проседает, голова вниз; окаменелость —
// дёрнуло, у пелерины нога уехала назад; зажмурился. Ладонь козырьком — рукавом: плечо в
// сторону, предплечье стоймя, кисть над тьмой. Сесть — сперва колени, потом сидит: ткань
// на земле. У теней чужих и масок тени походки нет — рисунок по флагу хода и часам.
// Манера хода (слово автора 3.12: «будто на него дует ветер или он в болоте»; сила — world/wade.js):
// · наклон в ход: идёт вбок — фигура скошена, верх впереди ног (у макушки на две точки, на опоре — на
//   три; против ветра мира, в вязком и на бегу — глубже); идёт к нам или от нас — голова ниже;
// · шаг — усилием: нога встала и увязла — тело навалилось и сидит низко, подол отстал на точку;
//   вытянул ногу — подол догнал, тело на миг поднялось; идёт к нам или от нас — вес с ноги на ногу;
// · пола по ветру: край подола с подветренной стороны отходит и треплется.
// Ноги стоят на своей точке земли: манера — выше, кадр и ход ровные.
// Рамка рисунка: x−6..x+20, y−10..y+24 (маска тени героя, main.js).
// ═══════════════════════════════════════
import { t } from '../core/time.js';
import { X } from '../render/context.js';
import { wind } from '../world/wind.js';
import { CUT, isCut, drawCut, backOf } from './wardrobe.js';
import { WADE } from '../world/wade.js';
import { STRIDE } from '../world/gait.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// поза кадра — общая для всех кроёв: ход, вид, вес, дыхание, ветер, оступился
export function pose(player) {
  // точка фигуры — по точке вниз; у своего героя её ставит кадр (render/camera.js settle → fx, fy):
  // та же точка, а под ?smooth — с долей точки (sx, sy), её рисунок получает сдвигом листа
  const ax = player.fx ?? Math.floor(player.x), ay = player.fy ?? Math.floor(player.y);
  const x = Math.floor(ax + 1e-6), y = Math.floor(ay + 1e-6);
  const sx = ax - x > 1e-6 ? ax - x : 0, sy = ay - y > 1e-6 ? ay - y : 0;
  const g = player.gait, red = !!(g && g.red);
  const w = wind.at(x + 6, y + 12), vx = player.vx || 0;
  // походка: у своего героя — из world/gait.js; у теней чужих и масок — по флагу хода и часам
  const amp = g ? g.amp : (player.moving ? 1 : 0);
  const phase = g ? g.phase : t * 0.042 / (1 + STRIDE * WADE);   // у теней чужих шаг тоже реже
  const fr = phase - Math.floor(phase), foot = Math.floor(phase) & 1 ? 1 : -1;
  const sit = g ? g.sitV : (player.sit || 0);
  // две плоскости: всё, что «на север», — спиной; прочее (и чужой старый клиент с E/W) — лицом
  const want = g ? g.view : (player.visor ? 'S' : sit > 0.5 ? (player.sitBack ? 'N' : 'S') : player.face);
  const back = backOf(want), view = back ? 'N' : 'S';
  const visorK = g ? g.visorK : (player.visor ? 1 : 0);
  const trip = g && g.trip, tp = trip ? trip.p : 0, kind = trip ? trip.kind : '';
  const feet = (!g || g.feet) && sit < 0.5 && kind !== 'pit';
  const walking = amp > 0.35 && !trip;
  // манера хода (world/wade.js): у теней чужих — вполсилы и только вбок (куда идут, они не говорят)
  const K = red ? 0 : WADE * (g ? 1 : 0.6);
  const lean = g ? g.lean || 0 : (player.moving ? 1 : 0);
  const ux = g ? g.ux || 0 : Math.sign(vx), uy = g ? g.uy || 0 : 0;
  const heavy = g && g.heavy ? 1 : 0, push = g ? g.push || 0 : 0, run = g ? g.run || 0 : 0;
  const stepK = amp > 0.3 && K > 0 && !trip;
  const plant = stepK && (fr < 0.26 || fr > 0.95);                 // нога встала и увязла: тело навалилось
  const pull = stepK && fr >= 0.26 && fr < 0.56;                   // вытягивает ногу: ещё низко
  // наклон в ход, точек у макушки: вбок — скосом (shear), к нам и от нас — голова ниже (bow)
  const tilt = K * lean * (2 + 0.7 * run + 0.6 * heavy + 1.3 * push + (plant ? 0.8 : 0));
  const shear = clamp(tilt * ux, -4, 4);
  const bow = Math.min(2, Math.round(tilt * Math.abs(uy) * 0.5));
  const lag = (plant || pull) && lean > 0.6 && Math.abs(ux) > 0.5 ? -Math.sign(ux) : 0;   // подол отстал, пока нога в земле
  const sway = plant && lean > 0.6 && Math.abs(uy) > 0.6 ? foot : 0;                        // к нам и от нас: вес на опорную ногу
  const sink = stepK && K >= 0.5 && (fr < 0.12 || fr > 0.97) ? 1 : 0;                       // миг опоры — ещё на точку ниже
  // вес на опоре (двойная опора — дольше), осел на остановке: верх на точку ниже; в вязком капюшон — на две
  const contact = K > 0 ? plant || pull : amp > 0.3 && !red && (fr < 0.3 || fr > 0.92);
  const dip = Math.max(contact ? 1 : 0, g && g.settle > 0.5 && !red ? 1 : 0);
  const dipH = contact && g && g.heavy && fr < 0.1 ? 1 : 0;
  // дыхание — в покое, стоя и сидя: у своего — с остановки (gait.calm), у теней — по часам; сперва плечи, потом голова
  const still = 1 - Math.min(1, amp * 2);
  const bt = g ? g.calm - 40 : t;
  const bs = !red && still > 0.5 && bt > 0 ? Math.sin(bt * Math.PI * 2 / 600) : 0;
  const bSh = bs > 0.15 ? 1 : 0, bHd = bs > 0.45 ? 1 : 0;
  const trail = clamp(g ? g.hem : w.x * 2.4 - vx * 0.7, -3, 3);
  const flick = (0.15 + w.s * 0.25 + 0.3 * (player.gust || 0) + 0.6 * tp) * (player.steady ? 0.35 : 1) * Math.sin(t * (0.45 + w.s * 0.3 + 0.4 * (player.gust || 0)) + Math.sin(t * 0.1) * 2);
  // пола по ветру: подол уходит под ветер и от хода (trail) — край отходит на точку; сильнее — треплется (на две и обратно)
  const ta = Math.abs(trail) * (K > 0 ? Math.min(1.5, 0.5 + K * 0.5) : 0);
  const flap = sit > 0.5 || trip ? 0 : ta > 1.05 ? 1 + (Math.sin(t * 0.19 + Math.sin(t * 0.043) * 3) > 0.25 ? 1 : 0) : ta > 0.5 ? 1 : 0;
  const flapSide = trail < 0 ? -1 : 1;
  return { x, y, sx, sy, g, red, w, vx, amp, phase, fr, foot, sit, view, back, visorK, trip, tp, kind, feet, walking,
    contact, dip, dipH, still, bSh, bHd, trail, run, flick, shear, bow, lag, sway, sink, flap, flapSide };
}

// крой: свой у фигуры (сохранён, надет в месте мира), иначе — основной
export const cutOf = player => (player && isCut(player.cut) ? player.cut : CUT);

export function drawPlayer(player) {
  const P = pose(player);
  if (!P.sx && !P.sy) { drawCut(player, P, cutOf(player)); return; }
  X.save(); X.translate(P.sx, P.sy);                             // доля точки (?smooth): рисунок целиком, на точках экрана
  drawCut(player, P, cutOf(player));
  X.restore();
}
