#!/usr/bin/env node
// ЗАМЕР РАССТАНОВКИ — цифры к плану мира: сколько чего стоит и как оно легло по кадрам.
//   node hunt/sheet/measure.mjs              таблицы: всего, по кольцам, по сторонам, ансамбли, расстояния
//   node hunt/sheet/measure.mjs --sheet      ещё и схема диска 1:6 — кадры по густоте (hunt-runs/sheet/density.png)
//   node hunt/sheet/measure.mjs --json       то же числами (для сравнения «до» и «после»)
// Кадр — 640×360, сетка кадров от угла мира; кадр считается кольцу, в котором его середина.
// Заметное — постройка, место (табличка, вещь мира) или примета; «с меню» — постройки и места
// (то, к чему подходят: мерка weave/SCALE.md §5); ткань поля, утварь дворов, деревья и находки
// считаются отдельно.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imp } from './env.mjs';
import { makeCanvas, savePNG } from './raster.mjs';
import { drawText, textWidth } from './font.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2), has = k => argv.includes(k);
const W = await import('./world.mjs');
const { SEGMENTS } = await imp('content/ulitsa_db.js');
const { D, A, F, GR, FI, locations, landmarks, archEnsembles, archProps } = W;
const FW = 640, FH = 360, SIDES = ['north', 'plain', 'east', 'south', 'west'];
const SIDE_RU = { north: 'север', plain: 'равнина', east: 'восток', south: 'юг', west: 'запад' };

const inRings = (x, y) => { const n = W.ringAt(x, y); return n >= 1 && n <= W.RINGS ? n : 0; };
const builds = locations.filter(l => l.archDraw).map(l => ({ x: l.archX, y: l.archGy, w: l.w, h: l.h, dom: !!l.archLandmark, side: l.archSide, ring: l.archRing, ens: l.archEns, name: l.name || l.id }));
const places = locations.filter(l => !l.archDraw && Number.isFinite(l.x)).map(l => ({ x: l.x + (l.w || 0) / 2, y: l.y + (l.h || 0) })).filter(p => inRings(p.x, p.y));
const marks = landmarks.map(l => ({ x: l.x, y: l.gy, kind: l.kind }));
const tissue = GR.tissueIn(0, 0, W.WORLD_W, W.WORLD_H).map(it => ({ x: it.thing.x, y: it.wy }));
const trees = F.flora.map(t => ({ x: t.x, y: t.gy })).filter(p => inRings(p.x, p.y));
const finds = FI.finds.map(f => ({ x: f.x, y: f.gy }));

// ── кадры ──
const frames = new Map();
const key = (x, y) => Math.floor(x / FW) + ':' + Math.floor(y / FH);
for (let j = 0; j * FH < W.WORLD_H; j++) for (let i = 0; i * FW < W.WORLD_W; i++) {
  const cx = i * FW + FW / 2, cy = j * FH + FH / 2, ring = inRings(cx, cy);
  if (ring) frames.set(i + ':' + j, { i, j, ring, side: W.sideAt(cx, cy), b: 0, p: 0, l: 0, t: 0, tr: 0, f: 0 });
}
const tally = (list, k) => { for (const o of list) { const fr = frames.get(key(o.x, o.y)); if (fr) fr[k]++; } };
tally(builds, 'b'); tally(places, 'p'); tally(marks, 'l'); tally(tissue, 't'); tally(trees, 'tr'); tally(finds, 'f');
const all = [...frames.values()];
for (const fr of all) fr.n = fr.b + fr.p + fr.l;

const mean = (a, f) => a.length ? a.reduce((s, o) => s + f(o), 0) / a.length : 0;
const share = (a, f) => a.length ? a.filter(f).length / a.length : 0;
const med = a => { const s = [...a].sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };
const quart = (a, q) => { const s = [...a].sort((p, r) => p - r); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };
const row = a => ({ frames: a.length, notable: +mean(a, o => o.n).toFixed(2), menu: +mean(a, o => o.b + o.p).toFixed(2), builds: +mean(a, o => o.b).toFixed(2), withBuild: +share(a, o => o.b > 0).toFixed(2),
  empty: +share(a, o => o.n === 0).toFixed(2), single: +share(a, o => o.n === 1).toFixed(2), tissue: +mean(a, o => o.t).toFixed(2), trees: +mean(a, o => o.tr).toFixed(1) });

