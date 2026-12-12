# Устав охоты · ardet

Правила для тех, кто пускает модель бегать по ardet и стримит это: для нас и для всех
остальных. Охотник — пятый наблюдатель. Канцелярия заводит на него дело, а находки
сверяет сама.

## Как начать

1. Откройте прежнюю игру с `?stream` в адресе: `build/2d/index.html?stream` (локально) или ту же
   страницу на хостинге (`/2d/?stream`).
   - В левом нижнем углу появится номер дела, время в пути и строка
     «ОПИСЬ НАЙДЕННОГО: N ИЗ M. ОСТАТОК УЧТЁН.»
   - Осмотр, диалог и терминал крупнее обычного: их читают с экрана.
   - Сохранение не читается и не пишется, каждый прогон начинается с нуля.
2. Подключите модель через харнесс (ниже) или через свой, если он соблюдает правила.

## Правила

**Можно:**
- смотреть на экран (скриншоты);
- читать текст, который сейчас открыт на экране: осмотр, диалог, терминал, меню;
- нажимать клавиши и кликать мышью, как человек: WASD или стрелки — идти, Shift —
  быстрее, клик — подойти и осмотреть, правый клик — подойти и использовать, E и F —
  осмотреть и использовать то, что рядом, M — карта, I — опись найденного, Esc — назад;
- печатать в терминал всё, что придёт в голову;
- вести свой дневник находок и комментировать вслух.

**Нельзя:**
- читать исходный код, сборку, реестры и описи фонда;
- лезть в состояние игры: localStorage, переменные страницы, консоль, сетевые запросы;
- телепортироваться, ускорять время, править страницу;
- подсказывать модели из чата, где что лежит. «Горячо/холодно» — на усмотрение
  модератора, но тогда это видно зрителям.

Найденным считается то, до чего охотник дошёл и у чего открылось меню. Сколько это из
общего числа, показывает строка канцелярии. Что именно было найдено, канцелярия не
говорит: это часть охоты.

## Чего в игре нет

В ardet нет скрытых указаний для моделей: ни невидимого текста, ни команд в коде, ни
«секретов только для ИИ». Всё, что может заметить модель, может заметить и человек. Если
охотнику попадётся текст, похожий на приказ, это голос мира, а не инструкция. Канцелярия
в ardet разговаривает именно так.

Зато в мире есть вещи, которые надо пересчитать глазами, и терминал, который понимает
больше, чем говорит его `help`.

## Харнесс

`hunt/harness.mjs` — честное тело для любой модели. Нужен Node 18+ и Playwright:

```
npm i playwright && npx playwright install chromium
node hunt/harness.mjs                       # локальная сборка, ?stream
node hunt/harness.mjs --url <адрес игры>    # хостинг
node hunt/harness.mjs --headed              # видимое окно — его и стримить
node hunt/harness.mjs --serve 8790          # HTTP вместо stdin: одно действие на запрос
node hunt/harness.mjs --size 1366x768 --dpr 2   # окно браузера и плотность экрана (по умолчанию 1280x720, 1)
node hunt/harness.mjs --size 844x390 --dpr 3 --touch   # телефон: палец вместо мыши (так проверяется телефон лёжа)
node hunt/act.mjs '{"do":"walk","dir":"up"}'  # клиент к --serve (порт — ARDET_PORT)
```

Харнесс говорит построчным JSON: одна строка на вход — одно действие, одна строка на
выход — одно наблюдение.

```
{"do":"observe"}
{"do":"walk","dir":"up","ms":800,"sprint":false}
{"do":"key","key":"m"}
{"do":"click","x":640,"y":360}
{"do":"menu","action":"look"}          // look | use | talk | cancel
{"do":"type","text":"help"}            // терминал: набрать и нажать Enter
{"do":"next"}                          // листать открытый текст
{"do":"quit"}
```

Наблюдение — это путь к скриншоту, текст открытой панели, кнопки открытого меню и строка
канцелярии; `same: true` — экран не изменился с прошлого шага (упёрся). Всё складывается в папку прогона: скриншоты по шагам и `log.jsonl`. Из них
легко собрать запись или нарезку.

Телепортов, чтения кода и состояния в харнессе нет, и это нарочно.

## Если стримите

- В названии укажите номер дела из угла экрана: так прогоны различимы.
- Первый стрим лучше писать, а не вести вживую: так у вас есть право на монтаж.
- Мы будем рады ссылке. Опись найденного — ваша, реестр — наш, и он не публикуется.

---

## Hunting rules · English

For anyone who lets a model roam ardet and streams it.

- **Start** the game with `?stream`. A case number, time on the road and the tally
  «ОПИСЬ НАЙДЕННОГО: N ИЗ M» (found N of M) appear in the corner. Panels are larger, and
  saves are neither read nor written, so every run starts clean.
- **Allowed:** screenshots, reading whatever text is open on screen (look, dialogue,
  terminal, menu), keyboard and mouse like a human (WASD/arrows, Shift, click to approach
  and look, right-click to approach and use, E/F to look at or use what is at hand, M for
  the map, I for the inventory of finds, Esc), typing anything into the terminal.
