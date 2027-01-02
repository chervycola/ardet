// ═══════════════════════════════════════
// МИР ДЛЯ ПРОБЫ В ОБЪЁМЕ — тот же мир, что собирает игра: те же модули, та же расстановка,
// те же рисунки и та же высота земли (world/relief.js). main.js здесь не запускается, поэтому
// сборка мира повторена дословно (как в стенде hunt/sheet/world.mjs); за тем, чтобы повтор
// не разошёлся с main.js, следит test/proto3d.mjs.
// Отсюда проба берёт: вещи вокруг точки (что стоит, где, чем рисуется), землю и свет.
// ═══════════════════════════════════════
import { desertHeight } from './dunes.js';
import { makeRoadbed } from './roadbed.js';
import { ringBed } from './path_sun.js';
import { lakeBed, unstone } from './road_p9_lake.js';
import { dukeBed } from './road_w9_bank.js';
import { turkBed } from './way3_turk_bed.js';
import { busBed } from './way3_stop_road.js';
import { wedBed } from './way3_wedding_bed.js';
import { fingerBed, layFinger } from './way3_finger_bed.js';
import { fiveBed } from './way3_five_bed.js';
import { liftRoad } from './way3_bought_bed.js';
import './shim.js';
import { setCtx } from '../src/render/context.js';
import * as D from '../src/world/disc.js';
import { locations, attachContent, archEnsembles } from '../src/world/locations.js';
import { looks } from '../src/content/looks.js';
import { dialogues } from '../src/content/dialogues.js';
import { buildHouse } from '../src/world/house.js';
import { prepareArchGround, drawArchGround, drawArchFoot, drawArchChar, archProps, archGroundRects } from '../src/render/archground.js';
import { buildArteries, riverCarve, onArtery, lines as arteryLines, surfaceOf } from '../src/world/arteries.js';
import { basinCores, propsIn, drawProp } from '../src/world/lake.js';
import { buildTown, flyover as townFly } from '../src/world/town.js';
import * as R from '../src/world/relief.js';
import { landCarve } from '../src/world/landforms.js';
import { buildArteryProps, arteryPropsIn, arteryProps } from '../src/render/arteryProps.js';
export * as landforms from '../src/world/landforms.js';                     // горы и каньоны — для плана местности (plan.js)
export { arteryProps };                                                    // линия неба целиком: места опор для форм (skyline.js)
import { buildFields } from '../src/world/fields.js';
import { buildLandmarks, landmarks, landmarkBoxes } from '../src/world/landmarks.js';
import { buildLandmarkProps, landmarkPropsIn } from '../src/render/landmarkProps.js';
import { buildFlora, floraIn } from '../src/world/flora.js';
import { fireSitesAvoid, fireSites, drawFireSite } from '../src/render/fireRing.js';
import { setTissueBlockers, buildTissue, tissueThingsIn } from '../src/render/ground.js';
import { buildFinds } from '../src/world/finds.js';
import { buildFindProps, findThingsIn } from '../src/render/findProps.js';
import { planEnsembles, buildEnsembles, ensembleRects } from '../src/world/ensembles.js';
import { buildEnsembleProps, ensembleThingsIn } from '../src/render/ensembleProps.js';
import { aftermathRects, buildAftermathLate, aftermathKeep } from '../src/world/aftermath.js';
import { buildAftermathProps, aftermathThingsIn } from '../src/render/aftermathProps.js';
import { drawArch } from '../src/render/archbake.js';
import { tapPaint } from '../src/sprites/arch/kit.js';      // набор построек называет планы, которые красит: по ним встаёт объём
import { drawStreetSign } from '../src/sprites/streetSign.js';
import * as LS from '../src/sprites/locations/index.js';
import { drawTree } from '../src/render/floraProps.js';
import { bridgePieces, townThingsIn } from '../src/render/townProps.js';
import { skyAt, shadowAt, DAY_LEN } from '../src/world/sky.js';
import { isBlocked } from '../src/world/physics.js';
import { lightOf } from '../src/render/lighting.js';
import { drawNPC_jester } from '../src/sprites/npcs/jester.js';
import { drawNPC_sol } from '../src/sprites/npcs/sol.js';
import { drawNPC_elder } from '../src/sprites/npcs/elder.js';
import { drawNPC_nocturnal } from '../src/sprites/npcs/nocturnal.js';
import { RESIDENTS, RESIDENT_PROPS } from '../src/world/folkResidents.js';
import { wind } from '../src/world/wind.js';                 // ветер — один на весь мир (игра): проба качает им деревья
import { STENCIL } from '../src/sprites/locations/canon.js';   // буквы трафарета на баке мусорки
import { HOUSE_STEP } from './wakehouse.js';
import { TOWN_BUILDS } from './town.js';
import { ZS } from './terrain.js';
import { layDoorTrail } from './doortrail.js';
import { bendTrails } from './townbend.js';

