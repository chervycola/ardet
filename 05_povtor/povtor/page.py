"""Страница результата: плеер, лента времени с сигналами и список моментов."""
import json
import pathlib

import numpy as np

from .hoop import FPS
from .sound import STEP


def per_second(row, rate, n):
    """Максимум за каждую секунду: на ленте больше и не разглядеть."""
    k = int(round(rate))
    row = np.pad(row[:n * k], (0, max(0, n * k - len(row))))
    return [round(float(v), 2) for v in row.reshape(n, k).max(1)]


def write(path, cfg, found, data, with_video):
    names = list(cfg["cameras"])
    length = int(cfg["cameras"][names[0]]["duration"])
    rows = []
    for h, views in cfg["hoops"].items():
        m = []
        for n in views:
            s = round(cfg["cameras"][n]["shift"] * FPS)
            sig = data[f"net/{h}/{n}"]
            m.append(sig[s:] if s >= 0 else np.pad(sig, (-s, 0)))
        k = min(map(len, m))
        rows.append({"name": f"Кольцо {h}", "hoop": h, "max": 0.6,
                     "v": per_second(np.min([x[:k] for x in m], 0), FPS, length)})
    for key in data:
        if key.startswith("sound/"):
            s = round(cfg["cameras"][key[6:]]["shift"] / STEP)
            sig = data[key][max(0, s):]
            rows.append({"name": "Зал", "hoop": None, "max": 15,
                         "v": per_second(np.clip(sig, 0, None), 1 / STEP, length)})
    payload = json.dumps({"title": cfg.get("title", "Матч"), "length": length, "rows": rows,
                          "moments": found, "video": with_video}, ensure_ascii=False).replace("<", "\\u003c")
    html = pathlib.Path(__file__).with_name("page.html").read_text(encoding="utf-8")
    pathlib.Path(path).write_text(html.replace("/*DATA*/null", payload), encoding="utf-8")
