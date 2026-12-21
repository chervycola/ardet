// ═══════════════════════════════════════
// ВАГОНЕТКА — сеть, ход, поворотный круг, станции (план weave/UNDERGROUND_CART_2026-12-19.md, этап 0; слово автора 21.12:
// «вагонетка!»). Чистый модуль: без DOM и GL — его считают и игра (main.js под ?cart=1), и проверки (test/proto3d.mjs).
//   сеть   — прямая звезда из подвала «Вавилона» (§4.1, совет плана — вопрос 1 автору не отвечен): пять прямых труб, по одной
//            на сторону; на западной — крипта и срез U2 у чёрного собора, проходными. Точки — подножия мест мира (как у
//            разбора плана: у постройки — archX/archGy, у прочих — середина низа рамки); длины — в мерах карты мира.
//            Кромки колец вдоль труб — из геометрии диска (src/world/disc.js ringAt), а не таблицей.
//   ход    — руками (§5.4): рычаг ходит своим тактом — размах 1,0 с, рабочая часть 0,35 с; толчок до 70 ед/с, но не быстрее
//            самого рычага (380); держишь «вперёд» — качает сам, отпустил — накат с постоянной 16 с; «назад» — тормоз 160 ед/с².
//            Нажатия чаще такта не считаются: начатый размах доходит до конца, новый начинается только с концом прежнего —
//            частить бесполезно («брейнрот — это состояние постоянного нажимания, которое чревато», слово автора).
//            Упор в конце трубы — брус поперёк, глухой удар; сойти с пути нельзя. Трубы ровные (G = 0): без рук не едет.
//   круг   — в узле (§5.5): подъехал — защёлка ловит, 0,5 с; A/D — круг на одно устье за 0,8 с, храповик; W — выехать.
//            Дальше в ту же сторону — не раньше 0,3 с после щелчка: отпустил по щелчку — круг стоит там, где щёлкнуло (и на
//            стике телефона тоже); держишь или нажал снова — идёт, когда срок выйдет (касания не быстрее, чем держать); в другую
//            сторону и W — сразу.
//   тормоз — «назад» на ходу; встал на тормозе — стоит, пока «назад» держат. Развернуться — отпустить и держать снова ≈0,6 с.
//   станции— городские (крипта, «Вавилон») открыты всегда; дальние открываются только сверху (§4.3) — в этапе 0 входов нет:
//            ?cart=1 — закрыты, ?cart=all — открыты все (чтобы автор увидел обе картины).
// Чисел на экране нет: всё это — рисунок карты (cartmap.js) и звук (undersound.js).
// ═══════════════════════════════════════
import { ringAt } from '../src/world/disc.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ход и круг (§5.4, §5.5; модель разбора — krz_ride_copy.mjs с аргументами 380 70 16 0)
export const CART = {
  T: 1.0, WORK: 0.35, DV: 70, VMAX: 380, TAU: 16, B: 160,   // размах, рабочая часть, толчок, предел рычага, накат, тормоз
  STOP: 5,                                                  // тише этого накат встаёт: ниже пешего шага (46) в десять раз — ход кончился
  LATCH: 0.5, TURN: 0.8, REVERSE: 0.6,                      // защёлка круга, поворот на устье, разворот на стоянке («назад» держать)
  WAIT: 0.3,                                                // держат A/D после щелчка храповика — к следующему устью только через столько
  CATCH: 120,                                               // станция «под вагонеткой» — в стольких ед. по трубе
  JOINT: 180,                                               // стыки колеи (§8, совет плана к вопросу 5 — колея)
  DIODE: 100, GLOW: 1.4,                                    // мёртвые диоды по своду через 100 ед.; отблеск уголька держится 1,4 с (брус вагонетки
                                                            // проходит диод за ≈0,5 с — искре остаётся строчка позади)
  MIX: 120,                                                 // пластина на кромке кольца переходит на ±120 ед. (plateMix)
  SUB: 0.005,                                               // шаг счёта, с (как у модели разбора)
};

