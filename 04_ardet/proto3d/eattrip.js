// ═══════════════════════════════════════
// ХОД СПОРЫНЬИ — что и когда происходит с тем, кто съел хлеб под бородой (way3_beard.js). Слово автора 1.01.2027: «Ставить спорынью». Замысел — weave/SPORYNYA_2026-12-31.md.
//   Почти минуту — ничего: он успевает уйти и забыть. Потом мир рассыпается на точки (k: 0 → 1, grainprint.js), держится три минуты и возвращается наоборот.
//   Глаз моргает дважды. Раз — и сгоревшее стоит целым (eatghost.js). Второй раз — с третьим петухом: «до третьих петухов» держится всё, чего нет, — и целого снова нет.
//   Стены целого городка пропускают — их нет. Камень развалины, которого не видно, один раз держит: ударился — глаз моргнул, полторы секунды видит, что есть, и снова моргнул (knock). Увидел — и можно идти
//   сквозь: держать молча невидимому нельзя (firm).
//   W один раз за игру поднимает голову и смотрит в глаза: он в этом мире цел, как и петух, что клевал тот же хлеб.
// Полдень и первый дождь спорынье не мешают: если они идут, хлеб ждёт (env.wait); новых, пока не отпустило, погода не начинает (weather.js env.hold). У огня края отпускает само (env.rim): там свой распад.
// Чистый счёт: ни страницы, ни случая, ни своих часов; шаг и всё, что вокруг, приходит снаружи (main.js eatStep). Проверка — test/eat.mjs.
// ═══════════════════════════════════════
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = v => { const k = cl(v); return k * k * (3 - 2 * k); };
export const EAT = {
  WAIT: 50, IN: 64, HOLD: 180, OUT: 48,                   // секунды: ничего, наступает, держится, отпускает
  SEE: 4, LEFT: 30,                                        // сколько смотреть на точки, прежде чем глаз моргнёт; меньше чем за столько до конца — уже не моргает
  LID: [0.45, 0.25, 1.5], SLOW: 1.7,                       // веко: закрылось, стоит, открылось; «меньше движения» — во столько раз медленнее
  KNOCK: { LID: [0.06, 0.1, 0.4], SEE: 1.6, REST: 12 },    // лбом о камень: веко быстрое; столько видно пепелище; чаще не моргает — и невидимое до тех пор не держит
  CROWS: [54, 25, 0],                                      // за сколько до конца кричат петухи: первые, вторые, третьи
  GAZE: { NEED: 1.1, UP: 1.2, STAY: 3.4, DOWN: 1.5 },      // W: сколько видеть его, чтобы он посмотрел; поднимает голову, смотрит, отпускает
};
export const LONG = EAT.WAIT + EAT.IN + EAT.HOLD + EAT.OUT, END = EAT.WAIT + EAT.IN + EAT.HOLD;          // весь ход; когда начинает отпускать
export const kOf = t => (t < 0 ? 0 : cl((t - EAT.WAIT) / EAT.IN) * (1 - cl((t - END) / EAT.OUT)));
// насколько голова W повёрнута к глазам: 0 — занят своим, 1 — смотрит
export const gazeOf = s => { const { UP, STAY, DOWN } = EAT.GAZE; return s < 0 ? 0 : s < UP ? sm(s / UP) : s < UP + STAY ? 1 : 1 - sm((s - UP - STAY) / DOWN); };

