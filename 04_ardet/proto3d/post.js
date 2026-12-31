// ═══════════════════════════════════════
// ПИСЬМА — девять входящих без подписи (слово автора 30.12: «Начинай с писем»). Тексты и печати — прежней игры, слово в слово: src/content/thread_notes.js и src/world/thread.js
// (нить «куда дальше»). Обещает их W во втором разговоре: «По южной тропе века идут навстречу. Ты — туда, они — сюда… Где разминётесь — там тебе напишут. Без подписи».
// Разбор — weave/LETTERS_2026-12-30.md.
//   В объёме так и есть. Письмо из кольца N + 1 идёт навстречу, от края к городку, проходит мимо и ложится там, где странник уже прошёл. У каждой эпохи своя почта — настоящая,
//   какая была (postmen.js, post_*.js).
//   Приходит тому, кто задержался: POST.STAY секунд в кольце, всего. В кольце N + 1 уже бывал — не приходит: дорогу туда он знает.
//   «Недоставленных не бывает» (Почтальонша): прочитанное и пропущенное ждёт дома, в почтовом ящике у двери, по порядку колец. Сколько писем впереди, нигде не сказано.
// Чистый модуль: правила и память, ни холста, ни страницы (test/proto3d.mjs). Меры — единицы мира (7 см), точки — на карте (x, y).
// ═══════════════════════════════════════
import { THREAD_NOTES } from '../src/content/thread_notes.js';
import { stampOf } from '../src/world/thread.js';

export const POST_KEY = 'ardet3d_post';
export const POST = {
  STAY: 45,            // секунд в кольце, всего и с чтением, — и письмо выходит
  AGAIN: 22,           // не взял и ушёл — вторая попытка через столько секунд в этом же кольце
  TRIES: 2,            // и всё: случай, что был однажды, расписанием не становится; дальше письмо ждёт дома
  KEEP: 15,            // простоянное пишется в память через столько секунд: телефон выгрузил вкладку — ждать с начала не надо
  FROM: 44, BEST: 64, TO: 98,   // где ложится: не ближе, лучше всего, не дальше — от странника
  LEFT: 90,            // прочёл и отошёл дальше — уходит к городку, пока не смотришь
  LOST: 620,           // не взял и ушёл так далеко — тоже
  MEMORY: 190,         // ближе к месту памяти писем не носят
  FIRST: 12,           // первые секунды после сборки мира — не время
};
export const LAST = 9;
// о чём пишут: главная постройка следующего кольца — её огонь и отзовётся (main.js: postAim)
const PLACE = { 1: 'Фаросский маяк', 2: 'Айя-София', 3: 'Тадж-Махал', 4: 'пирамида в лесах', 5: 'Эйфелева башня', 6: 'Дворец Советов', 7: 'Останкинская башня', 8: '«Линия»' };
// письмо n — то, что приходит В кольцо n (из n + 1): text — слова, stamp — печать места, place — о какой постройке
export const LETTERS = Array.from({ length: LAST }, (_, i) => { const n = i + 1; return { n, text: THREAD_NOTES[n].text, stamp: stampOf(n), side: THREAD_NOTES[n].side, place: PLACE[n] || null }; });
export const letterOf = n => LETTERS[n - 1] || null;

