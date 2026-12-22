# Петли-узоры для проектора · Higgsfield · 22.12.2026

Десять зацикленных узоров для экрана за спиной на концерте: печать колец и мотивы мира, тёмные, медленные или под счёт. Отобраны из 16 кандидатов двух авторов (черновики остались во временной папке сессии). Сверены с каноном (`ardet-canon`, `weave/HANDOFF_HIGGSFIELD.md`, `weave/EPOCH_DRAWING_2026-12-19.md`, `src/assets/NEUROSTYLE_ROTAPRINT.md`, `weave/STYLE_LOCK.md`), с каталогом моделей Higgsfield на 22.12 и с новостями за месяц (журнал поиска остался во временной папке сессии). В Higgsfield ничего не генерировалось, кредиты не тратились.

**Набор.** Медленный фон — 1–4, ритм — 5–8, нарастание — 9–10. Печать колец — 1, 2, 3, 6, 9; мотивы мира — 4, 5, 7, 8, 10. Тепла в кадре 0–1 пятно, текста нет.

**Прошлые петли.** Петли 19.11 шли по сюжетам картин (храм, оркестр), эти — узоры без сюжетов. С храмовыми (тлеющий конёк, солнце-сердце, марево, пепел вместо снега, затмение) не пересекаются: у огня везде «no heat haze», светило не пульсирует и не гаснет, пепел не падает.

| № | петля | темп | формат | длина | модель |
|---|---|---|---|---|---|
| 1 | Обертоны на камне | медленный, полиритм | 1:1 | 24 с | Kling 4.5, черновик; точно — в VJ |
| 2 | Свет вынимают ножом | фон | 16:9 | 24 с | Happy Wan Prime, 4K |
| 3 | Занавес ещё не поднят | фон | 16:9 | 16 с | MAGI-2 + seed |
| 4 | Луна с потёками | фон | 16:9 | 16 с | Seedance 2.6, 4K |
| 5 | Огонь обходит круг | ритм | 1:1 | 16 с | FLUX 3 Video, раскадровка |
| 6 | Ротапринт не берёт огонь | ритм | 16:9 | 8 с | Seedance 2.6, 4K; или VJ |
| 7 | Круг от донышка | ритм | 16:9 | 8 с | Kling 4.5, черновик |
| 8 | Погашено | ритм | 21:9 | 8 с | MAGI-2 + seed |
| 9 | Кинескоп гаснет в клетку | нарастание | 16:9 | 16 с | FLUX 3 Video, раскадровка |
| 10 | Утерян горизонт | нарастание | 21:9 | 16 с | Seedance 2.6, 4K |

---

## Как собрать петлю

- **Сначала картинка.** Промт картинки + хвост картинки → FLUX 3.1 Image (режим quality, 2K) или Nano Banana 3 (2K; её 4K и 8K — апскейл). Можно и привычный Seedream. Принятый кадр — исходник петли.
- **Потом видео.** Тот же исходник — и первым, и последним кадром (`start_image` = `end_image`). Так петлю советуют гайды Higgsfield по стартовому и конечному кадру. Промт движения + хвост движения. Кнопки «петля» нет ни у одной из 75 видеомоделей каталога.
- **Движение — цикл, который сам возвращается.** С одинаковыми кадрами модель склонна почти не двигаться. Поэтому движение в промтах — событие от покоя к покою, оборот на целый шаг или сдвиг на целый период (вывод, не проверено).
- **Длина целыми секундами.** 8, 16, 24 с — целое число тактов и при 90, и при 120 BPM. Под другой темп клип растягивает BPM-синхронизация VJ-софта.
- **Звук выключить:** `generate_audio=false` у Seedance 2.6, MAGI-2, Happy Wan, FLUX 3 Video; у Anime Studio `sound=false`. У Kling 4.5 переключателя нет — глушить при монтаже.
- **В чате с агентом Higgsfield модель называть по имени.** В каталоге Kling 4.5, Seedance 2.6 и Nano Banana 3 помечены «только когда просят». У Seedance 2.6 кадры принимаются только в режиме `omni_reference`.
- **Шов** (практика, не из источников): прокрутить стык трижды; последний кадр повторяет первый — выкинуть; скачок в 1–3 кадра — кроссфейд на 6–12 кадров. Апскейл, FPS Boost и Video Deflicker делать на петле, склеенной трижды, потом вырезать среднюю копию.
- **4K — только под 4K-проектор:** Topaz Video (2160p) или ByteDance Video Upscale (4K, preset `aigc`). Медленный бег точек и вращение плавнее после FPS Boost до 50–60 к/с.
- **Точное — в VJ.** Полиритм, ровный оборот, сдвиг ровно на шаг VJ-софт сделает точнее модели. Тогда от Higgsfield берём картинку или живую фактуру на месте (вывод).
- **Цены** (блоги Higgsfield, меняются): MAGI-2 — в среднем 2,5 кредита за секунду; Nano Banana 3 — 1,25 / 1,75 / 3,5 / 11 кредита за 1K / 2K / 4K / 8K.

