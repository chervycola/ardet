// ═══════════════════════════════════════
// ПОГОДА · ГОРОДОК — что вещи городка делают в дождь, на солнце и после подлинника (свод — skythings.js, правила — weave/SKY_3D_2026-12-31.md). Вещь исполняет то,
// что о ней сказано в утверждённом тексте; новых слов нет. Русло, озеро и церковь отвечают в своих файлах (townfar.js liveRiverbed, lakeBeads; town.js liveChurch): там
// меняется сама форма. Здесь — живое у прочих мест и новая вещь:
//   костёр — «Дождь до огня не долетает: капли кончаются над камнями, в кольце сухо» (relooks.js:22): где капля кончилась — нитка пара;
//   канцелярия — ходатайство в рамке (world_folk.js:97) погашено, когда дождь состоялся; о каждом красном полдне — акт на доске (noonAct.js);
//   колодец — «Цепь мокрая всегда» (looks.js:18); «Ворот накрыт дощечкой от дождя… гвозди проржавели насквозь» (relooks.js:49);
//   транспарант — «Буквы оплыли от дождей, но читаются» (looks.js:30);
//   пифос — «Днём солнце заходит в горло до самого дна. Его здесь никто не заслоняет» (relooks.js:29), «...солнца не заслоняй...» (whisper.js:60);
//   ЛЭП — «Один ещё гудит, хотя ток отключили одиннадцать лет назад» (looks.js:195): ударила молния — секунду гудит по-настоящему;
//   sky_post — остановка солнца: прогноз и расписание (IRONY_DEVICES И-18, И-17).
// o у живого — { l — место, g(x, z) — земля от подошвы, x, y, z — глаз странника от неё }; меры — мира: единица — семь сантиметров.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { AIR } from './skyair.js';
import { T, hh, TAU, RED_S } from './inks.js';
import { PAINT, skin, paper, bars, turned, handLines, rnd, frame, rule } from './ink.js';
import { setType } from './type.js';
import { front, PERMIT, BANNER_WORDS } from './townink.js';
import { WELL, roofAt } from './q_well.js';
import { PITH, drips } from './q_pithos.js';
import { plGeom, PL_BOLT } from './townroad_a.js';
import { grain, play, panOf, backOf } from './oversound.js';
import { ready } from './undersound.js';
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const LINE = { tone: 1, code: C.BONE, emis: 0 }, SHADE = { tone: 0, code: C.NIGHT, emis: 0 };
// пар и свет растром: своей светлотой, без контура
const mist = a => ({ tone: 0, code: C.GROUND, emis: a, id: 0 });
// «вешают не на глазах» (noonAct.js): точка x, z от подошвы не в кадре — далеко или мимо взгляда
export const unseen = (o, E, x, z) => { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), f = Math.hypot(E.fx || 0, E.fz || 0) || 1; return d > 620 || (dx * (E.fx || 0) + dz * (E.fz || 0)) / ((d || 1) * f) < 0.5; };

// ── КОСТЁР ── над огнём дождю нет хода (rainfall.js uDryAt): капля кончается над камнями — и над тем же камнем встаёт короткая нитка пара: снизу сплошная, выше рвётся точками.
// Разом одна-две, вразнобой; огонь о дожде не знает
export const WISPS = 3;
export function wisp(i, t) { const P = 2.7 + 1.1 * i, c = t / P + i * 0.37, n = Math.floor(c), u = (c - n) * P / 1.9; return u >= 1 ? null : { a: hh(n % 997, i, 81) * TAU, r: 15.5 + 5 * hh(n % 991, i, 83), h: 5.2 + 1.6 * hh(n % 983, i, 85), u, s: (n % 977) + i * 31 }; }
export function liveFireSteam(m, tk, A, o, mem, E = {}) {
  if (A.rain < 0.12 || Math.hypot(o.x, o.z) > 420) return; const x0 = FIRE_PARTS.FX - o.l.w / 2, z0 = FIRE_PARTS.FY - o.l.h, y0 = o.g(x0, z0), wx = E.wx || 0;
  for (let i = 0; i < WISPS; i++) {
    const w = wisp(i, A.t); if (!w || hh(w.s, 5, 87) > 0.4 + 0.6 * A.drops) continue;
    const X = x0 + Math.cos(w.a) * w.r, Z = z0 + Math.sin(w.a) * w.r, lo = 8 * sm((w.u - 0.4) / 0.6), hi = 2.5 + 14.5 * w.u ** 0.65, fade = Math.min(1, w.u * 8) * (1 - sm((w.u - 0.55) / 0.45));
    const at = v => { const h = mix(lo, hi, v); return [X + Math.sin(h * 0.62 + w.s) * (0.2 + 0.13 * h) + wx * h * 0.35, y0 + w.h + h, Z + Math.cos(h * 0.5 + w.s * 1.7) * (0.1 + 0.07 * h)]; }, R = v => 0.66 * Math.sin(Math.PI * (0.08 + 0.8 * v)) * (0.45 + 0.55 * fade);
    for (const [v0, v1, a] of [[0, 0.6, 1], [0.6, 0.83, 0.6], [0.83, 1, 0.3]]) { const e = a * fade; if (e < 0.07) continue; m.tube(Array.from({ length: 6 }, (_, k) => at(mix(v0, v1, k / 5))), k => R(mix(v0, v1, k)), 5, a === 1 && fade > 0.75 ? { ...LINE, id: 238 } : mist(e)); }
  }
}

