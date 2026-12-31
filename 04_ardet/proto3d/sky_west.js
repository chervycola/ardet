// ═══════════════════════════════════════
// ПОГОДА · ЗАПАД — вещи колец 5, 6 и 9, которые делают то, что о них сказано (свод — skythings.js; что в небе — skyair.js AIR; записка — weave/SKY_3D_2026-12-31.md).
//   Гонг на волосе (кольцо 5) — sky_gong. Париж, 1786–1788: на холме Сада растений Вернике поставил Бюффону железную беседку, в ней солнечный гонг: линза пережигала конский волос,
//     волос отпускал молот, молот отбивал полдень; волос меняли каждый день. Девиз золотыми буквами — «Horas non numero nisi serenas», «считаю только ясные часы».
//   Ратуша с громоотводом (ar_78): «провод нарочно пущен снаружи, по углу, в землю — чтобы видели: заземлено» (src/content/arch_looks.js:58) — в удар молнии видно весь путь.
//     Она же в красный полдень: 19 мая 1780 года в Новой Англии стемнело к полудню, решили — Судный день; полковник Давенпорт велел принести свечи и заседать дальше.
//   Часы на столбе (trap_clock): «Циферблат на десять часов, полдень — на пятёрке» (src/world/aitraps.js:108). Одна стрелка, круг — за сутки мира.
//   Насос (кольцо 6) — sky_pump. Осень 1883 года, после Кракатау: закаты так красны, что пожарные Покипси и Нью-Хейвена выезжали тушить небо.
//   Покраска газонов (st_242): «Безопасно для детей и животных. Держится до дождя» (src/content/cover_layer.js:46).
//   Дождемер (кольцо 9) — sky_gauge. Колорадо, 2016–2017: засуху страховали по показаниям дождемера, и дождемер накрыли формой для пирога.
//   Телефон (кольцо 9) — sky_phone. Сан-Франциско, 9 сентября 2020: небо стало оранжевым, а камеры телефонов сочли это ошибкой съёмки и вернули ему серый цвет.
// Новых слов нет: девиз — подлинный, слова табло — из осмотра. Оси вещей: +x — восток, +y — вверх, +z — юг; 1 единица — 7 сантиметров, глаз — на 21.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { AIR } from './skyair.js';
import { cl, mix, smooth, roll, hear, sound } from './roadkit.js';
import { hair, dropAt } from './skydrop.js';
import { setType, typeWidth } from './type.js';
import { planAt, planK, toWall } from './archadds.js';
import { ready } from './undersound.js';
import * as OSND from './oversound.js';
import { ZS } from './terrain.js';
import { DAY_LEN, shadowAt } from '../src/world/sky.js';
import { TOWN } from '../src/world/disc.js';

const TAU = Math.PI * 2, DAY = DAY_LEN / 60;                                    // DAY — сутки мира в секундах
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, CANDLE = { tone: 1, code: C.CANDLE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const GLOW = k => ({ tone: 1, code: C.GROUND, emis: k });                                  // свет и дым: без контура, край тает (mesh.js C.GROUND со своим светом)
const IRON = T(0.13), STONE = T(0.46), BRONZE = T(0.62);
const far = E => Math.hypot(E.x, E.z), FAR = 400;                                          // дальше FAR живого почти нет
// мир пересобирают на ходу, и память сцены (mem) при этом пропадает; у чего дело не кончилось — помнит модуль, пока открыта страница
let KEPT = {}; const keep = k => (KEPT[k] ||= {});
// видит ли его странник: спиной или далеко — не видит. Вещь меняет вид только тогда
const seen = (E, d = 420) => { const l = far(E); return l < d && (l < 30 || (-E.x * (E.fx || 0) - E.z * (E.fz || 0)) / (l * (Math.hypot(E.fx || 0, E.fz || 0) || 1)) > (E.brim ?? 0.6)); };
// пластина лицом к глазу: стоит отвесно в точке (x, y, z), ширина w, высота h
const facing = (E, x, z) => { const dx = E.x - x, dz = E.z - z, l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; };   // куда у неё «вправо»
const faceTown = (x, y) => Math.atan2((TOWN.x0 + TOWN.x1) / 2 - x, ((TOWN.y0 + TOWN.y1) / 2 - y) * ZS);   // лицом к городку (main.js faceOf): изнанка табло — с другой стороны
const thread = (m, a, b, r, o) => m.tube([a, b], r, 3, o);

// ═════════ ГОНГ НА ВОЛОСЕ ═════════
// Беседка — шестигранник. На карнизе по слову на грань: читать, обходя её; сторон шесть, слов пять, пустая — северная: туда солнце не заходит. К городку выходят «NISI SERENAS».
// Устройство — всё на виду: рычаг качается на перекладине над гонгом; тяжёлое плечо с молотом взведено, лёгкое держит вниз конский волос, привязанный к полу. Над узлом волоса —
// линза на дуге. Пятно света ползёт по полу с запада и в полдень приходит на узел.
export const GONG = { AT: [5104, 10770], R: 15.6, PAD: 18.6, COL: 25.4, BAND: 4.4, DOME: 10.4, HX: 8.9, HOOP: 11, DISC: 5.7, DY: 12.2, PIV: 20.4, TAIL: 8.9, RISE: 1.66, N: 12, EVERY: 2, FALL: 0.5, NOON: 0.21, CLEAR: 0.7 };
const PHI = Math.PI / 6, HEX = (r, y) => Array.from({ length: 6 }, (_, k) => [Math.cos(k * TAU / 6) * r, y, -Math.sin(k * TAU / 6) * r]);          // углы: восток, дальше против часовой
const gongTop = g => (g.gong ??= Math.max(0, ...HEX(GONG.PAD, 0).map(p => g(p[0], p[2])), g(0, 0)) + 0.7), gongLow = g => Math.min(0, ...HEX(GONG.PAD + 3.4, 0).map(p => g(p[0], p[2]))) - 1.5;
const MOTTO = [['HORAS', 210], ['NON', 150], ['NUMERO', 90], ['NISI', 30], ['SERENAS', 330], ['', 270]];                                          // слово и куда смотрит грань, градусов от востока к югу
const LENS = { PHI: Math.atan2(1, -ZS * shadowAt(GONG.NOON).dy) };                                                                               // полуденное солнце: высота, радиан
const lensAt = Y => [GONG.HX, Y + Math.sin(LENS.PHI) * GONG.HOOP, Math.cos(LENS.PHI) * GONG.HOOP];
// куда линза кладёт свет в час p: [x, z] на полу
export function spotAt(p) { const s = shadowAt(p), h = Math.sin(LENS.PHI) * GONG.HOOP, [x, , z] = lensAt(0); return [x + h * s.dx, z + h * ZS * s.dy]; }

export function buildGong(m, g, o = {}) {
  const { R, PAD, COL, BAND, DOME, HX, HOOP, PIV } = GONG, Y = gongTop(g), lo = gongLow(g), ph = PHI;
  // площадка: три ступени, нижние уходят в склон; по полу — полуденная черта через узел волоса
  m.lathe([[PAD + 3.4, lo], [PAD + 3.4, Y - 2.2], [PAD + 1.7, Y - 2.2], [PAD + 1.7, Y - 1.1], [PAD, Y - 1.1], [PAD, Y], [PAD - 1.1, Y]], 6, { ph, ...STONE });
  m.poly(m.ring(6, Y, PAD - 1.1, PAD - 1.1, ph), { ...NIGHT, id: m.id() });                                                                          // пол чёрный, сланцевый: на белом полуденного света не видно
  m.quad([HX - 0.17, Y + 0.05, 14], [HX + 0.17, Y + 0.05, 14], [HX + 0.17, Y + 0.05, -14], [HX - 0.17, Y + 0.05, -14], { ...BONE, id: 250 });
  // колонны и кружево под карнизом
  for (const [x, , z] of HEX(R, 0)) m.push().move(x, Y, z).lathe([[1.15, 0], [1.15, 0.7], [0.62, 1.5], [0.46, 3], [0.4, COL - 3.2], [0.56, COL - 2], [1, COL - 0.6], [1, COL]], 6, { smooth: true, ...IRON }).pop();
  for (let k = 0; k < 6; k++) { const a = HEX(R, 0)[k], b = HEX(R, 0)[(k + 1) % 6], P = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [mix(a[0], b[0], u), Y + COL - 0.5 - 3.6 * (2 * u - 1) ** 2, mix(a[2], b[2], u)]; }); m.tube(P, 0.2, 3, { ...IRON, id: m.id() }); }
  // карниз
  const y0 = Y + COL, W = R + 0.9, ap = W * Math.cos(PHI);
  for (const [word, deg] of MOTTO) {
    m.push().rotY(Math.PI / 2 - deg * Math.PI / 180).move(0, 0, ap);
    m.box(-W / 2, y0, -0.9, W / 2, y0 + BAND, 0, { ...T(0.07), id: m.id() });
    for (const [a, b, d] of [[-0.35, 0.45, 0.5], [BAND - 0.5, BAND + 0.45, 0.8]]) m.box(-W / 2 - d * 0.55, y0 + a, -1.1, W / 2 + d * 0.55, y0 + b, d, { ...T(0.24), id: m.id() });
    if (word) setType(m, (u, v, n) => [u, y0 + v, n], word, { ...BONE, id: m.id() }, { face: 'roman', h: 2.35, x: 0, y: 1.02, align: 'c', track: 0.1, n: 0.12 });
    m.pop();
  }
  // верх: рёбра сходятся в узел, на нём — армиллярная сфера
  const y1 = y0 + BAND, rib = u => [Math.cos(u * Math.PI / 2) ** 0.85 * (W - 0.8), y1 + Math.sin(u * Math.PI / 2) * DOME];
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6; m.tube(Array.from({ length: 8 }, (_, i) => { const [r, y] = rib(i / 7 * 0.97); return [Math.cos(a) * r, y, -Math.sin(a) * r]; }), 0.3, 4, { ...IRON, id: m.id() }); }
  for (const u of [0.36, 0.68]) { const [r, y] = rib(u); m.tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * TAU) * r * 0.985, y, Math.sin(i / 12 * TAU) * r * 0.985]), 0.2, 3, { ...IRON, id: m.id() }); }
  const yt = y1 + DOME; m.push().move(0, yt - 0.4, 0).lathe([[1.5, 0], [0.9, 0.7], [0.4, 1.2], [0.4, 2]], 6, { smooth: true, ...IRON }).pop();
  m.push().move(0, yt + 4, 0).rotZ(0.41); for (const [ax, r] of [[0, 2.5], [1, 2.42], [2, 2.34]]) { m.push(); if (ax === 1) m.rotX(Math.PI / 2); if (ax === 2) m.rotZ(Math.PI / 2); m.tube(Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * TAU) * r, 0, Math.sin(i / 14 * TAU) * r]), 0.17, 3, { ...T(0.3), id: m.id() }); m.pop(); } thread(m, [0, -3, 0], [0, 3.1, 0], 0.14, { ...T(0.3), id: m.id() }); m.pop();
  // стан гонга: две стойки, перекладина
  for (const s of [-1, 1]) { m.push().move(0, Y, s * 7.3).lathe([[1.7, 0], [1.7, 0.6], [0.6, 1.3], [0.5, PIV - 0.8], [0.9, PIV - 0.2], [0.9, PIV + 0.7], [0, PIV + 1.5]], 6, { smooth: true, ...IRON }).pop(); m.tube([[0, Y + PIV - 4.4, s * 7.1], [0, Y + PIV - 1.3, s * 5.9], [0, Y + PIV - 0.2, s * 3.4]], 0.24, 3, { ...IRON, id: m.id() }); }
  m.tube([[0, Y + PIV, -7.3], [0, Y + PIV, 7.3]], 0.42, 5, { ...IRON, id: m.id() });
  // дуга с линзой: два обруча в плоскости полудня, узел волоса — в их середине
  for (const s of [-1, 1]) { const x = HX + s * 1.75; m.tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI; return [x, Y + Math.sin(a) * HOOP, Math.cos(a) * HOOP]; }), 0.26, 4, { ...T(0.3), id: m.id() }); for (const q of [-1, 1]) m.push().move(x, Y, q * HOOP).lathe([[0.8, 0], [0.8, 0.5], [0.3, 0.9]], 6, { ...IRON, cap: 'u' }).pop(); }
  m.push().move(...lensAt(Y)).rotX(Math.PI / 2 - LENS.PHI); m.tube(Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * TAU) * 1.62, 0, Math.sin(i / 14 * TAU) * 1.62]), 0.3, 4, { ...T(0.34), id: m.id() }); m.pop();
  m.push().move(HX, Y, 0).lathe([[0.75, 0], [0.75, 0.35], [0.3, 0.6], [0.3, 1]], 6, { ...IRON, cap: 'u' }).pop();                                    // крюк, к которому привязан волос
  if (o.hot) gongWorks(m, Y, 1, 0, true);                                                 // кольцо сгорело: волос первым, молот упал и лежит на гонге
  return m;
}

