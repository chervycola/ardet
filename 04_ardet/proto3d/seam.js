// ═══════════════════════════════════════
// ШОВ МЕЖДУ ЗОНАМИ (слово автора 17.12: «сделать их более долгими, насыщенными эффектами будет грамотно в плане
// иллюстрирования идеи, что поменялась локация, а, значит, и этап. так заодно можно будет менять графику к более
// современному времени и локациям брейнрота, и открывать новые треки, актуальные к месту»; «Начать с переходов»;
// план — weave/UNDERGROUND_3D_2026-12-17.md §7).
// Мир дособирается на смене кольца или стороны света (с 14.12). Сборку не прячут, её показывают — швом в три такта:
//   1 · кадр распускается — идёшь, а уток ползёт по рядам, часть рядов ложится протяжкой; шагнул назад — стянулся;
//   2 · изнанка — кадр переворачивается, как ткань: исподний рисунок зеркально, нитями — уток, основа, протяжки,
//       узелки; за ним собирается новое место; изнанка встаёт ребром — и за ней уже новое;
//   3 · сборка — новое лицо поворачивается к глазу, блоки мельчают строкой развёртки; где строка прошла,
//       лёг носитель новой эпохи.
// Носитель — чем отпечатан кадр: гравюра (городок), выбивка (1), тессера (2), ксилография (3), штрих резца тоньше (4–5),
// офорт с литографским зерном (6), газетный растр (7), видеострока (8), блоки сжатия (9), у огня и за ним растр плывёт.
// Кольца 1–3 своими носителями — слово автора 20.12 (вопрос 1 записки о рисовке эпох, вариант «б»): «Эпохи различаются
// узором печати, без границ». ?carriers=0 — кольца 1–3 прежней общей гравюрой (кадры «было — стало»).
// Звук шва — эфир между станциями (src/audio/ardet-tracks.js: seam, seamEnd), трек кольца — по ringTrack.
// Чистые части — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { EPOCHS } from '../src/content/world_weave.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// узоры носителя — веса в оттиске (render.js POST_FS, uMed): line — штрих резца, etch — сетка офорта,
// dots — газетная точка, scan — видеострока, blocks — блоки сжатия, drift — растр плывёт, grain — литографское зерно.
// Все нули — гравюра как есть (синий шум на сфере взгляда)
export const MEDIA = {
  engraving: {},
  fine:      { line: 0.7 },
  etching:   { etch: 0.65, grain: 0.45 },
  halftone:  { dots: 0.9 },
  video:     { scan: 0.9 },
  blocks:    { blocks: 0.7 },
  edge:      { drift: 0.5 },
  beyond:    { drift: 0.95 },
  // изнанка (план §5.1): подсобка — фотозерно (зерно комьями поверх синего шума)
  photo:     { grain: 0.85 },
  // подполье — печатный растр и копирка (газетная точка с бумажным зерном)
  press:     { dots: 0.7, grain: 0.3 },
  charcoal:  { smudge: 0.8, grain: 0.35 },                  // бездна: уголь — мазки наискось, комья зерна (план §5.1)
  spray:     { dots: 0.35, grain: 0.75, smudge: 0.2 },      // подлинник пещеры: распыл — редкие точки комьями (план §3.3, §5.1)
  // свои носители колец 1–3 (weave/EPOCH_DRAWING_2026-12-19.md §3, §7; слово автора 20.12 — вариант «б»).
  // Восемь весов заняты, поэтому у такого носителя своя ветка узора: pat — номер ветки в оттиске (render.js, uMedP),
  // w — её доля в пороге, step — шаг узора в точках, ang — угол реза, градусы
  stipple:   { pat: 1, w: 1 },                              // 1 · выбивка: ямки растут с темнотой и не сливаются (шашка клеток 6×4 — в оттиске, peckTh); только на земле и стенах
  tessera:   { pat: 2, w: 1, step: 4 },                     // 2 · тессера: камешки в перевязку, шов раствора в свету, тон по клетке; только на земле и стенах
  woodcut:   { pat: 3, w: 1, step: 5, ang: 11 },            // 3 · ксилография: резы ножа почти лёжа; днём порог к чёрному, ночью — тон по ключу кадра
};
export const MEDIUM_KEYS = ['line', 'etch', 'dots', 'scan', 'blocks', 'drift', 'grain', 'smudge'];
// кольцо → носитель: 0 — городок (вне времени), 1–9 — эпохи, 10 — кольцо огня, 11 — за огнём
export const RING_MEDIUM = ['engraving', 'stipple', 'tessera', 'woodcut', 'fine', 'fine', 'etching', 'halftone', 'video', 'blocks', 'edge', 'beyond'];
export const mediumName = ring => RING_MEDIUM[clamp(Math.round(ring) || 0, 0, RING_MEDIUM.length - 1)];
// восемь чисел для оттиска: line, etch, dots, scan | blocks, drift, grain, smudge
export const mediumByName = name => MEDIUM_KEYS.map(k => (MEDIA[name] || MEDIA.engraving)[k] || 0);
export const mediumOf = ring => mediumByName(mediumName(ring));
// ?carriers=0 (main.js) — кольца 1–3 прежней общей гравюрой, как городок: для кадров «было — стало» и для автора
export const RING_SHARED = { 1: 'engraving', 2: 'engraving', 3: 'engraving' };
export const sharedName = ring => RING_SHARED[clamp(Math.round(ring) || 0, 0, RING_MEDIUM.length - 1)] || mediumName(ring);
// ветка узора — четыре числа: номер, доля, шаг, угол; у носителя без ветки — нули (оттиск её не видит)
export const patternByName = name => { const m = MEDIA[name] || MEDIA.engraving; return m.pat ? [m.pat, m.w ?? 1, m.step || 4, m.ang || 0] : [0, 0, 0, 0]; };
export const patternOf = (ring, own = true) => patternByName(own ? mediumName(ring) : sharedName(ring));

