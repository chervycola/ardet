// ═══════════════════════════════════════
// ARDET V2 — main entry point
// ═══════════════════════════════════════
import { scaler } from './render/scaler.js';
import { layers } from './render/layers.js';
import { camera } from './render/camera.js';
import { lighting, lightParticles, shines, lightOf } from './render/lighting.js';
import { addBeam, beamsInView, drawBeamPatch, drawBeamDust, officeBeam, BEAM_GROUND } from './render/beams.js';
import { postfx } from './render/postfx.js';
import { ink } from './render/ink.js';
import { plate } from './render/plate.js';
import { lofi, LOFI_NAMES } from './render/lofi.js';
import { toxic } from './world/toxic.js';
import { stumble } from './world/stumble.js';
import { stepGait, shiftGait } from './world/gait.js';
import { reducedMotion } from './core/prefs.js';
import { updateGeiger } from './audio/geiger.js';
import { wind } from './world/wind.js';
import { SURF, WALK, RUN, surfaceAt, startK } from './world/surface.js';
import { drawGrass, stepGrass } from './render/grass.js';
import { initBunting, drawBunting, buntingPasses } from './render/bunting.js';
import { initMoonThread, drawMoonThread, moonThreadDepth, touchMoonThread } from './render/moonthread.js';
import { hazeView, hazeComposite, hazeOff } from './render/haze.js';
import { castShadows, maskFrom } from './render/shadows.js';
import { phaseAt, skyAt, shadowAt, dayIndex, worldClock, setWorldClock } from './world/sky.js';
import { redNoon, stepRedNoon, triggerRedNoon, muteRedNoon } from './world/redNoon.js';
import { pressAt, setPress, getPress, installPen, penComposite } from './render/pen.js';
import { drawEtchedGround } from './render/etch.js';
import { setReliefFlats, setReliefCarve, heightAt, sideAt } from './world/relief.js';
import { fireLights, fireSitesInView, drawFireSite, fireSitesAvoid, fireSiteDist } from './render/fireRing.js';
import { buildArteries, riverCarve, onArtery, lines as arteryLines } from './world/arteries.js';
import { buildArteryProps, arteryPropsIn } from './render/arteryProps.js';
import { buildFlora, floraIn } from './world/flora.js';
import { buildFields } from './world/fields.js';
import { buildLandmarks, landmarks, landmarkBoxes } from './world/landmarks.js';
import { buildLandmarkProps, landmarkPropsIn } from './render/landmarkProps.js';
import { drawTree, treeCaster } from './render/floraProps.js';
import { updateWindSound } from './audio/windSound.js';
import { stepHangs } from './world/hang.js';
import { stepMechs, crankWell } from './world/mechanisms.js';
import { rect, clamp } from './render/draw.js';
import { MW, MH } from './world/terrain.js';
import { locations, attachContent, archEnsembles, locationById } from './world/locations.js';
import { tryMove, findLocationAt, isInSettlement, isBlocked, setTerrainBlock } from './world/physics.js';
import { landCarve } from './world/landforms.js';
import { basinCores, deepAt, onIsle, PIERS, propsIn, drawProp } from './world/lake.js';
import { boat, startRide, stepRide, riding, boatsAtRest, drawBoatBack, drawBoatFront, drawRings } from './world/boat.js';
import { state } from './core/state.js';
import { events, E } from './core/events.js';
import { input } from './core/input.js';
import { t as _t, tick } from './core/time.js';
import { drawPlayer, cutOf } from './sprites/player.js';
import { CUT_PINNED } from './sprites/wardrobe.js';
import { wardrobe, wear, noteGarment, saveWardrobe, loadWardrobe, wardrobeLines } from './world/garments.js';
import { setCtx } from './render/context.js';
import { drawNPC_jester } from './sprites/npcs/jester.js';
import { drawNPC_sol } from './sprites/npcs/sol.js';
import { drawNPC_elder } from './sprites/npcs/elder.js';
import { drawNPC_nocturnal } from './sprites/npcs/nocturnal.js';
import { drawDumpsterDemon } from './sprites/npcs/dumpster.js';
import * as locSprites from './sprites/locations/index.js';
import { showMenu, hideMenu, initUI, getActiveLoc, showLook, closeLook, menuInscriptions, openThing, onPaper, refreshLook } from './ui/ui.js';
import { noteLook, noteUse, relookText, saveRelook, loadRelook, lookCount, forgetTag } from './world/relook.js';
import { quietVoice } from './world/quietSound.js';
import { looks } from './content/looks.js';
import { dialogues } from './content/dialogues.js';
import { checkLorePickup, drawLoreItems, getTotalCount, loadCollected, getCollectedIds, loreTextOf } from './world/lore.js';
import { GATES } from './content/worldmap_db.js';
import { mailNow, answerMail, stepMail, saveMail, loadMail, MAIL_ASK } from './world/threads.js';
import { ask } from './ui/askbox.js';
import { stepClauses, useClause, burnCopy, burnChoice, burnAsk, burnByNumber, fireSpeaks, isOn as clauseOn, saveClauses, loadClauses, seatPlace, copyLines, setHand } from './world/clauses.js';
import { saveWeather, loadWeather } from './render/weather.js';
import { saveNoon, loadNoon } from './world/redNoon.js';
import { stepActs, ACT_AT, BOARD } from './world/noonAct.js';
import { initInventory } from './ui/inventory.js';
import { saveGame, loadGame, startAutoSave } from './core/save.js';
import { setPlayer, setPosOverride } from './core/playerRef.js';
import { screenMoss, crackedGlass, dyingPixels, initMetaFx } from './render/metaFx.js';
import { showLore, draw as drawLorePopup, skipOrDismiss as dismissLore, isActive as loreActive, dismiss as hideLore } from './ui/lorepopup.js';
import { init as initTerminal, open as openTerminal, setFreeText, termSay, isTermOpen } from './terminal/terminal.js';
import { initShop, openShop } from './ui/shop.js';
import { STREET_SPAWN, GATES_RETURN, STREET_X0, STREET_END_W, STREET_SHIFT, STREET_ROAD_Y, BRANCH_PLAIN, consumeGatesLine, worldSegmentAt } from './world/street.js';
import {
  init as initWorldMap, toggle as toggleWorldMap, isOpen as isMapOpen,
  markDiscovered as discoverGate,
  getDiscovered as getDiscoveredGates,
  loadDiscovered as loadDiscoveredGates,
} from './ui/worldmap.js';
import { crackleDue, crackleVol, CRACKLE_R } from './audio/crackle.js';
import { stepStill, resetStill } from './world/stillFrame.js';
import { doorCut, startCut, stepCut, cutPass } from './render/doorCut.js';
import { initAudio, resumeAudio, startAmbient, setRoom, playPickup, playClick, playDistantSound, playHeart, playMossGrow, playTick, playBlow, playInhale, playCrackle, playPour, playMurmur, playSigh, playRustle, playCreak, playCough, setPurr, playTone } from './audio/audio.js';
import { beyond, stepPozemka, drawBeyondWorld, clearings as beyondClearings, drawHorizon } from './world/beyond.js';
import { initEditor, keysOf, applyOne, onEditSaved, setEditorHint, openEditor } from './ui/editor.js';
import { initLiaison, sendEdit, freeLine, liaisonOn } from './ui/liaison.js';
import { drawStreetSign } from './sprites/streetSign.js';
import { TOWN, TS, CORE, RINGS, OFF, GEO, RING_WS, fromSave, sameMeasure, ringD, trailPoint, ringAt, inCore, loopBandAt } from './world/disc.js';
import { SEGMENTS as EPOCHS } from './content/ulitsa_db.js';
import { drawGroundMarks, setTissueBlockers, buildTissue, tissueThingsIn } from './render/ground.js';
import { thingCaster } from './render/things.js';
import { buildFinds } from './world/finds.js';
import { buildFindProps, findThingsIn } from './render/findProps.js';
import { planEnsembles, buildEnsembles, ensembleRects, inEnsemble } from './world/ensembles.js';
import { buildEnsembleProps, ensembleThingsIn } from './render/ensembleProps.js';
import { aftermathRects, aftermathAll, buildAftermathLate, aftermathKeep, sayToPhone, phoneWhisper, phoneReturn, phoneAnswered, savePhone, loadPhone, aftermathAttend } from './world/aftermath.js';
import { PHONE, DICE, diceText, AGE, ageText } from './content/aftermath.js';
import { buildAftermathProps, aftermathThingsIn } from './render/aftermathProps.js';
import { buildTown, onBridge } from './world/town.js';
import { bridgePieces, townThingsIn } from './render/townProps.js';
import { drawCastle, stepCastle, castleSeen } from './render/castle.js';
import { drawArchLife } from './render/archlife.js';
import { drawArch } from './render/archbake.js';
import { STREAM, initStream } from './ui/stream.js';
import { prepareArchGround, drawArchGround, drawArchFoot, drawArchChar, archProps, archGroundRects } from './render/archground.js';
import { archWindowLights } from './render/archlights.js';
import { update as updateEdges, draw as drawEdges, drawHud as drawEdgeHud, slowFactor } from './world/edges.js';
import { updateZone, getZone } from './audio/zoneAmbient.js';
import { updateJester, drawJesterWandering, drawJesterGraffiti, getGraffiti, setGraffiti } from './world/wandering.js';
import { updateProximity, draw as drawInscriptions, setRevealHook } from './world/inscriptions.js';
import { update as updateIdle, draw as drawIdle, announce, setSeen as setIdleSeen, sayUnderfoot } from './world/idle.js';
import { stage, stepStage, standStage, stageAlt, stageView, saveStage, loadStage, placeStage, enterStage, exitStage, quadSteps, QUAD2_FROM, STAGE_C, DOOR as STAGE_DOOR, DW, DH, SEAT_D,
  planVisit, takeBackdrops, noteLookedPlace, cuesAt, faceHall, stepGaze, hearHall, REMARKS } from './world/stage.js';
import { drawStageWorld, stageLights, STAGE_AMBIENT, hallSeatPan, lastAppeared } from './render/stage.js';
import { check as checkWhisper, draw as drawWhisper, sayAt, quench as quenchWhisper, clear as clearWhisper, stepWhisper, drift as driftWhisper, whisperText, setHeardHook, setWhisperSource } from './world/whisper.js';
import { noteHeard, takeThoughts, saveHeard, loadHeard } from './world/heard.js';
import { update as updateParticles, draw as drawParticles, footstepDust, ashPuff, pickupSparkle, fireEmber } from './render/particles.js';
import { stepPuddles, drawPuddles, wetKind, usedWet } from './render/puddles.js';
import { addFootprint, drawFootprints, drawSmokeClouds, drawBloodMoon } from './render/atmosphere.js';
import { weather, update as updateWeather, weatherClock, drawAdditive as drawWeatherAdditive, drawOverlay as drawWeatherOverlay } from './render/weather.js';
import { init as initCursor, show as showCursor } from './ui/cursor.js';
import { update as updatePets, draw as drawPets } from './world/pets.js';
// Achievements removed entirely by design law #1 («глубина не геймифицируется»):
// no toasts, no counters, no ledger. The only permitted trace is the walk itself.
import { stepRavens, startleRavens, ravensOnGround, ravenDepth, drawRaven, drawRavenShadows, drawRavensAir, ravenNews, ravenHush } from './world/ravens.js';
import { stepEyes, eyesShut } from './world/eyes.js';
import { stepCats, catsInView, catDepth, drawCat, drawCatEyes, catPurr, getSightings, loadSightings, isUnlocked as catUnlocked, setUnlocked as setCatUnlocked } from './world/silentCat.js';
import { incrementSession, getShiftConfig, maybeShowBlankScreen, markReturned, addOffering } from './core/sessionMemory.js';
import { useTexts } from './world/useActions.js';
import { update as updateBrainrot, draw as drawBrainrot, isFrozen, enterLoop as enterBrainrotLoop, inLoop as inBrainrotLoop, setClearings, dampBrainrot, getLevel as brainrotLevel, calmOf, feedK } from './world/brainrot.js';
import { draw as drawFeedPanels } from './render/feedPanels.js';
import { pullVector } from './world/feedPull.js';
import { placeOf } from './world/placeStamp.js';
import { noteAttention, stepAttention, forget as forgetAttention, saveAttention, loadAttention } from './world/attention.js';
// клетка «кольцо:сторона» для плана местности; в городке, огне и за краем — нет
function walkedKey(loc) { const p = placeOf(loc); return p && p.ring >= 1 && p.ring <= EPOCHS.length ? EPOCHS[p.ring - 1].id + ':' + p.side : null; }
import { trigger as triggerEnding, isActive as isEndingActive, draw as drawEnding } from './world/ending.js';
import { update as updateMonsters, draw as drawMonsters } from './world/monsters.js';
import { update as updatePotemkin, revealOf, drawRevealed, setRelook, setRevealFloor, gaze } from './world/potemkin.js';
import { fadeOf as opisFade, thinOf, stepOpis, opisLines, saveOpis, loadOpis, opisResolve, opisRename, opisState } from './world/opis.js';
import { drawQuiet, quietShade } from './render/quiet.js';
import { under, moss, MOSS, echoAt, UW, UH, thingsNow, DESCENTS, LOCKED, thingById, accessOf, underMove, pathTo, surfaceUnder, underLights, UNDER_AMBIENT, wallSpot, FLEET_TEXT, JOURNAL_TEXT, FROST_FOREIGN, coldAt, ROOMS } from './world/underside.js';
import { stepMossway } from './world/mossway.js';
import { crankTownWell, giveTownWell, stepTownWell, stirTownWell, wellAccess, saveTownWell, loadTownWell } from './world/townWell.js';
import { drawUnderWorld, drawUnderThing, drawUnderFx, stepUnderLife, resetUnderLife, inhaleDust } from './render/underside.js';
import { UNDER_INSC } from './content/underside.js';
import { startNet, stepNet, netVote, mute, net, lookingNear, SIGHT, notesIn, netLeaveStand, netStandFall } from './net/net.js';
import { othersToDraw, otherLights, drawNotes, drawStands, drawVoices, noteAt, otherAt } from './render/net.js';
import { nameOf, byName, isNamed, saveNames, loadNames, BLANK } from './world/names.js';
import { stepStands, onStandFall, standBack, standClearings, dentAhead, setStandNet, saveStands, loadStands } from './world/stands.js';
import { initNetUI, refreshNetUI, open as openNetInput, noteMenu, otherMenu, VOTE_ERR } from './ui/netui.js';
import { house, buildHouse, houseMove, houseRoute, houseThings, houseLights, AMBIENT as HOUSE_AMBIENT, HW, HH, WAKE, ENTRY, DOOR, FRONT, doorOutside, wakeHouse, dustStep, forgetDust, saveDust, loadDust } from './world/house.js';
import { drawHouseWorld } from './render/house.js';
import { wakefx, wakePass } from './render/wakefx.js';
import { lie, startLie, startOut, stepLie, wantOut, stopLie, drawLying, isLying, sitOf, standOf } from './world/pithosLie.js';
import { climb, startClimb, stepClimb, stopClimb, drawClimb, climbDepth } from './world/climbOut.js';
import { drawMossDream } from './render/mindfx.js';
import { stepDispatch, skipLine, noteTalkedOut, noteBrake, noteLie, isPlaying as dispatchPlaying, saveDispatch, loadDispatch } from './world/dispatch.js';
import { stepThread, drawThreadNote, saveThread, loadThread, noteReadThrough, incomingNotes, thread as threadState, STAY as THREAD_STAY } from './world/thread.js';
import { stepFolk, saveFolk, loadFolk } from './world/folk.js';
import { FIRE as JFIRE, fireBlocked, stepJesterFire, deal as jfDeal, move as jfMove, yieldCard as jfYield, ask as jfAsk, drawGateFire, capOff as jfCapOff, saveJesterFire, loadJesterFire } from './world/jesterFire.js';
import { setCapOff } from './sprites/npcs/jester.js';
import { stepEdgeJester, resetEdgeJester, edgeJesterAlpha, edgeJesterAt, drawEdgeJesterLine } from './world/edgeJester.js';
import { barrierBlocked, barrierHint, drawBarriers, saveBarrier, loadBarrier, setBarrierOpen } from './world/edgeBarrier.js';
import { stepResidents, censusAt, drawCensus, saveResidents, loadResidents } from './world/folkResidents.js';
import { initDispatchStrip, dispatchEvent, stepDispatchStrip } from './ui/dispatchStrip.js';
import { SCENES } from './content/dispatch_scenes.js';

// ═══ INIT ═══
const mainCanvas = document.getElementById('game');
layers.init(mainCanvas);
installPen(layers.ctx('world')); installPen(layers.ctx('bg'));   // перо: толщина штриха — по нажиму суток
layers.wakePass = (ctx, main) => wakePass(ctx, main, scaler.scale);   // пробуждение в мире цифры
layers.doorPass = (ctx, main) => cutPass(ctx, main, scaler.scale);    // склейка по двери дома: без чёрной шторки
input.init(mainCanvas);
attachContent(looks, dialogues);
buildHouse(locations);                         // дом пробуждения — в центре старого города (квартал); дороги и фундаменты его обходят
prepareArchGround(archEnsembles, locations);   // земля под постройками эпох
// артерии — дороги, река, дуги, линия неба — в обход построек, дворов, табличек и утвари
const grounded = locations.filter(l => !l.overTrail);   // растяжка над тропой (world/clauses.js) — под ней проходят, тропа не обходит
buildArteries([
  ...grounded.map(l => ({ x0: l.x - 4, y0: l.y - 12, x1: l.x + l.w + 4, y1: l.y + l.h + 6 })),
  ...archGroundRects(),
  ...archProps.map(p => ({ x0: p.x - p.w / 2 - 2, y0: p.gy - 8, x1: p.x + p.w / 2 + 2, y1: p.gy + 3 })),
  ...aftermathRects(),                           // молчащие вещи слоя «после четырёх»: стоят у обочины, дорога их обходит
  ...basinCores(),                               // Тёплое озеро: дороги — в обход воды (world/lake.js)
], [...grounded, ...archProps.filter(p => p.name && !p.wet).map(p => ({ x: p.x - p.w / 2, y: p.gy - p.h, w: p.w, h: p.h }))]
  .map(l => ({ x0: l.x + 1, x1: l.x + l.w - 1, y: l.y + l.h })));   // подножия у тропы: дорога их обходит (плавучее — не подножие)
// линия голода — у дороги равнины: её угол выбирает сама дорога, вещи встают у обочины, когда она уже легла
buildAftermathLate(locations, (arteryLines.find(l => l.id === 'road:plain') || { pts: [] }).pts, onArtery, [...archGroundRects(), ...archProps.map(p => ({ x0: p.x - p.w / 2 - 2, y0: p.gy - p.h, x1: p.x + p.w / 2 + 2, y1: p.gy + 3 }))]);
buildTown();                                   // городок по канону: высохшее русло через посёлок, мост над ним
setReliefCarve((x, y) => riverCarve(x, y) + landCarve(x, y));   // река промыла себе долину; горы, каньоны и чаша пруда (world/landforms.js)
// в глубокую воду озера не войти — только лодкой; наружу через огонь края — только у костра Шута, когда огонь лёг
setTerrainBlock((x, y) => deepAt(x, y) || fireBlocked(x, y, t) || barrierBlocked(x, y));
setCapOff(jfCapOff);                            // ночью у огня W греет колпак — на голове его нет
setReliefFlats(archGroundRects());             // под дворами и водой земля выровнена
buildArteryProps();                            // поднятое: акведуки, аркады, ЛЭП, эстакада, мосты
planEnsembles();                               // следы ансамбля у доминанты (парк у башни): место — до пашен и ткани поля
buildFields(archGroundRects(), [...ensembleRects(), ...aftermathKeep()]);   // поля у дворов и вдоль дорог — бороздами в землю; в парке и на местах линии голода не пашут
buildLandmarks(); buildLandmarkProps();        // приметы: у реки, на вершинах, где дуга примыкает к дороге
buildFlora([...landmarkBoxes(), ...aftermathRects(), ...locations.map(l => ({ x0: l.x - 10, y0: l.y - 8, x1: l.x + l.w + 10, y1: l.y + l.h + 10 }))],
  landmarks.filter(l => l.kind === 'oasis'));   // рощи, аллеи, камыш, пальмы оазисов; у мест — поляны
fireSitesAvoid((x, y) => onArtery(x, y, 18));  // дорога проходит огонь насквозь
buildEnsembles(archProps); buildEnsembleProps();   // парк по оси башни: дорогу, утварь двора и деревья не трогает (world/ensembles.js)
// ткань застройки не ложится на локации (с запасом над крышей), дворы и парк
setTissueBlockers([
  ...locations.map(l => ({ x0: l.x - 4, y0: l.y - 20, x1: l.x + l.w + 4, y1: l.y + l.h + 6 })),
  ...archGroundRects(),
  ...ensembleRects(),
  ...aftermathRects(),
]);
buildAftermathProps();                         // вещи слоя «после четырёх» в земле: молчащие — в кадр, говорящим — рисунок места
buildTissue(archProps.filter(p => p.name));    // утварь эпох в поле: не повторяет соседей и ближние дворы
buildFinds(); buildFindProps();                // находки: редкие вещи поля, у каждой причина места (world/finds.js)
// наполнение вещей слоя «после четырёх» (не сборка мира — стенд её не повторяет)
const MUTE_ATTEND = aftermathAttend();         // у молчащей вещи тоже можно постоять: она узнаёт вернувшегося (world/attention.js)
setWhisperSource('am_phone', phoneWhisper);    // будка шепчет и сказанное в трубку (world/aftermath.js)
initBunting(locations);                        // флаги Шута: гирлянда от фонаря к шесту
initMoonThread(locations);                     // нить Лунного: от его руки по песку к палатке Старца
initUI();
// канал «странник — терминал» (world/dispatch.js): строка внизу; щелчок по ней или Enter — дальше
initDispatchStrip(() => dispatchEvent(skipLine(), announce));
window.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !dispatchPlaying() || !state.is('game') || e.repeat) return;
  e.preventDefault(); e.stopPropagation();                         // Enter — дальше по строке, не «осмотреть»
  dispatchEvent(skipLine(), announce);
}, true);
// барьеры края открывает дочитанный разговор у костра городка. Событие несёт фигуру ('jester' — и у костра городка, и у огня
// края), место — вторым доводом: прежде здесь сравнивалась фигура с местом ('jester_home'), и барьеры не открывались никогда
events.on('dialogue.done', (npc, loc) => { noteTalkedOut(npc); noteReadThrough(npc); if (loc && loc.id === 'jester_home') setBarrierOpen(true); });   // дочитал Шута — барьеры края открываются; машинист попросит доложить; свои реплики (world/thread.js)
initMetaFx();
initTerminal();
initShop();
initWorldMap({ getVisited: () => flags.visited, getLocked: () => !canLeaveSettlement(), getWalked: () => flags.walked });
// строки под ногами о местах — только виденным (world/idle.js PLACE): место — осмотрено, кот — встречен, записка — найдена
setIdleSeen(id => id === 'cat' ? getSightings().length > 0 : id.startsWith('lore:') ? getCollectedIds().includes(id.slice(5)) : flags.visited.has(id));

initCursor();
initAudio();
// настройки быта (форма 0): громкость мира, экономный кадр
import { onPrefs, soundLevel, economyFrame } from './core/prefs.js';
import { setVolume as setSfxVolume } from './audio/audio.js';
import { initTitle } from './ui/title.js';
function applyByt() {
  setSfxVolume(soundLevel());
  if (window.ArdetAudio && window.ArdetAudio.setVolume) window.ArdetAudio.setVolume(soundLevel());
  plate.economy = economyFrame();
}
applyByt();
onPrefs(applyByt);
initEditor();
initNetUI(showLore);                           // сеть странников: кнопки «записка», «сказать» (weave/NET.md)

