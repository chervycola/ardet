// ═══════════════════════════════════════
// ИГРА В ОБЪЁМЕ — ОБОЛОЧКА (слово автора 12.12: «теперь будем переходить полностью на 3д версию игры. сделай вариант
// с заглавной страницей, музыкой и тд, как в интерактивной версии»).
// Мир в объёме (main.js) — тот же, что у пробы. Оболочка ставит вокруг него то, что у игры уже есть, теми же модулями:
//   · заглавная — src/ui/title.js: картина автора, щит-афиша, FALL IN, сбой по бокам; мир собирается за ней;
//   · музыка — src/audio/ardet-tracks.js (страница подключает его до бандла): заставка — по жесту входа, трек зоны —
//     по месту странника, в доме эфир новых треков не начинает; ярлык ♫ — его же;
//   · связь с канцелярией — src/ui/liaison.js: строка Ё, записка с местом, открытой бумагой и кадром, ответ строкой,
//     «/к», «/где», присутствие; лист обновился под рукой — странник там же, без заглавной и пробуждения.
// Включается сборкой листа игры (build.js --ardet3d: window.ARDET_3D); в листе пробы оболочка спит.
// Чистые части (zoneOf, nearOf, lookKey, hereOf) — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { initTitle } from '../src/ui/title.js';
import { initLiaison, liaisonOn, isLiaisonOpen } from '../src/ui/liaison.js';

export const gameOn = () => typeof window !== 'undefined' && !!window.ARDET_3D;

// зона под ногами — та же, что у звука игры (audio/zoneAmbient.js getZone): по ней встаёт трек
export function zoneOf(D, x, y) {
  if (D.townDist(x, y) > 0) return 'street';
  if (y < D.TOWN.y0 + 340 * D.TS) return 'forest';
  if (y > D.TOWN.y0 + 1140 * D.TS) return 'toxic';
  if (x < D.TOWN.x0 + 400 * D.TS) return 'quarter';
  if (x > D.TOWN.x0 + 1800 * D.TS) return 'highway';
  return 'settlement';
}
// ближайшее место мира к ногам — как в игре (main.js liaisonHere): { id, name, d } или null
export function nearOf(locations, fx, fy, max = 600) {
  let best = null, bd = 1e9;
  for (const l of locations) {
    if (!Number.isFinite(l.x) || l.under || l.house) continue;
    const d = Math.hypot(Math.max(l.x - fx, 0, fx - (l.x + l.w)), Math.max(l.y - fy, 0, fy - (l.y + l.h)));
    if (d < bd) { bd = d; best = l; }
  }
  return best && bd < max ? { id: best.id, name: best.name || '', d: Math.round(bd) } : null;
}
// где странник — записке и присутствию. В доме — без точки выхода: обновился лист — проснётся дома, как всегда
export function hereOf(W, x, y, inHouse) {
  const fx = Math.round(x), fy = Math.round(y), o = { where: inHouse ? 'house' : 'street', x: fx, y: fy };
  if (inHouse) return o;
  const ring = W.D.ringAt(fx, fy);
  o.ring = ring;
  if (ring >= 1 && ring <= W.D.RINGS) o.side = W.R.sideAt(fx, fy);
  const near = nearOf(W.locations, fx, fy);
  if (near) o.near = near;
  return o;
}
// ключ текста осмотра в каталоге правки игры: вещь дома и место мира — «look:<id>»
export const lookKey = id => (id ? 'look:' + id : null);

