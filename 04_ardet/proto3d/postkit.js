// ═══════════════════════════════════════
// ОБЩЕЕ ДЛЯ ПОЧТ (postmen.js): краски, доли, мягкие шаги и простой лист. Чистый модуль.
// ═══════════════════════════════════════
export const T = (tone, more) => ({ tone, code: 0, ...more }), NIGHT = T(0.03), BONE = T(0.86), PAPER = T(0.8), INK = T(0.12);
export const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
// доля пути от секунды a до секунды b — мягко и прямо
export const ease = (t, a, b) => smooth((t - a) / (b - a)), part = (t, a, b) => cl((t - a) / (b - a));
export const roll = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };                    // своё число каждому — всегда одно и то же
// лист, что катится по ветру и ложится, — пока у кольца нет своей почты
export const PLAIN = {
  lands: 5, body: [[0, 0, 4]],
  build(m, Q) {
    const u = cl(Q.t / 5), e = 1 - (1 - u) * (1 - u), z = 150 * (1 - e), y = 0.3 + 26 * (1 - u) * (1 - u), a = (1 - u) * Q.t * 5;
    m.push().move(8 * Math.sin(Q.t) * (1 - u), Math.max(Q.ground(0, z), 0) + y, z).rotY(0.4).rotX(a); const id = m.id();
    m.box(-3, -0.06, -2.1, 3, 0.06, 2.1, { ...PAPER, id }); for (let i = 0; i < 4; i++) m.box(-2.3, 0.07, -1.4 + i * 0.8, i === 3 ? 0.4 : 2.3, 0.1, -1.25 + i * 0.8, { ...INK, id }); m.pop();
  },
};
