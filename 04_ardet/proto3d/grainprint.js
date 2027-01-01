// ═══════════════════════════════════════
// МИР ГЛАЗАМИ ТОГО, КТО СЪЕЛ СПОРЫНЬЮ (хлеб — way3_beard.js, ход — eattrip.js; ?eat=0…1 — поставить долю для снимка; слово автора 31.12: «игрок может её съесть и ходить в мире с таким эффектом»; к словам — картинка; замысел —
// weave/SPORYNYA_2026-12-31.md). Мир гаснет, и от него остаются точки — там, где свет обо что-то ударился: так видит лазерный сканер. Краски здесь — с картинки автора: палитра мира снята
// намеренно, и только в этой печати.
//   ТОЧКИ стоят в мире, а не на стекле: куда луч попал, там точка и осталась, идёшь — проходишь мимо неё. Живёт она несколько секунд, разгорается и гаснет своим сроком, и новая ставится там, где пусто. Точка, которую заслонило, ещё
//     полсекунды видна сквозь стену — и гаснет. Вблизи и вдали она расплывается в кружок, а к краю кадра вытягивается в маленький спектр — красным к середине, синим наружу, как у автора.
//     РЕБРО дороже глади: край крыши, карниз, угол, рама окна, кромка дороги — точка встаёт ровно на него, и кто это, видно по ним. Чёрное на чёрном не теряется: ребру тон не важен. Вокруг ближней вещи всё дальнее молчит — она стоит в своей тишине.
//     ГЛАДЬ — строками, реже и тусклее: на стене строки держатся за саму стену, на ровных высотах, и сходятся к её дальнему краю; по земле идут кольца от стоянок сканера — он обошёл этот мир до странника. Живое и то, что берут в руки, луч обводит чаще.
//     Чего лазер не видит, того нет: небо, луна и звёзды пусты, вода — дыра с редким бликом.
//   Память о точках — на видеокарте: картинка целых чисел, точка кадра — одна точка мира (место, срок, сила). Каждый кадр SEED_FS переписывает её с прошлой: кто дожил — остаётся,
//     кому пора — ищет новое место: случай тычет в экран, глубина говорит, что там, а гореть ли этому месту — решает его собственный постоянный жребий; занято — мимо. Сколько точек — по силам видеокарты (PACE).
//   НИТИ — пути идей (threads3.js): красный луч от вещи к вещи. Он тоже из точек — в неровных бусинах; по нему к следующей вещи бегут светлые прогоны; у вещи он раскалён; сквозь землю и стены виден слабее. Встал на нить и смотришь
//     вдоль неё — она раскрывается вокруг: восемь волокон расходятся, а вдали снова сходятся в одну точку. Отвернулся — закрылась. В доме и под землёй нитей нет (nit).
//   ОГОНЬ остаётся огнём: свеча и киноварь — сплошным пятном, одной краски весь ход, и вокруг свечи сияние. W и петух напечатаны, как всегда (форма keep); мира за ними больше нет, и очерк их — кость по тьме.
//   ХОД — k, 0…1: сперва сияние у огней, потом из-под земли встают нити, потом мир рассыпается — от дальнего к ближнему, последней — земля под ногами. Гравюра рассыпается клочьями: сперва тон, потом линии. k = 0 — этой печати нет вовсе.
//   ШАГ (step) — по точкам бежит кольцо; у W оно гаснет, и за ним его нет. ВЕКО (shut) — глаз моргнул: темнеет всё, и огонь, и W, и точки вспыхивают уже на новых местах. ДОЖДЬ (rain) — ложные точки прямо в воздухе. ШОВ между зонами — точки притихли, и по
//     ним ходит луч: ищет, что теперь где.
// Кадр: SEED (новые места) → HOT (огонь, своей картинкой) → DOT + AIR (дождь) + HALO + NIT — в картинку света, сложением → её уменьшенные копии → HAZE (дымка) → прежняя печать — рамками, где она ещё нужна (NEED), → LOOK — поверх неё. Своих часов и
// жребиев у модуля нет: время даёт main.js.
// ═══════════════════════════════════════
import { THREADS } from './threads3.js';
import { ZS } from './terrain.js';

export const GRAIN = {
  PER: 32, W: 128, MOST: 20480,                                        // точек кадра на одну точку мира (когда видеокарта поспевает); ширина памяти; больше не бывает
  PACE: { FAST: 1 / 50, SLOW: 1 / 38, LEAST: 0.45, FIRST: 0.6, UP: 0.06, DOWN: 0.12 },   // сколько ячеек памяти в деле, доля: кадры идут чаще FAST — прибавляется, реже SLOW — убывает, за секунду на столько; с чего начать
  LIFE: [4.5, 6],                                                      // живёт, с: от и ещё до
  SEEK: 3.1,                                                            // какая доля свободных точек за секунду ищет себе место: пустое занимают за десятую долю секунды и почти всегда — одной точкой
  STAND: 104,                                                          // стоянки сканера — по миру, через столько; от каждой по земле идут кольца
  STEP: { GAP: 0.5, LIVE: 2.4, FAR: 170, FADE: 1.2 },                   // кольцо от шага: не чаще чем раз в столько секунд, живёт, докуда добегает (единиц), как гаснет
  RAIN: { N: 1400, R: 66, H: 84, FALL: 13 },                            // ложные точки дождя: сколько их, полуширина и высота окна вокруг глаза, единиц в секунду
  NEED: 24,                                                            // на столько клеток по каждой стороне делится кадр, чтобы знать, где ещё нужна прежняя печать
  LENS: 250, SOFT: [5.8, 1.7],                                           // резкость: сила размытия (при кадре 540 строк), самый большой кружок вблизи и вдали, точек
  JUMP: 220,                                                           // странник перенёсся дальше этого — всё с начала
  REACH: [140, 1700],                                                  // нить целиком — ближе первого, еле видна — дальше второго
  FAN: { OFF: [[15, -9], [22, -4], [27, 3], [29, 11], [26, 21], [-17, -6], [-29, 8], [-9, 34]], KNEE: 45, NEAR: [62, 22], ALONG: [0.91, 0.985], RATE: 0.6 },   // волокна: [вбок, вверх] от глаза — кучно с одного бока, как у автора, а не звездой; ближе семнадцати единиц не подходят, и на ходу лучи не мечутся; не ближе скольких единиц к вещи колено; как близко стоять и насколько вдоль смотреть; за секунду раскрывается на столько
};
// клетки памяти под кадр w×h
export const cellsOf = (w, h) => { const n = Math.min(GRAIN.MOST, Math.ceil(w * h / GRAIN.PER)); return [GRAIN.W, Math.max(8, Math.ceil(n / GRAIN.W))]; };
// вчетверо меньшие картинки; сколько байт видеокарты занимает печать: память точек (две), свет с уменьшенными копиями, огонь и дымка, нити
export const quarter = (w, h) => [Math.ceil(w / 4), Math.ceil(h / 4)];
export const bytesOf = (w, h) => { const [a, b] = cellsOf(w, h), [c, d] = quarter(w, h); return Math.round(a * b * 32 + w * h * 16 / 3 + c * d * 16 / 3 + c * d * 4); };
// рамки целых форм для прежней печати: что перекрылось — одной рамкой
export function boxesOf(list) { const out = []; for (const b of list) { let q = [...b]; for (let i = 0; i < out.length; i++) { const r = out[i]; if (q[0] < r[2] && r[0] < q[2] && q[1] < r[3] && r[1] < q[3]) { q = [Math.min(q[0], r[0]), Math.min(q[1], r[1]), Math.max(q[2], r[2]), Math.max(q[3], r[3])]; out.splice(i, 1); i = -1; } } out.push(q); } return out; }
// где прежняя печать ещё нужна: клетки кадра nx × ny (1 — нужна) — рамками: четыре столбца, у каждого — от нижней такой клетки до верхней; соседи почти одной высоты — вместе. pad — на сколько клеток раздвинуть: пока ответ
// ехал с видеокарты, странник шёл и поворачивался
export function stripsOf(on, nx, ny, w, h, pad = 1) {
  const out = [], n = 4; for (let s = 0; s < n; s++) { const x0 = s * nx / n, x1 = x0 + nx / n; let lo = ny, top = -1; for (let y = 0; y < ny; y++) for (let x = Math.max(0, x0 - pad); x < Math.min(nx, x1 + pad); x++) if (on[y * nx + x]) { lo = Math.min(lo, y); top = y; }
    if (top < 0) continue; const q = [Math.floor(x0 * w / nx), Math.floor(Math.max(0, lo - pad) * h / ny), Math.ceil(x1 * w / nx), Math.ceil(Math.min(ny, top + 1 + pad) * h / ny)], p = out[out.length - 1], near = 2.5 * h / ny;
    if (p && p[2] >= q[0] && Math.abs(p[1] - q[1]) < near && Math.abs(p[3] - q[3]) < near) { p[1] = Math.min(p[1], q[1]); p[2] = q[2]; p[3] = Math.max(p[3], q[3]); } else out.push(q); }
  return out;
}
// ── ход: доли k ── сияние у огней, нити, мир; мир — числом uEaten: на сколько хватает turnOf
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const stagesOf = k => ({ glow: sm(0, 0.16, k), beam: sm(0.02, 0.2, k) * (1 - 0.65 * sm(0.4, 1, k)), rise: sm(0.07, 0.34, k), eaten: k >= 1 ? 9 : k * 1.12 + 0.07 * sm(0.88, 1, k) });
// весь ход — когда наступает и отпускает — eattrip.js
// нити треугольниками: по шесть вершин на отрезок, у каждой — оба конца, какой она конец, сторона, высота и номер пути. Места — в осях мира (x, y·ZS), как F.eye + F.world
export function strands(list = THREADS) {
  const out = []; list.forEach(([, lift, L], n) => { for (let i = 1; i < L.length; i++) {
    const [, x0, y0, h0] = L[i - 1], [, x1, y1, h1] = L[i], A = [x0, h0, y0 * ZS], B = [x1, h1, y1 * ZS];
    for (const [end, side] of RIBBON) out.push(...A, ...B, end, side, lift, n, 0, 0, 0, 0); } });
  return new Float32Array(out);
}
const RIBBON = [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]];
// веера нитей, подряд по отрезкам: волокно — две прямые, от одной вещи к страннику и от него к другой; колено — рядом с ним, и его не видно, а у вещей волокна сходятся в точку. Раскрылась — идёшь внутри неё:
// волокна держатся от глаза на своих местах, пока он не отошёл. Кучный бок у каждой нити свой, и волокна чуть сбиты. spans — сами отрезки: [начало x, z, куда — единичный x, z, длина]; per — вершин в одном веере
export function fans(list = THREADS) {
  const out = [], spans = [], per = GRAIN.FAN.OFF.length * 12; list.forEach(([, lift, L], n) => { for (let i = 1; i < L.length; i++) {
    const [, x0, y0, h0] = L[i - 1], [, x1, y1, h1] = L[i], dx = x1 - x0, dz = (y1 - y0) * ZS, len = Math.hypot(dx, dz);
    GRAIN.FAN.OFF.forEach(([s0, u0], j) => { const r = k => { const v = Math.sin((n * 13 + i) * 12.9 + j * 78.2 + k) * 43758.5; return v - Math.floor(v) - 0.5; }, side = s0 * ((n + i) % 2 ? 1 : -1) + 7 * r(1), up = u0 + 5 * Math.max(0, r(2));
      for (const part of [0, 1]) for (const [end, edge] of RIBBON) out.push(x0, h0, y0 * ZS, x1, h1, y1 * ZS, end, edge, lift, n + 8 * (j + 1), side, up, part, 1); });
    spans.push([x0, y0 * ZS, dx / len, dz / len, len]); } });
  return { data: new Float32Array(out), spans, per };
}
// какую нить раскрыть: рядом и смотришь вдоль — чем ближе и прямее, тем полнее. Кто стоит за её концом, тому она не раскрывается вовсе: он не на нити, и колени волокон висели бы у него перед глазами
// согнутой проволокой. Отдаёт [номер отрезка или −1, 0…1]
export function fanOf(spans, eye, fwd) {
  const f = Math.hypot(fwd[0], fwd[2]) || 1, { NEAR, ALONG } = GRAIN.FAN; let best = -1, top = 0;
  spans.forEach(([x, z, dx, dz, len], i) => { const ex = eye[0] - x, ez = eye[2] - z, p = ex * dx + ez * dz, t = Math.max(0, Math.min(len, p)), d = Math.hypot(ex - dx * t, ez - dz * t); if (d > NEAR[0] || p <= 0 || p >= len) return;
    const k = (1 - sm(NEAR[1], NEAR[0], d)) * sm(0, Math.min(GRAIN.FAN.KNEE, len / 3), Math.min(p, len - p)) * sm(ALONG[0], ALONG[1], Math.abs(fwd[0] * dx + fwd[2] * dz) / f); if (k > top) { top = k; best = i; } });
  return [best, top];
}
// где на отрезке колено веера: напротив странника, но не ближе KNEE к вещам — у самой вещи волокна выходят из точки, а не из воздуха
export const kneeOf = ([x, z, dx, dz, len], eye) => { const k = Math.min(GRAIN.FAN.KNEE, len / 3); return Math.max(k, Math.min(len - k, (eye[0] - x) * dx + (eye[2] - z) * dz)) / len; };
// вещи, у которых кончается нить: место и своё зерно
export function knots(list = THREADS) { const M = new Map(); for (const [, lift, L] of list) for (const [id, x, y, h] of L) { const k = Math.round(x / 40) + ':' + Math.round(y / 40); if (!M.has(k)) M.set(k, [x, h + lift, y * ZS, (M.size * 0.618034) % 1]); } return new Float32Array([...M.values()].flatMap(q => [...q, ...KNOT])); }
const KNOT = [0.30, 0.34, 0.18, 52], LAMP = [0.46, 0.40, 0.17, 0.5], WICK = [0.50, 0.305, 0.13];           // краска и радиус сияния: у вещи; у огня — радиус долей его света; WICK — пока держится гравюра, сияние огня той же краски, что сам огонь: лимонная звезда на её окнах чужая

