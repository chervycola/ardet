// ═══════════════════════════════════════
// ПОХОДКА СТРАННИКА — шаг, остановка, оборот, оступился (weave/ROADMAP, Г8).
// Канон: «плавучий шаг, наклон в движение, качание — ротоскопная тяжесть вместо аркадной
// резкости» (weave/STYLE_LOCK); «никаких пружин и отскоков», «быстрые анимации — нет»
// (ART_BIBLE); «подол отстаёт от хода и уходит по ветру» (§05).
// · Шаг считается по пройденному пути, не по времени: стоишь — не шагаешь, упёрся — не
//   шагаешь, катишься по льду без руля — скользишь, не перебираешь ногами. Длина шага растёт
//   со скоростью (36 + 10·v точек): ход ≈ 2,5 шага в секунду, бег ≈ 3,5, в песке ≈ 1,7.
// · Остановка: шаг дошагивается до опоры, вес оседает, подол по инерции уходит вперёд и
//   опадает — первым порядком, без перелёта. Покой (calm) копится с остановки: от него
//   начинается дыхание — не с глобального часа.
// · Оборот: видимая сторона (view) — одна из двух плоскостей, лицом (S) или спиной (N)
//   (слово автора 29.10: «только две плоскости — на нас и от нас, без боковых»); к
//   player.face — сразу, после доворота в восемь тиков, без профиля и трёх четвертей.
// · Сесть — сперва обернулся к зрителю, потом садится за ~18 тиков; встаёт за ~12. Ладонь
//   козырьком — тоже после оборота, за восемь тиков.
// · Оступился: вид и ход позы (world/stumble.js) — только наверху (main.js).
// · Ноги в воде, болоте, зыбучем песке, снегу и мху не видны (feet).
// Состояние — на объекте фигуры (player.gait): drawPlayer рисует и своего героя, и тени
// чужих, и маски тени — у тех походки нет, рисунок обходится без неё (sprites/player.js).
// «Меньше движения» — без подскока шага, дыхания и раскачки; оборот и посадка — сразу.
// «Шаг» здесь — шаг ногой; тик — 1/60 с.
// · Манера (слово автора 3.12: «будто на него дует ветер или он в болоте»; сила — world/wade.js):
//   шаг длиннее и реже (ход ≈ 1,4 шага в секунду вместо 1,9); фигура наваливается в ход (lean) —
//   набирает наклон за шесть тиков, выпрямляется за шестнадцать; ux, uy — куда идёт, по пройденному;
//   встречный ветер мира (push) наклоняет глубже — тот же ветер, что гнёт траву (world/wind.js).
//   Как это выглядит — sprites/player.js (pose).
// ═══════════════════════════════════════
import { wind } from './wind.js';
import { WADE } from './wade.js';

export const VIEWS = ['S', 'N'];                                   // лицом к нам и спиной
export const TURN_LAST = 8;                                         // доворот: тиков до смены плоскости
const TELEPORT = 12;                                               // дальше — перенос, не шаг
const HEAVY = { sand: 1, mud: 1, swamp: 1, water: 1, snow: 1 };    // нога вязнет — шаг тяжелее
const SUNK = { water: 1, swamp: 1, sand: 1, snow: 1, moss: 1 };    // ноги не видно: вброд, в зыби, в снегу, во мху
export const STRIDE = 0.35;                                         // шаг длиннее на эту долю при полной манере: тяжёлый шаг реже
const HEAD_WIND = 0.45;                                            // встречный ветер этой силы — наклон в полную меру

// куда смотрит фигура в игре (sprites/player.js: с ладонью — лицом к зрителю; сидя — лицом, кроме
// сидящего на сцене театра, повернувшегося к залу: p.sitBack, world/stage.js); всё, что «на север»,
// — спиной, прочее — лицом
const wantView = p => (p.visor ? 'S' : (p.sit || 0) > 0.5 ? (p.sitBack ? 'N' : 'S') : (typeof p.face === 'string' && p.face.includes('N') ? 'N' : 'S'));
export function gaitOf(p) {
  if (!p.gait) p.gait = { phase: 0, amp: 0, hem: 0, vx: 0, settle: 0, calm: 0, view: wantView(p), path: [], hold: 0, lx: null, ly: null, sitV: p.sit || 0, visorK: p.visor ? 1 : 0, trip: null, heavy: 0, feet: true, run: 0, glide: 0, red: false,
    lean: 0, ux: 0, uy: 0, push: 0 };
  return p.gait;
}
// путь между видами: из лица в спину и обратно — одним шагом, без боковых
export function turnPath(from, to) {
  return VIEWS.includes(from) && VIEWS.includes(to) && from !== to ? [to] : [];
}
// перенос, который не прыжок (шов петли ленты, main.js): точка отсчёта едет вместе с фигурой
export function shiftGait(p, dx, dy) {
  const g = p.gait;
  if (g && g.lx !== null) { g.lx += dx; g.ly += dy; }
}

