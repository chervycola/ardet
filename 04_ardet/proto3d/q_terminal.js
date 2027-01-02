// ═══════════════════════════════════════
// РЖАВЫЙ ТЕРМИНАЛ — место городка terminal (src/world/locations.js:17), перелеплен 02.01.2027 (слово автора: «делай дальше по очереди объекты на качество»; weave/QUALITY_2027-01-02.md).
//   В осмотре: «Древний монитор… I would prefer not to… Монитор не подключён двадцать лет: кабель питания смотан и опломбирован… в отражении на стекле видно твоё лицо, набирающее ответ на вопрос, который ты не задавал.»
//   Что видно: конторский стол, левым краем просевший. Справа — дисплей семидесятых: литой кожух, как голова в капюшоне, над клавиатурой, как над челюстью. Кабель от него никуда не идёт: смотан на крюк, вилка висит, на мотке пломба.
//   Слева на столе — оконная рама, и в полушаге за ней кирпичная стена: окно с видом на кирпич. Кладка тяжёлая, стол под ней прогнулся, и нога ушла вбок.
//   Второе дно: это рабочее место Бартлби (Мелвилл, «Писец Бартлби», 1853): стол ему поставили к оконцу, за которым в трёх футах глухая стена, и он смотрел на неё. Он и жил в конторе: хозяин нашёл в воскресенье скатанное одеяло
//   под столом, жестяной таз с мылом и рваным полотенцем, крошки имбирных орешков и кусочек сыра в газете, а в столе — узелок с деньгами. Всё это здесь, вблизи. «I would prefer not to» — его слова. Мир об этом не говорит.
//   Что случается: встал перед экраном — в стекле проступаешь ты, по пояс, и руки у отражения печатают. Клавиши ходят сами. На экране не прибавляется ни буквы. Отошёл — оно допечатывает ещё секунду.
//   Огонь: стол подломился, ящик лёг на бок (ruin_near.js). Чистый модуль; проверка — test/q_terminal.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T as T0, hh, NIGHT, TAU } from './inks.js';
import { setType, typeWidth } from './type.js';
import { TERM_ROWS } from './townink.js';
import { dice, CUT } from './ruinkit.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

const T = T0;
// ── меры ── единица мира; z — к смотрящему
export const DESK = { X: 23, Z: 8.4, Y: 14.6, TH: 1.5 };                                      // стол: полуширина, полуглубина, верх, толщина
export const HEAD = { X: 8.6, W: 12.7, TOP: 22.6 };                                            // кожух: середина, полуширина, рост над столом
const WIN = { X0: -21.8, X1: -9.2, Z: -2.4, H: 17.4 };                                        // рама
const sag = x => -1.25 * Math.exp(-(((x + 15.5) / 7.5) ** 2));                                // насколько стол просел под стеной
const top = x => DESK.Y + sag(x);

// кожух сбоку: [z, y] от стола; обход — от затылка через макушку к губе, пастью вниз, челюсть
const BACK = [[-7.7, 0.4], [-8.5, 5.4], [-8.1, 12.4], [-5.9, 18.4], [-1.6, 22], [3, 22.6], [6.2, 21.2], [7, 19.5]], MAW = [[5.8, 17.2], [4.8, 13.2], [5, 9.2], [6.5, 5.8]], JAW = [[8.7, 3.6], [8.9, 2.3], [8.3, 0.4]];
const CHEEK = [...BACK, ...MAW, ...JAW], HEART = [-1, 9.6];
// экран: чуть откинут; стекло выпуклое
const SCR = { W: 9.9, Y0: 5.9, Y1: 17.7 }, face = y => 1.5 - (y - 4.6) * 0.098;
const glass = (u, y) => face(y) - 0.25 + 1.15 * (1 - (u / 11.5) ** 2) * (1 - ((y - 11.8) / 8.2) ** 2);
// строки сеанса лежат на самом стекле
export const TXT = { X: -8.9, Y: 15.9, H: 1.34, LEAD: 1.62 };
const onGlass = lift => (u, v, n) => { const y = v; return [HEAD.X + u, DESK.Y + y, glass(u, y) + lift + n]; };
export const endOf = () => [TXT.X + typeWidth(TERM_ROWS.at(-1), 'screen', TXT.H) + 0.5, TXT.Y - (TERM_ROWS.length - 1) * TXT.LEAD];

