// ═══════════════════════════════════════
// ЗВУК ПОГОДЫ — дождь, гром и тишина полудня (weather.js, skygame.js; weave/SKY_3D_2026-12-31.md §5). Правила — как у всего верха (oversound.js): контекста нет — ни узла.
//   Подлинник звучит во всю ширину: у каждого уха свой шум, низ и верх. Оттиск — как по радио: один на оба уха, узкой полосой и тише: копия и на слух копия.
//   Под крышей слышно крышу: тент и доска гудят, железо звенит, снаружи шуршит глухо. Первые капли — по одной, в тишине.
//   Гром приходит за молнией с расстояния; полдень приглушает весь мир (undersound.js duck) — музыки он не касается.
// ═══════════════════════════════════════
import { ctx, filt, amp, chain, panner, wave, layer, run, ride, ready, anew, noise, env, stage } from './undersound.js';
import { grain, play } from './oversound.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + (b - a) * Math.random();
let bed = null; anew.push(() => { bed = null; });

// ── зёрна ── капля о землю, о воду, о крышу
const PAT = [0.09, b => b.hit(0.5, [[310, 0.6, 0.007], [640, 0.5, 0.005], [1250, 0.3, 0.003]], 0.8).hiss(0.3, 1200, 5200, 0.02, 0, 0.05, 2.4)];
const PLIP = [0.16, b => b.drops(0.9, 1 + Math.floor(b.R(0, 2)), 1100, 2700, 0.012).hiss(0.05, 2000, 6000, 0.02)];
const TENT = [0.16, b => b.hit(1, [[92, 0.8, 0.02], [186, 0.7, 0.014], [410, 0.35, 0.007]], 2.6)];
const TIN = [0.24, b => b.hit(0.8, [[620, 0.5, 0.03], [1410, 0.6, 0.026], [2330, 0.4, 0.018], [3900, 0.25, 0.01]], 0.6)];
// одна капля в тишине: до неё мир молчит
export function oneDrop(pan = 0, lv = 1) { if (!ready()) return; play(grain('plip1', PLIP, 4), { lv: 0.13 * lv, rate: R(0.82, 1), pan }); play(grain('pat', PAT, 5), { lv: 0.06 * lv, pan, at: 0.004 }); }

// нога в луже: шлепок и брызги; run — бегом
const SPLASH = [0.34, b => b.hiss(0.5, 500, 3400, 0.07, 0.004, 0.02, 1.6).drops(0.55, 4 + Math.floor(b.R(0, 4)), 700, 2100, 0.1).hit(0.35, [[150, 0.6, 0.02], [310, 0.4, 0.012]], 1.4)];
export function wade(pan = 0, run = 0) { if (!ready()) return; play(grain('wade', SPLASH, 5), { lv: 0.075 + 0.05 * run, rate: R(0.85, 1.15), pan }); }

