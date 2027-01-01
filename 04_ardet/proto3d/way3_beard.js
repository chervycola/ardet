// ═══════════════════════════════════════
// ХЛЕБ ПОД БОРОДОЙ — путь «Пустое место» (кольцо 1, равнина). Слово автора 01.01: «Ставить спорынью». Замысел — weave/SPORYNYA_2026-12-31.md; ход съевшего — eattrip.js, мир точками — grainprint.js, петух — way3_rooster.js.
//   Как было: последнюю горсть ржи не жали. «Завязать Илье бороду», «завить бороду» — «кончив жниво, покидают клок на будущие урожаи» (Даль). Жнея трижды обходила куст; кому вертит — «Волосу, или Велесу, другояко скажут» (Череповецкий уезд,
//   Е. Барсов, 1878; по Б. Успенскому, 1982). Крутила «по солнышку», не голой рукой (М. Громыко, «Мир русской деревни», 1991); перевязывала «ржаной соломинкой, красной ниткой или лентой» (Д. Зеленин, «Восточнославянская этнография», 1927);
//   траву у корня выпалывали, под колосья клали хлеб с солью, обкладывали камнями и серпами (Большая российская энциклопедия). Против солнца крутит колдун, и это уже залом. «Кто дотронется до закрута, того, по народному поверью, изогнет
//   и скорчит — подобно завитым колосьям» (А. Афанасьев, «Поэтические воззрения», т. 1, 1865). Ел ли потом кто этот хлеб, записей не нашли.
//   «Спорынья въ квашню! привѣтъ вошедшаго; отвѣтъ: Сто рублей въ мошну!» — Даль, «Спорить»; в той же статье спорынья — и «успѣхъ, удача… ростъ», и «болезненное черное зерно во ржи… крючки, рожки». Слова на полотенцах вышивали крестом,
//   печатными буквами, парами на двух концах, — по альбомам для рукоделия восьмидесятых годов XIX века; бывало, слово не помещалось, и от него оставался первый слог (Г. Маслова, 1978; Смоленский музей-заповедник).
//   Рожь по золе: «по пожогу, почти без всякой подготовки земли, лядо засевается озимою рожью» (Новый энциклопедический словарь, «Огневое хозяйство»); одно зерно давало «тридцать и более колосьев» (Л. Милов, о Тверской губернии 1780-х).
//   Что видно: у дороги сжатая полоса, на краю её — последние колосья, завитые узлом. Узел обмотан красной ниткой, и конец её тянется в воздухе, туго, — и за несколько шагов сходит на нет, будто дальше её просто не видно. Там, где она
//   кончилась бы, сидит петух. У подножия полотенце, по кайме — петушки, клюв к клюву; на нём коврига, краюха отрезана. На конце к дороге — «СПОРЫНЬЯ ВЪ КВАШНЮ»; кто обойдёт бороду по натоптанному, прочтёт и ответ: «СТО РУБЛЕЙ ВЪ МОШ». Среди колосьев три чёрных рога.
//   Что случается — F: нагнуться иначе нельзя, выходит поклон. Краюха взята; и, жуя, он выпрямляется сквозь колосья, и рога проходят у самых глаз. Дальше почти минуту — ничего. Краюха назавтра лежит снова.
//   После пожара — чёрная стерня. Проходит несколько минут, и на золе встают ростки — рядами, как легло зерно, — потом трава по пояс, потом рожь, гуще и выше прежней, вся под ветром в одну сторону, где и полегла; кто-то опять завил бороду и положил хлеб — кто, не видно: пока смотришь, это просто рожь. Чёрных рогов в ней много.
// Наше: полотенца с такими словами не нашли, и говорили их в избе, а не в поле; рог крупнее настоящего раз в пять, колос — вдвое; рожки в колосе едока не отравят — нужна примесь в муке, и действует она через часы, а не через минуту; нитка, что не кончается.
// Чего мир не говорит: чей это был хлеб. По закону край поля — «бедному и пришельцу» (Левит 19); значит, съевший — или вор, или тот, кому и оставлено.
// Свои оси: +z — к дороге, к стоящему над хлебом; +x — вправо от него, туда и уходит нитка; ноль — борода на земле. В мире повёрнуто на TURN. Чистый модуль (test/way3_beard.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { aimBy } from './ride.js';
import { ashAge, burnAt, burnNow, burnsAt } from './burn.js';
import { track } from './road_s_track.js';
import { THREADS } from './threads3.js';
import { cockRows } from './way3_rooster.js';
import { eatSound } from './eatsound.js';

const unit3 = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, RED = { tone: 0.6, code: C.CINNABAR, emis: 0 };
// место: в раскладке мира «Борода» молчит в середине первого кольца (src/world/aftermath.js am_beard, 15164, 10454), но там теперь, через дорогу, котёл Арианта — и она отошла по той же дороге на четыреста
// единиц дальше от городка, на южную обочину; карточку на прежнем месте объём не ставит (world.js)
export const BEARD = { AT: [15541, 10373], TURN: -2.535 };
// связь с ходом (main.js): есть ли сегодня хлеб; сделан укус; ходит ли странник съевшим; crow — которым криком кричать петуху (way3_rooster.js)
export const MEAL = { fresh: () => true, bite: () => {}, k: () => 0, crow: 0 };
const cT = Math.cos(BEARD.TURN), sT = Math.sin(BEARD.TURN);
export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];      // свои оси → мир от подошвы, и обратно
const land = g => (x, z) => g(...out(x, z));
// ── НИТЬ ── та же, что видит съевший (threads3.js, путь «Пустое место», от бороды к палатке Старца): узел бороды — её начало
const WAY = THREADS.find(q => q[0] === 'mesto'), I0 = WAY[2].findIndex(q => q[0] === 'path_beard'), [, AX, AY, AH] = WAY[2][I0], [, BX, BY, BH] = WAY[2][I0 + 1], LEN = Math.hypot(BX - AX, BY - AY);
export const NIT = { DIR: into((BX - AX) / LEN, (BY - AY) / LEN), LIFT: WAY[1], RISE: (BH - AH) / LEN };
export const nitAt = s => [NIT.DIR[0] * s, NIT.LIFT + NIT.RISE * s, NIT.DIR[1] * s];                // в своих осях вещи, от подошвы
const KNOT = NIT.LIFT;
// рожь на пепле: сколько выросла (0…1) и завита ли снова — по ней петух возвращается (way3_rooster.js)
export const RYE = { k: 0, tied: false, at: -1 };
// кто сейчас кланяется: отсюда живое берёт взятую краюху
export const NOW = { bow: null };

