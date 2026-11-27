FINAL: PASS/0

# B04 · M2 二审 r4

对象＝当前 `artifacts/B04/m2-report.md` 的全部证据锚及 17 行判定字段。全程只读，未写文件。

判据＝项目最高要求：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**。超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 结论

**R3-B1 已关闭，无新增阻断。**

已机械扫描 **54 处显式文件锚＋18 处省略文件名锚**，再按上下文逐一核对文件归属、范围和对应符号。未发现不存在的行号或描述错配。

17 行判定逐 seq 对照后保持不变：**5 已实现／12 未实现（欠账）／0 待依赖／0 不涉及**。

## R3-B1 关闭证据

| seq | 修正后的锚 | 实读内容 |
|---|---|---|
| 197 | `crawl/counters.js:43` | `checked: checkedStat(...)` |
| 210 | `crawl/counters.js:92` | `roundMetrics(roundId)` |
| 248 | `crawl/counters.js:141` | `batchMetrics(batchId)` |
| 320 | `crawl/counters.js:117` | `roundSnapshot(roundId, { now })` |
| 435 | `crawl/counters.js:141、80` | 批次方法及唯一 `unverifiable` 判断 |
| 825 | `logs/journal.js:62、72、78` | append、惰性清理调用、purge |
| 826 | `logs/journal.js:18—33` | 完整 `SENSITIVE_PATTERNS` 数组 |
| 828 | `logs/routes.js:53` | `path: '/api/logs/export'` |

其余锚点也已核实：

- `repository.js:214、237、245` 均对应 **crawl** 仓储中的具名方法。
- 服务端 `main.js:41—44、210—211、221—224、256` 与前端 `main.js:21` 已分别解析，没有同名文件混淆。
- `routes.js:11、21、44、53` 均对应 `src/server/logs/routes.js`。
- `LogsModal.vue:17、72、87` 分别落在搜索输入、加载实现、导出方法。
- 单测、集成测试和 E2E 的具名用例均存在；`m2-node.txt:632` 确为新增 `826 R2-B1` 用例。
- 历史整改叙述已按历史记录理解，未将已删除的旧实现误当当前证据。

## 判定字段核对

| 状态 | seq |
|---|---|
| 已实现 | 825、826、827、828、1078 |
| 未实现（欠账） | 197、198、199、200、205、207、210、248、259、320、435、1104 |

共 17 行，无缺失、无重复，状态变化 **0 项**。199 的缺载体理由及 B05/B06 去向保持；1104 的四类写者欠账保持。

## 五项逐条表态

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整与证据 | **PASS** | 本轮失效锚已修正；既有交付、欠账及归属判定未被改动 |
| 2 模块化 | **PASS** | 产品结构保持，体积检查 count=0 |
| 3 禁止补丁套补丁 | **PASS** | 修正落在报告证据位置，无产品补丁或旁路 |
| 4 禁止虚构判定 | **PASS** | 未新增判定、校验或公开面 |
| 5 修改空间／单一表示 | **PASS** | 未为旧行号改造产品代码，现行证据与实现对应 |

## 复跑输出

本轮仍实际执行可调用的 gate，未采用报告数字冒充结果。

### 全量测试

```text
node --test
```

退出码 1，实际输出：

```text
ℹ tests 741
ℹ suites 0
ℹ pass 312
ℹ fail 428
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 5837.5789
```

错误节选：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m1-db-XXXXXX'
```

结果与 r3 的沙箱限制一致。依赖临时目录的用例未执行成功，不计入本轮产品阻断，也不记为全绿。

### 体积及四支校验器

```text
(Get-ChildItem src,tests -Recurse -File |
  Where-Object { $_.Length -gt 20000 }).Count
0
```

以下命令均实际执行，退出码均为 0：

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B04
PASS BATCH-TABLE B04

node tools/verify-readers.mjs
PASS ZERO-READER keys=674
```

`src/tests` 当前相对 HEAD 的改动面仍为 **27 件＝12 修改＋15 新增**。

### Playwright

```text
npx playwright test tests/e2e/dashboard/logs-modal.spec.js
```

**未执行**：当前只读沙箱不允许数据库、截图等写盘动作。

## 观察项（非阻断）

`m2-report.md:151` 末尾的省略锚 `:248`，按“两次机械扫描”的语义对应 `ledger/BATCH_PLAN.md:248`，内容成立；后续可补全文件名以减少阅读歧义。

本轮证据锚修正审核通过，12 条欠账继续按原归属推进。