// ── СТОЛ ── две доски на уголке; под стеной доска прогнулась, левая передняя нога ушла вбок; под правой задней — сложенная бумага
function desk(m, g) {
  const N = 9, xs = Array.from({ length: N + 1 }, (_, i) => mix(-DESK.X, DESK.X, i / N)), plank = (z0, z1, tone) => { const u = T(tone, { id: m.id() }), e = T(tone * 0.55, { id: m.id() }), d = T(0.06, { id: m.id() });
    for (let i = 0; i < N; i++) { const a = xs[i], b = xs[i + 1], A = top(a), B = top(b), t = DESK.TH; m.quad([a, A, z1], [b, B, z1], [b, B, z0], [a, A, z0], u); m.quad([a, A - t, z1], [b, B - t, z1], [b, B, z1], [a, A, z1], e); m.quad([b, B - t, z0], [a, A - t, z0], [a, A, z0], [b, B, z0], e); m.quad([a, A - t, z0], [b, B - t, z0], [b, B - t, z1], [a, A - t, z1], d); }
    for (const [x, s] of [[-DESK.X, -1], [DESK.X, 1]]) { const Y = top(x), P = [[x, Y - DESK.TH, z0], [x, Y - DESK.TH, z1], [x, Y, z1], [x, Y, z0]]; m.poly(s < 0 ? P : P.reverse(), e); } };
  plank(-DESK.Z, -0.25, 0.3); plank(0.1, DESK.Z, 0.35);
  const iron = T(0.2), leg = (x, z, bow = 0, foot = 0) => { const y0 = g(x + bow * 0.6, z) + foot, y1 = top(x) - DESK.TH; m.tube([[x + bow * 0.7, y0, z], [x + bow, mix(y0, y1, 0.42), z], [x, y1, z]], 0.85, 4, { ...iron, cap: true }); m.box(x + bow * 0.7 - 1.3, y0 - 0.5, z - 1.3, x + bow * 0.7 + 1.3, y0 + 0.5, z + 1.3, iron); };
  leg(-20.4, 6.6, -2.6); leg(-20.4, -6.6, -0.9); leg(20.4, 6.6); leg(20.4, -6.6, 0, 0.8); m.push().move(20.6, g(20.4, -6.6), -6.4).rotY(0.3); m.box(-2, -0.2, -1.5, 1.9, 0.35, 1.5, T(0.72)); m.pop();
  for (const z of [-6.6, 6.6]) { const id = m.id(); m.tube([[-20.4, top(-20.4) - 2.6, z], [-4, DESK.Y - 2.9, z], [20.4, DESK.Y - 2.6, z]], 0.55, 4, { ...iron, id }); } m.tube([[-21.6, 4.6, 0], [20.4, 4.2, 0]], 0.6, 5, { ...iron, cap: true }); for (const x of [-20.9, 20.4]) m.tube([[x, 4.4, -6.6], [x, 4.4, 6.6]], 0.5, 4, iron);
  // ящик стола: выдвинут на ладонь
  const X0 = 2, X1 = 18, Y0 = DESK.Y - 5.1, Y1 = DESK.Y - 1.7; m.box(X0, Y0, -2, X1, Y1, 7.4, { ...T(0.16), skip: 'f' }); m.box(X0 + 0.4, Y0 + 0.2, 7.4, X1 - 0.4, Y1 - 0.5, 10.4, { ...T(0.26), skip: 'u' }); m.quad([X0 + 0.9, Y1 - 1.2, 10], [X1 - 0.9, Y1 - 1.2, 10], [X1 - 0.9, Y1 - 1.2, 7.4], [X0 + 0.9, Y1 - 1.2, 7.4], { ...NIGHT, id: m.id() }); for (const [a, b, c, d] of [[X0 + 0.4, 10, X1 - 0.4, 10.4], [X0 + 0.4, 7.4, X0 + 0.9, 10.4], [X1 - 0.9, 7.4, X1 - 0.4, 10.4]]) m.quad([a, Y1 - 0.5, d], [c, Y1 - 0.5, d], [c, Y1 - 0.5, b], [a, Y1 - 0.5, b], T(0.4));
  m.push().move((X0 + X1) / 2, (Y0 + Y1) / 2, 10.4).tube([[-2, 0.3, 0], [-1.6, -0.5, 0.9], [1.6, -0.5, 0.9], [2, 0.3, 0]], 0.24, 4, T(0.6)).pop();
}

// ── ОКНО И СТЕНА ── рама своя, с переплётом и подоконником; за ней кирпич, край — как обломан
function windowed(m) {
  const { X0, X1, Z, H } = WIN, y = top(-15.5) + 0.05, w = T(0.62), d = T(0.34);
  m.box(X0 - 1, y, Z - 1.3, X1 + 1, y + 0.9, Z + 2.5, w); for (const [a, b] of [[X0, X0 + 1.1], [X1 - 1.1, X1]]) m.box(a, y + 0.9, Z - 0.8, b, y + H, Z + 0.6, w); m.box(X0 - 0.6, y + H, Z - 1, X1 + 0.6, y + H + 1.3, Z + 1, w);
  const mid = (X0 + X1) / 2; m.box(mid - 0.45, y + 0.9, Z - 0.5, mid + 0.45, y + H, Z + 0.3, d); for (const k of [0.36, 0.67]) for (const [a, b] of [[X0 + 1.1, mid - 0.45], [mid + 0.45, X1 - 1.1]]) m.box(a, y + H * k - 0.3, Z - 0.4, b, y + H * k + 0.3, Z + 0.2, d);
  bricks(m, y - 0.2);
}
// стена: тёмная толща, на ней кирпичи через шов, порядовка со сдвигом. y0 — на чём стоит
export function bricks(m, y0, burnt = false) {
  const { X0, X1, Z, H } = WIN, BW = 3.05, BH = 1.22, A = X0 - 0.9, B = X1 + 1.1, z1 = Z - 2.1, z0 = z1 - 3.1, rows = 16, roof = x => H + 0.7 - 3.6 * Math.abs(hh(Math.round(x / 1.5), 3, 17) - 0.35) - 3.2 * smooth((x + 13.4) / 5), r = dice(91), joint = T(0.1, { id: m.id() });
  for (let i = 0; i < rows; i++) { const Y = y0 + i * BH, off = i % 2 ? -BW / 2 : 0; for (let x = A + off; x < B - 0.3; x += BW) { const a = Math.max(A, x), b = Math.min(B, x + BW); if (b - a < 0.7 || Y + BH - y0 > roof((a + b) / 2)) continue; const t = (burnt ? 0.2 : 0.44) + (burnt ? 0.16 : 0.34) * r(0, 1) + (burnt ? 0.02 * i : 0), e = r(-0.14, 0.2), id = m.id(); m.box(a + 0.1, Y + 0.09, z0 - r(-0.1, 0.16), b - 0.1, Y + BH - 0.07, z1 + e, { ...T(t, { id }), skip: 'd' }); } }
  for (let x = A + 0.15; x < B - 0.5; x += 1.5) { const b = Math.min(B - 0.15, x + 1.5), h = roof((x + b) / 2) - 0.9; if (h > 1) m.box(x, y0, z0 + 0.25, b, y0 + 0.2 + h, z1 - 0.25, { ...joint, skip: 'd' }); }
}

