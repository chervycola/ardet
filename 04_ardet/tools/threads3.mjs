// ═══════════════════════════════════════
// КРАСНЫЕ НИТИ — proto3d/threads3.js: пути идей (atlas/paths.json) отрезками мира, от вещи к вещи. Видит их тот, кто съел хлеб со спорыньёй (proto3d/grainprint.js, проба ?eat=).
//   node tools/threads3.mjs            — собрать
//   node tools/threads3.mjs --check    — сверить, что собранное не отстало от мира и путей (это же делает проверка «спорынья · нити», test/grain.mjs)
// Ступень пути, которой в мире ещё нет, нить проходит мимо: от вещи — к следующей, что стоит. Конец — у подошвы вещи, где её ставит объём (сдвиг строки формы учтён), и на какой высоте
// там земля; у пути своя высота над землёй, чтобы сошедшиеся у одной вещи не слились в одну.
// ═══════════════════════════════════════
import { writeFileSync, readFileSync } from 'node:fs';
await import('../hunt/sheet/env.mjs');                                     // мир в node: место, память и холст — подставные
const W = await import('../proto3d/world.js'), PW = await import('../proto3d/pathways.js'), { BUILDS, SHIFT } = await import('../proto3d/models.js');
const ROWS = [BUILDS, PW.PATH_BUILDS]; for (const [f, n] of [['town', 'TOWN_BUILDS'], ['townfar', 'FAR_BUILDS'], ['townroad_a', 'ROAD_A'], ['townroad_b', 'ROAD_B'], ['field', 'FIELD_BUILDS'], ['field2', 'FIELD2_BUILDS'], ['field3', 'FIELD3_BUILDS'], ['field4', 'FIELD4_BUILDS'], ['ringthings', 'RING_BUILDS']]) ROWS.push((await import(`../proto3d/${f}.js`))[n]);
const OUT = new URL('../proto3d/threads3.js', import.meta.url), J = f => JSON.parse(readFileSync(new URL('../atlas/' + f, import.meta.url), 'utf8'));
export const LIFT = [14, 20];                                              // нить — на высоте груди и глаз: ниже — тонет в траве, выше — уходит в небо
// вещь без своей строки в мире — у хозяина: кость лежит у костра, буква — на камне храма, колесо — в раскопе (atlas/links.json host); ладони — в пещере под нилометром
const HOST = { 'U1:scale': 'nilometer', ...Object.fromEntries(J('links.json').things.filter(t => t.host).map(t => [t.id, t.host])) }, NUDGE = { path_tally: PW.TALLY.AT };
export const thing = id => W.locations.find(l => l.id === id || l.streetKey === id) || PW.PATH_THINGS.find(l => l.id === id) || null;
// подошва вещи на карте: [x, y] — там же, где её ставит объём (main.js sceneOf)
export function footAt(id) {
  const l = thing(id) || thing(HOST[id]); if (!l || !Number.isFinite(l.x)) return null;
  const row = ROWS.flat().find(b => b[0] === l.id || (l.streetKey && b[0] === l.streetKey)), sh = row ? row[3] : SHIFT[l.id] || [0, 0], n = NUDGE[id] || [0, 0];
  return [l.x + l.w / 2 + sh[0] + n[0], l.y + l.h + sh[1] + n[1]];
}
// [[путь, высота над землёй, [[вещь, x, y, земля], …]], …]
export function weave() {
  const P = J('paths.json').paths;
  return P.map((p, i) => {
    const L = []; for (const s of p.st) { const id = s.id || s.at, at = id && footAt(id); if (!at) continue; const [x, y] = at.map(v => Math.round(v * 10) / 10), was = L[L.length - 1]; if (was && Math.hypot(was[1] - x, was[2] - y) < 30) continue; L.push([id, x, y, Math.round(W.heightAt(x, y) * 10) / 10]); }
    return [p.id, Math.round((LIFT[0] + (LIFT[1] - LIFT[0]) * i / (P.length - 1)) * 10) / 10, L];
  });
}
const text = T => `// ═══════════════════════════════════════
// КРАСНЫЕ НИТИ — пути идей отрезками мира. Собрано tools/threads3.mjs из atlas/paths.json; руками не правится.
// [путь, высота нити над землёй, [[вещь, x, y, земля], …]]: нить идёт от вещи к следующей. x, y — карта мира, земля — W.heightAt.
// Рисует proto3d/grainprint.js (проба ?eat=).
// ═══════════════════════════════════════
export const THREADS = [
${T.map(([id, h, L]) => `  ['${id}', ${h}, [\n${L.map(q => `    ['${q[0]}', ${q.slice(1).join(', ')}],`).join('\n')}\n  ]],`).join('\n')}
];
`;
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const T = text(weave());
  if (process.argv.includes('--check')) { const same = readFileSync(OUT, 'utf8') === T; console.log(same ? 'нити — те же' : 'нити отстали от мира: node tools/threads3.mjs'); process.exit(same ? 0 : 1); }
  writeFileSync(OUT, T); for (const [id, h, L] of weave()) console.log(id.padEnd(7), h, L.map(q => q[0]).join(' → ')); process.exit(0);
}