// фигуры у своих мест игра рисует своими рисовальщиками (main.js npcDrawFn)
const NPC_DRAW = { jester: drawNPC_jester, sol: drawNPC_sol, elder: drawNPC_elder, nocturnal: drawNPC_nocturnal };

const { setReliefFlats, setReliefCarve } = R;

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

// ступень у двери дома пробуждения прямоугольником мира [x0, y0, x1, y1] — и две тропы от неё, к костру и на запад (doortrail.js):
// в плоской игре их нет. Ложатся после сборки, поверх готового мира: ни одна вещь из-за них не сдвинулась
export const doorStep = (() => {
  const h = locations.find(l => l.id === 'wake_house'), row = TOWN_BUILDS.find(b => b[0] === 'wake_house');
  const k = row[2], x = h.x + h.w / 2 + row[3][0], y = h.y + h.h + row[3][1], [x0, x1, z0, z1] = HOUSE_STEP;
  return [x + x0 * k, y + z0 * k / ZS, x + x1 * k, y + z1 * k / ZS];
})();
export const doorTrails = layDoorTrail(arteryLines, doorStep);
export const bentTrails = bendTrails(arteryLines);                          // тропы мимо моста и жёлоба канцелярии: в объёме у вещей есть бока (townbend.js)
layFinger(arteryLines);                                                    // железная дорога шестого кольца: у равнинной дороги — по линейке, с дужкой вокруг пальца (way3_finger_bed.js)
liftRoad(arteryLines);                                                     // восточная дорога: кусок полотна снят и сложен на обочине (way3_bought.js)

export { D, R, locations, arteryLines, surfaceOf, onArtery, fireSites, skyAt, shadowAt, DAY_LEN, isBlocked, setCtx, wind, STENCIL };
// земля объёма: рельеф игры, за огнём на юге — барханы в меру объёма (dunes.js), под южной и северной дорогой — укатанное полотно (roadbed.js)
export const heightAt = fiveBed(fingerBed(wedBed(busBed(turkBed(dukeBed(lakeBed(unstone(ringBed(makeRoadbed((x, y) => desertHeight(x, y, R.heightAt(x, y))))))))))));   // и ровный круг под колеёй солнца (path_sun.js), и лёд озерца на равнине (road_p9_lake.js), и подсыпка под ступенями герцога (road_w9_bank.js)
// дорога стороны side внутри кольца n: её середина (по ходу) и точки; дороги в кольце нет — null. roadGap — сколько от точки до дороги стороны
const MIDS = new Map(), roadOf = side => arteryLines.find(l => l.id === 'road:' + side);
export function ringMid(side, n) {
  const key = side + n; if (MIDS.has(key)) return MIDS.get(key);
  const line = roadOf(side), P = line ? line.pts.filter(p => D.ringAt(p.x, p.y) === n) : []; let out = null;
  if (P.length > 1) { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y)); const L = s[s.length - 1], i = s.findIndex(v => v >= L / 2); out = { x: P[i].x, y: P[i].y, len: L, ends: [P[0], P[P.length - 1]] }; }
  MIDS.set(key, out); return out;
}
export function roadGap(side, x, y) { const l = roadOf(side); let m = Infinity; if (l) for (const p of l.pts) m = Math.min(m, Math.hypot(p.x - x, p.y - y)); return m; }
// главные постройки колец — теми же записями, что у thingsIn: в сцене они стоят всегда, как бы далеко ни был странник (main.js; прогоны UX 21.12, Г8)
let grand = null; const thingOf = l => { const x = l.x + l.w / 2, y = l.y + l.h; return thingsIn(x - 1, y - 1, x + 1, y + 1).filter(T => T.loc === l && T.kind === 'место'); };
export const grandThings = () => (grand ||= locations.filter(l => l.archLandmark && Number.isFinite(l.x)).flatMap(thingOf));
// и прочее высокое: постройка, что хоть с одной точки дороги стороны side в кольце n поднимается над горизонтом выше HIGH градусов (в объёме она в 2,4 раза крупнее рисунка), стоит в сцене этого кольца, как бы далеко вбок ни была.
// Ящик вещей вытянут вдоль дороги, и высокое сбоку то входило в него, то нет: «огурец» и стеклянная башня на западе стояли в кольцах 6 и 8, а в своём девятом пропадали (проверка 30.12)
export const HIGH = 7; const HIGHS = new Map();
export function highThings(side, n) {
  const key = side + n; if (HIGHS.has(key)) return HIGHS.get(key); const line = roadOf(side), P = line ? line.pts.filter(p => D.ringAt(p.x, p.y) === n) : [], t = Math.tan(HIGH * Math.PI / 180);
  const out = locations.filter(l => l.archDraw && Number.isFinite(l.x) && P.some(p => l.h * 2.4 > t * Math.hypot(p.x - l.archX, p.y - l.archGy))).flatMap(thingOf); HIGHS.set(key, out); return out;
}
export const townFlyover = () => townFly;                    // линия эстакады городка (за «Обрушенным мостом»): { pts: [{ x, y, s, ok }] }
export const treesIn = (x0, y0, x1, y1) => floraIn(x0, y0, x1, y1);   // деревья игры: { sp, x, gy, v, snow }

