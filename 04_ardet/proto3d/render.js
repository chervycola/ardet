// ═══════════════════════════════════════
// РИСОВАЛЬЩИК ПРОБЫ — WebGL2, без чужих библиотек. Кадр в три прохода:
//   1) тени — глубина от светила (солнце или луна из world/sky.js);
//   2) сцена — в малый кадр (≈640×360): яркость, «сплошная краска» (линия, тепло, киноварь), глубина;
//   3) оттиск — яркость сравнивается с порогом растра: выходит НОЧЬ или КОСТЬ; тепло (СВЕЧА)
//      и КИНОВАРЬ идут сплошным пятном («тепло не растрируется»); по скачкам глубины — контур.
// Растр двух видов: по экрану (стоит на стекле, мир под ним плывёт) и по направлению взгляда
// (узор натянут на сферу вокруг глаза: при повороте головы едет вместе с миром).
// ═══════════════════════════════════════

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
  sum += texture(uShadow, vec3(s.xy + vec2(-0.5, -0.5) * e, s.z));
  sum += texture(uShadow, vec3(s.xy + vec2(0.5, -0.5) * e, s.z));
  sum += texture(uShadow, vec3(s.xy + vec2(-0.5, 0.5) * e, s.z));
  sum += texture(uShadow, vec3(s.xy + vec2(0.5, 0.5) * e, s.z));
  vec2 b = min(s.xy, 1.0 - s.xy);
  float fade = clamp(min(b.x, b.y) * 14.0, 0.0, 1.0);
  return mix(1.0, sum * 0.25, fade);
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
`;

// краска рисунка → яркость и «сплошная краска»: 0.75 — СВЕЧА, 1.0 — КИНОВАРЬ
const TONE_GLSL = `
void spriteTone(vec3 c, out float lum, out float code) {
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float sat = mx > 0.001 ? (mx - mn) / mx : 0.0;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  code = 0.0;
  if (c.r > 0.66 && sat > 0.52 && c.g > 0.34 && c.g < 0.72 && c.b < 0.42) code = 0.75;
  else if (c.r > 0.5 && sat > 0.6 && c.g < 0.36 && c.b < 0.34) code = 1.0;
  lum = clamp(pow(l, 0.8) * 1.25, 0.0, 1.0);
}
`;

const TERRAIN_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
uniform mat4 uVP;
uniform vec4 uToneRect;
out vec3 vW; out vec3 vN; out vec2 vUV;
void main() {
  vW = aPos; vN = aNrm;
  vUV = (aPos.xz - uToneRect.xy) * uToneRect.zw;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

const TERRAIN_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUV;
layout(location=0) out vec4 o;
uniform sampler2D uTone, uDecal;
uniform highp sampler2D uHeight;
uniform vec2 uHN;
uniform float uHasDecal, uHasHeight, uNight, uStep, uLines;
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
void main() {
  float tone = texture(uTone, vUV).r;
  vec3 n = normalize(vN);
  float ndl = max(dot(n, uSunDir), 0.0);
  float sh = shadowAt(vW + n * 0.8);
  float direct = sunOn(ndl) * sh;
  float code = 0.0;
  if (uHasDecal > 0.5) {
    vec4 dc = texture(uDecal, vUV);
    if (dc.a > 0.5) { float dl; spriteTone(dc.rgb / dc.a, dl, code); tone = dl; }
  }
  float lum = curve(tone * (uAmb + uSun * direct + pointLights(vW)));
  // горизонтали — как в земле штрихом (render/etch.js): по тёмному — костью («костяная штриховка
  // по чёрному»), по полутени — тёмные; освещённое — чистая земля. Гуще, чем через точку, — не линией, а тоном
  if (code < 0.1 && uLines > 0.5) {
    float hh = uHasHeight > 0.5 && vUV.x > 0.0 && vUV.x < 1.0 && vUV.y > 0.0 && vUV.y < 1.0 ? heightSmooth(vUV) : vW.y;
    float hs = hh / uStep, fw = fwidth(hs);
    float dist = abs(fract(hs + 0.5) - 0.5) / max(fw, 1e-6);
    if (lum < 0.42) {
      if (fw < 0.40) { if (dist < 0.5) code = 0.5; }
      else lum = mix(lum, 1.0, min(0.5, fw) * 0.5);
    } else if (lum < 0.8) {
      if (fw < 0.40) { if (dist < 0.5) code = 0.25; }
      else lum *= 1.0 - min(0.5, fw) * 0.6;
    }
  }
  o = vec4(lum, code, 0.0, 1.0);
}`;

