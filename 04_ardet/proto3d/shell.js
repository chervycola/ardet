// ═══════════════════════════════════════
// ИГРА В ОБЪЁМЕ — ОБОЛОЧКА (слово автора 12.12: «теперь будем переходить полностью на 3д версию игры. сделай вариант
// с заглавной страницей, музыкой и тд, как в интерактивной версии»).
// Мир в объёме (main.js) — тот же, что у пробы. Оболочка ставит вокруг него то, что у игры уже есть, теми же модулями:
//   · заглавная — src/ui/title.js: картина автора, щит-афиша, FALL IN, сбой по бокам; мир собирается за ней;
//   · музыка — src/audio/ardet-tracks.js (страница подключает его до бандла): заставка — по жесту входа, трек кольца —
//     по месту, где собран мир (seam.js ringTrack), в доме эфир новых треков не начинает; ярлык ♫ — его же.
//     Шов между зонами (слово автора 17.12): эфир между станциями, играющий трек тянется, как плёнка; кольцо,
//     где странник впервые, открывает свой трек — он играет сразу или следом за играющим;
//   · связь с канцелярией — src/ui/liaison.js: строка Ё, записка с местом, открытой бумагой и кадром, ответ строкой,
//     «/к», «/где», присутствие; лист обновился под рукой — странник там же, без заглавной и пробуждения.
// Включается сборкой листа игры (build.js --ardet3d: window.ARDET_3D); в листе пробы оболочка спит.
// Чистые части (nearOf, lookKey, hereOf, seamSound, keepAwake) — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { initTitle, freshTitle } from '../src/ui/title.js';
import { initLiaison, liaisonOn, isLiaisonOpen } from '../src/ui/liaison.js';
import { ringTrack } from './seam.js';
import { initStageUi } from './stageui.js';              // сцена (?stage=1): вход с пульта, клавиши
import { initAutoUi } from './autoui.js';                // автобегалка (?auto=1): опись треков, строка, файлы в окно
import { unlock } from './undersound.js';               // звук мира — в том же жесте, что и эфир

export const gameOn = () => typeof window !== 'undefined' && !!window.ARDET_3D;
// строка ожидания под кнопкой — слова одни на оболочку и на ранний скрипт страницы (build.js EARLY_GO берёт их отсюда)
export const WAIT_SAY = 'собираю мир — несколько секунд';

// эфир в развалинах городка: что играло — за HUSH секунд сходит на нет, а не обрывается; вышел из них — так же возвращается. v — громкость сейчас, 0…1
export const HUSH = 4;
export const hushStep = (v, silent, dt) => Math.max(0, Math.min(1, v + (silent ? -dt : dt) / HUSH));
// выбрал трек в описи эфира сам — он звучит и там, пока не кончится или не сменится: own — { id }, now — что играет
export function ownStep(own, now) { if (!own) return null; if (own.id === null) { if (now) own.id = now; return own; } return now === own.id ? own : null; }

