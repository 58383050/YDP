# CLOSING-27 独立二审 r5

批次 `B02`，派单锚点 `1098`。以 `review-r4.md` 为基线，复核 F-06、`rem-r3.md`、候选差异和直接调用方。

## 候选差异与 F-06

候选以 `7c043645da8d3efe1bbb152410128dbd58d8b27e` 为对照提交。独立枚举 `src/`、`tests/` 下的 Git 差异及未跟踪文件，共 11 个。将各文件 SHA-256 与仓库相对路径按路径排序，使用 UTF-8/LF 生成清单。实测 r5 指纹为 `ec6ea81c201eec9253ba01521a4116632fc44e9e9f11559f831b3efa93633070`，与 `rem-r3.md` 一致。只在内存中恢复 `publishing.js:9` 的 ` = () => false` 后重算，得到 `6857b71a072aad6ad5dc3d75d255cc2b456790acffd7d0441edd59fd6f1eede7`，与 r4 指纹一致。本轮差异只有该行删除 14 字节。

**F-06 已闭合。** 根因属于 `REVIEW.md` §1.4 的不可达回退，对应最高要求第 4、5 项。`rg -n 'createPublishing' src tests` 确认唯一装配点是 `src/server/crawl/engine.js:37`。`engine.js:23` 解析省略入参的默认值，第 37 行将解析后的谓词传给 `publishing.js:9–13`。抓取和重扫认领分别在 `engine.js:233`、`:251` 消费同一谓词。生产装配链由 `src/server/main.js:193、332–337` 经 `src/server/wiring/crawl-engine.js:23–40` 传入导入域的队列谓词，状态由 `src/server/import/queue.js:9` 提供。

使用 `node --input-type=module -` 运行独立内存探针，在一个符合发布资格的轮次里记录 `markScanComplete`、`applySimilarity`、`closeIfIdle` 和 `claimNext`。引擎缺省调用执行全部四步，显式谓词返回 `true` 时无调用，同一引擎的谓词改为 `false` 后恢复四步。实验对照将 `isImportPending` 从工厂入参中省略，调用 `settle()`，在 `publishing.js:11` 触发 `TypeError`。

```text
ENGINE_OMITTED=[["mark",11,7],["apply",11],["close",11],["claim"]]
ENGINE_PENDING=[]
ENGINE_RESUMED=[["mark",11,7],["apply",11],["close",11],["claim"]]
PUBLISHER_OMITTED=TypeError: isImportPending is not a function
```

另一组对照通过 `node:module` 的 `registerHooks({ load })` 在同一进程中加载带 r4 默认值的内存副本。两版均调用 `createPublishing({ repository: { listPublishableRounds: () => [] } }).settle()`，实测 `R4_OMITTED=SETTLED`、`R5_OMITTED=TYPE_ERROR`。

## 最高要求五项

| 要求 | 本轮判定与证据 |
| --- | --- |
| 1. 功能完整 | 核对 `GM_F04.json` 的 GM-138、GM-144、GM-324—327 和 `GM_F11.json` 的 GM-254。`tests/integration/crawl/1098-per-artist-publish.test.mjs:8、31、59、86、134` 覆盖不同画师独立发布、同画师阻断、启动补发和中断恢复。`tests/unit/import/784-pending-admission.test.js:61` 经真实队列验证导入期间无发布、结算和关轮写入，导入后补发。`tests/integration/crawl/1033-connected-pairs.test.mjs:61–73` 通过组合根验证封面回执联动。启动发现夹具和抓取失败通知通过省略谓词的引擎入口完成回归。派单锚点 `1098 / S08-3/Pixiv` 的账号登录义务沿用已登记裁定，本轮核查发布改动及联动。 |
| 2. 模块化 | 工厂仅通过注入接口和调度器导出的 `stage` 协作。对照全部调用方，`afterTask`、`promoteSettledArtists`、`settle` 分别承载任务收尾、启动补发和封面回执触发的发布结算，移除抓取结果入流与结算时三个出口一起失效。工厂可脱离 UI 实测，模块没有 `extends` 或模块级可变状态。体积门禁 `CODE_COUNT=0`。 |
| 3. 禁止补丁套补丁 | 启动补发与任务收尾均经 `publishing.js:16–24` 调用 `repository.js:88–99` 的同一发布资格。补发、收尾和封面回执汇入 `publishing.js:27–34` 的结算入口，导入暂停由队列谓词统一决定。 |
| 4. 禁止给不存在的东西加判定、校验 | `publishing.js:9` 直接解构实参。工厂的唯一生产调用者提供谓词，探针验证省略工厂谓词时已无静默回退。 |
| 5. 必须留下良好的修改空间 | 抓取引擎入口 `engine.js:23` 集中决定谓词省略时的行为。缺省与显式传值经同一调用点进入发布编排。 |

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=spec tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js tests/integration/notifications/1048-crawl-failure-provider.test.js tests/integration/identity/1098-startup-source-discovery.test.mjs` | exit 0，29 tests / 29 pass / 0 fail |
| `node --test --test-concurrency=1 --test-reporter=spec 'tests/unit/crawl/*.test.js' 'tests/integration/crawl/*.test.js' 'tests/integration/crawl/*.test.mjs' tests/unit/import/784-pending-admission.test.js tests/integration/restore/799-cross-work-reuse.test.js` | `LINKED_EXIT=0`，215 tests / 215 pass / 0 fail |
| `node --test --test-concurrency=1 --test-reporter=spec` | `FULL_EXIT=0`，2765 tests / 2764 pass / 0 fail / 1 skipped，696764.9924 ms。跳过项为 `r5 B1 监听不过`，测试输出说明当前环境的候选端口均被占用，无法构造场景。 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1972` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件，G 536，非 G 572，`zip_compared=true` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子规定的代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。`engine.js` 17,688 B，`publishing.js` 2,302 B，`repository.js` 18,782 B |
| `node tools/check-dispatch.mjs artifacts/closing-27/dispatch-review-r5.md` | exit 0，`OK artifacts/closing-27/dispatch-review-r5.md (11 lines)` |

全量结束后复算 11 文件清单，r5 指纹仍为 `ec6ea81c201eec9253ba01521a4116632fc44e9e9f11559f831b3efa93633070`。

## 结论

F-06 根因已闭合。五项最高要求在本轮范围内均满足，直接调用方回归及全部指定门禁通过。

CLOSING27_AUDIT_R5: PASS
