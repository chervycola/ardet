// ═══════════════════════════════════════
// НАБОР МАТЕРИАЛОВ ПОСТРОЕК КОЛЕЦ (weave/ARCH_PLAN.md, этап 3) — тело постройки
// рисуется картой: прямоугольники, клинья кровель и проёмы ложатся в буфер
// материалов, потом один проход красит каждую точку — фактура материала
// (кладка рядами, кирпич с перевязкой, штукатурка зерном, брёвна, черепица,
// бетон с опалубкой, стекло с полосой неба, гофра с ржой), свет слева и сверху
// по соседям, кромка пеплом справа, тень у земли. Поверх — износ: копоть
// языками над проёмами, подтёки, мох и снег по верхам, трещины, сколы кромки.
// Краски — производные канона (смешение шести и бумаги), своих нет. Рисуется
// строками одного цвета (fillRect) — годится и для холста, и для записи в
// тестах; неподвижное потом запекается (render/archbake.js).
// ═══════════════════════════════════════
const NI = '#0D0B0A', BO = '#D9CFB8', AS = '#8A8D8F', MG = '#3D4A3A', KV = '#C23B2B', SEP = '#3A3026';
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const css = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, k) => css(hex(a).map((v, i) => v + (hex(b)[i] - v) * k));

// лестница тона: глубь, тень, тело, к свету, верх, блик
const ramp = (B, L = BO) => [mix(B, NI, 0.55), mix(B, NI, 0.27), B, mix(B, L, 0.3), mix(B, L, 0.52), mix(B, L, 0.72)];
const S0 = mix(NI, AS, 0.47), RUST = mix(SEP, KV, 0.1);