// Painted assets (portraits + entry/ending scenes) — fire-and-forget
// preload; UI code asks for them when it needs them and falls back to
// empty frames if they're not on disk yet. Картину заглавной ставит
// ui/title.js — фоном #entry её больше не кладём (выходил двойник за оттиском).
import { preloadAll } from './assets/loader.js';
preloadAll();

// ═══ GAME OBJECTS (must be before loadGame!) ═══
const player = {
  x: CORE.x, y: CORE.y, tx: CORE.x, ty: CORE.y,
  dir: 1, moving: false, walkFrame: 0,
  still: true,           // не ведут ни клавиши, ни палец, ни автоход (снос лентой — не ходьба)
  vx: 0, vy: 0,          // скорость: догоняет желаемую с инерцией поверхности
  auto: false,           // идёт сам к точке клика (tx, ty)
};
setPlayer(player);
const flags = {
  talkedTo: new Set(),
  visited: new Set(),
  collectedLore: new Set(),
  observersSeen: new Set(),
  walked: new Set(),       // клетки «кольцо:сторона», пройденные ногами — план местности (3А)
};

// Session memory
const sessionAge = incrementSession();
const shiftCfg = getShiftConfig();
maybeShowBlankScreen();
console.log(`[session] visit #${sessionAge} | desat ${(shiftCfg.desaturation * 100).toFixed(1)}%`);

// Load saved progress
try {
  if (localStorage.getItem('ardet_save')) localStorage.removeItem('ardet_save');
} catch (e) {} // хранилище может быть закрыто (Brave и т.п.)
const savedData = STREAM ? null : loadGame();   // стрим — чистый забег
if (savedData) {
  if (savedData.player) {
    // сохранение помнит свою меру колец (geo, поле off, ширины ws): в другой мере место переносится
    // по долям — та же доля кольца и своей стороны, городок от угла (world/disc.js fromSave)
    const p = fromSave(savedData.player.x, savedData.player.y, savedData);
    player.x = p.x; player.y = p.y;
    // то, что лежит на земле по своим точкам (свои стоянки за огнём, надписи Шута), — туда же
    if (!sameMeasure(savedData)) {
      const mv = q => (q && Number.isFinite(q.x) && Number.isFinite(q.y) ? { ...q, ...fromSave(q.x, q.y, savedData) } : q);
      if (Array.isArray(savedData.stands)) savedData.stands = savedData.stands.map(mv);
      if (Array.isArray(savedData.graffiti)) savedData.graffiti = savedData.graffiti.map(mv);
    }
  }
  if (savedData.talkedTo) savedData.talkedTo.forEach(n => flags.talkedTo.add(n));
  if (savedData.visited) savedData.visited.forEach(id => flags.visited.add(id));
  if (savedData.collectedLore) loadCollected(savedData.collectedLore);
  if (savedData.observersSeen) savedData.observersSeen.forEach(n => flags.observersSeen.add(n));
  if (savedData.graffiti) setGraffiti(savedData.graffiti);
  if (savedData.catSightings) loadSightings(savedData.catSightings);
  if (savedData.catUnlocked) setCatUnlocked(true);
  if (savedData.discoveredGates) loadDiscoveredGates(savedData.discoveredGates);
  if (savedData.under) under.load(savedData.under);
  if (savedData.well) loadTownWell(savedData.well);
  if (savedData.looks) loadRelook(savedData.looks);
  if (savedData.phone) loadPhone(savedData.phone);
  if (savedData.walked) savedData.walked.forEach(k => flags.walked.add(k));
  if (savedData.attn) loadAttention(savedData.attn, [...locations, ...MUTE_ATTEND]);
  if (savedData.dust) loadDust(savedData.dust);            // следы в пыли дома: пол помнит, где прошли
  if (savedData.wardrobe) loadWardrobe(savedData.wardrobe);
  if (savedData.clock != null) setWorldClock(savedData.clock);
  if (savedData.mail) loadMail(savedData.mail);              // окно «до востребования»: выдано ли, книга запросов   // сутки и час — с того места, где ушёл
  // «Последний пункт»: подписанное и карман; жребий полудня и погода — чтобы сказанное не солгало после перезагрузки
  if (savedData.clauses) loadClauses(savedData.clauses);
  if (savedData.noon) loadNoon(savedData.noon);
  if (savedData.weather) loadWeather(savedData.weather);
  if (savedData.opis) { loadOpis(savedData.opis); opisResolve(locations); }   // «В описи не значится»: строки от руки и заходы по кольцам
  if (savedData.stands) loadStands(savedData.stands);        // «Стоянка на двоих»: свои вмятины и цепочки за огнём
  loadNames(savedData.names, savedData.talkedTo);            // имена — по знакомству (world/names.js)
  loadStage(savedData.stage);                                // сцена Театра Теней: номер прихода, пулы (world/stage.js)
  loadThread(savedData.thread);                              // нить «куда дальше»: записки из следующего кольца, вторая встреча
  loadFolk(savedData.folk);                                  // народ мира: сказанное однажды (ночной у врат)
  loadJesterFire(savedData.jesterFire);                       // костёр Шута: отказ и проход на вечер, партии, «Не смей» — однажды
  if (savedData.barrier) loadBarrier(savedData.barrier);      // барьеры края: открыт ли выход в пустыню
  loadResidents(savedData.residents);                        // жители: фонарь, перепись по кольцам, табличка обиды, сад, келья
  loadDispatch(savedData.dispatch);                          // канал машиниста: сыгранные сцены «Ничего» и «Заочно»
  loadHeard(savedData.heard);                                // что странник носит при себе — мысли на сцене (world/heard.js)
  // сохранение до имён по знакомству: в строках описи от руки — имя, которого ещё не слышал
  if (!savedData.names) opisRename((id, name) => { const l = locations.find(q => q.id === id); return l && name === l.name ? nameOf(l) || name : name; });
}
// одет в то, в чём ушёл (world/garments.js); ?cut= в адресе — на пробу, сохранённое не трогает
if (!CUT_PINNED) player.cut = wardrobe.worn;
// без пропуска Шута — только в городке: старое сохранение (до замка) или тестовый адрес
// без дома (?nohouse, ?under) не начинают странствие за изгородью (сверка обходов, 24.10)
if (!canLeaveSettlement() && !isInSettlement(player.x, player.y)) {
  player.x = player.tx = CORE.x; player.y = player.ty = CORE.y;
}
// старые сохранения: клетки, где что-то осмотрено, — тоже пройдены
for (const loc of locations) if (flags.visited.has(loc.id)) { const k = walkedKey(loc); if (k) flags.walked.add(k); }

// первое пробуждение странника было — дальше короткие (wakeFx)
let wokeOnce = !!(savedData && savedData.woke);
function saveData() {
  return {
  // из-под земли сохраняемся там, где спустился: заново спуститься — два шага
  player: house.active ? doorOutside() : stage.active ? { x: STAGE_DOOR.x, y: STAGE_DOOR.y } : under.active && under.ret ? { x: under.ret.x, y: under.ret.y } : climb.on ? { x: climb.end.x, y: climb.end.y } : lie.on && lie.loc ? standOf(lie.loc) : boat.ride && PIERS[boat.ride.from] ? { ...PIERS[boat.ride.from].stand } : { x: player.x, y: player.y }, off: OFF, geo: GEO, ws: RING_WS,
  talkedTo: Array.from(flags.talkedTo),
  clock: worldClock(t),
  mail: saveMail(),
  clauses: saveClauses(),
  noon: saveNoon(),
  weather: saveWeather(),
  opis: saveOpis(),
  stands: saveStands(),
  names: saveNames(),
  stage: saveStage(),
  dispatch: saveDispatch(),
  thread: saveThread(),
  folk: saveFolk(),
  jesterFire: saveJesterFire(),
  barrier: saveBarrier(),
  residents: saveResidents(),
  heard: saveHeard(),
  visited: Array.from(flags.visited),
  walked: Array.from(flags.walked),
  attn: saveAttention(),
  dust: saveDust(),
  observersSeen: Array.from(flags.observersSeen),
  collectedLore: getCollectedIds(),
  graffiti: getGraffiti(),
  catSightings: getSightings(),
  catUnlocked: catUnlocked(),
  discoveredGates: getDiscoveredGates(),
  under: under.save(),
  well: saveTownWell(),
  woke: wokeOnce,
  looks: saveRelook(),
  phone: savePhone(),
  wardrobe: saveWardrobe(),
  };
}
if (!STREAM) startAutoSave(saveData);
// вкладку убрали — сохраниться сейчас: на телефоне выгруженная вкладка pagehide не получает,
// а сказанное (жребий на завтра, срок дождя) не должно откатиться к прошлому автосохранению
if (!STREAM && typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveGame(saveData()); });
// сразу, не дожидаясь полуминуты (переоделся — и закрыл вкладку)
function saveNow() { if (!STREAM) saveGame(saveData()); }
setPosOverride(() => (house.active ? doorOutside() : stage.active ? { x: STAGE_DOOR.x, y: STAGE_DOOR.y } : under.active ? under.ret : null));   // карта мира: странник там, где спустился (или у дома)
Object.assign(menuInscriptions, UNDER_INSC);

initStream({ locations, getVisited: () => flags.visited, getFrames: () => _t, getPerf: () => (PERF ? perfLine() : '') });

// Замок городка объясняет себя голосом мира — не чаще раза в полминуты
let lockHintAt = -99999;
function lockHint() {
  if (_t - lockHintAt < 1800) return;
  lockHintAt = _t;
  showLore(`Табличка на столбе: «Выход из городка — по пропуску. Пропуска выдаёт ${isNamed('jester') ? 'W' : BLANK}. У костра».`);   // имя — по знакомству
}

// Check if player can leave settlement
function canLeaveSettlement() {
  return flags.talkedTo.has('jester');
}

const FIRE = locations.find(l => l.id === 'campfire');   // искры над костром (stepWorld)
// сцена Театра Теней: прочитавший «СЦЕНУ» садится на сцену — в декорации (world/stage.js, render/stage.js)
{ const th = locations.find(l => l.id === 'theater'); if (th) { placeStage(th); th.sitNow = stageAlt; } }   // своя строка меню: второе действие у театра — пелерина из гардероба

// ═══ LIGHTING SETUP from locations ═══
lighting.clear();
// Player lantern — follows player
lighting.add({ x: CORE.x, y: CORE.y, r: 55, color: [255, 180, 80], flicker: 0.1 });
// ночное зрение (ROADMAP Г2): вокруг странника — мягкий ореол цвета кости, без середины; растёт с темнотой
lighting.add({ x: CORE.x, y: CORE.y, r: 150, color: [217, 207, 184], flicker: 0, soft: true, intensity: 0 });
// Location lights
for (const loc of locations) {
  if (!loc.light || loc.quiet) continue;                 // глубина II — без своего света
  lighting.add(lightOf(loc));
}
// луч из окна №3: свет свечи ложится на землю перед фасадом канцелярии, переплёт режет его тенями,
// пылинки поднимаются в луче (ART_BIBLE §09; render/beams.js). Тот же свет, что и окно: нового тёплого пятна не прибавляет
{
  const o = locations.find(l => l.id === 'office');
  if (o && o.light && o.light.beam) addBeam(officeBeam(o));
}

// Огни доминант колец — видны из соседнего кольца
for (const loc of locations) {
  const L = loc.archLight;
  if (!L || loc.quiet) continue;
  lighting.add({
    x: loc.archX + (L.dx || 0), y: loc.archGy + (L.dy || 0),
    r: L.r || 70, color: L.color || [226, 138, 58],
    flicker: L.flicker ?? 0.12, bloom: true,
  });
}

// Свет окон: где в постройке или утвари нарисована свеча — там и светит
for (const L of archWindowLights(locations, archProps)) lighting.add(L);
// костры кольца огня
for (const L of fireLights()) lighting.add(L);

// ═══ ДОМ ПРОБУЖДЕНИЯ (world/house.js) ═══
// Канон: «здесь всегда просыпаются». Каждый вход в мир — в доме, на краю своей
// кровати; упал за краем — тоже сюда. ?nohouse и ?under — проверка руками: с места.
const NO_HOUSE = /[?&](?:nohouse|under|pond|lake|at)\b/.test(location.search);
let houseKeep = null;                                // свет мира, пока в доме
function intoHouse(fx, fy, wake) {
  if (wake) house.wake(); else house.enter();
  logSeated = false; standStage();
  stumble.cancel();                                  // оступился на пороге — в доме уже стоишь
  if (!houseKeep) houseKeep = lighting.sources;
  player.x = fx - 6; player.y = fy - 23; player.tx = player.x; player.ty = player.y;
  player.path = null; player.walkTo = null; player.auto = false; player.moving = false; player.vx = 0; player.vy = 0;
  player.sit = wake ? 1 : 0; player.visor = false;
  clearWhisper();                                    // шёпот улицы остался на улице
  muteRedNoon(true);
  lighting.sources = houseLights(player.x + 7, player.y + 10, skyAt(phaseAt(t)));
}
// ЛОДКА (world/boat.js): сесть у мостков — плывёт сама (alt — ко второй стороне); причалила —
// странник на мостках той стороны
const boatTold = new Set();
function rideBoat(loc, alt = false) {
  const to = alt ? loc.altTo : loc.boatTo;
  if (!loc.pier || !to || !PIERS[to] || riding()) return;
  logSeated = false; player.path = null; player.walkTo = null; player.auto = false; stopHero();
  startRide(loc.pier, to);
}
const BOAT_LINES = {
  isle: 'Вода тёплая. Лодку несёт от сброса — грести почти не надо.',
  west: 'Три минуты воды. Завода отсюда не видно — только пар над ручьём.',
  east: 'Три минуты воды. Берег тот же, только с другой стороны.',
};
function landBoat() {
  const R = boat.last, P = R && PIERS[R.to];
  if (!P) return;
  player.x = P.stand.x; player.y = P.stand.y; player.tx = player.x; player.ty = player.y; player.face = 'S';
  const key = R.from !== 'isle' && R.to !== 'isle' ? R.to : R.to === 'isle' ? 'isle' : null;
  if (key && !boatTold.has(key)) { boatTold.add(key); showLore(BOAT_LINES[key]); }
}
// ЛЕЧЬ В ПИФОС (world/pithosLie.js): лёг — меню лежащего: «УСНУТЬ» или «ВЫЛЕЗТИ»; осмотреться —
// тот же текст, что прежде показывало «ЛЕЧЬ». Отменил — лежит; щелчок или E/F — меню снова
let pithosIn = null, pithosMenuWait = false;
function openPithosMenu() {
  if (!lie.loc) return;
  if (!pithosIn || pithosIn.of !== lie.loc) {
    const p = lie.loc, tx = useTexts.pithos_lie;
    pithosIn = { id: 'pithos_in', of: p, name: p.name, x: p.x, y: p.y, w: p.w, h: p.h, zone: p.zone,
      look: tx ? tx.text : '', useAction: 'pithos_sleep', useLabel: '<i>☾</i>УСНУТЬ',
      altNow: () => (lie.on && lie.phase === 'in' ? { key: 'pithos_out', label: '<i>⇡</i>ВЫЛЕЗТИ' } : null) };
    menuInscriptions.pithos_in = 'дно мягкое';
  }
  showMenu(pithosIn);
}
function sleepInPithos() {
  const p = lie.loc;
  if (!p) return;
  const s = standOf(p);
  stopLie();
  player.x = s.x; player.y = s.y; player.tx = s.x; player.ty = s.y; player.sit = 0;   // вернётся — у зева
  goUnder(DESCENTS.pithos_lie);
}
// бревно у костра (world/locations.js firelog): фигура садится на середину бревна; любой перенос — встал
let logSeated = false;
function sitOnLog(loc) {
  player.x = loc.x + loc.w / 2 - 6; player.y = loc.y + loc.h - 23; player.tx = player.x; player.ty = player.y;
  player.path = null; player.walkTo = null; player.auto = false; player.moving = false; player.vx = 0; player.vy = 0;
  logSeated = true;
}
// сцена Театра Теней (world/stage.js, render/stage.js): «СЕСТЬ» — шторка, и странник сидит на трещине
// посреди сцены, в своей декорации; ← →, шаг пальцем или щелчок по нему — шторка, и он у порога театра;
// ↑ ↓ (тап над и под фигурой) — повернуться к залу и обратно
let stageKeep = null;                                // свет мира, пока на сцене
let stageQuiet = 0;                                  // сколько сидит: на 30 с — дальний звук, как везде
let stageArmed = false;                              // отпустил ли шаг с тех пор, как сел
function intoStage() {
  if (state.is('menu')) hideMenu(); else if (state.is('look')) closeLook();   // меню городка за шторкой не остаётся
  logSeated = false; stageQuiet = 0; stageArmed = false;
  stumble.cancel();
  if (!stageKeep) stageKeep = lighting.sources;
  player.x = SEAT_D.x - 6; player.y = SEAT_D.y - 23; player.tx = player.x; player.ty = player.y;
  player.path = null; player.walkTo = null; player.auto = false; player.moving = false; player.vx = 0; player.vy = 0;
  player.sit = 1; player.visor = false; player.face = 'S'; player.sitBack = false;
  clearWhisper();                                    // шёпот улицы остался на улице
  stage.dust = dayIndex(t); forgetTag('theater', 'stage');   // пыль у трещины стёрта — до утра мира (повторный осмотр)
  stageEar = -1; stageShut = 0; lookClick = null;
  if (enterStage()) {                                // новый приход: что он сыграет, решено при посадке
    const m = stage.n <= 1 ? 2 : 1, today = dayIndex(t);
    const boards = takeBackdrops(m).map(id => { const l = locationById[id], st = l ? opisState(l, today) : null; return { id, solid: !!(st && st.mine) }; });
    stage.ev = planVisit(stage.n, takeThoughts(m), boards);
  }
}
function outOfStage() {
  exitStage();
  if (stageKeep) lighting.sources = stageKeep;
  stageKeep = null;
  player.sit = 0; player.path = null; player.walkTo = null; player.sitBack = false;
  stageEar = -1; stageShut = 0; lookClick = null;       // точка щелчка — в координатах декорации, в городке не годится
}
// на сцене: сколько шагов глаза закрыты, и где идёт зал на слух (−1 — не идёт)
let stageShut = 0, stageEar = -1;
// куда смотрит сидящий (у бревна, за кольцом, на сцене — weave/SCENE_STAGE §2.6, §6 вопрос 9):
// живая мышь — на курсор; иначе на сцене — куда щёлкнули недавно, без щелчка — на последнее, что
// появилось. Угольки только смещаются на точку: ничего не открывают и ничего не считают
let lookClick = null;
function lookTarget() {
  if (!(logSeated || beyond.seated || stage.seated || (house.active && (player.sit || 0) > 0.5))) return null;   // и на краю кровати
  if (Date.now() - (input.lastMouseT || 0) < 4000) return input.screenToWorld(input.mouseX, input.mouseY, camera);
  if (lookClick && t - lookClick.t < 600) return lookClick;
  return stage.active ? lastAppeared() : null;
}
function sitAtStage() { if (stage.active || teleportFade.dir) return; teleportWithFade(SEAT_D.x - 6, SEAT_D.y - 23, intoStage); }   // уже идёт шторка — второй «СЕСТЬ» не в счёт
function leaveStage() { if (stage.active && !teleportFade.dir) teleportWithFade(STAGE_DOOR.x, STAGE_DOOR.y, outOfStage); }
// кадр подбирается у вещи (world/stillFrame.js): вещь под рукой — место наверху, не записка
const NO_STILL = typeof location !== 'undefined' && /[?&]noframe\b/.test(location.search);   // для сравнения: кадр у вещи не подбирается
function stillPick() { const h = thingAtHand(); return h && h.kind === 'surface' ? h.th : null; }
// «Сел — кадр встал»: куда встаёт кадр сидящему; null — камера следит
function seatFrame() {
  const px = player.x + 6, py = player.y + 10, vh = scaler.vh;
  if (logSeated) {                                                              // у огня: огонь и сидящий, фигура ниже середины
    if (fireLoc === undefined) fireLoc = locations.find(l => l.id === 'campfire') || null;
    const fx = fireLoc ? fireLoc.x + fireLoc.w / 2 : px, near = fireLoc && Math.hypot(fx - px, fireLoc.y + fireLoc.h - py) < 160;
    return { x: near ? (px + fx) / 2 : px, y: py - vh * 0.15 };
  }
  if (beyond.seated) return { x: px, y: py - vh * 0.2 };                       // за кольцом: внизу фигура, сверху край
  return null;
}
function outOfHouse() {
  house.leave();                                     // вышел — обулся
  if (houseKeep) lighting.sources = houseKeep;
  houseKeep = null;
  muteRedNoon(false);
  player.sit = 0; player.path = null; player.walkTo = null;
}
// ── дверь дома: склейка по двери вместо чёрной шторки (render/doorCut.js; разбор KRZ) ──
// Дверь остаётся на своей точке экрана: снаружи это дверь фасада, внутри — дверь сеней. Перо переписывает
// кадр от неё. Войдя, комната за секунду съезжает на середину кадра; выйдя, кадр так же плавно находит
// странника. «Меньше движения» и ?nocut — прежняя шторка.
const NO_CUT = /[?&]nocut\b/.test(location.search);
const houseShift = { x: 0, y: 0, t: 0, n: 54 };      // сдвиг комнаты после склейки: сходит на нет за n шагов
function doorOnScreen() {
  if (house.active) return { x: (DOOR.x0 + DOOR.x1) / 2 - camera.ix, y: (FRONT.y0 + FRONT.y1) / 2 - camera.iy };
  const h = wakeHouse();
  return { x: h.x + h.w / 2 - camera.ix, y: h.y + h.h - 7 - camera.iy };
}
// кадр дома без сдвига: меньше кадра — посередине, иначе — за странником в пределах карты
function houseCam(vw, vh, cx, cy) {
  return { x: HW <= vw ? (HW - vw) / 2 : Math.max(0, Math.min(cx, HW - vw)), y: HH <= vh ? (HH - vh) / 2 : Math.max(0, Math.min(cy, HH - vh)) };
}
function liftHero() { logSeated = false; standStage(); if (lie.on) stopLie(); if (climb.on) stopClimb(); boat.ride = null; }
function enterHouse() {
  if (doorCut.on) return;
  const fade = () => teleportWithFade(ENTRY.x - 6, ENTRY.y - 23, () => intoHouse(ENTRY.x, ENTRY.y, false));
  if (NO_CUT || reducedMotion() || teleportFade.dir) { fade(); return; }   // шторка уже идёт (подход к двери) — ею и закончится
  const p = doorOnScreen();
  const ok = startCut('in', p.x, p.y, () => {
    liftHero();
    intoHouse(ENTRY.x, ENTRY.y, false);
    const vw = scaler.vw, vh = scaler.vh, c = houseCam(vw, vh, player.x + 6 - vw / 2, player.y + 10 - vh / 2);
    houseShift.x = (DOOR.x0 + DOOR.x1) / 2 - doorCut.px - c.x; houseShift.y = (FRONT.y0 + FRONT.y1) / 2 - doorCut.py - c.y; houseShift.t = 0;
    camera.x = c.x + houseShift.x; camera.y = c.y + houseShift.y; camera.targetX = camera.x; camera.targetY = camera.y;
  });
  if (!ok) fade();
}
function leaveHouse() {
  if (doorCut.on) return;
  const d = doorOutside();
  if (NO_CUT || reducedMotion() || teleportFade.dir) { teleportWithFade(d.x, d.y, outOfHouse); return; }
  const p = doorOnScreen();
  const ok = startCut('out', p.x, p.y, () => {
    liftHero();
    player.x = d.x; player.y = d.y; player.tx = d.x; player.ty = d.y;
    player.moving = false; player.auto = false; player.vx = 0; player.vy = 0;
    outOfHouse();
    const h = wakeHouse();
    camera.x = h.x + h.w / 2 - doorCut.px; camera.y = h.y + h.h - 7 - doorCut.py;
    camera.clampToWorld(MW, MH);
    camera.targetX = camera.x; camera.targetY = camera.y;
    camera.held = null; camera.ease = 90;            // кадр находит странника плавно, как после сиденья
  });
  if (!ok) teleportWithFade(d.x, d.y, outOfHouse);
}
// клик в доме: к вещи — до места у неё, из комнаты в сени — через проём
function walkHouse(gx, gy, at = null) {
  const th = at || findLocationAt(gx, gy, houseThings(!skyAt(phaseAt(t)).sun), 4);
  const path = th ? houseRoute(player.x + 6, player.y + 23, th.at[0], th.at[1]) : houseRoute(player.x + 6, player.y + 23, gx, gy);
  if (!path.length) return;
  const w = path.shift();
  player.path = path;
  player.tx = w.x - 6; player.ty = w.y - 23;
  player.moving = true; player.auto = true;
  player.walkTo = th || null;
}
if (!NO_HOUSE) intoHouse(WAKE.x, WAKE.y, true);

