## 结论

**FAIL／1 项新增阻断。**

- **E03 原两条残留关闭**：`findRecord` 短路已删除；跳过与发布均读取跨轮最新回执，普通跨轮兑现用例成立。
- **E04 关闭**：yielding 参与优先级选择，新用例覆盖档2、非零游标、档1插队及档3等待。
- **N01 关闭**：本轮抽查的调用链及 E/G/S/REPO 锚点均对应当前源码。
- **新增 BSR3-E01**：全轮发布循环没有保留各轮的“无未定任务”前置，能够把仍含 `failed_retryable` 任务的轮关闭。

E01/E02/E05 未重开。审批拒绝只记未执行，不计入阻断。

## 逐项判定

下文源码简称均位于 `src/server/crawl/`。

| 项 | PASS/FAIL | 依据 |
|---|---|---|
| E03①：删除短路 | **PASS** | `engine.js:57` 直接调用 cover；src 内 `findRecord` 仅剩 `:38` 注释，无代码消费。 |
| E03①：非空记录、未变内容重试 | **PASS（静态）** | `engine.test.js:202` 用例提供非空返回值替身，`:215` 始终返回同一 `yRecord(10)`；`:219`、`:224` 验证 similarity 从 1 次增至 2 次，`:225` 验证入流。旧短路恢复后，首轮即会退出，不能通过这些断言。 |
| 1033 复用义务及登记 | **PASS** | 已完成配对由持久化成功回执承载，`engine.js:34`—`:39` 读取后跳过未变作品；`engine.test.js:33`、`:134` 的后续处理断言调用计数不增。`m1-report.md:76`、`:100` 已如实改记回执复用、移除 findRecord 消费，整行仍未实现，没有预支 B05/B06。 |
| E03②：回执作用域 | **PASS** | `repository.js:132` 与 `:146` 均限定 pair、按 source/sourcePid、取全库最大事件 id；不再存在轮内／跨轮分歧。 |
| afterTask 的职责归属 | **PASS（结构）** | 收尾、发布与关闭仍在既有 afterTask 中，发布仍调用唯一 `gates.applySimilarity`；没有新增补丁层、第二套回执或迁移修缮。扩大处理轮集合属于既有职责内修改。 |
| afterTask 的完成前置 | **FAIL** | `engine.js:111` 只检查当前任务所属轮，`:112`—`:114` 却发布、关闭所有 settling 轮；settling 不保证没有后来进入的未定任务。见 BSR3-E01。 |
| 跨轮新用例 | **PASS** | `gates-flow.test.js:123`—`:147` 经两个独立任务完成 R1 失败残留→R2 成功→R1 入流并 closed。只通过既有建轮、建任务及执行 API推进，没有手工设置发布状态或伪造回执。 |
| partial_released、重复翻转 | **PASS（局部语义）** | `gates.js:36` 只消费 gate_pending；已发布行不再次翻转。仍有 pending 时，新发布部分置 partial_released。该状态转换本身未被跨轮取数改写；关闭前置缺口另计。 |
| E04：候选集合及接续 | **PASS** | `scheduler.js:45` 纳入 queued＋yielding；按重算档位升序、同档按 repository 的 id 顺序选择。让位档2可直接先于 queued 档3被认领。 |
| E04：非零进度用例 | **PASS** | `engine.test.js:228`—`:274`：A 创建勾选后取消，H 在 A 第一张相似度处理期间入队；一次 runTasks 中断言顺序为 A首张→H→A剩余→C，最终游标为 record=3，没有重复配对首张。 |
| E04：循环与公开面 | **PASS（本轮变更）** | `runTasks` 回归单次认领循环；有限稳定候选集下，认领最小档任务不会因已有更高档 queued 而立即反复让位。旧的档2被排除所致滞后已消除。scheduler 没有新增方法，resumeYielded 在全仓 JS 扫描为 0。 |
| N01 | **PASS** | 625 链、616/628 的 MJ 段、615/620/636 等锚点独立复现，见下表。三个 MJ 行号扫描式均为 0。 |
| 旧引用及键集变化 | **PASS（静态）** | src/tests 中 listPairReceipts 为 0；删除两键 listPairReceipts、resumeYielded，新增两键 listLatestPairReceipts、listRoundsByStatus，均有代码消费者。解释了键数净变化为 0；本轮未成功运行校验器，未自行确认运行值 635。 |
| 30 行状态 | **PASS** | 独立解析：已实现 614/617/619，共3；待依赖625，共1；其余26未实现，与 `m1-report.md:91` 一致。新增交付段未被改记整行已实现。 |
| 五项最高要求 | **① FAIL；②—⑤本轮未见新增阻断** | 新关闭路径违反功能完整及真实完成状态要求；职责分层、单一存储、导出消费者、删除失用方法及锚点同步均成立。 |

N01 锚点抽查：

| 对象 | 当前源码实读 |
|---|---|
| 625 装配 | main.js 中完整 `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })` |
| 625 提交 | `routes.js:23` 调用 queue.submit |
| 625 队列 | `queue.js:12` 为 submit，`:13` 调用 repository.enqueueRescan |
| 625 落账 | `repository.js:190` 为 enqueueRescan |
| 616 恢复 | `scheduler.js:78` 为 recover；main.js 的 `register() {` 内调用两个 recover |
| 628 恢复 | `queue.js:18` 为 recover；MJ 主锚为 `crawlQueue.recover()` |
| 615 隔离／重试 | `scheduler.js:71`、`engine.js:88`—`:91`、`:122`—`:131` |
| 620 门槛 | `gates.js:30` 为 applySimilarity |
| 636 候选／扫描完成／发布 | `gates.js:12`、`:18`、`:30` |
| 631／632 | `repository.js:205` 为 claimNextRescan；`:214` 为 promoteFailedRescan |

