// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦО 2 · Погашен (юг, конец IV века). Путь «Унесённый огонь», станция 4. Общее — roadkit.js
//   На деле: огонь Весты в круглом храме на Форуме хранили жрицы. В 382 году Грациан снял с них казённые деньги, в 391-м Феодосий закрыл храмы; год 394, когда огонь погас, — принятый, а не записанный: прямого
//   источника нет, и как гасили, не сказано нигде. Есть рассказ о последней весталке, старухе, которую выгнали из храма (Зосим V, 38); историки ему верят не очень (А. Кэмерон, «Последние язычники Рима»). Погас
//   сам — раньше это была беда: виновную секли, а огонь добывали заново трением. Воду Весте носили в сосуде с узким дном, который не поставишь: поставить её на землю был грех (Сервий к «Энеиде» XI, 339).
//   Здесь: на бугре у дороги, через неё от Фаросского маяка, круглый храмик, в середине очаг — холодный и мокрый. Рядом обыкновенное ведро, оно-то стоит; лужа натекла на ступени, с края капает. Сосуд с острым
//   дном лежит на солнце между колоннами: стоять он не умеет. От очага к одной колонне — капли масла. За ней, откуда очага не видно, в глиняной плошке живой язычок: кто-то успел, и плошек там уже несколько.
//   С поля дует, огонь жмётся к камню. Встал так, что заслонил его собой, — выпрямился. Отошёл — опять прижался. Не гаснет. На той же колонне повязана белая шерстяная лента, какие носили весталки: по ней видно
//   и колонну, и откуда дует.
//   Загорелось кольцо — рушится крыша, за ней балка, с колонн летят барабаны. Остаются три колонны с куском карниза, как сейчас на Форуме (там их сложили заново в 1930-х); ведра нет, лужа высохла. Язычок горит,
//   и на два шага вокруг от него светло.
//   Наше: ведро, лужа, лампа, лента и ветер; храм в два с половиной раза меньше, колонн десять, а не двадцать, и внутренней стены нет.
// Почему на западной обочине: маяк в трёх с половиной сотнях единиц к востоку от дороги, и на восточной он вставал у храма из крыши, куда его вдоль неё ни сдвинь, — менялось только, с какого места. Здесь за
// храмом небо. Ближе к дороге нельзя: крылья ступеней перегородят прямой ход от городка на юг (x = 12674).
// Свои оси: ноль — очаг, +x — в поле, откуда дует; угол считается от +x к +z, вход — ENT. В мире храм повёрнут на TURN: вход смотрит на дорогу, к идущему из городка. Чистый модуль (test/way3_vesta.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt, timeOf } from './burn.js';
import { cl, mix, smooth, roll, sound, hit } from './roadkit.js';
const TAU = Math.PI * 2, RAD = Math.PI / 180, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.9, code: C.CANDLE, emis: 2 }, WET = { tone: 0.4, code: C.WATER, emis: 0 };

// меры: RP — цоколь, Y — пол; N колонн по кругу RC, рост H; ENT — вход, ступеней STEPS по D в глубину и RISE в высоту, HW — полуширина; LAMP — плошка; KEEP — колонны, что переживут пожар; TURN — на сколько храм
// повёрнут в мире, от востока к югу
export const VT = { AT: [12603, 14680], TURN: 180 * RAD, RP: 42, Y: 8, N: 10, RC: 33, H: 42, ENT: 162 * RAD, STEPS: 5, RISE: 2, D: 4.6, HW: 11.4, LAMP: [39, 0.3], NOSE: -2.785, KEEP: [324, 0, 36], TOP: 58 };
export const COLS = Array.from({ length: VT.N }, (_, k) => { const d = (162 + 18 + 36 * k) % 360; return { d, a: d * RAD, keep: VT.KEEP.includes(d) }; });
// out — из осей храма в оси мира, into — обратно; turned — поставить сборщик в оси храма
const cT = Math.cos(VT.TURN), sT = Math.sin(VT.TURN); export const out = (x, z) => [x * cT - z * sT, x * sT + z * cT], into = (X, Z) => [X * cT + Z * sT, -X * sT + Z * cT]; const turned = (m, f) => { m.push().rotY(-VT.TURN); f(); m.pop(); return m; };
const P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r], facing = (m, a, f) => { m.push().rotY(Math.PI / 2 - a); f(m); m.pop(); }, inFront = (x, z, a) => [x * Math.sin(a) - z * Math.cos(a), x * Math.cos(a) + z * Math.sin(a)];   // [вдоль, наружу]
// дуга по профилю [радиус, высота]: снаружи снизу вверх; углы от a0 к a1
function arc(m, a0, a1, prof, o, n) { for (let j = 0; j + 1 < prof.length; j++) { const id = m.id(), [r0, y0] = prof[j], [r1, y1] = prof[j + 1], q = typeof o === 'function' ? o(j) : o; for (let k = 0; k < n; k++) { const a = mix(a0, a1, k / n), b = mix(a0, a1, (k + 1) / n); m.quad(P(r0, b, y0), P(r0, a, y0), P(r1, a, y1), P(r1, b, y1), { ...q, id }); } } }