// звук шва (main.js зовёт shell.seam): start — эфир между станциями и плёнка тянется; arrive — эфир сходит, трек кольца:
// впервые здесь — открыть (играет сразу или следом), иначе — эфир места; cancel — шагнул назад, всё как было
export function seamSound(A, ev, z) {
  if (!A) return;
  if (ev === 'start') { if (A.seam) A.seam(z && z.kind); return; }
  if (A.seamEnd) A.seamEnd();
  if (ev !== 'arrive' || !z || z.under) return;                  // спустился в изнанку: эфира там нет — трека не открывают
  const id = ringTrack(z.ring);
  if (A.has && !A.has(id)) A.open(id);
  A.setLocation(id);
}
// ближайшее место мира к ногам — как в игре (main.js liaisonHere): { id, name, d } или null. gone(место) — его больше нет (городок в развалинах: жители)
export function nearOf(locations, fx, fy, max = 600, gone = null) {
  let best = null, bd = 1e9;
  for (const l of locations) {
    if (!Number.isFinite(l.x) || l.under || l.house || (gone && gone(l))) continue;
    const d = Math.hypot(Math.max(l.x - fx, 0, fx - (l.x + l.w)), Math.max(l.y - fy, 0, fy - (l.y + l.h)));
    if (d < bd) { bd = d; best = l; }
  }
  return best && bd < max ? { id: best.id, name: best.name || '', d: Math.round(bd) } : null;
}
// где странник — записке и присутствию. В доме — без точки выхода: обновился лист — проснётся дома, как всегда
export function hereOf(W, x, y, inHouse, gone = null) {
  const fx = Math.round(x), fy = Math.round(y), o = { where: inHouse ? 'house' : 'street', x: fx, y: fy };
  if (inHouse) return o;
  const ring = W.D.ringAt(fx, fy);
  o.ring = ring;
  if (ring >= 1 && ring <= W.D.RINGS) o.side = W.R.sideAt(fx, fy);
  const near = nearOf(W.locations, fx, fy, 600, gone);
  if (near) o.near = near;
  return o;
}
// ключ текста осмотра в каталоге правки игры: вещь дома и место мира — «look:<id>»
export const lookKey = id => (id ? 'look:' + id : null);
// экран не гаснет, пока странник в мире (У3 прогонов 21.12): у огня сидят подолгу, а мир отвечает как раз неподвижности.
// Спрятал лист — замок снимает сам браузер; вернулся — ставим снова (visibilitychange). Замка у браузера нет — живём без него
export function keepAwake(nav, doc) {
  const wl = nav && nav.wakeLock;
  if (!wl || typeof wl.request !== 'function' || (doc && doc.visibilityState && doc.visibilityState !== 'visible')) return null;
  try { const p = wl.request('screen'); if (p && typeof p.catch === 'function') p.catch(() => {}); return p || null; } catch (e) { return null; }
}

