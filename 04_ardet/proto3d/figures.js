// ═══════════════════════════════════════
// ФИГУРЫ В ОБЪЁМЕ — те, кто стоит в мире пробы: Sol, Старец, Лунный и жители (пул FOLK). Из граней, по рисункам
// игры: sprites/npcs/sol.js, elder.js, nocturnal.js, folkFigure.js и world/folkResidents.js (крой и работа жителя
// берутся прямо из таблицы игры RESIDENTS). Слово автора 11.12: «делай фигуры объёмом».
// Каждая — в своих осях: ноги на земле в начале, лицом по +z (на юг, как нарисована); меры — точки рисунка.
// Тело стоит на месте, к идущему не поворачивается; живёт то же, что в рисунке: лучи и пламя Sol, перо Старца,
// звёзды, нити и песок Лунного, рука жителя с вещью. Имён фигуры не носят (world/names.js) — имена ставит игра.
// ═══════════════════════════════════════
import { TOWN_INK } from './townink.js';
import { C, Mesh, inkOf } from './mesh.js';
import { T, wall, spot, disc, hh, BONE, BONE_D, NIGHT, DARK, RED_S, CANDLE, FLAME, WOOD } from './models.js';
import { RESIDENTS } from '../src/world/folkResidents.js';
import { folkLife, condOf, solLife, solEase, easeTo, turnTo } from './life.js';
import { AIR } from './skyair.js';
import { FERRY, buildFerry, ferryBilge, pondLevel } from './sky_paper.js';
import { sound, hit } from './roadkit.js';
import { kilnPose, rawTile, buildClay } from './sky_south.js';      // обжигальщица в дождь
import { MET, buildPen, doubtAt, toTown, STAIR, buildBroom, liveSaucer, sweepAt, treadAt } from './sky_east.js';       // метеовышка и рука под дождём; ступени и блюдце
import { REST, HEAD, poseOf, stateOf, crownOf, gloryOf, heartOf, cloakOf, crustOf, sleeveOf, torchOf, ribbonOf, groundOf, branchOf, swirlOf, growStep, smooth } from './solrise.js';   // Сол восходит

const TAU = Math.PI * 2;
const NIGHT_S = { tone: 0, code: C.NIGHT, emis: 0 }, BONE_S = { tone: 1, code: C.BONE, emis: 0 };
const ball = (m, x, y, z, r, ink, n = 6) => m.push().move(x, y, z).lathe([[0, -r], [r * 0.8, -r * 0.6], [r, 0], [r * 0.8, r * 0.6], [0, r]], n, { smooth: true, ...ink }).pop();
// плоская отметина на поверхности, глядящей на юг: прямоугольник в плоскости z
const mark = (m, x0, y0, x1, y1, z, ink) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], ink);