// ── КОЛОННА ── база, ствол со штрихом вдоль — каннелюры, капитель листьями; up — до какой высоты стоит (целая — H)
function column(m, a, up = VT.H, thin = 0) {
  const [x, , z] = P(VT.RC, a, 0), h = Math.min(up, VT.H - 6.4), st = T(0.72, { emis: 0.02 }), n = 10, r = y => mix(2.55, 2.05, y / VT.H) - thin; m.push().move(x, VT.Y, z).rotY(-a);
  if (!thin) { m.box(-3.3, 0, -3.3, 3.3, 1, 3.3, { ...T(0.6), skip: 'd' }); m.lathe([[3.1, 1], [3.25, 1.5], [2.8, 2], [2.65, 2.3], [2.95, 2.8], [2.6, 3.3]], n, { smooth: true, ...T(0.78), id: m.id() }); }
  m.loft([2.4, h * 0.35, h * 0.7, h].map(y => Array.from({ length: n }, (_, k) => { const u = k / n * TAU; return [Math.sin(u) * r(y), y, Math.cos(u) * r(y)]; })), { ...st, id: m.id(), hatch: 'along' });
  if (up < VT.H) m.poly(Array.from({ length: n }, (_, k) => { const u = k / n * TAU; return [Math.sin(u) * r(h), h + 0.9 * Math.sin(u * 2 + a) + 0.5 * roll(k, a), Math.cos(u) * r(h)]; }), T(0.86));
  else { m.lathe([[2.1, h], [2.35, h + 0.5], [2.1, h + 0.9]], n, { smooth: true, ...T(0.8), id: m.id() }); m.lathe([[2.05, h + 0.8], [2.3, h + 3], [3.3, h + 5.3]], 8, { smooth: true, ...T(0.5), id: m.id() }); for (const [y, q, l] of [[0.9, 2.2, 2.3], [2.5, 2.45, 2.4]]) for (let k = 0; k < 8; k++) { const u = (k + (y > 1 ? 0.5 : 0)) / 8 * TAU, s = Math.sin(u), c = Math.cos(u), w = 0.62, e = (rr, yy, d) => [s * rr + c * d, yy, c * rr - s * d], id = m.id(); m.quad(e(q, h + y, -w), e(q, h + y, w), e(q + 0.55, h + y + l * 0.7, w * 0.9), e(q + 0.55, h + y + l * 0.7, -w * 0.9), T(0.84, { id, emis: 0.04 })); m.tri(e(q + 0.55, h + y + l * 0.7, -w * 0.9), e(q + 0.55, h + y + l * 0.7, w * 0.9), e(q + 1.25, h + y + l * 0.78, 0), T(0.96, { id, emis: 0.08 })); } m.box(-3.4, h + 5.3, -3.4, 3.4, h + 6.4, 3.4, { ...T(0.8), skip: '' }); }
  m.pop();
}
// балка над колоннами и карниз с сухариками: a0…a1; торцы — где оборвана
const BEAM = [[35.7, 50], [35.7, 51.6], [36, 51.6], [36, 53.4], [35.5, 53.6], [35.5, 55.8], [36.3, 56], [38.6, 56.8], [38.9, 58]];
function beam(m, a0, a1, ends) {
  const n = Math.max(3, Math.round((a1 - a0) / TAU * 44)); arc(m, a0, a1, BEAM, j => T([0.62, 0.3, 0.7, 0.4, 0.58, 0.44, 0.34, 0.8][j]), n); for (let k = 0; k < n; k++) { const a = mix(a0, a1, k / n), b = mix(a0, a1, (k + 1) / n); m.quad(P(30.4, a, 50), P(30.4, b, 50), P(30.4, b, 58), P(30.4, a, 58), T(0.42, { id: 241 })); m.quad(P(30.4, b, 50), P(30.4, a, 50), P(35.7, a, 50), P(35.7, b, 50), T(0.3, { id: 242 })); m.quad(P(30.4, a, 58), P(30.4, b, 58), P(38.9, b, 58), P(38.9, a, 58), T(0.76, { id: 243 })); }
  const q = m.id(), M = Math.round((a1 - a0) * 36 / 3.4); for (let k = 0; k < M; k++) { const a = mix(a0, a1, (k + 0.5) / M); facing(m, a, () => m.box(-0.8, 54.5, 35.4, 0.8, 55.9, 36.8, { ...T(0.86), id: q, skip: 'ub' })); }
  if (ends) for (const [a, s] of [[a0, -1], [a1, 1]]) { const Q = [[30.4, 50], [35.7, 50], [36, 53.4], [35.5, 55.8], [38.9, 58], [30.4, 58]].map(([r, y]) => P(r, a, y)), c = P(33.5, a, 54), id = m.id(); for (let i = 0; i < Q.length; i++) { const A = [c, Q[i], Q[(i + 1) % Q.length]]; m.poly(s > 0 ? A : A.reverse(), T(0.5, { id })); } }
}
// ── ЦОКОЛЬ И ПОЛ ── плиты кругами; вход — ступенями, по ним натекло
export const stairY = i => VT.Y - VT.RISE * i;                                              // верх i-й ступени: 0 — пол
function podium(m, g) {
  const { RP, Y } = VT; arc(m, 0, TAU, [[RP + 1.2, -14], [RP + 1.2, 1.2], [RP + 0.2, 2], [RP, 2.2], [RP, 6], [RP + 0.4, 6.3], [RP + 1.1, 7], [RP + 1.1, Y]].map(([r, y]) => [r, y]), j => T([0.6, 0.6, 0.4, 0.4, 0.62, 0.4, 0.34, 0.8][j] ?? 0.6), 48);
  const R = [[8.6, 14.5, 12], [14.5, 22, 18], [22, 29.5, 24], [29.5, 36.6, 30], [36.6, RP + 1.1, 36]]; for (const [j, [r0, r1, n]] of R.entries()) for (let k = 0; k < n; k++) { const a = (k + 0.5 * (j % 2)) / n * TAU, b = a + TAU / n, c = (a + b) / 2, e = 0.09; m.poly([P(r0, a + e / r0, Y), P(r0, b - e / r0, Y), P(r1 - 0.12, b - e / r1, Y), P(r1 - 0.12, c, Y), P(r1 - 0.12, a + e / r1, Y)].reverse(), T(0.6 + 0.24 * roll(k, j + 60) + (j === 1 ? 0.06 : 0), { id: 1 + (k * 3 + j * 7) % 220 })); }
  facing(m, VT.ENT, () => { for (let i = 0; i < VT.STEPS; i++) { const z0 = RP + 0.6 + i * VT.D, z1 = z0 + VT.D, y = stairY(i), w = VT.HW, d = VT.RISE; for (let k = 0; k < 3; k++) { const x0 = mix(-w, w, k / 3) + 0.06, x1 = mix(-w, w, (k + 1) / 3) - 0.06; m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0 - 1.4], [x0, y, z0 - 1.4], T(0.66 + 0.2 * roll(i, k + 70))); m.quad([x0, y - d - 6 * (i === VT.STEPS - 1), z1], [x1, y - d - 6 * (i === VT.STEPS - 1), z1], [x1, y, z1], [x0, y, z1], T(0.42)); } } for (const s of [-1, 1]) { const x = s * (VT.HW + 2.2); m.box(x - 2.2, -12, RP - 1, x + 2.2, Y + 0.9, RP + 0.6 + VT.STEPS * VT.D + 0.6, { ...T(0.58), skip: 'd' }); m.box(x - 2.6, Y + 0.9, RP - 1.4, x + 2.6, Y + 2, RP + 0.6 + VT.STEPS * VT.D + 1, { ...T(0.74), skip: 'd' }); } });
}
// ── ОЧАГ ── круглый камень, на нём зола; wet — залит: чёрные потёки, вода поверх золы
function hearth(m, wet) {
  const Y = VT.Y, n = 20; m.lathe([[9.4, Y], [9.4, Y + 1.3], [8.4, Y + 2], [8, Y + 2.6], [8, Y + 6.8], [8.5, Y + 7.4], [9.5, Y + 8], [9.5, Y + 9.4]], n, { ...T(0.66), smooth: true, id: m.id() }); { const id = m.id(), id2 = m.id(); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P(9.5, b, Y + 9.4), P(9.5, a, Y + 9.4), P(8, a, Y + 9.4), P(8, b, Y + 9.4), T(0.84, { id })); m.quad(P(8, b, Y + 9.4), P(8, a, Y + 9.4), P(7.6, a, Y + 8.3), P(7.6, b, Y + 8.3), T(0.2, { id: id2 })); } }
  // зола горкой, головни; в мокрой — вода по краю
  m.poly(Array.from({ length: n }, (_, k) => P(7.6, -k / n * TAU, Y + 8.32)), wet ? { ...WET, id: m.id() } : T(0.5)); { const id = m.id(), Q = (r, a) => r * (1 + 0.13 * Math.sin(3 * a + 1) + 0.09 * Math.sin(5 * a)), ash = wet ? T(0.16) : T(0.62); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, b = (k + 1) / 16 * TAU; m.quad(P(Q(6.2, b), b, Y + 8.35), P(Q(6.2, a), a, Y + 8.35), P(Q(3.4, a), a, Y + 9.7), P(Q(3.4, b), b, Y + 9.7), { ...ash, id }); m.tri(P(Q(3.4, b), b, Y + 9.7), P(Q(3.4, a), a, Y + 9.7), [0, Y + 10.2, 0], { ...ash, id }); } }
  for (const [a, r, l, t] of [[0.4, 1.2, 7.4, 0.24], [2.2, 1.6, 6.6, 0.3], [3.7, 0.8, 7, 0.2], [5.2, 2, 5.6, 0.34]]) { const c = P(r, a, Y + 10.3), d = [Math.cos(a + 1.1), Math.sin(a + 1.1)]; m.tube([[c[0] - d[0] * l / 2, c[1] - l * t * 0.5, c[2] - d[1] * l / 2], [c[0], c[1] + 0.2, c[2]], [c[0] + d[0] * l / 2, c[1] + l * t * 0.3, c[2] + d[1] * l / 2]], u => mix(0.62, 0.95, u), 6, { ...T(0.1, { emis: 0.03 }), id: m.id(), cap: true }); }
  if (wet) { const id = m.id(); for (let i = 0; i < 13; i++) { const a = VT.ENT + (roll(i, 81) - 0.5) * 3.6, w = 0.35 + 0.75 * roll(i, 82), l = 1.6 + 6.4 * roll(i, 83) ** 0.6, F = (u, y, r) => P(r, a + u / r, y); m.quad(F(w, Y + 8, 9.56), F(-w, Y + 8, 9.56), F(-w, Y + 9.4, 9.56), F(w, Y + 9.4, 9.56), { ...NIGHT, id }); m.quad(F(w * 0.4, Y + 6.8 - l * 0.7, 8.08), F(-w * 0.4, Y + 6.8 - l * 0.7, 8.08), F(-w * 0.9, Y + 6.9, 8.1), F(w * 0.9, Y + 6.9, 8.1), { ...NIGHT, id }); } }
}
// лужа: вокруг очага, языком ко входу; край рваный. edge(a) — докуда
export const edge = a => { const d = Math.atan2(Math.sin(a - VT.ENT), Math.cos(a - VT.ENT)); return 11.4 + 3.6 * Math.exp(-((d / 1.5) ** 2)) + 9 * Math.exp(-((d / 0.34) ** 2)) + 1.2 * Math.sin(a * 4 + 1) + 0.8 * Math.sin(a * 7); };
function spill(m) {
  const Y = VT.Y + 0.07, n = 44, id = m.id(); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P(9.4, a, Y), P(9.4, b, Y), P(edge(b), b, Y), P(edge(a), a, Y), { ...WET, id }); }
  // дальше ручейком к ступеням и вниз по ним
  facing(m, VT.ENT, () => { const w = z => 1.5 + 0.7 * Math.sin(z * 0.5) + 0.5 * Math.sin(z * 0.23 + 1), x = z => 1.4 * Math.sin(z * 0.19) + 0.6; for (let z = 20; z < VT.RP - 0.8; z += 2.6) { const q = Math.min(VT.RP - 0.8, z + 2.6); m.quad([x(q) - w(q), Y, q], [x(q) + w(q), Y, q], [x(z) + w(z), Y, z], [x(z) - w(z), Y, z], { ...WET, id }); } for (let i = 0; i < VT.STEPS; i++) { const z0 = VT.RP + 0.6 + i * VT.D - (i ? 0 : 1.4), z1 = VT.RP + 0.6 + (i + 1) * VT.D, y = stairY(i) + 0.07, X = x(z1), k = 1 - 0.16 * i, u = w(z0) * k, v = w(z1) * k * 1.25; m.quad([X - v, y, z1 - 0.02], [X + v, y, z1 - 0.02], [X + u, y, z0], [X - u, y, z0], { ...WET, id }); const h = VT.RISE; m.quad([X - v * 0.86, y - h, z1 + 0.06], [X + v * 0.8, y - h, z1 + 0.06], [X + v, y, z1 + 0.06], [X - v, y, z1 + 0.06], { ...NIGHT, id }); } });
}
// ведро: клёпки, два обруча, дужка набок. Обыкновенное
export const PAIL = [Math.cos(VT.ENT + 0.95) * 16.2, Math.sin(VT.ENT + 0.95) * 16.2];
const hoops = (m, y0, fall) => { for (const [r, y] of [[3.62, 1.7], [4.12, 5.7]]) { m.push(); if (fall) m.move(y > 3 ? 1.4 : -0.8, y0 + 0.4, y > 3 ? -1 : 0.9).rotX(0.1).rotZ(y > 3 ? 0.08 : -0.12); else m.move(0, y0 + y, 0); m.lathe([[r, -0.42], [r + 0.1, 0.42]], 16, { ...T(0.3), smooth: true, id: m.id() }); m.lathe([[r - 0.12, 0.42], [r - 0.2, -0.42]], 16, { ...T(0.2), smooth: true, id: m.id() }); m.pop(); } };
function pail(m) {
  m.push().move(PAIL[0], VT.Y, PAIL[1]).rotY(0.7); const n = 16, R = (y, d = 0) => mix(3.3, 4.2, y / 7.6) - d; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, Q = (r, u, y) => [Math.sin(u) * r, y, Math.cos(u) * r], t = 7.6 + 0.3 * (roll(k, 90) - 0.5), id = m.id(); m.quad(Q(R(0), a, 0), Q(R(0), b, 0), Q(R(t), b, t), Q(R(t), a, t), T(0.54 + 0.22 * roll(k, 91), { id })); m.quad(Q(R(t), a, t), Q(R(t), b, t), Q(R(t, 0.45), b, t), Q(R(t, 0.45), a, t), T(0.82, { id })); m.quad(Q(R(t, 0.45), a, t), Q(R(t, 0.45), b, t), Q(R(0.8, 0.45), b, 0.8), Q(R(0.8, 0.45), a, 0.8), T(0.2, { id: 235 })); } m.poly(Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * R(0.9, 0.4), 0.9, Math.cos(a) * R(0.9, 0.4)]; }), { ...WET, id: m.id() }); hoops(m, 0, false);
  m.tube(Array.from({ length: 11 }, (_, k) => { const a = k / 10 * Math.PI; return [Math.cos(a) * 4.35, 7 + Math.sin(a) * 1.4, Math.sin(a) * 4.9]; }), 0.24, 5, T(0.42)); m.pop();
}
// сосуд Весты: горло широкое, дно острое; лежит — стоять не умеет: опёрся на брюхо и на дно, горло задрано. JAR — где у него дно. Место — где на пол ложится солнце, к входу он боком
export const JAR = { AT: [21.8, -19.2], YAW: -2.05, UP: 0.353, L: 13 };
function futile(m) {
  const n = 16, ring = (r, y) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }); m.push().move(JAR.AT[0], VT.Y + 0.1, JAR.AT[1]).rotY(JAR.YAW).rotX(Math.PI / 2 - JAR.UP);
  m.loft([[0.1, 0], [0.85, 1], [1.9, 3.2], [2.8, 5.8], [3.25, 8.4], [2.9, 10], [2.05, 11.2], [2.1, 11.7], [3.2, 13]].map(([r, y]) => ring(r, y)), { ...T(0.84, { emis: 0.06 }), id: m.id(), hatch: 'ring' });
  m.lathe([[3.14, 12.7], [3.5, 13.05], [3.05, 13.3]], n, { ...T(1, { emis: 0.34 }), smooth: true, id: m.id() }); m.lathe([[3.05, 13.28], [1.7, 11.6]], n, { ...T(0.05), smooth: true, id: m.id() }); m.poly(ring(1.75, 11.6), NIGHT); m.pop();
}
// капли масла: от очага к колонне
const DROPS = Array.from({ length: 11 }, (_, i) => { const u = i / 10, r = mix(11.8, 34.6, u), a = 0.5 * (1 - u) ** 1.4 + 0.055 * Math.sin(i * 2.3) + 0.12 * smooth((u - 0.72) / 0.28); return [Math.cos(a) * r, Math.sin(a) * r, 0.26 + 0.3 * roll(i, 95)]; });
const drops = m => { for (const [i, [x, z, r]] of DROPS.entries()) m.poly(Array.from({ length: 7 }, (_, k) => { const a = -k / 7 * TAU, q = r * (0.85 + 0.35 * roll(k, i + 96)); return [x + Math.cos(a) * q, VT.Y + 0.08, z + Math.sin(a) * q * 0.8]; }), { ...NIGHT, id: 244 }); };
// ── ПЛОШКА ── глиняная, с носиком; пустых рядом уже несколько, и кувшинчик с маслом
const saucer = (m, lit) => { const id = m.id(), o = T(lit ? 0.5 : 0.36, { emis: lit ? 0.1 : 0 }); m.lathe([[1.0, 0], [1.75, 0.5], [1.7, 0.95], [1.1, 1.15]], 10, { ...o, smooth: true, id }); m.poly(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [Math.sin(a) * 1.1, 1.15, Math.cos(a) * 1.1]; }), T(lit ? 0.7 : 0.6, { id: m.id() })); m.poly(Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU; return [Math.sin(a) * 0.4, 1.19, Math.cos(a) * 0.4]; }), { ...NIGHT, id }); m.sweep([[0, 0.7, 1.1], [0, 0.8, 2.1], [0, 1.05, 2.75]], u => [mix(0.85, 0.5, u), mix(0.45, 0.34, u)], 7, { ...o, id, cap: 'ab' }); m.tube(Array.from({ length: 6 }, (_, k) => { const a = k / 5 * Math.PI; return [0, 0.75 + Math.sin(a) * 0.15 + 0.5 * Math.cos(a), -1.5 - Math.sin(a) * 1.0]; }), 0.18, 4, { ...o, id }); };
function saved(m) {
  const [x, z] = VT.LAMP, Y = VT.Y; m.push().move(x, Y, z).rotY(VT.NOSE); saucer(m, true); m.pop(); for (const [dx, dz, t, up] of [[-0.6, 4.6, 1.1, 0], [1.1, 6.6, 2.4, 0], [-0.2, 5.6, 5.4, 1.2]]) { m.push().move(x + dx, Y + up, z + dz).rotY(t); if (up) m.rotZ(0.12); saucer(m, false); m.pop(); }
  m.push().move(x - 0.6, Y, z - 7.4).rotY(0.8); m.lathe([[1.1, 0], [1.9, 1.2], [1.8, 2.6], [0.75, 3.7], [0.6, 4.4], [1.0, 4.9]], 11, { ...T(0.46), smooth: true, id: m.id() }); m.tube([[0, 4.5, -0.7], [0, 4.3, -1.9], [0, 2.4, -1.9]], 0.2, 4, T(0.4)); m.pop();
}