**Модели с первым и последним кадром** (каталог MCP на 22.12):

| длина | модели |
|---|---|
| до 45 с | Kling 4.5 Preview (1080p, черновик 480p), Happy Wan (1080p), Happy Wan Prime (4K), Anime Studio (1080p) |
| до 30 с | Seedance 2.6 (4K, только `omni_reference`), Seedance 2.6 Flash (1080p), MAGI-2 (1080p, seed), Kling 4.0 (4K, промежуточные кадры), Wan 3.0 (1080p) |
| до 20 с | FLUX 3 Video (4K, до 10 промежуточных кадров) |
| для петель не годятся | Muse Video 2.0 (кадров нет), Veo 3.1, Kling 4.0 Flash, Grok Video 1.5 (только первый кадр) |

## Безопасность зала

- Вспышки — не чаще двух в секунду. Киноварь не мигает вовсе: красные вспышки опаснее всего.
- Кроме вспышек опасны частые полосы, сетки и ряды точек на большой части экрана — особенно контрастные и когда они качаются, меняют направление или мигают. Плавный ход в одну сторону безопаснее. Так в правилах для телевидения (Ofcom, ITU-R BT.1702; по памяти, пороги не сверял). Поэтому в петлях свет только в части кадра, полосы неровные и крупные, сетки пепельные.
- Мелкий повторяющийся узор в ИИ-видео «кипит» — мерцает сам, а это и есть мерцание больших площадей. Шаг линий и точек крупный, в хвосте «never boil». Мелкая сетка ещё и даёт муар в камерах телефонов в зале.
- Каждую петлю до концерта посмотреть на том же проекторе в темноте.

## Хвосты

К каждому промту картинки:
```
Dark print, full-bleed: deep flat black #0D0B0A dominates, bone #D9CFB8 highlights (never pure white), ash grey #8A8D8F half-tones, heavy film grain, worn plate texture, light only in the marks. Bold, coarse marks that read from far away. No clean vector lines, no gradients, no glow, no gloss, no glossy neon colors, no text, no letters, no logos, no frame.
```

К каждому промту движения. Заменяет хвост 19.11: длину задаёт параметр модели, палитра берётся из исходника, добавлены «no zoom», «не кипит», «red never flashes».
```
Seamless perfect loop, locked-off static camera, no zoom, last frame identical to the first. The texture stays stable: lines and dots never boil, crawl or shimmer on their own. Keep the image's grain and palette; no new objects, no new lights, no glow, no text. Steady overall brightness: no flicker, no flashes faster than twice per second, red never flashes.
```

---

## Медленный фон

### 1. Обертоны на камне · выбивка, кольцо 1 · медленный, с полиритмом

**Идея.** Ночной камень с выбитой чашей и девятью кольцами; по каждому кольцу скользят две костяные искры, каждое кольцо на полоборота быстрее внутреннего — искры расходятся спиралями и раз за петлю встают в одну вертикаль: полиритм 1:2:…:9 за спиной.

Картинка:
```
Cup-and-ring petroglyph seen straight from above, filling a square frame: a central cup hollow, nine concentric rings and one straight groove from the cup up to the top edge, pecked into dark weathered rock. Every line is made of separate hammer-struck pits in loose clusters of two or three, never merging, never in a grid. Eighteen small round points of bone light rest in the grooves, two on each ring at 12 and 6 o'clock, forming one vertical line through the center. Faint low moonlight from the left grazes the pit rims; ash-grey mineral grain, dark moss green #3D4A3A in the cracks. No warm color, no red, no other carvings. The outer ring nearly touches the frame edge.
```

Движение:
```
The carved stone stays perfectly still; only the eighteen points of light move, gliding clockwise along their own rings, each ring at its own constant speed. Each ring runs faster than the one inside it: over the clip the innermost pair makes half a turn, the second ring one full turn, the third one and a half turns, and so on up to four and a half turns on the outermost ring. The points fan out into spirals, pass through cross and star shapes, and stand in one vertical line again in the last frame. The points stay small and steady, never blink, never leave their grooves; no ease-in or ease-out.
```

