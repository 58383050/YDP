# CLOSING-22 独立二审 r2

B02 · seq 1098。基线为 `artifacts/closing-22/review.md`，复核 `rem-r1.md` 对 F-01 至 F-05 的整改、本轮差异及直接消费方。按 `AGENTS.md` 最高要求五项与 `REVIEW.md` 判定。

## 候选与范围

Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。按相对路径逐个核对 r1 审核快照和当前候选的 `src/`、`tests/` SHA-256。两侧均有 1577 个文件，只有 9 个文件变动，未增删文件。差异为 `crawl/{engine,startup}.js`、`identity/{binding,repository,startup-discovery}.js`、`main.js`、`wiring/{crawl-engine,startup-identity}.js` 和 `tests/integration/identity/1098-startup-source-discovery.test.mjs`。这些路径中的服务端文件均位于 `src/server/`。

串测在独立候选副本中启动。副本与工作区 `src/`、`tests/` 逐文件核对为 `SNAPSHOT_DIFF_COUNT=0`，按相对路径排序拼成 `路径<TAB>文件 SHA-256<LF>` 的清单总指纹为 `2b9c72000655181a599e360f4e6605dd4a09b59e267803c27045d1d8c4a96351`。方案 A 强证据边界以 `artifacts/closing-22/dispatch-exec.md:22` 起的裁定为准，原有 Pixiv 登录和端口凭据隔离依 `S08-3/Pixiv` 复核直接回归。

## 逐项复核

| 项目 | 结论 | 独立证据 |
| --- | --- | --- |
| F-01 · D/Y 出口 | 闭合 | `src/server/main.js:425` 从目录扫描链启动发现。`src/server/wiring/startup-identity.js:27,43,51` 仅为 P 等待授权及使用 Pixiv 池。D/Y 端口由 `src/server/platform/egress-ports.js:3` 派生。定向用例 `1098 F-01 D/Y discover with their own ports and no Pixiv qualification` 通过。无 P 资格及凭据，两位画师均 `confirmed`，真实适配器入口记录 D 两次选 7907、Y 两次选 8377，Pixiv 池调用 0 次。 |
| F-02 · 部分失败先写歧义候选 | 原场景闭合，产生 F-06 | `src/server/identity/startup-discovery.js:85–92` 在排入重试后仍归并本轮已取证据，`:30` 在仍需重试时禁止自动确认。定向用例 `1098 F-02 D candidates are visible while the P failure awaits retry` 通过。P 503 时 D/101、D/102 已在待确认列表，发布一次身份变更，画师保持 `pending_identity` 且未进入抓取范围。P 恢复后新增 P/610，D 作品请求总数为 1。另一个恢复为单一强证据的场景见 F-06。 |
| F-03 · 人工解绑优先 | 原场景闭合，产生 F-07 | `src/server/identity/binding.js:253` 在解绑事务内写入事件。`src/server/identity/repository.js:421–426` 读写沿用 `kind=binding_removed`、`subject=account:<id>`、`detail=artist:<id>` 的既有格式。自动确认门在 `src/server/identity/startup-discovery.js:41–47` 读取该记录。定向用例 `1098 F-03 discovery respects a persisted manual unbind` 通过。经人工绑定、解绑及再次查证后，原画师仍 `pending_identity`，账号与抓取范围均为空。画师移除后的账户隔离回归见 F-07。 |
| F-04 · S04 被动重取 | 闭合 | `src/server/crawl/startup.js:30–33` 在任务实际插入后发布登记事件，`src/server/crawl/engine.js:247–252` 在任务结算后发布完成状态。生产装配经 `src/server/main.js:88,310–315,331–333` 走同一 SSE，`src/web/shell/stream-wiring.js:26` 和 `src/web/dashboard/TasksPage.vue:118` 消费。定向用例读到 `[] → [queued] → [done]`。从候选副本独立重跑真实 `main.js` 与 Chrome 探针，API 确认返回 200，收到 `task-enrolled`、`crawl-status`，S04 列表自动请求次数 `1 → 3`，响应 `[] → [running] → [done]`，页面错误 0。 |
| F-05 · 503 `Retry-After` | 闭合 | `src/server/wiring/startup-identity.js:54–59,70–75` 复用解析器并取来源提示与本地退避的较大值。定向用例 `1098 F-05 HTTP 503 honors a longer Retry-After before retrying the source` 通过。回环站点返回 `503 Retry-After: 300`，实测调度等待 `300000 ms`，释放测试等待后第二次请求成功并自动确认。 |