// ── КАНЦЕЛЯРИЯ ── меры стены — рисунка (models.js buildOffice, ×2)
const OFF = 2;
// печать «ПОГАШЕНО»: овал и слово, киноварью; краска легла неровно — как на листе обмера (plan.js QUENCHED); поле печати — от середины
export function quenched(m, at, { x, y, w, h, rot, seed = 1, o = RED_S, n = 0.02 }) {
  const f = turned(at, x, y, rot), id = m.id(), O = { ...o, id }, K = skin(m, f), A = m.st8(O), R = rnd(seed), N = 60, P = k => [Math.cos(k / N * TAU) * w / 2, Math.sin(k / N * TAU) * h / 2];
  for (let k = 0, run = 0; k < N;) { const e = Math.min(N, k + [17, 9, 20, 9, 5][run++ % 5]); K.strip(Array.from({ length: e - k + 1 }, (_, i) => P(k + i)), t => { const v = h * 0.034 * (0.75 + 0.5 * Math.sin(t * 3 + run)); return [v, v]; }, n, A); k = e + 1; }                 // между мазками овала — просвет
  setType(m, f, 'ПОГАШЕНО', O, { face: 'poster', h: h * 0.52, x: 0, y: -h * 0.26, align: 'c', track: 0.07, fit: w * 0.78, n });
  // подушка сухая: у одного края краска не взялась
  const B = m.st8({ ...PAINT.old, id }); for (let i = 0; i < 9; i++) { const a = -0.42 + 0.3 * R(), r = 0.02 + 0.035 * R(); K.dot(w * a, h * (R() - 0.5) * 0.6, h * r, n + 0.012, B, 5, 0.6); }
}
// листы актов на доске: верхний — свежий, прежние — бледнее, краем из-под него (sprites/locations/canon.js officeActs). Слов на листках нет: они в осмотре
export const ACT = { x: 34.9, y: 14.7, z: -2.34, w: 3.5, h: 5.4 };
const FADE = [{ o: PAINT.paper, ink: PAINT.black, red: RED_S }, { o: { tone: 0.62, code: 0, emis: 0 }, ink: PAINT.ash, red: { tone: 0.5, code: C.CINNABAR_RASTER, emis: 0 } }, { o: { tone: 0.44, code: 0, emis: 0 }, ink: PAINT.dim, red: { tone: 0.34, code: C.CINNABAR_RASTER, emis: 0 } }];
export function actSheets(m, acts) {
  const at = front(ACT.x, ACT.y, ACT.z), n = acts.length;
  acts.forEach((day, i) => { const old = n - 1 - i, F = FADE[Math.min(2, old)], id = m.id(), dx = [0, -0.55, 0.35][old] || 0, dy = [0, -0.6, -1.05][old] || 0;
    const S = paper(m, at, { x: dx, y: dy, w: ACT.w, h: ACT.h, seed: 700 + day % 97, torn: 0.1, rot: [0.025, -0.05, 0.045][old] + 0.02 * (hh(day, 1, 89) - 0.5), n: 0.05 + 0.06 * i, o: { ...F.o, id } });
    bars(m, S, { ...F.ink, id }, { x: 0.45, y: ACT.h - 1.0, w: 2.6, rows: 1, t: 0.3, seed: 3 + day % 7, justify: true }); bars(m, S, { ...F.ink, id }, { x: 0.45, y: ACT.h - 1.95, w: 2.6, rows: 4, lead: 0.56, t: 0.15, seed: 5 + day % 11 });
    { const K = skin(m, S), A = m.st8({ ...F.red, id }), cx = 2.35, cy = 0.95, N = 14; K.strip(Array.from({ length: N + 1 }, (_, k) => [cx + Math.cos(k / N * TAU) * 0.62, cy + Math.sin(k / N * TAU) * 0.62]), () => [0.06, 0.06], 0.02, A); K.strip([[cx - 0.36, cy - 0.1], [cx + 0.34, cy + 0.14]], () => [0.08, 0.08], 0.02, A); if (!old) K.dot(1.7, ACT.h - 0.32, 0.17, 0.05, A, 7); }
  });
}
export function liveOffice(m, tk, A, o, mem, E = {}) {
  if (Math.hypot(o.x, o.z) > 700) return; const acts = A.acts || [];
  // к началу захода всё записанное уже висит; новое — когда на стену не смотрят
  if (mem.done === undefined) { mem.done = !!A.done; mem.acts = acts.slice(); }
  else { if (A.done && !mem.done && unseen(o, E, (PERMIT.x + PERMIT.w / 2) * OFF, 0)) mem.done = true; if (acts.join() !== mem.acts.join() && unseen(o, E, 71, -6)) mem.acts = acts.slice(); }
  m.push().scale(OFF);
  // погашено прямо по стеклу, поперёк, и краем — на раму: в рамку за этим лезть не стали
  if (mem.done) quenched(m, front(PERMIT.x, PERMIT.y, 0), { x: PERMIT.w * 0.55, y: PERMIT.h * 0.47, w: PERMIT.w * 1.06, h: 1.5, rot: 0.33, seed: 7, n: 0.62 });
  if (mem.acts.length) actSheets(m, mem.acts);
  m.pop();
}
liveOffice.always = true;