// ── что с гонгом сейчас ── q: { phase, clear, noon, seen }. mem: ph — час в прошлый раз; at — час, когда лопнул волос (null — цел); n — сколько ударов положено; owed — полдень
// был красным: часы ждут, пока вернутся тени. Отдаёт, сколько секунд прошло от искры, или null
export function gongStep(mem, q) {
  const { NOON, N, EVERY, FALL, CLEAR } = GONG, first = mem.ph === undefined, was = mem.ph, p = q.phase, red = q.noon > 0.02;
  if (first) { mem.at = null; mem.owed = red && p >= NOON; } else if (p < was - 0.5) { mem.at = null; mem.owed = false; }                              // новые сутки — новый волос
  if (first ? p >= NOON && p < NOON + ((N - 1) * EVERY + FALL + 3) / DAY : was < NOON && p >= NOON && p - was < 0.5) { if (red) mem.owed = true; else if (q.clear > CLEAR) { mem.at = NOON; mem.n = N; mem.rung = first ? strikes((p - NOON) * DAY - 0.05, N) : 0; } }
  if (mem.at !== null && red && (p - mem.at) * DAY < (mem.n - 1) * EVERY + FALL) { mem.at = null; mem.owed = true; }                                   // тени пропали посреди боя
  if (mem.owed && !red && q.clear > CLEAR) { mem.owed = false; if (p < 0.42) { mem.at = p; mem.n = 1; mem.rung = 0; } }                               // тени вернулись: один, запоздалый
  if (mem.at !== null && p < mem.at - 1e-9) mem.at = null;                                                                                               // час переставили назад
  mem.ph = p; let t = mem.at === null ? null : (p - mem.at) * DAY;
  if (t !== null && !q.seen && t > (mem.n - 1) * EVERY + FALL + 6) { mem.at = null; t = null; }                                                         // отзвонил и никто не смотрит — молот снова на волосе
  return t;
}
export const strikes = (t, n) => (t === null || t < GONG.FALL ? 0 : Math.min(n, 1 + Math.floor((t - GONG.FALL) / GONG.EVERY)));                            // сколько ударов уже было
// насколько опущен молот: 0 — взведён, 1 — на гонге
export function hammerAt(t, n) {
  const { EVERY, FALL } = GONG; if (t === null || t < 0.1) return 0; if (t < FALL) return ((t - 0.1) / (FALL - 0.1)) ** 2;
  const i = strikes(t, n) - 1, a = t - FALL - i * EVERY; if (i >= n - 1) return 1 - 0.08 * Math.exp(-a * 3) * Math.abs(Math.sin(a * 11));               // последний: подпрыгнул и лёг
  const fall = cl((a - EVERY + 0.28) / 0.28); return a < 0.14 ? 1 - 0.1 * Math.sin(a / 0.14 * Math.PI) : 1 - 0.4 * smooth((a - 0.14) / 1.3) * (1 - fall * fall);
}
const gongSway = (t, n) => { const k = strikes(t, n); if (!k) return 0; const a = t - GONG.FALL - (k - 1) * GONG.EVERY; return 0.12 * Math.exp(-a * 0.9) * Math.sin(a * 5.2); };
// удар: бронза без середины — тона вразнобой, верхние гаснут раньше. Слышен на всё кольцо: вдали — один низ
const BELL = [5.6, b => b.hit(1, [[98, 0.7, 1.35], [146, 0.95, 1.2], [207, 0.85, 1.05], [251, 0.6, 0.9], [334, 0.55, 0.72], [402, 0.42, 0.55], [517, 0.36, 0.42], [655, 0.26, 0.3], [913, 0.2, 0.17], [1380, 0.14, 0.09], [2140, 0.08, 0.045]], 4.2).hiss(0.05, 300, 2600, 0.03, 0, 0.05, 2)];
function strike(E) { if (!ready()) return; const d = far(E), dx = -E.x, dz = -E.z; OSND.play(OSND.grain('sky:gong', BELL, 2), { lv: 0.12 / (1 + d / 330), rate: 1 + 0.004 * (Math.random() - 0.5), pan: OSND.panOf(dx, dz, E.yaw || 0) * 0.7, back: OSND.backOf(dx, dz, E.yaw || 0), top: 12000 / (1 + d / 260) }); }
const SNAP = [0.5, b => b.hit(0.6, [[2300, 1, 0.006], [5200, 0.6, 0.004]], 0.2).hiss(0.7, 3200, 9000, 0.34, 0.01, 0.04, 1.8, 700)];

// рычаг и гонг: down — насколько опущен молот, sway — качание. Лёгкое плечо — к волосу, тяжёлое — с молотом. Отдаёт, где конец лёгкого плеча
function gongWorks(m, Y, down, sway, near) {
  const { DISC, DY, PIV, TAIL, RISE } = GONG;
  const th = RISE * down - 0.1, rad = Math.hypot(PIV - DY, 2.1), arm = th + 0.1 - RISE + Math.PI + Math.atan2(PIV - DY, 2.1), tail = [Math.cos(th) * TAIL, Y + PIV + Math.sin(th) * TAIL, 0];
  m.push().move(0, Y + PIV, 0); m.lathe([[0, -0.8], [0.8, -0.5], [0.8, 0.5], [0, 0.8]], 6, IRON);
  m.push().rotZ(th).box(0, -0.24, -0.3, TAIL, 0.24, 0.3, { ...T(0.3), id: m.id() }).pop();
  m.push().rotZ(arm).box(0, -0.3, -0.34, rad, 0.3, 0.34, { ...T(0.3), id: m.id() }).move(rad, 0, 0).lathe([[1.15, -1.9], [1.5, -1.5], [1.5, 1.5], [1.15, 1.9]], near ? 8 : 5, { ...T(0.56), id: m.id(), cap: 'ud' }).pop();
  // гонг качается на двух шнурах
  m.push().rotZ(sway); for (const s of [-1, 1]) thread(m, [0, 0, s * 2.7], [0, DY - PIV + DISC * 0.86, s * 2.7], 0.12, { ...IRON, id: m.id() });
  const q = near ? 20 : 10; m.move(0, DY - PIV, 0).rotZ(-Math.PI / 2); m.lathe([[DISC, -1], [DISC, 0], [DISC - 0.55, 0.2]], q, { smooth: true, ...T(0.3) }); m.lathe([[DISC - 0.55, 0.2], [2.3, 0.2]], q, { ...BRONZE, id: m.id() }); m.lathe([[2.3, 0.2], [1.9, 0.75], [1.1, 1.15], [0, 1.25]], q, { smooth: true, ...T(0.95), id: m.id() }); m.poly(m.ring(q, -0.25, DISC - 0.1).reverse(), { ...BRONZE, id: m.id() });
  m.pop(); m.pop();
  return tail;
}
export function liveGong(m, tk, E, g, mem) {
  const { HX, NOON } = GONG, A = AIR, Y = gongTop(g), d = far(E), t = gongStep(mem, { phase: E.phase, clear: A.clear, noon: A.noon, seen: seen(E) }), n = mem.n || 0;
  for (const k = strikes(t, n); (mem.rung || 0) < k && t !== null; ) { mem.rung = (mem.rung || 0) + 1; if (mem.rung === k) strike(E); }
  if (d > 1300) return;                                                                    // вдали гонг только слышен
  if (t !== null && !mem.snap && t < 0.4) { mem.snap = true; sound(E, 'волос', SNAP, HX, 0, { R: 130, lv: 0.05 }); } if (t === null) mem.snap = false;
  const tail = gongWorks(m, Y, hammerAt(t, n), gongSway(t, n), d < 160);
  if (d > FAR) return;
  // волос: цел — натянут; лопнул — обрывок на рычаге
  if (t === null) thread(m, tail, [HX, Y + 0.9, 0], 0.1, { ...BONE, id: 248 });
  else m.tube([[tail[0], tail[1], 0], [tail[0] + 0.5, tail[1] - 1.8, 0.4], [tail[0] - 0.3 + Math.sin(t * 3) * 0.5, tail[1] - 3.4, 0.2]], 0.1, 3, { ...BONE, id: 248 });
  // линза: в дождь и ночью — тёмное стекло; светит — зажглась
  const lit = E.sun ? smooth((A.clear - 0.5) / 0.4) * smooth((E.el - 0.12) / 0.2) : 0;
  m.push().move(...lensAt(Y)).rotX(Math.PI / 2 - LENS.PHI); m.poly(m.ring(12, 0.05, 1.5), lit > 0.5 ? { ...BONE, id: 247 } : { ...T(0.08), id: 247 }); if (!(lit > 0.5)) m.poly([[-1.1, 0.12, -0.3], [-0.5, 0.12, -1], [-0.2, 0.12, -1], [-0.8, 0.12, -0.2]], { ...BONE, id: 246 }); m.pop();
  if (d > 200) return;
  // пятно на полу: край мягкий, к полудню собирается в точку
  if (lit > 0.02) { const [x, z] = spotAt(E.phase), off = Math.hypot(x - HX, z), r = (0.85 + 0.06 * off ** 1.2) * Math.sqrt(lit); if (Math.hypot(x, z) < GONG.PAD - 1.6) for (const [k, e, y] of [[1.35, 0.42, 0.1], [0.82, 0.98, 0.14]]) m.push().move(x, Y + y, z).poly(m.ring(12, 0, r * k * (1 + 0.05 * off), r * k), { ...GLOW(e * lit), id: 245 }).pop(); }
  // за четыре секунды до полудня волос дымит; искра; дым уходит вверх ниткой
  const near = lit > 0.5 && t === null ? cl(1 - (NOON - E.phase) * DAY / 4) * (E.phase < NOON ? 1 : 0) : 0, hot = t === null ? near * 0.35 : cl(1 - t / 5), up = t === null ? 5 * near : Math.min(17, 5 + t * 6);
  if (hot > 0.01) { const [rx, rz] = facing(E, HX, 0), L = 9, s = tk / 60, id = 244, at = i => { const y = i / L * up, w = 0.12 + 0.022 * y, b = Math.sin(y * 0.42 - s * 1.7) * 0.06 * y + 0.003 * y * y; return [HX + rx * b, Y + 1.6 + y, rz * b, w]; };
    for (let i = 0; i < L; i++) { const a = at(i), b = at(i + 1); if (i > 6 && roll(i, Math.floor(s * 3)) < 0.5) continue; m.quad([a[0] - rx * a[3], a[1], a[2] - rz * a[3]], [a[0] + rx * a[3], a[1], a[2] + rz * a[3]], [b[0] + rx * b[3], b[1], b[2] + rz * b[3]], [b[0] - rx * b[3], b[1], b[2] - rz * b[3]], { ...GLOW((0.5 - 0.035 * i) * (0.35 + 0.65 * hot)), id }); } }
  if (t !== null && t < 0.7) spark(m, E, HX, Y + 1.9, 0, (E.calm ? 1 : 2.2) * (1 - (t / 0.7) ** 2)); else if (near > 0.7) spark(m, E, HX, Y + 1.5, 0, 0.5);
}
// искра: четыре луча свечой, лицом к глазу
function spark(m, E, x, y, z, s) { const [rx, rz] = facing(E, x, z), P = (u, v) => [x + rx * u * s, y + v * s, z + rz * u * s], o = { ...CANDLE, id: 243 }, w = 0.2; m.quad(P(-w, -w), P(w, -w), P(w, w), P(-w, w), o); for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) m.tri(P(u * w - v * w, v * w + u * w), P(u * w + v * w, v * w - u * w), P(u, v), o); }

