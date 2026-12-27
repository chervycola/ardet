// ═══════════════════════════════════════
// КВАРТАЛ И ЭСТАКАДА В РАЗВАЛИНАХ — фон, на котором остались костёр и W (weave/TOWN_RUINS_2026-12-24.md).
// Квартал: от домов на прежних фундаментах (src/world/town.js FOUNDATIONS) — цоколи по колено и печи с трубами: печная труба на
// пепелище держится дольше стен. Огрызков стен и дверных арок, что стояли здесь в целом городке, нет: стёрлись до земли, и горизонт открыт.
// Мёртвые фонари согнуло, машины на трассе вросли по окна, мост над руслом — сваи. Сухой ельник на севере лёг буреломом.
// Эстакада: настил рухнул, стоят опоры с арматурой на оголовках — ряд, которому больше нечего держать.
// Всё — одной неподвижной формой: m — сборщик в осях сцены; ctx: { cx, cy, ZS, box, ground(x, y), clear(x, y), quiet(x, y), trail(x, y), pick(x, y) } —
// точки карты: где не ставить, где не выше колена, где идёт тропа, докуда дошёл огонь (main.js). Отдаёт упоры карты: { x, y, r } или { x0, x1, y0, y1 }.
// ═══════════════════════════════════════
import { FOUNDATIONS, LAMPS, CARS, BRIDGE, BUFFER } from '../src/world/town.js';
import { T, hh, TAU } from './inks.js';
import { brickWall, plate, plateOutline, rebar, heap, stove, jag, dice, mossPad, drift, CONC, IRONW, HOLE, KIT } from './ruinkit.js';

// что стоит на фундаменте: печь — где в целом городке была труба; у прочих — один цоколь. quiet — у двери дома пробуждения и
// на первых шагах к костру: там, как и в целом городке, ничего выше колена (wakehouse.js doorFree)
export const remainOf = (f, i, quiet = false) => (!quiet && f.ruin && f.ruin.kind === 'chimney' ? 'chimney' : 'plinth');
// печи — в трёх видах, вперемежку: труба ещё стоит; труба легла рядом; одно тело. Одинаковых подряд нет — иначе пепелище читается кладбищем
export const FLUES = ['tall', 'lain', 'tall', 'bare'];
const HEARTHS = FOUNDATIONS.map((f, i) => (f.ruin && f.ruin.kind === 'chimney' ? i : -1)).filter(i => i >= 0);
export const flueOf = i => FLUES[Math.max(0, HEARTHS.indexOf(i)) % FLUES.length];

