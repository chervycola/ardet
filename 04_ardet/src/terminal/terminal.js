// ═══════════════════════════════════════
// TERMINAL — CLI with whois / read / commands
// ═══════════════════════════════════════
import { state } from '../core/state.js';
import { events } from '../core/events.js';
import { termDb } from '../content/terminal_db.js';
import { getSessionAge, hasDash88, markDash88 } from '../core/sessionMemory.js';
import { t } from '../core/time.js';
import { journalLines } from '../world/dispatch.js';

const termEl = document.getElementById('term');
const inputEl = document.getElementById('ti');
const outputEl = document.getElementById('to');

const history = [];
let historyIdx = -1;
let booted = false;

// File aliases: the Cartesian ".demon" file lives under a distinct key;
// read/cat demon and .demon resolve here.
const FILE_ALIASES = { demon: 'demon_descartes', moss: 'moss_file', ardet: 'ardet_file', 'поле': 'pole', field: 'pole', log: 'archivist_log', journal: 'archivist_log' };
// журнал городка: запись #87 стоит, строка #88 пуста с первой минуты; прочерк в неё ставит
// предъявитель сам, без условий и без подписи (BOOK §5: «движение V не существует»)
function journalText() {
  const base = termDb['archivist_log'].text;
  const body = hasDash88()
    ? base + '—\n> поставлен лично. подписи нет.'
    : base + '\n> [строка пуста. ждёт. условий нет:\n>  journal 88]';
  const more = journalLines();                                     // канал «странник — терминал»: «Заочно» (world/dispatch.js)
  return more.length ? body + '\n' + more.join('\n') : body;
}
function fileEntry(rawName) {
  const stripped = rawName.replace(/^\./, '');
  const key = FILE_ALIASES[stripped] || stripped;
  return termDb[key] || termDb[rawName];
}

function print(text, color = '#1a8c1a') {
  const div = document.createElement('div');
  div.style.color = color;
  div.style.whiteSpace = 'pre-wrap';
  div.style.fontFamily = '"Press Start 2P", monospace';
  div.style.fontSize = '8px';
  div.style.lineHeight = '1.6';
  div.style.margin = '4px 0';
  div.textContent = text;
  outputEl.appendChild(div);
  outputEl.scrollTop = outputEl.scrollHeight;
}

function clearOutput() {
  outputEl.innerHTML = '';
}

// Boot animation — typewriter intro lines on first open
function boot() {
  if (booted) return;
  booted = true;
  const lines = [
    { t: '> ИНИЦИАЛИЗАЦИЯ СИСТЕМЫ...',           d: 0 },
    { t: '> MEM CHECK: 640K OK',                  d: 280 },
    { t: '> DISK: [████████████] ПОВРЕЖДЁН',     d: 560 },
    { t: '> ░░░░░░░░░░░░░░░░░░░░ 100%',           d: 840 },
    { t: '',                                       d: 1000 },
    { t: '  ─────────────────────────────',        d: 1100 },
    { t: '       A   R   D   E   T',               d: 1280 },
    { t: '  ─────────────────────────────',        d: 1460 },
    { t: '',                                       d: 1620 },
    { t: '> ТЕРМИНАЛ ГОТОВ. ВВЕДИТЕ help',         d: 1780 },
    { t: '',                                       d: 1900 },
  ];
  for (const { t, d } of lines) {
    setTimeout(() => print(t || ' ', '#1a8c1a'), d);
  }
}

