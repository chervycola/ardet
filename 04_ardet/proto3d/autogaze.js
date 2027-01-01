// ═══════════════════════════════════════
// АВТОБЕГАЛКА · ВЗГЛЯД — как поворачивает голову тот, кто идёт сам (autorun.js; weave/AUTORUN_2027-01-01.md). На это смотрят часами и снимают с экрана, поэтому рывка нет нигде: ни скорость поворота, ни
// разгон не меняются вдруг. Голова — грузик на мягкой пружине: чем дальше до цели, тем быстрее идёт, но не быстрее TOP; трогается и встаёт за треть секунды; к самой цели подходит, а не упирается.
// Поверх — дыхание: доля градуса, медленно; стоящий человек головой не каменеет.
// Чистый модуль: ни страницы, ни часов, ни случая (test/autorun.mjs).
// ═══════════════════════════════════════
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// TOP — быстрее не поворачивает; GO — как охотно идёт к цели (1/с); PUSH — предел разгона; SOFT — за сколько секунд доходит до нужного разгона: третья производная тоже без ступеньки
export const GAZE = { TOP: [37 * RAD, 22 * RAD], GO: [1.35, 1.25], PUSH: [78 * RAD, 44 * RAD], SOFT: 0.22, UP: 32 * RAD, DOWN: -24 * RAD };
export const makeGazer = () => ({ w: [0, 0], a: [0, 0], t: 0 });
// куда повернуть, чтобы смотреть из (x, y, h) на (X, Y, H)
export const yawTo = (x, y, X, Y) => Math.atan2(-(X - x), Y - y);
export const pitchTo = (d, up) => Math.atan2(up, Math.max(1, d));
// шаг: S — { yaw, pitch } странника, want — { yaw, pitch, k, down } — куда и как охотно (1 — как всегда, меньше — ленивее); down — до какого наклона можно смотреть под ноги. Отдаёт скорость поворота, рад/с
export function gazeTurn(G, S, want, dt, calm = false) {
  if (!(dt > 0)) return 0; G.t += dt;
  const err = [wrap(want.yaw - S.yaw), clamp(want.pitch, want.down ?? GAZE.DOWN, GAZE.UP) - S.pitch], lazy = (want.k ?? 1) * (calm ? 0.7 : 1);
  for (let i = 0; i < 2; i++) {
    const top = GAZE.TOP[i] * Math.min(1, 0.35 + 0.65 * lazy), go = GAZE.GO[i] * lazy, to = clamp(err[i] * go, -top, top);                       // к какой скорости стремится
    const push = clamp((to - G.w[i]) * 4.2, -GAZE.PUSH[i], GAZE.PUSH[i]); G.a[i] += (push - G.a[i]) * (1 - Math.exp(-dt / GAZE.SOFT)); G.w[i] += G.a[i] * dt;
    if (Math.abs(G.w[i]) > GAZE.TOP[i] * 1.05) G.w[i] = Math.sign(G.w[i]) * GAZE.TOP[i] * 1.05;
  }
  S.yaw += G.w[0] * dt; S.pitch = clamp(S.pitch + G.w[1] * dt, -1.1, 1.1); return Math.hypot(G.w[0], G.w[1]);
}
// рукой повернули (стрелка, мышь) — грузик не тянет назад: его скорость гаснет
export function gazeFree(G) { G.w[0] = G.w[1] = G.a[0] = G.a[1] = 0; }
// дыхание: сдвиг взгляда в покое, рад; seed — чтобы два места не дышали одинаково
export const breathe = (t, seed = 0) => [(Math.sin(t * 0.37 + seed) + 0.5 * Math.sin(t * 0.83 + seed * 2.3)) * 0.55 * RAD, (Math.sin(t * 0.29 + seed * 1.7) + 0.4 * Math.sin(t * 0.71 + seed)) * 0.35 * RAD];

// ── КАК СМОТРЕТЬ НА ВЕЩЬ ── чтобы была в кадре вся: half — полугол кадра по высоте и ширине. Вещь: h — рост, r — полуширина. Отдаёт, с какой дали она помещается
export const fitDist = (h, r, half = [0.506, 0.77]) => Math.max(h / Math.tan(half[0] * 1.55), r / Math.tan(half[1] * 0.78)) + Math.min(r, 40);
// наклон головы: низкое — чуть вниз, обычное — прямо, высокое — вверх, чтобы верх не уходил за край кадра. d — даль, base — насколько подошва выше глаза (обычно меньше нуля), h — рост
export function tiltFor(d, base, h, half = 0.506) {
  const top = Math.atan2(base + h, Math.max(8, d)), bot = Math.atan2(base, Math.max(8, d)), edge = half * 0.82;
  if (top - bot > edge * 2) return clamp(top - edge, 0, GAZE.UP);                                           // в кадр не входит — держим верх, подошва уходит вниз
  return clamp(Math.max(top - edge, (top + bot) / 2 * 0.8), GAZE.DOWN, GAZE.UP);
}
