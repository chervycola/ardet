// ═══════════════════════════════════════
// ТЕАТР ТЕНЕЙ В МИРЕ — то, что связывает место с кадром (weave/THEATER_2027-01-01.md). Камень — theater.js, люди — stagelife.js и playact.js, время песни — play.js, слова и звук репетиции — playreh.js.
// Без ключа идёт тот же немой спектакль, что и был: смех, огонь, сидит, тишина (showTurn). Сел гость — фонарь слушается его взгляда: на кого смотришь, к тому и поворачивается, как рука (play.js handTo).
// Слов и звуков без ключа здесь нет. ?play=burns | cues | tag — репетиция.
// Строке места (town.js TOWN_BUILDS) отсюда идут: сборщик (buildTheater), живая мелочь (liveTheater), люди — каждый своей моделью (peopleFigs), огни (LAMPS), скамья и прилавок гардероба (seatTargets).
// ═══════════════════════════════════════
import { K, TH, SEAT, COAT, DESK, POSTER_AT, buildStone, chairForm, onStage, theaterFloor, THEATER_FEET } from './theater.js';
import { PARTS, coatAlone, thingsForm, allLife, grip, LANTERN } from './stagelife.js';
import { rig } from './actors.js';
import { silentFrame, aimLamp, markOf, inWorld, showTurn, viewerEyes, TURNS, PLACE } from './playact.js';
import { gazeAt, handTo, CAST } from './play.js';
import { makeRehearsal, playOn, playFlags } from './playreh.js';
import { sceneOf } from './deeds.js';

const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
// что сейчас на сцене: кадр — один на шаг мира, его делят все части. hand — рука с фонарём (сглаженная точка, куда он светит), to — куда велено, reh — репетиция, home — где стоит место в собранном мире
const NOW = { tk: null, Q: null, hand: {}, to: null, reh: null, home: null, seated: false, near: 1e9, people: -1e9, look: { id: null, side: null, near: [] }, dwell: 0, was: null, seen: null, moving: false, gone: false, behind: false, calm: false };
export function stageFrame(tk) {
  if (NOW.Q && NOW.tk === tk) return NOW.Q; const Q = NOW.reh && NOW.reh.on ? NOW.reh.frame(tk) : silentFrame(tk); let to = NOW.to ? NOW.hand.p || NOW.to : markOf(Q.sings || TURNS[showTurn(tk).turn]);
  if (Q.toHall > 0) to = to.map((v, i) => mix(v, PLACE.guest[i] - (i === 1 ? 14 : 0), sm(Q.toHall)));
  if (NOW.calm) { Q.laugh.sh *= 0.35; Q.laugh.shake = (Q.laugh.shake || 0) * 0.35; } aimLamp(Q, to); Q.spot = to; NOW.tk = tk; NOW.Q = Q; return Q;
}
// пламя фонаря — точка мира театра
const flameOf = Q => { const P = Q.lamp, g = grip(rig(P).arms[0]); return inWorld('lamp', P, [g[0], g[1] - LANTERN.DROP, g[2]]); };
const groundAt = g => (g(COAT.x / K, COAT.z / K) || 0) * K;              // пальто висит на своей земле, а не на сцене

