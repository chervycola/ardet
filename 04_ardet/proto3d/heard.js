// ═══════════════════════════════════════
// МИР СЛЫШИТ МУЗЫКУ (слово автора 28.12: «сможешь ли ты синхронизировать визуальные эффекты со звуковыми?»). Проба: ?hear=1. Записка — weave/MUSIC_2026-12-28.md
// Музыка ведёт только то, что и без неё дышит само: пламя, круг света на земле, искры, звёзды, бросок W, огонь на вышке, сердце Сола, распад за краем.
// Нового в кадре не появляется. Удар двигает форму и часы вещей, а не яркость: стены домов печатаются штрихом по порогу, и на каждый удар стена
// мигала бы целиком. Стенам — только громкость фразы, медленно. Меры замерены 28.12: чаще двух раз в секунду в кадре не мигает ничего.
// Всё — нули, пока нет флага, музыки или звука: x·(1 + k·0) = x, x + 0 = x — кадр прежний точка в точку. «Меньше движения» снимает всё.
// Сигналы — от уха (ear.js). Чистый счёт: ни экрана, ни часов.
// ═══════════════════════════════════════

// on — звучит ли трек (0…1, за две секунды); bass, mid, high, level — громкость полос и целого; hit — удар; slow — громкость фразы (полторы секунды);
// tear — удар брейнрота: кадр у него и так рвётся, пусть рвётся в такт (съезжает тёплая краска); hush — мир затаил дыхание (сцена трека); w, spark, rot, fire — на сколько шагов сдвинуты свои часы вещей: бросок W, круг искр, сбои распада, языки пламени;
// hitAt — миг последнего удара по часам мира, с; bursts — горсти искр: [миг, сила, зерно]
export const HEAR = { on: 0, bass: 0, mid: 0, high: 0, hit: 0, tear: 0, level: 0, slow: 0, hush: 0, w: 0, spark: 0, rot: 0, fire: 0, hitAt: undefined, bursts: [] };
// сцены по отметкам: место в треке известно до мига, и мир успевает затаиться вместе с ним. [с какой секунды, по какую]
// заставка: восемь басовых нот подряд, провал — и первый большой удар. Кто сел у костра в первую ночь, застаёт его у огня
export const CUES = { title: [[142.1, 149.1]] };
const BURST = 1.7, LIFE = 1.7;                            // с: искры с ударом — не чаще; сколько живёт горсть (deedfx.js CRACK_LIFE)

const ease = (k, v, at, rel, dt) => { const q = v > HEAR[k] ? at : rel; HEAR[k] += (v - HEAR[k]) * (1 - Math.exp(-dt / q)); if (!v && HEAR[k] < 1e-3) HEAR[k] = 0; };
// свои часы вещи ложатся в долю: STEP шагов мира вещи — PER долей трека. Идут чуть быстрее или медленнее, не дальше LIM от нужного, рывка нет. pos — где трек, в долях
const lock = (k, step, per, pos, bpm, tk, dt, LIM = 0.04) => { const w = (tk + HEAR[k]) / step, b = pos / per; let e = (b - Math.floor(b)) - (w - Math.floor(w)); e -= Math.round(e); const base = step / (per * 3600 / bpm); HEAR[k] += (base + Math.max(-LIM, Math.min(LIM, e * 1.2 * step / 60)) - 1) * 60 * dt; };
let seen = 0;
// raw — что слышно сейчас: { id, t, bpm, pos, level, bass, mid, high, hit, hits } или null; tk — шаг мира; still — мир стоит (падение)
export function heardStep(dt, raw, tk, still = false) {
  const R = raw && !still ? raw : null, was = HEAR.hit;
  ease('on', R ? 1 : 0, 2, 2, dt); ease('bass', R ? R.bass : 0, 0.05, 0.25, dt); ease('mid', R ? R.mid : 0, 0.05, 0.25, dt); ease('high', R ? R.high : 0, 0.02, 0.15, dt); ease('level', R ? R.level : 0, 0.1, 0.5, dt); ease('slow', R ? R.level : 0, 1.5, 2, dt);
  HEAR.hit = R ? R.hit : Math.max(0, was - dt * 3);        // удар уже найден и сходит сам: сглаживать — значит опоздать
  HEAR.tear = !R ? Math.min(HEAR.tear, HEAR.hit) : R.id === 'brainrot' ? HEAR.hit : 0;
  if (R && was < 0.5 && HEAR.hit >= 0.5) HEAR.hitAt = tk / 60; if (!HEAR.on) HEAR.hitAt = undefined;
  const cue = !!R && (CUES[R.id] || []).some(([a, b]) => R.t >= a && R.t < b); ease('hush', cue ? 1 : 0, 1.1, 0.07, dt);
  if (HEAR.bursts.length && tk / 60 - HEAR.bursts[0][0] > LIFE) HEAR.bursts.shift();
  if (!R) return;
  HEAR.fire += 24 * dt * HEAR.bass;                        // на басу пламя живёт быстрее: ведём время, а не яркость
  if (R.hits !== seen) { seen = R.hits; const l = HEAR.bursts[HEAR.bursts.length - 1]; if (R.hit > 0.5 && !cue && (!l || tk / 60 - l[0] >= BURST)) HEAR.bursts.push([tk / 60, HEAR.hush > 0.3 ? 1 : 0.3 + 0.3 * R.level, R.hits % 9973]); }
  if (R.pos !== null && R.bpm) { lock('w', 25, R.bpm < 120 ? 2 / 3 : 1, R.pos, R.bpm, tk, dt); lock('spark', 140, R.bpm < 120 ? 4 : 5, R.pos, R.bpm, tk, dt); lock('rot', 7.5, 0.25, R.pos, R.bpm, tk, dt); }
}
// огонь на вышке: она и передаёт эфир — горит в удар. Давно ударов нет (тихая часть трека) — мигает сама, как всегда. Отдаёт шаг для radioLight (town.js): 0 — горит, 60 — нет
export const radioTk = tk => { const a = HEAR.hitAt === undefined ? 1e9 : tk / 60 - HEAR.hitAt; return a > 5 ? tk : a < 0.3 ? 0 : 60; };
export const _resetHear = () => { Object.assign(HEAR, { on: 0, bass: 0, mid: 0, high: 0, hit: 0, tear: 0, level: 0, slow: 0, hush: 0, w: 0, spark: 0, rot: 0, fire: 0, hitAt: undefined }); HEAR.bursts.length = 0; seen = 0; };
