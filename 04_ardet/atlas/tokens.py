#!/usr/bin/env python3
"""Куда уходят токены: python3 -I atlas/tokens.py [папка записей] [с какого дня ГГГГ-ММ-ДД]
Читает записи Claude Code (~/.claude/projects/<проект>/<сессия>.jsonl и subagents/), поле usage каждого запроса; один запрос лежит в записи
несколькими строками — считается один раз. «Вес» — в ценах нового ввода: чтение из кэша 0,05 (Opus 5.5–5.6; у других моделей иначе), запись на 5 минут
1,25, на час 2, вывод 5. Показывает: главный чат и помощники, на что идёт вес, размер окна, запуски помощников и чем забивается окно."""
import collections, glob, json, os, re, statistics as st, sys
K = dict(read=0.05, w5=1.25, w1=2, out=5)
root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')), key=os.path.getmtime))
since = sys.argv[2] if len(sys.argv) > 2 else ''
def scan(f):
    R, names, fill, buf, prev, last = {}, {}, collections.Counter(), [], None, (None, 0)
    for ln in open(f, encoding='utf-8'):
        try: d = json.loads(ln)
        except ValueError: continue
        m, t = d.get('message') or {}, d.get('type'); c = m.get('content')
        if t == 'assistant':
            u, w = m.get('usage') or {}, (m.get('usage') or {}).get('cache_creation') or {}; k = d.get('requestId') or m.get('id')
            for b in c if isinstance(c, list) else []:
                if b.get('type') == 'tool_use': names[b['id']] = b['name']
            r = dict(t=d.get('timestamp', ''), new=u.get('input_tokens', 0), read=u.get('cache_read_input_tokens', 0), w5=w.get('ephemeral_5m_input_tokens', 0), w1=w.get('ephemeral_1h_input_tokens', 0), out=u.get('output_tokens', 0))
            win = r['new'] + r['read'] + r['w5'] + r['w1']
            if k not in R:
                if prev is not None and win > prev:                      # прирост окна: свой вывод, остальное — пришедшее, по длине
                    own = min(last[1], win - prev); fill['свой вывод'] += own; rest, L = win - prev - own, sum(n for _, n in buf)
                    for kind, n in buf: fill[kind] += rest * n / L if L else 0
                R[k], buf, prev = r, [], win
            else: R[k] = {q: max(R[k][q], r[q]) for q in r}
            last = (k, R[k]['out'])
        elif t == 'user':
            for b in c if isinstance(c, list) else [dict(type='text', text=str(c or ''))]:
                x = b.get('content') if b.get('type') == 'tool_result' else [b]; kind = 'ответы: ' + names.get(b.get('tool_use_id'), '?') if b.get('type') == 'tool_result' else 'сообщения'
                for q in x if isinstance(x, list) else [dict(type='text', text=str(x or ''))]: buf.append(('картинки', 4500) if q.get('type') == 'image' else (kind, len(q.get('text', ''))))
        elif t == 'attachment': a = d.get('attachment') or {}; buf.append(('среда: ' + str(a.get('type')), len(json.dumps(a, ensure_ascii=False))))
    return [r for r in R.values() if r['t'] >= since], fill
W = lambda r: r['new'] + sum(r[k] * v for k, v in K.items()); win = lambda r: r['new'] + r['read'] + r['w5'] + r['w1']; M = lambda x: f'{x / 1e6:.1f}M'
main, subs = {f: scan(f) for f in glob.glob(root + '/*.jsonl')}, {f: scan(f) for f in glob.glob(root + '/*/subagents/**/*.jsonl', recursive=True) if not f.endswith('journal.jsonl')}
for name, G in (('главный чат', main), ('помощники', subs)):
    L = [r for v, _ in G.values() for r in v]; F = sum((f for _, f in G.values()), collections.Counter()); T = sum(F.values()) or 1
    if not L: continue
    print(f"{name}: запросов {len(L)}, вес {M(sum(map(W, L)))} — перечитывание {M(sum(r['read'] for r in L) * K['read'])}, запись в кэш {M(sum(r['w5'] * K['w5'] + r['w1'] * K['w1'] for r in L))}, вывод {M(sum(r['out'] for r in L) * K['out'])}; окно: медиана {int(st.median(map(win, L)))}, наибольшее {max(map(win, L))}")
    print('  окно забивают:', ', '.join(f'{k} {100 * v / T:.0f} %' for k, v in F.most_common(6)))
runs = collections.defaultdict(list)
for f, (L, _) in subs.items(): runs[(re.search(r'wf_[\w-]+', f) or re.search(r'agent-\w{6}', f)).group(0)] += L
for k, L in sorted(((k, L) for k, L in runs.items() if L), key=lambda q: q[1][0]['t']): print(f"  {min(r['t'] for r in L)[5:16]} {k:20s} запросов {len(L):4d}, вес {M(sum(map(W, L)))}")
