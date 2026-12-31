// ═══════════════════════════════════════
// РАСПОРЯДОК ФИГУР — чем фигура занята сейчас (слово автора 11.12: «давай придумаем сюжет у всех нпс, они будут
// менять занятость в зависимости от разных условий»). Предложение целиком — weave/NPC_LIFE_2026-12-11.md; здесь —
// механизм и первые занятия для пробы. Условия — те, что у мира уже есть, теми же метками, что у повторного осмотра
// (content/relooks.js): сутки, ветер (тот же, что в игре); и странник — рядом или далеко. Занятия растут из написанного
// в игре (content/folk_residents.js): новых слов нет, меняется только то, что фигура делает. Всё состояние — в памяти
// фигуры (mem), функции чистые: ни времени, ни случая сами не берут.
// ═══════════════════════════════════════
import { AIR } from './skyair.js';
export const NEAR = [110, 150];                          // рядом: подошёл ближе 110; перестал — отошёл дальше 150
export const FAR = [150, 190];                           // далеко: отошёл дальше 190; перестал — подошёл ближе 150
export const WINDY = [0.3, 0.22], STORM = [0.72, 0.55];  // ветер и буря: начались выше первого числа, утихли ниже второго
export const DWELL = 180;                                // занятие не меняется чаще, чем раз в три секунды

// время суток по небу пробы: солнца нет — ночь; высоко — день; низко — вечер (тень на восток) или утро
export const timeOf = (sunElev, shadowDx) => (sunElev === null || sunElev === undefined ? 'ночь' : sunElev >= 0.3 ? 'день' : shadowDx > 0 ? 'вечер' : 'утро');
// сутки идут сами (игра в объёме): тот же круг, что у прежней игры, — dayLen шагов по 1/60 с (world/sky.js DAY_LEN,
// 12 минут). phase — доля суток 0…1
export const clockStep = (phase, dt, dayLen) => { const p = (phase + dt * 60 / dayLen) % 1; return p < 0 ? p + 1 : p; };
// сколько дневного света в небе: 1 — день, 0 — ночь; через сумерки и рассвет — плавно, по свету неба игры
// (world/sky.js skyAt: 0.40 ночь … 0.66 край дня). Им меряется свет в доме: на границах суток он не скачет
export const daylightOf = sk => Math.max(0, Math.min(1, ((sk && sk.light) - 0.40) / 0.26)) || 0;
// сила огня и ламп под открытым небом: днём огонь бледнее (тем бледнее, чем выше солнце), ночью — в полную силу;
// луна встаёт (moon 0…1) — сила растёт плавно
export const lampGain = (sun, moon) => { const d = 0.4 + 0.5 * (1 - sun), m = Math.max(0, Math.min(1, moon || 0)), k = m * m * (3 - 2 * m); return d + (1.25 - d) * k; };

// условия у фигуры: time — 'утро' | 'день' | 'вечер' | 'ночь'; wind — сила ветра в её точке; dist — до странника
// и погода (skyair.js): rain — дождь как дождь, wet — ещё мокро, noon — красный полдень
export function condOf(mem, { time, wind = 0, dist = 1e9, tk = 0 }) {
  mem.rain = AIR.rain > 0.42 ? true : AIR.rain < 0.3 ? false : !!mem.rain; mem.pour = AIR.rain > 0.7 ? true : AIR.rain < 0.55 ? false : !!mem.pour;      // pour — льёт: подлинник или оттиск в полной силе
  mem.near = dist < NEAR[0] ? true : dist > NEAR[1] ? false : !!mem.near;
  mem.far = dist > FAR[1] ? true : dist < FAR[0] ? false : !!mem.far;
  mem.windy = wind > WINDY[0] ? true : wind < WINDY[1] ? false : !!mem.windy;
  mem.storm = wind > STORM[0] ? true : wind < STORM[1] ? false : !!mem.storm;
  return { time, night: time === 'ночь', eve: time === 'вечер', morn: time === 'утро', day: time === 'день', wind, windy: mem.windy, storm: mem.storm, near: mem.near, far: mem.far, dist, tk, rain: mem.rain, pour: mem.pour, wet: AIR.wet > 0.15, noon: AIR.noon > 0.5 };
}
// выбрать занятие по правилам ([имя, когда, …] — первое подходящее; последнее — «иначе»), не дёргаясь
export function pick(rules, c, mem) {
  let key = rules[rules.length - 1][0];
  for (const r of rules) if (r[1](c)) { key = r[0]; break; }
  // занятие, которого в распорядке нет (в дождь у обжигальщицы своё — sky_south.js kilnPose), забывается сразу
  if (mem.key === undefined || !(mem.since <= c.tk) || !rules.some(r => r[0] === mem.key) || (key !== mem.key && c.tk - mem.since >= DWELL)) { mem.prev = mem.key; mem.key = key; mem.since = c.tk; }
  return mem.key;
}