// ── НАТОПТАНО ── бороду обходят: от дороги, кругом и обратно
const AROUND = track([[-6.6, 16.6], [-8.6, 9], [-10.4, -2.4], [-8.8, -13.6], [-1, -17.2], [6.6, -13.6], [9.6, -4], [9.2, 6], [7.2, 16.4]], 2.4, 6), offPath = (x, z) => AROUND.reduce((d, q) => Math.min(d, Math.hypot(q[0] - x, q[1] - z)), 1e9);
// лента по земле: края сходят на нет, след неровный; и по золе она видна
function trodden(m, G) {
  const N = AROUND.length, id = m.id(), R = AROUND.map(([x, z], k) => { const a = AROUND[Math.max(0, k - 1)], b = AROUND[Math.min(N - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, w = 1.15 + 0.3 * Math.sin(k * 1.9); return [-1.9, -1, 1, 1.9].map((o, i) => { const X = x + nx * o * w, Z = z + nz * o * w; return [X, G(X, Z) + (i % 3 ? 1 : 0), Z]; }); });
  for (let k = 0; k + 1 < N; k++) for (let i = 0; i < 3; i++) m.quad(R[k][i], R[k][i + 1], R[k + 1][i + 1], R[k + 1][i], { tone: i === 1 ? 0.58 : 0.47, code: C.GROUND, emis: 0, id });
}
// ── ПОЛОСА ── рядами от дороги прочь: гребень от сохи — светлый, в соломе, борозда — тёмная. Стерня пучками, с одним наклоном: серпом тянут на себя. Сгорело — тот же ряд, чёрный
const ST = { X0: -36, X1: 6, Z0: 6, Z1: -98, ROW: 3 }, NROW = Math.round((ST.X1 - ST.X0) / ST.ROW), wave = z => 1.1 * Math.sin(z * 0.047 + 0.6) + 0.5 * Math.sin(z * 0.13 + 2);
const rowEnds = k => { const e = Math.min(k, NROW - 1 - k), x = ST.X0 + (k + 0.5) * ST.ROW, back = AROUND.reduce((z, q) => (Math.abs(q[0] - x) < 2.4 && q[1] < 0 ? Math.min(z, q[1]) : z), 1e3); return [Math.min(back - 2.6 - 1.4 * roll(k, 7), ST.Z0 - 7 * roll(k, 3) ** 1.4 - Math.max(0, 2 - e) * 4 * roll(k, 4)), ST.Z1 + 22 * roll(k, 5) + Math.max(0, 2 - e) * 9 * roll(k, 6)]; }, rowX = (k, q, z) => ST.X0 + (k + q) * ST.ROW + wave(z) + 0.35 * Math.sin(z * 0.31 + k * 2.1);
function strip(m, G, hot) {
  const stalk = hot ? NIGHT : BONE; for (let k = 0; k < NROW; k++) {
    const [za, zb] = rowEnds(k), n = Math.ceil((za - zb) / 13), id = m.id(), P = (q, z, up) => { const x = rowX(k, q, z); return [x, G(x, z) + up, z]; };
    for (let j = 0; j < n; j++) { const a = mix(za, zb, j / n), b = mix(za, zb, (j + 1) / n), e0 = j ? 1 : 0.2, e1 = j < n - 1 ? 1 : 0.2; m.quad(P(0, a, 0.2), P(0.6, a, 0.85 * e0), P(0.6, b, 0.85 * e1), P(0, b, 0.2), T(hot ? 0.1 : 0.74, { id })); m.quad(P(0.6, a, 0.85 * e0), P(1, a, 0.2), P(1, b, 0.2), P(0.6, b, 0.85 * e1), T(hot ? 0.03 : 0.14, { id })); }
    for (let z = za - 1, i = 0; z > zb + 1; i++) {
      const near = z > -35; z -= near ? 2.8 + 0.8 * roll(i, k + 9) : 4.9; if (roll(i, k + 11) < 0.16 || (near && offPath(rowX(k, 0.4, z), z) < 1.9)) continue; const S = hot ? 1 : near ? 3 : 2; for (let q = 0; q < S; q++) {
        const zz = z + 1.5 * (roll(i, k + 30 + q) - 0.5), x = rowX(k, 0.4, zz) + 1.5 * (roll(i, k + 20 + q) - 0.5), h = (1.9 + 1.5 * roll(i, k + 40 + q)) * (hot ? 0.55 : 1), lx = 0.7 * (roll(i, k + 50 + q) - 0.4), w = 0.14, y = G(x, zz) + 0.45, r = Math.hypot(x, zz); if (r < 4 || onTowel(x, zz)) continue;
        if (near && !q) m.quad([x - w, y, zz], [x + w, y, zz], [x + w + lx, y + h, zz + 0.7], [x - w + lx, y + h - 0.35, zz + 0.7], { ...stalk, id }); else m.tri([x - w * 1.7, y, zz], [x + w * 1.7, y, zz], [x + lx, y + h * 1.15, zz + 0.7], { ...stalk, id }); } }
  }
}

// ── ПОЛОТЕНЦЕ ── один конец — к дороге, под хлебом; другой обошёл бороду и лёг за ней; под словами холст прямой, гнётся там, где собран. u — поперёк, −1…1; v — вдоль, единиц от дорожного конца
const MID = spline([[0.5, 0, 11.6], [0.35, 0, 8], [0.05, 0, 4.9], [-2.9, 0, 3.1], [-5.2, 0, 0.1], [-4.7, 0, -3.2], [-2.6, 0, -7.2], [-0.9, 0, -12]], 5).map(p => [p[0], p[2]]), ARC = MID.reduce((L, p, i) => { L.push(i ? L[i - 1] + Math.hypot(p[0] - MID[i - 1][0], p[1] - MID[i - 1][1]) : 0); return L; }, []);
export const CLOTH = { L: ARC.at(-1), HW: 4.7, CELL: 0.155, ID: 244 };
const midAt = v => { let i = 1; while (i < MID.length - 1 && ARC[i] < v) i++; const k = (v - ARC[i - 1]) / (ARC[i] - ARC[i - 1]), a = MID[i - 1], b = MID[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const gather = v => smooth((v - 7.2) / 4.6) * smooth((CLOTH.L - 7.4 - v) / 4.4), onTowel = (x, z) => MID.some(([a, b], i) => Math.hypot(x - a, z - b) < CLOTH.HW * mix(1, 0.5, gather(ARC[i])));      // gather — насколько собрано в складки: у концов — нет, у бороды — да
export function clothAt(G, u, v, up = 0) {
  const [x0, z0, dx, dz] = midAt(cl(v, 0, CLOTH.L)), q = gather(v), h = CLOTH.HW * mix(1, 0.42, q), x = x0 - dz * u * h, z = z0 + dx * u * h, f = mix(0.13 * Math.sin(u * 4.1 + v * 0.9) + 0.1 * Math.sin(v * 1.7 + u * 1.4), 0.75 * Math.abs(Math.sin(u * 5.6 + v * 0.35)) + 0.12 * Math.sin(v * 2.1), q);
  return [x, G(x, z) + 0.42 + 0.6 * smooth((3 - z) / 3) + Math.max(0, f) + up, z];
}
// холст — сетка; что на нём нашито, лежит на его гранях: формула между узлами выше или ниже, и складка топила бы буквы
const SJ = 27, SK = 9; function sheetOf(G) {
  const N = Array.from({ length: SJ + 1 }, (_, j) => Array.from({ length: SK }, (_, k) => clothAt(G, k / (SK - 1) * 2 - 1, j / SJ * CLOTH.L)));
  return { N, at: (u, v, up = 0) => { const x = cl((u + 1) / 2) * (SK - 1), y = cl(v / CLOTH.L) * SJ, k = Math.min(SK - 2, Math.floor(x)), j = Math.min(SJ - 1, Math.floor(y)), a = x - k, b = y - j, A = N[j][k], D = N[j + 1][k + 1], Q = a >= b ? N[j][k + 1] : N[j + 1][k], [p, q] = a >= b ? [a - b, b] : [b - a, a]; return [0, 1, 2].map(i => A[i] * (1 - p - q) + Q[i] * p + D[i] * q + (i === 1 ? up : 0)); } };
}
// буквы крестом: печатные, с ером — как в альбомах для рукоделия
const FONT = { С: '.###.|#...#|#....|#....|#....|#...#|.###.', П: '#####|#...#|#...#|#...#|#...#|#...#|#...#', О: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', Р: '####.|#...#|#...#|####.|#....|#....|#....', Ы: '#.....#|#.....#|#.....#|####..#|#...#.#|#...#.#|####..#', Н: '#...#|#...#|#...#|#####|#...#|#...#|#...#', Ь: '#....|#....|#....|####.|#...#|#...#|####.', Я: '.####|#...#|#...#|.####|..#.#|.#..#|#...#', В: '####.|#...#|#...#|####.|#...#|#...#|####.', Ъ: '##....|.#....|.#....|.####.|.#...#|.#...#|.####.', К: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', А: '..#..|.#.#.|#...#|#...#|#####|#...#|#...#', Ш: '#..#..#|#..#..#|#..#..#|#..#..#|#..#..#|#..#..#|#######', Ю: '#..###.|#.#...#|#.#...#|###...#|#.#...#|#.#...#|#..###.', Т: '#####|..#..|..#..|..#..|..#..|..#..|..#..', У: '#...#|#...#|#...#|.####|....#|#...#|.###.', Б: '#####|#....|#....|####.|#...#|#...#|####.', Л: '..###|.#..#|.#..#|.#..#|.#..#|.#..#|#...#', Е: '#####|#....|#....|####.|#....|#....|#####', Й: '#...#|#...#|#..##|#.#.#|##..#|#...#|#...#', М: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#' };
const wideOf = s => [...s].reduce((w, c) => w + (c === ' ' ? 3 : FONT[c].split('|')[0].length + 1), -1);
// клетки строк: [столбец от левого края полотнища, ряд снизу]
const cellsOf = (rows, at) => rows.flatMap((s, r) => { const out = [], y0 = (rows.length - 1 - r) * 10; let x = at(s, r); for (const c of s) { if (c === ' ') { x += 3; continue; } const B = FONT[c].split('|'); B.forEach((q, j) => [...q].forEach((d, i) => { if (d === '#') out.push([x + i, y0 + 6 - j]); })); if (c === 'Й') for (const i of [1, 2, 3]) out.push([x + i, y0 + 8]); x += B[0].length + 1; } return out; });
// слова — единственные у вещи: у Даля они и стоят рядом, приветом и ответом. Последний слог ответа, как водилось, не поместился: вторую строку начали под «рублями» — и упёрлись в край
export const WORDS = { near: ['СПОРЫНЬЯ', 'ВЪ КВАШНЮ'], far: ['СТО РУБЛЕЙ', 'ВЪ МОШ'] };
const NET = Math.floor((CLOTH.HW * 2 - 0.5) / CLOTH.CELL), LETTERS = { near: cellsOf(WORDS.near, s => Math.round((NET - wideOf(s)) / 2)), far: cellsOf(WORDS.far, (s, r) => (r ? NET - wideOf(s) : Math.round((NET - wideOf(s)) / 2))) };      // NET — клеток поперёк
// столбцы, где у холста сгибы: линия, идущая по ним, лежит, а не тонет
const SEAM = [0, ...Array.from({ length: SK - 2 }, (_, k) => ((k + 1) / (SK - 1) * 2 * CLOTH.HW - 0.25) / CLOTH.CELL), NET];
// точка полотна для читающего: p — клетка слева направо, q — снизу вверх; дорожный конец читают от дороги, другой — с поля
const onCloth = (G, far, S = sheetOf(G)) => (p, q, up) => { const u = (p * CLOTH.CELL + 0.25) / CLOTH.HW - 1, v = 1.55 + q * CLOTH.CELL; return far ? S.at(-u, CLOTH.L - v, up) : S.at(u, v, up); };
export const textAt = (G, far = false, p = NET / 2, q = 8.5) => onCloth(G, far)(p, q, 0);                // точка строк; сама по себе — их середина
// стежок: вблизи — крестик, подальше — сплошная клетка (fat 0…1); издали — полосками: подряд идущие клетки одной
function stitches(m, at, cells, fat) { const h = 0.5, w = mix(0.17, 0.5, fat), o = { ...RED, id: CLOTH.ID }; for (const [p, q] of cells) { const P = (x, y) => at(p + 0.5 + x, q + 0.5 + y, 0.05); if (fat >= 0.6) { m.quad(P(-h, -h), P(h, -h), P(h, h), P(-h, h), o); continue; } m.quad(P(-h - w * 0.3, -h + w), P(-h + w, -h - w * 0.3), P(h + w * 0.3, h - w), P(h - w, h + w * 0.3), o); m.quad(P(h - w, -h - w * 0.3), P(h + w * 0.3, -h + w), P(-h + w, h + w * 0.3), P(-h - w * 0.3, h - w), o); } }
const runsOf = cells => { const S = new Set(cells.map(c => c.join())), R = [], used = new Set(); for (const [dx, dy] of [[0, 1], [1, 0]]) for (const [p, q] of cells) { const was = (p - dx) + ',' + (q - dy); if (used.has(p + ',' + q) || (S.has(was) && !(dx && used.has(was)))) continue; let n = 1; while (S.has((p + dx * n) + ',' + (q + dy * n))) n++; if (n < 2 && dy) continue; for (let i = 0; i < n; i++) used.add((p + dx * i) + ',' + (q + dy * i)); R.push([p, q, p + 1 + dx * (n - 1), q + 1 + dy * (n - 1)]); } return R; }, RUNS = { near: runsOf(LETTERS.near), far: runsOf(LETTERS.far) };
// кайма: петушки крестом, парами, клюв к клюву — обычный узор северного полотенца. Ромбов нет: слово автора «ромбы лучше не использовать». Клетка мельче буквенной: в ту же полосу
export const BIRD = { ROWS: ['.##....#.#.', '#..#...###.', '#.#.#..####', '#.#.##.##..', '..#######..', '...######..', '....####...', '....#..#...'], CELL: 0.55, PAIRS: 4, GAP: 0.3, LOW: -7.3 };
const FLOCK = (() => { const R = runsOf(BIRD.ROWS.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, BIRD.ROWS.length - 1 - y]] : [])))), W = BIRD.ROWS[0].length, L = []; for (let i = 0; i < BIRD.PAIRS; i++) for (const side of [-1, 1]) for (const [x0, y0, x1, y1] of R) { const c = (i + 0.5) * NET / BIRD.PAIRS, X = x => c + side * (BIRD.GAP + (W - x) * BIRD.CELL), a = X(x0), b = X(x1); L.push([Math.min(a, b), BIRD.LOW + y0 * BIRD.CELL, Math.max(a, b), BIRD.LOW + y1 * BIRD.CELL]); } return L; })();
// e — глаз. Буквы своей заготовкой: земля под ними не меняется, меняется только толщина стежка
const sewn = new WeakMap();
function words(m, G, g, e) {
  let K = sewn.get(g); if (!K) sewn.set(g, K = {}); for (const end of ['near', 'far']) { const c = (K['at' + end] ||= textAt(G, end === 'far')), d = Math.hypot(e[0] - c[0], e[1] - c[1], e[2] - c[2]); if (d > 120) continue; const fat = d < 27 ? Math.round(smooth((d - 10) / 12) * 12) / 12 : 2; let q = K[end]; if (!q || q.fat !== fat) { q = K[end] = { fat, m: new Mesh() }; const at = onCloth(G, end === 'far'); if (fat <= 1) stitches(q.m, at, LETTERS[end], fat); else for (const [a, b, c1, d1] of RUNS[end]) q.m.quad(at(a, b, 0.05), at(c1, b, 0.05), at(c1, d1, 0.05), at(a, d1, 0.05), { ...RED, id: CLOTH.ID }); } m.stamp(q.m, { keep: true }); }
}
function towel(m, G) {
  const id = CLOTH.ID, S = sheetOf(G); { const cut = [0, 1].map(k => S.N.findIndex((_, j) => (k ? j > SJ / 2 && gather(j / SJ * CLOTH.L) < 0.3 : gather(j / SJ * CLOTH.L) > 0.3))); for (const [a, b, o] of [[0, cut[0], T(1, { emis: 0.22 })], [cut[0], cut[1], T(0.86, { emis: 0.04, hatch: 'along' })], [cut[1], SJ, T(1, { emis: 0.22 })]]) m.loft(S.N.slice(a, b + 1), { ...o, id, open: true }); }
  // кромка: полосы, петушки, бахрома — на обоих концах
  for (const far of [false, true]) { const at = onCloth(G, far, S), red = { ...RED, id }, line = (q0, q1) => { for (let i = 0; i + 1 < SEAM.length; i++) m.quad(at(SEAM[i], q0, 0.04), at(SEAM[i + 1], q0, 0.04), at(SEAM[i + 1], q1, 0.04), at(SEAM[i], q1, 0.04), red); }; line(-8.6, -7.6); line(-2.6, -2); line(20, 20.6);
    for (const [a, b, c, d] of FLOCK) m.quad(at(a, b, 0.04), at(c, b, 0.04), at(c, d, 0.04), at(a, d, 0.04), red);
    for (let i = 0; i < 24; i++) { const p = (i + 0.5) * NET / 24, a = at(p - 0.35, -9.6, 0), b = at(p + 0.35, -9.6, 0), x = at(p + 1.2 * (roll(i, far ? 81 : 83) - 0.5), -9.6, 0)[0], z = a[2] + (far ? -1 : 1) * (0.7 + 0.5 * roll(i, 85)); m.tri(a, b, [x, G(x, z) + 0.3, z], { ...BONE, id }); } }
}