F-01 另以实际 `main.js`、临时图库和空 Pixiv 凭据库验证。探针在 `httpGet` 入口记录出站端口，再将流量转到回环站点。使用与目录名匹配的文件名 `D_51 DFolder.jpg`、`yande.re 52 YFolder.jpg` 后，两位画师状态均为 `confirmed`，自动账户为 D/101 与 Y/202，`pixivRequests=0`。业务查证的四次端口选择为 `[/posts/51.json,7907]`、`[/artists.json,7907]`、`[/post.json,8377]`、`[/artist.json,8377]`。`node --test --test-concurrency=1 D:/tmp/r275-closing22-r2-pdb_swi1/prod-dy.test.mjs` 退出 0。该实测核验生产端口选择，HTTP 传输使用回环夹具。

F-05 补跑 D、Y 适配器。两站第一次均返回 503，分别给出 300 秒及 180 秒退避。`node --test --test-concurrency=1 D:/tmp/r275-closing22-r2-pdb_swi1/aux-retry-after.test.mjs` 退出 0，实际输出 `{"delays":[300000],"attempts":{"D":2,"Y":2},"states":["confirmed","confirmed"]}`。

### F-06 · 重试恢复为单一强证据后仍停在待识别 · `REVIEW.md` §1.1

方案 A 要求「强证据自动绑定」。同一画师有两件本地 Pixiv 作品，作品 61 成功返回作者 777，作品 62 首次返回 503。r2 新增的部分结果归并在此时把 P/777 写成待确认候选。作品 62 重试成功并返回同一作者后，已取得的全部证据都满足自动确认条件，库中也没有人工绑定、停用、解绑或候选处理。`src/server/identity/startup-discovery.js:40–47` 的 `decisions.length === 0` 仍被本作业自己写入的待确认行挡住，同文件 `:50–55` 又把它视为已处理而跳过。`src/server/identity/repository.js:339–340` 的查询包含 `pending`。最终循环在 `startup-discovery.js:94` 返回，画师一直待识别，未加入抓取范围。本轮恢复 F-02 的早期写入，使原来可自动确认的真实路径出现回归。

在 r1 和 r2 的隔离副本中使用各自的 `1098-startup-source-discovery.test.mjs` 夹具、真实适配器、回环站点及 SQLite。探针 `node --test --test-concurrency=1 D:/tmp/r275-closing22-r2-pdb_swi1/retry-recovery-r1.test.mjs` 退出 0，r2 对应 `retry-recovery-r2.test.mjs` 退出 1，断言输出 `actual: 'pending_identity'`、`expected: 'confirmed'`。两侧请求次数均为作品 61 一次、作品 62 两次。

| 候选 | 第一次重试等待时 | 两件作品均取证成功后 |
| --- | --- | --- |
| r1 | `pending_identity`，候选 `[]` | `confirmed`，绑定 `[["777","auto"]]`，`fetchScope=true` |
| r2 | `pending_identity`，候选 `[["P","777","pending"]]` | `pending_identity`，该候选仍待确认，绑定 `[]`，`fetchScope=false` |

复现输入为同一目录中的 `61 p0 artist.jpg`、`62 p0 artist.jpg`。夹具为第二件作品第一次返回 `503 {}`，两件作品的成功响应均使用 `{ error: false, body: { id: 对应作品号, userId: 777 } }`。注入即时完成的测试等待回调，读出实际调度值 `30000 ms`，作业返回后断言画师 `confirmed`、账号 `777/auto` 且已进抓取范围。

### F-07 · 旧画师的解绑事件限制了不同的新画师 · `REVIEW.md` §1.1、§1.2

`src/server/db/migrations/001_identity.sql:2–3` 的 `artist.id` 为 SQLite `INTEGER PRIMARY KEY`，删除当前唯一画师后，新画师可重用数值 ID。按正常流程解绑旧画师，移走旧目录并触发扫描。`src/server/library/scanner.js:117–127` 经 `src/server/library/removal.js:11–12,30–32` 调用 `src/server/identity/repository.js:271–278` 清理旧画师，解绑审计事件保留。随后新目录按 `scanner.js:97–103` 建档。r2 新增的 `repository.js:424–426` 仅按 `detail=artist:<id>` 找事件，于是把旧画师的人工操作用于新画师。`startup-discovery.js:42` 因此挡住新画师的强证据确认。该回归直接涉及本轮 F-03 读取的持久事件与既有画师移除、建档契约。

在隔离图库扫描 `old/61 p0 old.jpg`，通过现有账号路由绑定并解绑 P/777，移走文件和旧目录并再次扫描，断言旧画师行已删除。再扫描 `fresh/62 p0 fresh.jpg`，实际两个先后存在的画师均取得 ID 1，库中还保有旧事件 `["account:1","artist:1"]`。回环 Pixiv 为新作品 62 返回作者 888。执行 `node --test --test-concurrency=1 D:/tmp/r275-closing22-r2-pdb_swi1/unbind-id-reuse-r1.test.mjs` 得到退出 0、`confirmed`、绑定 `[["888","auto"]]`、`fetchScope=true`。r2 对应 `unbind-id-reuse-r2.test.mjs` 退出 1，得到 `pending_identity`、候选 `[["P","888","pending"]]`、绑定 `[]`、`fetchScope=false`。旧账号与新账号、旧目录与新目录均不同。

