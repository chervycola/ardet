// МИР ДЛЯ СТЕНДА — тот же мир, что собирает игра, и те же рисунки, без браузера.
// main.js вне браузера не запустить, поэтому сборка мира повторена здесь дословно; за тем,
// чтобы повтор не разошёлся с main.js, следит тест («стенд собирает мир, как main.js»,
// test/systems.mjs). Рисуется неподвижное: земля штрихом, дворы, места, постройки, деревья,
// приметы, ткань, утварь. Чего здесь нет: света, теней, погоды, печати, тихой тени вещей
// (глубина II) и всего, что зависит от странника.
import { imp } from './env.mjs';
import { makeCanvas } from './raster.mjs';

const { setCtx } = await imp('render/context.js');
const D = await imp('world/disc.js');
const { locations, attachContent, archEnsembles } = await imp('world/locations.js');
const { looks } = await imp('content/looks.js');
const { dialogues } = await imp('content/dialogues.js');
const { buildHouse } = await imp('world/house.js');
const { prepareArchGround, drawArchGround, drawArchFoot, drawArchChar, archProps, archGroundRects } = await imp('render/archground.js');
const A = await imp('world/arteries.js');
const { buildArteries, riverCarve, onArtery, lines: arteryLines } = A;
const { basinCores, propsIn, drawProp } = await imp('world/lake.js');
const { buildTown } = await imp('world/town.js');
const R = await imp('world/relief.js');
const { setReliefFlats, setReliefCarve } = R;
const { landCarve } = await imp('world/landforms.js');
const { buildArteryProps, arteryPropsIn } = await imp('render/arteryProps.js');
const FD = await imp('world/fields.js');
const { buildFields } = FD;
const LM = await imp('world/landmarks.js');
const { buildLandmarks, landmarks, landmarkBoxes } = LM;
const { buildLandmarkProps, landmarkPropsIn } = await imp('render/landmarkProps.js');
const F = await imp('world/flora.js');
const { buildFlora, floraIn } = F;
const { fireSitesAvoid, fireSitesInView, drawFireSite } = await imp('render/fireRing.js');
const GR = await imp('render/ground.js');
const { setTissueBlockers, buildTissue, tissueThingsIn } = GR;
const FI = await imp('world/finds.js');
const { buildFinds } = FI;
const { buildFindProps, findThingsIn } = await imp('render/findProps.js');
const EN = await imp('world/ensembles.js');
const { planEnsembles, buildEnsembles, ensembleRects } = EN;
const { buildEnsembleProps, ensembleThingsIn } = await imp('render/ensembleProps.js');
const AMW = await imp('world/aftermath.js');
const { aftermathRects, buildAftermathLate, aftermathKeep } = AMW;
const { buildAftermathProps, aftermathThingsIn } = await imp('render/aftermathProps.js');
const { drawArch } = await imp('render/archbake.js');
const { drawStreetSign } = await imp('sprites/streetSign.js');
const LS = await imp('sprites/locations/index.js');
const { drawTree } = await imp('render/floraProps.js');
const { bridgePieces, townThingsIn } = await imp('render/townProps.js');
const { drawEtchedGround, TILE } = await imp('render/etch.js');
const { skyAt, shadowAt } = await imp('world/sky.js');
const { pressAt } = await imp('render/pen.js');

// >>> сборка мира: дословно main.js (INIT), кроме двух строк хода — setTerrainBlock и setCapOff
attachContent(looks, dialogues);
buildHouse(locations);
prepareArchGround(archEnsembles, locations);
const grounded = locations.filter(l => !l.overTrail);
buildArteries([
  ...grounded.map(l => ({ x0: l.x - 4, y0: l.y - 12, x1: l.x + l.w + 4, y1: l.y + l.h + 6 })),
  ...archGroundRects(),
  ...archProps.map(p => ({ x0: p.x - p.w / 2 - 2, y0: p.gy - 8, x1: p.x + p.w / 2 + 2, y1: p.gy + 3 })),
  ...aftermathRects(),
  ...basinCores(),
], [...grounded, ...archProps.filter(p => p.name && !p.wet).map(p => ({ x: p.x - p.w / 2, y: p.gy - p.h, w: p.w, h: p.h }))]
  .map(l => ({ x0: l.x + 1, x1: l.x + l.w - 1, y: l.y + l.h })));
