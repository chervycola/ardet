// ═══════════════════════════════════════
// ПОГОДА В ИГРЕ — связка: что из счёта (weather.js) видно в кадре и сколько. Отдаёт кадру два набора: air — что падает и что мокро (rainfall.js),
// event — что случилось со всем листом (render.js POST_FS): пар вместо огня на краю, негатив молнии, красный полдень. И свет: дождь прячет даль и тени, полдень —
// всё, кроме тепла. Записка — weave/SKY_3D_2026-12-31.md.
// ═══════════════════════════════════════
import * as WX from './weather.js';
import { NOON, beatAt } from './noonplan.js';
import { faceSheet, faceAxes, FACE_TAN } from './sunface.js';
import { AIR } from './skyair.js';
import { makeFilm, OIL } from './oilfilm.js';
import { warpedDist, RING_EDGE } from '../src/world/disc.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;

export const FALLS = { EDGE: [9280, 9450], LEAN: [0.27, 0.07], STONES: 27, OVER: 24 };   // докуда дотягивает оттиск (от середины диска: девятое кольцо мокнет, а последние шаги до огня — нет: копия до края не дотягивается, кольцо огня не парит); снос линии и пунктира; сухой круг костра и на сколько над ним кончаются капли
const G = { t: 0, lean: null, axes: null, blue: false, lone: [], quake: 1e9, look: 0 };
const FILM = makeFilm(); let oilFix;                                  // бензин на лужах и озере (oilfilm.js); ?oil=0…1 — насколько затянуло голубое: снимку
export const skyFlags = Q => { WX.flagSky(Q); [FILM.M.front, FILM.M.peak] = WX.skyMem.film || [OIL.RIM, 0];      // страницу обновили посреди лужи — плёнка на ней та же
  if (Q.get('rain') === 'first' || Q.get('water') === 'blue') G.blue = true; const o = Q.get('oil'); oilFix = o === null || o === '' || isNaN(+o) ? undefined : cl(+o, 0, 1.5); };
export const oilNow = (tk = 0) => FILM.now({ blue: G.blue, wet: WX.skyMem.wet, front: oilFix, tk });