// ═════════ РАТУША ═════════
// На рисунке игры провод — черта в одну точку (src/sprites/arch/enlightenment.js hallBody), и в объёме его съедает кладка. Здесь он протянут: от штыря по скату, по углу на скобах, в землю —
// как сказано, «чтобы видели». Точки — в мерах того же рисунка (72 × 88).
export const HALL = { W: 72, ROD: [60.5, 25.4, 38], WIRE: [[61, 38], [65, 42], [68.6, 45.6], [69.6, 47.4], [69.6, 57], [69.6, 65], [69.6, 76], [69.6, 88]], CLIPS: [50.5, 58.5, 69, 79], FLASH: 0.5,
  // окна рисунка: x, y, ширина, высота; первое — балконная дверь: заседают там. Свечу ставят на подоконник, и светится всё окно
  PANES: [[32, 50, 8, 12], [25, 52, 3, 9], [44, 52, 3, 9], [13, 52, 5, 10], [55, 52, 5, 10], [4, 52, 5, 10], [64, 52, 5, 10], [25, 71, 3, 10], [44, 71, 3, 10], [13, 71, 5, 12], [55, 71, 5, 12], [4, 71, 5, 12], [64, 71, 5, 12]] };
// лицо постройки: z самой передней грани над точкой (x, y) стены; нет камня — null
function frontOf(q) {
  const { pos, idx } = q.vol, V = new Float64Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const p = toWall(q, pos[i], pos[i + 1], pos[i + 2]); V[i] = p[0]; V[i + 1] = p[1]; V[i + 2] = p[2]; }
  return (x, y) => { let z = null; for (let t = 0; t + 2 < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, d = (V[b + 1] - V[c + 1]) * (V[a] - V[c]) + (V[c] - V[b]) * (V[a + 1] - V[c + 1]); if (Math.abs(d) < 1e-9) continue; const u = ((V[b + 1] - V[c + 1]) * (x - V[c]) + (V[c] - V[b]) * (y - V[c + 1])) / d, v = ((V[c + 1] - V[a + 1]) * (x - V[c]) + (V[a] - V[c]) * (y - V[c + 1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const w = u * V[a + 2] + v * V[b + 2] + (1 - u - v) * V[c + 2]; if (z === null || w > z) z = w; } return z; };
}
function hallPlan(q) {
  const at = (px, py) => planAt(q, HALL.W, px, py), front = frontOf(q), [rx, ry, rf] = HALL.ROD, s = planK(q, HALL.W), rod = at(rx, ry), zr = front(rod[0], at(rx, ry + 5)[1]) ?? -30;
  const wire = HALL.WIRE.map(([px, py]) => { const [x, y] = at(px, py), z = front(x, y - 0.6); return [x, y, z]; }); for (let i = 0; i < wire.length; i++) if (wire[i][2] === null) wire[i][2] = (wire[i - 1] || wire[i + 1])[2]; for (const p of wire) p[2] += 1.5;
  const foot = wire[wire.length - 1]; foot[1] = q.ground(foot[0], foot[2] + 1) - 1;
  return { s, rod: [[rod[0], rod[1], zr + 1.1], [rod[0], at(rx, rf)[1], zr + 1.1]], wire, clips: HALL.CLIPS.map(py => { const [x, y] = at(69.6, py); return [x, y, (front(x, y) ?? 0)]; }), panes: HALL.PANES.map(([px, py, w, h]) => { const [x0, y1] = at(px, py), [x1, y0] = at(px + w, py + h), z = front((x0 + x1) / 2, (y0 + y1) / 2) ?? -4, u = w > 3 ? 0.36 + 0.28 * roll(px, py) : 0.5; return { x0, x1, y0, y1, z: z + 0.35, cx: mix(x0, x1, u) }; }) };
}
// остриё штыря — туда и бьёт молния (main.js strikeNow)
export const hallTip = q => { const [rx, ry] = HALL.ROD, [x, y] = planAt(q, HALL.W, rx, ry); return [x, y, (frontOf(q)(x, planAt(q, HALL.W, rx, ry + 5)[1]) ?? -30) + 1.1]; };
// свечи: когда зажечь и когда погасить. mem: on — часы, когда пропали тени; off — когда вернулись. Отдаёт, сколько секунд горит i-я (или −1)
export function candleStep(mem, noon, t) { if (noon > 0.5) { if (mem.on === undefined || mem.off !== undefined) { mem.on = mem.calm ? t : t - 60; mem.off = undefined; } } else { if (mem.on !== undefined && mem.off === undefined) mem.off = t; if (mem.off !== undefined && t - mem.off > 40) mem.on = mem.off = undefined; mem.calm = true; } }
export const candleAge = (mem, i, t) => { if (mem.on === undefined) return -1; const n = HALL.PANES.length, a = t - mem.on - (4 + i * 2.6 + roll(i, 5) * 1.5); return a < 0 || (mem.off !== undefined && t - mem.off > 3 + (n - 1 - i) * 1.9 + roll(i, 9) * 1.2) ? -1 : a; };   // гасят от последней к первой
// окно со свечой: свет расходится от огонька на всю раму; сама свеча — тёмной фигурой на свету, огонёк белый
function candle(m, p, a, tk, i, s) {
  const k = smooth(a / 0.7), fy = p.y0 + 9 * s, L = (v, c) => mix(c, v, k), z = p.z, h = (5.2 + 0.4 * Math.sin(tk * 0.21 + i * 2.1)) * s, w = 1.25 * s, b = 0.35 * s * Math.sin(tk * 0.063 + i);
  m.quad([L(p.x0, p.cx), L(p.y0, fy), z], [L(p.x1, p.cx), L(p.y0, fy), z], [L(p.x1, p.cx), L(p.y1, fy), z], [L(p.x0, p.cx), L(p.y1, fy), z], { ...CANDLE, id: 242 });
  m.box(p.cx - 1.1 * s, p.y0, z + 0.3, p.cx + 1.1 * s, p.y0 + 6 * s, z + 2 * s, { ...NIGHT, id: 241, skip: 'bd' }); m.box(p.cx - 2.3 * s, p.y0, z + 0.3, p.cx + 2.3 * s, p.y0 + 1 * s, z + 2.6 * s, { ...NIGHT, id: 241, skip: 'bd' });
  const y = p.y0 + 6.5 * s; m.poly([[p.cx, y, z + 1.1], [p.cx + w, y + h * 0.34, z + 1.1], [p.cx + w * 0.55 + b * 0.5, y + h * 0.68, z + 1.1], [p.cx + b, y + h, z + 1.1], [p.cx - w * 0.55 + b * 0.5, y + h * 0.68, z + 1.1], [p.cx - w, y + h * 0.34, z + 1.1]], { ...BONE, id: 239 });
}

export function liveHall(m, tk, A, q, mem, E) {
  const d = Math.hypot(E.ex - q.X, E.ez - q.Z); if (d > 2200) return; const P = mem.plan ||= hallPlan(q), k = q.k / 2.4;
  if (d < 900) { const o = { ...T(0.06), id: 241 }; m.tube([P.rod[1], ...P.wire], 0.62 * k, 4, o); for (const [x, y, z] of P.clips) m.box(x - 1.5, y - 0.6, z - 0.2, x + 1.5, y + 0.6, z + 2.5, { ...T(0.5), id: m.id() }); }
  // удар: провод виден весь
  if (A.boltId === 'ar_78' && A.bolt < HALL.FLASH) { const f = 1 - A.bolt / HALL.FLASH, r = k * (0.7 + 1.5 * f), o = { ...BONE, id: 240 }, tip = P.rod[0]; m.tube([tip, P.rod[1], ...P.wire], r, 4, o);
    const a = A.boltAt && toWall(q, ...A.boltAt); if (a && Math.hypot(a[0] - tip[0], a[1] - tip[1], a[2] - tip[2]) > 4) { const n = 6, L = [a]; for (let i = 1; i < n; i++) { const u = i / n, w = 16 * Math.sin(u * Math.PI); L.push([mix(a[0], tip[0], u) + (roll(i, 3) - 0.5) * w, mix(a[1], tip[1], u) + (roll(i, 7) - 0.5) * w, mix(a[2], tip[2], u)]); } L.push(tip); m.tube(L, r, 3, o); }
    const [x, , z] = P.wire[P.wire.length - 1]; for (let i = 0; i < 6; i++) { const a = 0.35 + i / 5 * 2.5 + (roll(i, 1) - 0.5) * 0.4, l = (7 + 9 * roll(i, 2)) * (0.4 + 0.6 * f), c = Math.cos(a), s = Math.sin(a), X = x + c * l, Z = z + s * l, y0 = q.ground(x, z) + 0.5, w = 0.55; m.tri([x - s * w, y0, z + c * w], [X, q.ground(X, Z) + 0.35, Z], [x + s * w, y0, z - c * w], o); } }
  // «принесите свечи»
  const M = keep('свечи'); candleStep(M, A.noon, A.t); if (M.on !== undefined) P.panes.forEach((p, i) => { const a = candleAge(M, i, A.t); if (a >= 0) candle(m, p, a, tk, i, k); });
}
liveHall.always = true;

// ═════════ ДЕСЯТИЧНЫЕ ЧАСЫ ═════════
// Декрет 5 октября 1793 года делил сутки на десять часов; полдень приходился на пять. Обязательными они были до апреля 1795-го. Стрелка одна: круг — за сутки мира.
export const TEN = { Y: 24, R: 7.6 };
export const tenAt = phase => (((phase - GONG.NOON) * 10 + 5) % 10 + 10) % 10;              // десятичный час: полдень — ровно пять, полночь — десять, она же ноль
export function buildTen(m, g, o = {}) {
  const { Y, R } = TEN; m.push().rotY(o.face || 0);
  m.lathe([[3, g(0, 0) - 1.5], [3, 0.8], [2.1, 1.5], [1.5, 3.4], [0.85, 5], [0.7, 13.4], [1.3, 14.4], [0.95, 15.6], [0.95, 16.6]], 8, { smooth: true, ...IRON });
  m.push().move(0, Y, 0).rotX(Math.PI / 2); m.lathe([[R - 0.2, -1.9], [R + 0.75, -1.5], [R + 0.75, 1.1], [R + 0.35, 1.7], [R - 0.1, 1.2]], 28, { smooth: true, ...IRON }); m.pop();
  m.push().move(0, Y, 0); m.poly(Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * TAU) * R, Math.sin(i / 28 * TAU) * R, 1.25]), { ...BONE, id: m.id() }); m.poly(Array.from({ length: 28 }, (_, i) => [-Math.cos(i / 28 * TAU) * R, Math.sin(i / 28 * TAU) * R, -1.8]), { ...IRON, id: m.id() });
  const o1 = { ...NIGHT, id: m.id() }; for (let i = 1; i <= 10; i++) { const a = i / 10 * TAU, s = Math.sin(a), c = Math.cos(a), w = 0.13; setType(m, (u, v, n) => [u, v, 1.25 + n], String(i), o1, { face: 'roman', h: 1.75, x: s * 5.35, y: c * 5.35 - 0.87, align: 'c', track: i === 10 ? -0.04 : 0, n: 0.06 }); m.quad([s * 6.75 - c * w, c * 6.75 + s * w, 1.31], [s * 7.4 - c * w, c * 7.4 + s * w, 1.31], [s * 7.4 + c * w, c * 7.4 - s * w, 1.31], [s * 6.75 + c * w, c * 6.75 - s * w, 1.31], o1); }
  m.move(0, R + 0.5, 0).lathe([[1.2, 0], [0.7, 0.8], [0.95, 1.5], [0.5, 2.3], [0, 3.6]], 6, { smooth: true, ...IRON }); m.pop();
  m.pop(); return m;
}
export function liveTen(m, tk, E) {
  const a = tenAt(E.phase) / 10 * TAU, o = { ...NIGHT, id: 239 }, P = (l, w) => [Math.sin(a) * l + Math.cos(a) * w, Math.cos(a) * l - Math.sin(a) * w, 0];
  m.push().rotY(E.face || 0).move(0, TEN.Y, 1.42); m.poly([P(-1.9, -0.45), P(-1.9, 0.45), P(0.4, 0.62), P(3, 0.5), P(4.5, 0), P(3, -0.5), P(0.4, -0.62)].reverse(), o); m.poly(Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * TAU) * 0.62, Math.sin(i / 8 * TAU) * 0.62, 0.08]), { ...RED, id: 238 }); m.pop();
}

