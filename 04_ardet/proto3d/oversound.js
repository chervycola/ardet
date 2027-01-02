// ═══════════════════════════════════════
// ЗВУК НАВЕРХУ — голоса мира над землёй: ветер, шаги, костёр, бумага, дверь, дела, дальний звук, восхождение Сола.
// Правила — weave/REST_SOUND_2026-12-28.md §2. Контекст, громкость и приёмы — общие с изнанкой (undersound.js); что лепится отсчётами — soundgrain.js.
// Не музыка: музыка — эфир (src/audio/ardet-tracks.js).
//   Всё здесь зовут и кадр, и рука, поэтому правило одно: контекста нет или он спит — не ставится ни одного узла (ready). Иначе всё, что
//   накопилось бы за минуту тишины, грянуло бы разом, когда звук проснётся.
//   Выход — общий с краем (stage): падение обрывает и ветер, и шаги, и костёр в тот же миг.
//   Громкость — в вершинах зерна: 0,1 — это −29 дБ на выходе (общая громкость — половина, и ещё 3 дБ берёт сторона).
// ═══════════════════════════════════════
import { ctx, noise, filt, env, amp, chain, panner, bend, wave, layer, run, ride, quit, snap, stage, ready, anew } from './undersound.js';
import { sculpt, FEET, SHEET, knockOf, creakOf } from './soundgrain.js';
import { bridges, segmentsIn, segDist, RAISED } from '../src/world/arteries.js';
import { FLEX } from './trees.js';
export { unlock, duck as duckAll } from './undersound.js';

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + (b - a) * Math.random(), smooth = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); };
// с какой стороны звучит: dx, dz — от странника до вещи (как у сцены: x — восток, z — юг, уже с ZS), yaw — куда он смотрит; −1 — слева, 1 — справа
export const panOf = (dx, dz, yaw) => { const d = Math.hypot(dx, dz) || 1; return Math.max(-1, Math.min(1, (-Math.cos(yaw) * dx - Math.sin(yaw) * dz) / d)); };
// насколько вещь за спиной: 0 — перед глазами и сбоку, 1 — ровно сзади; там звук глуше
export const backOf = (dx, dz, yaw) => { const d = Math.hypot(dx, dz) || 1; return Math.max(0, Math.min(1, (Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d)); };
const lidOf = back => 16000 * 0.14 ** back;
// перед фильтром, куда звуки приходят и уходят, — всегда два канала: иначе с каждым ушедшим фильтр начинает сначала, и слышен щелчок
const wide = g => { g.channelCount = 2; g.channelCountMode = 'explicit'; return g; };

// ── зёрна ── вариантов до kinds, лепятся по одному, когда понадобились; играется случайный, но не тот же, что только что.
// Держим не больше KEEP секунд: сверх того уходит то, чего дольше всех не просили, — понадобится, слепится снова (у каждого места городка свои звуки, и за обход
// их набегало на сорок мегабайт; шаги, костёр и бумага — около пятнадцати секунд — остаются, их просят постоянно). Что уже играет, доиграет
export const KEEP = 30; const stock = new Map(); let held = 0; anew.push(() => { stock.clear(); held = 0; }); export const grainsHeld = () => [held, stock.size];
export function grain(key, [sec, make], kinds = 5) {
  let L = stock.get(key); if (L) stock.delete(key); else L = { b: [], was: -1, sec: 0 }; stock.set(key, L);                                  // порядок в наборе — от давнего к свежему
  if (L.b.length < kinds) { const d = sculpt(sec, ctx.sampleRate, make), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); const s = d.length / ctx.sampleRate; L.sec += s; held += s; for (const [k, q] of stock) { if (held <= KEEP || k === key) break; stock.delete(k); held -= q.sec; } L.was = L.b.push(b) - 1; return b; }
  let i = Math.floor(Math.random() * kinds); if (i === L.was) i = (i + 1) % kinds; L.was = i; return L.b[i];
}
// сыграть: at — через сколько секунд, lv — вершина, rate — выше или ниже, pan — сторона, back — за спиной, top — крышка, герц
let reach = 0;                                           // докуда дотянется то, что ставят сейчас
export const reachOf = f => { reach = 0; f(); return reach; };
export function play(b, { at = 0, lv = 0.1, rate = 1, pan = 0, back = 0, top = 20000, to = null } = {}) {
  reach = Math.max(reach, at + b.length / b.sampleRate / rate);
  const s = ctx.createBufferSource(), lid = Math.min(top, back > 0.05 ? lidOf(back) : 20000); s.buffer = b; s.playbackRate.value = rate;
  chain(s, amp(lv * (1 - 0.25 * back)), ...(lid < 15000 ? [filt('lowpass', lid, 0.5)] : []), panner(pan), to || stage()); s.start(ctx.currentTime + at); return s;
}