// лежит на земле (в игре рисуется под всеми): в объёме — пятном на земле, а не карточкой
const GROUND = new Set(['riverbed', 'crater', 'lake', 'pit', 'nocturnal', 'trap_puddle', 'lake_pier_east', 'lake_pier_west', 'lake_pier_isle', 'lake_spring']);

// планы постройки эпохи (шаги набора — src/sprites/arch/kit.js): постройка рисуется всухую, мимо запечённого холста игры
// (render/archbake.js рисует её один раз на вид), и набор называет каждый план и его место. X0, Y0 — угол плана в точках мира.
// По ним встаёт объём (proto3d/archvol.js). Игра этого не зовёт
let dryCtx = null;
export function archPlans(loc, step = 0) {
  if (!loc || !loc.archDraw) return [];
  if (!dryCtx) { const cv = document.createElement('canvas'); cv.width = cv.height = 2; dryCtx = cv.getContext('2d'); }
  const got = [];
  tapPaint((c, X0, Y0, P) => { if (c && c.__grand === true) return; if (P && P.log) got.push({ X0, Y0, w: P.w, h: P.h, log: P.log }); });
  try { loc.archDraw(dryCtx, loc.archX, loc.archGy, step); } catch (e) { got.length = 0; } finally { tapPaint(null); }
  return got;
}

// место — как drawLocationPlain() в main.js (и drawLoc стенда)
function drawLoc(ctx, loc, step) {
  if (loc.archDraw) {
    if (loc.archFlip) loc.archDraw(ctx, loc.archX, loc.archGy, step);
    else drawArch(ctx, loc, step, false);
    drawArchChar(ctx, loc); drawArchFoot(ctx, loc);
    return;
  }
  if (loc.streetForm) { drawStreetSign(ctx, loc); return; }
  if (loc.drawSelf) { loc.drawSelf(ctx, loc, step); return; }
  if (NPC_DRAW[loc.npc]) { NPC_DRAW[loc.npc](loc.x, loc.y); return; }
  const fn = LS['draw_' + loc.id];
  if (fn) fn(loc.x, loc.y);
}

