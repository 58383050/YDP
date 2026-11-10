# -*- coding: utf-8 -*-
"""r5 子类 B 实测：全 196 行扫描 ev/plan 中的「移交/证据在某批/归某批」注记，
列出每一条带此类注记的已实现行及其原文注记片段（无关键词先验：正则统一扫全部行）。"""
import json, re

d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
R = d['rows']

# 跨批/移交/证据在某批的注记句式
PAT = re.compile(r'[^。；|]{0,40}(?:证据在\s*B\d{2}|调度证据在|移交\s*B\d{2}|归\s*B\d{2}|在\s*B\d{2}(?:tests|验收|收口|侧|展示|调度|抓取|建立|实现)|最终验收证据所在批|本批不代验|本批不自建|本批不填|不擅自开始开发|GRILL ONLY|Grill阶段|尚未开发|未运行|只记录规格|仅规格|不实施调度器|不修改或启动任何原始源码|无源码修改)[^。；|]{0,40}')

out = []
out.append('=== 子类 B：带跨批/移交/未运行注记的【已实现】行 ===')
out.append('seq|id|status|hit_count|snippets')
count = 0
for s in sorted(R, key=int):
    r = R[s]
    blob = r['ev'] + '|' + r['plan'] + '|' + r['loc']
    hits = [m.group(0).strip() for m in PAT.finditer(blob)]
    if r['status'] == '已实现' and hits:
        count += 1
        out.append('%s|%s|%s|%d|%s' % (s, r['id'], r['status'], len(hits), ' ¦ '.join(hits)))
out.append('implemented rows with such notes = %d' % count)

# 也列出 未实现 行中带「移交 Bxx」的，作为对照（说明改判去向已存在）
out.append('')
out.append('=== 对照：未实现行中带「移交 Bxx」注记 ===')
for s in sorted(R, key=int):
    r = R[s]
    if r['status'] == '未实现':
        m = re.findall(r'移交\s*B\d{2}', r['ev'])
        if m:
            out.append('%s|%s|%s' % (s, r['id'], ','.join(sorted(set(m)))))

open('artifacts/B03/_r5_shift.out', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('implemented-with-notes=%d' % count)