// ── КОЖУХ ── литьё: щёки с фаской, макушка, губа козырьком, внутри — рамка и стекло
export function shell(m, burnt = false) {
  const T = (tone, more) => T0(burnt ? 0.06 + tone * 0.42 : tone, more); m.push(); if (!burnt) m.move(HEAD.X, DESK.Y, 0); const W = HEAD.W, E = 1.15, lac = T(0.46), lacD = T(0.36), hull = { ...lac, id: m.id() }, lip = T(0.72, { id: m.id() }), ring = (k, x) => CHEEK.map(([z, y]) => [x, HEART[1] + (y - HEART[1]) * k, HEART[0] + (z - HEART[0]) * k]);
  // обечайка: от затылка до губы; макушка и затылок — одна гнутая гладь, губа — своей гранью
  for (let i = 0; i < BACK.length - 1; i++) { const [z0, y0] = BACK[i], [z1, y1] = BACK[i + 1], o = i === BACK.length - 2 ? lip : i < 3 ? { ...lacD, id: hull.id } : hull; m.quad([W - E, y0, z0], [-W + E, y0, z0], [-W + E, y1, z1], [W - E, y1, z1], o); }
  for (let i = 0; i < JAW.length - 1; i++) { const [z0, y0] = JAW[i], [z1, y1] = JAW[i + 1]; m.quad([-W + E, y1, z1], [W - E, y1, z1], [W - E, y0, z0], [-W + E, y0, z0], i ? lacD : lip); }
  for (const s of [-1, 1]) { const A = ring(1, s * (W - E)), B = ring(0.945, s * W), n = A.length, bev = T(0.6, { id: m.id() }), side = T(0.32, { id: m.id() }), C0 = [s * W, HEART[1], HEART[0]]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (s > 0) { m.quad(A[i], A[j], B[j], B[i], bev); m.tri(C0, B[i], B[j], side); } else { m.quad(A[j], A[i], B[i], B[j], bev); m.tri(C0, B[j], B[i], side); } } }
  // пасть: щёки изнутри, нёбо, палуба клавиатуры
  const wi = W - E - 0.7, inn = T(0.1), rim = [[7, 19.5], ...MAW, [6.9, 4.5]]; for (const s of [-1, 1]) { const id = m.id(), fr = T(0.62, { id: m.id() }); for (let i = 0; i < rim.length - 1; i++) { const [za, ya] = rim[i], [zb, yb] = rim[i + 1], P = [[s * wi, ya, za], [s * wi, yb, zb], [s * wi, yb, face(yb)], [s * wi, ya, face(ya)]]; m.poly(s > 0 ? P : P.reverse(), { ...inn, id }); const Q = [[s * (W - E), ya, za], [s * (W - E), yb, zb], [s * wi, yb, zb], [s * wi, ya, za]]; m.poly(s > 0 ? Q : Q.reverse(), fr); } }
  m.quad([-wi, 19.5, 7], [wi, 19.5, 7], [wi, 18.9, face(18.9)], [-wi, 18.9, face(18.9)], T(0.05)); m.quad([-wi, 4.5, 6.9], [wi, 4.5, 6.9], [wi, 4.9, 1.5], [-wi, 4.9, 1.5], T(0.14)); m.quad([-wi, 3.6, 8.7], [wi, 3.6, 8.7], [wi, 4.5, 6.9], [-wi, 4.5, 6.9], T(0.5));
  // рамка экрана со скруглёнными углами: восемь точек на угол хватило бы, но вблизи видно и четыре
  const { W: sw, Y0, Y1 } = SCR, cr = 2.2, corner = (cx, cy, a0) => Array.from({ length: 4 }, (_, k) => { const a = a0 + k / 3 * Math.PI / 2; return [cx + Math.cos(a) * cr, cy + Math.sin(a) * cr]; }), HOLE = [...corner(sw - cr, Y1 - cr, 0), ...corner(-sw + cr, Y1 - cr, Math.PI / 2), ...corner(-sw + cr, Y0 + cr, Math.PI), ...corner(sw - cr, Y0 + cr, -Math.PI / 2)], OUT = HOLE.map(([u, y]) => { const du = u / sw, dy = (y - 11.8) / 5.9, k = Math.max(Math.abs(du), Math.abs(dy)); return [Math.max(-wi, Math.min(wi, du / k * wi)), Math.max(4.9, Math.min(18.9, 11.9 + dy / k * 7))]; }), bz = T(0.3, { id: m.id() }), ch = T(0.14, { id: m.id() });
  HOLE.forEach((h, i) => { const j = (i + 1) % HOLE.length, a = OUT[i], b = OUT[j], c = HOLE[j]; m.quad([h[0], h[1], face(h[1]) - 0.15], [a[0], a[1], face(a[1])], [b[0], b[1], face(b[1])], [c[0], c[1], face(c[1]) - 0.15], bz); m.quad([h[0], h[1], face(h[1]) - 0.15], [c[0], c[1], face(c[1]) - 0.15], [c[0] * 0.96, 11.8 + (c[1] - 11.8) * 0.95, glass(c[0], c[1]) - 0.1], [h[0] * 0.96, 11.8 + (h[1] - 11.8) * 0.95, glass(h[0], h[1]) - 0.1], ch); });
  if (!burnt) { const o = { tone: 0.03, code: 0, emis: 0, id: m.id() }, NX = 6, NY = 4, P = (i, j) => { const u = mix(-sw, sw, i / NX), y = mix(Y0, Y1, j / NY); return [u, y, glass(u, y)]; }; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), o); }
  // ряды клавиш издали — планками: вблизи их закрывают сами клавиши (live)
  if (!burnt) for (let r = 0; r < 4; r++) { const z = ROWZ(r), y = deck(z); m.box(-9.4 + r * 0.35, y, z - 0.5, 9 + r * 0.2, y + 0.3, z + 0.5, { ...T(0.5), skip: 'd' }); }
  m.pop();
}
const deck = z => 4.9 - (z - 1.5) * 0.074, ROWZ = r => 2.35 + r * 1.28;