// ── расстояния ──
const main = A.lines.filter(l => (l.kind === 'road' && /^road:(south|north|east|west|plain)$/.test(l.id)) || (l.kind === 'arc' && !/town/.test(l.id)));
const toLine = (L, x, y) => { let d = Infinity; for (const p of L.pts) { const v = Math.hypot(p.x - x, p.y - y); if (v < d) d = v; } return d; };
const nearRoad = builds.map(b => Math.min(...main.map(L => toLine(L, b.x, b.y))));
const ownRoad = builds.map(b => { const L = main.find(l => l.id === 'road:' + b.side); return L ? toLine(L, b.x, b.y) : NaN; }).filter(Number.isFinite);
const nearBuild = builds.map(b => Math.min(...builds.filter(o => o !== b).map(o => Math.hypot(o.x - b.x, o.y - b.y))));
const placeRoad = places.map(p => Math.min(...main.map(L => toLine(L, p.x, p.y))));
// как собрано: в скольких кадрах стоит половина всего заметного (ровная сыпь — около половины кадров)
const byN = [...all].sort((p, q) => q.n - p.n), sumN = byN.reduce((s, o) => s + o.n, 0);
let acc = 0, halfIn = 0;
for (const o of byN) { if (acc >= sumN / 2) break; acc += o.n; halfIn++; }
const ensSizes = {};
for (const e of archEnsembles) ensSizes[e.members.length] = (ensSizes[e.members.length] || 0) + 1;

const out = {
  total: { builds: builds.length, dominants: builds.filter(b => b.dom).length, places: places.length, landmarks: marks.length, tissue: tissue.length,
    yard: archProps.length, trees: trees.length, finds: finds.length, frames: all.length },
  frames: row(all),
  byRing: Object.fromEntries(Array.from({ length: W.RINGS }, (_, k) => [k + 1, row(all.filter(o => o.ring === k + 1))])),
  bySide: Object.fromEntries(SIDES.map(s => [s, row(all.filter(o => o.side === s))])),
  ensembles: ensSizes,
  dist: { nearRoadMed: Math.round(med(nearRoad)), nearRoadQ1: Math.round(quart(nearRoad, 0.25)), nearRoadQ3: Math.round(quart(nearRoad, 0.75)),
    within200: +share(nearRoad, d => d <= 200).toFixed(2), ownRoadMed: Math.round(med(ownRoad)), nearBuildMed: Math.round(med(nearBuild)), nearBuildQ1: Math.round(quart(nearBuild, 0.25)),
    placeRoadMed: Math.round(med(placeRoad)), placeWithin120: +share(placeRoad, d => d <= 120).toFixed(2), halfIn: +(halfIn / all.length).toFixed(2) },
};

if (has('--json')) console.log(JSON.stringify(out, null, 1));
else {
  const T = out.total, pc = v => String(Math.round(v * 100)).padStart(3) + '%';
  console.log(`всего: построек ${T.builds} (доминант ${T.dominants}), мест ${T.places}, примет ${T.landmarks}, вещей ткани ${T.tissue}, утвари дворов ${T.yard}, деревьев ${T.trees}, находок ${T.finds}`);
  console.log(`кадров колец ${T.frames}: с постройкой ${pc(out.frames.withBuild)}, без заметного ${pc(out.frames.empty)}, с одним ${pc(out.frames.single)}; заметного на кадр ${out.frames.notable}`);
  const line = (name, r) => console.log(`  ${name.padEnd(22)} кадров ${String(r.frames).padStart(3)} · заметного ${r.notable.toFixed(2)} · с меню ${r.menu.toFixed(2)} · построек ${r.builds.toFixed(2)} · пустых ${pc(r.empty)} · ткани ${r.tissue.toFixed(2)} · деревьев ${r.trees.toFixed(1)}`);
  console.log('по кольцам (на кадр):');
  for (let n = 1; n <= W.RINGS; n++) line(`${n} ${SEGMENTS[n - 1].name}`, out.byRing[n]);
  console.log('по сторонам (на кадр):');
  for (const s of SIDES) line(SIDE_RU[s], out.bySide[s]);
  console.log('ансамбли по числу построек: ' + Object.entries(ensSizes).map(([k, v]) => `${k} — ${v}`).join(', ') + ` (всего ${archEnsembles.length})`);
  const d = out.dist;
  console.log(`постройка → ближайшая дорога или дуга: медиана ${d.nearRoadMed} (четверти ${d.nearRoadQ1} … ${d.nearRoadQ3}), ближе 200 — ${pc(d.within200)}; → дорога своей стороны: медиана ${d.ownRoadMed}`);
  console.log(`постройка → ближайшая постройка: медиана ${d.nearBuildMed}, четверть — ближе ${d.nearBuildQ1}`);
  console.log(`место → ближайшая дорога или дуга: медиана ${d.placeRoadMed}, ближе 120 — ${pc(d.placeWithin120)}; половина всего заметного стоит в ${pc(d.halfIn)} кадров`);
}

