// ═══════════════════════════════════════
// W — фигура объёмом: руки и каскад, нож на пальце, посадка у огня, бег у края, всё, что на нём висит, и он сам.
// ═══════════════════════════════════════
import { Chain, outOfEllipse } from './phys.js';
import { STRIDE } from './edgew.js';
import { JUGGLE } from '../src/sprites/npcs/jester.js';
import { C, Mesh, spline, framesOf } from './mesh.js';
import { hh, TAU, BONE, BONE_D, NIGHT, DARK, RED, RED_S, WOOD, STEEL, STEEL_D, IRON, T, spot, disc, bone } from './inks.js';

// По рисунку игры (sprites/npcs/jester.js) и по двум гравюрам-референсам автора (references/шут, гравюра — …):
// на капюшоне — старая корона, из-под неё два хвоста колпака с бубенцами; белое лицо (глазницы, крест в левой,
// красные губы — улыбка как форма), ворот зубцами с бубенцами на нитках, гладкий камзол, рваный подол, от локтей —
// ленты рукавов, трико без узора (серая нога и чёрная), башмаки с загнутыми носами, хвост с лезвием, кисти с
// пальцами; оружие каскада — формой. Нимба и карт у ног нет (слово автора 11.12). Всё, что висит, — на цепочках
// (phys.js): отстаёт от тела, качается и докачивается.
// ── РУКИ И КАСКАД (слово автора 11.12: «проработай механику рук шуту») ──
// Счёт каскада — как в игре (sprites/npcs/jester.js JUGGLE): вещь летит FLY шагов, в руке лежит HOLD, руки
// в противофазе, бросок — у пояса ближе к середине, ловля — снаружи и чуть выше. Но механика — настоящая:
//  · вещь летит одной тяжестью (G — такая, что вершина дуги HIGH над хордой, как в игре) и вертится ровно:
//    вокруг своей середины, а не вокруг рукояти; вышла из руки рукоятью — рукоятью и легла в другую;
//  · кисть ловит, подаваясь под вещь (GIVE — доля её скорости), несёт её ковшом вниз и к середине, замахивается
//    и разгоняет к броску (WHIP — доля скорости броска; остальное добирает кистевой поворот); пустая — уходит
//    вслед за броском и идёт наружу, навстречу следующей. Путь кисти — гладкий: скорость нигде не рвётся;
//  · хват: пальцы смыкаются на рукояти за три шага после ловли и раскрываются у самого броска;
//  · рука — две кости постоянной длины: локоть находится по плечу и кисти (elbowOf), смотрит наружу-вниз-назад.
// Оси — фигуры: x вправо от середины камзола, y вверх от земли, z к смотрящему; d — рука (−1 левая, +1 правая).
const { FLY, HOLD, S: THROW, HIGH, KINDS } = JUGGLE;
const herm = (p0, v0, p1, v1, h, u) => { const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * h, c = -2 * u3 + 3 * u2, e = (u3 - u2) * h; return p0.map((_, k) => a * p0[k] + b * v0[k] + c * p1[k] + e * v1[k]); };
export const JUG = (() => {
  const S = THROW, CYC = 2 * S, CATCH = CYC - HOLD, CARRY = 17, G = 8 * HIGH / (FLY * FLY), GRIP = 2.3;
  // кисти работают перед собой, на высоте пояса, локти согнуты: бросок — ближе к середине, ловля — снаружи и чуть выше,
  // низ ковша — между ними, после броска кисть уходит вверх. Вещи идут в ладони от лица: мимо него, не сквозь
  const TH = d => [d * 6.0, 22.6, 7.6], CA = d => [d * 10.8, 24.2, 7.3], LO = d => [d * 8.8, 21.3, 7.5], FO = d => [d * 7.0, 25.8, 7.6];
  const AT = d => Math.PI / 2 - 0.12 * d, AC = d => Math.PI / 2 - 0.42 * d, AL = d => Math.PI / 2 - 0.62 * d;                              // куда смотрит остриё: при броске, при ловле, в замахе
  const u = a => [Math.cos(a), Math.sin(a), 0];
  const mid = (p, a) => { const q = u(a); return [p[0] + q[0] * GRIP, p[1] + q[1] * GRIP, p[2]]; };                                         // середина вещи по хвату и углу
  const PT = d => mid(TH(d), AT(d)), PC = d => mid(CA(d), AC(d));
  const v0 = d => { const a = PT(d), b = PC(-d); return [(b[0] - a[0]) / FLY, (b[1] - a[1]) / FLY + G * FLY / 2, (b[2] - a[2]) / FLY]; };   // скорость броска рукой d
  const v1 = d => { const v = v0(-d); return [v[0], v[1] - G * FLY, v[2]]; };                                                              // скорость вещи, прилетающей в руку d
  const spin = d => (AC(-d) + d * TAU - AT(d)) / FLY;                                                                                      // вращение вещи, брошенной рукой d: один оборот по ходу
  return { S, CYC, CATCH, CARRY, G, GRIP, TH, CA, LO, FO, AT, AC, AL, PT, PC, v0, v1, spin, u, mid, GIVE: 0.42, WHIP: 0.5, L1: 8.7, L2: 8.4, SHO: d => [d * 4.9, 30.0, 1.0], POLE: d => [0.5 * d, -0.6, -0.62] };
})();
// кисть руки d на шаге time: где хват (точка на рукояти), куда смотрит остриё, насколько сжата, держит ли
export function jugHand(d, time) {
  const J = JUG, off = d < 0 ? 0 : J.S, ph = ((time - off) % J.CYC + J.CYC) % J.CYC;
  const vT = J.v0(d).map(v => v * J.WHIP), vC = J.v1(d).map(v => v * J.GIVE);
  const K = [[0, J.TH(d), vT], [7, J.FO(d), [d * 0.5, 0.05, -0.02]], [J.CATCH, J.CA(d), vC], [J.CATCH + J.CARRY, J.LO(d), [-d * 0.22, 0.05, 0]], [J.CYC, J.TH(d), vT]];
  let k = 0; while (k < K.length - 2 && ph >= K[k + 1][0]) k++;
  const h = K[k + 1][0] - K[k][0], pos = herm(K[k][1], K[k][2], K[k + 1][1], K[k + 1][2], h, (ph - K[k][0]) / h), hold = ph >= J.CATCH;
  let ang, curl;
  if (!hold) { const e = ph / J.CATCH; ang = J.AT(d) + (J.AC(d) - J.AT(d)) * e * e * (3 - 2 * e); curl = Math.max(0.12, 0.4 - ph * 0.14) + Math.max(0, ph - (J.CATCH - 4)) / 4 * 0.23; }
  else {
    const c1 = J.CATCH + J.CARRY;
    ang = ph < c1 ? herm([J.AC(d)], [J.spin(-d) * 0.4], [J.AL(d)], [0], J.CARRY, (ph - J.CATCH) / J.CARRY)[0] : herm([J.AL(d)], [0], [J.AT(d)], [J.spin(d) * 0.5], J.CYC - c1, (ph - c1) / (J.CYC - c1))[0];
    curl = Math.min(1, 0.35 + (ph - J.CATCH) / 3) * (ph > J.CYC - 2 ? 0.4 + (J.CYC - ph) / 2 * 0.6 : 1);
  }
  return { pos, ang, curl, hold, ph };
}
// вещь i (0…2) на шаге time: где хват на её рукояти, куда смотрит остриё, в чьей руке (0 — летит), кем брошена
export function jugThing(i, time) {
  const J = JUG, k0 = Math.floor(time / J.S), k = k0 - (((k0 - i) % 3) + 3) % 3, dt = time - k * J.S, a = (k & 1) === 0 ? -1 : 1;
  if (dt < FLY) {
    const p = J.PT(a), v = J.v0(a), ang = J.AT(a) + J.spin(a) * dt, q = J.u(ang), c = [p[0] + v[0] * dt, p[1] + v[1] * dt - J.G * dt * dt / 2, p[2] + v[2] * dt];
    return { pos: [c[0] - q[0] * J.GRIP, c[1] - q[1] * J.GRIP, c[2]], mid: c, ang, in: 0, k, from: a, dt };
  }
  const h = jugHand(-a, time);
  return { pos: h.pos, mid: J.mid(h.pos, h.ang), ang: h.ang, in: -a, k, from: a, dt };
}
// ── остановка и пуск: каскад можно остановить и пустить снова (ради другого занятия — см. ниже) ──
// st = { stop, start, … }: stop — шаг, после которого бросков нет; start — шаг, с которого каскад идёт как шёл.
// Останавливается на шаге цикла REST_PH: правая донесла вещь до низа ковша, левая идёт ловить. Что летело — долетает:
// одна вещь ложится в левую, другая — в правую, к той, что там уже есть (две в одном кулаке). Потом руки опускаются
// (остриями вниз). Пуск — через целое число шестёрок бросков: тогда вещи в тех же руках, и та, что по счёту «летит»,
// просто лежит в своей руке до шага, когда она прилетела бы; правая бросает одну из двух — так каскад и начинают.
const REST_PH = 12, REST_DOWN = 50, REST_BLEND = 45, smooth01 = x => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export const jugStopAt = tk => Math.ceil((tk - REST_PH) / JUG.CYC) * JUG.CYC + REST_PH;
export const jugStartAt = (stop, tk) => stop + 6 * JUG.S * Math.max(1, Math.ceil((tk - stop) / (6 * JUG.S)));
const REST = { pos: d => [d * 8.2, 14.6, 2.4], ang: d => Math.PI / 2 - d * (Math.PI + 0.15) };            // руки вдоль тела, острия вниз
// насколько руки W сейчас опущены (0 — каскад, 1 — стоит с оружием в опущенных руках)
export function restOf(st, tk) {
  if (!st || st.stop === null || st.stop === undefined || tk < st.stop) return 0;
  const down = smooth01((tk - (st.stop + REST_DOWN)) / REST_BLEND);
  return st.start === null || st.start === undefined ? down : down * (1 - smooth01((tk - (st.start - REST_BLEND)) / REST_BLEND));
}
// кисть с учётом остановки: то же, что jugHand, плюс rest — насколько опущена
function restHand(d, tk, st) {
  const J = JUG, steady = jugHand(d, tk);
  if (!st || st.stop === null || st.stop === undefined || tk < st.stop || (st.start !== null && st.start !== undefined && tk >= st.start)) {
    const k = st && st.start !== null && st.start !== undefined && tk >= st.start ? 1 - smooth01((tk - st.start) / 12) : 0;     // пустили — кулак раскрывается к своему счёту за двенадцать шагов, а не разом
    return { ...steady, curl: steady.curl + (Math.max(steady.curl, 0.9) - steady.curl) * k, rest: 0 };
  }
  const t = tk - st.stop, lo = { pos: J.LO(d), ang: J.AL(d), curl: 1, hold: true };
  let base;
  if (d < 0) base = t <= J.CATCH + J.CARRY - REST_PH ? steady : lo;                                        // левая: ловит как ловила, доносит до низа ковша и ждёт
  else if (t <= 33) { const u = t / 33; base = { pos: herm(J.LO(1), [-0.22, 0.05, 0], J.CA(1), J.v1(1).map(v => v * J.GIVE), 33, u), ang: J.AL(1) + (J.AC(1) - J.AL(1)) * smooth01(u), curl: 1, hold: true }; }   // правая: с вещью — навстречу второй
  else if (t <= 33 + J.CARRY) base = jugHand(1, J.S + J.CATCH + (t - 33));                                 // подхват ковшом — как всегда
  else base = lo;
  const r = restOf(st, tk), toSteady = st.start !== null && st.start !== undefined ? smooth01((tk - (st.start - REST_BLEND)) / REST_BLEND) : 0;
  const down = smooth01((tk - (st.stop + REST_DOWN)) / REST_BLEND), mix = (a, b2, w) => a + (b2 - a) * w, rp = REST.pos(d);
  let pos = base.pos.map((v, k) => mix(v, rp[k], down)), ang = mix(base.ang, REST.ang(d), down), curl = mix(base.curl, 1, down);
  if (toSteady > 0) { pos = pos.map((v, k) => mix(v, steady.pos[k], toSteady)); ang = mix(ang, steady.ang, toSteady); curl = mix(curl, Math.max(steady.curl, 0.9), toSteady); }
  return { pos, ang, curl, hold: true, ph: steady.ph, rest: r };
}

// ── нож на пальце (слово автора 11.12: «иногда он может балансировать нож на пальце») ──
// Каскад останавливается на таком шаге, чтобы в левой руке (у неё одна вещь) оказался кинжал. Правая с двумя вещами
// опускается; левая поднимается перед грудью, указательный палец вверх — кинжал встаёт на него остриём, рукоятью кверху.
// Дальше — перевёрнутый маятник. Счёт точный для малого наклона: чтобы нож, качаясь как Σ A·sin(ωt), не падал, опора
// под ним должна идти как −L·Σ A·(1 + w²/ω²)·sin(ωt), где w² = g/L: рука всё время чуть дальше от середины, чем нож,
// и нож клонится к середине. Рука так и ходит под ножом — по двум осям, с разными частотами.
export const BAL = { HAND: -1, T: 45, HOLD: 600, HOME: [-7.4, 25.6, 8.4], L: 12, W: 0.085, LEN: 7.4, TIP: [0.63, 4.2],
  X: [[0.113, 0.05, 0.3], [0.071, 0.058, 2.1], [0.043, 0.026, 4.0]], Z: [[0.097, 0.045, 1.9], [0.061, 0.05, 0.4], [0.039, 0.03, 5.2]] };   // [ω, A, фаза]
export function balance(u) {
  const axis = F => { let t = 0, h = 0; for (const [w, A, ph] of F) { const sn = Math.sin(w * u + ph); t += A * sn; h -= BAL.L * A * (1 + BAL.W * BAL.W / (w * w)) * sn; } return [t, h]; };
  const [tx, hx] = axis(BAL.X), [tz, hz] = axis(BAL.Z);
  return { tilt: [tx, tz], hand: [hx, hz] };                    // наклон ножа (радианы, к +x и к +z) и уход руки от места
}
export const balOf = st => (st && st.bal ? smooth01(st.bal) : 0);