// ── SOL INVICTUS ── по трём референсам автора (слово 11.12: «Сола ближе к этим рефам»; references/Sol, …):
// голова — золотая маска-солнце: веки сомкнуты, слёзы застыли и сошли с подбородка на шею; за маской — четырнадцать
// длинных лучей (число несущее), между ними короткие волнистые и тонкое кольцо нимба, всё медленно вращается.
// Под маской — жилистая шея в вороте из колосьев (часть поникла); накидка в трещинах, на груди расходится —
// под застёжкой-подсолнухом с черепом видны грудина и рёбра (дышат — вдох на шестнадцать секунд); пояс с бляхой
// и цепью, лента с узором; подол — лохмотьями, спереди распахнут: ноги — кости. В поднятой руке сухая ветка —
// горит, не сгорает; другая ладонь раскрыта кверху. По краю подола — подсолнухи; у ног — ветка уже сгоревшая.
// Золото Sol в красках пробы — свеча, сплошным: маска с лучами и слезами да пламя (тёплых пятен два); остальное —
// кость, пепел и ночь. Меры — точки рисунка, но фигура выше рисунка игры (там 44 с лучами): плечи — 39, маска — до 55.
export const SOL = { HY: 50, R: 5.4, DOME: 2.1 };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const arcPts = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// толстая линия по поверхности z = zf(x, y): отрезок за отрезком
const strokeOn = (m, pts, w, zf, ink, e = 0.06) => {
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2;
    m.quad([x0 - nx, y0 - ny, zf(x0 - nx, y0 - ny) + e], [x1 - nx, y1 - ny, zf(x1 - nx, y1 - ny) + e], [x1 + nx, y1 + ny, zf(x1 + nx, y1 + ny) + e], [x0 + nx, y0 + ny, zf(x0 + nx, y0 + ny) + e], ink);
  }
};
// пламя ветки: языки за сучьями. at — куда ветку перенесло (взошёл — рука отведена и ветка наклонена, а пламя всё равно идёт вверх), big — во сколько раз крупнее
function solFlames(m, tk, at = (x, y, z) => [x, y, z], big = 1) {
  const GOLD = { ...CANDLE, emis: 2 };
  const lean = Math.sin(tk * 0.004) * 0.8 + Math.sin(tk * 0.011) * 0.35, gid = m.id();
  const tongue = (bx, by, bz, H0, r0, ph, ink) => {
    const H = H0 * (0.8 + 0.2 * Math.sin(tk * 0.19 + ph * 2.3) * Math.sin(tk * 0.053 + ph)), J = 6, N = 5; let prev = null;
    for (let j = 0; j <= J; j++) {
      const u = j / J, r = j === J ? 0.05 : r0 * (u < 0.25 ? 0.55 + 1.8 * u : Math.pow(1 - (u - 0.25) / 0.75, 0.85));
      const cx = bx + lean * u * u + Math.sin(tk * 0.07 + ph * 1.9 + u * 3.2) * 0.55 * u, cz = bz + Math.cos(tk * 0.06 + ph + u * 2.7) * 0.35 * u, ring = [];
      for (let q = 0; q < N; q++) { const an = q / N * TAU + ph; ring.push([cx + Math.sin(an) * r, by + u * H, cz + Math.cos(an) * r * 0.8]); }
      if (prev) for (let q = 0; q < N; q++) { const q2 = (q + 1) % N; m.quad(prev[q], prev[q2], ring[q2], ring[q], ink); }
      prev = ring;
    }
  };
  for (const [x, y, z, H, r, ph] of [[12.2, 49.5, 1.6, 9.5, 1.7, 0], [14.6, 51.5, 1.7, 8.2, 1.3, 1.7], [10.2, 51.0, 1.5, 7.6, 1.2, 3.1], [12.7, 56.5, 1.5, 10.5, 1.6, 4.4], [9.4, 56.8, 1.3, 6.2, 1.0, 5.2], [14.9, 59.5, 1.6, 7.0, 1.1, 2.6], [12.4, 61.5, 1.4, 8.0, 1.2, 0.9]]) tongue(...at(x, y, z), H * big, r * big, ph, { ...GOLD, id: gid });
  for (const [x, y, z, H, r, ph] of [[12.3, 50.6, 2.2, 5.0, 0.65, 0.4], [12.8, 57.4, 2.1, 5.5, 0.6, 4.8]]) tongue(...at(x, y, z), H * big, r * big, ph, { ...BONE_S, id: m.id() });   // сердцевина светлее
}
// маска с лицом — в осях головы; back — насколько почернела с тыла (взошёл — затмение); far — издали: веки и рот, без мелкого резца
function solHead(m, back, far = false) {
  const { HY, R, DOME } = SOL, GOLD = { ...CANDLE, emis: 2 };
  // маска: выпуклая, золотом; с изнанки — гладкая тёмная бронза, лица там нет
  const zM = (x, y) => 0.35 + DOME * Math.sqrt(Math.max(0, 1 - (x * x + (y - HY) ** 2) / (R * R)));
  { const id = m.id(), prof = Array.from({ length: 6 }, (_, i) => [R * Math.cos(i / 5 * Math.PI / 2), 0.35 + DOME * Math.sin(i / 5 * Math.PI / 2)]);
    m.push().move(0, HY, 0).rotX(Math.PI / 2).lathe(prof, 20, { ...GOLD, smooth: true, id }).pop();
    const D = disc(0, HY, R, R, 20);
    m.poly(D.slice().reverse().map(([x, y]) => [x, y, -0.35]), T(0.3 * (1 - back)));                     // взошёл — с тыла затмение: круг ночи в короне
    for (let k = 0; k < D.length; k++) { const a = D[k], b = D[(k + 1) % D.length]; m.quad([a[0], a[1], -0.35], [b[0], b[1], -0.35], [b[0], b[1], 0.35], [a[0], a[1], 0.35], T(0.26 * (1 - back), { id: (id % 250) + 1 })); } }
  // лицо — резцом по золоту: брови, сомкнутые веки, нос, рот уголками вниз; трещины и штрих по тени; слёзы костью
  { const sc = R / 6.3, F = pts => pts.map(([x, y]) => [x * sc, HY + y * sc]), DK = { ...NIGHT_S, id: m.id() }, ln = (pts, w, ink = DK, e = 0.07) => strokeOn(m, F(pts), w * sc, zM, ink, e);
    if (far) { for (const sd of [-1, 1]) ln([[sd * 4.1, 0.7], [sd * 2.6, -0.1], [sd * 1.1, 0.7]], 0.75); ln([[-1.9, -3.8], [1.9, -3.8]], 0.7); return m; }
    for (const sd of [-1, 1]) {
      ln([[sd * 4.3, 1.45], [sd * 3.4, 2.05], [sd * 2.3, 2.3], [sd * 1.2, 2.0], [sd * 0.75, 1.45]], 0.34);
      ln([[sd * 3.95, 0.45], [sd * 3.3, 0.0], [sd * 2.6, -0.18], [sd * 1.9, 0.0], [sd * 1.3, 0.45]], 0.3);
      ln([[sd * 3.7, 0.95], [sd * 2.6, 1.3], [sd * 1.5, 0.95]], 0.14);
      ln([[sd * 0.5, 1.5], [sd * 0.55, -0.6], [sd * 0.85, -1.5]], 0.16);
      ln([[sd * 0.85, -1.5], [sd * 1.25, -1.95], [sd * 0.95, -2.3], [sd * 0.35, -2.2]], 0.2);
      ln([[sd * 1.75, -3.25], [sd * 2.05, -3.75], [sd * 2.2, -4.15]], 0.16);
    }
    ln([[-1.9, -3.95], [-1.0, -3.72], [0, -3.8], [1.0, -3.72], [1.9, -3.95]], 0.26);
    ln([[-0.55, -3.4], [0, -3.55], [0.55, -3.4]], 0.14); ln([[-1.0, -4.55], [0, -4.75], [1.0, -4.55]], 0.16); ln([[-0.9, -5.45], [0, -5.65], [0.9, -5.45]], 0.14);
    const CRK = { ...NIGHT_S, id: m.id() };
    for (const c of [[[1.6, 6.0], [1.0, 4.4], [0.2, 3.5]], [[1.0, 4.4], [1.9, 3.3]], [[6.0, 1.0], [4.9, 0.5], [4.5, -0.9]], [[-5.7, -2.3], [-4.6, -2.9], [-4.4, -4.0]], [[-2.6, 5.6], [-3.1, 4.2], [-2.5, 3.2]], [[3.6, -4.9], [3.1, -3.9]]]) ln(c, 0.1, CRK);
    for (const [rr, a0, a1] of [[5.75, -1.15, 0.1], [5.25, -1.0, -0.05], [4.75, -0.85, -0.2], [5.75, 3.6, 4.0]]) ln(arcPts(0, 0, rr, a0, a1, 6), 0.09, CRK);
    ln(arcPts(0, 0, 5.7, 2.0, 2.9, 6), 0.3, { ...BONE_S, id: m.id() });                                   // блик по краю
    const TEAR = { ...BONE_S, id: m.id() };
    for (const sd of [-1, 1]) {
      const main = [[sd * 2.6, -0.2], [sd * 2.75, -1.6], [sd * 2.55, -3.0], [sd * 2.0, -4.5], [sd * 1.25, -5.6], [sd * 0.95, -6.05]];
      ln(main, 0.36, TEAR, 0.1); ln(main.map(([x, y]) => [x + sd * 0.26, y]), 0.09, DK, 0.11);
      ln([[sd * 3.6, 0.1], [sd * 3.85, -1.2], [sd * 3.75, -2.5]], 0.28, TEAR, 0.1);
      spot(m, F([[sd * 3.75, -2.4], [sd * 4.05, -2.9], [sd * 3.75, -3.5], [sd * 3.45, -2.9]]), (x, y) => zM(x, y) + 0.1, TEAR);
    }
  }
  return m;
}
// life — распорядок (life.js solLife): face — поворот головы за солнцем, bow — наклон, arm — насколько опущена ветка,
// rot — поворот лучей (нет — идут по шагу мира). up — взошёл (solrise.js stateOf): поза другая (poseOf); part: 'body' — без пламени и головы (их buildRisen ставит сам)
export function buildSol(m, tk, life = null) {
  const LF = life || {}, up = LF.up || null, P = up ? poseOf(up.g) : REST, part = LF.part || '', face = LF.face || 0, bowH = LF.bow || 0, armDown = (LF.arm || 0) * 7, rot0 = LF.rot !== undefined ? LF.rot : tk * 0.0008;
  const { HY, R } = SOL, BN = T(0.9), BND = T(0.7), EMBER = T(0.1), GOLD = { ...CANDLE, emis: 2 }, RZK = 0.66;
  const breath = 0.5 + 0.5 * Math.sin(tk * TAU / 960);                                  // вдох на шестнадцать секунд
  const sway = (k, t) => Math.sin(tk * 0.021 + k * 1.3) * 0.75 * t * t + Math.sin(tk * 0.047 + k * 2.1) * 0.2 * t;   // лохмотья ходят понизу

  // у ног: ветка уже сгоревшая — уголь и пепел (взошёл — она на земле, а он нет: solrise.js branchOf)
  if (P.ground) { m.tube([[-15, 0.5, 4.5], [-11, 0.7, 5.2], [-6.5, 0.5, 5.6]], 0.5, 4, { ...EMBER, cap: true });
  m.tube([[-10.5, 0.7, 5.2], [-10, 2.6, 5.0]], 0.3, 3, EMBER); m.tube([[-12.2, 0.6, 5.0], [-12.6, 1.8, 4.6]], 0.28, 3, EMBER);
  const id = m.id(); for (const [x, z] of [[-14, 6.2], [-11, 6.6], [-9, 4.2], [-7.4, 6.8]]) m.box(x, 0.05, z, x + 0.7, 0.3, z + 0.6, T(0.55, { id })); }

  // ноги — кости: стопа веером, две берцовые, колено, бедренная; таз
  for (const sd of [-1, 1]) {
    const x = sd * 2.7, h = P.hang, ky = sd > 0 ? h * 1.3 : 0, kz = sd > 0 ? h * 2.1 : h * 0.4, ay = sd > 0 ? h * 2.0 : 0, az = sd > 0 ? -h * 1.5 : -h * 0.5;   // висит: носки вниз, одно колено чуть вперёд
    if (h) m.push().move(x, 1 + ay, -0.1 + az).rotX((sd > 0 ? 1.12 : 0.95) * h).move(-x, -1, 0.1);
    m.box(x - 0.6, 0, -0.9, x + 0.6, 1.1, 0.5, { ...BND, id: m.id() });
    { const id = m.id(); for (let f = -2; f <= 2; f++) { const fx = x + f * 0.42 + sd * 0.15; m.tube([[x + f * 0.2, 0.75, 0.3], [fx, 0.4, 2.6], [fx + f * 0.06, 0.18, 3.9 - Math.abs(f) * 0.25]], 0.2, 3, { ...BN, id, cap: true }); } }
    if (h) m.pop();
    m.tube([[x, 1.0 + ay, -0.1 + az], [x + sd * 0.1, 7 + (ky + ay) / 2, 0.5 + (kz + az) / 2], [x, 13.2 + ky, 0.7 + kz]], 0.5, 5, BN);
    m.tube([[x + sd * 0.75, 1.2 + ay, -0.3 + az], [x + sd * 0.85, 12.6 + ky, 0.3 + kz]], 0.24, 3, BND);
    ball(m, x, 13.6 + ky, 0.9 + kz, 0.95, BN, 6);
    m.tube([[x, 14.2 + ky, 0.8 + kz], [x + sd * 0.2, 20 + ky / 2, 0.6 + kz / 2], [x + sd * 0.6, 25.2, 0.0]], u => 0.62 - 0.08 * Math.sin(u * Math.PI), 5, BN);
  }
  m.tube([[-3.9, 25.6, -0.2], [0, 24.9, 0.5], [3.9, 25.6, -0.2]], 1.0, 5, BND);

  // подол: шестнадцать полос от пояса до земли, книзу темнее и у́же (между лохмотьями щели); спереди распахнут;
  // изнанка — тьма; каждая полоса — своя складка, конец клином, у иных раздвоен
  const RX = y => (y >= 21 ? 4.5 + (26.2 - y) / 5.2 * 1.1 : y >= 15 ? 5.6 + (21 - y) / 6 * 1.3 : y >= 9 ? 6.9 + (15 - y) / 6 * 1.1 : y >= 4.5 ? 8.0 + (9 - y) / 4.5 * 0.7 : 8.7 + (4.5 - y) / 4.5 * 0.3);
  const ROWS = [26.2, 21, 15, 9, 4.5], RT = [0.66, 0.6, 0.52, 0.44, 0.36], K = 16;
  const rp = (a, y0, t, k, s = 1) => { const y = P.skirt < 1 ? 26.2 - (26.2 - y0) * P.skirt : y0, r = RX(y) * s, d = sway(k, t); return [Math.sin(a) * r + Math.cos(a) * d, y, (Math.cos(a) * r - Math.sin(a) * d) * RZK]; };
  for (let k = P.bare ? K : 0; k < K; k++) {                                             // взошёл — под мантией их не видно (solrise.js cloakOf)
    const a0 = k / K * TAU, a1 = (k + 1) / K * TAU, am = (a0 + a1) / 2;
    if (Math.cos(am) > 0.8) continue;                                                    // спереди распахнут: видны ноги
    const id = m.id(), lid = m.id(), end = hh(k, 3, 21) * 3.4, fork = hh(k, 5, 21) < 0.4, da = a1 - a0;
    for (let j = 0; j < 4; j++) {
      const y0 = ROWS[j], y1 = ROWS[j + 1], t0 = j / 4, t1 = (j + 1) / 4, nar = j === 3 ? 0.12 : 0;
      m.quad(rp(a0, y0, t0, k), rp(a1, y0, t0, k), rp(a1 - nar * da, y1, t1, k), rp(a0 + nar * da, y1, t1, k), { ...T(RT[j]), id });
      m.quad(rp(a1, y0, t0, k, 0.93), rp(a0, y0, t0, k, 0.93), rp(a0, y1, t1, k, 0.93), rp(a1, y1, t1, k, 0.93), { ...NIGHT, id: lid });
    }
    const L = rp(a0 + 0.12 * da, 4.5, 1, k), Rr = rp(a1 - 0.12 * da, 4.5, 1, k);
    if (fork) { const M = rp(am, 3.3, 1, k); m.tri(L, M, rp(a0 + 0.25 * da, end, 1.1, k), { ...T(RT[4]), id }); m.tri(M, Rr, rp(a1 - 0.2 * da, end + 0.8, 1.1, k), { ...T(RT[4]), id }); }
    else m.tri(L, Rr, rp(am + (hh(k, 7, 21) - 0.5) * 0.2, end, 1.1, k), { ...T(RT[4]), id });
  }
  // прорехи в подоле — тьмой
  for (let i = P.bare ? 11 : 0; i < 11; i++) {
    const k = 2 + Math.floor(hh(i, 1, 51) * 12), a = (k + 0.25 + hh(i, 2, 51) * 0.5) / K * TAU, y = 5.5 + hh(i, 3, 51) * 17, t = (26.2 - y) / 21.7, wa = (0.45 + hh(i, 4, 51) * 0.5) / RX(y), h = 0.7 + hh(i, 5, 51) * 1.3, P = [];
    for (let q = 0; q < 6; q++) { const u = q / 6 * TAU, rr = 0.7 + 0.55 * hh(i, q, 53); P.push(rp(a + Math.cos(u) * wa * rr, y + Math.sin(u) * h * rr, t, k, 1.02)); }
    m.poly(P, { ...NIGHT_S, id: m.id() });
  }
  // подсолнухи по краю распахнутого подола (лето): слева — пять, справа — три; лепестки костью
  const flower = (a, y, r, k) => {
    const t = (26.2 - y) / 21.7, wa = r / RX(y), at = (u, q, e = 0) => rp(a + Math.cos(u) * wa * q, y + Math.sin(u) * r * q, t, k, 1.03 + e);
    for (let i = 0; i < 8; i++) { const u = i / 8 * TAU + a * 3; m.poly([at(u, 0.4), at(u + 0.3, 0.72), at(u, 1), at(u - 0.3, 0.72)], T(0.94, { id: m.id() })); }   // лепестки — каждый в своём контуре
    m.poly(Array.from({ length: 8 }, (_, i) => at(i / 8 * TAU, 0.46, 0.012)), { ...NIGHT_S, id: m.id() });
    m.poly(Array.from({ length: 5 }, (_, i) => at(i / 5 * TAU, 0.16, 0.02)), { ...BONE_S, id: m.id() });
  };
  if (!P.bare) { [[22.6, 1.5], [15.8, 1.9], [8.6, 1.7]].forEach(([y, r], i) => flower(-0.9 - i * 0.04, y, r, 14));
  [[18.6, 1.7], [10.4, 1.5]].forEach(([y, r], i) => flower(0.9 + i * 0.05, y, r, 2)); }

  // лента от пояса: узор ромбами, а у восходящего, где его видно с земли, — солнцами: ромбов без нужды не ставим (слово автора); низ рваный — чуть ходит
  { const lean = 0.035 + Math.sin(tk * 0.017) * 0.012, zt = y => 2.4 + (26 - y) * lean, P = (x, y) => [x, y, zt(y)], id = m.id(), yT = 25.6, yB = 9.7, hw = 1.5, ink = { ...T(0.82), id };
    m.quad(P(-hw, yB), P(hw, yB), P(hw, yT), P(-hw, yT), ink);
    m.tri(P(-hw, yB), P(-0.2, yB), P(-1.1, yB - 2.4), ink); m.tri(P(-0.2, yB), P(hw, yB), P(1.0, yB - 1.6), ink);
    const zi = (x, y) => zt(y), orn = { ...NIGHT_S, id: m.id() };
    strokeOn(m, [[-hw + 0.35, yB + 0.4], [-hw + 0.35, yT - 0.4]], 0.16, zi, orn); strokeOn(m, [[hw - 0.35, yB + 0.4], [hw - 0.35, yT - 0.4]], 0.16, zi, orn);
    if (up) for (let i = 0; i < 5; i++) { const cy = yT - 2.2 - i * 3.1, r = 1.0; spot(m, disc(0, cy, r * 0.5, r * 0.5, 10), (x, y) => zt(y) + 0.05, orn); for (let q = 0; q < 8; q++) { const u = q / 8 * TAU, w = 0.17; spot(m, [[Math.cos(u - w) * r * 0.6, cy + Math.sin(u - w) * r * 0.6], [Math.cos(u) * r, cy + Math.sin(u) * r], [Math.cos(u + w) * r * 0.6, cy + Math.sin(u + w) * r * 0.6]], (x, y) => zt(y) + 0.05, orn); } spot(m, disc(0, cy, r * 0.2, r * 0.2, 6), (x, y) => zt(y) + 0.09, { ...BONE_S, id: m.id() }); }
    else for (let i = 0; i < 5; i++) { const cy = yT - 2.2 - i * 3.1; spot(m, [[0, cy - 1.0], [0.7, cy], [0, cy + 1.0], [-0.7, cy]], (x, y) => zt(y) + 0.05, orn); spot(m, [[0, cy - 0.4], [0.3, cy], [0, cy + 0.4], [-0.3, cy]], (x, y) => zt(y) + 0.09, { ...BONE_S, id: m.id() }); }
  }
  // пояс, бляха-солнце и цепь к бедру
  m.lathe([[4.75, 25.4], [4.75, 26.7]], 12, { ...T(0.24), sz: RZK, id: m.id() });
  { const z = 4.75 * RZK + 0.12, id = m.id();
    m.poly(disc(0, 26.05, 1.55, 1.55, 10).map(([x, y]) => [x, y, z]), { ...T(0.86), id });
    m.poly(disc(0, 26.05, 0.55, 0.55, 6).map(([x, y]) => [x, y, z + 0.06]), { ...NIGHT_S, id: m.id() });
    const rid = m.id(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; strokeOn(m, [[Math.cos(a) * 0.8, 26.05 + Math.sin(a) * 0.8], [Math.cos(a) * 1.3, 26.05 + Math.sin(a) * 1.3]], 0.16, () => z, { ...NIGHT_S, id: rid }); } }
  { const idA = m.id(), idB = m.id(); for (let i = 0; i <= 9; i++) { const t = i / 9, a = -0.3 - t * 1.05, y = 25.2 - Math.sin(t * Math.PI) * 3.0 - t * 0.2, r = RX(y) + 0.4, x = Math.sin(a) * r, z = Math.cos(a) * r * RZK; const e = P.skirt; if (e > 0) m.box(x - 0.3 * e, y - 0.26 * e, z - 0.2 * e, x + 0.3 * e, y + 0.26 * e, z + 0.2 * e, i % 2 ? T(0.8, { id: idA }) : T(0.34, { id: idB })); } }

  // позвонки, хребет и тьма под рёбрами
  { const id = m.id(); for (let y = 26.8; y < 30; y += 1.2) m.box(-0.75, y, -1.5, 0.75, y + 0.9, -0.2, T(0.62, { id })); }
  m.tube([[0, 29.5, -1.0], [0, 40.2, -1.0]], 0.7, 5, T(0.5));
  m.push().move(0, 0, -0.4).lathe([[0.4, 29.8], [2.9, 31.2], [3.4, 34.5], [3.0, 37.8], [0.6, 39.0]], 8, { ...NIGHT, sz: 0.55 - 0.35 * P.g, smooth: true, id: m.id() }).pop();
  // рёбра: шесть пар, нижние две — свободные; грудина; на вдохе клетка раздаётся
  { const id = m.id(), ex = 1 + 0.05 * breath, BR = P.g ? T(0.9 - 0.8 * P.back) : BN, rr = 0.36 - 0.1 * P.back, dy = 1.42 + 0.14 * P.back;      // взошёл — рёбра обуглены: чёрные прутья, за ними жар; реже и тоньше
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
      const y = 38.0 - i * dy, w = (3.7 + 0.5 * Math.min(i, 3) - 0.3 * Math.max(0, i - 3)) * ex;
      m.tube([[sd * 0.6, y + 0.6, -1.9], [sd * w * 0.8, y + 0.4, -1.5], [sd * w, y, 0.2 * ex], [sd * w * 0.78, y - 0.5, 1.9 * ex], i >= 4 ? [sd * w * 0.55, y - 1.0, 2.3 * ex] : [sd * 0.7, y - 0.9, 2.7 * ex]], rr, 4, { ...BR, id, cap: true });
    }
    const sw = 0.6 - 0.2 * P.back; m.box(-sw, 32.0, 2.45 * ex, sw, 38.2, 2.95 * ex, { ...(P.g ? BR : BN), id: m.id() });
    m.tri([-sw, 32.0, 2.7 * ex], [sw, 32.0, 2.7 * ex], [0, 30.4, 2.4 * ex], { ...(P.g ? BR : BND), id: m.id() }); }
  for (const sd of [-1, 1]) { m.tube([[sd * 0.5, 38.5, 2.4], [sd * 3.4, 39.3, 1.6], [sd * 6.0, 38.8, 0.3]], 0.38, 4, BN); ball(m, sd * 6.2, 38.6, 0.2, 0.85, BN, 6); }

  // накидка: четырнадцать клиньев от шеи по плечам; грани — каждая своим номером и чуть вкось: контур по ним
  // ложится трещинами; на груди расходится, край рваный
  const CK = 14, CR = [[2.5, 2.0, 40.9], [6.9, 4.3, 39.6], [7.5, 4.7, 35.6], [7.3, 4.8, 31.4]];
  const cnode = (k, j) => { const q = ((k % CK) + CK) % CK, a = q / CK * TAU + (j ? (hh(q, j, 31) - 0.5) * 0.16 : 0), r = P.skirt < 1 ? lerp3(CR[0], CR[j], P.skirt) : CR[j], d = j >= 2 ? sway(q + 20, (j - 1) / 2) * 0.5 : 0; return [Math.sin(a) * r[0] + Math.cos(a) * d, r[2] + (j && j < 3 ? (hh(q, j, 37) - 0.5) * 0.7 : 0), Math.cos(a) * r[1] - Math.sin(a) * d * 0.6]; };
  for (let k = P.bare ? CK : 0; k < CK; k++) {
    const am = (k + 0.5) / CK * TAU, front = Math.cos(am) > 0.93, rows = front ? 1 : 3;
    for (let j = 0; j < rows; j++) {
      const A = cnode(k, j), B = cnode(k + 1, j), Cq = cnode(k + 1, j + 1), Dq = cnode(k, j + 1), ink = T([0.84, 0.76, 0.66][j]);
      if (hh(k, j, 41) < 0.5) { m.tri(A, B, Cq, { ...ink, id: m.id() }); m.tri(A, Cq, Dq, { ...ink, id: m.id() }); } else { m.tri(A, B, Dq, { ...ink, id: m.id() }); m.tri(B, Cq, Dq, { ...ink, id: m.id() }); }
    }
    const L = cnode(k, rows), Rr = cnode(k + 1, rows), tipY = P.skirt < 1 ? 40.9 - (40.9 - (front ? 37.4 : 27.2 + hh(k, 9, 43) * 3.2)) * P.skirt : front ? 37.4 : 27.2 + hh(k, 9, 43) * 3.2, a2 = am + (hh(k, 11, 43) - 0.5) * 0.25, rr = front ? [6.4, 4.3] : [7.0, 4.7], d = sway(k + 20, 1.2) * 0.6;
    m.tri(L, Rr, [Math.sin(a2) * rr[0] + Math.cos(a2) * d, tipY, Math.cos(a2) * rr[1] - Math.sin(a2) * d * 0.6], { ...T(front ? 0.8 : 0.6), id: m.id() });
  }

  // рукав: лохмотья свисают с руки (ломаная pts), каждая полоса — клином
  const sleeve = (pts, lens, k0) => {
    if (!(P.rags > 0.01)) return; const n = lens.length, at = u => { const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return lerp3(pts[i], pts[i + 1], f - i); };
    for (let i = 0; i < n; i++) {
      const g = 0.08 + 0.14 * hh(i, k0, 61), A = at((i + g) / n), B = at((i + 1 - g) / n), len = lens[i] * P.rags, id = m.id(), d0 = sway(k0 + i, 0.6), d1 = sway(k0 + i, 1.1), dark = hh(i, k0, 63) < 0.4;
      const mid = lerp3(A, B, 0.5), A1 = lerp3([A[0] + d0 * 0.3, A[1] - len * 0.62, A[2] + d0], [mid[0], mid[1] - len * 0.62, mid[2] + d0], 0.22), B1 = lerp3([B[0] + d0 * 0.3, B[1] - len * 0.62, B[2] + d0], [mid[0], mid[1] - len * 0.62, mid[2] + d0], 0.22);
      m.quad(A, B, B1, A1, { ...T(dark ? 0.44 : 0.62), id });
      m.tri(A1, B1, [mid[0] + d1 * 0.4, Math.min(A[1], B[1]) - len, mid[2] + d1 * 1.2], { ...T(dark ? 0.36 : 0.5), id });
    }
  };
  // рука с веткой (справа для смотрящего): плечо вниз и в сторону, предплечье кверху; кисть вокруг ветки
  { const S = [6.2, 38.6, 0.2], E = P.arm[0], Wr = [P.arm[1][0], P.arm[1][1] - armDown, P.arm[1][2]];
    m.tube([S, E], 0.5, 5, BN); ball(m, E[0], E[1], E[2], 0.7, BND, 5);
    m.tube([E, Wr], 0.36, 4, BN); m.tube([[E[0] + 0.5, E[1] + 0.1, E[2] - 0.3], [Wr[0] + 0.45, Wr[1] - 0.2, Wr[2] - 0.3]], 0.26, 3, BND);
    ball(m, Wr[0] + 0.1, Wr[1] + 0.9, Wr[2], 0.8, BN, 5);
    { const id = m.id(); for (let f = 0; f < 4; f++) { const y = Wr[1] + 0.5 + f * 0.42; m.tube([[Wr[0] - 0.5, y, Wr[2] + 0.2], [Wr[0] - 0.1, y + 0.1, Wr[2] + 1.0], [Wr[0] + 0.75, y, Wr[2] + 0.9], [Wr[0] + 0.95, y - 0.1, Wr[2] + 0.2]], 0.17, 3, { ...BN, id, cap: true }); } }
    sleeve([S, E, lerp3(E, Wr, 0.7)], [5, 8, 11, 12, 9, 6], 30);
  }
  // другая ладонь раскрыта кверху
  { const S = [-6.2, 38.6, 0.2], [E, Wr] = P.palm;
    m.tube([S, E], 0.5, 5, BN); ball(m, E[0], E[1], E[2], 0.7, BND, 5);
    m.tube([E, Wr], 0.36, 4, BN); m.tube([[E[0] - 0.2, E[1] - 0.5, E[2]], [Wr[0] - 0.1, Wr[1] - 0.45, Wr[2] - 0.2]], 0.26, 3, BND);
    m.push().move(Wr[0], Wr[1], Wr[2]).rotY(-0.63);
    m.box(-0.95, -0.25, 0, 0.95, 0.2, 2.0, { ...BN, id: m.id() });
    { const id = m.id(); for (let f = 0; f < 4; f++) { const x = -0.75 + f * 0.5, L = [1.6, 2.05, 2.2, 1.9][f]; m.tube([[x, 0, 2.0], [x * 1.15, 0.15, 2.0 + L * 0.55], [x * 1.25, 0.75, 2.0 + L]], 0.16, 3, { ...BN, id, cap: true }); }
      m.tube([[-0.95, -0.05, 0.5], [-1.7, 0.1, 1.3], [-1.9, 0.55, 2.0]], 0.19, 3, { ...BN, id, cap: true }); }
    m.pop();
    sleeve([S, E, lerp3(E, Wr, 0.75)], [5, 8, 11, 13, 10, 7], 50);
  }

  // ветка: сухая, с сучьями; горит, не сгорает — пламя за ней, сучья читаются поверх
  if (P.tilt) m.push().move(P.arm[1][0], P.arm[1][1] + 0.9 - armDown, P.arm[1][2]).rotZ(-P.tilt).move(-11.4, -40.7, -2.8);   // взошёл — рука отведена, ветка наклонена наружу
  else m.push().move(0, -armDown, 0);                                                     // ночью ветка опущена
  const stem = [[11.0, 34.0, 3.0], [11.5, 40.2, 3.3], [12.3, 46.5, 3.1], [11.9, 52.5, 2.9], [12.9, 58, 3.1], [12.5, 63, 2.9]];
  m.tube(stem, u => 0.55 - 0.33 * u, 5, { ...EMBER, cap: true });
  { const tw = (p, q, r2) => m.tube([p, q, r2], u => 0.3 - 0.16 * u, 3, { ...EMBER, cap: true });
    tw(stem[2], [14.4, 49.2, 3.3], [15.4, 53.2, 3.0]); tw([14.4, 49.2, 3.3], [15.6, 50.2, 3.5], [16.6, 50.0, 3.2]);
    tw(stem[2], [10.4, 48.6, 3.4], [9.2, 52.0, 3.1]); tw(stem[3], [10.0, 55.0, 2.6], [9.3, 58.6, 2.8]); tw([10.0, 55.0, 2.6], [8.6, 55.4, 2.4], [7.9, 56.6, 2.6]);
    tw(stem[4], [14.6, 60.2, 3.2], [15.2, 63.6, 3.0]); tw(stem[3], [13.6, 54.2, 3.6], [14.8, 56.4, 3.4]); tw(stem[1], [12.9, 42.0, 3.5], [14.0, 44.6, 3.3]); }
  if (part !== 'body') solFlames(m, tk);

  m.pop();

  // шея в жилах; слёзы сошли с подбородка и застыли на шее золотом
  if (up) m.tube([[0, 39.4, -0.6], [0, 43.0, -0.77 + 1.4 * up.g], [0, 45.6 + 1.2 * up.g, -0.9 + 4.2 * up.g]], 1.1 + 0.1 * up.g, 6, T(0.26 - 0.16 * up.g)); else m.tube([[0, 39.4, -0.6], [0, 45.6, -0.9]], 1.1, 6, T(0.26));
  for (const sd of [-1, 1]) m.tube([[sd * 1.9, 39.2, 1.2], [sd * 1.0, 42.6, 0.5], [sd * 0.75, 45, -0.1]], 0.26, 3, T(0.62));
  { const zn = (x, y) => -0.6 - (y - 39.4) * 0.048 + Math.sqrt(Math.max(0.05, 1.21 - x * x)) + 0.1, id = m.id();
    for (const sd of [-1, 1]) { strokeOn(m, [[sd * 0.8, 44.9], [sd * 0.62, 43.2], [sd * 0.74, 41.6], [sd * 0.6, 40.3]], 0.3, zn, { ...GOLD, id }); spot(m, [[sd * 0.6, 40.4], [sd * 0.92, 39.9], [sd * 0.6, 39.3], [sd * 0.28, 39.9]], zn, { ...GOLD, id }); } }

  // ворот из колосьев: по обе стороны шеи веером, часть поникла; сзади — три коротких
  { const ear = (az, len, wilt, i) => {
      const dx = Math.sin(az), dz = Math.cos(az), P0 = [dx * 2.3, 40.6, dz * 1.8], P1 = [dx * (2.3 + len * 0.42), wilt ? 41.2 : 42.4, dz * (1.8 + len * 0.26) + 0.3], P2 = [dx * (2.3 + len), wilt ? 39.2 : 43.6, dz * (1.8 + len * 0.6) + 0.5];
      m.tube([P0, P1], 0.18, 3, T(wilt ? 0.3 : 0.6));
      for (let g = 0; g < 4; g++) m.tube([lerp3(P1, P2, g / 4), lerp3(P1, P2, (g + 1) / 4)], u => (0.6 - 0.1 * g) * (0.6 + 0.8 * Math.sin(Math.PI * (0.15 + 0.7 * u))), 4, { ...T(wilt ? 0.36 : 0.8), id: m.id(), cap: true });
      const aid = m.id(); for (let g = 1; g <= 4; g++) { const B = lerp3(P1, P2, g / 4), o = lerp3(P1, P2, g / 4 + 0.4), s = g % 2 ? 1 : -1; m.tri(B, [B[0], B[1] + 0.16, B[2]], [o[0] + dz * 0.8 * s, o[1] + (wilt ? -0.5 : 0.9), o[2] - dx * 0.8 * s], T(wilt ? 0.3 : 0.7, { id: aid })); }   // ости
    };
    for (let j = 0; j < 5; j++) for (const sd of [-1, 1]) ear(sd * (28 + j * 19) * Math.PI / 180, 6.2 - (j === 4 ? 1.2 : 0), hh(j, sd + 2, 3) < 0.36, j);
    for (const d of [150, 180, 210]) ear(d * Math.PI / 180, 4.2, d === 180, 9);
  }

  // застёжка-подсолнух: четырнадцать лепестков костью по тёмному кругу, в сердцевине — череп
  { const cy = 38.3 + 1.7 * P.back, z0 = 4.6 + 0.3 * P.back;                                    // взошёл — застёжка у самого горла: клетка рёбер открыта вся
    m.poly(disc(0, cy, 3.1, 3.1, 14).map(([x, y]) => [x, y, z0 - 0.06]), { ...NIGHT_S, id: m.id() });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.1; m.poly([[Math.cos(a) * 1.7, cy + Math.sin(a) * 1.7, z0], [Math.cos(a + 0.15) * 2.3, cy + Math.sin(a + 0.15) * 2.3, z0], [Math.cos(a) * 3.0, cy + Math.sin(a) * 3.0, z0], [Math.cos(a - 0.15) * 2.3, cy + Math.sin(a - 0.15) * 2.3, z0]], { ...BONE_S, id: m.id() }); }
    const sk = { ...BONE_S, id: m.id() }, z = z0 + 0.14, ey = { ...NIGHT_S, id: m.id() };
    m.poly(disc(0, cy + 0.25, 0.95, 0.9, 10).map(([x, y]) => [x, y, z]), sk); mark(m, -0.5, cy - 1.1, 0.5, cy - 0.3, z, sk);
    mark(m, -0.6, cy + 0.02, -0.18, cy + 0.46, z + 0.05, ey); mark(m, 0.18, cy + 0.02, 0.6, cy + 0.46, z + 0.05, ey); mark(m, -0.1, cy - 0.36, 0.1, cy - 0.08, z + 0.05, ey);
    for (const x of [-0.28, 0, 0.28]) mark(m, x - 0.04, cy - 1.1, x + 0.04, cy - 0.72, z + 0.05, ey); }

  if (part === 'body') return m;

  // голова на шее: днём лицо идёт за солнцем, ночью опущено (тело стоит как стоит)
  m.push().move(0, 44.6, 0).rotY(face).rotX(bowH).move(0, -44.6, 0);
  // лучи за маской: четырнадцать длинных (число несущее), между ними короткие волнистые; тонкое кольцо нимба
  { const rot = rot0, zr = -0.5, g = { ...GOLD, id: m.id() };
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU + rot + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r0 = R * 0.9, r1 = R * 2.6, w = R * 0.1;
      m.tri([c * r0 - s * w, HY + s * r0 + c * w, zr], [c * r0 + s * w, HY + s * r0 - c * w, zr], [c * r1, HY + s * r1, zr], g);
      const b = a + TAU / 28, cb = Math.cos(b), sb = Math.sin(b), P = (r, o) => [cb * r - sb * o, HY + sb * r + cb * o, zr];
      const rs = [R * 0.92, R * 1.2, R * 1.48, R * 1.8], off = [0, R * 0.075, -R * 0.06, 0], ww = [R * 0.085, R * 0.07, R * 0.045, 0.01];
      for (let q = 0; q < 3; q++) m.quad(P(rs[q], off[q] - ww[q]), P(rs[q], off[q] + ww[q]), P(rs[q + 1], off[q + 1] + ww[q + 1]), P(rs[q + 1], off[q + 1] - ww[q + 1]), g);
    }
    const rn = R * 2.02, wn = R * 0.035, N = 36;
    for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU; m.quad([Math.cos(a) * (rn - wn), HY + Math.sin(a) * (rn - wn), zr], [Math.cos(b) * (rn - wn), HY + Math.sin(b) * (rn - wn), zr], [Math.cos(b) * (rn + wn), HY + Math.sin(b) * (rn + wn), zr], [Math.cos(a) * (rn + wn), HY + Math.sin(a) * (rn + wn), zr], g); }
  }
  solHead(m, 0);
  m.pop();
  return m;
}

