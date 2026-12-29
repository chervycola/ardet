// ═══════════════════════════════════════
// РИСОВКИ «ЗА ОГНЁМ» · СЪЁМКА (мир — точки, снятые собственным взглядом) и ПЕЧАТЬ СЛОЯМИ (мир печатают заново из песка под ногами)
// ═══════════════════════════════════════
import { BLUR, DOWN } from './look_kit.js';
const SCAN = `
uniform float uEvery, uShot;
void main() { vec2 c = floor(gl_FragCoord.xy); ivec2 p = inFrame(ivec2((c + vec2(h12(c + uShot * 7.0), h12(c.yx + uShot * 13.0 + 5.0))) * uEvery)); float d = depthAt(p); vec4 s = texelFetch(uScene, p, 0);
  uint q = uint(clamp(d, 0.0, 1.0) * 16777215.0); bool warm = warmInk(s);
  o = vec4(vec3(uvec3(q >> 16u, q >> 8u, q) & 255u) / 255.0, warm ? (s.g > 0.7 ? 1.0 : 0.99) : 0.9 * s.r); }
`;
const CLOUD_VS = `
precision highp float; precision highp int; precision highp sampler2DArray;
uniform sampler2DArray uScan; uniform mat4 uVP; uniform mat3 uR[8]; uniform vec4 uE[8]; uniform ivec2 uSize; uniform vec2 uTan; uniform float uNear, uFar, uPx;   // uE: откуда смотрел и сколько секунд назад
flat out float vInk; flat out float vTone;
float h12(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main() {
  int k = gl_InstanceID; ivec2 c = ivec2(gl_VertexID % uSize.x, gl_VertexID / uSize.x); vec4 t = texelFetch(uScan, ivec3(c, k), 0);
  uvec3 b = uvec3(t.rgb * 255.0 + 0.5); float d = float((b.r << 16u) | (b.g << 8u) | b.b) / 16777215.0, z = uNear * uFar / (uFar - d * (uFar - uNear)), h = h12(vec2(c) + float(k) * 7.0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vInk = 0.0; vTone = 0.0;
  if (d >= 0.99999 || z > 4000.0) return;                                                        // неба в съёмке нет
  vec2 j = vec2(h12(vec2(c) + float(k) * 7.0), h12(vec2(c.yx) + float(k) * 13.0 + 5.0));                    // точки снимка — вразброс, а не решёткой
  vec3 w = uE[k].xyz + uR[k] * vec3(((vec2(c) + j) / vec2(uSize) * 2.0 - 1.0) * uTan, 1.0) * z;
  float a = max(0.0, uE[k].w - 6.0 - 26.0 * h), floorY = uE[k].y - 21.0; w.y = max(min(w.y, floorY), w.y - 9.0 * a * a);   // забыл — осыпалось: песок здесь и есть крошка изображений
  gl_Position = uVP * vec4(w, 1.0); gl_PointSize = clamp(uPx * 0.42 / gl_Position.w, 1.0, 3.0);
  vInk = t.a > 0.995 ? 3.0 : t.a > 0.95 ? 2.0 : 1.0; vTone = t.a / 0.9;
}
`;
const CLOUD_FS = `
precision highp float; flat in float vInk; flat in float vTone; out vec4 o;
void main() { vec3 B = vec3(217.0, 207.0, 184.0) / 255.0, A = vec3(138.0, 141.0, 143.0) / 255.0; o = vec4(vInk > 2.5 ? vec3(194.0, 59.0, 43.0) / 255.0 : vInk > 1.5 ? vec3(226.0, 138.0, 58.0) / 255.0 : vTone > 0.45 ? B : vTone > 0.12 ? A : A * 0.55, 1.0); }
`;
const INK = `
uniform vec4 uJob;                                                                                            // сопло: высота вблизи, прибавка на единицу дали, пол, толщина слоя
float hex(vec2 p, float w) { p = abs(p); vec2 s = vec2(1.0, 1.7320508), a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return smoothstep(w, 0.0, 0.5 - max(dot(g, normalize(s)), g.x)); }
vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  if (obj < -1.5) return o0;                                                                                                       // песок — растром, как был
  float far = distance(vW.xz, uEyeB.xz), top = uJob.z + uJob.x + uJob.y * max(far - 40.0, 0.0) + 0.8 * sin(vW.x * 0.07 + vW.z * 0.05), left = top - vW.y, H = uJob.w;
  float f = fwidth(vW.y), step1 = H * exp2(max(0.0, ceil(log2(max(f, 1e-5) * 3.0 / H))));                                          // слой не тоньше трёх точек: вдали валики толще
  if (left < 0.0) discard;
  vec3 v = normalize(vW - uEyeB);
  if (dot(n, v) > 0.0) {                                                                                                           // видно изнанку — значит, смотрим в срез: на его месте соты
    float t = (top - uEyeB.y) / min(vW.y - uEyeB.y, -1e-3); vec3 P = uEyeB + (vW - uEyeB) * t;
    if (uEyeB.y <= top || t < 0.0 || t > 1.0) return vec4(0.02, 0.0, o0.b, 1.0);
    return vec4(0.16 + 0.70 * hex(P.xz / 5.0, 0.09 + fwidth(P.x) * 0.12), 0.0, 252.0 / 255.0, 1.0);
  }
  if (left < max(step1 * 0.9, 1.3 * f)) return vec4(0.9, 0.6, o0.b, 0.0);                                                         // валик, что кладут сейчас, — свечой
  if (left < max(step1 * 1.8, 2.6 * f)) return vec4(0.6, 0.8, o0.b, 0.0);                                                         // прошлый остывает
  float q = fract(vW.y / step1) - 0.5, wall = 1.0 - smoothstep(0.7, 0.95, abs(n.y)); vec3 m = normalize(n + vec3(0.0, 1.9 * q * wall, 0.0));
  float key = 0.34 + 0.40 * max(dot(m, normalize(vec3(-0.5, 0.75, 0.45))), 0.0) + 0.24 * max(m.y, 0.0), seam = step(0.985, bqh(vec2(floor(vW.y / step1), floor(dot(vW.xz, vec2(0.7, 0.7)) / 3.0))));   // оплывы
  return vec4(clamp(key * (0.55 + 0.45 * l) * (1.0 - 0.55 * smoothstep(0.30, 0.5, abs(q)) * wall) + 0.12 * seam, 0.0, 1.0), 13.0 / 255.0, o0.b, 1.0);
}
`;
const PRINT = `
uniform sampler2D uGlow;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec2 q = gl_FragCoord.xy / uRes; vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p), z = linZ(d), th = nz(p); vec3 g = texture(uGlow, q).rgb, col = NIGHT;
  if (d < 1.0 && byHand(s)) { o = vec4(NIGHT, 1.0); return; }
  if (d < 1.0) {
    float fog = exp(-z / uFogD);
    if (warmInk(s)) col = s.g > 0.7 ? CINN : CANDLE;
    else if (int(s.g * 255.0 + 0.5) == 13) col = mix(NIGHT, mix(ASH, BONE, 0.55), s.r * fog);                                     // пруток один на весь мир: гладкий тон слоями
    else if (s.b > 0.98) col = mix(NIGHT, BONE, s.r * fog);
    else col = s.r * fog > th ? BONE : NIGHT;                                                                                      // песок — растром
  }
  if (d >= 1.0) { int m = skyInk(p, normalize(rayOf(gl_FragCoord.xy))); if (m > 0) { o = vec4(m == 2 ? CINN : m == 3 ? BONE : CANDLE, 1.0); return; } }
  float v = g.g + g.b; if (!(warmInk(s) && d < 1.0)) col = mix(col, mix(CINN, CANDLE, 0.4), v > 0.42 ? 0.34 : v > 0.2 ? 0.18 : v > 0.09 ? 0.08 : 0.0);
  o = vec4(col, 1.0);
}
`;
const HOT = `
void main() { vec4 s = texelFetch(uScene, ivec2(gl_FragCoord.xy), 0); bool w = warmInk(s); o = vec4(0.0, w && s.g > 0.7 ? 1.0 : 0.0, w && s.g < 0.7 ? 1.0 : 0.0, 1.0); }
`;