// узел и трубы: подвал «Вавилона» (pizzeria) — «Подвал «Вавилона» — отсюда начинается линия.» (weave/UNDERGROUND.md:231)
export const HUB = 'pizzeria';
export const TUBES = [
  { key: 'W', side: 'west', end: 'ar_114' },                // «Бездна», 7·З — через крипту и мимо чёрного собора
  { key: 'N', side: 'north', end: 'ar_112' },               // мачта дирижабля №3, 7·С
  { key: 'P', side: 'plain', end: 'factory_cellar' },       // срез U4 в убежище, 7·Р; наверх — подвал завода
  { key: 'E', side: 'east', end: 'ar_156' },                // стеклянная пагода, 9·В
  { key: 'S', side: 'south', end: 'ar_123' },               // отель-пластина, 8·Ю
];
// станции: town — городская, открыта всегда; cut — срез старого хода и его материал (поперечная нить узором: известняк — точкой,
// бетон — косой штриховкой, §5.2); end — конечная трубы. Проходные — на своей трубе там, куда место встаёт проекцией
export const STATIONS = [
  { id: 'pizzeria', hub: true, town: true },
  { id: 'crypt', tube: 'W', town: true },
  { id: 'cathedral', tube: 'W', cut: 'limestone' },         // срез U2 у чёрного собора (3·З): ход найден сверху — остановка
  { id: 'ar_114', tube: 'W', end: true },
  { id: 'ar_112', tube: 'N', end: true },
  { id: 'factory_cellar', tube: 'P', end: true, cut: 'concrete' },
  { id: 'ar_156', tube: 'E', end: true },
  { id: 'ar_123', tube: 'S', end: true },
];

// подножие места — как у разбора плана (straight.mjs foot): постройка эпохи — по своей опоре, прочее — середина низа рамки
export function footOf(l) { return l.archDraw ? { x: l.archX, y: l.archGy } : { x: l.x + l.w / 2, y: l.y + l.h }; }
const byId = (locs, id) => locs.find(l => l.id === id || l.upKey === id);

// кольца вдоль отрезка: [[кольцо, с какой ед. от узла], …] — по геометрии диска, шагом step
export function ringsAlong(a, b, step = 10, ring = ringAt) {
  const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / step)), out = [];
  let pr = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = ring(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    if (r !== pr) { out.push([r, Math.round(L * t)]); pr = r; }
  }
  return out;
}

// сеть из мест мира (W.locations): узел, пять труб, станции; ring — кольцо в точке карты (по умолчанию — диска игры)
export function makeNet(locs, ring = ringAt) {
  const hubL = byId(locs, HUB); if (!hubL) throw new Error('нет узла: ' + HUB);
  const hub = { id: HUB, ...footOf(hubL), hub: true, town: true, s: 0, tube: null, name: hubL.name || '' };
  const tubes = {};
  for (const T of TUBES) {
    const el = byId(locs, T.end); if (!el) throw new Error('нет конечной трубы ' + T.key + ': ' + T.end);
    const b = footOf(el), dx = b.x - hub.x, dy = b.y - hub.y, L = Math.hypot(dx, dy);
    tubes[T.key] = { key: T.key, side: T.side, a: { x: hub.x, y: hub.y }, b, L, ux: dx / L, uy: dy / L, bearing: Math.atan2(dy, dx) * 180 / Math.PI,
      rings: ringsAlong(hub, b, 10, ring), stations: [] };
  }
  const stations = [hub];
  for (const S of STATIONS) {
    if (S.hub) continue;
    const l = byId(locs, S.id); if (!l) throw new Error('нет станции ' + S.id);
    const tb = tubes[S.tube], p = footOf(l);
    // проходная — проекцией на трубу (крипта в 94 ед. сбоку, собор — в 52); конечная — в конце трубы
    const s = S.end ? tb.L : clamp((p.x - tb.a.x) * tb.ux + (p.y - tb.a.y) * tb.uy, 0, tb.L);
    const off = Math.abs((p.x - tb.a.x) * tb.uy - (p.y - tb.a.y) * tb.ux);
    const st = { ...S, id: l.id, key: S.id, x: tb.a.x + tb.ux * s, y: tb.a.y + tb.uy * s, place: p, s, off, name: l.name || '' };
    tb.stations.push(st); stations.push(st);
  }
  for (const k in tubes) tubes[k].stations.sort((a, b) => a.s - b.s);
  // устья круга — по пеленгу (0° — восток, +90° — юг): по возрастанию пеленга — по часовой стрелке на карте
  const mouths = TUBES.map(T => T.key).sort((a, b) => tubes[a].bearing - tubes[b].bearing);
  return { hub, tubes, stations, mouths };
}

