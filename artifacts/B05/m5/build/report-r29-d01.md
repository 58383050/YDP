# r29 D-01 / S-02 / S-03 整改报告

反例一（D-01）：基线写入后无任何后续信号（无事件／无重挂载／无勾选变化）时，待办中的轮不交付。
反例二（S-02）：待办交付时把水位推过更小序号，导致后续列表核不到、第 5 轮不交付。
反例三（S-03）：首个核证失败／首个视图失败不登记重试定时器，恢复后不自动交付。

唯一改动文件：src/web/waterfall/similarity-session.js

三条探针路径：r12 报告 D-no-next（两模式）、S02（第 5 轮）、S03（timers 非空 + 交付）。

## 时间线

- 02:56:56 建报告骨架 完成
- 02:57:00 读 r12 判定 完成（D-01/S-02/S-03 红线与探针行号已定位）
- 02:57:10 重读 r12（UTF8） 准备中
- 02:57:14 读 r12 探针附录 完成
- 02:57:18 读 m5-plan:683-692/928 完成；读源码 开始
- 02:57:35 读 similarity-session.js 完成（164 行直接推游标、180-232 先批次后待办、失败无 scheduler）
- 02:58:44 读 repository/model 游标语义 完成
- 02:58:49 定位既有顺序断言（684-cold-start-baseline:250、1041-cursor-prefix:273）
- 02:59:02 读 684-cold-start-baseline 夹具（采样 N 断言 [1,2]，待办先行后将变为 [2,1]）
- 02:59:24 读 1041-cursor-prefix 场景 X / 684 续批 完成（确认两条升序断言会受待办先行影响）
- 02:59:55 读 r12 A/B/C 段 完成（A/B/C 非顺序敏感，待办先行不影响）
- 03:00:05 读 1041-verify-retry / cursor-prefix 夹具 完成
- 03:00:12 提取 r12 探针原文 开始
- 03:00:17 探针按 r12 原命令（stdin）运行
- 03:00:22 红态探针原样复现（与 r12 输出逐字一致）
- 03:00:23 改前目标测试基线运行 完成
- 03:00:37 写红态用例 准备（D-01 无后续 flush）
- 03:01:31 新增红态用例（D-01 无后续信号 / S-02 待办不推水位 / S-03 两种失败定时器）
- 03:02:05 实现落地（待办先行、唯一游标走查、失败即登记定时器、基线写后内部 flush）
- 03:02:19 绿态首跑 16/4：开始定位 fixture 与行为差异
- 03:02:37 定位 场景① 与 单画师缺口 用例的输入差异
- 03:03:08 修正两处：场景①按 :692① 待办先行、verify-retry 夹具补生产补取契约
- 03:03:25 19/1：核证失败恢复路径余一处断言
- 03:03:43 定时器回调整合为同一 flushForArtist（重放后同一游标走查）
- 03:03:48 目标三文件 20/20 绿
- 03:04:12 consumeRound 入口先查范围/判重，去除已消费轮的重复 GET
- 03:04:21 绿态探针：D-no-next 两模式交付、S02 第5轮交付且水位不越、S03 两模式 timer 5000 并自动交付
- 03:04:34 代码复核：清理 consumeRound 陈旧注释、重试槽按 roundId 升序
- 03:04:54 全量 node --test 开始
- 03:05:34 全量首跑有回归，提取失败清单
- 03:05:51 读 689/688/1068/1041-apply-result 失败用例
- 03:05:58 定位 689/688/1068 用例文件
- 03:06:02 修正检索命令
- 03:06:08 读 689/688/1068 夹具 开始
- 03:06:17 688/689 失败根因＝夹具 fetchSince 恒空，依赖 consumeRound 直推游标
- 03:06:28 核 A/B 探针是否含尾轮事件（决定 B 是否允许顺序变化）
- 03:06:40 读 B 探针 62..90
- 03:07:15 更新 5 个 fixture/顺序断言（生产补取契约 + :692① 待办先行）
- 03:07:26 全量 node --test 第二轮 开始
- 03:08:06 全量第二轮仅剩 688-session-scope 一条
- 03:08:18 修 688 对照用例夹具，全量 node --test 第三轮
- 03:09:07 全量 node --test 绿：1247/1246/0/1
- 03:09:15 A/B/C 读取完成；O-1 no-cursor externalEqual=false，开始定位
- 03:09:36 O-1 复跑 3 次判断是否时序抖动
- 03:09:43 对比 main.js 两版 syncSelection 表达式
- 03:10:08 临时插桩 O-1 no-cursor 读序列（不改原探针）
- 03:10:19 插桩行尾不匹配，改用正则
- 03:10:36 O-1 稳态复跑：等待一次 setImmediate 后两版 since 相同、externalEqualAll=true（原探针捕获到内部 flush 未落盘的瞬间）
- 03:11:37 建删除自检 load hook（仅移除本单三处新增）
- 03:11:45 删除自检：三条反例全部复现（D-no-next got=[]、S02 cursor=6 且丢 5、S03 timers=[]）
- 03:12:02 四校验器 PASS；size 仅 2 个登记 JSON 数据文件超限（钩子扩展名外）
- 03:12:07 最终探针绿；CODE_COUNT=0；session 15204 B
- 03:12:33 收集落点行号与用例行号
- 03:13:11 写报告主体