## 最高要求五项

| 判据 | 复核结果 |
| --- | --- |
| 功能完整 | F-01 至 F-05 的原复现均闭合。F-06 使临时失败恢复后满足方案 A 的单一强证据无法自动绑定。F-07 将已移除画师的状态带入新画师，触及 GM-061、GM-065 对移除与新收录的约束。两项各有同一输入在 r1 通过、r2 失败的可运行证据。 |
| 模块化 | 本轮入口和依赖方向已核对。`main.js` 组合注入抓取发布函数，抓取引擎结算任务，身份仓储管理身份事件，启动发现域判定候选与确认，启动发现接线层选择出口并安排来源重试。跨模块调用使用导出的仓储方法和事件接口。`AUXILIARY_PORT_BY_SOURCE` 是由登记表派生的冻结常量，重试状态归每次作业。实查增量无新增 `extends` 或未登记模块级可变状态。两个新增仓储方法由解绑与发现生产路径调用。体积检查见门禁。 |
| 禁止补丁套补丁 | 端口事实来自 `egress-ports.js`，身份写入由 `autoAssociate` / `writeBinding` 承接，任务经 `ensureTask` 登记，S04 经既有 `crawl-changed` 订阅。差异复用各自的权威写点与事件渠道。 |
| 禁止给不存在的东西加判定、校验 | 本轮新增方法、端口派生和通知参数都有生产调用点。F-06、F-07 具体涉及确认门对待确认候选和解绑事件的判断边界，复现路径见上。 |
| 修改空间 | 端口登记、任务持久状态和 SSE 事件类各有统一来源。两处回归都落在启动自动确认门所消费的身份事实，现有状态查询需要准确表达候选处理与解绑所属画师。 |

## 独立门禁

首次隔离副本的 `node --test --test-concurrency=1` 得到 2611 tests / 2610 pass / 0 fail / 1 skipped。发现该副本少复制了默认发现范围中的 `artifacts/B03/snapshots/m01-closed` 与 `artifacts/B06/m1/occupancy-zero-reader.test.mjs`。补齐后以同一命令重新串测，候选源码与用例指纹不变。

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1`，补齐默认发现的历史验收用例后重跑 | `2703 tests / 2702 pass / 0 fail / 1 skipped`，`NODE_TEST_EXIT=0`，573906.6464 ms。候选监听口均被占用，r5 B1 监听失败夹具按用例约定跳过。 |
| `node --test --test-concurrency=1` 加 `tests/integration/identity/1098-startup-source-discovery.test.mjs`、`tests/integration/crawl/1098-catalog-start.test.mjs`、`tests/integration/platform/1098-account-port-binding.test.mjs`、`tests/integration/platform/1098-account-restart.test.mjs`、`tests/integration/crawl/task-routes.test.js`、`tests/unit/platform/port-pool-switch.test.js` | 39 tests / 39 pass / 0 fail / 0 skipped，退出 0。包含 F-01 至 F-05、原有真实 Pixiv 启动发现、登录凭据隔离与抓取任务读取。 |
| `node --test --test-concurrency=1 D:/tmp/closing22-r1-449de0cee4454ceba79513679eb69360/production-s04-chrome.test.mjs`，工作目录为本轮候选副本 | 1 pass / 0 fail，退出 0。实测 Chrome 请求数 1 → 3，SSE 事件及任务状态见 F-04。 |
| `Get-ChildItem src,tests -Recurse -File` 后筛选规定代码后缀及 `Length -gt 20000` | `SRC_CODE_COUNT=0`、`TESTS_CODE_COUNT=0`、`CODE_COUNT=0`。最大源码 `src/server/identity/repository.js` 20000 B，`src/server/main.js` 19924 B。最大用例 `tests/integration/waterfall/view.test.js` 19926 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1984`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G、572 非 G，38 项逐字节核查，`zip_compared=true`。 |
| `node tools/export-contract.mjs --seqs 1098 --out <隔离目录>/contract.json` | 退出 0，`SNAPSHOT modules=480 seq=274/1 missing=0 state=28`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 退出 0。 |

全量串测完成后，重新核对工作区及测试副本的 `src/`、`tests/`，两侧各 1577 个文件，相对初始清单均为 `DIFF_COUNT=0`。补齐的 43 个历史验收文件也与工作区逐文件一致。

## 结论

F-01 至 F-05 的原复现均闭合，定向、全量、体积与校验器门禁通过。本轮引入两处可复现阻断，F-06 使重试成功后的强证据无法自动确认，F-07 使旧画师的解绑事件影响不同的新画师。

CLOSING22_AUDIT_R2: FAIL