// ── ЖИТЕЛИ ОБЩЕГО КРОЯ ──
// [занятие, когда, правка]. Правка: o — поверх кроя из игры (act, tool, sit, nod, hold…); up — высота ног над землёй
// (нет — как в игре: на лестнице, в лодке, в люльке); dx, dz — сдвиг; walk [rx, rz, w] — ходит по кругу;
// pace [a, w] — ходит взад-вперёд; look — голова к страннику, когда он рядом; speed — работа быстрее
const calm = () => true;
export const FOLK_LIFE = {
  // «У каждого столба земля протоптана кругом: приходила примеряться»; спичка одна
  folk_lamplighter: [
    ['держит лестницу', c => c.storm, { up: 0, dx: -4, o: { act: 'hold', tool: null, hold: true } }],
    ['сидит под фонарём', c => c.night, { up: 0, dx: -6, o: { sit: 1, act: 'idle', tool: null, nod: 0.5 } }],
    ['примеряется', c => c.eve, { up: 0, walk: [7, 4.5, 0.011], o: { act: 'march', tool: null, nod: 0.35 } }],
    ['протирает стекло', calm, { look: true }],
  ],
  // «Отталкивается шестом от песка… Сходни поданы, хотя борт вровень с берегом: порядок». Дождь — единственный час, когда работа похожа на работу: меряет шестом, не пришла ли вода, и вычерпывает лодку;
  // подошли — не бросает (weave/NPC_LIFE_2026-12-11.md)
  folk_ferryman: [
    ['меряет шестом', c => c.rain && ((c.tk % 1560) + 1560) % 1560 < 520, { o: { act: 'sound', dir: 1 } }],
    ['вычерпывает лодку', c => c.rain, { o: { act: 'bail', tool: 'bucket', dir: 1 } }],
    ['пережидает', c => c.storm, { o: { sit: 1, act: 'idle', hold: true } }],
    ['сидит в лодке', c => c.night, { o: { sit: 1, act: 'idle', nod: -0.25 } }],
    ['ждёт у сходней', c => c.near, { o: { act: 'idle' }, look: true }],
    ['идёт на шесте', calm, {}],
  ],
  // «Удар по рельсу — звон… через долгую паузу возвращается… слушает вернувшийся звук, как врач»
  folk_lineman: [
    ['слушает сквозь ветер', c => c.windy, { o: { act: 'idle', hold: true, nod: -0.4 } }],
    ['обходит с фонарём', c => c.night, { pace: [9, 0.006], o: { tool: 'lantern', lit: true, act: 'idle', nod: -0.3 } }],
    ['слушает', c => ((c.tk % 420) + 420) % 420 > 170, { o: { act: 'idle', nod: -0.35 } }],
    ['стучит', calm, {}],
  ],
  // «Письма разложены не по адресам, а по эпохам… Одно… носит для веса»
  folk_postwoman: [
    ['держит сумку', c => c.storm, { o: { act: 'press', hold: true } }],
    ['сидит на сумке', c => c.night, { o: { sit: 1, act: 'idle', nod: -0.2 } }],
    ['протягивает конверт', c => c.near, { o: { act: 'give', tool: 'letter' }, look: true }],
    ['перевязывает пачки', c => c.eve, { o: { act: 'write' } }],
    ['идёт', calm, { pace: [8, 0.007], o: { act: 'march' } }],
  ],
  // «Анемометр крутится… пишет в журнал: „ветер — есть. направление — уточняется“»
  // Льёт — то, чего она ждёт: поднимает голову, заносит перо над листом, к следующей клетке, — и опускает: повторы — копии, точка на листе одна (sky_east.js МЕТЕОВЫШКА)
  folk_weather: [
    ['заносит перо', c => c.pour, { o: { act: 'doubt' } }],
    ['держит журнал', c => c.storm, { o: { act: 'press', hold: true, nod: 0.6 } }],
    ['смотрит на анемометр', c => c.windy, { o: { act: 'idle', nod: 0.6 } }],
    ['сидит с термосом', c => c.night, { o: { sit: 1, act: 'idle', tool: 'cup' } }],
    ['пишет в журнал', calm, { look: true }],
  ],
  // «Двери в ряд. Открыта одна — комната шестая… связка ключей звенит, как маленький караван»
  folk_keykeeper: [
    ['закрывает ставни', c => c.storm, { o: { act: 'hold', hold: true } }],
    ['ждёт караван', c => c.night, { o: { sit: 1, act: 'idle' } }],
    ['звенит ключами', c => c.near, { o: { act: 'shake' }, look: true }],
    ['обходит двери', calm, { pace: [9, 0.005] }],
  ],
  // «Переворачивает их деревянной лопаткой и прислушивается: щёлк — треснула»; «Треснет к вечеру»
  folk_kiln: [
    ['уносит сырые', c => c.rain, { o: { act: 'press', tool: null, nod: -0.3 } }],          // сама работа — sky_south.js kilnStep
    ['прикрывает ряды', c => c.windy, { o: { act: 'press', nod: -0.4 } }],
    ['сидит у рядов', c => c.night, { o: { sit: 1, act: 'idle', tool: null, nod: -0.3 } }],
    ['прислушивается', c => c.eve, { o: { act: 'idle', nod: -0.35 } }],
    ['переворачивает', calm, { look: true }],
  ],
  // «Маячник смазывает ось; не оборачивается — оборачиваться не его жанр»; «Свечу возвращающимся»
  folk_beacon: [
    ['держит прожектор', c => c.storm, { o: { act: 'hold', tool: null, hold: true } }],
    ['светит внутрь мира', c => c.night, { o: { act: 'hold', tool: null } }],
    ['смазывает ось', calm, {}],
  ],
  // «Нижние зарубки отполированы водой, верхние — только взглядами»
  // «Ведомость на папирусе из обёрточной бумаги сохнет» — в дождь накрывает её собой
  folk_nilometer: [
    ['прикрывает ведомость собой', c => c.rain, { dx: 3.7, dz: -5, o: { sit: 1, over: 1, act: 'press', tool: null, nod: -0.5, hold: false } }],      // сдвиг — чтобы она пришлась между ладонями (figures.js OVER); сухое пятно под ним — sky_south.js liveCover
    ['придавил ведомость', c => c.windy, { o: { act: 'press' } }],
    ['спит сидя', c => c.night, { o: { sit: 1, act: 'idle', nod: -0.5 } }],
    ['смотрит в колодец', c => ((c.tk % 600) + 600) % 600 > 380, { o: { act: 'idle', nod: -0.5 } }],
    ['пишет в ведомость', calm, { o: { act: 'write' }, look: true }],
  ],
  // «Каждая ощетинилась закладками… восстанавливает целое из осколков»
  folk_translator: [
    ['ловит закладки', c => c.windy, { o: { act: 'press', hold: true } }],
    ['читает', c => c.night, { o: { act: 'idle', nod: -0.45 } }],
    ['сверяет', calm, { look: true }],
  ],
  // «Конторка со штампом, рядом сохнут два шезлонга: на всякий случай»
  folk_embankment: [
    ['держит шляпу', c => c.windy, { o: { act: 'idle', hold: true } }],
    ['сидит в шезлонге', c => c.night, { dx: 9, o: { sit: 1, act: 'idle' } }],
    ['переставляет шезлонги', c => c.eve, { pace: [8, 0.006] }],
    ['за конторкой', calm, { o: { act: 'tap' }, look: true }],
  ],
  // «Идёт спиной вперёд и разглаживает борозды, стирая собственные следы»
  folk_garden: [
    ['начинает заново', c => c.windy, { speed: 1.8 }],
    ['стоит с граблями', c => c.night, { still: true, o: { act: 'idle', nod: -0.3 } }],
    ['разглаживает', calm, {}],
  ],
  // «Метёт сверху вниз… Пыль сверху чище. Но это та же пыль»; дождь — «не метёт: сидит у блюдца, ждёт, пока наберётся» (weave/NPC_LIFE_2026-12-11.md)
  folk_sweeper: [
    ['ждёт у блюдца', c => c.rain, { o: { sit: 1, act: 'idle', tool: null, nod: -0.4 } }],
    ['метёт против ветра', c => c.windy, { speed: 1.8 }],
    ['сидит на ступени', c => c.night, { o: { sit: 1, act: 'idle', tool: null } }],
    ['метёт', calm, { look: true }],
  ],
  // «Перекладывает лист клёна из стопки „поступившие“ в стопку „зачтено“» — головы не поднимает
  folk_examiner: [
    ['придерживает стопку', c => c.windy, { o: { act: 'press' } }],
    ['перекладывает листы', calm, {}],
  ],
  // «Церемония спуска флагов… Граница на ночь закрывается. Чай — нет»
  folk_border: [
    ['держит фалы', c => c.storm, { still: true, o: { act: 'hold', hold: true } }],
    ['чай на черте', c => c.night, { still: true, o: { sit: 1, act: 'idle', tool: 'cup' } }],
    ['спускает флаги', c => c.eve, { ceremony: true }],
    ['на посту', calm, { still: true, look: true }],
  ],
  // «Чинит ровно одну трубку за ночь, и ровно одна другая гаснет»
  folk_neon: [
    ['держится за трос', c => c.storm, { o: { act: 'hold', tool: null, hold: true } }],
    ['чинит трубку', c => c.night, {}],
    ['спит в люльке', calm, { o: { sit: 1, act: 'idle', tool: null, nod: -0.55 } }],
  ],
};

