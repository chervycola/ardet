// ═══════════════════════════════════════
// КРАСНЫЙ ПОЛДЕНЬ НА ЛИСТЕ — как киноварь берёт оттиск (врезка в render.js POST_FS; когда и сколько — noonplan.js). Мир напечатан чёрным по бумаге, под чёрным — красное, и оно выходит наружу.
//   Красное идёт не заливкой, а своей дорогой: по небу — от солнца, по земле — от дальнего к ближнему, сперва в низины, по стенам — снизу вверх, как вода в половодье; последним остаётся пятачок
//   под ногами. Край волокнистый: краска бежит по волокнам рыхлой бумаги. Каждый удар оставляет на листе кольцо — докуда дошло; к концу по ним видно, сколько раз оно бралось.
//   Чёрное не тает, а рвётся, как афиша со стены: по небу трещины расходятся от солнца, на домах оно виснет клочьями, и у клочьев белый рваный край — голая бумага. Тень держится дольше света,
//   контур — дольше всего. На ударе вся чёрная форма съезжает с красной, и с той стороны, откуда она съехала, тоже видна бумага.
//   Уходит полдень иначе: чёрная форма печатается обратно каплями, от подошв вверх, — секунд десять мир стоит чёрным по красному; потом красное отходит, ровно, от ног к горизонту и от земли к небу.
//   В доме его нет, но из окна видно: красное — только за стёклами.
//   Тёплое, голубое в луже, тень руки на стене и экран, который «поправил» небо, полдень не берёт; лицо солнца — одной линией (sunface.js).
// Полудня нет — ни одной лишней выборки: кадр точка в точку прежний.
// ═══════════════════════════════════════
import { RINGS } from './noonplan.js';
const f = v => { const s = String(+v.toFixed(7)); return /[.e]/.test(s) ? s : s + '.0'; };

export const NOON_DECL = `
uniform vec4 uNoon;                                          // красный полдень (noonplan.js): докуда доходило; уход, 0…1; на сколько точек съехала чёрная форма
uniform vec4 uNoonE;                                         // глаз в мире: x, высота над подошвой, z; хватка чёрного
uniform vec4 uNoonO, uNoonB;                                 // глаз от места, где застал удар (x, z); ложатся ли кольца; насколько странник в доме | стены дома от глаза: x0, z0, x1, z1
// луч v, точка от глаза w: x — когда красное дойдёт сюда, 0…1; yz — место в мере разрыва: поперёк часто, вдоль редко
vec3 noonWhen(vec3 v, vec3 w, bool air) {
  if (air) {
    float a = acos(clamp(dot(v, uFace[2]), -1.0, 1.0)) / 3.14159265; vec2 c = vec2(atan(dot(v, uFace[1]), dot(v, uFace[0])) / 6.2831853 * 64.0, a * 9.0);
    return vec3(0.04 + 0.54 * pow(a, 0.85) + 0.17 * (snz(c * vec2(0.5, 0.7) + 7.0) - 0.5) * smoothstep(0.01, 0.2, a), c);
  }
  vec2 m = uNoonE.xz + w.xz, g = m / 71.0; float y = uNoonE.y + w.y, x = min(log(max(length(w.xz + uNoonO.xy), 6.0) / 6.0) / 6.4, 1.0);
  return vec3(0.04 + 0.62 * (1.0 - pow(x, 0.8)) + 0.11 * y / (10.0 + abs(y)) + 0.2 * smoothstep(14.0, 230.0, y) + 0.03 * sin(g.x + 1.7 * sin(g.y * 0.83)) * sin(g.y + 1.3 * sin(g.x * 0.61 + 2.0)),
    vec2(m.x * 0.8 + m.y * 0.6, y * 0.8 + (m.y * 0.8 - m.x * 0.6) * 0.2) / vec2(10.0, 30.0));
}
`;

// на ударе чёрная форма съезжает с красной: p — откуда берётся чёрное, p0 — где стоит красное. Тёплое — третья форма, оно на месте
export const NOON_KICK = `
  ivec2 p0 = p; bool kick = uNoon.z != 0.0 || uNoon.w != 0.0;
  if (kick) {
    ivec2 pk = clamp(p - ivec2(floor(uNoon.zw * (uRes.y / 540.0) * (0.75 + 0.25 * sin(float(p.y) * 0.043 + uNoon.z * 9.0)) + 0.5)), ivec2(0), mx);
    float g0 = texelFetch(uScene, p0, 0).g, gk = texelFetch(uScene, pk, 0).g;
    if (!(g0 > 0.5 && g0 < 0.9) && !(gk > 0.5 && gk < 0.9)) p = pk;
  }
`;