// ═══ TIME ═══
import { t } from './core/time.js';
// Сутки — по канону v3.3 (world/sky.js): день 42% → сумерки 13% → ночь 37% →
// рассвет 8%, 12 минут, начало на 0.30 — «день клонится к вечеру».

// ═══ ТЕНИ ═══
// кто отбрасывает: локации (кроме плоского), утварь эпох, странник. Маска —
// один раз из рисунка вещи (render/shadows.js); здесь — как её нарисовать.
const FLAT = new Set(['riverbed', 'crater', 'lake', 'pit', 'basement', 'nocturnal', 'billboard', 'trap_puddle', 'lake_pier_east', 'lake_pier_west', 'lake_pier_isle', 'lake_spring']);
// лежат в земле — рисуются под всем, что стоит (иначе песок равнины Лунного
// ложится поверх самого Лунного: его место ниже по глубине, чем край равнины)
const GROUND = new Set(['riverbed', 'crater', 'lake', 'pit', 'nocturnal', 'billboard', 'trap_puddle', 'lake_pier_east', 'lake_pier_west', 'lake_pier_isle', 'lake_spring']);
// сидят внутри другого места — рисуются сразу после него (Старец — в палатке;
// кот на стопке книг — ещё позже: сидящий на вещи берёт её глубину +0,5, world/silentCat.js)
const INSIDE = { elder_home: 'tent' }, insideHost = new Map();
function depthOf(loc) {
  if (GROUND.has(loc.id)) return loc.y - 1e6;
  const hid = INSIDE[loc.id];
  if (hid) {
    let h = insideHost.get(hid);
    if (!h) { h = locations.find(l => l.id === hid); insideHost.set(hid, h); }
    if (h) return Math.max(loc.y + loc.h, h.y + h.h + 0.25);
  }
  return loc.y + loc.h;
}
const LIGHTS = new Set(['campfire', 'sol_home']);   // сами светят — тени не отбрасывают (Sol горит с основания)
const casterOf = new Map();
let maskPass = false;   // маска тени постройки: только неподвижное — живой слой и жизнь (дым, птицы, сияние) меняют позу, в маске застыли бы
function locCaster(loc) {
  let c = casterOf.get(loc);
  if (!c) {
    c = { key: loc, ox: 0, oy: 0,
      build: () => maskFrom(g => {
        setCtx(g); maskPass = true;
        try { drawLocation(g, loc); } finally { maskPass = false; }
        if (loc.npc && npcDrawFn[loc.npc] && loc.npc !== 'dumpster') npcDrawFn[loc.npc](loc.x, loc.y);   // дым-демон тени не кладёт
        setCtx(layers.ctx('world'));
      }, loc.x - 30, loc.y - 70, loc.w + 60, loc.y + loc.h) };
    casterOf.set(loc, c);
  }
  return c;
}
function propCaster(p) {
  let c = casterOf.get(p);
  if (!c) {
    c = { key: p, ox: 0, oy: 0, build: () => maskFrom(g => { setCtx(g); (p.shadowDraw || p.draw)(g); setCtx(layers.ctx('world')); },
      Math.floor(p.x - p.w / 2 - 8), Math.floor(p.gy - p.h - 24), Math.ceil(p.w + 16), p.gy) };
    casterOf.set(p, c);
  }
  return c;
}
// тень героя — по надетому крою (sprites/wardrobe.js): маска своя у каждого кроя, стоя и сидя
const heroCasters = new Map();
function heroCaster(sit) {
  const cut = cutOf(player), k = cut + (sit ? ' сидя' : '');
  let c = heroCasters.get(k);
  if (!c) {
    c = { key: 'странник:' + k, ox: 0, oy: 0, build: () => maskFrom(g => {
      setCtx(g); drawPlayer({ x: 0, y: 0, dir: 1, moving: false, vx: 0, vy: 0, cut, sit: sit ? 1 : 0 }); setCtx(layers.ctx('world'));
    }, sit ? -8 : -6, -10, sit ? 30 : 26, 23) };
    heroCasters.set(k, c);
  }
  return c;
}
const LOW = new Set(['reed', 'bush', 'stump', 'log', 'snag', 'deadreed']);   // низкое тени по солнцу не кладёт (трава и камни — тоже)
const FLATLM = new Set(['iceHole', 'boat', 'oasis']);   // приметы вровень с землёй
function shadowCasters(camX, camY, vw, vh) {
  const pad = 170, out = [];
  for (const loc of locations) {
    if (loc.x + loc.w < camX - pad || loc.x > camX + vw + pad || loc.y + loc.h < camY - 40 || loc.y - 80 > camY + vh + pad) continue;
    if (FLAT.has(loc.id) || LIGHTS.has(loc.id)) continue;
    out.push(locCaster(loc));
  }
  for (const p of archProps) {
    if (p.x + p.w < camX - pad || p.x - p.w > camX + vw + pad || p.gy < camY - 40 || p.gy - p.h > camY + vh + pad) continue;
    out.push(propCaster(p));
  }
  for (const p of arteryPropsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) if (!p.noShadow) out.push(propCaster(p));
  for (const tr of floraIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) if (!LOW.has(tr.sp)) out.push(treeCaster(tr, maskFrom));
  for (const p of landmarkPropsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad, t)) if (!FLATLM.has(p.kind)) out.push(propCaster(p));
  for (const T of tissueThingsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) out.push(thingCaster(T, maskFrom));   // ткань поля
  for (const T of findThingsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) if (!T.flat) out.push(thingCaster(T, maskFrom));   // находки; лежащее в земле тени не даёт
  for (const T of ensembleThingsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) if (!T.flat) out.push(thingCaster(T, maskFrom));   // следы ансамбля: то же
  for (const T of aftermathThingsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) if (!T.flat) out.push(thingCaster(T, maskFrom));  // молчащие вещи слоя «после четырёх»
  for (const T of townThingsIn(camX - pad, camY - 40, camX + vw + pad, camY + vh + pad)) out.push(thingCaster(T, maskFrom));     // квартал: стены, фонари
  for (const p of bridgePieces()) if (p.x + p.w > camX - pad && p.x - p.w < camX + vw + pad && p.gy > camY - 40 && p.gy - p.h < camY + vh + pad) out.push(propCaster(p));
  const hero = heroCaster((player.sit || 0) > 0.5);   // сел — и тень села
  hero.ox = player.fx ?? player.x; hero.oy = player.fy ?? player.y;   // тень — от той же точки, где фигура нарисована
  if (!clauseOn('pawn') && !isLying() && !climb.on) out.push(hero);   // тень в закладе у «Минервы» (world/clauses.js); в пифосе тени нет
  return out;
}
// тёплые огни в кадре (точки кадра) — для пера: огонь всегда сплошной
let warmSpots = [];
function warmIn(camX, camY, vw, vh) {
  const out = [];
  for (const L of lighting.sources) {
    const c = L.color || [255, 180, 80];
    if (c[0] < c[1] + 30 || !shines(L)) continue;   // не тёплый (экран терминала, луна) или днём не горит
    const x = L.x - camX, y = L.y - camY, r = Math.max(6, L.r * 0.5);
    if (x + r < 0 || x - r > vw || y + r < 0 || y - r > vh) continue;
    out.push({ x, y, r });
  }
  return out;
}
// светит ли в точке чужой свет (не уголь в груди — он источник номер ноль)
function litAt(x, y) {
  const S = lighting.sources;
  for (let i = 1; i < S.length; i++) {
    const L = S[i], R = L.r * 1.2;
    if (!shines(L) || L.soft) continue;                  // ночное зрение — не свет: шёпоты у него не просыпаются
    if (Math.abs(L.x - x) < R && Math.abs(L.y - y) < R && Math.hypot(L.x - x, L.y - y) < R) return true;
  }
  return false;
}
let fireLocS;
function fireShadow(sk, camX, camY, vw, vh) {
  if (fireLocS === undefined) fireLocS = locations.find(l => l.id === 'campfire') || null;
  if (!fireLocS) return null;
  const x = fireLocS.x + 18, y = fireLocS.y + 20, r = 120;
  if (x + r < camX || x - r > camX + vw || y + r < camY || y - r > camY + vh) return null;
  const sun = sk.sun ? Math.min(1, sk.sun.elev / 0.35) : 0;     // днём тени от огня съедает солнце
  // огонь дышит (канон Г-10): вспыхивает и опадает в такт своему свечению — та же
  // волна, что у света (render/lighting.js), — и клонится то вправо, то влево, как пламя
  const breath = Math.sin(t * 0.07 + (fireLocS.x + fireLocS.w / 2) * 0.1);
  const sway = Math.sin(t * 0.025 + 2.2) * 3;
  const k = (1 - sun) * (1 + 0.1 * breath);
  return { x: x + sway, y, r, a: 0.62 * k, wash: 0.24 * k, breath };
}

// свет для земли штрихом: откуда светит (угол на земле — против тени, по глубине
// вдвое), сила дня (низкое солнце — резче; у горизонта гаснет), сила луны, нажим пера.
// Красный полдень — час без теней: штрих теряет свет вместе с тенями
function groundLight() {
  const p = phaseAt(t), sk = skyAt(p), sh = shadowAt(p), fade = 1 - redNoon.k;
  let day = 0;
  if (sk.sun) { const e = sk.sun.elev, k = Math.min(1, e / 0.12); day = k * k * (3 - 2 * k) * (1.25 - 0.55 * e) * fade; }
  return { ang: Math.atan2(-sh.dy * 2, -sh.dx), day, night: sk.moon * fade, press: getPress() };
}

// NPC draw dispatch
const npcDrawFn = {
  jester: drawNPC_jester,
  sol: drawNPC_sol,
  elder: drawNPC_elder,
  nocturnal: drawNPC_nocturnal,
  dumpster: drawDumpsterDemon,
};

// ═══ RENDER ═══
function render() {
  // начало кадра и точка фигуры — одни на кадр (render/camera.js settle); под ?smooth шаг — точка экрана
  camera.unit = SMOOTH ? 1 / scaler.scale : 1;
  camera.settle(player.x, player.y); player.fx = camera.fx; player.fy = camera.fy;
  layers.sub = SMOOTH ? { x: camera.qx, y: camera.qy } : null;
  if (house.active) { renderHouse(); return; }
  if (stage.active) { renderStage(); return; }
  if (under.active) { renderUnder(); return; }
  const vw = scaler.vw, vh = scaler.vh;
  layers.clearAll();

  const bgCtx = layers.ctx('bg');
  const worldCtx = layers.ctx('world');
  const lightCtx = layers.ctx('light');
  const uiCtx = layers.ctx('ui');
  const postCtx = layers.ctx('post');

  // ── BG: земля штрихом по рельефу — весь диск и городок ──
  const shk = stumble.shake();             // телефон жужжит — кадр подрагивает
  const camX = camera.ix + shk.x;
  const camY = camera.iy + shk.y;
  drawEtchedGround(bgCtx, camX, camY, vw, vh, groundLight());
  // замок-погода: над городком, в полосе неба; буря и красный полдень его прячут
  if (!NO_CASTLE) drawCastle(bgCtx, { x: camX, y: camY }, vw, vh, castleSeen(weather.state !== 'clear' && !clauseOn('portik') ? weather.intensity : 0, redNoon.k));

  // ── BG: atmosphere ──
  ink.drawMoon(bgCtx, { x: camX, y: camY });
  drawSmokeClouds(bgCtx, { x: camX, y: camY });

  // темнота 0 днём … 1 глубокой ночью: ею живут огонёк странника, ночное зрение и луч из окна
  const dark = Math.max(0, Math.min(1, (0.82 - skyAt(phaseAt(t)).light) / 0.42));
  const beamsNow = dark > 0.05 ? beamsInView(camX, camY, vw, vh) : [];

  // ── WORLD: locations + player ──
  worldCtx.save();
  worldCtx.translate(-camX, -camY);
  setCtx(worldCtx);

  drawArchGround(worldCtx, camX, camY, vw, vh);   // дворы, тени, тропинки под постройками
  drawGroundMarks(worldCtx, { x: camX, y: camY });
  drawPuddles(worldCtx, camX, camY, vw, vh, locations, player);   // лужи после дождя, круги
  drawFootprints(worldCtx, { x: camX, y: camY });
  drawNotes(worldCtx, camX, camY, vw, vh);          // записки других странников — на земле
  drawStands(worldCtx, camX, camY, vw, vh);         // за огнём: вмятины и цепочки — свои и чужие (world/stands.js)
  drawRavenShadows(worldCtx, camX, camY, vw, vh);   // тени летящих ворон — на земле
  stumble.drawStones(worldCtx);
  if (!NO_GRASS) drawGrass(worldCtx, { x: camX, y: camY }, player);   // трава гнётся по ветру и расступается
  if (!NO_SHADOW) {                                 // тени по времени суток и от костра
    const sk = skyAt(phaseAt(t)), fade = 1 - redNoon.k;     // красный полдень — час без теней
    const sun = shadowAt(phaseAt(t)), fs = fireShadow(sk, camX, camY, vw, vh);
    sun.a *= fade; sun.wash *= fade; if (fs) { fs.a *= fade; fs.wash *= fade; }
    castShadows(worldCtx, camX, camY, vw, vh, shadowCasters(camX, camY, vw, vh), sun, fs);
  }
  for (const B of beamsNow) drawBeamPatch(worldCtx, B, 0, 0, dark, BEAM_GROUND);   // свет окна лежит на земле — под вещами, поверх теней

  // локации (с постройками эпох), заборы дворов и странник — по глубине:
  // за домом странника не видно, перед домом — видно
  const drawList = [];
  for (const loc of locations) {             // с запасом: столбы, флаги, пар выходят за рамку места
    if (camera.isVisible(loc.x - 32, loc.y - 64, loc.w + 64, loc.h + 72)) drawList.push({ k: depthOf(loc), loc });
  }
  for (const p of archProps) {
    if (camera.isVisible(p.x - p.w / 2 - 2, p.gy - p.h, p.w + 4, p.h + 2)) drawList.push({ k: p.gy, prop: p });
  }
  for (const p of arteryPropsIn(camX - 4, camY - 4, camX + vw + 4, camY + vh + 80)) drawList.push({ k: p.gy, prop: p });   // акведуки, ЛЭП, мосты
  for (const tr of floraIn(camX - 18, camY - 4, camX + vw + 18, camY + vh + 46)) drawList.push({ k: tr.gy, tree: tr });   // рощи и камыш
  for (const p of landmarkPropsIn(camX - 20, camY - 4, camX + vw + 20, camY + vh + 40, t)) drawList.push({ k: p.gy, prop: p });   // приметы
  for (const T of tissueThingsIn(camX - 4, camY - 4, camX + vw + 4, camY + vh + 40)) drawList.push({ k: T.gy, prop: T });   // ткань поля — стоит в земле
  for (const T of findThingsIn(camX - 4, camY - 4, camX + vw + 4, camY + vh + 60)) drawList.push({ k: T.flat ? T.gy - 1e6 : T.gy, prop: T });   // находки; кострище и колея — в самой земле, под всем
  for (const T of ensembleThingsIn(camX - 4, camY - 4, camX + vw + 4, camY + vh + 60)) drawList.push({ k: T.flat ? T.gy - 1e6 : T.gy, prop: T });   // следы ансамбля у доминанты
  for (const T of aftermathThingsIn(camX - 4, camY - 4, camX + vw + 4, camY + vh + 60)) drawList.push({ k: T.flat ? T.gy - 1e6 : T.gy, prop: T });  // молчащие вещи слоя «после четырёх»
  for (const T of townThingsIn(camX - 4, camY - 4, camX + vw + 4, camY + vh + 40)) drawList.push({ k: T.gy, prop: T });     // квартал городка
  for (const p of bridgePieces()) if (camera.isVisible(p.x - p.w / 2, p.gy - p.h, p.w, p.h + 4)) drawList.push({ k: p.gy, prop: p });   // мост: дальние перила — за странником, ближние — перед
  for (const b of buntingPasses()) drawList.push({ k: b.k, bunting: b.pass });   // флаги Шута: перед костром, за Шутом
  if (moonThreadDepth() !== null) drawList.push({ k: moonThreadDepth(), moonthread: true });   // нить Лунного — по земле, под стоящим
  for (const c of catsInView(camX, camY, vw, vh)) drawList.push({ k: catDepth(c), cat: c });
  for (const b of ravensOnGround(camX, camY, vw, vh)) drawList.push({ k: ravenDepth(b), raven: b });
  for (const f of fireSitesInView(camX, camY, vw, vh)) drawList.push({ k: f.y, fire: f });   // костры кольца огня
  for (const o of othersToDraw(worldCtx, 'surface', camX, camY, vw, vh, null, beyond.shared)) drawList.push({ k: o.k, other: o });   // другие странники — тенью
  drawList.push({ k: climbDepth(player), player: true });   // на марше подвала — поверх подвала
  // лодки Тёплого озера: у мостков и та, в которой плывёшь; корпус — за странником, ближний борт — перед ним
  const boats = boatsAtRest();
  if (boat.ride) boats.push({ x: boat.ride.x, y: boat.ride.y, dir: boat.ride.dir, ride: true });
  for (const b of boats) {
    if (!camera.isVisible(b.x - 24, b.y - 12, 48, 24)) continue;
    drawList.push({ k: b.y - 0.5, prop: { draw: c => { if (b.ride) drawRings(c); drawBoatBack(c, b.x, b.y, b.dir, t); } } });
    drawList.push({ k: b.y + 2.5, prop: { draw: c => drawBoatFront(c, b.x, b.y, b.dir, t) } });
  }
  for (const p of propsIn(camX, camY, camX + vw, camY + vh)) drawList.push({ k: p.gy, prop: { draw: c => drawProp(c, p, t) } });   // мусор, рыбацкое место, пар
  if (JFIRE && Math.abs(JFIRE.x - camX - vw / 2) < vw && Math.abs(JFIRE.y - camY - vh / 2) < vh + 80) drawList.push({ k: JFIRE.y + 40, prop: { draw: c => drawGateFire(c, t) } });   // огонь поперёк дороги у костра Шута
  { const ca = censusAt(); if (ca) drawList.push({ k: ca.gy, prop: { draw: c => drawCensus(c, t) } }); }   // переписчик за спиной
  { const ea = edgeJesterAt(); if (ea) drawList.push({ k: ea.y + 46, prop: { draw: c => { c.globalAlpha = edgeJesterAlpha(); drawNPC_jester(ea.x - 12, ea.y, { moving: ea.moving }); c.globalAlpha = 1; } } }); }   // W перед падением: бегает; в падении — стоит
  drawList.sort((p, q) => p.k - q.k);
  for (const it of drawList) {
    if (it.bunting) { drawBunting(worldCtx, { x: camX, y: camY }, vw, vh, it.bunting); continue; }
    if (it.moonthread) { drawMoonThread(worldCtx, { x: camX, y: camY }, vw, vh); continue; }
    if (it.cat) { drawCat(worldCtx, it.cat, player); continue; }
    if (it.raven) { drawRaven(worldCtx, it.raven); continue; }
    if (it.fire) { drawFireSite(worldCtx, it.fire, t); continue; }
    if (it.tree) { drawTree(worldCtx, it.tree, t); continue; }
    if (it.other) { it.other.draw(); continue; }
    if (it.player) {
      if (drawLying(worldCtx, player, () => drawPlayer(player))) continue;   // лёг в пифос — лёжа, по венчик
      if (drawClimb(worldCtx, player, () => drawPlayer(player))) continue;   // вылезает: из люка, из воды подвала
      // свой герой клюёт и скользит позой (sprites/player.js); сдвигом — только просел в яму
      const so = player.gait && player.gait.trip && player.gait.trip.kind !== 'pit' ? { x: 0, y: 0 } : stumble.offset();
      worldCtx.save(); worldCtx.translate(so.x, so.y);
      drawPlayer(player);
      worldCtx.restore();
      stumble.drawFront(worldCtx);
      continue;
    }
    if (it.prop) { it.prop.draw(worldCtx); continue; }
    const loc = it.loc;
    drawLocation(worldCtx, loc, true);
    if (loc.npc && npcDrawFn[loc.npc]) {
      npcDrawFn[loc.npc](loc.x, loc.y);
    }
  }

  if (!redNoon.active) {                            // красный полдень: пасхалки прячутся
    drawLoreItems({ x: camX, y: camY });
    drawThreadNote(worldCtx, t);                    // лист из следующего кольца — летит или лежит
    drawInscriptions({ x: camX, y: camY }, locations);
  }
  drawJesterGraffiti({ x: camX, y: camY });
  drawJesterWandering({ x: camX, y: camY, w: vw, h: vh }, locations);
  drawPets({ x: camX, y: camY });
  drawMonsters({ x: camX, y: camY });
  drawParticles(worldCtx, { x: camX, y: camY });
  drawBarriers(worldCtx, camX, camY, vw, vh);        // барьеры края: стены, скалы, заросли, ветер — по секторам периметра
  drawBeyondWorld(worldCtx, camX, camY, vw, vh);    // за кольцом: позёмка растра, собранный кадр
  drawRavensAir(worldCtx, camX, camY, vw, vh);      // летящие вороны — в воздухе, над всем
  toxic.setView(camX, camY);                        // протёртое ядом — по камере этого кадра (рисуется поверх печати)

  drawWorldWhisper({ x: camX, y: camY });
  drawVoices(worldCtx, 'surface', player);          // сказанное рядом — пером над тем, кто сказал

  worldCtx.restore();
  if (!economyFrame()) hazeView(camX, camY, vw, vh, locations, redNoon.k);   // марево: над костром, над Sol, в гари, в полдень — везде (в экономном кадре — нет)
  warmSpots = warmIn(camX, camY, vw, vh);           // тёплые огни кадра — перо их не трогает

  // группа второй краски — те же вещи, отдельным прогоном
  ink.drawGroup((c, loc) => { setCtx(c); drawLocation(c, loc); }, camX, camY);
  setCtx(worldCtx);

  // ── LIGHT: additive lighting ──
  // ночью огонёк светит шире (55 → 90), вокруг — ночное зрение (Г2)
  if (lighting.sources[0]) {
    lighting.sources[0].x = player.fx + 7;                   // огонёк — на оси фигуры (sprites/wardrobe.js), там, где она нарисована
    lighting.sources[0].y = player.fy + 10;
    lighting.sources[0].r = 55 + 35 * dark;
  }
  if (lighting.sources[1] && lighting.sources[1].soft) {
    lighting.sources[1].x = player.fx + 7; lighting.sources[1].y = player.fy + 16;
    lighting.sources[1].intensity = 0.9 * dark;
  }
  // Readability floor: night was 0.28 (28% brightness through the
  // multiply layer) — dramatic on a desk, near-black on a phone in
  // daylight. 0.40 keeps lamps/campfire meaningful but terrain legible.
  const ambient = skyAt(phaseAt(t)).light;      // сутки по канону: 0.40 ночь … 0.82 полдень
  const lit = lighting.sources, theirs = otherLights('surface', camX, camY, vw, vh);   // чужие огоньки — только на этот кадр
  if (theirs.length) lighting.sources = lit.concat(theirs);
  lighting.render(lightCtx, { x: camX, y: camY }, ambient);
  lighting.sources = lit;
  // луч из окна: вошедший в пятно освещён тем же светом, в сумерки и ночью (render/beams.js)
  for (const B of beamsNow) drawBeamPatch(lightCtx, B, camX, camY, dark);

  // Atmospheric particles in lit areas (render on world layer for depth)
  const camObj = { x: camX, y: camY };
  lightParticles.draw(worldCtx, camObj);
  for (const B of beamsNow) drawBeamDust(worldCtx, B, camX, camY, t, dark);   // пыль — только в луче

  // ── FX (additive): rain streaks, lightning, cracks, dying pixels ──
  const fxCtx = layers.ctx('fx');
  crackedGlass.draw(fxCtx);
  dyingPixels.draw(fxCtx);
  drawCatEyes(fxCtx, camX, camY, player);   // глаза кота отражают огонь странника
  if (!clauseOn('portik')) drawWeatherAdditive(fxCtx);   // «Дейли-Портик»: не отображается то, что не во власти подписчика
  drawEdges(fxCtx);

  // ── UI (normal blend): weather overlay + moss, then HUD on top ──
  if (!clauseOn('portik')) drawWeatherOverlay(uiCtx);
  setClearings([...beyondClearings(camX, camY), ...standClearings(camX, camY, vw, vh)]);   // кадр позёмки и вмятины — без растра распада
  dampBrainrot(beyond.hK);                          // горизонт виден — распад редеет
  drawBrainrot(uiCtx);
  if (!isFrozen()) drawEdgeHud(uiCtx);              // батарейка у льда — поверх полос ленты; телефон погас — и её нет
  drawEdgeJesterLine(uiCtx, camX, camY);            // W перед падением — одна реплика над головой, поверх распада
  drawHorizon(uiCtx, vw, vh);                       // столб за кольцом: черта далеко впереди, над ней вечер
  screenMoss.draw(uiCtx);
  drawHUD(uiCtx);
  ink.drawLabel(uiCtx);

  // ── POST: grading + vignette ──
  postfx.apply(postCtx);

  // Teleport blink — above everything except the ending
  drawTeleportFade(postCtx);

  // ── COMPOSITE ──
  // Ending overlay (on top of everything)
  if (isEndingActive()) {
    drawEnding(postCtx);
  }

  layers.composite();
}