// взошёл (solrise.js): в K раз больше и над землёй. Кости, пояс, рука с веткой — из buildSol, маска с лицом — та же: собраны отдельно и ставятся на место (кости —
// заново раз в SLOW шагов: рёбра дышат медленно). part — что собирать: 'body' — тело, ткань, корона и сияние; 'fire' — пламя ветки, лужица, капли и ветка на земле;
// нет — всё. Отдаёт место пламени ветки, в мерах мира от его места: там свет
const SLOW = 8;
function buildRisen(m, tk, L, q, mem, gr, part = '') {
  const P = poseOf(q.g), c = Math.cos(P.tilt), s = Math.sin(P.tilt), W = P.arm[1], dn = L.arm * 7;
  const at = (x, y, z) => { const dx = x - 11.4, dy = y - 40.7; return [W[0] + dx * c + dy * s, W[1] + 0.9 - dn - dx * s + dy * c, W[2] + z - 2.8]; };                  // точка ветки: рука отведена, ветка наклонена
  if (part !== 'body') { groundOf(m, q, L.face, L.bow, gr); branchOf(m, q, gr); swirlOf(m, q, gr); }
  m.push().move(0, q.lift, 0).rotY(q.turn).scale(q.K);
  const lamp = m.push().move(...at(12.4, 56, 3)).M.slice(9); m.pop();
  if (part !== 'body') { const old = 1 - smooth(q.g * 2.2); if (old > 0.01) solFlames(m, tk, at, old); torchOf(m, q, at); ribbonOf(m, q, ...at(13.2, 57, 1.6)); }
  if (part !== 'fire') {
    if (!q.dim) {
      const B = mem.body || (mem.body = { m: new Mesh(), at: -1e9, g: -1 });
      if (B.g !== q.g || Math.abs(tk - B.at) >= SLOW) { buildSol(B.m.clear(), tk, { ...L, up: q, part: 'body' }); B.at = tk; B.g = q.g; }
      m.stamp(B.m); crustOf(m, q); heartOf(m, q);
    }
    const H = mem.head || (mem.head = { m: new Mesh(), back: -1 }), away = q.dist > 900; if (H.back !== P.back || H.away !== away) { solHead(H.m.clear(), P.back, away); H.back = P.back; H.away = away; }
    cloakOf(m, q); for (const [S, [E, V], k] of [[6.2, P.arm, 30], [-6.2, P.palm, 50]]) sleeveOf(m, q, [S, 38.6, 0.2], E, V, k);
    m.move(0, HEAD.Y, 0).rotY(L.face).rotX(L.bow).move(0, SOL.HY + HEAD.UP * q.g - HEAD.Y, HEAD.OUT * q.g).scale(P.crown).move(0, -SOL.HY, 0);
    gloryOf(m, q); crownOf(m, q); m.stamp(H.m);
  }
  m.pop(); return lamp;
}