// раз в тик (ровный шаг 60 Гц), до движения: o — { stepping, surf, trip, reduced, air }
// air: 0 — под крышей и под землёй ветра мира нет (дом, сцена, изнанка): пола не треплется, наклон — только свой
const CALM = { x: 0, y: 0, s: 0 };
export function stepGait(p, o = {}) {
  const g = gaitOf(p);
  const x = p.x, y = p.y;
  let d = 0, mx = 0, my = 0;
  if (g.lx !== null) { mx = x - g.lx; my = y - g.ly; d = Math.hypot(mx, my); }
  const jump = !(d <= TELEPORT);                                   // и NaN — тоже перенос
  g.lx = x; g.ly = y;
  const red = !!o.reduced;
  g.red = red;
  if (jump) {                                                      // перенос: новое место — новое состояние
    d = 0; g.amp = 0; g.hem = 0; g.settle = 0; g.calm = 0; g.lean = 0; g.push = 0;
    g.view = wantView(p); g.path = []; g.sitV = p.sit || 0; g.visorK = p.visor ? 1 : 0;
  }
  const w = o.air === 0 ? CALM : wind.at(x + 6, y + 12);
  g.heavy = HEAVY[o.surf] ? 1 : 0;
  g.feet = !SUNK[o.surf];
  // шаг: по пути; без руля по льду — скольжение
  const stepping = !!o.stepping && d > 0.05;
  g.glide += ((!o.stepping && d > 0.3 ? 1 : 0) - g.glide) * 0.2;
  if (stepping) {
    const L = (36 + 10 * d) * (o.surf === 'ice' ? 0.75 : 1) * (1 + STRIDE * WADE);
    g.phase += d / L;
    g.amp = Math.min(1, g.amp + 0.15);
    g.run += ((d > 3.2 ? 1 : 0) - g.run) * 0.1;
    g.settle = 0;
    // куда идёт — по пройденному; наваливается в ход; встречный ветер мира наклоняет глубже
    g.ux += (mx / d - g.ux) * 0.3; g.uy += (my / d - g.uy) * 0.3;
    g.lean = Math.min(1, g.lean + 0.17);
    const head = Math.max(0, Math.min(1, -(w.x * g.ux + w.y * g.uy) / HEAD_WIND));
    g.push += (head - g.push) * 0.04;
  } else {
    // дошагать до опоры: пока шаг не дошагнут, он не гаснет; на опоре — вес оседает
    const fr = g.phase - Math.floor(g.phase);
    if (g.amp > 0.05 && fr > 0.02) g.phase = fr > 0.94 ? Math.ceil(g.phase) : g.phase + 0.06;
    else {
      if (g.amp > 0.05) g.settle = 1;
      g.amp = Math.max(0, g.amp - 0.08);
    }
    g.run *= 0.9;
    g.settle = Math.max(0, g.settle - 0.04);
    g.lean = Math.max(0, g.lean - 0.0625);                          // выпрямляется не сразу
    g.push *= 0.94;
  }
  if (red) { g.lean = 0; g.push = 0; }
  g.calm = g.amp === 0 && g.settle === 0 && !stepping ? g.calm + 1 : 0;
  // подол: тянется к «ветер − ход», при торможении по инерции уходит вперёд; первым порядком
  const vx = p.vx || 0, ax = vx - g.vx;
  g.vx = vx;
  const target = Math.max(-3, Math.min(3, w.x * 2.4 - vx * 0.7 - ax * 5));
  g.hem += (target - g.hem) * (red ? 1 : 0.2);
  if (!(Math.abs(g.hem) < 10)) g.hem = 0;
  // оборот: видимая сторона догоняет сторону в игре
  const want = wantView(p);
  if (red) { g.view = want; g.path = []; }
  else {
    const tail = g.path.length ? g.path[g.path.length - 1] : g.view;
    if (tail !== want) { g.path = turnPath(g.view, want); g.hold = 0; }
    if (g.path.length && ++g.hold >= TURN_LAST) { g.view = g.path.shift(); g.hold = 0; }
  }
  // сесть — когда уже лицом к зрителю (или спиной, если садится к залу), за ~18 тиков; встать — за ~12
  const s = p.sit || 0;
  if (red) g.sitV = s;
  else if (s > g.sitV) { if (g.view === (p.sitBack ? 'N' : 'S')) g.sitV = Math.min(s, g.sitV + 0.06); }
  else g.sitV = Math.max(s, g.sitV - 0.085);
  // ладонь козырьком: поднимается, когда обернулся к зрителю, за восемь тиков; опускается сразу же
  const up = p.visor && g.view === 'S';
  g.visorK = red ? (up ? 1 : 0) : Math.max(0, Math.min(1, g.visorK + (up ? 0.125 : -0.125)));
  g.trip = o.trip || null;
  return g;
}
