# SYSTEM SUICIDE — Decisions

Документы с вариантами решений и рекомендациями по вопросам, которые требуют явного выбора со стороны пользователя. В отличие от `audit/` (критика) и `fixes/` (конкретные действия по выявленным ошибкам), этот каталог адресует **открытые архитектурные вопросы**.

## Структура

1. **`01_undefined_modules.md`** — 4 модуля с неопределённой архитектурой:
   - Be Careful (фильтр с 3 conflicting концепциями → glass plate резонатор).
   - Is My (3 conflicting функции → ~~vactrol crossfader~~ **superseded — см. `12_is_my_shaper_respec.md`**, уточнено `16_is_my_polivoks_base.md`).
   - And My (TBD → ~~Day↔Night crossfader~~ **superseded → back to TBD, см. `13_and_my_tbd.md`**).
   - Body Blood And Salt (safety + scope → defer to Phase 5).

2. **`02_last_day_scope.md`** — 6 decisions для Last Day:
   - Форм-фактор (Eurorack vs pedal).
   - Pickup type (magnetic vs capacitive).
   - Solar amp configuration.
   - Mid resonator implementation (manual vs motorized).
   - Performance FX subset.
   - R&D phasing.

3. **`03_cartridge_standards.md`** — 7 decisions для cartridge system:
   - Plate sizing (fixed vs variable).
   - Initial catalog (6 cartridges Phase 1).
   - Connector strategy (Mini-XLR + JST).
   - Pickup tiering (piezo vs PVDF).
   - Exciter tiering (DAEX25 vs DAEX32).
   - Mount mechanism (magnetic vs screw).
   - Packaging standards.

4. **`04_production_strategy.md`** — 8 decisions для business model:
   - Roadmap phasing (5 phases sequential).
   - Manufacturing scale (DIY → contract).
   - Pricing strategy (tiered budget/premium).
   - Distribution (direct → partners).
   - Preorder funding.
   - Brand identity (rebrand strategy).
   - Open source policy.
   - Warranty и support.

4b. **`05_and_my_respec.md`** (superseded by 12/13) — And My → MOSFET-shaper (звено цепочки до slot swap).

4c. **`06_last_day_combine_concept.md`** (**LOCKED** via 08-consolidated) — Last Day re-spec: комбайн раскалённого полудня (anchor-документ hot palette).

4d. **`07_last_night_combine_concept.md`** (**LOCKED** via 08-consolidated) — Last Night re-spec: комбайн холодной ночи (anchor-документ cold palette).

4e. **`08_refined_fx_palette.md`** (superseded by 08-consolidated) — рефайнинг палитр 06/07: leaner FX-наборы. Внимание: **нумерация «08» задвоена** — этот файл импортирован с ветки HWbFa; финальный «Decision 08» — `08_consolidated_base.md` ниже.

5. **`08_consolidated_base.md`** (**LOCKED**) — Day/Night комбайны final base:
   - Объединяет Decision 06 (Last Day re-spec) + Decision 07 (Last Night re-spec) + v3.0 prototype.
   - Cold/hot palette diptych mapping (PULSE↔HAZE, FOG↔MIRAGE, FROST↔BLEACH, CHILL↔TAR, GEIGER↔CICADA, HUM↔HEATWAVE, STALL↔DRAG, TOLL↔CRASH).
   - **Supersedes**: Decision 02 D1 (Last Day form factor — now dual SKU), Decision 02 D5 (v1 perform FX subset — расширен).
   - BBD vinyl wow удалён из Last Night → переехал в Last Day как OLD VINYL PT2399.

6. **`09_hybrid_lock.md`** (**LOCKED**) — v5 hybrid lock:
   - Mockup canon UX (TAP/GATE-CRUSH/BYPASS/FREEZE footswitches) + Decision 08 electrical innovations.
   - Gate/Crush footswitch восстановлен (был removed в Decision 08).
   - TOLL/STALL — CV-only triggers (не footswitches).
   - 2 separate NOISE и COLOR(geiger) knobs (не bipolar single knob).
   - Solenoid triple-function: DAMP/TOLL/STALL via 3-way diode-OR.

