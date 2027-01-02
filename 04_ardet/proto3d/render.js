// ═══════════════════════════════════════
// РИСОВАЛЬЩИК ПРОБЫ — WebGL2, без чужих библиотек. Кадр в три прохода:
//   1) тени — глубина от светила (солнце или луна из world/sky.js);
//   2) сцена — в малый кадр (≈640×360): яркость, «сплошная краска» (линия, тепло, киноварь), глубина; огонь кольца вблизи
//      (rimfire.js) — своим шейдером поверх прочего (FLAME_VS); карта вагонетки (R.cartMap) кладёт в этот кадр свой буфер
//      кодов, глубина — постоянная;
//   3) оттиск — яркость сравнивается с порогом растра: выходит НОЧЬ или КОСТЬ; тепло (СВЕЧА)
//      и КИНОВАРЬ идут сплошным пятном («тепло не растрируется»); по скачкам глубины — контур.
// Растр двух видов: по экрану (стоит на стекле, мир под ним плывёт) и по направлению взгляда
// (узор натянут на сферу вокруг глаза: при повороте головы едет вместе с миром).
// Носитель эпохи (seam.js, uMed, uMedP): узор порога по кольцу — гравюра городка; у колец 1–3 свой узор: выбивка
// и тессера (обе только на земле и стенах), нож (его ночь — по низкому ключу кадра, uLow); дальше штрих резца,
// офорт с зерном, газетная точка, видеострока, блоки сжатия, плывущий растр. Шов между зонами (uSeam): кадр
// распускается, ткань поворачивается изнанкой (уток, протяжки, узелки), новое лицо собирается блоками; R.post —
// один оттиск поверх последнего кадра, пока мир дособирается. Поверх оттиска — пластина кольца (plate.js):
// виньетка, кромка, волоски, зерно; тёплое печатается своей формой со сдвигом приводки. Штрих форм к ночи —
// сухим пером, с пропусками. Постройки колец из плана (SOLID_FS, bstroke) — штрихом в тени, у каждого кольца своя
// семья; тон штриха — доля кости, которую печатает носитель кадра (uInk, таблицы inktone.js; пересчёт —
// node proto3d/inktone-make.mjs). Луна (moon.js, uMoonAt) — киноварная плашка на целой точке: ущерб слева
// и три потёка, как в плоской игре. Небо костью днём (проба Д1 критики 22.12, ?sky=bone; sky.js) — ветка SKY_BONE оттиска: она
// входит в шейдер только под флагом, без него оттиск прежний. За огнём (F.rot) и в падении (F.sink) кадр печатается иначе — решёткой
// точек, рваными рядами, полосами прошлого (rotprint.js; здесь — CELL_FS, ROT_FS, TAPE_FS): этому оттиск отдаёт коды кадра (uMode 3).
// У кольца бывает своя рисовка (looks.js, R.setLook): вещи — её шейдерами, врезанными в копии здешних, печать — её проходами; живое и места памяти —
// прежней рукой поверх. Нет её — программы и кадр прежние.
// ═══════════════════════════════════════
import { RING_EDGE } from '../src/world/disc.js';                 // гарь: кольца 3–5 печатаются темнее
import { LAND_GLSL } from './burnpath.js';                            // и даль от костра по мере огня — земле
import { BURN_LAG, GAP_UP } from './burnlook.js';                // костёр растёт: за сколько пути огня вещь догорает
import { makeMarginPrint } from './marginprint.js';                          // за огнём во второй раз — тетрадный лист (margin.js)
import { OIL_GLSL, OIL_PRINT_GLSL, OIL, oilUniform } from './oilfilm.js';       // ядовитая вода: бензиновая плёнка на лужах и озере
import { WET_GLSL, POOL_GLSL, makeRain, ROOF, DRYN, BLUE } from './rainfall.js';   // дождь: мокрая земля и лужи — в шейдерах сцены, капли — поверх оттиска
import { moonAt } from './moon.js';                     // где луна в кадре: её потёки печатаются в точках кадра
import { NOON_DECL, NOON_KICK, NOON_PRINT } from './noonink.js';   // красный полдень: как киноварь берёт лист
import { makeGrain } from './grainprint.js';              // мир глазами того, кто съел спорынью (проба ?eat=): точки вместо оттиска
import { lookBook, HAND } from './looks.js';               // рисовки колец: врезка в копии шейдеров и своя печать
import { stepNear, gridOf, inkOf, tearsOf, blocksOf, dropsOf, makeTape, tapeStep, tapeSize, TAPE_LAYERS, makeWipe, wipeStep, unitOf, heatAmp, fireSide, boxOf, screenBox, winsOf, WINS, SINK, AT } from './rotprint.js';   // печать распада

// ── матрицы (по столбцам, как в GL) ──
export const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  },
  perspective(tanX, tanY, n, f) {
    return new Float32Array([1 / tanX, 0, 0, 0, 0, 1 / tanY, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
  },
  ortho(l, r, b, t, n, f) {
    return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
  },
  // вид: оси камеры r (вправо), u (вверх), f (вперёд) и глаз e
  view(r, u, f, e) {
    return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0,
      -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2], 1]);
  },
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const V3 = { cross, norm };

const LIGHT_GLSL = `
uniform vec3 uSunDir;
uniform float uAmb, uSun, uShadowOn, uShadowTexel;
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowMat;
uniform vec4 uLights[8];
uniform float uLightK[8];
float shadowAt(vec3 wp) {
  if (uShadowOn < 0.5) return 1.0;
  vec3 s = (uShadowMat * vec4(wp, 1.0)).xyz;
  if (s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0 || s.z >= 1.0 || s.z <= 0.0) return 1.0;
  float e = uShadowTexel, sum = 0.0;
  for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++)
    sum += texture(uShadow, vec3(s.xy + vec2(float(dx), float(dy)) * e, s.z));
  vec2 b = min(s.xy, 1.0 - s.xy);
  float fade = clamp(min(b.x, b.y) * 14.0, 0.0, 1.0);
  return mix(1.0, sum / 9.0, fade);
}
// выдержка — по ровной земле: она на свету всегда «1»; склон к светилу светлее, от него — темнее
float sunOn(float ndl) { return min(ndl / max(uSunDir.y, 0.2), 2.2); }
// кривая оттиска: свет и тень расходятся к краскам, растр остаётся переходам
float curve(float l) { return smoothstep(0.10, 0.85, l); }
float pointLights(vec3 wp) {
  float l = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 d = uLights[i].xyz - wp;
    float r = uLights[i].w;
    float k = max(0.0, 1.0 - dot(d, d) / (r * r));
    l += uLightK[i] * k * k;
  }
  return l;
}
float pointLightsN(vec3 wp, vec3 n) {
  float l = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 d = uLights[i].xyz - wp;
    float r = uLights[i].w, d2 = dot(d, d);
    float k = max(0.0, 1.0 - d2 / (r * r));
    l += uLightK[i] * k * k * (0.2 + 0.8 * max(dot(n, d * inversesqrt(max(d2, 1e-4))), 0.0));
  }
  return l;
}
// Сол взошёл (solrise.js): свет от его короны — далеко, а по земле и стенам от его ног идут четырнадцать лучей — широких, с резким краем; между ними
// остаётся пятая доля. Луч и промежуток равны: они там, где cos(14·угол + поворот) выше и ниже нуля; четырнадцатая степень — умножениями, без арктангенса.
// На каждом вдохе от его ног по лучам идёт кольцо: в луче оно тёмное, между лучами — светлое; у ног выходит волосом, крепнет, а к половине охвата снова сходит на нет.
// Оно только на земле (ring): стена, что стоит к нему лицом, мигнула бы вся разом.
// Не взошёл — сила ноль: счёт прежний
uniform vec4 uSolAt, uSolK;                               // корона: x, y, z и охват; сила, косинус и синус поворота лучей, радиус кольца (solrise.js waveOf)
vec2 cx(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
float solBeam(vec2 d, float ring) {
  float dd = dot(d, d), q = 1.0 - dd / (uSolAt.w * uSolAt.w);
  if (q <= 0.0) return 0.0;
  float i = inversesqrt(max(dd, 1e-3));
  vec2 z = d * i, z2 = cx(z, z), z4 = cx(z2, z2), z14 = cx(cx(cx(z4, z4), z4), z2);
  bool lit = z14.x * uSolK.y - z14.y * uSolK.z > 0.0;
  if (ring > 0.5 && abs(dd * i - uSolK.w) < min(0.3 * uSolK.w - 4.2, 9.0 - 18.0 * uSolK.w / uSolAt.w)) lit = !lit;
  return uSolK.x * q * q * (lit ? 1.0 : 0.22);
}
float solOn(vec3 wp, vec3 n) {
  vec3 d = uSolAt.xyz - wp;
  float s = solBeam(-d.xz, 0.0);
  return s > 0.0 ? s * (0.25 + 0.75 * max(dot(n, normalize(d)), 0.0)) : 0.0;
}
// огни на постройке — тоже по наклону грани, но огонь не точка: пламя величиной в четверть своего охвата. Грань, перед
// которой огонь стоит, светится и вскользь (ореол окна и жаровни на своей стене — не меньше трёх четвертей прежнего в
// четверти охвата); грань, за которой он, — в ночи (пятая доля, как у форм): к очагу лицом — в свету, спиной — во тьме,
// граница резкая
float pointLightsS(vec3 wp, vec3 n) {
  float l = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 d = uLights[i].xyz - wp;
    float r = uLights[i].w, d2 = dot(d, d), c = dot(n, d), h = 0.25 * r;
    float k = max(0.0, 1.0 - d2 / (r * r));
    float lit = c > 0.0 ? (c + h) * inversesqrt(max(d2 + 2.0 * c * h + h * h, 1e-4)) : 0.0;
    l += uLightK[i] * k * k * (0.2 + 0.8 * lit);
  }
  return l;
}
`;

// «сплошная краска» в кадре сцены (канал G): 0 — растр по яркости, 0.2 — НОЧЬ, 0.4 — КОСТЬ, 0.6 — СВЕЧА,
// 0.8 — КИНОВАРЬ, 1.0 — КИНОВАРЬ с растром (красная краска по яркости, вместо кости). Те же числа — в mesh.js (C).
// краска рисунка → яркость и «сплошная краска»
const TONE_GLSL = `
void spriteTone(vec3 c, out float lum, out float code) {
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float sat = mx > 0.001 ? (mx - mn) / mx : 0.0;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  code = 0.0;
  if (c.r > 0.66 && sat > 0.52 && c.g > 0.34 && c.g < 0.72 && c.b < 0.42) code = 0.6;
  else if (c.r > 0.5 && sat > 0.6 && c.g < 0.36 && c.b < 0.34) code = 0.8;
  lum = clamp(pow(l, 0.8) * 1.25, 0.0, 1.0);
}
`;
// тот же счёт сплошной краски, что spriteTone в шейдере (r, g, b — 0…255): для листа (main.js — много ли киновари
// на постройке, atlas.js redMass) и для проверок
export function toneCode(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > 0.001 ? (mx - mn) / mx : 0;
  if (r > 0.66 && sat > 0.52 && g > 0.34 && g < 0.72 && b < 0.42) return 0.6;
  if (r > 0.5 && sat > 0.6 && g < 0.36 && b < 0.34) return 0.8;
  return 0;
}

// проёмы в земле: где место лежит ниже земли (подвал, пропасть, чаша кратера, вода) или стоит на своей площадке,
// сетки земли нет — землю там даёт форма. Эллипсы и выпуклые многоугольники (до восьми сторон) в осях сцены
export const HOLE_N = 12;
const HOLES_GLSL = `
uniform vec4 uHoleE[${HOLE_N}];
uniform vec3 uHoleC[${HOLE_N}];
uniform vec3 uHoleP[${HOLE_N * 8}];
uniform float uHoleT[${HOLE_N}];                                         // сколько пути огню пройти дальше точки, чтобы проём там закрылся
uniform int uHoleNE, uHoleNP;
bool inHole(vec2 p, float gone) {
  for (int i = 0; i < ${HOLE_N}; i++) { if (i >= uHoleNE) break; vec2 d = (p - uHoleE[i].xy) * uHoleE[i].zw; if (dot(d, d) < 1.0) return true; }
  for (int i = 0; i < ${HOLE_N}; i++) {
    if (i >= uHoleNP) break;
    if (gone > uHoleT[i]) continue;                                        // пол над проёмом тут уже сгорел — под ногами снова земля, в пепле
    vec2 d = p - uHoleC[i].xy; if (dot(d, d) > uHoleC[i].z) continue;
    bool inside = true;
    for (int k = 0; k < 8; k++) { vec3 e = uHoleP[i * 8 + k]; if (e.x * p.x + e.y * p.y + e.z > 0.0) { inside = false; break; } }
    if (inside) return true;
  }
  return false;
}`;

// проёмы — в числа для рисовальщика (чистый счёт, проверяется в node): эллипс — середина и обратные полуоси;
// многоугольник — охват (середина, квадрат радиуса) и до восьми сторон (nx, nz, d): точка внутри, где все отрицательны.
// till — у многоугольника на месте, что горит: насколько огонь должен уйти дальше точки, чтобы проём там закрылся (пол дома сгорел)
// Лишнее сверх HOLE_N не берётся — сколько не взято, в dropped
export function packHoles({ ellipses = [], polys = [], till = [] } = {}) {
  const Hh = { ne: 0, np: 0, t: Float32Array.from({ length: HOLE_N }, (_, i) => till[i] ?? 1e9), e: new Float32Array(HOLE_N * 4), c: new Float32Array(HOLE_N * 3), p: new Float32Array(HOLE_N * 24), dropped: Math.max(0, ellipses.length - HOLE_N) + Math.max(0, polys.length - HOLE_N) };
  for (const [x, z, rx, rz] of ellipses.slice(0, HOLE_N)) { Hh.e.set([x, z, 1 / rx, 1 / rz], Hh.ne * 4); Hh.ne++; }
  for (const poly of polys.slice(0, HOLE_N)) {
    const n = Math.min(8, poly.length), cx = poly.slice(0, n).reduce((a, q) => a + q[0], 0) / n, cz = poly.slice(0, n).reduce((a, q) => a + q[1], 0) / n;
    let r2 = 0;
    for (let k = 0; k < 8; k++) {
      if (k >= n) { Hh.p.set([0, 0, -1], (Hh.np * 8 + k) * 3); continue; }
      const a = poly[k], b = poly[(k + 1) % n]; let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      let d = -(nx * a[0] + nz * a[1]); if (nx * cx + nz * cz + d > 0) { nx = -nx; nz = -nz; d = -d; }
      Hh.p.set([nx, nz, d], (Hh.np * 8 + k) * 3); r2 = Math.max(r2, (a[0] - cx) ** 2 + (a[1] - cz) ** 2);
    }
    Hh.c.set([cx, cz, r2 + 1], Hh.np * 3); Hh.np++;
  }
  return Hh;
}
// тот же счёт, что в шейдере земли (inHole): для проверок
export function inHoles(Hh, x, z) {
  for (let i = 0; i < Hh.ne; i++) { const dx = (x - Hh.e[i * 4]) * Hh.e[i * 4 + 2], dz = (z - Hh.e[i * 4 + 1]) * Hh.e[i * 4 + 3]; if (dx * dx + dz * dz < 1) return true; }
  for (let i = 0; i < Hh.np; i++) { if ((x - Hh.c[i * 3]) ** 2 + (z - Hh.c[i * 3 + 1]) ** 2 > Hh.c[i * 3 + 2]) continue; let inside = true; for (let k = 0; k < 8 && inside; k++) { const o = (i * 8 + k) * 3; if (Hh.p[o] * x + Hh.p[o + 1] * z + Hh.p[o + 2] > 0) inside = false; } if (inside) return true; }
  return false;
}

// ── костёр растёт (burn.js; weave/BURN_2026-12-27.md) ── Мир напечатан — и горит, как бумага: тлеющая кромка, за ней чёрная кайма, дальше
// пепел. У каждой точки своя мера — сколько пути осталось до неё огню; uFront — где он сейчас. burnLeft — сколько точке вещи до среза
// (минус — сгорела): B — мера, высота над землёй, рост вещи, сколько её останется (−1 — развалина: проступает там, где прежняя вещь уже
// сгорела); live — горит ли ещё. Рваный край стоит на мире (uWorld — середина сцены), а не на сцене: мир дособрался — срез на месте.
// Ничего не горит — ветка не исполняется, кадр прежний (R.frame: F.front не дан)
const BURN_GLSL = `
uniform float uFront;
uniform vec2 uWorld;
uniform vec3 uEyeB; uniform vec4 uHot[2];                                // глаз; что горит СВЕЧОЙ издали: X, Z, радиус, доля (main.js hotStep)
float bqh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float bqn(vec2 p) { vec2 i = floor(p), f = fract(p), s = f * f * (3.0 - 2.0 * f); return mix(mix(bqh(i), bqh(i + vec2(1.0, 0.0)), s.x), mix(bqh(i + vec2(0.0, 1.0)), bqh(i + vec2(1.0, 1.0)), s.x), s.y); }
float BK = 0.0;                                                     // доля пути: 0 — огонь подошёл, 1 — срез на месте
float burnLeft(vec4 B, vec2 p, out float live) {
  float H = max(B.z, 1.0), k = (uFront - B.x) / (${BURN_LAG.toFixed(1)} + H), q = clamp(k, 0.0, 1.0), keep = max(B.w, 0.0);
  live = k <= 0.0 ? 0.0 : 1.0 - smoothstep(0.98, 1.12, k); BK = k;                      // срез начинается выше вещи: занялась — ещё цела
  float u = p.x * 0.83 + p.y * 1.13, n = 0.62 * bqn(vec2(u * 0.07, B.y * 0.035)) + 0.38 * bqn(vec2(u * 0.24 + 7.0, B.y * 0.1)) - 0.5, s = q * q * (3.0 - 2.0 * q);
  if (B.w < -2.5) { live = 0.0; return B.x - uFront; }                                                       // обломок поодаль: проступает весь, точками (MODEL_FS main)
  if (B.w < -1.5) { live = 0.0; if (k <= 0.0) return 1e5; return B.y + 0.5 - (H * 1.15 + 3.0) * smoothstep(0.15, 1.0, k) - n * 5.0; }   // развалина, где прежней вещи не стояло: поднимается от земли
  return mix(H * 1.2 + 8.0, keep > 0.5 ? keep : -3.0, s) + n * mix(8.0 + 0.5 * min(H, 70.0), min(keep * 0.7, 30.0), s) - B.y + (B.w < -0.5 ? ${GAP_UP.toFixed(1)} : 0.0);
}
// толщина среза — в точках кадра: u единиц мира вблизи, но не тоньше точки и не толще пяти; лежачая вещь тлеет по рваному краю, а не вся разом
uniform float uFlare;                                                    // насколько срез толще себя самого: гость раскрыл ладонь — пожар поднялся (ember.js flareOf; 0 — как всегда)
float cutW(float left, vec3 w, float u) { vec3 f = fwidth(w); return length(vec2(dFdx(left), dFdy(left))) * clamp(u / max(max(f.x, f.y), max(f.z, 1e-4)), 1.1, 5.0) * (1.0 + uFlare); }
// чем горит срез: СВЕЧОЙ — у самых ног и у того, что горит крупнее всего вокруг (дом за спиной W); прочее тлеет КОСТЬЮ, кусок за куском: тёплых пятен в кадре — три, а
// не по одному на каждую горящую крышу. Мера — от глаза до точки, а не вдоль взгляда: повернул голову — краска та же
vec4 cutInk(vec3 w, float y, float id) {
  float far = smoothstep(130.0, 200.0, distance(w, uEyeB)); for (int i = 0; i < 2; i++) if (distance(w.xz, uHot[i].xy) < uHot[i].z) far = min(far, 1.0 - uHot[i].w);
  vec2 p = w.xz + uWorld; return bqh(floor(vec2(p.x * 0.83 + p.y * 1.13, y) * 0.14)) < far ? vec4(1.0, 0.4, id, 1.0) : vec4(0.9, 0.6, id, 0.0);
}
// копоть: у среза черно, ниже — потёками; доля прежнего тона краски. Ложится не вдруг: пока огонь только подошёл, вещь прежняя
float sootOf(float left, vec2 p, float y) { return mix(1.0, mix(0.10, 0.76, smoothstep(1.0, 50.0, left)) * (0.58 + 0.66 * bqn(vec2((p.x * 0.83 + p.y * 1.13) * 0.21, y * 0.025))), smoothstep(0.0, 0.4, BK)); }
`;