export const LAYERS = { key: 'layers', page: 0, smooth: false, ink: INK, passes: { hot: HOT, down: DOWN, blur: BLUR, print: PRINT },
  make: K => { let top = 6, at = 0; return {
    scene(gl, u, F) { gl.uniform4f(u.uJob, top, 0.42, F.eye[1] - 21, 1.1); },
    print(F) {
      const w = K.R.w, h = K.R.h, q = [Math.ceil(w / 4), Math.ceil(h / 4)], t = (F.tick || 0) / 60, dt = Math.max(0, Math.min(0.1, t - at)), now = F.now; at = t; if (!now.calm) top = Math.max(3, Math.min(400, top + dt * (now.still > 1.2 ? 4 : now.go > 0.3 ? -3 : 0)));   // стоишь — сопло кладёт слой за слоем; идёшь — ближнее не допечатано
      const l = K.buf('line', w, h), a = K.buf('a', ...q), b = K.buf('b', ...q); K.run('hot', l, F); K.run('down', a, F, { uFrom: l }, { uTexel: [1 / w, 1 / h], uGain: 2.6 }); K.blur(F, a, b, 1); const to = K.sheet(F); K.run('print', to, F, { uGlow: a }); K.done(F, to);
    } }; } };

// съёмка: снимок взгляда — слой; рисуем только снимки. Чего не видел — того нет, забытое осыпается
export const SCAN_LOOK = { key: 'scan', page: 0, smooth: false, passes: { scan: SCAN, cloud: { vs: CLOUD_VS, fs: CLOUD_FS } },
  make: K => { const gl = K.gl, N = 8, E = 3; let arr = null, to = null, rb = null, W = 0, H = 0, k = 0, seen = [];
    const open = (w, h) => { W = Math.floor(w / E); H = Math.floor(h / E); arr = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, W, H, N); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, q, gl.NEAREST);
      to = gl.createFramebuffer(); rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); seen = []; k = 0; };
    return {
      print(F) {
        const w = K.R.w, h = K.R.h, t = (F.tick || 0) / 60, L = seen[(k + N - 1) % N]; if (!arr || W !== Math.floor(w / E) || H !== Math.floor(h / E)) open(w, h);
        const far = L ? Math.hypot(F.eye[0] - L.e[0], F.eye[2] - L.e[2]) : 1e9, turn = L ? F.fwd[0] * L.f[0] + F.fwd[1] * L.f[1] + F.fwd[2] * L.f[2] : -1;
        if (!L || (t - L.t > 0.7 && (far > 14 || turn < 0.97)) || t - L.t > 5) {                          // взгляд ушёл или мы отошли — новый снимок; не чаще раза в 0,7 с
          gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, arr, 0, k); K.run('scan', { f: to, w: W, h: H }, F, {}, { uEvery: E, uShot: k }); seen[k] = { e: [...F.eye], f: [...F.fwd], r: [...F.right, ...F.up, ...F.fwd], t }; k = (k + 1) % N;
        }
        const pic = K.buf('pic', w, h, { linear: false }), p = K.prog('cloud'), u = p.u, on = seen.filter(Boolean), M = new Float32Array(72), Q = new Float32Array(32);
        on.forEach((s, i) => { M.set(s.r, i * 9); Q.set([...s.e, t - s.t], i * 4); });
        gl.bindFramebuffer(gl.FRAMEBUFFER, pic.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.viewport(0, 0, w, h); gl.clearColor(13 / 255, 11 / 255, 10 / 255, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
        gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr); gl.uniform1i(u.uScan, 15); gl.uniformMatrix4fv(u.uVP, false, F.VP); gl.uniformMatrix3fv(u.uR, false, M); gl.uniform4fv(u.uE, Q); gl.uniform2i(u.uSize, W, H); gl.uniform2f(u.uTan, F.tanX, F.tanY); gl.uniform1f(u.uNear, F.near); gl.uniform1f(u.uFar, F.far); gl.uniform1f(u.uPx, h / 2 / F.tanY);
        gl.bindVertexArray(null); gl.drawArraysInstanced(gl.POINTS, 0, W * H, on.length); gl.disable(gl.DEPTH_TEST); K.done(F, pic);
      },
      drop() { if (arr) { gl.deleteTexture(arr); gl.deleteFramebuffer(to); gl.deleteRenderbuffer(rb); arr = null; } },
    }; } };