// ── всё ниже — лист в браузере ──
// h — что знает мир (main.js): { W, ready(), enter({ quiet }), waking(), inHouse(), pos(), phase(), jump(to), shot(), paper(), patch(id, text), refresh() }
export function initShell(h) {
  const $ = id => document.getElementById(id);
  const entry = $('entry'), stamp = $('build-stamp');
  let entered = false, want = false, resume = null;
  if (stamp) stamp.textContent = 'оттиск ' + (window.ARDET_BUILD || 'локальный');
  const waitLine = on => { if (stamp) stamp.textContent = on ? 'собираю мир — несколько секунд' : 'оттиск ' + (window.ARDET_BUILD || 'локальный'); };

  // вход: жест разблокирует звук, заставка играет целиком, дальше эфир — трек зоны (как в игре: main.js startGame)
  function go() {
    want = true;
    const A = window.ArdetAudio;
    if (A) { try { A.unlock(); if (!resume) A.playOnce('title'); } catch (e) { /* звука нет — идём молча */ } }
    const mob = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    if (mob && window.ArdetFS) { try { window.ArdetFS.enter(); } catch (e) { /* площадка на весь экран не пускает */ } }
    tryEnter();
  }
  function tryEnter() {
    if (!want || entered) return;
    if (!h.ready()) { waitLine(true); return; }
    entered = true;
    if (entry) entry.style.display = 'none';
    document.documentElement.classList.add('p3in');
    const r = resume; resume = null;
    if (r && h.jump({ x: r.x, y: r.y, phase: r.phase }, true)) return;   // лист обновился под рукой: на то же место и в тот же час, без пробуждения
    h.enter({ quiet: false });
  }
  initTitle({ onGo: go });

  // связь с канцелярией — тот же модуль, что в интерактивной версии
  if (liaisonOn()) {
    initLiaison({
      // до входа странник нигде: дом. С местом уходит час мира (сутки идут сами): лист обновился под рукой — час тот же
      here: () => { if (!entered) return { where: 'house', x: 0, y: 0 }; const p = h.pos(), o = hereOf(h.W, p.x, p.y, h.inHouse()), ph = h.phase ? h.phase() : NaN; if (Number.isFinite(ph)) o.phase = Math.round(ph * 1000) / 1000; return o; },
      jump: to => (entered ? h.jump(to, false) : false),
      shot: h.shot,
      onPaper: h.paper,
      keysOf: () => { const pp = h.paper(); const k = pp && pp.loc ? lookKey(pp.loc.id) : null; return k ? [k] : []; },
      applyOne: (key, text) => { const m = /^look:(.+)$/.exec(String(key)); if (!m || !h.patch(m[1], text)) throw new Error('ключа нет'); },
      refresh: h.refresh,
      announce: msg => { const el = $('p3live'); if (el) el.textContent = msg; },
      termOpen: () => false,
      entered: () => entered && !h.waking(),                    // до открытия глаз — ни строки
      // лист обновился под рукой — странник там, где стоял: без заглавной и без пробуждения; был дома — проснётся дома
      resume: r => {
        if (entered || !r || r.where !== 'street' || !Number.isFinite(r.x) || !Number.isFinite(r.y)) return;
        resume = { x: r.x, y: r.y, phase: r.phase }; want = true;
        // жеста входа не было — звук разблокирует первое же нажатие (заставка при этом не играет: эфир — по месту)
        const wake = () => { try { if (window.ArdetAudio) window.ArdetAudio.unlock(); } catch (e) { /* звука нет */ } for (const ev of ['pointerdown', 'keydown']) window.removeEventListener(ev, wake, true); };
        for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, true);
        tryEnter();
      },
    });
  }

  // раз в секунду: трек по зоне; в доме эфир новых треков не начинает. Строка открыта — мышь отпущена
  setInterval(() => {
    try {
      if (isLiaisonOpen() && document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      const A = window.ArdetAudio;
      if (!entered || !A || !h.ready()) return;
      const home = h.inHouse();
      if (A.setQuiet) A.setQuiet(home);
      if (!home) { const p = h.pos(); A.setLocation(zoneOf(h.W.D, p.x, p.y)); }
    } catch (e) { /* оболочка мир не роняет */ }
  }, 1000);

  return { worldReady() { waitLine(false); tryEnter(); }, entered: () => entered };
}