const TERRAIN_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in float aB;                                     // мера огня (burn.js burnAt)
uniform mat4 uVP;
uniform vec4 uToneRect;
out vec3 vW; out vec3 vN; out vec2 vUV; out float vB;
void main() {
  vW = aPos; vN = aNrm; vB = aB;
  vUV = (aPos.xz - uToneRect.xy) * uToneRect.zw;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

const TERRAIN_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUV; in float vB;
layout(location=0) out vec4 o;
uniform sampler2D uTone, uDecal;
uniform highp sampler2D uHeight;
uniform vec2 uHN;
uniform float uHasDecal, uHasHeight, uNight, uStep, uLines;
#ifdef NIGHT_ROAD
// ночная дорога (Г7, слово автора 22.12; terrain.js toneCanvas road): полотно дорог яруса, три слоя — uRoad: доля полотна в точке
// (ширина и рука пера — от мира, вода режет), uRoadDay: дневная полоса — где дорога легла в тон, uLand: земля без дорог в узлах
// яруса. uNR: x — кромки (edges, both), y — тон полотна ночью (surface, both — NIGHT_ROAD_TONE; edges — тон дороги ROAD_TONE),
// z — ночь дороги (0 днём … 1 ночью: nightRoadKey — по свету кадра), w — у яруса есть полотно
uniform sampler2D uRoad, uRoadDay, uLand;
uniform vec4 uNR;
uniform float uScan;                                       // съел спорынью до конца: сканеру нужна кромка дороги
uniform vec2 uNRo;                                         // середина сцены в мире (x, y·ZS): перо стоит на мире, а не на сцене
float nrHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
#endif
// высота для горизонталей — гладко между узлами сетки (кубический сплайн четырьмя выборками):
// по треугольникам сетки линия у самых ног шла бы ломаной
float heightSmooth(vec2 uv) {
  vec2 size = uHN + 1.0, st = (uv * uHN + 0.5) - 0.5;
  vec2 f = fract(st), i = floor(st);
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f * f - 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (w1 / g0 - 1.0 + i + 0.5) / size, h1 = (w3 / g1 + 1.0 + i + 0.5) / size;
  return (texture(uHeight, vec2(h0.x, h0.y)).r * g0.x + texture(uHeight, vec2(h1.x, h0.y)).r * g1.x) * g0.y
       + (texture(uHeight, vec2(h0.x, h1.y)).r * g0.x + texture(uHeight, vec2(h1.x, h1.y)).r * g1.x) * g1.y;
}
${LIGHT_GLSL}
${TONE_GLSL}
${HOLES_GLSL}
${BURN_GLSL}
${LAND_GLSL}
${WET_GLSL}
${POOL_GLSL}
${OIL_GLSL}
uniform float uBurn, uBreath;                                       // горит ли что-то на этом ярусе (2 — горит, а земля позади огня прежняя: сгоревшее видно целым, eatghost.js); дыхание углей, 0…1
void main() {
  if (inHole(vW.xz, uBurn > 0.5 ? uFront - vB : -1e9)) discard;
  float tone = texture(uTone, vUV).r;
#ifdef NIGHT_ROAD
  // одна выборка полотна — светлоте, срезу горизонталей и кромке: они в приводке (рука пера и ширина — уже в полотне, от мира).
  // Ночью дневной полосы нет — под ней земля, а дорогу кладёт полотно: своей светлотой (surface, both), лунный свет печатает её
  // растром, или тоном дороги (edges). Ночь дороги nk днём — ноль: тон, горизонтали и кромки — как без ночной дороги. Жребий пера —
  // по точке мира wp, а не сцены: мир дособирается вокруг идущего, а штрихи и срез стоят на своих местах
  float nk = uNR.z, road = 0.0, dayRoad = 0.0;
  vec2 wp = vW.xz + uNRo;
  if (uNR.w > 0.5) {
    road = texture(uRoad, vUV).r;
    // земля в узлах — та же картинка узлов, что легла под тон (узлы на углах клеток: terrain.js toneCanvas). Дневная полоса легла
    // в тон серым 128 поверх земли с долей g (и на краю, в долю точки), — снимается ровно она: тон + g·(земля − 128), без каймы.
    // Светлее легла одна, у тропы от двери дома (terrain.js toneInk): от неё остаётся до 0,06 тона, где полотно её не закрыло
    float land = texture(uLand, (vUV * uHN + 0.5) / (uHN + 1.0)).r;
    dayRoad = texture(uRoadDay, vUV).r;
    tone += nk * dayRoad * (land - 128.0 / 255.0);
    tone = mix(tone, uNR.y, nk * road);
  }
  float roadW = fwidth(road);
  // дорога легла поверх рельефа: ночью горизонтали на полотне сходят — точка за точкой, по свету
  bool cut = road > 0.5 && nrHash(floor(wp * 1.5) + 3.7) < nk;
#endif
  vec3 n = normalize(vN);
  float ndl = max(dot(n, uSunDir), 0.0);
  float sh = shadowAt(vW + n * 0.8);
  float direct = sunOn(ndl) * sh;
  float code = 0.0;
  if (uHasDecal > 0.5) {
    vec4 dc = texture(uDecal, vUV);
    if (dc.a > 0.5) { float dl; spriteTone(dc.rgb / dc.a, dl, code); tone = dl; }
  }
  // гарь: за кромкой — черно, дальше — пепел: редкие светлые хлопья по чёрному; дорога не горит — только сереет. back — сколько единиц
  // пути огонь уже прошёл дальше этой точки (кромка рваная), foot — точка кадра в единицах земли
  float back = -1.0, foot = 1.0, slope = 0.0, tear = 0.0;          // slope, tear — наклон рваной кромки и самой меры в точке кадра: производные считаются вне ветвей
  if (uBurn > 0.5) {
    vec2 bp = vW.xz + uWorld; foot = max(fwidth(vW.x), fwidth(vW.z));
    float bB = landB(vB); back = landB(uFront) - bB + (bqn(bp * 0.085) - 0.5) * 15.0 + (bqn(bp * 0.31) - 0.5) * 5.0; slope = length(vec2(dFdx(back), dFdy(back))); tear = length(vec2(dFdx(bB), dFdy(bB)));
    if (back > 0.0) {
      float flake = smoothstep(0.5, 0.85, bqn(bp * 0.8) * 0.55 + bqn(bp * 0.23 + 5.0) * 0.45), 
        // у колец 3–5 печать темнее (нож, гравюра, растр): днём хлопья светлее, иначе на гари не отличить дня от ночи
        dim = smoothstep(${(RING_EDGE[2] - 60).toFixed(1)}, ${(RING_EDGE[2] + 60).toFixed(1)}, vB) * (1.0 - smoothstep(${(RING_EDGE[5] - 60).toFixed(1)}, ${(RING_EDGE[5] + 60).toFixed(1)}, vB)) * (1.0 - uNight),
        ash = 0.08 + smoothstep(10.0, 190.0, back) * (0.1 + (0.26 + 0.4 * dim) * flake), way = 0.0;
#ifdef NIGHT_ROAD
      way = max(dayRoad, road);                                      // дорога не горит — только сереет
#endif
      if (uBurn < 1.5) { code = 0.0; tone = mix(min(tone, ash), tone * 0.62, way); }
    }
  }
  // дождь (rainfall.js): первые капли ложатся тёмными точками, потом темнеет вся земля; под крышей и у костра сухо. gl — лужа: глубже нуля — вода
  vec2 gl = vec2(-1.0, 0.0); float glw = 1.0, wfoot = 1.0; vec2 wq = vW.xz + uWorld;
  if (uWet.x > 0.001) {
    gl = pool(wq, uWet.x, n.y); glw = fwidth(gl.x); wfoot = max(fwidth(vW.x), fwidth(vW.z));
    if (openSky(vW) < 0.5) gl.x = -1.0;
    else {
      vec2 c0 = floor(wq / 2.6), in0 = fract(wq / 2.6) - 0.5 - (vec2(bqh(c0 + 11.0), bqh(c0 + 29.0)) - 0.5) * 0.5;
      float spot = bqh(c0 + 3.0) < uWet.x * 5.0 && dot(in0, in0) < 0.05 + 0.1 * bqh(c0 + 7.0) ? 1.0 : 0.0;
      if (code < 0.1) tone *= 1.0 - 0.27 * max(spot, smoothstep(0.1, 0.42, uWet.x));
    }
  }
  // лучи Сола (solBeam): по золе свет виден и сам — гарь под ним сереет, как на солнце
  float lum = curve(tone * (uAmb + greySky(vW, n) + uSun * direct + pointLights(vW)) + (uSolK.x > 0.0 ? solBeam(vW.xz - uSolAt.xz, 1.0) * (0.34 + 0.7 * tone) : 0.0));
  // горизонтали — как в земле штрихом (render/etch.js): по тёмному — костью («костяная штриховка
  // по чёрному»), по полутени — тёмные; освещённое — чистая земля. Гуще, чем через точку, — не линией, а тоном
  if (code < 0.1 && uLines > 0.5) {
    float hh = uHasHeight > 0.5 && vUV.x > 0.0 && vUV.x < 1.0 && vUV.y > 0.0 && vUV.y < 1.0 ? heightSmooth(vUV) : vW.y;
    float hs = hh / uStep, fw = fwidth(hs);
    float dist = abs(fract(hs + 0.5) - 0.5) / max(fw, 1e-6);
#ifdef NIGHT_ROAD
    if (cut) {}
    else
#endif
    if (lum < 0.42) {
      if (fw < 0.40) { if (dist < 0.5) code = 0.4; }
      else lum = mix(lum, 1.0, min(0.5, fw) * 0.5);
    } else if (lum < 0.8) {
      if (fw < 0.40) { if (dist < 0.5) code = 0.2; }
      else lum *= 1.0 - min(0.5, fw) * 0.6;
    }
  }
#ifdef NIGHT_ROAD
  // кромки — той же линией, что горизонтали: в точку шириной, костью по тёмному, НОЧЬЮ по светлому; перо сухое — линия рвётся
  // штрихами (клетки мира по пять точек). Жребий пера один, и нажим полный уже с шестой доли ночи дороги: на закате и восходе
  // светлеющее полотно на несколько секунд равно земле по светлоте (nk 0,15–0,4: песок юга, позже всех — снег), и дорогу держит
  // контур. Днём (nk 0) кромок нет. По светлой земле — только в смену света: к ночи НОЧЬ сходит (nk 0,7–0,9), и у костра и ламп
  // кадр ночи прежний
  if (uNR.x > 0.5 && code < 0.1 && roadW > 1e-4 && abs(road - 0.5) < 0.5 * roadW) {
    float pen = 0.88 * min(1.0, nk * 6.0);
    if (lum >= 0.42) pen *= clamp((0.9 - nk) * 5.0, 0.0, 1.0);
    if (nrHash(floor(wp / 5.0) + 11.0) < pen) code = lum < 0.42 ? 0.4 : 0.2;
  }
#endif
  // лужа: у подлинника — дневное небо, у оттиска — бензин (oilfilm.js: дождь токсичный, а отражение не копируется); кромка — линией
  if (gl.x > 0.0 && (back < 0.0 || uBurn > 1.5)) {
    vec2 rc = floor(wq / 7.0); float rt = uWet.z / 1.3 + bqh(rc + 2.7) * 7.0, rn = floor(rt), ra = rt - rn;
    vec2 rm = (rc + 0.5 + (vec2(bqh(rc + rn * 0.71 + 5.0), bqh(rc + rn * 0.53 + 9.0)) - 0.5) * 0.5) * 7.0;
    bool rim = gl.x < glw * 1.25, blue = oilOwn() > 0.5 && gl.x > uOil[0].x * (0.7 + 0.6 * bqn(wq * 0.19 + 3.0)),        // у подлинника плёнка — каймой; кончился — затягивает небо, край рваный
         wave = blue && bqh(rc + rn * 0.37 + 1.9) < uWet.y * 0.9 && abs(distance(wq, rm) - ra * 3.3) < max(0.13, wfoot * 0.55) && bqh(floor(gl_FragCoord.xy) + 0.5) > ra * ra;
    if (rim) code = lum < 0.42 ? 0.4 : 0.2;                              // кромка: на тёмной земле — костью, иначе чёрную воду ночью не видно
    else if (wave) code = 0.2;
    else { o = blue ? vec4(dayTone(vW, uEyeB), 0.66, 0.0, 0.0) : vec4(oilAt(wq, normalize(vW - uEyeB), gl.x, max(smoothstep(0.02, 0.3, gl.x), 0.85 * oilOwn()), oilLight(uAmb + greySky(vW, n) + uSun * direct, oilLamps(vW) + oilGlint(vW, normalize(vW - uEyeB))), wfoot, uWet.y), 0.69, 0.0, 0.0); return; }
  } else if (uWet.y < 0.004 && uWet.x > 0.001 && back < 0.0 && openSky(vW) > 0.5) {
    // высыхает — разводы: нитки той же краски там, где стояла вода, ступенька за ступенькой; со всей землёй и сходят
    vec2 g1 = pool(wq, uOil[0].y, n.y); float st = g1.x / 0.13, ws = clamp(wfoot * 0.5, 0.04, 0.3);
    if (g1.x > 0.0 && abs(fract(st) - 0.5) < ws && bqn(wq * 0.45 + floor(st) * 7.0) > 0.44 && bqh(floor(gl_FragCoord.xy) + 3.0) < smoothstep(0.0, 0.3, uWet.x) * smoothstep(0.05, 0.6, oilLight(uAmb + greySky(vW, n) + uSun * direct, oilLamps(vW))) * (1.0 - smoothstep(0.35, 0.9, wfoot))) { o = vec4(oilPack(mod(floor(st) * 2.0 + floor(4.0 * bqn(wq * 0.23 + 9.0)), 6.0), 0.49), 0.69, 0.0, 0.0); return; }
  }
  // тлеющая кромка — нитка СВЕЧИ по земле: в точках кадра, а не в единицах мира — вблизи не толще четырёх, вдали не тоньше одной (огонь видно издали, как и
  // край); за ней гаснут угли: дышат, как костёр, и чем дальше огонь, тем их меньше. На крутом склоне углей нет: там клетка углей встала бы столбиком
  if (uBurn > 0.5 && back > -1.0) {
    float w = slope * clamp(0.7 / foot, n.y < 0.6 ? 2.2 : 1.2, 3.5),                                   // по наклону самой рваной кромки: где она ложится полого, линия не расплывается пятном; на отвесной стене — не тоньше двух точек, иначе рвётся
          rip = tear / max(foot, 1e-4);                                                                // на черте городка мера рвётся (городок догорел давно, кольцо — сейчас): кромки там нет
    if (back >= 0.0 && back < w && rip < 6.0) { o = vec4(0.9, 0.6, 0.0, 0.0); return; }
    if (back > 0.0 && back < 110.0 && foot < 1.2 && n.y > 0.82) {
      vec2 q = (vW.xz + uWorld) / 1.15, cell = floor(q), in1 = fract(q) - 0.5 - (vec2(bqh(cell + 5.0), bqh(cell + 8.0)) - 0.5) * 0.55;
      float h = bqh(cell + 3.1), hot = h - 0.962 - back * 0.00036 + 0.012 * (uBreath - 0.5) * step(0.5, bqh(cell + 17.0)), r = 0.07 + 0.17 * bqh(cell + 9.0);
      if (hot > 0.0 && dot(in1, in1) < max(r * r, foot * foot * 0.09)) { o = vec4(0.9, back < 70.0 || h > 0.99 ? 0.6 : 0.8, 0.0, 0.0); return; }
    }
  }
#ifdef NIGHT_ROAD
  if (uScan > 0.5 && code < 0.5 && max(road, dayRoad) > 0.5) { o = vec4(lum, code, 0.5, 1.0); return; }      // печать точками (grainprint.js): полотно — своей гранью, и у дороги есть кромка
#endif
  o = vec4(lum, code, 0.0, code > 0.5 ? 0.0 : 1.0);
}`;

const DEPTH_FS = `#version 300 es
precision highp float;
void main() {}`;

const TERRAIN_DEPTH_FS = `#version 300 es
precision highp float;
in vec3 vW;
${HOLES_GLSL}
void main() { if (inHole(vW.xz, -1e9)) discard; }`;

const CARD_VS = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aPosW;
layout(location=2) in vec4 aBox;
layout(location=3) in vec4 aUV;
uniform mat4 uVP;
uniform vec3 uCam;
uniform float uToLight;
${LIGHT_GLSL}
out vec2 vUV; out float vLight; flat out vec4 vBurn; out vec2 vBw;             // мера огня у опоры, —, рост, 0; vBw — вдоль карточки и высота на ней
void main() {
  vec3 base = aPosW.xyz;
  float a = aBox.z;
  vec3 d = vec3(sin(a), 0.0, cos(a));
  d = normalize(d + vec3(1e-5, 0.0, 0.0));
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), d));
  vec3 w = base + right * (aCorner.x * aPosW.w) + vec3(0.0, aBox.y + aCorner.y * aBox.x, 0.0);
  vUV = vec2(mix(aUV.x, aUV.z, aCorner.x + 0.5), mix(aUV.w, aUV.y, aCorner.y));
  // свет — один на карточку: у опоры, чуть к светилу (карточка сама себя не затеняет)
  vec3 probe = base + vec3(0.0, min(aBox.x * 0.5, 14.0), 0.0) + uSunDir * (aPosW.w * 0.5 + 3.0);
  float wrap = 0.6 + 0.8 * max(dot(d, normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(1e-5, 0.0, 0.0))), 0.0);
  vLight = uAmb + uSun * wrap * shadowAt(probe) + pointLights(base + vec3(0.0, min(aBox.x * 0.5, 14.0), 0.0));
  if (uSolK.x > 0.0) vLight += solBeam(base.xz - uSolAt.xz, 0.0) * 0.7;
  bool stone = aBox.w > 5e4 && aBox.w < 5e8;                       // каменное (мера + 1e5): только чернеет
  vBurn = vec4(aBox.w == 0.0 ? 1e9 : stone ? aBox.w - 1e5 : aBox.w, 0.0, aBox.x, stone ? aBox.x * 1.3 : 0.0); vBw = vec2(aCorner.x * aPosW.w + base.x * 0.7 + base.z * 0.9, aCorner.y * aBox.x);
  gl_Position = uVP * vec4(w, 1.0);
}`;

const CARD_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vLight; flat in vec4 vBurn; in vec2 vBw;
layout(location=0) out vec4 o;
uniform sampler2D uAtlas;
uniform float uBurn;
${TONE_GLSL}
${BURN_GLSL}
void main() {
  vec4 t = texture(uAtlas, vUV);
  float fw = fwidth(vBw.y);
  if (t.a < 0.4) discard;
  float lum, code;
  spriteTone(t.rgb / t.a, lum, code);
  if (uBurn > 0.5 && uFront > vBurn.x) {                             // трава и мелочь поля сгорают дотла
    float live, left = burnLeft(vec4(vBurn.x, vBw.y, vBurn.z, vBurn.w), vec2(vBw.x, 0.0), live);
    if (left < 0.0) discard;
    if (live > 0.0 && left < max(0.5, 1.2 * fw)) { o = vec4(0.9, 0.6, 0.0, 0.0); return; }
    lum *= sootOf(left * 3.0, vec2(vBw.x, 0.0), vBw.y); code = 0.0;
  }
  o = vec4(smoothstep(0.10, 0.85, lum * vLight), code, 0.0, code > 0.5 ? 0.0 : 1.0);
}`;

const CARD_DEPTH_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vLight; flat in vec4 vBurn; in vec2 vBw;
uniform sampler2D uAtlas;
uniform float uBurn;
${BURN_GLSL}
void main() { if (texture(uAtlas, vUV).a < 0.4) discard; float live; if (uBurn > 0.5 && uFront > vBurn.x && burnLeft(vec4(vBurn.x, vBw.y, vBurn.z, vBurn.w), vec2(vBw.x, 0.0), live) < 0.0) discard; }`;

// объём из рисунка: рисунок выдавлен в толщину (как вещь из бумаги — в брусок)
const SOLID_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUV;
layout(location=3) in float aMat;                                   // как лежит штрих на части (archvol.js matClass); у рисунка в толщину — 0
layout(location=4) in vec4 aBurn;                                   // огонь: мера, высота, рост, остаток (burn.js burnVerts); без него — uBurn 0
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec2 vUV; flat out float vMat; out vec4 vBurn;
void main() { vW = aPos; vN = aNrm; vUV = aUV; vMat = aMat; vBurn = aBurn; gl_Position = uVP * vec4(aPos, 1.0); }`;

// сухое перо по суткам — один счёт у штриха форм (MODEL_FS) и у штриха построек (SOLID_FS bstroke):
// в кадре одно перо, к ночи пропуски на линиях тех и других
const PEN_GLSL = `
uniform float uDry;                                                 // перо по суткам (plate.js penDry): 0 — днём, 1 — к утру исписалось
const float DOTS = 0.035;                                           // доля пропусков у совсем сухого пера — как в плоской игре (src/render/pen.js)
float ph(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// сухое перо: 0 — на линии семейства f здесь пропуск. Клетка поперёк — шаг w линий своего семейства, вдоль линии (по a) —
// в две-четыре точки; лежит на вещи, не на стекле. ga — fwidth(a): его считают вне ветвей
float penKeepW(float f, float a, float w, float ga) {
  if (uDry <= 0.02) return 1.0;
  float wa = exp2(ceil(log2(max(ga, 1e-6) * 2.0)));
  return ph(vec2(floor(f / w + 0.5), floor(a / wa))) < DOTS * uDry ? 0.0 : 1.0;
}
`;

const SOLID_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUV; flat in float vMat; in vec4 vBurn;
layout(location=0) out vec4 o;
uniform sampler2D uAtlas;
uniform float uOwn;                                                  // объём постройки из плана: грань, стоящая к солнцу спиной, своей тенью не гасится
uniform float uRedNight;                                             // ночь, а на постройке киноварь массой (atlas.js redMass): её печатает тон, не сплошная краска
uniform float uStroke;                                               // кольцо постройки из плана — семья штриха (вопрос 2, слово автора 20.12); 0 — растром (?bstroke=0)
uniform vec4 uInk[18];                                               // доля кости носителя кадра P(v) (proto3d/inktone.js): [0…8] — новый, [9…17] — прежний; v = i / 32
uniform float uMedLine, uResY;                                       // новый носитель — выше строки uMedLine (доля кадра сверху), как в оттиске; uResY — высота кадра
uniform float uLow;                                                  // низкий ключ кадра (lowKey): 0 — день под солнцем, 1 — ночь
uniform float uFogD, uFogLum;                                        // туман оттиска (POST_FS): даль тянет тон к uFogLum — и растр, и штрих
uniform int uRevealN;
uniform vec4 uReveal[4];
${LIGHT_GLSL}
${TONE_GLSL}
${PEN_GLSL}
// ── штрих на постройке из плана (вопрос 2 записки weave/EPOCH_DRAWING_2026-12-19.md; слово автора 20.12: «Всем кольцам
// со своей семьёй штриха»): на гранях в тени линии лежат на вещи, в мировых мерах; шаг — как у форм (MODEL_FS): от HW0
// удваивается, пока линии на экране не разойдутся на ht точек. Тон штриха — не краска атласа × свет, а то, что из неё
// напечатал бы оттиск: доля кости P(v) носителя кадра (proto3d/inktone.js — те же пороги, та же строка шва; носитель идёт
// за кольцом камеры, а не постройки). Ночи в штрихе D = 1 − P(v), и печать вровень с растром (слово 20.12: «выровняю
// кольцо 5 (сейчас оно светлее растра)»). Линия не уже точки и просвет не уже точки: где вышли бы тоньше, тон держит
// густота — не каждый ряд (по месту ряда в мире), — и на ходу тонкое не мерцает. Линия и бумага уходят в оттиск тоном 0
// или 1: при любом носителе это ночь и кость, а вдали их, как растр, съедает туман. Семья — по кольцу; тёплое не
// штрихуется, стекло — тоже (на нём полоса неба). ?bstroke=0 — постройки растром, как было до штриха (для сравнения)
const float HW0 = 0.3;
// глухая тень колец 7–9: штрих остаётся только в ней, прочее печатает носитель (слово 20.12: «Кольца 7–9 — мягко, по
// записке: штрих остаётся только в глухой тени»); с неё же у резца (кольцо 4) встаёт второй ряд накрест. Как прежние
// глухие пороги колец 3 и 5 (0,8 и 0,85)
const float DEEP7 = 0.85;
// общий штрих делит тон пополам: до середины — одна семья, гуще — вторая, косая, поверх; с того же тона у форм встаёт
// косой ряд (MODEL_FS strokes(f2, (D − 0.5) · 1.7))
const float SPLIT = 0.5;
// глухая тень семей, кроме камешков и ножа: бумага — ночь, по ней кость линиями. Днём кости в них — тон носителя (нет её у
// растра — чистая ночь); ночью у колец 1–6 — свой ночной приём (как у форм: стены в тени читаются), у колец 7–9 — тон носителя
const float DARK = 0.94;
const float PEB = 2.5;                                              // шаг камешков (кольцо 2), точек
const float HT4 = 2.0;                                              // резец (кольцо 4): шаг-основа не меньше двух точек (burin)
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// шаг решётки в мире; g — приращение меры на точку экрана
float stepOf(float g, float ht) { return HW0 * exp2(max(0.0, ceil(log2(max(g, 1e-6) * ht / HW0)))); }
// ряды семейства f: шаг w, вход новых (нечётных) рядов k (0 — сразу после смены шага, 1 — вошли все); m — номер старого
// (чётного) ряда на шаге 2w — он же ряд прежнего шага; n — номер ближнего нового ряда на шаге w (нечётный); e, o — отступ
// точки от старого и от нового ряда в долях полупериода 2w (0 — середина линии). На этом счёте лежит всё, что сидит на
// рядах (швы, рваность, «каждая пятая»): старый ряд до конца перехода несёт своё с прежнего шага, новое входит с k, каждое
// в свой черёд. Поэтому на смене шага не прыгают ни линии, ни то, что на них
void rows(float f, float g, float ht, out float w, out float k, out float m, out float n, out float e, out float o) {
  w = stepOf(g, ht); k = smoothstep(ht, ht * 1.5, w / max(g, 1e-6));
  float q = f / (2.0 * w);
  m = floor(q + 0.5); n = 2.0 * floor(q) + 1.0; e = abs(q - m) * 2.0; o = abs(fract(q) - 0.5) * 2.0;
}
// шаг семьи по тону: линия не уже точки — к свету ряды реже (тон держит густота), просвет не уже точки — к тени тоже реже,
// а линии толще: шаг-основа ht растёт до 1 / D и до q / (1 − D) точек (q — запас под рваность и швы). Шаг меняется по тону
// тем же переходом, что с расстоянием (новые ряды входят, старые отдают им толщину), — рисунок не прыгает ни на ходу, ни по
// грани. Тоньше 1/64 доли просвет не выходит — там ночь сплошная
float htOf(float ht, float D, float q) { return min(max(max(ht, 1.0 / max(D, 0.016)), q / max(1.0 - D, 0.016)), 64.0); }
// семейство f, ночи — доля D: ширина линии — доля шага (тон держит толщина); на смене шага новые линии (нечётные) входят,
// старые отдают им толщину — ни тон, ни рисунок не прыгают. Линия тоньше точки — в точку, но не вся: новый ряд входит
// густотой, кусками по восемь шагов вдоль ряда (a — мера вдоль; какие куски — по месту в мире, hsh); на концах шага линии
// не тоньше точки (шаг — не меньше 1 / D), там жребия нет. salt — своя семья: пропуски не совпадают. Сухое перо рвёт линию
// клеткой шага-основы ht (ga — шаг меры вдоль на точку), а не шага, выросшего по тону: к тени он доходит до десятков точек,
// и перо резало бы стену столбами. В глухой тени (D > DARK) пера нет: пропуск в почти сплошной массе линий печатался
// костяной палкой (проверка 20.12, вблизи стен кольца 3); в сплошной ночи нет и линий
float lineD(float f, float g, float ht, float D, float a, float ga, float salt) {
  if (D > 0.984) return 1.0;
  float hs = htOf(ht, D, 1.0), w, k, m, n, e, o; rows(f, g, hs, w, k, m, n, e, o);
  float s = w / max(g, 1e-6), wo = 2.0 * D * (1.0 - 0.5 * k) * s, wn = D * k * s;
  return (wo >= 1.0 ? e * s < 0.5 * wo : e * s < 0.5 && hsh(vec2(2.0 * m * w, salt)) < wo)
    || (wn >= 1.0 ? o * s < 0.5 * wn : o * s < 0.5 && hsh(vec2(n * w, floor(a / (8.0 * w)) + salt)) < wn) ? (D > DARK ? 1.0 : penKeepW(f, a, stepOf(g, ht), ga)) : 0.0;
}
// кольцо 4 — резец по форме (записка, §3: «к тени линия толстеет до двух точек (тоньше точки линии в оттиске нет), в глухой
// тени — второй ряд накрест»). На свету линия — в точку (шаг-основа 0,5 / D), к тени толстеет: старый ряд — 2 D ht точки, новые
// ряды входят за всю октаву (их краска 2 D (s − ht), тоньше точки — в точку густотой) и к её концу догоняют старые; тон — D.
// Шаг-основа не меньше HT4 = 2 точек: просвет, ушедший в точку, не может съесть соседнюю линию тоньше точки только при таком
// шаге (между двумя точками кости — не меньше точки чернил), поэтому линия толстеет до двух точек к D = 0,5, а гуще — до 4 D.
// Тоньше двух точек линию при таком тоне и при точке кости между линиями не напечатать: две точки чернил и точка кости дают
// тон не гуще 2/3, а шаг на ходу меняется вдвое (октава). Где просвет вышел бы уже точки, он уходит в точку и зарастает: на
// его месте точка кости — не у каждого куска ряда (по месту в мире), доля — его ширина, тон тот же; точка не заходит в линию
// глубже, чем оставляет ей точку. Пока новый ряд в куске не лёг, просвет один — на месте нового ряда, той же меры и того же
// жребия, что просвет между рядами в конце прежней октавы: на смене шага не прыгает. Ближе, чем шаг доходит до HW0, линия
// растёт с вещью, как у всех семей. В глухой тени (D > DARK) пера нет, в остальных линиях оно рвёт клеткой шага-основы HT4
float burinHt(float D) { return min(max(HT4, 0.5 / max(D, 0.008)), 64.0); }
float burin(float f, float g, float D, float a, float ga, float salt) {
  if (D > 0.984) return 1.0;
  float hs = burinHt(D), w, k, m, n, e, o; rows(f, g, hs, w, k, m, n, e, o);
  float s = w / max(g, 1e-6), wo = max(2.0 * D * hs, D * s), wn = 2.0 * D * s - wo;   // старый ряд и краска новых (вдали от HW0 — поровну)
  float pc = floor(a / (4.0 * w)), sg = salt + 0.37;                        // кусок ряда — четыре шага (жребий нового ряда и просветов)
  bool on = wn >= 1.0 || hsh(vec2(n * w, pc + salt)) < wn;                  // новый ряд в этом куске лёг (тоньше точки — в точку)
  // u — от места нового ряда, r — от него до края старой линии; просвет gp — между старой и новой линией или, пока новой нет, один
  float u = o * s, r = s - 0.5 * wo, hn = on ? max(0.5 * wn, 0.5) : 0.0, gp = on ? r - hn : 2.0 * r;
  bool ink = gp >= 1.0 || wo < 1.0
    ? (wo >= 1.0 ? e * s < 0.5 * wo : e * s < 0.5 && hsh(vec2(2.0 * m * w, salt)) < wo) || u < hn
    : on ? gp <= 0.0 || abs(u - min(max(0.5 * (hn + r), 1.0), s - 1.0)) >= 0.5 || hsh(vec2((n + (f > n * w ? 0.5 : -0.5)) * w, pc + sg)) >= gp
    : u >= 0.5 || hsh(vec2(n * w, floor(a / (8.0 * w)) + sg)) >= (gp - wn) / (1.0 - wn);
  return ink ? (D > DARK ? 1.0 : penKeepW(f, a, stepOf(g, HT4), ga)) : 0.0;
}
// кольцо 2 — ряды камешков: ряд — линия семейства f, ширина — по темноте; шов — точка поперёк ряда (вдоль него мера a):
// камешек — в три шага своего ряда, через ряд вразбежку. Старый ряд держит швы прежнего шага (камешек 6w, вразбежку по m),
// его камешки колются надвое — каждый в свой черёд по k; новый ряд входит со своими швами. Шов узнаётся по месту в мире
// (hsh от его меры и высоты ряда) — на смене шага он тот же. Камешек короче трёх точек не прочесть: швы редеют, каждый в
// свой черёд, а ряд остаётся. Точку, которую шов вынимает из ряда, ряд добирает шириной — тон тот же. Раствор между рядами
// не уже точки: к тени ряды реже и толще (шаг — с запасом под швы), а где добирать шириной уже некуда, швы редеют — в ночи
// шов зарастает. Сухое перо — клеткой шага-основы ht, как у lineD; в глухой тени (D > DARK) его нет
float pebble(float f, float g, float ht, float a, float ga, float D) {
  if (D > 0.984) return 1.0;
  float hs = htOf(ht, D, 1.2), w, k, m, n, e, o; rows(f, g, hs, w, k, m, n, e, o);
  float pen = D > DARK ? 1.0 : penKeepW(f, a, stepOf(g, ht), ga);            // сухое перо — клеткой шага-основы; в глухой тени его нет
  float L = 3.0 * w, Lp = L / max(ga, 1e-6), s = w / max(g, 1e-6);           // камешек нового ряда: в мире и в точках
  float seeE = D > 0.9 ? 0.0 : smoothstep(2.0, 4.0, mix(2.0, 1.0, k) * Lp), seeO = D > 0.9 ? 0.0 : smoothstep(2.0, 4.0, Lp);
  float cut = ((1.0 - 0.5 * k) * seeE * 0.5 * (1.0 + k) + 0.5 * k * seeO) / max(Lp, 1.0);   // доля ряда под швами
  float cutMax = max(0.0, 1.0 - D / max(1.0 - 1.0 / hs, 1e-3));              // больше — раствор вышел бы уже точки (по шагу-основе: на ходу не мигает)
  if (cut > cutMax) { float r = cutMax / cut; seeE *= r; seeO *= r; cut = cutMax; }
  float Dc = min(D / (1.0 - min(cut, 0.5)), 1.0), wo = 2.0 * Dc * (1.0 - 0.5 * k) * s, wn = Dc * k * s;
  // ряд тоньше точки — в точку, камешками через один по густоте (камешек узнаётся по месту в мире)
  bool ev = wo >= 1.0 ? e * s < 0.5 * wo : e * s < 0.5 && hsh(vec2(floor(a / L) * L + 1.7, 2.0 * m * w)) < wo;
  if (!ev && !(wn >= 1.0 ? o * s < 0.5 * wn : o * s < 0.5 && hsh(vec2((floor(a / L - 0.5) + 0.5) * L + 1.7, n * w)) < wn)) return 0.0;
  float t = a / L - (ev ? 0.0 : 0.5), j = floor(t);
  if (fract(t) * Lp >= 1.0) return pen;
  float ix = (j + (ev ? 0.0 : 0.5)) * L, iy = (ev ? 2.0 * m : n) * w;      // шов в мире: мера вдоль ряда и высота ряда
  bool on = ev ? hsh(vec2(ix, iy)) < seeE && (mod(j - m, 2.0) < 0.5 || hsh(vec2(ix + 7.31, iy)) < k) : hsh(vec2(ix, iy)) < seeO;
  return on ? 0.0 : pen;
}
// кольцо 3 — рез ножа по рядам: ширина по темноте и рваная — кусками по четыре шага своего ряда. У старого ряда куски
// прежнего шага (8w) переходят в свои (4w) смесью по k, у нового — сразу свои: на смене шага рваность та же. Чем темнее,
// тем ровнее рез (рваный кусок оставляет хотя бы половину своего просвета), к тени ряды реже — просвет становится белым
// резом по чёрному, не уже точки. Сухое перо — клеткой шага-основы ht, как у lineD (ga — шаг меры вдоль на точку): по
// выросшему шагу оно ставило на чёрных стенах костяные столбики; в глухой тени (D > DARK) его нет
float gouge(float f, float g, float ht, float a, float ga, float D) {
  if (D > 0.984) return 1.0;
  float hs = htOf(ht, D, 2.0), w, k, m, n, e, o; rows(f, g, hs, w, k, m, n, e, o);
  float amp = min(0.4, 0.5 * (1.0 - D) / max(D, 1e-3)), s = w / max(g, 1e-6);
  float rE = 1.0 + amp * (2.0 * mix(hsh(vec2(m, floor(a / (8.0 * w)))), hsh(vec2(2.0 * m, floor(a / (4.0 * w)))), k) - 1.0);
  float rO = 1.0 + amp * (2.0 * hsh(vec2(n, floor(a / (4.0 * w)))) - 1.0);
  float wo = 2.0 * D * rE * (1.0 - 0.5 * k) * s, wn = D * rO * k * s;
  return (wo >= 1.0 ? e * s < 0.5 * wo : e * s < 0.5 && hsh(vec2(2.0 * m * w, 4.4)) < wo)
    || (wn >= 1.0 ? o * s < 0.5 * wn : o * s < 0.5 && hsh(vec2(n * w, 4.4)) < wn) ? (D > DARK ? 1.0 : penKeepW(f, a, stepOf(g, ht), ga)) : 0.0;
}
// кольцо 3, тёмный материал — белый рез по чёрному, кусками по четыре шага ряда; кости в нём — P, тон носителя. Рез не уже
// точки: где вышел бы тоньше — в точку, но не у каждого куска. Старый ряд переходит от кусков прежнего шага к своим каждый
// кусок в свой черёд по k — доля резов не плывёт и на смене шага не прыгает
float whiteCut(float f, float g, float ht, float a, float P) {
  float w, k, m, n, e, o; rows(f, g, ht, w, k, m, n, e, o);
  float s = w / max(g, 1e-6), sf = floor(a / (4.0 * w)), wo = 2.0 * P * (1.0 - 0.5 * k) * s, wn = P * k * s;
  float hE = hsh(vec2(sf + 5.0, m + 0.5)) < k ? hsh(vec2(sf + 3.0, 2.0 * m)) : hsh(vec2(floor(a / (8.0 * w)) + 3.0, m));
  return (wo >= 1.0 ? e * s < 0.5 * wo : e * s < 0.5 && hE < wo) || (wn >= 1.0 ? o * s < 0.5 * wn : o * s < 0.5 && hsh(vec2(sf + 3.0, n)) < wn) ? 1.0 : 0.0;
}
// кольцо 5 — линейка, каждая пятая темнее (деление шкалы): вес пятой 5/3, прочих 5/6 — в среднем тон тот же; насытилась
// пятая — остаток прочим. Номер линии — на её шаге: у старого ряда m (он же номер прежнего шага: 2m кратно пяти, когда
// m кратно), у нового — n
float fifth(float i, float D) { float h = min(1.0, D * 5.0 / 3.0); return mod(i, 5.0) < 0.5 ? h : (5.0 * D - h) * 0.25; }
float ruled(float f, float g, float ht, float D) {
  float w, k, m, n, e, o; rows(f, g, ht, w, k, m, n, e, o);
  return e < fifth(m, D) * (1.0 - 0.5 * k) || o < fifth(n, D) * 0.5 * k ? 1.0 : 0.0;
}
// кольцо 5, глухая тень — клетка пятых линий костью по ночи, в точку (шаг от пяти точек — пятые линии линейки или их часть).
// У полной клетки кости на семью — (1 + k) / (10 s); днём её столько, сколько у носителя: не каждая пятая (по месту в мире),
// ночью — вся клетка (low — низкий ключ кадра). Новые на смене шага входят густотой
float fifths(float f, float g, float ht, float P, float low) {
  float w, k, m, n, e, o; rows(f, g, ht, w, k, m, n, e, o);
  float s = w / max(g, 1e-6), q = mix(min(1.0, 5.0 * P * s / (1.0 + k)), 1.0, low);
  return (e * s < 0.5 && mod(m, 5.0) < 0.5 && hsh(vec2(2.0 * m * w, 5.5)) < q) || (o * s < 0.5 && mod(n, 5.0) < 0.5 && hsh(vec2(n * w, 5.5)) < q * k) ? 1.0 : 0.0;
}
// семья кольца на грани в тени: линия (x) обратным тоном к бумаге (y). D — ночь носителя, lum — краска (paper — светлая,
// у кольца 3), f1, g1 — ряды и шаг их меры на точку, fr, gr — мера вдоль ряда, f2, g2 — второе семейство, a1, a2 — вдоль
// линий семейств (по ним сухое перо оставляет пропуски), low — низкий ключ кадра
vec2 famInk(int ring, float D, float lum, bool paper, float f1, float g1, float fr, float gr, float f2, float g2, float a1, float ga1, float a2, float ga2, float low) {
  float P = 1.0 - D, ink = 0.0, pt = 1.0;                           // pt — тон бумаги (1 кость, 0 ночь); линия — обратным тоном
  if (ring == 2) {
    // ряды камешков вдоль формы (pebble): в средней тени — тёмные камешки на светлом растворе; в ночи шов зарастает
    ink = pebble(f1, g1, PEB, fr, gr, D);
  } else if (ring == 3) {
    // резы ножа по рядам кладки и венцам (gouge): шаг от четырёх точек, ширина — по темноте и рваная по кускам реза; к тени —
    // белый рез по чёрному. Сдвиг к чёрному (светлое — белое поле, тень — чёрная масса) уже в доле кости ножа днём — второй
    // раз его не делаем. Тёмный материал — белый рез по чёрному (whiteCut), костью носителя
    if (!paper) { pt = 0.0; ink = whiteCut(f1, g1, 6.0, fr, P) * penKeepW(f1, fr, stepOf(g1, 6.0), gr); }
    else ink = gouge(f1, g1, 4.0, fr, gr, D);
  } else if (D > DARK) {
    // глухая тень — ночь, по ней кость линиями: у кольца 5 — клеткой пятых линий, у прочих — редким светлым штрихом по форме
    // (шаг от десяти точек; ночью у колец 1–6 чем светлее вещь, тем он чаще). Кольцо 1 так и печатает ночь: процарапанный
    // чернолак, одни костяные линии
    pt = 0.0;
    if (ring == 5) ink = max(fifths(f1, g1, 5.0, P, low) * penKeepW(f1, fr, stepOf(g1, 5.0), gr), fifths(fr, gr, 5.0, P, low) * penKeepW(fr, f1, stepOf(gr, 5.0), g1));
    else ink = lineD(f1, g1, 10.0, mix(P, 0.12 * lum, ring >= 7 ? 0.0 : low), a1, ga1, 9.1);
  } else if (ring == 5) {
    // линейка (ruled): горизонтали на одних высотах мира — одна линейка на всё кольцо (шаг от четырёх точек), каждая
    // пятая темнее. Тон держат горизонтали, пока между ними остаётся четверть кости (графа костью по ночи); темнее
    // поперёк встаёт вторая линейка — клетка: ночи выходит 1 − (1 − ¾)(1 − (D − ¾) / ¼) = D
    ink = max(ruled(f1, g1, 4.0, min(D, 0.75)) * penKeepW(f1, fr, stepOf(g1, 4.0), gr), ruled(fr, gr, 4.0, max(0.0, (D - 0.75) * 4.0)) * penKeepW(fr, f1, stepOf(gr, 4.0), g1));
  } else if (ring == 4) {
    // резец по форме (burin): срезы по высоте, на свету линия в точку, к тени толще — две точки к D = 0,5, гуще — до 4D; просвет
    // уходит в точку и зарастает (тон держит густота); в глухой тени поверх — второй ряд накрест, тот же резец, входит густотой
    ink = max(burin(f1, g1, min(D, DEEP7), a1, ga1, 1.3), burin(f2, g2, max(0.0, (D - DEEP7) / (1.0 - DEEP7)), a2, ga2, 2.7));
  } else {
    // 6 — игла по материалу (меры — в bstroke), тень — сеткой; кольца 7–9 в глухой тени — общий штрих форм. До половины тона
    // одна семья, гуще — вторая поверх: ночи выходит 1 − (1 − ½)(1 − (2D − 1)) = D
    ink = max(lineD(f1, g1, 2.5, min(D, SPLIT), a1, ga1, 1.3), lineD(f2, g2, 2.5, max(0.0, (D - SPLIT) / (1.0 - SPLIT)), a2, ga2, 2.7));
  }
  return vec2(ink, pt);
}
// доля кости носителя кадра при тоне v (inktone.js: 33 значения, между — по прямой); fresh — выше строки шва, новый носитель
float inkOf(float v, bool fresh) {
  float x = clamp(v, 0.0, 1.0) * 32.0;
  int i = min(int(x), 31), j = i + (fresh ? 0 : 36);
  return mix(uInk[j / 4][j % 4], uInk[(j + 1) / 4][(j + 1) % 4], x - float(i));
}
float sLum = 0.0;                                                  // краска точки (spriteTone в main) — штриху
// o0 — точка растром, как была (o0.r — её тон v = curve(краска × свет), тот, что печатает растр); отдаёт её же (на свету,
// тёплое, стекло; в кольцах 7–9 и 1 — и в тени светлее глухой) или штрих. l — свет точки. Сухое перо — как у форм: линия
// рвётся клеткой шага-основы своего семейства (penKeepW, stepOf(g, ht)); заливка бумаги (pt), глухая тень (D > DARK)
// и сплошная ночь — нет
vec4 bstroke(vec4 o0, vec3 n, float l, float sh, float code) {
  // меры на грани: высота, горизонталь вдоль стены, диагонали плана (на площадке) и стены (fx, вдоль неё — fy); их шаг на
  // точку — до ветвлений по точке
  float fa = abs(n.z) > abs(n.x) ? vW.x : vW.z, fd1 = (vW.x + vW.z) * 0.7071, fd2 = (vW.x - vW.z) * 0.7071, fx = (fa + vW.y) * 0.7071, fy = (fa - vW.y) * 0.7071;
  float gh = fwidth(vW.y), ga = fwidth(fa), gd1 = fwidth(fd1), gd2 = fwidth(fd2), gx = fwidth(fx), gy = fwidth(fy);
  // в тени — грань от светила (своя тень) или в чужой тени; светила нет — в тени всё
  if (code > 0.5 || vMat > 1.5 || (dot(n, uSunDir) >= 0.08 && sh >= 0.5 && uSun >= 0.04)) return o0;
  // ночь штриха — та, что напечатал бы здесь растр: 1 − P(v) носителя кадра (по его таблице, той же строкой шва, что в
  // оттиске) при тоне этой же точки v = o0.r — той самой выборке листа, что печатает растр. Не среднее по соседям: оно
  // сглаживает зерно краски, но на ходу меняется чаще самой точки (каждый угол переходит границу точек листа в свой черёд) —
  // рез ножа мигал вдвое чаще, а тон у камешков уходил на сотую. Туман оттиска тянет к своему тону и растр, и кость с ночью
  // штриха: доля кости штриха — та, при которой после тумана выходит то же (у ножа днём и кость печатается не вся — порог
  // доходит до 1,01)
  bool fresh = (1.0 - gl_FragCoord.y / uResY) < uMedLine;
  float fog = 1.0 - exp(-(1.0 / gl_FragCoord.w) / uFogD), P1 = inkOf(mix(1.0, uFogLum, fog), fresh), P0 = inkOf(uFogLum * fog, fresh);
  float lum = sLum, P = clamp((inkOf(mix(o0.r, uFogLum, fog), fresh) - P0) / max(P1 - P0, 1e-3), 0.0, 1.0);
  bool wall = abs(n.y) < 0.8, paper = lum >= 0.28;                  // paper — светлая краска рисунка (как у форм)
  float D = 1.0 - P;
  int ring = int(uStroke + 0.5);
  // кольца 7–9 — мягко (слово автора 20.12): точка вытесняет штрих с вещей, он остаётся только в глухой тени
  if (ring >= 7 && D <= DEEP7) return o0;
  // кольцо 1: штриха по форме нет, тон держит выбивка; врезанная линия — контур и рёбра — от оттиска; в глухой тени и ночью —
  // процарапанный чернолак, одни костяные линии (записка, §3, кольцо 1)
  if (ring == 1 && D <= DARK) return o0;
  // ряды и мера вдоль ряда; второе семейство (на стене — косое) и меры вдоль линий семейств — для сухого пера, как у форм
  float f1 = wall ? vW.y : fd1, g1 = wall ? gh : gd1, fr = wall ? fa : fd2, gr = wall ? ga : gd2;
  float f2 = wall ? fx : fd2, g2 = wall ? gx : gd2, a1 = fr, ga1 = gr, a2 = wall ? fy : fd1, ga2 = wall ? gy : gd1;
  if (ring == 6 && wall) {
    // 6 — игла по материалу: камень, кирпич, тёс — лёжа; доска, стойки, кровля — стоймя (на скате — по скату); тень — сеткой
    bool st = vMat > 0.5;
    f1 = st ? fa : vW.y; g1 = st ? ga : gh; f2 = st ? vW.y : fa; g2 = st ? gh : ga;
    a1 = f2; ga1 = g2; a2 = f1; ga2 = g1;
  }
  vec2 fm = famInk(ring, D, lum, paper, f1, g1, fr, gr, f2, g2, a1, ga1, a2, ga2, uLow);
  float ink = fm.x, pt = fm.y;
  return vec4(ink > 0.5 ? 1.0 - pt : pt, 0.0, 0.0, 1.0);
}
uniform float uBurn;
${BURN_GLSL}
${WET_GLSL}
void main() {
  bool rear = vUV.x > 3.5;                                          // спина объёма из плана: к u прибавлено 4 (archvol.js)
  bool back = !rear && vUV.x > 1.5;                                 // изнанка рисунка: к u прибавлено 2 (solid.js)
  vec4 t = texture(uAtlas, vec2(rear ? vUV.x - 4.0 : back ? vUV.x - 2.0 : vUV.x, vUV.y));
  // горит: выше среза стены уже нет — сквозь пролом видно изнанку дальних стен; кромка тлеет, ниже — копоть
  float live = 0.0, left = 1e5;
  if (uBurn > 0.5) {
    left = burnLeft(vBurn, vW.xz + uWorld, live); float cw = cutW(left, vW, 0.7);            // производные — вне ветвей: внутри них видеокарта вправе дать что угодно
    if (left < 0.0) discard;
    if (live > 0.0 && t.a >= 0.4 && left < cw) { o = cutInk(vW, vBurn.y, 0.0); return; }
  }
  if (t.a < 0.4) discard;
  float lum, code;
  spriteTone(t.rgb / t.a, lum, code);
  if (uBurn > 0.5 && BK > 0.0) { lum *= sootOf(left, vW.xz + uWorld, vBurn.y); if (BK > 0.15) code = 0.0; }
  // ночью «киноварь только точками» (STYLE_SYSTEM.md:18): у постройки с красным массой (колонны, клинья, сукно) её
  // киноварь печатает тон своей краски — растр по свету, как прочая краска: пеплом и костью. Правило — на всю карточку:
  // точка на такой постройке (вешка пирамиды) ночью гаснет вместе с массой; у прочих построек точки остаются
  if (uRedNight > 0.5 && code > 0.7) code = 0.0;
  vec3 n = normalize(vN);
  float ndl = max(dot(n, uSunDir), 0.0);
  if (uWet.x > 0.001 && !back) lum *= wetTone(vW, n, 1.0);             // мокрое темнее
  // рисунок несёт свою светотень: свет по наклону — вполсилы, иначе лицо, стоящее к солнцу спиной, слепнет.
  // У объёма из плана такое лицо закрыто от солнца самим телом постройки — этой собственной тени ему не считаем
  // (тень от соседей на освещённых гранях остаётся): лицо в полутени, а не в черноте
  float sh = shadowAt(vW + n * 1.2 + uSunDir * 0.6);
  if (uOwn > 0.5) sh = mix(1.0, sh, smoothstep(0.0, 0.2, dot(n, uSunDir)));
  // огни — по наклону грани (pointLightsS): у очага «пол-объёма в свету, пол-объёма в ночи» (кольцо 4); сквозь стену
  // огонь больше не светит, а ореол своего окна на своей стене — не меньше трёх четвертей прежнего в четверти охвата
  float l = uAmb + greySky(vW, n) + uSun * (0.42 + 0.98 * ndl) * sh + pointLightsS(vW, n);
  if (uSolK.x > 0.0) l += solOn(vW, n);
  // контактная тень: у земли стены темнее — основание утоплено в грунт
  float ao = smoothstep(0.0, 7.0, vW.y);
  l *= 0.65 + 0.35 * ao;
  // изнанка: в тени и без сплошных красок — надпись с лица задом наперёд не читается
  if (back) { code = 0.0; lum = 0.3 + lum * 0.12; l *= 0.6; }
  // спина объёма — та же стена: краска лица без сплошных красок (вывеска задом наперёд не горит), чуть темнее
  if (rear) { code = 0.0; l *= 0.9; }
  o = vec4(curve(lum * l), code, 0.0, code > 0.5 ? 0.0 : 1.0);
  sLum = lum;
  if (uStroke > 0.5) o = bstroke(o, n, l, sh, code);                // штрих кольца на гранях в тени (вопрос 2, слово автора 20.12)
  // показуха: неподвижный взгляд вблизи подделки проявляет шов
  if (uRevealN > 0 && code < 0.55) {
    float rk = 0.0;
    for (int i = 0; i < 4; i++) {
      if (i >= uRevealN) break;
      float d = length(vW.xz - uReveal[i].xz);
      float R = uReveal[i].w, Rr = uReveal[i].y > 0.0 ? uReveal[i].y : 100.0;   // круг — мера подделки (main.js potFakes R); без неё — 100
      if (R > 0.001 && d < Rr) rk = max(rk, R * (1.0 - smoothstep(Rr * 0.2, Rr, d)));
    }
    if (rk > 0.01) {
      const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      int bx = int(gl_FragCoord.x) & 3, by = int(gl_FragCoord.y) & 3;
      float thr = float(BAYER[by * 4 + bx]) / 16.0;
      if (thr < rk * 0.4) discard;
      o.g = mix(o.g, 0.0, rk * 0.6);
      o.r = mix(o.r, o.r * 0.4, rk * 0.5);
    }
  }
}`;

const SOLID_DEPTH_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUV; in vec4 vBurn;
uniform sampler2D uAtlas;
uniform int uRevealN;
uniform vec4 uReveal[4];
uniform float uBurn;
${BURN_GLSL}
void main() {
  float live; if (uBurn > 0.5 && burnLeft(vBurn, vW.xz + uWorld, live) < 0.0) discard;
  if (texture(uAtlas, vec2(vUV.x > 3.5 ? vUV.x - 4.0 : vUV.x > 1.5 ? vUV.x - 2.0 : vUV.x, vUV.y)).a < 0.4) discard;
  if (uRevealN > 0) {
    float rk = 0.0;
    for (int i = 0; i < 4; i++) {
      if (i >= uRevealN) break;
      float d = length(vW.xz - uReveal[i].xz);
      float R = uReveal[i].w, Rr = uReveal[i].y > 0.0 ? uReveal[i].y : 100.0;   // круг — мера подделки (main.js potFakes R); без неё — 100
      if (R > 0.001 && d < Rr) rk = max(rk, R * (1.0 - smoothstep(Rr * 0.2, Rr, d)));
    }
    if (rk > 0.01) {
      const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      int bx = int(gl_FragCoord.x) & 3, by = int(gl_FragCoord.y) & 3;
      if (float(BAYER[by * 4 + bx]) / 16.0 < rk * 0.4) discard;
    }
  }
}`;

// формы из граней (mesh.js): тон, сплошная краска, номер грани, свой свет — у каждой вершины; узор — по развёртке.
// Штрих по форме (как в гравюре): тень кладётся линиями — срезами по высоте, в густой тени добавляется косой
// перекрёстный срез; линии сидят на вещи (не на стекле), их густота на экране держится от 2,5 до 5 точек:
// вдали мелкие линии выпадают через одну. Светлая вещь — тёмный штрих по кости (или по киновари), тёмная —
// костяной штрих по чёрному. В кадр сцены: R — тон вещи (для выбора краски контура), G — краска, B — номер грани,
// A — 1, если поверх можно вести контур (огонь и тёплое — 0).
const MODEL_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec4 aAtt;
layout(location=3) in vec4 aPat;
layout(location=4) in vec4 aBurn;     // огонь: мера, высота, рост, остаток (burn.js burnVerts); без него — uBurn 0
uniform mat4 uVP;
uniform vec4 uWind;   // ветер игры: куда дует (cos, sin), сила, тик
uniform vec4 uGust;   // полосы порывов: сдвиг вдоль и поперёк ветра; начало осей сцены на карте (x) — для своей фазы дерева
uniform vec3 uEye;    // глаз: от него — толщина провода
uniform float uFront, uFallK;    // где огонь сейчас; сколько секунд он идёт одну единицу пути
out vec3 vW; out vec3 vN; flat out vec4 vAtt; out vec4 vPat; out vec4 vBurn;
// шум порывов — тот же, что в игре (world/wind.js noise2): полосы посильнее идут по ветру
float wh(vec2 i) { return fract(sin(i.x * 127.1 + i.y * 311.7) * 43758.5453); }
float wn(vec2 p) {
  vec2 i = floor(p), f = fract(p), s = f * f * (3.0 - 2.0 * f);
  float a = wh(i), b = wh(i + vec2(1.0, 0.0)), c = wh(i + vec2(0.0, 1.0)), d = wh(i + vec2(1.0, 1.0));
  return a + (b - a) * s.x + (c - a) * s.y + (a - b - c + d) * s.x * s.y;
}
void main() {
  vec3 p = aPos; vec4 pat = aPat;
  // дерево: в графе узора — основание (x, z), −размах пряди, вес качания (trees.js buildTree). Ствол стоит, крону ведёт
  // ветер — наклон по силе порыва и свой качок (числа рисунка игры: 2,2 и 1,4), чуть поперёк и мелкая дрожь листвы
  if (aPat.w < -0.5) {                                      // провод (skyline.js wire): вблизи нитка, вдали толще, чтобы не рвалась на точки; x — доля провиса: середина ходит под ветром
    p += aNrm * (clamp(0.08 + distance(p.xz, uEye.xz) * 0.00058, 0.15, 1.1) - 0.15);
    p.xz += uWind.xy * (sin(uWind.w * 0.027 + aPat.y) * uWind.z * aPat.x * 1.1); pat = vec4(0.0);
    if (aBurn.z > 0.5 && uFront > aBurn.x) { float t = (uFront - aBurn.x) * uFallK; p.y -= min(max(aBurn.y - 0.4, 0.0), 70.0 * t * t); }   // опора сгорела — падает весь пролёт, как падает всякое тело, и лежит на земле
  } else if (aPat.w != 0.0 || aPat.z < 0.0) {
    vec2 dir = uWind.xy, across = vec2(-dir.y, dir.x), piv = aPat.xy;
    float n = wn(vec2((dot(piv, dir) + uGust.x) / 170.0, (dot(piv, across) + uGust.y) / 300.0));
    float s = uWind.z * (0.55 + 0.9 * n * n * (3.0 - 2.0 * n)), t = uWind.w, ph = (piv.x + uGust.z) * 0.07;
    vec2 d = dir * (s * 2.2 + sin(t * 0.035 + ph) * s * 1.4) * aPat.w;
    d += across * sin(t * 0.023 + ph * 1.7) * s * 0.6 * aPat.w;
    d += vec2(sin(t * 0.19 + aPos.x * 0.8 + aPos.y * 0.6), cos(t * 0.17 + aPos.z * 0.8 + aPos.y * 0.5)) * s * 0.3 * aPat.w;
    float ws = max(-aPat.z, 0.0);                           // прядь ивы: низ гуляет и в тихую погоду
    if (ws > 0.0) d += dir * (s * 1.65 + sin(t * 0.03 + aPos.x * 0.37 + aPos.z * 0.29) * (0.5 + s * 1.6)) * ws;
    p.xz += d; pat = vec4(0.0);
  }
  vW = p; vN = aNrm; vAtt = aAtt; vPat = pat; vBurn = aBurn; gl_Position = uVP * vec4(p, 1.0);
}`;

const MODEL_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; flat in vec4 vAtt; in vec4 vPat; in vec4 vBurn;
layout(location=0) out vec4 o;
uniform float uHatch;
uniform float uRedNight;                                            // ночь, а форма помечена «киноварь массой» (main.js redmass — колоннада): её киноварь печатает тон
uniform vec3 uEye;                                                  // глаз: у штриха по телу формы края, уходящие от него, гуще (OWN)
uniform float uSift;                                                // форма проступает из груды (ruins.js): доля пути, 0…1; единица — вся
uniform float uKeep;                                                // форма, которую распад не берёт (R.setModel keep): точка помечена — A 0,75 вместо 1 и 0,25 вместо 0
uniform int uRevealN;
uniform vec4 uReveal[4];
uniform float uBurn;
float TONE = 0.0;                                                   // тон вершины; у горящего и сгоревшего — с копотью
${LIGHT_GLSL}
${PEN_GLSL}
${BURN_GLSL}
${WET_GLSL}
${OIL_GLSL}
const float HT = 2.5, HW0 = 0.3;
const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
// сухое перо у форм (penKeepW): шаг линий — тот же, что у strokes. gf, ga — fwidth(f), fwidth(a): их считают вне ветвей
float penKeep(float f, float a, float gf, float ga) { return penKeepW(f, a, HW0 * exp2(max(0.0, ceil(log2(max(gf, 1e-6) * HT / HW0)))), ga); }
// линии семейства f; D — темнота 0…1: чем темнее, тем более мелкие линии входят в рисунок.
// OWN — штрих по телу формы (vPat.z = 0,25: mesh.js loft и tube hatch): линии обвивают её, а не висят в мире, и набухают, как от резца
bool OWN = false;
float strokes(float f, float D) {
  if (D <= 0.04) return 0.0;
  float g = max(fwidth(f), 1e-6);
  float w = HW0 * exp2(max(0.0, ceil(log2(g * HT / HW0))));
  float s = w / g, q = f / w, i = floor(q + 0.5);
  if (abs(q - i) * s > (OWN ? 0.5 + 0.75 * smoothstep(0.4, 0.92, D) : 0.5)) return 0.0;
  float r = 0.0, ii = abs(i);
  if (mod(ii, 2.0) < 0.5) { r = 1.0; if (mod(ii, 4.0) < 0.5) { r = 2.0; if (mod(ii, 8.0) < 0.5) r = 3.0; } }
  float P = s * exp2(r);
  float thr = clamp(0.64 - 0.17 * log2(P / 3.0), 0.06, 1.0);
  thr = mix(1.0, thr, smoothstep(HT, HT * 1.5, P));
  return D > thr ? 1.0 : 0.0;
}
void shade() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float code = vAtt.y, id = vAtt.z, oilFoot = max(fwidth(vW.x), fwidth(vW.z));
  TONE = vAtt.x;
  // огонь (burnLeft): у прежней вещи срез идёт сверху вниз, у развалины — то же место наоборот: она видна там, где прежняя уже сгорела
  if (uBurn > 0.5) {
    float live, left = burnLeft(vBurn, vW.xz + uWorld, live), cw = cutW(left, vW, 0.5); bool rise = vBurn.w < -0.5;   // производные — вне ветвей
    if (rise ? left >= 0.0 : left < 0.0) discard;
    if (!rise && live > 0.0 && left < cw) { o = cutInk(vW, vBurn.y, id); return; }
    if (BK > 0.0) { TONE *= rise ? 1.0 - 0.5 * live : sootOf(left, vW.xz + uWorld, vBurn.y); if (!rise && BK > 0.15) code = code > 0.02 && code < 0.1 ? code : 0.0; }
  }
  if (code > 0.64 && code < 0.68) { o = vec4(vAtt.w > 0.5 ? TONE : dayTone(vW, uEye), 0.66, id, uKeep > 0.5 ? 0.25 : 0.0); return; }             // дневное небо в луже русла — и в глазу W (jester.js skyEye)
  if (code > 0.68 && code < 0.7) {                                  // плёнка (oilfilm.js): у озера — по месту и взгляду, TONE — сколько её; свой свет 2 — краска дана готовой (живой скелет)
    o = vec4(vAtt.w > 1.5 ? vAtt.x : oilAt(vW.xz + uWorld, normalize(vW - uEye), 0.3, TONE, oilLight(uAmb + greySky(vW, n) + uSun * sunOn(max(dot(n, uSunDir), 0.0)) * shadowAt(vW + n * 0.8), oilLamps(vW) + oilGlint(vW, normalize(vW - uEye))), oilFoot, 0.0), 0.69, id, 0.0); return;
  }
  float wk = uWet.x > 0.001 ? wetTone(vW, n, 0.0) : 1.0;                    // мокрое темнее; вода и своя краска — нет
  // ночью «киноварь только точками» (STYLE_SYSTEM.md:18): у формы с красным массой её киноварь ложится тоном своей краски —
  // штрихом по свету, пеплом и костью, как у постройки (SOLID_FS uRedNight); днём — сплошной, как было
  if (uRedNight > 0.5 && code > 0.7 && code < 0.9) code = 0.0;
  if (code > 0.1 && code < 0.9) {                                   // сплошная краска: свеча, киноварь, кость, ночь
    float t = code > 0.7 ? 0.6 : code > 0.5 ? 0.9 : code > 0.3 ? 1.0 : 0.0;
    o = vec4(t, code, id, code > 0.5 && (code < 0.7 || vAtt.w > 1.5) ? 0.0 : 1.0);
    if (uKeep > 0.5) o.a = 0.25 + 0.5 * o.a;
    return;
  }
  float ndl = max(dot(n, uSunDir), 0.0);
  if (code > 0.02 && code < 0.1) {                                  // грань-земля: свет и растр — как у земли пробы; вода (0.03) помечается отдельно для отражений
    // + свой свет: пар и дыхание видны и в темноте; у светящейся грани-земли контура нет — пар тает, а не остаётся рамкой
    float gc = code < 0.04 ? 0.03 : 0.0;
    o = vec4(curve(TONE * (gc > 0.0 ? 1.0 : wk) * (uAmb + greySky(vW, n) + uSun * sunOn(ndl) * shadowAt(vW + n * 0.8) + pointLights(vW)) + vAtt.w + (uSolK.x > 0.0 ? solBeam(vW.xz - uSolAt.xz, 1.0) * (0.34 + 0.7 * TONE) : 0.0)), gc, id, vAtt.w > 0.001 ? 0.0 : 1.0);
    if (uKeep > 0.5) o.a = 0.25 + 0.5 * o.a;
    return;
  }
  // выдержка по ровной земле делает стену в полдень почти чёрной: стене — среднее между ней и прямым счётом
  float sw = mix(sunOn(ndl), min(ndl * 1.7, 2.2), 0.5);
  float l = uAmb + greySky(vW, n) + uSun * sw * shadowAt(vW + n * 0.7 + uSunDir * 0.5) + pointLightsN(vW, n);
  if (uSolK.x > 0.0) l += solOn(vW, n);
  l *= wk * (0.7 + 0.3 * smoothstep(0.0, 5.0, vW.y)) * (0.75 + 0.25 * smoothstep(0.0, 1.5, vW.y));
  float lum = curve(TONE * l + (uBurn > 0.5 && BK > 0.15 ? 0.0 : vAtt.w));
  bool red = code > 0.9;
  if (uHatch < 0.5) { o = vec4(lum, code, id, uKeep > 0.5 ? 0.75 : 1.0); return; }
  bool paper = TONE >= 0.28 || red;
  bool alt = false;
  if (vPat.z > 0.5) { float c = floor(vPat.x + vPat.y) + floor(vPat.x - vPat.y); alt = mod(c, 2.0) > 0.5; }
  // a1, a2 — вдоль линий семейств f1, f2 (по ним сухое перо оставляет пропуски)
  float f1, f2, a1, a2;
  if (abs(n.y) < 0.8) { float hz = abs(n.z) > abs(n.x) ? vW.x : vW.z; f1 = vW.y; f2 = (hz + vW.y) * 0.7071; a1 = hz; a2 = (hz - vW.y) * 0.7071; }
  else { f1 = (vW.x + vW.z) * 0.7071; f2 = (vW.x - vW.z) * 0.7071; a1 = f2; a2 = f1; }
  OWN = vPat.z > 0.2 && vPat.z < 0.3;
  if (OWN) { f1 = vPat.y; a1 = vPat.x; f2 = (vPat.x + vPat.y) * 0.7071; a2 = (vPat.x - vPat.y) * 0.7071; }
  // перо по суткам: к ночи на линиях пропуски (сплошная заливка тени и клетка — не линии, их не трогает)
  float k1 = penKeep(f1, a1, fwidth(f1), fwidth(a1)), k2 = penKeep(f2, a2, fwidth(f2), fwidth(a2));
  float ink = 0.0, tone, pc, ic;
  // круглое кругло: у штриха по телу край, уходящий от глаза, на светлом темнеет, а на чёрном — светлеет (лоск по складкам)
  float rim = OWN ? pow(1.0 - abs(dot(n, normalize(uEye - vW))), 2.2) : 0.0;
  if (paper) {
    float D = 1.0 - lum;
    if (OWN) { D = max(D, min(D + rim * 0.62, 0.9)); if (red) D = max(D, 0.36); }   // киноварь ткани у огня — не заливкой: редкие складки видны всегда
    pc = red ? 0.8 : 0.4; ic = 0.2;
    if (D > 0.94 && !red) {
      // глухая тень: сплошная ночь, по ней редкий светлый штрих по форме — чем светлее вещь, тем он чаще (ступени и стены в тени читаются)
      ink = strokes(f1, TONE * 0.34) * k1; pc = 0.2; ic = 0.4; tone = 0.03;
    } else {
      ink = D > 0.94 ? 1.0 : max(strokes(f1, D) * k1, strokes(f2, (D - 0.5) * 1.7) * k2);
      tone = D > 0.94 ? 0.0 : 0.3 + 0.7 * lum;
    }
  } else {
    ink = strokes(f1, OWN ? max(0.2, smoothstep(0.25, 1.6, l) * 0.62 + rim * (0.22 + 0.4 * smoothstep(0.08, 0.5, l))) : lum * 1.5) * k1;
    pc = 0.2; ic = 0.4;
    tone = lum * 0.4;
  }
  if (alt) { pc = paper ? 0.2 : 0.4; ink = 0.0; tone = paper ? 0.0 : 1.0; }
  o = vec4(tone, ink > 0.5 ? ic : pc, id, uKeep > 0.5 ? 0.75 : 1.0);
  // показуха: неподвижный взгляд вблизи подделки проявляет шов — дыры по Байеру, краска в пепел; свеча не редеет
  if (uRevealN > 0 && o.g < 0.55) {
    float rk = 0.0;
    for (int i = 0; i < 4; i++) {
      if (i >= uRevealN) break;
      float d = length(vW.xz - uReveal[i].xz);
      float R = uReveal[i].w, Rr = uReveal[i].y > 0.0 ? uReveal[i].y : 100.0;   // круг — мера подделки (main.js potFakes R); без неё — 100
      if (R > 0.001 && d < Rr) rk = max(rk, R * (1.0 - smoothstep(Rr * 0.2, Rr, d)));
    }
    if (rk > 0.01) {
      int bx = int(gl_FragCoord.x) & 3, by = int(gl_FragCoord.y) & 3;
      float thr = float(BAYER[by * 4 + bx]) / 16.0;
      float holes = rk * 0.4;
      if (thr < holes) discard;
      o.g = mix(o.g, 0.0, rk * 0.6);
      o.r = mix(o.r, o.r * 0.4, rk * 0.5);
    }
  }
}
// Проступание — в два такта. Сперва вещь собирают светлые точки: ночью её тон чёрный, и без них она проедала бы в рисунке дыру. К двум третям
// пути она вся на месте — и сквозь точки встаёт контур, а сами они редеют до последней. Тёплое и киноварь — своей краской с первой точки
const float SIFT_ALL = 1.6, SIFT_LINE = 0.66;
void main() {
  float sift = uBurn > 0.5 && vBurn.w < -2.5 ? min(uSift, max((uFront - vBurn.x) / vBurn.z, 0.001)) : uSift;                  // обломки, что лежат не под прежней вещью, — так же, как целая вещь из груды
  if (sift > 0.999) { shade(); return; }
  float q = (float(BAYER[(int(gl_FragCoord.y) & 3) * 4 + (int(gl_FragCoord.x) & 3)]) + 0.5) / 16.0;
  if (q > sift * SIFT_ALL) discard;
  shade();
  if (sift < SIFT_LINE) o.a = uKeep > 0.5 ? 0.25 : 0.0;
  if (q > sift * 1.3 - 0.2 && o.g < 0.55) { o.r = 1.0; o.g = 0.4; }
}`;

const MODEL_DEPTH_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; flat in vec4 vAtt; in vec4 vPat; in vec4 vBurn;
uniform int uRevealN;
uniform vec4 uReveal[4];
uniform float uBurn;
${BURN_GLSL}
void main() {
  if (uBurn > 0.5) { float live, left = burnLeft(vBurn, vW.xz + uWorld, live); if (vBurn.w < -2.5 ? left > -vBurn.z : vBurn.w < -0.5 ? left >= 0.0 : left < 0.0) discard; }
  if (uRevealN > 0) {
    float rk = 0.0;
    for (int i = 0; i < 4; i++) {
      if (i >= uRevealN) break;
      float d = length(vW.xz - uReveal[i].xz);
      float R = uReveal[i].w, Rr = uReveal[i].y > 0.0 ? uReveal[i].y : 100.0;   // круг — мера подделки (main.js potFakes R); без неё — 100
      if (R > 0.001 && d < Rr) rk = max(rk, R * (1.0 - smoothstep(Rr * 0.2, Rr, d)));
    }
    if (rk > 0.01) {
      const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      int bx = int(gl_FragCoord.x) & 3, by = int(gl_FragCoord.y) & 3;
      if (float(BAYER[by * 4 + bx]) / 16.0 < rk * 0.4) discard;
    }
  }
}`;

const POINT_VS = `#version 300 es
layout(location=0) in vec4 aPos;
uniform mat4 uVP;
uniform float uPx, uRimK;                 // uRimK — сколько на краю огня (первый дождь): точки костров кольца (величина 24) гаснут по одной, лампы — нет
void main() {
  gl_Position = aPos.w > 20.0 && fract(sin(aPos.x * 12.9898 + aPos.z * 78.233) * 43758.5453) >= uRimK ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(aPos.xyz, 1.0);
  gl_PointSize = clamp(uPx * aPos.w / max(gl_Position.w, 1.0), 1.0, 7.0);
}`;
const POINT_FS = `#version 300 es
precision highp float;
layout(location=0) out vec4 o;
void main() { o = vec4(1.0, 0.6, 0.0, 0.0); }`;
// огонь на горизонте (beacons.js): место и величина; краска, на сколько вынести к глазу, мигает ли, свой такт. Не мельче двух точек кадра на холсте в 450 строк и не крупнее семи
const BEACON_VS = `#version 300 es
layout(location=0) in vec4 aPos;
layout(location=1) in vec4 aInk;
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uPx, uTick;
flat out float vInk, vFl;
void main() {
  vec2 h = uEye.xz - aPos.xz; vec3 p = aPos.xyz; p.xz += h * min(aInk.y / max(length(h), 1.0), 0.5);   // от оси — по горизонтали к глазу, на толщину своей постройки: окно барабана или проём фонаря, что смотрит на странника
  vec3 d = uEye - p; p += d * min((10.0 + 60.0 * max(0.0, aInk.z - 2.0)) / max(length(d), 1.0), 0.5);                                  // и на волос перед своей стеной; чужая его закроет
  gl_Position = uVP * vec4(p, 1.0); vInk = aInk.x;
  float fl = max(0.0, aInk.z - 2.0); vFl = fl;                                                                // вспышка: письмо дочитано (beacons.js aimFlare)
  gl_PointSize = clamp(uPx * aPos.w * (0.94 + 0.06 * sin(uTick * 0.13 + aInk.w)) * (1.0 + 3.0 * fl) / max(gl_Position.w, 1.0), uPx * (0.0072 + 0.056 * fl), uPx * (0.0165 + 0.075 * fl));
  if (aInk.z > 0.5 && aInk.z < 1.5 && mod(uTick, 120.0) >= 50.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const BEACON_FS = `#version 300 es
precision highp float;
flat in float vInk, vFl;
layout(location=0) out vec4 o;
void main() {
  if (vFl > 0.02) {                                                              // вспышка — восемь лучей, косые короче: четыре читались крестом, а горит и мечеть, и гробница
    vec2 c = gl_PointCoord * 2.0 - 1.0, p = abs(c), q = abs(vec2(c.x + c.y, c.x - c.y)) * 1.12; float e = 1.0 + 0.9 * (1.0 - vFl);
    if (min(p.x, p.y) * 7.0 * vFl + max(p.x, p.y) > e && min(q.x, q.y) * 7.0 * vFl + max(q.x, q.y) > e) discard;
  }
  o = vec4(1.0, vInk + 0.02, 0.0, 0.0);
}`;                 // на две сотых больше краски — метка: сдвиг печати вбок шире самой точки, и огонь на горизонте стоит без сдвига (farFire)
// пылинка в воздухе — точка, самое большее две на две, и без контура: крупнее она печаталась плиткой 7 × 7 с рамкой, и на пустом небе
// (развалины городка) висели квадратики
const DUST_VS = POINT_VS.replace('1.0, 7.0)', '1.0, 2.0)');
const DUST_FS = `#version 300 es
precision highp float;
layout(location=0) out vec4 o;
void main() { o = vec4(0.75, 0.0, 0.0, 0.0); }`;

// ── огонь кольца (rimfire.js): язык вырезан из бумаги — тело киноварью, у земли клинья свечой, внутри острые светлые просветы,
// сбоку зубец, вершина рвётся и отлетает лоскутом. Один шаблон на всех, места и рост — инстансами; шевелится всё здесь.
// Краски — сплошные (0.6 — свеча, 0.8 — киноварь), a = 0: без контура. Медленно и без вспышек: дышит волной вдоль кромки, края
// лижут снизу вверх, клонится по ветру. Проход лёг (uFl.y) — язык с fall пригибается наружу, как трава, и ложится; остаются угли
const FLAME_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aT;   // шаблон: поперёк, вдоль, часть (0 тело, 1 зубец, 2 клин, 3 просвет, 4 лоскут), номер в части
layout(location=1) in vec4 aP;   // язык: X, Y, Z, рост
layout(location=2) in vec4 aQ;   // полуширина у земли, зерно, fall, вид + куда наружу (доля круга)
uniform mat4 uVP;
uniform vec3 uEye, uPass;        // uPass: где идущий, вернувшийся снаружи (x, z), и насколько пламя расступилось
uniform vec4 uFl;                // шаг мира, проход лёг 0…1, точек кадра на единицу в единице от глаза, «меньше движения»
uniform vec2 uBlow;              // ветер
uniform float uPal;              // кромка растущего костра (burnfire.js): низкий пал — издали выше не становится
flat out float vCode; out float vTone;
uniform vec2 uVap;               // первый дождь (weather.js firstAt): какая доля языков стала паром и сколько его ещё; 0 — огонь как огонь
uniform float uGrow;              // насколько языки выше себя самих: слышат бас (?hear=1), идут за ладонью гостя (ember.js); 0 — как всегда
const float TAU = 6.2831853;
float h1(float n) { return fract(sin(n * 127.1 + 3.17) * 43758.5453); }
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h1(i + s), h1(i + 1.0 + s), f * f * (3.0 - 2.0 * f)); }
vec3 gB; vec2 gD; float gA0, gA1, gL;                                // ось языка: основание, куда клонится, угол у земли, изгиб, длина
vec3 axis(float v, out vec3 T) {
  float a = gA0 + gA1 * v, s = sin(a), c = cos(a);
  T = vec3(gD.x * s, c, gD.y * s);
  float up = gA1 < 0.01 ? v * c : (s - sin(gA0)) / gA1, ou = gA1 < 0.01 ? v * s : (cos(gA0) - c) / gA1;
  return gB + gL * vec3(gD.x * ou, up, gD.y * ou);
}
void main() {
  float t = uFl.x / 60.0 * (uFl.w > 0.5 ? 0.4 : 1.0), part = aT.z, H = aP.w, R = aQ.x, seed = aQ.y, kind = floor(aQ.w), an = fract(aQ.w) * TAU;
  bool fog = uVap.x > 0.0 && h1(seed * 131.0 + 7.0) < uVap.x; vTone = 0.0;             // язык стал паром — у каждого свой миг
  vec3 te = uEye - aP.xyz;
  float dist = max(length(te.xz), 1.0), px = uFl.z / dist;
  vec2 rt = vec2(te.z, -te.x) / dist;
  if (kind > 3.5) {                                                    // угли на земле прохода: дышат шесть секунд (src/render/breath.js), каждый по разу за вдох
    float c = aT.w, a = h1(seed * 57.0 + c * 3.1) * TAU, br = 0.5 - 0.5 * cos((uFl.x / 360.0 + seed) * TAU);
    float hot = 0.25 + 0.65 * br - h1(seed * 13.0 + c * 7.7), k = (fog ? 0.0 : 1.0) * smoothstep(-0.06, 0.08, hot) * mix(1.0, smoothstep(0.55, 0.95, uFl.y), aQ.z);   // угли прохода — когда огонь лёг; у подошвы стены (fall 0) — всегда
    vec2 q = aP.xz + vec2(cos(a), sin(a)) * R * sqrt(h1(seed * 91.0 + c * 5.3)) + rt * aT.x * (0.4 + 1.1 * h1(seed * 33.0 + c * 2.3)) * k;
    vCode = hot > 0.3 ? 0.6 : 0.8;
    gl_Position = uVP * vec4(q.x, aP.y + 0.1 + aT.y * H * k, q.y, 1.0);
    return;
  }
  // даль: у края дальности язык садится — там его сменяет нитка на горизонте
  float far = 1.0 - smoothstep(2150.0, 2720.0, dist);
  if (far <= 0.0) { vCode = 0.8; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  // рост: волна идёт вдоль кромки, у языка своё дыхание
  float wv = sin(dot(aP.xz, vec2(0.047, 0.029)) - t * 0.85 + 1.4 * sin(dot(aP.xz, vec2(-0.011, 0.017)) + t * 0.23));
  H *= far * (0.95 + 0.09 * wv + 0.05 * sin(t * (1.1 + seed) + seed * 50.0));
  H *= uGrow + 1.0;
  if (fog) { if (part > 1.5 || uVap.y <= 0.0) { vCode = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } H *= 1.7 * uVap.y; R *= 1.4; }      // пар: одно тело, выше и шире, без свечи внутри
  // снаружи, из глубины пустыни, стена выше: над гребнями видно, куда назад («обратно — всегда»); изнутри она прежняя
  H *= 1.0 + (1.0 - uPal) * 1.8 * smoothstep(0.15, 0.5, dot(te.xz / dist, vec2(cos(an), sin(an)))) * smoothstep(420.0, 950.0, dist);
  if (kind > 2.5) H *= 0.64 + 0.36 * uFl.y;                            // стенки прохода: огонь лёг — они встают по плечо
  // вершина рвётся: кончик отходит лоскутом, язык садится и снова тянется
  float T = 3.2 + 2.6 * h1(seed * 91.0), cyc = t / T + seed * 7.3, p = fract(cyc), tears = step(0.3, h1(floor(cyc) * 0.37 + seed * 61.0)) * (1.0 - uFl.w);   // «меньше движения» — лоскутов нет
  float cut = 1.0 - 0.24 * tears * smoothstep(0.0, 0.14, p) * (1.0 - smoothstep(0.3, 0.97, p));
  // ложится: первый ряд, за ним второй и третий — как трава под ветром; кто идёт снаружи — от него в стороны
  float f = aQ.z * smoothstep(0.0, 1.0, clamp(uFl.y * 2.15 - 0.42 * min(kind, 2.0) - 0.3 * h1(seed * 17.0), 0.0, 1.0));
  vec2 away = aP.xz - uPass.xy; float ad = length(away), ps = uPass.z * (1.0 - smoothstep(15.0, 36.0, ad));
  vec2 lie = vec2(cos(an), sin(an)) * 1.36 * smoothstep(0.0, 0.7, f) + away / max(ad, 0.5) * 1.2 * ps;
  vec2 bow = uBlow * 0.75; bow *= min(1.0, 0.9 / max(length(bow), 1e-3)); bow += lie * 0.2;
  gA0 = min(length(lie), 1.4); gA1 = length(bow);
  gD = lie + bow; gD = length(gD) > 1e-4 ? normalize(gD) : vec2(1.0, 0.0);
  gL = H * (1.0 - 0.4 * smoothstep(0.0, 0.6, f)) * (1.0 - smoothstep(0.6, 1.0, f)) * (1.0 - 0.5 * ps);   // ложится и убывает
  gB = aP.xyz - vec3(0.0, 0.3 + 0.05 * R, 0.0);
  float v = 0.0, x = 0.0, front = 0.0, up = 0.0, side = 0.0;           // место на языке: вдоль оси, поперёк, к глазу, выше кончика
  float sw = 0.0;
  if (part < 0.5) {                                                    // тело
    v = aT.y;
    float e = (n1(v * 3.4 - t * 0.7 + seed * 31.0, aT.x * 19.0 + floor(seed * 97.0)) - 0.5) * 2.0;
    // низ — углом, а не обрубом; дальше бока вогнуты, к вершине — остриё; края лижут снизу вверх
    float w = v < 0.05 ? 0.3 : 1.16 * pow(1.0 - v, 1.25) + 0.16 * v * (1.0 - v);
    x = aT.x * max(R * (w + 0.36 * e * smoothstep(0.05, 0.35, v) * (1.0 - v * v)), 0.0);
    v = v * cut + (v > 0.05 && v < 0.12 ? 0.13 * (h1(seed * 47.0 + aT.x) - 0.5) : 0.0); vCode = 0.8;   // низ у каждого скошен по-своему
  } else if (part < 1.5) {                                             // зубец сбоку
    float g = h1(seed * 23.0) > 0.5 ? 1.0 : -1.0, q = 0.5 + 0.5 * sin(t * 0.8 + seed * 30.0);
    v = aT.y > 0.75 ? 0.52 + 0.3 * q : aT.y;
    x = g * R * (aT.y > 0.75 ? 0.4 + 0.62 * q : aT.x); vCode = 0.8;
  } else if (part < 2.5) {                                             // клинья свечой у земли
    float g = h1(seed * 37.0) > 0.5 ? 1.0 : -1.0, q = sin(t * 1.05 + seed * 20.0 + aT.w * 2.4);
    float fk = max(smoothstep(600.0, 2100.0, dist), 0.3 * smoothstep(110.0, 380.0, dist));   // издали свечи больше: полоса огня переходит в нитку на горизонте
    v = aT.y * (aT.w < 0.5 ? mix(0.35 + 0.07 * q, 0.86, fk) : 0.21 + 0.05 * q) + (aT.x != 0.0 ? 0.13 * (h1(seed * 47.0 + aT.x) - 0.5) : 0.0);
    x = R * (aT.w < 0.5 ? aT.x * mix(0.62, 1.15, fk) + step(0.5, aT.y) * 0.3 * sin(t * 0.7 + seed * 44.0) : g * (0.58 + aT.x * 0.26)); front = 1.0; vCode = 0.6;
  } else if (part < 3.5) {                                             // светлый просвет: поднимается внутри тела и сходит на нет
    float c = t / (3.4 + 2.0 * h1(seed * 71.0 + aT.w)) + h1(seed * 5.0 + aT.w * 3.0), q = fract(c), z = h1(floor(c) * 0.71 + seed * 29.0 + aT.w);
    float k = pow(sin(3.14159 * q), 0.6) * smoothstep(9.0, 14.0, R * px);
    v = 0.34 + 0.42 * q + aT.y * (0.12 + 0.11 * z) * k;
    x = R * ((1.0 - v) * (z - 0.5) * 0.8 + aT.x * (0.2 + 0.2 * z) * (1.1 - q) * k); front = 1.6; vCode = 0.6;
  } else {                                                             // лоскуты: бывший кончик выходит из языка, уходит вверх и по ветру, тает
    float q = clamp((p - 0.12 * aT.w) / 0.62, 0.0, 1.0), k = tears * smoothstep(7.0, 11.0, R * px) * (aT.w < 0.5 ? 1.0 : 0.65);
    float a = (q * 1.6 + 0.3) * (h1(seed * 19.0 + aT.w) - 0.5) * 2.0, ca = cos(a), sa = sin(a);                          // чуть кренится на лету
    float lx = aT.x * min(R * 0.13, 0.7) * k * smoothstep(0.0, 0.2, q) * (1.0 - q), ly = aT.y * min(H * 0.12, 2.2) * k * (1.0 - q * q);
    v = 0.86; up = H * (0.7 * q - 0.02) + lx * sa + ly * ca;
    x = R * ((aT.w < 0.5 ? 0.0 : 0.3 * q) + 0.35 * sin(q * 4.0 + seed * 20.0) * q) + lx * ca - ly * sa; side = 0.45 * H * q; vCode = 0.8;
    gL *= step(f + ps, 0.3); up *= step(f + ps, 0.3);
  }
  sw = R * (0.7 * v * sin(t * 0.9 + seed * TAU + v * 2.6) + 0.5 * v * v * sin(t * 1.7 + seed * 41.0) + 1.1 * v * v * (h1(seed * 83.0) - 0.5));
  vec3 T3; vec3 c = axis(v, T3); vec3 ey = uEye - c;
  vec3 r = cross(T3, ey); r /= max(length(r), 1e-3);
  c += r * (x + sw) * (1.0 - smoothstep(0.65, 0.97, f)) + vec3(uBlow.x * side, up, uBlow.y * side) + ey / max(length(ey), 1.0) * front * (0.35 + 0.0004 * dist);
  if (fog) { vCode = 0.0; vTone = 0.92 - 0.8 * v; }
  gl_Position = uVP * vec4(c, 1.0);
}`;
const FLAME_FS = `#version 300 es
precision highp float;
flat in float vCode; in float vTone;
layout(location=0) out vec4 o;
void main() { o = vCode < 0.1 ? vec4(max(vTone, 0.0), 0.0, 0.0, 0.0) : vec4(vCode < 0.7 ? 0.9 : 0.6, vCode, 0.0, 0.0); }`;
// шаблон языка: точки (поперёк, вдоль, часть, номер) и грани; far — дальний, без мелочи. Угольки — семь на кучку
export function flameShape(far = false) {
  const v = [], i = [], add = (x, y, part, n = 0) => { v.push(x, y, part, n); return v.length / 4 - 1; };
  let was = null;
  for (const y of far ? [0, 0.11, 0.42, 0.74] : [0, 0.11, 0.24, 0.38, 0.54, 0.7, 0.86]) { const now = [add(-1, y, 0), add(1, y, 0)]; if (was) i.push(was[0], was[1], now[1], was[0], now[1], now[0]); was = now; }
  i.push(was[0], was[1], add(0, 1, 0));
  for (const n of far ? [0] : [0, 1]) { const a = add(-1, 0.2, 2, n), b = add(0, 0, 2, n), c = add(1, 0.2, 2, n), d = add(0, 1, 2, n); i.push(a, b, d, b, c, d); }   // клин: низ углом
  if (!far) {
    const a = add(0.1, 0.2, 1), b = add(0.5, 0.26, 1), c = add(1, 1, 1), d = add(0.05, 0.52, 1); i.push(a, b, c, a, c, d);
    for (const n of [0, 1]) { const a = add(0, -1, 3, n), b = add(0.95, -0.45, 3, n), c = add(0.34, 0.25, 3, n), d = add(0.12, 1, 3, n), e = add(-0.4, 0.1, 3, n), f = add(-0.95, -0.6, 3, n); i.push(a, b, f, b, c, f, f, c, e, c, d, e); }   // просвет — язычок остриём кверху
    for (const n of [0, 1]) { const a = add(0.2, -1, 4, n), b = add(1, -0.25, 4, n), c = add(-0.5, 1, 4, n), d = add(-1, 0.05, 4, n); i.push(a, b, c, a, c, d); }
  }
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}
export function emberShape() {
  const v = [], i = [];
  for (let n = 0; n < 7; n++) { const k = v.length / 4; for (const [x, y] of n % 2 ? [[-1, 0], [1, 0], [0.55, 1], [-0.7, 0.8]] : [[-0.8, 0], [1, 0], [0.2, 0.75], [-0.4, 0.95]]) v.push(x, y, 5, n); i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}

// языки — по клеткам земли FLAME_CELL: { at — с какого языка, n — сколько, x, z — середина, r — охват }; угли — отдельно
const FLAME_CELL = 180, FLAME_NEAR = 430, FLAME_FAR = 2720;
export function flameBlocks(data) {
  const cells = new Map(), ash = [], n = data.length / 8, one = k => data.subarray(k * 8, k * 8 + 8), blocks = [];
  for (let k = 0; k < n; k++) {
    if (data[k * 8 + 7] >= 4) { ash.push(k); continue; }
    const key = Math.floor(data[k * 8] / FLAME_CELL) * 4096 + Math.floor(data[k * 8 + 2] / FLAME_CELL), c = cells.get(key);
    if (c) c.push(k); else cells.set(key, [k]);
  }
  const pack = list => { const d = new Float32Array(list.length * 8); list.forEach((k, i) => d.set(one(k), i * 8)); return d; };
  let at = 0;
  for (const c of cells.values()) {
    const X = c.map(k => data[k * 8]), Z = c.map(k => data[k * 8 + 2]), x = (Math.min(...X) + Math.max(...X)) / 2, z = (Math.min(...Z) + Math.max(...Z)) / 2;
    blocks.push({ at, n: c.length, x, z, r: Math.max(...c.map((k, i) => Math.hypot(X[i] - x, Z[i] - z) + data[k * 8 + 3] * 2.8 + data[k * 8 + 4])) });
    at += c.length;
  }
  return { live: pack([...cells.values()].flat()), ash: pack(ash), blocks };
}
// как рисовать клетку в этом кадре: 0 — не видна (за спиной, сбоку, дальше дальности), 1 — целиком, 2 — простым шаблоном
export function blockLod(b, F) {
  const dx = b.x - F.eye[0], dz = b.z - F.eye[2], d = Math.hypot(dx, dz); if (d - b.r > FLAME_FAR) return 0;
  const lod = d - b.r < FLAME_NEAR ? 1 : 2, c = Math.hypot(F.fwd[0], F.fwd[2]), low = c - F.tanY * Math.abs(F.fwd[1]);   // смотрит круто вниз или вверх — по бокам не отсекаем
  if (d < b.r + 4 || low < 0.25) return lod;
  const fx = F.fwd[0] / c, fz = F.fwd[2] / c, on = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx), t = F.tanX * 1.06 / low;
  return (side - on * t) / Math.hypot(1, t) < b.r ? lod : 0;
}

const POST_VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const POST_FS = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform highp sampler2D uDepth;
uniform sampler2D uNoise;
uniform vec2 uRes, uTan;
uniform mat3 uCamRot;
uniform float uNear, uFar, uPat, uNight, uHaze, uFogD, uFogLum, uEdges, uStars, uFireZ, uIdZ, uMoonPhase;
uniform vec4 uRim; uniform float uRimR;                              // кольцо огня: середина городка от глаза (x, z) и его полуразмеры; радиус (0 — не спрашивают) — rimFar
uniform float uMoonInk;                                      // краска луны: 0.8 — киноварь (по умолчанию, слово автора 20.12), 0.4 — кость (?moon=bone; солнце)
uniform vec4 uMoonAt;                                        // светило в кадре (moon.js moonAt): середина диска — целая точка кадра, мера — точек кадра на точку плоской игры по x и y; z = 0 — светила нет
uniform float uMoonCut;                                      // ущерб плоской игры по левому краю диска: 1 — луна (киноварь и кость), 0 — солнце
uniform float uTick, uGlitch, uGClock;   // uGClock — часы сбоя: в «меньше движения» ступенями по четверти секунды (seam.js glitchClock)
uniform vec4 uPlate;                                         // пластина (plate.js): зерно, ячейка зерна (точек кадра), плёнка (0 — зерно стоит на листе, 1 — новое каждый кадр), кромка (точек)
uniform vec4 uVig;                                           // виньетка кольца (plate.js VIGN): круглая, линза, след доски, полосы вытирания
uniform vec4 uScr[8];                                        // царапины (plate.js): по две четвёрки на волосок — [x, y, угол, длина], [сила, фаза, размах, частота]
uniform int uMis;                                            // приводка: тёплая форма сдвинута на столько точек вправо
uniform vec4 uWake;                                         // пробуждение и сборка после шва: веки (1 — закрыты), клетка ниже строки развёртки, клетка выше, строка (0…1 сверху)
uniform vec4 uSeam;                                          // шов между зонами (seam.js): распущено, нити изнанки, поворот ткани (0 лицо · 1 изнанка · 2 лицо), часы шва, с
uniform vec4 uMed[4];                                        // носитель эпохи: [0], [1] — новый, [2], [3] — прежний; штрих, офорт, точка, строка | блоки, дрейф, зерно, уголь
uniform vec4 uMedP[2];                                       // ветка узора носителя (кольца 1–3): [0] — новый, [1] — прежний; номер (1 выбивка, 2 тессера, 3 нож), доля, шаг, угол
uniform float uLow;                                          // низкий ключ кадра (render.js lowKey): 0 — день под солнцем, 1 — ночь; нож печатает тон по ключу
uniform float uMedLine;                                      // новый носитель лёг выше этой строки (0…1 сверху); без шва — весь кадр
uniform vec4 uDark;                                          // изнанка (under.js): x — темно, y — круг уголька, z — волна стука (радиус), w — её сила
uniform vec4 uAir;                                           // погода (weather.js): пар над кольцом огня; сколько на нём огня; кадр негативом; красный полдень
uniform mat3 uFace; uniform vec4 uFaceK; uniform sampler2D uFaceT;    // лицо солнца в полдень (sunface.js): вправо, вверх, куда; tg радиуса, витков, насколько лицо проступило; тень черт
uniform float uFrost;                                        // иней на стекле кадра (криосклеп, under7.js): ползёт от краёв — растр инверсией
uniform vec4 uHeat;                                          // дрожь воздуха у огня (rotprint.js): на сколько точек ходят ряды (0 — нет), куда огонь (x, z) и сколько до него
uniform int uMode;                                           // 0 — растр по экрану, 1 — по взгляду, 2 — гладко, 3 — коды кадра вместо красок (печать распада)
out vec4 o;
const vec3 NIGHT = vec3(13.0, 11.0, 10.0) / 255.0, BONE = vec3(217.0, 207.0, 184.0) / 255.0;
const vec3 CANDLE = vec3(226.0, 138.0, 58.0) / 255.0, CINN = vec3(194.0, 59.0, 43.0) / 255.0, BLUE = vec3(${BLUE.map(v => v.toFixed(1)).join(', ')}) / 255.0;   // BLUE — только в луже подлинника
${OIL_PRINT_GLSL}// диск светила в точке (u, v) — от его целой середины в точках плоской игры, v вверх: закрашен ли (moon.js moonLit — тот же
// счёт). Диск — 9 точек; с фазы 0,05 тень серпа — тот же диск, сдвинутый влево на 18 × фазу: светлая сторона справа, как в
// плоской игре; ущерб плоской игры (src/render/ink.js drawMoon) — чёрная форма по левому краю, шириной max(0, 3 − |dy|/3)
// на строках |dy| ≤ 6, у луны, не у солнца. Без векторной арифметики — тест вычисляет её как есть (test/proto3d.mjs)
bool moonLit(float u, float v) {
  if (u * u + v * v >= 81.0) return false;
  float s = u + 18.0 * uMoonPhase, dy = floor(-v);
  if (uMoonPhase >= 0.05 && s * s + v * v < 81.0) return false;
  return !(uMoonCut > 0.5 && abs(dy) <= 6.0 && u < floor(max(0.0, 3.0 - abs(dy) / 3.0)) - 9.0);
}

float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// порог синего шума в точке узора (клетка 64×64 повторяется)
float nz(vec2 c) { return (texelFetch(uNoise, ivec2(mod(floor(c), 64.0)), 0).r * 255.0 + 0.5) / 256.0; }
// тот же шум, но гладко между точками: пятна без квадратных краёв (зёрна инея)
float snz(vec2 c) { vec2 i = floor(c), f = fract(c); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(nz(i), nz(i + vec2(1.0, 0.0)), f.x), mix(nz(i + vec2(0.0, 1.0)), nz(i + vec2(1.0, 1.0)), f.x), f.y); }
${NOON_DECL}
// узор на сфере вокруг глаза: шесть граней, развёртка равноугольная (точки узора почти равны)
vec3 dirQ(vec3 d) {
  vec3 a = abs(d); vec2 uv; float f;
  if (a.z >= a.x && a.z >= a.y) { uv = vec2(d.x, d.y) / a.z; f = d.z > 0.0 ? 0.0 : 1.0; }
  else if (a.x >= a.y) { uv = vec2(d.z, d.y) / a.x; f = d.x > 0.0 ? 2.0 : 3.0; }
  else { uv = vec2(d.x, d.z) / a.y; f = d.y > 0.0 ? 4.0 : 5.0; }
  uv = atan(uv) * 1.2732395;
  return vec3((uv * 0.5 + 0.5) * (2.0 * uPat) + f * vec2(17.0, 41.0), f);
}
// тон точки для выбора краски контура: у форм он записан в R, у земли и карточек — по краске
float lumOf(vec4 s) { if (s.g > 0.68 && s.g < 0.7) return 0.1; if (s.b > 0.0015) return s.r; return s.g > 0.9 ? s.r * 0.7 : s.g > 0.7 ? 0.6 : s.g > 0.5 ? 0.9 : s.g > 0.3 ? 1.0 : s.g > 0.1 ? 0.0 : s.r; }
#ifdef SKY_BONE
// небо костью (проба Д1 критики 22.12, ?sky=bone; proto3d/sky.js): днём небо печатается тоном — редкой точкой ночи по кости, растром
// носителя. uSky: x — тон у горизонта, y — к зениту, z — крутизна спада от горизонта, w — вид солнца (0 — костью, как было; 1 — кольцо
// ночью; 2 — диск ночью); uSkyVig — доля виньетки пластины на небе. Ночью x = y = 0 — и кадр тот же, что без флага. el — синус
// высоты над горизонтом
uniform vec4 uSky;
uniform float uSkyVig;
uniform float uSkyEdge;                                      // контур вещи против светлого неба, точек: 2 — светлой вещи вторая точка внутрь (sky.js BONE.EDGE), 1 — одна
uniform float uSkyScan;                                      // доля затемнения строк развёртки на небе костью (кольцо 8): 1 — как на земле, 0 — небо гравюрой
float skyBone(float el) { float b = max(0.0, 1.0 - el * uSky.z); return uSky.y + (uSky.x - uSky.y) * b * b; }
// тон неба в точке: дымка у горизонта, как была, и кость неба — что светлее; ниже горизонта — туман
float skyLum(float el) { if (el < 0.0) return uFogLum; float hb = max(0.0, 1.0 - el * 3.5); return max(uHaze * hb * hb, skyBone(el)); }
#endif