// ── КАБЕЛЬ ── из затылка к крюку на торце стола: пять витков, вилка висит, розетки нет
function cable(m) {
  const k = T(0.16, { id: m.id() }), hx = DESK.X + 1.2, hy = DESK.Y - 2.4; m.tube([[DESK.X - 0.6, DESK.Y - 1.2, 0], [hx + 0.3, DESK.Y - 1.6, 0], [hx + 0.5, hy + 0.2, 0], [hx - 0.1, hy + 0.9, 0]], 0.3, 4, T(0.55));
  m.sweep([[HEAD.X + 7, DESK.Y + 3, -8.2], [HEAD.X + 8.5, DESK.Y + 2, -9.6], [DESK.X - 1, DESK.Y + 0.5, -8.9], [DESK.X + 1, DESK.Y - 1, -5], [hx, hy, -0.5]], () => 0.36, 5, { ...k, fine: 3 });
  for (let i = 0; i < 5; i++) { const R = 2.9 + 0.35 * hh(i, 2, 5), a = 0.1 * (hh(i, 3, 5) - 0.5), n = 13; m.tube(Array.from({ length: n + 1 }, (_, q) => { const t = q / n * TAU; return [hx + 0.35 * i * 0.5 - 0.3 + 0.25 * Math.sin(t * 2 + i), hy - R * 1.15 + Math.cos(t) * R * 1.15, Math.sin(t) * R + a * 8]; }), 0.34, 4, k); }
  m.sweep([[hx + 0.6, hy - 3, 1.9], [hx + 0.9, hy - 5.2, 2.7], [hx + 0.7, hy - 6.6, 2.6]], () => 0.32, 4, { ...k, fine: 3 }); m.push().move(hx + 0.7, hy - 6.5, 2.6).rotX(0.12); m.lathe([[0.5, 0], [0.95, -0.5], [1.05, -1.9], [0.8, -2.2]], 7, { ...T(0.3), cap: 'u' }); for (const z of [-0.45, 0.45]) m.tube([[0, -2.2, z], [0, -3.7, z]], 0.17, 4, { ...T(0.85), cap: true }); m.pop();
}
// скатанное одеяло под столом, перетянуто ремнём
const roll_ = (m, g) => { const y = g(-9, -1) + 2.3; m.push().move(-9, y, -1.6).rotY(0.09); const id = m.id(), R = u => 2.35 * (1 - 0.06 * Math.abs(Math.sin(u * 9))); m.tube([[-7.6, 0, 0], [-4, 0.12, 0], [0, -0.1, 0], [4, 0.1, 0], [7.4, 0, 0]], R, 10, { ...T(0.44), hatch: 'ring', id }); for (const [x, s] of [[7.4, 1], [-7.6, -1]]) { m.poly(Array.from({ length: 10 }, (_, k) => { const a = s * k / 10 * TAU; return [x, Math.cos(a) * 2.3, Math.sin(a) * 2.3]; }), T(0.3)); for (const [q, ink] of [[1.7, 0.6], [1.1, 0.3], [0.55, 0.62]]) m.poly(Array.from({ length: 9 }, (_, k) => { const a = s * (k / 9 * TAU + 0.4); return [x + s * (0.06 + (1.8 - q) * 0.05), Math.cos(a) * q, Math.sin(a) * q]; }), T(ink)); } for (const x of [-3.4, 3.2]) m.tube([[x - 0.35, 0, 0], [x + 0.35, 0, 0]], 2.52, 10, { ...T(0.12) }); m.pop(); };

export function buildTerminal(m, g = () => 0) { desk(m, g); windowed(m); roll_(m, g); shell(m); cable(m); return m; }
// слова сеанса — те же семь строк, что и были; экран светит сам, и ночью тоже. Буквы тяжелее всего стола, а с трёхсот единиц их не прочесть: лепятся, когда странник подошёл (close); занялось — экран погас первым
export const LIGHT = { tone: 1, code: C.LIT, emis: 0 };
export function rows(m) { const o = { ...LIGHT, id: m.id() }; TERM_ROWS.forEach((s, i) => setType(m, onGlass(0.16), s, o, { face: 'screen', h: TXT.H, x: TXT.X, y: TXT.Y - i * TXT.LEAD, n: 0 })); }

