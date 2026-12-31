// ═══════════════════════════════════════
// РАСПИСАНИЕ КРАСНОГО ПОЛДНЯ — что в какую секунду. Слово автора 31.12: «а красный полдень наступать медленно и с надрывом. мы всё-таки художественное произведение готовим».
// Чистый счёт от одного числа — секунд с начала. Отсюда его берут кадр (skygame.js, noonink.js), звук (noonsound.js), слова (skyui.js) и вещи (skyair.js).
//   Красное не заливает лист, а проступает сквозь него, и чёрное не хочет уходить.
//   Предвестие. Ветер садится, звуки мира уходят по одному, тени подползают под свои вещи; в небе у солнца — первые редкие точки киновари.
//   Толчки. Пятнадцать ударов, всё чаще. Каждый — рывок вперёд, и до следующего — на половину назад; чёрная форма при этом съезжает с красной и возвращается, всё неохотнее.
//   Срыв. Очередного удара нет. Две секунды тишины, красное отступает почти до половины: кажется, отпустило. И одним долгим вдохом берёт всё.
//   Стояние — сорок секунд. Уход — другой дорогой: чёрное возвращается каплями из-под вещей, потом ровно поднимается от земли к небу; последним отпускает солнце.
// Полным полдень становится ровно в полдень (час 0,21) — в ту секунду, когда на диске бьют часы; начинается он за FULL секунд до того.
// ═══════════════════════════════════════
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, ramp = (t, a, b) => sm((t - a) / (b - a));

// HOUR — полдень по часам мира (0…1), DAY — сколько секунд в сутках. OMEN — предвестие; BEATS — ударов, GAP — промежуток между первыми двумя и последними двумя, HIT — сколько
// длится рывок; REST — тишина на месте пропущенного удара; BREATH — вдох; STAND, OUT — стояние и уход. Уровни фронта: FROM — к первому удару, TO — после последнего, BACK — докуда
// отступает на срыве; GROW — на сколько каждый рывок больше первого. KICK — на сколько точек съезжает чёрная форма: на первом ударе и на последнем (мера — кадр в 540 строк)
export const NOON = { HOUR: 0.21, DAY: 720, OMEN: 14, BEATS: 15, GAP: [3.4, 1.1], HIT: 0.18, REST: 2, BREATH: 1.8, STAND: 40, OUT: 30, FROM: 0.05, TO: 0.85, BACK: 0.44, GROW: 0.05, KICK: [2, 5] };

const N = NOON, Q = (N.GAP[1] / N.GAP[0]) ** (1 / (N.BEATS - 2)), gapAt = i => N.GAP[0] * Q ** i;
// когда удары; MISS — когда должен был прийти следующий; GASP — вдох; FULL — всё красное; LEAVE — уход; LEN — конец
const T = [N.OMEN]; for (let i = 1; i < N.BEATS; i++) T.push(T[i - 1] + gapAt(i - 1));
N.T = T; N.MISS = T[N.BEATS - 1] + gapAt(N.BEATS - 1); N.GASP = N.MISS + N.REST; N.FULL = N.GASP + N.BREATH; N.LEAVE = N.FULL + N.STAND; N.LEN = N.LEAVE + N.OUT;
N.AT = N.HOUR - N.FULL / N.DAY; N.END = N.AT + 0.03;
// рывок i-го удара и откуда он начат: откат забирает половину, поэтому к следующему фронт стоит на полрывка дальше
const J0 = 2 * (N.TO - N.FROM) / (N.BEATS + N.GROW * N.BEATS * (N.BEATS - 1) / 2), jump = i => J0 * (1 + N.GROW * i), base = i => N.FROM + J0 / 2 * (i + N.GROW * i * (i - 1) / 2);
// гребни: докуда дошло на i-м ударе. Счёт квадратный (c + b·i + a·i²) — по нему оттиск находит кольцо, оставленное каждым ударом, без таблицы (noonink.js)
export const crest = i => base(i) + jump(i);
export const RINGS = { a: J0 * N.GROW / 4, b: J0 * (0.5 + 0.75 * N.GROW), c: N.FROM + J0, last: N.BEATS - 1 };
// какой удар был последним (−1 — ещё не было)
export function beatAt(t) { let i = -1; while (i + 1 < N.BEATS && T[i + 1] <= t) i++; return i; }
const ebb = u => (Math.exp(-3.2 * cl(u)) - Math.exp(-3.2)) / (1 - Math.exp(-3.2));                       // отлив: сперва быстро, потом всё тише