// длинный шум — ветру и Солу: семь секунд; петлю короткого в ровном звуке ухо узнаёт
let longBuf = null; anew.push(() => { longBuf = null; });
const long = rate => { if (!longBuf) { const n = 22050 * 7, d = (longBuf = ctx.createBuffer(1, n, 22050)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(); s.buffer = longBuf; s.loop = true; s.playbackRate.value = rate; return s; };

// ── ветер ── один на мир, тот же, что качает деревья. s — сила там, где стоишь: порывы идут полосами, как по кронам; room — за стеной ли (0 — снаружи, 1 — дверь
// закрыта); leaf — сколько листвы рядом. Зовут каждый кадр: сила ведёт и громкость, и высоту. Перестали звать — сойдёт сам и отдаст узлы
export const windLevel = s => { const k = cl(s, 0, 1.6); return 0.012 + 0.28 * k ** 1.4 / (1 + 1.05 * k ** 1.6); };
let windL = null; anew.push(() => { windL = null; });
export function wind(s, room = 0, leaf = 0) {
  const k = cl(+s || 0, 0, 1.6);
  if ((!windL && k <= 0) || !ready()) return;
  if (!windL) {
    const L = windL = layer(); L.born = ctx.currentTime; L.air = filt('lowpass', 16000, 0.4); L.air.connect(L.g); L.side = [];
    for (const side of [-1, 1]) {                                              // у каждого уха свой шум и свои набеги: петля не слышна, и ветер — вокруг, а не посередине
      const n = run(L, long(side < 0 ? 0.83 : 0.94), Math.random() * 7), swell = amp(0.7), p = panner(0.7 * side), drift = run(L, wave(0.7), Math.random() * 8); chain(drift, amp(0.07), n.playbackRate);
      const body = filt('bandpass', 240, 0.55), soft = filt('lowpass', 700, 0.3), moan = filt('bandpass', 420, 5), rush = filt('bandpass', 1900, 0.5), gb = amp(1.15), gm = amp(0.5), gr = amp(0);
      chain(run(L, wave(side < 0 ? 1.7 : 2.1), Math.random() * 8), amp(0.32), swell.gain); chain(drift, amp(130), moan.frequency); chain(run(L, wave(1.1), Math.random() * 8), amp(0.5), gm.gain);
      chain(n, body, soft, gb, swell); chain(n, moan, gm, swell); chain(n, rush, gr, swell); chain(swell, p, L.air); L.side.push({ body, soft, moan, rush, gm, gr });
    }
    // листва — не шум, а тысяча касаний: мелкая дрожь, рваная
    L.leaf = amp(0); L.leaf.connect(L.air); for (const [v, f, p] of [[27, 3700, -0.6], [21, 4900, 0.55]]) { const g = amp(0.14); chain(run(L, wave(v), Math.random() * 8), bend(x => Math.max(0, x + 0.35) ** 2), amp(0.5), g.gain); chain(run(L, noise(), Math.random() * 2), filt('bandpass', f, 0.7), g, panner(p), L.leaf); }
  }
  const L = windL, t = ctx.currentTime, up = L.was === undefined || k > L.was; L.was = k; if (!spare && t > L.born + 2) spare = hall();
  if (!ride(L, k > 0 ? windLevel(k) * (1 - 0.45 * room) : 0, up ? 0.3 : 0.55, () => { if (windL === L) windL = null; })) return;
  L.air.frequency.setTargetAtTime(16000 * (230 / 16000) ** (0.9 * room), t, 0.25); L.leaf.gain.setTargetAtTime(0.75 * cl(leaf, 0, 1) * smooth((k - 0.08) / 0.7), t, 0.5);
  for (const S of L.side) { S.body.frequency.setTargetAtTime(170 + 330 * k, t, 0.4); S.soft.frequency.setTargetAtTime(480 + 900 * k, t, 0.4); S.moan.frequency.setTargetAtTime((330 + 400 * k) * (1 - 0.45 * room), t, 0.5); S.rush.frequency.setTargetAtTime(1500 + 1300 * k, t, 0.4); S.gm.gain.setTargetAtTime(0.35 + 0.45 * k + 0.3 * room, t, 0.5); S.gr.gain.setTargetAtTime(0.03 + 0.1 * k, t, 0.3); }
}

// листва рядом: trees — деревья игры вокруг ({ sp, x, gy }), гибкая порода слышнее (trees.js FLEX), сухая молчит; в городке пальм и бамбука в объёме нет
export const leafOf = (trees, x, y, town = false) => cl(0.7 * trees.reduce((a, q) => a + ((FLEX[q.sp] || 0) < 0.1 || (town && /palm|bamboo/.test(q.sp)) ? 0 : FLEX[q.sp] * smooth((165 - Math.hypot(q.x - x, q.gy - y)) / 140)), 0), 0, 1);

// ── что под ногой ── surf — земля прежней игры (src/world/surface.js surfaceAt). Сверх неё: внизу — бетон, в ходе мха — мох; в доме — доски; у места со своим полом —
// его камень (floor); мост — каменный, а железный и рельсовый — настилом; дорога с шестого кольца и брошенная трасса городка — камень, прочие — тропа; сгорело — гарь
const roadAt = (x, y) => { for (const { line, i } of segmentsIn(x - 1, y - 1, x + 1, y + 1)) { if (line.kind === 'river') continue; const a = line.pts[i], b = line.pts[i + 1], { d, t } = segDist(x, y, a, b), st = t < 0.5 ? a.st : b.st; if (st && !RAISED.has(st) && d <= a.hw + (b.hw - a.hw) * t) return st; } return null; };
export function footing({ under = null, house = false, floor = null, ash = false, x = 0, y = 0, ring = 0, surf = 'ground', trail = false } = {}) {
  if (under) return under === 'u6' ? 'moss' : 'stone';
  if (house) return 'wood'; if (floor) return floor;
  const br = bridges.find(b => { const dx = x - b.x, dy = y - b.y; return Math.abs(dx * b.ax + dy * b.ay) <= b.len / 2 && Math.abs(dy * b.ax - dx * b.ay) <= b.hw; }); if (br) return br.style === 'rail' || br.style === 'iron' ? 'wood' : 'stone';
  if (surf === 'water') return surf;
  const road = roadAt(x, y); if (road && (ring >= 6 || road === 'motorway')) return 'stone';
  return ash ? 'ash' : surf === 'swamp' ? 'mud' : surf === 'ground' && (road || trail) ? 'path' : FEET[surf] ? surf : 'ground';
}

// ── шаги ── длина шага — от хода: 23 единицы шагом (два в секунду), 34 бегом. Один шаг — один качок головы, звук — в нижней его точке (main.js step)
export const strideOf = sp => cl(23 + (sp - 46) * 11 / 58, 15, 36);
// громкость материала: у снега слышен весь шаг, у тропы — один стук; чтобы на слух шли ровно, вершины у них разные
export const FOOT_LV = { ground: 0.095, path: 0.11, snow: 0.062, ice: 0.09, sand: 0.05, mud: 0.075, water: 0.06, ash: 0.062, stone: 0.1, wood: 0.1, moss: 0.05, rubble: 0.07 };
let foot = 1;
// mat — что под ногой, run — 0 шагом … 1 бегом, soft — тише (встал и приставил ногу); echo — под землёй и на лестнице: бетон отвечает; at, top, side — для шагов в
// сценах дел: через сколько секунд, крышка, герц, и с какой стороны. Пятка, за ней носок; левая и правая чуть врозь
export function step(mat = 'ground', run = 0, soft = 1, echo = 0, { at: t0 = 0, top = 20000, side = 0 } = {}) {
  if (!ready()) return;
  const m = FEET[mat] ? mat : 'ground', lv = FOOT_LV[m] * soft * R(0.8, 1.15) * (1 + 0.15 * run), gap = (0.118 - 0.06 * run) * R(0.88, 1.14), pan = side + foot * R(0.09, 0.15), rate = R(0.93, 1.06) * (1 + 0.02 * foot) * (1 + 0.05 * run); foot = -foot;
  const heel = grain(m + 0, FEET[m][0]), toe = grain(m + 1, FEET[m][1]); play(heel, { at: t0, lv, rate, pan, top }); play(toe, { at: t0 + gap, lv: lv * R(0.4, 0.58), rate: rate * R(0.96, 1.05), pan: pan * 1.25, top });
  if (echo) for (const [at, k, p] of [[0.075, 0.2, -0.5], [0.16, 0.12, 0.6], [0.29, 0.06, -0.2]]) play(heel, { at: t0 + at, lv: lv * k * echo, rate: rate * 0.97, pan: p, top: Math.min(top, 1300) });
  if (m === 'wood' && Math.random() < 0.12) play(grain('board', creakOf('beam', [46, 78, 60], 0.17), 4), { at: t0 + gap * 0.6, lv: lv * 0.3, rate: R(1.1, 1.7), pan: pan * 2, top });   // половица
}

// ── костёр ── слышен с HEARTH единиц, на пепле городка — с ash: там он один и звучит, и ведёт. Громкость — как в жизни, обратно расстоянию; 1 — вплотную
export const HEARTH = 420;
export const hearthLevel = (d, ash = 0) => { const far = ash || HEARTH + 20, r = ash ? 110 : 36; return r / (r + Math.max(0, d - 22)) * smooth((far - d) / (ash ? 150 : 60)); };
let fireL = null; anew.push(() => { fireL = null; });
// когда полену треснуть: раз в одну–четыре секунды, иногда два-три подряд, на пепле чаще; изредка полено оседает (log). Часы — мира, а не звука: по этим же
// щелчкам у костра взлетают искры и вздрагивает пламя (main.js), и при выключенном звуке тоже. st — память часов, t — секунды. Отдаёт, что треснет в ближайшие
// AHEAD секунды: [{ at — через сколько, big 0…1 — сила, log }]
export const AHEAD = 0.2;
export function crackStep(st, t, ash = 0) {
  if (!(st.next <= t + 6 && st.next >= t - 1)) { st.next = t + R(0.15, 0.9); st.log = t + R(20, 60); }
  if (t < st.next - AHEAD) return [];
  const out = []; let at = Math.max(t + 0.01, st.next);
  for (let n = Math.random() < 0.34 ? 2 + Math.floor(Math.random() * 2) : 1; n > 0; n--) { out.push({ at: at - t, big: Math.random() ** 2, log: false }); at += R(0.05, 0.19); }
  if (t > st.log) { st.log = t + R(45, 130); out.push({ at: at - t + 0.5, big: 1, log: true }); }
  st.next = at + (ash ? R(0.3, 2.1) : R(0.8, 3.6));
  return out;
}
const ownClock = {}; anew.push(() => { delete ownClock.next; });
// d — сколько до огня, ash — на пепле: до скольких единиц слышен; k — сила огня (малый костёр тише)
export function hearth(d, pan = 0, back = 0, ash = 0, k = 1, cracks = null) {
  const lv = hearthLevel(d, ash) * k;
  if ((!fireL && lv <= 0) || !ready()) return;
  const t = ctx.currentTime;
  if (!fireL) {
    const L = fireL = layer(); L.side = panner(pan); L.air = filt('lowpass', 9000, 0.4); L.dry = wide(amp(1)); chain(L.dry, L.air, L.side, L.g);
    // дыхание пламени: низ и мягкий шелест, рвутся, как рвутся языки
    const n = run(L, noise(), Math.random() * 2), flap = run(L, wave(11), Math.random() * 8), g = amp(0.35); n.playbackRate.value = 0.8; L.breath = amp(0); chain(flap, bend(x => Math.max(0, x + 0.35) ** 1.6), amp(0.8), g.gain); chain(run(L, wave(0.8), Math.random() * 8), amp(0.12), g.gain);
    chain(n, filt('lowpass', 170, 0.8), amp(2.2), g); chain(n, filt('bandpass', 560, 0.6), amp(0.4), g); chain(g, L.breath, L.dry);
  }
  const L = fireL, near = smooth((150 - d) / 120);
  if (ride(L, lv, 0.25, () => { if (fireL === L) fireL = null; })) { if (L.side.pan) L.side.pan.setTargetAtTime(cl(pan, -1, 1) * smooth((d - 6) / 40), t, 0.12); L.air.frequency.setTargetAtTime(Math.min(lidOf(back * 0.8), 15000 * 0.16 ** (d / (ash || HEARTH))), t, 0.2); L.breath.gain.setTargetAtTime(0.07 * near, t, 0.4); }
  // щелчок полена ниже и громче, искра — выше и тише. Без часов мира (cracks) — по своим
  const C = cracks || crackStep(ownClock, t, ash); if (lv <= 0) return;
  for (const q of C) if (!q.log) snap(t + q.at, 0.13 + 0.36 * q.big, R(0.95, 1.5) - 0.5 * q.big, L.dry, R(-0.2, 0.2)); else if (d < 200) settle(t + q.at, L.dry);
}
// полено осело: глухо сдвинулось, и горсть искр следом
function settle(at, to) { const w = at - ctx.currentTime; play(grain('log', knockOf('beam', 3), 3), { at: w, lv: 0.3, rate: 0.7, to }); play(grain('log', knockOf('beam', 3), 3), { at: w + 0.13, lv: 0.18, rate: 0.85, to }); for (let k = 0, a = at + 0.08; k < 9; k++) { snap(a, 0.08 * 0.86 ** k * R(0.5, 1.2), R(1.2, 1.9), to, R(-0.4, 0.4)); a += 0.02 + 0.035 * k * Math.random(); } }

// ── бумага, перо, печать ── осмотров сотни: каждый раз немного другая и тише шага
export const PAPER_LV = { open: 0.052, turn: 0.048, lay: 0.05, lead: 0.034 };
export function paper(kind = 'open') { if (!ready()) return; play(grain('p' + kind, SHEET[kind], 6), { lv: PAPER_LV[kind] * R(0.72, 1.1), rate: R(0.88, 1.12), pan: R(-0.12, 0.12) }); }
// печать легла: рука с рукоятью и доска под бумагой
export const STAMP_AT = 0.34;                            // печать ложится — и на глаза, и на слух — через столько после листа (main.js stampLand)
let stampS = null; anew.push(() => { stampS = null; });
export function stamp(at = STAMP_AT, lv = 1) { if (!ready()) return; stampS = { s: play(grain('stamp', SHEET.stamp, 3), { at, lv: 0.13 * lv, rate: R(0.94, 1.05) }), t: ctx.currentTime + at }; }
// бумагу закрыли раньше, чем печать легла, — стучать уже не по чему
export function stampHush() { const q = stampS; stampS = null; if (q && ctx && ctx.currentTime < q.t) try { q.s.stop(); } catch (e) { /* не начиналась */ } }
// писарь ведёт протокол: n коротких росчерков; lv — громче или тише
export function pen(n = 2 + Math.floor(Math.random() * 3), at = 0.12, lv = 1) {
  if (!ready()) return;
  for (let k = 0, a = at; k < n; k++) { play(grain('pen', SHEET.pen, 7), { at: a, lv: 0.038 * lv * R(0.7, 1.1), rate: R(0.86, 1.14), pan: 0.22 + 0.05 * k, top: 9000 }); a += R(0.16, 0.34); }
}

// ── дверь дома ── pos — где полотно (0 — закрыта, 1 — настежь), want — куда идёт. Скрипит, пока идёт; встала — щёлкнул язычок замка, а раскрылась — мягко упёрлась. Зовут каждый кадр
let doorWas = null, doorRun = 0, doorL = null; anew.push(() => { doorWas = null; doorRun = 0; doorL = null; });
const hushDoor = () => { if (!doorL) return; const { g, s } = doorL, t = ctx.currentTime; doorL = null; g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + 0.05); try { s.stop(t + 0.07); } catch (e) { /* уже стоит */ } };
export function door(pos, want, lv = 1, pan = 0, back = 0) {
  const was = doorWas; doorWas = pos; if (was === null || lv <= 0) { doorRun = 0; return; }
  const go = Math.abs(want - pos) < 1e-6 ? 0 : Math.sign(want - pos), o = { pan, back };
  if (go && go !== doorRun) {                                                   // пошла — или передумала на полпути
    doorRun = go; if (!ready()) return; hushDoor(); const g = amp(1); g.connect(stage()); doorL = { g, s: play(grain('door' + go, creakOf('hinge', go > 0 ? [40, 92, 54] : [66, 48, 104], 0.78, 0.09), 3), { lv: 0.1 * lv, rate: R(0.92, 1.08), to: g, ...o }) };
  } else if (!go && doorRun) {
    const shut = doorRun < 0; doorRun = 0; if (!ready()) return; hushDoor();
    if (shut) { play(grain('latch', knockOf('latch'), 3), { lv: 0.06 * lv, ...o }); play(grain('doorShut', knockOf('door'), 3), { at: 0.012, lv: 0.12 * lv, ...o }); play(grain('latch', knockOf('latch'), 3), { at: 0.05, lv: 0.034 * lv, rate: 1.12, ...o }); }
    else { play(grain('doorOpen', knockOf('door', 3), 3), { lv: 0.06 * lv, rate: 0.86, ...o }); play(grain('latch', knockOf('latch'), 3), { at: 0.03, lv: 0.018 * lv, rate: 0.8, ...o }); }
  }
}

// ── тихая вещь отозвалась проходящему ── kind 'creak' — постройка скрипнула, 'rustle' — табличка шевельнула жестью; v 0…1 — близость, pan −1…1
export function quiet(kind, v = 1, pan = 0) {
  const k = cl(+v || 0, 0, 1); if (!(k > 0) || !ready()) return;
  if (kind === 'rustle') { for (let n = 3 + Math.floor(Math.random() * 3), at = 0; n > 0; n--) { play(grain('tin', knockOf('tin', 0.7), 5), { at, lv: 0.05 * k * R(0.35, 1), rate: R(0.8, 1.3), pan, top: 1800 + 5200 * k }); at += R(0.05, 0.17); } return; }
  const len = R(0.7, 1); play(grain('creak', creakOf('beam', [17, 32, 21], 0.95, 0.12), 5), { lv: 0.055 * k * R(0.8, 1.1), rate: 0.95 / len, pan, top: 1100 + 3200 * k });
  if (Math.random() < 0.5) play(grain('plank', knockOf('plank'), 3), { at: len + R(0.02, 0.2), lv: 0.02 * k, rate: R(0.7, 1), pan, top: 1100 + 2400 * k });
}

// ── спящий кот ── мурчит на вдохе и на выдохе, срывов двадцать пять в секунду; одно зерно — один вздох, зовут в его начале
const PURR = [3.3, B => { const M = [[62, 1, 0.02], [124, 0.7, 0.014], [236, 0.4, 0.009], [470, 0.16, 0.005]]; B.rub(0.9, M, () => 27, 1.45, 0); B.rub(1, M, () => 23.5, 1.5, 1.62); }];
export function purr(v = 1, pan = 0) { const k = cl(+v || 0, 0, 1); if (!(k > 0.02) || !ready()) return; play(grain('purr', PURR, 2), { lv: 0.06 * k, pan, top: 500 + 2600 * k }); }

// ── даль ── рассеянный хвост открытого места, без стен: верх глохнет первым. Считается один раз; по сторонам — задержкой. Поставить его — самое долгое во всём
// звуке (кадр заметил бы), поэтому один всегда готов загодя: его ставит ветер, через пару секунд после входа
let farIR = null, spare = null; anew.push(() => { farIR = spare = null; });
const vast = () => { const v = spare || hall(); spare = null; return v; };
function hall() {
  if (!farIR) { const sr = ctx.sampleRate, n = Math.floor(sr * 2.2), d = (farIR = ctx.createBuffer(1, n, sr)).getChannelData(0), q = Math.exp(-6 / n); let lp = 0, e = 1; for (let i = 0; i < n; i++) { const u = i / n; lp += (0.34 - 0.27 * Math.sqrt(u)) * (Math.random() * 2 - 1 - lp); e *= q; d[i] = lp * e * Math.min(1, i / (sr * 0.05), (1 - u) * 12); } }
  const v = ctx.createConvolver(); v.channelCount = 1; v.channelCountMode = 'explicit'; v.buffer = farIR; return v;
}
// вход дальнего звука: крышка top герц, dry — сам звук, wet — его хвост, lv — громкость; к концу срока сходит и снимается целиком (падение снимет раньше)
function afar(sec, top, dry, wet, lv, pan) {
  const L = layer(), lid = filt('lowpass', top, 0.5), lid2 = filt('lowpass', top * 1.6, 0.5), mid = amp(1), tail = amp(wet), late = ctx.createDelay(0.05); late.delayTime.value = 0.023; L.in = wide(amp(1));
  chain(L.in, filt('highpass', 34, 0.7), lid, lid2, mid); chain(mid, amp(dry), panner(pan), L.g); chain(mid, vast(), tail, panner(cl(pan - 0.6, -1, 1)), L.g); chain(tail, late, panner(cl(pan + 0.6, -1, 1)), L.g);
  const g = L.g.gain, t = L.t = ctx.currentTime + 0.05; g.value = lv; g.setValueAtTime(lv, t + sec - 0.7); g.linearRampToValueAtTime(0, t + sec + 1.4); L.tm = setTimeout(() => quit(L), (sec + 1.8) * 1000); return L;
}
const osc = (L, f, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return run(L, o); };
const fade = (g, t, pts) => { g.gain.value = 0; env(g, t, pts); return g; };
const slide = (par, t, pts) => pts.forEach(([dt, v], i) => (i ? par.exponentialRampToValueAtTime(v, t + dt) : par.setValueAtTime(v, t + dt)));
// удар большого тела вдали: моды [во сколько раз выше, доля, спад с]; тон чуть оседает
function boom(L, t, f, modes, lv, sag = 1.05, soft = 0.012) { for (const [r, k, tau] of modes) { const o = osc(L, f * r), g = amp(0); o.frequency.setValueAtTime(f * r * sag, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.16); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv * k, t + soft); g.gain.setTargetAtTime(0, t + soft, tau); chain(o, g, L.in); o.stop(t + tau * 7); } }
const DRUM = [[1, 0.9, 0.34], [1.59, 0.75, 0.24], [2.14, 0.7, 0.18], [2.65, 0.55, 0.14], [3.5, 0.5, 0.1], [4.6, 0.4, 0.07], [6.2, 0.3, 0.045], [8.1, 0.2, 0.03]];
const BELL = [[0.5, 0.42, 2.4], [1, 0.8, 1.9], [1.19, 0.9, 1.5], [1.56, 0.32, 0.9], [2, 1, 1.05], [2.51, 0.3, 0.6], [2.66, 0.28, 0.55], [3.01, 0.42, 0.5], [4.1, 0.24, 0.3], [5.4, 0.14, 0.18]];
const FAR = [
  // городок: поезд, который здесь давно не ходит, — гул растёт, стыки парами, прошёл
  L => { const t = L.t, g = fade(amp(0), t, [[2.2, 0.55], [3.8, 0.6], [5.9, 0]]), n = run(L, noise(), Math.random()); chain(run(L, wave(6), Math.random() * 8), amp(0.12), g.gain); chain(n, filt('lowpass', 105, 0.9), amp(1.5), g); chain(n, filt('bandpass', 300, 0.8), amp(0.32), g); g.connect(L.in);
    for (let car = 0; car < 5; car++) for (const [dt, k] of [[0, 1], [0.12, 0.72], [0.36, 0.95], [0.48, 0.66]]) { const at = 0.75 + car * 0.98 + dt, v = Math.sin(Math.PI * Math.min(1, at / 6)) ** 1.2; play(grain('joint', [0.22, b => b.hit(1, [[118, 0.8, 0.03], [262, 1, 0.026], [505, 0.6, 0.016], [930, 0.3, 0.009]], 2)], 3), { at: 0.05 + at, lv: 0.42 * k * v, rate: 1.04 - 0.013 * at, to: L.in }); } },
  // три огня: три удара большого барабана
  L => { for (const [at, k] of [[0, 0.86], [1.18, 0.8], [2.36, 1]]) { boom(L, L.t + at, 66, DRUM, 0.42 * k, 1.12, 0.01); } },
  // портики и сады: цикады — и разом смолкли
  L => { const t = L.t, end = 3.5, g = fade(amp(0), t, [[1.1, 0.7], [2.4, 1], [end, 0.9], [end + 0.07, 0]]); g.connect(L.in);
    for (const [f, q, buzz, beat, k, p] of [[3150, 14, 118, 5.1, 1, -0.5], [3620, 16, 143, 6.3, 0.8, 0.45], [2780, 12, 97, 4.4, 0.6, 0.05]]) { const am = amp(0.5), sw = amp(0.62); chain(osc(L, buzz, 'square'), amp(0.5), am.gain); chain(osc(L, beat, 'triangle'), amp(0.36), sw.gain); chain(run(L, noise(), Math.random() * 2), filt('bandpass', f, q), filt('bandpass', f, q * 0.6), amp(k * 1.7), am, sw, panner(p), g); } },
  // свет и сад: деревянное било — «то та-лан-тон», доска у края звонче, чем в середине
  L => { let at = 0; for (const word of ['тТлн', 'тТлн', 'тТ', 'тТ', 'тТлн']) for (const c of word) { const [k, d, r] = { т: [0.5, 0.17, 1.16], Т: [1, 0.29, 0.94], л: [0.62, 0.19, 1.16], н: [0.72, 0.36, 1.05] }[c]; play(grain('plate', [0.3, b => b.hit(1, [[318, 1, 0.045], [842, 0.7, 0.03], [1560, 0.4, 0.016], [2470, 0.2, 0.009]], 1.1)], 4), { at: 0.05 + at, lv: 0.44 * k, rate: r * R(0.99, 1.01), to: L.in }); at += d; } },
  // два очага: один удар большого колокола; у каждого тона есть двойник — колокол качается в себе
  L => { boom(L, L.t, 131, BELL, 0.17, 1.004, 0.02); boom(L, L.t, 131.45, BELL, 0.1, 1.004, 0.02); boom(L, L.t, 540, [[1, 1, 0.03], [1.9, 0.5, 0.02]], 0.1, 1.05, 0.006); },
  // мелкий шрифт: полуденная пушка — выстрел и раскат по окраинам
  L => { const t = L.t, shot = (at, f, k, len) => { const g = fade(amp(0), t + at, [[0.02 + at * 0.05, k], [0.09 + len * 0.2, k * 0.42], [len, 0]]); chain(run(L, noise(), Math.random()), filt('lowpass', f, 0.7), g, L.in); };
    shot(0, 420, 1.1, 0.7); boom(L, t, 61, [[1, 0.4, 0.2], [1.9, 0.35, 0.12], [3.3, 0.2, 0.07]], 0.8, 1.5, 0.02); for (let k = 0, at = 0.4; k < 6; k++) { shot(at, 360 - 32 * k, 0.6 * 0.74 ** k, 0.8 + 0.14 * k); at += R(0.3, 0.6); } },
  // пар и тени: паровозный гудок — короткий и долгий; три трубы, у каждой хрип пара; под конец пар садится, и тон с ним
  L => { const t = L.t; for (const [at, len] of [[0, 0.5], [0.95, 1.9]]) for (const [f, k] of [[277, 1], [330, 0.85], [415, 0.75]]) { const g = fade(amp(0), t + at, [[0.09, 0.8 * k], [0.24, k], [len - 0.3, 0.92 * k], [len, 0]]), w = chain(run(L, wave(5), Math.random() * 8), amp(9)), o = osc(L, f), o2 = osc(L, f * 2), o3 = osc(L, f * 3), hiss = filt('bandpass', f * 1.01, 14);
      for (const [q, m] of [[o, 1], [o2, 2], [o3, 3]]) { slide(q.frequency, t + at, [[0, f * m * 0.955], [0.16, f * m], [len - 0.34, f * m], [len, f * m * 0.86]]); w.connect(q.detune); } chain(o, amp(0.12), g); chain(o2, amp(0.034), g); chain(o3, amp(0.014), g); chain(run(L, noise(), Math.random() * 2), hiss, amp(0.5), g); g.connect(L.in); } },
  // век катастроф: метроном, медленный — тревоги нет. Шесть ударов, пятьдесят в минуту, все одинаковы; их отдаёт стена напротив
  L => { const b = grain('tick', [0.16, q => q.hit(1, [[610, 0.8, 0.014], [1130, 1, 0.011], [1890, 0.55, 0.007]], 0.7)], 1); for (let k = 0; k < 6; k++) { play(b, { at: 0.05 + k * 1.2, lv: 0.6, to: L.in }); play(b, { at: 0.33 + k * 1.2, lv: 0.1, rate: 0.97, top: 900, to: L.in }); } },
  // неон: модем за стеной — ответ, перекличка, два гулких, и шум; дозвонился — динамик смолк
  L => { const t = L.t, a = fade(amp(0), t, [[0.02, 0.16], [0.78, 0.16], [0.8, 0]]), f = osc(L, 1180), fg = fade(amp(0), t + 0.9, [[0.02, 0.15], [0.62, 0.15], [0.64, 0]]); chain(osc(L, 2100), a, L.in); for (let at = 0.9; at < 1.55; at += R(0.008, 0.05)) f.frequency.setValueAtTime([980, 1180, 1650, 1850][Math.floor(Math.random() * 4)], t + at); chain(f, fg, L.in);
    for (const at of [1.68, 1.98]) { const g = fade(amp(0), t + at, [[0.012, 0.3], [0.2, 0.1], [0.27, 0]]), lp = filt('lowpass', 2600, 1); slide(lp.frequency, t + at, [[0, 2600], [0.27, 700]]); chain(osc(L, 150, 'sawtooth'), lp, g, L.in); }
    const g = fade(amp(0), t + 2.4, [[0.02, 0.5], [0.5, 0.44], [0.52, 0.85], [2.3, 0.8], [2.33, 0]]); chain(run(L, noise(), 0.3), filt('bandpass', 1450, 0.9), g, L.in); chain(osc(L, 1800), fade(amp(0), t + 2.4, [[0.02, 0.12], [0.5, 0.1], [0.54, 0]]), L.in); },
  // сейчас: телефон вибрирует на чужом столе — дважды и ещё дважды, и никто не подошёл
  L => { const t = L.t, rat = filt('bandpass', 395, 5), low = filt('lowpass', 520, 0.8); for (const at of [0, 1, 2.9, 3.9]) { const o = osc(L, 158, 'sawtooth'), o2 = osc(L, 79.3, 'square'), g = fade(amp(0), t + at, [[0.05, 0.9], [0.5, 1], [0.6, 0.75], [0.68, 0]]); slide(o.frequency, t + at, [[0, 118], [0.07, 158 * R(0.99, 1.01)], [0.6, 157], [0.68, 112]]); chain(o, amp(0.5), g); chain(o2, amp(0.12), g); g.connect(rat); g.connect(low); } const tab = amp(0.55); chain(run(L, wave(48), Math.random() * 8), amp(0.3), tab.gain); rat.connect(tab); chain(low, amp(0.6), L.in); tab.connect(L.in); },
];
// север, где снег: охнул лёд — тон сползает, и высокое добегает раньше низкого
const ICE = L => { const t = L.t; for (const [at, f, k, len] of [[0, 148, 0.4, 2.3], [0.34, 219, 0.22, 1.7], [0.12, 74, 0.42, 2.8]]) { const o = osc(L, f, 'triangle'), g = fade(amp(0), t + at, [[0.22, k], [len * 0.4, k * 0.7], [len, 0]]), sh = amp(1); slide(o.frequency, t + at, [[0, f * 1.24], [0.3, f], [len * 0.55, f * 0.72], [len, f * 0.55]]); chain(run(L, wave(9), Math.random() * 8), amp(22), o.detune); chain(run(L, wave(13), Math.random() * 8), amp(0.35), sh.gain); chain(o, sh, g, L.in); }
  for (const [at, k] of [[0, 1], [0.21, 0.55], [1.3, 0.4]]) { const o = osc(L, 1500), g = fade(amp(0), t + at, [[0.004, 0.3 * k], [0.09, 0.12 * k], [0.42, 0]]); slide(o.frequency, t + at, [[0, 1700], [0.05, 720], [0.16, 300], [0.42, 130]]); chain(o, g, L.in); } };
