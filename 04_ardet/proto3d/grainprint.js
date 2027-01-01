// ═══════════════════════════════════════
// МИР ГЛАЗАМИ ТОГО, КТО СЪЕЛ СПОРЫНЬЮ — проба вида: ?eat=0…1 (слово автора 31.12: «игрок может её съесть и ходить в мире с таким эффектом»; к словам — картинка; замысел —
// weave/SPORYNYA_2026-12-31.md). Мир гаснет, и от него остаются точки — там, где свет обо что-то ударился: так видит лазерный сканер. Краски здесь — с картинки автора: палитра мира снята
// намеренно, и только в этой печати.
//   ТОЧКИ стоят в мире, а не на стекле. Сканер стоит там же, где странник: ведёт луч рядами с ровным шагом по высоте, и ряды ложатся на землю дугами вокруг него, а на стены — строками. Куда
//     луч попал, там точка и осталась: идёшь — проходишь мимо неё. Живёт она несколько секунд, разгорается и гаснет своим сроком, и новая ставится там, где пусто. Стоянку сканер меняет, когда
//     странник отошёл (STAND): старые ряды дотлевают, новые ложатся вокруг него. Точка, которую заслонило, ещё полсекунды видна сквозь стену — и гаснет.
//     Вблизи и вдали точка расплывается в кружок, а к краю кадра вытягивается в маленький спектр — красным к середине, синим наружу, как у автора.
//   Память о точках — на видеокарте: картинка целых чисел, точка кадра — одна точка мира (место, срок, сила). Каждый кадр SEED_FS переписывает её с прошлой: кто дожил — остаётся,
//     кому пора — ищет новое место: случай тычет в экран, глубина говорит, что там, а гореть ли этому месту — решает его собственный постоянный жребий (ребро дороже глади, светлое дороже тёмного); занято — мимо.
//   НИТИ — пути идей (threads3.js): красный луч от вещи к вещи. Он тоже из точек — в неровных бусинах; по нему к следующей вещи бегут светлые прогоны; у вещи он раскалён; сквозь землю и стены виден слабее. Встал на нить и смотришь
//     вдоль неё — она раскрывается вокруг: восемь волокон расходятся, а вдали снова сходятся в одну точку. Отвернулся — закрылась.
//   ОГОНЬ остаётся огнём: свеча и киноварь — сплошным пятном, и вокруг свечи сияние. W напечатан, как всегда (форма keep).
//   ХОД — k, 0…1: сперва сияние у огней, потом из-под земли встают нити, потом мир рассыпается — от дальнего к ближнему, последней — земля под ногами. k = 0 — этой печати нет вовсе.
// Кадр: SEED (новые места) → HOT (огонь) + DOT + HALO + NIT — в картинку света, сложением → её уменьшенные копии → HAZE (дымка) → LOOK — на лист. Своих часов и жребиев у модуля нет: время даёт main.js.
// ═══════════════════════════════════════
import { THREADS } from './threads3.js';
import { ZS } from './terrain.js';