// env: { wait — идёт полдень или первый дождь: пока пусто, хлеб ждёт; ghosts — 0 нечего показывать, 1 собирается, 2 готово; see — W перед глазами и близко; met — он уже смотрел; rim — 0…1, близко ли огонь края; brink — до него шагов десять: целое уходит под веком, пока мир ещё рассыпан весь; calm }
// Отдаёт события: 'crow1…3', 'ghostOn', 'ghostOff' (веко закрыто — меняй), 'gaze' (W посмотрел), 'over'
export function makeTrip() {
  const T = { t: -1, k: 0, shut: 0, ghost: false, gaze: -1, seen: 0, full: 0, lid: null, bare: 0, hit: -1e9, spent: false };
  const blink = (to, fast = false) => { T.lid = { to, t: 0, done: false, fast }; };
  T.eat = () => { Object.assign(T, { t: 0, k: 0, shut: 0, ghost: false, gaze: -1, seen: 0, full: 0, lid: null, bare: 0, hit: -1e9, spent: false }); };
  T.cut = () => { const was = T.t >= 0; Object.assign(T, { t: -1, k: 0, shut: 0, ghost: false, gaze: -1, seen: 0, full: 0, lid: null, bare: 0, hit: -1e9, spent: false }); return was; };
  // ударился о камень, которого не видит. Отдаёт, моргнул ли
  const can = () => T.ghost && !T.lid && T.t - T.hit >= EAT.KNOCK.REST && T.t <= END - 4;
  T.knock = () => { if (!can()) return false; T.hit = T.t; T.bare = EAT.KNOCK.SEE; blink(false, true); return true; };
  Object.defineProperty(T, 'firm', { get: () => !T.ghost || !!(T.lid && T.lid.fast) || can() });            // держит ли камень, которого не видно
  Object.defineProperty(T, 'on', { get: () => T.t >= 0 });
  T.step = (dt, env = {}) => {
    const ev = []; if (T.t < 0 || !(dt > 0)) return ev;
    const was = T.t, off = T.lid && !T.lid.to && !T.lid.fast;              // веко на третьем петухе: пока оно не поднялось, ход стоит
    if (!(env.wait && T.t < EAT.WAIT) && !off && !(env.rim > 0.5 && T.t < END)) T.t += dt;                 // у самого огня точек нет — и ход стоит: вернётся в кольца — досмотрит
    EAT.CROWS.forEach((s, i) => { if (was < END - s && T.t >= END - s) ev.push('crow' + (i + 1)); });
    if (was < END && T.t >= END && T.ghost) { T.t = END; blink(false); }
    // веко
    if (T.lid) { const L = T.lid, [a, b, c] = (L.fast ? EAT.KNOCK.LID : EAT.LID).map(v => v * (env.calm ? EAT.SLOW : 1)); L.t += dt;
      if (!L.done && L.t >= a) { L.done = true; T.ghost = L.to; ev.push(L.to ? 'ghostOn' : 'ghostOff'); }
      T.shut = L.t < a ? sm(L.t / a) : L.t < a + b ? 1 : 1 - sm((L.t - a - b) / c); if (L.t >= a + b + c) { T.lid = null; T.shut = 0; } }
    const k = kOf(T.t); T.k = k * (1 - sm(env.rim || 0)); T.full = T.k >= 1 ? T.full + dt : 0;
    if (env.brink && T.ghost && !T.lid) { T.spent = true; blink(false, true); }                          // к огню — и целого больше не будет: моргать туда-сюда у самого края незачем
    if (T.spent) T.bare = 0;
    if (T.bare > 0) { if (!T.lid) { T.bare -= dt; if (T.bare <= 0) { T.bare = 0; if (env.ghosts === 2 && T.t < END) blink(true, true); } } }
    else if (!T.ghost && !T.lid && !T.spent && !env.brink && env.ghosts === 2 && T.full > EAT.SEE && T.t < END - EAT.LEFT) blink(true);
    // W
    if (T.gaze >= 0) { T.gaze += dt; if (gazeOf(T.gaze) <= 0 && T.gaze > EAT.GAZE.UP) T.gaze = -1; }
    else if (!env.met && T.k >= 1 && !T.lid) { T.seen = env.see ? T.seen + dt : 0; if (T.seen >= EAT.GAZE.NEED) { T.gaze = 0; T.seen = 0; ev.push('gaze'); } } else T.seen = 0;
    if (T.t >= LONG) { T.cut(); ev.push('over'); }
    return ev;
  };
  return T;
}
