// ═══════════════════════════════════════
// НАБОР РИСОВОК — общее для своей печати колец (looks.js): что сейчас вокруг странника, чтение кадра сцены, место и нормаль из глубины, луна и огонь края, проходы и буферы,
// ткань шва поверх готовой картины. Чужого холста не зовёт: видеокарту и сборщик программ дают (render.js).
// ═══════════════════════════════════════
import { moonAt } from './moon.js';
import { heatAmp, fireSide } from './rotprint.js';

// ── ЧТО СЕЙЧАС ── одни имена и у вещи (lookInk), и у печати; даёт их main.js (nowOf → F.now), считает K.now. Оси сцены: x — на восток, y — вверх, z — на юг
export const NOW = `
uniform float uNightK, uPhase;                     // ночь: 0 — день под солнцем, 1 — ночь и низкое солнце, между — плавно; час суток 0…1
uniform float uGo, uStill, uGaze, uCalm;           // ход: 0 — стоит, 1 — шаг, 2,3 — бег; сколько секунд стоит; сколько секунд стоит и не водит глазами; 1 — «меньше движения»
uniform vec2 uToTown, uToEdge; uniform float uEdgeD;   // куда городок и куда край — единичные (x, z); сколько единиц до края
uniform float uRing, uSide;                        // кольцо 0…9; сторона: 0 — юг, 1 — север, 2 — восток, 3 — запад, 4 — равнина
uniform vec3 uEyeW;                                // глаз в осях мира: узор держится за мир, хотя сцена пересобралась
uniform float uShow;                               // «поверх» (over): насколько вещество проступило после шва, 0…1
uniform float uHouse7, uAshK;                      // 1 — дом №7 цел, окно горит, 0 — сгорел; сгорела ли земля под ногами 0…1
uniform vec4 uPole[6]; uniform float uPoleN;       // опоры ЛЭП вокруг странника по порядку линии: (x, высота крюков, z) в осях сцены и жив ли провод до следующей (1/0); сколько их (0 — линии рядом нет)
`;
// перед lookInk и lookCard — в каждом шейдере сцены. Место в мире: vec3(vW.x + uWorld.x, vW.y, vW.z + uWorld.y); огонь: uBurn, uFront, vBurn (мера точки), BK
export const SCENE = `
uniform float uMatter;                             // вещество постройки или формы (matter.js), 0 — нет
uniform float uObj, uAlive;                        // своё число постройки (ставит scene() рисовки; у прочего вещь приходит доводом); 1 — живое, если рисовка просит его себе (all)
uniform vec4 uPart;                                // постройка: середина (x, z) и куда смотрит её лицо (x, z)
uniform vec3 uLookR, uLookU, uLookF;               // оси глаза: вправо, вверх, вперёд
float ROAD = 0.0;                                  // земля: доля полотна дороги в точке 0…1
${NOW}
`;
// точка прежней руки: живое или место памяти (looks.js HAND). Своей краски на неё не кладут: поверх ляжет прежний оттиск
export const BY_HAND = `
bool byHand(vec4 s) { int k = int(s.g * 255.0 + 0.5); return k == 24 || k == 54 || k == 105 || k == 120 || k == 207 || k == 252; }
`;
export const KIT = `
precision highp float; precision highp int; precision highp sampler2D;                    // в кадре сцены — номера, а не краски: до единицы
uniform sampler2D uScene; uniform highp sampler2D uDepth; uniform sampler2D uNoise;
uniform vec2 uRes, uTan; uniform mat3 uCamRot; uniform float uNear, uFar, uTick, uFogD; uniform vec3 uEye, uSunDir;
uniform vec4 uLights[8]; uniform float uLightK[8];                                        // восемь ближних огней: (x, y, z) в осях сцены и охват; сила
${NOW}
out vec4 o;
const vec3 NIGHT = vec3(13.0, 11.0, 10.0) / 255.0, BONE = vec3(217.0, 207.0, 184.0) / 255.0, ASH = vec3(138.0, 141.0, 143.0) / 255.0, MIST = vec3(61.0, 74.0, 58.0) / 255.0, CANDLE = vec3(226.0, 138.0, 58.0) / 255.0, CINN = vec3(194.0, 59.0, 43.0) / 255.0;
float h12(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float nz(ivec2 p) { return (texelFetch(uNoise, p & 63, 0).r * 255.0 + 0.5) / 256.0; }     // синий шум: порог растра
float linZ(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }                // вдоль взгляда, как в POST_FS
vec3 rayOf(vec2 px) { return uCamRot * vec3((px / uRes * 2.0 - 1.0) * uTan, 1.0); }       // не единичный: × linZ — место от глаза; + uEye — в осях сцены, + uEyeW — в осях мира
ivec2 inFrame(ivec2 p) { return clamp(p, ivec2(0), ivec2(uRes) - 1); }
float depthAt(ivec2 p) { return texelFetch(uDepth, inFrame(p), 0).r; }
${BY_HAND}
bool warmInk(vec4 s) { return s.g > 0.5 && s.g < 0.9 && !(s.g > 0.64 && s.g < 0.7); }                                   // сплошное тепло: СВЕЧА (до 0,7) и КИНОВАРЬ. Не растрируется никогда
bool puff(vec4 s) { return s.g < 0.1 && s.a < 0.25; }                                     // пыль и пар: тон без контура
// нормаль грани из глубины: с той стороны, где глубина ровнее (у ребра не заваливается). Глубина в буфере линейна по экрану
vec3 normalAt(ivec2 p, float d) {
  float l = depthAt(p - ivec2(1, 0)), r = depthAt(p + ivec2(1, 0)), b = depthAt(p - ivec2(0, 1)), t = depthAt(p + ivec2(0, 1));
  bool lx = abs(l - d) < abs(r - d), ly = abs(b - d) < abs(t - d);
  vec2 c = vec2(p) + 0.5; float z = linZ(d);
  vec3 P0 = rayOf(c) * z, dx = lx ? P0 - rayOf(c - vec2(1.0, 0.0)) * linZ(l) : rayOf(c + vec2(1.0, 0.0)) * linZ(r) - P0;
  vec3 dy = ly ? P0 - rayOf(c - vec2(0.0, 1.0)) * linZ(b) : rayOf(c + vec2(0.0, 1.0)) * linZ(t) - P0;
  return normalize(cross(dx, dy));
}
uniform vec4 uMoonAt, uRim; uniform float uMoonPhase, uMoonCut, uMoonInk, uRimR, uFireZ;
bool moonLit(float u, float v) { if (u * u + v * v >= 81.0) return false; float s = u + 18.0 * uMoonPhase, dy = floor(-v); if (uMoonPhase >= 0.05 && s * s + v * v < 81.0) return false; return !(uMoonCut > 0.5 && abs(dy) <= 6.0 && u < floor(max(0.0, 3.0 - abs(dy) / 3.0)) - 9.0); }
bool rimFar(vec2 u) { if (uRimR <= 0.0) return true; u = normalize(u); float t = 0.0; for (int i = 0; i < 14; i++) { float s = uRimR - length(max(abs(u * t - uRim.xy) - uRim.zw, 0.0)); if (s < 8.0) break; t += s; } return t > 2600.0; }
// чем накрашено небо: 0 — ничем, 1 — нитка огня по краю (СВЕЧА), 2 — луна с потёками (КИНОВАРЬ), 3 — солнце или костяная луна (КОСТЬ). Счёт — оттиска (render.js POST_FS)
int skyInk(ivec2 p, vec3 dir) {
  if (uMoonAt.z > 0.0) { vec2 m = (vec2(p) + 0.5 - uMoonAt.xy) / uMoonAt.zw; bool red = uMoonInk > 0.7; if (m.x * m.x + m.y * m.y < 81.0) { if (moonLit(m.x, m.y)) return red ? 2 : 3; }
    else if (red && abs(m.x) < 9.0 && m.y < 0.0 && m.y > -18.0) { const float X[3] = float[3](-4.0, 1.0, 5.0), L[3] = float[3](5.0, 9.0, 3.0); float w = max(1.0, floor(uMoonAt.z + 0.5)); for (int i = 0; i < 3; i++) { float x0 = floor(uMoonAt.x + (X[i] + 0.5) * uMoonAt.z - 0.5 * w + 0.5), u = (x0 + 0.5 * w - uMoonAt.x) / uMoonAt.z, v = 0.5 - sqrt(max(0.0, 81.0 - u * u));
      if (float(p.x) >= x0 && float(p.x) < x0 + w && -m.y < 8.0 + L[i] + 0.6 * sin(uTick * 0.002 + X[i]) && moonLit(u, v) && depthAt(ivec2(uMoonAt.xy + vec2(u, v) * uMoonAt.zw)) >= 1.0) return 2; } } }
  float b = depthAt(p - ivec2(0, 1)); return b < 1.0 && linZ(b) > uFireZ && dir.y * min(linZ(b), 12000.0) < 150.0 && rimFar(dir.xz) ? 1 : 0;
}
`;
// ── готовые проходы ── ставятся в passes рисовки, кому нужны: размытие (K.blur; uStep — шаг в долях кадра) и четверть кадра (uTexel — точка исходного, uGain — во сколько раз ярче)
export const BLUR = `
uniform sampler2D uFrom; uniform vec2 uStep;
void main() { vec2 q = gl_FragCoord.xy / vec2(textureSize(uFrom, 0)); vec4 c = texture(uFrom, q) * 0.2270270;
  c += (texture(uFrom, q + uStep * 1.3846154) + texture(uFrom, q - uStep * 1.3846154)) * 0.3162162; c += (texture(uFrom, q + uStep * 3.2307692) + texture(uFrom, q - uStep * 3.2307692)) * 0.0702703; o = c; }
`;
export const DOWN = `
uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uGain;
void main() { vec2 q = gl_FragCoord.xy * 4.0 * uTexel; vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += texture(uFrom, q + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * uTexel).rgb; o = vec4(min(c * 0.25 * uGain, 1.0), 1.0); }
`;
// ткань шва, сборка строкой, сбой, веки и дрожь воздуха у огня — поверх готовой картины; у прежних колец то же внутри оттиска (POST_FS), числа — те же
const SEAM = `
uniform sampler2D uPic; uniform vec4 uSeam, uWake, uHeat; uniform float uGlitch, uGClock;
void main() {
  ivec2 mx = ivec2(uRes) - 1; vec2 fc = gl_FragCoord.xy;
  if (uHeat.x > 0.0) {
    vec3 v = rayOf(fc); float l = length(v.xz), c = dot(v.xz, uHeat.yz) / max(l, 1e-4), far = uHeat.w / max(c, 0.05), el = v.y / max(l, 1e-4);
    float near = c > 0.0 ? 1.0 - smoothstep(60.0, 420.0, far) : 0.0, foot = el < 0.0 ? clamp(21.0 / (-el * far), 0.0, 1.0) : 1.0 - smoothstep(0.12, 0.6, el), row = floor(fc.y);
    fc.x += floor(uHeat.x * (0.3 + 0.7 * near * foot) * (0.6 * sin(row * 0.21 + uTick * 0.031) + 0.4 * sin(row * 0.083 - uTick * 0.019 + 1.7)) + 0.5);
  }
  bool turning = uSeam.z > 0.001 && uSeam.z < 1.999; float cz = turning ? cos(3.14159265 * uSeam.z) : 1.0; bool back = cz < 0.0, off = false, gap = false, warp = false, knot = false;
  if (back && uSeam.y > 0.001) {
    float a = uSeam.y, band = floor(fc.y / 3.0), st = floor(uSeam.w * 1.3 + h12(vec2(band, 2.0)) * 5.0), L = 1.0 + floor(h12(vec2(band, st)) * 18.0 * a), sh = floor(h12(vec2(band, st + 9.0)) * L), x0 = floor((fc.x + sh) / L) * L - sh;
    knot = L > 5.0 && fc.x - x0 < 1.0 && mod(fc.y, 3.0) >= 1.0 && h12(vec2(x0, band)) < 0.6 * a; fc.x = x0 + 0.5; gap = mod(gl_FragCoord.y, 3.0) < 1.0; warp = mod(gl_FragCoord.x, 4.0) < 1.0;
  }
  if (turning) { float hw = uRes.x * 0.5, x = (fc.x - hw) / max(abs(cz), 1e-3); off = abs(x) > hw; fc.x = hw + (back ? -x : x); }
  if (uSeam.x > 0.001 && !back) {
    float k = uSeam.x, row = floor(gl_FragCoord.y), hr = h12(vec2(row, 7.0)), L = 4.0 + floor(12.0 * h12(vec2(row, 11.0))), dx = k * k * 4.0 * sin(row * 0.11 + uSeam.w * 0.6 + hr * 6.283) * (0.25 + hr), dy = k * k * k * 1.5 * (h12(vec2(floor(gl_FragCoord.x), 3.0)) - 0.5);
    if (h12(vec2(row, floor(uSeam.w * 0.7))) < k * k * 0.12) dx -= mod(gl_FragCoord.x + floor(hr * 40.0), L); fc += vec2(dx, dy);
  }
  ivec2 p = clamp(ivec2(fc), ivec2(0), mx);
  if (uWake.y > 1.5 || uWake.z > 1.5) { float B = (1.0 - gl_FragCoord.y / uRes.y) < uWake.w ? uWake.z : uWake.y; if (B > 1.5) p = clamp(ivec2(floor(vec2(p) / B) * B + B * 0.5), ivec2(0), mx); }
  vec3 col = texelFetch(uPic, p, 0).rgb; bool warm = col.r > 0.6 && col.b < 0.35;                                       // тепло сбой не трогает: оно сплошное
  if (back && uSeam.y > 0.001) { if (gap) col = mix(col, NIGHT, 0.8 * uSeam.y); else if (warp) col = mix(col, NIGHT, 0.3 * uSeam.y); if (knot && dot(col, vec3(0.333)) > 0.4) col = NIGHT; }
  if (off) col = NIGHT;
  if (uGlitch > 0.01) {
    float g = uGlitch, scan = sin(gl_FragCoord.y * 1.7 + uGClock * 4.3) * sin(gl_FragCoord.y * 0.3 - uGClock * 1.1), shift = g * 6.0 * (h12(vec2(floor(gl_FragCoord.y / 3.0), uGClock * 0.7)) - 0.5);
    col = mix(col, col * (0.7 + 0.3 * scan), g * 0.6); if (!warm && h12(gl_FragCoord.xy + uGClock * 0.37) < g * 0.35) col = texelFetch(uPic, clamp(ivec2(gl_FragCoord.xy + vec2(shift, 0.0)), ivec2(0), mx), 0).rgb;
    col = mix(col, NIGHT, step(0.92, h12(vec2(floor(gl_FragCoord.x / 24.0), floor(gl_FragCoord.y / 16.0) + floor(uGClock * 3.0)))) * g * 0.5);
  }
  if (uWake.x > 0.001) { vec2 nd = (gl_FragCoord.xy / uRes) * 2.0 - 1.0; if (abs(nd.y) > (1.0 - uWake.x) * (1.0 - 0.2 * nd.x * nd.x)) col = NIGHT; }
  o = vec4(col, 1.0);
}
`;
export const COMMON = { seam: SEAM };                                                     // проход, что есть у всех