- **Модель и петля.** Кадр — FLUX 3.1 Image, quality, 2K, 1:1. Видео — Kling 4.5 Preview, 24 с, 1:1, исходник первым и последним кадром. Сначала черновик 480p: держат ли искры свои кольца и скорости. Удался — тот же дубль в 1080p (`draft_job_id`).
- **Если искры гуляют.** Девять точных скоростей модели вряд ли по силам (вывод). Тогда камень — картинкой без искр (убрать фразу про eighteen points), а 18 точек — в VJ-софте: кольцо k делает k/2 оборота за петлю.
- **Темп.** 24 с — 12 тактов при 120 BPM, 9 при 90. Вертикаль — раз за петлю, на начало фразы. Живее — 16 с.
- **Формат.** 1:1 для круглого экрана; на 16:9 камень по центру, поля чёрные.
- **Проверка.** Тепла 0, красного нет. Пары искр симметричны, поэтому полоборота возвращает пару на место — петля сходится. Кольца в слабом лунном свете — контраст мягкий; искры мелкие и не мигают.
- **Правка.** В картинку добавлены искры в вертикали: без них первый кадр не совпадал с описанием движения. 24 с вместо 16 — внешнее кольцо бежит медленнее.

### 2. Свет вынимают ножом · нож, кольцо 3 · медленный фон

**Идея.** Чёрная доска, через неё почти лёжа идут рваные костяные резы ножа, как небо на старой ксилографии; раз за петлю по ним проходит широкая пологая волна, как ветер по тёмной воде. Свет на экране — ровно то, что нож вынул из доски.

Картинка:
```
Woodcut night sky as an abstract full-frame pattern: a black-inked wood block crossed by long knife cuts lying almost level, tilted about ten degrees, at uneven spacing. Each cut is a ragged sliver of bone light that swells in the middle and tapers to a splintered point; some cuts break off and restart, edges chipped. Faint wood grain in the black between the cuts, specks of ash grey where the ink caught. One small lozenge of solid cinnabar #C23B2B, like a single piece of red glass, in the lower right third — the only color. Bold, widely spaced cuts; most of the frame stays black. Early woodcut print, slightly uneven ink roll, no crosshatching.
```

Движение:
```
One broad, slow swell passes through the knife cuts from left to right, like a gust of wind over dark water: where it passes, the cuts bow gently and open a little wider, then settle back exactly as they were. The swell enters at the left edge after the first second and leaves past the right edge before the last second; in the first and last frames every cut lies still. The wood block, its grain and the red lozenge never move; cuts never multiply, vanish or change their count.
```

- **Модель и петля.** Видео — Happy Wan Prime, 24 с, 16:9 (или 21:9, или DCI под кинопроектор), 4K, SDR по умолчанию, `generate_audio=false`, исходник первым и последним кадром. Пробу дешевле сделать в Happy Wan на 480p.
- **Опыт на гравюру** (не проверено): Anime Studio, стиль Woodblock Memory Cel, `fps` 12, `sound=false`, палитру не задавать, черновик 480p. Студия перерисует стартовый кадр в стиле — шов проверить.
- **Темп.** 24 с — 12 тактов при 120 BPM, 9 при 90. Волна раз за петлю, на шве штиль.
- **Формат.** 16:9; на 21:9 резы просто длиннее.
- **Проверка.** Тепла 0, киноварь — одно стекло. Резы неровные и редкие, волна идёт в одну сторону. Лежачие резы — слово автора 21.12 «Оставить резы».
- **Правка.** Вместо бесконечной волны со сдвигом ровно на период — одна волна от покоя к покою: исходник без волны иначе не стыкуется.

### 3. Занавес ещё не поднят · резец, кольцо 4 · медленный фон

**Идея.** Во весь экран — тяжёлый занавес, выгравированный резцом: линии толстеют в складках до бархатной тьмы и тонеют там, где их трогает единственная свеча; складки медленно ходят от сквозняка, а занавес так и не поднимут — музыкант играет перед ним.

Картинка:
```
A heavy stage curtain engraved with a burin, filling the frame edge to edge as a pattern: tall vertical folds drawn only with long parallel lines on black, the swelling lines of a 17th-century copper engraving. Each line is thin and bone on the crest of a fold and thickens toward the shadow until the deep folds close into velvet black; crosshatching only in the deepest shadow. The only light comes from one short plain candle near the bottom edge in the left third, without wax drips, its tiny flame solid amber #E28A3A — the only warm spot. The folds catch its light only in the lower third and fade upward into darkness, shown only by thinning lines. No stage, no rod, no tassels, no people, no photographic velvet, no sheen.
```

Движение:
```
A slow draft moves behind the curtain: the folds sway gently to one side and back once, the engraved lines bending with them, thickening where a fold turns into shadow and thinning where it turns toward the candle. The candle flame stays in place and steady, leaning slightly with the draft, never flickering. The curtain never rises, parts or opens. Smooth and heavy, no bounce.
```