// passed(along, at, a0, a1) — где стену пересекает тропа: там кладки нет, по камням не ходят
function house(m, f, i, g, feet, quiet, passed, path) {
  const w = f.x1 - f.x0, d = f.y1 - f.y0, X0 = -w / 2, X1 = w / 2, Z0 = -d / 2, Z1 = d / 2, q = dice(100 + i), kind = remainOf(f, i, quiet), ink = T(q(0.24, 0.36), { id: m.id() }), t = 3.4, wb = { t, y0: -6, step: 2, tooth: 3, ink }, hi = quiet ? 3.4 : 6.4;
  const low = (a0, a1, s) => jag([[a0, q(1.6, hi)], [a0 + (a1 - a0) * q(0.25, 0.45), q(0.6, hi)], [a0 + (a1 - a0) * q(0.6, 0.8), q(1, hi)], [a1, q(1.6, hi)]], { rough: 0.8, seed: s });
  const gap = (a0, a1, side) => [...(f.face === side ? [{ a0: a0 + f.door - 4, a1: a0 + f.door + 4, y0: 0.2, y1: 40 }] : []), ...passed(side === 'n' || side === 's' ? 'x' : 'z', side === 'n' ? Z0 : side === 's' ? Z1 : side === 'w' ? X0 : X1, a0, a1).map(([p, q]) => { const at = side === 'n' ? Z0 : side === 's' ? Z1 : side === 'w' ? X0 : X1, y = v => (side === 'n' || side === 's' ? g(v, at) : g(at, v)); return { a0: p, a1: q, y0: Math.min(y(p), y((p + q) / 2), y(q)) - 1, y1: 40 }; })];
  // цоколь по контуру, в фасаде — порог двери
  brickWall(m, { ...wb, a0: X0, a1: X1, at: Z0 + t, top: low(X0, X1, i * 4), holes: gap(X0, X1, 'n') }); brickWall(m, { ...wb, a0: X0, a1: X1, at: Z1, top: low(X0, X1, i * 4 + 1), holes: gap(X0, X1, 's') });
  brickWall(m, { ...wb, along: 'z', a0: Z0 + t, a1: Z1 - t, at: X0 + t, top: low(Z0, Z1, i * 4 + 2), holes: gap(Z0, Z1, 'w') }); brickWall(m, { ...wb, along: 'z', a0: Z0 + t, a1: Z1 - t, at: X1, top: low(Z0, Z1, i * 4 + 3), holes: gap(Z0, Z1, 'e') });
  if (kind === 'chimney') {
    const sx = f.ruin ? Math.max(X0 + 8, Math.min(X1 - 8, f.ruin.x - (f.x0 + f.x1) / 2)) : q(X0 + 9, X1 - 9), rot = f.face === 'n' ? Math.PI : f.face === 'e' ? Math.PI / 2 : f.face === 'w' ? -Math.PI / 2 : 0;
    const sz = q(-1, 2), c = Math.cos(rot), s = Math.sin(rot), out = (x, z) => [sx + x * c + z * s, sz - x * s + z * c], y0 = g(sx, 0);                        // точка печи → точка дома
    // куда лечь трубе: в ту сторону, где до стены дальше и где не идёт тропа; нет такой — трубы нет вовсе
    const side = [1, -1].map(k => { const [x, z] = out(k * 30, -5); return { k, free: Math.min(X1 - x, x - X0, Z1 - z, z - Z0), path: [10, 16, 22, 28, 34].some(r => path(...out(k * r, -5))) }; }).filter(o => !o.path).sort((a, b) => b.free - a.free)[0], flue = flueOf(i) === 'lain' && !side ? 'bare' : flueOf(i);
    m.push().move(sx, y0, sz).rotY(rot + q(-0.05, 0.05)); const lain = stove(m, { w: q(10, 13), d: q(9, 11), h: q(9, 12), tall: q(36, 56), broke: q(0.3, 0.62), seed: i + 3, tone: q(0.36, 0.46), flue, side: side ? side.k : 1, g: (x, z) => g(...out(x, z)) - y0 }); m.pop();
    feet.push([sx - 7, sx + 7, -8, 7]); if (lain) { const P = [[lain[0], lain[2]], [lain[1], lain[2]], [lain[0], lain[3]], [lain[1], lain[3]]].map(([x, z]) => out(x, z)), X = P.map(p => p[0]), Z = P.map(p => p[1]); feet.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]); }
  } else if (!quiet && q() < 0.5) heap(m, q(-w * 0.2, w * 0.2), q(-d * 0.1, d * 0.25), Math.min(w, d) * q(0.3, 0.42), q(2.4, 5), i + 40, { g, n: 6, size: [1.4, 4], long: q() < 0.4 ? 1 : 0, slabs: q() < 0.5 ? 1 : 0 });
  if (q() < 0.4) mossPad(m, q(X0 + 4, X1 - 4), q(Z0 + 4, Z1 - 4), q(3, 5.5), { g, h: 1, seed: i + 60, tufts: 5 });
  if (q() < 0.5 && !passed('x', Z1 + 4, X0, X1).length) drift(m, 0, Z1 + 0.4, w * 0.9, q(6, 11), q(1.6, 3.4), { g, seed: i + 70 });                      // песок — всегда с юга: съедает низ стены
}
// мёртвый фонарь: столб согнуло; каждый третий лежит — и тот, что у двери дома пробуждения
function lamp(m, i, g, down = i % 3 === 1, turn = 0) {
  const q = dice(300 + i), id = m.id(), o = IRONW(0, { id }), a = q(0, TAU) + turn, c = Math.cos(a), s = Math.sin(a);
  if (down) { m.tube([[0, g(0, 0) + 0.8, 0], [c * 13, g(c * 13, s * 13) + 0.8, s * 13], [c * 25, g(c * 25, s * 25) + 0.9, s * 25]], 0.75, 5, o); m.push().move(c * 26, g(c * 26, s * 26) + 1.4, s * 26).rotY(q(0, 6)); m.box(-2, -1.3, -1.6, 2, 1.3, 1.6, T(0.24, { id })); m.pop(); m.box(-1.6, -3, -1.6, 1.6, 2.2, 1.6, T(0.3)); return; }
  const b = q(3, 9); m.box(-1.5, -4, -1.5, 1.5, 2.6, 1.5, T(0.3)); m.tube([[0, 0, 0], [c * b * 0.1, 12, s * b * 0.1], [c * b * 0.45, 21, s * b * 0.45], [c * b * 1.2, 26, s * b * 1.2], [c * b * 1.9, 25, s * b * 1.9]], u => 0.85 - 0.3 * u, 5, o); m.push().move(c * b * 2, 23.6, s * b * 2).rotZ(q(-0.5, 0.5)); m.taper(-1.9, -1.5, 1.9, 1.5, -1.6, -1.2, -1, 1.2, 1, 1.4, T(0.24, { id })); m.pop();
}
// машина на трассе: кузов врос по окна, колёс нет, стёкол нет. v — вид её рисунка (src/sprites/highway.js carWreck): та же, что стояла здесь до огня, —
// легковая, малолитражка, фургон, перевёрнутая, грузовик — и носом туда же
function car(m, i, g, v = 0) {
  const q = dice(500 + i), id = m.id(), body = T(q(0.2, 0.44), { id }), dy = q(-2.6, -0.8), up = T(body.tone + 0.05, { id: m.id() }), h = { ...HOLE, id: m.id() }, left = v >= 54 ? !(v % 2) : !((v / 6 | 0) % 2), kind = v >= 54 ? 6 : v % 6;
  m.push().move(0, g(0, 0) + dy, 0).rotY(q(-0.35, 0.35) + (left ? Math.PI : 0)).rotZ(q(-0.09, 0.09)).rotX(q(-0.12, 0.12));
  // окна в скошенном боку: низ и верх проёма, полуширина кузова у низа и у верха
  const panes = (y0, y1, z0, z1, L) => { for (const s of [1, -1]) for (const [x0, x1, X0, X1] of L) { const p = [[x0, y0, s * z0], [x1, y0, s * z0], [X1, y1, s * z1], [X0, y1, s * z1]]; m.poly(s > 0 ? p : p.reverse(), h); } };
  if (kind === 6) {                                                              // грузовик: кабина, рама, от бортов — стойки
    m.taper(8, -7, 21, 7, 2, 8.6, -6.6, 20.4, 6.6, 12, body); m.taper(8.6, -6.6, 19.6, 6.6, 12, 9.4, -5.8, 16.6, 5.8, 19, up); panes(12.6, 18, 6.55, 5.95, [[10.6, 18, 10.8, 16]]); m.quad([19.4, 12.6, 5.6], [19.4, 12.6, -5.6], [16.9, 18.2, -5], [16.9, 18.2, 5], h);
    const f = IRONW(0, { id: m.id() }); for (const z of [-3.4, 3.4]) m.box(-22, 3, z - 0.7, 8, 4.8, z + 0.7, f); for (let k = 0; k < 6; k++) { const x = -21 + k * 5.4; m.box(x - 0.6, 4.8, -7, x + 0.6, 5.6, 7, f); for (const z of [-7, 7]) if (q() < 0.6) m.box(x - 0.4, 5.6, z - 0.4, x + 0.4, 5.6 + q(2, 6), z + 0.4, f); }
  } else if (kind === 5) {                                                       // перевёрнутая: крыша смята о землю, днищем кверху
    m.taper(-7, -5, 7, 5, 1, -9, -6.6, 8, 6.6, 4.6, up); panes(1.6, 4.2, 5.2, 6.5, [[-6, -0.6, -7.4, -0.6], [0.6, 6, 0.6, 7]]); m.taper(-16.4, -7, 16.4, 7, 4.6, -17, -7, 17, 7, 10, body); const f = IRONW(0, { id: m.id() }); for (const x of [-10.5, 10.5]) { m.box(x - 0.6, 10, -6.4, x + 0.6, 11, 6.4, f); for (const z of [-5.6, 5.6]) m.push().move(x, 10.6, z).rotX(Math.PI / 2).lathe([[2.2, -0.8], [2.2, 0.8]], 8, f).pop(); }
  } else if (kind === 3) {                                                       // фургон: один высокий короб, дверь в боку выбита
    m.taper(-18, -7.4, 18, 7.4, 1.6, -18, -7.4, 17.4, 7.4, 8.4, body); m.taper(-18, -7.4, 12.4, 7.4, 8.4, -17.4, -6.9, 8.6, 6.9, 16.6, up); panes(3.4, 15, 7.45, 7.05, [[-13, -3, -13, -3]]); panes(9.4, 15, 7.4, 7.05, [[1, 9.6, 1, 7]]); m.quad([12, 9, 6], [12, 9, -6], [9, 15.8, -5.6], [9, 15.8, 5.6], h);
  } else {                                                                      // легковая; малолитражка короче и выше
    const s = kind === 2 ? 1 : 0, L = s ? 14 : 17, a = s ? -11.6 : -9, b = s ? 6.4 : 8, A = s ? -10 : -6, C = s ? 3.4 : 4.6, H = s ? 13.8 : 12.6;
    m.taper(-L, -7, L, 7, 1.6, -L, -7, L - 0.6, 7, 7.4, body); m.taper(a, -6.6, b, 6.6, 7.4, A, -5.4, C, 5.4, H, up); panes(7.9, H - 0.9, 6.5, 5.62, [[a + 1.4, -1, A + 0.6, -1], [0.2, b - 1.4, 0.2, C - 0.6]]); m.quad([b + 0.05, 7.9, 5.4], [b + 0.05, 7.9, -5.4], [C + 0.4, H - 0.8, -4.6], [C + 0.4, H - 0.8, 4.6], h);
    if (q() < 0.6) { m.push().move(L - 0.6, 7.4, 0).rotZ(0.9); m.box(-L * 0.53, 0, -6.4, 0, 0.5, 6.4, T(body.tone + 0.08)); m.pop(); }   // капот задран
  }
  m.pop();
}