// ═══ ВТОРАЯ КРАСКА: острые моменты ═══
// норма — луна и полоса неба; осмотр печатает вещь (и её родню в кадре)
// красным; огонь и брейнрот заливают воздух; за краем красное гаснет.
let jesterFirstTalk = false;          // первая встреча с Шутом — острый момент
const NO_PLATE = /[?&]noplate\b/.test(location.search);
const NO_GRASS = /[?&]nograss\b/.test(location.search);   // для сравнения и слабых машин
const NO_SHADOW = /[?&]noshadow\b/.test(location.search); // тени по времени суток — выключить (сравнить)
const NO_CASTLE = /[?&]nocastle\b/.test(location.search); // замок-погода и крыши — выключить (сравнить)
// полосы ленты (render/feedPanels.js) — в сборке до печати: зерно, яд, заливки и интерфейс ложатся поверх,
// растр распада (слой ui) ест и ленту; в красный полдень, дома и под землёй лент нет
layers.feedPass = ctx => {
  const k = feedK(), off = k <= 0 || redNoon.k > 0.5 || house.active || under.active || stage.active;
  ctx.save();
  ctx.setTransform(scaler.scale, 0, 0, scaler.scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  drawFeedPanels(ctx, off ? 0 : k);                 // и без лент — зовём: полосы забывают, где лежали
  ctx.restore();
};
layers.inkPass = (ctx, main) => {
  if (!economyFrame()) hazeComposite(ctx, main);   // марево — в мире, до печати (зерно и краска на бумаге)
  ink.composite(ctx, main);
  penComposite(ctx, main, warmSpots);    // перо к ночи сухое: светлый штрих рвётся, огонь — сплошной
  if (!NO_PLATE) plate.composite(ctx);
  toxic.composite(ctx, main, redNoon.k > 0.5);   // яд истончает картинку: сквозь неё — машина за экраном
  lofi.composite(ctx, main);             // сбой копии — последним, ловит всё под интерфейсом
};
// шторм пластины: непогода, молния, брейнрот; O (Щ) — проверка руками
let stormTest = /[?&]storm\b/.test(location.search);
function plateStorm() {
  let st = 0;
  const seen = !clauseOn('portik');                   // подписчику «Дейли-Портик» погода не видна — пластину не штормит
  if (seen && weather.state !== 'clear') st += weather.intensity * (weather.state === 'sandstorm' ? 0.9 : 0.6);
  if (seen && weather.lightning > 28) st += 1;
  if (isFrozen() || inBrainrotLoop()) st += 0.6;
  if (stormTest) st += 1;
  return Math.min(1, st);
}
// ═══ ШАГ ЭФФЕКТОВ ═══
// Всё, что живёт во времени помимо updateGame: ветер, вторая краска,
// пластина, яд, счётчик, сбои, трава, частицы света. Идёт и в меню, и в
// разговоре — ровно 60 раз в секунду (см. loop); render только рисует.
// смотрит на мир: не разговор, не осмотр, не меню, не карта — только такому миру отвечает покой
// (вопрос кота, мох на стекле, шёпот пифоса); за бумагой их счёт ждёт
const lookingAtWorld = () => state.is('game') && !isMapOpen();
// треск костра — вблизи (audio/crackle.js): от ног странника до углей жертвенного костра; у кольца огня
// трещит ближний его костёр и огонь поперёк дороги у костра Шута. За бумагой мир стоит — молчит и костёр
function fireNear(fx, fy) {
  let d = FIRE ? Math.hypot(fx - (FIRE.x + 27), fy - (FIRE.y + 38)) : Infinity;
  if (d >= CRACKLE_R) d = Math.min(d, fireSiteDist(fx, fy), JFIRE ? Math.hypot(fx - JFIRE.x, fy - (JFIRE.y + 40)) : Infinity);
  return d;
}
function stepCrackle(free) {
  if (!free || !crackleDue(t)) return;
  const v = crackleVol(fireNear(player.x + 6, player.y + 23));
  if (v > 0.02) playCrackle(v);
}
// доска объявлений у канцелярии сейчас в кадре? (world/noonAct.js: новый акт вешают не на глазах)
const ACT_HOST = locations.find(l => l.id === ACT_AT) || null;
function actBoardSeen(camX, camY) {
  if (!ACT_HOST) return false;
  const x = ACT_HOST.x + BOARD.dx, y = ACT_HOST.y + BOARD.dy;
  return x + BOARD.w > camX && x < camX + scaler.vw && y + BOARD.h > camY && y < camY + scaler.vh;
}
function stepFx() {
  weatherClock();                                    // расписание погоды — по шагам мира везде (за бумагой, в доме, внизу): сказанное о дожде сбывается
  // на сцене другие видят странника сидящим у театра в городке (зала у каждого свой)
  stepNet(stage.active ? { ...player, x: STAGE_DOOR.x, y: STAGE_DOOR.y - 10, moving: false, sit: 1, face: 'S', sitBack: false } : player, house.active ? 'house' : under.active ? 'under' : 'surface');   // другие странники: шаги, слова, записки вокруг (в доме тебя не видно)
  // закрыть глаза (world/eyes.js): держишь C или два пальца — веки; у огня они теплее.
  // Глаза открывает настоящий шаг: упёрся в изгородь на автоходе — уже стоишь
  const free = lookingAtWorld();
  stepEyes(free && input.eyesWanted(), player.moving && Math.hypot(player.vx || 0, player.vy || 0) > 0.05,
    !house.active && !under.active && !!FIRE && Math.hypot(player.x + 6 - (FIRE.x + 18), player.y + 22 - (FIRE.y + 20)) < 90);
  player.lookAt = lookTarget();                      // сидящий осматривается — угольки за курсором
  if (t % 10 === 0) setPurr(house.active || under.active || stage.active ? 0 : catPurr(player.x + 6, player.y + 22));
  // эхо места (audio/audio.js setRoom): под землёй — хвост по материалу (world/underside.js echoAt); наверху, в доме и на сцене — нет
  setRoom(under.active ? echoAt(player.x + 6, player.y + 23) : null);
  if (house.active) { stepFxHouse(); return; }
  if (stage.active) { stepFxStage(free); return; }
  if (under.active) { stepFxUnder(); return; }
  stepCrackle(free);
  // сцена Театра Теней: далеко ли от театра — новый ли приход (world/stage.js; сидят — в декорации)
  stepStage(player.x + 6, player.y + 23, free, redNoon.active);
  const camX = camera.ix, camY = camera.iy;
  const ring = ringAt(player.x + 6, player.y + 24);
  wind.update(weather.state, weather.intensity, ring, inCore(player.x + 6, player.y + 24));
  updateWindSound(wind.at(player.x + 6, player.y + 10).s * (1 - 0.8 * redNoon.k) * (1 - 0.75 * beyond.hK));   // в полдень в ушах тихо; при горизонте — тоже
  stepGrass(player);
  stepHangs(player);                      // подвесы: колокола, вывески, плита на кране
  stepMechs();                            // механизмы: флюгер, ветряк, маховик, ворот
  stepTownWell(player);                   // колодец у площади: мимо прошёл — ворот поскрипел
  stepMossway(player, skyAt(phaseAt(t)).moon > 0.5, dayIndex(t), free);   // пифос ночью шепчет тому, кто задержался
  // за кольцом, на северной равнине: позёмка растра метёт и бормочет; неподвижный взгляд собирает кадр
  // …и если рядом кто-то смотрит из-под ладони туда же — черта видна двоим и держится
  beyond.step(player.x + 6, player.y + 23, player.moving, !state.is('game'), beyond.visor && lookingNear(player.x + 6, player.y + 23));
  if (player.moving) { logSeated = false; standStage(); }
  player.sit = player.moving ? 0 : (player.sit || 0) + ((beyond.seated || logSeated || riding() ? 1 : 0) - (player.sit || 0)) * 0.12;   // садится смотреть, на бревно, в лодку; шагнул — встал
  { const ls = sitOf(); if (ls !== null) player.sit = ls; }   // в пифос: присел — лёг — встал (world/pithosLie.js)
  player.visor = beyond.visor;                       // у столба: ладонь козырьком, пока черта видна
  stepPozemka(camX, camY, scaler.vw, scaler.vh);
  if (beyond.murmur) playMurmur(beyond.murmur);
  if (beyond.sighSnd) { playSigh(); beyond.sighSnd = false; }
  if (beyond.say) { showLore(beyond.say); beyond.say = null; }
  if (under.shadow && skyAt(phaseAt(t)).sun) under.shadow = false;   // тень цветка держится до первого дневного света
  stepCastle(!player.moving && onBridge(player.x + 6, player.y + 23), !free);   // кто стоит на мосту, тому туман расходится; за бумагой — ждёт
  stepCats(player, locations, free);      // кот: пугается бегущего, к стоящему идёт греться; спрашивает смотрящего на мир
  stepRavens(player, locations, weather); // вороны: стаи взлетают от шагов, падения, грома; в круге стаи — такт сторожа
  if (ravenNews.say) { if (state.is('game')) showLore(ravenNews.say); ravenNews.say = null; }   // дошёл до стаи: что в клювах
  stepPuddles(player, surfName, weather, { x: camX, y: camY, vw: scaler.vw, vh: scaler.vh }, locations);
  setPress(pressAt(phaseAt(t)));          // перо: к ночи исписалось, на рассвете обмакнули
  // красный полдень: очень редкий, около полудня; юг (у него киноварь всегда) почти не видит его глазом
  stepRedNoon(t, phaseAt(t), dayIndex(t));
  stepActs(actBoardSeen(camX, camY));     // акт о полдне вешают, пока доска канцелярии вне кадра
  {
    const sx = player.x + 6, sy = player.y + 24, ds = sy - TOWN.y1;
    const south = ds > 0 && ds >= Math.max(TOWN.y0 - sy, TOWN.x0 - sx, sx - TOWN.x1);
    ink.noon(redNoon.k * (south ? 0.25 : 1));
  }
  ink.sky(true);
  ink.beginFrame();
  if (ring === RINGS + 2) ink.want(0, 'за краем');
  if (ring === RINGS + 1) ink.want(3, 'кольцо огня');
  if (isFrozen() || inBrainrotLoop()) ink.want(3, 'брейнрот');
  if (jesterFirstTalk && !state.is('dialogue') && !state.is('menu')) jesterFirstTalk = false;
  if (jesterFirstTalk) ink.want(3, 'первый разговор у костра');
  if (isEndingActive()) ink.want(3, 'финал');
  const focus = getActiveLoc();
  if (focus) ink.want(2, 'осмотр');
  // группа: вещь в фокусе (или, при ручной проверке, ближайшая постройка) и её родня в кадре
  let anchor = focus;
  if (!anchor && ink.isOverride() && ink.level === 2) {
    let bd = 1e9;
    for (const l of locations) {
      if (!l.archDraw) continue;
      const d = Math.hypot(l.archX - player.x, l.archGy - player.y);
      if (d < bd) { bd = d; anchor = l; }
    }
  }
  if (anchor && ink.level === 2) {
    const inView = l => l.x + l.w > camX && l.x < camX + scaler.vw && l.y + l.h > camY - 60 && l.y < camY + scaler.vh;
    ink.setGroup(locations.filter(l => l === anchor || (inView(l) && (anchor.archDraw
      ? l.archDraw && l.archRing === anchor.archRing && l.archSide === anchor.archSide
      : l.name === anchor.name))));
  } else if (ink.level !== 2) ink.setGroup([]);
  ink.update();
  const st = plateStorm();
  plate.update(player.x + 6, player.y + 24, st);
  // токсичная окраина городка — фон для прибора; брейнрот — почти предел
  const toxBase = (isFrozen() || inBrainrotLoop()) ? 0.9 : getZone(player.x + 6, player.y + 24) === 'toxic' ? 0.18 : 0;
  const tx = toxic.update(player.x + 6, player.y + 24, locations, toxBase);
  updateGeiger(tx);
  lofi.update(Math.min(1, Math.max(st, tx * 0.6, ring >= 8 && ring <= RINGS ? 0.25 : 0)));
  toxic.step(camX, camY, locations, wind);
  // частицы света, умирающие пиксели, мох по краям экрана
  if (lighting.sources[0]) { lighting.sources[0].x = player.x + 7; lighting.sources[0].y = player.y + 10; }
  lightParticles.update({ x: camX, y: camY }, lighting.sources);
  dyingPixels.update();
  screenMoss.update(player.moving, !lookingAtWorld());   // за бумагой мох ждёт
}

// Placeholder draw function — will be replaced with proper sprites
function drawLocationPlaceholder(ctx, loc) {
  const colors = {
    campfire: '#6b0f1a', terminal: '#1a8c1a', vending: '#b8860b',
    library: '#2a2418', tent: '#3a2418', ruins: '#2a2a2a',
    watchtower: '#3a3020', posterwall: '#8a7020', graffiti: '#4a2a2a',
    crater: '#1a1a1a', riverbed: '#4a6070',
    radio: '#ff3030', cross: '#a89080', raven: '#1a0a0a',
    theater: '#c8b890', altar: '#3a6a2a',
    lake: '#2a5a1a', basement: '#40a050', pipeline: '#5a6030',
    pit: '#0a0a00', nocturnal: '#4a4a7a',
    exit: '#2a2a4a', train: '#604030', bus: '#a88018',
    junkyard: '#3a3a3a', dumpster: '#ff4400',
    overpass: '#6a5a4a', billboard: '#a03030', powerline: '#2a2a2a',
    banner: '#8a6a2a', pizzeria: '#c83030',
    church: '#1a0a24', fountain: '#3a6040', crypt: '#0a0a0a',
    jester_home: '#6b0f1a', sol_home: '#b8860b', elder_home: '#3a2418',
    nocturnal_home: '#4a4a7a',
  };
  const color = colors[loc.id] || '#444';
  rect(ctx, loc.x, loc.y, loc.w, loc.h, color);

  // Small label when camera is close
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '6px "Press Start 2P","VT323",monospace';
  ctx.globalAlpha = 0.5;
  ctx.fillText(nameOf(loc).slice(0, 20), loc.x, loc.y - 4);
  ctx.globalAlpha = 1;
}

// ближняя тихая вещь в пределах взгляда: только ей неподвижность прибавляет на волос.
// Взгляд тихой вещи шире, чем у подделки (72): тихие стоят в тени дальше от дороги
const GAZE_R = 150;
let quietGazeId = null;
function nearestQuietId() {
  let best = null, bd = GAZE_R;
  for (const loc of locations) {
    if (!loc.quiet || loc.under || loc.house) continue;
    const fx = loc.archDraw ? loc.archX : loc.x + loc.w / 2, fy = loc.archDraw ? loc.archGy : loc.y + loc.h;
    const d = Math.hypot(player.x + 6 - fx, player.y + 24 - fy);
    if (d < bd) { bd = d; best = loc.id; }
  }
  return best;
}

// Location draw: real sprite if migrated, placeholder otherwise.
// Подделка под неподвижным взглядом проявляется (потёмкинская скорость); настоящая тихая
// вещь под тем же взглядом набирает на волос (один закон на две стороны).
// inWorld — кадр мира (не маска тени и не красная группа): только там опись бледнит
function drawLocation(ctx, loc, inWorld = false) {
  const fade = inWorld ? opisFade(loc) : null;      // «В описи не значится»: по заходам — к земле кольца; вписанное — в чернилах
  const k = revealOf(loc);
  if (k > 0.01 && !maskPass) {                         // маска тени — всегда по целой вещи (иначе растр подделки застывает в тени)
    const gy = loc.y + loc.h;
    const box = loc.streetForm
      ? { x: loc.x + 7 - 20, y: gy - 44, w: 40, h: 44 }
      : { x: loc.x - 10, y: loc.y - 24, w: loc.w + 20, h: loc.h + 24 };
    drawRevealed(ctx, loc, k, c => drawLocationPlain(c, loc, 1), box, fade);   // тело — редеет; живое (птицы, дым) — поверх, не по рамке
    if (loc.archDraw) drawLocationPlain(ctx, loc, 2);
    return;
  }
  // глубина II (world/depth.js): в тени; подошёл — проступает
  if (loc.quiet) {
    const fx = loc.archDraw ? loc.archX : loc.x + loc.w / 2, fy = loc.archDraw ? loc.archGy : loc.y + loc.h;
    drawQuiet(ctx, veilBox(loc), quietShade(Math.hypot(player.x + 6 - fx, player.y + 24 - fy), loc.id === quietGazeId ? gaze() : 0), c => drawLocationPlain(c, loc), fade, loc.id);
    return;
  }
  if (fade) {                                          // выцветшее: тело — под вуаль, живое (огонь, дым, птицы) — поверх
    drawQuiet(ctx, veilBox(loc), 0, c => drawLocationPlain(c, loc, 1), fade, loc.id);
    if (loc.archDraw) drawLocationPlain(ctx, loc, 2);
    return;
  }
  drawLocationPlain(ctx, loc);
}
// рамка вещи для холста вуали: постройка — по телу; табличка — по стойке; прочее — как у маски тени
function veilBox(loc) {
  return loc.archDraw ? { x: loc.archX - loc.w / 2 - 6, y: loc.archGy - loc.h - 14, w: loc.w + 12, h: loc.h + 20 }
    : loc.streetForm ? { x: loc.x + 7 - 24, y: loc.y + loc.h - 52, w: 48, h: 56 }
    : { x: loc.x - 30, y: loc.y - 70, w: loc.w + 60, h: loc.h + 78 };
}
function archFlipped(ctx, loc, fn) {                  // повтор вида — зеркально
  if (!loc.archFlip) { fn(); return; }
  ctx.save(); ctx.translate(2 * loc.archX, 0); ctx.scale(-1, 1); fn(); ctx.restore();
}

let LANDMARKS = null;                       // доминанты и высокие постройки колец — для взгляда камеры вверх (render/camera.js lookUp)
// part: 0 — целиком; 1 — тело (без живого слоя, свечи и жизни); 2 — только живое поверх
function drawLocationPlain(ctx, loc, part = 0) {
  if (loc.archDraw) {
    if (part !== 2) archFlipped(ctx, loc, () => drawArch(ctx, loc, t, maskPass || part === 1));   // неподвижное — запечённым холстом (render/archbake.js)
    else if (loc.archDraw.live) archFlipped(ctx, loc, () => loc.archDraw.live(ctx, loc.archX, loc.archGy, t));
    if (part !== 1) {
      if (loc.archMirror) drawMirrorCandle(ctx, loc);
      if (!maskPass) drawArchLife(ctx, loc, t, { x: player.x + 6, y: player.y + 24 });
    }
    if (part !== 2) { drawArchChar(ctx, loc); drawArchFoot(ctx, loc); }
    return;
  }
  if (part === 2) return;
  if (loc.streetForm) { drawStreetSign(ctx, loc); return; }
  if (loc.drawSelf) { loc.drawSelf(ctx, loc, t); return; }
  const fn = locSprites['draw_' + loc.id];
  if (fn) {
    fn(loc.x, loc.y);
  } else if (!loc.npc) {                     // дом фигуры — сама фигура: без цветной заглушки и подписи
    drawLocationPlaceholder(ctx, loc);
  }
}

// Зеркальная стена отражает единственный тёплый свет рядом — свечу странника
function drawMirrorCandle(ctx, loc) {
  const M = loc.archMirror;
  const px = player.x + 6, feet = player.y + 24;
  const d = feet - loc.archGy;
  if (d < -4 || d > 160 || Math.abs(px - loc.archX) > loc.w / 2 + 40) return;
  const x0 = loc.archX + M.x0, x1 = loc.archX + M.x1;
  if (px < x0 + 1 || px > x1 - 2) return;
  const top = loc.archGy + M.y0, bot = loc.archGy + M.y1;
  const ry = Math.round(Math.max(top + 2, Math.min(bot - 6, bot - 8 - d * 0.25)));
  const rx = Math.round(px);
  ctx.globalAlpha = 0.85 - Math.min(0.5, d / 320);
  ctx.fillStyle = '#3a3026'; ctx.fillRect(rx - 1, ry, 3, 7);       // силуэт, тусклый
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#E28A3A'; ctx.fillRect(rx, ry + 3, 1, 2);       // свеча — сплошная: тепло не растрируется
}

// Dev overlay only with ?debug in the URL — players shouldn't see
// coordinates and state internals.
const DEBUG_HUD = typeof location !== 'undefined' && /[?&]debug\b/.test(location.search);
// проба плавного хода (этап «подача кадра»): кадр и фигура шагают точкой экрана, а не точкой игры —
// смотреть глазами на своём экране; без флага всё стоит на точках игры
const SMOOTH = typeof location !== 'undefined' && /[?&]smooth\b/.test(location.search);

function drawHUD(ctx) {
  drawLorePopup(ctx);
  // кадр стоит (сидит) — строка под ногами под фигурой, а не посреди экрана
  if (!redNoon.active) drawIdle(ctx, camera.held ? { x: Math.round(player.fx + 6 - camera.ix - camera.qx), y: Math.round(player.fy + 23 - camera.iy - camera.qy) } : null);             // в полдень мир молчит

  if (DEBUG_HUD) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#1a8c1a';
    ctx.font = '6px "Press Start 2P","VT323",monospace';
    ctx.fillText(`[${state.current}] ${Math.floor(player.x)},${Math.floor(player.y)}`, 4, scaler.vh - 4);
    ctx.globalAlpha = 1;
  }
}

