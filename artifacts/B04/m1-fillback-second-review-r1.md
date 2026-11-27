## 结论

**FAIL，阻断数 2。**

三账当前确为 **3 已实现／26 未实现／1 待依赖**，改动范围符合约束；但 617 的整行“已实现”证据不足，625 的共享文件锚点无法按登记字面复现。本结论只涉及记账，不重开代码验收。

## 逐项判定

| 项 | PASS/FAIL | 依据 |
|---|---|---|
| 30 行状态成立性 | FAIL | 617 仅证明范围判定与任务落账，未覆盖实际增量／首次全量获取；见 E01。625 服务链成立，六条指定部分交付行均正确保留“未实现”。 |
| loc 可复现 | FAIL | 抽核六处自有文件定位均正确；625 的 main.js 锚点含省略号，原字面检索为 0 命中；见 E02。 |
| ev 用例真实性与欠账去向 | PASS | 引用用例真实存在；26 条未实现行的去向与 m1-report §5 一致，未发现编造批次。用例存在不代表其证明了整条义务，617 另见 E01。 |
| 三账一致 | PASS | fill、rule-table、m1-fillback §2 同为 3/26/1；全表为 3/311/1。315 行判定字段比较无差异。 |
| 改动面 | PASS | 相对 `1f3a277`，恰改指定 30 键；其余 285 行逐值相同；notes 19→20，旧项不变；src/tests 零差异。 |
| ①功能完整 | FAIL | 617 把已交付的判定、落账半区记成整行已实现，执行义务段未登记缺口。 |
| ②模块化 | PASS | 本轮没有产品代码变化，未改变依赖或文件拆分结构。 |
| ③禁止补丁套补丁 | PASS | rule-table 按 fill 单一数据源派生，未引入第二实现或旁路。 |
| ④禁止无对象判定 | PASS | 本轮未新增产品公开面、校验或回退。 |
| ⑤修改空间与事实表示 | FAIL | 625 的 fill 与派生表同字面，但该字面不是源码锚点；施工报告中的完整字面被回填为省略版本。 |

## 阻断明细

**E01：617 的证据只覆盖范围判定及落账，不足以判整行“已实现”。**

位置：`artifacts/B04/fill.json:1924`、`:1926`、`:1927`；派生行 `artifacts/B04/rule-table.md:286`。

原件 `GM_F04.json:1` 的 GM-059 包含“日常抓取已有画师优先增量；新增画师首次全量获取历史”两段行为。

本轮实读到的链是：

- `src/server/main.js:218` 调用 `decideFetchMode(accounts[0])`，把返回值传给 `ensureTask`。
- `src/server/crawl/scope.js:8` 返回 `incremental` 或 `full_history`。
- `src/server/crawl/repository.js:79` 将 scope 随任务写入，初始状态为 `queued`。

这证明判定已进入生产登记链，但没有证明该判定被抓取执行消费。`engine.js:87` 的取数调用为 `fetchRecordsFor(accounts[a])`；当前 engine 无生产装配，交付报告 `m1-report.md:99` 也明确登记这一事实。

测试范围同样止于此处：

- `tests/unit/crawl/scope.test.js:6`、`:10` 断言返回的范围字符串。
- `tests/integration/crawl/rounds.test.js:149`、`:150` 断言持久化任务的 scope，没有断言实际增量取数或首次全量历史获取。

按 `BATCH_PLAN.md:218`、`:247`，不能据此认定全部义务段已交付。应将 617 记为“未实现”，保留判定／落账半区证据，补登记执行段缺口与去向。若仅调整此行，三十行统计应为 **2/27/1**，全表为 **2/312/1**。本项不要求修改已通过的产品代码。

**E02：625 的共享文件锚点含省略号，违反唯一可 grep 要求。**

位置：`artifacts/B04/fill.json:1980`、`:2233`；派生行 `rule-table.md:294`；回填报告 `m1-fillback.md:22`。

登记字面：

```text
createCrawlRoutes({ queue: crawlQueue, isManaged: … })
```

实际验证：

```text
rg -F -n 'createCrawlRoutes({ queue: crawlQueue, isManaged: … })' src/server/main.js
无输出，退出码 1
```

源码完整装配字面则唯一命中：

```text
rg -F -c '...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })' src/server/main.js
1
```

实际位置为 `main.js:240`。`m1-report.md:60` 已提供完整字面，回填时将其省略，导致登记锚点不可直接复现。

应按 `BATCH_PLAN.md:223—226` 在 fill 中采用完整、唯一的源码字面，并保持相关登记一致，由导出器同步 rule-table。

## 观察项

- 625 的服务链确实成立：main.js 装配 → `routes.js:23` → `queue.js:12—13` → `repository.js:185`。`depends=["@M4"]` 对应右键菜单与确认 UI，与 `m1-report.md:101` 一致；本轮不否定其“待依赖”状态。
- 625 的 fill 与 rule-table 字段逐字一致。E02 是源登记锚点错误，不是导出不一致。
- “三账一致”和校验器 PASS 只能证明登记一致性，不能替代义务段覆盖判断。

## 本轮验证范围

逐行核对全部 30 行登记，重点实读以下 10 行：

| seq | 实读结果 |
|---|---|
| 614 | 启动查新及开轮登记链可定位；刷新读取面不调用开轮；独立重扫服务入口存在。 |
| 617 | 判定、任务落账成立；实际范围执行证据不足，见 E01。 |
| 619 | `ensureTask` 经生产启动链调用，已有活动任务直接复用，不重复建任务。 |
| 625 | 四跳服务链成立；M4 依赖合理，锚点登记有误。 |
| 624 | 管理资格检查已接线，历史扫描／补漏执行仍缺，整行未实现正确。 |
| 627 | 无取消入口可证；执行防重链未接线，整行未实现正确。 |
| 628 | 恢复回队已接线，恢复后执行未交付，整行未实现正确。 |
| 633 | 单一队列和提交口存在，FIFO 执行未接线，整行未实现正确。 |
| 634 | 合并落账存在，范围执行承载未交付，整行未实现正确。 |
| 637 | 重试／部分发布有测试，发布链无生产装配，整行未实现正确。 |

六条 `文件:行` 抽核均与当前源码相符：

| 定位 | 实际源码 |
|---|---|
| `src/server/crawl/rounds.js:15` | `ensureStartupRound() {` |
| `src/server/crawl/scope.js:7` | `export function decideFetchMode(account) {` |
| `src/server/crawl/scheduler.js:26` | `ensureTask({ roundId, artistId, scope }) {` |
| `src/server/crawl/routes.js:23` | `const { entry, merged } = queue.submit(artistId);` |
| `src/server/crawl/queue.js:12` | `submit(artistId) {` |
| `src/server/crawl/repository.js:185` | `enqueueRescan({ artistId, now }) {` |

机械比较结果：315 行、315 个唯一 seq；315 次 id 比较及 1260 次 loc／plan／ev／status 比较无差异；notes 仅追加一项。`git diff --numstat 1f3a277 -- src/ tests/` 与 `git status --porcelain -- src/ tests/` 均为空。全程未修改文件。

自动审批守卫以 `MUTABILITY_UNPROVEN` 拒绝执行 `node tools/verify-batch-table.mjs B04` 及体积汇总命令，均记为**未执行**，不计入上述阻断；归档测试及 gate 输出未冒充本轮复跑结果。

FINAL: FAIL/2