export const MAT = {
  VOID: 0,
  ASHLAR: 1,      // тёсаный камень рядами
  RUBBLE: 2,      // бут: камни разной величины на растворе
  BRICK: 3,       // кирпич с перевязкой
  PLASTER: 4,     // штукатурка
  LOGS: 5,        // брёвна, брус
  BOARD: 6,       // доски стоймя
  THATCH: 7,      // солома, камыш
  TILE: 8,        // черепица
  CONCRETE: 9,    // бетон с опалубкой и порами
  GLASS: 10,      // стекло: темно, полоса неба
  IRON: 11,       // гофра, листовое железо
  DARK: 12,       // проём: глубина, у притолоки темнее
  MUD: 13,        // сырец, саман
  SNOW: 14,
  MOSS: 15,
  BASALT: 16,     // тёмный камень
  TIMBER: 17,     // балки и стойки (фахверк, стропила)
  MARBLE: 18,     // мрамор и известняк под штуком: светлый, гладкий
  GRANITE: 19,    // гранит: монолит в крапину (обелиск, валуны)
  SANDSTONE: 20,  // песчаник: тёплый, рядами (Египет, пустыни)
  RAMMED: 21,     // трамбованная земля: слои без швов, ряды дыр от опалубки (Хань, пахса)
  WATTLE: 22,     // плетень: колья и прутья вперевивку
  FELT: 23,       // войлок: шерсть свалянная, без швов, ворс пятнами
  SAND: 24,       // песок: барханы, рябь ветра наискось
  BAKED: 25,      // обожжённый кирпич светлый (Вавилон): облицовка по сырцу
  DRYSTONE: 26,   // плитняк сухой кладки: камни в точку высотой и 3–7 длиной, швы вразбежку (брохи)
  CURTAIN: 27,    // навесная стена: серебристое стекло в импостах, пояса перекрытий светлее (небоскрёбы)
  TINT: 28,       // стекло в цвет мглы, пояса этажей (Тайбэй)
  PANEL: 29,      // сборная железобетонная панель: гладкая, стыки — по шагу постройки (панельный дом)
  STEEL: 30,      // крашеная сталь, светлая и гладкая (решётка башни, диагональная сетка)
  DIAGRID: 31,    // стекло в диагональной сетке светлой стали («огурец»)
  ROCK: 32,       // скала: глыбы косыми пластами, трещины — без кладки (горы)
  MIRROR: 33,     // зеркальные панели: тон земли, светлый импост, пояс; соседние стоят не в одной плоскости
  PLATE: 34,      // клёпаная обшивка корпуса: тёмная сталь, рыжие потёки (пояса, стыки и заклёпки — рисунком по седловатости)
  REDLEAD: 35,    // сурик подводной части: тёмно-красный, гладкий, сыпь ржавчины
  WARSHIP: 36,    // шаровая краска военного корпуса: серо, гладко, оспины без ржавчины
  TAR: 37,        // корка нефти с песком: чёрно-бурая, трещины многоугольником, блёстки
  SOOTSAND: 38,   // песчаник после огня: рядами, почти чёрный, верхние кромки к пеплу (Дрезден)
  ICE: 39,        // паковый лёд: кость с пеплом, на изломе слоями, в тени — мгла (холод без синего)
  ENVELOPE: 40,   // оболочка дирижабля: лакированная ткань, светлая, продольные швы через 4 точки
  QING: 41,       // серый кирпич шанхайских переулков: перевязка как у кирпича, раствор светлее
  CERAMIC: 42,    // облицовочная керамика высоток: тёплая кость-серая плитка, швы строк, заменённые плитки
  SLATE: 43,      // шифер-сланец кровли: тёмно-серый, ряды через 2 точки, швы вразбежку, плитки разного тона
  WROUGHT: 44,    // пудлинговое железо ажурных башен (Эйфелева: в мастерских «венецианский красный», к 1889-му «красно-коричневый»): бурое, гладкое, заклёпки
  CLAPBOARD: 45,  // тёс внакрой, крашеный: доски лёжа по 3 точки, под каждой тень, стыки вразбежку (усадьба, станция)
  KAWARA: 46,     // японская черепица: серебристо-серая, ряды круглых черепиц сверху вниз — гребень к свету, жёлоб в тень
  SHIKKUI: 47,    // известковая штукатурка кура: светлая кость-серая, гладкая, светлее штукатурки
  NAMAKO: 48,     // намако: тёмные плитки в светлой косой сетке выпуклых швов
  MADARA: 49,     // пёстрый туф (идзу-мадара): светлые ряды тёсаного камня в тёмную крапину
  ROOFIRON: 50,   // кровельное железо XIX века на фальцах, крашеное «медянкой» (в мглу): стоячий фальц ловит свет, поперечные швы вразбежку
  RUSTBOARD: 51,  // тёс «под руст»: доска, крашенная под камень, — светлая кость, пазы рядами и вразбежку (лопатки, наличники усадеб)
  STRATA: 52,     // известняк скалы пластами (сфинкс, высеченный из скалы): ряды без вертикальных швов, выветренные борозды
  FALU: 53,       // доска стоймя, крашенная фалунской красной (Швеция): бурая киноварь, щели между досками, краска облезает пятнами
  KASHI: 54,      // расписной изразец хафт-ранги (Исфахан): бирюза выгорела в мглу, квадраты плитки — сетка швов, в каждой узел узора
  MOSAIC: 55,     // наборная мозаика моарраг: те же краски, но осколки — без сетки, мелкой россыпью, узор течёт наискось
  REDSAND: 56,    // красный песчаник Агры: киноварь с сепией, ряды тёсаного камня
  LEMEKH: 57,     // осиновый лемех: серебристая чешуя рядами вразбежку (главки, шатры)
  OCHRE: 58,      // штукатурка петровского барокко: тёплая охра с сепией, гладь в редкую крапину (белые лопатки — поверх)
  TARRED: 59,     // смолёные доски стоймя (ставкирка): почти чёрные, щели, короткие блики смолы по доске
  CLINKER: 60,    // обшивка внакрой тёмным дубом (драккар): пояса по 3 точки с тенью под кромкой, заклёпки
  GRAVEL: 61,     // белый гравий сада камней: борозды граблями через строку, редкие крупные камешки
  SPON: 62,       // смолёный гонт (кровли ставкирки): почти чёрная чешуя рядами вразбежку, низ гонта ловит пепел
  OILCLAY: 63,    // масляная глина (абура-додзэй, ограда Рёан-дзи): гладко, без кладки; пятна и потёки масла
};
// форма части: плоская стена, цилиндр (свет по ширине — колонна, башня), с каннелюрами
export const FORM = { FLAT: 0, CYL: 1, FLUTE: 2 };
const RAMP = [];
RAMP[MAT.ASHLAR] = ramp(mix(S0, BO, 0.2));
RAMP[MAT.RUBBLE] = ramp(mix(mix(S0, SEP, 0.4), NI, 0.1));
RAMP[MAT.BRICK] = ramp(mix(SEP, KV, 0.28), mix(BO, KV, 0.15));
RAMP[MAT.PLASTER] = ramp(mix(S0, BO, 0.34));
RAMP[MAT.LOGS] = ramp(mix(mix(SEP, KV, 0.08), NI, 0.05), mix(BO, SEP, 0.2));
RAMP[MAT.BOARD] = ramp(mix(SEP, NI, 0.2), mix(BO, SEP, 0.25));
RAMP[MAT.THATCH] = ramp(mix(SEP, BO, 0.3), mix(BO, SEP, 0.1));
RAMP[MAT.TILE] = ramp(mix(KV, SEP, 0.62), mix(BO, KV, 0.2));
RAMP[MAT.CONCRETE] = ramp(mix(AS, NI, 0.42));
RAMP[MAT.GLASS] = ramp(mix(NI, AS, 0.12), AS);
RAMP[MAT.IRON] = ramp(mix(AS, NI, 0.48));
RAMP[MAT.DARK] = [NI, NI, mix(NI, SEP, 0.35), mix(NI, SEP, 0.55), mix(NI, SEP, 0.7), mix(NI, SEP, 0.8)];
RAMP[MAT.MUD] = ramp(mix(mix(SEP, BO, 0.2), KV, 0.06), mix(BO, SEP, 0.15));   // сырец: к охре, светлее обожжённого
RAMP[MAT.SNOW] = ramp(mix(BO, AS, 0.25));
RAMP[MAT.MOSS] = ramp(MG, mix(MG, BO, 0.4));
RAMP[MAT.BASALT] = ramp(mix(NI, S0, 0.55));
RAMP[MAT.TIMBER] = ramp(mix(SEP, NI, 0.35), mix(BO, SEP, 0.3));
RAMP[MAT.MARBLE] = ramp(mix(BO, S0, 0.42));
RAMP[MAT.GRANITE] = ramp(mix(mix(AS, KV, 0.16), NI, 0.3));
RAMP[MAT.SANDSTONE] = ramp(mix(mix(SEP, BO, 0.42), KV, 0.05));
RAMP[MAT.RAMMED] = ramp(mix(mix(SEP, BO, 0.3), S0, 0.25));
RAMP[MAT.WATTLE] = ramp(mix(SEP, NI, 0.1), mix(BO, SEP, 0.2));
RAMP[MAT.DRYSTONE] = ramp(mix(mix(S0, BO, 0.24), MG, 0.14));
RAMP[MAT.BAKED] = ramp(mix(mix(SEP, BO, 0.38), KV, 0.08), mix(BO, KV, 0.08));
RAMP[MAT.SAND] = ramp(mix(mix(SEP, BO, 0.45), KV, 0.04));
RAMP[MAT.FELT] = ramp(mix(mix(SEP, AS, 0.35), BO, 0.12), mix(BO, SEP, 0.15));
RAMP[MAT.CURTAIN] = ramp(mix(AS, NI, 0.34), mix(BO, AS, 0.2));
RAMP[MAT.TINT] = ramp(mix(MG, NI, 0.22), mix(MG, BO, 0.6));
RAMP[MAT.PANEL] = ramp(mix(mix(AS, NI, 0.36), BO, 0.06));
RAMP[MAT.STEEL] = ramp(mix(BO, AS, 0.55));
RAMP[MAT.DIAGRID] = ramp(mix(AS, NI, 0.5), mix(BO, AS, 0.3));
RAMP[MAT.ROCK] = ramp(mix(mix(NI, S0, 0.62), SEP, 0.12));
RAMP[MAT.MIRROR] = ramp(mix(mix(SEP, NI, 0.35), AS, 0.12));
RAMP[MAT.PLATE] = ramp(mix(mix(NI, AS, 0.34), RUST, 0.3), mix(BO, AS, 0.3));
RAMP[MAT.REDLEAD] = ramp(mix(KV, NI, 0.5), mix(BO, KV, 0.3));
RAMP[MAT.WARSHIP] = ramp(mix(AS, NI, 0.45), mix(BO, AS, 0.3));
RAMP[MAT.TAR] = ramp(mix(SEP, NI, 0.5), mix(AS, SEP, 0.4));
RAMP[MAT.SOOTSAND] = ramp(mix(mix(SEP, NI, 0.42), AS, 0.1), AS);
RAMP[MAT.ICE] = ramp(mix(mix(BO, AS, 0.4), MG, 0.12), BO);
RAMP[MAT.ENVELOPE] = ramp(mix(BO, AS, 0.45), BO);
RAMP[MAT.QING] = ramp(mix(S0, NI, 0.15));
RAMP[MAT.CERAMIC] = ramp(mix(BO, SEP, 0.32));
RAMP[MAT.SHIKKUI] = ramp(mix(BO, S0, 0.28));
RAMP[MAT.NAMAKO] = ramp(mix(NI, AS, 0.45), mix(BO, AS, 0.3));
RAMP[MAT.MADARA] = ramp(mix(S0, BO, 0.36));
RAMP[MAT.ROOFIRON] = ramp(mix(mix(AS, NI, 0.45), MG, 0.15));
RAMP[MAT.RUSTBOARD] = ramp(mix(BO, S0, 0.38));
RAMP[MAT.STRATA] = ramp(mix(mix(SEP, BO, 0.46), AS, 0.24));   // серее и на ступень темнее песка: скала не тонет в бархане
RAMP[MAT.FALU] = ramp(mix(mix(KV, SEP, 0.5), NI, 0.1), mix(BO, KV, 0.3));
RAMP[MAT.KAWARA] = ramp(mix(mix(NI, AS, 0.48), SEP, 0.06), mix(BO, AS, 0.35));
RAMP[MAT.CLAPBOARD] = ramp(mix(mix(BO, SEP, 0.42), AS, 0.12));
RAMP[MAT.WROUGHT] = ramp(mix(mix(SEP, KV, 0.3), NI, 0.22), mix(BO, KV, 0.18));
RAMP[MAT.SLATE] = ramp(mix(mix(NI, AS, 0.42), SEP, 0.12), mix(BO, AS, 0.4));
RAMP[MAT.KASHI] = ramp(mix(mix(MG, AS, 0.45), BO, 0.1));
RAMP[MAT.MOSAIC] = ramp(mix(mix(MG, AS, 0.4), BO, 0.06));
RAMP[MAT.REDSAND] = ramp(mix(mix(KV, SEP, 0.52), BO, 0.1), mix(BO, KV, 0.2));
RAMP[MAT.LEMEKH] = ramp(mix(mix(AS, BO, 0.3), SEP, 0.18));
RAMP[MAT.OCHRE] = ramp(mix(mix(BO, SEP, 0.4), KV, 0.06));
RAMP[MAT.TARRED] = ramp(mix(mix(SEP, NI, 0.42), KV, 0.03), mix(AS, BO, 0.25));   // смола: свет — пеплом, не теплом
RAMP[MAT.CLINKER] = ramp(mix(mix(SEP, KV, 0.07), NI, 0.12), mix(BO, SEP, 0.3));
RAMP[MAT.GRAVEL] = ramp(mix(BO, AS, 0.38));
RAMP[MAT.OILCLAY] = ramp(mix(mix(SEP, BO, 0.24), KV, 0.05), mix(BO, SEP, 0.15));
RAMP[MAT.SPON] = ramp(mix(mix(SEP, NI, 0.36), AS, 0.06), mix(AS, BO, 0.3));
const RIM = AS;                                   // кромка справа — пеплом (канон)

