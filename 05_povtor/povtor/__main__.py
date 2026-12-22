"""python -m povtor {setka,run,check,efir} матч.json"""
import argparse
import json
import pathlib
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from . import cut, hoop, moments, page, sound
from .video import FPS, probe, read_audio

NAMES = {"goal": "гол", "shot": "бросок мимо", "crowd": "шум зала", "mark": "отметка"}


def load(path):
    path = pathlib.Path(path)
    cfg = json.loads(path.read_text(encoding="utf-8"))
    for name, cam in cfg["cameras"].items():
        cam["file"] = str((path.parent / cam["file"]).resolve())
        cam["name"] = name
        cam.update(probe(cam["file"]))
        cam.setdefault("shift", 0.0 if name == next(iter(cfg["cameras"])) else "auto")
    for h, views in cfg["hoops"].items():
        for name, (x0, y0, x1, y1) in views.items():
            cam = cfg["cameras"].get(name)
            if cam is None:
                raise SystemExit(f"Кольцо «{h}»: камеры «{name}» нет в списке cameras")
            if not (0 <= x0 < x1 <= cam["width"] and 0 <= y0 < y1 <= cam["height"]):
                raise SystemExit(f"Кольцо «{h}», камера «{name}»: рамка выходит за кадр "
                                 f"{cam['width']}×{cam['height']} или вывернута")
    return cfg


def ear(cfg):
    """Камера, с которой берём звук: указанная в sound или первая, где он есть."""
    name = cfg.get("sound") or next((n for n, c in cfg["cameras"].items() if c["audio"]), None)
    if name and name not in cfg["cameras"]:
        raise SystemExit(f"sound: камеры «{name}» нет в списке cameras")
    if name and not cfg["cameras"][name]["audio"]:
        raise SystemExit(f"sound: у камеры «{name}» нет звука")
    return name


def stamp(cfg):
    files = [[c["file"], pathlib.Path(c["file"]).stat().st_mtime_ns] for c in cfg["cameras"].values()]
    return json.dumps([files, cfg["hoops"], ear(cfg), hoop.LAG, hoop.PIXEL, sound.MEMORY, sound.HOLD],
                      ensure_ascii=False)


def signals(cfg, out):
    """Сигналы сеток и зала. Считаются один раз и лежат в signals.npz."""
    store, key = out / "signals.npz", stamp(cfg)
    if store.exists():
        old = np.load(store)
        if str(old["key"]) == key:
            return {k: old[k] for k in old.files if k != "key"}
    data = {}
    seen = {n: [h for h, v in cfg["hoops"].items() if n in v] for n in cfg["cameras"]}

    def one(name):
        cam, t = cfg["cameras"][name], time.time()
        rows = hoop.net_motion(cam["file"], [cfg["hoops"][h][name] for h in seen[name]])
        print(f"  камера {name}: {cam['duration'] / 60:.1f} мин записи за {time.time() - t:.0f} с", flush=True)
        return rows

    # камеры разбираем одновременно: основная работа идёт в ffmpeg, потокам Python не тесно
    with ThreadPoolExecutor() as pool:
        for name, rows in zip(seen, pool.map(lambda n: one(n) if seen[n] else [], seen)):
            for h, row in zip(seen[name], rows):
                data[f"net/{h}/{name}"] = row
    src = ear(cfg)
    if src:
        data[f"sound/{src}"] = sound.rise(sound.loudness(read_audio(cfg["cameras"][src]["file"])))
    np.savez_compressed(store, key=key, **data)
    return data


def sync(cfg, data):
    """Сводит камеры по времени первой. Сдвиг: момент t первой камеры = t + shift другой."""
    names = list(cfg["cameras"])
    ref = names[0]
    cfg["cameras"][ref]["shift"] = float(cfg["cameras"][ref]["shift"])
    for name in names[1:]:
        cam = cfg["cameras"][name]
        if cam["shift"] != "auto":
            continue
        both = [h for h, v in cfg["hoops"].items() if ref in v and name in v]
        if not both:
            raise SystemExit(f"Камера «{name}» не видит ни одного кольца вместе с «{ref}»: "
                             "впишите её shift в секундах вручную")
        cam["shift"], sure = hoop.estimate_shift([data[f"net/{h}/{ref}"] for h in both],
                                                 [data[f"net/{h}/{name}"] for h in both],
                                                 cfg.get("max_shift", 60))
        print(f"  камера {name}: сдвиг {cam['shift']:+.2f} с, уверенность {sure:.2f}")
        if sure < 0.3:
            raise SystemExit(f"Не получилось уверенно свести камеру «{name}» с «{ref}»: "
                             "впишите её shift в секундах вручную")