// ── СТАРЕЦ ── сидит на камне, на коленях раскрытая книга — пишет: перо идёт по строке, макает в чернильницу;
// лица нет — тьма под капюшоном (изредка в ней будто проступают глаза); у ног раскрытые книги, справа стопка.
// Без золота. Земля — ноль; макушка капюшона — 35.
export function buildElder(m, tk) {
  const breath = Math.sin(tk * 0.005) > 0.55 ? 0.6 : 0, CL = T(0.15), CL2 = T(0.19), PAGE = T(0.84);
  const P = 360, qp = ((tk % P) + P) % P / P, writing = qp < 0.6, prog = writing ? qp / 0.6 : 1;
  // раскрытая книга: две страницы, строки почерком; lie — как лежит (поворот вокруг отвеса)
  const openBook = (x, y, z, w, d, lines, seed, lie = 0, tilt = 0) => {
    m.push().move(x, y, z).rotY(lie).rotX(tilt);
    m.box(-w - 0.6, 0, -d / 2 - 0.4, w + 0.6, 0.5, d / 2 + 0.4, T(0.16));
    const id = m.id(); for (const sd of [-1, 1]) m.box(sd < 0 ? -w : 0.25, 0.5, -d / 2, sd < 0 ? -0.25 : w, 0.85, d / 2, { ...PAGE, id });
    const lid = m.id(); for (let k = 0; k < lines; k++) for (const sd of [-1, 1]) { if (hh(k, sd, seed) > 0.85) continue; const x0 = sd < 0 ? -w + 0.5 : 0.7, l = (w - 1.2) * (0.55 + hh(k, sd, seed + 1) * 0.45), zz = -d / 2 + 0.7 + k * (d - 1.2) / Math.max(1, lines - 1); m.quad([x0, 0.9, zz + 0.22], [x0 + l, 0.9, zz + 0.22], [x0 + l, 0.9, zz], [x0, 0.9, zz], T(0.2, { id: lid })); }
    m.pop();
  };
  openBook(-15, 0, 9, 4, 5, 4, 3, 0.5); openBook(6, 0, 12, 3.4, 4.4, 3, 5, -0.3);
  // камень-сиденье
  { const id = m.id(); m.box(-10, 0, -6, 11, 6, 4.6, T(0.34)); m.box(-10.2, 5.6, -6.2, 11.2, 6.2, 4.8, T(0.46, { id })); for (const [x, z] of [[-9, 4.7], [8, 4.7], [3, 4.7]]) m.box(x, 4.2 + hh(x, 1, 2), z, x + 1.4, 5.2 + hh(x, 1, 2), z + 0.1, T(0.2, { id: m.id() })); }
  // стопка книг справа; верхняя — закрыта на застёжку
  { let y = 0; const B = [[9, 4, 0.2, 0.74], [8, 3, 0.22, 0.4], [9, 2, 0.26, 0.74], [8, 2, 0.15, 0.3]];
    B.forEach(([w, h, tone, edge], k) => { const x0 = 16 + (w < 9 ? 1 : 0) + (k & 1) * 0.4; m.box(x0, y, -2 - (k & 1), x0 + w, y + h, 4.5 - (k & 1), T(tone)); m.box(x0 + w - 0.02, y + 0.4, -1.6 - (k & 1), x0 + w + 0.08, y + h - 0.4, 4.1 - (k & 1), T(edge, { id: m.id() })); y += h; });
    m.box(20, y - 1.4, 4.5, 20.8, y - 0.5, 4.7, T(0.55, { id: m.id() })); }
  // плащ: ниспадает с колен к земле; колени подняты
  m.push().move(0, 0, 3.2);
  m.lathe([[9.8, 0.4], [9.2, 5], [7.6, 12.4], [6.6, 16.2]], 9, { ...CL, sz: 0.74, cap: 'u', inks: k => (k % 3 ? CL : CL2) });
  for (const sx of [-1, 1]) ball(m, sx * 4.6, 15.6, 3.4, 2.5, CL2, 6);
  m.pop();
  // стан — сгорблен к книге
  m.push().move(0, -breath, 1.2).rotX(0.2);
  m.lathe([[7.2, 15.4], [6.3, 21], [5.4, 26.4], [4.2, 27.6]], 9, { ...CL, sz: 0.72, cap: 'u', inks: k => (k % 3 ? CL : CL2) });
  m.pop();
  // книга на коленях: строка растёт, пока он пишет
  m.push().move(0, 16.4, 7.4).rotX(0.62);
  { m.box(-6.4, 0, -2.6, 6.6, 0.7, 2.6, T(0.14)); const id = m.id(); m.box(-5.6, 0.7, -2.1, -0.3, 1.0, 2.1, { ...PAGE, id }); m.box(0.3, 0.7, -2.1, 5.6, 1.0, 2.1, { ...PAGE, id });
    const lid = m.id(); for (let k = 0; k < 3; k++) m.quad([-5.1, 1.05, -1.3 + k * 1.2 + 0.25], [-1.0, 1.05, -1.3 + k * 1.2 + 0.25], [-1.0, 1.05, -1.3 + k * 1.2], [-5.1, 1.05, -1.3 + k * 1.2], T(0.2, { id: lid }));
    m.quad([0.8, 1.05, -1.05], [0.8 + 4.4 * prog, 1.05, -1.05], [0.8 + 4.4 * prog, 1.05, -1.3], [0.8, 1.05, -1.3], T(0.2, { id: lid })); }
  m.pop();
  // руки: левая держит книгу, правая — перо; чернильница на камне
  m.tube([[-5.6, 24.4 - breath, 3.4], [-7.4, 19, 6.4], [-6.6, 16.6, 8.6]], u => 1.5 - 0.3 * u, 5, CL);
  ball(m, -6.6, 16.6, 8.8, 0.95, T(0.78), 5);
  m.box(9.2, 6.2, 1.4, 11.8, 8.2, 3.8, T(0.08)); m.box(9.9, 8.2, 2.1, 11.1, 8.8, 3.1, T(0.2, { id: m.id() }));
  let qx, qy, qz;
  if (writing) { qx = 0.8 + prog * 4.4; qy = 17.0; qz = 8.2; }
  else if (qp < 0.85) { const w = (qp - 0.6) / 0.25; qx = 5.2 + w * 5.3; qy = 17.0 - w * 6.6; qz = 8.2 - w * 5.6; }
  else { const w = (qp - 0.85) / 0.15; qx = 10.5; qy = 10.4 - Math.sin(w * Math.PI) * 1.4; qz = 2.6; }
  m.tube([[5.6, 24.4 - breath, 3.4], [8.4, 20 - breath * 0.5, 6.2], [qx + 0.6, qy + 1.2, qz + 0.4]], u => 1.5 - 0.35 * u, 5, CL);
  ball(m, qx + 0.5, qy + 0.9, qz + 0.3, 0.9, T(0.78), 5);
  m.tube([[qx, qy - 0.9, qz], [qx + 0.7, qy + 3.4, qz + 0.3]], 0.16, 3, T(0.16)); m.tube([[qx + 0.7, qy + 3.4, qz + 0.3], [qx + 1.5, qy + 6.6, qz + 0.5]], u => 0.5 - 0.35 * u, 3, { ...BONE, flat: 0.3 });
  // капюшон: лица нет — тьма; лёг на плечи
  m.push().move(0, -breath, 3.6).rotX(0.26);
  m.lathe([[6.6, 24.0], [6.9, 25.6], [5.7, 27.0], [5.8, 30.2], [4.9, 33.0], [2.6, 34.7], [0, 35.1]], 9, { smooth: true, sz: 0.92, ...CL });
  { const id = m.id(), z = 5.42; m.poly(disc(0, 29.6, 3.5, 3.3, 10).map(([x, y]) => [x, y, z - (y > 31.4 ? (y - 31.4) * 0.5 : 0)]), { ...NIGHT_S, id });
    const g = ((tk % 2400) + 2400) % 2400; if (g < 150 && Math.sin(g / 150 * Math.PI) > 0.5) for (const sx of [-1.5, 1.5]) mark(m, sx - 0.3, 29.2, sx + 0.3, 29.8, z + 0.06, T(0.5, { id: m.id() })); }
  m.pop();
  return m;
}