// ── у огня (слово автора 11.12: «w может подкинуть что-нибудь в костёр, сидит у него») ──
// Опускает руки — и садится, где стоял, лицом к огню: кулаки с оружием идут вниз вместе с телом, клинки входят в землю
// (PLANT_Y — на какой высоте остаётся хват), пальцы разжимаются, ладони ложатся на колени. Время от времени рука
// со стороны огня тянется к костям у бедра, берёт одну и бросает в огонь, не глядя («подкладывают по кости, не глядя:
// мерку помнит рука» — осмотр костра в игре). Встаёт в обратном порядке: ладони — на рукояти, тело вверх, каскад.
// st.sit и st.hands — доли (0…1, идут ровно, сглаживаются здесь); st.tossAt — шаг, с которого начался бросок;
// st.fire — где огонь в осях сидящей фигуры (туда летит кость)
const SIT_DROP = 15.0, SIT_T = 80, HANDS_T = 45, PLANT_Y = 6.4, KNEE = [3.9, 10.9, 5.2], TOSS_T = 540, TOSS_FIRST = 200, TOSS_LEN = 145, TOSS_GRAB = 40, TOSS_REL = 88, TOSS_FLY = 50, TOSS_G = 0.03;
export const SIT = { DROP: SIT_DROP, T: SIT_T, HANDS_T, PLANT_Y, KNEE, TOSS_T, TOSS_FIRST, TOSS_LEN, TOSS_GRAB, TOSS_REL, TOSS_FLY, HAND: -1, PILE: [-10.6, 0, 4.6], FACE: 0.35 };
export const sitOf = st => (st && st.sit ? smooth01(st.sit) : 0), handsOf = st => (st && st.hands ? smooth01(st.hands) : 0);
export const planted = st => !!st && st.sit >= 1 && st.hands > 0;                             // оружие стоит в земле, руки свободны
// рука, бросающая кость: u — шагов от начала броска; места — над землёй, в осях фигуры. Колено → кости → замах → бросок → колено
function tossHand(u, fire) {
  if (u < 0 || u >= TOSS_LEN) return null;
  const d = SIT.HAND, f = Math.hypot(fire[0], fire[2]) || 1, fx = fire[0] / f, fz = fire[2] / f;
  const knee = [d * KNEE[0], KNEE[1] + 1.4, KNEE[2] + 0.2], pile = [SIT.PILE[0], 2.2, SIT.PILE[2]], back = [-8.6 - fx * 3.0, 19.8, -0.6 - fz * 3.6], rel = [-6.6 + fx * 6.0, 18.4, 0.6 + fz * 6.0], thru = [-6.6 + fx * 7.4, 14.6, 0.6 + fz * 7.4];
  const K = [[0, knee], [TOSS_GRAB, pile], [75, back], [TOSS_REL, rel], [100, thru], [TOSS_LEN - 5, knee], [TOSS_LEN, knee]];
  let k = 0; while (k < K.length - 2 && u >= K[k + 1][0]) k++;
  const w = smooth01((u - K[k][0]) / (K[k + 1][0] - K[k][0])), pos = K[k][1].map((v, i) => v + (K[k + 1][1][i] - v) * w);
  const has = u >= TOSS_GRAB && u < TOSS_REL;
  return { pos, has, curl: has ? 1 : u < TOSS_GRAB ? 0.32 - 0.2 * smooth01(u / TOSS_GRAB) + 0.88 * smooth01((u - TOSS_GRAB + 6) / 6) : 0.15 + 0.17 * smooth01((u - TOSS_REL) / 40), ang: Math.PI / 2 - d * (1.35 - 0.9 * Math.sin(Math.min(1, u / TOSS_REL) * Math.PI)) };
}
// кость броска на шаге u: null — её не видно (лежит в куче или уже в огне); иначе где она и как повёрнута
export function tossBone(u, fire) {
  if (u < TOSS_GRAB || u >= TOSS_REL + TOSS_FLY) return null;
  if (u < TOSS_REL) { const h = tossHand(u, fire); return { pos: h.pos, ang: u * 0.05, fly: false }; }
  const t = u - TOSS_REL, a = tossHand(TOSS_REL, fire).pos, b = [fire[0], fire[1] + 7, fire[2]], q = t / TOSS_FLY;
  return { pos: [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + TOSS_G * t * (TOSS_FLY - t) / 2, a[2] + (b[2] - a[2]) * q], ang: TOSS_REL * 0.05 + t * 0.42, fly: true };
}

// кисть на шаге tk со всем сразу: каскад, остановка — и нож на пальце, и «сидит у огня».
// point — насколько указательный выставлен вверх (нож на нём), tilt — наклон ножа
export function wHand(d, tk, st) {
  const h = restHand(d, tk, st), s = sitOf(st), b = balOf(st), mix = (a, c, w) => a + (c - a) * w;
  if (b > 0 && d === BAL.HAND) {
    const q = balance(tk - st.balAt), home = [BAL.HOME[0] + q.hand[0] * b, BAL.HOME[1], BAL.HOME[2] + q.hand[1] * b];
    return { ...h, pos: h.pos.map((v, k) => mix(v, home[k], b)), curl: mix(h.curl, 1, b), hold: true, point: b, tilt: [q.tilt[0] * b, q.tilt[1] * b] };
  }
  if (s <= 0) return h;
  const by = -SIT_DROP * s, g = handsOf(st);
  let pos = [h.pos[0], Math.max(h.pos[1], PLANT_Y - by), h.pos[2]], ang = h.ang, curl = h.curl, hold = true, lap = 0;   // кулак — не ниже хвата воткнутого; lap — насколько ладонь лежит на колене
  if (st.hands > 0) {
    const knee = [d * KNEE[0], KNEE[1] + 1.4 - by, KNEE[2] + 0.2];
    pos = pos.map((v, k) => mix(v, knee[k], g)); ang = mix(ang, Math.PI / 2 - d * 1.35, g); curl = mix(1, 0.32, Math.min(1, g * 3)); hold = false; lap = g;
    const t = d === SIT.HAND && st.tossAt !== null && st.tossAt !== undefined && st.fire ? tossHand(tk - st.tossAt, st.fire) : null;
    if (t) { const u = tk - st.tossAt; pos = [t.pos[0], t.pos[1] - by, t.pos[2]]; ang = t.ang; curl = t.curl; lap = g * (1 - smooth01(u / 36) * (1 - smooth01((u - TOSS_LEN + 44) / 40))); }
  }
  return { ...h, pos, ang, curl, hold, lap };
}
// вещь с учётом остановки: { in — в чьей руке (0 — летит), mid, ang } — для летящей; для лежащей в руке — только in.
// kk — по какому броску считать, что это за вещь: пока она лежит с остановки, она та же, что была
export function wThing(i, tk, st) {
  const J = JUG, steady = jugThing(i, tk), has = v => v !== null && v !== undefined;
  if (!st || !has(st.stop) || tk < st.stop) return steady;
  const f = jugThing(i, st.stop);
  // после пуска: что по счёту брошено ещё до него — на самом деле не бросали: оно лежит в руке, куда «летит»
  if (has(st.start) && tk >= st.start) return steady.k * J.S < st.start ? { ...steady, in: steady.in === 0 ? -steady.from : steady.in, kk: f.k, first: f.in !== 0 } : steady;
  if (f.in !== 0) return { ...f, first: true };                                                              // была в руке — в ней и осталась
  const dt = tk - f.k * J.S;
  if (dt >= FLY) return { ...f, in: -f.from, first: false, since: dt - FLY };                                                 // долетела
  const p = J.PT(f.from), v = J.v0(f.from), ang = J.AT(f.from) + J.spin(f.from) * dt;
  return { ...f, in: 0, ang, mid: [p[0] + v[0] * dt, p[1] + v[1] * dt - J.G * dt * dt / 2, p[2] + v[2] * dt] };
}
// что это за вещь (в каскаде пять видов идут по кругу тройками — как в игре)
export function kindOf(i, th) {
  const nn = ((th.kk !== undefined ? th.kk : th.k) - i) / 3;
  return KINDS[(((Math.floor(nn / 6) * 3 + i) % KINDS.length) + KINDS.length) % KINDS.length];
}
// остановка, после которой в левой руке окажется кинжал (ищем среди ближайших; виды ходят кругом в пятнадцать остановок)
export function knifeStopAt(tk) {
  const s0 = jugStopAt(tk);
  for (let j = 0, s = s0; j < 15; j++, s += JUG.CYC) { const st = { stop: s, start: null }; for (let i = 0; i < 3; i++) { const th = wThing(i, s + REST_DOWN, st); if (th.in === BAL.HAND && kindOf(i, th) === 'кинжал') return s; } }
  return s0;
}