// ── КОЛОДЕЦ ── капля сходит по цепи звено за звеном, повисает и падает; где дно — слышно не сразу
export const DRIP = { T: 5.2, RUN: 1.5, HANG: 2.1, FALL: 2.45, DEEP: 0.95 };
// t — секунды; отдаёт { n — которая, y — где сейчас (null — упала), r — величина }; late — насколько она опоздала к своему сроку
const late = n => 0.9 * hh(n % 991, 1, 91);
export function drip(t) { const n = Math.floor(t / DRIP.T), u = t - n * DRIP.T - late(n); const top = WELL.CHAIN[1] - 2.5 - 3 * hh(n % 983, 2, 91), low = WELL.CHAIN[0] + 0.5; if (u < 0 || u > DRIP.FALL) return { n, y: null, r: 0 };
  if (u < DRIP.RUN) { const k = u / DRIP.RUN * 5, s = Math.floor(k); return { n, y: mix(top, low, (s + sm((k - s) * 2.2)) / 5), r: 0.2 + 0.06 * s / 5 }; }                // по звеньям — рывками
  if (u < DRIP.HANG) return { n, y: low - 0.35 * sm((u - DRIP.RUN) / (DRIP.HANG - DRIP.RUN)), r: 0.26 + 0.12 * (u - DRIP.RUN) }; const f = u - DRIP.HANG; return { n, y: low - 0.35 - 120 * f * f, r: 0.3 }; }
const PLINK = [0.5, b => b.drops(1, 1, 620, 860, 0.004).drops(0.35, 2, 900, 1500, 0.05, 0.02).hit(0.12, [[210, 1, 0.05], [330, 0.6, 0.04]], 4)];
// со щепы в дождь капает: на венец, за ним — на землю
const WELL_EAVES = [-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => roofAt(-0.92 + i * 0.23, 1.06, s))), wellFloor = (x, z) => (Math.hypot(x, z) < 10.3 ? 14 : 0);
export function liveWell(m, tk, A, o, mem, E = {}) {
  const d = Math.hypot(o.x, o.z); if (d > 330) return; const q = drip(tk / 60);
  if (q.y !== null && q.y > 2) { const r = q.r; m.push().move(0, q.y, WELL.CZ + 0.42).lathe([[0, -r * 1.1], [r, 0], [r * 0.6, r * 1.1], [0, r * 2]], 5, { smooth: true, ...LINE, id: 220 }).pop(); }                          // звенья блестят сами (q_well.js)
  if (mem.n !== undefined && mem.n !== q.n && d < 130 && ready()) { const dx = -o.x, dz = -o.z, yaw = E.yaw || 0, lv = 0.07 * (1 - d / 130) ** 1.2; for (const [at, k] of [[0, 1], [0.17, 0.4], [0.36, 0.18]]) play(grain('well_plink', PLINK, 4), { at: late(q.n) + DRIP.HANG + DRIP.DEEP + at, lv: lv * k, rate: 0.9 - 0.05 * at, pan: panOf(dx, dz, yaw), back: backOf(dx, dz, yaw), top: 2600 - 2200 * at }); }
  mem.n = q.n;
  if (A.rain > 0.1 && d < 200) drips(m, WELL_EAVES, wellFloor, A.t, A.rain);
  // гвозди: в дождь из-под каждого по стойке ползёт потёк; высох — остался прежний, короткий (он в форме)
  if (A.wet > 0.02) for (const [i, [x, y, z]] of WELL.NAILS.entries()) { const L = (3.5 + 5.5 * hh(i, 1, 93)) * sm(A.wet * 1.5 - 0.2 * hh(i, 2, 93)); if (L < 0.4) continue; const w = 0.17, P = k => x + 0.12 * Math.sin(k * 5 + i * 2); let p0 = null;
    const Z = v => (v > WELL.LIP ? z + 0.05 : 0.88);                                         // сперва по лобовой доске, с её края — по стойке
    for (let k = 0; k <= 7; k++) { const v = k / 7, p = [P(v), y - L * v, w * (1 - 0.5 * v)]; if (p0) { const q = Z((p[1] + p0[1]) / 2); m.quad([p[0] - p[2], p[1], q], [p[0] + p[2], p[1], q], [p0[0] + p0[2], p0[1], q], [p0[0] - p0[2], p0[1], q], { ...LINE, id: 222 }); } p0 = p; }
    if (A.rain > 0.1) { const c = (A.t * 0.6 + hh(i, 3, 93)) % 1, v = y - L * c; m.box(P(c) - 0.2, v - 0.5, Z(v), P(c) + 0.2, v, Z(v) + 0.12, { ...LINE, id: 222 }); } }
}
liveWell.always = true;