const DEPTH_FS = `#version 300 es
precision highp float;
void main() {}`;

const CARD_VS = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aPosW;
layout(location=2) in vec4 aBox;
layout(location=3) in vec4 aUV;
uniform mat4 uVP;
uniform vec3 uCam;
uniform float uToLight;
${LIGHT_GLSL}
out vec2 vUV; out float vLight; out float vGlow;
void main() {
  vec3 base = aPosW.xyz;
  vec3 d = uToLight > 0.5 ? vec3(uSunDir.x, 0.0, uSunDir.z) : vec3(uCam.x - base.x, 0.0, uCam.z - base.z);
  d = normalize(d + vec3(1e-5, 0.0, 0.0));
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), d));
  vec3 w = base + right * (aCorner.x * aPosW.w) + vec3(0.0, aBox.y + aCorner.y * aBox.x, 0.0);
  vUV = vec2(mix(aUV.x, aUV.z, aCorner.x + 0.5), mix(aUV.w, aUV.y, aCorner.y));
  // свет — один на карточку: у опоры, чуть к светилу (карточка сама себя не затеняет)
  vec3 probe = base + vec3(0.0, min(aBox.x * 0.5, 14.0), 0.0) + uSunDir * (aPosW.w * 0.5 + 3.0);
  float wrap = 0.6 + 0.8 * max(dot(d, normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(1e-5, 0.0, 0.0))), 0.0);
  vLight = uAmb + uSun * wrap * shadowAt(probe) + pointLights(base + vec3(0.0, min(aBox.x * 0.5, 14.0), 0.0));
  vGlow = aBox.w;
  gl_Position = uVP * vec4(w, 1.0);
}`;

const CARD_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vLight; in float vGlow;
layout(location=0) out vec4 o;
uniform sampler2D uAtlas;
${TONE_GLSL}
void main() {
  vec4 t = texture(uAtlas, vUV);
  if (t.a < 0.4) discard;
  float lum, code;
  spriteTone(t.rgb / t.a, lum, code);
  o = vec4(smoothstep(0.10, 0.85, lum * vLight), code, 0.0, 1.0);
}`;

const CARD_DEPTH_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vLight; in float vGlow;
uniform sampler2D uAtlas;
void main() { if (texture(uAtlas, vUV).a < 0.4) discard; }`;

// объём из рисунка: рисунок выдавлен в толщину (как вещь из бумаги — в брусок)
const SOLID_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUV;
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec2 vUV;
void main() { vW = aPos; vN = aNrm; vUV = aUV; gl_Position = uVP * vec4(aPos, 1.0); }`;

const SOLID_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUV;
layout(location=0) out vec4 o;
uniform sampler2D uAtlas;
${LIGHT_GLSL}
${TONE_GLSL}
void main() {
  vec4 t = texture(uAtlas, vUV);
  if (t.a < 0.4) discard;
  float lum, code;
  spriteTone(t.rgb / t.a, lum, code);
  vec3 n = normalize(vN);
  float ndl = max(dot(n, uSunDir), 0.0);
  float l = uAmb + uSun * (0.2 + 1.2 * ndl) * shadowAt(vW + n * 1.2 + uSunDir * 0.6) + pointLights(vW);
  o = vec4(curve(lum * l), code, 0.0, 1.0);
}`;

const SOLID_DEPTH_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUV;
uniform sampler2D uAtlas;
void main() { if (texture(uAtlas, vUV).a < 0.4) discard; }`;

const POINT_VS = `#version 300 es
layout(location=0) in vec4 aPos;
uniform mat4 uVP;
uniform float uPx;
void main() {
  gl_Position = uVP * vec4(aPos.xyz, 1.0);
  gl_PointSize = clamp(uPx * aPos.w / max(gl_Position.w, 1.0), 1.0, 7.0);
}`;
const POINT_FS = `#version 300 es
precision highp float;
layout(location=0) out vec4 o;
void main() { o = vec4(1.0, 0.75, 0.0, 1.0); }`;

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
uniform float uNear, uFar, uPat, uNight, uHaze, uFogD, uFogLum, uDisc, uEdges, uStars, uFireZ;
uniform vec3 uSunDir;
uniform int uMode;
out vec4 o;
const vec3 NIGHT = vec3(13.0, 11.0, 10.0) / 255.0, BONE = vec3(217.0, 207.0, 184.0) / 255.0;
const vec3 CANDLE = vec3(226.0, 138.0, 58.0) / 255.0, CINN = vec3(194.0, 59.0, 43.0) / 255.0;