// ── ЖИВОЕ ── курсор, провал экрана, клавиши — и тот, кто в стекле
export function termCursor(tk) { return ((Math.floor(Math.max(0, tk)) >> 5) & 1) === 1; }               // курсор: полсекунды есть, полсекунды нет
export function termDip(tk) { return Math.floor(Math.max(0, tk)) % 397 < 3; }                           // экран проседает: на миг, раз в шесть с половиной секунд
const KEYN = 13, TAP = [0.05, b => b.hit(0.7, [[1450, 0.5, 0.008], [620, 0.6, 0.012], [240, 0.5, 0.018]], 1)];
export const MIRROR = { R: 46, NEAR: 17, ON: 0.9, OFF: 1.6, RATE: 6.2 };                      // с какой дали видно, ближе не растёт; за сколько секунд проступает и сколько держится; ударов в секунду
// какая клавиша сейчас внизу: слова по три-семь букв, между словами вздох. Отдаёт [ряд, место, насколько вниз] или null
export function pressed(t, rate = MIRROR.RATE) { const i = Math.floor(t * rate), u = t * rate - i, w = Math.floor(i / 9); if (i % 9 > 2 + 5 * roll(w, 3)) return null; const r = Math.floor(3.99 * roll(i, 11)); return [r === 3 && roll(i, 13) < 0.5 ? 3 : Math.min(2, r), Math.floor((KEYN - 0.01) * roll(i, 17)), u < 0.55 ? Math.sin(u / 0.55 * Math.PI) : 0, i]; }
export function keys(m, hit) {
  const id0 = m.id(), id1 = m.id(); for (let r = 0; r < 4; r++) { const z = ROWZ(r), y = deck(z); for (let k = 0; k < (r === 3 ? 5 : KEYN); k++) { if (r === 1 && k === 9) continue; const wide = r === 3 && k === 2, x = r === 3 ? [-8.2, -6.5, 0, 6.5, 8.1][k] : -9 + k * 1.48 + r * 0.32, hw = wide ? 4.6 : 0.62, dn = hit && hit[0] === r && hit[1] % (r === 3 ? 5 : KEYN) === k ? 0.55 * hit[2] : 0, tone = r === 0 || k === 0 || k === KEYN - 1 ? 0.44 : 0.82; m.taper(x - hw, z - 0.5, x + hw, z + 0.5, y + 0.05 - dn, x - hw + 0.16, z - 0.36, x + hw - 0.16, z + 0.3, y + 0.82 - dn, { ...T(tone), id: (r + k) % 2 ? id0 : id1, skip: 'd' }); } }
}
// отражение: капюшон, плечи и руки — по пояс, внизу стекла; чем ближе подошёл, тем крупнее; стоишь сбоку — и оно сбоку, с другой стороны
//   Печатается точками, как пар, без контура, и темнее букв: слова сквозь него читаются. Кисти — ближе всего к экрану и светлее всего. Лица нет и в отражении: под капюшоном просто стекло. Шеи нет, как и у тени (selfshape.js): с ней выходил значок из телефона
//   Куски — полуширинами по высоте — режутся на клетки: стекло выпуклое, и плоский лоскут проваливался под него чёрной дырой посреди груди
const CLOAK = [[12.2, 5.1], [13.6, 5.35], [15.4, 5.3], [17.2, 4.9], [18.3, 4.1], [19.2, 3.05], [20, 2.62], [21.2, 2.72], [22.4, 2.5], [23.3, 1.85], [23.9, 1.05], [24.2, 0.3]], FACE = [[18.6, 0], [18.7, 0.45], [19.3, 1.05], [20.2, 1.42], [21.2, 1.5], [22.1, 1.2], [22.8, 0.6], [23.15, 0]];
const FOREARM = [[5, 12.7], [4.85, 14.1], [2.5, 13.95], [2.5, 12.6]], HAND = [[2.6, 12.5], [2.6, 13.9], [1.5, 13.85], [0.8, 13.3], [0.9, 12.6], [1.6, 12.25]], FOLD = [[12.2, 0.2], [14, 0.25], [15.6, 0.3], [17.2, 0.5], [18.9, 0.85]];
const wide = (L, v) => { if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v <= L[i][0]) return mix(L[i - 1][1], L[i][1], (v - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return 0; }, LEVELS = [...new Set([...CLOAK, ...FACE].map(q => q[0]))].sort((a, b) => a - b);
export function mirrored(m, E, k, t, hit) {
  const D = Math.hypot(E.x - HEAD.X, E.z), s = mix(0.84, 0.5, cl((D - MIRROR.NEAR) / (MIRROR.R - MIRROR.NEAR))), off = Math.max(-3.4, Math.min(3.4, (E.x - HEAD.X) * 0.11)), put = onGlass(0.05), at = (u, v, n = 0) => put(off - u * s, SCR.Y0 + 0.25 + (v - 12.2) * s, n), mist = a => ({ tone: 0, code: C.GROUND, emis: a * k, id: 0 }), cloth = mist(0.36);      // зеркало: лево и право меняются
  for (let i = 0; i + 1 < LEVELS.length; i++) { const a = LEVELS[i], b = LEVELS[i + 1], W = [wide(CLOAK, a), wide(CLOAK, b)], F = [a < FACE[0][0] ? 0 : wide(FACE, a), b < FACE[0][0] ? 0 : wide(FACE, b)], n = Math.ceil((W[0] - F[0]) * s / 2); for (const q of [-1, 1]) for (let j = 0; j < n; j++) { const x = (e, j) => q * mix(F[e], W[e], j / n), P = [at(x(1, j), b), at(x(1, j + 1), b), at(x(0, j + 1), a), at(x(0, j), a)]; m.poly(q > 0 ? P : P.reverse(), cloth); } }
  for (let i = 0; i + 1 < FOLD.length; i++) { const [[a, p], [b, q]] = [FOLD[i], FOLD[i + 1]]; m.quad(at(-q, b, 0.04), at(q, b, 0.04), at(p, a, 0.04), at(-p, a, 0.04), mist(0.16)); }      // пола запахнута
  for (const a of [-1, 1]) { const dn = hit && (hit[1] < KEYN / 2 ? -1 : 1) === a ? hit[2] * 0.7 : 0, L = (P, n, d) => { const q = P.map(([u, v]) => at(a * u, Math.max(12.2, v - (u < 4 ? d : 0)), n)); return a > 0 ? q : q.reverse(); }; m.poly(L(FOREARM, 0.04, dn), mist(0.42)); m.poly(L(HAND, 0.06, dn), mist(0.52)); }
}
export function liveTerminal(m, tk, E = {}, g, mem = {}) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.1), D = Math.hypot((E.x ?? 0) - HEAD.X, E.z ?? 200); mem.t = t;
  const before = (E.z ?? 200) > 11 && Math.abs((E.x ?? 0) - HEAD.X) < 0.9 * (E.z ?? 200) && D < MIRROR.R, still = (E.vel || 0) < 20; mem.k = cl((mem.k || 0) + (before && still ? dt / MIRROR.ON : before ? 0 : -dt / MIRROR.OFF)); if (mem.k > 0.35) mem.w = (mem.w || 0) + dt * (E.calm ? 0.5 : 1);
  const hit = mem.k > 0.35 ? pressed(mem.w || 0) : null; if (hit && hit[3] !== mem.i) { mem.i = hit[3]; if (!E.seam && dt) sound(E, 'терминал: клавиша', TAP, HEAD.X, 5, { R: 90, lv: 0.022, rate: 0.9 + 0.2 * roll(hit[3], 23) }); }
  m.push().move(HEAD.X, DESK.Y, 0); if (D < 110) keys(m, hit); m.pop(); if (mem.k > 0.02) mirrored(m, E, smooth(mem.k), t, hit);
  const [x, y] = endOf(); if (termDip(tk) && !E.calm) { const o = { tone: 0.02, code: 0, emis: 0, id: m.id() }, Q = onGlass(0.24); for (let j = 0; j < 3; j++) { const a = mix(SCR.Y0 + 0.8, SCR.Y1 - 0.6, j / 3), b = mix(SCR.Y0 + 0.8, SCR.Y1 - 0.6, (j + 1) / 3); m.quad(Q(-SCR.W + 0.6, a, 0), Q(SCR.W - 0.6, a, 0), Q(SCR.W - 0.6, b, 0), Q(-SCR.W + 0.6, b, 0), o); } }
  else if (termCursor(tk)) { const Q = onGlass(0.18); m.quad(Q(x, y - 0.25, 0), Q(x + 1, y - 0.25, 0), Q(x + 1, y + TXT.H, 0), Q(x, y + TXT.H, 0), { ...LIGHT, id: m.id() }); }
}