// ── ХЛЕБ ── коврига ржаная: корка светлая, в муке, вся в трещинах, на срезе мякиш чёрный; краюха отвалилась рядом, мякишем вверх, и на ней соль — щепотью
export const LOAF = { AT: [-0.7, 4.8], CUT: [0.84, 0.54], AT_CUT: 1.1, PIECE: [3.1, 4.5] };
const CRUST = [[1.95, 0], [2.3, 0.5], [2.2, 1.1], [1.65, 1.62], [0.85, 1.88], [0, 1.95]], CRUMB = [[1.42, 0.2], [1.8, 0.55], [1.66, 1.04], [1.06, 1.44], [0, 1.58]];
// s = 1 — коврига без краюхи, −1 — сама краюха: остальное сведено на плоскость ножа. Своя земля: ноль — середина ковриги
function bread(m, s, n) {
  const [nx, nz] = LOAF.CUT, c = LOAF.AT_CUT, id = m.id(), face = m.id(), R = CRUST.map(([r, y]) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, w = 1 + 0.03 * Math.sin(a * 3 + 1), x = Math.sin(a) * r * w, z = Math.cos(a) * r * w, d = (x * nx + z * nz - c) * s; return d > 0 ? [x - d * s * nx, y, z - d * s * nz, 1] : [x, y, z, 0]; })), same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) < 1e-6;
  for (let j = 0; j + 1 < R.length; j++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, Q = [R[j][k], R[j][q], R[j + 1][q], R[j + 1][k]], cut = Q.every(p => p[3]); if (same(Q[0], Q[1]) && same(Q[2], Q[3])) continue; m.quad(...Q, cut ? T(0.9, { emis: 0.2, id: face }) : T(j ? 0.74 : 0.4, { emis: j ? 0.1 : 0, id })); }
  // мякиш чёрный, в порах; на краюхе — соль, крупинки горстью
  const F = (u, v, e = 0.03) => [nx * (c + e * s) - nz * u, v, nz * (c + e * s) + nx * u]; m.poly([...CRUMB.map(([u, v]) => F(u, v)), ...CRUMB.slice(0, -1).reverse().map(([u, v]) => F(-u, v))], T(0.16, { emis: 0.02, id: m.id() }));
  for (let i = 0; i < 20; i++) { const u = 1.62 * (2 * ((i * 0.618 + 0.3) % 1) - 1), top = 1.5 - 0.5 * u * u * 0.55, v = mix(0.32, top, (i + 0.5) / 20), r = 0.05 + 0.055 * roll(i, 93), k = 0.8 * (roll(i, 94) - 0.5); m.tri(F(u - r, v - r * k, 0.05), F(u + r, v + r * k, 0.05), F(u + r * k, v + r * 1.3, 0.05), { ...BONE, id: face }); }
  if (s < 0) for (let i = 0; i < 8; i++) { const a = roll(i, 91) * TAU, q = Math.sqrt(roll(i, 92)), u = 0.4 + 0.5 * q * Math.sin(a), v = 0.85 + 0.3 * q * Math.cos(a), r = 0.07 + 0.05 * roll(i, 95); m.quad(F(u - r, v, 0.08), F(u, v - r, 0.08), F(u + r, v, 0.08), F(u, v + r, 0.08), { ...BONE, id: face }); }
  // корка треснула в печи: трещины от макушки к краю, вкривь и вкось; краюха лежит коркой вниз — ей не нужно
  if (s < 0) return;
  const P = (a, r) => { let i = 1; while (i < CRUST.length - 1 && CRUST[i][0] > r) i++; const [r0, y0] = CRUST[i - 1], [r1, y1] = CRUST[i]; return [Math.sin(a) * r * 1.02, mix(y0, y1, cl((r - r0) / (r1 - r0 || 1))) + 0.05, Math.cos(a) * r * 1.02]; }, free = p => (p[0] * nx + p[2] * nz - c) * s < -0.12;
  const crack = (a, r, a1, r1, w, w1) => { const L = [P(a - w / r, r), P(a + w / r, r), P(a1 + w1 / r1, r1), P(a1 - w1 / r1, r1)]; if (L.every(free)) m.quad(...L, { ...NIGHT, id }); };
  for (let i = 0; i < 8; i++) { let a = i / 8 * TAU + 0.6 * roll(i, 98), r = 0.3 + 0.5 * roll(i, 99), w = 0.02; for (let j = 0; j < 3; j++) { const a1 = a + 0.75 * (roll(i, j + 88) - 0.5), r1 = Math.min(2.16, r + 0.42 + 0.2 * roll(i, j + 84)), w1 = [0.075, 0.055, 0.015][j]; crack(a, r, a1, r1, w, w1); if (j === 1 && i % 2) crack(a, r, a + (roll(i, 82) > 0.5 ? 0.5 : -0.5), r + 0.35, 0.035, 0.01); a = a1; r = r1; w = w1; } }
}
function loaf(m, G) { const [x, z] = LOAF.AT; m.push().move(x, clothAt(G, 0, 6.6)[1] + 0.1, z); bread(m, 1, 16); m.pop(); }
// краюха: лежит — или уже у рта; взяли — на полотне крошки
const LIE = { yaw: -0.25, tip: -0.95 };
function piece(m) { const [nx, nz] = LOAF.CUT, a = Math.atan2(nx, nz); m.rotY(a).rotX(-LIE.tip).rotY(-a).move(-nx * LOAF.AT_CUT, 0, -nz * LOAF.AT_CUT); bread(m, -1, 12); }
function slice(m, G, fresh) {
  const [x, z] = LOAF.PIECE, y = clothAt(G, 0.6, 7)[1] + 0.35, B = NOW.bow; if (fresh && !(B && B.taken)) { m.push().move(x, y, z).rotY(LIE.yaw); piece(m); m.pop(); return; }
  for (let i = 0; i < 15; i++) { const a = roll(i, 95) * TAU, r = 1.9 * Math.sqrt(roll(i, 96)), s = 0.09 + 0.09 * roll(i, 97), px = x - 0.3 + Math.sin(a) * r, pz = z + Math.cos(a) * r, py = y - 0.2; m.tri([px - s, py, pz + s], [px + s, py, pz + s * 0.4], [px, py + s, pz - s], T(0.1, { id: CLOTH.ID })); }
  if (B && B.hand > 0 && B.hand < 1) { const k = smooth(B.hand), q = B.mouth; m.push().move(mix(x, q[0], k), mix(y, q[1], k) + 1.2 * Math.sin(Math.PI * k), mix(z, q[2], k)).rotY(LIE.yaw + 1.6 * k); piece(m); m.pop(); }
}
// крошки у полотенца: их и клюёт петух
export const CRUMBS = [[11.2, 7.4], [9.3, 9.2], [12.4, 9.6]];
// камни держат холст, серп отложен: обкладывали и тем и другим
function around(m, G) {
  for (const [i, [x, z, s]] of [[-4.2, 0.9, 1], [-6.4, -2.8, 1.15], [3.5, -10.7, 1.1], [3.9, -2.6, 1.3]].entries()) {
    const y = onTowel(x, z) ? G(x, z) + 1.15 : G(x, z) + 0.1, id = m.id(), n = 7, tone = 0.46 + 0.2 * roll(i, 47), ring = (r, h, k) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU, q = s * r * (0.86 + 0.28 * roll(j, i * 3 + k)); return [x + Math.sin(a) * q * 1.15, y + s * h * (0.85 + 0.3 * roll(j, i + 50 + k)), z + Math.cos(a) * q * 0.9]; }), A = ring(1, -0.3, 1), B = ring(1.02, 0.3, 2), D = ring(0.62, 0.72, 3);
    for (let j = 0; j < n; j++) { const q = (j + 1) % n; m.quad(A[j], A[q], B[q], B[j], T(tone * 0.8, { id })); m.quad(B[j], B[q], D[q], D[j], T(tone, { id })); } m.poly(D, T(tone * 1.25, { id }));
  }
  for (let i = 0; i < 15; i++) { const [cx, cz] = CRUMBS[i % 3], a = roll(i, 31) * TAU, r = 1.7 * Math.sqrt(roll(i, 33)), s = 0.1 + 0.1 * roll(i, 35), px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r, y = G(px, pz) + 1.06; m.tri([px - s, y, pz + s], [px + s, y, pz + s * 0.3], [px, y + 0.1, pz - s], i % 3 ? NIGHT : BONE); }
  // серп: остриём в землю, черенком вверх
  const id = m.id(), back = m.id(), n = 12, R = 3.1, A = k => mix(-1.75, 2.35, k), w = k => 0.1 + 0.72 * Math.sin(Math.PI * mix(0.04, 0.86, k)) ** 0.9, at = (k, r) => [Math.cos(A(k)) * (R + r), 2.55 + Math.sin(A(k)) * (R + r), 0]; m.push().move(7, G(7, 3.2), 3.2).rotY(0.35).rotX(-0.14).rotZ(0.1);
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; m.quad(at(a, 0), at(b, 0), at(b, -w(b)), at(a, -w(a)), { ...BONE, id }); m.quad(at(a, 0.09), at(b, 0.09), at(b, -0.05), at(a, -0.05), { ...NIGHT, id: back }); }
  const h = at(1, -0.15), d = [-0.86, 0.5]; m.tube([0, 0.25, 0.9, 2.1, 2.5].map(u => [h[0] + d[0] * u, h[1] + d[1] * u - 0.1 * u * u * 0.4, 0]), u => 0.12 + 0.24 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.5, 6, { ...T(0.34), id: m.id(), cap: true }); m.pop();
}