- **Модель и петля.** Видео — MAGI-2, 16 с, 16:9, 1080p, `generate_audio=false`, исходник первым и последним кадром. Удачный дубль — записать seed и с ним править промт. Под 4K — Topaz Video 2160p.
- **Шов не сходится** — пинг-понг (вперёд-назад): разворот качания не виден.
- **Опыт на гравюру** (не проверено): Anime Studio, стиль Hatched Pose Opera, `fps` 12, `sound=false`.
- **Темп.** 16 с — один вздох сквозняка, 8 тактов при 120 BPM, 6 при 90. Спокойнее — 24 с.
- **Формат.** 16:9, вся задняя стена.
- **Проверка.** Тепла 1. Свеча простая, без потёков — анти-слоп `STYLE_LOCK`. Тенебризм кольца 4: резец по форме, бархатная тьма, один огонь. Полосы резца качаются, поэтому свет только в нижней трети — штриховка видна на малой части кадра.
- **Правка.** Свеча снизу по центру ушла в левую треть: в центре её закроет музыкант. Свет ограничен нижней третью.

### 4. Луна с потёками · киноварная луна · медленный фон

**Идея.** В пустой ночи справа вверху висит киноварная луна-оттиск: ущерб слева, светлый серп справа, три потёка медленно дышат, капли набухают и не падают; одно красное пятно над головой, остальное — тьма и редкий растр звёзд.

Картинка:
```
Vast empty night, deep flat black, no clouds, no landscape. In the upper right third hangs the moon as a flat print: a solid disc of cinnabar #C23B2B laid like a second ink plate, no highlights, no glow; its left part darker flat cinnabar as if in shade, a thin lighter crescent along the right edge. Three thin drips of the same red hang from its lower edge — short, long, short — each ending in a small round bead. The red plate is slightly off-register, so a thin bone outline of the disc peeks out on one side. Around it, a sparse strict grid of tiny bone star dots like an ordered halftone; the disc hides the dots behind it. The lower half of the frame is completely dark. Cheap office-copy print texture.
```

Движение:
```
The moon disc stays still. Its three drips slowly lengthen and shorten one after another — the long middle one, then the left, then the right — each bead swelling at the tip and drawing back up, never falling. Once during the clip the red plate drifts a hair to the left off its bone outline and slides back into register. The star dots never move or twinkle.
```

- **Модель и петля.** Видео — Seedance 2.6, режим `omni_reference`, `start_image` = `end_image` = исходник, 16 с, 4K, `bitrate_mode=high`, `generate_audio=false`.
- **Темп.** Фон между вещами, 16 с. Три потёка — три доли: ложится под вещи в 3/4.
- **Формат.** 16:9, луна в правой верхней трети, как в игре. 9:16 для боковых экранов — потёки длиннее.
- **Проверка.** Луна по канону с 20.12: ущерб слева, серп справа, три потёка, в счёт тепла не входит; тепла 0. Птиц нет (анти-слоп). Ничего не мигает, звёзды стоят.

## Ритм

### 5. Огонь обходит круг · кольцо огня · ритм

**Идея.** Кольцо огня сверху — мандала из шестнадцати завитков дыма; живой язык пламени один и обходит круг, завитки разгораются за ним по очереди, как шаги секвенсора, а в пустой середине стоит музыкант — внутри огня, как городок.

Картинка:
```
Ring of fire seen straight from above, a mandala on black: a ring of scorched earth with sixteen identical curls of smoke rising at equal intervals, all bending clockwise like the petals of a rosette, drawn in bone etched lines with ash-grey crosshatching. A thin, dim thread of cinnabar #C23B2B embers runs along the ring. At twelve o'clock stands one living flame — flat solid cinnabar tongues around an amber #E28A3A core, no halo — the only warm spot; the smoke curl above it is the brightest, the other fifteen stay dim. The middle of the ring is wide, empty and black. Strict radial symmetry, no figures.
```

Движение:
```
The single flame travels clockwise along the ring at an even pace, one full lap over the clip, and stands at twelve o'clock again in the last frame. Each smoke curl brightens softly as the flame passes beneath it and dims behind it, so the light steps around the ring like a sequencer, sixteen even steps per lap. The flame keeps its shape as it moves; the ring and the curls never rotate; the ember thread stays dim and steady. No sparks, no heat haze, no ease-in or ease-out.
```

- **Модель и петля.** Раскадровкой: FLUX 3 Video (в каталоге, не новинка), 16 с, 1:1, до 4K. Старт и конец — исходник, между ними 7 промежуточных кадров: язык на 1:30, 3, 4:30, 6, 7:30, 9, 10:30, завиток над ним светлее.
- **Промежуточные кадры** — правкой исходника: FLUX 3.1 Image (рамкой «перенести объект», маской) или Nano Banana 3 (маской). Ложатся ли они по времени ровно, не проверено.
- **Другой путь** — Kling 4.0: до 10 картинок вместе с первым и последним, до 4K. Простая проба без раскадровки — Kling 4.5, черновик 480p, но огонь может срезать круг.
- **Темп.** 16 с — завиток в секунду. BPM-синхронизация на 16 долей при 90–110 BPM (завиток на долю) или на 32 при 120 (на две доли).
- **Формат.** 1:1, музыкант помещается в пустую середину кольца.
- **Проверка.** Тепла 1: язык один — «костры не чаще одного на треть кадра»; дым — костяной офорт. Разгорается один малый завиток в секунду, общая яркость стоит. Ровно круг — петля сходится.
- **Правка.** 16 с вместо 10: разгорание раз в секунду, а не 1,6 раза.