---

## 1. 结论

三条反例已消失，四条判据全部用 r12 同一探针、同一输入验证：

| 判据 | 结果 |
|---|---|
| D-01 基线写入后无后续信号，待办仍交付 | `D-no-next sample0` → `got:[2,1] cursor:"2" unread:[]`；`sampleN` → `got:[1] cursor:"1"` |
| S-02 待办交付时水位停在旧值，后续列表补交更小序号 | `S02` → 待办 6 交付时游标仍 4（第二次读 `[1,4,20]`），随后交付 5，最终 `notices:[6,5] cursor:"6"` |
| S-03 首个核证失败/首个视图失败都登记同一重试定时器 | 两模式 `timers:[5000]`；放行定时器后 `notices:[1]` |
| A／B／C／O-1 与采样 0／采样 N 不退化 | A `PASS`；B 25 轮全交付、游标 25、无未读；C 两会话各一次；O-1 信号数不变，稳态读序相同（见 §6） |

## 2. 输入与探针

探针原文从 r12 报告附录逐字提取，未改写输入：

```powershell
$report = Get-Content -Encoding UTF8 -Raw artifacts/B05/review-m5/B05M5-build-second-r12.md
$m = [regex]::Match($report, "(?ms)\`$r12Edges = @'\r?\n(.*?)\r?\n'@")
Set-Content -Path artifacts/B05/m5/build/probe-r29-r12edges.mjs -Value $m.Groups[1].Value -Encoding utf8
Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --input-type=module -
```

提取文件 3590 B，与 r12 附录同一文本。三条探针路径：`D-no-next`（sample0/sampleN 两模式）、`S02`（第 5 轮）、`S03`（verify/view 两模式 `timers` + 交付）。

## 3. 改前红（与 r12 逐字一致）

```text
D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"0","unread":[1,2]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[1,2],"notices":[1,2],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,6,20],[1,6,20]],"got":[6],"notices":[6],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-next-control {"mode":"verify","timers":[],"reads":[[1,1,20],[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-next-control {"mode":"view","timers":[],"reads":[[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
EXIT=0
```

红态用例（先于实现写入）：

```text
✖ 684 D-01 基线写入后无后续信号：待办轮仍交付
✖ 1041 S-02 待办交付不推水位：在途空快照之后仍交付更小序号的轮
✖ 1041 S-03 首次核证失败即登记定时器，恢复后自动交付
✖ 1041 S-03 首次视图失败即登记定时器，恢复后自动交付
ℹ tests 20  pass 13  fail 7
```