float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }

// узор на сфере вокруг глаза: шесть граней, развёртка равноугольная (точки узора почти равны)
vec3 dirQ(vec3 d) {
  vec3 a = abs(d); vec2 uv; float f;
  if (a.z >= a.x && a.z >= a.y) { uv = vec2(d.x, d.y) / a.z; f = d.z > 0.0 ? 0.0 : 1.0; }
  else if (a.x >= a.y) { uv = vec2(d.z, d.y) / a.x; f = d.x > 0.0 ? 2.0 : 3.0; }
  else { uv = vec2(d.x, d.z) / a.y; f = d.y > 0.0 ? 4.0 : 5.0; }
  uv = atan(uv) * 1.2732395;
  return vec3((uv * 0.5 + 0.5) * (2.0 * uPat) + f * vec2(17.0, 41.0), f);
}
float lumOf(vec4 s) { return s.g > 0.875 ? 0.6 : s.g > 0.625 ? 0.9 : s.g > 0.375 ? 1.0 : s.g > 0.125 ? 0.0 : s.r; }

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 mx = ivec2(uRes) - 1;
  vec4 s = texelFetch(uScene, p, 0);
  float d = texelFetch(uDepth, p, 0).r;
  vec2 ndc = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  vec3 dir = normalize(uCamRot * vec3(ndc.x * uTan.x, ndc.y * uTan.y, 1.0));
  vec3 q = dirQ(dir);
  float th = uMode == 0 ? texelFetch(uNoise, p & 63, 0).r : texelFetch(uNoise, ivec2(mod(floor(q.xy), 64.0)), 0).r;
  th = (th * 255.0 + 0.5) / 256.0;

  float lum = s.r, code = s.g;
  bool sky = d >= 1.0;
  if (sky) {
    code = 0.0;
    float el = dir.y;
    lum = uHaze * max(0.0, 1.0 - el * 9.0);
    lum *= lum;
    if (el < 0.0) lum = uFogLum;
    // звёзды: по одной точке в клетке узора, не каждая клетка
    vec2 cell = floor(q.xy / 9.0);
    float h = hash(cell + q.z * 57.0);
    vec2 sp = cell * 9.0 + floor(vec2(hash(cell + 3.7), hash(cell + 9.1)) * 9.0);
    if (el > 0.02 && h < uStars && floor(q.xy) == sp) code = 0.5;
    if (dot(dir, uSunDir) > uDisc) code = 0.5;
    // край диска горит: там, где небо встречает дальнюю землю, — нитка сплошного тепла
    float db = texelFetch(uDepth, clamp(p - ivec2(0, 1), ivec2(0), mx), 0).r;
    if (db < 1.0 && uNear * uFar / (uFar - db * (uFar - uNear)) > uFireZ) code = 0.75;
  } else if (code < 0.125) {
    float z = uNear * uFar / (uFar - d * (uFar - uNear));
    lum = mix(uFogLum, lum, exp(-z / uFogD));
  }

  // контур: скачок глубины, которого не объясняет наклон плоскости (глубина в буфере линейна по экрану)
  if (uEdges > 0.5 && !sky) {
    float tol = 0.055 * (1.0 - d) + 2e-7;
    ivec2 offs[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
    float far = -1.0;
    for (int i = 0; i < 4; i++) {
      ivec2 pn = clamp(p + offs[i], ivec2(0), mx), po = clamp(p - offs[i], ivec2(0), mx);
      float dn = texelFetch(uDepth, pn, 0).r, dop = texelFetch(uDepth, po, 0).r;
      if (dn - (2.0 * d - dop) > tol && dn - d > tol) { far = dn >= 1.0 ? 0.0 : lumOf(texelFetch(uScene, pn, 0)); }
    }
    if (far >= 0.0 && code < 0.625) code = far < 0.5 ? 0.5 : 0.25;
  }

  vec3 col;
  if (code > 0.875) col = CINN;
  else if (code > 0.625) col = CANDLE;
  else if (code > 0.375) col = BONE;
  else if (code > 0.125) col = NIGHT;
  else if (uMode == 2) col = mix(NIGHT, BONE, clamp(lum, 0.0, 1.0));
  else col = lum > th ? BONE : NIGHT;
  o = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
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

export const SHADOW_SIZE = 2048;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 недоступен');
  const P = {
    terrain: program(gl, TERRAIN_VS, TERRAIN_FS), terrainD: program(gl, TERRAIN_VS, DEPTH_FS),
    card: program(gl, CARD_VS, CARD_FS), cardD: program(gl, CARD_VS, CARD_DEPTH_FS),
    solid: program(gl, SOLID_VS, SOLID_FS), solidD: program(gl, SOLID_VS, SOLID_DEPTH_FS),
    point: program(gl, POINT_VS, POINT_FS), post: program(gl, POST_VS, POST_FS),
  };
  const R = { gl, P, levels: [], cards: null, solids: [], points: null, w: 0, h: 0 };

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
  R.updateTexture = (t, cv, x, y) => {
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  };
  R.noiseTexture = (bytes, n) => {
    const t = tex(7);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    params(gl.NEAREST, gl.NEAREST, gl.REPEAT);
    return t;
  };

  // ── буферы ──
  const vao = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); return v; };
  const buf = (data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
  R.heightTexture = (H, w, h) => {
    const t = tex(7);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, H);
    params(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    return t;
  };
  R.addLevel = (L, toneTex, decalTex, heightTex = null) => {
    const v = vao();
    buf(L.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(L.nrm); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    buf(L.idx, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    R.levels.push({ vao: v, n: L.idx.length, toneTex, decalTex, heightTex, hn: [L.nx, L.ny], rect: L.rect, shadow: L.shadow !== false });
  };
  const quad = new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]);
  R.setCards = (data, count, atlasTex) => {            // data: по 12 чисел на карточку
    const v = vao();
    buf(quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buf(data);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null);
    R.cards = { vao: v, count, atlasTex };
  };
  R.addSolid = (mesh, atlasTex) => {                    // mesh: pos, nrm, uv, idx
    const v = vao();
    buf(mesh.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(mesh.nrm); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    buf(mesh.uv); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    buf(mesh.idx, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    R.solids.push({ vao: v, n: mesh.idx.length, atlasTex, on: true });
    return R.solids[R.solids.length - 1];
  };
  R.setPoints = data => {                               // по 4 числа: x, y, z, величина
    const v = vao();
    buf(data); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    R.points = { vao: v, n: data.length / 4 };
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

  let sceneTex = null, depthTex = null;
  const sceneFbo = gl.createFramebuffer();
  R.resize = (w, h) => {
    if (w === R.w && h === R.h) return;
    R.w = w; R.h = h; canvas.width = w; canvas.height = h;
    if (sceneTex) { gl.deleteTexture(sceneTex); gl.deleteTexture(depthTex); }
    sceneTex = tex(4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
    depthTex = tex(5); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); params(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const setLight = (pr, F) => {
    const u = pr.u;
    gl.uniform3fv(u.uSunDir, F.sunDir); gl.uniform1f(u.uAmb, F.amb); gl.uniform1f(u.uSun, F.sun);
    gl.uniform1f(u.uShadowOn, F.shadows ? 1 : 0); gl.uniform1f(u.uShadowTexel, 1 / SHADOW_SIZE);
    gl.uniformMatrix4fv(u.uShadowMat, false, F.shadowMat);
    gl.uniform1i(u.uShadow, 2);
    gl.uniform4fv(u.uLights, F.lights); gl.uniform1fv(u.uLightK, F.lightK);
  };

  function drawScene(F, VP, depthOnly) {
    // земля
    const pt = depthOnly ? P.terrainD : P.terrain;
    gl.useProgram(pt.p);
    gl.uniformMatrix4fv(pt.u.uVP, false, VP);
    if (!depthOnly) {
      setLight(pt, F);
      gl.uniform1i(pt.u.uTone, 0); gl.uniform1i(pt.u.uDecal, 1); gl.uniform1i(pt.u.uHeight, 8);
      gl.uniform1f(pt.u.uNight, F.night ? 1 : 0); gl.uniform1f(pt.u.uStep, F.contourStep); gl.uniform1f(pt.u.uLines, F.lines ? 1 : 0);
    }
    for (const L of R.levels) {
      if (depthOnly && !L.shadow) continue;
      if (!depthOnly) {
        gl.uniform4fv(pt.u.uToneRect, L.rect);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.toneTex);
        gl.uniform1f(pt.u.uHasDecal, L.decalTex ? 1 : 0);
        if (L.decalTex) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L.decalTex); }
        gl.uniform1f(pt.u.uHasHeight, L.heightTex ? 1 : 0); gl.uniform2f(pt.u.uHN, L.hn[0], L.hn[1]);
        if (L.heightTex) { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, L.heightTex); }
      }
      gl.bindVertexArray(L.vao);
      gl.drawElements(gl.TRIANGLES, L.n, gl.UNSIGNED_INT, 0);
    }
    // объёмы из рисунков
    const ps = depthOnly ? P.solidD : P.solid;
    gl.useProgram(ps.p);
    gl.uniformMatrix4fv(ps.u.uVP, false, VP);
    gl.uniform1i(ps.u.uAtlas, 3);
    if (!depthOnly) setLight(ps, F);
    for (const S of R.solids) {
      if (!S.on) continue;
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, S.atlasTex);
      gl.bindVertexArray(S.vao);
      gl.drawElements(gl.TRIANGLES, S.n, gl.UNSIGNED_INT, 0);
    }
    // карточки
    if (R.cards && R.cards.count) {
      const pc = depthOnly ? P.cardD : P.card;
      gl.useProgram(pc.p);
      gl.uniformMatrix4fv(pc.u.uVP, false, VP);
      gl.uniform3fv(pc.u.uCam, F.eye);
      gl.uniform1f(pc.u.uToLight, depthOnly ? 1 : 0);
      gl.uniform1i(pc.u.uAtlas, 3);
      setLight(pc, depthOnly ? { ...F, shadows: false } : F);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.cards.atlasTex);
      gl.bindVertexArray(R.cards.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.cardCount ?? R.cards.count);
    }
  }

  // F: { eye, right, up, fwd, tanX, tanY, near, far, sunDir, amb, sun, night, shadows, shadowMat, shadowVP, lights, lightK, ... }
  R.frame = F => {
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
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
    const VP = M4.mul(proj, M4.view(F.right, F.up, F.fwd, F.eye));
    drawScene(F, VP, false);
    if (R.points && R.points.n) {
      gl.useProgram(P.point.p);
      gl.uniformMatrix4fv(P.point.u.uVP, false, VP);
      gl.uniform1f(P.point.u.uPx, (R.h / 2) / F.tanY);
      gl.bindVertexArray(R.points.vao);
      gl.drawArrays(gl.POINTS, 0, R.points.n);
    }
    // 3 · оттиск
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, R.w, R.h);
    gl.disable(gl.DEPTH_TEST);
    const pp = P.post;
    gl.useProgram(pp.p);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, depthTex);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, F.noiseTex);
    gl.uniform1i(pp.u.uScene, 4); gl.uniform1i(pp.u.uDepth, 5); gl.uniform1i(pp.u.uNoise, 6);
    gl.uniform2f(pp.u.uRes, R.w, R.h); gl.uniform2f(pp.u.uTan, F.tanX, F.tanY);
    gl.uniformMatrix3fv(pp.u.uCamRot, false, new Float32Array([...F.right, ...F.up, ...F.fwd]));
    gl.uniform1f(pp.u.uNear, F.near); gl.uniform1f(pp.u.uFar, F.far);
    gl.uniform1f(pp.u.uPat, (Math.PI / 4) * (R.h / 2) / F.tanY);
    gl.uniform1f(pp.u.uNight, F.night ? 1 : 0); gl.uniform1f(pp.u.uHaze, F.haze);
    gl.uniform1f(pp.u.uFogD, F.fogD); gl.uniform1f(pp.u.uFogLum, F.fogLum);
    gl.uniform1f(pp.u.uFireZ, F.fireZ); gl.uniform1f(pp.u.uDisc, F.disc); gl.uniform1f(pp.u.uEdges, F.edges ? 1 : 0); gl.uniform1f(pp.u.uStars, F.stars);
    gl.uniform3fv(pp.u.uSunDir, F.sunDir);
    gl.uniform1i(pp.u.uMode, F.mode);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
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