export const NOON_PRINT = `
  if (uAir.w > 0.0) {
    vec3 was = col;                                                              // тёплое считается вместе со всеми — соседям по четвёрке точек нужен верный наклон, — а печатается как было
    bool palm = code > 0.235 && code < 0.265 && !edge, own = code > 0.42 && code < 0.44 && !edge;             // тень не от солнца; экран, который «поправляет» небо
    float n = uAir.w, K = 540.0 / uRes.y, L = code > 0.3 && code < 0.9 ? 1.0 : code > 0.1 && code < 0.3 ? 0.0 : lum;
    vec3 v0 = normalize(uCamRot * vec3(((vec2(p0) + 0.5) / uRes * 2.0 - 1.0) * uTan, 1.0));
    float d0 = texelFetch(uDepth, p0, 0).r; bool air = d0 >= 1.0; vec3 w = v0 * (air ? 0.0 : uNear * uFar / (uFar - d0 * (uFar - uNear)) / dot(v0, uCamRot[2])), N = cross(dFdx(w), dFdy(w)); N /= max(length(N), 1e-9);
    vec2 b0 = dirQ(v0).xy * K; float dot0 = nz(b0 + 17.0), f = 1.0; bool ink = col.r < 0.5, film = code > 0.68 && code < 0.7, calm = false;      // film — бензин на воде: его краски темнее половины, но это не чёрное, и рваться с первой секунды им рано; calm — красное сюда ещё не дошло
    if (uNoon.y > 0.0) {
      // уход: сперва чёрная форма ложится обратно — каплями, от подошв вверх; потом красное отходит ровно, от ног к горизонту и от земли к небу; последним отпускает солнце
      float o = uNoon.y, y = uNoonE.y + w.y, a = acos(clamp(dot(v0, uFace[2]), -1.0, 1.0)) * 57.2958;
      float R = air ? 0.54 + 0.18 * clamp(v0.y * 1.3, 0.0, 1.0) + 0.14 * exp(-a * a / 700.0) : 0.3 + 0.09 * min(log(max(length(w.xz + uNoonO.xy), 24.0) / 24.0) / 5.0, 1.0) + 0.16 * smoothstep(0.0, 230.0, y), back = smoothstep(R, R + 0.14, o); bool drop = false;
      if (ink && !air && L < 0.3 && back < 1.0) {
        float tw = floor(atan(N.x, -N.z) / 0.785398 + 0.5) * 0.785398;       // на стене капля круглая, куда бы стена ни смотрела, и чуть вытянута вниз
        vec2 m = uNoonE.xz + w.xz; if (abs(N.y) < 0.6) m = vec2(dot(m, vec2(cos(tw), sin(tw))), y * 0.72);
        for (int i = 0; i < 2; i++) { vec2 g = m / 8.0 + float(i) * vec2(0.5, 0.43), c = floor(g), q = fract(g) - 0.5 - 0.3 * (vec2(hash(c + 3.3), hash(c + 8.1)) - 0.5); if (length(q) + 0.2 * (snz(b0 / 2.6) - 0.5) < 0.7 * sqrt(clamp((o - 0.01 - 0.11 * hash(c + float(i) * 7.0) - 0.17 * smoothstep(4.0, 170.0, y)) / 0.08, 0.0, 1.0))) drop = true; }
      }
      f = drop ? 0.0 : 1.0 - back; if (!drop && dot0 >= back) col = CINN;
    } else if (n > 0.995) col = CINN;
    else {
      vec3 W = noonWhen(v0, w, air); float T = W.x, gT = clamp(fwidth(T), 1.5e-4, 3e-3) / K, crack = 0.0, rag = 0.0, fib = 0.5, wick = 0.0, sN = (n - T) / gT, sM = (uNoon.x - T) / gT;
      // чёрное трескается: трещина — где шум проходит через середину; от неё в стороны чёрное держится всё дольше, края рвутся вдоль
      if (n > T - 0.05 && n < T + (air ? 0.5 : 0.9) * uNoonE.w) { rag = snz(W.yz * vec2(6.0, 1.6) * (air ? 1.0 : exp2(clamp(floor(log2(130.0 / length(w))), 0.0, 3.0))) + 19.0) - 0.5; crack = abs(2.0 * snz(W.yz) - 1.0) * 0.74 + abs(rag) * 0.52;
        if (air && W.z < 1.2) { float k = smoothstep(0.35, 1.2, W.z); crack = mix(0.24 * abs(2.0 * snz(vec2(dot(v0, uFace[0]), dot(v0, uFace[1])) * 17.0 + 9.0) - 1.0), crack, k); rag *= k; } }      // у самого солнца — ещё не трещины, а пятно
      // и держится дольше: глухая тень — дольше света, контур — дольше всего; уходит клочьями
      float core = crack * crack * crack * (1.0 + 1.5 * rag), keep = air ? 0.012 + 0.13 * crack + 0.22 * core + 0.05 * rag : 0.13 + 0.24 * crack + 0.3 * core + 0.06 * rag, H = T + uNoonE.w * keep, hold = uNoonE.w * (keep - (air ? 0.0 : L * (0.1 + 0.18 * crack))) + 0.05 * clamp(thB - L, 0.0, 1.0) * smoothstep(0.02, 0.2, L);
      vec2 gH = vec2(dFdx(H), dFdy(H)); float lH = max(length(gH), 2e-4), px = min(lH, 0.012) / K;
      // бумага рыхлая: волокна лежат в три стороны, и у любого края краска бежит по ним
      if (min(abs(sN), abs(sM)) < 56.0 || abs(n - T - hold) < 4.0 * px) {
        float side = nz(floor(b0 / 23.0) + 11.0); vec2 fd = side < 0.45 ? vec2(1.0, 0.0) : side < 0.6 ? vec2(0.5, 0.866) : vec2(-0.5, 0.866); float fb = dot(b0, vec2(-fd.y, fd.x));
        fib = snz(vec2(dot(b0, fd) / 13.0 + fb * 0.21, fb / 1.6) + 47.0); wick = (fib - 0.5) * 20.0 + 40.0 * max(0.0, fib - 0.76) / 0.24; sN += wick; sM += wick;
      }
      bool red = sN > 0.0; calm = film && !red; bool held = ink && n + (fib - 0.5) * 4.0 * px < T + hold; f = max(clamp((n - T - 0.06) / 0.3, 0.0, 1.0), smoothstep(0.9, 0.995, n));
      if (held && (red || !air)) col = NIGHT;
      else if (red) {
        col = CINN;                                                             // кольца прежних ударов
        float i = floor((-${f(RINGS.b)} + sqrt(max(0.0, ${f(RINGS.b * RINGS.b)} - ${f(4 * RINGS.a)} * (${f(RINGS.c)} - T)))) / ${f(2 * RINGS.a)} + 0.5), P = ${f(RINGS.c)} + ${f(RINGS.b)} * i + ${f(RINGS.a)} * i * i;
        if (uNoonO.z > 0.5 && i >= 0.0 && P < uNoon.x - 0.001 && abs((P - T) / gT + wick * 0.2) < 0.7 && nz(floor(b0 / 6.0) + 5.0) < 0.72 - 0.72 * smoothstep(0.93, 0.995, n)) col = NIGHT;
        // где чёрное оторвалось клочьями, край рваный и белый — голая бумага; толще с той стороны, куда рвали. Первые трещины — ещё не разрыв, у них края нет
        if (ink && L < 0.3 && (n - H) / lH * K < 7.6 && lH < 0.04 && (air || abs(N.y) < 0.6)) { float wide = smoothstep(air ? 0.12 : 0.15, air ? 0.22 : 0.25, keep) * mix(0.7, 5.5, smoothstep(-0.2, 0.9, dot(gH, vec2(0.45, 0.89)) / lH)); if (wide > 0.25 && (n - H) / lH * K < wide * (0.35 + fib)) col = BONE; }
      } else {                                                                  // впереди фронта красное проступает точками — первые, ещё до удара, на чёрном у самого солнца; где отступило — следы и подсохшая кайма
        float q = clamp(1.0 - (T - n) / 0.17, 0.0, 1.0), dew = (ink ? 0.05 * q * q * q * (1.0 - smoothstep(0.08, 0.24, uNoon.x)) : 0.1 * q * (1.0 - q)) * smoothstep(0.0, 0.05, n); if (!air && sM > 0.0) dew = max(dew, 0.06);
        if (nz(floor(b0 * 0.5) + 17.0) < dew || (!air && abs(sM) < 1.1)) col = CINN;
      }
      // съехало — и там, где чёрное лежало, тоже на миг бумага
      if (kick && !air && !ink && n < H) { vec4 s0 = texelFetch(uScene, p0, 0); if (s0.b > 0.002 && ((s0.g > 0.1 && s0.g < 0.3) || (s0.g < 0.1 && s0.r <= min(0.3, nz(dirQ(v0).xy))))) col = BONE; }
    }
    if (edge && f > 0.0) { float z = uNear * uFar / (uFar - d * (uFar - uNear)); col = hash(floor(vec2(p) / 3.0) + 4.1) < mix(1.0, rimE ? 0.8 * exp(-z / (190.0 * (1.0 + 0.12 * uFaceK.w))) : 0.0, f) ? NIGHT : uNoon.y > 0.0 ? col : CINN; }      // остаются очерки вещей; буквы на досках очерка не имеют — мир на минуту не текст
    if (palm) col = NIGHT; if (own) col = BONE;
    // лицо — одной линией: виток за витком от кончика носа, черты — её толщиной (Клод Меллан, «Плат Вероники», 1649)
    float c = dot(v0, uFace[2]);
    if (air && c > 0.2 && col == CINN) {
      vec2 q = vec2(dot(v0, uFace[0]), dot(v0, uFace[1])) / (c * uFaceK.x); float r = length(q);
      if (max(abs(q.x), abs(q.y)) < 2.2) { float s = fract(r * uFaceK.y - atan(q.y, q.x) / 6.2831853), k = texture(uFaceT, q / 4.4 + 0.5).r; if (abs(s - 0.5) < 0.46 * k * f * uFaceK.z) col = NIGHT; }
    }
    if (warm || calm || (uNoonO.w > 0.0 && !air && w.x > uNoonB.x && w.x < uNoonB.z && w.z > uNoonB.y && w.z < uNoonB.w && nz(b0 + 3.0) < uNoonO.w)) col = was;      // в комнате полдня нет: он за окном
  }
`;