7. **`10_premium_components_sourcing.md`** (+ `10_premium_components_sourcing.docx` — Word-версия **первой редакции** (draft v1, коммит `99b9cf1`, 2026-05-14); .md с тех пор обновлён до v2 — выравнивание под v6.4 и Decision 11, правки цен, поэтому при расхождении верна .md) — Elite tier:
   - 16 component categories × 4 tiers (budget/premium/elite/boutique).
   - Curated Elite SKU $1,467 BOM, retail $2,499 (41% margin).
   - Sourcing matrix (Mouser, Digi-Key, Mundorf direct, Audio Note UK, K&K Sound).
   - Risk register: 2SK170 NOS, Black Gate caps, OPA627 counterfeits.

8. **`11_cartridge_architecture_lock.md`** (**LOCKED**) — фундаментальная коррекция:
   - Картридж = **пассивная пластина** (материал + покрытие + рамка + магниты).
   - Трансдьюсеры (exciter/пьезо/соленоид) — **в модуле**, contact coupling.
   - Supersedes "full cartridge" модель во всех ранних docs.
   - Картридж $10-20 (было $40-45) → razor-blade viable. Universal DAEX32 в модуле.

9. **`12_is_my_shaper_respec.md`** (**LOCKED**) — Is My re-spec + slot swap с And My:
   - Is My больше не vactrol crossfader (Decision 01-2 superseded).
   - Новая архитектура: VCA-сатуратор-шейпер на MOSFET-каскаде из ESC FPV-дрона.
   - Три режима SHAPER / RING / GATE, управление внешним пилотным пультом.
   - Донор пульта — DJI C5 (RC-N1/RC231), линк USB-C (USB-MIDI), STM32G431 в обоих устройствах.
   - Полная техспека — [`03_pedals/03_is_my/`](../../03_is_my/README.md) (снапшот ветки `origin/claude/jolly-gates-KxAP2`). Retail €2480. 14 HP → по D16 не меньше 20 HP, edition of 13.

10. **`13_and_my_tbd.md`** (**LOCKED**) — And My rolled back to TBD:
    - Day↔Night crossfader концепт (Decision 01-3) снят как не соответствующий принципу серии.
    - Optical vactrol crossfader (перенесённый на слот 8 в System-suicide branch commit `71b4aa8`) также снят через commit `b41db61`.
    - Слот 8 остаётся placeholder'ом до появления архитектуры уровня остальных модулей.

11. **`14_isyl_respec.md`** (proposed → lock после Stage 0) — I Show You Light re-spec: лазер 650 нм вместо LED, FOC-сервопетля (gimbal BLDC + AS5047P + RP2040/SimpleFOC) вместо PLL, auto-gearshift по дорожкам, четыре голоса (LIGHT/MIRROR/CLOCK/DUST), строб-лок; параллельный Stage 0 трек как де-риск BLDC-контура для Last Day (требует sign-off).

12. **`15_optical_bus_hybrid.md`** (**LOCKED** топология; retina-спека — draft до KiCad) — вторая шина серии: свет. Гибрид «ретрансляция внутри модулей + сквозные байпас-окна», стандартная retina-плата (BPW34 + TIA, выходы AUDIO/BRIGHT CV/GATE), двухконтурная калибровка строя (энкодер + конечный приёмник).
    - Слот 8 (And My) в таблице точек подключения шины — **proposal**: материальный секвенсор (32×32 оптико-импедансная матрица, сменные кристаллические/пористые пластины). Канонический статус слота не меняется — TBD по Decision 13. Иллюстрация алгоритма — в `../../06_and_my/`.