const FULL_VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform vec2 uRes, uTan; uniform mat3 uRot, uRotWas; uniform vec3 uEye, uEyeWas; uniform float uNear, uFar, uEaten;   // глаз — в осях мира; Was — в прошлом кадре
// когда рассыпается место на дали z (доля хода): небо — первым, земля под ногами — последней. j — свой жребий места, −0,5…0,5: край рваный
float turnOf(float z) { return 0.17 + 0.79 * (1.0 - clamp(log(max(z, 1.0) / 20.0) / 5.7, 0.0, 1.0)) + 0.12 * (1.0 - smoothstep(30.0, 110.0, z)); }
float gone(float z, float j) { return smoothstep(-0.10, 0.045, uEaten - turnOf(z) + j * 0.07); }
// жребий места — целыми числами: синус больших чисел на телефоне врёт, а у точки в двух шейдерах срок обязан быть один
float hi(ivec3 p) { uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u + uint(p.z) * 2246822519u; h = (h ^ (h >> 13u)) * 1274126177u; h ^= h >> 16u; return float(h & 0xFFFFFFu) / 16777215.0; }
float spanOf(int i) { return ${GRAIN.LIFE[0].toFixed(1)} + ${GRAIN.LIFE[1].toFixed(1)} * hi(ivec3(i, 1, 0)); }                    // сколько живёт точка i, с
vec2 toPx(vec3 v) { return (v.xy / v.z / uTan * 0.5 + 0.5) * uRes; }                    // из осей глаза — в точки кадра
vec3 rayOf(vec2 px) { return uRot * vec3((px / uRes * 2.0 - 1.0) * uTan, 1.0); }          // не единичный: × даль вдоль взгляда — место от глаза
`;
const GLASS = `
uniform sampler2D uScene, uDepth;
float depthAt(ivec2 p) { return texelFetch(uDepth, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).r; }
float nearK(ivec2 p) { float d = depthAt(p); return d >= 1.0 ? 0.0 : (uFar - d * (uFar - uNear)) / (uNear * uFar); }   // единица на даль: на плоскости — ровно по экрану; небо — ноль
// тепло: свеча — вся, киноварь — только огонь (у языков нет контура и свой тон 0,6); красные буквы и сукно не греют и рассыпаются со всеми. 0,66 — дневное небо в луже
bool warmInk(vec4 s) { return (s.g > 0.5 && s.g < 0.64) || (s.g > 0.7 && s.g < 0.9 && s.a < 0.5 && (s.b > 0.0015 || abs(s.r - 0.6) < 0.003)); }
// форма, которую печать не берёт (render.js uKeep): W и петух. У вещества эпохи (look_matter.js, краска 13…17) прозрачность значит другое — его не трогать
bool kept(vec4 s) { return abs(abs(s.a - 0.5) - 0.25) < 0.1 && !(s.g > 0.049 && s.g < 0.069); }
bool aliveInk(vec4 s) { return s.a > 0.85 && s.a < 0.95 && !(s.g > 0.049 && s.g < 0.069); }                       // живое и то, что берут в руки (render.js grainMark): по нему луч ходит чаще
bool wetInk(vec4 s) { return (s.g > 0.02 && s.g < 0.045) || (s.g > 0.64 && s.g < 0.7); }                 // вода (mesh.js C.WATER) и небо в луже: луч в них уходит
uniform vec4 uRim; uniform float uRimR, uFireZ;                        // край диска горит: там, где небо встречает дальнюю землю, — нитка огня; в кадре сцены её нет, счёт — оттиска (render.js POST_FS)
bool rimFar(vec2 u) { if (uRimR <= 0.0) return true; u = normalize(u); float t = 0.0; for (int i = 0; i < 14; i++) { float s = uRimR - length(max(abs(u * t - uRim.xy) - uRim.zw, 0.0)); if (s < 8.0) break; t += s; } return t > 2600.0; }
bool rimFire(float k, vec2 px) { if (!(k > 0.0 && 1.0 / k > uFireZ)) return false; vec3 d = rayOf(px); return normalize(d).y * min(1.0 / k, 12000.0) < 150.0 && rimFar(d.xz); }            // k — земля под этой точкой неба
float lumOf(vec4 s) { return s.g > 0.9 ? s.r * 0.7 : s.g > 0.5 ? 0.6 : s.g > 0.3 ? 1.0 : s.g > 0.1 ? 0.0 : s.r; }
`;

// ── ПАМЯТЬ ТОЧЕК ── одна точка картинки — одна точка мира: место (три числа с плавающей точкой — битами) и слово: срок ×256 (16 бит), светлота (6), живое, ребро, сила (8). Точка 0 — резкость глаза
const SEED_FS = HEAD + GLASS + `
uniform usampler2D uOld; uniform sampler2D uLight;
uniform vec4 uBeat;                                                  // шаг времени, с; номер кадра; какая доля свободных ищет себе место; 1 — всё с начала (и когда память пуста)
uniform vec3 uAge;                                                   // часы: жребии мест медленно сменяются; сила размытия, долей самого большого кружка; сколько ячеек в деле
uniform vec2 uLuck;                                                  // сколько раз за кадр случай тычет в одну точку экрана; сколько раз за кадр пустому месту можно попасться: чаще — и его заняли бы втроём, и вместо точки вышла бы клякса
out uvec4 o;
uint S;
float rnd() { S = S * 747796405u + 2891336453u; uint w = ((S >> ((S >> 28u) + 4u)) ^ S) * 277803737u; return float((w >> 22u) ^ w) * 2.3283064e-10; }
float vn3(vec3 p) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f); const ivec2 e = ivec2(0, 1);
  return mix(mix(mix(hi(i), hi(i + e.yxx), f.x), mix(hi(i + e.xyx), hi(i + e.yyx), f.x), f.y), mix(mix(hi(i + e.xxy), hi(i + e.yxy), f.x), mix(hi(i + e.xyy), hi(i + e.yyy), f.x), f.y), f.z); }
