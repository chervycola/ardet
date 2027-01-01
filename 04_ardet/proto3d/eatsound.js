// ═══════════════════════════════════════
// КАК СЛЫШИТ ТОТ, КТО СЪЕЛ — звук спорыньи. Слово автора 1.01.2027: «Ставить спорынью»; замысел — weave/SPORYNYA_2026-12-31.md. Правила — как у всего верха (oversound.js): звук спит — ни узла.
//   КРЫШКА. Мир глохнет, как под водой (undersound.js lidTo): верх уходит первым, следом стороны, остаётся низ и глухой гул. Мимо крышки идёт только то, что в этом мире цело: открытый огонь, нити, петух
//     и собственный шаг.
//   НИТИ. Путей идей восемь (threads3.js), и каждый — струна от вещи к вещи. Ветер в натянутой струне поёт не саму ноту, а её обертон: так устроена эолова арфа — все струны в одну ноту, а голоса разные.
//     Здесь так же: основной тон один, у каждого пути свой обертон, со второго по девятый (EATS.WIRE). Ближе — громче; слышно, с какой стороны она проходит; у вещи, где нить завязана, под обертоном
//     проступает сам основной тон. Тон живой: сила и высота у него гуляют сами, как у струны на ветру, — ни сигнала, ни мелодии в нём нет. Играет музыка — строй берётся от неё (eattune.js).
//   ШАГ — сухой щелчок сканера в два касания, по той же земле чуть другой, и от него по точкам бежит кольцо (grainprint.js STEP): слышно его RING секунд, пока оно рядом. Обычный шаг уходит, когда
//     рассыпается земля под ногами (eatSound.foot — сколько от него осталось: множитель громкости), и возвращается первым.
//   W. Рядом с ним нити молчат; смотрит в глаза — смолкает всё, кроме костра. ВЕКО закрылось — провал; огонь горит и тут. ПЕТУХ — eatgrain.js: первый крик ещё сквозь воду, третий — полный, и на каждом
//     мир на миг выныривает.
// Зовёт main.js: step — каждый шаг мира, последним из звуков; перестал звать — через полторы секунды всё сойдёт само. Не съел — ни узла, ни счёта.
// ═══════════════════════════════════════
import { ctx, noise, filt, amp, chain, panner, wave, layer, run, ride, past, lidTo, lidOff, ready, anew } from './undersound.js';
import { grain, play, panOf } from './oversound.js';
import { sculpt } from './soundgrain.js';
import { hear } from './roadkit.js';
import { THREADS } from './threads3.js';
import { ZS } from './terrain.js';
import { makeTune, tunePart, tuneStep } from './eattune.js';
import { dice, crowOf, crowLen, echoOf, CROW_SR, INHALE, CRUST, tickOf, ringOf } from './eatgrain.js';
export { CRUST, CLUCK, ALARM, FLAP, RING, cryOf, beakOf } from './eatgrain.js';      // рецепты — вещам: sound(E, 'cluck', CLUCK, x, z, …) из roadkit.js или aloud — отсюда; cryOf, beakOf — поза в такт крику

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); }, R = (a, b) => a + (b - a) * Math.random();
export const EATS = {
  TOP: [20000, 300], DEEP: 0.9, ONE: 0.8, HUM: 0.02,        // крышка: докуда слышно, Гц, — не съел и съел; громкость того, что слышно; насколько оба уха слышат одно; глухой гул под ней
  // обертон каждой нити, по порядку threads3.js. Рука — пятый: пальцев пять. Счёт — второй: раз, два. Пустое место — третий: пустая квинта. Колесница солнца — шестой: колесо о шести спицах. Слон и
  // шут — седьмой: этой ноты нет ни на каких клавишах. Голова быка, буква «А», — четвёртый: от своей ноты это ля, 440. Рай — девятый: дальше всех. Унесённый огонь — восьмой: та же нота, не убыла
  WIRE: [5, 2, 3, 6, 7, 4, 9, 8],
  LV: { 2: 0.056, 3: 0.041, 4: 0.033, 5: 0.028, 6: 0.024, 7: 0.021, 8: 0.018, 9: 0.016 },       // громкость у самой нити: низкому нужно больше, высокому меньше, чтобы на слух вышло ровно
  NEAR: 60, FAR: 700, KNOT: [150, 30], RISE: [0.07, 0.34],   // на столько единиц отошёл — слабее в два с половиной раза; дальше не слышно; у вещи — от и до; когда нити встают из-под земли (grainprint.js stagesOf)
  GLIDE: 2.6, VAGUE: 0.3, FOOT: [0.87, 0.98],             // скольжение к новой ноте, с; сколько остаётся от нитей, когда у музыки ноты не разобрать: петь мимо — так хоть тихо; когда рассыпается земля под ногами
  TICK: 0.125, TAIL: 0.0095, CRUST: 0.26,                   // вершины: щелчок, кольцо, корка
  CROW: { LV: [0, 0.15, 0.2, 0.27], GAP: 4, AGAIN: 20, WET: [0, 0.45, 0.7, 1], LIFT: [0, 0.3, 0.5, 0.8] },      // крик: вершины по порядку; не чаще чем раз в столько секунд; тот же самый — не раньше чем через столько; сколько верха пропускает вода; на сколько мир выныривает
};
const block = par => { try { par.automationRate = 'k-rate'; } catch (e) { /* считается по отсчётам — дороже, но так же */ } };