// ── ТРАНСПАРАНТ ── низ каждого мазка: оттуда и течёт. Подтёки те же, что нарисованы в сухую, только длиннее; сохнут — с конца
const BK = 1.2;
export const RUNS = BANNER_WORDS.flatMap(([text, q, o, rate], w) => {
  let { lines, w: W } = handLines(text, q.h, q), h = q.h; if (q.fit && W > q.fit) { h *= q.fit / W; ({ lines } = handLines(text, h, q)); }
  const P = lines.map(L => L.reduce((a, p) => (p[1] < a[1] ? p : a))).filter(p => p[1] < h * 0.35).sort((a, b) => a[0] - b[0]), out = []; for (const p of P) if (!out.length || p[0] - out[out.length - 1][0] > 1.7) out.push(p);
  return out.map(([x, y], i) => ({ x: q.x + x, y: q.y + y, L: 1.2 + 4.6 * hh(i, w, 95) ** 1.3, w: 0.2 + 0.16 * hh(i, w, 97), o, rate: 0.7 + 0.6 * hh(i, w, 99) * rate, s: i + w * 20 }));
});
export const runLen = (q, wet) => q.L * sm(cl(wet * 3 * q.rate));
export function liveBanner(m, tk, A, o) {
  if (!(A.wet > 0.01) || Math.hypot(o.x, o.z) > 560) return; const TY = 36, sag = x => 2.6 * Math.sin(Math.PI * (x + 110) / 220), id = 230;
  m.push().scale(BK);
  for (const q of RUNS) { const L = Math.min(runLen(q, A.wet), q.y - 0.3); if (L < 0.15) continue; const at = (u, v) => [u, TY + v - sag(u), 0.25], ink = { ...q.o, id }; let p0 = null;
    for (let k = 0; k <= 4; k++) { const v = k / 4, x = q.x + 0.16 * Math.sin(v * 4 + q.s), w = q.w * (1 - 0.45 * v), p = [at(x - w, q.y - L * v), at(x + w, q.y - L * v)]; if (p0) m.quad(p[0], p[1], p0[1], p0[0], ink); p0 = p; }
    { const x = q.x + 0.16 * Math.sin(4 + q.s), r = q.w * 0.95, y = q.y - L; m.poly(Array.from({ length: 6 }, (_, k) => at(x + Math.cos(k / 6 * TAU) * r, y + Math.sin(k / 6 * TAU) * r * 1.5)), ink); } }
  m.pop();
}