// ── БОРОДА ── стебли от земли сходятся к узлу, закрученные по солнцу (с востока на юг), выше расходятся, и колосья, склонившись, висят вокруг
const pol = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], STRAW = T(1, { emis: 0.3 }); export const TWIST = 2.3, STEM_N = 34;
export const STEMS = Array.from({ length: STEM_N }, (_, i) => { const a = ((i * 0.381966) % 1) * TAU, far = Math.sqrt((i + 0.5) / STEM_N); return { i, a: a + TWIST + 0.35, a0: a, r0: 1.3 + 3.3 * far + 0.6 * roll(i, 61), R: 0.4 + 2.7 * far ** 1.15, H: 26.9 - 4 * far ** 1.7 + 2.2 * (roll(i, 62) - 0.5), ph: roll(i, 64) * TAU, v: Math.min(3, Math.floor(far * 3 + 1.2 * roll(i, 67))) }; });
// три рога — на колосьях, что нависли к дороге, на высоте глаз: [стебель, угол°, вылет, рост, сторона, доля колоса]
const HORNED = [[31, 79, 3.1, 22.4, -1, 0.3], [26, 101, 3.3, 21, -1, 0.34], [28, 124, 3.1, 22.3, 1, 0.3]]; for (const [i, a, R, H] of HORNED) Object.assign(STEMS[i], { a: a / 180 * Math.PI, a0: a / 180 * Math.PI - TWIST - 0.35, R, H, v: 2 }); export const HORNS = HORNED.map(([i, , , , s, u]) => [i, s, u]);
for (const q of STEMS) { const h = q.a + 0.9 * (roll(q.i, 66) - 0.5); q.to = [Math.cos(h), Math.sin(h)]; q.horn = HORNS.findIndex(k => k[0] === q.i); }
// у ковриги стебли поджаты: она лежит вплотную, но ни один её не протыкает
for (const q of STEMS) { const d = Math.sin(q.a0); if (d > 0.35) q.r0 = Math.min(q.r0, 2.1 + 1.6 * (1 - d)); }
export const stemAt = (q, u) => pol(q.a0 + TWIST * u ** 1.7, mix(q.r0, 0.95, u ** 0.8), mix(-0.4, KNOT, u));      // под узлом: u — от земли до узла
// КРАСНАЯ НИТКА за узлом: один натянутый конец, к петуху. Он не обрывается и не рвётся на тире — он сходит на нет: чем дальше от узла, тем тоньше, и где кончился, не поймать. TAIL — откуда и докуда, единиц по нити; r — полтолщины у узла
export const TAIL = { FROM: 1.05, TO: 9, R: 0.1 }; const tailR = u => TAIL.R * (1 - u) ** 1.25;
// лента через точки L, повёрнутая к глазу e: она круглая, и полоса ровно так и выглядит. r(i) — полтолщины; тоньше точки кадра не бывает — тоньше печать рвала бы её на те же тире
export function cord(m, L, e, r, o) {
  const S = L.map((p, i) => { const a = L[i ? i - 1 : 0], b = L[i + 1 < L.length ? i + 1 : i], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = [e[0] - p[0], e[1] - p[1], e[2] - p[2]], c = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]], k = Math.max(r(i), 0.0015 * Math.hypot(...d)) / (Math.hypot(...c) || 1); return [-1, 1].map(s => p.map((v, j) => v + c[j] * k * s)); });
  for (let i = 0; i + 1 < L.length; i++) m.quad(S[i][0], S[i][1], S[i + 1][1], S[i + 1][0], o);
}
// e — глаз. Без глаза (в огне) — прутком
function redTail(m, G, e) { const n = 10, L = Array.from({ length: n + 1 }, (_, i) => nitAt(mix(TAIL.FROM, TAIL.TO, i / n))), red = { ...RED, emis: 2, id: 243 }; if (e) cord(m, L, e, i => tailR(i / n), red); else m.tube(L, u => tailR(u) + 0.012, 3, red); }
// пруток, у которого видны только две наружные грани из трёх: внутрь снопа не заглянуть. flat — лежит вокруг снопа (нитка), иначе стоит (соломина)
function reed(m, L, r, o, flat = false) { const E = L.map(([x, y, z]) => { const l = Math.hypot(x, z) || 1, nx = x / l * r, nz = z / l * r, a = [x - nx / 2, y, z - nz / 2], d = flat ? [0, r * 0.87, 0] : [-nz * 0.87, 0, nx * 0.87]; return [a.map((v, i) => v + d[i]), [x + nx, y, z + nz], a.map((v, i) => v - d[i])]; }); for (let i = 0; i + 1 < E.length; i++) for (const k of [0, 1]) m.quad(E[i][k], E[i][k + 1], E[i + 1][k + 1], E[i + 1][k], o); }
function foot(m, G) {
  const ids = [m.id(), m.id(), m.id()], y0 = G(0, 0); m.push().move(0, y0, 0); m.lathe([[2.2, -0.5], [1.4, 7], [0.55, KNOT - 1]], 7, { ...NIGHT, id: m.id() });       // внутри пучка — тьма
  for (const q of STEMS) if (q.i > 10) reed(m, [0, 0.4, 0.72, 1].map(u => stemAt(q, u)), 0.15, { ...STRAW, id: ids[q.i % 3] });
  const red = { ...RED, emis: 2, id: 243 }; reed(m, Array.from({ length: 23 }, (_, i) => { const u = i / 22, a = u * 4 * TAU; return pol(a, 1.22 + 0.04 * Math.sin(a * 5), KNOT - 0.55 + u * 0.95); }), 0.13, red, true);
  m.pop();
}
// колос ржи: шейка гнётся, колос клонится; четыре ряда зёрен ёлочкой, из каждого — ость. Растёт из нуля вверх, клонится вперёд (+z)
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
export const EAR = { NECK: 2.2, L: 4.1, BEND: [0.6, 1, 1.45, 1.9] };
const AXES = EAR.BEND.map(b => { const A = [], n = 24, L = EAR.NECK + EAR.L; let y = 0, z = 0; for (let i = 0; i <= n; i++) { const a = b * (i / n) ** 0.85; A.push([y, z, a]); y += Math.cos(a) * L / n; z += Math.sin(a) * L / n; } return A; });
// точка оси: u — доля колоса (минус — шейка); место, вдоль, наружу
const onAxis = (v, u) => { const A = AXES[v], f = cl((EAR.NECK + u * EAR.L) / (EAR.NECK + EAR.L)) * 24, i = Math.min(23, Math.floor(f)), k = f - i, y = mix(A[i][0], A[i + 1][0], k), z = mix(A[i][1], A[i + 1][1], k), a = mix(A[i][2], A[i + 1][2], k), e = Math.max(0, u - 1) * EAR.L; return { p: [0, y + Math.cos(a) * e, z + Math.sin(a) * e], t: [0, Math.cos(a), Math.sin(a)], n: [0, -Math.sin(a), Math.cos(a)], a }; };
function earForm(m, v, d, ink = () => STRAW) {
  const n = d ? 6 : 3, ids = [m.id(), m.id()], w = u => 0.34 * Math.sin(Math.PI * mix(0.2, 0.9, u)) ** 0.8 + 0.04, at = (u, x, k) => { const q = onAxis(v, u); return [x, q.p[1] + q.n[1] * k, q.p[2] + q.n[2] * k]; };
  if (ink(0)) m.tube((!d || v < 2 ? [-0.53, 0.06] : [-0.53, -0.24, 0.06]).map(u => onAxis(v, u).p), 0.1, 3, { ...ink(0), id: ids[0] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let j = 0; j < n; j++) { const u0 = j / n, u1 = (j + 1) / n, h = w(u0 + 0.5 / n), q = [at(u0, 0, sz * h * 0.75), at(u0 + 0.55 / n, sx * h, sz * 0.05), at(u0 + 1.7 / n, sx * h * 1.25, sz * 0.16), at(u1, 0, sz * w(u1) * 0.75)]; m.quad(...q, { ...ink(sz), id: ids[(j + (sx > 0 ? 1 : 0)) % 2] }); if (sz < 0 && d) { const c = onAxis(v, u0 + 1.5 / n), l = 2 + 0.8 * roll(j, v * 9 + sx), e = 0.035; m.tri([q[2][0] - e, q[2][1], q[2][2]], [q[2][0] + e, q[2][1], q[2][2]], q[2].map((p, i) => p + c.t[i] * l + (i ? 0.1 * (roll(j, v + 77) - 0.5) : sx * 0.45)), { ...BONE, id: ids[0] }); } }
  if (!d) for (const x of [-0.5, 0, 0.5]) { const a = at(0.8, x * 0.4, 0), b = at(1.45, x * 1.3, 0); m.tri([a[0] - 0.06, a[1], a[2]], [a[0] + 0.06, a[1], a[2]], b, { ...BONE, id: ids[0] }); }
}
// рог: вырос на месте зерна, много длиннее его, отошёл вбок и загнут — по-французски «спорынья» и «шпора» одно слово, ergot, и форма одна. Не глухая чернь, а тёмный тон: ему печать сама даёт светлый край, и на чёрном небе рог остаётся рогом
const HORN = [[0.05, -0.05, 0], [0.62, 0.3, 0.04], [1.22, 0.84, 0.06], [1.66, 1.58, 0.04], [1.82, 2.42, 0]], HORN_LEAN = -0.5, hornR = u => 0.03 + 0.31 * (1 - u) ** 0.62 * (0.72 + 0.28 * Math.min(1, u * 4));
function hornForm(m, d) { m.sweep(HORN, hornR, d ? 5 : 3, { ...T(HORN_TONE, { emis: 0.02 }), id: m.id(), hatch: 'along', fine: d ? 2 : 0, cap: 'a' }); }
// точка рога (0 — корень, 4 — остриё) в осях своего колоса
const hornIn = (k, i) => { const [stem, side, u] = HORNS[k], a = onAxis(STEMS[stem].v, u), [x, y, z] = HORN[i], c = Math.cos(HORN_LEAN), l = Math.sin(HORN_LEAN), X = x * c + z * l, Z = z * c - x * l, ca = Math.cos(a.a), sa = Math.sin(a.a); return [side * X, a.p[1] + y * ca - Z * sa, a.p[2] + y * sa + Z * ca]; };
// стебель выше узла, под ветром (sw, sz) и под толчком (px, py, pz): три точки — и оси колоса: поперёк, вдоль, наружу
function above(q, sw, sz, px, py, pz) {
  const c = Math.cos(q.a), s = Math.sin(q.a), P = []; for (let j = 0; j < 3; j++) { const u = j / 2, r = mix(0.65, q.R, u ** 1.25), w = u * u; P.push([c * r + sw * w * 1.5 + px * w, mix(KNOT - 0.2, q.H - EAR.NECK, u) + py * w, s * r + sz * w * 1.5 + pz * w]); }
  const a = P[2], f = P[1], l = Math.hypot(a[0] - f[0], a[1] - f[1], a[2] - f[2]), Y = [(a[0] - f[0]) / l, (a[1] - f[1]) / l, (a[2] - f[2]) / l], F = [q.to[0] + 0.25 * sw, -0.25, q.to[1] + 0.25 * sz], k = F[0] * Y[0] + F[1] * Y[1] + F[2] * Y[2], Z = [F[0] - Y[0] * k, F[1] - Y[1] * k, F[2] - Y[2] * k], zl = Math.hypot(...Z); Z[0] /= zl; Z[1] /= zl; Z[2] /= zl;
  return [P, [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0], ...Y, ...Z]];
}
const onEar = (P, M, v) => [0, 1, 2].map(i => P[2][i] + M[i] * v[0] + M[3 + i] * v[1] + M[6 + i] * v[2]);
// колосья уступают голове: ближе SHY к глазу их не бывает, рог — ближе HORN_SHY. Толчок копится и отпускает пружиной
export const SHY = 2.7, HORN_SHY = 2.3, HORN_TONE = 0.12;
function pushed(e, Q) { let x = 0, y = 0, z = 0, top = 0; for (const q of Q) { const dx = q[0] - e[0], dy = q[1] - e[1], dz = q[2] - e[2], d = Math.hypot(dx, dy, dz) || 1, need = (q[3] || SHY) - d; if (need > top) { top = need; const h = Math.hypot(dx, dz) || 1, f = need * 1.35 / d; x = dx * f + dx / h * need * 0.5; y = dy * f * 0.6; z = dz * f + dz / h * need * 0.5; } } return top > 0 ? [x, y, z] : null; }
// РОГА — отдельной строкой, и только ради съевшего. Мир у него — точки, и рог вплотную тонет в колосьях: чёрное луч не красит. Живое же он обводит вдвое чаще (render.js grainMark), а живым печать считает всё, что собирается в общем наборе фигур, — строка без own (main.js figs).
// Поэтому место рогу считает борода, а ставит его своя строка. Строки рядом нет (в огне, у призрака, в проверке) — рог ставит сама борода
const HORN_AT = { row: -1e9, tk: -1e9, at: [] };
function liveHorns(m, tk, E, g) {
  const Q = HORN_AT, fire = burnsAt(burnNow()); Q.row = tk; if (fire && !RYE.tied && burnNow() > hotAt() - 30) return; if (!Q.at.length || tk < Q.tk - 60) { if (fire) return; const B = new Mesh(); B.M = m.M.slice(); fan(B.rotY(BEARD.TURN), land(g), 0, 0, 1, true, null, null, 0, Q.at); Q.tk = tk; } else if (tk - Q.tk > 400) return;      // бороды ещё не собирали (или часы пошли сызнова) — место берёт у стоящей в покое
  const d = Math.hypot(E.x, E.z) < 58; for (const M of Q.at) { m.push(); m.M = M.slice(); m.stamp(part('рог' + (d ? '' : '·'), k => hornForm(k, d))); m.pop(); }      // место — уже в осях сцены: подошва у обеих строк одна
}
// out — куда отдать места рогов, а не ставить их
export function fan(m, G, t, wind, wx, d, e = null, mem = null, dt = 0, out = null) {
  const id = [m.id(), m.id(), m.id()], y0 = G(0, 0), eye = e && Math.hypot(e[0], e[2]) < 13 ? [e[0], e[1] - y0, e[2]] : null, S = mem ? (mem.push ||= STEMS.map(() => [0, 0, 0, 0, 0, 0])) : null; let stir = 0; m.push().move(0, y0, 0);
  for (const q of STEMS) {
    const c = Math.cos(q.a), sw = wind * (0.45 * wx + 0.7 * Math.sin(t * 1.45 - c * 1.1 + q.ph * 0.2) + 0.25 * Math.sin(t * 3.3 + q.ph)), sz = 0.35 * sw, p = S ? S[q.i] : null; let P, M;
    const lay = (px, py, pz) => { [P, M] = above(q, sw, sz, px, py, pz); };
    lay(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0);
    if (eye) { let D = [0, 0, 0], had = false; if (p) { lay(0, 0, 0); } for (let i = 0; i < 8; i++) { const w = pushed(eye, [P[2], ...[0.05, 0.35, 0.65, 1, 1.4].map(u => onEar(P, M, onAxis(q.v, u).p)), ...(q.horn < 0 ? [] : [1, 2, 3, 4].map(k => [...onEar(P, M, hornIn(q.horn, k)), HORN_SHY]))]); if (!w) break; had = true; D = D.map((v, j) => v + w[j]); lay(...D); } if (p) { const now = Math.hypot(p[0], p[1], p[2]), need = Math.hypot(...D); if (had && p[0] * D[0] + p[1] * D[1] + p[2] * D[2] < need * need) { stir = Math.max(stir, need - now); for (let j = 0; j < 3; j++) { p[j] = D[j]; p[j + 3] = 0; } } else spring(p, dt); lay(p[0], p[1], p[2]); } } else if (p) spring(p, dt);
    m.tube(d ? P : [P[0], P[2]], 0.115, 3, { ...STRAW, id: id[q.i % 3] }); m.push().move(...P[2]).mul(M); m.stamp(part('колос' + q.v + (d ? '' : '·'), k => earForm(k, q.v, d)));
    if (q.horn >= 0) { const [, side, u] = HORNS[q.horn], a = onAxis(q.v, u); m.push().move(...a.p).rotX(a.a); if (side < 0) m.scale(-1, 1, 1); m.rotY(HORN_LEAN); if (out) out[q.horn] = m.M.slice(); else m.stamp(part('рог' + (d ? '' : '·'), k => hornForm(k, d))); m.pop(); }
    m.pop();
  }
  m.pop(); return stir;
}
const spring = (p, dt) => { for (let j = 0; j < 3; j++) { p[j + 3] += (-46 * p[j] - 4.2 * p[j + 3]) * dt; p[j] += p[j + 3] * dt; } };