function hh(a, b, s) {
  let h = (a * 374761393 + b * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// фактура: сдвиг ступени тона в точке (x, y) материала; s — зерно постройки
function tex(mat, x, y, s) {
  switch (mat) {
    case MAT.RAMMED: {
      if (y % 3 === 2) return -1;                                       // шов слоя
      if (y % 12 === 7 && x % 9 === 4) return -2;                      // дыра от бруса опалубки
      return hh(x >> 2, Math.floor(y / 3), s + 25) < 0.15 ? -1 : 0;
    }
    case MAT.WATTLE: {                                                  // прут идёт перед колом, потом за ним
      const row = Math.floor(y / 3), o = (row & 1) * 3;
      if (x % 6 === 0) return -2;                                       // кол
      if (y % 3 === 2) return -1;
      return (x + o) % 6 < 3 ? 1 : -1;
    }
    case MAT.DRYSTONE: {                                                // ряд — плита в точку, длина 3–7, шов вразбежку
      const k = Math.floor((x + Math.floor(hh(y, 0, s) * 7)) / 5);
      if (y % 2 === 1) return hh(x >> 1, y, s + 33) < 0.5 ? -2 : -1;
      if (hh(k, y, s + 35) < 0.18 && (x + Math.floor(hh(y, 0, s) * 7)) % 5 === 0) return -2;
      const v = hh(k, y, s + 37);
      return v < 0.25 ? -1 : v > 0.85 ? 1 : 0;
    }
    case MAT.SAND: return (x + 2 * y) % 9 === 0 ? -1 : (hh(x, y, s + 29) < 0.04 ? -1 : 0);
    case MAT.FELT: { const v = hh(x >> 1, y >> 1, s + 27); return v < 0.12 ? -1 : v > 0.94 ? 1 : 0; }
    case MAT.SANDSTONE:
    case MAT.SOOTSAND:
    case MAT.ASHLAR: {
      const c = Math.floor(y / 5), o = (c & 1) * 4, b = Math.floor((x + o) / 9);
      if (y % 5 === 4) return -1;
      if ((x + o) % 9 === 8) return hh(b, c, s + 2) < 0.6 ? -1 : 0;
      const v = hh(b, c, s);
      return v < 0.18 ? -1 : v > 0.9 ? 1 : (hh(x, y, s + 3) < 0.05 ? -1 : 0);
    }
    case MAT.RUBBLE: {
      const row = Math.floor(y / 4), o = (row & 1) * 2 + Math.floor(hh(row, 0, s) * 3), cell = Math.floor((x + o) / 5);
      if (y % 4 === 0 || (x + o) % 5 === 0) return hh(x, y, s) < 0.5 ? -2 : -1;
      const v = hh(cell, row, s + 1);
      return v < 0.3 ? -1 : v > 0.75 ? 1 : 0;
    }
    case MAT.BAKED:
    case MAT.QING:
    case MAT.BRICK: {
      const c = Math.floor(y / 3), o = (c & 1) * 3;
      if (y % 3 === 2 || (x + o) % 6 === 5) return 1;                 // раствор светлее кирпича
      const v = hh(Math.floor((x + o) / 6), c, s);
      return v < 0.2 ? -1 : 0;
    }
    case MAT.OCHRE:
    case MAT.PLASTER: { const v = hh(x, y, s + 5); return v < 0.06 ? -1 : v > 0.97 ? 1 : 0; }
    case MAT.LOGS: return y % 3 === 2 ? -2 : y % 3 === 0 ? 1 : 0;
    case MAT.BOARD: return x % 3 === 2 ? -1 : (hh(x, Math.floor(y / 4), s) < 0.1 ? -1 : 0);
    case MAT.THATCH: { const v = hh(x, Math.floor(y / 2), s + 7); return v < 0.25 ? -1 : v > 0.85 ? 1 : 0; }
    case MAT.TILE: return y % 3 === 2 ? -2 : (x + Math.floor(y / 3) * 2) % 4 === 0 ? 1 : 0;
    case MAT.CONCRETE: {
      if (x % 8 === 3 && y % 8 === 3) return -2;                       // стяжные отверстия опалубки
      if (y % 4 === 0) return -1;
      return hh(x, y, s + 9) < 0.05 ? -1 : 0;
    }
    case MAT.GLASS: return ((x + Math.floor(y * 0.6)) % 23 + 23) % 23 < 2 ? 3 : 0;   // полоса неба наискось
    case MAT.IRON: return x % 2 ? 1 : -1;
    case MAT.CURTAIN: {
      if (x % 3 === 2) return 1;                                        // стальное ребро ловит свет
      if (((x + Math.floor(y * 0.6)) % 23 + 23) % 23 === 0) return 1;  // полоса неба наискось
      return y % 8 === 7 && hh(x >> 2, y >> 3, s + 39) < 0.5 ? -1 : 0;  // пояс техэтажа местами
    }
    case MAT.TINT: {
      if (y % 4 === 3) return -1;                                       // пояс этажа
      if (((x + Math.floor(y * 0.6)) % 19 + 19) % 19 === 0) return 1;  // полоса неба наискось
      return x % 4 === 0 ? 1 : 0;                                       // стойки витража
    }
    case MAT.PANEL: return hh(x, y, s + 41) < 0.04 ? -1 : 0;           // гладкая; стыки рисует постройка по своему шагу
    case MAT.STEEL: return hh(x, y, s + 43) < 0.03 ? -1 : 0;
    case MAT.MIRROR: {                                                  // модуль 12×18: импост — нить света, пояс — тень
      if (x % 12 === 11) return 2;
      if (y % 18 === 17) return -1;
      const v = hh(Math.floor(x / 12), Math.floor(y / 18), s + 53);
      return v < 0.12 ? -1 : 0;                                         // изредка панель стоит чуть иначе
    }
    case MAT.ROCK: {                                                    // глыба — косой параллелограмм, ряды вразбежку
      const r = Math.floor(y / 3), u = x + (y >> 1) + Math.floor(hh(r, 0, s + 45) * 5), k = Math.floor(u / 5);
      if (u % 5 === 0 && hh(k, r, s + 47) < 0.45) return -2;          // трещина
      if (y % 3 === 0 && hh(k, r, s + 49) < 0.3) return 1;            // кромка пласта к свету
      const v = hh(k, r, s + 51);
      return v < 0.28 ? -1 : v > 0.86 ? 1 : 0;
    }
    case MAT.DIAGRID: {
      if ((x + y) % 6 === 0 || ((x - y) % 6 + 6) % 6 === 0) return 2;  // сетка стали
      return ((x + Math.floor(y * 0.6)) % 23 + 23) % 23 < 2 ? 1 : 0;
    }
    case MAT.PLATE: {                                                   // потёк ржавчины и оспины; пояса — рисунком по корпусу (он бывает наклонён)
      if (hh(x, Math.floor(y / 5), s + 55) < 0.06) return -1;
      const v = hh(x, y, s + 57);
      return v < 0.03 ? -1 : v > 0.98 ? 1 : 0;
    }
    case MAT.REDLEAD: return hh(x, y, s + 59) < 0.08 ? -1 : 0;
    case MAT.WARSHIP: return hh(x, y, s + 61) < 0.03 ? -1 : 0;
    case MAT.TAR: {                                                     // трещины — ломаной сеткой, на сломе блеск
      const r = Math.floor(y / 3), o = Math.floor(hh(r, 0, s + 63) * 6);
      if (y % 3 === 0 && hh(Math.floor((x + o) / 5), r, s + 65) < 0.5) return -1;
      if ((x + o) % 6 === 0 && hh(Math.floor((x + o) / 6), r, s + 67) < 0.55) return -1;
      return hh(x, y, s + 69) < 0.04 ? 1 : 0;
    }
    case MAT.DARK: return 0;
    case MAT.MUD: {
      const c = Math.floor(y / 4), o = (c & 1) * 4;
      if (y % 4 === 3 || (x + o) % 8 === 7) return -1;
      return hh(Math.floor((x + o) / 8), c, s) < 0.25 ? -1 : 0;
    }
    case MAT.SNOW: return hh(x, y, s) < 0.08 ? -1 : 0;
    case MAT.ENVELOPE: return y % 4 === 3 ? -1 : 0;
    case MAT.CERAMIC: {                                                 // плитка: шов строки через 3, вертикальный вразбежку, заменённые
      if (y % 3 === 2) return hh(x >> 1, y, s + 75) < 0.5 ? -1 : 0;
      if ((x + (Math.floor(y / 3) & 1) * 2) % 4 === 3 && hh(x, y >> 2, s + 77) < 0.3) return -1;
      return hh(x >> 1, Math.floor(y / 3), s + 79) < 0.04 ? -1 : 0;
    }
    case MAT.SHIKKUI: return hh(x, y, s + 91) < 0.04 ? -1 : 0;
    case MAT.NAMAKO: return ((x + y) % 4 === 0 || ((x - y) % 4 + 4) % 4 === 0) ? 3 : -1;   // швы сеткой наискось
    case MAT.ROOFIRON: {
      if (x % 4 === 0) return 1;                                         // стоячий фальц
      if (x % 4 === 1) return -1;
      if (y % 8 === 7 && hh(x >> 2, y >> 3, s + 95) < 0.5) return -1;   // поперечный шов вразбежку
      return hh(x, y, s + 96) < 0.02 ? -1 : 0;
    }
    case MAT.FALU: {
      if (x % 4 === 3) return -1;                                        // щель между досками
      return hh(x >> 2, y >> 2, s + 107) < 0.08 ? 1 : (hh(x, y, s + 109) < 0.05 ? -1 : 0);   // облезло — светлее
    }
    case MAT.STRATA: {
      if (y % 4 === 3) return hh(x >> 2, y, s + 101) < 0.7 ? -1 : 0;   // пласт — борозда, местами сглажена
      return hh(x, y, s + 103) < 0.06 ? -1 : (hh(x >> 1, y, s + 105) > 0.96 ? 1 : 0);
    }
    case MAT.RUSTBOARD: {
      if (y % 4 === 3) return -2;                                        // паз ряда
      if ((x + ((y >> 2) & 1) * 4) % 8 === 7) return -1;                 // вертикальный паз вразбежку
      return hh(x, y, s + 97) < 0.05 ? -1 : 0;                           // волокно сквозь краску
    }
    case MAT.MADARA: {
      const c = Math.floor(y / 5), o = (c & 1) * 4;
      if (y % 5 === 4 || (x + o) % 9 === 8) return -1;
      const v = hh(x >> 1, y >> 1, s + 93);
      return v < 0.14 ? -1 : v > 0.95 ? 1 : 0;
    }
    case MAT.KAWARA: {
      const k = x % 3;
      if (k === 0) return 1;                                            // гребень круглой черепицы
      if (k === 2) return -1;                                           // жёлоб
      return y % 4 === 3 ? -1 : 0;                                      // нахлёст ряда
    }
    case MAT.TARRED: {                                                  // доска 3 точки, щель; блик смолы — короткий, вдоль доски
      if (x % 3 === 2) return -1;
      return hh(x, Math.floor(y / 5), s + 113) > 0.94 ? 2 : (hh(x, y, s + 115) < 0.04 ? -1 : 0);
    }
    case MAT.CLINKER: {                                                 // пояс внакрой: тень под кромкой, заклёпки рядом
      if (y % 3 === 2) return -1;
      if (y % 3 === 1 && (x + Math.floor(y / 3) * 3) % 6 === 0) return 1;
      return hh(x, y, s + 117) < 0.04 ? -1 : 0;
    }
    case MAT.GRAVEL: {                                                  // борозды граблями; кое-где гравий сбит, камешек крупнее
      if (y % 2 === 1) return hh(x >> 3, y, s + 119) < 0.85 ? -1 : 0;
      return hh(x, y, s + 121) > 0.97 ? 1 : 0;
    }
    case MAT.OILCLAY: {                                                 // пятна масла крупно, потёки — короткими столбиками
      if (hh(x >> 2, y >> 2, s + 127) < 0.16) return -1;
      if (hh(x, (y + (x & 3)) >> 3, s + 129) < 0.06) return -1;
      return hh(x, y, s + 131) < 0.03 ? 1 : 0;
    }
    case MAT.SPON: {                                                    // гонт: ряд через 3, гонтина 3 точки вразбежку, низ — к свету
      const r = Math.floor(y / 3), u = (x + (r & 1) * 2) % 3;
      if (y % 3 === 0) return -1;
      if (u === 0) return hh(x, r, s + 123) < 0.7 ? -1 : 0;
      return y % 3 === 2 && hh(x, y, s + 125) < 0.5 ? 1 : 0;
    }
    case MAT.CLAPBOARD: {
      if (y % 3 === 2) return -1;                                       // тень под кромкой доски
      return (x + Math.floor(y / 3) * 7) % 17 === 0 ? -1 : (hh(x, y, s + 89) < 0.03 ? -1 : 0);   // стык доски
    }
    case MAT.KASHI: {                                                   // плитка 4×4: шов — тень, в середине — узел узора
      const u = x & 3, v = y & 3;
      if (u === 3 || v === 3) return -1;
      if (hh(x >> 2, y >> 2, s + 111) < 0.08) return -1;                // плитка из другой обжигки
      return (u === 1 && v === 1) || ((x >> 2) + (y >> 2)) % 3 === 0 && u === v ? 1 : 0;
    }
    case MAT.MOSAIC: {                                                  // осколки без сетки; узор течёт наискось
      if (((x + 2 * y) % 9 + 9) % 9 === 0) return 1;
      const v = hh(x >> 1, y >> 1, s + 113);
      return v < 0.22 ? -1 : v > 0.85 ? 1 : 0;
    }
    case MAT.REDSAND: {
      const c = Math.floor(y / 4), o = (c & 1) * 5;
      if (y % 4 === 3) return -1;
      if ((x + o) % 10 === 9) return -1;
      return hh(Math.floor((x + o) / 10), c, s + 115) < 0.15 ? -1 : 0;
    }
    case MAT.LEMEKH: {                                                  // чешуя: ряд через 3, лемех вразбежку, низ лемеха к свету
      const r = Math.floor(y / 3), u = (x + (r & 1) * 2) & 3;
      if (y % 3 === 0) return -1;
      if (u === 0) return -1;
      return y % 3 === 2 ? 1 : 0;
    }
    case MAT.WROUGHT: return hh(x, y, s + 85) < 0.05 ? 1 : 0;            // заклёпки бликом
    case MAT.SLATE: {                                                   // ряд — тень под нижней кромкой, шов вразбежку
      if (y % 2 === 1) return -1;
      if ((x + (y >> 1 & 1) * 2) % 4 === 3) return hh(x, y, s + 81) < 0.6 ? -1 : 0;
      return hh((x + (y >> 1 & 1) * 2) >> 2, y >> 1, s + 83) < 0.12 ? 1 : 0;
    }
    case MAT.ICE: return y % 2 === 0 && hh(x >> 2, y, s + 71) < 0.35 ? -1 : (hh(x, y, s + 73) < 0.04 ? 1 : 0);
    case MAT.MOSS: { const v = hh(x, y, s + 11); return v < 0.3 ? -1 : v > 0.8 ? 1 : 0; }
    case MAT.BASALT: return hh(Math.floor(x / 3), Math.floor(y / 3), s) < 0.25 ? -1 : 0;
    case MAT.TIMBER: return hh(x, y, s + 13) < 0.04 ? -1 : 0;
    case MAT.GRANITE: { const v = hh(x, y, s + 19); return v < 0.14 ? -1 : v > 0.93 ? 1 : 0; }
    case MAT.MARBLE: return y % 9 === 8 && hh(Math.floor(x / 7), y, s) < 0.5 ? -1 : (hh(x + y, y, s + 17) < 0.03 ? -1 : 0);
    default: return 0;
  }
}

// ── план постройки: w×h, (0,0) — левый верх рамки, низ — земля ──
export function plan(w, h) {
  const P = rawPlan(w, h), log = [], cache = new Map();
  // каждый шаг плана записан: тот же план можно построить крупнее (доминанты — grandKind)
  for (const k of ['box', 'wedge', 'trap', 'round', 'cut', 'poly', 'clear', 'shade']) {
    const f = P[k];
    P[k] = (...a) => { log.push([k, a]); f(...a); return P; };
  }
  // ox, oy — где угол плана от точки привязки (середина и земля): крупный план считается от неё,
  // как и рисунок поверх (grandCtx), — точка в точку, без расхождения на половинках
  P.scaled = (k, ox = 0, oy = 0) => {
    if (k === 1) return P;
    const key = k + ':' + ox + ':' + oy;
    let Q = cache.get(key);
    if (!Q) cache.set(key, Q = replay(log, w, h, k, ox, oy));
    return Q;
  };
  P.log = log;                                         // шаги плана — для пробы в объёме (proto3d): объём строится по ним
  return P;
}
// план в k раз крупнее: те же шаги, углы — по масштабу; фактура материала остаётся в точку
function replay(log, w, h, k, ox, oy) {
  const X = v => Math.round((v + ox) * k) - Math.round(ox * k), Y = v => Math.round((v + oy) * k) - Math.round(oy * k);
  const Q = rawPlan(X(w), Y(h)), out = [];
  const put = (op, ...a) => { out.push([op, a]); Q[op](...a); };     // шаги крупного плана записаны так же, как у исходного (P.log)
  for (const [op, a] of log) {
    if (op === 'box' || op === 'cut' || op === 'clear') {
      const x = Math.round(a[0]), y = Math.round(a[1]), x0 = X(x), y0 = Y(y);
      put(op, x0, y0, Math.max(1, X(x + a[2]) - x0), Math.max(1, Y(y + a[3]) - y0), ...a.slice(4));
    } else if (op === 'wedge') {
      const [cx, yT, yB, wT, wB, mat] = a;
      put('wedge', X(cx), Y(yT), Y(yB + 1) - 1, wT * k, wB * k, mat);
    } else if (op === 'trap') {
      const [xl0, xr0, xl1, xr1, yT, yB, mat, form] = a;
      put('trap', X(xl0), X(xr0 + 1) - 1, X(xl1), X(xr1 + 1) - 1, Y(yT), Y(yB + 1) - 1, mat, form);
    } else if (op === 'round') {
      const [cx, yT, yB, ww, mat] = a;
      put('round', X(cx), Y(yT), Y(yB + 1) - 1, ww * k, mat);
    } else if (op === 'poly') put('poly', a[0].map(([x, y]) => [X(x), Y(y)]), a[1], a[2]);
    else if (op === 'shade') put('shade', ...a);
  }
  Q.k = k; Q.log = out;                               // шаги — для пробы в объёме (proto3d/archvol.js): объём строится по ним
  return Q;
}
function rawPlan(w, h) {
  const m = new Uint8Array(w * h), part = new Uint16Array(w * h), info = [null];
  let pid = 0;
  const put = (x, y, mat, p) => { if (x >= 0 && y >= 0 && x < w && y < h) { m[y * w + x] = mat; part[y * w + x] = p; } };
  const P = {
    w, h, m, part, info,
    at: (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? m[y * w + x] : 0,
    partAt: (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? part[y * w + x] : 0,
    // прямоугольник материала — новая часть (своя кромка света и тени); дробный угол округляется
    // (иначе запись в типизированный массив по дробному индексу молча пропадает)
    box(x, y, ww, hh2, mat, form = 0) { x = Math.round(x); y = Math.round(y); const p = ++pid; info[p] = { x0: x, x1: x + ww - 1, form }; for (let j = 0; j < hh2; j++) for (let i = 0; i < ww; i++) put(x + i, y + j, mat, p); return P; },
    // клин: строки от yTop до yBot, ширина растёт от wTop до wBot; кровля, щипец, пирамида
    wedge(cx, yTop, yBot, wTop, wBot, mat) {
      const p = ++pid, n = Math.max(1, yBot - yTop);
      info[p] = { x0: Math.round(cx - Math.max(wTop, wBot) / 2), x1: Math.round(cx + Math.max(wTop, wBot) / 2), form: 0 };
      for (let y = yTop; y <= yBot; y++) {
        const ww = Math.round(wTop + (wBot - wTop) * (y - yTop) / n), x0 = Math.round(cx - ww / 2);
        for (let i = 0; i < ww; i++) put(x0 + i, y, mat, p);
      }
      return P;
    },
    // трапеция: левый и правый край строки идут от (xl0, xr0) внизу к (xl1, xr1) вверху — башня с откосом
    trap(xl0, xr0, xl1, xr1, yTop, yBot, mat, form = 0) {
      const p = ++pid, n = Math.max(1, yBot - yTop);
      info[p] = { x0: Math.min(xl0, xl1), x1: Math.max(xr0, xr1), form };
      for (let y = yTop; y <= yBot; y++) {
        const k = (yBot - y) / n, xl = Math.round(xl0 + (xl1 - xl0) * k), xr = Math.round(xr0 + (xr1 - xr0) * k);
        for (let x = xl; x <= xr; x++) put(x, y, mat, p);
      }
      return P;
    },
    // валун: скруглённый верх, плоский низ (камень стоит в земле)
    round(cx, yTop, yBot, ww, mat) {
      const p = ++pid, hgt = Math.max(1, yBot - yTop + 1);
      info[p] = { x0: Math.round(cx - ww / 2), x1: Math.round(cx + ww / 2), form: 1 };
      for (let y = yTop; y <= yBot; y++) {
        const k = Math.min(1, (y - yTop + 0.5) / Math.max(1, Math.min(hgt, ww) * 0.6)), half = ww / 2 * Math.sqrt(1 - (1 - k) * (1 - k));
        for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) put(x, y, mat, p);
      }
      return P;
    },
    // проём: та же часть, что и стена (кромки — внутри проёма), низ — подоконник светлее
    cut(x, y, ww, hh2, mat = MAT.DARK) { x = Math.round(x); y = Math.round(y); const p = ++pid; info[p] = { x0: x, x1: x + ww - 1, form: 0 }; for (let j = 0; j < hh2; j++) for (let i = 0; i < ww; i++) put(x + i, y + j, mat, p); return P; },
    // многоугольник [[x, y], …] одной частью: скала, конус кровли, курган, купол
    poly(pts, mat, form = 0) {
      const p = ++pid, xs = pts.map(v => v[0]), ys = pts.map(v => v[1]);
      info[p] = { x0: Math.round(Math.min(...xs)), x1: Math.round(Math.max(...xs)), form };
      for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
        const yc = y + 0.5, cr = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= yc) !== (by <= yc)) cr.push(ax + (yc - ay) / (by - ay) * (bx - ax));
        }
        cr.sort((u, v) => u - v);
        for (let k = 0; k + 1 < cr.length; k += 2) for (let x = Math.round(cr[k]); x < Math.round(cr[k + 1]); x++) put(x, y, mat, p);
      }
      return P;
    },
    clear(x, y, ww, hh2) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < hh2; j++) for (let i = 0; i < ww; i++) put(x + i, y + j, 0, 0); return P; },
    // последняя часть — грань в тени (боковая сторона объёма, повёрнутая от света): тон ниже на k
    shade(k = 1) { if (info[pid]) info[pid].dim = k; return P; },
  };
  return P;
}