// сухая ель, что легла: ствол вдоль a, обломки сучьев; корень вывернут диском
export function fallenSpruce(m, seed, g) {
  const q = dice(seed), a = q(0, TAU), c = Math.sin(a), s = Math.cos(a), L = q(52, 88), at = u => { const x = c * L * u, z = s * L * u; return [x, g(x, z) + 1.6 * (1 - u) + 0.5, z]; }, o = T(0.18, { id: m.id() });
  m.tube([at(0), at(0.35), at(0.7), at(1)], u => 1.7 * (1 - u) + 0.3, 6, o); for (let k = 0; k < 7; k++) { const u = 0.2 + k * 0.11, p = at(u), b = a + (k % 2 ? 1 : -1) * q(0.7, 1.4), l = q(5, 11) * (1.2 - u); m.tube([p, [p[0] + Math.sin(b) * l, p[1] + q(1, 5), p[2] + Math.cos(b) * l]], 0.26, 3, o); }
  m.push().move(...at(0)).rotY(a).rotX(q(-0.2, 0.2)); m.poly(Array.from({ length: 9 }, (_, k) => { const t = k / 9 * TAU, r = q(3.4, 6.4); return [Math.sin(t) * r, Math.cos(t) * r + 1.4, -0.4]; }).reverse(), T(0.14, { id: o.id })); m.pop();
}
// какие ели стоят и в развалинах: каждая четвёртая, кучками
export const spruceStands = tr => hh(Math.floor(tr.x / 150), Math.floor(tr.gy / 150), 9) < 0.34 && hh(tr.x, tr.gy, 4) < 0.7;

