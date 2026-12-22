"""Детектор зала: громкость относительно собственного фона последней минуты."""
import numpy as np

from .video import RATE

STEP = 0.1         # шаг, с
MEMORY = 60.0      # по скольким секундам прошлого считаем фон
RISE = 6.0         # на сколько дБ зал должен стать громче фона
SILENT = -80.0     # тише этого — пауза в записи, а не зал: в фон не берём
HOLD = 1.0         # и сколько секунд это держаться: свисток и удар мяча короче


def loudness(audio):
    """Громкость в дБ в полосе 300–4000 Гц: гул вентиляции и писк отрезаны."""
    n = int(RATE * STEP)
    k = len(audio) // n
    if k == 0:
        return np.zeros(0, np.float32)
    spec = np.abs(np.fft.rfft(audio[:k * n].reshape(k, n) * np.hanning(n), axis=1)) ** 2
    f = np.fft.rfftfreq(n, 1 / RATE)
    return 10 * np.log10(spec[:, (f >= 300) & (f <= 4000)].mean(1) + 1e-9)


def rise(db):
    """Превышение над фоном. Фон — медиана прошлого, будущее не подсматриваем."""
    m, h = int(MEMORY / STEP), int(HOLD / STEP)
    out = np.zeros(len(db), np.float32)
    for i in range(len(db)):
        past = db[max(0, i - m):i]
        past = past[past > SILENT]
        if len(past) < 50:              # первые 5 секунд фона ещё нет
            continue
        # минимум за HOLD секунд: короткий хлопок его не поднимет
        out[i] = db[i:i + h].min() - np.median(past) if i + h <= len(db) else 0
    return out


def find(r):
    events, i = [], 0
    while i < len(r):
        if r[i] < RISE:
            i += 1
            continue
        j = i
        while j < len(r) and r[j] >= RISE * 0.5:
            j += 1
        events.append({"t": round(i * STEP, 2), "kind": "crowd", "rise": round(float(r[i:j].max()), 1)})
        i = j + int(2 / STEP)
    return events
