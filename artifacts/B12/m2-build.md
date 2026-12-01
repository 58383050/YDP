B12_M2_BUILD: PASS

## seq 832 · PF-004（作者自动更名与原图同目录一致）

- 义务段：`PF_CURRENT.json` PF-004「作者自动更名与原图同目录一致」；refs `Q213/Q289/Q291/Q293;F08-PATH-01`；note「用户已有路径保护决定，重建数据库阶段不搬旧图」。
- 红态输出：`node --test tests/unit/b12/832-name-order-renames-folder.test.mjs --test-reporter=tap` → `fail 1`，`TypeError: library.autoRenameOnNameOrder is not a function`；后续修正测试前提后再次红在 `'旧名' !== '新标准名'`（回调未搬目录/未更新 `artist_folder.rel_path`）。
- 改的文件:行：`src/server/http/routes.js:6`（从身份域公开读面推改名计划）、`:86`（`onNameOrder` 先交 `library.renamer.renameArtistFolder`，改名结果任一失败即抛错）、`:107`（同名换源不误发面板通知）；`tests/unit/b12/832-name-order-renames-folder.test.mjs:20`（真实 `createRoutes` + 真库 + 真目录 + 真 PUT）。
- 绿态末行：`node --test tests/unit/b12/832-name-order-renames-folder.test.mjs --test-reporter=tap` → `fail 0`。
- 反证点（改哪一处会让用例变红）：把 `http/routes.js` 的 `onNameOrder` 改回只调用 `applyNameOrder`，测试会在 `artist_folder.rel_path`、目录名与图片字节三处同时变红。

## seq 833 · PF-005（人工修正来源账号 P UID 与 D 标签）

- 义务段：`PF_CURRENT.json` PF-005「人工修正来源账号 P UID 与 D 标签」；refs `Q1-Q3;S10-2-B`；note「只有经人工批准与明确证据才能形成有效关联」。
- 红态输出：`node --test tests/integration/b12/833-confirm-requires-item-evidence.test.mjs --test-reporter=tap` → `fail 2`，两条均 `AssertionError: 'resolved' !== 'open'`（缺证据的确认仍结案）。
- 改的文件:行：`src/server/attribution/confirm.js:77`（`hasExplicitCorrectionEvidence`/`pendingCorrectionWithoutEvidence` 只从事项 `evidence` 与 `review_decision` 读事实）、`:159`（`confirmAccountBinding`、`confirmArtistLabel` 在待核且无明确来源证据时不写绑定、不结案）；`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:1`、`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:1`（真库＋真审核 HTTP 的正反例）。
- 绿态末行：`node --test tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/integration/attribution/decisions-confirm.test.js tests/unit/b12/833-manual-correction-approval-evidence.test.mjs --test-reporter=tap` → `fail 0`。
- 反证点（改哪一处会让用例变红）：删掉 `confirmAccountBinding` 的 `pendingCorrectionWithoutEvidence` 闸，P UID 无证据确认会重新改为 `resolved` 并写账号；删掉证据追加步骤，补证据后放行断言变红。

## seq 884 · PF-056（普通封面长期保留/损坏自动修复）

- 义务段：`PF_CURRENT.json` PF-056「普通封面长期保留/损坏自动修复」；refs `S07;Q139`；note「禁止例行全库/按画师手动清理」。
- 红态输出：`node --test tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs --test-reporter=tap` → `fail 1`，`AssertionError: 损坏缓存后 GET 必须返回可解码封面 false !== true`（坏 `.bin` 被原样返回，`sourceFetches` 不增加）。
- 改的文件:行：`src/server/cover/generator.js:5`（复用 `image/format.js` 唯一解码探测）、`:82`（`generateAndCache` 缓存命中探测）、`:192`（`getCover` 缓存命中探测，坏字节按这一份 cache miss 走既有单次生成链）；`tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:27`（真 HTTP、真缓存文件、坏字节重建与健康缓存命中计数）。
- 绿态末行：`node --test tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs tests/integration/cover/741-cover-long-term-cache.test.js --test-reporter=tap` → `fail 0`。
- 反证点（改哪一处会让用例变红）：把 `getCover` 的命中改回无条件返回缓存，坏字节请求不再触发重建，解码断言与 `sourceFetches` 计数同时变红；改为每次请求都重建，则健康缓存命中计数变红。

## seq 907 · PF-079（手动操作将已下载作品重新下载）