// житель сейчас: Q — его место и крой из игры на этом шаге ({ x, up, o }), G0 — то же на шаге ноль (стоячая поза:
// у пограничника и смотрительницы сада игра водит фигуру сама), c — условия, mem — память.
// Возвращает { key, x, z, up, o, look } — куда встать (в осях его вещи), крой с правкой, смотреть ли на странника
export const CEREMONY = 3370;                            // спуск флагов — 0,6 сумерек игры: 56 секунд
export function folkLife(id, Q, G0, c, mem) {
  const rules = FOLK_LIFE[id];
  if (!rules) return { key: '', x: Q.x, z: 0, up: Q.up, o: Q.o, look: false };
  const key = pick(rules, c, mem), P = rules.find(r => r[0] === key)[2] || {}, B = P.still || P.ceremony ? G0 : Q, o = { ...B.o, ...(P.o || {}) };
  let x = B.x + (P.dx || 0), z = P.dz || 0;
  if (P.walk) { const a = c.tk * P.walk[2]; x += Math.cos(a) * P.walk[0]; z += Math.sin(a) * P.walk[1]; o.dir = -Math.sin(a) > 0 ? 1 : -1; }
  if (P.pace) { const a = c.tk * P.pace[1]; x += Math.sin(a) * P.pace[0]; o.dir = Math.cos(a) > 0 ? 1 : -1; if (!o.act || o.act === 'idle') o.act = 'march'; }
  if (P.ceremony) {
    // как в игре (world/folkResidents.js): марширует вдоль черты, на поворотах отдаёт честь; спустил — стоит, потом заново
    const k = (((c.tk - mem.since) % (CEREMONY * 1.25)) + CEREMONY * 1.25) % (CEREMONY * 1.25) / CEREMONY * 0.6;
    if (k < 0.6) { x += 6 + Math.sin(k * Math.PI * 6) * 9; o.act = Math.sin(k * Math.PI * 12) > 0.7 ? 'salute' : 'march'; o.dir = Math.cos(k * Math.PI * 6) < 0 ? -1 : 1; }
  }
  return { key, x, z, up: P.up !== undefined ? P.up : B.up, o, look: !!P.look && c.near, speed: P.speed || 1 };
}
// плавно к месту: шаг в шаг не быстрее speed (точек за шаг мира); первый кадр и скачок шага — сразу на месте.
// mem.pos — где фигура сейчас, mem.go — идёт ли (и в какую сторону по x)
export function easeTo(mem, T, tk, speed = 0.2) {
  const d = mem.tkE === undefined || tk < mem.tkE || tk - mem.tkE > 120 ? null : tk - mem.tkE; mem.tkE = tk;
  if (!mem.pos || d === null) { mem.pos = T.slice(); mem.go = 0; return mem.pos; }
  const dx = T[0] - mem.pos[0], dy = T[1] - mem.pos[1], dz = T[2] - mem.pos[2], L = Math.hypot(dx, dy, dz), s = speed * d;
  mem.go = L > Math.max(0.6, s * 1.5) ? (Math.abs(dx) > 0.3 ? Math.sign(dx) : 1) : 0;                     // догоняет своё место — идёт
  mem.pos = L <= s ? T.slice() : [mem.pos[0] + dx / L * s, mem.pos[1] + dy / L * s, mem.pos[2] + dz / L * s];
  return mem.pos;
}
// плавно к углу (поворот головы): не быстрее rate радиан за шаг
export function turnTo(mem, key, want, tk, rate = 0.02) {
  const k0 = key + 'Tk', d = mem[k0] === undefined || tk < mem[k0] || tk - mem[k0] > 120 ? null : tk - mem[k0]; mem[k0] = tk;
  mem[key] = d === null || mem[key] === undefined ? want : mem[key] + Math.max(-rate * d, Math.min(rate * d, want - mem[key]));
  return mem[key];
}
// работа быстрее обычного (ветер заметает борозды — начинает заново): прибавка к счёту рук копится, без скачка
export function workPhase(mem, speed, tk) {
  const d = mem.tkW === undefined || tk < mem.tkW || tk - mem.tkW > 120 ? 0 : tk - mem.tkW; mem.tkW = tk;
  mem.work = (mem.work || 0) + (speed - 1) * d;
  return mem.work / 97;
}