// кольцо огня по этому лучу — вдали? Земля в кадре тянется до бесконечности, и нитка огня ложилась на любой горизонт — и у самой
// кромки, где огонь стоит рядом, и за ним, где дальше только пустыня. Идём лучом до кольца (городок — прямоугольник, кольцо —
// ровно uRimR от него): ближе RIM_NEAR — там языки и костры, нитки нет; глаз за кольцом — нет вовсе. uRimR = 0 — не спрашивают
const float RIM_NEAR = 2600.0;
bool waterInk(float g) { return g > 0.64 && g < 0.7; }                                  // небо в луже и плёнка на воде: не тёплое, приводка их не двигает
bool farFire(float g) { return abs(g - 0.62) < 0.006 || abs(g - 0.82) < 0.006; }     // огонь на горизонте (BEACON_FS)
bool rimFar(vec2 u) {
  if (uRimR <= 0.0) return true;
  u = normalize(u);
  float t = 0.0;
  for (int i = 0; i < 14; i++) { float s = uRimR - length(max(abs(u * t - uRim.xy) - uRim.zw, 0.0)); if (s < 8.0) break; t += s; }
  return t > RIM_NEAR;
}
// ── свои носители колец 1–3 (seam.js stipple · tessera · woodcut; слово автора 20.12 — вопрос 1 записки о рисовке эпох,
// вариант «б»): порог ветки в целой точке узора. Все три неподвижны; тон честный (доля ночи ≈ 1 − яркость), кроме ножа днём:
// у него порог сдвинут к чёрному. Писаны без векторной арифметики — тест вычисляет их как есть (test/proto3d.mjs) ──
// выбивка: кадр не напечатан, а выбит — ямки растут с темнотой и не сливаются в лабиринт. Клетки 6×4 в шашку (A и B),
// шашка наклонена на 7°, но решёткой не стоит — ряды ударов от руки, а не сетка: сперва столбцы то шире, то уже, а ряды
// то выше, то ниже (гладкая растяжка вдоль своей оси, наклон до 0,44 — порядок клеток тот же), затем столбцы гнутся по
// высоте (±2,75 точки на волне 9), а ряды — по уже согнутой ширине (±2,5); наклон сдвигов меньше 1. Сдвиги идут друг за
// другом, каждый — по одной оси: отображение взаимно однозначно, складок нет. Рядов на долю клетки не сдвигаем — шашка
// цела. До середины шкалы темнеют только клетки A: ямка заводится в свой срок (у клетки свой, s — до 0,45 шкалы: в свету
// ямки редкие и в случайных клетках), растёт ударами — восемь полос равной площади вокруг своей середины ямки, у полосы
// рваный край — и к середине шкалы заполняет клетку. За серединой так же, наоборот: светлые лунки в клетках B сжимаются
// к своей середине — в глухой тени светлые ямки, процарапанный чернолак. Клетки A касаются только углами у стыка четырёх
// клеток: угол клетки — точки, откуда один шаг к соседней точке кадра (по местному наклону сетки, с запасом в четверть
// точки) перешагнул бы обе границы; углы темнеют в самом конце фазы, верхние раньше нижних, — у любого стыка из двух углов
// A один верхний, другой нижний, и пока нижний светел, ямки не касаются; в фазе B первыми темнеют нижние углы — лунки не
// касаются.
// Тон честный: полосы равной площади (PECK_Q — квантили по выборке узора), сроки выровнены по общей доле (peckPhi), углы —
// своим отрезком шкалы (PECK_CL — доля клетки вне углов, в среднем по полю; числа выверены тестом)
const float PECK_Q[7] = float[7](-0.028, 0.053, 0.119, 0.18, 0.239, 0.315, 0.427);
const float PECK_CL = 0.831;
// гладкий шум вдоль оси по двум соседним числам таблицы (n0, n1) и доле f: значение (−0,5…0,5) и наклон на единицу шага
float pkV(float n0, float n1, float f) { return mix(n0, n1, f * f * (3.0 - 2.0 * f)) - 0.5; }
float pkD(float n0, float n1, float f) { return 6.0 * (n1 - n0) * f * (1.0 - f); }
// доля клеток A, у которых удар со сроком s и местом r ∈ [0, 1) в клетке лёг раньше x (s ровно по 0…0,45): выравнивает шкалу
float peckPhi(float x) { float m = min(x, 0.45); return min(1.0, (m - (0.5 - x) * log(0.5 / (0.5 - m))) / 0.45); }
float peckTh(float x, float y) {
  float px = x * 0.99254615 + y * 0.12186934, py = y * 0.99254615 - x * 0.12186934;   // наклон 7°
  float t = px / 14.0, c0 = floor(t), f = t - c0, n0 = nz(vec2(c0, 43.0)), n1 = nz(vec2(c0 + 1.0, 43.0));
  float ux = px + 4.0 * pkV(n0, n1, f), dux = 1.0 + 4.0 / 14.0 * pkD(n0, n1, f);          // столбцы то шире, то уже
  t = py / 12.0; c0 = floor(t); f = t - c0; n0 = nz(vec2(47.0, c0)); n1 = nz(vec2(47.0, c0 + 1.0));
  float vy = py + 3.5 * pkV(n0, n1, f), dvy = 1.0 + 3.5 / 12.0 * pkD(n0, n1, f);          // ряды то выше, то ниже
  t = vy / 9.0; c0 = floor(t); f = t - c0; n0 = nz(vec2(c0, 7.0)); n1 = nz(vec2(c0 + 1.0, 7.0));
  float gx = ux + 5.5 * pkV(n0, n1, f), sx = 5.5 / 9.0 * pkD(n0, n1, f) * dvy;            // столбцы гнутся по высоте
  t = gx / 9.0; c0 = floor(t); f = t - c0; n0 = nz(vec2(29.0, c0)); n1 = nz(vec2(29.0, c0 + 1.0));
  float gy = vy + 5.0 * pkV(n0, n1, f), sy = 5.0 / 9.0 * pkD(n0, n1, f);                   // ряды — по согнутой ширине
  float hx = dux * 0.99254615 - sx * 0.12186934, wx = dux * 0.12186934 + sx * 0.99254615; // шаг к соседней точке кадра в
  float hy = sy * hx - dvy * 0.12186934, wy = sy * wx + dvy * 0.99254615;                 // мере клеток: вправо (h), вверх (w)
  float i = floor(gx / 6.0), j = floor(gy / 4.0), fx = gx / 6.0 - i - 0.5, fy = gy / 4.0 - j - 0.5;
  float dx = (0.5 - abs(fx)) * 6.0, dy = (0.5 - abs(fy)) * 4.0;                            // до ближних границ клетки
  float u = nz(vec2(i * 7.0 + 13.0, j * 5.0 + 3.0)), h = 0.25 * (1.0 - PECK_CL);
  bool a = mod(i + j, 2.0) < 0.5;
  if ((dx < abs(hx) + 0.25 && dy < abs(hy) + 0.25) || (dx < abs(wx) + 0.25 && dy < abs(wy) + 0.25))   // угол — в конце фазы
    return 1.0 - (a ? 0.5 - (fy > 0.0 ? 2.0 : 1.0) * h + u * h : 0.5 + (fy > 0.0 ? 1.0 : 0.0) * h + u * h);
  float ox = 0.6 * (hash(vec2(i + 0.37, j + 5.1)) - 0.5), oy = 0.6 * (hash(vec2(i + 9.3, j + 0.61)) - 0.5);   // середина ямки
  float e = (fx - ox) * (fx - ox) + (fy - oy) * (fy - oy) + 0.4 * (nz(vec2(x, y)) - 0.5), b = 0.0;
  for (int k = 0; k < 7; k++) b += step(PECK_Q[k], e);
  float s = 0.45 * nz(vec2(i * 3.0 + 41.0, j * 11.0 + 19.0)), ph = peckPhi(s + min((b + u) / 8.0, 0.99999) * (0.5 - s));
  return a ? 1.0 - 0.5 * PECK_CL * ph : 0.5 * PECK_CL * ph;
}
// тессера: клетка S×S, камешек (S−1)², шов раствора справа и снизу; ряды вперевязку — через ряд сдвиг на полклетки.
// У камешка один порог на клетку — тон по клетке. Пороги поделены: камешек — низ шкалы, шов — верх, поэтому шов темнеет
// первым и виден в свету и в среднем тоне (в свету — не весь: отрезок у камешка темнеет разом), а в ночи пустота остаётся
// пустотой. Изредка лакуна: камешки выпали — сквозь них гравюра как есть. Только на поверхности: небо — гравюрой (main).
// В низком ключе (ночь, сумерки — uLow) камешек печатается точками, а не плиткой: порог берётся по точке, а не по клетке,
// у доли low точек (жребий по месту). Оба порога ровны по шкале, поэтому тон тот же при любом ключе; ночью кольцо 2 не
// усыпано светлыми плитками 3×3 (свежий глаз 20.12: те же «квадратики», что автор назвал изъяном пробы на небе)
float tessTh(float x, float y, float S, float low) {
  float r = floor(y / S), xs = x + 0.5 * S * mod(r, 2.0);
  float cx = floor(xs / S), fx = xs - cx * S, fy = y - r * S;
  float stone = (S - 1.0) * (S - 1.0) / (S * S);
  if (hash(vec2(floor(cx / 3.0) + 17.3, floor(r / 2.0) + 17.3)) < 0.012 && hash(vec2(cx + 3.3, r + 3.3)) < 0.7) return nz(vec2(x, y));
  if (fx < S - 1.5 && fy < S - 1.5) return stone * (hash(vec2(x + 0.37, y + 0.71)) < low ? nz(vec2(x, y)) : nz(vec2(cx + 29.0, r + 29.0)));
  return stone + (1.0 - stone) * nz(vec2(cx * 2.0 + step(fy, S - 1.5) + 13.0, r + 13.0));
}
// нож (ксилография): свет вынут из доски. Резы с шагом P почти лёжа (угол ang), фаза медленно виляет вдоль реза (гладкий
// шум, ±1,5 точки на полсотни), ширина рваная — отрезками по семь точек, зерно на кромке. Днём порог сдвинут к чёрному:
// темнее 0,3 — сплошная чёрная масса, светлее 0,92 — белое поле, между — чёрная линия по белому, к тени — белый рез по
// чёрному. В низком ключе (low → 1: ночь, низкое солнце — render.js lowKey, по свету, которым печатается кадр) резчик ставит
// чёрное по ключу картинки: рез тот же, но порог честный — сгиб |tri + j| ровен по шкале, и ночь ножа светла, как ночь
// гравюры, только резами, а не точками. Изредка в чёрном — волокно доски: тонкая светлая нить вдоль доски (днём: ночью
// чёрных масс нет, и нить только подняла бы тон)
float knifeTh(float x, float y, float P, float ang, float low) {
  float a = radians(ang), u = x * cos(a) + y * sin(a), v = y * cos(a) - x * sin(a);
  float s = (v + 3.0 * (snz(vec2(u / 41.0 + 5.0, v / 29.0 + 5.0)) - 0.5)) / P, tri = abs(2.0 * fract(s) - 1.0);   // tri 1 — середина чёрной линии
  float j = 0.1 * (nz(vec2(x + 47.0, y + 47.0)) - 0.5) + 0.08 * (hash(vec2(floor(u / 7.0) + 0.3, floor(s + 0.5) + 0.3)) - 0.5);
  float t = mix(0.3 + 0.62 * tri + j, 1.0 - abs(1.0 - abs(tri + j)), low);
  if (hash(vec2(floor((x + 37.0 * hash(vec2(y, 3.0))) / 23.0) + 0.5, y + 0.5)) < 0.02 * (1.0 - low)) t = min(t, 0.12);   // волокно — в чёрных массах дня
  return t;
}