// крышка, герц, сам звук, хвост, сколько длится, общая громкость — по голосам; одиннадцатый — лёд
export const FAR_HOW = [[760, 0.8, 0.5, 6, 0.125], [800, 0.7, 0.9, 3.6, 0.06], [4200, 1, 0.12, 3.7, 0.105], [1900, 0.7, 0.6, 4.2, 0.155], [1150, 0.75, 0.5, 6, 0.062], [520, 0.7, 0.9, 4.2, 0.071], [1100, 0.7, 0.7, 3.2, 0.086], [1700, 0.9, 0.25, 6.3, 0.1], [1500, 0.9, 0.2, 4.8, 0.058], [760, 0.95, 0.16, 4.7, 0.067], [950, 0.6, 1, 3.4, 0.043]];
// какой голос звучит здесь: ring 0 — городок, 1…9 — кольца; side — сторона света ('south' | 'east' | 'north' | 'west' | 'plain'). У огня края и за ним — ничего
export const farOf = (ring, side) => (!(ring >= 0 && ring <= 9) ? -1 : side === 'north' && ring >= 3 ? 10 : Math.floor(ring));
// дальний звук на шестидесятой секунде покоя: один, издалека; wall — за стеной дома глуше и тише, как ветер
export function far(ring = 0, side = 'south', wall = 0) {
  const k = farOf(ring, side); if (k < 0 || !ready()) return;
  const [top, dry, wet, sec, lv] = FAR_HOW[k], L = afar(sec, top * (320 / top) ** (0.8 * wall), dry, wet, lv * (1 - 0.35 * wall), R(-0.45, 0.45)); (k === 10 ? ICE : FAR[k])(L);
}