// Whisper is on world layer (positioned in world coords)
function drawWorldWhisper(camObj) {
  const worldCtx = layers.ctx('world');
  drawWhisper(worldCtx, camObj);
}

// ═══ CRACKED GLASS TRIGGERS ═══
// Occasional screen fractures from: lightning, wandering far
let lastCrackFrame = -9999;
let lastLightning = 0;
function updateCrackTriggers(player) {
  if (t - lastCrackFrame < 240) return; // cooldown 4s min between cracks

  // Lightning strike → rare glass crack
  if (weather.lightning > 34 && lastLightning < 34 && Math.random() < 0.35) {
    crackedGlass.add(
      20 + Math.floor(Math.random() * (scaler.vw - 40)),
      20 + Math.floor(Math.random() * (scaler.vh - 40)),
    );
    lastCrackFrame = t;
  }
  lastLightning = weather.lightning;
  // Других трещин нет: экран бьётся только от молнии и от падения
  // в брейнрот (brainrot.js) — решение автора.
}

// ═══ GAME LOGIC ═══
// ═══ TELEPORT WITH FADE ═══
// Every instant relocation (click-approach, gates, map fast-travel,
// street return) goes through a short black blink so it reads as an
// intentional step, not a glitch. The move happens at the black
// midpoint; `after` (e.g. opening the menu) fires right after it.
const FADE_HALF = 10; // frames each way (~330 ms total @60fps)
const teleportFade = { phase: 0, dir: 0, target: null, after: null };

let loopBand = null;   // полоса петли ленты: вокруг места входа в СКРОЛЛ
// точка перед местом — где встаёт странник, подойдя к нему (как в клике); нет места — запасная
function frontOf(l, fallback) {
  return l ? { x: Math.round(l.x + l.w / 2 - 6), y: Math.round(l.y + l.h + 5) } : fallback;
}
function teleportWithFade(x, y, after = null) {
  logSeated = false; standStage();                   // любой перенос поднимает: с бревна и со сцены
  if (lie.on) stopLie();                             // …и из пифоса
  if (climb.on) stopClimb();                         // …и с лестницы наверх
  boat.ride = null;                                  // …и из лодки
  // If a fade is already running, just retarget it.
  teleportFade.target = { x, y };
  teleportFade.after = after;
  if (teleportFade.dir === 0) {
    teleportFade.dir = 1;
    teleportFade.phase = 0;
  }
}

function updateTeleportFade() {
  if (teleportFade.dir === 0) return;
  teleportFade.phase += teleportFade.dir;
  if (teleportFade.dir === 1 && teleportFade.phase >= FADE_HALF) {
    // Black midpoint — move now.
    const tgt = teleportFade.target;
    if (tgt) {
      player.x = tgt.x; player.y = tgt.y;
      player.tx = tgt.x; player.ty = tgt.y;
      player.moving = false; player.auto = false; player.vx = 0; player.vy = 0;
      camera.x = player.x - scaler.vw / 2;
      camera.y = player.y - scaler.vh / 2;
      camera.targetX = camera.x; camera.targetY = camera.y;
    }
    const cb = teleportFade.after;
    teleportFade.target = null;
    teleportFade.after = null;
    teleportFade.dir = -1;
    if (cb) cb();
  } else if (teleportFade.dir === -1 && teleportFade.phase <= 0) {
    teleportFade.dir = 0;
    teleportFade.phase = 0;
  }
}

function drawTeleportFade(ctx) {
  if (teleportFade.dir === 0 && teleportFade.phase <= 0) return;
  ctx.globalAlpha = Math.min(1, teleportFade.phase / FADE_HALF);
  ctx.fillStyle = '#050408';
  ctx.fillRect(0, 0, scaler.vw, scaler.vh);
  ctx.globalAlpha = 1;
}

// ═══ ИЗНАНКА: спуск, подъём, ходьба, кадр ═══
// Отдельная карта под городком (world/underside.js). Спуск — повторное
// «использовать» после сцены места; подъём — лестница своей комнаты, обычно
// далеко от входа, или поезд метро по билету — к колодцу у площади. Пока
// внизу — мира сверху нет: ни неба, ни погоды, ни ворон; свет — уголёк
// странника; время идёт, как шло.
let surfaceLights = null;
function goUnder(stairId) {
  const th = thingById(stairId);
  if (!th) return;
  const a = accessOf(th), retX = player.x, retY = player.y;
  teleportWithFade(a.x, a.y, () => {
    under.enter(retX, retY);
    stumble.cancel();
    clearWhisper();                                 // шёпот сверху остался наверху
    muteRedNoon(true);
    if (!surfaceLights) surfaceLights = lighting.sources;
    lighting.sources = underLights(player.x + 7, player.y + 10);
    resetUnderLife();
    player.path = null; player.walkTo = null;
    camera.clampToWorld(UW, UH);
  });
}
function goUp(th) {
  const loc = locations.find(l => l.id === th.up || l.upKey === th.up);   // постройки колец — по своему ключу (world/oldways.js)
  if (!loc) return;
  const px_ = loc.x + loc.w / 2 - 6, py_ = loc.y + loc.h + 5;
  if (!canLeaveSettlement() && !isInSettlement(px_, py_)) { lockHint(); return; }
  // наверх — не возник у порога, а вылез (слово автора 23.11; world/climbOut.js): из подвала — по маршу
  // из воды, из пифоса — выползает, из прочих ходов — из люка у порога
  teleportWithFade(px_, py_, () => {
    surface();
    if (loc.id === 'pithos') { const s = standOf(loc); player.x = s.x; player.y = s.y; startOut(loc); }
    else startClimb(loc, { x: px_, y: py_ }, player);
  });
}
// наверх: свет и звук мира возвращаются
function surface() {
  under.leave();
  clearWhisper();
  muteRedNoon(false);
  if (surfaceLights) lighting.sources = surfaceLights;
  surfaceLights = null;
  player.path = null; player.walkTo = null; player.cold = 0; player.ember = undefined; player.pulse = 0;
  player.flare = 0; player.tug = null; player.steady = false; player.gust = 0;
}
// поезд метро забрал (билет «до колодца. туда.»): выход — у колодца у площади, билет погашен
function rideToWell() {
  const a = wellAccess();
  if (!a) { under.ride = false; return; }
  under.arrive();
  teleportWithFade(a.x, a.y, () => {
    const f = getActiveLoc();                       // поезд забрал посреди осмотра — окно вещи изнанки закрыть
    if (f && f.under) { if (state.is('menu')) hideMenu(); else if (state.is('look')) closeLook(); }
    surface();
    stirTownWell();                                 // ворот поскрипел: кто-то вышел
    showLore('Обратных не выдаём. Обратно все и так доезжают.');
  });
}
// клик под землёй: к вещи — по трубам до её места; в пустоту — к ближайшему, куда можно встать
function walkUnder(gx, gy, at = null) {
  if (!at && netClick(gx, gy, 'under')) return;
  const th = at || findLocationAt(gx, gy, thingsNow(), 6);
  const path = th ? pathTo(player.x + 6, player.y + 23, th.at[0], th.at[1]) : pathTo(player.x + 6, player.y + 23, gx, gy);
  if (!path || !path.length) return;
  const w = path.shift();
  player.path = path;
  player.tx = w.x - 6; player.ty = w.y - 23;
  player.moving = true; player.auto = true;
  player.walkTo = th || null;
}
// клик по другому страннику — меню сразу (не слушать можно и издали); по записке — подойти и прочесть
function netClick(x, y, layer) {
  if (!net.on) return false;
  const o = otherAt(layer, x, y);
  // смотрит вдаль, а ты рядом за кольцом и сам не смотришь — можно посмотреть туда же
  const join = o && o.look && layer === 'surface' && beyond.depth > 0.03 && beyond.hT <= 0 && Math.hypot(o.x - player.x - 6, o.y - player.y - 23) < SIGHT;
  if (o) { openThing(otherMenu(o, join), player.walkIntent); return true; }
  const n = layer === 'surface' ? noteAt(x, y) : null;
  if (!n) return false;
  const nm = noteMenu(n), sx = n.x - 6 - 12, sy = n.y - 23;         // встать слева: подол записку не закроет
  if (Math.hypot(player.x - sx, player.y - sy) < 8) { openThing(nm, player.walkIntent); return true; }
  if (!canLeaveSettlement() && !isInSettlement(sx, sy)) { lockHint(); return true; }
  player.tx = sx; player.ty = sy;
  player.moving = true; player.auto = true;
  player.walkTo = nm;
  return true;
}
// шаг эффектов сцены театра: ночь своей декорации, свет — фонарь и огонёк у сердца; яда нет
function stepFxStage(free) {
  const camX = camera.ix, camY = camera.iy;
  wind.update('clear', 0, 0, true);
  updateWindSound(0.02);
  setPress(pressAt(phaseAt(t)));
  stepRedNoon(t, phaseAt(t), dayIndex(t));
  stepActs(false);
  ink.noon(redNoon.k);
  ink.sky(false);
  ink.beginFrame();
  ink.want(0, 'сцена');
  if (isEndingActive()) ink.want(3, 'финал');
  if (getActiveLoc()) ink.want(2, 'осмотр');
  ink.setGroup([]);
  ink.update();
  plate.update(STAGE_C.x, STAGE_C.y, 0);             // зерно — того места, где театр
  toxic.hush();
  updateGeiger(toxic.level());
  lofi.update(0);
  player.sit = (player.sit || 0) + ((stage.seated ? 1 : 0) - (player.sit || 0)) * 0.12;   // встал — поднимается, пока шторка
  player.visor = false;
  // «Дыхание»: вдох — фонарь поднимают, выдох — опускают; «Квадрат»: шаги теней — стук, во втором варианте шарканье
  const sg = stepStage(STAGE_C.x, STAGE_C.y, free, redNoon.active);
  if (sg === 'inhale') playInhale(); else if (sg === 'exhale') playSigh();
  if (sg && REMARKS[sg]) announce(REMARKS[sg]);       // читающему без глаз — ремаркой (weave/SCENE_STAGE §3)
  if (stage.adv) for (const q of cuesAt(stage.clock)) {   // рамка щёлкает и тикает, шорох программки, скрип каната
    if (q.s === 'click') playClick(); else if (q.s === 'tick') playTick(0.06);
    else if (q.s === 'rustle') { playRustle(0.18, hallSeatPan(q.seat)); announce(q.text); }
    else if (q.s === 'creak') playCreak(0.5, q.pan, 1.7);
  }
  // повернулся к залу — смотрит в упор, когда фигура уже обернулась (world/gait.js: доворот)
  player.sitBack = stage.seated && stage.back;
  stepGaze(!!(player.gait && player.gait.view === 'N'), reducedMotion());
  // закрыл глаза на две секунды — раз за приход слышен полный зал: общий вдох, скрип рядов слева
  // направо, чей-то кашель (§2.6); слышно и после того, как фонарь опущен
  stageShut = free && stage.seated && eyesShut() ? stageShut + 1 : 0;
  if (stageShut === 120 && !redNoon.active && hearHall()) stageEar = 0;
  if (stageEar >= 0) {
    if (stageEar === 0) playInhale();
    if (stageEar >= 50 && stageEar <= 150 && (stageEar - 50) % 25 === 0) playCreak(0.3, -0.7 + 1.4 * (stageEar - 50) / 100, 1.25);
    if (stageEar === 190) playCough(0.8, -0.3);
    stageEar = stageEar >= 200 ? -1 : stageEar + 1;
  }
  if (free && stage.seated) for (const [pan, kind] of quadSteps(t, stage.n >= QUAD2_FROM)) { if (kind === 'tap') playTick(0.25); else playRustle(0.12, pan); }
  const sv = stageView(redNoon.k);                   // фитиль тихо трещит, у поднятого фонаря чуть громче
  if (sv && !redNoon.active && Math.random() < 0.012 + 0.02 * Math.min(1, sv.lift)) playCrackle(0.2 + 0.25 * Math.min(1, sv.lift));
  if (free && stage.seated && ++stageQuiet === 1800) playDistantSound();
  lighting.sources = stageLights(player.x + 7, player.y + 10);
  lightParticles.update({ x: camX, y: camY }, lighting.sources);
  dyingPixels.update();
  screenMoss.update(player.moving, !lookingAtWorld());   // за бумагой мох ждёт
}
// шаг эффектов дома: за стеной ветер глухо, неба не видно (только в окне), яда нет;
// проснулся сидя — сидит, пока не шагнул
function stepFxHouse() {
  const camX = camera.ix, camY = camera.iy;
  wind.update('clear', 0, 0, true);
  updateWindSound(0.02);
  setPress(pressAt(phaseAt(t)));
  stepRedNoon(t, phaseAt(t), dayIndex(t));
  stepActs(false);
  ink.noon(0);
  ink.sky(false);
  ink.beginFrame();
  ink.want(0, 'дом');
  if (isEndingActive()) ink.want(3, 'финал');
  if (getActiveLoc()) ink.want(2, 'осмотр');
  ink.setGroup([]);
  ink.update();
  const d = doorOutside();
  plate.update(d.x + 6, d.y + 24, 0);               // зерно — квартала: дом стоит в нём
  toxic.hush();
  updateGeiger(toxic.level());
  lofi.update(0);
  if (player.moving) house.seated = false;
  player.sit = player.moving ? 0 : (player.sit || 0) + ((house.seated ? 1 : 0) - (player.sit || 0)) * 0.12;
  player.visor = false;
  stepWhisper();
  lighting.sources = houseLights(player.x + 7, player.y + 10, skyAt(phaseAt(t)));
  lightParticles.update({ x: camX, y: camY }, lighting.sources);
  dyingPixels.update();
  screenMoss.update(player.moving, !lookingAtWorld());   // за бумагой мох ждёт
}
// шаг эффектов под землёй: неба нет (луна и полоса гаснут), яда нет, полдня не видно
function stepFxUnder() {
  const camX = camera.ix, camY = camera.iy;
  wind.update('clear', 0, 0, true);                 // сквозняк вместо ветра
  updateWindSound(0.04);
  setPress(pressAt(phaseAt(t)));                    // перо устаёт по-прежнему: оно не от неба
  stepRedNoon(t, phaseAt(t), dayIndex(t));
  stepActs(false);
  ink.noon(0);
  ink.sky(false);
  ink.beginFrame();
  ink.want(0, 'изнанка');
  if (isEndingActive()) ink.want(3, 'финал');
  const focus = getActiveLoc();
  if (focus) ink.want(2, 'осмотр');
  ink.setGroup(focus && focus.under && ink.level === 2 ? [focus] : []);
  ink.update();
  plate.update(under.ret ? under.ret.x + 6 : player.x, under.ret ? under.ret.y + 24 : player.y, 0);   // зерно — городка: тут вне времени
  toxic.hush();
  updateGeiger(toxic.level());
  lofi.update(0);
  under.step(player.x + 6, player.y + 23);
  // разрез эпох: голоса старых слоёв — бумажкой внизу; поезд за спиной гудит и трясёт кадр
  if (under.say) { showLore(under.say); under.say = null; }
  if (under.after && state.is('game')) { showLore(under.after); under.after = null; }   // строка после сцены
  if (under.train === 1) playDistantSound();
  if (under.train > 40 && under.train < 200 && under.train % 24 === 0) camera.shake(8);
  if (under.ride) rideToWell();
  // шёпоты изнанки: перо пишет их рядом; у уха — идут следом; тишина гасит недописанный
  if (under.quench) { quenchWhisper(); under.quench = false; }
  const w = under.whisper;
  if (w) {
    // своё (keep — ниша шепчет имя) важнее: недописанное гаснет, перо ждёт
    if (w.keep && whisperText() && !w.asked) { quenchWhisper(); w.asked = true; }
    const ear = w.ear ? () => [player.x + 6 + w.ox, player.y + 23 + w.oy] : null, [sx, sy] = ear ? ear() : [w.x, w.y];
    if (sayAt(w.text, sx, sy, w.faint, ear) || !(w.keep || w.wait-- > 0)) under.whisper = null;
  }
  stepWhisper();
  // вдох на пороге: тоннель ответил — долгий вдох, пыль уходит внутрь, шёпот у уха отходит к стене
  if (under.inhale) {
    const h = under.inhale;
    playInhale();
    inhaleDust(h.x, h.y, h.dx, h.dy);
    const [wx, wy] = wallSpot(player.x + 6, player.y + 23, player.x + 6 + (Math.random() < 0.5 ? -64 : 64));
    driftWhisper(wx, wy);
    under.inhale = null;
  }
  // ход мха: сердце стучит раз в секунду; стоишь — слышно, как растёт мох
  if (moss.beat && moss.k > 0.5) playHeart();
  if (moss.grow) playMossGrow();
  if (under.tick) playTick(under.tick);
  if (under.crackle) playCrackle(under.crackle);                    // печка Дежурного трещит
  if (under.pourSnd) playPour();                                    // кипяток — в гранёный стакан
  stepUnderLife(player);
  const skyNow = skyAt(phaseAt(t));                                 // из сухой цистерны нилометра видно небо
  lighting.sources = underLights(player.x + 7, player.y + 10, { day: skyNow.sun ? Math.min(1, 0.3 + skyNow.sun.elev) : 0, moon: skyNow.moon });
  lightParticles.update({ x: camX, y: camY }, lighting.sources);
  dyingPixels.update();
  screenMoss.update(player.moving, !lookingAtWorld());   // за бумагой мох ждёт
}
function renderStage() {
  const vw = scaler.vw, vh = scaler.vh;
  layers.clearAll();
  const bgCtx = layers.ctx('bg'), worldCtx = layers.ctx('world'), lightCtx = layers.ctx('light');
  const fxCtx = layers.ctx('fx'), uiCtx = layers.ctx('ui'), postCtx = layers.ctx('post');
  const camX = camera.ix, camY = camera.iy, sky = skyAt(phaseAt(t));
  bgCtx.fillStyle = '#0D0B0A';
  bgCtx.fillRect(0, 0, vw, vh);
  worldCtx.save();
  worldCtx.translate(-camX, -camY);
  setCtx(worldCtx);
  drawStageWorld(worldCtx, () => { setCtx(worldCtx); drawPlayer(player); }, player.y + 23, !!sky.sun);
  drawParticles(worldCtx, { x: camX, y: camY });
  drawVoices(worldCtx, 'stage', player);            // своё слово — и на сцене; чужих здесь нет
  worldCtx.restore();
  hazeOff();
  warmSpots = warmIn(camX, camY, vw, vh);
  setCtx(worldCtx);
  lighting.render(lightCtx, { x: camX, y: camY }, sky.sun ? STAGE_AMBIENT.day : STAGE_AMBIENT.night);
  lightParticles.draw(worldCtx, { x: camX, y: camY });
  crackedGlass.draw(fxCtx);
  dyingPixels.draw(fxCtx);
  screenMoss.draw(uiCtx);
  drawHUD(uiCtx);
  ink.drawLabel(uiCtx);
  postfx.apply(postCtx);
  drawTeleportFade(postCtx);
  if (isEndingActive()) drawEnding(postCtx);
  layers.composite();
}
function renderHouse() {
  const vw = scaler.vw, vh = scaler.vh;
  layers.clearAll();
  const bgCtx = layers.ctx('bg'), worldCtx = layers.ctx('world'), lightCtx = layers.ctx('light');
  const fxCtx = layers.ctx('fx'), uiCtx = layers.ctx('ui'), postCtx = layers.ctx('post');
  const camX = camera.ix, camY = camera.iy, sky = skyAt(phaseAt(t));
  bgCtx.fillStyle = '#0D0B0A';
  bgCtx.fillRect(0, 0, vw, vh);
  worldCtx.save();
  worldCtx.translate(-camX, -camY);
  setCtx(worldCtx);
  drawHouseWorld(worldCtx, player, () => { setCtx(worldCtx); drawPlayer(player); }, sky);
  drawParticles(worldCtx, { x: camX, y: camY });
  drawWhisper(worldCtx, { x: camX, y: camY });
  drawVoices(worldCtx, 'house', player);            // своё слово — и в доме; чужих здесь нет
  worldCtx.restore();
  hazeOff();
  warmSpots = warmIn(camX, camY, vw, vh);
  setCtx(worldCtx);
  lighting.render(lightCtx, { x: camX, y: camY }, sky.sun ? HOUSE_AMBIENT.day : HOUSE_AMBIENT.night);   // темно: окно, щель двери, огонёк
  lightParticles.draw(worldCtx, { x: camX, y: camY });
  crackedGlass.draw(fxCtx);
  dyingPixels.draw(fxCtx);
  screenMoss.draw(uiCtx);
  drawHUD(uiCtx);
  ink.drawLabel(uiCtx);
  postfx.apply(postCtx);
  drawTeleportFade(postCtx);
  if (isEndingActive()) drawEnding(postCtx);
  layers.composite();
}
function renderUnder() {
  const vw = scaler.vw, vh = scaler.vh;
  layers.clearAll();
  const bgCtx = layers.ctx('bg'), worldCtx = layers.ctx('world'), lightCtx = layers.ctx('light');
  const fxCtx = layers.ctx('fx'), uiCtx = layers.ctx('ui'), postCtx = layers.ctx('post');
  const camX = camera.ix, camY = camera.iy;
  bgCtx.fillStyle = '#0D0B0A';
  bgCtx.fillRect(0, 0, vw, vh);
  worldCtx.save();
  worldCtx.translate(-camX, -camY);
  setCtx(worldCtx);
  player.cold = under.cold; player.ember = under.ember; player.pulse = moss.k > 0.5 ? moss.pulse : 0;
  player.flare = under.flare; player.tug = under.tug; player.steady = under.greeted; player.gust = under.draft;
  drawUnderWorld(worldCtx, camX, camY, vw, vh, player, () => { setCtx(worldCtx); drawPlayer(player); },
    othersToDraw(worldCtx, 'under', camX, camY, vw, vh, coldAt));   // другие странники в трубах
  drawParticles(worldCtx, { x: camX, y: camY });
  drawWhisper(worldCtx, { x: camX, y: camY });
  drawVoices(worldCtx, 'under', player);
  worldCtx.restore();
  hazeOff();
  warmSpots = warmIn(camX, camY, vw, vh);           // в криосклепе огонёк холодный — беречь перу нечего
  ink.drawGroup((c, th) => drawUnderThing(c, th), camX, camY);
  setCtx(worldCtx);
  const lit = lighting.sources, theirs = otherLights('under', camX, camY, vw, vh, coldAt);
  if (theirs.length) lighting.sources = lit.concat(theirs);
  lighting.render(lightCtx, { x: camX, y: camY }, UNDER_AMBIENT * (1 - 0.7 * moss.k));   // в ходе мха (во сне) видно только то, что светит; бока гасит сон (render/mindfx.js)
  lighting.sources = lit;
  lightParticles.draw(worldCtx, { x: camX, y: camY });
  crackedGlass.draw(fxCtx);
  dyingPixels.draw(fxCtx);
  drawUnderFx(fxCtx, vw, vh);                       // иней на стекле — в криосклепе
  // ход мха — сон: по бокам темнота век, за ними — пятна, соты, тоннель, гиперкубы (render/mindfx.js)
  if (moss.k > 0.01) drawMossDream(fxCtx, vw, vh, t, Math.max(0, Math.min(1, (player.x + 6 - MOSS.x0) / (MOSS.x1 - MOSS.x0))), moss.k, moss.pulse, reducedMotion());
  screenMoss.draw(uiCtx);
  drawHUD(uiCtx);
  ink.drawLabel(uiCtx);
  postfx.apply(postCtx);
  drawTeleportFade(postCtx);
  if (isEndingActive()) drawEnding(postCtx);
  layers.composite();
}
// ?dispatch=<id сцены> — проверка руками: канал машиниста — всё по эту сцену сыграно (world/dispatch.js)
{
  const m = /[?&]dispatch=(\w+)/.exec(location.search);
  if (m) { const ids = SCENES.map(s => s.id), k = ids.indexOf(m[1]); if (k >= 0) loadDispatch({ done: ids.slice(0, k + 1), flags: ['talkedOut'] }); }
}
// ?thread — проверка руками: записка из следующего кольца долетает почти сразу (world/thread.js)
if (/[?&]thread\b/.test(location.search)) for (let n = 1; n <= 9; n++) threadState.stay[n] = THREAD_STAY - 120;
// ?at=<id места> — проверка руками: сразу к порогу места (поезд — ?at=train, веха — ?at=br_back), изгородь открыта
{
  const m = /[?&]at=([\w-]+)/.exec(location.search), l = m && locations.find(q => q.id === m[1]);
  if (l) setTimeout(() => { flags.talkedTo.add('jester'); teleportWithFade(l.x + l.w / 2 - 6, l.y + l.h + 5); }, 0);
}
// ?lake (или ?pond) — проверка руками: сразу к восточным мосткам Тёплого озера (world/lake.js), изгородь открыта;
// ?lake=west|isle — к западным мосткам или на остров, ?lake=outlet — к сбросу у завода
{
  const m = /[?&](?:lake|pond)(?:=(\w+))?/.exec(location.search);
  if (m && PIERS.east) setTimeout(() => {
    flags.talkedTo.add('jester');
    const at = m[1] === 'outlet' ? locations.find(l => l.id === 'lake_outlet')?.stand : (PIERS[m[1]] || PIERS.east).stand;
    if (at) teleportWithFade(at.x, at.y);
  }, 0);
}
// ?under — проверка руками: сразу вниз (подвал «Вавилона»; ?under=crypt|church|pit|basement|wd|godot|station|onkalo|kola|bunker|cloud|metro|moss|burrow|kapt|stave|nilometer|colonnade|cathedral|gaslamp|hatch|cellar|carriage|escalator|freezer|isle)
{
  const m = /[?&]under(?:=(\w+))?/.exec(location.search);
  if (m) {
    const spot = { crypt: 'u_up_crypt', church: 'u_up_church', pit: 'u_up_pit', basement: 'u_up_basement', wd: 'u_capsule',
      godot: 'u_godot', station: 'u_car', onkalo: 'u_spiral', kola: 'u_kola', bunker: 'u_screen', cloud: 'u_racks', metro: 'u_cut_metro',
      moss: 'u_up_pithos', burrow: 'u_up_burrow', kapt: 'u_watchman', stave: 'u_up_stave', nilometer: 'u_up_nilometer', colonnade: 'u_up_colonnade', cathedral: 'u_up_cathedral',
      gaslamp: 'u_up_gaslamp', hatch: 'u_up_hatch', cellar: 'u_up_cellar', carriage: 'u_up_carriage',
      escalator: 'u_up_metro', freezer: 'u_up_freezer', isle: 'u_up_sazan' }[m[1]] || 'u_up_pizzeria';
    setTimeout(() => goUnder(spot), 0);
  }
}

