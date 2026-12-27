// ═══════════════════════════════════════
// ЭСТАКАДА ГОРОДКА В ОБЪЁМЕ — продолжение «Обрушенного моста» (world/town.js: «дальше пролёты на опорах идут над
// рельсами и трассой и обрываются арматурой»; render/arteryProps.js: flyover). В игре это линия неба: настил на столбах
// через 38 точек. Мост в пробе вырос втрое — эстакада идёт за ним в той же мере: настил той же ширины и толщины
// на той же высоте, опоры втрое реже и втрое толще, линия — та же, что на карте. Последние две опоры рухнули:
// пролёт висит консолью, арматура торчит. Здесь всё в мерах сцены (не формы): линия на карте не растёт.
// ═══════════════════════════════════════
import { T, hh, NIGHT } from './models.js';
import { RUST, courses } from './town.js';
import { face } from './townfar.js';

// точка линии на длине s и её ход (единичный)
export function flyAt(P, s) {
  let i = 1; while (i < P.length - 1 && P[i].s < s) i++;
  const a = P[i - 1], b = P[i], t = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0, dx = b.X - a.X, dz = b.Z - a.Z, l = Math.hypot(dx, dz) || 1;
  return { X: a.X + dx * t, Z: a.Z + dz * t, tx: dx / l, tz: dz / l };
}
// раскладка: пролётов n (по span), опоры стоят на всех стыках, кроме двух последних; настил кончается на 0,35 пролёта
// за последней стоящей опорой. free(s) — можно ли ставить опору на длине s (не на рельсах, не на трассе): занятую
// опору сдвигаем вдоль линии, не дальше четверти пролёта
export function flyoverPlan(len, span = 114, free = null) {
  const n = Math.max(2, Math.round(len / span)), step = len / n, piers = [];
  for (let j = 1; j <= n - 2; j++) { let s = step * j; if (free && !free(s)) for (const d of [10, -10, 20, -20, 28, -28]) if (free(s + d)) { s += d; break; } piers.push(s); }
  return { n, step, piers, end: step * (n - 2) + step * 0.35 };
}

