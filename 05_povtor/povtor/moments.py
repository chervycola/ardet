"""Сведение сигналов: каждому моменту балл, сильные идут в повтор."""

WEIGHT = {"goal": 1.0, "shot": 0.4, "crowd": 0.0, "mark": 1.0}
THRESHOLD = 0.8
REACT = (-1.0, 4.0)     # зал отвечает на бросок в этом промежутке, с
COOLDOWN = 5.0          # моменты ближе этого сливаются в один повтор


def crowd_bonus(rise):
    """+6 дБ над фоном дают 0,4 балла, +12 дБ и больше — 0,8."""
    return round(min(0.8, 0.4 * rise / 6.0), 2)


def merge(hoops, crowd, marks, threshold=THRESHOLD):
    """hoops: {кольцо: события}. Возвращает моменты по времени, у каждого балл и причины."""
    found = [dict(e, hoop=h, score=WEIGHT[e["kind"]], why=[e["kind"]])
             for h, events in hoops.items() for e in events]
    found += [{"t": float(t), "kind": "mark", "hoop": None, "score": 1.0, "why": ["mark"]} for t in marks]
    for c in crowd:
        near = [e for e in found if REACT[0] <= c["t"] - e["t"] <= REACT[1] and "crowd" not in e["why"]]
        if near:
            e = max(near, key=lambda e: e["score"])
            e["why"].append("crowd")
            e["rise"] = c["rise"]
            e["score"] = round(e["score"] + crowd_bonus(c["rise"]), 2)
        else:
            # зал взорвался сам по себе: само событие было чуть раньше крика
            found.append({"t": round(max(0.0, c["t"] - 1.0), 2), "kind": "crowd", "hoop": None,
                          "rise": c["rise"], "score": crowd_bonus(c["rise"]), "why": ["crowd"]})
    found.sort(key=lambda e: e["t"])
    for e in found:
        e["replay"] = False
    for e in sorted(found, key=lambda e: -e["score"]):
        if e["score"] < threshold:
            break
        if all(abs(e["t"] - x["t"]) >= COOLDOWN for x in found if x["replay"]):
            e["replay"] = True
    return found
