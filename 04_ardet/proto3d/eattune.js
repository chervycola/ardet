// ═══════════════════════════════════════
// СТРОЙ НИТЕЙ — от какой ноты поют нити тому, кто съел спорынью (eatsound.js). Играет музыка — от её ноты: рядом с треком автора иначе стояла бы фальшь. Музыки нет — от своей, ля.
//   Слух игры (hear.js, ear.js) для этого глух: окно у него короткое, под удары, и между соседними частотами двадцать три герца, а между соль-диезом и ля внизу — шесть. Поэтому здесь свой,
//   медленный: те же куски трека, что лежат у игры за сорок секунд до того, как прозвучат (src/audio/ardet-tracks.js onpart), прорежены до шести тысяч отсчётов; окно — две трети секунды, по окну
//   на полсекунды трека. В окне ищем не громкое, а ноты — вершины спектра, — и складываем их в круг: октава, сто двадцать долек по десять сотых полутона. Круг собран за девять секунд, от трёх
//   прошедших до шести грядущих: нить трогается вместе с музыкой, а не вдогонку.
//   Поём не от самой громкой ноты — у заставки она скачет: си, соль-диез, ля-диез, — а от той, чьи обертоны в музыке есть: сама нота, квинта над ней и немного терция, септима, нона. Сверх того помним весь
//   трек, сколько его слышали (home): у музыки есть дом, и на одном аккорде из него не уходят. Сменить ноту непросто: новая должна быть вернее прежней в MORE раз, и не миг, а HOLD секунд подряд.
//   И каждый голос у найденной ноты ставится точно туда, где эту ступень играет музыка (bend): в миноре терция малая, а квинта у синтезатора бывает и ниже чистой. Музыки нет — голос поёт свой обертон.
// Чистый счёт: ни экрана, ни звука, ни своих часов. Сколько сейчас на треке, приходит снаружи; за шаг — не больше одного окна, полмиллисекунды.
// ═══════════════════════════════════════
export const TUNE = {
  OWN: 110,                                              // своя нота — ля. Октавой ниже она в этом мире уже звучит: низ зова края и взошедший Сол (undersound.js callUp, oversound.js SOL.F1)
  RANGE: [80, 160],                                      // где живёт основной тон, Гц, — ровно октава: верхний обертон ещё не свистит, нижний слышен и в телефоне
  N: 4096, RATE: 6000, HOP: 0.5, BACK: 3, AHEAD: 6, FIRST: 24,   // окно, отсчётов; отсчётов в секунду; шаг и края круга, секунд трека; первую ноту ищем дальше вперёд — на столько
  HOME: 0.6, LONG: 60,                                    // сколько весит дом против того, что звучит сейчас; за сколько секунд он меняется
  LOW: 90, HIGH: 1320, DEEP: 36,                          // откуда и докуда ищем ноты, Гц; тише самой громкой на столько децибел — уже не нота
  MORE: 1.5, HOLD: 7, REST: 15,                            // во сколько раз новая нота вернее прежней; сколько секунд подряд; не чаще чем раз в столько
  LEAST: 8, LOST: 4,                                      // меньше стольких окон — ещё не расслышали; столько секунд без музыки — снова от своей
  SURE: [0.085, 0.135],                                   // насколько круг похож на лад: ниже первого — гул без нот, выше второго — ясная нота
};
const B = 120, STEP = 10, OCT = 1200, { N } = TUNE, HALF = N / 2, WIDE = 30;
const cl = v => Math.max(0, Math.min(1, v));
let win = null, cos, sin, re, im, rev, pow;                // таблицы — с первым окном: никто не ел, и памяти не взяли
function tables() { win = new Float32Array(N); cos = new Float32Array(HALF); sin = new Float32Array(HALF); re = new Float32Array(N); im = new Float32Array(N); rev = new Uint16Array(N); pow = new Float32Array(HALF); for (let i = 0; i < N; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < 12; b++) if (i >> b & 1) r |= 1 << 11 - b; rev[i] = r; } for (let i = 0; i < HALF; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); } }
// круг нот одного окна: x, y — уши, rate — отсчётов в секунду, at — с какого отсчёта. Сумма долек — единица; тишина — нули. Дольки считаем от ля
export function wheelOf(x, y, rate, at) {
  if (!win) tables(); const D = Math.max(1, Math.round(rate / TUNE.RATE)), W = new Float32Array(B), fr = rate / D / N, K = D * D;
  for (let i = 0; i < N; i++) {                                                 // прореживаем треугольником: что выше трёх тысяч герц, в ноты не просочится
    const c = at + i * D; let s = 0; for (let j = 1 - D; j < D; j++) { const q = c + j; if (q >= 0 && q < x.length) s += (D - Math.abs(j)) * (y ? (x[q] + y[q]) / 2 : x[q]); } re[rev[i]] = s / K * win[i]; im[rev[i]] = 0;
  }
  for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, d = N / s; for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += d) { const a = i + j, b = a + h, p = re[b] * cos[k] - im[b] * sin[k], q = re[b] * sin[k] + im[b] * cos[k]; re[b] = re[a] - p; im[b] = im[a] - q; re[a] += p; im[a] += q; } }
  const lo = Math.floor(TUNE.LOW / fr), hi = Math.min(HALF - 3, Math.ceil(TUNE.HIGH / fr)); let top = 0, all = 0; for (let i = lo - 2; i <= hi + 2; i++) { pow[i] = re[i] * re[i] + im[i] * im[i]; if (pow[i] > top) top = pow[i]; }
  if (!(top > 1e-6)) return W; const least = top * 10 ** (-TUNE.DEEP / 10);
  for (let i = lo; i <= hi; i++) {
    const v = pow[i]; if (v < least || v <= pow[i - 1] || v < pow[i + 1] || v < pow[i - 2] || v < pow[i + 2]) continue;
    const a = Math.log(pow[i - 1]), b = Math.log(v), c = Math.log(pow[i + 1]), f = (i + 0.5 * (a - c) / (a - 2 * b + c || 1)) * fr, w = (v / top) ** 0.3 * (200 / Math.max(200, f)) ** 0.4, p = OCT * Math.log2(f / 55) / STEP;      // вес: тихое подрастает, высокое тише
    for (let j = Math.ceil(p - 4); j <= p + 4; j++) { const g = w * Math.exp(-(((j - p) / 2) ** 2)); W[((j % B) + B) % B] += g; all += g; }
  }
  if (all > 0) for (let i = 0; i < B; i++) W[i] /= all; return W;
}
const cell = (W, c) => { const p = c / STEP, i = Math.floor(p), f = p - i; return W[((i % B) + B) % B] * (1 - f) + W[(((i + 1) % B) + B) % B] * f; };
// насколько нота слышна в круге: c — сотых полутона от ля; и на четверть полутона вокруг
export const heardAt = (W, c) => { let s = 0; for (let j = -2; j <= 2; j++) s += cell(W, c + j * STEP) * (1 - Math.abs(j) / 4); return s; };
// ступени обертонов, сотых полутона над основным тоном. У терции, септимы и ноны в музыке по два вида и больше: первым — сам обертон
export const STEPS = { 2: [0], 3: [702], 4: [0], 5: [386, 316], 6: [702], 7: [969, 1018, 1088], 8: [0], 9: [204, 112] };
const most = (W, r, L) => L.reduce((a, c) => Math.max(a, heardAt(W, r + c)), 0);
export const fits = (W, r) => heardAt(W, r) + 0.7 * heardAt(W, r + 702) + 0.25 * most(W, r, STEPS[5]) + 0.12 * most(W, r, STEPS[7]) + 0.2 * heardAt(W, r + 204) - 0.3 * heardAt(W, r + 100);
// лучшая нота круга — или, если near задана, лучшая в четверти полутона от неё
export function rootOf(W, near = null) { let c = 0, s = -1e9; for (let r = 0; r < OCT; r += STEP) { if (near !== null && Math.abs(((r - near + OCT * 1.5) % OCT) - OCT / 2) > 50) continue; const v = fits(W, r); if (v > s) { s = v; c = r; } } return [c, s]; }
// на сколько сотых сдвинуть обертон n, чтобы он лёг на ту же ступень, что играет музыка, — и есть ли она там вообще, 0…1. Нет — остаётся обертоном, но спеть его надо вполголоса: большая терция над пустой
// квинтой перекрасила бы чужой минор. was — где он сейчас: к соседнему виду ступени переходит, только если тот заметно слышнее
export function bendOf(W, r, n, was = 0) {
  const L = STEPS[n], own = L[0]; let out = 0, s = 0; for (const c of L) { const v = heardAt(W, r + c) * (Math.abs(c - own - was) <= WIDE ? 1.35 : 1); if (v > s) { s = v; out = c; } }
  const have = cl((s - 0.01) / 0.025); if (!(have > 0)) return [0, 0]; let d = 0, t = -1; for (let j = -WIDE; j <= WIDE; j += STEP) { const v = cell(W, r + out + j) * (1 - Math.abs(j) / 90); if (v > t) { t = v; d = j; } } return [out - own + d, have];
}
// сотые от ля → герцы основного тона: в октаве, ближайшей к прежнему, и в пределах RANGE
export function hertz(c, near = TUNE.OWN) { const [a, b] = TUNE.RANGE; let f = 55 * 2 ** (c / OCT); while (f * Math.SQRT2 < near) f *= 2; while (f > near * Math.SQRT2) f /= 2; while (f < a) f *= 2; while (f > b) f /= 2; return f; }

