"""One-time prep for the typewriter model (run: python scripts/prepare-model.py).

Reads the source OBJ and textures from .model-src/source (unpacked from the zip),
splits the merged "Keys-and-levers" object into one object per key (lever + rim + top),
named key_<char code>, plus "space", and writes web-sized textures.
Output: public/typewriter/typewriter.obj and *.webp.
"""
import collections
import os
from PIL import Image

SRC = '.model-src/source'
OUT = 'public/typewriter'
OBJ = os.path.join(SRC, '1930-type-typewriter.obj')
# Rows from the back of the machine to the front, left to right; counts match the model (10/11/11/10).
ROWS = ['1234567890', 'QWERTYUIOP-', "ASDFGHJKL;'", 'ZXCVBNM,.?']

V, VT, VN, lines_by_obj = [], [], [], collections.OrderedDict()
cur = None
for line in open(OBJ):
    if line.startswith('v '):
        V.append(tuple(map(float, line.split()[1:4])))
    elif line.startswith('vt '):
        VT.append(line)
    elif line.startswith('vn '):
        VN.append(line)
    elif line.startswith('o '):
        cur = line[2:].strip().split('.')[0].lower()
        lines_by_obj[cur] = []
    elif line.startswith('f '):
        lines_by_obj[cur].append(line.split()[1:])

def vid(tok):
    return int(tok.split('/')[0]) - 1

# Connected parts of the keys object, joined by shared vertex positions.
faces = lines_by_obj.pop('keys-and-levers')
parent = {}
def find(a):
    while parent.setdefault(a, a) != a:
        parent[a] = parent[parent[a]]
        a = parent[a]
    return a
pos = lambda t: tuple(round(c, 4) for c in V[vid(t)])
for f in faces:
    for t in f[1:]:
        parent[find(pos(t))] = find(pos(f[0]))
parts = collections.defaultdict(list)
for f in faces:
    parts[find(pos(f[0]))].append(f)

def bounds(fs):
    pts = [V[vid(t)] for f in fs for t in f]
    return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]

info = []
for fs in parts.values():
    mn, mx = bounds(fs)
    info.append({'faces': fs, 'mn': mn, 'mx': mx, 'cx': (mn[0] + mx[0]) / 2, 'cz': (mn[2] + mx[2]) / 2})

# Key tops: small flat discs (8 faces). Levers: thin bars running from the back (z = -1.92).
tops = [p for p in info if len(p['faces']) == 8 and abs(p['cx']) < 3.25]
levers = [p for p in info if p['mn'][2] < -1.9 and p['mx'][0] - p['mn'][0] < 0.06]
rims = [p for p in info if len(p['faces']) == 48]
used = set()
objects = collections.OrderedDict()

rows = collections.defaultdict(list)
for t in tops:
    rows[round(t['mn'][1], 1)].append(t)
row_keys = sorted((k for k in rows if len(rows[k]) > 3), reverse=True)  # highest = back row; side keys dropped
assert [len(rows[k]) for k in row_keys] == [len(r) for r in ROWS], [len(rows[k]) for k in row_keys]
for chars, k in zip(ROWS, row_keys):
    for ch, top in zip(chars, sorted(rows[k], key=lambda t: t['cx'])):
        rim = min(rims, key=lambda r: abs(r['cx'] - top['cx']) + abs(r['cz'] - top['cz']))
        # the lever whose front end reaches this key
        lever = min((l for l in levers if id(l) not in used),
                    key=lambda l: abs(l['cx'] - top['cx']) + abs(l['mx'][2] - top['cz']) * 0.5 + abs(l['mx'][1] - top['mn'][1]))
        for p in (top, rim, lever):
            used.add(id(p))
        objects[f'key_{ord(ch)}'] = top['faces'] + rim['faces'] + lever['faces']

space = [p for p in info if len(p['faces']) == 26]
for p in space:
    used.add(id(p))
objects['space'] = [f for p in space for f in p['faces']]
objects['keys-rest'] = [f for p in info if id(p) not in used for f in p['faces']]
for name, fs in lines_by_obj.items():
    objects[name] = fs

os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, 'typewriter.obj'), 'w') as out:
    out.write('# 1930s-style typewriter, keys split per key by scripts/prepare-model.py\n')
    out.writelines(f'v {x:.5f} {y:.5f} {z:.5f}\n' for x, y, z in V)
    out.writelines(VT)
    out.writelines(VN)
    for name, fs in objects.items():
        out.write(f'o {name}\n')
        out.writelines('f ' + ' '.join(f) + '\n' for f in fs)
print('objects:', len(objects), 'keys:', sum(n.startswith('key_') for n in objects))

def tex(name):
    return Image.open(os.path.join(SRC, f'1930-type-typewriter-{name}.png'))

tex('base-color-v2').convert('RGB').save(os.path.join(OUT, 'color.webp'), quality=90)
tex('normal').convert('RGB').resize((2048, 2048), Image.LANCZOS).save(os.path.join(OUT, 'normal.webp'), quality=92)
# three.js reads roughness from green and metalness from blue, so both share one file.
rough = tex('roughness-v2').convert('L').resize((2048, 2048), Image.LANCZOS)
metal = tex('metallic').convert('L').resize((2048, 2048), Image.LANCZOS)
Image.merge('RGB', (Image.new('L', (2048, 2048), 255), rough, metal)).save(os.path.join(OUT, 'rough-metal.webp'), quality=90)
tex('opacity').convert('L').save(os.path.join(OUT, 'alpha.webp'), quality=90)
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
