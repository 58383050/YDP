import csv

p = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
rows = list(csv.reader(open(p, encoding='utf-8-sig', newline='')))
ev = {
    'G-CAND-500': 'tests/integration/b03/479-society-archive.test.mjs（6 例，含真实端点 GET /api/waterfall?societyId）',
    'G-CAND-128': 'tests/unit/b03/1006-error-button-f13.test.mjs（5 例）；tests/integration/b03/1006-error-entry-real-chain.test.mjs（同一 taskId 贯通）',
}
n = 0
for r in rows[1:]:
    if r[0] in ev:
        r[8] = ev[r[0]]
        n += 1
csv.writer(open(p, 'w', encoding='utf-8-sig', newline='')).writerows(rows)
print('updated', n)
