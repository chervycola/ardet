// ═══════════════════════════════════════
// АВТОБЕГАЛКА · САМОЕ РАННЕЕ — вписывается сборкой в страницу раньше треков и бандла (build.js EARLY_AUTO): до неё памяти не читает никто. Без ?auto=1 и ?stage=1 не делает ничего.
//   Память: автор играет в том же браузере сам, и его походы, записки, пожар и план автобегалке не принадлежат. Поэтому localStorage страницы подменяется: всё, что игра читает и пишет, идёт в sessionStorage с приставкой —
//   новая вкладка начинает новую игру, обновление продолжает ту же. Громкости (ardet_vol_*) в первый раз берутся из настоящей памяти. Подменить объект не дали — те же пути переводятся на самом хранилище; не дали и этого —
//   ARDET_AUTO_MEM = 'real', и строка об этом скажет (autoui.js).
//   Мышь: в окно бросают файлы, поэтому захвата нет никогда — просьба о нём исполняется вхолостую.
//   Файл, брошенный раньше, чем ожила опись, ждёт её (ARDET_DROP): иначе браузер открыл бы его вместо игры.
//   Обновилась сама (пропала картина) — вход без нажатия: ранний FALL IN считается нажатым (EARLY_GO, shell.js).
//   Сцена (?stage=1, stage.js) — та же отдельная память, но громкости у неё свои (nm): звуки мира и эфир сперва молчат — они пошли бы в зал поверх музыки, — а автобегалка в той же вкладке остаётся со звуком. Одно помнится по-настоящему — выбранный вход (ardet_stage_*).
// Пишется по-старому и без комментариев в хвосте строк: строки-комментарии сборка вырезает, остальное идёт как есть. Проверка — test/autorun.mjs.
// ═══════════════════════════════════════
(function () {
  var q = null;
  try { q = new URLSearchParams(window.location.search); } catch (e) { return; }
  if (q.get('stage') === '1') window.ARDET_STAGE = 1;
  else if (q.get('auto') !== '1') return;
  window.ARDET_AUTO = 1;
  window.ARDET_MUSIC = [/* __MUSIC__ */];
  try { window.Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; } catch (e) { }
  window.ARDET_DROP = [];
  ['dragover', 'drop'].forEach(function (n) { window.addEventListener(n, function (e) { e.preventDefault(); if (n === 'drop' && !window.__auto && e.dataTransfer) window.ARDET_DROP = window.ARDET_DROP.concat([].slice.call(e.dataTransfer.files)); }); });
  var PRE = 'ardet-auto:', real = null, own = null, bag = {};
  try { real = window.localStorage; } catch (e) { }
  try { own = window.sessionStorage; own.setItem(PRE + '?', '1'); own.removeItem(PRE + '?'); } catch (e) { own = null; }
  var nm = function (k) { return window.ARDET_STAGE && /^ardet_vol_/.test(k) ? 'stage:' + k : k; };
  var get = own ? function (k) { return own.getItem(PRE + nm(k)); } : function (k) { return Object.prototype.hasOwnProperty.call(bag, k) ? bag[k] : null; };
  var put = own ? function (k, v) { own.setItem(PRE + nm(k), v); } : function (k, v) { bag[k] = v; };
  var cut = own ? function (k) { own.removeItem(PRE + nm(k)); } : function (k) { delete bag[k]; };
  var list = function () { var L = [], i, k; if (!own) return Object.keys(bag); for (i = 0; i < own.length; i++) { k = own.key(i); if (k && k.indexOf(PRE) === 0) L.push(k.slice(PRE.length)); } return L; };
  var box = {
    getItem: function (k) {
      k = String(k); if (/^ardet_stage_/.test(k) && real) { try { return realGet(k); } catch (e) { return null; } }
      var v = get(k);
      if (v === null && /^ardet_vol_/.test(k) && real) { try { v = realGet(k); } catch (e) { v = null; } if (v !== null) try { put(k, v); } catch (e) { } }
      return v;
    },
    setItem: function (k, v) { if (/^ardet_stage_/.test(k) && real) { try { realSet(String(k), String(v)); } catch (e) { } return; } put(String(k), String(v)); },
    removeItem: function (k) { cut(String(k)); },
    clear: function () { list().forEach(cut); },
    key: function (i) { var L = list(); return i < L.length ? L[i] : null; }
  };
  Object.defineProperty(box, 'length', { get: function () { return list().length; } });
  var P = window.Storage && window.Storage.prototype, g0 = P && P.getItem, realGet = function (k) { return g0 ? g0.call(real, k) : real.getItem(k); }, s0 = P && P.setItem, realSet = function (k, v) { if (s0) s0.call(real, k, v); else real.setItem(k, v); };
  if (window.ARDET_STAGE) ['ardet_vol_amb', 'ardet_vol_music'].forEach(function (k) { if (get(k) === null) try { put(k, '0'); } catch (e) { } });
  window.ARDET_AUTO_MEM = 'real';
  try { Object.defineProperty(window, 'localStorage', { value: box, configurable: true, enumerable: true }); } catch (e) { }
  if (window.localStorage === box) window.ARDET_AUTO_MEM = 'own';
  else if (P && real) try {
    ['getItem', 'setItem', 'removeItem', 'clear', 'key'].forEach(function (n) { var f = P[n]; P[n] = function () { return this === real ? box[n].apply(box, arguments) : f.apply(this, arguments); }; });
    box.setItem('?', '1'); if (real.getItem('?') === '1') window.ARDET_AUTO_MEM = 'own'; box.removeItem('?');
  } catch (e) { }
  try { if (get('again') === '1') { cut('again'); window.__fallIn = true; } } catch (e) { }
})();
