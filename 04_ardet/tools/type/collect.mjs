// Обойти все места с надписями (городок, развалины, кольца) и записать, что, чем и где написано: { said: [{ where, pen | face, text }], missing: [{ …, ch }], cost: { место: треугольники } }.
// Нужен набору (need.mjs) и проверкам (test/proto3d.mjs).
import { SAID } from '../../proto3d/ink.js';
export async function collectWriting() {
  await import('../../hunt/sheet/env.mjs');
  const flat0 = (u, v, n) => [u, v, n], at = f => import('../../proto3d/' + f + '.js'), { Mesh } = await at('mesh'), said = [], missing = [], cost = {}, fail = [];
  const run = (where, f) => { SAID.on = q => { said.push({ ...q, where }); for (const ch of q.miss) missing.push({ ...q, ch, where }); }; const m = new Mesh(); try { f(m); } catch (e) { fail.push([where, e.message]); } finally { SAID.on = null; } cost[where] = (cost[where] || 0) + m.i.length / 3; };
  const M = await at('models'), T = [M.BUILDS, (await at('town')).TOWN_BUILDS, (await at('townfar')).FAR_BUILDS, (await at('townroad_a')).ROAD_A, (await at('townroad_b')).ROAD_B, (await at('field')).FIELD_BUILDS, (await at('field2')).FIELD2_BUILDS, (await at('field3')).FIELD3_BUILDS, (await at('field4')).FIELD4_BUILDS], seen = new Set();
  for (const t of T) for (const [id, fn] of t) if (!seen.has(id)) { seen.add(id); run(id, m => fn(m, () => 0, {})); }
  for (const [id, fn] of (await at('skythings')).SKY_ROWS) run(id, m => fn(m, () => 0, {})); { const ST = await at('sky_town'); run('office:печать', m => ST.quenched(m, flat0, { x: 0, y: 0, w: 5, h: 1.5, rot: 0 })); }   // погода (sky_*.js): новые вещи и то, что появляется по ходу игры
  run('campfire', m => M.fireStatic(m, () => 0)); const WR = await at('wrecks'), FG = await at('figures'), WH = await at('wakehouse');
  run('train', m => WR.buildTrain(m)); run('dumpster', m => WR.buildDumpster(m, null)); run('folk_lostfound', m => FG.buildAnnex(m, 0, 2, 'thing')); if (WH.doorScratch) run('wake_house', m => WH.doorScratch(m, 14, 1));
  const R = await at('ruins'); for (const [id, fn] of R.RUIN_ROWS) run('ruin:' + id, m => fn(m, () => 0, {}));
  const E = await at('epochink'), flat = (u, v, n) => [u, v, n]; for (const [key, list] of Object.entries(E.EPOCH_INK)) for (const q of list) run('ink:' + key, m => (q.body ? q.body(m, (x, y, z) => [x, y, z], { seed: 1, k: 100, plan: (W, x, y) => [x / W * 100, -y / W * 100], soil: () => 0 }) : q.draw(m, flat, { lum: 0.3, seed: 1, w: q.w || 60, h: q.h || 10 })));
  // план местности: что вписывает карандаш — названия клеток, имена осмотренных мест, номера записок
  { const PL = await at('plan'), { nameOf } = await import('../../src/world/names.js'), { locations } = await import('../../src/world/locations.js'); for (const text of PL.planWords(locations.map(l => nameOf(l) || l.name || ''))) said.push({ where: 'план', face: PL.HAND_FACE, text, miss: [] }); }
  // записки городка: слова на вещах — целых, отвечающих и сгоревших (scraps_*.js)
  const SC = await at('scraps'), SG = await at('scrapgame'), near = id => ({ t: 1, d: 24, ex: 0, ey: 21, ez: 24, near: true, open: -1, got: 14, tagT: 9, ash: false, state: 0, age: 0, wind: 0.2, wx: 1, night: false, calm: true, ground: () => 0, mem: {}, text: SC.cardOf(id), seed: 3 });
  for (const [id] of SC.SCRAP_AT) for (const more of [{}, { open: 0.4 }, { ash: true, state: 2, age: 90 }]) run('note:' + id, m => SG.buildScrap(m, SC.SCRAPS[id], { ...near(id), ...more }));
  return { said, missing, cost, fail };
}