if (has('--sheet')) {
  const k = 6, cv = makeCanvas(Math.ceil(W.WORLD_W / k), Math.ceil(W.WORLD_H / k)), g = cv.getContext('2d');
  const NIGHT = '#0D0B0A', BONE = '#D9CFB8', ASH = '#8A8D8F', CIN = '#C23B2B', CANDLE = '#E28A3A', MGLA = '#3D4A3A';
  g.fillStyle = NIGHT; g.fillRect(0, 0, cv.width, cv.height);
  const S = 24;                                                         // кольца — два тона через одно
  for (let y = 0; y < W.WORLD_H; y += S) for (let x = 0; x < W.WORLD_W; x += S) {
    const n = inRings(x + S / 2, y + S / 2);
    if (n) { g.fillStyle = n % 2 ? '#1b1814' : '#231f1a'; g.fillRect(x / k, y / k, S / k, S / k); }
  }
  for (const fr of all) {                                               // кадр: чем больше заметного, тем светлее
    const x = Math.round(fr.i * FW / k), y = Math.round(fr.j * FH / k), w = Math.round(FW / k), h = Math.round(FH / k);
    if (fr.n) { g.fillStyle = `rgba(217,207,184,${Math.min(0.42, 0.07 * fr.n)})`; g.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(138,141,143,0.16)'; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);
    if (fr.n) drawText(g, String(fr.n), x + 3, y + 3, fr.n >= 4 ? BONE : ASH);
  }
  for (const L of A.lines) {
    if (L.kind === 'sky' || /town/.test(L.id) || /^road:q-/.test(L.id)) continue;
    g.fillStyle = L.kind === 'river' ? '#4f6a6a' : L.kind === 'arc' ? '#6e6a60' : ASH;
    for (const p of L.pts) g.fillRect(Math.round(p.x / k), Math.round(p.y / k), L.kind === 'river' ? 2 : 1, L.kind === 'river' ? 2 : 1);
  }
  for (const t of trees) { g.fillStyle = MGLA; g.fillRect(Math.round(t.x / k), Math.round(t.y / k), 1, 1); }
  for (const t of tissue) { g.fillStyle = '#6a6252'; g.fillRect(Math.round(t.x / k), Math.round(t.y / k), 1, 1); }
  for (const m of marks) { g.fillStyle = ASH; g.fillRect(Math.round(m.x / k) - 1, Math.round(m.y / k) - 1, 2, 2); }
  for (const p of places) { g.fillStyle = BONE; g.fillRect(Math.round(p.x / k), Math.round(p.y / k) - 1, 2, 2); }
  for (const b of builds) {
    const w = Math.max(3, Math.round(b.w / k)), h = Math.max(3, Math.round(b.h / k)), x = Math.round((b.x - b.w / 2) / k), y = Math.round((b.y - b.h) / k);
    g.fillStyle = CIN;
    if (b.dom) g.fillRect(x, y, w, h); else { g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h); }
  }
  for (const f of finds) { g.fillStyle = CANDLE; g.fillRect(Math.round(f.x / k) - 1, Math.round(f.y / k) - 1, 2, 2); }
  const tag = (str, x, y, col = BONE, z = 1) => { g.fillStyle = 'rgba(13,11,10,0.78)'; g.fillRect(x - 2, y - 2, textWidth(str, z) + 4, 7 * z + 4); drawText(g, str, x, y, col, z); };
  for (let n = 1; n <= W.RINGS; n++) { const p = D.trailPoint('south', D.ringD(n, 100)); tag(String(n), Math.round(p.x / k) + 8, Math.round(p.y / k) - 3, BONE, 2); }
  const T = D.TOWN, cx = (T.x0 + T.x1) / 2, cy = (T.y0 + T.y1) / 2, far = D.RINGS_D + 60;
  for (const [s, x, y] of [['north', cx, T.y0 - far], ['south', cx, T.y1 + far + 20], ['west', T.x0 - far - 120, cy], ['east', T.x1 + far, cy], ['plain', T.x1 + far * 0.72, T.y0 - far * 0.72]])
    tag(SIDE_RU[s], Math.round(x / k) - textWidth(SIDE_RU[s], 2) / 2, Math.round(y / k), ASH, 2);
  tag('городок', Math.round(cx / k) - textWidth('городок', 2) / 2, Math.round(cy / k) - 7, ASH, 2);
  tag('схема расстановки · 1:6 · клетка сетки — кадр 640×360, цифра — сколько в нём заметного (постройки, места, приметы)', 10, cv.height - 40);
  tag('красная рамка — постройка, красная плашка — доминанта, светлая точка — место, серая — примета, рыжая — находка, зелёная — дерево, бурая — вещь ткани', 10, cv.height - 26);
  tag('серая линия — дорога, тёмная — кольцевая дуга, сизая — река', 10, cv.height - 12);
  const f = resolve(here, '../../hunt-runs/sheet/density.png'); mkdirSync(dirname(f), { recursive: true });
  savePNG(cv, f, 1, [13, 11, 10]); console.log(f, `${cv.width}×${cv.height}`);
}