// ═════════ НАСОС ═════════
// Ручной насос: бак на колёсах, коромысло, медный колпак. Рукав подвязан к треноге и смотрит в небо — туда, где в красный полдень стоит лицо солнца. Никого.
export const PUMP = { AT: [4416, 11797], NOZ: [23, 20.6, 7], G: 90, TOP: 66, VX: 1.5, VZ: 9.5, SPREAD: 7.5, HZ: 1.05 };
const PV = Math.sqrt(2 * PUMP.G * (PUMP.TOP - PUMP.NOZ[1])), PT = PV / PUMP.G + Math.sqrt(2 * PUMP.TOP / PUMP.G);        // скорость вверх; сколько капля в воздухе
export const PUMP_FALL = [PUMP.NOZ[0] + PUMP.VX * PT, PUMP.NOZ[2] + PUMP.VZ * PT];                                         // куда падает
// где капля через u (0…1) пути; a, b — её доля разброса, −1…1. До SPLIT струя цела, дальше рассыпается
const SPLIT = 0.24, wayAt = (u, a, b, k = 1) => { const s = u * PT, f = Math.max(0, u - SPLIT) * PT, P = PUMP, vy = PV * Math.sqrt(k); return [P.NOZ[0] + P.VX * s + a * P.SPREAD * f, P.NOZ[1] + vy * s - P.G * s * s / 2, P.NOZ[2] + P.VZ * s + b * P.SPREAD * f]; };
export function buildPump(m, g) {
  const gy = (x, z) => g(x, z), y0 = Math.max(0, gy(-9, 0), gy(9, 0)) - 0.2, wood = T(0.24), rim = T(0.16);
  m.push().move(0, y0, 0);
  // колёса: обод, ступица, десять спиц; задние больше
  for (const [x, R] of [[-9, 6.4], [9.2, 5.2]]) for (const s of [-1, 1]) { m.push().move(x, R, s * 7.2); const id = m.id(), n = 18, w = 0.55, P = (r, k, z) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r, z], o = { ...rim, id };
    for (let k = 0; k < n; k++) { m.quad(P(R, k, -w), P(R, k + 1, -w), P(R, k + 1, w), P(R, k, w), o); m.quad(P(R - 0.95, k, w), P(R, k, w), P(R, k + 1, w), P(R - 0.95, k + 1, w), o); m.quad(P(R, k, -w), P(R - 0.95, k, -w), P(R - 0.95, k + 1, -w), P(R, k + 1, -w), o); m.quad(P(R - 0.95, k + 1, -w), P(R - 0.95, k, -w), P(R - 0.95, k, w), P(R - 0.95, k + 1, w), o); }
    for (let k = 0; k < 5; k++) m.push().rotZ(k * Math.PI / 5).box(-R + 0.7, -0.28, -0.25, R - 0.7, 0.28, 0.25, { ...wood, id: m.id() }).pop(); m.push().rotX(Math.PI / 2).lathe([[0.9, -1.1], [1.15, 0], [0.9, 1.1]], 7, { ...T(0.4), cap: 'ud' }).pop(); m.pop(); }
  for (const x of [-9, 9.2]) m.box(x - 0.5, x < 0 ? 5.9 : 4.7, -7, x + 0.5, x < 0 ? 6.9 : 5.7, 7, { ...IRON, id: m.id() });
  // рама, бак досками, медный колпак
  for (const s of [-1, 1]) m.box(-14.5, 6.6, s * 4.4 - 0.55, 15.5, 7.8, s * 4.4 + 0.55, { ...T(0.18), id: m.id() });
  m.taper(-10.8, -4.9, 10.8, 4.9, 7.8, -11.8, -5.8, 11.8, 5.8, 14.2, { ...wood, skip: 'd' }); m.box(-12.3, 14.1, -6.3, 12.3, 15, 6.3, { ...T(0.4), id: m.id() });
  for (const s of [-1, 1]) for (const x of [-7.4, -3.7, 0, 3.7, 7.4]) m.box(x - 0.1, 8.2, s * 5.55 - 0.2, x + 0.1, 13.9, s * 5.75 + 0.2, { ...NIGHT, id: 233 });
  m.push().move(0, 15, 0).lathe([[1.7, 0], [1.7, 1.1], [2.5, 2.2], [2.9, 4], [2.6, 6], [1.7, 7.4], [0.6, 8.1], [0.45, 9], [0, 9.3]], 12, { smooth: true, ...T(0.7) }).pop();
  for (const s of [-1, 1]) { m.box(-0.7, 15, s * 4.6 - 0.6, 0.7, 25.4, s * 4.6 + 0.6, { ...T(0.18), id: m.id() }); for (const q of [-1, 1]) m.tube([[q * 4.4, 15, s * 4.6], [q * 0.5, 22.4, s * 4.6]], 0.35, 4, { ...T(0.18), id: m.id() }); }
  // вёдра на крюках вдоль бака, дышло на земле
  for (const x of [-8.6, -4.6, 4.6]) { m.push().move(x, 8.2, 7.6).lathe([[1.25, 0], [1.7, 3.4]], 9, { smooth: true, cap: 'd', ...T(0.32) }); m.poly(m.ring(9, 3.1, 1.55), { ...NIGHT, id: m.id() }); m.tube(Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI; return [Math.cos(a) * 1.65, 3.4 + Math.sin(a) * 1.7, 0]; }), 0.14, 3, { ...IRON, id: m.id() }); m.pop(); }
  m.tube([[15, 6.8, 0], [21, 4.2, 5], [29, 0.9 + gy(29, 13) - y0, 13]], 0.5, 5, { ...wood, id: m.id(), cap: true });
  m.pop();
  // тренога: рукав подвязан к верхушке
  const [nx, ny, nz] = PUMP.NOZ; for (const a of [0.5, 2.6, 4.7]) { const x = nx + Math.cos(a) * 7.4, z = nz - 1.2 + Math.sin(a) * 7.4; m.tube([[x, gy(x, z) - 0.6, z], [nx - Math.cos(a) * 0.9, ny - 1, nz - 1.2 - Math.sin(a) * 0.9]], 0.42, 4, { ...T(0.3), id: m.id(), cap: true }); }
  return m;
}
// сколько насос качает: 0…1. mem: on, off — часы, когда пропали и вернулись тени; wet — насколько мокро под струёй. Отдаёт { run, jet — докуда поднялась струя, limp — опал ли рукав, wet }
export function pumpStep(mem, q) {
  const red = q.noon > 0.5, away = !q.seen || q.t - (mem.last ?? q.t) > 5; mem.last = q.t; if (red && (mem.on === undefined || mem.off !== undefined)) { mem.on = mem.was === false ? q.t : q.t - 60; mem.off = undefined; } if (!red && mem.on !== undefined && mem.off === undefined) { mem.off = q.t; mem.day = q.phase; } mem.was = red;
  if (mem.on === undefined) return { run: 0, jet: 0, fall: 0, limp: 0, wet: 0 };
  const a = q.t - mem.on, b = mem.off === undefined ? 0 : q.t - mem.off;
  if (mem.off !== undefined && away && (b > 230 || q.phase < mem.day - 0.5)) { mem.on = mem.off = undefined; return { run: 0, jet: 0, fall: 0, limp: 0, wet: 0 }; }        // высохло и никто не смотрит — рукав снова в небе
  return { run: smooth(a / 1.5) * (1 - smooth(b / 1.6)), jet: smooth((a - 1.6) / 1.4) * (1 - smooth(b / 1.2)), fall: smooth((a - 3.4) / 1.6) * (1 - smooth((b - 1.1) / 1.3)), limp: smooth((b - 0.4) / 2.2), wet: smooth((a - 3.6) / 9) * (1 - cl((b - 12) / 215)) };
}
const CLANK = [0.34, b => b.hit(0.8, [[142, 0.8, 0.03], [286, 1, 0.026], [731, 0.6, 0.018], [1490, 0.4, 0.03], [2890, 0.25, 0.022]], 1.8).hiss(0.35, 420, 2600, 0.2, 0.05, 0.4, 1.4, 40)];
export function livePump(m, tk, E, g, mem) {
  const A = AIR, d = far(E), S = pumpStep(keep('насос'), { noon: A.noon, t: A.t, phase: E.phase, seen: seen(E, 700) }), y0 = Math.max(0, g(-9, 0), g(9, 0)) - 0.2, [nx, ny, nz] = PUMP.NOZ;
  if (d > 1600) return; const beat = A.t * PUMP.HZ, ang = 0.05 + 0.27 * Math.sin(beat * TAU) * S.run - 0.2 * (1 - S.run);
  if (S.run > 0.4) { const n = Math.floor(beat * 2 + 0.5); if (mem.beat !== undefined && n !== mem.beat) sound(E, 'насос', CLANK, 0, 0, { R: 260, lv: 0.07, rate: n % 2 ? 1 : 1.07 }); mem.beat = n; }
  // коромысло с поперечинами для рук, тяги поршней
  m.push().move(0, y0 + 24.6, 0).rotZ(ang); for (const s of [-1, 1]) m.box(-17.5, -0.55, s * 3.4 - 0.4, 17.5, 0.55, s * 3.4 + 0.4, { ...T(0.3), id: m.id() }); m.tube([[0, 0, -5.4], [0, 0, 5.4]], 0.6, 6, { ...IRON, id: m.id() });
  for (const s of [-1, 1]) m.tube([[s * 17, 0, -11.5], [s * 17, 0, 11.5]], 0.62, 6, { ...T(0.5), id: m.id(), cap: true }); m.pop();
  for (const s of [-1, 1]) { const x = s * 5.4, y = y0 + 24.6 + Math.sin(ang) * x; for (const q of [-1, 1]) thread(m, [x, y, q * 3.4], [x, y0 + 14.8, q * 2.2], 0.3, { ...IRON, id: m.id() }); }
  if (d > 900 && !(S.jet > 0)) return;
  // рукав: от бака по земле к треноге; полный — тугой, опал — висит
  const L = S.limp, G = (x, z, y = 0.8) => [x, g(x, z) + y, z], tip = [nx, ny - 5.5 * L, nz + 2.6 * L], up = [mix(PUMP.VX, 1, L), mix(PV, -40, L), mix(PUMP.VZ, 26, L)], ul = Math.hypot(...up), end = [tip[0] + up[0] / ul * 4.6, tip[1] + up[1] / ul * 4.6, tip[2] + up[2] / ul * 4.6];
  const P = [[11.6, y0 + 10.4, -2.6], [14.6, y0 + 9.6, -4.4], G(16.2, -9.5, 1), G(11, -15.5), G(17, -19), G(25, -14), G(28.5, -4, 1.2 + 4 * (1 - L)), [nx + 2, mix(10.5, 5, L), nz - 1.6], [nx + 0.3, ny - 4.6, nz - 1.3], tip];
  m.sweep(P, u => (u > 0.35 && L > 0 ? [0.95 + 0.5 * L, 0.95 - 0.55 * L] : 0.95), 6, { ...T(0.34), id: m.id(), hatch: 'ring', fine: d < 200 ? 3 : 1 }); m.tube([tip, end], u => 0.85 - 0.45 * u, 6, { ...T(0.85), id: m.id(), cap: true });
  // мокрое пятно: сохнет от краёв
  if (S.wet > 0.01) { const [fx, fz] = PUMP_FALL, R = 19 * Math.sqrt(S.wet), N = 18, o = { tone: 0.02, code: C.GROUND, emis: 0.003, id: 232 }, Q = (k, r) => { const a = k / N * TAU, q = r * (0.8 + 0.34 * roll(k % N, 4) + 0.12 * Math.sin(a * 3 + 1)), x = fx + Math.cos(a) * q, z = fz + Math.sin(a) * q; return [x, g(x, z) + 0.35, z]; }; for (let k = 0; k < N; k++) { m.tri([fx, g(fx, fz) + 0.4, fz], Q(k + 1, R * 0.5), Q(k, R * 0.5), o); m.quad(Q(k, R * 0.5), Q(k + 1, R * 0.5), Q(k + 1, R), Q(k, R), o); } }
  if (!(S.jet > 0) && !(S.fall > 0)) return;
  // струя: до SPLIT — лентой, дальше каплями; кость, которую полдень не заливает (C.SCREEN)
  const W = { tone: 1, code: C.SCREEN, emis: 0, id: 231 }, [rx, rz] = facing(E, nx, nz), big = Math.max(1, d / 170), M = 20, rib = u => { const v = u / M, s = v * SPLIT * 1.25 * S.jet, p = wayAt(Math.min(s, SPLIT), 0, 0), q = wayAt(s, 0, 0), w = (0.5 + 0.62 * Math.min(1, v * 1.5)) * (1 - smooth((v - 0.62) / 0.38) * 0.8) * big, y = 0.55 * Math.sin(A.t * 19 + u * 1.7) * v * v; return [[q[0] - rx * w + y, q[1], q[2] - rz * w], [q[0] + rx * w + y, q[1], q[2] + rz * w]]; };
  if (S.jet > 0.02) for (let i = 0; i < M; i++) { if (i > 8 && (((i - Math.floor(A.t * 11)) % 6) + 6) % 6 === 0) continue; const a = rib(i), b = rib(i + 1); m.quad(a[0], a[1], b[1], b[0], W); }                              // выше середины струя рвётся, и разрывы бегут вверх
  const n = d < 300 ? 86 : 40; for (let k = 0; k < n; k++) { const T1 = PT * (1 - SPLIT * 0.86), c = A.t / T1 + roll(k, 1) * 7, age = c - Math.floor(c), u = SPLIT * 0.86 + age * (1.02 - SPLIT * 0.86); if (age > (S.jet > 0.95 ? 1 : 0) && roll(k, 6) > S.jet && u < 0.6) continue; if (u > SPLIT && u > S.fall + 0.32 && S.fall < 1 && !(S.jet < 0.9 && u > 0.5)) continue;
    const r = Math.sqrt(roll(k, 2 + Math.floor(c) % 5)), a = roll(k, 9 + Math.floor(c) % 7) * TAU, p = wayAt(u, Math.cos(a) * r, Math.sin(a) * r, 0.9 + 0.12 * roll(k, 13)), gy = g(p[0], p[2]); if (p[1] < gy + 0.4) { if (age < 0.985) continue; } const vy = PV - PUMP.G * u * PT, nigh = cl(Math.hypot(E.x - p[0], E.y - p[1], E.z - p[2]) / 62, 0.3, 1) * big, l = Math.min(3.8, 0.9 + Math.abs(vy) * 0.034) * nigh, w = hair(d) * (1.1 + 1.3 * roll(k, 3)), y = Math.max(p[1], gy + 0.3);
    const D = vy > 0 ? 1 : -1, z0 = y + l / 2; m.quad([p[0] - rx * w, z0 - 0.5 * l * D, p[2] - rz * w], [p[0] + rx * w, z0 - 0.5 * l * D, p[2] + rz * w], [p[0] + rx * w * 0.5, z0 + 0.5 * l * D, p[2] + rz * w * 0.5], [p[0] - rx * w * 0.5, z0 + 0.5 * l * D, p[2] - rz * w * 0.5], W); m.quad([p[0] + rx * w, z0 - 0.5 * l * D, p[2] + rz * w], [p[0] - rx * w, z0 - 0.5 * l * D, p[2] - rz * w], [p[0] - rx * w * 0.5, z0 + 0.5 * l * D, p[2] - rz * w * 0.5], [p[0] + rx * w * 0.5, z0 + 0.5 * l * D, p[2] + rz * w * 0.5], W); }                       // капля: штрих по ходу, тоньше к хвосту
  // всплески: кольцо по мокрому
  if (S.fall > 0.3 && d < 420) for (let k = 0; k < 12; k++) { const c = A.t / 0.55 + roll(k, 21) * 9, age = c - Math.floor(c), s = Math.floor(c) % 97, r = 15 * Math.sqrt(roll(k, s + 1)), a = roll(k, s + 5) * TAU, x = PUMP_FALL[0] + Math.cos(a) * r, z = PUMP_FALL[1] + Math.sin(a) * r, y = g(x, z) + 0.45, q = 0.7 + 2.6 * age, w = 0.42 * (1 - age * 0.6); for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU, a1 = (i + 0.72) / 6 * TAU, C2 = (u, e) => [x + Math.cos(u) * e, y, z + Math.sin(u) * e]; m.quad(C2(a1, q - w), C2(a1, q + w), C2(a0, q + w), C2(a0, q - w), W); } }
}