// ── ФОРМА ── неподвижное — камень; без { live: true } — с людьми, как застал нулевой шаг, и со шторкой на фонаре: по этой форме меряют рост места
export function buildTheater(m, g = () => 0, opt = {}) { buildStone(m, g); m.push().scale(1 / K); onStage(m, 'sit'); chairForm(m); m.pop(); m.pop(); if (!opt.live) { const Q = silentFrame(0); Q.dim = 1; aimLamp(Q, markOf('laugh')); allLife(m, Q, 0, false, groundAt(g)); } return m; }
// живое места: люди и мелочь (стул, чашка, чайник, звонок, дым) — своими моделями (peopleFigs), и здесь тогда пусто; где моделей нет — в глазах съевшего хлеб (eatghost.js), на стенде, в проверке — всё здесь. NOW.people — шаг, на котором
// сцена в последний раз спрашивала про людей, хотя бы и ушедших от огня (null — только что собрана, ещё не спрашивала)
export function liveTheater(m, tk, E, g = () => 0) { const Q = stageFrame(tk); if (NOW.people !== null && Math.abs(tk - NOW.people) > 240) allLife(m, Q, tk, false, groundAt(g)); return m; }
// люди: у каждого своя модель и свой такт — кто играет, собирается каждый кадр, кто дышит — через четыре; издали — реже и проще; за спиной у гостя — раз в десять. Дошёл огонь (quiet) — тают точками, как все здесь; уже горело, когда мир собрался, — их нет
const NEAR = 190, FADE = 1.4, pace = d => (d > 1400 ? 90 : d > 700 ? 24 : d > 340 ? 7 : d > NEAR ? 3 : 0), FORMS = { ...Object.fromEntries(Object.entries(PARTS).map(([key, f]) => [key, (m, Q, near, tk, g, d) => f(m, Q, near, tk, key === 'lamp' ? cl((d - 110) / 300, 0, 2.6) : 0)])), coat: (m, Q, near, tk, g) => coatAlone(m, Q, near, groundAt(g)), things: (m, Q, near, tk) => thingsForm(m, Q, tk, false) };
export const PEOPLE = Object.keys(FORMS);
export function peopleFigs(p, l, k, gm, quiet = null) {
  const go = { at: null, seen: false }, now = () => (NOW.tk === null ? 0 : NOW.tk / 60), left = () => { if (!quiet || !quiet()) { go.at = null; return 1; } if (go.at === null) go.at = go.seen ? now() : -1e9; return 1 - (now() - go.at) / FADE; };
  const plays = key => !!NOW.Q && (key === 'lamp' ? NOW.moving || NOW.Q.acts.includes('lamp') : NOW.Q.acts.includes(key));
  NOW.people = null; return PEOPLE.map(key => ({ p, yaw: 0, l, own: 'play:' + key, n: 0, alive: false, every: d => (left() < 1 ? 0 : pace(d) || (NOW.behind ? 9 : key === 'things' || plays(key) ? 0 : 4)), look: { get sift() { return cl(left()); } }, away: () => { if (NOW.tk !== null) NOW.people = NOW.tk; return (NOW.gone = left() <= 0); },
    build: (m, tk, _l, E) => { const Q = stageFrame(tk), d = Math.hypot(E.ex - p[0], E.ez - p[2]); if (!quiet || !quiet()) go.seen = true; if (Q[key] && Q[key].away) return; m.push().scale(k / K); FORMS[key](m, Q, d < NEAR, tk, gm, d); m.pop(); } }));
}
// свет: пламя фонаря — у руки, пятно — там, куда он светит, и слабее — на полпути; у пальто — со стороны того, кто за ним пришёл: фонарь за его спиной, и лицевая сторона была бы чёрной. Шторка закрыта — темно
const light = (r, f) => ({ r: r / K, k: 1, x: 0, y: 0, z: 0, flicker: 0.03, dot: false, stop: () => 0, at: () => { const Q = NOW.Q || stageFrame(0), [x, y, z, k] = f(Q, flameOf(Q), Q.spot); return { x: x / K, y: y / K, z: z / K, k: k * (1 - 0.97 * (Q.dim || 0)) }; } });
const along = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
export const LAMPS = [light(40, (Q, f) => [f[0], f[1] + 1, f[2], 0.95 + 0.25 * (Q.lift || 0)]), light(37, (Q, f, to) => { const d = Math.hypot(f[0] - to[0], f[2] - to[2]) || 1, k = Math.min(0.5, 7 / d), p = along(to, f, k), c = sm(1.4 - Math.hypot(to[0] - COAT.x, to[2] - COAT.z) / 14); return along([p[0], Math.max(to[1] + 7, TH.TOP + 15), p[2], 1.15 + 0.3 * (Q.lift || 0)], [COAT.x + 5, 20, COAT.z + 12, 1.05 + 0.7 * (Q.lift || 0)], c); }), light(27, (Q, f, to) => { const p = along(to, f, 0.5); return [p[0], TH.TOP + 13, p[2], 0.42]; })];
// скамья: подушка на третьем ряду. F — сел, ещё раз F или шаг — встал (main.js sitDown, ACT.use). Прилавок гардероба: E — те же слова, что у дела на сцене (useActions.js theater_stage): с гардероба они и начинаются.
// q — { S, ZS, p, gx, gy, k, mid, spot, l }: место в собранном мире; отсюда же берёт оси ход (makeTheater)
export const SEAT_ID = 'theater_seat', DESK_ID = 'theater_desk', SEAT_R = 34, DESK_R = 46;
export function seatTargets(q) {
  const { S, ZS, p, gx, gy, k, spot, l } = q, u = k / K, seat = { x: gx + SEAT.at[0] * u, y: gy + SEAT.at[1] * u / ZS, yaw: SEAT.yaw, pitch: SEAT.PITCH }, r = SEAT.R + 2, near = () => Math.hypot(S.x - seat.x, (S.y - seat.y) * ZS) < SEAT_R, whole = () => !(spot && spot.lit()) && !S.seated; NOW.home = { x: gx, y: p[1], z: gy, p, mid: q.mid, y2: v => gy + v / ZS };
  return [{ id: SEAT_ID, X: p[0] + Math.cos(SEAT.A) * r * u, Y: p[1] + (TH.H0 + TH.DH * SEAT.ROW + 1.5) * u, Z: p[2] + (TH.Z - Math.sin(SEAT.A) * r) * u, name: '', look: '', r: 12, size: 7, seat, useLabel: '⌂ сесть', get use() { return !S.seated && near() ? 'sit' : null; }, shown: () => whole() && near() },
    { id: DESK_ID, X: p[0] + DESK.x * u, Y: p[1] + 14 * u, Z: p[2] + DESK.z * u, name: l ? l.name : '', look: sceneOf('theater_stage').look, r: 12, size: 10, shown: () => whole() && Math.hypot(S.x - gx - DESK.x * u, (S.y - gy) * ZS - DESK.z * u) < DESK_R },
    ...(l ? [{ id: 'theater', X: p[0] + POSTER_AT.x, Y: p[1] + 24, Z: p[2] + POSTER_AT.z, name: l.name, look: l.look, r: 14, size: 20, shown: () => whole() && Math.hypot(S.x - gx - POSTER_AT.x, (S.y - gy) * ZS - POSTER_AT.z) < 90 }] : [])];
}