// ═══ ХОД С ИНЕРЦИЕЙ ═══
// Клавиши, палец или автоход задают желаемую скорость; настоящая догоняет
// её с разгоном и торможением поверхности под ногами (world/surface.js):
// на льду отпустил — едешь, в песке за краем вязнешь, по тропе чуть быстрее.
let surfName = 'ground', stumbling = false;
function stopHero() { player.vx = 0; player.vy = 0; }
// у костра земля в золе: ближе 40 точек к огню
let fireLoc;
function nearFire() {
  if (fireLoc === undefined) fireLoc = locations.find(l => l.id === 'campfire') || null;
  return !!fireLoc && Math.hypot(player.x + 6 - (fireLoc.x + 18), player.y + 23 - (fireLoc.y + 20)) < 40;
}
function heroStep(dvx, dvy, drift = false) {
  const S = SURF[surfName];
  const cur = Math.hypot(player.vx, player.vy), want = Math.hypot(dvx, dvy);
  const rate = want > 0.01 && want >= cur - 0.01 ? S.accel * startK(surfName) : S.decel;   // тронуться труднее (world/surface.js startK)
  const ex = dvx - player.vx, ey = dvy - player.vy, el = Math.hypot(ex, ey);
  if (el <= rate) { player.vx = dvx; player.vy = dvy; }
  else { player.vx += ex / el * rate; player.vy += ey / el * rate; }
  if (want < 0.01 && Math.hypot(player.vx, player.vy) < 0.03) { stopHero(); return 0; }
  const ox = player.x, oy = player.y;
  if (house.active) { houseMove(player, player.vx, player.vy); dustStep(player.x + 6, player.y + 23, !house.boots); }   // пол в пыли: шаг — след; босой, пока ботинки у порога
  else if (under.active) underMove(player, player.vx, player.vy);
  else tryMove(player, player.vx, player.vy, locations, {
    canLeaveSettlement: canLeaveSettlement(), onLock: lockHint,
  });
  // упёрся — скорость по этой оси гаснет до того, что вышло на деле
  const mx = player.x - ox, my = player.y - oy;
  if (Math.abs(mx - player.vx) > 0.01) player.vx = mx;
  if (Math.abs(my - player.vy) > 0.01) player.vy = my;
  const sp = Math.hypot(mx, my);
  if (sp > 0.05) {
    // сносит лентой, а сам стоит — не разворачивается (world/feedPull.js)
    if (!drift) {
      if (mx > 0.15) player.dir = 1; else if (mx < -0.15) player.dir = -1;
      // куда смотрит (sprites/player.js): две плоскости — вверх спиной к зрителю, вниз лицом;
      // вбок и по диагонали — в той, в какой был (слово автора 29.10: без боковых)
      if (Math.abs(my) > Math.abs(mx) * 1.15) player.face = my < 0 ? 'N' : 'S';
      // а куда шёл — по четырём сторонам: лента помнит, стоит ли он спиной к краю (world/feedPull.js)
      if (Math.abs(my) > Math.abs(mx) * 1.15) player.head = my < 0 ? 'N' : 'S';
      else if (Math.abs(mx) > Math.abs(my) * 1.15) player.head = mx > 0 ? 'E' : 'W';
    }
    events.emit(E.PLAYER_MOVE, player);
    touchMoonThread(player.x + 6, player.y + 23);   // перешагнул нить Лунного — дрожит
    if (t % 8 === 0 && surfName !== 'ice' && surfName !== 'swamp' && surfName !== 'water' && surfName !== 'moss') footstepDust(player.x, player.y);
    // след: из лужи — мокрый; в гари и у костра из-под ноги встаёт пепел
    // (под землёй следы остаются в пыли — render/underside.js)
    const kind = under.active || house.active ? null : wetKind(S.print);
    if (kind !== null && addFootprint(player.x, player.y, kind)) {
      if (kind === 'wet') usedWet();
      if (surfName === 'ash' || nearFire()) ashPuff(player.x + 6, player.y + 23, sp);
    }
  }
  return sp;
}

// ═══ EPOCH TITLE CARD ═══
function updateGame() {
  updateTeleportFade();
  if (stepCut()) { stopHero(); return; }             // склейка по двери: перо переписывает кадр — мир и странник ждут
  // походка (world/gait.js): шаг — по пройденному за прошлый тик пути, только когда правят;
  // остановка, оборот к player.face, оступился — позой (sprites/player.js)
  stepGait(player, { stepping: !player.still, surf: surfName, trip: house.active || under.active ? null : stumble.pose(), reduced: reducedMotion(),
    air: house.active || under.active || stage.active ? 0 : 1 });   // под крышей и под землёй ветра мира нет
  // на сцене: всё, что перехватило клавиши (бумага, карта, опись), требует нового шага, чтобы встать
  if (isFrozen()) { if (stage.active) stageArmed = false; stopHero(); updateBrainrot(player); return; }
  if (!state.is('game')) { if (stage.active) stageArmed = false; stopHero(); return; }
  if (isMapOpen()) { if (stage.active) stageArmed = false; stopHero(); return; }   // карта открыта — стрелки двигают лист, не героя
  if (stage.active) {
    // на сцене не ходят: ← → (A D), шаг пальцем — встать и уйти; ↑ (W) — повернуться к залу, ↓ (S) —
    // снова к нам. Тап — не шаг: тап выше и ниже фигуры поворачивает (щелчок — ниже, onClick)
    const mv = input.getMove(), tc = input.touch;
    const drag = !!(tc && (tc.moved || Date.now() - tc.startT > 280));
    const side = mv.active && Math.abs(mv.x) > 0.01, turn = mv.active && !side ? (mv.y < 0 ? 1 : -1) : 0;
    if (!mv.active && !drag) stageArmed = true;               // клавиша, зажатая ещё в городке или над бумагой, не действует: нужен новый шаг
    else if (stageArmed && !teleportFade.dir) {
      if (side || drag) leaveStage();
      else if (turn) faceHall(turn > 0);
    }
    stopHero(); player.moving = false; player.still = true;
    updateWorldSystems(); return;
  }
  // в лодке (world/boat.js): ход заперт — лодка идёт сама; причалила — на мостки
  if (riding()) { if (stepRide(player) === 'done') landBoat(); updateWorldSystems(); return; }
  stepRide(player);                                  // круги за кормой расходятся и у стоящей
  // вылезает наверх (world/climbOut.js): ход заперт; шаг — сразу дойти до порога
  if (climb.on) { stepClimb(player, input.getMove().active || !!input.getHeldTouch()); updateWorldSystems(); return; }
  stepClimb(player);                                 // люк за вышедшим затягивается
  // в пифосе (world/pithosLie.js): ход заперт — подходит, садится, вползает; лёжа шаг — вылезти
  if (lie.on) {
    if (lie.phase === 'in' && (input.getMove().active || input.getHeldTouch())) wantOut();
    const ev = stepLie(player);
    if (ev === 'in') { if (dispatchPlaying()) pithosMenuWait = true; else openPithosMenu(); }   // обмен ещё идёт — меню после него
    updateWorldSystems(); return;
  }
  const fell = under.active || house.active ? false : stumble.update(player);   // полотно ровное — под землёй и дома не оступишься
  if (fell && !stumbling) startleRavens(player.x + 6, player.y + 22, 150);   // упал — вороны в округе взлетают
  stumbling = fell;
  if (fell) { stopHero(); updateWorldSystems(); return; }   // оступился — шаг пропал
  surfName = house.active ? 'path' : under.active ? surfaceUnder(player.x + 6, player.y + 23) : surfaceAt(player.x + 6, player.y + 24, locations);   // дома — доски
  const S = SURF[surfName];

  // желаемая скорость: палец (держат), клавиши, автоход к цели
  const held = input.getHeldTouch();
  const move = input.getMove();
  let dvx = 0, dvy = 0, steering = false;
  if (held) {
    const pos = input.screenToWorld(held.x, held.y, camera);
    const hdx = pos.x - (player.x + 6), hdy = pos.y - (player.y + 10), hd = Math.hypot(hdx, hdy);
    player.auto = false; player.walkTo = null;
    if (hd > 8) { const spd = WALK * S.max; dvx = hdx / hd * spd; dvy = hdy / hd * spd; steering = true; }
  } else if (move.active) {
    const spd = (input.isDown('sprint') ? RUN : WALK) * S.max;
    dvx = move.x * spd; dvy = move.y * spd; steering = true;
    player.auto = false; player.walkTo = null;
  } else if (player.auto) {
    // путь с поворотами (изнанка): дошёл до поворота — бери следующий
    while (player.path && player.path.length && Math.hypot(player.tx - player.x, player.ty - player.y) < 3) {
      const w = player.path.shift(); player.tx = w.x - 6; player.ty = w.y - 23;
    }
    const last = !(player.path && player.path.length);
    const dx = player.tx - player.x, dy = player.ty - player.y, dist = Math.hypot(dx, dy);
    if (dist < 2 && last) {
      player.auto = false;
      stopHero();
      // Check if we arrived at a location: та, к которой шли, — если
      // дошли до её порога; иначе ближайшая. Шли просто по земле — меню
      // не открываем: мимо вещи можно пройти, не останавливаясь.
      const want = player.walkTo, intent = player.walkIntent;
      player.walkTo = null; player.walkIntent = null;
      if (want && (want.under || want.net || want.house)) openThing(want, intent);   // вещь изнанки, дома, записка: путь вёл к ней
      else {
        const spot = want && lookSpot(want);
        const atWant = want && Math.abs(player.x - spot.x) < 4 && Math.abs(player.y - spot.y) < 4;
        const loc = atWant ? want : (want ? findLocationAt(player.x, player.y, locations) : null);
        if (loc) lookAfterPause(loc, intent);
      }
    } else {
      // подход с торможением: успеть встать там, куда шли (v² = 2·a·s), и на льду тоже;
      // на повороте пути не тормозим
      const spd = last ? Math.min(WALK * S.max, Math.sqrt(2 * S.decel * Math.max(0, dist - 1)) + 0.15) : WALK * S.max;
      dvx = dx / dist * spd; dvy = dy / dist * spd; steering = true;
    }
  }
  // тише едешь (world/ravens.js): принявшему ставку шаг к стае — крадучись; бег (Shift) — бег на любой земле;
  // сторож поднял голову — автоход встаёт, как у изгороди (клик, сделанный под взглядом, — уже шаг)
  player.running = !held && move.active && input.isDown('sprint');
  if (ravenNews.look) {
    ravenNews.look = false;
    if (player.auto && !house.active && !under.active) { player.auto = false; player.walkTo = null; player.path = null; dvx = 0; dvy = 0; steering = false; }
  }
  if (steering && !house.active && !under.active) { const k = ravenHush(player.x + 6, player.y + 22, dvx, dvy, player.running); dvx *= k; dvy *= k; }
  if (steering && !house.active && !under.active && !stage.active) { const k = slopeK(player.x + 6, player.y + 23, dvx, dvy); dvx *= k; dvy *= k; }
  // ЛЕНТА ТЯНЕТ (world/feedPull.js): у края брейнрот сносит наружу — тем слабее, чем меньше
  // подыгрываешь; всегда медленнее шага. Покой лечит (brainrot.js). Только за изгородью,
  // а за изгородь — только с пропуском Шута.
  let drift = false;
  if (!house.active && !under.active && canLeaveSettlement()) {
    // автоход тормозит к точке: в пути торможения (v²/2a, на льду — длинном) лента не тянет вовсе —
    // не проскочить. Цена: короткий тап по льду тянет меньше, чем зажатая клавиша. Тянуть «только
    // вбок» нельзя: лента всегда наружу, её боковая доля сводит с линии, ходок мажет мимо точки
    // и на льду выкатывается к краю (сверка 24.10: шесть тапов из шести — в падение)
    const v2 = player.vx * player.vx + player.vy * player.vy;
    const arriving = player.auto && !(player.path && player.path.length) && Math.hypot(player.tx - player.x, player.ty - player.y) < 10 + v2 / (2 * Math.max(0.005, S.decel));
    // стоит в чужой (или своей) вмятине — тянет, как стоящего спиной к краю; покой прежний (world/stands.js)
    const back = !steering && standBack(player.x + 6, player.y + 23);
    let [pdx, pdy] = arriving ? [0, 0] : pullVector(player.x + 6, player.y + 23, brainrotLevel(), WALK * S.max, dvx, dvy, back || player.head || player.face, inBrainrotLoop());
    // стоящего лента ползёт, пока покой не набрался: к пяти секундам — ни на точку (ревью 24.10:
    // иначе сидящий у картинки позёмки съезжал и падал)
    if (!steering) { const c = Math.max(0, 1 - 2 * calmOf()); pdx *= c; pdy *= c; }
    // снос — только то, что объясняет лента; скольжение по льду с разгона — ещё ход
    if (pdx || pdy) { drift = !steering && Math.sqrt(v2) <= Math.hypot(pdx, pdy) + 0.05; dvx += pdx; dvy += pdy; }
  }
  const sp = heroStep(dvx, dvy, drift);
  player.moving = steering || (sp > 0.05 && !drift);   // снос лентой — не ходьба: стоящий стоит
  player.still = !steering;
  stepApproach(steering, sp);

  updateWorldSystems();
}

// УКЛОН (слово автора 23.11: походка «более относительно к местности»): шаг по рельефу —
// в гору медленнее (крутой склон — почти вдвое), под гору чуть легче. Высота — та же, что рисует
// штрих (world/relief.js heightAt); уклон берётся вдоль желаемого хода, на ±6 точек. Автоход под
// гору не разгоняется — иначе торможение к цели (v² = 2·a·s) не успевает.
function slopeK(x, y, dvx, dvy) {
  const v = Math.hypot(dvx, dvy);
  if (v < 0.01) return 1;
  const ux = dvx / v, uy = dvy / v;
  const g = (heightAt(x + ux * 6, y + uy * 6) - heightAt(x - ux * 6, y - uy * 6)) / 12;
  const k = g > 0 ? Math.max(0.55, 1 - 0.6 * g) : Math.min(1.12, 1 - 0.25 * g);
  return player.auto ? Math.min(1, k) : k;
}

// Camera + all per-frame world systems. Shared by the normal movement
// path and the held-finger walk branch above.
function updateWorldSystems() {
  if (stage.active) {                       // сцена: своя декорация; меньше кадра — посередине
    camera.release(); resetStill();
    camera.follow(player.x + 6, player.y + 10);
    camera.update();
    const vw = scaler.vw, vh = scaler.vh;
    camera.x = DW <= vw ? (DW - vw) / 2 : Math.max(0, Math.min(camera.x, DW - vw));
    camera.y = DH <= vh ? (DH - vh) / 2 : Math.max(0, Math.min(camera.y, DH - vh));
    updateZone('house');                    // тихо, как в комнате: улица осталась за шторкой
    updateParticles();
    return;
  }
  if (house.active) {                       // дом: своя карта; меньше кадра — посередине
    camera.release(); resetStill();
    camera.follow(player.x + 6, player.y + 10);
    camera.update();
    const vw = scaler.vw, vh = scaler.vh, hc = houseCam(vw, vh, camera.x, camera.y);
    camera.x = hc.x; camera.y = hc.y;
    if (houseShift.x || houseShift.y) {       // после склейки по двери комната съезжает на середину: плавно, без рывка
      const u = Math.min(1, ++houseShift.t / houseShift.n), k = 1 - u * u * (3 - 2 * u);
      camera.x += houseShift.x * k; camera.y += houseShift.y * k;
      if (u >= 1) houseShift.x = houseShift.y = 0;
    }
    updateZone('house');
    if (!redNoon.active) updateIdle(player.moving);
    updateParticles();
    return;
  }
  if (under.active) {                       // изнанка: своя карта, мира сверху здесь нет
    camera.release(); resetStill();
    camera.follow(player.x + 6, player.y + 10);
    camera.update();
    camera.clampToWorld(UW, UH);
    updateZone('under');
    if (!redNoon.active) updateIdle(player.moving);
    updateParticles();
    return;
  }
  // СКРОЛЛ: лента замкнута — кольцо девять повторяется по вертикали
  if (inBrainrotLoop()) {
    // петля — вокруг места входа (СКРОЛЛ стоит по своему месту клетки, не обязательно против городка)
    const L0 = loopBand ? loopBand.y0 : TOWN.y1 + ringD(9, 24), L1 = loopBand ? loopBand.y1 : TOWN.y1 + ringD(9, 184);
    if (player.y > L1) { player.y -= (L1 - L0); player.ty = player.y; shiftGait(player, 0, -(L1 - L0)); }   // шов петли — не прыжок для походки
    else if (player.y < L0) { player.y += (L1 - L0); player.ty = player.y; shiftGait(player, 0, L1 - L0); }
  }
  // «Сел — кадр встал»: сидящему кадр ставится; постоявшему у вещи 2,5 с — подбирается (world/stillFrame.js);
  // шаг — отпускает, камера снова следит. За бумагой счёт ждёт: сюда доходит только игра
  const seat = seatFrame();
  const held = seat || stepStill(player.moving, player.x + 6, player.y + 10, scaler.vw, scaler.vh, stillPick,
    NO_STILL || riding() || lie.on || climb.on || redNoon.active || inBrainrotLoop());
  if (seat) resetStill();
  if (held) camera.hold(held.x, held.y); else camera.release();
  camera.follow(player.x + 6, player.y + 10);
  camera.lookUp(LANDMARKS || (LANDMARKS = locations.filter(l => l.archDraw && (l.archLandmark || l.h > 150))), player.x + 6, player.y + 24);   // у доминанты и высокой постройки — взгляд вверх
  camera.update();
  camera.clampToWorld(MW, MH);

  // Check for lore pickup
  if (!redNoon.active) checkLorePickup(player);
  // нить «куда дальше»: из следующего кольца ветром прилетает лист (world/thread.js)
  if (!redNoon.active) {
    const ev = stepThread(player, flags.walked, dispatchPlaying() || riding() || isInSettlement(player.x + 6, player.y + 23));
    if (ev) { showLore(ev.text); playPickup(); pickupSparkle(ev.x, ev.y); saveNow(); }
  }
  // барьер края: подсказка под ногами, если уткнулся в стену / скалу / заросли (world/edgeBarrier.js)
  if (player.moving && _t % 30 === 0) { const bh = barrierHint(player.x + 6, player.y + 24); if (bh) sayUnderfoot(bh); }
  // костёр Шута у кольца огня: огонь держит край; ночью — колпак над огнём (world/jesterFire.js)
  { const jv = stepJesterFire(player, t, !player.moving); if (jv && jv.hint) sayUnderfoot(jv.hint); if (jv && jv.bell) playTone(1318.5, 1.4, 'sine', 0.022); }
  // за огнём, незадолго до падения, — W ещё раз: носится вокруг, как собачка; упал — встал как вкопанный (world/edgeJester.js)
  { const ev = stepEdgeJester(player); if (ev && ev.say) announce(ev.say); }   // строка на экране — drawEdgeJesterLine; чтецу — вслух
  // народ мира: постоял у таблички — голос говорит по фразе (world/folk.js)
  if (!redNoon.active && !dispatchPlaying()) { const v = stepFolk(player, t); if (v && v.once) saveNow(); }
  // жители: перепись за спиной, сад, келья, стук обходчика (world/folkResidents.js)
  for (const e of stepResidents(player, t, locations, redNoon.active || dispatchPlaying() || riding())) {
    if (e.say) { sayUnderfoot(e.say); saveNow(); }
    if (e.tone) playTone(e.tone[0], e.tone[1], 'sine', e.tone[2]);
  }

  // тихое подаёт голос: вещь в тени рядом — шорох или скрип с её стороны (world/quietSound.js)
  if (_t % 12 === 0) { stepQuietVoices(); stepNoonPaper(); }

  // Update world-level systems
  updateJester(camera);
  updateProximity(player, locations);
  updatePets();
  // край и брейнрот — только за изгородью, а за изгородь — только с пропуском Шута (слово автора):
  // если бы до разговора с Шутом кто-то и оказался в пустыне — она для него ещё просто вечер
  if (canLeaveSettlement()) {
    updateEdges(player); updateBrainrot(player);
    // «Стоянка на двоих»: простоял до покоя и шагнул назад — вмятина (calmOf только читается); легла — в сохранение
    if (stepStands(player.x + 6, player.y + 23, { active: !isFrozen() && !inBrainrotLoop(), still: player.still === true, moving: player.moving === true, level: brainrotLevel(), calm: calmOf() })) saveNow();
  }
  if (_t % 30 === 0) { const k = walkedKey({ x: player.x + 6, y: player.y + 23 }); if (k) flags.walked.add(k); checkWalkGates(); stepMail(player.x + 6, player.y + 23); stepOpis(ringAt(player.x + 6, player.y + 23)); }   // обмер — ногами; врата по пройденному; створка окна
  stepAttention(player, locations, player.still, MUTE_ATTEND);   // постоять у вещи — тоже внимание (и у молчащей вещи слоя)
  if (_t % 15 === 0) quietGazeId = nearestQuietId();   // ближняя тихая вещь: ей — взгляд (render/quiet.js)
  updateMonsters(player);
  updateZone(getZone(player.x, player.y));
  if (!redNoon.active) updateIdle(player.moving, ringAt(player.x + 6, player.y + 24) >= RINGS);   // слова ленты — только у ленты
  // канал «странник — терминал»: у поезда и у вехи (world/dispatch.js); сыграна сцена — сохранить
  { const ev = stepDispatch({ x: player.x + 6, y: player.y + 23 }, locations, isMapOpen(), !player.moving && player.still !== false);
    if (ev) { dispatchEvent(ev, announce); if (ev.end) { saveNow(); if (pithosMenuWait && lie.on && lie.phase === 'in') { pithosMenuWait = false; openPithosMenu(); } } } }
  stepDispatchStrip();
  if (stepClauses(player, !redNoon.active && !inBrainrotLoop())) saveNow();   // «Последний пункт»: строка на ходу; сказанная правда (жребий, погода) — сразу в сохранение
  checkWhisper(player, locations, skyAt(phaseAt(t)).moon > 0.5 ? litAt : null);   // ночью — только у света
  // будка с телефоном возвращает сказанное вернувшемуся (world/aftermath.js): шёпот по случаю; ночью — как все, только у света
  { const w = phoneReturn(player, player.still === true && !player.moving);
    if (w && (skyAt(phaseAt(t)).moon <= 0.5 || litAt(w.x, w.y + 10)) && sayAt(w.text, w.x, w.y)) phoneAnswered(); }
  updateParticles();
  updateWeather(getZone(player.x, player.y));
  updateCrackTriggers(player);
  updatePotemkin(player, locations, isFrozen());

  if (t % 3 === 0 && FIRE) fireEmber(FIRE.x + 25, FIRE.y + 15);
}