// ── РОЖЬ НА ПЕПЛЕ ── огонь прошёл — чёрная стерня; через минуту с небольшим — щётка ростков, через семь минут — рожь; ещё немного — и борода снова завита, но не на глазах: пока смотришь, это просто рожь
export const GROW = { SPROUT: 75, FULL: 430, TIE: 470, H: 29 };                                       // секунды игры с огня (burn.js ashAge) и рост
let HOT = null; const hotAt = () => (HOT ??= burnAt(...BEARD.AT)); export const ryeAge = () => { const F = burnNow(); return burnsAt(F) && F > hotAt() ? ashAge(hotAt(), F) : -1; };
// Край у неё неровный: где взошло гуще, где вымокло; у бороды и на натоптанном не растёт — и рожь обходит бороду углом, с поля и сбоку. RIM — точки края по порядку, через STEP: место и куда наружу
const STEP = 0.3, RIM = (() => { const K = [[-36, -4.5], [-30, -0.6], [-24, -3.4], [-19.6, -1], [-17.3, -3.6], [-16.9, -8.4], [-15, -15.8], [-8.8, -23], [0, -24], [4.6, -25.2], [7.2, -31], [4.2, -41], [7.8, -54], [4.4, -66], [6.6, -79], [1.5, -89], [-6, -96.5], [-17, -91.5], [-27.5, -97.5], [-35, -90], [-38.4, -76], [-34.6, -60], [-38, -44], [-35, -28], [-38.4, -12]], P = spline([...K, K[0]].map(([x, z]) => [x, 0, z]), 12), L = []; let run = 0; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); for (; run < l; run += STEP) { const k = run / l; L.push([mix(a[0], b[0], k), mix(a[2], b[2], k), (a[2] - b[2]) / l, (b[0] - a[0]) / l]); } run -= l; } return L; })();
// рост по краю: волнами; на углах редеет, у одного-двух мест вымокло — там по пояс. Вокруг бороды и дальше за нею, если смотреть с дороги, рожь по глаза стоящему, не выше: голова её — на чёрном небе, а не в каше чужих колосьев. s — путь по краю
const DAMP = [[5, 7, 0.36], [258, 6, 0.24], [91, 7, 0.3], [133, 6, 0.3], [180, 6, 0.3], [210, 7, 0.24], [241, 13, 0.32]], tall = s => 1.02 + 0.06 * Math.sin(s * 0.13 + 1) + 0.05 * Math.sin(s * 0.34 + 2) - DAMP.reduce((q, [c, w, d]) => q + d * Math.exp(-(((s - c) / w) ** 2)), 0) - 0.27 * smooth((s - 23) / 7) * smooth((71 - s) / 12);
// куда клонит ветер: вправо и от дороги — с дороги видно сбоку, как повисли колосья, и все в одну сторону
export const LEE = [0.85, -0.53], LEAN = Math.atan2(LEE[0], LEE[1]);
// стебли. Ряды: −1 — одинокие, вышли за край; 0 — первый, по самому краю; 1 и 2 — за ним: у них видны одни верхушки, ниже — тьма (gloom); 3 — полегли. n — куда наружу, h — рост, late — насколько позже взошёл, v — как гнётся колос, horn — с рогом
export const STALKS = (() => { const L = [], put = (r, inset, wide, step) => { const n = Math.round(step / STEP); for (let j = 0, i = 0; j < RIM.length; j += n, i++) { const at = (j + Math.floor(n * 0.85 * roll(i, 301 + r))) % RIM.length, [x, z, nx, nz] = RIM[at], q = inset + wide * (roll(i, 304 + r) - 0.5), X = x - nx * q, Z = z - nz * q; if (Math.hypot(X, Z) < 12 || offPath(X, Z) < 3.3) continue; L.push({ i: L.length, r, x: X, z: Z, nx, nz, h: tall(at * STEP) * (0.94 + 0.13 * roll(i, 307 + r)) * (r < 0 ? 0.36 + 0.24 * roll(i, 322) : 1), late: roll(i, 310 + r), a: LEAN + 0.8 * (roll(i, 313 + r) - 0.5), v: [1, 2, 2, 3, 3][Math.floor(5 * roll(i, 316 + r))], horn: roll(i, 319 + r) < 0.3, lx: 0.16 * (roll(i, 351 + r) - 0.5) + nx * 0.03, lz: 0.16 * (roll(i, 354 + r) - 0.5) + nz * 0.03 }); } };
  put(0, 0, 1.3, 1.35); put(1, 1.8, 0.9, 1.5); put(2, 5, 3, 2.4); put(-1, -2.4, 3, 9); for (const [at, n, turn] of [[85, 7, 0], [9, 5, 0.95], [119, 4, 0.1], [236, 5, 2.6]]) for (let j = 0; j < n; j++) { const [x, z, nx, nz] = RIM[Math.round((at + 1.1 * j + 0.8 * roll(j, at)) / STEP) % RIM.length]; L.push({ i: L.length, r: 3, x: x + nx * 0.8, z: z + nz * 0.8, nx, nz, h: 0.72 + 0.34 * roll(j, at + 1), late: 0, a: LEAN - turn + 0.5 * (roll(j, at + 3) - 0.5), v: 1 - j % 2, horn: j % 3 === 1, bow: 1.02 + 0.3 * roll(j, at + 2) }); } return L; })();
