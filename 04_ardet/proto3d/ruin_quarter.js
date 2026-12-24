// ═══════════════════════════════════════
// КВАРТАЛ И ЭСТАКАДА В РАЗВАЛИНАХ — фон, на котором остались костёр и W (weave/TOWN_RUINS_2026-12-24.md).
// Квартал: дома стоят по тем же фундаментам, что и в игре (src/world/town.js FOUNDATIONS), но от домов — печи с трубами, углы, пороги:
// печная труба на пепелище держится дольше стен. Мёртвые фонари согнуло, машины на трассе вросли по окна, мост над руслом — четыре сваи.
// Эстакада: настил рухнул, стоят опоры с арматурой на оголовках — ряд, которому больше нечего держать.
// Всё — одной неподвижной формой: m — сборщик в осях сцены; ctx: { cx, cy, ZS, box, ground(x, y), road(x, y, r), clear(x, y), taken(x, y, r) } —
// точки карты. Отдаёт упоры карты: { x, y, r } или { x0, x1, y0, y1 }.
// ═══════════════════════════════════════
import { FOUNDATIONS, LAMPS, CARS, BRIDGE, BUFFER } from '../src/world/town.js';
import { T, hh, TAU } from './inks.js';
import { brickWall, plate, plateOutline, rebar, heap, stove, jag, dice, mossPad, drift, CONC, IRONW, HOLE } from './ruinkit.js';

// что стоит на фундаменте: у домов со своим остатком — он; у пустых — печь, угол или только груда
export function remainOf(f, i) { if (f.ruin) return f.ruin.kind; const q = hh(i, 5, 31); return q < 0.42 ? 'chimney' : q < 0.66 ? 'corner' : 'heap'; }