// ── ЛУННЫЙ ── невозможно высокий; вместо головы — полумесяц потемневшего серебра, в изгибе лицо с закрытыми
// глазами; одна рука поднята — от пальцев к звёздам идут нити, по ним бежит блеск; другая опущена — из раскрытой
// ладони ровно сыплется чёрный песок; плащ — звёздное поле. Не шевелится. Ни золота, ни киновари. Рост до серпа — 62.
export function buildNocturnal(m, tk) {
  const prof = [[12.2, 0], [9.7, 15], [7.0, 32], [4.6, 46], [4.0, 49]], SZ = 0.6, CLO = T(0.05);
  m.lathe(prof, 10, { ...CLO, sz: SZ, cap: 'u', inks: k => (k === 7 || k === 8 ? T(0.09) : CLO) });
  const rad = y => { for (let k = 0; k < prof.length - 1; k++) if (y <= prof[k + 1][1]) { const a = prof[k], b = prof[k + 1]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 4; };
  const zf = (x, y) => Math.sqrt(Math.max(0.03, 1 - (x / rad(y)) ** 2)) * rad(y) * SZ * 0.95 + 0.12;
  { const id = m.id(); for (let k = 0; k < 6; k++) { const x = -12 + k * 4.4 + hh(k, 2, 5) * 2; m.box(x, 0.02, 5.5 + hh(k, 3, 5) * 2, x + 2.2, 0.3, 6.6 + hh(k, 3, 5) * 2, T(0.07, { id })); } }   // подол лёг на песок
  // звёзды плаща: стоят на месте, мерцают каждая в свой черёд
  for (let i = 0; i < 34; i++) {
    const y = 49 - (4 + hh(i, 3, 7) * 42), w = rad(y) - 1.5, x = (hh(i, 3, 9) * 2 - 1) * w, bright = hh(i, 3, 11) < 0.22;
    if (hh(i, Math.floor((tk + i * 53) / 140), 13) <= 0.18) continue;
    spot(m, [[x - 0.4, y - 0.4], [x + 0.4, y - 0.4], [x + 0.4, y + 0.4], [x - 0.4, y + 0.4]], zf, bright ? { ...BONE_S, id: m.id() } : T(hh(i, 3, 15) < 0.5 ? 0.6 : 0.4, { id: m.id() }));
  }
  // созвездие на груди: четыре звезды, связаны еле видно
  { const Cc = [[-3, 44], [0, 41], [3, 43], [2, 37]], id = m.id();
    for (let i = 0; i < Cc.length - 1; i++) { const [ax, ay] = Cc[i], [bx, by] = Cc[i + 1]; spot(m, [[ax, ay - 0.12], [bx, by - 0.12], [bx, by + 0.12], [ax, ay + 0.12]], zf, T(0.3, { id })); }
    for (const [x, y] of Cc) spot(m, [[x - 0.45, y - 0.45], [x + 0.45, y - 0.45], [x + 0.45, y + 0.45], [x - 0.45, y + 0.45]], (a, b) => zf(a, b) + 0.06, { ...BONE_S, id: m.id() }); }
  // опущенная рука: рукав вдоль бока, ладонь раскрыта — сыплется песок: зерно падает с ускорением, струя книзу редеет
  m.tube([[7.6, 46, 1.6], [8.6, 36, 3.2], [9.4, 25, 4.4]], u => 1.6 - 0.3 * u, 5, CLO);
  { const hx = 9.6, hy = 23.6, hz = 4.8, SK = T(0.34), id = m.id();
    m.box(hx - 1.4, hy - 0.9, hz - 0.5, hx + 1.4, hy + 0.9, hz + 0.6, SK);
    for (const fx of [-1.1, -0.35, 0.4, 1.15]) m.tube([[hx + fx, hy - 0.9, hz + 0.2], [hx + fx * 1.25, hy - 2.9, hz + 0.5]], 0.26, 3, T(0.3, { id }));
    const FALL = 0.62, G2 = 2 * (hy - 3.4) / (FALL * FALL), gid = m.id();
    for (let j = 0; j < 14; j++) { const tau = (((tk / 60 + j * FALL / 14) % FALL) + FALL) % FALL, y = hy - 3.0 - 0.5 * G2 * tau * tau, jx = (hh(j, 1, 3) - 0.5) * 0.5; if (y > 0.6) m.box(hx + jx - 0.22, y - 0.3, hz + 0.3, hx + jx + 0.22, y + 0.3, hz + 0.7, T(j % 3 ? 0.34 : 0.5, { id: gid })); }
  }
  // поднятая рука: рукав вверх, кисть костистая, пальцы врозь; от пальцев — нити к звёздам, гаснут в высоте
  m.tube([[-5.6, 47, 0.8], [-7.6, 55, 1.2], [-9.6, 64, 1.4]], u => 1.6 - 0.45 * u, 5, CLO);
  m.box(-11.2, 64.2, 0.8, -8.2, 66.4, 2.0, T(0.34));
  [[-12, 68], [-11, 69.2], [-9, 69.2], [-8, 68]].forEach(([fx, fy], i) => {
    m.tube([[fx * 0.5 - 4.9, 66.2, 1.4], [fx, fy, 1.5]], 0.26, 3, T(0.32));
    const dx = (i - 1.5) * 9, L = 96 + i * 11, at = u => [fx + dx * u + Math.sin(u * Math.PI) * (i - 1.5) * 1.5, fy + L * u, 1.5 - u * 3], id = m.id();
    for (let s = 0; s < 7; s++) { const u0 = s / 7, u1 = (s + 1) / 7; m.tube([at(u0), at(u1)], 0.17, 3, T(0.55 * (1 - u0) * (1 - u0) + 0.04, { id: (id + s) % 250 + 1 })); }
    const run = ((tk * 0.25 + i * 37) % L + L) % L / L, g = at(run);
    if (run < 0.8) m.box(g[0] - 0.4, g[1] - 0.5, g[2] - 0.4, g[0] + 0.4, g[1] + 0.5, g[2] + 0.4, { ...BONE_S, id: m.id() });       // блеск бежит вверх по нити
  });
  // ворот и голова: серп; в изгибе — лицо, глаза закрыты. С изнанки серп гладкий
  m.box(-5, 48.6, -2.6, 5, 50.6, 2.8, T(0.08));
  { const CY = 56, R1 = 6.16, R2 = 4.9, bx = 3, by = 1, n = 14, zF = 0.7, zB = -0.7, d2r = Math.PI / 180;
    const O = t => { const a = (70.5 + 255.85 * t) * d2r; return [Math.cos(a) * R1, CY + Math.sin(a) * R1]; }, I = t => { const a = (101.1 + 194.65 * t) * d2r; return [bx + Math.cos(a) * R2, CY + by + Math.sin(a) * R2]; };
    const rid = m.id();
    for (let k = 0; k < n; k++) {
      const a = O(k / n), b = O((k + 1) / n), c = I((k + 1) / n), e = I(k / n), tone = 0.56 + hh(k, 5, 17) * 0.2 - (k > 9 ? 0.12 : 0);
      m.quad([a[0], a[1], zF], [e[0], e[1], zF], [c[0], c[1], zF], [b[0], b[1], zF], T(tone, { id: rid }));
      m.quad([a[0], a[1], zB], [b[0], b[1], zB], [c[0], c[1], zB], [e[0], e[1], zB], T(0.36, { id: rid }));
      m.quad([a[0], a[1], zB], [a[0], a[1], zF], [b[0], b[1], zF], [b[0], b[1], zB], T(0.44, { id: rid })); m.quad([e[0], e[1], zF], [e[0], e[1], zB], [c[0], c[1], zB], [c[0], c[1], zF], T(0.22, { id: rid }));
    }
    m.box(1.0, CY - 3.2, 0.1, 3.9, CY + 2.4, 1.05, T(0.4, { id: rid }));                    // лицо в изгибе — одним куском с серпом, без рамки
    mark(m, 1.2, CY + 0.7, 3.2, CY + 1.2, 1.1, { ...NIGHT_S, id: m.id() }); mark(m, 1.3, CY - 2.2, 2.4, CY - 1.8, 1.1, { ...NIGHT_S, id: m.id() }); }
  // горка песка у ног — под ладонью
  m.push().move(9.6, 0, 5.1).lathe([[3.3, 0], [2.0, 1.3], [0.6, 2.5], [0, 2.7]], 7, { smooth: true, tone: 0.07, code: 0, emis: 0 }).pop();
  return m;
}

// ── ЖИТЕЛЬ ── общий крой (sprites/npcs/folkFigure.js): ноги, пальто или фартук до колен или до земли, голова, убор;
// лица без черт; рука с вещью — по работе. o — крой из таблицы игры: { coat, coat2, legs, skin, hair, head, headC,
// len, apronC, belt, tool, act, ph, lit }. Рост — 25, как у странника. Смотрит и работает вперёд, по +z.
// вычерпывает: нагнулся, зачерпнул, выпрямился, плеснул за борт. bend — насколько согнут, toss — насколько опрокинуто ведро, cast — доля полёта воды (−1 — не летит)
export const BAIL = 176;
export function bailAt(u) { const k = ((u % BAIL) + BAIL) % BAIL / BAIL; return { k, bend: k < 0.24 ? smooth(k / 0.24) : k < 0.36 ? 1 : k < 0.56 ? 1 - smooth((k - 0.36) / 0.2) : 0, toss: k < 0.6 ? 0 : k < 0.7 ? smooth((k - 0.6) / 0.1) : k < 0.8 ? 1 : 1 - smooth((k - 0.8) / 0.16), full: k > 0.3 && k < 0.66, cast: k >= 0.63 && k < 0.9 ? (k - 0.63) / 0.27 : -1 }; }
function folkHand(o, tk) {
  const u = tk + (o.ph || 0) * 97;
  switch (o.act) {
    case 'sweep': { const s = Math.sin(u * 0.09); return { f: 3 + s * 2, y: 13, s }; }
    case 'rake': { const s = Math.sin(u * 0.05); return { f: 4 + s * 3, y: 13, s }; }
    case 'wipe': { const a = u * 0.12; return { f: 4 + Math.cos(a) * 1.5, y: 24 - Math.sin(a) * 1.5, s: 0 }; }
    case 'tap': { const k = ((u % 150) + 150) % 150 / 150, up = k < 0.75 ? Math.min(1, k / 0.6) : 1 - (k - 0.75) / 0.25; return { f: 5, y: 19 - (1 - up) * 6, s: up }; }
    case 'write': { const k = ((u % 200) + 200) % 200 / 200; return { f: 1 + (k < 0.7 ? k * 4 : 2.8 - (k - 0.7) * 9), y: 14, s: k }; }
    case 'pole': { const k = Math.sin(u * 0.035); return { f: 4, y: 17 - k * 2, s: k }; }
    // меряет шестом: опустил до дна, подержал, поднял и смотрит, докуда намокло
    case 'sound': { const k = ((u % 260) + 260) % 260 / 260, d = k < 0.28 ? smooth(k / 0.28) : k < 0.5 ? 1 : k < 0.72 ? 1 - smooth((k - 0.5) / 0.22) : 0; return { f: 4.6, y: 21.5 - d * 6.2, s: 1 - d }; }
    case 'bail': { const q = bailAt(u); return { f: 2.4 + 3.8 * q.bend + 3.6 * q.toss, y: 13 - 7.6 * q.bend + 3.4 * q.toss, s: q.toss, b: q.bend }; }
    case 'flip': { const k = ((u % 240) + 240) % 240 / 240, up = k < 0.2 ? k / 0.2 : k < 0.35 ? 1 : 0; return { f: 5 + up, y: 12 + up * 3, s: up }; }
    case 'leaf': { const k = ((u % 300) + 300) % 300 / 300, e = k < 0.5 ? k * 2 : 1; return { f: -3 + e * 8, y: 13 + Math.sin(e * Math.PI) * 3, s: e }; }
    case 'salute': return { f: 2, y: 23, s: 1 };
    case 'hold': return { f: 3.2, y: 20.5, s: 0 };                                          // держится (за лестницу, трос)
    case 'give': { const b = Math.sin(u * 0.03) * 0.4; return { f: 6.4, y: 16 + b, s: 0 }; }       // протягивает
    case 'shake': return { f: 1.4, y: 13.6 + Math.sin(u * 0.45) * 0.5, s: 0 };                    // позванивает ключами
    case 'press': return { f: 4.2, y: 12.2, s: 0 };                                              // прижимает ладонью (лист, стопку)
    case 'grease': { const a = u * 0.08; return { f: 5 + Math.cos(a), y: 20 - Math.sin(a), s: 0 }; }
    case 'doubt': { const q = doubtAt(u); return { f: 1.5 + 3.4 * q.up, y: 14 + 7.6 * q.up, s: q.up }; }   // заносит перо над листом — и опускает
    default: return { f: 0.6, y: 11, s: 0 };
  }
}
// навис над вещью (o.sit и o.over): на коленях, ладони по сторонам от неё, спина к небу, полы разведены — дождь достаётся ему. Вещь — между ладонями и коленями, OVER.Z впереди подошвы
export const OVER = { Z: 4.2, BACK: [[1.5, -7, 2.9, 1.4, 1.1], [4.3, -5.2, 4, 2.7, 0.85], [6.7, -2.1, 4.2, 2.9, 0.5], [8.1, 1.5, 4, 2.6, 0.25], [8.6, 4.9, 3.8, 2.2, 0], [8.1, 7, 2.5, 1.6, -0.3]] };      // хребет от пят к шее: высота, даль, полширины, полтолщины, подъём
function overBody(m, coat, coat2, skin, b) {
  for (const s of [-1, 1]) { m.tube([[s * 1.8, 0.9, -5.6], [s * 2.1, 1.1, 0.4], [s * 1.8, 5.2, -2.6]], 0.95, 4, coat2); m.box(s * 1.8 - 0.8, 0, -8.2, s * 1.8 + 0.8, 1.5, -6, { ...NIGHT, id: m.id() }); }
  const N = 8, ring = ([y, z, w, h, t]) => Array.from({ length: N }, (_, k) => { const a = k / N * Math.PI * 2, v = Math.cos(a) * h; return [Math.sin(a) * w, y + b + v * Math.cos(t), z - v * Math.sin(t)]; }), R = OVER.BACK.map(ring);
  for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < N; k++) { const q = (k + 1) % N; m.quad(R[j + 1][k], R[j + 1][q], R[j][q], R[j][k], { ...(k < 2 || k > 5 ? coat : coat2), id: m.id() }); }
  for (const s of [-1, 1]) {
    const A = R[2][s > 0 ? 2 : 6], B = R[4][s > 0 ? 2 : 6], F = [A, [s * 5, 4.6, -1.4], [s * 5.2, 5.2, 5.4], B]; m.quad(...(s > 0 ? F : F.slice().reverse()), { ...coat, id: m.id() });                       // пола
    m.tube([[s * 3.2, 8.2 + b, 5.6], [s * 5.1, 4.5, 7.2], [s * 4.1, 1, 8.4]], 0.8, 4, coat2); m.push().move(s * 3.9, 0.45, 8.9).box(-0.9, -0.4, -0.8, 0.9, 0.4, 1.1, { ...skin, id: m.id() }).pop();
  }
}
export function buildFolk(m, o, tk) {
  // одежда теплом не красится: жёлтая каска — светлая, не «свеча» (тепло — только у огня и света); киноварь на одежде остаётся
  const ink = (hex, d) => { const k = inkOf(hex || d); return { tone: k.tone, code: k.code === C.CINNABAR ? k.code : 0, emis: 0 }; };
  const coat = ink(o.coat, '#3a3328'), coat2 = ink(o.coat2, '#2a2620'), legs = ink(o.legs, '#241c14'), skin = ink(o.skin, '#c8b89a'), hc = ink(o.headC, '#3a3328'), hair = ink(o.hair, '#2a2620');
  // распорядок (life.js) правит крой: o.sit — сидит (на земле, ступени, в лодке; с o.over — на коленях над вещью), o.look и o.nod — голова повёрнута и наклонена
  // (тело стоит как стоит), o.hold — свободная рука держит убор (ветер)
  const long = o.len === 'long', breath = (((tk + (o.ph || 0) * 131) % 360) + 360) % 360 < 40 ? 0.5 : 0, bend = o.act === 'flip' ? 2 : 0, sit = o.sit ? 1 : 0, drop = sit * (long ? 7.6 : 5.4);
  const top = 25 - breath - bend - drop, sh = top - 6, hem = long ? 1 : sit ? 0.8 : 6, h0 = folkHand(o, tk), h = { f: h0.f, y: h0.y - drop, s: h0.s };
  const over = !!(sit && o.over); if (over) overBody(m, coat, coat2, skin, breath * 0.6);
  // ноги (под длинным пальто не видны): марш — колено по очереди
  if (over) ; else if (sit) {                                                                                  // сидит: колени вверх, ступни вперёд
    for (const sd of [-1, 1]) { m.tube([[sd * 1.5, 1.3, 0.8], [sd * 1.7, 5.0, 4.2]], 0.85, 4, long ? coat : legs); m.tube([[sd * 1.7, 5.0, 4.2], [sd * 1.7, 0.5, 6.2]], 0.75, 4, long ? coat2 : legs); m.box(sd * 1.7 - 0.8, 0, 5.6, sd * 1.7 + 0.8, 0.8, 7.8, { ...NIGHT, id: m.id() }); }
  } else if (!long) {
    const mk = o.act === 'march' ? Math.sin((tk + (o.ph || 0) * 131) * 0.12) : 0;
    for (const sd of [-1, 1]) { const lift = (sd < 0 ? mk > 0.3 : mk < -0.3) ? 4 : 0; m.tube([[sd * 1.5, lift, lift * 0.6], [sd * 1.5, 6.4, 0]], 0.75, 4, legs); m.box(sd * 1.5 - 0.8, lift, -0.7 + lift * 0.6, sd * 1.5 + 0.8, lift + 0.8, 1.8 + lift * 0.6, { ...NIGHT, id: m.id() }); }
  } else m.box(-3, 0, -1.4, 3.2, 0.7, 2.0, { ...NIGHT, id: m.id() });
  // пальто: от плеч к подолу шире; спина темнее. Нагнулся (h0.b) — складывается в поясе
  const wHem = 3.6 + (long ? 2 : 1), stoop = 0.95 * (h0.b || 0), HIP = 7.5, tilt = bend ? 0.22 : 0;
  m.push(); if (over) m.move(0, 8.2 + breath * 0.6, 6.6).rotX(1.3).move(0, -sh - 0.3, 0); else if (stoop) m.move(0, HIP, 0).rotX(stoop).move(0, -HIP, 0); else m.rotX(tilt);
  if (!over) m.lathe([[wHem, hem], [3.5, sh - 0.6], [2.7, sh + 0.5]], 8, { ...coat, sz: 0.62, cap: 'u', inks: k => (k >= 2 && k <= 5 ? coat2 : coat) });
  if (!over && (o.len === 'apron' || o.apronC)) m.quad([-2.2, hem + (long ? 0 : -1), 2.5 + (long ? 1.1 : 0.4)], [2.4, hem + (long ? 0 : -1), 2.5 + (long ? 1.1 : 0.4)], [2.2, sh - 5, 2.45], [-2.0, sh - 5, 2.45], { ...ink(o.apronC, '#8a7a5a'), id: m.id() });
  if (o.belt && !over) m.lathe([[3.75, sh - 6.6], [3.75, sh - 5.6]], 8, { smooth: true, sz: 0.64, ...ink(o.belt) });
  // голова и убор: поворачивается на шее (к идущему, к небу, к работе)
  m.tube([[0, sh + 0.3, 0], [0, sh + 1.4, 0.1]], 0.8, 4, skin);
  const hy = top - 2.5;
  m.push().move(0, sh + 1, 0).rotY(o.look || 0).rotX(-(o.nod || 0)).move(0, -(sh + 1), 0);
  ball(m, 0, hy, 0.2, 2.6, skin, 7);
  switch (o.head) {
    case 'kerchief': m.push().move(0, hy + 0.5, 0).lathe([[2.9, -0.6], [2.95, 0.8], [2.0, 2.2], [0, 2.5]], 7, { smooth: true, ...hc }).pop(); m.tube([[0, hy - 0.2, -2.6], [0.4, hy - 2.6, -3.0]], u => 0.9 - 0.4 * u, 4, hc); break;
    case 'cap': m.push().move(0, hy + 1.5, 0).lathe([[2.8, -0.2], [2.7, 0.9], [0, 1.2]], 7, { smooth: true, ...hc }).pop(); m.box(-1.6, hy + 1.3, 2.2, 1.6, hy + 1.7, 4.0, { ...NIGHT, id: m.id() }); break;
    case 'peaked': m.push().move(0, hy + 1.3, 0).lathe([[2.9, -0.2], [3.4, 1.6], [0, 1.9]], 7, { smooth: true, ...hc }).pop(); m.box(-1.8, hy + 1.1, 2.3, 1.8, hy + 1.5, 4.4, { ...NIGHT, id: m.id() }); m.box(-0.35, hy + 1.9, 2.95, 0.35, hy + 2.6, 3.2, { ...RED_S, id: m.id() }); break;
    case 'hat': m.push().move(0, hy + 1.6, 0).lathe([[4.6, 0], [4.6, 0.4], [2.7, 0.4], [2.6, 3.0], [0, 3.2]], 8, hc).pop(); break;
    case 'hood': m.push().move(0, hy, 0).lathe([[3.2, -2.9], [3.5, 0], [2.6, 2.5], [0, 3.2]], 7, { smooth: true, ...hc }).pop(); m.poly(disc(0, hy - 0.2, 1.9, 2.1, 8).map(([x, y]) => [x, y, 3.1]), { ...NIGHT_S, id: m.id() }); break;
    case 'shaven': break;
    case 'bun': m.push().move(0, hy + 0.9, -0.2).lathe([[2.75, -0.4], [2.6, 1.0], [0, 1.9]], 7, { smooth: true, ...hair }).pop(); ball(m, 0, hy + 2.3, -1.9, 1.1, hair, 5); break;
    case 'helmet': m.push().move(0, hy + 1.0, 0).lathe([[3.9, 0], [3.9, 0.35], [2.95, 0.35], [2.6, 1.9], [0, 2.4]], 8, hc).pop(); break;
    default: m.push().move(0, hy + 1.2, -0.2).lathe([[2.7, -0.3], [2.4, 0.9], [0, 1.5]], 7, { smooth: true, ...hair }).pop(); break;
  }
  m.pop();
  m.pop(); if (over) return m;
  // руки: свободная — вдоль тела (в ветер — держит убор), рабочая — к вещи
  const sy = HIP + (sh - HIP) * Math.cos(stoop) - sh, sz = (sh - HIP) * Math.sin(stoop), S0 = [-3.4, sh + sy, 0.2 + sz], S1 = [3.4, sh + sy, 0.2 + sz], H = [2.6, h.y - bend * 0.4, 2.4 + h.f];
  if (o.hold) { m.tube([S0, [-4.7, sh + 1.4, 1.5], [-2.6, top - 0.9, 1.9]], 0.7, 4, coat2); ball(m, -2.6, top - 0.6, 2.0, 0.7, skin, 4); }
  else if (o.book) {                                                                          // в свободной руке — раскрытый журнал
    m.tube([S0, [-4.6, sh - 5.2, 1.8], [-2.4, sh - 6.4, 4.6]], 0.7, 4, coat2); ball(m, -2.3, sh - 6.4, 4.8, 0.7, skin, 4);
    m.push().move(-0.2, sh - 5.9, 5.4).rotX(0.62); m.box(-3.1, -0.35, -2.2, 3.1, 0, 2.2, WOOD); const pg = m.id(); for (const sd of [-1, 1]) m.box(sd < 0 ? -2.9 : 0.12, 0, -2, sd < 0 ? -0.12 : 2.9, 0.3, 2, { ...BONE, id: pg }); m.pop();
  }
  else if (sit) { m.tube([S0, [-4.0, sh - 3.4, 1.4], [-2.6, sh - 5.6, 3.4]], 0.7, 4, coat2); ball(m, -2.4, sh - 5.8, 3.7, 0.7, skin, 4); }   // сидит — рука на колене
  else { m.tube([S0, [-4.0, sh + sy - 4, 0.6 + sz], [-3.9, sh + sy - 7.2, 0.8 + sz]], 0.7, 4, coat2); ball(m, -3.9, sh + sy - 7.6, 0.8 + sz, 0.7, skin, 4); }
  m.tube([S1, [(S1[0] + H[0]) / 2 + 0.8, (S1[1] + H[1]) / 2 - 1.4, (S1[2] + H[2]) / 2], H], 0.7, 4, coat2); ball(m, H[0], H[1], H[2], 0.75, skin, 4);
  if (o.act === 'salute') m.tube([H, [1.2, top - 1.4, 2.6]], 0.5, 3, skin);
  // вещь в руке
  const [hx, hy2, hz] = H, WD = WOOD, IR = T(0.42);
  switch (o.tool) {
    case 'broom': { const fz = hz + 5 + h.s * 2; m.tube([[hx, hy2 + 4, hz - 1], [hx, 2.6, fz]], 0.3, 3, WD); m.box(hx - 2, 0, fz - 1, hx + 2, 2.6, fz + 1.4, T(0.5)); break; }
    case 'rake': { const fz = hz + 7 + h.s * 2; m.tube([[hx, hy2 + 3, hz - 1], [hx, 0.8, fz]], 0.3, 3, WD); m.box(hx - 3.2, 0, fz - 0.3, hx + 3.2, 0.9, fz + 0.3, WD); break; }
    // шест: dip — сколько под ногами до земли (перевозчик стоит на помосте лодки). Меряет — стоит отвесно, а намокло у него на палец
    case 'pole': if (o.act === 'sound') { const y1 = hy2 - 18.6; m.tube([[hx, hy2 + 9, hz], [hx, y1, hz + 0.3]], 0.32, 3, WD); m.tube([[hx, y1 + 1.5, hz + 0.28], [hx, y1, hz + 0.3]], 0.4, 4, { ...BONE, id: m.id() }); } else m.tube([[hx, hy2 + 12, hz], [hx, -1 - (o.dip || 0), hz + 2]], 0.32, 3, WD); break;
    case 'bucket': { m.push().move(hx, hy2, hz).rotX(1.75 * h.s); m.tube([[-1.75, -1.7, 0], [-1.2, -0.3, 0], [0, 0.1, 0], [1.2, -0.3, 0], [1.75, -1.7, 0]], 0.13, 3, IR); m.lathe([[1.35, -5], [1.8, -1.7]], 9, { smooth: true, ...T(0.52), cap: 'd' }); m.poly(m.ring(9, -1.75, 1.7), bailAt(tk + (o.ph || 0) * 97).full ? { ...BONE, id: m.id() } : { ...NIGHT, id: m.id() }); m.pop(); break; }
    case 'hammer': { const e = [hx, hy2 - 3 - (1 - h.s) * 3, hz + 6]; m.tube([[hx, hy2, hz], e], 0.26, 3, WD); m.box(e[0] - 0.9, e[1] - 0.8, e[2] - 0.6, e[0] + 0.9, e[1] + 0.8, e[2] + 0.9, IR); break; }
    case 'lantern': m.box(hx - 1.1, hy2 - 4.6, hz - 1.1, hx + 1.1, hy2 - 0.9, hz + 1.1, T(0.16)); m.box(hx - 0.5, hy2 - 3.8, hz + 1.1, hx + 0.5, hy2 - 1.8, hz + 1.2, o.lit ? { ...CANDLE, emis: 2, id: m.id() } : T(0.3, { id: m.id() })); break;
    case 'board': m.box(hx - 3.6, hy2 - 0.6, hz + 0.2, hx - 0.2, hy2 + 4.2, hz + 0.6, { ...BONE, id: m.id() }); m.tube([[hx, hy2, hz + 0.6], [hx + 0.8, hy2 + 2.8, hz + 1.0]], 0.14, 3, DARK); break;
    case 'book': m.box(hx - 3.8, hy2 - 1.0, hz, hx - 0.2, hy2 + 3.6, hz + 0.9, WD); m.box(hx - 3.4, hy2 - 0.6, hz + 0.9, hx - 0.6, hy2 + 3.2, hz + 1.0, { ...BONE_D, id: m.id() }); break;
    case 'paddle': m.tube([[hx, hy2, hz], [hx, hy2 - 3, hz + 5]], 0.26, 3, WD); m.box(hx - 1.5, hy2 - 3.5, hz + 4.6, hx + 1.5, hy2 - 3.1, hz + 7.2, T(0.5)); break;
    case 'cloth': m.box(hx - 0.9, hy2 - 0.9, hz + 0.4, hx + 0.9, hy2 + 0.9, hz + 0.9, { ...BONE, id: m.id() }); break;
    case 'leaf': m.quad([hx - 1, hy2 - 1, hz + 0.6], [hx + 1, hy2 - 1, hz + 0.6], [hx + 1, hy2 + 1.2, hz + 0.6], [hx - 1, hy2 + 1.2, hz + 0.6], { ...RED_S, id: m.id() }); break;
    case 'keys': { const id = m.id(); for (const kx of [-0.7, 0, 0.7]) m.box(hx + kx - 0.15, hy2 - 3 - Math.abs(kx), hz + 0.3, hx + kx + 0.15, hy2 - 0.9, hz + 0.5, T(0.5, { id })); break; }
    case 'stamp': m.box(hx - 0.7, hy2 - 0.4, hz - 0.2, hx + 0.7, hy2 + 2.4, hz + 1.2, WD); m.box(hx - 0.9, hy2 - 1.0, hz - 0.4, hx + 0.9, hy2 - 0.4, hz + 1.4, { ...RED_S, id: m.id() }); break;
    case 'letter': m.quad([hx - 1.5, hy2 - 0.2, hz + 0.6], [hx + 1.5, hy2 - 0.2, hz + 0.6], [hx + 1.5, hy2 + 1.8, hz + 0.9], [hx - 1.5, hy2 + 1.8, hz + 0.9], { ...BONE, id: m.id() }); break;
    case 'cup': m.box(hx - 0.7, hy2 - 0.2, hz + 0.3, hx + 0.7, hy2 + 1.3, hz + 1.7, { ...BONE, id: m.id() }); break;
    case 'pen': m.tube([[hx - 0.1, hy2 - 1.1, hz + 0.7], [hx + 0.7, hy2 + 2.7, hz + 0.1]], 0.17, 4, T(0.9)); break;
    case 'oilcan': m.box(hx - 0.9, hy2 - 0.2, hz + 0.2, hx + 0.9, hy2 + 1.6, hz + 1.8, IR); m.tube([[hx, hy2 + 1.2, hz + 1.8], [hx, hy2 + 3, hz + 4.2]], 0.16, 3, IR); break;
    default: break;
  }
  return m;
}