（另有 3 条既有顺序断言在红态同时失败，属待办先行后的预期变化，见 §7。）

## 4. 改后绿（最终字节）

```text
D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20],[1,2,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[5000],"reads":[[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-next-control {"mode":"verify","timers":[5000],"reads":[[1,1,20],[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[5000],"reads":[[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S03-next-control {"mode":"view","timers":[5000],"reads":[[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
EXIT=0
```

读法：

- `D-no-next sample0`：基线写后没有任何后续信号，内部同一 flush 先交付待办 2，再按游标 0 取批次补交 1，游标 2。
- `D-no-next sampleN`：基线水位＝1，待办轮 1 的 seq 恰等于水位，仍交付（水位不作待办过滤器）。
- `S02`：第二次读仍是 `[1,4,20]`，证明待办 6 交付时游标停在 4；随后批次从 4 取到 [5,6]，5 新消费、6 命中判重账（不重复通知），游标经连续前缀推进到 6。
- `S03-first`：两模式都立即登记 `5000ms` 定时器、不通知；`S03-idle` 放行定时器后自动交付。

## 5. 代码落点

`src/web/waterfall/similarity-session.js`（15204 B，唯一产品改动文件）：

- `:68-75` `advanceCursor(artistId, c, orderedUnread, resolvedRoundIds)`：唯一游标推进函数，按升序列表位置走连续已解决前缀，遇未解决项即停。
- `:147-184` `consumeRound`：只做核证⇒范围⇒视图⇒通知/出重试槽，**不再写游标**；入口先查范围与本会话 `consumedRounds`。
- `:165`、`:175`：核证失败、视图失败都 `scheduleHead`（首个失败立即登记）。
- `:128-141` `scheduleRetry`：每画师唯一 timer；零订阅者暂停；回调只作同一 `flushForArtist` 的唤醒。
- `:196-210` `drainPending`：返回 `failed/aborted` 供调用方停止后续批次。
- `:213-248` `flushForArtist`：重试槽队首 → 待办清空 → 升序批次；批次末尾 `:243` 调 `advanceCursor`。
- `:270-282` `handleSelectionChanged`：基线写入后触发同一 `flush()`（`:280`），不依赖外部再补调用。

## 6. 删除自检（只移除本单三处新增）

`artifacts/B05/m5/build/hook-delete-r29.mjs` 在加载时只删除：① 基线写入后的内部 flush；② 待办消费的直接游标写入恢复；③ `consumeRound` 两处 `scheduleHead`。其余字节不变。用同一探针运行：

```text
D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"0","unread":[1,2]}
D-no-next {"mode":"sampleN","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,6,20],[1,6,20]],"got":[6],"notices":[6],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[],"got":[1],"notices":[],"cursor":"1"}
S03-idle {"mode":"verify","timers":[],"got":[1],"notices":[],"cursor":"1"}
S03-first {"mode":"view","timers":[],"got":[1],"notices":[],"cursor":"1"}
S03-idle {"mode":"view","timers":[],"got":[1],"notices":[],"cursor":"1"}
```

结论：三条各自复现——D-01 两模式 `got:[]`；S02 游标直推 6、第 5 轮丢失；S03 两模式 `timers:[]`、恢复后不交付。

## 7. 用例

新增（文件名保持 seq 前缀；D-01 走 `createStreamHandlers` ＋ `main.js` 的 `syncSelection` 原文，S-02／S-03 走 `node:sqlite :memory:` ＋ `migrate` ＋ `createSimilarityRepository` 的真数据层，与 r12 探针同装配）：

