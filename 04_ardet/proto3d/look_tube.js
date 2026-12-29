// ═══════════════════════════════════════
// РИСОВКА КОЛЬЦА 8, второй вариант · ВЫЖЖЕННАЯ ТРУБКА — мир идёт через передающую камеру: строки, двойник, хвост за ярким; задержал взгляд на огне — дыра остаётся на стекле.
// Аполлон-12, 19 ноября 1969: камеру на секунды повернули к Солнцу — верх мишени выгорел насовсем.
// ═══════════════════════════════════════
const TARGET = `
uniform sampler2D uPrev; uniform float uKeep, uBurnIn, uHeal;     // след за кадр; прибавка ожога за кадр; доля точек, что заживают на единицу за кадр
void main() {
  ivec2 p = inFrame(ivec2(gl_FragCoord.xy * 2.0)); vec4 s = texelFetch(uScene, p, 0), a = texelFetch(uPrev, ivec2(gl_FragCoord.xy), 0); float d = depthAt(p);
  bool hot = d < 1.0 && warmInk(s); float v = hot ? 1.0 : d >= 1.0 ? 0.0 : s.g > 0.3 ? 0.8 : s.g > 0.1 ? 0.0 : s.r * 0.75;
  float heal = h12(gl_FragCoord.xy + fract(uTick * 0.137) * 97.0) < uHeal ? 1.0 / 255.0 : 0.0;                                  // байта на минуты не хватает: заживает не каждая точка, а по жребию
  o = vec4(max(v, a.r * uKeep - 1.0 / 255.0), clamp(a.g + (hot ? uBurnIn : 0.0) - heal, 0.0, 1.0), hot ? 1.0 : 0.0, 1.0);
}
`;
const SCREEN = `
uniform sampler2D uTube; uniform float uGhost;
void main() {
  vec2 q = gl_FragCoord.xy / uRes, px = 1.0 / uRes; vec4 a = texture(uTube, q); ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p);
  float v = a.r * 0.55 + (d < 1.0 && s.g < 0.1 ? s.r * 0.45 : 0.0); v += uGhost * texture(uTube, q - vec2(11.0 * px.x, 0.0)).r + 0.10 * texture(uTube, q - vec2(19.0 * px.x, 0.0)).r;   // двойник справа: волна отразилась от дома и пришла позже
  float e = 0.0; if (d < 1.0) for (int i = 0; i < 2; i++) { ivec2 n = i == 0 ? ivec2(1, 0) : ivec2(0, 1); float dn = depthAt(p + n), dp = depthAt(p - n); if (abs(dn + dp - 2.0 * d) > 0.05 * (1.0 - d) + 2e-7) e = 1.0; }
  v = max(v, e * 0.72); float hum = 0.04 * sin(q.y * 9.0 - uTick * 0.02 * (1.0 - uCalm));                                                        // медленная тёмная полоса — фон сети
  v = clamp(v * 1.15 + hum + (nz(ivec2(p.x >> 1, p.y) + (uCalm > 0.5 ? ivec2(0) : ivec2(int(uTick) * 17, int(uTick) * 31))) - 0.5) * 0.14, 0.0, 1.0);      // снег — вытянут по строке
  float line = mod(gl_FragCoord.y, 3.0) < 2.0 ? 1.0 : 0.30 + 0.5 * v; vec3 col = mix(NIGHT, BONE, smoothstep(0.03, 0.95, v) * line);   // луч толще там, где ярче: светлое смыкает строки
  if (a.b > 0.5 && warmInk(s) && d < 1.0) col = s.g > 0.7 ? CINN : CANDLE;
  if (d >= 1.0) { int m = skyInk(p, normalize(rayOf(gl_FragCoord.xy))); if (m > 0) col = m == 2 ? CINN : m == 3 ? BONE : CANDLE; }
  float b = texture(uTube, q).g; if (b > 0.55) col = NIGHT; else if (b > 0.30) col = mix(col, BONE, 0.9);                          // выжжено: чёрная дыра со светлым краем — и так, пока не заживёт
  o = vec4(col, 1.0);
}
`;

export default { key: 'tube', page: 0, smooth: false, passes: { target: TARGET, screen: SCREEN },
  make: K => { let odd = 0, at = 0; return { print(F) {
    const w = K.R.w, h = K.R.h, q = [w >> 1, h >> 1], t = (F.tick || 0) / 60, dt = Math.max(1 / 240, Math.min(0.1, t - at)), n = dt * 60; at = t; odd ^= 1;
    const now = K.buf('t' + odd, ...q), was = K.buf('t' + (odd ^ 1), ...q);                              // две мишени по очереди: прошлый кадр — в другой
    K.run('target', now, F, { uPrev: was }, { uKeep: Math.pow(0.86, n), uBurnIn: 0.008 * n, uHeal: 0.02 * n });   // след за кадр, ожог, заживление — от времени, а не от частоты кадров
    const to = K.sheet(F); K.run('screen', to, F, { uTube: now }, { uGhost: 0.22 }); K.done(F, to);
  } }; } };