// ТЬМА — то, что за первым рядом: тёмное тело на всю полосу, по верху — частоколом верхушек; стебли в его глубине ставит сам штрих, вдоль роста. На нём первый ряд и светел — и борода перед ним. За первой стеной — вторая, чтобы в просветах стояла рожь, а не город на
// горизонте; за бородой, если смотреть с дороги, и она по глаза. Пока рожь ниже глаз, её видно сверху: между стенами — крышка, над ней одни верхушки. K — рост, 0…1; near — близко ли
const walls = (inset, n, h, hi, lo) => { const L = []; for (let j = 0, i = 0; j < RIM.length - 2; j += n, i++) { const [x, z, nx, nz] = RIM[j]; L.push([x - nx * inset, z - nz * inset, h(j * STEP) * (i % 2 ? hi + 0.08 * roll(i, 331 + n) : lo + 0.07 * roll(i, 332 + n)), nx, nz, j * STEP]); } if (L.length % 2) L.pop(); return L; };
const GLOOM = walls(1.4, 5, tall, 0.9, 0.74), DEEP = walls(9, 10, s => 0.75 + 0.3 * smooth((s - 76) / 12) * smooth((188 - s) / 12), 0.9, 0.84), LID = (() => { const L = [], cut = z => { const X = []; for (let i = 0; i < RIM.length; i++) { const a = RIM[i], b = RIM[(i + 1) % RIM.length]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) X.push(mix(a[0], b[0], (z - a[1]) / (b[1] - a[1]))); } return X.length > 1 ? [Math.min(...X) + 1.3, Math.max(...X) - 1.3] : null; }; let was = null; for (const z of [0.4, -4, -8, -12, -16, -20, -21, -25.2, -32, -40, -48, -56, -64, -72, -80, -86, -90]) { const q = cut(z); if (q && q[1] - q[0] > 2) { if (was && !(z > -22 && was[2] > -20.5)) L.push([...was, ...q, z]); was = [...q, z]; } } return L; })();
// высоты земли под рожью — раз на подошву: пока вещь стоит, земля под нею та же (main.js putForm), а спрашивать её каждый кадр — треть всей цены
const FLOORS = new WeakMap(), floorOf = g => { let f = FLOORS.get(g); if (!f) { const G = land(g), at = L => L.map(p => G(p[0], p[1])); FLOORS.set(g, f = { G, stalks: STALKS.map(b => G(b.x, b.z)), walls: new Map([GLOOM, DEEP, GLOOM_FAR, DEEP_FAR].map(L => [L, at(L)])), lid: LID.map(([a, b, z0, c, d, z1]) => at([[a, z0], [b, z0], [d, z1], [c, z1]])) }); } return f; };
const swayAt = (x, z, t, wind, i = 0) => wind * (0.55 + 0.9 * Math.sin(t * 1.35 - x * 0.085 + z * 0.05) + 0.25 * Math.sin(t * 2.9 + i)) * 0.085;
const GLOOM_FAR = GLOOM.filter((_, i) => i % 8 < 2), DEEP_FAR = DEEP.filter((_, i) => i % 6 < 2);
const VOID = { tone: 0.02, code: C.GROUND, emis: 0.0015, id: 0 }, STROKE = (() => { const m = new Mesh(); m.loft([[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]]], { hatch: 'along', open: true }); return m.q[2]; })();      // VOID — просто тьма: земле с крупицей своего света печать обводки не даёт, и край её чертой не ляжет
// занавес: низ его — тёмный, и штрих вдоль роста ставит в нём стебли глубины; верх — VOID. Что отвёрнуто от глаза, не ставится (back — ставится)
function curtain(m, P, Y, H, t, wind, e, ink, back) {
  const n = P.length, M = m.M, B = m.p, N = m.n, A = m.a, U = m.q, I = m.i, mid = ink ? 0.88 : 0, rows = ink ? 4 : 2; let had = -1, v0 = 0;
  const col = i => { const [x, z, top, nx, nz, s] = P[i % n], h = H * top, w = (swayAt(x, z, t, wind) + 0.03) * h, y = Y[i % n] - 0.2; for (let r = 0; r < rows; r++) { const u = ink ? (r ? (r < 3 ? mid : 1) : 0) : r, X = x + LEE[0] * w * u, Q = y + h * u, Z = z + LEE[1] * w * u, dark = !ink || r > 1; B.push(M[0] * X + M[3] * Q + M[6] * Z + M[9], M[1] * X + M[4] * Q + M[7] * Z + M[10], M[2] * X + M[5] * Q + M[8] * Z + M[11]); N.push(M[0] * nx + M[6] * nz, 0, M[2] * nx + M[8] * nz); A.push(dark ? VOID.tone : 0.1, dark ? VOID.code : 0, 0, dark ? VOID.emis : 0); if (dark) U.push(0, 0, 0, 0); else U.push(h * u, i < n ? s : P[n - 1][5] + 1.5, STROKE, 0); } };
  for (let i = 0; i < n; i++) { const [x, z, , nx, nz] = P[i]; if (!back && (e[0] - x) * nx + (e[2] - z) * nz < -1.5) continue; if (had !== i) { v0 = B.length / 3; col(i); } const a = v0, b = B.length / 3; col(i + 1); for (let r = 0; r < rows; r += 2) I.push(a + r, b + r, b + r + 1, a + r, b + r + 1, a + r + 1); v0 = b; had = i + 1; }
}
function gloom(m, F, t, wind, K, near, e) {
  const k = cl((K * 1.2 - 0.2) / 0.9), H = (GROW.H - 2) * mix(0.14, 1, k) * smooth((K - 0.15) / 0.14); if (H <= 0.3) return;
  for (const [L, ink, back] of near ? [[GLOOM, true, false], [DEEP, false, true]] : [[GLOOM_FAR, false, false], [DEEP_FAR, false, true]]) curtain(m, L, F.walls.get(L), H, t, wind, e, ink, back);
  const y = lidOf(K); if (y > 0) LID.forEach(([a, b, z0, c, d, z1], i) => { const h = F.lid[i]; m.quad([a, h[0] + y, z0], [b, h[1] + y, z0], [d, h[2] + y, z1], [c, h[3] + y, z1], VOID); });
}
const lidOf = K => (GROW.H - 2) * 0.66 * mix(0.14, 1, cl((K * 1.2 - 0.2) / 0.9)) * smooth((K - 0.15) / 0.14);
// колос ржи — тот же, что у бороды (earForm), только уже — со спины он иначе белая бирка — и светлая у него одна сторона, верхняя, а нижняя — в штрихе: рожь выходит темнее завитой бороды. Издали — гребёнка зёрен с остями по той же оси
const RYE_TOP = T(0.95, { emis: 0.16 }), RYE_LOW = T(0.4), RYE_INK = z => (z < 0 ? RYE_TOP : z ? RYE_LOW : null);
function earFar(m, v, n) { const id = m.id(), P = (u, k) => { const q = onAxis(v, u); return [0.06 * (k < 0 ? 1 : -1), q.p[1] + q.n[1] * k, q.p[2] + q.n[2] * k]; }; if (n < 5) m.tri(P(0, 0.1), P(0.95, 0), P(0.5, -0.2), { ...RYE_TOP, id }); for (let j = 0; j < n; j++) { const u = j / n, w = 1 / n, top = { ...(j % 2 ? BONE : RYE_TOP), id }; m.tri(j ? P(u - 0.05, 0.1) : P(-0.53, 0.05), P(u + w * 1.25, 0.1), P(u + w * 1.2 + 0.34 + 0.3 * (j % 2), -0.5 - 0.12 * (j % 2)), top); } }
// стебель: полосой к глазу — он круглый, и полоса ровно так и выглядит; не тоньше точки кадра, иначе издали рвался бы на точки. L — точки снизу вверх, tip — насколько тоньше верх
function stalk(m, L, e, d, id, tip = 1) {
  const r = Math.max(0.05, d * 0.00125), n = L.length, M = m.M, P = m.p, N = m.n, A = m.a, U = m.q, I = m.i, v0 = P.length / 3, ink = id / 255;
  for (let i = 0; i < n; i++) { const p = L[i], q = L[i < n - 1 ? i + 1 : i], o = L[i ? i - 1 : 0], dx = e[0] - p[0], dy = e[1] - p[1], dz = e[2] - p[2], tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2], X = ty * dz - tz * dy, Y = tz * dx - tx * dz, Z = tx * dy - ty * dx, l = (i === n - 1 ? r * tip : r) / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); for (let j = -1; j < 2; j += 2) { const x = p[0] + X * l * j, y = p[1] + Y * l * j, z = p[2] + Z * l * j; P.push(M[0] * x + M[3] * y + M[6] * z + M[9], M[1] * x + M[4] * y + M[7] * z + M[10], M[2] * x + M[5] * y + M[8] * z + M[11]); N.push(0, 1, 0); A.push(1, C.BONE, ink, 0); U.push(0, 0, 0, 0); } if (i) { const v = v0 + i * 2; I.push(v - 2, v - 1, v + 1, v - 2, v + 1, v); } }
}
// лист: молодой — вверх и дугой, сухой — в сторону и вниз. a — куда, l — длина
function blade(m, x, y, z, a, l, w, dry, D, o) { const c = Math.sin(a), s = Math.cos(a), at = (u, k) => { const f = l * (dry ? u : 0.14 * u + 0.5 * u * u), up = l * (dry ? 0.8 * u - 1.05 * u * u : 1.05 * u - 0.3 * u * u); return [x + c * f + s * k, y + up, z + s * f - c * k]; }, U = D > 1 ? [0, 0.3, 0.55, 0.8] : D ? [0, 0.4, 0.75] : [0, 0.55], W = u => w * Math.min(1, 0.45 + 2.2 * u); for (let i = 0; i + 1 < U.length; i++) m.quad(at(U[i], -W(U[i])), at(U[i], W(U[i])), at(U[i + 1], W(U[i + 1])), at(U[i + 1], -W(U[i + 1])), o); const e = U.at(-1); m.tri(at(e, -W(e)), at(e, W(e)), at(1, 0), o); }
// в трубке: листья вверх, по ветру и против, и верхний лист стрелкой; издали — два листа от самой земли, дугами: трава, а не частокол. Рост — единица
function sprig(m, v, D, far) { const ids = [m.id(), m.id()], n = D > 1 ? 4 : D ? 3 : 2; for (let j = 0; j < n; j++) { const u = D > 1 ? 0.28 + 0.19 * j : D ? 0.3 + 0.24 * j : 0.02; blade(m, LEE[0] * 0.05 * u * u, u, LEE[1] * 0.05 * u * u, LEAN + (j % 2 ? 2.5 : 0) + 1.2 * (roll(j, v + 358) - 0.5), D ? 0.38 * (1 + 0.4 * roll(j, v + 355)) : (j ? 1 : 1.2) * (1 + 0.25 * roll(j, v + 355)), far ? 0.021 : 0.011, false, far ? 0 : Math.max(1, D), { ...RYE_TOP, id: ids[j % 2] }); } if (!D) return; const t = LEE.map(q => q * 0.05); m.tri([t[0] - 0.01, 0.98, t[1]], [t[0] + 0.01, 0.98, t[1]], [t[0] * 2.4, 1.22, t[1] * 2.4], { ...RYE_TOP, id: ids[0] }); }
// ВСХОДЫ — по рядам, как легло зерно: пучок в три былинки
const SHOOTS = (() => { const L = []; for (let k = 0, i = 0; k < NROW; k++) { const [za, zb] = rowEnds(k); for (let z = za - 0.8; z > zb; z -= 2.1 + 1.1 * roll(i, 341), i++) { const x = rowX(k, 0.35, z) + 0.7 * (roll(i, 342) - 0.5); if (Math.hypot(x, z) < 9 || offPath(x, z) < 2.6 || roll(i, 343) < 0.06) continue; L.push({ x, z, i, a: roll(i, 344) * TAU, late: roll(i, 345), h: 0.75 + 0.5 * roll(i, 346), in: x > ST.X0 + 2.5 && z < 1 && z > -88 && x < 3 && !(x > -16.5 && z > -24.5) }); } } return L; })();
function shoot(m, v, d, w) { const o = { ...STRAW, id: m.id() }; for (let j = 0; j < (d ? 3 : 2); j++) { const a = j * 2.3 + v * 1.1, c = Math.sin(a), s = Math.cos(a), r = 0.55 + 0.25 * roll(j, v + 347); m.tri([c * 0.1 - s * w, -0.1, s * 0.1 + c * w], [c * 0.1 + s * w, -0.1, s * 0.1 - c * w], [c * r, 1 - 0.3 * roll(j, v + 349), s * r], o); } }
// все всходы — одной заготовкой: она та же, пока рожь не подросла (раз в полсекунды игры), а качает их всех разом. Поднялась тьма — они же верхушки над нею, пока рожь ниже глаз
const LAWN = { key: '', g: null, m: null };
function lawn(G, g, K, lid, far) {
  const key = Math.round(K * 700) + (far ? 'д' : 'б'); if (LAWN.key === key && LAWN.g === g) return LAWN.m; const m = LAWN.g === g && LAWN.m ? LAWN.m.clear() : new Mesh(), w = lid > 0 ? (far ? 0.2 : 0.11) : far ? 0.3 : 0.17; Object.assign(LAWN, { key, g, m });
  for (const b of SHOOTS) { const k = cl((K * 1.2 - 0.07 * b.late) / 0.24); if (k <= 0 || (lid > 0 && (!b.in || (far && b.i % 3)))) continue; const s = 6.4 * k ** 0.75 * b.h; m.push().move(b.x, G(b.x, b.z) + Math.max(0, lid - 0.4 * s), b.z).mul([1, 0, 0, LEE[0] * 0.05, s, LEE[1] * 0.05, 0, 0, 1]).rotY(b.a).stamp(part('всход' + b.i % 5 + far + w, q => shoot(q, b.i % 5, !far, w))); m.pop(); } return m;
}
// оси колоса: Y — вдоль стебля у верха, a — куда клонит; поперёк — их произведение
const across = (Y, Z) => [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0], ...Y, ...Z], frame = (Y, c, q) => { const w = c * Y[0] + q * Y[2]; return across(Y, unit3([c - Y[0] * w, -Y[1] * w, q - Y[2] * w])); };
export const ROOM = 2.6;
const rimAt = e => { let q = 1e9; for (let i = 0; i < RIM.length; i += 8) { const x = e[0] - RIM[i][0], z = e[2] - RIM[i][1], d = x * x + z * z; if (d < q) q = d; } return Math.sqrt(q); };      // далеко ли до края
const LODGED = [[0, 0.2, 1], [0, 0.1, 0.26, 1], [0, 0.07, 0.17, 0.32, 1]];      // где точки полёгшего стебля: у земли чаще, там он и согнут
// K — рост, 0…1; e — глаз. Ступени дали: 2 — у самого лица, 1 — рядом, 0 — поодаль; far — всё поле издали: граней вчетверо меньше, вид тот же
function rye(m, g, t, wind, e, K) {
  const F = floorOf(g);
  const gap = Math.hypot(e[0] - cl(e[0], ST.X0, ST.X1), e[2] - cl(e[2], ST.Z1, ST.Z0)), far = gap > 48, rim = far ? 99 : rimAt(e), NEAR = rim < 11 ? 15 : rim < 18 ? 20 : 25, lid = lidOf(K);
  if (K < 0.7) { const w = swayAt(-16, -40, t, wind) * 0.6; m.push().move(0, lid, 0).mul([1, 0, 0, LEE[0] * w, 1, LEE[1] * w, 0, 0, 1]).move(0, -lid, 0).stamp(lawn(F.G, g, K, lid, gap > 34)); m.pop(); }
  if (K < 0.165) return; gloom(m, F, t, wind, K, !far, e); if (K < 0.2) return; const ids = [m.id(), m.id(), m.id(), m.id()];      // пока одни всходы — ни тьмы, ни стеблей
  for (const b of STALKS) {
    const dx = e[0] - b.x, dz = e[2] - b.z, d = Math.sqrt(dx * dx + dz * dz), face = (dx * b.nx + dz * b.nz) / (d || 1), D = d < 6.5 ? 2 : d < NEAR * (0.86 + 0.28 * b.late) ? 1 : 0, k = cl(K * 1.2 - 0.2 * b.late); if (k < 0.24 || face < (D ? -0.3 : -0.05) || (b.r === 2 && (!D || d < 11)) || (b.r === 1 && !D && b.i % (d > 90 ? 3 : 2) && d > 24 + 18 * b.late)) continue;
    const g = (k - 0.24) / 0.76; let H = mix(0.2, 1, g) * b.h * (GROW.H - 3), y = F.stalks[b.i] - 0.2, ear = k < 0.6 ? 0 : Math.min(4, 1 + Math.floor((k - 0.6) / 0.1)), sw = swayAt(b.x, b.z, t, wind, b.i), id = ids[b.i % 4], c = Math.sin(b.a), q = Math.cos(b.a); let L, M;
    if (b.r === 3) { if (ear < 3) continue; const bow = u => b.bow * smooth(u / 0.4) + 0.3 * u * u + sw * u, U = LODGED[D ? 2 : far ? 0 : 1]; L = [[b.x, y, b.z]]; for (let j = 1, f = 0, up = 0; j < U.length; j++) { const w = bow((U[j] + U[j - 1]) / 2), l = H * 0.92 * (U[j] - U[j - 1]); f += Math.sin(w) * l; up += Math.cos(w) * l; L.push([b.x + c * f, y + up, b.z + q * f]); } const w = bow(1); M = across([c * Math.sin(w), Math.cos(w), q * Math.sin(w)], [c * Math.cos(w), -Math.sin(w), q * Math.cos(w)]); }      // полёг: надломился у земли и лежит, а колос висит
    else { const X = LEE[0] * (sw + 0.05) * 1.2 + b.lx, Z = LEE[1] * (sw + 0.05) * 1.2 + b.lz, top = H, at = u => [b.x + X * u * u * top, y + H * u, b.z + Z * u * u * top]; M = frame(unit3([2 * X, 1, 2 * Z]), c, q);
      // у самого лица рожь расступается: высокие колосья приподнимаются и проходят над головой, низкие клонятся ниже глаз — ближе ROOM к глазу их нет. Не вбок: там каждый перескакивал бы с плеча на плечо
      if (ear && d < 12) { const s = mix(0.55, 1, ear / 4), v = Math.min(b.v, ear - 1), T1 = at(1), low = H + 2.6 < 19.4 ? -1 : 1; let by = 0; for (const u of [-0.5, -0.2, 0.1, 0.4, 0.7, 1, 1.35]) { const p = onAxis(v, u).p, w = [0, 1, 2].map(i => T1[i] + s * (M[3 + i] * p[1] + M[6 + i] * p[2]) - e[i]), k = 1 - (w[0] * w[0] + w[2] * w[2]) / (ROOM * ROOM * 1.3); if (k > 0) by = Math.max(by, Math.min(1, k * 1.5) * (ROOM - w[1] * low)); } H += by * low; }
      // и соломины без колоса между ними: рядом рожь — частая
      if (ear && b.r >= 0 && b.r < 2 && (D || d < 24 + 18 * b.late)) for (let j = 0; j < (D && !b.r ? 2 : 1); j++) { const R1 = k => roll(b.i, k + 4 * j), a = (j ? -1 : 1) * (0.3 + 0.5 * R1(361)), ox = -b.nz * a - b.nx * 0.6 * R1(362), oz = b.nx * a - b.nz * 0.6 * R1(362), F1 = u => { const p = at(u); return [p[0] + ox, p[1], p[2] + oz]; }; stalk(m, [F1(b.r ? 0.5 : 0), F1(0.66 + 0.24 * R1(363))], e, d, ids[(b.i + 2 + j) % 4], 0.3); }
      if (!ear) { if (D) stalk(m, [at(b.r > 0 ? 0.68 : 0), at(1)], e, d, id); m.push().move(b.x, y, b.z).mul([H, 0, 0, X * H, H, Z * H, 0, 0, H]).stamp(part('трубка' + b.i % 5 + D + far, q => sprig(q, b.i % 5, D, far))); m.pop(); continue; }
      L = (b.r > 0 ? [0.68, 1] : D ? [0, 0.45, 0.8, 1] : b.i % 3 && d > 30 + 16 * b.late ? [0.6, 1] : [0, 1]).map(at); if (D > 1 && b.i % 3 === 0 && b.r < 1) blade(m, ...at(0.45 + 0.25 * roll(b.i, 353)), LEAN + 1.4 * (roll(b.i, 358) - 0.5), 3.6 * (1 + 0.35 * roll(b.i, 355)), 0.14, true, 2, { ...RYE_TOP, id: ids[(b.i + 1) % 4] }); }
    // колос вышел прямым и коротким, налился — повис; шейка его — тот же стебель, без стыка
    const s = mix(0.55, 1, ear / 4), v = Math.min(b.v, ear - 1), few = d > 44 + 16 * b.late, T1 = L.at(-1); if (D || (b.r === 3 && !far)) for (const u of [-0.27, 0.06]) { const p = onAxis(v, u).p; L.push([0, 1, 2].map(i => T1[i] + s * (M[3 + i] * p[1] + M[6 + i] * p[2]))); } if (D || b.r < 1 || b.r === 3) stalk(m, L, e, d, id);
    m.push().move(...T1).mul(M).scale(D ? s * 0.7 : s, s, s).stamp(part('колос' + v + (D > 1 ? 'р' : D ? 'р·' : 'вдали' + few), q => (D ? earForm(q, v, D > 1, RYE_INK) : earFar(q, v, few ? 4 : 7)))); if (b.horn && D && ear > 2) { const a = onAxis(v, 0.32); m.move(...a.p).rotX(a.a); if (b.i % 2) m.scale(-1, 1, 1); m.rotY(HORN_LEAN).stamp(part('рог·', q => hornForm(q, false))); } m.pop();
  }
}
// рожь на полосе — и она же решает, завита ли борода снова: срок вышел, и на неё не смотрят
export function growRye(m, tk, calm, g, E) {
  const t = tk / 60, age = ryeAge(), came = RYE.at < 0 || Math.abs(t - RYE.at) > 4; RYE.at = t; RYE.k = cl((age - GROW.SPROUT) / (GROW.FULL - GROW.SPROUT)); const [ox, oz] = into(E.x, E.z), d = Math.hypot(ox, oz);
  if (age < GROW.TIE) RYE.tied = false; else if (!RYE.tied) { const ahead = (Math.sin(E.yaw || 0) * E.x - Math.cos(E.yaw || 0) * E.z) / (d || 1); if (came || d > 300 || ahead < 0.2) RYE.tied = true; } if (RYE.k <= 0) return m;
  m.push().rotY(BEARD.TURN); rye(m, g, calm ? t * 0.4 : t, 0.15 + (E.wind || 0) * (calm ? 0.4 : 1), [ox, E.y ?? 21, oz], RYE.k); m.pop(); return m;
}
// новая борода и всё, что под ней: стоячее собирается однажды, живое — как у прежней
const AGAIN = {}, standAgain = (m, tk, calm, g) => (RYE.tied ? buildBeard(m, g) : m), liveAgain = (m, tk, calm, g, E) => { if (RYE.tied) liveBeard(m, tk, { wx: 1, ...E, calm }, g, AGAIN); return m; };

