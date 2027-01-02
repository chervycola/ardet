// ═══════════════════════════════════════
// ПРОБА В ОБЪЁМЕ — мир игры от первого лица, в одну краску с растром.
// Слова автора: «объём и вид, делай пробу границы городка и пустыни»; «давай на тестовом попробуем
// улучшить качество объектов — костра, шута, некоторых зданий».
// Отдельная страница: игру не трогает, но мир берёт её же — расстановку, рисунки, высоту земли,
// солнце и луну, слова осмотра. Собирается: node build.js --proto3d → build/proto3d.html.
//   два места: у костра в посёлке и граница городка с пустыней (клавиша 4);
//   земля    — сетка по world/relief.js;
//   вещи     — карточками лицом к идущему, рисунки — те же функции, что в игре;
//   объёмом  — костёр с живым огнём, W, Канцелярия, Каланча, дом №7 (формы из граней, models.js),
//              пилон с обелиском и стены (рисунок, выдавленный в толщину); клавиша 3 — сравнить с карточками;
//   вид      — НОЧЬ и КОСТЬ с растром, тепло сплошным пятном; клавиша 2 — растр по взгляду / по экрану / без;
//   сутки    — солнце и луна из world/sky.js (те же направления теней); клавиша 1 — вечер / ночь / день / утро;
//   распорядок — фигуры меняют занятие по суткам, ветру и тому, рядом ли странник (life.js); у W — свой ритм:
//              каскад, нож на пальце, у огня (от странника не зависит); клавиша 7 — ветер:
//              как есть / сильный / буря (погода игры: ясно, дождь, песчаная буря — только сила ветра, без самой погоды).
// Адрес (только для проверки, площадка адресных флагов не пропускает):
//   ?scene=fire|edge&x=&y=&yaw=&pitch=&phase=&mode=&vol=&ui=0&gale=0|1|2&fov=&tk= (шаг мира — остановить живое на кадре)
//   дом пробуждения (сцена wake — с неё вход): &wake=0 — без пробуждения; &door=1 — дверь открыта; &beam=sky — свет окна от луны неба пробы
// ═══════════════════════════════════════
import './shim.js';
import * as W from './world.js';
import { ZS, makeLevel, levelHeight, makeToneAt, toneCanvas, NR_FINE, nightRoadOf } from './terrain.js';
import { buildAtlas, warmLightPx, redMass } from './atlas.js';
import { extrude } from './solid.js';
import { archVolume, archDepth } from './archvol.js';        // объём постройки эпохи из плана набора (этап 2 плана моделирования)
import { blueNoise } from './noise.js';
import { Mesh } from './mesh.js';
import { fireStatic, fireLive, fireSparks, buildW, makeWSim, stepWSim, jugDrive, sitOf, balOf, SIT, BAL, FAR_W, buildBonePile, buildLog, buildSmallFire, BUILDS, BUILD_K, GROW, SHIFT, FOLK_GO } from './models.js';
import { FIGURES, buildFolk, folkOn, folkYaw, folkStill } from './figures.js';
import { KEEPER } from './q_beacon.js';                 // каланча: где на балконе стоит Маячник и куда повёрнут
import { buildTree, treeFoot, charredOf, TREE_SMALL } from './trees.js';
import { TOWN_BUILDS as TOWN_NEAR, radioLight, RADIO } from './town.js';
import * as SHOW from './playshow.js';                  // Театр Теней: сцена, скамья, фонарь; ?play= — репетиция (weave/THEATER_2027-01-01.md)
import { ruinFlags, ruinRowOf, thingBurns, ruinDark, ruinTargets, wholeStands, wholeStep, paragraphs, roofless, WHOLE, STAMPS, RUIN_KEEP, RUIN_ROWS, RUIN_IDS, RUIN_NO_DEED } from './ruins.js';   // что стоит на месте сгоревшего в городке
import { BURN, HEART, REACH, farF, landAt, burnAt, burnIn, laneOf, burnNow, burnsAt, aheadOf, firstIn, burnFlags, burnTick, handDue, noteHand, burnLay, burnBack, burnStay, ashAge, burnMem, burnShot, saveBurn, walkCell, noteKept, noteWoke, secsTo, cellKey, SIDES as FIRE_SIDES } from './burn.js';   // костёр растёт и медленно сжигает мир от середины (слово автора 27.12)
import { stops, gapTo, shutIn, stopsNear } from './ways.js';           // упоры под ногами: держит ли шаг, не заперт ли
import { secondSun, sun2Tick, sun2Age, sun2Warm, sun2Jolt, onIce } from './road_p9.js';                  // равнина, кольцо 9: свет, от которого тени обходят ноги
import { RISE, riseAt, footOf as solFoot, sparksOf, lightOf as solLightOf } from './solrise.js';   // огонь дошёл до Сола — он восходит
import { palFlames, palLights, palNear, CROSS } from './burnfire.js';   // кромка огня: низкий пал, свет, треск
import { underHull } from './underhull.js';             // висит, а не стоит: держит мачта, по снегу под корпусом ходят
import { burnVerts, partsOfForm, partOver, splitLong, burnW, BURN_END, cutAt, leftAt, KNEE, holdsTill, showsFrom, wallsOf } from './burnlook.js';   // как горит вещь: подписи вершин
import { ringBurns, ringShare, fieldStone, keepOfPlans, keepAt, colsLeft, MASSIF, lastWords } from './burnrings.js';   // что остаётся от эпох
import { DOOR_TRAIL, DOOR_WEST } from './doortrail.js';
import { MARKS, markThings, markFeet, turned, inMark } from './landmarks3.js';                        // приметы колец формами
import { quarterThings } from './quarter3.js';                                                     // квартал городка формами
import { quarterRuins, ruinFlyover, fallenSpruce, spruceStands } from './ruin_quarter.js';
import { KIT } from './ruinkit.js';                         // свежее ли пепелище: мох и чистый песок — позже
import { FAR_BUILDS, LK as LAKE } from './townfar.js';
import { HS, HOUSE_ROOM, houseInside, HOUSE_TARGETS, houseLights, houseBeam, DOOR_BLOCK, DUST, WAKE, wakeLid, wakeBlocks, wakeSway, doorUse, doorFree, headRoll, rollStep, LAID } from './wakehouse.js';
import { THINGS as HOUSE_THINGS, houseThings } from '../src/world/house.js';   // слова осмотра вещей дома — из игры
import { ROAD_A, PL_TIP } from './townroad_a.js';
import { ROAD_B, OV_JOIN } from './townroad_b.js';
import { FIELD_BUILDS } from './field.js';
import { FIELD2_BUILDS } from './field2.js';
import { FIELD3_BUILDS } from './field3.js';
import { FIELD4_BUILDS } from './field4.js';
import { RING_BUILDS } from './ringthings.js';          // формы к табличкам слоя: ключ таблички вместо имени места
import { flyDeck, flyPiers, flyoverPlan, flyAt } from './flyover.js';
const TOWN_BUILDS = [...TOWN_NEAR, ...FAR_BUILDS, ...ROAD_A, ...ROAD_B, ...FIELD_BUILDS, ...FIELD2_BUILDS, ...FIELD3_BUILDS, ...FIELD4_BUILDS, ...RING_BUILDS, ...WASTE_BUILDS, ...SKY_BUILDS];   // места городка, вставшие формой: ближний круг, дальний круг и земля, трасса на востоке, вещи колец
import { buildTrain, buildSteam, buildMachinist, trainPoint, TRAIN_K, TRAIN_CAB, TRAIN_STACK, TRAIN_FEET, buildDumpster, buildDumpsterLive, stepDemon, DUMP_FEET } from './wrecks.js';
import { timeOf, condOf, folkLife, easeTo, turnTo, workPhase, wMode, demonWind, clockStep, daylightOf, lampGain } from './life.js';
import { createRenderer, shadowMatrices, V3, lowKey, packHoles } from './render.js';
import { HAND, handAt, makeHand, handStep, slowed, flareOf, sinkOf, buildHand, buildCoal, handPose, bowl } from './ember.js';   // вернулся в горящий городок, достал руку — а в ней уголёк (слово автора 28.12)
import { BLACK, makeBlack, blackStep, blackLost, blackNote, blackRead, dotOf } from './blackout.js';   // браузер отобрал видеокарту: холст чёрный, а буквы живы (слово автора 28.12)
import { inkTone, INK_STRIDE } from './inktone.js';           // доля кости носителя кадра — штриху построек (render.js SOLID_FS bstroke)
import { RAISED, onArtery } from '../src/world/arteries.js';
import { ringAt, TOWN, RINGS, RINGS_D, FIRE_W } from '../src/world/disc.js';
import { waterAt } from '../src/world/lake.js';          // большое озеро и ручьи: вода не горит
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';
import { seamOf, isTender, SEAM_MEMORY } from '../src/world/potemkin.js';   // показуха: шов подделки — таблички колец, постройки эпох, места городка
import { placeStamp } from '../src/world/placeStamp.js';                      // печать места на бумаге осмотра: «кольцо 1 · юг · три огня»
import { breathAt } from '../src/render/breath.js';
import { gameOn, initShell } from './shell.js';        // игра в объёме: заглавная, музыка, связь (в листе пробы спит)
import { SEAM, seamKind, seamPace, seamFrame, mediumOf, mediumByName, patternOf, glitchClock } from './seam.js';   // шов между зонами и носитель эпохи
import { matterOf, shutOf, airOf, STONE, WOOD, STEEL, PLASTIC } from './matter.js';
import { makeTitleBurn } from './titleburn.js';        // титульный лист прогорает от кнопки FALL IN
import { eyeAt } from './sheetburn.js';
import { SPARED } from './spared.js';                // что огонь обошёл: целым или обгоревшим
import { woodOut } from './matter_wood.js';             // деревянное из общих наборов — своим: шатровая церковь, горящие столбы
import { EAT, LONG, makeTrip, gazeOf } from './eattrip.js';     // съел спорынью: ход (печать — grainprint.js, хлеб — way3_beard.js)
import { BEARD, MEAL } from './way3_beard.js';
import { GH, makeGhosts, cutsOf, sheetOf } from './eatghost.js';   // и сгоревшее, что он видит целым
import { autoOn, makeAuto } from './autorun.js';         // автобегалка (?auto=1): странник идёт сам, автор бросает в окно треки
import { makeStage, stageOn } from './stage.js';         // сцена (?stage=1): картина слышит пульт
import { weaveWith } from './render.js';
import { eatSound, threadsAt } from './eatsound.js';     // и как он слышит: крышка, голоса нитей, щелчок вместо шага, петух
import { LOOKS, lookOf } from './looks.js';             // рисовки колец: у места свой способ изображать (слово автора 29.12)
import { isMemory } from './burnwords.js';             // места памяти: их в любой рисовке печатает прежняя рука
import { plateOf, plateUnder, plateMix, misregAt, scratchUniforms, penDry } from './plate.js';   // пластина кольца и перо по суткам
import { skyProbeOf, skyProbe } from './sky.js';       // пробы Д1 и Д2 критики 22.12: небо костью днём, свой свет сумерек и рассвета
import { U5_TEXT, PLACE_U5, buildTicket, buildEmber, emberLight, EMBER, flareAt, GREET, knockWave, trainStep, trainLights, TRAIN, WHISPER } from './under.js';   // изнанка: движок, U5 метро
import { U7, U7_TEXT, PLACE_U7, STEAM, breathStep, frostStep, frostSpots, frostTime, FROST_R, dutyStep, dutyTalk, DUTY, capsuleLook, CIRCLE, circleStep, frostThin, STOVE_NEAR, STOVE_MEND, buildDuty, buildPuff, breathPuffAt, PUFF_LIFE, buildMeterDisc, buildWindowFrost } from './under7.js';   // U7 холодная жила
import { U2, U2_TEXT, U2_STATE, PLACE_U2, CACHE, cacheStep, cacheNear, TYPIST, typistStep, typistBehind, BLOOM, UPPER, bloomZ, diggerLights, upperAnswer, buildCacheDoor, buildTypist, buildCopy, buildBloom, buildDiggers } from './under2.js';   // U2 катакомбы и подполье (этап 4)
import { U4, U4_TEXT, U4_STATE, PLACE_U4, OFF, offStep, offInCut, cutLook, DEEP, deepStep, MINER, minerStep, minerTurn, minerLamp, inBeam, canaryStep, buildDoor, buildSignature, buildSpark, buildHiss, buildMiner, buildCanary, buildScribe } from './under4.js';   // U4 убежище и дно (этап 5)
import { U1, U1_TEXT, U1_STATE, PLACE_U1, nileLevel, cistIn, skyDay, skyLightK, cistSeeR, buildSky, buildCurtain, buildPalm, buildShadow, palmStep, PALM, shadowStep, CURTAIN_UP, COPY_LAMPS } from './under1.js';   // бездна: ход крипты U1, цистерна нилометра, пещера ладоней (этап 6.3–6.4)
import { U6, U6_TEXT, PLACE_U6, zw as mossZ, fy as mossFy, mossDry as mossDryOf, dryReach, heartInit, heartStep, growInit, growStep, emberCircle, emberBoost, abyssEmber, dreamP, buildMossLife, ONK_STATE, buildOnkPlate, buildOnkCover } from './under6.js';   // бездна: ход мха U6 (этап 6)
import { drawMossDream, setDreamPalette } from '../src/render/mindfx.js';   // сон в ходе мха — путешествие по границам рассудка (слово автора 23.11)
import * as USND from './undersound.js';                // звук изнанки (без музыки)
import { AIR } from './skyair.js';
import { faceWarm } from './sunface.js';                 // лицо красного полудня считается загодя
import { SKY_BUILDS, SKY_THINGS, SKY_ROWS, SKY_ARCH, SKY_SPOTS, SKY_DRY, SKY_TIPS, wants } from './skythings.js';   // вещи отвечают погоде
import { blind } from './skyui.js';
import { makeWet } from './wetsheet.js';                // капли на листе в руках
import { copyLines } from '../src/world/clauses.js';    // корешок купона — в описи
import * as NSND from './noonsound.js';                       // красный полдень на слух: сердце, голос и мир, что смолкает по одному
import * as SKYS from './skysound.js';
import { poolAt } from './rainfall.js';
import * as SKYG from './skygame.js';                   // погода: дождь и красный полдень (weather.js, rainfall.js, sunface.js; weave/SKY_3D_2026-12-31.md)
import * as OSND from './oversound.js';                 // звук наверху: ветер, шаги, костёр, дверь, бумага, даль, Сол (weave/REST_SOUND_2026-12-28.md §2)
import { deedSound, downSound, coalSound } from './deedsound.js';   // какой звук у какого дела
import { surfaceAt } from '../src/world/surface.js';     // что под ногой — то же, что у прежней игры
import { REST, makeRest, restStep, restSay, lineAlpha, jitterFrom, mossStep, makeGaze, gazeStep, fovCut, placeAtHand, whisperSpot, whisperStay, whisperBox, clearOf, WORDS } from './rest.js';   // покой: что мир отвечает стоящему
import { mossWork, paintMoss } from './glassmoss.js';   // мох на стекле
import { pickIdle, isLentaLine, setSeen, announce } from '../src/world/idle.js';   // строка под ногами: словарь и правила прежней игры
import { WHISPERS } from '../src/world/whisper.js';     // что шепчут места — слова прежней игры
import { quietVoice } from '../src/world/quietSound.js';   // тихая вещь отзывается проходящему
import { digitalState } from '../src/render/digital.js';   // слово ленты дрожит цифрой
import { ghostSeed } from '../src/render/ghost.js';
import { CART, EGGS as CART_EGGS, makeNet, openSet, footOf, cartState, cartStep, placeCart, cartPos, stationUnder, viewOf, ringUnder, discover, stickKeys, ringS, walkAdd, walkPack, walkUnpack } from './cart.js';   // вагонетка: сеть-граф, ход, круг, стрелки, станции (план подземки; вторая редакция — слово автора 21.12)
import { makeCartMap, scorchDepth, CODE as CART_CODE, lightR as cartLightR, STYLES as CART_STYLES } from './cartmap.js';   // карта вагонетки: рисунок в буфер кодов, печать — тем же оттиском
import { eggState, eggKnock, eggTick, catPath, NICHE as CART_NICHE, CAT as CART_CAT, RINGK as CART_RINGK, WET as CART_WET } from './carteggs.js';   // пасхалки вагонетки: пятно-след, звон по кольцу, «раз — потом два», кот, ниши, эхо тупика
import { FIRE_ID, makeEdge, edgeStep, edgeBlocked, edgeWalk, outwardAt, fireOpts, fireDo, fireLeave, fireLook, openTonight, edgeMem, saveEdge, noteFall } from './edge.js';   // край: партия с W, проход, огонь держит (слово автора 23.12)
import { makeRot, rotStep, rotPull, calmOf, fallsAt, leftTo, slowAt, wadeAt, slideAt, FALL, FALL_SAY, fallView } from './rot.js';   // за огнём: распад, лента тянет, песок, падение
import { rimFlames, rimLights, rimCovers, rimPass } from './rimfire.js';   // огонь кольца вблизи — стеной языков
import { makeEdgeW, edgeWStep } from './edgew.js';       // W ещё раз, незадолго до падения: носится вокруг, как собачка
import { tick } from '../src/core/time.js';
import { EDGE_W_SAY, drawSay, drawFallWords } from './fall.js';      // реплика W и подпись падения — точками поверх распада
import { makeMarginGame, ELEM as PAGE, PAPER_SUN } from './margingame.js';   // за огнём во второй раз — тетрадь (weave/MARGIN_ROT_2026-12-31.md)
import { drawPull, nightUnder, saveRun, loadRuns, warmPull, pullSound, journalAfter, makeFlip, demoRuns, RUNS } from './marginfall.js';   // кадр уходит в угол страницы; память хода; уголок журнала дома
import * as MSND from './marginsound.js';
import { WASTE_BUILDS, wasteScatter } from './waste.js';   // вещи пустоши юга — формами; кости и треснувшая корка в ложбинах
import * as TALK from './talk.js';                      // разговоры: те же реплики и порядок, что у прежней игры (протокол беседы)
import * as DEEDS from './deeds.js';                    // дела у мест: сцена канона, отклик вещи без слов
import { FOCUS, focusCone, focusScore, fromSide, isTap, keyForWorld, keysLine, keysLineOn, paperScroll, lockOnKey, lockLost, lockJump, pageHeld, paperAway, paperKept, paperBack, wheelState, wheelBack, wheelPx, downNow, typo, textSign } from './ux.js';   // ввод и бумага: фокус, касание, клавиши, строка клавиш (прогоны UX 21.12); мышь, лист, спуск, типографика (критика 22.12)
import { HEAR, STEPS, heardStep, radioTk } from './heard.js';  // мир слышит музыку — не всегда: когда она сделала шаг или когда странник остановился
import { makeEar, earPart, earWork, earAhead, earLook, spellAt, silence } from './ear.js';   // и слышит её загодя
import { isLiaisonOpen } from '../src/ui/liaison.js';   // строка записки открыта — мышь отпускает оболочка (shell.js): это не Esc
import { WALL, WALL_SIDES, wallMap, wallEnv, placeAreas, inkWall, wallAt } from './wallhand.js';   // где у постройки эпохи есть место надписи
import { inkOfArch } from './epochink.js';   // надписи эпох: чем и как их делали люди своего времени (слово автора 29.12)
import { wallRows, wallShown, wallWhere, _revealNow as wallRead } from '../src/world/inscriptions.js';
import { makeWalk, walkStep, loadFirst, saveFirst } from './firstwalk.js';   // тихая запись первого пути от двери к костру
import { chainsOf, freeOf, clearing, buildIron, polesOf, wiresOf, SKY, HOOKS as CROOKS } from './skyline.js';                                                 // опоры и провода колец 6–8
import { buildStone, stoneRuns } from './skystone.js';                                                      // акведук, аркады, эстакада, труба реки
import { boxOf, midOf, outOf, fineAt, nearOf, ACROSS } from './loadbox.js';   // сколько мира собрано вокруг
import { firesFrom, lampOf, beaconAt, beaconRow, inkOf as beaconInk, homeView, grandFrom, flareRow, PALE, aimFlare } from './beacons.js';   // огни на горизонте
import { CELLARS, LEAST, climbOf, farOf, stationsFrom, seatOf, mouthOf, stopOf, passOf, boardHold, arriveKind, arriveHold, murmursAt, revealAt } from './carttrip.js';   // поездка: посадка, стоянка, выход
import { HATCHES, REST as LID_REST, buildLids } from './way_under.js';                                             // люки на линию внутри подземелий
import { WAY_THINGS, WAY_BUILDS, DOORS, DOOR_REACH, standOf } from './cartways.js';                   // входы в подземку у построек (план вагонетки §6)
import { fiveHush } from './way3_five.js';                                  // у столба мир стихает
import { TALLY, buildTally, PATH_THINGS, PATH_BUILDS, PATH_KEYS, filHome, sparedAt } from './pathways.js';      // вещи путей идей: молчат, понятны глазами
import { PRESS, hit as hitAt, sound as soundAt } from './roadkit.js';
import { nodAt } from './roadkit.js';                    // веки по воле вещи: кто считал овец, тот уснул (way3_sheep.js)
import { makeNodUi } from './nodui.js';
import { makeRide } from './ride.js';                    // дело F у вещей путей и ход, когда странника ведёт вещь
import { SHEET as PAPER_GRAIN } from './soundgrain.js';
import { POST, POST_KEY, LETTERS, postMem, letterOf, dueIn, deliverPost, boxPages, readPost, savePost, loadPost, skyClear, skyQuiet } from './post.js';     // письма: правила и память
import { makePostGame, postFlag } from './postgame.js';                                                  // ход одного письма
import { NOTES_KEY, TOTAL as NOTES_ALL, noteMem, noteNo, loadNotes, textOf, SCRAP_AT } from './scraps.js';                                // записки городка: память и слова
import { makeScraps, notesFlag, scrapScene } from './scrapgame.js';                                         // и их ход
import { makePlan, makeTrace, reliefOf, TRACE, DRAWN } from './plan.js';                              // план местности: лист 1 по клавише M
import { makeOpis, rainCame, rainDue } from './opisform.js';                                                                   // бланк «Опись найденного»
import * as PSND from './postsound.js';                                                                     // чем письма слышно
import { buildAdds, reachOfWall, toWall, fromWall, planAt, planK, onWall } from './archadds.js';              // прибавки к постройкам эпох: знак на блоке, рука на стене
import { warmBox, facePoint, windowDepth, faceZAt, girthAt, buildTulip, planeStep, planeShake, PLANE } from './tulip.js';   // чёрный тюльпан на кухне: вещь без слов
import { SHEET, hourOf, lampLit, atPhase, bodyOf, lampsOf, hasCandle, hasLamps, printCard, intoSheet, changed, cut, printKey, fresh, due, mipsOf } from './sheet.js';   // лист рисунков по часу: лампы горят в свой час
import { R as RES, residentsNow, EXAM_SIT } from '../src/world/folkResidents.js';   // дела жителей: их шаг мира ставит объём
import { worldClock } from '../src/world/sky.js';
import { nameOf, personOf, PLACE_OF } from '../src/world/names.js';   // имена по знакомству: до «W.» — пустая строка
import { hasSignature, signatureSVG, getStrokes } from '../src/ui/signature.js';   // подпись свидетеля на полях протокола
import { RESIDENT_TEXT, cubits } from '../src/content/folk_residents.js';   // смотритель нилометра: реплика с уровнем разлива
import { useTexts } from '../src/world/useActions.js';   // обороты табличек и изнанки построек — их получает тот, кто обошёл
import { RELOOKS } from '../src/content/relooks.js';
import { noteLook, noteUse, relookText, saveRelook, loadRelook, lookCount, wasUsed } from '../src/world/relook.js';   // повторный осмотр — точнее первого (слово автора 23.10)

const $ = id => document.getElementById(id);
const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
SHOW.playFlags(Q);                                       // ?play= — ночь, театр, целый городок (playreh.js); без него адрес как есть
const qn = (k, d) => { const v = Q.get(k); return v !== null && v !== '' && !isNaN(+v) ? +v : d; };
const nextFrame = () => new Promise(r => { const id = requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 100); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const GAME = gameOn();                                 // лист игры (build.js --ardet3d): мир ждёт за заглавной, кнопки пробы убраны
const RECENTER = 2400;                                 // запас: мир дособирается при смене зоны (кольцо или сторона), это — подстраховка
// и к северу, и к югу — раньше: второй ярус земли (loadScene) кончается в 2160 ед., дальше третий, с клеткой 160 × 80 ед. и точкой
// полотна в 16: земля под ногами расходилась с рельефом, а ночью дорога пропадала. Городок от южных ворот до северных — 2050 ед.:
// черта за ним, и по пути через городок мир не дособирается
const RECENTER_Y = 2060;
// сколько мира собрано вокруг и где у него середина (loadbox.js): кольцо — целиком, вокруг середины своей дороги; городок и за огнём — как были
let BOX = boxOf(0), FROM = [0, 0]; const farOff = (dx, dy) => (BOX.shift ? outOf(BOX, dx, dy) : Math.hypot(dx, dy) > RECENTER || Math.abs(dy) > RECENTER_Y);
// зона мира: кольцо (0 — городок, 1–9 — эпохи, 10+ — за огнём) и сторона (south, north, east, west, plain)
function sideOf(x, y) {
  if (x > TOWN.x1 && y < TOWN.y0) { const a = Math.atan2(TOWN.y0 - y, x - TOWN.x1) / (Math.PI / 2); if (a > 0.2 && a < 0.8) return 'plain'; }
  const dn = TOWN.y0 - y, ds = y - TOWN.y1, dw = TOWN.x0 - x, de = x - TOWN.x1;
  const m = Math.max(dn, ds, dw, de);
  return m === dn ? 'north' : m === ds ? 'south' : m === dw ? 'west' : 'east';
}
// кольцо огня — порог, а не место (weave/EDGE_FALL_2026-12-23.md §3): своего шва у него нет, мир в нём — тот, откуда вошёл. Вышел из
// огня наружу — один шов в пустыню; вернулся за внутреннюю кромку — один шов в девятое кольцо
const RIM = RINGS + 1;
// Шов между эпохами занимает две с половиной сотни единиц пути, и всё это время вещей за чертой толком не видно. Где рядом с кромкой кольца стоит вещь дороги, черта сдвинута на пустой отрезок:
// наружу эпоха меняется раньше, назад — ещё за кромкой, и к вещи кадр уже собран с обеих сторон; миновал вещь — ещё сотню единиц кадр цел. Сам мир не сдвинут — только шов, печать, трек и счёт пройденного
// у кромки кольца n: [идёт наружу, идёт назад] — на сколько единиц черта дальше кромки (минус — ближе к городку)
const LINES = { north: { 2: [-330, 0], 3: [0, 190], 6: [-215, -60], 7: [-240, -60], 8: [-240, 0] }, west: { 3: [110, 270], 4: [0, 250], 5: [-100, 0], 6: [-140, 0], 7: [130, 400], 8: [30, 255] }, east: { 1: [0, 150], 3: [-240, 0], 5: [-120, 0], 6: [-120, 150], 7: [-230, 0] }, south: { 2: [0, 200], 6: [-330, 0], 7: [90, 420], 8: [20, 450] }, plain: { 1: [-120, 0], 3: [-230, 0], 4: [-290, 0], 5: [0, 240], 6: [0, 240], 7: [-150, 50], 8: [10, 340] } };
// Черта с памятью. ring — эпоха, что показана; vr — насколько путь ведёт от городка, а не вдоль кольца: свою черту проходят ходом наружу или назад, а вдоль неё можно идти сколько угодно.
// Сменилась эпоха у кромки (hot) — обратно у той же кромки она сменится, когда странник прошёл ещё ROAM пути (way) и идёт в ту сторону, или ушёл за все её черты на LET_GO: кто топчется у черты, того мир не дёргает.
// Сдвиг живёт у самой дороги (ROAD_BY): в поле и на стыке сторон черта одна — кромка кольца
const strip = { ring: 0, hot: 0, way: 0, d: 0, x: 0, y: 0, vr: 1, south: 0, gate: false }, LET_GO = 380, ROAM = 900, ROAD_BY = [90, 220], ALONG = 0.35, SIDE_BY = 140, roadPts = {};
function roadAway(side, x, y) { const P = roadPts[side] ||= (W.arteryLines.find(l => l.id === 'road:' + side) || { pts: [] }).pts; let m = 1e12; for (const p of P) { const q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (q < m) m = q; } return Math.sqrt(m); }
// черты кромки n в этом месте: наружу, назад, ближняя к городку и дальняя (среди них и сама кромка)
function linesAt(n, side, x, y) { const e = W.D.RING_EDGE[n], l = LINES[side] && LINES[side][n]; if (!l) return [e, e, e, e]; const u = Math.max(0, Math.min(1, (roadAway(side, x, y) - ROAD_BY[0]) / (ROAD_BY[1] - ROAD_BY[0]))), near = 1 - u * u * (3 - 2 * u), a = e + l[0] * near, b = e + l[1] * near; return [a, b, Math.min(e, a, b), Math.max(e, a, b)]; }
function lineStep(x, y, fresh = false) {
  const q = strip, d = W.D.warpedDist(x, y), r = ringAt(x, y), side = sideOf(x, y), s = Math.hypot(x - q.x, y - q.y), jump = fresh || s > 300;
  if (jump) { q.vr = 1; q.south = 0; q.gate = false; } else if (s > 0) { const k = 1 - Math.exp(-s / 60); q.vr += ((d - q.d) / s - q.vr) * k; q.south += ((y - q.y) / s - q.south) * k; q.way += s; }
  q.d = d; q.x = x; q.y = y;
  if (r < 1 || r > RINGS) { q.ring = 0; return; }                                        // городок и кольцо огня эпох не знают: память с чистого листа
  if (jump || !q.ring || Math.abs(r - q.ring) > 1) { q.ring = r; q.hot = 0; for (const n of [r - 1, r]) if (n >= 1 && n < RINGS) { const [a, , lo, hi] = linesAt(n, side, x, y); if (d > lo && d <= hi) q.ring = d > a ? n + 1 : n; } return; }
  for (const n of [q.ring, q.ring - 1]) {                                                 // кромка впереди и кромка за спиной
    if (n < 1 || n >= RINGS) continue; const [a, b, lo, hi] = linesAt(n, side, x, y), out = q.ring === n;
    if (q.hot === n && q.way > ROAM) q.hot = 0;
    if ((out ? d > hi + LET_GO : d <= lo - LET_GO) || (q.hot !== n && (out ? (d > a && q.vr > ALONG) || (d > hi && q.vr > -ALONG) : (d <= b && q.vr < -ALONG) || (d <= lo && q.vr < ALONG)))) { q.ring = out ? n + 1 : n; q.hot = n; q.way = 0; return; }
  }
}
// у ворот городка своей черты нет: эпох он не знает. Но за южными, в ста с лишним единицах, стоит круглая стена (way3_walled.js), и пробегавший мимо видел её рассыпанной. Кто идёт этой дорогой
// наружу, у того эпоха меняется ещё в городке, за GATE единиц до ворот; передумал и вернулся — городок как был. Домой черта прежняя, у самых ворот
const GATE = 130;
function gateSeen(x, y) {
  const q = strip, T = W.D.TOWN, d = T ? T.y1 - y : -1; if (d < 0 || d > GATE + 170) return q.gate = false; const by = roadAway('south', x, y);
  return q.gate = q.gate ? by < ROAD_BY[1] : d < GATE && by < ROAD_BY[0] && q.south > 0.55 && curZone.ring === 0;
}
function ringSeen(x, y) { const r = ringAt(x, y); return strip.ring && r >= 1 && r <= RINGS && Math.abs(r - strip.ring) <= 1 && Math.hypot(x - strip.x, y - strip.y) < 300 ? strip.ring : r; }
// и сторона света у стыка — прежняя, пока до неё рукой подать
function sideSeen(x, y) { const s = sideOf(x, y), c = curZone.side; if (s === c || !c || c === 'town') return s; for (let k = 0; k < 8; k++) if (sideOf(x + Math.cos(k * Math.PI / 4) * SIDE_BY, y + Math.sin(k * Math.PI / 4) * SIDE_BY) === c) return c; return s; }
function zoneOf(x, y) { const r0 = ringSeen(x, y); if (r0 === 0 && gateSeen(x, y)) return { ring: 1, side: 'south' }; const r = r0 !== RIM ? r0 : curZone.ring > RIM ? RIM + 1 : RIM - 1; return { ring: r, side: r >= 1 ? sideSeen(x, y) : 'town' }; }
let curZone = { ring: -1, side: '' };
// край и то, что за ним (edge.js, rot.js, edgew.js). Ключи снимков (в игре не задаются): ?edge=open — проход лежит; ?rot=0.7 — распад;
// ?fall=2.1 — падение на этой секунде (&fallAs=ice|lake|junk — в другой стихии); ?edgew=run — W бежит перед глазами
const EDGE_Q = Q.get('edge') === 'open', ROT_Q = Q.get('rot') !== null && Q.get('rot') !== '' && !isNaN(+Q.get('rot')) ? clamp(+Q.get('rot'), 0, 1) : null;
const FALL_Q = Q.get('fall') !== null && Q.get('fall') !== '' && !isNaN(+Q.get('fall')) ? Math.max(0, +Q.get('fall')) : null, FALL_AS = ['sand', 'ice', 'lake', 'junk', PAGE].includes(Q.get('fallAs')) ? Q.get('fallAs') : null;
const EDGEW_Q = Q.get('edgew') === 'run';
// съел спорынью (слово автора 1.01: «Ставить спорынью»; замысел — weave/SPORYNYA_2026-12-31.md): ход — eattrip.js, хлеб — way3_beard.js, печать точками — grainprint.js. Ключи снимков: ?eat=0…1 — мир рассыпан настолько и так
// стоит; ?eat=go — только что съел, пусто шесть секунд вместо пятидесяти
const AIRY = new Set(['ar_108']);                         // висит, а не стоит (дирижабль у мачты, underhull.js): держит только то, что есть на высоте тела, — под ним ходят
const EAT_GO = Q.get('eat') === 'go', EAT_Q = clamp(qn('eat', 0), 0, 1), TRIP = makeTrip(), eatNow = () => Math.max(EAT_Q, TRIP.k);
// сгоревшее целым (eatghost.js): список того, чего огонь не оставил, кладёт сборка сцены (loadScene, log.parts); ?ghost=1 — показать призраков прежней печатью, чтобы сравнить с несгоревшим
const GHOST = makeGhosts({ R: () => R, now: () => performance.now(), eye: () => [S.x - CX, (S.y - CY) * ZS], limit: () => (black.thrift > 0 ? GH.LIMIT.thrift : TOUCH ? GH.LIMIT.phone : GH.LIMIT.desk) * 1e6, lights: () => lights, relit: () => { if (sheet && !UND) sheet.points(sheet.hour); } }), GHOST_Q = Q.get('ghost') === '1';
const ghostStep = ms => { const was = SPARED.whole; SPARED.whole = true; try { return GHOST.step(ms); } finally { SPARED.whole = was; } };      // лепится мир до огня
const edgeSt = makeEdge();
let rot = makeRot(), edgeW = makeEdgeW(edgeMem.falls + 1), edgeWOut = null, edgeWSaid = -1e9, rimOn = false, wordsShown = false;
const edgeWMesh = new Mesh();
let edgeWSim = null;
// носитель там, где собран мир; у огня девятое кольцо загодя начинает плыть, как за огнём
const DRIFT = 5;                                          // место веса drift в восьми числах носителя (seam.js MEDIUM_KEYS)
function mediumHere() { const m = mediumOf(ringQ()); if (MED_Q === null && !UND && curZone.ring === RINGS && edgeSt.near > 0) m[DRIFT] = Math.max(m[DRIFT], 0.5 * edgeSt.near); return m; }
// шов (seam.js): кадр распускается → изнанка, пока мир собирается → сборка; lastF — последний кадр, по нему печатается изнанка
let seam = null, lastF = null, worldF = null;            // worldF — последний кадр мира: на нём примеряют рисовку следующего кольца (loadScene); у листа карты ни света, ни глаза нет
const medBuf = new Float32Array(16);                    // носитель: новый (0–7), прежний (8–15)
// луна — киноварной плашкой с потёками, как в плоской игре, на всём диске (слово автора 20.12, вопрос 3 записки о рисовке
// эпох: «единственный красный», в счёт тёплых пятен кадра не входит, огни на земле не гасим; proto3d/moon.js).
// ?moon=bone — прежняя костяная, как на эталоне мира (G0_1_v2_dark): для сравнения. Солнце — костью всегда (moonInk ниже);
// ущерб плоской игры по левому краю диска — у луны любой краски, у солнца нет (moonCut ниже)
const MOON_INK = Q.get('moon') === 'bone' ? 0.4 : 0.8;
// ночная дорога — Г7 прогонов UX 21.12 (weave/UX_GAMEDEV_2026-12-21.md): ночью, в сумерки и на рассвете от дороги
// оставались одни горизонтали. Теперь земля ночью печатает полотно дорог: кромки линией горизонталей и полотну своя светлота —
// both, вид по умолчанию (слово автора 22.12 — «Полотно и кромки»); днём кадр тот же. Флаг — для сравнения: ?nightroad=edges —
// одни кромки, surface — одна светлота полотна; ?nightroad=0 (и off, none) — прежний кадр без ночной дороги; both и любое
// другое слово — как без флага (terrain.js nightRoadOf и toneCanvas, render.js TERRAIN_FS)
const NIGHT_ROAD = nightRoadOf(Q.get('nightroad'));
// кольца 1–3 печатаются своими носителями (выбивка, тессера, нож) — веткой узора (номер и параметры, seam.js); слово автора
// 20.12, вопрос 1 записки о рисовке эпох. ?carriers=0 — прежняя общая гравюра колец 1–3 (кадры «было — стало»)
const CARRIERS = qn('carriers', 1) > 0;
const patBuf = new Float32Array(8), PAT0 = [0, 0, 0, 0];   // ветка узора: новый носитель (0–3), прежний (4–7)
// штрих построек держит тон носителя кадра (proto3d/inktone.js): доля кости нового и прежнего носителя — тем же шейдеру
// построек, что и оттиску (выше строки шва — новый); у ножа — по низкому ключу кадра
const inkBuf = new Float32Array(2 * INK_STRIDE);
const patOf = ring => patternOf(ring, CARRIERS);
const MED_Q = Q.get('med') !== null && Q.get('med') !== '' && !isNaN(+Q.get('med')) ? clamp(Math.round(+Q.get('med')), 0, 11) : null;   // ?med=7 — носитель кольца (для снимков)
// кольцо носителя, ветки узора и пластины — одно на троих: ?med= или то, где собран мир. И на шве: иначе посреди шва носитель
// и ветка уходили к настоящему кольцу, а пластина стояла на ?med=. Шов и его звук — по настоящей зоне (curZone)
const ringQ = () => MED_Q !== null ? MED_Q : curZone.ring;
const SEAM_Q = (() => { const m = /^(unravel|under|turn|assemble):([\d.]+)$/.exec(Q.get('seam') || ''); return m ? { stage: m[1], k: +m[2] } : null; })();   // ?seam=under:0.7 — такт шва на снимке
// изнанка (under.js): пока странник внизу — UND; карман (билет «до колодца. туда.») помнится в браузере
let UND = null;
const UNDER_Q = ['u5', 'u7', 'u2', 'u4', 'u6', 'u1'].includes(Q.get('under')) ? Q.get('under') : null;   // ?under=u5 | u7 | u2 | u4 | u6 | u1 — сразу вниз (для снимков и проверок)
const UNDER_FROM = Q.get('from') === 'east' ? 'east' : 'west';                          // ?from=east — в катакомбы со стороны собора
// вагонетка (план weave/UNDERGROUND_CART_2026-12-19.md; этап 0 — слово автора 21.12: «вагонетка!»; вторая редакция — развилки,
// неровное кольцо, пасхалки): ?cart=1 — сразу карта, без входов и выходов, дальние станции закрыты, пасхальные ветки — только
// найденные (карман); ?cart=all — открыты все станции и видны все ветки (обе картины для автора). Без флага карты нет — cart
// остаётся null, и игра идёт, как шла. Для снимков: &cartAt=W:5200 (ребро и ед. от его начала: W N P E S — трубы от узла, NP PE ES
// SW WN — дуги кольца по часовой, plat:W — платформа, spur:pit, egg:loop…), &cartDir=-1, &cartV=300 (ход), &cartHold=1 («вперёд»
// держат), &cartKnock=0.8 (стук столько секунд назад), &cartT=200 (секунд под землёй — свет тускнеет), &cartBlade=sw:nilo:1 (перо
// стрелки «в руке» — в положение 1, по устьям слева направо), &cartFound=stub,loop (ветки найдены), &cartCalm=4 (рычаг стоит, с).
// Пасхалки (carteggs.js): &cartRing=7 (стукнули на кольце столько с назад — черта звона в пути; к ≈14 с — возврат), &cartWet=0.75
// (у затопленного подвала ответили «раз — потом два» столько с назад — волны от подвала), &cartCat=2 (кот вышел столько с назад: идёт
// 1,5 с, дальше сидит, моргает на 1,2–1,7 с сидения; &cartCatFrom=-1 — из-за спины, &cartCatSide=-1 — другим боком, &cartCatFlee=0.2 —
// отскочил столько с назад), &cartTwitch=1 (перо шейки петли вздрогнуло на размахе — в этот миг), &cartStill=1 (время карты стоит:
// снимок ровно в этот миг), &cartWalk=W:0:3261,S (лист: опись пройденного — ребро целиком или от–до ед.; под этим флагом опись в
// карман не пишется)
const CART_Q = ['1', 'all'].includes(Q.get('cart')) ? Q.get('cart') : null;
// небо костью днём и свой свет сумерек и рассвета — пробы Д1 и Д2 критики 22.12 (weave/CRITIQUE_2026-12-22.md; слово автора 22.12:
// «небо и сумерки тоже делай»; proto3d/sky.js): ?sky=bone — днём небо печатается костью, редкой точкой ночи (тон 0,93 у горизонта,
// 0,8 к зениту), дымка и даль тянутся к нему, контур против неба — по его тону, солнцу — контур ночью; ?dusk=1 — вечер светлее ночи
// и гаснет все сумерки, у горизонта светлая полоса; оба — сутки одной кривой. Для листа: &sun=ring|disc|bone (вид солнца на кости
// неба), &skyTone=0.93,0.8, &skyVign=0.5, &duskBand=0.58, &duskAmb=0.42; круг правок 23.12 — &skyEdge=1 (контур светлой вещи против
// неба в одну точку; по умолчанию — в две), &duskHold=0.35, &skyDim=0.25, &skyScan=0. Без флагов SKY_PROBE — null, и игра идёт, как шла
const SKY_PROBE = skyProbeOf(k => Q.get(k));
// рисовка карты (слово автора 21.12: «возможно, можно попробовать изменить рисовку»): &cartStyle=raster|atlas|sheet|engrave
// (cartmap.js STYLES; без флага — sheet: слово автора 21.12 «Оборот листа», поправка к решению сборки §4.2; прочие — под флагом)
const CART_STYLE = CART_STYLES.includes(Q.get('cartStyle')) ? Q.get('cartStyle') : 'sheet';
const CART_STILL = qn('cartStill', 0) > 0;
// виньетка пластины на карте: на листе её нет — на кости она ложилась гладкой серой (решение сборки §4.4; старость бумаги лист рисует
// растром сам, cartmap.js AGE); у ночных стилей — как есть. &cartVign=0.35 — во столько раз от виньетки кольца (сравнить)
const CART_VIGN = clamp(qn('cartVign', CART_STYLE === 'sheet' ? 0 : 1), 0, 1);
const CART_WALK = Q.get('cartWalk');
let cart = null;
const UND_KEY = 'ardet3d_under';
// карман изнанки (помнится в браузере): билет метро; опись криосклепа (строки инея), что Дежурный уже назвал, визиты к окошку
// саркофага; тень цветка (до первого дневного света); знает ли схрон; копии машинистки; спуски в катакомбы (свежие теги)
const POCKET0 = { ticket: false, kept: [], met: [], wd: 0, shadow: false, cache: false, copies: 0, u2: 0, signed: false, mossHeard: false, onk: 0, south: 0, palm: null, branches: [], walked: [], stations: [], ways: [], rode: false, turned: false };   // ways — ходы изнанки, какими спускался или поднимался ('место>куда'): графа описи. branches — найденные пасхальные ветки сети вагонетки (белый список cart.js EGGS; опись, не место)   // walked — опись пройденного вагонеткой ([id ребра, от, до]; рёбра сети — белый список, cart.js walkUnpack; место не помнится)   // south — секунды наверху на юге колец (разлив нилометра); palm — ладонь в подлиннике (одна, навсегда)   // onk — сколько спусков касался плиты Онкало (штрихи светлеют; счёта на экране нет)   // mossHeard — пифос шепнул ночью (навсегда: «☾ лечь»)   // signed — расписался в журнале учений (навсегда)
// stations — станции подземки, открытые сверху (carttrip.js; падение их не закрывает); rode — ехал ли уже сам: подсказка рук на карте — один раз
const FAR_STATIONS = farOf(W.locations);
const pocket = (() => { try { const d = JSON.parse(localStorage.getItem(UND_KEY) || '{}'); return { ticket: !!d.ticket, kept: Array.isArray(d.kept) ? d.kept : [], met: Array.isArray(d.met) ? d.met : [], wd: +d.wd || 0,
  shadow: !!d.shadow, cache: !!d.cache, copies: +d.copies || 0, u2: +d.u2 || 0, signed: !!d.signed, mossHeard: !!d.mossHeard, onk: +d.onk || 0, south: +d.south || 0, palm: d.palm && Number.isFinite(+d.palm.seed) ? { seed: +d.palm.seed, smear: clamp(+d.palm.smear || 0, 0, 1) } : null,
  branches: Array.isArray(d.branches) ? [...new Set(d.branches.filter(id => CART_EGGS.includes(id)))] : [],
  walked: Array.isArray(d.walked) ? d.walked.filter(r => Array.isArray(r) && r.length === 3 && typeof r[0] === 'string' && r[0].length <= 24 && typeof r[1] === 'number' && typeof r[2] === 'number' && Number.isFinite(r[1]) && Number.isFinite(r[2])).slice(0, 400) : [],
  ways: Array.isArray(d.ways) ? [...new Set(d.ways.filter(w => typeof w === 'string' && /^[\w-]{1,40}>[\w-]{1,12}$/.test(w)))].slice(0, 60) : [],
  stations: stationsFrom(d.stations, FAR_STATIONS), rode: !!d.rode, turned: !!d.turned }; } catch (e) { return { ...POCKET0, kept: [], met: [], branches: [], walked: [], stations: [], ways: [] }; } })();
let southSave = 0;
const savePocket = () => { try { localStorage.setItem(UND_KEY, JSON.stringify(pocket)); } catch (e) { /* не помнится */ } };
// станция открыта сверху: дошёл ногами и спустился (или поднялся по чужой лестнице) — дальше приедешь руками
// ход изнанки: каким местом спустился (или поднялся) и куда он ведёт — в опись
function noteWay(id, key) { const w = id + '>' + key; if (!id || pocket.ways.includes(w)) return; pocket.ways.push(w); savePocket(); }
function openStation(id) { if (!id || !FAR_STATIONS.has(id) || pocket.stations.includes(id)) return; pocket.stations.push(id); savePocket(); }
let lit = false;                                          // поздоровался ли за этот спуск: уголёк один — и в подземелье, и в вагонетке
const seenScenes = new Set();                           // сцены спусков, показанные за этот заход: первое дело — сцена, второе — вниз
let downAt = -1e9;                                      // когда встала сцена спуска (performance.now): второе дело ведёт вниз не раньше 0,7 с (ux.js downNow)
// повторный осмотр помнится в браузере (сколько раз смотрели, что видано, с чем что-то делали), как карман изнанки
const RELOOK_KEY = 'ardet3d_relook';
try { loadRelook(JSON.parse(localStorage.getItem(RELOOK_KEY) || 'null')); } catch (e) { /* не помнится */ }
for (const id of RUIN_IDS) if (lookCount(id) > 0) burnMem.kept.add(id);                      // осматривал ещё до того, как костёр начал расти, — тоже «осмотренное остаётся»
const saveRelook3 = () => { try { localStorage.setItem(RELOOK_KEY, JSON.stringify(saveRelook())); } catch (e) { /* не помнится */ } };
// где у вещи изнанка: у формы — по её строке таблицы (o.back, угол в её мерах; по умолчанию — за ней, −z), у рисунка — за
// спиной у того, куда он смотрит (faceOf). Заполняется, пока ставятся формы
const formBack = new Map();
// у места есть разговор (content/dialogues.js) — его цель несёт место и дело «говорить» (то же слово, что у Дежурного, under7.js)
const talkOf = l => (TALK.hasTalk(l) ? { loc: l, talk: l, use: 'talk', useLabel: 'говорить' } : {});
const SIT_REACH = 60;                                    // сесть на бревно — с руки (у прежней игры F достаёт на 60 точек)
const DEED_REACH = 60;                                   // дело у места — тоже с руки; у большой вещи — от её края
// дела у мест (deeds.js): когда сделано — по месту; живое формы и фигуры отвечают по секундам с дела.
// ?deed=id:сек — дело «было» столько секунд назад (снимки с остановленным временем)
const deedT = new Map(), DEED_Q = (s => { const i = s.lastIndexOf(':'); return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)]; })(Q.get('deed') || '');   // ?deed=<вещь>:<сек>: у люка в имени своё двоеточие (line:ar_41:0.8)
const deedAge = id => (DEED_Q[0] && id === DEED_Q[0] ? +DEED_Q[1] || 0 : deedT.has(id) ? S.t - deedT.get(id) : Infinity);
// входы в изнанку наверху — дело у места (канон: «спуск — пасхалка, не кнопка»): заклеенный вход метро, морозилка в подсобке парка
const DOWN = { metro_sealed: { under: 'u5', useLabel: '↓ под ленту', scene: U5_TEXT.sealed }, park_freezer: { under: 'u7', useLabel: '❄ морозилка', scene: U7_TEXT.freezer },
  colonnade: { under: 'u2', from: 'west', useLabel: '→ вглубь', scene: U2_TEXT.west },
  // убежище U4: спуск в подвал завода; задняя дверь вагона 89 6 — заперта с той стороны, пока убежище не признало проверяющим (канон)
  factory_cellar: { under: 'u4', from: 'west', useLabel: '↓ в подвал', scene: U4_TEXT.west },
  carriage_89: { under: 'u4', from: 'east', useLabel: '↓ задняя дверь', scene: U4_TEXT.east, locked: () => !pocket.signed, sceneLocked: U4_TEXT.locked },
  // ход мха U6 с восточного конца: нора у подножия огня (канон: «✦ ИСПОЛЬЗОВАТЬ» — сцена «НОРА», потом вниз)
  burrow: { under: 'u6', from: 'east', useLabel: '✦ использовать', scene: U6_TEXT.burrow },
  nilometer: { under: 'u1', from: 'east', useLabel: '↓ винтовая лестница', scene: U1_TEXT.east } };
// чёрный собор (у западной тропы света и сада) — второй вход в катакомбы: «✝ в крипту»; его номер даёт мир
{ const st = W.locations.find(l => l.upKey === 'stave'); if (st) { PLACE_U1.entrances.west = st.id; PLACE_U1.entrance = st.id; DOWN[st.id] = { under: 'u1', from: 'west', useLabel: '✝ за алтарь', scene: U1_TEXT.west }; } }   // U1: дверца за алтарём ставкирки
{ const cath = W.locations.find(l => l.upKey === 'cathedral'); if (cath) { PLACE_U2.entrances.east = cath.id; DOWN[cath.id] = { under: 'u2', from: 'east', useLabel: '✝ в крипту', scene: U2_TEXT.east }; } }
const DARK_SKY = { dir: [0, 1, 0], sun: 0, amb: 0, night: true, moon: 0, day: 0, haze: 0, fogLum: 0, fogD: 900, stars: 0, disc: 2, name: 'изнанка', time: 'ночь' };   // внизу мира сверху нет
let lid = { v: 0, to: 0, sp: 1, say: null };            // веки по воле мира (поезд забрал): 1 — закрыты
const emberMesh = new Mesh();
let whisperTimer = 0;
// сайт (build.js --ardet3d → ardet3d-site.html: window.ARDET_SITE): кнопок пробы у гостя нет — они по ?dev, как отладка у игры;
// строка записок есть только в листе автора (ARDET_LIAISON) — на сайте проводов площадки нет, подпись клавиш о ней молчит
const DEV = !GAME || !window.ARDET_SITE || Q.has('dev');
const NOTES = GAME && !!window.ARDET_LIAISON;
// постройки эпох объёмом из плана набора (proto3d/archvol.js): до какого кольца. Идём от центра наружу, кольцо за кольцом —
// по слову автора; дальше этого кольца постройки пока стоят рисунком в толщину. ?archvol=0 — нигде, ?archvol=9 — везде (смотреть)
const ARCHVOL = clamp(Math.round(qn('archvol', 9)), 0, 9);
// штрих на постройках из плана (вопрос 2 записки о рисовке эпох, weave/EPOCH_DRAWING_2026-12-19.md; слово автора 20.12 —
// всем кольцам): на гранях в тени, семьёй своего кольца (render.js SOLID_FS). ?bstroke=0 — растром, как было (для сравнения)
const BSTROKE = qn('bstroke', 1) > 0;
// ── рисовки колец (looks.js; слово автора 29.12: «т.к. мы загружаемся примерно по локациям, то давай придумывать рисовки») ── вещество эпохи на ключевых вещах — у всех, без ключа (слово автора
// 30.12); ?look=0 — прежний мир, для сравнения; ?look=all — у колец 8 и 9 рисовка всего кадра; ?look=имя (neon, plastic, black, tube, layers, scan, blank) — эта на любом кольце
const LOOK_BARE = '1', LOOK_Q = Q.get('look') || LOOK_BARE, LOOK_ON = LOOK_Q !== '0';
if (LOOK_ON && !['1', 'all'].includes(LOOK_Q) && !LOOKS[LOOK_Q]) console.warn(`рисовки «${LOOK_Q}» нет; есть: ${Object.keys(LOOKS).join(', ')}`);
// рисовка того места, где собран мир (кольцо — как у носителя: ringQ). За огнём её нет: там распад
const lookHere = () => (LOOK_ON ? lookOf(ringQ(), LOOK_Q) : null);
PRESS.cast = LOOK_ON;                                    // литья нет — литая вещь красит себя сама
let shell = null, worldUp = false;

// ── мера ──
const EYE = 21;                                        // глаз: странник — 24 точки ростом
const STAIR = 1.5;                                       // единиц: на таком расстоянии меряется крутизна под шагом
const LEDGE = 5;                                       // выше такого уступа с лестницы развалины не шагнуть
const WAKE_HOUR = 0.70;                                 // час пробуждения — ночь (PHASES)
// тропа от двери дома: её линии проложены в объёме и в сетке дорог игры не числятся — кладка квартала расступается перед ней
const DOOR_LINES = W.arteryLines.filter(l => l.id === DOOR_TRAIL || l.id === DOOR_WEST);
const onDoorTrail = (x, y, r = 7) => DOOR_LINES.some(l => l.pts.some((p, i) => { if (!i) return false; const a = l.pts[i - 1], dx = p.x - a.x, dy = p.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a.x - dx * t, y - a.y - dy * t) < r; }));
const CRACKLE_R = 900;                                  // треск костра в развалинах: до скольких единиц слышен (в целом городке — oversound.js HEARTH)
const EYE_SIT = 17;                                    // глаз сидящего на краю кровати
const WALK = 46, RUN = 104;                            // единиц в секунду (в игре шаг 102 — в объёме это бег)
const NEAR = 2, FAR = 220000;
// у самого упора камера режет ближе: с двух единиц прижатый к стене глаз видел сквозь неё — изнанку дома, нутро шара (проверка дорог, 29.12). Даль от этого печатается грубее, поэтому — только у упора
const NEAR_WALL = 1, WALL_BY = 5;
function nearNow() {
  for (const b of blockers) {
    let d;
    if (b.r !== undefined) d = Math.hypot(S.x - b.x, (S.y - b.y) * ZS) - b.r;
    else if (b.slab) { const dx = S.x - CX - b.X, dz = (S.y - CY) * ZS - b.Z; d = Math.hypot(Math.max(0, Math.abs(dx * b.cr - dz * b.sr) - b.w * b.k / 2), Math.max(0, Math.abs(dx * b.sr + dz * b.cr) - b.half)); }
    else d = Math.hypot(Math.max(b.x0 - S.x, 0, S.x - b.x1), Math.max(b.y0 - S.y, 0, S.y - b.y1) * ZS);
    if (d < WALL_BY && (!b.on || b.on())) return NEAR_WALL;
  }
  return NEAR;
}
const FOV_Y = clamp(qn('fov', 58), 8, 90) * Math.PI / 180;   // ?fov= — только для проверки: посмотреть издали крупно, не подходя
const PHASES = [[0.40, 'вечер'], [0.70, 'ночь'], [0.21, 'день'], [0.03, 'утро']];
const MODES = ['растр по взгляду', 'растр по экрану', 'без растра'];   // в рисовальщике: 1, 0, 2
// ветер пробы (клавиша 7): погода игры, какой её знает world/wind.js, — отсюда только сила ветра
const GALES = [['ветер как есть', 'clear', 0], ['ветер сильный', 'toxicRain', 0.5], ['буря', 'sandstorm', 0.9]];
const W_YAW = -0.32;                                   // W стоит вполоборота к огню
const SLAB = { ar_3: 34, graffiti: 4, posterwall: 5, banner: 3 }; // толщина выдавленного рисунка, где она известна (транспарант — полотно)

const FORM_IDS = new Set([...BUILDS, ...TOWN_BUILDS].map(b => b[0]));
// формы, у которых движется живое: кот в окне №7, ворон на гнезде, воробьи сада, эму — в рисовке кольца их печатает прежняя рука; у прочих движутся части вещи
const BREATHES = new Set(['ruins', 'raven', 'path_garden', 'path_emu', 'way_kamch_cat']);
// ── места пробы ──
// место по имени, а для табличек слоя — по их постоянному ключу (имя места у них на лету: st_N)
const loc = id => W.locations.find(l => l.id === id || l.streetKey === id) || PATH_THINGS.find(l => l.id === id) || WAY_THINGS.find(l => l.id === id) || SKY_THINGS.find(l => l.id === id);
const formKeyOf = l => (l && FORM_IDS.has(l.streetKey) ? l.streetKey : l && l.id);
const [, , RADIO_K, RADIO_AT] = TOWN_BUILDS.find(r => r[0] === 'radio');                  // мера и сдвиг радиовышки: её огонь виден отовсюду (beacons.js)
const townSpot = (x, y) => x > W.D.TOWN.x0 && x < W.D.TOWN.x1 && y > W.D.TOWN.y0 && y < W.D.TOWN.y1;
const ALL_BUILDS = [...BUILDS, ...TOWN_BUILDS, ...PATH_BUILDS, ...WAY_BUILDS, ...SKY_ROWS];
// линия неба: где стоят опоры, арки и столбы — раз на весь мир; от сцены это не зависит, и при пересборке они не переезжают
let skyRuns = null, skyStones = null, skyFree = null, underLine = null;
const SKY_BUSY = () => [ALL_BUILDS.flatMap(([id, , k, [dx, dy], , clear, o]) => { const l = loc(id); return l && Number.isFinite(l.x) ? [clear, ...((o && o.clears) || [])].filter(Boolean).map(c => { const x = l.x + l.w / 2 + dx, y = l.y + l.h + dy; return { x0: x + c[0] * k, x1: x + c[1] * k, y0: y + c[2] * k / ZS, y1: y + c[3] * k / ZS }; }) : []; }),
  W.locations.filter(l => l.archDraw).map(l => { const s = SHIFT[l.id] || [0, 0], x = l.x + l.w / 2 + s[0], y = l.y + l.h + s[1], w = l.w * BUILD_K / 2; return { x0: x - w, x1: x + w, y0: y - w, y1: y + w * 0.4 }; })];
function skyPlan() {
  if (skyRuns) return; const [glades, walls] = SKY_BUSY();
  for (const l of W.locations) if (Number.isFinite(l.x) && !l.archDraw && W.D.ringAt(l.x, l.y) >= 1) glades.push({ x0: l.x - 3, x1: l.x + l.w + 3, y0: l.y + l.h - 9, y1: l.y + l.h + 9 });   // и не на месте с осмотром
  skyFree = freeOf(W.arteryLines.filter(l => l.kind === 'road' || l.kind === 'arc'), glades, walls);
  skyStones = stoneRuns(W.arteryLines, skyFree, W.heightAt, freeOf([], [], walls));
  const decks = skyStones.filter(r => r.kind === 'flyover').flatMap(r => r.pts.map(p => ({ x0: p.x - 34, x1: p.x + 34, y0: p.y - 34, y1: p.y + 34 })));                                  // где пошёл настил, железной опоре места нет: ток кончается, начинаются машины
  skyRuns = chainsOf(W.arteryProps, freeOf(W.arteryLines.filter(l => l.kind !== 'sky'), [...glades, ...decks], walls)); underLine = clearing(skyRuns);
}
const SKY_FORM = /^(?:aqueduct|ruin|arcade|flyover|pipe|pylon|pole)$/;                       // что из рисунка заменила форма; мосты — пока рисунком, эстакада городка — своя (flyPath)
// ── костёр растёт (burn.js, burnlook.js, ruins.js, burnrings.js) ── F0 — где был огонь в минуту сборки сцены. Что он прошёл — встаёт сгоревшим;
// до чего раньше следующей сборки не дойдёт — целым; между ними — и тем и другим: прежняя вещь сгорает на глазах, а развалина проступает
// из-под неё. AHEAD — сколько пути огня сцена знает наперёд (burn.js aheadOf); burnNext — мера ближайшей вещи дальше: дошёл до неё — мир тихо пересобирается
burnFlags(Q, GAME); ruinFlags(Q);
// ?burn=new забывает один раз: флаг уходит из адреса, и перезагрузка той же страницы обход уже не стирает
if (Q.get('burn') === 'new') for (const k of [...PATH_KEYS, POST_KEY, NOTES_KEY, 'ardet-sign', TRACE.KEY, DRAWN.KEY, RUNS.KEY]) try { localStorage.removeItem(k); } catch (e) { /* и так не помнилось */ }   // первый путь, очередь, лодка, стены, письма, записки и росчерк под описью
// хлеб под бородой — один на сутки: когда съел, сколько раз, смотрел ли уже W в глаза. Сам ход не помнится: обновил страницу — отпустило
const EAT_KEY = 'ardet3d_eat', eatMem = { day: -1, n: 0, met: 0 }; try { const d = JSON.parse(localStorage.getItem(EAT_KEY) || 'null'); for (const k in eatMem) if (d && Number.isFinite(d[k])) eatMem[k] = d[k]; } catch (e) { /* не помнится */ }
const saveEat = () => { try { localStorage.setItem(EAT_KEY, JSON.stringify(eatMem)); } catch (e) { /* не помнится */ } };
if (Q.get('burn') === 'new') loadNotes(null);
if (Q.get('burn') === 'new') loadPost(null);              // письма прочитаны из памяти раньше, чем снят ключ (post.js)
if (Q.get('burn') === 'new') { try { const u = new URL(location.href); u.searchParams.delete('burn'); history.replaceState(history.state, '', u.href); } catch (e) { /* адрес не меняется — забудет ещё раз */ } }
let F0 = burnNow(), AHEAD = aheadOf(F0), burnNext = Infinity, houseNext = Infinity;   // houseNext — порог дома: он из целого в сгоревший меняется разом
const bAt = l => burnAt(l.x + l.w / 2, l.y + l.h);                                          // мера места — по его подошве
const EARTH = new Set(Object.keys(DOWN));                                                   // спуски в изнанку, все до одного: под сгоревшим миром она цела, и дорога назад открыта
const locBurns = l => !l.after && (townSpot(l.x + l.w / 2, l.y + l.h) ? !RUIN_KEEP.has(l.id) : ringBurns(l, EARTH));
// по живому огню: место сгорело (упоры, слова, дела), огонь у его порога (жители съехали)
// рост формы по её строке — считается один раз: радиовышка догорает дольше, чем огонь уходит от неё на триста единиц
const TOPS = new Map(), topOf = row => { let h = TOPS.get(row); if (h === undefined) { const m = new Mesh(); try { row[1](m, Object.assign(() => 0, { tone: 0.4 }), { live: false, face: 0 }); } catch (e) { /* без своей земли не строится */ } h = 0; for (let i = 1; i < m.p.length; i += 3) if (m.p[i] > h) h = m.p[i]; TOPS.set(row, h *= row[2]); } return h; };
const burntId = id => { const l = loc(id); return !!l && Number.isFinite(l.x) && locBurns(l) && burnNow() > bAt(l) + 70; };
const EMPTY_TOWN = farF(900);                                                            // огонь прошёл столько от костра — больше половины жителей съехали
const townEmpty = () => burnNow() > EMPTY_TOWN;
// дом пробуждения сгорает между сборками, а не на глазах: в горящем не просыпаются. Огонь у стены — дома уже нет
const APART = new Set(['raven', 'radio', 'tent', 'pipeline', 'powerline', 'vending', 'exit', 'billboard', 'terminal', 'house_mailbox']);   // здесь обломки лежат не там, где стояла вещь (burnlook.js apart)
const KEEP_SOOT = 0.7, KEEP_CLEAN = new Set(['campfire', 'jester_home', 'luna_tag', 'firelog', 'sol_home', 'bus', 'posterwall']);      // копоть на том, что огонь обошёл; чистыми остаются костёр с W и луной, Сол и память — автобус и стена афиш
const DUG = { LATE: 70, SIFT: 40 }, MOSS_S = 3000, SOOT_S = 6000, ASH_SAND = 0.2, RUIN_SOOT = 0.82;                                         // MOSS_S — через сколько секунд игры ветер принесёт на пепелище мох и чистый песок; RUIN_SOOT —                                                                       // во сколько раз темнее своей краски развалина на пепелище
// Дом меняется целиком — и не на глазах: пока странник смотрит на него, он цел, сколько ни смотри; отвернулся или отошёл — к следующему взгляду там
// развалина. До порога десяток секунд, а мир и так пересобирается — меняется заодно: дважды подряд мир не собирается
// давно пора). Смотрит — это когда в кадре хоть кусок стены: у бокового угла дома дверь за краем кадра, а дом во весь кадр; издали — пока он крупнее пылинки (HOUSE_FAR).
// Мимолётный взгляд в сторону — не «отвернулся»: HOUSE_AWAY секунд дома не видно — тогда
// Оглянулся посреди распуска — кадр собирается обратно, и HOUSE_REST секунд за дом не принимаются: второй раз подряд он не рябит
const HOUSE_LAG = 30, HOUSE_FAR = 1500, HOUSE_AWAY = 1.1, HOUSE_REST = 15; let houseAt = -1e9, houseWait = -1e9;
let rimOfHouse = null; const houseRim = () => rimOfHouse || (rimOfHouse = (() => { const r = TOWN_BUILDS.find(q => q[0] === 'wake_house'), k = r[2], gx = WHL.x + WHL.w / 2 + r[3][0], gy = WHL.y + WHL.h + r[3][1], B = r[4].map(q => (q.length > 3 ? q : [q[0] - q[2], q[0] + q[2], q[1] - q[2], q[1] + q[2]])), x0 = gx + Math.min(...B.map(q => q[0])) * k, x1 = gx + Math.max(...B.map(q => q[1])) * k, y0 = gy + Math.min(...B.map(q => q[2])) * k / ZS, y1 = gy + Math.max(...B.map(q => q[3])) * k / ZS, P = []; for (let i = 0; i <= 6; i++) for (const [x, y] of [[x0 + (x1 - x0) * i / 6, y0], [x0 + (x1 - x0) * i / 6, y1], [x0, y0 + (y1 - y0) * i / 6], [x1, y0 + (y1 - y0) * i / 6]]) P.push([x, y]); return P; })());
const inFrame = (P, far) => { const half = Math.cos(Math.min(Math.PI, Math.atan(Math.tan(FOV_Y / 2) * (R && R.h > 0 ? R.w / R.h : 1.8)) + 0.1)), c = Math.cos(S.yaw), s = Math.sin(S.yaw); return P.some(([x, y]) => { const dx = x - S.x, dz = (y - S.y) * ZS, d = Math.hypot(dx, dz); return d < far && (c * dz - s * dx) / (d || 1) > half; }); };
const houseSeen = () => inFrame(houseRim(), HOUSE_FAR);
const burntHouse = keep => { const b = bAt(WHL) - HOUSE_LAG; return burnsAt(F0) && (F0 > b || secsTo(b) < 10) && !(keep && !HST.gone && houseSeen()); };
const burntSoon = () => { const F = burnNow(), b = bAt(WHL) - HOUSE_LAG; return burnsAt(F) && (F > b || secsTo(b) < 10); };      // сгорит ли дом к пробуждению
const SP = W.D.trailPoint('south', 0);                 // где южная тропа выходит из городка (проход в вале)
const CF = loc('campfire');
const WHL = loc('wake_house'), HOUSE_K = TOWN_BUILDS.find(b => b[0] === 'wake_house')[2];
const SCENES = {
  // дом пробуждения: каждый вход в мир — здесь, сидя на краю своей кровати (weave/HOUSE.md); лицом — ко второй кровати и к проёму сеней
  wake: { name: 'дом', cx: Math.round(WHL.x + WHL.w / 2), cy: Math.round(WHL.y + WHL.h), start: { x: HS.SEAT.x * HOUSE_K, y: HS.SEAT.z * HOUSE_K / ZS, yaw: -60, pitch: -3 }, phase: 1, wake: true },
  fire: { name: 'у костра', cx: Math.round(CF.x + FIRE_PARTS.FX), cy: Math.round(CF.y + FIRE_PARTS.FY), start: { x: 72, y: 100, yaw: 157, pitch: 5 }, phase: 1 },
  edge: { name: 'граница', cx: Math.round(SP.x), cy: Math.round(W.D.TOWN.y1), start: { x: -5, y: -100, yaw: -10, pitch: -1 }, phase: 0 },
};
const SCENE_KEYS = Object.keys(SCENES);
// к кому можно прийти (клавиша 6 — «житель»): сперва жители, потом прочие фигуры; W у костра — это место «у костра».
// Сцена встаёт вокруг него: в городке — смотрим с юга, за городком — со стороны городка (туда вещи стоят лицом)
const WHO = W.locations.filter(l => l.npc && l.id !== 'jester_home' && Number.isFinite(l.x)).sort((a, b) => (b.npc.startsWith('folk_') ? 1 : 0) - (a.npc.startsWith('folk_') ? 1 : 0)).map(l => l.id);
// обход городка (клавиша 8 — «обход»): место за местом, от костра наружу; сцена встаёт вокруг места — у его формы
// земля мелкой клеткой. Встаём с юга, тем дальше, чем форма шире
const TOUR = ['graffiti', 'posterwall', 'crater', 'riverbed', 'fountain', 'wake_house', 'church', 'theater', 'radio', 'cross', 'crypt', 'raven', 'altar', 'watchtower', 'tent', 'gates', 'lc_gate', 'banner', 'bus', 'exit', 'billboard', 'powerline', 'overpass', 'rocket', 'junkyard', 'pizzeria', 'basement', 'lake', 'pipeline', 'nocturnal', 'pit']
  .filter(id => W.locations.some(l => l.id === id && Number.isFinite(l.x)));
function sceneOf(key) {
  if (SCENES[key]) return SCENES[key];
  const xy = /^xy:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(String(key));          // точка мира: встать в неё, как стоял (перенос и досборка мира)
  if (xy) return { name: 'точка', cx: Math.round(+xy[1]), cy: Math.round(+xy[2]), start: { x: +xy[1] - Math.round(+xy[1]), y: +xy[2] - Math.round(+xy[2]), yaw: 180, pitch: 0 }, phase: 0, xy: true };
  if (String(key).startsWith('note:')) { const q = scrapScene(String(key).slice(5)); return q && { name: 'записка', cx: Math.round(q.x), cy: Math.round(q.y), start: { x: q.x - Math.round(q.x), y: q.y - Math.round(q.y), yaw: q.yaw, pitch: -14 }, phase: 0, xy: true }; }      // встать перед запиской
  const at = String(key).startsWith('at:'), nm = String(key).slice(at ? 3 : 4);
  const l = loc(nm);                                                           // вещь кольца зовётся и по ключу таблички: имя места у неё на лету; вещь пути — своим id
  if (!l || !Number.isFinite(l.x)) return null;
  if (at) {
    const fk = formKeyOf(l), row = (burntId(fk) && ruinRowOf(fk)) || [...TOWN_BUILDS, ...BUILDS, ...PATH_BUILDS, ...WAY_BUILDS, ...SKY_ROWS].find(b => b[0] === fk), k = row ? row[2] : 1, sh = row ? row[3] : [0, 0], cl = row && row[5] ? row[5] : [-l.w / 2, l.w / 2, -l.h * 0.3, 0];
    const vw = row && row[6] && row[6].view;                                                // строка таблицы может сама сказать, откуда смотреть: [далеко, вверх]
    const far = vw ? vw[0] : Math.max(74, (cl[1] - cl[0]) * k * 0.6);
    let sx = far * 0.28, sy = (vw ? 0 : Math.max(0, cl[3]) * k) / ZS + far / ZS, pitch = vw ? vw[1] : 3;
    // за городком вещь стоит лицом к городку (оттуда к ней идут): встаём с той стороны, а не с юга. Постройка эпохи крупнее рисунка;
    // у объёма из плана лицо далеко от линии земли рисунка (тело стоит за ней и повёрнуто вокруг своей середины) — целимся в лицо
    const TW = W.D.TOWN, gx = l.x + l.w / 2 + sh[0], gy = l.y + l.h + sh[1];
    let face = null;
    if (!row && !(gx > TW.x0 && gx < TW.x1 && gy > TW.y0 && gy < TW.y1)) {
      const a = Math.atan2((TW.x0 + TW.x1) / 2 - gx, ((TW.y0 + TW.y1) / 2 - gy) * ZS), fx = Math.sin(a), fz = Math.cos(a), big = l.archDraw ? BUILD_K : 1;
      const ring = l.archDraw && ARCHVOL ? W.D.ringAt(gx, gy) : 0, plans = ring >= 1 && ring <= ARCHVOL ? W.archPlans(l) : [];
      const dep = (plans.length ? archDepth(plans) : clamp(Math.min(l.w, l.h) * 0.32, 2, 26)) * big, d = Math.max(96, l.w * big * 0.85 + l.h * big * 0.35);
      face = [fx * dep / 2, (-dep / 2 + fz * dep / 2) / ZS];
      sx = face[0] + fx * d + fz * d * 0.22; sy = face[1] + (fz * d - fx * d * 0.22) / ZS; pitch = Math.min(14, 2 + l.h * big / d * 9);
    }
    return { name: (l.name || l.id).toLowerCase(), cx: Math.round(gx), cy: Math.round(gy), start: { x: sx, y: sy, yaw: Math.atan2(sx - (face ? face[0] : 0), -(sy - (face ? face[1] : 0)) * ZS) * 180 / Math.PI, pitch }, phase: 0, at: true, face };
  }
  if (!l.npc) return null;
  const TW = W.D.TOWN, gx = l.x + l.w / 2, gy = l.y + l.h, inT = gx > TW.x0 && gx < TW.x1 && gy > TW.y0 && gy < TW.y1;
  const a = inT ? 0 : Math.atan2((TW.x0 + TW.x1) / 2 - gx, ((TW.y0 + TW.y1) / 2 - gy) * ZS), fx = Math.sin(a), fz = Math.cos(a);
  const sx = fx * 78 + fz * 30, sy = (fz * 78 - fx * 30) / ZS;
  return { name: l.npc.startsWith('folk_') ? (l.name || 'житель').toLowerCase() : 'фигура', cx: Math.round(gx), cy: Math.round(gy), start: { x: sx, y: sy, yaw: Math.atan2(sx, -sy * ZS) * 180 / Math.PI, pitch: 4 }, phase: 2 };
}
let CX = 0, CY = 0;                                     // середина места: начало осей сцены
// целые вещи развалин в этой сцене: { id, key — форма у рисовальщика, X, Z, R, k — насколько проступила, 0…1 }
let TITLE = null;                                       // горящий титульный лист (titleburn.js): ставится внизу файла, вместе с крючками оболочки
let wholes = [];

// страница обновилась сама, потому что пропала картина (blackout.js): где странник стоял; место берётся раз, бережность помнится, пока жива вкладка
const black = makeBlack(), blackAt = GAME ? (() => { try { const at = blackRead(black, sessionStorage.getItem(BLACK.KEY), Date.now() / 1000); if (at) sessionStorage.setItem(BLACK.KEY, JSON.stringify({ at: Date.now() / 1000, tries: black.tries, thrift: black.thrift })); return at; } catch (e) { return null; } })() : null;
if (Q.get('thrift') !== null) black.thrift = clamp(Math.round(qn('thrift', 0)), 0, 2);   // ?thrift=1 — бережный кадр сразу (для сравнения)
const S = {
  scene: blackAt ? 'xy:' + blackAt.x + ',' + blackAt.y : sceneOf(Q.get('scene')) ? Q.get('scene') : 'wake',
  x: 0, y: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, camY: 0, bob: 0, phaseI: 0, phase: 0, mode: qn('mode', 1), vol: qn('vol', 1) > 0, hatch: qn('hatch', 1) > 0, fine: qn('fine', 1) > 0, gale: clamp(Math.round(qn('gale', 0)), 0, 2),
  t: 0, focus: null, lookOpen: false, wHead: 0, busy: false, seated: false, wake: null, fall: null,
  held: GAME, wakeDue: false,                            // игра: пока заглавная — мир стоит; пробуждение начнётся со входом
};
// ── дом пробуждения: что с ним сейчас. Дверь (0 — закрыта, 1 — открыта), ботинки у порога (только после пробуждения),
// обут ли идущий, в доме ли он ──
const HST = { gone: false, door: 0, want: 0, spill: null, boots: false, shod: true, inside: false, near: false, slit: 0.2, first: true, at: null, heart: null, fill: null, lamps: [], runs: 0 };
const RUNS_Q = Math.min(12, qn('runs', 0)), runsNow = () => (RUNS_Q ? demoRuns(RUNS_Q) : loadRuns()), layRuns = () => { const n = HST.runs = runsNow().length; LAID.by = n ? m => journalAfter(m, n) : null; }; layRuns();      // сколько раз падал на полях: у журнала есть дело, рядом с ним — огрызок (?runs=4 — чужие записи, в память не пишут)
try { const raw = localStorage.getItem(DUST.KEY), d = raw ? JSON.parse(raw) : null; if (d && d.woke) HST.first = false; } catch (e) { HST.first = false; }
const saveWoke = () => { try { localStorage.setItem(DUST.KEY, JSON.stringify({ woke: true })); } catch (e) {} };
const houseNow = () => ({ door: HST.door, boots: HST.boots, spill: HST.spill, near: HST.near, slit: HST.slit, beam: HST.beam, dist: HST.dist });

const CALM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const MGAME = makeMarginGame({ S: () => S, R: () => R, ZS, calm: CALM, ground: (x, y) => groundY(x, y), mid: () => [CX, CY], flag: Q.get('beyond'), falls: () => edgeMem.falls, signs: () => W.locations.filter(l => /^ws_/.test(l.id) && l.streetSide !== 'south').map(l => [l.x + l.w / 2, l.y + l.h, 15, 28]) });      // ?beyond=margin|side — какая пустыня за огнём
const TK = Q.get('tk') !== null && !isNaN(+Q.get('tk')) ? +Q.get('tk') : null;   // остановить живое на шаге (для снимков)
const RIDE = makeRide({ S: () => S, R: () => R, ZS, calm: CALM, mid: () => [CX, CY], trips: () => burnMem.trips }), RIDE_Q = Q.get('ride') ? +Q.get('ride') || 0 : null;      // ?ride=<сек> — ход вещи у ног стоп-кадром (ride.js)
// сутки идут сами — в игре (как в прежней: 12 минут на круг, world/sky.js); в пробе час стоит, пока его не сменят кнопкой
// (?clock=1 — пустить и там; ?clock=0 — остановить в игре). На остановленном шаге (?tk) час тоже стоит
// мир слышит музыку (heard.js), но не всегда: когда она сделала шаг (ear.js spellAt) или когда странник остановился слушать; ?hear=1 — без перерыва, ?hear=0 — никогда. «Меньше движения» и снимок на
// остановленном шаге — не слышит. Ухо берёт куски трека загодя, работает по паре миллисекунд в кадр
const HEAR_ALL = Q.get('hear') === '1', HEAR_ON = Q.get('hear') !== '0' && !CALM && TK === null, EARS = HEAR_ON ? makeEar() : null, HO = silence(); let earOn = false, stoodFor = 0;
function earNow() {
  if (STAGE) return STAGE.out;                            // на сцене слышен вход (liveear.js), а не трек
  const A = window.ArdetAudio; if (!A) return null;
  if (!earOn) { earOn = true; A.onpart = p => earPart(EARS, p); }                      // уложенное раньше (заставка началась с нажатия) отдаст сразу
  // шаг музыки узнают за девять секунд: отстаёт ухо (кадры редкие) — времени ему больше
  const h = A.hearing, ahead = h ? earAhead(EARS, h.id, h.t) : 99; earWork(EARS, ahead < 1 ? 14 : ahead < 16 ? 6 : 2); if (!h) return null;
  earLook(EARS, h.id, h.t, HO); HO.id = h.id; HO.t = h.t; HO.bpm = h.bpm; HO.spell = spellAt(EARS, h.t, STEPS[h.id]);
  const k = h.t * h.bpm / 60; HO.pos = !h.bpm ? null : h.at !== undefined ? (h.t - h.at) * h.bpm / 60 : HO.beat === null ? null : k + ((HO.beat - k) % 1 + 1.5) % 1 - 0.5;      // где трек, в долях: по разметке, а нет её — по часам уха
  return HO;
}
// слушает ли сам странник: сел к огню — через две секунды, встал на месте — через девять; пошёл — отпустило. За огнём лента не отпускает: брейнрот там слышен без перерыва
const listening = raw => (UND || cart ? 0 : raw && raw.id === 'brainrot' && rot.level > 5 ? 1 : smooth((stoodFor - (S.seated ? 2 : AUTO ? 3 : 9)) / 2));      // автобегалка стоит у вещи секунд десять и обходит её дугой: слушает она уже с третьей
const CLOCK = TK === null && (GAME ? qn('clock', 1) !== 0 : qn('clock', 0) > 0);
SKYG.skyFlags(Q);                                        // ?rain=first|copy|storm|0…1|off&rainT=сек · ?noon=1|0…1|off&noonT=сек · ?wet=0…1 · ?first=done
// под открытым ли небом; занят ли странник тем, от чего погода отвлекать не станет
const skyOut = () => !UND && !cart && !S.fall && !(HST.inside && !HST.gone);
const skyIdle = () => !S.lookOpen && !talk && !seam && !S.busy && !S.wake && !S.ride && !(lid.to > 0) && !(hand.t >= 0) && !sheetOn() && !isLiaisonOpen();
let dueT = 0;                                             // сколько ждём: подлиннику пора, а есть ли над странником крыша, ещё не ответили (нет ответа двенадцать секунд — идёт и так)
function weatherStep(dt) {
  if (TK !== null || !GAME) return;
  if (S.wake) { SKYG._sky.t += dt; return; }                // просыпается: погода стоит, а капли за окном падают
  dueT = SKYG.WX.firstDue() ? dueT + dt : 0;
  const out = skyOut(), was = SKYG.WX.skyNow.first, eye = [S.x - CX, S.camY, (S.y - CY) * ZS];
  const ev = SKYG.skyTick(dt, { sky: out && skyIdle() && curZone.ring <= RINGS, out: out && curZone.ring <= RINGS + 1, ring: curZone.ring, phase: S.phase, day: DEEDS.deedMem.day, roof: !out || R.cover > 0.5, open: R.coverAge < 2 ? R.cover < 0.5 : dueT > 12, hold: eatBusy() }, W.wind);
  for (const e of ev) { if (e === 'strike' && out) strikeNow(); if (e === 'firstEnd') rainCame(DEEDS.deedMem.day); }      // назавтра канцелярия заверит осадки (opisform.js)
  if (SKYG.WX.isFirst() && out) for (const q of SKYG.lonely(was, SKYG.WX.skyNow.first, eye, S.yaw, (X, Z) => groundY(X + CX, Z / ZS + CY))) loneAt.push([S.t + SKYG.LONE.FALL, q.pan]);
  while (loneAt.length && loneAt[0][0] <= S.t) SKYS.oneDrop(loneAt.shift()[1]);
}
const loneAt = [];
// ── спорынья ── (eattrip.js — что и когда; здесь — чем это оборачивается в мире)
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), GAZE_MAX = 1.35, GAZE_FAR = [22, 150];          // дальше через плечо голова не повернётся; с какой дали W видно
let breadOut = eatMem.day < DEEDS.deedMem.day, eatFoot = null, eatGone = false, eatWarm = false, eatWarmAt = 0, eatRest = 0;
MEAL.fresh = () => breadOut; MEAL.k = eatNow;
MEAL.bite = () => { breadOut = false; eatMem.day = DEEDS.deedMem.day; eatMem.n++; saveEat(); TRIP.eat(); eatSound.bite(0.5); };      // полсекунды несёт ко рту
// отпустило: мир прежний, сгоревшее — снова пепел, слышно всё. Упал, проснулся — сразу
const TRIP_KEY = 'ardet3d_trip'; let tripBack = blackAt ? (() => { try { const q = JSON.parse(sessionStorage.getItem(TRIP_KEY)); sessionStorage.removeItem(TRIP_KEY); return q && Number.isFinite(q.t) && q.t >= 0 && q.t < LONG && Math.abs(Date.now() / 1000 - q.at) < 120 ? q.t : null; } catch (e) { return null; } })() : null;
const EAT_REST = 50, eatBusy = () => TRIP.on || S.t < eatRest;      // отпустило — миру ещё почти минута покоя: ни первого дождя, ни полдня, ни письма в ту же секунду
function eatOver() { eatFoot = null; MEAL.crow = 0; GHOST.drop(); eatSound.stop(); eatRest = S.t + EAT_REST; }
function eatCut() { const was = TRIP.cut(); if (was) eatOver(); }
// видно ли W в лицо: голова его в кадре, не у самого края; ни листа, ни плана, ни пульта поверх; между ними нет стены; он близко
const W_FACE = 38, GAZE_TURN = 0.5; let metT = 0, wWait = 0;     // wWait — сколько съевший уже смотрит на W, а тот ещё не посмотрел
function seesW() {
  if (!live || !live.w || UND || cart || S.lookOpen || sheetOn() || isLiaisonOpen() || (HST.inside && !HST.gone)) return false;
  const dx = live.w[0] - S.x + CX, dz = live.w[2] - (S.y - CY) * ZS, d = Math.hypot(dx, dz); if (d < GAZE_FAR[0] || d > GAZE_FAR[1]) return false;
  const ty = Math.tan(FOV_Y / 2), tx = ty * (R.w || 16) / (R.h || 9), deep = -Math.sin(S.yaw) * dx + Math.cos(S.yaw) * dz, side = -Math.cos(S.yaw) * dx - Math.sin(S.yaw) * dz, up = live.w[1] + W_FACE - S.camY, cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), z = deep * cp + up * sp;
  if (!(z > 1) || Math.abs(side) > 0.8 * tx * z || Math.abs(up * cp - deep * sp) > 0.8 * ty * z) return false;
  for (let u = 9; u < d - 12; u += 4) if (blockedAt(S.x + dx * u / d, S.y + dz * u / d / ZS, 1)) return false;
  return true;
}
// пора ли ему посмотреть: видно его — и чтобы взглянуть в глаза, ему надо заметно повернуть голову. Взгляд один за игру: лучше подождать, чем потратить его, когда не заметишь.
// Стоит странник прямо перед ним — подождёт и так: через шестнадцать секунд опустит взгляд на него и без поворота
const facesW = () => { if (!live || !live.w) return false; const turn = wrapA(Math.atan2(S.x - CX - live.w[0], (S.y - CY) * ZS - live.w[2]) - live.yaw); return Math.abs(turn) < GAZE_MAX - 0.05 && Math.abs(turn - S.wHead) >= GAZE_TURN * (1 - clamp((wWait - 6) / 10, 0, 1)) && seesW(); };
function eatStep(dt) {
  if (EAT_GO && !eatGone) { eatGone = true; TRIP.eat(); TRIP.t = EAT.WAIT - 6; }
  if (tripBack !== null) { TRIP.eat(); TRIP.t = tripBack; tripBack = null; }                // страница обновилась сама (glassReload): он всё ещё съевший
  // назавтра хлеб лежит снова — но появляется не на глазах
  if (!breadOut && !TRIP.on && eatMem.day < DEEDS.deedMem.day) { const dx = BEARD.AT[0] - S.x, dy = BEARD.AT[1] - S.y, d = Math.hypot(dx, dy); if (UND || d > 420 || (d > 50 && (-Math.sin(S.yaw) * dx + Math.cos(S.yaw) * dy) / d < 0)) breadOut = true; }
  if (nodK > 0.002 || TRIP.lid) nodStep(dt);
  if (!TRIP.on) { lidUi(); return; }
  metStep(dt);
  // пока после хлеба ничего не происходит, видеокарта собирает печать точками — по одной программе: первая секунда рассыпания не спотыкается
  if (!eatWarm && TRIP.t < EAT.WAIT && S.t > eatWarmAt) { eatWarmAt = S.t + 0.8; eatWarm = !R.warmGrain || !!R.warmGrain(); if (eatWarm && R.rehearseGrain && worldF) R.rehearseGrain({ ...worldF, noiseTex }); }
  const out = UND || cart ? -1e9 : W.D.warpedDist(S.x, S.y) - RINGS_D, rim = smooth((out + 420) / 300);
  for (const e of TRIP.step(dt, { wait: SKYG.WX.skyNow.noon >= 0 || SKYG.WX.isFirst(), ghosts: TRIP.t < EAT.WAIT || !GHOST.any() ? 0 : GHOST.ready() ? 2 : 1, see: facesW(), met: eatMem.met > 0, rim, brink: out > -540, calm: CALM })) {
    if (e === 'gaze') metT = wWait = 0;
    else if (e === 'ghostOn') GHOST.show(true);          // веко закрыто — дома встали
    else if (e === 'ghostOff') GHOST.show(false);
    else if (e === 'over') eatOver();
    else if (e === 'crow1' || e === 'crow2' || e === 'crow3') {        // безголосого петуха (way3_rooster.js) слышит один съевший — где бы ни был
      MEAL.crow = +e.slice(4); const dx = BEARD.AT[0] - S.x, dz = (BEARD.AT[1] - S.y) * ZS; eatSound.crow(MEAL.crow, { pan: OSND.panOf(dx, dz, S.yaw), far: Math.hypot(dx, dz), wall: UND || cart || (HST.inside && !HST.gone) ? 1 : 0 });
    }
  }
  lidUi();
}
// встретились ли глазами: он смотрит — и странник видел это секунду. Отвернулся раньше — посмотрит в другой раз
// ударился лбом о невидимое — и посмотрел, обо что: низкий камень у самых ног иначе остаётся под кадром
let nodK = 0; const nodStep = dt => { nodK += ((TRIP.lid && TRIP.lid.fast && !CALM ? 1 : 0) - nodK) * Math.min(1, dt * 6); };
const nodUi = makeNodUi($('p3c'));
let lidOn = false; const lidUi = () => { if (lidOn !== TRIP.shut > 0.45) { lidOn = !lidOn; $('p3').classList.toggle('lid', lidOn); } };      // веко закрывает и то, что написано на стекле (page.html #p3.lid)
function metStep(dt) { if (eatMem.met > 0 || !(TRIP.k >= 1)) { wWait = 0; return; } if (!(TRIP.gaze > EAT.GAZE.UP)) { if (TRIP.gaze < 0 && seesW()) wWait += dt; return; } if (seesW()) metT += dt; if (metT > 1) { eatMem.met = 1; saveEat(); } }
// на верху щеглы (way3_shegla.js) свет заливает кадр — и точек в нём нет: там и без хлеба видно всё
const eatEye = () => eatNow() * (1 - smooth(RIDE.glare));
// запись для печати точками: нити — только под открытым небом; кольцо от шага — по точкам; веко; дождь. warm: 2 — открытый огонь (лучи), 1 — окно и лампа. У места памяти нити еле видны и веером не раскрываются: рядом с ним приёма нет (STYLE_2026-12-29)
const holyFar = () => { let d = Infinity; for (const [a, b] of holyAll()) d = Math.min(d, Math.hypot(a - S.x, (b - S.y) * ZS)); return smooth((d - 170) / 110); };
const eatNit = () => (UND || (HST.inside && !HST.gone) ? [0, 0] : (q => [0.16 + 0.84 * q, q])(holyFar()));
const eatFrame = near => ({ k: eatEye(), calm: CALM, warm: near.map(({ L }) => (L.fire ? 2 : L.warm ? 1 : 0)), ...(([nit, fan]) => ({ nit, fan }))(eatNit()), shut: TRIP.shut, ghost: TRIP.ghost, rain: UND || (HST.inside && !HST.gone) ? 0 : AIR.drops || 0, step: eatFoot && !CALM && S.t - eatFoot.t < 3 ? [eatFoot.x, eatFoot.y * ZS, S.t - eatFoot.t, 0.7 + 0.3 * eatFoot.k] : null });
// звук погоды: дождь слышен и в доме, и под крышей; под землёй и на карте его нет. Полдень глушит весь мир
let hushNow = 0;
function skySound(dt, wall) {
  const k = UND || cart || MGAME.on ? 0 : AIR.rain, Z = UND || cart ? SKYG.WX.NO_NOON : NOON3, noon = NSND.worldEar(Z).all, room = HST.inside && !HST.gone, over = room ? 1 : smooth(R.cover * 1.4);
  SKYS.rain(k > 0.004 ? (AIR.line ? k : Math.max(0.03, AIR.drops)) : 0, { line: AIR.line, cover: over, roof: !room && curZone.ring >= 6 ? 'tin' : 'tent', wet: AIR.wet, far: wall, dt });
  hushNow += clamp(Math.max(noon, UND || cart ? 0 : fiveHush()) - hushNow, -dt / 1.5, dt / 1.5); OSND.duckAll(hushNow); NSND.noonVoice(Z);
}
let quaked = false;
// молния: во что-то высокое из того, что стоит вокруг. В места памяти не бьёт, и рядом с ними негатива нет — только сама молния (still)
const stillPlace = () => holyNear(S.x, S.y, 260) || archAt.some(q => Math.hypot(q.X - S.x + CX, q.Z - (S.y - CY) * ZS) < 800 && isMemory((loc(q.id) || {}).look));      // у здания памяти тихо вокруг дальше: его видно издалека
function strikeNow() {
  const b = SKYG.WX.skyNow.bolt; if (!b) return; b.still = stillPlace();
  const sn = Math.sin(S.yaw), cs = Math.cos(S.yaw), tops = archAt.filter(q => !isMemory((loc(q.id) || {}).look)).map(q => { const burnt = !!q.spot && burnNow() >= q.spot.b0, tip = !burnt && SKY_TIPS[q.id], P = tip ? fromWall(q, ...tip(q)) : burnt ? q.low : q.tip; return P && { id: q.id, X: P[0], Y: P[1], Z: P[2], tall: q.h > 90 ? 1.6 : 1 }; }).filter(Boolean), rad = loc('radio'), pl = loc('powerline');
  if (rad && RADIO_K && !burntId('radio') && (rad.x - CX) ** 2 + (rad.y - CY) ** 2 < 5e6) { const x = rad.x + rad.w / 2 + RADIO_AT[0], y = rad.y + rad.h + RADIO_AT[1]; tops.push({ id: 'radio', X: x - CX, Y: groundY(x, y) + (RADIO.H + 2) * RADIO_K, Z: (y - CY) * ZS + RADIO.Z * RADIO_K, tall: 2 }); }
  if (pl && !burntId('powerline') && (pl.x - CX) ** 2 + (pl.y - CY) ** 2 < 5e6) { const x = pl.x + pl.w / 2 + PL_TIP[0], y = pl.y + pl.h + PL_TIP[2]; tops.push({ id: 'powerline', X: x - CX, Y: groundY(x, y) + PL_TIP[1], Z: (y - CY) * ZS, tall: 2 }); }      // «У молнии бумаг нет»
  b.hit = SKYG.strikeAt(tops, [S.x - CX, S.camY, (S.y - CY) * ZS], [-sn, 0, cs], b.seed);
  if (b.hit) { SKYG.WX.skyMem.bolt = { x: Math.round(b.hit.at[0] + CX), y: Math.round(b.hit.at[2] / ZS + CY), id: b.hit.id }; const [d, pan] = heard(b.hit.at[0], b.hit.at[2]); SKYG._sky.quake = S.t + SKYS.thunder(d, pan, HST.inside && !HST.gone); }
}
// двери, что молния показывает на миг: входы в подземку и спуски (cartways.js DOORS, DOWN)
const boltDoors = () => { const L = []; for (const d of Object.values(DOORS)) { if (d.after && !burntId(d.after)) continue; const [x, y] = d.at; if (Math.hypot(x - S.x, y - S.y) < 2600) L.push({ X: x - CX, Y: groundY(x, y), Z: (y - CY) * ZS, yaw: Math.atan2(d.out[0], d.out[1]) }); }
  for (const id of Object.keys(DOWN)) { const l = loc(id); if (!l) continue; const x = l.x + l.w / 2, y = l.y + l.h; if (Math.hypot(x - S.x, y - S.y) < 2600) L.push({ X: x - CX, Y: groundY(x, y), Z: (y - CY) * ZS, yaw: 0 }); } return L; };
// где дождю кончаться раньше земли: над открытым огнём сухо («капли кончаются над камнями, в кольце сухо»)
const dryAt = Object.entries(SKY_DRY).map(([id, [r, dx = 0, dy = 0]]) => { const l = loc(id), q = l ? null : SCRAP_AT.find(s => s[0] === id); return l ? [l.x + l.w / 2 + dx, l.y + l.h + dy, r] : q && [q[1] + dx, q[2] + dy, r]; }).filter(Boolean);       // у записки место своё (scraps.js SCRAP_AT)
const dryRings = () => [...dryAt.filter(q => Math.hypot(q[0] - S.x, q[1] - S.y) < 900).map(([x, y, r]) => [x - CX, (y - CY) * ZS, r, 1e6]), ...lights.filter(L => L.fire && L.k > 0 && !L.indoor && !L.off).map(L => ({ L, d: Math.hypot(L.X - S.x + CX, L.Z - (S.y - CY) * ZS) })).sort((a, b) => a.d - b.d).slice(0, 4).map(({ L }) => { const big = live && L === live.light; return [L.X, L.Z, big ? SKYG.FALLS.STONES : 13, L.Y + (big ? SKYG.FALLS.OVER - 9 : 12)]; })];
let lakeAt = null; const lakeNow = () => { const l = lakeAt ||= loc('lake'); return l && Math.abs(l.x - CX) < 2500 && Math.abs(l.y - CY) < 2500 ? [l.x + l.w / 2 - CX + LAKE.CX * 2, (l.y + l.h - CY) * ZS + LAKE.CZ * 2, LAKE.RX * 2, LAKE.RZ * 2] : null; };

let R, noiseTex, levels = [], targets = [], lights = [], blockers = [];
let archVols = 0;                                         // сколько построек эпох в сцене встало объёмом из плана набора
let sheet = null;                                         // лист рисунков по часу (proto3d/sheet.js): холст, данные, текстура, постройки с часом печати
let flatCards = []; let cardsAll = null, cardsVol = null, live = null;       // карточки: все и без тех, что заменены объёмом; живые формы места
let figs = [];                                           // фигуры места — формами (figures.js): пересобираются на каждом кадре
let trees = [0, 0, 0];                                   // деревьев формами: вблизи, вдали, граней
let who = null;                                          // где в сцене встал тот, к кому пришли (сцена «житель»): к нему встаём лицом
let windTk = -1;                                         // до какого шага мира ветер игры уже досчитан
let solidLocs = W.locations;                             // чьи плоские рамки из игры ещё держат идущего: у мест, вставших формой, держат упоры формы
// показуха: неподвижный взгляд вблизи подделки проявляет шов (src/world/potemkin.js → шейдер)
// показуха: шов проявляется неподвижному взгляду — стоит, не крутит головой, смотрит на подделку (в конусе POT_CONE);
// счёт — в секундах, не в кадрах: на быстром экране шов не встаёт быстрее. STILL — покой (2,5 с, как у звонка тумбы),
// RISE и FALL — доля шва в секунду, TURN — сколько радиан в секунду взгляд ещё «неподвижен»
const POT_STILL = 2.5, POT_RISE = 2 / 3, POT_FALL = 1.5, POT_SEAM = 0.5, POT_R = 100, POT_CONE = Math.cos(0.7), POT_TURN = 0.25;
// шов, проявившийся на POT_SEAM и больше, попадает в осмотр последним абзацем и помнится POT_MEMORY секунд — подойти и осмотреть
// (как у прежней игры: potemkin.js SEAM_AT, SEAM_MEMORY — кадров по 1/60 с)
const POT_MEMORY = SEAM_MEMORY / 60;
let potT = null, potYaw = 0, potPitch = 0;
let potFakes = [], potReveal = new Map(), potStill = 0;   // potStill — секунд покоя взгляда
let lookStill = 0, glassSoft = '';                       // рисовке: сколько секунд стоит (голову поворачивать можно); гладится ли холст
// дыхание камеры (Д7 критики 22.12; wakehouse.js rollStep): сила крена и счёт покоя ног. С первого кадра — уже устоявшийся:
// странник стоит, крена нет (и снимок с ?tk= воспроизводим); крен приходит с первым шагом и сходит через POT_STILL с покоя
const headSway = { k: 0, still: POT_STILL + 1 };
let headSwayT = null;
const swayNow = () => ({ k: headSway.k, still: headSway.still });   // сила крена и секунд покоя — для проверок снаружи (window.__p3.sway: наверху и в изнанке)
const potSeen = new Map();                                // id подделки → когда (S.t) её шов в последний раз стоял на POT_SEAM и выше
const revealBuf = new Float32Array(16);
const figMesh = new Mesh(), moveMesh = new Mesh();       // живое; движущиеся части вещей — своим набором только в рисовке кольца (без неё всё в одном, как было)
// Сол, когда до него дошёл огонь (solrise.js): solFig — его фигура в этой сцене, b — мера огня у его ног. Память роста и поворота лучей — одна на все сборки мира:
// пересобрался — растёт дальше с того же места. Ткань собирается раз в несколько кадров, пламя и капли — каждый; тени он не отбрасывает — сам светит
let solFig = null, solMem = null, solN = 0; const solMesh = [new Mesh(), new Mesh()], solRise = () => (solFig && !UND && !cart ? riseAt(burnNow(), solFig.b) : 0), solUp = () => (solFig && solFig.mem.grow) || 0;
// взошёл ли Сол — для вещей на дальних дорогах: там его фигуры в сцене нет, а мера та же — огонь у его ног (roads.js: зеркала, заколоченный дом)
let solB = null; const solFar = () => { if (solB === null) { const l = loc('sol_home'); solB = l ? burnAt(l.x + l.w / 2, l.y + l.h) : Infinity; } return riseAt(burnNow(), solB); };
function solDraw(tk, E) {
  const f = solFig, d = Math.hypot(E.ex - f.p[0], E.ez - f.p[2]), every = !(f.mem.grow > 0) ? 1 : d > 2500 ? 12 : d > 620 ? 6 : 4, was = R.models.get('sol');
  const put = (k, part) => { const m = solMesh[k].clear(); m.push().move(f.p[0], f.p[1], f.p[2]).rotY(f.yaw); f.build(m, tk, f.l, E, f, part); m.pop(); return m.flush(); };
  if (!was || !was.n || !was.on || solN++ % every === 0) R.setModel('sol', put(0, 'body'), { dynamic: true, shadow: false, alive: true });
  R.setModel('solfire', put(1, 'fire'), { dynamic: true, shadow: false }); for (const k of ['sol', 'solfire']) R.models.get(k).on = true;
}
// подол растёт — жар мягко отодвигает того, кто под ним стоит
function solPush(dt) {
  const g = solUp(); if (!(g > 0) || S.seated || HST.inside || UND || cart) return;
  const x0 = solFig.p[0] + CX, y0 = solFig.p[2] / ZS + CY, dx = S.x - x0, dz = (S.y - y0) * ZS, d = Math.hypot(dx, dz) || 1, need = solFoot(g) + 1 - d; if (need <= 0) return;
  const k = Math.min(need, 16 * dt) / d, x = S.x + dx * k, y = S.y + dz * k / ZS; if (W.isBlocked(x - 6, y - 23, solidLocs, { x: S.x - 6, y: S.y - 23 }) || blockers.some(b => holds(b) && b.sol !== solFig && stops(b, S.x, S.y, x, y, ZS, inSlab))) return; S.x = x; S.y = y;
}

// упоры, что ходят сами (o.roam: повозка солнца едет по кругу): место — по часу; наехал на стоящего — мягко отодвигает, а не запирает и не давит
let roamOf = null, roams = [];
function roamStep(dt) {
  if (S.busy || UND || cart) return; if (roamOf !== blockers) { roamOf = blockers; roams = blockers.filter(b => b.roam); }
  for (const b of roams) [b.x, b.y] = b.roam(); if (S.seated || HST.inside || !S.vol) return;
  for (const b of roams) { if (!holds(b)) continue; const dx = S.x - b.x, dz = (S.y - b.y) * ZS, d = Math.hypot(dx, dz) || 1, need = b.r + 0.5 - d; if (need <= 0) continue; const k = Math.min(need, 16 * dt) / d, x = S.x + dx * k, y = S.y + dz * k / ZS; if (W.isBlocked(x - 6, y - 23, solidLocs, { x: S.x - 6, y: S.y - 23 }) || blockers.some(q => !q.roam && holds(q) && stops(q, S.x, S.y, x, y, ZS, inSlab))) continue; S.x = x; S.y = y; }
}

// высота земли под точкой мира — по сетке, которую видит глаз
function groundY(x, y) {
  for (const L of levels) { const h = levelHeight(L, x, y); if (h !== null) return h; }
  return W.heightAt(x, y);
}

// пол под ногами: у места, вставшего формой со своим полом (чаша кратера, ступени крипты, дно русла), — пол формы;
// иначе — земля. Вещи по-прежнему ставятся на землю (groundY): пол — только для идущего
let floors = [];
// вещи дорог в горящем кольце: до кромки огня стоит прежняя, с нею — горящая. at — мера, на которой меняются
let dues = []; const ERE = 2;
function duesStep() { for (const q of dues) { const lit = !S.vol ? null : burnNow() > q.at; if (q.lit === lit) continue; q.lit = lit; for (const [K, on] of [[q.hot, lit === true], [q.cold, lit === false]]) for (const k of K) { const m = R.models.get(k); if (m) m.on = on; } } }
// сгоревшее место не держит и пола не даёт: чьи упоры, проёмы и рамки в силе — решает живой огонь (fireStep пересчитывает раз в секунду)
let solidBase = W.locations, holeBase = [];
// сколько секунд огонь идёт одну единицу пути: падение провода считается от его кромки, а падает он по часам. Огонь ждёт — пролёт уже лежит; скачок (вход, перемотка) скоростью не считается
const burnAtT = { F: 0, t: 0, v: 0 };
function fallPace(F) { const dt = S.t - burnAtT.t; if (dt > 1e-3 || dt < 0) { const d = F - burnAtT.F; if (dt > 0 && dt < 1 && d >= 0 && d < 50) burnAtT.v += (d / dt - burnAtT.v) * Math.min(1, dt * 6); burnAtT.F = F; burnAtT.t = S.t; } return 1 / Math.max(burnAtT.v, 0.02); }
function solidsNow() { solidLocs = burnsAt(burnNow()) ? solidBase.filter(l => !(Number.isFinite(l.x) && locBurns(l) && burnNow() > bAt(l) + 60 && !(ringShare(l) > 0))) : solidBase; }
function setHolesNow(sets = holeBase) { holeBase = sets; const on = sets.filter(q => !q.on || q.on()); R.setHoles({ ellipses: on.flatMap(q => q.ellipses), polys: on.flatMap(q => q.polys), till: on.flatMap(q => q.polys.map(() => q.till)) }); if (R.holes.dropped) console.warn('проёмов больше, чем берёт земля:', R.holes.dropped); }
// стена огня собирается вокруг идущего: ушёл вдоль кромки на пятьсот единиц — густота пересчитана по нему (rimfire.js at)
let rimAt = [0, 0];
function rimSet(x, y) { rimAt = [x, y]; const fl = rimFlames({ cx: CX, cy: CY, ground: groundY, at: rimAt }); rimOn = fl.length > 0; R.setFlames(fl); }
// кромка растущего костра (burnfire.js): языки — вокруг идущего; кромка сдвинулась или он ушёл — считаются заново.
// Дорога не горит; костёр, W и всё, что остаётся, огонь обходит
let palAt = null, palOn = false, palStay = [], palPts = null;
// где земли под огнём нет: вода, провал (проём в земле — у озера городка, пропасти, кратера, подвала), лунный пол — всё, что огонь обходит
const noGround = (x, y) => { const X = x - CX, Z = (y - CY) * ZS; for (const q of holeBase) { if (q.on && !q.on()) continue; for (const [a, b, rx, rz] of q.ellipses) if (((X - a) / (rx + 5)) ** 2 + ((Z - b) / (rz + 5)) ** 2 < 1) return true; for (const L of q.polys) if (inPoly(L, X, Z)) return true; } return floors.some(F => !F.on && x > F.x0 && x < F.x1 && y > F.y0 && y < F.y1 && F.f(x, y) !== null); };
const inPoly = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
// что горит СВЕЧОЙ издали (render.js cutInk): два самых крупных на вид пожара вокруг — один перед глазами, другой бывает за спиной; прочие срезы тлеют КОСТЬЮ. Куда
// смотришь — не важно, меняет только шаг, и не вдруг: новое должно быть крупнее в полтора раза, прежнее гаснет, и лишь потом разгорается новое.
// pyres — всё, что в сцене горит: середина, размах, рост, с какой меры и по какую
// огни на горизонте этой сцены (beacons.js) и сколько их сейчас горит: огонь дошёл до постройки или вышки — её огонёк гаснет сразу, а не со следующей сборкой
let beacons = [], beaconsLit = -1; const beaconsNow = hour => beacons.filter(q => !(burnNow() > q.b) && ((lampLit(hour) && (!q.mail || q.mail === postMem.aim)) || (aimed && q.id === aimed.id)));        // mail — о чём пишет письмо: пока не прочитано, огня нет; прочитано — ночью горит, как у своих
function setBeacons(hour) { const on = beaconsNow(hour); beaconsLit = on.length; R.setBeacons(new Float32Array(on.flatMap(q => (aimed && q.id === aimed.id ? flareRow(q.row, aimed.k, PALE.has(q.id)) : q.row)))); }
// дочитал письмо — огонь, о котором оно, вспыхивает на горизонте, и днём тоже: «Приглашение не направлялось. Огонь направлен» (beacons.js flareAt). О чём пишет письмо этого кольца — главная постройка
// следующего: в сцене она с самого начала, пока письмо не прочитано, и ещё одну сборку после
let aimed = null;                                         // { id, t — когда дочитал, k — сила вспышки }
const postNight = () => { const s = W.skyAt(S.phase); return !s.sun && s.moon > 0.5; };       // темно ли для почты: у хода и у кадра — одинаково, и в полнолуние тоже (как sky.night)
const postThing = n => { const q = letterOf(n); return q && q.place ? W.grandThings().filter(T => T.loc.name === q.place) : []; };
const postWrites = ring => (GAME || POST_Q ? [POST_Q ? POST_Q.n : ring, postMem.aim].filter((n, i, L) => n && Math.abs(n - ring) <= 1 && L.indexOf(n) === i && (n === postMem.aim || dueIn(n, postBeen))).flatMap(postThing) : []);
function postAim(n) { const T = postThing(n)[0]; if (T) aimed = { id: T.loc.id, s: 0, k: 0 }; }
function aimStep(dt) { if (!aimed || !sheet || UND) return; 
  // ждёт взгляда: пока постройка не в кадре, вспышка почти стоит (полминуты, не дольше), увидел — догорает своим ходом
  const at = beacons.find(q => q.id === aimed.id), seen = at && inFrame([[at.row[0] + CX, at.row[2] / ZS + CY]], 1e9); aimed.s += dt * (seen || aimed.s < 1 ? 1 : 0.1); const k = aimFlare(aimed.s, CALM); if (k === null) aimed = null; else if (Math.abs(k - aimed.k) < 0.01) return; else aimed.k = k; setBeacons(sheet.hour); }
let archAt = [];                                       // куда встали постройки эпох в этой сцене — прибавкам к ним и надписям стен (archadds.js)
let pyres = [], hotBuf = new Float32Array(8), hotNow = [null, null], hotT = -1;
const HOT = { SEE: 0.09, MORE: 1.5, SEC: 1.6 };
// сколько единиц роста ещё стоит под срезом: q — { H, b0, b1 } — рост, с какой меры занялось и на какой догорит последняя точка
const flameOf = (q, F) => { const w = burnW(q.H); return F < q.b0 + w * cutAt(q.H, q.H * 0.97) || F >= q.b1 ? 0 : Math.max(1, Math.min(q.H, leftAt(F, q.b1 - w * BURN_END, 0, q.H, 0))); };
// насколько крупным пожар виден с места x, z: корень из площади огня к дали
const blazeOf = (q, x, z, F) => { const h = q ? flameOf(q, F) : 0; if (!(h > 0)) return 0; const R = Math.max(12, Math.min(120, q.R)); return Math.sqrt(h * R) / Math.max(40, Math.hypot(q.X - x, q.Z - z) - R * 0.6); };
function hotStep(eye, F) {
  const still = TK !== null || hotT < 0, dt = still ? 0 : Math.max(0, S.t - hotT); hotT = S.t;
  // велик пожар ровно настолько, сколько от вещи ещё стоит: пока срез над крышей — его не видно, а догорающая куча не важнее дома, что занялся за ней
  const size = q => blazeOf(q, eye[0], eye[2], F);
  const top = pyres.map(q => [size(q), q]).filter(q => q[0] > HOT.SEE).sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]), least = top.length > 1 ? size(top[1]) : 0, out = top[0] && !hotNow.includes(top[0]) ? (size(hotNow[0]) < size(hotNow[1]) ? 0 : 1) : -1;   // out — чьё место самому крупному
  for (let i = 0; i < 2; i++) {
    let q = hotNow[i]; const good = q && i !== out && size(q) > HOT.SEE && (top.includes(q) || size(q) * HOT.MORE > least), k = i * 4 + 3;
    if (!good) hotBuf[k] = Math.max(0, hotBuf[k] - (still ? 1 : dt / HOT.SEC)); else hotBuf[k] = Math.min(1, hotBuf[k] + dt / HOT.SEC);
    if (!good && hotBuf[k] <= 0) { q = hotNow[i] = top.find(t => t !== hotNow[1 - i]) || null; if (q && still) hotBuf[k] = 1; }
    if (q) hotBuf.set([q.X, q.Z, q.R + 14], i * 4);
  }
  return hotBuf;
}
function palStep() {
  const F = burnNow(); if (UND || cart || !burnsAt(F)) { if (palOn) { R.setPal(null); palOn = false; palAt = null; } return; }
  if (palAt && palAt[3] === CX && palAt[4] === CY && ((Math.abs(F - palAt[2]) < (F >= 0 && F < CROSS + 0.4 ? 0.02 : 0.35) && Math.hypot(S.x - palAt[0], S.y - palAt[1]) < 90) || (S.t >= palAt[5] && S.t - palAt[5] < 0.1))) return;   // и не чаще десяти раз в секунду
  palAt = [S.x, S.y, F, CX, CY, S.t]; const d = palFlames(F, { at: [S.x, S.y], cx: CX, cy: CY, ground: groundY, free: (x, y, m = 0) => W.onArtery(x, y, 1 + m) || waterAt(x, y) > 0 || sparedAt(x, y, m) || noGround(x, y), stay: [...palStay, ...(talk && talk.loc && Number.isFinite(talk.loc.x) ? [[talk.loc.x + talk.loc.w / 2, talk.loc.y + talk.loc.h, 16]] : []), ...figs.filter(f => f.leave !== undefined && !f.left && F > f.leave - 60).map(f => { const a = f.mem && f.mem.at ? f.mem.at : [f.p[0], f.p[2]]; return [a[0] + CX, a[1] / ZS + CY, 16]; })] }); palOn = d.length > 0; palPts = d; R.setPal(d);
}
function footY(x, y) {
  if (UND) { const v = UND.P.floor(x - CX, (y - CY) * ZS); return v !== null ? v : (UND.P.floor(S.x - CX, (S.y - CY) * ZS) ?? 0); }   // изнанка: пол места; мимо пола — тот, где стоит
  if (!S.vol) return groundY(x, y);
  for (const F of floors) if (x > F.x0 && x < F.x1 && y > F.y0 && y < F.y1 && (!F.on || F.on())) { const v = F.f(x, y); if (v !== null) return v; }
  return groundY(x, y);
}

// стоит ли точка карты внутри упора (стена, ствол, фигура) — для выбора места, где встать
function blockedAt(x, y, pad = 5) {
  if (UND) return UND.P.floor(x - CX, (y - CY) * ZS) === null;
  if (W.isBlocked(x - 6, y - 23, solidLocs, null)) return true;
  for (const b of blockers) {
    if (b.on && !b.on()) continue;                                                        // открытая дверь, вещь, что ещё не проступила
    if (b.r !== undefined) { if (Math.hypot(x - b.x, (y - b.y) * ZS) < b.r + pad) return true; }
    else if (b.slab) { const dx = x - CX - b.X, dz = (y - CY) * ZS - b.Z, lx = dx * b.cr - dz * b.sr, lz = dx * b.sr + dz * b.cr, i = Math.floor(lx / b.k + b.w / 2); if (Math.abs(lz) <= b.half + pad && i >= 0 && i < b.w && b.cols[i] === 1 && (!b.live || b.live(x, y))) return true; }
    else if (x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad) return true;
  }
  return false;
}

function say(msg) { if (seam || S.fall) return; const el = $('p3load'); if (el) { el.hidden = false; el.textContent = GAME ? 'собираю мир игры — несколько секунд' : msg; } }   // на шве сборку показывает изнанка, не строка

// ── картина пропала (blackout.js) ── телефон отобрал видеокарту: ждём её, собираем мир на том же месте, а не отдаёт — обновляем страницу и встаём туда же
const TOUCH = !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
let hidAt = -Infinity, badFrames = 0, probe2 = null;     // hidAt — когда страницу прятали; probe2 — жив ли обычный холст: у айфона вместе с картиной гибнут и они
document.addEventListener('visibilitychange', () => { hidAt = performance.now(); });
const epoch = () => Date.now() / 1000;
function glassOn() {                                     // рисовальщик заново: на том же холсте, в той же мере
  weaveWith(STAGE && STAGE.weave);                        // на сцене — круг по земле от удара (stagewave.js); без неё — null, шейдеры прежние
  R = createRenderer($('p3c'), { nightRoad: NIGHT_ROAD, power: TOUCH ? 'default' : 'high-performance' });
  R.bstroke = BSTROKE; resize(); noiseTex = R.noiseTexture(blueNoise(64), 64);
}
function glassGuard(canvas) {
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (S.t > 90) black.tries = 0; if (blackLost(black, document.hidden ? 0 : (performance.now() - hidAt) / 1000)) { if (!S.fall) { seam = null; if (shell) shell.seam('cancel', {}); } say('собираю мир заново'); } });
  canvas.addEventListener('webglcontextrestored', () => { black.back = true; });
  try { probe2 = document.createElement('canvas'); probe2.width = probe2.height = 320; const g = probe2.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320); } catch (e) { probe2 = null; }
}
const canvasAlive = () => { try { return !probe2 || probe2.getContext('2d').getImageData(160, 160, 1, 1).data[0] > 200; } catch (e) { return true; } };
function glassReload() {
  RIDE.cut(); try { if (TRIP.on) sessionStorage.setItem(TRIP_KEY, JSON.stringify({ t: TRIP.t, at: Date.now() / 1000 })); } catch (e) { /* не помнится — отпустило */ }
  saveBurn(); try { const at = !S.held && !S.fall && !S.wake && !UND && !(cart && !cart.game) && !HST.inside;   // ехал в вагонетке — встанет там, где спустился
  sessionStorage.setItem(BLACK.KEY, blackNote(black, epoch(), at ? { x: S.x, y: S.y, yaw: S.yaw, phase: S.phase } : { x: NaN, y: NaN, yaw: 0, phase: S.phase })); } catch (e) { /* не помнится — проснётся дома */ }
  if (AUTO && !AUTO.bye()) return;                        // автобегалка после обновления идёт дальше без нажатия; обновляется всё время — стоит и говорит причину
  location.reload();
}
function glassStep(dt) {
  const w = blackStep(black, dt, { seen: !document.hidden, busy: S.busy });
  if (w === 'load') { glassReload(); return; }
  if (w === 'tell') { const el = $('p3load'); if (el) { el.hidden = false; el.textContent = 'браузер забрал у страницы видеокарту: закрой лишние вкладки и открой игру заново'; } return; }
  if (w !== 'build') return;
  RIDE.cut();                                             // мир соберётся заново вокруг того, кто стоит на земле
  if (!canvasAlive()) { glassReload(); return; }          // рисунки мира тоже погибли — собирать не из чего
  try { glassOn(); } catch (e) { black.lost = true; return; }   // отобрали снова — ждём дальше
  if (S.fall) return;                                     // падает — дом соберётся сам
  if (cart) { loadCart(cart.game ? cartSeat() : null).catch(fail); return; }
  if (UND) { const at = [S.x, S.y, S.yaw]; loadUnder(UND.key).then(() => { if (UND && UND.P.floor(at[0] - CX, (at[1] - CY) * ZS) !== null) { S.x = at[0]; S.y = at[1]; S.yaw = at[2]; } }, fail); return; }
  if (S.held) { loadScene(S.scene, true).then(() => { if (shell) shell.worldReady(); }).catch(fail); return; }      // FALL IN нажали, пока мир собирался заново, — впустить
  moveTo({ x: S.x, y: S.y }, false, true);
}
// кадр бросил ошибку: прежде цикл на этом вставал насовсем. Теперь следующий кадр пробует снова; ошибка уходит в журнал браузера, а не напечаталось две
// секунды подряд — причина строкой: с чужого телефона журнала не прочесть
function frameFail(e) {
  if (++badFrames === 1) setTimeout(() => { throw e; }, 0);
  if (AUTO && badFrames === 90) glassReload();            // смотреть некому — поднимается сама
  if (badFrames === 120) { const el = $('p3load'); if (el) { el.hidden = false; el.textContent = 'кадр не печатается: ' + (e && e.message || e); } }
}
// ?diag=1 — что за телефон и что с картиной, строками поверх кадра: снимок экрана вместо журнала браузера
function diagLines() {
  const pre = document.createElement('pre'), errs = [], add = m => { errs.push(String(m).slice(0, 160)); if (errs.length > 5) errs.shift(); }; pre.id = 'p3diag';
  pre.style.cssText = 'position:fixed;left:8px;top:calc(8px + env(safe-area-inset-top, 0px));right:8px;z-index:2147483647;margin:0;padding:8px;background:#0D0B0A;color:#D9CFB8;font:11px/1.4 monospace;white-space:pre-wrap;pointer-events:none';
  document.body.append(pre); addEventListener('error', e => add(e.message)); addEventListener('unhandledrejection', e => add('обещание: ' + (e.reason && e.reason.message || e.reason)));
  let frames = 0, at = performance.now(); const count = () => { frames++; requestAnimationFrame(count); }; requestAnimationFrame(count);
  setInterval(() => {
    const now = performance.now(), fps = frames * 1000 / (now - at), gl = R && R.gl, x = gl && !gl.isContextLost() && gl.getExtension('WEBGL_debug_renderer_info'), os = /OS (\d+[_\d]*)|Android [\d.]+|Windows NT [\d.]+|Mac OS X [\d_.]+/.exec(navigator.userAgent); frames = 0; at = now;
    pre.textContent = ['оттиск ' + (window.ARDET_BUILD || 'локальный') + ' · ' + (os ? os[0] : '?') + ' · Safari ' + ((/Version\/([\d.]+)/.exec(navigator.userAgent) || [])[1] || '—'), 'карта: ' + (gl ? (x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.isContextLost() ? 'ОТОБРАНА' : 'имя скрыто') : 'НЕТ WebGL2'),
      'экран ' + innerWidth + '×' + innerHeight + ' ×' + devicePixelRatio + ' · кадр ' + (R ? R.w + '×' + R.h : '—') + ' · точка ' + pix + (black.thrift ? ' (бережно ' + black.thrift + ')' : ''), 'кадров в секунду ' + fps.toFixed(0) + ' · отбирали картину ' + black.n + ' · обновлялась ' + black.tries,
      'место ' + S.scene + ' · ' + (S.busy ? 'собирается' : S.held ? 'за заглавной' : S.wake ? 'просыпается' : 'идёт') + (badFrames ? ' · кадров с ошибкой ' + badFrames : ''), ...errs.map(m => '! ' + m)].join('\n');
  }, 1000);
}
async function boot() {
  const canvas = $('p3c');
  if (Q.get('diag') === '1') diagLines();
  glassGuard(canvas); glassOn();
  if (qn('ui', 1) === 0) $('p3').classList.add('bare');
  if (!GAME) canvas.tabIndex = 0;                         // проба — мир сразу; в игре холст до входа вне обхода Tab (критика 22.12, И8: первым по Tab — FALL IN), со входом — в нём
  bindInput(canvas);
  if (GAME) { $('p3').classList.add('game'); gameUi(); shell = initShell(HOOKS); }   // заглавная встаёт сразу; мир собирается за ней
  await (CART_Q ? loadCart() : UNDER_Q ? loadUnder(UNDER_Q, true, UNDER_FROM) : loadScene(S.scene, true));
  if (blackAt) { if (blackAt.yaw !== null) S.yaw = blackAt.yaw; if (blackAt.phase !== null) S.phase = blackAt.phase; }   // ?cart=1 — сразу карта вагонетки; ?under=u5 — сразу вниз
  worldUp = true; if (shell) shell.worldReady();
  glassLoop();
  let last = performance.now();
  // шаг кадра — от нуля до 0,1 с. Метка кадра бывает раньше «last»: это время начала кадра, а его начало браузер отметил, пока
  // главный поток ещё дособирал сцену. Ранний FALL IN входит в мир здесь же, в worldReady, — и пробуждение начиналось
  // с −0,6 с (круг правок 22.12, находка проверки: через 5 с после готовности пробуждение стояло на −0,21 из 24)
  const loop = now => {
    requestAnimationFrame(loop);                          // сперва — следующий кадр: ошибка в этом не остановит картину насовсем
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (black.lost) { glassStep(dt); return; }
    try {
      if (STAGE) STAGE.hear(dt);                          // ухо зала слушает каждый кадр — и на изнанке, и пока мир собирается
      if (seam && seam.stage === 'under') seamUnder(dt);
      else if (!S.busy) { if (!S.held) { step(dt); draw(); } window.__p3.ready = true; }
      badFrames = 0;
    } catch (e) { frameFail(e); }
  };
  requestAnimationFrame(loop);
}

// куда смотрит проснувшийся в развалинах: костёр — в левой трети кадра, в проломе (стоя на телефоне кадр узкий — ближе к середине)
function ruinWake(x, y) {
  const f = SCENES.fire, a = Math.atan2(x - f.cx, -(y - f.cy) * ZS) * 180 / Math.PI, half = Math.atan(Math.tan(FOV_Y / 2) * innerWidth / Math.max(1, innerHeight)) * 180 / Math.PI;
  return { yaw: a + Math.min(20, half * 0.45), pitch: 1 };
}
// ── сборка места: земля вокруг его середины, вещи карточками, объёмы, свет ──
async function loadScene(key, first = false, keep = false) {
  if (!keep) { const to = sceneOf(key); if (to && byTown(to.cx, to.cy)) burnBack(first); }                                    // в городок издалека и не ногами: пока странника не было, городок догорел
  S.busy = true; S.scene = key; F0 = burnNow(); AHEAD = aheadOf(F0); burnNext = Infinity; houseNext = Infinity; wholes = []; const tookAt = performance.now();
  if (!seam) POSTAL.drop(true);                                                               // перенесли — письмо, что лежало в поле, осталось там
  deliverPost(postMissed, POSTAL.lying());                                                      // прочитанное и пропущенное ждёт дома (post.js)
  lit = false; if (UND) { UND = null; USND.roomOn(false); USND.hum(false); USND.river(false); USND.trainStop(); underUi(); }   // поднялся (или поезд привёз) — внизу больше никого
  const SC = sceneOf(key), whoId = String(key).startsWith('who:') ? String(key).slice(4) : null;
  // середина места: в кольце — посередине его дороги (в стороне от неё — впереди по ходу), а странник стоит там, где стоял; FROM — где он (мир)
  let high = [];                                          // высокое с дороги этого кольца (world.js highThings)
  { const x = SC.cx + (SC.start ? SC.start.x : 0), y = SC.cy + (SC.start ? SC.start.y : 0), r = ringSeen(SC.cx, SC.cy), side = r >= 1 && r <= RINGS ? sideSeen(SC.cx, SC.cy) : '', gap = side ? W.roadGap(side, x, y) : 0;
    BOX = boxOf(r, side, SC.xy ? gap : 0); FROM = [x, y]; [CX, CY] = SC.xy ? midOf([x, y], BOX, { mid: side ? W.ringMid(side, r) : null, gap, v: first ? [0, 0] : Math.hypot(S.vx, S.vz) > 4 ? [S.vx, S.vz / ZS] : [-Math.sin(S.yaw) * 10, Math.cos(S.yaw) * 10] }) : [SC.cx, SC.cy]; if (side && BOX.shift) high = W.highThings(side, r); }
  // мир пересобрался вокруг стоящего: житель, что остался у него на глазах, никуда не делся
  const stayed = new Set(keep ? figs.filter(f => f.leave !== undefined && !f.left && burnNow() > f.leave - BURN.LEAVE).map(f => f.l) : []);
  RIDE.end(); dues = []; hushAt = Object.entries(HUSH).map(([id, r]) => { const l = loc(id); return l && { x: l.x + l.w / 2, y: l.y + l.h, r }; }).filter(Boolean);
  R.reset(); levels = []; beacons = []; beaconsLit = -1; walls = []; formWalls = []; archAt = []; targets = []; lights = []; blockers = []; floors = []; pyres = []; hotNow = [null, null]; hotBuf.fill(0); hotT = -1; solidLocs = W.locations; live = null; figs = []; solFig = null; who = null; S.focus = null; papers.length = 0; closeLook(); lookKept.clear(); tulip = null;
  HST.gone = burntHouse(keep); HST.at = null; loose = null; nearWas = null; HST.heart = null; HST.fill = null; HST.lamps = []; HST.inside = false;
  archVols = 0; sheet = null;
  if (seam && seam.kind === 'hold') nameOld = true; else { $('p3name').hidden = true; $('p3bLook').hidden = true; $('p3bUse').hidden = true; }   // кадр только замер — и подпись на месте: focus() перечтёт её у новой сцены
  say('земля: высота по рельефу игры');
  await nextFrame();
  const H = W.heightAt;
  // у самой середины — клетка вдвое мельче (вал, камни костра); дальше — крупнее, ярус в ярусе
  const NB = nearOf(BOX, FROM, CX, CY), { det: DB, cell: [ux, uy], fine: [fw, fh], fcell: [vx, vy] } = BOX, [ax, ay] = fineAt(BOX, FROM, CX, CY);
  const LA = makeLevel(H, CX, CY, { x0: ax, y0: ay, nx: fw / vx, ny: fh / vy, sx: vx, sy: vy });
  const L0 = makeLevel(H, CX, CY, { x0: CX + DB[0], y0: CY + DB[1], nx: (DB[2] - DB[0]) / ux, ny: (DB[3] - DB[1]) / uy, sx: ux, sy: uy, hole: LA });
  await nextFrame();
  const L1 = makeLevel(H, CX, CY, { x0: CX - 3840, y0: CY - 2160, nx: 320, ny: 360, sx: 24, sy: 12, hole: L0 });
  const FARBOX = { x0: L1.x0, y0: CY - 1920, x1: L1.x1, y1: CY + (F0 >= 0 ? 2000 : 1920) };   // вещи вдали (постройки, формы, деревья): земля второго яруса идёт дальше них
  if (BOX.shift) { FARBOX.x0 = Math.min(FARBOX.x0, FROM[0] - 3840); FARBOX.x1 = Math.max(FARBOX.x1, FROM[0] + 3840); FARBOX.y0 = Math.min(CY - ACROSS, FROM[1] - 1920); FARBOX.y1 = Math.max(CY + ACROSS, FROM[1] + 1920); }      // середина сцены впереди странника, а за спиной остаётся всё, что было видно до шва
  const from = ringSeen(FROM[0], FROM[1]); if (from <= 1) { const T = W.D.TOWN, r = from ? 40 : 700; FARBOX.x0 = Math.min(FARBOX.x0, T.x0 - r); FARBOX.x1 = Math.max(FARBOX.x1, T.x1 + r); FARBOX.y0 = Math.min(FARBOX.y0, T.y0 - r); FARBOX.y1 = Math.max(FARBOX.y1, T.y1 + r); }   // городок собран весь — и когда вошёл в него с дальнего края, и когда оглянулся из первого кольца
  await nextFrame();
  const i0 = Math.floor((-1500 - CX) / 160), i1 = Math.ceil((W.D.WORLD_W + 1500 - CX) / 160);
  const j0 = Math.floor((-1500 - CY) / 80), j1 = Math.ceil((W.D.WORLD_H + 1500 - CY) / 80);
  const L2 = makeLevel(H, CX, CY, { x0: CX + i0 * 160, y0: CY + j0 * 80, nx: i1 - i0, ny: j1 - j0, sx: 160, sy: 80, hole: L1, apron: 160000 });
  levels = [LA, L0, L1, L2];
  // костёр растёт: мера огня в узлах земли — там, куда он дойдёт до следующей сборки или уже прошёл (terrain — render.js TERRAIN_FS)
  if (burnsAt(F0 + AHEAD)) for (const L of levels) { const n = L.pos.length / 3, b = new Float32Array(n); let min = Infinity; for (let i = 0; i < n; i++) { const x = L.pos[i * 3] + CX, y = L.pos[i * 3 + 2] / ZS + CY; b[i] = waterAt(x, y) || sparedAt(x, y) ? 1e9 : landAt(x, y); if (b[i] < min) min = b[i]; } if (min < F0 + AHEAD) L.burn = b; }

  say('земля: тон, дороги, дворы');
  await nextFrame();
  const toneAt = makeToneAt(W.D, W.R);
  const rectOf = L => new Float32Array([L.x0 - CX, (L.y0 - CY) * ZS, 1 / (L.x1 - L.x0), 1 / ((L.y1 - L.y0) * ZS)]);
  // полотно дорог ярусов (три слоя: terrain.js toneCanvas; мера — NR_FINE); без ночной дороги (?nightroad=0) его нет
  const roads = NIGHT_ROAD ? NR_FINE.map(fine => ({ fine })) : [];
  const tones = [toneCanvas(L0, toneAt, W.arteryLines, RAISED, 1, roads[0]), toneCanvas(L1, toneAt, W.arteryLines, RAISED, 0.25, roads[1]), toneCanvas(L2, toneAt, W.arteryLines, RAISED, 1 / 16, roads[2]), toneCanvas(LA, toneAt, W.arteryLines, RAISED, 2, roads[3])];
  const roadTex = i => (roads[i] ? R.roadTexture(roads[i]) : null);
  if (NIGHT_ROAD) R.nightRoadAt = [CX, CY * ZS];                    // жребий пера ночной дороги — на мире: середина сцены

  say('вещи: расстановка игры');
  await nextFrame();
  // ближнее — всё; дальше — только крупное (постройки, башни): мелочь оттуда не видна
  // чего огонь не оставил, того нет: мелочь поля и квартал — дотла, место городка — развалиной (ruins.js), место кольца — тем, что от него стоит
  // (burnrings.js). Постройку, форму и дерево решает их же сборка: им нужен рост. hot — огню есть что показать в этой сцене
  const hot = burnsAt(F0 + AHEAD); if (!hot) burnNext = firstIn(FARBOX);              // огонь ещё в яме — сцена о нём не знает; выйдет и подойдёт — соберётся заново
  const burnsT = T => thingBurns(T, townSpot) && (T.kind !== 'место' || locBurns(T.loc));
  const stays = T => { if (!hot || T.kind === 'дерево' || !burnsT(T) || (T.loc && stayed.has(T.loc))) return true; const lag = T.kind !== 'место' ? (fieldStone(T) ? Infinity : 115) : townSpot(T.ax, T.gy) ? 420 : T.arch || FORM_IDS.has(formKeyOf(T.loc)) || ringShare(T.loc) ? Infinity : 200; return F0 < burnAt(T.ax, T.gy) + lag; };
  const near = W.thingsIn(CX + NB[0], CY + NB[1], CX + NB[2], CY + NB[3]).filter(stays);
  const nearSet = new Set(near.map(T => T.kind + ':' + T.ax + ':' + T.gy));
  // место, вставшее формой (таблицы BUILDS и TOWN_BUILDS), берётся всегда — и мелкое, и лежащее в земле: его рисунок
  // по земле не кладётся, землю под ним даёт форма
  const isForm = T => T.kind === 'место' && (FORM_IDS.has(T.id) || !!(T.loc && FORM_IDS.has(T.loc.streetKey)));
  // городок собран целиком, до последней машины на въезде: сцена дома видит его западную половину, а идут по нему весь (деревья дальней половины стоят и так, проще)
  const whole = ringSeen(CX, CY) === 0, ofTown = T => whole && T.kind !== 'дерево' && townSpot(T.ax, T.gy);
  const mid = W.thingsIn(FARBOX.x0, FARBOX.y0, FARBOX.x1, FARBOX.y1).filter(T => stays(T) && !nearSet.has(T.kind + ':' + T.ax + ':' + T.gy) && (isForm(T) || (!T.flat && (ofTown(T) || (T.kind === 'место' ? T.big >= (F0 >= 0 ? 1600 : 900) : T.big >= (F0 >= 0 ? 2600 : 1500))))));        // в развалинах горизонт пустее: мелочь дальних колец там спорила бы линиями с огнём и W
  // главные постройки колец — всегда: дальний ориентир, по которому видно, что впереди и откуда пришёл
  // сверх тех, что и так в ящике, — четыре самых высоких над горизонтом (из городка — два): все десять стоили сборке 0,4 с и пятой части листа. И прочее, что с дороги этого кольца выше семи градусов
  const held = new Set([...near, ...mid].map(T => T.loc).filter(Boolean)), grand0 = grandFrom(from, [CX, CY], W.grandThings().filter(T => !held.has(T.loc) && stays(T))), grand = [...grand0, ...[...high, ...postWrites(from)].filter((T, i, L) => !held.has(T.loc) && stays(T) && !grand0.some(q => q.loc === T.loc) && L.findIndex(q => q.loc === T.loc) === i)], afar = new Set(grand);      // afar — стоят дальше края вещей: ради огня, дошедшего до них, мир не пересобирается
  const all = [...near, ...mid, ...grand];
  // в игре дерево всегда стоит формой: рисунок его в лист не нужен — а их сотни, и лист с ними вырастал вчетверо (замер 30.12). В пробе объём можно выключить, там — как было
  const bare = GAME && S.vol, grown = T => bare && T.kind === 'дерево' && !!T.tree && !T.flat, woods = all.filter(grown);
  const upright = all.filter(T => (!T.flat || isForm(T)) && !grown(T)), flat = near.filter(T => T.flat && !isForm(T));

  // поляны форм: считаются здесь, до рисунка по земле, и тем же списком живёт отсев карточек ниже.
  // Нарисованный двор плоской игры (archground: П-забор и утварь по краю) ложится на землю раньше,
  // чем собираются формы, — и проступал из-под своего же двора, собранного объёмом
  // ruin — поляна будущей груды: пока огонь туда не дошёл, там всё прежнее — дерево стоит и сгорает само, только без остова: на его месте будет груда
  const clears = [], gladeOf = (x, y) => { let g = 0; for (const q of clears) if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1) { if (!q.ruin) return 2; g = 1; } return g; }, inClear = (x, y) => { const g = gladeOf(x, y); return g === 2 || (g === 1 && F0 > burnAt(x, y) + 115); };   // мелочь поляны догорает за тот же путь, что и вся трава поля; дерево — своим ростом (plant)
  // места-формы сцены: row — прежняя форма, ruin — развалина на её месте. when: 'whole' — огонь не дойдёт сюда до следующей сборки, 'gone' — прошёл
  // давно, 'near' — между: нужны обе. Дом пробуждения горит между сборками, а не на глазах: в горящем не просыпаются
  const rowsNow = [];
  { const seen = new Set(), add = (row, ruin, l) => {
      const q = row || ruin, k = q[2], c = q[5] || [-l.w / 2, l.w / 2, -l.h, 0], rad = Math.hypot(c[1] - c[0], c[3] - c[2]) * k / 2, b = locBurns(l) && hot ? bAt(l) : Infinity, here = l.x + l.w / 2 > FARBOX.x0 - rad && l.x + l.w / 2 < FARBOX.x1 + rad && l.y + l.h > FARBOX.y0 - rad && l.y + l.h < FARBOX.y1 + rad;   // here — в этой сцене место вообще есть: ради прочих её не пересобирают
      const when = l.id === 'wake_house' ? (HST.gone ? 'gone' : 'whole') : F0 + AHEAD < b - rad ? 'whole' : F0 > b + rad + 330 && (!row || F0 > b + rad + burnW(topOf(row)) * BURN_END) ? 'gone' : 'near';
      if (here && b < Infinity && when === 'whole') { if (l.id === 'wake_house') houseNext = b - HOUSE_LAG; else burnNext = Math.min(burnNext, b - rad); }
      rowsNow.push({ row, ruin: b < Infinity ? ruin : null, l, b, rad, when });
    };
    for (const r of ALL_BUILDS) { if (seen.has(r[0])) continue; seen.add(r[0]); const l = loc(r[0]); if (l && l.after && !burntId(l.after)) continue; if (l && Number.isFinite(l.x)) add(r, townSpot(l.x + l.w / 2, l.y + l.h) ? ruinRowOf(r[0]) : null, l); }
    for (const r of RUIN_ROWS) { if (seen.has(r[0])) continue; seen.add(r[0]); const l = loc(r[0]); if (l && Number.isFinite(l.x)) add(null, r, l); }
    const stands = (l, ruin) => !ruin && !townSpot(l.x + l.w / 2, l.y + l.h) && ringShare(l) > 0;       // камень кольца огонь оставил — и поляна при нём: обгорелым деревьям на ней не расти
    for (const { row, ruin, l, b, when } of rowsNow) for (const r of [(when !== 'gone' || stands(l, ruin)) && row, when !== 'whole' && ruin]) {
      if (!r || !r[5]) continue;
      const [, , k, [dx, dy], , clear, o = {}] = r, gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy;
      if (gx < FARBOX.x0 || gx > FARBOX.x1 || gy < FARBOX.y0 || gy > FARBOX.y1) continue;
      for (const c of [clear, ...(o.clears || [])]) clears.push({ x0: gx + c[0] * k, x1: gx + c[1] * k, y0: gy + c[2] * k / ZS, y1: gy + c[3] * k / ZS, ruin: r === ruin && when === 'near', b });
    } }

  const marksHere = whole ? [] : markThings().filter(q => q.x > FARBOX.x0 && q.x < FARBOX.x1 && q.y > FARBOX.y0 && q.y < FARBOX.y1 && gladeOf(q.x, q.y) !== 2);      // приметы (landmarks3.js) — где нет чужой поляны
  for (const q of marksHere) clears.push({ x0: q.x - q.r, x1: q.x + q.r, y0: q.y - q.r / ZS, y1: q.y + q.r / ZS, ruin: false, b: Infinity, mark: true });

  // лежачее и дворы — рисунком на земле ближних ярусов
  const decalOf = L => {
    const cv = document.createElement('canvas'); cv.width = L.x1 - L.x0; cv.height = L.y1 - L.y0;
    const dc = cv.getContext('2d'); dc.imageSmoothingEnabled = false;
    dc.save(); dc.translate(-L.x0, -L.y0); W.setCtx(dc);
    try { W.drawYards(dc, L.x0, L.y0, cv.width, cv.height); } catch (e) { console.warn('дворы', e); }
    for (const q of clears) if (!q.ruin || F0 > q.b) dc.clearRect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0);     // двор формы рисует сама форма
    for (const T of flat) { W.setCtx(dc); try { T.draw(dc); } catch (e) { console.warn('лежачее', T.id || T.name, e); } }
    dc.restore();
    return cv;
  };
  // лист — на час сцены (proto3d/sheet.js): рисунки игры зажигают огни по нему, а не по старту часов игры
  const ph0 = first ? qn('phase', PHASES[SC.phase][0]) : S.phase;
  const decal = atPhase(ph0, () => decalOf(L0)), decalA = atPhase(ph0, () => decalOf(LA));

  say('вещи: рисунки в лист (' + upright.length + ')');
  await nextFrame();
  let atlas = atPhase(ph0, () => buildAtlas(upright, W.setCtx, 2048));
  if (atlas.canvases.length > 1) atlas = atPhase(ph0, () => buildAtlas(upright, W.setCtx, 4096));
  if (atlas.failed.length) console.warn('не нарисовалось:', atlas.failed.slice(0, 12));
  // за огнём рисовать нечего: вещей нет — у листа ни одной страницы, и сцена собирается без листа (Г1, прогоны 21.12: досборка
  // мира за огнём падала «проба не собралась: …reading 'getContext'» — бралась страница, которой нет)
  const page0 = atlas.canvases[0] || null;
  const AS = atlas.size, AD = page0 ? atlas.datas[0] : null;
  // постройки колец, чей оттиск зависит от часа (proto3d/sheet.js): у них живой слой (split) или лампы в теле. Тело — готовым
  // (на него ложится живое при перепечатке), лампы — по телу. Гаснут лампы днём после света (ниже): свет горящего окна
  // считается при сборке, в паузе, а не в кадр, когда стемнеет
  const actx = page0 ? page0.getContext('2d') : null, blank = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
  const sheetCards = [];
  for (const c of atlas.cards) {
    const T = c.thing, still = T.arch && T.loc.archDraw.static === true;
    if (c.page !== 0 || T.kind !== 'место' || !T.arch || (still && !hasCandle(AD, AS, c.slot))) continue;   // неподвижна и без свечи — от часа не зависит
    const body = bodyOf(c, W.setCtx, blank), mask = lampsOf(c, body);
    if (still && !mask) continue;                                                       // свеча её — не лампа (угли): горит всегда
    c.sheet = { hour: hourOf(ph0), body, mask, still, lit: new Map() };
    sheetCards.push(c);
  }
  const atlasTex = page0 ? R.canvasTexture(page0, { mip: true, nearest: true }) : null;   // листа нет — и текстуры нет: карточек ноль, кадр их не рисует

  say('сцена');
  await nextFrame();
  R.addLevel({ ...LA, rect: rectOf(LA) }, R.canvasTexture(tones[3]), R.canvasTexture(decalA, { nearest: true }), R.heightTexture(LA.H, LA.nx + 1, LA.ny + 1), roadTex(3));
  R.addLevel({ ...L0, rect: rectOf(L0) }, R.canvasTexture(tones[0]), R.canvasTexture(decal, { nearest: true }), R.heightTexture(L0.H, L0.nx + 1, L0.ny + 1), roadTex(0));
  R.addLevel({ ...L1, rect: rectOf(L1), shadow: false }, R.canvasTexture(tones[1]), null, null, roadTex(1));
  R.addLevel({ ...L2, rect: rectOf(L2), shadow: false }, R.canvasTexture(tones[2]), null, null, roadTex(2));
  // холсты полотна отданы рисовальщику текстурами — память холстов сразу назад: иначе собранное место держит её до следующей
  // сборки (замер 22.12, стол: страница легче на 55 МБ). Картинка узлов (land) мала — остаётся как есть
  for (const road of roads) road.r.width = road.r.height = road.g.width = road.g.height = 0;
  for (const cv of [...tones, decal, decalA]) if (cv) cv.width = cv.height = 0;            // и тон земли, и рисунок на ней: телефону эта память дороже всего (28.12)

  // ── карточки ──
  const cards = atlas.cards.filter(c => c.page === 0), extra = [];
  // восьмое число — мера огня у опоры (0 — не горит): мелочь поля сгорает карточкой (render.js CARD_FS)
  const fireOf = c => { const T = c.thing; if (!hot || !burnsT(T)) return 0; const b = burnAt(T.ax, T.gy); if (b <= F0 + AHEAD) return fieldStone(T) ? b + 1e5 : b; if (!afar.has(T)) burnNext = Math.min(burnNext, b); return 0; };
  const row = (c) => { const t = c.tf || { rot: faceOf(c.wx0 + c.w / 2, c.thing.gy) }; return [c.X, c.Y, c.Z, c.w, c.h, c.dy, t.rot, fireOf(c), c.u0 / AS, c.v0 / AS, c.u1 / AS, c.v1 / AS]; };
  for (const c of cards) {
    const T = c.thing, ax = c.wx0 + c.w / 2;
    c.X = ax - CX; c.Y = groundY(ax, T.gy); c.Z = (T.gy - CY) * ZS; c.dy = T.gy - (c.wy0 + c.h);
    // место с чужим именем (палатка, равнина) зовётся по знакомству: до встречи — «Палатка», «Равнина» (world/names.js PLACE_OF)
    // в палатке сидит Старец: его фигура внутри формы, точка взгляда у них одна — разговор с ним идёт и от палатки
    // оборот таблички и изнанка постройки (у прежней игры — «↺ ОБОЙТИ»): тот же текст получает тот, кто обошёл вещь ногами
    const bk = T.loc && /_(flip|around)$/.test(T.loc.useAction || '') ? useTexts[T.loc.useAction] : null;
    if (T.name && T.look && !(T.loc && T.loc.npc)) targets.push({ id: T.id || null, X: c.X, Y: c.Y + Math.min(c.h, 30) * 0.5, Z: c.Z, get name() { return T.loc && PLACE_OF[T.loc.id] ? nameOf(T.loc) : T.name; }, look: T.look, ...(T.loc && T.loc.id === 'tent' ? talkOf(loc('elder_home')) : {}),
      back: bk && bk.text ? { name: bk.title, look: bk.text, dir: () => (formBack.has(T.id) ? formBack.get(T.id) : faceOf(ax, T.gy) + Math.PI) } : null, r: Math.max(30, c.w * 0.7), size: c.w * 0.7, card: c });   // size — мера на глаз (фокус, ux.js): у бирки — её ширина, а не планка досягаемости
  }
  const byId = id => cards.find(c => c.thing.id === id || !!(c.thing.kind === 'место' && c.thing.loc && c.thing.loc.streetKey === id));

  // ── объёмы: что есть в этом месте, собирается; его карточка в объёмном виде прячется ──
  const hidden = new Set(), statics = new Mesh(), reds = new Mesh(), sunless = new Mesh();   // reds — формы с киноварью массой (o.redMass): своей формой, ночью — тоном
  // сгоревшее целым (eatghost.js): husk — вершины развалин в общем наборе [от, до, чьё], stood — что огонь ещё не доел (у рисовальщика оно и так целое), parts — чем собрать остальное, если странник съест хлеб под бородой
  const log = statics.log = hot ? { husk: [], stood: new Set(), trees: [], grown: [], parts: [] } : null, husk = (n, id) => { if (log && statics.p.length > n) log.husk.push([n / 3, statics.p.length / 3, id]); };
  const at = (gx, gy) => [gx - CX, groundY(gx, gy), (gy - CY) * ZS];
  // ── огонь в сцене ── burning — прежние вещи, что горят или стоят обгоревшими; burningRed — то же с киноварью массой; rising — развалины, что проступают
  // из-под них. У каждой вершины подпись (burnlook.js): мера огня, высота, рост, остаток
  const fireSet = () => ({ m: new Mesh(), sig: [] }), burning = fireSet(), burningRed = fireSet(), rising = fireSet(), casts = new Map();
  const markOf = m => [m.p.length, m.n.length, m.a.length, m.q.length, m.i.length], backTo = (m, k) => { m.p.length = k[0]; m.n.length = k[1]; m.a.length = k[2]; m.q.length = k[3]; m.i.length = k[4]; };
  const bXZ = (X, Z) => burnAt(X + CX, Z / ZS + CY), bOf = town => { const f = burnIn(town); return (X, Z) => f(X + CX, Z / ZS + CY); };   // bOf — мера внутри одной вещи (town — её ряд, burn.js laneOf): не рвётся ни на черте городка, ни там, где круг медлит
  // собрать в набор и подписать; o.gone(r) — прошёл ли её огонь совсем: тогда формы в сцене нет (null)
  // one — мера одна на всю вещь (дерево); иначе форма разбирается на куски, что держатся вместе (burnlook.js partsOfForm); raw — длинные грани не дробить: вещь только чернеет
  const kindle = (set, build, base, o = {}, gone = null) => { const k = markOf(set.m), v0 = k[0] / 3, one = o.one !== undefined; build(set.m); if (!one && !o.raw) splitLong(set.m, k[4]); const v1 = set.m.p.length / 3, r = burnVerts(set.m.p, v0, v1, base, one ? () => o.one : o.by || (o.town === undefined ? bXZ : bOf(o.town)), { ...o, parts: one || o.by ? null : partsOfForm(set.m.p, v0, v1, set.m.i, k[4], set.m.i.length, typeof base === 'function' ? base : () => base) }); if (gone && gone(r)) { backTo(set.m, k); return null; } r.i0 = k[4]; r.i1 = set.m.i.length; set.sig.push(r.data); if (set !== rising && !one && o.spans !== null) pyre(set.m.p, v0, v1, r, o.spans); return r; };
  // длинное (эстакада) — по пролётам: горит оно не всё разом, и считать его одним пожаром во весь горизонт нельзя
  const pyre = (p, v0, v1, r, spans) => {
    const box = n => { const M = new Map(); for (let i = v0; i < v1; i++) { const x = p[i * 3], z = p[i * 3 + 2], key = n ? Math.floor(x / n) + ',' + Math.floor(z / n) : '', b = r.data[(i - v0) * 4], e = b + burnW(r.data[(i - v0) * 4 + 2]) * BURN_END; let q = M.get(key); if (!q) M.set(key, q = { x0: x, x1: x, z0: z, z1: z, b0: b, b1: e }); q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); q.z0 = Math.min(q.z0, z); q.z1 = Math.max(q.z1, z); q.b0 = Math.min(q.b0, b); q.b1 = Math.max(q.b1, e); } return [...M.values()]; };
    for (const q of box(spans ? 160 : 0)) pyres.push({ X: (q.x0 + q.x1) / 2, Z: (q.z0 + q.z1) / 2, R: Math.hypot(q.x1 - q.x0, q.z1 - q.z0) / 2, H: r.H, b0: q.b0, b1: q.b1 });
  };
  const holeSets = [];                                    // проёмы земли по местам: у сгоревшего — свои
  const place = (gx, gy, fn, k = 1, to = statics) => { const p = at(gx, gy); to.push().move(p[0], p[1], p[2]); if (k !== 1) to.scale(k); fn(to, p); to.pop(); if (to === statics && !hot && statics.p.length > 3e5) statics.seal(); };      // целый мир собирается кусками: телефону не держать весь набор обычными числами
  // упор по следу вещи: прямоугольник в её осях (x вправо, z на юг) — в точки мира
  const feet = [];                                       // следы выросших вещей на карте — чтобы следующая не въехала в прежнюю
  // пятое число упора — высота его верха (в мерах формы): кто стоит выше (на лестнице развалины), того он не держит
  const foot = (gx, gy, k, [x0, x1, z0, z1, top, low]) => { const f = { x0: gx + x0 * k, x1: gx + x1 * k, y0: gy + z0 * k / ZS, y1: gy + z1 * k / ZS }; if (top !== undefined) f.top = groundY(gx, gy) + top * k; if (low !== undefined) f.low = groundY(gx, gy) + low * k; blockers.push(f); feet.push(f); };
  const grow = (c, k) => { const tg = targets.find(t => t.card === c); if (tg) { tg.X = c.tf.X; tg.Z = c.tf.Z; tg.Y = c.tf.Y + Math.min(c.h * k, 44) * 0.5; tg.r = Math.max(tg.r, c.w * k * 0.6); tg.size = Math.max(tg.size || 0, c.w * k * 0.6); } };

  const TW = W.D.TOWN, TC = [(TW.x0 + TW.x1) / 2, (TW.y0 + TW.y1) / 2], inTown = (x, y) => x > TW.x0 && x < TW.x1 && y > TW.y0 && y < TW.y1;
  const burnTree = LOOK_ON ? fireSet() : burning, riseTree = LOOK_ON ? fireSet() : rising, burnIron = LOOK_ON ? fireSet() : burning, burnStone = LOOK_ON ? fireSet() : burning;                       // деревья: в рисовке кольца живое печатает прежняя рука — своим набором, железо и камень линии неба — веществом; без рисовок набор общий, как был
  const faceOf = (gx, gy) => (inTown(gx, gy) ? 0 : Math.atan2(TC[0] - gx, (TC[1] - gy) * ZS));   // в городке — лицом на юг, за городком — к городку
  const seenBuild = new Set(['campfire', 'firelog']);
  const cf = byId('campfire');
  if (cf) {
    const fcx = CF.x + FIRE_PARTS.FX, fcy = CF.y + FIRE_PARTS.FY, base = at(fcx, fcy);
    const g = (x, z) => groundY(fcx + x, fcy + z / ZS) - base[1];
    place(fcx, fcy, m => fireStatic(m, g));
    hidden.add(cf);
    blockers.push({ x: fcx, y: fcy, r: 20 });
    live = { fire: base, core: new Mesh(), hull: new Mesh(), wm: new Mesh(), w: null, sim: makeWSim(), mem: {} };
    live.light = { X: base[0], Y: base[1] + 9, Z: base[2], r: 215, k: 1.25, warm: true, breath: 0.26, ph: 0, flicker: 0.1, fire: true };
    lights.push(live.light);
    // кость с зарубками — у камней, перед бревном, поперёк взгляда сидящего; по зарубке на каждое возвращение (pathways.js)
    { const [dx, dy] = TALLY.AT, p = at(fcx + dx, fcy + dy); statics.push().move(p[0], p[1], p[2]).rotY(Math.atan2(-dx, -dy) + Math.PI).scale(TALLY.K); buildTally(statics, burnMem.trips); statics.pop(); }
    const lg = loc('firelog'), lc = byId('firelog');
    if (lg && lc) { place(lg.x + 15, lg.y + lg.h - 2, m => buildLog(m)); hidden.add(lc);
      // на бревно садятся (у прежней игры — «СЕСТЬ», sitOnLog): W зовёт «Садись, раз не ты» и «досидишь до тишины —
      // экскурсия окончена». Сел — глаз ниже, лицом к огню; шагнул — встал (как с края кровати)
      const sx = lg.x + 15, sy = lg.y + lg.h - 2, sp = at(sx, sy);
      for (let i = targets.length - 1; i >= 0; i--) if (targets[i].id === 'firelog') targets.splice(i, 1);   // общая цель места — без дела; её место занимает эта
      if (lg.look) targets.push({ id: 'firelog', X: sp[0], Y: sp[1] + 10, Z: sp[2], name: lg.name, look: lg.look, get use() { return Math.hypot(S.x - this.seat.x, (S.y - this.seat.y) * ZS) < SIT_REACH ? 'sit' : null; }, useLabel: '⌂ сесть',
        seat: { x: sx, y: sy, yaw: Math.atan2(-(fcx - sx), (fcy - sy) * ZS) }, r: 30 }); }
  }
  const jh = loc('jester_home'), jc = byId('jester_home');
  if (jh && live) {
    live.w = at(jh.x + 12, jh.y + 46);
    // у огня он садится лицом к нему (чуть вполоборота); кости, которые он подкидывает, лежат у его бедра — в мире, не при фигуре
    { const seat = wSeat(live.w, live.fire, W_YAW); live.turn = seat.turn; live.sim.jug.fire = seat.fire; live.yaw = W_YAW;
      const bp = at(jh.x + 12 + seat.pile[0], jh.y + 46 + seat.pile[1] / ZS); statics.push().move(bp[0], bp[1], bp[2]).rotY(W_YAW + seat.turn); buildBonePile(statics); statics.pop(); }
    if (jc) hidden.add(jc);
    blockers.push({ x: jh.x + 12, y: jh.y + 46, r: 7 });
    // имя — по знакомству: пока не представился («W.»), строка пустая; дело — говорить (протокол беседы)
    targets.push({ id: 'jester_home', X: live.w[0], Y: live.w[1] + 30, Z: live.w[2], name: '', look: jh.look, ...talkOf(jh), r: 34 });   // имён фигуры не носят (слово автора 11.12): имя W — в шапке протокола
  }
  // у каждой вещи в объёме — своя привязка (tf): где стоит ось, во сколько раз крупнее рисунка, как повёрнута;
  // по ней ставятся её свет и взгляд на неё
  // поляны: где форма встала крупнее своего рисунка, деревья и мелочь поля убираются (игра сажала их вокруг рисунка)
  const formed = new Set(), tenants = new Map();                             // clears и inClear собраны выше, до рисунка по земле
  // o — что форме нужно от земли: holes — проёмы в земле (['e', x, z, rx, rz] — эллипс, ['p', [x, z], …] — выпуклый
  // многоугольник; в мерах формы): землю там даёт сама форма; floor(x, z, g) — её пол под ногами идущего (высота
  // в мерах формы от её начала либо undefined — «тут пола нет»), в пределах floorBox (по умолчанию — поляна).
  // Сборщику вторым доводом идёт g(x, z) — высота земли под точкой формы, в её мерах, от её начала
  // жители съезжают раньше огня (burn.js LEAVE): movedOut — к сборке их уже нет; leaveOf — мера, с которой уходят на глазах у сцены (draw)
  const movedOut = l => hot && locBurns(l) && F0 > bAt(l) - BURN.LEAVE && !stayed.has(l), leaveOf = l => (hot && locBurns(l) ? bAt(l) : undefined);
  // цель сгорающего места: в городке её сменит развалина; в кольце у обгоревшего — один уцелевший абзац прежних слов, последний, и печать «ПОГАШЕНО»
  const scorch = (t, l, spot) => { t.spot = spot; const say = l.look !== undefined ? () => l.look : () => t.look0, was = t.shown; t.look0 = t.look;
    if (spot.share > 0) Object.defineProperties(t, { look: { configurable: true, enumerable: true, get: () => (spot.fallen() ? lastWords(say()) : say()) }, act: { configurable: true, enumerable: true, get: () => (spot.fallen() ? STAMPS.quenched : '') }, ruin: { configurable: true, enumerable: true, get: () => spot.fallen() } });
    t.shown = () => (spot.share > 0 || !spot.fallen()) && (!was || was()); };
  // огонь одного места: b — его мера, H — рост прежней вещи (по нему идёт срез), lit — занялось, fallen — срез прошёл половину: дальше в силе
  // развалина — её упоры, пол и слова; share — доля роста, что останется (кольца: burnrings.js)
  const spotOf = (b, H = 60, share = 0) => { const q = { b, H, share, b1: b + burnW(H) * BURN_END, lit: () => burnNow() > q.b, fallen: () => burnNow() > (q.turn ?? q.b + 0.55 * burnW(q.H)) }; return q; };
  // turn — когда у сгорающего дотла места в силу входит развалина (её слова, пол, проёмы, целая вещь): срез опустился до колена
  const turnAt = (spot, r) => { spot.H = r.H; spot.b1 = r.b1; if (!(spot.share > 0)) spot.turn = spot.b + burnW(r.H) * cutAt(r.H, KNEE); return r; };
  // упор — по кускам вещи: прежний держит, пока вещь в его следе стоит, упор груды — когда она видна. Длинный поделён (bits) кусками по BIT: огонь проходит его
  // не разом. Кусок следа, где на высоте тела ничего нет (нутро дома), снимается с первой сгоревшей стеной — в пролом входят, а у груды встаёт с последней
  const BIT = 24, bits = (r, k) => { if (r.length < 4) return [r]; const nx = Math.max(1, Math.ceil((r[1] - r[0]) * k / BIT)), nz = Math.max(1, Math.ceil((r[3] - r[2]) * k / BIT)), L = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.push([r[0] + (r[1] - r[0]) * i / nx, r[0] + (r[1] - r[0]) * (i + 1) / nx, r[2] + (r[3] - r[2]) * j / nz, r[2] + (r[3] - r[2]) * (j + 1) / nz, ...r.slice(4)]); return L; };
  // from — с какого упора; kin — это куски одного следа
  // boxOf3 — след набора точек (целой вещи)
  const boxOf3 = P => { const q = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (let i = 0; i < P.length; i += 3) { q.x0 = Math.min(q.x0, P[i]); q.x1 = Math.max(q.x1, P[i]); q.z0 = Math.min(q.z0, P[i + 2]); q.z1 = Math.max(q.z1, P[i + 2]); } return q; };
  // у круглого смотрим середину следа: по краю его задевает и чужое — нога мачты рядом со сгоревшим баком
  const boxAt = q => { const R = q.r === undefined ? undefined : q.r * 0.75; return R === undefined ? { x0: q.x0 - CX - 0.5, x1: q.x1 - CX + 0.5, z0: (q.y0 - CY) * ZS - 0.5, z1: (q.y1 - CY) * ZS + 0.5 } : { x0: q.x - R - CX, x1: q.x + R - CX, z0: (q.y - CY) * ZS - R, z1: (q.y - CY) * ZS + R }; };
  const gate = (spot, r, m, from, old, kin = false) => {                             // r и m в сами упоры не попадают: они живут до следующей сборки и держали бы в памяти весь набор
    const F = []; for (let i = from; i < blockers.length; i++) F.push(r ? (old ? holdsTill : showsFrom)(r, m, boxAt(blockers[i])) : null);
    const has = kin ? F.filter(v => v !== null) : [], other = has.length ? (old ? Math.min(...has) : Math.max(...has)) : null;
    for (let i = from; i < blockers.length; i++) { const F1 = F[i - from] ?? other; blockers[i].on = F1 === null ? () => old !== spot.fallen() : old ? () => burnNow() < F1 : () => burnNow() > F1; }
  };
  // место-форма: whole — стоит; burning — горит на глазах или стоит обгоревшей; ruin — развалина на её месте; rising — проступает из-под неё.
  // Отдаёт false — от прежней вещи не осталось ничего
  const putForm = (formRow, l, as, spot = null) => {
    const [id, fn, k, [dx, dy], rects, clear, o = {}] = formRow, broken = as === 'ruin' || as === 'rising';   // broken — развалина: её вещи и следы — ruinTargets
    const inForce = as === 'burning' && spot.share < 0.25 ? () => !spot.fallen() : as === 'rising' ? () => spot.fallen() : null, quiet = as === 'burning' ? () => spot.lit() : as === 'rising' ? () => burnNow() < spot.b1 : undefined;
    const gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy;
    if (gx < FARBOX.x0 || gx > FARBOX.x1 || gy < FARBOX.y0 || gy > FARBOX.y1) { if (broken || !homeView(id, from)) return false; }                 // за дальним краем вещей место не собирается; высокое в городке видно и из-за него (beacons.js)
    // карточки у места может и не быть: у рисунка, который почти пуст (русло — одна лужа), лист её не держит; у развалины своей карточки нет
    const c = (!broken && byId(id)) || { thing: { flat: true }, w: l.w, h: l.h, bare: true }, p = at(gx, gy);
    const gm = (x, z) => (groundY(gx + x * k, gy + z * k / ZS) - p[1]) / k;
    gm.tone = toneAt(gx, gy, W.heightAt(gx, gy));                                          // тон земли под формой: её берег и вал красятся в него
    if (o.wood && as === 'whole') gm.apart = true;                                         // дерево на уцелевшей земле сборщик не лепит: его кладут ниже, своим набором (q_ash.js)
    if (rects.length || o.holes) { formed.add(id); if (l.id !== id) formed.add(l.id); }   // табличка слоя: отсев по имени места — своей твёрдости у табличек пока нет, но форма её снимет, когда появится
    // живое формы (o.live): то, что в рисунке игры движется, собирается каждый кадр отдельной фигурой — в мерах формы,
    // на её месте; неподвижный сборщик тогда это пропускает (третий довод: { live: true })
    // face — куда смотрит форма, если ей это важно: за городком вещи смотрят на городок (тот же faceOf, что у фигур)
    const face = faceOf(gx, gy);
    if (as !== 'rising') { const bd = Number.isFinite(o.back) ? o.back : Math.PI; formBack.set(id, bd); formBack.set(l.id, bd); }   // изнанка формы — в её мерах (формы не повёрнуты)
    // развалина — в копоти: на пепелище светлее всего то, что уцелело (целая вещь места, её форма — отдельно). Мох и чистый песок ветер приносит
    // не скоро (MOSS_S); пока намело золы
    // вход в подземку (cartways.js): обгоревшим — дверь распахнута, лампа погасла — он встаёт, только если огонь его уже прошёл. Горит ещё дальний край кольца — дверь цела и отвечает; пройдёт огонь
    // при страннике — живое уйдёт со своей опорой, а проём останется открыт. Кто живой (o.flees — кот на люке), уходит раньше огня, как все жители
    const burnt = as === 'burning' && (!l.way || F0 > spot.b);
    const old = !broken || !hot || ashAge(bAt(l), F0) > MOSS_S; if (broken && !old) gm.tone = ASH_SAND;
    // что огонь обошёл (RUIN_KEEP), стоит в копоти, как только фронт его прошёл: иначе на пепелище светлее всех нетронутые врата. Земля самой вещи — берег, вал — в тон пепла, её не трогаем
    const sooty = !broken && hot && RUIN_KEEP.has(l.id) && !KEEP_CLEAN.has(l.id) && F0 > burnAt(gx, gy);
    let kin = null; const town = laneOf(gx, gy), whole = (m, hot = burnt) => { const a0 = m.a.length; KIT.moss = old; KIT.sand = old ? null : ASH_SAND; const ate = SPARED.whole; SPARED.whole = false; place(gx, gy, q => fn(q, gm, { live: !!o.live, face, ...(l.path ? { far: Math.hypot(FROM[0] - gx, (FROM[1] - gy) * ZS), hot, phase: ph0, rise: solFar() } : null) }), k, m); if (broken) for (let i = a0; i < m.a.length; i += 4) m.a[i] *= RUIN_SOOT; else if (sooty) for (let i = a0; i < m.a.length; i += 4) if (Math.abs(m.a[i] - gm.tone) > 0.012) m.a[i] *= KEEP_SOOT; SPARED.whole = ate; if (m.log && (broken || l.after || sooty)) m.log.husk.push([a0 / 4, m.a.length / 4, l.after || l.id]); KIT.moss = true; KIT.sand = null; };
    const cast = LOOK_ON && o.cast !== undefined && !broken; if (cast) { const nth = [...casts.values()].filter(c => Math.hypot(c.p[0] - p[0], c.p[2] - p[2]) < 200).length; casts.set(id, { set: fireSet(), p, at: [p[0] + 76 * nth, p[2], 0], ink: o.cast, hot: as === 'burning' }); }                       // чья точка, печать узнаёт по полосе в 76 единиц, где стоит якорь (matter_plastic.js plasticOwn): у литых частей одной вещи якоря разведены, а стоят они вместе
    // у вещи дороги горящее — своим набором: пока кромка огня до неё не дошла, вещь стоит прежней и живой (ere, ниже), а горящая ждёт погашенной. Кольцо собрано целиком, и огню до неё бывает ещё четверть часа
    if (as === 'burning' && l.path && !cast) casts.set('due ' + id, { set: fireSet(), plain: o.redMass ? { redMass: true } : {}, p: [1e9, 0, 1e9], hot: true });
    const warm = cast ? casts.get(id).set : casts.has('due ' + id) ? casts.get('due ' + id).set : o.redMass ? burningRed : burning;      // cast — вещь отлита (matter_plastic.js): своим набором и своей краской
    if (as === 'burning') { kin = kindle(warm, whole, p[1], { town, share: (i, H) => spot.share * H }, q => !(spot.share > 0) && F0 >= q.b1); if (!kin && !(o.flees && F0 < spot.b)) return false; if (kin) { turnAt(spot, kin); spot.parts = kin.parts; spot.was = [kin, warm.m]; } }   // o.flees — кот: сам он не горит, гореть под ним нечему
    else if (as === 'rising') kin = kindle(rising, whole, p[1], { town, rise: true, H: spot.H, over: spot.parts || { list: [] }, late: spot.parts ? burnW(spot.H) * 0.8 : 0, apart: APART.has(id) });
    else whole(cast ? warm.m : o.sunless ? sunless : o.redMass ? reds : statics);              // sunless — вещь не бросает тени: о ней так сказано (skythings.js)
    // земля и вода огню не по зубам, а дерево на них — как всякое (q_ash.js): o.wood горит тем же срезом, что соседи, o.ash проступает из-под него. Копоти на них не кладём — головня и так черна. Догорело до сборки — стоит один остаток:
    // съевшему хлеб целое даёт свой призрак (log.husk); догорело при нём — дерево из набора не уходит, и целым его покажет сама сцена без огня (eatghost.js)
    if (o.wood && as === 'whole') {
      const put = f => m => place(gx, gy, q => f(q, gm), k, m), b = bAt(l), under = (X, Z) => { const x = (X + CX - gx) / k, z = (Z - p[2]) / k, v = o.floor ? o.floor(x, z, gm) : null; return p[1] + k * Math.min(gm(x, z), v ?? Infinity); };      // under — подошва: земля под самой вещью или пол места, если он ниже (ступени крипты)
      if (!hot || F0 + AHEAD < b - 120) { put(o.wood)(statics); if (hot) burnNext = Math.min(burnNext, b - 120); } else {
        const r = kindle(burning, put(o.wood), under, { town }, q => F0 >= q.b1);
        if (r) { if (o.ash) kindle(rising, put(o.ash), under, { town, rise: true, H: r.H, over: r.parts, late: burnW(r.H) * 0.8 }); } else if (o.ash) { const a0 = statics.a.length; put(o.ash)(statics); if (statics.log) statics.log.husk.push([a0 / 4, statics.a.length / 4, l.id]); } }
    }
    // ere — мера, до которой вещь дороги прежняя: кромка у её ближней точки. Дошла — горящая и прежняя меняются местами (draw: dues)
    let ere = null; if (as === 'burning' && l.path) { let b0 = spot.b; if (kin) for (let i = 0; i < kin.data.length; i += 4) b0 = Math.min(b0, kin.data[i]); if (F0 < b0 - ERE) { ere = b0 - ERE; const em = new Mesh(); whole(em, false); const ew = LOOK_ON ? woodOut(em) : null; if (ew) R.setModel('ere-wood:' + id, ew, { matter: WOOD }); if (em.count) R.setModel('ere:' + id, em.out(), cast ? { matter: PLASTIC, at: casts.get(id).at, ink: o.cast } : o.redMass ? { redMass: true } : o.sunless ? { shadow: false } : {}); dues.push({ at: ere, hot: ['due:' + id, 'due-wood:' + id, 'cast:' + id], cold: ['ere:' + id, 'ere-wood:' + id] }); } }
    if (l.archDraw && !broken && wallRows(l.id).length) { const m = new Mesh(); place(gx, gy, q => fn(q, gm, { live: !!o.live, face }), k, m); formWalls.push({ id: l.id, X: p[0], Y: p[1], Z: p[2], rot: 0, k, D: 0, w: l.w * k, h: l.h * k, vol: { pos: m.p, idx: m.i }, spot }); }
    // дело у места (deeds.js): deed — секунд с последнего, done — сколько раз сделано за всё время (монеты лежат)
    const dk = DEEDS.deedOf(l);
    if (o.tenant && !tenants.has(l.id)) tenants.set(l.id, { say: o.tenant, left: movedOut(l) });                      // живое в доме — жилец (кот в окне №7)
    // o.eater — он тоже ел этот хлеб: съевшему виден целым, не точками, как W (петух, way3_rooster.js)
    if (o.live && !((o.tenant || o.flees) && movedOut(l))) for (const [nth, live] of ((burnt && ere === null && o.lives) || [o.live]).entries()) figs.push({ p, yaw: 0, l, alive: BREATHES.has(id), mem: {}, away: ere !== null ? () => burnNow() > ere || !!(o.away && o.away()) : quiet || o.away, ...(o.own ? { own: (ere !== null ? 'ere-own:' : 'own:') + id + (nth || ''), every: o.own, n: 0, ere: o.flow ? null : ere, look: cast ? { matter: PLASTIC, at: casts.get(id).at, ink: o.cast } : o.eater ? { get keep() { return eatNow() > 0; } } : null } : null), ...(o.tenant || o.flees ? { leave: leaveOf(l), perch: true, tenant: tenants.get(l.id) } : null), hang: as === 'burning' && !o.flees && ere === null ? { parts: spot.parts, b: spot.b, town, top: !!live.top } : null, build: (m, tk, _l, E, f) => { KIT.moss = old; m.push().scale(k); live(m, tk, { face, time: E.time, wind: E.wind, wx: E.wx, az: E.az, el: E.el, sun: E.sun, x: (E.ex - p[0]) / k, y: (E.ey - p[1]) / k, z: (E.ez - p[2]) / k, house: id === 'wake_house' ? houseNow() : undefined, sfx: USND, paper: S.lookOpen, sky: E.sky, phase: E.phase, still: E.still, vel: E.vel, yaw: E.yaw, calm: E.calm, rise: E.solFar, trips: E.trips, trail: TRAIL.pts, seam: E.seam, fx: E.fx, fz: E.fz, brim: E.brim, due: as === 'burning' ? spot.b - burnNow() : Infinity, deed: deedAge(l.of || l.id), done: dk ? Math.max(DEEDS.deedCount(dk.key), DEED_Q[0] === l.id ? 1 : 0) : 0 }, gm, f.mem); m.pop(); KIT.moss = true; } });   // sfx — звуки места (бумага на ветру, звонок у тумбы)
    // литое, что не горит, а оплывает (o.flow): в кольце огня сборщик молчит, и ту же вещь — той же краской и с тем же якорем — ведёт своя модель, от целой до застывшей. Двух сразу не бывает
    if (o.flow && as === 'burning') figs.push({ p, yaw: 0, l, own: 'own:' + id, every: o.own, n: 0, ...(ere !== null ? { away: () => burnNow() <= ere } : null), look: cast ? { matter: PLASTIC, at: casts.get(id).at, ink: o.cast } : null, build: m => { m.push().scale(k); o.flow(m, gm); m.pop(); } });
    // сияние вещи — своя модель: тени не бросает и огня не боится; дело F у вещи пути — цель без имени и осмотра (ride.js)
    if (o.glow && !broken) for (const [i, q] of [o.glow].flat().entries()) figs.push({ p, yaw: 0, l, own: 'glow:' + id + i, every: q.every, n: 0, look: { shadow: false }, build: (m, tk, _l, E) => { m.push().scale(k); q.build(m, tk, CALM, gm, { x: (E.ex - p[0]) / k, y: (E.ey - p[1]) / k, z: (E.ez - p[2]) / k, yaw: E.yaw, wind: E.wind, still: E.still, phase: E.phase, night: !!E.sky.night, hot: !!spot && spot.lit(), paper: S.lookOpen, seam: E.seam }); m.pop(); } });
    // вблизи — подробности (o.close): заклёпки, трещины, мелкий рисунок. Своя модель: лепится один раз, когда странник подошёл ближе r, и снимается с карты, когда отошёл, — издали их не видно, а память телефона они
    // занимали бы всегда. Дошёл огонь — тают точками. Развалина своих подробностей не имеет
    if (o.close && !broken && as !== 'rising') for (const [i, q] of [o.close].flat().entries()) figs.push({ p, yaw: 0, l, own: 'close:' + id + i, r: q.r || 140, melt: true, look: { shadow: !!q.shadow }, away: ere !== null ? () => burnNow() > ere : spot ? () => spot.lit() : q.away || null, build: m => { const was = KIT.moss; KIT.moss = old; m.push().scale(k); q.build(m, gm, { face }); m.pop(); KIT.moss = was; } });
    if (o.act && !broken) targets.push(RIDE.target(o.act, p, k, gm, DEEDS.DEED_LABEL, () => !!spot && !o.act.hot && spot.lit()));
    if (o.people && !broken) figs.push(...o.people(p, l, k, gm, quiet));                     // труппа — каждый своей моделью и своим тактом (playshow.js)
    if (o.seats && !broken) targets.push(...o.seats({ S, ZS, p, gx, gy, k, spot, mid: [CX, CY], l }));      // скамья: F — сесть; прилавок: E — осмотреть
    if (o.lampsOnly) c.lamped = true;
    if (o.lamps && !broken) for (const q of o.lamps) lights.push({ X: p[0] + q.x * k, Y: p[1] + q.y * k, Z: p[2] + q.z * k, r: q.r * k, k: q.k, warm: true, breath: q.breath || 0, ph: q.ph || 0, flicker: q.flicker || 0, own: q.dot === false ? 'none' : 'night', burn: spot && !q.keep ? spot.b : undefined, ...(q.at ? { go: () => { const v = q.at(q.stop(S.phase, as === 'burning')); return [p[0] + v.x * k, p[1] + v.y * k, p[2] + v.z * k, v.k]; } } : null) });   // огонь самой вещи: свеча, угли
    // пол и проём сгорающего места гаснут не разом, а там, где огонь уже сжёг то, что над ними: на пепле нет ни дыры, ни невидимого помоста
    const burnsOff = as === 'burning' && !(spot.share > 0) ? (X, Z, y) => { const c = partOver(spot.parts, X, Z, 3, y) || { top: spot.H }; return [c.b, burnW(c.top) * cutAt(c.top, y)]; } : null;
    if (o.holes) { const q = { on: inForce, ellipses: [], polys: [], till: burnsOff ? burnsOff(p[0] + (clear ? (clear[0] + clear[1]) / 2 * k : 0), p[2] + (clear ? (clear[2] + clear[3]) / 2 * k : 0), 0)[1] : undefined }; holeSets.push(q); for (const h of o.holes) { if (h[0] === 'e') q.ellipses.push([p[0] + h[1] * k, p[2] + h[2] * k, h[3] * k, h[4] * k]); else q.polys.push(h.slice(1).map(([x, z]) => [p[0] + x * k, p[2] + z * k])); } }
    if (o.floor) { const b = o.floorBox || clear;
      floors.push({ ledge: !!o.ledge, step: o.step, on: inForce, x0: gx + b[0] * k, x1: gx + b[1] * k, y0: gy + b[2] * k / ZS, y1: gy + b[3] * k / ZS, f: (wx, wy) => { const v = o.floor((wx - gx) / k, (wy - gy) * ZS / k, gm); if (v === undefined || v === null) return null; if (burnsOff) { const [b, w] = burnsOff(wx - CX, (wy - CY) * ZS, Math.max(0, v * k)); if (burnNow() > (b ?? burnIn(town)(wx, wy)) + w) return null; } return p[1] + v * k; } }); }
    if (c.thing.flat) c.volOnly = true;                                                   // лежачее карточкой не стоит: ни в объёме, ни без него
    if (broken) {
      // целая вещь — своей формой: осмотренная стоит сразу, прочие проступают под неподвижным взглядом (wholeStep). Подпись и бумага — у той, что уже
      // видна, и с её высоты: блюдце на третьем этаже с земли не читается, дверь первого — с площадки
      const q = o.whole, Q3 = v => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k]; let W1 = null;
      if (q && q.build) { const wm = new Mesh(); place(gx, gy, m => q.build(m, gm), k, wm); const key = 'whole:' + l.id, at3 = Q3(q.at), kept = wholeStands(l.id, q); let on = null; if (as === 'rising') { const till = spot.was && wm.count ? holdsTill(spot.was[0], spot.was[1], boxOf3(wm.p)) : null; if (spot.was) spot.was[0].body = null; const from = q.hangs ? Math.max(till ?? -Infinity, spot.b1) : till; on = Number.isFinite(from) ? () => spot.fallen() && burnNow() > from : () => spot.fallen(); }   // не раньше, чем в её следе догорит прежнее: навес не встаёт сквозь вагоны
        const k0 = kept && (!on || on()) ? 1 : 0; if (wm.count) { R.setModel(key, wm.out(), { sift: k0 }); wholes.push(W1 = { id: l.id, key, X: at3[0], Y: at3[1], Z: at3[2], R: Math.max(WHOLE.R, (q.size || q.r || 8) * k * WHOLE.FAR), k: k0, kept, on }); }
        if (W1) for (const r of q.feet || []) blockers.push({ ...(r.length === 3 ? { x: gx + r[0] * k, y: gy + r[1] * k / ZS, r: r[2] * k } : { x0: gx + r[0] * k, x1: gx + r[1] * k, y0: gy + r[2] * k / ZS, y1: gy + r[3] * k / ZS }), ruin: true, on: () => W1.k >= 1 && (!W1.on || W1.on()) });   // упор целой вещи — с той минуты, как встала
        if (W1 && q.live) figs.push({ p, yaw: 0, l, away: () => W1.k < 1 || !!(W1.on && !W1.on()), build: (m, tk, _l, E) => { m.push().scale(k); q.live(m, tk, gm, E); m.pop(); } }); }
      for (const T of ruinTargets(formRow, l, loc, Q3)) { const y = T.Y, w1 = T.whole ? W1 : null; T.shown = () => (!inForce || inForce()) && (!w1 || w1.k > 0.6) && Math.abs(S.camY - EYE - y) < 34; targets.push(T); }
    }
    else if (c.bare && l.name && l.look) targets.push({ id: l.id, X: p[0], Y: p[1] + 8, Z: p[2], name: l.name, look: l.look, r: Math.max(30, l.w * k * 0.6), size: l.w * k * 0.6, card: c });
    // вещь пути молчит, но нажать на неё можно (o.press), пока она цела, — и когда огонь уже в пути: F с руки — и с той стороны, откуда жмут (from, ux.js), подпись — знак без слова; что вышло, показывает сама вещь — E.deed (way3_button.js)
    if (o.press && (as === 'whole' || as === 'burning')) for (const q of o.press) targets.push({ id: l.id, X: p[0] + q.x * k, Y: p[1] + (gm(q.x, q.z) + q.y) * k, Z: p[2] + q.z * k, name: '', look: '', r: q.r * k, size: q.size * k, use: 'press', near: q.near, times: q.times, from: q.from, useLabel: q.label || DEEDS.DEED_LABEL, shown() { return (ere === null ? !(spot && spot.lit()) : burnNow() <= ere) && reach(this, q.reach * k) && fromSide(q.from, S.x - CX - this.X, (S.y - CY) * ZS - this.Z); } });
    if (as === 'burning') { const t = targets.find(q => q.card === c); if (t) scorch(t, l, spot); c.fire = spot; if (statics.log) statics.log.stood.add(id); }
    hidden.add(c);
    c.tf = { k, rot: 0, X: p[0], Y: p[1], Z: p[2], half: 0, ax0: l.x + l.w / 2 }; c.model = true;
    if (o.roam) for (let i = 0; i < 3; i++) blockers.push({ x: gx, y: gy, r: o.roam.r * k, roam: () => { const [x, z] = o.roam.at(o.roam.stop(S.phase, as === 'burning'))[i]; return [gx + x * k, gy + z * k / ZS]; } });   // упор, что ходит сам (roamStep)
    for (const [qi, q] of rects.entries()) { const n0 = blockers.length; for (const r of inForce ? bits(q, k) : [q]) if (r.length >= 4) foot(gx, gy, k, r); else blockers.push({ x: gx + r[0] * k, y: gy + r[1] * k / ZS, r: r[2] * k }); if (broken) for (let i = n0; i < blockers.length; i++) blockers[i].ruin = true; if (inForce) gate(spot, kin, (as === 'rising' ? rising : o.redMass ? burningRed : burning).m, n0, as === 'burning', true);
      if (o.away || o.feetOn) for (let i = n0; i < blockers.length; i++) { const was = blockers[i].on; blockers[i].on = () => !(o.away && o.away()) && !(o.feetOn && !o.feetOn(qi)) && (!was || was()); } }   // фигура ушла, борт сожжён, столбика ещё нет — не держит
    if (kin) kin.body = null;                                                          // грани на высоте тела нужны были только упорам
    grow(c, k);
    if (id === 'wake_house') {                                                             // дом пробуждения: дверь-упор, вещи для осмотра, свет
      HST.at = { gx, gy, k, p };
      const [bx0, bx1, bz0, bz1] = DOOR_BLOCK; blockers.push({ x0: gx + bx0 * k, x1: gx + bx1 * k, y0: gy + bz0 * k / ZS, y1: gy + bz1 * k / ZS, on: () => HST.door < 0.6, door: true });
      for (const t of HOUSE_TARGETS) { const th = HOUSE_THINGS.find(q => q.id === t.id); if (!th) continue;
        targets.push({ id: th.id, X: p[0] + t.x * k, Y: p[1] + t.y * k, Z: p[2] + t.z * k, name: th.name, get look() { houseThings(!W.skyAt(S.phase).sun); return HST.gone && th.id === 'h_window' ? roofless(th.look) : th.look; }, r: t.r * k, room: true, shown: t.boots ? () => HST.boots : null, get use() { return typeof t.use === 'function' ? t.use(HST) : t.use || null; }, useLabel: t.label, stamp: th.stamp || null }); }   // дело двери — пока прикрыта (wakehouse.js doorUse)
      const out = targets.find(t => t.card === c); if (out) Object.defineProperty(out, 'use', { get: () => doorUse(HST), configurable: true, enumerable: true });   // снаружи: осмотр дома и «войти» — пока дверь прикрыта
      HST.lamps = houseLights(0, 1).map(L => ({ X: p[0] + L.x * k, Y: p[1] + L.y * k, Z: p[2] + L.z * k, r: L.r * k, k: L.k, warm: false, breath: 0, ph: 0, flicker: 0, indoor: true }));
      // огонёк у сердца: единственное тёплое в доме — светит от идущего; с ним — рассеянный свет на стенах (как в игре)
      HST.heart = { X: 0, Y: 0, Z: 0, r: 64, k: 0, warm: true, breath: 0.1, ph: 0.2, flicker: 0.05, indoor: true, heart: true };
      HST.fill = { X: 0, Y: 0, Z: 0, r: 170, k: 0, warm: false, breath: 0, ph: 0, flicker: 0, indoor: true };
      lights.push(...HST.lamps, HST.heart, HST.fill);
    }
    if (id === 'radio' && !broken && from < 1) figs.push({                                  // из колец её огонь — на горизонте (beacons.js): вдвоём они мигали бы вразнобой
      p, yaw: 0, l, away: quiet, build: (m, tk0) => { const tk = radioTk(tk0); m.push().scale(k); radioLight(m, tk); m.pop(); } });   // красный огонь на верхушке мигает; играет музыка — в удар: эфир отсюда
    if (id === 'folk_beacon' && !broken && !movedOut(l)) {
      // смотритель на площадке — фигурой в свой рост (крой и работа — из таблицы жителей игры)
      const F = folkOn(id, l, 0);
      let fig = null; if (F) figs.push(fig = { alive: true, leave: leaveOf(l), perch: true, p: p.map((v, i) => v + KEEPER.at[i] * k), yaw: KEEPER.yaw, l, mem: {}, build: (m, tk, _l, E, f) => { const G = folkOn(id, l, tk); if (G) buildFolk(m, folkStill(id, G, f, E, tk), tk); } });
      // с ним говорят снизу, от подножия: взгляд меряется по земле, высота площадки ему не мешает. Сказал однажды — дальше молчит (канон)
      if (l.look) targets.push({ id: 'folk_beacon', X: p[0] + KEEPER.at[0] * k, Y: p[1] + KEEPER.at[1] * k + 16, Z: p[2] + KEEPER.at[2] * k, name: l.name, look: l.look, ...talkOf(l), shown: () => !(fig && fig.left), r: 60 });
      if (l.id === whoId) who = [p[0] + KEEPER.at[0] * k, p[2] + KEEPER.at[2] * k];
    }
    return true;
  };
  // своя форма (без строки таблицы) горит так же: build(m) — в набор сцены; отдаёт огонь места, null — не горит, false — сгорела дотла
  const putOwn = (l, gx, gy, k, build) => { const whole = m => place(gx, gy, build, k, m); const b = burnAt(gx, gy); if (!hot || !locBurns(l) || F0 + AHEAD < b - 120) { whole(statics); return null; } const spot = spotOf(b), r = kindle(burning, whole, at(gx, gy)[1], { town: laneOf(gx, gy) }, q => F0 >= q.b1); if (r) { turnAt(spot, r); spot.kin = r; spot.parts = r.parts; spot.was = [r, burning.m]; } return r ? spot : false; };   // мера — там, где вещь стоит, а не где её место (models.js SHIFT)
  const until = (spot, from) => { gate(spot, spot.kin, burning.m, from, true); spot.kin.body = null; };
  // поезд и мусорка собираются раньше своих развалин: обломки открываются из-под них, а целая вещь (навес у поезда) ждёт, пока вагоны догорят в её следе
  const OWN = { train: l => putOwn(l, l.x + l.w / 2, l.y + l.h, TRAIN_K, m => buildTrain(m)), dumpster: l => putOwn(l, l.x + l.w / 2, l.y + l.h + 3, 1, m => buildDumpster(m, W.STENCIL)) }, owned = new Map();
  const ownOf = l => { if (!owned.has(l.id)) owned.set(l.id, OWN[l.id](l)); return owned.get(l.id); };
  for (const { row, ruin, l, b, when } of rowsNow) {
    if (seenBuild.has(l.id) || (row && seenBuild.has(row[0]))) continue;
    if (when === 'whole') { if (row) putForm(row, l, 'whole'); continue; }
    if (l.id === 'wake_house') { const c = byId('wake_house'); if (c) { hidden.add(c); c.volOnly = true; c.gone = true; } putForm(ruin, l, 'ruin'); continue; }
    const own = OWN[l.id] && byId(l.id) && when === 'near' ? ownOf(l) : null, spot = own || spotOf(b, 60, ruin || townSpot(l.x + l.w / 2, l.y + l.h) ? 0 : ringShare(l));
    // прежняя вещь: если от неё что-то стоит (кольца) или огонь ещё не прошёл её совсем
    const still = !!row && (when === 'near' || spot.share > 0) && putForm(row, l, 'burning', spot);
    if (!still) { const c = row && byId(row[0]); if (c) { hidden.add(c); c.volOnly = true; c.gone = true; } }
    if (ruin) putForm(ruin, l, when === 'near' && own !== false && F0 < spot.b1 ? 'rising' : 'ruin', spot);
  }
  // поезд и горящая мусорка — формами (wrecks.js): фигура там живёт внутри вещи. Машинист — в будке, на своём месте,
  // в свой рост (поезд крупнее рисунка в TRAIN_K раз); из трубы идёт пар. У мусорки огонь, дым и бес: дым собирается
  // в него, когда идущий ближе 150 точек, и расходится, когда отошёл
  { const l = loc('train'), c = byId('train');
    const k = TRAIN_K, gx = l ? l.x + l.w / 2 : 0, gy = l ? l.y + l.h : 0, spot = l && c ? ownOf(l) : false;
    if (l && c && spot === false) { hidden.add(c); c.volOnly = true; c.gone = true; }
    if (l && c && spot !== false) {
      const p = at(gx, gy), P = q => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], n0 = blockers.length, quiet = spot ? () => spot.lit() : undefined;
      hidden.add(c); c.tf = { k, rot: 0, X: p[0], Y: p[1], Z: p[2], half: 0, ax0: l.x + l.w / 2 }; c.model = true;
      for (const r of TRAIN_FEET) foot(gx, gy, k, r); if (spot) until(spot, n0);
      const cab = P(trainPoint(TRAIN_CAB.x, TRAIN_CAB.floor, TRAIN_CAB.z)), stack = P(trainPoint(TRAIN_STACK[0], TRAIN_STACK[1])), eye = P(trainPoint(TRAIN_CAB.eye[0], TRAIN_CAB.eye[1], 8.2));
      const fig = { alive: true, p: cab, yaw: -Math.PI / 2, l, leave: leaveOf(l), perch: true, build: (m, tk) => buildMachinist(m, tk, DEEDS.brakeLook(deedAge('train'))) }; if (!movedOut(l)) figs.push(fig); else fig.left = true;   // лицом вперёд — к носу; дёрнули стоп-кран — смотрит на ручку
      figs.push({ p: stack, yaw: 0, l, away: spot ? () => burnNow() > burnAt(stack[0] + CX, stack[2] / ZS + CY) : undefined, build: (m, tk) => buildSteam(m, tk, W.wind.x) });
      if (c.thing.look) targets.push({ id: c.thing.id || null, X: eye[0], Y: eye[1], Z: eye[2], name: c.thing.name, get look() { return fig.left ? paragraphs(c.thing.look, ['На боку вагона, мелом']) : c.thing.look; }, ...talkOf(l), host: fig, r: 70 }), spot && scorch(targets[targets.length - 1], l, spot);   // машинист говорит из будки
      if (l.id === whoId) who = [eye[0], eye[2]];
      lights.push({ X: cab[0], Y: cab[1] + 30, Z: cab[2] - 4, r: 52, k: 0.55, warm: false, breath: 0, ph: 0, flicker: 0.03, burn: spot ? spot.b : undefined });   // тусклый свет места — в будке: машиниста видно и ночью
    } }
  { const l = loc('dumpster'), c = byId('dumpster');
    const spot = l && c ? ownOf(l) : false;
    if (l && c && spot === false) { hidden.add(c); c.volOnly = true; c.gone = true; }
    if (l && c && spot !== false) {
      const gx = l.x + l.w / 2, gy = l.y + l.h + 3, p = at(gx, gy), st = { pres: 0, last: -1 }, n0 = blockers.length;
      hidden.add(c); c.tf = { k: 1, rot: 0, X: p[0], Y: p[1], Z: p[2], half: 0, ax0: l.x + l.w / 2 }; c.model = true;
      for (const r of DUMP_FEET) foot(gx, gy, 1, r); if (spot) { until(spot, n0); c.fire = spot; }       // занялась — своего огня в ней больше нет (lightCard)
      // ветер рвёт дым: в бурю бес не собирается, кто бы ни подошёл
      figs.push({ p, yaw: 0, l, mem: st, away: spot ? () => spot.lit() : undefined, build: (m, tk, _l, E) => { st.key = demonWind(E.wind) < 0.5 ? 'дым рвёт ветром' : Math.hypot(S.x - gx, (S.y - gy) * ZS) < 150 ? 'собирается из дыма' : 'дым'; buildDumpsterLive(m, tk, stepDemon(st, tk, Math.hypot(S.x - gx, (S.y - gy) * ZS) < 150) * demonWind(E.wind), W.wind.x); } });
      if (c.thing.look) targets.push({ id: c.thing.id || null, X: p[0], Y: p[1] + 30, Z: p[2] + 12, name: c.thing.name, look: c.thing.look, ...talkOf(l), r: 60 }), spot && scorch(targets[targets.length - 1], l, spot);
      if (l.id === whoId) who = [p[0], p[2]];
    } }
  // ── сгоревшее целым (eatghost.js) ── места, от которых ничего не осталось: та же строка таблицы, тот же сборщик, живое — в покое. Записи читаются, только когда странник съел хлеб под бородой; до того здесь одни замыкания.
  const inBox = (x, y) => x >= FARBOX.x0 && x <= FARBOX.x1 && y >= FARBOX.y0 && y <= FARBOX.y1, cutOf = id => [...log.husk.filter(q => q[2] === id).map(([a, b]) => ['statics', a, b]), ['whole:' + id]];
  // живое места — одним мигом: стоит тихо, звуков не издаёт и ни о чём не помнит; rest — собирают его один раз и для всех сторон: никто из «видно только сзади» или «только вблизи» не молчит. Вещи дорог (road) собирают издали: многие считают, сколько раз к ним подошли, и сборка призрака сошла бы за гостя
  const restE = (k, face, road) => { const sky = skyLight(), mute = new Proxy({}, { get: () => () => {} }); return { face, time: sky.time, wind: 0.2, wx: 0.1, az: sky.az ?? null, el: sky.el ?? 0, sun: sky.az === undefined ? null : sky.dir, sky, phase: S.phase, x: 0, y: EYE / k, z: (road ? 260 : 80) / k, rest: true, still: 0, vel: 0, yaw: 0, fx: 0, fz: -1, brim: 0.5, calm: true, paper: false, seam: false, sfx: mute, house: { door: 0, boots: true, spill: null, near: false, slit: 0.2, beam: null, dist: 100 }, rise: solFar(), trips: burnMem.trips, due: Infinity, deed: Infinity, done: 0 }; };
  if (log) log.parts.push(function* () {
    // вещи этого места, какими их знает игра, — все, и сгоревшие: вблизи и вдали (те же прямоугольники, что у сцены)
    log.near = W.thingsIn(CX + NB[0], CY + NB[1], CX + NB[2], CY + NB[3]); yield; log.far = W.thingsIn(FARBOX.x0, FARBOX.y0, FARBOX.x1, FARBOX.y1); yield; const thing = new Map(log.far.filter(T => T.kind === 'место').map(T => [T.loc, T]));
    // поляны целого мира: там, где стояла форма, ни деревьев, ни мелочи
    log.glades = rowsNow.flatMap(({ row, l }) => (row && row[5] && inBox(l.x + l.w / 2 + row[3][0], l.y + l.h + row[3][1]) ? [row[5], ...((row[6] || {}).clears || [])].map(c => { const k = row[2], x = l.x + l.w / 2 + row[3][0], y = l.y + l.h + row[3][1]; return { x0: x + c[0] * k, x1: x + c[1] * k, y0: y + c[2] * k / ZS, y1: y + c[3] * k / ZS }; }) : []));
    // пепел: развалины, что проступают, остовы, цоколи квартала и целые вещи груд у тех, кто ещё горит, — разом; и проёмы земли — все, какие были
    const pits = { ellipses: holeSets.flatMap(q => q.ellipses), polys: holeSets.flatMap(q => q.polys) }, F = burnNow(), L = [], lamps = lights.filter(q => q.burn !== undefined && F >= q.burn).map(q => ({ ...q, burn: undefined, card: undefined })); let here = false;      // занялось — огня у места нет; здесь он горит, как горел
    for (const { row, ruin, l, b, when } of rowsNow) {
      if (!row || seenBuild.has(l.id) || seenBuild.has(row[0])) continue;
      const [id, fn, k, [dx, dy], , clear, o = {}] = row, gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy, T = thing.get(l), lit = L => { if (T && T.light) litOf({ thing: T }, { k, rot: 0, X: gx - CX, Y: groundY(gx, gy), Z: (gy - CY) * ZS, half: 0, ax0: T.ax }, null, 0, L); }; if (!inBox(gx, gy) && !homeView(id, from)) continue;
      if (when === 'whole') {                                                                // что огонь обошёл, стоит — но в развалинах без света (ruins.js ruinDark), в копоти и без дерева: съевшему — чистым и целым. Живое у него своё
        if (T && dark(T)) lit(lamps);
        if (log.husk.some(q => q[2] === l.id)) { const p = at(gx, gy), gm = (x, z) => (groundY(gx + x * k, gy + z * k / ZS) - p[1]) / k, face = faceOf(gx, gy); gm.tone = toneAt(gx, gy, W.heightAt(gx, gy)); yield { id: l.id, X: p[0], Z: p[2], R: 40 * k, cut: cutOf(l.id), make: function* (put) { const m = new Mesh(); place(gx, gy, q => fn(q, gm, { live: !!o.live, face }), k, m); yield; put.form(m); } }; }
        continue;
      }
      // ещё не догорело — целым оно у рисовальщика есть, нет только живого: оно гаснет, едва займётся. Вещь дороги в огне собрана иначе (обгоревшей, оплывшей) — её заново
      const near = log.stood.has(id), own = near && !!l.path, face = faceOf(gx, gy); if (near) { if (F > b) here = true; L.push(['whole:' + l.id]); if (!(F > b) || (!own && !o.live) || (R.models.get('ere:' + id) || {}).on) continue; }
      const p = at(gx, gy), gm = (x, z) => (groundY(gx + x * k, gy + z * k / ZS) - p[1]) / k; gm.tone = toneAt(gx, gy, W.heightAt(gx, gy));
      // стоячее и живое — двумя шагами: тяжёлый дом не ложится на один кадр
      const still = q => { if (!near || own) fn(q, gm, { live: !!o.live, face, ...(l.path ? { far: Math.hypot(FROM[0] - gx, (FROM[1] - gy) * ZS), hot: false, phase: ph0, rise: solFar() } : null) }); };
      const alive = q => { if (o.live && !(o.away && o.away())) o.live(q, GH.TICK, restE(k, face, !!l.path), gm, {}); if (id === 'radio') radioLight(q, GH.TICK); if (id === 'folk_beacon') { const G = folkOn(id, l, GH.TICK); if (G) { q.push().move(...KEEPER.at).scale(1 / k).rotY(KEEPER.yaw); buildFolk(q, G.o, GH.TICK); q.pop(); } } };
      const fine = q => { for (const c of [o.close].flat()) if (c) c.build(q, gm, { face }); };      // слова, клавиши, мелочь, что у стоящего вблизи — своей моделью
      const make = function* (put) { const m = new Mesh(); place(gx, gy, still, k, m); yield; place(gx, gy, alive, k, m); yield; if (o.close) { place(gx, gy, fine, k, m); yield; } put.form(m, { redMass: !!o.redMass }); };
      if (near) { yield { id: l.id, X: p[0], Z: p[2], R: 40 * k, cut: own ? ['due:', 'due-wood:', 'cast:', 'own:', 'ere-own:'].map(q => [q + id]) : [], make }; continue; }
      for (const h of o.holes || []) if (h[0] === 'e') pits.ellipses.push([p[0] + h[1] * k, p[2] + h[2] * k, h[3] * k, h[4] * k]); else pits.polys.push(h.slice(1).map(([x, z]) => [p[0] + x * k, p[2] + z * k]));
      const q0 = clear || [-l.w / 2, l.w / 2, -l.h, 0], own1 = (o.lamps || []).map(q => { const v = q.at ? q.at(q.stop(S.phase, false)) : q; return { X: p[0] + v.x * k, Y: p[1] + v.y * k, Z: p[2] + v.z * k, r: q.r * k, k: v.k, warm: true, breath: q.breath || 0, ph: q.ph || 0, flicker: q.flicker || 0, own: q.dot === false ? 'none' : 'night' }; }); if (!o.lampsOnly) lit(own1);
      yield { id: l.id, X: p[0] + (q0[0] + q0[1]) / 2 * k, Z: p[2] + (q0[2] + q0[3]) / 2 * k, R: Math.hypot(q0[1] - q0[0], q0[3] - q0[2]) / 2 * k, cut: cutOf(l.id), lamps: own1, make };
    }
    if (F > -REACH) yield { id: 'пепел', X: 0, Z: 0, R: 1e9, lamps, here: here || pyres.some(q => q.b0 < F), hole: packHoles(pits), cut: [['rising'], ['riseTree'], ...L, ...cutOf('квартал'), ...cutOf('ели')] };
    // поезд с машинистом и мусорка — своими сборщиками (wrecks.js)
    for (const [id, k, dy, build] of [['train', TRAIN_K, 0, m => { buildTrain(m); const C = trainPoint(TRAIN_CAB.x, TRAIN_CAB.floor, TRAIN_CAB.z); m.push().move(C[0], C[1], C[2]).scale(1 / TRAIN_K).rotY(-Math.PI / 2); buildMachinist(m, GH.TICK, DEEDS.brakeLook(Infinity)); m.pop(); }], ['dumpster', 1, 3, m => buildDumpster(m, W.STENCIL)]]) {
      const l = loc(id), gx = l ? l.x + l.w / 2 : 0, gy = l ? l.y + l.h + dy : 0; if (!l || !inBox(gx, gy) || owned.get(id) || owned.get(id) === null || F0 + AHEAD < burnAt(gx, gy) - 120) continue;
      const p = at(gx, gy), cab = id === 'train' ? trainPoint(TRAIN_CAB.x, TRAIN_CAB.floor, TRAIN_CAB.z).map((v, i) => p[i] + v * k) : null; yield { id, X: p[0], Z: p[2], R: 60 * k, cut: cutOf(id), lamps: cab ? [{ X: cab[0], Y: cab[1] + 30, Z: cab[2] - 4, r: 52, k: 0.55, warm: false, breath: 0, ph: 0, flicker: 0.03 }] : [], make: function* (put) { const m = new Mesh(); place(gx, gy, build, k, m); yield; put.form(m); } };
    }
  });
  // фигуры — формами: кто стоит в этом месте (figures.js); их карточки прячутся. Тело стоит, к идущему не поворачивается.
  // Имён фигуры не носят; у жителей название — это название места (бюро, будка), оно остаётся
  const riser = fig => { const up = riseAt(burnNow(), bAt(fig.l)); solFig = fig; fig.b = bAt(fig.l); if (solMem && up > 0) fig.mem = solMem; solMem = fig.mem; if (fig.mem.grow === undefined) fig.mem.grow = up; fig.ground = footing(fig.p[0], fig.p[1], fig.p[2], 0); };
  for (const c of cards) {
    const T = c.thing, l = T.loc;
    if (T.kind !== 'место' || !l || !l.npc || hidden.has(c)) continue;      // вещь жителя (отдельный рисунок) фигуру не ставит
    // вещь, при которой он живёт (флигель, будка, ряды табличек), стоит и без него — и горит сама, вместе с местом: упор её — пока не сгорела
    { const F = FIGURES[l.npc]; if (F && F.thing) { const g0 = F.at(l), sh = SHIFT[T.id] || [0, 0], gx = g0[0] + sh[0], gy = g0[1] + sh[1], n0 = blockers.length, spot = putOwn(l, gx, gy, 1, m => F.thing(m, l, tickNow())); if (spot !== false) { if (F.rect) foot(gx, gy, 1, F.rect); else if (F.r) blockers.push({ x: gx, y: gy, r: F.r }); if (spot) until(spot, n0); if (log) log.stood.add('при ' + l.id); } } }
    if (movedOut(l)) { hidden.add(c); c.volOnly = true; c.gone = true; continue; }                 // огонь у порога — жителя уже нет
    const F = FIGURES[l.npc];
    if (!F && l.npc === 'jester') {
      // W у огня края — та же фигура со своими цепочками; тело стоит, голова прямо
      // за городком — лицом к городку (как все вещи там), вполоборота к своему костру (он от него к западу)
      const p = at(l.x + 12, l.y + 46), sim = makeWSim(), a0 = faceOf(l.x + 12, l.y + 46), mem = {};
      let da = -Math.PI / 2 - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
      // его костёр поменьше — слева от него (в игре он на том же рисунке, что и W: вместе с карточкой он бы пропал)
      const fp = at(l.x - 16, l.y + 46), wyaw = a0 + Math.sign(da) * Math.min(Math.abs(da), -W_YAW);
      // распорядок — тот же, что у костра в городке, со своим сдвигом круга: каскад, нож на пальце, у своего огня
      const seat = wSeat(p, fp, wyaw), fl = { X: fp[0], Y: fp[1] + 6, Z: fp[2], r: 120, k: 1.0, warm: true, breath: 0.26, ph: 0.4, flicker: 0.1, fire: true };
      sim.jug.fire = seat.fire;
      { const bp = at(l.x + 12 + seat.pile[0], l.y + 46 + seat.pile[1] / ZS); statics.push().move(bp[0], bp[1], bp[2]).rotY(wyaw + seat.turn); buildBonePile(statics); statics.pop(); }
      // пока он носится вокруг странника за огнём, у костра его нет: W один
      figs.push({ alive: true, p, yaw: 0, l, mem, own: 'w-rim', n: 0, every: () => 0, look: { get keep() { return eatNow() > 0; } }, away: () => !!edgeWOut, build: (m, tk, _l, E) => {
        jugDrive(sim.jug, mem, t => wMode(t, E.time === 'ночь', 0.37), tk);
        const yaw = wyaw + seat.turn * sitOf(sim.jug);
        const head = turnTo(mem, 'head', wHeadWant(sim.jug, yaw, Math.atan2(fp[0] - p[0], fp[2] - p[2])), tk, 0.015);
        fl.boost = tossFlare(sim.jug, tk);
        sim.far = Math.hypot(E.ex - p[0], E.ez - p[2]) > FAR_W; sim.g = footing(p[0], p[1], p[2], yaw);
        m.push().rotY(yaw); stepWSim(sim, tk, head); buildW(m, tk, head, sim); m.pop();
      } });
      hidden.add(c); blockers.push({ x: l.x + 12, y: l.y + 46, r: 7 });
      if (l.id === whoId) who = [p[0], p[2]];
      // слова осмотра у огня зависят от знакомства (W или «он»): берутся живыми, а не снимком при сборке
      if (T.look) targets.push({ id: T.id || null, X: p[0], Y: p[1] + 30, Z: p[2], name: '', get look() { return fireLook(l.look || T.look, edgeSt.open > 0.5); }, ...talkOf(l), shown: () => !edgeWOut, r: 34 });
      figs.push({ p: fp, yaw: 0, l, build: (m, tk) => buildSmallFire(m, tk + HEAR.fire) });
      blockers.push({ x: l.x - 16, y: l.y + 46, r: 7 });
      lights.push(fl);
      continue;
    }
    if (!F) continue;                                         // житель общего кроя — ниже, когда встанут выросшие постройки
    const g0 = F.at(l), sh = SHIFT[T.id] || [0, 0], gx = g0[0] + sh[0], gy = g0[1] + sh[1], p = at(gx, gy);
    const fig = { alive: true, p, yaw: F.yaw, l, mem: {}, leave: leaveOf(l), perch: !!(F.thing || F.inside), build: F.build };
    if (F.rises) riser(fig);
    figs.push(fig);
    hidden.add(c);
    if (l.id === whoId) who = [p[0], p[2]];
    if (fig === solFig) blockers.push({ x: gx, y: gy, sol: fig, get r() { return solFoot(solUp(), F.r); }, on: () => !fig.left });
    else if (F.r && !F.thing) blockers.push({ x: gx, y: gy, r: F.r, on: () => !fig.left });
    if (F.light) { fig.light = { X: p[0] + F.light.x, Y: p[1] + F.light.y, Z: p[2] + F.light.z, r: F.light.r, k: F.light.k, warm: true, breath: 0.2, ph: 0.3, flicker: 0.12, who: fig }; fig.lightY = fig.light.Y; lights.push(fig.light); }   // пламя в руке светит; опустит руку — свет ниже
    // имён фигуры не носят (слово автора 11.12) — имя с ними приходит в шапку протокола, по знакомству
    // взошёл: терминала рядом больше нет — и первого абзаца («У терминала стоит фигура…») тоже; осмотр и разговор открываются от подола, а подол теперь дальше
    if (fig === solFig && T.look) targets.push({ id: T.id || null, X: p[0], get Y() { return p[1] + F.h * (1 + solUp()); }, Z: p[2], name: '', get look() { return solRise() > 0.5 ? paragraphs(T.look, ['Вместо головы', 'Через прорехи', 'В руке'], [1, 2, 3]) : T.look; }, ...talkOf(l), shown: () => !fig.left, get r() { return 36 + 30 * solUp(); } });
    else if (T.look) targets.push({ id: T.id || null, X: p[0], Y: p[1] + F.h, Z: p[2], name: F.named ? T.name : '', look: T.look, ...talkOf(l), shown: () => !fig.left, r: 36 });
  }
  // взошедшего видно отовсюду: сцена, где его места нет (мелочь вдали не собирается), ставит его сама — силуэтом на горизонте
  if (!solFig && hot) { const l = loc('sol_home'), F = FIGURES.sol, g0 = F.at(l); const fig = { alive: true, p: at(g0[0], g0[1]), yaw: F.yaw, l, mem: {}, build: F.build }; riser(fig); figs.push(fig); }
  // деревья — формами по породам игры (trees.js): ближние подробно, дальний круг — проще и без мелочи
  {
    skyPlan();                                             // просека под проводами — раньше деревьев
    const tm = new Mesh(), nb = [CX + NB[0], CY + NB[1], CX + NB[2], CY + NB[3]], lain = statics.p.length, sig0 = burnTree.sig.length;
    let nNear = 0, nFar = 0;
    const TOWN_SP = new Set(['palm', 'bamboo', 'dead', 'stump']);
    const hx = WHL.x + WHL.w / 2, hy = WHL.y + WHL.h / 2, HOUSE_VIEW = 400;
    // сухая ель городка после огня лежит (каждая четвёртая ещё стоит)
    const falls = tr => tr.sp === 'deadspruce' && inTown(tr.x, tr.gy) && !spruceStands(tr), lying = (tr, to) => place(tr.x, tr.gy, m => fallenSpruce(m, tr.x * 3 + tr.gy, (x, z) => groundY(tr.x + x, tr.gy + z / ZS) - groundY(tr.x, tr.gy)), 1, to);
    const nearHouse = (x, y) => Math.abs(x - hx) < HOUSE_VIEW && Math.abs(y - hy) < HOUSE_VIEW;
    // дерево и огонь: что впереди — стоит; что горит — сгорает на глазах, а из-под кроны проступает чёрный остов; что позади — остов (trees.js charredOf).
    // Лесная мелочь сгорает дотла. Отдаёт, стоит ли ещё ствол
    const plant = (tr, d, under = gladeOf(tr.x, tr.gy) === 1) => {                    // under — на месте будущей груды: остова не будет
      let hang = []; const p = at(tr.x, tr.gy), grow = (m, q) => { m.push().move(p[0], p[1], p[2]); buildTree(m, q, d); m.pop(); }, b = hot ? burnAt(tr.x, tr.gy) : Infinity;
      if (F0 + AHEAD < b) { if (b < Infinity) burnNext = Math.min(burnNext, b); grow(tm, tr); return true; }
      const lies = !under && falls(tr), bare = under || lies ? null : charredOf(tr), r = F0 > b + 420 ? null : kindle(burnTree, m => { grow(m, tr); hang = m.hang || []; }, p[1], { one: b }, q => F0 >= q.b1);
      if (r) for (const [s0, s1, top] of hang) for (let i = s0; i < s1; i++) r.data[(i - r.from) * 4 + 1] = top;                      // плеть висит на кроне — сгорает вместе с тем, на чём висит

      // остов проступает из-под кроны вслед за срезом; у сухой ели кроны нет, а остов толще ствола — он встаёт целиком, точками, когда ствол догорел до его верха
      const ash = r && { list: [{ x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9, top: r.H, own: true, b }] }, bald = tr.sp === 'deadspruce' || tr.sp === 'dead';
      if (bare) { if (r) kindle(riseTree, m => char(m, () => grow(m, bare)), p[1], bald ? { rise: true, one: b, apart: true, full: true, over: ash } : { rise: true, H: r.H, one: b }); else char(tm, () => grow(tm, bare)); }
      // лежащий ствол проступает на пепле точками, когда стоящий догорел до комля, а не вдруг, вместе со сборкой
      if (lies) { if (r) kindle(riseTree, m => lying(tr, m), (X, Z) => groundY(X + CX, Z / ZS + CY), { rise: true, H: 8, one: b, apart: true, over: ash }); else lying(tr, statics); }
      return bare ? true : r ? () => burnNow() < r.b1 : false;                              // остова нет — держит, пока не сгорело
    };
    const char = (m, build) => { const k = m.a.length; build(m); for (let i = k; i < m.a.length; i += 4) m.a[i] *= 0.4; };                     // остов — в копоти
    for (const c of [...woods.map(thing => ({ thing })), ...cards]) {                      // без рисунка — без карточки
      const tr = c.thing.kind === 'дерево' ? c.thing.tree : null; if (!tr) continue;
      if (gladeOf(tr.x, tr.gy) === 2 || underLine(tr.x, tr.gy, tr.sp)) { hidden.add(c); c.volOnly = true; continue; }                       // и под проводами — просека (skyline.js)
      if ((inTown(tr.x, tr.gy) || nearHouse(tr.x, tr.gy)) && TOWN_SP.has(tr.sp)) { hidden.add(c); c.volOnly = true; continue; }
      hidden.add(c); nNear++;
      const stands = plant(tr, 1), r = stands && treeFoot(tr); if (r) blockers.push({ x: tr.x, y: tr.gy, r, tree: true, on: stands === true ? undefined : stands });      // ствол — упор
      if (log) log.trees.push(tr, tm.i.length, burnTree.sig.length);
    }
    for (const tr of W.treesIn(FARBOX.x0, FARBOX.y0, FARBOX.x1, FARBOX.y1)) {
      if (TREE_SMALL.has(tr.sp) || (tr.x >= nb[0] && tr.x <= nb[2] && tr.gy >= nb[1] && tr.gy <= nb[3]) || gladeOf(tr.x, tr.gy) === 2 || underLine(tr.x, tr.gy, tr.sp) || ((inTown(tr.x, tr.gy) || nearHouse(tr.x, tr.gy)) && TOWN_SP.has(tr.sp))) continue;
      plant(tr, 0); nFar++; if (log) log.trees.push(tr, tm.i.length, burnTree.sig.length);
    }
    husk(lain, 'ели');
    // сгоревшее целым: рощами, ближние — подробно. Остов, что стоит вместо дерева теперь, прячется вместе с собранной рощей; что ещё горит, у рисовальщика и так целое
    if (log) log.parts.push(function* () {
      const was = new Map(), groves = new Map(), L = log.trees; for (let i = 0, a = 0, n = sig0; i < L.length; i += 3) { if (!was.has(L[i])) was.set(L[i], []); was.get(L[i]).push([a, L[i + 1], L[i + 2] > n]); a = L[i + 1]; n = L[i + 2]; } yield;
      const big = log.far.filter(T => T.tree && !T.flat && T.big >= 1500 && !nearSet.has(T.kind + ':' + T.ax + ':' + T.gy)).map(T => T.tree);
      const bare = (x, y, sp) => { for (const q of log.glades) if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1) return true; return !!underLine(x, y, sp) || ((inTown(x, y) || nearHouse(x, y)) && TOWN_SP.has(sp)); };
      for (const [list, d] of [[[...near.filter(T => T.tree && !T.flat).map(T => T.tree), ...big], 1], [W.treesIn(FARBOX.x0, FARBOX.y0, FARBOX.x1, FARBOX.y1).filter(tr => !TREE_SMALL.has(tr.sp) && !(tr.x >= nb[0] && tr.x <= nb[2] && tr.gy >= nb[1] && tr.gy <= nb[3])), 0]]) for (const [i, tr] of list.entries()) {
        if (i % 60 === 59) yield; const q = was.get(tr) || []; if (q.some(r => r[2]) || F0 + AHEAD < burnAt(tr.x, tr.gy)) continue;
        const X = tr.x - CX, Z = (tr.gy - CY) * ZS, key = Math.floor(X / GH.GROVE) + ',' + Math.floor(Z / GH.GROVE); let g = groves.get(key); if (!g) { g = { id: 'роща ' + key, X: (Math.floor(X / GH.GROVE) + 0.5) * GH.GROVE, Z: (Math.floor(Z / GH.GROVE) + 0.5) * GH.GROVE, R: GH.GROVE * 0.7, cut: [], trees: [] }; groves.set(key, g); }
        for (const r of q) if (r[1] > r[0]) g.cut.push(['trees', r[0], r[1]]); q.length = 0; if (!bare(tr.x, tr.gy, tr.sp)) g.trees.push([tr, d]);            // остов на поляне прежнего дома прячется, а дерева там и не было
      }
      for (const g of groves.values()) yield Object.assign(g, { make: function* (put) { const m = new Mesh(); for (const [i, [tr, d]] of g.trees.entries()) { const p = at(tr.x, tr.gy); m.push().move(p[0], p[1], p[2]); buildTree(m, tr, d); m.pop(); if (i % 4 === 3) yield; } put.form(m); } });
    });
    if (tm.count) R.setModel('trees', tm.out(), { alive: true });
    trees = [nNear, nFar, tm.count]; tm.drop();
  }
  for (const c of cards) { const T = c.thing; if (T.kind !== 'место' && T.kind !== 'дерево' && T.kind !== 'вещь жителя' && !hidden.has(c) && inClear(c.wx0 + c.w / 2, T.gy)) { hidden.add(c); c.volOnly = true; } }
  // у двери дома пробуждения и на первых шагах к костру карточек квартала нет (Д3 критики 22.12; зона — wakehouse.js doorFree):
  // огрызок стены в 25 ед. от двери вставал в первом кадре снаружи рисунком, чья точка — 20–30 точек кадра. Только карточки
  // квартала; поляна дома — прежняя (по ней — двор и деревья)
  { const door = [WHL.x + WHL.w / 2, WHL.y + WHL.h], fire = [SCENES.fire.cx, SCENES.fire.cy];
    for (const c of cards) { const T = c.thing; if (T.kind === 'квартал' && !hidden.has(c) && doorFree(T.ax, T.gy, door, fire)) { hidden.add(c); c.volOnly = true; } } }
  // квартал — формами (quarter3.js): стены, печи, арки, фонари, машины, трубы, мост. Карточки его видны только без объёма. Вблизи — подробно; огонь берёт каждую вещь разом,
  // на её месте потом проступает то, что стоит за ним (ruin_quarter.js)
  const quarterStands = (q, clear = inClear) => inBox(q.x, q.y) && !clear(q.x, q.y) && (q.kind === 'мост' || !doorFree(q.x, q.y, [WHL.x + WHL.w / 2, WHL.y + WHL.h], [SCENES.fire.cx, SCENES.fire.cy]));
  const quarterPut = (q, near, m) => { const y0 = groundY(q.x, q.y); place(q.x, q.y, n => q.build(n, (x, z) => groundY(q.x + x, q.y + z / ZS) - y0, near), 1, m); };
  for (const c of cards) { const T = c.thing; if (T.kind === 'квартал' || T.kind === 'мост') hidden.add(c); }
  {
    const nb = [CX + NB[0], CY + NB[1], CX + NB[2], CY + NB[3]], whole0 = ringSeen(CX, CY) === 0;
    for (const q of quarterThings()) {
      if (!quarterStands(q)) continue; const b = hot ? burnAt(q.x, q.y) : Infinity; if (F0 > b + 420) continue;
      const near = whole0 || (q.x > nb[0] && q.x < nb[2] && q.y > nb[1] && q.y < nb[3]), whole = m => quarterPut(q, near, m); let on, lit;      // городок собирается один раз и целиком — там подробно всё
      if (F0 + AHEAD < b) { if (b < Infinity) burnNext = Math.min(burnNext, b); whole(statics); } else { const r = kindle(burning, whole, groundY(q.x, q.y), { one: b }, k => F0 >= k.b1); if (!r) continue; const off = b + burnW(r.H) * cutAt(r.H, KNEE); on = () => burnNow() < off; lit = () => burnNow() > b; }      // срез прошёл колено — не держит
      for (const f of q.feet) blockers.push({ ...(f.length === 3 ? { x: q.x + f[0], y: q.y + f[1] / ZS, r: f[2] } : { x0: q.x + f[0], x1: q.x + f[1], y0: q.y + f[2] / ZS, y1: q.y + f[3] / ZS }), on });
      if (q.floor) { const y0 = groundY(q.x, q.y - 5), [x0, x1, z0, z1] = q.floorBox; floors.push({ step: 'wood', on, x0: q.x + x0, x1: q.x + x1, y0: q.y + z0 / ZS, y1: q.y + z1 / ZS, f: (x, y) => { const v = q.floor(x - q.x, (y - q.y) * ZS); return v === undefined ? null : y0 + v; } }); }
      if (q.live) { const p = at(q.x, q.y), mem = {}, g = (x, z) => groundY(q.x + x, q.y + z / ZS) - p[1]; figs.push({ p, yaw: 0, l: { id: 'квартал', x: q.x, y: q.y, w: 0, h: 0 }, mem, away: lit, build: (m, tk, _l, E) => q.live(m, tk, { wind: E.wind, wx: E.wx, x: E.ex - p[0], y: E.ey - p[1], z: E.ez - p[2], yaw: E.yaw, sky: E.sky, still: E.still, vel: E.vel, seam: E.seam, paper: S.lookOpen }, g, mem) }); }
    }
    if (log) log.parts.push(function* () {                                              // съевшему — целым
      const glade = (x, y) => log.glades.some(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1), L = quarterThings().filter(q => quarterStands(q, glade) && F0 + AHEAD >= burnAt(q.x, q.y)); if (L.length) yield { id: 'квартал целым', X: 0, Z: 0, R: 1e8, cut: [], make: function* (put) { const m = new Mesh(); for (const [i, q] of L.entries()) { quarterPut(q, whole0, m); if (i % 4 === 3) yield; } put.form(m); } };
    });
  }
  // приметы колец — формами (landmarks3.js): бабы, сейды, доты, вышки. Стоят на своём месте, у каждой своё лицо; камень и железо после огня стоят в копоти, дерево сгорает
  for (const c of cards) { const T = c.thing; if (T.kind === 'примета' && MARKS[T.name]) hidden.add(c); }
  if (marksHere.length) {
    const nb = [CX + NB[0], CY + NB[1], CX + NB[2], CY + NB[3]], sets = new Map(), setOf = k => sets.get(k) || sets.set(k, new Mesh()).get(k), put = (q, near, to) => place(q.x, q.y, (m, p) => { m.rotY(q.yaw); q.M.build(m, turned((x, z) => groundY(q.x + x, q.y + z / ZS) - p[1], q.yaw), q.l, near); }, 1, to), gone = [];
    for (const q of marksHere) {
      const b = hot ? burnAt(q.x, q.y) : Infinity, stone = q.M.after === 'stone', near = q.x > nb[0] && q.x < nb[2] && q.y > nb[1] && q.y < nb[3], k = LOOK_ON ? q.M.matter || 0 : 0, whole = to => put(q, near, to); let on, lit;
      if (F0 + AHEAD < b) { if (b < Infinity) burnNext = Math.min(burnNext, b); whole(k ? setOf(k) : statics); }
      else {
        const base = groundY(q.x, q.y), set = k === STEEL ? burnIron : k === STONE ? burnStone : burning;
        if (stone) kindle(set, whole, base, { by: bXZ, spans: null, raw: true, H: Math.max(20, q.h), share: i => set.m.p[i * 3 + 1] - base + 34 });      // остаётся вся: срезу у каждой точки — на 34 выше её самой
        else { gone.push([q, near]); const r = F0 > b + 420 ? null : kindle(set, whole, base, { one: b }, v => F0 >= v.b1); on = r ? () => burnNow() < r.b1 : () => false; lit = () => burnNow() > b; if (q.M.ruin) { const left = m => place(q.x, q.y, (n, p) => { n.rotY(q.yaw); q.M.ruin(n, turned((x, z) => groundY(q.x + x, q.y + z / ZS) - p[1], q.yaw), q.l); }, 1, m); if (F0 > b + 170) left(statics); else { const k0 = rising.m.p.length / 3; left(rising.m); rising.sig.push(burnVerts(rising.m.p, k0, rising.m.p.length / 3, base, () => b, { rise: true, H: 34, over: { list: [] }, apart: true, late: DUG.LATE, sift: DUG.SIFT }).data); } } if (!r) continue; }
      }
      for (const f of markFeet(q)) { blockers.push({ ...f, on }); feet.push(f); }
      if (q.M.live) { const p = at(q.x, q.y), mem = {}, g = turned((x, z) => groundY(q.x + x, q.y + z / ZS) - p[1], q.yaw); figs.push({ p, yaw: 0, l: { id: 'примета', x: q.x, y: q.y, w: 0, h: 0 }, mem, away: lit, build: (m, tk, _l, E) => { const e = inMark({ wind: E.wind, wx: E.wx, x: E.ex - p[0], y: E.ey - p[1], z: E.ez - p[2], yaw: E.yaw - q.yaw, sky: E.sky, still: E.still, vel: E.vel, seam: E.seam, paper: S.lookOpen }, q.yaw); m.push().rotY(q.yaw); q.M.live(m, tk, e, g, mem, q.l); m.pop(); } }); }
    }
    for (const [k, m] of sets) { R.setModel('marks-' + k, m.out(), { matter: k }); m.drop(); }
    if (log && gone.length) log.parts.push(function* () { yield { id: 'приметы целыми', X: 0, Z: 0, R: 1e8, cut: [], make: function* (to) { const m = new Mesh(); for (const [i, [q, near]] of gone.entries()) { put(q, near, m); if (i % 3 === 2) yield; } to.form(m); } }; });      // съевшему — целыми
  }
  // эстакада городка: за «Обрушенным мостом» настил идёт дальше формой, в мере моста (flyover.js). Стык — восточный
  // торец настила моста; оттуда плавной дугой — на линию карты; опоры — не на рельсах и не на трассе
  let flyPath = null; const flyFrom = statics.p.length;
  { const row = TOWN_BUILDS.find(b => b[0] === 'overpass'), ol = loc('overpass'), line = W.townFlyover();
    // эстакада горит по всей своей длине по очереди: у каждой точки настила своя мера; за огнём стоят опоры (ruin_quarter.js)
    // here — видна ли она из этой сцены вообще: ради чужой мир не пересобирают и чужую не строят
    // onSite — занято ли место следом чьей-нибудь вещи, прежней или сгоревшей: опоры ставятся по нему, а не по упорам этой минуты, — и при пересборке не переезжают
    const sites = rowsNow.flatMap(({ row: r0, ruin, l }) => [r0, ruin].filter(Boolean).flatMap(q => q[4].map(r => { const kq = q[2], was = q === r0, sx = l.x + l.w / 2 + q[3][0], sy = l.y + l.h + q[3][1]; return r.length >= 4 ? { x0: sx + r[0] * kq, x1: sx + r[1] * kq, y0: sy + r[2] * kq / ZS, y1: sy + r[3] * kq / ZS, was } : { x: sx + r[0] * kq, y: sy + r[1] * kq / ZS, r: r[2] * kq, was }; })));
    const onSite = (x, y, pad, old = false) => sites.some(q => (!old || q.was) && (q.r !== undefined ? Math.hypot(x - q.x, (y - q.y) * ZS) < q.r + pad : x > q.x0 - pad && x < q.x1 + pad && y > q.y0 - pad && y < q.y1 + pad));
    const here = !!line && line.pts.some(q => q.x > FARBOX.x0 - 200 && q.x < FARBOX.x1 + 200 && q.y > FARBOX.y0 - 200 && q.y < FARBOX.y1 + 200), reach = line ? line.pts.map(q => burnAt(q.x, q.y)) : [], b0 = hot && here ? Math.min(...reach) : Infinity, b1 = Math.max(...reach) + burnW(90) * BURN_END, under = (X, Z) => groundY(X + CX, Z / ZS + CY);
    if (line && F0 + AHEAD > b0) { const n0 = blockers.length, pile = m => { for (const f of ruinFlyover(m, line, { cx: CX, cy: CY, ZS, ground: groundY, free: (x, y, r) => !W.onArtery(x, y, r, line) && !onSite(x, y, r) })) blockers.push({ ...f, fly: 'опора', ruin: true }); };
      if (F0 >= b1) pile(statics); else { const r = kindle(rising, pile, under, { rise: true, H: 90, over: { list: [] }, late: burnW(90) * 0.8 }); gate({ fallen: () => burnNow() > b1 }, r, rising.m, n0, false); } }
    if (b0 < Infinity && F0 + AHEAD <= b0) burnNext = Math.min(burnNext, b0);
    if (F0 < b1 && row && ol && line && line.pts.length > 2 && (formed.has('overpass') || F0 + AHEAD > b0)) {
      const k = row[2], gx = ol.x + ol.w / 2 + row[3][0], gy = ol.y + ol.h + row[3][1], base = groundY(gx, gy);
      const J = [gx + OV_JOIN.x * k, gy + OV_JOIN.z * k / ZS], rest = line.pts.filter(q => q.x > J[0] + 44), F = rest[0];
      if (F) {
        const map = [J]; for (let i = 1; i <= 6; i++) { const u = i / 7, cx = J[0] + 34, cy = J[1]; map.push([(1 - u) * (1 - u) * J[0] + 2 * u * (1 - u) * cx + u * u * F.x, (1 - u) * (1 - u) * J[1] + 2 * u * (1 - u) * cy + u * u * F.y]); }
        for (const q of rest) map.push([q.x, q.y]);
        let s = 0; flyPath = map.map((q, i) => { if (i) s += Math.hypot(q[0] - map[i - 1][0], (q[1] - map[i - 1][1]) * ZS); return { X: q[0] - CX, Z: (q[1] - CY) * ZS, s }; });
        const plan = flyoverPlan(s, 38 * k, sv => { const q = flyAt(flyPath, sv); return !W.onArtery(q.X + CX, q.Z / ZS + CY, 7 * k, line) && !(hot ? onSite(q.X + CX, q.Z / ZS + CY, 6 * k, true) : blockedAt(q.X + CX, q.Z / ZS + CY, 6 * k)); });
        const n0 = blockers.length, opt = { und: base + OV_JOIN.und * k, top: base + OV_JOIN.top * k, hw: OV_JOIN.hw * k, k, plan, ground: (X, Z) => groundY(X + CX, Z / ZS + CY) }, piers = m => { for (const f of flyPiers(m, flyPath, opt)) blockers.push({ x: f.X + CX, y: f.Z / ZS + CY, r: f.r, fly: 'столб' }); };
        // пролёт держится не дольше дольней из двух своих опор (первая — сам мост): иначе настил висит в небе над тем, что сгорело
        const prop = [[0, burnAt(...J)], ...plan.piers.map(sv => { const q = flyAt(flyPath, sv); return [sv, bXZ(q.X, q.Z)]; })], held = (X, Z) => { let s = 0, bd = Infinity; for (const q of flyPath) { const d = (q.X - X) ** 2 + (q.Z - Z) ** 2; if (d < bd) { bd = d; s = q.s; } } const k = prop.findIndex(q => q[0] > s), a = prop[k < 0 ? prop.length - 1 : Math.max(0, k - 1)][1]; return Math.min(bXZ(X, Z), k < 0 ? a : Math.max(a, prop[k][1])); };
        // настил горит своим срезом, от перил до низа, а не ростом всей эстакады: иначе рваный край, что шире настила, оставляет от него клочья в небе
        if (F0 + AHEAD > b0) { kindle(burning, m => flyDeck(m, flyPath, opt), () => opt.und - 12, { by: held, spans: null, H: opt.top - opt.und + 12 + 3.5 * k }); gate({ fallen: () => burnNow() > b1 }, kindle(burning, piers, under, { by: bXZ, spans: true, H: 90 }), burning.m, n0, true); } else { flyDeck(statics, flyPath, opt); piers(statics); }
        flyPath.end = plan.end;
      }
    }
  }
  // карточки эстакады из игры (линия неба над городком) под формой не нужны: прячутся там, где встала форма
  if (flyPath) for (const c of cards) { const T = c.thing; if (T.kind !== 'линия неба' || !inTown(T.ax, T.gy)) continue; hidden.add(c); }
  // эстакада городка сгорела вся — и рисунков её пролётов между опорами нет
  else if (hot && W.townFlyover() && F0 > Math.max(...W.townFlyover().pts.map(q => burnAt(q.x, q.y)))) for (const c of cards) { const T = c.thing; if (T.name === 'flyover' && inTown(T.ax, T.gy)) hidden.add(c); }
  if (!flyPath) husk(flyFrom, 'эстакада');
  if (log && !flyPath) log.parts.push(function* () {
    const row = TOWN_BUILDS.find(b => b[0] === 'overpass'), ol = loc('overpass'), line = W.townFlyover(); if (!line || !inBox(ol.x + ol.w / 2 + row[3][0], ol.y + ol.h + row[3][1]) || F0 + AHEAD < Math.min(...line.pts.map(q => burnAt(q.x, q.y)))) return; yield;
    const k = row[2], gx = ol.x + ol.w / 2 + row[3][0], gy = ol.y + ol.h + row[3][1], base = groundY(gx, gy), J = [gx + OV_JOIN.x * k, gy + OV_JOIN.z * k / ZS], rest = line.pts.filter(q => q.x > J[0] + 44), E = rest[0]; if (!E) return;
    const map = [J]; for (let i = 1; i <= 6; i++) { const u = i / 7, v = 1 - u; map.push([v * v * J[0] + 2 * u * v * (J[0] + 34) + u * u * E.x, v * v * J[1] + 2 * u * v * J[1] + u * u * E.y]); } for (const q of rest) map.push([q.x, q.y]);
    let s = 0; const path = map.map((q, i) => { if (i) s += Math.hypot(q[0] - map[i - 1][0], (q[1] - map[i - 1][1]) * ZS); return { X: q[0] - CX, Z: (q[1] - CY) * ZS, s }; });
    const sites = rowsNow.flatMap(({ row: r, l }) => (r ? r[4].map(f => { const K = r[2], x = l.x + l.w / 2 + r[3][0], y = l.y + l.h + r[3][1]; return f.length >= 4 ? { x0: x + f[0] * K, x1: x + f[1] * K, y0: y + f[2] * K / ZS, y1: y + f[3] * K / ZS } : { x: x + f[0] * K, y: y + f[1] * K / ZS, r: f[2] * K }; }) : [])), onSite = (x, y, pad) => sites.some(q => (q.r !== undefined ? Math.hypot(x - q.x, (y - q.y) * ZS) < q.r + pad : x > q.x0 - pad && x < q.x1 + pad && y > q.y0 - pad && y < q.y1 + pad)); yield;
    const plan = flyoverPlan(s, 38 * k, sv => { const q = flyAt(path, sv), x = q.X + CX, y = q.Z / ZS + CY; return !W.onArtery(x, y, 7 * k, line) && !onSite(x, y, 6 * k); }), opt = { und: base + OV_JOIN.und * k, top: base + OV_JOIN.top * k, hw: OV_JOIN.hw * k, k, plan, ground: (X, Z) => groundY(X + CX, Z / ZS + CY) }, mid = path[path.length >> 1];
    yield { id: 'эстакада', X: mid.X, Z: mid.Z, R: s / 2, cut: [...cutOf('эстакада'), ['cards']], make: function* (put) { const m = new Mesh(); flyDeck(m, path, opt); yield; flyPiers(m, path, opt); yield; put.form(m);
      const rows = cardsVol.slice(); cards.forEach((c, i) => { const T = c.thing; if (T.kind === 'линия неба' && inTown(T.ax, T.gy)) rows[i * 12 + 3] = rows[i * 12 + 4] = 0; }); put.cards(rows, rows.length / 12, atlasTex); } };      // рисунок эстакады сгорел; под целой формой он не нужен — карточки сцены идут без него
  });
  setHolesNow(holeSets);
  // квартал: цоколи, печные трубы, фонари, машины — где уже сгорело, стоят; где горит — проступают из-под пепла точками, когда огонь ушёл на DUG.LATE единиц:
  // в целом городке их не видно, и расти из ещё не тронутой земли им рано
  if (hot && F0 + AHEAD > -REACH) {
    // копоть сходит понемногу, за час игры: бок и верх цоколя (верх чернее — на нём лежит пепел); разом они белели бы на глазах, с пересборкой
    const quarterSoot = (x, y) => { const k = smooth((ashAge(burnAt(x, y), F0) - 600) / SOOT_S); return [0.62 + 0.38 * k, 0.26 + 0.74 * k]; };
    const under = (X, Z) => groundY(X + CX, Z / ZS + CY), ctx = { cx: CX, cy: CY, ZS, box: FARBOX, ground: groundY, trail: onDoorTrail, clear: (x, y) => gladeOf(x, y) > 0, old: (x, y) => ashAge(burnAt(x, y), F0) > MOSS_S, ash: ASH_SAND, soot: quarterSoot, quiet: (x, y) => doorFree(x, y, [WHL.x + WHL.w / 2, WHL.y + WHL.h], [SCENES.fire.cx, SCENES.fire.cy]) }, k0 = rising.m.p.length / 3;
    const dug = statics.p.length;
    for (const f of quarterRuins(statics, { ...ctx, pick: (x, y) => F0 > burnAt(x, y) + 170 })) blockers.push({ ...f, ruin: true });
    husk(dug, 'квартал');
    const i0 = rising.m.i.length;
    const feet = quarterRuins(rising.m, { ...ctx, pick: (x, y) => { const b = burnAt(x, y); return F0 <= b + 170 && F0 + AHEAD > b; } });
    if (rising.m.p.length / 3 > k0) {
      const r = burnVerts(rising.m.p, k0, rising.m.p.length / 3, under, bXZ, { rise: true, H: 34, over: { list: [] }, apart: true, late: DUG.LATE, sift: DUG.SIFT, parts: partsOfForm(rising.m.p, k0, rising.m.p.length / 3, rising.m.i, i0, rising.m.i.length, under) }).data; rising.sig.push(r);
      // упор печи, машины, тупика — с той минуты, как то, что лежит в его следе, проступило наполовину
      for (const f of feet) { const q = boxAt(f), P = rising.m.p; let b = Infinity; for (let i = 0, j = k0 * 3; i < r.length; i += 4, j += 3) if (r[i] < b && P[j] > q.x0 && P[j] < q.x1 && P[j + 2] > q.z0 && P[j + 2] < q.z1) b = r[i]; b = (b < Infinity ? b : burnAt(f.x ?? (f.x0 + f.x1) / 2, f.y ?? (f.y0 + f.y1) / 2) + DUG.LATE) + DUG.SIFT / 2; blockers.push({ ...f, dug: true, ruin: true, on: () => burnNow() > b }); }
    }
  }
  solidBase = W.locations.filter(q => !formed.has(q.id) && !SHIFT[q.id]); solidsNow();                       // в портал церкви войти можно: плоская рамка места больше не держит; сгоревшее — тоже
  if (CY + 900 > TOWN.y1 + RINGS_D + FIRE_W) wasteScatter(statics, { cx: CX, cy: CY, ground: groundY });   // за огнём, на юге
  // линия неба: рисунок прячется, формой она стоит на своей земле (skyline.js — опоры и провода, skystone.js — камень, бетон и труба)
  for (const c of cards) { const T = c.thing; if (T.kind === 'линия неба' && SKY_FORM.test(T.name) && !(T.name === 'flyover' && inTown(T.ax, T.gy))) hidden.add(c); }
  {
    const m = new Mesh(), o = { cx: CX, cy: CY, ZS, box: FARBOX, ground: groundY, free: skyFree, wide: BOX.shift ? 1.75 : 1 }, under = (X, Z) => groundY(X + CX, Z / ZS + CY), bOn = (x, y) => (hot ? burnAt(x, y) : Infinity), inFar = q => q.x > FARBOX.x0 && q.x < FARBOX.x1 && q.y > FARBOX.y0 && q.y < FARBOX.y1, till = b => { if (b < Infinity) burnNext = Math.min(burnNext, b); };
    // камень и железо стоят. Дойдёт огонь раньше новой сборки или уже прошёл — они в наборе горящего: копоть ложится на них вслед за кромкой, на глазах
    let b0 = Infinity; if (hot) for (const L of [...skyRuns.filter(r => r[0].kind === 'pylon'), ...skyStones.map(r => r.P || r.pts)]) for (const q of L) if (inFar(q)) b0 = Math.min(b0, burnAt(q.x, q.y));
    // труба реки — железо, прочее — камень и бетон: вещество у вещи своё, в каком бы кольце ни стоял странник (без рисовок набор один, как был)
    const pipe = LOOK_ON ? skyStones.filter(r => r.kind === 'pipe') : [], rock = LOOK_ON ? skyStones.filter(r => r.kind !== 'pipe') : skyStones, iron = to => blockers.push(...buildIron(to, skyRuns, o), ...buildStone(to, pipe, o)), stone = to => blockers.push(...buildStone(to, rock, o));
    const mass = to => { iron(to); stone(to); }; if (F0 + AHEAD < b0) { till(b0); if (LOOK_ON) { const mi = new Mesh(), ms = new Mesh(); iron(mi); stone(ms); if (mi.count) R.setModel('skyline-iron', mi.out(), { matter: STEEL }); if (ms.count) R.setModel('skyline-stone', ms.out(), { matter: STONE }); } else mass(m); } else for (const [set, to] of LOOK_ON ? [[burnIron, iron], [burnStone, stone]] : [[burning, mass]]) kindle(set, to, under, { by: bXZ, spans: null, raw: true, H: 80, share: i => set.m.p[i * 3 + 1] - under(set.m.p[i * 3], set.m.p[i * 3 + 2]) + 34 });   // остаётся вся: срезу у каждой точки — на 34 выше её самой
    // столб сгорает срезом до пня; провод падает, когда огонь дошёл до любой из двух его опор, и остаётся лежать на золе (render.js MODEL_VS)
    for (const p of polesOf(skyRuns, o)) { const b = bOn(p.x, p.y), foot = { x: p.x, y: p.y, r: p.r, pole: true }; if (F0 + AHEAD < b) { till(b); p.build(m); blockers.push(foot); continue; } p.stump(m); const r = F0 > b + 420 ? null : kindle(burning, p.build, p.gy, { one: b }, q => F0 >= q.b1); if (r) blockers.push({ ...foot, on: () => burnNow() < r.b1 }); }
    for (const w of wiresOf(skyRuns, o)) { const b = Math.min(...w.ends.map(q => bOn(...q))); if (F0 + AHEAD < b) { till(b); w.build(m); } else kindle(burning, w.build, under, { one: b, share: () => 1e3 }); }
    // сгоревшие столбы — целыми (пень внутри столба не виден); провода у рисовальщика и так висят, пока не сгорят
    if (log) log.parts.push(function* () { const L = polesOf(skyRuns, o).map(p => [p, bOn(p.x, p.y)]).filter(([, b]) => F0 + AHEAD >= b); if (L.length) yield { id: 'столбы', X: L[0][0].x - CX, Z: (L[0][0].y - CY) * ZS, R: 400, make: function* (put) { const m = new Mesh(); for (const [p, b] of L) { const k = [m.p, m.n, m.a, m.q, m.i].map(q => q.length); p.build(m); let H = 0; for (let i = k[0] + 1; i < m.p.length; i += 3) H = Math.max(H, m.p[i] - p.gy); if (F0 <= b + 420 && F0 < b + burnW(H) * BURN_END) [m.p, m.n, m.a, m.q, m.i].forEach((q, i) => { q.length = k[i]; }); else yield; } put.form(m); } }; });
    if (m.count) R.setModel('skyline', m.out(), { matter: WOOD });                                   // камень, дерево и железо линии неба — вещество эпохи (matter.js): в рисовке у каждого свой набор, без неё — общий
  }
  if (LOOK_ON) for (const [key, w] of [['forms-wood', woodOut(statics)], ['burnWood', woodOut(burning.m, burning.sig)]]) if (w) R.setModel(key, w, { matter: WOOD });
  { const put = (key, set, o) => { if (!set.m.count) return; const n = set.sig.reduce((a, q) => a + q.length, 0), burn = new Float32Array(n); let i = 0; for (const q of set.sig) { burn.set(q, i); i += q.length; } R.setModel(key, { ...set.m.out(), burn }, o); };
    put('burning', burning); put('burningRed', burningRed, { redMass: true }); put('rising', rising); if (LOOK_ON) { put('burnTree', burnTree, { alive: true }); put('riseTree', riseTree, { alive: true }); put('burnIron', burnIron, { matter: STEEL }); put('burnStone', burnStone, { matter: STONE }); }
    for (const [key, q] of casts) if (q.plain) { const id = key.slice(4), w = LOOK_ON ? woodOut(q.set.m, q.set.sig) : null; if (w) R.setModel('due-wood:' + id, w, { matter: WOOD }); put('due:' + id, q.set, q.plain); q.set.m.drop(); q.set.sig.length = 0; }
    for (const [id, q] of casts) if (!q.plain) { const o = { matter: PLASTIC, at: q.at, ink: q.ink }; if (q.hot) put('cast:' + id, q.set, o); else if (q.set.m.count) R.setModel('cast:' + id, q.set.m.out(), o); q.set.m.drop(); q.set.sig.length = 0; } }   // железо и камень линии неба горят в своём веществе
  if (log) log.husk = cutsOf(statics.i, log.husk);
  const tris = statics.count; if (tris) R.setModel('statics', statics.out(true));
  if (sunless.count) R.setModel('sunless', sunless.out(), { shadow: false });
  if (reds.count) R.setModel('redmass', reds.out(), { redMass: true });   // ночью её киноварь печатает тон (render.js uRedNight), днём — как было
  // наборы ушли на видеокарту: рабочие массивы сцены — у горящего городка это полсотни мегабайт — до следующей сборки держать незачем
  for (const m of [statics, reds, burning.m, burningRed.m, rising.m, burnTree.m, riseTree.m, burnIron.m, burnStone.m]) m.drop(); for (const q of [burning, burningRed, rising, burnTree, riseTree, burnIron, burnStone]) q.sig.length = 0;
  // Прочие места — рисунком, выдавленным в толщину: стоят неподвижно, к идущему не поворачиваются; постройки — крупнее
  // рисунка. В городке вещь стоит лицом на юг, как нарисована. За городком — лицом к городку: оттуда к ней идут
  // (на плоской карте всё видно с юга; в объёме вышедший из городка на юг видел бы одни спины). Фигуры остаются карточками
  archAt = [];
  for (const c of cards) {
    const T = c.thing;
    if (T.kind !== 'место' || hidden.has(c) || (T.loc && T.loc.npc)) continue;
    const want = T.arch ? BUILD_K : (GROW[T.id] || 1), sh = SHIFT[T.id] || [0, 0];
    if (sh[0] || sh[1]) { const y0 = groundY(c.X + CX, c.Z / ZS + CY); c.X += sh[0]; c.Z += sh[1] * ZS; c.Y += groundY(c.X + CX, c.Z / ZS + CY) - y0; }       // подвинулась — и земля под ней другая
    const gx = c.wx0 + c.w / 2 + sh[0], gy = T.gy + sh[1];
    const rot = inTown(gx, gy) ? 0 : Math.atan2(TC[0] - gx, (TC[1] - gy) * ZS);
    // постройка эпохи в кольце, до которого дошёл объём: её планы и глубина по ним
    const ring = T.arch && ARCHVOL ? W.D.ringAt(gx, gy) : 0, plans = ring >= 1 && ring <= ARCHVOL ? W.archPlans(T.loc).map(pl => ({ ox: pl.X0 - c.wx0, oy: pl.Y0 - c.wy0, w: pl.w, h: pl.h, log: pl.log, air: airOf(T.loc) })) : [];
    const volD = plans.length ? archDepth(plans) : 0;
    const depthOf = q => (volD || (SLAB[T.id] ?? clamp(Math.min(c.w, c.h) * 0.32, 2, 26))) * q;
    // след на карте при мере q: брусок рисунка, повёрнутый на rot, — его рамка по осям карты
    const boxOf = q => { const d = depthOf(q), hw = (Math.abs(Math.cos(rot)) * c.w * q + Math.abs(Math.sin(rot)) * d) / 2, hd = (Math.abs(Math.sin(rot)) * c.w * q + Math.abs(Math.cos(rot)) * d) / 2 / ZS, cy = gy - d / 2 / ZS; return { x0: gx - hw, x1: gx + hw, y0: cy - hd, y1: cy + hd }; };
    const clash = f => feet.some(o => f.x0 < o.x1 && o.x0 < f.x1 && f.y0 < o.y1 && o.y0 < f.y1);
    // растёт, пока не упрётся в соседа: въехала — убавляет на десятую, но ниже полутора не сжимается
    let k = want; while (k > 1.5 && clash(boxOf(k))) k = Math.max(1.5, k * 0.9);
    if (k > 1) feet.push(boxOf(k)); if (log) log.grown.push([c, want, boxOf]);
    const depth = depthOf(k);
    // подвинутая садится по самому низкому углу следа: склон подходит к стене, а не уходит из-под неё
    if (sh[0] || sh[1]) { const cr = Math.cos(rot), sr = Math.sin(rot), w = c.w * k * 0.42, g = (a, b) => groundY(c.X + a * cr + b * sr + CX, (c.Z - a * sr + b * cr) / ZS + CY); c.Y += Math.min(g(0, 0), g(-w, 0), g(w, 0), g(-w, -depth), g(w, -depth)) - g(0, 0); }
    const place = { X: c.X, Y: c.Y + c.dy * k, Z: c.Z, depth, scale: k, rot };
    const vol = volD ? archVolume(AD, AS, c, place, plans) : null;                                  // объём из плана; не вышел — рисунок в толщину
    // чёрный тюльпан (tulip.js): у панельного дома с одной горящей кухней — горшок на подоконнике в проёме её окна, у стекла.
    // Домов-близнецов два, кухня горит в обоих: тюльпан живёт в одном и том же (TULIP_HOME), какой бы ни собрался первым
    if (vol && T.loc && TULIP_HOME && T.loc.id === TULIP_HOME.id && !tulip) {
      const wb = warmBox(AD, AS, c);
      const wd = wb && windowDepth(vol, c, place, volD, wb);                                       // стена и стекло — по самому объёму
      if (wd) { const ww = (wb.x1 - wb.x0) * k, depth = (wd.wall - wd.back) * k, p = facePoint(c, place, volD, (wb.x0 + wb.x1) / 2, wb.y1, wd.back);
        tulip = { p, ww, card: c }; figs.push({ alive: true, p, yaw: rot, l: T.loc, away: () => !!(c.fire && c.fire.lit() && !(c.fire.share * c.fire.H > p[1] - c.Y + 6) && c.fire.fallen()), build: (m, tk) => buildTulip(m, ww, depth, planeShake(S.t - planeT), tk) }); }
    }
    const mesh = vol || extrude(AD, AS, c, place); hidden.add(c); const aq = vol && T.loc ? { id: T.loc.id, X: c.X, Y: place.Y, Z: c.Z, rot, k, D: depth, w: c.w * k, h: c.h * k, plan: [plans[0].ox - c.w / 2, c.h - plans[0].oy, plans[0].w], vol, card: c, place, volD, tip: tipOf(mesh.pos), low: null } : null; if (aq) archAt.push(aq);
    // огонь: у постройки остаётся то, что не горит (burnrings.js keepOfPlans; одна подошва — не остаток), у вещи — если каменная; прочее дотла
    const l0 = T.loc, b0 = hot && l0 && locBurns(l0) ? burnAt(gx, gy) : Infinity, reach = Math.hypot(c.w * k, depth) / 2; let spot = null, left = null;
    if (F0 + AHEAD >= b0 - reach) {
      const iron = LOOK_ON && matterOf(l0) === STEEL;                                                // сталь огонь не режет: синеет и стоит (matter_steel.js)
      left = plans.length && !iron ? keepOfPlans(plans, MASSIF.test(l0.name)) : null; const share = left ? (left.rest * k < 8 ? 0 : left.share) : iron ? 1.3 : ringShare(l0), rest = left && share && vol ? keepAt(left, plans, c.h, k) : null, r = burnVerts(mesh.pos, 0, mesh.pos.length / 3, c.Y, bXZ, { share: rest ? i => rest(mesh.part[i]) : (i, H) => share * H }), t = targets.find(q => q.card === c);
      spot = spotOf(b0, r.H, share); spot.b1 = r.b1; c.fire = spot; if (aq) { aq.spot = spot; aq.low = tipOf(mesh.pos, i => (rest ? rest(mesh.part[i]) : share) * r.H + c.Y); }
      if (!(share > 0) && F0 >= r.b1) { if (aq) archAt.pop(); c.gone = true; c.was = [place, plans, volD, ring]; if (t) t.shown = () => false; continue; }
      mesh.burn = r.data; pyre(mesh.pos, 0, mesh.pos.length / 3, r); if (t) scorch(t, l0, spot);
    } else if (b0 < Infinity && !afar.has(T)) burnNext = Math.min(burnNext, b0 - reach);
    const s = R.addSolid(mesh, atlasTex); s.vol = true; if (vol) { archVols++; s.own = true; }
    s.grand = !!(T.loc && T.loc.archLandmark); s.redMass = redMass(AD, AS, c).mass;                                                       // киноварь массой: ночью — тоном краски (render.js uRedNight)
    if (vol) s.ring = ring;                                                                          // семья штриха по кольцу (render.js bstroke)
    s.name = (l0 && l0.name) || ''; s.at = [c.X, c.Z - depth / 2, rot]; s.box = [c.w * k / 2, c.h * k, depth / 2, place.Y, k]; if (LOOK_ON) s.top = crownOf(mesh.pos); s.memory = !!l0 && isMemory(l0.look); s.matter = matterOf(l0); s.shut = shutOf(l0) ? FOCUS.REACH + Math.max(30, c.w * 0.7, c.w * k * 0.6) + 12 : 0;   // shut — с какого расстояния открывается осмотр вывески, что «не горит»; рисовке кольца (looks.js): какая вещь, где её середина и лицо; место памяти печатает прежняя рука
    c.tf = { k, rot, X: c.X, Y: c.Y, Z: c.Z - depth / 2, half: depth / 2, ax0: c.wx0 + c.w / 2, vol: vol ? { vol, place, D: volD } : null };   // vol — чтобы тёплое окно светило со своей стены
    if (k !== 1) {
      // упор выросшей постройки: по столбцам рисунка — где у земли есть краска, там стена (в ворота пилона пройти можно)
      const cols = new Uint8Array(c.w);
      for (let x = 0; x < c.w; x++) { let n = 0; for (let y = c.h - 1; y >= Math.max(0, c.h - 16); y--) if (AD[((c.v0 + y) * AS + c.u0 + x) * 4 + 3] >= 102) n++; cols[x] = n >= 4 ? 1 : 0; }
      // щель уже восьми точек рисунка (между обелиском и пилоном) — не проход: в неё не протиснуться
      const noSlit = q => { for (let x = 0; x < q.length;) { if (q[x]) { x++; continue; } let e = x; while (e < q.length && !q[e]) e++; if (x > 0 && e < q.length && e - x < 8) q.fill(1, x, e); x = e; } return q; }; noSlit(cols);
      const slab = { slab: true, X: c.tf.X, Z: c.tf.Z, cr: Math.cos(rot), sr: Math.sin(rot), k, w: c.w, half: depth / 2 + 4 };
      const air = vol && l0 && AIRY.has(l0.id) ? underHull(mesh, c.Y, slab, (X, Z) => groundY(X + CX, Z / ZS + CY)) : null, stays = air && spot && left ? colsLeft(left, plans, cols, k) : null, still = (x, y) => { if (!spot || burnNow() < burnAt(x, y) + burnW(spot.H) * 0.5) return true; const dx = x - CX - slab.X, dz = (y - CY) * ZS - slab.Z; return !!stays && stays[Math.floor((dx * slab.cr - dz * slab.sr) / k + c.w / 2)] === 1; };      // висит: держит мачта, а не весь след; сгорело — держит то, что осталось
      if (air) { const r = Math.hypot(c.w * k / 2, depth / 2) + 8, gx = slab.X + CX, gy = slab.Z / ZS + CY; blockers.push({ ...slab, cols: cols.fill(1), on: null, live: (x, y) => still(x, y) && air.solid(x - CX, (y - CY) * ZS) }); floors.push({ step: 'snow', x0: gx - r, x1: gx + r, y0: gy - r, y1: gy + r, f: (x, y) => (still(x, y) ? air.floor(x - CX, (y - CY) * ZS) : null) }); grow(c, k); continue; }
      // в точке постройки: стоит ли рядом стена (по граням её объёма на высоте тела) — держит она; пустое нутро держит, пока нигде нет пролома: вошёл в него — ходи
      const inside = (walls, bR, W1) => { const first = walls.cells.reduce((a, [x, z]) => Math.min(a, bR(slab.X + x * slab.cr + z * slab.sr + CX, (slab.Z - x * slab.sr + z * slab.cr) / ZS + CY)), Infinity) + W1; return (x, y) => { const F = burnNow(); if (F >= bR(x, y) + W1) return false; if (F < first) return true; const dx = x - CX - slab.X, dz = (y - CY) * ZS - slab.Z; return walls.near(dx * slab.cr - dz * slab.sr, dx * slab.sr + dz * slab.cr); }; };
      if (!spot) blockers.push({ ...slab, cols, on: null });
      // что останется, держит всегда; прочее — пока срез над этой точкой стены не опустился до колена
      else { const after = noSlit(left && vol ? colsLeft(left, plans, cols, k) : cols.map(q => (spot.share * spot.H < 14 ? 0 : q))), goes = cols.map((q, i) => (q && !after[i] ? 1 : 0)), W1 = burnW(spot.H) * cutAt(spot.H, KNEE), bR = burnIn(false); if (after.includes(1)) blockers.push({ ...slab, cols: after, on: null, ruin: true }); if (goes.includes(1)) blockers.push({ ...slab, cols: goes, live: inside(wallsOf(mesh, c.Y, slab), bR, W1) }); }
      grow(c, k);
    }
  }
  wallsNew(AD, AS);
  // прибавки к постройкам (archadds.js): поверх объёма, в его мерах
  { const m = new Mesh(); if (buildAdds(m, archAt, (X, Z) => groundY(X + CX, Z / ZS + CY))) R.setModel('adds', m.out()); }
  // ответы погоде (skythings.js): живое на постройках эпох — в мерах их стены, живое у мест — от середины подошвы. В небе ничего нет — не собирается ни грани
  const nothing = m => m;
  for (const q of archAt) for (const live of SKY_ARCH[q.id] || []) { const qq = { ...q, reach: (a, b) => reachOfWall(q, a, b), ground: (x, z) => { const [X, , Z] = fromWall(q, x, 0, z); return groundY(X + CX, Z / ZS + CY) - q.Y; } }, l = loc(q.id) || {};
    figs.push({ p: [q.X, q.Y, q.Z], yaw: 0, l, alive: false, mem: {}, away: () => locBurns(l) && burnNow() > bAt(l) - 40, build: (m, tk, _l, E, f) => { if (!wants(live)) return nothing(m); m.pop(); m.push(); onWall(m, q); live(m, tk, AIR, qq, f.mem, E); m.pop(); m.pop(); m.push(); return m; } }); }
  for (const [id, list] of Object.entries(SKY_SPOTS)) { const l = loc(id); if (!l) continue; const gx = l.x + l.w / 2, gy = l.y + l.h; if (gx < FARBOX.x0 || gx > FARBOX.x1 || gy < FARBOX.y0 || gy > FARBOX.y1) continue; const p = at(gx, gy), g = (x, z) => groundY(gx + x, gy + z / ZS) - p[1];
    for (const live of list) figs.push({ p, yaw: 0, l, alive: false, mem: {}, away: () => locBurns(l) && burnNow() > bAt(l) - 40, build: (m, tk, _l, E, f) => (wants(live) ? live(m, tk, AIR, { g, l, x: E.ex - p[0], y: E.ey - p[1], z: E.ez - p[2] }, f.mem, E) : nothing(m)) }); }
  for (const c of cards) { const sh = SHIFT[c.thing.id]; if (sh && c.thing.loc && c.thing.loc.npc) { c.X += sh[0]; c.Z += sh[1] * ZS; } }
  // жители общего кроя: фигура — формой (крой и работа — из таблицы игры), вещь жителя — рисунком в толщину, неподвижно.
  // Выросшая постройка могла накрыть того, кто стоял у её стены: такого выводим перед её лицо
  const outOf = (x, y) => {
    for (const b of blockers) if (b.slab) {
      const dx = x - CX - b.X, dz = (y - CY) * ZS - b.Z, lx = dx * b.cr - dz * b.sr, lz = dx * b.sr + dz * b.cr;
      if (Math.abs(lx) < b.w * b.k / 2 + 10 && lz < b.half + 16 && lz > -b.half - 60) { const d = b.half + 18 - lz; return [x + d * b.sr, y + d * b.cr / ZS]; }
    }
    return [x, y];
  };
  for (const c of cards) {
    const T = c.thing, l = T.loc;
    if (T.kind !== 'место' || !l || !l.npc || hidden.has(c) || FIGURES[l.npc]) continue;
    const G = folkOn(l.npc, l, 0); if (!G) continue;
    if (movedOut(l)) { hidden.add(c); c.volOnly = true; c.gone = true; continue; }
    const fig = c.who = { leave: leaveOf(l), perch: true };                                            // c.who — чья карточка: ушёл — и света от неё нет (lightCard)
    const go = FOLK_GO[l.npc] || [0, 0], g0x = l.x + l.w / 2, g0y = l.y + l.h, o2 = outOf(g0x + go[0], g0y + go[1]), mx = o2[0] - g0x, my = o2[1] - g0y;
    const gx = g0x + mx, gy = g0y + my, rot = faceOf(gx, gy), pc = cards.find(q => q.thing.kind === 'вещь жителя' && q.thing.of === T.id);
    let piv = at(gx, gy), half = 0, ax0 = g0x;
    if (pc) {
      pc.X += mx; pc.Z += my * ZS; pc.Y = groundY(pc.wx0 + pc.w / 2 + mx, gy);
      const depth = clamp(Math.min(pc.w, pc.h) * 0.3, 1.5, 12);
      const pm = extrude(AD, AS, pc, { X: pc.X, Y: pc.Y + pc.dy, Z: pc.Z, depth, scale: 1, rot }); if (hot && locBurns(l) && F0 + AHEAD > bAt(l) - 40) pm.burn = burnVerts(pm.pos, 0, pm.pos.length / 3, pc.Y, bXZ, {}).data;
      const sld = R.addSolid(pm, atlasTex); sld.vol = true;
      half = depth / 2; ax0 = pc.wx0 + pc.w / 2; piv = [pc.X, pc.Y, pc.Z - half];
      c.tf = { k: 1, rot, X: piv[0], Y: piv[1], Z: piv[2], half, ax0 };                      // свет жителя (фонарь) — по той же привязке
    }
    const lx = g0x + G.x - ax0, lz = half + 2.5, wx = piv[0] + lx * Math.cos(rot) + lz * Math.sin(rot), wz = piv[2] - lx * Math.sin(rot) + lz * Math.cos(rot);
    // кто стоит на земле — стоит на своей земле (вещь рядом могла встать выше по склону); кто на вещи (лодка, лестница) — по вещи
    const own = G.up ? 0 : groundY(wx + CX, wz / ZS + CY) - piv[1];
    // распорядок (life.js): занятие — по суткам, ветру и тому, рядом ли странник. На новое место фигура идёт, а не
    // прыгает; голову к подошедшему поворачивает тот, кому это по работе; упор и взгляд на неё идут за ней
    const mem = {}, cr = Math.cos(rot), sr = Math.sin(rot), blk = { x: wx + CX, y: wz / ZS + CY, r: 4, on: () => !fig.left };
    const tg = T.look ? { id: T.id || null, X: wx, Y: piv[1] + own + G.up + 16, Z: wz, name: T.name, look: T.look, ...talkOf(l), shown: () => !fig.left, r: 40 } : null;
    figs.push(Object.assign(fig, { alive: true, p: piv, yaw: rot, l, mem, build: (m, tk, _l, E) => {
      const Q2 = folkOn(l.npc, l, tk); if (!Q2) return;
      const was = mem.at || [wx, wz];
      const Lf = folkLife(l.npc, Q2, G, condOf(mem, { time: E.time, wind: E.wind, dist: Math.hypot(E.ex - was[0], E.ez - was[1]), tk }), mem);
      const tx = g0x + Lf.x - ax0, tz = half + 2.5 + Lf.z, TX = piv[0] + tx * cr + tz * sr, TZ = piv[2] - tx * sr + tz * cr;
      // кто стоит на земле — стоит на своей земле (вещь рядом могла встать выше по склону); кто на вещи (лодка, лестница) — по вещи
      const P = easeTo(mem, [tx, Lf.up ? Lf.up : groundY(TX + CX, TZ / ZS + CY) - piv[1], tz], tk), o = Lf.o;
      const X = piv[0] + P[0] * cr + P[2] * sr, Z = piv[2] - P[0] * sr + P[2] * cr;
      if (mem.go) { o.dir = mem.go; o.sit = 0; if (o.len !== 'long') o.act = 'march'; }             // ещё идёт к новому месту
      if (Lf.speed !== 1 || mem.work) o.ph = (o.ph || 0) + workPhase(mem, Lf.speed, tk);
      let d = Math.atan2(E.ex - X, E.ez - Z) - (rot + folkYaw(o)); d = Math.atan2(Math.sin(d), Math.cos(d));
      o.look = turnTo(mem, 'head', Lf.look ? clamp(d, -1, 1) : 0, tk);
      m.push().move(P[0], P[1], P[2]).rotY(folkYaw(o)); buildFolk(m, o, tk); m.pop();
      mem.at = [X, Z]; blk.x = X + CX; blk.y = Z / ZS + CY; if (tg) { tg.X = X; tg.Z = Z; tg.Y = piv[1] + P[1] + 16; }
    } }));
    hidden.add(c); c.X += mx; c.Z += my * ZS;
    blockers.push(blk);
    if (tg) targets.push(tg);
    if (l.id === whoId) who = [wx, wz];
  }
  // ── сгоревшее целым (eatghost.js) ── жители, что съехали, — на своих местах, застывшие; дощечки и мелочь поля, чьих рисунков в листе сцены уже нет, — со своего листа; постройки колец, сгоревшие дотла, — заново из плана
  if (log) log.parts.push(function* () {
    // рост постройки — какой вышел бы среди целых соседей: растёт, пока не упрётся (выше)
    const feet0 = rowsNow.flatMap(({ row: r, l }) => (r && inBox(l.x + l.w / 2 + r[3][0], l.y + l.h + r[3][1]) ? r[4].filter(f => f.length >= 4).map(f => { const k = r[2], x = l.x + l.w / 2 + r[3][0], y = l.y + l.h + r[3][1]; return { x0: x + f[0] * k, x1: x + f[1] * k, y0: y + f[2] * k / ZS, y1: y + f[3] * k / ZS }; }) : []));
    for (const [c, want, boxOf] of log.grown) {
      let k = want; const hit = f => feet0.some(o => f.x0 < o.x1 && o.x0 < f.x1 && f.y0 < o.y1 && o.y0 < f.y1); while (k > 1.5 && hit(boxOf(k))) k = Math.max(1.5, k * 0.9); if (k > 1) feet0.push(boxOf(k)); if (!c.was) continue;
      const [q, plans, volD, ring] = c.was, pl = { ...q, scale: k, depth: q.depth / q.scale * k, Y: c.Y + c.dy * k }, lamps = []; yield { id: c.thing.id || c.thing.name, X: c.X, Z: c.Z, R: c.w * k / 2, lamps, make: put => {
        const vol = volD ? archVolume(AD, AS, c, pl, plans) : null; put.solid(vol || extrude(AD, AS, c, pl), atlasTex, { own: !!vol, ring: vol ? ring : 0, redMass: redMass(AD, AS, c).mass });
        litOf(c, { k, rot: pl.rot, X: c.X, Y: c.Y, Z: c.Z - pl.depth / 2, half: pl.depth / 2, ax0: c.wx0 + c.w / 2, vol: vol ? { vol, place: pl, D: volD } : null }, AD, AS, lamps);
      } };
    }
    const key = T => T.kind + ':' + T.ax + ':' + T.gy + ':' + T.name, have = new Set(all.map(key)), { near: N, far } = log, Nk = new Set(N.map(key)); log.near = log.far = null; yield;
    const then = [...N, ...far.filter(T => !Nk.has(key(T)) && (ofTown(T) || T.big >= (T.kind === 'место' ? 900 : 1500)))].filter(T => !T.flat && !T.tree && !isForm(T)), lost = [], gone = l => hot && locBurns(l) && burnNow() > bAt(l) - BURN.LEAVE && !figs.some(f => f.l === l && f.leave !== undefined && !f.left);
    const door = [WHL.x + WHL.w / 2, WHL.y + WHL.h], fire = [SCENES.fire.cx, SCENES.fire.cy];
    for (const T of then) {
      const l = T.loc; if (T.kind === 'место' && l && l.npc) {
        const F = FIGURES[l.npc]; if (l.npc === 'jester' || (F && F.rises) || !gone(l)) continue;
        if (!F) { if (!then.some(q => q.of === T.id)) lost.push(T); continue; }
        const g0 = F.at(l), sh = SHIFT[T.id] || [0, 0], gx = g0[0] + sh[0], gy = g0[1] + sh[1], p = at(gx, gy), fl = F.light; yield { id: l.id, X: p[0], Z: p[2], R: 20, lamps: fl ? [{ X: p[0] + fl.x, Y: p[1] + fl.y, Z: p[2] + fl.z, r: fl.r, k: fl.k, warm: true, breath: 0.2, ph: 0.3, flicker: 0.12 }] : [], make: put => { const m = new Mesh(); m.push().move(p[0], p[1], p[2]).rotY(F.yaw); F.build(m, GH.TICK, l); m.pop(); if (F.thing && !log.stood.has('при ' + l.id)) place(gx, gy, q => F.thing(q, l, tickNow()), 1, m); put.form(m); } };
      } else if (T.kind === 'вещь жителя' ? !FIGURES[l.npc] && !FORM_IDS.has(formKeyOf(l)) && gone(l) : !have.has(key(T))) {
        if (T.kind !== 'место' && T.kind !== 'вещь жителя' && (log.glades.some(q => T.ax > q.x0 && T.ax < q.x1 && T.gy > q.y0 && T.gy < q.y1) || T.kind === 'квартал' || T.kind === 'мост' || (T.kind === 'линия неба' && SKY_FORM.test(T.name)))) continue;
        lost.push(T);
      }
    }
    const glow = []; if (lost.length) yield { id: 'рисунки', X: 0, Z: 0, R: 1e8, lamps: glow, make: function* (put) {
      const Q = yield* sheetOf(lost, W.setCtx, n => blank(n, n)), tex = put.sheet(Q.canvas, Q.size), rows = [], folk = new Mesh(); Q.canvas.width = Q.canvas.height = 0; yield;
      for (const [i, c] of Q.cards.entries()) {
        const T = c.thing, l = T.loc, x = c.wx0 + c.w / 2, dy = T.gy - (c.wy0 + c.h), lift = groundY(x, T.gy); if (i % 6 === 5) yield;
        const shine = (t, q = c) => litOf(q, { k: 1, ...t }, Q.data, Q.size, glow);
        if (T.kind === 'место' && !l.npc) {                  // дощечка: стоит, как стояла бы (выше) — со сдвигом и по самому низкому углу следа
          const sh = SHIFT[T.id] || [0, 0], X = x + sh[0], y = T.gy + sh[1], depth = SLAB[T.id] ?? clamp(Math.min(c.w, c.h) * 0.32, 2, 26), rot = faceOf(X, y), cr = Math.cos(rot), sr = Math.sin(rot), g = (a, b) => groundY(X + a * cr + b * sr, y + (b * cr - a * sr) / ZS), w = c.w * 0.42, Y = sh[0] || sh[1] ? Math.min(g(0, 0), g(-w, 0), g(w, 0), g(-w, -depth), g(w, -depth)) : lift, Z = (y - CY) * ZS;
          put.solid(extrude(Q.data, Q.size, c, { X: X - CX, Y: Y + dy, Z, depth, scale: 1, rot }), tex, { redMass: redMass(Q.data, Q.size, c).mass }); shine({ rot, X: X - CX, Y, Z: Z - depth / 2, half: depth / 2, ax0: x }); continue; }
        if (T.kind !== 'место' && T.kind !== 'вещь жителя') { shine({ rot: 0, X: x - CX, Y: lift, Z: (T.gy - CY) * ZS, half: 0, ax0: x }, { ...c, X: x - CX }); rows.push(x - CX, lift, (T.gy - CY) * ZS, c.w, c.h, dy, faceOf(x, T.gy), 0, c.u0 / Q.size, c.v0 / Q.size, c.u1 / Q.size, c.v1 / Q.size); continue; }
        // житель общего кроя и вещь, при которой он живёт, — те же места, что у живых (выше)
        const G = folkOn(l.npc, l, GH.TICK); if (!G) continue; const go = FOLK_GO[l.npc] || [0, 0], g0x = l.x + l.w / 2, g0y = l.y + l.h, o2 = outOf(g0x + go[0], g0y + go[1]), gy = o2[1], mx = o2[0] - g0x, rot = faceOf(o2[0], gy), cr = Math.cos(rot), sr = Math.sin(rot), prop = T.kind !== 'место'; let piv = at(o2[0], gy), half = 0, ax0 = g0x;
        if (prop) { const depth = clamp(Math.min(c.w, c.h) * 0.3, 1.5, 12), Y = groundY(x + mx, gy), Z = (T.gy + gy - g0y - CY) * ZS; put.solid(extrude(Q.data, Q.size, c, { X: x + mx - CX, Y: Y + dy, Z, depth, scale: 1, rot }), tex, {}); half = depth / 2; ax0 = x; piv = [x + mx - CX, Y, Z - half]; }
        const who = prop ? then.find(q => q.kind === 'место' && q.id === T.of) : T; if (who && (who === T || who.light)) shine({ rot, X: piv[0], Y: piv[1], Z: piv[2], half, ax0 }, who === T ? { ...c, X: x - CX } : { thing: who });      // фонарь его — при нём
        const lx = g0x + G.x - ax0, lz = half + 2.5, wx = piv[0] + lx * cr + lz * sr, wz = piv[2] - lx * sr + lz * cr; folk.push().move(wx, piv[1] + (G.up ? G.up : groundY(wx + CX, wz / ZS + CY) - piv[1]), wz).rotY(rot + folkYaw(G.o)); buildFolk(folk, G.o, GH.TICK); folk.pop();
      }
      if (rows.length) put.cards(new Float32Array(rows), rows.length / 12, tex); put.form(folk);
    } };
  });
  // вещь жителя без фигуры в кадр сама не идёт: либо встала рисунком в толщину (выше), либо у жителя своя форма
  for (const c of cards) if (c.thing.kind === 'вещь жителя') { c.volOnly = true; hidden.add(c); }

  // ── свет ── (свет карточки — по её оттиску в листе: перепечатали лист по часу — свет считается заново, sheetStep)
  // в развалинах огонь один: у края городка тёплое карточек (табличка с девятью огнями на южной тропе) не светит
  const dark = T => F0 >= 0 && ruinDark(T, W.D.TOWN);
  // litOf — чем светит рисунок c с листа AD, стоящий по привязке t; lights — куда положить. Ею же загораются окна сгоревшего, что видно целым (eatghost.js)
  const litOf = (c, t, AD, AS, lights) => {
    const T = c.thing, cr = Math.cos(t.rot), sr = Math.sin(t.rot);
    // точка вещи в мире: x — по карте игры, up — над землёй (в мерах рисунка), f — перед лицом
    const pt = (x, up, f) => { const lx = (x - t.ax0) * t.k, z = t.half + f; return [t.X + lx * cr + z * sr, t.Y + up * t.k, t.Z - lx * sr + z * cr]; };
    // тёплое — только свеча: киноварный свет (огонь мачты, буква вывески) тёплой точкой не ставится — красное горит на самой форме
    if (T.light && !(T.id === 'campfire' && live) && T.id !== 'train') {                     // свет поезда — в будке (выше)
      const warm = T.light.color && T.light.color[0] > 180 && T.light.color[1] > 100 && T.light.color[2] < 120, p = pt(T.light.x, Math.max(3, T.gy - T.light.y), T.id === 'office' ? 4 : 1);
      lights.push({ X: p[0], Y: p[1], Z: p[2], r: T.light.r * 2.1 * Math.sqrt(t.k), k: warm ? 1 : 0.45, warm, breath: T.light.breath || 0, ph: T.light.ph || 0, flicker: T.light.flicker || 0 });
      return;
    }
    if (T.light || c.model || T.kind === 'вещь жителя') return;
    // тёплое в рисунке светит: жаровня, огонь, окно — свет на землю и на соседние вещи («свет как вещество»);
    // золото иконы и кинцуги — краска, не огонь: не светит (atlas.js warmLightPx)
    let n = 0, sx = 0, sy = 0, bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
    for (let y = c.v0; y < c.v1; y++) for (let x = c.u0; x < c.u1; x++) {
      const kk = (y * AS + x) * 4;
      if (warmLightPx(AD[kk], AD[kk + 1], AD[kk + 2], AD[kk + 3])) { n++; sx += x - c.u0; sy += y - c.v0; bx0 = Math.min(bx0, x - c.u0); by0 = Math.min(by0, y - c.v0); bx1 = Math.max(bx1, x - c.u0 + 1); by1 = Math.max(by1, y - c.v0 + 1); }
    }
    if (n < 6) return;
    // у постройки объёмом лицо не на линии земли (стена с окнами бывает глубже цоколя): свет — у своей стены, а не в воздухе перед ней
    // Окно бывает написано на рельефе перед стеной: тогда свет — перед самой передней гранью над окном (faceZAt), не в толще.
    // Окно с тюльпаном светит из-за него, от стекла: горшок ближе к смотрящему — тёмный силуэт на тёплом, а не тёплая точка поверх цветка
    const wd = t.vol ? windowDepth(t.vol.vol, c, t.vol.place, t.vol.D, { x0: bx0, y0: by0, x1: bx1, y1: by1 }) : null;
    const fz = wd ? faceZAt(t.vol.vol, c, t.vol.place, t.vol.D, sx / n + 0.5, sy / n + 0.5) : null;
    const lz = tulip && tulip.card === c && wd ? wd.back * t.k + 0.3 : (wd ? Math.max(wd.wall, fz ?? -1e9) * t.k : 0) + 2;
    const p = pt(c.wx0 + sx / n, T.gy - (c.wy0 + sy / n), lz);
    // своей стене окно тюльпана светит оттуда же, откуда прочие окна, — перед стеной: от стекла огонь стоял бы за гранью,
    // а грань, за которой огонь, в ночи (render.js pointLightsS). Формам, земле и тёплой точке — от стекла (S — только постройке)
    const sP = tulip && tulip.card === c && wd ? pt(c.wx0 + sx / n, T.gy - (c.wy0 + sy / n), wd.wall * t.k + 2) : null;
    lights.push({ X: p[0], Y: p[1], Z: p[2], S: sP, r: (46 + 7 * Math.sqrt(n)) * Math.sqrt(t.k), k: Math.min(1, 0.35 + n / 60), warm: true, breath: 0.2, ph: (c.X * 0.013) % 1, flicker: 0.05 });
  };
  const lightOf = c => {
    if (dark(c.thing) || c.gone || c.lamped) return;                                       // lamped — у формы свой огонь, на своём месте: огонь рисунка висел бы рядом с ним (газовый фонарь)
    litOf(c, c.tf || { k: 1, rot: 0, X: c.X, Y: c.Y, Z: c.Z, half: 0, ax0: c.wx0 + c.w / 2 }, AD, AS, lights);
  };
  // у света карточки — её метка (перепечатали — прежний свет уходит, встаёт новый) и память по оттиску: у постройки листа
  // по часу оттисков два-три, свет каждого считается один раз (стена и стекло окна ищутся по граням объёма — миллисекунды)
  const lightCard = c => {
    const key = c.sheet ? printKey(AD, AS, c) : null, got = key !== null ? c.sheet.lit.get(key) : null;
    if (got) { lights.push(...got); return; }
    const n0 = lights.length; lightOf(c);
    for (let i = n0; i < lights.length; i++) { lights[i].card = c; if (c.fire) lights[i].burn = c.fire.b; if (c.who) lights[i].who = c.who; }        // занялось — своих огней у места больше нет
    if (key !== null) c.sheet.lit.set(key, lights.slice(n0));
  };
  for (const c of cards) lightCard(c);
  // днём лампы тела и лампы живого слоя (лампады Софии) гаснут (proto3d/sheet.js): ячейка и её мипы — в текстуру, свет —
  // по погашенному оттиску
  if (!lampLit(hourOf(ph0))) for (const c of sheetCards) if (hasLamps(c)) sheetPut(c, printCard(actx, c, ph0, W.setCtx, false), AD, AS, atlasTex, lightCard);

  // карточки двумя наборами: все — и без тех, что заменены объёмом (у них ширина ноль)
  const list = [...cards, ...extra];
  cardsAll = new Float32Array(list.length * 12); cardsVol = new Float32Array(list.length * 12);
  list.forEach((c, i) => {
    const r = row(c), zero = r.slice(); zero[3] = 0; zero[4] = 0;
    cardsAll.set(c.volOnly || c.gone ? zero : r, i * 12);
    cardsVol.set(hidden.has(c) ? zero : r, i * 12);
  });
  R.setCards(S.vol ? cardsVol : cardsAll, list.length, atlasTex);
  flatCards = list.filter(c => !hidden.has(c) && !c.volOnly && !c.gone);                            // что ещё стоит плоским рисунком — для описи (__p3.flats)

  // кольцо огня: костры края — тёплыми точками на горизонте; тёплый свет мест — тоже точкой издалека.
  // Лампа тела постройки и лампа живого слоя (proto3d/sheet.js hasLamps) днём точкой не светит и тогда, когда её дальнюю
  // карточку ещё не перепечатали; погасшая (её свет ещё угасает, off) — тоже
  // вблизи кольцо горит стеной языков (rimfire.js): там, где они уже стоят, точек нет
  // что огонь обходит: костёр, бревно, W и прочее, что остаётся в городке (у ям, русла и озера — своя вода и глина)
  palStay = [[HEART.x, HEART.y, 16], ...W.locations.filter(l => Number.isFinite(l.x) && l.x > FARBOX.x0 && l.x < FARBOX.x1 && l.y > FARBOX.y0 && l.y < FARBOX.y1 && !locBurns(l) && l.id !== 'campfire').map(l => [l.x + l.w / 2, l.y + l.h, l.archDraw ? Math.min(160, l.w * 1.2) : Math.min(60, Math.max(10, l.w * 0.6))])]; if (!HST.gone) palStay.push([WHL.x + WHL.w / 2, WHL.y + WHL.h - 30, 62]); palAt = null;   // дом, пока цел, — тоже: внутри пламени не бывает
  rimSet(...FROM);                                        // языки огня у кромки: густо — вокруг идущего
  // огни на горизонте (beacons.js): у главных построек своего и соседнего кольца — там же, где у них огонь в рисунке (место — по самому объёму: он крупнее рисунка и повёрнут); у радиовышки городка — отовсюду, кроме него самого
  NOTED.scene(FROM);                                                                       // записки городка — в осях этой сцены (scrapgame.js)
  if (GAME || POST_Q) POSTAL.warm(ringSeen(FROM[0], FROM[1]));                                                       // почте этого кольца — собрать тяжёлое сейчас, а не в кадре
  beacons = []; { const ring = ringSeen(FROM[0], FROM[1]), town = loc('radio'); const own = firesFrom(ring, FROM, W.grandThings()), mail = postWrites(ring).filter(T => T.loc.archLight && !own.includes(T)); for (const T of [...own, ...mail]) { const q = archAt.find(a => a.id === T.loc.id), l = T.loc; if (!q) continue; const p = lampOf(q.card, l), f = beaconAt(q, p, p.open ? null : faceZAt(q.vol, q.card, q.place, q.volD, p.u, p.v), p.open ? girthAt(q.vol, q.card, q.place, q.volD, p.u, p.v, q.volD / 2) : 0); beacons.push({ id: l.id, b: burnAt(l.archX, l.archGy), mail: own.includes(T) ? 0 : LETTERS.find(L => L.place === l.name).n, row: beaconRow(f.at, 5 * q.k, beaconInk(l.archLight), f.out, false, l.archX) }); }
    if (ring >= 1 && ring <= RINGS && town && RADIO_K) { const x = town.x + town.w / 2 + RADIO_AT[0], y = town.y + town.h + RADIO_AT[1], q = at(x, y); beacons.push({ b: burnAt(x, y), row: beaconRow([q[0], q[1] + (RADIO.H + 2) * RADIO_K, q[2] + RADIO.Z * RADIO_K], 3 * RADIO_K, 0.8, 4 * RADIO_K, true) }); } }
  const warmPoints = hour => {
    const pts = [];
    for (const f of W.fireSites) if (!(rimOn && rimCovers(f.x, f.y))) pts.push(f.x - CX, W.heightAt(f.x, f.y) + 9, (f.y - CY) * ZS, 24);
    for (const L of lights) if (L.warm && !L.fire && !L.heart && !L.off && !(L.burn !== undefined && burnNow() > L.burn) && !(L.who && (L.who.left || (L.who === solFig && solRise() > 0))) && !(L.card && hasLamps(L.card) && !lampLit(hour)) && !(L.own && (L.own === 'none' || !lampLit(hour)))) pts.push(L.X, L.Y, L.Z, 5);
    R.setPoints(new Float32Array(pts)); setBeacons(hour);
  };
  warmPoints(hourOf(ph0));
  sheet = { ctx: actx, AD, AS, tex: atlasTex, cards: sheetCards, hour: hourOf(ph0), light: lightCard, points: warmPoints, printed: 0, ms: 0, t: S.t };

  // где встать: у жителя — напротив лица, чуть сбоку; если там стена или между нами что-то стоит — обходим кругом
  let st = SC.start && { ...SC.start, x: FROM[0] - CX, y: FROM[1] - CY };
  if (SC.wake && HST.gone) st = { ...st, ...ruinWake(CX + st.x, CY + st.y) };                 // проснулся в развалинах: вместо восточной стены — ночь и далёкий костёр
  if (!SCENES[key] && !SC.xy) {                           // «точка» — встать ровно в неё, места не искать
    const fx = who ? who[0] : SC.face ? SC.face[0] : 0, fy = who ? who[1] / ZS : SC.face ? SC.face[1] : 0, a0 = Math.atan2(st.x - fx, (st.y - fy) * ZS);   // к кому или к чьему лицу пришли
    const hf = groundY(CX + fx, CY + fy) + 3;                                           // ноги того, к кому пришли
    const clear = (x, y) => {
      const he = groundY(CX + x, CY + y) + EYE;
      for (let k = 1; k <= 8; k++) {
        const px = CX + fx + (x - fx) * k / 9, py = CY + fy + (y - fy) * k / 9;
        if (k > 1 && blockedAt(px, py, 2)) return false;
        if (groundY(px, py) > hf + (he - hf) * k / 9 - 0.5) return false;               // гребень дюны закрывает ноги
      }
      return !blockedAt(CX + x, CY + y);
    };
    const d0 = Math.hypot(st.x - fx, (st.y - fy) * ZS);
    search: for (const d of SC.at ? [d0, d0 * 1.25, d0 * 0.8, d0 * 1.6, d0 * 2] : [84, 110, 64, 140, 180]) for (const da of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const x = fx + Math.sin(a0 + da) * d, y = fy + Math.cos(a0 + da) * d / ZS;
      if (clear(x, y)) { st = { x, y, yaw: Math.atan2(x - fx, -(y - fy) * ZS) * 180 / Math.PI, pitch: st.pitch }; break search; }
    }
  }
  S.x = first ? qn('x', CX + st.x) : CX + st.x; S.y = first ? qn('y', CY + st.y) : CY + st.y;
  if (!(SC.xy && !first)) { S.yaw = (first ? qn('yaw', st.yaw) : st.yaw) * Math.PI / 180; S.pitch = (first ? qn('pitch', st.pitch) : st.pitch) * Math.PI / 180; }   // в «точке» взгляд остаётся, как был
  // дом: проснулся — сидишь на краю своей кровати, ботинки у порога, дверь прикрыта; веки и сборка кадра — пока не открыл глаза
  S.seated = false; S.wake = null;
  if (SC.wake && HST.at) {
    HST.door = HST.want = first ? clamp(qn('door', 0), 0, 1) : 0; HST.boots = true; HST.shod = false; HST.mem = {};
    HST.spill = ['sand', 'wet', 'moss'].includes(Q.get('spill')) ? Q.get('spill') : edgeMem.spill;   // упал за краем — ботинки принесли песок (?spill= — для снимков)
    S.seated = !(first && (Q.get('x') !== null || Q.get('y') !== null));
    if (S.seated && TK === null && qn('wake', 1) !== 0) { if (S.held) S.wakeDue = true; else S.wake = wakeNow(); }
  }
  S.vx = 0; S.vz = 0; S.camY = footY(S.x, S.y) + (S.seated ? EYE_SIT : EYE);
  if (first) {
    const ph = qn('phase', PHASES[SC.phase][0]), pi0 = PHASES.findIndex(p => Math.abs(p[0] - ph) < 1e-6);
    S.phase = ph; S.phaseI = pi0 >= 0 ? pi0 : 0;
  }
  S.wHead = 0;
  if (FALL_Q !== null && first) {
    edgeStep(edgeSt, { x: S.x, y: S.y, t: tickNow(), dt: 0, now: 0, force: EDGE_Q }); const page = FALL_AS === PAGE || (!FALL_AS && edgeSt.depth >= 0 && MGAME.kind()); let log = null;
    if (page) { MGAME.enter(S.x, S.y, outwardAt(S.x, S.y)); for (let i = 0; i < 90; i++) MGAME.step({ dt: 0.1, going: false, depth: Math.max(0.1, edgeSt.depth), w: null }); MGAME.end(); log = { n: 24, skip: '000000000011100111011111', far: 0.97, met: 'ho' }; }      // тетрадь: лист вокруг дорисован, карандаш встал
    S.fall = { t: FALL_Q, elem: page ? PAGE : FALL_AS || edgeSt.elem, log, tk: TK !== null ? TK : 600, level: 100, sound: true, done: false };
  }
  if (RIDE_Q !== null && first) RIDE.still(targets.filter(T => T.act).sort((a, b) => Math.hypot(a.X - S.x + CX, a.Z - (S.y - CY) * ZS) - Math.hypot(b.X - S.x + CX, b.Z - (S.y - CY) * ZS))[0], RIDE_Q);
  $('p3load').hidden = true;
  caption();
  window.__p3 = { flats: () => flatCards.map(c => ({ kind: c.thing.kind, id: c.thing.id || '', name: c.thing.name || '', x: Math.round(c.thing.ax ?? c.wx0 + c.w / 2), y: Math.round(c.thing.gy), w: Math.round(c.w), h: Math.round(c.h) })), ride: () => RIDE.info(), sky: () => ({ air: lastF && lastF.air, event: lastF && lastF.event, mem: SKYG.WX.skyMem, now: SKYG.WX.skyNow, game: SKYG }), S, wind: W.wind, took: Math.round(performance.now() - tookAt), counts: [near.length, mid.length, grand.length], cards: list.length, failed: atlas.failed, things: all.length, archVols, atlasSize: AS, tris, ready: false, blockers, targets, center: [CX, CY], figs: figs.length, trees, scene: S.scene, who,
    house: HST, own: () => figs.filter(f => f.own).map(f => [f.own, !!(R.models.get(f.own) || {}).on]),
    life: () => [...figs.filter(f => f.mem && f.mem.key).map(f => [f.l.id, f.mem.key]), ...(live && live.w ? [['jester_home', live.mem.key]] : [])], w: () => live && live.sim.jug,
    zone: () => ({ ring: curZone.ring, side: curZone.side }), seam: () => seam && { kind: seam.kind, stage: seam.stage, k: seam.k, t: seam.t },
    trip: TRIP, meal: MEAL,                                // спорынья: ход и хлеб — снимкам и стендам
    burn: () => ({ hot: [...hotBuf], pyres, front: burnNow(), at: F0, next: burnNext, t: burnMem.t, cells: burnMem.cells.size, trips: burnMem.trips, out: burnMem.out, kept: [...burnMem.kept], gone: HST.gone, burning: [...['burning', 'burningRed', 'rising'].map(k => (R.models.get(k) || { n: 0 }).n / 3)] }), groundAt: (x, y) => groundY(x, y), wallsMissed: () => [...archAt, ...formWalls].flatMap(q => { const P = wallSpots.get(q.id + ':' + q.k.toFixed(3)) || []; return inkOfArch(loc(q.id)).map((s, i) => [s, i]).filter(([s]) => !s.body && !P.some(p => p.spec === s)).map(([s, i]) => q.id + '/' + i + ' ' + (s.says ? s.says[0] : 'рисунок')); }), walls: () => walls.map(w => ({ id: w.q.id, key: w.key, on: w.on, k: w.k, P: w.P.map(p => { const S0 = WALL_SIDES[p.side], u = p.u + p.w / 2, v = p.v + p.h / 2, a = fromWall(w.q, ...S0.back(u, v, wallAt(p, u, v))), b = fromWall(w.q, ...S0.back(u, v, wallAt(p, u, v) + 10)); return { side: p.side, x: a[0] + CX, y: a[2] / ZS + CY, z: a[1], nx: (b[0] - a[0]) / 10, ny: (b[2] - a[2]) / 10, w: p.w, h: p.h, k: p.k, lum: p.lum, cos: p.cos, n: w.P.indexOf(p), says: p.spec.says ? p.spec.says[0] : '' }; }) })), arch: () => [...archAt, ...formWalls].map(({ vol, spot, ...q }) => q), archReach: (id, a, b) => { const q = archAt.find(t => t.id === id); return q && reachOfWall(q, a, b); }, hand: () => ({ ...hand, due: handDue(), seen: burnMem.hand, see: fireAhead(burnNow()), hot: hotNow.map((q, i) => q && [Math.round(q.X + CX), Math.round(q.Z / ZS + CY), +hotBuf[i * 4 + 3].toFixed(2)]) }), sol: () => solFig && { rise: solRise(), grow: solUp(), foot: solFoot(solUp()), rot: solFig.mem.rot, key: solFig.mem.key }, ruin: () => HST.gone, wholes: () => wholes.map(q => ({ id: q.id, k: +q.k.toFixed(2) })), figIds: () => figs.map(f => f.l && f.l.id), foot: footY, floors, solid: (x, y, cur) => W.isBlocked(x - 6, y - 23, solidLocs, cur), blocked: (x, y) => blockedAt(x, y, 4),
    edge: () => ({ ...edgeSt, level: rot.level, still: rot.still, fall: S.fall && { ...S.fall }, w: edgeWOut && { ...edgeWOut }, rim: rimOn, mem: { ...edgeMem } }), margin: () => MGAME.info(), talk: () => talk && { i: talk.i, lines: [...talk.lines], opts: (talk.opts || []).map(o => o.label), done: talk.done },
    sun2: () => sun2Age(), pot: () => ({ still: potStill, reveal: [...potReveal] }), tulip: () => tulip && { p: tulip.p, ww: tulip.ww, plane: S.t - planeT, st: planeSt } };   // для проверок снаружи (shot.mjs и ходовые)
  // лист по часу: на какой час напечатан, сколько построек от часа зависит, сколько ещё ждут, сколько перепечатано, самый долгий кадр перепечатки, мс
  window.__p3.sheet = () => sheet && { hour: sheet.hour, cards: sheet.cards.length, lamps: sheet.cards.filter(hasLamps).length, stale: sheet.cards.filter(c => !fresh(c, sheet.hour)).length, printed: sheet.printed, ms: Math.round(sheet.ms * 10) / 10 };
  window.__p3.sway = swayNow; window.__p3.heard = () => ({ ...HEAR, bursts: HEAR.bursts.length, ear: EARS ? EARS.n : null, todo: EARS ? EARS.parts.length : 0, raw: { ...HO } }); window.__p3.rest = restInfo; window.__p3.cracks = () => cracks.map(q => ({ age: S.t - q.t, big: q.big }));
  lineStep(S.x, S.y); curZone = zoneOf(S.x, S.y);                            // зона — по ногам: середина сцены округлена, у самой границы она бывает по ту сторону
  // показуха: подделки — цели сцены, чьё место мира держит шов (src/world/potemkin.js seamOf, как у прежней игры: таблички колец
  // с полем potemkin, постройки эпох, пять мест городка — всего 55; Г3, прогоны 21.12: объём знал только пять городских).
  // Строка шва читается живой (правка в редакторе — сразу в мире): здесь — место, слова — при осмотре.
  // R — круг проявления в кадре (шейдер, uReveal.y): мера подделки на глаз (size; у фигуры — r) ×1,6, от 24 до 100 ед. Шов
  // проступает на самой подделке: у таблички колец (7–22 ед.) круг в 100 ед. серил и редил соседнее бюро и землю; большая
  // постройка городка (театр — 125) — прежние 100 (круг правок 22.12, находка проверки)
  potFakes = [];
  for (const t of targets) {
    if (!t.id || t.room || t.ruin || potFakes.some(f => f.id === t.id)) continue;           // у развалины шва нет: прятать ей больше нечего
    const l = loc(t.id); if (!l || !seamOf(l)) continue;
    potFakes.push({ id: t.id, X: t.X, Z: t.Z, R: Math.min(100, Math.max(24, 1.6 * (t.size || t.r || 100))), tender: isTender(l), loc: l, target: t, words: t.id === 'st_239' });      // words — очередь кукол зовёт встать и смотреть: её шов — в словах осмотра, а не решетом по куклам
  }
  potReveal.clear(); potSeen.clear(); potT = null; if (!quietSwap()) { potStill = 0; restNew(first ? REST_Q : 0); }      // мир тихо пересобрали под стоящим — он всё ещё стоит и смотрит туда же
  if (!quietSwap()) lookStill = first ? REST_Q : 0;
  SHOW.seamOnPoster(potFakes);                            // шов театра — на афише у дорожки: на представление смотрят не отрываясь
  // спуск — дело у места (канон: «спуск — пасхалка, не кнопка»): у заклеенного входа метро — «под ленту»
  for (const T of targets) if (DOWN[T.id]) Object.assign(T, { use: 'down' }, DOWN[T.id]);
  // дверь в подземку (cartways.js): своя точка взгляда у порога; осмотр — оборот постройки, если он есть (там и сказано про шахту, лифт, лестницу)
  for (const d of Object.values(DOORS)) { if (d.after && !burntId(d.after)) continue; const x = d.at[0] - CX, z = (d.at[1] - CY) * ZS; if (d.at[0] < FARBOX.x0 || d.at[0] > FARBOX.x1 || d.at[1] < FARBOX.y0 || d.at[1] > FARBOX.y1) continue; const l = loc(d.station), bk = l && /_(flip|around)$/.test(l.useAction || '') ? useTexts[l.useAction] : null;
    targets.push({ id: 'way:' + d.station, station: d.station, door: d, X: x, Y: groundY(...d.at) + (d.h ?? 16), Z: z, name: bk ? (/_flip$/.test(l.useAction) ? nameOf(l) : bk.title) : '', look: bk ? bk.text : '', r: 30, size: 24, get use() { return reach(this, DOOR_REACH) ? 'cart' : null; }, useLabel: '✦ использовать' }); }
  // дела у мест (deeds.js): у места своё дело — сцена канона дословно; у жителя с разговором F — дело,
  // разговор — дочитав осмотр (у прежней игры подсказка F тоже зовёт дело раньше разговора)
  for (const T of targets) {
    if (!T.id || T.room || T.ruin || (T.use && T.use !== 'talk')) continue;                 // у развалины дела нет: делать его больше не с кем и не с чем
    const ud = Object.getOwnPropertyDescriptor(T, 'use'); if (ud && ud.get) continue;
    const l = loc(T.id), d = DEEDS.deedOf(l), who = RUIN_NO_DEED.get(T.id), fig = who && figs.find(f => f.l && f.l.id === who), gone = () => !!who && hot && (!fig || !!fig.left); if (!d) continue;                       // gone — дело было с тем, кто съехал
    // дело — с руки (у прежней игры F достаёт на 60 точек и подводит к вещи); спуск, чьей изнанки ещё нет, — сцена один раз
    const R0 = Math.max(DEED_REACH, (T.r || 30) + 30), down = CELLARS[T.id];                    // down — под этим местом подземка: первое дело — сцена, второе — вниз
    T.deed = d.key;
    if (l.paper || T.id === 'campfire') Object.defineProperty(T, 'look', { get: () => l.look, configurable: true, enumerable: true });                 // бумага и огонь помнят дело: число оторванных, угол корешка в пепле (clauses.js)
    Object.defineProperty(T, 'use', { get: () => (gone() || (T.id === 'theater' && THEATER.sat()) || (d.once && !down && seenScenes.has(T.id)) ? null : reach(T, R0) ? (down && seenScenes.has(T.id) ? 'board' : 'scene') : null), configurable: true, enumerable: true });
    Object.defineProperty(T, 'useLabel', { get: () => DEEDS.labelOf(l), configurable: true, enumerable: true });
  }
  // от вещи ничего не осталось — нет и её подписи: на пустом пепле читать нечего
  for (const T of targets) if (T.card && T.card.gone) T.shown = () => false;
  for (const T of targets) { const q = !T.ruin && tenants.get(T.id); if (!q) continue; const d = Object.getOwnPropertyDescriptor(T, 'look'), say = d.get ? d.get.bind(T) : () => d.value; Object.defineProperty(T, 'look', { configurable: true, enumerable: true, get: () => (q.left ? String(say()).replace(q.say, '') : say()) }); }   // жилец съехал — в осмотре о нём ни слова
  for (const f of figs) if (f.leave !== undefined && stayed.has(f.l)) { f.gone = null; f.came = -1e9; }                              // стоял на глазах до пересборки: уйдёт — растает, а не пропадёт
  // место занялось — не до дел и не до разговоров; сгорело — нет и оборота. Человек съехал раньше (поезд, палатка: host) — вещь ещё читается, а говорить и пить чай не с кем
  { const T = targets.find(t => t.id === 'tent' && !t.ruin), l = loc('elder_home'); if (T && l) T.host = figs.find(f => f.l === l) || (movedOut(l) ? { left: true } : null); }
  for (const T of targets) if (T.spot || T.host) { const d = Object.getOwnPropertyDescriptor(T, 'use'), back = T.back, talk = T.talk, sp = T.spot, who = T.host, lit = () => !!sp && sp.lit(), left = () => !!who && !!who.left;
    Object.defineProperties(T, { use: { configurable: true, enumerable: true, get: () => (lit() || left() || !d ? null : d.get ? d.get.call(T) : d.value) }, back: { configurable: true, enumerable: true, get: () => (sp && sp.fallen() ? null : back) }, talk: { configurable: true, enumerable: true, get: () => (lit() || left() ? null : talk) } }); }
  // пифос: ночью шепнул «...я мягче, чем числюсь...» — у него «☾ лечь»; лёжа — «☾ уснуть» (канон: вход — пасхалка, не кнопка)
  { const pt = targets.find(T => T.id === 'pithos'); if (pt) { Object.defineProperty(pt, 'use', { get: () => (pocket.mossHeard ? (S.lying ? 'sleep' : 'lie') : null), configurable: true }); Object.defineProperty(pt, 'useLabel', { get: () => (S.lying ? '☾ уснуть' : '☾ лечь'), configurable: true }); } }
  S.lying = null; mossLinger = 0;
  // сгоревшее целым: список — этой сцене. Мир пересобрался у того, кто уже видит призраков, — ближние встают ещё за изнанкой, не дольше полутора секунд; прочие — по ходу
  GHOST.scene(log && log.parts); window.__p3.ghosts = () => GHOST.info();
  if (GHOST.on) for (const t = performance.now(); !ghostStep(24) && performance.now() - t < 1500;) await nextFrame();
  window.__p3.look = () => ({ key: R.look && R.look.L.key, plain: !!(lastF && lastF.plain), now: lastF && lastF.now });                // чья рисовка печатает — для проверок снаружи
  window.__p3.free = (x, y, r = 3, but = null) => { const own = blockers.filter(b => b.note && b.note === but); if (own.length) blockers = blockers.filter(b => !own.includes(b)); const ok = !blockedAt(x, y, r); if (own.length) blockers = [...blockers, ...own]; return ok; };   // свободна ли земля — для проверок снаружи; but — без упоров этой записки
  window.__p3.noted = id => NOTED.byId.get(id);
  window.__p3.notes = () => NOTED.info();                                                  // записки (scrapgame.js)
  window.__p3.post = () => POSTAL.info();                                                   // письмо в пути (postgame.js)
  window.__p3.aim = () => { focus(); return S.focus ? S.focus.id || S.focus.name || '?' : null; };   // для проверок снаружи: фокус сейчас, без кадра
  window.__p3.frame = () => lastF && { eye: [...lastF.eye], up: [...lastF.up], tick: lastF.tick, gclock: lastF.gclock, glitch: lastF.glitch };   // и глаз последнего кадра («меньше движения»)
  // рисовка этого места — загодя, по программе за кадр, и примерка на прошлом кадре: пока мир за изнанкой (или за заглавной), а не первым кадром после шва
  for (const _ of R.warmLook(lookHere())) await nextFrame();
  if (worldF) R.rehearse({ ...worldF, noiseTex }, lookHere());
  S.busy = false;
}

// ── ИЗНАНКА (under.js — U5 метро, under7.js — U7 холодная жила): сцена-подземелье. Земли, неба и погоды нет; свет — уголёк
// у руки; начало осей — у входа наверху: на карте мира странник там, где спустился (канон) ──
const PLACES = { u5: PLACE_U5, u7: PLACE_U7, u2: PLACE_U2, u4: PLACE_U4, u6: PLACE_U6, u1: PLACE_U1 };
const dutyMesh = new Mesh(), puffMesh = new Mesh(), meterMesh = new Mesh(), winMesh = new Mesh(), cacheMesh = new Mesh(), typistMesh = new Mesh(), bloomMesh = new Mesh(), diggerMesh = new Mesh();
async function loadUnder(key, first = false, from = null) {
  OPIS.close(true); PLAN.close(true);
  POSTAL.away();                                           // спустился — письмо в поле не ждёт
  const P = PLACES[key];
  S.busy = true; S.scene = 'under:' + key; wholes = [];           // вещи развалин остались наверху: внизу им не проступать
  // у хода о двух концах (катакомбы) — начало осей и старт у того входа, каким спустился
  const via = from && from.startsWith('line:') ? stationOf(from.slice(5)) : null;   // сошёл с вагонетки: начало осей — у входа этой станции
  const ent = (via && W.locations.find(l => l.id === via)) || W.locations.find(l => l.id === ((P.entrances && from && P.entrances[from]) || P.entrance)) || W.locations.find(l => l.id === P.entrance), start = (P.starts && from && P.starts[from]) || P.start;
  CX = Math.round(ent.x + ent.w / 2); CY = Math.round(ent.y + ent.h);
  R.reset(); levels = []; beacons = []; beaconsLit = -1; walls = []; archAt = []; targets = []; lights = []; blockers = []; floors = []; solidLocs = []; live = null; figs = []; solFig = null; who = null; S.focus = null; papers.length = 0; closeLook(); lookKept.clear(); tulip = null;
  HST.at = null; HST.heart = null; HST.fill = null; HST.lamps = []; HST.inside = false;
  archVols = 0; cardsAll = null; cardsVol = null; potFakes = []; potReveal.clear(); trees = [0, 0, 0]; sheet = null;
  $('p3name').hidden = true; $('p3bLook').hidden = true; $('p3bUse').hidden = true;
  say('изнанка');
  await nextFrame();
  if (key === 'u2') { U2_STATE.open = false; U2_STATE.visits = pocket.u2; pocket.u2++; savePocket(); }   // схрон закрыт; с каждым спуском свежих тегов больше
  if (key === 'u4') { U4_STATE.signed = pocket.signed; U4_STATE.open = pocket.signed; ONK_STATE.covered = true; ONK_STATE.polish = pocket.onk; }
  if (key === 'u1') { U1_STATE.level = Q.get('nile') !== null ? clamp(qn('nile', 1), 0, U1.NILE.MAX) : nileLevel(pocket.south); U1_STATE.niche = U1_STATE.level >= U1.NILE.OPEN; U1_STATE.curtain = 0; }   // разлив выше девятой зарубки — ниша открыта; полог опущен   // расписался — гермодверь открыта; кожух в Онкало — на месте
  const st = new Mesh(); P.build(st);
  R.setModel('statics', st.out());
  UND = { key, ent: ent ? ent.id : null, P, t: 0, emberT: 0, greetAt: -1, inhaled: false, greeted: false, knocks: [], answerAt: 0, whisperAt: WHISPER.FIRST, drip: 6 + Math.random() * 8, ride: false, shake: 0,
    ember: { X: 0, Y: 0, Z: 0, r: 150, k: 1, breath: 0, flicker: 0.12, ph: 0, indoor: true },
    train: { still: 0, pass: 0, seen: false, bench: false },
    // холод (U7): дыхание, строка инея, растаявшие и сохранённые за спуск, Дежурный, пар, круг на инее, иней на стекле кадра
    breath: { t: 0 }, frost: null, frostDone: new Set(), keptNow: [], keptPaper: false, puffs: [], steamAt: 0,
    duty: { st: 'sit', t: 0, poured: false, away: 0, k: 0 }, pouredAt: -1, circle: 0, circleDone: false, wdPaper: false, frostScreen: 0, crackleAt: 0, tickAt: 0, stove: null,
    // катакомбы (U2): схрон, машинистка и её копия, тень пиона на извёстке, снята ли за спуск, «верхняя» вещь, звуки места
    cache: { still: 0, r: 0, open: false }, typist: { st: 'type', t: 0, still: 0 }, copy: false, bloom: null, picked: false, upper: null, keyAt: 0, lineAt: 0, choirAt: 8, laughAt: 14, fire: [],
    // убежище (U4): отбой (прошёл ли срез, шипение, случай спуска), гермодверь, второе дно у устья, шахтёр и канарейка, перо Писца
    off: { heard: false, hiss: 0, said: false }, offRoll: Math.random(), door: pocket.signed ? 1 : 0, deep: { still: 0, next: 0 }, miner: { st: 'work', t: 0 }, canary: { silent: false, t: 0, next: 9 },
    chirpAt: 2, pickCyc: null, murmurAt: 6, creakAt: 10, penAt: 0, whisperUntil: 0, lamp: null, inCut: false,
    // ход мха (U6): сердце (удар, вспышки, спешка), мох у ног (живёт до конца спуска — канон moss.reset)
    heart: heartInit(), grow: growInit(),
    // Онкало: касался ли плиты за спуск
    touched: false,
    // ход крипты (U1): небо в устье цистерны, полог, ладонь, тень, экскурсия в копии, счётчик у циферблата
    sky: { day: -1, night: -1, at: 0 }, curtainT: -1, palm: null, shade: { still: 0, k: 0 }, guideAt: 6, tickAt: 0 };
  if (lit) { UND.greetAt = 0; UND.inhaled = UND.greeted = true; }                          // уже поздоровался в вагонетке
  lights = [UND.ember]; lidsAt = '';
  if (key === 'u7') { const O = U7.STOVE; UND.stove = { X: O.x0 - 6, Y: U7.FLOOR + 10, Z: (O.z0 + O.z1) / 2, r: 90, k: 0.9, fire: true, breath: 0.25, flicker: 0.6, ph: 0.3, indoor: true }; lights.push(UND.stove); }
  // типография: свеча машинистки и керосинка под балкой — тёплых пятен два (канон: не больше трёх)
  // убежище: лампа на каске шахтёра (электрическая — не тёплое пятно) и слабый отсвет живой вывески в стекле вагона
  if (key === 'u4') { const F4 = U4.FLOOR; UND.lamp = { X: U4.MINER.x - 5, Y: F4 + 22, Z: U4.MINER.z, r: 120, k: 0.95, breath: 0, flicker: 0.04, ph: 0.2, indoor: true };
    UND.fire = [UND.lamp, { X: 0, Y: F4 + 16, Z: U4.CAR.z + 6, r: 46, k: 0.3, breath: 0, flicker: 0.1, ph: 0.5, indoor: true }]; lights.push(...UND.fire); }
  // ход мха: у норы — отсвет огня сверху и два тления сухого мха (с угольком — три тёплых пятна, предел канона)
  // ход крипты: свет сверху у верха лестницы (день — кость, ночь — луна; без дрожи); в копии — ровные лампы (ниша открыта)
  if (key === 'u1') { UND.skyL = { X: 846, Y: U1.FLOOR + 140, Z: 26, r: 66, k: 0, breath: 0, flicker: 0, ph: 0, indoor: true };
    UND.fire = [UND.skyL, ...(U1_STATE.niche ? COPY_LAMPS.map(([x, z]) => ({ X: x, Y: U1.FLOOR + 9, Z: z + 4, r: 52, k: 0.85, breath: 0, flicker: 0, ph: 0, indoor: true })) : [])]; lights.push(...UND.fire); }
  if (key === 'u6') { const E = U6.EAST.x; UND.fire = [{ X: E, Y: mossFy(E) + 60, Z: mossZ(E), r: 76, k: 1.5, fire: true, breath: 0.15, flicker: 0.2, ph: 0.4, indoor: true },
    ...[818, 848].map((x, i) => ({ X: x, Y: mossFy(x) + 6, Z: mossZ(x), r: 30, k: 0.9, fire: true, breath: 0.3, flicker: 0.05, ph: 0.2 + i * 0.3, indoor: true }))]; lights.push(...UND.fire); }
  if (key === 'u2') { const F2 = U2.FLOOR, D = U2.DESK, L = U2.LAMP; UND.fire = [{ X: D.x1 - 4, Y: F2 + D.h + 5, Z: D.z0 + 6, r: 70, k: 0.7, fire: true, breath: 0.2, flicker: 0.5, ph: 0.1, indoor: true }, { X: L.x, Y: F2 + L.y, Z: L.z, r: 110, k: 0.85, fire: true, breath: 0.15, flicker: 0.3, ph: 0.6, indoor: true }]; lights.push(...UND.fire); }
  // вещи места: подуть на уголёк — пока не поздоровался за спуск; билет — пока лежит на скамье; чужую строку дочитать —
  // пока её нет в описи; у капсулы в осмотре — опись криосклепа
  targets = P.targets().map(T => {
    const o = { ...T };
    if (T.use === 'blow') Object.defineProperty(o, 'use', { get: () => (UND && UND.greetAt < 0 ? 'blow' : null) });
    if (T.use === 'read') Object.defineProperty(o, 'use', { get: () => (UND && !UND.frost && !pocket.kept.includes(U7_TEXT.foreign) ? 'read' : null) });
    if (T.ticket) o.shown = () => !!UND && UND.train.bench && !pocket.ticket;
    if (T.capsule) Object.defineProperty(o, 'look', { get: () => capsuleLook(pocket.kept) });
    // у ступеней наверх, где порог (катакомбы): сперва подуть на уголёк, потом — наверх (канон: вдох на пороге)
    if (T.greet) { Object.defineProperty(o, 'use', { get: () => (T.reach && !reach3(T, T.reach) ? null : UND && UND.greetAt < 0 ? 'blow' : 'up') }); Object.defineProperty(o, 'useLabel', { get: () => (UND && UND.greetAt < 0 ? '☼ подуть на уголёк' : '↑ наверх') }); }
    // срез убежища: «✎ расписаться в журнале», пока не расписался; потом — как у всякой вещи изнанки: положить тень цветка
    if (T.use === 'sign') { Object.defineProperty(o, 'use', { get: () => (UND && !pocket.signed ? (UND.inCut ? 'sign' : null) : UND && pocket.shadow && !(UND.upper && UND.upper.id === T.id) ? 'lay' : null) });
      Object.defineProperty(o, 'useLabel', { get: () => (!pocket.signed ? '✎ расписаться в журнале' : '✿ положить тень цветка') }); Object.defineProperty(o, 'look', { get: () => cutLook(pocket.signed) }); }
    // белая стена среза: поднести уголёк — тень пиона; ещё раз — снять её (одна за спуск)
    if (T.use === 'herb') { Object.defineProperty(o, 'use', { get: () => (UND && !UND.picked ? 'herb' : null) }); Object.defineProperty(o, 'useLabel', { get: () => (UND && UND.bloom ? '✦ снять тень цветка' : '☼ поднести уголёк к стене') }); }
    // Онкало: плита — «✋» (раз за спуск: штрихи светлеют, счёта нет), потом — как у всякой вещи изнанки; кожух — снять (без слов)
    if (T.use === 'touch') { Object.defineProperty(o, 'use', { get: () => (UND && !UND.touched ? (reach(T, 34) ? 'touch' : null) : UND && pocket.shadow && !(UND.upper && UND.upper.id === T.id) ? 'lay' : null) });
      Object.defineProperty(o, 'useLabel', { get: () => (UND && !UND.touched ? '✋' : '✿ положить тень цветка') }); }
    // пещера ладоней: полог — поднять (раз за спуск, без слов); пустое место — ладонь: близко, лицом к стене, раз и навсегда
    if (T.use === 'curtain') { Object.defineProperty(o, 'use', { get: () => (UND && UND.curtainT < 0 && reach(T, 26) ? 'curtain' : null) }); o.useLabel = '✦ использовать'; }
    if (T.use === 'palm') { Object.defineProperty(o, 'use', { get: () => (UND && !pocket.palm && !UND.palm && palmFacing() && Math.hypot(S.vx, S.vz) < 3 ? 'palm' : null) }); o.useLabel = '✋'; }
    if (T.use === 'cart') Object.defineProperty(o, 'use', { get: () => (UND && reach(T, T.reach || DOOR_REACH) ? 'cart' : null) });   // люк на линию (way_under.js)
    if (T.use === 'cover') { Object.defineProperty(o, 'use', { get: () => (UND && ONK_STATE.covered && reach(T, 22) ? 'cover' : null) }); o.useLabel = '✦ использовать'; }
    // с тенью цветка в кармане у вещи без своего дела — положить её (канон: «у любой вещи изнанки»)
    if (!T.use && !T.noLay) { Object.defineProperty(o, 'use', { get: () => (UND && pocket.shadow && !(UND.upper && UND.upper.id === T.id) ? 'lay' : null) }); o.useLabel = '✿ положить тень цветка'; }
    return o;
  });
  for (const m of ['ticket', 'duty', 'puffs', 'meter', 'wdwin', 'cache', 'typist', 'bloom', 'diggers', 'door', 'spark', 'miner', 'scribe', 'mosslife', 'onkplate', 'onkcover', 'u1sky', 'u1curtain', 'u1palm', 'u1shadow']) R.setModel(m, new Mesh().out(), { dynamic: true });
  if (key === 'u4') onkModels();
  if (key === 'u1') { u1Curtain(); u1Palm(); }
  S.x = CX + start.x; S.y = CY + start.z / ZS; S.yaw = start.yaw * Math.PI / 180; S.pitch = start.pitch * Math.PI / 180;
  S.vx = 0; S.vz = 0; S.seated = false; S.lying = null; S.wake = null; S.camY = footY(S.x, S.y) + EYE;
  if (first) { S.phase = qn('phase', 0.5); S.phaseI = 0; }
  $('p3load').hidden = true;
  underUi();
  USND.roomOn(true, key);
  window.__p3 = { sky: () => ({ air: lastF && lastF.air, event: lastF && lastF.event, mem: SKYG.WX.skyMem, now: SKYG.WX.skyNow, game: SKYG }), S, cards: 0, failed: [], things: 0, archVols: 0, atlasSize: 0, tris: st.count, ready: false, blockers, targets, center: [CX, CY], zs: ZS, figs: 0, trees, scene: S.scene, who: null, house: HST,
    life: () => [], w: () => null, zone: () => ({ ring: curZone.ring, side: curZone.side }), seam: () => seam && { kind: seam.kind, stage: seam.stage, k: seam.k, t: seam.t },
    under: () => UND && { key: UND.key, t: UND.t, area: UND.P.area(S.x - CX, (S.y - CY) * ZS), cold: UND.P.cold(S.x - CX, (S.y - CY) * ZS), greeted: UND.greeted, emberT: UND.emberT,
      train: { ...UND.train }, ticket: pocket.ticket, ride: UND.ride, knock: knockWave(UND.knocks, UND.t),
      frost: UND.frost && { text: UND.frost.text, t: UND.frost.t }, kept: [...pocket.kept], keptNow: [...UND.keptNow], met: [...pocket.met], duty: { ...UND.duty }, circle: UND.circle, wd: pocket.wd, frostScreen: UND.frostScreen, puffs: UND.puffs.length,
      cache: { ...UND.cache }, open: U2_STATE.open, typist: { ...UND.typist }, copy: UND.copy, copies: pocket.copies, bloom: UND.bloom && { ...UND.bloom }, picked: UND.picked, shadow: pocket.shadow, upper: UND.upper && { ...UND.upper }, visits: pocket.u2,
      heart: { k: UND.heart.k, dark: UND.heart.dark, pulse: UND.heart.pulse, told: UND.heart.told, glows: UND.heart.glows.length }, sprouts: UND.grow.sprouts.length, mossHeard: pocket.mossHeard,
      touched: UND.touched, covered: ONK_STATE.covered, polish: ONK_STATE.polish, humOn: !!UND.humOn, nile: U1_STATE.level, niche: U1_STATE.niche, curtain: U1_STATE.curtain, palm: pocket.palm && { ...pocket.palm }, palmT: UND.palm ? UND.palm.t : -1, shade: UND.shade.k, sky: { ...UND.sky }, south: pocket.south,
      signed: pocket.signed, doorOpen: U4_STATE.open, inCut: UND.inCut, off: { ...UND.off }, offRoll: UND.offRoll, door: UND.door, deep: { ...UND.deep }, miner: { ...UND.miner }, canary: { ...UND.canary }, writing: UND.t >= UND.whisperUntil } };
  window.__p3.sway = swayNow; window.__p3.rest = restInfo;
  S.busy = false;
}
// подпись клавиш и кнопка стука: внизу — «Q — стук». На карте вагонетки подписи клавиш нет (в рисунке карты слов нет, §5.3);
// кнопка стука — та же
// какая строка стоит вместо клавиш (keyLine) и что написано на кнопке дела (useSaid), помнится здесь, а не читается со страницы: в красный полдень там точки
let keyLine = '', useSaid = '';
const keysText = () => { const k = $('p3keys'); keyLine = ''; if (k) k.textContent = 'WASD — идти · мышь — смотреть · Shift — быстрее · E — осмотреть · F — дело' + (UND ? ' · Q — стук' : '') + (noteMem.got.length ? ' · I — опись' : '') + (burnMem.cells.size ? ' · M — план' : '') + (NOTES ? (noteMem.got.length ? ' · Ё — в канцелярию' : ' · Ё — записка') : ''); };
function underUi() {
  const k = $('p3keys'); if (GAME) keysText();
  if (k) { const hands = HINT.ride || HINT.turn; k.hidden = !!cart && !hands; if (hands) { k.textContent = HINT.ride ? 'W — качать · S — тормоз, разворот · A, D — повернуть · Q — стук' : 'A, D — повернуть · W — качать'; k.classList.remove('gone'); } else if (!cart) k.classList.toggle('gone', !keysShown); }   // руки на карте — пока не поехал и пока не повернул круг
  const b = $('p3bKnock'); if (b) b.hidden = !UND && !cart;
  keysSay(UND ? 'down' : 'up');                                                       // первый спуск — строка снова, со стуком
}
// строка клавиш (прогоны UX 21.12, У9; ux.js keysLine): видна с первого входа за заход; гаснет, когда сделаны шаг и осмотр
// (критика 22.12, В5: первый заход F не требует — строка висела до первого дела); Esc при закрытой бумаге — снова; первый
// спуск — снова, до первого стука. По бездействию не возвращается: игра награждает неподвижность. Только в игре — в пробе
// строка служит памяткой её клавиш
const KEYS = keysLine();
let keysShown = true;
function keysSay(ev) {
  if (!GAME) return;
  const on = keysLineOn(KEYS, ev);
  if (on === keysShown) return;
  keysShown = on; { const q = $('p3keys'); if (q && q.dataset) { if (on && ev === 'esc') q.dataset.plain = ''; else delete q.dataset.plain; } }      // позвали клавишей Esc — читается и в красный полдень (skyui.js)
  const k = $('p3keys'); if (k && !HINT.ride && !HINT.turn) k.classList.toggle('gone', !on);                            // на карте строка занята руками вагонетки: гаснет, когда поехал (rideStep)
}
// подсказка хода рисунком, без слов (прогоны UX 21.12, У4): после первого пробуждения — бледный призрак стика слева внизу
// (гаснет с первым шагом) и черта-жест справа (гаснет с первым поворотом пальцем). Видны только на сенсорном экране (page.html)
const HINT = { walk: false, look: false, ride: false, turn: false, drag: 0 };
function hintSet(k, on) { if (HINT[k] === on) return; HINT[k] = on; $('p3').classList.toggle('hint' + k, on); }
// ── ВАГОНЕТКА: езда по карте (план weave/UNDERGROUND_CART_2026-12-19.md; cart.js — сеть-граф, ход и руки, cartmap.js — рисунок).
// Под ?cart=1 мир не собирается: сразу карта, весь диск, вагонетка на круге в подвале «Вавилона», выбрано западное устье ──
// рисунки мест открытых станций — тем же листом, что вещи в объёме (atlas.js), на дневной час: ламп по часу на карте нет (§5.2)
const spriteKeep = new Map();                             // рисунок места печатается один раз за заход: карту открывают снова и снова
function cartSprites(net, open) {
  const out = {};
  for (const S of net.stations) {
    if (!open.has(S.id) || (S.town && S.id !== 'crypt' && burntId(S.id))) continue;               // сгорело — рисунка нет, один узелок
    if (spriteKeep.has(S.id)) { out[S.id] = spriteKeep.get(S.id); continue; }
    const l = W.locations.find(q => q.id === S.id); if (!l) continue;
    const g = footOf(l), T = W.thingsIn(g.x - 1, g.y - 1, g.x + 1, g.y + 1).find(q => q.kind === 'место' && q.id === S.id); if (!T) continue;
    const at = atPhase(PHASES[2][0], () => buildAtlas([T], W.setCtx, 1024)), c = at.cards[0]; if (!c) continue;
    const D = at.datas[c.page], data = new Uint8Array(c.w * c.h * 4);
    for (let y = 0; y < c.h; y++) data.set(D.subarray(((c.v0 + y) * at.size + c.u0) * 4, ((c.v0 + y) * at.size + c.u0 + c.w) * 4), y * c.w * 4);
    spriteKeep.set(S.id, out[S.id] = { w: c.w, h: c.h, data });
  }
  return out;
}
// from — посадка в игре (boardCart; картина пропала — cartSeat): { station, zone — где спустился, at — если уже ехал: ребро, ед., куда смотрит }; null — проба под ?cart=
let netKeep = null;
async function loadCart(from = null) {
  OPIS.close(true); PLAN.close(true);
  POSTAL.away();                                           // уехал — тоже: шаг мира на линии до почты не доходит, и «(1)» осталось бы у вкладки
  S.busy = true; S.scene = 'cart'; wholes = [];
  if (UND) { UND = null; USND.roomOn(false); USND.hum(false); USND.river(false); USND.trainStop(); underUi(); }           // из подземелья — на линию: кнопка стука уходит и встаёт уже в угол листа (cartOn)
  { const w = $('p3whisper'); clearTimeout(whisperTimer); if (w) w.hidden = true; }                                        // шёпот остаётся там, где сказан: наверху ли, внизу ли
  R.reset(); levels = []; beacons = []; beaconsLit = -1; walls = []; archAt = []; targets = []; lights = []; blockers = []; floors = []; solidLocs = []; live = null; figs = []; solFig = null; who = null; S.focus = null; papers.length = 0; closeLook(); lookKept.clear(); tulip = null;
  HST.at = null; HST.heart = null; HST.fill = null; HST.lamps = []; HST.inside = false;
  archVols = 0; cardsAll = null; cardsVol = null; potFakes = []; potReveal.clear(); trees = [0, 0, 0]; sheet = null;
  $('p3name').hidden = true; $('p3bLook').hidden = true; $('p3bUse').hidden = true; stopNow = '';                 // подпись стоянки убрана — и память о ней: картина пропала и вернулась, а кнопки «наверх» на телефоне не было
  say('карта');
  await nextFrame();
  const net = netKeep || (netKeep = makeNet(W.locations)), open = openSet(net, from ? '1' : CART_Q, from ? pocket.stations : []);
  const roads = W.arteryLines.filter(l => /^road:(south|north|east|west|plain)$/.test(l.id)).map(l => l.pts);
  // опись пройденного (лист): под ?cart=all — всё пройдено; под ?cart=1 — из кармана (и &cartWalk= для снимков)
  const walked = CART_Q === 'all' && !from ? null : walkUnpack(net, CART_WALK === null ? pocket.walked : []);
  if (walked && CART_WALK) for (const part of CART_WALK.split(',')) { const [id, a, b] = part.split(':'), E = net.edges[id]; if (E && E.kind !== 'egg') walkAdd(walked, id, a === undefined ? 0 : +a || 0, b === undefined ? E.L : Math.min(E.L, +b || 0)); }
  const F = burnNow(), geo = { net, open, ring: W.D.ringAt, roads, sprites: cartSprites(net, open), style: CART_STYLE, small: cartSmall(), walked: walked || 'all', ...(from && burnsAt(F) ? { burn: burnAt, front: F, heart: HEART } : null) };   // мир горит от середины — прогорает и его лист (cartmap.js)
  const map = makeCartMap(geo, R.w, R.h);
  // лицо мира: общий вид и пять радиусов (с ними — общий лик ×2) — сейчас, на сборке; дуги кольца — в очередь по куску за кадр
  // (до первой дуги ехать не меньше 25 с): в пути ничего не грузится (§7, решение сборки §4.1)
  // в игре за швом — только общий вид, прочее досчитывается в пути по куску за кадр: сперва трубы, потом дуги
  for (const key of from ? ['disc'] : ['disc', ...net.mouths]) { map.prepare(key); await nextFrame(); }
  const st = cartState(net, { tube: from ? mouthOf(net, open) : 'W' });
  if (from) { const q = from.at || seatOf(net, from.station) || { edge: null }; if (q.edge) placeCart(net, st, q.edge, q.s, q.dir, 0); }
  if (from) st.aim = k => mouthOf(net, open, k);          // приехал в узел — круг сам встаёт туда, где открыто (carttrip.js)
  if (walked) st.walked = walked;                         // опись — та же, что рисует лист: проехал — карандаш сразу
  { const m = /^(.+):(\d+(?:\.\d+)?)$/.exec(Q.get('cartAt') || ''); if (m && net.edges[m[1]]) placeCart(net, st, m[1], +m[2], qn('cartDir', 1) < 0 ? -1 : 1, qn('cartV', 0)); }
  // найденные пасхальные ветки: под ?cart=all — все; под ?cart=1 — из кармана (и &cartFound= для снимков)
  for (const id of CART_Q === 'all' && !from ? CART_EGGS : [...pocket.branches, ...(Q.get('cartFound') || '').split(',').filter(x => CART_EGGS.includes(x))]) st.found.add(id);
  st.calm = qn('cartCalm', 0);
  if (qn('cartTwitch', 0) > 0) st.neck.twitch = st.t;
  cart = { net, open, geo, map, st, t: qn('cartT', 0), knocks: [], answerAt: 0, hold: qn('cartHold', 0) > 0, heard: false, sound: false, sk: { side: 0, t: 0, armed: true }, prep: from ? [...net.mouths, ...net.views.filter(k => k !== 'disc' && !net.mouths.includes(k))] : net.views.filter(k => !['disc', ...net.mouths].includes(k)), eggs: eggState(net), walkSaved: st.walkN, walkAt: 0,
    game: !!from, from, greetAt: from && from.greetAt !== undefined ? from.greetAt : -1, told: !!from && !!from.told, whisperAt: (from && from.t || 0) + WHISPER.FIRST, stop: null };
  if (from) { map.prepare(st.view); await nextFrame(); map.layout('disc'); map.layout(st.view); map.layout('disc'); }   // общий вид — первым: он выбирает, с какой стороны линии рисунок места          // лист первого перегона — тоже за швом: тронулся, и кадр не замер
  if (from) { cart.t = from.t || 0; cart.heard = true; if (!seam) cartOn(); }
  { const kk = qn('cartKnock', -1); if (kk >= 0) cart.knocks.push(cart.t - kk); }
  cartEggFlags(net, st);
  // &cartBlade=sw:nilo:1 — перо стрелки в руке сразу в положении (снимки «перо в нормальном и переведённом положении»)
  { const m = /^(.+):(\d)$/.exec(Q.get('cartBlade') || ''); if (m) { cartStep(net, st, 0, {}); const A = net.nodes[m[1]]; if (A && st.armed && st.armed.split(':').slice(0, 2).join(':') === m[1]) { const b = st.blades[st.armed]; b.at = b.to = Math.min(b.n - 1, +m[2]); } } }
  if (!from) { S.x = net.hub.x; S.y = net.hub.y; } S.vx = 0; S.vz = 0; S.seated = false; S.lying = null; S.wake = null;   // в игре странник там, где спустился: записке в канцелярию — это место
  freeLock();
  $('p3load').hidden = true;
  if (!from) cartOn();                                    // посадка в игре: кнопки карты встают с листом, а не за изнанкой (seamUnder). На карте кнопка стука — в углу (внизу посередине — отель и южный край диска), кнопок мест пробы нет
  window.__p3 = { sky: () => ({ air: lastF && lastF.air, event: lastF && lastF.event, mem: SKYG.WX.skyMem, now: SKYG.WX.skyNow, game: SKYG }), S, cards: 0, failed: [], things: 0, archVols: 0, atlasSize: 0, tris: 0, ready: false, blockers, targets, center: [CX, CY], figs: 0, trees, scene: S.scene, who: null, house: HST,
    life: () => [], w: () => null, zone: () => ({ ring: curZone.ring, side: curZone.side }), seam: () => seam && { kind: seam.kind, stage: seam.stage, k: seam.k, t: seam.t },
    cart: () => cart && cartInfo() };
  S.busy = false;
}
// лист на экране: кнопки карты, а у того, кто ещё не ездил, — подсказка рук
function cartOn() { $('p3').classList.add('cart'); if (cart && cart.game && !pocket.rode) hintSet('ride', true); underUi(); }
// где сейчас вагонетка — чтобы карта встала там же, когда телефон вернёт отобранную картину
const cartSeat = () => ({ ...cart.from, at: { edge: cart.st.at === 'hub' ? null : cart.st.edge, s: cart.st.s, dir: cart.st.dir }, t: cart.t, greetAt: cart.greetAt, told: cart.told });
// точка кадра мельче точки экрана (телефон: точка — 2 точки устройства при плотности ×3, 0,67 CSS px) — карте нужна сеть потолще
// (cartmap.js LOOK.SMALL)
const cartSmall = () => pix / (window.devicePixelRatio || 1) < 1;
// пасхалки для снимков (флаги — в шапке вагонетки): звон в пути, ответ из-за воды, кот уже вышел (сидит, моргает, отскочил)
function cartEggFlags(net, st) {
  const eg = cart.eggs, t = cart.t;
  { const r = qn('cartRing', -1); if (r >= 0 && st.at !== 'hub' && net.edges[st.edge].kind === 'arc') { const L = eg.ringL; eg.ring = { s0: ringS(net, st.edge, st.s), t0: t - r, L, lap: L / CART_RINGK.V }; } }
  { const r = qn('cartWet', -1); if (r >= 0) { const h0 = t - r + CART_WET.DELAY; eg.wet = { t0: t - r, gaps: [1.2, 0.34], hits: [h0, h0 + 1.2, h0 + 1.54] }; eg.wetDone = true; } }
  { const r = qn('cartCat', -1), f = qn('cartCatFlee', -1);
    if ((r >= 0 || f >= 0) && st.at !== 'hub') {
      const P = catPath(net, st, cartLightR(t), qn('cartCatFrom', 1) < 0 ? -1 : 1), walk = r >= 0 && r < CART_CAT.WALK;
      eg.cat = { phase: f >= 0 ? 'flee' : walk ? 'walk' : 'sit', t: f >= 0 ? f : walk ? r : r - CART_CAT.WALK, from: P.from, side: qn('cartCatSide', 1) < 0 ? -1 : 1, path: P.pts, dir: st.dir, edge: st.edge, s: st.s, R: cartLightR(t), flee0: 1 };
    } }
}
function cartEggInfo() {
  const eg = cart.eggs, M = cart.map;
  return { ring: eg.ring ? { s0: Math.round(eg.ring.s0), t0: eg.ring.t0, lap: Math.round(eg.ring.lap * 100) / 100 } : null, wet: eg.wet ? eg.wet.hits : null, wetDone: eg.wetDone, cat: eg.cat ? { phase: eg.cat.phase, t: Math.round(eg.cat.t * 100) / 100, from: eg.cat.from, side: eg.cat.side } : null, catDone: eg.catDone,
    niche: { ...eg.niche }, catPx: M.catPx || null, dash: M.dash ? { head: Math.round(M.dash.head), a: M.dash.a, px: M.dash.px.slice(0, 4).map(i => [i % M.w, Math.floor(i / M.w)]) } : null, niches: M.V && M.V.niches ? M.V.niches.map(n => [n.x, n.y]) : [], basement: M.V && eg.basement ? M.toPx(eg.basement.x, eg.basement.y) : null };
}
// что с вагонеткой — для проверок и снимков (__p3.cart); на экране этого нет
function cartInfo() {
  const st = cart.st, M = cart.map, S0 = stationUnder(cart.net, st);
  return { at: st.at, tube: st.tube, edge: st.edge, s: Math.round(st.s), dir: st.dir, v: Math.round(st.v * 10) / 10, ph: Math.round(st.ph * 100) / 100, strokes: st.strokes, mouth: cart.net.mouths[st.mouth], turn: st.turnTo, latch: st.latch,
    view: M.view, k: M.V ? Math.round(M.V.k * 1e5) / 1e5 : 0, station: S0 ? S0.id : null, open: [...cart.open], ring: ringUnder(cart.net, st), t: Math.round(cart.t * 10) / 10,
    armed: st.armed, armedD: Math.round(st.armedD), blades: Object.fromEntries(Object.entries(st.blades).map(([k, b]) => [k, [b.at, b.to, b.normal]])), calm: Math.round(st.calm * 10) / 10, neck: { ...st.neck }, found: [...st.found], branches: [...pocket.branches],
    game: cart.game, stop: cart.stop, greeted: lit, stations: [...pocket.stations],
    eggs: cartEggInfo(), px: M.cart, ember: M.ember, frame: [M.w, M.h], prep: cart.prep ? cart.prep.length : 0, knots: M.V ? M.V.knots.map(q => [q.id, q.x, q.y]) : [], nodes: M.V ? Object.fromEntries(Object.entries(M.V.legs).map(([id, q]) => [id, [q.x, q.y]])) : {}, ms: { frame: Math.round(M.ms.frame * 100) / 100, layout: Math.round(M.ms.layout * 10) / 10, face: Math.round((M.ms.face || 0) * 10) / 10, print: Math.round((cart.printMs || 0) * 100) / 100 } };
}
// стороны ввода — те же клавиши, что у ходьбы (по месту клавиши: русская раскладка тоже), и прежний стик телефона: на круге — как
// этап 0; в трубе — вбок только явно и одним шагом на движение (cart.js stickKeys, решение сборки §2.5)
function cartKeys(dt = 0) {
  let fwd = keys.has('KeyW') || keys.has('ArrowUp') || cart.hold, back = keys.has('KeyS') || keys.has('ArrowDown'), left = keys.has('KeyA') || keys.has('ArrowLeft'), right = keys.has('KeyD') || keys.has('ArrowRight');
  if (stick.on) {
    const l = Math.hypot(stick.dx, stick.dy), g = l < 0.12 ? 0 : Math.pow((l - 0.12) / 0.88, 1.5) / l, f = -stick.dy * g, s = stick.dx * g;   // мёртвая зона и кривая — прежние
    const k = stickKeys(cart.sk, f, s, dt, cart.st.at === 'hub');
    fwd = fwd || k.fwd; back = back || k.back; right = right || k.right; left = left || k.left;
  } else { cart.sk.side = 0; cart.sk.t = 0; cart.sk.armed = true; }
  return { fwd, back, left, right };
}
// шаг езды: ход, круг и стрелки (cart.js), звук; свет уголька находит пасхальные ветки; смены зоны, счёта юга и хода ногами нет
function cartTick(dt) {
  const st = cart.st;
  if (CART_STILL) dt = 0;                                                       // снимок: время карты стоит
  if (!cart.heard && (keys.size || stick.on)) cart.heard = true;              // звук — с первого дела странника (контекст звука встаёт по жесту)
  cartStep(cart.net, st, dt, cartKeys(dt));
  cart.t += dt;
  // нашёл ветку — помнится в кармане (опись, а не место); под ?cart=all видны все и так. Свет — от уголька, где он нарисован (на носу
  // вагонетки): ветка проявляется, когда нарисованный круг накрыл её стрелку
  const M0 = cart.map, got = discover(cart.net, st, cartLightR(cart.t), M0.V && M0.ember ? M0.fromPx(M0.ember[0], M0.ember[1]) : undefined);
  if (got.length && (cart.game || CART_Q === '1')) { for (const id of got) if (!pocket.branches.includes(id)) pocket.branches.push(id); savePocket(); }
  // опись пройденного — в карман: на стоянке или раз в 5 с пути (не каждый кадр) и при скрытии вкладки (cartSaveWalk)
  if (st.v === 0 || cart.t - cart.walkAt >= 5) cartSaveWalk();
  // пасхалки по времени (carteggs.js): звон вернулся слева — постаревший; телефон в нише на ходу и обрыв на тормозе; кот молчит
  for (const e of eggTick(cart.net, cart.eggs, st, cart.t, dt, cartLightR(cart.t))) {
    if (!cart.heard) continue;
    if (e.k === 'ringBack') USND.ringPass(-1, true);
    else if (e.k === 'bell') USND.phone(CART_NICHE.RING);
    else if (e.k === 'bellCut') USND.phoneCut();
  }
  if (st.ev.some(e => e.k === 'turn' && !e.auto)) cart.turned = true;           // повернул круг своей рукой: подсказка узла больше не нужна
  if (cart.heard) {
    if (!cart.sound) { cart.sound = true; USND.roomOn(true, 'line'); }         // гул трубы
    for (const e of st.ev) {
      if (e.k === 'stroke') USND.leverCreak(0.8);                               // рычаг: скрип на размахе
      else if (e.k === 'peak') USND.leverClank(0.8);                            // лязг на переломе
      else if (e.k === 'joint') USND.clack(e.v / CART.VMAX);                    // стык колеи
      else if (e.k === 'bump') USND.thud(Math.min(1, 0.35 + e.v / CART.VMAX));  // упор: брус поперёк, глухой удар
      else if (e.k === 'latch') USND.thud(0.3 + 0.4 * Math.min(1, e.v / CART.VMAX));   // защёлка круга ловит — мягкий удар
      else if (e.k === 'click') USND.switchClick(0.8, 0);                       // храповик: чугун переходит
      else if (e.k === 'reverse') USND.leverClank(0.5);                         // развернулся на стоянке
      else if (e.k === 'blade') USND.switchClick(0.7, 0);                       // перо стрелки дошло: «стрелка в чугуне переходит в другое положение»
      else if (e.k === 'return') USND.switchClick(0.35, 0);                     // перо само вернулось — тихий щелчок за спиной
      else if (e.k === 'frog') USND.frog(st.v / CART.VMAX);                     // крестовина: двойной стук, второй ниже
      else if (e.k === 'spring') USND.clank();                                  // против шерсти: пружина пропускает — лязг
      else if (e.k === 'busy' || e.k === 'late') USND.strain(0.4);              // руки заняты рычагом или поздно: перо не идёт
      else if (e.k === 'pull') USND.creak();                                    // шейка петли: перо тянется к выходу
      else if (e.k === 'open') USND.switchClick(0.6, 0);                        // перо шейки на выходе
      else if (e.k === 'snap') USND.leverClank(0.4);                            // размах — перо шейки вздрагивает «на круг»
    }
    USND.roll(st.v / CART.VMAX);
    USND.brake(st.braking ? 1 - st.v / CART.VMAX : 0);                          // визг колодки растёт к концу
    USND.curve(cart.net.edges[st.edge] && cart.net.edges[st.edge].closed ? st.v / CART.VMAX : 0);   // на круге петли — тихий визг на кривой, на выходе смолкает
  }
  if (cart.answerAt && cart.t >= cart.answerAt) { cart.answerAt = 0; USND.answer(); }
  if (cart.game) rideStep();
  // кадр сменил величину (телефон повернули, окно, «точка») или дуги ещё в очереди: лицо видов досчитывается по куску за кадр —
  // в пути ничего не грузится
  if (cart.prep && cart.prep.length && cart.map.prepareSome(cart.prep[0], CART_PREP_MS)) cart.prep.shift();
}
// опись пройденного — в карман, если приросла с прошлой записи; под ?cart=all и под &cartWalk= — не пишется
function cartSaveWalk() {
  const st = cart.st;
  if (!(cart.game || CART_Q === '1') || CART_WALK !== null || st.walkN === cart.walkSaved) return;
  pocket.walked = walkPack(st.walked); savePocket(); cart.walkSaved = st.walkN; cart.walkAt = cart.t;
}
// стук на карте: волна поднятого тона, хвост трубы; изредка стучат в ответ — но не у закрытой станции (§4.3).
// Пасхалки стука (carteggs.js eggKnock): на кольце хвост металла уходит вправо — звон пошёл по кольцу (K); у затопленного подвала
// «раз — потом два» — сразу тот же ритм из-за воды, глухо (C; тогда из темноты не отвечают); от торца тупика впереди — тихий отзвук
// через 2·d/1250 с (эхо: отражение, не ответ — ответ из темноты прежний)
function cartKnock() {
  cart.knocks.push(cart.t); if (cart.knocks.length > 6) cart.knocks.shift();
  cart.heard = true;
  const ev = eggKnock(cart.net, cart.eggs, cart.st, cart.t, cart.knocks), ring = ev.some(e => e.k === 'ring'), wet = ev.find(e => e.k === 'wet');
  USND.knock(1); if (ring) USND.ringPass(1, false); else USND.tubeTail(1.2);
  if (wet) { USND.knocksDull(1, wet.hits[0]); USND.knocksDull(2, wet.hits[1], 1, wet.gaps[1]); }
  for (const e of ev) if (e.k === 'echo') USND.knockEcho(0.45 + 0.55 * (1 - e.d / 2500), e.at);
  const S0 = stationUnder(cart.net, cart.st);
  if (!wet && !cart.answerAt && !(S0 && !cart.open.has(S0.id)) && Math.random() < 0.18) cart.answerAt = cart.t + 2 + Math.random() * 1.5;
}
// кадр карты: вид по месту вагонетки (перестановкой), буфер кодов, оттиск. Кадр F (§7): ночи изнанки нет (dark null), дымки, тумана,
// звёзд, луны, огня горизонта и контура нет; носитель — гравюра по всей карте (RING_MEDIUM[0]); пластина — по кольцу под вагонеткой
const CART_PREP_MS = 4;                                   // сколько миллисекунд кадра отдать досчёту лица видов
function cartFrame() {
  if (cart.map.w !== R.w || cart.map.h !== R.h) {         // кадр сменил величину — карта заново: вид, что сейчас, — сразу (у вида ×2 — своим
    cart.geo.small = cartSmall();                           // ликом, втрое меньше общего), прочие — в очередь (первым — общий вид: на нём стоят)
    cart.map = makeCartMap(cart.geo, R.w, R.h);
    const cur = viewOf(cart.net, cart.st);
    cart.map.prepareNow(cur);
    cart.prep = cart.net.views.filter(k => k !== cur);
  }
  const M = cart.map, st = cart.st, tk = TK !== null ? TK : S.t * 60, t0 = performance.now();
  M.layout(viewOf(cart.net, st));
  M.draw(st, { t: cart.t, knocks: cart.knocks, now: cart.t, eggs: cart.eggs, ...(cart.game ? { flare: emberNow(), lamp: true, reveal: CALM ? undefined : revealAt(cart.t, Math.hypot(M.w, M.h)) } : null) });
  const ru = ringUnder(cart.net, st), pl0 = ru.t > 0 ? plateMix(plateOf(ru.a, plateK()), plateOf(ru.b, plateK()), ru.t) : plateOf(ru.a, plateK());
  // на листе — ячейка зерна пластины в точку и кромка не шире, чем у кольца 0 (правка по проверке глазами: в кольцах 1–3 и 10–11
  // клетка в три точки давала пятна ровной смеси без растра, а кромка в 15–24 точки грязнила побуревшую кайму листа)
  const onSheet = CART_STYLE === 'sheet', pl = { ...pl0, vign: CART_VIGN === 1 ? pl0.vign : pl0.vign.map(v => v * CART_VIGN), cell: onSheet ? 1 : pl0.cell, edge: onSheet ? Math.min(pl0.edge, plateOf(0, plateK()).edge) : pl0.edge };
  // посадка: лист собирается за швом — от носителя и пластины того места, откуда спустился
  const sw = seam ? seamFrame(seam, CALM) : null, plate = seam && seam.plate ? plateMix(seam.plate, pl, smooth(seam.t / SEAM[seam.kind].assemble)) : pl;
  if (glassSoft) $('p3c').style.imageRendering = glassSoft = '';                         // холст, приглаженный литьём девятого кольца, — снова в точку
  setMed(mediumOf(0), seam ? seam.med : mediumOf(0), PAT0, seam ? seam.pat : PAT0);
  const tanY = Math.tan(FOV_Y / 2), F = {
    eye: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, 1], tanX: tanY * R.w / R.h, tanY, near: NEAR, far: FAR,
    sunDir: [0, 1, 0], amb: 0.3, sun: 0, night: true, noiseTex, mode: [1, 0, 2][S.mode], edges: false, hatch: S.hatch,
    haze: 0, fogD: 1e9, fogLum: 0, fireZ: 1e9, stars: 0, disc: 2, moonPhase: 0, moonInk: 0.4, moonCut: 0, idZ: 900,
    wake: sw ? [Math.max(sw.wake[0], lid.v), sw.wake[1], sw.wake[2], sw.wake[3]] : [lid.v, 1, 1, 1], plate, mis: misregAt(plate, tk), scr: CALM ? null : scratchUniforms(plate, tk / 60, R.w, R.h, plateK()), dry: 0, tick: tk, glitch: sw ? sw.glitch : 0, gclock: glitchClock(tk, CALM), seam: sw ? sw.u : null, plain: true,
    med: medBuf, medLine: sw ? sw.medLine : 1, medP: patBuf, dark: null, frost: 0,
  };
  R.cartMap(F, M.buf); lastF = F;
  cart.printMs = performance.now() - t0;
}
// ── ПОЕЗДКА В ИГРЕ (carttrip.js: правила; план — weave/UNDERGROUND_CART_2026-12-19.md §4.3–4.4, §5.6, §6, §7) ──
// дверь станции наверху (cartways.js): у «Вавилона» — только в пепле; под какой станцией есть подземелье, куда можно сойти: у него записано, где встаёт сошедший (starts['line:…'])
const wayOf = id => { const d = DOORS[id]; return d && (!d.after || burntId(d.after)) ? d : null; };
// (у собора и ставкирки номер даёт мир, а подземелья зовут станцию по имени места — upKey)
const stationOf = k => { const l = W.locations.find(q => q.id === k) || W.locations.find(q => q.upKey === k); return l ? l.id : k; };
const lineAt = id => { const D = DOWN[id], P = D && PLACES[D.under]; return P && P.starts ? ['line:' + id, 'line:' + placeKey(id)].find(k => P.starts[k]) || null : null; }, roomAt = id => !!lineAt(id);
// какую станцию открывает спуск в подземелье: у катакомб и убежища срез линии один, каким бы концом ни спустился; у прочих — та, под чьей лестницей
const lineOf = (key, from) => { const P = PLACES[key]; return key === 'u2' ? P.entrances.east : key === 'u4' ? P.entrances.west : (P.entrances && from && P.entrances[from]) || P.entrance; };
const placeKey = id => { const l = loc(id); return (l && l.upKey) || id; };                // у собора и ставкирки номер даёт мир, а строки шёпота — по имени места
// спустился — сел: шов тот же, что у всех спусков, за изнанкой — карта. id — станция, q — чем спускаются и сколько ступеней: пока они звучат, изнанка стоит
function boardCart(id, q = {}) {
  if (S.busy || seam || cart || S.fall || S.wake) return;
  const steps = q.steps || LEAST, med = UND ? mediumByName(UND.P.medium(UND.P.area(S.x - CX, (S.y - CY) * ZS))) : mediumOf(ringQ());
  openStation(id); if (!UND) noteWay(id, 'cart'); papers.length = 0; closeLook(); dropFocus(); dropHands(); edgeReset(); if (!UND) lit = false;
  if (firstWalk) walkStep(firstWalk, 0, { ok: false });                                                                    // уехал — это уже не путь от двери к костру: запись ждёт следующего
  USND.tape(); USND.climb(steps, q.how, false);
  seam = { kind: 'board', stage: 'under', k: 1, t: 0, clock: 0, hold: boardHold(steps), med, medTo: null, to: null, plate: plateNow(), pat: UND ? PAT0 : patOf(ringQ()) };
  loadCart({ station: id, zone: { ring: curZone.ring, side: curZone.side }, held: !!document.pointerLockElement }).catch(fail);   // held — мышь смотрела: выйдет — снова смотрит
}
// наверх (или, room, — в подземелье под станцией): изнанкой переворачивается карта, за ней собирается место. Вышел — стоишь спиной к двери: перед тобой то, куда идти
function leaveCart(id, room = false) {
  if (!rideReady()) return;
  const l = loc(id); if (!room && l && byTown(l.x, l.y)) burnBack();                                                        // пока ездил, городок мог догореть: дверь выбирается уже по нему — у «Вавилона» она открылась в пепле
  const door = room ? null : wayOf(id), at = door ? { x: door.at[0], y: door.at[1] } : footOf(l), steps = room ? LEAST : climbOf(id, door), kind = room ? 'ring' : arriveKind(cart.from.zone, zoneOf(at.x, at.y));
  cartSaveWalk(); USND.cartQuiet(); USND.roomOn(false); papers.length = 0; closeLook(); dropHands(); hintSet('ride', false); hintSet('turn', false); $('p3').classList.remove('upper');
  { const w = $('p3whisper'); clearTimeout(whisperTimer); if (w) w.hidden = true; }                                                // сказанное внизу наверх не тянется
  USND.climb(steps, door ? door.how : room || DOWN[id] ? 'rungs' : 'stairs', true);
  seam = { kind, stage: 'under', k: 1, t: 0, clock: 0, hold: arriveHold(kind, steps), med: mediumOf(0), medTo: null, to: null, plate: (lastF && lastF.plate) || plateNow(), pat: PAT0 };
  if (cart.from.held) askLock();
  cart = null; stopUi(); $('p3').classList.remove('cart'); underUi();
  if (room) { const at = lineAt(id); deedT.set(at, S.t - 1e4); loadUnder(DOWN[id].under, false, at).catch(fail); return; }          // крышку он отодвинул снизу
  if (!door) { loadScene(upKey(id)).then(() => stepOut(id)).catch(fail); return; }
  const P = standOf(door); deedT.set(door.thing, S.t - 1e4); S.yaw = P.yaw;                                                       // вход уже ответил: он сам его открыл
  loadScene('xy:' + P.x.toFixed(1) + ',' + P.y.toFixed(1)).then(() => { S.yaw = P.yaw; S.pitch = 0; }).catch(fail);
}
// уголёк на карте: только что сел — разгорается; поздоровался — через вдох встаёт свечкой
const emberNow = () => { const k = smooth(clamp(cart.t / 0.9, 0, 1)), g = cart.greetAt < 0 ? 9 : cart.t - cart.greetAt - GREET.INHALE; return k * (1 + (g > 0 ? 0.3 * Math.exp(-g / 0.9) : g > -GREET.INHALE ? -0.25 * (1 + g / GREET.INHALE) : 0)); };
// шаг в игре: здоровается, шепчет, рука поняла рычаг, подпись у стоянки
function rideStep() {
  if (cart.greetAt >= 0) { const s = cart.t - cart.greetAt; if (!cart.inhaled && s >= GREET.INHALE) { cart.inhaled = true; if (!cart.told) USND.inhale(); } if (!cart.told && s >= GREET.LINE && !S.lookOpen) { cart.told = true; cart.paperAt = cart.t; openText({ name: '', look: U5_TEXT.greet }); const e = cart.map.ember; $('p3').classList.toggle('upper', !!e && e[1] > cart.map.h * 0.55); } }   // уголёк в нижней половине листа — бумажка сверху: она закрывала и его, и станцию
  if (cart.t >= cart.whisperAt && !S.lookOpen) { const L = murmursAt(cart.net, cartPos(cart.net, cart.st), placeKey); if (L) whisper(L[Math.floor(Math.random() * L.length)], !lit); cart.whisperAt = cart.t + (L ? WHISPER.MIN + Math.random() * (WHISPER.MAX - WHISPER.MIN) : 4); }
  if (S.lookOpen && cart.st.v > 1 && cart.t - cart.paperAt > READ_S) closeLook();                                                // поехал — прочитанная бумажка уходит сама, как в мире, когда отвёл взгляд (ux.js PAPER.AWAY)
  rideHints();
  stopUi();
}
const READ_S = 2.4;                                        // столько бумажка о приветствии лежит, даже если уже едешь
// руки на карте: строка о рычаге — до трёх размахов; в узле — о круге, до первого поворота своей рукой: у рычага она о нём говорила, а нужна здесь. Esc возвращает строку, как наверху
function rideHints() {
  if (HINT.ride && cart.st.strokes >= (cart.hintTill || 3)) { hintSet('ride', false); if (!pocket.rode) { pocket.rode = true; savePocket(); } underUi(); }
  if (cart.turned && !pocket.turned) { pocket.turned = true; savePocket(); }
  const turn = cart.st.at === 'hub' && !pocket.turned; if (turn !== HINT.turn) { hintSet('turn', turn); underUi(); }
}
function rideHelp() { cart.hintTill = cart.st.strokes + 3; hintSet('ride', true); underUi(); }
// лист почти собрался — уже видно, где стоишь: подпись встаёт, и дело по ней действует, не дожидаясь последних клеток
const greeting = () => cart.greetAt >= 0 && !cart.told;                                     // подул: бумага вот-вот встанет, до неё с места не сходят
const rideReady = () => !!cart && cart.game && !S.busy && (!seam || (seam.stage === 'assemble' && seam.t > SEAM[seam.kind].assemble * 0.55));
// ── стоянка ── имя и дела — в том же ряду, что наверху: F — наверх (там, где сел, сперва — подуть на уголёк), E — сойти в подземелье, что под станцией. У закрытой имени нет: её знают только те, кто дошёл
let stopNow = '';
function stopUi() {
  const q = rideReady() && !S.lookOpen ? stopOf(cart.net, cart.st, cart.open, { greeted: lit, from: cart.from.station, rooms: roomAt }) : null, hush = !!q && greeting(), pass = !q && rideReady() && !S.lookOpen ? passOf(cart.net, cart.st, cart.open) : null, key = q ? [q.id, q.shut, q.blow, q.room, hush].join(':') : pass ? 'mimo:' + pass : '';   // pass — едет мимо открытой станции: видно имя, есть когда затормозить
  if (cart) cart.stop = q;
  if (key === stopNow) return;
  stopNow = key; const nm = $('p3name'), up = $('p3bUse'), room = $('p3bLook'), l = (q || pass) && loc(q ? q.id : pass), under = q && q.room && DOWN[q.id];
  $('p3at').classList.remove('no');
  nm.textContent = l && !(q && q.shut) ? nameOf(l) : ''; nm.hidden = !nm.textContent; up.hidden = !q || hush; room.hidden = !(q && q.room) || hush;
  room.textContent = under ? textSign(under.useLabel) : 'осмотреть';                                     // сойти в подземелье — тем же словом, что у его спуска наверху; уехал или вышел — у кнопки прежнее слово
  if (q) up.textContent = textSign(q.shut ? '✦ использовать' : q.blow ? '☼ подуть на уголёк' : '↑ наверх');
}
// вышел у места без своей двери (подвалы городка, лестницы подземелий): встаёт у самого порога, а не там, откуда на него смотрят, — первой свободной точкой от подошвы наружу
function stepOut(id) {
  const f = footOf(loc(id)), dx = S.x - f.x, dy = S.y - f.y, d = Math.hypot(dx, dy) || 1, free = k => { const x = f.x + dx / d * k, y = f.y + dy / d * k; return !blockers.some(b => holds(b) && (b.slab ? inSlab(b, x, y) : gapTo(b, x, y, ZS) < 9)) && !W.isBlocked(x - 6, y - 23, solidLocs, { x: S.x - 6, y: S.y - 23 }); };
  let k = 34; while (k < d && !(free(k) && free(k + 10))) k += 4;
  if (k < d) { S.x = f.x + dx / d * k; S.y = f.y + dy / d * k; S.camY = footY(S.x, S.y) + EYE; }
  S.yaw = Math.atan2(-dx, dy); S.pitch = 0;
}
function cartUse() {
  if (S.lookOpen) { closeLook(); shutAt = performance.now(); return; }
  const q = rideReady() && cart.stop; if (!q || greeting() || pageHeld(evAt - shutAt)) return;                             // дребезг дочитавшего нажатия наверх не уносит (ux.js pageHeld)
  if (q.shut) { USND.strain(0.7); const el = $('p3at'); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } return; }   // закрыта сверху: дверь не поддаётся
  if (q.blow) { cart.greetAt = cart.t; lit = true; USND.exhale(); stopUi(); return; }
  leaveCart(q.id);
}
function cartLook() { const q = rideReady() && cart.stop; if (q && q.room && !greeting() && !pageHeld(evAt - shutAt)) leaveCart(q.id, true); }
// крышки люков внизу (way_under.js): собираются, пока сдвигаются, — и один раз, как спустился
let lidsAt = '';
function lidsStep() {
  const L = HATCHES[UND.key]; if (!L || !L.length) return;
  const age = id => deedAge('line:' + id), key = L.map(q => { const a = age(q.station); return a === Infinity ? 'x' : a > LID_REST ? 'o' : a.toFixed(2); }).join();
  if (key === lidsAt) return; lidsAt = key;
  const m = new Mesh(); buildLids(m, UND.key, age); R.setModel('lids', m.out(), { dynamic: true });
}
// спуск: кадр поворачивается изнанкой — и за ней уже подземелье (тот же шов, что между зонами; эфира нет — под землёй тишина)
function goUnder(key, from = null) {
  if (S.busy || seam || UND || !PLACES[key]) return;
  papers.length = 0; closeLook(); USND.tape(); lit = false; openStation(lineOf(key, from)); noteWay(Object.keys(DOWN).find(k => DOWN[k].under === key && (DOWN[k].from || null) === (from || null)), key);
  seam = { kind: 'ring', stage: 'under', k: 1, t: 0, clock: 0, med: mediumOf(ringQ()), medTo: null, to: null, plate: plateNow(), pat: patOf(ringQ()) };
  loadUnder(key, false, from).catch(fail);
}
// подъём — к входу наверху (эскалатором к заклеенному входу, скобами к морозилке); у катакомб два конца: ступенями к колоннаде
// или в крипту собора — выходишь там, куда поднялся (ход-нитка)
function goUp(exit = null) {
  if (S.busy || seam || !UND) return;
  if (papers.length) { if (S.lookOpen && lookLine < lookLines.length - 1) advanceLook(); else openText(papers.shift()); return; }   // недочитанное — сперва (журнал → «Учения…»); наверх — следующим делом
  const P = UND.P;
  papers.length = 0; closeLook(); USND.tape();
  seam = { kind: 'ring', stage: 'under', k: 1, t: 0, clock: 0, med: mediumByName(P.medium(P.area(S.x - CX, (S.y - CY) * ZS))), medTo: null, to: null, plate: plateNow() };
  const id = exit || P.entrance; openStation(id); noteWay(id, UND.key);           // поднялся по лестнице — и эта станция теперь знакома
  loadScene(upKey(id)).then(() => faceTo(id)).catch(fail);
}
// выход наверх: у малого места — как обычно (вид на место); у большой постройки обычный вид — издали, а из её крипты выходят
// у самого лица: точка мира на линии взгляда, в полутора сотнях от лица; повернуться к ней лицом
function upKey(id) {
  const sc = sceneOf('at:' + id);
  if (!sc) return 'at:' + id;
  const fx = sc.face ? sc.face[0] : 0, fy = sc.face ? sc.face[1] : 0, dx = sc.start.x - fx, dy = sc.start.y - fy, d = Math.hypot(dx, dy * ZS);
  if (d < 220) return 'at:' + id;
  const k = 150 / d;
  return 'xy:' + (sc.cx + fx + dx * k).toFixed(1) + ',' + (sc.cy + fy + dy * k).toFixed(1);
}
function faceTo(id) { const T = targets.find(t => t.id === id); if (!T) return; S.yaw = Math.atan2(-(T.X - (S.x - CX)), T.Z - (S.y - CY) * ZS); S.pitch = 0.12; }
// билет — в карман (канон: «Взять» кладёт билет в карман; он сохраняется)
function takeTicket() {
  if (!UND || !UND.train.bench) return;
  pocket.ticket = true; savePocket(); UND.train.bench = false; closeLook(); dropFocus();
  R.setModel('ticket', new Mesh().out(), { dynamic: true });
}
// вдох на пороге: подул — через секунду из глубины вдох, пламя встаёт свечкой; бумажка — ещё через полторы
function greet() {
  if (!UND || UND.greetAt >= 0) return;
  UND.greetAt = UND.t; lit = true; closeLook(); dropFocus(); USND.exhale();
}
// дело сделано — подписи у вещи снимаются сразу; на следующем шаге взгляд найдёт, что перед ним, заново
function dropFocus() { S.focus = null; for (const id of ['p3name', 'p3bLook', 'p3bUse']) { const el = $(id); if (el) el.hidden = true; } }
// стук — эхолот; иногда из темноты стучат в ответ
function knock() {
  if (cart) { cartKnock(); return; }                                                  // на карте — волна по карте и хвост трубы
  if (!UND || UND.ride) return;
  keysSay('knock');
  const tail = UND.P.echo ? UND.P.echo(UND.P.area(S.x - CX, (S.y - CY) * ZS)) : 1;
  if (tail <= 0) { USND.knock(0); return; }                                          // мох ест звук: ни хвоста, ни волны, ни ответа (канон)
  UND.knocks.push(UND.t); if (UND.knocks.length > 6) UND.knocks.shift();
  USND.knock(tail);   // ствол Кольской отвечает долго
  if (!UND.answerAt && Math.random() < 0.18) UND.answerAt = UND.t + 2 + Math.random() * 1.5;
}
// поезд забрал: веки сходятся под гул — наверху, у колодца, открываются; билет погашен (в один конец)
function rideToWell() {
  pocket.ticket = false; savePocket();
  UND.ride = true; closeLook();
  lid = { v: lid.v, to: 1, sp: 1 / 1.6, say: U5_TEXT.back, go: 'at:town_well' };
}
// Дежурный: на разговор — строка описи прошлого спуска (одна, раз), его смена, прочерк (канон)
function dutyTalkOpen() {
  if (!UND) return;
  const { said, lines } = dutyTalk(pocket.kept, UND.keptNow, pocket.met);
  if (said) { pocket.met.push(said); savePocket(); }
  talkOpen({ id: 'u_watchman', npc: 'watchman', talkLines: lines }, { lines, name: U7_TEXT.dutyName });   // протоколом беседы, как в прежней игре
}
// чужая строка над дверью криосклепа: «❄ дочитать, не выдохнув» — вдохнул, иней прописывает её заново (канон)
function readForeign() {
  if (!UND || UND.frost || pocket.kept.includes(U7_TEXT.foreign)) return;
  UND.frost = { i: -1, text: U7_TEXT.foreign, X: U7.VEIN.x1 - 2, Z: (U7.WD.d0 + U7.WD.d1) / 2, t: 0 };
  UND.breath.t = 0; closeLook(); dropFocus(); USND.frostPen();
}
// шёпот: обрывок строки места, пишется пером при страннике; кто поздоровался — у дальней стены, кто нет — у самого уха
// бумага ли под строкой: карта прогорела — под ней ночь
const paperAt = (fx, fy) => { const V = cart.map.V, w = cart.map.w, h = cart.map.h; if (!V || !V.hole) return true; let n = 0; for (const d of [-0.2, -0.1, 0, 0.1, 0.2]) if (V.hole[Math.round(clamp(fy, 0, 0.99) * h) * w + Math.round(clamp(fx + d, 0, 0.99) * w)] > 128) n++; return n < 3; };
function whisper(text, near, at = null, thing = null) {
  const el = $('p3whisper'); if (!el) return;
  if (UND) UND.whisperUntil = UND.t + text.length * 0.07 + 3.4;   // пока пишется шёпот, перо Писца стоит: источник ниже
  clearTimeout(whisperTimer);
  // место — от края кадра (критика 22.12, И1: строка стояла серединой на 16–30 или 70–84 % ширины и не переносилась — на
  // телефоне её резал край): у стены — слева или справа, в 6–20 % от своего края, без сдвига на полширины; у уха — посередине
  const left = Math.random() < 0.5, off = (6 + Math.random() * 14).toFixed(1) + '%';
  el.className = near ? 'near' : left ? 'wall' : 'wall right';
  el.style.left = near ? '50%' : left ? off : 'auto'; el.style.right = near || left ? 'auto' : off;
  el.style.top = near ? '64%' : (18 + Math.random() * 24) + '%';
  if (cart) el.classList.toggle('ink', paperAt(near ? 0.5 : left ? 0.25 : 0.75, parseFloat(el.style.top) / 100));                 // на бумаге — тушью, на прогаре — костью
  el.hidden = false;
  // строка встаёт на место сразу вся — недописанный хвост невидим, перенос считан по целой: перо пишет по готовым строкам,
  // слова на ходу не перескакивают
  const shown = document.createElement('span'), rest = document.createElement('span'); rest.className = 'p3rest';
  el.textContent = ''; el.append(shown, rest);
  told = at ? { thing, at, cls: '', w: 0, h: 0, lift: 0 } : null; if (told) { rest.textContent = text; toldPut(el, true); }   // третье место — наверху (placeWhisper): строка уже свёрстана, целиком — в кадре и не под подписью
  let i = 0;
  const STAND = at ? Math.round(3400 / 70) : 0;            // слова места стоят те же 3,4 с, но считает их перо
  const step = () => {
    if (at && S.lookOpen) { whisperTimer = setTimeout(step, 70); return; }                 // место шепчет, а странник открыл бумагу: перо ждёт, и слова дождутся глаз
    if (++i <= text.length) { shown.textContent = text.slice(0, i); rest.textContent = text.slice(i); }
    if (i < text.length + STAND) whisperTimer = setTimeout(step, 70);
    else whisperTimer = setTimeout(() => { el.classList.add('out'); whisperTimer = setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 1600); }, at ? 0 : 3400);
  };
  step();
}
// слова места, пока они на экране: { thing — [x, y, высота] вещи на карте, at — где они сейчас (rest.js whisperSpot), cls, w, h — вид и размер, lift — насколько их
// приподняло над чужой головой }. Каждый кадр — у своей вещи (draw): слова стены граффити не уезжают со взглядом к костру и W не приписываются
let told = null;
function toldPut(el, first = false) {
  const { at } = told, cls = at.side ? (at.side < 0 ? 'side' : 'side right') : 'thing', P = $('p3'), out = el.classList.contains('out');
  if (cls !== told.cls) { told.cls = cls; el.className = cls + (out ? ' out' : ''); el.style.left = at.side < 0 ? WORDS.SIDE + '%' : 'auto'; el.style.right = at.side > 0 ? WORDS.SIDE + '%' : 'auto'; told.w = el.offsetWidth / P.clientWidth * 100 || 0; told.h = el.offsetHeight / P.clientHeight * 100 || 0; }
  const { w, h } = told, [x, y] = at.side ? [at.side < 0 ? WORDS.SIDE + w / 2 : 100 - WORDS.SIDE - w / 2, 40 + h / 2] : whisperBox(at.x, at.y, w, h), want = clearOf([x, y], w, h, wHeadBox())[1] - y;
  told.lift = first ? want : told.lift + (want - told.lift) * 0.16;
  if (!at.side) el.style.left = x.toFixed(1) + '%'; el.style.top = (y + told.lift - (at.side ? h / 2 : 0)).toFixed(1) + '%';
}
function toldStep() {
  if (!told) return; const el = $('p3whisper'); if (!el || el.hidden) { told = null; return; }
  const E = lastF, [x, y, Y] = told.thing; told.at = whisperStay([x - CX - E.eye[0], Y - E.eye[1], (y - CY) * ZS - E.eye[2]], E, told.at); toldPut(el);
}
// голова W у костра на экране — от подбородка до короны; издали мелка, и слова ей не помеха
function wHeadBox() {
  if (!live || !live.w || UND || !lastF) return null; const E = lastF, d = [live.w[0] - E.eye[0], live.w[1] + 39 - E.eye[1], live.w[2] - E.eye[2]], s = whisperSpot(d, E, 1.3), z = d[0] * E.fwd[0] + d[1] * E.fwd[1] + d[2] * E.fwd[2];
  return s.side || 475 / z / E.tanY < 3 ? null : { x: s.x, y: s.y, hw: 380 / z / E.tanX, hh: 475 / z / E.tanY };
}
// иней пишет строку тем же пером, что шёпоты, — но это запись на стене: стоит твёрдо (канон: записанное не дрожит)
function frostWrite(text, prog) {
  const el = $('p3whisper'); if (!el) return;
  clearTimeout(whisperTimer);
  if (el.className !== 'frost') { el.className = 'frost'; el.style.left = '50%'; el.style.right = 'auto'; el.style.top = '34%'; }
  el.hidden = false;
  const chars = Array.from(text), s = chars.slice(0, Math.max(1, Math.round(chars.length * prog))).join('');
  if (el.textContent !== s) el.textContent = s;
}
// дочитал — строка стоит и уходит в опись; выдохнул или ушёл — тает недописанной
function frostEnd(kept) {
  const el = $('p3whisper'); if (!el) return;
  clearTimeout(whisperTimer);
  if (!kept) el.classList.add('melt');
  whisperTimer = setTimeout(() => { el.classList.add('out'); whisperTimer = setTimeout(() => { el.hidden = true; el.className = ''; }, 1600); }, kept ? 2600 : 200);
}
// холод (U7) на шаге: дыхание и пар, опись инеем, Дежурный, печка, криосклеп, круг на инее
function coldStep(dt, moved, X, Z, area) {
  const cold = UND.P.cold(X, Z), inWD = area === 'wd';
  // пар изо рта: идёшь — выдох раз в полторы секунды, стоишь — задержано до пяти; виден только на холоде
  const exhaled = breathStep(UND.breath, dt, moved);
  if (exhaled && cold >= STEAM && !UND.ride) {
    UND.puffs.push({ t: 0, breath: true, s: 0.6 + 0.4 * cold });
    USND.breathOut(cold);
  }
  // кипяток в стакане: три минуты над ним пар (канон)
  if (UND.pouredAt >= 0 && UND.t - UND.pouredAt < DUTY.STEAM && UND.t >= UND.steamAt) { UND.steamAt = UND.t + 0.7; UND.puffs.push({ t: 0, x: U7.GLASS.x, y: U7.FLOOR + U7.REEL.h + 3.6, z: U7.GLASS.z, s: 0.45 }); }
  for (const p of UND.puffs) p.t += dt;
  UND.puffs = UND.puffs.filter(p => p.t < PUFF_LIFE);
  // опись инеем: подошёл к строке — иней пишет; увидев строку, вдыхаешь (дыхание — с начала)
  if (!UND.frost) for (const f of frostSpots()) {
    if (UND.frostDone.has(f.i) || pocket.kept.includes(f.text)) continue;
    if (Math.hypot(X - f.X, Z - f.Z) < FROST_R) { UND.frost = { i: f.i, text: f.text, X: f.X, Z: f.Z, t: 0 }; UND.breath.t = 0; USND.frostPen(); break; }
  }
  if (UND.frost) {
    const F = UND.frost, away = Math.hypot(X - F.X, Z - F.Z) > (F.i >= 0 ? FROST_R + 24 : 60);
    const r = frostStep(F, dt, { exhaled, away, cold });
    if (r === 'kept') {
      if (!pocket.kept.includes(F.text)) pocket.kept.push(F.text);
      UND.keptNow.push(F.text); savePocket(); UND.frost = null; if (F.i >= 0) UND.frostDone.add(F.i); frostWrite(F.text, 1); frostEnd(true);
      if (!UND.keptPaper) { UND.keptPaper = true; paperAfter({ name: '', look: U7_TEXT.kept }); }
    } else if (r === 'melt') { UND.frost = null; if (F.i >= 0) UND.frostDone.add(F.i); frostEnd(false); }
    else frostWrite(F.text, Math.min(1, F.t / frostTime(F.text)));
  }
  // Дежурный: на шаги встаёт без удивления и наливает кипяток — раз за спуск; ушёл надолго — сел обратно
  const ev = dutyStep(UND.duty, dt, Math.hypot(X - U7.STOOL.x, Z - U7.STOOL.z), moved);
  if (ev === 'poured') { UND.pouredAt = UND.t; paperAfter({ name: U7_TEXT.dutyName, look: U7_TEXT.pour }); USND.pour(); }
  UND.duty.k = clamp(UND.duty.k + (UND.duty.st === 'sit' ? -1 : 1) * dt / 0.6, 0, 1);
  // печка: уголёк у неё отходит — с самого тусклого до полного за двенадцать секунд; трещит рядом
  const ds = Math.hypot(X - UND.stove.X, Z - UND.stove.Z);
  if (ds < STOVE_NEAR) UND.emberT = Math.max(0, UND.emberT - dt * EMBER.FADE / STOVE_MEND);
  if (ds < 140 && UND.t >= UND.crackleAt) { UND.crackleAt = UND.t + 0.3 + Math.random() * 1.8; USND.crackle(1 - ds / 140); }
  // криосклеп: уголёк тускнеет вдвое быстрее и тикает; шёпотов нет — бумажка о тишине; на стекле кадра растёт иней
  if (inWD) {
    UND.emberT += dt;
    if (!UND.wdPaper) { UND.wdPaper = true; paperAfter({ name: '', look: U7_TEXT.silence }); }
    if (UND.t >= UND.tickAt) { UND.tickAt = UND.t + 0.5; USND.tick(emberLight(UND.emberT).k / EMBER.K); }
  }
  UND.frostScreen = clamp(UND.frostScreen + (inWD ? dt / 25 : -dt / 8), 0, 1);
  // круг на инее: наклонился к окошку саркофага и стоишь — дыхание протапливает круг; зарастает; визит — иней тоньше
  const N = U7.WIN, facing = -Math.sin(S.yaw) > 0.7;
  UND.circle = circleStep(UND.circle, dt, inWD && !moved && facing && Math.hypot(X - (N.x - 12), Z - N.z) < CIRCLE.NEAR);
  if (UND.circle >= 0.9 && !UND.circleDone) { UND.circleDone = true; pocket.wd++; savePocket(); }
}
// вечный отбой (канон): расписался в журнале учений — единственная запись за век; потом бумажка «Учения прошли успешно…»;
// навсегда — репродуктор при этом страннике не шипит, гермодверь в сторону неона открыта, снаружи задняя дверь вагона пускает
function signJournal() {
  if (!UND || pocket.signed) return;
  pocket.signed = true; savePocket(); U4_STATE.signed = true;
  openText({ name: U4_TEXT.journalName, look: U4_TEXT.journal }); papers.unshift({ name: '', look: U4_TEXT.drill });
  dropFocus(); USND.sign(); USND.hermo();
}
// ход мха на шаге (канон «Шаг по стуку сердца»): удар раз в секунду — тук-тук; спешка — бумажка раз за спуск и темнота;
// стоишь — мох растёт и шуршит
// ход крипты: небо (по часу суток), полог поднимается, ладонь ложится, тень встаёт, экскурсия в копии, река шумит под дном
// цистерны (счётчика нет: канон «внизу мира сверху нет: … ни яда»)
function cryptStep(dt, moved, X, Z, area) {
  U1_STATE.area = area;
  { const pf = area === 'orig' && palmFacing(); if (pf !== !!UND.palmF) { UND.palmF = pf; if (S.focus && S.focus.id === 'u1_palm') dropFocus(); } }
  const sk = W.skyAt(S.phase), day = skyDay(sk), night = sk.sun ? 0 : sk.moon > 0 ? 1 : 0.6;
  if (Math.abs(day - UND.sky.day) > 0.02 || night !== UND.sky.night) { UND.sky.day = day; UND.sky.night = night; const m = new Mesh(); buildSky(m, day, night); R.setModel('u1sky', m.out(), { dynamic: true }); }
  UND.skyL.k = skyLightK(day, sk.moon);
  if (UND.curtainT >= 0 && U1_STATE.curtain < 1) { UND.curtainT += dt; U1_STATE.curtain = Math.min(1, UND.curtainT / CURTAIN_UP); u1Curtain(); }
  if (UND.palm) {
    const turned = Math.abs(Math.atan2(Math.sin(S.yaw - UND.palm.yaw), Math.cos(S.yaw - UND.palm.yaw))) > 0.35, gone = Math.hypot(S.x - UND.palm.x, (S.y - UND.palm.y) * ZS) > 2.5;
    const ev = palmStep(UND.palm, dt, moved && (gone || turned) || turned);
    if (ev === 'inhale') USND.inhale();
    if (ev === 'done') { pocket.palm = { seed: UND.palm.seed, smear: UND.palm.smear }; savePocket(); UND.palm = null; }
    u1Palm();
  }
  // тень — в подлиннике: стоишь лицом к стене (стена в шаге-двух перед тобой)
  if (area === 'orig') {
    // тень ложится на ту стену, к которой стоишь лицом, — в её плоскость, напротив того места, где стоишь; голову повернул —
    // тень не поворачивается за взглядом (вещи к игроку не крутятся); уголёк в правой руке — тень левее
    const w = shadowWall(X, Z, S.yaw), k = shadowStep(UND.shade, dt, { facing: !!w && !UND.palm, moving: moved });   // пока ладонь у стены — тени нет
    if (w) UND.shadeW = w;
    const W0 = UND.shadeW, key = W0 && k > 0.01 ? [W0.id, Math.round(W0.c * 2), Math.round(k * 40)].join(':') : '';
    if (key !== (UND.shadeKey || '')) { UND.shadeKey = key; const m = new Mesh();
      if (key) buildShadow(m, (u, v) => [W0.px + W0.tx * u, U1.FLOOR + 1 + v * 0.95, W0.pz + W0.tz * u], k);
      R.setModel('u1shadow', m.out(), { dynamic: true }); }
  } else if (UND.shadeKey) { UND.shadeKey = ''; UND.shade.k = 0; UND.shade.still = 0; R.setModel('u1shadow', new Mesh().out(), { dynamic: true }); }
  if (area === 'copy' && UND.t >= UND.guideAt) { UND.guideAt = UND.t + 24; USND.guide(); }                 // экскурсия: слоги без слов, раз в 24 секунды
  const riv = area === 'cistern'; if (riv !== !!UND.riverOn) { UND.riverOn = riv; USND.river(riv); }
}
function abyssStep(dt, moved, X, Z, area) {
  const here = UND.P.heart(area), humOn = here && UND.key !== 'u6';                 // гул бездны — в граните и песчанике; в ходе мха мох ест звук
  if (humOn !== !!UND.humOn) { UND.humOn = humOn; USND.hum(humOn, Math.floor(Date.now() / 864e5)); }
  if (here !== !!UND.stillAir) { UND.stillAir = here; USND.roomDraft(!here); }        // в бездне сквозняка нет — и в звуке тоже
  const ev = heartStep(UND.heart, dt, { here, x: X, z: Z, dry: area === 'dry' });
  if (ev && UND.heart.k > 0.5) USND.heart();
  if (ev === 'line') paperAfter({ name: '', look: U6_TEXT.line });
  if (UND.key === 'u6' && growStep(UND.grow, dt, { here: true, moving: moved, x: X, z: Z }) === 'grow') USND.mossGrow();
}
// пифос (канон: вход — пасхалка, не кнопка): ночью, если задержаться у пифоса дольше, чем нужно, чтобы пройти мимо, он шепчет
// «...я мягче, чем числюсь...» — раз за ночь; после шёпота навсегда «☾ лечь»; лёжа — «☾ уснуть»: веки сходятся — ход мха
let mossLinger = 0, mossNight = false;
function pithosStep(dt, moving) {
  const T = targets.find(t => t.id === 'pithos'); if (!T) return;
  if (W.skyAt(S.phase).sun) { mossNight = false; mossLinger = 0; return; }
  if (mossNight) return;
  const d = Math.hypot(T.X - (S.x - CX), T.Z - (S.y - CY) * ZS);
  // пока читают, счёт ждёт — не идёт и не сбрасывается: шёпот пишется пером, а при открытой бумаге перо спрятано (page.html),
  // и «☾ лечь» открывалось навсегда, хотя шёпота никто не видел
  if (S.lookOpen) { if (d >= 60) mossLinger = 0; return; }
  mossLinger = d < 60 && !moving ? mossLinger + dt : 0;                               // рядом — в два роста странника
  if (mossLinger < 4) return;
  mossNight = true; mossLinger = 0; whisper(U6_TEXT.whisper, true);
  if (!pocket.mossHeard) { pocket.mossHeard = true; savePocket(); dropFocus(); }
}
const EYE_LIE = 5;                                     // глаз лежащего на дне пифоса
function lieDown(T) {
  S.lying = { t: 0, x: S.x, y: S.y, tx: S.x + (T.X - (S.x - CX)) * 0.55, ty: S.y + (T.Z - (S.y - CY) * ZS) * 0.55 / ZS };
  openText({ name: U6_TEXT.lie.title, look: U6_TEXT.lie.text }); dropFocus();
}
function sleepDown() {
  if (!S.lying || lid.v > 0 || lid.under) return;
  closeLook(); dropFocus(); lid = { v: lid.v, to: 1, sp: 1 / 1.6, say: null, go: null, under: { key: 'u6', from: 'west' } };   // «Глаза закрываются сами.» — не показывается (канон)
}
// убежище на шаге: отбой, гермодверь, второе дно у устья, канарейка и шахтёр, перо Писца, крепь
function shelterStep(dt, moved, X, Z, area) {
  const ev = offStep(UND.off, dt, { inCut: offInCut(X, Z), signed: pocket.signed, roll: UND.offRoll });
  if (ev === 'hiss') USND.speakerHiss(OFF.HISS);
  else if (ev === 'say') { USND.speakerVoice(); paperAfter({ name: '', look: U4_TEXT.off }); }
  UND.door = clamp(UND.door + (pocket.signed ? dt / 1.6 : -dt), 0, 1); U4_STATE.open = UND.door > 0.9;   // проём пускает, когда полотно отошло
  { const ic = offInCut(X, Z); if (ic !== UND.inCut) { UND.inCut = ic; if (S.focus && S.focus.id === 'u_cut_shelter') dropFocus(); } }   // у столика — дело «расписаться»
  if (deepStep(UND.deep, UND.t, dt, { near: Math.hypot(X - U4.KOLA.mouth.x, Z - U4.KOLA.mouth.z) < DEEP.NEAR, moving: moved }) === 'deep') USND.deep();
  canaryStep(UND.canary, dt, Math.random());
  const lv = clamp(1 - Math.hypot(X - U4.MINER.x, Z - U4.MINER.z) / 320, 0, 1);
  if (!UND.canary.silent && UND.t >= UND.chirpAt) { UND.chirpAt = UND.t + 0.7 + Math.random() * 2.4; if (lv > 0.04) USND.canary(lv); }
  minerStep(UND.miner, dt, { lit: inBeam(X, Z) && minerTurn(UND.miner.st, UND.miner.t) > 0.8, silent: UND.canary.silent });
  { const tk = TK !== null ? TK : S.t * 60, cyc = Math.floor((tk * 0.11 - Math.PI * 1.5) / (Math.PI * 2));   // удар — когда кайло внизу, у породы (как у формы)
    if (UND.pickCyc === null) UND.pickCyc = cyc;
    if (cyc !== UND.pickCyc) { UND.pickCyc = cyc; if (UND.miner.st === 'work' && lv > 0.04) USND.pickaxe(lv); } }
  if (UND.miner.st === 'work' && UND.t >= UND.murmurAt) { UND.murmurAt = UND.t + 8 + Math.random() * 8; if (lv > 0.04) USND.murmur(lv); }   // говорит с забоем
  if (area === 'mine' && UND.t >= UND.creakAt) { UND.creakAt = UND.t + 10 + Math.random() * 16; USND.creak(); }
  if (UND.t >= UND.whisperUntil && UND.t >= UND.penAt) { UND.penAt = UND.t + 0.22 + Math.random() * 0.2; const pv = clamp(1 - Math.hypot(X - U4.SCRIBE.x, Z - U4.SCRIBE.z) / 90, 0, 1); if (pv > 0.04) USND.pen(pv); }
}
// гербарий темноты (канон): у белой стены среза поднёс уголёк — рядом, мимо заваленного хода, раскрылась тень пиона; ещё раз —
// снял её: в кармане до первого дневного света. Одна тень за спуск
function herb() {
  if (!UND || UND.picked) return;
  if (!UND.bloom) { UND.bloom = { t: 0, z: bloomZ((S.y - CY) * ZS), y: U2.FT + 26 }; openText({ name: '', look: U2_TEXT.bloom }); USND.bloom(); }
  else { UND.bloom = null; UND.picked = true; pocket.shadow = true; savePocket(); openText({ name: '', look: U2_TEXT.herb }); USND.pick(); }
  dropFocus();
}
// положил тень цветка на вещь изнанки: на минуту она «верхняя» — тёплая, дневная, отвечающая (канон): свет у неё и её слово
// Онкало: плита и кожух — живые формы (меняются от дела странника)
function onkModels() {
  const a = new Mesh(); buildOnkPlate(a, U4.FLOOR, ONK_STATE.polish); R.setModel('onkplate', a.out(), { dynamic: true });
  const b = new Mesh(); buildOnkCover(b, U4.FLOOR, ONK_STATE.covered); R.setModel('onkcover', b.out(), { dynamic: true });
}
// коснуться плиты: раз за спуск; штрихи светлеют (в каноне «Её уже не читают» — не читают, а трогают); бумажки нет
function touchPlate() {
  if (!UND || UND.touched) return;
  UND.touched = true; pocket.onk = Math.min(99, pocket.onk + 1); savePocket();
  ONK_STATE.polish = pocket.onk; onkModels(); USND.rub(); dropFocus();
}
// снять кожух: под ним знак 2007 года; под кожухом тихо — бумажки нет, кожух лежит рядом до конца спуска
function uncover() {
  if (!UND || !ONK_STATE.covered) return;
  ONK_STATE.covered = false; onkModels(); USND.clank(); dropFocus();
}
// стена подлинника, к которой стоишь лицом (стены — по осям): её плоскость (чуть перед неровной кладкой), касательная
// и точка напротив странника, сдвинутая влево от руки с угольком; null — к стене не лицом или далеко
function shadowWall(X, Z, yaw) {
  const O = U1.ORIG, fx = -Math.sin(yaw), fz = Math.cos(yaw), cand = [];
  if (fx < -0.6) cand.push({ id: 'w', d: X - O.x0, nx: 1, nz: 0 }); if (fx > 0.6) cand.push({ id: 'e', d: O.x1 - X, nx: -1, nz: 0 });
  if (fz < -0.6) cand.push({ id: 'n', d: Z - O.z0, nx: 0, nz: 1 }); if (fz > 0.6) cand.push({ id: 's', d: O.z1 - Z, nx: 0, nz: -1 });
  const c = cand.filter(q => q.d > 0 && q.d <= 26).sort((a, b) => a.d - b.d)[0]; if (!c) return null;
  const tx = -c.nz, tz = c.nx, lx = fz, lz = -fx;                                    // касательная к стене; «влево» от взгляда (вправо — (−fz, fx))
  const along = c.nx ? Z : X, lo = c.nx ? O.z0 + 12 : O.x0 + 12, hi = c.nx ? O.z1 - 12 : O.x1 - 12; let cc = Math.max(lo, Math.min(hi, along + 7 * (c.nx ? lz : lx)));
  if (c.id === 'n') { const Cu = U1.CURTAIN, a = Cu.x0 - 9, b = Cu.x1 + 9; if (cc > a && cc < b) cc = cc - a < b - cc ? a : b; }   // в проёме полога тени лечь не на что — на камень рядом
  const wallX = c.id === 'w' ? O.x0 + 1.1 : c.id === 'e' ? O.x1 - 1.1 : null, wallZ = c.id === 'n' ? O.z0 + 1.1 : c.id === 's' ? O.z1 - 1.1 : null;
  return { id: c.id, c: cc, px: wallX !== null ? wallX : cc, pz: wallZ !== null ? wallZ : cc, tx, tz };
}
// дело рукой: вещь в шаге-другом (физические дела бездны — не через зал)
const reach = (T, r) => Math.hypot(T.X - (S.x - CX), T.Z - (S.y - CY) * ZS) < r;
const reach3 = (T, r) => reach(T, r) && Math.abs(T.Y - S.camY) < r;                 // и по высоте: с дна цистерны на площадку не дотянуться
// ход крипты: полог, ладонь, тень, небо — живые формы
function u1Curtain() { const m = new Mesh(); if (U1_STATE.niche) buildCurtain(m, U1_STATE.curtain); R.setModel('u1curtain', m.out(), { dynamic: true }); }
function u1Palm() { const m = new Mesh(); if (U1_STATE.niche) { if (pocket.palm) buildPalm(m, pocket.palm.seed, 1, pocket.palm.smear); else if (UND && UND.palm) buildPalm(m, UND.palm.seed, UND.palm.t / PALM.HOLD, 0); } R.setModel('u1palm', m.out(), { dynamic: true }); }
// полог поднимают медленно, со звуком тяжёлой ткани; до конца спуска он поднят (в новый спуск снова опущен)
function liftCurtain() { if (!UND || UND.curtainT >= 0) return; UND.curtainT = 0; USND.cloth(); dropFocus(); }
// ладонь: близко к пустому месту и лицом к стене
function palmFacing() {
  const X = S.x - CX, Z = (S.y - CY) * ZS, dx = U1.PALM.x - X, dz = U1.PALM.z - Z, d = Math.hypot(dx, dz);
  return d < PALM.NEAR && (-Math.sin(S.yaw) * dx + Math.cos(S.yaw) * dz) / Math.max(d, 1e-3) > PALM.FACE;
}
function palmStart() { if (!UND || pocket.palm || UND.palm) return; S.vx = 0; S.vz = 0; lookPend.x = 0; lookPend.y = 0; UND.palm = { t: 0, seed: Math.floor(Math.random() * 1e6), x: S.x, y: S.y, yaw: S.yaw, smear: 0 }; USND.exhale(); dropFocus(); }   // встал — по инерции не смазать
function layShadow(T) {
  if (!UND || !pocket.shadow || !T) return;
  pocket.shadow = false; savePocket();
  UND.upper = { id: T.id, t: UPPER, light: { X: T.X, Y: T.Y + 4, Z: T.Z, r: 80, k: 1, fire: true, breath: 0.1, flicker: 0.15, ph: 0.2, indoor: true } };
  UND.whisperUntil = UND.t + 1; closeLook(); dropFocus(); whisper(upperAnswer(T), true); USND.lay();   // бумажка из очереди — после шёпота
}
// катакомбы на шаге: схрон, машинистка, тень пиона, далёкое пение, диггеры
function cataStep(dt, moved, X, Z, area) {
  // схрон: неподвижный взгляд у полки (лицом на юг) проявляет шов тайника; кто знает, где, — быстрее
  const ev = cacheStep(UND.cache, dt, { near: cacheNear(X, Z), facing: Math.cos(S.yaw) > CACHE.FACE, moving: moved, known: pocket.cache });
  if (ev === 'brick') USND.brick();
  else if (ev === 'open') { U2_STATE.open = true; if (!pocket.cache) { pocket.cache = true; savePocket(); } USND.shelf(); }
  // машинистка стучит (за закрытой полкой — глухо: тайник слышно раньше, чем видно); постоишь за спиной — протянет копию
  const tv = typistStep(UND.typist, dt, { behind: typistBehind(X, Z), moving: moved });
  if (tv === 'give') { UND.copy = true; pocket.copies++; savePocket(); USND.paper(); }
  const lv = clamp(1 - Math.hypot(X - U2.TYPIST.x, Z - U2.TYPIST.z) / 260, 0, 1) * (U2_STATE.open || area === 'press' ? 1 : 0.35);
  if (UND.typist.st !== 'offer' && UND.t >= UND.keyAt) { UND.keyAt = UND.t + 0.09 + Math.random() * 0.13; if (lv > 0.02) USND.typeKey(lv); }
  if (UND.typist.st !== 'offer' && UND.t >= UND.lineAt) { UND.lineAt = UND.t + TYPIST.LINE; if (lv > 0.02) USND.typeDing(lv); }
  // тень пиона дышит, пока уголёк рядом; отошёл дальше семидесяти точек — гаснет (канон)
  if (UND.bloom) { UND.bloom.t += dt; if (area !== 'cut' || Math.hypot(X - U2.CUT.x, Z - UND.bloom.z) > BLOOM.FAR) UND.bloom = null; }
  // далёкое пение из глубины; за завалом смеются диггеры
  if (UND.t >= UND.choirAt) { UND.choirAt = UND.t + 25 + Math.random() * 30; USND.choir(area === 'gallery' ? 0.6 : 0.3); }
  if (UND.t >= UND.laughAt) { UND.laughAt = UND.t + 30 + Math.random() * 40; if (area === 'cut' || area === 'west') USND.laugh(Z < -40 ? 0.6 : 0.3); }
}
// изнанка на шаге: место (поезд, холод), порог, стук в ответ, капель, шёпоты
function underStep(dt, moved) {
  UND.t += dt; UND.emberT += dt; lidsStep();
  const P = UND.P, X = S.x - CX, Z = (S.y - CY) * ZS, area = P.area(X, Z);
  if (UND.key === 'u5') {
    const fz = Math.cos(S.yaw);                                                       // взгляд вдоль Z: к путям — плюс
    const ev = trainStep(UND.train, dt, { platform: area === 'platform', back: fz < -0.5, moving: moved || UND.ride, ticket: pocket.ticket });
    if (ev === 'come') USND.trainCome(pocket.ticket, TRAIN.PASS);
    else if (ev === 'gone') USND.trainStop();
    else if (ev === 'ticket') { paperAfter({ name: '', look: U5_TEXT.pass }); const m = new Mesh(); buildTicket(m); R.setModel('ticket', m.out(), { dynamic: true }); }
    else if (ev === 'ride') rideToWell();
    UND.shake = UND.train.pass > 0 ? Math.sin(Math.PI * UND.train.pass / TRAIN.PASS) : UND.ride ? 1 : 0;
  } else if (UND.key === 'u7') coldStep(dt, moved, X, Z, area);
  else if (UND.key === 'u2') cataStep(dt, moved, X, Z, area);
  else if (UND.key === 'u4') { ONK_STATE.area = area; shelterStep(dt, moved, X, Z, area); }
  else if (UND.key === 'u1') cryptStep(dt, moved, X, Z, area);
  if (UND.P.heart) abyssStep(dt, moved, X, Z, area);                                 // бездна: ход по стуку сердца (ход мха, зал Онкало, …)
  if (UND.upper) { UND.upper.t -= dt; if (UND.upper.t <= 0) UND.upper = null; }   // «верхняя» вещь — минуту
  if (papers.length && !papersHeld()) openText(papers.shift());                     // отложенная бумажка — когда дописана строка
  if (UND.greetAt >= 0) {
    const s = UND.t - UND.greetAt;
    if (!UND.inhaled && s >= GREET.INHALE) { UND.inhaled = true; USND.inhale(); }
    if (!UND.greeted && s >= GREET.LINE) { UND.greeted = true; paperAfter({ name: '', look: U5_TEXT.greet }); }
  }
  if (UND.answerAt && UND.t >= UND.answerAt) { UND.answerAt = 0; USND.answer(); }
  if (UND.t >= UND.drip) { UND.drip = UND.t + 7 + Math.random() * 14; if (!UND.P.drip || UND.P.drip(area)) USND.drip(); }
  // шёпот ждёт бумагу (прогоны UX 21.12, У10): начатый при открытой, он писался и таял скрытым — и терялся насовсем
  if (UND.t >= UND.whisperAt && !UND.ride && UND.train.pass <= 0 && !UND.frost && !S.lookOpen) {
    const lines = P.whispers(area);                                                   // в криосклепе и у труб — тишина
    if (lines && lines.length) whisper(lines[Math.floor(Math.random() * lines.length)], !UND.greeted);
    UND.whisperAt = UND.t + (lines ? WHISPER.MIN + Math.random() * (WHISPER.MAX - WHISPER.MIN) : 4);
  }
}

// ── кадр подстраивается под окно: точка кадра — целое число точек экрана, растр не мнётся ──
let pix = 3;
let safeTop = 0, cssPx = 1;                              // вырез экрана сверху и точка листа — в точках кадра
function resize() {
  const dpr = window.devicePixelRatio || 1, host = $('p3');
  const dw = Math.max(1, Math.round(host.clientWidth * dpr)), dh = Math.max(1, Math.round(host.clientHeight * dpr));
  // телефону с плотным экраном — точка не мельче двух: у SE 2020 (750×1334) мера округлялась до одной, и кадр был вчетверо тяжелее, чем у айфона 11, — его
  // картину браузер и отбирал (слово автора 28.12). Уже отбирали — ещё на ступень крупнее
  pix = dotOf(dw, dh, dpr, { fine: S.fine, touch: TOUCH, thrift: black.thrift });
  if (STAGE) pix = Math.max(1, pix + STAGE.dot);          // дальним рядам — точка крупнее (stageui.js)
  const w = Math.ceil(dw / pix), h = Math.ceil(dh / pix), cv = $('p3c');
  cv.style.width = (w * pix / dpr) + 'px'; cv.style.height = (h * pix / dpr) + 'px';
  { const dc = $('p3dream'); if (dc) { dc.width = w; dc.height = h; dc.style.width = cv.style.width; dc.style.height = cv.style.height; } }   // слой сна — в тех же точках кадра
  if (R) R.resize(w, h);
  if (S.busy && S.fall) { const dc = $('p3dream'); if (dc) drawFallWords(dc.getContext('2d'), dc.width, dc.height, FALL_SAY, 1); if (dc && S.fall.elem === PAGE) nightUnder(dc.getContext('2d'), dc.width, dc.height); }   // дом после падения собирается, кадр не рисуют — а холст чист: подпись ставим сами
  safeTop = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0) * dpr / pix; cssPx = dpr / pix;
}
// ── W у огня: куда он садится лицом, где огонь и кости в его осях ──
// w и fire — места в сцене, yaw0 — как он стоит. Садится так, чтобы огонь был чуть справа от лица (SIT.FACE)
// земля вокруг фигуры — в её осях: (x, z) от её места при повороте yaw → насколько там выше или ниже (jester.js: башмаки лежат по склону)
const footing = (X, Y, Z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (x, z) => groundY(CX + X + x * c + z * s, CY + (Z - x * s + z * c) / ZS) - Y; };
function wSeat(w, fire, yaw0) {
  const aF = Math.atan2(fire[0] - w[0], fire[2] - w[2]);
  let turn = aF + SIT.FACE - yaw0; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const y = yaw0 + turn, c = Math.cos(y), sn = Math.sin(y), dx = fire[0] - w[0], dz = fire[2] - w[2];
  return { turn, fire: [dx * c - dz * sn, fire[1] - w[1], dx * sn + dz * c], pile: [SIT.PILE[0] * c + SIT.PILE[2] * sn, -SIT.PILE[0] * sn + SIT.PILE[2] * c] };   // кости — сдвиг на карте (x, z)
}
// куда W поворачивает голову (в осях тела, не дальше 0,7): у огня — к огню, с ножом — к ножу, иначе — прямо перед собой
function wHeadWant(J, yaw, aFire, near) {
  let a = 0;
  if (sitOf(J) > 0.5) a = aFire - yaw;
  else if (balOf(J) > 0.5) a = Math.atan2(BAL.HOME[0], BAL.HOME[2]) * 0.6;
  // жонглирует: к подошедшему поворачивает голову немного (слово автора: «шут может немного крутить головой»); занятия не
  // меняет, ушёл — голова выпрямляется сама, не опускается
  else if (near && near.d < 90) { let d = near.a - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < 1.4 ? clamp(d * 0.4, -0.35, 0.35) : 0; }
  else return 0;
  return clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.7, 0.7);
}
// огонь вздыхает, когда в него падает кость: множитель его света на полторы секунды
function tossFlare(J, tk) {
  if (J.tossAt === null || J.tossAt === undefined) return 1;
  const u = tk - (J.tossAt + SIT.TOSS_REL + SIT.TOSS_FLY);
  return u >= 0 && u < 90 ? 1 + 0.22 * (1 - u / 90) * Math.min(1, u / 6) : 1;
}

// ── свет суток: направление — по тени игры (world/sky.js shadowAt): тень на карте ложится туда же и той же длины ──
// Под флагами проб (?sky=bone, ?dusk=1 — proto3d/sky.js) запись света правится поверх прежнего счёта; без флагов — он сам
let sunClock = 0;                                       // последний шаг часов второго солнца (road_p9.js)
function skyLight() { const L = skyLight0(); return SKY_PROBE ? skyProbe(L, W.skyAt(S.phase), SKY_PROBE) : L; }
function skyLight0() {
  const sk = W.skyAt(S.phase), sh = W.shadowAt(S.phase);
  let dir = V3.norm([-sh.dx, 1, -ZS * sh.dy]);
  // ?lit=1 (стенд) — свет от смотрящего: рассмотреть форму, которая стоит к солнцу спиной. В игре не задаётся
  if (!GAME && qn('lit', 0) > 0) dir = V3.norm([Math.sin(S.yaw) * 0.8 - Math.cos(S.yaw) * 0.45, 0.75, -Math.cos(S.yaw) * 0.8 - Math.sin(S.yaw) * 0.45]);
  if (sk.sun) {
    const k = smooth(sk.sun.elev / 0.12);
    return { dir, sun: 0.75 * k, amb: 0.30, night: false, moon: 0, day: 1, haze: 0.12 * (1 - k), fogLum: 0.55 * (1 - k) + 0.03 * k, fogD: 2200 + 2800 * k, stars: 0, disc: Math.cos(0.035), name: sk.name, time: timeOf(sk.sun.elev, sh.dx), az: sk.sun.az, el: sk.sun.elev };
  }
  const m = sk.moon;                                       // 0 — ещё светло, 1 — ночь
  return { dir, sun: 0.24 * m, amb: 0.30 - 0.19 * m, night: m > 0.5, moon: m, day: daylightOf(sk), haze: 0.12 * m, fogLum: 0.03, fogD: 2200 - 800 * m, stars: 0.16 * smooth((m - 0.4) / 0.6), disc: Math.cos(0.03), name: sk.name, time: 'ночь' };
}

// ── ход: вязкий, как в игре (разгон и остановка не сразу), в гору медленнее ──
const keys = new Set();
// клавиши, которые держали, когда упали: их автоповтор дома не ходит и не будит — до нового нажатия (просыпаются девять секунд, а
// зажатая W поднимала с кровати в первую же)
const staleKeys = new Set();
const stick = { on: false, id: -1, x0: 0, y0: 0, dx: 0, dy: 0 };
const lookTouch = { id: -1, x: 0, y: 0 };
// на телефоне взгляд вязкий (слово автора 18.12: «на телефоне будто резкая чувствительность, сделай более вязкой»): палец
// не крутит камеру сам, а копит поворот, и камера догоняет его с задержкой; отпустил — доворачивает плавно, как сквозь воду
const lookPend = { x: 0, y: 0 }, LOOK_TOUCH = { K: 0.0036, LAG: 0.17 };
// проснуться сразу (не в первый раз): муть и шатание сходят за полсекунды
// сколько просыпаться: в первый раз — долго, потом коротко; первое пробуждение в развалинах — тоже не вдруг
function wakeNow() { filHome(); const slow = HST.gone && !burnMem.woke; if (HST.gone) noteWoke(); return { t: 0, len: HST.first ? WAKE.FIRST : slow ? WAKE.RUIN : WAKE.AGAIN, first: HST.first, slow }; }
function wakeSkip() { if (S.wake && ((!S.wake.first && !S.wake.slow) || S.wake.t > 3)) S.wake.t = Math.max(S.wake.t, S.wake.len - 0.5); }
// до открытия глаз на экране ни строки, ни кнопок (слово автора 29.10); в падении — тоже: на кадре только подпись
function curtain() { const w = !!S.wake || !!S.fall, el = $('p3'); if (el.classList.contains('waking') !== w) { el.classList.toggle('waking', w); document.documentElement.classList.toggle('p3wake', w); if (w) closeLook(); } }
// дом за шаг: веки, дверь, ботинки, следы
function houseStep(dt) {
  if (S.wake) { S.wake.t += dt; if (S.wake.t >= S.wake.len) { S.wake = null; if (HST.first) { HST.first = false; saveWoke(); hintSet('walk', true); hintSet('look', true); } } }
  curtain();
  const A = HST.at;
  if (!A) { HST.inside = false; return; }
  const hx = (S.x - A.gx) / A.k, hz = (S.y - A.gy) * ZS / A.k, was = HST.inside;
  HST.inside = S.vol && houseInside(hx, hz);
  if (was && !HST.inside && (hz > 0 || HST.gone)) { HST.boots = false; HST.shod = true; if (edgeMem.spill) { edgeMem.spill = null; saveEdge(); } }   // вышел — значит, обулся; песок в следующий раз не ждёт
  HST.near = Math.hypot(hx, hz + 15) < 60;
  HST.dist = Math.hypot(hx - 5, hz + 1);
  // следы в пыли убраны (слово автора 13.12: «они отвлекают»)
  if (HST.want === 1 && HST.door > 0.5 && Math.hypot(hx, hz + 0.5) > 34) HST.want = 0;   // ушёл далеко — дверь прикрылась
  HST.door += clamp(HST.want - HST.door, -dt / 0.8, dt / 0.8);
}
// ── шов между зонами (seam.js): кадр распускается на ходу → изнанка, пока мир собирается → сборка на ходу ──
function seamStart(kind) {
  seam = { kind, stage: 'unravel', k: 0, t: 0, clock: 0, med: mediumHere(), medTo: null, to: null, plate: plateNow(), pat: patOf(ringQ()) };
  if (shell && SEAM[kind].sound) shell.seam('start', { kind });
}
// такты на ходу; true — распустился, мир пошёл собираться (шаг кончается тут)
function seamStep(dt) {
  dt *= seamPace(Math.hypot(S.vx, S.vz));                                                  // бежит — и эпоха меняется на бегу: по дороге шов занимает столько же
  const P = SEAM[seam.kind];
  seam.clock += dt; seam.t += dt;
  if (seam.stage === 'unravel') {
    const z = zoneOf(S.x, S.y), away = seam.kind === 'recenter' || seam.kind === 'hold' || z.ring !== curZone.ring || z.side !== curZone.side;
    seam.k = clamp(seam.k + (away ? dt : -2 * dt) / P.unravel, 0, 1);
    if (!away && seam.k <= 0) { seam = null; if (shell) shell.seam('cancel', {}); return false; }   // шагнул назад — кадр стянулся
    if (seam.k < 1) return false;
    const was = seam.kind, next = seamKind(curZone, z); if (next === 'recenter' && (S.lookOpen || talk || HST.inside || (seam.home && houseSeen()))) { if (seam.home) houseWait = S.t + HOUSE_REST; seam = null; return false; }   // открыл бумагу, пока мир собирался пересобраться, — подождёт
    seam.kind = was === 'hold' && next === 'recenter' ? was : next;           // пока распускался, мог уйти дальше — шов по тому, где стоит
    if (shell && !SEAM[was].sound && SEAM[seam.kind].sound) shell.seam('start', { kind: seam.kind });
    seam.to = z; seam.stage = 'under'; seam.t = 0;
    if (!moveTo({ x: S.x, y: S.y }, false, true)) { seam = null; if (shell) shell.seam('cancel', {}); return false; }
    return true;
  }
  if (seam.stage === 'assemble' && seam.t >= P.assemble) seam = null;
  return false;
}
// изнанка: мир собирается — шага нет, изнанка печатается поверх последнего кадра; собрался и срок вышел — ткань встаёт ребром,
// и за ребром уже новое место
function seamUnder(dt) {
  nodUi(0);                                                 // веки на шве раскрыты: часы мира стоят, и закрывший их не раскрыл бы
  const P = SEAM[seam.kind], turn = CALM && P.turn ? 0.06 : P.turn;
  seam.clock += dt; seam.t += dt;
  if (!S.busy && seam.t >= (seam.hold || P.under) && seam.close === undefined) seam.close = 0;   // hold — пока звучат ступени (carttrip.js)
  if (seam.close !== undefined) {
    seam.close += turn ? dt / (turn * 0.5) : 1;
    if (seam.close >= 1) {
      seam.stage = 'assemble'; seam.t = 0; seam.close = undefined; seam.medTo = cart ? mediumOf(0) : UND ? mediumByName(UND.P.medium(UND.P.area(S.x - CX, (S.y - CY) * ZS))) : mediumHere();   // к тому носителю, что будет и после шва: у кромки огня он уже плывёт
      seam.patTo = UND || cart ? PAT0 : patOf(ringQ());
      if (cart && cart.game) cartOn();
      if (shell && SEAM[seam.kind].sound) shell.seam('arrive', UND || cart ? { under: true } : { ring: curZone.ring, side: curZone.side, kind: seam.kind });
      return;
    }
  }
  if (!lastF) return;
  const f = seamFrame(seam, CALM), tku = lastF.tick + seam.t * 60;
  setMed(seam.med, seam.med, seam.pat, seam.pat);
  // пластина на изнанке — прежняя (из последнего кадра), но живёт дальше: волоски и приводка — по часам шва
  R.post({ ...lastF, tick: tku, seam: f.u, wake: f.wake, glitch: f.glitch, med: medBuf, medLine: 1, mis: misregAt(lastF.plate, tku), scr: CALM ? null : scratchUniforms(lastF.plate, tku / 60, R.w, R.h, plateK()) });
}
function setMed(a, b, pa = PAT0, pb = PAT0) { medBuf.set(a, 0); medBuf.set(b, 8); patBuf.set(pa || PAT0, 0); patBuf.set(pb || PAT0, 4); }
// пластина (plate.js) — по кольцу, где собран мир, как носитель (?med= — и она тоже); на шве — прежняя, а за сборку
// плавно переходит к новой; внизу — как было до пластины. Ячейку и кромку мерим кадром: k — сторона кадра к плоской игре
const plateK = () => Math.sqrt(R.w * R.h / (640 * 360));
function plateNow() {
  const now = UND ? plateUnder() : plateOf(ringQ(), plateK());
  if (!seam || !seam.plate) return now;
  return seam.stage === 'assemble' ? plateMix(seam.plate, now, smooth(seam.t / SEAM[seam.kind].assemble)) : seam.plate;
}
// лист по часу (proto3d/sheet.js): час сменился (закат, ночь, рассвет, день) — ближние постройки перепечатываются по одной-две
// за кадр, ближние первыми; дальние — когда к ним подойдут. Точки ламп издалека гаснут с часом сразу: дальнюю карточку
// ещё не перепечатали, а днём окно не светит
function sheetStep(eye) {
  const hour = hourOf(S.phase), dt = Math.max(0, Math.min(0.1, S.t - sheet.t)); sheet.t = S.t;
  if (hour !== sheet.hour) { sheet.hour = hour; sheet.points(hour); }
  const t0 = performance.now(); let n = 0;
  for (const c of due(sheet.cards, hour, eye[0], eye[2])) {
    if (n && performance.now() - t0 > SHEET.MS) break;
    sheetPut(c, printCard(sheet.ctx, c, S.phase, W.setCtx), sheet.AD, sheet.AS, sheet.tex, sheet.light, true);
    n++;
  }
  if (n) { sheet.printed += n; sheet.ms = Math.max(sheet.ms, performance.now() - t0); }
  // свет перепечатанной лампы разгорается и гаснет за SHEET.FADE секунд (сила k — от своей, k0): мир дышит медленно, вспышек нет
  let gone = false;
  for (const L of lights) if (L.fade !== undefined) {
    L.fade = clamp(L.fade + (L.off ? -dt : dt) / SHEET.FADE, 0, 1); L.k = L.k0 * L.fade;
    if (L.off && !L.fade) gone = true;
  }
  if (gone) lights = lights.filter(L => !(L.off && !L.fade));
  if (n || gone) sheet.points(hour);
}
// оттиск карточки — в данные листа и в текстуру: изменённые точки — в уровень 0, мипы — только в их рамке; свет — по новому
// оттиску. Оттиск тот же — ничего не трогается. soft — на ходу: новый свет разгорается с нуля, ушедший гаснет (при сборке — сразу)
function sheetPut(c, cell, AD, AS, tex, light, soft = false) {
  const r = changed(AD, AS, c.slot, cell);
  if (!r) return;
  intoSheet(AD, AS, c.slot, cell);
  R.updateTexture(tex, cut(AD, AS, r), r.x, r.y, r.w, r.h, 0);
  for (const m of mipsOf(AD, AS, AS, r.x, r.y, r.w, r.h)) R.updateTexture(tex, m.data, m.x, m.y, m.w, m.h, m.level);
  const old = lights.filter(L => L.card === c);
  lights = lights.filter(L => L.card !== c); light(c);
  if (!soft) return;
  const now = lights.filter(L => L.card === c);
  for (const L of now) { L.k0 = L.k0 ?? L.k; if (!old.includes(L)) L.fade = 0; L.off = false; }
  for (const L of old) if (!now.includes(L)) { L.k0 = L.k0 ?? L.k; L.fade = L.fade ?? 1; L.off = true; lights.push(L); }
}
// ?seam=такт:доля — такт шва на снимке пробы: unravel:0.8, turn:1.3 (поворот 0…2), under:0.7 (нити изнанки), assemble:0.3
function seamShow(q) {
  const k = clamp(q.k, 0, 2), u = [0, 0, 0, S.t];
  if (q.stage === 'assemble') return seamFrame({ kind: 'ring', stage: 'assemble', t: clamp(k, 0, 1) * SEAM.ring.assemble, clock: S.t });
  if (q.stage === 'unravel') u[0] = clamp(k, 0, 1);
  else if (q.stage === 'turn') { u[2] = k; u[0] = k < 0.5 ? 1 : 0; u[1] = k > 0.5 && k < 1.5 ? 1 : 0; }
  else { u[2] = 1; u[1] = clamp(k, 0, 1); }
  return { u, wake: [0, 1, 1, 1], glitch: 0, medLine: 1 };
}
// ── ПОКОЙ НАВЕРХУ (rest.js; правила — weave/REST_SOUND_2026-12-28.md §1) ── стоящему мир отвечает: место шепчет, кадр сходится у вещи (draw), на стекле
// растёт мох, под ногами — строка, вдали — звук; дальше — тишина. Проходящему отзываются тихие вещи.
// ?rest=сек — счёт начинается с этого числа (снимки; с ?tk= он стоит), ?whisper=1 — шёпот без паузы
const REST_Q = Math.max(0, qn('rest', 0)), WHISPER_Q = qn('whisper', 0) > 0, GAZE_ON = !CALM && TK === null && Q.get('fov') === null;
const SAYS = W.locations.filter(l => WHISPERS[l.id] && Number.isFinite(l.x)), QUIET = W.locations.filter(l => l.quiet && Number.isFinite(l.x));   // места, что шепчут, и тихие вещи: считаны один раз
setSeen(id => lookCount(id) > 0 || wasUsed(id));         // строка о месте — только тому, кто его осмотрел или что-то там делал
let rest = makeRest(REST_Q), gaze = makeGaze(), said = { end: -Infinity, id: null };   // said — прошлый шёпот: когда кончился и какое место шептало
// сон, падение, шов, сборка, изнанка, карта, веки сходятся, заглавная — покоя нет. Мир тихо пересобрали под стоящим (горит городок: кадр только замер) —
// счёт ждёт, как за бумагой: кто смотрит на пожар, тот и стоит дольше всех
const quietSwap = () => !!seam && seam.kind === 'hold';
const restOff = () => S.held || hand.t >= 0 || !!S.wake || !!S.fall || !!cart || !!UND || lid.to > 0 || ((S.busy || !!seam) && !quietSwap());
const restNew = t => { const moss = rest.moss; rest = makeRest(t); rest.moss = Math.max(rest.moss, moss); gaze = makeGaze(); };   // мир сменился, стекло — то же: мох с него сходит сам
const whispering = () => { const el = $('p3whisper'); return !!el && !el.hidden; };
// после хода странника: going — идёт сам; лента тянет, подол Сола двигает — тоже не покой, поэтому скорость берётся и по следу. За бумагой, в разговоре и
// за строкой записки (Ё) счёт ждёт
// подлинник идёт или красный полдень: мир слушает — ни шёпота, ни строки покоя, ни дальнего голоса, ни письма; и мох на стекле ждёт: кто остановился смотреть, тому не заслоняют
const skyHush = () => SKYG.WX.isFirst() || SKYG.WX.skyNow.noon >= 0;
function restTick(dt, going) {
  if (THEATER.reh) going = true;                          // на репетиции сидят подолгу: мох на стекле, шёпоты мест и сон подождут
  const v = Math.max(Math.hypot(S.vx, S.vz), rest.at && dt > 0 ? Math.hypot(S.x - rest.at[0], (S.y - rest.at[1]) * ZS) / dt : 0); rest.at = [S.x, S.y];
  quietTick(v > REST.SPEED); if (whispering() && !UND) said.end = S.t;                    // шёпот ещё на экране — чей бы ни был (места, мха у пифоса, W у огня): срок следующего — с его конца
  const ev = restStep(rest, TK === null ? dt : 0, { off: restOff(), still: !going && v <= REST.SPEED, wait: S.lookOpen || sheetOn() || !!talk || isLiaisonOpen() || quietSwap() || skyHush() }); if (!ev) return;
  if (ev.whisper && !whispering() && !rest.line) rest.whispered = placeWhisper();
  if (ev.line && !whispering()) { restSay(rest, pickIdle(ringAt(S.x, S.y) >= RINGS)); if (rest.line) announce(rest.line.text); }         // слова ленты — в девятом кольце, у огня края и за ним
  if (ev.far) { rest.called = true; if (ringAt(S.x, S.y) <= RINGS && !(burnAt(S.x, S.y) < burnNow())) OSND.far(zoneOf(S.x, S.y).ring, sideOf(S.x, S.y), HST.inside && !HST.gone ? 1 - 0.55 * HST.door : 0); }                       // за огнём края и на пепле звучать некому
}
// место шепчет: то, что под рукой, — по карте мира, а не по вещи: место сгорело, а шёпот остался. Ночью — только у чужого света; у пифоса ночью шепчет
// мох (pithosStep) — место молчит и соседям его не перебивает
function placeWhisper() {
  const E = lastF; if (AIR.noon > 0 || SKYG.WX.isFirst()) return false;                      // в полдень и под подлинником шёпоты молчат: мир слушает
  if (!E || S.t - said.end < (WHISPER_Q ? 0 : REST.GAP) || mossLinger > 0 || (HST.inside && !HST.gone)) return false;
  const sky = W.skyAt(S.phase), F = burnNow(), shines = L => L.k > 0 && !L.off && !L.indoor && !(L.burn !== undefined && F > L.burn) && !(L.who && L.who.left);
  const lit = l => lights.some(L => shines(L) && Math.hypot(L.X + CX - l.x - l.w / 2, L.Z + (CY - l.y - l.h / 2) * ZS) <= REST.LIGHT);
  const l = placeAtHand(SAYS, S.x, S.y, S.focus && S.focus.id, q => q.id !== said.id && (q.id !== 'pithos' || !!sky.sun) && (!(sky.moon > 0.5) || lit(q))); if (!l) return false;
  // где вещь стоит в сцене: слова — сразу над ней; у высокой (точка взгляда — от пятнадцати единиц) — над глазами, поверх голов и огня
  const T = targets.find(t => t.id === l.id && !t.room && (!t.shown || t.shown())), X = T ? T.X : l.x + l.w / 2 - CX, Z = T ? T.Z : (l.y + l.h - CY) * ZS, g = groundY(X + CX, Z / ZS + CY), high = S.camY + 0.22 * Math.hypot(X + CX - S.x, Z + (CY - S.y) * ZS), up = T ? T.Y - g : 7, Y = (up < 15 ? Math.min(high, g + 2 * up + 4) : high) + (l.id === 'theater' && S.seated ? 12 : 0);          // со скамьи сцена близко: слова — над шляпами, в небе
  whisper(WHISPERS[l.id], false, whisperSpot([X - E.eye[0], Y - E.eye[1], Z - E.eye[2]], E), [X + CX, Z / ZS + CY, Y]); said = { end: S.t, id: l.id }; return true;
}
// тихая вещь отзывается проходящему (src/world/quietSound.js): ног — четыре раза в секунду, снаружи; осмотренная и сгоревшая молчат
const quietHeard = new Map(); let quietAt = 0, quietLast = -Infinity;
function quietTick(walks) {
  if (S.t >= quietAt && S.t - quietAt < 0.25) return; quietAt = S.t; if (!walks || UND || cart || HST.inside) return;
  const near = QUIET.filter(l => Math.abs(l.x + l.w / 2 - S.x) < 400 && Math.abs(l.y + l.h - S.y) < 400); if (!near.length) return;
  const now = S.t * 60, q = quietVoice(near, S.x, S.y, now, id => lookCount(id) > 0 || burntId(id), quietHeard, quietLast); if (!q) return;
  const l = q.l; quietHeard.set(l.id, now); quietLast = now;
  OSND.quiet(q.kind, q.v, OSND.panOf((l.archDraw ? l.archX : l.x + l.w / 2) - S.x, ((l.archDraw ? l.archGy : l.y + l.h) - S.y) * ZS, S.yaw) * SIDE);
}
// стекло — своим кругом кадров, а не с шагом мира: на шве и пока мир собирается, кадр замер, а мох с него сходит. Растёт и отступает мох, проступает и
// гаснет строка под ногами
function glassLoop() {
  let last = performance.now();
  const turn = now => { restGlass(Math.max(0, Math.min(0.1, (now - last) / 1000))); last = now; requestAnimationFrame(turn); };
  requestAnimationFrame(turn);
}
let mossAll = null, mossJob = null, mossOf = '', mossPic = null, mossN = 0, mossT = 0, underOn = null;   // весь рост на это стекло, его счёт по частям, какое стекло; картинка холста, сколько на ней мазков, сколько секунд её не трогали; какая строка стоит
function restGlass(dt) {
  if (S.held) return;
  if (restOff()) restStep(rest, 0, { off: true });
  underDraw();
  const k = mossStep(rest, dt, CALM), cv = $('p3moss'); mossT += dt; if (!cv || !R) return;
  if (mossOf !== R.w + '×' + R.h) { mossOf = R.w + '×' + R.h; mossAll = mossJob = null; cv.hidden = true; }                 // окно другое — и стекло другое
  if (!mossAll && (k > 0 || rest.t > REST.MOSS - 3)) { mossJob = mossJob || mossWork(R.w, R.h); let q; do q = mossJob.next(); while (!q.done && k > 0); if (q.done) { mossAll = q.value; mossJob = null; } }   // считается загодя, по куску за кадр
  const n = mossAll ? Math.round(mossAll.n * k) : 0; if (n === (cv.hidden ? 0 : mossN) || (n && !cv.hidden && mossT < 0.1)) return;
  mossT = 0; if (!n) { cv.hidden = true; cv.width = cv.height = 0; mossPic = null; return; }                          // нет мха — нет и холста
  if (cv.hidden) { cv.width = R.w; cv.height = R.h; cv.style.width = $('p3c').style.width; cv.style.height = $('p3c').style.height; cv.hidden = false; mossN = 0; mossPic = cv.getContext('2d').createImageData(R.w, R.h); }
  paintMoss(new Uint32Array(mossPic.data.buffer), mossAll, mossN, n); mossN = n; cv.getContext('2d').putImageData(mossPic, 0, 0);
}
// череп в слове ленты — точками, как буквы (page.html .p3skull): телефон рисует его глянцевой цветной картинкой
const skullMark = () => { const i = document.createElement('i'); i.className = 'p3skull'; return i; };
// строка под ногами: призрачная — тенью той же строки (page.html); слово ленты — точками кадра, двумя половинами, и раз в несколько секунд сбоит
function underDraw() {
  const el = $('p3under'), L = rest.line; if (!el) return;
  if (!L) { if (underOn) { underOn = null; el.hidden = true; } return; }
  if (!underOn || underOn.L !== L) {
    const lenta = isLentaLine(L.text); underOn = { L, half: null }; el.hidden = false; el.className = (lenta ? 'lenta' : '') + (MGAME.on ? ' leaf' : ''); el.textContent = lenta ? '' : L.text; el.style.fontSize = ''; el.style.visibility = '';
    if (lenta) {
      const c = Array.from(L.text), seed = ghostSeed(L.text), state = s => digitalState(seed, c.length, s), cell = 8 / cssPx;                    // клетка шрифта — целое число точек кадра, буква — около 13 px
      underOn = { L, c, state, from: jitterFrom(s => state(s).kind), half: [document.createElement('span'), document.createElement('span')] }; el.append(...underOn.half); el.style.fontSize = cell * Math.max(1, Math.round(13 / cell)) + 'px';
    }
  }
  el.style.opacity = lineAlpha(L.age).toFixed(2); if (!underOn.half) return;
  const d = underOn.state(underOn.from + Math.floor(L.age * 60)), off = 'translateX(' + d.dx / cssPx + 'px)', t = underOn.c.map((q, i) => (d.kind === 'swap' && i === d.at && q !== ' ' ? '01#_/'[i % 5] : q)).join('');
  underOn.half.forEach((q, i) => { if (q.now !== t) { q.now = t; if (t.includes('💀')) q.replaceChildren(...t.split('💀').flatMap((s, k) => (k ? [skullMark(), s] : [s]))); else q.textContent = t; } q.style.transform = d.kind === 'jump' || (d.kind === 'tear' && i) ? off : ''; }); el.style.visibility = d.kind === 'drop' ? 'hidden' : '';
}
const restInfo = () => ({ t: rest.t, moss: rest.moss, drawn: $('p3moss').hidden ? 0 : mossN, strokes: mossAll && mossAll.n, line: rest.line && { ...rest.line }, whispered: rest.whispered, called: rest.called, said: { ...said }, gaze: { ...gaze }, off: restOff() });
// ── край и пустыня за ним (edge.js, rot.js; weave/EDGE_FALL_2026-12-23.md) ──
let edgeFont = false;
const wantK = new Float32Array(3);                        // куда хочет идти — после жара, прохода и песка: [x, y, доля разгона]
function edgeTick(dt, wx, wy, going) {
  const ev = edgeStep(edgeSt, { x: S.x, y: S.y, t: tickNow(), dt, wantX: wx, wantY: wy, now: S.t, force: EDGE_Q });
  if (ev && ev.lie) USND.gateFall();
  if (ev && ev.say && !SKYG.rimNow()) whisper(ev.say, true);      // в первый дождь огонь края — пар: про ровный жар молчат
  if (edgeSt.near > 0 && !edgeFont) { edgeFont = true; try { document.fonts.load('16px "Press Start 2P"', 'вы'); } catch (e) { /* шрифт точками не встал — строка обычным */ } }   // шрифт слов поверх кадра: в листе им больше никто не пишет
  const d = edgeSt.depth, on = d >= 0;
  if (!on) MGAME.leave(); else if (!MGAME.on && MGAME.kind()) { MGAME.enter(S.x, S.y, outwardAt(S.x, S.y)); setTimeout(() => warmPull(HST.gone), 400); }
  const elem = MGAME.on ? PAGE : edgeSt.elem;
  rotStep(rot, { depth: d, still: !going, dt });
  // гул огня — по близости кромки; лёг проход рядом — тише. Зов края — по распаду; постоял — стихает
  const R0 = edgeSt.cur < RINGS_D ? (RINGS_D - edgeSt.cur) / 760 : edgeSt.cur > RINGS_D + FIRE_W ? (edgeSt.cur - RINGS_D - FIRE_W) / 560 : 0;
  const rq = SKYG.rimNow(); USND.fireWall(Math.max(palHum, edgeSt.cur > 0 ? smooth(1 - R0) * (1 - 0.35 * edgeSt.open * smooth((330 - edgeSt.wall) / 250)) * (rq ? rq.rim : 1) : 0));
  USND.edgeCall(on && !MGAME.on ? rot.level / 100 * (1 - 1.8 * calmOf(rot.still)) : 0);                 // на листе зова нет: там комната (marginsound.js)
  let v = [wx, wy];
  if (on) { const k = slowAt(elem, d); v = [wx * k, wy * k]; }
  v = edgeWalk(edgeSt, S.x, S.y, v);
  wantK[0] = v[0]; wantK[1] = v[1]; wantK[2] = on ? 1 - 0.82 * slideAt(elem, d) : 1;   // лёд: разгон и остановка — не сразу
  // W ещё раз: незадолго до падения; отпустило — убегает
  const o = outwardAt(S.x, S.y);
  edgeWOut = on || edgeWOut || EDGEW_Q ? edgeWStep(edgeW, { dt, level: EDGEW_Q ? Math.max(70, rot.level) : rot.level, left: EDGEW_Q ? 999 : leftTo(d), eye: [S.x - CX, (S.y - CY) * ZS], yaw: S.yaw, out: o, frozen: false, calm: CALM }) : null;
  if (edgeWOut && edgeWOut.say) { edgeWSaid = S.t; const el = $('p3live'); if (el) el.textContent = EDGE_W_SAY; }
  if (edgeWOut && !edgeWOut.on) edgeWOut = null;
  MGAME.step({ dt, going, depth: d, tan: Math.tan(FOV_Y / 2) * R.w / R.h, w: edgeWOut ? { x: CX + edgeWOut.x, y: CY + edgeWOut.z / ZS } : null });
}
// ── ПИСЬМА (post.js, postgame.js) ── одно за раз; пока странник наверху, на своих ногах. Здесь — только мир, каким его видит почта
const POST_Q = postFlag(Q.get('post')), postHeld = () => S.lookOpen && !!lookShown && lookShown.id === 'post';
// бывал ли в кольце n; за огнём был тот, кто падал. Домой девятое письмо ложится ещё и тому, кто походил по последнему кольцу и ушёл из него: не взял — значит, пропустил
const postBeen = n => (n > RINGS ? edgeMem.falls > 0 : FIRE_SIDES.some(s => burnMem.cells.has(cellKey(n, s)))), postMissed = n => postBeen(n) || (n > RINGS && burnMem.trips > 0 && ringSeen(S.x, S.y) < RINGS);
let holySpots = null; const holyAll = () => (holySpots ||= W.locations.filter(l => Number.isFinite(l.x) && isMemory(l.look)).map(l => [l.x + l.w / 2, l.y + l.h]));
const holyNear = (x, y, r = POST.MEMORY) => holyAll().some(([a, b]) => Math.hypot(a - x, (b - y) * ZS) < r);
let postJolt = -9;                                        // телефон в траве вздрогнул — вздрагивает и взгляд: кто играет без звука, тоже поймёт, что рядом что-то есть
const POSTAL = makePostGame({ S, ZS, calm: CALM, flag: POST_Q, mid: () => [CX, CY], ground: groundY, footing: (X, Y, Z, yaw) => footing(X, Y, Z, yaw), vol: () => S.vol,
  here: () => !UND && !cart && !S.fall && !S.wake && !HST.inside, ring: () => (GAME ? curZone.ring : 0), been: postBeen, inward: () => outwardAt(S.x, S.y).map(v => -v),
  hour: () => W.skyAt(S.phase).name, busy: () => !!seam || S.busy, quiet: () => quietNow() && !skyHush() && !eatBusy() && !S.seated && !papers.length && !(burnsAt(burnNow()) && burnAt(S.x, S.y) < burnNow() + 90), free: () => !S.lookOpen && !talk && !seam,
  blocked: (x, y, r) => blockedAt(x, y, r), water: (x, y) => waterAt(x, y) > 0 || noGround(x, y), holy: holyNear, shy: ({ ids, r }, x, y) => ids.some(id => { const l = loc(id); return l && Math.hypot(l.x + l.w / 2 - x, (l.y + l.h - y) * ZS) < r + l.w / 2; }), same: (x, y) => { const r = ringSeen(x, y); return r === ringSeen(S.x, S.y) && (!(r >= 1 && r <= RINGS) || sideSeen(x, y) === sideSeen(S.x, S.y)); }, inFrame: P => inFrame(P, 1600), road: (x, y, r) => onArtery(x, y, r),
  behind: (x, y) => { const dx = x - S.x, dy = y - S.y, d = Math.hypot(dx, dy * ZS); for (let u = 9; u < d - 9; u += 5) if (blockedAt(S.x + dx * u / d, S.y + dy * u / d, 1)) return true; return false; }, focused: T => S.focus === T,
  crowded: (x, y, r) => targets.some(T => T.id !== 'post' && Math.hypot(T.X - (x - CX), T.Z - (y - CY) * ZS) < r + 6),
  // над дорогой почты по воздуху ни башни, ни опоры, а под ней — ни одного места памяти
  airClear: (x, y, yaw, air) => { const P = { X: x - CX, Z: (y - CY) * ZS, Y: groundY(x, y), dx: Math.sin(yaw), dz: Math.cos(yaw) }; return skyClear(archAt, P, air) && skyQuiet(holyAll().map(([a, b]) => [a - CX, (b - CY) * ZS]), P, air); },
  targets: () => targets, lights: () => lights, blockers: () => blockers, unfocus: T => { if (S.focus === T) dropFocus(); }, held: () => postHeld(),
  model: (d, K, k = 1) => R.setModel('post', d, { dynamic: true, alive: K.alive !== false, ...(k < 1 ? { sift: Math.max(0.02, k) } : null), ...K.look }), hide: () => R.setModel('post', EMPTY, { dynamic: true }),
  air: () => ({ tk: TK !== null ? TK : S.t * 60, wind: W.wind.s, wx: W.wind.x, night: postNight() }), openText: o => openText(o), aim: n => postAim(n),
  sound: (name, X, Z, y, more) => { const [d, pan, back] = heard(X, Z); PSND.post(name, { d: Math.hypot(d, y - 14), pan: pan * Math.min(1, d / 24), back, ...more }); }, prep: PSND.prep, device: { title: PSND.device.title, buzz: p => { postJolt = S.t; return PSND.device.buzz(p); } },
  tone: (x, y) => makeToneAt(W.D, W.R)(x, y, W.heightAt(x, y)) });
// ── ЗАПИСКИ (scraps.js, scrapgame.js) ── 132 вещи архива по городку: прочёл — внесена в опись, на ней бирка. Огонь их не берёт (слово автора 30.12)
const NOTED = makeScraps({ S, ZS, calm: CALM, heart: () => [HEART.x, HEART.y], leave: BURN.LEAVE, flag: notesFlag(Q.get('notes')), mid: () => [CX, CY], here: () => !UND && !cart, inBox: (x, y) => { const d = Math.hypot(x - FROM[0], (y - FROM[1]) * ZS); return d < (ringSeen(FROM[0], FROM[1]) ? 1500 : 4400); },
  ground: groundY, footing: (X, Y, Z, yaw) => footing(X, Y, Z, yaw), burnAt: landAt, front: () => (burnsAt(burnNow()) ? burnNow() : null), age: b => ashAge(b, burnNow()), vol: () => S.vol, air: () => ({ tk: TK !== null ? TK : S.t * 60, wind: W.wind.s, wx: W.wind.x, night: postNight() }),
  // стоит ли между двумя точками постройка: её стены — прямоугольники и плиты от двадцати четырёх единиц; столбы, стволы и вещи не в счёт
  walled: (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, (y1 - y0) * ZS) / 4), W1 = blockers.filter(b => !b.note && holds(b) && (b.slab ? b.w * b.k >= 24 : b.x0 !== undefined && Math.max(b.x1 - b.x0, (b.y1 - b.y0) * ZS) >= 24)); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (W1.some(b => (b.slab ? inSlab(b, x, y) : gapTo(b, x, y, ZS) <= 0))) return true; } return false; },
  targets: () => targets, blockers: () => blockers, unfocus: T => { if (S.focus !== T) return; dropFocus(); if (S.lookOpen && lookAway === null) lookAway = S.t; }, focused: T => S.focus === T, held: () => S.lookOpen && !!lookShown && lookShown.id === 'note', blocked: (x, y) => blockedAt(x, y, 1), free: () => !S.lookOpen && !talk && !seam && !sheetOn(),
  model: (key, d, o) => R.setModel(key, d, o), hide: key => { if (R.models.get(key)) R.setModel(key, EMPTY, { dynamic: true }); }, openText: o => openText(o), openOpis: () => OPIS.open(), found: () => opisHint(),
  flap: (X, Z, at) => soundAt({ x: S.x - CX, z: (S.y - CY) * ZS, yaw: S.yaw }, 'sheet', PAPER_GRAIN.open, X, Z, { R: 420, lv: 0.05, rate: 0.85 + 0.2 * Math.random(), at }),
  hit: (body, X, Z, o) => hitAt({ x: S.x - CX, z: (S.y - CY) * ZS, yaw: S.yaw }, body, X, Z, o) });
// ── ОПИСЬ НАЙДЕННОГО (opisform.js) ── I (Ш), на телефоне «§»: записки по порядку находки, входящие, ходы изнанки, обряды. Имена мест внизу и строки обрядов — прежней игры (src/main.js inventoryData)
const BELOW = { u1: 'Ход крипты', u2: 'Катакомбы', u4: 'Бомбоубежище', u5: 'Метро', u6: 'Ход мха', u7: 'Холодная жила' };
function opisData() {
  const ways = new Map(); for (const id of pocket.stations) ways.set(id, 'cart'); for (const w of pocket.ways) { const [id, k] = w.split('>'); if (!ways.has(id) || k !== 'cart') ways.set(id, k); }
  const nm = id => { const l = W.locations.find(q => q.id === id); return l ? nameOf(l) || l.name : ''; }, rites = [];
  if (pocket.signed) rites.push('Журнал учений — расписался.'); if (pocket.kept.length) rites.push(`Опись инеем — строк сбережено: ${pocket.kept.length}.`); if (pocket.met.length) rites.push(`Дежурный назвал сбережённое: ${pocket.met.length}.`); if (pocket.ticket) rites.push('Билет «до колодца. туда.» — в кармане.');
  return { notes: noteMem.got.map((id, i) => ({ n: i + 1, text: textOf(id) })), total: NOTES_ALL, incoming: [...postMem.got].map(n => ({ text: letterOf(n).text })), ways: [...ways].filter(([id]) => nm(id)).map(([id, k]) => `${nm(id)} → ${BELOW[k] || 'вниз'}`),
    rooms: [...new Set([...ways.values()].map(k => BELOW[k]).filter(Boolean))], rites, clothes: ['Пыльник — на плечах.'], copies: copyLines(), rain: rainDue(AIR.done, DEEDS.deedMem.day, Q.get('rain') !== null || Q.get('first') !== null) };
}
const papersNow = () => noteMem.got.length + postMem.got.size; let planPapers = 0;      // сколько бумаг было, когда держал план: с тех пор ничего не подобрал — «§» опять даёт план
let opisLock = false;                                     // мышь вела взгляд, пока не открыли бумагу (опись или план), — закрыли, и снова ведёт. Переложил одну на другую — помнится
const sheetOn = () => OPIS.on || PLAN.on || FLIP.on, sheetFree = () => { opisLock = opisLock || !!document.pointerLockElement; freeLock(); }, sheetBack = () => { if (opisLock) { opisLock = false; askLock(); } };
const sheetCan = () => { if (S.held || S.busy || S.fall || S.wake || S.ride || talk || cart || seam || UND && UND.ride) return false; if (S.lookOpen) closeLook(true); return true; };
const sheetOpened = el => { const A = document.activeElement; if (A && A !== document.body && A.blur && !el.contains(A)) A.blur(); keys.clear(); stick.on = false; showStick(false); S.vx = S.vz = 0; $('p3').classList.add('opis'); }, sheetClosed = swap => { $('p3').classList.remove('opis'); shutAt = performance.now(); if (!swap) sheetBack(); };
const OPIS = makeOpis({ el: $('p3opis'), btn: $('p3bOpis'), known: noteMem.got.length, data: opisData, size: () => [innerWidth, innerHeight], touch: () => !mouseFine(), free: sheetFree, sound: k => OSND.paper(k), can: sheetCan,
  onOpen() { sheetOpened($('p3opis')); planPapers = -1; HINT.opis = 0; opisLine(false); }, onClose: sheetClosed, toPlan: () => { if (!PLAN.open()) sheetBack(); }, alone: () => papersNow() === planPapers });
// ── ПЛАН МЕСТНОСТИ (plan.js) ── M (Ь), на телефоне — из «§». Пройденные клетки — та же память, что у обхода (burn.js cells); след пишется под ногами; прогар — той же мерой, что у оборота листа (cartmap.js scorchDepth)
const PLAN_Q = Q.get('plan'), PLAN_ALL = Array.from({ length: RINGS }, (_, k) => FIRE_SIDES.map(s => cellKey(k + 1, s))).flat();
const planCells = PLAN_Q === 'all' ? new Set(PLAN_ALL) : +PLAN_Q > 1 ? new Set(PLAN_ALL.filter((_, i) => i % 5 < 5).slice(0, +PLAN_Q)) : null;       // ?plan=all, ?plan=12 — лист чужими глазами, в память не пишет; ?plan=1 — открыть сразу
// память листа: под ?plan=… и на снимках огня (?burn=…) — чужие глаза, не пишется; запрещена браузером — лист живёт без неё
const planStore = (() => { if (!GAME || planCells) return null; try { return localStorage; } catch (e) { return null; } })(), TRAIL = makeTrace(planStore);
let planRelief = null, planFront = -1, planHot = false, planSec = 0, planAuto = PLAN_Q ? 0.9 : 0;
function planData() {
  const ent = UND && W.locations.find(l => l.id === UND.ent), x = ent ? ent.x + ent.w / 2 : S.x, y = ent ? ent.y + ent.h / 2 : S.y, z = zoneOf(x, y), F = burnNow(), seen = W.locations.filter(l => lookCount(l.id) > 0), walked = new Set(planCells || burnMem.cells);      // клетка под ногами, пока не пройдена, пуста: зачтёт её обход (walkCell)
  if (!planRelief) planRelief = reliefOf(W.landforms);
  return { walked, zone: { ring: z.ring, side: z.ring >= 1 && z.ring <= RINGS ? z.side : null }, me: { x, y, yaw: S.yaw }, seen: seen.length, total: W.locations.length, gone: new Set(burnsAt(F) ? Array.from({ length: RINGS }, (_, k) => k + 1).filter(n => F >= W.D.RING_EDGE[n]) : []),
    looked: seen.map(l => ({ x: l.x + l.w / 2, y: l.y + l.h / 2, w: l.w, h: l.h, name: nameOf(l) })), trace: TRAIL.pts, notes: noteMem.got.map((id, i) => { const q = NOTED.byId.get(id); return q ? [i + 1, q.x, q.y] : null; }).filter(Boolean),
    ways: [...new Set([...pocket.stations, ...pocket.ways.map(w => w.split('>')[0])])].map(id => W.locations.find(l => l.id === id)).filter(Boolean).map(l => [l.x + l.w / 2, l.y + l.h]), lines: W.arteryLines, relief: planRelief, heart: [HEART.x, HEART.y], town: W.D.TOWN };
}
const PLAN = makePlan({ el: $('p3plan'), calm: CALM, sham: !!planCells || burnShot(), store: planStore, data: planData, size: () => [innerWidth, innerHeight], dpr: () => window.devicePixelRatio || 1, touch: () => !mouseFine(), can: sheetCan, free: sheetFree,
  sound: k => (k === 'stamp' ? OSND.stamp(0) : OSND.paper(k === 'pencil' ? 'lead' : k)), idAt: (x, y) => { const r = W.D.ringAt(x, y); return r === 0 ? 'town' : r <= RINGS ? cellKey(r, W.R.sideAt(x, y)) : String(Math.min(r, RINGS + 2)); },
  depth: () => { const F = burnNow(); return burnsAt(F) ? (x, y) => scorchDepth(x, y, { front: F, burn: burnAt, heart: HEART }) : null; }, hot: () => planHot, onOpen() { sheetOpened($('p3plan')); planPapers = papersNow(); HINT.plan = 0; planLine(false); }, onClose: swap => { underKeep = null; sheetClosed(swap); }, toOpis: () => { if (!OPIS.open()) sheetBack(); }, back: () => pocket.ways.length > 0 || pocket.stations.length > 0 || !!UND, below: () => !!UND, under: planUnder });
// ── УГОЛОК ЖУРНАЛА (marginflip.js) ── F у журнала дома, если падал на полях: держишь F или палец — листы бегут, и фигурка бежит
const FLIP = makeFlip({ host: $('p3'), calm: CALM, runs: runsNow, size: () => [innerWidth, innerHeight], dpr: () => window.devicePixelRatio || 1, touch: () => !mouseFine(), can: sheetCan, free: sheetFree, sound: k => (k === 'leaf' || k === 'torn' ? MSND.riffle(1, k === 'torn') : k === 'lay' ? MSND.shut() : OSND.paper(k)), onOpen: el => sheetOpened(el), onClose: () => sheetClosed(false) });
// оборот листа: та же карта, по которой едет вагонетка, — без вагонетки. Места — рисунком, если их уже печатали; не ездил — нити бледные
let underKeep = null;                                     // рисунок оборота, пока лист открыт: перевернули ещё раз — второй раз не считать
function planUnder(w, h) {
  const kw = [w, h, Math.round(burnNow() / 8), pocket.stations.join(), pocket.branches.join(), pocket.walked.length, UND ? UND.ent : ''].join('|'); if (underKeep && underKeep.kw === kw) return underKeep;
  const net = netKeep || (netKeep = makeNet(W.locations)), open = openSet(net, '1', pocket.stations), F = burnNow(), roads = W.arteryLines.filter(l => /^road:(south|north|east|west|plain)$/.test(l.id)).map(l => l.pts), sprites = Object.fromEntries([...spriteKeep].filter(([id]) => open.has(id) && !burntId(id)));
  const map = makeCartMap({ net, open, ring: W.D.ringAt, roads, sprites, style: 'sheet', small: false, walked: walkUnpack(net, pocket.walked), ...(burnsAt(F) ? { burn: burnAt, front: F, heart: HEART } : null) }, w, h); map.prepare('disc'); map.layout('disc'); const s = cartState(net, { tube: 'W' }); for (const id of pocket.branches) s.found.add(id); const data = map.draw(s, { leaf: true }), e = UND && W.locations.find(l => l.id === UND.ent), walk = [];
  for (const [id, L] of walkUnpack(net, pocket.walked)) { const T = map.V.threads[id]; if (T) for (const [a, b] of L) { const q = []; for (let i = 0; i < T.s.length; i++) if (T.s[i] >= a - 1e-6 && T.s[i] <= b + 1e-6) q.push([T.px[i * 2], T.px[i * 2 + 1]]); if (q.length > 1) walk.push(q); } }
  return underKeep = { kw, data, w, h, walk, code: CART_CODE, hole: map.V.hole || null, at: e ? map.toPx(e.x + e.w / 2, e.y + e.h) : null };
}
// дождь ложится и на лист в руках (wetsheet.js): под открытым небом — каплями; под крышей, в доме, под землёй и в сухом круге — нет
const WETTED = makeWet({ host: $('p3'), calm: CALM, tap: pan => { if (USND.ready()) OSND.play(OSND.grain('drop:sheet', [0.09, b => b.hit(1, [[290, 0.9, 0.009], [640, 0.6, 0.006], [1480, 0.3, 0.003]], 1.3).drops(0.35, 2, 620, 1300, 0.04, 0.004)], 5), { lv: 0.026, rate: 0.85 + 0.3 * Math.random(), pan }); } });
const overSheet = () => (UND || cart || (HST.inside && !HST.gone) || AIR.noon > 0.5 || R.cover > 0.5 || dryRings().some(([x, z, r]) => Math.hypot(S.x - CX - x, (S.y - CY) * ZS - z) < r) ? 0 : AIR.drops);
function wetTick(dt) { const el = PLAN.on ? $('p3plan') : OPIS.on ? $('p3opis') : null; WETTED.tick(dt, el, PLAN.on ? (PLAN.st.back ? 'оборот' : 'лицо') : OPIS.st.page + (OPIS.st.detail ? 'д' : ''), el ? overSheet() : 0, AIR.line); }
// след под ногами — только в самой игре и наверху; огонь идёт — край прогара тлеет
function planTick(dt) { if (TK === null && !UND && !cart && !HST.inside && !S.fall && !S.wake && !seam) TRAIL.step(S.x, S.y); if (planAuto > 0 && !S.held && !S.busy && !S.wake && !seam && (planAuto -= dt) <= 0) PLAN.open(); if (!PLAN.on) return; planSec += dt; if (planSec > 1) { const F = burnNow(); planHot = planFront >= 0 && F > planFront; planFront = F; planSec = 0; } PLAN.tick(dt); }
// вышел за городок — на столе строкой, какой клавишей лист; на телефоне встаёт «§»
function planLine(on) { const k = $('p3keys'); if (!k || !GAME || cart) return; if (on) { k.textContent = keyLine = 'M — план'; k.classList.remove('gone'); } else if (keyLine === 'M — план') { k.classList.toggle('gone', !keysShown); setTimeout(() => { if (keyLine === 'M — план' && !HINT.plan) keysText(); }, keysShown ? 0 : 700); } }
function planHint() { opisBtn(); if (!GAME || burnMem.cells.size > 1 || !mouseFine()) return; HINT.plan = S.t + 12; planLine(true); }
// первая находка: на столе — строкой, где её перечитать; на телефоне встаёт «§». Открыл бланк или прошло двенадцать секунд — строки нет
const opisBtn = () => { const b = $('p3bOpis'); if (b) b.hidden = !(noteMem.got.length || postMem.got.size || burnMem.cells.size); };
function opisLine(on) { const k = $('p3keys'); if (!k || !GAME || cart) return; if (on) { k.textContent = keyLine = 'I — опись'; k.classList.remove('gone'); } else if (keyLine === 'I — опись') { k.classList.toggle('gone', !keysShown); setTimeout(() => { if (keyLine === 'I — опись' && !HINT.opis) keysText(); }, keysShown ? 0 : 700); } }
let lettersIn = postMem.got.size;                          // прочёл письмо раньше первой записки — «§» нужна и ему
function opisHint() { opisBtn(); if (!GAME || noteMem.got.length > 1 || !mouseFine()) return; HINT.opis = S.t + 12; opisLine(true); }
opisBtn();
// падение: мир встал — W как вкопанный, звук кончился; стихия смыкается, подпись — и дома открываются веки. Час суток не меняется
function fallStart() {
  eatCut(); closeLook(); dropFocus(); papers.length = 0; dropHands();
  S.vx = 0; S.vz = 0;
  OPIS.close(true); PLAN.close(true); FLIP.close(true);
  S.fall = { gone: MGAME.on && (burnLay(true), burntSoon()),                      // огонь доедает городок, пока он падает: журнал — в той комнате, где он очнётся
    t: 0, n: 0, elem: MGAME.on ? PAGE : edgeSt.elem, log: MGAME.end(), shot: null, tk: TK !== null ? TK : S.t * 60, level: rot.level, sound: false, done: false };
  if (edgeWOut) edgeWOut = edgeWStep(edgeW, { dt: 0, level: Math.max(rot.level, 95), left: 0, eye: [S.x - CX, (S.y - CY) * ZS], yaw: S.yaw, out: outwardAt(S.x, S.y), frozen: true, calm: CALM });
  USND.fallHush(); curtain();
  if (shell && shell.fell) shell.fell();
}
// руки отпущены: что зажато — клавиша или палец на стике — поведёт с нового нажатия
function dropHands() { for (const k of keys) staleKeys.add(k); keys.clear(); lookPend.x = 0; lookPend.y = 0; stick.on = false; stick.id = -1; showStick(false); }
// упал — записано: у порога песок или лужа, в журнале ход, а W в городке встретит как вернувшегося. Пишется на подписи — или раньше, если страницу закрыли посреди падения; один раз
function fallNote() { const F = S.fall; if (!F || F.noted) return; F.noted = true; noteFall(F.elem); if (F.log && saveRun(F.log, { sham: !GAME || TK !== null || !!Q.get('beyond') })) layRuns(); TALK.talkFell(); }
function fallStep(dt) {
  const F = S.fall;
  if (F.done) return;
  if (FALL_Q === null) { F.t += dt; for (; F.n < F.t * 60; F.n++) tick(); }   // часы цифровой дрожи (src/core/time.js) идут только здесь: подпись передаётся и сбоит
  if (F.elem === PAGE && !CALM) pullSound(F, MSND, FALL.PAGE);           // листы, обложка
  if (!F.sound && F.t >= FALL.GRAB) { F.sound = true; if (F.elem === 'sand') USND.sinkSand(FALL.SINK - FALL.GRAB); }
  if (F.elem === PAGE && FALL_Q === null) MSND.pull(F.t);                // лист уезжает в угол страницы — и слышно комнату
  if (F.t < FALL.LEN + (F.elem === PAGE ? FALL.PAGE - FALL.SINK : 0) || FALL_Q !== null) return;
  F.done = true;
  fallNote();
  burnLay(true);                                           // пока он лежал, огонь своё съел; карта обойдена — весь городок
  // дом сгорел — очнулся ночью, в тот же час, что при первом входе: сколько пролежал — неизвестно, а час, когда виден только огонь, — его.
  // Дом цел — час тот же, в который упал
  if (CLOCK && burnNow() > bAt(WHL) - HOUSE_LAG) { if (S.phase > WAKE_HOUR) { TALK.talkNextDay(); DEEDS.nextDay(); } S.phase = WAKE_HOUR; }
  loadScene('wake').then(() => { dropHands(); S.fall = null; edgeReset(); }, fail);
}
// край — с чистого листа: дома после падения и там, куда перенесли; иначе распад и бегущий W пришли бы следом
function edgeReset() { MGAME.leave(); rot = makeRot(); Object.assign(edgeSt, makeEdge()); edgeW = makeEdgeW(edgeMem.falls + 1); edgeWOut = null; edgeWSim = null; }
function lookLag(dt) {                                    // камера догоняет палец
  if (!lookPend.x && !lookPend.y) return;
  const k = 1 - Math.exp(-dt / LOOK_TOUCH.LAG), ax = lookPend.x * k, ay = lookPend.y * k;
  S.yaw += ax; S.pitch = clamp(S.pitch - ay, -1.2, 1.2); lookPend.x -= ax; lookPend.y -= ay; if (Math.abs(lookPend.x) + Math.abs(lookPend.y) < 2e-4) { lookPend.x = 0; lookPend.y = 0; }
}
// костёр растёт (burn.js): пройденная сторона кольца; обойдены все — время огня идёт, пока играешь; что вокруг уже сгорело — упоры, пол, проёмы. Огонь дошёл до
// того, чего сцена не знала, — мир тихо пересобирается, как вдали от середины; не в доме, не в разговоре и не за бумагой
// рядом ли странник с городком: при нём огонь идёт своим шагом, без него городок догорает к возвращению (burn.js AWAY)
const NEAR_TOWN = 700, byTown = (x, y) => { const T = W.D.TOWN; return Math.max(T.x0 - x, x - T.x1, T.y0 - y, y - T.y1) < NEAR_TOWN; }, nearTown = () => !UND && !cart && byTown(S.x, S.y);
// вернулся к костру: ближе тысячи единиц, на ногах и не в доме. До того огонь ждёт (burn.js topTime): почти ничего из того, что он ест, отсюда не увидишь
const AT_FIRE = 1000, atFire = () => !UND && !cart && !HST.inside && !S.wake && !S.fall && Math.hypot(S.x - HEART.x, S.y - HEART.y) < AT_FIRE;
// первый путь от двери к костру: пишется один раз и молча (firstwalk.js); только в самой игре, без флагов снимков
let firstWalk = GAME && ![...Q.keys()].some(k => !['diag', 'thrift', 'hear', 'ui'].includes(k)) && !loadFirst() ? makeWalk() : null;
// ── УГОЛЁК В ЛАДОНИ (ember.js) ── вернулся, увидел пожар — рука выходит сама, один раз за возвращение: раскрылась — пожар поднялся, сжалась — осел.
// ?palm=<секунда> — стоп-кадр этой минуты, для снимков
const hand = makeHand(), handMesh = new Mesh(), PALM_Q = Q.get('palm') !== null ? +Q.get('palm') || 0 : null, palmL = { X: 0, Y: 0, Z: 0, r: 1.15, k: 0, warm: false, breath: 0, ph: 0, flicker: 0, indoor: true };
let handLag = 0, handYaw = 0, handTickAt = 0, handOn = false; if (PALM_Q !== null) Object.assign(hand, handAt(PALM_Q));
// где на горящем доме тлеющий срез: у стены к костру, посередине, у дальней. Ещё не дошёл или уже догорел — нет; с тыла — нет, пока дальняя стена цела: она его закрывает
function cutPoints(q, F, x, z) {
  const w = burnW(q.H), a = q.b0, b = q.b1 - w * BURN_END, hx = HEART.x - CX, hz = (HEART.y - CY) * ZS, d = Math.hypot(q.X - hx, q.Z - hz) || 1, ux = (q.X - hx) / d, uz = (q.Z - hz) / d, back = (x - q.X) * ux + (z - q.Z) * uz > 0, out = [];
  for (const k of [0, 0.5, 1]) { const c = leftAt(F, a + (b - a) * k, 0, q.H, 0), r = q.R * 0.8 * (2 * k - 1); if (c < q.H && c > 2 && !(back && leftAt(F, b, 0, q.H, 0) >= q.H)) out.push([q.X + ux * r, c, q.Z + uz * r]); }
  return out;
}
// сколько пожара в кадре: [дом, черта]. Дом — из тех двух, что горят СВЕЧОЙ (hotStep), и если в кадре сам срез, а не стена под ним. Черта — языки кромки
// (palFlames), рост к дали, вместе, на ширину кадра: стоя на телефоне кадр уже, а пожар тот же; те, что у самых ног и дальше трёхсот шагов, не в счёт
function fireAhead(F) {
  const x = S.x - CX, z = (S.y - CY) * ZS, s = Math.sin(S.yaw), c = Math.cos(S.yaw), [w, h] = lastF ? [0.8 * lastF.tanX, 0.86 * lastF.tanY] : [1, 0.6], sp = Math.sin(S.pitch), cp = Math.cos(S.pitch);
  const seen = (X, Y, Z) => { const dx = X - x, dz = Z - z, f = c * dz - s * dx, y = Y - S.camY, d = f * cp + y * sp; return d > 0 && Math.abs(c * dx + s * dz) < w * d && Math.abs(y * cp - f * sp) < h * d ? d : 0; };
  let house = 0, line = 0; hotNow.forEach((q, i) => { if (!q || hotBuf[i * 4 + 3] < 0.8) return; const y0 = groundY(q.X + CX, q.Z / ZS + CY); if (cutPoints(q, F, x, z).some(([X, Y, Z]) => seen(X, y0 + Y, Z))) house = Math.max(house, blazeOf(q, x, z, F)); });
  if (palOn && palPts) for (let i = 0; i < palPts.length; i += 8) { if (palPts[i + 7] >= 4) continue; const d = seen(palPts[i], palPts[i + 1], palPts[i + 2]); if (d > 45 && d < 300) line += palPts[i + 3] / d; }
  return [house, line / w];
}
function handTick(dt, F) {
  const dy = Math.atan2(Math.sin(S.yaw - handYaw), Math.cos(S.yaw - handYaw)); handYaw = S.yaw; handLag += (clamp(dt > 0 ? dy / dt * 0.12 : 0, -0.5, 0.5) - handLag) * Math.min(1, dt * 7);
  if (PALM_Q !== null) return;
  const free = S.vol && !UND && !cart && !S.wake && !S.fall && !seam && !S.busy && !talk && !S.lookOpen && !sheetOn() && !HST.inside && !S.lying && !S.seated && !isLiaisonOpen(), ev = handStep(hand, dt, { due: free && handDue() && nearTown() && burnsAt(F), free, hurry: Math.hypot(S.vx, S.vz) / WALK, see: hand.t < HAND.OPEN && free && handDue() && burnsAt(F) && (([a, b]) => a > HAND.SEE || b > HAND.LINE)(fireAhead(F)) });
  if (ev === 'shut') noteHand();
  if (handOn !== hand.k > 0.1) { handOn = !handOn; $('p3').classList.toggle('palm', handOn); }      // восемь секунд уголёк ничем не закрыт (page.html #p3.palm)
  if (!ev) { if (hand.t >= 0 && hand.grip < 0.3 && S.t > handTickAt) { coalSound('tick', 0.3); handTickAt = S.t + 0.5 + Math.random() * 1.1; } return; }
  const q = hotNow.filter((q, i) => q && hotBuf[i * 4 + 3] > 0.3).sort((a, b) => blazeOf(b, S.x - CX, (S.y - CY) * ZS, F) - blazeOf(a, S.x - CX, (S.y - CY) * ZS, F))[0]; coalSound(ev, ev === 'out' || ev === 'away' || !q ? 0.3 : heard(q.X, q.Z)[1]); handTickAt = S.t + 0.7;
}
// рука — в осях глаза; уголёк светит только на неё
function handDraw(eye, right, up, fwd, tanX, tanY, moving, tk) {
  palmL.k = 0; const M = R.models.get('guest-hand'); if (!(hand.k > 0) || UND || cart) { if (M) M.on = false; return; }
  const m = handMesh.clear(), sec = tk / 60, lit = 1 - hand.grip, P = handPose({ tanX, tanY, pitch: S.pitch, k: hand.k, turn: hand.turn, tug: hand.grip * Math.max(0, hand.kin), t: sec, bob: S.bob, move: Math.min(1, moving), lag: handLag, calm: CALM });
  m.push().move(...[0, 1, 2].map(i => eye[i] + right[i] * P.x + up[i] * P.y + fwd[i] * P.d)).mul([...right, ...up, -fwd[0], -fwd[1], -fwd[2]]).rotY(P.yaw).rotX(P.tilt).rotZ(P.roll).scale(P.cm);
  buildHand(m, { grip: hand.grip, t: CALM ? 0 : sec }); const B = bowl(hand.grip); m.push().move(...B).scale(1 - hand.grip * (0.18 - 0.3 * Math.max(0, hand.kin))); buildCoal(m, { h: (0.3 + 0.7 * lit + 1.1 * hand.grip * Math.max(0, hand.kin)) * (1 + 0.5 * Math.max(0, hand.kin)), t: sec }); m.pop();
  const L = m.V(B[0], B[1] + 3.2 * lit + 0.6, B[2] + 0.4); m.pop(); Object.assign(palmL, { X: L[0], Y: L[1], Z: L[2], k: (0.75 + 0.55 * lit + 0.14 * Math.sin(sec * 7.3) * Math.sin(sec * 4.1)) * Math.min(1, hand.k * 1.4) * (1 + 0.25 * Math.max(0, hand.kin)) });
  R.setModel('guest-hand', m.out(), { dynamic: true, shadow: false, alive: true }); R.models.get('guest-hand').on = true;
}
let fireAt = 0, litOut = 0, trailAt = null, palCrack = 0, palEar = 0, palEarAt = 0, palHum = 0;   // palHum — гул кромки рядом: тем же огнём, что стена у края, только тише
const quietNow = () => !seam && !S.busy && !S.ride && hand.t < 0 && !S.wake && !HST.inside && !S.lookOpen && !sheetOn() && !talk && !S.lying;
// огонь никого не запирает: рядом что-то встало (развалина открылась, вещь поднялась, мир пересобрался) — и если отсюда не выйти (ways.js shutIn), то, что
// встало, не держит, пока странник не отойдёт на LOOSE единиц; не хватило и этого — не держит ничего вокруг
const LOOSE = 60, SHUT = 90; let loose = null, nearWas = null, stuckT = 0;   // SHUT — на сколько должен быть выход, чтобы считалось, что он есть: двор между грудами бывает в пятьдесят единиц
const holds = b => !(b.on && !b.on()) && !(GHOST.on && b.ruin && !TRIP.firm) && !(loose && loose.set.has(b));     // ruin — камень развалины; GHOST.on — кругом целый городок, и камня не видно (eattrip.js firm)
const inSlab = (b, x, y) => { const dx = x - CX - b.X, dz = (y - CY) * ZS - b.Z, lx = dx * b.cr - dz * b.sr, lz = dx * b.sr + dz * b.cr; if (Math.abs(lz) > b.half) return false; const i = Math.floor(lx / b.k + b.w / 2); return i >= 0 && i < b.w && b.cols[i] === 1 && (!b.live || b.live(x, y)); };
function looseStep(stuck = false) {                        // stuck — давит вперёд, а с места не сходит: проверить, даже если вокруг ничего не вставало
  if (UND || cart || !S.vol || HST.inside) { loose = null; nearWas = null; return; }
  if (loose && Math.hypot(S.x - loose.x, (S.y - loose.y) * ZS) > LOOSE) loose = null;
  const h0 = footY(S.x, S.y), near = blockers.filter(b => !b.door && (!b.on || b.on()) && !(b.top !== undefined && h0 > b.top - 3) && !(b.low !== undefined && h0 < b.low - 3) && (b.slab ? Math.hypot(S.x - CX - b.X, (S.y - CY) * ZS - b.Z) - Math.hypot(b.w * b.k / 2, b.half) : gapTo(b, S.x, S.y, ZS)) < SHUT + 6), was = nearWas; nearWas = near;
  if (loose || (!stuck && was && near.every(b => was.includes(b)))) return;
  const R = SHUT + 40, lay = solidLocs.filter(l => { const b = l.solidBox || l; return (l.solid || l.solidBox) && b.x < S.x + R && b.x + b.w > S.x - R && b.y < S.y + R && b.y + b.h > S.y - R; }), by = stopsNear(near, S.x, S.y, SHUT + 8, ZS);
  const shut = off => shutIn(S.x, S.y, (x0, y0, x, y) => by(x, y).some(b => !off.has(b) && stops(b, x0, y0, x, y, ZS, inSlab)) || W.isBlocked(x - 6, y - 23, lay, { x: x0 - 6, y: y0 - 23 }), SHUT);
  if (!shut(new Set())) return; const fresh = new Set(was ? near.filter(b => !was.includes(b)) : near); loose = { x: S.x, y: S.y, set: fresh.size && !shut(fresh) ? fresh : new Set(near) };
}
function fireStep(dt) {
  if (TK !== null) return;
  if (loose && Math.hypot(S.x - loose.x, (S.y - loose.y) * ZS) > LOOSE) loose = null;                        // отошёл — упоры снова держат: горит мир или нет (looseStep без огня зовётся, только когда упёрся)
  const F = burnTick(dt, nearTown(), !UND && !cart, atFire()); handTick(dt, F);
  // пока идёт шов, странник тоже идёт: путь считается по земле под ногами, а не по прежней зоне
  { const z = UND || cart || S.ride || HST.inside ? null : seam ? zoneOf(S.x, S.y) : curZone; if (z && z.ring >= 1 && z.ring <= RINGS) { const d = trailAt ? Math.hypot(S.x - trailAt[0], S.y - trailAt[1]) : 0; if (d < 40 && walkCell(z.ring, z.side, d)) planHint(); trailAt = [S.x, S.y]; } else trailAt = null; }
  palHum = 0; if (UND || cart || !burnsAt(F)) return;
  if (beaconsLit > 0 && sheet && !seam && beaconsNow(sheet.hour).length !== beaconsLit) setBeacons(sheet.hour);           // огонь дошёл до ориентира или вышки — огонёк на горизонте гаснет
  // кромка рядом: гул и редкий треск — тише, чем у края
  { if (S.t - palEarAt > 0.2 || S.t < palEarAt) { palEarAt = S.t; palEar = palOn ? palNear(F, palPts, S.x - CX, (S.y - CY) * ZS) : 0; } const k = HST.inside ? 0 : palEar * (1 + 0.6 * hand.kin); palHum = 0.36 * k; if (k > 0.15 && S.t >= palCrack) { palCrack = S.t + 0.25 + Math.random() * (2.4 - 1.5 * k); USND.crackle(0.55 * k); } }
  if (S.t - fireAt > 1 || S.t < fireAt) { fireAt = S.t; solidsNow(); looseStep(); if (holeBase.some(q => q.on)) setHolesNow(); const n = lights.filter(L => (L.burn !== undefined && F > L.burn) || (L.who && (L.who.left || (L.who === solFig && solRise() > 0)))).length; if (n !== litOut && sheet) { litOut = n; sheet.points(sheet.hour); } }   // litOut — сколько огней мест уже погасло: точки их окон гаснут с ними
  // сидишь на бревне и смотришь, как догорает городок, — он догорает (moveTo сажает обратно). Стоишь — кадр только замирает; идёшь — тихая досборка
  // дом далеко (его и не видно) — ради него стоящего не останавливают: сменится, когда странник пойдёт
  const still = Math.hypot(S.vx, S.vz) <= 8, off = still && Math.hypot(S.x - WHL.x - WHL.w / 2, (S.y - WHL.y - WHL.h) * ZS) > HOUSE_FAR;
  if (F > houseNext && houseSeen()) houseAt = S.t; const home = F > houseNext && !off && (S.t - houseAt > HOUSE_AWAY || S.t < houseAt) && !(S.t < houseWait && houseWait - S.t <= HOUSE_REST);
  if ((F > burnNext || home) && quietNow()) { seamStart(still ? 'hold' : 'recenter'); seam.home = !(F > burnNext); }
}
// ── звук наверху (oversound.js; правила — weave/REST_SOUND_2026-12-28.md §2) ── раз в шаг мира, последним: ветер, ноги, костёр, дверь, Сол, бумага. Дела — в doDeed.
// Мир замер (падение, заглавная, шов, вагонетка) — сюда не доходит, и всё, что тянулось, сходит само
const SIDE = 0.75;                                       // вещь сбоку — не в одно ухо: в наушниках это режет
const EAR = { t: -1e9, foot: 0, go: false, sp: 0, at: -1e9, leaf: 0, ash: false, page: null, line: 0, talk: null, i: 0 };
const heard = (X, Z) => { const dx = X - (S.x - CX), dz = Z - (S.y - CY) * ZS; return [Math.hypot(dx, dz), OSND.panOf(dx, dz, S.yaw) * SIDE, OSND.backOf(dx, dz, S.yaw)]; };
// что под ногой (oversound.js footing — выбор, здесь — факты): пол места — камень, а в кратере и русле — песок, на упавшем щите — доски
const FLOOR_OF = [['crater', 'sand'], ['riverbed', 'sand'], ['billboard', 'wood']].map(([id, m]) => [loc(id), m]);
const floorFoot = () => { const F = !UND && S.vol && floors.find(F => S.x > F.x0 && S.x < F.x1 && S.y > F.y0 && S.y < F.y1 && (!F.on || F.on()) && F.f(S.x, S.y) !== null); return F ? F.step || (FLOOR_OF.find(([l]) => l && Math.abs(S.x - l.x - l.w / 2) < 110 && Math.abs(S.y - l.y - l.h) < 110) || [0, 'stone'])[1] : null; };   // step — чем звучит под ногой, если вещь сказала сама
const underFoot = () => MGAME.on ? 'page' : OSND.footing({ under: UND ? UND.key : null, house: HST.inside && !HST.gone, floor: floorFoot(), ash: EAR.ash, x: S.x, y: S.y, ring: curZone.ring, surf: UND ? '' : onIce(S.x, S.y) ? 'ice' : surfaceAt(S.x, S.y, W.locations), trail: !UND && onDoorTrail(S.x, S.y, 5) });
// костёр городка трещит по часам мира: щелчок, искры и вздох пламени — один миг (oversound.js crackStep, deedfx.js crackSparks)
const crackClock = {}; let cracks = [], crackN = 0;
const crackNow = () => { cracks = cracks.filter(q => S.t - q.t < DEEDS.CRACK_LIFE && q.t - S.t < 2); return cracks.reduce((k, q) => Math.max(k, DEEDS.crackFlare(S.t - q.t, q.big)), 0); };
// нога в луже: шлепок и круг (rainfall.js poolAt — та же лужа, что в земле кадра); под крышей, на полу места и на льду луж нет
const inPool = () => !UND && !(HST.inside && !HST.gone) && AIR.wet > 0.05 && R.cover < 0.5 && poolAt(S.x, S.y * ZS, AIR.wet) > 0 && !onIce(S.x, S.y) && floorFoot() === null;
function soundStep(going) {
  let tread = null; const fresh = S.t - EAR.t > 0.5 || S.t < EAR.t, F = burnNow(), sp = Math.hypot(S.vx, S.vz), n = Math.floor(S.bob - 0.75); EAR.dt = clamp(S.t - EAR.t, 0, 0.1); EAR.t = S.t;     // 0,75 круга — нижняя точка качка: нога на земле
  if (fresh || S.t - EAR.at > 0.4) { EAR.at = S.t; EAR.ash = !UND && burnsAt(F) && burnAt(S.x, S.y) < F && !sparedAt(S.x, S.y); EAR.leaf = UND || EAR.ash || HST.inside ? 0 : OSND.leafOf(W.treesIn(S.x - 170, S.y - 170, S.x + 170, S.y + 170), S.x, S.y, curZone.ring === 0); }
  if (fresh) { EAR.go = false; EAR.sp = 0; }                                            // очнулся, вышел, вернулся: шёл он не здесь — ноги не приставляет
  // ноги: идёт — звук в нижней точке; отпустил — приставил вторую; встал — следующий шаг снова первый, и он слышен скоро
  if (going && sp > 6 && n > EAR.foot) { eatFoot = { x: S.x, y: S.y, t: S.t, k: clamp((sp - WALK) / (RUN - WALK), 0, 1) }; tread = { mat: underFoot(), run: clamp((sp - WALK) / (RUN - WALK), 0, 1), soft: 1 }; if (eatSound.foot > 0.02) OSND.step(tread.mat, tread.run, eatSound.foot, UND && UND.key !== 'u6' ? 0.8 : 0); if (inPool()) { SKYS.wade(0, clamp((sp - WALK) / (RUN - WALK), 0, 1)); SKYG.wadeRing(S.x - CX - Math.sin(S.yaw) * 9, groundY(S.x, S.y), (S.y - CY) * ZS + Math.cos(S.yaw) * 9, CX, CY * ZS); } }
  else if (!going && EAR.go && EAR.sp > 20 && S.bob - 0.75 - EAR.foot > 0.35) { tread = { mat: underFoot(), run: 0, soft: 0.45 }; if (eatSound.foot > 0.02) OSND.step(tread.mat, 0, 0.45 * eatSound.foot, 0, { at: 0.12 }); }
  EAR.foot = n; EAR.go = going; EAR.sp = sp; if (!going && sp < 1) { S.bob = 0.5; EAR.foot = -1; }
  // бумага: открылась, перевернулась, легла; печать — следом. Сцену дела озвучивает само дело. В разговоре — перо писаря, на каждой реплике. В ходе мха звука нет: мох его ест
  const page = S.lookOpen ? lookShown : null, was = EAR.page, glass = (page || was || {}).glass,         // восьмое письмо — экран: бумаге молчать
     turned = page && (page !== was || lookLine !== EAR.line), said = talk && (talk !== EAR.talk || talk.i !== EAR.i);
  if (UND && UND.key === 'u6') { /* тихо */ } else if (said) OSND.pen();
  else if (!talk && turned) { if (page !== was) OSND.stampHush(); if (!glass && (page === was || page.sermon || !(page.deed || page.down))) OSND.paper(was ? 'turn' : 'open'); if (page !== was && /stamped|acted/.test($('p3look').className)) OSND.stamp(CALM ? 0 : OSND.STAMP_AT); }
  else if (!S.lookOpen && (was || EAR.talk) && !fresh) { OSND.stampHush(); if (!glass) OSND.paper('lay'); }
  EAR.page = page; EAR.line = lookLine; EAR.talk = talk; EAR.i = talk ? talk.i : 0;
  // съел спорынью (eatsound.js): у W нити молчат, смотрит в глаза — смолкает всё, кроме костра; в доме и под землёй нитей нет
  if (eatNow() > 0) { const dW = live && live.w && !UND ? Math.hypot(live.w[0] - S.x + CX, live.w[2] - (S.y - CY) * ZS) : Infinity; eatSound.step(EAR.dt || 1 / 60, { k: eatNow(), on: !MGAME.on, threads: threadsAt(S.x, S.y, S.camY, S.yaw), w: smooth((300 - dW) / 180), stare: gazeOf(TRIP.gaze), step: tread, house: HST.inside && !HST.gone, under: !!UND, shut: TRIP.shut, calm: CALM }); }
  if (UND) { skySound(1 / 60, 1); return; }
  const wall = HST.inside && !HST.gone ? 1 - 0.55 * HST.door : 0;                        // за стеной; дверь открыта — слышнее
  skySound(EAR.dt || 1 / 60, wall);
  const hears = NSND.worldEar(NOON3);                                                    // перед красным полднем мир смолкает по одному: листва, ветер, костёр; шаг — последним
  OSND.wind(MGAME.on ? 0 : W.wind.at(S.x, S.y).s * NOON3.wind * (EAR.ash ? 0.18 : 1) * (AIR.line ? 0.35 : 1), wall, EAR.leaf * hears.leaf);
  if (HST.at && !HST.gone) { const [d, pan, back] = heard(HST.at.gx - CX, (HST.at.gy - CY) * ZS); OSND.door(HST.door, HST.want, smooth((300 - d) / 240), pan * Math.min(1, d / 30), back); }
  // ближний огонь: костёр городка, малый костёр W у края. На пепле городка костёр — единственное, что звучит: слышен от дома и ведёт
  { let L = null, near = Infinity; for (const q of lights) if (q.fire && !(q.burn !== undefined && F > q.burn)) { const d = Math.hypot(q.X - S.x + CX, q.Z - (S.y - CY) * ZS); if (d < near) { near = d; L = q; } }
    if (L) { const [d, pan, back] = heard(L.X, L.Z), home = live && L === live.light, ash = home && townEmpty() ? CRACKLE_R : 0, C = OSND.crackStep(crackClock, S.t, ash);
      if (home && !CALM && TK === null) for (const q of C) cracks.push({ t: S.t + q.at, big: q.big, seed: crackN++ });   // тот же щелчок — искрам
      OSND.hearth(d, pan, Math.max(back, wall), ash, (home ? 1 : 0.6) * (1 - 0.6 * wall) * hears.fire, C); } }
  if (solFig) { const [d, pan, back] = heard(solFig.p[0], solFig.p[2]); OSND.sol({ g: solUp(), q: burnsAt(F) ? Math.max(0, (F - solFig.b) / RISE.WAY) : 0, tk: TK !== null ? TK : S.t * 60, breath: RISE.BREATH, d, pan, back: Math.max(back, wall) }); }
}
let benchOn = false;
function step(dt) {
  S.t += dt;
  if (AUTO && !THEATER.reh) { AUTO.tick(dt); if (S.busy) return; }        // автобегалка: что играет, куда идти и куда смотреть; на репетиции гость сидит
  if (HEAR_ON) { const raw = earNow(); stoodFor = !S.seated && Math.hypot(S.vx, S.vz) > (AUTO ? 30 : 2) ? 0 : stoodFor + dt; heardStep(dt, raw, S.t * 60, !!S.fall, HEAR_ALL ? 1 : listening(raw)); }
  if (STAGE && HEAR_ON) STAGE.beat(S);                    // удар — круг от ног (stagewave.js)
  if (S.fall) { lookLag(dt); fallStep(dt); return; }      // падаешь: мир стоит — ни часов, ни шва, ни хода; оглядеться можно
  if (CLOCK) { const ph0 = S.phase; S.phase = clockStep(S.phase, dt, W.DAY_LEN); if (S.phase < ph0 - 0.5) { TALK.talkNextDay(); DEEDS.nextDay(); } }
  weatherStep(dt);
  residentsStep(dt);
  fireStep(dt);
  eatStep(dt);
  THEATER.step(dt);                                       // Театр Теней: куда светит фонарь; на репетиции — доля песни
  if (THEATER.clean() !== benchOn) { benchOn = !benchOn; $('p3').classList.toggle('bench', benchOn); }      // сидит и смотрит — подписи погасли (page.html #p3.bench)
  planeTick();   // сутки идут сами (перевалили — следующие сутки в шапке протокола): за заглавной и пока мир дособирается шага нет — час стоит
  if (cart) { skySound(dt, 1); if (seam) seamStep(dt); cartTick(dt); return; }   // карта вагонетки: своя езда — без смены зоны, счёта юга и хода ногами
  if (S.ride) { lookLag(dt); if (keys.has('ArrowLeft')) S.yaw -= 1.7 * dt; if (keys.has('ArrowRight')) S.yaw += 1.7 * dt; RIDE.step(dt, keys.has('KeyS') || keys.has('ArrowDown') || (stick.on && stick.dy > 0.35)); restTick(dt, true); soundStep(false); return; }      // ведёт вещь (ride.js): ни шага, ни шва, мох отпускает, как на ходу; «назад» — слезть
  if (!UND && !HST.inside) lineStep(S.x, S.y);
  // смена зоны (кольцо или сторона) — шов: кадр распускается, за изнанкой мир дособирается; ушёл далеко — тихая досборка
  if (GAME && !S.wake && !HST.inside && !seam && !UND && hand.t < 0 && !TRIP.lid) {                 // рука у горящего городка — восемь секунд мир подождёт; глаз моргает (eattrip.js) — секунду: иначе веко застыло бы полузакрытым на всю сборку
    const z = zoneOf(S.x, S.y);
    if (curZone.ring >= 0 && (z.ring !== curZone.ring || z.side !== curZone.side)) seamStart(seamKind(curZone, z));
    else if (farOff(S.x - CX, S.y - CY) && !S.lookOpen && !talk) seamStart('recenter');      // бумагу дочитывают, разговор договаривают — мир подождёт
  }
  // разлив нилометра (канон nileLevel): секунды наверху, на юге колец эпох; внизу у шкалы — влажный след, выше девятой зарубки — ниша
  if (GAME && !UND && curZone.ring >= 1 && curZone.ring <= 9 && curZone.side === 'south') { pocket.south += dt; southSave += dt; if (southSave > 5) { southSave = 0; savePocket(); } }
  if (seam && seamStep(dt)) return;                      // распустился — мир пошёл собираться
  // веки по воле мира (поезд забрал): сошлись — место сменилось; открылись — слово места
  if (lid.v !== lid.to) lid.v = lid.to > lid.v ? Math.min(lid.to, lid.v + dt * lid.sp) : Math.max(lid.to, lid.v - dt * lid.sp);
  if (lid.go && lid.v >= 1) { const go = lid.go; lid = { v: 1, to: 0, sp: 1 / 1.8, say: lid.say, go: null }; loadScene(go).catch(fail); return; }
  if (lid.under && lid.v >= 1) { const u = lid.under; noteWay('pithos', u.key); lid = { v: 1, to: 0, sp: 1 / 1.8, say: null, go: null }; loadUnder(u.key, false, u.from).catch(fail); return; }   // уснул — ход мха
  if (lid.say && lid.to === 0 && lid.v < 0.4) { openText({ name: '', look: lid.say }); lid.say = null; }
  houseStep(dt);
  let f = 0, s = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
  if (keys.has('KeyD')) s += 1;
  if (keys.has('KeyA')) s -= 1;
  if (keys.has('ArrowLeft')) S.yaw -= 1.7 * dt;
  if (keys.has('ArrowRight')) S.yaw += 1.7 * dt;
  lookLag(dt);
  if (stick.on) { const l = Math.hypot(stick.dx, stick.dy), g = l < 0.12 ? 0 : Math.pow((l - 0.12) / 0.88, 1.5) / l;   // у середины — мягче: мёртвая зона и кривая
    f += -stick.dy * g; s += stick.dx * g; }
  if (AUTO && !THEATER.reh) [f, s] = AUTO.walk(f, s);                     // ноги автобегалки — те же f и s, что у клавиш
  if (talk) { f = 0; s = 0; }                             // говорят стоя (как в прежней игре): уйти — «Уйти» или Esc; ход не поднимает сидящего и внизу не считается
  if (UND) { const moved = Math.hypot(f, s) > 0.01 || Math.hypot(S.vx, S.vz) > 3; if (UND.ride) { f = 0; s = 0; } underStep(dt, moved); if (!UND) return; }
  else { pithosStep(dt, Math.hypot(f, s) > 0.01 || Math.hypot(S.vx, S.vz) > 3);
    if (S.lying) { if (Math.hypot(f, s) > 0.01 && !lid.under) { S.lying = null; dropFocus(); } else { S.lying.t = Math.min(1, S.lying.t + dt / 1.2); const k = S.lying.t * S.lying.t * (3 - 2 * S.lying.t); S.x = S.lying.x + (S.lying.tx - S.lying.x) * k; S.y = S.lying.y + (S.lying.ty - S.lying.y) * k; f = 0; s = 0; S.vx = 0; S.vz = 0; } } }
  if (!UND && pocket.shadow && W.skyAt(S.phase).sun) { pocket.shadow = false; savePocket(); }   // тень цветка держится до первого дневного света (канон): наверху, днём
  // сидит на краю кровати, пока не шагнул: шагнул — встал. В первое пробуждение — не раньше, чем веки открылись совсем; в долгое, среди развалин, —
  // не раньше третьей секунды: тогда шаг и открывает глаза (wakeSkip), а раньше уходил бы из дома вслепую
  if (S.seated) { if (Math.hypot(f, s) > 0.01 && (!S.wake || (!S.wake.first && (!S.wake.slow || S.wake.t > 3)) || S.wake.t / S.wake.len > 0.87)) { S.seated = false; wakeSkip(); } else { f = 0; s = 0; } }
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const areaNow = UND ? UND.P.area(S.x - CX, (S.y - CY) * ZS) : null, abyssNow = !!(UND && UND.P.heart && UND.P.heart(areaNow));
  const pace = ((keys.has('ShiftLeft') || keys.has('ShiftRight')) ? RUN : WALK) * (UND && UND.P.pace ? UND.P.pace(areaNow) : 1), top = UND || !(hand.drag > 0) ? pace : slowed(pace, hand.drag);   // засмотрелся на ладонь — шаг сам замедлился (ember.js)
  const sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
  const wantX = (-sn * f - cs * s) * top, wantZ = (cs * f - sn * s) * top;
  const going = l > 0.01;
  // край: жар вяжет ход, проход ведёт, песок держит; лента тянет сама — это снос, а не шаг
  const atEdge = !UND && !HST.inside; let pullX = 0, pullY = 0;
  if (atEdge) { edgeTick(dt, wantX, wantZ, going); if (edgeSt.depth >= 0 && !seam) [pullX, pullY] = rotPull(rot, { x: S.x, y: S.y, walk: WALK, wantX, wantY: wantZ, yaw: S.yaw }); if (MGAME.on) [pullX, pullY] = MGAME.pull([pullX, pullY], [wantX, wantZ], outwardAt(S.x, S.y), edgeSt.depth); }
  else { wantK[0] = wantX; wantK[1] = wantZ; wantK[2] = 1; USND.fireWall(0); USND.edgeCall(0); }   // под землёй и дома огня не слышно
  const rate = (going ? 3.6 : 5.5) * dt * wantK[2];
  S.vx += (wantK[0] - S.vx) * Math.min(1, rate); S.vz += (wantK[1] - S.vz) * Math.min(1, rate);
  const sp = Math.hypot(S.vx, S.vz);
  if (sp > 20) { keysSay('step'); if (HINT.walk) hintSet('walk', false); }                       // пошёл: строка клавиш и призрак стика это знают
  if (sp > 0.05 || pullX || pullY) {
    const h0 = footY(S.x, S.y);
    let nx = S.x + S.vx * dt, ny = S.y + S.vz * dt / ZS;
    const rise = (footY(nx, ny) - h0) / Math.max(0.01, sp * dt);
    const k = rise > 0 ? 1 / (1 + 1.5 * rise) : abyssNow ? 1 : 1 + 0.12 * Math.min(1, -rise);   // в бездне ход по стуку сердца: под горку не разгоняются
    nx = S.x + (S.vx * k + pullX) * dt; ny = S.y + (S.vz * k + pullY) * dt / ZS;
    const cur = { x: S.x - 6, y: S.y - 23 };
    // объёмные вещи не пускают в себя (в объёмном виде): кто уже внутри — выйти может
    let lbom = false;                                                                         // упёрся в камень, которого не видит: вокруг городок целый (eatghost.js)
    const ring = (x, y) => {
      if (!S.vol) return false;
      for (const b of blockers) {
        if (!holds(b)) continue;                                                            // дверь открыта — не держит
        if ((b.top !== undefined && h0 > b.top - 3) || (b.low !== undefined && h0 < b.low - 3)) continue;   // стоишь выше его верха или под его низом — не держит
        if (b.door && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) { HST.want = 1; return true; }   // не заперта: толкнул — пошла
        if (stops(b, S.x, S.y, x, y, ZS, inSlab)) { if (b.ruin && GHOST.on && x === nx && y === ny) lbom = true; return true; }
      }
      return false;
    };
    // край высокого пола (лестница развалины, o.ledge): с него не шагают в пустоту — ни вниз с площадки, ни мимо марша
    const ledge = !UND && S.vol && floors.some(F => F.ledge && (!F.on || F.on()) && S.x > F.x0 && S.x < F.x1 && S.y > F.y0 && S.y < F.y1 && F.f(S.x, S.y) !== null);
    let steep = false;                                                                        // шаг не пустила крутизна земли, а не вещь
    const free = UND ? (x, y) => {                                                            // изнанка: сквозь породу не ходят
      const v = UND.P.floor(x - CX, (y - CY) * ZS), len = Math.hypot(x - S.x, (y - S.y) * ZS);
      if (v === null || (v - h0) / Math.max(0.01, len) >= 2.4) return false;
      if (UND.P.floor(S.x - CX, (S.y - CY) * ZS) === null) return true;
      for (let k = 1, n = Math.ceil(len / 2); k < n; k++) { const f = k / n; if (UND.P.floor(S.x + (x - S.x) * f - CX, (S.y + (y - S.y) * f - CY) * ZS) === null) return false; }   // по пути — пол: длинный шаг не перепрыгнет дверь
      return true;
    }
      : (x, y) => { if (W.isBlocked(x - 6, y - 23, solidLocs, cur) || ring(x, y) || edgeBlocked(edgeSt, x, y)) return false;
        const len = Math.hypot(x - S.x, (y - S.y) * ZS); for (let k = 1, n = Math.ceil(len / 2); k < n; k++) if (ring(S.x + (x - S.x) * k / n, S.y + (y - S.y) * k / n)) return false;   // бегом при тридцати кадрах шаг длиннее листа бумаги: сквозь него не проскочить
        const up = footY(x, y) - h0; if (ledge && up < -LEDGE - len) return false;
        // крутизна — на расстоянии не короче STAIR: шаг при шестидесяти кадрах в секунду короче ступени, и своя ступень у двери дома казалась обрывом
        if (up <= 0 || len >= STAIR) return !(steep = !(up / Math.max(0.01, len) < 2.4)); const k = STAIR / Math.max(0.01, len); return !(steep = !(Math.max(up, footY(S.x + (x - S.x) * k, S.y + (y - S.y) * k) - h0) / STAIR < 2.4)); };   // len: бегом при редких кадрах шаг длиной в полмарша — это ступени, а не обрыв
    // круглый упор — столб, дерево, прутья купола — обходят, а не упираются: шаг выталкивает по радиусу круга, и остаётся ход вдоль него
    const around = () => {
      if (UND || !S.vol) return null;
      let X = nx, Y = ny, hit = false;
      for (let i = 0; i < 3; i++) { let on = false; for (const b of blockers) { if (b.r === undefined || !holds(b)) continue; const dx = X - b.x, dy = (Y - b.y) * ZS, d = Math.hypot(dx, dy); if (d >= b.r || d >= Math.hypot(S.x - b.x, (S.y - b.y) * ZS)) continue; const k = (b.r + 0.02) / Math.max(d, 1e-3); X = b.x + dx * k; Y = b.y + dy * k / ZS; on = hit = true; } if (!on) break; }
      return hit && Math.hypot(X - S.x, (Y - S.y) * ZS) > 0.03 * Math.hypot(nx - S.x, (ny - S.y) * ZS) && free(X, Y) ? [X, Y] : null;
    };
    // складка земли круче шага (гребень бархана в чистом поле): не встаёт, а соскальзывает вдоль неё — тот же шаг, повёрнутый на 35, 60 или 80 градусов
    const aslant = () => { const dx = nx - S.x, dz = (ny - S.y) * ZS; for (const a of [0.6, -0.6, 1.05, -1.05, 1.4, -1.4]) { const c = Math.cos(a) * 0.85, s = Math.sin(a) * 0.85, X = S.x + dx * c - dz * s, Y = S.y + (dx * s + dz * c) / ZS; if (free(X, Y)) return [X, Y]; } return null; };
    let q = null;
    if (free(nx, ny)) { S.x = nx; S.y = ny; }
    else if ((q = (steep && !UND && !ledge && aslant()) || around())) { S.x = q[0]; S.y = q[1]; }
    else if (free(nx, S.y)) { S.x = nx; S.vz *= 0.5; }
    else if (free(S.x, ny)) { S.y = ny; S.vx *= 0.5; }
    else { S.vx = 0; S.vz = 0; }
    stuckT = Math.hypot(S.x - (cur.x + 6), S.y - (cur.y + 23)) < 0.05 ? stuckT + dt : 0; if (stuckT > 0.8) { stuckT = 0; looseStep(true); }
    if (lbom && going && sp > 12 && Math.hypot(S.x - (cur.x + 6), S.y - (cur.y + 23)) < 0.4 * sp * dt && TRIP.knock()) USND.thud();                                // глухой удар, глаз моргнул — и полторы секунды видит пепелище (eattrip.js knock)
    if (going) S.bob += sp * dt / OSND.strideOf(sp);            // один шаг — один качок (прогоны UX, У11: было пять в секунду); несёт или скользит — не шагает
  }
  solPush(dt); roamStep(dt);
  // последним движением — и только наружу: по льду и жиже заносит за черту и того, кто встал, а шаг назад или вбок оттуда — спасение, всегда
  if (atEdge && going && !seam && (MGAME.on ? MGAME.over(edgeSt.depth, [wantX, wantZ], outwardAt(S.x, S.y)) : fallsAt(edgeSt.depth, rot.level))) { const o = outwardAt(S.x, S.y); if (wantX * o[0] + wantZ * o[1] > 0) { fallStart(); return; } }
  const want = footY(S.x, S.y) + (S.lying ? EYE_LIE + (EYE - EYE_LIE) * (1 - S.lying.t) : S.seated ? EYE_SIT : EYE - (atEdge && !MGAME.on ? wadeAt(edgeSt.elem, edgeSt.depth) : 0));   // песок и жижа — вязнешь: глаз ниже
  S.camY += (want - S.camY) * (1 - Math.exp(-dt / (S.seated ? 0.085 : 0.16)));
  // W стоит как стоит (вполоборота к огню); за идущим поворачивает только голову — немного и не сразу.
  // Занят он по своему ритму (life.js wMode): каскад, нож на пальце, у огня; от того, рядом ли странник, это не зависит
  if (live && live.w) {
    const ex = S.x - CX, ez = (S.y - CY) * ZS, tkN = (TK !== null ? TK : S.t * 60) + HEAR.w, first = live.mem.tkJ === undefined, night = skyLight().time === 'ночь', J = live.sim.jug;
    jugDrive(J, live.mem, t => wMode(t, night), tkN);
    live.yaw = W_YAW + live.turn * sitOf(J);                                            // садясь, поворачивается к огню
    const want = wHeadWant(J, live.yaw, Math.atan2(live.fire[0] - live.w[0], live.fire[2] - live.w[2]), { a: Math.atan2(ex - live.w[0], ez - live.w[2]), d: Math.hypot(ex - live.w[0], ez - live.w[2]) });
    // съел спорынью — один раз за игру он поднимает голову и смотрит в глаза; рук не останавливает (eattrip.js gazeOf)
    const gz = gazeOf(TRIP.gaze), to = gz > 0 ? want + (clamp(wrapA(Math.atan2(ex - live.w[0], ez - live.w[2]) - live.yaw), -GAZE_MAX, GAZE_MAX) - want) * gz : want;
    S.wHead = first ? want : S.wHead + clamp(to - S.wHead, -(0.9 + gz) * dt, (0.9 + gz) * dt);
    J.nod = gz > 0 ? gz * clamp(Math.atan2(live.w[1] + W_FACE - S.camY, Math.hypot(ex - live.w[0], ez - live.w[2])), -0.1, 0.5) : 0; live.sim.sky = smooth((gz - 0.55) / 0.4);      // лицо у него выше глаз странника: смотрит вниз, а в глазу — небо
    live.light.boost = tossFlare(J, tkN);
  }
  // приношение (deeds.js): «Пламя оседает, как весы под гирей, и выпрямляется» — свет с ним
  if (live && live.light) { const sk = DEEDS.fireSink(deedAge('campfire')); live.light.boost = (live.w ? live.light.boost : 1) * (1 - 0.5 * sk) * (1 + 0.08 * HEAR.slow - 0.1 * HEAR.hush) * (1 + (hand.kin > 0 ? 0.3 : 0.6) * hand.kin); live.light.full = live.light.boost * (1 + 0.22 * crackNow()) * (1 - 0.22 * HEAR.hush); }   // full — земле; стенам — без щелчка: штрих на них встаёт по порогу, и на каждый щелчок стена дома №7 мигала целиком (замер 28.12)
  focus();
  soundStep(going);
  if (walls.length && !UND) wallsTick(dt);
  if (firstWalk) { const rec = walkStep(firstWalk, dt, { inside: HST.inside, ok: !UND && !cart && !S.fall && !S.wake && !HST.gone, x: S.x, y: S.y, yaw: S.yaw, d: Math.hypot(S.x - HEART.x, S.y - HEART.y), sat: S.seated }); if (rec) { saveFirst(rec); firstWalk = null; } }
  POSTAL.tick(dt); NOTED.tick(dt); planTick(dt); FLIP.tick(dt); wetTick(dt); aimStep(dt); if (postMem.got.size !== lettersIn) { lettersIn = postMem.got.size; opisBtn(); } if (HINT.opis && S.t > HINT.opis) { HINT.opis = 0; opisLine(false); } if (HINT.plan && S.t > HINT.plan) { HINT.plan = 0; planLine(false); }
  restTick(dt, going);
}

// что перед глазами и близко — у того можно спросить слова осмотра (те же, что в игре). Берётся та вещь, на которую смотрят:
// угол от середины кадра, делённый на её угловой радиус (ux.js focusScore); конус — не шире кадра (прогоны UX 21.12, У1:
// стоя на телефоне конус ±25,8° был шире кадра ±14,4° — подпись и кнопка дела бывали у вещи вне кадра; у W бирка у костра
// забирала фокус от 178 до 41 ед.). В доме вещь с делом вблизи — по горизонтали (У8: дверь ниже глаза)
// подпись дела — знаки текстовым видом (критика 22.12, И4; ux.js textSign): ❄ ✝ ⚖ ♠ ✉ ☂ не уходят в цветные эмодзи
const useLab = T => textSign(T.useLabel || (T.room ? '⌂ выйти' : '⌂ войти'));
// взгляд ушёл с вещей при открытой бумаге осмотра: с какой секунды мира (S.t); null — вещь в фокусе, бумаги нет или её открыл
// не взгляд. Бумага закрывается, когда вещи нет PAPER.AWAY секунд подряд (критика 22.12, В3 б: её закрывало движение мыши
// на 188 px — конус фокуса; правило «отвернулся — бумага закрылась» остаётся)
let lookAway = null;
// внутри вещи, которая молчит, издали не зовёт и чужое: в храме Весты над спрятанным огоньком всплывал маяк. Радиус — от середины места
const HUSH = { path_vesta: 48, path_asagao: 24 }; let hushAt = [];
const hushed = T => !T.act && !T.room && hushAt.some(q => Math.hypot(S.x - q.x, S.y - q.y) < q.r) && Math.hypot(T.X - S.x + CX, T.Z - (S.y - CY) * ZS) > 120;
let nameOld = false;                                      // подпись осталась от прежней сцены (тихая пересборка)
function focus() {
  const ex = S.x - CX, ez = (S.y - CY) * ZS, eye = { x: ex, z: ez, y: S.camY, yaw: S.yaw, pitch: S.pitch }, cone = focusCone(Math.tan(FOV_Y / 2) * R.w / R.h);
  let best = null, bs = Infinity;
  for (const T of targets) {
    const held = S.lookOpen && T === S.focus;                                                    // открытую бумагу огонь не обрывает: место догорело, а её дочитывают — пока не отвернулся
    if ((!!T.room !== HST.inside && !(HST.gone && T.room)) || (!held && ((T.shown && !T.shown()) || hushed(T)))) continue; // сквозь стену не смотрят; у сгоревшего дома стены нет
    const q = focusScore(T, eye, cone); if (q === null) continue;
    if (held && T.shown && !T.shown()) { best = T; break; }
    if (q < bs) { best = T; bs = q; }
  }
  // обошёл вещь — она показывает изнанку: подпись и осмотр — оборота (угол от вещи к страннику близок к её «спине»)
  const atBack = !!(best && best.back && (() => { let d = Math.atan2(ex - best.X, ez - best.Z) - best.back.dir(); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < 1.0; })());
  if (best && !!best.atBack !== atBack) { best.atBack = atBack; if (best === S.focus) { const nm = atBack ? best.back.name : best.name; $('p3name').textContent = nm || ''; $('p3name').hidden = !nm; } }
  if (best !== S.focus || nameOld) {
    S.focus = best; nameOld = false;
    const nm = best ? (best.atBack ? best.back.name : best.name) : '';
    $('p3name').textContent = nm || '';
    $('p3name').hidden = !nm;
    $('p3bLook').hidden = !best || !(best.look || best.stamp);
    const ub = $('p3bUse'); ub.hidden = !(best && best.use); if (best && best.use) ub.textContent = useSaid = useLab(best);
    lookAway = !best && S.lookOpen && !talk ? S.t : null;
  } else if (best) {                                                                       // та же вещь, а дело у неё появилось или ушло (подошёл, встал)
    const u = best.use, ub = $('p3bUse'), lab = u ? useLab(best) : '';
    if (ub.hidden === !!u || (u && useSaid !== lab)) { ub.hidden = !u; if (u) ub.textContent = useSaid = lab; }
  }
  if (lookAway !== null && (S.focus || !S.lookOpen || talk)) lookAway = null;
  if (lookAway !== null && paperAway(S.t - lookAway)) closeLook();
}
let lookLines = [], lookLine = 0, lookTalk = null;
// ── бумага осмотра (критика 22.12, В3; чистые правила — ux.js PAPER) ──
// лист на бумаге: слова — с типографикой вывода (И5: пробел перед тире и после однобуквенного предлога — неразрывный; каталог
// и записка в канцелярию — прежние слова, lookShown.look); pageAt — когда лист встал: первые 0,25 с его не листают (в)
let pageAt = -1e9, shutAt = -1e9;                         // shutAt — когда бумагу закрыло дочитавшее нажатие: его дребезг не открывает осмотр заново
// когда сделано нажатие, которое сейчас обрабатывается (bindInput): сроки бумаги и спуска меряются временем события, а не
// обработки — на медленном кадре обработка опаздывает, и два E, нажатые за 0,1 с, приходят в лист с разницей в полсекунды
let evAt = 0;
function putPage(text) {
  $('p3lookText').textContent = typo(text); pageAt = performance.now();
  if (!talk) pageMeta();
}
// чей лист на бумаге: у письма она своего времени (page.html [data-post]) и печать отправителя; у прочего — имя вещи и печать её места, малой строкой. Развернул письмо из ящика — прочитал
let lookMeta = [], lookOwnPlace = '';
function pageMeta() {
  const q = lookMeta[lookLine] || null, box = !!(lookShown && lookShown.pages), pl = q ? q.place : lookOwnPlace, at = lookPlaceEl();
  if (q) $('p3look').dataset.post = q.post; else delete $('p3look').dataset.post;
  { const p = lookMeta[lookLine - 1]; if (q && p && p.post === q.post) $('p3look').dataset.sheet = 2; else delete $('p3look').dataset.sheet; }       // второй лист того же письма — сноска, мелким
  at.textContent = pl; at.hidden = !pl;
  $('p3lookName').hidden = !(lookShown && lookShown.name) || (box && !!q);
  if (box) { const st = $('p3lookStamp'), a = !q && !!st.textContent; st.hidden = !a; $('p3look').classList.toggle('acted', a); }       // печать канцелярии — на извещении, а не на чужих письмах
  if (q && box) readPost(q.post);
  { const n = lookShown && lookShown.note; if (n) { $('p3look').dataset.note = String(n).padStart(3, '0'); } else delete $('p3look').dataset.note; }                                    // карточка описи: номер — в углу (page.html [data-note])
}
// сколько ещё прокручивать открытую бумагу (null — нечего; бумага с печатью не прокручивается)
function paperLeft() {
  const el = $('p3look');
  return el.classList.contains('stamped') ? null : paperScroll(el.scrollTop, el.clientHeight, el.scrollHeight);
}
// (а) бумага помнит лист: осмотр вещи закрылся недочитанным (взгляд ушёл, Esc, его сменила сцена) — E у той же вещи в течение
// минуты открывает с того же листа. Это тот же осмотр: ни нового счёта, ни новой подробности. Счёт осмотра остаётся на
// открытии: по нему повторный осмотр выбирает слова в тот же миг (world/relook.js relookText) и «был у алтаря» у речи огня
// (doDeed) — перенос на дочитывание сдвинул бы подробности на осмотр и поменял бы условие дела
// Лицо вещи и её оборот — разные бумаги: у каждой свой лист (ключ — сама вещь или её оборот). Лист помнится, пока у вещи те же
// слова (base): сменились — делом (журнал подписан, капсула взята), сутками в доме, правкой канцелярии — это уже другая бумага,
// её открывает новый осмотр с первого листа
let lookOwn = null;                                       // чей осмотр на бумаге: { key — вещь или её оборот, o — что открыто, front, base — слова вещи при открытии }
const lookKept = new Map();                               // вещь (или оборот) → недочитанная бумага: { o, front, base, seam, talk, line, top, t }
function keepLook() {
  const own = lookOwn; lookOwn = null;
  if (!own || !S.lookOpen) return;
  if (lookLine < lookLines.length - 1 || paperLeft() !== null) {
    for (const [key, k] of lookKept) if (!paperKept(S.t - k.t)) lookKept.delete(key);
    lookKept.set(own.key, { ...own, seam: (lookShown && lookShown.seam) || null, talk: lookTalk, line: lookLine, top: $('p3look').scrollTop, t: S.t });
  }                                                       // дочитанную помнить нечего: её запись снята ещё при открытии (openLook)
}
// осмотр фигуры, у которой есть разговор: дочитал осмотр — дальше разговор (слово автора: «при нажатии на Е он осматривается,
// но не открывается окно диалога после»). Esc закрывает осмотр без разговора
function openLook() {
  if (!S.focus || !(S.focus.look || S.focus.stamp)) return;
  if (S.focus.note) { NOTED.take(S.focus); return; }                                       // записка: вещь отвечает, потом карточка (scrapgame.js)
  if (S.focus.letter) { POSTAL.take(); return; }                                           // письмо: сперва отвечает вещь, потом бумага (postgame.js)
  const f = S.focus, back = !!(f.atBack && f.back), mail = f.id === 'house_mailbox' && !back ? boxPages() : [], key = back ? f.back : f, base = String(key.look || '') + (mail.length ? '\n' + mail.length : ''), k = lookKept.get(key);
  lookKept.delete(key);
  if (k && k.base === base && paperKept(S.t - k.t)) {                                    // недочитанная — с того же листа
    openText(k.o, k.front); if (k.seam) lookShown.seam = k.seam; lookTalk = k.talk; lookOwn = { key, o: k.o, front: k.front, base };
    if (k.line > 0 && lookLines.length > 1) { lookLine = Math.min(k.line, lookLines.length - 1); putPage(lookLines[lookLine]); $('p3look').classList.toggle('more', lookLine < lookLines.length - 1); }
    $('p3look').scrollTop = k.top;
    return;
  }
  if (back) { openText(f.back); lookOwn = { key, o: f.back, front: false, base }; return; }   // с тыла — оборот, как «↺ ОБОЙТИ»
  // повторный осмотр (world/relook.js): второй и дальше — одна подробность по обстановке; видано всё — снова первый текст
  let rt = null;
  if (f.id && !f.room && !f.ruin) { noteLook(f.id); rt = f.id === 'am_hunger' && AIR.wet > 0.3 ? RELOOKS.am_hunger.find(v => v.if && v.if.includes('rain')).text : relookText(f.id, lookTags3()); saveRelook3(); }      // строку камня закрыла вода — «сейчас виден весь» уже неправда: говорит утверждённая строка про дождь   // бумага развалины — всегда первая: подробностей у вещи, которой нет, не прибавится
  // «осмотренное остаётся»: прочитал целую вещь на пепелище — стоит, хоть бы ещё и проступала; осмотрел место до огня — его вещь огонь не возьмёт
  if (f.id && !f.room && RUIN_IDS.has(f.id) && (f.whole || !f.ruin)) { const q = wholes.find(w => w.id === f.id); if (q) { if (f.whole) q.kept = true; else if (q.on && !q.on()) q.kept = true; else { q.k = 1; R.sift(q.key, 1); } } noteKept(f.id); }
  // шов показухи, проявившийся неподвижному взгляду, осмотр дописывает последним абзацем (как у прежней игры: potemkin.js lookText)
  const sm = [potSeam(f.id), wallSay(f)].filter(Boolean).join('\n\n') || null, o = rt || sm || mail.length ? { ...f, name: f.name, look: (rt || f.look) + (sm ? '\n\n' + sm : ''), pages: mail } : f;
  openText(o, !rt);
  if (sm) lookShown.seam = sm;                                                             // шов на бумаге — его не теряет и правка канцелярии (refreshLook)
  lookTalk = f.talk || (f.loc && f.use === 'talk' ? f.loc : null);
  lookOwn = { key, o, front: !rt, base };
}
// правка канцелярии принята (HOOKS.refresh): лицо вещи — новыми словами, на той же странице, без нового счёта осмотра. Вещь —
// та, чья бумага открыта: фокус за чтение мог уйти к соседке, и бумага стала бы её. Шов, дописанный осмотром (Г3), — снова
// последним абзацем: у прежней игры refreshLook пересчитывает lookText вместе со швом (круг правок 22.12, находка проверки)
function refreshLook() {
  if (!S.lookOpen || !lookShown || !lookShown.front || !lookShown.id) return;
  const T = S.focus && S.focus.id === lookShown.id ? S.focus : targets.find(t => t.id === lookShown.id);
  if (!T) return;
  const sm = lookShown.seam || null, lt = lookTalk, at = lookLine, own = lookOwn, o = sm ? { ...T, name: T.name, look: T.look + '\n\n' + sm } : T;
  lookOwn = null;                                                                          // та же бумага новыми словами: недочитанной её не запоминаем
  openText(lookShown.pages && lookShown.id === 'house_mailbox' ? { ...o, pages: boxPages(lookMeta.map(q => (q && q.post) || 0)) } : o, true);                       // письма в ящике остаются на своих листах
  lookShown.seam = sm; lookTalk = lt; lookOwn = own && { ...own, o, base: String(own.key.look || '') };   // слова вещи — уже новые
  if (at > 0 && lookLines.length > 1) { lookLine = Math.min(at, lookLines.length - 1); putPage(lookLines[lookLine]); $('p3look').classList.toggle('more', lookLine < lookLines.length - 1); }
}
// ── НАДПИСИ ЭПОХ (epochink.js; где им место — wallhand.js) ── стоят всегда, как в жизни: их сделали люди своего времени, а не взгляд странника. Место — по объёму и краске, при сборке
// сцены, пока лист под рукой (одному зданию — один раз за сеанс); сама надпись собирается, когда странник рядом (у больших — издали: far), и расходится, когда он ушёл
const wallSpots = new Map(); let walls = [], formWalls = [];   // formWalls — постройки эпох, что стоят своей формой (погост): стена — по самой форме
function wallsNew(AD, AS) {
  walls = []; if (!AD) return;
  const roads = W.arteryLines.filter(l => /^road:/.test(l.id)).flatMap(l => l.pts);
  for (const q of [...archAt, ...formWalls]) {
    const specs = inkOfArch(loc(q.id)); if (!specs.length) continue;
    const key = q.id + ':' + q.k.toFixed(3); let P = wallSpots.get(key);
    if (!P) {
      const { pos, idx, uv } = q.vol, L = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const v = toWall(q, pos[i], pos[i + 1], pos[i + 2]); L[i] = v[0]; L[i + 1] = v[1]; L[i + 2] = v[2]; }
      const ink = uv && ((a, b, c, l0, l1, l2) => { const u = (l0 * uv[a * 2] + l1 * uv[b * 2] + l2 * uv[c * 2]) % 2, v = l0 * uv[a * 2 + 1] + l1 * uv[b * 2 + 1] + l2 * uv[c * 2 + 1], i = (Math.floor(v * AS) * AS + Math.floor(u * AS)) * 4; return (AD[i] + AD[i + 1] + AD[i + 2]) / 765; });
      const maps = {}; for (const s of Object.keys(WALL_SIDES)) maps[s] = wallMap(L, idx, s, -16, WALL.HIGH + 30, ink);
      const near = roads.filter(t => Math.hypot(t.x - CX - q.X, (t.y - CY) * ZS - q.Z) < 2200).map(t => [t.x - CX, (t.y - CY) * ZS]);
      const env = wallEnv(q, maps, { height: (X, Z) => W.heightAt(X + CX, Z / ZS + CY), free: (X, Z) => !blockedAt(X + CX, Z / ZS + CY, 4), roads: near, fromWall }); env.plan = (w, x, y) => planAt(q, w, x, y); env.band = (s, a, b) => wallMap(L, idx, s, a, b, ink);
      P = placeAreas(maps, specs, env); wallSpots.set(key, P);
    }
    // у одной постройки надписи двух дальностей: мелкие — рядом, а буквы на крыше и полотнище видны с дороги
    for (const far of [false, true]) { const A = P.filter(p => !!p.spec.far === far), B = specs.filter(s => s.body && !!s.far === far); if (!A.length && !B.length) continue; walls.push({ q, P: A, B, memory: isMemory(loc(q.id).look), key: (far ? 'sign:' : 'hand:') + q.id, see: far ? WALL.FAR : WALL.SEE, drop: far ? WALL.GONE : WALL.DROP, on: false, k: -1, v: 0, at: A.length ? A.map(p => fromWall(q, ...WALL_SIDES[p.side].back(p.u + p.w / 2, p.v, wallAt(p, p.u + p.w / 2, p.v)))) : [fromWall(q, 0, 20, 0)] }); }
  }
}
// телу надписи (body) даны: plan — точка чертежа, k — сколько мер мира во всей его ширине, soil — земля под точкой
function wallsTick(dt) {
  const X = S.x - CX, Z = (S.y - CY) * ZS;
  for (const w of walls) {
    const d = Math.min(...w.at.map(p => Math.hypot(p[0] - X, p[2] - Z))), lit = w.q.spot && w.q.spot.lit() && !GHOST.on;                             // занялась — надписи с неё сходят
    if (lit || d > w.drop) { if (w.on) { R.setModel(w.key, EMPTY); w.on = false; w.k = -1; w.v = 0; } continue; }
    if (!w.on && d < w.see) { const m = new Mesh(), put = (x, y, z) => fromWall(w.q, x, y, z); inkWall(m, w.P, put); for (const s of w.B) s.body(m, put, { seed: s.seed || 1, plan: (W0, x, y) => planAt(w.q, W0, x, y), k: planK(w.q, 1), soil: (x, z) => { const g = fromWall(w.q, x, 0, z); return W.heightAt(g[0] + CX, g[2] / ZS + CY) - w.q.Y; } }); R.setModel(w.key, m.out(), { shadow: false, sift: 0, memory: w.memory }); w.on = true; w.v = d < w.see * 0.6 ? 1 : 0; }
    if (!w.on) continue; w.v = Math.min(1, w.v + dt / WALL.RISE); if (Math.abs(w.v - w.k) > 0.004) R.sift(w.key, w.k = w.v);
  }
}
// осмотр постройки договаривает её надписи словами: они на виду
const wallSay = f => { const l = f.loc || loc(f.id); if (!f.id || f.ruin || !l || !l.archDraw || !wallRows(f.id).length) return null; wallRead(f.id); const on = inkOfArch(l).flatMap(s => s.says || []), L = wallRows(f.id).some(r => r.some(s => on.includes(s))) ? wallShown(f.id) : []; return L.length ? `${wallWhere(l)}, рукой: ${L.join(' · ')}.` : null; };
// шов подделки — тому, кто его видел: проявился на POT_SEAM и больше сейчас или не позже POT_MEMORY секунд назад
function potSeam(id) {
  const f = id && potFakes.find(q => q.id === id);
  if (!f) return null;
  const at = potSeen.get(id);
  return (potReveal.get(id) || 0) >= POT_SEAM || (at !== undefined && S.t - at <= POT_MEMORY) ? seamOf(f.loc) : null;
}
// печать места (Г2, как #look-stamp прежней игры — ui.js showLook): где стоит вещь — «кольцо 1 · юг · три огня», «городок · вне
// времени»; вещь дома — «дом в городке»; внизу — «изнанка». Печать — у вещи мира, а не у сцены дела или бумажки; своя печать
// вещи (дверь — «выхода нет») стоит крупно поперёк слов — места тогда нет
function placeLine(o) {
  if (!o || o.stamp || !Number.isFinite(o.X)) return '';
  if (UND) return placeStamp({ under: true });
  const th = o.room && o.id ? HOUSE_THINGS.find(q => q.id === o.id) : null;
  if (th) return placeStamp(th);
  const l = o.id ? loc(o.id) : null;
  return placeStamp(l && Number.isFinite(l.x) ? l : { x: o.X + CX, y: o.Z / ZS + CY, w: 0, h: 0 });
}
// бумага: слова вещи или сцены ({ name, look, stamp }); абзацы — по одному, дальше — нажатием
let lookShown = null;                                    // что на бумаге: имя, слова и лицо ли это вещи (его правит канцелярия по ключу look:)
// строка печати места — под именем на бумаге (вид — page.html #p3lookPlace); ставится один раз, следом за именем
let lookPlace = null;
function lookPlaceEl() { if (!lookPlace) { lookPlace = document.createElement('div'); lookPlace.id = 'p3lookPlace'; lookPlace.hidden = true; $('p3lookName').after(lookPlace); } return lookPlace; }
// печать не проступает вместе со словами, а ложится: лист открылся — и через OSND.STAMP_AT она опускается на бумагу, в тот же миг, что стук (oversound.js stamp)
let stampFalls = null;
function stampLand(st) {
  if (stampFalls) stampFalls.cancel(); stampFalls = null;
  if (CALM || !st.animate) return;                         // «меньше движения»: печать стоит сразу — и стучит сразу (soundStep)
  const len = OSND.STAMP_AT * 1000 + 90, hit = OSND.STAMP_AT * 1000 / len;
  stampFalls = st.animate([{ opacity: 0, scale: 1.5 }, { opacity: 0, scale: 1.5, offset: hit - 0.16 }, { opacity: 1, scale: 0.97, offset: hit }, { scale: 1 }], { duration: len });   // краска сходит к своей густоте сама, без рывка
}
function openText(o, front = false) {
  keepLook();                                              // осмотр вещи сменила другая бумага (сцена дела, бумажка) — он помнит лист
  lookTalk = null; lookAway = null;
  const raw = String(o.look || '').replace(/<[^>]+>/g, '');
  lookShown = { name: o.name || '', look: raw, front, id: o.id || null, pages: !!(o.pages && o.pages.length) }; lookShown.glass = o.post === 8; lookShown.note = o.note || 0;   // id — чья это бумага: записка и правка идут к ней, а не к вещи, что сейчас в фокусе
  lookLines = raw.split('\n\n').filter(s => s.trim()); $('p3look').scrollTop = 0;                                     // прежний лист докрутили — новый начинается сверху
  if (!lookLines.length) lookLines = [raw];
  // письмо печатается на бумаге своего времени и под печатью отправителя; в почтовом ящике письма — следом за извещением, каждое своим листом (post.js)
  lookMeta = lookLines.map(() => (o.post ? { post: o.post, place: o.place || '' } : null));
  for (const p of o.pages || []) for (const s of p.text.split('\n\n')) { lookLines.push(s); lookMeta.push(p); }
  lookLine = 0; lookOwnPlace = placeLine(o);
  $('p3lookName').textContent = o.name || '';
  putPage(lookLines[0]);
  $('p3look').classList.toggle('more', lookLines.length > 1);
  // своя печать вещи — крупно поперёк слов (дверь); печать канцелярии (o.act: ruins.js STAMPS) — под словами, кривовато
  { const st = $('p3lookStamp'), a = o.stamp ? '' : o.act || ''; st.textContent = o.stamp || a; st.hidden = !st.textContent; $('p3look').classList.toggle('stamped', !!o.stamp); $('p3look').classList.toggle('acted', !!a); if (st.textContent) stampLand(st); }
  $('p3look').hidden = false; S.lookOpen = true; $('p3').classList.add('looking');
}
function advanceLook() {
  if (!S.lookOpen) return;
  // (в) лист только встал — его не листают: два E за 0,1 с пролистывали непрочитанное (и реплику беседы — к ней не вернуться)
  if (pageHeld(evAt - pageAt)) return;
  // длинная бумага сперва прокручивается на высоту окна, и только дочитанная листается (прогоны UX 21.12, У10: абзац «Бинокль
  // внутрь» на 1280×600 не влезал на 110 px, а колесо под захватом уходит в холст); бумага с печатью не прокручивается
  { const to = paperLeft(); if (to !== null) { $('p3look').scrollTop = to; pageAt = performance.now(); return; } }
  if (talk) { talkNext(); return; }
  if (lookLine < lookLines.length - 1) {
    lookLine++;
    putPage(lookLines[lookLine]); $('p3look').scrollTop = 0;
    $('p3look').classList.toggle('more', lookLine < lookLines.length - 1);
  } else { const lt = lookTalk; closeLook(); shutAt = performance.now(); if (lt) talkOpen(lt); }
}
// (г) шаг назад — PageUp и колесо вверх на верху листа: прокрученная бумага сперва идёт вверх, потом встаёт прежний лист,
// с начала. Стрелка ↑ занята ходом, протяжка по бумаге на телефоне спорит со стиком. В беседе шага назад нет: её листают
// кнопки протокола
function backLook() {
  if (!S.lookOpen || talk) return false;
  const el = $('p3look'), to = el.classList.contains('stamped') ? null : paperBack(el.scrollTop, el.clientHeight);
  if (to !== null) { el.scrollTop = to; return true; }
  if (lookLine <= 0) return false;
  lookLine--;
  putPage(lookLines[lookLine]); el.scrollTop = 0;
  el.classList.add('more');
  return true;
}
// ── РАЗГОВОР: протокол беседы на той же бумаге (proto3d/talk.js). Реплика — целиком, с её пустыми строками (у прежней
// игры абзацы внутри реплики — одна реплика); последняя — «Уйти» и пометка на полях. Пока говорят, странник стоит;
// повернул голову — бумага не закрывается (в осмотре закрывается). W своего занятия не меняет: разговор его не трогает
// У костра W на краю под последней репликой — выбор (edge.js fireOpts; подписи — самого места): «♠ Сыграть», «… Попросить пройти»,
// сдал — «♠ Ходить», «↓ Поддаться»; слова хода встают следующим листом. Доиграли или отказал — первым снова «Уйти». E жмёт первую кнопку
let talk = null;                                          // { loc, lines, i, name, done }
const refreshName = () => { const f = S.focus, el = $('p3name'); if (!f || !el) return; el.textContent = f.name || ''; el.hidden = !f.name; };
function talkOpen(loc, opts = {}) {
  if (!loc || S.wake || S.busy || seam) return;
  const { lines, set } = TALK.talkPick(loc, opts.lines || (loc.id === 'folk_nilometer' ? nileTalk() : null), townEmpty());
  if (!lines.length) return;
  if (S.lookOpen) closeLook(true);                         // очередь бумажек не трогаем: встанут, когда уйдёшь из разговора
  // в разговоре мышь отпущена (прогоны UX 21.12, У7: под захватом щелчок по «— Уйти» листал реплику дальше); был захват до
  // беседы — после неё он просится сразу, если ушли клавишей или кнопкой протокола (критика 22.12, В1: мышь после каждой
  // беседы была мертва до щелчка по кадру); на Esc не просим — тогда вернёт щелчок по кадру или клавиша хода
  const relock = !!document.pointerLockElement;
  freeLock();
  // первый разговор у огня дочитан — в следующий раз сразу его последняя реплика: выбор под ней
  talk = { loc, lines: [...lines], set, i: loc.id === FIRE_ID && TALK.talkMem.read.includes(FIRE_ID) ? lines.length - 1 : 0, name: opts.name, relock, done: false };
  TALK.talkStart(loc);
  $('p3look').hidden = false; S.lookOpen = true; $('p3').classList.add('looking', 'talking');
  drawTalk();
}
function drawTalk() {
  const { loc, lines, i } = talk, line = String(lines[i] || ''), last = i >= lines.length - 1;
  if (NOON3.mute > 0.3) talk.blind = true;                                     // буквы ушли (красный полдень): сказанного не прочесть — и беседа не дочитана, и имени не записать
  else if (TALK.talkHear(loc, line)) refreshName();                            // представился — имя в шапку сейчас же
  const h = TALK.talkHead(loc, W.skyAt(S.phase).name, talk.name), nm = $('p3lookName');
  nm.textContent = ''; nm.hidden = false;
  const who = document.createElement('span'); who.className = 'p3who'; who.textContent = h.who; nm.append(who);
  if (h.blank) { const b = document.createElement('span'); b.className = 'p3blank'; nm.append(b); }
  const when = document.createElement('span'); when.className = 'p3when'; when.textContent = h.when; nm.append(when);
  putPage(line); $('p3look').scrollTop = 0;
  $('p3look').classList.remove('more', 'stamped', 'acted'); $('p3lookStamp').hidden = true;
  const op = $('p3lookOpts'); op.textContent = ''; op.hidden = false;
  // кнопки протокола свежую реплику тоже не листают (В3 в): двойной щелчок по «Продолжить...» попадал вторым в «Уйти»
  const put = (text, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'p3opt' + cls; b.textContent = text; b.addEventListener('click', e => { e.stopPropagation(); if (!pageHeld(evAt - pageAt)) fn(); }); op.append(b); };
  const opts = talk.opts = last ? fireOpts(loc) : [];
  op.classList.toggle('choice', opts.length > 0); $('p3').classList.toggle('atfire', loc.id === FIRE_ID);
  if (!opts.length || talk.done) put(last ? TALK.LEAVE : TALK.NEXT, talkNext);
  for (const o of talk.done ? opts.slice(0, 1) : opts) put(textSign(o.label), () => talkChoose(o.key));
  // уйти можно с любой реплики (на телефоне нет Esc): разговор не дочитан — в следующий раз тот же
  if (!last || (opts.length && !talk.done)) put(TALK.LEAVE, () => talkLeave(true), ' p3leave');
  if (last && (!opts.length || talk.done)) { const mg = document.createElement('div'); mg.className = 'p3marg';
    if (hasSignature()) { mg.textContent = TALK.MARGIN_SIGNED + ' '; mg.insertAdjacentHTML('beforeend', signatureSVG(22)); } else mg.textContent = TALK.MARGIN_NONE;
    op.append(mg); }
}
// дальше: следующая реплика; на последней — первая кнопка: выбор у огня или «Уйти»
function talkNext() { if (!talk) return; if (talk.i < talk.lines.length - 1) { talk.i++; drawTalk(); } else if (talk.opts && talk.opts.length && !talk.done) talkChoose(talk.opts[0].key); else talkLeave(true); }
// ход партии у огня: слова — следующим листом. Доиграл (ходил или поддался) или попросил — партия на сегодня сказала своё: первым «Уйти»
function talkChoose(key) {
  if (!talk) return;
  const r = fireDo(key, tickNow());
  if (!r.text) return;
  talk.lines.push(r.text); talk.i = talk.lines.length - 1; talk.done = key !== 'fire_play';
  drawTalk();
}
// шаг мира для суток (отказ и проход у огня — до рассвета; дела жителей): сутки объёма и час
const tickNow = () => (DEEDS.deedMem.day + S.phase - worldClock(0)) * W.DAY_LEN;
// ушёл: на последней реплике — дочитан (второй разговор встанет в следующий раз); раньше — просто ушёл.
// byHand — ушли клавишей или кнопкой протокола (не Esc и не смена места): захват мыши, снятый на беседу, просится сразу (В1)
function talkLeave(byHand = false) {
  if (!talk) return;
  const t = talk; talk = null;
  TALK.talkEnd(t.loc, t.i >= t.lines.length - 1 && !t.blind, t.set);
  if (t.loc.id === FIRE_ID) fireLeave();                   // ушёл посреди партии — карты W собирает
  const op = $('p3lookOpts'); op.hidden = true; op.textContent = ''; op.classList.remove('choice'); $('p3').classList.remove('talking', 'atfire');
  closeLook(); refreshName();
  if (byHand && t.relock) askLock();
}
// метки обстановки для повторного осмотра — как у прежней игры (main.js lookTags): час суток и ветер
const SKY_TAG3 = { 'день': 'day', 'сумерки': 'dusk', 'ночь': 'night', 'рассвет': 'dawn' };
function lookTags3() {
  const tags = new Set(), sky = W.skyAt(S.phase);
  if (SKY_TAG3[sky.name]) tags.add(SKY_TAG3[sky.name]);
  if (W.wind && W.wind.s > 0.45) tags.add('wind');
  if (AIR.rain > 0.3) tags.add('rain');                     // как у прежней игры: дождь в силе
  return tags;
}
// сесть на бревно у костра: странник на сиденье, лицом к огню, глаз сидящего; шагнул — встал (step: S.seated)
// дело у места (deeds.js): сцена канона; седьмое приношение у того, кто был у алтаря, — речь огня. Вещь отвечает
// без слов — в своём живом (deedAge) и звуком (deedsound.js); слов к сцене не прибавляется
// чёрный тюльпан на кухне (tulip.js): ночью тому, кто у дома, раз за ночь — низко над домом тяжёлый винтовой самолёт:
// гул, стёкла кухни дребезжат, тюльпан на отливе дрожит — и всё. ?plane=сек — пролёт «идёт» столько секунд (снимки)
let tulip = null, planeT = -1e9, planeSt = { day: DEEDS.planeDay(), at: null };
const TULIP_HOME = W.locations.filter(l => l.name === 'панельная девятиэтажка').sort((a, b) => a.x - b.x || a.y - b.y)[0] || null;   // западный из близнецов
const PLANE_Q = Q.get('plane');
if (PLANE_Q !== null && !isNaN(+PLANE_Q)) planeT = -(+PLANE_Q);
function planeTick() {
  if (PLANE_Q !== null) return;
  if (!tulip || UND) { if (planeSt.at != null) planeSt = { ...planeSt, at: null }; return; }   // дом не собран — срок снят: вернулся — свой новый
  const night = W.skyAt(S.phase).name === 'ночь', near = Math.hypot(tulip.p[0] - (S.x - CX), tulip.p[2] - (S.y - CY) * ZS) < PLANE.NEAR;
  const r = planeStep(planeSt, { night, near, day: DEEDS.deedMem.day, t: S.t, rnd: Math.random() });
  planeSt = r.st;
  if (r.fly) { planeT = S.t; DEEDS.notePlane(planeSt.day); USND.planeOver(1, PLANE.LEN, PLANE.PEAK); }
}
// дела жителей (src/world/folkResidents.js) читают шаг мира прежней игры — его ставит объём своими сутками (stepResidents
// здесь не идёт): ночь и день у пограничника, следующие сутки у обжига; с какой стороны черты стоишь; сколько просидел
// над листом в келье (в шагах по 1/60 с, как там)
let resLoc = null;
function residentsStep(dt) {
  residentsNow(tickNow());
  if (!resLoc) resLoc = { border: loc('folk_border') || null, examiner: loc('folk_examiner') || null };
  const bl = resLoc.border; if (bl) RES.leftOfLine = S.x < bl.x + 20 + FOLK_GO.folk_border[0];
  const ex = resLoc.examiner;
  if (ex && RES.exam && !RES.exam.done && Math.hypot(S.vx, S.vz) < 3 && Math.hypot(S.x - (ex.x + ex.w / 2), (S.y - (ex.y + ex.h)) * 1.4) < 70) {
    const was = RES.exam.sat; RES.exam.sat += dt * 60; if (was < EXAM_SIT && RES.exam.sat >= EXAM_SIT) DEEDS.saveRes(); }
}
// дверь в подземку: первое дело за заход — ответ без слов (клеть приходит, тросы качаются, дверь подаётся: way_*.js, E.deed), второе — вниз
// (у люка внизу так же: крышка сдвинулась — потом вниз). Отвечать нечему — у люка в пепле, откинутого с пожара, и у торца колец среза — спускаются сразу
function doorUse3(f) {
  const d = f.door, id = f.station && stationOf(f.station), key = d ? d.thing : 'line:' + f.station; if (!id || S.busy || seam || !reach(f, f.reach || DOOR_REACH)) return;
  // огонь прошёл дверь — отвечать некому: она уже распахнута, и первое же нажатие ведёт вниз
  const answers = d ? !d.after && !(burnsAt(burnNow()) && burnNow() > bAt(loc(d.thing))) : !!UND && (HATCHES[UND.key] || []).some(q => q.station === f.station);
  // у решётки под фонарём своя сцена канона: первое дело — она, чем бы ни начали, фонарём или решёткой
  if (d && !d.after && CELLARS[id] && !seenScenes.has(id)) { const host = targets.find(t => t.id === id && t.deed); if (host) { doDeed(host); return; } }
  if (answers) { if (!deedT.has(key)) { deedT.set(key, S.t); if (!d) { USND.strain(0.5); USND.thud(0.35, 1.15); } return; } if (S.t - deedT.get(key) < 0.6) return; }
  boardCart(id, d || { steps: LEAST, how: 'rungs' });
}
let deedLoud = { key: '', till: 0 };
function doDeed(f) {
  const key = f.deed;
  if (deedT.has(f.id) && S.t - deedT.get(f.id) < DEEDS.deedBusy(key)) return;   // вещь ещё отвечает — повтор её не перебивает
  const pp = DEEDS.paperDo(key); if (pp && !pp.fresh) { openText(pp); lookShown.deed = key; return; }                  // купон уже оторван: отвечает бумага, вещь молчит
  const n = DEEDS.noteDeed(key);
  const sc = pp || DEEDS.deedScene(key, n, lookCount('altar') > 0 || wasUsed('altar'));
  if (sc) { openText(sc); if (CELLARS[f.id]) { lookShown.down = f.id; downAt = performance.now(); const w = DOORS[f.id]; if (w && !w.after) deedT.set(w.thing, S.t); } else lookShown.deed = key; }
  if (key.startsWith('folk_')) DEEDS.saveRes();           // дела жителей помнятся (лестница, обжиг, келья)
  if (f.deed && DEEDS.ONCE.has(key)) seenScenes.add(f.id);
  if (sc && sc.sermon) { lookShown.sermon = true; return; }   // речь огня: ничего не брошено — огонь не оседает; слышно только лист
  deedT.set(f.id, S.t);
  // то же дело ещё звучит (F, Esc, F, Esc): поверх себя не ложится — шуршит один лист. «Огонь берёт, не треснув»: пока он оседает, поленья молчат, и искр нет
  if (deedLoud.key === key && S.t < deedLoud.till && S.t > deedLoud.till - 30) OSND.paper('open'); else deedLoud = { key, till: S.t + (deedSound(key, sc && sc.look) || 0) };
  if (key === 'campfire_throw') crackClock.next = Math.max(crackClock.next || 0, S.t + 2.6);
}
function sitDown(seat) {
  if (S.wake || S.busy || seam) return;
  closeLook(); dropFocus();
  S.x = seat.x; S.y = seat.y; S.yaw = seat.yaw; S.pitch = -0.08; S.vx = 0; S.vz = 0; S.seated = true;
  if (seat.pitch !== undefined) S.pitch = seat.pitch;     // скамья театра: сцена ниже глаза
}
// смотритель нилометра меряет разлив тем, сколько странник пробыл на юге колец (в объёме — свой счёт, как у цистерны)
const nileTalk = () => { const T = RESIDENT_TEXT.folk_nilometer; return T && typeof T.talk === 'function' ? T.talk(cubits(nileLevel(pocket.south))) : null; };
// бумажки следом (канон: «Закрыл — бумажка …»): встают, как только закроется открытая — чем бы ни закрыли; событие не перебивает
// того, что читают; пока пишется шёпот или иней — ждёт, чтобы не закрыть строку; на смене места очередь сгорает
let papers = [];
const papersHeld = () => S.lookOpen || (UND && (UND.frost || UND.t < (UND.whisperUntil || 0)));
function paperAfter(o) { if (papersHeld()) papers.push(o); else openText(o); }
function closeLook(keep = false) {
  if (talk) { talkLeave(); return; }                       // бумагу разговора закрывают уходом: смена места, спуск, Esc
  keepLook();                                              // осмотр вещи закрылся недочитанным — помнит лист (В3 а)
  $('p3look').hidden = true; S.lookOpen = false; $('p3').classList.remove('looking'); lookLines = []; lookMeta = []; lookLine = 0; lookTalk = null; lookShown = null; lookAway = null; delete $('p3look').dataset.post; delete $('p3look').dataset.sheet; delete $('p3look').dataset.note;
  if (!keep && papers.length) { if (!UND) papers.length = 0; else if (!papersHeld()) openText(papers.shift()); }
}

let capTimer = 0;
function caption() {
  if (!dbgOn()) return;
  const el = $('p3cap');
  const sc = sceneOf(S.scene); el.textContent = (sc ? sc.name : 'карта') + ' · ' + (CLOCK ? skyLight().time : PHASES[S.phaseI][1]) + ' · ' + MODES[S.mode] + ' · вещи ' + (S.vol ? 'объёмом' : 'карточками') + ' · точка ' + (S.fine ? 'мелкая' : 'крупная') + ' · ' + GALES[S.gale][0];
  el.classList.add('on'); clearTimeout(capTimer); capTimer = setTimeout(() => el.classList.remove('on'), 3200);
}
// у сцены спуска есть следующий лист — то же F его и открывает: вниз — с последнего листа или когда бумага закрыта (30.12: второе F уносило с первого листа, а сцена за заход больше не встаёт)
const moreOf = f => !!(S.lookOpen && lookShown && lookShown.down === f.id && lookLine < lookLines.length - 1);
const nextOf = () => { advanceLook(); downAt = performance.now(); };                         // и у последнего листа — свои 0,7 с
const ACT = {
  phase() { S.phaseI = (S.phaseI + 1) % PHASES.length; S.phase = PHASES[S.phaseI][0]; caption(); },
  mode() { S.mode = (S.mode + 1) % MODES.length; caption(); },
  vol() { S.vol = !S.vol; if (cardsAll) R.updateCards(S.vol ? cardsVol : cardsAll); caption(); },
  look() { const was = S.lookOpen; if (cart && !was) { cartLook(); return; } if (was) advanceLook(); else if (!S.wake && !pageHeld(evAt - shutAt)) openLook(); if (was || S.lookOpen) keysSay('look'); },
  // дело у вещи: у двери дома — открыть её или прикрыть (она не заперта); у заклеенного входа метро — первое дело
  // показывает сцену, второе ведёт вниз (канон); внизу — подуть на уголёк, взять билет, подняться эскалатором
  use() {
    if (cart) { cartUse(); return; }
    if (S.ride) return;                                     // странника ведёт вещь (ride.js): дело он уже сделал
    if (talk) return;                                       // в разговоре дело не действует: дальше — E, уйти — Esc
    if (S.lookOpen && lookShown && lookShown.deed) return;   // сцену дела читают: F её не повторяет (у прежней игры — так же)
    if (THEATER.sat()) { S.seated = false; return; }          // со скамьи театра: сел делом — делом и встал
    const f = S.focus, u = f && f.use;
    if (f && f.id && u) { noteUse(f.id); saveRelook3(); }    // с вещью что-то сделали — повторный осмотр это знает
    if (u === 'door') { HST.want = HST.door > 0.5 ? 0 : 1; closeLook(); }
    else if (u === 'flip') FLIP.open();
    // спуск: первое дело — сцена, второе — вниз (канон). Второе — когда сцену закрыли либо не раньше 0,7 с после её появления
    // (критика 22.12, В4; ux.js downNow): F и нечаянно ещё раз F через 0,14 с уносили вниз, а сцена за заход больше не встаёт
    else if (u === 'down') { if (f.locked && f.locked()) { openText({ name: f.sceneLocked.title, look: f.sceneLocked.text }); lookShown.deed = 'locked'; downSound(f.sceneLocked); } else if (!seenScenes.has(f.id)) { seenScenes.add(f.id); openText({ name: f.scene.title, look: f.scene.text }); lookShown.down = f.id; downAt = performance.now(); downSound(f.scene); } else if (moreOf(f)) nextOf(); else if (downNow(!!(S.lookOpen && lookShown && lookShown.down === f.id), evAt - downAt)) goUnder(f.under, f.from); }
    else if (u === 'cart') doorUse3(f);
    else if (u === 'board') { if (moreOf(f)) nextOf(); else if (downNow(!!(S.lookOpen && lookShown && lookShown.down === f.id), evAt - downAt)) boardCart(CELLARS[f.id].station, CELLARS[f.id]); }
    else if (u === 'sign') signJournal();
    else if (u === 'act') { if (!S.busy && !seam && !S.wake) { closeLook(); if (RIDE.begin(f)) dropFocus(); } }      // дело у вещи пути (ride.js)
    else if (u === 'lie') lieDown(f);
    else if (u === 'sleep') sleepDown();
    else if (u === 'up') goUp(f.side && UND && UND.P.entrances ? UND.P.entrances[f.side] : null);
    else if (u === 'herb') herb();
    else if (u === 'lay') layShadow(f);
    else if (u === 'blow') greet();
    else if (u === 'ticket') takeTicket();
    else if (u === 'talk') { if (f.loc) talkOpen(f.loc); else dutyTalkOpen(); }
    else if (u === 'sit' && f.seat) sitDown(f.seat);
    else if (u === 'scene') doDeed(f);
    else if (u === 'read') readForeign();
    else if (u === 'touch') touchPlate();
    else if (u === 'cover') uncover();
    else if (u === 'curtain') liftCurtain();
    else if (u === 'palm') palmStart();
    else if (u === 'press') deedT.set(f.id, S.t);           // кнопка у дороги (way3_button.js): жмут сколько угодно, отвечает сама вещь
  },
  knock() { knock(); },
  scene() { if (S.busy || cart) return; loadScene(SCENE_KEYS[(SCENE_KEYS.indexOf(S.scene) + 1) % SCENE_KEYS.length]).catch(fail); },
  who() { if (S.busy || cart || !WHO.length) return; const i = String(S.scene).startsWith('who:') ? WHO.indexOf(String(S.scene).slice(4)) : -1; loadScene('who:' + WHO[(i + 1) % WHO.length]).catch(fail); },
  tour() { if (S.busy || cart || !TOUR.length) return; const i = String(S.scene).startsWith('at:') ? TOUR.indexOf(String(S.scene).slice(3)) : -1; loadScene('at:' + TOUR[(i + 1) % TOUR.length]).catch(fail); },
  fine() { S.fine = !S.fine; resize(); caption(); },
  gale() { S.gale = (S.gale + 1) % GALES.length; caption(); },
};

// ── мышь смотрит (критика 22.12, В1; чистые правила — ux.js lockOnKey, lockLost) ──
// Ранний FALL IN входит без жеста — захвата мыши нет, после беседы он снят: взгляд был мёртв до щелчка по кадру, а строка
// клавиш обещала «мышь — смотреть». Теперь захват просит клавиша хода (жест, браузер разрешит) и уход из беседы; а захват,
// снятый не игрой при окне в фокусе, — это Esc, который браузер забрал себе: игра считает его своим Esc. Телефона не касается
let lockOwn = false, escAt = -1e9;                       // lockOwn — захват снимает сама игра (беседа, карта вагонетки); escAt — её последний Esc
const mouseFine = () => { try { return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches); } catch (e) { return false; } };
const radioOpen = () => { const p = document.querySelector('#ardetRadioPanel'); return !!p && getComputedStyle(p).display !== 'none'; };   // опись ♫ открыта — мышь занята ею
function askLock() {
  const c = $('p3c');
  try { const p = c.requestPointerLock && c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* захвата нет — вернёт щелчок по кадру */ }
}
function freeLock() {
  if (document.pointerLockElement && document.exitPointerLock) { lockOwn = true; document.exitPointerLock(); }
}
const lockSt = { get mouse() { return mouseFine(); }, get locked() { return !!document.pointerLockElement; }, get talk() { return !!talk; }, get cart() { return !!cart; }, get radio() { return radioOpen(); }, get note() { return isLiaisonOpen(); } };
// выделяют текст бумаги: щелчок, которым кончилась протяжка мышью по строке, её не листает (В3 д)
const textPicked = () => { try { const sel = window.getSelection && window.getSelection(); return !!sel && !sel.isCollapsed && String(sel).trim().length > 1 && $('p3look').contains(sel.anchorNode); } catch (e) { return false; } };

function bindInput(canvas) {
  window.addEventListener('resize', resize); window.addEventListener('resize', () => { OPIS.resize(); PLAN.resize(); }); window.addEventListener('resize', () => FLIP.resize());
  // время нажатия — раньше всех обработчиков; у старых Safari метка события — от эпохи: приводим к часам листа
  for (const t of ['keydown', 'pointerdown', 'pointerup', 'click']) window.addEventListener(t, e => { const ts = e.timeStamp; evAt = ts > 1e11 ? ts - (Date.now() - performance.now()) : ts; }, true);
  window.addEventListener('keydown', e => {
    // не миру (прогоны UX 21.12, У7; ux.js keyForWorld): нажатие уже помечено (заглавная — повторный вход Enter съедал
    // пробуждение), с Ctrl, Meta или Alt (Ctrl+F закрывал дверь), Enter, пробел и стрелки у кнопки или поля (Enter на ♫
    // открывал «Печь», стрелка на ползунке поворачивала взгляд). WASD — миру всегда: иначе странник залипнет
    if (!keyForWorld(e)) return;
    if (S.fall) { staleKeys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); return; }   // падаешь и пока собирается дом: зажатое в испуге пробуждение не съедает — ждёт нового нажатия
    if (S.held || S.busy) return;                           // заглавная (вход — её клавишами) или мир дособирается
    { const his = FLIP.on ? FLIP.key(e.code, e.repeat) : OPIS.on ? OPIS.key(e.code, e.repeat) : PLAN.on && PLAN.key(e.code, e.repeat); if (his) { if (his !== 'mute') { escAt = performance.now(); e.preventDefault(); } return; } }                                       // открыт бланк описи — клавиши его (opisform.js key)
    if (staleKeys.has(e.code)) { if (e.repeat) { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); return; } staleKeys.delete(e.code); }   // держат с падения
    // зажатая клавиша не листает разговор и не делает дело дважды (как у прежней игры); пробел и PageUp страницу и зажатыми не крутят
    if (e.repeat && /^(KeyE|KeyF|KeyQ|Enter|Space|PageUp)$/.test(e.code)) { if (e.code === 'Space' || e.code === 'PageUp') e.preventDefault(); return; }
    if (!e.repeat && lockOnKey(e.code, lockSt)) askLock();     // клавиша хода — мышь смотрит (В1)
    if (GAME && DEV && e.code === 'Digit0') { $('p3').classList.toggle('dbg'); return; }
    if (!dbgOn() && /^Digit[1-9]$/.test(e.code)) return;      // цифры — дела пробы: в игре молчат, пока её кнопки убраны
    if (cart && /^Digit[34678]$/.test(e.code)) return;       // на карте вагонетки мест и сцен пробы нет: без входов и выходов
    if (e.code === 'Digit1') ACT.phase(); else if (e.code === 'Digit2') ACT.mode(); else if (e.code === 'Digit3') ACT.vol(); else if (e.code === 'Digit4') ACT.scene(); else if (e.code === 'Digit5') ACT.fine(); else if (e.code === 'Digit6') ACT.who(); else if (e.code === 'Digit8') ACT.tour(); else if (e.code === 'Digit7') ACT.gale();
    // пробел при открытой бумаге — как E (на заглавной он входит; В3 е); PageUp — лист назад (В3 г)
    else if (e.code === 'KeyE' || e.code === 'Enter' || (e.code === 'Space' && S.lookOpen)) ACT.look(); else if (e.code === 'KeyF') ACT.use(); else if (e.code === 'KeyQ') ACT.knock(); else if (e.code === 'PageUp') backLook(); else if (e.code === 'KeyI' && !e.repeat) OPIS.open(); else if (e.code === 'KeyM' && !e.repeat) PLAN.open();
    else if (e.code === 'Escape') { escAt = performance.now(); if (S.lookOpen) closeLook(); else if (cart && cart.game) rideHelp(); else keysSay('esc'); }   // Esc при закрытой бумаге — строка клавиш
    wakeSkip();
    keys.add(e.code); if (e.shiftKey) keys.add('ShiftLeft');             // Shift зажат ещё с бега, а лист клавиши забыл: снова бежит
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'PageUp') e.preventDefault();
  });
  // захват мыши снят не игрой, а окно в фокусе — это Esc, который до игры не дошёл (под захватом его забирает браузер: бумага
  // оставалась открытой, строку клавиш возвращал только второй Esc). Открыта бумага — закрыть, иначе вернуть строку клавиш
  document.addEventListener('pointerlockchange', () => {
    const own = lockOwn; lockOwn = false;
    if (document.pointerLockElement || cart) return;
    if (!lockLost({ own, focus: document.hasFocus(), line: isLiaisonOpen(), held: S.held || S.busy, escMs: performance.now() - escAt })) return;
    if (S.lookOpen) closeLook(); else if (!S.fall) keysSay('esc');
  });
  window.addEventListener('keyup', e => { FLIP.up(e.code); keys.delete(e.code); staleKeys.delete(e.code); if (!e.shiftKey) { keys.delete('ShiftLeft'); keys.delete('ShiftRight'); } });
  window.addEventListener('blur', () => { FLIP.up(); keys.clear(); staleKeys.clear(); });
  // лист спрятали (вкладка, телефон погас): кадров нет — вагонетка не шагает, и её ровные звуки (качение, тормоз, визг на кривой,
  // звонок в нише) так и тянулись бы; глушим их, вернулся — шаг вагонетки ставит их заново. И опись пройденного — в карман: скрытую
  // вкладку на телефоне могут закрыть, а пишется она раз в 5 с пути
  document.addEventListener('visibilitychange', () => { if (document.hidden && cart) { USND.cartQuiet(); cartSaveWalk(); } });
  const turn = (dx, dy, k) => { S.yaw += dx * k; S.pitch = clamp(S.pitch - dy * k, -1.2, 1.2); };
  let mouseDown = false;
  // касание кадра при открытой бумаге (прогоны UX 21.12, У2): листает на отпускании и только коротким касанием (ux.js isTap) —
  // протяжка поворачивает взгляд, стик ведёт и при открытой бумаге; в разговоре касание кадра не листает: только «Продолжить…»
  // и «Уйти» (пальцы на телефоне всё время на стекле, а к пропущенной реплике не вернуться). m — сдвиг мыши под захватом
  const tap = { id: -1, x: 0, y: 0, t: 0, m: 0 };
  canvas.addEventListener('pointerdown', e => {
    if (FLIP.on) { FLIP.close(); return; }
    if (sheetOn()) { OPIS.close(); PLAN.close(); return; }                    // мимо бланка — бумага в карман
    wakeSkip();
    // листает только левая кнопка (и палец): правая листала, как левая (В3 д)
    tap.id = S.lookOpen && !(e.button > 0) ? e.pointerId : -1; tap.x = e.clientX; tap.y = e.clientY; tap.t = e.timeStamp; tap.m = 0;   // время — самого касания, не обработки (на медленном кадре обработка опаздывает)
    if (e.pointerType === 'touch') {
      const r = canvas.getBoundingClientRect();
      if (!S.fall && e.clientX - r.left < r.width * 0.42 && !stick.on) { stick.on = true; stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = 0; stick.dy = 0; showStick(true, e.clientX, e.clientY); }
      else if (lookTouch.id < 0) { lookTouch.id = e.pointerId; lookTouch.x = e.clientX; lookTouch.y = e.clientY; }
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    mouseDown = true;
    if (cart || talk || isLiaisonOpen()) return;           // на карте мышь не нужна: курсор виден; в разговоре — кнопки протокола (У7); открыта строка Ё — пишут, закроют — мышь возьмёт первый шаг (В1)
    askLock();
  });
  // открыта строка Ё — щелчок по кадру ввода из неё не уносит: иначе буквы шли в мир, а Esc её уже не закрывал. Палец — как был
  canvas.addEventListener('mousedown', e => { if (mouseDown && isLiaisonOpen()) e.preventDefault(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());   // меню браузера над кадром не нужно: правая кнопка — не дело (В3 д); над бумагой оно остаётся — текст копируют
  window.addEventListener('pointerup', e => {
    if (e.pointerId === tap.id) {
      tap.id = -1;
      const moved = document.pointerLockElement ? tap.m : Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
      if (S.lookOpen && !talk && isTap(moved, e.timeStamp - tap.t)) advanceLook();
    }
    if (e.pointerId === stick.id) { stick.on = false; stick.id = -1; showStick(false); }
    if (e.pointerId === lookTouch.id) lookTouch.id = -1;
    if (e.pointerType !== 'touch') mouseDown = false;
  });
  window.addEventListener('pointercancel', e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = -1; showStick(false); } if (e.pointerId === lookTouch.id) lookTouch.id = -1; if (e.pointerId === tap.id) tap.id = -1; });
  const lockMv = { on: false }; document.addEventListener('pointerlockchange', () => { lockMv.on = false; });      // захват сменился — его первый рывок ещё впереди (ux.js lockJump)
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch' && lockJump(lockMv, document.pointerLockElement === canvas, e.movementX || 0, e.movementY || 0, e.timeStamp)) return;
    if (e.pointerId === tap.id) tap.m += Math.hypot(e.movementX || 0, e.movementY || 0);
    if (e.pointerType === 'touch') {
      if (e.pointerId === stick.id) {
        const R0 = 56; let dx = (e.clientX - stick.x0) / R0, dy = (e.clientY - stick.y0) / R0; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        stick.dx = dx; stick.dy = dy; moveStick(dx * R0, dy * R0);
      } else if (e.pointerId === lookTouch.id) {
        if (HINT.look && (HINT.drag += Math.abs(e.clientX - lookTouch.x) + Math.abs(e.clientY - lookTouch.y)) > 24) hintSet('look', false);   // повернулся — черта-жест гаснет
        lookPend.x += (e.clientX - lookTouch.x) * LOOK_TOUCH.K; lookPend.y += (e.clientY - lookTouch.y) * LOOK_TOUCH.K; lookTouch.x = e.clientX; lookTouch.y = e.clientY; }
      return;
    }
    if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY, 0.0024);
    else if (mouseDown) turn(e.movementX, e.movementY, 0.0042);
  });
  for (const [id, fn] of [['p3bPhase', ACT.phase], ['p3bMode', ACT.mode], ['p3bVol', ACT.vol], ['p3bScene', ACT.scene], ['p3bFine', ACT.fine], ['p3bWho', ACT.who], ['p3bGale', ACT.gale], ['p3bTour', ACT.tour], ['p3bLook', ACT.look], ['p3bUse', ACT.use], ['p3bKnock', ACT.knock]]) {
    const b = $(id); if (b) b.addEventListener('click', e => { e.preventDefault(); fn(); b.blur(); });
  }
  $('p3look').addEventListener('click', () => { if (!talk && !textPicked()) advanceLook(); });   // в разговоре листают «Продолжить…» и «Уйти» (и E): палец на бумаге реплику не пропускает (У2); выделяют текст — не листает (В3 д)
  // бумага над зоной стика (круг правок 22.12, находка проверки): на телефоне стоя бумага осмотра — во всю ширину снизу, там,
  // где лежит большой палец и где стик рисует подсказка хода. Касание бумаги в левых 42 % кадра ведёт стик, как касание кадра;
  // короткое касание листает по-прежнему (click выше). Стика нет в разговоре (странник стоит, внизу — кнопки протокола) и у
  // бумаги, которую ещё тянут пальцем (длинный абзац: своя прокрутка браузера сняла бы стик на первом же сдвиге).
  // Бумага, которой прокручивать нечего, — fits (page.html: touch-action: none): иначе браузер на первом сдвиге пальца забирает
  // касание себе (pointercancel) — бумага с overflow: auto для него прокрутка, даже когда всё влезло
  { const pl = $('p3look'), fit = () => pl.classList.toggle('fits', pl.scrollHeight <= pl.clientHeight + 1);
    if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(fit); ro.observe(pl); ro.observe($('p3lookText')); } }
  $('p3look').addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || stick.on || talk) return;
    const r = canvas.getBoundingClientRect(), pl = $('p3look');
    if (e.clientX - r.left >= r.width * 0.42 || pl.scrollHeight > pl.clientHeight + 1) return;
    stick.on = true; stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = 0; stick.dy = 0; showStick(true, e.clientX, e.clientY);
  });
  // колесо над кадром при открытой бумаге прокручивает бумагу: под захватом мыши колесо уходило в холст (У10); над самой
  // бумагой её крутит браузер. Колесо вверх на верху листа — лист назад, один на жест (В3 г; ux.js wheelBack)
  const wheelSt = wheelState();
  const onWheel = e => {
    if (!S.lookOpen) return;
    const el = $('p3look'), dy = wheelPx(e), top = el.scrollTop;
    if (e.currentTarget === canvas) el.scrollTop += dy;
    if (wheelBack(wheelSt, dy, top, e.timeStamp)) backLook();
  };
  canvas.addEventListener('wheel', onWheel, { passive: true });
  $('p3look').addEventListener('wheel', onWheel, { passive: true });
}
function showStick(on, x, y) { const el = $('p3stick'); el.hidden = !on; if (on) { el.style.left = x + 'px'; el.style.top = y + 'px'; moveStick(0, 0); } }
function moveStick(dx, dy) { $('p3knob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }

const lightBuf = new Float32Array(32), lightBufS = new Float32Array(32), lightK = new Float32Array(8), lightG = new Float32Array(8), EMPTY = new Mesh().out();   // lightBufS — те же огни для построек (у окна тюльпана — перед стеной)
let dustBuf = null;
function hashF(n) { n = ((n >>> 0) * 2654435761) >>> 0; return (n & 0xffff) / 0x10000; }
let dreamShown = false;
setDreamPalette({ MP: [138, 141, 143] });               // в объёме зелёного нет: бледный мох сна — пеплом
const solSparks = (out, tk, eye) => { const g = solUp(); if (g > 0 && Math.hypot(eye[0] - solFig.p[0], eye[2] - solFig.p[2]) < 1500) { const q = sparksOf(g, tk, solFig.ground, CALM), p = solFig.p; for (let k = 0; k < q.length; k += 4) out.push(q[k] + p[0], q[k + 1] + p[1], q[k + 2] + p[2], q[k + 3]); } return out; };
// сгоревшее целым (eatghost.js): собирается понемногу с той секунды, как мир начал рассыпаться; показывает и убирает его веко (eatStep). ?eat=1 — показать, как только готово; ?ghost=1 — то же прежней печатью: сверить с целым
function eatGhosts(F) {
  const probe = GHOST_Q || EAT_Q >= 1; F.bare = GHOST_Q;
  if (probe || (TRIP.on && TRIP.t >= 16)) { if (ghostStep(GHOST_Q ? 200 : TRIP.t < EAT.WAIT ? 2 : TOUCH ? 3 : 4) && probe && GHOST.any() && !GHOST.on) GHOST.show(true); }
  if (F.grain) F.grain.ghost = GHOST.on;
  SPARED.whole = GHOST.on;                                                                    // живое и мелочь обойдённых мест — тоже как до огня (spared.js)
}
const FADE_S = 1.4, fadeMesh = [new Mesh(), new Mesh(), new Mesh(), new Mesh()];
// живая часть места (крышка пресса, фигуры на сцене, провод) сгорает со своей опорой: на той мере, когда срез вещи под ней опустится до её верха
// (опоры врозь — и части врозь: строка места, lives)
function hangOff(f, P) {
  const h = f.hang; if (!P.length) return h.b; const lo = [1e9, 1e9, 1e9], here = (X, Z) => burnIn(h.town)(X + CX, Z / ZS + CY), hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
  if (h.top) { let b = Infinity; const seen = new Set(), y = hi[1] - f.p[1]; for (let i = 0; i < P.length; i += 3) { if (P[i + 1] < hi[1] - 2) continue; const X = P[i], Z = P[i + 2], key = Math.round(X) + ',' + Math.round(Z); if (seen.has(key)) continue; seen.add(key); const c = partOver(h.parts, X, Z, 6, y); if (c) b = Math.min(b, (c.b ?? here(X, Z)) + burnW(c.top) * cutAt(c.top, Math.min(y, c.top))); } return b < Infinity ? b : h.b; }   // висит: держится верхом — уходит с первой опорой, что сгорит
  const X = (lo[0] + hi[0]) / 2, Z = (lo[2] + hi[2]) / 2, top = hi[1] - f.p[1]; if (top < 6) return here(X, Z);          // лист под дубом, капля у земли — опоры им не надо: огонь прошёл — их нет
  const c = partOver(h.parts, X, Z, 3, (lo[1] + hi[1]) / 2 - f.p[1]); return c ? (c.b ?? here(X, Z)) + burnW(c.top) * cutAt(c.top, Math.min(top, c.top)) : h.b;      // опора — под серединой, а мера — по верху: над срезом не висит ничего
}
const STEP_BACK = 36, FACE = 170;                           // единиц до огня, когда житель уходит и на глазах, — если смотрят издали: ближе FACE лица видны
// житель съезжает раньше огня — и не на глазах: огонь ближе BURN.LEAVE — фигуры нет, как только странник отвёл взгляд. Издали он и так пылинка: уходит за
// шаг до огня. А вблизи, пока на него смотрят, стоит — пал его обходит (palStep): исчезнуть в упор хуже. Кто сидит в вещи или на ней (perch: кабина, каланча,
// будка, лодка), с нею не остаётся: вещь горит — уходит и на глазах
function movesOut(f, eye, fwd) {
  const F = burnNow(); if (F < f.leave - BURN.LEAVE || (talk && talk.loc === f.l)) return;                       // разговор не обрывают: договорят — тогда
  const at = f.mem && f.mem.at ? f.mem.at : [f.p[0], f.p[2]], dx = at[0] - eye[0], dz = at[1] - eye[2], d = Math.hypot(dx, dz), seen = d < 700 && (fwd[0] * dx + fwd[2] * dz) / (d * Math.hypot(fwd[0], fwd[2]) || 1) > 0.55;
  if (!seen || (F > f.leave - STEP_BACK && (d >= FACE || f.perch))) { f.left = true; if (f.tenant) f.tenant.left = true; f.hush = !seen; fireAt = -1e9; }                          // и огонёк из его руки гаснет с ним: список точек — на том же шаге (fireStep)
}
// в полдень за порог: красное встаёт за полсекунды, а не разом (в доме его нет). want — под небом ли странник, 0 или 1; NOON3 — что с полднем в этом кадре (skygame.js noonHere)
let easedK = null, easedAt = 0, NOON3 = SKYG.WX.NO_NOON;
// у места памяти полдень приходит без надрыва: ровно, без толчков и без голоса. Подошёл или отошёл — переходит за две секунды
let quietK = 0, quietSeen = -1e9, quietHere = false;
const noonQuiet = d => { if (SKYG.WX.skyNow.noon < 0) return quietK = 0; if (S.t - quietSeen > 0.5 || S.t < quietSeen) { quietSeen = S.t; quietHere = stillPlace(); } return quietK = clamp(quietK + (quietHere ? d : -d) / 2, 0, 1); };
let easedD = 0; const noonEase = want => { const d = S.t - easedAt; easedAt = S.t; easedD = clamp(d, 0, 0.1); easedK = easedK === null || TK !== null || !(d >= 0 && d < 1) ? want : easedK + clamp(want - easedK, -d * 2, d * 2); return easedK; };
// программы дождя и лицо солнца собираются загодя, по куску: пока веки закрыты или странник стоит. Первая капля и первый полдень кадра не держат
let warmAt = 0, warmed = false, sunSeen = 0;
function skyWarm(still) { if (warmed || !GAME || TK !== null || !(S.wake || still) || S.t - warmAt < (S.wake ? 0.25 : 1.5)) return; warmAt = S.t; if (R.warmRain() && faceWarm()) warmed = true; }
function draw() {
  if (S.busy) return;                                     // мир собирается (сцена сброшена): кадр не трогаем — по нему печатается изнанка
  if (cart) { if (GAME) blind($('p3'), false); cartFrame(); return; }      // на карте погоды нет: слова целы. Карта вагонетки: буфер кодов в кадр сцены, тот же оттиск
  if (S.t !== sunClock) sun2Tick(sunClock = S.t);
  // рисовка кольца меняется вместе с местом, на шве — в такте сборки: прежняя картина к нему ушла за ребро ткани (seamUnder), а программы новой собраны под изнанкой (loadScene).
  // Внизу, в доме, в падении и в распаде за огнём печатает прежняя рука (plain)
  const plain = !!UND || (HST.inside && !HST.gone) || !!S.fall || !!rotNow() || MGAME.on || eatEye() >= 1, look = seam && seam.stage !== 'assemble' ? R.look : R.setLook(lookHere()), drawn = look && !plain ? look : null;
  { const soft = drawn && drawn.L.smooth ? 'auto' : ''; if (soft !== glassSoft) $('p3c').style.imageRendering = glassSoft = soft; }
  const indoor = HST.inside && !HST.gone, under = !!(UND || cart || rotNow() || MGAME.on), rainK = UND ? 0 : SKYG.rainHere(S.x, S.y), noonK = NOON3 = SKYG.noonHere(noonEase(indoor || under ? 0 : 1), CALM, noonQuiet(easedD));      // за огнём полдня нет: там свой распад
  const noonSeen = !under && easedK < 1 && HST.at && !HST.gone ? SKYG.noonHere(1, CALM, quietK) : noonK;      // в доме его нет, а из окна видно: красное — только за стёклами (noonink.js)
  const sky = UND ? DARK_SKY : secondSun(SKYG.skyLit(skyLight(), rainK, noonK), CALM);
  SKYG.airWrite(S.x, S.y, noonK, CALM, DEEDS.deedMem.day); AIR.night = !!sky.night; if (UND) Object.assign(AIR, { rain: 0, drops: 0, wet: 0, noon: 0, red: 0, bolt: 1e9 });
  if (GAME) blind($('p3'), noonK.mute, S.t, noonK.page);                    // слова в красный полдень теряют буквы (skyui.js)
  { const q = S.t - SKYG._sky.quake, on = q >= 0 && q < 0.09 && !CALM, el = $('p3c'); if (on !== quaked) { quaked = on; el.style.transform = on ? `translate(${(el.clientWidth / R.w).toFixed(2)}px, ${(-el.clientHeight / R.h).toFixed(2)}px)` : ''; } }   // гром: «лист задели» — весь оттиск вздрагивает на точку                // внизу мира сверху нет: ни неба, ни луны, ни погоды
  const fv = S.fall ? fallView(S.fall.t, S.fall.elem) : null;   // падение: глаз уходит вниз, голова запрокидывается, мир стоит
  const pitch = S.pitch + (fv ? fv.up : 0) + (nodK > 0.002 ? Math.min(0, -0.42 - S.pitch) * nodK : 0), cp = Math.cos(pitch), sp = Math.sin(pitch), sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
  const fwd = [-sn * cp, sp, cs * cp]; let right = [-cs, 0, -sn], up = V3.cross(right, fwd);
  const tk = TK !== null ? TK : S.fall ? S.fall.tk : S.t * 60, tkW = tk + HEAR.w;   // шаги мира: живое идёт в том же темпе, что в игре
  // пробуждение: веки, сборка кадра блоками, голову ведёт маятником (wakehouse.js); «меньше движения» — без шатания
  const wu = S.wake ? S.wake.t / S.wake.len : 1, wb = wakeBlocks(wu), lit = S.wake && TITLE ? TITLE.info() : null, wakeF = lit && lit.go ? [Math.min(eyeAt(lit.t), wakeLid(wu)), 1, 1, 1] : [wakeLid(wu), wb.coarse, wb.fine, wb.scan];      // горит титульный лист — глаз открыт, и комната видна в каждом прожоге (sheetburn.js eyeAt)
  { const roll = S.wake && !CALM ? wakeSway(wu, S.wake.t) : RIDE.roll; if (roll) { const c = Math.cos(roll), q = Math.sin(roll), r0 = right, u0 = up; right = [r0[0] * c + u0[0] * q, r0[1] * c + u0[1] * q, r0[2] * c + u0[2] * q]; up = [u0[0] * c - r0[0] * q, u0[1] * c - r0[1] * q, u0[2] * c - r0[2] * q]; } }
  // дыхание камеры: едва заметный крен и качок (не во время пробуждения). «Меньше движения» — без крена и без качания головы
  // на ходу (прогоны UX 21.12, У11: его включают от укачивания и мигрени, а качание шло 5,3 раза в секунду шагом и 12 бегом).
  // Встал — через POT_STILL секунд покоя крен сходит к нулю, с первым шагом возвращается (Д7 критики 22.12): стоящий кадр стоит
  const moving = Math.hypot(S.vx, S.vz) / WALK;
  const swayK = rollStep(headSway, moving >= 0.05, POT_STILL, headSwayT === null ? 0 : Math.max(0, Math.min(0.1, S.t - headSwayT))); headSwayT = S.t;
  if (!S.wake && !CALM && swayK > 0) {
    const br = headRoll(tk) * swayK;
    const c = Math.cos(br), q = Math.sin(br), r0 = right, u0 = up;
    right = [r0[0] * c + u0[0] * q, r0[1] * c + u0[1] * q, r0[2] * c + u0[2] * q];
    up = [u0[0] * c - r0[0] * q, u0[1] * c - r0[1] * q, u0[2] * c - r0[2] * q];
  }
  const eye = [S.x - CX, S.camY - (fv ? fv.drop * Math.max(0, S.camY - footY(S.x, S.y) - 1.8) : 0) + (CALM ? 0 : Math.sin(S.bob * Math.PI * 2) * 0.45 * Math.min(1, moving)), (S.y - CY) * ZS];
  if (!S.fall) MGAME.eye(eye);
  if (sun2Warm()) R.warmSky();
  skyWarm(moving < 0.05); { const d = clamp(S.t - sunSeen, 0, 0.2); sunSeen = S.t; SKYG.lookSun(d, fwd, moving < 0.05, noonK.flow); }
  { const u = S.t - postJolt; if (!CALM && u >= 0 && u < 0.43 && (u < 0.17 || u > 0.26)) { eye[0] += 0.16 * Math.sin(u * 190); eye[1] += 0.1 * Math.sin(u * 170 + 1); } }
  { const j = CALM ? 0 : sun2Jolt(); if (j > 0) { eye[0] += (Math.random() - 0.5) * 1.1 * j; eye[1] += (Math.random() - 0.5) * 0.9 * j; } }   // удар о лёд: земля вздрогнула
  if (UND && UND.shake > 0 && !CALM) { eye[0] += (Math.random() - 0.5) * 0.9 * UND.shake; eye[1] += (Math.random() - 0.5) * 0.7 * UND.shake; }   // поезд прошёл сзади — кадр трясётся
  // неподвижный взгляд — счёт идёт всегда: им проявляется шов подделки, проступает целая вещь развалины и сходится кадр у вещи (rest.js)
  const dtP = potT === null ? 0 : Math.max(0, Math.min(0.1, S.t - potT)); potT = S.t;
  const turn = dtP > 0 ? (Math.abs(Math.atan2(Math.sin(S.yaw - potYaw), Math.cos(S.yaw - potYaw))) + Math.abs(S.pitch - potPitch)) / dtP : 0; potYaw = S.yaw; potPitch = S.pitch;
  const reading = !!S.lookOpen;                            // за бумагой счёт ждёт: не идёт и не сбрасывается (как звонок тумбы)
  if (!reading) potStill = moving < 0.05 && turn < POT_TURN ? potStill + dtP : 0;
  lookStill = moving < 0.05 ? lookStill + dtP : 0;
  // показуха: неподвижный взгляд вблизи подделки проявляет шов
  let potN = 0;
  if (potFakes.length || wholes.length) {
    for (const f of potFakes) {
      const lit = !!f.target.spot && f.target.spot.lit();                               // занялась: прятать ей больше нечего, и огонь виден сквозь решётку — она спадает своим ходом
      const dx = f.X - eye[0], dz = f.Z - eye[2], d = Math.hypot(dx, dz), seen = d > 1e-3 && (fwd[0] * dx + fwd[2] * dz) / (d * Math.hypot(fwd[0], fwd[2]) || 1) > POT_CONE;
      let r = potReveal.get(f.id) || 0;
      if (reading) { /* ждёт */ }
      else if (!lit && !(noonK.flow > 0) && d < POT_R && seen && potStill > POT_STILL) r = Math.min(1, r + POT_RISE * dtP);      // в красный полдень шва не видно: формы сходят с листа, и решето читалось бы грязью
      else if (r > 0) r = Math.max(0, r - POT_FALL * dtP);
      if (r > 0) potReveal.set(f.id, r); else potReveal.delete(f.id);
      if (!lit && r >= POT_SEAM) potSeen.set(f.id, S.t);
    }
    // целая вещь развалины — наоборот: под неподвижным взглядом проступает из груды и остаётся; отвернулся раньше — уходит обратно (ruins.js)
    for (const q of wholes) {
      if (q.on && !q.on()) { q.since = undefined; continue; }                       // прежняя вещь ещё не сгорела: под ней смотреть не на что
      if (q.on && q.since === undefined) q.since = S.t;    // и покой считается с той минуты, как догорела, — иначе вещь выскочит разом
      if (reading && !q.kept) continue;                    // за бумагой счёт ждёт — кроме той, чью бумагу читают: она встаёт до конца
      const k0 = q.k; if (wholeStep(q, { eye, fwd, still: q.on ? Math.min(potStill, S.t - q.since) : potStill, need: POT_STILL, cone: POT_CONE, dt: dtP })) { noteKept(q.id); USND.crackle(0.5); }
      if (q.k !== k0) R.sift(q.key, q.k);
    }
    revealBuf.fill(0);
    const active = potFakes.filter(f => !f.words && potReveal.has(f.id)).sort((a, b) =>
      Math.hypot(a.X - eye[0], a.Z - eye[2]) - Math.hypot(b.X - eye[0], b.Z - eye[2]));
    potN = Math.min(4, active.length);
    for (let i = 0; i < potN; i++) {
      const f = active[i], r = potReveal.get(f.id);
      revealBuf[i * 4] = f.X; revealBuf[i * 4 + 1] = f.R; revealBuf[i * 4 + 2] = f.Z; revealBuf[i * 4 + 3] = r;   // y — круг проявления (мера подделки)
    }
  }
  // у вещи под рукой кадр чуть сходится (rest.js): меняется только поле зрения рисования — фокус и отбор вещей идут по прежнему FOV_Y
  const tanY = Math.tan((FOV_Y - (GAZE_ON ? fovCut(gazeStep(gaze, dtP, { still: potStill > 0 && !restOff(), thing: !!S.focus || quietSwap(), wait: reading || quietSwap() })) : 0)) / 2), tanX = tanY * R.w / R.h;
  const sm = shadowMatrices(MGAME.on ? PAPER_SUN : sky.dir, [eye[0] + fwd[0] * 420, eye[1] - EYE, eye[2] + fwd[2] * 420], 900, 7000);
  // ветер — тот же, что в игре (world/wind.js): шаг в шаг, по 60 в секунду; под ногами — своё кольцо, у костра тише.
  // С первого кадра — уже устоявшийся (десять секунд счёта); при остановленном шаге (?tk=) стоит и он
  {
    const n = Math.floor(tk), ring = W.D.ringAt(S.x, S.y), core = W.D.inCore(S.x, S.y);
    for (let i = windTk < 0 ? 600 : Math.min(8, Math.max(0, n - windTk)); i > 0; i--) if (rainK > 0.02 && !SKYG.WX.isFirst() && !S.gale) W.wind.update('toxicRain', rainK, ring, core); else W.wind.update(GALES[S.gale][1], GALES[S.gale][2], ring, core);
    windTk = n;
  }
  const wnd = noonK.wind < 1 ? { ...W.wind, s: W.wind.s * noonK.wind, x: W.wind.x * noonK.wind, y: W.wind.y * noonK.wind } : W.wind, wca = Math.cos(wnd.ang), wsa = Math.sin(wnd.ang);      // перед красным полднем ветер садится

  // живое: огонь (сердцевина и оболочка), W — пересобираются на каждом кадре
  const vol = S.vol; R.holesOn = vol;
  for (const [key, on] of [['statics', vol], ['sunless', vol], ['redmass', vol], ['trees', vol], ['adds', vol], ['skyline', vol], ['skyline-iron', vol], ['skyline-stone', vol], ...[1, 2, 3, 4, 5].map(k => ['marks-' + k, vol]), ['forms-wood', vol], ...walls.map(w => [w.key, vol && w.on]), ['burning', vol], ['burningRed', vol], ['burnTree', vol], ['burnIron', vol], ['burnStone', vol], ['burnWood', vol], ...['rising', 'riseTree'].map(k => [k, vol && burnsAt(burnNow())]), ...wholes.map(q => [q.key, vol && (!q.on || q.on())])]) { const m = R.models.get(key); if (m) m.on = on; }
  for (const s of R.solids) if (s.vol) s.on = vol;
  if (figs.length || R.models.get('figs')) {
    figMesh.clear(); moveMesh.clear();
    // обстановка фигурам (распорядок): сутки, сила ветра, где странник, где солнце
    const E = { time: sky.time, wind: wnd.s, wx: wnd.x, ex: eye[0], ey: eye[1], ez: eye[2], sun: sky.az === undefined ? null : sky.dir, az: sky.az ?? null, el: sky.el ?? 0, tk, sky, phase: S.phase, still: restOff() ? 0 : rest.t, vel: Math.hypot(S.vx, S.vz), yaw: S.yaw, trips: burnMem.trips, fx: fwd[0], fz: fwd[2], brim: Math.cos(Math.atan(tanX) + 0.06) };
    // Сол: докуда дошёл к нему огонь, высота глаза и точка кадра (издали линии не тоньше неё). Взошёл — собирается своей формой, а не в общем наборе; на горизонте, пока не взошёл, его нет
    Object.assign(E, { rise: vol ? solRise() : 0, solFar: solFar(), ey: eye[1], px: 2 * tanY / R.h, calm: CALM, seam: !!seam || S.busy, mus: HEAR.bass, hit: HEAR.hit });
    if (solFig) { solFig.up = E.rise > 0 || !solFig.light; if (vol && !(E.rise > 0)) solFig.mem.grow = 0; }
    if (E.rise > 0) solDraw(tk, E); else for (const k of ['sol', 'solfire']) { const m = R.models.get(k); if (m) m.on = false; }
    // кто ушёл или догорел в кадре, растворяется точками за FADE_S секунд, а не пропадает; живое развалины так же проступает. У каждого свой набор (их не больше
    // четырёх). Отвёл взгляд — уходит сразу (hush: movesOut)
    duesStep();
    let nFade = 0, near1 = false;                                                              // near1 — в этом кадре подробности одного места уже слеплены: больше одного — рывок
    if (vol) for (const f of figs) {
      if (f.up) continue;
      if (f.leave !== undefined && !f.left) movesOut(f, eye, fwd);
      const put = m => { m.push().move(f.p[0], f.p[1], f.p[2]).rotY(f.yaw); f.build(m, tk, f.l, E, f); m.pop(); return m; };
      if (f.hang) { const P = put(fadeMesh[0].clear()).p; if (P.length) { f.off = hangOff(f, P); f.hang = null; } }          // один раз на сцену; пусто (бадьи видны только из-за дома) — мера подождёт, пока оно появится
      const out = f.left || (f.off !== undefined ? burnNow() > f.off : !!(f.away && f.away())), now = TK === null ? S.t : -1e9;
      // своя модель (o.own): меняется редко — собирается раз в f.every(даль) кадров, а не каждый; ушла — гаснет разом: уходят, пока не смотришь. Дошёл огонь (f.ere) — растворяется точками, как все
      if (f.own && f.r) { const d = Math.hypot(eye[0] - f.p[0], eye[2] - f.p[2]); if (!out && !f.made && !near1 && d < f.r) { f.made = near1 = true; f.born = d < f.r * 0.6 || TK !== null ? -1e9 : S.t; R.setModel(f.own, put(new Mesh()).out(), f.look); } else if (f.made && d > f.r * 1.3) { f.made = false; R.freeModel(f.own); } }          // подробности вблизи (o.close): подошёл — проступили точками за FADE_S (собрались сразу рядом — стоят разом), отошёл — сняты с карты
      else if (f.own && !out && f.n-- <= 0) { f.n = f.every(Math.hypot(eye[0] - f.p[0], eye[2] - f.p[2])); R.setModel(f.own, put((f.mesh ||= new Mesh()).clear()).flush(), { dynamic: true, alive: !!f.alive, ...f.look }); }
      if (f.own) { const q = R.models.get(f.own); if (!out) f.gone = undefined; else if (f.gone === undefined) f.gone = (f.melt || f.off !== undefined || (f.ere != null && burnNow() > f.ere)) && !f.left ? now : -1e9; if (q) { const k = out ? 1 - (S.t - f.gone) / FADE_S : f.born === undefined ? 1 : Math.min(1, 0.05 + (S.t - f.born) / FADE_S); q.on = k > 0; q.sift = Math.max(0, k); } continue; }
      if (f.gone === undefined) { f.gone = out ? -1e9 : null; f.came = -1e9; }                                          // к сборке его уже (или ещё) нет либо он на месте — без точек
      else if (out && f.gone === null) f.gone = f.hush ? -1e9 : now; else if (!out && f.gone !== null) { f.gone = null; f.came = now; }
      const k = out ? 1 - (S.t - f.gone) / FADE_S : Math.min(1, 0.05 + (S.t - f.came) / FADE_S); if (!(k > 0) || (out && nFade >= fadeMesh.length)) continue;
      if (!out && (k >= 1 || nFade >= fadeMesh.length)) { put(f.alive || !drawn ? figMesh : moveMesh); continue; }
      const m = put(fadeMesh[nFade].clear()), key = 'leave' + nFade++; R.setModel(key, m.count ? m.flush() : EMPTY, { dynamic: true, sift: k, alive: !!f.alive }); R.models.get(key).on = true;
    }
    if (!vol) for (const f of figs) if (f.own && R.models.get(f.own)) R.models.get(f.own).on = false;
    for (let i = nFade; i < fadeMesh.length; i++) { const m = R.models.get('leave' + i); if (m) m.on = false; }
    R.setModel('figs', vol && figMesh.count ? figMesh.flush() : EMPTY, { dynamic: true, alive: true });
    if (drawn || R.models.get('moves')) R.setModel('moves', vol && moveMesh.count ? moveMesh.flush() : EMPTY, { dynamic: true });
  }
  THEATER.draw({ eye, fwd, right, up, tanX, tanY });        // слова репетиции — у того, кто поёт
  NOTED.draw({ eye, tk, wind: wnd.s, wx: wnd.x, night: postNight() });
  POSTAL.draw({ eye, tk, wind: wnd.s, wx: wnd.x, night: postNight(), held: postHeld() });                                              // письмо в пути (postgame.js)
  // W ещё раз (edgew.js): бежит вокруг, как собачка; упал — стоит как вкопанный. Распад его не берёт (keep — rotprint.js)
  { const w = vol && edgeWOut; if (w || R.models.get('edgew')) {
    if (w) {
      if (!edgeWSim) edgeWSim = makeWSim();
      edgeWSim.run = { k: w.run, ph: w.ph, stop: w.stop };
      const wt = S.fall ? S.t * 60 : tk;
      const wy = groundY(CX + w.x, CY + w.z / ZS); edgeWSim.g = footing(w.x, wy, w.z, w.yaw);
      edgeWMesh.clear().move(w.x, wy, w.z).rotY(w.yaw).rotZ(w.lean || 0); stepWSim(edgeWSim, wt, 0); buildW(edgeWMesh, wt, 0, edgeWSim);
    }
    R.setModel('edgew', w ? edgeWMesh.flush() : EMPTY, { dynamic: true, keep: true, alive: true });
  } }
  if (live) {
    if (vol) {
      const f = live.fire;
      live.core.clear().move(f[0], f[1], f[2]); live.hull.clear().move(f[0], f[1], f[2]);
      fireLive(live.core, live.hull, tk + HEAR.fire, [eye[0] - f[0], eye[1] - f[1], eye[2] - f[2]], (-0.1 * HEAR.bass - 0.08 * HEAR.hit) * HEAR.flame + 0.4 * HEAR.hush + DEEDS.fireSink(deedAge('campfire')) - 0.09 * crackNow() + sinkOf(hand.kin));
      R.setModel('fire-core', live.core.out(), { dynamic: true, shadow: false });
      R.setModel('fire-hull', live.hull.out(), { dynamic: true, cull: 'front', shadow: false });
      const sp4 = fireSparks(tk + HEAR.spark); for (const q of cracks) DEEDS.crackSparks(S.t - q.t, q.big, q.seed, sp4); for (const [t, big, seed] of HEAR.bursts) DEEDS.crackSparks(S.t - t, big, seed, sp4); for (let k = 0; k < sp4.length; k += 4) { sp4[k] += f[0]; sp4[k + 1] += f[1]; sp4[k + 2] += f[2]; }
      R.setSparks(new Float32Array(solSparks(sp4, tk, eye)));
      // пылинки в воздухе: ~48 крупинок вокруг глаза, дрейфуют на ветру
      { const N = 48, d = dustBuf || (dustBuf = new Float32Array(N * 4));
        for (let i = 0; i < N; i++) {
          const h = hashF(i * 7 + 3), h2 = hashF(i * 13 + 1), h3 = hashF(i * 19 + 11);
          const period = 18 + h * 24, phase = h2 * period;
          const t = ((tk + phase) % period) / period;
          const rx = (h - 0.5) * 320, rz = (h2 - 0.5) * 320, ry = 2 + h3 * 50;
          d[i * 4]     = eye[0] + rx + wca * wnd.s * 0.6 * Math.sin(t * Math.PI);
          d[i * 4 + 1] = ry + 8 * Math.sin(t * Math.PI * 2.3 + h * 6);
          d[i * 4 + 2] = eye[2] + rz + wsa * wnd.s * 0.6 * Math.sin(t * Math.PI);
          d[i * 4 + 3] = 0.3 + h3 * 0.5;
        }
        R.setDust(d); }
      if (live.w) {
        const tk = tkW;
        stepWSim(live.sim, tk, S.wHead);                 // что на W висит — докачивается до этого шага (phys.js)
        // издали — из меньшего числа граней и реже: дальше 190 ед. — через кадр, дальше 500 — раз в пять
        const wd = Math.hypot(eye[0] - live.w[0], eye[2] - live.w[2]), every = wd > 500 ? 5 : wd > 190 ? 2 : 1; live.sim.far = wd > FAR_W; live.n = (live.n || 0) + 1;
        if (live.n % every === 0 || !R.models.get('w') || !R.models.get('w').n) {
          live.sim.g = footing(live.w[0], live.w[1], live.w[2], live.yaw);
          live.wm.clear().move(live.w[0], live.w[1], live.w[2]).rotY(live.yaw); buildW(live.wm, tk, S.wHead, live.sim); R.setModel('w', live.wm.flush(), { dynamic: true, alive: true, keep: eatNow() > 0 });
        }
      }
    } else {
      for (const key of ['fire-core', 'fire-hull', 'w']) if (R.models.get(key)) R.setModel(key, EMPTY, { dynamic: true });
      R.setSparks(new Float32Array(0));
      if (R.dustPts) R.setDust(new Float32Array(0));
    }
  }

  RIDE.draw({ fwd, right, up });
  if (vol && !live && solUp() > 0) R.setSparks(new Float32Array(solSparks([], tk, eye)));   // костра в сцене нет, а искры Сола есть
  // дом: огонёк у сердца идёт с идущим и светит только в доме; окно — луной или серым днём; из-под двери — полоса
  if (HST.at && HST.heart) { const on = HST.inside && !HST.gone ? 1 : 0, sk = W.skyAt(S.phase), dl = daylightOf(sk), mo = sk.moon || 0, HL = houseLights(dl, mo);
    HST.heart.X = eye[0]; HST.heart.Y = eye[1] - 5; HST.heart.Z = eye[2]; HST.heart.k = on * qn('hk', 0.8) * (1 + 0.15 * HEAR.bass); HST.heart.r = qn('hr', 52); HST.fill.X = eye[0]; HST.fill.Y = eye[1] + 3; HST.fill.Z = eye[2]; HST.fill.k = on * qn('fk', 0.12 + 0.06 * dl);
    HST.lamps.forEach((L, i) => { L.k = HST.gone ? 0 : HL[i].k; }); HST.slit = ((0.14 + 0.12 * mo) * (1 - dl) + 0.42 * dl) * (1 + 0.4 * HEAR.bass); HST.beam = houseBeam(dl, mo, Q.get('beam') === 'sky' ? sky.dir : null); }
  // изнанка: свет — уголёк у руки (тёплая сердцевина и круг света); сквозняк того, кто не поздоровался, жмёт круг;
  // поезд за спиной гонит по стенам окна
  let darkF = null;
  if (UND) {
    const ar = UND.P.area(S.x - CX, (S.y - CY) * ZS), draft0 = UND.greeted ? 0 : UND.train.pass > 0 ? 1 : 0.35 * (0.5 + 0.5 * Math.sin(UND.t * 1.7));
    const draft = UND.P.draft ? UND.P.draft(ar, draft0) : draft0;
    const em = emberLight(UND.emberT, UND.greetAt >= 0 ? flareAt(UND.t - UND.greetAt) : 0, draft);
    // криосклеп: тёплых пятен ноль — огонёк становится пеплом, свет холодный и меньше (канон)
    const ash = UND.key === 'u7' && UND.P.area(S.x - CX, (S.y - CY) * ZS) === 'wd', heartK = UND.P.heart ? UND.heart.k : 0, mossK = UND.key === 'u6' ? heartK : 0;
    const mX = S.x - CX, er = mossK ? Math.max(emberCircle(em.r, mossK, UND.heart.dark), mossDryOf(mX) > 0 ? dryReach(mX) : 0) : heartK ? abyssEmber(em.r, heartK, UND.heart.dark) : em.r * (ash ? 0.75 : 1);   // в граните и песчанике бездны: спешишь — уголёк до сердцевины   // в ходе мха уголёк почти не нужен: видно то, что светит; у норы — сухой мох светится сам
    // уголёк в руке светит вперёд, но не сквозь стену: у стены огонёк ближе к глазу (иначе стена светится с той стороны, а эта — чёрная)
    let reach = 12;
    { const hl = Math.hypot(fwd[0], fwd[2]) || 1, hx = fwd[0] / hl, hz = fwd[2] / hl;
      for (let d = 2; d <= 12; d += 2) if (UND.P.floor(eye[0] + hx * d, eye[2] + hz * d) === null) { reach = Math.max(0.5, d - 3); break; } }
    const at = (rc) => { const nr = Math.min(1, rc / 8); return [0, 1, 2].map(i => eye[i] + right[i] * 5.5 * nr - up[i] * 6.5 * Math.max(0.2, nr) + fwd[i] * rc); };
    const hand = at(reach), handM = at(Math.max(4, reach));                                  // свет у самой стены — к глазу; огонёк в руке — не у лица
    Object.assign(UND.ember, { X: hand[0], Y: hand[1] + 2, Z: hand[2], r: er, k: em.k / 1.25 * (ash ? 0.8 : 1) * (heartK ? emberBoost(UND.heart.pulse, heartK) : 1) });
    lights = [UND.ember, ...(UND.stove ? [UND.stove] : []), ...UND.fire, ...(UND.upper ? [UND.upper.light] : []), ...trainLights(UND.train.pass).map(o => ({ ...o, breath: 0, flicker: 0, ph: 0, indoor: true }))];
    emberMesh.clear(); emberMesh.push().move(handM[0], handM[1], handM[2]).scale(0.42); buildEmber(emberMesh, em.h * (1 + 0.08 * Math.sin(tk * 0.4)), ash); emberMesh.pop();
    R.setModel('ember', emberMesh.out(), { dynamic: true });
    // холодная жила: Дежурный, пар (выдох, стакан), счётчик крутится, иней на окошке саркофага
    // убежище: гермодверь, искра в стекле противогазного шкафа и дрожь у тарелки, шахтёр с канарейкой, Писец; свет лампы на каске
    if (UND.key === 'u4') {
      cacheMesh.clear(); buildDoor(cacheMesh, UND.door); if (pocket.signed) buildSignature(cacheMesh, getStrokes()); R.setModel('door', cacheMesh.out(), { dynamic: true });
      bloomMesh.clear(); buildSpark(bloomMesh, S.x - CX, (S.y - CY) * ZS); if (UND.off.hiss > 0) buildHiss(bloomMesh, Math.floor(tk / 2)); R.setModel('spark', bloomMesh.out(), { dynamic: true });
      typistMesh.clear(); buildMiner(typistMesh, UND.miner.st, UND.miner.t, tk); buildCanary(typistMesh, UND.canary.silent, tk); R.setModel('miner', typistMesh.out(), { dynamic: true });
      diggerMesh.clear(); buildScribe(diggerMesh, UND.t >= UND.whisperUntil, tk); R.setModel('scribe', diggerMesh.out(), { dynamic: true });
      Object.assign(UND.lamp, minerLamp(minerTurn(UND.miner.st, UND.miner.t)));
    }
    // катакомбы: полка-дверь схрона, машинистка с машинкой (и копия на краю стола), тень пиона на извёстке, огоньки диггеров
    if (UND.key === 'u2') {
      cacheMesh.clear(); buildCacheDoor(cacheMesh, UND.cache.r); R.setModel('cache', cacheMesh.out(), { dynamic: true });
      typistMesh.clear(); buildTypist(typistMesh, UND.typist.st, UND.typist.t, tk); if (UND.copy) buildCopy(typistMesh); R.setModel('typist', typistMesh.out(), { dynamic: true });
      bloomMesh.clear(); if (UND.bloom) buildBloom(bloomMesh, UND.bloom.z, UND.bloom.y, Math.min(1, UND.bloom.t / BLOOM.GROW), Math.sin(UND.bloom.t * 1.3)); R.setModel('bloom', bloomMesh.out(), { dynamic: true });
      diggerMesh.clear(); buildDiggers(diggerMesh, diggerLights(UND.t)); R.setModel('diggers', diggerMesh.out(), { dynamic: true });
    }
    if (UND.key === 'u6') { puffMesh.clear(); buildMossLife(puffMesh, UND.heart, UND.grow, tk, S.x - CX, (S.y - CY) * ZS); R.setModel('mosslife', puffMesh.out(), { dynamic: true }); }
    if (UND.key === 'u7') {
      dutyMesh.clear(); buildDuty(dutyMesh, UND.duty.k, UND.duty.st === 'pour' ? clamp(UND.duty.t / DUTY.POUR, 0, 1) : 0, tk, UND.duty.st === 'pour'); R.setModel('duty', dutyMesh.out(), { dynamic: true });
      puffMesh.clear();
      for (const p of UND.puffs) { const a = p.t / PUFF_LIFE, q = p.breath ? breathPuffAt(S.x - CX, S.camY, (S.y - CY) * ZS, S.yaw, a) : [p.x, p.y, p.z]; buildPuff(puffMesh, q[0], q[1], q[2], a, p.s); }
      R.setModel('puffs', puffMesh.out(), { dynamic: true });
      meterMesh.clear(); buildMeterDisc(meterMesh, UND.t * 2.2); R.setModel('meter', meterMesh.out(), { dynamic: true });
      winMesh.clear(); buildWindowFrost(winMesh, UND.circle, frostThin(pocket.wd)); R.setModel('wdwin', winMesh.out(), { dynamic: true });
    }
    const kw = knockWave(UND.knocks, UND.t);
    const seeR = UND.key === 'u1' && ar === 'cistern' ? cistSeeR(er, UND.sky.day, W.skyAt(S.phase).moon) : er;
    darkF = [UND.P.dark && !UND.P.dark(ar) ? 0 : 1, seeR, kw.r, kw.a];
  }
  if (!UND && !HST.inside && Math.hypot(S.x - rimAt[0], S.y - rimAt[1]) > 500) { rimSet(S.x, S.y); if (sheet) sheet.points(sheet.hour); }
  if (sheet && !UND) sheetStep(eye);                      // лист по часу: час сменился — ближние постройки перепечатываются
  // восемь ближних огней; костёр дышит шесть секунд (как угли в игре)
  const rimQ = SKYG.rimNow();                             // первый дождь: край — пар (skygame.js)
  const rimL = rimOn && !UND && !(rimQ && rimQ.rim < 0.02) ? rimLights(S.x, S.y, { cx: CX, cy: CY, ground: groundY, open: edgeSt.open, tick: tk }) : null;   // огонь кольца рядом — на землю и вещи
  for (const L of lights) if (L.go) [L.X, L.Y, L.Z, L.k] = L.go();      // огонь, что едет с вещью (золото солнца)
  const Fnow = burnNow(), fallK = fallPace(Fnow); palStep();
  const palL = palOn ? palLights(Fnow, S.x, S.y, { cx: CX, cy: CY, ground: groundY }) : null;   // кромка костра рядом — тоже светит
  handDraw(eye, right, up, fwd, tanX, tanY, moving, tk); if (palL && hand.kin) for (const L of palL) L.k *= 1 + 0.6 * hand.kin;
  const near = [...lights, ...(rimL || []), ...(palL || [])].filter(L => L.k > 0 && (L.burn === undefined || Fnow < L.burn) && !(L.who && L.who.left)).map(L => ({ L, d: Math.hypot(L.X - eye[0], L.Z - eye[2]) })).sort((a, b) => a.d - b.d).slice(0, 8);
  if (palmL.k > 0) { const far = q => q.L.k * (q.L.boost || 1) * q.L.r / Math.max(60, q.d); let i = near.length; if (i > 7) { i = 0; near.forEach((q, j) => { if (far(q) < far(near[i])) i = j; }); } near[i] = { L: palmL, d: 0 }; }   // ламп в кадре восемь: ладони уступает самая слабая, а не костёр
  lightBuf.fill(0); lightBufS.fill(0); lightK.fill(0); lightG.fill(0);
  near.forEach(({ L }, i) => {
    const fl = L.fire ? L.flicker * 0.25 * Math.sin(tk * 0.31) * Math.sin(tk * 0.117) : 0, br = L.fire ? 1 - L.breath * (1 - breathAt(tk, L.ph))
      : (1 - L.breath * (0.5 + 0.5 * Math.sin((tk / 360 + L.ph) * Math.PI * 2)) - L.flicker * 0.3 * Math.sin(tk * 0.15 + i * 2.3)) * (L.warm && !L.indoor ? 1 + 0.12 * HEAR.slow : 1);
    lightBuf.set([L.X, L.Y, L.Z, L.r], i * 4); lightK[i] = L.k * br * (L.boost || 1) * (L.indoor ? 1.25 : lampGain(sky.sun, sky.moon));   // в доме темно и днём
    lightG[i] = L.fire ? L.k * (br - fl) * (L.full || L.boost || 1) * (L.indoor ? 1.25 : lampGain(sky.sun, sky.moon)) * (1 + 0.12 * HEAR.bass) : lightK[i];   // земле — с ударом и мерцанием, стенам (lightK) — без них
    lightBufS.set(L.S ? [L.S[0], L.S[1], L.S[2], L.r] : [L.X, L.Y, L.Z, L.r], i * 4);   // постройкам — у окна тюльпана свет перед стеной (lightOf)
  });
  // шов на ходу (распускается, сборка) и носитель эпохи: по кольцу, где собран мир; ?med=, ?seam= — для снимков пробы
  const sw = seam ? seamFrame(seam, CALM) : SEAM_Q ? seamShow(SEAM_Q) : null;
  const medNow = UND ? mediumByName(UND.P.medium(UND.P.area(S.x - CX, (S.y - CY) * ZS))) : mediumHere();   // внизу — носитель пласта
  // ветка узора (носители колец 1–3): кольцо с ?med= или где собран мир; на снимке сборки прежний носитель — кольца ближе к городку
  const ringNow = ringQ(), patNow = UND ? PAT0 : patOf(ringNow);
  if (seam) setMed(seam.stage === 'assemble' && seam.medTo ? seam.medTo : seam.med, seam.med, seam.stage === 'assemble' && seam.medTo ? seam.patTo : seam.pat, seam.pat);
  else setMed(medNow, SEAM_Q && SEAM_Q.stage === 'assemble' ? mediumOf(0) : medNow, patNow, SEAM_Q && SEAM_Q.stage === 'assemble' && !UND ? patOf(ringNow - 1) : patNow);
  { const low = lowKey(sky); inkTone(medBuf, 0, patBuf, 0, low, inkBuf, 0); inkTone(medBuf, 8, patBuf, 4, low, inkBuf, INK_STRIDE); }   // тон носителя — штриху построек
  nodUi(seam ? 0 : nodAt(S.t));                                       // кого клонит у вещи: веки — на стекле (nodui.js)
  const wk = sw && !S.wake ? sw.wake : wakeF, wakeAll = lid.v > 0 ? [Math.max(wk[0], lid.v), wk[1], wk[2], wk[3]] : wk;   // веки по воле мира — поверх
  // пластина кольца: зерно, кромка, виньетка, приводка тёплого, волоски (в «меньше движения» их нет); перо — по часу суток
  const pl0 = plateNow(), pl = HEAR.hitAt === undefined ? pl0 : { ...pl0, misreg: pl0.misreg + (HEAR.tear > 0.5 && pl0.misreg > 0 ? 1 : 0), hitAt: HEAR.hitAt };
  const F = {
    eye, right, up, fwd, tanX, tanY, patY: Math.tan(FOV_Y / 2), near: UND ? 0.5 : S.vol ? nearNow() : NEAR, far: UND ? 8000 : FAR,   // под землёй — ближе: у стены под углом глаз за неё не заглядывает
    sunDir: sky.dir, orb: sky.orb, amb: sky.amb, grey: sky.grey || 0, sun: sky.sun, night: sky.night, shadows: sky.sun > 0.03, shadowMat: sm.mat, shadowVP: sm.VP,
    lights: lightBuf, lightsS: lightBufS, lightK, lightG, sol: solUp() > 0 && S.vol ? solLightOf(solUp(), tk, solFig.p, lampGain(sky.sun, sky.moon), CALM) : null, contourStep: 3.6, lines: true, noiseTex, mode: [1, 0, 2][S.mode], edges: true, hatch: S.hatch,
    haze: sky.haze * (1 + 0.5 * HEAR.slow), fogD: sky.fogD, fogLum: sky.fogLum, disc: sky.disc, stars: sky.stars * (1 + 0.5 * HEAR.high), moonPhase: sky.night ? 1 - sky.moon : 0, moonInk: sky.az === undefined ? MOON_INK : 0.4, moonCut: sky.az === undefined ? 1 : 0, fireZ: UND ? 1e9 : 7000, rim: UND ? null : [(TOWN.x0 + TOWN.x1) / 2 - S.x, ((TOWN.y0 + TOWN.y1) / 2 - S.y) * ZS, (TOWN.x1 - TOWN.x0) / 2, (TOWN.y1 - TOWN.y0) / 2 * ZS], rimR: RINGS_D + FIRE_W / 2, idZ: 900,
    skyTone: sky.bone,                                   // небо костью (?sky=bone; sky.js skyProbe) — семь чисел: тон у горизонта, к зениту, крутизна, вид солнца, доля виньетки, контур против неба, доля строк развёртки; без флага — нет
    wake: wakeAll,
    plate: pl, mis: misregAt(pl, tk), scr: CALM ? null : scratchUniforms(pl, tk / 60, R.w, R.h, plateK()), dry: penDry(S.phase), tick: tk, beat: radioTk(tk), glitch: sw ? sw.glitch : 0, gclock: glitchClock(tk, CALM), seam: sw ? sw.u : null, med: medBuf, medLine: sw ? sw.medLine : 1, dark: darkF, frost: UND ? UND.frostScreen : 0,
    // ветер деревьям: куда дует, сила, шаг; полосы порывов — в осях карты (сцена сдвинута на свою середину)
    wind: [wca, wsa, wnd.s, tk], gust: [CX * wca + CY * wsa - wnd.phase, -CX * wsa + CY * wca, CX, 0],
    revealN: potN, reveal: revealBuf,
    front: !UND && burnsAt(Fnow) ? Fnow : undefined, fallK, world: [CX, CY * ZS], hot: !UND && burnsAt(Fnow) ? hotStep(eye, Fnow) : null, flare: flareOf(hand.kin) - 1, breath: breathAt(tk, 0), pal: palOn ? { grow: (HEAR_ON ? 0.2 * HEAR.bass : 0) + hand.kin, tick: tk, wind: [wca * wnd.s * 0.5, wsa * wnd.s * 0.5], pass: HST.inside ? null : [eye[0], eye[2], 1], calm: CALM } : null,   // костёр растёт: где огонь, где на мире стоит сцена, вдох углей
    medP: patBuf,                                        // ветка узора носителя (кольца 1–3): новый, прежний
    ink: inkBuf,                                         // доля кости нового и прежнего носителя — штриху построек (строка шва — medLine)
    // край: стена огня, дрожь воздуха у неё, распад за ней и падение (rimfire.js, rotprint.js)
    flames: rimOn && !UND ? { grow: HEAR_ON ? 0.2 * HEAR.bass : undefined, vap: rimQ ? [1 - rimQ.rim, rimQ.steam] : undefined, tick: tk, open: edgeSt.open, wind: [wca * wnd.s, wsa * wnd.s], calm: CALM, pass: rimPass(edgeSt, eye[0], eye[2]) } : null,
    heat: UND || HST.inside ? 0 : Math.min(1, edgeSt.heat * (1 + 0.4 * HEAR.bass)) * (rimQ ? rimQ.rim : 1),
    rot: rotNow(), sink: fv ? { h: fv.h, f: fv.f, kind: S.fall.elem, tick: S.t * 60 } : null,
    grain: eatEye() > 0 && !fv && !rotNow() ? eatFrame(near) : null,   // съел спорынью: печать точками (grainprint.js); в падении и в распаде за огнём — их печать
    plain, now: drawn ? nowOf(sky, moving, Fnow) : null,  // печатает ли прежняя рука; что сейчас вокруг странника — рисовке кольца
    oil: SKYG.oilNow(TK !== null ? TK / 60 : 0), lit: near.reduce((s, { L }, i) => s + (i < 8 && (L.warm || L.fire) ? 1 << i : 0), 0),      // lit — какие из огней кадра тёплые: воде светят они одни (oilfilm.js)
    air: UND || rotNow() ? null : SKYG.airNow({ t: SKYG._sky.t + (TK !== null ? TK / 60 : 0), x: S.x, y: S.y, wind: wnd, dry: dryRings(), lake: lakeNow(), ask: dueT > 0 && skyOut() }), event: UND ? null : SKYG.eventNow(noonSeen, { home: noonSeen === noonK ? null : { k: 1 - easedK, box: HOUSE_ROOM.map((v, i) => (i % 2 ? (HST.at.gy - CY) * ZS - eye[2] : HST.at.gx - CX - eye[0]) + v * HST.at.k) }, at: [eye[0] + CX, eye[1] - S.camY + (S.seated ? EYE_SIT : EYE), eye[2] + CY * ZS], calm: CALM || !!(SKYG.WX.skyNow.bolt && SKYG.WX.skyNow.bolt.still) }),
  };
  if (STAGE) STAGE.paint(F, S.t, CX, CY, eye);            // круг по земле, нажим пера, пламя выше (stage.js)
  { const b = SKYG.WX.skyNow.bolt; if (b && !b.hit && !b.tried && !UND && !cart) { b.tried = true; strikeNow(); } if (F.air && ((b && b.hit) || SKYG._sky.lone.length)) F.air.bolt = { get tris() { return [...SKYG.loneTris(F, R.w, R.h), ...(b && b.hit ? SKYG.boltTris(b, F, R.w, R.h, boltDoors(), CALM || !!b.still) : [])]; } }; }
  MGAME.draw(); if (MGAME.on && !(seam && seam.stage === 'under')) { F.margin = MGAME.frame(F, !seam || !SEAM[seam.kind].turn ? 1 : seam.stage === 'assemble' ? clamp(seam.t / (0.8 * SEAM[seam.kind].assemble), 0, 1) : 1 - seam.k); MGAME.light(F); }      // шов: распускается — лист сходит пятнами, собирается — проступает; тихая досборка (без поворота) листа не трогает
  if (!MGAME.on && !S.fall && edgeSt.heat > 0 && MGAME.kind()) R.warmMargin();      // у огня: печать листа собирается загодя
  eatGhosts(F);
  if (!(S.fall && S.fall.shot)) R.frame(F); lastF = worldF = F;                      // последний кадр снят — дальше мир под листом не печатается
  toldStep(); wordsOver(F, fv);
  // сон в ходе мха (канон прежней игры, слово автора 23.11): веки по бокам, пятна, соты в такт сердцу, тоннель, гиперкубы; у норы сходит
  { const dc = $('p3dream'), on = !!(UND && UND.key === 'u6');
    if (dc && (on || dreamShown)) { const g = dc.getContext('2d'); g.clearRect(0, 0, dc.width, dc.height); if (on) drawMossDream(g, dc.width, dc.height, tk, dreamP(S.x - CX), UND.heart.k, UND.heart.pulse, CALM); dreamShown = on; } }
}

// что сейчас вокруг странника — рисовке кольца (look_kit.js NOW: там имена и смысл): одни числа у вещи и у печати. Куда городок, край и сколько до него, набор считает сам — по кольцу огня кадра
const LOOK_SIDE = { south: 0, north: 1, east: 2, west: 3, plain: 4 }, poleBuf = new Float32Array(24), POLES = { N: 6, NEAR: 1800 }; let home7 = null;
function nowOf(sky, moving, F) {
  const h7 = home7 ||= loc('ruins'), side = curZone.side === 'town' ? sideOf(S.x, S.y) : curZone.side;
  return { night: lowKey(sky), phase: S.phase, go: moving, still: lookStill, gaze: potStill, calm: CALM, ring: ringQ(), side: LOOK_SIDE[side] || 0, house: h7 && locBurns(h7) && F > bAt(h7) ? 0 : 1, ash: burnsAt(F) ? smooth((F - burnAt(S.x, S.y)) / 30) : 0, poles: poleBuf, poleN: polesNear(F), ground: lookGround, fire: lookFire };
}
// рисовке, что ставит в мир своё (светильники и литники кольца 9): высота земли и мера огня в точке сцены; верх вещи — середина самой высокой её площадки
const lookGround = (X, Z) => groundY(X + CX, Z / ZS + CY), lookFire = (X, Z) => burnAt(X + CX, Z / ZS + CY);
// самая высокая точка (туда бьёт молния); upTo(i) — до какой высоты вершина i останется после огня
const tipOf = (P, upTo = null) => { let b = null; for (let i = 0; i < P.length; i += 3) if ((!b || P[i + 1] > b[1]) && (!upTo || P[i + 1] <= upTo(i / 3) + 0.5)) b = [P[i], P[i + 1], P[i + 2]]; return b; };
const crownOf = P => { let h = -Infinity, x = 0, z = 0, n = 0; for (let i = 1; i < P.length; i += 3) h = Math.max(h, P[i]); for (let i = 0; i < P.length; i += 3) if (P[i + 1] > h - 0.4) { x += P[i]; z += P[i + 2]; n++; } return [x / n, h, z / n]; };
// железные опоры ближней линии, до шести по её порядку: две позади ближней, она и три дальше. У каждой — x, высота крюков, z в осях сцены и цел ли провод до следующей: он падает, когда огонь дошёл до любой из двух
function polesNear(F) {
  let run = null, at = 0, best = POLES.NEAR ** 2; if (!skyRuns) return 0;
  for (const r of skyRuns) if (r[0].kind === 'pylon') r.forEach((q, i) => { const d = (q.x - S.x) ** 2 + ((q.y - S.y) * ZS) ** 2; if (d < best) { best = d; run = r; at = i; } });
  if (!run) return 0;
  const i0 = clamp(at - 2, 0, Math.max(0, run.length - POLES.N)), n = Math.min(POLES.N, run.length - i0), hook = CROOKS.pylon[0][1] * SKY.pylon.K, till = q => (burnsAt(F) ? burnAt(q.x, q.y) : Infinity);
  for (let k = 0; k < n; k++) { const q = run[i0 + k], z = run[i0 + k + 1]; poleBuf.set([q.x - CX, groundY(q.x, q.y) + hook, (q.y - CY) * ZS, z && F < Math.min(till(q), till(z)) ? 1 : 0], k * 4); }
  return n;
}

// распад кадру: за огнём — по глубине; в падении — всё, что осталось, за полсекунды доходит до конца. ?rot= — для снимков
function rotNow() {
  if (MGAME.on && ROT_Q === null) return null;                     // на листе распад виден иначе: мир не успевает нарисоваться (margin.js)
  const k = ROT_Q !== null ? ROT_Q : S.fall ? Math.min(1, S.fall.level / 100 + S.fall.t * 0.12) : UND ? 0 : rot.level / 100;
  return k > 0.004 ? { k, tick: S.t * 60 + HEAR.rot, calm: CALM } : null;
}
// слова поверх кадра — точками кадра, распад их не крошит: реплика W, пока бежит, над его головой; подпись падения
const SAY_SEC = 4;                                        // реплика держится четыре секунды — как у прежней игры
function wordsOver(F, fv) {
  const u = S.t - edgeWSaid, line = !S.fall && edgeWOut && u >= 0 && u < SAY_SEC, dc = $('p3dream');
  if (!dc || (UND && UND.key === 'u6')) return;
  if (!line && !fv) { if (wordsShown) { dc.getContext('2d').clearRect(0, 0, dc.width, dc.height); wordsShown = false; } return; }
  const g = dc.getContext('2d'); g.clearRect(0, 0, dc.width, dc.height); wordsShown = true;
  if (line) {
    // точка над колпаком — на кадр; за спиной — строки нет, у края — у края
    const gy = groundY(CX + edgeWOut.x, CY + edgeWOut.z / ZS) - F.eye[1], X = edgeWOut.x - F.eye[0], Y = gy + 60, Z = edgeWOut.z - F.eye[2];
    const at = h => { const Q = gy + h, zz = X * F.fwd[0] + Q * F.fwd[1] + Z * F.fwd[2], yy = X * F.up[0] + Q * F.up[1] + Z * F.up[2]; return (0.5 - yy / Math.max(1, zz) / F.tanY * 0.5) * dc.height; };   // высота на теле W — строкой кадра
    const z = X * F.fwd[0] + Y * F.fwd[1] + Z * F.fwd[2], x = X * F.right[0] + Y * F.right[1] + Z * F.right[2], y = X * F.up[0] + Y * F.up[1] + Z * F.up[2];
    if (z > 2) { const sx = (x / z / F.tanX * 0.5 + 0.5) * dc.width, sy = (0.5 - y / z / F.tanY * 0.5) * dc.height; if (sx > -dc.width * 0.25 && sx < dc.width * 1.25) drawSay(g, dc.width, dc.height, EDGE_W_SAY, sx, sy, Math.min(1, u / 0.4, (SAY_SEC - u) / 0.7), { top: safeTop, corner: 48 * cssPx, face: at(42), chin: at(33) }); }
  }
  if (fv && S.fall.elem === PAGE) {                                    // тетрадь: последний кадр уходит в угол страницы журнала (marginfall.js)
    if (!S.fall.shot) { const c = $('p3c'), s = document.createElement('canvas'); s.width = c.width; s.height = c.height; s.getContext('2d').drawImage(c, 0, 0); S.fall.shot = s; S.fall.pitch = S.pitch; }
    drawPull(g, dc.width, dc.height, S.fall.t, { shot: S.fall.shot, log: S.fall.log, calm: CALM, pitch: S.fall.pitch, len: FALL.PAGE, gone: S.fall.gone ?? HST.gone });
  }
  if (fv) drawFallWords(g, dc.width, dc.height, FALL_SAY, fv.words);
  if (fv && S.fall.elem === PAGE) nightUnder(g, dc.width, dc.height);        // слова проступают, выбивая точки холста: под ними не лист, а ночь
}
// ═══ ИГРА В ОБЪЁМЕ — что знает мир (оболочке: shell.js) ═══
// перенос: к месту по id или в точку { x, y } (ступни); мир собирается заново вокруг. quiet — без пробуждения
// (лист обновился под рукой). Досборка мира вокруг идущего — тем же ходом
function moveTo(to, quiet, keep = false) {
  let key = null;
  if (typeof to === 'string') { const k = 'at:' + to; if (W.locations.some(l => (l.id === to || l.streetKey === to) && Number.isFinite(l.x)) && sceneOf(k)) key = k; }
  else if (to && Number.isFinite(to.x) && Number.isFinite(to.y)) key = 'xy:' + Math.round(to.x * 10) / 10 + ',' + Math.round(to.y * 10) / 10;
  if (!key || S.busy || cart || S.fall) return false;      // карта вагонетки этапа 0 — без выходов; падаешь — дорога одна, домой
  if (quiet) burnStay();                                   // лист обновился под рукой: странник никуда не возвращался — и городок не догорал
  $('p3c').tabIndex = 0;                                   // в мире холст — в обходе Tab (лист обновился под рукой входит без HOOKS.enter)
  if (!keep) { keys.clear(); stick.on = false; showStick(false); lookPend.x = 0; lookPend.y = 0; edgeReset(); }
  if (to && Number.isFinite(to.phase)) S.phase = ((to.phase % 1) + 1) % 1;   // лист обновился под рукой — час тот же, что был
  const sat = keep && S.seated ? { x: S.x, y: S.y } : null;   // мир пересобрался под сидящим на бревне — он и сидит, где сидел
  loadScene(key, false, keep).then(() => { S.held = false; S.wakeDue = false; if (quiet) { S.seated = false; S.wake = null; } if (sat) { S.x = sat.x; S.y = sat.y; S.seated = true; S.camY = footY(S.x, S.y) + EYE_SIT; } }, fail);
  return true;
}
// кадр мира — маленьким оттиском к записке: рисуем и тут же читаем холст (после показа кадра холст пуст)
function frameShot() {
  try {
    if (S.busy || S.held || (seam && seam.stage === 'under')) return null;   // на изнанке кадр не перерисовываем: по нему она печатается
    draw();
    const c = $('p3c'), k = Math.min(1, 640 / c.width), o = document.createElement('canvas');
    o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k));
    o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
    return o.toDataURL('image/jpeg', 0.72);
  } catch (e) { return null; }
}
// что открыто на бумаге — как у игры (ui/ui.js onPaper): осмотр вещи
function paperNow() {
  // разговор: на бумаге реплика, а не осмотр той вещи, на которую смотрят (как у прежней игры: kind 'dlg')
  if (talk) return { kind: 'dlg', loc: { id: talk.loc.id || '', name: talk.name || nameOf(talk.loc) || '' }, title: talk.name || nameOf(talk.loc) || '', page: talk.i + 1, pages: talk.lines.length, text: String(talk.lines[talk.i] || '') };
  if (!S.lookOpen || !lookShown) return null;
  // лицо вещи — с её ключом (правка встаёт в осмотр); изнанка, повторный осмотр, сцена дела, бумажка — без ключа: слова те, что на бумаге
  // вещь — та, чья бумага открыта (фокус за время чтения мог уйти к соседке: записка и правка ушли бы к ней); сцена дела — у вещи в фокусе
  // лист письма — слова письма, а не вещи, у которой его читают (ящик у двери)
  { const q = lookMeta[lookLine]; if (q && q.post) return { kind: 'text', loc: { id: '', name: '' }, title: '', text: String(lookLines[lookLine] || '') }; }
  if (lookShown.note) { const id = noteMem.got[lookShown.note - 1]; return { kind: 'text', loc: { id: 'lore:' + id, name: 'Записка № ' + String(lookShown.note).padStart(3, '0') }, title: '', text: textOf(id) }; }                      // записка в канцелярию — про эту записку
  const id = lookShown.id || (S.focus && S.focus.id) || '';
  return { kind: lookShown.front && lookShown.id ? 'look' : 'text', loc: { id, name: lookShown.name }, title: lookShown.name, text: lookShown.look };
}
// принятая правка текста осмотра встаёт в мир сразу: место мира, вещь дома — и то, что уже стоит в сцене
function patchLook(id, text) {
  const l = W.locations.find(q => q.id === id), th = HOUSE_THINGS.find(q => q.id === id);
  if (!l && !th) return false;
  if (l) l.look = text;
  if (th) th.look = text;
  for (const T of targets) if (T.id === id) { const d = Object.getOwnPropertyDescriptor(T, 'look'); if (!d || !d.get) T.look = text; }
  return true;
}
const fallGone = () => { if (S.fall && GAME && FALL_Q === null) fallNote(); };
addEventListener('pagehide', () => { fallGone(); saveBurn(); savePost(); });            // закрыл — огонь ждёт: наигранное записано
document.addEventListener('visibilitychange', () => { if (document.hidden) { fallGone(); saveBurn(); savePost(); } });                            // свёрнутый браузер телефон закрывает и без pagehide
// ── АВТОБЕГАЛКА (?auto=1; autorun.js, weave/AUTORUN_2027-01-01.md) ── странник идёт сам, автор бросает в окно треки (слово автора 01.01.2027). Здесь — только её глаза и руки: те же упоры, те же дела, тот же шов. Без ключа — null, и ничего не меняется
// ── СЦЕНА (?stage=1; stage.js, weave/STAGE_2027-01-01.md) ── картина слышит живой звук с пульта (слово автора 01.01.2027: «Слушать пульт»). Без ключа — null
const STAGE = GAME && stageOn(Q) ? makeStage({ auto: () => AUTO }) : null; if (STAGE) window.__stage = STAGE;      // __stage — проверкам снаружи
const AUTO = GAME && autoOn(Q) ? makeAuto({ tape: STAGE && STAGE.tape, S, W, keys, calm: CALM, hst: HST, act: ACT, heart: HEART, tour: TOUR, holds, inSlab, sideOf, linesAt, sceneOf, foot: footY, ground: groundY, outward: outwardAt, talkNext, choose: talkChoose, closeLook: () => closeLook(), sit: seat => sitDown(seat),
  now: () => ({ seam, talk, lid, live, blockers, targets, solids: solidLocs, arch: archAt, mid: [CX, CY], zone: curZone, next: seam ? zoneOf(S.x, S.y) : curZone, sheet: sheetOn(), drag: hand.drag, dog: edgeWOut, und: !!UND || !!cart }), fire: (x, y) => edgeBlocked(edgeSt, x, y), open: () => edgeSt.open > 0.8, audio: () => window.ArdetAudio || null, jump: autoJump }) : null;
// перенос — тем же швом, что между эпохами: ткань повернулась, и за ней другое место. to — 'wake', 'fire' или точка { x, y }
function autoJump(to, yaw) {
  if (S.busy || seam || S.fall || cart || lid.to > 0) return false; closeLook(); dropFocus(); RIDE.cut(); S.wake = null; S.seated = false; S.vx = S.vz = 0;
  if (UND) { lid = { v: lid.v, to: 1, sp: 1.2, say: null, go: typeof to === 'string' ? to : 'xy:' + Math.round(to.x) + ',' + Math.round(to.y) }; return true; }      // из подземелья, куда сошёл автор, — под веком, как увозит поезд
  if (yaw !== null) { S.yaw = yaw; S.pitch = 0; }
  seamStart('ring'); Object.assign(seam, { stage: 'under', k: 1 }); if (typeof to !== 'string') return moveTo(to, false); edgeReset(); loadScene(to).catch(fail); return true;
}
// ── ТЕАТР ТЕНЕЙ (playshow.js) ── на кого смотрит сидящий, к тому и фонарь; ?play=burns | cues | tag — репетиция песни
const THEATER = SHOW.makeTheater({ Q, S: () => S, R: () => R, ZS, calm: CALM, tk: () => TK, mid: () => [CX, CY], sit: seat => sitDown(seat), foot: footY });
// треск бумаги: сухой, редкий — под заставкой, а не вместо неё
const SHEET_SND = { burn: [0.9, b => b.grit(0.6, 34, 1800, 6800, 1.1, 0.62).hiss(0.1, 500, 2600, 0.7, 0, 0.4, 0.8)], spark: [0.16, b => b.hit(0.3, [[1700, 0.6, 0.006], [3150, 0.5, 0.004]], 0.5).grit(0.8, 8, 2200, 7200, 0.8, 0.1, 0.004)], flare: [0.95, b => b.hiss(1, u => 80 + 240 * u, u => 480 + 1500 * Math.sin(Math.PI * u), 0.85, 0, 0.2, 1.5, 44).grit(0.22, 22, 1500, 5600, 1, 0.55, 0.1)] };
TITLE = makeTitleBurn({ calm: CALM, awake: () => !S.wake, sound: (what, k, pan) => { if (!USND.ready()) return; if (what === 'warm') { OSND.grain('sheet:flare', SHEET_SND.flare, 1); return; } OSND.play(OSND.grain('sheet:' + what, SHEET_SND[what], what === 'flare' ? 1 : 4), { lv: what === 'burn' ? 0.012 + 0.05 * k : what === 'spark' ? 0.045 * k : 0.075, rate: what === 'burn' ? 0.9 + 0.25 * k : 0.85 + 0.35 * k, pan }); } });
const HOOKS = {
  sheet: TITLE,
  play: !!THEATER.reh,                                     // репетиция — без заглавной (shell.js)
  W, auto: AUTO, stage: STAGE,
  ready: () => worldUp && !S.busy,
  // вошёл с заглавной: мир пошёл; проснулся в доме — пробуждение начинается сейчас, а не с загрузкой листа
  enter: ({ quiet }) => { S.held = false; $('p3c').tabIndex = 0; if (S.wakeDue && !quiet) S.wake = wakeNow(); S.wakeDue = false; if (quiet) burnStay(); },
  black: () => blackAt,                                   // страница обновилась из-за пропавшей картины: где он стоял (мир уже собран там)
  waking: () => !!S.wake,
  inHouse: () => { const A = HST.at; return !!A && S.vol && houseInside((S.x - A.gx) / A.k, (S.y - A.gy) * ZS / A.k); },
  pos: () => { const h = RIDE.home; return h ? { x: h[0], y: h[1] } : { x: S.x, y: S.y }; },          // лезет по щегле — запоминается не глаз на верхушке, а место у подножия
  zone: () => ({ ring: curZone.ring, side: curZone.side }),   // где собран мир — по нему встаёт трек кольца
  seaming: () => !!seam,                                  // идёт шов: эфир места не меняют, трек — по прибытии
  dead: () => !UND && burnsAt(burnNow()) && burntId('radio') && burnNow() > burnAt(S.x, S.y),   // на пепелище эфира нет: радиовышка лежит, эпохи нет — слышно только огонь
  gone: l => burnsAt(burnNow()) && Number.isFinite(l.x) && locBurns(l) && burnNow() > bAt(l) + 60 && !RUIN_IDS.has(l.id) && !(ringShare(l) > 0 || l.archDraw),   // кого и чего на пепелище больше нет — записке в канцелярию «у кого стоишь»
  under: () => !!UND || !!cart,                           // внизу эфира нет: новых треков не начинают (канон); на карте вагонетки — тоже
  phase: () => S.phase,                                   // час мира — записке и возвращению на то же место
  jump: moveTo, shot: frameShot, paper: paperNow, patch: patchLook,
  // правка принята — бумага перерисовывается тем же: реплика разговора — репликой; лицо вещи — новыми словами (refreshLook)
  refresh: () => { if (talk) { drawTalk(); return; } refreshLook(); },
};
// игра: кнопки пробы убраны (⋯ или 0 — показать), подсказка короче
function gameUi() {
  keysText();
  const m = $('p3bMore'); if (m) { if (DEV) m.addEventListener('click', () => { $('p3').classList.toggle('dbg'); m.blur(); }); else m.hidden = true; }
}
const dbgOn = () => !GAME || $('p3').classList.contains('dbg');

function fail(e) {
  console.error(e); if (TITLE) TITLE.end();               // входить некуда — и тлеть у кнопки нечему
  const why = 'проба не собралась: ' + (e && e.message || e);
  const el = $('p3load'); if (el) { el.hidden = false; el.textContent = why; }
  window.__p3 = { sky: () => ({ air: lastF && lastF.air, event: lastF && lastF.event, mem: SKYG.WX.skyMem, now: SKYG.WX.skyNow, game: SKYG }), error: String(e && e.stack || e) };
  // мир не соберётся (нет WebGL2, сборка сорвалась). Строка сборки лежит под заглавной — её не видно: на странице стояла одна
  // нажатая кнопка на чёрном (проверка сведённого 23.12). Та же причина — первой строкой, без журнала шейдера — встаёт под кнопкой
  // на место «несколько секунд», кнопка отпущена: входить некуда. Нажмут после — строку никто не снимет и кнопка не залипнет:
  // ранний скрипт (build.js EARLY_GO) и оболочка (shell.js go) видят error
  const art = document.querySelector('#entry-art'), btn = document.querySelector('#entry-btn');
  if (art) {
    let w = document.querySelector('#entry-wait'); if (!w) { w = document.createElement('div'); w.id = 'entry-wait'; w.setAttribute('role', 'status'); art.append(w); }
    w.className = 'why'; w.textContent = why.split('\n')[0]; w.hidden = false;
  }
  if (btn) btn.classList.remove('on');
  try { if (window.ArdetAudio && window.ArdetAudio.halt) window.ArdetAudio.halt(); } catch (err) { /* и так молчит */ }   // раннее нажатие уже завело заставку, а войти некуда
}
boot().catch(fail);