// ═══ LOOP: ровный шаг ═══
// Мир считается шагами по 1/60 с, сколько бы кадров ни давал экран: на 120 Гц
// он не бежит вдвое быстрее, на 30 Гц не ползёт вдвое медленнее, и «не чаще
// раза в 120 с» остаётся 120 секундами. Кадр рисуется, когда прошёл хотя бы
// один шаг; вкладка спала — долг не копим (не больше 4 шагов за кадр).
const STEP = 1000 / 60, SLACK = 2, MAX_STEPS = 4;
let lastNow = 0, acc = 0;
// ?perf — замер цены кадра (ROADMAP Г7): сколько миллисекунд уходит на шаги мира и рисунок кадра;
// строка — в счёте стрима (?stream&perf), её читает харнесс
const PERF = typeof location !== 'undefined' && /[?&]perf\b/.test(location.search);
const PF = [];
let BOOT_MS = 0;                               // от открытия страницы до первого кадра: загрузка и сборка мира
function perfLine() {
  if (!PF.length) return '';
  const a = PF.slice().sort((x, y) => x - y), q = k => a[Math.min(a.length - 1, Math.floor(a.length * k))];
  return `КАДР: медиана ${q(0.5).toFixed(1)} мс · 95% ${q(0.95).toFixed(1)} · 99% ${q(0.99).toFixed(1)} · макс ${a[a.length - 1].toFixed(1)} · дольше 16,7: ${PF.filter(v => v > 16.7).length} из ${PF.length} · СТАРТ ${Math.round(BOOT_MS)} мс`;
}
function loop(now) {
  if (PERF && !BOOT_MS) BOOT_MS = performance.now();
  requestAnimationFrame(loop);
  const pf0 = PERF ? performance.now() : 0;
  if (typeof now !== 'number') now = performance.now();
  if (!lastNow) lastNow = now;
  acc += Math.min(250, Math.max(0, now - lastNow));
  lastNow = now;
  if (acc < STEP - SLACK) return;              // экран чаще 60 Гц — этот кадр пропускаем
  let n = 0;
  while (acc >= STEP - SLACK && n < MAX_STEPS) {
    tick();
    updateGame();
    stepFx();
    acc -= STEP;
    n++;
  }
  if (n === MAX_STEPS && acc > STEP) acc = 0;
  render();
  if (PERF) { PF.push(performance.now() - pf0); if (PF.length > 1800) PF.shift(); }
}

// ═══ ENTRY → GAME ═══
// «FALL IN» — сразу пробуждение: табло клавиш перед ним снято (слово автора 18.11 — вайб).
// Вход — жест странника, resumeAudio() остаётся в правилах автовоспроизведения. Тот же тап
// не уходит в мир: веки пробуждения (#wakelids) лежат поверх и ловят его.
let quietStart = false;
function startGame() {
  const gw = document.getElementById('gw');
  gw.classList.add('on');
  gw.style.opacity = '1'; // force visible
  state.transition('game');
  showCursor();
  resumeAudio();
  startAmbient();
  startNet().then(refreshNetUI, () => {});         // есть ли кто ещё в мире — мир от ответа не ждёт
  // треки (ardet-tracks.js подключается страницей до бандла):
  // жест входа разблокирует звук, заставка играет целиком,
  // затем эфир — трек текущей зоны.
  if (window.ArdetAudio) {
    window.ArdetAudio.unlock();
    window.ArdetAudio.playOnce('title');
  }
  if (!quietStart) wakeFx();                       // лист обновился под рукой (ui/liaison.js) — странник не засыпал
  // Touch devices have no M key — give them an on-screen map button.
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    const mb = document.getElementById('map-btn');
    if (mb) {
      mb.classList.add('on');
      mb.addEventListener('click', () => toggleWorldMap());
    }
    const ib = document.getElementById('inv-btn');   // опись найденного (ui/inventory.js)
    if (ib) ib.classList.add('on');
  }
}

// похмельная прогрузка: мир всплывает в фокус, веки моргают, тело шатает и трясёт,
// а мир собирается, как цифра после сбоя (вход в мир и пробуждение после падения).
// Первое пробуждение странника — целиком, двадцать четыре секунды (слово автора 23.11:
// «дольше пробуждение»; было пятнадцать); дальше — девять (было шесть), и проснуться
// можно сразу: клавиша или клик (weave/ROADMAP И4). Сроки — те же, что в style.css (#gw.wake)
const WAKE_FULL = 24, WAKE_SHORT = 9;
let wakeUp = null;                                   // проснуться сейчас — пока идёт короткое
function wakeFx() {
  const gw = document.getElementById('gw');
  if (!gw || document.getElementById('wakelids')) return;
  const short = wokeOnce, dur = short ? WAKE_SHORT : WAKE_FULL;
  wakefx.start(WAKE_FULL / dur);
  gw.classList.add('wake');
  gw.classList.toggle('short', short);
  const lids = document.createElement('div');
  lids.id = 'wakelids';
  lids.classList.toggle('short', short);
  // без подписи: пробуждение говорит само
  document.body.appendChild(lids);
  const timer = setTimeout(() => {
    gw.classList.remove('wake', 'short'); lids.remove();
    wakeUp = null; wokeOnce = true;
  }, dur * 1000 + 600);
  if (!short) return;
  // проснуться: муть и шатание сходят за полсекунды с того места, где были, веки уходят
  wakeUp = () => {
    wakeUp = null;
    clearTimeout(timer);
    wakefx.skip();
    const cs = getComputedStyle(gw);
    gw.style.filter = cs.filter; gw.style.transform = cs.transform;
    gw.classList.remove('wake', 'short');
    void gw.offsetWidth;
    gw.style.transition = 'filter .5s ease-out, transform .5s ease-out';
    gw.style.filter = 'none'; gw.style.transform = 'none';
    lids.style.transition = 'opacity .35s ease-out'; lids.style.opacity = '0'; lids.style.pointerEvents = 'none';
    setTimeout(() => { gw.style.transition = ''; gw.style.filter = ''; gw.style.transform = ''; lids.remove(); }, 600);
  };
  lids.addEventListener('pointerdown', () => wakeUp && wakeUp());
}
// клавиша будит (сама клавиша — шаг, карта — делает своё: проснулся и пошёл)
document.addEventListener('keydown', e => {
  if (wakeUp && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) wakeUp();
});
// упал за краем — проснулся дома: на краю кровати, ботинки у порога (канон: «пробуждение дома»)
// пробуждение — без текста, но со следами падения (слово автора 28.10): строка внизу уходит,
// трещины экрана остаются (render/metaFx.js); подписи падения в доме нет — оверлей там не рисуется
events.on('brainrot.recover', () => { resetEdgeJester(); markReturned(); hideLore(); if (NO_HOUSE) return; intoHouse(WAKE.x, WAKE.y, true); wakeFx(); });

let entryDone = false;
{ // оттиск сборки на заставке — сверка «что реально задеплоено»
  const bs = document.getElementById('build-stamp');
  if (bs) bs.textContent = 'оттиск ' + (window.ARDET_BUILD || 'локальный');
}

const entryEnter = () => {
  if (entryDone) return; entryDone = true;
  document.getElementById('entry').style.display = 'none';
  // мобильная версия: жест входа — единственный шанс на фуллскрин
  const mob = !!window.ARDET_MOBILE || 'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0;
  if (mob && window.ArdetFS) window.ArdetFS.enter();
  if (mob) document.documentElement.classList.add('m');
  startGame();
};
// заглавная — картина автора и «fall in» среди птиц (ui/title.js)
initTitle({ onGo: entryEnter });

// Fallback removed: canvas click handler already dispatches. Keeping #gw
// click listener caused double-dispatch (canvas → #gw bubble), which
// flashed the menu open+closed on the same click.

// Enter — сказать вслух: услышат те, кто рядом. Ловится раньше всех (capture): окно
// осмотра, бумажка и карта закрываются тем же Enter — тогда говорить не о чем
window.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.repeat || !net.on || !state.is('game') || loreActive() || isMapOpen()) return;
  if (openNetInput('say')) e.preventDefault();
}, true);

// Бумажка внизу: пробел / enter / esc — допечатать, потом убрать
document.addEventListener('keydown', e => {
  if (!loreActive() || !state.is('game')) return;
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') dismissLore();
});

// Touch: walk toward clicked point
input.onClick(({ clientX, clientY, originalEvent, intent }) => {
  if (originalEvent) originalEvent.stopPropagation();
  if (state.is('menu')) { hideMenu(); return; }
  if (state.is('look') || state.is('dialogue')) return;
  if (!state.is('game')) return;
  // Lore popup eats the first click: dismiss, don't walk
  if (loreActive()) { dismissLore(); return; }   // первый клик допечатывает, второй убирает

  if (lie.on) { if (lie.phase === 'in') openPithosMenu(); return; }   // в пифосе щелчок — меню лежащего
  if (climb.on || riding()) return;               // вылезает, плывёт — щелчок подождёт
  const pos = input.screenToWorld(clientX, clientY, camera);
  player.walkIntent = intent || null;              // правая кнопка: дойти и использовать
  if (house.active) { walkHouse(pos.x, pos.y); return; }
  if (stage.active) {
    // щелчок по самому страннику — встать; прямо над ним — повернуться к залу, прямо под ним — к нам;
    // по зрителю, задникам, мыслям и прочему — только перевести угольки
    const col = Math.abs(pos.x - (player.x + 6)) < 12;
    if (col && Math.abs(pos.x - (player.x + 6)) < 9 && pos.y > player.y - 2 && pos.y < player.y + 26) leaveStage();
    else if (col && pos.y <= player.y - 2) faceHall(true);
    else if (col && pos.y >= player.y + 26) faceHall(false);
    else lookClick = { x: pos.x, y: pos.y, t };
    return;
  }
  if (under.active) { walkUnder(pos.x, pos.y); return; }
  player.path = null;
  if (netClick(pos.x, pos.y, 'surface')) return;   // другой странник, записка на земле
  const loc = findLocationAt(pos.x, pos.y, locations);
  if (loc) approach(loc);
  else {
    player.tx = pos.x;
    player.ty = pos.y;
    player.moving = true;
    player.auto = true;
    player.walkTo = null;
  }
});

// к вещи: дойти пешком (см. «ПОДОЙТИ И ПОСМОТРЕТЬ» выше); у неё — её дело
// (одно действие — сразу, больше — меню; ui.js openThing)
// ПОДОЙТИ И ПОСМОТРЕТЬ (слово автора 23.11: «нужно, чтобы путник подходил ближе во время осмотра
// для умиротворяющего эффекта. сейчас диалоговое окно появляется издалека»). Прежде близкий клик
// мигал к порогу и сразу открывал окно; теперь странник всегда идёт сам — к месту чуть ближе
// порога (до 14 точек к вещи, пока не упрётся в твёрдое), встаёт, поднимает голову к вещи и
// только через полсекунды покоя открывается окно. Тронулся за это время — окно не откроется.
// Упёрся по дороге (вещь за спиной, обходить нечем) — тогда, как прежде, шаг-мигание к порогу.
const LOOK_PAUSE = 32, STUCK_T = 40;
let lookWait = null, stuckT = 0;
function lookSpot(loc) {
  if (loc.stand) return { x: loc.stand.x, y: loc.stand.y };   // у воды место, где стоят, задано (world/landforms.js)
  const x = loc.x + loc.w / 2 - 6, y = loc.y + loc.h + 5;
  let d = 0;
  while (d < 14 && !isBlocked(x, y - d - 2, locations)) d += 2;
  return { x, y: y - d };
}
function lookAfterPause(loc, intent) {
  stopHero();
  if (loc.y + loc.h <= player.y + 23) player.face = 'N';   // вещь впереди-выше — лицом к ней, спиной к нам
  lookWait = { loc, intent, until: t + LOOK_PAUSE };
}
function stepApproach(steering, sp) {
  if (lookWait && (steering || player.auto)) lookWait = null;   // пошёл дальше — смотреть раздумал
  if (lookWait && t >= lookWait.until) { const w = lookWait; lookWait = null; arriveAt(w.loc, w.intent); }
  // автоход к вещи упёрся (стена между ним и порогом) — шаг-мигание, как прежде
  stuckT = player.auto && player.walkTo && !player.walkTo.under && !player.walkTo.net && !player.walkTo.house && steering && sp < 0.05 ? stuckT + 1 : 0;
  if (stuckT > STUCK_T) {
    const loc = player.walkTo, intent = player.walkIntent;
    stuckT = 0; player.auto = false; player.walkTo = null; player.walkIntent = null; stopHero();
    const s = lookSpot(loc);
    teleportWithFade(s.x, s.y, () => arriveAt(loc, intent));
  }
}
// через озеро — только лодкой: с острова водозабора к берегу (и наоборот) путь ведёт к своим мосткам
function acrossWater(loc) {
  if (!PIERS.isle) return loc;
  const here = onIsle(player.x + 6, player.y + 23);
  if (here && !loc.isle) return PIERS.isle.loc;
  if (!here && loc.isle) {
    const fx = player.x, fy = player.y, d = P => Math.hypot(P.stand.x - fx, P.stand.y - fy);
    return (d(PIERS.east) <= d(PIERS.west) ? PIERS.east : PIERS.west).loc;
  }
  return loc;
}
function approach(loc) {
  loc = acrossWater(loc);
  const px_ = loc.x + loc.w / 2 - 6;
  const py_ = loc.y + loc.h + 5;
  // Block click-routing to locations whose access point is outside the
  // locked starting area (e.g. Pizzeria sits at the highway border).
  // Otherwise a near-click would teleport the player out of the zone
  // and movement would jam against the boundary.
  if (!canLeaveSettlement() && !isInSettlement(px_, py_)) { lockHint(); return; }
  const spot = lookSpot(loc);
  const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
  const intent = player.walkIntent;
  lookWait = null;
  if (dist < 3) arriveAt(loc, intent);              // уже стоишь у вещи — сразу её дело
  else {
    player.tx = spot.x;
    player.ty = spot.y;
    player.moving = true;
    player.auto = true;
    player.walkTo = loc;
  }
}
function arriveAt(loc, intent = null) {
  flags.visited.add(loc.id);
  events.emit(E.LOCATION_VISIT, loc);
  openThing(loc, intent);
}

// вещь под рукой — для E и F: ближняя, не дальше пары шагов (дома и в изнанке — вещи
// своего полотна, наверху — места и записки на земле)
const HAND = 60;
function thingAtHand() {
  if (stage.active) return null;                     // на сцене руки пусты: встать — шагом
  const fx = player.x + 6, fy = player.y + 23;
  // от ног до вещи: до её прямоугольника вместе с местом, где у неё стоят
  const reach = (l, ax, ay) => {
    const x0 = Math.min(l.x, ax), x1 = Math.max(l.x + l.w, ax), y0 = Math.min(l.y, ay), y1 = Math.max(l.y + l.h, ay);
    return Math.hypot(Math.max(x0 - fx, 0, fx - x1), Math.max(y0 - fy, 0, fy - y1));
  };
  let best = null, bd = HAND, ba = Infinity;
  const take = (th, d, kind) => {
    const a = th.w * th.h;
    if (d < bd || (d === bd && a < ba)) { best = { th, kind }; bd = d; ba = a; }   // вплотную к двум — меньшая: табличка важнее дома
  };
  if (house.active) for (const th of houseThings(!skyAt(phaseAt(t)).sun)) take(th, reach(th, th.at[0], th.at[1]), 'house');
  else if (under.active) for (const th of thingsNow()) take(th, reach(th, th.at[0], th.at[1]), 'under');
  else {
    for (const l of locations) take(l, l.stand ? reach(l, l.stand.x + 6, l.stand.y + 23) : reach(l, l.x + l.w / 2, l.y + l.h + 28), 'surface');
    if (net.on) for (const n of notesIn(fx - HAND, fy - HAND, fx + HAND, fy + HAND)) take({ x: n.x - 3, y: n.y - 2, w: 6, h: 4, note: n }, Math.hypot(n.x - fx, n.y - fy), 'note');
  }
  return best;
}
// E — осмотреть, F — использовать то, что под рукой (weave/ROADMAP И3); в меню и в окне
// осмотра те же клавиши ловит ui.js. По месту клавиши: в русской раскладке — У и А
document.addEventListener('keydown', e => {
  const intent = e.code === 'KeyE' ? 'look' : e.code === 'KeyF' ? 'use' : null;
  if (!intent || e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!state.is('game') || loreActive() || isMapOpen()) return;
  if (lie.on) { e.preventDefault(); if (lie.phase === 'in') openPithosMenu(); return; }   // в пифосе под рукой — только пифос
  if (climb.on || riding()) { e.preventDefault(); return; }
  const hand = thingAtHand();
  if (!hand) return;
  e.preventDefault();
  player.walkIntent = intent;
  const { th, kind } = hand;
  if (kind === 'house') walkHouse(th.at[0], th.at[1], th);
  else if (kind === 'under') walkUnder(th.at[0], th.at[1], th);
  else if (kind === 'note') netClick(th.note.x, th.note.y, 'surface');
  else { player.path = null; approach(th); }
});

// красный полдень — бумага цвета неба (style.css, body.noon; канон ART_BIBLE §03)
let noonPaper = false;
function stepNoonPaper() {
  const on = redNoon.k > 0.5;
  if (on !== noonPaper) { noonPaper = on; document.body.classList.toggle('noon', on); }
}

// ═══ ТИХОЕ ПОДАЁТ ГОЛОС (world/quietSound.js) ═══
const QUIET = locations.filter(l => l.quiet);
const quietHeard = new Map();
let quietLast = -Infinity;
function stepQuietVoices() {
  if (redNoon.k > 0.5 || !QUIET.length) return;          // полдень — мир без голоса вещей
  const q = quietVoice(QUIET, player.x + 6, player.y + 23, _t, id => lookCount(id) > 0, quietHeard, quietLast);
  if (!q) return;
  quietHeard.set(q.l.id, _t); quietLast = _t;
  if (q.kind === 'rustle') playRustle(q.v * Math.min(1.4, 0.7 + wind.s), q.pan);
  else playCreak(q.v, q.pan, 0.8 + ((q.l.id.length * 37) % 9) / 20);
}

// ═══ ОПИСЬ НАЙДЕННОГО (ui/inventory.js) ═══
// записки — по номерам в порядке находки; ходы изнанки — какие открылись; где был внизу;
// обряды — что сделано (изнанка помнит, колодец помнит)
const UNDER_PLACES = { catacomb: 'Катакомбы', sewer: 'Канализация', shelter: 'Бомбоубежище', metro: 'Метро', vein: 'Холодная жила', moss: 'Ход мха' };
const placeBelow = id => UNDER_PLACES[id] || (ROOMS.find(R => R.id === id) || {}).name || null;
const cap = s => s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s;
function inventoryData() {
  const notes = getCollectedIds().map(id => loreTextOf(id)).filter(Boolean).map((text, i) => ({ n: i + 1, text }));
  const incoming = incomingNotes();                 // входящие без подписи — записки из следующего кольца (world/thread.js)
  const ways = [...under.seen].filter(k => DESCENTS[k]).map(k => {
    const th = thingById(DESCENTS[k]), t = useTexts[k];
    return `${cap(t ? t.title : k)} → ${(th && placeBelow(th.room)) || 'вниз'}`;
  });
  const rooms = [...new Set([...under.found].map(placeBelow).filter(Boolean))];
  const rites = [];
  if (under.called.size) rites.push(`Перекличка ниш — имён повторено: ${under.called.size}.`);
  if (under.signed) rites.push('Журнал учений — расписался.');
  if (under.kept.size) rites.push(`Опись инеем — строк сбережено: ${under.kept.size}.`);
  if (under.met.size) rites.push(`Дежурный назвал сбережённое: ${under.met.size}.`);
  if (under.ticket) rites.push('Билет «до колодца. туда.» — в кармане.');
  const given = (saveTownWell() || {}).g | 0;
  if (given) rites.push(`Ведро общего дна — своё отдано: ${given}.`);
  return { notes, incoming, total: getTotalCount(), ways, rooms, rites, clothes: wardrobeLines(), copies: copyLines(), hold: setHand, hand: opisLines() };
}
initInventory(inventoryData, () => !loreActive() && !isMapOpen());

// ═══ ПОВТОРНЫЙ ОСМОТР (world/relook.js) ═══
// вещь осмотрели — счёт; что-то с ней сделали — отметка; второй раз — текст точнее,
// вариант по обстановке: сутки, погода, ветер
const SKY_TAG = { 'день': 'day', 'сумерки': 'dusk', 'ночь': 'night', 'рассвет': 'dawn' };
function lookTags() {
  const tags = new Set();
  const sky = skyAt(phaseAt(t));
  if (SKY_TAG[sky.name]) tags.add(SKY_TAG[sky.name]);
  if (weather.intensity > 0.3 && weather.state === 'toxicRain') tags.add('rain');
  if (weather.intensity > 0.3 && weather.state === 'sandstorm') tags.add('sand');
  if (wind.s > 0.45) tags.add('wind');
  if (stage.dust === dayIndex(t)) tags.add('stage');               // сегодня сидел на сцене театра — пыль у трещины стёрта
  return tags;
}
events.on(E.LOCATION_LOOK, loc => { if (loc && loc.id) { noteLook(loc.id); noteAttention(loc); noteLookedPlace(loc.id); } });
// что странник носит при себе (world/heard.js): шёпот места начался рядом, надпись проступила при нём
{
  const ringOfLoc = loc => { const p = placeOf(loc); return p && p.ring >= 0 && p.ring <= RINGS ? p.ring : 0; };
  setHeardHook((kind, id, loc) => noteHeard(kind, id, ringOfLoc(loc)));
  setRevealHook((kind, id, loc) => noteHeard(kind, id, ringOfLoc(loc)));
}
events.on(E.LOCATION_VISIT, noteGarment);   // дошёл до места, где висит крой, — в опись
events.on('location.use', loc => { if (loc && loc.id) { noteUse(loc.id); noteAttention(loc); } });
// лента отнимает внимание: после падения механизмы забывают половину (world/attention.js)
events.on('brainrot.freeze', forgetAttention);
events.on('brainrot.freeze', forgetDust);            // и пыль в доме помнит вдвое меньше
// упал за огнём: от тебя остаётся цепочка, конец съеден растром (world/stands.js); своё — в базу, если сеть есть.
// Сохранится уже дома: сохранение посреди падения вернуло бы странника на край
events.on('brainrot.freeze', () => { if (!inBrainrotLoop()) onStandFall(player.x + 6, player.y + 23); });
setStandNet({ leave: netLeaveStand, fall: netStandFall });
setRelook(loc => relookText(loc.id, lookTags()));
setRevealFloor(thinOf);                         // вписанная подделка редеет к подпоркам по заходам (world/opis.js)
events.on('opis.inscribe', () => saveNow());    // строка от руки — сразу в сохранение
events.on('names.heard', () => saveNow());      // фигура представилась — имя записано (world/names.js)