// РЕБРО у точки кадра. x — чего стоит: от 2 до 3 — край вещи (чем дальше то, что за ней, тем больше), до 1 — угол, уступ, 0,55 — смена грани (b — её номер, как у контура оттиска), 0 — гладь, −1 — рядом чужой ближний край; yz — сколько точек до самого ребра.
// Мера угла — в мире, а не на экране: земля вскользь не рябит, а карниз виден с любой дали. N — плоскость в осях глаза: N·V = 1
vec3 edgeAt(ivec2 p, float k, vec4 me, vec2 nd, out vec2 g, out vec3 N) {
  float A[10]; for (int i = 0; i < 5; i++) { A[i] = nearK(p + ivec2(i - 2, 0)); A[i + 5] = nearK(p + ivec2(0, i - 2)); }
  vec2 R = vec2(A[3], A[8]) - k, L = k - vec2(A[1], A[6]), F = uRes / (2.0 * uTan); for (int a = 0; a < 2; a++) g[a] = abs(R[a] - L[a]) < 0.2 * max(abs(R[a]), abs(L[a])) ? 0.25 * (A[a * 5 + 4] - A[a * 5]) : abs(R[a]) < abs(L[a]) ? R[a] : L[a];
  N = vec3(g * F, 0.0); N.z = k - dot(N.xy, nd * uTan); float l = length(N), foot = 1.0 / (k * F.y); vec3 best = vec3(0.0); bool alien = false;
  for (int a = 0; a < 2; a++) for (int q = -1; q <= 1; q++) {
    int j = a * 5 + 2 + q; float kq = A[j], lo = min(A[j - 1], A[j + 1]), up = max(A[j - 1], A[j + 1]), c = lo + up - 2.0 * kq; if (kq == 0.0) continue; vec2 at = vec2(1 - a, a) * float(q);
    if (c < -0.008 * kq) { float on = 1.0 / max(2.0 * kq - up, 1e-7), J = (lo > 0.0 ? 1.0 / lo : 1e6) - on; if (J > max(2.4, max(3.0 * foot, 1.6 * abs(on - 1.0 / kq)))) { float v = 2.0 + clamp(0.25 * log2(0.25 * J), 0.0, 0.99); if (v > best.x || (q == 0 && best.x >= 2.0)) best = vec3(v, at); continue; } }
    else if (c > 0.008 * kq) { float J = 1.0 / kq - 1.0 / up, on = lo > 0.0 ? 1.0 / lo - 1.0 / kq : 0.0; if (J > max(2.4, max(3.0 * foot, 1.6 * on))) { alien = true; continue; } }
    float v = smoothstep(0.16, 0.5, abs(c) * F.y / l) * (c > 0.0 ? 0.85 : 1.0); if (v > best.x) best = vec3(v, at); }
  if (best.x < 0.55) for (int i = 0; i < 4; i++) { ivec2 d = ivec2((i & 1) * (1 - (i & 2)), (1 - (i & 1)) * (1 - (i & 2))); vec4 u = texelFetch(uScene, clamp(p + d, ivec2(0), ivec2(uRes) - 1), 0);
    if (wetInk(u) != wetInk(me)) { best = vec3(0.7, 0.0, 0.0); break; }
    if (k > 1.0 / 900.0 && me.a > 0.5 && u.a > 0.5 && abs(u.b - me.b) > 0.002) { float a = lumOf(u) - lumOf(me), way = max(u.b, me.b); best = way > 0.498 && way < 0.506 && min(u.b, me.b) < 0.002 ? vec3(0.8, me.b < 0.002 ? vec2(d) : vec2(0.0)) : vec3(0.55, a > 0.1 || (a > -0.1 && u.b < me.b) ? vec2(d) : vec2(0.0)); break; } }      // полотно дороги (render.js TERRAIN_FS uScan) — кромкой
  return alien && best.x < 2.0 ? vec3(-1.0, 0.0, 0.0) : best;
}
// стоит ли рядом вещь ближе этой поверхности: у её края всё дальнее молчит, и вещь видна в своей тишине, а не тонет в россыпи за ней. Уклон ровной земли под ногами — не вещь
bool hushed(ivec2 p, float k, vec2 g) {
  float most = 0.06 * k + 8.5 * 2.0 * uTan.y / (uRes.y * 21.0);
  for (int i = 0; i < 8; i++) { ivec2 d = ivec2((i & 1) * (1 - (i & 2)), (1 - (i & 1)) * (1 - (i & 2))) * (i < 4 ? 6 : 3); if (nearK(p + d) - k - dot(g, vec2(d)) > most) return true; }
  return false;
}
// чистая ли гладь вокруг: у рёбер она молчит, и ребро стоит в тишине. g — уклон единицы на даль, на точку кадра
bool plain(ivec2 p, float k, vec2 g, vec4 me) {
  for (int i = 0; i < 8; i++) { ivec2 d = (i < 4 ? 4 : 8) * ivec2((i & 1) * (1 - (i & 2)), (1 - (i & 1)) * (1 - (i & 2))), q = clamp(p + d, ivec2(0), ivec2(uRes) - 1); vec4 s = texelFetch(uScene, q, 0);
    if (abs(nearK(q) - k - dot(g, vec2(d))) > 0.02 * k || (me.a > 0.5 && s.a > 0.5 && abs(s.b - me.b) > 0.002)) return false; }
  return true;
}
float pxOf(vec3 P, vec3 d, vec2 px) { return length(toPx((P + d - uEye) * uRot) - px); }                 // сколько точек кадра в шаге d
float stepOf(float per, float want) { return exp2(ceil(log2(want / max(per, 1e-5)))); }                 // шаг строк и столбцов: степень двойки, на экране — от want до двух
void main() {
  ivec2 id = ivec2(gl_FragCoord.xy); uvec4 s = texelFetch(uOld, id, 0); bool anew = uBeat.w > 0.5; int me = id.y * ${GRAIN.W} + id.x; float span = spanOf(me);
  if (id.x + id.y == 0) {                                              // резкость: на что смотрит середина кадра; глаз наводится не сразу
    float a = 0.0, m = 0.0; for (int i = 0; i < 25; i++) { vec2 q = vec2(i % 5, i / 5) * 0.5 - 1.0; float g = 1.3 - 0.5 * length(q), k = max(nearK(ivec2(uRes * (0.5 + q * vec2(0.085, 0.15)))), 0.0004); a += g * k * k * k; m += g * k * k; }      // ближнее тянет сильнее: стоит перед глазами человек — глаз на нём, а не на горизонте
    float f = clamp(m / a, 16.0, 800.0), was = uintBitsToFloat(s.x);
    o = uvec4(floatBitsToUint(anew || !(was > 1.0) ? f : was + (f - was) * (1.0 - exp(-uBeat.x * 2.4))), 0u, 0u, 0u); return;
  }
  vec3 w = uintBitsToFloat(s.xyz); float life = anew ? 0.0 : float(s.w & 65535u) / 256.0;
  if (life > 0.0) {
    vec3 v = (w - uEye) * uRot;
    if (v.z < 1.5 || any(greaterThan(abs(v.xy), v.z * uTan * 1.04))) life = 0.0;             // за спиной и за краем кадра — забыта
    else {
      ivec2 p = ivec2(toPx(v)); float k = 1.0 / v.z, lo = k * 0.97 - 0.00002, up = k * 1.03 + 0.00002; bool on = false;                       // цела ли поверхность под ней — у точки кадра и у четырёх соседних: ребро стоит на самом краю вещи, и от вздоха головы точка не должна гаснуть
      for (int i = 0; i < 5 && !on; i++) { float q = nearK(p + ivec2(int(i == 1) - int(i == 2), int(i == 3) - int(i == 4))); on = q > lo && q < up; } on = on && gone(v.z, 0.0) >= 0.5;
      life = on ? life - uBeat.x : min(life, 0.9) - uBeat.x * 1.3;                             // заслонило или вещь ушла — гаснет, а не пропадает
    }
  }
  if (life > 0.0) { o = uvec4(s.xyz, (s.w & 0xFFFF0000u) | uint(life * 256.0)); return; }
  o = uvec4(0u); if (float(me) > uAge.z) return; float look = max(uintBitsToFloat(texelFetch(uOld, ivec2(0), 0).x), 16.0);     // на какой дали резкость
  // новое место. Гореть ему или нет — решает не случай, а само место: у узла строки и у кусочка ребра свой постоянный жребий против того, как тут хочется точек (lit). Поэтому, сколько ни стой, лист один и тот же.
  // Случай только водит по экрану. Ищут не все свободные разом — иначе одно пустое место занимали бы втроём, — а квадратами по восемь ячеек: видеокарта считает соседей вместе, и квадрат, где не ищут, ей ничего не стоит
  if (!anew && hi(ivec3(id >> 3, int(uBeat.y) + 101)) > uBeat.z) return; S = uint(me) * 1973u + uint(uBeat.y) * 9277u + 26699u; rnd(); rnd();
  for (int c = 0; c < (anew ? 4 : 7); c++) {
    vec2 px = floor(2.0 + vec2(rnd(), rnd()) * (uRes - 4.0)) + 0.5; float power = rnd(); ivec2 p = ivec2(px); float k = nearK(p); if (k == 0.0) continue;                  // небо, звёзды, луна: лазеру не обо что удариться
    if (uEaten < 5.0 && gone(1.0 / k, 0.0) <= 0.0) continue;           // здесь мир ещё цел
    vec4 sc = texelFetch(uScene, p, 0); if (warmInk(sc) || kept(sc)) continue;
    vec2 nd = px / uRes * 2.0 - 1.0, g; vec3 N, rib = edgeAt(p, k, sc, nd, g, N); if (rib.x < 0.0) continue;
    if (rib.y != 0.0 || rib.z != 0.0) { p += ivec2(rib.yz); px += rib.yz; k = nearK(p); if (k == 0.0) continue; sc = texelFetch(uScene, p, 0); if (warmInk(sc) || kept(sc)) continue; nd = px / uRes * 2.0 - 1.0; g = vec2(0.0); }      // точка встаёт ровно на ребро
    if (hushed(p, k, g)) continue;
    float z = 1.0 / k, foot = z * 2.0 * uTan.y / uRes.y, far = length(nd), ok = gone(z, 0.0), e, part, room; vec3 P = uEye + rayOf(px) * z; ivec3 node;
    float lum = 0.2 * (lumOf(sc) + lumOf(texelFetch(uScene, p + ivec2(3, 1), 0)) + lumOf(texelFetch(uScene, p + ivec2(-3, -1), 0)) + lumOf(texelFetch(uScene, p + ivec2(1, -3), 0)) + lumOf(texelFetch(uScene, p + ivec2(-1, 3), 0)));
    if (rib.x > 0.0) {
      // РЕБРО: край вещи отвечает всегда, каким бы чёрным она ни была; угол и уступ — чаще, чем шов
      float fine = aliveInk(sc) ? 0.5 : 1.0, oct = floor(log2(foot * 8.0 * fine)), cell = exp2(oct) / (foot * fine); node = ivec3(floor(P / exp2(oct))) + int(oct) * 977;
      float clump = smoothstep(0.30, 0.66, vn3(P / exp2(floor(log2(max(z, 8.0) * 0.10))) + 31.0)), edge = clamp(rib.x - 2.0, 0.0, 1.0), lit = (rib.x > 1.5 ? 0.56 + 0.18 * edge + 0.28 * clump : mix(0.10, 0.50 + 0.30 * clump, rib.x)) * (1.0 - 0.25 * smoothstep(0.7, 1.3, far)); if (fine < 1.0) lit = max(lit, 0.72);
      if (fract(hi(node) + uAge.x * 0.02) > lit * ok * min(1.0, cell / 5.6)) continue; room = 4.0 * cell * fine;
      float r = ${GRAIN.SOFT[0].toFixed(1)} * clamp((k - 1.0 / look) * uAge.y, 0.0, 1.0); part = max(3.8 * fine, 1.3 * r * fine) + 3.0 * fine * far * far;
      e = rib.x > 1.5 ? 0.24 + 0.18 * edge + (0.46 + 0.20 * edge) * pow(power, 2.0) * (0.45 + 0.75 * clump) : 0.12 + 0.16 * rib.x + (0.28 + 0.52 * rib.x) * pow(power, 2.2) * (0.42 + 0.80 * clump); e *= 0.82 + 0.18 * lum; if (fine < 1.0) e = max(e, 0.34 + 0.40 * power);
    } else {
      // ГЛАДЬ: строками. Точка стоит в узле, что держится за саму поверхность: на стене строки идут ровно, по высоте, и сходятся к её краю; на земле — кольцами от стоянок сканера
      bool wet = wetInk(sc), life1 = aliveInk(sc); if (!plain(p, k, g, sc)) continue;
      vec3 M = normalize(uRot * N), X; float row; bool floor1 = abs(M.y) > 0.72;
      if (floor1) {
        vec2 c0 = floor(P.xz / ${GRAIN.STAND.toFixed(1)} - 0.5), C0 = c0, at = vec2(0.0); float best = 1e9;
        for (int i = 0; i < 4; i++) { vec2 c1 = c0 + vec2(i & 1, i >> 1), q = (c1 + 0.5 + 0.56 * (vec2(hi(ivec3(ivec2(c1), 61)), hi(ivec3(ivec2(c1), 67))) - 0.5)) * ${GRAIN.STAND.toFixed(1)}; float d = dot(P.xz - q, P.xz - q); if (d < best) { best = d; at = q; C0 = c1; } }
        vec2 d = P.xz - at; float r = max(length(d), 0.5); vec2 u = d / r, sl = -M.xz / M.y; vec3 U = vec3(u.x, dot(sl, u), u.y), V = vec3(-u.y, dot(sl, vec2(-u.y, u.x)), u.x);
        float pu = pxOf(P, U, px), pv = pxOf(P, V, px), sr = stepOf(pu, 6.5), st = stepOf(pv, 6.5), rn = max(1.0, floor(r / sr + 0.5)), n = clamp(exp2(floor(log2(6.2832 * rn * sr / st) + 0.5)), 8.0, 4096.0), m = floor(atan(u.y, u.x) / 6.2832 * n + 0.5); room = sr * pu * 6.2832 * rn * sr / n * pv;
        node = ivec3(int(C0.x) * 4099 + int(rn * sr * 8.0), int(mod(m, n) * (4096.0 / n)), int(C0.y) * 131 + 7); row = hi(ivec3(node.x, 3, node.z)); float az = (m + 0.30 * (hi(node + 23) - 0.5)) / n * 6.2832; rn = (rn + 0.16 * (hi(node + 11) - 0.5)) * sr;
        vec2 q = at + rn * vec2(cos(az), sin(az)); X = vec3(q.x, P.y + dot(sl, q - P.xz), q.y);
      } else {
        bool side = abs(M.z) > abs(M.x); vec3 U = side ? vec3(1.0, 0.0, -M.x / M.z) : vec3(-M.z / M.x, 0.0, 1.0), V = side ? vec3(0.0, 1.0, -M.y / M.z) : vec3(-M.y / M.x, 1.0, 0.0); float a = side ? P.x : P.z;
        float pu = pxOf(P, U, px), pv = pxOf(P, V, px), su = stepOf(pu, 5.5), sv = stepOf(pv, 6.5), m = floor(a / su + 0.5), j = floor(P.y / sv + 0.5); room = su * pu * sv * pv;
        node = ivec3(int(m * su * 16.0), int(j * sv * 16.0), side ? 41 : 43); row = hi(ivec3(node.y, 3, 9)); X = P + U * ((m + 0.30 * (hi(node + 23) - 0.5)) * su - a) + V * ((j + 0.16 * (hi(node + 11) - 0.5)) * sv - P.y);
      }
      vec3 u = vec3(0.8 * P.x + 0.6 * P.z, 1.4 * P.y + 0.3 * P.x, 0.8 * P.z - 0.6 * P.x) / 58.0; float patchy = smoothstep(0.34, 0.64, 0.60 * vn3(u) + 0.28 * vn3(u * 2.3 + 9.0) + 0.12 * vn3(u * 5.3 + 23.0));   // отвечает не всё: пятнами, что стоят в мире, — между ними тьма
      float near1 = M.y < -0.72 ? (1.0 - smoothstep(35.0, 150.0, z)) * (1.0 - 0.75 * lum) : 0.0, lit = wet ? 0.012 : (0.10 + 0.14 * near1 + 0.60 * lum) * (0.10 + 0.90 * patchy) * (0.35 + 1.1 * row) * (1.0 - 0.35 * smoothstep(0.55, 1.25, far)); if (floor1) lit *= 1.25 - 0.45 * smoothstep(40.0, 200.0, z); if (life1) lit = max(lit, 0.45);      // под ногами — чаще и ярче, тёмная земля — особенно: ближнее видно лучше всего
      if (fract(hi(node) + uAge.x * 0.02) > lit * ok) continue;
      vec3 v = (X - uEye) * uRot; if (v.z < 1.2) continue; vec2 q = toPx(v); float kq = 1.0 / v.z; if (distance(q, px) > 20.0 || abs(nearK(ivec2(q)) - kq) > 0.04 * kq) continue;
      P = X; part = max(3.6, 1.25 * ${GRAIN.SOFT[0].toFixed(1)} * clamp((k - 1.0 / look) * uAge.y, 0.0, 1.0)); e = wet ? 0.9 : (0.06 + (floor1 ? 0.26 : 0.36) * row * row + (floor1 ? 0.18 : 0.30) * pow(power, 5.0)) * (0.55 + 0.5 * lum) * (1.0 + 1.3 * near1); if (life1) e = max(e, 0.16 + 0.22 * power);
    }
    if (rnd() * uLuck.x * room > uLuck.y) continue;                     // room — сколько точек экрана у этого места: ближнее большое, в него случай попадает чаще
    { vec2 q = toPx((P - uEye) * uRot); if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, uRes))) continue; }
    if (!anew) {                                                      // занято? — по прошлому кадру: стоит ли точка ровно тут и сколько света точек вокруг
      vec3 u = (P - uEyeWas) * uRotWas; vec2 q = toPx(u) / uRes;
      if (u.z > 1.0 && all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) { float l = clamp(log2(part) - 0.5, 1.0, 4.0); if (texelFetch(uLight, ivec2(q * uRes), 0).a > 0.4 || textureLod(uLight, q, l).a > 0.5 * min(0.5, 4.0 / exp2(2.0 * l)) || (rib.x > 0.0 && textureLod(uLight, q, 4.0).a * 64.0 > (aliveInk(sc) ? 40.0 : rib.x > 1.5 ? 10.0 : 2.5 + 5.0 * rib.x))) continue; }
    }
    uint word = (uint(clamp(lum, 0.0, 1.0) * 63.0) << 16u) | (aliveInk(sc) ? 1u << 22u : 0u) | (rib.x > 0.0 ? 1u << 23u : 0u) | (uint(clamp(e, 0.0, 1.0) * 255.0) << 24u);
    o = uvec4(floatBitsToUint(P), word | uint((anew ? span * (0.08 + 0.92 * rnd()) : span) * 256.0)); return;
  }
}`;

// ── ГДЕ ПРЕЖНЯЯ ПЕЧАТЬ ЕЩЁ НУЖНА ── точка этой картинки — клетка кадра: 1 — в ней не всё рассыпалось. Пока мир рассыпается, кадр печатается двумя руками; прежняя — только тут
const NEED_FS = HEAD + GLASS + `
out vec4 o;
void main() {
  const vec2 N = vec2(${GRAIN.NEED.toFixed(1)}); vec2 a = floor(gl_FragCoord.xy) * uRes / N, s = uRes / N / 4.0; float on = 0.0;
  for (int i = 0; i < 16; i++) { ivec2 p = ivec2(a + s * (vec2(i & 3, i >> 2) + 0.5)); float k = nearK(p); if (uEaten - turnOf(k > 0.0 ? 1.0 / k : 1e6) < 0.12) { on = 1.0; break; } }
  o = vec4(on, 0.0, 0.0, 1.0);
}`;

// ── ОГОНЬ ── что горит, то и светит: свеча — своей краской, киноварь — еле. Картинкой вчетверо меньше кадра: от огня здесь нужно одно сияние.
const HOT_FS = HEAD + GLASS + `
uniform float uGlow; out vec4 o;
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec4 s = texelFetch(uScene, min(b + ivec2(1 + 2 * (i & 1), 2 * (i >> 1)), ivec2(uRes) - 1), 0); if (warmInk(s) && !kept(s)) c += s.g > 0.7 ? vec3(0.04, 0.005, 0.005) : vec3(0.24, 0.145, 0.055); }
  if (uFireZ < 1e8 && nearK(b + ivec2(2, 4)) == 0.0 && rimFire(nearK(b + ivec2(2, 0)), vec2(b) + 2.0)) c += vec3(0.2, 0.11, 0.04);
  o = vec4(c * uGlow, 1.0);
}`;

// ── ТОЧКА ── кружок: в резкости — зерно с раскалённой серединой, вне её — блюдце, тем бледнее, чем шире. Стекло дешёвое: к краю кадра точка тянется от середины, снаружи у неё голубая кайма, внутри —
// жёлтая и красная; на ходу — ещё и смаз. Рисуется полоской вдоль своей длины: квадрат у края кадра был бы втрое больше её самой
const DOT_VS = HEAD + `
uniform usampler2D uPts; uniform int uWide; uniform vec4 uLens;       // мера точки, сила размытия, часы, доля шага, за которую точка смазывается
uniform vec3 uHush;                                                  // шов между зонами: мир собирается — точки притихли, и по ним, вверх и вниз, ходит луч: ищет, что теперь где; вспышка, когда веко поднялось; куда луч смотрит
uniform int uLightN, uRingN; uniform vec4 uLights[8]; uniform float uLightK[8];   // ближние огни, в осях мира: у них точка ярче и желтее
uniform vec4 uRing[4]; uniform float uRingY[4]; uniform vec4 uHome[2];  // кольца от шагов: x, z, докуда добежало, сила; земля под шагом. Целые формы: x, z, охват — у них кольцо гаснет, и за ними его нет
out vec2 vU; flat out vec4 vInk; flat out vec3 vForm, vTint;          // место вдоль и поперёк; свет, кружок ли, счёт; полдлины, сдвиг красок, единица на квадрат радиуса; краска
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vU = vec2(0.0); vInk = vec4(0.0); vForm = vTint = vec3(0.0);
  int i = gl_InstanceID; if (i == 0) return;
  uvec4 s = texelFetch(uPts, ivec2(i % uWide, i / uWide), 0); float life = float(s.w & 65535u) / 256.0; if (life <= 0.0) return;
  vec3 w = uintBitsToFloat(s.xyz), v = (w - uEye) * uRot; if (v.z < 1.2) return;
  float a = hi(ivec3(i, 2, 0)), b = hi(ivec3(i, 3, 0)), span = spanOf(i), U = uLens.x; bool rib = ((s.w >> 23u) & 1u) == 1u, fine = ((s.w >> 22u) & 1u) == 1u;
  float e = float(s.w >> 24u) / 255.0, on = smoothstep(0.0, 0.9, life) * smoothstep(0.0, 0.22, span - life) * (0.72 + 0.28 * sin(uLens.z * (0.35 + 0.9 * a) + b * 6.2832)) * gone(v.z, 0.0);
  float f = uintBitsToFloat(texelFetch(uPts, ivec2(0), 0).x), k = 1.0 / v.z, off = k - 1.0 / f, coc = min(uLens.y * abs(off), off > 0.0 ? ${GRAIN.SOFT[0].toFixed(1)} * U : ${GRAIN.SOFT[1].toFixed(1)} * U) * (rib ? 0.72 : 1.0) * mix(0.35, 1.0, smoothstep(12.0, 55.0, v.z)) * (fine ? 0.6 : 1.0);
  float hit = 0.0; for (int j = 0; j < uRingN; j++) { vec2 c = uRing[j].xy, g = w.xz - c; float x = (uRing[j].z - length(vec3(g.x, 0.8 * (w.y - uRingY[j]), g.y))) / (4.0 + 0.09 * uRing[j].z), one = uRing[j].w * (x < 0.0 ? exp(-9.0 * x * x) : exp(-1.2 * x));      // фронт резкий, хвост тянется: точка вспыхнула и гаснет
    for (int n = 0; n < 2; n++) if (uHome[n].w > 0.5) { vec2 m = uHome[n].xy - c; one *= smoothstep(0.5 * uHome[n].z, 1.6 * uHome[n].z, length(g * clamp(dot(m, g) / max(dot(g, g), 1e-3), 0.0, 1.0) - m)); } hit += one; }
  float r0 = U * (fine ? 0.62 + 0.45 * e : 0.78 + 0.30 * b * b + 0.80 * e) * (1.0 + 0.32 * min(hit, 1.0)), r = sqrt(r0 * r0 + coc * coc); vec2 px = toPx(v), nd = px / uRes * 2.0 - 1.0, from = px - 0.5 * uRes; float far = length(nd); vec2 out1 = from / max(length(from), 1.0);
  vec3 q = (w - uEyeWas) * uRotWas; vec2 run = q.z > 1.2 ? (px - toPx(q)) * uLens.w : vec2(0.0); run *= min(1.0, 9.0 * U / max(length(run), 1e-3)); if (dot(run, out1) < 0.0) run = -run;
  float s1 = U * (0.30 + (rib ? 3.5 : 4.2) * far * far); vec2 ax = out1 * (r * 1.2 * far * far + 1.5 * s1) + run; float l = length(ax); ax /= max(l, 1e-4);       // стекло разводит краски: к краю кадра каждая точка — маленький спектр, красным к середине, синим наружу; длиной и краской — с картинки автора. Вытянута она вместе с ним: иначе спектр рассыпается на три пятна
  float disc = smoothstep(1.5, 2.6, r / r0), sh = s1 * dot(out1, ax); vForm = vec3(0.5 * l, sh, 1.0 / (r * r)); vInk = vec4(e * on * pow(r0 / r, off > 0.0 ? 0.62 : 1.2) * r0 / (r0 + 0.38 * l) * 5.0, disc, rib ? 0.5 : 1.0, 0.0);
  float hot = 0.0; for (int j = 0; j < uLightN; j++) { vec3 u = uLights[j].xyz - w; float g = max(0.0, 1.0 - dot(u, u) / max(uLights[j].w * uLights[j].w, 1.0)); hot += uLightK[j] * g * g; } hot = clamp(hot, 0.0, 1.0);
  vInk.x *= (fine ? 1.9 : 1.0) * (1.0 + 0.7 * hot) * (1.0 - 0.58 * uHush.x + uHush.x * 2.6 * exp(-pow(((w.y - uEye.y) / max(length(w.xz - uEye.xz), 1.0) - uHush.z) * 7.0, 2.0))) * (1.0 + uHush.y) * (1.0 + 3.4 * min(hit, 1.2)); vTint = mix(mix(vec3(0.13, 0.82, 0.76), vec3(0.28, 1.06, 0.58), clamp(0.5 * e + 0.9 * (b - 0.35), 0.0, 1.0)), vec3(0.88, 1.06, 0.46), 0.8 * hot); vTint = mix(vTint, vec3(0.94, 0.96, 0.66), smoothstep(0.25, 0.85, far) * (0.20 + 0.65 * e));
  float wide = max(r * mix(sqrt(max(log(vInk.x * 50.0), 0.2) / 1.5), 1.36, disc), 1.2) + 0.5;                     // край полоски — там, где свету осталось меньше ступени: у тусклой точки он ближе
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vU = c * vec2(0.5 * l + abs(sh) + wide, wide);
  gl_Position = vec4((px + ax * vU.x + vec2(-ax.y, ax.x) * vU.y) / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;
const DOT_FS = `#version 300 es
precision highp float;
in vec2 vU; flat in vec4 vInk; flat in vec3 vForm, vTint; out vec4 o;
void main() {
  vec3 d = max(abs(vec3(vU.x + vForm.y, vU.x, vU.x - vForm.y)) - vForm.x, 0.0), x = (d * d + vU.y * vU.y) * vForm.z, g = exp(-1.5 * x);      // три пятна — красное, зелёное, синее — вдоль одной черты
  if (vInk.y > 0.01) { vec3 q = sqrt(x); g = mix(g, smoothstep(1.35, 0.62, q) * (0.78 + 0.22 * x), vInk.y); }
  vec3 c = g * vInk.x; c *= vTint + vec3(1.15, 0.70, 0.34) * smoothstep(0.7, 2.6, c.y); c *= 1.0 + 0.6 * c; o = vec4(c / (1.0 + c), dot(vU, vU) < 2.6 ? vInk.z : 0.0);   // середина яркой — жёлто-белая. a — счёт точек (по восьми клеткам кадра на каждую, на ребре — вполовину): по нему сканер знает, где занято
}`;

// ── ДОЖДЬ ── сканер видит ложные точки прямо в воздухе: луч отскочил от капли. Падают они втрое медленнее настоящих — как дождь оттиска (rainfall.js DROPS.COPY), и видна такая точка недолго: следующий луч прошёл мимо.
// Место — в мире: окно ходит за глазом. Под крышей их нет — по той же карте крыш, что у дождя
const AIR_VS = HEAD + GLASS + `
uniform vec4 uLens; uniform vec3 uAir;                                // мера точки, сила размытия, часы, 0 — «меньше движения»; сила дождя; где сцена стоит в мире
uniform highp sampler2D uRoof; uniform mat4 uRoofMat; uniform vec3 uRoofY;
out vec2 vU; flat out vec4 vInk; flat out vec3 vForm, vTint;
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vU = vec2(0.0); vInk = vec4(0.0); vForm = vTint = vec3(0.0);
  int i = gl_InstanceID; float a = hi(ivec3(i, 11, 0)), b = hi(ivec3(i, 12, 0)), c = hi(ivec3(i, 13, 0)), d = hi(ivec3(i, 14, 0)); if (d >= uAir.x) return;
  const float R = ${GRAIN.RAIN.R.toFixed(1)}, H = ${GRAIN.RAIN.H.toFixed(1)}; float t = uLens.z * uLens.w, life = 2.2 + 2.0 * c, q = t / life + b * 17.0, n = floor(q), f = q - n; int m = int(mod(n, 4096.0));
  vec3 w = vec3(hi(ivec3(i, m, 15)), hi(ivec3(i, m, 16)), hi(ivec3(i, m, 17))) * vec3(2.0 * R, H, 2.0 * R); w.xz = uEye.xz + mod(w.xz - uEye.xz + R, 2.0 * R) - R; w.y = uEye.y - 0.34 * H + w.y - ${GRAIN.RAIN.FALL.toFixed(1)} * f * life;
  if (uRoofY.z > 0.5) { vec2 s = (uRoofMat * vec4(w.x - uAir.y, 0.0, w.z - uAir.z, 1.0)).xy; if (all(greaterThan(s, vec2(0.0))) && all(lessThan(s, vec2(1.0))) && uRoofY.x - textureLod(uRoof, s, 0.0).r * uRoofY.y > w.y) return; }
  vec3 v = (w - uEye) * uRot; if (v.z < 7.0 || any(greaterThan(abs(v.xy), v.z * uTan))) return; vec2 px = toPx(v); float k = 1.0 / v.z; if (nearK(ivec2(px)) > k) return;
  float U = uLens.x, r = U * (0.62 + 0.55 * a * a) + min(0.25 * uLens.y * max(0.0, k - 0.02), 3.0 * U), far = length(px / uRes * 2.0 - 1.0); vec2 from = px - 0.5 * uRes, ax = from / max(length(from), 1.0); float l = U * (0.6 + 3.2 * far * far), wide = r * 1.75 + 1.0;
  vForm = vec3(0.5 * l, U * (0.3 + 3.4 * far * far), 1.0 / (r * r)); vInk = vec4((0.55 + 1.3 * a * a * a) * smoothstep(0.0, 0.16, f) * smoothstep(1.0, 0.45, f) * smoothstep(R, 0.55 * R, length(w.xz - uEye.xz)) * 2.3 * U / r, 0.0, 0.0, 0.0); vTint = mix(vec3(0.34, 0.78, 0.95), vec3(0.62, 1.0, 0.86), c);
  vec2 q2 = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vU = q2 * vec2(0.5 * l + vForm.y + wide, wide); gl_Position = vec4((px + ax * vU.x + vec2(-ax.y, ax.x) * vU.y) / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;

// ── СИЯНИЕ У ВЕЩИ, ГДЕ КОНЧАЕТСЯ НИТЬ ── тёплое, зеленоватое: издали видно, куда она ведёт
const HALO_VS = HEAD + GLASS + `
layout(location=0) in vec4 aK; layout(location=1) in vec4 aC; uniform vec4 uNit; flat out vec3 vAt, vC; flat out float vR; flat out vec3 vRay[7];    // место и своё зерно; краска и радиус (с минусом — без лучей: окно и лампа светят ровно). Лучи у огня — семь прямых сквозь него: сила; у каждой — куда и на сколько, и длина её медленно дышит
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vAt = vC = vec3(0.0); vR = 0.0; for (int i = 0; i < 7; i++) vRay[i] = vec3(0.0); vec3 v = (aK.xyz - uEye) * uRot; if (v.z < 8.0 || aC.r <= 0.0) return;
  float R = abs(aC.w), far = length(aK.xz - uEye.xz), px = uRes.y * 0.5 / uTan.y / v.z, r = clamp(R * px, 5.0, uRes.y * 0.24); vec2 p = toPx(v); if (any(greaterThan(abs(v.xy / v.z / uTan), vec2(1.0)))) return;
  float open = 0.0; for (int i = 0; i < 5; i++) { ivec2 q = ivec2(p + r * 0.3 * vec2(float(i == 1) - float(i == 2), float(i == 3) - float(i == 4))); if (nearK(q) < 1.15 / v.z) open += 0.2; }
  vAt = vec3(p, r); vC = aC.rgb * uNit.x * smoothstep(0.6 * R, 2.4 * R, far) * mix(0.10, 1.0, exp(-far / 900.0)) * (0.3 + 0.7 * open) * (0.88 + 0.12 * sin(uNit.y * 0.7 + aK.w * 6.2832));
  vR = aC.w > 0.0 ? uNit.w * length(vC) * 4.0 : 0.0; for (int i = 0; i < 7; i++) { float j = float(i), a = (j + 0.35 * sin(j * 2.4 + aK.w * 40.0)) * 0.4488; vRay[i] = vec3(cos(a), sin(a), 1.0 / (r * (0.55 + 0.4 * sin(j * 1.9 + uNit.y * 0.5 + aK.w * 20.0)))); }
  gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = min(2.0 * r, 260.0);
}`;
const HALO_FS = `#version 300 es
precision highp float;
flat in vec3 vAt, vC; flat in float vR; flat in vec3 vRay[7]; out vec4 o;
void main() {
  vec2 q = gl_FragCoord.xy - vAt.xy; float x = length(q) / vAt.z; if (x > 1.0) discard; float g = (1.0 - x) * (1.0 - x); vec3 c = vC * (g * g + 0.12 * g);
  if (vR > 0.004) for (int n = int(floor(mod(atan(q.y, q.x + 1e-4), 3.14159) / 0.4488)), i = n; i < n + 2; i++) { vec3 a = vRay[i % 7]; float w = q.y * a.x - q.x * a.y, l = abs(dot(q, a.xy)) * a.z; if (l < 1.0 && abs(w) < 2.2) c += vec3(1.0, 0.72, 0.34) * vR * exp(-w * w * 1.4) * (1.0 - l) * (1.0 - l); }
  o = vec4(c, 0.0);
}`;

// ── НИТЬ ── отрезок мира лентой на стекле: толщина — точками кадра, места вдоль неё — настоящие (w — даль, интерполяция верная)
const NIT_VS = HEAD + `
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec4 aC; layout(location=3) in vec4 aD;   // оба конца; какой конец, сторона, высота над землёй, номер пути. Волокно веера: вбок и вверх от глаза, до странника (0) или после (1); 1 — волокно, 0 — сама нить
uniform vec3 uOpen;                                                  // насколько раскрылся веер; где на нити колено, доля; сила: пока одна нить раскрыта, прочие притихли
uniform vec4 uNit;                                                   // насколько встали из-под земли, часы, мера точки; сияниям — ещё и сила лучей
out float vZ, vU, vW; flat out vec2 vP, vN; flat out vec4 vL;            // даль, сколько от начала, насколько волокно отошло; точка и нормаль на стекле; длина, сила, номер пути, раскалены ли концы
const float CUT = 3.0;
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vZ = 1.0; vU = vW = 0.0; vP = vN = vec2(0.0); vL = vec4(0.0);
  bool own = aD.w < 0.5; float up = mix(-14.0, aC.z, uNit.x), from = 0.0; vec3 A = aA + vec3(0.0, up, 0.0), B = aB + vec3(0.0, up, 0.0); float whole = length(B - A);
  if (!own) { vec3 M = mix(A, B, uOpen.y), s = normalize(vec3(aA.z - aB.z, 0.0, aB.x - aA.x)); M += uOpen.x * (s * (dot(uEye - M, s) + aD.x) + vec3(0.0, uEye.y - M.y + aD.y, 0.0)); if (aD.z < 0.5) B = M; else { from = length(M - A); A = M; } }
  vec3 a = (A - uEye) * uRot, b = (B - uEye) * uRot; if (a.z < CUT && b.z < CUT) return;
  float t0 = a.z < CUT ? (CUT - a.z) / (b.z - a.z) : 0.0, t1 = b.z < CUT ? (CUT - a.z) / (b.z - a.z) : 1.0, t = aC.x < 0.5 ? t0 : t1; vec3 p0 = mix(a, b, t0), p1 = mix(a, b, t1), p = aC.x < 0.5 ? p0 : p1;
  vec2 s0 = toPx(p0), s1 = toPx(p1), d = s1 - s0; float l = length(d); if (l < 0.5) return; d /= l; vec2 n = vec2(-d.y, d.x), at = (aC.x < 0.5 ? s0 - d * 4.0 : s1 + d * 4.0) + n * aC.y * (own ? 9.0 : 6.5) * uNit.z;
  vec2 g = B.xz - A.xz, e = uEye.xz - A.xz; float len = length(B - A), near = length(e - g * clamp(dot(e, g) / dot(g, g), 0.0, 1.0));
  vZ = p.z; vU = from + t * len; vW = own ? 1.0 : uOpen.x; vP = s0; vN = n; vL = vec4(whole, uOpen.z * mix(0.07, 1.0, smoothstep(${GRAIN.REACH[1].toFixed(1)}, ${GRAIN.REACH[0].toFixed(1)}, near)), aC.w, own ? 1.0 : 0.0);
  gl_Position = vec4((at / uRes * 2.0 - 1.0) * p.z, 0.0, p.z);
}`;
const NIT_FS = HEAD + GLASS + `
in float vZ, vU, vW; flat in vec2 vP, vN; flat in vec4 vL; uniform vec4 uNit; out vec4 o;
float vn(float x, int s) { float i = floor(x), f = x - i; return mix(hi(ivec3(int(i), s, 7)), hi(ivec3(int(i) + 1, s, 7)), f * f * (3.0 - 2.0 * f)); }
void main() {
  float d = abs(dot(gl_FragCoord.xy - vP, vN)), px = uRes.y * 0.5 / uTan.y / vZ, U = uNit.z, r = clamp(0.24 * px, 0.62 * U, 2.3 * U) * mix(0.74, 1.0, vL.w), k = nearK(ivec2(gl_FragCoord.xy)), open = (k * vZ > 1.0 + 1.5 / vZ ? 0.22 : 1.0) * (aliveInk(texelFetch(uScene, ivec2(gl_FragCoord.xy), 0)) ? 0.25 : 1.0);                  // сквозь землю, стену и собеседника — слабее
  int way = int(vL.z + 0.5) * 8;
  // прогоны бегут к следующей вещи; шаг их растёт с далью (по октавам, одна входит в другую): вблизи не частят, вдали не рябят
  float ends = (exp(-vU / 110.0) + exp(-(vL.x - vU) / 110.0)) * mix(0.6, 1.0, vL.w), l = log2(max(vZ, 8.0)), i = floor(l), S = exp2(i) * 0.15, m = smoothstep(0.25, 0.75, l - i);
  float core = exp(-d * d / (r * r)), fade = max(0.0, 1.0 - d / ((vL.w > 0.5 ? 9.0 : 6.5) * U)), halo = exp(-d / (2.6 * r)) * fade * (2.0 - fade), run = 0.0, bead = 0.0, slow = mix(vn(vU / S * 0.22, way + 2), vn(vU / S * 0.11, way + 3), m); slow = vL.w > 0.5 ? 0.35 + 0.65 * slow : 0.05 + 1.05 * slow * slow;   // волокно горит кусками: где-то ярко, а где-то его почти нет
  // бусины: нить — тоже точки, только частые. Стоят на ней неподвижно, у каждой своя сила, каждой третьей нет; вдвое дальше — вдвое реже, и редкие — из тех же, что частые
  float du = max(length(vec2(dFdx(vU), dFdy(vU))), 1e-4);
  if (core > 0.004) { run = smoothstep(0.60, 0.92, mix(vn(vU / S - uNit.y * 1.1, way), vn(vU / S * 0.5 - uNit.y * 1.1, way + 1), m));
    float S1 = exp2(i) * 0.16, n = floor(vU / S1 + 0.5), h = hi(ivec3(int(n * S1 * 8.0 + 0.5), way, 5)); bead = exp(-pow((vU - n * S1) / (du * 2.1 * U), 2.0)) * pow(max(0.0, h - 0.34) * 1.5, 1.4) * (mod(n, 2.0) > 0.5 ? 1.0 - m : 1.0) * smoothstep(4.0, 9.0, S1 / du); }
  float e = vL.y * vW * mix(0.45 + 0.5 * hi(ivec3(way, 4, 0)), 1.0, vL.w) * open * uNit.x * (0.22 + 0.78 * exp(-vZ / 900.0)) * smoothstep(3.0, 16.0, vZ);
  vec3 c = vec3(0.82, 0.040, 0.18) * core * (0.32 + 0.80 * slow) + vec3(0.34, 0.010, 0.045) * halo * 0.32 * slow + vec3(1.0, 0.56, 0.48) * core * core * (0.6 * run + 1.1 * min(ends, 1.0)) + vec3(1.9, 1.55, 1.10) * core * bead * (1.0 + 0.7 * run) * (0.35 + 0.65 * min(slow * 1.6, 1.0));
  o = vec4(c * e, 0.0);
}`;

// ── ДЫМКА ── сияние от всего, что вправду ярко: дальние уменьшенные копии света, размытые, — картинкой вчетверо меньше кадра. Вдали от огня краска уходит из рыжей в зеленоватую. Хранится корнем: тёмному — больше ступеней
const HAZE_FS = HEAD + `
uniform sampler2D uLight, uHot; uniform vec2 uSize; out vec4 o;
vec3 soft(vec2 q, float l) { vec2 e = exp2(l) * 0.75 / uRes; return l > 5.0 ? 0.5 * (textureLod(uLight, q + e * vec2(0.6, 0.5), l).rgb + textureLod(uLight, q - e * vec2(0.6, 0.5), l).rgb) : 0.25 * (textureLod(uLight, q + e * vec2(1.0, 0.4), l).rgb + textureLod(uLight, q + e * vec2(-0.4, 1.0), l).rgb + textureLod(uLight, q - e * vec2(1.0, 0.4), l).rgb + textureLod(uLight, q - e * vec2(-0.4, 1.0), l).rgb); }
vec3 fire(vec2 q, float l) { vec2 e = exp2(l) * 0.7 / uRes; return 0.5 * (textureLod(uHot, q + e, l - 2.0).rgb + textureLod(uHot, q - e, l - 2.0).rgb); }
void main() { vec2 q = gl_FragCoord.xy / uSize;
  vec3 c = (max(soft(q, 4.0) * 0.85 + fire(q, 4.0) - 0.03, 0.0) * vec3(0.72, 0.85, 0.80) * 0.72 + max(soft(q, 5.6) * 0.85 + fire(q, 5.6) - 0.045, 0.0) * vec3(0.58, 0.95, 0.80) * 0.95) + 0.18 * (textureLod(uLight, q, 2.0).rgb + textureLod(uHot, q, 0.0).rgb); o = vec4(sqrt(min(c * 0.7, 1.0)), 1.0); }`;

// ── ЛИСТ ── тьма, чуть зелёная; поверхность еле тлеет тоном гравюры; там, где сияние, у вещи видны прямые линии рёбер; точки, нити и их ореол; к краям — темно. Ложится поверх прежней печати: a = 0 — она и видна (W, петух и то,
// что ещё не рассыпалось)
const LOOK_FS = HEAD + GLASS + `
uniform sampler2D uLight, uHaze, uNoise; uniform vec2 uLid;          // насколько закрыто веко; есть ли в кадре целые формы
out vec4 o;
float nz(ivec2 p) { return (texelFetch(uNoise, p & 63, 0).r * 255.0 + 0.5) / 256.0; }
float vn3(vec3 p) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f); const ivec2 e = ivec2(0, 1);
  return mix(mix(mix(hi(i), hi(i + e.yxx), f.x), mix(hi(i + e.xyx), hi(i + e.yyx), f.x), f.y), mix(mix(hi(i + e.xxy), hi(i + e.yxy), f.x), mix(hi(i + e.xyy), hi(i + e.yyy), f.x), f.y), f.z); }
