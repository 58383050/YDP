# B03 勾选表现状实算（prove-it 整改 r2，只读）。
# 用法：python _b03_grows_count.py  （在 artifacts/B03/ 下执行）
# 以 fill.json 的规则 ID 关联工作副本勾选表 CSV，统计 B03 G 行（唯一规则 ID 口径）
# 及「已实现 / 待依赖 / 未实现」三分类；另列出 SUP/REQ 行现状。产出 grows-b03-count.txt。
import csv
import json
import os
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(ROOT, '..', 'acceptance', 'G_需求到新实现_验收矩阵.csv')
OUT = os.path.join(ROOT, 'grows-b03-count.txt')


def cls(s):
    if s.startswith('已实现'):
        return '已实现'
    if s.startswith('待依赖'):
        return '待依赖'
    return '未实现'


fill = json.load(open(os.path.join(ROOT, 'fill.json'), encoding='utf-8'))
by_id = defaultdict(list)
for k, v in fill['rows'].items():
    if v['id'].startswith('G-CAND'):
        by_id[v['id']].append(k)

with open(CSV, encoding='utf-8-sig', newline='') as f:
    data = list(csv.reader(f))[1:]
idx = {}
for n, r in enumerate(data):
    idx.setdefault(r[0], (n + 2, r))  # 行号=文件行号（含表头），重复 id 取首现

missing = [i for i in by_id if i not in idx]
st = Counter(cls(idx[i][1][9]) for i in by_id if i in idx)
sup_rows = [(n + 2, r[0], r[6], r[8], r[9]) for n, r in enumerate(data)
            if r[0].startswith(('SUP', 'REQ'))]

lines = [
    f"fill.json G-CAND 键数: {sum(len(v) for v in by_id.values())}（唯一规则 ID: {len(by_id)}，重复键 id: "
    + ', '.join(f'{i}[{",".join(ks)}]' for i, ks in by_id.items() if len(ks) > 1) + '）',
    f"CSV 缺行: {missing or '无'}",
    f"B03 G 行（唯一 ID 口径，CSV 第 10 列状态）: 合计 {sum(st.values())} = "
    f"已实现 {st.get('已实现', 0)} / 待依赖 {st.get('待依赖', 0)} / 未实现 {st.get('未实现', 0)}",
    '分类口径: 状态以「已实现/待依赖/未实现」开头判定，其余（未设计/不符等）归未实现',
    '',
    'SUP/REQ 行现状（CSV 行号 | 规则ID | 第7列实现位置 | 第9列实际证据 | 第10列状态）:',
]
for n, rid, c7, c9, c10 in sup_rows:
    lines.append(f'  L{n} | {rid} | {c7} | {c9} | {c10}')

with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
    fh.write('\n'.join(lines) + '\n')
print(f'G_ROWS {sum(st.values())} = {st.get("已实现", 0)}/{st.get("待依赖", 0)}/{st.get("未实现", 0)}'
      f' / MISSING {len(missing)} / OUT {os.path.basename(OUT)}')