// ── краска: свет по соседям, фактура, износ ──
// o: { seed, snow: 0..1, moss: 0..1, soot: [[x,y,w,h]], drips: [[x,y,len]], cracks: n, chip: 0..1, ao: 2 }
// проба в объёме (proto3d) слушает, какие планы и где красятся: по ним она строит объём постройки. В игре не задано
let TAP = null;
export function tapPaint(fn) { TAP = fn; }
export function paint(ctx, X0, Y0, P, o = {}) {
  if (TAP) TAP(ctx, X0, Y0, P, o);
  if (ctx && ctx.__grand === true) {                  // крупно: план строится заново в k раз больше, краска — в точку
    const k = ctx.__k, [rx, ry] = ctx.__map(X0, Y0), [ox, oy] = ctx.__off(X0, Y0), S = v => Math.round(v * k);
    const o2 = { ...o, k, cracks: o.cracks ? Math.round(o.cracks * k) : 0,
      soot: (o.soot || []).map(([x, y, w, l]) => [S(x), S(y), S(w), S(l)]), drips: (o.drips || []).map(([x, y, l]) => [S(x), S(y), S(l)]) };
    return paint(ctx.__real, rx, ry, P.scaled ? P.scaled(k, ox, oy) : P, o2);
  }
  const { w, h, m } = P, s = o.seed || 0;
  const adj = new Int8Array(w * h), over = new Uint8Array(w * h);
  const top = (x, y) => P.at(x, y - 1) === 0;
  // износ: копоть языками вверх от проёма
  for (const [sx, sy, sw, sl] of o.soot || []) for (let i = 0; i < sw; i++) {
    const len = Math.round(sl * (0.5 + 0.5 * Math.sin((i + 0.5) / sw * Math.PI)) * (0.7 + 0.3 * hh(i, sx, s)));
    for (let k = 0; k < len; k++) { const x = sx + i, y = sy - k; if (x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] && m[y * w + x] !== MAT.DARK) adj[y * w + x] -= k < len * 0.5 ? 2 : 1; }
  }
  for (const [dx, dy, dl] of o.drips || []) for (let k = 0; k < dl; k++) if (dy + k < h && m[(dy + k) * w + dx]) adj[(dy + k) * w + dx] -= 1;
  for (let n = 0; n < (o.cracks || 0); n++) {                      // трещина — от верхней кромки вниз, вбок по шву
    let x = Math.floor(hh(n, 1, s) * w), y = 0;
    while (y < h && !m[y * w + x]) y++;
    for (let k = 0, L = 6 + Math.floor(hh(n, 2, s) * 12); k < L && y < h; k++, y++) {
      if (m[y * w + x] && m[y * w + x] !== MAT.DARK) adj[y * w + x] -= 2;
      x += hh(n, k, s + 1) < 0.3 ? -1 : hh(n, k, s + 2) < 0.3 ? 1 : 0;
      if (x < 0 || x >= w) break;
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, mat = m[i];
    if (!mat || mat === MAT.DARK || mat === MAT.GLASS) continue;
    if (o.snow && top(x, y) && hh(x, y, s + 21) < o.snow) { over[i] = MAT.SNOW; if (y + 1 < h && m[i + w] && hh(x, y, s + 22) < o.snow * 0.6) over[i + w] = MAT.SNOW; }
    else if (o.moss && (top(x, y) || y >= h - 3) && hh(x, y, s + 23) < o.moss) over[i] = MAT.MOSS;
  }
  // сколы — по зерну исходного плана (у крупного — те же места, что у малого: где кромка цела, там цела)
  const ck = o.k || 1;
  // часть спереди: нарисована в плане позже (лежит поверх) и твёрдая — она и тенит соседей справа и снизу
  // (свет слева-сверху); проём и стекло — заподлицо, не тенят
  const front = (x, y, pid) => { const q = P.partAt(x, y), mq = P.at(x, y); return q > pid && mq !== 0 && mq !== MAT.DARK && mq !== MAT.GLASS; };
  const chip = (x, y) => o.chip && hh(Math.floor(x / ck), Math.floor(y / ck), s + 31) < o.chip && (top(x, y) || P.at(x + 1, y) === 0 || P.at(x - 1, y) === 0);
  const ao = o.ao ?? 2;
  for (let y = 0; y < h; y++) {
    let runC = null, runX = 0;
    for (let x = 0; x <= w; x++) {
      let col = null;
      if (x < w) {
        const i = y * w + x, mat0 = m[i];
        if (mat0 && !chip(x, y)) {
          const mat = over[i] || mat0, pid = P.part[i];
          let st = 2 + tex(mat, x, y, s) + adj[i];
          const L = P.at(x - 1, y), R = P.at(x + 1, y), U = P.at(x, y - 1);
          if (mat0 === MAT.DARK) st = (U !== MAT.DARK ? 0 : 1) + (P.at(x, y + 1) !== MAT.DARK ? 2 : 0);   // у притолоки темнее, низ — отсвет порога
          else if (front(x, y - 1, pid)) st -= 1;                                           // под выступом (карниз, свес, подоконник) — тень
          else if (!U || (P.partAt(x, y - 1) !== pid && U !== MAT.DARK)) st += 2;            // верх — к свету
          else if (front(x - 1, y, pid)) st -= 1;                                           // справа от выступа (пилястра, контрфорс, труба) — тень
          else if (!L || P.partAt(x - 1, y) !== pid) st += 1;                               // слева — к свету
          else if (P.partAt(x + 1, y) !== pid && R) st -= 1;                                // шов справа — в тень
          else if ((front(x, y - 2, pid) || front(x - 2, y, pid) || front(x - 1, y - 1, pid)) && hh(x, y, s + 43) < 0.6) st -= 1;   // тень во вторую точку — штрихом
          const f = P.info[pid];
          if (f && f.dim) st -= f.dim;
          if (f && f.form && mat0 !== MAT.DARK) {                                            // цилиндр: свет по ширине
            const k = (x - f.x0) / Math.max(1, f.x1 - f.x0);
            st += k < 0.3 ? 1 : k > 0.72 ? -1 : 0;
            if (f.form === FORM.FLUTE && k > 0.15 && k < 0.85 && (x - f.x0) % 2 === 1) st -= 1;   // каннелюры
          }
          if (y >= h - ao && mat0 !== MAT.DARK) st -= 1;                                    // у земли — темнее
          col = !R && mat0 !== MAT.DARK && mat0 !== MAT.GLASS ? RIM : RAMP[mat][Math.max(0, Math.min(5, st))];
        }
      }
      if (col !== runC) {
        if (runC) { ctx.fillStyle = runC; ctx.fillRect(X0 + runX, Y0 + y, x - runX, 1); }
        runC = col; runX = x;
      }
    }
  }
}