// ═════════ ПОКРАСКА ГАЗОНОВ ═════════
// Табло со словами осмотра и перед ним — газон, залитый по трафарету: слева колер «Весна», справа «Поле для гольфа». Ни одного штриха: в печати живое — штрих, крашеное — ровный тон. За краем — сухая трава.
// Дождь сбивает краску полосами, вниз по склону, к дороге; под ней — та же сухая трава. Наутро покрашено заново — если никто не смотрит.
export const LAWN = { X: [-13, 41], Z: [8, 32], MID: 15, SEC: 75, SAYS: ['ПОКРАСКА ГАЗОНОВ', 'Колер «Весна», колер «Поле для гольфа».', 'Безопасно для детей и животных.', 'Держится до дождя.'] };
const lawnG = (g, f) => { const c = Math.cos(f), s = Math.sin(f); return (x, z) => g(x * c + z * s, -x * s + z * c); };                          // земля в осях табло: x — вправо от смотрящего, z — к нему
const TINT = [{ ...BONE, id: 230 }, { tone: 0.3, code: C.GROUND, emis: 0.26, id: 229 }];
const flat = (m, P, o) => { const a = m.st8(o), i = P.map(p => m.vert(m.V(p[0], p[1], p[2]), [0, 1, 0], a)); for (let k = 1; k < i.length - 1; k++) m.i.push(i[0], i[k], i[k + 1]); };   // краска не знает бугров: нормаль у неё одна
// сухая травинка: два колена, клонится по ветру своей кочки
function blade(m, G, x, z, h, a, b, o) { const y = G(x, z) - 0.2, c = Math.cos(a), s = Math.sin(a), w = 0.26, u = h * 0.55, X = x + c * b * 0.4, Z = z + s * b * 0.4; m.quad([x - s * w, y, z + c * w], [x + s * w, y, z - c * w], [X + s * w * 0.7, y + u, Z - c * w * 0.7], [X - s * w * 0.7, y + u, Z + c * w * 0.7], o); m.tri([X - s * w * 0.7, y + u, Z + c * w * 0.7], [X + s * w * 0.7, y + u, Z - c * w * 0.7], [x + c * b, y + h, z + s * b], o); }
// строка казённым шрифтом: знаков «, » и ф в запечённой гарнитуре (typefaces.js) нет — они собраны тут же, той же толщиной
function plain(m, at, text, o, { h, x, y, max }) {
  const face = 'sign', own = { '«': 0.52, '»': 0.52, 'ф': 0.86 }, runs = text.split(/([«»ф])/).filter(Boolean), W = s => (own[s] ? own[s] * h : typeWidth(s, face, h)), k = Math.min(1, max / runs.reduce((a, s) => a + W(s), 0)); let u = x;
  for (const s of runs) { const w = W(s) * k; if (!own[s]) setType(m, at, s, o, { face, h, x: u, y, sx: k, n: 0.06 });
    else if (s === 'ф') { const c = u + w / 2, r = 0.33 * h * k, b = 0.075 * h * k, q = (a, e) => at(c + Math.cos(a) * r * e, y + 0.355 * h + Math.sin(a) * 0.3 * h * e * 1.15, 0.06); for (let i = 0; i < 12; i++) m.quad(q(i / 12 * TAU, 0.62), q(i / 12 * TAU, 1.08), q((i + 1) / 12 * TAU, 1.08), q((i + 1) / 12 * TAU, 0.62), o); m.quad(at(c - b, y - 0.24 * h, 0.06), at(c + b, y - 0.24 * h, 0.06), at(c + b, y + h * 1.02, 0.06), at(c - b, y + h * 1.02, 0.06), o); }
    else for (const i of [0, 1]) { const d = s === '«' ? 1 : -1, X = u + (0.14 + 0.18 * i) * h * k + (d < 0 ? 0.02 * h : 0), v = y + 0.35 * h, a = 0.16 * h * k, t = 0.1 * h * k, e = [[X + (d > 0 ? 0 : a), v], [X + (d > 0 ? a : 0), v + 0.24 * h], [X + (d > 0 ? a : 0) + t, v + 0.24 * h], [X + (d > 0 ? 0 : a) + t, v], [X + (d > 0 ? a : 0) + t, v - 0.24 * h], [X + (d > 0 ? a : 0), v - 0.24 * h]].map(([p, q]) => at(p, q, 0.06)); m.quad(e[0], e[3], e[2], e[1], o); m.quad(e[0], e[5], e[4], e[3], o); }
    u += w; }
}
export function buildLawn(m, g, o = {}) {
  const f = o.face || 0, G = lawnG(g, f), [X0, X1] = LAWN.X, [Z0, Z1] = LAWN.Z; m.push().rotY(f);
  // табло на двух ногах
  const y0 = G(0, 0); m.push().move(0, y0, 0); for (const s of [-1, 1]) m.box(s * 9 - 0.6, Math.min(G(s * 9, 0) - y0, 0) - 1.5, -0.6, s * 9 + 0.6, 24, 0.6, { ...T(0.2), id: m.id() });
  m.box(-12.4, 9.6, 0.5, 12.4, 24.4, 1.4, { ...T(0.16), id: m.id() }); m.quad([-11.8, 10.2, 1.5], [11.8, 10.2, 1.5], [11.8, 23.8, 1.5], [-11.8, 23.8, 1.5], { ...BONE, id: m.id() });
  const ink = { ...NIGHT, id: m.id() }, at = (u, v, n) => [u, v, 1.5 + n]; setType(m, at, LAWN.SAYS[0], ink, { face: 'poster', h: 2.7, x: 0, y: 19.9, align: 'c', fit: 21.6, n: 0.06 }); LAWN.SAYS.slice(1).forEach((s, i) => plain(m, at, s, ink, { h: 1.35, x: -10.8, y: 16.4 - i * 2.45, max: 21.6 }));
  m.pop();
  // колышки и натянутый по ним шнур: край держали трафаретом
  const C4 = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]]; for (const [x, z] of C4) m.push().move(x, G(x, z), z).box(-0.4, -1, -0.4, 0.4, 3, 0.4, { ...T(0.5), id: m.id() }).pop();
  // у ноги табло — ранец с краской и пистолет на шланге
  { const x = -15.5, z = 3, y = G(x, z); m.push().move(x, y, z).rotY(0.4).box(-2.3, 0, -1.4, 2.3, 7, 1.4, { ...T(0.62), id: m.id() }).box(-1.1, 7, -0.9, 1.1, 8.2, 0.9, { ...T(0.14), id: m.id() }).pop(); m.sweep([[x + 1.6, y + 1, z + 1], [x + 3.4, G(x + 3.4, z + 4) + 0.5, z + 4], [x - 1, G(x - 1, z + 7) + 0.4, z + 7], [x - 5, G(x - 5, z + 5.4) + 0.5, z + 5.4]], 0.3, 5, { ...T(0.12), id: m.id(), fine: 3 }); m.tube([[x - 5, G(x - 5, z + 5.4) + 0.5, z + 5.4], [x - 12, G(x - 12, z + 6.6) + 0.9, z + 6.6]], 0.28, 5, { ...T(0.8), id: m.id(), cap: true }); }
  // живая сухая трава — за краем: у самой кромки гуще
  const dry = { ...T(0.86), id: m.id() }; for (let i = 0; i < 118; i++) { const side = Math.floor(roll(i, 1) * 4), u = roll(i, 2), off = 0.6 + 16 * roll(i, 3) ** 2, x = side === 0 ? X0 - off : side === 1 ? X1 + off : mix(X0 - 6, X1 + 6, u), z = side === 2 ? Z1 + off : side === 3 ? Z0 - off : mix(Z0 - 5, Z1 + 6, u); if (Math.abs(x) < 14 && z < 5) continue; for (let k = 0; k < 2; k++) blade(m, G, x + (roll(i, k + 10) - 0.5) * 1.6, z + (roll(i, k + 14) - 0.5) * 1.4, 1.5 + 2 * roll(i, k + 18), roll(i, k + 22) * TAU, 1 + 1.1 * roll(i, k + 26), dry); }
  m.pop(); return m;
}
// насколько смыто: 0 — свежая краска, 1 — одна сухая трава. mem: w; t — часы погоды в прошлый раз; ph — час; day — сутки. Не зависит от того, смотрят ли; красят — только пока не смотрят
let washed = { w: 0, t: 0, ph: 0, day: 0 };                                                // газон помнит, пока открыта страница: ушёл и вернулся в те же сутки — он всё так же голый; за утро — покрашен
export const _west = () => { KEPT = {}; washed = { w: 0, t: 0, ph: 0, day: 0 }; };               // для проверок: забыть всё
const sameDay = q => q.day === washed.day && q.t >= washed.t && washed.ph + (q.t - washed.t) / DAY < 1;
export function lawnStep(mem, q) {
  if (mem.t === undefined) { mem.w = sameDay(q) ? washed.w : 0; if (q.wet > 0.05) mem.w = Math.max(mem.w, q.rain > 0.02 ? 0.62 * smooth((q.wet - 0.05) / 0.9) : smooth((q.wet + 0.35) / 1.1)); mem.t = q.t; mem.ph = q.phase; mem.day = q.day; mem.flow = q.rain > 0.02 && mem.w < 0.99 ? smooth(mem.w * 5) : 0; }
  const dt = cl(q.t - mem.t, 0, 1), was = mem.w; mem.t = q.t; if (q.phase < mem.ph - 0.5 || q.day !== mem.day) mem.dawn = true; mem.ph = q.phase; mem.day = q.day;
  if (q.drops > 0) mem.w = Math.min(1, mem.w + dt * q.drops / LAWN.SEC); if (mem.dawn && !(q.rain > 0.02) && !q.seen) { mem.w = 0; mem.dawn = false; mem.flow = 0; } if (mem.dawn && mem.w === 0) mem.dawn = false;
  const run = q.drops > 0.02 && mem.w < 1 ? smooth(mem.w * 5) : 0; mem.flow += cl(run - mem.flow, -dt / 26, dt / 8); if (mem.w !== washed.w || mem.w !== was) washed = { w: mem.w, t: q.t, ph: q.phase, day: q.day };
  return mem.w;
}
// полоса i: где по ней уже нет краски [от, до] в долях пути вниз; w — насколько смыто
export function bareOf(i, w) { const z = 0.05 + 0.75 * roll(i, 31), late = 0.5 * roll(i, 37), k = cl((w - late) / (1 - late)); return k <= 0 ? null : [z * (1 - k ** 1.6), z + (1 - z) * k ** 0.62]; }
const STRIPS = (() => { const L = []; let x = LAWN.X[0], i = 0; while (x < LAWN.X[1] - 0.4) { let w = 0.7 + 2.1 * roll(i, 41) ** 1.6; if (x < LAWN.MID && x + w > LAWN.MID) w = LAWN.MID - x; L.push([x, Math.min(LAWN.X[1], x + w), i++]); x += w; } return L; })();
// ручьи: от нижнего края газона туда, куда катится вода; ниже по склону они сходятся
function streamOf(G, x) { let z = LAWN.Z[1] + 0.2, dx = 0, dz = 1; const P = [[x, z]]; for (let k = 0; k < 46; k++) { const e = 2.5, sx = G(x - e, z) - G(x + e, z), sz = G(x, z - e) - G(x, z + e), l = Math.hypot(sx, sz); if (k > 10 && l < 0.1) break; const w = 0.35 * Math.sin(k * 0.9 + P[0][0]); dx = mix(dx, sx / (l + 0.2) + w, 0.4); dz = mix(dz, sz / (l + 0.2), 0.4); const q = Math.hypot(dx, dz) || 1; x += dx / q * 1.5; z += dz / q * 1.5; P.push([x, z]); } return P; }
const RILLS = [[-6, 0.5], [6, 0.8], [14, 0.4], [22, 0.75], [34, 0.55]];                            // откуда бегут и насколько широки
// лужа в низине у дороги: берег там, где земля выше воды. up — на сколько вода стоит над дном
function pondOf(G, [cx, cz], up) { const y = G(cx, cz) + up; return Array.from({ length: 22 }, (_, i) => { const a = -i / 22 * TAU, c = Math.cos(a), s = Math.sin(a); let r = 0.4; while (r < 17 && G(cx + c * r, cz + s * r) < y) r += 0.4; r = Math.max(0.3, r - 0.5); return [cx + c * r, y + 0.3, cz + s * r]; }); }
export function liveLawn(m, tk, E, g, mem) {
  const A = AIR, d = far(E), f = E.face || 0, G = lawnG(g, f), w = lawnStep(mem, { rain: A.rain, drops: A.drops, wet: A.wet, t: A.t, phase: E.phase, day: A.day, seen: seen(E, 520) }), [Z0, Z1] = LAWN.Z, H = 0.45; if (d > 1500) return; m.push().rotY(f);
  const rows = d < 260 ? 6 : 2, lay = (x0, x1, u0, u1, o) => { const n = Math.max(1, Math.ceil((u1 - u0) * rows)); for (let j = 0; j < n; j++) { const a = mix(Z0, Z1, mix(u0, u1, j / n)), b = mix(Z0, Z1, mix(u0, u1, (j + 1) / n)); flat(m, [[x0, G(x0, b) + H, b], [x1, G(x1, b) + H, b], [x1, G(x1, a) + H, a], [x0, G(x0, a) + H, a]], o); } };
  if (w <= 0) for (const [a, b, o] of [[LAWN.X[0], LAWN.MID, TINT[0]], [LAWN.MID, LAWN.X[1], TINT[1]]]) for (let i = 0; i < 4; i++) lay(mix(a, b, i / 4), mix(a, b, (i + 1) / 4), 0, 1, o);
  else for (const [a, b, i] of STRIPS) { const o = TINT[a < LAWN.MID ? 0 : 1], q = bareOf(i, w); if (!q) lay(a, b, 0, 1, o); else { if (q[0] > 0.01) lay(a, b, 0, q[0], o); if (q[1] < 0.99) lay(a, b, q[1], 1, o); } }
  // из-под краски — редкие сухие травинки
  const thin = d < 76 ? smooth(((E.still || 0) - 2.6) / 1.4) : 0;                            // шов подделки: под неподвижным взглядом краска редеет (рисовальщик), и видно, что под ней
  if ((w > 0.25 || thin > 0.02) && d < 420) { const dry = { ...T(0.86), id: 228 }; for (let i = 0; i < 46; i++) { const x = mix(LAWN.X[0] + 1, LAWN.X[1] - 1, roll(i, 51)), u = roll(i, 52), s = STRIPS.find(q => x < q[1]), b = s && bareOf(s[2], w), open = !!b && u >= b[0] && u <= b[1]; if (!open && !(thin > 0.02)) continue; const up = open ? 1 : thin; for (let k = 0; k < 2; k++) blade(m, G, x + (roll(i, k + 54) - 0.5) * 1.8, mix(Z0, Z1, u), (1.6 + 2.2 * roll(i, k + 56)) * up, roll(i, k + 58) * TAU, 0.9 + 1.4 * roll(i, k + 60), dry); } }
  // муть: ручьями вниз, к дороге, и лужицей там, где вода встала
  if (mem.flow > 0.02 && d < 700) { const all = mem.rills ||= RILLS.map(([x]) => streamOf(G, x)), k = mem.flow, q = (x, z) => [x, G(x, z) + H - 0.05, z];
    all.forEach((P, j) => { const n = P.length - 1, e = Math.min(n, Math.ceil(n * cl(k * 1.25 - 0.25 * roll(j, 74)))), W = RILLS[j][1], r = i => W * (0.42 + 0.3 * k + 0.24 * Math.sin(i * 1.1 - A.t * 2.4 + j)) * Math.min(1, (e - i) / 3 + 0.12), side = i => { const [x0, z0] = P[Math.max(0, i - 1)], [x1, z1] = P[Math.min(n, i + 1)], l = Math.hypot(x1 - x0, z1 - z0) || 1, w = r(i); return [q(P[i][0] - (z1 - z0) / l * -w, P[i][1] + (x1 - x0) / l * -w), q(P[i][0] + (z1 - z0) / l * -w, P[i][1] - (x1 - x0) / l * -w)]; }; let a = side(0); for (let i = 0; i < e; i++) { const b = side(i + 1); flat(m, [a[0], b[0], b[1], a[1]], TINT[0]); a = b; } });
    if (k > 0.35) flat(m, pondOf(G, mem.low ||= all.map(P => P[P.length - 1]).reduce((a, b) => (G(...b) < G(...a) ? b : a)), 0.15 + 0.95 * smooth((k - 0.35) / 0.65) * (0.4 + 0.6 * w)), TINT[0]); }
  m.pop();
}