let debt = 0;
// k — сколько дождя (0…1), line — подлинник, cover — крыша над головой (0 — небо, 1 — крыша), roof — 'tent' | 'tin' | null, wet — сколько луж, far — глуше (в доме). Зовут каждый шаг
export function rain(k, { line = false, cover = 0, roof = null, wet = 0, far = 0, dt = 1 / 60 } = {}) {
  if ((!bed && !(k > 0.002)) || !ready()) return;
  const t = ctx.currentTime;
  if (!bed) {
    const L = bed = layer(); L.lid = filt('lowpass', 15000, 0.4); L.lid.connect(L.g); L.wide = amp(0); L.one = amp(0); L.wide.connect(L.lid); L.one.connect(L.lid);
    for (const s of [-1, 1]) { const n = run(L, noise(), R(0, 2)), hiss = filt('highpass', 1700, 0.4), top = filt('lowpass', 8200, 0.4), body = filt('bandpass', 420, 0.5), g = amp(0.8); n.playbackRate.value = s < 0 ? 0.91 : 1.06; chain(run(L, wave(s < 0 ? 0.23 : 0.31), R(0, 6)), amp(0.18), g.gain); chain(n, hiss, top, amp(0.62), g); chain(n, body, amp(0.9), g); chain(g, panner(0.8 * s), L.wide); }
    { const n = run(L, noise(), R(0, 2)), a = filt('highpass', 520, 0.7), b = filt('lowpass', 2500, 0.8), g = amp(0.8); n.playbackRate.value = 0.8; chain(run(L, wave(0.17), R(0, 6)), amp(0.2), g.gain); chain(n, a, b, g, L.one); }   // оттиск: полоса телефона, оба уха слышат одно
  }
  const L = bed, lv = Math.sqrt(cl(k)); debt = Math.min(3, debt + dt * (cover > 0.5 ? 13 : line ? 15 : 7) * lv * (1 - 0.7 * far));      // близкие капли — поштучно: копятся каждый шаг, при любой частоте кадров их столько же
  if (!ride(L, k > 0.002 ? 1 : 0, 0.7, () => { if (bed === L) bed = null; })) return;
  L.wide.gain.setTargetAtTime(line ? 0.15 * lv * (1 - 0.45 * cover) : 0, t, 0.3); L.one.gain.setTargetAtTime(line ? 0 : 0.085 * lv * (1 - 0.35 * cover), t, 0.4);
  L.lid.frequency.setTargetAtTime(15000 * (620 / 15000) ** cl(0.75 * cover + 0.85 * far), t, 0.3);
  // под крышей — по крыше
  while (debt >= 1) {
    debt -= 1; const pan = R(-0.9, 0.9), v = R(0.35, 1) ** 1.5, at = R(0, 0.05);
    if (cover > 0.5) play(roof === 'tin' ? grain('tin', TIN, 5) : grain('tent', TENT, 5), { at, lv: (roof === 'tin' ? 0.03 : 0.075) * v * lv, rate: R(0.8, 1.35), pan: pan * 0.7 });
    else if (Math.random() < 0.15 + 0.4 * wet) play(grain('plip1', PLIP, 4), { at, lv: 0.022 * v * lv, rate: R(0.9, 1.5), pan });
    else play(grain('pat', PAT, 5), { at, lv: 0.028 * v * lv, rate: R(0.7, 1.4), pan });
  }
}

// гром: d — сколько до удара, pan — откуда. Близкий — с треском, дальний — одним низом; раскаты приходят с разных сторон. Отдаёт, через сколько секунд дошёл
export const thunderLag = d => 0.35 + Math.max(0, d) / 1500;
export function thunder(d, pan = 0, cover = 0) {
  const lag = thunderLag(d); if (!ready()) return lag;
  const near = cl(1 - d / 2600), t0 = ctx.currentTime + lag, lid = filt('lowpass', cover ? 420 : 9000, 0.5), g = amp(0.68); chain(lid, g, stage());
  const clap = (at, f, a, len, lv, p, q = 0.6) => { const n = noise(), b = filt('lowpass', f, q), e = amp(0); env(e, t0 + at, [[a, lv], [a + len * 0.25, lv * 0.55], [a + len, 0]]); n.playbackRate.value = R(0.5, 0.9); chain(n, b, e, panner(cl(p, -1, 1)), lid); n.start(t0 + at, R(0, 1.5)); n.stop(t0 + at + a + len + 0.1); };
  if (near > 0.35) { clap(0, 5200, 0.004, 0.24, 0.5 * near, pan, 0.4); clap(0.05, 1900, 0.01, 0.5, 0.62 * near, pan * 0.6); }
  const n = 5 + Math.floor(R(0, 4)); let at = 0.04; for (let i = 0; i < n; i++) { const p = pan * (1 - i / n) + R(-0.6, 0.6), up = R(0.03, 0.22), lv = (1.5 + 0.9 * near) * 0.82 ** i; clap(at, R(80, 220) + 180 * near, up, R(0.9, 2.4), lv, p); clap(at, 560, up * 0.7, R(0.5, 1.1), lv * 0.2, p); at += R(0.18, 0.75); }   // второй, повыше, — тем, у кого динамик низа не отдаёт
  setTimeout(() => { try { g.disconnect(); } catch (e) { /* уже снят */ } }, (lag + at + 5) * 1000);
  return lag;
}