// шаг погоды — один на шаг мира. env — как у weather.js skyStep; сверх того wind — ветер мира (ему решать, куда косит подлинник)
export function skyTick(dt, env, wind) {
  G.t += dt; if (G.lone.length) G.lone = G.lone.filter(q => G.t - q.t < 2.6); const ev = WX.skyStep(dt, env);
  if (ev.includes('first')) { G.blue = WX.skyMem.blue = true; G.lean = null; G.lone = []; } else if (WX.skyMem.blue) G.blue = true;
  if (!G.lean && WX.isFirst() && wind) { const a = wind.ang; G.lean = [Math.cos(a) * FALLS.LEAN[0], Math.sin(a) * FALLS.LEAN[0]]; WX.skyMem.lean = G.lean.map(v => +v.toFixed(3)); }
  if (G.blue && !WX.isFirst() && WX.skyMem.wet <= 0) G.blue = WX.skyMem.blue = false;                      // высохли и те лужи, где отражалось небо; осталась одна — в русле
  FILM.tick(dt, { wet: WX.skyMem.wet, first: WX.isFirst(), blue: G.blue }); WX.skyMem.film = FILM.M.peak > 0 ? [+FILM.M.front.toFixed(3), +FILM.M.peak.toFixed(3)] : null;
  return ev;
}
// запись о воздухе — раз в кадр, до того как соберутся вещи. x, y — странник; Z — полдень здесь (noonHere; число — стоит на доле); calm — «меньше движения».
// Вещам — ровный ход (flow): толчки и откаты рвут лист, а не свечу в окне; сам фронт, с ударами, — отдельно (red)
export function airWrite(x, y, Z, calm, day = 0) {
  const { n: red, flow: n } = typeof Z === 'number' ? { n: Z, flow: Z } : Z, M = WX.skyMem, b = WX.skyNow.bolt, k = rainHere(x, y), first = WX.isFirst(), r = first ? k * 0.8 : cl(k) ** 1.4;
  return Object.assign(AIR, { rain: k, drops: k > 0.004 ? (first ? k : WX.dropsOf(k)) : 0, line: first, done: M.first, wet: M.wet * (first ? 1 : reachAt(x, y)), blue: G.blue, lean: G.lean || M.lean, clear: (1 - 0.8 * r) * (1 - n), noon: n, red, t: G.t, bolt: b ? b.t : 1e9, boltId: b && b.hit ? b.hit.id : null, boltAt: b && b.hit ? b.hit.at : null, hide: M.sub, calm, day, full: M.cur ? M.cur.t / M.cur.len : first ? cl(WX.skyNow.first / WX.SKY.FIRST.LEN) : 0, fish: M.fish, acts: M.acts });
}
// ── первые капли подлинника — по одной, в тишине ── was, now — секунды подлинника; ground(X, Z) — земля сцены; отдаёт, какие упали сейчас
export function lonely(was, now, eye, yaw, ground) {
  const out = []; WX.SKY.FIRST.DROPS.forEach((t, i) => { if (was < t && now >= t) { const a = yaw + [0.12, -0.5, 0.62, -0.2][i % 4], d = [34, 22, 27, 15][i % 4], X = eye[0] - Math.sin(a) * d, Z = eye[2] + Math.cos(a) * d, q = { X, Z, Y: ground(X, Z), t: G.t, pan: [-0.1, 0.5, -0.6, 0.2][i % 4] }; G.lone.push(q); out.push(q); } });
  G.lone = G.lone.filter(q => G.t - q.t < 2.6); return out;
}
export const LONE = { FALL: 0.46, RING: 1.7 };
// нога странника в луже: тот же круг, без капли
export const wadeRing = (X, Y, Z, ox = 0, oz = 0) => { FILM.step(X + ox, Z + oz); G.lone = G.lone.filter(q => G.t - q.t < 2.6).slice(-5); G.lone.push({ X, Z, Y, t: G.t - LONE.FALL }); };
export function loneTris(F, w, h) {
  const out = []; for (const q of G.lone) { const a = G.t - q.t;
    if (a < LONE.FALL) { if (WX.skyMem.sub) continue; const y = 84 * (1 - a / LONE.FALL); out.push([[[q.X, q.Y + y, q.Z], [q.X - 1.6, q.Y + y + 15, q.Z]], 1, 0.5]); }
    else { const u = (a - LONE.FALL) / LONE.RING; if (u < 1) { const r = 0.8 + 7 * Math.sqrt(u); out.push([Array.from({ length: 25 }, (_, i) => [q.X + Math.cos(i / 24 * 6.2832) * r, q.Y + 0.25, q.Z + Math.sin(i / 24 * 6.2832) * r]), 1 - u, 1 - u]); } } }
  return out.length ? [[linesOf(out, F.VP, w, h, Math.max(1.6, h / 340)), 1, 1.2, false]] : [];
}
// сколько дождя здесь: подлинник идёт над всем диском, оттиск до края не дотягивает
export const reachAt = (x, y) => 1 - sm((warpedDist(x, y) - FALLS.EDGE[0]) / (FALLS.EDGE[1] - FALLS.EDGE[0]));
export function rainHere(x, y) { const k = WX.rainNow(); return WX.isFirst() ? k : k * reachAt(x, y); }
// край в первый дождь: сколько на нём огня; сколько пара
export const rimNow = () => (WX.skyNow.first >= 0 ? WX.firstAt(WX.skyNow.first) : null);
// полдень здесь: w — насколько странник под открытым небом (в доме, под землёй и за огнём полдня нет; вышел за порог — за полсекунды встаёт, main.js noonEase). Отдаёт то же, что
// noonplan.js noonState, — уже для него. calm — «меньше движения»; still — насколько рядом место памяти, 0…1: там ровно и на вид, и на слух
export function noonHere(w = 1, calm = false, still = 0) { const Z = WX.noonNow(Math.max(calm ? 1 : 0, still)); if (still > 0 && Z.t >= 0) Z.still = still; if (w >= 1 || !(Z.n > 0 || Z.flow > 0)) return Z; if (!(w > 0)) return WX.NO_NOON; return { ...Z, w, n: Z.n * w, flow: Z.flow * w, reach: Z.reach * w, out: Z.out > 0 ? 1 - (1 - Z.out) * w : 0, kick: WX.NO_NOON.kick, pull: Z.pull * w, flat: Z.flat * w, wind: 1 - (1 - Z.wind) * w, mute: Z.mute * w }; }

