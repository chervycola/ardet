// ═══════════════════════════════════════
// АТЛАС МИРА · сбор: всё, что атлас знает о вещи, берётся из модулей игры — руками тексты сюда не переписываются.
// Место, кольцо, сторона, осмотр, разговор, дело, оборот, второй взгляд, прототип, нить, форма в объёме, где это в коде.
// Разметка «концепция / шутка / связь / замысел клетки» — atlas/marks.json (предложения, их правят руками).
// ═══════════════════════════════════════
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const I = f => import(ROOT + '/' + f), read = f => readFileSync(path.join(ROOT, f), 'utf8');

export async function collect() {
  await I('hunt/sheet/env.mjs');
  const W = await I('proto3d/world.js'), D = W.D, L = W.locations, { sideAt } = await I('src/world/relief.js');
  const [{ useTexts }, deeds, talk, { EPOCHS, SIDES, UNDERSIDE, RING_ROADS }, cells, { CELL_TITLES }, places, { RELOOKS }, { ARCH_BACKS }, { ARCH_IDS }, afm, { dialogues }, house] = await Promise.all([I('src/world/useActions.js'), I('proto3d/deeds.js'), I('proto3d/talk.js'), I('src/content/world_weave.js'), I('src/content/world_cells.js'), I('src/content/cell_titles.js'), I('src/content/places.js'), I('src/content/relooks.js'), I('src/content/arch_backs.js'), I('src/content/arch_ids.js'), I('src/content/aftermath.js'), I('src/content/dialogues.js'), I('src/world/house.js')]);
  // ── формы в объёме: чья строка, в каком файле ──
  const forms = new Map();
  for (const [f, names] of Object.entries({ models: ['BUILDS'], town: ['TOWN_BUILDS'], townfar: ['FAR_BUILDS'], townroad_a: ['ROAD_A'], townroad_b: ['ROAD_B'], field: ['FIELD_BUILDS'], field2: ['FIELD2_BUILDS'], field3: ['FIELD3_BUILDS'], field4: ['FIELD4_BUILDS'], ringthings: ['RING_BUILDS'], waste: ['WASTE_BUILDS'] })) {
    const m = await I(`proto3d/${f}.js`); for (const n of names) for (const r of m[n]) if (!forms.has(r[0])) forms.set(r[0], { file: `proto3d/${f}.js`, fn: r[1] && r[1].name, live: !!(r[6] && (r[6].live || r[6].lives)) });
  }
  const FIG = (await I('proto3d/figures.js')).FIGURES, backs = Object.fromEntries(Object.entries(ARCH_IDS).map(([k, n]) => [`ar_${n}`, k]));
  // ── где в коде: по началу текста ──
  const src = []; for (const d of ['src/content', 'src/content/cells', 'src/world', 'proto3d']) if (existsSync(path.join(ROOT, d))) for (const f of readdirSync(path.join(ROOT, d))) if (f.endsWith('.js')) src.push([`${d}/${f}`, read(`${d}/${f}`)]);
  const at = t => { const s = String(t || '').split('\n').find(q => q.trim().length > 8); if (!s) return null; const parts = s.split(/["'`\\]/).sort((a, b) => b.length - a.length), q = parts[0].trim().slice(0, 48); if (q.length < 8) return null; const all = []; for (const [f, x] of src) for (let i = x.indexOf(q); i >= 0; i = x.indexOf(q, i + q.length)) all.push(`${f}:${x.slice(0, i).split('\n').length}`); return all.length ? all.slice(0, 4).join(', ') : null; };   // все копии: одни и те же слова могут лежать в двух местах — править надо обе
  const twice = e => { if (!e) return null; const a = String(e.text || ''), b = String(e.text || ''); return { title: e.title || '', text: a, again: b !== a ? b : (e.again || '') }; };
  // ── огонь городка: после которого похода в последнее кольцо место горит — по правилу игры (burn.js, ruins.js) ──
  const BN = await I('proto3d/burn.js'), { RUIN_KEEP } = await I('proto3d/ruins.js'), TRIP = ['первого', 'второго', 'третьего', 'четвёртого'];
  const FIRE = { campfire: 'отсюда идёт огонь; сам костёр стоит всегда', sol_home: 'не горит: когда огонь доходит до него — после второго похода, — он восходит (`proto3d/solrise.js`, правило 13 в `weave/BURN_2026-12-27.md`); посмотреть: `?trips=2&scene=fire`' };
  const fireOf = (l, x, y) => { if (FIRE[l.id]) return FIRE[l.id]; if (RUIN_KEEP.has(l.id)) return 'огонь обходит: стоит и на пепелище'; const at = BN.burnIn(BN.laneOf(x, y))(x, y), n = TRIP.findIndex((_, i) => at < BN.biteEnd(i + 1)); return (l.npc ? 'съезжает раньше огня: ' : n < 0 ? 'горит, ' : 'горит ') + (n < 0 ? 'когда обойдены все 45 клеток' : `после ${TRIP[n]} похода в последнее кольцо`); };
  // ── вещи ──
  const kindOf = l => (l.npc ? 'фигура' : l.archDraw ? 'постройка' : l.aftermath ? 'вещь нити' : l.streetForm === 'plaque' ? 'табличка' : l.zone !== 'street' ? 'место' : l.streetForm === 'building' ? 'дом' : l.streetForm === 'surface' ? 'след' : 'вещь');
  const mid = l => [l.x + l.w / 2, l.y + l.h], out = [];
  for (const l of L) {
    const [x, y] = mid(l), town = x >= D.TOWN.x0 && x <= D.TOWN.x1 && y >= D.TOWN.y0 && y <= D.TOWN.y1, r = town ? 0 : D.ringAt(x, y), key = l.archDraw ? backs[l.id] || null : l.streetKey || null;
    const o = { id: l.id, n: l.name || '', k: kindOf(l), r: r > 9 ? 10 : r, s: r ? (l.archSide || l.streetSide || sideAt(x, y)) : 'town', x: Math.round(x), y: Math.round(y), look: l.look || '' };
    if (l.r === undefined && l.archRing) { o.r = l.archRing; o.s = l.archSide; }
    if (key) o.key = key;
    // разговор: первый, следующий, после возвращения; что есть в книге разговоров сверх того
    const T = []; for (const [f, t] of [['talkLines', 'первый разговор'], ['talkLinesSecond', 'второй разговор'], ['talkLinesReturn', 'после возвращения']]) if (Array.isArray(l[f]) && l[f].length) T.push({ t, lines: l[f].map(String) });
    if (T.length) { o.talk = T; o.silent = !talk.hasTalk(l); if (o.silent) delete o.silent; o.talkAt = at(T[0].lines.find(q => q.length > 12)); }
    // дело
    const u = l.useAction, isBack = /_(flip|around)$/.test(u || '');
    if (u) { const e = twice(useTexts[u]) || { title: '', text: '', again: '' }, d = deeds.deedOf(l), lab = deeds.labelOf(l);
      if (isBack) { if (e.text) o.back = { how: /_around$/.test(u) ? 'обойти кругом' : 'посмотреть оборот', ...e, at: at(e.text) }; }
      else o.use = { key: u, label: lab, ...e, in3d: !!d, at: at(e.text) }; }
    const rl = RELOOKS[l.id] || RELOOKS[u] || (key && RELOOKS[key]); if (rl) { o.relook = rl.map(q => q.text).filter(Boolean); o.relookAt = at(o.relook[0]); }
    const pr = key && (places.PLACES[key] || places.SIGN_PLACES[key]); if (pr) { o.proto = { p: pr.p, year: pr.y ?? null, lat: pr.lat ?? null, lon: pr.lon ?? null }; if (pr.with) o.with = pr.with; }
    if (l.aftermath) o.thread = l.aftermath; if (l.potemkin) { o.seam = l.potemkin; if (l.potemkinTender) o.tender = true; }
    if (l.archLandmark) o.main = true; if (l.garment) o.garment = l.garment; if (afm.AFTERMATH_UNSAID && afm.AFTERMATH_UNSAID[l.id]) { o.unsaid = afm.AFTERMATH_UNSAID[l.id]; }
    const fm = forms.get(l.id) || forms.get(key); o.form = fm ? 'форма' : l.npc && FIG[l.id] !== undefined ? 'форма' : l.npc ? 'форма' : l.archDraw ? 'объём' : 'карточка';
    if (fm) { o.formAt = fm.file + (fm.fn ? ' · ' + fm.fn : ''); if (fm.live) o.live = true; } if (l.npc || l.archLife || l.light) o.live = true;
    if (town) o.fire = fireOf(l, x, y);
    o.at = at(l.look); out.push(o);
  }
  const byKey = new Map(out.filter(o => o.key).map(o => [o.key, o.id])); for (const o of out) if (o.with) { o.with = byKey.get(o.with) || null; if (!o.with) delete o.with; }
  // ── дом пробуждения: вещи внутри ──
  const hs = out.find(o => o.id === 'wake_house'); for (const t of house.THINGS) out.push({ id: t.id, n: t.name, k: 'вещь дома', r: 0, s: 'town', x: hs.x, y: hs.y, in: 'wake_house', look: t.look || '', form: 'форма', formAt: 'proto3d/wakehouse.js', at: at(t.look) });
  // ── вещи путей: стоят только в объёме и молчат; что видно, как было и с чем связано — atlas/links.json (пишется рукой) ──
  const { PATH_THINGS, PATH_BUILDS } = await I('proto3d/pathways.js'), LK = JSON.parse(read('atlas/links.json')), rowFn = new Map(PATH_BUILDS.map(r => [r[0], r[1] && r[1].name]));
  for (const q of LK.things) {
    const l = PATH_THINGS.find(z => z.id === q.id), h = q.host && out.find(z => z.id === q.host); if (!l && !h) throw new Error(`links.json: у «${q.id}» нет ни места в proto3d/pathways.js, ни хозяина (host)`);
    const [x, y] = l ? mid(l) : [h.x, h.y], r = l ? D.ringAt(x, y) : h.r; out.push({ id: q.id, n: q.n, k: 'вещь пути', r: r > 9 ? 10 : r, s: r ? (l ? sideAt(x, y) : h.s) : 'town', x: Math.round(x), y: Math.round(y), look: '', mute: true, ...(h && !l ? { on: q.host } : {}), form: 'форма', formAt: q.form || `proto3d/pathways.js · ${rowFn.get(q.id) || ''}`, eye: q.eye, was: q.was, ...(q.ours ? { ours: q.ours } : {}), unsaid: q.unsaid, next: q.next || [], words: q.words || [], src: q.src || [], path: q.path });
  }
  for (const l of PATH_THINGS) if (!l.of && !LK.things.some(q => q.id === l.id)) throw new Error(`atlas/links.json: нет записи о «${l.id}» — допиши, с чем она связана`);
  // ── изнанка: тексты ходов ──
  const U = { U1: ['under1', 'U1_TEXT', 'U1_WHISPERS'], U2: ['under2', 'U2_TEXT', 'U2_WHISPERS'], U4: ['under4', 'U4_TEXT', 'U4_WHISPERS'], U5: ['under', 'U5_TEXT', 'U5_WHISPERS'], U6: ['under6', 'U6_TEXT', 'ONK_WHISPERS'], U7: ['under7', 'U7_TEXT', 'U7_WHISPERS'] }, under = [];
  for (const t of UNDERSIDE) { const q = U[t.id], T = { id: t.id, layer: t.layer, from: t.from, to: t.to, built: !!q, things: [], whispers: [] }; if (q) { const m = await I(`proto3d/${q[0]}.js`); T.file = `proto3d/${q[0]}.js`; const walk = (v, k) => { if (!v || typeof v !== 'object') return; const look = typeof v.look === 'string' ? v.look : typeof v.text === 'string' ? v.text : null; if (look) T.things.push({ id: `${t.id}:${k}`, n: v.name || v.title || k, look, ...(Array.isArray(v.talk) ? { talk: [{ t: 'разговор', lines: v.talk.map(String) }] } : {}), at: at(look) }); else for (const [a, b] of Object.entries(v)) walk(b, k ? `${k}.${a}` : a); }; for (const [k, v] of Object.entries(m[q[1]] || {})) walk(v, k); const wh = m[q[2]]; T.whispers = (Array.isArray(wh) ? wh : Object.values(wh || {})).map(w => (typeof w === 'string' ? w : w && (w.text || w.t || (Array.isArray(w) ? w.find(z => typeof z === 'string') : '')))).filter(Boolean).slice(0, 14); } under.push(T); }
  // ── вагонетка: сеть и станции (cart.js), чем и где спускаются (carttrip.js, cartways.js) ──
  const { makeNet } = await I('proto3d/cart.js'), { CELLARS } = await I('proto3d/carttrip.js'), { DOORS } = await I('proto3d/cartways.js'), HOW = { stairs: n => `ступеней ${n}`, rungs: n => `скоб ${n}`, lift: () => 'клеть', hatch: n => `люк, ступеней ${n}` }, net = makeNet(W.locations), cellar = Object.fromEntries(Object.values(CELLARS).map(c => [c.station, c]));
  const cart = { lines: Object.values(net.edges).filter(E => E.kind !== 'egg').map(E => ({ k: E.kind === 'arc' ? 'arc' : E.kind === 'spur' || E.kind === 'plat' ? 'spur' : 'tube', p: E.pts.filter((q, i) => i % 6 === 0 || i === E.pts.length - 1).map(q => [Math.round(q.x), Math.round(q.y)]) })),
    stations: net.stations.map(s => { const d = DOORS[s.id], c = cellar[s.id]; return { id: s.id, x: Math.round((s.place || s).x), y: Math.round((s.place || s).y), town: !!s.town, how: d && !d.after ? HOW[d.how](d.steps) : c ? HOW[c.how](c.steps) : s.town ? 'только выход' : 'люк в подземелье', at: d ? [d.thing, d.thing.replace('way_', 'way_low_')].map(n => `proto3d/${n}.js`).find(f => existsSync(new URL('../' + f, import.meta.url))) || 'proto3d/cartways.js' : '', ...((LK.ways || {})[s.id] || {}) }; }) };
  // ── геометрия: дороги, река, дуги ──
  const lines = W.arteryLines.filter(l => !/^sky|town-p|^road:q-/.test(l.id)).map(l => { const p = l.pts, n = Math.max(1, Math.floor(p.length / 160)); return { id: l.id, k: l.kind, p: p.filter((q, i) => i % n === 0 || i === p.length - 1).map(q => [Math.round(Array.isArray(q) ? q[0] : q.x), Math.round(Array.isArray(q) ? q[1] : q.y)]) }; });
  const rings = D.RING_EDGE, side = {}; for (const s of SIDES) side[s.id] = s;
  // обводы колец — как в игре: точка обвода на каждый градус
  const rims = rings.slice(0).map(d => { const R = []; for (let a = 0; a < 360; a += 3) { const p = rimAt(D, d, a * Math.PI / 180); R.push([Math.round(p[0]), Math.round(p[1])]); } return R; });
  // границы сторон — той же мерой, что у игры: на каждом обводе угол, где сторона сменяется
  const cuts = rings.map((d, i) => { const C = []; let was = null, w0 = null; for (let a = 0; a <= 360; a += 1.5) { const q = rimAt(D, Math.max(d, 60) + (i < 9 ? 60 : -60), a * Math.PI / 180), s = sideAt(q[0], q[1]); if (was === null) w0 = s; else if (s !== was) C.push([a - 0.75, s]); was = s; } return C; });
  // замысел клеток
  const plan = {}; for (const [k, c] of Object.entries(cells.CELL_DETAIL)) plan[k] = { title: CELL_TITLES[k] || c.title, essence: c.essence, seam: c.seamNext, items: [['место', c.locations], ['фигура', c.figures], ['пасхалка', c.eggs]].flatMap(([t, A]) => (A || []).map((x, i) => ({ i: `${t[0]}${i + 1}`, t, x }))) };
  return { built: new Date().toISOString().slice(0, 10), epochs: EPOCHS, sides: SIDES, town: D.TOWN, core: D.CORE, rims, cuts, lines, things: out, under, cart, plan, routes: cells.THROUGH_ROUTES, nodes: cells.RING_NODES, roads: RING_ROADS, dialogues: Object.keys(dialogues), links: LK };
}
// точка обвода на удалении d от городка в направлении a (0 — север, по часовой): ищем по лучу
function rimAt(D, d, a) { const ux = Math.sin(a), uy = -Math.cos(a), dist = (x, y) => D.townDist(x, y); let lo = 0, hi = 16000; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (dist(D.CORE.x + ux * m, D.CORE.y + uy * m) < Math.max(d, 1)) lo = m; else hi = m; } return [D.CORE.x + ux * hi, D.CORE.y + uy * hi]; }

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const d = await collect(), T = d.things, n = f => T.filter(f).length, by = f => T.reduce((a, t) => (a[f(t)] = (a[f(t)] || 0) + 1, a), {});
  console.log('вещей', T.length, 'виды', by(t => t.k), 'кольца', by(t => t.r), 'стороны', by(t => t.s), 'форма', by(t => t.form));
  console.log('осмотр', n(t => t.look), 'разговор', n(t => t.talk), 'дело', n(t => t.use), 'из них со словами', n(t => t.use && t.use.text), 'в объёме', n(t => t.use && t.use.in3d), 'оборот', n(t => t.back), 'второй взгляд', n(t => t.relook), 'прототип', n(t => t.proto), 'нить', by(t => t.thread || '—'), 'шов', n(t => t.seam), 'место в коде', n(t => t.at), 'рядом', n(t => t.with));
  console.log('изнанка', d.under.map(u => `${u.id} ${u.layer}: ${u.things.length} вещей, ${u.whispers.length} шёпотов, ${u.built ? 'построена' : 'нет'}`)); console.log('линий', d.lines.length, 'клеток', Object.keys(d.plan).length, 'замыслов', Object.values(d.plan).reduce((a, c) => a + c.items.length, 0), 'вес', JSON.stringify(d).length);
  console.log(JSON.stringify(T.find(t => t.id === 'jester_home')).slice(0, 700)); console.log(JSON.stringify(T.find(t => t.id === 'gates')).slice(0, 700)); console.log('без дела-слов:', T.filter(t => t.use && !t.use.text).map(t => t.id + ':' + t.use.key).join(' ').slice(0, 600)); console.log('без кода:', T.filter(t => !t.at).map(t => t.id).slice(0, 12).join(' '));
}