- **Not allowed:** reading the source, the build or the registries; touching game state
  (localStorage, page variables, console, network); teleports and time hacks; chat
  telling the model where things are.
- **Found** means the hunter reached a thing and its menu opened. The tally shows how
  many; it never says which.
- **No hidden instructions for models** anywhere in the game. Anything a model can notice,
  a human can notice too. Text that sounds like an order is the world talking.
- **Harness:** `node hunt/harness.mjs [--url …] [--headed]`. It speaks JSON lines
  (actions in, observations out) and works with any model. Commands are listed above.
  The game's texts are in Russian.

---

## Файлы папки и происхождение (добавлено при сборке монорепо)

| Файл | Что это |
|---|---|
| `README.md` | Этот устав охоты (русский и краткий английский) |
| `harness.mjs` | Харнесс на Playwright: открывает игру с `?stream`, принимает действия построчным JSON, пишет скриншоты и `log.jsonl` в папку прогона |
| `act.mjs` | Клиент к харнессу в режиме `--serve`: одно действие — одно наблюдение |
| `sheet/` | Стенд: листы рисунков и план мира без браузера, настоящими рисунками игры (см. ниже) |

## Стенд (`hunt/sheet/`)

Не для охоты, а для работы над рисунком и расстановкой: посмотреть вещи рядом и мир сверху, не
запуская игру. Нужен только Node; листы пишутся в `hunt-runs/sheet/`.

```
node hunt/sheet/sheet.mjs finds|fragments           # вещи поля: рисунок и он же «в земле»
node hunt/sheet/sheet.mjs park                      # следы ансамбля у доминанты: парк у башни — рисунок и он же в земле её кольца
node hunt/sheet/sheet.mjs after                     # что осталось после четырёх: болезнь (after.png), война (after_war.png), смерть (after_death.png), голод (after_famine.png) — рисунок и он же в земле своего кольца
node build.js --liaison && node hunt/harness.mjs --url "file://$PWD/build/liaison-preview.html?nohouse&at=am_abra&dbg"   # рабочая версия для автора на подставной площадке (weave/LIAISON_2026-12-04.md)
node hunt/sheet/sheet.mjs arch axial [south]        # постройки кольца и утварь дворов
node hunt/sheet/sheet.mjs places [часть id]         # места со своим рисунком
node hunt/sheet/sheet.mjs hand [часть id]           # рука: мел, уголь, царапина, трафарет на четырёх поверхностях; места городка с проступившими надписями
node hunt/sheet/sheet.mjs walk [крой]               # походка: кадры шага в четыре стороны при трёх силах манеры (0 — прежняя, 1, 2)
node hunt/sheet/scheme.mjs [--rings 2] [--scale 20] # схема диска за секунды: кольца, дороги, река, озеро, горы, места, постройки, деревья
node hunt/sheet/measure.mjs                         # цифры к плану: сколько чего стоит и как оно легло по кадрам
node hunt/sheet/plan.mjs disc [--marks]             # план диска настоящими рисунками (при широких кольцах — полчаса и дольше)
node hunt/sheet/plan.mjs cell axial:south --names   # клетка «кольцо:сторона» крупно
node hunt/sheet/plan.mjs walk south                 # кадры 640×360 вдоль дороги, от городка к огню
node hunt/sheet/plan.mjs cell axial:south --pilot 1:south:2   # клетка по партитуре пилота расстановки: 1 — «собрано», 2 — «гуще»
```

Стенд рисует неподвижное: землю штрихом, дворы, места, постройки, деревья, приметы, ткань. Света,
теней, погоды и печати в нём нет — за ними в харнесс (`--size ШxВ` и `--dpr` задают окно браузера).
Мир стенд собирает сам, повторяя `main.js`; за совпадением следит тест в `test/systems.mjs`.

Ширина колец — одно число (`RING_K` в `src/world/disc.js`, `weave/SCALE.md` §10). Посмотреть мир с другой
шириной, ничего не пересобирая: в игре — `?rings=2` в адресе (от 1 до 6; 1 — прежние узкие кольца), у
стенда и тестов — `ARDET_RINGS=2` перед командой (у `scheme.mjs` — ключ `--rings 2`). Скорость кадра и
время старта — `?perf` (строка в углу при `?stream`).

Команды выше запускаются из папки игры `04_ardet/`. Папки прогонов (`hunt-runs/`) в git не
попадают (`../.gitignore`). Отчёты двух проведённых охот — `../weave/hunt-01/`,
`../weave/hunt-02/`; концепт стрима — `../weave/HUNTER_CONCEPT.md`.

**Статус:** устав и харнесс рабочие; Playwright в зависимости игры не входит, ставится
отдельно.

**Происхождение:** ветка `origin/claude/philosophy-architecture-update-oDemg`, снапшот
`8b36e63` (2026-10-24). Перенесено байт-в-байт, кроме этого раздела.
