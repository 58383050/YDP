FINAL: PASS/0

# B04 · M3 记账出口二审 r2

**SR1-E01 已关闭，无新阻断。** 本轮只读，未写任何文件。

## 1. 新锚点逐跳复核

`artifacts/B04/fill.json:2023` 的新 `loc` 与当前源码相符：

| 锚点 | 实读源码 |
|---|---|
| `src/server/main.js:292` | `...createCrawlRoutes({` |
| `src/server/main.js:293` | `queue: crawlQueue,` |
| `src/server/main.js:294` | `isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)),` |
| `src/server/crawl/routes.js:36` | `if (!isManaged(artistId)) {` |
| `src/server/crawl/routes.js:41` | `const { entry, merged } = queue.submit(artistId);` |
| `src/server/crawl/queue.js:13` | `return repository.enqueueRescan({ artistId, now: clock() });` |
| `src/server/crawl/repository.js:336` | `enqueueRescan({ artistId, now }) {` |

整条服务半区生产链可复现。`main.js` 中新装配字面 `...createCrawlRoutes({` 精确命中 **1 次**，共享文件定位包含唯一符号，并非仅靠行号。

`tests/integration/crawl/rescan-queue.test.js:31` 的 625 集成用例仍真实存在。

**结论：SR1-E01 关闭。**

## 2. 差分核验：确实只改 loc

本轮采用比尺寸差更强的核法：从历史报告提取 r1 的完整旧 `loc`，仅在内存中将当前值换回旧值，再计算整份文件 SHA-256。

| 内存还原对象 | 还原结果 | 与本会话 r1 快照比较 |
|---|---|---|
| `fill.json` | 273140 B；`1450a696676f73a23a146ea3d0e063144ef8f02990ccbdf78e3ba05ccfc9133e` | 完全一致 |
| `rule-table.md` | 825963 B；`3c90d7085ac091d45acc20bf01fd79644cf44ee545c8230edd67db00cb280c1f` | 完全一致 |

这证明本轮两件候选相对 r1 的差异，仅为该 `loc` 字符串及其规则表投影。

字段级结果：

```text
FIELD_DIFFS_625=["loc"]
UNCHANGED status=true
UNCHANGED depends=true
UNCHANGED plan=true
UNCHANGED ev=true
OTHER_ROWS_UNCHANGED=true
ALL_NOTES_UNCHANGED=true count=23
```

当前仍为 `status="待依赖"`、`depends=["@M4"]`。其余 314 行与全部 notes 均未变化。

## 3. 导出一致性与统计

没有运行会写盘的导出命令。将导出器写入函数替换为内存接收后，按相同逻辑生成并比较整份文件：

```text
EXPORT_IN_MEMORY_BYTE_EQUAL=true bytes=825956
```

当前 `rule-table.md` 确为导出器产物，与 fill 一致，625 行已同步新锚点。

统计复算：

```text
315 行
未实现 253 / 已实现 59 / 待依赖 3
```

与 r1 完全一致，未发现修正引入新的定位或判定失真。

当前候选快照：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B04/fill.json` | 273133 | `463415c2de5bab0824f72f864939916cf68fe692e34891c4ce40069869746dfe` |
| `artifacts/B04/rule-table.md` | 825956 | `82cbe2893d6916004c6bb42683f4425c1c6eccf9146a4f847eadada50be903d0` |

## 4. 校验结果

| 命令／检查 | 本轮实际结果 |
|---|---|
| `node tools/verify-batch-plan.mjs` | exit 0；`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | exit 0；`PASS BATCH-TABLE B04`；统计 `253/59/3` |
| `node tools/verify-readers.mjs` | exit 0；`PASS ZERO-READER keys=765` |
| `src/tests` 体积检查 | `GT20000_COUNT=0` |

守恒快照与 r1 相同：

```text
SRC_TESTS_STATUS_COUNT=56
MTIME_GT_1902_COUNT=0
TOOLS_LEDGER_ACCEPTANCE_STATUS_COUNT=0
```

`node --test` **未执行**：其用例会创建临时文件，不符合本轮只读要求。本轮不宣称新增全量测试绿跑。

## 5. 观察项（非阻断）

**SR2-O01：接受保留历史 `notes[19]`，不要求改写。**

该条明确标为 M1 记账出口，记录的是当时的装配形态和定位；本轮差分也证明它没有变化。当前规则行的权威定位已由 `rows["625"].loc` 更新。

r1 的关闭要求针对当前行定位，未要求历史 notes 随源码行号迁移。保留历史记录符合“证据只增不改”，不构成 SR1-E01 未改净。后续若补充说明，应追加勘误或指向当前行，不必追改历史条目，也不得把旧 notes 当作当前源码定位证据。

## 6. 五项逐条表态

1. **功能完整 — PASS**：625 新定位逐跳实存，运行用例在案；判定、归属与覆盖未变。
2. **模块化 — PASS**：未改产品代码，体积 count=0；规则表仍为 fill 的机械派生。
3. **禁止补丁套补丁 — PASS**：修正落在既有 `loc`，未新增实现、旁路或兼容层。
4. **禁止给不存在的东西加判定、校验 — PASS**：新锚点均指向真实符号，未新增判定或校验面。
5. **必须留下良好的修改空间 — PASS**：当前定位由 fill 单一维护，规则表机械投影；历史 notes 保留明确的历史语境。

本结论覆盖此次记账锚点修正，不构成 B04 整批收口或终局勾选完成。