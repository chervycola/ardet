// ═══════════════════════════════════════
// ПОЕЗД У ПАЛЬЦА (way3_finger.js) — паровоз с тендером, багажный и три классных. Людей не видно, ночью светится одно окно. Идёт по линейке, а у пустого поля сбавляет ход и со всей серьёзностью обходит его кругом.
//   Дым тянется следом, и с бугра видно, как он обводит палец. Живой на рельсах — другое дело: поезд встаёт, свистит и ждёт, пока сойдут. Палец обходит, а человеку уступает.
//   Первый раз выходит, когда странник у пальца, с той стороны, куда он не смотрит; дальше ходит туда и обратно. Подходит огонь — не ходит. У помоста с тремя столбами (way3_five.js) и у доски о голоде (am_word) его не слышно, и нового рейса нет.
// Ход — поездка (RIDE) по часам мира, без страницы и холста (test/way3_finger.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { railway } from './way3_finger_bed.js';
import { SQUARE } from './way3_five_bed.js';
// доска о голоде 1891 года (am_word): у неё тихо, как у помоста. Бугор с вершиной — дальше
export const WORD = { AT: [20481, 7859], R: 130 };
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, LAMP = { tone: 0.9, code: C.CANDLE, emis: 2 };

// V — ход по прямой, SLOW — вокруг пальца, UP и DOWN — разгон и торможение; SEE — дальше не рисуем; GAP — сколько его нет; FIRST — за сколько до пальца он выходит: дальше рельсов нет, одна полоса по земле (way3_finger.js WAY.REACH); NEAR — странник подошёл к пальцу впервые; CLOSE — ближе этого к страннику из ничего не выходит; MUTE — ближе к помосту он молчит; HEAD — верх рельса; CLEAR — сколько до живого
export const TRAIN = { V: 82, SLOW: 46, UP: 9, DOWN: 46, SEE: 2000, GAP: [55, 95], FIRST: 830, NEAR: 250, CLOSE: 420, MUTE: 290, HEAD: 3, CLEAR: 30 };
// состав: чем собран, где середина от головы, сколько между тележками
const SET = [['engine', 0, 20], ['tender', -30, 10], ['van', -60, 21], ['coach', -97, 21], ['coach', -134, 21], ['last', -171, 21]];
export const LONG = 192;
// where: 'away' — его нет (left секунд); 'run' — идёт: s — где голова, dir — куда; v — скорость
export const trainNew = () => ({ where: 'far', left: 0, s: 0, dir: 1, v: 0, hold: 0, met: false, puffs: [], chuff: 0, n: 0, seen: 0 });
// точка пути s: [x, y, направление x, y] на карте
export function onRail(s) { const R = railway(), { P, S } = R; let a = 0, b = S.length - 1; s = cl(s, 0, S[b]); while (b - a > 1) { const c = (a + b) >> 1; if (S[c] <= s) a = c; else b = c; } const k = (s - S[a]) / (S[a + 1] - S[a] || 1), l = Math.hypot(P[a + 1][0] - P[a][0], P[a + 1][1] - P[a][1]) || 1; return [mix(P[a][0], P[a + 1][0], k), mix(P[a][1], P[a + 1][1], k), (P[a + 1][0] - P[a][0]) / l, (P[a + 1][1] - P[a][1]) / l]; }
// с какой скоростью здесь едут: у пальца — SLOW, загодя; живой впереди — ноль. ahead — сколько до него
export function paceAt(s, dir, ahead = Infinity) { const R = railway(), on = s > R.IN - 20 && s < R.OUT + 20, d = on ? 0 : dir > 0 ? R.IN - 20 - s : s - R.OUT - 20, v = d < 0 ? TRAIN.V : Math.min(TRAIN.V, Math.sqrt(TRAIN.SLOW ** 2 + 2 * 14 * d)); return Math.min(v, Math.sqrt(2 * TRAIN.DOWN * Math.max(0, ahead - TRAIN.CLEAR))); }
// шаг: E — { x, y } странника на карте, quiet — нового рейса не начинать. Отдаёт события: 'whistle', 'chuff'
export function trainStep(K, dt, E, quiet = false) {
  const R = railway(), ev = []; if (!R) return ev; const end = R.S[R.S.length - 1], mid = (R.IN + R.OUT) / 2;
  const from = dir => (dir > 0 ? R.IN - TRAIN.FIRST : R.OUT + TRAIN.FIRST), seen = dir => { const [x, y] = onRail(from(dir)), l = Math.hypot(x - E.x, y - E.y) || 1; return l < TRAIN.CLOSE ? 1 : ((E.fx || 0) * (x - E.x) + (E.fz || 0) * (y - E.y)) / l; };
  if (K.where === 'far') {
    const p = onRail(R.IN), q = onRail(R.OUT); if (quiet || Math.hypot(E.x - (p[0] + q[0]) / 2, E.y - (p[1] + q[1]) / 2) > TRAIN.NEAR) return ev;
    const dir = seen(1) <= seen(-1) ? 1 : -1; if (seen(dir) > 0.5) return ev;
    Object.assign(K, { where: 'run', dir, s: from(dir), v: TRAIN.V }); return ev;
  }
  if (K.where === 'away') { if ((K.left -= dt) <= 0 && !quiet && seen(-K.dir) <= 0.5) { K.where = 'run'; K.dir = -K.dir; K.s = from(K.dir); K.v = TRAIN.V; } return ev; }       // и обратно выходит там, где уже есть рельсы, — пока туда не смотрят
  // живой на рельсах впереди
  let ahead = Infinity; for (let d = 0; d < 170; d += 7) { const [x, y] = onRail(K.s + K.dir * d); if (Math.hypot(E.x - x, E.y - y) < 15) { ahead = d; break; } }
  const v = paceAt(K.s, K.dir, ahead); K.v = v > K.v ? Math.min(v, K.v + TRAIN.UP * dt) : Math.max(v, K.v - (ahead < Infinity ? 90 : 20) * dt); if (ahead < TRAIN.CLEAR + 1) K.v = 0;
  if (ahead < Infinity) { if ((K.hold -= dt) <= 0) { K.hold = 7; ev.push('whistle'); } } else K.hold = 0;
  const was = K.s; K.s += K.dir * K.v * dt; for (const c of [R.IN - 130, R.OUT + 130]) if ((was - c) * (K.s - c) < 0 && (K.dir > 0) === (c < mid)) ev.push('whistle'); if ((K.chuff += K.v * dt / 17) >= 1) { K.chuff %= 1; K.n++; ev.push('chuff'); }
  // весь состав сошёл с рельсов на голую полосу: не смотрят — его больше нет; смотрят — уходит до конца
  const off = K.dir > 0 ? K.s - R.OUT : R.IN - K.s, [tx, ty] = onRail(K.s), far = Math.hypot(tx - E.x, ty - E.y) || 1, gone = off > TRAIN.FIRST + LONG + 30 && far > TRAIN.CLOSE && ((E.fx || 0) * (tx - E.x) + (E.fz || 0) * (ty - E.y)) / far <= 0.5;
  if (gone || K.s < -LONG || K.s > end + LONG) { K.where = 'away'; K.left = mix(...TRAIN.GAP, roll(K.n, 5)); K.v = 0; }
  return ev;
}