13. **`16_is_my_polivoks_base.md`** (**LOCKED**, 2026-12-09) — Is My: уточнение архитектуры после этапа 0 (решение автора):
    - База тракта — фильтр и выходной усилитель по заводским схемам «Поливокса» (блоки У4, У5); MOSFET-ядро из ESC — фузз перед ними, три режима SHAPER / RING / GATE остаются.
    - Линк пульт↔модуль — USB-C (подтверждено). Ширина — **не меньше 20 HP** (пункт D12 «14 HP» отменён; HP-бюджет серии 148 → 154 без BBAS).
    - DRIVE и BIAS — потенциометрами и на модуле (база + аттенювертер, сдвоенная ручка), и на пульте (отдельные «специальные» потенциометры к левому стику; тип и место — по разбору донора, R28).
    - Входы и выходы: Eurorack — IN L/R и OUT L/R, стерео с моно-режимом при одном тракте (R29); педаль — IN/OUT 6,35 мм моно + вход педали экспрессии. Тем самым Is My выпускается в двух версиях, как финализаторы; исполнение педали — R26.
    - Дополнение того же дня (пп. 8–10): на педали остаются все CV-гнёзда модуля; R29 подтверждён; играть можно без пульта — на модуле кнопка ARM и кнопка MODE с тремя LED, правило «последний выигрывает» (R30).
    - Ветка `origin/claude/jolly-gates-KxAP2` не удаляется; работа ведётся в [`03_pedals/03_is_my/`](../../03_is_my/README.md). Открытыми остаются R26 (питание, уровни, ножные переключатели, корпус педали), R27 и R30 закрыты Decision 17.

14. **`17_is_my_usb_midi_and_switches.md`** (**LOCKED**, 2026-12-09) — Is My: ответы автора на R27 и R30 из D16:
    - MIDI наружу — по USB: второе гнездо USB-C «MIDI», модуль — class-compliant USB-MIDI device, порт двунаправленный (зеркало пульта и событий модуля наружу, та же карта CC внутрь); TRS/DIN MIDI OUT не делается. **Заменено D18**: MIDI OUT — TRS 3,5 мм.
    - ARM и MODE на модуле — тумблеры (ON/OFF и трёхпозиционный SHAPER / RING / GATE) вместо кнопок с LED; правило «последний выигрывает» по фронту любого органа, снапшот пульта ARM/MODE не меняет, при включении питания — по тумблерам.
    - Открыто: место тумблеров (разводка). R31 и «роль порта» сняты D18.

15. **`18_is_my_trs_midi_out_and_pedal.md`** (**LOCKED**, 2026-12-09) — Is My: ревизия MIDI наружу и исполнение педали (решение автора):
    - MIDI OUT на модуле и педали — гнездо TRS 3,5 мм Type A (только выход: зеркало потока пульта с прореживанием осей до ≤ 100 Гц и события тумблеров); порт USB-MIDI из D17 п. 1 отменён.
    - Педаль: питание — адаптер 12 В DC (−12 В внутренним инвертором ≥ 200 мА); ножной ON/OFF = true bypass на реле (дополнение того же дня: «выкл на педали — bypass»), ножной фиксируемый LP/BP; ножного GATE нет; ARM и MODE на педали — тумблеры, как на модуле; переключатель inst/line у гнезда IN педали (входной усилитель ×10 / ×3 и спаренный делитель на выходе), модуль — модульный уровень без переключателя.
    - Открыты: остаток R26 (корпус, щелчок реле bypass), R32 (прореживание осей), место гнезда и тумблеров (разводка).