// ── ВБЛИЗИ ── ржавчина и винты; пломба; и то, чем он здесь жил: таз, полотенце, газета с орешками, узелок в ящике
export function nearTerminal(m, g = () => 0) {
  const r = dice(7), rust = T(0.14);
  m.push().move(HEAD.X, DESK.Y, 0); const W = HEAD.W;
  // потёки: от щелей на затылке, от губы, от винтов на щеках
  { const slot = T(0.05); for (let i = 0; i < 9; i++) { const y = 8.6 + i * 1.05, z = -8.42 + (y - 8) * 0.07; m.quad([6.5, y, z], [-6.5, y, z], [-6.5, y + 0.5, z + 0.05], [6.5, y + 0.5, z + 0.05], slot); } }
  for (const s of [-1, 1]) { const at = (z, y, n = 0.05) => [s * (W + n), y, z], flat = (L, o) => { const P = L.map(([z, y]) => at(z, y)); m.poly(s > 0 ? P : P.reverse(), o); };
    for (const [z, y] of [[-6.6, 2.2], [-6.8, 15], [4.2, 20], [6.9, 2.4]]) { m.poly(Array.from({ length: 7 }, (_, k) => { const a = -s * k / 7 * TAU; return at(z + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, 0.14); }), T(0.66)); const L = r(1.6, 4.6), w = r(0.18, 0.34); flat([[z - w, y - 0.4], [z - w * 0.4, y - L], [z + w * 0.5, y - L * 0.8], [z + w, y - 0.4]], rust); }
    flat([[-5.4, 0.9], [-1.2, 0.8], [1.4, 1.6], [-0.4, 3.1], [-3.6, 2.6], [-5.8, 3.6]], T(0.2)); flat([[-4.8, 1.1], [-1.6, 1], [-0.6, 1.7], [-3.2, 2]], T(0.62)); }      // у стола краска слезла до железа
  for (let i = 0; i < 7; i++) { const x = r(-10, 10), L = r(0.5, 1.5), w = r(0.15, 0.4); m.quad([x - w, 21.15 - 0.02, 6.32], [x - w * 0.5, 21.15 - L, 6.34 + L * 0.47], [x + w * 0.5, 21.15 - L, 6.34 + L * 0.47], [x + w, 21.13, 6.32], rust); }
  m.pop();
  // газета между окном и терминалом: орешки, крошки, сыр
  { const y = top(-6.2) + 0.1; m.push().move(-6.3, y, 4.2).rotY(0.22); const id = m.id(); m.poly([[-2.8, 0, 2.6], [2.7, 0, 2.3], [2.9, 0.1, -2.2], [0.4, 0, -2.5], [-2.9, 0.15, -2.1]], T(0.78, { id })); for (let i = 0; i < 6; i++) { const z = -1.7 + i * 0.62, x1 = r(1.2, 2.3); m.quad([-2.3, 0.14, z + 0.12], [x1, 0.14, z + 0.12], [x1, 0.14, z], [-2.3, 0.14, z], T(0.42, { id })); } for (const [x, z, q] of [[-1.3, 0.9, 0.62], [0.1, 1.3, 0.6], [1, -0.3, 0.64]]) m.push().move(x, 0.15, z).lathe([[q, 0], [q * 0.94, 0.26], [q * 0.5, 0.42], [0, 0.44]], 9, { smooth: true, ...T(0.5) }).pop(); m.tri([-1.9, 0.2, -1.2], [-0.7, 0.2, -0.9], [-1.5, 0.95, -1.5], T(0.9)); m.tri([-0.7, 0.2, -0.9], [-0.9, 0.2, -1.9], [-1.5, 0.95, -1.5], T(0.66)); for (let i = 0; i < 12; i++) { const x = r(-2.2, 2.4), z = r(-1.8, 2); m.box(x, 0.14, z, x + 0.14, 0.26, z + 0.12, T(0.3)); } m.pop(); }
  // узелок в ящике: платок, завязан, тяжёлый
  m.push().move(10.6, DESK.Y - 2.9, 9).lathe([[0.3, -0.2], [1.5, 0.1], [1.55, 0.7], [0.7, 1.3], [0.35, 1.5]], 8, { smooth: true, ...T(0.55), hatch: 'along' }); for (const a of [0.4, 2.2, 3.9, 5.3]) m.tri([Math.cos(a) * 0.3, 1.4, Math.sin(a) * 0.3], [Math.cos(a + 0.5) * 1.2, 2, Math.sin(a + 0.5) * 1.2], [Math.cos(a) * 1.3, 2.3, Math.sin(a) * 1.3], T(0.7)); m.pop();
  // под столом: таз с мылом, полотенце на перекладине, сапожная щётка
  { const gy = g(9, 1); m.push().move(8.6, gy, 1.4); m.lathe([[0, 0.25], [3, 0.3], [4.1, 1.7], [4.4, 1.75], [4.3, 1.55], [3.2, 0.05], [0, 0]], 14, { smooth: true, ...T(0.58) }); m.box(-1.3, 0.35, -0.7, 0.5, 1, 0.5, T(0.9)); m.pop(); m.push().move(15.8, g(16, 2), 2.6).rotY(-0.5); m.box(-1.5, 0, -0.6, 1.5, 0.6, 0.6, T(0.14)); m.box(-1.6, 0.6, -0.7, 1.6, 1.3, 0.7, T(0.42)); m.pop(); }
  { const id = m.id(), y = 4.9, N = 5; for (let i = 0; i < N; i++) { const a = -0.4 + i * 0.95, b = a + 0.95, za = 0.62 + 0.12 * Math.sin(i * 2), zb = 0.62 + 0.12 * Math.sin(i * 2 + 2), la = 3.6 - 1.1 * hh(i, 4, 9), lb = i === N - 1 ? 2.2 : 3.6 - 1.1 * hh(i + 1, 4, 9); m.quad([a, y - la, za], [b, y - lb, zb], [b, y, 0.62], [a, y, 0.62], T(0.74, { id })); m.quad([b, y - lb * 0.7, -0.62], [a, y - la * 0.7, -0.62], [a, y, -0.62], [b, y, -0.62], T(0.6, { id })); m.quad([a, y, 0.62], [b, y, 0.62], [b, y, -0.62], [a, y, -0.62], T(0.84, { id })); } }
  // пломба на мотке: проволока и свинцовая бляшка, оттиск стёрт
  { const x = DESK.X + 2.2, y = DESK.Y - 8.4; m.tube([[x - 1.6, y + 0.6, -0.8], [x + 0.2, y + 0.9, 0], [x - 1.4, y + 0.2, 0.9], [x + 0.1, y - 1, 0.3]], 0.1, 3, T(0.7)); m.push().move(x + 0.2, y - 1.5, 0.3).rotZ(-Math.PI / 2).lathe([[0.95, -0.16], [0.95, 0.16], [0.7, 0.24]], 10, { ...T(0.62), cap: '' }); m.poly(m.ring(10, 0.24, 0.7), T(0.86)); m.pop(); }
  // подоконник протёрт локтями: светлое место в краске; шпингалет
  { const y = top(-15.5) + 0.98; m.quad([-18.6, y, -0.05], [-12.9, y, 0], [-13.4, y, -1.2], [-18, y, -1.3], T(0.9)); m.box(-15.9, y + 5.4, -2, -15.1, y + 6.9, -1.7, T(0.75)); }
}