// ══ ПОКЛОН ══ дело F у хлеба: странника ведёт вещь (ride.js). Всё чистым счётом, в своих осях: eye — где глаз, turn — куда тянет взгляд, ev — что слышно. taken — краюха взята (в этот миг и зовёт MEAL.bite), hand 0…1 — идёт ко рту
export const BOW = { TAKE: 1.62, LAST: 4.35, CALM_TAKE: 1.2, CALM: 2.7, EYE: 21 };
// [секунда, вправо, выше земли, к дороге]: нагнулся над полотном, взял, пошёл вверх — и, пока жуёт, чуть по солнцу, сквозь колосья
const WAYUP = [[1.34, 0.7, 8.3, 13.4], [1.78, 0.9, 7.9, 12.5], [2.68, -0.2, 13.1, 9.8], [3.46, -1.2, 18.2, 8.7], [4.35, -1.9, 21, 9.3]], WAYCALM = [[1.2, 0.5, 14.5, 12.6], [1.5, 0.5, 14.3, 12.4], [2.7, 0.2, 21, 12.2]];
// узкий кадр (телефон стоя) — глаз ниже не опускается: вышитые слова шире его. wide — во сколько раз кадр шире высоты
export const wayUp = wide => { const k = wide > 0 ? 6.7 * smooth((1.15 - wide) / 0.62) : 0; return k ? WAYUP.map(([t, x, y, z]) => [t, x, y + k * cl((3.4 - t) / 1.4), z]) : WAYUP; };
// гладко через точки, с покоем на концах
const along = (K, t) => { const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 1; while (K[i][0] < t) i++; const a = K[i - 1], b = K[i], h = b[0] - a[0], u = (t - a[0]) / h, v = (j, c) => (j <= 0 || j >= n - 1 ? 0 : (K[j + 1][c] - K[j - 1][c]) / (K[j + 1][0] - K[j - 1][0])), u2 = u * u, u3 = u2 * u; return [1, 2, 3].map(c => a[c] * (2 * u3 - 3 * u2 + 1) + v(i - 1, c) * h * (u3 - 2 * u2 + u) + b[c] * (3 * u2 - 2 * u3) + v(i, c) * h * (u3 - u2)); };
// где рога в покое — на них он и смотрит, разгибаясь
export const hornAt = (G, k = 0, i = 2) => { const [P, M] = above(STEMS[HORNS[k][0]], 0, 0, 0, 0, 0), h = onEar(P, M, hornIn(k, i)); return [h[0], h[1] + G(0, 0), h[2]]; };
export function makeBow(g, E) {
  eatSound.knead(); const G = land(g), calm = !!E.calm, [x0, z0] = into(E.x, E.z), y0 = E.y - G(x0, z0), K = [[0, x0, y0, z0], ...(calm ? WAYCALM : wayUp(E.wide))], TAKE = calm ? BOW.CALM_TAKE : BOW.TAKE, LAST = K[K.length - 1][0], text = textAt(G), bread = [LOAF.PIECE[0], G(...LOAF.PIECE) + 1, LOAF.PIECE[1]], horns = HORNS.map((_, i) => hornAt(G, i)).reduce((a, p) => a.map((v, i) => v + p[i] / 3), [0, 0, 0]);
  const place = t => { const [x, y, z] = along(K, t); return [x, G(x, z) + y, z]; }, W = ([x, y, z]) => { const [X, Z] = out(x, z); return [X, y, Z]; }, toward = (e, a, k) => { const [dx, dz] = out(a[0] - e[0], a[2] - e[2]); return { yaw: Math.atan2(-dx, dz), pitch: Math.atan2(a[1] - e[1], Math.hypot(dx, dz)), k }; };
  // от взгляда к взгляду — по углу, а не по месту: иначе вблизи он несётся
  const between = (a, b, u) => ({ yaw: a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u, pitch: mix(a.pitch, b.pitch, u), k: mix(a.k, b.k, u) });
  const R = { st: 'down', t: 0, dir: 1, eye: [E.x, E.y, E.z], roll: 0, turn: null, ev: ['lean'], taken: false, hand: 0, mouth: bread, calm, off: 0, done: false, dry: !!E.dry };
  R.step = (dt, back = false) => {
    if (back && !R.taken && R.dir > 0) { R.dir = -1.25; R.st = 'off'; R.ev.push('off'); } R.t += dt * R.dir; if (R.dir < 0 && R.t <= 0) { R.t = 0; R.eye = [E.x, E.y, E.z]; R.turn = null; R.roll = 0; R.done = true; return true; }
    const t = Math.min(R.t, LAST), e = place(t); R.eye = W(e); if (!R.taken && R.dir > 0 && R.t >= TAKE) { R.taken = true; R.st = 'up'; R.ev.push('bite'); if (!R.dry) MEAL.bite(); }
    // взгляд: слова, потом краюха, рога над головой — и снова прямо
    if (R.dir < 0) R.turn = toward(e, [e[0] * 0.6, e[1] - 3, e[2] - 9], 3.4 * smooth((R.off += dt) / 0.7)); else if (calm) R.turn = between(toward(e, text, 2.7), toward(e, [0, G(0, 0) + KNOT + 2, 0], 2.7), smooth((t - TAKE + 0.1) / 1.4)); else { const low = text.map((v, i) => mix(v, bread[i], smooth((t - 1.3) / 0.35))); R.turn = between(between(toward(e, low, 6.5), toward(e, horns, 7), smooth((t - TAKE) / 1.6)), toward(e, [0.2, G(0, 0) + 20.2, 0], 4.2), smooth((t - 3.5) / 0.85)); } if (R.dir > 0) R.turn.k *= smooth(t / 0.9);      // с места взгляд трогается плавно, куда бы ни смотрел
    R.roll = calm ? 0 : 0.022 * Math.sin(Math.PI * cl((t - 1.9) / 2.2)); R.hand = R.taken ? cl((R.t - TAKE) / 0.55) : 0; if (R.taken) { const p = R.turn.pitch, [fx, fz] = into(-Math.sin(R.turn.yaw), Math.cos(R.turn.yaw)), c = Math.cos(p), s = Math.sin(p); R.mouth = [e[0] + fx * (c * 2.4 + s * 3.9), e[1] + s * 2.4 - c * 3.9, e[2] + fz * (c * 2.4 + s * 3.9)]; }      // жуёт он сам, у самого уха: eatSound.bite (main.js, MEAL.bite)
    if (R.t >= LAST) { R.done = true; } return R.done;
  };
  return R;
}
// ход, прожитый до секунды sec: для снимков и проверок; хлеб при этом не тратится. from — где стоял глаз
export function bowAt(g, sec, from = {}) { const [x, z] = out(0.6, 15.4), R = makeBow(g, { x, z, y: g(x, z) + BOW.EYE, dry: true, ...from }), [ax, az] = out(0, -1), S = { yaw: Math.atan2(-ax, az), pitch: -0.1 }; for (let t = 0; t < sec && !R.done; t += 1 / 60) { R.step(1 / 60); aimBy(S, R.turn, 1 / 60); } return { R, ...S }; }