// подделка и здесь (src/content/potemkin.js theater), но шов её — на афише: там он и написан, «сквозь бумагу». Решетом по всей сцене он лёг бы на представление — на него смотрят не отрываясь
export function seamOnPoster(L) { const f = L.find(q => q.id === 'theater'), H = NOW.home; if (f && H) Object.assign(f, { X: H.p[0] + POSTER_AT.x, Z: H.p[2] + POSTER_AT.z, R: 24 }); }

// ── ХОД ── h: { Q — адрес, S, R, ZS, calm, tk — остановленный шаг или null, mid — где собран мир, sit(seat), foot(x, y) }
export function makeTheater(h) {
  const at = () => { const H = NOW.home, c = h.mid(); return H && H.mid[0] === c[0] && H.mid[1] === c[1] ? H : null; }, H = { ...h, at, at3: () => (at() || { p: [0, 0, 0] }).p, now: NOW };
  NOW.calm = !!h.calm; const reh = NOW.reh = playOn(h.Q) ? makeRehearsal(H) : null, DWELL = 0.22, SIGNS = 3;
  // гость на скамье; clean — досмотрел подписи: SIGNS секунд они ещё стоят, дальше кадр чист. Взглянул на другую вещь — её имя снова на три секунды
  const sat = () => { const S = h.S(), o = at(); return !!o && !!S.seated && Math.hypot(S.x - o.x - SEAT.at[0], (S.y - o.y2(SEAT.at[1])) * h.ZS) < 4; }; let read = 0, of = null;
  return {
    reh, now: NOW, look: () => NOW.look, sat, clean: () => read > SIGNS,
    step(dt) {
      const S = h.S(), o = at(); read = sat() && S.focus === of ? read + dt : 0; of = S.focus; const e = o && [S.x - o.x, S.camY - o.y, (S.y - o.z) * h.ZS]; if (!e || Math.abs(e[0]) + Math.abs(e[2]) > 900) { NOW.to = null; NOW.hand = {}; NOW.seen = null; NOW.near = 1e9; if (reh) reh.step(dt, e || [0, 0, 1e4]); return; } NOW.seated = !!S.seated; NOW.near = Math.hypot(e[0], e[2] - TH.Z);
      { const a = S.yaw - Math.atan2(e[0], TH.Z - e[2]); NOW.behind = NOW.near > TH.R + 8 && Math.cos(a) < 0.1; } if (reh) reh.step(dt, e); const on = !!(reh && reh.on), tk = h.tk() ?? S.t * 60, marks = Object.fromEntries((on && reh.stands ? ['coat', ...CAST] : CAST).filter(id => !(NOW.Q && NOW.Q[id] && NOW.Q[id].away)).map(id => [id, markOf(id)]));
      // на кого смотрит: мимолётный взгляд фонаря не дёргает — DWELL секунд; ни на кого — фонарь у того, чей черёд. На репетиции он сам идёт к поющему, а гость ведёт его, когда повернул голову (playreh.js led)
      const L = gazeAt(e, S.yaw, S.pitch, marks); NOW.look = L; if (L.id !== NOW.was) { NOW.was = L.id; NOW.dwell = 0; } else NOW.dwell += dt; if (!((S.seated || on) && NOW.near < 220)) NOW.seen = null; else if (NOW.dwell > DWELL) NOW.seen = L.id;
      { const id = (on && !reh.led() && reh.singer()) || NOW.seen || (on && reh.singer()) || TURNS[showTurn(tk).turn]; NOW.to = on && NOW.Q && NOW.Q.mark ? NOW.Q.mark : markOf(id, (NOW.Q && NOW.Q[id]) || {}); } const was = NOW.hand.p ? NOW.hand.p.slice() : null, p = handTo(NOW.hand, NOW.to, dt); NOW.moving = !was || Math.hypot(p[0] - was[0], p[2] - was[2]) > 0.004;
    },
    draw(F) { if (reh) reh.draw(F); },
  };
}
export { showTurn, viewerEyes, theaterFloor, THEATER_FEET, playFlags, playOn, NOW as _now };