// ── ПАМЯТЬ ── в его браузере; ?burn=new забывает (main.js). stay — сколько пробыл в кольце; got — прочитано; home — лежит дома, в ящике; lost — сколько раз не взял; aim — о чём писало последнее прочитанное
const good = v => Number.isInteger(v) && v >= 1 && v <= LAST;
export function pickPost(d) {
  const o = d && typeof d === 'object' ? d : {}, set = a => new Set((Array.isArray(a) ? a : []).filter(good)), stay = {}, lost = {};
  if (o.lost && typeof o.lost === 'object') for (const [k, v] of Object.entries(o.lost)) if (good(+k) && Number.isInteger(v) && v > 0) lost[k] = Math.min(v, POST.TRIES);
  if (o.stay && typeof o.stay === 'object') for (const [k, v] of Object.entries(o.stay)) if (good(+k) && Number.isFinite(v) && v > 0) stay[k] = Math.min(v, POST.STAY);
  return { stay, got: set(o.got), home: set(o.home), lost, aim: good(o.aim) ? o.aim : 0 };
}
export const postMem = (() => { try { return pickPost(JSON.parse(localStorage.getItem(POST_KEY) || 'null')); } catch (e) { return pickPost(null); } })();
export const loadPost = d => Object.assign(postMem, pickPost(d));
// две вкладки одной игры: прочитанное в другой не стирается, а складывается со своим (как у огня, burn.js saveBurn)
export function savePost() {
  let old = pickPost(null); try { old = pickPost(JSON.parse(localStorage.getItem(POST_KEY) || 'null')); } catch (e) { /* испорчена — считается пустой */ }
  try {
    for (const k of ['got', 'home']) for (const n of old[k]) postMem[k].add(n);
    localStorage.setItem(POST_KEY, JSON.stringify({ stay: Object.fromEntries(Object.entries(postMem.stay).map(([k, v]) => [k, Math.round(v)])), got: [...postMem.got], home: [...postMem.home], lost: postMem.lost, aim: postMem.aim }));
  } catch (e) { /* не помнится */ }
}

// ── КОГДА ── been(n) — бывал ли в кольце n; been(10) — был ли за огнём
export const dueIn = (ring, been) => good(ring) && !postMem.got.has(ring) && !postMem.home.has(ring) && !((postMem.lost[ring] || 0) >= POST.TRIES) && !been(ring + 1);
// секунда в кольце: набралось — пора (true)
export function waitPost(ring, dt, been) {
  if (!dueIn(ring, been)) return false;
  const was = postMem.stay[ring] || 0, v = Math.min(POST.STAY, was + dt); postMem.stay[ring] = v; if (Math.floor(v / POST.KEEP) > Math.floor(was / POST.KEEP)) savePost();
  return v >= POST.STAY;
}

// ── ГДЕ ── своим следом: там странник уже прошёл — значит, чисто и дойти можно; следа нет — в поле, к городку от него. K.unseen — вещь, что встаёт молча: только за кадром.
// чисто ли небо над дорогой почты: полоса шириной 2w от −to до from вдоль (dx, dz). Летящее вдали выше: низ его пути — h + up · даль. b — постройка сцены: стена q.w × q.D, повёрнута на rot (archadds.js toWall), верх — Y + h
export function skyClear(list, { X, Z, Y, dx, dz }, { from, to = 0, h, up = 0, w = 40 }) {
  return !list.some(b => {
    const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0), px = X - b.X, pz = Z - (b.Z - b.D / 2); let u0 = -to, u1 = from;
    for (const [p, d, r] of [[px * c - pz * s, dx * c - dz * s, b.w / 2 + w], [px * s + pz * c, dx * s + dz * c, b.D / 2 + w]]) {
      if (Math.abs(d) < 1e-6) { if (Math.abs(p) > r) return false; continue; }
      const a = (-r - p) / d, e = (r - p) / d; u0 = Math.max(u0, Math.min(a, e)); u1 = Math.min(u1, Math.max(a, e)); if (u0 > u1) return false;
    }
    return b.Y + b.h >= Y + h + up * (u0 > 0 ? u0 : u1 < 0 ? -u1 : 0);
  });
}
// не пройдёт ли летящее над местом памяти: spots — [X, Z] этих мест. Низко и рядом — это над ним: поперёк пути — своя полуширина w и ещё сто двадцать, вдоль — не дальше девятисот (дальше самолёт — точка)
export const skyQuiet = (spots, { X, Z, dx, dz }, { from, to = 0, w = 40 }) => !spots.some(([a, b]) => { const u = (a - X) * dx + (b - Z) * dz, v = (a - X) * dz - (b - Z) * dx; return u > -Math.min(to, 900) - 120 && u < Math.min(from, 900) + 120 && Math.abs(v) < w + 120; });
// o: x, y — где он; trail — его след, старое первым; inward — куда к городку [x, y]; ok(x, y, yaw) — можно ли тут; seen(x, y, yaw) — в кадре ли
const ASIDE = [0, 0.28, -0.28, 0.55, -0.55];
const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7];
export function spotFor(K, { x, y, trail = [], inward, ok, seen }) {
  const { FROM, BEST, TO } = K.put || POST, C = [], add = (a, b, more) => { const d = Math.hypot(a - x, b - y); if (d >= FROM && d <= TO) C.push([a, b, Math.abs(d - BEST) + more]); };       // K.put — мелкой вещи своё место, ближе
  // след — только к городку от странника: почта идёт от края. Кто сам идёт к городку, у того след позади, у края, — летящее ляжет перед ним; молчаливой вещи всё равно
  for (const [a, b] of trail) if (K.unseen || (a - x) * inward[0] + (b - y) * inward[1] > 0) add(a, b, 0);
  for (const t of TURNS) for (const r of K.put ? [BEST, (FROM + BEST) / 2, (BEST + TO) / 2] : [54, 66, 80]) { const c = Math.cos(t), s = Math.sin(t); add(x + (inward[0] * c - inward[1] * s) * r, y + (inward[0] * s + inward[1] * c) * r, 16 + Math.abs(t) * 12); }
  C.sort((p, q) => p[2] - q[2]);
  // лицом (+z) — к тому, с кем разминулись: оттуда почта и пришла. Летящему над самой головой пройти не обязательно: мешает башня — зайдёт чуть сбоку
  for (const [a, b] of C) for (const t of K.air && !K.air.heads ? ASIDE : [0]) { const yaw = Math.atan2(x - a, y - b) + t; if (!(K.unseen && seen(a, b, yaw)) && ok(a, b, yaw)) return { x: a, y: b, yaw }; }
  return null;
}

