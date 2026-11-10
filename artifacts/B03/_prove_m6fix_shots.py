# prove-it 整改 r1 证据：重新程序核 screenshots/ 全部 PNG（PVR-E01 修复后）。
# 用法：python _prove_m6fix_shots.py  （在 artifacts/B03/ 下执行）
# 只读扫描，产出 prove-m6fix-shots.txt；不写任何 PNG。
import os
import struct
from collections import Counter

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(ROOT, 'screenshots')
OUT = os.path.join(ROOT, 'prove-m6fix-shots.txt')

dirs, files = {}, []
for entry in sorted(os.listdir(SHOTS)):
    d = os.path.join(SHOTS, entry)
    if not os.path.isdir(d):
        continue
    pngs = sorted(f for f in os.listdir(d) if f.endswith('.png'))
    dirs[entry] = pngs
    files.extend((entry, f) for f in pngs)


def ihdr_size(path):
    with open(path, 'rb') as fh:
        head = fh.read(24)
    if len(head) < 24 or head[:8] != b'\x89PNG\r\n\x1a\n' or head[12:16] != b'IHDR':
        return None
    w, h = struct.unpack('>II', head[16:24])
    return w, h


total = len(files)
bad = []
sizes = []
dims = Counter()
for sub, name in files:
    p = os.path.join(SHOTS, sub, name)
    n = os.path.getsize(p)
    if n <= 0:
        bad.append((sub, name, 'empty'))
        continue
    sizes.append(n)
    d = ihdr_size(p)
    if d is None:
        bad.append((sub, name, 'sig/ihdr'))
        continue
    dims[d] += 1

s_names = [name for sub, name in files
           if sub == 'account-buttons-interaction' and any(f'-s{i}-' in name for i in range(1, 7))]
lines = [f'总张数: {total}']
for entry, pngs in dirs.items():
    lines.append(f'  {entry}: {len(pngs)} 张')
lines.append(f'逐张 >0 B 且 PNG 签名+IHDR 尺寸有效: {"PASS" if not bad else "FAIL " + repr(bad)}')
lines.append(f'字节范围: {min(sizes)}–{max(sizes)} B')
lines.append(f'尺寸分布: {dict(sorted(dims.items(), key=lambda kv: -kv[1]))}')
lines.append(f's1–s6 交互步骤截图: {len(s_names)} 张')
for name in sorted(s_names):
    lines.append(f'   {name}')

with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
    fh.write('\n'.join(lines) + '\n')
print(f'PNG_TOTAL {total} / BAD {len(bad)} / OUT {os.path.basename(OUT)}')
