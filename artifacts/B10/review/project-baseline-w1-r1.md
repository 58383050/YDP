FULL_REVIEW: PASS

# B10 项目基线 W1 首审

W1 **0 FAIL / 2 WARNING**。六项基线失败在同代码对照中复现，并在候选定向和串行全量中全部通过。全量门禁仍有 4 项基线失败，供 W2、W3 分别派单。

## 候选与审核范围

`node D:/tmp/b05-fp.cjs` 在原工作区及执行副本均输出 `FILE=1221 BYTES=86986 SHA=106aac516d0a20cf9dfb5f6b73eb361dc32ddd3daebf7ed7d5f56c7a9c158262`。`node tools/check-dispatch.mjs --strict artifacts/review-dispatch/project-baseline-w1-r1.md` 输出五项原文 11 行、`BATCH=B10 SEQ= MUTATE=1`、改法词三项 PASS。

按 `REVIEW.md` §1—4 核五个 W1 测试及直接承载、消费路径。按完整 SHA-256 和路径对照 r6 隔离副本，`src/` 与 `tools/` 字节一致，`tests/` 共同路径仅 W1 五个文件有差异。r6 副本另有两条审核席 Playwright `.spec.js` 探针。`scope-gate` 的 B10 M3 字面路径批准用例已在 r6 副本中，属于前序变更。W2、W3 三个测试文件和相关生产实现均继承 r6。

执行目录 `D:/tmp/b10-w1-r1-fxv8n0z8/candidate`，Node `v24.21.0`。临时 SQLite、构建和日志在隔离目录。子进程仅继承系统运行所需变量，使用独立临时目录和用户配置目录，Node 出站连接加回环守卫。首次驱动因 `NODE_OPTIONS` 的 Windows 路径转义失败，改用正斜杠后重跑。候选文件均保持原样。

## W1 义务、调用链与独立实跑

`node --test --test-concurrency=1 --test-reporter=tap` 加以下五个文件，`w1-directed.tap` 实测 **38 pass / 0 fail / 0 skip**，exit 0。

| 组 | 义务与原件 | 保留的断言和实际调用方 |
| --- | --- | --- |
| G1 | seq 780，`GM_F11.json` GM-247，手动备份期间后台能写，备份取一致快照。 | `tests/integration/backup/780-manual-snapshot-consistency.test.js:24–48` 只代理 DDL 枚举，其他 `prepare` 交还真实语句。写者在读取结构后提交，断言写者成功、主库 2 行、备份 1 行。生产入口 `backup/routes.js:24` 调 `backup/create.js:86–98` 的读事务；`backup/format.js:88` 的系统表 `.get()` 恢复走真实 SQLite。 |
| G3 | seq 56，`G_CURRENT_EFFECTIVE_CLEAN.json:381–384` G-CAND-61，禁止固定代表图和指定画师封面，保留列表与身份管理，继续禁止分类、重点和单图收藏。 | `tests/integration/identity/schema-negative.test.js:117–152` 保留三张表的列检查、两组扫描及 `listArtistPanel` 读取；第二组扫描执行并通过。`RestoreCard.vue:45` 的端点按作品及页读取本地缓存，`similarity-notifications.js:98,140,162` 的 `recoverCompleted` 用于相似通知补读。独立身份管理路由用例在 `tests/integration/identity/routes.test.js`。 |
| G4 | 基建迁移守卫，新增期望对应 seq 1，`G_CURRENT_EFFECTIVE_CLEAN.json:3–6` G-CAND-01 的补源提醒暂缓。 | `tests/integration/server/db.test.js:91–94,115–126` 仍逐项比较精确全集。`033_source_reminder_snooze.sql:3–9` 建表，`notifications/routes.js:48–59` 经 `notifications/repository.js:8–17` 读取及写入次数和期限，`backup/format.js:52` 纳入备份受管表。该测试核迁移全表集合，期限与通知行为由 seq 1 的专用用例承载。 |
| G5 | `tools/lib/scope.mjs:1–3,194–220,275–282`，从实际测试引用判单批归属，跨批拒绝，有 `src/` 时必须填写 SEQ。 | `tests/tools/scope-gate.test.mjs:26–50,123–128` 选择当前单批目录，继续断言精确的批次集合及恰好一条 `缺 SEQ`。跨批、未知路径、路径穿越、字面批准边界诸用例均执行。生产工具消费者为 `tools/check-dispatch.mjs:113–126`。 |
| G7 | seq 29，`G_CURRENT_EFFECTIVE_CLEAN.json:219–222` G-CAND-34，禁止独立备份口令加密，保留现行凭据排除和导入安全。 | `tests/unit/backup/29-no-backup-password-encryption.test.js:19–33` 保留两项私有面与每日调度的断言，`packageRoot` 改守持久化后确实出料。实际消费者 `library/routes.js:49–53,75–79` 调 `path-config.js:98,144–152`，读写经 `library/repository.js:29,35–42`；`library/renamer.js:82,250` 还读取 `packageRoot()`。同文件 `:38–77` 的凭据零行、备份元数据及 UI 口令控制断言原样通过。 |

