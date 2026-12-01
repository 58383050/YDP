B11_M1_RED_FIX_R6: PASS

# B11 M1 用例整改 r6（seq16 判据恒假，一次修净）

- 席位：codeg「编码+审核组」执行席（新会话）；只改 `tests/integration/b11/16-no-library-scale.test.mjs` 与本报告，`src/`、`fill.json`、`rule-table.md` 未动。
- 依据：`artifacts/B11/review/m1-first-r6.md` 的 F-02。
- 开工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=4271c85c4db9ac57028f1c5cc326d4530a41eefbefc41863cd9a91c540c29d36`。
- 修法：删除不可达的 `scaleFields` 第二遍历；`numericFields` 同时携带字段名与数值；唯一判据 `SCALE_FIELD(routePath, field, value)` 直接复用 `retainedFor` 的同一张 (path, field) 白名单，判据形状与调用面一致。命中时在 `unlisted` 项后追加 `[scale-name]`，不新增第二张白名单、不做路径级放行。

| 用例文件:行 | 判据签名 | 自检断言 | A/B/C 注入末行 |
|---|---|---|---|
| `tests/integration/b11/16-no-library-scale.test.mjs:97` | `SCALE_FIELD(routePath, field, value)`；`:99` 为 `typeof value === 'number' && !retainedFor(routePath, field) && SCALE_NAME.test(leaf)` | `:102` 用例；`:103-108` 断言坏键 `libraryTotal`/`byArtist`/`totalWorks` 为真、保留字段 `total`/`page`/`pageSize`/`health` 为假 | 见下方 A/B/C 三行 |
| `tests/integration/b11/16-no-library-scale.test.mjs:16` | `SCALE_NAME` 只作字段命名模式；保留字段排除在 `:97` 同一判据内 | `:102` 自检先行执行，判据再次写空会直接红 | 三条注入均使主用例变红，自检保持绿 |

## 自检与注入实测

```text
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 2 / # fail 0 / # skipped 0
```

注入在 `D:/tmp/b11-r6-fix` 独立副本（只复制 `src/`、`tests/`、`package.json`，`node_modules` 为 junction 指向工作区），工作区 `src/` 无残留。

```text
A /api/dashboard/results 新增 libraryTotal:120
# tests 2 / # pass 1 / # fail 1
actual: ['/api/dashboard/results $.libraryTotal [scale-name]']

B /api/library/status 新增 byArtist:120
# tests 2 / # pass 1 / # fail 1
actual: ['byArtist']

C pathConfig.status() 新增 libraryTotal:120
# tests 2 / # pass 1 / # fail 1
actual: ['root','backupDir','backupDirSource','backupHistory','packageRoot','pendingRoot','migrationState','paused','pauseReasons','pathAvailable','libraryTotal']
```

## 验证

```text
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 2 / # fail 0 / # skipped 0

node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b11 与 tests/integration/b11 的 10 个测试文件>
# tests 11 / # pass 11 / # fail 0 / # skipped 0

node --test --test-concurrency=1 --test-reporter=tap
# tests 2237 / # pass 2236 / # fail 0 / # skipped 1

node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out D:/tmp/b11-r6-contract.json
SNAPSHOT modules=434 seq=221/10 missing=0 state=19 out=../../../tmp/b11-r6-contract.json
```

- 体积：`tests/integration/b11/16-no-library-scale.test.mjs` 13471 B；按 `.git/hooks/pre-commit` 同一扩展名集合扫 `src,tests`，`CODE_COUNT=0`。
- 路径级豁免：无；`RETAINED_FIELDS` 仍为 52 条 (path, field) 白名单，每条带用途理由；无路径级 continue。
- 不改账目：`artifacts/B11/fill.json` 与 `artifacts/B11/rule-table.md` 只读。
- 收工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=0264159659f60f1a0b354cfbf33966c9be40011199c5786cf2862ca6f638477e`。

## 最高要求表态

- 2 模块化：本轮只在测试文件内部收拢判据到单一函数；无新模块、无跨层深引用、无 `extends`、无新增可变状态；文件 13471 B ≤ 20000 B。
- 3 禁止补丁套补丁：删除重复的 `scaleFields`/`SCALE_KEY`/`SCALE_GROUP` 分支；命名与白名单共用一个判据，无覆写、旁路或兼容层。
- 4 禁止给不存在的东西加判定：自检是真实可跑的用例；判据只判断扫描器真实返回的字段；`SCALE_FIELD` 有本文件真实调用方，无不可达分支。
- 5 良好修改空间：坏键模式、保留理由与判据各只有一处；新增保留字段只改一张白名单，新增坏键模式只改一个正则。

B11_M1_RED_FIX_R6: selftest=PASS closed=1/1 missing=0

收工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=0264159659f60f1a0b354cfbf33966c9be40011199c5786cf2862ca6f638477e`
