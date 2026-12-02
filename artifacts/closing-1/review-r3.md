CLOSING1_AUDIT_R3_SUMMARY status=FAIL closed=4/6 fail=2 open=F-01,F-07 batch=B04 seq=199,629,1033 scoped_pass=28 full_pass=2617 full_fail=0 full_skip=1

# CLOSING-1 r3 增量复核

## 候选与范围

以上轮本席报告 review-r2.md 为基线，按 remediation-r2.md 定位六项整改。本轮复核 F-01、F-02、F-07、N-01 至 N-03 及其直接消费方和门禁。Git HEAD 为 764d28003993ad89378434962b83891b2ab23121。

候选包含 71 个 src/、tests/ 文件。按路径排序后，用以 LF 结尾的「路径 SHA-256」清单计算内容指纹。清单 7381 B，SHA-256 9bb6ece366fa6b4d0062ce5a28b899321c315a7cf8f23f65fd1eb8bb49e4847a。这两个目录的跟踪差异哈希为 ebc6f8fb15634ca2db4848423b5bf124eb4aa2c1。

## 六项复核

### F-01、F-02、F-07

| 指纹 | 判定 | 独立证据 |
| --- | --- | --- |
| F-01 · seq 604/609/610/611 | **未闭合** | 原探针按新接口从 SQLite 读出绑定名后，Y/D 分别发 `tags=artist_a`、`tags=artist_b`，数字 UID 为 41/52，两站各得 1 件。仓内 611 通过，覆盖真实 Artist API 解析、绑定写库、绑定补捞及后续抓取。另走正常的本地显示名修改入口，两站都将账号 41 的抓取目标改成画师 52，详见下节。 |
| F-02 · seq 1033/637 | **闭合** | 原探针交错重扫与恢复。恢复前旧轮 `settling`，旧作品状态 `partial_released/gate_pending`，配对数 0。第二轮取数暂停期间恢复，旧轮 `closed`，作品状态 `partial_released/released`，`similarity_pair=1`，两张回执均成功。仓内 1033 的正常取封面、背景重试和交错重扫三用例全部通过。 |
| F-07 · SUP-02 | **未闭合** | 原探针重新进页后 `events=[]`、`coverCalls=0`，仍仅有相似轮 1。仓内 SUP-02 复核排队、运行、结算后的同一已知集合及新增页，均通过。通过实际准入制造 Pixiv 页身份待定后，发布页集合仍为 `[1]`，未取得任何新页身份，进页却新开相似轮 2 并发 `similarity-started`。 |

### N-01、N-02、N-03

| 指纹 | 判定 | 独立证据 |
| --- | --- | --- |
| N-01 · seq 199/138 | **闭合** | `f03-history` 只返回旧 `page_facts_known`，计数层没有 P 详情指标。仓内 `199 legacy known page facts leave the historical valid detail count unknown` 加入旧目录成功事件，断言当前进度与最近一轮均为 `null`。在线完整详情去重后为 1，缓存已知零及归档为 0。 |
| N-02 · seq 74 | **闭合** | `f05` 中另一画师任务 `failed_retryable`，画师 1 成功日期仍等于自己的 `updatedAt:1700000000006`。仓内 74 单独覆盖另一画师页待定、同画师页 500，以及同毫秒合法空目录。四个日期场景均通过。 |
| N-03 · seq 629 / GM-303/304 / SUP-01 | **闭合** | `rescan-wake` 的关轮回调看到 `queue:"done",linked:false`，一次通知即使相似轮 `completed`，事件依次为 `similarity-started`、`similarity-complete`。人工重复唤醒不改变结果。仓内 629 在真实关联轮重复验证，并覆盖失败重试与侧栏读取。 |

前轮五份探针原样执行。F-01 旧探针直接调用取数器，r3 新增第四参。本次复跑从原持久化账户读 `display_name` 传入该参数，仓内 611 和下节的独立探针另外验证真实装配。

```powershell
foreach ($case in 'f01','f02','f07','f03-history','f05','rescan-wake') {
  $body = Get-Content -Raw -Encoding utf8 "D:/tmp/closing1-audit-r2-$case.mjs"
  if ($case -eq 'f01') {
    $body = $body.Replace('const {account_uid}=','const {account_uid,display_name}=').Replace(
      'fetchAccountRecords(p,account_uid)','fetchAccountRecords(p,account_uid,undefined,{displayName:display_name})')
  }
  $body | node --input-type=module -
}
```

## 增量回归与结构

### 未闭合的两项