// трек кольца: городок, эпохи по своим id, у огня и за ним — край
export const ringTrack = ring => (ring >= EPOCHS.length - 1 ? 'edge' : EPOCHS[clamp(Math.round(ring) || 0, 0, EPOCHS.length - 1)].id);

// какой шов: сменилось кольцо — долгий, сторона — короткий; ни то ни другое — тихая досборка (ушёл далеко)
export function seamKind(from, to) {
  if (!from || !to) return 'recenter';
  if (from.ring !== to.ring) return 'ring';
  if (from.side !== to.side) return 'side';
  return 'recenter';
}

// сроки, с: unravel — распускается (идёшь), under — изнанка не короче (мир собирается за ней, бывает и дольше),
// turn — поворот ткани, assemble — сборка (идёшь); blocks — клетки сборки, проход за проходом; glitch — сбой на сборке.
// Кольцо: 1,8 + ≥2,6 + 3,4 ≈ 8 с, из них мир стоит ≈ 3; сторона: ≈ 3,4 с; досборка — без поворота и без звука
// такты «на ходу» (распускается, собирается) идут по дороге, а не по часам: шагом — как написано, бегом — быстрее во столько же раз, во сколько быстрее шаг. Поэтому у шва одна длина — около
// 240 единиц пути, — и вещь, до которой от черты больше, встречают целым кадром и идущий, и бегущий. Изнанка (мир стоит) — всегда по часам
export const SEAM_WALK = 46, seamPace = v => Math.max(1, Math.min(2.3, v / SEAM_WALK));
export const SEAM = {
  ring:     { unravel: 1.8, under: 2.6, turn: 0.8, assemble: 3.4, blocks: [8, 4, 2, 1], glitch: 0.35, sound: true },
  side:     { unravel: 0.8, under: 0.9, turn: 0.5, assemble: 1.7, blocks: [4, 2, 1], glitch: 0.2, sound: true },
  // посадка в вагонетку: ткань повернулась — и за ней чистый лист; карандаш на нём проступает от уголька (cartmap.js reveal), поэтому клеток и сбоя нет
  board:    { unravel: 0, under: 2.6, turn: 0.8, assemble: 2.6, blocks: [], glitch: 0, sound: true },
  // прибытие вагонетки в городок из городка: ни эпоха, ни сторона не сменились — коротко, без сбоя и без эфира (carttrip.js)
  lane:     { unravel: 0, under: 0.9, turn: 0.5, assemble: 1.7, blocks: [4, 2, 1], glitch: 0, sound: false },
  recenter: { unravel: 0.5, under: 0, turn: 0, assemble: 0.8, blocks: [], glitch: 0, sound: false },
  // огонь дошёл до того, чего сцена не знала, а странник стоит или сидит: кадр не рассыпается — замер, и пошло дальше (костёр растёт, main.js fireStep)
  hold:     { unravel: 0, under: 0, turn: 0, assemble: 0, blocks: [], glitch: 0, sound: false },
};

