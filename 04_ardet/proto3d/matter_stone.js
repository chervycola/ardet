// ═══════════════════════════════════════
// ВЕЩЕСТВО · камень (look_matter.js) — кольца 1–5 и каменная линия неба. Камень рисует не линия, а тень: масса, грубая поверхность, свет сбоку.
//   В кадр сцены грань кладёт два числа: r — тон (краска рисунка × свет), a — свет или тень и высота точки над гранью: рисунок постройки — резьба (тёмное — вглубь), поверх —
//   ямки в толще, следы зубила. Печать по высотам соседних точек считает косой свет: верхний край выемки бросает тень, нижний ловит блик.
// ═══════════════════════════════════════
const UP = [-1.5, 0.8], N = 61;                                      // высота над гранью, единиц мира: от и до; ступеней
const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.0'; };
// у каждой постройки свой камень: [шов своей кладки 0…1 — где рисунок кладки не дал; −1 — наброска из валунов, высота ряда или мера валуна, насколько изъеден, глубина резьбы]
export const KIND = {
  'зиккурат Этеменанки': [0, 5, 0.6, 1], 'дорический храм': [0.9, 13, 0.9, 0.5], 'пилон с обелиском': [0, 12, 0.9, 1], 'ступа': [0, 9, 0.6, 1], 'святилище с черепами': [0.8, 11, 1, 1],
  'каменная ладья и сейд': [0, 12, 1.3, 0.5], 'курган с каменной бабой': [-1, 4.6, 0.8, 0.4], 'Фаросский маяк': [0, 12, 0.9, 1], 'Пантеон': [0.8, 13, 0.8, 0.6], 'пещерный храм-чайтья': [0, 12, 1.1, 0.7],
  'акведук': [0.6, 12, 1, 1], 'брох': [0, 6, 0.9, 1], 'портик фактории': [0.5, 11, 0.8, 1], 'Айя-София': [0.7, 9, 0.7, 1], 'спиральный минарет': [0.8, 5, 0.7, 1], 'сад камней': [0, 12, 1.3, 0.5],
  'белокаменный храм': [0.7, 8.5, 0.35, 0.5], 'чёрный собор': [0.5, 10, 0.8, 1], 'мечеть Исфахана': [0, 5, 0.4, 1], 'Тадж-Махал': [0.5, 12, 0.2, 0.7], 'замок-библиотека': [0.6, 10, 0.5, 1],
  'островная обсерватория': [0, 5, 0.6, 1], 'пирамида в лесах': [0, 12, 1, 1], 'сфинкс в лесах': [0.8, 7, 1.2, 1], 'форт со стелой': [0.7, 11, 0.9, 1],
}, LINE = [1, 11, 1, 1];                                              // линия неба: акведуки и аркады
const INK = `
uniform vec4 uStone;                                                  // чей это камень: KIND
const mat3 STONE_R = mat3(0.8138, 0.4698, -0.3420, -0.4410, 0.8826, 0.1632, 0.3785, 0.0180, 0.9254);      // толща повёрнута: грани режут её косо, и клетки не ложатся вдоль граней
float stoneHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// ямки: полости в толще, клетка — единица; много — насколько камень изъеден здесь; 0 — гладь, 1 — дно
float stonePits(vec3 p, float many) {
  p += 0.16 * sin(p.yzx * 3.1 + vec3(1.0, 4.0, 2.0)); vec3 i = floor(p - 0.5), q = p - i; float m = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 g = vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)); float h = stoneHash(i + g + 17.0), t = fract(h * 31.7), r = (0.10 + 0.42 * t * t) * many;
    m = max(m, 1.0 - smoothstep(r * 0.55, r + 0.02, length(q - g - 0.5 - 0.5 * (vec3(h, fract(h * 57.31), fract(h * 113.77)) - 0.5))));
  }
  return m;
}
// следы зубила: косые короткие бороздки, кладь меняет наклон участками; 0 — гладь, 1 — дно
float stoneTool(vec3 q, vec3 n) {
  float sd = mvn(vec2(q.x + q.z, q.y) * 0.06) > 0.5 ? 1.0 : -1.0; vec3 d = normalize(vec3(0.5 * sd, 0.75, 0.43 * sd)), a = normalize(cross(n, d) + 1e-4);
  float r = dot(q, d) / 1.3, i = floor(r), s = dot(q, a) / 3.4 + 3.0 * bqh(vec2(i, sd)), j = floor(s), h = bqh(vec2(i, j + 7.0 * sd)), t = s - j;
  return (1.0 - smoothstep(0.08, 0.36, abs(r - i - 0.5))) * step(0.38, h) * smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.35 + 0.4 * h, 0.45 + 0.45 * h, t));
}
// кладка: ряды высотой P, камни вразбежку длиной около двух рядов; у круглого — барабаны без стыков. x — шов 0…1 (и скол на углу), y — свой номер камня
vec2 stoneWall(vec2 q, float P, float px, float py, bool drum) {
  float v = q.y / P, i = floor(v + 0.5), y = i + 0.26 * (bqh(vec2(i * P, 3.0)) - 0.5), dv = (v - y) * P, r = dv < 0.0 ? i - 1.0 : i, L = 2.1 * P, chip = 0.9 * max(0.0, mvn(q * 0.31) - 0.6), w = min(0.26, 0.026 * P) * (0.55 + 0.9 * mvn(q * 0.9 + 5.0)) + chip;
  float sm = (1.0 - smoothstep(w, w + 0.14 + 0.7 * py, abs(dv))) * min(1.0, 2.6 * w / py); if (drum) return vec2(sm, bqh(vec2(r * P, 11.0)));
  float s = q.x / L + 0.5 * mod(r, 2.0) + 0.3 * (bqh(vec2(r * P, 5.0)) - 0.5), j = floor(s + 0.5), x = j + 0.3 * (bqh(vec2(j, r * P)) - 0.5), du = (s - x) * L, c = du < 0.0 ? j - 1.0 : j, h = bqh(vec2(j * 3.0 + 1.0, i * P));
  sm = max(sm, (1.0 - smoothstep(w, w + 0.14 + 0.7 * px, abs(du))) * min(1.0, 2.6 * w / px)); float R = 3.4 * max(0.0, h - 0.5) + 2.0 * chip; sm = max(sm, 0.8 * (1.0 - smoothstep(R * 0.7, R + 0.05 + py, length(vec2(du, dv)))) * step(0.1, R));
  return vec2(sm, bqh(vec2(c, r * P) + 0.5));
}
// наброска: валуны в толще, клетка — единица; x — выпуклость (0 — щель), y — свой номер
vec2 stoneHeap(vec3 p) {
  vec3 i = floor(p - 0.5), q = p - i; float a = 9.0, b = 9.0, id = 0.0;
  for (int k = 0; k < 8; k++) { vec3 g = vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)); float h = stoneHash(i + g + 5.0), t = length(q - g - 0.5 - 0.6 * (vec3(h, fract(h * 57.31), fract(h * 113.77)) - 0.5)); if (t < a) { b = a; a = t; id = fract(h * 91.7); } else b = min(b, t); }
  return vec2(smoothstep(0.02, 0.42, b - a), id);
}
// известняк — это раковины: изредка в стене аммонит или гребешок, выветрен наружу; видно, только подойдя. Высота 0…1
float stoneShell(vec2 q) {
  const vec2 C = vec2(29.0, 23.0); vec2 c = floor(q / C), g = q - (c + 0.5) * C; float h = bqh(c + 3.7); if (h > 0.36) return 0.0;
  float R = 1.7 + 2.7 * fract(h * 31.3); g -= (C * 0.5 - R - 0.5) * (vec2(fract(h * 53.1), fract(h * 97.3)) * 2.0 - 1.0); float r = length(g) / R; if (r > 1.0) return 0.0;
  float a = atan(g.y, g.x) + 6.2832 * fract(h * 71.7);
  if (h < 0.25) { float t = fract(log(max(r, 0.04)) * 1.45 - a / 6.2832), w = 1.0 - abs(2.0 * t - 1.0); return smoothstep(0.0, 0.55, w) * (0.72 + 0.28 * cos(a * 19.0)) * smoothstep(0.03, 0.12, r); }
  float f = abs(atan(sin(a), cos(a))) / 1.25; return f > 1.0 ? 0.0 : (0.5 + 0.5 * cos(f * 17.0)) * smoothstep(0.0, 0.25, r) * (1.0 - smoothstep(0.86, 1.0, r + 0.12 * f)) * (1.0 - smoothstep(0.8, 1.0, f));
}
vec4 steelInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj);
vec4 stoneInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  float px = sqrt(max(length(dFdx(vW)) * length(dFdy(vW)), 1e-6));                                          // единиц мира в точке кадра
  vec2 cu = obj < 0.0 ? vW.xz + uWorld : vW.xz - uPart.xy; float hz = max(length(n.xz), 0.05), u = dot(cu, vec2(n.z, -n.x)) / hz, pu = max(fwidth(u), 1e-3), pv = max(fwidth(vW.y), 1e-3), bend = length(fwidth(n)); pu = min(pu, 8.0 * px); float wall = 1.0 - smoothstep(0.6, 0.9, abs(n.y));
  if (code > 0.5 && code < 0.9) return o0; if (obj < 0.0 && uRing > 6.5 && uRing < 8.5) return steelInk(o0, n, tone, l, sh, code, obj);                       // в кольцах 7–8 линия неба — труба
  vec3 wm = vec3(vW.x + uWorld.x, vW.y, vW.z + uWorld.y), wp = STONE_R * wm;
  // свет: светило лежит на грани или нет — граница резкая; воздух светит сверху
  float nd = dot(n, uSunDir), S = obj < 0.0 ? shadowAt(vW + n * 0.8 + uSunDir * 0.5) : sh, on = smoothstep(0.02, 0.14, nd) * S;
  float shade = mix(0.93, mix(0.38, 0.23 + 0.13 * smoothstep(-20.0, 110.0, vW.y - uEyeB.y), clamp((0.30 - uAmb) / 0.19, 0.0, 1.0)), uNightK) * (0.93 + 0.18 * n.y + 0.17 * dot(n.xz, normalize(uSunDir.xz)));
  shade *= 1.0 - 0.3 * (1.0 - uNightK) * smoothstep(0.92, 0.55, uSunDir.y);
  float V = mix(shade, mix(1.0, 0.52, uNightK), on * clamp(uSun / mix(0.4, 0.24, uNightK), 0.0, 1.0)) + (uNightK > 0.05 ? 0.8 * pointLightsN(vW, n) : 0.0);
  // огонь: камень не горит — чернеет языками снизу вверх, а где жара было больше всего, копоть выгорела и камень пережжён на известь: белые пятна в чёрном
  float soot = 0.0, lime = 0.0;
  if (uBurn > 0.5 && BK > 0.0) {
    vec2 bp = vW.xz + uWorld; float lv, lf = burnLeft(vBurn, bp, lv), q = clamp(BK, 0.0, 1.0), y = vBurn.y, H = max(vBurn.z, 8.0); tone = min(tone / max(sootOf(lf, bp, y), 0.05), 1.0);
    float tg = mvn(vec2(u * 0.11 + 3.0, y * 0.016)) * 0.62 + 0.38 * mvn(vec2(u * 0.31, y * 0.05 + 11.0)), top = (0.15 + 1.25 * q) * H;
    soot = smoothstep(0.02, 0.3, q) * (1.0 - smoothstep(0.35, 1.0, y / top + 0.9 * (0.5 - tg)));
    lime = smoothstep(0.35, 0.9, q) * smoothstep(0.555, 0.60, 0.56 * mvn(vec2(u * 0.045 + 21.0, y * 0.032)) + 0.27 * mvn(vec2(u * 0.17, y * 0.12 + 4.0)) + 0.17 * mvn(vec2(u, y) * 0.62)) * smoothstep(0.02, 0.14, y / H) * (1.0 - smoothstep(0.5, 0.8, y / H));
  }
  // рисунок — резьба: светлое наружу, тёмное вглубь
  float up = 0.5 * uStone.w * (smoothstep(0.42, 0.95, tone) - 0.4) - (0.55 + 0.6 * uStone.w) * (1.0 - smoothstep(0.05, 0.56, tone)), A = mix(0.10, 1.0, smoothstep(0.03, 0.80, tone));
  if (obj < 0.0) A = mix(A, 1.0, 0.35); A = mix(A, sqrt(A), 0.45 * uNightK);                                                                       // ночью серый рисунок не должен топить глыбу
  // своя кладка; издали ряды сливаются по два: шов держится на экране не чаще шести точек
  if (uStone.x > 0.0 && abs(n.y) < 0.85 && !(obj < 0.0 && uRing > 8.5)) {                                     // эстакада девятого кольца — литой бетон: швов нет
    float al = abs(dot(n.xz / hz, uPart.zw)), P = uStone.y, k = max(0.0, log2(6.0 * pv / P)), kf = floor(k), Q = P * exp2(kf); bool drum = obj < 0.0 ? bend > 0.004 : al > 0.13 && al < 0.991;
    vec2 m = stoneWall(vec2(u, vW.y), Q, pu, pv, drum); if (k - kf > 0.02) m = mix(m, stoneWall(vec2(u, vW.y), 2.0 * Q, pu, pv, drum), k - kf); float own = uStone.x * smoothstep(0.42, 0.66, tone) * (drum ? 0.75 : 1.0); up += own * (0.22 * (m.y - 0.5) - 0.8 * m.x); A *= 1.0 + own * (0.16 * (m.y - 0.6) - mix(0.34, 0.6, smoothstep(0.3, 1.0, pv)) * m.x);
  }
  if (uStone.x < 0.0) { float k = max(0.0, log2(5.0 * px / uStone.y)), kf = floor(k), c = uStone.y * exp2(kf); vec2 m = stoneHeap(wp / c); if (k - kf > 0.02) m = mix(m, stoneHeap(wp / (2.0 * c)), k - kf); up += 1.0 * m.x - 0.8; A = mix(0.92, A, 0.2) * (0.78 + 0.32 * m.y) * mix(0.30, 1.0, m.x); }
  float near = 1.0 - smoothstep(0.2, 0.36, px), shell = near > 0.0 && uStone.x >= 0.0 && uStone.y > 5.5 && uStone.z > 0.3 && wall > 0.5 ? near * smoothstep(0.45, 0.62, tone) * stoneShell(vec2(u, vW.y)) : 0.0;
  // ямки: клетка держится на экране не мельче шести точек, переход — смесью двух мер
  float many = (0.35 + 0.9 * mvn(vec2(wp.x + 0.6 * wp.z, wp.y) * 0.045) + 0.25 * (1.0 - on)) * uStone.z, k = max(0.0, log2(6.0 * px / 1.7)), kf = floor(k), kt = k - kf, c = 1.7 * exp2(kf), pit = stonePits(wp / c, many); if (kt > 0.02) pit = mix(pit, stonePits(wp / (2.0 * c), many), smoothstep(0.0, 1.0, kt));
  pit *= min(uStone.z, 1.0) * (1.0 - smoothstep(0.0, 0.2, shell)); up -= 0.55 * pit;
  // египтяне внутри храма резали выпукло, снаружи, на солнце, — вглубь. Раковина так же: идёшь от городка — выветрена наружу, идёшь домой — от неё один отпечаток; поворот головы проводит её через гладь
  float away = -dot(uLookF.xz / max(length(uLookF.xz), 1e-3), uToTown); away /= abs(away) + 0.12;
  if (near > 0.0) up += (away > 0.0 ? 0.5 : 0.66) * away * shell - 0.24 * near * min(uStone.z, 1.0) * (1.0 - smoothstep(0.0, 0.2, shell)) * stoneTool(vec3(vW.x - uPart.x, vW.y, vW.z - uPart.y), n);
  // потёки по стене сверху вниз и пятна в несколько камней
  A *= 1.0 - 0.20 * wall * smoothstep(0.58, 0.92, mvn(vec2(u * 0.37, vW.y * 0.017 + 7.0))) * (1.0 - smoothstep(1.2, 3.0, px)); A *= 0.93 + 0.12 * mvn(vec2(wp.x + wp.z, wp.y - 0.4 * wp.z) * 0.035);
  // крупа: зерно в две-три точки, на какой дали ни встань
  float g = log2(2.4 * px), gf = floor(g), gc = exp2(gf), cr = mix(stoneHash(floor(wp / gc)), stoneHash(floor(wp / (2.0 * gc))), g - gf);
  A *= 1.0 + (0.14 - 0.10 * smoothstep(0.35, 1.1, px)) * (cr - 0.55); A *= 1.0 - (0.10 + 0.24 * smoothstep(0.25, 0.9, px)) * pit * (1.0 + 0.6 * (1.0 - on));
  if (soot + lime > 0.0) {                                                                                 // известь рыхлая и ровная: ни ямок, ни зубила — одна сеть трещин
    float ck = (1.0 - smoothstep(0.010, 0.022 + 0.03 * px, abs(mvn(vec2(u, vW.y) * 0.24 + 0.35 * mvn(vec2(vW.y, u) * 0.8)) - 0.5))) * smoothstep(0.36, 0.48, mvn(vec2(u, vW.y) * 0.45 + 31.0)); A = mix(A * mix(1.0, 0.16, soot), 0.90 + 0.12 * cr - 0.45 * ck, lime); up = mix(up, -0.25 - 0.3 * ck, lime); V = mix(V, max(V, mix(1.0, 0.42, uNightK)), lime);
  }
  float hi = clamp((up - (${f(UP[0])})) / ${f(UP[1] - UP[0])}, 0.0, 1.0);
  return mcode(V * A, 1, o0.b, (131.0 + floor(hi * ${f(N)} + 0.5) + (on > 0.5 ? 62.0 : 0.0)) / 255.0);
}
`;
const PRINT = `
uniform vec4 uStonePlate, uStoneVig;                                  // пластина кольца (plate.js): кромка — w; виньетка — круглая, линза, след доски, полосы
// вещь стоит на том же листе: по краю кадр осыпается и темнеет вместе с ней — счёт оттиска (render.js POST_FS)
vec3 stoneSheet(vec3 c) {
  vec2 fp = floor(gl_FragCoord.xy), vn = gl_FragCoord.xy / uRes * 2.0 - 1.0; float dd = min(min(fp.x, uRes.x - 1.0 - fp.x), min(fp.y, uRes.y - 1.0 - fp.y)), band = uStonePlate.w * 2.0;
  c = mix(c, NIGHT, min(uStoneVig.x * smoothstep(0.4, 1.8, dot(vn, vn)) + uStoneVig.y * smoothstep(0.45, 1.3, length(vec2(vn.x, vn.y * uRes.y / uRes.x))) + uStoneVig.z * (1.0 - smoothstep(0.0, 0.22, dd / uRes.y)), 0.85));
  if (dd < band && h12(fp + 0.5) < pow(1.0 - dd / band, 2.2) * (h12(floor(fp / (4.0 * sqrt(uRes.x * uRes.y / 230400.0))) + 9.0) < 0.5 ? 1.15 : 0.7)) c = mix(c, NIGHT, 0.85);
  return c;
}
float stoneN(vec2 p) { vec2 i = floor(p), q = p - i; q = q * q * (3.0 - 2.0 * q); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), q.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), q.x), q.y); }
float stoneUp(vec4 q) { int k = int(q.a * 255.0 + 0.5) - 131; return float(k >= 62 ? k - 62 : k) / ${f(N)} * ${f(UP[1] - UP[0])} + (${f(UP[0])}); }
vec3 stonePrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) {
  vec3 n = normalAt(p, d); if (dot(n, w - uEyeW) > 0.0) n = -n;
  bool on = int(s.a * 255.0 + 0.5) >= 193; float h = stoneUp(s), V = s.r;
  // куда по кадру к свету: точек на единицу высоты
  vec3 L = on ? normalize(uSunDir + vec3(0.0, 0.3, 0.0)) : vec3(0.0, 1.0, 0.0); float nl = dot(n, L); vec3 T = (L - n * nl) / max(nl, 0.35);
  vec2 nd = ((vec2(p) + 0.5) / uRes * 2.0 - 1.0) * uTan, F = 0.5 * uRes / (z * uTan); vec3 v = T * uCamRot; vec2 k = (v.xy - nd * v.z) * F; float kl = length(k), px = kl / max(length(T), 1e-3);
  float low = sqrt(max(1.0 - uSunDir.y * uSunDir.y, 0.0)) / max(uSunDir.y, 0.1), gain = (0.34 + 0.81 * pow(clamp((low - 0.29) / 0.9, 0.0, 1.0), 0.3)) * (on ? 1.0 : 0.9), em = 0.0, oc = 0.0, tol = 0.02 * z + 2.0;
  if (kl > 1e-3) {
    ivec2 q = p + ivec2(round(k / kl * max(1.0, 0.4 * px))); vec4 a = texelFetch(uScene, inFrame(q), 0);
    if (mof(a) == 1 && abs(linZ(depthAt(q)) - z) < tol) em = clamp((stoneUp(a) - h) * clamp(px, 1.8, 2.6), -1.0, 1.0);
    for (int i = 1; i <= 3; i++) { float t = float(i) * 0.36; q = p + ivec2(round(k * t)); a = texelFetch(uScene, inFrame(q), 0); if (mof(a) == 1 && abs(linZ(depthAt(q)) - z) < tol) oc = max(oc, smoothstep(0.0, 0.25, stoneUp(a) - h - t)); }
  }
  // под карнизом темно: выше по стене что-то выступает к глазу
  vec3 u = vec3(0.0, 1.0, 0.0) * uCamRot; vec2 ku = (u.xy - nd * u.z) * F; float ao = 0.0;
  if (abs(n.y) < 0.8) for (int i = 0; i < 3; i++) { float t = i == 0 ? 3.0 : i == 1 ? 7.0 : 14.0; ivec2 q = p + ivec2(round(ku * t)); float za = depthAt(q), D = z + u.z * t - linZ(za); if (za < 1.0 && D > 0.7 && D < 5.0 * t) ao = max(ao, smoothstep(0.1, 0.6, D / t) * (1.0 - 0.22 * float(i))); }
  // рёбра: выпуклое стёрто до светлого, во вдающемся углу грязь; край против неба сколот — контура у камня нет
  float cv = 0.0, un = F.y; { float tl = 0.045 * (1.0 - d) + 2e-7; vec2 q2 = vec2(depthAt(p + ivec2(1, 0)) + depthAt(p - ivec2(1, 0)), depthAt(p + ivec2(0, 1)) + depthAt(p - ivec2(0, 1))) - 2.0 * d; cv = abs(q2.x) > abs(q2.y) ? q2.x : q2.y; cv = abs(cv) > tl ? sign(cv) : 0.0; }
  vec3 wc = w * exp2(-max(0.0, ceil(log2(1.6 / un)))); vec2 qc = vec2(wc.x + 0.7 * wc.z, wc.y) + 0.31 * wc.zx; float ch = 0.68 * stoneN(qc * 0.13) + 0.32 * stoneN(qc * 0.47 + 9.0), R = clamp(2.6 * un, 2.0, 6.0), rag = smoothstep(0.5, 0.86, ch);
  if (min(min(1.0 - depthAt(p + ivec2(round(vec2(R, 0.0)))), 1.0 - depthAt(p - ivec2(round(vec2(R, 0.0))))), min(1.0 - depthAt(p + ivec2(round(vec2(0.0, R)))), 1.0 - depthAt(p - ivec2(round(vec2(0.0, R)))))) <= 0.0) {
    float near = 9.0; for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982; vec2 q = vec2(cos(a), sin(a)); for (int j = 1; j <= 3; j++) { float t = max(R * float(j) / 3.0, float(j) * 0.6); if (depthAt(p + ivec2(round(q * t))) >= 1.0) { near = min(near, t / R); break; } } }
    if (near < rag) return NIGHT;
  }
  float sh = max(max(em, 0.0), oc) * gain, li = max(-em, 0.0) * gain;
  V *= 1.0 - (on ? 0.25 : 0.6) * ao; V *= 1.0 - 0.72 * sh; V += li * (on ? 0.32 : 0.3) * (0.3 + V);
  V *= 1.0 + (cv > 0.0 ? 0.3 * step(0.45, ch) : cv < 0.0 ? -0.3 : 0.0);
  float N = mix(9.0, 18.0, smoothstep(0.7, 1.6, 1.0 / un)); V = floor(V * N + 0.5) / N;
  return stoneSheet(mix(NIGHT, BONE, clamp(V, 0.0, 1.0)));
}
`;
// ночью прежний оттиск ведёт у подошвы формы нитку костью (ребро по номеру грани — на точке земли, не камня): у камня контура нет, нитка гаснет. Кромка холма перед камнем — остаётся
const OVER = `
vec4 stoneOver(ivec2 p, vec4 s, float d, float z) {
  if (d >= 1.0 || uNightK < 0.5 || s.b > 0.0015 || s.r > 0.25 || s.g > 0.1) return vec4(0.0); float tl = 0.055 * (1.0 - d) + 2e-7;
  for (int i = 0; i < 2; i++) { ivec2 e = ivec2(1 - i, i); vec4 q = texelFetch(uScene, inFrame(p + e), 0); if (mof(q) == 1 && q.b > 0.002) { float a = depthAt(p + e); if (a - d <= tl || a - 2.0 * d + depthAt(p - e) <= tl) return vec4(NIGHT, 1.0); } }
  return vec4(0.0);
}
`;
export default { id: 1, name: 'stone', ink: INK, print: PRINT, over: OVER,
  scene(gl, u, F, S) { gl.uniform4f(u.uStone, ...((S && KIND[S.name]) || LINE)); },
  pre(K, F) { const p = F.plate || {}; return { nums: { uStonePlate: [0, 0, 0, p.edge || 0], uStoneVig: p.vign || [0, 0, 0, 0] } }; } };