同一隔离副本只换回 r6 的五份用例，命令实测 **32 pass / 6 fail**，恰为 G1、G3、G4、G5 ×2、G7。再恢复 W1 用例，在另一隔离副本逐项验证断言敏感性，每次只注入一项对照变更。

| 对照变更 | 实测断言 |
| --- | --- |
| 撤掉 `backup/create.js:86,98` 的源库读事务 | 780 在快照行数失败，实际 2 行、期望 1 行。 |
| 在 `RestoreCard.vue` 与 `similarity-notifications.js` 分别引入 `representative` 标记 | 56 分别失败，并准确列出被改文件。两文件仍受同一扫描。 |
| 在 033 迁移加入 `review_unexpected_table` | 精确表集合测试失败，输出多出的该表。 |
| 停用 `scope.mjs:282` 的缺 SEQ 报错 | 合法单批目录的空 SEQ 测试和跨批空 SEQ 测试均失败。真实图取到 `src/server/dpy/**`、`[B05]`，旧样本则为 `[B05,B06,B07]`。 |
| 移除 `path-config.js:98` 的 `packageRoot` 投影 | 29 接口测试失败，`undefined !== 'packages'`。凭据/口令测试仍通过。 |

命令、反例代码及 TAP 在隔离根 `D:/tmp/b10-w1-r1-fxv8n0z8` 的 `probe.py`、`pre-w1-directed.tap`、`mutation-*.tap`。探针变更未进入候选全量。

## W2 与 W3 隔离取证

先单跑原样的 721，再单跑原样的 720。721 为 **0 pass / 1 fail**，`:89` 读第二次落盘记录时 `undefined.versionId`。720 为 **0 pass / 3 fail**，`:34,55,70` 读到 `running`，期望分别为 `failed/failed/completed`。两条命令均 exit 1，且测试清理后有 `database is not open` 尾报。每次只启动指定测试文件已可复现，项目级并发并非失败前提。日志 `w2-721-alone.tap`、`w2-720-alone.tap`。两份原件义务分别为 `GM_F08.json` GM-141 的真实完整原图去重与 GM-089 的实得尺寸准入及错误规格重试。

W2 等待前提对照实测。探针保留头段的原始 `setImmediate` 预算和任务谓词，在用尽预算后每 10 ms 检查，10 s 仍未达到即断言失败。仅包装并记录真实 `assertOriginalAdmission` 的开始和返回，所有原业务断言照跑。每个文件独立跑三轮，合计 **12 pass / 0 fail**。

- 721 三轮首版均在原 800 次以内完成，第二版均在第 800 次仍未完成，已等 58–72 ms，真实准入在 76–78 ms 返回，最终状态在 82–86 ms 被观察到。新版归属、旧字节保留和预览当前版均过。
- 720 三轮共 12 个等待点（含重试），原 500 次都用尽且谓词仍假，已等 40–58 ms。真实准入在各次用尽后返回，等待起点算最终状态在 61–78 ms 被观察到。失败状态、重试、正式文件门槛及达标原字节断言均过。