| 用例 | 位置 | 覆盖 |
|---|---|---|
| `684 D-01 基线写入后无后续信号：待办轮仍交付` | `tests/integration/waterfall/684-cold-start-baseline.test.js:258` | 判据 1 |
| `1041 S-02 待办交付不推水位：在途空快照之后仍交付更小序号的轮` | `tests/unit/waterfall/1041-cursor-prefix.test.js:348` | 判据 2 |
| `1041 S-03 首次核证失败即登记定时器，恢复后自动交付` | `tests/unit/waterfall/1041-verify-retry.test.js:126` | 判据 3 |
| `1041 S-03 首次视图失败即登记定时器，恢复后自动交付` | `tests/unit/waterfall/1041-verify-retry.test.js:162` | 判据 3 |

既有用例的必要同步（不是放宽断言，是把输入改回生产语义或按 `m5-plan.md:692` ① 的待办先行调整通知顺序）：

- `684-cold-start-baseline:250`：`[1,2]` → `[2,1]`（事件轮 2 是待办，先于批次交付；两轮仍各一次、游标 2、应用 2 次）。
- `1041-cursor-prefix:273`：`[11,12]` → `[12,11]`；`:327`：`[[2,21],[1,11],[1,12]]` → `[[2,21],[1,12],[1,11]]`。
- `1041-cursor-prefix:296`：场景 ① 的晚轮 12 已作为待办到达，按 ① 先交付；早轮 11 失败仍使批次停止、游标仍 0。原文 ② 的「后轮不处理」约束的是批次走查，不是丢弃已到达的待办。
- `684-batch-continuation:38/46/53`：尾轮事件先交付，批次随后补交 1—24；交付集合、游标、续批读取次数不变。
- 夹具 `fetchSince` 改为与 `repository.listCompletedRoundsAfter` 同契约（`after==null` 取基线段、否则返回 `completedSeq > after` 的升序行）的文件：`1041-apply-result`、`similarity-session`、`689-http-sse-contract`、`1068-selection-wiring`、`688-session-scope`、`1041-verify-retry`。原因：旧夹具恒返空，依赖 `consumeRound` 直推游标；该直推正是 S-02。生产读面会返回已完成轮，夹具必须同契约。

## 8. 判据逐条

1. **无后续信号仍交付**：`684 D-01 基线写入后无后续信号` 用生产装配顺序（start → mount flush → open → 首个面板基线暂缓 → 两轮完成 → 只送第 2 轮事件 → 放行基线），此后不调用任何入口；`notified [2,1]`、`cursor 2`、`applied 2`。
2. **待办不推水位**：`S02` 探针第二次读仍为 `[1,4,20]`；`1041 S-02` 用例断言第 5 轮（105）被核证交付一次、最终游标 6。实现上 `consumeRound` 无游标写，唯一写点在 `advanceCursor`。
3. **首个失败即登记同一 timer**：两模式 `timers:[5000]`，放行后自动交付；核证与视图失败共用 `pendingRefresh` + `refreshRetryTimers` + `scheduleHead`。
4. **不退化**：A `PASS`（`fetchRound:[1] applies:2 notice:[] cursor:"0"`）；B 25 轮全交付、`since` 两批、游标 25、无未读；C 串行/并发均 `notice:[[1],[1]] cursor:"1" writes:1`；O-1 信号数 `cold[1,1] no-cursor[1,1] known-real[0,0] empty[2,1]` 与 r12 相同。O-1 原探针的 `externalEqualAll` 会捕获「基线写入后内部 flush 尚未落盘」的瞬间（before 3 读、after 2 读）；等待一次 `setImmediate` 后两版均为 `[[1,null],[1,1],[1,1]]`、`externalEqualAll=true`。这是快照时序，不是外部行为差异。

## 9. 五条最高要求表态