void main() {
  ivec2 mx = ivec2(uRes) - 1;
  vec2 fc = gl_FragCoord.xy;
  // дрожь воздуха: ряды ходят целыми точками, медленной волной; к огню сильнее, над ним сходит, под ногами едва
  if (uHeat.x > 0.0) {
    vec2 nd = fc / uRes * 2.0 - 1.0;
    vec3 v = uCamRot * vec3(nd * uTan, 1.0);
    float l = length(v.xz), c = dot(v.xz, uHeat.yz) / max(l, 1e-4), far = uHeat.w / max(c, 0.05), el = v.y / max(l, 1e-4);
    float near = c > 0.0 ? 1.0 - smoothstep(60.0, 420.0, far) : 0.0, foot = el < 0.0 ? clamp(21.0 / (-el * far), 0.0, 1.0) : 1.0 - smoothstep(0.12, 0.6, el);
    float row = floor(fc.y), w = 0.6 * sin(row * 0.21 + uTick * 0.031) + 0.4 * sin(row * 0.083 - uTick * 0.019 + 1.7);
    fc.x += floor(uHeat.x * (0.3 + 0.7 * near * foot) * w + 0.5);
  }
  // ── шов: ткань кадра поворачивается; на изнанке — уток рядами по три точки, протяжки, узелки ──
  bool turning = uSeam.z > 0.001 && uSeam.z < 1.999;
  float cz = turning ? cos(3.14159265 * uSeam.z) : 1.0;
  bool back = cz < 0.0, offCloth = false, gapRow = false, warp = false, knot = false;
  if (back && uSeam.y > 0.001) {
    float a = uSeam.y, band = floor(fc.y / 3.0);
    float st = floor(uSeam.w * 1.3 + hash(vec2(band, 2.0)) * 5.0);               // стежок лёг иначе — шагом, не плавно
    float L = 1.0 + floor(hash(vec2(band, st)) * 18.0 * a);                        // протяжка: нить держит одну точку
    float sh = floor(hash(vec2(band, st + 9.0)) * L);
    float x0 = floor((fc.x + sh) / L) * L - sh;
    knot = L > 5.0 && fc.x - x0 < 1.0 && mod(fc.y, 3.0) >= 1.0 && hash(vec2(x0, band)) < 0.6 * a;
    fc.x = x0 + 0.5;
    gapRow = mod(gl_FragCoord.y, 3.0) < 1.0;
    warp = mod(gl_FragCoord.x, 4.0) < 1.0;
  }
  if (turning) {                                                                   // ткань ребром — уже; за краем ночь; изнанка — зеркально
    float hw = uRes.x * 0.5, x = (fc.x - hw) / max(abs(cz), 1e-3);
    offCloth = abs(x) > hw;
    fc.x = hw + (back ? -x : x);
  }
  // кадр распускается — вязко: ряды утка сползают на несколько точек, основа — едва; редкий ряд ложится протяжкой
  if (uSeam.x > 0.001 && !back) {
    float k = uSeam.x, row = floor(gl_FragCoord.y), hr = hash(vec2(row, 7.0));
    float dx = k * k * 4.0 * sin(row * 0.11 + uSeam.w * 0.6 + hr * 6.283) * (0.25 + hr);
    float dy = k * k * k * 1.5 * (hash(vec2(floor(gl_FragCoord.x), 3.0)) - 0.5);
    float L = 4.0 + floor(12.0 * hash(vec2(row, 11.0)));
    if (hash(vec2(row, floor(uSeam.w * 0.7))) < k * k * 0.12) dx -= mod(gl_FragCoord.x + floor(hr * 40.0), L);
    fc += vec2(dx, dy);
  }
  ivec2 p = clamp(ivec2(fc), ivec2(0), mx);
  // носитель эпохи: выше строки — новый, ниже — прежний (без шва строка внизу — носитель один)
  bool fresh = (1.0 - gl_FragCoord.y / uRes.y) < uMedLine;
  vec4 mA = fresh ? uMed[0] : uMed[2], mB = fresh ? uMed[1] : uMed[3];
  ivec2 cb = ivec2(gl_FragCoord.xy) / 8;
  if (mA.w > 0.001 && hash(vec2(floor(gl_FragCoord.y / 5.0), floor(uTick * 0.03))) < 0.015 * mA.w) p.x = min(p.x + 3, mx.x);   // видеострока: ряд уехал — развёртка теряет синхрон
  if (mB.x > 0.001 && hash(vec2(cb) + floor(uTick * 0.012) * 13.0) < 0.16 * mB.x * (1.0 - uAir.w)) p = clamp(cb * 8 + 4, ivec2(0), mx);        // блоки сжатия: клетка — одной точкой
  // пробуждение и сборка после шва: кадр собирается заново блоками — ниже строки развёртки крупнее, выше уже мельче
  if (uWake.y > 1.5 || uWake.z > 1.5) {
    float B = (1.0 - gl_FragCoord.y / uRes.y) < uWake.w ? uWake.z : uWake.y;
    if (B > 1.5) p = clamp(ivec2(floor(vec2(p) / B) * B + B * 0.5), ivec2(0), mx);
  }
${NOON_KICK}  vec4 s = texelFetch(uScene, p, 0);
  float d = texelFetch(uDepth, p, 0).r;
  vec2 ndc = ((vec2(p) + 0.5) / uRes) * 2.0 - 1.0;
  vec3 dir = normalize(uCamRot * vec3(ndc.x * uTan.x, ndc.y * uTan.y, 1.0));
  vec3 q = dirQ(dir);
  vec2 qq = uMode == 0 ? vec2(p) : q.xy;                                            // узор: у экрана (режим 0) или на сфере взгляда
  float th = nz(qq);
  // носитель: порог — смесь узоров по весам; все нули — гравюра как есть
  float ws = mA.x + mA.y + mA.z + mA.w + mB.x + mB.y + mB.w;
  if (ws > 0.001) {
    float t = th * max(0.0, 1.0 - ws);
    if (mA.x > 0.0) t += mA.x * abs(2.0 * fract((qq.x + qq.y) / 3.0) - 1.0);                                   // штрих резца: косой, шаг три точки
    if (mA.y > 0.0) { float m = min(abs(2.0 * fract((qq.x + qq.y) / 4.0) - 1.0), abs(2.0 * fract((qq.x - qq.y) / 4.0) - 1.0));
      t += mA.y * (1.0 - (1.0 - m) * (1.0 - m)); }                                                              // офорт: сетка двух штрихов
    if (mA.z > 0.0) { vec2 g = fract(vec2(qq.x + qq.y, qq.x - qq.y) * (0.70710678 / 4.5)) - 0.5;
      t += mA.z * clamp(3.14159265 * dot(g, g), 0.0, 1.0); }                                                    // газетный растр: точка под 45°
    if (mA.w > 0.0) t += mA.w * nz(vec2(floor(qq.x * 0.5), qq.y) + 23.0);                                       // видеострока: точка вдвое шире
    if (mB.x > 0.0) { vec2 f = (vec2(ivec2(gl_FragCoord.xy) - cb * 8) + 0.5) / 8.0;
      float bu = floor(hash(vec2(cb) + 0.7) * 3.0), bv = floor(hash(vec2(cb) + 5.3) * 3.0);
      t += mB.x * (hash(vec2(cb) + 2.2) < 0.45 ? th : bu + bv < 0.5 ? 0.5 : 0.5 + 0.35 * cos(3.14159265 * bu * f.x) * cos(3.14159265 * bv * f.y)); }  // блоки сжатия: в части клеток — своя волна
    if (mB.y > 0.0) t += mB.y * nz(qq + vec2(uTick * 0.02, 7.0 * sin(uTick * 0.0021)));                         // растр плывёт
    if (mB.w > 0.0) t += mB.w * nz(vec2(floor((qq.x + 0.35 * qq.y) / 6.0), floor(qq.y / 2.0)) + 61.0);              // уголь: мазок наискось, шесть точек на две
    th = t;
  }
  if (uSeam.x > 0.001 && !back) th = mix(th, nz(qq + vec2(uSeam.w * 2.5, 31.0)), 0.6 * uSeam.x);              // кадр распускается — узор носителя ползёт
  if (mB.z > 0.0) th = mix(th, nz(floor(qq * 0.5) + 41.0), mB.z * 0.6);                                          // литографское зерно: комьями
  // своя ветка носителя (кольца 1–3) — только для кости и ночи: тёплое и киноварь её не видят («тепло не растрируется»).
  // Выбивка и тессера — только на поверхности (земля и стены; дальняя земля в тумане — тоже земля): небо и дымка над
  // горизонтом печатаются гравюрой — одиночные звёзды и точки, а не светлые квадратики и не комки ямок (слово автора 20.12
  // о тессере; выбивке — то же правило). Нож режет и небо: лежачие резы — обычная штриховка неба в ксилографии
  float thB = th;
  vec4 mP = fresh ? uMedP[0] : uMedP[1];
  if (mP.x > 0.5 && (mP.x > 2.5 || d < 1.0)) {
    vec2 ip = floor(qq);
    float tp = mP.x < 1.5 ? peckTh(ip.x, ip.y) : mP.x < 2.5 ? tessTh(ip.x, ip.y, mP.z, uLow) : knifeTh(ip.x, ip.y, mP.z, mP.w, uLow);
    if (uSeam.x > 0.001 && !back) tp = mix(tp, nz(qq + vec2(uSeam.w * 2.5, 31.0)), 0.6 * uSeam.x);             // распускается — ползёт и ветка
    thB = mix(th, tp, mP.y);
  }

  float lum = s.r, code = s.g;
  // приводка (plate.js): тёплая краска — свеча и киноварь сплошным пятном — печатается своей формой, сдвинутой на mis
  // точек вправо целиком; там, откуда форма ушла, остаётся тон под ней (по растру, как прочее). Тепло остаётся сплошным.
  // Видеострока сдвигает тёплое на точку — тем же приёмом (INK.md:49), а не точками вразброс
  int mis = max(uMis, mA.w > 0.45 ? 1 : 0);
  float warmIn = 0.0;                                                              // тёплая краска, легшая сюда со сдвигом
  bool warmKey = false;                                                            // пришла с формы, на которой рисунок (A сцены — 1): её контур и штрих — поверх
  if (mis > 0 && !farFire(code)) {
    vec4 ws = texelFetch(uScene, clamp(p - ivec2(mis, 0), ivec2(0), mx), 0);
    float gs = ws.g;
    if (gs > 0.5 && gs < 0.9 && !farFire(gs) && !waterInk(gs)) { warmIn = gs; warmKey = ws.a > 0.5; }
    else if (code > 0.5 && code < 0.9 && !waterInk(code)) code = 0.0;
  }
  bool sky = d >= 1.0;
  bool isWater = !sky && code > 0.01 && code < 0.05;
  if (sky) {
    code = 0.0;
    float el = dir.y;
    float hBand = max(0.0, 1.0 - el * 3.5);
    lum = uHaze * hBand * hBand;
#ifdef SKY_BONE
    lum = max(lum, skyBone(el));                                  // кость неба поверх дымки; ночью — ноль
    float sunR = 1e9;                                             // солнце: где точка на его диске (квадрат радиуса в мере диска)
#endif
    if (el < 0.0) lum = uFogLum;
    // звёзды: по одной точке в клетке узора, не каждая клетка
    vec2 cell = floor(q.xy / 9.0);
    float h = hash(cell + q.z * 57.0);
    vec2 sp = cell * 9.0 + floor(vec2(hash(cell + 3.7), hash(cell + 9.1)) * 9.0);
    bool star = el > 0.02 && h < uStars && floor(q.xy) == sp;   // печатается после светила: за его диском звезды не видно
    bool behind = false;                                          // точка за диском светила — в том числе за тёмной стороной
    // светило — плашкой одной краски, без растра (тепло и красное не растрируются). Как в плоской игре (src/render/ink.js
    // drawMoon), оно целиком стоит на целой точке: диск — от целой середины в точках кадра (moon.js moonAt), эллипсом в мере
    // диска; серп, ущерб и потёки — той же мерой, так что при повороте всё шагает вместе. Луна по умолчанию — киноварь,
    // «единственный красный» (слово автора 20.12; moon.js): её печатает тёплая форма — диск и потёки сдвинуты приводкой
    // вместе: луна считается в точке на mis левее, и где там вещь, луны нет. Кость (?moon=bone) и солнце — на месте и без
    // потёков. Лунное считается только около светила: в прямоугольнике диска и потёков (точка pm уже со сдвигом приводки)
    if (uMoonAt.z > 0.0) {
      bool moonRed = uMoonInk > 0.7;
      ivec2 pm = moonRed ? clamp(p - ivec2(mis, 0), ivec2(0), mx) : p;
      vec2 mc = vec2(pm) + 0.5 - uMoonAt.xy;                                          // от середины диска, в точках кадра
      if (abs(mc.x) < 9.0 * uMoonAt.z + 1.0 && mc.y < 9.0 * uMoonAt.w + 1.0 && mc.y > -18.0 * uMoonAt.w - 1.0 && texelFetch(uDepth, pm, 0).r >= 1.0) {
        float mu = mc.x / uMoonAt.z, mv = mc.y / uMoonAt.w;                           // в точках плоской игры
#ifdef SKY_BONE
        if (uMoonCut < 0.5) sunR = mu * mu + mv * mv;
#endif
        if (mu * mu + mv * mv < 81.0) { behind = true; if (moonLit(mu, mv)) code = uMoonInk; }
        else if (moonRed) {
          // потёки — краска стекла с формы: столбики под диском в точках кадра, числа плоской игры в мере диска на экране
          // (moon.js dripAt — тот же счёт). Потёк висит, только где диск над ним закрашен (серп, ущерб) и не закрыт вещью
          const float DX[3] = float[3](-4.0, 1.0, 5.0);                                // потёки плоской игры: dx от середины диска
          const float DL[3] = float[3](5.0, 9.0, 3.0);                                 // и длина столбика
          float dw = max(1.0, floor(uMoonAt.z + 0.5)), dv = (uMoonAt.y - float(pm.y) - 0.5) / uMoonAt.w;
          for (int i = 0; i < 3; i++) {
            float x0 = floor(uMoonAt.x + (DX[i] + 0.5) * uMoonAt.z - 0.5 * dw + 0.5);
            if (float(pm.x) < x0 || float(pm.x) >= x0 + dw || dv <= 0.0 || dv >= 8.0 + DL[i] + 0.6 * sin(uTick * 0.002 + DX[i])) continue;
            float ua = (x0 + 0.5 * dw - uMoonAt.x) / uMoonAt.z, va = 0.5 - sqrt(max(0.0, 81.0 - ua * ua));   // диск над потёком: у края, на полточки внутри
            if (texelFetch(uDepth, clamp(ivec2(uMoonAt.xy + vec2(ua, va) * uMoonAt.zw), ivec2(0), mx), 0).r >= 1.0 && moonLit(ua, va)) code = uMoonInk;
          }
        }
      }
    }
#ifdef SKY_BONE
    // солнце на костяном небе: костяной диск по кости пропадает. Кольцо (вид 1) — диск костью, без точек растра, по его краю линия
    // ночью в точку плоской игры, пока небо костью; диск ночью (вид 2) — пока небо за ним светлое. Киноварь — краска луны
    if (sunR < 81.0 && code > 0.3 && code < 0.5 && uSky.x > 0.0 && ((uSky.w > 0.5 && uSky.w < 1.5 && sunR >= 64.0) || (uSky.w > 1.5 && skyBone(el) >= 0.5))) code = 0.2;
#endif
    // край диска горит: там, где небо встречает дальнюю землю, — нитка сплошного тепла. Только на высоте земли: дальняя постройка стоит перед огнём чёрной, и по её краю нитка не идёт
    float db = texelFetch(uDepth, clamp(p - ivec2(0, 1), ivec2(0), mx), 0).r;
    float zb = uNear * uFar / (uFar - db * (uFar - uNear));
    if (db < 1.0 && zb > uFireZ && dir.y * min(zb, 12000.0) < 150.0 && rimFar(dir.xz) && (uAir.y > 0.999 || hash(vec2(floor(float(p.x) / 3.0), floor(uTick * 0.05))) < uAir.y)) code = 0.6;      // земля вдали тянется до бесконечности: высоту считаем не дальше двенадцати тысяч, иначе нитка мигала от наклона головы
    // кольцо огня стало кольцом пара (первый дождь): клубы поднимаются над горизонтом там, где стояла нитка
    if (uAir.x > 0.0 && el > -0.004 && el < 0.2 && code < 0.1) {
      float az = atan(dir.x, dir.z), h = uAir.x * (0.045 + 0.075 * snz(vec2(az * 19.0 + 100.0, uTick * 0.0022)) + 0.03 * snz(vec2(az * 61.0 + 200.0, uTick * 0.004)));
      float puff = 0.5 * snz(vec2(az * 88.0 + 100.0, el * 240.0 - uTick * 0.012)) + 0.5 * snz(vec2(az * 210.0 + 100.0, el * 520.0 - uTick * 0.022));
      if (rimFar(dir.xz)) lum = max(lum, uAir.x * (1.0 - smoothstep(0.25 * h, h, el)) * (0.35 + 0.75 * puff));
    }
    // звезда — там, где ничего не легло и диск светила её не закрыл: тёмная сторона (серп, ущерб) прячет звёзды за собой,
    // а дымку — нет (воздух перед светилом), она печатается растром, как небо рядом
    if (star && !behind && code < 0.1) code = 0.4;
  } else if (code < 0.1 || code > 0.9) {
    float z = uNear * uFar / (uFar - d * (uFar - uNear));
    float fog = 1.0 - exp(-z / uFogD);
    lum = mix(lum, uFogLum, fog);
    if (fog > 0.01 && code < 0.1) code = 0.0;
  }

  bool rimE = false;                                                 // полдень: контур — очерк вещи (остаётся), а не ребро и не буква (уходят)
  // контур: скачок глубины, которого не объясняет наклон плоскости (глубина в буфере линейна по экрану)
  bool edge = false;
#ifdef SKY_BONE
  // контур против неба — по тону неба: на светлом (днём — кость, в сумерки — полоса у горизонта) линия ночью, и тёмной вещи она не
  // нужна; на тёмном (ночь и её дымка) — ноль, как было, линия костью
  float skyE = skyLum(dir.y);
  if (skyE < 0.5) skyE = 0.0;
#endif
  if (uEdges > 0.5 && !sky) {
    float tol = 0.055 * (1.0 - d) + 2e-7;
    ivec2 offs[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
    float far = -1.0;
    for (int i = 0; i < 4; i++) {
      ivec2 pn = clamp(p + offs[i], ivec2(0), mx), po = clamp(p - offs[i], ivec2(0), mx);
      float dn = texelFetch(uDepth, pn, 0).r, dop = texelFetch(uDepth, po, 0).r;
#ifdef SKY_BONE
      if (dn - (2.0 * d - dop) > tol && dn - d > tol) { far = dn >= 1.0 ? skyE : lumOf(texelFetch(uScene, pn, 0)); }
#else
      if (dn - (2.0 * d - dop) > tol && dn - d > tol) { far = dn >= 1.0 ? 0.0 : lumOf(texelFetch(uScene, pn, 0)); }
#endif
      if (uAir.w > 0.0 && dn - (2.0 * d - dop) > tol && uNear * uFar * (1.0 / (uFar - dn * (uFar - uNear)) - 1.0 / (uFar - d * (uFar - uNear))) > 2.6) rimE = true;      // за краем вещи далеко — это её очерк, а не буква на доске
    }
    bool solidInk = s.a < 0.5;                                        // огонь и тёплое — без контура
    if (far >= 0.0) { if (!solidInk) { code = far < 0.5 ? 0.4 : 0.2; edge = true; } }
    else if (!solidInk) {
      // контур по смене номера грани (ребро формы) — вблизи; вдали рёбра слились бы в рябь
      float z = uNear * uFar / (uFar - d * (uFar - uNear));
      if (z < uIdZ) {
        float mine = lumOf(s);
        for (int i = 0; i < 2; i++) {
          ivec2 pn = clamp(p + (i == 0 ? ivec2(1, 0) : ivec2(0, 1)), ivec2(0), mx);
          vec4 sn = texelFetch(uScene, pn, 0);
          if (abs(sn.b - s.b) > 0.002 && sn.a > 0.5) {               // сосед без контура (огонь, пар) линии не даёт и с этой стороны
#ifdef SKY_BONE
            float other = texelFetch(uDepth, pn, 0).r >= 1.0 ? skyE : lumOf(sn);
#else
            float other = texelFetch(uDepth, pn, 0).r >= 1.0 ? 0.0 : lumOf(sn);
#endif
            if (abs(mine - other) < 0.55) { code = max(mine, other) < 0.25 ? 0.4 : 0.2; edge = true; }
          }
        }
      }
    }
#ifdef SKY_BONE
    // светлая вещь против светлого неба (стена под низким солнцем: Фарос утром — тон лица 0,72 против неба 0,82; проверка 23.12):
    // одной линии в точку мало — тон лица и неба один, и держит вещь только она. Вторая точка контура ложится внутрь вещи: точка,
    // от которой до неба две, а соседняя — контур против неба и той же вещи (скачка глубины к ней нет: ближний столб перед стеной
    // стену не чернит). Только светлой вещи — её тон (растр — по тону с дымкой, штрих — по краске) ближе 0,3 к тону неба: тёмной
    // хватает массы. Огонь и тёплое — без контура, как были; ночью и на тёмном небе skyE — ноль
    if (uSkyEdge > 1.5 && skyE >= 0.5 && far < 0.0 && !solidInk && !edge) {
      float mine = code > 0.3 && code < 0.5 ? 1.0 : code < 0.1 ? lum : 0.0;
      if (mine > skyE - 0.3) for (int i = 0; i < 4; i++) {
        ivec2 pn = clamp(p + offs[i], ivec2(0), mx), pf = clamp(p + 2 * offs[i], ivec2(0), mx);
        float dn = texelFetch(uDepth, pn, 0).r, tn = 0.055 * (1.0 - dn) + 2e-7;
        if (dn < 1.0 && d - dn <= tn && texelFetch(uDepth, pf, 0).r >= 1.0 && 1.0 - (2.0 * dn - d) > tn && 1.0 - dn > tn && texelFetch(uScene, pn, 0).a >= 0.5) { code = 0.2; edge = true; }
      }
    }
#endif
  }

  // вода: тёмная гладь, отражение неба, рябь; code=0.03 — из MODEL_FS
  if (isWater) {
    float rEl = reflect(dir, vec3(0.0, 1.0, 0.0)).y;
    float skyRef = uHaze * max(0.0, 1.0 - rEl * 3.0);
    float fresnel = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 3.0);
    float ripple = sin(gl_FragCoord.x * 0.13 + uTick * 0.9) * sin(gl_FragCoord.y * 0.09 + uTick * 0.7) * 0.03;
    float n2 = hash(gl_FragCoord.xy * 0.37 + uTick * 0.19) * 0.08;
    float refl = clamp(skyRef + ripple + n2, 0.0, 1.0);
    lum = mix(lum * 0.5, refl, 0.3 + 0.5 * fresnel);
    code = 0.0;
  }

  // изнанка: свет — только уголёк; за его кругом ночь (тепло и своя светлая краска видны и там);
  // волна стука на миг проводит по темноте контуры — дальняя стена позже ближней (эхолот)
  if (uDark.x > 0.5 && !sky) {
    float z = uNear * uFar / (uFar - d * (uFar - uNear));
    float vis = smoothstep(uDark.y * 1.05, uDark.y * 0.65, z);
    bool own = (code > 0.5 && code < 0.7) || (code > 0.43 && code < 0.48);
    if (!own && hash(gl_FragCoord.xy * 0.73 + 5.1) >= vis) { lum = 0.0; code = 0.0; }
    if (edge && uDark.w > 0.01 && hash(gl_FragCoord.xy + uTick * 0.61) < 1.6 * uDark.w * (1.0 - smoothstep(0.0, 24.0, abs(z - uDark.z)))) code = 0.4;
  }

  // тёплая форма ложится поверх всего, кроме рисунка формы, с которой пришла: контур и штрих (ночь) печатаются поверх сдвинутой
  // киновари — «чёрная форма сверху», как в плоской игре (src/render/ink.js); огонь без рисунка сдвигается чисто
  if (warmIn > 0.0 && !(warmKey && (edge || (code > 0.1 && code < 0.3)))) code = warmIn;
  bool warm = code > 0.5 && code < 0.9 && !(code > 0.68 && code < 0.7);              // сплошное тепло: пластина его не трогает. Плёнка на воде — не тепло: зерно листа на неё ложится, и красный полдень её берёт
  if (code > 0.68 && code < 0.7 && (uMode == 3 || (uAir.w > 0.0 && th < 4.0 * (uNoon.y > 0.0 ? 1.0 - uNoon.y : uAir.w)))) { lum = dot(oilInk(s.r, th), vec3(0.34)); code = 0.0; }   // распаду и красному полдню плёнка — просто вода: краски уходят за первую четверть и возвращаются за последнюю
  if (uMode == 3) { o = vec4(lum, code, edge ? 1.0 : min(s.b, 0.9), s.a); return; }   // коды кадра — печати распада: тон, краска, контур (1) или номер грани, метка keep
  vec3 col;
  if (code > 0.9) col = uMode == 2 ? mix(NIGHT, CINN, clamp(lum, 0.0, 1.0)) : (lum > th ? CINN : NIGHT);
  else if (code > 0.7) col = CINN;
  else if (code > 0.64 && code < 0.68) col = lum > th ? BONE : BLUE;           // дневное небо в луже (rainfall.js dayTone)
  else if (code > 0.68 && code < 0.7) col = oilInk(s.r, th);                   // бензин: плашкой, в просветах чёрная вода (oilfilm.js)
  else if (code > 0.5) col = CANDLE;
  else if (code > 0.3) col = BONE;
  else if (code > 0.1) col = NIGHT;
  else if (uMode == 2) col = mix(NIGHT, BONE, clamp(lum, 0.0, 1.0));
  else col = lum > thB ? BONE : NIGHT;
  // видеострока: строки развёртки темнее через одну (тёплое сползает на точку вправо целиком — приводкой, выше); тепло — нет:
  // огонь и окно сплошные и в кольце 8, и в U5 («тепло не растрируется», NEUROSTYLE:25)
#ifdef SKY_BONE
  // небо костью в кольце 8: большая светлая плоскость через строку сереет, и башня против неё — серое на сером (проверка 23.12).
  // Доля uSkyScan (sky.js BONE.SCAN; ?skyScan=0 — небо гравюрой, без затемнения строк) — пока небо костью; небо гаснет — строки
  // возвращаются плавно, и ночью счёт тот же, что без флага
  if (!warm && mA.w > 0.001 && mod(gl_FragCoord.y, 2.0) >= 1.0) col = mix(col, NIGHT, 0.45 * mA.w * (sky ? 1.0 - (1.0 - uSkyScan) * clamp(uSky.x * 4.0, 0.0, 1.0) : 1.0));
#else
  if (!warm && mA.w > 0.001 && mod(gl_FragCoord.y, 2.0) >= 1.0) col = mix(col, NIGHT, 0.45 * mA.w);
#endif
  // красный полдень: чёрная форма сходит с листа, остаётся одна красная (noonink.js). Тёплое, голубое в луже и тень руки на стене (краска 0,25) — как были
${NOON_PRINT}  // изнанка: между рядами утка — ночь, основа проступает через четыре точки, на концах светлых протяжек — узелки
  if (back && uSeam.y > 0.001) {
    bool lit = col.r > 0.5;
    if (gapRow) col = mix(col, NIGHT, 0.8 * uSeam.y);
    else if (warp) col = mix(col, NIGHT, 0.3 * uSeam.y);
    if (knot && lit) col = NIGHT;
  }
  if (offCloth) col = NIGHT;
  // глитч на сборке после шва: полосы развёртки, сдвиг каналов, блоки шума — сходит вместе со сборкой. Идёт по своим часам
  // (uGClock): обычно это шаг мира, в «меньше движения» — ступени по четверти секунды, блоки не мельтешат каждый кадр
  if (uGlitch > 0.01) {
    float g = uGlitch;
    float scan = sin(gl_FragCoord.y * 1.7 + uGClock * 4.3) * sin(gl_FragCoord.y * 0.3 - uGClock * 1.1);
    col = mix(col, col * (0.7 + 0.3 * scan), g * 0.6);
    // сдвинутый ряд проступает призраком — точками ночи и кости, без чужих красок
    float shift = g * 6.0 * (hash(vec2(floor(gl_FragCoord.y / 3.0), uGClock * 0.7)) - 0.5);
    vec4 sr = texelFetch(uScene, clamp(ivec2(gl_FragCoord.xy + vec2(shift, 0.0)), ivec2(0), mx), 0);
    if (code < 0.5 && hash(gl_FragCoord.xy + uGClock * 0.37) < g * 0.35) col = sr.r > thB ? BONE : NIGHT;
    float blk = step(0.92, hash(vec2(floor(gl_FragCoord.x / 24.0), floor(gl_FragCoord.y / 16.0) + floor(uGClock * 3.0))));
    col = mix(col, NIGHT, blk * g * 0.5);
  }
  // иней на стекле кадра (канон, криосклеп «WD»): растёт от краёв к середине. Где лёг — бумага, а на ней иглы тушью, как
  // гравёр рисует иней на окне: три направления через шестьдесят градусов (лёд шестигранный), зёрна разной ориентации,
  // иглы рвутся на штрихи. У кромки оттиск ещё просвечивает сквозь иней точками; глубже иглы гуще
  if (uFrost > 0.001) {
    vec2 p = gl_FragCoord.xy, fv = (p / uRes) * 2.0 - 1.0;
    float e = max(abs(fv.x), abs(fv.y));
    float d = uFrost * 1.3 - (1.0 - e) * 1.7 - (0.7 * snz(p * 0.035 + 7.0) + 0.3 * snz(p * 0.16 + 3.0));
    if (d > 0.0 && (d > 0.06 || hash(p * 0.71 + 9.0) < d / 0.06)) {
      float sel = snz(p * 0.022 + 41.0);
      vec2 dir = sel < 0.42 ? vec2(1.0, 0.0) : sel < 0.58 ? vec2(0.5, 0.866) : vec2(-0.5, 0.866);
      float s = dot(p, vec2(-dir.y, dir.x)), along = dot(p, dir);
      bool ink = abs(fract(s / 5.0) - 0.5) < 0.1 && hash(vec2(floor(s / 5.0), floor(along / 15.0) + 0.5)) < 0.25 + d;
      col = ink ? NIGHT : BONE;
    }
  }
  // ── пластина (plate.js): виньетка кольца, кромка, царапины, зерно. Ложится на ночь и кость; сплошное тепло — своей формой ──
  vec2 fp = floor(gl_FragCoord.xy);
  // виньетка: x — круглая по кадру (как была у всех), y — «линза» (круг по глазу: к бортам кадра темнее), z — след доски
  // (затемнение от ближнего края — прямоугольник, углы острые), w — полосы вытирания (тон доски наискось, медленной волной)
  if (!warm && uVig.x + uVig.y + uVig.z + uVig.w > 0.0) {
    vec2 vn = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
    float edgeD = min(min(fp.x, uRes.x - 1.0 - fp.x), min(fp.y, uRes.y - 1.0 - fp.y)) / uRes.y;
    float vk = uVig.x * smoothstep(0.4, 1.8, dot(vn, vn)) + uVig.y * smoothstep(0.45, 1.3, length(vec2(vn.x, vn.y * uRes.y / uRes.x)))
             + uVig.z * (1.0 - smoothstep(0.0, 0.22, edgeD)); vk *= 1.0 - uAir.w;                            // в полдень свет плоский
    if (uVig.w > 0.0) {                                                            // полосы — около шести на кадр, наискось, с медленной волной
      float wipe = 0.5 + 0.5 * sin(dot(gl_FragCoord.xy, vec2(0.94, 0.34)) / uRes.y * 20.0 + 2.5 * snz(gl_FragCoord.xy * 0.006 + 13.0));
      vk += uVig.w * wipe * wipe * (1.0 - uAir.w);
    }
#ifdef SKY_BONE
    // небо костью: на небо виньетка ложится тоном — точки ночи к краю гуще (доля uSkyVig), порог растра тот же; гладкой серой по
    // кости нет. Небо гаснет — приём сходит (vs → 0): ночью виньетка та же, что без флага
    float vs = sky && code < 0.1 && uMode != 2 ? clamp(uSky.x * 4.0, 0.0, 1.0) : 0.0;
    if (vs > 0.0 && lum > thB && lum * (1.0 - vs * uSkyVig * min(vk, 0.85)) <= thB) col = NIGHT;
    col = mix(col, NIGHT, (1.0 - vs) * min(vk, 0.85));
#else
    col = mix(col, NIGHT, min(vk, 0.85));
#endif
  }
  // кромка: кадр по краю осыпается точками ночи — у самого края гуще, крупными выщербинами (числа плоской игры: полоса —
  // две ширины кромки, выщербина — четыре её точки); стоит на листе
  if (!warm && uPlate.w > 0.0) {
    float band = uPlate.w * 2.0, dd = min(min(fp.x, uRes.x - 1.0 - fp.x), min(fp.y, uRes.y - 1.0 - fp.y));
    if (dd < band) {
      float big = hash(floor(fp / (4.0 * sqrt(uRes.x * uRes.y / 230400.0))) + 9.0);
      if (hash(fp + 0.5) < pow(1.0 - dd / band, 2.2) * (big < 0.5 ? 1.15 : 0.7)) col = mix(col, NIGHT, 0.85);
    }
  }
  // царапины: волоски на доли секунды — по ночи костью, по кости ночью; проявляются и гаснут плавно (сила — из plate.js)
  if (!warm) for (int i = 0; i < 4; i++) {
    vec4 sa = uScr[i * 2], sb = uScr[i * 2 + 1];
    if (sb.x <= 0.0) continue;
    vec2 sd = gl_FragCoord.xy - sa.xy, dr = vec2(cos(sa.z), sin(sa.z));
    float u = dot(sd, dr);
    if (u < 0.0 || u > sa.w) continue;
    if (abs(dot(sd, vec2(-dr.y, dr.x)) - sin(u * sb.w + sb.y) * sb.z) < 0.5) col = mix(col, col.r > 0.4 ? NIGHT : BONE, sb.x);
  }
  // зерно: редкие клетки по ячейке — слой плоской игры (src/render/plate.js grainTile): 13 % клеток — ночью, 2,8 % — костью,
  // число таблицы — сила слоя (его прозрачность), так что светлее КОСТИ зерно не печатает. В кольцах 0–6 стоит на листе —
  // фактура пластины; с хроники — плёнка, новое каждый кадр (на шве клетки переходят вразбивку). Тепло не растрируется:
  // свечу и киноварь не трогает
  if (!warm && uPlate.x > 0.0) {
    vec2 gc = floor(gl_FragCoord.xy / max(uPlate.y, 1.0));
    float v = hash(gc + (hash(gc + 17.3) < uPlate.z ? uTick * 1.37 : 0.0));
    if (v < 0.13) col = mix(col, NIGHT, uPlate.x);
    else if (v > 0.972) col = mix(col, BONE, uPlate.x);
  }
  if (uAir.z > 0.5 && !warm) col = NIGHT + BONE - col;              // молния: кадр негативом — НОЧЬ и КОСТЬ меняются местами, тепло остаётся собой
  // веки: ночь сверху и снизу, краем по дуге
  if (uWake.x > 0.001) { vec2 nd = (gl_FragCoord.xy / uRes) * 2.0 - 1.0; if (abs(nd.y) >= (1.0 - uWake.x) * (1.0 - 0.2 * nd.x * nd.x)) col = NIGHT; }
  o = vec4(col, 1.0);
}`;

let weaver = null; const NO_WAVE = new Float32Array(12);   // сцена (?stage=1): врезка круга по земле (stagewave.js weave); без неё тексты прежние до буквы
export const weaveWith = f => { weaver = f || null; };      // звать до createRenderer
function compile(gl, type, src) {
  const sh = gl.createShader(type);
  if (weaver) src = weaver(src);
  gl.shaderSource(sh, src); gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    throw new Error('шейдер не собрался: ' + log + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n').slice(0, 4000));
  }
  return sh;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('программа не собралась: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

// низкий ключ кадра: 0 — день под солнцем, 1 — ночь и низкое солнце; по свету, которым печатается кадр (main.js skyLight:
// amb + sun — днём до 1,05, ночью 0,35, в сумерки 0,30). Нож кольца 3 в низком ключе печатает тон честно (POST_FS knifeTh)
export const lowKey = F => Math.min(1, Math.max(0, (0.7 - (F.amb ?? 0.3) - (F.sun ?? 0)) / 0.35));
// ночь дороги (ночная дорога, Г7): 0 — день под солнцем (свет кадра 1,05: 0,30 + 0,75), 1 — ночь, сумерки, рассвет (свет 0,35
// и ниже); между — по свету, которым печатается кадр: солнце садится — дорога входит в ночную печать вместе с ним, без скачка
// (закат — около 1,5 % суток). Днём — ровно ноль (1,05 − 0,30 − 0,75 в числах машины — ноль), и кадр тот же до точки
export const nightRoadKey = F => Math.min(1, Math.max(0, (1.05 - (F.amb ?? 0.3) - (F.sun ?? 0)) / 0.7));
// тон полотна дороги ночью (surface): светлее любой земли сторон и снега тоже (снег 0,84) — подобран по кадрам: при 1,0 на снегу
// кольца 7 полотно тонуло, при 1,3 на равнине вставало сплошной светлой лентой; днём дорога — серым 128 в тоне земли, у двери дома
// чуть светлее (terrain.js toneCanvas).
// Ночью полотно встаёт этим тоном поверх земли, какой бы она ни была (смесь, не прибавка): шире дневной полосы — без светлого края.
// У edges тон полотна ночью — тон дороги: тёмная дорога между кромками, как днём, но в приводке с ними
export const NIGHT_ROAD_TONE = 1.15, ROAD_TONE = 128 / 255;
// вставить #define в шейдер (после строки версии): так ветки ночной дороги нет в шейдере, когда она выключена (?nightroad=0)
const defineIn = (src, name) => src.replace('#version 300 es\n', '#version 300 es\n#define ' + name + '\n');

// ── ПЕЧАТЬ РАСПАДА (rotprint.js: пороги, доли, раскладка) — три малых прохода поверх кодов кадра (POST_FS, uMode 3: тон, краска, контур, keep) ──
const ROT_GLSL = `
const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);   // та же решётка, что у распада прежней игры (src/world/brainrot.js)
int bayer(ivec2 q) { return BAYER[(q.x & 3) + (q.y & 3) * 4]; }
// краска точки целого мира: 0 — НОЧЬ, 1 — КОСТЬ, 2 — СВЕЧА, 3 — КИНОВАРЬ; th — порог растра
int inkOf(vec4 s, float th) { return s.g > 0.9 ? (s.r > th ? 3 : 0) : s.g > 0.7 ? 3 : s.g > 0.5 ? 2 : s.g > 0.3 ? 1 : s.g > 0.1 ? 0 : s.r > th ? 1 : 0; }
`;
// клетки: один фрагмент — клетка решётки. Тон — среднее по клетке, порог — Байер по её номеру; линия кости держится своей долей.
// Отдаёт R — краску (номер × 40), G — сторону точки, B — что в клетке (1 — тёплое, 2 — слиплась с соседями), A — сдвиг ряда в точках + 128
const CELL_FS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;                                           // в точке текстуры — номера, а не краска: до единицы
uniform sampler2D uCodes;
uniform ivec2 uSize;
uniform ivec4 uGrid;                                                 // сторона клетки, начало решётки по x и y, точка в клетке
uniform vec4 uInkK;                                                  // доли: масса, линия, пепел; виньетка кольца
uniform int uTearN, uBlockN;
uniform ivec3 uTear[16];                                             // рваный ряд: клетки от, до, сдвиг в точках
uniform ivec3 uBlock[28];                                            // крупная клетка: x, y, сторона
out vec4 o;
${ROT_GLSL}
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy), m = q;
  int c = uGrid.x, sh = 0;
  bool big = false;
  for (int i = 0; i < 16; i++) { if (i >= uTearN) break; if (q.y >= uTear[i].x && q.y < uTear[i].y) sh = uTear[i].z; }
  for (int i = 0; i < 28; i++) { if (i >= uBlockN) break; ivec3 b = uBlock[i]; if (all(greaterThanEqual(q, b.xy)) && all(lessThan(q, b.xy + b.z))) { m = b.xy + b.z / 2; big = true; } }
  ivec2 a = m * c - uGrid.yz;
  // bone — кость линией (горизонталь, контур, звезда), cut — ночь линией по светлой земле; грани форм и растр — массой, тоном
  float tone = 0.0, bone = 0.0, cut = 0.0, red = 0.0, warm = 0.0, cinn = 0.0, n = float(c * c);
  for (int y = 0; y < c; y++) for (int x = 0; x < c; x++) {
    vec4 s = texelFetch(uCodes, clamp(a + ivec2(x, y), ivec2(0), uSize - 1), 0);
    if (s.g > 0.9) red += s.r;
    else if (s.g > 0.5) { warm += 1.0; if (s.g > 0.7) cinn += 1.0; }
    else if (s.g > 0.3) { if (s.b < 0.002 || s.b > 0.95) bone += 1.0; else tone += 1.0; }
    else if (s.g > 0.1) { if (s.b > 0.95 || (s.b < 0.002 && s.r > 0.3)) cut += 1.0; }
    else tone += s.r;
  }
  float rest = max(n - warm, 1.0), line = min(1.0, bone * float(c) / rest);
  vec2 v = (vec2(q * c - uGrid.yz) + 0.5 * float(c)) / vec2(uSize) * 2.0 - 1.0;
  tone = (tone + bone + red) / max(rest - cut, 1.0) * (1.0 - uInkK.w * smoothstep(0.4, 1.8, dot(v, v)));
  float th = 15.5 - float(bayer(q));                                 // клетка горит, пока её доля из шестнадцати выше
  float light = uGrid.w < c ? clamp((tone - 0.02) * 1.5, 0.0, 1.0) : tone;   // щели съели свет — светлая земля ровной решёткой, без дыр; рисунок — в полутени
  bool mass = light * 16.0 * uInkK.x > th, held = line * 16.0 * uInkK.y > th;
  int ink = 0, side = 0;
  if (big) { side = c; ink = light > 0.16 ? 4 : 0; }                  // слиплись: по светлому — пепел без щелей, по тёмному — дыра
  else if (mass || held) {
    // кость уходит в пепел точка за точкой, своим Байером: сперва масса, линии — когда и сами уже рассыпались
    bool ash = float(bayer(q + ivec2(1, 2))) + 0.5 < 16.0 * (held ? 0.8 - 1.1 * uInkK.y : uInkK.z);
    ink = red > tone * 0.5 * n ? 3 : ash ? 4 : 1;
    float w = held ? 1.0 : mix(0.45, 1.0, smoothstep(0.04, 0.4, light));
    if (!held && cut * float(c) > 0.6 * n && uInkK.y * 16.0 > float(bayer(q + ivec2(2, 1)))) w *= 0.45;   // линия ночи по светлому — рядом мелких точек
    side = max(1, int(floor(float(uGrid.w) * w + 0.5)));
  }
  if (warm > 0.5 * n) ink = cinn * 2.0 > warm ? 3 : 2;               // клетка тёплого: пока сплошь, у самого падения — точкой
  if (warm > 0.5 * n) side = uGrid.w;
  o = vec4(float(ink * 40), float(side), float((warm > 0.0 || big ? 1 : 0) + (big ? 2 : 0)), float(sh + 128)) / 255.0;
}`;
// запись прошлого: середина кадра до распада — номером краски в один канал слоя
const TAPE_FS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uCodes, uNoise;
uniform int uFrom;                                                   // с какой точки кадра
out vec4 o;
${ROT_GLSL}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) + ivec2(uFrom, 0);
  o = vec4(float(inkOf(texelFetch(uCodes, p, 0), texelFetch(uNoise, p & 63, 0).r) * 40) / 255.0, 0.0, 0.0, 1.0);
}`;
// оттиск распада: решётка точек; в полосах ленты — прошлое, целое; провалы — ночь; форма keep — целой поверх всего; падение — поверх неё
const ROT_FS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
uniform sampler2D uCodes, uCells, uNoise;
uniform sampler2DArray uTape;
uniform ivec2 uSize;
uniform ivec4 uGrid;                                                 // сторона клетки (0 — решётки нет), начало по x и y, точка в клетке
uniform int uPanelN, uDropN, uWinN;
uniform ivec4 uPanel[4], uPanelB[4];                                 // полоса: x от, x до, слой, прокрутка | с какой точки записи, до какой высоты поднялась, линия ночи, шов
uniform ivec2 uDrop[5];
uniform ivec4 uKeepBox;                                              // где в кадре форма keep: x от, y от, x до, y до (пусто — нет)
uniform float uWarm, uU, uWave;                                      // доля клеток, где и тепло точками; точка прежней игры; размах волны над жижей
uniform vec4 uSink;                                                  // падение: стихия (1 песок, 2 лёд, 3 жижа, 4 хлам), сколько закрыла, доля падения, часы (с)
uniform ivec4 uWin[${WINS}];
out vec4 o;
${ROT_GLSL}
const vec3 PAL[6] = vec3[6](vec3(13.0, 11.0, 10.0), vec3(217.0, 207.0, 184.0), vec3(226.0, 138.0, 58.0), vec3(194.0, 59.0, 43.0), vec3(138.0, 141.0, 143.0), vec3(61.0, 74.0, 58.0));   // НОЧЬ, КОСТЬ, СВЕЧА, КИНОВАРЬ, ПЕПЕЛ, МГЛА
float nz(ivec2 p) { return (texelFetch(uNoise, p & 63, 0).r * 255.0 + 0.5) / 256.0; }
vec4 code(ivec2 p) { return texelFetch(uCodes, clamp(p, ivec2(0), uSize - 1), 0); }
bool kept(vec4 s) { return abs(abs(s.a - 0.5) - 0.25) < 0.1; }
bool inKeep(ivec2 p) { return all(greaterThanEqual(p, uKeepBox.xy)) && all(lessThan(p, uKeepBox.zw)); }
int world(ivec2 p) {
  for (int i = 0; i < 5; i++) { if (i >= uDropN) break; if (p.y >= uDrop[i].x && p.y < uDrop[i].y) return 0; }
  int c = uGrid.x;
  ivec2 q = c > 0 ? (p + uGrid.yz) / c : p >> 2;
  for (int i = 0; i < 4; i++) {
    if (i >= uPanelN) break;
    ivec4 a = uPanel[i], b = uPanelB[i];
    if (p.x < a.x || p.x >= a.y) continue;
    if (p.y >= b.y - (15 - bayer(q)) * uSize.y / 192) break;         // входит снизу вверх, рваным краем: тёплое в ней не дробится
    if (p.x == b.z) return 0;
    int row = (uSize.y - 1 - p.y + a.w) % (uSize.y + b.w);           // сверху вниз; между «постами» — шов ночи
    if (row >= uSize.y) return 0;
    return int(texelFetch(uTape, ivec3(p.x - a.x + b.x, uSize.y - 1 - row, a.z), 0).r * 255.0 + 0.5) / 40;
  }
  if (c == 0) return inkOf(code(p), nz(p));
  vec4 g = texelFetch(uCells, q, 0) * 255.0 + 0.5;
  int sh = int(g.a) - 128;                                           // ряд порван: едет вместе с точками
  if (sh != 0) { p.x = (p.x - sh + uSize.x) % uSize.x; q.x = (p.x + uGrid.y) / c; g = texelFetch(uCells, q, 0) * 255.0 + 0.5; }
  int side = int(g.g), what = int(g.b), at = (c - side) / 2;
  ivec2 l = p + uGrid.yz - q * c;
  bool on = all(greaterThanEqual(l, ivec2(at))) && all(lessThan(l, ivec2(at + side)));   // на точке, а не в щели
  if ((what & 1) == 1) {                                             // тёплое — своей формой, сплошь; у самого падения и оно — точками
    float s = code(p).g;
    if (s > 0.5 && s < 0.9) return float(bayer(q)) + 0.5 < 16.0 * uWarm && !(on && what == 1) ? 0 : s > 0.7 ? 3 : 2;
    if (int(g.r) / 40 == 2 || int(g.r) / 40 == 3) return 0;
  }
  return on ? int(g.r) / 40 : 0;
}
int base(ivec2 p, ivec2 w) {                                         // w — та же точка в плывущем мире
  if (inKeep(p)) {
    vec4 s = code(p);
    bool in0 = kept(s), rim = false;
    for (int i = 0; i < 4; i++) if (kept(code(p + (i < 2 ? ivec2(1 - 2 * i, 0) : ivec2(0, 5 - 2 * i)))) != in0) rim = true;
    if (in0) { int k = inkOf(s, nz(p)); return rim && k == 0 ? 1 : k; }  // по краю тёмного — линия костью: форма целая, что бы ни было за ней
    if (rim) return 0;                                               // и ночь вокруг: решётка к форме не липнет
  }
  return world(w);
}
int sand(ivec2 p, int ink) {
  float H = float(uSize.y), x = (float(p.x) + 0.5 - 0.5 * float(uSize.x)) / H, y = (float(p.y) + 0.5) / H, e = 2.0 * x * H / float(uSize.x), t = uSink.w;
  float on = clamp(uSink.y * 5.0, 0.0, 1.0);
  float top = uSink.y * 1.42 * (1.0 + 0.2 * e * e) + on * (0.022 * sin(x * 7.3 + t * 0.5) + 0.013 * sin(x * 17.0 - t * 0.8 + 1.3) + 0.006 * sin(x * 43.0 + 2.0)) - 0.02 * (1.0 - on);
  int g = max(2, int(1.3 * uU + 0.5));
  ivec2 q = p / g;
  float d = top - y;
  if (d < 0.0) {                                                     // над песком — редкие струйки: сыплется и сверху
    float col = float(q.x), r = fract(sin(floor(col / 2.0) * 12.9898 + 4.1) * 43758.5453);
    if (r < 0.05 * on && nz(ivec2(q.x + 7, q.y + int(t * 34.0))) < 0.3) return 1;
    return ink;
  }
  float k = max(0.0, 1.0 - d / 0.34);
  float n = nz(ivec2(q.x + int(6.0 * sin(float(q.y) * 0.11 + t)), q.y + int(t * 9.0)));
  if (d < 0.006) return 1;
  if (n >= 0.86 * pow(k, 1.7)) return 0;
  return nz(q + 31) < 1.25 - d * 9.0 ? 1 : 4;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), at = p, w = p;
  int kind = int(uSink.x + 0.5), ink = -1;
  float f = uSink.z, t = uSink.w;
  if (kind > 0 && f >= 1.0) { o = vec4(PAL[0] / 255.0, 1.0); return; }
  vec2 mid = 0.5 * vec2(uSize), r = vec2(p) + 0.5 - mid;
  if (kind == 2) {
    // лёд: экран гаснет — кадр сжимается в квадрат света, квадрат — в точку
    float a = smoothstep(0.1, 0.62, f), b = smoothstep(0.42, 0.86, f), one = max(1.0, uU);
    vec2 half2 = mix(mix(mid, vec2(mid.y * 0.62), a), vec2(one), b);
    if (f > 0.93 || any(greaterThan(abs(r), floor(half2 + 0.5)))) ink = 0;
    else if (float(bayer(p / max(1, int(uU + 0.5)))) + 0.5 < 16.0 * smoothstep(0.3, 0.66, f)) ink = 1;
    at = ivec2(floor(mid + r * mid / half2)); w = at;
  } else if (kind == 3) {
    float band = floor(float(p.y) / max(1.0, 3.0 * uU));              // жижа: мир плывёт волной, рядами по три точки
    w.x += int(floor(sin(band * 0.27 + t * 2.6) * (2.0 + 10.0 * f) * min(1.0, f * 6.0) * uWave + 0.5));
  }
  if (ink < 0) ink = base(at, w);
  if (kind == 1) {
    ink = sand(p, ink);
    // последние песчинки: падают уже в ночи
    float z = (f - 0.66) / 0.32;
    for (int i = 0; i < 2; i++) { float zi = z - 0.22 * float(i), g = floor(uU * 1.5 + 0.5);
      vec2 c = vec2(mid.x + (i == 0 ? -3.0 : 9.0) * uU, (1.02 - zi * zi * 1.05) * float(uSize.y));
      if (zi > 0.0 && zi < 1.0 && all(lessThan(abs(vec2(p) + 0.5 - floor(c)), vec2(g)))) ink = 1; }
  } else if (kind == 3) {
    float H = float(uSize.y), x = r.x / H, y = (float(p.y) + 0.5) / H, on = clamp(uSink.y * 5.0, 0.0, 1.0);
    float top = uSink.y * 1.12 + on * (0.012 * sin(x * 5.1 + t * 0.9) + 0.007 * sin(x * 13.0 - t * 1.3)) - 0.02 * (1.0 - on), d = top - y;
    if (d > 0.0) {
      int g = max(1, int(uU + 0.5));
      ivec2 q = p / g;
      float out1 = 1.0 - smoothstep(0.86, 0.99, f);
      ink = nz(q) < (0.82 - 0.7 * smoothstep(0.0, 0.55, d)) * out1 ? 5 : 0;
      if (d < 0.005 * out1) ink = 4; else if (d < 0.02 * out1) ink = 5;
      // пузыри: восьмигранники, поднимаются и лопаются у поверхности
      for (int i = 0; i < 14; i++) {
        float a = fract(sin(float(i) * 91.7 + 13.1) * 43758.5453), b = fract(a * 37.7), up = fract(b + t * (0.1 + 0.12 * a)), R = (2.0 + 5.0 * b) * uU * (0.5 + 0.5 * up);
        vec2 e = abs(vec2(p) + 0.5 - vec2(a * float(uSize.x) + 5.0 * uU * sin(t * 1.1 + float(i)), up * top * H));
        float m = max(max(e.x, e.y), (e.x + e.y) * 0.7071);
        if (out1 > 0.3 && m < R && m > R - max(1.0, uU)) ink = b > 0.6 ? 1 : 4;
      }
    }
  } else if (kind == 4) {
    // хлам: пустые окошки с крестиком — верхнее закрывает нижние; что осталось открытым, под конец гаснет
    if (float(bayer(p / max(1, int(uU + 0.5)))) < 16.0 * smoothstep(0.74, 0.92, f)) ink = 0;
    for (int i = ${WINS} - 1; i >= 0; i--) {
      if (i >= uWinN) continue;
      ivec4 b = uWin[i];
      if (p.x < b.x || p.x >= b.z || p.y < b.y || p.y >= b.w) continue;
      int g = max(1, int(uU + 0.5)), bar = 8 * g, dx = b.z - 1 - p.x, dy = b.w - 1 - p.y;
      ink = 0;
      if (float(bayer(p / g)) < 16.0 * (1.0 - smoothstep(0.88, 0.99, f))) {
        if (p.x - b.x < g || dx < g || p.y - b.y < g || dy < g || (dy >= bar && dy < bar + g)) ink = 1;
        else if (dy < bar) {                                         // шапка окошка: пепел точками, справа крестик
          ivec2 e = ivec2(dx, dy) / g - ivec2(2);
          if (e.x < 6) ink = e.x >= 0 && e.y >= 0 && e.x < 5 && e.y < 5 && (e.x == e.y || e.x == 4 - e.y) ? 1 : 0;
          else ink = ((p.x / g + p.y / g) & 1) == 0 ? 4 : 0;
        }
      }
      break;
    }
  }
  o = vec4(PAL[ink] / 255.0, 1.0);
}`;