// ═════════ ДОЖДЕМЕР ═════════
// Ведёрко на столбике; на ведёрке, кверху дном, — жестяная форма для пирога с гофрированным бортом, сверху голыш, чтобы не сдуло. По жести звенит, в ведёрке сухо.
export const GAUGE = { AT: [1752, 14512], Y: 15.2, R: 4.9, N: 7 };
const panR = (k, n, r, w) => r * (1 + (k % 2 ? w : -w));                                                                  // гофр: ребро внутрь, ребро наружу
export function buildGauge(m, g) {
  const y0 = g(0, 0); m.push().move(0, y0, 0);
  m.box(-0.95, -2, -0.95, 0.95, GAUGE.Y - 3.4, 0.95, { ...T(0.24), id: m.id() }); m.box(-3.4, GAUGE.Y - 3.9, -1, 3.4, GAUGE.Y - 3.1, 1, { ...T(0.3), id: m.id() });
  m.push().move(0, GAUGE.Y - 3.1, 0).lathe([[2.5, 0], [3.1, 5.4], [3.35, 5.4], [3.35, 5.9]], 14, { smooth: true, cap: 'd', ...T(0.4) }); for (const y of [1, 4]) m.lathe([[2.62 + y * 0.11, y], [2.7 + y * 0.11, y + 0.45]], 14, { ...T(0.14), id: m.id() }); m.poly(m.ring(14, 1, 2.5), { ...T(0.5), id: m.id() });
  for (const s of [-1, 1]) m.push().move(s * 3.2, 4.4, 0).box(-0.3, -0.5, -0.5, 0.3, 0.5, 0.5, { ...T(0.12), id: m.id() }).pop(); m.tube(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [Math.cos(a) * 3.35, 4.4 - Math.sin(a) * 3.1, Math.sin(a) * 3.3]; }), 0.17, 4, { ...T(0.75), id: m.id() }); m.pop();                                  // дужка откинута
  // форма: дно, гофрированный бок, отогнутый край; чуть набок
  m.push().move(0.15, GAUGE.Y + 2.75, 0).rotZ(0.07).rotX(-0.05); const n = 28, q = (k, r, y, w) => { const a = k / n * TAU, p = panR(k, n, r, w); return [Math.cos(a) * p, y, -Math.sin(a) * p]; }, side = { ...T(0.8), id: m.id() }, lip = { ...BONE, id: m.id() };
  for (let k = 0; k < n; k++) { m.quad(q(k, GAUGE.R - 0.4, 0, 0.05), q(k + 1, GAUGE.R - 0.4, 0, 0.05), q(k + 1, GAUGE.R - 1.2, 1.9, 0.03), q(k, GAUGE.R - 1.2, 1.9, 0.03), k % 2 ? { ...BONE, id: side.id } : { ...T(0.3), id: side.id }); m.quad(q(k, GAUGE.R + 0.5, -0.12, 0.03), q(k + 1, GAUGE.R + 0.5, -0.12, 0.03), q(k + 1, GAUGE.R - 0.4, 0.06, 0.035), q(k, GAUGE.R - 0.4, 0.06, 0.035), lip); }
  m.poly(Array.from({ length: 14 }, (_, k) => q(k * 2, GAUGE.R - 1.2, 1.9, 0.03)), { ...T(0.92), id: m.id() });
  m.push().move(-0.9, 1.9, 0.5).lathe([[1.1, 0], [1.35, 0.5], [0.9, 1.1], [0, 1.3]], 7, { ...T(0.2), sz: 0.8 }).pop(); m.pop();
  m.pop(); return m;
}
const TIN = [0.55, b => b.hit(1, [[1130, 0.4, 0.05], [1870, 0.8, 0.075], [2710, 0.7, 0.06], [4120, 0.55, 0.04], [6300, 0.3, 0.02]], 0.28).hiss(0.08, 3000, 9000, 0.01)];
export function liveGauge(m, tk, E, g, mem) {
  const A = AIR, d = far(E), k = A.rain > 0.004 ? Math.max(0.12, A.rain ** 1.6) : 0, y0 = g(0, 0), top = y0 + GAUGE.Y + 4.7, rim = y0 + GAUGE.Y + 2.6; if (d > 300 || (!(k > 0) && !(A.wet > 0.8))) return; const [rx, rz] = facing(E, 0, 0), W = { ...BONE, id: 227 }, thin = hair(d);
  const dot = (x, y, z, r) => m.quad([x - rx * r, y - r, z - rz * r], [x + rx * r, y - r, z + rz * r], [x + rx * r, y + r, z + rz * r], [x - rx * r, y + r, z - rz * r], W);
  // удар капли: звон и три брызга веером
  if (k > 0) for (let i = 0; i < GAUGE.N; i++) { if (roll(i, 81) > 0.2 + 0.8 * k) continue; const c = A.t * (1.15 + 0.7 * roll(i, 82)) * (0.35 + 0.65 * k) + i * 3.7, n = Math.floor(c), age = (c - n) / 0.42, a = roll(i, n % 211) * TAU, r = (GAUGE.R - 1.6) * Math.sqrt(roll(n % 197, i)), x = Math.cos(a) * r, z = Math.sin(a) * r;
    mem.n ||= []; if (mem.n[i] !== undefined && mem.n[i] !== n) sound(E, 'жесть', TIN, 0, 0, { R: 260, lv: 0.05 + 0.03 * roll(n % 89, i), rate: 0.86 + 0.34 * roll(n % 61, i + 7) }); mem.n[i] = n;
    if (age < 1) for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 1.9 + roll(n % 53, j), s = 2.6 * age, h = 5.4 * age * (1 - age) + 0.2; dot(x + Math.cos(b) * s, top + h - (Math.hypot(x + Math.cos(b) * s, z + Math.sin(b) * s) > GAUGE.R ? 2.5 * age * age : 0), z + Math.sin(b) * s, thin * (1.7 - 0.7 * age)); } }
  // с борта течёт мимо ведёрка
  const m2 = k > 0 ? 6 : 1; for (let i = 0; i < m2; i++) { const a = (i + 0.3 * roll(i, 91)) / 6 * TAU, c = A.t / (k > 0 ? 1.1 - 0.35 * k : 2.6) + roll(i, 92) * 5, u = c - Math.floor(c), f = cl((u - 0.35) / 0.65), x = Math.cos(a) * (GAUGE.R + 0.55), z = Math.sin(a) * (GAUGE.R + 0.55), y = rim - f * f * (rim - g(x, z)); dropAt(m, x, y, z, u < 0.35 ? 0.4 + u : 1.5, d, W, u < 0.35 || A.line); }
}