// ── свет ── L — свет часа (main.js skyLight); k — дождь здесь; Z — полдень (noonHere; число — стоит на доле): pull — насколько полуденное солнце ушло к отвесу, тени ещё есть, но подползли
// под свои вещи; flat — насколько теней нет вовсе. Само светило на небе стоит, где стояло (orb)
export function skyLit(L, k, Z = 0) {
  const { flat: n, pull } = typeof Z === 'number' ? WX.noonStill(Z) : Z;
  if (!(k > 0) && !(n > 0) && !(pull > 0)) return L;
  const r = WX.isFirst() ? k * 0.8 : cl(k) ** 1.4, q = { ...L };
  if (pull > 0 && L.dir) { const [x, y, z] = L.dir, v = [x * (1 - pull), y, z * (1 - pull)], l = Math.hypot(...v) || 1; q.orb = L.orb || L.dir; q.dir = v.map(a => a / l); }
  q.sun = L.sun * (1 - r); q.grey = (0.46 * L.sun + 0.02) * r; q.amb = L.amb + q.grey;      // тени расходятся, свет рассеян: днём дождь серый, а не ночь. grey — сколько его пришло с неба: под крышу он не заходит (rainfall.js greySky)
  q.stars = (L.stars || 0) * (1 - r); q.haze = Math.max(L.haze, mix(L.haze, L.night ? 0.13 : 0.2, r)); q.fogD = L.fogD * (1 - 0.42 * r); q.fogLum = mix(L.fogLum, L.night ? 0.06 : 0.16, r);   // звёзд не видно, даль ближе
  if (n > 0) { q.sun *= 1 - sm(n * 2.2); q.amb = mix(q.amb, 1.05, sm(n * 1.6)); }          // сперва уходят тени
  return q;
}