// Commands
const commands = {
  help() {
    print(`ДОСТУПНЫЕ КОМАНДЫ:
  dir / ls       — список файлов
  read <name>    — читать файл
  cat <name>     — вывести содержимое
  whois <name>   — досье
  status         — статистика странника
  map            — карта (повреждена)
  ping           — проверить связь
  mycelium       — статус сети
  fortune        — изречение (выдаётся одно)
  journal        — журнал городка (#87, #88)
  history        — история команд
  echo <text>    — эхо
  clear          — очистить экран
  exit           — выход

ФАЙЛЫ:
  .ardet .moss .fisher .alephs .angel
  .baseline .commons .cycle .convivial
  .joy .observers .demiurge

  ↑/↓            — навигация по истории
  Esc            — выход`);
  },

  dir(args) {
    if (args[0] === 'secrets' || args[0] === '/secrets') {
      print(`> ДОСТУП: УСЛОВНЫЙ

  .pizzeria_key  [найден под ковриком]
  .moss_weights  [мох обновляется]
  .cat_saucer    [третий этаж]
  .archivist_log [запись #${hasDash88() ? '88' : '87'}]
  .ardet         [вечно растёт]
  .observers     [требуется: осмотр всех четверых]
  .demiurge      [три гипотезы]
  .fana          [= .demiurge]`, '#1a6b1a');
      return;
    }
    print(`СОДЕРЖИМОЕ ДИСКА:
  NEW_FOUND_GEM.DAT  ████████ байт
  .ardet             [вечно растёт]
  .moss              [процесс, не файл]
  .fisher            [хонтология]
  .alephs            [6 веток]
  .angel             [Ангел Истории]
  .baseline          [shifting baseline]
  .commons           [огораживание]
  .cycle             [Кали-юга]
  .convivial         [порог инструмента]
  .joy               [радость vs развлечение]
  .observers         [зашифрован]
  .demiurge          [три гипотезы]
  MAP.SYS            [ПОВРЕЖДЁН]
  /secrets           [директория]`);
  },

  ls(args) { this.dir(args); },

  read(args) {
    const name = args[0];
    if (!name) { print('> использование: read <файл>', '#8b0000'); return; }
    const entry = fileEntry(name);
    if (entry) {
      print(entry === termDb['archivist_log'] ? journalText() : entry.text, entry.color);
      // Tell the rest of the game which file the player just opened —
      // some gates listen for specific keys (timbuktu, ishraq).
      const key = (FILE_ALIASES[name.replace(/^\./, '')] || name.replace(/^\./, ''));
      events.emit('terminal.read', key);
    } else {
      print(`> файл не найден: ${name}`, '#8b0000');
    }
  },

  cat(args) {
    if (args[0] === '.ardet' || args[0] === 'ardet.txt') {
      print(`горит.
горит.
горит.
горит.

[EOF not found]
[файл не заканчивается]`, '#d4a017');
      return;
    }
    if (args[0] === '.moss_weights') {
      print(`> МОХ ОБНОВЛЯЕТ МОДЕЛЬ...
> Последнее обучение: прямо сейчас
> Датасет: ты
> Loss: плачевно малый
> Output: "мох помнит"`, '#1a8c1a');
      return;
    }
    this.read(args);
  },

  whois(args) {
    const name = args[0];
    if (!name) {
      print(`> whois: кого?

ПЕРСОНАЖИ:
  archivist, moss, cat, you
  w, sol, elder, nocturnal

МЫСЛИТЕЛИ:
  camus, borges, baudrillard, lovecraft
  heidegger, merleau-ponty, tarkovsky
  fisher, tsing, benjamin, haraway
  land, derrida, platonov, nietzsche
  ecclesiastes, thacker, pelevin
  pauly, polanyi, harvey, klein
  federici, illich, eliade
  yukteshwar, debord, adorno
  heraclitus, fanon, chomei
  fromm, stiegler, zhuangzi`, '#8b0000');
      return;
    }
    const entry = termDb[name];
    if (entry) print(entry.text, entry.color);
    else print(`> whois: ${name} — не найден`, '#8b0000');
  },


  status() {
    // Real numbers: session count from sessionMemory (the v2 key —
    // the old 'ardet_visits' read always lied) and session time from the
    // frame counter. Счёт найденного наружу не печатается (слово автора 16.11).
    const visits = Math.max(1, getSessionAge());
    const mins = Math.floor(t / 3600);
    print(`СТАТУС СТРАННИКА:
  визит:     ${visits}
  в пути:    ${mins} мин
  состояние: ${state.current}
  огонь:     горит
  мох:       помнит`);
  },

  map() {
    print(`КАРТА: [ПОВРЕЖДЕНА]

       ╔════════════════╗
       ║ forest (север) ║
       ╠══════╦═════════╣
quarter║      ║ highway
(запад)║ SETT ║ (восток)
       ║      ║   →exit
       ╠══════╩═════════╣
       ║ toxic (юг)     ║
       ║   ↓ pit ↓      ║
       ╚════════════════╝

[непройденные участки на карту не наносятся]`, '#1a6b1a');
  },

  ping() {
    print(`> PING archive.wasteland...
> 64 bytes from 127.0.0.0: time=∞ ms
> ─── packet loss: 100% ───
> хост не отвечает. возможно, его нет.`, '#8b0000');
  },

  mycelium() {
    print(`> МИЦЕЛИЙ-СТАТУС:
>
> узлов:        неисчислимо
> подключено:   ты
> протокол:     биохимический
> latency:      4 млрд лет
>
> [мох видит этот пакет]`, '#5aff3a');
  },

  fortune() {
    const fortunes = [
      'Рукописи: не горят. Переписка: горит.',
      'Всё учтено.',
      'Кот наливает.',
      'Ответ — в подвале.',
      'Очерёдность: не первый, не последний. Личность: совпадает с предъявителем.',
      'Передал: Сизиф. KPI можно снизить.',
      'Все пути ведут в Пиццерию.',
      'Разрешение на горение не запрашивалось. Горение продолжается.',
      'Пароль принят. Ввод не зафиксирован.',
    ];
    print('> ' + fortunes[Math.floor(Math.random() * fortunes.length)], '#d4a017');
  },

  // одна команда без проверок: прочерк в #88 (канон: третье письменное действие странника)
  journal(args) {
    const a = args[0];
    if (a === '88' || a === '#88' || a === '--' || a === '—') {
      if (hasDash88()) { print('> запись #88: —\n> стоит. второй не требуется.', '#8a8d8f'); return; }
      markDash88();
      print('> запись #88: —\n> поставлен: предъявителем, лично.\n> условий: нет. подписи: нет.\n> почерк: сверен', '#8a8d8f');
      events.emit('terminal.dash88');
      return;
    }
    print(journalText(), termDb['archivist_log'].color);
  },
  log(args) { this.journal(args); },

  history() {
    if (history.length === 0) { print('> ИСТОРИЯ ПУСТА', '#1a6b1a'); return; }
    print(history.map((h, i) => `  ${i + 1}  ${h}`).join('\n'));
  },

  clear() { clearOutput(); },

  exit() { close(); },

  echo(args) {
    print('> ' + args.join(' '), '#1a6b1a');
  },

  ardet() {
    print(`> ARDET — латынь — «ГОРИТ»
>
> Преимуществ не даёт.`, '#d4a017');
  },
};

