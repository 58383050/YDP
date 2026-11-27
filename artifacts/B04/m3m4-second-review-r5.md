# B04 · M3+M4 施工二审 r5（原文转写，未改一字）

> 说明：二审为 codex 只读沙箱（`sandbox_mode=read-only`），无法写仓库文件。以下为主控把
> `D:/tmp/b04m3m4sr5.last` 原文逐字转录，未增删改写。会话 id `01a1cdef-f798-71c1-a870-0a123019137c`。
> 末行 `FINAL: PASS/0`。

---

## §0 判据与阻断口径

本轮对象为整改 r12 对 `M3M4-FR10-E01` 的修复。

按五项最高要求审核：功能完整且有可运行证据；模块化且单文件 ≤20000 B；同一规则只有一个权威实现；没有无调用方公开面、不可达分支或未来回退；同一事实不重复表示。

按用户 2026-11-13 裁定，阻断只计功能未落地、实测判错、数字失真、崩溃／不可达、缺可运行证据。描述层问题仅列观察项。

本席未修改仓库文件，未派 agent。

## §1 候选核对

实际执行 `node D:/tmp/srfixhash3.cjs`：

| 时点 | 实际结果 |
|---|---|
| 审前 | `TOTAL_BYTES=645394 FILES=83 MISSING=0` |
| 审后 | `TOTAL_BYTES=645394 FILES=83 MISSING=0` |
| 83 件逐文件比较 | `PER_FILE_DIFF=0` |

清单外四件另行核对，审前、审后均未变化：

| 文件 | 字节数 | SHA256 前 16 位 |
|---|---:|---|
| `task-event-repository.js` | 4409 | `7dce804d596b699e` |
| `page-facts-backfill.test.js` | 17242 | `d5c45516f7998fd2` |
| `fill.json` | 316878 | `ed7c141fb268037b` |
| `rule-table.md` | 868066 | `8d0dbe86e3b965a0` |

`settlement.js` 为 **9942 B**，SHA256：

```text
1f1d78dd4870aab99b758a22a74403530d1b9c371fbd4df654a9fec8635689f9
```

与指定基线及一审 r11 一致。

`git status --short -- src tests` 审前、审后均为 **66 行**，输出 MD5 均为：

```text
6b779289dc06f62cb8e1966485cabb20
```

## §2 必判 1—6

### 1. FR10-E01 是否关闭：关闭

本席用 stdin 脚本执行 `node --input-type=module -`，通过真实 `engine.executeTask` 和 `backfill.runBackfill` 构造：

1. 历史 P 页 p0 已存在。
2. R1 执行取页失败，留下自己的 pending。
3. 开启 R2，再执行取页失败；同 work 在两轮均为 `pending_settle`。
4. 补捞成功取得 p0、p1，经生产同型回调调用 `recordPageFactForWork`。

实测：

```text
SELF_TWO_PENDING_BEFORE
R1 totalKnown=false newPages=null sourceP=null unknown=1
R2 totalKnown=false newPages=null sourceP=null unknown=1

SELF_TWO_PENDING_TARGETS
[{"round_id":1,"task_id":1},{"round_id":2,"task_id":2}]

SELF_TWO_PENDING_AFTER
R1 totalKnown=true newPages=1 sourceP=1 unknown=0
R2 totalKnown=true newPages=1 sourceP=1 unknown=0

SELF_FR10_ASSERTIONS_PASS
```

对应生产落点：

- `engine.js:54,56` 显式传 `taskId: task.id`。
- `task-event-repository.js:19-21` 直接向指定任务写事实。
- `main.js:107` 补捞调用 `recordPageFactForWork`。
- `task-event-repository.js:31-39` 遍历全部匹配的未结算轮，向各轮任务写入。

两轮各收到自己的 known，未再出现“只挑最新 work 行、遗漏另一轮”的结果。

### 2. 是否引入功能缺漏或双计：未发现

**事件读取边界**