function house(m, f, i, g, feet) {
  const w = f.x1 - f.x0, d = f.y1 - f.y0, X0 = -w / 2, X1 = w / 2, Z0 = -d / 2, Z1 = d / 2, q = dice(100 + i), kind = remainOf(f, i), ink = T(q(0.38, 0.56)), brk = T(0.34), t = 2.2, wb = { t, y0: -6, step: 3, tooth: 3, ink, brk };
  const low = (a0, a1, s, hi = 4.6) => jag([[a0, q(1.2, hi)], [a0 + (a1 - a0) * q(0.25, 0.45), q(0.8, hi)], [a0 + (a1 - a0) * q(0.6, 0.8), q(1, hi)], [a1, q(1.2, hi)]], { rough: 0.9, tooth: 3, seed: s });
  const gap = (a0, a1, side) => (f.face === side ? [{ a0: a0 + f.door - 4, a1: a0 + f.door + 4, y0: 0.4, y1: 40 }] : []);
  // низ стен по фундаменту, в фасаде — порог двери
  brickWall(m, { ...wb, a0: X0, a1: X1, at: Z0 + t, top: low(X0, X1, i * 4), holes: gap(X0, X1, 'n'), seed: i }); brickWall(m, { ...wb, a0: X0, a1: X1, at: Z1, top: low(X0, X1, i * 4 + 1), holes: gap(X0, X1, 's'), seed: i + 50 });
  brickWall(m, { ...wb, along: 'z', a0: Z0 + t, a1: Z1 - t, at: X0 + t, top: low(Z0, Z1, i * 4 + 2), holes: gap(Z0, Z1, 'w'), seed: i + 90 }); brickWall(m, { ...wb, along: 'z', a0: Z0 + t, a1: Z1 - t, at: X1, top: low(Z0, Z1, i * 4 + 3), holes: gap(Z0, Z1, 'e'), seed: i + 130 });
  if (kind === 'chimney') {
    const sx = f.ruin ? Math.max(X0 + 8, Math.min(X1 - 8, f.ruin.x - (f.x0 + f.x1) / 2)) : q(X0 + 9, X1 - 9), rot = f.face === 'n' ? Math.PI : f.face === 'e' ? Math.PI / 2 : f.face === 'w' ? -Math.PI / 2 : 0;
    m.push().move(sx, g(sx, 0), q(-1, 2)).rotY(rot + q(-0.05, 0.05)); stove(m, { w: q(10, 13), d: q(9, 11), h: q(9, 12), tall: q(34, 52), broke: q(0.06, 0.3), seed: i + 3, tone: q(0.5, 0.64) }); m.pop();
    feet.push([sx - 7, sx + 7, -8, 7]);
  } else if (kind === 'wall' || kind === 'corner') {
    const hi = kind === 'wall' ? q(20, 33) : q(13, 21), ww = Math.min(w, f.ruin ? f.ruin.w + 4 : w * 0.6), left = f.ruin ? f.ruin.x < (f.x0 + f.x1) / 2 : q() < 0.5, a0 = left ? X0 : X1 - ww, a1 = left ? X0 + ww : X1, P = left ? [[a0, hi], [a0 + ww * 0.45, hi * 0.94], [a0 + ww * 0.7, hi * 0.55], [a1, 4]] : [[a0, 4], [a0 + ww * 0.3, hi * 0.5], [a0 + ww * 0.56, hi * 0.96], [a1, hi]];
    const wx = (a0 + a1) / 2 + (left ? -2 : 2);
    brickWall(m, { ...wb, a0, a1, at: Z0 + t, top: jag(P, { rough: 1.6, tooth: 3, seed: i + 7 }), holes: hi > 18 ? [{ a0: wx - 4, a1: wx + 4, y0: 7.5, y1: 16.5, arch: q() < 0.4 ? 2 : 0 }] : [], seam: 2, seed: i + 11 });
    const zl = Math.min(d, hi * 0.7); brickWall(m, { ...wb, along: 'z', a0: Z0 + t, a1: Z0 + zl, at: left ? X0 + t : X1, top: jag([[Z0, hi], [Z0 + zl * 0.4, hi * 0.72], [Z0 + zl, 4]], { rough: 1.4, tooth: 3, seed: i + 13 }), seed: i + 17 });
    feet.push([a0 - 1, a1 + 1, Z0 - 1.4, Z0 + t + 1.4], [left ? X0 - 1 : X1 - t - 1, left ? X0 + t + 1 : X1 + 1, Z0, Z0 + zl]);
  } else if (kind === 'arch') {
    const c = (f.face === 'n' || f.face === 's' ? X0 : Z0) + f.door, at = f.face === 's' ? Z1 : Z0 + t;
    brickWall(m, { ...wb, step: 2, tooth: 2, a0: c - 9, a1: c + 9, at, top: jag([[c - 9, 17], [c - 6, 26], [c + 5, 27.5], [c + 9, 13]], { rough: 0.8, tooth: 2, seed: i }), holes: [{ a0: c - 4.6, a1: c + 4.6, y0: -7, y1: 16, arch: 4.6 }], seed: i + 21 });
    feet.push([c - 10, c - 4.4, at - 4, at + 1.6], [c + 4.4, c + 10, at - 4, at + 1.6]);
  }
  if (kind !== 'chimney' || q() < 0.35) heap(m, q(-w * 0.2, w * 0.2), q(-d * 0.1, d * 0.25), Math.min(w, d) * q(0.3, 0.42), q(2.4, 5), i + 40, { g, n: 7, size: [1.4, 4], long: q() < 0.4 ? 1 : 0 });
  if (q() < 0.4) mossPad(m, q(X0 + 3, X1 - 3), q(Z0 + 3, Z1 - 3), q(3, 5.5), { g, h: 1, seed: i + 60, tufts: 5 });
  if (q() < 0.35) drift(m, 0, Z1 + 0.4, w * 0.8, q(6, 11), q(1.4, 3), { g, seed: i + 70 });
}
// мёртвый фонарь: столб согнуло; каждый третий лежит
function lamp(m, i, g) {
  const q = dice(300 + i), id = m.id(), o = IRONW(0, { id }), a = q(0, TAU), c = Math.cos(a), s = Math.sin(a);
  if (i % 3 === 1) { m.tube([[0, g(0, 0) + 0.8, 0], [c * 13, g(c * 13, s * 13) + 0.8, s * 13], [c * 25, g(c * 25, s * 25) + 0.9, s * 25]], 0.75, 5, o); m.push().move(c * 26, g(c * 26, s * 26) + 1.4, s * 26).rotY(q(0, 6)); m.box(-2, -1.3, -1.6, 2, 1.3, 1.6, T(0.24, { id })); m.pop(); m.box(-1.6, -3, -1.6, 1.6, 2.2, 1.6, T(0.3)); return; }
  const b = q(3, 9); m.box(-1.5, -4, -1.5, 1.5, 2.6, 1.5, T(0.3)); m.tube([[0, 0, 0], [c * b * 0.1, 12, s * b * 0.1], [c * b * 0.45, 21, s * b * 0.45], [c * b * 1.2, 26, s * b * 1.2], [c * b * 1.9, 25, s * b * 1.9]], u => 0.85 - 0.3 * u, 5, o); m.push().move(c * b * 2, 23.6, s * b * 2).rotZ(q(-0.5, 0.5)); m.taper(-1.9, -1.5, 1.9, 1.5, -1.6, -1.2, -1, 1.2, 1, 1.4, T(0.24, { id })); m.pop();
}
// машина на трассе: кузов врос по окна, колёс нет, стёкол нет
function car(m, i, g) {
  const q = dice(500 + i), id = m.id(), body = T(q(0.2, 0.44), { id }), dy = q(-2.6, -0.8); m.push().move(0, g(0, 0) + dy, 0).rotY(q(-0.35, 0.35) + (i % 2 ? Math.PI : 0)).rotZ(q(-0.09, 0.09)).rotX(q(-0.12, 0.12));
  m.taper(-17, -7, 17, 7, 1.6, -17, -7, 16.4, 7, 7.4, body); m.taper(-9, -6.6, 8, 6.6, 7.4, -6, -5.4, 4.6, 5.4, 12.6, T(body.tone + 0.05, { id: m.id() }));
  { const h = { ...HOLE, id: m.id() }; for (const s of [1, -1]) { const w = (x0, x1, X0, X1) => { const p = [[x0, 7.9, s * 6.5], [x1, 7.9, s * 6.5], [X1, 11.7, s * 5.62], [X0, 11.7, s * 5.62]]; m.poly(s > 0 ? p : p.reverse(), h); }; w(-7.6, -1, -5.4, -1); w(0.2, 6.6, 0.2, 4); } m.quad([8.05, 7.9, 5.4], [8.05, 7.9, -5.4], [5, 11.8, -4.6], [5, 11.8, 4.6], h); }
  if (q() < 0.6) { m.push().move(16.4, 7.4, 0).rotZ(0.9); m.box(-9, 0, -6.4, 0, 0.5, 6.4, T(body.tone + 0.08)); m.pop(); }   // капот задран
  m.pop();
}