// ── ВАГОНЫ ── в своих осях: +x — вперёд, ноль — на головке рельса; собраны раз
const wheelAt = (m, x, z, r, n, far) => { const s = Math.sign(z), id = m.id(), P = (k, q, e) => [x + Math.cos(k / n * TAU) * q, r + Math.sin(k / n * TAU) * q, z + s * e], face = L => m.poly(s > 0 ? L : L.reverse(), T(0.42, { id })); face(Array.from({ length: n }, (_, k) => P(k, r, 0.7))); if (far) return; for (let k = 0; k < n; k++) { const q = [P(k, r, -0.7), P(k + 1, r, -0.7), P(k + 1, r, 0.7), P(k, r, 0.7)]; m.quad(...(s > 0 ? q.reverse() : q), T(0.3, { id })); } };
const along = (m, prof, n, o) => { m.push().rotZ(-Math.PI / 2).lathe(prof, n, o).pop(); };                 // тело вращения вдоль хода: [радиус, x]
function engine(m, lit) {
  m.box(-17, 4.4, -5, 16, 6.2, 5, T(0.3)); m.push().move(0, 12.4, 0); along(m, [[5.2, -7], [5.2, 11]], 12, { ...T(0.3), smooth: true, id: m.id() }); for (const x of [-5.6, -0.6, 4.6, 10]) along(m, [[5.35, x - 0.3], [5.35, x + 0.3]], 12, { ...T(0.8), smooth: true, id: m.id() }); along(m, [[5.9, 11], [5.9, 15.6], [5.2, 16.2]], 12, { ...T(0.24), smooth: true, id: m.id(), cap: 'u' }); m.pop();
  m.push().move(16.35, 12.4, 0).rotZ(-Math.PI / 2); m.poly(m.ring(12, 0, 3.6), { ...T(0.5), id: m.id() }); m.pop();
  m.push().move(12.6, 0, 0); m.lathe([[1.9, 17], [1.7, 24], [4.9, 29.4], [5, 31], [3, 33.4], [2.6, 33.4]], 10, { ...T(0.34), smooth: true, id: m.id() }); m.poly(m.ring(10, 33.3, 2.6), NIGHT); m.pop();                       // труба с искроуловителем — «луковицей»
  m.push().move(3, 17, 0).lathe([[2.6, 0], [2.6, 3.4], [1.9, 5.2], [0, 5.8]], 9, { ...T(0.9), smooth: true, id: m.id() }).pop(); m.push().move(-3.4, 17, 0).lathe([[1.5, 0], [1.5, 2.6], [0.6, 3.4], [0.6, 5]], 7, { ...T(0.7), smooth: true, id: m.id(), cap: 'u' }).pop();
  // будка: стенки, крыша, окно по бокам; топка светит назад
  for (const s of [-1, 1]) { m.box(-17, 6.2, s * 7.2 - 0.4, -7.4, 13.6, s * 7.2 + 0.4, T(0.4)); m.box(-17, 13.6, s * 7.2 - 0.4, -15.8, 24, s * 7.2 + 0.4, T(0.4)); m.box(-8.6, 13.6, s * 7.2 - 0.4, -7.4, 24, s * 7.2 + 0.4, T(0.4)); } m.box(-8, 6.2, -7, -7.4, 24, 7, T(0.34)); m.box(-19, 24, -8.6, -6, 25.3, 8.6, T(0.62)); m.quad([-8.1, 8, 2], [-8.1, 8, -2], [-8.1, 11, -2], [-8.1, 11, 2], { ...(lit ? LAMP : NIGHT), id: m.id() });
  for (const s of [-1, 1]) { m.push().move(16.4, 8, s * 4.4).rotZ(-Math.PI / 2).lathe([[1.4, 0], [1.6, 1.8]], 8, { ...T(0.66), id: m.id(), cap: 'u' }).pop(); m.push().move(18.25, 8, s * 4.4).rotZ(-Math.PI / 2); m.poly(m.ring(8, 0, 1.25), { ...(lit ? LAMP : BONE), id: m.id() }); m.pop(); m.box(16, 4.6, s * 3.6 - 0.7, 19.4, 6, s * 3.6 + 0.7, T(0.5)); }
  for (const s of [-1, 1]) { for (const x of [-10.5, -0.4, 9.7]) wheelAt(m, x, s * 7.3, 4.9, 12); wheelAt(m, 14.6, s * 7.3, 2.5, 8); }
}
function tender(m) { m.box(-9, 4, -6.6, 9, 6, 6.6, T(0.26)); m.box(-8.6, 6, -7.4, 8.6, 14.6, 7.4, { ...T(0.42), skip: 'u' }); for (let i = 0; i < 9; i++) m.push().move(-6 + i * 1.5, 14 + 1.4 * roll(i, 3), 4 * (roll(i, 4) - 0.5)).rotY(roll(i, 6) * 0.5).box(-0.8, -0.8, -5.4, 0.8, 0.8, 5.4, T(0.3 + 0.4 * roll(i, 7))).pop(); for (const s of [-1, 1]) for (const x of [-5.4, 5.4]) wheelAt(m, x, s * 7.3, 3.2, 9); }                     // дрова
const ROOF = [[-8.9, 21.6], [-6.2, 24.2], [-2.4, 25.3], [2.4, 25.3], [6.2, 24.2], [8.9, 21.6]];
function wagon(m, kind, lit) {
  const L = 16.4; m.box(-L, 3.8, -6, L, 5.4, 6, T(0.24)); m.box(-L, 5.4, -8, L, 21.8, 8, { ...T(kind === 'van' ? 0.34 : 0.5), skip: 'ud' }); { const id = m.id(); m.loft([-L - 1.6, L + 1.6].map(x => ROOF.map(([z, y]) => [x, y, z])), { ...T(0.62), open: true, id }); for (const s of [-1, 1]) { const P = ROOF.map(([z, y]) => [s * (L + 1.6), y, z]); m.poly(s > 0 ? P.reverse() : P, T(0.4)); } }
  for (const s of [-1, 1]) { const at = (x0, x1, y0, y1, o) => { const q = [[x0, y0, s * 8.06], [x1, y0, s * 8.06], [x1, y1, s * 8.06], [x0, y1, s * 8.06]]; m.quad(...(s > 0 ? q : q.reverse()), o); };
    if (kind === 'van') { at(-4, 4, 6, 20.4, T(0.2, { id: m.id() })); const id = m.id(); for (const [a, b] of [[[-4, 6], [4, 20.4]], [[-4, 20.4], [4, 6]]]) m.tube([[a[0], a[1], s * 8.2], [b[0], b[1], s * 8.2]], 0.35, 4, T(0.6, { id })); }
    else { for (let i = 0; i < 6; i++) { const x = -12.6 + i * 5.04; at(x - 1.5, x + 1.5, 12.6, 18.6, { ...BONE, id: m.id() }); const w = s > 0 ? q => [q[0], q[1], 8.12] : q => [q[0], q[1], -8.12], o = lit && kind === 'last' && i === 1 ? LAMP : NIGHT, Q = [[x - 1, 13.1], [x + 1, 13.1], [x + 1, 18.1], [x - 1, 18.1]].map(w); m.quad(...(s > 0 ? Q : Q.reverse()), { ...o, id: m.id() }); } at(-L, L, 10.4, 11, { ...BONE, id: m.id() }); }
    for (const x of [-12.4, -8.2, 8.2, 12.4]) wheelAt(m, x, s * 7.3, 2.7, 8, true); }
}
const stock = new Map(), part = (k, lit) => { const key = k + (lit ? '·' : ''); let q = stock.get(key); if (!q) { q = new Mesh(); k === 'engine' ? engine(q, lit) : k === 'tender' ? tender(q) : wagon(q, k, lit); stock.set(key, q); } return q; };
// издали — брусками
const block = new Map(), rough = k => { let q = block.get(k); if (!q) { q = new Mesh(); if (k === 'engine') { q.box(-17, 4, -6, 16, 17, 6, T(0.3)); q.box(-18, 17, -8, -7, 25, 8, T(0.5)); q.box(10.4, 17, -3, 14.8, 33, 3, T(0.4)); } else if (k === 'tender') q.box(-9, 4, -7, 9, 15, 7, T(0.4)); else { q.box(-16.4, 4, -8, 16.4, 22, 8, T(0.5)); q.box(-17, 22, -8.6, 17, 25, 8.6, T(0.7)); } block.set(k, q); } return q; };