// Вещи в прямоугольнике мира. У каждой: рамка рисунка (x0, y0, w, h — с запасом), точка опоры
// (ax — середина, gy — линия земли), чем рисуется, лежит ли на земле; у мест — имя и слова осмотра.
export function thingsIn(x0, y0, x1, y1, step = 0) {
  const out = [];
  const inb = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for (const loc of locations) {
    if (!Number.isFinite(loc.x) || !inb(loc.x + loc.w / 2, loc.y + loc.h)) continue;
    out.push({
      kind: 'место', id: loc.id, name: loc.name || '', look: loc.look || '', loc,
      x0: loc.x - 32, y0: loc.y - 64, w: loc.w + 64, h: loc.h + (NPC_DRAW[loc.npc] ? 84 : 72),
      ax: loc.archDraw ? loc.archX : loc.x + loc.w / 2, gy: loc.archDraw ? loc.archGy : loc.npc === 'jester' ? loc.y + 46 : loc.y + loc.h,
      flat: GROUND.has(loc.id), arch: !!loc.archDraw, big: loc.w * loc.h,
      light: loc.light ? lightOf(loc) : null,
      draw: ctx => drawLoc(ctx, loc, step),
      // постройка — тело (render/archbake.js, bodyOnly) и то, что ложится поверх: живой слой, копоть у огня, подошва; вместе — тот же
      // рисунок, что draw. Лист по часу (proto3d/sheet.js) держит тело готовым (лампы тела днём гаснут) и при смене часа кладёт на него поверх
      body: loc.archDraw ? ctx => drawArch(ctx, loc, step, true) : null,
      over: loc.archDraw ? ctx => { if (loc.archDraw.live) loc.archDraw.live(ctx, loc.archX, loc.archGy, step); drawArchChar(ctx, loc); drawArchFoot(ctx, loc); } : null,
    });
    // житель: его вещь — ещё и отдельным рисунком, без фигуры (в объёме фигура встаёт формой, вещь — неподвижным рисунком в толщину)
    const RS = loc.npc ? RESIDENTS.find(r => r.id === loc.npc) : null;
    if (RS && RS.fig && RESIDENT_PROPS[RS.id]) out.push({
      kind: 'вещь жителя', id: loc.id + ':вещь', of: loc.id, name: '', look: '', loc, flat: false,
      x0: loc.x - 32, y0: loc.y - 64, w: loc.w + 64, h: loc.h + 72, ax: loc.x + loc.w / 2, gy: loc.y + loc.h, big: loc.w * loc.h,
      draw: ctx => { const gy = loc.y + loc.h; RESIDENT_PROPS[RS.id](ctx, loc, gy, step); if (RS.over) RS.over(ctx, loc, gy, step); },
    });
  }
  // id — у вещей, которые его носят (следы «после четырёх» am_*): по нему повторный осмотр объёма и записка в канцелярию
  const prop = (p, kind, mx = 6, up = 6) => out.push({
    kind, id: p.id || undefined, name: p.name || p.kind || '', look: p.look || '', flat: !!p.flat,
    x0: p.x - p.w / 2 - mx, y0: p.gy - p.h - up, w: p.w + mx * 2, h: p.h + up + 6, ax: p.x, gy: p.gy, big: p.w * p.h,
    draw: ctx => p.draw(ctx), src: p,
  });
  for (const p of archProps) if (inb(p.x, p.gy)) prop(p, 'утварь');
  for (const p of arteryPropsIn(x0, y0, x1, y1)) prop(p, 'линия неба', 4, 4);
  for (const p of landmarkPropsIn(x0, y0, x1, y1, step)) prop(p, 'примета', 8, 24);
  for (const p of tissueThingsIn(x0, y0, x1, y1)) prop(p, 'ткань');
  for (const p of findThingsIn(x0, y0, x1, y1)) prop(p, 'находка');
  for (const p of ensembleThingsIn(x0, y0, x1, y1)) prop(p, 'ансамбль');
  for (const p of aftermathThingsIn(x0, y0, x1, y1)) if (p.id !== 'am_beard') prop(p, 'после четырёх', 8, 10);      // борода стоит формой (way3_beard.js)
  for (const p of townThingsIn(x0, y0, x1, y1)) prop(p, 'квартал');
  for (const p of bridgePieces()) if (inb(p.x, p.gy)) prop(p, 'мост');
  for (const p of propsIn(x0, y0, x1, y1)) out.push({
    kind: 'озеро', name: p.kind || '', look: '', flat: false,
    x0: p.x - 30, y0: p.gy - 60, w: 60, h: 66, ax: p.x, gy: p.gy, big: 100, draw: ctx => drawProp(ctx, p, step),
  });
  for (const tr of floraIn(x0, y0, x1, y1)) out.push({
    kind: 'дерево', name: tr.sp || '', look: '', flat: false, tree: tr,
    x0: tr.x - 22, y0: tr.gy - 50, w: 44, h: 54, ax: tr.x, gy: tr.gy, big: 400, draw: ctx => drawTree(ctx, tr, step),
  });
  return out;
}

// дворы построек — рисунком на земле (игра печёт по одному двору за кадр: здесь — пока не испекутся)
export function drawYards(ctx, x0, y0, w, h) {
  const scratch = document.createElement('canvas'); scratch.width = 2; scratch.height = 2;
  const sx = scratch.getContext('2d');
  for (let i = 0; i < 24; i++) drawArchGround(sx, x0, y0, w, h);
  drawArchGround(ctx, x0, y0, w, h);
}

// костёр кольца огня — рисунком (ближние) и точкой (дальние)
export const drawFire = (ctx, f, step) => drawFireSite(ctx, f, step);

// свет мест: костёр, окна, огни (world/locations.js light) — для света в объёме
export function lightsOf(list) {
  return list.filter(T => T.light).map(T => ({ ...T.light, id: T.id }));
}