// ═════════ ТЕЛЕФОН ═════════
// Штатив у дороги; телефон объективом в небо, на юг, экраном к дороге. Экран — окно: то же небо, что за ним, и вещи не замечаешь. В красный полдень он сперва тоже красный, а через секунду поправляет:
// серое небо, ровный диск. Лица на нём нет — телефон его убрал.
export const PHONE = { AT: [1584, 12244], Y: 19.2, Z: -2.4, W: 2.75, H: 5.6, EL: 34 * Math.PI / 180, LAG: 1.1, NX: 11, NY: 23 };
export function buildPhone(m, g) {
  const { Y, W, H } = PHONE, top = g(0, 0) + Y - 3.4, dark = T(0.13);
  for (const a of [0.52, 2.62, 4.71]) { const x = Math.cos(a) * 6.8, z = Math.sin(a) * 6.8, k = 0.52, X = Math.cos(a) * 0.55, Z = Math.sin(a) * 0.55, y = g(x, z); m.tube([[X, top - 1.6, Z], [mix(X, x, k), mix(top - 1.6, y, k), mix(Z, z, k)]], 0.42, 4, { ...dark, id: m.id() }); m.tube([[mix(X, x, k), mix(top - 1.6, y, k), mix(Z, z, k)], [x, y - 0.3, z]], 0.26, 4, { ...T(0.42), id: m.id() }); }
  m.push().move(0, top - 3, 0).lathe([[0.5, 0], [0.95, 0.4], [0.95, 1.7], [0.42, 2], [0.42, 4.2]], 7, { smooth: true, ...dark }).pop(); m.box(-0.5, top + 0.9, -0.75, 0.5, top + 1.7, 0.6, { ...dark, id: m.id() });
  m.push().move(0, g(0, 0) + Y, PHONE.Z).rotY(Math.PI).rotX(PHONE.EL); m.box(-W / 2 - 0.35, -0.5, -0.75, W / 2 + 0.35, 0.5, -0.2, { ...dark, id: m.id() }); for (const s of [-1, 1]) m.box(s * (W / 2 + 0.2) - 0.18, -0.55, -0.6, s * (W / 2 + 0.2) + 0.18, 0.55, 0.4, { ...dark, id: m.id() });
  m.box(-W / 2, -H / 2, -0.2, W / 2, H / 2, 0.24, { ...NIGHT, id: m.id() }); m.box(0.2, H / 2 - 1.75, -0.42, W / 2 - 0.2, H / 2 - 0.3, -0.18, { ...T(0.3), id: m.id() }); for (const y of [H / 2 - 0.68, H / 2 - 1.37]) m.push().move(W / 2 - 0.72, y, -0.42).rotX(-Math.PI / 2).lathe([[0.34, 0], [0.34, 0.12]], 8, { ...BONE, cap: 'u' }).pop();
  m.pop(); return m;
}
// экран: 0 — то же, что снаружи; 1 — поправил. mem.at — часы, когда небо стало красным
export function phoneStep(mem, noon, t) { if (noon > 0.5) { if (mem.at === undefined) mem.at = mem.was === false ? t : t - 60; } else mem.at = undefined; mem.was = noon > 0.5; return mem.at === undefined ? 0 : smooth((t - mem.at - PHONE.LAG) / 0.9); }
export function livePhone(m, tk, E, g, mem) {
  const A = AIR, d = far(E), k = phoneStep(mem, A.noon, A.t), { Y, W, H, NX, NY } = PHONE, w = W - 0.36, h = H - 0.5, x0 = -w / 2, y0 = -h / 2; if (d > (k > 0 ? 900 : 260)) return;
  m.push().move(0, g(0, 0) + Y, PHONE.Z).rotY(Math.PI).rotX(PHONE.EL);
  const q = (a, b, c, e, z, o) => m.quad([a, b, z], [c, b, z], [c, e, z], [a, e, z], o), S = { tone: 1, code: C.SCREEN, emis: 0, id: 226 }, N = { tone: 0, code: C.SHADE, emis: 0, id: 225 };
  if (k > 0) {
    if (k >= 1) q(x0, y0, -x0, -y0, 0.27, S);
    if (d < 110) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const u = (i + 0.5) / NX, v = (j + 0.5) / NY, X = x0 + u * w, Z = y0 + v * h; if (k < 1) { if (roll(i, j + 3) > k) continue; q(X - w / NX / 2, Z - h / NY / 2, X + w / NX / 2, Z + h / NY / 2, 0.27, S); } if (Math.hypot(X, Z - 0.25) < 0.86) continue; const r = w / NX * (0.29 + 0.08 * v); q(X - r, Z - r, X + r, Z + r, 0.29, N); }
  } else if (d < 90) {
    if (!E.sun) for (let i = 0; i < 9; i++) { const s = i % 3 ? 0.035 : 0.055, X = x0 + 0.15 + roll(i, 61) * (w - 0.3), Z = y0 + 0.2 + roll(i, 62) * (h - 0.4); q(X - s, Z - s, X + s, Z + s, 0.27, { ...BONE, id: 224 }); }                         // звёзды — те же, что над ним
    if (A.rain > 0.05) for (let i = 0; i < 12; i++) { if (roll(i, 63) > A.rain) continue; const u = 1 - ((A.t * 0.55 + roll(i, 64)) % 1), X = x0 + 0.12 + roll(i, 65) * (w - 0.24), Z = y0 + 0.2 + u * (h - 0.6); q(X - 0.03, Z, X + 0.03, Z + 0.26, 0.27, { ...BONE, id: 224 }); }
  }
  m.pop();
}

