B12_M2_FIX_R2: PASS

## §1074

- 改动文件:行：`tests/unit/b11/1074-no-legacy-premises.test.mjs:22`。文件仍在 `tests/unit/b11/`，文件名不变，seq 归属由文件名前缀 `1074-` 保持。
- 旧断言内容：`assert.match(redownload, /requestCard\(\{ workId: card\.workId, pageKey: card\.pageKey \}\)/);` —— 以字面量正则钉死旧适配器的精确源码文本与参数清单。
- 新断言：`assert.match(redownload, /requestCard\(\{/);` —— 只断言适配器经 `requestCard` 转接，不钉参数清单；该断言不再充当 1074 的主证据形态。
- 新证据形态：三项禁令继续由真实服务端/前端源码出面与真实路由表守卫承担（`tests/unit/b11/1074-no-legacy-premises.test.mjs:12-19,31-32`）；「外部删除后主动重下成功须更新已下载状态」由真实 SQLite、磁盘和下载链的 `tests/integration/download/738-deleted-redownload.test.js:21` 承担，不在本轮重写第二条权威实现。
- 实测末行：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/1074-no-legacy-premises.test.mjs` → `# tests 1 / # pass 1 / # fail 0`。

## §907 复查

三条目标用例单跑末行：

| 用例 | 末行 |
|---|---|
| `tests/integration/b12/907-manual-redownload-existing.test.mjs` | `# tests 1 / # pass 1 / # fail 0` |
| `tests/integration/download/588-redownload-triggers.test.js` | `# tests 4 / # pass 4 / # fail 0` |
| `tests/unit/b11/1074-no-legacy-premises.test.mjs` | `# tests 1 / # pass 1 / # fail 0` |

907 三断言仍在且未削弱：`tests/integration/b12/907-manual-redownload-existing.test.mjs:49` 的 `created=true`；`:53,64` 的替代名（`:53` 命中 `画师甲/907 p0 画师甲*.png`，`:64` 断言 `target_rel_path != relPath`）；`:65` 的原图字节不变。生产适配器 `src/server/download/redownload.js:5,8` 仍透传 `force`，未从适配器移除。

## §1105

`node --test --test-concurrency=1 --test-reporter=tap tests/integration/lifecycle/1105-exit.test.mjs` 三次单跑末行：

1. `# tests 14 / # pass 14 / # fail 0`
2. `# tests 14 / # pass 14 / # fail 0`
3. `# tests 14 / # pass 14 / # fail 0`

结论：偶发、单跑稳定。本轮不改 1105 的测试及产品代码。串行全量中该项也未复现失败。

## §技术出口表

| 项 | 命令 | 末行／结果 |
|---|---|---|
| 三条目标用例 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/907-manual-redownload-existing.test.mjs tests/integration/download/588-redownload-triggers.test.js tests/unit/b11/1074-no-legacy-premises.test.mjs` | `# tests 6 / # pass 6 / # fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `# tests 2277 / # pass 2276 / # fail 0 / # skipped 1`；确定性失败 0，偶发 0（1105 未复现） |
| 构建 | `node C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js run build` | `✓ built in 23.11s`；`BUILD_EXIT=0` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File` 过滤 12 个代码后缀中 `Length > 20000` | `CODE_COUNT=0` |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1746` |
| 归属快照 | `node tools/export-contract.mjs --seqs 833,884,907 --out D:/tmp/b12-m2-r2-contract.json` | `SNAPSHOT modules=434 seq=251/3 missing=0 state=20` |

显式声明：未把 `force` 从适配器移除；本轮 `src` 改动为零（唯一测试改动是 1074 行 22 的断言粒度，907 的 `force` 透传属上一轮已落修复，本轮保持不动）。

本次改法未违反最高要求第 2 项：仅缩小测试断言粒度，未新增 `extends`、未新增状态持有者、未引入跨模块深引用；第 3 项：1074 乙段沿用既有 738 权威行为用例，不复制实现、不设兼容层；第 4 项：断言仍指向真实 `requestCard` 调用面，未添加无调用方的公开面或不可达分支；第 5 项：参数清单只由生产实现表达，测试不再重复钉死同一事实，改动面仅一行。

FAIL行=0/1 gate=PASS