// открытые станции: городские — всегда; дальние — только сверху (этап 0: ?cart=all — все)
export function openSet(net, mode = '1') {
  return new Set(net.stations.filter(S => S.town || mode === 'all').map(S => S.id));
}
// до какой ед. трубы нить сплошная: дальше по ходу от узла есть открытая станция — отрезок до неё сплошной, дальше «· · ·»
export function solidTo(net, key, open) {
  let s = 0;
  for (const S of net.tubes[key].stations) if (open.has(S.id)) s = Math.max(s, S.s);
  return s;
}

// ── ход ──
// состояние: at — 'hub' (на круге) или 'tube'; tube — труба (на круге — выбранное устье); s — ед. от узла; dir — куда стоит
// лицом (+1 — наружу, −1 — к узлу); v — ход, ед/с (не меньше нуля, по dir); ph — такт рычага (−1 — стоит); mouth — устье круга;
// turn — поворот круга (0…1, его ход — turnTo: ±1); turnDir — куда шёл прошлый поворот, turnWait — сколько ещё до следующего устья в
// ту же сторону, turnHeld — A/D держат с самого щелчка, turnQueue — нажали снова; latch — защёлка, с; rev — сколько держат «назад» на стоянке;
// lockFwd, lockBack — клавишу держат с прошлого дела (приехал на круг с зажатым «вперёд», встал на тормозе или развернулся с зажатым
// «назад»): новое дело — только после того, как отпустили; glints — отблески уголька на диодах ({ s, t }); ev — события последнего шага
export function cartState(net, at = { tube: net.mouths[0] }) {
  const st = { at: 'hub', tube: at.tube || net.mouths[0], s: 0, dir: 1, v: 0, ph: -1, strokes: 0, mouth: Math.max(0, net.mouths.indexOf(at.tube || net.mouths[0])),
    turn: 0, turnTo: 0, turnDir: 0, turnWait: 0, turnHeld: false, turnQueue: false, latch: 0, rev: 0, lockFwd: false, lockBack: false, t: 0, glints: [], ev: [], braking: false, pushing: false, dist: 0 };
  if (at.s !== undefined && at.s > 0) { st.at = 'tube'; st.s = clamp(at.s, 0, net.tubes[st.tube].L); st.dir = at.dir || 1; st.v = clamp(at.v || 0, 0, CART.VMAX); }
  return st;
}