// P — точки линии в осях сцены [{ X, Z, s }] от стыка с мостом; o: und, top — низ и верх настила (высоты сцены),
// hw — полуширина настила, ground(X, Z) — земля, plan — раскладка (flyoverPlan), k — мера моста
export function buildFlyover(m, P, o) { flyDeck(m, P, o); return flyPiers(m, P, o); }
// настил и опоры — порознь: горят они каждый своим срезом (main.js)
export function flyDeck(m, P, o) {
  const { und, top, hw, plan, k = 3 } = o, STEP = 12, n = Math.max(1, Math.ceil(plan.end / STEP)), S = [];
  for (let i = 0; i <= n; i++) { const s = plan.end * i / n, q = flyAt(P, s); S.push({ s, X: q.X, Z: q.Z, nx: -q.tz, nz: q.tx, tx: q.tx, tz: q.tz }); }
  // на изломе линии нормаль — средняя между соседями: настил не рвётся
  for (let i = 1; i < S.length - 1; i++) { const a = S[i - 1], b = S[i + 1], nx = a.nx + b.nx, nz = a.nz + b.nz, l = Math.hypot(nx, nz) || 1; S[i].mx = nx / l; S[i].mz = nz / l; }
  for (const q of S) { if (q.mx === undefined) { q.mx = q.nx; q.mz = q.nz; } }
  const E = (q, side, y, w = hw) => [q.X + q.mx * side * w, y, q.Z + q.mz * side * w];
  const deck = m.id(), sideId = m.id(), rail = m.id(), up = [0, top + 500, 0];
  for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], mid = [(a.X + b.X) / 2, und, (a.Z + b.Z) / 2];
    face(m, [E(a, -1, top), E(a, 1, top), E(b, 1, top), E(b, -1, top)], T(0.22, { id: deck }), up);                                  // полотно
    face(m, [E(a, -1, und), E(a, 1, und), E(b, 1, und), E(b, -1, und)], T(0.3, { id: deck }), [mid[0], und - 500, mid[2]]);            // низ
    for (const sd of [-1, 1]) { const out = [mid[0] + a.mx * sd * 900, (und + top) / 2, mid[2] + a.mz * sd * 900];
      face(m, [E(a, sd, und), E(b, sd, und), E(b, sd, top), E(a, sd, top)], T(0.54, { id: sideId }), out);                              // кромка настила
      // отбойник: брус по краю и труба над ним
      face(m, [E(a, sd, top), E(b, sd, top), E(b, sd, top + 0.7 * k), E(a, sd, top + 0.7 * k)], T(0.62, { id: rail }), out);
      face(m, [E(a, sd, top, hw - 1.4 * k), E(b, sd, top, hw - 1.4 * k), E(b, sd, top + 0.7 * k, hw - 1.4 * k), E(a, sd, top + 0.7 * k, hw - 1.4 * k)], T(0.4, { id: rail }), [mid[0], top, mid[2]]);
      face(m, [E(a, sd, top + 0.7 * k), E(b, sd, top + 0.7 * k), E(b, sd, top + 0.7 * k, hw - 1.4 * k), E(a, sd, top + 0.7 * k, hw - 1.4 * k)], T(0.66, { id: rail }), up);
      m.tube([E(a, sd, top + 3.2 * k, hw - 0.7 * k), E(b, sd, top + 3.2 * k, hw - 0.7 * k)], 0.32 * k, 4, T(0.62, { id: rail }));
      if (i % 2 === 0) m.tube([E(a, sd, top + 0.7 * k, hw - 0.7 * k), E(a, sd, top + 3.2 * k, hw - 0.7 * k)], 0.3 * k, 3, T(0.4, { id: rail })); }
    if (i % 3 === 0) { const sid = m.id(); for (const sd of [-1, 1]) face(m, [E(a, sd, und - 0.1, hw + 0.15), [E(a, sd, und, hw + 0.15)[0] + a.tx * 1.2, und - 0.1, E(a, sd, und, hw + 0.15)[2] + a.tz * 1.2], [E(a, sd, top, hw + 0.15)[0] + a.tx * 1.2, top - 3, E(a, sd, top, hw + 0.15)[2] + a.tz * 1.2], E(a, sd, top - 3, hw + 0.15)], { ...NIGHT, id: sid }, [a.X + a.mx * sd * 900, und, a.Z + a.mz * sd * 900]); }   // швы плит
    if (i % 2 === 0) face(m, [E(a, -1, top + 0.05, 0.5 * k), E(a, 1, top + 0.05, 0.5 * k), [E(a, 1, top + 0.05, 0.5 * k)[0] + a.tx * 6, top + 0.05, E(a, 1, top + 0.05, 0.5 * k)[2] + a.tz * 6], [E(a, -1, top + 0.05, 0.5 * k)[0] + a.tx * 6, top + 0.05, E(a, -1, top + 0.05, 0.5 * k)[2] + a.tz * 6]], T(0.7, { id: deck }), up);   // разметка — стёрта, штрихом
  }
  // обрыв: излом настила, арматура торчит и свисает
  { const e = S[S.length - 1]; face(m, [E(e, -1, und), E(e, 1, und), E(e, 1, top), E(e, -1, top)], T(0.34, { id: m.id() }), [e.X + e.tx * 900, und, e.Z + e.tz * 900]);
    const id = m.id(); for (let j = 0; j < 7; j++) { const w = (j / 6 * 2 - 1) * hw * 0.86, y = und + 3 + hh(j, 3, 7) * (top - und - 6), p0 = [e.X + e.mx * w, y, e.Z + e.mz * w], L = 9 + hh(j, 5, 9) * 16, sag = 4 + hh(j, 7, 11) * 14;
      m.tube([p0, [p0[0] + e.tx * L * 0.5, y - sag * 0.2, p0[2] + e.tz * L * 0.5], [p0[0] + e.tx * L + e.mx * (hh(j, 9, 3) - 0.5) * 6, y - sag, p0[2] + e.tz * L + e.mz * (hh(j, 9, 3) - 0.5) * 6]], 0.5, 3, { ...RUST, id }); } }
}
// опоры: столб рядами опалубки и оголовок; стоят по ходу линии, до земли и чуть в неё
export function flyPiers(m, P, o) {
  const { und, ground, plan, k = 3 } = o, feet = [];
  for (const s of plan.piers) { const q = flyAt(P, s), g = ground(q.X, q.Z), a = Math.atan2(q.tx, q.tz) - Math.PI / 2, pl = 6 * k, pw = 6.5 * k;
    m.push().move(q.X, g - 2 * k, q.Z).rotY(a); courses(m, -pl, -pw, pl, pw, 0, und - (g - 2 * k) - 2 * k, 4 * k, 0.5, Math.round(s)); m.box(-pl - k, und - (g - 2 * k) - 2 * k, -pw - 1.4 * k, pl + k, und - (g - 2 * k), pw + 1.4 * k, T(0.62)); m.pop();
    feet.push({ X: q.X, Z: q.Z, r: Math.hypot(pl, pw) * 0.82 }); }
  return feet;
}
