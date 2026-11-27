# -*- coding: utf-8 -*-
# B04 M6 r3 / E06：待依赖行「补依赖点」的前/后文本证据。
# r3 对 m6-sweep.md 的唯一改动＝给主表里建议终态为「待依赖 @B05/B06」的行，
# 在「判定依据」单元格末尾追加「；依赖点＝…」。因此把该后缀去掉即可逐字节复现整改前文本
# （反向构造，非另存快照）。终态分布与 FINAL 不变：34 / 50 / 4。
import re
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
SWEEP = ROOT / 'artifacts' / 'B04' / 'm6-sweep.md'
BEFORE = ROOT / 'artifacts' / 'B04' / 'evidence' / 'm6-r3-E06-before.txt'
AFTER = ROOT / 'artifacts' / 'B04' / 'evidence' / 'm6-r3-E06-after.txt'

lines = SWEEP.read_text(encoding='utf-8').splitlines()

# 主表逐行判定表＝「88 行逐行判定表」标题下、表头与「## 分布统计」之间的 88 行；
# 严格按区间切，避免「差异说明 | 623 | …待依赖 @B05/B06…」等子表行混入计数。
head = next(i for i, ln in enumerate(lines) if ln.startswith('| seq | 现状 | 已交付部段'))
foot = next(i for i, ln in enumerate(lines) if ln.startswith('## 分布统计'))
main_rows = [ln for ln in lines[head:foot] if re.match(r'^\|\s*\d+\s*\|', ln)]
dep_rows = [ln for ln in main_rows if '| 待依赖 @B05/B06 |' in ln]
with_point = [ln for ln in dep_rows if '依赖点＝' in ln]

dist = next(ln for ln in lines if ln.startswith('- **已实现 34 / 待依赖 50 / 未实现 4**'))
final = next(ln for ln in lines if ln.startswith('FINAL:'))

# 依赖点后缀在最后一个单元格内，以「；依赖点＝」开头到该单元格结束（下一个 | 或行尾）。
POINT = re.compile(r'；依赖点＝[^|]*')

# 三条代表行（词汇半区 135 / 组合根 engine 197 / gates 具体 seq 635）展示前后。
def row_of(seq):
    return next(ln for ln in main_rows if re.match(r'^\|\s*' + str(seq) + r'\s*\|', ln))

before_block, after_block = [], []
for s in (135, 197, 635):
    cur = row_of(s)
    before_block.append(f'[seq {s} 整改前]\n{POINT.sub("", cur)}')
    after_block.append(f'[seq {s} 整改后]\n{cur}')

BEFORE.write_text(
    'E06 整改前（据二审 r2 §E06 统计 + 反向构造：r3 唯一改动是追加「；依赖点＝…」，去掉即复现前态）\n'
    '===== 二审 r2 独立统计（逐字）=====\n'
    'DEPENDENT_ROWS=50\nCONCRETE_FOREIGN_TARGET_ROWS=6\nNO_CONCRETE_FOREIGN_TARGET=44\n'
    '结论：50 行待依赖中 44 行只写批次、缺具体外批目标/落点。\n'
    '===== 反向构造的整改前代表行（判定依据单元格末无「；依赖点＝…」）=====\n'
    + '\n\n'.join(before_block)
    + '\n\n===== 整改前计数 =====\n'
    + f'主表行数={len(main_rows)}\n'
    + f'建议终态=待依赖 @B05/B06 的行数={len(dep_rows)}\n'
    + '含「依赖点＝」的待依赖行数=0\n'
    + f'\n{dist}\n{final}\n',
    encoding='utf-8',
)

AFTER.write_text(
    'E06 整改后（m6-sweep.md 当前文本，逐字）\n'
    '===== 整改后代表行（判定依据单元格末追加「；依赖点＝…」）=====\n'
    + '\n\n'.join(after_block)
    + '\n\n===== 整改后计数 =====\n'
    + f'主表行数={len(main_rows)}\n'
    + f'建议终态=待依赖 @B05/B06 的行数={len(dep_rows)}\n'
    + f'含「依赖点＝」的待依赖行数={len(with_point)}\n'
    + f'\n===== 分布统计与 FINAL（逐字，未变）=====\n{dist}\n{final}\n',
    encoding='utf-8',
)

print('MAIN_ROWS=', len(main_rows))
print('DEPENDENT_ROWS=', len(dep_rows))
print('WITH_DEPENDENCY_POINT=', len(with_point))
print('DIST=', dist)
print('FINAL=', final)