// ── W: свой ритм, от странника не зависит (слова автора 11.12: «в моменте, когда мы отходим, шут не должен
// останавливаться и опускать голову»; «иногда он может балансировать нож на пальце»; «может подкинуть что-нибудь
// в костёр, сидит у него»). Круг — две с половиной минуты: каскад, нож на пальце, каскад, у огня, каскад.
// Ночью у огня сидит дольше. ph — сдвиг круга (у W у огня края — свой), чтобы двое не шли в ногу
export const W_CYCLE = 9000;
export function wMode(tk, night = false, ph = 0) {
  const b = (((tk / W_CYCLE + ph) % 1) + 1) % 1;
  if (b >= 0.14 && b < 0.21) return 'балансирует нож';
  if (night ? b >= 0.40 && b < 0.92 : b >= 0.55 && b < 0.85) return 'сидит у огня';
  return 'каскад';
}
// ── Sol: днём лицо идёт за солнцем; ночью маска опущена, лучи стоят ──
// face — поворот головы (к солнцу, не дальше 0,9), bow — наклон (ночью вниз, в зенит — вверх), spin — доля вращения лучей
// rise — взошёл (solrise.js), 0…1: ночью он больше не спит — ночь теперь его время, ветка поднята, лучи идут; за солнцем почти не поворачивается — солнце он сам;
// маска склонена над золой и днём, и ночью. Лучи идут медленнее: на вдох — ровно один
export function solLife(time, sunDir, rise = 0) {
  const L = solDay(time, sunDir); if (!(rise > 0)) return L;
  const to = (a, b) => a + (b - a) * rise;
  return { key: rise > 0.5 ? 'взошёл' : L.key, face: L.face * to(1, 0.35), bow: to(L.bow, 0.26), spin: to(L.spin, 0.5843), arm: L.arm * (1 - Math.min(1, rise * 1.6)) };
}
function solDay(time, sunDir) {
  if (time === 'ночь' || !sunDir) return { key: 'спит стоя', face: 0, bow: 0.32, spin: 0, arm: 1 };
  const face = Math.max(-0.9, Math.min(0.9, Math.atan2(sunDir[0], sunDir[2]))), up = Math.max(0, Math.min(1, sunDir[1]));
  return { key: 'идёт за солнцем', face: face * (1 - up * up), bow: -0.4 * up * up, spin: 1, arm: 0 };
}
// плавно к распорядку: голова идёт за солнцем не рывком, лучи копят свой поворот (ночью стоят, где встали)
export function solEase(mem, L, tk) {
  const d = mem.tkS === undefined || tk < mem.tkS || tk - mem.tkS > 120 ? null : tk - mem.tkS; mem.tkS = tk;
  if (d === null || mem.face === undefined) { mem.face = L.face; mem.bow = L.bow; mem.arm = L.arm; mem.spin = L.spin; if (mem.rot === undefined || d === null) mem.rot = tk * 0.0008 * L.spin; }
  else {
    const go = (a, b, r) => a + Math.max(-r * d, Math.min(r * d, b - a));
    mem.face = go(mem.face, L.face, 0.008); mem.bow = go(mem.bow, L.bow, 0.005); mem.arm = go(mem.arm, L.arm, 0.006); mem.spin = go(mem.spin, L.spin, 0.004);
    mem.rot += 0.0008 * mem.spin * d;
  }
  return { key: L.key, face: mem.face, bow: mem.bow, arm: mem.arm, rot: mem.rot };
}
// ── Бес: ветер рвёт дым — в бурю не собирается ──
export const demonWind = wind => 1 - Math.max(0, Math.min(1, (wind - 0.45) / 0.35));