export const GRAIN = {
  PER: 44, W: 128, MOST: 14336,                                        // точек кадра на одну точку мира; ширина памяти; больше не бывает
  ROW: 6.3,                                                            // ряд сканера — столько точек кадра по высоте
  LIFE: [4.5, 6],                                                      // живёт, с: от и ещё до
  SEEK: 3.1,                                                            // какая доля свободных точек за секунду ищет себе место: пустое занимают за десятую долю секунды и почти всегда — одной точкой
  STAND: 42, REST: 2.5,                                                // отошёл на столько — новая стоянка; постоял столько секунд поодаль от прежней — тоже
  LENS: 250, SOFT: [7, 1.7],                                           // резкость: сила размытия (при кадре 540 строк), самый большой кружок вблизи и вдали, точек
  JUMP: 220,                                                           // странник перенёсся дальше этого — всё с начала
  REACH: [140, 1700],                                                  // нить целиком — ближе первого, еле видна — дальше второго
  FAN: { OFF: [[15, -9], [22, -4], [27, 3], [29, 11], [26, 21], [-17, -6], [-29, 8], [-9, 34]], KNEE: 45, NEAR: [100, 40], ALONG: [0.82, 0.96], RATE: 0.6 },   // волокна: [вбок, вверх] от глаза — кучно с одного бока, как у автора, а не звездой; ближе семнадцати единиц не подходят, и на ходу лучи не мечутся; не ближе скольких единиц к вещи колено; как близко стоять и насколько вдоль смотреть; за секунду раскрывается на столько
};
// клетки памяти под кадр w×h
export const cellsOf = (w, h) => { const n = Math.min(GRAIN.MOST, Math.ceil(w * h / GRAIN.PER)); return [GRAIN.W, Math.max(8, Math.ceil(n / GRAIN.W))]; };
// ── ход: доли k ── сияние у огней, нити, мир; мир — числом uEaten: на сколько хватает turnOf
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const stagesOf = k => ({ glow: sm(0, 0.16, k), beam: sm(0.02, 0.2, k) * (1 - 0.65 * sm(0.4, 1, k)), rise: sm(0.07, 0.34, k), eaten: k >= 1 ? 9 : k * 1.12 });
// весь ход в пробе (?eat=go): съел — и ничего; потом сияние, нити, мир — за минуту; держится три минуты и отпускает наоборот: сперва под ногами снова земля. t — секунды с того, как съел. В замысле первая
// минута пустая — здесь она короче, чтобы не ждать
export const TRIP = { WAIT: 6, IN: 64, HOLD: 180, OUT: 48 };
export const tripOf = t => cl((t - TRIP.WAIT) / TRIP.IN) * (1 - cl((t - TRIP.WAIT - TRIP.IN - TRIP.HOLD) / TRIP.OUT));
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
// какую нить раскрыть: рядом и смотришь вдоль — чем ближе и прямее, тем полнее. Отдаёт [номер отрезка или −1, 0…1]
export function fanOf(spans, eye, fwd) {
  const f = Math.hypot(fwd[0], fwd[2]) || 1, { NEAR, ALONG } = GRAIN.FAN; let best = -1, top = 0;
  spans.forEach(([x, z, dx, dz, len], i) => { const ex = eye[0] - x, ez = eye[2] - z, t = Math.max(0, Math.min(len, ex * dx + ez * dz)), d = Math.hypot(ex - dx * t, ez - dz * t); if (d > NEAR[0]) return;
    const k = (1 - sm(NEAR[1], NEAR[0], d)) * sm(ALONG[0], ALONG[1], Math.abs(fwd[0] * dx + fwd[2] * dz) / f); if (k > top) { top = k; best = i; } });
  return [best, top];
}
// где на отрезке колено веера: напротив странника, но не ближе KNEE к вещам — у самой вещи волокна выходят из точки, а не из воздуха
export const kneeOf = ([x, z, dx, dz, len], eye) => { const k = Math.min(GRAIN.FAN.KNEE, len / 3); return Math.max(k, Math.min(len - k, (eye[0] - x) * dx + (eye[2] - z) * dz)) / len; };
// вещи, у которых кончается нить: место и своё зерно
export function knots(list = THREADS) { const M = new Map(); for (const [, lift, L] of list) for (const [id, x, y, h] of L) { const k = Math.round(x / 40) + ':' + Math.round(y / 40); if (!M.has(k)) M.set(k, [x, h + lift, y * ZS, (M.size * 0.618034) % 1]); } return new Float32Array([...M.values()].flatMap(q => [...q, ...KNOT])); }
const KNOT = [0.30, 0.34, 0.18, 52], LAMP = [0.46, 0.40, 0.17, 0.5];           // краска и радиус сияния: у вещи; у огня — радиус долей его света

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
bool kept(vec4 s) { return abs(abs(s.a - 0.5) - 0.25) < 0.1; }                             // форма, которую печать не берёт (render.js uKeep): W
float lumOf(vec4 s) { return s.g > 0.9 ? s.r * 0.7 : s.g > 0.5 ? 0.6 : s.g > 0.3 ? 1.0 : s.g > 0.1 ? 0.0 : s.r; }
// ребро: где вещь кончается (2), гнётся (до 1) или сменилась грань (0,6: шов на стене тише её края; номер грани — b, как у контура оттиска). Скачок к ближнему — чужой край, не этой поверхности
float ribAt(ivec2 p, float k, int s) {
  float l = nearK(p - ivec2(s, 0)), r = nearK(p + ivec2(s, 0)), b = nearK(p - ivec2(0, s)), t = nearK(p + ivec2(0, s)), x = (2.0 * k - l - r) / k, y = (2.0 * k - b - t) / k;
  if (max(max(l, r), max(b, t)) > k * 1.12) return 0.0; if (max(x, y) > 0.2) return 2.0;
  float e = smoothstep(0.0024, 0.012, max(max(x, y), 0.85 * max(-x, -y)) * 2.0 / float(s)); if (e > 0.99 || k < 1.0 / 900.0) return e;
  vec4 me = texelFetch(uScene, p, 0), u = texelFetch(uScene, clamp(p + ivec2(1, 0), ivec2(0), ivec2(uRes) - 1), 0), v = texelFetch(uScene, clamp(p + ivec2(0, 1), ivec2(0), ivec2(uRes) - 1), 0);
  return me.a > 0.5 && ((abs(u.b - me.b) > 0.002 && u.a > 0.5) || (abs(v.b - me.b) > 0.002 && v.a > 0.5)) ? max(e, 0.6) : e;
}
// чистая ли гладь вокруг — нет ли ребра в восьми точках кадра; g — уклон единицы на даль, на точку кадра
bool plain(ivec2 p, float k, vec2 g) {
  vec4 me = texelFetch(uScene, p, 0); for (int i = 0; i < 8; i++) { ivec2 d = (i < 4 ? 4 : 8) * ivec2((i & 1) * (1 - (i & 2)), (1 - (i & 1)) * (1 - (i & 2))), q = clamp(p + d, ivec2(0), ivec2(uRes) - 1); vec4 s = texelFetch(uScene, q, 0);
    if (abs(nearK(q) - k - dot(g, vec2(d))) > 0.02 * k || (me.a > 0.5 && s.a > 0.5 && abs(s.b - me.b) > 0.002)) return false; }
  return true;
}
`;

// ── ПАМЯТЬ ТОЧЕК ── одна точка картинки — одна точка мира: место (три числа с плавающей точкой — битами) и слово: срок ×256 (16 бит), светлота (6), небо, ребро, сила (8). Точка 0 — резкость глаза
const SEED_FS = HEAD + GLASS + `
uniform usampler2D uOld; uniform sampler2D uLight;
uniform vec4 uStand;                                                 // где стоит сканер (мир) и шаг рядов, рад
uniform vec4 uBeat;                                                  // шаг времени, с; номер кадра; какая доля свободных ищет себе место; 1 — всё с начала (и когда память пуста)
uniform float uAge, uSoft;                                           // часы: жребии мест медленно сменяются; сила размытия, долей самого большого кружка
out uvec4 o;
uint S;
float rnd() { S = S * 747796405u + 2891336453u; uint w = ((S >> ((S >> 28u) + 4u)) ^ S) * 277803737u; return float((w >> 22u) ^ w) * 2.3283064e-10; }
float vn3(vec3 p) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f); const ivec2 e = ivec2(0, 1);
  return mix(mix(mix(hi(i), hi(i + e.yxx), f.x), mix(hi(i + e.xyx), hi(i + e.yyx), f.x), f.y), mix(mix(hi(i + e.xxy), hi(i + e.yxy), f.x), mix(hi(i + e.xyy), hi(i + e.yyy), f.x), f.y), f.z); }