// «меньше движения» (прогоны UX 21.12, У11: его включают от укачивания и мигрени, а сбой перебрасывал блоки каждый кадр):
// сбой сборки слабее (K) и перебрасывается не чаще HZ раз в секунду — часы сбоя идут ступенями (шаг мира — 60 в секунду)
export const GLITCH_CALM = { K: 0.3, HZ: 4 };
export const glitchClock = (tick, calm) => (calm ? Math.floor(tick * GLITCH_CALM.HZ / 60) * 60 / GLITCH_CALM.HZ : tick);

// шов в числа оттиска. sm: { kind, stage: unravel | under | assemble, k (распущено, 0…1), t (с в такте),
// close (изнанка встаёт ребром, 0…1), clock (с от начала шва) }; calm — «меньше движения»: поворот почти мгновенный,
// ряды ползут втрое тише, сбой слабее. Отдаёт u = [распущено, нити изнанки, поворот (0 лицо · 1 изнанка · 2 лицо), часы],
// wake = [0, клетка ниже строки, клетка выше, строка], glitch и medLine — до какой строки лёг новый носитель
export function seamFrame(sm, calm = false) {
  const P = SEAM[sm.kind] || SEAM.recenter, turn = P.turn > 0 ? (calm ? 0.06 : P.turn) : 0;
  const ease = calm ? 0.35 : 1;
  const out = { u: [0, 0, 0, sm.clock || 0], wake: [0, 1, 1, 1], glitch: 0, medLine: 1 };
  if (sm.kind === 'hold') return out;
  if (sm.stage === 'unravel') { out.u[0] = smooth(sm.k) * ease; return out; }
  if (sm.stage === 'under') {
    if (!turn) { out.u[0] = ease; return out; }
    const z = sm.close !== undefined ? 1 + 0.5 * clamp(sm.close, 0, 1) : clamp(sm.t / turn, 0, 1);
    out.u[0] = z < 0.5 ? ease : 0;
    out.u[1] = smooth((sm.t - turn * 0.5) / 0.6);
    out.u[2] = z;
    return out;
  }
  // сборка
  if (!turn) { out.u[0] = (1 - smooth(sm.t / P.assemble)) * ease; return out; }
  const half = turn * 0.5;
  out.u[2] = sm.t < half ? 1.5 + 0.5 * (sm.t / half) : 0;
  out.glitch = P.glitch * (calm ? GLITCH_CALM.K : 1) * Math.pow(1 - clamp(sm.t / P.assemble, 0, 1), 2);
  const B = P.blocks, n = B.length - 1;
  if (n < 1) return out;
  const s = clamp((sm.t - half) / Math.max(0.01, P.assemble - half), 0, 1) * n;
  if (s >= n) return out;
  const i = Math.min(n - 1, Math.floor(s));
  out.wake = [0, B[i], B[i + 1], s - i];
  out.medLine = i === 0 ? s : 1;
  return out;
}