buildAftermathLate(locations, (arteryLines.find(l => l.id === 'road:plain') || { pts: [] }).pts, onArtery, [...archGroundRects(), ...archProps.map(p => ({ x0: p.x - p.w / 2 - 2, y0: p.gy - p.h, x1: p.x + p.w / 2 + 2, y1: p.gy + 3 }))]);
buildTown();
setReliefCarve((x, y) => riverCarve(x, y) + landCarve(x, y));
setReliefFlats(archGroundRects());
buildArteryProps();
planEnsembles();
buildFields(archGroundRects(), [...ensembleRects(), ...aftermathKeep()]);
buildLandmarks(); buildLandmarkProps();
buildFlora([...landmarkBoxes(), ...aftermathRects(), ...locations.map(l => ({ x0: l.x - 10, y0: l.y - 8, x1: l.x + l.w + 10, y1: l.y + l.h + 10 }))],
  landmarks.filter(l => l.kind === 'oasis'));
fireSitesAvoid((x, y) => onArtery(x, y, 18));
buildEnsembles(archProps); buildEnsembleProps();
setTissueBlockers([
  ...locations.map(l => ({ x0: l.x - 4, y0: l.y - 20, x1: l.x + l.w + 4, y1: l.y + l.h + 6 })),
  ...archGroundRects(),
  ...ensembleRects(),
  ...aftermathRects(),
]);
buildAftermathProps();
buildTissue(archProps.filter(p => p.name));
buildFinds(); buildFindProps();
// <<< сборка мира

export { D, A, R, F, FD, LM, GR, FI, EN, AMW, locations, archEnsembles, archProps, landmarks };
export const RINGS = D.RINGS, WORLD_W = D.WORLD_W, WORLD_H = D.WORLD_H;

// свет земли штрихом — как groundLight() в main.js, для заданной доли суток
export function lightAt(phase) {
  const sk = skyAt(phase), sh = shadowAt(phase);
  let day = 0;
  if (sk.sun) { const e = sk.sun.elev, k = Math.min(1, e / 0.12); day = k * k * (3 - 2 * k) * (1.25 - 0.55 * e); }
  return { ang: Math.atan2(-sh.dy * 2, -sh.dx), day, night: sk.moon, press: pressAt(phase) };
}

// земля: плитки пекутся по две за вызов (render/etch.js) и держатся девяносто — рисую кусками, пока кусок не готов
function ground(ctx, x0, y0, w, h, light) {
  const CW = 512, CH = 384;
  for (let cy = 0; cy < h; cy += CH) for (let cx = 0; cx < w; cx += CW) {
    const cw = Math.min(CW, w - cx), ch = Math.min(CH, h - cy), tmp = makeCanvas(cw, ch), g = tmp.getContext('2d');
    const nx = Math.floor((x0 + cx + cw - 1) / TILE) - Math.floor((x0 + cx) / TILE) + 1, ny = Math.floor((y0 + cy + ch - 1) / TILE) - Math.floor((y0 + cy) / TILE) + 1;
    for (let k = 0; k <= Math.ceil(nx * ny / 2); k++) drawEtchedGround(g, x0 + cx, y0 + cy, cw, ch, light);
    ctx.drawImage(tmp, cx, cy);
  }
}

// глубина места — как depthOf() в main.js
const GROUND = new Set(['riverbed', 'crater', 'lake', 'pit', 'nocturnal', 'billboard', 'trap_puddle', 'lake_pier_east', 'lake_pier_west', 'lake_pier_isle', 'lake_spring']);
const INSIDE = { elder_home: 'tent' };
function depthOf(loc) {
  if (GROUND.has(loc.id)) return loc.y - 1e6;
  const h = INSIDE[loc.id] && locations.find(l => l.id === INSIDE[loc.id]);
  if (h) return Math.max(loc.y + loc.h, h.y + h.h + 0.25);
  return loc.y + loc.h;
}
// место — как drawLocationPlain() в main.js, без тихой тени, описи и жизни у странника
function drawLoc(ctx, loc, step) {
  if (loc.archDraw) {
    if (loc.archFlip) loc.archDraw(ctx, loc.archX, loc.archGy, step);       // зеркало растровому холсту не по силам
    else drawArch(ctx, loc, step, false);
    drawArchChar(ctx, loc); drawArchFoot(ctx, loc);
    return;
  }
  if (loc.streetForm) { drawStreetSign(ctx, loc); return; }
  if (loc.drawSelf) { loc.drawSelf(ctx, loc, step); return; }
  const fn = LS['draw_' + loc.id];
  if (fn) fn(loc.x, loc.y);
}

