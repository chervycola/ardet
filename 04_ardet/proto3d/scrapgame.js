// ═══════════════════════════════════════
// ЗАПИСКИ В МИРЕ — ход: где какая лежит, что собрать каждый кадр, что печатать готовым, как взять, что стало после огня. Вещи — scraps_*.js, память и слова — scraps.js.
// Мир (земля, огонь, упоры, бумага, звук) даёт main.js: makeScraps(env) — как у писем (postgame.js).
//   Дальние лежат готовыми формами по участкам (CELL): собраны раз и печатаются разом. Ближние (view, не больше NEAR) собираются каждый кадр: лист дышит на ветру, вещь отвечает.
//   Состояние записки: 0 — как лежала; 1 — в воздухе: под ней горит (scrapkit.js aloft); 2 — на пепле.
// ═══════════════════════════════════════
import { Mesh } from './mesh.js';
import { SCRAPS, SCRAP_AT, noteMem, noteNo, noteGot, cardOf } from './scraps.js';
import { CABINET, CABINET_K } from './cabinet.js';
import { at, aloft, blend, sheet, write, tag, lying, ALOFT, smooth } from './scrapkit.js';

export const SINK = 2.4, CELL = [520, 440], NEAR = 8, HOT = 64, VIEW = 130, REACH = 58, RAD = Math.PI / 180;
// ?notes=all — все внесены (не запоминая), ?notes=12 — первые двенадцать: посмотреть бирки и бланк описи
export const notesFlag = q => (q === 'all' ? SCRAP_AT.length : /^\d+$/.test(q || '') ? Math.min(SCRAP_AT.length, +q) : null);
// встать перед запиской: ?scene=note:l54
export function scrapScene(id) { const q = id === 'cabinet' ? CABINET : SCRAP_AT.find(s => s[0] === id); if (!q) return null; const a = q[3] * RAD, d = (SCRAPS[id] && SCRAPS[id].from) || (q === CABINET ? 44 : 26); return { x: q[1] + Math.sin(a) * d, y: q[2] + Math.cos(a) * d, yaw: 180 - q[3] }; }

const val = (v, q) => (typeof v === 'function' ? v(q) : v);
// живое (K.flees) уходит раньше огня, как жители (main.js movesOut): огонь ближе LEAVE и никто не смотрит — его уже нет; смотрят — за STEP единиц до огня встаёт и убегает от костра,
// FLEE секунд. Вернётся, когда остыло (COLD секунд) и на место не смотрят. q.flee: −1 — сидит, 0… — секунд, как побежал, Infinity — нет его; q.away — куда бежать, в осях вещи
export const FLEE = 4.6, STEP = 40, COLD = 45;
// щель между упорами уже SLIT — не проход, а место, где странник протискивается сквозь вещь: её закрывает круг посередине
export const SLIT = 2.4;
export function closed(F) { const out = [...F]; F.forEach((a, i) => F.forEach((b, j) => { if (j <= i) return; const d = Math.hypot(a[0] - b[0], a[1] - b[1]), g = d - a[2] - b[2]; if (g <= 0 || g >= SLIT) return; const u = (a[2] + g / 2) / d; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.min(a[2], b[2]), ...(a[3] ? [a[3]] : [])]); })); return out; }
// главный лист записки: держится, летит над огнём или лежит на пепле
// листов может быть несколько (K.paper — список): каждый летит сам, следующий срывается чуть позже, а ложатся к одному сроку
export const papersOf = K => (Array.isArray(K.paper) ? K.paper : K.paper ? [K.paper] : []);
export function paperPose(K, q, i = 0) {
  const P = papersOf(K)[i], late = i * 0.45, held = val(P.held, q.state === 1 ? { ...q, ash: false } : q), ash = val(P.ash, q) || lying(held.p[0], held.p[2] + 1, held.yaw || 0, q.ground(held.p[0], held.p[2] + 1) + 0.15);
  return q.state === 1 ? aloft(held, ash, Math.max(0, q.age - late) * ALOFT / (ALOFT - late), q.seed + i * 5, q.calm) : q.state === 2 ? ash : held;
}
export function buildScrap(m, K, q) {
  // огонь под ней. Кто знает, как горит (K.fire — scraptable.js OWN_FIRE), — горит сам; у прочих на месте уже зола, а то, что держало, подгибается и оседает за две с половиной секунды. Листы в воздухе
  const lone = q.state > 0 && !K.fire; m.push(); K.build && K.build(m, lone ? { ...q, ash: true } : q); m.pop();
  if (lone && q.near && q.age < SINK && K.build) { m.push().scale(1, Math.max(0.02, 1 - smooth(q.age / SINK)), 1); K.build(m, { ...q, ash: false, state: 0 }); m.pop(); }
  papersOf(K).forEach((P, i) => { const L = P.look || {}, sd = q.seed + i * 5; m.push(); at(m, paperPose(K, q, i)); const fl = q.near && !q.calm ? 0.05 + 0.22 * (q.wind || 0) : 0, k = (L.curl ?? 0.3) * (1 + fl * 1.6 * Math.sin(q.t * 3.1 + sd)), on = sheet(m, { seed: sd, ...L, curl: k }); if (P.words !== null) write(m, on, { text: q.text, near: q.near, seed: sd, ...(P.words || {}) }); if (P.draw) P.draw(m, on, q, i); m.pop(); });
  if (q.got) { const g = val(q.state === 2 ? K.tagAsh || { ...(K.tag || {}), lies: true, p: [2.6, q.ground(2.6, 3) + 0.12, 3] } : K.tag, q); if (g && q.state !== 1) tag(m, q, { ...g, n: q.got, t: q.tagT }); }
  return m;
}

