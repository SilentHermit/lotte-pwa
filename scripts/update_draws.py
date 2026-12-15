#!/usr/bin/env python3
"""Update local draw history from the public, independently maintained mirror."""
import json
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = 'https://raw.githubusercontent.com/papaya5rhw1984/lotto-data/main/'

def validate(rows, kind):
    key = 'draw_no' if kind == 'lotto' else 'round'
    if not isinstance(rows, list) or not rows:
        raise ValueError(f'{kind}: empty data')
    rows.sort(key=lambda x: x[key])
    if [r[key] for r in rows] != list(range(1, len(rows) + 1)):
        raise ValueError(f'{kind}: missing or duplicate rounds')
    clean = []
    for r in rows:
        if not isinstance(r.get('date'), str):
            raise ValueError(f'{kind}: invalid date')
        if kind == 'lotto':
            n = r['numbers']
            if len(n) != 6 or len(set(n)) != 6 or any(type(x) is not int or x < 1 or x > 45 for x in n):
                raise ValueError(f'lotto: invalid numbers at {r[key]}')
            if type(r['bonus_no']) is not int or not 1 <= r['bonus_no'] <= 45 or r['bonus_no'] in n:
                raise ValueError('Invalid bonus ball')
            row = {'draw_no': r[key], 'date': r['date'][:10], 'numbers': n, 'bonus_no': r['bonus_no']}
            if 'divisions' in r:
                prizes = [d.get('prize') for d in r['divisions']]
                if len(prizes) != 5 or any(p is not None and (type(p) is not int or not 0 < p <= 9007199254740991) for p in prizes):
                    raise ValueError('Invalid prizes')
                row['prizes'] = prizes
            clean.append(row)
        else:
            if type(r.get('group')) is not int or not 1 <= r['group'] <= 5 or not isinstance(r.get('first'), str) or len(r['first']) != 6 or not r['first'].isascii() or not r['first'].isdigit():
                raise ValueError(f'pension: invalid numbers at {r[key]}')
            bonus = r.get('bonus')
            if not isinstance(bonus,str) or len(bonus)!=6 or not bonus.isascii() or not bonus.isdigit():
                raise ValueError('Invalid pension bonus')
            clean.append({'bonus': bonus, 'round': r[key], 'date': r['date'][:10], 'group': r['group'], 'first': r['first']})
    return clean

def update(kind, filename, local_source=None):
    path = ROOT / 'data' / (kind + '.json')
    if local_source:
        incoming = json.loads((pathlib.Path(local_source) / filename).read_text())
    else:
        req = urllib.request.Request(SOURCE + filename, headers={'User-Agent': 'lotto-pwa-updater/1.0'})
        with urllib.request.urlopen(req, timeout=45) as response:
            incoming = json.load(response)
    clean = validate(incoming, kind)
    if kind == 'lotto' and not all('prizes' in row for row in clean):
        raise ValueError('Missing prize data')
    if path.exists():
        old = validate(json.loads(path.read_text()), kind)
        if len(clean) < len(old):
            raise ValueError(f'{kind}: refusing older data')
    path.write_text(json.dumps(clean, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{kind}: {len(clean)} rounds')

if __name__ == '__main__':
    source_dir = sys.argv[1] if len(sys.argv) > 1 else None
    for name, filename in [('lotto', 'all.json'), ('pension', 'pension.json')]:
        update(name, filename, source_dir)