export const errors = new Map();                 // что не нарисовалось и почему (вид → первое сообщение)
const fail = (what, e) => { if (!errors.has(what)) errors.set(what, String(e && e.message || e).split('\n')[0]); };

// кусок мира (x0, y0) размером с холст, 1:1; opt: { phase — доля суток, ground: false — без земли, step }
export function drawWorld(cv, x0, y0, opt = {}) {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height, step = opt.step || 0;
  if (opt.ground !== false) ground(ctx, x0, y0, w, h, lightAt(opt.phase ?? 0.62));
  const vis = (x, y, ww, hh) => x + ww > x0 && x < x0 + w && y + hh > y0 && y < y0 + h;
  ctx.save(); ctx.translate(-x0, -y0); setCtx(ctx);
  // игра запекает по одному двору за кадр, а стенд рисует кадр один раз: дворы в виду запекаю
  // заранее на черновом холсте, иначе на листе была бы земля только первого из них
  try {
    const scratch = document.createElement('canvas'); scratch.width = 2; scratch.height = 2;
    const sx = scratch.getContext('2d');
    for (let i = 0; i < 24; i++) drawArchGround(sx, x0, y0, w, h);
    drawArchGround(ctx, x0, y0, w, h);
  } catch (e) { fail('дворы', e); }
  const list = [];
  for (const loc of locations) if (Number.isFinite(loc.x) && vis(loc.x - 32, loc.y - 64, loc.w + 64, loc.h + 72)) list.push({ k: depthOf(loc), loc });
  for (const p of archProps) if (vis(p.x - p.w / 2 - 2, p.gy - p.h, p.w + 4, p.h + 2)) list.push({ k: p.gy, prop: p, what: 'утварь ' + p.name });
  for (const p of arteryPropsIn(x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 80)) list.push({ k: p.gy, prop: p, what: 'линия неба' });
  for (const tr of floraIn(x0 - 18, y0 - 4, x0 + w + 18, y0 + h + 46)) list.push({ k: tr.gy, tree: tr });
  for (const p of landmarkPropsIn(x0 - 20, y0 - 4, x0 + w + 20, y0 + h + 40, step)) list.push({ k: p.gy, prop: p, what: 'примета ' + p.kind });
  for (const T of tissueThingsIn(x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 40)) list.push({ k: T.gy, prop: T, what: 'ткань ' + T.name });
  for (const T of findThingsIn(x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 60)) list.push({ k: T.flat ? T.gy - 1e6 : T.gy, prop: T, what: 'находка ' + T.name });
  for (const T of ensembleThingsIn(x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 60)) list.push({ k: T.flat ? T.gy - 1e6 : T.gy, prop: T, what: 'ансамбль ' + T.name });
  for (const T of aftermathThingsIn(x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 60)) list.push({ k: T.flat ? T.gy - 1e6 : T.gy, prop: T, what: 'после четырёх ' + T.name });
  for (const T of townThingsIn(x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 40)) list.push({ k: T.gy, prop: T, what: 'квартал ' + T.name });
  for (const p of bridgePieces()) if (vis(p.x - p.w / 2, p.gy - p.h, p.w, p.h + 4)) list.push({ k: p.gy, prop: p, what: 'мост' });
  for (const f of fireSitesInView(x0, y0, w, h)) list.push({ k: f.y, fire: f });
  for (const p of propsIn(x0, y0, x0 + w, y0 + h)) list.push({ k: p.gy, prop: { draw: c => drawProp(c, p, step) }, what: 'озеро' });
  list.sort((p, q) => p.k - q.k);
  for (const it of list) {
    try {
      if (it.fire) drawFireSite(ctx, it.fire, step);
      else if (it.tree) drawTree(ctx, it.tree, step);
      else if (it.prop) it.prop.draw(ctx);
      else drawLoc(ctx, it.loc, step);
    } catch (e) { fail(it.loc ? 'место ' + (it.loc.id || it.loc.name) : it.tree ? 'дерево ' + it.tree.sp : it.what || 'вещь', e); }
  }
  ctx.restore();
  return list.length;
}

// клетка «кольцо × сторона» — как её видит игра: кольцо точки и сторона по рваному шву
export const ringAt = (x, y) => D.ringAt(x, y);
export const sideAt = (x, y) => R.sideAt(x, y);
