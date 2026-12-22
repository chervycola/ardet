"""Чтение видео и звука через ffmpeg. Весь файл в память не грузится."""
import json
import subprocess

import numpy as np

FPS = 30          # все сигналы считаем на этой частоте
NET_H = 28        # к такой высоте в пикселях приводим вырезанную сетку
RATE = 16000      # частота звука


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path],
        capture_output=True, encoding="utf-8", errors="replace")
    if out.returncode:
        raise SystemExit(f"Не открывается видео {path}: {out.stderr.strip()}")
    info = json.loads(out.stdout)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    if v is None:
        raise SystemExit(f"В файле нет видео: {path}")
    return {
        "width": v["width"], "height": v["height"],
        "duration": float(info["format"]["duration"]),
        "audio": any(s["codec_type"] == "audio" for s in info["streams"]),
    }


def read_crops(path, boxes):
    """Отдаёт кадр за кадром серые вырезки по каждой рамке [x0, y0, x1, y1].

    Декодируем видео один раз на камеру, сколько бы колец на ней ни было.
    """
    sizes, parts = [], []
    split = "".join(f"[s{i}]" for i in range(len(boxes)))
    graph = f"[0:v]fps={FPS},split={len(boxes)}{split}"
    for i, (x0, y0, x1, y1) in enumerate(boxes):
        w = max(4, round((x1 - x0) * NET_H / (y1 - y0)))
        sizes.append(w)
        graph += (f";[s{i}]crop={x1 - x0}:{y1 - y0}:{x0}:{y0}:exact=1,"
                  f"scale={w}:{NET_H}:flags=area,format=gray[c{i}]")
        parts.append(f"[c{i}]")
    if len(boxes) > 1:
        graph += ";" + "".join(parts) + f"hstack=inputs={len(boxes)}[out]"
    else:
        graph += ";[c0]null[out]"
    total = sum(sizes)
    proc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", path, "-an", "-filter_complex", graph,
         "-map", "[out]", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, bufsize=1 << 22)
    n = total * NET_H
    edges = np.cumsum([0] + sizes)
    while True:
        buf = proc.stdout.read(n)
        if len(buf) < n:
            break
        frame = np.frombuffer(buf, np.uint8).reshape(NET_H, total)
        yield [frame[:, a:b] for a, b in zip(edges[:-1], edges[1:])]
    err = proc.communicate()[1].decode(errors="replace").strip()
    if proc.returncode:
        raise SystemExit(f"ffmpeg не дочитал {path}: {err}")


def read_audio(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", str(RATE),
         "-f", "s16le", "-"], capture_output=True)
    if raw.returncode:
        raise SystemExit(f"Не читается звук {path}: {raw.stderr.decode(errors='replace').strip()}")
    return np.frombuffer(raw.stdout, np.int16).astype(np.float32) / 32768