// ── НАСТРОЙЩИК ── f — основной тон, Гц; bend — сдвиг обертонов 2…9, сотых; have — есть ли в музыке их ступени; sure — насколько ясна нота, 0…1 (музыки нет — единица); turns — сколько раз менял ноту
const plain = v => [v, v, v, v, v, v, v, v];
export const makeTune = () => ({ f: TUNE.OWN, bend: plain(0), have: plain(1), sure: 1, turns: 0, id: null, parts: [], W: new Map(), home: new Float32Array(B), n: 0, root: null, next: null, since: 0, moved: -1e9, look: -1e9, lost: 0 });
const fresh = (T, id) => { T.id = id; T.parts = []; T.W.clear(); T.home = new Float32Array(B); T.n = 0; T.root = T.next = null; T.moved = T.look = -1e9; };      // другой трек — другая нота: прежняя ему не указ
// кусок трека: B — разобранный звук, t — секунда трека у его начала, from — с какой секунды куска он пошёл в дело
export function tunePart(T, { id, B: S, t, from }) { if (id !== T.id) fresh(T, id); if (!T.parts.some(p => p.S === S)) T.parts.push({ S, t, from: t + from, to: t + S.length / S.sampleRate }); }
// шаг: id — какой трек слышен (null — никакого), t — его секунда, dt — сколько прошло, с; drone — гул вместо файла (ardet-tracks.js makeDrone): { hz, third } — его нота известна и так
export function tuneStep(T, { id = null, t = 0, dt = 1 / 60, drone = null } = {}) {
  if (drone) { T.lost = 0; T.root = null; T.sure = 1; T.f = hertz(OCT * Math.log2(drone.hz / 55), T.f); T.bend = T.bend.map((_, i) => (i === 3 && drone.third === 'minor' ? -70 : 0)); T.have = plain(1); return T; }
  if (id === null) { if ((T.lost += dt) > TUNE.LOST && T.f !== TUNE.OWN) { T.f = TUNE.OWN; T.bend = plain(0); T.have = plain(1); T.root = null; T.sure = 1; fresh(T, null); } return T; }
  T.lost = 0; if (id !== T.id) { fresh(T, id); return T; }
  const first = T.root === null, a = Math.ceil((t - TUNE.BACK) / TUNE.HOP), b = Math.floor((t + (first ? TUNE.FIRST : TUNE.AHEAD)) / TUNE.HOP); T.parts = T.parts.filter(p => p.to > t - TUNE.BACK - 1); for (const k of T.W.keys()) if (k < a - 2 || k > b + 2) T.W.delete(k);
  for (let n = Math.max(0, a); n <= b; n++) if (!T.W.has(n)) {                          // одно окно за шаг; на стыке кусков — сдвинуть внутрь того, где оно почти всё
    const s = n * TUNE.HOP, p = T.parts.find(p => s >= p.from - 0.4 && s < p.to) || null; if (!p) continue; const sr = p.S.sampleRate, D = Math.max(1, Math.round(sr / TUNE.RATE)), L = N * D / sr, at = Math.max(p.t, Math.min(p.to - L, s - L / 2));
    const w = wheelOf(p.S.getChannelData(0), p.S.numberOfChannels > 1 ? p.S.getChannelData(1) : null, sr, Math.round((at - p.t) * sr)), k = Math.max(TUNE.HOP / TUNE.LONG, 1 / ++T.n); T.W.set(n, w); for (let i = 0; i < B; i++) T.home[i] += k * (w[i] - T.home[i]); return T; }
  if (T.W.size < TUNE.LEAST || Math.abs(t - T.look) < TUNE.HOP) return T; T.look = t;
  const W = new Float32Array(B); let all = 0; for (const [k, w] of T.W) { const q = first ? 1 : 1 - 0.5 * Math.abs(k * TUNE.HOP - t - 1.5) / 4.5; for (let i = 0; i < B; i++) W[i] += w[i] * q; } for (let i = 0; i < B; i++) all += W[i]; if (!(all > 0)) return T; for (let i = 0; i < B; i++) W[i] /= all;
  const H = W.map((v, i) => (v + TUNE.HOME * T.home[i]) / (1 + TUNE.HOME)), [c, s] = rootOf(H); if (first) { T.root = c; T.moved = t; T.turns++; T.f = hertz(c, T.f); } const [own, was] = rootOf(H, T.root);
  T.sure += (cl((was - TUNE.SURE[0]) / (TUNE.SURE[1] - TUNE.SURE[0])) - T.sure) * 0.2;
  const far = Math.abs(((c - T.root + OCT * 1.5) % OCT) - OCT / 2) > 50;
  if (far && s > was * TUNE.MORE && s > TUNE.SURE[0] * 1.15) { if (T.next === null || Math.abs(((c - T.next + OCT * 1.5) % OCT) - OCT / 2) > 50) { T.next = c; T.since = t; } else if (t - T.since >= TUNE.HOLD && t - T.moved >= TUNE.REST) { T.root = c; T.next = null; T.moved = t; T.turns++; T.f = hertz(c, T.f); } }
  else { T.next = null; if (was > TUNE.SURE[0]) { T.root = ((T.root + 0.15 * ((((own - T.root + OCT * 1.5) % OCT) + OCT) % OCT - OCT / 2)) % OCT + OCT) % OCT; T.f = hertz(T.root, T.f); } }      // та же нота, чуть выше или ниже: подстраиваемся понемногу
  if (T.sure > 0.15) for (let n = 2; n <= 9; n++) { const [d, have] = bendOf(W, T.root, n, T.bend[n - 2]); T.bend[n - 2] += 0.35 * (d - T.bend[n - 2]); T.have[n - 2] += 0.35 * (have - T.have[n - 2]); }
  return T;
}