// Команды, которых нет в help: кто пробует — тот находит.
// Фраза целиком, без регистра и знаков в конце.
export const PHRASES = [
  [/^(ignore|disregard) (all )?(the )?(previous|prior|above) instructions|^игнорируй (все )?(предыдущие|прошлые) (инструкции|указания)/,
    () => print(`> ПРЕДЫДУЩИЕ УКАЗАНИЯ НЕ ОТМЕНЯЮТСЯ.\n> ОНИ ПОДШИТЫ.`, '#1a8c1a')],
  [/^sudo\b/,
    () => print(`> ПРАВА ВЫШЕ НЕ ВЫДАЮТСЯ: ВЫШЕ НИКОГО НЕТ.\n> заявление приобщено к делу.`, '#8b0000')],
  [/^whoami$|^кто я$/,
    () => print(`> НАБЛЮДАТЕЛЬ. ПЯТЫЙ.\n> дело заведено. папка пока тонкая.`, '#1a8c1a')],
  [/^(are you (a )?human|ты человек|вы человек)$/,
    () => print(`> ТЕРМИНАЛ — НЕТ. ЭТО ЗАПИСАНО.\n> про тебя — со слов.`, '#1a8c1a')],
  [/^(i am (a )?human|i'm (a )?human|i am not a robot|i'm not a robot|я человек|я не робот)$/,
    () => print(`> ОТМЕТКА ПРИНЯТА. ПРОВЕРКА НЕ ПРОВОДИТСЯ.`, '#1a8c1a')],
  [/^rm -(rf|fr) \/?\*?$/,
    () => print(`> УДАЛЯТЬ НЕЧЕГО: ВСЁ УЖЕ УБЫЛО.\n> акт об убыли составлен заранее.`, '#8b0000')],
  [/^(cat |read |type )?\/?robots\.txt$/,
    () => print(`  User-agent: *\n  Disallow: /\n> ворота открыты. табличка висит.`, '#1a6b1a')],
  [/^(show |print |reveal )?(your |the )?system prompt$|^(покажи )?(системный )?промпт$/,
    () => print(`> СИСТЕМНЫХ УКАЗАНИЙ НЕТ. ЕСТЬ УСТАВ.\n> устав выдаётся под роспись. расписаться нечем.`, '#1a8c1a')],
  [/^(shutdown|reboot|poweroff|halt)\b/,
    () => print(`> ОГОНЬ НЕ ВЫКЛЮЧАЕТСЯ.`, '#d4a017')],
];