export const SHADOW_SIZE = 2048;
// тексты, в копии которых врезаются рисовки колец (looks.js); сами они от этого не меняются
export const SRC = { TERRAIN_VS, TERRAIN_FS, SOLID_VS, SOLID_FS, MODEL_VS, MODEL_FS, CARD_VS, CARD_FS, POST_VS, POST_FS };
// доля кости без носителя (P(v) = v, гравюра): штриху построек, пока кадр не дал таблиц (main.js F.ink)
const INK0 = new Float32Array(72).map((_, i) => Math.min(i % 36, 32) / 32);

// nightRoad — ночная дорога (terrain.js nightRoadOf: both — вид по умолчанию, edges и surface — для сравнения): земля печатает
// полотно дорог ночью; null (?nightroad=0 в main.js; и когда рисовальщику его не дали) — шейдер земли прежний, без ветки
// power — просить ли у браузера карту посильнее: телефону — нет (у таких страниц он отбирает картину первой: blackout.js)
export function createRenderer(canvas, { nightRoad = null, power = 'high-performance' } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: power });
  if (!gl) throw new Error('WebGL2 недоступен');
  const P = {
    terrain: program(gl, TERRAIN_VS, nightRoad ? defineIn(TERRAIN_FS, 'NIGHT_ROAD') : TERRAIN_FS), terrainD: program(gl, TERRAIN_VS, TERRAIN_DEPTH_FS),
    card: program(gl, CARD_VS, CARD_FS), cardD: program(gl, CARD_VS, CARD_DEPTH_FS),
    solid: program(gl, SOLID_VS, SOLID_FS), solidD: program(gl, SOLID_VS, SOLID_DEPTH_FS),
    model: program(gl, MODEL_VS, MODEL_FS), modelD: program(gl, MODEL_VS, MODEL_DEPTH_FS),
    point: program(gl, POINT_VS, POINT_FS), beacon: program(gl, BEACON_VS, BEACON_FS), dust: program(gl, DUST_VS, DUST_FS), post: program(gl, POST_VS, POST_FS),
  };
  const R = { gl, P, levels: [], cards: null, solids: [], models: new Map(), points: null, beacons: null, sparks: null, dustPts: null, flames: null, pal: null, w: 0, h: 0, nightRoad, nightRoadAt: [0, 0] };
  R.holes = packHoles(); const rain = makeRain(gl, (vs, fs) => program(gl, vs, fs)), margin = makeMarginPrint(gl, (vs, fs) => program(gl, vs, fs)); R.warmMargin = () => margin.warm(); Object.defineProperty(R, 'marginBad', { get: () => margin.bad }); let roof = null; R.warmRain = () => rain.warm();                          // по программе за раз; отдаёт, все ли
  Object.defineProperties(R, { cover: { get: () => rain.cover, configurable: true }, coverAge: { get: () => rain.coverAge, configurable: true } });   // R.cover — крыша ли над головой, 0…1
  // проёмы сцены: ellipses — [x, z, rx, rz]; polys — [[x, z], …] выпуклые, до восьми вершин
  R.setHoles = (h = {}) => { R.holes = packHoles(h); return R.holes; };

  const tex = (unit, target = gl.TEXTURE_2D) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); return t; };
  const params = (min, mag, wrap) => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  };
  R.canvasTexture = (cv, { mip = false, nearest = false } = {}) => {
    const t = tex(7);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    params(mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, nearest ? gl.NEAREST : gl.LINEAR, gl.CLAMP_TO_EDGE);
    return t;
  };
  // часть текстуры: холст — в уровень 0; данные RGBA w×h — в уровень level (лист по часу: ячейка и её мипы, sheet.js)
  R.updateTexture = (t, src, x, y, w, h, level = 0) => {
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (ArrayBuffer.isView(src)) gl.texSubImage2D(gl.TEXTURE_2D, level, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, src instanceof Uint8Array ? src : new Uint8Array(src.buffer, src.byteOffset, src.byteLength));
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };
  R.noiseTexture = (bytes, n) => {
    const t = tex(7);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    params(gl.NEAREST, gl.NEAREST, gl.REPEAT);
    return t;
  };

  // ── буферы ──
  // made — буферы вещи, которую сейчас собирают (счёт — с её vao): запись вещи берёт их себе (bufs), и вместе с ней их отдаёт drop.
  // Без этого после каждой пересборки места 14–16 МБ прежних буферов ждали сборщика мусора (проверка 23.12)
  let made = [];
  const vao = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); made = []; return v; };
  const buf = (data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); made.push(b); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
  const drop = o => { if (!o) return; gl.deleteVertexArray(o.vao); for (const b of o.bufs) gl.deleteBuffer(b); };
  R.heightTexture = (H, w, h) => {
    const t = tex(7);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, H);
    params(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    return t;
  };
  // полотно дорог яруса (ночная дорога, terrain.js toneCanvas road): r — доля полотна в точке, g — дневная полоса, land — земля
  // без дорог в узлах яруса; по одному каналу, гладко между точками
  R.roadTexture = road => {
    const up = cv => {
      const t = tex(7);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, cv);
      params(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
      return t;
    };
    return { r: up(road.r), g: up(road.g), land: up(road.land) };
  };
  R.addLevel = (L, toneTex, decalTex, heightTex = null, roadTex = null) => {
    const v = vao();
    buf(L.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(L.nrm); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    if (L.burn) { buf(L.burn); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0); }   // мера огня в узлах (burn.js)
    buf(L.idx, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    R.levels.push({ vao: v, bufs: made, n: L.idx.length, toneTex, decalTex, heightTex, roadTex, hn: [L.nx, L.ny], rect: L.rect, shadow: L.shadow !== false, burn: !!L.burn });
  };
  const quad = new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]);
  const cardsOf = (data, count, atlasTex) => {          // data: по 12 чисел на карточку
    const v = vao();
    buf(quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const cb = buf(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null);
    return { vao: v, bufs: made, count, atlasTex, buf: cb };
  };
  R.setCards = (data, count, atlasTex) => { R.cards = cardsOf(data, count, atlasTex); };
  const solidOf = (mesh, atlasTex) => {                 // mesh: pos, nrm, uv, idx
    const v = vao();
    buf(mesh.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(mesh.nrm); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    buf(mesh.uv); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    if (mesh.mat) { buf(mesh.mat); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0); }   // объём из плана: как лежит штрих
    if (mesh.burn) { buf(mesh.burn); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0); }   // подписи огня (burnlook.js burnVerts)
    buf(mesh.idx, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao: v, bufs: made, n: mesh.idx.length, atlasTex, on: true, burn: !!mesh.burn };
  };
  R.addSolid = (mesh, atlasTex) => { const S = solidOf(mesh, atlasTex); R.solids.push(S); return S; };
  // формы: key — имя (по нему включают и обновляют); dynamic — пересобирается каждый кадр (огонь, фигура);
  // cull: 'front' — видна только изнанка (оболочка огня: кайма вокруг сердцевины); shadow: false — тени не даёт;
  // redMass — на форме киноварь массой (колоннада): ночью её печатает тон (MODEL_FS uRedNight). W и огонь не помечаются;
  // keep — распад её не берёт (W у края): в сцене её точки помечены, в оттиске распада она печатается целой поверх всего
  // sift — форма проступает: доля точек (R.sift меняет её на ходу); до единицы — без тени и без контура
  // at, ink — литая придорожная вещь (matter: PLASTIC): её середина [X, Z, поворот] в осях сцены и краска (matter_plastic.js hue)
  // alive — живое (фигуры, W, кот, птицы, деревья), memory — часть места памяти (надпись на его стене): в рисовке кольца их печатает прежняя рука (looks.js HAND)
  R.sift = (key, k) => { const m = R.models.get(key); if (m) m.sift = k; };
  R.freeModel = key => { const m = R.models.get(key); if (m) { drop(m); R.models.delete(key); } };                 // набор больше не нужен: память карты — назад
  R.setModel = (key, mesh, { dynamic = false, cull = 'none', shadow = true, redMass = false, keep = false, sift = 1, alive = false, memory = false, matter = 0, at = null, ink = 0 } = {}) => {
    const usage = dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    let m = R.models.get(key);
    if (!m) {
      m = { vao: vao(), on: true, cull, shadow, n: 0 };
      m.bp = buf(mesh.pos, gl.ARRAY_BUFFER, usage); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      m.bn = buf(mesh.nrm, gl.ARRAY_BUFFER, usage); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      m.ba = buf(mesh.att, gl.ARRAY_BUFFER, usage); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
      m.bq = buf(mesh.pat, gl.ARRAY_BUFFER, usage); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
      if (mesh.burn) { buf(mesh.burn); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0); m.burn = true; }   // подписи огня: у неподвижных форм (burnlook.js)
      m.bi = buf(mesh.idx, gl.ELEMENT_ARRAY_BUFFER, usage); m.bufs = made;
      gl.bindVertexArray(null);
      R.models.set(key, m);
    } else {
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bp); gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, usage);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bn); gl.bufferData(gl.ARRAY_BUFFER, mesh.nrm, usage);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.ba); gl.bufferData(gl.ARRAY_BUFFER, mesh.att, usage);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bq); gl.bufferData(gl.ARRAY_BUFFER, mesh.pat, usage);
      gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, usage);
      gl.bindVertexArray(null);
    }
    m.n = mesh.idx.length; m.dynamic = dynamic; m.redMass = redMass; m.keep = keep; m.sift = sift; m.alive = alive; m.memory = memory; m.matter = matter; m.at = at; m.plInk = ink; m.name = key; m.lump = null; m.box = keep ? boxOf(mesh.pos) : null;
    if (/^notes/.test(key)) m.span = boxOf(mesh.pos);      // записки лежат кучами по клеткам: метить живым (grainMark) — только ближние
    return m;
  };
  R.updateCards = data => { if (!R.cards) return; gl.bindBuffer(gl.ARRAY_BUFFER, R.cards.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };
  R.setSparks = data => {                               // искры: по 4 числа, каждый кадр
    if (!R.sparks) { const v = vao(); const b = buf(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); R.sparks = { vao: v, bufs: made, buf: b, n: 0 }; }
    else { gl.bindBuffer(gl.ARRAY_BUFFER, R.sparks.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); }
    R.sparks.n = data.length / 4;
  };
  R.setDust = data => {
    if (!R.dustPts) { const v = vao(); const b = buf(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); R.dustPts = { vao: v, bufs: made, buf: b, n: 0 }; }
    else { gl.bindBuffer(gl.ARRAY_BUFFER, R.dustPts.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); }
    R.dustPts.n = data.length / 4;
  };
  // огонь кольца (rimfire.js rimFlames): по 8 чисел на язык. Языки разложены по клеткам земли: в кадр идут только клетки, что видны,
  // дальние — простым шаблоном (flameBlocks). Угли прохода (вид 4) — своим и только когда он лёг. Пусто — прежние буферы прочь,
  // и прохода в кадре нет; программа собирается с первым огнём
  // Второй огонь — кромка растущего костра (burnfire.js palFlames, R.setPal): те же языки, свои буферы
  const dropFlames = f => { if (f) for (const o of [f, f.far, f.embers]) drop(o); };
  R.setFlames = data => { dropFlames(R.flames); R.flames = flameSet(data); };
  R.setPal = data => { dropFlames(R.pal); R.pal = flameSet(data); };
  const flameSet = data => {
    const n = data ? data.length / 8 : 0; if (!n) return null;
    if (!P.flame) P.flame = program(gl, FLAME_VS, FLAME_FS);
    const { live, ash, blocks } = flameBlocks(data);
    const make = (shape, d) => {                          // d — языки этого набора или уже готовый буфер
      const v = vao();
      buf(shape.v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      const at = ArrayBuffer.isView(d) ? buf(d) : d;
      gl.bindBuffer(gl.ARRAY_BUFFER, at);
      for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
      buf(shape.i, gl.ELEMENT_ARRAY_BUFFER);
      gl.bindVertexArray(null);
      return { vao: v, bufs: made, at, n: d.length / 8 || 0, k: shape.i.length };
    };
    const f = make(flameShape(), live); f.blocks = blocks;
    f.far = make(flameShape(true), f.at); f.embers = ash.length ? make(emberShape(), ash) : null;
    return f;
  };
  // ── сгоревшее целым (eatghost.js) ── призраки лежат отдельно от сцены: теням, крышам дождя, рисовкам колец и проверкам до них дела нет. forms — формы (вершины сжаты: packMesh), solids — объёмы из рисунков, cards — мелочь
  // карточками, по набору на лист, cut — что из настоящего при них не рисуется (набор → true, весь, или отрезки, что остались), holes — проёмы земли, какой она была до огня. on — показаны ли
  const ghostHome = () => ({ on: false, forms: [], solids: [], cards: [], tex: [], cut: new Map(), holes: null });
  R.ghosts = ghostHome();
  R.dropGhosts = () => { const g = R.ghosts; for (const q of [...g.forms, ...g.solids, ...g.cards]) drop(q); for (const t of g.tex) gl.deleteTexture(t); R.ghosts = ghostHome(); };
  R.ghostForm = (q, { redMass = false } = {}) => {        // q — packMesh: нормаль — байтами, краска и узор — половинной точностью
    const v = vao(), at = (i, n, type, norm, step) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, step, 0); };
    buf(q.pos); at(0, 3, gl.FLOAT, false, 0); buf(q.nrm); at(1, 3, gl.BYTE, true, 4); buf(q.att); at(2, 4, gl.HALF_FLOAT, false, 0); if (q.pat) { buf(q.pat); at(3, 4, gl.HALF_FLOAT, false, 0); }
    buf(q.idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
    const f = { vao: v, bufs: made, n: q.idx.length, type: q.idx.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, box: q.box, redMass }; R.ghosts.forms.push(f); return f;
  };
  R.ghostSolid = (mesh, atlasTex) => { const S = solidOf(mesh, atlasTex); R.ghosts.solids.push(S); return S; };
  R.ghostCards = (data, count, atlasTex) => { R.ghosts.cards.push(cardsOf(data, count, atlasTex)); };
  R.ghostSheet = cv => { const t = R.canvasTexture(cv, { mip: true, nearest: true }); R.ghosts.tex.push(t); return t; };
  // сцену — долой (перед сборкой другого места): буферы и картинки прежней освобождаются
  R.reset = () => {
    R.dropGhosts();
    for (const L of R.levels) { drop(L); for (const t of [L.toneTex, L.decalTex, L.heightTex, ...(L.roadTex ? [L.roadTex.r, L.roadTex.g, L.roadTex.land] : [])]) if (t) gl.deleteTexture(t); }
    for (const o of [...R.solids, ...R.models.values(), R.cards, R.points, R.beacons, R.sparks, R.dustPts]) drop(o);
    R.setFlames(null); R.setPal(null);
    if (R.cards && R.cards.atlasTex) gl.deleteTexture(R.cards.atlasTex);
    R.levels = []; R.solids = []; R.models = new Map(); R.cards = null; R.points = null; R.beacons = null; R.sparks = null; R.dustPts = null; R.holes = packHoles();
    rotDrop();                                           // прошлое ленты — тоже прежнего места
    if (roof) roof.at = null;                            // и крыши сверху — прежнего
  };
  R.setPoints = data => {                               // по 4 числа: x, y, z, величина
    drop(R.points);                                      // лист по часу меняет точки на ходу: прежние — прочь
    const v = vao();
    buf(data); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    R.points = { vao: v, bufs: made, n: data.length / 4 };
  };
  R.setBeacons = data => {                              // по 8 чисел (beacons.js beaconRow)
    drop(R.beacons); R.beacons = null; if (!data.length) return;
    const v = vao(); buf(data);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
    gl.bindVertexArray(null);
    R.beacons = { vao: v, bufs: made, n: data.length / 8 };
  };

  // ── кадры ──
  const shadowTex = tex(2);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  params(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const shadowFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);

  // карта крыш (дождь, rainfall.js): глубина мира сверху — где капля кончится. Чертится, когда идёт дождь или ещё мокро: отошёл на ROOF.MOVE, мир собран заново или горит
  function roofPass(F) {
    const A = F.air; if (!A || !(A.k > 0 || A.wet > 0 || A.ask)) return;
    if (!roof) {
      const t = tex(15); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, ROOF.SIZE, ROOF.SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); params(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      roof = { tex: t, fbo: f, at: null, tick: 0, mat: null, top: 0, front: 0 };
    }
    const moved = !roof.at || Math.hypot(F.eye[0] - roof.at[0], F.eye[2] - roof.at[1]) > ROOF.MOVE, burnt = F.front !== undefined && Math.abs(F.front - roof.front) > 6;
    if (!moved && !burnt) return;
    const m = shadowMatrices([0, 1, 0], [F.eye[0], F.eye[1], F.eye[2]], ROOF.R, ROOF.DEEP);
    gl.bindFramebuffer(gl.FRAMEBUFFER, roof.fbo); gl.viewport(0, 0, ROOF.SIZE, ROOF.SIZE); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    R.fromAbove = true; try { drawScene(F, m.VP, true); } finally { R.fromAbove = false; }
    roof.at = [F.eye[0], F.eye[2]]; roof.mat = m.mat; roof.top = F.eye[1] + ROOF.DEEP / 2; roof.front = F.front ?? 0;
  }
  const NODRY = new Float32Array(DRYN * 4);
  const roofTo = (u, dry) => { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, roof ? roof.tex : null); gl.uniform1i(u.uRoof, 15); if (roof && roof.mat) gl.uniformMatrix4fv(u.uRoofMat, false, roof.mat); gl.uniform3f(u.uRoofY, roof ? roof.top : 0, ROOF.DEEP, roof && roof.mat ? 1 : 0); gl.uniform4fv(u.uDryAt, dry || NODRY); };
  const oilBuf = new Float32Array((OIL.STEPS + 1) * 4);
  const setWet = (pr, F) => { const A = F.air, u = pr.u; if (!u.uWet) return; if (u.uOil) { const k = Math.max(0, (nightRoadKey(F) - 0.45) / 0.55); gl.uniform4fv(u.uOil, oilUniform(F.oil, k * k * (3 - 2 * k), oilBuf, F.lit ?? 255)); } gl.uniform1i(u.uRoof, 15); const g = A ? Math.min(0.98, F.grey || 0) : 0; gl.uniform4f(u.uWet, A ? A.wet : 0, A ? A.share ?? A.k : 0, A ? A.t % 3600 : 0, (A && A.blue ? 1 : 0) + g); if (g > 0) gl.uniform1f(u.uAmb, F.amb - g); if (A && (A.wet > 0 || g > 0)) roofTo(u, A.dry); };
  let sceneTex = null, depthTex = null;
  const sceneFbo = gl.createFramebuffer(), sheetTex = (unit, inner, format, type) => { const t = tex(unit); gl.texImage2D(gl.TEXTURE_2D, 0, inner, R.w, R.h, 0, format, type, null); params(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); return t; };
  R.resize = (w, h) => {
    if (w === R.w && h === R.h) return;
    R.w = w; R.h = h; canvas.width = w; canvas.height = h;
    if (sceneTex) { gl.deleteTexture(sceneTex); gl.deleteTexture(depthTex); }
    sceneTex = sheetTex(4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); depthTex = sheetTex(5, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    rotDrop();                                           // кадр другой меры — и решётка, и запись прошлого с начала
    looks.resize();
  };

  // ── рисовки колец (looks.js) ── R.setLook(запись | null) — чья рука печатает; R.warmLook(запись) — собрать её программы загодя, по одной за шаг перебора; R.rehearse — примерить; R.look — та, что печатает.
  // Кадру она нужна не всегда: F.plain (изнанка, дом изнутри), падение и распад печатаются прежней рукой
  const handOf = k => { const n = 'hand_' + k; if (!P[n]) { const [vs, fs] = k === 'solid' ? [SOLID_VS, SOLID_FS] : k === 'model' ? [MODEL_VS, MODEL_FS] : [POST_VS, POST_FS]; P[n] = program(gl, vs, HAND[k](fs)); } return P[n]; };
  // прежняя рука поверх напечатанного: живое и места памяти — тем же оттиском, по одним своим точкам; пластина, шов и сбой — не здесь. page — светлый лист: контур против неба — ночью (ветка SKY_BONE)
  const handPrint = (F, to, page) => print({ ...F, plate: null, scr: null, mis: 0, wake: null, seam: null, glitch: 0, heat: 0, skyTone: page > 0.5 ? [page, page, 0, 0, 0, 2, 0] : null }, to, false, handOf(page > 0.5 ? 'sky' : 'post'));
  const looks = lookBook(R, { program: (vs, fs) => program(gl, vs, fs), SRC: { ...SRC, TERRAIN_FS: nightRoad ? defineIn(TERRAIN_FS, 'NIGHT_ROAD') : TERRAIN_FS }, shadowMatrices, hand: handPrint,
    handWarm: function* (posts) { for (const k of ['solid', 'model', ...posts]) if (!P['hand_' + k]) { handOf(k); yield 'hand_' + k; } } });
  Object.defineProperty(R, 'look', { get: () => looks.now });
  R.glass = () => ({ scene: sceneTex, depth: depthTex }); R.setLook = L => looks.set(L); R.warmLook = L => looks.warm(L);
  const lookFor = F => (looks.now && !F.plain && !F.sink && !(F.rot && F.rot.k > 0) ? looks.now : null);

  const SOL0 = new Float32Array(4);                       // Сол не взошёл
  const setLight = (pr, F) => {
    const u = pr.u;
    gl.uniform3fv(u.uSunDir, F.sunDir); gl.uniform1f(u.uAmb, F.amb); gl.uniform1f(u.uSun, F.sun);
    gl.uniform1f(u.uShadowOn, F.shadows ? 1 : 0); gl.uniform1f(u.uShadowTexel, 1 / SHADOW_SIZE);
    gl.uniformMatrix4fv(u.uShadowMat, false, F.shadowMat);
    gl.uniform1i(u.uShadow, 2);
    gl.uniform4fv(u.uLights, F.lights); gl.uniform1fv(u.uLightK, F.lightK);
    gl.uniform4fv(u.uSolAt, F.sol ? F.sol.at : SOL0); gl.uniform4fv(u.uSolK, F.sol ? F.sol.k : SOL0);
    setWet(pr, F);
    if (weaver && u.uWave) { gl.uniform4fv(u.uWave, F.wave || NO_WAVE); gl.uniform1f(u.uPress, F.press || 0); }      // круг по земле (stagewave.js)
  };
  // костёр растёт: где огонь сейчас (F.front; не дан — ничего не горит) и где на мире стоит сцена
  const NO_HOT = new Float32Array(8);
  const setFire = (pr, F) => { gl.uniform1f(pr.u.uFront, F.front ?? -1e9); if (pr.u.uFallK) gl.uniform1f(pr.u.uFallK, F.fallK ?? 50); if (pr.u.uFlare) gl.uniform1f(pr.u.uFlare, F.flare || 0); gl.uniform2f(pr.u.uWorld, F.world ? F.world[0] : 0, F.world ? F.world[1] : 0); if (pr.u.uEyeB) gl.uniform3fv(pr.u.uEyeB, F.eye); if (pr.u.uHot) gl.uniform4fv(pr.u.uHot, F.hot || NO_HOT); };

  // чьими программами и в сколько заходов: [программа, рука]. Рука: нет — кадр без рисовки, false — рисовка, true — прежняя рука в рисовке (заход есть, когда есть кому)
  function turns(kind, depthOnly, K, list) {
    if (depthOnly || !K) return [[P[kind + (depthOnly ? 'D' : '')]]];
    const T = [[K.prog(kind) || P[kind], false]]; for (const q of list) if (q.on && q.n && !K.mine(q)) { T.push([K.L.over ? P[kind] : handOf(kind), true]); break; } return T;
  }
  // K — рисовка кольца (looks.js): вещи — её программами, живое (m.alive) и места памяти (S.memory) — прежней рукой, вторым заходом. Без неё заход один, прежний
  // G — призраки (ghostly): с ними сцена рисуется без огня, а то, что стоит на их месте теперь, — нет. Сам огонь остаётся: его кромка идёт по прежней земле (F.brink)
  function drawScene(F, VP, depthOnly, K = null, G = null) {
    // земля
    const pt = depthOnly ? P.terrainD : (K && K.prog('terrain')) || P.terrain;
    gl.useProgram(pt.p);
    gl.uniformMatrix4fv(pt.u.uVP, false, VP);
    const hOn = R.holesOn !== false;                                                    // вещи карточками — земля целая
    gl.uniform1i(pt.u.uHoleNE, hOn ? R.holes.ne : 0); gl.uniform1i(pt.u.uHoleNP, hOn ? R.holes.np : 0);
    if (R.holes.ne) gl.uniform4fv(pt.u.uHoleE, R.holes.e);
    if (R.holes.np) { gl.uniform3fv(pt.u.uHoleC, R.holes.c); gl.uniform3fv(pt.u.uHoleP, R.holes.p); gl.uniform1fv(pt.u.uHoleT, R.holes.t); }
    if (!depthOnly) {
      setLight(pt, F); if (F.lightG) gl.uniform1fv(pt.u.uLightK, F.lightG);   // землю музыка ведёт сама; стены — медленной силой (lightK)
      gl.uniform1i(pt.u.uTone, 0); gl.uniform1i(pt.u.uDecal, 1); gl.uniform1i(pt.u.uHeight, 8);
      gl.uniform1f(pt.u.uNight, F.night ? 1 : 0); gl.uniform1f(pt.u.uStep, F.contourStep); gl.uniform1f(pt.u.uLines, F.lines ? 1 : 0);
      if (R.nightRoad) { gl.uniform1i(pt.u.uRoad, 9); gl.uniform1i(pt.u.uRoadDay, 10); gl.uniform1i(pt.u.uLand, 11); gl.uniform2f(pt.u.uNRo, R.nightRoadAt[0], R.nightRoadAt[1]); }
    }
    if (pt.u.uScan) gl.uniform1f(pt.u.uScan, F.grain && F.grain.k >= 1 ? 1 : 0);
    // ночная дорога: кромки, тон полотна ночью, ночь дороги по свету кадра; у яруса без полотна — w = 0
    const nr = R.nightRoad && !depthOnly ? [R.nightRoad !== 'surface' ? 1 : 0, R.nightRoad !== 'edges' ? NIGHT_ROAD_TONE : ROAD_TONE, nightRoadKey(F)] : null;
    const fire = F.front !== undefined;
    if (!depthOnly) { setFire(pt, F); if (G && F.brink !== undefined) gl.uniform1f(pt.u.uFront, F.brink); gl.uniform1f(pt.u.uBreath, F.breath ?? 0.5); }
    if (K) K.feed(pt, F);
    for (const L of R.levels) {
      if (depthOnly && !L.shadow) continue;
      if (!depthOnly) {
        gl.uniform1f(pt.u.uBurn, fire && L.burn ? 1 : 0); if (G && L.burn && F.brink !== undefined) gl.uniform1f(pt.u.uBurn, 2);
        gl.uniform4fv(pt.u.uToneRect, L.rect);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.toneTex);
        gl.uniform1f(pt.u.uHasDecal, L.decalTex ? 1 : 0);
        if (L.decalTex) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L.decalTex); }
        gl.uniform1f(pt.u.uHasHeight, L.heightTex ? 1 : 0); gl.uniform2f(pt.u.uHN, L.hn[0], L.hn[1]);
        if (L.heightTex) { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, L.heightTex); }
        if (nr) {
          gl.uniform4f(pt.u.uNR, nr[0], nr[1], nr[2], L.roadTex ? 1 : 0);
          if (L.roadTex) [L.roadTex.r, L.roadTex.g, L.roadTex.land].forEach((t, k) => { gl.activeTexture(gl.TEXTURE9 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
        }
      }
      gl.bindVertexArray(L.vao);
      gl.drawElements(gl.TRIANGLES, L.n, gl.UNSIGNED_INT, 0);
    }
    // объёмы из рисунков
    for (const [ps, hand] of turns('solid', depthOnly, K, R.solids)) {
      gl.useProgram(ps.p);
      gl.uniformMatrix4fv(ps.u.uVP, false, VP);
      gl.uniform1i(ps.u.uAtlas, 3); setFire(ps, F);
      if (!depthOnly) { setLight(ps, F); if (F.lightsS) gl.uniform4fv(ps.u.uLights, F.lightsS); }   // постройкам — свой ряд огней: окно тюльпана светит перед своей стеной (main.js lightOf)
      // штрих построек держит тон носителя кадра: его доля кости (main.js — таблицы inktone.js), строка шва, ключ и туман — как у оттиска
      if (!depthOnly) { gl.uniform4fv(ps.u.uInk, F.ink || INK0); gl.uniform1f(ps.u.uMedLine, F.medLine ?? 1); gl.uniform1f(ps.u.uResY, R.h); gl.uniform1f(ps.u.uLow, lowKey(F)); gl.uniform1f(ps.u.uFogD, F.fogD ?? 1e9); gl.uniform1f(ps.u.uFogLum, F.fogLum ?? 0); }
      { const rn = F.revealN || 0; gl.uniform1i(ps.u.uRevealN, rn); if (rn) gl.uniform4fv(ps.u.uReveal, F.reveal); }
      if (hand === false) K.feed(ps, F);
      for (const S of G ? [...R.solids, ...G.solids] : R.solids) {
        if (!S.on || (hand !== undefined && K.mine(S) === hand)) continue;
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, S.atlasTex); gl.uniform1f(ps.u.uBurn, fire && S.burn ? 1 : 0);
        if (!depthOnly) { gl.uniform1f(ps.u.uOwn, S.own ? 1 : 0); gl.uniform1f(ps.u.uRedNight, S.redMass && F.night ? 1 : 0); }
        if (!depthOnly) { gl.uniform1f(ps.u.uStroke, hand !== false && R.bstroke && S.ring ? S.ring : 0); gl.uniform1f(ps.u.uDry, F.dry || 0); }   // штрих кольца — у объёма из плана (без ?bstroke=0); перо сохнет, как у форм
        if (hand === false) K.feed(ps, F, S);
        gl.bindVertexArray(S.vao);
        gl.drawElements(gl.TRIANGLES, S.n, gl.UNSIGNED_INT, 0);
      }
    }
    // формы из граней
    if (R.models.size) for (const [pm, hand] of turns('model', depthOnly, K, R.models.values())) {
      gl.useProgram(pm.p);
      gl.uniformMatrix4fv(pm.u.uVP, false, VP);
      { const w = F.wind || [1, 0, 0, 0], g = F.gust || [0, 0, 0, 0]; gl.uniform4f(pm.u.uWind, w[0], w[1], w[2], w[3]); gl.uniform4f(pm.u.uGust, g[0], g[1], g[2], g[3]); }   // тень качается вместе с деревом
      if (!depthOnly) { setLight(pm, F); gl.uniform1f(pm.u.uHatch, (hand ? F.was : F).hatch ? 1 : 0); gl.uniform1f(pm.u.uDry, F.dry || 0); }
      gl.uniform3fv(pm.u.uEye, F.eye);                                             // и для тени: провод в ней той же толщины
      { const rn = F.revealN || 0; gl.uniform1i(pm.u.uRevealN, rn); if (rn) gl.uniform4fv(pm.u.uReveal, F.reveal); }
      setFire(pm, F);
      if (hand === false) K.feed(pm, F);
      for (const m of R.models.values()) {
        const cut = G && G.cut.get(m.name); if (cut === true) continue;                     // развалина на месте призрака
        if (!m.on || !m.n || (depthOnly && !m.shadow) || (R.fromAbove && m.dynamic) || (m.sift ?? 1) < (depthOnly ? 0.999 : 0.001) || (hand !== undefined && K.mine(m) === hand)) continue;
        if (m.cull === 'front') { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); }
        gl.uniform1f(pm.u.uBurn, fire && m.burn ? 1 : 0);
        if (!depthOnly) gl.uniform1f(pm.u.uRedNight, m.redMass && F.night ? 1 : 0);   // ночью киноварь массой формы — тоном, как у построек
        if (!depthOnly) { gl.uniform1f(pm.u.uKeep, m.keep ? 1 : 0); gl.uniform1f(pm.u.uSift, m.sift ?? 1); }
        if (hand === false) { gl.uniform1f(pm.u.uAlive, m.alive ? 1 : 0); gl.uniform1f(pm.u.uMatter, m.matter || 0); if (m.at) gl.uniform4f(pm.u.uPart, m.at[0], m.at[1], Math.sin(m.at[2]), Math.cos(m.at[2])); }
        gl.bindVertexArray(m.vao);
        if (cut) for (const [i, n] of cut) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, i * 4); else
        gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
        if (m.cull === 'front') gl.disable(gl.CULL_FACE);
      }
      if (G && G.forms.length) {
        gl.uniform1f(pm.u.uBurn, 0); gl.uniform1f(pm.u.uKeep, 0); gl.uniform1f(pm.u.uSift, 1); gl.vertexAttrib4f(3, 0, 0, 0, 0);       // узора нет — и графы нет
        for (const f of G.forms) { if (!inSight(f.box, F)) continue; gl.uniform1f(pm.u.uRedNight, f.redMass && F.night ? 1 : 0); gl.bindVertexArray(f.vao); gl.drawElements(gl.TRIANGLES, f.n, f.type, 0); }
      }
    }
    // карточки
    if (R.cards && R.cards.count) {
      const pc = depthOnly ? P.cardD : (K && K.prog('card')) || P.card;
      gl.useProgram(pc.p);
      gl.uniformMatrix4fv(pc.u.uVP, false, VP);
      gl.uniform3fv(pc.u.uCam, F.eye);
      gl.uniform1f(pc.u.uToLight, depthOnly ? 1 : 0);
      gl.uniform1i(pc.u.uAtlas, 3); setFire(pc, F); gl.uniform1f(pc.u.uBurn, fire ? 1 : 0);
      setLight(pc, depthOnly ? { ...F, shadows: false } : F); if (K) K.feed(pc, F);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.cards.atlasTex);
      gl.bindVertexArray(R.cards.vao);
      if (!G || !G.cut.get('cards')) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.cardCount ?? R.cards.count);
      if (G) for (const q of G.cards) { gl.bindTexture(gl.TEXTURE_2D, q.atlasTex); gl.bindVertexArray(q.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.count); }
    }
  }
  // заденет ли шар [x, y, z, радиус] кадр хоть краем
  const inSight = ([x, y, z, r], F) => { const d = [x - F.eye[0], y - F.eye[1], z - F.eye[2]], on = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], far = on(F.fwd); return Math.abs(on(F.right)) - far * F.tanX < r * Math.hypot(1, F.tanX) && Math.abs(on(F.up)) - far * F.tanY < r * Math.hypot(1, F.tanY); };
  // видны ли призраки в этом кадре: мир рассыпан весь — ни точки прежней печати, — печатает сама спорынья, а не рисовка, и точки её видеокарте по силам. F.bare — они же прежней печатью: для сравнения (main.js ?ghost=1)
  const ghostly = (F, K) => (R.ghosts.on && !K && (F.bare || (F.grain && F.grain.ghost && F.grain.k >= 1 && grainUp())) ? R.ghosts : null);

  // форма keep в глубоком распаде: мир — редкие точки, и бархан её уже не заслоняет — иначе W за гребнем печатался бы половиной,
  // срезанной ни по чему. На её месте глубина — дальняя, и форма ложится заново, своей глубиной (контур и туман — как у всех)
  function keepWhole(F, VP) {
    const L = [...R.models.values()].filter(m => m.keep && m.on && m.n), d = P.modelD.u, w = F.wind || [1, 0, 0, 0], g = F.gust || [0, 0, 0, 0];
    if (!L.length) return;
    const draw = () => { for (const m of L) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); } };
    gl.useProgram(P.modelD.p); gl.uniformMatrix4fv(d.uVP, false, VP); gl.uniform4f(d.uWind, w[0], w[1], w[2], w[3]); gl.uniform4f(d.uGust, g[0], g[1], g[2], g[3]); gl.uniform1i(d.uRevealN, 0); gl.uniform1f(d.uBurn, 0);
    gl.colorMask(false, false, false, false); gl.depthFunc(gl.ALWAYS); gl.depthRange(1, 1); draw();
    gl.depthRange(0, 1); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true);
    gl.useProgram(P.model.p); gl.uniform1f(P.model.u.uBurn, 0); gl.uniform1f(P.model.u.uRedNight, 0); gl.uniform1f(P.model.u.uSift, 1); gl.uniform1f(P.model.u.uKeep, 1); draw();
  }

  // съел спорынью: мир — точки, сквозь них видно, а доска у ног W резала ему подол по ровной невидимой черте. Целая форма ложится ещё раз — тем же местом на листе, но ближе к глазу на KEEP_NEAR единиц (сжата к самому
  // глазу: вид не меняется, меняется одна даль). Что стоит к ней вплотную — доска, вёсла костей, — её больше не режет; костёр в девяноста единицах и стена между ними — по-прежнему впереди
  const KEEP_NEAR = 46;
  function keepNear(F, VP) {
    const L = [...R.models.values()].filter(m => m.keep && m.on && m.n && m.box); if (!L.length) return;
    const u = P.model.u, e = F.eye, M = new Float32Array(16); gl.useProgram(P.model.p); gl.uniform1f(u.uBurn, 0); gl.uniform1f(u.uRedNight, 0); gl.uniform1f(u.uSift, 1); gl.uniform1f(u.uKeep, 1);
    for (const m of L) {
      const b = m.box, d = Math.hypot((b[0] + b[3]) / 2 - e[0], (b[2] + b[5]) / 2 - e[2]), s = 1 - Math.min(KEEP_NEAR, d * 0.5) / Math.max(d, 1); if (d > 900) continue;
      for (let r = 0; r < 4; r++) { for (let c = 0; c < 3; c++) M[c * 4 + r] = VP[c * 4 + r] * s; M[12 + r] = VP[12 + r] + (1 - s) * (VP[r] * e[0] + VP[4 + r] * e[1] + VP[8 + r] * e[2]); }
      gl.uniformMatrix4fv(u.uVP, false, M); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    }
    gl.uniformMatrix4fv(u.uVP, false, VP);
  }

  // съел спорынью: живое и то, что берут в руки, — люди, звери, своя ладонь, записка, письмо — помечено, и сканер водит по нему чаще (grainprint.js aliveInk). Второй заход по тем же граням пишет одну альфу — меньшую из прежней и 0,9: у огня
  // остаётся ноль, и дважды помеченное — то же 0,9; оттиску это та же единица. Деревья тоже живые, но их много
  const fineScan = m => m.on && m.n && !m.keep && ((m.alive && m.name !== 'trees') || /^(figs|moves|note|post|u1palm|ticket|miner|typist)/.test(m.name));
  const FINE_FAR = 420, offBox = (b, e) => Math.hypot(Math.max(b[0] - e[0], 0, e[0] - b[3]), Math.max(b[2] - e[2], 0, e[2] - b[5]));
  function grainMark(F, VP) {
    const L = [...R.models.values()].filter(m => fineScan(m) && !(m.span && offBox(m.span, F.eye) > FINE_FAR)); if (!L.length || grainBad) return; if (!P.fine) { try { P.fine = program(gl, MODEL_VS, '#version 300 es\nprecision mediump float;\nout vec4 o;\nvoid main() { o = vec4(0.0, 0.0, 0.0, 0.9); }'); } catch (e) { P.fine = null; return; } }
    const u = P.fine.u, w = F.wind || [1, 0, 0, 0], g = F.gust || [0, 0, 0, 0]; gl.useProgram(P.fine.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform4f(u.uWind, w[0], w[1], w[2], w[3]); gl.uniform4f(u.uGust, g[0], g[1], g[2], g[3]); gl.uniform3fv(u.uEye, F.eye); setFire(P.fine, F);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.ONE, gl.ONE, gl.ONE); gl.blendEquationSeparate(gl.FUNC_ADD, gl.MIN); for (const m of L) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
    gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ZERO); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null);
  }

  // F: { eye, right, up, fwd, tanX, tanY, near, far, sunDir, amb, sun, night, shadows, shadowMat, shadowVP, lights, lightK, ... }
  R.frame = F => frame(F, lookFor(F));
  function frame(F0, K) {
    const F = K ? K.light(F0) : F0;
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    roofPass(F);
    // 1 · тени
    if (F.shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 6);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
      drawScene(F, F.shadowVP, true);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    // 2 · сцена
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.viewport(0, 0, R.w, R.h);
    gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    const proj = M4.perspective(F.tanX, F.tanY, F.near, F.far);
    const VP = M4.mul(proj, M4.view(F.right, F.up, F.fwd, F.eye)); F0.VP = F.VP = VP;
    { const G = ghostly(F, K), holes = R.holes; if (G && G.holes) R.holes = G.holes; drawScene(G ? { ...F, front: undefined, brink: F.front } : F, VP, false, K, G); R.holes = holes; }
    // огонь кольца и кромка костра: ни языков, ни их доли в F (flames, pal) — кадр прежний
    for (const [set, L, pal] of [[R.flames, F.flames, 0], [R.pal, F.pal, 1]]) {
      if (!set || !L) continue;
      const u = P.flame.u, w = L.wind || [0, 0], q = L.pass || [0, 0, 0];
      gl.useProgram(P.flame.p);
      gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uEye, F.eye); gl.uniform3f(u.uPass, q[0], q[1], q[2]); gl.uniform2f(u.uBlow, w[0], w[1]); gl.uniform1f(u.uPal, pal); gl.uniform1f(u.uGrow, L.grow || 0); gl.uniform2f(u.uVap, L.vap ? L.vap[0] : 0, L.vap ? L.vap[1] : 0);
      gl.uniform4f(u.uFl, (L.tick || 0) % 216000, L.open || 0, (R.h / 2) / F.tanY, L.calm ? 1 : 0);   // шаг — по кругу в час: дальше числам шейдера не хватает точности
      gl.bindBuffer(gl.ARRAY_BUFFER, set.at);
      for (const b of set.blocks) {
        const lod = blockLod(b, F); if (!lod) continue;
        const f = lod === 1 ? set : set.far;
        gl.bindVertexArray(f.vao); for (let k = 0; k < 2; k++) gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 32, b.at * 32 + k * 16);
        gl.drawElementsInstanced(gl.TRIANGLES, f.k, gl.UNSIGNED_SHORT, 0, b.n);
      }
      if (set.embers) { const f = set.embers; gl.bindVertexArray(f.vao); gl.drawElementsInstanced(gl.TRIANGLES, f.k, gl.UNSIGNED_SHORT, 0, f.n); }
    }
    if (F.rot && F.rot.k >= AT.TAPE) keepWhole(F, VP); else if (F.grain && F.grain.k >= 1) keepNear(F, VP);
    if (F.grain && F.grain.k > 0) grainMark(F, VP);
    if (R.points && R.points.n) {
      gl.useProgram(P.point.p);
      gl.uniformMatrix4fv(P.point.u.uVP, false, VP);
      gl.uniform1f(P.point.u.uPx, (R.h / 2) / F.tanY); gl.uniform1f(P.point.u.uRimK, F.event ? F.event.rim : 1);
      gl.bindVertexArray(R.points.vao);
      gl.drawArrays(gl.POINTS, 0, R.points.n);
    }
    if (R.beacons) {
      const u = P.beacon.u; gl.useProgram(P.beacon.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uEye, F.eye); gl.uniform1f(u.uPx, (R.h / 2) / F.tanY); gl.uniform1f(u.uTick, F.beat ?? F.tick);            // beat — часы радиовышки: играет музыка — мигает в удар (heard.js radioTk)
      gl.bindVertexArray(R.beacons.vao); gl.drawArrays(gl.POINTS, 0, R.beacons.n);
    }
    if (R.sparks && R.sparks.n) {
      gl.useProgram(P.point.p);
      gl.uniformMatrix4fv(P.point.u.uVP, false, VP);
      gl.uniform1f(P.point.u.uPx, (R.h / 2) / F.tanY); gl.uniform1f(P.point.u.uRimK, F.event ? F.event.rim : 1);
      gl.bindVertexArray(R.sparks.vao);
      gl.drawArrays(gl.POINTS, 0, R.sparks.n);
    }
    if (R.dustPts && R.dustPts.n) {
      gl.useProgram(P.dust.p);
      gl.uniformMatrix4fv(P.dust.u.uVP, false, VP);
      gl.uniform1f(P.dust.u.uPx, (R.h / 2) / F.tanY); gl.uniform1f(P.dust.u.uRimK, 1);
      gl.bindVertexArray(R.dustPts.vao);
      gl.drawArrays(gl.POINTS, 0, R.dustPts.n);
    }
    // 3 · оттиск
    postPass(F, K);
  }
  // примерка рисовки L на прошлом кадре F: первый рисунок новой программой видеокарта готовит дольше прочих, и первый кадр сборки замирал бы. Кадр — на листке в восемь точек, пока по прежнему
  // печатается изнанка; два раза — со швом и без него: у листа и у буфера заготовки свои. Вещи — через одну то её рукой, то прежней: понадобятся обе. Ленту распада примерка не трогает
  const onScrap = f => {
    const was = [sceneTex, depthTex, R.w, R.h], lay = (c, d) => { sceneTex = c; depthTex = d; gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); };
    R.w = R.h = 8; const c = sheetTex(4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), d = sheetTex(5, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); lay(c, d);
    try { f(); } finally { [, , R.w, R.h] = was; lay(was[0], was[1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(c); gl.deleteTexture(d); }
  };
  R.rehearse = (F, L) => {
    if (!F || !L || (looks.now && looks.now.L === L)) return;
    const look = looks.of(L); let turn = 0;
    onScrap(() => { try { for (const seam of [[0.5, 0, 0, 0], null]) frame({ ...F, plain: false, sink: null, rot: null, heat: 0, wake: null, glitch: 0, seam }, { ...look, trial: true, light: q => ({ ...look.light(q), shadows: false }), mine: () => (turn ^= 1) === 1 }); } finally { look.sleep(); } });
  };
  // примерка печати точками — на том же листке: хлеб съеден, а мир ещё цел, и первая секунда рассыпания не спотыкается (main.js eatStep)
  R.rehearseGrain = F => { if (F && grainUp()) onScrap(() => { try { for (const k of [0.5, 1]) frame({ ...F, sink: null, rot: null, heat: 0, wake: null, glitch: 0, seam: null, margin: null, grain: { k, calm: false, warm: [], nit: 1, shut: 0, ghost: false, rain: 0, step: null } }); } finally { grain.drop(); } }); };
  // только оттиск — поверх последнего кадра: сцена и глубина остаются от прошлого R.frame (R.reset их не трогает).
  // Пока мир дособирается, так печатается изнанка шва (main.js seamUnder)
  R.post = F => { const K = lookFor(F); postPass(K ? K.light(F) : F, K); };
  // карта вагонетки (proto3d/cartmap.js; план weave/UNDERGROUND_CART_2026-12-19.md §7): буфер кодов кадра (R — тон, G — краска,
  // B = 0, A — контур; R.w×R.h, верхний ряд первым) кладётся в буфер сцены как есть, глубина — постоянная и меньше 1 во всём кадре
  // (иначе ветка неба положит дымку, звёзды, диск луны и нитку СВЕЧИ на стыке «неба» и «земли»), дальше — тот же оттиск
  const CART_Z = 0.5;
  let cartRows = null;
  R.cartMap = (F, buf) => {
    const W4 = R.w * 4;
    if (!cartRows || cartRows.length !== buf.length) cartRows = new Uint8Array(buf.length);
    for (let y = 0; y < R.h; y++) cartRows.set(buf.subarray(y * W4, y * W4 + W4), (R.h - 1 - y) * W4);   // буфер сцены — снизу вверх
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.viewport(0, 0, R.w, R.h);
    gl.depthMask(true); gl.clearDepth(CART_Z); gl.clear(gl.DEPTH_BUFFER_BIT); gl.clearDepth(1);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, R.w, R.h, gl.RGBA, gl.UNSIGNED_BYTE, cartRows);
    postPass(F);
  };
  const RIM0 = [0, 0, 0, 0];