def aligned(signal, shift, rate):
    k = round(shift * rate)
    return signal[k:] if k >= 0 else np.concatenate([np.zeros(-k, signal.dtype), signal])


def detect(cfg, data, threshold):
    found = {}
    for h, views in cfg["hoops"].items():
        found[h] = hoop.find([aligned(data[f"net/{h}/{n}"], cfg["cameras"][n]["shift"], FPS) for n in views])
    crowd = []
    for k in data:
        if k.startswith("sound/"):
            crowd = sound.find(aligned(data[k], cfg["cameras"][k[6:]]["shift"], 1 / sound.STEP))
    return moments.merge(found, crowd, cfg.get("marks", []), threshold)


def clock(t):
    return f"{int(t) // 60}:{t % 60:04.1f}"


def run(a):
    cfg = load(a.config)
    out = pathlib.Path(a.out or pathlib.Path(a.config).with_suffix("")).resolve()
    out.mkdir(parents=True, exist_ok=True)
    print("Сигналы")
    data = signals(cfg, out)
    sync(cfg, data)
    if not any(k.startswith("sound/") for k in data):
        print("  звука в записи нет: работает только детектор кольца")
    found = detect(cfg, data, a.threshold)
    picked = [e for e in found if e["replay"]]
    print(f"\nМоментов: {len(found)}, в повтор: {len(picked)}")
    for i, e in enumerate(picked, 1):
        where = f", кольцо {e['hoop']}" if e["hoop"] else ""
        print(f"  {i:2} {clock(e['t']):>7}  балл {e['score']:.2f}  {NAMES[e['kind']]}{where}")
    if not a.no_cut:
        clips = out / "povtory"
        clips.mkdir(exist_ok=True)
        for old in clips.glob("[0-9][0-9][0-9]_*"):
            old.unlink()
        names = list(cfg["cameras"])
        voice = cfg["cameras"].get(ear(cfg))
        for i, e in enumerate(picked, 1):
            # порядок показа: как камеры записаны у кольца
            views = list(cfg["hoops"][e["hoop"]]) if e["hoop"] else names[:1]
            cams = [cfg["cameras"][n] for n in views]
            boxes = [cfg["hoops"][e["hoop"]][n] for n in views] if e["hoop"] else []
            base = f"{i:03}_{clock(e['t']).replace(':', '-').replace('.', '-')}"
            e["file"] = f"povtory/{base}.mp4"
            cut.replay(e, cams, boxes, out / e["file"], voice, smooth=not a.fast)
            if boxes:
                # кадры А и Б: крайние точки для нейропролёта
                cut.still(cams[0], e["t"] - 0.8, clips / f"{base}_A.jpg")
                cut.still(cams[-1], e["t"] + 0.1, clips / f"{base}_B.jpg")
            print(f"  нарезан {e['file']}")
        if picked:
            cut.reel([out / e["file"] for e in picked], out / "vse_povtory.mp4")
    shifts = {n: c["shift"] for n, c in cfg["cameras"].items()}
    (out / "moments.json").write_text(json.dumps({"shift": shifts, "moments": found}, ensure_ascii=False, indent=1),
                                      encoding="utf-8")
    page.write(out / "index.html", cfg, found, data, not a.no_cut)
    print(f"\nГотово: {out / 'index.html'}")


def check(a):
    """Сверка с ручной разметкой: {"goals": [секунды]} в шкале первой камеры."""
    cfg = load(a.config)
    out = pathlib.Path(a.out or pathlib.Path(a.config).with_suffix("")).resolve()
    out.mkdir(parents=True, exist_ok=True)
    data = signals(cfg, out)
    sync(cfg, data)
    got = [e["t"] for e in detect(cfg, data, moments.THRESHOLD) if e["kind"] == "goal"]
    want = json.loads(pathlib.Path(a.labels).read_text(encoding="utf-8"))["goals"]
    hit = [w for w in want if any(abs(w - g) <= 1.5 for g in got)]
    extra = [g for g in got if not any(abs(w - g) <= 1.5 for w in want)]
    print(f"Голов в разметке {len(want)}, найдено {len(hit)}, лишних {len(extra)}")
    for w in want:
        if w not in hit:
            print(f"  пропущен {clock(w)}")
    for g in extra:
        print(f"  лишний   {clock(g)}")
    return len(hit) == len(want) and not extra