// шаг хода; keys — { fwd, back, left, right } (W/↑, S/↓, A, D; стик — те же стороны)
export function cartStep(net, st, dt, keys = {}) {
  st.ev = [];
  const n = Math.max(1, Math.ceil(dt / CART.SUB)), h = dt / n;
  for (let i = 0; i < n; i++) sub(net, st, h, keys);
  st.glints = st.glints.filter(g => st.t - g.t < CART.GLOW);
  return st;
}
const turnKey = K => K.right && !K.left ? 1 : K.left && !K.right ? -1 : 0;   // куда ведут круг: D — по часовой, A — против
function sub(net, st, h, K) {
  st.t += h;
  const C = CART;
  if (!K.fwd) st.lockFwd = false;
  if (!K.back) st.lockBack = false;
  if (st.at === 'hub') {
    st.v = 0; st.braking = false; st.pushing = false; st.ph = -1;
    if (st.latch > 0) { st.latch = Math.max(0, st.latch - h); return; }      // защёлка: стоишь, круг не идёт
    if (st.turnTo) {
      st.turn += h / C.TURN;
      if (st.turn >= 1) {                                                         // круг дошёл до устья: храповик — и круг встал
        st.mouth = (st.mouth + st.turnTo + net.mouths.length) % net.mouths.length; st.tube = net.mouths[st.mouth]; st.turn = 0;
        st.ev.push({ k: 'click' });
        // круг встал. Дальше в ту же сторону — не раньше WAIT после щелчка: держат через щелчок или нажали снова — пойдёт, когда
        // выйдет срок; отпустили по щелчку — стоит (и на стике). Частить и тут бесполезно: касания не быстрее, чем держать
        st.turnDir = st.turnTo; st.turnTo = 0; st.turnWait = C.WAIT; st.turnHeld = turnKey(K) === st.turnDir; st.turnQueue = false;
      }
      return;
    }
    const d = turnKey(K);
    if (st.turnWait > 0) {
      st.turnWait = Math.max(0, st.turnWait - h);
      if (d !== st.turnDir) st.turnHeld = false; else if (!st.turnHeld) st.turnQueue = true;
      if (st.turnWait === 0 && (st.turnHeld || st.turnQueue)) { st.turnHeld = st.turnQueue = false; st.turnTo = st.turnDir; st.turn = 0; st.ev.push({ k: 'turn', d: st.turnTo }); return; }
      if (d === st.turnDir) return;                                                // ждут срока
    }
    if (d) {                                                                       // свободен (или повели в другую сторону) — сразу
      st.turnWait = 0; st.turnHeld = st.turnQueue = false;
      st.turnTo = d; st.turn = 0; st.ev.push({ k: 'turn', d }); return;
    }
    if (K.fwd && !K.back && !st.lockFwd) {                                     // выехать в выбранное устье (приехал с зажатым «вперёд» — отпусти)
      st.at = 'tube'; st.tube = net.mouths[st.mouth]; st.s = 0; st.dir = 1; st.v = 0; st.rev = 0; st.turnWait = 0; st.turnHeld = st.turnQueue = false;
      st.ev.push({ k: 'depart', tube: st.tube });
    } else return;
  }
  const tb = net.tubes[st.tube];
  // рычаг: такт свой; новый размах — только с концом прежнего и только если держат «вперёд» (тормоз — нет)
  const want = K.fwd && !K.back;
  if (st.ph >= 0) {
    const was = st.ph; st.ph += h;
    if (was < C.WORK && st.ph >= C.WORK) st.ev.push({ k: 'peak' });              // перелом размаха: лязг
    if (st.ph >= C.T) { if (want) { st.ph -= C.T; st.strokes++; st.ev.push({ k: 'stroke' }); } else st.ph = -1; }
  } else if (want) { st.ph = 0; st.strokes++; st.ev.push({ k: 'stroke' }); }
  st.pushing = st.ph >= 0 && st.ph < C.WORK && !K.back;
  st.braking = !!K.back && st.v > 0;
  let a = -st.v / C.TAU;
  if (st.braking) a = -C.B;
  else if (st.pushing) a += Math.max(0, Math.min(C.DV, C.VMAX - st.v)) / C.WORK;
  const v0 = st.v;
  st.v = Math.max(0, st.v + a * h);
  if (st.braking && st.v === 0) st.lockBack = true;                            // встал на тормозе: «назад» держат — стоит; развернуться — отпустив
  if (!st.pushing && !st.braking && st.v < C.STOP && st.v < v0) st.v = 0;     // накат кончился — стоит; дрейфа нет
  const s0 = st.s;
  st.s += st.dir * st.v * h; st.dist += st.v * h;
  // стыки колеи и диоды по своду — что прошли за шаг
  if (st.v > 0) {
    const j0 = Math.floor(s0 / C.JOINT), j1 = Math.floor(st.s / C.JOINT);
    if (j0 !== j1) st.ev.push({ k: 'joint', v: st.v });
    const d0 = Math.floor(s0 / C.DIODE), d1 = Math.floor(st.s / C.DIODE);
    if (d0 !== d1) for (let d = Math.min(d0, d1) + 1; d <= Math.max(d0, d1); d++) st.glints.push({ s: d * C.DIODE, t: st.t });
  }
  if (st.s >= tb.L) {                                                             // упор: брус поперёк трубы, глухой удар
    st.s = tb.L; if (st.v > 2) st.ev.push({ k: 'bump', v: st.v }); st.v = 0;   // держат «вперёд» в брус — удара нет: ход не набирается
  } else if (st.s <= 0 && st.dir < 0) {                                           // узел: защёлка ловит
    st.ev.push({ k: 'latch', v: st.v });
    st.at = 'hub'; st.s = 0; st.v = 0; st.ph = -1; st.latch = C.LATCH; st.mouth = net.mouths.indexOf(st.tube); st.turn = 0; st.turnTo = 0; st.dir = 1; st.lockFwd = !!K.fwd;
    st.turnDir = 0; st.turnWait = 0; st.turnHeld = st.turnQueue = false;
    st.braking = false; st.pushing = false; st.rev = 0;
    return;
  } else if (st.s < 0) st.s = 0;
  // разворот на стоянке: держат «назад», а ход уже ноль
  if (st.v === 0 && K.back && !K.fwd && !st.lockBack) {
    st.rev += h;
    if (st.rev >= C.REVERSE) { st.dir = -st.dir; st.rev = 0; st.ph = -1; st.lockBack = true; st.ev.push({ k: 'reverse' }); }   // ещё раз — только отпустив
  } else st.rev = 0;
}