// ── ГДЕ НИТИ ── чистый счёт: для каждого пути — ближайшая точка его нити: [громкость 0…1, сторона −1…1, у вещи ли 0…1]. x, y — карта мира, cam — глаз от уровня моря (S.camY), yaw — куда смотрит
export function threadsAt(x, y, cam, yaw, list = THREADS) {
  return list.map(([, lift, L]) => {
    let best = 1e18, bx = 0, bz = 0, knot = 1e18;
    for (let i = 0; i < L.length; i++) {
      const [, x1, y1, h1] = L[i], kx = x1 - x, kz = (y1 - y) * ZS; knot = Math.min(knot, kx * kx + kz * kz); if (!i) continue;
      const [, x0, y0, h0] = L[i - 1], dx = x1 - x0, dz = (y1 - y0) * ZS, t = cl(((x - x0) * dx + (y - y0) * ZS * dz) / (dx * dx + dz * dz || 1)), ex = x0 + dx * t - x, ez = (y0 - y) * ZS + dz * t, ey = h0 + (h1 - h0) * t + lift - cam, d = ex * ex + ez * ez + ey * ey; if (d < best) { best = d; bx = ex; bz = ez; }
    }
    const d = Math.sqrt(best), flat = Math.hypot(bx, bz), lv = (EATS.NEAR / (EATS.NEAR + d)) ** 1.3 * (1 - sm(EATS.FAR * 0.5, EATS.FAR, d));
    return [lv, panOf(bx, bz, yaw) * 0.85 * sm(0, 45, flat), 1 - sm(EATS.KNOT[1], EATS.KNOT[0], Math.sqrt(knot))];
  });
}

// нить — тройкой (threadsAt): громкость, сторона, у вещи ли. Двойка — близость по прямой: громкость — её квадрат, а у вещи ли, видно по тому, что близость полная
const heard = n => { const v = cl(+(n && n[0]) || 0), p = cl(+(n && n[1]) || 0, -1, 1); return n && n.length > 2 ? [v, p, cl(+n[2] || 0)] : [v * v, p, sm(0.72, 1, v)]; };
// звук вещи, которая в этом мире цела (петух), — мимо крышки. Всё прочее — как sound из roadkit.js; никто не съел — то же самое
export function aloud(E, key, make, x, z, { R: reach = 220, lv = 0.05, rate = 1, at = 0 } = {}) { const h = hear(E, x, z, reach); if (!h || !ready()) return false; play(grain('road:' + key, make), { lv: lv * h.lv, rate, pan: h.pan, back: h.back, at, to: past() }); return true; }

