# CLOSING-27 一审 r4（F-06 复核）

- `BATCH=B02`，`SEQ=1098`；对象＝`artifacts/closing-27/review-r4.md` 的 F-06 与
  `artifacts/closing-27/rem-r3.md` 的整改候选；本席位基线＝`artifacts/closing-27/first-review-r3.md`。
- 候选共 11 个源码与测试文件。当前聚合指纹
  `ec6ea81c201eec9253ba01521a4116632fc44e9e9f11559f831b3efa93633070`（与 rem-r3 §4 一致）；
  将 `publishing.js:9` 临时还原为 r4 形式后聚合得
  `6857b71a072aad6ad5dc3d75d255cc2b456790acffd7d0441edd59fd6f1eede7`（与 review-r4 页首一致），
  证明本轮相对 r4 只改 `publishing.js` 第 9 行。
- `src/`、`tests/` 内 2026-12-07 03:20 之后只有 `src/server/crawl/publishing.js`
  （mtime 03:37:44，2,302 B）发生变化，与 rem-r3「仅第 9 行签名」一致。
- 本报告未改动任何源码与账目；未提交 git。

## 1. 范围

1. **F-06**：`src/server/crawl/publishing.js` 已移除不可达的
   `isImportPending = () => false` 默认回退，由引擎统一提供谓词。
2. **门禁**：定向及全量 `node --test --test-concurrency=1`、单文件体积、四支校验器、
   需求包核查与最高要求五项。

## 2. F-06 复核：闭合

### 2.1 实现

- `publishing.js:9`：`createPublishing({ repository, gates, rounds, isImportPending })`
  ——参数已无默认值。
- 唯一消费点：`publishing.js:10–13` `whenAllowed`，`:11` 直接调用
  `isImportPending()`；三处发布/结算写库均经该单点。
- 唯一调用方：`engine.js:37` 始终传入解析后的谓词；入口默认值只在
  `engine.js:23` 保留一份。`engine.js:233`、`:251` 直接消费同一谓词。
- 全仓检索 `createPublishing` 只有定义 `publishing.js:9`、导入 `engine.js:2`、
  调用 `engine.js:37` 三处，不存在第二个调用方，也不存在绕过注入的路径。

### 2.2 可运行证据

省略谓词直调探针（本轮独立重跑，非引用执行席输出）：

```text
node --input-type=module -e "import { createPublishing } from './src/server/crawl/publishing.js'; const p = createPublishing({ repository: {}, gates: {}, rounds: {} }); try { p.afterTask({ round_id: 1, artist_id: 1 }); console.log('UNEXPECTED: fallback still exists'); } catch (e) { console.log('NO_FALLBACK:', e.constructor.name, '-', e.message); }"

NO_FALLBACK: TypeError - isImportPending is not a function
```

即省略谓词不再静默按「未导入」继续执行；r4 的默认回退已不可达地删除。

调用面：

```text
rg -n "createPublishing" src tests
src/server/crawl/engine.js:2:import { createPublishing } from './publishing.js';
src/server/crawl/engine.js:37:  const publishing = createPublishing({ repository, gates, rounds, isImportPending });
src/server/crawl/publishing.js:9:export function createPublishing({ repository, gates, rounds, isImportPending }) {
```

常驻行为用例（经 `createEngine` 注入真实谓词，覆盖 `true` 暂停与 `false` 放行）：

```text
tests/integration/identity/1098-startup-source-discovery.test.mjs   17 tests / 17 pass / 0 fail
tests/integration/crawl/1098-per-artist-publish.test.mjs             5 tests /  5 pass / 0 fail
tests/unit/import/784-pending-admission.test.js                      4 tests /  4 pass / 0 fail
tests/integration/notifications/1048-crawl-failure-provider.test.js  3 tests /  3 pass / 0 fail
```

其中 `784 import pending pauses publication, settlement and round close writes`
断言导入排队时发布集合为空、作品停留 `candidate`、结算为 `pending_settle`、轮次 `running`，
`queue.drain()` 后同一引擎调用补发 1 条——证明注入谓词的两个取值都真实可达。

### 2.3 候选一致性

当前 11 文件逐文件 SHA-256 与 rem-r3 §4 清单逐行一致；`publishing.js`＝
`52f7851fd0b2401de4a691fc2eee6c8dd8bfa2f8ff5a06520d51abaeed7dc0f9`（2,302 B）。
按 rem-r3 声明的算法（相对路径排序、`sha256 + 空格 + 路径`、UTF-8/LF、末尾 LF）
复算聚合指纹为 `ec6ea81c…`；把第 9 行还原为
`rounds, isImportPending = () => false })` 后复算为 `6857b71a…`，与 review-r4 页首一致。
全量测试结束后再次复算仍为 `ec6ea81c…`，测试未改写候选。

