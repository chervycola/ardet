// ═══════════════════════════════════════
// ВЕЩЕСТВО · СТАЛЬ (look_matter.js) — кольца 6–7 и опоры ЛЭП
//   Железо не красят — в него смотрятся: краску грани даёт отражение. Над горизонтом — светлая полоса неба, под ним — тёмная земля, между ними резкая черта; каждый лист стоит чуть по-своему,
//   и отражение ломается от листа к листу. Идёшь — оно плывёт. Рисунок постройки — тиснение по листу. Вблизи — кромки внахлёст, клёпка, потёки ржавчины и линейка машины Колласа.
//   Огонь идёт — железо цветёт раньше пламени: солома, пурпур, синь; сгорело всё вокруг — оно стоит синее, в копоти (main.js: сталь срезом не режется).
//   Точка вещи: r — светлота (младший бит — с какой стороны свет: 1 — справа); a — 131 + 6·T + D: D — рисунок (0…5), T — ржавчина (0…7) или жар (8…19).
// ═══════════════════════════════════════
const INK = `
// небо в железе. r — куда ушёл взгляд; soft — насколько размыта черта земли; rnd — насколько вещь круглая (0 — ровный лист); fine — различимы ли столбы воздуха (0 — сошлись в ровный тон)
float steelEnv(vec3 r, float soft, float rnd, float fine) {
  float e = r.y, N = uNightK, up = max(e, 0.0); vec2 a = r.xz / max(length(r.xz), 1e-4), s = uSunDir.xz / max(length(uSunDir.xz), 1e-4);
  float c = dot(a, s), k = a.x * s.y - a.y * s.x, w = 0.65 * mvn(a * 8.0 + 31.0) + 0.35 * mvn(a * 21.0 + 57.0);   // c: 1 — против светила, −1 — от него; k — справа или слева
  float air = mix(0.45, smoothstep(0.49, 0.52, w), fine), thin = mix(0.08, smoothstep(0.66, 0.675, w), fine);         // столбы светлого воздуха — длинные блики стоймя; ночью узкие
  float band = 1.0 - smoothstep(0.17 - soft, 0.18 + soft, up + 0.06 * (mvn(a * 5.0 + 9.0) - 0.5));                 // полоса неба над горизонтом; выше небо темнее
  // круглое: светлый столб к светилу, рядом тёмный, напротив — вполсилы
  float lobe = 0.75 * smoothstep(0.45, 0.93, c) + 0.40 * (1.0 - smoothstep(-0.95, -0.45, c)) - 0.55 * (1.0 - smoothstep(0.10, 0.45, abs(c - 0.05))) * smoothstep(-0.2, 0.3, k);
  float day = mix(0.44 - 0.10 * up, 0.74, band) + mix(0.12, 0.42, rnd) * lobe + 0.20 * (air - 0.35), night = mix(0.15, 0.26, band) + mix(0.04, 0.16, rnd) * lobe + 0.34 * thin * (1.0 - smoothstep(0.35, 0.9, up));
  float sun = smoothstep(mix(0.9940, 0.965, rnd), mix(0.9975, 0.985, rnd), c) * exp(-abs(e - uSunDir.y) * 0.9);     // светило в прокате — узкий столб
  float land = mix(0.22, 0.05, exp(min(e, 0.0) * 7.0)) * mix(1.0, 0.45, N);
  return mix(land, max(mix(day, night, N), 0.03) + sun * mix(0.45, 0.60, N), smoothstep(-soft, soft, e));
}
vec4 steelInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  vec3 dx = dFdx(vW), dy = dFdy(vW), nx = dFdx(n), ny = dFdy(n);
  if (code > 0.5) return o0;
  vec3 I = vW - uEyeB; float dist = length(I); I /= dist; bool form = obj < 0.0;
  vec2 f = !form && dot(uPart.zw, uPart.zw) > 0.5 ? uPart.zw : vec2(0.0, 1.0), g = vec2(f.y, -f.x), P = form ? vW.xz + uWorld : vW.xz - uPart.xy;
  bool lid = abs(n.y) > 0.92, side = !lid && abs(dot(n.xz, f)) < abs(dot(n.xz, g));
  float s = sqrt(max(1.0 - n.y * n.y, 0.02)); vec2 h = side ? f : g;
  vec3 tu = normalize(vec3(h.x, 0.0, h.y) - n * dot(vec3(h.x, 0.0, h.y), n)), tv = cross(n, tu); if (tv.y < 0.0) tv = -tv;
  vec2 q = vec2(dot(P, h), lid ? dot(P, f) : vW.y / s);                                                            // место на листе: вдоль и вверх
  vec2 px = max(vec2(abs(dot(dx, tu)) + abs(dot(dy, tu)), abs(dot(dx, tv)) + abs(dot(dy, tv))), 1e-4);                    // сколько единиц в точке кадра
  float g1 = max(px.x, px.y), bend = min(max(length(nx), length(ny)), 0.5), rnd = smoothstep(0.003, 0.010, bend / g1);   // круглое — нормаль ходит по грани
  // листы: стоймя, вразбежку
  const vec2 SH = vec2(22.0, 46.0);
  float col = floor(q.x / SH.x), v = q.y + SH.y * (mod(col, 2.0) * 0.5 + 0.25 * bqh(vec2(col, 3.0))), row = floor(v / SH.y);
  vec2 c = vec2(q.x / SH.x - col, v / SH.y - row), id = vec2(col, row) + (side ? 40.0 : 0.0), rn = vec2(bqh(id), bqh(id + 17.0)) - 0.5, at = c * SH;
  float far = 1.0 - smoothstep(0.12, 0.35, px.x / SH.x), near = 1.0 - smoothstep(0.30, 0.62, g1);
  vec3 m = n;
  if (!form) m = normalize(n + (tu * (rn.x * 0.10 + (c.x - 0.5) * 0.05) + tv * (rn.y * 0.07 + (c.y - 0.5) * 0.04)) * far);
  float t = steelEnv(reflect(I, m), 0.004 + 0.02 * smoothstep(0.5, 2.0, g1), form ? 0.0 : rnd, (1.0 - smoothstep(0.012, 0.045, 2.0 * bend + g1 / dist)) * (1.0 - 0.6 * rnd)), T = 0.0;
  // край, уходящий от глаза, со стороны светила — холодная кромка
  vec2 sd = uSunDir.xz / max(length(uSunDir.xz), 1e-4); float rim = rnd * (1.0 - smoothstep(0.08, 0.42, -dot(n, I))) * smoothstep(-0.1, 0.5, dot(n.xz, sd)); t += rim * mix(0.10, 0.34, uNightK);
  float pic = mix(tone, 0.55, 0.6 * smoothstep(0.9, 2.6, g1)); t = min((t * mix(0.74, 1.0, sh) + 0.40 * clamp(l - uAmb - greySky(vW, n) - 1.4 * uSun, 0.0, 1.0)) * (0.52 + 0.62 * pic), 0.85);   // второе слагаемое — огни рядом
  if (form) t = mix(0.42, t, 0.5);
  else if (far > 0.0) {
    // кромка листа: он лежит внахлёст на соседнем — светлая черта по краю и тень под ней
    vec2 lo = clamp((0.55 + 0.5 * px - at) / px, 0.0, 1.0) * min(0.55 / px, 1.0), hi = clamp((0.9 + 0.5 * px - (SH - at)) / px, 0.0, 1.0) * min(0.9 / px, 1.0);
    float ed = max(lo.x, lo.y), dk = max(hi.x, hi.y); t = mix(t, t * 0.45, dk * far); t += ed * far * (0.10 + 0.30 * t);
    // линейка машины Колласа: плоскости режут вещь наискось к её лицу — на ровной стене черта идёт прямо, на круглом гнётся, на тиснении ступает
    float rule = 1.0 - smoothstep(0.30, 0.95, g1);
    if (rule > 0.0) { float y = vW.y + 0.42 * dot(P, f) + 0.9 * tone, gy = max(px.y + 0.42 * (abs(dot(dx.xz, f)) + abs(dot(dy.xz, f))), 1e-4), w = 0.4 * exp2(max(0.0, ceil(log2(gy * 3.4 / 0.4)))), li = (0.5 - abs(fract(y / w) - 0.5)) * w; t *= 1.0 - 0.13 * rule * (1.0 - smoothstep(0.20 * w - 0.5 * gy, 0.20 * w + 0.5 * gy, li)); }
    if (near > 0.0) {
      // ржавчина: из-под верхнего листа, от его заклёпок вниз — потёк на заклёпку, и не на всякую; книзу сужается. Реже шага клёпки не бывает: на ходу не рябит
      float drop = SH.y - at.y, nr = floor(at.x / 5.5), r1 = bqh(vec2(nr + 7.0 * col, row + 3.0)), left = 1.0 - drop / (7.0 + 33.0 * r1 * r1), off = at.x - (nr + 0.5) * 5.5 + 0.9 * (mvn(vec2(drop * 0.16, nr + 5.0 * col)) - 0.5);
      if (r1 > 0.42 && left > 0.0) { float hw = 0.35 + 1.15 * sqrt(left); T = (1.0 - smoothstep(hw - 0.35, hw + 0.35 + px.x, abs(off))) * near * min(1.0, 0.35 + 1.3 * left); }
      T = max(T, 0.55 * near * (1.0 - smoothstep(0.8, 2.6, drop)));
      // клёпка: ряд вдоль стоячей кромки и ряд вдоль лежачей
      vec2 a = at - vec2(3.0, (floor(at.y / 5.111) + 0.5) * 5.111), b = at - vec2((floor(at.x / 5.5) + 0.5) * 5.5, 3.0), d = dot(a, a) < dot(b, b) ? a : b; float r = length(d), R = 1.05;
      vec2 L = normalize(vec2(dot(uSunDir, tu) >= 0.0 ? 0.7 : -0.7, 0.75)); float cap = 1.0 - smoothstep(R - g1 * 0.6, R + g1 * 0.6, r), lit = dot(d / R, L);
      t *= 1.0 - 0.65 * near * (1.0 - cap) * (1.0 - smoothstep(R, R + 1.0, length(d + L * 0.55)));
      t = mix(t, clamp(0.30 * t + 0.30 + 0.62 * lit, 0.02, 1.0) * mix(1.0, 0.55, uNightK), cap * near); T *= 1.0 - 0.7 * cap;
    }
  }
  // жар: цвета побежалости приходят раньше пламени — солома, пурпур, синь; сгорело — синь и остаётся
  float H = 0.0;
  if (uBurn > 0.5) { vec2 b = vec2(q.x, q.y * 0.55); float left = vBurn.x - uFront + 0.30 * vBurn.y + 52.0 * (0.60 * bqn(b * 0.031) + 0.28 * bqn(b * 0.083 + 5.0) + 0.12 * bqn(b * 0.21 + 9.0) - 0.5); H = clamp(1.0 - left / 135.0, 0.0, 1.0);
    t *= mix(1.0, 0.34 + 0.66 * smoothstep(0.30, 0.72, 0.65 * bqn(b * vec2(0.09, 0.022)) + 0.35 * bqn(b * vec2(0.33, 0.06) + 3.0)), smoothstep(30.0, 170.0, -left)); }
  t = mix(t, mix(0.58 + 0.46 * t, 0.48 + 0.60 * t, uNightK), smoothstep(0.80, 0.88, tone));                                  // белила по железу — буквы, циферблаты, корпус дирижабля: лоск вполсилы
  float D = floor(clamp(tone, 0.0, 1.0) * 5.0 + 0.5), K = H > 0.0 ? 8.0 + floor(H * 11.0 + 0.5) : floor(clamp(T, 0.0, 1.0) * 7.0 + 0.5);
  float right = dot(uSunDir, tu) * dot(uLookR, tu) >= 0.0 ? 1.0 : 0.0;                                               // с какой стороны стены свет: от стены, а не от головы — повернулся, и рельеф стоит
  return mcode((2.0 * floor(clamp(t, 0.0, 1.0) * 127.0 + 0.5) + right) / 255.0, 3, o0.b, (131.0 + 6.0 * K + D) / 255.0);
}`;
const PRINT = `
vec3 steelRamp(float t) { t = clamp(t, 0.0, 1.0); return t < 0.68 ? mix(NIGHT, ASH, t / 0.68) : mix(ASH, BONE, (t - 0.68) / 0.32); }
int steelA(vec4 s) { return max(int(s.a * 255.0 + 0.5) - 131, 0); }
// жар железа 0…1: солома (КОСТЬ со СВЕЧОЙ), пурпур (КИНОВАРЬ с НОЧЬЮ), синь — своя
vec3 steelHeat(float h) {
  const vec3 BLUE = vec3(70.0, 86.0, 132.0) / 255.0; vec3 straw = mix(BONE, CANDLE, 0.45), plum = mix(CINN, NIGHT, 0.42);
  return h < 0.45 ? mix(ASH, straw, smoothstep(0.0, 0.18, h)) * (1.0 - smoothstep(0.26, 0.45, h)) + plum * smoothstep(0.26, 0.45, h) : mix(plum, BLUE, smoothstep(0.50, 0.72, h));
}
vec3 steelPrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) {
  int q = steelA(s), v0 = int(s.r * 255.0 + 0.5), sx = (v0 & 1) == 1 ? 1 : -1; float D = float(q % 6) / 5.0, t = float(v0 >> 1) / 127.0, T = float(q / 6);
  // тиснение: ступень рисунка к свету — светлее, от света — темнее
  vec4 b = texelFetch(uScene, inFrame(p + ivec2(sx, 1)), 0);
  if (mof(b) == 3 && abs(depthAt(p + ivec2(sx, 1)) - d) < 0.05 * (1.0 - d)) t += clamp(D - float(steelA(b) % 6) / 5.0, -0.5, 0.5) * 0.6 * (1.0 - smoothstep(250.0, 1100.0, z)) * mix(1.0, 0.45, uNightK);
  // белое обведено тушью, и то, что стоит на самой стене (выпуклые буквы, вывеска), — тоже: на блике не тонет
  if (z < 700.0) for (int i = 0; i < 4; i++) { ivec2 a = p + ivec2(i < 2 ? i * 2 - 1 : 0, i < 2 ? 0 : i * 2 - 5); vec4 v = texelFetch(uScene, inFrame(a), 0); int k = mof(v); if (k == 3 ? D < 0.75 && steelA(v) % 6 == 5 : k == 0) { float c = depthAt(a); if (k == 3 || (c < d && z - linZ(c) < 14.0)) { t *= 0.40; break; } } }
  if (s.b > 0.002) t = e > 0.25 ? max(t, mix(0.68, 0.56, uNightK)) : t;                                                       // опоры: тонкое — всё край, чистым ПЕПЛОМ
  else if (e > 0.75) t = max(t, mix(0.80, 0.62, uNightK)); else {
    if (e > 0.25) t = max(t, mix(0.70, 0.40, uNightK));
    if (uNightK > 0.0) for (int i = 2; i < 4; i++) { float f = depthAt(p + ivec2(sx * i, 0)); if (f - d > 1.8 * (1.0 - d) && z < (i == 2 ? 1200.0 : 420.0)) { t = max(t, (i == 2 ? 0.54 : 0.40) * uNightK); break; } }   // ночью со стороны луны кромка шире — холодный свет
  }
  vec3 c = steelRamp(t);
  if (T > 7.5) { vec3 k = steelHeat((T - 8.0) / 11.0); c = t < 0.62 ? mix(NIGHT, k, t / 0.62) : mix(k, BONE, (t - 0.62) / 0.38 * 0.7); }
  else if (T > 0.0) c = mix(c, mix(NIGHT, MIST, 0.25 + 0.5 * t), min(T / 6.0, 1.0));
  return c;
}`;
export default { id: 3, name: 'steel', ink: INK, print: PRINT };