// ── ВЕЩИ ЖИТЕЛЕЙ ── то, что в рисунке стоит при жителе; меры — точки рисунка, лицом по +z
// флигель бюро находок: окошко без номера, за ним стеллаж с бирками и приёмщик — голова и плечи (уходит вглубь сверять
// и возвращается). k — во сколько раз флигель крупнее рисунка (он — часть Канцелярии); человек в окне — в свой рост
// part — 'thing' — сам флигель, 'man' — один приёмщик: человек съезжает раньше огня, а флигель горит вместе с Канцелярией (main.js, F.thing)
export function buildAnnex(m, tk, k = 2, part = '') {
  const W2 = 10 * k, Hh = 22 * k, Dp = 13 * k, WALL = T(0.62);
  if (part !== 'man') {
  m.box(-W2, 0, -Dp, W2, Hh, 0, { ...WALL, skip: 'f' }); m.box(-W2 - 0.8 * k, Hh, -Dp - 0.8 * k, W2 + 0.8 * k, Hh + 1.6 * k, 0.8 * k, T(0.2));
  const hole = { x0: -6 * k, x1: 6 * k, y0: 9 * k, y1: 17 * k, depth: 5 * k, back: { ...NIGHT, tone: 0.03 }, jamb: T(0.24) };
  wall(m, -W2, W2, 0, Hh, 0, [hole], WALL);
  m.box(-7 * k, 8.4 * k, 0, 7 * k, 9 * k, 1.2 * k, WOOD);                                       // подоконник
  // стеллаж в глубине: полки и бирки — киноварь, кость, пепел
  { const zs = -5 * k + 0.3, id = m.id(); for (const y of [11.6, 14.4]) m.box(-5.6 * k, y * k, zs, 5.6 * k, y * k + 0.3 * k, zs + 1.6 * k, T(0.3, { id }));
    TOWN_INK.annex(m, { k, z: zs + 1.35 * k }); }
  }
  if (part !== 'thing' && (((tk + 900) % 1800) + 1800) % 1800 < 1500) {                                             // приёмщик у окна
    const y0 = 9 * k - 19 + 0.4;                                                                // плечи — над подоконником
    m.push().move(0.5 * k, y0, -2.6 * k);
    m.lathe([[3.9, 14], [3.5, 18.4], [2.7, 19.5]], 8, { sz: 0.62, cap: 'u', ...T(0.3) });
    ball(m, 0, 22.5, 0.2, 2.6, T(0.72), 7);
    m.push().move(0, 23.7, -0.2).lathe([[2.7, -0.3], [2.4, 0.9], [0, 1.5]], 7, { smooth: true, ...T(0.5) }).pop();
    m.pop();
  }
  return m;
}
// будка суфлёра: низкий козырёк раковиной, внутри тёплый отсвет, видна макушка и рука с тетрадью (листает)
export function buildPrompterBox(m, tk, part = '') {
  const SH = T(0.17), n = 8;
  if (part !== 'man') {
  for (let k = 0; k < n; k++) {                                                                   // раковина: сзади выше, к залу раскрыта
    const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n, P = (a, r, y) => [Math.cos(a) * r, y, -Math.sin(a) * r * 0.8];
    m.quad(P(a0, 8, 0), P(a1, 8, 0), P(a1, 6.6, 9.5), P(a0, 6.6, 9.5), T(k % 2 ? 0.17 : 0.2, { id: m.id() }));
    m.tri(P(a0, 6.6, 9.5), P(a1, 6.6, 9.5), [0, 12, -2.2], SH);
  }
  m.box(-8, 0, -0.4, 8, 2.2, 0.4, T(0.2));
  }
  if (part === 'thing') return m;
  m.box(-5, 2.4, -3.2, 5, 4.2, -2.8, { tone: 0.72, code: 0, emis: 0.45, id: m.id() });           // отсвет страниц
  m.push().move(-2.2, 1.2, -1.6).lathe([[2.5, 2.4], [2.3, 4.6], [0, 5.6]], 7, { smooth: true, ...T(0.2) }).pop();   // макушка
  const kx = Math.sin(tk * 0.06) > 0 ? 0.9 : 0;
  m.box(2.2 + kx, 3.4, -1.2, 5.0 + kx, 5.6, -0.9, { ...BONE, id: m.id() }); ball(m, 2.0 + kx, 3.2, -1.0, 0.7, T(0.72), 4);
  return m;
}
// таблички у обжигальщика: три ряда сырой глины сохнут на земле; иные треснули
export function buildKilnRows(m, tk) {
  const day = Math.floor(tk / 43200);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const x = i * 4 + (row & 1), z = -row * 3.4, id = m.id();
    m.box(x, 0, z - 2.2, x + 3, 0.7, z, T((i + row) & 1 ? 0.6 : 0.46, { id }));
    if ((((i * 7 + row * 3 + day) % 9) + 9) % 9 === 0) m.quad([x + 1.3, 0.74, z - 2.2], [x + 1.7, 0.74, z - 2.2], [x + 1.5, 0.74, z], [x + 1.1, 0.74, z], { ...NIGHT_S, id });
  }
  return m;
}