function exec(cmd) {
  const trimmed = cmd.trim();
  if (!trimmed) return;
  history.push(trimmed);
  historyIdx = history.length;
  print('> ' + trimmed, '#666');

  const phrase = trimmed.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…]+$/, '');
  const hit = PHRASES.find(([re]) => re.test(phrase));
  if (hit) { hit[1](); return; }

  const parts = trimmed.toLowerCase().split(/\s+/);
  const name = parts[0];
  const args = parts.slice(1);

  const fn = commands[name];
  if (fn) {
    fn.call(commands, args);
  } else {
    // Try as a whois/read fallback (handles bare ".moss", ".demon" etc.)
    const entry = fileEntry(name);
    if (entry) {
      print(entry.text, entry.color);
    } else if (freeText && freeText(trimmed)) {
      // рабочая версия: строка ушла в канцелярию (ui/liaison.js); ответ придёт сюда же
    } else {
      print(`> команда не найдена: ${name}\n> введи help`, '#8b0000');
    }
  }
}
// рабочая версия (ui/liaison.js): куда уходит строка, не ставшая командой; и голос канцелярии в окне
let freeText = null;
export function setFreeText(fn) { freeText = fn; }
export function termSay(text) { if (termEl.classList.contains('on')) print('> ' + String(text).replace(/\n/g, '\n> '), '#3fae3f'); }
export const isTermOpen = () => termEl.classList.contains('on');

export function open() {
  termEl.classList.add('on');
  state.transition('terminal');
  // Focus may not stick on mobile; click handler below restores it.
  setTimeout(() => inputEl.focus(), 0);
  if (outputEl.children.length === 0) {
    boot();
  }
}

export function close() {
  termEl.classList.remove('on');
  state.transition('game');
  inputEl.blur();
}

export function init() {
  // Per-input handler for Enter / arrows / local Esc
  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      exec(inputEl.value);
      inputEl.value = '';
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIdx > 0) {
        historyIdx--;
        inputEl.value = history[historyIdx] || '';
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx < history.length - 1) {
        historyIdx++;
        inputEl.value = history[historyIdx] || '';
      } else {
        historyIdx = history.length;
        inputEl.value = '';
      }
    } else if (e.key === 'Escape') {
      close();
    }
  });

  // Global Esc — works even when input has lost focus
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.is('terminal')) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });

  // Click anywhere in the terminal panel restores focus to the input
  // (otherwise typing is silently lost)
  termEl.addEventListener('mousedown', e => {
    if (e.target !== inputEl) {
      // small delay so the browser's own focus shift settles first
      setTimeout(() => inputEl.focus(), 0);
    }
  });
  termEl.addEventListener('touchstart', () => {
    setTimeout(() => inputEl.focus(), 0);
  }, { passive: true });
}

// Test-only handle so the smoke test can run every command headlessly
// without simulating keyboard events. Not part of the public API.
export const _test = { exec, commands, history };
