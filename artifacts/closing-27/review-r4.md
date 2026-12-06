# CLOSING-27 独立二审 r4

批次 `B02`，派单锚点 `1098`。本轮以 [二审 r3](review-r3.md) 为基线，核对 F-04、F-05、[整改 r2](rem-r2.md) 的变更及直接消费方。对照提交为 `7c043645da8d3efe1bbb152410128dbd58d8b27e`。

候选共 11 个源码与测试文件。SHA-256 清单指纹为 `6857b71a072aad6ad5dc3d75d255cc2b456790acffd7d0441edd59fd6f1eede7`，全量测试结束后复核一致。清单以仓库相对路径排序，每行由小写文件 SHA-256、空格、路径组成，采用 UTF-8 和 LF，含末尾 LF。逐项对比 r3 验证留下的哈希，`src/server/crawl/engine.js`、`src/server/crawl/repository.js` 和 `tests/integration/crawl/1098-per-artist-publish.test.mjs` 改变，新增 `src/server/crawl/publishing.js`，其余七个文件字节与 r3 一致。

## F-04 · 中断恢复与失败回队

**已闭合。** `ledger/BATCH_PLAN.csv:622、637、638` 对应 seq 621、636、637，判据为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F04.json:1` 的 GM-144、GM-324、GM-325。生产恢复链 `startup.js:22–26 → scheduler.js:128–133` 把中断任务回队并保留游标。`repository.js:23–29、88–99` 将已有游标或任务事件的 `queued` 任务纳入阻断条件。`engine.js:161–181` 在正式登记候选之前保存取数事件和游标，`scheduler.js:111–125 → engine.js:241–244` 在失败回队前保存失败事件。

用真实 SQLite 仓储、身份绑定、`register()`、引擎和瀑布流 `cardsOf()` 重放 r3 附录。两次上游请求均失败。

| 恢复场景 | 两次请求开始时的可见卡片 | 运行后 |
| --- | --- | --- |
| 已完成任务 + 启动新登记任务 | `[[1],[1]]` | 卡片 `[1]`，新任务 `queued`，轮次 `running` |
| 已完成任务 + 中断任务，后者从 `running` 回到 `queued` 并保留游标 | `[[],[]]` | 卡片 `[]`，中断任务 `queued`，轮次 `running` |

另用两个真实绑定的 Y 账号驱动失败路径，一例先产出候选再失败，另一例取数即失败，只留下事件。两例分别在首轮和再次唤醒后有 2、4 条失败事件，任务均为 `queued`，只有原已完成任务的卡片 `[1]` 可见。恢复上游后两例均为 `done / closed`，卡片为 `[1,2]`。

常驻用例 `tests/integration/crawl/1098-per-artist-publish.test.mjs:134` 通过。另在 `node --input-type=module -` 中以 `registerHooks({ load })` 仅在内存恢复 r3 的阻断条件（全面排除 `queued`），导入同一测试文件，实测 `5 tests / 4 pass / 1 fail`。唯一失败在第 182 行，作品 401、402 均变为 `released`，断言期待空集合。

## F-05 · 发布资格的唯一实现

**已闭合。** `engine.js:219 → publishing.js:43–50` 执行补发，`engine.js:195 → publishing.js:37–40` 执行收尾。两者经 `publishing.js:16–24` 调用 `repository.js:88–99` 的唯一资格谓词。`repository.js:102–107` 仅枚举本轮的画师 ID。全仓调用检索确认旧 `listSettledArtistIds` 已移除。前述两个失败回队实测均记录到复原当次的同一仓储函数调用序列 `[false,true]`，启动扫到回队任务时拒绝，扫描完成进入收尾时放行。

`publishing.js:27–34` 汇合补发、收尾与封面回执的相似度兑现和关轮。导入暂停复用 `publishing.js:10–13` 的实际队列谓词，`784 import pending pauses publication, settlement and round close writes` 通过。抓取门控、封面回执、跨轮兑现与关轮均纳入联动集。

## F-06 · 新增的导入谓词回退不可达

**FAIL。** 类别为 `REVIEW.md §1.4` 的不可达回退，对应最高要求第 4、5 项。本轮新建的 `src/server/crawl/publishing.js:9` 声明 `isImportPending = () => false`。`rg -n 'createPublishing' src tests` 显示唯一调用在 `src/server/crawl/engine.js:37`，该调用始终传入 `isImportPending`。上层第 23 行已经处理调用方省略谓词的情形，且第 233、251 行直接消费这个同一谓词。因此生产装配的调用路径无法选中发布模块的第二个默认值。

独立证据为 `node --input-type=module -` 内用 `registerHooks` 将发布模块的默认初始化器替换为抛错。省略上层谓词、传入返回 `false` 的谓词、传入返回 `true` 的谓词，三种 `createEngine(...).runTasks()` 均完成；实验对照直接调用 `createPublishing` 并省略参数时触发 `publisher fallback invoked`。建议由引擎统一提供谓词，发布编排直接接收注入值。

## 五项要求

| 要求 | 本轮判定 |
| --- | --- |
| 1. 功能完整 | F-04、F-05 有可运行证据。seq 1098 的启动身份发现直接消费方也通过定向复测。 |
| 2. 模块化 | 发布模块的三个返回方法均服务抓取结果入流和结算。依赖经现有仓储、门控、轮次及调度接口，领域用内存库运行。新增模块无继承或模块级可变状态，代码体积合规。 |
| 3. 禁止补丁套补丁 | 画师发布资格、状态晋级与结果兑现各有唯一实现。 |
| 4. 禁止给不存在的东西加判定、校验 | F-06，新模块的缺省路径无生产调用。 |
| 5. 保留修改空间 | 发布资格已统一。缺省导入决策仍有两处表示，见 F-06。 |

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js` | exit 0，26 tests / 26 pass / 0 fail |
| `node --test --test-concurrency=1 'tests/unit/crawl/*.test.js' 'tests/integration/crawl/*.test.js' 'tests/integration/crawl/*.test.mjs' tests/unit/import/784-pending-admission.test.js tests/integration/restore/799-cross-work-reuse.test.js` | exit 0，215 tests / 215 pass / 0 fail |
| `node --test --test-concurrency=1 --test-reporter=dot` | `FULL_EXIT=0`，2,765 个 `.`，0 个 `X`，0 fail。dot 报告器将通过与跳过都显示为 `.` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。engine 17,688 B，repository 18,782 B，publishing 2,316 B |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02`，75 行 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1972` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件，G 536，非 G 572，ZIP 已对比 |
| `node tools/check-dispatch.mjs artifacts/closing-27/dispatch-review-r4.md` | exit 0，`OK … (11 lines)` |

## 结论

F-04、F-05 已闭合，所有运行门禁通过。F-06 违反最高要求第 4、5 项，本轮审核未通过。

CLOSING27_AUDIT_R4: FAIL