export const buildStone = (m, g, o = {}) => turned(m, () => { podium(m, g); hearth(m, !o.hot); drops(m); saved(m); futile(m); for (const c of COLS) if (c.keep) column(m, c.a); else column(m, c.a, [9, 17, 6, 22, 12, 27, 8][COLS.filter(q => !q.keep).indexOf(c)], 0.22); beam(m, (324 - 9) * RAD, (396 + 9) * RAD, true); if (!o.hot) spill(m); else { m.push().move(PAIL[0], 0, PAIL[1]); hoops(m, VT.Y, true); m.pop(); } });
// рухнувшее: барабаны колонн. Срез идёт сверху: сгорела крыша, за ней балка — и колонны, на которых она лежала, теряют по барабану: каждый летит со своей, стукается и откатывается. До этой минуты их нет
// [с какой колонны, куда: угол и радиус, как лёг, длина, через сколько единиц пути огня]
export const DRUMS = [[180, 196, 26, 0.5, 6, 58], [252, 262, 27, 1.1, 5.4, 59.4], [108, 112, 52, 0.2, 7, 60.6], [216, 228, 50, 1.9, 8, 62], [72, 70, 24, 2.6, 5, 63.2], [144, 150, 21, 2.2, 4.6, 64.8]];
let b0 = null, far = 1e9, past = null; const passed = () => burnNow() - (b0 ??= burnAt(...VT.AT)), since = u => timeOf(burnNow()) - timeOf(b0 + u);
function drum(m, g, [c, a, r, t, l, at]) {
  const s = since(at); if (!(s > 0)) return; const [x0, , z0] = P(VT.RC, c * RAD, 0), [x1, , z1] = P(r, a * RAD, 0), yl = (r < VT.RP ? VT.Y : g(...out(x1, z1))) + 1.9, h0 = VT.Y + 36, T0 = Math.sqrt((h0 - yl) / 70), u = cl(s / T0), v = s - T0, roll_ = v > 0 ? Math.exp(-v * 3.2) : 1, k = u * (1 - 0.16 * roll_), y = v > 0 ? yl + 2.2 * Math.abs(Math.sin(v * 7.5)) * Math.exp(-v * 4.6) : h0 - 70 * s * s;
  m.push().move(mix(x0, x1, k), y, mix(z0, z1, k)).rotY(t + 0.5 * roll_ * u).rotZ(Math.PI / 2 * (v > 0 ? 1 : u * u)).rotY(v > 0 ? 1.6 * roll_ : 1.6); m.loft([-l / 2, l / 2].map(h => Array.from({ length: 10 }, (_, k) => { const w = k / 10 * TAU; return [Math.sin(w) * 2.2, h, Math.cos(w) * 2.2]; })), { ...T(0.6), id: m.id(), hatch: 'along', cap: 'ab' }); m.pop();
}
// то, что огонь обрушит: семь колонн, балка над ними, крыша с дымником, ведро
export const buildFall = m => turned(m, () => fall(m));
function fall(m) {
  for (const c of COLS) if (!c.keep) column(m, c.a); beam(m, 45 * RAD, 315 * RAD, false);
  const n = 40, y0 = VT.TOP, R = [[38.4, y0], [30, y0 + 5.2], [21.5, y0 + 10], [13.5, y0 + 14.2], [7.4, y0 + 17]]; for (let j = 0; j + 1 < R.length; j++) for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, [r0, h0] = R[j], [r1, h1] = R[j + 1], e = j ? 0.35 : 0; m.quad(P(r0 + e * 2, b, h0 - e), P(r0 + e * 2, a, h0 - e), P(r1, a, h1), P(r1, b, h1), T(0.4 + 0.2 * roll(k, j + 100), { id: 1 + (k + j * 2) % 3 + j * 3 })); }
  arc(m, 0, TAU, [[7.4, y0 + 16.4], [8.4, y0 + 17.4], [8.4, y0 + 19], [6.6, y0 + 19]], T(0.6), 20); { const id = m.id(), id2 = m.id(); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = (k + 1) / 24 * TAU; m.quad(P(6.6, a, y0 + 15), P(6.6, b, y0 + 15), P(6.6, b, y0 + 19), P(6.6, a, y0 + 19), T(0.12, { id: id2 })); m.quad(P(30.6, b, y0 - 0.4), P(30.6, a, y0 - 0.4), P(6.6, a, y0 + 15), P(6.6, b, y0 + 15), T(0.13, { id })); } }
  { const id = m.id(), o = T(0.36, { id, emis: 0.05 }), at = r => y0 - 0.8 + (30.6 - r) / 24 * 15.4; for (let k = 0; k < 20; k++) { const a = (k + 0.5) / 20 * TAU; facing(m, a, () => { const w = 0.55; m.quad([w, at(30.2) - 0.7, 30.2], [-w, at(30.2) - 0.7, 30.2], [-w, at(9) - 0.7, 9], [w, at(9) - 0.7, 9], o); }); } for (const r of [23.5, 16]) arc(m, 0, TAU, [[r, at(r) - 1.5], [r + 0.9, at(r + 0.9) - 1.5]].reverse(), { ...o, tone: 0.42 }, 30); }
  pail(m);
}

