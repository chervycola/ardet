// ═══════════════════════════════════════
// ВЕЩЕСТВО · дерево (look_matter.js): вещь рисует волокно. Доски лежат вдоль стены или стоят (как их положил набор: archvol.js matClass), у стойки и балки волокно идёт вдоль неё;
//   у каждой доски свой тон, свой наклон волокна и свои сучки, и волокно обтекает сучок, как вода камень (woodGrain). Крыша — дранка чешуёй. Издали доски сходятся по две, по четыре —
//   рисунок тот же, только крупнее: полосы и длинные волокна видны, сколько видна сама вещь.
//   Рисунок постройки — резьба: точки рисунка — высоты, между ними плоские срезы ножа (woodCarve). Тень — ожог, как в наборе из дощечек: бурое от края доски внутрь.
//   Блеск — по направлению волокна: у каждой доски свой угол, и заметно это только идущему. Горит с краёв досок: ожог, уголь квадратами, в трещинах — жар. Ночью волокно видно и в небе у вещи (over).
//   ink — где что лежит на вещи, со светом: r — тон точки 0…1, a — ожог: 0,51…0,75 у столбов линии неба, 0,76…1 у построек. print — только краски.
// ═══════════════════════════════════════
const INK = `
bool woodKnot = true;                                                     // у соломы сучков нет
const float WOOD_W = 7.2;                                                 // доска: три точки рисунка постройки
// волокно доски: q — место (вдоль, поперёк от середины), W — её ширина, g — единиц мира на точку поперёк, sd — своё число доски. Отдаёт (светлое волокно, тёмное, сучок)
vec3 woodGrain(vec2 q, float W, float g, float sd) {
  float x = q.x, y = q.y, kn = 0.0, st = 1.0, C = 52.0 * W / WOOD_W, c0 = floor(x / C), cs = fract(x / C) < 0.5 ? -1.0 : 1.0;
  for (int i = 0; i < 2; i++) {                                            // сучки: свой и ближний соседний; линии тока вокруг цилиндра
    float c = c0 + (i == 0 ? 0.0 : cs), h = bqh(vec2(c + 0.5, sd * 97.0)); if (h > 0.46 || !woodKnot) continue;
    vec2 k = vec2((c + 0.2 + 0.6 * bqh(vec2(c, sd * 31.0 + 5.0))) * C, (bqh(vec2(c, sd * 57.0 + 9.0)) - 0.5) * W * 0.5); float R = W * (0.10 + 0.24 * h), r;
    vec2 d = vec2((x - k.x) * 0.42, y - k.y); r = dot(d, d) / (R * R);
    if (r < 1.0) { kn = 1.0; y = sqrt(r) * R; } else { y = k.y + d.y * (1.0 - 1.0 / r); st = max(st, 1.0 + 1.0 / r); }
  }
  // годовые слои: доска выпилена чуть наискось к стволу — слои выходят длинными стрелами
  float e = W / WOOD_W, s = (bqh(vec2(sd * 13.0, 3.0)) - 0.5) * 0.11, h = s * (q.x - 110.0 * e * bqh(vec2(sd * 17.0, 8.0))) + 2.4 * e * (mvn(vec2(q.x / (46.0 * e), sd * 19.0)) - 0.5), yo = (bqh(vec2(sd * 7.0, 5.0)) - 0.5) * 2.0 * W;
  float F = kn > 0.5 ? y + 40.0 : sqrt((y + yo) * (y + yo) + h * h + 0.02), gf = g * (kn > 0.5 ? 1.0 : clamp(abs(y + yo) / F, 0.3, 1.0) * st);
  const float w0 = 0.3, HT = 3.0;                                          // слой — от 0,3 единицы; тоньше трёх точек кадра — через один
  float w = w0 * exp2(max(0.0, ceil(log2(g * HT / w0)))), t = w / g, k = smoothstep(HT, HT * 1.6, t), n = floor(F / w + 0.5), id = n * w, odd = mod(n, 2.0);
  float own = bqh(vec2(id * 3.7 + 1.0, sd * 23.0 + 2.0)), lens = smoothstep(0.22, 0.72, mvn(vec2(q.x / (18.0 + 14.0 * w), id * 7.3 + sd * 41.0)));
  float th = (0.25 + 0.75 * own) * (kn > 0.5 ? 0.8 : lens) * t * (odd > 0.5 ? k : 2.0 - k) * 0.26, cv = clamp(th - abs(F - id) / gf + 0.5, 0.0, 1.0) * min(1.0, th * 1.6);
  bool light = bqh(vec2(id * 1.9 + 4.0, sd * 11.0)) < 0.5 && kn < 0.5;
  return vec3(light ? cv : 0.0, light ? 0.0 : own > 0.93 ? cv * 2.2 : cv, kn);   // редкий слой — трещина
}
#ifdef HOUSE
float woodLum(vec4 c) { float q, k; spriteTone(c.rgb / max(c.a, 0.01), q, k); return q; }
float woodAt(ivec2 t, float no) { vec4 c = texelFetch(uAtlas, t, 0); return c.a < 0.4 ? no : woodLum(c); }
// резьба: высоты — в серединах точек рисунка, между ними два плоских среза на клетку — нож кладёт грань, а не скругление. Отдаёт наклон среза (вправо, вниз)
vec2 woodCarve(vec2 tx, float no) {
  vec2 g = tx - 0.5; ivec2 i = ivec2(floor(g)); vec2 f = g - vec2(i);
  float a = woodAt(i, no), b = woodAt(i + ivec2(1, 0), no), d = woodAt(i + ivec2(0, 1), no), e = woodAt(i + ivec2(1, 1), no);
  if (((i.x + i.y) & 1) == 0) return f.x > f.y ? vec2(b - a, e - b) : vec2(e - d, d - a);
  return f.x + f.y < 1.0 ? vec2(b - a, d - a) : vec2(e - d, e - b);
}
// то, что уже своего окружения (стойка, балка, наличник): насколько точка темнее или светлее обеих сторон разом
float woodRib(float c, float l, float r) { l = c - l; r = c - r; return l * r > 0.0 ? min(abs(l), abs(r)) : 0.0; }
// сколько точек рисунка до его края влево (−) и вправо (+); 9 — далеко
float woodEnd(vec2 tx) { ivec2 t = ivec2(floor(tx)); float f = fract(tx.x); for (int i = 1; i < 4; i++) { if (texelFetch(uAtlas, t + ivec2(i, 0), 0).a < 0.4) return float(i) - f; if (texelFetch(uAtlas, t - ivec2(i, 0), 0).a < 0.4) return 1.0 - f - float(i); } return 9.0; }
float woodSoft(vec2 uv) { return dot(textureLod(uAtlas, uv, 2.0).rgb, vec3(0.299, 0.587, 0.114)); }
#endif
vec4 woodInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  // место на вещи: P — в её осях (x — вдоль лица, z — к лицу); грани построек стоят через восьмую долю прямого угла — по ней и ровняется направление стены
  vec3 G = cross(dFdx(vW), dFdy(vW)), P = vec3(vW.x + uWorld.x, vW.y, vW.z + uWorld.y), N = n, E = uEyeB - vW, S = uSunDir; vec3 T;
  float ny = abs(n.y), mt = 1.0, beam = 0.0, hole = 0.0, side = 1.0, pale = 0.0; bool straw = PM == 7, painted = PM == 51;              // солома — не дранка; тёс «под руст» показывает краску, а не себя
  bool flat_ = ny > 0.97, roof = !flat_ && ny > 0.22, log_ = false; vec2 gt = vec2(9.0), tx = vec2(0.0);
  #ifdef HOUSE
  vec2 F = uPart.zw, D = vW.xz - uPart.xy; P = vec3(D.x * F.y - D.y * F.x, vW.y, dot(D, F)); G = vec3(G.x * F.y - G.z * F.x, G.y, dot(G.xz, F)); N = vec3(n.x * F.y - n.z * F.x, n.y, dot(n.xz, F)); E = vec3(E.x * F.y - E.z * F.x, E.y, dot(E.xz, F)); S = vec3(S.x * F.y - S.z * F.x, S.y, dot(S.xz, F));
  if (dot(G, N) < 0.0) G = -G; float az = flat_ ? 0.0 : floor(atan(G.x, G.z) / 0.39269908 + 0.5) * 0.39269908; T = vec3(cos(az), 0.0, -sin(az));
  vec2 AS = vec2(textureSize(uAtlas, 0)); tx = vec2(vUV.x > 3.5 ? vUV.x - 4.0 : vUV.x > 1.5 ? vUV.x - 2.0 : vUV.x, vUV.y) * AS; gt = fwidth(tx); mt = vMat;
  vec2 uv = tx / AS; float c1 = woodLum(textureLod(uAtlas, uv, 2.0)), c0 = vUV.x < 1.5 && BK <= 0.0 ? tone : c1;
  // зерно краски, которым набор показывал материал, — вполсилы: материал теперь настоящий; окна, двери и пояса остаются целиком
  pale = vUV.x < 1.5 ? smoothstep(0.09, 0.17, c0 - c1) * smoothstep(0.42, 0.6, c0) : 0.0;
  tone += (c1 - c0) * (1.0 - smoothstep(0.12, 0.22, abs(c0 - c1))) * (painted ? 0.2 : 0.75) * (1.0 - pale); if (painted) tone = clamp((tone - 0.5) * 1.7 + 0.42, 0.0, 1.0); hole = (1.0 - smoothstep(0.17, 0.22, c1)) * (1.0 - smoothstep(0.20, 0.25, c0));
  side = vUV.x < 1.5 && gt.x > 4e-3 ? 0.0 : 1.0;                                                  // торец и спина: по торцу рисунок не идёт, там краска его крайних точек (и дрожит в последнем знаке)
  if (side < 0.5 && !flat_ && (PM == 17 || PM == 0) && max(gt.x, gt.y) < 3.0) { vec2 h = vec2(5.0, 0.0) / AS, k = vec2(0.0, 5.0) / AS, a = uv - 0.5 * k, b = uv + 0.5 * k, c = uv - 0.5 * h, d = uv + 0.5 * h;   // стойка — если уже соседей и выше, и ниже точки; балка — и левее, и правее
    float rv = min(woodRib(woodSoft(a), woodSoft(a - h), woodSoft(a + h)), woodRib(woodSoft(b), woodSoft(b - h), woodSoft(b + h))), rh = min(woodRib(woodSoft(c), woodSoft(c - k), woodSoft(c + k)), woodRib(woodSoft(d), woodSoft(d - k), woodSoft(d + k)));
    beam = rv > 0.055 && rv > rh ? 1.0 : rh > 0.055 ? 2.0 : 0.0; }
  #else
  // форма: гладкая — кругляк, гранёная — доска; рисунка у неё нет, стыки — сами грани. Куда идёт волокно у грани — в графе узора (woodMark ниже)
  bool pole = vPat.x > 1500.0; vec2 pt = vec2(vPat.x > 500.0 ? vPat.x - (pole ? 2000.0 : 1000.0) : 0.0, vPat.y); vec3 gn = fwidth(n); vec2 gf = fwidth(vPat.xy); log_ = gn.x + gn.y + gn.z > 1e-4; T = flat_ ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x)); tone *= 1.5; mt = 0.0;
  #endif
  float hz = sqrt(max(1.0 - N.y * N.y, 0.04)), a = dot(P, T), q = P.y / hz;            // вдоль стены; вверх по скату
  vec3 gP = fwidth(P); float ga = abs(T.x) * gP.x + abs(T.z) * gP.z, gq = gP.y / hz;
  if (code > 0.5 && code < 0.9) return o0;
  if (log_ && ny > 0.22) { a = atan(n.x, n.z) * 12.0; ga = gP.y * 1.2; q = P.y * 1.2; gq = ga; log_ = false; roof = true; }                 // главка — чешуёй
  bool stand = beam > 0.5 ? beam < 1.5 : mt > 0.5, tile = roof && N.y > 0.0 && !log_ && !straw; float night = uNightK; E = normalize(E);
  // свет: день — по солнцу, ночь — тёмная масса, грани всё же разные; проём — тьма
  float Ld = clamp(l / 1.25, 0.0, 1.0), Ln = clamp(l / 0.45, 0.0, 1.0), al = mix(0.32, 0.48, night) + mix(0.68, 0.52, night) * smoothstep(0.10, 0.62, tone), dusk = mix(1.0 - smoothstep(0.42, 0.95, l), 0.55, night);
  float B = al * mix(0.27 + 0.66 * Ld, 0.25 + 0.20 * Ln, night) + night * 0.35 * clamp(l - 0.45, 0.0, 1.0), burn = 0.0;
  float u, v, gu, gv, W = WOOD_W, face = floor(atan(T.z, T.x) * 2.55 + 0.5) + (flat_ ? 40.0 : 0.0), sd, x, y, under = 0.0, je = 50.0, tb = 0.0, f0 = 1.0; vec3 gr;
  if (tile) {
    // дранка: ряд перекрывает нижний, низ у каждой — языком; под языком тень
    const float H = 8.4, Ws = 5.8; float r = floor(q / H), fy = q - r * H, xo = a / Ws + 0.5 * mod(r, 2.0), s = floor(xo), xn = fract(xo) * 2.0 - 1.0, tip = fy - 1.4 * bqh(vec2(s, r * 3.0 + face)) - 2.6 * abs(xn) * sqrt(abs(xn));
    if (tip < 0.0) { under = 1.0; r -= 1.0; xo = a / Ws + 0.5 * mod(r, 2.0); s = floor(xo); xn = fract(xo) * 2.0 - 1.0; }
    W = Ws; u = q; v = a; gu = gq; gv = ga; sd = bqh(vec2(s + 13.0 * face, r + 0.5)); x = q + 97.0 * sd; y = xn * 0.5 * Ws;
    float hp = H / gq, seen = smoothstep(1.2, 3.0, 2.6 / gq); f0 = smoothstep(1.4, 3.2, Ws / ga) * smoothstep(1.4, 3.2, hp);
    tb = 0.8 * f0 * (sd - 0.5) + 0.35 * smoothstep(1.4, 3.2, hp) * (bqh(vec2(r, face * 3.0 + 7.0)) - 0.5) + 0.4 * smoothstep(1.4, 3.2, 3.0 * hp) * (bqh(vec2(floor(r / 3.0), face * 5.0 + 2.0)) - 0.5);
    B *= under > 0.5 ? 1.0 - 0.62 * seen * exp(tip / 2.2) : 1.0 + 0.35 * seen * exp(-tip / 0.7); burn = under * dusk * exp(tip / 2.5); gr = woodGrain(vec2(x, y), W, gv, sd) * vec3(f0 * (1.0 - 0.6 * under), f0, f0);
  } else if (straw && roof && N.y > 0.0 && !log_) {
    // солома: пучки рядами, ряд свисает на нижний неровным краем; стебли — вниз по скату, ни щелей, ни гвоздей
    const float H = 17.0, Ws = 5.2; float r = floor(q / H), fy = q - r * H, tip = fy - 2.6 * bqh(vec2(floor(a / 0.8), r * 3.0 + face)) - 2.2 * mvn(vec2(a / 6.0, r * 5.0 + face)), st = 0.5;
    if (tip < 0.0) { under = 1.0; r -= 1.0; }
    float lean = 0.16 * (mvn(vec2(a / 17.0, r * 7.0 + face)) - 0.5) * (q - r * H), s = floor((a + lean) / Ws + 0.37 * mod(r, 3.0)); W = Ws; u = q; v = a; gu = gq; gv = ga; sd = bqh(vec2(s + 29.0 * face, r + 0.5)); x = q; y = 0.0; st *= exp2(max(0.0, ceil(log2(ga * 2.8 / st))));
    float seen = smoothstep(1.2, 3.0, 3.0 / gq), i0 = floor((a + lean) / st), h = bqh(vec2(i0, r * 11.0 + face)), len = bqh(vec2(i0 * 1.7, floor(q / 7.0 + 3.0 * h))); f0 = smoothstep(1.4, 3.2, Ws / ga);
    tb = 0.7 * f0 * (sd - 0.5) + 0.5 * smoothstep(1.4, 3.2, H / gq) * (bqh(vec2(r, face * 3.0 + 7.0)) - 0.5);
    B *= under > 0.5 ? 1.0 - 0.66 * seen * exp(tip / 3.4) : 1.0 + 0.22 * seen * exp(-tip / 1.2); burn = under * dusk * exp(tip / 3.5);
    gr = vec3(h > 0.62 ? 0.9 * step(0.3, len) : 0.0, h < 0.34 ? 1.1 * step(0.22, len) : 0.0, 0.0) * (1.0 - 0.45 * under);
  } else {
    if (log_) { u = P.y; v = atan(n.x, n.z) * 1.1; gu = gP.y; gv = gP.y; } else if (flat_) { u = P.x; v = P.z; gu = gP.x; gv = gP.z; } else if (roof) { u = q; v = a; gu = gq; gv = ga; } else if (stand) { u = P.y; v = a; gu = gP.y; gv = ga; } else { u = a; v = P.y; gu = ga; gv = gP.y; }
    if (beam > 0.5) W *= 2.0; if (straw) { W = 2.2; woodKnot = false; }
    float wp = W / gv, b = floor(v / W) + 57.0 * beam, own = 17.0 * face, j;
    #ifndef HOUSE
    b = 0.0; own = o0.b * 255.0; if (!log_ && vPat.x > 500.0 && gf.y > 0.0) { u = pt.x; v = pt.y; gu = gf.x; gv = gf.y; wp = W / gv; }
    #endif
    x = u + 211.0 * bqh(vec2(b, own + 3.0)); j = floor(x / 118.0); sd = bqh(vec2(b + own, j * 1.7 + 5.0)); y = (fract(v / W) - 0.5) * W; je = min(x - j * 118.0, (j + 1.0) * 118.0 - x); f0 = smoothstep(1.6, 3.5, wp);
    // тон доски: своя, пары и пятка — чтобы издали, где доска уже двух точек, оставались полосы
    tb = 0.55 * f0 * (sd - 0.5) + 0.45 * smoothstep(1.6, 3.5, wp * 2.0) * (bqh(vec2(floor(b * 0.5), own + 1.0)) - 0.5) + 0.5 * smoothstep(1.6, 3.5, wp * 5.0) * (bqh(vec2(floor(b * 0.2), own + 2.0)) - 0.5);
    // издали волокно идёт по двум доскам разом, по четырём, по восьми: то же, только крупнее. Каждый кусок стены переходит в свой черёд и не вдруг
    float lv = clamp(log2(7.0 / wp) + 1.0 + 0.6 * bqh(vec2(floor(v / (W * 8.0)) + own, floor(u / 70.0))), 0.0, 6.0), n0 = floor(lv), mx = smoothstep(0.8, 1.0, lv - n0); gr = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      float k = i == 0 ? 1.0 - mx : mx; if (k < 0.01) continue;
      float z = exp2(n0 + float(i)), We = W * z, bn = floor(v / We) + 57.0 * beam, yn = (fract(v / We) - 0.5) * We;
      #ifndef HOUSE
      if (!log_) { bn = 0.0; yn = (abs(fract(v / (2.0 * We) + 0.25) * 2.0 - 1.0) - 0.5) * We; }                                       // шире доски — разворотом: волокно не рвётся
      #endif
      float xn = u + 211.0 * z * bqh(vec2(bn, own + 3.0)); gr += k * woodGrain(vec2(xn, yn), We, gv, bqh(vec2(bn + own, floor(xn / (118.0 * z)) * 1.7 + 5.0)));
    }
  }
  // на ходу волокно, что бежит поперёк шага (стоячие доски, дранка), наполовину гаснет: уже четырёх сдвигов за кадр оно рябило бы. Встал — проступило
  if (tile || roof || stand || log_) { vec3 lf = uLookF;
    #ifdef HOUSE
    lf = vec3(lf.x * F.y - lf.z * F.x, 0.0, dot(lf.xz, F));
    #endif
    gr.xy *= mix(0.5, 1.0, smoothstep(0.7, 3.5, max(0.3, 4.2 * gv) / max(1.73 * min(uGo, 3.0) * abs(dot(lf, T)), 0.05))); }
  // волокно ловит свет по направлению: у каждой доски свой угол — идёшь мимо, и светлая темнеет, а тёмная светлеет
  float vt = dot(E, T) - 0.5 * dot(S, T), cs = fract(sd * 7.13) * 1.7 - 0.85, sheen = exp(-(vt - cs) * (vt - cs) * 7.0);
  B *= 1.0 + (painted ? 0.3 : straw ? 0.45 : 0.8) * tb + 0.45 * f0 * (sheen - 0.4); if (painted) gr *= 0.5;
  #ifdef HOUSE
  // ожог: в тени доска темнеет от края внутрь
  float dn = (roof ? 0.5 * W - abs(y) : stand && fract(sd * 3.7) < 0.5 ? 0.5 * W - y : y + 0.5 * W), ob = dusk * exp(-dn / (0.30 * W)) * f0; B *= 1.0 - 0.45 * ob; burn = max(burn, ob);
  // резьба: видна, пока точка рисунка шире двух-трёх точек кадра
  float cut = smoothstep(2.0, 6.0, 1.0 / max(max(gt.x, gt.y), 1e-4)); if (cut > 0.0 && vUV.x < 1.5) { vec2 c = woodCarve(tx, tone) * step(vec2(4e-3), gt); c *= smoothstep(0.20, 0.42, abs(c.x) + abs(c.y)) * (roof ? 0.3 : 1.0) * (1.0 - 0.45 * smoothstep(8.0, 24.0, 1.0 / max(max(gt.x, gt.y), 1e-4))); B *= clamp(1.0 + cut * 2.4 * (c.y * max(S.y, 0.35) - c.x * dot(S, T)), 0.35, 1.7); }
  #endif
  float Al = mix(mix(0.16, 0.62, night), mix(0.40, 0.56, night), 1.0 - smoothstep(0.2, 0.45, B)) * (0.65 + 0.7 * sheen), Ad = mix(0.42, 0.16, night) * smoothstep(0.05, 0.4, B);
  B *= 1.0 - 0.65 * hole; B += (gr.x * Al - gr.y * Ad) * (1.0 - 0.7 * hole); B *= 1.0 - 0.45 * gr.z;
  #ifdef HOUSE
  // щель между досками, стык и гвозди парой по обе стороны стыка
  float gw = 0.32, gap = clamp(gw / gv - (0.5 * W - abs(y)) / gv + 0.5, 0.0, 1.0) * min(1.0, 2.0 * gw / gv);
  // рубка в обло: у угла стены через венец выходит торец бревна — годовые кольца, трещина от сердца
  if (PM == 5 && !tile && !stand && !flat_ && !roof && beam < 0.5 && side < 0.5 && W / gv > 5.0 && mod(floor(v / W), 2.0) < 0.5) {
    float ed = woodEnd(tx); if (abs(ed) < 3.0) {
      vec2 c = vec2(abs(ed) * 2.4 - 3.4 + 0.5 * (sd - 0.5), y * 1.04), o = 0.5 * vec2(bqh(vec2(sd * 91.0, 1.0)), bqh(vec2(sd * 57.0, 2.0))) - 0.25; float r = length(c), R = 3.35, an = atan(c.y - o.y, c.x - o.x), rr = length(c - o) * (1.0 + 0.05 * sin(an * 3.0 + sd * 40.0));
      float rw = 0.42 * exp2(max(0.0, ceil(log2(gv * 3.0 / 0.42)))), rg = clamp(0.24 * rw / gv + 0.5 - abs(fract(rr / rw) - 0.5) * rw / gv, 0.0, 1.0), in_ = clamp((R - r) / gv + 0.5, 0.0, 1.0), crk = clamp((0.16 * (R - r) + 0.1 - abs(sin(an - sd * 6.28)) * r) / gv + 0.5, 0.0, 1.0) * step(cos(an - sd * 6.28), 0.0);
      float A = al * mix(0.42 + 0.60 * Ld, 0.34 + 0.24 * Ln, night) * (1.0 - 0.30 * smoothstep(0.55, 1.0, r / R)) * (1.0 - 0.42 * rg) * (1.0 - 0.8 * crk);
      B = mix(B * (1.0 - 0.75 * clamp((R + 0.7 - r) / 0.7, 0.0, 1.0)), A, in_); gap *= 1.0 - in_; je = 50.0;
    }
  }
  if (!tile && !straw) { gap = max(gap, clamp((0.22 - je) / gu + 0.5, 0.0, 1.0) * min(1.0, 0.44 / gu)); if (beam < 0.5 && W / gv > 14.0) { vec2 nl = vec2(je - 2.6, abs(y) - 0.24 * W); B = mix(B, nl.y + nl.x < -0.1 ? 0.5 * B + 0.3 : 0.06, clamp((0.52 - length(nl)) / max(gu, gv) + 0.5, 0.0, 1.0)); } }
  B *= 1.0 - (beam > 0.5 || straw ? 0.0 : 0.8) * gap;
  #endif
  if (pale > 0.0) B = mix(B, mix(0.34 + 0.62 * Ld, 0.42 + 0.24 * Ln, night), pale);                          // краска поверх досок
  burn = max(burn * (1.0 - pale), mix(0.4 * dusk, 0.6, night) * (1.0 - 0.7 * pale));
  // огонь: пока срез идёт сверху, доска чернеет с краёв внутрь; уголь трескается квадратами, в трещинах — жар той же краски, что и срез
  if (uBurn > 0.5 && BK > 0.0 && vBurn.w > -0.5) {
    float live, left = burnLeft(vBurn, vW.xz + uWorld, live), g = max(gu, gv), z = exp2(max(0.0, ceil(log2(g * 5.0 / 2.5)))), ed = min(0.5 * W - abs(y), je) / (0.5 * W);
    float go = smoothstep(0.0, 0.5, BK) * (1.4 - 1.25 * smoothstep(4.0, 80.0, left)) - ed + 0.6 * (mvn(vec2(u, v) * 0.22) - 0.5), coal = smoothstep(0.0, 0.10, go), hot = coal * (1.0 - smoothstep(2.0, 38.0, left)) * live;
    float singe = smoothstep(-0.5, 0.0, go) * (1.0 - coal); B *= 1.0 - 0.6 * singe; burn = max(burn, singe);
    vec2 cq = vec2(u / 3.9, v / 2.5) / z + 0.9 * vec2(mvn(vec2(u, v) * 0.21 / z), mvn(vec2(v, u) * 0.21 / z + 9.0)); cq.x += bqh(vec2(floor(cq.y), 4.0)); vec2 cc = floor(cq), cf = 0.5 - abs(fract(cq) - 0.5);       // кубик угля: ряд за рядом, вразбежку
    float cr = min(cf.x * 3.9, cf.y * 2.5) * z / g, own = bqh(cc), ht = hot - 0.25 - 0.7 * bqh(cc + 3.0) + 0.12 * sin(uFront * 0.8 + own * 6.3);
    if (ht > 0.0 && cr < 0.4 + 1.6 * ht) return cutInk(vW, vBurn.y, o0.b);
    B = mix(B, (0.05 + 0.13 * own + 0.12 * (cf.y - cf.x)) * (cr < 0.8 ? 0.25 : 1.0), coal); burn = mix(burn, 0.0, coal);
  }
  #ifndef HOUSE
  if (pole || vPat.x < 500.0) return mcode(B, 2, o0.b, 0.51 + 0.24 * burn);                                                    // столб линии неба: неба вокруг себя не ведёт
  #endif
  return mcode(B, 2, o0.b, 0.76 + 0.24 * burn);
}
`;
const PRINT = `
const vec3 WOOD_BROWN = vec3(92.0, 68.0, 46.0) / 255.0;
vec3 woodPrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) {
  float t = s.r * mix(1.0, 0.70, 1.0 - exp(-z / uFogD)), b = clamp((s.a > 0.755 ? s.a - 0.76 : s.a - 0.51) / 0.24, 0.0, 1.0);                                              // даль гасит, но вещь остаётся ориентиром
  return mix(mix(NIGHT, BONE, t), t < 0.3 ? mix(NIGHT, WOOD_BROWN, t / 0.3) : mix(WOOD_BROWN, BONE, (t - 0.3) / 0.7), b);
}
`;
// ── ДЕРЕВО ФОРМОЙ ── шатровая церковь (ringthings.js) и столбы линии неба (skyline.js) собраны из граней. woodMark метит грани с i0: каждой — её место вдоль и поперёк волокна, от середины, в свободную
// графу узора (штрих её не читает: картина без рисовки та же). Волокно — по длинной стороне: у бревна вдоль бревна, у столба вдоль столба; у гладкой — одна метка: кругляк. kind — BUILT или POLE (у столба неба
// вокруг себя нет). woodOut(m, sig) — помеченное из общего набора вынимает своим (sig — подписи огня этого набора): отдаёт { pos, nrm, att, pat, idx, burn } или null
export const BUILT = 1000, POLE = 2000;
export function woodMark(m, i0, kind = BUILT) {
  const { p, n, q, i: I } = m;
  for (let t = i0; t < I.length;) {
    const b = I[t], V = new Set(); do { V.add(I[t]).add(I[t + 1]).add(I[t + 2]); t += 3; } while (t < I.length && I[t] === b);
    const L = [...V], nx = n[b * 3], ny = n[b * 3 + 1], nz = n[b * 3 + 2], h = Math.hypot(nx, nz); if (L.some(k => Math.abs(n[k * 3] - nx) + Math.abs(n[k * 3 + 1] - ny) + Math.abs(n[k * 3 + 2] - nz) > 1e-4)) { for (const k of L) { q[k * 4] = kind; q[k * 4 + 1] = 0; } continue; }
    const T = h > 0.05 ? [nz / h, 0, -nx / h] : [1, 0, 0], B = [ny * T[2], nz * T[0] - nx * T[2], -ny * T[0]], c = [0, 0, 0]; for (const k of L) for (let j = 0; j < 3; j++) c[j] += p[k * 3 + j] / L.length;
    const at = L.map(k => { const x = p[k * 3] - c[0], y = p[k * 3 + 1] - c[1], z = p[k * 3 + 2] - c[2]; return [x * T[0] + z * T[2], x * B[0] + y * B[1] + z * B[2]]; }), wide = Math.max(...at.map(v => Math.abs(v[0]))) >= Math.max(...at.map(v => Math.abs(v[1])));
    L.forEach((k, r) => { q[k * 4] = kind + at[r][wide ? 0 : 1]; q[k * 4 + 1] = at[r][wide ? 1 : 0]; });
  }
}
export function woodOut(m, sig = null) {
  const O = { pos: [], nrm: [], att: [], pat: [], idx: [], burn: [] }; let fire = null, made = 0; if (sig) { fire = []; for (const s of sig) for (const v of s) fire.push(v); }
  for (const set of m.done ? [...m.done, m] : [m]) {                                  // большой набор закрыт кусками (mesh.js seal): у каждого номера свои
  const { p, n, a, q, i: I } = set, keep = [], at = new Map(), was = made;
  for (let t = 0; t < I.length; t += 3) {
    const b = I[t] * 4; if (!(q[b] > BUILT / 2 && q[b + 2] === 0 && q[b + 3] === 0)) { keep.push(I[t], I[t + 1], I[t + 2]); continue; }
    for (let r = t; r < t + 3; r++) { const k = I[r]; let v = at.get(k); if (v === undefined) { at.set(k, v = made++); for (const [to, from, w] of [[O.pos, p, 3], [O.nrm, n, 3], [O.att, a, 4], [O.pat, q, 4], ...(fire ? [[O.burn, fire, 4]] : [])]) for (let c = 0; c < w; c++) to.push(from[k * w + c]); } O.idx.push(v); }
  }
  if (made > was) set.i = keep;
  }
  if (!O.idx.length) return null; const f = v => new Float32Array(v);
  return { pos: f(O.pos), nrm: f(O.nrm), att: f(O.att), pat: f(O.pat), idx: new Uint32Array(O.idx), ...(fire ? { burn: f(O.burn) } : null) };
}
// НОЧНОЕ НЕБО У ВЕЩИ (over): на ранних оттисках «Ста видов Эдо» в ночном небе видно волокно доски, с которой печатали. Вещь в нём — сучок: волокно её обтекает. Только ночью и только рядом;
// кладётся точкой, как всё небо. Где вещь — маской в восьмую кадра, размытой: слои неба (по высоте над горизонтом) она раздвигает, и они сходятся за ней
const MASK = `
void main() { ivec2 a = ivec2(gl_FragCoord.xy) * 8; float n = 0.0; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { vec4 s = texelFetch(uScene, inFrame(a + ivec2(i, j) * 2 + 1), 0); n += int(s.g * 255.0 + 0.5) == 14 && s.a > 0.755 ? 1.0 : 0.0; } o = vec4(n / 16.0); }
`;
const SOFT = `
uniform sampler2D uFrom; uniform vec2 uStep;
void main() { vec2 q = gl_FragCoord.xy / vec2(textureSize(uFrom, 0)); float n = texture(uFrom, q).r * 0.18; for (int i = 1; i < 6; i++) { float w = exp(-0.11 * float(i * i)) * 0.18; n += w * (texture(uFrom, q + uStep * float(i)).r + texture(uFrom, q - uStep * float(i)).r); } o = vec4(n); }
`;
const OVER = `
uniform sampler2D uWoodAt; uniform float uWoodTick;
// слой неба в точке: высота над горизонтом, чуть волной, и подъём над вещью — слои поднимаются к ней, переваливают через верх и сходятся за ней
float woodSky(vec2 px, out float m) { vec3 v = normalize(rayOf(px)); m = texture(uWoodAt, px / uRes).r; float az = atan(v.x, v.z), y = asin(clamp(v.y, -1.0, 1.0)); return y * 44.0 - 17.0 * m + 0.9 * sin(az * 5.0 + y * 6.0) + 0.45 * sin(az * 13.0 - y * 9.0); }
vec4 woodOver(ivec2 p, vec4 s, float d, float z) {
  if (uNightK < 0.05 || abs(uTick - uWoodTick) > 0.5 || d < 1.0) return vec4(0.0);
  vec2 c = vec2(p) + 0.5; float m, m1; if (texture(uWoodAt, c / uRes).r < 0.012 || skyInk(p, rayOf(c)) != 0) return vec4(0.0); float F = woodSky(c, m);                          // луну и нитку огня не трогает
  float g = max(length(vec2(woodSky(c + vec2(1.0, 0.0), m1) - F, woodSky(c + vec2(0.0, 1.0), m1) - F)), 1e-4), n = floor(F + 0.5), own = h12(vec2(n, 7.0)), az = atan(rayOf(c).x, rayOf(c).z);
  float cv = clamp((0.35 + 0.65 * own) * smoothstep(0.25, 0.75, 0.5 + 0.5 * sin(az * floor(4.0 + 5.0 * own) + own * 40.0)) * 1.1 - abs(F - n) / g + 0.5, 0.0, 1.0);
  return vec4(BONE, 0.42 * cv * uNightK * smoothstep(0.012, 0.16, m));
}
`;
export default { id: 2, name: 'wood', ink: INK, print: PRINT, over: OVER, passes: { woodMask: MASK, woodSoft: SOFT },
  pre(K, F) {
    if (!((F.now && F.now.night) > 0.05)) return null; const w = Math.ceil(K.R.w / 8), h = Math.ceil(K.R.h / 8), a = K.buf('woodA', w, h), b = K.buf('woodB', w, h);
    K.run('woodMask', a, F); for (const r of [1, 2.2]) { K.run('woodSoft', b, F, { uFrom: a }, { uStep: [r / w, 0] }); K.run('woodSoft', a, F, { uFrom: b }, { uStep: [0, r / h] }); }
    return { pics: { uWoodAt: a }, nums: { uWoodTick: (F.tick || 0) % 216000 } };
  } };
