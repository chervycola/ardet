// ═══════════════════════════════════════
// СГОРЕВШЕЕ ЦЕЛЫМ — кто съел хлеб под бородой, видит городок и эпохи такими, какими они были до огня. Слово автора 1.01.2027: «Ставить спорынью»; замысел — weave/SPORYNYA_2026-12-31.md: «сквозь
// стены проходишь, потому что стен нет, — единственный способ вернуться в несгоревший городок, и он не настоящий».
//   Призрак — та же форма, тем же сборщиком, на том же месте, что стояла до пожара. Глаз его от настоящего не отличит; отличит лоб: упоров у призраков нет, а камни настоящей развалины, которых сейчас не видно,
//   держат, как держали: ударился — и полторы секунды их видно (eattrip.js knock; у упора развалины метка ruin). Тени они не бросают, под крышу их от дождя не спрячешься; цели взгляда, слова, записки, жители, звук, пал, костёр, W и Сол — как в настоящем мире.
//   Видно их только в печати точками и только когда мир рассыпан весь (render.js ghostly): в прежней печати от них ни точки. Тогда же прячется то, что стоит на их месте теперь, — груды, остовы деревьев, — а вещи
//   рисуются без огня: что ещё горит или обгорело, у рисовальщика и так собрано целым, нужно лишь не жечь. Сам огонь остаётся: его кромка и угли идут по прежней, нетронутой земле.
// Пока хлеб не съеден, здесь ничего нет: сцена оставляет десяток замыканий (main.js, log.parts) — чем собрать сгоревшее, если понадобится. Съел — step(мс) составляет по ним список и собирает по одному, ближние
// первыми; show — показать, drop — отдать память. Сцена собрана заново — рисовальщик завёл новое хранилище (render.js reset), прежний список с ним и кончился: чужих призраков не бывает.
// Память: вершина — 24 байта, у дерева и узора 32, против 56 у настоящей. Предел — LIMIT; что в него не влезло (самое дальнее), остаётся развалиной.
// Чистый счёт: часы, глаз, рисовальщик и огни приходят снаружи. Проверка — test/eatghost.mjs.
// ═══════════════════════════════════════
import { shelfPack, tightBox } from './atlas.js';

export const GH = {
  LIMIT: { desk: 64, phone: 26, thrift: 8 },               // предел памяти призраков, МБ: городку с подробностями нужно 21,6 (замер 02.01.2027); thrift — у этого телефона картину уже отбирали (black.js)
  GROVE: 620,                                              // деревья — рощами: сторона клетки, единиц
  DESK: 512,                                               // стол для рисунков: сторона холста, точек
  TICK: 30,                                                // шаг, на котором застыло живое: огонь на вышке горит (town.js radioLight)
};