vec4 sceneAt(ivec2 p) { return texelFetch(uScene, clamp(p, ivec2(0), ivec2(uRes) - 1), 0); }
// линия гравюры в точке: очерк, угол, смена грани
float lineAt(ivec2 p, float k, vec4 me) {
  float l = nearK(p - ivec2(1, 0)), r = nearK(p + ivec2(1, 0)), b = nearK(p - ivec2(0, 1)), t = nearK(p + ivec2(0, 1)), x = max(2.0 * k - l - r, 2.0 * k - b - t) / k; if (max(max(l, r), max(b, t)) > k * 1.12) return 0.0;
  float e = smoothstep(0.0012, 0.006, x); if (e > 0.99 || me.a < 0.5) return e; vec4 u = sceneAt(p + ivec2(1, 0)), v = sceneAt(p + ivec2(0, 1)); return (abs(u.b - me.b) > 0.002 && u.a > 0.5) || (abs(v.b - me.b) > 0.002 && v.a > 0.5) ? max(e, 0.6) : e;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec2 q = gl_FragCoord.xy / uRes, nd = q * 2.0 - 1.0; float dark = uLid.x > 0.0 ? smoothstep(-0.10, 0.0, abs(nd.y) - (1.0 - uLid.x) * (1.0 - 0.2 * nd.x * nd.x) * 1.10) : 0.0;
  if (dark >= 1.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }                                                    // веки — дугой оттиска, только край их не в резкости
  vec4 s = texelFetch(uScene, p, 0); float k = nearK(p), z = k > 0.0 ? 1.0 / k : 1e6, n = nz(p); bool sky = k == 0.0;
  if (uLid.y > 0.5 && !sky && kept(s)) {                                                                       // W и петух напечатаны, как всегда. Мира за ними больше нет: там, где он был светел, очерк лёг ночью — по тьме он кость
    o = vec4(0.0, 0.0, 0.0, dark); if (s.a < 0.5) return; for (int i = 0; i < 4; i++) { ivec2 c = clamp(p + ivec2((i & 1) * (1 - (i & 2)), (1 - (i & 1)) * (1 - (i & 2))), ivec2(0), ivec2(uRes) - 1); float kc = nearK(c); if (!(kc > 0.0 && kept(texelFetch(uScene, c, 0))) && gone(kc > 0.0 ? 1.0 / kc : 1e6, 0.0) > 0.5) { o = vec4((s.g > 0.7 && s.g < 0.9 && z > 200.0 ? vec3(194.0, 59.0, 43.0) : vec3(217.0, 207.0, 184.0)) / 255.0 * (1.0 - dark), 1.0); return; } }
    return;
  }
  bool warm = sky ? uFireZ < 1e8 && rimFire(nearK(p - ivec2(0, 1)), gl_FragCoord.xy) : warmInk(s); vec3 L = warm ? vec3(0.0) : texelFetch(uLight, p, 0).rgb, g = texture(uHaze, q).rgb, glow = g * g / 0.7;
  float t = 1.0, left = 0.0, line = 0.0;
  if (uEaten < 5.0) {                                                 // ГРАВЮРА РАССЫПАЕТСЯ: сперва тон, клочьями, потом линии — рвутся на зёрна; последнее зерно зеленеет искрой, и на его месте уже стоит точка
    float w = turnOf(z), d = uEaten - w; if (d < -0.26) t = 0.0; else if (d > 0.1) left = -1.0;           // ещё цел; рассыпался весь — рваный край считают только там, где он идёт
    else { float rag = 0.5; if (!sky) { vec3 P = (uEye + rayOf(gl_FragCoord.xy) * z) / exp2(floor(log2(max(z, 8.0) * 0.11))); rag = 0.62 * vn3(P) + 0.38 * vn3(P * 2.7 + 5.0); if (!warm) line = lineAt(p, k, s); }
      t = clamp((d + 0.15 + 0.2 * min(1.0, uEaten * 6.0) * (rag - 0.5)) / 0.15, 0.0, 1.0); float hold = line > 0.5 ? 0.45 + 0.55 * n : 0.02 + 0.70 * n; left = t < hold ? clamp((hold - t) / 0.16, 0.0, 1.0) : -1.0; }
    if (left >= 0.0 && warm) { o = vec4(0.0, 0.0, 0.0, dark); return; }                                       // огонь печатает прежняя рука, и краска его та же весь ход: сияние — вокруг
    if (t <= 0.0) { vec3 G = min(L + glow * 1.5, 1.0); float a = max(G.r, max(G.g, G.b)); o = vec4(G * (1.0 - dark), 1.0 - (1.0 - a) * (1.0 - dark)); return; }
    if (left >= 0.0) { float a = (1.0 - left) * 0.85; vec3 G = min(L + glow * 1.5, 1.0) + vec3(0.36, 1.0, 0.68) * a * (line > 0.5 ? 0.9 : lumOf(s)); o = vec4(G * (1.0 - dark), 1.0 - (1.0 - max(a, max(G.r, max(G.g, G.b)))) * (1.0 - dark)); return; }
  }
  float far = length(nd * vec2(1.0, 0.94)), tunnel = 1.0 - 0.93 * smoothstep(0.42, 1.32, far), lit = dot(glow, vec3(0.4, 0.5, 0.1)); vec3 c = vec3(0.007, 0.011, 0.014) * (0.35 + tunnel);
  if (!sky) { c += vec3(0.020, 0.044, 0.040) * (0.22 + 0.78 * lumOf(s)) * (0.35 + 0.65 * exp(-z / 900.0)) * (0.5 + n * n * 1.5) * tunnel; if (lit > 0.03) c += vec3(0.80, 0.95, 0.55) * lineAt(p, k, s) * 0.95 * min(lit - 0.02, 0.45) * tunnel; }      // дымом, а не ровной плиткой
  else c += vec3(0.008, 0.017, 0.017) * exp(-max(dot(vec3(uRot[0].y, uRot[1].y, uRot[2].y), vec3(nd * uTan, 1.0)), 0.0) * 7.0) * tunnel;
  c = 1.0 - exp(-1.2 * (c + glow * mix(0.3, 1.0, tunnel))); c = 1.0 - (1.0 - c) * (1.0 - L * mix(0.45, 1.0, tunnel)); c += (n - 0.5) / 255.0;
  if (warm) c = (!sky && s.g > 0.7 ? vec3(194.0, 59.0, 43.0) : vec3(226.0, 138.0, 58.0)) / 255.0;                          // тепло не рассыпается
  o = vec4(c * (1.0 - dark), 1.0);
}`;
export const GRAIN_SRC = { FULL_VS, SEED_FS, NEED_FS, HOT_FS, DOT_VS, DOT_FS, AIR_VS, HALO_VS, HALO_FS, NIT_VS, NIT_FS, HAZE_FS, LOOK_FS };   // проверке шейдеров

// ── РИСОВАЛЬЩИК ── заводится с первым кадром, где съели; до того его нет. program — сборщик программ рисовальщика (render.js)
export function makeGrain(gl, program) {
  const P = {}, SETS = [['seed', FULL_VS, SEED_FS], ['need', FULL_VS, NEED_FS], ['hot', FULL_VS, HOT_FS], ['dot', DOT_VS, DOT_FS], ['halo', HALO_VS, HALO_FS], ['nit', NIT_VS, NIT_FS], ['haze', FULL_VS, HAZE_FS], ['look', FULL_VS, LOOK_FS], ['air', AIR_VS, DOT_FS]];
  const next = () => { const q = SETS.find(([n]) => !P[n]); if (q) P[q[0]] = program(q[1], q[2]); else if (!geo) geo = shapes(); return !q && !!geo; };     // по одной за раз: кадр из-за них не встаёт. Отдаёт, все ли собраны
  let B = null, geo = null, last = null, frame = 0, hush = 0, wide = { i: -1, k: 0 }, pace = null, top = null, steps = [], nit = 0, lid = 0, lit = 0, ghost = false;
  const tex = (inner, w, h, format, type, min, mag) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const to = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  const close = () => { if (!B) return; for (const t of [...B.mem, B.light, B.hot, B.haze]) gl.deleteTexture(t); for (const f of [...B.memTo, B.lightTo, B.hotTo, B.hazeTo]) gl.deleteFramebuffer(f); B = null; last = null; };
  const open = (w, h) => {
    if (B && B.w === w && B.h === h) return; close(); const [mw, mh] = cellsOf(w, h), [hw, hh] = quarter(w, h), mem = [0, 1].map(() => tex(gl.RGBA32UI, mw, mh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, gl.NEAREST, gl.NEAREST)), many = (w, h) => { const t = tex(gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.generateMipmap(gl.TEXTURE_2D); return t; };
    const light = many(w, h), hot = many(hw, hh), haze = tex(gl.RGBA8, hw, hh, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, gl.LINEAR); B = { w, h, mw, mh, hw, hh, mem, memTo: mem.map(to), light, lightTo: to(light), hot, hotTo: to(hot), haze, hazeTo: to(haze), k: 0 };
  };
  // прежняя печать — только там, где мир ещё цел: крошечная картинка едет с видеокарты, не задерживая кадра, и отвечает через кадр-другой. Отдаёт рамки; null — печатать весь лист: ответа ещё нет или странник повернулся сильнее, чем он терпит
  let ask = null; const need = (use, rot, eye, fl, w, h, boxes) => {
    const N = GRAIN.NEED; if (!ask) { const t = tex(gl.RGBA8, N, N, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, gl.NEAREST), b = gl.createBuffer(); ask = { t, f: to(t), b, px: new Uint8Array(N * N * 4), sync: null, from: null, got: null, at: -9 }; }
    if (ask.sync && gl.getSyncParameter(ask.sync, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(ask.sync); ask.sync = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, ask.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, ask.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); ask.got = { ...ask.from, on: Uint8Array.from({ length: N * N }, (_, i) => ask.px[i * 4] >> 7) }; }
    if (!ask.sync && frame - ask.at > 2) { ask.at = frame; gl.bindFramebuffer(gl.FRAMEBUFFER, ask.f); gl.viewport(0, 0, N, N); use(P.need); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, ask.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, N * N * 4, gl.STREAM_READ); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); ask.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); ask.from = { rot, eye, w, h }; gl.flush(); }
    const q = ask.got; if (!q || q.w !== w || q.h !== h) return null; const turn = Math.acos(Math.min(1, rot[6] * q.rot[6] + rot[7] * q.rot[7] + rot[8] * q.rot[8])) + Math.hypot(rot[0] - q.rot[0], rot[1] - q.rot[1], rot[2] - q.rot[2]) * 0.5, went = Math.hypot(eye[0] - q.eye[0], eye[1] - q.eye[1], eye[2] - q.eye[2]);
    const pad = 1 + Math.ceil((turn + went / 26) * fl * N / Math.min(w, h)); if (pad > 5) return null; const on = boxes.length ? q.on.slice() : q.on; for (const [x0, y0, x1, y1] of boxes) for (let y = Math.max(0, Math.floor(y0 * N / h)); y < Math.min(N, y1 * N / h); y++) for (let x = Math.max(0, Math.floor(x0 * N / w)); x < Math.min(N, x1 * N / w); x++) on[y * N + x] = 1;
    return stripsOf(on, N, N, w, h, pad);
  };
  const lamps = new Float32Array(64), heat = new Float32Array(8), beam = new Uint8Array(8), lampAt = new Float32Array(32), rings = new Float32Array(16), ringsY = new Float32Array(4), homes = new Float32Array(8), lay = (data, sizes) => { const v = gl.createVertexArray(), b = gl.createBuffer(), all = sizes.reduce((a, q) => a + q, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); let at = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, at * 4); at += n; }); gl.bindVertexArray(null); return { v, b, n: data.length / all }; };
  const shapes = () => { const f = fans(); return { spans: f.spans, per: f.per, fan: lay(f.data, [3, 3, 4, 4]), nit: lay(strands(), [3, 3, 4, 4]), halo: lay(knots(), [4, 4]), lamp: lay(new Float32Array(64), [4, 4]) }; };
  return {
    warm: next,
    info: () => B && { w: B.w, h: B.h, cells: B.mw * B.mh, pace, bytes: bytesOf(B.w, B.h), rings: steps.length, frame },
    // F.grain: { k — насколько съел; calm — «меньше движения»; warm — какие из восьми ближних огней вправду горят: окно и луна не греют; nit 0…1 — видны ли нити; shut 0…1 — веко; step: [x, z, сколько секунд назад, сила] — последний шаг;
    // rain 0…1; ghost — стоит ли сгоревшее }; часы — шаг мира F.tick: на шве он идёт и поверх последнего кадра (main.js seamUnder), и точки живут, пока мир собирается.
    // T — { scene, depth, w, h, was(рамки | null, ход ли ещё идёт) — напечатать кадр, как он был бы, — весь или одними рамками, keep() — целые формы: [{ box: рамка в кадре, at: [x, y, z] — место в сцене, r }], roof(u) — карта крыш, если она есть }
    draw(F, T) {
      while (!next()); open(T.w, T.h);
      const { k, calm, warm = [], rain = 0, step = null } = F.grain, t = (F.tick || 0) / 60, W = F.world || [0, 0], w = T.w, h = T.h, st = stagesOf(k), eye = [F.eye[0] + W[0], F.eye[1], F.eye[2] + W[1]], rot = new Float32Array([...F.right, ...F.up, ...F.fwd]), U = Math.max(0.78, Math.sqrt(w * h / (960 * 540))), all = B.mw * B.mh;
      const shut = Math.max(F.grain.shut || 0, 0), fresh = !last || Math.hypot(eye[0] - last.eye[0], eye[2] - last.eye[2]) > GRAIN.JUMP || Math.abs(eye[1] - last.eye[1]) > GRAIN.JUMP, dt = fresh ? 0 : Math.max(0, Math.min(0.1, t - last.t)); if (fresh) last = { eye, rot, t };
      // веко сомкнулось — за ним мир уже другой: все точки ищут место заново. Поднимается — они вспыхивают и успокаиваются
      const anew = fresh || (shut >= 1 && lid < 1) || !!F.grain.ghost !== ghost; lit = shut >= 1 ? 1 : Math.max(0, lit - dt * 0.9); lid = shut; ghost = !!F.grain.ghost;
      // сколько точек по силам: кадры идут чаще — прибавляется, реже — убывает; лишние доживают своё
      { const { FAST, SLOW, LEAST, FIRST, UP, DOWN } = GRAIN.PACE; if (pace === null) pace = FIRST; if (dt > 0) pace = Math.max(LEAST, Math.min(1, pace + (dt > SLOW || (k < 1 && pace > FIRST) ? -DOWN : dt < FAST && (k >= 1 || pace < FIRST) ? UP : 0) * dt)); if (!top || pace >= top.k || t - top.t > GRAIN.LIFE[0] + GRAIN.LIFE[1] + 1 || t < top.t) top = { k: pace, t }; }
      const rows = Math.min(B.mh, Math.ceil(all * top.k / B.mw)), live = rows * B.mw;
      { const q = F.grain.nit ?? 1; nit = fresh ? q : nit + Math.max(-dt * 1.4, Math.min(dt * 1.4, q - nit)); }
      // веер: одна нить за раз — раскрывшаяся сперва закрывается, потом раскрывается другая
      { const [i, k1] = fanOf(geo.spans, eye, F.fwd), R = dt * GRAIN.FAN.RATE, open = F.grain.fan ?? 1; if (fresh || wide.k <= 0) wide = { i, k: fresh ? k1 * open : 0 }; wide.k += Math.max(-R * 1.6, Math.min(R, (i === wide.i ? k1 * open : 0) - wide.k)); }
      // шов: ткани у этой печати нет — точки притихают, пока за ними собирают другое место, и разгораются уже на нём; нити горят, как горели
      { const q = F.seam, torn = q ? (q[2] > 0.001 && q[2] < 1.999 ? 1 : Math.min(1, q[0])) : 0; hush += Math.max(-dt * 0.9, Math.min(dt * 2.5, torn - hush)); }
      // повернулся или идёт — новое место заселяется быстрее
      const turn = Math.acos(Math.min(1, rot[6] * last.rot[6] + rot[7] * last.rot[7] + rot[8] * last.rot[8])), rush = dt > 0 ? 1 + Math.min(2, (turn * 1.4 + Math.hypot(eye[0] - last.eye[0], eye[2] - last.eye[2]) / 90) / dt) : 1, keep = T.keep ? T.keep() : [];
      let nL = 0; for (let i = 0; i < 8; i++) { heat[i] = 0; if (warm[i] && F.lightK[i] > 0) { beam[nL] = warm[i] > 1; lampAt.set([F.lights[i * 4] + W[0], F.lights[i * 4 + 1], F.lights[i * 4 + 2] + W[1], F.lights[i * 4 + 3]], nL * 4); heat[nL++] = F.lightK[i]; } }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null);
      const at = (u, n, i, q) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); gl.uniform1i(u[n], i); };
      const use = p => { const u = p.u; gl.useProgram(p.p); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uTan, F.tanX, F.tanY); if (u.uRot) gl.uniformMatrix3fv(u.uRot, false, rot); if (u.uRotWas) gl.uniformMatrix3fv(u.uRotWas, false, last.rot); if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uEyeWas) gl.uniform3fv(u.uEyeWas, last.eye);
        gl.uniform1f(u.uNear, F.near); gl.uniform1f(u.uFar, F.far); gl.uniform1f(u.uEaten, st.eaten); if (u.uRim) { gl.uniform4fv(u.uRim, F.rim || [0, 0, 0, 0]); gl.uniform1f(u.uRimR, F.rim ? F.rimR : 0); gl.uniform1f(u.uFireZ, F.fireZ); } at(u, 'uScene', 4, T.scene); at(u, 'uDepth', 5, T.depth); if (F.noiseTex) at(u, 'uNoise', 6, F.noiseTex); return u; };
      const mips = q => { gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, q); gl.generateMipmap(gl.TEXTURE_2D); };
      // 1 · память: новые места
      { const a = B.k, b = 1 - a; gl.bindFramebuffer(gl.FRAMEBUFFER, B.memTo[b]); gl.viewport(0, 0, B.mw, B.mh); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, B.mw, rows); const u = use(P.seed); at(u, 'uOld', 12, B.mem[a]); at(u, 'uLight', 13, B.light);
        const seek = shut >= 1 ? 1 : Math.min(1, dt * GRAIN.SEEK * rush); gl.uniform4f(u.uBeat, dt, frame % 60000, seek, anew ? 1 : 0); gl.uniform2f(u.uLuck, all * pace * (anew ? 4 : 3.5 * seek) / (w * h), anew ? 0.5 : Math.max(0.15, Math.min(0.5, dt * 9))); gl.uniform3f(u.uAge, t % 3600, GRAIN.LENS * h / 540 / (GRAIN.SOFT[0] * U), Math.ceil(all * pace)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); B.k = b; if (dt > 0 || anew) frame++; }
      // 2 · свет: огонь — своей картинкой; точки, вещи, нити — сложением
      if (shut < 1) { gl.bindFramebuffer(gl.FRAMEBUFFER, B.hotTo); gl.viewport(0, 0, B.hw, B.hh); const u = use(P.hot); gl.uniform1f(u.uGlow, st.glow); gl.drawArrays(gl.TRIANGLES, 0, 3); mips(B.hot); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.lightTo); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      { const u = use(P.dot); at(u, 'uPts', 12, B.mem[B.k]); gl.uniform1i(u.uWide, B.mw); gl.uniform4f(u.uLens, U, GRAIN.LENS * h / 540, t % 3600, calm || !(dt > 0) ? 0 : Math.min(1, 0.011 / dt)); gl.uniform3f(u.uHush, hush, calm ? 0 : 1.1 * lit * lit, calm ? 9 : 0.16 + 0.5 * Math.sin(t * 1.9)); gl.uniform1i(u.uLightN, nL); gl.uniform4fv(u.uLights, lampAt); gl.uniform1fv(u.uLightK, heat);
        gl.uniform1i(u.uRingN, this.ring(t, step, eye, calm)); gl.uniform4fv(u.uRing, rings); gl.uniform1fv(u.uRingY, ringsY); homes.fill(0); keep.slice(0, 2).forEach((q, i) => homes.set([q.at[0] + W[0], q.at[2] + W[1], q.r, 1], i * 4)); gl.uniform4fv(u.uHome, homes); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, live); }
      if (rain > 0.004 && shut < 1) { const u = use(P.air); gl.uniform4f(u.uLens, U, GRAIN.LENS * h / 540, t % 3600, calm ? 0 : 1); gl.uniform3f(u.uAir, Math.cbrt(rain) * st.rise, W[0], W[1]);      // сколько капель — куб силы дождя (weather.js dropsOf): точкам хватит самой силы, иначе дождя не узнать
        gl.uniform3f(u.uRoofY, 0, 0, 0); if (T.roof) T.roof(u); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, GRAIN.RAIN.N); }
      if (shut < 1) {
        for (let i = 0; i < 8; i++) { const K = heat[i], L = lampAt; lamps.set([L[i * 4], L[i * 4 + 1], L[i * 4 + 2], i / 8, ...[0, 1, 2].map(c => (WICK[c] + (LAMP[c] - WICK[c]) * k * k) * K), LAMP[3] * L[i * 4 + 3] * (beam[i] ? 1 : -1)], i * 8); }
        if (nL) { const u = use(P.halo); gl.uniform4f(u.uNit, st.glow, calm ? 0 : t % 3600, U, st.beam); gl.bindBuffer(gl.ARRAY_BUFFER, geo.lamp.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lamps); gl.bindVertexArray(geo.lamp.v); gl.drawArrays(gl.POINTS, 0, nL); }
        const rise = st.rise * nit; if (rise > 0) {
          { const u = use(P.halo); gl.uniform4f(u.uNit, rise, calm ? 0 : t % 3600, U, 0); gl.bindVertexArray(geo.halo.v); gl.drawArrays(gl.POINTS, 0, geo.halo.n); }
          { const u = use(P.nit); gl.uniform4f(u.uNit, rise, calm ? 0 : t % 3600, U, 0); const k1 = wide.i >= 0 ? sm(0, 1, wide.k) : 0, i6 = k1 > 0 ? wide.i * 6 : 0, all = geo.nit.n, part = (a, n, dim) => { if (n > 0) { gl.uniform3f(u.uOpen, 0, 0.5, dim); gl.drawArrays(gl.TRIANGLES, a, n); } }; gl.bindVertexArray(geo.nit.v);
            if (k1 > 0) { part(0, i6, 1 - 0.6 * k1); part(i6, 6, 1); part(i6 + 6, all - i6 - 6, 1 - 0.6 * k1); } else part(0, all, 1);
            if (k1 > 0.002) { gl.uniform3f(u.uOpen, k1, kneeOf(geo.spans[wide.i], eye), 1); gl.bindVertexArray(geo.fan.v); gl.drawArrays(gl.TRIANGLES, wide.i * geo.per, geo.per); } }
        }
      }
      gl.bindVertexArray(null); gl.disable(gl.BLEND); mips(B.light);
      if (shut < 1) { gl.bindFramebuffer(gl.FRAMEBUFFER, B.hazeTo); gl.viewport(0, 0, B.hw, B.hh); const u = use(P.haze); at(u, 'uLight', 13, B.light); at(u, 'uHot', 14, B.hot); gl.uniform2f(u.uSize, B.hw, B.hh); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      // 3 · лист: под ним — прежняя печать: вся, пока мир рассыпается, а съел до конца — одни целые формы
      const eyelid = Math.max(shut, F.wake ? F.wake[0] : 0); if (shut < 1 && (k < 1 || keep.length)) T.was(k < 1 ? need(use, rot, eye, h / (2 * F.tanY), w, h, keep.map(q => q.box)) : boxesOf(keep.map(q => q.box)), k < 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      { const u = use(P.look); at(u, 'uLight', 13, B.light); at(u, 'uHaze', 12, B.haze); gl.uniform2f(u.uLid, eyelid, keep.length ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ZERO); last = { eye, rot, t };
    },
    // кольца от шагов: ведущий называет последний, прежние ещё бегут. Отдаёт, сколько их сейчас
    ring(t, step, eye, calm) {
      const { GAP, LIVE, FAR, FADE } = GRAIN.STEP; if (step && !calm) { const born = t - step[2]; if (!steps.length || born - steps[0].born > GAP) steps.unshift({ x: step[0], z: step[1], y: eye[1] - 21, born, k: step[3] ?? 1 }); }
      steps = steps.filter(q => t >= q.born && t - q.born < LIVE).slice(0, 4); steps.forEach((q, i) => { const a = (t - q.born) / LIVE; rings.set([q.x, q.z, FAR * (1 - (1 - a) * (1 - a)) , q.k * Math.pow(1 - a, FADE)], i * 4); ringsY[i] = q.y; }); return steps.length;
    },
    drop() { close(); steps = []; pace = null; if (ask) { gl.deleteTexture(ask.t); gl.deleteFramebuffer(ask.f); gl.deleteBuffer(ask.b); if (ask.sync) gl.deleteSync(ask.sync); ask = null; } },
  };
}