// ── ЧТО ИГРАЕТ ── кусок трека берём у эфира сами, как ухо картинки (ear.js): у него на это одна дверь, onpart, — встаём в неё вместе с тем, кто там уже стоит, и его не перебиваем. Куски, уложенные раньше, эфир
// повторяет каждому новому слушателю — их прежнему не пересылаем: он их уже слышал. Дверь заняли после нас — встаём снова
let was = null, mute = false, inside = false, tune = null; anew.push(() => { tune = null; });
const tap = p => { if (inside) return; inside = true; try { if (!mute && was) was(p); } finally { inside = false; } if (tune) tunePart(tune, p); };      // inside: вдруг и прежний зовёт нас — по кругу не ходим
const radio = () => (typeof window !== 'undefined' && window.ArdetAudio) || null;
// новый ход — новый строй (again): дверь уже наша, а куски, уложенные до него, эфир назовёт снова, только если встать в неё ещё раз
let again = false;
function listen() { const A = radio(); if (!A || (A.onpart === tap && !again)) return; if (A.onpart !== tap) was = A.onpart || null; again = false; mute = true; try { A.onpart = tap; } finally { mute = false; } }
function retune(dt) { listen(); const A = radio(), h = A ? A.hearing : null, tone = A && !h ? A.tone : null; return tuneStep(tune, { id: h ? h.id : null, t: h ? h.t : 0, dt, drone: tone && tone.hz ? { hz: tone.hz, third: tone.iv && Math.abs(tone.iv - 1.2) < 0.01 ? 'minor' : 'major' } : null }); }      // tone — гул вместо файла (ardet-tracks.js makeDrone): его нота известна и так