export function quarterRuins(m, ctx) {
  const { cx, cy, ZS, box, ground, clear, quiet, trail = () => false, pick = null } = ctx, out = [], inBox = (x, y) => x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1 && (!pick || pick(x, y));
  const at = (x, y, fn) => { const y0 = ground(x, y), old = !ctx.old || ctx.old(x, y); KIT.moss = old; KIT.sand = old ? null : ctx.ash ?? null; const a0 = m.a.length; m.push().move(x - cx, y0, (y - cy) * ZS); fn((px, pz) => ground(x + px, y + pz / ZS) - y0); m.pop(); KIT.moss = true; KIT.sand = null; const sk = ctx.soot ? ctx.soot(x, y) : null; if (sk) for (let i = a0; i < m.a.length; i += 4) m.a[i] *= sk[m.n[i / 4 * 3 + 1] > 0.7 ? 1 : 0]; };   // на свежей гари — ни мха, ни чистого песка, а верх цоколя чернее бока: пепел лежит на нём, и он не светлее земли вокруг
  FOUNDATIONS.forEach((f, i) => {
    const x = (f.x0 + f.x1) / 2, y = (f.y0 + f.y1) / 2; if (!inBox(x, y) || [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1], [x, y]].some(p => clear(p[0], p[1]))) return;
    const passed = (along, p, a0, a1) => { const L = []; for (let a = a0; a <= a1; a += 1) { const [px, pz] = along === 'x' ? [a, p] : [p, a]; if (!trail(x + px, y + pz / ZS)) continue; const q = L[L.length - 1]; if (q && a - q[1] < 1.5) q[1] = a; else L.push([a, a]); } return L.map(([p0, p1]) => [p0 - 1, p1 + 1]); };
    const feet = []; at(x, y, g => house(m, f, i, g, feet, quiet(x, y), passed, (px, pz) => trail(x + px, y + pz / ZS))); for (const [a, b, c, d] of feet) out.push({ x0: x + a, x1: x + b, y0: y + c / ZS, y1: y + d / ZS });
  });
  LAMPS.forEach((l, i) => { if (!inBox(l.x, l.gy) || clear(l.x, l.gy)) return; const down = i % 3 === 1 || quiet(l.x, l.gy), a0 = dice(300 + i)(0, TAU);
    const across = t => [6, 12, 18, 24, 29].some(r => trail(l.x + Math.cos(a0 + t) * r, l.gy + Math.sin(a0 + t) * r / ZS)); let turn = 0; if (down) for (let k = 0; k < 8 && across(turn); k++) turn += TAU / 8;   // лёг — но не поперёк тропы
    at(l.x, l.gy, g => lamp(m, i, g, down, turn)); if (!down) out.push({ x: l.x, y: l.gy, r: 2.4 }); });
  CARS.forEach((c, i) => { if (!inBox(c.x, c.gy) || clear(c.x, c.gy)) return; at(c.x, c.gy, g => car(m, i, g, c.v)); const hw = c.v >= 54 ? 22 : 17; out.push({ x0: c.x - hw, x1: c.x + hw, y0: c.gy - 8, y1: c.gy + 8 }); });
  // мост над руслом: сваи и две доски, по которым не ходят — рядом сухое дно
  if (inBox(BRIDGE.x, BRIDGE.gy)) at(BRIDGE.x, BRIDGE.gy, g => { const w = T(0.2), H = BRIDGE.half; for (const [x, z, h, r] of [[-H, -4, 9, 0.05], [-H, 6, 6, -0.16], [H, -4, 7, 0.12], [H, 6, 10, -0.04]]) { m.push().move(x, g(x, z), z).rotZ(r); m.box(-1.2, -6, -1.2, 1.2, h, 1.2, w); m.pop(); }
    m.push().move(-H * 0.5, g(-H * 0.5, 0) + 3.4, 1).rotZ(-0.2).rotY(0.05); m.box(-H * 0.6, 0, -2, H * 0.6, 0.9, 0.4, T(0.26)); m.box(-H * 0.4, 0, 1.4, H * 0.7, 0.9, 3.6, T(0.22)); m.pop(); });
  // тупик у рельсов: брус на двух стойках, одна подломилась
  if (inBox(BUFFER.x, BUFFER.gy)) out.push({ x0: BUFFER.x - 2.4, x1: BUFFER.x + 2.4, y0: BUFFER.gy - 9 / ZS, y1: BUFFER.gy + 9 / ZS });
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
