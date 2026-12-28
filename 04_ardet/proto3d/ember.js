// ═══════════════════════════════════════
// УГОЛЁК В ЛАДОНИ — гость вернулся в горящий городок, достал руку и понял, что тоже связан с возгоранием (слово автора 28.12: «во время игры руки с огнём не
//   должно быть видно, просто когда вернётся гость в горящий город, он достанет руку и поймёт, что тоже связан с возгоранием»; weave/BURN_2026-12-27.md §4а).
//   В дороге, при пробуждении и у костра руки нет. Вернулся, увидел пожар — и один раз за возвращение она выходит сама: кулак, в щелях свет; пальцы раскрылись —
//   в ладони уголёк, и пожар впереди поднялся вместе с ним; сжал — пожар осел. А потом встал сам, при сжатом кулаке, и язычок лезет сквозь пальцы: гость
//   причастен, но не властен. Рука прячется кулаком, огонь горит дальше без неё.
//   Ни слова, ни подписи. Каланча давно сказал: «Уходящим не свечу — у них уголёк»; W скажет после: «Уголёк не выронил».
//   Светит уголёк только на руку. Под землёй он светит по-прежнему, без руки (under.js).
// Чистый модуль: ни холста, ни страницы — ход и форма, числа (test/proto3d.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const roll = (a, b) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };

// ── ход, секунды ── SEE, LINE — сколько пожара должно быть в кадре: горящий дом или черта огня на земле (main.js fireAhead), WAIT — сколько на него посмотреть; OUT — рука
// вышла; OPEN, SHUT — пальцы раскрылись, сжались; AGAIN — пожар встал сам, а кулак сжат; AWAY — рука уходит; END — нет; DROP — отвлекли: за сколько прячется.
// HOLD — отвернулся раньше, чем раскрыл: столько кулак ждёт, пока пожар снова не в кадре, и прячется
// PACE — засмотрелся на ладонь: шаг сам замедляется (единиц в секунду), но не держит — иначе черту огня он перешёл бы раньше, чем разжал пальцы
export const HAND = { SEE: 0.3, LINE: 0.36, WAIT: 0.8, HOLD: 2, PACE: 13, OUT: 1, OPEN: 1.15, SHUT: 3.5, AGAIN: 5, AWAY: 7.2, END: 8.2, DROP: 0.45 };
const track = K => t => { if (!(t > K[0][0])) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
const OUT_ = track([[0, 0], [HAND.OUT, 1], [HAND.AWAY, 1], [HAND.END, 0]]), GRIP = track([[HAND.OPEN, 1], [1.9, 0], [HAND.SHUT, 0], [4.25, 1], [HAND.AGAIN, 1], [5.6, 0.8], [HAND.AWAY, 0.86], [HAND.END, 1]]);
// kin — родство: насколько пожар выше или ниже себя самого. В первый раз он идёт за пальцами, во второй их не слушает
const KIN = track([[HAND.OPEN, 0], [1.95, 1], [2.8, 0.45], [HAND.SHUT, 0.4], [4.25, -0.8], [HAND.AGAIN, -0.8], [5.6, 1.25], [6.7, 0.5], [HAND.AWAY, 0.4], [HAND.END, 0]]);
// turn — кисть ребром, большим пальцем вверх: такой её и достают; раскрываясь, она поворачивается ладонью к небу
const TURN = track([[0.75, 1], [1.75, 0], [HAND.SHUT, 0], [4.25, 0.22], [HAND.AGAIN, 0.22], [5.6, 0.5], [HAND.AWAY, 0.5], [HAND.END, 1]]);
// рука на секунде t: k — насколько вышла, grip — сжата, turn — ребром, kin — что с пожаром
export const handAt = t => (t >= 0 && t < HAND.END ? { k: OUT_(t), grip: GRIP(t), turn: TURN(t), kin: KIN(t) } : { k: 0, grip: 1, turn: 1, kin: 0 });
export const makeHand = () => ({ t: -1, see: 0, hold: 0, drag: 0, k: 0, grip: 1, turn: 1, kin: 0 });
// шаг, когда засмотрелся: pace — каким он был
export const slowed = (pace, k) => pace + (Math.min(pace, HAND.PACE) - pace) * ease(2.4 * k);
// c: due — вернулся, а руки ещё не доставал; see — пожар в кадре и велик; hurry — во сколько раз быстрее шага идёт: бегущему до огня ближе; free — на ногах и рука свободна (не беседа, не бумага, не дом, не шов).
// Отдаёт, что случилось: out, open, shut (с этой секунды — видел), again, away. Отвлекли раньше — достанет снова; позже — видел
export function handStep(E, dt, c) {
  let ev = null;
  if (E.t < 0) { E.see = c.due && c.free && c.see ? E.see + dt * Math.max(1, c.hurry || 0) : Math.max(0, E.see - 2 * dt); if (E.see >= HAND.WAIT) { E.see = 0; E.t = 0; E.hold = 0; ev = 'out'; } }
  else if (!c.free) E.t = -1;
  else if (E.t < HAND.OPEN && E.t + dt >= HAND.OPEN && !c.see) { if ((E.hold += dt) > HAND.HOLD) E.t = -1; }      // раскрыть не перед чем: подождёт, а не дождётся — достанет в другой раз
  else { const was = E.t; E.t += dt; for (const [k, at] of [['open', HAND.OPEN], ['shut', HAND.SHUT], ['again', HAND.AGAIN], ['away', HAND.AWAY]]) if (was < at && E.t >= at) ev = k; if (E.t >= HAND.END) E.t = -1; }
  if (E.t >= 0) Object.assign(E, handAt(E.t));
  else { E.k = Math.max(0, E.k - dt / HAND.DROP); E.grip = Math.min(1, E.grip + dt / HAND.DROP); E.turn = Math.min(1, E.turn + dt / HAND.DROP); E.kin *= Math.exp(-dt * 7); if (Math.abs(E.kin) < 0.004) E.kin = 0; }
  // шаг вязнет, пока есть на что смотреть: кулак ждёт, а гость отвернулся — идёт, как шёл
  E.drag += ((E.t >= HAND.OPEN || (E.t >= 0 && c.see) ? E.k : 0) - E.drag) * Math.min(1, dt * 6); if (E.t < 0 && E.drag < 0.01) E.drag = 0;
  return ev;
}
// во сколько раз толще тлеющий срез на домах и насколько ниже (меньше нуля — выше) языки костра
export const flareOf = kin => (kin > 0 ? 1 + 3.4 * kin : 1 + 0.85 * kin);
export const sinkOf = kin => (kin > 0 ? -0.5 : -0.8) * kin;

// ── ладонь ── правая рука чашей, в сантиметрах: x — вправо, y — вверх, z — к смотрящему; ноль — над серединой ладони. grip 0…1 — сжата
const SKIN = { tone: 0.5, code: 0, hatch: 'ring', slant: 0.22 }, CLOTH = { tone: 0.1, code: 0, hatch: 'along' }, HOT = { tone: 0.9, code: C.CANDLE }, CRUST = { tone: 0.02, code: C.NIGHT };
// где лежит уголёк: в раскрытой — посреди ладони, в кулаке — под пальцами
export const bowl = grip => { const g = ease(grip); return [mix(-0.2, -0.5, g), mix(-1.5, 0.75, g), mix(-0.9, -5.1, g)]; };
const FIN = [[2.6, -0.8, -4.5, 4.2, 2.7, 2.2, 0.13, 0.98], [0.6, -0.6, -5.0, 4.7, 3.0, 2.4, 0.0, 1.0], [-1.5, -0.5, -4.7, 4.3, 2.8, 2.3, -0.12, 0.95], [-3.4, -0.3, -3.8, 3.4, 2.2, 1.9, -0.28, 0.8]];
const PALM = [[8.6, 1.7, -4.0, 2.7, 1.9, 0], [6.0, 1.2, -3.3, 3.2, 2.0, 0.2], [3.2, 0.6, -2.7, 4.2, 2.1, 1.0], [0.4, 0.0, -2.3, 4.7, 2.0, 1.7], [-2.4, -0.3, -1.7, 4.6, 1.7, 1.4], [-4.8, -0.4, -0.95, 4.1, 1.15, 0.4]];
export function buildHand(m, { grip = 0, t = 0 } = {}) {
  const g = clamp(grip), id = m.id(), ink = { ...SKIN, id };
  m.loft(PALM.map(([z, cx, cy, rx, ry, dip]) => Array.from({ length: 14 }, (_, k) => { const a = k / 14 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return [cx + rx * s, cy + ry * c - (c > 0 ? dip * (1 + 0.25 * g) * (1 - s * s) * c : 0), z]; })), { ...ink, cap: 'ab' });
  // холм большого пальца и сам палец; холм мизинца
  m.sweep([[3.5, -2.8, 5.4], [4.1, -1.9, 2.6], [4.3, -1.1, 0.2]], u => 1.45 + 0.75 * Math.sin(Math.PI * u) - 0.25 * u, 8, { ...ink, id: m.id(), fine: 2, cap: 'ab' });
  m.sweep([[4.1, -1.2, 0.7], mixP([5.5, 0.4, -1.1], [4.6, 1.1, -2.4], g), mixP([6.0, 2.3, -2.3], [3.5, 3.4, -5.0], g), mixP([5.3, 4.1, -3.2], [0.6, 4.4, -6.3], g)], u => 1.28 - 0.3 * u - 0.38 * u ** 5, 8, { ...ink, id: m.id(), fine: 3, cap: 'b' });
  m.sweep([[-2.7, -2.9, 5.6], [-3.6, -1.9, 2.4], [-3.7, -1.3, -1.4]], u => 1.2 + 0.6 * Math.sin(Math.PI * u) - 0.2 * u, 8, { ...ink, id: m.id(), fine: 2, cap: 'ab' });
  // четыре пальца: раскрытые — чашей, сжатые — над углём: внутри пусто, в щелях свет
  FIN.forEach(([x, y, z, L1, L2, L3, yaw, w], i) => {
    const br = 0.03 * (1 - g) * Math.sin(t * 1.7 + i * 1.1), yw = yaw * (1 - 0.75 * g), A = [mix(0.62, 1.12, g) + br, mix(1.42, 3.1, g) + br, mix(2.15, 4.55, g) + br], P = [[x, y, z]]; let q = [x, y, z];
    [L1, L2, L3].forEach((L, j) => { const c = Math.cos(A[j]), s = Math.sin(A[j]); q = [q[0] + Math.sin(yw) * L * c, q[1] + s * L, q[2] - Math.cos(yw) * L * c]; P.push(q); });
    m.sweep([[x * 0.97, y - 0.5, z + 1.6], ...P], u => w * (1.02 - 0.2 * u + 0.1 * Math.sin(u * 11) * (1 - u) - 0.42 * u ** 7), 8, { ...ink, id: m.id(), fine: 3, cap: 'b' });
  });
  // рукав: рваный край, дальше — за край кадра
  const cuff = m.id(); m.sweep([[1.8, -4.1, 8.2], [2.5, -5.2, 11.5], [4.0, -7.8, 19]], u => 3.3 + 2.4 * u, 10, { ...CLOTH, id: cuff });
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, r = 3.35, h = 1.1 + 1.3 * roll(k, 7), c = [1.8 + r * Math.sin(a), -4.1 + r * Math.cos(a), 8.3], d = [1.8 + r * Math.sin(a + 0.62), -4.1 + r * Math.cos(a + 0.62), 8.3], e = [1.75 + r * 0.98 * Math.sin(a + 0.3), -4.05 + r * 0.98 * Math.cos(a + 0.3), 8.3 - h]; m.tri(c, d, e, { ...CLOTH, id: cuff }); m.tri(d, c, e, { ...CLOTH, id: cuff }); }
  return m;
}
const mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
// уголёк: ядро в корке и язычок над ним; h — насколько разгорелся. Начало — там, где он лежит
export function buildCoal(m, { h = 1, t = 0 } = {}) {
  const fl = 0.5 + 0.5 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1), H = (2.1 + 1.5 * fl) * h, id = m.id();
  m.scale(1.35).lathe([[0, -0.75], [0.8, -0.45], [1.12, 0.05], [0.85, 0.55], [0, 0.8]], 6, { ...HOT, id });
  for (const [a, w, y] of [[0.4, 0.5, 0.05], [2.3, 0.62, 0.2], [3.9, 0.45, -0.1], [5.3, 0.4, 0.25]]) { const r = 1.36, p = (da, dy) => [Math.sin(a + da) * r * (1 - Math.abs(y + dy) * 0.35), y + dy, Math.cos(a + da) * r * (1 - Math.abs(y + dy) * 0.35)]; m.quad(p(-w, -0.3), p(w, -0.16), p(w * 0.7, 0.34), p(-w * 0.8, 0.26), { ...CRUST, id }); }
  const sw = u => 0.35 * u * u * Math.sin(t * 6.3 + u * 2), tongue = (k, ink, uid) => { let was = null; const N = 5; for (let j = 0; j <= N; j++) { const u = j / N, r = Math.max(0.03, k * 0.78 * Math.pow(1 - u, 0.8) * (0.7 + 0.9 * u * (1 - u) * 2)), y = 0.45 + u * H * k, ring = Array.from({ length: 6 }, (_, s) => [Math.sin(s / 6 * Math.PI * 2) * r + sw(u), y, Math.cos(s / 6 * Math.PI * 2) * r]); if (was) for (let s = 0; s < 6; s++) m.quad(was[s], was[(s + 1) % 6], ring[(s + 1) % 6], ring[s], { ...ink, id: uid }); was = ring; } };
  if (H > 0.4) tongue(1, HOT, m.id());
  return m;
}
// ── где рука в кадре ── в мерах глаза: x — вправо, y — вверх, d — вперёд; cm — сколько единиц мира в сантиметре. Рука у края кадра и держится за тело: смотришь вверх —
// уходит вниз, но немного: пожар бывает и на крыше. k — вышла; tug — огонь рвётся из кулака: рука вздрагивает; bob — шаг; calm — «меньше движения». Телефон стоя: кадр узок, внизу кнопки — рука мельче, левее и выше
export function handPose({ tanX, tanY, pitch = 0, k = 1, turn = 0, tug = 0, t = 0, bob = 0, move = 0, lag = 0, calm = false }) {
  const d = 3.3, tall = clamp((1 - tanX / tanY) / 0.4), wide = Math.min(0.5 * tanX, 0.72 * tanY) * (1 - 0.35 * tall), sway = calm ? 0 : move, jerk = calm ? 0 : 0.035 * tug;
  return { d, x: wide * d + jerk * Math.sin(t * 34) + (calm ? 0 : lag * 0.5) + 0.05 * sway * Math.sin(bob * Math.PI), y: (-0.66 + 0.3 * tall) * tanY * d - 1.9 * (1 + 0.5 * tall) * (1 - clamp(k)) - clamp(pitch, -0.2, 0.15) * 0.62 * d + 0.045 * sway * Math.abs(Math.sin(bob * Math.PI)) + jerk * Math.sin(t * 47),
    tilt: 0.2 + 0.1 * turn, yaw: 0.42 - 0.1 * turn, roll: -0.06 + 1.1 * turn, cm: 0.088 * clamp(0.64 + 0.2 * tanX / tanY, 0.64, 1) };
}