// ── ФОРМА ДЛЯ ВИДЕОКАРТЫ ── место — как было, нормаль — байтами, краска и узор — половинной точностью, номера — короткие
const F = new Float32Array(1), U = new Uint32Array(F.buffer);
export function half(v) {
  F[0] = v; const x = U[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112;
  if (e <= 0) { if (e < -10) return s; const m = (x & 0x7fffff) | 0x800000, r = 14 - e; return s | ((m + (1 << (r - 1))) >> r); }
  return e > 30 ? s | 0x7bff : s + Math.min((e << 10) + (((x & 0x7fffff) + 0x1000) >> 13), 0x7bff);
}
// m — набор граней (mesh.js). box — середина и радиус: чего в кадре нет, то и не рисуется
export function packMesh(m) {
  const P = m.p, n = P.length / 3, pos = new Float32Array(P), nrm = new Int8Array(n * 4), att = new Uint16Array(n * 4), idx = new (n > 65535 ? Uint32Array : Uint16Array)(m.i); let pat = null;
  for (let i = 0, j = 0; i < m.n.length; i += 3, j += 4) { nrm[j] = Math.round(m.n[i] * 127); nrm[j + 1] = Math.round(m.n[i + 1] * 127); nrm[j + 2] = Math.round(m.n[i + 2] * 127); }
  for (let i = 0; i < n * 4; i++) { att[i] = half(m.a[i]); if (m.q[i] !== 0) { pat ||= new Uint16Array(n * 4); pat[i] = half(m.q[i]); } }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  return { pos, nrm, att, pat, idx, box: n ? [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2] : [0, 0, 0, 0], bytes: bytesOf(pos, nrm, att, pat, idx) };
}
export const bytesOf = (...L) => L.reduce((a, q) => a + (q ? q.byteLength : 0), 0);

// ── ЧТО НЕ РИСУЕТСЯ ── log развалин помнит их вершины [от, до, чьё]; номера граней в наборе идут в том же порядке, даже когда деревянное из него вынуто (matter_wood.js woodOut). Отдаёт отрезки номеров
const firstFrom = (idx, v) => { let a = 0, b = idx.length / 3; while (a < b) { const c = (a + b) >> 1; if (idx[c * 3] < v) a = c + 1; else b = c; } return a * 3; };
export const cutsOf = (idx, log) => log.map(([v0, v1, id]) => [firstFrom(idx, v0), firstFrom(idx, v1), id]).filter(q => q[1] > q[0]);
// что осталось от набора из n номеров, если вырезать отрезки: [[с какого, сколько], …]
export function restOf(cuts, n) {
  const out = []; let at = 0; for (const [a, b] of [...cuts].sort((p, q) => p[0] - q[0])) { if (a > at) out.push([at, a - at]); at = Math.max(at, b); } if (at < n) out.push([at, n - at]); return out;
}

// ── ЛИСТ РИСУНКОВ ── мелочь поля и дощечки стоят рисунком (atlas.js): чего в листе сцены уже нет, рисуется на свой. Рамки у рисунков игры с большим запасом, поэтому сперва — по столу (DESK) за раз: нарисовали,
// обрезали до краски; обрезки — на лист как можно меньше. Отдаёт лист и карточки — как buildAtlas
export function* sheetOf(things, setCtx, canvas) {
  const S = GH.DESK, desk = canvas(S), c = desk.getContext('2d', { willReadFrequently: true }), bits = []; c.imageSmoothingEnabled = false;
  for (let wait = things; wait.length;) {
    const lay = shelfPack(wait.map(T => ({ w: Math.ceil(T.w), h: Math.ceil(T.h) })), S), now = wait.map((T, i) => [T, lay.slots[i]]).filter(q => q[1] && !q[1].page); wait = wait.filter((T, i) => lay.slots[i] && lay.slots[i].page); c.clearRect(0, 0, S, S);      // больше стола — не бывает: такое стоит формой
    for (const [i, [T, s]] of now.entries()) { c.save(); c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip(); c.translate(s.x - Math.floor(T.x0), s.y - Math.floor(T.y0)); setCtx(c); try { T.draw(c); } catch (e) { /* не нарисовалось и в целом мире */ } c.restore(); if (i % 3 === 2) yield; }
    const all = c.getImageData(0, 0, S, S).data; yield;
    for (const [T, s] of now) { const b = tightBox(all, S, s.x, s.y, s.w, s.h); if (b) bits.push({ thing: T, wx0: Math.floor(T.x0) + b[0], wy0: Math.floor(T.y0) + b[1], w: b[2] - b[0] + 1, h: b[3] - b[1] + 1, px: c.getImageData(s.x + b[0], s.y + b[1], b[2] - b[0] + 1, b[3] - b[1] + 1) }); } yield;
  }
  let size = 64, lay = null; do lay = shelfPack(bits, size *= 2); while (lay.pages > 1 || lay.slots.some(q => !q));
  const sheet = canvas(size), g = sheet.getContext('2d', { willReadFrequently: true }); desk.width = desk.height = 0;
  const cards = bits.map(({ px, ...q }, i) => { const { x, y } = lay.slots[i]; g.putImageData(px, x, y); return { ...q, u0: x, v0: y, u1: x + q.w, v1: y + q.h }; }); yield;
  return { canvas: sheet, data: g.getImageData(0, 0, size, size).data, size, cards };
}

// ── ОЧЕРЕДЬ ── R() — рисовальщик; now() — часы, мс; eye() — где странник, в осях сцены [x, z]; limit() — предел, байт; lights() — огни сцены: у дома-призрака горит и его окно; relit() —
// огни сменились: точки тёплых окон издалека — заново.
// Запись списка: { id; X, Z, R — где и какого размера; make(put) — чем собрать: сразу или по частям (генератор); cut — что при нём не рисуется: [набор сцены, с какого номера, по какой] или [набор] — весь; lamps —
// его огни; hole — проёмы земли, какой она была; here — вещь догорает и у рисовальщика ещё целая: собирать нечего, но показать есть что }
export function makeGhosts({ R, now, eye, limit, lights, relit = () => {} }) {
  // parts — чем собрать сгоревшее этой сцены; home — хранилище рисовальщика, для которого список составлен; scan — список составляется; todo — ждут, it и work — собирается, made — стоят, left — не влезли в предел, bad — не собрались
  let parts = null, home = null, scan = null, todo = [], it = null, work = null, made = [], left = [], bad = [], bytes = 0, done = false, on = false, lit = [], spent = 0, top = [0, ''], debt = 0;
  const own = () => !!parts && home === R().ghosts;
  const clean = () => { scan = it = work = null; todo = []; made = []; left = []; bad = []; bytes = 0; done = false; spent = 0; top = [0, '']; debt = 0; };
  const broke = (id, e) => { bad.push([id, String(e && e.message || e)]); };
  function* listed() { for (const part of parts) for (const g = part(); ;) { let q; try { q = g.next(); } catch (e) { broke('список', e); break; } if (q.done) break; yield q.value; } }
  const put = {
    form(mesh, o) { if (!mesh.p.length) return; const q = packMesh(mesh); bytes += q.bytes; R().ghostForm(q, o); },
    solid(mesh, tex, o) { bytes += bytesOf(mesh.pos, mesh.nrm, mesh.uv, mesh.mat, mesh.idx); Object.assign(R().ghostSolid(mesh, tex), o); },
    cards(data, n, tex) { bytes += data.byteLength; R().ghostCards(data, n, tex); },
    sheet(canvas, size) { bytes += size * size * 16 / 3; return R().ghostSheet(canvas); },
  };
  // развалины того, что уже собрано, не рисуются; остальное — как есть. Проёмы — с первой же записью
  function carve() {
    const g = R().ghosts, M = new Map(); for (const q of made) for (const [key, a, b] of q.cut || []) { if (a === undefined) M.set(key, null); else if (M.get(key) !== null) { if (!M.has(key)) M.set(key, []); M.get(key).push([a, b]); } }
    g.cut = new Map([...M].map(([key, L]) => [key, L ? restOf(L, (R().models.get(key) || { n: 0 }).n) : true])); const q = made.find(q => q.hole); if (q) g.holes = q.hole;
  }
  const kindle = () => { const n = lit.length; for (const q of made) for (const L of q.lamps || []) if (!lit.includes(L)) { lit.push(L); lights().push(L); } if (lit.length > n) relit(); };
  const douse = () => { const all = lights(), n = lit.length; for (const q of lit) { const i = all.indexOf(q); if (i >= 0) all.splice(i, 1); } lit = []; if (n) relit(); };
  // один шаг работы: строка списка, вещь или её часть; отдаёт, над чем работал. Не собралась — остаётся развалиной: ради призрака кадр не падает
  function toil() {
    if (scan) { const q = scan.next(); if (q.done) scan = null; else if (q.value) todo.push(q.value); return 'список'; }
    if (!it) {
      if (!todo.length || bytes >= limit()) { left = todo; todo = []; done = true; return 'всё'; }                  // ближние первыми; предел — дальнее остаётся развалиной
      const [x, z] = eye(); let k = 0, d = Infinity; todo.forEach((q, i) => { const v = Math.hypot(q.X - x, q.Z - z) - q.R; if (v < d) { d = v; k = i; } }); it = todo.splice(k, 1)[0];
    }
    const { id, make } = it; try { if (!work && make) work = make(put); if (work && work.next && !work.next().done) return id; made.push(it); } catch (e) { broke(id, e); }
    it = work = null; return id;
  }
  const G = {
    // сцена собрана: list — чем собрать её сгоревшее (генераторы записей); пусто — здесь ничего не горело. Показаны были в прежней — будут показаны и в этой, по мере сборки
    scene(list) { parts = list && list.length ? list : null; home = R().ghosts; home.on = on; lit = []; clean(); if (parts) scan = listed(); },
    // есть ли что показывать: пока список не прочитан до конца — может быть, дальше — наверняка
    any: () => own() && (!done || made.some(q => q.make || q.here)),
    ready: () => own() && done,
    // собирать, пока не вышло время. Отдаёт, собрано ли всё. Большой дом одним куском вдвое дольше отведённого — кадры потом отдыхают, пока не наверстают (debt): заминки не сливаются в рывок
    step(ms = 4) {
      if (!own() || done) return true; if (debt > 0) { debt -= ms; return false; }
      const t = now(), n = made.length; let a = t;
      do { const id = toil(), b = now(); if (b - a > top[0]) top = [b - a, id]; a = b; } while (!done && a - t < ms);
      spent += a - t; debt = a - t - 2 * ms; if (made.length > n) { carve(); if (on) kindle(); } return done;
    },
    // показать или убрать
    show(v) { on = !!v; if (own()) R().ghosts.on = on; if (on) kindle(); else douse(); },
    // отпустило: память — назад. Чем собрать, сцена помнит: съест ещё раз — соберутся снова
    drop() { on = false; douse(); if (own()) { R().dropGhosts(); home = R().ghosts; clean(); scan = listed(); } },
    get on() { return on; },
    info: () => ({ on, any: G.any(), ready: G.ready(), mb: +(bytes / 1e6).toFixed(2), made: made.map(q => q.id), left: [...left, ...todo].map(q => q.id), bad: bad.slice(), lamps: lit.length, ms: Math.round(spent), top: [+top[0].toFixed(1), top[1]], work: it ? it.id : null }),
  };
  return G;
}