### 6. Ротапринт не берёт огонь · барабан, кольцо огня · ритм

**Идея.** Во весь кадр катится барабан ротапринта в ровной сетке Байера — оборот за оборотом, копия за копией; посреди стоит сплошной язык огня, и барабан проходит мимо, не захватив его: огонь — единственное, что ротапринт не умеет повторить.

Картинка:
```
The drum of an office offset duplicator seen straight on, its matte curved surface filling the frame and turning away into black at the top and bottom edges. The drum carries soft abstract bands of tone printed only as a coarse ordered Bayer dither: a strict regular dot matrix, mostly ash grey, bone only in the brightest band, dark umber #26221C in the half-shadow, band edges crumbling into dots. In the center, in front of the drum, one tall tongue of fire the machine cannot print: flat solid cinnabar #C23B2B with an amber #E28A3A core, sharp-edged, no glow, no sparks; the dither stops cleanly at its edge. Worn, slightly crooked office copy, no brand marks.
```

Движение:
```
The drum turns toward the viewer at constant speed, exactly one full revolution over the clip: the dithered bands roll down across the frame and the same surface comes round again. The dot matrix stays regular and crisp as it moves. The flame does not move with the drum: it stays in the center and sways slowly, two calm breaths per clip, always solid, never dithered; the passing dots stop cleanly at its edge. No sparks, no smoke, no heat haze, no ease-in or ease-out.
```

- **Модель и петля.** Видео — Seedance 2.6, `omni_reference`, исходник первым и последним кадром, 8 с, 4K, `bitrate_mode=high` (мелкая сетка меньше страдает от сжатия — вывод), `generate_audio=false`.
- **Если сетка «кипит» или барабан тормозит у шва:** Video Deflicker (не проверено). Надёжнее барабан в VJ: вертикальная прокрутка сетки на один оборот за 8 с, огонь — отдельным клипом Higgsfield поверх, с ключом по чёрному.
- **Темп.** 8 с — оборот за 4 такта при 120 BPM (3 при 90), огонь делает два вдоха. Вдвое быстрее — оборот за 2 такта.
- **Формат.** 16:9; полоса 21:9 во всю ширину сцены. Если экран низко и музыкант закрывает центр — язык в правую треть.
- **Проверка.** Четыре краски ротапринта: ночь, умбра `#26221C`, пепел, кость (`NEUROSTYLE`). Тепло не растрируется; тепла 1. Сетка идёт в одну сторону, в основном пепельная, кость — только в светлой полосе.
- **Правка.** Сетка крупнее и пепельнее, барабан матовый — против «кипения» и блеска металла.

### 7. Круг от донышка · кольцевая подземки · ритм

**Идея.** Огромный неровный след кружки на плане — кольцевая линия с пятью засечками станций, рядом второй, неполный след с обрубком; кромка вздрагивает то тремя, то пятью волнами, как кофе в кружке на колонке: бас видно глазами, музыкант стоит внутри круга.

Картинка:
```
Seen straight from above: a near-black sheet of old paper with faint fibers. In the middle, one large uneven ring left by the wet bottom of a coffee mug, almost as tall as the frame: a crisp bone outer edge and a grainy halo of ash-grey dots thinning inward, exactly like a dried coffee ring, slightly lumpy. A thin graphite pencil line follows the edge, with five short perpendicular ticks at uneven intervals, like stations. On the left, a second, incomplete ring of the same shape survives only as one arc crossing the big ring; a short straight stub runs along this arc from the crossing and ends in a small crossbar like a buffer stop, and the stain ends where the stub ends. No mug, no drips, no labels, no numbers.
```

Движение:
```
Four times over the clip, at even intervals, the edge of the big ring shivers like coffee in a cup on a loudspeaker, though no cup or speaker appears: the first and third time it softly bulges into three lobes, the second and fourth time into five lobes, each time settling back to exactly its drawn shape. Small amplitude, about three percent of the radius. The pencil line and its ticks ride with the edge; the halo grain stays put; the incomplete arc, the stub and the crossbar never move. The ring is at rest in the first and last frames.
```