// ── кадру ── O: { t — часы, x, y — где странник, wind, wet0, dry — сухие круги [[x, z, r, y], …], lake, tk }
export function airNow(O) {
  const M = WX.skyMem, first = WX.isFirst(), k = rainHere(O.x, O.y), wet = M.wet * (first ? 1 : reachAt(O.x, O.y)), b = WX.skyNow.bolt;
  if (!(k > 0.004) && !(wet > 0.001) && !b && !G.lone.length && !O.ask) return null;
  const dry = new Float32Array(16); (O.dry || []).slice(0, 4).forEach((q, i) => dry.set(q, i * 4));
  const w = O.wind || { ang: 0, s: 0 }, ang = w.ang || 0, slant = first && G.lean ? G.lean : [Math.cos(ang) * FALLS.LEAN[first ? 0 : 1] * (first ? 1 : cl(w.s / 0.5, 0.3, 1.6)), Math.sin(ang) * FALLS.LEAN[first ? 0 : 1] * (first ? 1 : cl(w.s / 0.5, 0.3, 1.6))];
  return { k, share: k > 0.004 ? Math.max(first ? k : WX.dropsOf(k), 0.0012) : 0, line: first, t: O.t, slant, dry, lake: O.lake || null, wet, blue: G.blue, hide: M.sub, wear: Math.min(1, M.rains / 9), ask: !!O.ask, bolt: null };
}
// Z — полдень здесь (noonHere; число — стоит на доле); O: { calm, at — глаз и подошва в мире, рисунку фронта на земле }
// откуда идёт красное по земле: с места, где странника застал удар. Идёт он дальше — фронт и кольца остаются, где легли; новый удар — новая мера (и у ухода своя). Ровный ход держится за глазом
const since = { key: null, x: 0, z: 0 };
export function noonFrom(Z, at) {
  if (!(Z.t >= 0)) { since.key = null; return [0, 0]; }
  const key = Z.t >= NOON.LEAVE ? 'out' : Z.t >= NOON.GASP ? 'gasp' : beatAt(Z.t); if (key !== since.key) { since.key = key; since.x = at[0]; since.z = at[2]; }
  const k = 1 - cl(Z.still || 0); return [(at[0] - since.x) * k, (at[2] - since.z) * k];
}
// O: at — глаз в мире; calm — без вспышек; home — { box: стены дома от глаза [x0, z0, x1, z1], k: 1 — он внутри, 0 — вышел }: в комнате полдня нет, а за окном он есть
export function eventNow(Z, O = {}) {
  if (typeof Z === 'number') Z = WX.noonStill(Z); const n = Z.out > 0 ? Math.max(Z.n, 1e-3) : Z.n, f = WX.skyNow.first >= 0 ? WX.firstAt(WX.skyNow.first) : null, b = WX.skyNow.bolt, neg = b && !O.calm && !WX.skyMem.sub && b.t < WX.SKY.STORM.NEG ? 1 : 0;       // подписчику «Дейли-Портик» молнии не отображаются; гром — на месте
  if (!f && !neg && !(n > 0)) return null;
  return { steam: f ? f.steam : 0, rim: f ? f.rim : 1, neg, noon: n, flow: Z.flow, reach: Z.reach, out: Z.out, grip: Z.grip, kick: O.home ? WX.NO_NOON.kick : Z.kick, at: O.at || [0, 21, 0], from: O.calm || !O.at ? [0, 0] : noonFrom(Z, O.at), rings: !O.calm && !(Z.still > 0.5), home: O.home || null, breath: Z.t > 0 && !O.calm ? Math.sin(Z.t * 1.15) : 0, face: n > 0 ? faceSheet() : null, axes: n > 0 ? (G.axes ||= faceAxes()) : null, tan: FACE_TAN, look: mix(FACE_LOOK, 1, sm(G.look)) };
}
// лицо солнца «едва различимо в мареве» (канон red-noon): тонкими линиями. Кто остановился и смотрит на него, видит всё отчётливее; пошёл или отвернулся — опять марево
export const FACE_LOOK = 0.3;
export function lookSun(dt, fwd, still, n) { const A = (G.axes ||= faceAxes()), at = n > 0.98 && still && fwd[0] * A[6] + fwd[1] * A[7] + fwd[2] * A[8] > 0.84; G.look = n > 0 ? cl(G.look + (at ? dt / 6 : -dt / 2.5)) : 0; return G.look; }