const HEAD = '#version 300 es\n', OFF = [0, 0, 0, 0], AWAKE = [0, 1, 1, 1], NO_POLES = new Float32Array(24), UNITS = [12, 13, 14, 15, 8, 9, 10, 11];   // места картинок прохода: 4–6 — кадр, глубина и шум, 2 — тени
// шейдер рисовки не собрался — сказать, чей он и что в той строке: номер в ошибке — по склеенному тексту, глазами его не найти
export const told = (whose, fs, build) => { try { return build(); } catch (e) { const n = +(/ERROR: \d+:(\d+)/.exec(e.message) || [])[1] || 0, i = Math.max(0, n - 3); throw new Error(`${whose}: ${String(e.message).split('\n').slice(0, 3).join(' ')}` + (n ? '\n' + fs.split('\n').slice(i, n + 1).map((s, k) => `${i + k + 1}: ${s}`).join('\n') : '')); } };
// насколько светел лист рисовки, 0…1: число или счёт по кадру
export const pageOf = (L, F) => (typeof L.page === 'function' ? L.page(F) : L.page || 0);
// текст прохода целиком: [вершинный, пиксельный]
export const passOf = (q, POST_VS) => (typeof q === 'string' ? [POST_VS, HEAD + KIT + q] : [HEAD + q.vs.trimStart(), HEAD + q.fs.trimStart()]);
const unit2 = (x, z, d) => { const l = Math.hypot(x, z); return l > 1e-6 ? [x / l, z / l] : d; };