- **Модель и петля.** Видео — Kling 4.5 Preview, 8 с, 16:9, черновик 480p → тот же дубль в 1080p. Другой путь — MAGI-2 с seed.
- **Темп.** 8 с, четыре вздрагивания: тройка и пятёрка через раз, как бочка и малый. BPM-синхронизация на 4 такта — вздрагивание на сильную долю.
- **Формат.** 16:9, кольцо почти в высоту кадра; неполная дуга с обрубком — слева.
- **Проверка.** Пасхалка вагонетки v2 («Говорят, кольцевую линию нарисовал след кружки на плане»; в игре дрожь края в 3 и 5 волн). Без букв, цифр и чашки, тепла и киновари нет — как в пасхалках карты. Для сцены цвета переставлены: кромка костью по ночи. Каждое вздрагивание от покоя к покою, амплитуда 3 % радиуса.

### 8. Погашено · подпись и печать канцелярии · ритм

**Идея.** Лентой над головой бежит неразборчивая закорючка канцелярии — петли и пики, как звуковая волна; перо переписывает её снова и снова, а посередине кривой овал «ПОГАШЕНО» киноварью гасит линию и пристукивает на сильную долю.

Картинка:
```
Ultra-wide frame of deep flat black. Across the upper third runs one long horizontal band: a single continuous pen line looping and spiking like a seismograph trace — an illegible clerk's flourish with a long underline, no letters, no readable shapes. The trace is faint ash grey at the left end and freshest bone at the right end. Over the middle of the band sits a crooked oval stamp mark in cinnabar #C23B2B: a double oval ring with an empty inner band, blotchy uneven ink, pressed slightly askew and a little off the line; inside the oval the trace is dark, extinguished. Everything else is empty black. Ink texture.
```

Движение:
```
A small bright pen point enters at the left edge just after the first frame and travels steadily to the right, redrawing the very same trace in fresh bone ink; behind it the line slowly dries back toward ash grey. Under the oval stamp the fresh line goes dark, and at that moment the stamp gives one soft press: its red deepens and spreads a hair, then settles. The pen leaves past the right edge just before the last frame; no pen point is visible in the first or last frame.
```

- **Модель и петля.** Видео — MAGI-2, 8 с, 21:9, 1080p, seed. Под 4K — Seedance 2.6, `omni_reference`, 21:9, 4K.
- **Главный риск — буквы.** Если модель «пишет» подпись или слово в штампе — дубль в брак, тот же seed с усиленным «no letters».
- **Темп.** 8 с — один проход пера. BPM-синхронизация на 8 долей: печать посередине, на сильную долю второго такта.
- **Формат.** 21:9 лентой над головой; на 16:9 — та же полоса в верхней трети, низ пустой.
- **Проверка.** «ПОГАШЕНО» — овальный штамп киноварью, кривовато и мимо линии; слова в кадре нет, внутренний пояс овала пустой. Подпись «прочесть нельзя, никогда». Тепла 0.
- **Правка.** Перо не прыгает с правого края на левый в последнем кадре, а уходит за край и входит с другого: на шве пера нет, свежесть линии по краям совпадает.

## Нарастание

### 9. Кинескоп гаснет в клетку · шов 8→9 · нарастание и сброс

**Идея.** Кадр из строк развёртки, по строкам тянется снег, внизу дрожит полоса головок; к середине картинка схлопывается в линию и точку, из точки заново собирается клетками кодека — крупно, мельче, ещё мельче — и распускается в строки. Живая киноварная трубка не гаснет и не дробится.

Картинка:
```
Television raster as a pattern on black: the picture is built only from horizontal scan lines, every other line dark, tone made of short bone and ash-grey segments that form a broad soft field of light in the lower half, like the glow of signs under a dark sky. Video snow streaks along the lines; a thin band of rolling noise runs along the very bottom, like a worn tape's head-switching line. One straight horizontal neon tube in the lower third, right of center: solid cinnabar #C23B2B, crisp, no glow — the only color; beside it a few dead tubes as broken ash-grey segments. Coarse lines. No rainbow fringes, no RGB split, no pink or blue neon, no screen bezel.
```

Движение:
```
Seconds 0–6: snow drifts slowly along the scan lines, the noise band at the bottom trembles, once a single line slips sideways for a moment. Seconds 6–8: the picture slowly collapses vertically into one thin dim horizontal line, then into a small dot that fades out — two full seconds, never a flash. Seconds 8–12: from that dot the picture reloads as square compression blocks, very coarse, then finer, finer and finest, four calm steps of one second each. Seconds 12–16: the finest blocks melt back into interlaced scan lines, exactly as in the first frame. The cinnabar tube stays solid, crisp and still throughout: it never collapses, never blinks, never breaks into blocks.
```

