// ═══════════════════════════════════════
// КАКОЙ ЗВУК У КАКОГО ДЕЛА — таблица на все дела у мест (deeds.js deedOf). Звук берётся из сцены самого дела (src/world/useActions.js): что в ней
// стукнуло, полилось, зашуршало, — и в том порядке, как там сказано. Чего в сцене нет, того не звучит: такому делу — тихий щелчок вещи под рукой.
// Числа сцены верны и на слух: ступеней в подвал «Вавилона» — тринадцать, в крипту — девять, и с пятой нет эха.
// Дело — всегда нажатие: контекст уже проснулся (oversound.js ready). Вещи лепит soundgrain.js; здесь — чем, когда и насколько громко.
// ═══════════════════════════════════════
import * as USND from './undersound.js';
import { grain, play, step, stamp, pen, quiet, reachOf } from './oversound.js';
import { knockOf, creakOf, SHEET, FEET } from './soundgrain.js';
import { croakAt } from './deedfx.js';
import { useTexts } from '../src/world/useActions.js';

const R = (a, b) => a + (b - a) * Math.random();
const NEAR = 1.5;                                                  // дело — под рукой: слышнее шага
// ── голоса материалов ── o: at — через сколько секунд, lv — вершина, rate — выше или ниже, pan — сторона, top — крышка, герц
const hit = (body, at, lv, o = {}) => play(grain('hit' + body + (o.soft || 1), knockOf(body, o.soft || 1), 4), { at, lv: NEAR * lv * R(0.85, 1.1), rate: (o.rate || 1) * R(0.97, 1.03), pan: o.pan || 0, top: o.top });
const rub = (body, at, sec, rates, lv, o = {}) => play(grain('rub' + body + rates + sec, creakOf(body, rates, sec, o.stick ?? 0.06), 3), { at, lv: NEAR * lv, rate: (o.rate || 1) * R(0.95, 1.05), pan: o.pan || 0, top: o.top });
const sheet = (kind, at, lv, o = {}) => play(grain('p' + kind, SHEET[kind], 6), { at, lv: NEAR * lv * R(0.85, 1.1), rate: (o.rate || 1) * R(0.93, 1.07), pan: o.pan || 0, top: o.top });
const foot = (mat, part, at, lv, o = {}) => play(grain(mat + part, FEET[mat][part]), { at, lv: NEAR * lv, rate: (o.rate || 1) * R(0.94, 1.06), pan: o.pan || 0, top: o.top });
// горсть шагов: n штук через every секунд; fade — во сколько раз тише каждый следующий, echo(k) — отвечают ли стены, low — куда к концу сходит крышка: уходит вниз или прочь
const walk = (mat, n, { at = 0.1, every = 0.5, fade = 0.9, echo = 0, low = 20000, side = 0 } = {}) => { for (let k = 0; k < n; k++) step(mat, 0, fade ** k, typeof echo === 'function' ? echo(k) : echo, { at: at + (k + R(0, 0.09)) * every, top: low < 20000 ? 9000 * (low / 9000) ** (k / Math.max(1, n - 1)) : 20000, side: typeof side === 'function' ? side(k) : side }); return at + n * every; };
// то, что лепится под одно дело; каждому — своё имя, варианты — в запас
const G = {
  // струя в чашку: чем полнее, тем выше
  pour: [1.5, b => b.drops(1, 120, u => 380 + 520 * u, u => 1300 + 1500 * u, 1.36).hiss(0.14, 1100, 5200, 1.36, 0, 0.05, 0.4, 60)],
  // вода у берега: накатила и ушла
  lap: [1.1, b => b.hiss(0.8, u => 210 + 160 * Math.sin(Math.PI * u), u => 900 + 900 * Math.sin(Math.PI * u), 0.95, 0, 0.42, 1.5, 24).drops(0.7, 9, 330, 1200, 0.7, 0.2)],
  // вода бежит глубоко внизу
  stream: [2.2, b => b.drops(1, 110, 260, 900, 2).hiss(0.4, 180, 900, 2.1, 0, 0.25, 0.8, 30)],
  drip: [0.3, b => b.drops(1, 2, 620, 1100, 0.09, 0.005)],
  cloth: [0.6, b => b.hiss(1, 260, 2600, 0.48, 0, 0.35, 1.3, 46).grit(0.25, 10, 700, 2600, 0.7, 0.4)],
  // ткань на ветру: хлопнула и обвисла
  flap: [0.5, b => b.hit(0.6, [[84, 1, 0.034], [168, 0.6, 0.02]], 11, 0.03).hiss(1, 170, 1300, 0.3, 0, 0.22, 1.6, 55)],
  dig: [0.55, b => b.hiss(1, 380, 2700, 0.4, 0, 0.4, 1.1, 70).grit(0.55, 150, 850, 5200, 0.3, 0.38)],
  spray: [1.3, b => b.hiss(1, 2900, 9000, 1.15, 0, 0.05, 0.35, 900).grit(0.35, 60, 1700, 4200, 0.6, 1.1)],
  can: [0.16, b => b.hit(1, [[1340, 0.7, 0.03], [2620, 0.9, 0.024], [3910, 0.6, 0.016], [5700, 0.3, 0.01]], 0.3).hit(0.5, [[330, 1, 0.012]], 1)],
  // лист в плёнке: упругий, гудит, когда его гнут
  lam: [0.5, b => b.rub(1, [[380, 1, 0.016], [860, 0.8, 0.011], [1980, 0.5, 0.006], [3600, 0.25, 0.003]], u => 36 - 18 * u, 0.36, 0, u => (1 - u) ** 1.4, 0).hiss(0.12, 1400, 6000, 0.2)],
  match: [0.9, b => b.grit(1, 130, 2300, 7600, 0.25, 0.15).hiss(0.5, 2200, 8600, 0.16, 0, 0.3, 0.8, 420).hiss(0.75, u => 260 + 200 * u, u => 5200 - 4100 * u, 0.62, 0.14, 0.1, 1.7, 38).hit(0.4, [[118, 1, 0.03]], 9, 0.15)],
  // пламя: осело и выпрямилось — весы под гирей
  sink: [1.9, b => b.hiss(1, 70, u => 210 + 420 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2, 1.75, 0, 0.42, 1.5, 15)],
  broom: [0.42, b => b.hiss(1, 1200, 6200, 0.33, 0, 0.32, 1.2, 150).grit(0.4, 70, 1800, 6200, 0.3, 0.3)],
  tack: [0.12, b => b.grit(1, 16, 900, 3600, 0.6, 0.06, 0, u => u ** 1.6).hit(0.4, [[260, 1, 0.012]], 4, 0.055)],
  seal: [0.24, b => b.hit(1, [[128, 1, 0.03], [286, 0.6, 0.018]], 6, 0.02).hiss(0.5, 260, 2100, 0.09, 0.01, 0.15, 1.8)],
  grind: [1.25, b => b.rub(1, [[136, 1, 0.03], [318, 0.8, 0.022], [705, 0.6, 0.014], [1490, 0.35, 0.008]], u => 90 + 50 * Math.sin(u * 7), 1.05, 0, u => Math.sin(Math.PI * u) ** 0.4, 0.02).hiss(0.22, 260, 2300, 1.05, 0, 0.3, 0.6, 90)],
  draught: [1.6, b => b.hiss(1, u => 160 + 260 * Math.sin(Math.PI * u), u => 620 + 900 * Math.sin(Math.PI * u), 1.5, 0, 0.5, 1.2, 9)],
  steam: [1.3, b => b.hiss(1, 900, 5200, 1.2, 0, 0.25, 1.3, 60)],
  fibre: [1.1, b => b.grit(1, 34, 1900, 4300, 0.45, 1, 0.03, u => 0.5 - 0.5 * Math.cos(Math.PI * u))],
  crumb: [0.3, b => b.grit(1, 26, 450, 1900, 1.2, 0.2).hit(0.4, [[150, 1, 0.02]], 5)],
  tick: [0.05, b => b.hit(1, [[1260, 1, 0.004], [2700, 0.5, 0.0025]], 0.4)],
  puff: [0.3, b => b.hiss(1, 300, 4800, 0.13, 0, 0.04, 2.6).hit(0.6, [[142, 1, 0.022]], 6)],
  // по перфорации: зуб за зубом, слева направо, и бумага за ними
  rip: [0.5, b => { for (let i = 0; i < 13; i++) b.grit(0.55 + 0.45 * b.R(0, 1), 5, 1700, 6200, 0.35, 0.012, 0.02 + 0.39 * (i / 12) ** 0.85); b.hiss(0.5, 1300, 6400, 0.42, 0.01, 0.7, 0.6, 260); }],
  whisper: [0.22, b => b.hiss(1, b.R(900, 1700), b.R(2600, 5200), b.R(0.09, 0.17), 0, 0.3, 1.2, 120)],
};
const own = (name, at, lv, o = {}) => play(grain('g' + name, G[name], o.kinds || 3), { at, lv: NEAR * lv * R(0.88, 1.08), rate: (o.rate || 1) * R(0.96, 1.04), pan: o.pan || 0, top: o.top });
// гул подстанции, радио без станции: узкая полоса шума, а не ровный тон
const hum = (f, q, at, len, lv) => USND.burst('bandpass', f, q, [[len * 0.25, lv], [len * 0.7, lv * 0.85], [len, 0]], at, USND.stage());
// нечему звучать — вещь под рукой тихо щёлкнула
const touch = (body = 'plank') => hit(body, 0.02, 0.05);