// поставить вагонетку (снимки и проверки): труба, ед. от узла, лицом куда, ход
export function placeCart(net, st, tube, s, dir = 1, v = 0) {
  Object.assign(st, { at: s > 0 ? 'tube' : 'hub', tube, s: clamp(s, 0, net.tubes[tube].L), dir, v: s > 0 ? clamp(v, 0, CART.VMAX) : 0, ph: -1, latch: 0, turn: 0, turnTo: 0, turnDir: 0, turnWait: 0, turnHeld: false, turnQueue: false, rev: 0,
    mouth: Math.max(0, net.mouths.indexOf(tube)) });
  return st;
}

// станция под вагонеткой: на круге — узел; в трубе — ближняя в CATCH ед. по трубе
export function stationUnder(net, st) {
  if (st.at === 'hub') return net.hub;
  let best = null, bd = Infinity;
  for (const S of net.tubes[st.tube].stations) { const d = Math.abs(S.s - st.s); if (d <= CART.CATCH && d < bd) { best = S; bd = d; } }
  return best;
}
// вид карты (§5.2): весь диск — на круге и на остановке у станции; в пути — вид трубы. Смена — перестановкой
export function viewOf(net, st) {
  if (st.at === 'hub') return 'disc';
  if (st.v < 1 && stationUnder(net, st)) return 'disc';
  return st.tube;
}
// где вагонетка на карте мира и куда смотрит (единичный вектор); на круге — по устью, на повороте — между устьями
export function cartPos(net, st) {
  if (st.at === 'hub') {
    const a = mouthAngle(net, st);
    return { x: net.hub.x, y: net.hub.y, ux: Math.cos(a), uy: Math.sin(a) };
  }
  const tb = net.tubes[st.tube];
  return { x: tb.a.x + tb.ux * st.s, y: tb.a.y + tb.uy * st.s, ux: tb.ux * st.dir, uy: tb.uy * st.dir };
}
// угол бруса круга, рад (0 — восток, по часовой — плюс): у устья — его пеленг, на повороте — по кратчайшей дуге к соседнему
export function mouthAngle(net, st) {
  const m = net.mouths, n = m.length, a0 = net.tubes[m[st.mouth]].bearing;
  if (!st.turnTo) return a0 * Math.PI / 180;
  let a1 = net.tubes[m[(st.mouth + st.turnTo + n) % n]].bearing, d = a1 - a0;
  if (st.turnTo > 0 && d < 0) d += 360; if (st.turnTo < 0 && d > 0) d -= 360;
  const k = st.turn * st.turn * (3 - 2 * st.turn);
  return (a0 + d * k) * Math.PI / 180;
}
// кольцо под вагонеткой и переход пластины на кромке: { a, b, t } — plateMix(plateOf(a), plateOf(b), t)
export function ringUnder(net, st) {
  if (st.at === 'hub') return { a: 0, b: 0, t: 0, ring: 0 };
  const R = net.tubes[st.tube].rings, s = st.s;
  let i = 0; while (i + 1 < R.length && R[i + 1][1] <= s) i++;
  const ring = R[i][0];
  // ближняя кромка: впереди (к следующему кольцу) или позади (от прежнего)
  if (i + 1 < R.length && R[i + 1][1] - s < CART.MIX) { const e = R[i + 1][1]; return { a: ring, b: R[i + 1][0], t: smooth((s - (e - CART.MIX)) / (2 * CART.MIX)), ring }; }
  if (i > 0 && s - R[i][1] < CART.MIX) { const e = R[i][1]; return { a: R[i - 1][0], b: ring, t: smooth((s - (e - CART.MIX)) / (2 * CART.MIX)), ring }; }
  return { a: ring, b: ring, t: 0, ring };
}
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// установившийся ход — для проверок и записки: держишь «вперёд» sec секунд на бесконечной ровной трубе; вершина хода за последний размах
export function steadyV(sec = 40) {
  const net = { tubes: { X: { L: 1e9, stations: [], rings: [[0, 0]] } }, mouths: ['X'], hub: {} };
  const st = placeCart(net, cartState(net, { tube: 'X' }), 'X', 1, 1, 0);
  let top = 0;
  for (let t = 0; t < sec; t += 0.01) { cartStep(net, st, 0.01, { fwd: true }); if (t > sec - CART.T) top = Math.max(top, st.v); }
  return top;
}