// ── КТО ГДЕ СТОИТ ── по роли места (loc.npc): at(l) — где ноги на карте мира, yaw — куда повёрнута (от юга к востоку),
// build(m, tk, l) — фигура в своих осях, thing(m, l, tk) — вещь, при которой она живёт (флигель, будка, ряды табличек): стоит, и когда человек съехал, r — упор, h — на какой высоте взгляд; named — место носит своё
// название (это не имя человека). Жители с кроем из таблицы игры встают общим кроем; кого здесь нет — остаётся карточкой
const resident = id => RESIDENTS.find(r => r.id === id);
const folkOf = (id, l, tk) => { const S = resident(id), F = S && S.fig ? S.fig(l, tk) : null; return F ? { x: F.x - (l.x + l.w / 2), up: -F.gy, o: F.o } : null; };
const folkYaw = o => (o.dir || 1) * (o.act && o.act !== 'idle' ? 1.15 : 0.45);                   // работает — боком к работе, стоит — вполоборота
export const FIGURES = {
  // свет — от пламени ветки. Распорядок (life.js): днём лицо идёт за солнцем, ночью маска опущена, лучи стоят, ветка ниже
  // взошёл (E.rise, solrise.js) — part: main.js собирает тело и пламя порознь
  sol: { at: l => [l.x + 14, l.y + 44], yaw: 0, r: 9, h: 44, rises: true, light: { x: 12.4, y: 56, z: 3, r: 92, k: 0.85 },
    build: (m, tk, l, E, f, part = '') => {
      if (!E || !f) return buildSol(m, tk);
      const c = Math.cos(f.yaw), sn = Math.sin(f.yaw), sun = E.sun ? [E.sun[0] * c - E.sun[2] * sn, E.sun[1], E.sun[0] * sn + E.sun[2] * c] : null;   // солнце — в осях фигуры
      const g = growStep(f.mem, E.rise || 0, tk), L = solEase(f.mem, solLife(E.time, sun, g), tk);
      f.mem.key = L.key; if (f.light) f.light.Y = f.lightY - 7 * L.arm;
      if (!(g > 0)) return part === 'fire' ? m : buildSol(m, tk, L);
      const q = stateOf(g, tk, { rot: L.rot, eye: [E.ex - f.p[0], (E.ey ?? 21) - f.p[1], E.ez - f.p[2]], px: E.px, calm: E.calm, mus: E.mus, hit: E.hit }), at = buildRisen(m, tk, L, q, f.mem, f.ground || (() => 0), part);
      if (f.light) { f.light.X = at[0]; f.light.Y = at[1]; f.light.Z = at[2]; f.light.r = 92 + 90 * g; }
    } },
  elder: { at: l => [l.x + 12, l.y + 28], yaw: 0, r: 12, h: 24, inside: true, build: (m, tk) => buildElder(m, tk) },   // сидит внутри палатки (она теперь формой, town.js): в восьми точках за её стойками
  nocturnal: { at: l => [l.x + 16, l.y + 62], yaw: 0, r: 9, h: 40, build: (m, tk) => buildNocturnal(m, tk) },
  folk_lostfound: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, rect: [-21, 21, -26, 2], h: 26, named: true, build: (m, tk) => buildAnnex(m, tk, 2, 'man'), thing: m => buildAnnex(m, 0, 2, 'thing') },
  folk_prompter: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, r: 8, h: 6, named: true, build: (m, tk) => buildPrompterBox(m, tk, 'man'), thing: m => buildPrompterBox(m, 0, 'thing') },
  // перевозчик в сухом русле: лодка стоит на полозьях, он — в ней (sky_paper.js buildFerry). Сухо — идёт на шесте, подошли — ждёт у сходней; дождь — меряет шестом, не пришла ли вода, и вычерпывает лодку: переходит
  // с кормы на середину и обратно. Вода летит за борт на песок
  folk_ferryman: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, rect: [-22, 22, -9, 9], h: 20, named: true, thing: m => buildFerry(m),
    build: (m, tk, l, E, f) => {
      const F = folkOf('folk_ferryman', l, tk); if (!F) return; m.push().rotY(FERRY.yaw).rotZ(0.03);
      const mem = (f && f.mem) || {}, fill = AIR.rain > 0 || AIR.wet > 0 ? pondLevel(AIR) : 0; ferryBilge(m, AIR, fill, tk);
      const L = E ? folkLife('folk_ferryman', F, F, condOf(mem, { time: E.time, wind: E.wind, dist: Math.hypot(E.ex - f.p[0], E.ez - f.p[2]), tk }), mem) : { key: '', o: F.o, look: false }, o = { ...L.o }, bail = L.key === 'вычерпывает лодку', test = L.key === 'меряет шестом', S0 = bail ? [FERRY.WELL[0], FERRY.WELL[1], -1.2] : [FERRY.DECK[0] + (test ? 0.8 : -0.6), FERRY.DECK[1], test ? 0 : 1.7];
      const P = easeTo(mem, S0, tk, 0.16), yaw = turnTo(mem, 'face', mem.go ? 1.4 * mem.go : bail ? 0.5 : test ? 1.35 : folkYaw(o), tk, 0.05); o.dip = P[1] - 0.4;
      if (mem.go) { o.act = 'march'; o.tool = null; o.sit = 0; } if (bail && !mem.go) m.tube([[-17, 6.4, -4.4], [18, 6.5, -4.9]], 0.32, 3, WOOD);                             // черпает — шест лежит на борту
      if (E) { const c = Math.cos(FERRY.yaw), s = Math.sin(FERRY.yaw), X = f.p[0] + P[0] * c + P[2] * s, Z = f.p[2] - P[0] * s + P[2] * c; let d = Math.atan2(E.ex - X, E.ez - Z) - FERRY.yaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); o.look = turnTo(mem, 'head', L.look ? Math.max(-1, Math.min(1, d)) : 0, tk); if (test && !mem.go) o.nod = 0.15 - 0.55 * smooth(folkHand(o, tk).s);
        // плеснул — слышно: вода о песок
        const q = bail && !mem.go ? bailAt(tk + (o.ph || 0) * 97) : null; if (q && q.cast >= 0 && !mem.cast) sound({ x: E.ex - X, z: E.ez - Z, yaw: E.yaw }, 'ferry:bail', [0.7, b => b.drops(0.8, 26, 320, 1300, 0.3, 0.02).hiss(0.7, 500, 3600, 0.34, 0.16, 0.12, 1.7, 90).grit(0.3, 40, 900, 3600, 0.5, 0.25, 0.2)], 0, 0, { R: 210, lv: 0.06, rate: 0.92 + 0.16 * hh(Math.round(tk / BAIL), 3, 7) }); mem.cast = !!(q && q.cast >= 0); }
      m.push().move(P[0], P[1], P[2]).rotY(yaw); buildFolk(m, o, tk);
      if (bail && !mem.go) { const q = bailAt(tk + (o.ph || 0) * 97), w = { ...BONE_S, id: m.id() }; if (q.cast >= 0) for (let i = 0; i < 9; i++) { const t = q.cast * 0.78 - 0.018 * i; if (t < 0) continue; const vx = (hh(i, 1, 5) - 0.5) * 5, vz = 27 + 6 * hh(i, 2, 5), vy = 9 + 5 * hh(i, 3, 5), at = u => [2.6 + vx * u, 15.4 + vy * u - 70 * u * u, 9.4 + vz * u], a = at(t), b = at(Math.max(0, t - 0.035)); if (a[1] < -P[1] - 2) continue; m.tube([b, a], 0.34 - 0.02 * i, 3, w); } }
      m.pop(); m.pop();
    } },
  // наблюдательница погоды: вышка с листом и чашки — своей вещью (sky_east.js sky_met). Она стоит у листа, вполоборота к дороге, пишет в журнал; в дождь (life.js «заносит перо»)
  // поворачивается к листу. Начало — у её ног, оси — вышки
  folk_weather: { at: l => { const [x, y] = MET.at(l), a = toTown(x, y), [u, v] = MET.STAND; return [x + u * Math.cos(a) + v * Math.sin(a), y - u * Math.sin(a) + v * Math.cos(a)]; }, yaw: 0, r: 4.5, h: 16, named: true,
    build: (m, tk, l, E, f) => {
      const F = folkOf('folk_weather', l, tk); if (!F) return; const mem = f ? f.mem : {}, face = toTown(...MET.at(l)), ex = E && f ? E.ex - f.p[0] : 0, ez = E && f ? E.ez - f.p[2] : 0, Lf = E && f ? folkLife('folk_weather', F, F, condOf(mem, { time: E.time, wind: E.wind, dist: Math.hypot(ex, ez), tk }), mem) : { o: F.o };
      const o = { ...Lf.o }, doubt = o.act === 'doubt', q = doubtAt(tk + (o.ph || 0) * 97), up = doubt && q.up > 0.92, yaw = turnTo(mem, 'body', doubt ? MET.TURN : -0.62, tk, 0.03), [sx, sz] = MET.STAND;
      if (o.tool === 'board') { o.tool = up ? null : 'pen'; o.book = true; } if (doubt) o.nod = 0.62 * q.look;
      let d = Math.atan2(ex, ez) - face - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); o.look = turnTo(mem, 'head', Lf.look ? Math.max(-1, Math.min(1, d)) : 0, tk);
      m.push().rotY(face); m.push().rotY(yaw); buildFolk(m, o, tk); m.pop();
      if (up) { const h = folkHand(o, tk), c = Math.cos(yaw), s = Math.sin(yaw), z = 2.4 + h.f; m.push().move(-sx, 0, -sz); buildPen(m, [sx + 2.6 * c + z * s, h.y, sz - 2.6 * s + z * c], q); m.pop(); }
      m.pop();
    } },
  // подметальщик: ступени — своей вещью (sky_east.js sky_steps), блюдце живёт здесь. Метёт сверху вниз, ступень за ступенью; в дождь (life.js «ждёт у блюдца») сидит на второй
  // ступени и смотрит, как полнится
  folk_sweeper: { at: () => STAIR.AT, yaw: 0, r: 0, rect: [0, 0, 0, 0], h: 16, named: true,
    build: (m, tk, l, E, f) => {
      const F = folkOf('folk_sweeper', l, tk); if (!F) return; const mem = f ? f.mem : {}, face = toTown(...FIGURES.folk_sweeper.at(l)), ex = E && f ? E.ex - f.p[0] : 0, ez = E && f ? E.ez - f.p[2] : 0, Lf = E && f ? folkLife('folk_sweeper', F, F, condOf(mem, { time: E.time, wind: E.wind, dist: Math.hypot(ex, ez), tk }), mem) : { o: F.o, key: 'метёт' };
      const o = { ...Lf.o }, sit = !!o.sit, [k, busy] = sweepAt(tk), S = sit ? STAIR.SEAT : [STAIR.SPOT[0], k, STAIR.SPOT[1]], [y, z] = treadAt(S[1], S[2]), P = easeTo(mem, [S[0], y, z], tk, 0.16), going = mem.go !== 0 || (!sit && !busy);
      if (going) { o.act = 'march'; o.sit = 0; o.tool = 'broom'; } const yaw = turnTo(mem, 'body', sit && !going ? 0.32 : going && !sit ? Math.PI - 0.3 : 0.5, tk, 0.045);
      let d = Math.atan2(ex, ez) - face - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); o.look = turnTo(mem, 'head', Lf.key === 'ждёт у блюдца' ? 0.55 : Lf.look ? Math.max(-1, Math.min(1, d)) : 0, tk);
      m.push().rotY(face); m.push().move(...P).rotY(yaw); buildFolk(m, o, tk); m.pop();
      if (sit && !going) { const [by, bz] = treadAt(0, 0.55); m.push().move(-15.6, by, bz).rotY(-0.12); buildBroom(m); m.pop(); }      // веник лёг на нижнюю ступень
      const ring = E ? liveSaucer(m, E, mem) : 0; m.pop();
      if (ring && f) { const c = Math.cos(face), s = Math.sin(face), [, sz] = treadAt(STAIR.SAUCER[1], STAIR.SAUCER[2]); hit({ x: ex, z: ez, yaw: E.yaw }, 'cup', STAIR.SAUCER[0] * c + sz * s, -STAIR.SAUCER[0] * s + sz * c, { R: 120, lv: 0.045, rate: ring, soft: 1.4 }); }
    } },
  folk_kiln: { at: l => [l.x + l.w / 2, l.y + l.h], yaw: 0, r: 0, h: 16, named: true,
    thing: m => buildClay(m),                                                        // ряды табличек живые: в дождь она их уносит (sky_south.js liveKiln)
    build: (m, tk, l, E, f) => {
      const F = folkOf('folk_kiln', l, tk); if (!F) return;
      const R = E && f ? kilnPose() : null; if (R) { f.mem.key = R.key; m.push().move(R.x, R.y, R.z).rotY(R.yaw); buildFolk(m, { ...F.o, ...R.o }, tk); if (R.hand) rawTile(m); m.pop(); return; }
      const o = E && f ? folkStill('folk_kiln', F, f, E, tk) : F.o;
      m.push().move(F.x, F.up, 1).rotY(folkYaw(o)); buildFolk(m, o, tk); m.pop();
    } },
};
// житель, который с места не сходит (у рядов табличек, на Каланче): распорядок правит только крой — чем занят, как держит голову
export function folkStill(id, F, f, E, tk) {
  return folkLife(id, F, F, condOf(f.mem, { time: E.time, wind: E.wind, dist: Math.hypot(E.ex - f.p[0], E.ez - f.p[2]), tk }), f.mem).o;
}
// житель на своей вещи, собранной отдельно (смотритель на Каланче): только фигура — в осях места, выше земли на up
export function folkOn(id, l, tk) { return folkOf(id, l, tk); }
export { folkYaw };