此处复现的是固定事件循环轮数先于真实异步准入和终态，原夹具随后读过早并关闭 SQLite。调用链从 `download/service.js:245` 发起，经 `download/worker.js:26`、`download/size-admission.js:25` 等 `image/format.js:352,359` 的完整解码。成功后 `download/runner.js:97` 调用 `onWritten`，经 `download/worker.js:53–54` 写文件归属记录。可以用单文件运行和上述对照派 W2。日志 `w2-721-bounded-{1,2,3}.tap`、`w2-720-bounded-{1,2,3}.tap`。

W3 在独立 `node --test tests/unit/account-health/dependency-direction.test.js` 中 **7 pass / 1 fail**，`dependency-direction.test.js:92` 实际 import 者为 `src/server/http/routes.js` 和 `src/server/main.js`，期望仅 `main.js`。`routes.js:8` 直接导入 `PANEL_CHANGED`，`:84–89` 在应用名称优先级出现改名时经 `stream.publish` 发出 `name-priority`。`stream.js` 自身的零 import 断言已过。r6 日志和当前定向均见同一条边，可单独派 W3。日志 `w3-alone.tap`。

首轮串行全量 `node --test --test-concurrency=1 --test-reporter=tap` 为 2,132 tests / 2,124 pass / 7 fail / 1 skip。其中 3 项 seq 681 因隔离副本漏带两份 `artifacts/B05/m5/` JSON 夹具报 `ENOENT` 或 `ERR_MODULE_NOT_FOUND`。从工作区按原字节补齐后，相关三文件 6 项定向全过，第二轮全量这三项也已通过。隔离副本保留项目现行 `tests/` 和被读取的证据夹具。r6 的宽范围发现还包含 `artifacts/B03/snapshots/` 的历史快照用例，本轮的发现口径以现行用例为准，失败逐名比对。

补齐夹具后的串行全量为 **2,132 tests / 2,127 pass / 4 fail / 1 skip**，exit 1。`candidate-serial-final.tap:1791` 的 721 已通过，720 的三处 `running` 和 W3 的 SSE 依赖方向仍失败（`:5804,7511,7535,7559`）。以测试名称与 r6 失败清单逐项比对，输出 `W1_PASS=6 BASELINE_MATCH=4 NEW_GATE_FAILURES=0 LOOPBACK_GUARD_EVENTS=0`。721 单跑的失败与两轮串行通过共同说明其触发随运行时序变化。串行已足以复现 720 与 W3。

## 首审问题池与结论

### W1 问题池

- `WARNING W1-O01`（用例选择器）`tests/integration/identity/schema-negative.test.js:117` 的名称从 `56 无…` 变为 `56无…`。实测 `--test-name-pattern='^56 '` 返回 exit 0 但 TAP 内为 `1..0`，只列测试文件，未执行该用例。`--test-name-pattern='^56'` 和五文件定向都实际执行该断言。当前账目另有独立列表与身份管理用例锚点，未发现仓内现行命令依赖旧前缀。两处同形词剔除限于当前文件和词面，词面守卫的覆盖上限见 G3 的反例。
- `WARNING W1-O02`（维护观察）`tests/tools/scope-gate.test.mjs:26–42` 独立遍历真实引用图选样，样本随工程变化。选样和门禁各自判断归属，测试仍直接调用 `judgeMutate`/`judgeScope` 验证结果。当前精确批次和空 SEQ 反例均实测成立。

### 最高要求与配套门禁

功能完整以五个完整测试文件、六项原红对照和反例验证。模块化方面，本轮只有测试夹具、扫描和样本构造的变化，无新增导出、深引用、继承或模块级可变状态。五文件分别为 2,184、10,398、4,623、8,762、3,797 B，代码全树 `CODE_COUNT=0`。生产实现及门禁工具与 r6 一致，原有业务权威、入口和数据表示沿用。新测试断言均依托当前迁移、真实存储、当前扫描或真实路径引用，覆盖具体回归。

隔离构建 `node node_modules/vite/bin/vite.js build` exit 0。需求包 `PASS_PACKAGE_CHECKS_ONLY`，四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1743`。默认归属快照的 `missing=2`（seq 124、125）在候选与对照相同，属于本轮之外的默认快照范围。

收尾时原工作区与执行副本 `src/`、`tests/` 指纹均仍与指定候选一致。仓库仅写本报告。未提交、未接生产、未使用真实凭据。