void main() {
  ivec2 id = ivec2(gl_FragCoord.xy); uvec4 s = texelFetch(uOld, id, 0); bool anew = uBeat.w > 0.5 || texelFetch(uOld, ivec2(0), 0).x == 0u; int me = id.y * ${GRAIN.W} + id.x; float span = spanOf(me);
  if (id.x + id.y == 0) {                                              // резкость: на что смотрит середина кадра; глаз наводится не сразу
    float a = 0.0, m = 0.0; for (int i = 0; i < 9; i++) { vec2 q = vec2(float(i % 3), float(i / 3)) - 1.0; float g = i == 4 ? 2.0 : 1.0; a += g * max(nearK(ivec2(uRes * (0.5 + q * vec2(0.09, 0.11)))), 0.0004); m += g; }
    float f = clamp(m / a, 16.0, 800.0), was = uintBitsToFloat(s.x);
    o = uvec4(floatBitsToUint(anew || !(was > 1.0) ? f : was + (f - was) * (1.0 - exp(-uBeat.x * 2.4))), 0u, 0u, 0u); return;
  }
  vec3 w = uintBitsToFloat(s.xyz); float life = anew ? 0.0 : float(s.w & 65535u) / 256.0;
  if (life > 0.0) {
    vec3 v = (w - uEye) * uRot;
    if (v.z < 1.5 || any(greaterThan(abs(v.xy), v.z * uTan * 1.04))) life = 0.0;             // за спиной и за краем кадра — забыта
    else {
      ivec2 p = ivec2(toPx(v)); float a = nearK(p), b = nearK(p + ivec2(0, 1)), c = nearK(p - ivec2(0, 1)), k = 1.0 / v.z; bool sky = ((s.w >> 22u) & 1u) == 1u;
      bool on = sky ? a == 0.0 : k > min(a, min(b, c)) * 0.985 - 0.00002 && k < max(a, max(b, c)) * 1.03 + 0.00002;
      if (!sky && gone(v.z, 0.0) < 0.5) on = false;
      life = on ? life - uBeat.x : min(life, 0.9) - uBeat.x * 1.3;                             // заслонило или вещь ушла — гаснет, а не пропадает
    }
  }
  if (life > 0.0) { o = uvec4(s.xyz, (s.w & 0xFFFF0000u) | uint(life * 256.0)); return; }
  o = uvec4(0u); float look = max(uintBitsToFloat(texelFetch(uOld, ivec2(0), 0).x), 16.0);     // на какой дали резкость
  // новое место. Гореть ему или нет — решает не случай, а само место: у узла ряда и у кусочка ребра свой постоянный жребий против того, как тут хочется точек (want). Поэтому, сколько ни стой, лист один и тот же:
  // ни рёбра не выгорают в черту, ни земля не пустеет. Случай только водит по экрану. Ищут не все свободные разом — иначе одно пустое место занимали бы втроём
  S = uint(me) * 1973u + uint(uBeat.y) * 9277u + 26699u; rnd(); rnd(); if (!anew && rnd() > uBeat.z) return;
  for (int c = 0; c < (anew ? 2 : 7); c++) {
    vec2 px = floor(vec2(rnd(), rnd()) * uRes) + 0.5; float luck = rnd(), power = rnd(); ivec2 p = ivec2(px); float k = nearK(p); vec4 sc = texelFetch(uScene, p, 0);
    vec2 nd = px / uRes * 2.0 - 1.0; float rim = 1.0 - 0.55 * smoothstep(0.55, 1.25, length(nd)), want = 0.0, lum = 0.5, rib = 0.0, z = 1e6, row = 0.5, clump = 0.5, end = 0.0, lots = 1.0, room = 1e3, lies = 0.0; vec2 tilt = vec2(0.0); vec3 P; bool sky = k == 0.0; ivec3 node = ivec3(0);
    if (sky) { vec3 d = normalize(rayOf(px)); if (d.y < 0.01) continue; ivec3 q = ivec3(floor(d * 30.0)); if (hi(q) > 0.036) continue;      // небо пусто: редкие звёзды, и всегда на своих местах
      d = normalize(vec3(q) + 0.2 + 0.6 * vec3(hi(q + 101), hi(q + 211), hi(q + 307))); if (d.y < 0.01) continue; P = uEye + d * 180000.0; if (luck > gone(1e6, 0.0) * (anew ? 0.1 : 1.0)) continue; }
    else {
      if (warmInk(sc) || kept(sc)) continue;
      z = 1.0 / k; end = ribAt(p, k, 2); rib = min(end, 1.0); end -= rib; P = uEye + rayOf(px) * z;
      lum = 0.2 * (lumOf(sc) + lumOf(texelFetch(uScene, p + ivec2(3, 1), 0)) + lumOf(texelFetch(uScene, p + ivec2(-3, -1), 0)) + lumOf(texelFetch(uScene, p + ivec2(1, -3), 0)) + lumOf(texelFetch(uScene, p + ivec2(-1, 3), 0)));
      if (rib < 0.4) {                                                // гладь: точка — там, где луч сканера со своей стоянки протыкает плоскость, на которой лежит место: ряд — по высоте, столбец — по кругу
        vec2 g = vec2(nearK(p + ivec2(2, 0)) - nearK(p - ivec2(2, 0)), nearK(p + ivec2(0, 2)) - nearK(p - ivec2(0, 2))) * 0.25; tilt = g; vec3 N = vec3(g * uRes / (2.0 * uTan), 0.0); N.z = k - dot(N.xy, nd * uTan); lies = smoothstep(0.4, 0.9, abs((uRot * N).y) / length(N));   // плоскость в осях глаза: N·V = 1; lies — лежит она или стоит
        vec3 d = P - uStand.xyz; float st = uStand.w, j = floor(atan(d.y, max(length(d.xz), 0.01)) / st + 0.5), wide = st * 0.92 / max(cos(j * st), 0.12), m = floor(atan(d.x, d.z) / wide + 0.5);
        node = ivec3(int(j), int(m), 5); if (hi(node) < 0.42) continue;                                                             // узлы без ответа — всегда одни и те же
        float el = (j + 0.13 * (hi(node + 11) - 0.5)) * st, az = (m + 0.85 * (hi(node + 23) - 0.5)) * wide; vec3 D = vec3(cos(el) * sin(az), sin(el), cos(el) * cos(az)), Q = (uStand.xyz - uEye) * uRot, Dv = D * uRot; float t = (1.0 - dot(N, Q)) / dot(N, Dv);
        row = hi(ivec3(int(j), 3, 9)); bool hit = false;
        if (t > 0.0 && t < 90000.0) { vec3 V = Q + Dv * t; if (V.z > 1.2) { vec2 q = toPx(V); float kq = 1.0 / V.z; if (distance(q, px) < 18.0 && abs(nearK(ivec2(q)) - kq) < 0.05 * kq) { P = uStand.xyz + D * t; z = V.z; hit = true; } } }
        if (!hit && luck > 0.35) continue;
      }
      vec3 u = vec3(0.8 * P.x + 0.6 * P.z, 1.4 * P.y + 0.3 * P.x, 0.8 * P.z - 0.6 * P.x) / 58.0; float patchy = smoothstep(0.37, 0.66, 0.55 * vn3(u) + 0.28 * vn3(u * 2.3 + 9.0) + 0.17 * vn3(u * 5.3 + 23.0));   // отвечает не всё: пятнами, что стоят в мире, — между ними тьма
      clump = smoothstep(0.30, 0.66, vn3(P / exp2(floor(log2(max(z, 8.0) * 0.08))) + 31.0));                     // и сбиваются в кучки, с просветами: ровный шаг по краю вещи читался гирляндой
      float flat1 = (0.6 + 5.6 * lum) * (0.05 + 1.5 * patchy), dim = rim * gone(z, 0.0) * mix(0.70, 1.0, smoothstep(24.0, 130.0, z));
      want = dim * mix(flat1 * (0.25 + 1.6 * row * row), (7.0 + 7.0 * lum + 13.0 * end) * mix(0.42 + 0.9 * patchy, 0.85 + 0.4 * patchy, end) * (0.20 + 1.25 * clump), rib);
      if (rib < 0.4) { float often = mix(0.34, 0.58, lies); lots = often * want; room = 3.0 + 20.0 * (1.0 - exp(-0.78 * often * dim * flat1)); node += 37; }                      // земля отвечает охотнее стен: ряды видны на ней. Узлов со светом в клетке 32 на 32 — до шестнадцати; room — больше не ставить, чьи бы они ни были
      else { lots = 0.085 * min(want, 23.0); float c = ${GRAIN.SOFT[0].toFixed(1)} * clamp((k - 1.0 / look) * uSoft, 0.0, 1.0); room = clamp(90.0 / (1.4 + c * c), 3.0, 17.0) + 2.0 * end; float oct = floor(log2(z * 12.0 * uTan.y / uRes.y)); node = ivec3(floor(P / exp2(oct))) + int(oct) * 977; }     // кусочек ребра — точек пять кадра; где рёбер много (кора, вещь из граней), горят не все: вблизи, где точка — кружок, они слились бы в пятно
      float my = fract(hi(node) + uAge * 0.02); if (my > 1.0 - exp(-lots)) continue;
      if (rib < 0.4 && my > 1.0 - exp(-0.18 * lots) && !plain(p, k, tilt)) continue;                                           // у рёбер гладь молчит: иначе окна тонут в россыпи
    }
    { vec2 q = toPx((P - uEye) * uRot); if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, uRes)) || (sky && nearK(ivec2(q)) > 0.0)) continue; }   // узел и звезда стоят не там, куда ткнул случай: могут оказаться за краем или за стеной
    if (!anew) {                                                      // занято? — по прошлому кадру: точка на этом самом месте; у ребра — ближе двух точек кадра; и сколько их в клетке 32 на 32
      vec3 u = (P - uEyeWas) * uRotWas; vec2 q = toPx(u) / uRes;
      if (u.z > 1.0 && all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) { if (textureLod(uLight, q, 1.0).a > (rib < 0.4 ? 0.4 : 0.15) || textureLod(uLight, q, 5.0).a * 127.0 > room) continue; }
    }
    float e = sky ? 0.35 + 0.55 * power : rib < 0.4 ? (0.10 + 0.90 * pow(power, 4.0)) * (0.5 + 0.6 * lum) * (0.55 + 0.55 * row) : (0.14 + 0.86 * pow(power, 3.0)) * (0.62 + 0.38 * lum) * (0.65 + 0.80 * clump) * (1.0 + 0.6 * end);
    uint word = (uint(clamp(lum, 0.0, 1.0) * 63.0) << 16u) | (sky ? 1u << 22u : 0u) | (rib > 0.4 ? 1u << 23u : 0u) | (uint(clamp(e, 0.0, 1.0) * 255.0) << 24u);
    o = uvec4(floatBitsToUint(P), word | uint((anew ? span * (0.08 + 0.92 * rnd()) : span) * 256.0)); return;
  }
}`;

// ── ОГОНЬ ── что горит, то и светит: свеча — своей краской, киноварь — еле. Нитка огня по краю диска — счёт оттиска (render.js POST_FS): в кадре сцены её нет
const HOT_FS = HEAD + GLASS + `
uniform vec4 uRim; uniform float uRimR, uFireZ, uGlow;
out vec4 o;
bool rimFar(vec2 u) { if (uRimR <= 0.0) return true; u = normalize(u); float t = 0.0; for (int i = 0; i < 14; i++) { float s = uRimR - length(max(abs(u * t - uRim.xy) - uRim.zw, 0.0)); if (s < 8.0) break; t += s; } return t > 2600.0; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float k = nearK(p); vec3 c = vec3(0.0);
  if (k > 0.0) { if (warmInk(s) && !kept(s)) c = s.g > 0.7 ? vec3(0.16, 0.02, 0.02) : vec3(0.95, 0.58, 0.22); }
  else { float b = nearK(p - ivec2(0, 1)); if (b > 0.0 && 1.0 / b > uFireZ) { vec3 d = rayOf(gl_FragCoord.xy); if (normalize(d).y * min(1.0 / b, 12000.0) < 150.0 && rimFar(d.xz)) c = vec3(0.8, 0.45, 0.16); } }
  o = vec4(c * uGlow, 0.0);
}`;

// ── ТОЧКА ── кружок: в резкости — зерно с раскалённой серединой, вне её — блюдце, тем бледнее, чем шире. Стекло дешёвое: к краю кадра точка тянется от середины, снаружи у неё голубая кайма, внутри —
// жёлтая и красная; на ходу — ещё и смаз
const DOT_VS = HEAD + `
uniform usampler2D uPts; uniform int uWide; uniform vec4 uLens;       // мера точки, сила размытия, часы, доля шага, за которую точка смазывается
uniform float uHush;                                                 // шов между зонами: мир собирается — точки притихли
uniform vec4 uLights[8]; uniform float uLightK[8]; uniform vec2 uWorld; // ближние огни (в осях сцены) и где сцена стоит в мире: у огня точка ярче и желтее
flat out vec2 vAt, vAx, vCa; flat out vec4 vInk; flat out vec3 vTint, vCut;   // место; ось, вдоль которой вытянута; сдвиг красок; свет, радиус, кружок ли, счёт; краска; поперёк оси — нормаль и докуда считать
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vAt = vAx = vCa = vec2(0.0); vInk = vec4(1.0); vTint = vCut = vec3(0.0);
  int i = gl_VertexID; if (i == 0) return;
  uvec4 s = texelFetch(uPts, ivec2(i % uWide, i / uWide), 0); float life = float(s.w & 65535u) / 256.0; if (life <= 0.0) return;
  vec3 w = uintBitsToFloat(s.xyz), v = (w - uEye) * uRot; if (v.z < 1.2) return;
  float a = hi(ivec3(i, 2, 0)), b = hi(ivec3(i, 3, 0)), span = spanOf(i), U = uLens.x; bool sky = ((s.w >> 22u) & 1u) == 1u;
  float e = float(s.w >> 24u) / 255.0, on = smoothstep(0.0, 0.9, life) * smoothstep(0.0, 0.22, span - life) * (0.72 + 0.28 * sin(uLens.z * (0.35 + 0.9 * a) + b * 6.2832)) * (sky ? 1.0 : gone(v.z, 0.0));
  float f = uintBitsToFloat(texelFetch(uPts, ivec2(0), 0).x), k = sky ? 0.0 : 1.0 / v.z, off = k - 1.0 / f, coc = min(uLens.y * abs(off), off > 0.0 ? ${GRAIN.SOFT[0].toFixed(1)} * U : ${GRAIN.SOFT[1].toFixed(1)} * U);
  float r0 = U * (0.80 + 0.35 * b * b + 0.75 * e), r = sqrt(r0 * r0 + coc * coc); vec2 px = toPx(v), nd = px / uRes * 2.0 - 1.0, from = px - 0.5 * uRes; float far = length(nd); vec2 out1 = from / max(length(from), 1.0);
  vec3 q = (w - uEyeWas) * uRotWas; vec2 run = q.z > 1.2 ? (px - toPx(q)) * uLens.w : vec2(0.0); run *= min(1.0, 9.0 * U / max(length(run), 1e-3)); if (dot(run, out1) < 0.0) run = -run;
  float s1 = U * (0.30 + 4.2 * far * far); vAt = px; vCa = out1 * s1; vAx = out1 * (r * 1.2 * far * far + 1.5 * s1) + run;       // стекло разводит краски: к краю кадра каждая точка — маленький спектр, красным к середине, синим наружу; длиной и краской — с картинки автора. Вытянута она вместе с ним: иначе спектр рассыпается на три пятна
  vInk = vec4(e * on * pow(r0 / r, 1.2) * r0 / (r0 + 0.38 * length(vAx)) * 5.0, r, smoothstep(1.5, 2.6, r / r0), ((s.w >> 23u) & 1u) == 1u ? 0.5 : 1.0);
  float hot = 0.0; for (int j = 0; j < 8; j++) { vec3 u = uLights[j].xyz + vec3(uWorld.x, 0.0, uWorld.y) - w; float g = max(0.0, 1.0 - dot(u, u) / max(uLights[j].w * uLights[j].w, 1.0)); hot += uLightK[j] * g * g; } hot = clamp(hot, 0.0, 1.0);
  vInk.x *= (1.0 + 0.7 * hot) * (1.0 - 0.72 * uHush); vTint = mix(mix(vec3(0.13, 0.82, 0.76), vec3(0.28, 1.06, 0.58), clamp(0.5 * e + 0.9 * (b - 0.35), 0.0, 1.0)), vec3(0.88, 1.06, 0.46), 0.8 * hot); vTint = mix(vTint, vec3(0.94, 0.96, 0.66), smoothstep(0.25, 0.85, far) * (0.20 + 0.65 * e));
  float wide = r * mix(1.7, 1.36, vInk.z) + 1.0; vec2 ax = vAx / max(length(vAx), 1e-4); vCut = vec3(-ax.y, ax.x, wide + abs(dot(vCa, vec2(-ax.y, ax.x))));
  gl_Position = vec4(nd, 0.0, 1.0); gl_PointSize = min(2.0 * (wide + 0.5 * length(vAx) + length(vCa)), 60.0);
}`;
const DOT_FS = `#version 300 es
precision highp float;
flat in vec2 vAt, vAx, vCa; flat in vec4 vInk; flat in vec3 vTint, vCut; out vec4 o;
float spot(vec2 q) { float l = dot(vAx, vAx), t = l > 1e-3 ? clamp(dot(q, vAx) / l, -0.5, 0.5) : 0.0, x = length(q - vAx * t) / vInk.y; return mix(exp(-1.5 * x * x), smoothstep(1.35, 0.62, x) * (0.78 + 0.22 * x * x), vInk.z); }
void main() {
  vec2 q = gl_FragCoord.xy - vAt; if (abs(dot(q, vCut.xy)) > vCut.z) discard;                   // квадрат точки большой, а сама она узкая
  vec3 g = vec3(spot(q + vCa), spot(q), spot(q - vCa)); float m = g.y * vInk.x;
  vec3 c = 1.0 - exp(-g * vInk.x * (vTint + vec3(1.15, 0.70, 0.34) * smoothstep(0.7, 2.6, m)));                       // середина яркой — жёлто-белая
  if (max(c.r, max(c.g, c.b)) < 0.004 && dot(q, q) >= 2.6) discard;
  o = vec4(c, dot(q, q) < 2.6 ? vInk.w : 0.0);                                                 // a — счёт точек (по восьми клеткам кадра на каждую, на ребре — вполовину): по нему сканер знает, где занято
}`;

// ── СИЯНИЕ У ВЕЩИ, ГДЕ КОНЧАЕТСЯ НИТЬ ── тёплое, зеленоватое: издали видно, куда она ведёт
const HALO_VS = HEAD + GLASS + `
layout(location=0) in vec4 aK; layout(location=1) in vec4 aC; uniform vec4 uNit; flat out vec3 vAt, vC; flat out float vR; flat out vec3 vRay[7];    // место и своё зерно; краска и радиус. Лучи у огня — семь прямых сквозь него: сила; у каждой — куда и на сколько, и длина её медленно дышит
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vAt = vC = vec3(0.0); vR = 0.0; for (int i = 0; i < 7; i++) vRay[i] = vec3(0.0); vec3 v = (aK.xyz - uEye) * uRot; if (v.z < 8.0 || aC.r <= 0.0) return;
  float far = length(aK.xz - uEye.xz), px = uRes.y * 0.5 / uTan.y / v.z, r = clamp(aC.w * px, 5.0, uRes.y * 0.24); vec2 p = toPx(v); if (any(greaterThan(abs(v.xy / v.z / uTan), vec2(1.0)))) return;
  float open = 0.0; for (int i = 0; i < 5; i++) { ivec2 q = ivec2(p + r * 0.3 * vec2(float(i == 1) - float(i == 2), float(i == 3) - float(i == 4))); if (nearK(q) < 1.15 / v.z) open += 0.2; }
  vAt = vec3(p, r); vC = aC.rgb * uNit.x * smoothstep(0.6 * aC.w, 2.4 * aC.w, far) * mix(0.10, 1.0, exp(-far / 900.0)) * (0.3 + 0.7 * open) * (0.88 + 0.12 * sin(uNit.y * 0.7 + aK.w * 6.2832));
  vR = uNit.w * length(vC) * 4.0; for (int i = 0; i < 7; i++) { float j = float(i), a = (j + 0.35 * sin(j * 2.4 + aK.w * 40.0)) * 0.4488; vRay[i] = vec3(cos(a), sin(a), 1.0 / (r * (0.55 + 0.4 * sin(j * 1.9 + uNit.y * 0.5 + aK.w * 20.0)))); }
  gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = min(2.0 * r, 260.0);
}`;
const HALO_FS = `#version 300 es
precision highp float;
flat in vec3 vAt, vC; flat in float vR; flat in vec3 vRay[7]; out vec4 o;
void main() {
  vec2 q = gl_FragCoord.xy - vAt.xy; float x = length(q) / vAt.z; if (x > 1.0) discard; float g = (1.0 - x) * (1.0 - x); vec3 c = vC * (g * g + 0.12 * g);
  if (vR > 0.004) for (int i = 0; i < 7; i++) { vec3 a = vRay[i]; float w = q.y * a.x - q.x * a.y, l = abs(dot(q, a.xy)) * a.z; if (l < 1.0 && abs(w) < 2.2) c += vec3(1.0, 0.72, 0.34) * vR * exp(-w * w * 1.4) * (1.0 - l) * (1.0 - l); }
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
  float d = abs(dot(gl_FragCoord.xy - vP, vN)), px = uRes.y * 0.5 / uTan.y / vZ, U = uNit.z, r = clamp(0.24 * px, 0.62 * U, 2.3 * U) * mix(0.74, 1.0, vL.w), k = nearK(ivec2(gl_FragCoord.xy)), open = k * vZ > 1.0 + 1.5 / vZ ? 0.22 : 1.0;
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
uniform sampler2D uLight; uniform vec2 uSize; out vec4 o;
vec3 soft(vec2 q, float l) { vec2 e = exp2(l) * 0.75 / uRes; return 0.25 * (textureLod(uLight, q + e * vec2(1.0, 0.4), l).rgb + textureLod(uLight, q + e * vec2(-0.4, 1.0), l).rgb + textureLod(uLight, q - e * vec2(1.0, 0.4), l).rgb + textureLod(uLight, q - e * vec2(-0.4, 1.0), l).rgb); }
void main() { vec2 q = gl_FragCoord.xy / uSize; o = vec4(sqrt(min((max(soft(q, 4.0) - 0.03, 0.0) * vec3(0.72, 0.85, 0.80) * 0.72 + max(soft(q, 5.6) - 0.045, 0.0) * vec3(0.58, 0.95, 0.80) * 0.95) * 0.7, 1.0)), 1.0); }`;

// ── ЛИСТ ── тьма, чуть зелёная; поверхность еле тлеет тоном гравюры; там, где сияние, у вещи видны прямые линии рёбер; точки, нити и их ореол; к краям — темно. Что ещё не рассыпалось — прежняя печать
const LOOK_FS = HEAD + GLASS + `
uniform sampler2D uLight, uHaze, uWas, uNoise; uniform float uPrint, uShut;
out vec4 o;
float nz(ivec2 p) { return (texelFetch(uNoise, p & 63, 0).r * 255.0 + 0.5) / 256.0; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec2 q = gl_FragCoord.xy / uRes, nd = q * 2.0 - 1.0; vec4 s = texelFetch(uScene, p, 0); float k = nearK(p), z = k > 0.0 ? 1.0 / k : 1e6, n = nz(p); bool sky = k == 0.0;
  if (uShut > 0.001 && abs(nd.y) > (1.0 - uShut) * (1.0 - 0.2 * nd.x * nd.x)) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }      // веки — дугой оттиска
  vec3 was = uPrint > 0.5 ? texelFetch(uWas, p, 0).rgb : vec3(0.0);
  if (!sky && kept(s)) { o = vec4(was, 1.0); return; }                                        // W напечатан, как всегда
  bool warm = !sky && warmInk(s); vec3 L = warm ? vec3(0.0) : texelFetch(uLight, p, 0).rgb, g = texture(uHaze, q).rgb, glow = g * g / 0.7 + textureLod(uLight, q, 2.0).rgb * 0.18;
  float far = length(nd * vec2(1.0, 0.94)), tunnel = 1.0 - 0.93 * smoothstep(0.42, 1.32, far), lit = dot(glow, vec3(0.4, 0.5, 0.1));
  vec3 c = vec3(0.007, 0.011, 0.014) * (0.35 + tunnel);
  if (!sky) {
    float lum = 0.5 * (lumOf(s) + lumOf(texelFetch(uScene, p + (n < 0.5 ? ivec2(1, 2) : ivec2(-2, 1)), 0)));
    c += vec3(0.014, 0.028, 0.027) * lum * (0.35 + 0.65 * exp(-z / 900.0)) * (0.5 + n * n * 1.5) * tunnel;                                       // дымом, а не ровной плиткой
    if (lit > 0.03) c += vec3(0.80, 0.95, 0.55) * min(ribAt(p, k, 1), 1.0) * 0.95 * min(lit - 0.02, 0.45) * tunnel;
  } else { float el = max(rayOf(gl_FragCoord.xy).y, 0.0); c += vec3(0.008, 0.017, 0.017) * exp(-el * 7.0) * tunnel; }
  c = 1.0 - exp(-1.2 * (c + glow * mix(0.3, 1.0, tunnel))); c = 1.0 - (1.0 - c) * (1.0 - L * mix(0.3, 1.0, tunnel)); c += (n - 0.5) / 255.0;
  if (warm) c = max(s.g > 0.7 ? vec3(194.0, 59.0, 43.0) / 255.0 * mix(1.0, tunnel, 0.8) : vec3(226.0, 138.0, 58.0) / 255.0, c * 0.6);                          // тепло не рассыпается
  float t = uEaten > 5.0 ? 1.0 : gone(z, n - 0.5);
  if (t < 1.0) {                                                      // печать рассыпается: её точки уходят по одной, последние — уже зелёные искры; тёплое и красное не зеленеет
    vec3 a = was.r > 0.6 && was.r > 1.45 * was.g ? was : mix(was, dot(was, vec3(0.33)) * vec3(0.45, 1.25, 0.85), smoothstep(0.0, 0.7, t)); float left = step(t, n); a = 1.0 - (1.0 - a) * (1.0 - min(L * (1.0 - 0.35 * t) + glow * 1.5, 1.0));
    c = mix(c, a, left);
  }
  o = vec4(c, 1.0);
}`;
export const GRAIN_SRC = { FULL_VS, SEED_FS, HOT_FS, DOT_VS, DOT_FS, HALO_VS, HALO_FS, NIT_VS, NIT_FS, HAZE_FS, LOOK_FS };   // проверке шейдеров

// ── РИСОВАЛЬЩИК ── заводится с первым кадром, где съели; до того его нет. program — сборщик программ рисовальщика (render.js)
export function makeGrain(gl, program) {
  const P = {}, SETS = [['seed', FULL_VS, SEED_FS], ['hot', FULL_VS, HOT_FS], ['dot', DOT_VS, DOT_FS], ['halo', HALO_VS, HALO_FS], ['nit', NIT_VS, NIT_FS], ['haze', FULL_VS, HAZE_FS], ['look', FULL_VS, LOOK_FS]];
  const next = () => { const q = SETS.find(([n]) => !P[n]); if (q) P[q[0]] = program(q[1], q[2]); return !q; };     // по одной за раз: кадр из-за них не встаёт. Отдаёт, все ли собраны
  let B = null, geo = null, last = null, stand = null, frame = 0, still = 0, hush = 0, wide = { i: -1, k: 0 };
  const tex = (inner, w, h, format, type, min, mag) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const to = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  const close = () => { if (!B) return; for (const t of [...B.mem, B.light, B.haze, B.was]) gl.deleteTexture(t); for (const f of [...B.memTo, B.lightTo, B.hazeTo]) gl.deleteFramebuffer(f); B = null; last = null; };
  const open = (w, h) => {
    if (B && B.w === w && B.h === h) return; close(); const [mw, mh] = cellsOf(w, h), mem = [0, 1].map(() => tex(gl.RGBA32UI, mw, mh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, gl.NEAREST, gl.NEAREST)), light = tex(gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D); const seen = tex(gl.RGB8, w, h, gl.RGB, gl.UNSIGNED_BYTE, gl.NEAREST, gl.NEAREST); const hw = Math.ceil(w / 4), hh = Math.ceil(h / 4), haze = tex(gl.RGBA8, hw, hh, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, gl.LINEAR); B = { w, h, mw, mh, hw, hh, mem, memTo: mem.map(to), light, lightTo: to(light), haze, hazeTo: to(haze), was: seen, k: 0 };
  };
  const lamps = new Float32Array(64), heat = new Float32Array(8), lay = (data, sizes) => { const v = gl.createVertexArray(), b = gl.createBuffer(), all = sizes.reduce((a, q) => a + q, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); let at = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, at * 4); at += n; }); gl.bindVertexArray(null); return { v, b, n: data.length / all }; };
  return {
    warm: next,
    // F.grain: { k — насколько съел, calm — «меньше движения», warm — какие из восьми ближних огней вправду горят: окно и луна не греют }; часы — шаг мира F.tick: на шве он идёт и поверх последнего кадра (main.js seamUnder), и точки живут, пока мир собирается. T — { scene, depth, w, h, was() — напечатать кадр, как он был бы, box() — где в кадре форма keep }
    draw(F, T) {
      while (!next()); open(T.w, T.h); if (!geo) { const f = fans(); geo = { spans: f.spans, per: f.per, fan: lay(f.data, [3, 3, 4, 4]), nit: lay(strands(), [3, 3, 4, 4]), halo: lay(knots(), [4, 4]), lamp: lay(new Float32Array(64), [4, 4]) }; }
      const { k, calm, warm = [] } = F.grain, t = (F.tick || 0) / 60, W = F.world || [0, 0], w = T.w, h = T.h, st = stagesOf(k), eye = [F.eye[0] + W[0], F.eye[1], F.eye[2] + W[1]], rot = new Float32Array([...F.right, ...F.up, ...F.fwd]), U = Math.max(0.78, Math.sqrt(w * h / (960 * 540)));
      const fresh = !last || Math.hypot(eye[0] - last.eye[0], eye[2] - last.eye[2]) > GRAIN.JUMP || Math.abs(eye[1] - last.eye[1]) > GRAIN.JUMP, dt = fresh ? 0 : Math.max(0, Math.min(0.1, t - last.t)); if (fresh) last = { eye, rot, t };
      // веер: одна нить за раз — раскрывшаяся сперва закрывается, потом раскрывается другая
      { const [i, k1] = fanOf(geo.spans, eye, F.fwd), R = dt * GRAIN.FAN.RATE; if (fresh || wide.k <= 0) wide = { i, k: fresh ? k1 : 0 }; wide.k += Math.max(-R * 1.6, Math.min(R, (i === wide.i ? k1 : 0) - wide.k)); }
      // шов: ткани у этой печати нет — точки притихают, пока за ними собирают другое место, и разгораются уже на нём; нити горят, как горели
      { const q = F.seam, torn = q ? (q[2] > 0.001 && q[2] < 1.999 ? 1 : Math.min(1, q[0])) : 0; hush += Math.max(-dt * 0.9, Math.min(dt * 2.5, torn - hush)); }
      for (let i = 0; i < 8; i++) heat[i] = warm[i] ? F.lightK[i] || 0 : 0;
      // стоянка сканера: отошёл — встаёт там, где странник; остановился поодаль — тоже
      { const off = stand ? Math.hypot(eye[0] - stand[0], eye[2] - stand[2]) : 1e9, go = Math.hypot(eye[0] - last.eye[0], eye[2] - last.eye[2]); still = go > 0.02 ? 0 : still + dt; if (fresh || off > GRAIN.STAND || (off > 9 && still > GRAIN.REST)) stand = eye; }
      // прежняя печать: где она ещё цела и где W. Съел до конца — печатается одно место W
      const box = k >= 1 ? T.box() : [0, 0, w, h];
      if (box) { const [x0, y0, x1, y1] = box, part = k >= 1; if (part) { gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0); } T.was(); if (part) gl.disable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, B.was); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x0, y0, x1 - x0, y1 - y0); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
      const at = (u, n, i, q) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); gl.uniform1i(u[n], i); };
      const use = p => { const u = p.u; gl.useProgram(p.p); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uTan, F.tanX, F.tanY); if (u.uRot) gl.uniformMatrix3fv(u.uRot, false, rot); if (u.uRotWas) gl.uniformMatrix3fv(u.uRotWas, false, last.rot); if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uEyeWas) gl.uniform3fv(u.uEyeWas, last.eye);
        gl.uniform1f(u.uNear, F.near); gl.uniform1f(u.uFar, F.far); gl.uniform1f(u.uEaten, st.eaten); at(u, 'uScene', 4, T.scene); at(u, 'uDepth', 5, T.depth); if (F.noiseTex) at(u, 'uNoise', 6, F.noiseTex); return u; };
      // 1 · память: новые места
      { const a = B.k, b = 1 - a; gl.bindFramebuffer(gl.FRAMEBUFFER, B.memTo[b]); gl.viewport(0, 0, B.mw, B.mh); const u = use(P.seed); at(u, 'uOld', 12, B.mem[a]); at(u, 'uLight', 13, B.light);
        gl.uniform4f(u.uStand, stand[0], stand[1], stand[2], GRAIN.ROW * U * 2 * F.tanY / h); gl.uniform4f(u.uBeat, dt, frame % 60000, Math.min(1, dt * GRAIN.SEEK), fresh ? 1 : 0); gl.uniform1f(u.uAge, t % 3600); gl.uniform1f(u.uSoft, GRAIN.LENS * h / 540 / (GRAIN.SOFT[0] * U)); gl.drawArrays(gl.TRIANGLES, 0, 3); B.k = b; if (dt > 0 || fresh) frame++; }
      // 2 · свет: огонь, точки, вещи, нити — сложением
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.lightTo); gl.viewport(0, 0, w, h);
      { const u = use(P.hot); gl.uniform4fv(u.uRim, F.rim || [0, 0, 0, 0]); gl.uniform1f(u.uRimR, F.rim ? F.rimR : 0); gl.uniform1f(u.uFireZ, F.fireZ); gl.uniform1f(u.uGlow, st.glow); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      { const u = use(P.dot); at(u, 'uPts', 12, B.mem[B.k]); gl.uniform1i(u.uWide, B.mw); gl.uniform4f(u.uLens, U, GRAIN.LENS * h / 540, t % 3600, calm || !(dt > 0) ? 0 : Math.min(1, 0.011 / dt)); gl.uniform1f(u.uHush, hush); gl.uniform4fv(u.uLights, F.lights); gl.uniform1fv(u.uLightK, heat); gl.uniform2f(u.uWorld, W[0], W[1]); gl.drawArrays(gl.POINTS, 0, B.mw * B.mh); }
      { for (let i = 0; i < 8; i++) { const L = F.lights, K = heat[i]; lamps.set([L[i * 4] + W[0], L[i * 4 + 1], L[i * 4 + 2] + W[1], i / 8, LAMP[0] * K, LAMP[1] * K, LAMP[2] * K, LAMP[3] * L[i * 4 + 3]], i * 8); }
        const u = use(P.halo); gl.uniform4f(u.uNit, st.glow, calm ? 0 : t % 3600, U, st.beam); gl.bindBuffer(gl.ARRAY_BUFFER, geo.lamp.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lamps); gl.bindVertexArray(geo.lamp.v); gl.drawArrays(gl.POINTS, 0, 8); }
      if (st.rise > 0) {
        { const u = use(P.halo); gl.uniform4f(u.uNit, st.rise, calm ? 0 : t % 3600, U, 0); gl.bindVertexArray(geo.halo.v); gl.drawArrays(gl.POINTS, 0, geo.halo.n); }
        { const u = use(P.nit); gl.uniform4f(u.uNit, st.rise, calm ? 0 : t % 3600, U, 0); const k1 = wide.i >= 0 ? sm(0, 1, wide.k) : 0, i6 = k1 > 0 ? wide.i * 6 : 0, all = geo.nit.n, part = (a, n, dim) => { if (n > 0) { gl.uniform3f(u.uOpen, 0, 0.5, dim); gl.drawArrays(gl.TRIANGLES, a, n); } }; gl.bindVertexArray(geo.nit.v);
          if (k1 > 0) { part(0, i6, 1 - 0.6 * k1); part(i6, 6, 1); part(i6 + 6, all - i6 - 6, 1 - 0.6 * k1); } else part(0, all, 1);
          if (k1 > 0.002) { gl.uniform3f(u.uOpen, k1, kneeOf(geo.spans[wide.i], eye), 1); gl.bindVertexArray(geo.fan.v); gl.drawArrays(gl.TRIANGLES, wide.i * geo.per, geo.per); } }
      }
      gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ZERO); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, B.light); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.hazeTo); gl.viewport(0, 0, B.hw, B.hh); { const u = use(P.haze); at(u, 'uLight', 13, B.light); gl.uniform2f(u.uSize, B.hw, B.hh); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      // 3 · лист
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      { const u = use(P.look); at(u, 'uLight', 13, B.light); at(u, 'uWas', 14, B.was); at(u, 'uHaze', 12, B.haze); gl.uniform1f(u.uPrint, box ? 1 : 0); gl.uniform1f(u.uShut, F.wake ? F.wake[0] : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      last = { eye, rot, t };
    },
    drop() { close(); },
  };
}