// ── один вид на набор: план строится раз, рисуется в рамку вида (x — середина, gy — земля) ──
export function kitKind(w, h, build, opt = {}) {
  let P = null;
  const draw = (ctx, x, gy) => {
    if (!P) { P = plan(w, h); build(P, MAT); }
    paint(ctx, Math.round(x) - (w >> 1), Math.round(gy) - h, P, opt);
  };
  draw.static = true;                            // неподвижен: запекание не пробует (render/archbake.js)
  return draw;
}

// тело — набором и неподвижно (запекается); живое — огонь, пар, подвес — поверх каждый кадр
// (render/archbake.js: draw.body запекается, draw.live рисуется сам)
export function split(body, live) {
  const d = (c, X, G, t) => { body(c, X, G); live(c, X, G, t); };
  body.static = true; d.body = body; d.live = live;
  return d;
}
// силуэт резьбой: точки «.» строки вынимаются из плана (слон в капители, завиток, колесо)
export function carve(P, x0, y0, rows) {
  rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) if (s[i] === '.') P.clear(x0 + i, y0 + j, 1, 1); });
}

// ступень тона материала (0 — глубь … 5 — блик): для рисунка поверх набора теми же красками
export const tone = (mat, st) => RAMP[mat][st];
export const _RAMP = RAMP;