// ═══ EVENT HANDLERS ═══
// падение в брейнрот открывает трек «брейнрот» (assets/music/brainrot.mp3)
events.on('brainrot.freeze', () => { if (window.ArdetAudio && window.ArdetAudio.open) window.ArdetAudio.open('brainrot'); });
events.on('brainrot.hook', () => { if (window.ArdetAudio && window.ArdetAudio.open) window.ArdetAudio.open('brainrot'); });
events.on(E.NPC_TALK, (npcId) => {
  if (npcId === 'jester' && !flags.talkedTo.has('jester')) jesterFirstTalk = true;
  flags.talkedTo.add(npcId);
  if (npcId === 'jester') discoverGate('gate_europe');
});
// Дежурный криосклепа: что скажет — решает изнанка (строка описи дошла до него — назовёт её)
events.on(E.NPC_TALK, (npcId, loc) => {
  if (npcId === 'watchman' && loc && state.is('menu')) loc.talkLines = under.talk();
});
events.on(E.OBSERVER_MET, (npcId) => {
  flags.observersSeen.add(npcId);
});

// врата пожаров и Шёлдена открываются, когда странник прошёл ногами южную сторону кольца,
// куда они ведут (слово автора 16.11; прежде — за 30 и 60 подобранных записок: счёт наружу)
// цели врат записаны в координатах старой улицы: x → эпоха
function gateRing(gate) {
  const vx = gate.target.x - STREET_SHIFT;
  return EPOCHS.find(sg => vx >= sg.range[0] && vx < sg.range[1]) || EPOCHS[EPOCHS.length - 1];
}
const WALK_GATES = ['gate_americas', 'gate_north'].map(id => GATES.find(g => g.id === id)).filter(Boolean).map(g => [g.id, gateRing(g).id + ':south']);
function checkWalkGates() { for (const [id, k] of WALK_GATES) if (flags.walked.has(k)) discoverGate(id); }
// Terminal-driven discoveries — fired from inside terminal.exec via the
// 'terminal.read' bus event below.
events.on('terminal.read', (key) => {
  if (key === 'timbuktu') discoverGate('gate_africa');
  if (key === 'ishraq')   discoverGate('gate_asia');
});

// Fast-travel through a gate: teleport to its world target.
events.on('gate.use', (gate) => {
  if (!gate || !gate.target) return;
  if (!state.is('game')) return;                                   // с заставки — только посмотреть план
  if (!canLeaveSettlement()) { lockHint(); return; }
  // из дома и из-под земли врата не ведут: иначе странник оказался бы на поверхности,
  // а ноги — в доме или в изнанке (сверка обходов, 24.10)
  if (house.active || under.active || stage.active) { showLore('Переход через врата — с поверхности. Отсюда сначала наверх.'); return; }
  // цель — южная тропа кольца врат
  const seg = gateRing(gate);
  const p = trailPoint('south', ringD(Math.max(1, seg.n), 100));
  teleportWithFade(p.x, p.y);
});
events.on(E.LORE_COLLECT, (item) => {
  showLore(item.text, item.live);
  playPickup();
  pickupSparkle(item.x, item.y);
});
// второе действие вещи: изнанка — у лестницы подуть на уголёк (ритуал «Вдох на пороге»);
// с тенью цветка в кармане — положить её на вещь («Гербарий темноты»)
// сесть — строка меню места (ui.js sitNow): сцена Театра Теней после прочитанной «СЦЕНЫ» (world/stage.js)
events.on('location.sit', (loc) => { if (loc && loc.id === 'theater') sitAtStage(); });
events.on('location.alt', (loc) => {
  const a = loc.altNow && loc.altNow();
  if (!a) return;
  if (a.key === 'fire_play' || a.key === 'fire_move') { showLook({ name: 'У огня', look: a.key === 'fire_play' ? jfDeal(t) : jfMove(t) }); saveNow(); return; }   // партия у костра Шута
  if (a.key === 'pithos_out') { wantOut(); return; }   // из пифоса — вылезти
  if (a.key === 'boat_alt') { rideBoat(loc, true); return; }   // мостки: плыть ко второй стороне
  if (a.key === 'under_greet' && under.greet()) playBlow();
  if (a.key === 'under_lay') under.lay(loc);
  if (DESCENTS[a.key]) sceneOrDown(a.key);           // ходы с колец: спуск на втором действии постройки (за алтарь, в крипту)
  if (a.key === 'town_well_give' && giveTownWell()) { const s = useTexts.town_well_give; showLook({ name: s.title, look: s.text }); }   // своё — в ведро общего дна
  if (a.key === 'horizon_join') beyond.lookHorizon();
  // «Последний пункт»: второй экземпляр — в огонь городка; какой — в руке, единственный или по номеру
  if (a.key === 'lc_burn') {
    const done = r => { if (r) { showLook({ name: r.title, look: r.text }); saveNow(); } };
    const id = burnChoice();
    if (id) done(burnCopy(id));
    else ask({ prompt: burnAsk(), ok: 'в огонь', max: 1, numeric: true }).then(v => done(burnByNumber(v)));
  }
  // очаг у дороги горит — сесть может всякий
  if (a.key === 'lc_sit') { const s = seatPlace(); if (s) sitOnLog(s); }
  // гардероб: надеть то, что висит здесь, или снова свой пыльник (world/garments.js)
  if (a.key.startsWith('wear_')) {
    const line = wear(a.key.slice(5));
    if (line) { if (!CUT_PINNED) player.cut = wardrobe.worn; playRustle(0.5); showLore(line); saveNow(); }
  }   // ладонь козырьком — туда же, куда смотрит встречный (черта на двоих)
  // чужая записка: пожаловаться — у себя больше не увидишь; три жалобы — не увидит никто
  if (a.key === 'net_report') netVote(loc.net, 'report').then(r => showLore(r.error && r.error !== 'twice' ? VOTE_ERR[r.error] || VOTE_ERR.refused : 'Жалоба принята к рассмотрению. Этой записки ты больше не увидишь.'));
});
events.on('location.use', (loc) => {
  if (loc.id === 'terminal') { openTerminal(); return; }
  const actionKey = loc.useAction || loc.id;
  // сеть странников: заверить чужую записку — красная точка печати; не слушать встречного (ui/netui.js)
  if (actionKey === 'net_cert') { netVote(loc.net, 'cert').then(r => showLore(r.error ? VOTE_ERR[r.error] || VOTE_ERR.refused : 'Заверено. На записке теперь красная точка печати.')); return; }
  if (actionKey === 'net_mute') { const off = !net.muted.has(loc.net); mute(loc.net, off); showLore(off ? 'Слова этого странника больше не доходят.' : 'Этого странника снова слышно.'); return; }
  if (actionKey === 'fire_ask' || actionKey === 'fire_yield') { showLook({ name: 'У огня', look: actionKey === 'fire_ask' ? jfAsk(t) : jfYield(t) }); saveNow(); return; }   // костёр Шута: просить — отказ на вечер; поддаться — «Не смей»
  // будка с телефоном (слой «после четырёх»): снять трубку и сказать — слова остаются у будки и шепчутся потом
  if (actionKey === 'phone_say') {
    ask({ prompt: PHONE.ask, ok: PHONE.ok, max: 60, numeric: false }).then(v => { const kept = v ? sayToPhone(v) : false; showLook({ name: PHONE.title, look: kept ? PHONE.said : PHONE.silent }); saveNow(); });
    return;
  }
  // ящик военной игры: бросить кубик — число выпадает настоящее, строки в таблице под него нет
  if (actionKey === 'dice_roll') { showLook({ name: DICE.title, look: diceText(1 + Math.floor(Math.random() * 6)) }); return; }
  // вывеска страхования: назвать возраст — таблица отвечает своей строкой; названное нигде не хранится
  if (actionKey === 'age_ask') { ask({ prompt: AGE.ask, ok: AGE.ok, max: 3, numeric: true }).then(v => showLook({ name: AGE.title, look: ageText(v) })); return; }
  if (actionKey === 'house_exit') { leaveHouse(); return; }   // дом пробуждения: на улицу
  if (actionKey === 'house_enter') { enterHouse(); return; }  // …и обратно, в пустой тёмный дом
  if (actionKey === 'under_up') { goUp(loc); return; }      // изнанка: лестница своей комнаты
  // изнанка: дочитать чужую строку инея над дверью криосклепа, не выдохнув
  if (actionKey === 'under_read') { under.readFrost(loc.x + loc.w / 2, loc.y + 12, FROST_FOREIGN); return; }
  // изнанка: поднести уголёк к белой стене катакомб — тень цветка; ещё раз — снять её
  if (actionKey === 'under_herb') { under.herb(player.x + 6); return; }
  // изнанка: расписаться в журнале учений убежища
  if (actionKey === 'under_sign') { if (under.sign()) showLook({ name: 'Журнал учений', look: JOURNAL_TEXT }); return; }
  // изнанка: выловить кораблик из канала и прочитать заявление вслух
  if (actionKey === 'under_fish') { if (under.fishBoat()) showLook({ name: 'Кораблик', look: FLEET_TEXT }); return; }
  // изнанка: повторить имя проснувшейся ниши — её вызвали по списку
  if (actionKey === 'under_call') { under.callNiche(); return; }
  // изнанка: билет со скамьи метро — в карман
  if (actionKey === 'under_ticket') {
    if (under.takeTicket()) { showLore('«до колодца. туда.»'); playPickup(); pickupSparkle(loc.x + 7, loc.y + 6); }
    return;
  }
  // колодец у котлована: крутить ворот (world/mechanisms.js)
  if (actionKey === 'well_crank') { crankWell(`well:${loc.id}`); return; }
  // колодец у площади: тяжёлое ведро — в нём чья-то давняя потеря (world/townWell.js)
  if (actionKey === 'town_well_crank') { crankTownWell(showLore); return; }
  // столб за кольцом: посмотреть из-под ладони — черта горизонта на несколько секунд (world/beyond.js)
  if (actionKey === 'horizon_look') { beyond.lookHorizon(dentAhead(player.x + 6, player.y + 23)); return; }   // вмятина впереди — один срок сверху
  // бревно у костра: сесть лицом к огню; слов нет, дыхание продолжается; шагнул — встал
  if (actionKey === 'sit_log') { sitOnLog(loc); return; }
  // пифос: лечь — сцена (world/pithosLie.js), уснуть — из меню лежащего: вниз, в ход мха
  if (actionKey === 'pithos_lie') {
    if (!lie.on) {
      logSeated = false; player.path = null; player.walkTo = null; player.auto = false; stopHero();
      under.seen.add('pithos_lie');
      startLie(loc);
      noteLie();                                     // «Пифос»: пока залезает — обмен с терминалом (world/dispatch.js)
    }
    return;
  }
  if (actionKey === 'pithos_sleep') { sleepInPithos(); return; }
  // пруд-охладитель: сесть в лодку — к острову или назад (world/boat.js)
  if (actionKey === 'boat_ride') { rideBoat(loc); return; }
  // The gates teleport onto the street: one road, gradient of epochs
  if (actionKey === 'gates_pass') {
    if (!canLeaveSettlement()) { lockHint(); return; }
    ink.pulse(1600, 3);                      // выход из вне-времени — острый момент
    teleportWithFade(STREET_SPAWN.x, STREET_SPAWN.y, () => {
      // First-pass quiet line via the lore popup (dismissable, can't trap).
      if (consumeGatesLine()) {
        showLore('Эти врата были предназначены для тебя одного. Обычно это узнают позже.');
      }
    });
    return;
  }
  // Каркас: кольцевая равнины и СКРОЛЛ
  if (actionKey === 'branch_plain') {
    if (!canLeaveSettlement()) { lockHint(); return; }   // за изгородь — только с пропуском Шута
    teleportWithFade(TOWN.x1 + ringD(2, 96), BRANCH_PLAIN.y0 + 80 * TS);
    return;
  }
  // цели переходов — у своих табличек (места колец стоят по истории, world/sites.js): к вехе
  // портиков, к СКРОЛЛУ; из ленты — на тропу кольца ближе к городку
  if (actionKey === 'branch_back') {
    if (!canLeaveSettlement()) { lockHint(); return; }   // за изгородь — только с пропуском Шута
    const to = frontOf(locations.find(l => l.useAction === 'branch_plain'), { x: TOWN.x0 + 2560 * TS, y: TOWN.y1 + ringD(2, 80) });
    teleportWithFade(to.x, to.y);
    return;
  }
  if (actionKey === 'brainrot_enter') {
    if (!canLeaveSettlement()) { lockHint(); return; }   // за изгородь — только с пропуском Шута
    const to = frontOf(loc, { x: TOWN.x0 + 2540 * TS, y: TOWN.y1 + ringD(9, 90) });
    const side = loc.streetSide && loc.streetSide !== 'plain' ? loc.streetSide : 'south', back = trailPoint(side, ringD(8, 100));
    const B = loopBandAt(to.x + 6, to.y + 23);                      // по ногам; петля — в своём кольце
    loopBand = { y0: B.y0 - 23, y1: B.y1 - 23 };
    teleportWithFade(to.x, to.y, () => {
      enterBrainrotLoop(() => {
        teleportWithFade(back.x, back.y, () => {
          showLore('Лента продолжает без тебя. Ничего не потеряно: терять было нечего.');
        });
      });
    });
    return;
  }
  // Shop actions
  if (actionKey === 'shop1') { openShop('shop1'); return; }
  if (actionKey === 'shop2') { openShop('shop2'); return; }
  if (actionKey === 'shop3') { openShop('shop3'); return; }
  // окно «до востребования»: номер называет сам странник; ошибка — в книгу запросов (world/threads.js)
  if (actionKey === 'mail_1889') {
    const now = mailNow();
    if (now) { showLook({ name: now.title, look: now.text }); return; }
    ask({ prompt: MAIL_ASK, ok: 'назвать', max: 4, numeric: true }).then(v => {
      const r = answerMail(v);
      if (r) { showLook({ name: r.title, look: r.text }); saveNow(); }
    });
    return;
  }
  // «Последний пункт»: отметить, подписать, оторвать, принять; у очага — подложить (world/clauses.js)
  if (actionKey.startsWith('lc_')) {
    const r = useClause(actionKey === 'lc_feed' ? 'feed' : actionKey.slice(3));
    if (r) { showLook({ name: r.title, look: r.text }); saveNow(); }
    return;
  }
  // костёр: с седьмого приношения, если странник был у мохового алтаря и карманы пусты, говорит огонь
  if (actionKey === 'campfire_throw' && fireSpeaks(addOffering(), flags.visited.has('altar'))) {
    const s = byName(useTexts.campfire_sermon); showLook({ name: s.title, look: s.text }); return;
  }
  // стоп-кран: сцена та же; после заявки «Заочно» её считает терминал (world/dispatch.js)
  if (actionKey === 'train_brake') noteBrake();
  // Look-based actions
  sceneOrDown(actionKey);
});
// спуск — пасхалка, не кнопка: сцена места уже показана — повторное «использовать» ведёт вниз
function sceneOrDown(actionKey) {
  if (LOCKED[actionKey]?.()) { const l = useTexts[actionKey + '_locked']; showLook({ name: l.title, look: l.text }); return; }   // заперто до поры
  const action = byName(useTexts[actionKey]), down = DESCENTS[actionKey];   // фигура не представилась — в тексте без имени
  if (down && under.seen.has(actionKey)) { goUnder(down); return; }
  if (action) {
    showLook({ name: action.title, look: action.text });
    if (down) under.seen.add(actionKey);
  }
}

// ═══ СВЯЗЬ С КАНЦЕЛЯРИЕЙ — рабочая версия для автора (ui/liaison.js; слово автора 4.12) ═══
// Только в листе рядом с разговором (window.ARDET_LIAISON ставит сборка листа): строка внизу кадра,
// записка с местом и открытой бумагой уходит помощнику, ответ встаёт строкой терминала.
function liaisonHere() {
  const where = house.active ? 'house' : under.active ? 'under' : stage.active ? 'stage' : 'street';
  const fx = Math.round(player.x + 6), fy = Math.round(player.y + 23), o = { where, x: fx, y: fy };
  if (where !== 'street') {                          // под крышей и внизу — место на улице, куда выйдет
    const r = house.active ? doorOutside() : under.active && under.ret ? under.ret : stage.active ? { x: STAGE_DOOR.x, y: STAGE_DOOR.y } : null;
    if (r) { o.rx = Math.round(r.x + 6); o.ry = Math.round(r.y + 23); }
    return o;
  }
  const ring = ringAt(fx, fy);
  o.ring = ring;
  if (ring >= 1 && ring <= RINGS) o.side = sideAt(fx, fy);
  let best = null, bd = 1e9;
  for (const l of locations) {
    if (!Number.isFinite(l.x) || l.under || l.house) continue;
    const d = Math.hypot(Math.max(l.x - fx, 0, fx - (l.x + l.w)), Math.max(l.y - fy, 0, fy - (l.y + l.h)));
    if (d < bd) { bd = d; best = l; }
  }
  if (best && bd < 600) o.near = { id: best.id, name: best.name || '', d: Math.round(bd) };
  let th = null, td = 90;                            // молчащая вещь слоя «после четырёх» — у неё нет места, только id
  for (const a of aftermathAll) { const d = Math.hypot(a.x - fx, a.gy - fy); if (d < td) { td = d; th = a.id; } }
  if (th) o.thing = th;
  if (inEnsemble(fx, fy)) o.ens = 'park';            // следы ансамбля у доминанты (world/ensembles.js)
  return o;
}
// перенос: к месту по id или в точку (ступни); изгородь городка открыта, как у ?at
function liaisonJump(to) {
  const l = typeof to === 'string' ? locations.find(q => q.id === to) : null;
  const a = !l && typeof to === 'string' ? aftermathAll.find(q => q.id === to) : null;
  const p = l ? frontOf(l) : a ? { x: Math.round(a.x - 6), y: Math.round(a.gy + 8 - 23) }
    : to && Number.isFinite(to.x) && Number.isFinite(to.y) ? { x: Math.round(to.x) - 6, y: Math.round(to.y) - 23 } : null;
  if (!p || (l && (l.under || l.house))) return false;
  flags.talkedTo.add('jester');
  if (state.is('look')) closeLook();
  teleportWithFade(p.x, p.y, () => { if (house.active) outOfHouse(); if (under.active) surface(); });
  return true;
}
// кадр мира — маленьким оттиском к записке
function liaisonShot() {
  try {
    const c = document.getElementById('game');
    if (!c || !c.width) return null;
    const k = Math.min(1, 640 / c.width), o = document.createElement('canvas');
    o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k));
    o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
    return o.toDataURL('image/jpeg', 0.72);
  } catch (e) { return null; }
}
if (liaisonOn()) {
  const on = initLiaison({
    here: liaisonHere, jump: liaisonJump, shot: liaisonShot, onPaper, refresh: refreshLook, keysOf, applyOne, announce,
    termSay, termOpen: isTermOpen,
    entered: () => entryDone,
    editor: openEditor,
    // лист обновился под рукой — странник там, где стоял: без заглавной и без пробуждения
    resume: h => {
      if (entryDone || !h || !Number.isFinite(h.x)) return;
      const p = h.where === 'street' ? { x: h.x, y: h.y } : Number.isFinite(h.rx) ? { x: h.rx, y: h.ry } : null;
      if (!p) return;                                // был дома — дома и проснётся, как всегда
      quietStart = true;
      entryEnter();
      if (house.active) outOfHouse();
      player.x = p.x - 6; player.y = p.y - 23; player.tx = player.x; player.ty = player.y;
      player.moving = false; player.auto = false; player.vx = 0; player.vy = 0; player.sit = 0;
      camera.x = player.x - scaler.vw / 2; camera.y = player.y - scaler.vh / 2; camera.clampToWorld(MW, MH);
      camera.targetX = camera.x; camera.targetY = camera.y;
      flags.talkedTo.add('jester');
    },
  });
  if (on) {
    setFreeText(freeLine);                           // окно терминала: строка, не ставшая командой, — тоже записка
    onEditSaved(sendEdit);                           // правка рукой (F2) уходит дословно
    setEditorHint(() => {                            // F2 над открытой бумагой — редактор на её записи
      const pp = onPaper(), k = pp ? keysOf(pp.text)[0] : null;
      if (pp && state.is('look')) closeLook();
      return k || null;
    });
  }
}

console.log(`ARDET V2 | viewport ${scaler.vw}×${scaler.vh} | scale ${scaler.scale}x | ${locations.length} locations`);
requestAnimationFrame(loop);

// Global error handler — shows crash on screen
window.onerror = (msg, src, line, col, err) => {
  document.body.innerHTML = '<pre style="color:red;padding:20px;font-size:14px">ARDET ERROR:\n' + msg + '\nLine: ' + line + '\n\n' + (err && err.stack || '') + '</pre>';
};
// build 1776974120

// Проверка эффектов руками — только с ?dev в адресе: в рабочей сборке случайное нажатие
// ломало настроение и выглядело как сбой игры. U (Г) — вторая краска авто → 0..3 (I — опись);
// O (Щ) — шторм пластины; L (Д) — сбой лоу-фай; T (Е) — токсик (протёрто и счётчик);
// K (Л) — оступиться; N (Т) — красный полдень
const DEV = /[?&]dev\b/.test(location.search);
if (DEV) document.addEventListener('keydown', e => {
  if (!state.is('game') || e.repeat) return;
  if (e.key === 'u' || e.key === 'U' || e.key === 'г' || e.key === 'Г') ink.cycle();
  if (e.key === 'l' || e.key === 'L' || e.key === 'д' || e.key === 'Д') ink.note('ЛОУ-ФАЙ · ' + LOFI_NAMES[lofi.cycle()]);
  if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') {
    toxic.setTest(!toxic.isTest()); ink.note(toxic.isTest() ? 'ТОКСИК · ПРОВЕРКА · ВКЛ' : 'ТОКСИК · ПРОВЕРКА · ВЫКЛ');
  }
  if (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л') ink.note('ОСТУПИЛСЯ · ' + stumble.cycle(player));
  if (e.key === 'o' || e.key === 'O' || e.key === 'щ' || e.key === 'Щ') { stormTest = !stormTest; ink.note(stormTest ? 'ШТОРМ ПЛАСТИНЫ · ВКЛ' : 'ШТОРМ ПЛАСТИНЫ · ВЫКЛ'); }
  if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') { triggerRedNoon(t); ink.note('КРАСНЫЙ ПОЛДЕНЬ'); }
});
