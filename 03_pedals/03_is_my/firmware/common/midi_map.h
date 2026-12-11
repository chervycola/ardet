/*
 * midi_map.h — Is My (System Suicide, слот 6)
 *
 * ЕДИНСТВЕННЫЙ источник истины по MIDI-маппингу (02_technical.md §C1).
 * Подключается обеими прошивками (pult/, module/). Менять здесь — и только здесь.
 * Линк пульт -> модуль идёт по USB-MIDI (модуль = host); в комп пульт втыкается
 * как обычный class-compliant контроллер с тем же маппингом.
 */
#ifndef ISMY_MIDI_MAP_H
#define ISMY_MIDI_MAP_H

#include <stdint.h>

/* ---- Канал -------------------------------------------------------------
 * Пользовательский канал 1..16; в проводе 0..15. По умолчанию канал 1.
 * Переключение канала хранится во flash (cal-структуры прошивок).      */
#define MIDIMAP_CH_DEFAULT      0u          /* wire-формат: 0 == канал 1 */

/* ---- 14-bit оси (донор DJI C5: два стика, 05_pult_dji_c5.md) -----------
 * Порядок на проводе: ВСЕГДА MSB, затем LSB (CC#N, затем CC#N+32).
 * Приёмник применяет значение по приходу LSB; если вместо LSB пришло
 * что-то другое — fallback: применить MSB<<7 (см. module/main.c).
 * Левый стик:  Y=DRIVE (rate), X=BIAS (momentary вокруг центра).
 * Правый стик: Y=CUTOFF (rate), X=RESO (momentary вокруг базы модуля).
 *
 * Шкалы и полярности CV на стороне модуля (решение D1, 03_schematics S9.1):
 *   rate-оси DRIVE, CUTOFF:   0..16383 -> 0…+5 В, старт с 0
 *   momentary-оси BIAS, RESO: 8192 = центр = 0 В, края = ±5 В            */
#define CC_JOY_X_MSB            16u         /* BIAS,   левый X  */
#define CC_JOY_X_LSB            48u
#define CC_JOY_Y_MSB            17u         /* DRIVE,  левый Y  */
#define CC_JOY_Y_LSB            49u
#define CC_CUT_MSB              18u         /* CUTOFF, правый Y */
#define CC_CUT_LSB              50u
#define CC_RESO_MSB             19u         /* RESO,   правый X */
#define CC_RESO_LSB             51u

#define AXIS14_CENTER           8192u       /* центр momentary-оси */
#define AXIS14_MAX              16383u

/* ---- 7-bit ------------------------------------------------------------*/
#define CC_DIAL                 20u         /* gimbal dial DJI -> нормаль MIX-in; 64 = нет офсета */
#define DIAL7_CENTER            64u

/* DEPRECATED для пульта: LEVEL/TONE — аналоговые ручки МОДУЛЯ (05 §2.2).
 * Дефайны оставлены: модуль может принимать их извне (DAW) в будущем.  */
#define CC_LEVEL                7u
#define CC_TONE                 74u

/* ---- Тумблеры ----------------------------------------------------------*/
#define CC_ARM                  64u         /* 0 / 127          */
#define CC_MODE                 80u         /* 0 / 64 / 127     */
#define CC_LINK                 81u         /* 0 / 127 — историческое имя кнопки Fn   */
#define CC_HOLD                 CC_LINK     /* D20 п. 17: Fn = HOLD, заморозка осей    */

/* Значения CC_MODE */
#define MODEVAL_SHAPER          0u
#define MODEVAL_RING            64u
#define MODEVAL_GATE            127u

/* ---- Ноты (gate-события) ----------------------------------------------*/
#define NOTE_JOY_PRESS          36u         /* C2: кнопка Shutter пульта = GATE */
#define NOTE_FOOT               37u         /* C#2: LEGACY — педали на пульте нет; модуль
                                             * принимает ноту как второй источник GATE (DAW) */
#define NOTE_VELOCITY           100u

/* ---- Статус-байты ------------------------------------------------------*/
#define MIDI_ST_CC(ch)          (uint8_t)(0xB0u | ((ch) & 0x0Fu))
#define MIDI_ST_NOTE_ON(ch)     (uint8_t)(0x90u | ((ch) & 0x0Fu))
#define MIDI_ST_NOTE_OFF(ch)    (uint8_t)(0x80u | ((ch) & 0x0Fu))
#define MIDI_RT_ACTIVE_SENSE    0xFEu       /* heartbeat пульта, см. ниже */

/* ---- 14-bit упаковка ---------------------------------------------------*/
static inline uint8_t midi14_msb(uint16_t v14) { return (uint8_t)((v14 >> 7) & 0x7Fu); }
static inline uint8_t midi14_lsb(uint16_t v14) { return (uint8_t)(v14 & 0x7Fu); }
static inline uint16_t midi14_join(uint8_t msb, uint8_t lsb)
{
    return (uint16_t)(((uint16_t)(msb & 0x7Fu) << 7) | (lsb & 0x7Fu));
}

/* ---- Тайминги протокола (обе стороны должны совпадать) -----------------
 * Пульт шлёт только изменения, поэтому при неподвижных стиках в линии тихо.
 * Чтобы модуль отличал «тихо» от «линк умер», пульт шлёт Active Sensing
 * (0xFE) каждые MIDI_ACTIVE_SENSE_MS. Модуль считает линк потерянным, если
 * нет НИ ОДНОГО байта (включая 0xFE) дольше MIDI_LINK_TIMEOUT_MS, либо если
 * USB-стек сообщил об отключении устройства.                              */
#define AXIS_RATE_LIMIT_MS      5u          /* >= 5 мс между парами CC одной оси (~200 Гц) */
#define MIDI_ACTIVE_SENSE_MS    250u        /* период heartbeat пульта                      */
#define MIDI_LINK_TIMEOUT_MS    500u        /* тишина дольше -> линк потерян, значения держим */
#define LSB_WAIT_TIMEOUT_MS     20u         /* MSB пришёл, LSB нет -> применить MSB<<7      */

#endif /* ISMY_MIDI_MAP_H */
