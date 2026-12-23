"""Детектор кольца.

Гол выдаёт сетка, а не мяч. После гола она раскачивается 0,5–1 с, и это видно со всех
камер сразу. Мяч, пролетевший перед кольцом, задевает рамку на 0,1–0,2 с и чаще всего
на одной камере. Поэтому меряем долю изменившихся пикселей в рамке сетки: как долго она
держится и как высоко поднимается, а потом берём по камерам минимум.
"""
import numpy as np

from .video import FPS, read_crops

LAG = 2            # сравниваем кадр с тем, что был 2 кадра назад
PIXEL = 20         # на столько должна измениться яркость пикселя (из 255)
ACTIVE = 0.06      # сетка «движется», если изменилось больше 6 % рамки
WINDOW = 1.2       # окно после касания, с

GOAL = {"swing": 0.8, "peak": 0.31}
SHOT = {"swing": 0.5, "peak": 0.12}


def net_motion(path, boxes):
    """Доля изменившихся пикселей в каждой рамке: массив [рамка, кадр]."""
    old, rows = [], []
    for crops in read_crops(path, boxes):
        now = [c.astype(np.int16) for c in crops]
        old.append(now)
        if len(old) <= LAG:
            rows.append([0.0] * len(boxes))
            continue
        before = old.pop(0)
        rows.append([float((np.abs(a - b) > PIXEL).mean()) for a, b in zip(now, before)])
    return np.array(rows, np.float32).T.reshape(len(boxes), -1)


def estimate_shift(ref, other, max_shift):
    """На сколько секунд вторая камера включена раньше первой: по совпадению раскачки сеток.

    ref и other — списки сигналов одних и тех же колец. Возвращает (сдвиг, уверенность 0..1).
    """
    n = 1 << int(np.ceil(np.log2(max(len(ref[0]), len(other[0])) * 2)))
    m = int(max_shift * FPS)
    total, norm = np.zeros(2 * m + 1), 0.0
    for a, b in zip(ref, other):
        # уровень ниже порога — это зрители и шум, для сведения он только мешает
        a, b = np.clip(a - 0.2, 0, None), np.clip(b - 0.2, 0, None)
        c = np.fft.irfft(np.conj(np.fft.rfft(a, n)) * np.fft.rfft(b, n), n)
        total += np.concatenate([c[-m:], c[:m + 1]])
        norm += float(np.linalg.norm(a) * np.linalg.norm(b))
    if norm == 0:
        return 0.0, 0.0
    k = int(np.argmax(total))
    return (k - m) / FPS, float(total[k] / norm)


def swing(motion):
    """Сколько секунд из ближайших WINDOW сетка движется и до какого пика доходит."""
    w = int(WINDOW * FPS)
    pad = np.concatenate([motion, np.zeros(w, np.float32)])
    acc = np.concatenate([[0], np.cumsum(pad > ACTIVE)])
    length = (acc[w:w + len(motion)] - acc[:len(motion)]) / FPS
    peak = np.lib.stride_tricks.sliding_window_view(pad, w)[:len(motion)].max(1)
    return length, peak


def find(motions):
    """motions: сигналы одного кольца со всех камер, уже сведённые по времени."""
    n = min(len(m) for m in motions)
    pairs = [swing(m[:n]) for m in motions]
    length = np.min([p[0] for p in pairs], 0)
    peak = np.min([p[1] for p in pairs], 0)
    events, t, hold = [], 0, int(1.5 * FPS)
    while t < n:
        if length[t] < SHOT["swing"] or peak[t] < SHOT["peak"]:
            t += 1
            continue
        # внутри одного касания берём кадр с самой долгой раскачкой
        stop = min(t + hold, n)
        q = t + int(np.argmax(length[t:stop] + 0.5 * peak[t:stop]))
        goal = length[q] >= GOAL["swing"] and peak[q] >= GOAL["peak"]
        # момент — когда сетка по-настоящему пошла: первый кадр выше половины пика
        strong = np.max([m[q:q + int(WINDOW * FPS)] for m in
                         (np.pad(m[:n], (0, int(WINDOW * FPS))) for m in motions)], 0)
        t0 = q + int(np.argmax(strong >= strong.max() / 2))
        events.append({"t": round(t0 / FPS, 2), "kind": "goal" if goal else "shot",
                       "swing": round(float(length[q]), 2), "peak": round(float(peak[q]), 2)})
        t = q + int(2.5 * FPS)
    return events