// ── распорядок ведёт W: mode(t) — чем он занят по своему ритму на шаге t (life.js wMode):
// 'каскад' | 'балансирует нож' | 'сидит у огня'. Всё идёт через остановку каскада и его пуск; начатое доводится до конца:
// нож стоит на пальце положенные десять секунд, бросок кости долетает. После пуска счёт снова чистый.
// Первый кадр и скачок шага мира: последние две с половиной минуты проживаются заново — W застают как есть.
const JUG_BACK = 80, DRIVE_LEAD = 9000;                  // после пуска что-то ещё «летит по счёту, а лежит в руке»; сколько проживать заново
export const W_MODES = ['каскад', 'балансирует нож', 'сидит у огня'];
function driveStep(st, want, tk, d) {
  const has = v => v !== null && v !== undefined;
  if (has(st.start) && tk > st.start + JUG_BACK) { st.stop = null; st.start = null; st.mode = 'каскад'; st.balAt = null; st.seated = null; st.tossAt = null; }
  if (has(st.start)) return;                                                          // пуск идёт — доиграет
  if (!has(st.stop)) {                                                                // каскад: пора ли остановиться
    if (want === 'сидит у огня') { st.stop = jugStopAt(tk); st.mode = want; }
    else if (want === 'балансирует нож') { st.stop = knifeStopAt(tk); st.mode = want; }
    return;
  }
  if (st.mode === 'балансирует нож') {
    if (tk < st.stop + REST_DOWN) return;                                             // ещё ловит
    if (!has(st.balAt)) st.balAt = tk;
    if (tk - st.balAt < BAL.HOLD) { st.bal = Math.min(1, st.bal + d / BAL.T); return; }
    if (st.bal > 0) { st.bal = Math.max(0, st.bal - d / BAL.T); return; }
    st.start = jugStartAt(st.stop, tk + REST_BLEND);
  } else if (st.mode === 'сидит у огня' && want === st.mode) {
    if (restOf(st, tk) < 1) return;                                                   // руки ещё не опущены
    if (st.sit < 1) { st.sit = Math.min(1, st.sit + d / SIT_T); return; }
    if (st.hands < 1) { st.hands = Math.min(1, st.hands + d / HANDS_T); if (st.hands >= 1) st.seated = tk; return; }
    if (!(has(st.tossAt) && tk - st.tossAt < TOSS_LEN) && tk - st.seated >= TOSS_FIRST && (!has(st.tossAt) || tk - st.tossAt >= TOSS_T)) st.tossAt = tk;
  } else {
    if (has(st.tossAt) && tk - st.tossAt < TOSS_LEN) return;                          // бросок доводит до конца
    if (st.hands > 0) { st.hands = Math.max(0, st.hands - d / HANDS_T); return; }
    if (st.sit > 0) { st.sit = Math.max(0, st.sit - d / SIT_T); return; }
    st.start = jugStartAt(st.stop, tk + REST_BLEND);
  }
}
export function jugDrive(st, mem, modeAt, tk) {
  if (mem.tkJ === undefined || tk < mem.tkJ || tk - mem.tkJ > 600) {
    Object.assign(st, { stop: null, start: null, mode: 'каскад', sit: 0, hands: 0, seated: null, tossAt: null, bal: 0, balAt: null });
    const t0 = Math.floor(tk) - DRIVE_LEAD;
    for (let t = t0; t < tk; t++) driveStep(st, modeAt(t), t, 1);
    driveStep(st, modeAt(tk), tk, tk - Math.max(t0, Math.ceil(tk) - 1));
  } else driveStep(st, modeAt(tk), tk, tk - mem.tkJ);
  mem.tkJ = tk; mem.key = st.mode;
  return st;
}
// локоть по двум костям: плечо A, кисть T, длины L1 и L2; pole — куда смотрит локоть. Не дотянулась — кисть на пределе
export function elbowOf(A, T, L1, L2, pole) {
  const d = [T[0] - A[0], T[1] - A[1], T[2] - A[2]], len = Math.hypot(d[0], d[1], d[2]) || 1e-6, n = d.map(v => v / len), reach = Math.min(len, (L1 + L2) * 0.995);
  const a = (L1 * L1 - L2 * L2 + reach * reach) / (2 * reach), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), pd = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
  let p = [pole[0] - n[0] * pd, pole[1] - n[1] * pd, pole[2] - n[2] * pd]; const pl = Math.hypot(p[0], p[1], p[2]) || 1; p = p.map(v => v / pl);
  return { E: [A[0] + n[0] * a + p[0] * h, A[1] + n[1] * a + p[1] * h, A[2] + n[2] * a + p[2] * h], C: len > reach ? [A[0] + n[0] * reach, A[1] + n[1] * reach, A[2] + n[2] * reach] : T };
}
// оружие каскада формой: ось — по x, остриём (бойком) к +x; рукоять у −x
const WEAPON = {
  кинжал(m) {
    m.push().move(-4.1, 0, 0).lathe([[0, -0.5], [0.5, 0], [0, 0.5]], 5, { smooth: true, ...STEEL_D }).pop();
    m.tube([[-3.7, 0, 0], [-1.2, 0, 0]], 0.34, 5, WOOD);
    m.box(-1.25, -1.55, -0.3, -0.7, 1.55, 0.3, { ...STEEL_D, id: m.id() });
    const a = m.id(), b = m.id();                                                 // клинок: два ската с ребром
    for (const z of [0.24, -0.24]) {
      const f = z > 0 ? [[-0.7, 0, z], [7.4, 0, 0], [-0.7, 0.8, 0]] : [[-0.7, 0, z], [-0.7, 0.8, 0], [7.4, 0, 0]], g = z > 0 ? [[-0.7, 0, z], [-0.7, -0.8, 0], [7.4, 0, 0]] : [[-0.7, 0, z], [7.4, 0, 0], [-0.7, -0.8, 0]];
      m.tri(f[0], f[1], f[2], { ...STEEL, id: a }); m.tri(g[0], g[1], g[2], { ...STEEL_D, id: b });
    }
  },
  топорик(m) {
    m.tube([[-4.2, 0, 0], [4.6, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    const id = m.id();
    for (const z of [0.2, -0.2]) m.poly((z > 0 ? [[2.5, 0.2], [4.5, 0.2], [5.3, 2.9], [1.7, 2.9]] : [[1.7, 2.9], [5.3, 2.9], [4.5, 0.2], [2.5, 0.2]]).map(([x, y]) => [x, y, z]), { ...STEEL, id });
    m.quad([1.7, 2.9, 0.2], [5.3, 2.9, 0.2], [5.3, 2.9, -0.2], [1.7, 2.9, -0.2], { ...STEEL_D, id });
    m.box(2.7, -0.9, -0.3, 4.3, -0.3, 0.3, { ...IRON, id: m.id() });
  },
  серп(m) {
    m.tube([[-4.2, 0, 0], [-0.8, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    m.tube([[-0.8, 0, 0], [0.8, 0.9, 0], [2.6, 2.5, 0], [4.6, 3.0, 0], [6.3, 2.3, 0], [7.2, 0.9, 0]], u => 0.62 - 0.5 * u, 4, { ...STEEL, flat: 0.3 });
  },
  булава(m) {
    m.tube([[-4.2, 0, 0], [3.4, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    m.push().move(4.6, 0, 0).lathe([[0, -1.35], [1.0, -0.9], [1.4, 0], [1.0, 0.9], [0, 1.35]], 6, { smooth: true, ...IRON });
    for (let k = 0; k < 6; k++) { const u = k / 6 * TAU; m.tube([[Math.cos(u) * 1.2, Math.sin(u) * 1.2, 0], [Math.cos(u) * 2.3, Math.sin(u) * 2.3, 0]], w => 0.32 * (1 - w * 0.9), 3, STEEL_D); }
    for (const z of [-1, 1]) m.tube([[0, 0, z * 1.2], [0, 0, z * 2.2]], w => 0.32 * (1 - w * 0.9), 3, STEEL_D);
    m.pop();
  },
  тесак(m) {
    m.tube([[-4.2, 0, 0], [-1.0, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    const id = m.id(), pts = [[-1, -0.25], [6.1, -0.25], [6.8, 0.9], [6.1, 2.2], [-1, 2.2]];
    m.poly(pts.map(([x, y]) => [x, y, 0.18]), { ...STEEL, id }); m.poly(pts.slice().reverse().map(([x, y]) => [x, y, -0.18]), { ...STEEL_D, id });
    m.quad([-1, 2.2, 0.18], [6.1, 2.2, 0.18], [6.1, 2.2, -0.18], [-1, 2.2, -0.18], { ...IRON, id });
  },
};


// ── W: поза, всё, что на нём висит, и сама фигура ──
// поза на шаге tk: пошатывание (как в игре) и присед в такт каскаду — каждый бросок чуть подгибает колени
function wPose(tk, rest = 0, sit = 0, bal = 0) {
  // вес — на правой ноге: таз чуть к ней, плечи — навстречу; от этого линия тела живая и стоя
  const still = Math.max(sit, bal), sw = Math.sin(tk * 0.0045) * (1 - 0.65 * still), hip = (sw + 1.2) * (1 - sit), sh = -sw * 0.8 - 0.8 * (1 - sit), hd = Math.sin(tk * 0.0045 - 0.8) * (1 - 0.65 * still);
  // руки опущены — не приседает; сидя — таз у земли, плечи ещё ходят; с ножом на пальце голова чуть запрокинута.
  // Головы W не опускает никогда (слово автора 11.12)
  return { hip, sh, tc: (hip + sh) / 2, hx: sh + hd * 0.6, by: -0.36 * (0.5 - 0.5 * Math.cos(tk / THROW * TAU)) * (1 - rest) - 0.7 * (1 - sit) - SIT_DROP * sit, bow: -0.2 * bal, sit };
}
// руки на шаге tk: плечо A, локоть B, ладонь C, хват H (точка на рукояти) и оси кисти — в осях фигуры.
// Оси кисти: ax — вдоль рукояти к острию, pn — куда смотрит ладонь (внутрь, к середине), fw — куда идут пальцы (к смотрящему)
function wArms(P, tk, st = null) {
  return [-1, 1].map(d => {
    const J = JUG, hd = wHand(d, tk, st), H = [P.tc + hd.pos[0], hd.pos[1] + P.by, hd.pos[2]], pt = hd.point || 0;
    let ax = J.u(hd.ang);
    const pd = -d * ax[0]; let pn = [-d - ax[0] * pd, -ax[1] * pd, 0]; const pl = Math.hypot(pn[0], pn[1]) || 1; pn = [pn[0] / pl, pn[1] / pl, 0];
    let fw = [0, 0, 1];
    if (pt > 0) {                                                                    // нож на пальце: кисть ребром к груди, пальцы вверх, ладонь к себе
      const to = (v, w) => { const q = v.map((x, k) => x + (w[k] - x) * pt), l = Math.hypot(q[0], q[1], q[2]) || 1; return q.map(x => x / l); };
      ax = to(ax, [-d, 0, 0]); fw = to(fw, [0, 1, 0]); pn = to(pn, [0, 0, -1]);
    }
    if (hd.lap > 0) {                                                                // ладонь на колене: вниз, пальцы — через колено и по голени
      const to = (v, w) => unit(v.map((x, k) => x + (w[k] - x) * hd.lap));
      ax = to(ax, [d, 0, 0]); fw = to(fw, [0, -0.5, 0.866]); pn = to(pn, [0, -0.866, -0.5]);
    }
    const palm = [H[0] - pn[0] * 0.55 - fw[0] * 0.15, H[1] - pn[1] * 0.55 - fw[1] * 0.15, H[2] - pn[2] * 0.55 - fw[2] * 0.15];
    const sh = J.SHO(d), A = [P.tc + sh[0], sh[1] + P.by + 0.35 * Math.max(-1, Math.min(1, (hd.pos[1] - 22.5) / 5)), sh[2]];       // плечо чуть ходит за кистью
    const { E, C } = elbowOf(A, palm, J.L1, J.L2, J.POLE(d));
    const tip = [0, 1, 2].map(k => C[k] + ax[k] * BAL.TIP[0] + fw[k] * BAL.TIP[1]);   // кончик выставленного указательного
    return { dir: d, A, B: E, C, H, ax, pn, fw, curl: hd.curl, ang: hd.ang, hold: hd.hold, ph: hd.ph, point: pt, tilt: hd.tilt || [0, 0], tip };
  });
}
// ── МЕРЫ ТЕЛА (слово автора 23.12: «сделать шута не таким топорным»; рефы — references/шут, …): голова — меньше четверти роста,
// ноги — почти половина, плечи покатые, талия узкая. Высоты — от земли, в осях фигуры
export const BODY = { ANKLE: 2.2, KNEE: 10.2, HIP: 18.2, PELVIS: 19.4, WAIST: 22.2, CHEST: 28.4, SHOULDER: 30.2, NECK: 34.2, TOP: 44.7, HEAD: 0.92, FWD: 2.3 };
const NECK = BODY.NECK;                                   // где голова W сидит на шее: вокруг этой высоты она наклоняется
const COLLAR_Y = 32.4;                                   // вокруг этой высоты ворот наклоняется на бегу
const COLLAR_N = 10, DAG_N = 10, LINE_N = 9, HEM_R = 5.7, HEM_SZ = 0.8, HEM_Y = 17.6;
const HOOD = [[1.9, 34.2], [3.5, 35.5], [4.35, 37.3], [4.5, 40.6], [4.1, 42.6], [2.7, 44.2], [0, 44.8]];
const CAPE = { R: 6.5, SZ: 0.74, Y: 28.6 };                                                                   // куда ложатся концы ворота: на плечи и чуть ниже
const dagLen = k => 3.6 + hh(k, 4, 2) * 6.4, dagAt = k => -Math.PI / DAG_N + (k + 0.5) / DAG_N * TAU;
const lineLen = k => 6.0 + hh(k, 9, 6) * 6.0, lineAt = k => (k + 0.5 + (hh(k, 5, 6) - 0.5) * 0.5) / LINE_N * TAU;          // нижний слой: лоскуты подлиннее, между клиньями
const hoodR = y => { for (let k = 0; k < HOOD.length - 1; k++) if (y <= HOOD[k + 1][1]) { const a = HOOD[k], b = HOOD[k + 1]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 0; };
// ── БЕГ (край мира, edgew.js; слово автора 28.11: «бегает вокруг … по траектории как собачка и резко останавливается») ──
// sim.run = { k, ph, stop }: k — сила бега 0…1 (от четверти — уже бег, без каскада; дальше растут размах и прыжок), ph — фаза шага в
// радианах (2π — два шага; идёт назад — бежит спиной вперёд), stop — встал как вкопанный. Нет sim.run — ни одной перемены.
// Счёт ноги — в осях фигуры от точки под тазом: опора короткая, стопа едет назад ровно с ходом земли (STRIDE — единиц на круг фазы
// при полной силе, edgew.js), остальное — полёт: задняя подбирается пяткой к тазу, колено выносится вперёд, стопа тянется к земле.
const RUN_L1 = 8.2, RUN_L2 = 8.2, ANKLE = BODY.ANKLE, RUN_IN = 0.25, LEG = 1.25;                                      // бедро, голень; щиколотка над подошвой; с какой силы это уже бег
// [доля круга, z и y щиколотки, стопа (рад; + — на носок), изгиб носка]: ноль доли — середина опоры
const RUN_KEYS = [[-0.12, 6.76, 2.0, -0.12, 0], [-0.05, 1.65, 2.0, 0, 0], [0.05, -5.65, 2.7, 0.22, 0.22], [0.12, -10.76, 4.4, 0.9, 0.75], [0.21, -11.8, 9.2, 1.2, 0.7], [0.32, -8.2, 10.8, 1.3, 0.55],
  [0.44, -0.6, 8.2, 0.85, 0.3], [0.56, 6.0, 7.8, 0.3, 0.1], [0.68, 9.9, 6.8, -0.12, 0.15], [0.78, 8.9, 4.5, -0.3, 0.1], [0.88, 6.76, 2.0, -0.12, 0]].map(q => [q[0], q[1] * LEG, ANKLE + (q[2] - 2.0) * LEG, q[3], q[4]]);                        // счёт — для ноги в 13,8; у W теперь нога длиннее
const RUN_TAN = RUN_KEYS.map((q, i) => [1, 2, 3, 4].map(c => {                                     // наклон в узле: по соседям; на опоре z идёт ровно
  if (c === 1 && (i <= 3 || i === 10)) return -STRIDE;
  const n = RUN_KEYS.length - 1, a = i ? RUN_KEYS[i - 1] : RUN_KEYS[n - 1], b = i < n ? RUN_KEYS[i + 1] : RUN_KEYS[1], fa = i ? a[0] : a[0] - 1, fb = i < n ? b[0] : b[0] + 1;
  return (b[c] - a[c]) / (fb - fa);
}));
// щиколотка и стопа на доле круга f (0 — середина опоры): [z, y, стопа, носок]
export function runFoot(f) {
  f -= Math.floor(f); if (f > 0.88) f -= 1;
  let i = 0; while (i < RUN_KEYS.length - 2 && f >= RUN_KEYS[i + 1][0]) i++;
  const A = RUN_KEYS[i], B = RUN_KEYS[i + 1], h = B[0] - A[0], u = (f - A[0]) / h, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * h, h2 = -2 * u3 + 3 * u2, h3 = (u3 - u2) * h;
  return [0, 1, 2, 3].map(c => h0 * A[c + 1] + h1 * RUN_TAN[i][c] + h2 * B[c + 1] + h3 * RUN_TAN[i + 1][c]);
}
const lerp = (a, b, w) => a + (b - a) * w, lerp3 = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// что сейчас: { w — насколько это бег, а не каскад, a — размах, ph, dir — вперёд (1) или спиной (−1), e — насколько уже замер } или null
const runAt = (k, ph, halt, way) => (k <= 0 && halt <= 0 ? null : { w: smooth01(k / RUN_IN), a: Math.max(0.22, Math.min(1, k)), ph, dir: way, e: smooth01(halt) });
export function runOf(sim) {
  const r = sim && sim.run; if (!r) return null;
  const h = sim.halt || 0;                                // начал замирать — сила и фаза те, на которых застало
  return runAt(h > 0 ? sim.k0 : r.k || 0, h > 0 ? sim.ph0 : r.ph || 0, h, sim.way ?? 1);
}
// поворот точки q (от опоры o): наклон вперёд a, потом разворот b — как rotY(b).rotX(a) сборщика
const turn3 = (q, o, a, b) => { const x = q[0] - o[0], y = q[1] - o[1], z = q[2] - o[2], ca = Math.cos(a), sa = Math.sin(a), y1 = y * ca - z * sa, z1 = y * sa + z * ca, cb = Math.cos(b), sb = Math.sin(b); return [o[0] + x * cb + z1 * sb, o[1] + y1, o[2] - x * sb + z1 * cb]; };
// ноги в покое — как стоит у костра: башмаки врозь
const standLeg = (side, hip = 0, by = 0) => { const lx = hip + (side < 0 ? -2.9 : 2.7); return { side, hip: [hip + side * 2.0, BODY.HIP + by, 0], knee: [lx + side * 0.5, BODY.KNEE + by * 0.5, (side < 0 ? 2.1 : 0.9) - by * 1.6], ank: [lx, ANKLE, side < 0 ? 1.5 : -0.2], out: side * (side < 0 ? 0.62 : 0.8), fwd: side < 0 ? 0.78 : 0.6, al: 0, fl: 0 }; };
// поза бега: P0 — прежняя поза (wPose), r — runOf. Отдаёт ту же позу с добавкой: ноги, наклон камзола, разворот таза, где голова
function runPose(P0, r) {
  if (r.e >= 1) return STAND_P;
  const { w, a, ph, dir } = r, f0 = ph / TAU, lift = Math.pow(a, 0.6), s = -Math.sin(ph + 0.2), q = w * (1 - r.e), bk = Math.max(0, -dir);   // s: +1 — левая нога впереди, −1 — правая; bk — спиной вперёд: вприсядку, нагнувшись к тому, кому говорит
  const o = (1 - w) * (1 - r.e), sway = -0.45 * Math.cos(ph) * q, hip = P0.hip * o + sway, by = P0.by * o + ((0.2 - 2.0 * Math.cos(2 * ph)) * lift - 4.8 * bk) * LEG * q;
  const lean = (dir > 0 ? 0.31 * a * dir : 0.42 * bk) * q, tw = -0.34 * s * lift * q, pw = 0.3 * s * lift * q, pl = lean * 0.4;
  const P = { ...P0, hip, by, sh: P0.sh * o + sway * 0.6, bow: P0.bow * o, lean, tw, pw, pl }; P.tc = (P.hip + P.sh) / 2;
  P.piv = [P.tc, BODY.WAIST + by, 0]; P.pel = [hip, BODY.PELVIS + by, 0];
  const n = turn3([P0.hx * o + sway * 0.6, NECK + by, 0], P.piv, lean, tw); P.hx = n[0]; P.hb = n[1] - NECK; P.hz = n[2];
  P.legs = [-1, 1].map((side, i) => {
    const [z, y, al, fl] = runFoot(f0 + i * 0.5), from = standLeg(side, P0.hip, P0.by), to = standLeg(side), H = turn3([hip + side * 2.0, BODY.HIP + by, 0], P.pel, 0, pw), wx = side * 1.75 + hip * 0.4;
    const hipJ = [H[0], H[1], H[2] + side * -s * 0.5 * a], ank = [wx * (1 + 0.9 * bk), ANKLE + (y - ANKLE) * lift, z * a + 3.0 * bk];
    const { E, C: ft } = elbowOf(hipJ, ank, RUN_L1, RUN_L2, [side * 0.12, 0.25, 1]), up = lerp3(from.hip, hipJ, w), kn = lerp3(from.knee, E, w), an = lerp3(from.ank, ft, w), sw = { al: al * lift * w, fl: fl * lift * w };
    const yaw = lerp(Math.atan2(from.out, from.fwd), side * 0.14 + pw * 0.4, w), ya = lerp(yaw, Math.atan2(to.out, to.fwd), r.e);
    return { side, hip: lerp3(up, to.hip, r.e), knee: lerp3(kn, to.knee, r.e), ank: lerp3(an, to.ank, r.e), out: Math.sin(ya), fwd: Math.cos(ya), al: sw.al * (1 - r.e), fl: sw.fl * (1 - r.e) };
  });
  P.run = r; P.s = s * q * lift; P.ph = ph;
  return P;
}
// встал как вкопанный: обе ноги на земле, ни пошатывания, ни приседа
const STAND_P = { hip: 0, sh: 0, tc: 0, hx: 0, by: 0, bow: 0, sit: 0, lean: 0, tw: 0, pw: 0, pl: 0, piv: [0, BODY.WAIST, 0], pel: [0, BODY.PELVIS, 0], hb: 0, hz: 0, s: 0, legs: [standLeg(-1), standLeg(1)], run: { w: 1, a: 1, ph: 0, dir: 1, e: 1 } };
// руки на бегу: согнуты в локте, ходят навстречу ногам — от бедра к груди; встал — по швам, ладонью к ноге
const armAxes = (d, fw, inw) => { const k = inw[0] * fw[0] + inw[1] * fw[1] + inw[2] * fw[2], pn = unit([inw[0] - fw[0] * k, inw[1] - fw[1] * k, inw[2] - fw[2] * k]); return { fw, pn, ax: [d * (pn[1] * fw[2] - pn[2] * fw[1]), d * (pn[2] * fw[0] - pn[0] * fw[2]), d * (pn[0] * fw[1] - pn[1] * fw[0])] }; };
const standArm = d => { const A = JUG.SHO(d), { E, C: p } = elbowOf(A, [d * 7.6, 14.2, 1.2], JUG.L1, JUG.L2, [0.5 * d, -0.1, -0.9]); return { dir: d, A, B: E, C: p, ...armAxes(d, unit([d * 0.04, -1, 0.06]), [-d, 0, 0]), curl: 0.34, point: 0, tilt: [0, 0], ang: 0, hold: false }; };
const STAND_ARMS = () => STAND_ARMS.is || (STAND_ARMS.is = [-1, 1].map(standArm));
const lift3 = (a, b, w) => { a.E = lerp3(a.E, b.E, w); a.C = lerp3(a.C, b.C, w); };
function runArms(P, old) {
  const r = P.run; if (r.e >= 1) return STAND_ARMS();
  return [-1, 1].map((d, i) => {
    const o = old[i], g = d * P.s, lo = [d * 2.4, -11.8, 2.6], fo = [d * -2.0, -3.2, 9.6], ba = [d * 4.8, -9.2, -8.2], m = [0, 1, 2].map(c => lo[c] + g * (fo[c] - ba[c]) / 2 + g * g * ((fo[c] + ba[c]) / 2 - lo[c]));   // мах: назад — к бедру, вперёд — к груди
    const S = JUG.SHO(d), sh = [P.tc + S[0], S[1] + P.by, S[2]], A0 = turn3(sh, P.piv, P.lean, P.tw), T0 = turn3([sh[0] + m[0], sh[1] + m[1], sh[2] + m[2]], P.piv, P.lean * 0.5, P.tw);
    const A = lerp3(o.A, A0, r.w), T = lerp3(o.C, T0, r.w), pole = [0.7 * d, -0.6, -0.6], one = elbowOf(A, T, JUG.L1, JUG.L2, lerp3(JUG.POLE(d), pole, r.w));
    const up = d < 0 ? Math.max(0, -r.dir) * r.w : 0; if (up > 0) { const o2 = P.ph * 0.5, hi = turn3([sh[0] - 1.5 + 1.6 * Math.cos(o2), sh[1] + 6.2 + 1.6 * Math.sin(o2), sh[2] + 6.4], P.piv, P.lean * 0.6, P.tw * 0.3); lift3(one, elbowOf(A, hi, JUG.L1, JUG.L2, [-1, -0.7, -0.1]), up); }   // спиной вперёд говорит: палец кружит — «ещё кружок»
    const F = armAxes(d, unit(lerp3(o.fw, unit(lerp3([one.C[0] - one.E[0], one.C[1] - one.E[1], one.C[2] - one.E[2]], [0.6, 7, 0.8], up)), r.w)), [-d, 0, 0]), S0 = STAND_ARMS()[i], e = r.e;
    const Q = armAxes(d, unit(lerp3(F.fw, S0.fw, e)), [-d, 0, 0]);
    return { ...o, dir: d, A: lerp3(A, S0.A, e), B: lerp3(one.E, S0.B, e), C: lerp3(one.C, S0.C, e), ...Q, curl: lerp(lerp(o.curl, 0.7 + 0.3 * up, r.w), S0.curl, e), point: Math.max(o.point * (1 - r.w), up * (1 - e)) };
  });
}
// кромка подола в точке u окружности: где колено поднято — подол приподнят бедром
function rimPt(P, u, R = HEM_R, y = HEM_Y) {
  let up = 0, fz = 0;
  if (y < HEM_Y + 1) for (const L of P.legs) { const k = smooth01((L.knee[1] - P.by - 11.2) / 4.2) * (1 - P.run.e) * P.run.w, c = Math.max(0, Math.cos(u - L.side * 0.42)); up += k * c * c * 2.1; fz += k * c * c * 1.5; }
  return turn3([P.hip + Math.sin(u) * R, y + P.by + up, Math.cos(u) * R * HEM_SZ + fz], P.pel, P.pl, P.pw);
}
// корни всего, что висит, на шаге tk при повороте головы head (в осях фигуры)
function wRoots(tk, head, st = null, run = null) {
  let P = wPose(tk, restOf(st, tk), sitOf(st), balOf(st)), arms = run && (run.w >= 1 || run.e >= 1) ? STAND_ARMS() : wArms(P, tk, st);   // бежит или замер — каскад рук не считается
  if (run) { P = runPose(P, run); arms = runArms(P, arms); }
  if (st && st.nod) P.bow += st.nod;                          // смотрит вниз, к глазам того, кто съел спорынью (main.js)
  const c = Math.cos(head), s = Math.sin(head), c2 = Math.cos(head / 2), s2 = Math.sin(head / 2), cb = Math.cos(P.bow), sb = Math.sin(P.bow), hb = run ? P.hb : P.by, hz = (run ? P.hz : 0) + BODY.FWD;
  // точка из осей головы: голова наклоняется на шее (NECK), потом поворачивается
  const hs = BODY.HEAD, H = (x0, y, z0) => { const x = x0 * hs, z = z0 * hs, yb = (y - NECK) * hs, y2 = yb * cb - z * sb, z2 = yb * sb + z * cb; return [P.hx + x * c + z2 * s, NECK + y2 + hb, -x * s + z2 * c + hz]; };
  const tails = [[H(-3.2, 40.7, -0.6), H(-7.0, 42.4, -1.4), H(-5.6, 43.0, -1.0)], [H(3.2, 40.7, -0.6), H(7.0, 42.4, -1.4), H(5.6, 43.0, -1.0)], [H(0.1, 42.4, -2.2), H(0.4, 43.2, -6.2), H(0.3, 44.3, -4.6)]];        // хвосты колпака: из-под обода короны, начало жёсткое
  const collar = [], dags = [], lines = [];
  for (let k = 0; k < COLLAR_N; k++) { const um = k / COLLAR_N * TAU, w = Math.sin(um) ** 2, x = Math.sin(um) * (CAPE.R + 1.0 * w) + P.sh - P.hx, z = Math.cos(um) * CAPE.R * CAPE.SZ, q = [P.hx + x * c2 + (z - BODY.FWD * 0.6) * s2, CAPE.Y + 0.7 * w + hb, -x * s2 + (z - BODY.FWD * 0.6) * c2 + hz]; collar.push(run ? turn3(q, [P.hx, COLLAR_Y + hb, hz], P.lean * 0.6, P.tw * 0.5) : q); }
  for (let k = 0; k < DAG_N; k++) { const u = dagAt(k); dags.push(run ? rimPt(P, u) : [P.hip + Math.sin(u) * HEM_R, HEM_Y + P.by, Math.cos(u) * HEM_R * HEM_SZ]); }
  for (let k = 0; k < LINE_N; k++) { const u = lineAt(k), r = HEM_R - 1.1; lines.push(run ? rimPt(P, u, r, HEM_Y + 0.5) : [P.hip + Math.sin(u) * r, HEM_Y + 0.5 + P.by, Math.cos(u) * r * HEM_SZ]); }
  const tail = [P.hip + 1.2, 19.4 + P.by, -2.0];
  return { P, arms, tails, collar, dags, lines, elbows: arms.map(a => lerp3(a.B, a.C, 0.3)), tail: run ? turn3(tail, P.pel, P.pl, P.pw) : tail };
}
// руки W сейчас — для проверок
export const wArmsOf = (sim, head = 0) => wRoots(sim.tk, head, sim.jug, runOf(sim)).arms;
// ветер у костра: тянет к востоку порывами; у каждой вещи своя рябь (ph)
const wWind = (tk, ph, a) => {
  const gust = 0.55 + 0.45 * Math.sin(tk * 0.011 + 1.3) * Math.sin(tk * 0.0043 + ph * 0.3);
  a[0] = 26 * gust + 9 * Math.sin(tk * 0.07 + ph * 1.9); a[1] = 3 * Math.sin(tk * 0.05 + ph); a[2] = -7 * gust + 6 * Math.sin(tk * 0.043 + ph * 2.7);
};
// встречный ветер бега: дует оттуда, куда бежит, и полощет ткань; у замершего ветра нет вовсе
const runWind = (r, tk, ph, a) => {
  const q = r.w * (1 - r.e) * r.a, v = q * r.a * r.dir, o = 1 - r.w;
  a[0] = a[0] * o + 64 * q * Math.sin(tk * 0.33 + ph * 1.9); a[1] = a[1] * o + q * (26 + 44 * Math.sin(tk * 0.41 + ph * 2.3)); a[2] = a[2] * o - 330 * v + 36 * q * Math.sin(tk * 0.27 + ph * 1.3);
};
// что на W висит и качается: хвосты колпака, бубенцы ворота на нитках, клинья подола, ленты рукавов, хвост.
// Счёт — в осях фигуры (она стоит на месте): корни ведут тело, голова и руки, цепочки отстают (phys.js)
export function makeWSim() {
  const G = 220;                                         // тяжесть в мерах рисунка: маятник в ладонь качается за секунду
  return {
    tk: null, head: 0, jug: { stop: null, start: null, mode: 'каскад', sit: 0, hands: 0, seated: null, tossAt: null, bal: 0, balAt: null, fire: null },      // jug — остановка и пуск каскада, нож на пальце, посадка у огня (распорядок)
    tails: [-1, 1, 0].map(sd => new Chain(sd ? 5 : 4, k => 2.0 - k * 0.1, { g: G, tip: 3, wind: 0.7, damp: 0.975, bend: 0.62, dir: [sd * 0.4, -0.9, sd ? -0.1 : -0.45] })),
    collar: Array.from({ length: COLLAR_N }, () => new Chain(1, 1.3, { g: G, wind: 0.25, damp: 0.985 })),
    dags: Array.from({ length: DAG_N }, (_, k) => new Chain(3, dagLen(k) / 3, { g: G, wind: 0.9, damp: 0.955, bend: 0.5, dir: [Math.sin(dagAt(k)) * 0.3, -0.95, Math.cos(dagAt(k)) * 0.22] })),
    lines: Array.from({ length: LINE_N }, (_, k) => new Chain(3, lineLen(k) / 3, { g: G, wind: 0.8, damp: 0.95, bend: 0.5, dir: [Math.sin(lineAt(k)) * 0.22, -0.97, Math.cos(lineAt(k)) * 0.16] })),
    tippets: [-1, 1].map(sd => new Chain(5, 1.7, { g: G, tip: 2.2, wind: 1, damp: 0.94, bend: 0.4, dir: [sd * 0.15, -0.98, -0.1] })),
    tail: new Chain(13, 1.45, { g: G, tip: 2, wind: 1, damp: 0.93, ground: 0.7, bend: 0.6, dir: [0.6, -0.8, -0.05] }),
  };
}
function wStepOnce(sim, tk, head, dt, run = null) {
  const R = wRoots(tk, head, sim.jug, run), P = R.P, c = Math.cos(head), s = Math.sin(head), q = [0, 0, 0], hb = run ? P.hb : P.by, hz = (run ? P.hz : 0) + BODY.FWD, hs = BODY.HEAD, sl = run ? Math.sin(P.lean) : 0;
  // голова не пропускает хвосты колпака, камзол с подолом — ленты рукавов
  const headHit = (p, i) => {
    const y = p[i + 1] - hb;
    if (y > NECK && y < NECK + (BODY.TOP - NECK) * hs) {
      const dx = p[i] - P.hx, dz = p[i + 2] - hz, r = hoodR(NECK + (y - NECK) / hs) * hs + 0.8;
      q[0] = dx * c - dz * s; q[2] = dx * s + dz * c;
      if (outOfEllipse(q, 0, 0, 0, r, r * 0.84)) { p[i] = P.hx + q[0] * c + q[2] * s; p[i + 2] = -q[0] * s + q[2] * c + hz; }
    } else if (y > 22 && y <= NECK) outOfEllipse(p, i, P.tc, sl * (y - 22), 5.9, 3.9);
  };
  const bodyHit = (p, i) => {
    const y = p[i + 1] - P.by;
    if (y > 15.5 && y < 22) { const r = 3.5 + (22 - Math.max(HEM_Y, y)) / 4.4 * 2.3 + 0.6; outOfEllipse(p, i, P.hip, 0, r, r * HEM_SZ); }
    else if (y >= 22 && y < 32) outOfEllipse(p, i, P.tc, sl * (y - 22), 5.0, 3.5);
  };
  const wind = run ? ph => (j, a) => { wWind(tk, ph + j * 0.4, a); runWind(run, tk, ph + j * 0.7, a); } : ph => (j, a) => wWind(tk, ph + j * 0.4, a);
  // на бегу клинья подола лежат на бёдрах, а не проходят сквозь них
  const legHit = run ? (p, i) => { for (const L of P.legs) { offLimb(p, i, L.hip, L.knee, 2.7); offLimb(p, i, L.knee, L.ank, 2.2); } } : null;
  sim.tails.forEach((ch, k) => ch.step(R.tails[k][1][0], R.tails[k][1][1], R.tails[k][1][2], dt, wind(k * 3), headHit));
  { const armHit = (p, i) => { for (const a of R.arms) offLimb(p, i, a.A, a.B, 2.0); }; sim.collar.forEach((ch, k) => ch.step(R.collar[k][0], R.collar[k][1], R.collar[k][2], dt, wind(7 + k), armHit)); }
  sim.dags.forEach((ch, k) => ch.step(R.dags[k][0], R.dags[k][1], R.dags[k][2], dt, wind(20 + k), legHit));
  sim.lines.forEach((ch, k) => ch.step(R.lines[k][0], R.lines[k][1], R.lines[k][2], dt, wind(31 + k), legHit));
  sim.tippets.forEach((ch, k) => ch.step(R.elbows[k][0], R.elbows[k][1], R.elbows[k][2], dt, wind(40 + k * 5), bodyHit));
  // хвост живой: держится вбок, конец загибает кверху, по нему бежит волна; остальное — тяжесть, пол и трение
  const n = sim.tail.n;
  sim.tail.step(R.tail[0], R.tail[1], R.tail[2], dt, (j, a) => {
    wWind(tk, 60, a); a[0] *= 0.25; a[1] = 0; a[2] *= 0.25;
    a[0] += (j > 2 && j < n - 2 ? 150 : 0) + 70 * Math.sin(tk * 0.05 - j * 0.6) * (j / n);
    a[1] += Math.max(0, (j - (n - 5)) / 5) * 220 * 1.75;
    a[2] += 60 * Math.cos(tk * 0.037 - j * 0.5) * (j / n);
    if (!run) return;
    // на бегу хвост стелется следом, мотается в такт шагу и держит конец кверху; встал — повис
    const w = run.w * (1 - run.e), o = 1 - run.w, t = j / n;
    a[0] = a[0] * o + w * (190 * P.s * t + 60 * Math.sin(tk * 0.21 - j * 0.55) * t); a[1] = a[1] * o + w * (70 + 150 * t * run.a + Math.max(0, (j - (n - 6)) / 6) * 520); a[2] = a[2] * o - w * (run.dir > 0 ? run.dir * (120 + 260 * run.a) * (1 - 0.55 * t) : 150 * (1 - t)) - (run.e >= 1 && j > n - 5 ? 90 : 0);
    if (run.dir < 0) a[0] -= w * run.dir * 210 * t;
  });
}
// наружу из палки a—b толщиной r: подол не проходит сквозь бедро
function offLimb(p, i, a, b, r) {
  const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[i] - a[0]) * vx + (p[i + 1] - a[1]) * vy + (p[i + 2] - a[2]) * vz) / (vx * vx + vy * vy + vz * vz || 1)));
  const dx = p[i] - a[0] - vx * t, dy = p[i + 1] - a[1] - vy * t, dz = p[i + 2] - a[2] - vz * t, d = Math.hypot(dx, dy, dz);
  if (d >= r) return;
  const k = d > 1e-6 ? r / d : 0; if (!k) { p[i + 2] += r; return; }
  p[i] += dx * (k - 1); p[i + 1] += dy * (k - 1); p[i + 2] += dz * (k - 1);
}
// ── встал как вкопанный: за HALT секунд поза и всё, что висит, приходят в покой и дальше не меняются ни на точку ──
const HALT = 0.1, UNHALT = 0.22, CADENCE = 0.15;         // замирает, отмирает (с); шаг фазы за 1/60 с, когда бег восстанавливают по одному кадру
const chainsOf = sim => [...sim.tails, ...sim.collar, ...sim.dags, ...sim.lines, ...sim.tippets, sim.tail];
const rootsOf = R => [...R.tails.map(t => t[1]), ...R.collar, ...R.dags, ...R.lines, ...R.elbows, R.tail];
// как висит у замершего: без ветра, отвесно, хвост концом на земле. Считается раз
const standRest = () => {
  if (standRest.is) return standRest.is;
  const sim = makeWSim(), run = STAND_P.run, L = chainsOf(sim), at = rootsOf(wRoots(0, 0, null, run));
  L.forEach((c, k) => { c.dir = [0, -1, 0]; c.reset(...at[k]); c.damp = 0.8; });
  for (let k = 0; k < 90; k++) wStepOnce(sim, 0, 0, 1 / 60, run);
  return (standRest.is = L.map(c => c.p.slice()));
};
function toRest(sim, tk, head, h) {                       // h — насколько замер, 0…1
  const e = smooth01(h), to = standRest(), L = chainsOf(sim), at = e < 1 ? rootsOf(wRoots(tk, head, sim.jug, runAt(sim.k0, sim.ph0, h, sim.way ?? 1))) : null;
  L.forEach((c, i) => { for (let j = 0; j < c.p.length; j++) c.p[j] = e < 1 ? sim.from[i][j] + (to[i][j] - sim.from[i][j]) * e : to[i][j]; if (at) for (let j = 0; j < 3; j++) c.p[j] = at[i][j]; c.q.set(c.p); });
}
// шаг бега: k и ph — на этот шаг; stop ведёт остановку
function runStepOnce(sim, tk, head, dt, k, ph) {
  const stop = Math.max(0, Math.min(1, sim.run.stop || 0)), h0 = sim.halt || 0;
  if (h0 <= 0) { sim.k0 = k; sim.ph0 = ph; }
  const h = h0 < stop ? Math.min(stop, h0 + dt / HALT) : Math.max(stop, h0 - dt / UNHALT);
  if (h > 0 && h >= h0) { if (h0 <= 0) sim.from = chainsOf(sim).map(c => c.p.slice()); if (h > h0) toRest(sim, tk, head, h); sim.halt = h; return; }
  sim.k0 = k; sim.ph0 = ph; sim.halt = h;                   // бежит или отмирает — с нынешней силой и фазой
  wStepOnce(sim, tk, head, dt, runAt(k, ph, h, sim.way ?? 1));
}
const runs = sim => !!sim.run && ((sim.run.k || 0) > 0 || (sim.run.stop || 0) > 0 || (sim.halt || 0) > 0 || !!(sim.was && sim.was.k > 0));
const noteRun = sim => { sim.was = { k: sim.run.k || 0, ph: sim.run.ph || 0, stop: sim.run.stop || 0 }; };
function settleRun(sim, tk, head, n) {
  const r = sim.run, k = r.k || 0, ph = r.ph || 0, h = Math.max(0, Math.min(1, r.stop || 0)), way = sim.way = sim.way ?? 1;
  sim.k0 = Math.max(k, sim.k0 || 0); sim.ph0 = ph; sim.halt = h;
  if (h < 1) {
    const at = i => runAt(h > 0 ? sim.k0 : k, ph - i * CADENCE * way, 0, way), L = chainsOf(sim), R = rootsOf(wRoots(tk - n, head, sim.jug, at(n)));
    L.forEach((c, i) => c.reset(...R[i]));
    for (let i = n - 1; i >= 0; i--) wStepOnce(sim, tk - i, head, 1 / 60, at(i));
    if (h > 0) sim.from = L.map(c => c.p.slice());
  }
  if (h > 0) toRest(sim, tk, head, h);
  sim.tk = tk; sim.head = head; noteRun(sim);
  return sim;
}
// в покой на шаге tk: последние n шагов проживаются заново — снимок с остановленным шагом показывает честный миг качания
export function settleWSim(sim, tk, head = 0, n = 150) {
  if (runs(sim)) return settleRun(sim, tk, head, Math.min(n, 90));
  const R = wRoots(tk - n, head, sim.jug);
  sim.tails.forEach((ch, k) => ch.reset(...R.tails[k][1])); sim.collar.forEach((ch, k) => ch.reset(...R.collar[k]));
  sim.dags.forEach((ch, k) => ch.reset(...R.dags[k])); sim.lines.forEach((ch, k) => ch.reset(...R.lines[k])); sim.tippets.forEach((ch, k) => ch.reset(...R.elbows[k])); sim.tail.reset(...R.tail);
  for (let k = n - 1; k >= 0; k--) wStepOnce(sim, tk - k, head, 1 / 60);
  sim.tk = tk; sim.head = head;
  return sim;
}
// довести до шага tk (в кадре — раз в кадр): длинный кадр дробится; скачок шага — заново в покой
export function stepWSim(sim, tk, head = 0) {
  const d = tk - (sim.tk === null ? NaN : sim.tk);
  if (runs(sim)) return stepRun(sim, tk, head, d);
  if (d === 0 && head === sim.head) return sim;
  if (!(d > 0) || d > 20) return settleWSim(sim, tk, head);
  const n = Math.max(1, Math.min(8, Math.round(d))), h0 = sim.head, t0 = sim.tk;
  for (let k = 1; k <= n; k++) wStepOnce(sim, t0 + d * k / n, h0 + (head - h0) * k / n, d / n / 60);
  sim.tk = tk; sim.head = head;
  return sim;
}

// то же на бегу: сила и фаза между кадрами идут ровно. Шаг мира стоит (снимок с ?tk=), а бег идёт — считается как один шаг
function stepRun(sim, tk, head, d) {
  const r = sim.run, w = sim.was, k1 = r.k || 0, p1 = r.ph || 0;
  if (!w || !(d >= 0) || d > 20) return settleRun(sim, tk, head, 90);
  if (d === 0 && head === sim.head && w.k === k1 && w.ph === p1 && (sim.halt || 0) === Math.max(0, Math.min(1, r.stop || 0))) return sim;
  const D = d || 1, n = Math.max(1, Math.min(8, Math.round(D))), h0 = sim.head, t0 = sim.tk, dp = p1 - w.ph;
  if (Math.abs(dp) > 1e-6) sim.way = (sim.way ?? 1) + (Math.sign(dp) - (sim.way ?? 1)) * (1 - Math.exp(-D / 60 / 0.1));
  for (let k = 1; k <= n; k++) runStepOnce(sim, t0 + d * k / n, h0 + (head - h0) * k / n, D / n / 60, w.k + (k1 - w.k) * k / n, w.ph + dp * k / n);
  sim.tk = tk; sim.head = head; noteRun(sim);
  return sim;
}

// камзол бега: наклон вперёд и разворот плеч — те же числа, что у turn3(…, P.piv, P.lean, P.tw)
const lean3 = (m, P) => m.move(...P.piv).rotY(P.tw).rotX(P.lean).move(-P.piv[0], -P.piv[1], -P.piv[2]);
// оружие за поясом: рукояти над поясом, клинки вниз, поверх подола
const BELT = [['кинжал', -2.9, 0.5], ['тесак', -0.7, 0.05], ['серп', 3.1, -0.42]];
function runBelt(m, P, k) {
  m.push(); lean3(m, P); m.move(P.tc, P.by, 0);
  for (const [kind, x, a] of BELT) { m.push().move(x, 23.4, -3.1).rotX(0.34).rotZ(-Math.PI / 2 + a).scale(k); WEAPON[kind](m); m.pop(); }
  m.pop();
}

// ── ТЕЛО (слово автора 23.12: «не таким топорным») — мягкие формы по кольцам (mesh.js sweep, loft, leaf): у ноги колено и икра,
// рукав цельный, ткань складками и лоскутами с загибом; штрих обвивает форму, по чёрному — светлый, вдоль складок ──
// краски ткани: ночь чуть светлее глухой — на свету по складкам идёт кость, в тени остаётся чернота
const CLOTH = { tone: 0.2, code: 0, emis: 0, hatch: 'along' }, CLOTH_R = { ...RED, emis: 0.27, hatch: 'along' };
const orb = (m, x, y, z, r, n, ink) => m.loft([[0.02, -1], [0.8, -0.62], [1, 0.02], [0.72, 0.68], [0.02, 1]].map(([q, h]) => m.ring(n, h * r, q * r).map(p => [p[0] + x, p[1] + y, p[2] + z])), ink);   // шарик
// бубенец — готовой формой
const bellTpl = () => { if (bellTpl.is) return bellTpl.is; const t = new Mesh(); orb(t, 0, 0, 0, 1, 7, BONE); return (bellTpl.is = t); };
const jingle = (m, x, y, z, r = 0.5) => m.push().move(x, y, z).scale(r).stamp(bellTpl()).pop();
const LEG_G = { tone: 0.5, code: 0, emis: 0.2, hatch: 'ring', slant: 0.28 }, LEG_N = { tone: 0.2, code: 0, emis: 0, hatch: 'ring', slant: -0.28 };   // серая нога серой и остаётся — в тени не чернеет
const SKIN = { ...BONE, hatch: 'ring', slant: 0.2 };
// издали (sim.far — главный цикл, дальше FAR_W) та же фигура — из меньшего числа граней: отрезков и точек по кругу меньше, лоскуты в три точки
export const FAR_W = 120;
let far = false;
const fine = m => (far ? Math.max(1, m - 1) : m), round = n => (far ? Math.max(4, n - 3) : n);
// радиус по узлам [доля, радиус]: между узлами — плавно
const knots = K => u => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1]; return p + (q - p) * smooth01((u - a) / (b - a)); };
const bump = (u, c, w) => { const x = (u - c) / w; return Math.exp(-x * x); };
// загиб кончика: от доли u0 линия поворачивает вокруг оси ax на ang — лоскут закручивается, как береста
function curl(pts, ax, ang, u0 = 0.35) {
  const n = pts.length, out = [pts[0].slice()], a = unit(ax);
  for (let k = 1; k < n; k++) {
    const u = (k - 0.5) / (n - 1), th = ang * Math.pow(Math.max(0, (u - u0) / (1 - u0)), 1.4), d = [0, 1, 2].map(c => pts[k][c] - pts[k - 1][c]), c = Math.cos(th), s = Math.sin(th), q = (a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) * (1 - c);
    const x = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], p = out[k - 1];
    out.push([0, 1, 2].map(i => p[i] + d[i] * c + x[i] * s + a[i] * q));
  }
  return out;
}
const tipOf = pts => pts[pts.length - 1];
const HORN_R = knots([[0, 1.0], [0.14, 1.55], [0.3, 1.4], [0.55, 0.85], [0.8, 0.5], [1, 0.26]]);                  // рог колпака: у корня узко, дальше полнее, к бубенцу сходит на нет
const LEG_R = knots([[0, 1.9], [0.2, 1.85], [0.42, 1.25], [0.52, 1.12], [0.58, 1.0], [0.7, 1.22], [0.86, 0.8], [1, 0.62]]);
// нога по трём точкам: бедро чуть вперёд, икра назад, колено выступает; front — куда смотрит колено
function legForm(m, hip, knee, ank, front, ink) {
  const at = (a, b, t, f) => [0, 1, 2].map(c => a[c] + (b[c] - a[c]) * t + front[c] * f);
  const P = spline([at(hip, knee, -0.06, 0), at(hip, knee, 0.45, 0.28), at(knee, knee, 0, 0.16), at(knee, ank, 0.36, -0.42), at(knee, ank, 0.75, -0.12), ank], fine(3));
  m.sweep(P, (u, a) => LEG_R(u) * (1 + 0.2 * bump(u, 0.7, 0.11) * Math.max(0, -Math.cos(a)) + 0.14 * bump(u, 0.52, 0.04) * Math.max(0, Math.cos(a)) + 0.08 * bump(u, 0.22, 0.14) * Math.cos(a)), round(8), { ...ink, front });
}
// башмак: мягкий, с подъёмом и пяткой, носок загнут; подошва плоская. at(t, y) — точка на высоте y в t шагах от щиколотки вперёд,
// side — вбок; у щиколотки — отворот зубцами
const SHOE_AXIS = [[-1.75, 0.95, 0.75, 0.75], [-0.9, 1.25, 1.12, 1.2], [0.7, 1.35, 1.12, 1.3], [2.6, 1.05, 1.2, 0.95], [4.6, 0.8, 1.02, 0.68], [6.3, 0.85, 0.72, 0.5], [7.6, 1.45, 0.5, 0.4], [8.35, 2.6, 0.38, 0.33], [8.2, 3.9, 0.28, 0.26], [7.3, 4.6, 0.18, 0.18]];
function shoeForm(m, at, side, ink) {
  const n = SHOE_AXIS.length, S = SHOE_AXIS, rings = S.map(([t, y, w, h], j) => {
    const a = S[Math.max(0, j - 1)], b = S[Math.min(n - 1, j + 1)], dt = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dt, dy) || 1, ut = -dy / l, uy = dt / l;   // поперёк оси — вверх
    return Array.from({ length: 8 }, (_, k) => { const q = k / 8 * TAU, up = Math.cos(q) * h, sd = Math.sin(q) * w; let y2 = y + uy * up; if (j < 6) y2 = Math.max(0.1, y2); const p = at(t + ut * up, y2); return [p[0] - side[0] * sd, p[1] - side[1] * sd, p[2] - side[2] * sd]; });
  });
  m.loft(rings, { ...ink, hatch: 'ring', slant: 0.15, cap: 'a' });
  const e = at(7.0, 4.9); jingle(m, e[0], e[1], e[2], 0.55);
}
function cuffForm(m, ank, axis, front, right, ink) {                          // отворот у щиколотки: шесть зубцов от голени вниз и наружу
  const up = unit(axis), P = (a, r, h) => [0, 1, 2].map(c => ank[c] + up[c] * h + (right[c] * Math.sin(a) + front[c] * Math.cos(a)) * r);
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * TAU, tg = [0, 1, 2].map(c => right[c] * Math.cos(a) - front[c] * Math.sin(a)); m.leaf([P(a, 0.72, 1.75), P(a, 1.25, 1.5), P(a, 1.85, 0.75), P(a, 2.35 + hh(k, 2, 3) * 0.5, 0.35 + hh(k, 5, 3) * 0.5)], u => 0.78 * (1 - u * u), tg, P(a, 1, 0).map((v, c) => v - ank[c]), { ...ink, fine: fine(2), thin: true }); }
}
// юбка складками: клинья накрест, по краю — лоскуты цепочек в два слоя, концы загнуты
function skirtForm(m, X) {
  const { R, sim, run } = X, P = R.P, n = DAG_N, K = n * 2, ink = k => (k % 2 ? CLOTH_R : CLOTH), ph = -Math.PI / n;
  const ring = (r, y, fl) => Array.from({ length: K }, (_, k) => { const u = ph + k / K * TAU, q = r * (1 + (k % 2 ? fl : -fl)); return run ? rimPt(P, u, q, y) : [P.hip + Math.sin(u) * q, y + P.by, Math.cos(u) * q * HEM_SZ]; });
  const one = m.id(); m.loft([ring(HEM_R, HEM_Y, 0.1), ring(5.3, 18.7, 0.08), ring(4.3, 20.4, 0.05), ring(3.25, 22.2, 0.02)], { ...CLOTH, id: one, gores: k => ink(k >> 1) });
  const strip = (ch, u, w, ink2, a, b, tag) => {
    const out = [Math.sin(u), 0, Math.cos(u)], side = [Math.cos(u), 0, -Math.sin(u)], top = run ? rimPt(P, u, tag, HEM_Y + 1.5) : [P.hip + Math.sin(u) * tag, HEM_Y + 1.5 + P.by, Math.cos(u) * tag * HEM_SZ], pts = curl(spline([top, ...ch.points()], fine(3)), side.map(v => -v), a, 0.35);
    const floor = 0.35 + 0.45 * P.sit; for (const p of pts) if (p[1] < floor) p[1] = floor;
    m.leaf(pts, q => w * Math.min(1, 0.3 + q * 3) * (1 - Math.pow(q, 1.7)) * (0.82 + 0.4 * Math.sin(q * Math.PI)), side, out, { ...ink2, fold: 0.5, thin: far });
    if (b) { const e = tipOf(pts); jingle(m, e[0], e[1] - 0.35, e[2], 0.46); }
  };
  sim.lines.forEach((ch, k) => strip(ch, lineAt(k), 1.15, CLOTH, 0.5 + hh(k, 3, 8) * 1.3, false, HEM_R - 2.6));
  sim.dags.forEach((ch, k) => strip(ch, dagAt(k), 1.5, { ...ink(k), id: one }, 1.1 + hh(k, 7, 8) * 1.6, dagLen(k) > 5.6, HEM_R - 2.2));
}
// камзол: грудь, спина чуть сутулая, талия узкая; низ собран в складки под поясом; три пуговицы, ворот — отдельно
const TORSO = [[21.4, -0.1, 3.15, 2.45], [22.6, -0.3, 2.7, 2.1], [24.4, -0.35, 3.0, 2.3], [26.8, 0.0, 3.8, 2.75], [28.8, 0.55, 4.3, 2.95], [30.4, 1.15, 4.1, 2.65], [31.6, 1.8, 2.9, 2.1], [33.4, 2.5, 1.7, 1.55]];
const torsoAt = y => { let i = 0; while (i < TORSO.length - 2 && y > TORSO[i + 1][0]) i++; const a = TORSO[i], b = TORSO[i + 1], w = smooth01((y - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(c => a[c] + (b[c] - a[c]) * w); };
function torsoForm(m, dHip, dSh) {
  const K = 14, rings = [], sx = y => dHip + (dSh - dHip) * smooth01((y - 21.6) / 9), ring = (y, e, f) => { const [z0, rx, rz] = torsoAt(y), x0 = sx(y); return Array.from({ length: K }, (_, k) => { const a = k / K * TAU, q = f ? f(k, Math.cos(a)) : 1; return [x0 + Math.sin(a) * (rx + e) * q, y, z0 + Math.cos(a) * (rz + e) * q]; }); };
  for (let y = 21.4; y <= 33.41; y += 1.0) { const g = Math.max(0, 1 - (y - 21.4) / 4) * 0.05, hump = 0.24 * bump(y, 29.6, 2.2), brisket = 0.06 * bump(y, 27.4, 1.6); rings.push(ring(y, 0, (k, c) => 1 + (k % 2 ? g : -g) + hump * Math.max(0, -c) + brisket * Math.max(0, c))); }
  m.loft(rings, { ...CLOTH, tone: 0.17 });
  m.loft([[22.0, 0.12], [22.35, 0.34], [23.0, 0.34], [23.35, 0.12]].map(([y, e]) => ring(y, e)), { ...DARK, tone: 0.3, hatch: 'ring' });   // пояс
  { const x = sx(22.7); m.box(x - 0.62, 22.2, 2.15, x + 0.62, 23.2, 2.45, { ...BONE_D, id: m.id() }); m.box(x - 0.3, 22.48, 2.3, x + 0.3, 22.92, 2.52, { ...NIGHT, id: m.id() }); }
  for (const y of [25.0, 27.0, 29.0]) { const [z0, , rz] = torsoAt(y); jingle(m, sx(y), y, z0 + rz * 1.05, 0.42); }
}
// рука: рукав одной линией от плеча до запястья — с буфом, локтем и сборкой; от предплечья — раструб лентой; рваная манжета; кисть
const ARM_R = knots([[0, 1.0], [0.07, 1.62], [0.16, 1.68], [0.34, 1.18], [0.5, 1.06], [0.56, 1.16], [0.7, 1.12], [0.86, 0.78], [1, 0.56]]);
function armForm(m, arm, X, ai) {
  const { dir, A, B, C: Cc, ax, pn, fw, curl: cu, point } = arm, ink = dir < 0 ? CLOTH_R : CLOTH, L3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const wr = L3(B, Cc, 0.86), elb = unit([0, 1, 2].map(c => B[c] - (A[c] + Cc[c]) / 2));                                                       // куда смотрит локоть
  const path = spline([[A[0] - dir * 1.3, A[1] + 0.35, A[2]], [A[0] + dir * 0.1, A[1] + 0.1, A[2]], L3(A, B, 0.5), L3(L3(A, B, 0.93), B, 0.6).map((v, c) => v - elb[c] * 0.12), L3(B, wr, 0.45), wr], fine(3));
  const one = m.id(); m.sweep(path, (u, a) => ARM_R(u) * (1 + 0.05 * Math.sin(u * 46)), round(8), { ...ink, id: one, front: elb.map(v => -v) });
  // раструб: ткань висит от предплечья, у корня шириной в него, книзу сходится; конец загнут, на нём бубенец
  const fo = unit([0, 1, 2].map(c => Cc[c] - B[c])), pts = curl(spline([L3(B, Cc, 0.3), ...X.sim.tippets[ai].points().slice(1)], fine(2)), fo, dir * 1.5, 0.45), e = tipOf(pts);
  m.leaf(pts, q => 2.1 * Math.pow(1 - q, 0.8) * (1 - 0.25 * Math.sin(q * Math.PI)) + 0.08, u => lerp3(fo, [dir * 0.5, 0, 0.86], Math.min(1, u * 1.2)), [dir, 0, 0], { ...ink, id: one, fold: 0.35, thin: far });
  jingle(m, e[0], e[1] - 0.4, e[2], 0.5);
  // манжета: рваные зубцы вокруг запястья, к кисти
  const F = framesOf([B, wr], elb)[0]; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, o = [0, 1, 2].map(c => F.f[c] * Math.cos(a) + F.r[c] * Math.sin(a)), tg = [0, 1, 2].map(c => -F.f[c] * Math.sin(a) + F.r[c] * Math.cos(a)), q = 1.3 + hh(k, ai, 3) * 0.4; m.leaf([[0.5, -0.5], [1.1, -0.1], [q, 0.25 + hh(k, ai, 7) * 0.4]].map(([r, t]) => [0, 1, 2].map(c => wr[c] + o[c] * r + F.t[c] * t)), u => 0.6 * (1 - u * u), tg, o, { ...BONE_D, hatch: 'along', fine: fine(2), thin: true }); }
  handForm(m, { Cc, wr, ax, pn, fw, cu, point, run: !!X.run });
}
// кисть: ладонь уже к запястью, пальцы длинные, с суставами; смыкаются на рукояти и раскрываются веером
function handForm(m, { Cc, wr, ax, pn, fw, cu, point, run }) {
  const V = (a, f, n) => [Cc[0] + ax[0] * a + fw[0] * f + pn[0] * n, Cc[1] + ax[1] * a + fw[1] * f + pn[1] * n, Cc[2] + ax[2] * a + fw[2] * f + pn[2] * n], gid = m.id(), ink = { ...SKIN, id: gid };
  m.sweep([wr, V(0, -0.35, 0), V(0, 0.35, 0), V(0, 0.85, 0)], (u, a) => [knots([[0, 0.45], [0.4, 0.8], [0.8, 0.95], [1, 0.72]])(u), knots([[0, 0.42], [0.5, 0.46], [1, 0.34]])(u)], 7, { ...ink, front: pn, cap: 'b', fine: 2 });
  const mix = (o, c) => o + (c - o) * cu, fr = knots([[0, 0.26], [0.33, 0.25], [0.4, 0.21], [0.66, 0.22], [0.74, 0.17], [1, 0.07]]);
  for (let f = 0; f < 4; f++) {                                                                       // пальцы: мизинец … указательный (последний — под ножом)
    const t = f - 1.5, a0 = t * 0.46, len = (1.34 - Math.abs(t) * 0.14), up = f === 3 ? point : 0, sx = (v, w) => v + (w - v) * up;
    m.sweep([V(a0, 0.55, 0), V(sx(a0 + mix(0.3 + t * 0.12, 0), a0), sx(0.6 + mix(0.85, 0.5) * len, 1.7), sx(mix(-0.12, 0.42), 0)),
      V(sx(a0 + mix(0.75 + t * 0.3, 0), a0), sx(0.6 + mix(1.65, 0.3) * len, 2.9), sx(mix(-0.05, 1.2), 0)), V(sx(a0 + mix(1.2 + t * 0.5, 0), a0), sx(0.6 + mix(2.35, -0.45) * len, BAL.TIP[1]), sx(mix(0.35, 1.25), 0))], run && up ? u => fr(u) * (1 + 0.55 * up) : fr, round(5), { ...ink, id: m.id(), fine: fine(2) });   // говорит на бегу — палец потолще: он-то и должен быть виден
  }
  m.sweep([V(0.6, -0.3, 0.1), V(0.95 + mix(0.55, 0), mix(-0.1, -0.2), mix(0.75, 0.9)), V(0.95 + mix(1.35, -0.2), mix(0.15, 0.5), mix(1.35, 1.35))], u => 0.3 - 0.18 * u, round(5), { ...ink, id: m.id(), fine: fine(2) });   // большой
}
// хвост с лезвием
function tailForm(m, X) {
  const pts = X.sim.tail.points(), a = pts[pts.length - 2], e = pts[pts.length - 1]; if (X.sim.g) for (const p of pts) p[1] = Math.max(p[1], Math.min(4, X.sim.g(p[0], p[2])) + 0.55);
  { const q = pts.map((p, k) => (k && k < pts.length - 1 ? [0, 1, 2].map(c => pts[k - 1][c] * 0.28 + p[c] * 0.44 + pts[k + 1][c] * 0.28) : p)); m.sweep(spline(q, fine(3)), u => 0.78 - 0.45 * u, 6, { ...CLOTH, hatch: 'ring', slant: 0.4 }); }
  let d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; const dl = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / dl, d[1] / dl, d[2] / dl];
  const sl = Math.hypot(d[0], d[1]), w = sl < 0.05 ? [1, 0, 0] : [d[1] / sl, -d[0] / sl, 0];
  const at = (f, g) => [e[0] + d[0] * f + w[0] * g, Math.max(0.08, e[1] + d[1] * f + w[1] * g), e[2] + d[2] * f + w[2] * g], id = m.id();
  for (const g of [1, -1]) { const L = [at(-0.6, 0), at(0.5, 1.15 * g), at(1.5, 1.45 * g), at(3.1, 0.75 * g), at(5.0, 0)], ink = { ...(g > 0 ? STEEL : STEEL_D), id }; m.tri(L[0], L[1], L[4], ink); m.tri(L[1], L[2], L[4], ink); m.tri(L[2], L[3], L[4], ink); }
}
// ── голова: лежит готовой формой (собрана раз), на место ставится поворотом ──
// лицо — череп в белилах: высота y от подбородка до лба, поперёк s (−1…1); глубина — надбровье, скулы, впалые щёки, подбородок вперёд
const FACE = { Y0: 34.3, Y1: 42.0, W: knots([[0, 0.85], [0.1, 1.45], [0.25, 2.25], [0.45, 2.95], [0.62, 3.2], [0.85, 2.95], [1, 2.4]]) };
const faceZ = (x, y) => {
  const v = Math.max(0, Math.min(1, (y - FACE.Y0) / (FACE.Y1 - FACE.Y0))), w = FACE.W(v), s = Math.max(-1, Math.min(1, x / w)), e = Math.abs(s);
  return 4.45 - 1.7 * e * e * e * e - 0.7 * e * e + 1.0 * bump(v, 0.03, 0.11) - 0.5 * bump(v, 1.0, 0.2) + 0.85 * bump(v, 0.755, 0.07) * (1 - bump(e, 0, 0.12) * 0.35) + 0.62 * bump(v, 0.46, 0.09) * bump(e, 0.6, 0.2)
    - 1.0 * bump(v, 0.61, 0.095) * bump(e, 0.46, 0.2) - 0.7 * bump(v, 0.27, 0.11) * bump(e, 0.8, 0.2) + 0.55 * bump(v, 0.22, 0.12) * bump(e, 0, 0.45) + 0.8 * bump(v, 0.55, 0.1) * bump(e, 0, 0.1);
};
// где на лице тень: виски, под надбровьем, впалые щёки, под скулой — там белила дают лечь штриху
const faceDip = (x, y) => { const v = (y - FACE.Y0) / (FACE.Y1 - FACE.Y0), e = Math.abs(x / FACE.W(v)); return Math.min(1, 1.0 * bump(v, 0.3, 0.1) * bump(e, 0.86, 0.22) + 0.8 * bump(v, 0.8, 0.1) * bump(e, 0.98, 0.2) + 0.7 * bump(v, 0.61, 0.12) * bump(e, 0.46, 0.26) + 0.5 * bump(v, 0.05, 0.06) * bump(e, 0.9, 0.4)); };
function buildFace(m, blink) {
  const J = 15, K = 13, id = m.id(), SKULL = { tone: 1, code: 0, emis: 0.5, hatch: 'ring', id };
  const rings = Array.from({ length: J }, (_, j) => { const v = j / (J - 1), y = FACE.Y0 + v * (FACE.Y1 - FACE.Y0), w = FACE.W(v); return Array.from({ length: K }, (_2, k) => { const s = Math.sin((k / (K - 1) - 0.5) * Math.PI), x = s * w; return [x, y, faceZ(x, y)]; }); });
  m.loft(rings, { ...SKULL, open: true, inks: (k, j) => { const [x, y] = rings[j][k], q = faceDip(x, y); return { tone: 1 - 0.25 * q, emis: 0.5 - 0.3 * q }; } });
  m.loft([rings[0], rings[0].map(([x, y, z]) => [x * 1.05, y - 0.22, 1.7 + (z - 1.7) * 0.72]), rings[0].map(([x, y, z]) => [x * 1.7, y - 0.35, 1.5 + (z - 1.7) * 0.12])], { ...SKULL, tone: 0.72, emis: 0.12, open: true });   // донце челюсти: от подбородка к горлу
  const N = { ...NIGHT, id: m.id() }, Rd = { ...RED_S, id: m.id() }, on = (h = 0.06) => (x, y) => faceZ(x, y) + h;
  // глазницы: тёмные, неровные, как у черепа; дно плоское — по краю
  const eye = (cx, ragged) => disc(cx, 39.05, 1.18, 1.12, 11).map(([x, y], k) => [x + (hh(k, cx, 4) - 0.5) * ragged, y + (hh(k, cx, 9) - 0.5) * ragged]), flat = h => (x, y) => { const e = Math.abs(x); return 4.95 + h - 0.16 - 0.06 * e - 0.15 * e * e; };
  const E1 = eye(-1.52, 0.22), E2 = eye(1.52, 0.22); spot(m, E1, flat(0.16), N);
  spot(m, [[-1.7, 38.0], [-1.34, 38.0], [-1.34, 40.1], [-1.7, 40.1]], flat(0.24), Rd); spot(m, [[-2.2, 39.3], [-0.86, 39.3], [-0.86, 39.64], [-2.2, 39.64]], flat(0.24), Rd);   // крест — латинский, длинной ногой
  if (blink) spot(m, [[0.45, 38.95], [2.6, 38.95], [2.6, 39.25], [0.45, 39.25]], flat(0.2), N);
  else { spot(m, E2, flat(0.16), N); spot(m, disc(1.72, 38.9, 0.3, 0.3, 6), flat(0.26), Rd); }                                                                                  // правый — чёрный с красной искрой
  spot(m, [[-0.5, 37.05], [-0.12, 36.95], [0, 37.2], [0.12, 36.95], [0.5, 37.05], [0.2, 38.0], [0, 38.3], [-0.2, 38.0]], on(0.1), N);                                          // нос черепа — сердечком
  // улыбка-шрам — форма: от скулы до скулы, зубы в ряд, губы киноварью; лежит на лице, повторяя его округлость
  const WM = 2.85, yU = x => 35.8 + 2.9 * Math.pow(Math.abs(x) / WM, 1.7), yL = x => yU(x) - 1.05 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / WM, 2.6)), 0.55);
  const strip = (lo, hi, z, ink, n = 16) => m.loft(Array.from({ length: n + 1 }, (_, i) => { const x = (i / n * 2 - 1) * WM, a = lo(x), b = hi(x); return [0, 1, 2].map(k => { const y = a + (b - a) * k / 2; return [x, y, faceZ(x, y) + z]; }); }), { ...ink, open: true });
  const lip = x => 0.25 * (1 - 0.45 * Math.pow(Math.abs(x) / WM, 3));
  strip(yL, yU, 0.07, { tone: 1, code: C.BONE, emis: 0, id });
  for (let k = 0; k < 9; k++) { const x = (k - 4) * 0.55, a = yL(x), b = yU(x), y = q => a + (b - a) * q; for (let i = 0; i < 2; i++) { const y0 = y(i / 2), y1 = y((i + 1) / 2); m.quad([x - 0.06, y0, faceZ(x, y0) + 0.12], [x + 0.06, y0, faceZ(x, y0) + 0.12], [x + 0.06, y1, faceZ(x, y1) + 0.12], [x - 0.06, y1, faceZ(x, y1) + 0.12], N); } }
  strip(x => yU(x) - lip(x) * 0.7, x => yU(x) + lip(x), 0.16, Rd); strip(x => yL(x) - lip(x), x => yL(x) + lip(x) * 0.45, 0.16, Rd);
}
function buildHood(m) {
  const K = 16, seam = k => (k >= K / 2 ? CLOTH_R : CLOTH), rings = [];
  for (let j = 0; j <= 10; j++) { const u = j / 10, y = 33.4 + u * 11.3, r = hoodR(Math.max(34.2, Math.min(44.79, y))) || 0.3, z0 = 0.7 - 0.9 * smooth01(u * 1.4) + 0.5 * u * u, deep = 0.78 + 0.3 * bump(y, 40.8, 2.8);
    rings.push(Array.from({ length: K }, (_, k) => { const a = k / K * TAU, c = Math.cos(a), q = r * (1 + (k % 2 ? 0.03 : -0.03) * (1 - 0.5 * u)); return [Math.sin(a) * q * (1 - 0.06 * Math.max(0, -c)), y, z0 + c * q * (c < 0 ? deep : 0.72)]; })); }
  m.loft(rings, { ...CLOTH, gores: seam });
  // край капюшона — валиком вокруг лица: накрест, как и сам
  const edge = Array.from({ length: 25 }, (_, k) => { const a = k / 24 * TAU, v = 0.5 - 0.5 * Math.cos(a), y = FACE.Y0 - 0.75 + v * (FACE.Y1 - FACE.Y0 + 0.85), w = FACE.W(v) + 0.12; return [Math.sign(Math.sin(a) || 1) * Math.min(w, Math.abs(Math.sin(a)) * w * 1.35 + 0.02), y, 2.75 + 0.45 * bump(v, 0.5, 0.5) - 1.1 * bump(v, 0, 0.16)]; });
  m.sweep(edge.slice(0, 13), 0.5, 6, { ...CLOTH, hatch: 'ring' }); m.sweep(edge.slice(12), 0.5, 6, { ...CLOTH_R, hatch: 'ring' });
}
// корона — старая, мятая, набекрень поверх капюшона (слово автора 11.12): обод в заплатах, пять зубцов с шишками — один погнут, один
// обломан; камни — тёмные гнёзда, спереди — киноварь
function buildCrown(m) {
  m.push().move(0.2, 42.7, -0.1).rotZ(-0.13).rotX(0.06).scale(0.8);
  const CR = 5.0, CZ = 0.9, n = 15, METAL = k => ({ ...T(0.52 + hh(k, 3, 9) * 0.28), hatch: 'ring' }), wob = k => 1 + (hh(k % n, 4, 4) - 0.5) * 0.05;
  const hoop = (y, r) => Array.from({ length: n }, (_, k) => { const u = k / n * TAU; return [Math.sin(u) * r * wob(k), y + (hh(k, 8, 2) - 0.5) * 0.12, Math.cos(u) * r * CZ * wob(k)]; });
  m.loft([hoop(0, CR - 0.25), hoop(0.45, CR + 0.08), hoop(0.7, CR - 0.08), hoop(1.75, CR - 0.05), hoop(2.0, CR + 0.1), hoop(2.5, CR - 0.15)], { ...T(0.62), hatch: 'ring', inks: (k, j) => METAL(k + (j === 2 ? 0 : 40)) });
  m.loft([hoop(2.5, CR - 0.55), hoop(0.2, CR - 0.6)], { ...NIGHT, tone: 0.05 });
  for (let k = 0; k < 5; k++) {
    const u = k / 5 * TAU, sx = Math.sin(u), cz = Math.cos(u), rad = [sx, 0, cz * CZ], tan = [cz, 0, -sx * CZ], base = [sx * (CR - 0.1), 2.3, cz * (CR - 0.1) * CZ];
    const broken = k === 3, bent = k === 1, h = broken ? 1.5 : 4.0 + hh(k, 2, 5) * 0.6, out = bent ? 2.1 : 0.45, tip = [base[0] + sx * out + (broken ? cz * 0.5 : 0), 2.4 + h * (bent ? 0.7 : 1), base[2] + cz * out * CZ - (broken ? sx * 0.5 : 0)];
    const mid = [0, 1, 2].map(c => base[c] * 0.5 + tip[c] * 0.5 - (c === 1 ? 0 : rad[c] * 0.25));
    m.sweep(spline([base, mid, tip], 3), q => [(broken ? 0.85 : 1.15) * Math.pow(1 - q, 1.25) + 0.12, 0.3 * (1 - q) + 0.1], 6, { ...METAL(k + 7), front: rad });
    if (!broken) orb(m, tip[0], tip[1] + 0.3, tip[2], 0.58, 7, BONE);
    const gx = sx * (CR + 0.12), gz = cz * (CR + 0.12) * CZ, g = Array.from({ length: 6 }, (_, i) => { const q = i / 6 * TAU; return [gx + tan[0] * Math.cos(q) * 0.55, 1.22 + Math.sin(q) * 0.62, gz + tan[2] * Math.cos(q) * 0.55]; });
    m.poly(g, { ...(k === 0 ? RED_S : NIGHT), id: m.id() });
    const u2 = (k + 0.5) / 5 * TAU, s2 = Math.sin(u2), c2 = Math.cos(u2), b2 = [s2 * (CR - 0.1), 2.3, c2 * (CR - 0.1) * CZ];                       // между зубцами — низкие зубчики
    m.sweep([b2, [b2[0] + s2 * 0.1, 3.1, b2[2] + c2 * 0.1 * CZ], [b2[0] + s2 * 0.2, 3.9, b2[2] + c2 * 0.2 * CZ]], q => [0.75 * (1 - q) + 0.08, 0.24 * (1 - q) + 0.08], 5, { ...METAL(k + 13), front: [s2, 0, c2 * CZ] });
  }
  m.pop();
}
// правый глаз — в ту единственную минуту, когда W смотрит на съевшего (eattrip.js gazeOf): вместо чёрной глазницы с искрой — дневное небо, то самое, что было в лужах первого дождя (C.DAY, rainfall.js
// dayTone) и «которого над миром больше нет». Раскрывается от середины. k — 0…1
function skyEye(m, k) { spot(m, disc(1.52, 39.05, 1.06 * k, 1.0 * k, 12), (x, y) => { const e = Math.abs(x); return 4.95 + 0.34 - 0.16 - 0.06 * e - 0.15 * e * e; }, { tone: 0, code: C.DAY, emis: 0, id: m.id() }); }
const headTpl = blink => { const c = headTpl.is || (headTpl.is = {}); if (!c[blink]) { const t = new Mesh(); buildHood(t); buildFace(t, !!blink); buildCrown(t); c[blink] = t; } return c[blink]; };
// жабо: рваное, мелкой складкой; под ним ворот — десять лоскутов по плечам, красный через чёрный, концы загнуты, на нитках бубенцы
const ruffTpl = () => { if (ruffTpl.is) return ruffTpl.is; const m = new Mesh(), K = 40, y = 33.2;
  const ring = (r, h, torn) => Array.from({ length: K }, (_, k) => { const a = k / K * TAU, q = r - (torn ? (hh(k >> 1, 3, 11) < 0.3 ? 0.9 : hh(k, 5, 11) * 0.4) : 0); return [Math.sin(a) * q, y + (k % 2 ? h : -h) - 0.16 * (r - 1.7), Math.cos(a) * q * 0.92 + 0.3]; });
  m.loft([ring(1.5, 0.05), ring(2.8, 0.5), ring(4.1, 0.66), ring(4.95, 0.76, true)], { ...BONE, tone: 0.88, emis: 0.12, hatch: 'along' }); return (ruffTpl.is = m); };
const capeTpl = () => { if (capeTpl.is) return capeTpl.is; const m = new Mesh();
  for (let k = 0; k < COLLAR_N; k++) {
    const u = k / COLLAR_N * TAU, s = Math.sin(u), c = Math.cos(u), P = (r, y, z = CAPE.SZ) => [s * r, y, c * r * z], w = s * s, pts = spline([P(2.0, 32.7), P(4.1 + 0.5 * w, 31.7 + 0.9 * w), P(5.7 + 0.9 * w, 30.4 + 1.3 * w), P(CAPE.R + 1.0 * w, CAPE.Y + 0.7 * w)], 3);
    m.leaf(pts, q => 1.75 * (1 - Math.pow(q, 1.8)) * (1 + 0.35 * Math.sin(q * Math.PI)), [c, 0, -s * CAPE.SZ], [s, 0.6, c], { ...(k % 2 ? CLOTH_R : CLOTH), fold: 0.3 });
  }
  return (capeTpl.is = m); };

// фигура в своих осях: ноги на земле в начале, лицом по +z; head — поворот головы (тело стоит как стоит);
// sim — её цепочки (makeWSim, stepWSim); без них — честный покой на шаге tk. Высоты — BODY: земля — ноль, подбородок — 34, зубцы короны — 48
export function buildW(m, tk, head = 0, sim = null) {
  if (!sim) sim = settleWSim(makeWSim(), tk, head);
  far = !!sim.far;
  const run = runOf(sim), R = wRoots(tk, head, sim.jug, run), { hip, tc, hx, by, bow } = R.P, X = { R, sim, run, tk }, st = sim.jug, sit = R.P.sit;
  // ноги: левая (для смотрящего) серая, правая чёрная (слово автора 11.12: «штаны без ромбов, просто серо-чёрные»); башмаки — киноварь и ночь
  const legs = run ? R.P.legs : [-1, 1].map(side => { const L = standLeg(side, hip, by * (1 - sit)), k = sit, mixk = (a, b) => a + (b - a) * k; return { ...L, hip: [L.hip[0], BODY.HIP + by, 0], knee: [mixk(L.knee[0], side * SIT.KNEE[0]), mixk(L.knee[1], SIT.KNEE[1]), mixk(L.knee[2], SIT.KNEE[2])], ank: [mixk(L.ank[0], side * 3.9), L.ank[1], mixk(L.ank[2], 6.4)] }; });
  legs.forEach((L, i) => {
    const mid = [0, 1, 2].map(c => (L.hip[c] + L.ank[c]) / 2), bent = [0, 1, 2].map(c => L.knee[c] - mid[c]), toe = [L.out, 0, L.fwd], bl = Math.hypot(...bent), front = unit([0, 1, 2].map(c => bent[c] * Math.min(1, bl) + toe[c] * 0.4)), ink = i ? CLOTH : CLOTH_R;
    const ca = Math.cos(L.al), sa = Math.sin(L.al), cf = Math.cos(L.fl), sf = Math.sin(L.fl), al = Math.hypot(L.out, L.fwd) || 1, ox = L.out / al, oz = L.fwd / al;
    // земля под ступнёй и под носком (sim.g — главный цикл): на склоне башмак лежит по склону, а не уходит в него
    const lay = (x, z) => (sim.g ? Math.max(-4, Math.min(4, sim.g(x, z))) : 0), gA = lay(L.ank[0], L.ank[2]), gB = lay(L.ank[0] + ox * 8, L.ank[2] + oz * 8), up = Math.max(0, lay(L.ank[0] + ox * 4, L.ank[2] + oz * 4) - (gA + gB) / 2), g0 = gA + up, gT = gB + up, ank = [L.ank[0], L.ank[1] + g0, L.ank[2]], knee = [L.knee[0], L.knee[1] + g0 * 0.5, L.knee[2]];
    legForm(m, L.hip, knee, ank, front, i ? LEG_N : LEG_G);
    const at = (t, y) => { let u = t, v = y - ANKLE; if (t > 3) { const a = u - 3, b = v + 1; u = 3 + a * cf - b * sf; v = -1 + a * sf + b * cf; } const f = u * ca + v * sa, h = v * ca - u * sa; return [ank[0] + ox * f, ank[1] + h + (gT - g0) * Math.max(-0.2, f / 8), ank[2] + oz * f]; };
    shoeForm(m, at, [oz, 0, -ox], ink);
    cuffForm(m, ank, [0, 1, 2].map(c => knee[c] - ank[c]), [ox, 0, oz], [oz, 0, -ox], ink);
  });
  tailForm(m, X); skirtForm(m, X);
  m.push(); if (run) lean3(m, R.P); m.move(tc, by, 0); torsoForm(m, hip - tc, R.P.sh - tc); m.pop();
  m.sweep([turn3([tc, 31.4 + by, 0], run ? R.P.piv : [tc, 22, 0], run ? R.P.lean : 0, run ? R.P.tw : 0), [hx, NECK + 1.4 + (run ? R.P.hb : by), (run ? R.P.hz : 0) + BODY.FWD]], 1.5, 7, { ...CLOTH, cap: '' });
  R.arms.forEach((arm, ai) => armForm(m, arm, X, ai));
  // ── голова: поворачивается на шее, тело стоит; ворот — вполовину ──
  m.push(); if (run) m.move(hx, R.P.hb + NECK, R.P.hz + BODY.FWD); else m.move(hx, by + NECK, BODY.FWD);
  m.rotY(head).rotX(bow).move(0, -NECK, 0);
  m.push().rotY(-head * 0.5); if (run) m.move(0, COLLAR_Y, 0).rotY(R.P.tw * 0.5).rotX(R.P.lean * 0.6).move(0, -COLLAR_Y, 0); else m.move(R.P.sh - hx, 0, 0); m.move(0, 0, -BODY.FWD * 0.6);
  m.stamp(capeTpl()).stamp(ruffTpl()); m.pop();
  m.push().move(0, NECK, 0).scale(BODY.HEAD).move(0, -NECK, 0).stamp(headTpl(tk % 900 < 6 && !(run && run.e > 0) && !(sim.sky > 0) ? 1 : 0)); if (sim.sky > 0) skyEye(m, sim.sky); m.pop(); m.pop();
  // вне головы, в осях фигуры: бубенцы ворота на нитках и хвосты колпака из-под короны — левый киноварь, правый ночь
  for (let k = 0; k < COLLAR_N; k++) { const b = sim.collar[k].point(1); jingle(m, b[0], b[1], b[2], 0.42); }
  sim.tails.forEach((ch, i) => {
    const pts = [R.tails[i][0], R.tails[i][2], ...ch.points()], e = pts[pts.length - 1];
    m.sweep(spline(pts, fine(3)), HORN_R, round(8), { ...(i === 0 ? CLOTH_R : CLOTH), hatch: 'ring', slant: 0.25, front: [0, 0, 1] });
    jingle(m, e[0], e[1] - 0.6, e[2], 0.72);
  });
  // каскад: три вещи накрест из руки в руку (wThing): летит — одной тяжестью, вертится вокруг своей середины;
  // в руке — лежит рукоятью в хвате и идёт с кистью; с остановки две в одном кулаке — веером. Нож на пальце стоит
  // остриём на кончике указательного и клонится, как маятник; у огня оружие стоит воткнутым в землю у бёдер
  const belt = run ? Math.max(run.w, run.e) : 0;             // на бегу каскада нет: три вещи — за поясом, за спиной
  if (belt > 0) runBelt(m, R.P, belt);
  if (belt < 1) { const inHand = { '-1': 0, '1': 0 }, things = [0, 1, 2].map(i => wThing(i, tk, st)).map((th, i) => ({ th, i })).sort((a, b2) => (b2.th.first ? 1 : 0) - (a.th.first ? 1 : 0));
    const stuck = planted(st);
    for (const { th, i } of things) {
      const kind = kindOf(i, th);
      if (th.in) {
        const arm = R.arms[th.in < 0 ? 0 : 1], n = inHand[th.in]++;
        if (stuck) {                                                                   // в земле: там, где кулак его оставил
          const ang = REST.ang(th.in) - th.in * n * 0.4, q = JUG.u(ang), g = REST.pos(th.in);
          m.push().move(g[0] + q[0] * JUG.GRIP, PLANT_Y + q[1] * JUG.GRIP, g[2] + n * 0.5).rotZ(ang);
        } else if (arm.point > 0 && n === 0) {                                         // на пальце: остриё на кончике, рукоять кверху
          const [tx, tz] = arm.tilt, al = Math.hypot(Math.sin(tx), 1, Math.sin(tz)), axis = [Math.sin(tx) / al, 1 / al, Math.sin(tz) / al], w = arm.point, q = JUG.u(arm.ang);
          const grip = [arm.H[0] + q[0] * JUG.GRIP, arm.H[1] + q[1] * JUG.GRIP, arm.H[2]], stand = [0, 1, 2].map(k => arm.tip[k] + axis[k] * BAL.LEN);
          let a0 = arm.ang % TAU; if (a0 < 0) a0 += TAU;                                // переворот — короткой дорогой: остриём вниз
          m.push().move(grip[0] + (stand[0] - grip[0]) * w, grip[1] + (stand[1] - grip[1]) * w, grip[2] + (stand[2] - grip[2]) * w).rotX(tz * w).rotZ(a0 + (1.5 * Math.PI - tx - a0) * w);
        } else {                                                                       // вторая вещь в кулаке расходится веером за восемь шагов после ловли; пустили каскад — веер сходится
          const go = st && st.start !== null && st.start !== undefined && tk >= st.start ? 1 - smooth01((tk - st.start) / 10) : 1, fan = n * go * (th.since === undefined ? 1 : smooth01(th.since / 8));
          const ang = arm.ang - th.in * fan * 0.4, q = JUG.u(ang); m.push().move(arm.H[0] + q[0] * JUG.GRIP, arm.H[1] + q[1] * JUG.GRIP, arm.H[2] + fan * 0.5).rotZ(ang);
        }
      } else m.push().move(tc + th.mid[0], th.mid[1] + by, th.mid[2] + (i - 1) * 0.12).rotZ(th.ang);
      if (belt) m.scale(1 - belt);
      (WEAPON[kind] || WEAPON['кинжал'])(m);
      m.pop();
    }
  }
  // кость — в руке и в полёте к огню (у огня, «подкладывают по кости»)
  if (st && st.fire && st.tossAt !== null && st.tossAt !== undefined) {
    const bn = tossBone(tk - st.tossAt, st.fire);
    if (bn) { m.push().move(bn.pos[0], bn.pos[1], bn.pos[2]).rotY(0.4).rotZ(bn.ang); bone(m); m.pop(); }
  }
  return m;
}