// ── Сол восходит ── низкий гул растёт с ним вдохами: от гула бездны, 36,7 герца, — вверх, к 55 (низ края падает тем же путём вниз). Обертонов четырнадцать, сколько
// лучей, и зажигаются они парами, снизу вверх, пока он растёт. На каждом вдохе, когда от его ног по земле уходит кольцо, — один далёкий удар; последний — глубже и дольше.
// Взошёл — гул сходит за вдох-другой, и слышно только дыхание, у самых ног
export const SOL = { HEAR: 1200, NEAR: 200, F0: 36.7, F1: 55, PAIRS: 7, AWAY: 90 };   // AWAY — полторы секунды без счёта: странника не было
export const solHear = d => cl(1 - d / SOL.HEAR, 0, 1) ** 1.7;
// что с ним сейчас — чистый счёт: g — насколько вырос (0…1), q — где огонь на пути его роста (1 — дошёл до верха), tk — шаг мира, breath — вдох и выдох, шагов.
// Отдаёт: hit — удар начавшегося вдоха (1; последний — 2), gone — насколько ушёл гул, still — растёт ли сейчас, u — где он в дыхании (0 — начало вдоха, 0,5 — его верх)
export const solMem = () => ({ n: null, q: 0, tk: 0, g: 0, last: false, top: null, grew: null });
export function solBeat(M, { g, q, tk, breath }) {
  const p = tk / breath - 0.75, n = Math.floor(p), first = M.n === null; let hit = 0;
  if (first) Object.assign(M, { n, q, tk, g, grew: tk }); if (g >= 0.995 && !M.last) Object.assign(M, { last: true, top: -Infinity });      // застал взошедшим — или он взошёл, пока странник был под землёй: ни удара, ни гула уже нет
  if (g > M.g + 1e-6) M.grew = tk; M.g = g;
  if (n > M.n) {                                                                    // начался вдох. Огонь стоит — и он стоит: удара нет. Последний узнаётся загодя: за этот вдох он встанет почти в полный рост
    const v = (q - M.q) / Math.max(1, tk - M.tk); if (!M.last && q > 0 && (v > 0 || M.q <= 0)) { M.last = smooth(q + v * breath / 2) >= 0.985; hit = M.last ? 2 : 1; } M.n = n; M.q = q; M.tk = tk; }
  if (M.last && M.top === null && (p - n >= 0.5 || g >= 0.995)) M.top = tk;             // верх последнего вдоха: взошёл — гул пошёл на убыль
  return { hit, gone: M.top === null ? 0 : smooth((tk - M.top) / (breath * 1.5)), still: tk - M.grew > breath * 1.1, u: p - n };
}
let solL = null, solSt = null; anew.push(() => { solL = null; solSt = null; });
const GONG = [[1, 1, 1.1], [1.48, 0.62, 0.8], [2.09, 0.6, 0.62], [2.56, 0.4, 0.48], [3.42, 0.3, 0.34], [4.31, 0.2, 0.24], [5.87, 0.12, 0.15]];
// удар: мягкая колотушка по огромному; тон оседает, моды вразнобой, всё — сквозь даль
function toll(L, last) {
  const t = ctx.currentTime + 0.02, S = { in: amp(1), src: L.src }, lid = filt('lowpass', last ? 340 : 430, 0.6), n = noise(); chain(S.in, lid); chain(lid, amp(0.6), L.side); lid.connect(L.hall);
  boom(S, t, last ? 41.2 : 55, last ? GONG.map(([r, k, tau]) => [r, k, tau * 2.6]) : GONG, last ? 0.122 : 0.115, last ? 1.16 : 1.1, last ? 0.045 : 0.028);
  chain(n, filt('lowpass', 115, 0.7), fade(amp(0), t, [[0.02, last ? 0.2 : 0.17], [0.1, 0.06], [0.32, 0]]), S.in); n.start(t); n.stop(t + 0.4);
}
function solUp() {
  const L = layer(); L.side = panner(0); L.air = filt('lowpass', 900, 0.4); L.hum = amp(0); L.hall = vast(); L.pairs = []; chain(L.hum, L.air, L.side, L.g); chain(L.hall, amp(1.1), L.g);
  const w = [0.45, 0.6, 0.8].map(v => run(L, wave(v), Math.random() * 8)), air = [run(L, long(1), Math.random() * 7), run(L, long(0.87), Math.random() * 7)];
  for (let k = 0; k < SOL.PAIRS; k++) {
    const v = amp(0), sh = amp(0.7), H = [2 * k + 1, 2 * k + 2], lv = h => (h < 3 ? 1 : 1.5) / h ** 0.72, P = { k, v, o: [], b: [] }; L.pairs.push(P); chain(w[(k + 1) % 3], amp(0.3), sh.gain); chain(v, sh, L.hum);
    // тон, и у нижних пар — двойник чуть в стороне: гул медленно бьётся сам в себе; чем выше, тем больше в голосе воздуха — будто поют не струны, а лучи
    for (const twin of k < 4 ? [0, 1] : [0]) { const re = new Float32Array(16), im = new Float32Array(16); for (const h of H) im[h] = lv(h); const o = ctx.createOscillator(); o.setPeriodicWave(ctx.createPeriodicWave(re, im, { disableNormalization: true })); o.frequency.value = SOL.F0; chain(w[(k + twin) % 3], amp(twin ? -7 : 6), o.detune); chain(run(L, o), amp((twin ? 0.6 : 1) * (1 - 0.1 * k)), panner((k % 2 ? 1 : -1) * 0.12 * k * (twin ? -1 : 1)), v); P.o.push([o, twin]); }
    for (const h of H) { const b = filt('bandpass', SOL.F0 * h, 46 + 7 * k); chain(air[h % 2], b, amp(lv(h) * 7 * (0.5 + 0.14 * k) * Math.sqrt((46 + 7 * k) / h)), panner((h % 2 ? 1 : -1) * 0.1 * k), v); P.b.push([b, h]); }
  }
  // жар — воздух, который он тянет; и само дыхание: грудь и горло, без голоса
  const n1 = run(L, long(0.8), Math.random() * 7), n2 = run(L, long(0.95), Math.random() * 7); L.heat = amp(0); L.hf = filt('bandpass', 260, 0.7); chain(n1, L.hf, L.heat, L.hum);
  L.breath = amp(0); L.f1 = filt('bandpass', 260, 2.2); L.f2 = filt('bandpass', 820, 2.6); const rag = amp(0.82); chain(run(L, wave(7), Math.random() * 8), amp(0.18), rag.gain); chain(n2, L.f1, rag); chain(n2, L.f2, amp(0.42), rag); chain(rag, L.breath, filt('lowpass', 2400, 0.5), L.side);
  return L;
}
// зовут каждый кадр, пока огонь дошёл до него; d — сколько до него, pan и back — где он от странника
export function sol({ g = 0, q = 0, tk = 0, breath = 960, d = 1e9, pan = 0, back = 0 } = {}) {
  if (!(g > 0) && !(q > 0)) { solSt = null; if (!solL) return; }
  // странника здесь не было (под землёй, дома, в вагонетке): первый кадр возвращения ещё держит прежний рост — рисунок догонит его следом. Начавшийся без него вдох — не его: ни удара, ни гула
  const away = solSt && tk - solSt.at > SOL.AWAY; if (away) Object.assign(solSt, { n: Math.floor(tk / breath - 0.75), q, tk, grew: tk }); if (solSt) solSt.at = tk; if (away) return;
  const { hit, gone, still, u } = solBeat(solSt || (solSt = solMem()), { g, q, tk, breath }), hear = solHear(d), near = smooth((SOL.NEAR - d) / 130), on = g + q > 0 && (gone < 1 ? hear > 0 : near > 0);
  if ((!solL && !on) || !ready()) return;
  const t = ctx.currentTime, L = solL || (solL = solUp()), flow = Math.sin(u * Math.PI * 2), br = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);        // flow — как идёт воздух: больше нуля — внутрь; br — насколько полна грудь
  if (hit && hear > 0) toll(L, hit === 2);
  if (!ride(L, on ? Math.max(hear, near) : 0, 0.5, () => { if (solL === L) solL = null; })) return;
  if (gone < 1) L.done = 0; else if (!L.done) L.done = t; else if (t > L.done + 4 && L.pairs.length) { for (const P of L.pairs) { P.v.disconnect(); for (const [o] of P.o) { try { o.stop(); } catch (e) { /* уже стоит */ } } } L.pairs = []; }      // гул смолк — и тоны сняты: дальше одно дыхание
  const f0 = SOL.F0 * (SOL.F1 / SOL.F0) ** g, body = smooth((1 - gone) * 1.6) * (still ? 0.55 : 1), lit = Math.min(g * 7.6, (1 - gone) * 8.4 - 0.8);     // lit — сколько пар горит: зажигаются снизу вверх, гаснут сверху вниз
  if (L.side.pan) L.side.pan.setTargetAtTime(cl(pan, -1, 1) * smooth(d / 420) * 0.8, t, 0.3);
  L.hum.gain.setTargetAtTime(0.165 * body * (0.33 + 0.35 * smooth(g * 3) + 0.32 * g * g) * (0.34 + 0.66 * br), t, 0.45); L.air.frequency.setTargetAtTime((150 + 1250 * g) * (0.62 + 0.55 * br) * 0.35 ** (d / SOL.HEAR) * (1 - 0.3 * back), t, 0.45);
  for (const P of L.pairs) { for (const [o, twin] of P.o) o.frequency.setTargetAtTime(f0 + (twin ? 0.55 / (2 * P.k + 1.5) : 0), t, 0.5); for (const [b, h] of P.b) b.frequency.setTargetAtTime(f0 * h, t, 0.5); P.v.gain.setTargetAtTime(smooth(lit - P.k + 0.55), t, 0.6); }
  L.heat.gain.setTargetAtTime(0.6 * (0.25 + 0.75 * Math.max(0, flow)) * smooth(g * 2), t, 0.3); L.hf.frequency.setTargetAtTime(220 + 420 * g * br, t, 0.4);
  L.breath.gain.setTargetAtTime(0.07 * near * smooth(g * 2.5) * Math.abs(flow) ** 1.3 * (flow > 0 ? 1 : 0.8), t, 0.14); L.f1.frequency.setTargetAtTime(flow > 0 ? 330 : 215, t, 0.35); L.f2.frequency.setTargetAtTime(flow > 0 ? 1080 : 640, t, 0.35);
}