// ── ДЫМ ── клубы: каждый свой, встают из трубы в такт и остаются, где встали; ветер сносит, грани гаснут вразнобой
const LIFE = 8.5, BLOB = [[0, -1], [0.72, -0.66], [1, 0], [0.76, 0.62], [0, 1]];
function puff(m, q, age, wx, wz) {
  const u = age / LIFE, A = k => roll(q.k, k), r = (2 + 8.6 * smooth(u * 1.5)) * (1 - 0.3 * u) * mix(0.8, 1.45, A(11)) * (q.big ? 1.35 : 1), y = q.y + 30 * mix(0.72, 1.3, A(12)) * (1 - Math.exp(-age * 0.5)), e = 5.5 * (1 - Math.exp(-age * 0.8)), n = 7, id = 251; m.push().move(q.x + wx * age + e * (A(13) - 0.5) * 2, y, q.z + wz * age + e * (A(14) - 0.5) * 2).rotY(q.k * 2.4 + age * 0.14).rotZ(0.5 * (A(15) - 0.5));
  for (let j = 0; j + 1 < BLOB.length; j++) for (let k = 0; k < n; k++) { if (roll(k + j * 9, q.k) < (u - 0.62) * 2.7) continue; const [r0, y0] = BLOB[j], [r1, y1] = BLOB[j + 1], P = (i, a, h) => { const w = 1 + 0.55 * (roll(i % n, q.k + j * 3 + (a === r1 ? 3 : 0)) - 0.5); return [Math.sin(i / n * TAU) * a * r * w, h * r * 0.86, Math.cos(i / n * TAU) * a * r * w]; }, o = { tone: 0.2, code: C.GROUND, emis: mix(0.4, 0.78, roll(k * 3 + j, q.k + 1)) * (1 - 0.3 * u), id }; if (r0 === 0) m.tri([0, -r * 0.86, 0], P(k + 1, r1, y1), P(k, r1, y1), o); else if (r1 === 0) m.tri(P(k, r0, y0), P(k + 1, r0, y0), [0, r * 0.86, 0], o); else m.quad(P(k, r0, y0), P(k + 1, r0, y0), P(k + 1, r1, y1), P(k, r1, y1), o); }
  m.pop();
}
const CHUFF = [0.34, b => b.hiss(1, 90, 1500, 0.26, 0, 0.12, 2.1, 60).hit(0.5, [[74, 1, 0.05]], 16)], HOOT = [1.5, b => { for (const [t, l] of [[0, 0.42], [0.58, 0.8]]) b.hit(0.5, [[587, 0.8, l * 0.7], [740, 0.75, l * 0.7], [881, 0.6, l * 0.6], [1178, 0.2, l * 0.4]], 34, t).hiss(0.16, 900, 3800, l, t, 0.1, 1); }], CLACK = [0.3, b => { for (const [t, a] of [[0, 1], [0.11, 0.8]]) b.hit(a, [[210, 0.8, 0.02], [540, 0.6, 0.012], [1350, 0.3, 0.006]], 1.4, t); }];
export const VOICE = { CHUFF, HOOT, CLACK };
// где голова и куда она смотрит — упору и фонарю
const NOWHERE = [1e6, 1e6]; export const LIGHT = { x: 0, y: 0, z: 0, k: 0 }; let FEET = [NOWHERE, NOWHERE, NOWHERE]; export const trainFeet = () => FEET, FOOT = 15;
export function liveTrain(m, tk, E, g, mem, AT) {
  const t = tk / 60, K = STATE, dt = mem.tt === undefined || E.paper ? 0 : cl(t - mem.tt, 0, 0.12); mem.tt = t; const due = E.due ?? Infinity, ex = E.x + AT[0], ey = E.z + AT[1], mute = Math.hypot(ex - SQUARE.AT[0], ey - SQUARE.AT[1]) < TRAIN.MUTE || Math.hypot(ex - WORD.AT[0], ey - WORD.AT[1]) < WORD.R, ev = dt ? trainStep(K, dt, { x: ex, y: ey, fx: E.fx, fz: E.fz }, due < 1500 || !!E.seam || mute) : []; if (K.where === 'run') { const [hx, hy] = onRail(K.s), l = Math.hypot(hx - ex, hy - ey) || 1, seen = ((E.fx || 0) * (hx - ex) + (E.fz || 0) * (hy - ey)) / l > 0.3; if ((due < 420 && l > 1300) || (mute && !seen)) { K.where = 'away'; K.left = TRAIN.GAP[1]; K.v = 0; } }                                  // у помоста его нет: пути идут как раз между столбами и искрой
  LIGHT.k = 0; FEET = [NOWHERE, NOWHERE, NOWHERE]; const wx = (E.wx || 0) * (E.wind || 0) * 9, wz = 2 * (E.wind || 0); K.puffs = K.puffs.filter(q => t - q.t < LIFE && t >= q.t);
  const near = q => Math.hypot(q.x - E.x, q.z - E.z) < TRAIN.SEE; for (const q of K.puffs) if (near(q)) puff(m, q, t - q.t, wx, wz); if (K.where !== 'run') return;
  const dark = !!(E.sky && E.sky.night) || (E.phase > 0.44 && E.phase < 0.97), place = (off, half) => { const a = onRail(K.s + K.dir * (off + half)), b = onRail(K.s + K.dir * (off - half)), x = (a[0] + b[0]) / 2 - AT[0], z = (a[1] + b[1]) / 2 - AT[1], ya = g(a[0] - AT[0], a[1] - AT[1]), yb = g(b[0] - AT[0], b[1] - AT[1]), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return { x, y: (ya + yb) / 2 + TRAIN.HEAD + 0.15, z, yaw: Math.atan2(-(a[1] - b[1]), a[0] - b[0]), tip: Math.atan2(ya - yb, l) }; };
  let head = null; SET.forEach(([k, off, half], i) => { const p = place(off, half), d = Math.hypot(p.x - E.x, p.z - E.z); if (!i) head = p; if (d > TRAIN.SEE) return; if (i === 0 || i === 2 || i === 4) FEET[i / 2] = [p.x, p.z]; m.push().move(p.x, p.y, p.z).rotY(p.yaw).rotZ(p.tip); m.stamp(d > 620 ? rough(k) : part(k, dark)); m.pop(); });
  const c = Math.cos(head.yaw), s = Math.sin(head.yaw), D = Math.hypot(head.x - E.x, head.z - E.z); Object.assign(LIGHT, { x: head.x + c * 34, y: head.y + 8, z: head.z - s * 34, k: dark && D < 900 ? 0.85 : 0 });
  for (const e of ev) { if (e === 'chuff') { if (K.n % 2 === 0 || K.v < 62) K.puffs.push({ x: head.x + c * 12.6, y: head.y + 32, z: head.z - s * 12.6, t, k: K.n, big: K.v >= 62 }); if (mute) continue; if (D < 1000) sound(E, 'fg-chuff', CHUFF, head.x, head.z, { R: 1000, lv: 0.06 * (K.n % 2 ? 0.75 : 1), rate: 0.9 + 0.12 * roll(K.n, 8) }); if (D < 260 && K.n % 3 === 0) sound(E, 'fg-clack', CLACK, head.x, head.z, { R: 300, lv: 0.035 }); } else if (D < 1500 && !mute) sound(E, 'fg-hoot', HOOT, head.x, head.z, { R: 1700, lv: 0.06 }); }
}
let STATE = trainNew(); export const trainForget = () => { STATE = trainNew(); }, trainNow = () => STATE;