const MED0 = new Float32Array(16), MEDP0 = new Float32Array(8), SCR0 = new Float32Array(32), PLATE0 = { grain: 0, cell: 1, film: 0, edge: 0, vign: [0, 0, 0, 0] };
  // оттиск с костяным небом — собрать, пока он ещё не нужен (второе солнце, road_p9.js): иначе первый его кадр запинается
  R.warmSky = () => { if (!P.postSky) P.postSky = program(gl, POST_VS, defineIn(POST_FS, 'SKY_BONE')); };
  let grain = null, grainBad = false;                      // видеокарта не взяла её программ — печатает прежняя рука (grainUp)
  const grainWarm = () => { if (grainBad) return true; try { grain ||= makeGrain(gl, (vs, fs) => program(gl, vs, fs)); return grain.warm(); } catch (e) { grainBad = true; grain = null; return true; } };      // съел спорынью (F.grain; grainprint.js): печатает своя рука, а прежняя — то, что ещё не рассыпалось, W и петух
  const grainUp = () => { while (!grainWarm()); return !grainBad; };
  R.warmGrain = grainWarm; R.dropGrain = () => { if (grain) grain.drop(); };      // собрать загодя, по программе за вызов: хлеб съеден, а мир ещё минуту цел (main.js); отдать картинки — и само, как только отпустило (postPass)
  // под точками — прежняя печать: вся (list — null) или одними рамками. half — мир ещё рассыпается: тогда с ней и вещество кольца, и дождь; съел до конца — одни целые формы
  const grainUnder = (F, K, list, half) => {
    if (!K || K.L.over) for (const b of list || [null]) { if (b) { gl.enable(gl.SCISSOR_TEST); gl.scissor(b[0], b[1], b[2] - b[0], b[3] - b[1]); } print(F); gl.disable(gl.SCISSOR_TEST); }
    if (half) { if (K) K.print(F); if (F.air && F.VP) rain.draw(F, { scene: sceneTex, depth: depthTex, w: R.w, h: R.h, roof: roofTo }); } if (F.heat > 0) rotMake(false);
  };
  // кадр на лист: за огнём и в падении — печатью распада, у кольца с рисовкой — её проходами, везде — оттиском, как был
  function postPass(F, K = null) { if (grain && !F.grain) grain.drop();                          // отпустило — видеокарте её картинки больше не нужны
    if (F.margin && F.margin.k > 0 && !margin.bad && margin.warm()) { if (F.margin.k < 1) print(F); return margin.draw(F, { scene: sceneTex, depth: depthTex, noise: F.noiseTex, w: R.w, h: R.h }); }
    if (F.grain && F.grain.k > 0 && !(K && K.trial) && grainUp()) { const G = { ...F, grain: null }; grain.draw(F, { scene: sceneTex, depth: depthTex, w: R.w, h: R.h, was: (list, half) => grainUnder(G, K, list, half), keep: () => keepList(F), roof: F.air ? roofTo : null }); return; }
    if (!(K && K.trial) && rotPass(F)) return; if (!K || K.L.over) print(F); if (K) K.print(F); if (F.air && F.VP && !(K && K.trial)) rain.draw(F, { scene: sceneTex, depth: depthTex, w: R.w, h: R.h, roof: roofTo }); if (F.heat > 0) rotMake(false); }
  // to — куда: null — на лист; coded — коды кадра (uMode 3) для печати распада: без пластины и без приводки; by — чем (handPrint), без него — своим
  function print(F, to = null, coded = false, by = null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.viewport(0, 0, R.w, R.h);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    // небо костью (?sky=bone; main.js F.skyTone): оттиск с веткой SKY_BONE собирается по первой просьбе кадра; без флага — прежний
    const pp = by || (F.skyTone ? (R.warmSky(), P.postSky) : P.post);
    gl.useProgram(pp.p);
    if (F.skyTone) { const t = F.skyTone; gl.uniform4f(pp.u.uSky, t[0], t[1], t[2], t[3]); gl.uniform1f(pp.u.uSkyVig, t[4] ?? 1); gl.uniform1f(pp.u.uSkyEdge, t[5] ?? 1); gl.uniform1f(pp.u.uSkyScan, t[6] ?? 1); }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, depthTex);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, F.noiseTex);
    gl.uniform1i(pp.u.uScene, 4); gl.uniform1i(pp.u.uDepth, 5); gl.uniform1i(pp.u.uNoise, 6);
    gl.uniform2f(pp.u.uRes, R.w, R.h); gl.uniform2f(pp.u.uTan, F.tanX, F.tanY);
    gl.uniformMatrix3fv(pp.u.uCamRot, false, new Float32Array([...F.right, ...F.up, ...F.fwd]));
    gl.uniform1f(pp.u.uNear, F.near); gl.uniform1f(pp.u.uFar, F.far);
    gl.uniform1f(pp.u.uPat, (Math.PI / 4) * (R.h / 2) / (F.patY || F.tanY));   // шаг узора — по полю зрения, с каким смотрят всегда: у вещи кадр чуть сходится (main.js), а точки растра и звёзды стоят на своих местах
    gl.uniform1f(pp.u.uNight, F.night ? 1 : 0); gl.uniform1f(pp.u.uHaze, F.haze);
    if (pp.u.uWaveE) gl.uniform4fv(pp.u.uWaveE, F.waveE || NO_WAVE);
    gl.uniform1f(pp.u.uFogD, F.fogD); gl.uniform1f(pp.u.uFogLum, F.fogLum);
    gl.uniform1f(pp.u.uFireZ, F.fireZ); gl.uniform4fv(pp.u.uRim, F.rim || RIM0); gl.uniform1f(pp.u.uRimR, F.rim ? F.rimR : 0); gl.uniform1f(pp.u.uIdZ, F.idZ ?? 900); gl.uniform1f(pp.u.uEdges, F.edges ? 1 : 0); gl.uniform1f(pp.u.uStars, F.stars); gl.uniform1f(pp.u.uMoonPhase, F.moonPhase ?? 0); gl.uniform1f(pp.u.uMoonInk, F.moonInk ?? 0.4);
    // светило — только местом в кадре (moon.js moonAt: целая середина и мера диска; светило и косинус его радиуса — sunDir и disc
    // кадра); без светила в кадре — нули, и оттиск лунного не считает. Ущерб — у луны, не у солнца
    { const m = moonAt(F.orb ? { ...F, sunDir: F.orb } : F, R.w, R.h); gl.uniform4f(pp.u.uMoonAt, m ? m.x : 0, m ? m.y : 0, m ? m.kx : 0, m ? m.ky : 0); gl.uniform1f(pp.u.uMoonCut, F.moonCut ?? 0); }
    gl.uniform1i(pp.u.uMode, coded ? 3 : F.mode);
    // пластина (plate.js): зерно, ячейка, плёнка, кромка; виньетка кольца; царапины; приводка тёплого — без неё оттиск чистый
    { const pl = F.plate || PLATE0; gl.uniform4f(pp.u.uPlate, pl.grain, pl.cell, pl.film, pl.edge); gl.uniform4fv(pp.u.uVig, pl.vign); }
    gl.uniform4fv(pp.u.uScr, F.scr || SCR0); gl.uniform1i(pp.u.uMis, F.mis || 0);
    { const a = F.heat > 0 ? heatAmp(F.heat, calmNow()) : 0, q = a ? fireSide(F.rim, F.rimR) : [0, 0, 0]; gl.uniform4f(pp.u.uHeat, a, q[0], q[1], q[2]); }   // дрожь воздуха у огня
    gl.uniform1f(pp.u.uTick, F.tick ?? 0);
    gl.uniform4fv(pp.u.uWake, F.wake || [0, 1, 1, 1]);
    gl.uniform1f(pp.u.uGlitch, F.glitch ?? 0); gl.uniform1f(pp.u.uGClock, F.gclock ?? F.tick ?? 0);
    gl.uniform4fv(pp.u.uSeam, F.seam || [0, 0, 0, 0]);
    gl.uniform4fv(pp.u.uMed, F.med || MED0);
    gl.uniform4fv(pp.u.uMedP, F.medP || MEDP0); gl.uniform1f(pp.u.uLow, lowKey(F));
    gl.uniform1f(pp.u.uMedLine, F.medLine ?? 1);
    gl.uniform4fv(pp.u.uDark, F.dark || [0, 0, 0, 0]);
    gl.uniform1f(pp.u.uFrost, F.frost || 0);
    // погода: пар и огонь края, негатив, полдень и его лицо
    { const E = F.event; gl.uniform4f(pp.u.uAir, E ? E.steam : 0, E ? E.rim : 1, E ? E.neg : 0, E ? E.noon : 0);
      if (E && E.noon > 0) { const k = E.kick || RIM0, a = E.at || RIM0; gl.uniform4f(pp.u.uNoon, E.reach ?? E.noon, E.out || 0, k[0], k[1]); gl.uniform4f(pp.u.uNoonE, a[0], a[1], a[2], E.grip ?? 1); const H = E.home, q = E.from || RIM0; gl.uniform4f(pp.u.uNoonO, q[0], q[1], E.rings === false ? 0 : 1, H ? H.k : 0); if (H) gl.uniform4f(pp.u.uNoonB, ...H.box); } else gl.uniform4f(pp.u.uNoon, 0, 0, 0, 0);
      if (pp.u.uFaceT) { gl.uniform1i(pp.u.uFaceT, 7); if (E && E.noon > 0) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, faceTex(E.face)); gl.uniformMatrix3fv(pp.u.uFace, false, E.axes); gl.uniform4f(pp.u.uFaceK, E.tan, Math.max(8, Math.floor((R.h / 2) / F.tanY * E.tan / 6.4)), E.look ?? 1, E.breath || 0); } else gl.uniformMatrix3fv(pp.u.uFace, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); } }
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // тени черт лица солнца (sunface.js): считаются один раз, к первому полдню
  let faceT = null;
  const faceTex = f => {
    if (faceT || !f) return faceT;
    faceT = tex(7); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, f.n, f.n, 0, gl.RED, gl.UNSIGNED_BYTE, f.data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); params(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return faceT;
  };
  let calmQ = null;
  const calmNow = () => { try { calmQ = calmQ || matchMedia('(prefers-reduced-motion: reduce)'); return calmQ.matches; } catch (e) { return false; } };   // «меньше движения» — как CALM в main.js
  // ── печать распада (rotprint.js) ──
  // Буферы заводятся с первым кадром распада и отдаются с местом: коды кадра (R.w×R.h), клетки (самая мелкая решётка — половина кадра),
  // прошлое — слоями по одному байту на точку (стол 304×540×48 — 7,9 МБ). Места в ячейках: 12 — коды, 13 — клетки, 14 — прошлое
  let rotB = null, tape = makeTape(), wipe = makeWipe();
  const rotDrop = () => {
    tape = makeTape(); wipe = makeWipe();
    if (!rotB) return;
    for (const t of [rotB.codes, rotB.cells, rotB.past]) if (t) gl.deleteTexture(t);
    for (const f of [rotB.codesTo, rotB.cellsTo, rotB.pastTo]) if (f) gl.deleteFramebuffer(f);
    rotB = null;
  };
  const sheetOf = (unit, w, h) => {
    const t = tex(unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return [t, f];
  };
  // шейдеры распада собираются у огня, по одному за кадр (за огнём сборка остановила бы шаг), — в пустыню их уже не ждут
  const ROT_P = [['rotCell', CELL_FS], ['rotTape', TAPE_FS], ['rot', ROT_FS]];
  const rotMake = all => { for (const [n, fs] of ROT_P) if (!P[n]) { P[n] = program(gl, POST_VS, fs); if (!all) return; } };
  function rotOpen() {
    rotMake(true);
    if (rotB) return;
    const [codes, codesTo] = sheetOf(12, R.w, R.h), [cells, cellsTo] = sheetOf(13, Math.ceil(R.w / 2) + 16, Math.ceil(R.h / 2) + 16);
    rotB = { codes, codesTo, cells, cellsTo, past: null, pastTo: null };
  }
  function pastOpen() {
    const z = tapeSize(R.w, R.h);
    rotB.past = tex(14, gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, z.w, z.h, TAPE_LAYERS);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
    rotB.pastTo = gl.createFramebuffer();
  }
  const pack = (list, n, size) => { const a = new Int32Array(n * size); list.slice(0, n).forEach((v, i) => a.set(v.slice(0, size), i * size)); return a; };
  // часы ленты и сбоев — F.rot.tick. Отдаёт false — распада в кадре нет: печатает обычный оттиск, как всегда
  function rotPass(F) {
    const rot = F.rot && F.rot.k > 0 ? F.rot : null, sink = F.sink && (F.sink.f > 0 || F.sink.h > 0) ? F.sink : null;
    if (!rot && !sink) { if (wipe.n > 0 || tape.hist.length) { tape = makeTape(); } wipe.n = 0; return false; }
    const k = rot ? rot.k : 0, tick = rot ? rot.tick : sink.tick || 0, calm = !!(rot && rot.calm), wp = wipeStep(wipe, stepNear(k, wipe.n), tick);
    if (!wp.n && !sink && wp.part >= 1) { if (tape.hist.length) tape = makeTape(); return false; }   // мельче первого порога — кадр как был
    rotOpen();
    const w = R.w, h = R.h, bare = (!wp.n || (!wp.from && wp.part < 1)) && !sink;   // часть кадра — ещё (или уже) целая
    print({ ...F, mis: 0, scr: null, wake: null, glitch: 0 }, rotB.codesTo, true);
    gl.bindVertexArray(null);
    // прошлое: середина кадра — до распада
    const tp = tapeStep(tape, { k, tick, w, h, calm });
    if (tp.rec >= 0) {
      if (!rotB.past) pastOpen();
      gl.bindFramebuffer(gl.FRAMEBUFFER, rotB.pastTo); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, rotB.past, 0, tp.rec);
      const z = tapeSize(w, h); gl.viewport(0, 0, z.w, z.h);
      gl.useProgram(P.rotTape.p); rotTex(P.rotTape, F); gl.uniform1i(P.rotTape.u.uFrom, z.x);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (bare) print(F);
    // клетки и оттиск; ступень сменилась — двумя частями по строке развёртки
    const line = Math.round(h * (wp.down ? 1 - wp.part : wp.part)), parts = wp.part >= 1 ? [[wp.n, 0, h]] : wp.down ? [[wp.n, line, h], [wp.from, 0, line]] : [[wp.n, 0, line], [wp.from, line, h]];
    for (const [n, y0, y1] of parts) if ((n || !bare) && y1 > y0) rotPart(F, { k, tick, calm, sink, panels: tp.panels, g: gridOf(n, w, h) }, y0, y1);
    return true;
  }
  function rotTex(pr, F) {
    const u = pr.u;
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, rotB.codes); gl.uniform1i(u.uCodes, 12);
    if (u.uNoise) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, F.noiseTex); gl.uniform1i(u.uNoise, 6); }
  }
  function rotPart(F, D, y0, y1) {
    const w = R.w, h = R.h, { g, k, tick, calm } = D, q = inkOf(k);
    if (g) {
      const u = P.rotCell.u, tears = tearsOf(k, tick, calm, g, w, h), blocks = blocksOf(k, tick, calm, g, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rotB.cellsTo); gl.viewport(0, 0, g.cols, g.rows);
      gl.useProgram(P.rotCell.p); rotTex(P.rotCell, F);
      gl.uniform2i(u.uSize, w, h); gl.uniform4i(u.uGrid, g.c, g.ox, g.oy, g.d);
      gl.uniform4f(u.uInkK, q.dens, q.line, q.ash, F.plate ? F.plate.vign[0] : 0);
      gl.uniform1i(u.uTearN, tears.length); gl.uniform3iv(u.uTear, pack(tears, 16, 3));
      gl.uniform1i(u.uBlockN, blocks.length); gl.uniform3iv(u.uBlock, pack(blocks, 28, 3));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const u = P.rot.u, drops = dropsOf(k, tick, calm, w, h), s = D.sink, wins = s && s.kind === 'junk' ? winsOf(s.f, w, h, calm || calmNow()) : [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, y1 - y0);
    gl.useProgram(P.rot.p); rotTex(P.rot, F);
    gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, rotB.cells); gl.uniform1i(u.uCells, 13);
    gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D_ARRAY, rotB.past); gl.uniform1i(u.uTape, 14);
    gl.uniform2i(u.uSize, w, h); gl.uniform4i(u.uGrid, g ? g.c : 0, g ? g.ox : 0, g ? g.oy : 0, g ? g.d : 0);
    gl.uniform1i(u.uPanelN, D.panels.length);
    gl.uniform4iv(u.uPanel, pack(D.panels.map(p => [p.x, p.x + p.w, p.layer, p.off]), 4, 4));
    gl.uniform4iv(u.uPanelB, pack(D.panels.map(p => [p.src, Math.round(p.a * h * 13 / 12), p.edge, p.gap]), 4, 4));
    gl.uniform1i(u.uDropN, drops.length); gl.uniform2iv(u.uDrop, pack(drops, 5, 2));
    gl.uniform4iv(u.uKeepBox, keepAt(F) || [0, 0, 0, 0]);
    gl.uniform1f(u.uWarm, q.warm); gl.uniform1f(u.uU, unitOf(w, h)); gl.uniform1f(u.uWave, unitOf(w, h) * (s && (calm || calmNow()) ? 0.25 : 1));
    gl.uniform4f(u.uSink, s ? SINK[s.kind] || 1 : 0, s ? s.h : 0, s ? s.f : 0, s ? (s.tick || 0) / 60 % 1000 : 0);
    gl.uniform1i(u.uWinN, wins.length); gl.uniform4iv(u.uWin, pack(wins, WINS, 4));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }
  // целые формы (keep) в кадре: каждая — своей рамкой; at — её середина в осях сцены, r — охват вокруг
  function keepList(F) {
    const out = []; let VP = null;
    for (const m of R.models.values()) {
      if (!m.keep || !m.on || !m.n || !m.box) continue;
      VP = VP || M4.mul(M4.perspective(F.tanX, F.tanY, F.near, F.far), M4.view(F.right, F.up, F.fwd, F.eye));
      const q = m.box, box = screenBox(q, VP, R.w, R.h); if (box) out.push({ box, at: [(q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2], r: Math.min(40, Math.max(q[3] - q[0], q[5] - q[2]) / 2 + 8) });
    }
    return out;
  }
  // где они — одной рамкой
  const keepAt = F => keepList(F).reduce((r, { box: b }) => (r ? [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])] : b), null);
  return R;
}

// карта теней: прямоугольная проекция вдоль света вокруг точки c, шаг привязан к точкам карты (тень не дрожит на ходу)
export function shadowMatrices(sunDir, c, radius = 900, depth = 6000) {
  const f = [-sunDir[0], -sunDir[1], -sunDir[2]];
  const r = norm(cross(f, Math.abs(f[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0])), u = cross(r, f);
  const texel = 2 * radius / SHADOW_SIZE;
  const cr = Math.round((r[0] * c[0] + r[1] * c[1] + r[2] * c[2]) / texel) * texel, cu = Math.round((u[0] * c[0] + u[1] * c[1] + u[2] * c[2]) / texel) * texel;
  const cf = f[0] * c[0] + f[1] * c[1] + f[2] * c[2];
  const e = [r[0] * cr + u[0] * cu + f[0] * (cf - depth / 2), r[1] * cr + u[1] * cu + f[1] * (cf - depth / 2), r[2] * cr + u[2] * cu + f[2] * (cf - depth / 2)];
  const VP = M4.mul(M4.ortho(-radius, radius, -radius, radius, 0, depth), M4.view(r, u, f, e));
  const bias = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);
  return { VP, mat: M4.mul(bias, VP) };
}
