// ═══════════════════════════════════════
// W ЕЩЁ РАЗ — за огнём, незадолго до падения. Слово автора 28.11: «пусть он бегает вокруг … по траектории как собачка и резко
// останавливается, а игрок падает в брейнрот». Прежняя игра — src/world/edgeJester.js; здесь он бегает в объёме, вокруг глаза.
//   вышел навстречу издали, пронёсся рядом, за спину — и перед глаза; лицом к тебе, спиной вперёд — сказал своё («Ещё кружок. / Не
//   оглядывайся.») — и правда ещё кружок; у самого края забежал вперёд. Упал — он стоит. Отпустило — убежал наружу.
// Где бежит, считается от глаза: фигуры (кружок, петля впереди; вместе — восьмёрка) идущий несёт с собой, поэтому и шагом, и бегом
// путь перед глазами один и тот же. Земли он держится своим ходом: фаза шага (ph) идёт с землёй, стопы не едут.
// Мир: X — к востоку, Z — к югу; yaw взгляда 0 — на юг, растёт к западу (направо). Чистый модуль: случай — из своего зерна.
// Фигура — models.js (buildW, sim.run), сцена — main.js.
// ═══════════════════════════════════════
export const STRIDE = 91.25;                                 // единиц земли на круг фазы (два шага) при полной силе бега
export const strideAt = k => STRIDE * Math.max(0.22, Math.min(1, k));                    // слабее бег — короче шаг, а не реже
// числа: распад — когда выходит, уходит, может прийти снова, когда край уже рядом; единицы и секунды
export const EW = { MEET: 62, LEAVE: 45, AGAIN: 30, LAST: 95, LEFT: 70, FROM: 150, GONE: 300, NEAR: 26, SAY_AT: 0.8, TALK: 2.8, TALK_D: 74, END_D: 64, TURN: 1.6 };   // TALK_D, END_D — с такой дали из-под песка (глаз ≈13) видно корону и остаётся место строке

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SOFT = 34;                                          // ближе этого его уводит в сторону; ближе NEAR + 1 не бывает
const FULL = 105;                                         // с такой скорости бег — в полную силу