`settlement.js:117` 的 `roundIds` 来自当前 work 分组的 `rows.round_id`；`latestPageFactEvent` 在 `:26` 排除其他轮任务。

`counters.roundSnapshot` 的输入来自 `repository.listWorksByRound(roundId)`，再按 work 分组，不因 fanout 写了 N 条事件就计算 N 次图片页。

**独立时间窗口反例**

本席另构造 p1 在 R1 开始后、R2 开始前收录的场景，实测：

```text
OWN_WINDOWS_BEFORE_FANOUT
R1 totalKnown=true  newPages=1    sourceP=1
R2 totalKnown=false newPages=null sourceP=null

EXPLICIT_TARGET_ISOLATED true

OWN_WINDOWS_AFTER_FANOUT
R1 totalKnown=true newPages=1 sourceP=1
R2 totalKnown=true newPages=0 sourceP=0

REPEAT_FANOUT_COUNTS [1,0]

OWN_WINDOWS_LATER_PENDING
R1 totalKnown=true  newPages=1
R2 totalKnown=false newPages=null
```

结果确认：

- 显式向 R1 写 known 不会解除 R2 的 pending。
- fanout 后，两轮仍按各自窗口计算页数。
- 重复 fanout 不增加 `pagesBySource` 或 `newPageTotal`。
- R2 后续 pending 不改变 R1 结论。

重叠窗口中两轮各显示 1，是各轮窗口的结果；没有将两个结果相加输出成同一轮的 2。

**零轮及缺任务分支**

独立真库实测如下；计数顺序为「事件／任务／work 行」：

| 场景 | 返回值 | 写前 | 写后 |
|---|---|---|---|
| 无对应 work 登记 | `[]` | `[0,0,0]` | `[0,0,0]` |
| work 已全部结算 | `[]` | `[0,1,1]` | `[0,1,1]` |
| 未结算 work 在、任务缺失 | `[]` | `[0,0,1]` | `[0,0,1]` |
| 两轮中仅一轮有任务 | `[1]` | `[0,1,2]` | `[1,1,2]` |

没有预填任务、work 行或向缺任务轮写入事件。

### 3. 旧猜轮分支是否删净：删净

实际执行：

```powershell
rg -n "recordPageFact|ORDER BY w\.id DESC" src tests tools
```

核对结果：

- 旧 `ORDER BY w.id DESC … LIMIT 1` 仅剩删除说明注释。
- 旧 `recordPageFact({workId, source, ...})` 仅剩注释。
- 当前 `recordPageFact` 的三个执行调用均传入 `taskId`。
- 补捞执行调用均走 `recordPageFactForWork`。

新写面中的轮内查询：

```sql
WHERE round_id = ? AND artist_id = ? LIMIT 1
```

已固定轮次和画师，不再以 work 行排序选择轮次。结算读取该轮全部任务事件，实测没有跨轮污染。

### 4. 新增测试是否可证伪：可以

本席从当前测试文件读取 **⑥、⑦原测试体及原断言**，仅在内存中变异事件仓库工厂；SQLite、engine、admission、backfill、settlement、counters 使用真实实现，未改仓库文件。

| 内存实现 | 实际结果 |
|---|---|
| 当前实现 | exit 0，两条通过 |
| 恢复旧 JOIN，只选最新一轮，保留旧返回形状 | exit 1；⑥ `actual:1 expected:2`；⑦ `actual:null expected:[]` |
| 旧只选一轮逻辑，但适配新数组返回契约 | exit 1；⑥仍为 `1 !== 2` |
| 删除未结算过滤条件 | exit 1；⑦收到事件 ID 数组，预期 `[]` |

另独立核对最后一种变异的真实副作用：

```text
ZERO_WRITE_FALSIFICATION {"mode":"REAL","ids":[],"known":0}
ZERO_WRITE_FALSIFICATION {"mode":"OMIT_SETTLED","ids":[1],"known":1}
```