16. **`19_is_my_attenuators_filter_gain_mono_first.md`** (**LOCKED**, 2026-12-10) — Is My: ответ автора на тезисы R33 (разбор `03_is_my/10_signal_chain_qa.md`):
    - Аттенюаторы у шести параметров: DRIVE, BIAS, CUTOFF, RESO — аттенювертеры, HPF, TONE — аттенюаторы 0…1; два варианта исполнения — K (концентрические, 20 HP) и S (отдельные ручки, 22 HP), оба в макете, выбор после сравнения (R34).
    - FILTER GAIN — ручка входного уровня фильтра «Поливокса» на модуле и педали, без CV.
    - Прототип — моно-тракт (стерео-с-моно-режимом по D16); true stereo — следующий этап It-9 отдельным решением (R35).
    - Открыты: R34 (K или S), R35, второй закон MIX, обновление закупки (AS3046 / THAT300; К140УД12 и К118УД1Б на серию).

17. **`20_is_my_open_questions_answers.md`** (**LOCKED**, 2026-12-10) — Is My: ответы автора на сводный список из 24 открытых вопросов (21 отвечен):
    - Звук — по макету: второй закон MIX без свитча (It-6), все варианты микросхем записаны и слушаются на It-6, серийные количества не покупаются до вердикта; покупаются оба типа потенциометров (K и S), в том числе за границей; закупка пересчитана на Москву с запасным вариантом у каждой позиции.
    - Правила: изначальные положения всех параметров — с панели, стартового снапшота пульта нет ни по одному органу (индикация исходного положения на сдвоенных ручках — R36); прошивка модуля через гнездо PULT при отключённом пульте — порт dual-role (R38); LINK (Fn) → HOLD (заморозка осей, рабочая гипотеза); ACT без пульта не мигает; кнопка GATE — эффект типа «crush», семантика открыта (R37).
    - Органы: тумблер **CLIP SOFT / HARD** на модуле и педали (обход второго каскада ядра в SHAPER, под mute); педаль — IN / OUT / EXP 6,35 мм, DC и USB-C по бокам корпуса; шильдик «No. 8» → слот 6 исправлен.
    - Подтверждены прочтения D16 п. 5, D18 пп. 3–5 и п. 9 (bypass), D19 пп. 1–4; D6 (ветка MCU) и Q6 остаются открытыми. Без ответа: R28 / Q9 / Q11, R35, decisions-документ по педали.

## Как использовать

Каждый документ:
1. Описывает **текущее состояние** (что заявлено в брифах).
2. Даёт **варианты** (обычно 2–4) с trade-offs.
3. Содержит **рекомендацию** с обоснованием.
4. В конце — **required user action** — что явно нужно подтвердить.

## Как отвечать

Рекомендация: создать файл `decisions/responses.md` с answers:

```
# Decisions — user responses

## 01_undefined_modules
- Be Careful: A (glass plate)
- Is My: A (vactrol crossfader) — **SUPERSEDED 2026-05/07, см. `12_is_my_shaper_respec.md`** (MOSFET-shaper из ESC + пилотный пульт из DJI C5)
- And My: A (Day↔Night crossfader) — **SUPERSEDED 2026-07, см. `13_and_my_tbd.md`** (rolled back to TBD)
- BBAS: A (defer to Phase 5)

## 02_last_day_scope
- D1 form factor: A (Eurorack only)
- D2 pickup: B (capacitive Tel-Ray)
- D3 solar: B (solar optional)
- D4 mid resonator: A (manual v1)
- D5 perform FX: v1 subset (KILL+FREEZE+DRAG+HAZE)
- D6 roadmap: approved

## 03_cartridge_standards
- C1: variable sizing approved
- C2: 6-cartridge Phase 1 catalog approved
- ...

## 04_production_strategy
- P1: sequential 5 phases approved
- P2: DIY start
- ...
```

Этот файл закоммитить в отдельном commit — зафиксирует все design decisions на одну дату.

## Зависимости

- Source audit: `../audit/` (весь каталог).
- Source schematic: `../audit/wood_reverb_logical_schematic.html`.
- Planned actions: `../fixes/` (применяются после decisions locked).

## Что НЕ входит в decisions/

- **Fix existing issues** — см. `../fixes/`.
- **Critical audit** — см. `../audit/`.
- **Code / schematics** — только design decisions.