- 义务段：`PF_CURRENT.json` PF-079「手动操作将已下载作品重新下载」；refs `Q287;Q63/Q64`；note「须遵守已拥有状态及人工确认规则」。
- 红态输出：`node --test tests/integration/b12/907-manual-redownload-existing.test.mjs --test-reporter=tap` → `fail 1`，`Error: file_not_missing`（已存在文件的人工重下载在库域门槛即被拒）。
- 改的文件:行：`src/server/library/routes.js:95`（`force` 只由显式请求体携带；已有文件仅在此人工入口放行，缺 `force` 仍保留既有 `file_not_missing`）；`src/server/download/service.js:148`（人工 `force` 穿透 `local_complete` 自动跳过）、`:181`（任务目标仍经 `freeNameOf` 替代命名）；`tests/integration/b12/907-manual-redownload-existing.test.mjs:12`（自动路径跳过、人工路径建单、新产物落替代名、原图字节不变）。
- 绿态末行：`node --test tests/integration/b12/907-manual-redownload-existing.test.mjs --test-reporter=tap` → `fail 0`。
- 反证点（改哪一处会让用例变红）：把 `request()` 的 `!unit.force` 条件删掉，自动路径也进入建单，`local_complete` 断言变红；把 `freeNameOf` 改回原名提交，原图字节保全断言变红。

## seq 945 · PF-117（人工停用的来源 UID 显示归档及复查入口）

- 义务段：`PF_CURRENT.json` PF-117「人工停用的来源 UID 显示归档及复查入口」；refs `GM-236—GM-241;S10-2-B`。
- 红态输出：`node --test tests/integration/b12/945-archived-account-review.test.mjs --test-reporter=tap` → `fail 1`，复查入口不存在（404）且 `checkArchivedAccounts` 的 `unarchive` 决策无生产消费方，账号仍为 `archived`。
- 改的文件:行：`src/server/account-health/probe-runner.js:97`（本域不写 identity，只返回既有 `unarchive` 决策）、`:118`（复查成功产出恢复决策）；`src/server/http/routes.js:7`（`applyAccountChange` 单一写面）、`:129`（`@state-holder archived-review` 节流状态登记）、`:131`（复查决策消费与低频周期唯一判定）、`:146`（`unarchive` 决策经 `applyAccountChange` 写回）、`:180`（显式复查端点；未注册 24h/30d 定时器，低频调度消费仍由既有 probe-plan 判定接口承载）；`tests/integration/b12/945-archived-account-review.test.mjs:15`（真 HTTP、同一 SQLite、人工停用与永久注销分流、通知待归档清单）。
- 绿态末行：`node --test tests/integration/b12/945-archived-account-review.test.mjs --test-reporter=tap` → `fail 0`。
- 反证点（改哪一处会让用例变红）：把复查决策不交给 `applyAccountChange`，账号状态不变；把永久注销也列入恢复，归档保留断言变红；去掉节流状态，第二次复查的 `checked=0` 断言变红。

## 技术出口

| 项 | 命令 | 末行 |
|---|---|---|
| 目标用例单跑 | `node --test tests/unit/b12/832-name-order-renames-folder.test.mjs tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs tests/integration/b12/907-manual-redownload-existing.test.mjs tests/integration/b12/945-archived-account-review.test.mjs --test-reporter=tap` | `fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `tests 2272 / pass 2271 / fail 0 / skipped 1` |
| 构建 | `npm run build` | `BUILD_EXIT=0`，`✓ built in 16.89s` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File` 过滤 12 个代码后缀且 `Length > 20000` | `CODE_COUNT=0` |
| 四校验器 | `verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B12` / `verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1750` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out <tmp>` | `SNAPSHOT modules=434 seq=251/5 missing=0 state=20` |

显式声明：未新增 `extends`；未新增未登记模块级可变状态（新增 `@state-holder archived-review` 已登记在案）；未加兼容层或旁路；未提交。

本次改法未违反最高要求第 2 项：调用面只走既有模块导出与注入依赖，职责未合并，未新增继承，状态持有者已登记；未违反第 3 项：五条规则均只改既有权威实现，无覆写、旁路或后置迁移；未违反第 4 项：闸门与端点均有真实调用方，未加不可达分支或自报字段校验；未违反第 5 项：每条义务只保留一处事实表示，改动局限在授权清单。

seq=5/5 gate=PASS