export const GRAINS = { BELL, SNAP, CLANK, TIN };
export default {
  BUILDS: [
    ['trap_clock', buildTen, 1, [12, 1], [[0, 0, 3]], [-10, 10, -10, 10], { live: liveTen, view: [58, 4] }],
    ['now:west:покраска газонов:2893', buildLawn, 1, [0, 0], [[-4, 4, -12.6, 12.6]], [-28, 50, -52, 40], { live: liveLawn, own: d => (d < 200 ? 4 : d < 600 ? 15 : 90), view: [96, 0], back: faceTown(1706, 14473) + Math.PI }],
  ],
  THINGS: [
    ['sky_gong', GONG.AT, { stone: true }, buildGong, 1, [0, 0], [[0, 0, GONG.PAD + 2]], [-26, 26, -26, 26], { live: liveGong, lives: [], view: [74, 5] }],
    ['sky_pump', PUMP.AT, {}, buildPump, 1, [0, 0], [[-15, 15, -8.4, 8.4], [-17.8, 19, -5, 5], [23, 6, 6]], [-26, 34, -18, 44], { live: livePump, view: [96, 6], clears: [[-18, 2, -65, -45]] }],
    ['sky_gauge', GAUGE.AT, {}, buildGauge, 1, [0, 0], [[0, 0, 3.4]], [-9, 9, -9, 9], { live: liveGauge, view: [44, 0] }],
    ['sky_phone', PHONE.AT, {}, buildPhone, 1, [0, 0], [[0, 0, 6.4]], [-10, 10, -10, 10], { live: livePhone, view: [40, 4] }],
  ],
  ARCH: { ar_78: [liveHall] },
  TIPS: { ar_78: hallTip },
};