export function makeScraps(env) {
  const { S, ZS } = env, dyn = new Mesh(), work = new Mesh(), cells = new Map(); let up = false, night = null, frame = 0, wantPaper = null, wasHeld = false;
  if (env.flag !== null && env.flag !== undefined) noteMem.got = SCRAP_AT.slice(0, env.flag).map(q => q[0]);
  const L = [...SCRAP_AT.filter(q => SCRAPS[q[0]]), CABINET].map(([id, x, y, a], i) => { const c = Math.floor((x - 10600) / CELL[0]) + ':' + Math.floor((y - 10600) / CELL[1]); if (!cells.has(c)) cells.set(c, { key: 'notes:' + c, list: [], dirty: true, on: false });
    const st = { id, K: SCRAPS[id] || CABINET_K, x, y, yaw: a * RAD, seed: i + 1, text: SCRAPS[id] ? cardOf(id) : 'опись', cell: cells.get(c), d: Infinity, near: false, state: 0, age: 0, open: -1, tagAt: null, mem: {}, flee: -1, beat: 1e3, P: null, g: null, b: Infinity, T: null, feet: [] }; st.cell.list.push(st); return st; });
  const byId = new Map(L.map(q => [q.id, q])), desk = byId.get(CABINET[0]); let count = noteMem.got.length;
  const local = (st, X, Z) => { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), dx = X - st.P[0], dz = Z - st.P[2]; return [dx * c - dz * s, dx * s + dz * c]; }, world = (st, x, z) => { const c = Math.cos(st.yaw), s = Math.sin(st.yaw); return [st.P[0] + x * c + z * s, st.P[2] - x * s + z * c]; };
  // что видит вещь: готовой форме — покой и даль, ближней — как есть
  const still = (st, dark) => ({ flee: st.flee, away: st.away, t: 0, d: 220, ex: 0, ey: 21, ez: 220, near: false, open: -1, got: noteNo(st.id), count: noteMem.got.length, tagT: 9, ash: st.state === 2, state: st.state, age: st.age, wind: 0.2, wx: 1, night: dark, calm: env.calm, ground: st.g, mem: st.mem, text: st.text, seed: st.seed });
  const live = (st, E) => { const [ex, ez] = local(st, E.eye[0], E.eye[2]); return { flee: st.flee, away: st.away, t: E.tk / 60, d: st.d, ex, ey: E.eye[1] - st.P[1], ez, near: true, open: st.open, got: noteNo(st.id) && st.tagAt !== Infinity ? noteNo(st.id) : 0, count: noteMem.got.length, tagT: st.tagAt === null ? 9 : Math.max(0, S.t - st.tagAt), ash: st.state === 2, state: st.state, age: st.age, wind: E.wind, wx: E.wx, night: E.night, calm: env.calm, ground: st.g, mem: st.mem, text: st.text, seed: st.seed }; };
  const put = (m, st, q) => { m.push().move(...st.P).rotY(st.yaw); buildScrap(m, st.K, q); m.pop(); };
  const untarget = st => { if (!st.T) return; const G = env.targets(), i = G.indexOf(st.T); if (i >= 0) G.splice(i, 1); env.unfocus(st.T); st.T = null; };
  const dark = () => env.air().night;
  // мир собран заново вокруг (CX, CY): вещи — в его осях, упоры и готовые формы — снова
  function scene(from = [S.x, S.y]) {
    const [CX, CY] = env.mid(); up = env.here(); wantPaper = null;
    for (const st of L) { st.near = false; st.drawn = false; st.open = -1; st.T = null; st.mem = {}; st.on = up && env.inBox(st.x, st.y); if (!st.on) continue; st.P = [st.x - CX, env.ground(st.x, st.y), (st.y - CY) * ZS]; st.g = env.footing(st.P[0], st.P[1], st.P[2], st.yaw); st.b = env.burnAt(st.x, st.y); fire(st);
      if (st.K.flees) { const F = env.front(), [hx, hy] = env.heart(), u = st.x - hx, v = (st.y - hy) * ZS, l = Math.hypot(u, v) || 1, c = Math.cos(st.yaw), s = Math.sin(st.yaw); st.away = [(u * c - v * s) / l, (u * s + v * c) / l]; st.flee = F === null || F < st.b - STEP || (st.state === 2 && st.age > COLD) ? -1 : Infinity; }
      stand(st); }
    night = up ? dark() : null; for (const c of cells.values()) { c.dirty = true; c.on = false; } if (up && env.vol()) bake(Infinity);                       // собраны вместе со сценой, а не на глазах
  }
  // готовые формы участков: не больше left за раз — смена света городок не роняет
  function bake(left) { for (const c of cells.values()) { if (!c.dirty || !left) continue; left--; c.dirty = false; const R = c.list.filter(st => st.on && !st.near); if (!R.length) { if (c.on) env.hide(c.key); c.on = false; continue; } work.clear(); for (const st of R) put(work, st, still(st, night)); env.model(c.key, work.out(), {}); c.on = true; } work.drop(); }
  // упоры вещи: у целой и у сгоревшей — свои; огонь прошёл при тебе — прежние снимаются
  function stand(st) { const B = env.blockers(), [CX, CY] = env.mid(); for (let i = B.length; i--;) if (B[i].note === st.id) B.splice(i, 1); for (const [x, z, r, h] of closed(val(st.K.feet, { ash: st.state > 0 }) || [])) { const [X, Z] = world(st, x, z); B.push({ x: X + CX, y: Z / ZS + CY, r, ...(h ? { h } : null), note: st.id }); } }
  function fire(st) { const F = env.front(), was = st.state; if (F === null || F < st.b) { st.state = 0; st.age = 0; } else { st.age = env.age(st.b); st.state = st.age < ALOFT && papersOf(st.K).length ? 1 : 2; } if (st.state !== was) st.cell.dirty = true; }
  const seen = st => { const [CX, CY] = env.mid(), dx = st.P[0] - (S.x - CX), dz = st.P[2] - (S.y - CY) * ZS, d = Math.hypot(dx, dz) || 1, a = S.yaw; return d < 700 && (dz * Math.cos(a) - dx * Math.sin(a)) / d > 0.55; };
  function flees(st, dt) { const F = env.front(), was = st.flee; if (was >= 0 && was < Infinity) st.flee = was + dt > FLEE ? Infinity : was + dt; else if (was < 0) { if (F !== null && st.state === 0) { if (F > st.b - STEP) st.flee = seen(st) ? 0 : Infinity; else if (F > st.b - env.leave && !seen(st)) st.flee = Infinity; } else if (st.state > 0 && st.age < COLD) st.flee = seen(st) ? 0 : Infinity; } else if ((F === null || F < st.b - env.leave || (st.state === 2 && st.age > COLD)) && !seen(st)) st.flee = -1; if (st.flee !== was) st.cell.dirty = true; }
  function show(st) {
    wantPaper = null; if (st.K.opis) { env.openOpis(); return; } const fresh = noteGot(st.id); if (fresh) st.tagAt = Infinity;                                                                       // бирку привяжут, когда лист закроют
    env.openText({ id: 'note', name: '', look: st.text, note: noteNo(st.id) });
  }
  return {
    scene, list: L, byId,
    take(T) { const st = byId.get(T.note); if (!st || st.state === 1 || st.flee !== -1) return; if (!(st.open >= 0 && st.open < 0.25)) { st.open = 0; if (st.K.hit) env.hit(st.K.hit, st.P[0], st.P[2], { lv: st.K.lv ?? 0.05, soft: st.K.soft ?? 1.3 }); if (st.K.onOpen) st.K.onOpen({ mem: st.mem, got: noteNo(st.id) }); } if (!(st.K.before > 0)) show(st); else wantPaper = st; },
    tick(dt) {
      if (!up || !env.here()) { if (up) { for (const st of L) untarget(st); up = false; } return; }
      const [CX, CY] = env.mid(), X = S.x - CX, Z = (S.y - CY) * ZS, close = [], held = env.held();
      if (wasHeld && !held) for (const st of L) if (st.tagAt === Infinity) { st.tagAt = S.t; env.found(noteNo(st.id)); env.hit('bakelite', st.P[0], st.P[2], { lv: 0.016, soft: 2.4, rate: 1.35 }); }
      wasHeld = held; const n = dark(); if (n !== night) { night = n; for (const c of cells.values()) c.dirty = true; } if (count !== noteMem.got.length) { count = noteMem.got.length; desk.cell.dirty = true; }        // внёс — ящик задвинут
      for (const st of L) { if (!st.on) continue; st.d = Math.hypot(st.P[0] - X, st.P[2] - Z); if (st.b < Infinity) { const was = st.state; fire(st); if (was !== st.state) stand(st); if (st.K.flees) flees(st, dt); if (was === 0 && st.state === 1 && env.flap) papersOf(st.K).forEach((P, i) => env.flap(st.P[0], st.P[2], i * 0.45)); }        // сорвался — слышно, как хлопнул лист
        if (st.open >= 0) { st.open += dt; if (st.open > (st.K.rest || 4) && wantPaper !== st) st.open = -1; }
        const view = (st.K.view || VIEW) * (st.near ? 1.15 : 1); if (st.d < view || (st.state === 1 && st.d < 1600)) close.push(st);
        const reach = st.K.reach || REACH, want = st.d < reach + 40 && st.state !== 1;
        if (want && !st.T) { st.T = { id: 'note:' + st.id, note: st.id, name: '', look: st.text, X: 0, Y: 0, Z: 0, r: st.K.r || 7, size: st.K.size, shown: () => st.d < reach && st.state !== 1 && st.flee === -1 }; env.targets().push(st.T); } else if (!want && st.T) untarget(st);
        if (st.T) { const e = val(st.K.eye, { ash: st.state === 2, open: st.open }) || [0, 3, 0], [wx, wz] = world(st, e[0], e[2]); st.T.X = wx; st.T.Z = wz; st.T.Y = st.P[1] + e[1]; if (!env.targets().includes(st.T)) env.targets().push(st.T); }
        const O = st.K.loop; if (O && st.d < (O.R || 90) && !st.quiet) { st.beat += dt; const every = val(O.every, { ash: st.state === 2, got: noteNo(st.id), t: S.t }); if (every > 0 && st.beat >= every) { st.beat = 0; env.hit(O.body, st.P[0], st.P[2], { R: O.R || 90, lv: O.lv ?? 0.02, soft: O.soft ?? 1, rate: O.rate ?? 1 }); } }
      }
      // ближние — не больше NEAR; летящие — все: их видно издалека
      close.sort((a, b) => a.d - b.d); const pick = new Set(close.filter((st, i) => st.state === 1 || i < NEAR)); for (const st of L) { const now = pick.has(st); if (st.near !== now) { st.near = now; st.cell.dirty = true; if (!now) st.mem = {}; } }
      if (wantPaper && wantPaper.open >= wantPaper.K.before) { if (wantPaper.T && env.focused(wantPaper.T) && env.free()) show(wantPaper); else wantPaper = null; }
    },
    // E: { eye, tk, wind, wx, night }
    draw(E) {
      if (!up || !env.vol()) { for (const st of L) if (st.drawn) { env.hide('note:' + st.id); st.drawn = false; } return; }
      bake(2);
      // ближние — каждая своей формой: рядом, с ответом, в воздухе — каждый кадр; поодаль, где видно лишь, дышит ли лист, — каждый пятый, по очереди
      frame++; for (const st of L) { const on = st.on && st.near; if (!on) { if (st.drawn) { env.hide('note:' + st.id); st.drawn = false; } continue; }
        if (st.drawn && st.d > HOT && st.open < 0 && st.state !== 1 && !(st.tagAt !== null && S.t - st.tagAt < 4) && (frame + st.seed) % 5) continue; dyn.clear(); put(dyn, st, live(st, E)); env.model('note:' + st.id, dyn.flush(), { dynamic: true }); st.drawn = true; }
    },
    info: () => ({ got: [...noteMem.got], near: L.filter(q => q.near).map(q => q.id), up, cells: [...cells.values()].filter(c => c.on).length, at: L.map(q => [q.id, Math.round(q.d), q.state, q.open]) }),
  };
}
export { blend, smooth };