// ── ГОЛОС НИТИ ──
// Всё своё — нити, гул, щелчок — идёт через одну ручку (hand): веко и взгляд W закрывают её быстро и разом, а у каждого голоса свой ход, медленный. При ней же ветер: десяток случайных волн на всех. Струн
// восемь, и у каждой своя пара волн — вместе они не дышат
let wires = [], hum = null, hand = null, rings = [], calmNow = false; anew.push(() => { wires = []; hum = hand = null; rings = []; });
const mine = to => { const L = layer(); L.g.disconnect(); L.g.connect(to); return L; }, RATE = [1.03, 1.19, 1.31, 1.47, 1.58, 1.71, 0.21, 0.26, 0.33, 5.3, 6.4], PAIR = [[0, 1], [2, 3], [4, 5], [1, 4], [3, 0], [5, 2], [1, 3], [4, 0]];
function grip(v, tau) {
  const to = past(); let L = hand; if (!L) { L = hand = mine(to); L.to = to; L.w = RATE.map(r => run(L, wave(r), Math.random() * 8)); L.air = run(L, noise(), Math.random() * 2); L.root = tone(L, tune.f, [0, 0, 0, 0, 0], [0, 1, 0.32, 0.14, 0.06]); L.f = tune.f; }
  if (L.to !== to) { L.g.disconnect(); L.g.connect(to); L.to = to; }                          // шов: крышку успели снять и поставить снова, а голоса ещё живы — выход у них прежний, снятый
  ride(L, Math.max(1e-4, v), tau, () => { if (hand === L) hand = null; }); if (Math.abs(tune.f / L.f - 1) > 2e-4) { L.f = tune.f; glide(L.root, L.f); }
}
const pitch = i => { const n = EATS.WIRE[i]; return tune.f * n * 2 ** (tune.bend[n - 2] / 1200); }, glide = (o, f) => { o.frequency.cancelScheduledValues(ctx.currentTime); o.frequency.setTargetAtTime(f, ctx.currentTime, EATS.GLIDE); };
function tone(L, f, re, im) { const o = ctx.createOscillator(); o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(re), new Float32Array(im), { disableNormalization: true })); block(o.frequency); block(o.detune); o.frequency.value = f; return run(L, o); }
function wireUp(i) {
  const L = mine(hand.g), f = pitch(i), W = hand.w, [p, q] = PAIR[i], s = i % 2 ? -1 : 1, sum = amp(1), breath = amp(0.72), own = [], tie = (w, n) => { w.connect(n); own.push([w, n]); return n; }, by = (w, k, par) => tie(w, amp(k * s)).connect(par); L.own = own; L.side = panner(0); L.hz = f; chain(sum, breath, L.side, L.g);
  // струна: одна нота косинусом и синусом, и у каждого своя медленная случайная сила. Вместе это и есть тон, у которого гуляют и громкость, и высота: то наберёт, то почти сойдёт — так её качает ветер
  L.co = tone(L, f, [0, 1, 0.07, 0.03], [0, 0, 0, 0]); L.si = tone(L, f, [0, 0, 0, 0], [0, 1, 0.06, 0.02]); const a = amp(0.36), b = amp(0); chain(L.co, a, sum); chain(L.si, b, sum); by(W[p], 0.75, a.gain); by(W[q], 0.75, b.gain);
  by(W[6 + i % 3], 0.24, breath.gain); by(W[9 + i % 2], 0.13, breath.gain);                     // и весь голос дышит: вдох — секунды в три-четыре, и мелкая дрожь поверх
  L.band = filt('bandpass', f, 11); block(L.band.frequency); tie(hand.air, L.band); chain(L.band, amp(0.9), sum);      // воздух вокруг струны
  const dark = amp(0.7), light = amp(0.5); L.deep = amp(0); L.high = amp(0); tie(hand.root, dark); chain(dark, L.deep, sum); by(W[(q + 1) % 6], 0.5, dark.gain); L.up = tone(L, f * 2, [0, 0], [0, 1]); chain(L.up, light, L.high, sum); by(W[(p + 3) % 6], 0.7, light.gain);      // у вещи: основной тон под ним и октава над; у каждого своё дыхание
  const sway = tie(W[(p + q) % 6], amp(3.5 * s)); for (const o of [L.co, L.si, L.up]) sway.connect(o.detune);                                     // ветер тянет струну: на три сотых полутона туда-сюда
  return L;
}
// голос смолк — отвязать его от руки: волны и воздух у неё живут весь ход и держали бы всё, что к ним привязано
const untie = L => { for (const [w, n] of L.own.splice(0)) try { w.disconnect(n); } catch (e) { /* рука уже снята */ } };
function wire(i, v, pan, full) {
  let L = wires[i]; if (!L && !(v > 0.0006)) return; if (!L) L = wires[i] = wireUp(i); const t = ctx.currentTime;
  if (!ride(L, v > 0.0006 ? v : 0, 0.35, () => { if (wires[i] === L) wires[i] = null; untie(L); })) return;
  if (L.side.pan) L.side.pan.setTargetAtTime(cl(pan, -1, 1), t, 0.22); L.deep.gain.setTargetAtTime(0.5 * full, t, 0.6); L.high.gain.setTargetAtTime((EATS.WIRE[i] === 2 ? 0.35 : 0.1) + 0.2 * full, t, 0.6);      // у самого низкого октава своя громче: иначе в телефоне его нет
  const f = pitch(i); if (Math.abs(f / L.hz - 1) > 2e-4) { L.hz = f; glide(L.co, f); glide(L.si, f); glide(L.up, f * 2); glide(L.band, f); }
}
// гул под водой: не нота, а давление — низ шума, и он чуть ходит
function deepHum(v) {
  if (!hum && !(v > 0)) return; if (!hum) { const L = hum = mine(hand.g), g = amp(0.7), n = run(L, noise(), Math.random() * 2); n.playbackRate.value = 0.61; chain(n, filt('lowpass', 92, 0.8), filt('lowpass', 150, 0.3), amp(9), g, L.g); chain(n, filt('bandpass', 205, 1.3), filt('lowpass', 250, 0.3), filt('lowpass', 420, 0.3), amp(0.7), g); chain(run(L, wave(0.42), Math.random() * 8), amp(0.3), g.gain); }
  const L = hum; ride(L, v, 0.5, () => { if (hum === L) hum = null; });
}

// ── ШАГ ── q — сколько в шаге уже от сканера
function click(foot, q) {
  const { mat = 'ground', run: fast = 0, soft = 1 } = typeof foot === 'object' ? foot : { mat: typeof foot === 'string' ? foot : 'ground' }, lv = EATS.TICK * soft * q * (0.85 + 0.15 * fast) * R(0.82, 1.1) * (calmNow ? 0.55 : 1), to = hand.g;
  play(grain('eat:' + mat, tickOf(mat), 4), { lv, rate: R(0.95, 1.05), pan: R(-0.08, 0.08), top: calmNow ? 2600 : 20000, to }); if (calmNow) return;       // «меньше движения»: щелчок мягче, кольца нет ни на виду, ни на слух
  let b = rings.length < 5 ? null : rings[Math.floor(Math.random() * rings.length)]; if (!b) { const [l, r] = ringOf(ctx.sampleRate, Math.random); b = ctx.createBuffer(2, l.length, ctx.sampleRate); b.getChannelData(0).set(l); b.getChannelData(1).set(r); rings.push(b); }
  play(b, { lv: EATS.TAIL * soft * q * R(0.8, 1.15), rate: R(0.96, 1.04), to });
}