export function quarterRuins(m, ctx) {
  const { cx, cy, ZS, box, ground, clear } = ctx, out = [], inBox = (x, y) => x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1;
  const at = (x, y, fn) => { const y0 = ground(x, y); m.push().move(x - cx, y0, (y - cy) * ZS); fn((px, pz) => ground(x + px, y + pz / ZS) - y0); m.pop(); };
  FOUNDATIONS.forEach((f, i) => {
    const x = (f.x0 + f.x1) / 2, y = (f.y0 + f.y1) / 2; if (!inBox(x, y) || [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1], [x, y]].some(p => clear(p[0], p[1]))) return;
    const feet = []; at(x, y, g => house(m, f, i, g, feet)); for (const [a, b, c, d] of feet) out.push({ x0: x + a, x1: x + b, y0: y + c / ZS, y1: y + d / ZS });
  });
  LAMPS.forEach((l, i) => { if (!inBox(l.x, l.gy) || clear(l.x, l.gy)) return; at(l.x, l.gy, g => lamp(m, i, g)); if (i % 3 !== 1) out.push({ x: l.x, y: l.gy, r: 2.4 }); });
  CARS.forEach((c, i) => { if (!inBox(c.x, c.gy) || clear(c.x, c.gy)) return; at(c.x, c.gy, g => car(m, i, g)); out.push({ x0: c.x - 17, x1: c.x + 17, y0: c.gy - 8, y1: c.gy + 8 }); });
  // мост над руслом: сваи и две доски, по которым не ходят — рядом сухое дно
  if (inBox(BRIDGE.x, BRIDGE.gy)) at(BRIDGE.x, BRIDGE.gy, g => { const w = T(0.2), H = BRIDGE.half; for (const [x, z, h, r] of [[-H, -4, 9, 0.05], [-H, 6, 6, -0.16], [H, -4, 7, 0.12], [H, 6, 10, -0.04]]) { m.push().move(x, g(x, z), z).rotZ(r); m.box(-1.2, -6, -1.2, 1.2, h, 1.2, w); m.pop(); }
    m.push().move(-H * 0.5, g(-H * 0.5, 0) + 3.4, 1).rotZ(-0.2).rotY(0.05); m.box(-H * 0.6, 0, -2, H * 0.6, 0.9, 0.4, T(0.26)); m.box(-H * 0.4, 0, 1.4, H * 0.7, 0.9, 3.6, T(0.22)); m.pop(); });
  // тупик у рельсов: брус на двух стойках, одна подломилась
  if (inBox(BUFFER.x, BUFFER.gy)) at(BUFFER.x, BUFFER.gy, g => { m.box(-1.4, -4, -7, 1.4, 9, -4.6, T(0.2)); m.push().move(0, g(0, 6), 6).rotX(0.5); m.box(-1.4, -4, -1.2, 1.4, 7, 1.2, T(0.2)); m.pop(); m.push().move(0, 6.2, 0).rotX(0.22); m.box(-1.8, 0, -10, 1.8, 3, 10, T(0.3)); m.pop(); });
  return out;
}