因此⑥能捕获实际跨轮遗漏；⑦也能拒绝向已结算 work 写入成功事实的回归。

旧实现的 `null` 与新契约 `[]` 导致转红，只证明返回契约差异，不据此声称旧实现曾在零轮时多写事件。

### 5. 回归及 gate：定向通过；全量受环境限制

实际执行：

```powershell
node --test tests/integration/crawl/page-facts-backfill.test.js tests/integration/crawl/page-facts-recovery.test.js tests/integration/crawl/page-facts-pending.test.js tests/integration/crawl/task-routes-round.test.js
```

```text
tests 19
pass 19
fail 0
skipped 0
```

包含旧 SR4-E01、SR4-E02、N/D/U、同毫秒恢复、revisited 恢复、跨轮隔离及本轮两条新增用例。

全量实际输出：

```text
COMMAND node --test EXIT 1
tests 836
pass 402
fail 433
cancelled 0
skipped 1

ERROR_ENTRIES 433
EPERM_ENTRIES 433
NON_EPERM_ERRORS []
```

433 个失败全部为已知临时目录 `mkdtemp EPERM`，登记为未核，不计产品缺陷。一审 r11 登记的完整结果为 `836 / 835 / 0 / skipped 1`；本席不将其写成本席自跑通过。

其余 gate 均为本席实际执行：

```text
verify-batch-plan.mjs       PASS V1–V7
verify-schedule.mjs         PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-readers.mjs          PASS ZERO-READER keys=801
verify-batch-table.mjs B04  PASS BATCH-TABLE B04
SIZE_GT_20000_COUNT         0
```

`src/web` 共 49 件文件，mtime 均不晚于 2026-11-12；本轮四件改动为 2026-11-13。按指定分级不跑 Playwright。

### 6. 五项逐条表态

| 项 | 判定 | 理由及证据 |
|---|---|---|
| 1. 功能完整 | 成立 | 独立双 pending 轮反例关闭；不同窗口、重复 fanout、显式目标及缺任务边界通过；19 条回归通过 |
| 2. 模块化 | 成立 | 领域可脱离 UI 在内存库运行；platform 经组合根回调接线；体积 count=0 |
| 3. 禁止补丁套补丁 | 成立 | 旧猜轮执行分支删除；两种目标来源共用 `appendTaskEvent`，结算仍只有一个事实判读实现 |
| 4. 禁止不存在的判定 | 成立 | 零轮、缺任务分支已真库实测；新增写面均有生产调用方；`ZERO-READER` 通过 |
| 5. 良好修改空间 | 成立 | engine 显式提供既有 task；补捞按真实未结算登记确定目标；事件按轮归属，实测没有第二套计数或跨轮功能分叉 |

以上判定限本轮 r12 修复范围。

## §3 新发现

**功能阻断：无，计数 0。**

未发现新的实测判错、数字失真、崩溃、不可达或缺可运行证据。

**不阻断事项**列于下节，不要求据此重审。

## §4 未验证项／观察项

### 未验证项

- **U01**：全量 Node 中依赖文件临时目录的用例受只读沙箱 EPERM 阻断，未能独立完成其功能验证。相关内存库复现及 19 条定向回归已执行通过。

### 观察项

- **O01**：83 件清单未覆盖本轮关键的事件仓库文件和补捞测试文件；本席已补核四件清单外文件，前后哈希不变。
- **O02**：`main.js` 为 19969 B，余 31 B；当前未超限，未发现由此造成的功能缺漏。
- **O03**：⑦对旧 `null` 返回值转红包含接口契约差异；零写入义务另经删除结算过滤的变异验证，真实多写事件会被拒绝。

## §5 结论

`M3M4-FR10-E01` 已关闭。独立双轮、不同时间窗口、显式目标隔离、重复 fanout、零轮和缺任务实测均符合预期；新增测试可证伪；候选前后逐文件一致。

全量文件类测试的环境未核项不计产品阻断。本轮新增功能阻断为 0。

FINAL: PASS/0