// ── ПЕТУХ И КОРКА ── лепятся загодя, пока кадр отдыхает: крик — десяток миллисекунд, на телефоне — кадр-другой
let clay = {}, kneading = false, kneaded = 0, crowed = {}, lastCrow = -1e9, biteTill = -1e9; anew.push(() => { clay = {}; kneading = false; kneaded = 0; crowed = {}; lastCrow = biteTill = -1e9; });
const bufOf = (d, sr) => { const b = ctx.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; };
const MAKE = { crust: () => bufOf(sculpt(CRUST[0], ctx.sampleRate, CRUST[1], dice(29)), ctx.sampleRate), ...Object.fromEntries([1, 2, 3].flatMap(n => [['crow' + n, () => { const d = crowOf(n); return bufOf(d, CROW_SR); }], ...[0, 1].map(s => [`echo${n}${s}`, () => bufOf(echoOf(got('crow' + n).getChannelData(0), CROW_SR, s), CROW_SR)])])) };
const got = k => (clay[k] ||= MAKE[k]()), idle = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 90));
const TODO = Object.keys(MAKE);                              // первой — корка: её ждут раньше всех
function knead() { if (kneading || kneaded >= TODO.length || !ctx) return; const c = ctx; kneading = true; idle(() => { kneading = false; if (ctx !== c) return; got(TODO[kneaded++]); knead(); }); }
export const farOf = d => (d > 1 ? 1 - 1 / (1 + d / 900) : cl(+d || 0));                // доля 0…1 — как есть; больше единицы — это единицы мира: на девятистах — половина