// ══ ЯЗЫЧОК ══ s — насколько он заслонён: 0 — ветер в лицо, 1 — стоит прямо. Ветер идёт с поля (+x) и жмёт огонь к колонне
export const shelter = (x, z) => { const dx = x - VT.LAMP[0], dz = z - VT.LAMP[1], d = Math.hypot(dx, dz); return d < 1.5 ? 1 : smooth((dx / d + 0.05) / 0.8) * smooth((46 - d) / 20); };
export const WICK = [VT.LAMP[0] + Math.sin(VT.NOSE) * 2.7, VT.Y + 1.3, VT.LAMP[1] + Math.cos(VT.NOSE) * 2.7];
export function tongue(m, s, t, near = true) {
  const bow = 1 - s, h = mix(1.1, 3.1, s) * (1 + (0.05 + 0.2 * bow) * Math.sin(t * mix(5, 16, bow)) + 0.12 * bow * Math.sin(t * 23)), w = mix(0.62, 0.7, s), J = near ? 7 : 4, N = near ? 8 : 5, R = []; for (let j = 0; j <= J; j++) { const u = j / J, r = Math.max(0.015, w * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * u)) ** 0.8 * (1 - u * 0.35)), l = bow * (1.7 + 0.5 * Math.sin(t * 9)) * u ** 1.2, d = 0.1 * u * Math.sin(t * 2.1 + u * 3) + 0.16 * bow * u * Math.sin(t * 13 + u * 4); R.push(Array.from({ length: N }, (_, k) => { const a = k / N * TAU; return [-l + d + Math.sin(a) * r, h * u * (1 - 0.3 * bow), 0.1 * Math.sin(t * 1.7) * u + Math.cos(a) * r * (1 - 0.25 * bow)]; })); }
  m.push().move(...WICK); m.loft(R, { ...FIRE, id: m.id() }); m.box(-0.09, -0.3, -0.09, 0.09, 0.32, 0.09, { ...NIGHT, id: m.id() }); m.pop();
}
// лента на колонне: концы уносит от поля внутрь и наискось, мимо очага: от входа они видны вдоль, на небе; W — ветер, 0…1. Нет ветра — висит
export function ribbon(m, t, W) {
  const [x, , z] = P(VT.RC, 0, 0), y = VT.Y + 20, o = T(0.97, { emis: 0.34 }), id = m.id(); m.push().move(x, y, z).rotY(-0.66); m.lathe([[2.62, -1.1], [2.62, 1.1]], 12, { ...o, smooth: true, id: m.id() }); m.box(-3.4, -1.1, -1, -2.5, 1.1, 1, { ...o, id });
  for (const [z0, l, p] of [[-0.6, 15, 0], [0.7, 12, 2.1]]) { const n = 9, A = []; let px = -3, py = 0; for (let j = 0; j <= n; j++) { const u = j / n, d = mix(1.5, 0.16, W) + 0.5 * W * Math.sin(u * 5 - t * 6.4 + p) * (0.35 + u) + 0.12 * W * Math.sin(t * 2.3 + p); A.push([px, py, z0 + (0.3 + 1.7 * u) * W * 0.7 * Math.sin(u * 4.4 - t * 5.1 + p * 2)]); px -= Math.cos(d) * l / n; py -= Math.sin(d) * l / n; } for (let j = 0; j < n; j++) { const [a, b] = [A[j], A[j + 1]], w = 0.92, tw = 0.5 * W * Math.sin(j * 0.9 - t * 4 + p), q = c => [[c[0], c[1] - w, c[2] - tw * w], [c[0], c[1] + w, c[2] + tw * w]], [a0, a1] = q(a), [b0, b1] = q(b); m.quad(a0, b0, b1, a1, { ...o, id }); m.quad(a1, b1, b0, a0, { ...o, id }); } }
  m.pop();
}
// свет язычка: где он (в осях мира) и какой силы
const glow = { x: 0, y: WICK[1] + 2.6, z: 0, k: 0 }, shine = (s, on = true) => { const [x, z] = out(WICK[0] + 1.6 - 1.4 * (1 - s), WICK[2]); return Object.assign(glow, { x, z, k: on ? 0.3 + 0.7 * s : 0 }); };
const DRIP = [0.5, b => b.drops(1, 1, 760, 1050, 0.004, 0.004).drops(0.5, 3, 480, 1500, 0.07, 0.02).hiss(0.05, 900, 4200, 0.04, 0.004, 0.1, 2)], FLUT = [0.5, b => b.hiss(1, 90, 620, 0.48, 0, 0.3, 1.2, 38)];
export const DROP = { EVERY: 2.7, H: 8.6, G: 140, A: VT.ENT + 0.24 };
export function liveVesta(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.15), D = Math.hypot(E.x, E.z), [ex, ez] = into(E.x, E.z); mem.t = t; if (D > 1500) { glow.k = 0; return; } m.push().rotY(-VT.TURN);
  // ветер с поля: всегда тянет, порывами; в красный полдень стих — огонь стоит сам
  const wind = cl(0.62 + 0.9 * (E.wind || 0) * (E.calm ? 0.6 : 1)) * (1 - cl(AIR.noon * 3)), gust = D < 60 && (E.vel || 0) > 80 ? 1 : 0, want = 1 - (1 - shelter(ex, ez)) * Math.max(wind, gust); mem.s = mem.s === undefined ? want : mem.s + (want - mem.s) * (1 - Math.exp(-dt / (want > mem.s ? 0.55 : 0.2))); tongue(m, mem.s, t, D < 120); mem.w = mem.w === undefined ? wind : mem.w + (wind - mem.w) * (1 - Math.exp(-dt * 1.4)); ribbon(m, t * (E.calm ? 0.5 : 1), mem.w); shine(mem.s);
  // капля с края очага: падает, по луже круги
  const T0 = Math.sqrt(2 * DROP.H / DROP.G), n = Math.floor(t / DROP.EVERY), u = t - n * DROP.EVERY - 0.25 * roll(n, 5), [x, , z] = P(9.9, DROP.A, 0); if (D < 170 && u > 0) { const id = m.id(); if (u < T0) { const y = VT.Y + DROP.H - 0.5 * DROP.G * u * u, k = 0.2 + 0.002 * D; m.push().move(x, y, z); m.lathe([[0.02, -k * 1.2], [k, 0], [0.02, k * 2.2]], 5, { ...BONE, id }); m.pop(); } else for (const s of [0, 0.22]) { const a = (u - T0 - s) / 1.25; if (a <= 0 || a >= 1) continue; const r = 0.4 + 3.3 * Math.sqrt(a), w = 0.16 * (1 - a) + 0.03; for (let k = 0; k < 14; k++) { const p = k / 14 * TAU, q = (k + 0.72) / 14 * TAU, F = (rr, v) => [x + Math.cos(v) * rr, VT.Y + 0.1, z + Math.sin(v) * rr]; m.quad(F(r, p), F(r, q), F(r + w, q), F(r + w, p), { ...T(0.9, { emis: 0.4 }), id }); } } }
  m.pop(); if (!dt) return; if (n !== mem.n && u >= T0) { if (mem.n !== undefined) sound(E, 'vs-drip', DRIP, ...out(x, z), { lv: 0.04, R: 210, rate: 0.9 + 0.22 * roll(n, 6) }); mem.n = n; } mem.f = (mem.f ?? 0) - dt; if (mem.f <= 0) { mem.f = 0.34 + 0.4 * roll(tk, 7); if (mem.s < 0.7) sound(E, 'vs-flut', FLUT, ...out(WICK[0], WICK[2]), { lv: 0.034 * (1 - mem.s), R: 60, rate: 0.9 + 0.3 * roll(tk, 8) }); }
}
// огонь прошёл: язычок ведёт своя модель, и свет от него — тоже; с ней падают барабаны. Где странник, говорит пол
const FOOT = { x: 1e4, z: 1e4 }, AFTER = { s: 0, t: 0 };
export function flowVesta(m, g) {
  const t = AIR.t || 0, dt = cl(t - AFTER.t, 0, 0.15), want = shelter(FOOT.x, FOOT.z), F = passed(); AFTER.t = t; AFTER.s += (want - AFTER.s) * (1 - Math.exp(-dt / (want > AFTER.s ? 0.55 : 0.2))); shine(AFTER.s, far < 1500); turned(m, () => { tongue(m, AFTER.s, t, far < 160); for (const q of DRUMS) drum(m, g, q); });
  if (past !== null && far < 420 && F - past < 4) for (const [i, { 5: at }] of DRUMS.entries()) if (past < at && F >= at) hit({ x: 0, z: far, yaw: 0 }, 'stone', 0, 0, { R: 460, lv: 0.1, rate: 0.5 + 0.12 * roll(i, 77), soft: 1.6, at: 0.74 }); past = F;
}
export function floorOf(X, Z) {
  const [x, z] = into(X, Z); FOOT.x = x; FOOT.z = z; const r = Math.hypot(x, z); if (r < VT.RP + 1) return VT.Y; const [u, v] = inFront(x, z, VT.ENT); if (Math.abs(u) < VT.HW && v > 0 && v < VT.RP + 0.6 + VT.STEPS * VT.D) return stairY(Math.max(0, Math.floor((v - VT.RP - 0.6) / VT.D))); return undefined;
}