`routes.js:18` 确为资格检查，已不再被报告写作提交调用。

## 阻断明细

### BSR3-E01｜新增：跨轮兑现可关闭仍含未完成重试任务的轮

**违反：**最高要求 1；GM-144、GM-325/326 的合法恢复、持续重试及不得谎报整轮完成要求。

**源码事实：**

- `engine.js:111` 只对 `task.round_id` 检查 `roundHasUnsettledTasks`。
- 随后的 `:112`—`:114` 对所有 settling 轮直接发布并调用 closeIfIdle。
- `engine.js:79`—`:80` 仅把 open 改为 running；在 settling 轮中执行新重试任务，不会退出 settling。
- 取数失败在 `engine.js:88`—`:91` 将任务置 failed_retryable 后返回。
- `repository.js:55`—`:60` 明确把 failed_retryable 视为未定任务。
- 但 `rounds.js:29` 使用的 countActiveTasks 只统计 queued/running/yielding。待发布集合清空后，它会允许关闭仍含 failed_retryable 的轮。

**可沿现有 API 得到的静态反例，未执行：**

1. R1 的作品 X 相似度失败，任务结束，R1 留在 settling，X 为 gate_pending。
2. 在 R1 新建同画师重试任务并执行；本次作品列表取数失败，任务变为 failed_retryable，R1 仍为 settling。
3. 新建 R2 的同画师任务。`findActiveTaskByArtist` 不包含 failed_retryable，因此可建立独立任务。
4. R2 对内容未变的 X 重试成功。
5. R2 的 afterTask 遍历 R1：跨轮成功回执清空 R1 的 pending；closeIfIdle 看见活动任务数0、pending数0，于是将 **R1置closed，而R1重试任务仍为failed_retryable**。

这不需要手工改状态，也不依赖新增接口。它在上一轮跨轮用例的基础上，多经过一次现有取数失败分支即可发生。

**为什么阻断：**原 afterTask 在发布／关闭当前轮前有“无未定任务”前置。本轮扩大处理范围后，没有把该前置应用于实际被处理的其他轮。一审 r6 所称“settling轮仅有失败残留且无活动任务”不是代码保证；轮状态可以保留 settling，同时重新进入任务重试。

**改法：**在既有收尾职责内，对实际被发布、关闭的轮保留未定任务前置，复用现有 `roundHasUnsettledTasks` 判定，不另建状态列表或关闭旁路。补充上述三阶段反例：存在未完成任务时不得谎报closed；该任务合法结束后，再兑现发布和关闭。

原 E03 的两处口径问题已经修正；本项是其全轮循环新引入的完成前置缺口，单独计1项。

## 观察项

1. **全轮扫描的成本确实扩大。** 每次任务收尾遍历全部 settling 轮；每轮重新读取历史 pair，并针对最新回执查询本轮待发布集合。源码没有保证 settling 轮数“小”或固定上限。本轮没有性能实测，也没有据此新增性能阻断；不能将一审的“小集合”推断当作已验证事实。
2. **非空 findRecord 是测试输入残留。** 新用例配置非空返回值，但当前 engine 不调用该函数。它有回归价值：恢复旧短路即失败；它不证明已经读取真实 B06 配对记录。当前成功复用由持久化回执承担，1033 未交付部分已有登记，不要求保留失用消费点。
3. **报告 `:92` 仍有旧数字。** “53例、repository 10260 B”与本轮56例、10551 B不一致。§1 当前字节表及独立体积检查均正常，旧数字未掩盖超限，不升级为阻断。
4. **正常重复调用不会重复翻转已发布行。** closed 不在 settling 查询中；发布操作只匹配 gate_pending。但这些局部约束不能排除 BSR3-E01 的提前关闭。

## 本轮验证范围

读取了整改 r5、当前交付报告、一审 r6；实读 engine、scheduler、repository、gates、rounds、queue，以及相关新增和修改测试。回查 GM_F04 原件及 SUP-05；E01/E02/E05、已 PASS 方案均未重开。

独立执行成功：

```text
30 行：已实现3／未实现26／待依赖1
crawl 测试声明：unit35＋integration21＝56
src/tests >20000 B：Count = 0
src/tests Git状态：22行＝19新增＋3改动
main.js numstat：41  2
旧 listPairReceipts：src/tests 0命中
旧 resumeYielded：全仓JS 0命中
MJ裸行号三个扫描式：均0命中
```

候选字节数均与派单相符；一审 r6 当前为21490 B。按 `hash=deny` 未重算哈希。626/632 各5条断言、各两次显式调用仍保留。归档日志确含三条新用例的通过记录，但未冒充本轮实跑。

`node --test`、四条校验器及 Playwright 均被自动审批守卫以 `MUTABILITY_UNPROVEN` 拒绝，记为**未执行**；没有绕过，也没有据此新增阻断。BSR3-E01 是源码控制流结论，动态反例尚未执行。本轮未修改任何文件。

FINAL: FAIL/1