// ── ХОД ──
const rested = () => ({ k: 0, live: false, foot: 1, shut: 0, want: false, eye: null, at: 0, lift: 0, liftAt: -1e9 }), S = rested(); anew.push(() => Object.assign(S, rested()));      // shut — насколько веко закрыто на слух, want, at, eye — что о нём сказали
function hush() { Object.assign(S, rested()); wires.forEach((L, i) => L && ride(L, 0, 0.35, () => { if (wires[i] === L) wires[i] = null; untie(L); })); deepHum(0); lidOff(); tune = null; }
export const eatSound = {
  // dt — шаг мира, с. k — насколько съел (0…1); on — ход идёт и мир на месте; threads — восемь нитей [[громкость, сторона, у вещи ли], …] (threadsAt); w — близко ли W; stare — смотрит ли он в глаза;
  // step — сделан ли шаг: да / чем звучит земля ('path', 'stone', …) / { mat, run, soft }; house, under — в доме, под землёй: нитей там нет. Сверх договора: shut — веко, 0…1; calm — меньше движения
  step(dt, { k = 0, on = true, threads = null, w = 0, stare = 0, step: foot = null, house = false, under = false, shut = null, calm = false } = {}) {
    const q = on ? cl(+k || 0) : 0; if (!(q > 0)) { if (S.k) hush(); return; }
    calmNow = calm; S.k = q; S.foot = 1 - sm(EATS.FOOT[0], EATS.FOOT[1], q); if (!ready()) return; const t = ctx.currentTime;
    if (!S.live) { S.live = true; tune = makeTune(); again = true; } if (q > 0.5) knead();
    // веко: закрывается быстро, как и глаз, открывается мягче. Само тоже откроется
    const eye = shut !== null ? shut : S.eye, to = eye !== null ? sm(0.35, 0.95, eye) : S.want && t - S.at < 1.2 ? 1 : 0; S.shut += (to - S.shut) * (1 - Math.exp(-dt / (to > S.shut ? 0.05 : 0.14) / (calm ? 1.7 : 1))); if (S.shut < 1e-3 && !to) S.shut = 0;
    const open = (1 - S.shut * (calm ? 0.8 : 0.97)) * (1 - cl(stare)) ** 1.5, quick = S.shut > 0 || to > 0 ? 0.035 : 0.12, deep = sm(0.1, 0.95, q), lift = S.lift * Math.exp(-Math.max(0, t - S.liftAt) / 1.1) * Math.min(1, Math.max(0, t - S.liftAt) / 0.25);
    lidTo(EATS.TOP[0] * (EATS.TOP[1] / EATS.TOP[0]) ** deep * 9 ** lift * 0.4 ** S.shut, mix(1, EATS.DEEP, deep) * open, EATS.ONE * sm(0.3, 0.9, q), quick); grip(open, quick);
    deepHum(EATS.HUM * deep * deep);
    const N = (house || under || !threads ? [] : threads).map(heard), T = retune(dt), v = sm(...EATS.RISE, q) * (1 - cl(w)) * mix(EATS.VAGUE, 1, T.sure) / Math.sqrt(Math.max(1, N.reduce((a, n) => a + n[0], 0)));
    for (let i = 0; i < 8; i++) { const n = N[i] || [0, 0, 0], h = EATS.WIRE[i]; wire(i, n[0] * v * EATS.LV[h] * (0.25 + 0.75 * T.have[h - 2]), n[1], n[2]); }      // ступени в музыке нет — вполголоса
    if (foot && S.foot < 0.97) click(foot, 1 - S.foot);
  },
  // сколько от обычного шага осталось, 1…0: множитель громкости oversound.js step
  get foot() { return S.foot; },
  // три укуса и глоток; at — через сколько секунд хлеб у рта. Один укус — один хлеб: второй раз поверх первого не начнётся
  bite(at = 0) { if (!ready()) return false; const t = ctx.currentTime, a = Math.max(0.02, +at || 0); if (t < biteTill) return false; biteTill = t + a + CRUST[0]; play(got('crust'), { at: a, lv: EATS.CRUST, to: past() }); return true; },
  // крик: n — какой (1…3), pan — сторона, far — 0…1 или единиц мира; wall — 0…1, сколько между ними стен и земли. Сперва вдох (INHALE), потом голос. Отдаёт, через сколько секунд смолкнет, — или false: звук
  // спит либо кричали только что
  crow(n = 3, { pan = 0, far = 0, wall = 0 } = {}) {
    n = Math.round(cl(+n || 3, 1, 3)); if (!ready()) return false; const t = ctx.currentTime, C = EATS.CROW; if (t - lastCrow < C.GAP || t - (crowed[n] ?? -1e9) < C.AGAIN) return false; lastCrow = crowed[n] = t;
    const f = farOf(far), wet = S.live ? C.WET[n] : 1, lv = C.LV[n] * (1 - 0.78 * f) * (calmNow ? 0.7 : 1) * (1 - 0.4 * cl(wall)), top = 9000 * (1900 / 9000) ** f * mix(1, wet, 0.8) * 0.42 ** cl(wall), to = past(), at = INHALE, p = cl(pan, -1, 1) * 0.8;
    play(got('crow' + n), { at, lv, pan: p, top, to }); for (const s of [0, 1]) play(got(`echo${n}${s}`), { at, lv: lv * (0.16 + 0.45 * f) / 0.5, pan: s ? 0.75 : -0.75, top: Math.min(top, 2400), to });
    if (S.live) { S.lift = C.LIFT[n]; S.liftAt = t + at; } return at + crowLen(n);
  },
  // веко: true — закрылось, false — открылось; не открыли — само, через 1,2 с. Число — насколько закрыто сейчас, 0…1: тогда звук идёт за ним. Кто даёт step({ shut }), тому это не нужно
  blink(shut = true) { if (typeof shut === 'number') { S.eye = cl(shut); return; } S.eye = null; S.want = !!shut; if (shut && ctx) S.at = ctx.currentTime; },
  // всё сразу: проснулся, упал, сцена сменилась
  stop() { if (S.k) hush(); },
  // слепить корку и крики загодя, по одному, пока кадр отдыхает: звать, когда странник наклонился к хлебу, — до первого укуса две секунды. Не позвали — слепится на ходу, и один кадр выйдет длиннее
  knead() { if (ready()) knead(); },
};
export const _eat = { S, wires: () => wires.filter(Boolean), tune: () => tune, made: () => Object.keys(clay), EATS };                       // проверкам