1. **功能完整**：D-01／S-02／S-03 各有红→绿可运行证据（§3/§4/§7），seq 684/1041 覆盖未丢；新增 4 条用例，全量 `node --test` 1246 pass / 0 fail / 1 skip。
2. **模块化**：改动只在单文件既有职责内；无新 `extends`；无新增模块级可变状态（`pendingCompletions`/`consumedRounds`/`pendingRefresh`/`refreshRetryTimers` 均为工厂实例内，保持原状）；对外公开面未变（`flush`/`handleWaterfallEvent`/`start`/`stop`/`subscribeApplied`）。单文件 15204 B < 20000；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：游标推进收敛为唯一 `advanceCursor`；待办不再直接赋值；没有第二张判重表、第二个定时器、第二个水位。通知/应用/判重仍走唯一 `consumeRound`。
4. **禁止给不存在的东西加判定**：`scheduleHead` 只服务真实失败元素；零订阅者分支是既有 R2-B06 语义；`drainPending` 的返回值只用于调用方停止，不新增公开面；删除自检证明去掉新增后三条反例复现，说明新增都承重。
5. **修改空间**：同一事实只有一处表示——水位一个键、写点 `writeSimilarityCursor`；判重一份 `consumedRounds`；重试一张 `pendingRefresh` + 每画师一个 timer；顺序规则只在 `flushForArtist` 一处。用例夹具与生产读面同契约，后续改读面不会再被恒空夹具掩盖。

## 10. 自问自答

- **删掉本单新加的东西，三条反例是否各自复现？** 是，见 §6：D-01 两模式 `got:[]`；S02 `cursor:"6"` 且 5 丢失；S03 两模式 `timers:[]`。
- **是否让同一事实出现两处表示？** 否。游标仍只有 `similarity_cursor_<artistId>` 一个键，推进只有 `advanceCursor`；基线写是同一键的初始化（原文 ①），不是第二个水位。判重仍只有 `consumedRounds`；重试仍只有 `pendingRefresh` 与每画师一个 `refreshRetryTimers`。
- **待办与升序批次各自在什么条件下推进水位？**
  - 待办：**不推进**。它只调 `consumeRound`，由下一次批次走查决定（`similarity-session.js:147-184` 无游标写；原文 `m5-plan.md:692` ③「待办分支与实时 roundId 分支不直接赋值游标」）。
  - 升序批次：仅当该轮出现在 `completedSeq > c` 的升序列表里、且本轮走查结果为 `consumed` 或 `skipped`（已解决），才按列表位置连续推进；遇到第一个未解决项立即停止（`similarity-session.js:68-75`、`:243`；原文 `m5-plan.md:692` ③、`:928` 拒绝「用游标 `>=` 过滤待办」）。
- **五条最高要求逐条表态**：见 §9。

## 11. Gate

```text
node --test                     tests 1247 / pass 1246 / fail 0 / skipped 1
verify-batch-plan.mjs           PASS V1–V7
verify-schedule.mjs             PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-batch-table.mjs B05      PASS BATCH-TABLE B05
verify-readers.mjs              PASS ZERO-READER keys=1097
CODE_COUNT (钩子扩展名)          0
similarity-session.js           15204 B
```

未跑：Playwright e2e（本单可写范围注明「不跑构建」，`test:e2e` 依赖构建产物）；688/1068 的页面级行为由 `node --test` 中的会话/装配集成用例覆盖。

## 12. 观察（不阻断）

- B 探针的通知顺序由 `1—25` 变为 `25,1—24`：这是 `m5-plan.md:692` ① 待办先行的直接结果，交付集合、游标 25、无未读均不变。若二审要求保持升序通知，需要改动的是方案 ① 的顺序，而不是本实现。
- O-1 原探针在 `no-cursor` 模式下对「基线写入后的内部 flush」取样时点敏感；稳态一致已复跑证明（§8.4）。

## 13. 追加时间线（报告主体落盘后）

- 03:13:38 报告主体落盘（临时插桩文件保留在 build/，不影响交付）
- 03:14:52 S-02/S-03 用例改为真 SQLite 生产数据层输入
- 03:14:58 真 SQLite 用例 12/12；全量 node --test 第四轮
- 03:15:41 全量第四轮绿：1247/1246/0/1
- 03:16:03 报告行号同步；复跑删除自检与体积
