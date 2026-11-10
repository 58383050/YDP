# prove-it 整改 r1 补正：分集合程序核 screenshots/（主控指出的口径混写订正）。
# 用法：python _prove_m6fix_shots2.py  （在 artifacts/B03/ 下执行）
# 只读扫描，产出 prove-m6fix-shots2.txt；不写任何 PNG。
# 集合 A = 12 个 spec 目录；集合 B = 6 个历史调试残留目录。两集合分别统计。
import os
import struct
from collections import Counter

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(ROOT, 'screenshots')
OUT = os.path.join(ROOT, 'prove-m6fix-shots2.txt')

SPEC_DIRS = [
    'account-buttons-interaction', 'account-buttons-visual', 'exception-filter',
    'fast-scroll', 'other-sources', 'panel-shell', 'platform-accounts',
    'platform-connection', 'review-workbench', 'row-state', 'smoke',
    'source-manager',
]
RESIDUE_DIRS = ['__probe', '__probe2', 'dbg', 'dbg-dark', 'dbg2', 'dbg3']


def ihdr_size(path):
    with open(path, 'rb') as fh:
        head = fh.read(24)
    if len(head) < 24 or head[:8] != b'\x89PNG\r\n\x1a\n' or head[12:16] != b'IHDR':
        return None
    return struct.unpack('>II', head[16:24])


def scan(dirs):
    per, files = {}, []
    for entry in dirs:
        d = os.path.join(SHOTS, entry)
        pngs = sorted(f for f in os.listdir(d) if f.endswith('.png'))
        per[entry] = pngs
        files.extend((entry, f) for f in pngs)
    bad, sizes, dims = [], [], Counter()
    for sub, name in files:
        p = os.path.join(SHOTS, sub, name)
        n = os.path.getsize(p)
        if n <= 0:
            bad.append((sub, name, 'empty'))
            continue
        sizes.append(n)
        r = ihdr_size(p)
        if r is None:
            bad.append((sub, name, 'sig/ihdr'))
            continue
        dims[r] += 1
    return per, files, bad, sizes, dims


def fmt(title, per, files, bad, sizes, dims, with_names):
    lines = [f'[{title}] 张数: {len(files)}']
    for entry, pngs in per.items():
        lines.append(f'  {entry}: {len(pngs)} 张')
    lines.append(f'  逐张 >0 B 且 PNG 签名+IHDR 尺寸有效: {"PASS" if not bad else "FAIL " + repr(bad)}'
                 + (f'（{len(files)}/{len(files)}）' if not bad else ''))
    lines.append(f'  字节范围: {min(sizes)}–{max(sizes)} B')
    lines.append(f'  尺寸分布: {dict(sorted(dims.items(), key=lambda kv: (-kv[1], kv[0])))}')
    if with_names:
        for sub, name in files:
            lines.append(f'   {sub}/{name}')
    return lines


a = scan(SPEC_DIRS)
b = scan(RESIDUE_DIRS)
total = len(a[1]) + len(b[1])

lines = [f'磁盘合计: {total} 张 = spec 目录 {len(a[1])} 张 + 残留目录 {len(b[1])} 张（残留不计入 gate 3 判定）']
lines += fmt('集合 A = 12 个 spec 目录', *a, with_names=False)
lines += fmt('集合 B = 6 个历史调试残留目录', *b, with_names=False)

with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
    fh.write('\n'.join(lines) + '\n')
print(f'SPEC_TOTAL {len(a[1])} / RESIDUE_TOTAL {len(b[1])} / SPEC_BAD {len(a[2])} / RESIDUE_BAD {len(b[2])}')