// ── ФРОНТ ── насколько красное взяло лист в секунду t: с ударами, откатами и срывом
export function noonAt(t) {
  if (!(t >= 0) || t >= N.LEN) return 0;
  if (t < N.OMEN) return N.FROM * (t / N.OMEN) ** 2;
  if (t >= N.LEAVE) return 1 - ramp(t, N.LEAVE, N.LEN);
  if (t >= N.FULL) return 1;
  if (t >= N.GASP) { const u = (t - N.GASP) / N.BREATH; return mix(N.BACK, 1, 0.6 * u + 0.4 * sm(u)); }      // вдох долгий и ровный, без рывка посередине
  if (t >= N.MISS) return mix(N.TO, N.BACK, ramp(t, N.MISS, N.GASP - 0.4));                                // удара нет — отпускает; последние четыре десятых стоит
  const i = beatAt(t), u = t - T[i]; return base(i) + jump(i) * (u < N.HIT ? sm(u / N.HIT) : 0.5 + 0.5 * ebb((u - N.HIT) / (gapAt(i) - N.HIT)));
}
// то же без толчков: только вперёд, потом только назад. По нему живут вещи (AIR.noon) — свечу зажигают один раз, а не на каждый удар, — и весь кадр при «меньше движения»
export function noonFlow(t) {
  if (!(t >= 0) || t >= N.LEN) return 0;
  if (t < N.OMEN || t >= N.FULL) return noonAt(t);
  if (t >= N.MISS) return mix(N.TO, 1, ramp(t, N.MISS, N.FULL));
  const i = beatAt(t); return mix(base(i), base(i + 1), (t - T[i]) / gapAt(i));
}
// докуда доходило: гребень самого дальнего удара. Между ним и фронтом бумага ещё не просохла — там остаются следы
export const noonReach = t => { if (t >= N.FULL) return noonAt(t) > 0 ? 1 : 0; const i = beatAt(t), n = noonAt(t); return i < 0 ? n : Math.max(n, t - T[i] < N.HIT ? (i ? crest(i - 1) : 0) : crest(i)); };
// ── ХВАТКА ── насколько крепко держится чёрное: на срыве оно возвращается по всему листу, трещинами и клочьями, — и с вдохом отпускает
export const noonGrip = (t, calm = false) => (t < N.MISS ? 1 : t >= N.FULL ? 0 : calm ? 1 - ramp(t, N.MISS, N.FULL) : (1 + 1.5 * ramp(t, N.MISS, N.GASP - 0.4)) * (1 - ramp(t, N.GASP + 0.3, N.FULL)));
// ── СЪЕЗД ── на ударе чёрная форма рвётся с красной и возвращается пружиной — с каждым разом дальше и дольше; куда — каждый раз чуть иначе, но всё в одну сторону
export function noonKick(t) {
  const i = beatAt(t); if (i < 0 || t >= N.MISS) return [0, 0];
  const k = i / (N.BEATS - 1), u = t - T[i], a = mix(N.KICK[0], N.KICK[1], k) * Math.min(1, u / 0.05) * Math.exp(-u / (0.13 + 0.15 * k)) * Math.max(0, Math.cos(u * 5.2)), w = 0.5 + 0.55 * Math.sin(i * 2.4);
  return a > 0.3 ? [a * Math.cos(w), -a * Math.sin(w)] : [0, 0];
}
// ── УХОД ── 0…1, по часам
export const noonOut = t => (t >= N.LEAVE && t < N.LEN ? (t - N.LEAVE) / N.OUT : 0);
// ── СВЕТ ── насколько солнце ушло к отвесу: за предвестие, и назад — пока уходит полдень (тень вытекает из-под вещи); сколько света без теней — только с последним вдохом
export const noonPull = t => (!(t >= 0) || t >= N.LEN ? 0 : ramp(t, 0, N.OMEN) * (1 - ramp(t, N.LEAVE + 2, N.LEAVE + 0.72 * N.OUT)));
export const noonFlat = t => (!(t >= 0) || t >= N.LEN ? 0 : ramp(t, N.GASP + 0.5, N.FULL) * (1 - ramp(t, N.LEAVE, N.LEAVE + 0.8)));
// ── ВЕТЕР ── садится первым, встаёт последним
export const noonWind = t => (!(t >= 0) || t >= N.LEN ? 1 : 1 - 0.94 * ramp(t, 0.5, 9.5) * (1 - ramp(t, N.LEAVE + 17, N.LEN - 1)));
// ── СЛОВА ── сколько букв уже нет. На срыве половина возвращается: ещё чуть — и прочёл бы
export function noonMute(t, calm = false) {
  if (!(t >= 0) || t >= N.LEN) return 0; if (t >= N.LEAVE) return 1 - cl((noonOut(t) - 0.2) / 0.68);
  const k = cl((noonFlow(t) - 0.03) / 0.8); return calm || t < N.MISS || t >= N.FULL ? k : t < N.GASP ? mix(1, 0.5, ramp(t, N.MISS, N.GASP - 0.3)) : mix(0.5, 1, ramp(t, N.GASP, N.FULL - 0.3));
}
// бумага в руках краснеет с последним вдохом, отходит вместе со словами
export const noonPage = t => t >= N.GASP + 0.2 && t < N.LEAVE + 0.3 * N.OUT;

// всё сразу: t — секунды; calm — «меньше движения»: ровно, без ударов, съезда и срыва (между нулём и единицей — настолько тише)
export const NO_NOON = Object.freeze({ t: -1, w: 0, n: 0, flow: 0, reach: 0, out: 0, grip: 1, kick: Object.freeze([0, 0]), pull: 0, flat: 0, wind: 1, mute: 0, page: false });
export function noonState(t, calm = 0) {
  if (!(t >= 0) || t >= N.LEN) return NO_NOON; const c = +calm, flow = noonFlow(t), n = mix(noonAt(t), flow, c), [x, y] = noonKick(t);
  return { t, w: 1, n, flow, reach: Math.max(n, mix(noonReach(t), flow, c)), out: noonOut(t), grip: mix(noonGrip(t), noonGrip(t, true), c), kick: c < 1 ? [x * (1 - c), y * (1 - c)] : NO_NOON.kick, pull: noonPull(t), flat: noonFlat(t), wind: noonWind(t), mute: mix(noonMute(t), noonMute(t, true), c), page: noonPage(t) };
}
// полдень, что стоит на доле (?noon=0…1): каким он бывает на приходе между ударами
export const noonStill = v => (v > 0 ? { t: -1, w: 1, n: cl(v), flow: cl(v), reach: cl(v), out: 0, grip: 1 - ramp(v, 0.86, 1), kick: NO_NOON.kick, pull: ramp(v, 0, N.FROM), flat: ramp(v, 0.86, 1), wind: 1 - 0.94 * ramp(v, 0, N.FROM), mute: cl((v - 0.03) / 0.8), page: v > 0.9 } : NO_NOON);