// ── всё ниже — лист в браузере ──
// h — что знает мир (main.js): { W, ready(), enter({ quiet }), waking(), inHouse(), pos(), zone(), seaming(), under(), phase(), jump(to), shot(), paper(), patch(id, text), refresh() }
export function initShell(h) {
  const $ = id => document.getElementById(id);
  const entry = $('entry'), stamp = $('build-stamp'), art = $('entry-art');
  let entered = false, want = false, resume = null;
  if (stamp) stamp.textContent = 'оттиск ' + (window.ARDET_BUILD || 'локальный');
  // нажали, а мир ещё собирается: строка — под кнопкой, костью (style.css #entry-wait; У5 прогонов 21.12: была в углу, пеплом,
  // на телефоне — в полосе жеста «домой»); оттиск в углу остаётся оттиском.
  // Нажали раньше, чем встал бандл, — строку уже поставил ранний скрипт страницы (build.js EARLY_GO; П6 критики 22.12: на медленной
  // сети нажатая кнопка стояла без слова, пока не придёт бандл): оболочка подбирает готовую. Ищем в рамке картины, а не через
  // document.getElementById: его подменяет shim.js и на незнакомый id отдаёт пустой холст — «строка уже есть» было бы правдой всегда
  let wait = art && art.querySelector ? art.querySelector('#entry-wait') : null;
  const waitLine = on => {
    if (on && !wait && art) { wait = document.createElement('div'); wait.id = 'entry-wait'; wait.setAttribute('role', 'status'); wait.textContent = WAIT_SAY; art.append(wait); }
    if (wait) wait.hidden = !on;
  };
  const awake = () => keepAwake(typeof navigator !== 'undefined' ? navigator : null, document);
  document.addEventListener('visibilitychange', () => { if (want) awake(); });
  // мышь смотрит сразу (У7): вошёл жестом в готовый мир, указатель — мышь: кадр захватывает её без лишнего щелчка. Мир не готов —
  // как прежде (захват — первым щелчком по кадру), иначе курсор пропал бы над заглавной; на карте вагонетки мышь не нужна
  const lockMouse = () => {
    const cv = $('p3c'), p3 = $('p3');
    if (!cv || !cv.requestPointerLock || (p3 && p3.classList.contains('cart'))) return;
    if (!(window.matchMedia && window.matchMedia('(pointer: fine)').matches)) return;
    try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* захвата нет — щелчок по кадру */ }
  };

  // мир не соберётся (main.js fail: нет WebGL2, сборка сорвалась): причина уже стоит под кнопкой — строку не трогаем, кнопку
  // отпускаем, ни звука, ни полного экрана
  const broken = () => !!(window.__p3 && window.__p3.error);

  // вход: жест разблокирует звук, заставка играет целиком, дальше эфир — трек кольца (как в игре: main.js startGame).
  // late — нажали раньше, чем встал бандл: жест взял встроенный скрипт страницы (build.js: звук, весь экран), вход — сейчас
  function go(late = false) {
    if (broken()) { const b = document.querySelector('#entry-btn'); if (b) b.classList.remove('on'); return; }
    want = true;
    awake();
    try { unlock(); } catch (e) { /* звука нет — идём молча */ }
    const A = window.ArdetAudio;
    if (A) { try { A.unlock(); if (!resume) A.playOnce('title'); } catch (e) { /* звука нет — идём молча */ } }
    // весь экран и поворот — телефону, по тому же условию, что вся его вёрстка (page.html: @media (hover: none) and (pointer: coarse)).
    // Было — по наличию сенсорного экрана (В7 критики 22.12): ноутбук с тачскрином уходил в полный экран и по щелчку мышью
    const mob = !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    if (!late && mob && window.ArdetFS) { try { window.ArdetFS.enter(); } catch (e) { /* площадка на весь экран не пускает */ } }
    tryEnter();
    if (!late && entered) lockMouse();
  }
  function tryEnter() {
    if (!want || entered || broken()) return;           // мир сорвался, а «подхват» листа (resume) пришёл позже: на причину строку ожидания не кладём
    if (!h.ready()) { waitLine(true); if (h.sheet && !resume) h.sheet.press(); return; }      // мир ещё собирается — лист тлеет у кнопки (titleburn.js)
    entered = true;
    if (h.sheet) { if (resume) h.sheet.end(); else { freshTitle(); h.sheet.enter(); } }     // заглавная уходит сразу, как и раньше, а горит её копия — поверх мира
    if (entry) entry.style.display = 'none';
    document.documentElement.classList.add('p3in');
    const r = resume; resume = null;
    if (r && r.here) { h.enter({ quiet: true }); return; }   // страница обновилась из-за пропавшей картины: мир уже собран там, где он стоял
    if (r && h.jump({ x: r.x, y: r.y, phase: r.phase }, true)) return;   // лист обновился под рукой: на то же место и в тот же час, без пробуждения
    h.enter({ quiet: false });
  }
  // на то же место, без заглавной и без пробуждения. Жеста входа не было — звук разблокирует первое же нажатие (заставка при этом не играет: эфир — по месту)
  const back = r => {
    resume = r; want = true;
    const wake = () => { try { if (window.ArdetAudio) window.ArdetAudio.unlock(); } catch (e) { /* звука нет */ } for (const ev of ['pointerdown', 'keydown']) window.removeEventListener(ev, wake, true); };
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, true);
    tryEnter();
  };
  // картина пришла: нажали раньше неё — лист займётся теперь; не нажали — карта прожога считается загодя
  const title = initTitle({ onGo: go, onArt: () => { tryEnter(); if (h.sheet && !entered) setTimeout(h.sheet.warm, 60); } });
  // ранний FALL IN (У5): кнопку видно раньше, чем мир её слышит, — нажатие поймал встроенный скрипт страницы (build.js EARLY_GO);
  // теперь кнопку слушает заглавная, а нажатие не теряется: вход — как будто нажали сейчас
  if (typeof window.__fallInOff === 'function') { try { window.__fallInOff(); } catch (e) { /* ловить больше нечего */ } }
  if (window.__fallIn && title) title.go(true);

  if (h.stage) initStageUi(h, { entered: () => entered }); else if (h.auto) initAutoUi(h, { entered: () => entered });      // странник идёт сам (autorun.js): своя опись эфира, без неё здесь ничего не меняется
  if (h.play) back({ here: true });                         // репетиция в театре (?play=; playreh.js): без заглавной — сразу на своё место
  if (h.black && h.black()) back({ here: true });            // браузер забирал видеокарту, страница обновилась сама (blackout.js)

  // связь с канцелярией — тот же модуль, что в интерактивной версии
  if (liaisonOn()) {
    initLiaison({
      // до входа странник нигде: дом. С местом уходит час мира (сутки идут сами): лист обновился под рукой — час тот же
      here: () => { if (!entered) return { where: 'house', x: 0, y: 0 }; const p = h.pos(), o = hereOf(h.W, p.x, p.y, h.inHouse(), h.gone), ph = h.phase ? h.phase() : NaN; if (Number.isFinite(ph)) o.phase = Math.round(ph * 1000) / 1000; return o; },
      jump: to => (entered ? h.jump(to, false) : false),
      shot: h.shot,
      onPaper: h.paper,
      keysOf: () => { const pp = h.paper(); const k = pp && pp.kind === 'look' && pp.loc ? lookKey(pp.loc.id) : null; return k ? [k] : []; },   // реплика, изнанка, сцена — без ключа осмотра
      applyOne: (key, text) => { const m = /^look:(.+)$/.exec(String(key)); if (!m || !h.patch(m[1], text)) throw new Error('ключа нет'); },
      refresh: h.refresh,
      announce: msg => { const el = $('p3live'); if (el) el.textContent = msg; },
      termOpen: () => false,
      entered: () => entered && !h.waking(),                    // до открытия глаз — ни строки
      // лист обновился под рукой — странник там, где стоял: без заглавной и без пробуждения; был дома — проснётся дома
      resume: r => {
        if (entered || !r || r.where !== 'street' || !Number.isFinite(r.x) || !Number.isFinite(r.y)) return;
        back({ x: r.x, y: r.y, phase: r.phase });
      },
    });
  }

  // раз в секунду: трек кольца, где собран мир; в доме эфир новых треков не начинает; на шве — ждёт прибытия
  // (трек кольца, где странник впервые, открывает прибытие). Строка открыта — мышь отпущена
  setInterval(() => {
    try {
      if (isLiaisonOpen() && document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      const A = window.ArdetAudio;
      if (!entered || !A || !h.ready()) return;
      const home = h.inHouse(), under = h.under(), dead = !!(h.dead && h.dead());      // в доме и в изнанке эфир новых треков не начинает (канон); в развалинах городка — тоже: вышка лежит
      if (A.setQuiet) A.setQuiet(home || under || dead);
      if (!home && !under && !dead && !h.seaming()) A.setLocation(ringTrack(h.zone().ring));
    } catch (e) { /* оболочка мир не роняет */ }
  }, 1000);

  // громкость эфира — своим шагом: в развалинах гаснет (дома — тоже: дом среди них), выбранный рукой трек слышен и там
  let air = 1, own = null, airT = performance.now();
  document.addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('#ardetRadioPanel button[data-id]') : null; if (b && b.dataset.id !== '__pause') own = { id: null }; }, true);
  setInterval(() => {
    try {
      const A = window.ArdetAudio, t = performance.now(), dt = Math.min(0.5, (t - airT) / 1000); airT = t;
      if (!entered || !A || !A.setVolume || !h.ready()) return;
      own = ownStep(own, A.nowPlaying);
      const v = hushStep(air, !!(h.dead && h.dead()) && !own, dt); if (v !== air) A.setVolume(air = v);
    } catch (e) { /* оболочка мир не роняет */ }
  }, 60);

  return {
    worldReady() { waitLine(false); tryEnter(); if (!entered && h.sheet) setTimeout(h.sheet.warm, 80); }, entered: () => entered,
    // шов — звук эфира между станциями; из пепла в пепел ловить нечего: перехода не слышно, и трек сгоревшей эпохи не встаёт
    seam(ev, z) { try { if (!entered) return; const A = window.ArdetAudio; if (h.dead && h.dead()) { if (ev !== 'start' && A && A.seamEnd) A.seamEnd(); return; } seamSound(A, ev, z); } catch (e) { /* звук мир не роняет */ } },
    // упал в брейнрот — его трек в опись и следующим (как у прежней игры: main.js brainrot.freeze)
    fell() { try { const A = window.ArdetAudio; if (entered && A && A.open) A.open('brainrot'); } catch (e) { /* звук мир не роняет */ } },
  };
}