- **Модель и петля.** Раскадровкой: FLUX 3 Video, 16 с, 16:9, до 4K. Кадры: исходник → он же → он же → тусклая линия → точка → мозаика исходника 64 → 32 → 16 → 8 пикселей → конец = исходник.
- **Мозаика** — фильтром «пикселизация» в любом редакторе, трубку оставить целой (маской): тепло не сжимается. Повтор исходника в начале держит строки дольше (вывод, не проверено).
- **Другой путь** — Kling 4.5 с секундами в промте, черновик 480p.
- **Темп.** 16 с — 8 тактов при 120 BPM, 6 при 90. Схлопывание на 6–8 с, сборка с 8-й — начало такта при обоих темпах. Удобно запускать вручную под сброс.
- **Формат.** 16:9; или 4:3 по центру с чёрными полями, как экран той эпохи.
- **Проверка.** Шов канона: «неон схлопывается в точку; „сейчас" входит прогрессивной загрузкой», блоки 8 → 4 → 2 → 1. Тепла 0, киноварь — одна трубка. Строки светятся только в нижней половине, схлопывание идёт 2 с без вспышки, шаги клеток по секунде.
- **Правка.** Убрано «мерцание строк» — это мерцание большой площади. Линия схлопывания тусклая. Трубка сдвинута вправо от центра, чтобы её не закрыл музыкант.

### 10. Утерян горизонт · за огнём · нарастание и отпускание

**Идея.** Через весь широкий экран — одна линия горизонта и далёкий огонёк; растр съедает линию, клетки растут на весь кадр и отпускают, горизонт собирается обратно, а огонёк всё время сплошной: брейнрот как билд и отпускание.

Картинка:
```
Ultra-wide frame of deep flat black. One thin bone horizon line runs across the whole frame about one third from the top. Far to the right on the horizon burns one tiny solid flame point — cinnabar around an amber #E28A3A core, the only warm spot. Above the line, empty black sky. Below it, the ground is a sparse strict ordered dither — small square dots of ash grey and dark moss green #3D4A3A in a regular Bayer-matrix grid — fading into black toward the bottom. Nothing else. Cheap office-copy raster texture.
```

Движение:
```
In the first half of the clip the raster eats the horizon: the line breaks into a dotted line from both ends, and the dots swell into a strict ordered grid that spreads up into the sky and down over the ground until the line is gone. At the midpoint everything holds still for a moment. In the second half the raster lets go: the squares shrink back to dots and the dots slide together into one clean horizon line, exactly as at the start. The tiny flame point stays solid, sharp and unrasterized the whole time. The grid grows and shrinks smoothly, never flickers or twinkles; at its peak it stays mostly dark ash grey, never a bright wall.
```

- **Модель и петля.** Видео — Seedance 2.6, `omni_reference`, исходник первым и последним кадром, 16 с, 21:9, 4K, `bitrate_mode=high`, `generate_audio=false`.
- **Под ручку MIDI** — клип в одну сторону, 8 с. Первый кадр — исходник, последний — пик растра: правка исходника в FLUX 3.1 Image (формат `match_first_image`) по строке `Same frame: the horizon line is gone, a coarse ordered grid of mostly dark ash-grey square dots covers the sky and the ground, the tiny flame point unchanged.` В хвосте движения убрать первую фразу. В VJ-софте позиция клипа — на фейдер: держишь — растр растёт, отпустил — горизонт возвращается. Или пинг-понг.
- **Темп.** Нарастание: первую половину играть под билд и резать на дропе; или фейдер.
- **Формат.** 21:9, горизонт на верхней трети, над головой; на 16:9 — тот же кадр с ночью сверху и снизу.
- **Проверка.** Бланк за огнём «Утерян горизонт. Нашедшему — вернуть»: «растр съедает линию», тепло не растрируется до последнего, «4 секунды покоя — отпустило». Тепла 1. На пике сетка тёмно-пепельная, не светлая стена; клетки растут плавно. Петля: линия → растр → линия.

---

## Не вошли (из 16) — и что оставить в запас

- **«Пластинка мира».** Тот же диск из девяти колец сверху, что «Обертоны», и запасные «Девять печатей». Девять техник и пять видов русла на одном круге в проекторе сольются, оборот надёжнее в VJ. В запас — река Гераклита одной бороздкой: «та же вода повторно не выдаётся», а петля выдаёт.
- **«За огнём».** Повтор «Утерян горизонт»: растр съедает линию, покой её собирает. Девять языков печати пятнами и сдвиг ровно на ширину кадра модель не удержит.
- **«Линейка становится иглой».** Частые полосы на весь кадр, меняющие направление, — самый рискованный узор для светочувствительных зрителей. Решётку ±30° модель тоже вряд ли удержит.
- **«Две копии».** Мелкая сетка точек на весь кадр в ИИ-видео мерцает сама, на проекторе и в камерах телефонов даёт второй муар. В запас как работа для VJ: две неподвижные крупные сетки из Higgsfield, одна сдвигается на шаг точки за петлю — муар точный и не кипит.
- **«Оборот листа».** Кот на экране за музыкантом выходит на сцену, а кот по канону «не выходит на сцену» (BOOK §4, разбор KRZ). Карта подземки уже есть в «Круге от донышка». В запас без кота: волна-эхолот от уголька раз в такт проявляет карандашные тоннели.
- **«Ладонь из крошки».** Эмблема, а не узор. Рассыпание и сборка частиц — ходовой приём видеомоделей, пепельные пылинки во тьме близки к прошлому «пеплу вместо снега». В запас — на финал, если нужна эмблема.