// ── ПОСЛЕ ОГНЯ ── рама сгорела, стол подломился, голова скатилась и лежит щекой в песке. А стена, на которую отсюда смотрели, стоит: кирпичу пожар не страшен. Целая вещь развалины — экран: курсор лёг вместе с ним и мигает;
// рядом кабель, смотан и опломбирован, как был
export const FELL = { x: 8.4, z: -8.6, yaw: -0.34, roll: -Math.PI / 2 + 0.19, up: 7.2 };
const fallen = (m, g) => m.push().move(FELL.x, g(FELL.x + 10, FELL.z) + FELL.up, FELL.z).rotY(FELL.yaw).rotZ(FELL.roll).rotX(-0.08);
export function buildRuinTerminal(m, g = () => 0) {
  const wood = T(0.14, { id: m.id() }), edge = CUT(-0.2, { id: m.id() }), leg = T(0.15), r = dice(83);
  m.push().move(-3.4, g(-19, -9) - 1.9, -4.6).rotZ(0.055).rotX(-0.04); bricks(m, 0, true); m.pop();      // стена — на земле, где стоял стол; край ушёл в песок
  // стол: левая половина — под стеной, правая оперлась о голову
  m.push().move(-19, g(-19, -6) + 0.5, -4).rotY(0.1).rotZ(-0.05); m.box(-12, -0.7, -5.4, 8, 0.8, 5, wood); m.pop(); m.push().move(-6.6, g(-6, -6) + 0.6, -5.6).rotY(0.14).rotZ(0.52); m.box(0, -0.7, -5.2, 17.4, 0.8, 4.8, wood); for (let k = 0; k < 5; k++) m.quad([-0.1, -0.7, -4.9 + k * 2], [-0.1 - r(0.5, 2.2), 0, -4 + k * 2], [-0.1, 0.8, -3.1 + k * 2], [0.2, 0.8, -4.9 + k * 2], edge); m.pop();
  for (const [x, z, h, a] of [[-27, -11, 9.5, 0.1], [-26.4, 2.6, 5.4, -0.24]]) m.push().move(x, g(x, z), z).rotZ(a).box(-0.8, -2, -0.8, 0.8, h, 0.8, leg).pop(); m.push().move(-2, g(-2, 3) + 0.8, 3.4).rotY(0.5).rotZ(0.06).box(-7, -0.8, -0.8, 6.4, 0.8, 0.8, leg).pop();
  // косяк рамы — обгорелый, ещё держится за кирпич
  m.push().move(-28, g(-28, -7) + 1, -6.4).rotZ(0.16); m.taper(-0.6, -0.5, 0.6, 0.5, 0, -0.3, -0.25, 0.2, 0.2, 9.6, T(0.08)); m.pop();
  // голова: кожух обгорел, за рамкой пусто
  fallen(m, g); shell(m, true); m.quad([-SCR.W - 0.6, SCR.Y0 - 0.6, face(5) - 1.9], [SCR.W + 0.6, SCR.Y0 - 0.6, face(5) - 1.9], [SCR.W + 0.6, SCR.Y1 + 0.6, face(18) - 1.9], [-SCR.W - 0.6, SCR.Y1 + 0.6, face(18) - 1.9], { tone: 0.02, code: 0, emis: 0, id: m.id() }); m.pop();
  // клавиши — в песке, веером от челюсти; таз цел, в нём песок
  { const id = m.id(); for (let i = 0; i < 26; i++) { const x = r(-9, 16), z = r(0.5, 9.5), y = g(x, z), s = r(0.5, 0.72); m.push().move(x, y + 0.1, z).rotY(r(0, 6)).rotZ(r(-0.5, 0.5)); m.taper(-s, -s * 0.8, s, s * 0.8, 0, -s * 0.72, -s * 0.5, s * 0.72, s * 0.5, 0.75, T(r(0.3, 0.62), { id })); m.pop(); } }
  m.push().move(-10.5, g(-10.5, 6.5) - 0.3, 6.5).rotZ(0.22).rotX(0.1).lathe([[0, 0.9], [3.3, 1], [4.1, 1.7], [4.4, 1.75], [4.3, 1.5], [3.2, 0.05], [0, 0]], 13, { smooth: true, ...T(0.36) }).pop();
  return m;
}
export function wholeTerminal(m, g = () => 0) {
  fallen(m, g); { const o = { tone: 0.03, code: 0, emis: 0, id: m.id() }, NX = 6, NY = 4, P = (i, j) => { const u = mix(-SCR.W, SCR.W, i / NX), y = mix(SCR.Y0, SCR.Y1, j / NY); return [u, y, glass(u, y)]; }; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), o); } m.pop();
  // кабель: пять витков, перевязан, вилка наружу; на перевязи — свинцовая пломба
  const X = -4, Z = 9.5, Y = g(X, Z) + 0.5; m.push().move(X, Y, Z).rotX(0.12).rotZ(0.08); for (let k = 0; k < 4; k++) m.tube(Array.from({ length: 14 }, (_, i) => { const a = i / 13 * TAU + k * 0.5; return [Math.sin(a) * (3.9 - k * 0.2), k * 0.62, Math.cos(a) * (3.6 + k * 0.14)]; }), 0.36, 4, T(0.3));
  m.tube([[3.6, 1.5, 1.2], [5.4, 1, 2.6], [6.6, 0.3, 1.9]], 0.36, 4, T(0.3)); m.push().move(6.6, 0.4, 1.9).rotZ(-Math.PI / 2).lathe([[0.5, -0.1], [0.95, 0.4], [1.05, 1.8], [0.8, 2.1]], 7, { ...T(0.5), cap: 'u' }); for (const z of [-0.45, 0.45]) m.tube([[0, 2.1, z], [0, 3.6, z]], 0.17, 4, { ...T(0.85), cap: true }); m.pop();
  m.box(-4.5, -0.4, -0.6, -3, 2.3, 0.6, T(0.5)); m.push().move(-5.2, 0.7, 1.6).rotX(Math.PI / 2 - 0.5).lathe([[1.05, -0.2], [1.05, 0.2]], 9, { cap: 'ud', ...T(0.76) }).pop(); m.pop();
  return m;
}
export function liveTerminalWhole(m, tk, g = () => 0) {
  if (!termCursor(tk)) return; const [x, y] = endOf(), Q = (u, v) => [u, v, glass(u, v) + 0.2]; fallen(m, g); m.quad(Q(x, y - 0.25), Q(x + 1.3, y - 0.25), Q(x + 1.3, y + TXT.H + 0.2), Q(x, y + TXT.H + 0.2), { ...LIGHT, id: m.id() }); m.pop();      // знак лёг набок вместе со строкой
}
export const TERMINAL_FEET = [[-30, -7, -13, -1], [19, -9, 12.6], [-2, -5, 6]];