// ── ПИФОС ── свет в горле — тот, что прошёл бы в него от солнца: от каждой точки зева — луч до стенки. Идёт за солнцем: утром на западной стенке, в полдень глубоко, у самого
// дна, к вечеру — на восточной. Встал между солнцем и горлом — внутри темно, отошёл — опять светло: уговор Диогена с Александром. Солнце здесь днём стоит почти над головой;
// для горла оно вдвое ниже (lowSun) — иначе свет не шёл бы дальше губы, а заслонить его было бы нечем
export const lowSun = sun => { const h = Math.hypot(sun[0], sun[2]) || 1, e = cl(Math.atan2(sun[1], h) * 0.5, 0.2, 0.7), c = Math.cos(e); return [sun[0] / h * c, Math.sin(e), sun[2] / h * c]; };
const MOTES = 22, NEAR = [5, 20], FAR = [3, 14], FACET = Math.cos(Math.PI / PITH.N);        // зев — кольцами и дольками, вблизи чаще: по ним идёт край тени; стенка — гранями: их середины ближе к оси, чем круг
// радиус полости на высоте y по оси пифоса
const cave = y => { const P = PITH.IN; if (y >= P[0][1]) return P[0][0]; for (let k = 0; k < P.length - 1; k++) if (y <= P[k][1] && y >= P[k + 1][1]) return mix(P[k][0], P[k + 1][0], (P[k][1] - y) / (P[k][1] - P[k + 1][1])) * FACET - 0.05; return 0; };
// оси пифоса в мире: поперёк, к зеву, вбок
export const pithAxes = () => { const c = Math.cos(PITH.YAW), s = Math.sin(PITH.YAW), ct = Math.cos(PITH.TILT), st = Math.sin(PITH.TILT); return [[st * c, -ct, st * s], [ct * c, st, ct * s], [-s, 0, c]]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// куда ляжет свет: точки зева p и стенки h, в осях пифоса; null — солнце в горло не смотрит; s0 — к солнцу
export function sunIn(s0, [J, K] = FAR) {
  const s = pithAxes().map(e => dot(s0, e)); if (s[1] < 0.1) return null; const lip = PITH.IN[0], y0 = lip[1] - 0.05, bed = PITH.IN[PITH.IN.length - 1][1] + 0.12, G = [];
  const out = (p, t) => { const y = p[1] - s[1] * t; return y < bed || Math.hypot(p[0] - s[0] * t, p[2] - s[2] * t) >= cave(y); };
  for (let j = 0; j <= J; j++) for (let k = 0; k < (j ? K : 1); k++) {
    const a = k / K * TAU, r = lip[0] * 0.94 * j / J, p = [Math.sin(a) * r, y0, Math.cos(a) * r]; let t = 0; while (t < 40 && !out(p, t)) t += 0.6; let lo = Math.max(0, t - 0.6), hi = t; for (let i = 0; i < 6; i++) { const q = (lo + hi) / 2; if (out(p, q)) hi = q; else lo = q; }
    G.push({ p, h: [p[0] - s[0] * lo, p[1] - s[1] * lo, p[2] - s[2] * lo] });
  }
  return G;
}
// заслонил ли: q — точка зева в мире, s — к солнцу (lowSun), [x, z] — где стоит странник, low — где его ступни. Тень — его: плечи, шея, голова
export function shaded(q, s, x, z, low = 0) {
  const h = Math.hypot(s[0], s[2]) || 1, ux = s[0] / h, uz = s[2] / h, dx = x - q[0], dz = z - q[2], d = dx * ux + dz * uz; if (d < 0) return false; const off = Math.abs(dx * uz - dz * ux), y = q[1] + d * s[1] / h - low; return y < 17.5 ? off < 4.5 : y < 19.6 ? off < mix(4.5, 1.3, (y - 17.5) / 2.1) : off * off + (y - 21.6) ** 2 < 6;
}
export function livePithos(m, tk, A, o, mem, E = {}) {
  if (!E.sun || !(A.clear > 0.35) || Math.hypot(o.x, o.z) > 300) return; const s = lowSun(E.sun), grid = Math.hypot(o.x, o.z) < 80 ? NEAR : FAR, G = sunIn(s, grid); if (!G) return;
  const [J, K] = grid, ax = pithAxes(), B = PITH.AT, W = p => [0, 1, 2].map(i => B[i] + ax[0][i] * p[0] + ax[1][i] * p[1] + ax[2][i] * p[2]), at = (j, k) => G[j ? 1 + (j - 1) * K + k % K : 0], ink = A.clear < 0.92 ? mist(0.9 * sm((A.clear - 0.35) / 0.57)) : { ...LINE, id: 240 }, low = o.g(o.x, o.z);
  m.push().move(...B).rotY(-PITH.YAW).rotZ(PITH.TILT - Math.PI / 2);
  // клетка света: вся на свету, вся в тени или по ней идёт край — тогда делится начетверо, до двух раз: у тени плечи и голова, а не зубцы
  const mid = (a, b) => ({ p: a.p.map((v, i) => (v + b.p[i]) / 2), h: a.h.map((v, i) => (v + b.h[i]) / 2) }), dark = q => shaded(W(q.p), s, o.x, o.z, low), close = grid === NEAR;
  const cell = (a, b, c, d, deep) => { const e = mid(mid(a, b), mid(c, d)), n = [a, b, c, d].filter(dark).length + (dark(e) ? 1 : 0); if (n === 5) return; if (!n || !deep) { if (n < 3) m.poly([a.h, b.h, c.h, d.h], ink); return; } const ab = mid(a, b), bc = mid(b, c), cd = mid(c, d), da = mid(d, a); cell(a, ab, e, da, deep - 1); cell(ab, b, bc, e, deep - 1); cell(e, bc, c, cd, deep - 1); cell(da, e, cd, d, deep - 1); };
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) cell(at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1), close ? 2 : 0);
  // в луче ходит пыль: выметено, а она всё поднимается. Крупинка — на пути луча от зева к стенке; заслонили солнце — её не видно
  if (close && A.clear > 0.8) { const o = { ...LINE, id: 241 }, t = tk / 60; for (let i = 0; i < MOTES; i++) { const q = at(1 + Math.floor(hh(i, 1, 131) * (J - 1)), Math.floor(hh(i, 2, 131) * K)), c = (hh(i, 3, 131) + t * (0.011 + 0.012 * hh(i, 4, 131))) % 1, v = 0.06 + 0.88 * c, w = 0.5 * Math.sin(t * 0.31 + i * 1.7), p = q.p.map((a, n) => mix(a, q.h[n], v) * (n === 1 ? 1 : 0.92) + (n === 0 ? w : n === 2 ? 0.4 * Math.cos(t * 0.27 + i) : 0)); if (Math.hypot(p[0], p[2]) > cave(p[1]) - 0.2 || dark(q)) continue; const r = 0.05 + 0.05 * hh(i, 5, 131); m.quad([p[0] - r, p[1], p[2]], [p[0], p[1] - r, p[2] - r], [p[0] + r, p[1], p[2]], [p[0], p[1] + r, p[2] + r], o); } }
  m.pop();
}
livePithos.always = true;