## 3. 本轮 Diff 与直接消费方联动回归

- 本轮 Diff＝`publishing.js:9` 一处签名删除，未新增分支、校验、公开面或测试。
- 直接消费方 `engine.js`：`:133` `publishing.settle()`、`:195` `publishing.afterTask(task)`、
  `:219` `publishing.promoteSettledArtists()` 均仍解析；依赖方向仍为
  `engine → publishing`，`publishing` 不反向导入 `engine`，无环。
- 导入暂停的另外两个直接读点 `engine.js:233`、`:251` 仍使用入口同一谓词，语义未变。
- `publishing.js` 无 UI 消费方；本轮未触碰 `ArtistRow.vue` 或 `row-state.spec.js`，
  故 UI e2e 不属于本轮 Diff 的直接消费方回归集。

## 4. 门禁（本轮独立实测）

| 门禁 | 实际输出 |
| --- | --- |
| 定向四文件 `node --test --test-concurrency=1` | exit 0，29 tests / 29 pass / 0 fail（4.7 秒） |
| 抓取/导入/恢复联动集（`tests/unit/crawl/*`、`tests/integration/crawl/*`、`784`、`799`） | exit 0，215 tests / 215 pass / 0 fail（56.2 秒） |
| `node --test --test-concurrency=1`（全量） | exit 0，2,765 tests / 2,764 pass / **0 fail** / 1 skipped（730.6 秒；与本席位 r3 的 667.7 秒同量级） |
| 钩子代码扩展名体积检查（`src/`、`tests/`，`Length -gt 20000`） | `CODE_COUNT=0`；`publishing.js=2,302 B` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1972` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`（files 102 / G 536 / nonG 572 / zip_compared true） |
| `node tools/check-dispatch.mjs artifacts/closing-27/dispatch-first-review-r4.md` | exit 0，`OK … (11 lines)` |

## 5. 最高要求五项

| 要求 | 结论 | 依据 |
| --- | --- | --- |
| 1 功能完整 | PASS | F-06 由代码删除＋直调探针＋单调用方检索闭环；1098 启动发现 17/17、逐画师发布 5/5、784 导入暂停 4/4、1048 失败供方 3/3；联动 215/215、全量 2,765 例 0 fail。 |
| 2 模块化 | PASS | 发布/结算仍只在 `publishing.js`，只经注入的 `repository/gates/rounds/isImportPending` 接口工作；单向 `engine → publishing`；无 `extends`、无模块级可变状态；2,302 B，`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | PASS | 「省略谓词时按未导入」只剩 `engine.js:23` 一处入口默认；删除的是重复默认，不是新增覆写、旁路或兼容层。 |
| 4 禁止给不存在的东西加判定 | PASS | 本轮只删除不可达回退，未新增公开面、校验、分支或「以后可能」的回退；`createPublishing` 三返回方法在 `engine.js:133/195/219` 均有生产读点。 |
| 5 修改空间 | PASS | 省略谓词的行为只改 `engine.js:23` 一处；发布编排保持纯注入，不再同步第二份默认，后续调整不牵涉发布模块。 |

## 6. 观察项（不阻断，按 REVIEW.md §2 归 WARNING）

- W-01：`engine.js:23` 的 `isImportPending = () => false` 是入口唯一默认；生产装配
  `wiring/crawl-engine.js:40` 显式传入，测试调用方 `1048-crawl-failure-provider.test.js:41`
  与 `_startup-source-discovery-fixture.mjs:58` 省略后走该默认——有真实调用方，不属不可达分支。
- W-02：`src,tests` 中 `Length -gt 20000` 的原始清单含数据资源
  `pinyin-table.json`（266,981 B）、`tag-cn.json`（388,749 B）与 `tests/e2e/artifacts` 截图；
  钩子适用的代码扩展名文件 `CODE_COUNT=0`，且这些文件不在本轮 Diff 内，按既有口径不判。
- W-03：F-06 的证据是「删除＋直调探针＋调用面检索」，未新增常驻「缺谓词即抛」用例；
  生产不存在省略谓词的调用路径，为该不可能状态增设测试会形成仅测试读取的守卫，
  故以探针留证，记说明不判缺陷。

## 7. 结论

F-06 已闭合：`publishing.js:9` 不再自带默认谓词，`createPublishing` 的唯一调用方
`engine.js:37` 始终传入，入口默认值只在 `engine.js:23` 保留一份；直调探针确认省略谓词
不再静默执行。本轮相对 r4 仅此一行变化，直接消费方与既有 1098/784/1048 行为用例全绿；
定向、联动、全量、体积、四支校验器、需求包与派单五项机检全部通过，最高要求五项同时成立。

CLOSING27_FIRST_R4: PASS