def setka(a):
    """Кадр каждой камеры с координатной сеткой: по нему снимают рамку сетки кольца."""
    import cv2
    path = pathlib.Path(a.config)
    cfg = json.loads(path.read_text(encoding="utf-8"))
    for name, cam in cfg["cameras"].items():
        f = (path.parent / cam["file"]).resolve() if "file" in cam else cam["url"]
        info = probe(str(f))
        seek = ["-ss", str(a.at)] if "file" in cam else cam.get("args", [])
        raw = subprocess.run(["ffmpeg", "-v", "error", *seek, "-i", str(f), "-frames:v", "1",
                              "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True).stdout
        if not raw:
            raise SystemExit(f"На {a.at} с кадра нет: {f}")
        im = np.frombuffer(raw, np.uint8).reshape(info["height"], info["width"], 3)
        im = cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        for v in range(0, max(info["width"], info["height"]), 20):
            big = v % 100 == 0
            color = (0, 255, 255) if big else (110, 110, 110)
            cv2.line(im, (v * 2, 0), (v * 2, im.shape[0]), color, 1)
            cv2.line(im, (0, v * 2), (im.shape[1], v * 2), color, 1)
            if big:
                for q in range(0, max(im.shape[:2]), 400):
                    cv2.putText(im, str(v), (v * 2 + 3, q + 14), 0, 0.5, color, 1)
                    cv2.putText(im, str(v), (q + 3, v * 2 - 4), 0, 0.5, color, 1)
        for h, views in cfg.get("hoops", {}).items():
            v = views.get(name, "moving")
            for x0, y0, x1, y1 in ([v] if isinstance(v, list) else v.values() if isinstance(v, dict) else []):
                cv2.rectangle(im, (2 * x0, 2 * y0), (2 * x1, 2 * y1), (0, 0, 255), 2)
        to = path.with_name(f"{path.stem}_setka_{name}.png")
        to.write_bytes(cv2.imencode(".png", im)[1].tobytes())   # imwrite в Windows не понимает кириллицу
        print(to)


def main():
    p = argparse.ArgumentParser(prog="povtor", description="Находит моменты в записи матча и режет повторы")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("setka", help="кадры с координатами, чтобы отметить кольца")
    s.add_argument("config")
    s.add_argument("--at", type=float, default=5, help="секунда записи")
    s = sub.add_parser("run", help="найти моменты и нарезать повторы")
    s.add_argument("config")
    s.add_argument("--out", help="папка результата; по умолчанию рядом с файлом матча")
    s.add_argument("--threshold", type=float, default=moments.THRESHOLD, help="балл, с которого момент идёт в повтор")
    s.add_argument("--fast", action="store_true", help="замедлять без дорисовки кадров")
    s.add_argument("--no-cut", action="store_true", help="только найти, видео не резать")
    s = sub.add_parser("check", help="сверить найденные голы с ручной разметкой")
    s.add_argument("config")
    s.add_argument("labels")
    s.add_argument("--out")
    s = sub.add_parser("efir", help="прямой эфир: повтор с пролётом через пару секунд после гола")
    s.add_argument("config")
    s.add_argument("--out", default="efir.mp4", help="файл или поток: udp://, srt://, rtmp://")
    s.add_argument("--delay", type=float, default=2.0, help="не раньше чем через столько секунд после гола")
    s.add_argument("--time", type=float, help="закончить через столько секунд")
    s.add_argument("--from", dest="begin", type=float, default=0.0, help="для репетиции на записи: с какой секунды начать")
    s.add_argument("--workers", type=int, default=4, help="потоков на отрисовку")
    s.add_argument("--log", help="куда записать отчёт: моменты и задержки")
    a = p.parse_args()
    sys.stdout.reconfigure(errors="replace")     # консоль Windows знает не все знаки
    if a.cmd == "check":
        sys.exit(0 if check(a) else 1)
    if a.cmd == "efir":
        from . import live              # OpenCV нужен только здесь и в setka
        live.run(a)
        return
    {"run": run, "setka": setka}[a.cmd](a)


if __name__ == "__main__":
    main()