// ── СЛЫШНО ── холст, корка, ость по ости; жуёт он сам, у самого уха, — eatSound.bite (main.js)
export const SND = {
  lean: [0.5, b => b.hiss(0.8, 260, 1500, 0.4, 0, 0.4, 1.3, 38).grit(0.25, 9, 700, 2600, 0.8, 0.36)], off: [0.34, b => b.hiss(0.7, 300, 1700, 0.28, 0, 0.3, 1.4, 42)],
  bite: [0.42, b => b.grit(1, 60, 900, 4600, 1.1, 0.13, 0.01, u => u ** 1.5).hit(0.8, [[210, 0.8, 0.014], [470, 1, 0.01], [1150, 0.6, 0.006], [2300, 0.35, 0.004]], 1.1, 0.012).hiss(0.35, 500, 2800, 0.16, 0.03, 0.15, 1.6, 120).grit(0.5, 22, 700, 3000, 0.9, 0.2, 0.15)],
  ears: [0.5, b => b.grit(1, 90, 2300, 8200, 0.35, 0.4, 0, u => 0.5 - 0.5 * Math.cos(Math.PI * u)).hiss(0.4, 1900, 7400, 0.44, 0, 0.4, 1.2, 240)],
}, LOUD = { lean: 0.02, off: 0.016, bite: 0.07, ears: 0.022 };
// живое у бороды — прежней и новой: колосья, краюха, буквы, что слышно
function lively(m, G, g, t, wind, wx, e, d, mem, dt, E, tk) {
  const apart = Math.abs(tk - HORN_AT.row) < 30; if (apart) HORN_AT.tk = tk; const stir = fan(m, G, t, wind, wx, d < 58, d < 30 ? e : null, mem, dt, apart ? HORN_AT.at : null); if (d < 260) redTail(m, G, e); if (d < 130) { slice(m, G, MEAL.fresh()); words(m, G, g, e); }
  const here = (k, rate = 1) => sound(E, 'борода ' + k, SND[k], E.x, E.z, { lv: LOUD[k], R: 60, rate }); if (stir > 0.18 && !(Math.abs(t - (mem.rus ?? -9)) < 0.42)) { mem.rus = t; here('ears', 0.9 + 0.2 * roll(Math.floor(t * 3), 5)); }
  const B = NOW.bow; if (B) for (const q of B.ev.splice(0)) here(q, 0.94 + 0.12 * roll(Math.floor(t * 7), 9));
}

export function buildBeard(m, g, o = {}) { const G = land(g); m.push().rotY(BEARD.TURN); towel(m, G); loaf(m, G); foot(m, G); around(m, G); if (o.hot) { slice(m, G, MEAL.fresh()); fan(m, G, 0, 0.2, 1, false); redTail(m, G); } m.pop(); return m; }
export function buildField(m, g, o = {}) { const G = land(g); m.push().rotY(BEARD.TURN); strip(m, G, o.hot); trodden(m, G); m.pop(); return m; }
export function liveBeard(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.1), [ox, oz] = into(E.x, E.z); mem.t = t; m.push().rotY(BEARD.TURN); lively(m, land(g), g, E.calm ? t * 0.4 : t, 0.15 + (E.wind || 0) * (E.calm ? 0.4 : 1), Math.sign(E.wx || 1), [ox, E.y ?? 21, oz], Math.hypot(ox, oz), mem, dt, E, tk); m.pop();
}

// ── УПОРЫ ── сквозь бороду не пройти: к дороге держит до пяти (ближе одиннадцати к дороге упору нельзя), с прочих сторон — до семи; колосья, что нависают дальше, уступают голове. Хлеб открыт.
// Рожь держит, когда поднялась
const post = (x, z, r) => [...out(x, z).map(v => +v.toFixed(2)), r], FEET = [post(0, 0, 4), ...[-75, -56, -37, -18, 0, 18, 37, 56, 75].map(a => post(Math.sin(a * Math.PI / 180) * 4.2, Math.cos(a * Math.PI / 180) * 4.2, 0.85)), ...[100, 140, 180, 220, 260].map(a => post(Math.sin(a * Math.PI / 180) * 4, Math.cos(a * Math.PI / 180) * 4, 3.1))];
const RYE_FEET = (() => { const L = []; for (let z = -6; z > -96; z -= 9) for (const x of [-31, -22, -13, -4, 1.5]) if (offPath(x, z) > 7.6 && Math.hypot(x, z) > 15 && z < 1) L.push(post(x, z, 6));
  // и по самому краю: в рожь не войти. К дороге упору ближе одиннадцати нельзя, на натоптанном — тоже
  for (let j = 0; j < RIM.length - 6; j += 16) { const [x, z, nx, nz] = RIM[j], X = x - nx * 1.4, Z = z - nz * 1.4, r = Math.min(5.4, offPath(X, Z) - 2.5, 1 - Z); if (r > 1) L.push(post(X, Z, +r.toFixed(2))); } return L; })();
const bow = { at: [out(0.6, 6.4)[0], 7, out(0.6, 6.4)[1]], r: 9, size: 10, reach: 11, go: (g, E) => (NOW.bow = makeBow(g, E)), end: () => { NOW.bow = null; }, still: (g, sec, E) => { const q = bowAt(g, sec, E); NOW.bow = q.R; return q; } };
export const ROWS = [
  // act — дело F (ride.js): поклон. Сгорело — то же дело у новой бороды: его держит полоса (hot — огонь его не гасит, can — завита ли)
  ['path_beard', BEARD.AT, {}, buildBeard, 1, [0, 0], FEET, null, { live: liveBeard, lives: [], own: d => (d < 60 ? 0 : d < 150 ? 1 : d < 420 ? 6 : 60), view: [96, 2], act: { ...bow, can: () => MEAL.fresh() } }],
  ['path_beard_field', BEARD.AT, { stone: true, of: 'path_beard' }, buildField, 1, [0, 0], [...FEET, ...RYE_FEET], [-44, 92, -28, 96], { feetOn: i => (i < FEET.length ? RYE.tied : RYE.k > 0.3), glow: [{ build: growRye, every: d => (d < 40 ? 0 : d < 110 ? 1 : d < 300 ? 4 : 40) }, { build: standAgain, every: () => (RYE.tied ? 3000 : 6) }, { build: liveAgain, every: d => (!RYE.tied ? 6 : d < 60 ? 0 : d < 150 ? 1 : d < 420 ? 6 : 60) }], act: { ...bow, hot: true, can: () => RYE.tied && MEAL.fresh() } }],
  ...cockRows(BEARD.AT),
  ['path_beard_horns', BEARD.AT, { of: 'path_beard', spared: true }, m => m, 1, [0, 0], [], null, { live: liveHorns }],
];
export const KEYS = ['ardet3d_eat'];