export const DEED_SOUND = {
  // ── звучали и раньше ──
  lake_stone: () => USND.plop(),                                   // камень — в воду
  fountain_coin: () => USND.coin(),                                // монета звякает о сухое дно, крутится, ложится
  powerline_touch: () => USND.pips(),                              // шесть сигналов точного времени, телеграмма без подробностей
  raven_feed: () => USND.croak(1, croakAt()),                      // клюёт воздух пять раз, потом «говорит»
  cross_push: () => USND.thud(),                                   // не шатается
  pipeline_valve: () => USND.strain(),                             // не крутится — приржавело
  train_brake: () => USND.switchClick(),                           // под полом щёлкает стрелка
  basement_door: () => { USND.knocks(1, 0.3); USND.knocks(2, 1.4); },   // «Ты стучишь один раз. Потом два»
  door_knock: () => USND.knocks(3, 0.2),
  dice_roll: () => USND.dice(),
  // ── городок ──
  campfire_throw: () => { foot('ash', 1, 0.22, 0.08); own('sink', 0.12, 0.17, { rate: 1.2 }); },                                             // «Огонь берёт, не треснув. Пламя оседает, как весы под гирей, и выпрямляется»: треска нет
  archive: () => touch('plank'),                                                                                         // стеллажи до потолка; никто ничего не трогает
  tent_tea: () => { hit('cup', 0.1, 0.03, { soft: 2 }); own('pour', 0.6, 0.06); hit('cup', 2.35, 0.035); },                 // протянул чашку, налил, поставил
  graffiti_tag: () => { let at = 0.1; for (const g of [0.1, 0.13, 0.1, 0.27, 0.11, 0.1, 0.14]) { own('can', at, 0.075, { kinds: 4, pan: R(-0.15, 0.15), rate: R(0.94, 1.06) }); at += g; } own('spray', at + 0.25, 0.05); },   // шарик стучит; из сопла — мох, тонкой струёй
  ruins_apt42: () => { const t = walk('stone', 7, { every: 0.42, fade: 0.95, echo: 1 }); rub('hinge', t + 0.2, 0.7, [38, 70, 44], 0.055, { rate: 0.9 }); },   // третий этаж — и дверь, что приоткрыта
  watchtower_binoc: () => { for (let k = 0; k < 6; k++) hit('iron', 0.1 + k * 0.36, 0.05 * 0.93 ** k, { soft: 3, rate: 1.25 + 0.03 * k, pan: k % 2 ? 0.12 : -0.12 }); hit('bakelite', 2.6, 0.04); },   // железные перекладины, наверху — бинокль
  events: () => { for (const [at, lv, r] of [[0.1, 0.05, 0.86], [0.72, 0.044, 0.78], [1.4, 0.036, 0.7]]) sheet('rip', at, lv, { rate: r, top: 5200 }); },      // отогнул угол: афиша, под ней другая, под другой третья — всё суше
  riverbed_dig: () => { for (const [k, top] of [6500, 3400, 1800].entries()) own('dig', 0.1 + k * 0.58, 0.06, { top }); for (const at of [2.0, 2.16, 2.55]) hit('shell', at, 0.05, { rate: R(0.85, 1.15), pan: R(-0.2, 0.2) }); },   // второй слой темнее, третий почти чёрный; под третьим — ракушки
  crater_coin: () => { rub('cup', 0.25, 0.11, [330, 520, 420], 0.028); rub('cup', 0.95, 0.15, [300, 560, 380], 0.036); for (const at of [1.75, 1.95, 2.2]) sheet('pen', at, 0.034, { rate: 1.45 }); },   // палец соскальзывает; ноготь по краю — стекло
  office_files: () => { for (const [at, r] of [[0.1, 0.94], [0.62, 1.06], [1.12, 0.9]]) sheet('turn', at, 0.06, { rate: r }); hit('door', 1.75, 0.045, { soft: 3, rate: 1.4 }); },           // листает подшивку; закрыл
  radio_tune: () => { hit('bakelite', 0.08, 0.045, { rate: 1.4 }); hum(1500, 0.9, 0.3, 2.9, 0.022); for (let at = 0.5, g = 0.1; at < 2.2; at += g, g *= 1.1) own('tick', at, 0.02, { rate: R(0.95, 1.05) }); hit('bakelite', 2.75, 0.06, { rate: 1.15 }); hit('stone', 2.76, 0.03, { soft: 2 }); },   // лента едет сама; радио играет — слышно, что оно есть
  theater_stage: () => { walk('stone', 3, { every: 0.6, fade: 1, echo: 1 }); rub('tin', 2.2, 0.32, [26, 40, 30], 0.04, { rate: 1.2 }); rub('tin', 3.4, 0.3, [36, 28, 20], 0.034); hit('tin', 3.8, 0.035); },   // на сцену; фонарь подняли — опустили
  moss_commune: () => { own('cloth', 0.08, 0.035, { top: 2600 }); foot('moss', 1, 0.7, 0.07); own('fibre', 1.3, 0.024); },                  // колено, ладонь; мох снимает пробу
  greenpit: () => { hit('plank', 0.25, 0.04, { rate: 1.9 }); step('stone', 0, 0.6, 0, { at: 0.75 }); rub('stone', 1.7, 0.17, [130, 170, 90], 0.05, { top: 2400 }); own('crumb', 2.15, 0.06, { top: 650 }); },   // сухарь на край; отошёл на шаг; утащили
  nocturnal_thread: () => { const t = USND.ctx.currentTime, s = hit('string', 0.12, 0.05), r = s.playbackRate, v = r.value; r.setValueAtTime(v, t + 0.5); r.linearRampToValueAtTime(v * 1.045, t + 1.4); r.setValueAtTime(v * 1.045, t + 1.55); r.linearRampToValueAtTime(v * 1.006, t + 1.75); },   // тянешь — тон ползёт; отпустил — вернулся почти: одна звезда остаётся смещённой
  links: () => quiet('rustle', 0.9, 0.2),                                                                                 // жестяная табличка на последнем столбе
  bus_instr: () => { own('cloth', 0.08, 0.035, { top: 4000 }); own('lam', 0.55, 0.06); own('lam', 1.25, 0.035, { rate: 1.1 }); },             // из-под сиденья; ламинат толстый
  overpass_rope: () => { walk('ground', 5, { at: 0.5, every: 0.54, fade: 0.74 }); },                                     // «Обходишь опору и идёшь дальше». Верёвка молчит
  billboard_tear: () => { sheet('rip', 0.08, 0.06, { rate: 1.15 }); sheet('turn', 0.55, 0.045, { rate: 1.12 }); },               // сорвал с гвоздя; бумага тонкая
  banner_fine: () => { own('flap', 0.1, 0.06); own('flap', 0.95, 0.04, { rate: 0.9 }); own('tack', 1.75, 0.045); },              // полотно над головой; краска ещё липкая
  pizzeria_enter: () => { own('cloth', 0.05, 0.05); for (const at of [0.55, 0.63, 0.78]) hit('chain', at, 0.03, { rate: R(0.9, 1.2) }); rub('hinge', 1.15, 0.5, [30, 46, 28], 0.05, { rate: 0.8 }); hit('door', 1.75, 0.09); walk('wood', 13, { at: 2.2, every: 0.31, fade: 0.93, low: 900 }); },   // коврик, ключ, люк — и тринадцать ступеней
  church_candle: () => { walk('stone', 9, { every: 0.56, fade: 0.93, low: 1500, echo: k => (k < 2 ? 1 : k < 4 ? 0.5 : 0) }); hit('door', 5.35, 0.07, { soft: 2 }); },   // девять: на третьей тише, с пятой нет эха, на девятой — дверь
  crypt_descend: () => { const t = walk('stone', 9, { every: 0.36, fade: 0.95, low: 2200, echo: 1 }); foot('ice', 0, t + 0.3, 0.05, { top: 4200 }); foot('ice', 1, t + 0.75, 0.03, { rate: 1.2, top: 4200 }); },   // девятый ярус; лёд в ларях
  captcha_check: () => { sheet('pen', 0.06, 0.05, { rate: 1.2 }); sheet('pen', 0.2, 0.055); own('tick', 0.62, 0.045, { rate: 0.8 }); },     // галочка; отметка принята
  burrow_down: () => { walk('moss', 3, { every: 0.6, fade: 0.5, low: 500 }); },                                          // мох глушит шаги начисто
  nilometer_down: () => { walk('stone', 9, { every: 0.47, fade: 0.93, low: 1500, echo: 1, side: k => 0.6 * Math.sin(k * 0.95) }); own('drip', 2.6, 0.05, { pan: -0.4 }); own('drip', 4.4, 0.035, { pan: 0.3, rate: 0.85 }); },   // по кругу вниз; внизу вода
  colonnade_door: () => { walk('stone', 7, { every: 0.52, fade: 0.85, low: 1600, echo: k => 0.3 + 0.1 * k }); },                 // вглубь, мимо прилавков
  gas_grate_down: () => { rub('iron', 0.08, 0.34, [28, 44, 30], 0.055); hit('iron', 0.52, 0.085); hit('iron', 0.68, 0.03, { rate: 1.25 }); own('steam', 0.9, 0.02, { top: 3000 }); },   // поддел решётку; снизу пар
  factory_hatch_down: () => { own('grind', 0.06, 0.09); hit('iron', 1.18, 0.12, { rate: 0.72, soft: 2 }); own('stream', 1.5, 0.04, { top: 900 }); },    // чугунная крышка; внизу бежит вода
  cellar_door: () => { walk('stone', 6, { every: 0.5, fade: 0.9, low: 1800, echo: 0.8 }); hit('glass', 2.35, 0.022, { soft: 2, pan: 0.35 }); },         // банки на полке; не открываешь
  carriage_back: () => { walk('wood', 6, { every: 0.44, fade: 0.97 }); hit('latch', 2.95, 0.04, { rate: 0.8 }); },            // насквозь через вагон; дверь — без скрипа: один язычок
  carriage_back_locked: () => { walk('wood', 6, { every: 0.44, fade: 0.97 }); hit('latch', 2.95, 0.045, { rate: 0.8 }); hit('door', 3.0, 0.08); hit('door', 3.3, 0.06); },   // не поддаётся
  metro_sealed: () => USND.tape(),                                 // пролезаешь под лентой: старая бумага
  cathedral_crypt: () => { walk('stone', 7, { every: 0.5, fade: 0.9, low: 1500, echo: 0.8 }); hit('glass', 1.9, 0.016, { soft: 3, rate: 0.7, pan: -0.4 }); hit('door', 3.8, 0.06, { soft: 2 }); },   // мимо стеллажа, вторая дверь
  stave_altar: () => { rub('hinge', 0.08, 0.6, [34, 52, 30], 0.05, { rate: 0.8 }); own('draught', 0.5, 0.03, { top: 1500 }); walk('wood', 4, { at: 1.4, every: 0.5, fade: 0.8, low: 1300 }); },   // дверца чёрная от смолы; из щели тянет
  freezer_down: () => { own('seal', 0.06, 0.09); hit('tin', 0.95, 0.05, { soft: 3, rate: 0.6 }); hum(100, 20, 1.2, 2.6, 0.5); hum(200, 26, 1.2, 2.6, 0.16); own('draught', 1.2, 0.02, { top: 1300 }); },   // крышка, второе дно; гудит, как подстанция, только тише
  sazan_down: () => { rub('iron', 0.06, 0.8, [16, 25, 12], 0.07, { rate: 0.75 }); own('lap', 1.2, 0.04, { top: 1500, pan: -0.3 }); own('lap', 2.5, 0.03, { top: 1200, pan: 0.3, rate: 0.9 }); },   // створка приржавела; вода стоит в тоннеле
  // ── жители ──
  folk_scales: () => { let at = 0.08; for (const [g, lv, p] of [[0.42, 0.045, -0.2], [0.34, 0.03, 0.2], [0.25, 0.02, -0.2], [0.17, 0.012, 0.2], [0.4, 0.008, -0.2]]) { hit('iron', at, lv, { soft: 2, rate: 1.85, pan: p }); at += g; } sheet('lay', at, 0.045, { rate: 1.2 }); },   // качнулось и встало ровно; бирка
  folk_drum: () => { for (let at = 0.06, g = 0.055, k = 0; g < 0.24; at += g, g *= 1.11, k++) hit('plank', at, 0.05 * 0.96 ** k, { rate: R(0.94, 1.06) }); sheet('turn', 2.1, 0.045, { rate: 1.25 }); },   // крутнул — встал; снизу лента
  folk_confess: () => { pen(7, 0.08, 1); pen(2, 2.1, 0.55); sheet('turn', 2.8, 0.045, { rate: 1.25 }); stamp(3.35, 0.8); },   // скрипит, пока говоришь; доскрипывает; квитанция, печать
  folk_photo: () => { hit('latch', 0.3, 0.03); own('puff', 0.34, 0.06); rub('tin', 0.95, 0.75, [54, 60, 52], 0.022, { stick: 0 }); sheet('turn', 1.75, 0.045, { rate: 1.2 }); hit('tin', 2.15, 0.02, { soft: 2 }); },   // вспышка — тёплая; из щели — снимок
  folk_dish: () => { USND.speakerHiss(1.6); USND.speakerVoice(1.7); },                                                      // откашливается и читает сводку, без слов
  folk_lamplighter: s => { if (/^Лестница сложена/.test(s)) return touch('glass'); hit('plank', 0.1, 0.045, { rate: 0.8 }); rub('beam', 0.16, 0.26, [30, 46, 36], 0.045); hit('glass', 0.85, 0.02, { soft: 2, rate: 1.2 }); own('match', 1.35, 0.075); own('puff', 2.2, 0.035, { rate: 0.7, top: 1600 }); },   // ступень, дверца, единственная спичка; загорелся
  folk_ferryman: () => { hit('door', 0.06, 0.07, { soft: 4, rate: 1.15 }); sheet('turn', 0.3, 0.055, { rate: 0.76 }); sheet('turn', 0.95, 0.045, { rate: 0.82 }); },   // амбарная книга толстая
  folk_postwoman: () => { sheet('open', 0.06, 0.05, { rate: 1.05 }); pen(5, 0.8, 1); },                                     // конверт; расписываешься
  folk_weather: () => { sheet('turn', 0.06, 0.055); sheet('turn', 0.55, 0.045, { rate: 1.08 }); own('draught', 0.95, 0.045, { rate: 1.1 }); },   // журнал на вчерашнем числе: ветер — есть
  folk_kiln: s => { if (/^Щёлк/.test(s)) { hit('shell', 0.12, 0.09, { rate: 0.7 }); own('crumb', 0.14, 0.03); pen(1, 1.1, 0.9); return; } if (/сохнет/.test(s)) return touch('clay'); for (let k = 0, at = 0.1; k < 9; k++) { hit('clay', at, 0.045, { rate: R(1.1, 1.5), pan: -0.16 + 0.04 * k }); at += R(0.13, 0.24); } hit('clay', 2.3, 0.08, { soft: 2, rate: 0.75 }); },   // клинышками по сырой глине; в ряд. Треснула — щёлк, и вычеркнула
  folk_embankment: () => { for (const [k, p] of [-0.6, 0, 0.6].entries()) own('lap', 0.1 + k * 1.15, 0.05, { pan: p }); stamp(4.0, 0.8); },   // от бакена к бакену; штамп в справку
  folk_sweeper: () => { for (let k = 0; k < 6; k++) own('broom', 0.08 + k * 0.56, 0.05 * 0.92 ** k, { pan: k % 2 ? 0.22 : -0.22, kinds: 4 }); },   // один пролёт
  folk_examiner: s => { if (/печать/.test(s)) return stamp(0.5, 1); if (/^Лист на месте/.test(s)) return void sheet('lay', 0.05, 0.03); rub('beam', 0.06, 0.22, [34, 50, 40], 0.04); sheet('lay', 0.65, 0.05); },   // сел; лист. Досидел — печать
  folk_border: s => { if (/чашки/.test(s)) { hit('cup', 0.1, 0.035, { pan: -0.2 }); hit('cup', 0.42, 0.035, { pan: 0.2, rate: 1.06 }); hit('cup', 1.3, 0.022, { soft: 2 }); return; } own('flap', 0.08, 0.05, { pan: -0.3 }); own('flap', 0.7, 0.04, { pan: 0.3, rate: 1.1 }); for (const at of [0.4, 1.15, 1.42]) hit('chain', at, 0.016, { rate: 0.7, top: 2600, pan: 0.3 }); },   // флаги ещё подняты. Ночью — две чашки на черту
  folk_prompter: s => { for (const [at, r] of [[0.06, 1], [0.5, 1.1], [1.05, 0.92]]) sheet('turn', at, 0.06, { rate: r, top: 1700 }); if (!/^Из будки шёпотом/.test(s)) return; for (let k = 0, at = 1.7; k < 7; k++) { own('whisper', at, 0.03, { kinds: 6, top: 3800 }); at += R(0.13, 0.3); } },   // страницы шелестят внутри будки; своё слово — шёпотом
  // ── купон «Дейли-Портик» ── рвётся по перфорации; число в тимпане перекинулось
  lc_portik: () => { own('rip', 0.02, 0.07); hit('tin', 0.52, 0.02, { soft: 2, rate: 1.6 }); sheet('lay', 0.72, 0.03, { rate: 1.25 }); },
  // ── после четырёх ──
  phone_say: () => { hit('latch', 0.06, 0.04, { rate: 0.7 }); hit('bakelite', 0.1, 0.06); hit('bakelite', 2.2, 0.08, { rate: 0.9 }); hit('latch', 2.24, 0.04, { rate: 0.7 }); hit('glass', 2.25, 0.012, { rate: 0.85 }); },   // снял; гудка нет; положил, ничего не сказав
  bin_lock: () => { for (const [at, lv] of [[0.06, 1], [0.27, 0.8], [0.58, 1.1]]) { hit('chain', at, 0.05 * lv, { rate: 0.8 }); hit('iron', at + 0.015, 0.075 * lv, { rate: 0.75 }); } },   // дёргаешь; замок держит
};