---

## Что нового в Higgsfield за месяц (22.11–22.12)

**Главное для петель.** С одинаковым первым и последним кадром теперь до 45 с за одну генерацию (Kling 4.5, Happy Wan, Anime Studio), в 4K — до 30 с у Seedance 2.6 и до 45 с у Happy Wan Prime. Кнопки «петля» нет ни у одной модели.

- **24.11 · MAGI-2** (Sand AI; запуск через Higgsfield, на сайте Higgsfield записи от 5.12 и 18.12). 4–30 с, только 1080p и 25 к/с, первый и последний кадр, seed. Для петель: до 30 с, удачный дубль повторяется через seed.
- **3.12 · FLUX 3.1 Image** (BFL; на Higgsfield в декабре, день не найден). 1K–4K, режим quality, маска, рамки для переноса объектов, `match_first_image`. Для петель: ключевые кадры с мелким штрихом и точные правки кадров раскадровки.
- **7.12 (в части источников 8.12) · Happy Wan и Happy Wan Prime** (Alibaba). 2–45 с, первый и последний кадр (не вместе с референсами). Happy Wan — до 1080p, Prime — до 4K, с кадром UHD и DCI; 4K в Prime добавили позже запуска, день не установлен. Для петель: самые длинные, в том числе в 4K. HDR не брать: проекторы и медиасерверы обычно в SDR (вывод).
- **8.12 · Nano Banana 3** (Google). Картинки 1K–8K (выше 2K — апскейл), SVG, прозрачный фон, раскладка на 2–9 слоёв отдельной моделью, кадры до 8:1. Для петель: ключевой кадр, слои для раздельного движения в VJ, длинные фризы.
- **14.12 · Kling 4.5 Preview** (ранний доступ). 3–45 с, 1080p, первый и/или последний кадр; черновик 480p дорисовывается в 1080p тем же дублем. Для петель: дешёвая проверка шва. 4K нет.
- **16.12 · Muse Video 2.0 и Muse Image 2.0** (Meta). У видео нет первого и последнего кадра, 720p, всегда со звуком — для петель не годится.
- **17–18.12 (анонс ByteDance 16.12) · Seedance 2.6 и 2.6 Flash** — теперь модель по умолчанию. 4–30 с; флагман до 4K, Flash до 1080p; первый и последний кадр только в режиме `omni_reference`, там же можно приложить фрагмент трека (`audio_references`); `bitrate_mode=high`. Для петель: 4K до 30 с. Подстроит ли движение под трек — никто не проверял.
- **Около 19.12 (день по одному источнику) · Anime Studio** (Higgsfield, рендер Kling 4.5). 3–45 с, черновик 480p → 1080p, первый и последний кадр, 8/12/16/24 новых рисунка в секунду, 92 стиля. Ближе к печати: Dry Ink Print, Woodblock Memory Cel, Hatched Pose Opera, Black Ink Grey Wash, Bright-On-Black Comic, Black And One-Colour. Для петель: ближе всего к гравюре в движении; стартовый кадр перерисовывается в стиле — шов проверять.

**Не подтверждено.**
- FLUX 3.1 Video (около 9–11.12): по одним источникам только первый кадр, по changelog и последний; в каталоге MCP её нет — есть старая FLUX 3 Video с промежуточными кадрами.
- Editing Room (около 21.11, дата только у aliteq): правка готового клипа по отрезкам, Relight. Шов после правки не гарантирован.
- Даты появления апскейла Topaz и ByteDance, FPS Boost, Video Deflicker, Topaz Hyperion 2.5 и стилей Genjutsu Restyle не найдены. Гравюры среди 21 стиля Restyle нет.
- Вне окна или по краю: Ideogram 4.6 и Ideogram Vector (19.11), GPT Image 2.6 с GIF и SVG (4.11), Kling 4.0 (октябрь; до 4K и до 10 ключевых кадров), Gemini Omni Flash 1.2 (5.11), GPU Harness с LoRA (13.11; гравюрной LoRA в витрине нет).

## Оговорки

- Ни один промт не проверен генерацией. Как модели ведут себя с одинаковыми кадрами, держат ли штрих, сетку и скорости — покажут короткие пробы на черновиках 480p.
- Changelog и блог higgsfield.ai из сессии не открывались: даты — по выдаче поиска и пересказам, параметры — по каталогу MCP на 22.12.
- Независимых сравнений моделей на гравюре и растре нет; рейтинги Higgsfield Arena ведёт сама Higgsfield.
- Список прошлых петель по оркестру в записях не нашёл; сверено по храмовым и по мотивам.
