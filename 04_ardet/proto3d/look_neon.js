// ═══════════════════════════════════════
// РИСОВКА КОЛЬЦА 8 · ТРУБКА — вещи нет, есть её вывеска: контур — стеклянная трубка с газом, тени нет — вместо неё отражение в мокром асфальте.
// Идёшь — горит почти всё; встал — видно, сколько отрезков мертво. Почти всё, что зовут неоном, — аргон с парами ртути: им и нарисовано; настоящий неон — киноварь, одна вещь на кадр.
// ═══════════════════════════════════════
import { BLUR, DOWN } from './look_kit.js';
const INK = `
// ток пропадает раньше, чем подходит пламя: отрезки гаснут по одному. В a — насколько горит
vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  float on = uBurn > 0.5 ? smoothstep(20.0, 90.0, vBurn.x - uFront + 70.0 * (bqh(floor((vW.xz + uWorld) / 26.0) + floor(vW.y / 26.0) * 7.0) - 0.5)) : 1.0;
  if (o0.a > 0.5) o0.a = 0.51 + 0.49 * on; return o0;
}
`;
const LINE = `
uniform float uLit, uDead, uSec;                      // разгорелось 0…1 (идёт странник — 1); доля мёртвых, когда стоишь; часы, с
const float SECT = 26.0;                              // отрезок трубки: 26 единиц — под два метра, как режут на самом деле
// отрезок: 0 — мёртв, 1 — горит. Идёшь — горит почти всё, встал — видно, сколько мёртвых. Мигают три отрезка из ста: смена —
// 1,3 в секунду и длится треть её, вспышек (туда и обратно) выходит не больше 0,65 в секунду; в «меньше движения» не мигает ни один
float tube(vec3 w) {
  float h = h13(floor(w / SECT + 0.37) + 3.1), dead = uDead * (1.0 - 0.75 * uLit), on = smoothstep(dead - 0.02, dead + 0.02, h);
  if (h > 0.97 && uCalm < 0.5) { float b = uSec * 1.3 + h * 977.0, i = floor(b), s = h * 531.0; on *= mix(0.2, 1.0, mix(step(0.35, h12(vec2(i - 1.0, s))), step(0.35, h12(vec2(i, s))), smoothstep(0.0, 0.33, b - i))); }
  return on;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p);
  o = vec4(0.0); if (d >= 1.0 || byHand(s)) return;                                                               // живое не вывеска: не светит и не обведено
  if (warmInk(s)) { o = s.g > 0.7 ? vec4(0.0, 1.0, 0.0, 1.0) : vec4(0.0, 0.0, 1.0, 1.0); return; }                       // живое тепло — сплошь
  if (s.g > 0.3 && s.b > 0.002) { o = vec4(s.g > 0.43 ? 1.0 : 0.6, 0.0, 0.0, 1.0); return; }                              // фары, экраны, белые буквы — тоже светят
  float z = linZ(d), tol = 0.055 * (1.0 - d) + 2e-7, jump = 0.0, big = max(2.5, z * 0.02), k = 0.0;                // мелкий рельеф издали не обводим
  const ivec2 N[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  for (int i = 0; i < 4; i++) { float dn = depthAt(p + N[i]), dp = depthAt(p - N[i]); if (dn - (2.0 * d - dp) > tol && dn - d > tol && depthAt(p + N[i] * 2) - d > tol) jump = max(jump, dn >= 1.0 ? 1e5 : linZ(dn) - z); }   // дыра в одну точку (проявившаяся показуха) — не край
  if (jump > big) k = s.b < 0.002 && normalAt(p, d).y > 0.8 ? 0.16 : 1.0;                                          // гребень земли — не вещь: едва
  else if (z < 420.0 && s.a > 0.5) for (int i = 0; i < 4; i += 2) { vec4 n = texelFetch(uScene, inFrame(p + N[i]), 0); if (abs(n.b - s.b) > 0.002 && n.a > 0.5 && !byHand(n)) k = 0.34; }
  if (k > 0.0) { k *= clamp((s.a - 0.51) / 0.49, 0.0, 1.0) * tube(uEyeW + rayOf(vec2(p) + 0.5) * z) * exp(-z / 2600.0); o = vec4(k, 0.0, 0.0, k > 0.02 ? 1.0 : 0.3); }   // мёртвая — стекло: видна, не светит
}
`;
const WET = `
uniform sampler2D uGlow;
void main() {
  ivec2 p = inFrame(ivec2(gl_FragCoord.xy * 4.0)); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p); o = vec4(0.0);
  if (d >= 1.0 || s.b > 0.002 || s.g > 0.5 || byHand(s) || normalAt(p, d).y < 0.8) return;
  vec3 r = rayOf(vec2(p) + 0.5), P = r * linZ(d), R = vec3(r.x, -r.y, r.z), c = vec3(0.0); float w = 0.0, t = 3.0 * (0.8 + 0.5 * nz(ivec2(gl_FragCoord.xy)));   // P — от глаза; начало шага — вразбежку
  vec2 g0 = floor(uEyeW.xz + P.xz); R.xz += (vec2(h12(g0), h12(g0.yx + 9.0)) - 0.5) * 0.02 * length(R);                 // рябь асфальта стоит на мире
  for (int i = 0; i < 13; i++) {
    vec3 Q = (P + R * t) * uCamRot; vec2 q = Q.xy / (Q.z * uTan) * 0.5 + 0.5; if (Q.z < 1.0 || q.y > 1.0 || q.x < 0.0 || q.x > 1.0) break;   // вектор × матрица — в оси глаза
    float g = linZ(texture(uDepth, q).r), m = smoothstep(0.34, 0.0, abs(Q.z - g) / Q.z); c += texture(uGlow, q).rgb * m; w += m; t *= 1.5;
  }
  o = vec4(c / max(w, 1.0) * (0.35 + 0.9 * pow(1.0 - clamp(-normalize(r).y, 0.0, 1.0), 3.0)), 1.0);                     // к горизонту лужа зеркальней
}
`;
const PRINT = `
uniform sampler2D uLine, uGlow, uWide, uWet;
const vec3 ARGON = vec3(104.0, 168.0, 208.0) / 255.0;                                                                    // чужая краска кольца: аргон с парами ртути
vec3 steps(vec3 col, vec3 ink, float v) { return mix(col, ink, v > 0.5 ? 0.62 : v > 0.24 ? 0.34 : v > 0.1 ? 0.15 : 0.0); }  // ореол тепла — тремя сплошными ступенями: тепло не растрируется
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec2 q = gl_FragCoord.xy / uRes; vec4 s = texelFetch(uScene, p, 0), L = texelFetch(uLine, p, 0); float d = depthAt(p), z = linZ(d), th = nz(p); bool sky = d >= 1.0;
  if (byHand(s) && !sky) { o = vec4(NIGHT, 1.0); return; }
  if (L.a < 0.9) { const ivec2 N[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));                      // у ног трубка в три точки, дальше — в одну
    for (int i = 0; i < 4; i++) { ivec2 n = inFrame(p + N[i]); vec4 m = texelFetch(uLine, n, 0); if (m.a > 0.9 && m.r > 0.5 && linZ(depthAt(n)) < 170.0) L = vec4(m.r * 0.8, 0.0, 0.0, 1.0); } }
  vec3 g = texture(uGlow, q).rgb * 1.2 + texture(uWide, q).rgb * 0.8, w = texture(uWet, q).rgb * 1.5;
  float body = sky ? 0.0 : s.r * exp(-z / uFogD), cold = g.r * (sky ? 0.5 : 0.7 + 0.9 * body) + w.r;
  vec3 col = NIGHT + ASH * body * mix(0.52, 0.10, uNightK);
  if (!sky && s.b < 0.002 && s.g > 0.3 && s.g < 0.5) col = max(col, ASH * 0.55 * exp(-z / uFogD));                         // кромка ночной дороги — разметкой
  col += ARGON * floor(cold * 5.0 + th) / 5.0 * 0.62;                                                                    // холодный ореол и блик — растром, пять ступеней синим шумом
  col = steps(steps(col, CANDLE, g.b + w.b), CINN, g.g + w.g);
  if (L.g > 0.5) col = CINN; else if (L.b > 0.5) col = CANDLE;
  else if (L.a > 0.9) col = mix(col, mix(ARGON, BONE, 0.35 + 0.5 * L.r), clamp(0.25 + L.r, 0.0, 1.0));                     // сердцевина трубки — почти кость
  else if (L.a > 0.2) col = max(col, ASH * 0.42);
  if (sky) { int m = skyInk(p, normalize(rayOf(vec2(p) + 0.5))); if (m > 0) col = m == 2 ? CINN : m == 3 ? BONE : CANDLE; }    // луна, солнце и огонь края — в каждой рисовке
  o = vec4(col, 1.0);
}
`;
export default {
  key: 'neon', page: 0, smooth: false, ink: INK, passes: { line: LINE, down: DOWN, blur: BLUR, wet: WET, print: PRINT },
  make: K => { let lit = 1, at = null; return {
    print(F) {
      const w = K.R.w, h = K.R.h, q = [Math.ceil(w / 4), Math.ceil(h / 4)], t = (F.tick || 0) / 60, dt = at === null ? 0 : Math.max(0, Math.min(0.1, t - at)), go = F.now.go > 0.05 ? 1 : 0; at = t;
      lit += (go - lit) * Math.min(1, dt / (go > lit ? 0.5 : 1.6));                                       // разгорается за полсекунды, гаснет за полторы
      const line = K.buf('line', w, h), a = K.buf('a', ...q), b = K.buf('b', ...q), c = K.buf('c', ...q), wet = K.buf('wet', ...q);
      K.run('line', line, F, {}, { uLit: lit, uDead: 0.45, uSec: t % 3600 }); K.run('down', a, F, { uFrom: line }, { uTexel: [1 / w, 1 / h], uGain: 3.4 });
      K.blur(F, a, b, 1); K.blur(F, a, b, 2.6, c);                                                     // ближний ореол и дальний
      K.run('wet', b, F, { uGlow: a }); K.run('blur', wet, F, { uFrom: b }, { uStep: [0, 1 / q[1]] });
      const to = K.sheet(F); K.run('print', to, F, { uLine: line, uGlow: a, uWide: c, uWet: wet }); K.done(F, to);
    } }; },
};