// прежние (и лента с тарелкой) — из undersound.js: контекст они заводят сами
const OLD = new Set(['lake_stone', 'fountain_coin', 'powerline_touch', 'raven_feed', 'cross_push', 'pipeline_valve', 'train_brake', 'basement_door', 'door_knock', 'dice_roll', 'metro_sealed', 'folk_dish']);
// дело сделано: key — дело, said — что сказала сцена (у жителей она бывает разной: спичка одна, табличка сохнет или уже треснула). Отдаёт, сколько секунд это звучит:
// пока звучит, повтор того же дела поверх себя не ложится (main.js doDeed)
export function deedSound(key, said = '') { if (!OLD.has(key) && !USND.ready()) return 0; const f = DEED_SOUND[key]; return reachOf(() => { if (f) f(String(said || '')); else touch(); }); }
// ── уголёк в ладони (ember.js) ── рука вышла — ткань; пальцы раскрылись — в ладони треснуло, а впереди вдохнуло и хлопнуло пламя; сжались — пожар осел, как в
// приношении; встал сам — громче прежнего, и треск сквозь пальцы. ev — что случилось, pan — с какой стороны пожар
const COAL = {
  tick: [0.12, b => b.grit(1, 4, 2100, 6400, 0.12, 0.05)],
  rise: [1.9, b => b.hiss(1, 60, u => 240 + 1500 * Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2, 1.7, 0, 0.12, 1.7, 26).hit(0.5, [[52, 1, 0.12], [97, 0.5, 0.06]], 14, 0.03)],
};
const ember = (name, at, lv, o = {}) => play(grain('coal-' + name, COAL[name], o.kinds || 3), { at, lv: lv * R(0.88, 1.08), rate: (o.rate || 1) * R(0.96, 1.05), pan: o.pan || 0 });
export const COAL_SOUND = {
  out: pan => own('cloth', 0.05, 0.03, { pan }),
  away: pan => own('cloth', 0.1, 0.022, { pan, rate: 0.92 }),
  tick: pan => ember('tick', 0, 0.03, { kinds: 6, pan }),
  open: pan => { ember('tick', 0.05, 0.045, { kinds: 6, pan: 0.3 }); ember('rise', 0.12, 0.15, { pan }); },
  shut: pan => own('sink', 0.1, 0.13, { rate: 0.95, pan }),
  again: pan => { ember('rise', 0.04, 0.22, { pan, rate: 0.94 }); ember('tick', 0.4, 0.07, { kinds: 6, pan: 0.3 }); ember('tick', 0.52, 0.05, { kinds: 6, pan: 0.3 }); },
};
export function coalSound(ev, pan = 0) { if (COAL_SOUND[ev] && USND.ready()) COAL_SOUND[ev](pan); }
// спуск в изнанку — тоже дело со своей сценой: звучит она
export function downSound(scene) { deedSound(Object.keys(useTexts).find(k => useTexts[k] === scene), scene && scene.text); }