// ── ЛЭП ── удар молнии: секунду по проводам идёт настоящий ток — на оборванных концах искра, провод у ног дрожит (townroad_a.js plHum) и гудит на слух; потом тихо
const BUZZ = [1.25, b => b.rub(1, [[100, 1, 0.05], [200, 0.8, 0.04], [300, 0.6, 0.03], [500, 0.35, 0.02], [900, 0.2, 0.01]], 100, 1.05, 0, u => Math.min(1, (1 - u) * 6, 0.4 + u * 4), 0).hiss(0.12, 1800, 7000, 1, 0, 0.1, 0.6, 100)];
export function liveLine(m, tk, A, o, mem, E = {}) {
  const hit = A.bolt < PL_BOLT.LIVE, d = Math.hypot(o.x, o.z); if (!hit) { mem.on = false; return; } if (d > 900) return;
  if (!mem.on) { mem.on = true; if (A.bolt < 0.4 && d < 420 && ready()) { const dx = -o.x, dz = -o.z; play(grain('pl_buzz', BUZZ, 3), { lv: 0.1 * (1 - d / 420), pan: panOf(dx, dz, E.yaw || 0), back: backOf(dx, dz, E.yaw || 0) }); } }
  const G = plGeom(mem.g ||= (x, z) => o.g(x, z)), n = Math.floor(A.bolt * (A.calm ? 4 : 18)); for (const [i, [x, y, z]] of [G.hung.map((v, k) => v - (k === 1 ? 6 : 0)), [-48 - 24 - 3, G.armL - 26, G.zp + 2], [-48 - 3 + 1, G.armL - 11, G.zp + 2]].entries()) {
    if (hh(n, i, 101) < 0.3) continue; const r = (1.2 + 3.4 * hh(n, i, 103)) * (1 - 0.6 * A.bolt / PL_BOLT.LIVE), a0 = hh(n, i, 105) * TAU; for (let k = 0; k < 5; k++) { const a = a0 + k / 5 * TAU + hh(n, k, 107) * 0.6, l = r * (0.5 + 0.9 * hh(n + k, i, 109)), c = Math.cos(a), s = Math.sin(a); m.poly([[x - s * 0.22, y + c * 0.22, z], [x + s * 0.22, y - c * 0.22, z], [x + c * l, y + s * l, z + (hh(k, n, 111) - 0.5) * l]], { ...LINE, id: 250 }); } }
}

