// ═══════════════════════════════════════
// W — фигура объёмом: руки и каскад, нож на пальце, посадка у огня, бег у края, всё, что на нём висит, и он сам.
// ═══════════════════════════════════════
import { Chain, outOfEllipse } from './phys.js';
import { STRIDE } from './edgew.js';
import { JUGGLE } from '../src/sprites/npcs/jester.js';
import { C } from './mesh.js';
import { hh, TAU, BONE, BONE_D, NIGHT, DARK, RED, RED_S, WOOD, STEEL, STEEL_D, IRON, T, spot, disc, bell, bone } from './inks.js';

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
  const TH = d => [d * 6.0, 17.6, 7.4], CA = d => [d * 10.8, 19.2, 7.1], LO = d => [d * 8.8, 16.3, 7.3], FO = d => [d * 7.0, 20.8, 7.4];
  const AT = d => Math.PI / 2 - 0.12 * d, AC = d => Math.PI / 2 - 0.42 * d, AL = d => Math.PI / 2 - 0.62 * d;                              // куда смотрит остриё: при броске, при ловле, в замахе
  const u = a => [Math.cos(a), Math.sin(a), 0];
  const mid = (p, a) => { const q = u(a); return [p[0] + q[0] * GRIP, p[1] + q[1] * GRIP, p[2]]; };                                         // середина вещи по хвату и углу
  const PT = d => mid(TH(d), AT(d)), PC = d => mid(CA(d), AC(d));
  const v0 = d => { const a = PT(d), b = PC(-d); return [(b[0] - a[0]) / FLY, (b[1] - a[1]) / FLY + G * FLY / 2, (b[2] - a[2]) / FLY]; };   // скорость броска рукой d
  const v1 = d => { const v = v0(-d); return [v[0], v[1] - G * FLY, v[2]]; };                                                              // скорость вещи, прилетающей в руку d
  const spin = d => (AC(-d) + d * TAU - AT(d)) / FLY;                                                                                      // вращение вещи, брошенной рукой d: один оборот по ходу
  return { S, CYC, CATCH, CARRY, G, GRIP, TH, CA, LO, FO, AT, AC, AL, PT, PC, v0, v1, spin, u, mid, GIVE: 0.42, WHIP: 0.5, L1: 7.2, L2: 7.0, SHO: d => [d * 6, 25, 0.4], POLE: d => [0.5 * d, -0.6, -0.62] };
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
const REST = { pos: d => [d * 8.6, 12.6, 2.6], ang: d => Math.PI / 2 - d * (Math.PI + 0.15) };            // руки вдоль тела, острия вниз
// насколько руки W сейчас опущены (0 — каскад, 1 — стоит с оружием в опущенных руках)
export function restOf(st, tk) {
  if (!st || st.stop === null || st.stop === undefined || tk < st.stop) return 0;
  const down = smooth01((tk - (st.stop + REST_DOWN)) / REST_BLEND);
  return st.start === null || st.start === undefined ? down : down * (1 - smooth01((tk - (st.start - REST_BLEND)) / REST_BLEND));
}
// кисть с учётом остановки: то же, что jugHand, плюс rest — насколько опущена
function restHand(d, tk, st) {
  const J = JUG, steady = jugHand(d, tk);
  if (!st || st.stop === null || st.stop === undefined || tk < st.stop || (st.start !== null && st.start !== undefined && tk >= st.start)) return { ...steady, rest: 0 };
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
export const BAL = { HAND: -1, T: 45, HOLD: 600, HOME: [-7.2, 21.0, 8.4], L: 12, W: 0.085, LEN: 7.4, TIP: [0.63, 3.5],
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
const SIT_DROP = 10.4, SIT_T = 80, HANDS_T = 45, PLANT_Y = 6.4, KNEE = [3.3, 8.2, 6.2], TOSS_T = 540, TOSS_FIRST = 200, TOSS_LEN = 145, TOSS_GRAB = 40, TOSS_REL = 88, TOSS_FLY = 50, TOSS_G = 0.03;
export const SIT = { DROP: SIT_DROP, T: SIT_T, HANDS_T, PLANT_Y, KNEE, TOSS_T, TOSS_FIRST, TOSS_LEN, TOSS_GRAB, TOSS_REL, TOSS_FLY, HAND: -1, PILE: [-10.6, 0, 4.6], FACE: 0.35 };
export const sitOf = st => (st && st.sit ? smooth01(st.sit) : 0), handsOf = st => (st && st.hands ? smooth01(st.hands) : 0);
export const planted = st => !!st && st.sit >= 1 && st.hands > 0;                             // оружие стоит в земле, руки свободны
// рука, бросающая кость: u — шагов от начала броска; места — над землёй, в осях фигуры. Колено → кости → замах → бросок → колено
function tossHand(u, fire) {
  if (u < 0 || u >= TOSS_LEN) return null;
  const d = SIT.HAND, f = Math.hypot(fire[0], fire[2]) || 1, fx = fire[0] / f, fz = fire[2] / f;
  const knee = [d * KNEE[0], KNEE[1] + 0.9, KNEE[2] + 0.2], pile = [SIT.PILE[0], 2.2, SIT.PILE[2]], back = [-6.6 - fx * 3.6, 14.2, 0.6 - fz * 3.6], rel = [-6.6 + fx * 5.2, 15.4, 0.6 + fz * 5.2], thru = [-6.6 + fx * 6.4, 12.4, 0.6 + fz * 6.4];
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
  let pos = [h.pos[0], Math.max(h.pos[1], PLANT_Y - by), h.pos[2]], ang = h.ang, curl = h.curl, hold = true;   // кулак — не ниже хвата воткнутого
  if (st.hands > 0) {
    const knee = [d * KNEE[0], KNEE[1] + 0.9 - by, KNEE[2] + 0.2];
    pos = pos.map((v, k) => mix(v, knee[k], g)); ang = mix(ang, Math.PI / 2 - d * 1.35, g); curl = mix(1, 0.32, Math.min(1, g * 3)); hold = false;
    const t = d === SIT.HAND && st.tossAt !== null && st.tossAt !== undefined && st.fire ? tossHand(tk - st.tossAt, st.fire) : null;
    if (t) { pos = [t.pos[0], t.pos[1] - by, t.pos[2]]; ang = t.ang; curl = t.curl; }
  }
  return { ...h, pos, ang, curl, hold };
}
// вещь с учётом остановки: { in — в чьей руке (0 — летит), mid, ang } — для летящей; для лежащей в руке — только in.
// kk — по какому броску считать, что это за вещь: пока она лежит с остановки, она та же, что была
export function wThing(i, tk, st) {
  const J = JUG, steady = jugThing(i, tk), has = v => v !== null && v !== undefined;
  if (!st || !has(st.stop) || tk < st.stop) return steady;
  const f = jugThing(i, st.stop);
  // после пуска: что по счёту брошено ещё до него — на самом деле не бросали: оно лежит в руке, куда «летит»
  if (has(st.start) && tk >= st.start) return steady.k * J.S < st.start ? { ...steady, in: steady.in === 0 ? -steady.from : steady.in, kk: f.k } : steady;
  if (f.in !== 0) return { ...f, first: true };                                                              // была в руке — в ней и осталась
  const dt = tk - f.k * J.S;
  if (dt >= FLY) return { ...f, in: -f.from, first: false };                                                 // долетела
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
  const still = Math.max(sit, bal), sw = Math.sin(tk * 0.0045) * (1 - 0.65 * still), hip = sw * (1 - sit), sh = -sw * 0.8, hd = Math.sin(tk * 0.0045 - 0.8) * (1 - 0.65 * still);
  // руки опущены — не приседает; сидя — таз у земли, плечи ещё ходят; с ножом на пальце голова чуть запрокинута.
  // Головы W не опускает никогда (слово автора 11.12)
  return { hip, sh, tc: (hip + sh) / 2, hx: sh + hd * 0.6, by: -0.28 * (0.5 - 0.5 * Math.cos(tk / THROW * TAU)) * (1 - rest) - SIT_DROP * sit, bow: -0.2 * bal, sit };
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
    const palm = [H[0] - pn[0] * 0.55 - fw[0] * 0.15, H[1] - pn[1] * 0.55 - fw[1] * 0.15, H[2] - pn[2] * 0.55 - fw[2] * 0.15];
    const sh = J.SHO(d), A = [P.tc + sh[0], sh[1] + P.by + 0.3 * Math.max(-1, Math.min(1, (hd.pos[1] - 17.5) / 5)), sh[2]];       // плечо чуть ходит за кистью
    const { E, C } = elbowOf(A, palm, J.L1, J.L2, J.POLE(d));
    const tip = [0, 1, 2].map(k => C[k] + ax[k] * BAL.TIP[0] + fw[k] * BAL.TIP[1]);   // кончик выставленного указательного
    return { dir: d, A, B: E, C, H, ax, pn, fw, curl: hd.curl, ang: hd.ang, hold: hd.hold, ph: hd.ph, point: pt, tilt: hd.tilt || [0, 0], tip };
  });
}
const NECK = 29.5;                                       // где голова W сидит на шее: вокруг этой высоты она наклоняется
const COLLAR_Y = 28;                                     // вокруг этой высоты ворот наклоняется на бегу
const COLLAR_N = 10, DAG_N = 10, HEM_R = 7.6, HEM_SZ = 0.72, HOOD = [[2.3, 29.5], [4.4, 31.2], [5.5, 33.5], [5.7, 38.6], [4.8, 40.8], [2.9, 42.0], [0, 42.6]];
const dagLen = k => 1.6 + hh(k, 4, 2) * 4.6, dagAt = k => -Math.PI / DAG_N + (k + 0.35 + hh(k, 6, 2) * 0.3) / DAG_N * TAU;
const hoodR = y => { for (let k = 0; k < HOOD.length - 1; k++) if (y <= HOOD[k + 1][1]) { const a = HOOD[k], b = HOOD[k + 1]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 0; };
// ── БЕГ (край мира, edgew.js; слово автора 28.11: «бегает вокруг … по траектории как собачка и резко останавливается») ──
// sim.run = { k, ph, stop }: k — сила бега 0…1 (от четверти — уже бег, без каскада; дальше растут размах и прыжок), ph — фаза шага в
// радианах (2π — два шага; идёт назад — бежит спиной вперёд), stop — встал как вкопанный. Нет sim.run — ни одной перемены.
// Счёт ноги — в осях фигуры от точки под тазом: опора короткая, стопа едет назад ровно с ходом земли (STRIDE — единиц на круг фазы
// при полной силе, edgew.js), остальное — полёт: задняя подбирается пяткой к тазу, колено выносится вперёд, стопа тянется к земле.
const RUN_L1 = 6.6, RUN_L2 = 7.0, ANKLE = 2.0, RUN_IN = 0.25;                                      // бедро, голень; щиколотка над подошвой; с какой силы это уже бег
// [доля круга, z, y щиколотки, стопа (рад; + — на носок), изгиб носка, скорость z]: ноль доли — середина опоры
const RUN_KEYS = [[-0.12, 6.76, 2.0, -0.12, 0], [-0.05, 1.65, 2.0, 0, 0], [0.05, -5.65, 2.7, 0.22, 0.22], [0.12, -10.76, 4.4, 0.9, 0.75], [0.21, -11.8, 9.2, 1.2, 0.7], [0.32, -8.2, 10.8, 1.3, 0.55],
  [0.44, -0.6, 8.2, 0.85, 0.3], [0.56, 6.0, 7.8, 0.3, 0.1], [0.68, 9.9, 6.8, -0.12, 0.15], [0.78, 8.9, 4.5, -0.3, 0.1], [0.88, 6.76, 2.0, -0.12, 0]];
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
const standLeg = (side, hip = 0, by = 0) => { const lx = hip + (side < 0 ? -2.6 : 3); return { side, hip: [hip + (side < 0 ? -2.2 : 2.4), 13.8 + by, 0], knee: [lx + side * 0.2, 8.3 + by * 0.5, 0.6 - by * 1.5], ank: [lx, ANKLE, 0.1], out: side * 0.78, fwd: 0.62, al: 0, fl: 0 }; };
// поза бега: P0 — прежняя поза (wPose), r — runOf. Отдаёт ту же позу с добавкой: ноги, наклон камзола, разворот таза, где голова
function runPose(P0, r) {
  if (r.e >= 1) return STAND_P;
  const { w, a, ph, dir } = r, f0 = ph / TAU, lift = Math.pow(a, 0.6), s = -Math.sin(ph + 0.2), q = w * (1 - r.e), bk = Math.max(0, -dir);   // s: +1 — левая нога впереди, −1 — правая; bk — спиной вперёд: вприсядку, нагнувшись к тому, кому говорит
  const hip = P0.hip * (1 - w) * (1 - r.e) - 0.45 * Math.cos(ph) * q, by = P0.by * (1 - w) * (1 - r.e) + ((0.2 - 2.0 * Math.cos(2 * ph)) * lift - 4.8 * bk) * q;
  const lean = (dir > 0 ? 0.31 * a * dir : 0.42 * bk) * q, tw = -0.34 * s * lift * q, pw = 0.3 * s * lift * q, pl = lean * 0.4;
  const P = { ...P0, hip, by, sh: P0.sh * (1 - q) + hip * q * 0.6, bow: P0.bow * (1 - q), lean, tw, pw, pl }; P.tc = (P.hip + P.sh) / 2;
  P.piv = [P.tc, 17.2 + by, 0]; P.pel = [hip, 14.6 + by, 0];
  const n = turn3([P0.hx * (1 - q) + P.sh * q, NECK + by, 0], P.piv, lean, tw); P.hx = n[0]; P.hb = n[1] - NECK; P.hz = n[2];
  P.legs = [-1, 1].map((side, i) => {
    const [z, y, al, fl] = runFoot(f0 + i * 0.5), from = standLeg(side, P0.hip, P0.by), to = standLeg(side), H = turn3([hip + side * 2.3, 13.8 + by, 0], P.pel, 0, pw), wx = side * 1.75 + hip * 0.4;
    const hipJ = [H[0], H[1], H[2] + side * -s * 0.5 * a], ank = [wx * (1 + 0.9 * bk), ANKLE + (y - ANKLE) * lift, z * a + 3.0 * bk];
    const { E, C: ft } = elbowOf(hipJ, ank, RUN_L1, RUN_L2, [side * 0.12, 0.25, 1]), up = lerp3(from.hip, hipJ, w), kn = lerp3(from.knee, E, w), an = lerp3(from.ank, ft, w), sw = { al: al * lift * w, fl: fl * lift * w };
    const yaw = lerp(Math.atan2(from.out, from.fwd), side * 0.14 + pw * 0.4, w), ya = lerp(yaw, Math.atan2(to.out, to.fwd), r.e);
    return { side, hip: lerp3(up, to.hip, r.e), knee: lerp3(kn, to.knee, r.e), ank: lerp3(an, to.ank, r.e), out: Math.sin(ya), fwd: Math.cos(ya), al: sw.al * (1 - r.e), fl: sw.fl * (1 - r.e) };
  });
  P.run = r; P.s = s * q * lift; P.ph = ph;
  return P;
}
// встал как вкопанный: обе ноги на земле, ни пошатывания, ни приседа
const STAND_P = { hip: 0, sh: 0, tc: 0, hx: 0, by: 0, bow: 0, sit: 0, lean: 0, tw: 0, pw: 0, pl: 0, piv: [0, 17.2, 0], pel: [0, 14.6, 0], hb: 0, hz: 0, s: 0, legs: [standLeg(-1), standLeg(1)], run: { w: 1, a: 1, ph: 0, dir: 1, e: 1 } };
// руки на бегу: согнуты в локте, ходят навстречу ногам — от бедра к груди; встал — по швам, ладонью к ноге
const armAxes = (d, fw, inw) => { const k = inw[0] * fw[0] + inw[1] * fw[1] + inw[2] * fw[2], pn = unit([inw[0] - fw[0] * k, inw[1] - fw[1] * k, inw[2] - fw[2] * k]); return { fw, pn, ax: [d * (pn[1] * fw[2] - pn[2] * fw[1]), d * (pn[2] * fw[0] - pn[0] * fw[2]), d * (pn[0] * fw[1] - pn[1] * fw[0])] }; };
const standArm = d => { const A = [d * 6, 25, 0.4], { E, C: p } = elbowOf(A, [d * 8.7, 11.5, 1.0], JUG.L1, JUG.L2, [0.5 * d, -0.1, -0.9]); return { dir: d, A, B: E, C: p, ...armAxes(d, unit([d * 0.04, -1, 0.06]), [-d, 0, 0]), curl: 0.34, point: 0, tilt: [0, 0], ang: 0, hold: false }; };
const STAND_ARMS = () => STAND_ARMS.is || (STAND_ARMS.is = [-1, 1].map(standArm));
const lift3 = (a, b, w) => { a.E = lerp3(a.E, b.E, w); a.C = lerp3(a.C, b.C, w); };
function runArms(P, old) {
  const r = P.run; if (r.e >= 1) return STAND_ARMS();
  return [-1, 1].map((d, i) => {
    const o = old[i], g = d * P.s, lo = [d * 2.0, -9.8, 2.2], fo = [d * -2.4, -2.6, 8.0], ba = [d * 4.0, -7.6, -6.8], m = [0, 1, 2].map(c => lo[c] + g * (fo[c] - ba[c]) / 2 + g * g * ((fo[c] + ba[c]) / 2 - lo[c]));   // мах: назад — к бедру, вперёд — к груди
    const sh = [P.tc + d * 6, 25 + P.by, 0.4], A0 = turn3(sh, P.piv, P.lean, P.tw), T0 = turn3([sh[0] + m[0], sh[1] + m[1], sh[2] + m[2]], P.piv, P.lean * 0.5, P.tw);
    const A = lerp3(o.A, A0, r.w), T = lerp3(o.C, T0, r.w), pole = [0.7 * d, -0.6, -0.6], one = elbowOf(A, T, JUG.L1, JUG.L2, lerp3(JUG.POLE(d), pole, r.w));
    const up = d < 0 ? Math.max(0, -r.dir) * r.w : 0; if (up > 0) { const o2 = P.ph * 0.5, hi = turn3([sh[0] - 1.5 + 1.6 * Math.cos(o2), sh[1] + 6.2 + 1.6 * Math.sin(o2), sh[2] + 6.4], P.piv, P.lean * 0.6, P.tw * 0.3); lift3(one, elbowOf(A, hi, JUG.L1, JUG.L2, [-1, -0.7, -0.1]), up); }   // спиной вперёд говорит: палец кружит — «ещё кружок»
    const F = armAxes(d, unit(lerp3(o.fw, unit(lerp3([one.C[0] - one.E[0], one.C[1] - one.E[1], one.C[2] - one.E[2]], [0.6, 7, 0.8], up)), r.w)), [-d, 0, 0]), S0 = STAND_ARMS()[i], e = r.e;
    const Q = armAxes(d, unit(lerp3(F.fw, S0.fw, e)), [-d, 0, 0]);
    return { ...o, dir: d, A: lerp3(A, S0.A, e), B: lerp3(one.E, S0.B, e), C: lerp3(one.C, S0.C, e), ...Q, curl: lerp(lerp(o.curl, 0.7 + 0.3 * up, r.w), S0.curl, e), point: Math.max(o.point * (1 - r.w), up * (1 - e)) };
  });
}
// кромка подола в точке u окружности: где колено поднято — подол приподнят бедром, присел — вздулся
function rimPt(P, u, R = HEM_R, y = 13.0) {
  let up = 0, fz = 0;
  if (y < 14) for (const L of P.legs) { const k = smooth01((L.knee[1] - P.by - 9.2) / 3.4) * (1 - P.run.e) * P.run.w, c = Math.max(0, Math.cos(u - L.side * 0.42)); up += k * c * c * 2.1; fz += k * c * c * 1.5; }
  return turn3([P.hip + Math.sin(u) * R, y + P.by + up, Math.cos(u) * R * HEM_SZ + fz], P.pel, P.pl, P.pw);
}
// корни всего, что висит, на шаге tk при повороте головы head (в осях фигуры)
function wRoots(tk, head, st = null, run = null) {
  let P = wPose(tk, restOf(st, tk), sitOf(st), balOf(st)), arms = run && run.w * (1 - run.e) >= 1 || run && run.e >= 1 ? STAND_ARMS() : wArms(P, tk, st);
  if (run) { P = runPose(P, run); arms = runArms(P, arms); }
  const c = Math.cos(head), s = Math.sin(head), c2 = Math.cos(head / 2), s2 = Math.sin(head / 2), cb = Math.cos(P.bow), sb = Math.sin(P.bow), hb = run ? P.hb : P.by, hz = run ? P.hz : 0;
  // точка из осей головы: голова наклоняется на шее (NECK), потом поворачивается
  const H = (x, y, z) => { const yb = y - NECK, y2 = yb * cb - z * sb, z2 = yb * sb + z * cb; return [P.hx + x * c + z2 * s, NECK + y2 + hb, -x * s + z2 * c + hz]; };
  const tails = [-1, 1].map(sd => [H(sd * 4.3, 41.9, -1.3), H(sd * 6.5, 43.0, -2.0)]);        // хвосты колпака: из-под обода короны, начало жёсткое
  const collar = [], dags = [];
  for (let k = 0; k < COLLAR_N; k++) { const um = k / COLLAR_N * TAU, x = Math.sin(um) * 8.7 + P.sh - P.hx, z = Math.cos(um) * 8.7 * 0.75, q = [P.hx + x * c2 + z * s2, 24.9 + hb, -x * s2 + z * c2 + hz]; collar.push(run ? turn3(q, [P.hx, COLLAR_Y + hb, hz], P.lean * 0.6, P.tw * 0.5) : q); }
  for (let k = 0; k < DAG_N; k++) { const u = dagAt(k); dags.push(run ? rimPt(P, u) : [P.hip + Math.sin(u) * HEM_R, 13.0 + P.by, Math.cos(u) * HEM_R * HEM_SZ]); }
  const tail = [P.hip + 1.6, 16.6 + P.by, -3.0];
  return { P, arms, tails, collar, dags, elbows: arms.map(a => a.B), tail: run ? turn3(tail, P.pel, P.pl, P.pw) : tail };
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
    tails: [-1, 1].map(sd => new Chain(6, k => 2.3 - k * 0.1, { g: G, tip: 3, wind: 0.7, damp: 0.975, bend: 0.5, dir: [sd * 0.35, -0.93, -0.1] })),
    collar: Array.from({ length: COLLAR_N }, () => new Chain(1, 1.3, { g: G, wind: 0.25, damp: 0.985 })),
    dags: Array.from({ length: DAG_N }, (_, k) => new Chain(1, dagLen(k), { g: G, wind: 0.9, damp: 0.96, dir: [Math.sin(dagAt(k)) * 0.3, -0.95, Math.cos(dagAt(k)) * 0.22] })),
    tippets: [-1, 1].map(sd => new Chain(5, 1.7, { g: G, tip: 2.2, wind: 1, damp: 0.94, bend: 0.4, dir: [sd * 0.15, -0.98, -0.1] })),
    tail: new Chain(13, 1.45, { g: G, tip: 2, wind: 1, damp: 0.93, ground: 0.5, bend: 0.6, dir: [0.6, -0.8, -0.05] }),
  };
}
function wStepOnce(sim, tk, head, dt, run = null) {
  const R = wRoots(tk, head, sim.jug, run), P = R.P, c = Math.cos(head), s = Math.sin(head), q = [0, 0, 0], hb = run ? P.hb : P.by, hz = run ? P.hz : 0, sl = run ? Math.sin(P.lean) : 0;
  // голова не пропускает хвосты колпака, камзол с подолом — ленты рукавов
  const headHit = (p, i) => {
    const y = p[i + 1] - hb;
    if (y > 29.5 && y < 42.6) {
      const dx = p[i] - P.hx, dz = p[i + 2] - hz, r = hoodR(y) + 0.9;
      q[0] = dx * c - dz * s; q[2] = dx * s + dz * c;
      if (outOfEllipse(q, 0, 0, 0, r, r * 0.84)) { p[i] = P.hx + q[0] * c + q[2] * s; p[i + 2] = -q[0] * s + q[2] * c + hz; }
    } else if (y > 17 && y <= 29.5) outOfEllipse(p, i, P.tc, sl * (y - 17), 6.6, 4.3);
  };
  const bodyHit = (p, i) => {
    const y = p[i + 1] - P.by;
    if (y > 11.5 && y < 17.5) { const r = 4.4 + (17.3 - Math.max(13, y)) / 4.3 * 3.2 + 0.7; outOfEllipse(p, i, P.hip, 0, r, r * HEM_SZ); }
    else if (y >= 17.5 && y < 28) outOfEllipse(p, i, P.tc, sl * (y - 17), 6.2, 4.1);
  };
  const wind = run ? ph => (j, a) => { wWind(tk, ph + j * 0.4, a); runWind(run, tk, ph + j * 0.7, a); } : ph => (j, a) => wWind(tk, ph + j * 0.4, a);
  // на бегу клинья подола лежат на бёдрах, а не проходят сквозь них
  const legHit = run ? (p, i) => { for (const L of P.legs) { offLimb(p, i, L.hip, L.knee, 2.0); offLimb(p, i, L.knee, L.ank, 1.7); } } : null;
  sim.tails.forEach((ch, k) => ch.step(R.tails[k][1][0], R.tails[k][1][1], R.tails[k][1][2], dt, wind(k * 3), headHit));
  sim.collar.forEach((ch, k) => ch.step(R.collar[k][0], R.collar[k][1], R.collar[k][2], dt, wind(7 + k)));
  sim.dags.forEach((ch, k) => ch.step(R.dags[k][0], R.dags[k][1], R.dags[k][2], dt, wind(20 + k), legHit));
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
const chainsOf = sim => [...sim.tails, ...sim.collar, ...sim.dags, ...sim.tippets, sim.tail];
const rootsOf = R => [...R.tails.map(t => t[1]), ...R.collar, ...R.dags, ...R.elbows, R.tail];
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
  sim.halt = h; wStepOnce(sim, tk, head, dt, runAt(h > 0 ? sim.k0 : k, h > 0 ? sim.ph0 : ph, h, sim.way ?? 1));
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
  sim.dags.forEach((ch, k) => ch.reset(...R.dags[k])); sim.tippets.forEach((ch, k) => ch.reset(...R.elbows[k])); sim.tail.reset(...R.tail);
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

// зубец короны: ромб в основании (широкий вдоль обода, тонкий поперёк), сходится к острию
function spike(m, base, tip, tan, rad, w, th, ink) {
  const L = [base[0] - tan[0] * w, base[1], base[2] - tan[2] * w], Rr = [base[0] + tan[0] * w, base[1], base[2] + tan[2] * w];
  const F = [base[0] + rad[0] * th, base[1], base[2] + rad[2] * th], Bk = [base[0] - rad[0] * th, base[1], base[2] - rad[2] * th], o = { ...ink, id: m.id() };
  m.tri(L, F, tip, o); m.tri(F, Rr, tip, o); m.tri(Rr, Bk, tip, { ...o, tone: o.tone * 0.7 }); m.tri(Bk, L, tip, { ...o, tone: o.tone * 0.7 });
}

// камзол бега: наклон вперёд и разворот плеч — те же числа, что у turn3(…, P.piv, P.lean, P.tw)
const lean3 = (m, P) => m.move(...P.piv).rotY(P.tw).rotX(P.lean).move(-P.piv[0], -P.piv[1], -P.piv[2]);
// ноги бега: башмак — той же ломаной, что стоя, но стопа поднимается на носок, а носок гнётся от подушечки
const SHOE = [[-1.9, 0.95], [1.5, 1.1], [5, 1.0], [7.2, 1.25], [8.5, 2.3], [9.2, 3.8], [8.8, 5.0]];
function runLegs(m, P, shoe, leg) {
  P.legs.forEach((L, i) => {
    const ca = Math.cos(L.al), sa = Math.sin(L.al), cf = Math.cos(L.fl), sf = Math.sin(L.fl);
    const at = (t, y) => { let u = t, v = y - ANKLE; if (t > 3) { const a = u - 3, b = v + 1; u = 3 + a * cf - b * sf; v = -1 + a * sf + b * cf; } const f = u * ca + v * sa, h = v * ca - u * sa; return [L.ank[0] + L.out * f, L.ank[1] + h, L.ank[2] + 0.1 + L.fwd * f]; };
    m.tube(SHOE.map(q => at(q[0], q[1])), u => 1.38 - 1.1 * Math.pow(u, 1.3), 5, { ...shoe[i], flat: 0.8, cap: true });
    const b = at(8.6, 5.7); bell(m, b[0], b[1], b[2], 0.6);
    const d = [L.knee[0] - L.ank[0], L.knee[1] - L.ank[1], L.knee[2] - L.ank[2]], q = P.run.w * (1 - P.run.e);              // отворот — вдоль голени
    m.push().move(L.ank[0], L.ank[1], L.ank[2] + 0.1).rotX(Math.atan2(d[2], d[1]) * q).rotZ(-Math.atan2(d[0], Math.hypot(d[1], d[2])) * q).lathe([[1.25, 0.4], [2.1, 1.9]], 6, { ...shoe[i], sz: 1 }).pop();
    m.tube([L.ank, L.knee, L.hip], u => 1.15 + 0.35 * u, 6, leg[i]);
  });
}
// оружие за поясом: рукояти над поясом, клинки вниз, поверх подола
const BELT = [['кинжал', -2.9, 0.5], ['тесак', -0.7, 0.05], ['серп', 3.1, -0.42]];
function runBelt(m, P, k) {
  m.push(); lean3(m, P); m.move(P.tc, P.by, 0);
  for (const [kind, x, a] of BELT) { m.push().move(x, 18.4, -3.7).rotX(0.34).rotZ(-Math.PI / 2 + a).scale(k); WEAPON[kind](m); m.pop(); }
  m.pop();
}

// фигура в своих осях: ноги на земле в начале, лицом по +z; head — поворот головы (тело стоит как стоит);
// sim — её цепочки (makeWSim, stepWSim); без них — честный покой на шаге tk. Высоты — с рисунка: земля — ноль, голова — 29…42
export function buildW(m, tk, head = 0, sim = null) {
  if (!sim) sim = settleWSim(makeWSim(), tk, head);
  const run = runOf(sim), R = wRoots(tk, head, sim.jug, run), { hip, sh, tc, hx, by, bow } = R.P;
  const DKN = { ...NIGHT, tone: 0.07 }, GREY = { tone: 0.5, code: 0, emis: 0.2 };          // серая нога серой и остаётся — в тени не чернеет
  // башмаки с длинными загнутыми носами и бубенцами: левый (для смотрящего) — киноварь, правый — ночь
  const sit = R.P.sit, st = sim.jug, FOOT_Z = 7.6 * sit;                                     // сидя — ступни впереди, колени кверху
  if (run) runLegs(m, R.P, [RED, DKN], [GREY, DKN]);
  else for (const [side, lx, ink] of [[-1, hip - 2.6 - 0.9 * sit, RED], [1, hip + 3 + 0.9 * sit, DKN]]) {
    const dx = side * 0.78, dz = 0.62, Pp = (t, y) => [lx + dx * t, y, 0.2 + FOOT_Z + dz * t];
    m.tube([Pp(-1.9, 0.95), Pp(1.5, 1.1), Pp(5, 1.0), Pp(7.2, 1.25), Pp(8.5, 2.3), Pp(9.2, 3.8), Pp(8.8, 5.0)], u => 1.38 - 1.1 * Math.pow(u, 1.3), 5, { ...ink, flat: 0.8, cap: true });
    const b = Pp(8.6, 5.7); bell(m, b[0], b[1], b[2], 0.6);
    m.push().move(lx, 0, 0.2 + FOOT_Z).lathe([[1.25, 2.4], [2.1, 3.9]], 6, { ...ink, sz: 1 }).pop();      // отворот у щиколотки
  }
  // ноги: трико без узора — левая серая, правая чёрная (слово автора 11.12: «штаны без ромбов, просто серо-чёрные»); колени ходят с приседом
  // (стоя колено чуть ходит с приседом каскада; сидя — колено вверху перед грудью, бедро идёт к нему от таза у земли)
  if (!run) { const sq = by + SIT_DROP * sit, mixk = (a, b2) => a + (b2 - a) * sit;
    for (const [lx, hx2, ink] of [[hip - 2.6 - 0.9 * sit, hip - 2.2, GREY], [hip + 3 + 0.9 * sit, hip + 2.4, DKN]]) {
      const knee = [mixk(lx + Math.sign(lx - hip) * 0.2, lx * 1.12), mixk(8.3 + sq * 0.5, SIT.KNEE[1]), mixk(0.6 - sq * 1.5, SIT.KNEE[2])];
      m.tube([[lx, 2.0, 0.1 + FOOT_Z], knee, [hx2, 13.8 + by, 0]], u => 1.15 + 0.35 * u, 6, ink);
    } }
  // хвост с лезвием — цепочкой: свисает из-за спины, ложится на землю, конец держит кверху
  {
    const pts = sim.tail.points(), a = pts[pts.length - 2], e = pts[pts.length - 1];
    m.tube(pts, u => 0.8 - 0.42 * u, 4, { tone: 0.16, code: 0, emis: 0 });
    let d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; const dl = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / dl, d[1] / dl, d[2] / dl];
    const sl = Math.hypot(d[0], d[1]), w = sl < 0.05 ? [1, 0, 0] : [d[1] / sl, -d[0] / sl, 0];
    const at = (f, g) => [e[0] + d[0] * f + w[0] * g, e[1] + d[1] * f + w[1] * g, e[2] + d[2] * f + w[2] * g], id = m.id();
    m.tri(at(-0.5, 0), at(1.4, 1.5), at(4.6, 0), { ...STEEL, id }); m.tri(at(-0.5, 0), at(4.6, 0), at(1.4, -1.5), { ...STEEL_D, id });
  }
  // подол: колоколом, клинья накрест; край рваный — клинья разной длины висят и качаются, на длинных бубенцы
  {
    const n = DAG_N, ph = -Math.PI / n, ink = k => (k % 2 ? RED : DKN);
    if (run) for (const [r0, y0, r1, y1] of [[HEM_R, 13.0, 5.6, 15.3], [5.6, 15.3, 4.4, 17.3]]) for (let k = 0; k < n; k++) { const a = ph + k / n * TAU, b = ph + (k + 1) / n * TAU; m.quad(rimPt(R.P, a, r0, y0), rimPt(R.P, b, r0, y0), rimPt(R.P, b, r1, y1), rimPt(R.P, a, r1, y1), ink(k)); }
    else m.push().move(hip, by, 0).lathe([[HEM_R, 13.0], [5.6, 15.3], [4.4, 17.3]], n, { sz: HEM_SZ, ph, inks: k => ink(k) }).pop();
    for (let k = 0; k < n; k++) {
      const u0 = ph + k / n * TAU, u1 = ph + (k + 1) / n * TAU, tip = sim.dags[k].point(1); if (tip[1] < 0.35) tip[1] = 0.35;
      if (run) m.tri(rimPt(R.P, u0), tip, rimPt(R.P, u1), ink(k));
      else m.tri([hip + Math.sin(u0) * HEM_R, 13 + by, Math.cos(u0) * HEM_R * HEM_SZ], tip, [hip + Math.sin(u1) * HEM_R, 13 + by, Math.cos(u1) * HEM_R * HEM_SZ], ink(k));
      if (dagLen(k) > 3.6) bell(m, tip[0], tip[1] - 0.5, tip[2], 0.5);
    }
  }
  // камзол: гладкий, ночь, к талии уже; три пуговицы костью; пояс с пряжкой
  m.push(); if (run) lean3(m, R.P); m.move(tc, by, 0);
  m.lathe([[4.3, 17.2], [4.4, 19], [5.3, 22.5], [5.6, 25.2], [4.4, 26.6]], 8, { smooth: true, sz: 0.62, cap: 'u', ...DKN, tone: 0.06 });
  m.lathe([[4.6, 16.9], [4.6, 18.1]], 8, { smooth: true, sz: 0.64, ...DARK });
  m.box(-0.65, 17.0, 2.95, 0.65, 18.0, 3.15, { ...BONE_D, id: m.id() });
  for (const [y, z] of [[24.9, 3.5], [22.9, 3.36], [20.9, 3.05]]) m.box(-0.38, y - 0.38, z, 0.38, y + 0.38, z + 0.14, { ...BONE, id: m.id() });
  m.pop();
  if (run) m.tube([turn3([tc, 25.4 + by, 0], R.P.piv, R.P.lean, R.P.tw), [hx, NECK + 1.2 + R.P.hb, R.P.hz]], 1.75, 6, { ...DKN, tone: 0.06 });
  // руки: две кости (плечо и предплечье — рукавами накрест), у плеча буф, манжета и перчатка — костью; пальцы
  // смыкаются на рукояти и раскрываются веером; от локтя — лента рукава с бубенцом: рука бросает — лента отстаёт
  R.arms.forEach(({ dir, A, B, C: Cc, ax, pn, fw, curl, point }, ai) => {
    const ink = dir < 0 ? RED : DKN, lp = (a, b2, t) => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t, a[2] + (b2[2] - a[2]) * t];
    m.tube([A, B], u => 1.3 - 0.32 * u, 6, ink); m.tube([B, lp(B, Cc, 0.8)], u => 0.98 - 0.22 * u, 6, ink);
    m.push().move(B[0], B[1], B[2]).lathe([[0, -0.95], [0.8, -0.5], [0.98, 0], [0.8, 0.5], [0, 0.95]], 5, { smooth: true, ...ink }).pop();   // локоть
    m.tube([lp(B, Cc, 0.74), lp(B, Cc, 0.93)], 0.98, 5, BONE);                                                                          // манжета
    const V = (a, f, n) => [Cc[0] + ax[0] * a + fw[0] * f + pn[0] * n, Cc[1] + ax[1] * a + fw[1] * f + pn[1] * n, Cc[2] + ax[2] * a + fw[2] * f + pn[2] * n], gid = m.id();
    m.tube([V(-0.8, 0, 0), V(0.8, 0, 0)], 0.64, 5, { ...BONE, id: gid, cap: true });                                                    // ладонь — вдоль рукояти
    for (let f = 0; f < 4; f++) {                                                                                                       // пальцы: мизинец … указательный
      const t = f - 1.5, a0 = t * 0.42, mix = (o, c) => o + (c - o) * curl, len = 1 - Math.abs(t) * 0.1;
      // нож на пальце: указательный (последний) выставлен прямо — по нему и стоит остриё
      const up = f === 3 ? point : 0, sx = (v, w) => v + (w - v) * up;
      m.tube([V(a0, 0.5, 0),
        V(sx(a0 + mix(0.35 + t * 0.12, 0), a0), sx(0.5 + mix(0.75, 0.45) * len, 1.5), sx(mix(0, 0.35), 0)),
        V(sx(a0 + mix(0.8 + t * 0.28, 0), a0), sx(0.5 + mix(1.35, 0.3) * len, 2.5), sx(mix(0.05, 1.05), 0)),
        V(sx(a0 + mix(1.25 + t * 0.42, 0), a0), sx(0.5 + mix(1.8, -0.35) * len, BAL.TIP[1]), sx(mix(0.15, 1.1), 0))], run && up ? u => 0.4 - 0.12 * u : u => 0.25 - 0.11 * u, 3, { ...BONE, id: gid, cap: true });
    }
    { const mix = (o, c) => o + (c - o) * curl;                                                                                         // большой — с другой стороны рукояти
      m.tube([V(0.85, -0.15, 0.1), V(0.85 + mix(0.5, 0), mix(-0.15, -0.25), mix(0.8, 0.85)), V(0.85 + mix(1.0, -0.25), mix(-0.1, 0.4), mix(1.3, 1.2))], u => 0.27 - 0.1 * u, 3, { ...BONE, id: gid, cap: true }); }
    m.push().move(A[0] - dir * 0.3, A[1] + 0.6, A[2] - 0.4).lathe([[0, -1.7], [1.6, -0.9], [2.0, 0], [1.6, 0.9], [0, 1.7]], 6, { smooth: true, ...ink }).pop();   // буф
    const tp = sim.tippets[ai].points(), te = tp[tp.length - 1];
    m.tube(tp, u => 0.95 - 0.6 * u, 4, { ...ink, flat: 0.4 });
    bell(m, te[0], te[1] - 0.45, te[2], 0.5);
  });
  // ── голова: поворачивается на шее, тело стоит ──
  m.push(); if (run) m.move(hx, R.P.hb + NECK, R.P.hz); else m.move(hx, by + NECK, 0);
  m.rotY(head).rotX(bow).move(0, -NECK, 0);
  // ворот зубцами — на плечах, поворачивается с головой вполовину
  m.push().rotY(-head * 0.5); if (run) m.move(0, COLLAR_Y, 0).rotY(R.P.tw * 0.5).rotX(R.P.lean * 0.6).move(0, -COLLAR_Y, 0); else m.move(sh - hx, 0, 0);
  for (let k = 0; k < COLLAR_N; k++) {
    const u0 = (k - 0.5) / COLLAR_N * TAU, u1 = (k + 0.5) / COLLAR_N * TAU, um = k / COLLAR_N * TAU, Pt = (u, r, y) => [Math.sin(u) * r, y, Math.cos(u) * r * 0.75];
    m.tri(Pt(u0, 2.5, 28.7), Pt(um, 8.7, 24.9), Pt(u1, 2.5, 28.7), k % 2 ? RED : { ...BONE, emis: 0.4 });
  }
  m.pop();
  // капюшон накрест — левая половина киноварь, правая ночь
  m.lathe([[2.3, 29.5], [4.4, 31.2], [5.5, 33.5], [5.7, 38.6], [4.8, 40.8], [2.9, 42.0], [0, 42.6]], 8, { smooth: true, sz: 0.84, inks: k => (k >= 4 ? RED : DKN) });
  {
    // лицо белое, при любом свете; по форме — череп: скулы, челюсть клином
    const zf = 4.95, zb = 3.4, id = m.id();
    const face = [[-3.3, 39.2], [-4.0, 36.6], [-3.7, 34.3], [-2.9, 32.5], [-2.2, 30.7], [0, 29.8], [2.2, 30.7], [2.9, 32.5], [3.7, 34.3], [4.0, 36.6], [3.3, 39.2]];
    m.poly(face.map(([x, y]) => [x, y, zf]), { tone: 1, code: C.BONE, emis: 0, id });
    for (let k = 0; k < face.length; k++) { const a = face[k], b = face[(k + 1) % face.length]; m.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zf], [a[0], a[1], zf], { ...(a[0] + b[0] < 0 ? RED : DKN), id: m.id() }); }   // кромка маски — краской капюшона: со спины лица не видно
    const F = (x, y) => zf + 0.07, G = (x, y) => zf + 0.13, N = { ...NIGHT, id }, Rd = { ...RED_S, id };
    m.box(-3.9, 39.2, zb, 3.9, 40.0, zf + 0.35, { ...NIGHT, id: m.id() });                       // поля тенью по лбу
    spot(m, disc(-1.95, 36.5, 1.5, 1.45, 8), F, N);                                               // левая глазница
    spot(m, [[-2.15, 35.3], [-1.75, 35.3], [-1.75, 37.8], [-2.15, 37.8]], G, Rd); spot(m, [[-2.7, 36.85], [-1.2, 36.85], [-1.2, 37.25], [-2.7, 37.25]], G, Rd);   // крест — латинский, длинной ногой
    if (tk % 900 < 6 && !(run && run.e > 0)) spot(m, [[0.6, 36.3], [3.2, 36.3], [3.2, 36.7], [0.6, 36.7]], F, N);        // моргает редко, если смотреть долго
    else { spot(m, disc(1.95, 36.5, 1.5, 1.45, 8), F, N); spot(m, disc(2.25, 36.3, 0.36, 0.36, 5), G, Rd); }   // правый глаз — чёрный с красной искрой
    spot(m, [[-0.55, 34.0], [0.55, 34.0], [0, 35.3]], F, N);                                      // нос
    // улыбка — форма: красная губа дугой, под ней зубы в ряд, нижняя губа
    const smile = [[-3.25, 34.4], [-2.3, 33.3], [-1.2, 32.75], [0, 32.55], [1.2, 32.75], [2.3, 33.3], [3.25, 34.4]], ys = x => { for (let k = 0; k < smile.length - 1; k++) if (x <= smile[k + 1][0]) { const a = smile[k], b = smile[k + 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 34.4; };
    for (let k = 0; k < smile.length - 1; k++) { const a = smile[k], b = smile[k + 1]; spot(m, [[a[0], a[1] - 0.26], [b[0], b[1] - 0.26], [b[0], b[1] + 0.26], [a[0], a[1] + 0.26]], G, Rd); }
    for (const x of [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]) spot(m, [[x - 0.08, ys(x) - 1.25], [x + 0.08, ys(x) - 1.25], [x + 0.08, ys(x) - 0.28], [x - 0.08, ys(x) - 0.28]], F, N);
    const lip = [[-2.5, 32.0], [-1.3, 31.3], [0, 31.1], [1.3, 31.3], [2.5, 32.0]];
    for (let k = 0; k < lip.length - 1; k++) { const a = lip[k], b = lip[k + 1]; spot(m, [[a[0], a[1] - 0.2], [b[0], b[1] - 0.2], [b[0], b[1] + 0.2], [a[0], a[1] + 0.2]], G, Rd); }
  }
  // корона — старая, мятая, сидит набекрень поверх капюшона (слово автора 11.12: «колпак типа винтажной старой короны»):
  // обод в заплатах, пять зубцов с шишками — один погнут, один обломан; камни — тёмные гнёзда, спереди — киноварь
  m.push().move(0.25, 40.6, -0.1).rotZ(-0.12).rotX(0.05);
  {
    const CR = 5.0, CZ = 0.9, n = 10, METAL = k => T(0.5 + hh(k, 3, 9) * 0.28);
    m.lathe([[CR - 0.25, 0], [CR, 0.45], [CR, 2.0], [CR - 0.2, 2.5]], n, { sz: CZ, inks: (k, j) => METAL(k + j * 3) });
    m.lathe([[CR - 0.6, 2.5], [CR - 0.6, 0.2]], n, { sz: CZ, inks: () => ({ ...NIGHT, tone: 0.05 }) });                 // нутро обода — тёмное
    { const id = m.id(), A = m.ring(n, 2.5, CR - 0.2, (CR - 0.2) * CZ), B = m.ring(n, 2.5, CR - 0.6, (CR - 0.6) * CZ); for (let k = 0; k < n; k++) m.quad(A[k], A[(k + 1) % n], B[(k + 1) % n], B[k], { ...METAL(k + 20), id }); }
    for (let k = 0; k < 5; k++) {
      const u = k / 5 * TAU, sx = Math.sin(u), cz = Math.cos(u), rad = [sx, 0, cz * CZ], tan = [cz, 0, -sx * CZ], base = [sx * (CR - 0.1), 2.4, cz * (CR - 0.1) * CZ];
      const broken = k === 3, bent = k === 1, h = broken ? 1.5 : 3.6 + hh(k, 2, 5) * 0.5, out = bent ? 2.1 : 0.3;
      const tip = [base[0] + sx * out + (broken ? cz * 0.5 : 0), 2.4 + h * (bent ? 0.7 : 1), base[2] + cz * out * CZ - (broken ? sx * 0.5 : 0)];
      spike(m, base, tip, tan, rad, broken ? 0.85 : 1.05, 0.32, METAL(k + 7));
      if (!broken) m.push().move(tip[0], tip[1] + 0.3, tip[2]).lathe([[0, -0.55], [0.55, 0], [0, 0.55]], 5, { smooth: true, ...BONE }).pop();
      // камень в гнезде под зубцом
      const gx = sx * (CR + 0.07), gz = cz * (CR + 0.07) * CZ;
      m.quad([gx - tan[0] * 0.6, 1.2, gz - tan[2] * 0.6], [gx, 0.55, gz], [gx + tan[0] * 0.6, 1.2, gz + tan[2] * 0.6], [gx, 1.85, gz], { ...(k === 0 ? RED_S : NIGHT), id: m.id() });
    }
    for (let k = 0; k < 5; k++) {                                                                 // между зубцами — низкие зубчики
      const u = (k + 0.5) / 5 * TAU, sx = Math.sin(u), cz = Math.cos(u), base = [sx * (CR - 0.1), 2.4, cz * (CR - 0.1) * CZ];
      spike(m, base, [base[0] + sx * 0.15, 3.7, base[2] + cz * 0.15 * CZ], [cz, 0, -sx * CZ], [sx, 0, cz * CZ], 0.75, 0.28, METAL(k + 13));
    }
    m.quad([-2.4, 0.5, CR * CZ * 0.8 + 0.5], [-2.1, 0.5, CR * CZ * 0.8 + 0.62], [-1.5, 2.3, CR * CZ * 0.86 + 0.4], [-1.8, 2.3, CR * CZ * 0.86 + 0.3], { ...NIGHT, id: m.id() });   // трещина по ободу
  }
  m.pop();
  m.pop();
  // вне головы, в осях фигуры: бубенцы ворота на нитках и хвосты колпака из-под короны — левый киноварь, правый ночь
  for (let k = 0; k < COLLAR_N; k++) { const b = sim.collar[k].point(1); bell(m, b[0], b[1], b[2], 0.42); }
  sim.tails.forEach((ch, i) => {
    const pts = [R.tails[i][0], ...ch.points()], e = pts[pts.length - 1];
    m.tube(pts, u => 1.2 - 0.82 * u, 5, { ...(i ? DKN : RED), cap: true });
    bell(m, e[0], e[1] - 0.7, e[2], 0.8);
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
        } else { const ang = arm.ang - th.in * n * 0.4, q = JUG.u(ang); m.push().move(arm.H[0] + q[0] * JUG.GRIP, arm.H[1] + q[1] * JUG.GRIP, arm.H[2] + n * 0.5).rotZ(ang); }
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