- **F-01 · 可编辑显示名改变 Y/D 抓取身份，作品归到另一位画师（REVIEW.md §1.1、§1.2、§1.5）**。来源管理的保存入口 `src/web/artist-panel/SourceManagerModal.vue:192` 提交本地显示名，`src/server/identity/routes.js:63`、`identity/names.js:73` 至 `:82` 更新名称，账号 ID 和绑定关系保持原值。r3 的 `main.js:341`、`wiring/crawl-engine.js:30`、`crawl/engine.js:40` 传入该可编辑值，`platform/works/record-fetcher.js:83` 将它设为上游 `tags`。在 Y、D 各用真实适配器识别并绑定 `artist_a→41` 和 `artist_b→52`。通过本地真实 HTTP 路由把画师 1 的显示名改为 `artist_b`，响应 200、UID 仍为 41。随后正常增量抓取，Y 实发 `/post.json?tags=artist_b`，D 实发 `/posts.json?tags=artist_b`。两者的真实 SQLite 候选均为 `[{artistId:1,pid:"152"}]`，152 是账号 52 的作品，账号 41 的目录应返回 141。绑定补捞同样以此显示字段选请求标签，见 `identity/repository.js:166`、`platform/authorization.js:45`。这条是 F-01 同一根因的实机入口，611 新用例的已解析原名样本仍成立。
- **F-07 · 页集尚未知就重开相似轮（§1.1）**。在真实 SQLite 先录入并完成作品 1 的相似轮。第二次抓取经真实 Pixiv 适配器请求假站的 `/ajax/user/42/profile/all` 和 `/ajax/illust/6/pages`，后者返回 HTTP 500。作品 2 为 `gate_pending`，现有已发布页仍为 `[1]`，准入页读面返回 `null`，表示没有可信的新页身份（`waterfall/admitted-pages.js:31`）。进页从 `waterfall/routes.js:30` 到 `similarity/runner.js:164` 至 `:170`。r3 的 `similarity/round-store.js:73` 因页集未知跳过完成轮比对，`:88` 直接插入新轮。再次读取，旧轮 ID 1 仍为 `completed`，多出 ID 2 `running`，与新抓取轮绑定，事件为 `["similarity-started"]`，封面调用为 0。派单的「有新页才开新轮」与 SUP-02 见 `ledger/DECISION_LEDGER.md:49` 至 `:52`。仓内定向用例只对已知对照集合验证复用和新增。此处经本地 HTTP、真实取数、准入、发布读面和相似域复现。

在仓库根目录复跑两项阻断：

```powershell
foreach ($case in 'rename','pending-page') {
  Get-Content -Raw -Encoding utf8 "D:/tmp/closing1-audit-r3-$case.mjs" | node --input-type=module -
}
```

### 直接消费方及结构

- F-02 初次配对与恢复均用 `crawl/engine.js:100` 的同一写回执入口。`:102` 传任务原轮，`:122` 由已有任务和回执关系还原该轮。`similarity/admission.js:30`、`waterfall/admitted-pages.js:15` 消费明确轮次。普通预热沿该页集接口的现行轮默认值读取。
- N-01 `crawl/engine.js:158` 至 `:162` 写本轮详情观测，`task-event-repository.js:51` 至 `:63` 只聚合同种事件，SQL 去重排除空 PID。`counters.js:33` 和 `task-view.js:116`、`:141` 保留 S04 数值与未知的区别。N-02 的两条排除条件都约束同画师，补捞已知页事实按待定事件任务及作品核对。`artist-panel/query.js` 和 `ArtistRow.vue` 的消费契约保持数值或空值。
- N-03 在 `crawl/engine.js:179` 至 `:185` 先由既有仓储事务写任务与重扫成功，随后调用原有发布及关轮链。`rounds.js:52` 单次唤醒仍到 `similarity/drive.js:25`。复跑重扫重试、无重开既有后台任务和相似轮恢复守卫通过。
- r2 临时镜像与候选逐文件比对，21 个文件有差异，含 14 个生产文件和 7 个测试文件。归属快照对比得到生产 import 新增边 0、全图环 0、`@state-holder` 路径和登记文字一致（21 个）。无新增 `extends`。核对新增分支的状态读写，任务和相似轮使用既有实例与仓储。两个业务阻断见上。

## 独立复跑

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0。2618 项，2617 通过，0 失败，1 跳过（端口候选全被占用）。耗时 457878.838 ms。日志 `D:/tmp/r275-review-r3-full.log`。 |
| `node --test --test-concurrency=1 --test-reporter=spec` 加下列文件 | 退出 0。28 通过、0 失败，含六项整改用例以及 594 绑定补捞、SUP-01 后台完成、1053 恢复通知与 P 详情资格。 |
| `npm.cmd run build -- --outDir D:/tmp/r275-closing1-audit-r3-build` | 退出 0。转换 747 个模块，耗时 22.73 秒。日志 `D:/tmp/r275-review-r3-build.log`。三个产物与 r2 已跑 Chrome 的构建逐字节一致。r3 的生产差异均在后端，复核消费契约走 Node 集成。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1856`，退出 0。 |
| `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054 --out D:/tmp/r275-review-r3-contract.json` | `modules=454 seq=261/7 missing=0 state=21`。SHA-256 `1a653115a2e07653a1e43602d2521c049f681326f768895f2ecba528f4918599`。SUP-01/02 按命名用例和真实调用链核对。 |
| 按钩子扩展名检查 src/、tests/，并执行 `git diff --check 764d280` | `CODE_FILES=1345 CODE_COUNT=0 MAIN_BYTES=19869`，空白检查退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 条 G，已与 ZIP 比对。 |

定向复跑命令如下。

```powershell
node --test --test-concurrency=1 --test-reporter=spec `
  tests/integration/crawl/611-normal-visit-tags.test.mjs `
  tests/integration/crawl/1033-connected-pairs.test.mjs `
  tests/integration/similarity/sup-02-reselection-completed.test.mjs `
  tests/integration/crawl/199-valid-detail.test.mjs `
  tests/integration/crawl/74-last-success.test.mjs `
  tests/integration/crawl/629-panel-crawl-facts.test.mjs `
  tests/integration/similarity/sup-01-background-completion.test.mjs `
  tests/unit/crawl/199-valid-detail-facts.test.mjs `
  tests/integration/notifications/1053-recovery-feed.test.mjs `
  tests/integration/platform/refresh.test.js
```

复跑后重算 71 文件内容指纹和跟踪差异哈希，与送审时一致。暂存区为空。F-01 和 F-07 的独立反例仍可复现。

CLOSING1_AUDIT_R3: FAIL