// упоры: колонны, очаг, щёки лестницы; ведро — своей строкой. С цоколя сойти можно, влезть — нет: высоко
const foot = (x, z, r) => [...out(x, z).map(v => +v.toFixed(2)), r], WING = s => Array.from({ length: VT.STEPS }, (_, i) => { const z = VT.RP + 1 + i * 5, x = s * (VT.HW + 2.2), a = VT.ENT; return foot(x * Math.sin(a) + z * Math.cos(a), -x * Math.cos(a) + z * Math.sin(a), 3.9); });
// свет — в каменной строке: она переживёт пожар, а с нею и он. keep — с огнём кольца не гаснет (main.js)
export const ROWS = [
  ['path_vesta', VT.AT, { stone: true }, buildStone, 1, [0, 0], [[0, 0, 11], ...COLS.map(c => { const [x, , z] = P(VT.RC, c.a, 0); return foot(x, z, 3.15); }), ...WING(-1), ...WING(1)], [-72, 72, -72, 72], { floor: floorOf, floorBox: [-90, 90, -90, 90], step: 'stone', view: [150, 5], own: d => { far = d; const F = passed(); return d < 160 || (d < 700 && F > 50 && F < 72) ? 0 : 30; }, flow: flowVesta, lamps: [{ x: 0, y: 0, z: 0, r: 54, k: 0.9, breath: 0.05, flicker: 0.1, ph: 0.3, dot: false, keep: true, at: () => glow, stop: p => p }] }],
  ['path_vesta_fall', VT.AT, { of: 'path_vesta' }, buildFall, 1, [0, 0], [foot(PAIL[0], PAIL[1], 5.4)], null, {}],
  ['path_vesta_live', VT.AT, { of: 'path_vesta' }, (m, g, o = {}) => (o.hot ? m.box(0, -30, 0, 0.1, -29.9, 0.1, NIGHT) : m), 1, [0, 0], [], null, { live: liveVesta, lives: [] }],
];
export const KEYS = [];
