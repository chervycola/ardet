// ═══════════════════════════════════════
// ДОМ ПРОБУЖДЕНИЯ — пол и мебель, ход из комнаты в сени, ботинки у порога,
// окно по времени суток, свет, дом снаружи в квартале, кадр без ошибок;
// следы в пыли (слово автора 12.12): старая цепочка, шаг, босой и обутый, память, падение.
// Run: node test/house.mjs
// ═══════════════════════════════════════
const noop = () => {};
globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener: noop, removeEventListener: noop };
const results = [];
async function test(name, fn) {
  try { await fn(); results.push({ name, status: 'pass' }); }
  catch (e) { results.push({ name, status: 'fail', msg: e.message, stack: e.stack }); }
}
function assert(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
function eq(a, b, m) { if (a !== b) throw new Error((m || 'eq') + `: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`); }
const grad = () => ({ addColorStop: noop });
function fakeCtx() {
  return { globalAlpha: 1, fillStyle: '#000', fillRect: noop, drawImage: noop, save: noop, restore: noop, translate: noop,
    clearRect: noop, beginPath: noop, fill: noop, createLinearGradient: grad, createRadialGradient: grad, measureText: () => ({ width: 10 }),
    setTransform: noop, fillText: noop, rect: noop, clip: noop, font: '', textBaseline: 'alphabetic', imageSmoothingEnabled: false };
}
const base = new URL('../src/', import.meta.url);
const imp = p => import(new URL(p, base));
const H = await imp('world/house.js');
const RH = await imp('render/house.js');
const { STREETS, inQuarter } = await imp('world/town.js');
const { locations } = await imp('world/locations.js');
const { oldY } = await imp('world/disc.js');

await test('дом: проснулся — на полу перед своей кроватью; вошёл — на пороге', () => {
  assert(H.walkable(H.WAKE.x, H.WAKE.y), 'место пробуждения — на полу');
  assert(H.WAKE.y > H.BED.y1 && H.WAKE.x > H.BED.x0 && H.WAKE.x < H.BED.x1, 'перед своей кроватью');
  assert(H.walkable(H.ENTRY.x, H.ENTRY.y), 'порог — на полу');
  assert(H.ENTRY.x > H.DOOR.x0 && H.ENTRY.x < H.DOOR.x1, 'у двери');
});
await test('дом: сквозь мебель и стены не пройти; в проём между комнатами — да', () => {
  for (const B of [H.BED, H.BED2, H.STOOL, H.STOVE]) assert(!H.walkable((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2), 'мебель');
  assert(!H.walkable(H.ROOM.x1 + 3, H.PART.g0 - 10), 'перегородка над проёмом');
  assert(H.walkable((H.PART.x0 + H.PART.x1) / 2, (H.PART.g0 + H.PART.g1) / 2), 'проём');
  assert(!H.walkable(100, H.ROOM.y0 - 6), 'стена');
  assert(!H.walkable(100, H.FRONT.y1 + 2), 'за передней стеной — улица');
  const p = { x: H.WAKE.x - 6, y: H.WAKE.y - 23 };
  for (let i = 0; i < 200; i++) H.houseMove(p, 0, -1);           // вверх — в свою кровать
  assert(H.walkable(p.x + 6, p.y + 23) && p.y + 23 > H.BED.y1, 'упёрся в кровать');
});
await test('дом: путь из комнаты в сени — через проём; в той же комнате — прямо', () => {
  const r1 = H.houseRoute(H.WAKE.x, H.WAKE.y, H.ENTRY.x, H.ENTRY.y);
  eq(r1.length, 3, 'через проём');
  assert(r1.every(q => H.walkable(q.x, q.y)), 'по полу');
  eq(H.houseRoute(H.WAKE.x, H.WAKE.y, 100, 90).length, 1, 'прямо');
  const w = H.houseRoute(H.WAKE.x, H.WAKE.y, 100, 5);             // ткнул в стену — к ближайшему полу
  assert(w.length === 1 && H.walkable(w[0].x, w[0].y), 'ближайший пол');
});
await test('дом: проснулся — сидя, ботинки у порога; вышел — обулся; вошёл снова — ботинок нет', () => {
  H.house.wake();
  assert(H.house.active && H.house.seated && H.house.boots);
  assert(H.houseThings().some(th => th.id === 'h_boots'));
  H.house.leave();
  assert(!H.house.active && !H.house.boots);
  H.house.enter();
  assert(H.house.active && !H.house.seated && !H.houseThings().some(th => th.id === 'h_boots'), 'обут');
  H.house.leave();
});
await test('дом: вещи — канон в осмотре; окно по суткам; дверь выводит', () => {
  const by = id => H.THINGS.find(th => th.id === id);
  eq(by('h_bed2').look, 'Вторая кровать. Застелена и холодна.');
  assert(by('h_journal').look.includes('Пуст'), 'журнал пуст');
  assert(by('h_boots').look.includes('Стоптаны сильнее, чем помнишь'), 'ботинки');
  eq(by('h_door').useAction, 'house_exit');
  assert(H.houseThings(true).find(th => th.id === 'h_window').look.includes('луна'));
  assert(H.houseThings(false).find(th => th.id === 'h_window').look.includes('серый'));
  for (const th of H.THINGS) { assert(th.house, 'вещь дома'); assert(H.walkable(th.at[0], th.at[1]), 'к ' + th.id + ' можно подойти'); }
});
await test('дом: записку в доме не оставить — своя строка', async () => {
  const N = await imp('net/net.js');
  N._resetNet();
  globalThis.localStorage = { getItem: () => null, setItem: noop };
  await N.startNet({ kind: 'fake', uid: 'me', async start() { return true; }, on() {}, sendPos() {}, sendSay() {}, stop() {}, async notesIn() { return []; }, async addNote() { throw new Error('не должно'); }, async vote() { return {}; } });
  N.stepNet({ x: 50, y: 50, dir: 1, moving: false }, 'house');
  eq((await N.netLeaveNote('здесь')).error, 'house');
  N._resetNet();
});
await test('дом: свет — огонёк у сердца, окно и щель двери; тёплое одно', () => {
  const night = H.houseLights(50, 50, { sun: null, moon: 1 }), day = H.houseLights(50, 50, { sun: { elev: 0.5 }, moon: 0 });
  eq(night.length, 4); eq(day.length, 4);
  const warm = night.filter(L => L.color[0] > L.color[1] + 30);
  eq(warm.length, 1, 'одно тёплое пятно');
  assert(H.AMBIENT.night < H.AMBIENT.day, 'ночью темнее');
});
await test('дом снаружи: угол главной улицы квартала и улицы у церкви, фасадом на главную, в квартале', () => {
  const L = [];
  const h = H.buildHouse(L);
  eq(L.length, 2); eq(h.id, 'wake_house'); eq(h.useAction, 'house_enter');
  eq(L[1].id, 'house_mailbox', 'у дома — почтовый ящик (народ мира: извещение о неявке)');
  const church = STREETS.find(s => s[0] === 'road:q-church')[1], cx = church.reduce((s, p) => s + p[0], 0) / church.length;
  assert(h.x > cx && h.x - cx < 30, 'к востоку от улицы у церкви, рядом');
  const d = H.doorOutside();
  assert(Math.abs(d.y + 23 - oldY(3990)) < 30, 'дверь — к главной улице');   // главная улица квартала — у y 3990 прежнего поля
  assert(inQuarter(h.x + h.w / 2, h.y + h.h / 2), 'в квартале');
  for (const l of locations) if (l.id !== 'wake_house') assert(!(h.x < l.x + l.w && h.x + h.w > l.x && h.y < l.y + l.h && h.y + h.h > l.y), 'не налезает на ' + l.id);
  const m = L[1];
  for (const l of locations) if (l.id !== 'house_mailbox' && l.id !== 'wake_house') assert(!(m.x < l.x + l.w && m.x + m.w > l.x && m.y < l.y + l.h && m.y + m.h > l.y), 'ящик налезает на ' + l.id);
  m.drawSelf(fakeCtx(), m, 0);
  h.drawSelf(fakeCtx(), h, 0);
});
await test('дом: кадр ночью и днём, с ботинками и без — без ошибок; герой по глубине', () => {
  let drawn = 0;
  H.house.wake();
  RH.drawHouseWorld(fakeCtx(), { x: H.WAKE.x - 6, y: H.WAKE.y - 23 }, () => drawn++, { sun: null, moon: 1 });
  H.house.leave(); H.house.enter();
  RH.drawHouseWorld(fakeCtx(), { x: H.ENTRY.x - 6, y: H.ENTRY.y - 23 }, () => drawn++, { sun: { elev: 0.4 }, moon: 0 });
  H.house.leave();
  eq(drawn, 2, 'герой нарисован в каждом кадре');
});

// ── пробуждение в мире цифры (render/wakefx.js) ──
const WF = await imp('render/wakefx.js');
await test('пробуждение: двадцать четыре секунды, как муть и веки (слово автора 23.11: дольше); подгрузки — на открытии век (lidBlink 8, 28, 58, 84%)', async () => {
  eq(WF.LEN, 1440, '24 с по 60 шагов');
  eq(JSON.stringify(WF.OPEN), JSON.stringify([0.08, 0.28, 0.58, 0.84].map(k => Math.round(k * 1440))));
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('style.css', base), 'utf8'), main = readFileSync(new URL('main.js', base), 'utf8');
  assert(/WAKE_FULL = 24, WAKE_SHORT = 9/.test(main), 'сроки в main.js');
  assert(/#gw\.wake \{ animation: wakeblur 24s[^}]*wakesway 24s/.test(css) && /lidBlink 24s/.test(css) && /#gw\.wake\.short \{ animation: wakeblur 9s/.test(css), 'сроки в style.css');
});
await test('пробуждение: мир собирается блоками — крупно, мельче, до точки; строка развёртки идёт сверху вниз', () => {
  let last = 99;
  for (let a = 0; a < WF.BUILT; a += 5) {
    const D = WF.decodeAt(a);
    if (WF.OPEN.some(o => a >= o && a < o + 16)) continue;
    assert(D.b <= last, 'не крупнее прежнего: ' + a);
    assert(D.prev >= D.b && D.k >= 0 && D.k <= 1, 'ниже строки — крупнее');
    last = D.b;
  }
  eq(WF.decodeAt(0).b, 16); eq(WF.decodeAt(WF.BUILT + 10).b, 1); eq(WF.decodeAt(WF.LEN).b, 1, 'после — чисто');
  for (const o of WF.OPEN) { assert(WF.decodeAt(o + 1).b >= 2, 'веки открылись — подгрузка'); eq(WF.decodeAt(o + 20).b, o + 20 < WF.BUILT ? WF.decodeAt(o + 20).b : 1); }
  assert(WF.decodeAt(100).k > WF.decodeAt(85).k, 'строка движется вниз');
});
await test('пробуждение: дрожь всплесками целыми точками; рывки строк и код — в начале и на открытии век; «меньше движения» — без них', () => {
  let shaken = 0, still = 0;
  for (let a = 0; a < WF.LEN; a++) { const [x, y] = WF.tremorAt(a, 7); assert(Math.abs(x) <= 2 && Math.abs(y) <= 2 && Number.isInteger(x) && Number.isInteger(y)); if (x || y) shaken++; else still++; }
  assert(shaken > 80 && still > 480, 'всплесками: ' + shaken + '/' + still);
  assert(WF.slicesAt(30, 360, 7).length >= 1, 'в начале рвёт');
  eq(WF.slicesAt(640, 360, 7).length, 0, 'между — тихо');
  assert(WF.slicesAt(WF.OPEN[2] + 2, 360, 7).length >= 1, 'на открытии век — рвёт');
  const code = WF.codeAt(40, 640, 360, 7);
  assert(code.length >= 1 && code.every(c => /^[01]+$/.test(c.s) && c.x >= 0 && c.y >= 0 && c.y < 360), 'двоичный код в кадре');
  eq(WF.codeAt(640, 640, 360, 7).length, 0);
  for (const a of [10, 40, WF.OPEN[1] + 3]) { eq(WF.tremorAt(a, 7, true).join(), '0,0'); eq(WF.slicesAt(a, 360, 7, true).length, 0); eq(WF.codeAt(a, 640, 360, 7, true).length, 0);
    eq(WF.macroAt(a, 640, 360, 7, true).length, 0); eq(WF.dragAt(a, 640, 360, 7, true).length, 0); eq(WF.columnsAt(a, 640, 360, 7, true).length, 0); }
  let flips = 0, prev = '';
  for (let a = 0; a < 60; a++) { const k = JSON.stringify(WF.codeAt(a, 640, 360, 7)); if (k !== prev) flips++; prev = k; }
  assert(flips <= 9, 'код меняется не чаще раза в восемь кадров: ' + flips);
});
await test('сбой — двоичным кодом, без слов; до открытия глаз на экране ни строки; падение — с текстом, пробуждение — без текста, но со следами падения (слово автора 27.10, 28.10, 29.10)', async () => {
  const { readFileSync } = await import('node:fs');
  const TM = await imp('core/time.js');
  // в сбое пробуждения — только нули и единицы (слово автора 29.10: убрать надо было не код, а текст перед открытием глаз)
  const said0 = [];
  const c = fakeCtx(); c.fillText = c.strokeText = s => said0.push(String(s));
  WF.wakefx.start();
  for (let n = 0; n < WF.LEN; n++) { TM.tick(); if (n % 3 === 0) WF.wakePass(c, { width: 1280, height: 720 }, 2); }
  assert(said0.length > 0, 'двоичного кода в пробуждении нет');
  assert(said0.every(s => /^[01]+$/.test(s)), 'в сбое пробуждения — не только код: ' + said0.find(s => !/^[01]+$/.test(s)));
  const tg = readFileSync(new URL('ui/titleglitch.js', base), 'utf8');
  assert(/двоичный код/.test(tg) && /'0' : '1'/.test(tg), 'заглавная: двоичного кода нет');
  // до открытия глаз мир мутный и просвечивает — под холстом не должно лежать ни строки: окна лавок
  // скрыты, пока их не открыли (их текст проступал на пробуждении)
  const css = readFileSync(new URL('style.css', base), 'utf8');
  assert(/\.shop-overlay\s*\{[^}]*display:\s*none/.test(css) && /\.shop-overlay\.on\s*\{[^}]*display:\s*flex/.test(css), 'окна лавок не скрыты — их текст проступает до открытия глаз');
  // падение — с текстом: подпись у всех, проценты у льда, слова в окнах хлама
  const BR = await imp('world/brainrot.js');
  for (const kind of ['sand', 'ice', 'lake', 'junk', 'void']) {
    const said = [];
    const cf = fakeCtx(); cf.fillText = s => said.push(s);
    for (let f = 0; f <= 1; f += 0.05) BR._fallFrame(cf, kind, f);
    assert(said.includes('вы упали в брейнрот'), kind + ': без подписи');
    if (kind === 'ice') assert(said.some(s => /^\d%$/.test(s)), 'лёд: без процентов');
    if (kind === 'junk') assert(said.includes('ВЫ ВЫИГРАЛИ'), 'хлам: окна без слов');
  }
  // пробуждение после падения — без текста, но со следами: строка внизу уходит, трещины остаются
  const main = readFileSync(new URL('main.js', base), 'utf8');
  const rec = (main.match(/events\.on\('brainrot\.recover',[^\n]*/) || [''])[0];
  assert(/hideLore\(\)/.test(rec), 'на пробуждении строка падения не уходит');
  assert(!/crackedGlass\.clear/.test(rec), 'следы падения стёрты');
  assert(!/renderHouse[\s\S]{0,1500}drawBrainrot/.test(main.slice(main.indexOf('function renderHouse'), main.indexOf('function renderUnder'))), 'в доме рисуется оверлей падения');
});
await test('пробуждение: второе — та же сцена за девять секунд, мигание по настоящим кадрам; проснуться — за полсекунды', async () => {
  const TM = await imp('core/time.js');
  WF.wakefx.start(24 / 9);
  for (let i = 0; i < 90; i++) TM.tick();
  eq(WF.wakefx.frame(), 90); eq(Math.round(WF.wakefx.age()), 240, 'ход сцены в шагах полной');
  for (let i = 0; i < 450; i++) TM.tick();
  assert(!WF.wakefx.active(), 'девять секунд — и всё');
  // дрожь меняется не чаще раза в два кадра, рывки строк — раз в четыре, код — раз в восемь: как в полной
  let flips = 0, prev = '';
  for (let q = 0; q < 60; q++) { const k = WF.tremorAt(q * 2.5, 7, false, q).join(); if (k !== prev) flips++; prev = k; }
  assert(flips <= 31, 'дрожь — по кадрам, не по ходу сцены: ' + flips);
  flips = 0; prev = '';
  for (let q = 0; q < 40; q++) { const k = JSON.stringify(WF.codeAt(q * 2.5, 640, 360, 7, false, q)); if (k !== prev) flips++; prev = k; }
  assert(flips <= 6, 'код — не чаще раза в восемь кадров: ' + flips);
  flips = 0; prev = '';
  for (let q = 0; q < 40; q++) { const k = JSON.stringify(WF.slicesAt(q * 2.5, 360, 7, false, q)); if (k !== prev) flips++; prev = k; }
  assert(flips <= 11, 'рывки — не чаще раза в четыре кадра: ' + flips);
  WF.wakefx.start(24 / 9);
  for (let i = 0; i < 30; i++) TM.tick();
  WF.wakefx.skip();
  let n = 0;
  while (WF.wakefx.active() && n < 200) { TM.tick(); n++; }
  assert(n <= 31, 'проснулся за полсекунды: ' + n);
  eq(WF.decodeAt(WF.LEN - 30 * 24 / 9).b, 1, 'последние полсекунды — чистый кадр');
  for (const f of [WF.macroAt, WF.dragAt, WF.columnsAt]) eq(f(WF.LEN - 30 * 24 / 9, 640, 360, 7).length, 0, 'последние полсекунды — без сбоев');
  eq(WF.interlaceAt(WF.LEN - 30 * 24 / 9), 0);
});
await test('пробуждение: цифры больше — битые макроблоки, протяжки, черезстрочка, колонки кода; пока мир собирается и на открытии век; между — тихо', () => {
  const mb = WF.macroAt(60, 640, 360, 7);
  assert(mb.length >= 2 && mb.every(m => m.x % 8 === 0 && m.y % 8 === 0 && m.w >= 8 && m.w <= 24 && m.sx >= 0 && m.sx + m.w <= 640 && m.sy >= 0 && m.sy + m.h <= 360), 'макроблоки в кадре, по сетке 8');
  assert(WF.macroAt(WF.OPEN[2] + 5, 640, 360, 7).length >= 2, 'на открытии век — макроблоки');
  eq(WF.macroAt(WF.OPEN[2] + 60, 640, 360, 7).length, 0, 'между — тихо');
  assert(WF.dragAt(WF.OPEN[1] + 10, 640, 360, 7).length >= 1, 'на открытии век — протяжка');
  eq(WF.dragAt(WF.OPEN[2] + 60, 640, 360, 7).length, 0);
  assert(WF.interlaceAt(10) > 0.2 && WF.interlaceAt(WF.BUILT + 1) === 0 && WF.interlaceAt(WF.OPEN[3] + 2) > 0, 'черезстрочка сходит к сборке, на веках — снова');
  const cols = WF.columnsAt(200, 640, 360, 7);
  assert(cols.length >= 1 && cols.every(c => /^[01]+$/.test(c.s)), 'колонки — только нули и единицы');
  eq(WF.columnsAt(WF.BUILT + 1, 640, 360, 7).length, 0, 'собран — колонок нет');
  let flips = 0, prev = '';
  for (let a = 0; a < 60; a++) { const k = JSON.stringify(WF.macroAt(a, 640, 360, 7)); if (k !== prev) flips++; prev = k; }
  assert(flips <= 16, 'макроблоки держатся четыре кадра: ' + flips);
});
await test('пробуждение: проход без холста (проверки) — без ошибок', () => {
  WF.wakefx.start();
  WF.wakePass(fakeCtx(), null, 2);
  WF.wakePass(fakeCtx(), { width: 1280, height: 720 }, 2);
});

// ── следы в пыли (слово автора 12.12: «следы оставляй, переноси в игру»; разбор — weave/WAKE_ROOM_2026-12-12.md) ──
const walk = (x0, y0, x1, y1, shod, n = 200) => { let put = 0; for (let i = 0; i <= n; i++) if (H.dustStep(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, shod)) put++; return put; };
await test('следы: пока память пуста, в пыли лежит старая цепочка — от своей кровати через проём к порогу; ко второй кровати не подходит', () => {
  H._resetDust();
  const T = H.oldTrail(), D = H.DUST;
  eq(JSON.stringify(H.dust.prints), JSON.stringify(T), 'пыль до первого сохранения');
  assert(T.length >= 20 && T.length <= 40, 'следов в цепочке: ' + T.length);
  assert(Math.hypot(T[0][0] - H.WAKE.x, T[0][1] - H.WAKE.y) < 6, 'начало — у своей кровати');
  assert(Math.hypot(T[T.length - 1][0] - H.ENTRY.x, T[T.length - 1][1] - H.ENTRY.y) < 9, 'конец — у порога');
  T.forEach((q, i) => {
    assert(q.length === 6 && q.every(Number.isFinite), 'след ' + i + ' записан не так');
    assert(H.walkable(q[0], q[1]), 'след ' + i + ' — в стене или в мебели: ' + q[0] + ', ' + q[1]);
    eq(q[4], 0, 'след ' + i + ' обут'); eq(q[5], 1, 'след ' + i + ' не старый');
    if (i) { assert(q[3] !== T[i - 1][3], 'два следа одной ноги подряд на ' + i); const d = Math.hypot(q[0] - T[i - 1][0], q[1] - T[i - 1][1]); assert(d > D.STEP - 2.5 && d < D.STEP + 3.5, 'шаг в цепочке: ' + d.toFixed(1)); }
  });
  assert(T.some(q => q[0] > H.PART.x0 && q[0] < H.PART.x1 && q[1] > H.PART.g0 && q[1] < H.PART.g1), 'цепочка идёт не через проём');
  assert(!T.some(q => q[0] > H.BED2.x0 - 6 && q[0] < H.BED2.x1 + 6 && q[1] < H.BED2.y1 + 6), 'цепочка подходит ко второй кровати');
});
await test('следы: шаг кладёт след — левый за правым, носком по ходу; проснувшийся — босой, вошедший с улицы — обутый', () => {
  H._resetDust(); H.house.wake();
  const n0 = H.dust.prints.length;
  assert(H.dust.prints.every(q => q[5] === 1), 'в пустой памяти — не одна старая цепочка');
  eq(H.dustStep(H.WAKE.x, H.WAKE.y, !H.house.boots), false, 'первая точка — не шаг');
  const put = walk(H.WAKE.x, H.WAKE.y, H.WAKE.x + 30, H.WAKE.y + 40, !H.house.boots);
  eq(put, 50 / H.DUST.STEP, 'следов на пятидесяти точках пути');
  const fresh = H.dust.prints.slice(n0);
  assert(fresh.every((q, i) => q[4] === 0 && q[5] === 0 && (!i || q[3] !== fresh[i - 1][3])), 'свежие следы — не босые или одной ногой');
  assert(Math.abs(fresh[2][2] - Math.atan2(30, -40)) < 0.011, 'след смотрит не по ходу: ' + fresh[2][2]);
  for (const q of fresh) { const d = Math.abs((q[0] - H.WAKE.x) * 40 - (q[1] - H.WAKE.y) * 30) / 50; assert(Math.abs(d - H.DUST.HALF) < 0.2, 'след не сбоку от хода: ' + d.toFixed(2)); }
  // стоит — следов нет; перенос (вошёл с улицы) — не шаг
  eq(walk(100, 90, 100, 90, false), 0, 'стоя на месте');
  H.house.leave(); H.house.enter();
  eq(H.dustStep(H.ENTRY.x, H.ENTRY.y, !H.house.boots), false, 'вошёл — перенос, не шаг');
  const n1 = H.dust.prints.length;
  assert(walk(H.ENTRY.x, H.ENTRY.y, H.ENTRY.x - 20, H.ENTRY.y - 30, !H.house.boots) >= 6, 'вошедший следов не оставил');
  assert(H.dust.prints.slice(n1).every(q => q[4] === 1), 'вошёл с улицы — след не от ботинка');
  eq(H.dustStep(40, 100, true), false, 'скачок через дом — не шаг');
  // пыль помнит не больше меры
  for (let i = 0; i < 40; i++) walk(60, 100, 140, 100, false, 100);
  eq(H.dust.prints.length, H.DUST.MAX, 'пыль помнит больше меры');
  H.house.leave();
});
await test('следы: новое пробуждение их не трогает — лежат как легли (слово автора 12.12: старения не надо); после падения пыль помнит вдвое меньше — парами', () => {
  H._resetDust(); H.house.wake();
  walk(H.WAKE.x, H.WAKE.y, 120, 95, false);
  const before = H.dust.prints.map(q => q.slice()), n = before.length;
  assert(before.some(q => q[5] === 0), 'свежих следов нет');
  H.forgetDust();
  const half = H.dust.prints;
  eq(half.length, Math.ceil(n / 4) * 2 - (n % 4 === 1 ? 1 : 0), 'после падения следов');
  half.forEach((q, i) => eq(JSON.stringify(q), JSON.stringify(before[(i >> 1) * 4 + (i & 1)]), 'остался не тот след ' + i));
  for (let i = 0; i + 1 < half.length; i += 2) assert(half[i][3] !== half[i + 1][3], 'в оставшейся паре — одна нога');
  // новое пробуждение: ни один след не изменился — свежие остались свежими, старая цепочка — старой; перенос на кровать — не шаг
  const kept = JSON.stringify(H.dust.prints), ver = H.dust.ver;
  H.house.wake();
  eq(JSON.stringify(H.dust.prints), kept, 'пробуждение тронуло следы:'); eq(H.dust.ver, ver, 'пробуждение перерисовало пыль:');
  assert(H.dust.prints.some(q => q[5] === 0) && H.dust.prints.some(q => q[5] === 1), 'после пробуждения нет свежих следов или нет старой цепочки');
  eq(H.dustStep(H.WAKE.x, H.WAKE.y, false), false, 'после пробуждения первая точка — шаг');
  for (let i = 0; i < 12; i++) H.forgetDust();
  assert(H.dust.prints.length <= 2, 'пыль не забывает');
  H.house.leave();
});
await test('следы: сохранение помнит пыль; чужое и битое в неё не попадает; пустая пыль остаётся пустой', async () => {
  H._resetDust(); H.house.wake();
  walk(H.WAKE.x, H.WAKE.y, 100, 100, false);
  const saved = JSON.parse(JSON.stringify(H.saveDust())), was = JSON.stringify(H.dust.prints);
  H._resetDust(); H.loadDust(saved);
  eq(JSON.stringify(H.dust.prints), was, 'после загрузки');
  H.loadDust(null); H.loadDust({}); H.loadDust({ prints: 'x' });
  eq(JSON.stringify(H.dust.prints), was, 'битое сохранение стёрло пыль');
  H.loadDust({ prints: [[50, 70, 0.5, 1, 0, 0], [NaN, 1, 1, 1, 1, 1], [50, 70, 0.5], 'след', [-5, 70, 0, 0, 0, 0], [50, 999, 0, 0, 0, 0], [60.04, 80.06, 1.234, 7, 0, 3]] });
  eq(JSON.stringify(H.dust.prints), JSON.stringify([[50, 70, 0.5, 1, 0, 0], [60, 80.1, 1.23, 1, 0, 1]]), 'в пыль попало чужое');
  H.loadDust({ prints: Array.from({ length: 400 }, (_, i) => [50 + (i % 9), 70, 0, i & 1, 0, 0]) });
  eq(H.dust.prints.length, H.DUST.MAX, 'мера при загрузке');
  H.loadDust({ prints: [] });
  eq(H.dust.prints.length, 0, 'пустая пыль после загрузки не пуста');
  // в кадре игры: сохранение несёт пыль, загрузка её ставит, шаг в доме кладёт след, падение редит
  const { readFileSync } = await import('node:fs');
  const mn = readFileSync(new URL('main.js', base), 'utf8');
  assert(/if \(savedData\.dust\) loadDust\(savedData\.dust\);/.test(mn) && /\n  dust: saveDust\(\),\n/.test(mn), 'пыль не в сохранении');
  assert(/if \(house\.active\) \{ houseMove\(player, player\.vx, player\.vy\); dustStep\(player\.x \+ 6, player\.y \+ 23, !house\.boots\); \}/.test(mn), 'шаг в доме не кладёт след');
  assert(/events\.on\('brainrot\.freeze', forgetDust\);/.test(mn), 'падение пыль не трогает');
  H._resetDust();
});
await test('следы в кадре: стопа сверху — у босого палец, подушечка, свод, пятка; у обутого подошва и каблук порознь; старый — бледнее; у края — валик пыли', () => {
  const cells = q => RH.footCells(q).map(c => c.join(',')).sort().join(' ');
  // на север, правая нога, стоит на (50, 70): две точки в ширину — 49 и 50; носок вверх
  eq(cells([50, 70, 0, 0, 0, 0]), ['49,68', '49,69', '50,69', '50,70', '50,71'].sort().join(' '), 'босой правый на север');
  eq(cells([50, 70, 0, 1, 0, 0]), ['50,68', '49,69', '50,69', '49,70', '49,71'].sort().join(' '), 'босой левый — зеркалом');
  eq(cells([50, 70, 0, 0, 1, 0]), ['49,68', '50,68', '49,69', '50,69', '49,71', '50,71'].sort().join(' '), 'обутый: подошва, пусто, каблук');
  eq(RH.footCells([50, 70, 0, 0, 0, 1]).length, 4, 'старый босой — без пальца');
  // на восток: носок вправо; на юг: носок вниз
  assert(RH.footCells([50, 70, Math.PI / 2, 0, 0, 0]).some(c => c[0] === 51) && !RH.footCells([50, 70, Math.PI / 2, 0, 0, 0]).some(c => c[0] < 48), 'след на восток');
  assert(RH.footCells([50, 70, Math.PI, 0, 0, 0]).some(c => c[1] === 71) && RH.footCells([50, 70, Math.PI, 0, 0, 0]).every(c => c[1] >= 68), 'след на юг');
  for (let a = 0; a < 6.3; a += 0.3) for (const sh of [0, 1]) { const c = RH.footCells([50.3, 70.7, a, 1, sh, 0]); assert(c.length >= 4 && c.length <= 6 && c.every(q => Math.hypot(q[0] + 0.5 - 50.3, q[1] + 0.5 - 70.7) < 2.6), 'след расползся на ' + a.toFixed(1)); }
  // кадр: следы кладутся до света и вещей; старые — бледнее свежих
  H._resetDust(); H.house.wake();
  walk(H.WAKE.x, H.WAKE.y, 100, 100, false);
  const log = [], ctx = fakeCtx(); let alpha = 1;
  Object.defineProperty(ctx, 'globalAlpha', { get: () => alpha, set: v => { alpha = v; } });
  const rims = [];
  ctx.fillRect = (x, y, w, h) => { if (w !== 1 || h !== 1) return; if (ctx.fillStyle === '#15100c') log.push(alpha); else if (ctx.fillStyle === '#968a72' && alpha < 0.35) rims.push(alpha); };
  ctx.drawImage = () => { log.push('база'); };
  RH._bakeReset();
  RH.drawHouseWorld(ctx, { x: 100 - 6, y: 100 - 23 }, noop, { sun: null, moon: 1 });
  const old = log.filter(v => v === 0.78).length, fresh = log.filter(v => v === 0.92).length;
  assert(old >= H.oldTrail().length * 4 - 8 && fresh >= 40, 'следов в кадре: старых точек ' + old + ', свежих ' + fresh);
  // у следа — точка сдвинутой пыли: с наружного края, не на самом следе; у старого — бледнее
  assert(rims.filter(v => v === 0.3).length >= 8 && rims.filter(v => v === 0.14).length >= H.oldTrail().length - 4, 'валика пыли нет: ' + rims.length);
  for (const q of [[50, 70, 0, 0, 0, 0], [50, 70, 0, 1, 0, 0], [50.4, 70.2, 2.1, 1, 1, 0]]) { const [rx, ry] = RH.footRim(q); assert(!RH.footCells(q).some(c => c[0] === rx && c[1] === ry), 'валик лёг на след'); assert(Math.hypot(rx + 0.5 - q[0], ry + 0.5 - q[1]) < 2.4, 'валик далеко от следа'); }
  eq(RH.footRim([50, 70, 0, 0, 0, 0])[0], 51, 'у правой ноги валик — справа'); eq(RH.footRim([50, 70, 0, 1, 0, 0])[0], 48, 'у левой — слева');
  H.house.leave(); H._resetDust();
});

const passed = results.filter(r => r.status === 'pass').length;
for (const r of results) {
  if (r.status === 'pass') console.log('✓ ' + r.name);
  else console.log('✗ ' + r.name + '\n    ' + r.msg + '\n' + (r.stack || '').split('\n').slice(1, 4).join('\n'));
}
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
