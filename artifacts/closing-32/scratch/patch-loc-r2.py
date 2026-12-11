import csv, json

# fill.json (loc uses backticks around paths)
FILL_REPL = {
    'G-CAND-165': [
        ('`src/server/main.js:111-113`（组合根注入 homepageOf）',
         '`src/server/main.js:103-109`（装配账号健康）＋`src/server/wiring/account-health.js:17-18`（homepageOf 注入已核实主页）'),
    ],
    'G-CAND-153': [
        ('`src/server/wiring/startup-jobs.js:41`（生产启动）',
         '`src/server/wiring/startup-jobs.js:42-43`（生产启动：显式补检一次＋定时器）'),
    ],
}

fp = 'artifacts/B03/fill.json'
fill = json.load(open(fp, encoding='utf-8'))
changed = []
for row in fill['rows'].values():
    for old, new in FILL_REPL.get(row['id'], []):
        if old in row['loc']:
            row['loc'] = row['loc'].replace(old, new)
            changed.append((row['id'], 'fill'))
json.dump(fill, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(fp, 'a', encoding='utf-8').write('\n')

# matrix csv (abbreviated loc, no backticks)
CSV_REPL = {
    'G-CAND-500': [
        ('src/server/waterfall/repository.js:209-219',
         'src/server/waterfall/repository.js:203-225（cardsOf 画师/社团同一选档出口）'),
    ],
    'G-CAND-165': [
        ('src/server/main.js:111-113',
         'src/server/main.js:103-109；src/server/wiring/account-health.js:17-18'),
    ],
    'G-CAND-153': [
        ('src/server/account-health/routes.js:22-30',
         'src/server/account-health/routes.js:22-30；src/server/wiring/startup-jobs.js:42-43'),
    ],
}

cp = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
rows = list(csv.reader(open(cp, encoding='utf-8-sig', newline='')))
for r in rows[1:]:
    for old, new in CSV_REPL.get(r[0], []):
        if old in r[6]:
            r[6] = r[6].replace(old, new)
            changed.append((r[0], 'csv'))
csv.writer(open(cp, 'w', encoding='utf-8-sig', newline='')).writerows(rows)
print('changed', changed)
