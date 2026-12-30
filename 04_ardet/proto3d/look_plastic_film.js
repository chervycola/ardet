// ═══════════════════════════════════════
// ЗАЩИТНАЯ ПЛЁНКА (вход в кольцо 9; look_plastic.js) — в такте сборки на кадре лежит плёнка, на ней тот же кадр растром, двумя красками, как печатали раньше. Уголок поддевают, он ложится
// обратно, и плёнку стягивают наискось за две секунды: под ней гладкое. Край плёнки — светлый завиток с тенью. «Меньше движения» — точки тают на месте.
//   Глаз привыкает: после чёрной страны белый лист светлеет не вдруг, а за всю сборку — кадр не вспыхивает.
//   Приходит только из кольца 8: шов домой, на сторону и из-за огня — обычный.
// ═══════════════════════════════════════
export const PEEL = { LIFT: 0.55, GO: 1.05, SEC: 2.0, EDGE: 300, ALL: 3.9, DARK: [0.24, 0.5] };      // секунд с начала сборки: поддели уголок, потянули; сколько тянут; ближе EDGE к краю — вошли не из кольца 8; за сколько светлеет кадр и с чего начинает — днём и ночью; огонь светит сразу
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// докуда отошла плёнка, 0…1: уголок поднялся, лёг, и потянули; u — секунд от начала
export const peelAt = u => (u < PEEL.LIFT ? 0 : u < PEEL.GO ? 0.10 * Math.sin(Math.PI * (u - PEEL.LIFT) / (PEEL.GO - PEEL.LIFT)) : ease((u - PEEL.GO) / PEEL.SEC));
// st — что было кадром раньше (null — рисовка только что вошла); отдаёт { t0, on, nums }
export function filmOf(st, F) {
  const t = (F.tick || 0) / 60, s = F.seam, turning = !!s && s[2] > 1.4 && s[2] < 1.999, edge = F.rim ? Math.max(Math.abs(F.rim[0]) - F.rim[2], 0) ** 2 + Math.max(Math.abs(F.rim[1]) - F.rim[3], 0) ** 2 : 0;
  // первый кадр рисовки — в такте сборки: ткань ещё поворачивается или (в «меньше движения» поворот — два кадра) уже собирается блоками
  if (!st) st = { t0: (turning || (!!s && !!F.wake && F.wake[1] > 1.5)) && F.rim && F.rimR - Math.sqrt(edge) > PEEL.EDGE ? t : null, on: false, nums: null };
  const u = st.t0 === null ? 1e9 : t - st.t0; st.on = u >= 0 && u < PEEL.ALL; if (!st.on) return st;
  const calm = !!(F.now && F.now.calm), dark = PEEL.DARK[0] + (PEEL.DARK[1] - PEEL.DARK[0]) * Math.min(1, (F.now && F.now.night) || 0); st.nums = { uPeel: calm ? 0 : peelAt(u), uMelt: calm ? ease(u / (PEEL.GO + PEEL.SEC)) : 0, uTurn: turning ? s[2] : 0, uSeen: dark + (1 - dark) * Math.min(1, u / PEEL.ALL) };
  return st;
}
export const FILM = `
uniform sampler2D uPic; uniform float uPeel, uMelt, uTurn, uSeen;
float yOf(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
// насколько глаз привык: огня это не касается
vec4 seen(vec3 c) { return vec4(c * (c.r > 0.6 && c.b < 0.35 ? 1.0 : uSeen), 1.0); }
vec3 pic(vec2 q) { return texelFetch(uPic, inFrame(ivec2(q)), 0).rgb; }
float dots(vec2 q, float a, float c, float v) { vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) / c, f = fract(r) - 0.5; float t = 0.5 + 0.25 * (cos(6.2831853 * f.x) + cos(6.2831853 * f.y)); return smoothstep(-0.12, 0.12, v - t); }
// тот же кадр на плёнке: чёрная форма и форма МГЛЫ, каждая своим растром; тёплое — сплошь
vec3 screen(vec2 q) {
  float c = max(4.0, floor(uRes.y / 120.0)); vec3 a = pic(q), m = a; vec2 g = (floor(q / c) + 0.5) * c; m = 0.25 * (pic(g + vec2(-c, 0.0) * 0.3) + pic(g + vec2(c, 0.0) * 0.3) + pic(g + vec2(0.0, c) * 0.3) + pic(g - vec2(0.0, c) * 0.3));
  if (a.r > 0.6 && a.b < 0.35) return a.g < 0.38 ? CINN : CANDLE; float y = yOf(m) / yOf(BONE), k = clamp(1.0 - y * 1.06, 0.0, 1.0);
  vec3 o = BONE * 0.97; o = mix(o, MIST * 1.35, dots(q + 3.0, 1.31, c, k * 1.15) * 0.85); return mix(o, NIGHT, dots(q, 0.785, c, k * 0.92 + 0.02));
}
void main() {
  vec2 fc = gl_FragCoord.xy; bool turning = uTurn > 0.001; float hw = uRes.x * 0.5, cz = turning ? cos(3.14159265 * uTurn) : 1.0, x = (fc.x - hw) / max(abs(cz), 1e-3); if (turning && abs(x) > hw) { o = vec4(NIGHT, 1.0); return; } if (turning) fc.x = hw + (cz < 0.0 ? -x : x);
  if (uMelt > 0.0 || uPeel >= 1.0) { o = seen(mix(screen(fc), pic(fc), max(uMelt, step(1.0, uPeel)))); return; }
  // тянут из правого нижнего угла к левому верхнему: s — вдоль, 0 у угла; ось завитка — at
  vec2 dir = normalize(vec2(-uRes.x, uRes.y * 1.15)), from = vec2(uRes.x, 0.0); float len = dot(vec2(0.0, uRes.y) - from, dir), s = dot(fc - from, dir), g = dot(fc - from, vec2(dir.y, -dir.x)) / uRes.y, R = 0.046 * length(uRes) * (0.80 + 0.30 * smoothstep(-0.9, 0.9, g)) * (0.75 + 0.35 * uPeel), at = uPeel * (len + 3.4 * R) - (uPeel > 0.0 ? 0.0 : 1e5), e = s - at - 0.10 * uRes.y * g * g * min(1.0, uPeel * 3.0);
  vec3 col; float back = 0.0;
  if (e < -R) { col = pic(fc); col = mix(col, NIGHT, 0.42 * smoothstep(-R * 2.6, -R, e) * smoothstep(-R * 0.6, -R * 1.05, e)); }                      // открылось гладкое; на нём — тень завитка
  else if (e < R) {                                                                                                                                   // завиток: изнанка плёнки, круглая
    float a = asin(clamp(e / R, -1.0, 1.0)), lit = 0.60 + 0.40 * cos(a + 0.75); vec2 src = fc + dir * R * (1.5707963 - 2.0 * a); vec3 see = 0.25 * (pic(src) + pic(src + 5.0) + pic(src - 5.0) + pic(src + vec2(5.0, -5.0))); col = mix(BONE * 0.97, see, 0.20) * lit; col = mix(col, BONE, 0.75 * smoothstep(0.93, 1.0, cos(a + 0.55)));
  } else { col = screen(fc); col = mix(col, NIGHT, 0.36 * smoothstep(R * 1.9, R, e) * step(0.0001, uPeel)); col = mix(col, BONE, 0.10); }                                      // ещё лежит
  o = seen(col);
}
`;