// ── молния ── цель — высокое (canon: «только в высокое: ЛЭП, колокольни, мачты»): из того, что стоит в сцене. Перед глазами — охотнее: её должно быть видно
// tops — [{ id, X, Y, Z }]; eye, fwd — взгляд
export function strikeAt(tops, eye, fwd, seed) {
  let s = seed || 1; const rnd = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647, fl = Math.hypot(fwd[0], fwd[2]) || 1; rnd(); rnd(); rnd();      // первые числа от малых номеров — почти нули
  const L = tops.map(q => { const dx = q.X - eye[0], dz = q.Z - eye[2], d = Math.hypot(dx, dz); return { q, d, c: (dx * fwd[0] + dz * fwd[2]) / (d * fl || 1) }; }).filter(o => o.d > 260 && o.d < 5200 && o.q.Y > 60);
  if (!L.length) return null;
  const w = L.map(o => (0.25 + 2 * Math.max(0, o.c - 0.4)) * (o.q.tall || 1) * Math.min(1, 1500 / o.d)); let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++;
  const T = L[i].q, P = [[T.X, T.Y, T.Z]], up = Math.max(1800, 1.4 * L[i].d), n = Math.min(48, Math.round(up / 118)); let x = T.X, z = T.Z;      // начало — выше кадра, как бы далеко ни било
  for (let k = 1; k <= n; k++) { const h = 34 + 60 * rnd(); x += (rnd() - 0.5) * h; z += (rnd() - 0.5) * h; P.push([x, T.Y + up * k / n, z]); }
  const legs = []; for (let j = 0; j < 4; j++) { const a = 3 + Math.floor(rnd() * 9), q = [P[a]]; let [bx, by, bz] = P[a]; for (let k = 0; k < 4; k++) { bx += (rnd() - 0.5) * 130; bz += (rnd() - 0.5) * 130; by -= 40 + 60 * rnd(); if (by < T.Y + 40) break; q.push([bx, by, bz]); } legs.push(q); }
  return { id: T.id, at: P[0], dist: L[i].d, path: P, legs };
}
// ломаные мира → треугольники кадра (x, y в точках, z — глубина, доля)
export function linesOf(paths, VP, w, h, wide) {
  const out = [], to = p => { const c = [0, 1, 2, 3].map(i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]); return c[3] < 4 ? null : [(c[0] / c[3] * 0.5 + 0.5) * w, (c[1] / c[3] * 0.5 + 0.5) * h, c[2] / c[3]]; };
  for (const [P, k0, k1] of paths) for (let i = 1; i < P.length; i++) {
    const a = to(P[i - 1]), b = to(P[i]); if (!a || !b) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = (i - 1) / (P.length - 1), v = i / (P.length - 1), ka = mix(k0, k1, u), kb = mix(k0, k1, v), wa = wide * ka, wb = wide * kb, nx = -dy / l / 2, ny = dx / l / 2;
    const A = [a[0] + nx * wa, a[1] + ny * wa, a[2], ka], B = [a[0] - nx * wa, a[1] - ny * wa, a[2], ka], C = [b[0] + nx * wb, b[1] + ny * wb, b[2], kb], D = [b[0] - nx * wb, b[1] - ny * wb, b[2], kb]; out.push(...A, ...B, ...C, ...C, ...B, ...D);
  }
  return new Float32Array(out);
}
// что показать от удара: b — skyNow.bolt с путём (b.hit), doors — двери [{ X, Y, Z, yaw }] вокруг; calm — без негатива, двери и молния — костью подольше
export function boltTris(b, F, w, h, doors, calm) {
  const S = WX.SKY.STORM, t = b.t, neg = !calm && t < S.NEG, len = calm ? S.BOLT * 1.6 : S.BOLT; if (t > len || !b.hit || WX.skyMem.sub) return [];
  const k = neg ? 1 : cl(1 - (t - S.NEG) / (len - S.NEG)), out = [], wide = Math.max(2, h / 200);
  out.push([linesOf([[b.hit.path, 1, 0.8], ...b.hit.legs.map(q => [q, 0.6, 0.15])], F.VP, w, h, neg ? wide * 1.6 : wide), neg ? 0 : 1, neg ? 2 : k * 1.4, false]);
  if (neg || calm) {                                                                       // «на кадр негатива контуром проступает скрытое — полуприкрытые входы изнанки»
    const L = doors.map(d => { const c = Math.cos(d.yaw || 0), s = Math.sin(d.yaw || 0), p = (x, y) => [d.X + x * c, d.Y + y, d.Z - x * s], W = d.w || 7, H = d.h || 20; return [[p(-W, 0), p(-W, H), p(W, H), p(W, 0), p(-W, 0)], 1, 1]; });
    out.push([linesOf(L, F.VP, w, h, Math.max(1.4, h / 330)), neg ? 0 : 1, calm ? k : 2, true]);
  }
  return out;
}
export const _film = FILM.M;
export const _sky = G;
export { WX };