// ── ПИСЬМО В ПУТИ ── t — секунд, как вышло; open — секунд, как взялись (камень поднимают), −1 — не трогали; read — секунд, как прочитано, −1 — нет
export const startPost = (n, K, at) => ({ n, K, ...at, t: 0, open: -1, read: -1, said: 0 });
export const lies = st => !!st && st.t >= st.K.lands;                                     // легло: можно взять
// d — сколько до странника, seen — в кадре ли, held — открыта ли его бумага. Вернёт 'gone' — прочитано и ушло; 'lost' — не взял и ушёл сам; иначе null
export function stepPost(st, { dt, d, seen, held }) {
  st.t += dt; if (st.open >= 0) st.open += dt; if (st.read >= 0 && !held) st.read += dt;
  if (held) return null;
  if (st.read >= 0) return (st.K.leaves ? st.read > st.K.leaves : d > POST.LEFT && !seen) ? 'gone' : null;
  return lies(st) && d > POST.LOST && !seen ? 'lost' : null;
}
export function lostPost(n) { postMem.stay[n] = Math.max(0, POST.STAY - POST.AGAIN); postMem.lost[n] = (postMem.lost[n] || 0) + 1; savePost(); }
export function readPost(n) { if (!good(n)) return false; const fresh = !postMem.got.has(n); postMem.got.add(n); postMem.aim = n; savePost(); return fresh; }

// ── ДОМА ── прочитанное и пропущенное (в следующем кольце уже был) ложится в ящик у двери, пока ящика не видно: зовут на сборке мира. lying — что ещё лежит в поле
export function deliverPost(been, lying = 0) {
  const add = LETTERS.map(q => q.n).filter(n => n !== lying && !postMem.home.has(n) && (postMem.got.has(n) || (been(n) && been(n + 1))));
  for (const n of add) postMem.home.add(n);
  if (add.length) savePost();
  return add;
}
export const inBox = () => LETTERS.filter(q => postMem.home.has(q.n));
// непрочитанное — сверху, за ним прочитанные по порядку колец. was — порядок уже открытой стопки: прочитанное на глазах вниз не уезжает, пока её листают
export const boxPages = was => (was ? inBox().filter(q => was.includes(q.n)).sort((a, b) => was.indexOf(a.n) - was.indexOf(b.n)) : inBox().sort((a, b) => postMem.got.has(a.n) - postMem.got.has(b.n) || a.n - b.n)).map(q => ({ post: q.n, text: q.text, place: q.stamp }));
export function _resetPost() { loadPost(null); }
