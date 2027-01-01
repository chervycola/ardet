// ═══════════════════════════════════════
// АВТОБЕГАЛКА · САМОЕ РАННЕЕ — вписывается сборкой в страницу раньше треков и бандла (build.js EARLY_AUTO): до неё памяти не читает никто. Без ?auto=1 не делает ничего.
//   Память: автор играет в том же браузере сам, и его походы, записки, пожар и план автобегалке не принадлежат. Поэтому localStorage страницы подменяется: всё, что игра читает и пишет, идёт в sessionStorage с приставкой —
//   новая вкладка начинает новую игру, обновление продолжает ту же. Громкости (ardet_vol_*) в первый раз берутся из настоящей памяти. Подменить объект не дали — те же пути переводятся на самом хранилище; не дали и этого —
//   ARDET_AUTO_MEM = 'real', и строка об этом скажет (autoui.js).
//   Мышь: в окно бросают файлы, поэтому захвата нет никогда — просьба о нём исполняется вхолостую.
//   Файл, брошенный раньше, чем ожила опись, ждёт её (ARDET_DROP): иначе браузер открыл бы его вместо игры.
//   Обновилась сама (пропала картина) — вход без нажатия: ранний FALL IN считается нажатым (EARLY_GO, shell.js).
// Пишется по-старому и без комментариев в хвосте строк: строки-комментарии сборка вырезает, остальное идёт как есть. Проверка — test/autorun.mjs.
// ═══════════════════════════════════════
(function () {
  var q = '';
  try { q = new URLSearchParams(window.location.search).get('auto'); } catch (e) { return; }
  if (q !== '1') return;
  window.ARDET_AUTO = 1;
  window.ARDET_MUSIC = [/* __MUSIC__ */];
  try { window.Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; } catch (e) { }
  window.ARDET_DROP = [];
  ['dragover', 'drop'].forEach(function (n) { window.addEventListener(n, function (e) { e.preventDefault(); if (n === 'drop' && !window.__auto && e.dataTransfer) window.ARDET_DROP = window.ARDET_DROP.concat([].slice.call(e.dataTransfer.files)); }); });
  var PRE = 'ardet-auto:', real = null, own = null, bag = {};
  try { real = window.localStorage; } catch (e) { }
  try { own = window.sessionStorage; own.setItem(PRE + '?', '1'); own.removeItem(PRE + '?'); } catch (e) { own = null; }
  var get = own ? function (k) { return own.getItem(PRE + k); } : function (k) { return Object.prototype.hasOwnProperty.call(bag, k) ? bag[k] : null; };
  var put = own ? function (k, v) { own.setItem(PRE + k, v); } : function (k, v) { bag[k] = v; };
  var cut = own ? function (k) { own.removeItem(PRE + k); } : function (k) { delete bag[k]; };
  var list = function () { var L = [], i, k; if (!own) return Object.keys(bag); for (i = 0; i < own.length; i++) { k = own.key(i); if (k && k.indexOf(PRE) === 0) L.push(k.slice(PRE.length)); } return L; };
  var box = {
    getItem: function (k) {
      k = String(k); var v = get(k);
      if (v === null && /^ardet_vol_/.test(k) && real) { try { v = realGet(k); } catch (e) { v = null; } if (v !== null) try { put(k, v); } catch (e) { } }
      return v;
    },
    setItem: function (k, v) { put(String(k), String(v)); },
    removeItem: function (k) { cut(String(k)); },
    clear: function () { list().forEach(cut); },
    key: function (i) { var L = list(); return i < L.length ? L[i] : null; }
  };
  Object.defineProperty(box, 'length', { get: function () { return list().length; } });
  var P = window.Storage && window.Storage.prototype, g0 = P && P.getItem, realGet = function (k) { return g0 ? g0.call(real, k) : real.getItem(k); };
  window.ARDET_AUTO_MEM = 'real';
  try { Object.defineProperty(window, 'localStorage', { value: box, configurable: true, enumerable: true }); } catch (e) { }
  if (window.localStorage === box) window.ARDET_AUTO_MEM = 'own';
  else if (P && real) try {
    ['getItem', 'setItem', 'removeItem', 'clear', 'key'].forEach(function (n) { var f = P[n]; P[n] = function () { return this === real ? box[n].apply(box, arguments) : f.apply(this, arguments); }; });
    box.setItem('?', '1'); if (real.getItem('?') === '1') window.ARDET_AUTO_MEM = 'own'; box.removeItem('?');
  } catch (e) { }
  try { if (get('again') === '1') { cut('again'); window.__fallIn = true; } } catch (e) { }
})();