// K — руки печати: K.buf(имя, w, h) — свой буфер, K.run(проход, куда, F, { картинки }, { числа }) — проход во весь буфер, K.sheet(F) — куда печатать последний, K.done(F, куда) — и на лист
export function makeKit(R, L, { program, SRC, hand }) {
  const gl = R.gl, progs = new Map(), bufs = new Map(), K = { gl, R, L }, passes = { ...COMMON, ...L.passes }; let calm = null;
  const isCalm = () => { try { calm = calm || matchMedia('(prefers-reduced-motion: reduce)'); return calm.matches; } catch (e) { return false; } };
  const free = b => { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); };
  // буфер по имени и мере один; linear — гладко между точками. Новый — чёрный
  K.buf = (name, w, h, { linear = true } = {}) => {
    const was = bufs.get(name); if (was && was.w === w && was.h === h) return was; if (was) free(was);
    const t = gl.createTexture(), f = gl.createFramebuffer(), q = linear ? gl.LINEAR : gl.NEAREST; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, q], [gl.TEXTURE_MAG_FILTER, q], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const b = { t, f, w, h }; bufs.set(name, b); return b;
  };
  K.prog = name => { let p = progs.get(name); if (!p) { const q = passes[name]; if (!q) throw new Error(`рисовка ${L.key}: нет прохода «${name}»`); const [vs, fs] = passOf(q, SRC.POST_VS); progs.set(name, p = told(`рисовка ${L.key} · ${name}`, fs, () => program(vs, fs))); } return p; };
  // что сейчас: из F.now (main.js nowOf) и самого кадра
  K.now = (u, F) => {
    const q = F.now || {}, W = F.world || [0, 0], town = F.rim ? unit2(F.rim[0], F.rim[1], [0, 1]) : [0, 1], edge = F.rim ? fireSide(F.rim, F.rimR) : [0, 1, 1e4];
    gl.uniform1f(u.uNightK, q.night ?? (F.night ? 1 : 0)); gl.uniform1f(u.uPhase, q.phase || 0); gl.uniform1f(u.uGo, q.go || 0); gl.uniform1f(u.uStill, q.still || 0); gl.uniform1f(u.uGaze, q.gaze || 0); gl.uniform1f(u.uCalm, q.calm ? 1 : 0);
    gl.uniform2f(u.uToTown, town[0], town[1]); gl.uniform2f(u.uToEdge, edge[0], edge[1]); gl.uniform1f(u.uEdgeD, edge[2]); gl.uniform1f(u.uRing, q.ring || 0); gl.uniform1f(u.uSide, q.side || 0);
    gl.uniform3f(u.uEyeW, F.eye[0] + W[0], F.eye[1], F.eye[2] + W[1]); gl.uniform1f(u.uShow, F.show ?? 1); gl.uniform1f(u.uHouse7, q.house ?? 1); gl.uniform1f(u.uAshK, q.ash || 0); if (u.uPole) gl.uniform4fv(u.uPole, q.poles || NO_POLES); gl.uniform1f(u.uPoleN, q.poleN || 0);
  };
  // числа, что нужны любой печати: кадр, глаз, глубина, светило, луна, край, огни — и что сейчас
  K.feed = (u, F) => {
    const G = R.glass(), at = (n, k, t) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], k); }; at('uScene', 4, G.scene); at('uDepth', 5, G.depth); at('uNoise', 6, F.noiseTex);
    gl.uniform2f(u.uRes, R.w, R.h); gl.uniform2f(u.uTan, F.tanX, F.tanY); if (u.uCamRot) gl.uniformMatrix3fv(u.uCamRot, false, new Float32Array([...F.right, ...F.up, ...F.fwd])); gl.uniform1f(u.uNear, F.near); gl.uniform1f(u.uFar, F.far); gl.uniform1f(u.uTick, (F.tick || 0) % 216000); gl.uniform1f(u.uFogD, F.fogD ?? 1e9);
    if (u.uEye) gl.uniform3fv(u.uEye, F.eye); if (u.uSunDir) gl.uniform3fv(u.uSunDir, F.sunDir); if (u.uLights && F.lights) gl.uniform4fv(u.uLights, F.lights); if (u.uLightK && F.lightK) gl.uniform1fv(u.uLightK, F.lightK);
    if (u.uMoonAt) { const m = moonAt(F.orb ? { ...F, sunDir: F.orb } : F, R.w, R.h); gl.uniform4f(u.uMoonAt, m ? m.x : 0, m ? m.y : 0, m ? m.kx : 0, m ? m.ky : 0); gl.uniform1f(u.uMoonPhase, F.moonPhase ?? 0); gl.uniform1f(u.uMoonCut, F.moonCut ?? 0); gl.uniform1f(u.uMoonInk, F.moonInk ?? 0.4); }
    if (u.uRim) gl.uniform4fv(u.uRim, F.rim || OFF); gl.uniform1f(u.uRimR, F.rim ? F.rimR : 0); gl.uniform1f(u.uFireZ, F.fireZ); K.now(u, F);
  };
  const put = (u, n, v) => { const l = u[n]; if (!l) return; if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); };
  K.run = (name, to, F, pics = {}, nums = {}) => {
    const p = K.prog(name), u = p.u; let k = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : R.w, to ? to.h : R.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(p.p); K.feed(u, F);
    for (const [n, b] of Object.entries(pics)) if (u[n]) { gl.activeTexture(gl.TEXTURE0 + UNITS[k]); gl.bindTexture(gl.TEXTURE_2D, b.t || b); gl.uniform1i(u[n], UNITS[k++]); }
    for (const [n, v] of Object.entries(nums)) put(u, n, v); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // размыть буфер a: second — второй такой же, r — шаг в точках буфера, out — куда (можно в него же)
  K.blur = (F, a, second, r = 1, out = a) => { K.run('blur', second, F, { uFrom: a }, { uStep: [r / a.w, 0] }); K.run('blur', out, F, { uFrom: second }, { uStep: [0, r / a.h] }); return out; };
  // последний проход рисовки — сразу на лист; пока идёт шов, веки, сбой или дрожит воздух — в картину, а на лист её кладёт ткань шва
  K.seamy = F => !!((F.seam && (F.seam[0] > 0.001 || F.seam[2] > 0.001)) || (F.wake && (F.wake[0] > 0.001 || F.wake[1] > 1.5 || F.wake[2] > 1.5)) || F.glitch > 0.01 || F.heat > 0);
  const noonOf = F => (F.event ? F.event.flow ?? F.event.noon : 0);                          // красный полдень — ровным ходом: вещество сходит один раз, а не на каждый удар
  // ткань рвётся: 1 — вещества поверх неё нет (лист повёрнут, веки, сбой), 0 — лист цел; между ними — сколько распущено: вещество распускается с тканью и с ней же собирается
  K.torn = F => ((F.seam && F.seam[2] > 0.001) || (F.wake && (F.wake[0] > 0.001 || F.wake[1] > 1.5 || F.wake[2] > 1.5)) || F.glitch > 0.01 || (F.event && (F.event.neg > 0.5 || noonOf(F) > 0.3)) ? 1 : noonOf(F) > 0 ? noonOf(F) / 0.3 : F.seam ? Math.min(1, F.seam[0] * 1.15) : 0);
  K.sheet = F => (K.seamy(F) ? K.buf('pic', R.w, R.h, { linear: false }) : null);
  // напечатано: поверх — живое и память прежней рукой, потом — ткань шва
  K.done = (F, to) => {
    hand(F, to ? to.f : null, pageOf(L, F)); if (!to) return;
    const a = F.heat > 0 ? heatAmp(F.heat, isCalm()) : 0, q = a ? fireSide(F.rim, F.rimR) : [0, 0, 0];
    K.run('seam', null, F, { uPic: to }, { uSeam: F.seam || OFF, uWake: F.wake || AWAKE, uHeat: [a, q[0], q[1], q[2]], uGlitch: F.glitch || 0, uGClock: F.gclock || 0 });
  };
  K.warm = function* () { for (const name of Object.keys(passes)) if (!progs.has(name)) { K.prog(name); yield name; } };
  K.sleep = () => { for (const b of bufs.values()) free(b); bufs.clear(); };
  K.drop = () => { K.sleep(); for (const p of progs.values()) gl.deleteProgram(p.p); progs.clear(); };
  return K;
}