export const makeEdgeW = (seed = 1) => ({ on: false, met: false, said: false, mode: 'off', t: 0, x: 0, z: 0, wx: 0, wz: 0, vx: 0, vz: 0, yaw: 0, run: 1, ph: 0, sg: 1, stop: 0, lean: 0, c: 0, g: 0, rest: 0, talk: -1, fig: null, side: 1, laps: 0, ex: null, ez: 0, ey: 0, acc: 0, mv: [0, 0, 0, 0], now: null, rnd: (seed * 2654435761) >>> 0 });
function rnd(st) { st.rnd = (st.rnd + 0x6D2B79F5) >>> 0; let t = st.rnd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ── фигуры: точка на доле u, [вправо, вперёд] от глаза. Обе начинаются и кончаются перед глазами, ходом вбок (side), поэтому
// сцепляются в любом порядке: кружок за кружком, кружок и петля впереди — восьмёрка ──
function figPt(f, u) {
  const a = u * TAU;
  if (f.kind === 'lap') {                                 // кружок вокруг идущего: спереди — за спину — и снова вперёд
    const r = f.R + (f.r0 - f.R) * (1 - smooth(u / 0.22)) + (f.r1 - f.R) * smooth((u - 0.78) / 0.22);
    return [f.side * r * Math.sin(a), r * Math.cos(a) + (f.fwd || 0) * Math.max(0, Math.cos(a))];
  }
  // петля впереди: забежал вперёд и вернулся; back — вернулся той же стороной и пойдёт обратно
  const x = f.side * f.ax * Math.sin(a) * (f.back && u > 0.5 ? -1 : 1);
  return [x, mix(f.r0, f.r1, u) + f.b * (1 - Math.cos(a))];
}
function nextFig(st, calm, still) {
  const last = st.fig ? st.fig.kind : 'loop', r0 = st.fig ? st.fig.r1 : 52, a = rnd(st), b = rnd(st), c = rnd(st);
  if (st.fig && st.fig.back) st.side = -st.side;
  // спокойный ход — без восьмёрок: одни кружки, вытянутые вперёд; стоящему — тоже кружки, шире
  const lap = calm || still || (last === 'loop' ? a > 0.3 : a > 0.8);
  st.fig = lap ? { kind: 'lap', side: st.side, u: 0, r0, R: 47 + 13 * b, r1: 50 + 8 * c, fwd: calm ? 34 : still ? 14 : 0 }
    : { kind: 'loop', side: st.side, u: 0, r0, r1: 50 + 8 * c, ax: 22 + 12 * b, b: (mix(80, 100, c) - r0) / 2, look: b > 0.45, back: b > 0.72 };
}

// один шаг в h секунд; I — что вокруг: глаз и его скорость, взгляд, распад, сколько осталось, куда наружу
function tick(st, h, I) {
  const pace = I.calm ? 0.5 : 1;
  st.t += h;
  { const k = 1 - Math.exp(-h / (st.mode === 'talk' || st.mode === 'front' ? 0.09 : 0.2)); st.vx += (I.vx - st.vx) * k; st.vz += (I.vz - st.vz) * k; }   // ход идущего, сглаженный: с ним бежит и W; лицом к нему — держится плотнее
  st.rest = clamp(st.rest + (Math.hypot(st.vx, st.vz) < 9 ? h : -4 * h), 0, 2);
  const still = st.rest > 0.8, quiet = smooth((st.rest - 0.8) / 1.2);
  st.c = wrap(st.c + clamp(wrap(I.yaw - st.c) * (1 - Math.exp(-h / 0.4)), -1.1 * h, 1.1 * h));                            // фигуры поворачиваются за взглядом не спеша
  const dg = clamp(wrap(I.yaw - st.g), -EW.TURN * h, EW.TURN * h); st.g = wrap(st.g + dg);                                  // а тот, кто говорит, держится взгляда
  let qx = st.x - I.ex, qz = st.z - I.ez, d = Math.hypot(qx, qz) || 1e-6;
  const B = Math.atan2(-qx, qz), fi = wrap(B - I.yaw), vOut = st.vx * I.ux + st.vz * I.uz, eta = vOut > 8 ? I.left / vOut : Infinity;   // eta — секунд до падения, если идти как идёт
  const last = I.left < EW.LEFT || I.level >= EW.LAST;

  // ── чем занят ──
  if (st.mode !== 'out' && I.level < EW.LEAVE) { st.mode = 'out'; st.fig = null; }
  if (st.mode === 'run' || st.mode === 'in') {
    // край близко, а кружок не добежал — прибавляет, сколько нужно; не успеть и вдвое быстрее — сразу вперёд
    const f = st.fig, rem = f.kind === 'lap' ? (1 - f.u) * TAU * f.R : 0;
    if (rem && (last || f.hurry)) f.hurry = clamp(rem / (135 * Math.max(0.3, eta - 0.6)), 1, 2);
    if (!st.said && f.kind === 'lap' && f.u > 0.7) st.mode = 'talk';
    else if (last && (still || !rem || eta < rem / 270 + 0.55)) st.mode = 'front';
    else if (f.u >= 1) { if (last || eta < 2.4) st.mode = 'front'; else { st.mode = 'run'; nextFig(st, I.calm, still); } }
  } else if (st.mode === 'talk' && st.talk >= EW.TALK) {
    st.talk = -1; st.laps = 1;
    if (last || eta < 1.8) st.mode = 'front';                                                                             // на кружок уже нет времени
    else { st.mode = 'run'; st.fig = null; st.side = rnd(st) < 0.5 ? -1 : 1; nextFig(st, I.calm, still); st.fig = { kind: 'lap', side: st.side, u: 0, r0: EW.TALK_D, R: 46 + 6 * rnd(st), r1: 52, fwd: 0, hurry: 1 }; }
  } else if (st.mode === 'front' && !last && eta > 3.2) { st.mode = 'run'; st.fig = { kind: 'loop', side: fi > 0 ? 1 : -1, u: 0, r0: 50, r1: 52, ax: 26, b: 20 }; }

  // ── куда ──
  let face = false, say = false;
  if (st.mode === 'in' || st.mode === 'run') {
    const f = st.fig, wide = 1 + 0.42 * quiet, cs = Math.cos(st.c), sn = Math.sin(st.c), at = u => { const p = figPt(f, u), x = p[0] * wide, z = p[1] * wide; return [-sn * z - cs * x, cs * z - sn * x]; };
    let p = at(f.u); while (f.u < 1 && Math.hypot(p[0] - qx, p[1] - qz) < 20) { f.u = Math.min(1, f.u + 0.004); p = at(f.u); }      // точка бежит впереди него по фигуре
    const front = smooth((1.75 - Math.abs(fi)) / 0.9), wob = 1 + 0.12 * Math.sin(st.t * 0.83 + 1.7 * st.laps);
    let v = mix(mix(165, 86, quiet), mix(98, 58, quiet), front) * wob * (f.hurry || 1);                                   // за спиной — быстрее, перед глазами — медленнее
    if (st.mode === 'in') { v = 195; if (qz * cs - qx * sn > 78) p = [-sn * 66 - cs * f.side * 7 , cs * 66 - sn * f.side * 7]; }   // прямо на тебя — и в последний миг вбок
    if (f.look && f.u > 0.4 && f.u < 0.66) { v *= 0.5; face = true; }                                                     // забежал вперёд — оглянулся
    v *= I.calm ? mix(0.62, 0.41, front) : 1;
    const u0 = Math.hypot(st.wx, st.wz) || 1e-6, a0 = Math.atan2(st.wx, st.wz), a1 = Math.atan2(p[0] - qx, p[1] - qz), u1 = u0 + (v - u0) * (1 - Math.exp(-h / 0.2)), tw = u1 / 14;
    if (u0 < 45) { const k = 1 - Math.exp(-h / 0.13); st.wx += (Math.sin(a1) * v - st.wx) * k; st.wz += (Math.cos(a1) * v - st.wz) * k; }     // с места — сразу туда, куда надо
    else { const a = a0 + clamp(wrap(a1 - a0) * Math.min(1, 10 * h), -tw * h, tw * h); st.wx = Math.sin(a) * u1; st.wz = Math.cos(a) * u1; }
  } else if (st.mode === 'talk' || st.mode === 'front') {
    const end = st.mode === 'front', D = mix(EW.END_D, EW.TALK_D, smooth((I.left - Math.max(8, vOut * 0.24)) / Math.max(24, vOut * 0.6))), bt = st.g + (end ? 0.3 * quiet * Math.sin(st.t * 1.4) : 0.06 * Math.sin(st.t * 1.9)), gap = wrap(B - bt);
    const V = pace * (end && eta < 9 ? clamp((Math.abs(gap) * 44 + 20) / Math.max(0.2, eta - 0.35), 150, 270) : 185);
    let tx, tz;
    if (Math.abs(gap) > 0.7) {                                                                                            // сбоку или за спиной — обегает, а не сквозь
      let sd = gap > 0 ? -1 : 1; const go = -(st.wx * Math.cos(B) + st.wz * Math.sin(B));                               // разогнался вокруг — бежит, как бежал: go > 0 — направо
      if (Math.abs(gap) > 1.6 && Math.abs(go) > 40) sd = go > 0 ? 1 : -1;
      const b = B + sd * 0.55, r = clamp(mix(D, d, 0.6), 38, 62); tx = -Math.sin(b) * r - qx; tz = Math.cos(b) * r - qz; const l = Math.hypot(tx, tz) || 1; tx *= V / l; tz *= V / l;
    } else { tx = -Math.sin(bt) * D - qx; tz = Math.cos(bt) * D - qz; const l = Math.hypot(tx, tz) || 1e-6, v = Math.min(V, 6.5 * l), tn = D * dg / h; tx = tx * v / l - Math.cos(bt) * tn; tz = tz * v / l - Math.sin(bt) * tn; face = l < 60 || d > 90; }
    const k = 1 - Math.exp(-h / 0.075); st.wx += (tx - st.wx) * k; st.wz += (tz - st.wz) * k;
    if (st.talk >= 0) st.talk += h;
    else if (!st.said && st.t >= EW.SAY_AT + 0.02 && Math.abs(fi) < 0.17 && Math.abs(d - D) < 5 && Math.abs(wrap(Math.atan2(-qx, -qz) - st.yaw)) < 0.5) { st.said = say = true; st.talk = 0; }   // перед глазами, лицом к тебе — говорит
  } else {                                                                                                                // отпустило — наружу; идущий на дороге — обегает
    const al = qx * I.ux + qz * I.uz, si = qx * -I.uz + qz * I.ux, V = 175 * pace; let tx = I.ux, tz = I.uz;
    if (al < 20 && Math.abs(si) < 46) { const s = si < 0 ? -1 : 1, px = -I.uz * s * 52 + I.ux * 24 - qx, pz = I.ux * s * 52 + I.uz * 24 - qz, l = Math.hypot(px, pz) || 1; tx = px / l; tz = pz / l; }
    const k = 1 - Math.exp(-h / 0.16); st.wx += (tx * V - st.wx) * k; st.wz += (tz * V - st.wz) * k; st.vx *= 1 - k; st.vz *= 1 - k;
  }

  // ── ход ──
  const x1 = st.x, z1 = st.z, p1 = st.ph, gx = st.wx + st.vx, gz = st.wz + st.vz, v = Math.hypot(gx, gz);
  st.x += gx * h; st.z += gz * h; qx = st.x - I.ex; qz = st.z - I.ez; d = Math.hypot(qx, qz) || 1e-6;
  if (d < SOFT) { const n = Math.max(EW.NEAR + 1, d + (SOFT - d) * (1 - Math.exp(-9 * h))); st.x = I.ex + qx / d * n; st.z = I.ez + qz / d * n; d = n; }
  const want = face ? Math.atan2(-qx, -qz) : v > 14 ? Math.atan2(gx, gz) : st.yaw, dy = clamp(wrap(want - st.yaw) * Math.min(1, 13 * h), -11 * h, 11 * h); st.yaw = wrap(st.yaw + dy);
  // сила бега и фаза: по земле. Лицом туда, откуда бежит, — фаза идёт назад; на месте — перебирает ногами
  const fw = gx * Math.sin(st.yaw) + gz * Math.cos(st.yaw); if (Math.abs(fw) > Math.max(6, v * 0.25)) st.sg = fw > 0 ? 1 : -1;
  st.run += (clamp(v / FULL, 0.3, 1) - st.run) * (1 - Math.exp(-h / 0.12));
  st.ph += st.sg * TAU * clamp(v / strideAt(st.run), 1.05 * pace, 2.3) * h;
  st.lean += (clamp(-(dy / h) * v / 245 * 0.32, -0.22, 0.22) * (face ? 0.3 : 1) - st.lean) * (1 - Math.exp(-h / 0.12));   // в повороте кренится внутрь
  st.mv = [(st.x - x1) / h, (st.z - z1) / h, dy / h, (st.ph - p1) / h];
  if (st.mode === 'out' && d > EW.GONE) { st.on = false; st.met = false; st.mode = 'off'; return 'gone'; }   // постоял — отпустило, и он убежал; пойдёшь дальше — вернётся: падают при нём (слово автора 28.11)
  return say ? 'say' : null;
}

// вышел: спереди-снаружи, издали. Смотрят наружу — виден сразу; спиной к краю — догоняет со спины
function meet(st, I) {
  const to = Math.atan2(-I.ux, I.uz), off = wrap(to - I.yaw), b = Math.abs(off) < 1.3 ? I.yaw + clamp(off, -0.16, 0.16) + (rnd(st) - 0.5) * 0.16 : to;
  st.on = true; st.met = true; st.talk = -1; st.t = 0; st.acc = 0; st.mv = [0, 0, 0, 0]; st.stop = 0; st.laps = 0; st.c = b; st.g = I.yaw; st.vx = I.vx; st.vz = I.vz;
  st.x = I.ex - Math.sin(b) * EW.FROM; st.z = I.ez + Math.cos(b) * EW.FROM; st.wx = Math.sin(b) * 180; st.wz = -Math.cos(b) * 180; st.yaw = Math.atan2(st.wx, st.wz); st.run = 1; st.sg = 1; st.lean = 0;
  st.side = rnd(st) < 0.5 ? -1 : 1;
  const vOut = I.vx * I.ux + I.vz * I.uz, eta = vOut > 8 ? I.left / vOut : Infinity;
  if (eta < 3.4) { st.mode = 'talk'; st.fig = null; }                                                                     // бегут к краю — сразу перед глаза
  else { st.mode = 'in'; st.fig = { kind: 'lap', side: st.side, u: 0.2, r0: 40, R: 40, r1: 52, fwd: 0 }; }                // проносится рядом — и за спину
}

// шаг: dt — секунд; level — распад 0…100; left — единиц до падения; eye — глаз [X, Z]; yaw — взгляд; out — куда наружу; frozen — падение
// началось; calm — «меньше движения». Отдаёт { on, x, z, yaw — лицом, run, ph, stop, say — раз за спуск, gone, lean — крен в повороте }.
// Счёт идёт ровными шагами H, глаз между кадрами — по прямой; что осталось от кадра (acc), доводится по ходу: путь один при любой частоте
const H = 1 / 60;
export function edgeWStep(st, { dt, level, left, eye, yaw, out = [0, 1], frozen = false, calm = false }) {
  let say = false, gone = false;
  if (st.ex === null) { st.ex = eye[0]; st.ez = eye[1]; st.ey = yaw; }
  if (frozen) { if (st.on) { st.stop = 1; st.lean = 0; const o = st.now; if (o) { st.x = o.x; st.z = o.z; st.yaw = o.yaw; st.ph = o.ph; } st.acc = 0; } }
  else {
    let dx = eye[0] - st.ex, dz = eye[1] - st.ez;
    if (Math.hypot(dx, dz) > 40 + 400 * dt) { st.x += dx; st.z += dz; st.ex = eye[0]; st.ez = eye[1]; dx = dz = 0; }       // мир пересобрался вокруг идущего: начало отсчёта другое, а он рядом, где был
    if (level < EW.AGAIN && !st.on) { st.met = false; st.said = false; }                                                   // новый спуск — скажет снова; в том же — вернулся молча
    if (dt > 0) {
      const x0 = st.ex, z0 = st.ez, y0 = st.ey, dy = wrap(yaw - y0), I = { ex: x0, ez: z0, vx: dx / dt, vz: dz / dt, yaw: y0, level, left, ux: out[0], uz: out[1], calm };
      if (!st.on && !st.met && level >= EW.MEET) meet(st, I);
      if (st.on) {
        const a0 = st.acc, n = Math.floor((a0 + dt) / H + 1e-6);
        for (let k = 1; k <= n && st.on; k++) { const u = clamp((k * H - a0) / dt, 0, 1); I.ex = x0 + dx * u; I.ez = z0 + dz * u; I.yaw = y0 + dy * u; const r = tick(st, H, I); if (r === 'say') say = true; if (r === 'gone') gone = true; }
        st.acc = Math.max(0, a0 + dt - n * H);
      }
      st.ex = eye[0]; st.ez = eye[1]; st.ey = yaw;
    }
  }
  const a = st.acc, m = st.mv, o = { x: st.x + m[0] * a, z: st.z + m[1] * a, yaw: st.yaw + m[2] * a, ph: st.ph + m[3] * a };
  if (!frozen && st.on) { const qx = o.x - eye[0], qz = o.z - eye[1], d = Math.hypot(qx, qz) || 1e-6; if (d < EW.NEAR + 0.5) { o.x = eye[0] + qx / d * (EW.NEAR + 0.5); o.z = eye[1] + qz / d * (EW.NEAR + 0.5); } }
  st.now = o;
  return { on: st.on, ...o, run: st.run, stop: st.stop, say, gone, lean: st.lean };
}