// ── КРУПНО: доминанта в k раз больше (слово автора 25.11: «сделай объекты больше — пирамиды и т. д.»).
// Не растяжка картинки: план набора строится заново крупнее (шаги плана — по масштабу, кладка,
// черепица и зерно — по-прежнему в точку, рядов больше); рисунок поверх набора и живое (огонь, фонарь,
// пар) — через холст-посредник, который переводит координаты от середины и земли в k раз дальше.
// Огонь, флаг, птицы, зеркало вида — туда же, по масштабу (life, light, mirror).
export function grandCtx(c, ax, ay, k) {
  let tx = 0, ty = 0;
  const st = [];
  const map = (x, y) => [ax + Math.round((x + tx - ax) * k), ay + Math.round((y + ty - ay) * k)];
  const rect = (f, x, y, w, h) => {
    const [x0, y0] = map(x, y), [x1, y1] = map(x + w, y + h);
    c[f](Math.min(x0, x1), Math.min(y0, y1), Math.max(1, Math.abs(x1 - x0)), Math.max(1, Math.abs(y1 - y0)));
  };
  const T = {
    __grand: true, __k: k, __real: c, __map: map, __off: (x, y) => [x + tx - ax, y + ty - ay],
    fillRect: (x, y, w, h) => rect('fillRect', x, y, w, h),
    clearRect: (x, y, w, h) => rect('clearRect', x, y, w, h),
    strokeRect: (x, y, w, h) => rect('strokeRect', x, y, w, h),
    save: () => { st.push([tx, ty]); c.save(); },
    restore: () => { const v = st.pop(); if (v) [tx, ty] = v; c.restore(); },
    translate: (x, y) => { tx += x; ty += y; },
    drawImage: (img, ...a) => {
      if (a.length === 2) { const [x, y] = map(a[0], a[1]); return c.drawImage(img, x, y, Math.round((img.width || 0) * k), Math.round((img.height || 0) * k)); }
      if (a.length === 4) { const [x, y] = map(a[0], a[1]); return c.drawImage(img, x, y, Math.round(a[2] * k), Math.round(a[3] * k)); }
      const [x, y] = map(a[4], a[5]);
      return c.drawImage(img, a[0], a[1], a[2], a[3], x, y, Math.round(a[6] * k), Math.round(a[7] * k));
    },
  };
  return new Proxy(T, {
    get(o, key) { if (key in o) return o[key]; const v = c[key]; return typeof v === 'function' ? v.bind(c) : v; },
    set(o, key, v) { c[key] = v; return true; },
  });
}
export function grandDraw(d, k) {
  const wrap = f => (c, x, gy, t) => f(grandCtx(c, Math.round(x), Math.round(gy), k), x, gy, t);
  if (d.body && d.live) {
    const body = wrap(d.body), live = wrap(d.live);
    body.static = d.body.static;
    const g = split(body, live);
    g.grand = k;
    return g;
  }
  const g = wrap(d);
  if (d.static) g.static = d.static;
  g.grand = k;
  return g;
}
// вид доминанты крупнее: рамка, огонь, жизнь, зеркало — по тому же масштабу
export function grandKind(K, k) {
  const S = v => Math.round(v * k);
  const w2 = 2 * Math.max(Math.round(Math.ceil(K.w / 2) * k), -Math.round(-(K.w >> 1) * k)), h2 = -Math.round(-K.h * k);
  // свойства рисунка — тоже по масштабу: где у него вода (seaSide, seaFrom — от середины), полоса для надписей
  // (wall — в рамке: от левого верха, переводится через середину и землю, как всё)
  const gd = d => {
    const g = grandDraw(d, k);
    if (d.seaSide !== undefined) g.seaSide = d.seaSide;
    if (d.seaFrom !== undefined) g.seaFrom = S(d.seaFrom);
    if (d.wall) { const [x0, y0, x1, y1] = d.wall; g.wall = [S(x0 - K.w / 2) + w2 / 2, S(y0 - K.h) + h2, S(x1 - K.w / 2) + w2 / 2, S(y1 - K.h) + h2]; }
    return g;
  };
  const life = L => L && {
    ...L,
    ...(L.smoke ? { smoke: L.smoke.map(([x, y, ...r]) => [S(x), S(y), ...r]) } : {}),
    ...(L.flag ? { flag: L.flag.map(([x, y, len, ...r]) => [S(x), S(y), Math.min(16, S(len)), ...r]) } : {}),
    ...(L.blink ? { blink: L.blink.map(([x, y, ...r]) => [S(x), S(y), ...r]) } : {}),
    // птицы сидят на кромке: опора — строка под ними (gy + dy − 1), её место по масштабу; птицы
    // не растут — стая той же длины, серединой туда, куда ушла середина кромки
    ...(L.birds ? { birds: L.birds.map(([x0, x1, y, ...r]) => { const m = S((x0 + x1) / 2) - Math.floor((x1 - x0) / 2); return [m, m + x1 - x0, S(y - 1) + 1, ...r]; }) } : {}),
  };
  return {
    // рамка: середина и земля на месте, края — как их переводит посредник (grandCtx)
    ...K, grand: k, w: w2, h: h2, draw: gd(K.draw),
    ...(K.draw2 ? { draw2: gd(K.draw2) } : {}), ...(K.draw3 ? { draw3: gd(K.draw3) } : {}),
    ...(K.life2 ? { life2: life(K.life2) } : {}), ...(K.life3 ? { life3: life(K.life3) } : {}),
    ...(K.light ? { light: { ...K.light, dx: S(K.light.dx || 0), dy: S(K.light.dy) } } : {}),
    ...(K.mirror ? { mirror: { x0: S(K.mirror.x0), x1: S(K.mirror.x1), y0: S(K.mirror.y0), y1: S(K.mirror.y1) } } : {}),
    ...(K.life ? { life: life(K.life) } : {}),
  };
}