// ── ОСТАНОВКА СОЛНЦА ── (IRONY_DEVICES И-18, И-17) столб остановки у южной тропы: труба в покрышке, залитой бетоном; сверху флагом — прогноз, один на все дни; ниже, на
// хомутах, — расписание. Третья строка пришла позже: наклеена полоской и криво, красным, как печатают доп. рейсы. Прогноз — лицом к идущему из городка и с обеих сторон,
// расписание довёрнуто к тропе: у него встают. В красный полдень слова с щитов уходят, остаётся одна эта строка
// («расписание солнца оказалось честным именно в этой строке», world_cells.js red-noon)
export const POST = { AT: [12617, 12774], FLAG: -2.72, BOARD: 2.86, H: 38 };
export function buildSkyPost(m, g = () => 0) {
  const y0 = g(0, 0), steel = T(0.42), dark = T(0.13), W = { ...PAINT.white };
  m.push().move(0, y0, 0);
  // покрышка: протектор насечкой, бетон внутри просел и треснул
  m.lathe([[4.2, -0.6], [5.4, 0.1], [5.7, 1.3], [5.2, 2.5], [4.1, 2.9]], 16, { smooth: true, ...T(0.09) }); { const id = m.id(); for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU; m.push().rotY(a); m.box(-0.35, 0.5, 5.35, 0.35, 2.1, 5.74, T(0.26, { id })); m.pop(); } }
  m.poly(m.ring(16, 2.5, 4.15), T(0.56)); { const id = m.id(); for (const [a, b, c, d] of [[0.8, 0.6, 3.4, 1.9], [-0.6, -0.9, -2.8, -2.6]]) m.quad([a, 2.53, b], [c, 2.53, d], [c + 0.1, 2.53, d - 0.22], [a + 0.12, 2.53, b - 0.24], { ...SHADE, id }); }
  m.tube([[0, 2.4, 0], [0, POST.H, 0]], 0.62, 8, steel); m.lathe([[0.72, POST.H], [0.72, POST.H + 0.5], [0, POST.H + 0.8]], 8, dark); m.lathe([[0.72, 6.2], [0.72, 7]], 8, T(0.3));
  // щит: железо с отбортовкой; обе стороны
  const plate = (x0, y, w, h, two) => { const id = m.id(), e = 0.35; m.box(x0, y, -0.2, x0 + w, y + h, 0.2, { ...T(0.3), id: m.id(), skip: two ? 'fb' : 'f' }); for (const s of two ? [1, -1] : [1]) { const F = (u, v, n) => [s > 0 ? x0 + u : x0 + w - u, y + v, s * (0.2 + n)]; m.quad(F(0, 0, 0), F(w, 0, 0), F(w, h, 0), F(0, h, 0), { ...W, id }); frame(m, F, { ...PAINT.black, id }, e, e, w - e * 2, h - e * 2, 0.16, 0.02); } return s => Object.assign((u, v, n) => [s > 0 ? x0 + u : x0 + w - u, y + v, s * (0.2 + n)], { id }); };
  // ржавчина у болтов и по нижнему краю, сколы
  const wear = (f, w, h, seed) => { const K = skin(m, f), A = m.st8({ ...PAINT.soot, id: f.id }), R = rnd(seed); for (let i = 0; i < 9; i++) { const u = R() < 0.6 ? R() * w : R() < 0.5 ? 0.3 : w - 0.3, v = R() < 0.7 ? 0.18 : h * R(), r = 0.12 + 0.34 * R() * R(); K.fan(Array.from({ length: 7 }, (_, k) => [cl(u + Math.cos(k / 7 * TAU) * r * (0.6 + 0.8 * R()), 0, w), cl(v + Math.sin(k / 7 * TAU) * r * (0.5 + 0.8 * R()), 0, h)]), 0.03, A); } };
  // ── прогноз: флаг сбоку от столба ──
  m.push().rotY(POST.FLAG);
  { const w = 17.4, h = 9.6, x = 1.1, y = POST.H - h - 0.4, side = plate(x, y, w, h, true); for (const v of [1.6, h - 1.6]) m.box(-0.95, y + v - 0.35, -0.95, x + 0.4, y + v + 0.35, 0.95, dark);
    for (const s of [1, -1]) { const f = side(s), id = f.id, k = { ...PAINT.black, id }; m.quad(f(0.35, h - 2.75, 0.025), f(w - 0.35, h - 2.75, 0.025), f(w - 0.35, h - 0.35, 0.025), f(0.35, h - 0.35, 0.025), k); setType(m, f, 'ПРОГНОЗ ПОГОДЫ', { ...W, id: m.id() }, { face: 'sign', h: 1.32, x: w / 2, y: h - 2.2, align: 'c', track: 0.1, n: 0.04 }); setType(m, f, 'ВЕЧЕР', { ...k, id: m.id() }, { face: 'sign', h: 4.5, x: w / 2, y: 1.15, align: 'c', track: 0.04, n: 0.03 }); wear(f, w, h, 41 + s); } }
  m.pop();
  // ── расписание ── знак вместо автобуса: солнце на черте. Строки — в две графы, между ними черта; наклеенная — поверх
  m.push().rotY(POST.BOARD).move(0, 0, 1.05);
  { const w = 16.4, h = 13.2, x = -w / 2, y = 10.6, f = plate(x, y, w, h, false)(1), id = f.id, k = { ...PAINT.black, id }, K = skin(m, f), A = m.st8(k), B = m.st8({ ...W, id }); for (const v of [2, h - 2]) m.box(-1.5, y + v - 0.35, -1.75, 1.5, y + v + 0.35, -0.2, dark);
    K.fan([[0.35, h - 3.4], [w - 0.35, h - 3.4], [w - 0.35, h - 0.35], [0.35, h - 0.35]], 0.025, A);
    { const cx = w / 2, cy = h - 2.75, r = 1.15; K.fan([[cx - r, cy], ...Array.from({ length: 11 }, (_, i) => [cx - Math.cos(i / 10 * Math.PI) * r, cy + Math.sin(i / 10 * Math.PI) * r])], 0.04, B); K.fan([[cx - 4.2, cy - 0.24], [cx + 4.2, cy - 0.24], [cx + 4.2, cy - 0.06], [cx - 4.2, cy - 0.06]], 0.04, B); for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI, c = Math.cos(a), s = Math.sin(a); K.strip([[cx + c * (r + 0.32), cy + s * (r + 0.32)], [cx + c * (r + 0.82), cy + s * (r + 0.82)]], () => [0.09, 0.09], 0.04, B); } }
    const row = (y0, a, b, dash) => { setType(m, f, a, k, { face: 'sign', h: 1.18, x: 0.95, y: y0, n: 0.03 }); setType(m, f, b, k, { face: 'sign', h: 1.02, x: w - 0.95, y: y0, align: 'r', n: 0.03 }); setType(m, f, '—', k, { face: 'sign', h: 1.18, x: dash, y: y0, align: 'c', n: 0.03 }); rule(m, f, k, 0.9, y0 - 0.65, w - 0.9, y0 - 0.65, 0.09, 0.03); };
    row(h - 5.4, 'ВОСХОД', 'отменён', 8.1); row(h - 7.7, 'ЗАКАТ', 'по расписанию', 6.15);
    lineOf(m, f, { ...RED_S, id: m.id() }, m.id());
    wear(f, w, h, 47); }
  m.pop(); m.pop();
  return m;
}