// ── ЭСТАКАДА ── line — линия игры ({ pts: [{ x, y, s }] }); опоры через STEP, где под ними нет дороги и вещи; между иными — рухнувший пролёт
export const PIER = { STEP: 78, TOP: 74, W: 40 };
export function ruinFlyover(m, line, ctx) {
  const { cx, cy, ZS, ground, free } = ctx, P = line.pts, out = []; if (!P || P.length < 3) return out;
  let s = 0, next = 46, n = 0, prev = null;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i]; s += Math.hypot(b.x - a.x, (b.y - a.y) * ZS); if (s < next) continue;
    if (!free(b.x, b.y, 9)) { next = s + 9; continue; } next = s + PIER.STEP;
    const yaw = Math.atan2(b.x - a.x, (b.y - a.y) * ZS), q = dice(700 + n), y0 = ground(b.x, b.y), H = PIER.TOP * q(0.86, 1.04), W = PIER.W, lean = n % 4 === 2 ? 0.13 : q(-0.03, 0.03);
    m.push().move(b.x - cx, y0, (b.y - cy) * ZS).rotY(yaw).rotZ(lean);
    m.taper(-6, -4.4, 6, 4.4, -10, -5, -3.6, 5, 3.6, H - 9, CONC(-0.04)); m.taper(-8, -5, 8, 5, H - 9, -W / 2, -5, W / 2, 5, H - 3, CONC(0.02)); m.box(-W / 2, H - 3, -5, W / 2, H, 5, CONC(0.08));   // ствол, оголовок раструбом, плита
    rebar(m, [q(-9, 9), H, 0], [0.15, 1, 0], [W * 0.62, 0, 4], 8, 8, n + 20); if (n % 3 === 0) rebar(m, [0, H - 1, 5], [0, 0.35, 1], [W * 0.7, 0, 0], 7, 12, n + 30);
    m.pop(); out.push({ x: b.x, y: b.y, r: 9 });
    // рухнувший пролёт: одним краем на земле, другим — на соседней опоре
    if (prev && n % 3 === 1) { const mx = (prev.x + b.x) / 2, my = (prev.y + b.y) / 2; if (free(mx, my, 24)) { const y1 = ground(mx, my), L = 58; m.push().move(mx - cx, y1 + 15, (my - cy) * ZS).rotY(yaw).rotX(-0.46).rotZ(0.06); plate(m, plateOutline(W * 0.9, L, { broke: 'ns', seed: n + 40, bite: 0.14 }), 4.4, CONC(0.04)); rebar(m, [0, -2, L * 0.43], [0, -0.1, 1], [W * 0.7, 0, 0], 8, 10, n + 50); m.pop(); out.push({ x: mx, y: my, r: 20 }); } }
    prev = b; n++;
  }
  return out;
}