// наклеенная строка: полоска бумаги и красные буквы; sheet — номер бумаги (null — только буквы, поверх прежних)
const SLIP = { x: 0.45, y: 0.95, w: 15.9, h: 3.65, seed: 43, torn: 0.1, rot: -0.03, n: 0.07 };
function lineOf(m, f, r, sheet) { const S = paper(sheet === null ? new Mesh() : m, f, { ...SLIP, o: { tone: 0.72, code: 0, emis: 0, id: sheet ?? 1 } }), n = sheet === null ? 0.05 : 0.02; setType(m, S, 'КРАСНЫЙ ПОЛДЕНЬ', r, { face: 'sign', h: 1.18, x: 0.55, y: 2.0, n }); setType(m, S, '— доп. рейс', r, { face: 'sign', h: 1.02, x: 14.8, y: 0.5, align: 'r', n }); }
// в красный полдень слова уходят со всех щитов мира, а эта строка чернеет — с первым же ударом — и остаётся одна: про эту минуту она и была (C.SHADE полдень не берёт)
export function livePost(m, tk, E, g) { if (!(Math.max(AIR.noon, AIR.red) > 0.06)) return; m.push().move(0, g(0, 0), 0).rotY(POST.BOARD).move(0, 0, 1.05); lineOf(m, (u, v, n) => [-8.2 + u, 10.6 + v, 0.2 + n], { tone: 0, code: C.SHADE, emis: 0, id: 236 }, null); m.pop(); }

export default {
  THINGS: [['sky_post', POST.AT, {}, buildSkyPost, 1, [0, 0], [[0, 0, 5.6]], [-20, 20, -20, 20], { live: livePost, view: [88, 2] }]],
  SPOTS: { campfire: liveFireSteam, office: liveOffice, town_well: liveWell, banner: liveBanner, pithos: livePithos, powerline: liveLine },
};
