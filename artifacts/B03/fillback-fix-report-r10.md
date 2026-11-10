# B03 账目回填 r10 整改报告（针对一审 r9 FAIL / 4 阻断）

执行：workbuddy-cn1 执行席（r10 轮，续办——上一轮施工中途被宿主终止，无报告，本轮先对账再补齐）。
判据 = 项目最高要求五项（派单原文照抄），表态见 §7。

## §0 开工对账（上一轮已改 / 本轮补齐）

开工实算（2026-11-09T09:28:39+0800，`sha256sum`）：

| 文件 | r10 中断后实算 | 一审 r9 候选值 | 状态 |
|---|---|---|---|
| `artifacts/B03/fill.json` | `16ebe6f4d4a1…` | `6102b0dbd3c1…` | 已被上一轮改动（r10_apply.mjs 生效） |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `4b072ea2c16c…` | `8ad2593dce49…` | 已被上一轮改动（撤 2 勾） |
| `artifacts/B03/fillback-196-classification.csv` | `d1725a8b2725…` | `ba8a8b7a4f4c…` | 已被上一轮改动（新列结构，但有缺陷，见 §3） |
| `artifacts/B03/rule-table.md` | `7e23cefc7247…`（mtime 08:02） | `7e23cefc7247…` | **未重生成**（r9 态，本轮补） |
| `artifacts/B03/fillback-fix-report-r10.md` | 无 | — | 本轮产出 |

主控交接写 fill 统计「已实现 43 / 待依赖 20 / 未实现 133」，实测为 **41/21/134**——交接值是上一轮 r10_apply.mjs 运行前（即 r9 末）的快照；r10_apply 已把 seq 10→待依赖、seq 169→未实现，41/21/134 与两个改判动作精确吻合。对账逐条：

| 阻断 | 上一轮已做 | 本轮动作 |
|---|---|---|
| 1（seq 10 改判+登记矛盾+r9 报告:35） | status/depends/loc/ev/CSV 撤勾已落 | 核验口径正确；**r9 报告 :35 载体登记行本轮更正**（§1） |
| 2（seq 169 改判+穷尽） | status/登记已落 | 补做**已实现全量穷尽扫描**（§2） |
| 3（B9 方法） | 归类表换了列结构但有 3 类缺陷：carrier_expect 与行内容错位、comment 行引用残留 43 处、部分行 dep 列不规范 | **重写归类表**（生成器+自检脚本重做）、fill loc/ev 89 处修正、537/556/577 改乙、146/147 ev 改写核验（§3） |
| 4（O4 不可复算） | 未做 | 补做关键词扫描脚本化产出 `fillback-keyword-scan.txt`（§4） |
| 收尾（rule-table 重生成/验证/报告） | 未做 | 本轮全部补齐（§6） |

## §1 阻断 1：seq 10（G-CAND-14）

**原文条款**（义务②）：「维持旧版单次输入一位画师的主页/作品URL或编号，经核验后识别、人工处理歧义并入库的既有能力」。
**修法**：按判定分支 D，(甲) 载体不在册 → 不得 `已实现`。改后实际值：

- `status="待依赖"`、`depends=["B02"]`（无 B03，批次号在 BATCH_PLAN.json assignments 集合内）。
- `loc`：已交付半边（编号/UID 单次输入→核验→人工歧义→入库，`identity/routes.js:24`/`:45` ← `binding.js:169`/`:84`）+ 义务①缺席证明（grep 命令 + 0 命中 + 双入口枚举）+ 待依赖 @B02 半边说明。
- `ev`：三列登记改为 **「源 seq 10｜目标 seq 144（G-CAND-151，归属批 B03）｜最终验收证据所在批 B02」**，与 `ledger/BATCH_PLAN.csv`（3/144 归属 B03）一致；不再写「目标 3/144｜B02」。
- CSV `G-CAND-14` 已撤勾（实测 `已实现/已验收` 计数不含该行）；归类表同步 `待依赖`。
- `fillback-fix-report-r9.md:35` 载体登记行已按同一口径更正，并标注「r10 更正 per 一审 r9 阻断 1」（主控派单明确授权的单点更正；该报告其余内容未动）。
- 可复跑：`node -e "console.log(JSON.parse(require('fs').readFileSync('artifacts/B03/fill.json')).rows['10'].status, JSON.parse(require('fs').readFileSync('artifacts/B03/fill.json')).rows['10'].depends)"` → `待依赖 ["B02"]`。

## §2 阻断 2：seq 169（G-CAND-177）改判 + 已实现全量穷尽扫描

**原文条款**：「24小时门控仅在人工"正常/可用"成功持久化后生效…重启后仍能基于已保存时间与系统时间计算滚动24小时是否结束」。
**修法**：`autoCheckPaused`（`human-actions.js:94`）→ `withinCooldown`（`probe-plan.js:103`）唯一调用点 `probe-runner.js:68`，而 runner 在 `account-health/routes.js:12` 构造后 `:23` 仅解构 `{repo, clock, publish}` 丢弃——(乙) 生产调用方 0 → `未实现`。同族 167/168/171 同口径（均未实现）。
**改后实际值**：`status="未实现"`、无 `depends`；loc 写规格符号在册 + 0 调用方证据；ev 按 §6 三列登记「源 seq 169｜目标 seq 614（GM-048）/616（GM-058）｜B04」。CSV `G-CAND-177` 已撤勾。可复跑同 §1（status → `未实现`）。

**已实现全量穷尽扫描**（本轮补做，口径=归类表机读断言，196 行全量，不只报总数）：
- 断言器：`D:\tmp\r10_check.mjs`（仓外脚本，输出全文见 §6）。对每条 `已实现` 行断言：carrier 中每个 `文件:行` 存在、行号在范围内、**该行不是注释/空行**、行内容包含逐行配对的 `carrier_expect` 字面子串。
- 结论：41 条已实现 = chain 35（生产链逐跳断言）+ absence 5（grep 缺席证明：10 的义务①、45、63、11/56/67）+ symbol 1（12 的保留载体 DDL 行）；**0 条「(乙) 无生产链却判已实现」**（上一轮 r9 的 169 是唯一一例，本轮已改判）。断言 PASS 196 / FAIL 0。

## §3 阻断 3：B9 方法落实成机器可查

1. **fill loc/ev 修正 89 处**（两轮脚本 `D:\tmp\r10_fix_fill.mjs` 82 处 + 补丁 7 处，逐处打印改动清单）：
   - 裸域名消歧 31 行：`routes.js:`→`<域>/routes.js:`（identity 9 行、library 11 行、account-health 13 行，按 seq 域归属映射）、`main.js:`→`src/server/main.js:`；
   - 短路径补全 3 处（`platform/profile.js`→`src/server/platform/profile.js`、`library/routes.js:38`、`account-health/routes.js:12`）；
   - **注释行/空行引用 → 真实符号行 55 处**（覆盖一审点名全部位置：`probe-verdict.js:24/9/16/13/30/34`→`:8 classifyObservation`、`probe-runner.js:20/37`→`:17 createProbeRunner`、`human-actions.js:50/91`→`:54 applyProbeResult`/`:94 autoCheckPaused`、`platform/profile.js:1`→`:22 parseHomepageUrl`、`SourceButtons.vue:75` 空行 3 处（174/175 loc 与 145 ev）→`:100` 过滤行；另含 names/binding/renamer/naming/presence/scanner/repository 各域注释行头注）。修正后复扫（`D:\tmp\r10_scan_refs.mjs`）：fill 层 `文件:行` 引用 0 注释行、0 空行、0 越界。
2. **归类表重写**（`D:\tmp\r10_class2.mjs`，仓外）：列固定 `seq,id,obligation_type,status_now,quote,quote_sha256,carrier_kind,carrier,carrier_expect,depends_or_target`。
   - `quote`：从 `rows[].rule`（rules.jsonl 逐字原文）切完整句（`。`/`；`/换行边界，≥8 字），优先取含判定词的句子、否则首句；**生成器断言 quote 必须是原文子串**（problems=0，无句中截断）。
   - `quote_sha256`：该句 UTF-8 SHA256，供机读比对。
   - `obligation_type`：继承旧表 + 9 词硬校验——含甲必须原文命中 9 词之一，否则自动降乙。本轮降级 0（537/556/577 上一轮中断前已改乙，本轮校验确认：三行原文均无 9 词命中、类型均为乙）。终态：**甲 12 / 甲+乙 6 / 乙 178**（196）。
   - `carrier_kind`：chain 56 / absence 5 / symbol 1 / none 134。`carrier_expect` 由真实行内容机械提取字面子串（`export function X`、`X(`、`<Component` 等），与 carrier 中 `文件:行` 引用**逐行 1:1 配对**断言。
   - `depends_or_target`：待依赖 21 行全部生成规范 `depends=[…]`（不含 B03）+ 三条件；未实现的跨批引用行保留三列登记。
   - **自检**：`D:\tmp\r10_check.mjs` → `PASS 196 / FAIL 0` → 末行 **`PASS CLASSIFICATION 196`**（脚本不入 artifacts/）。
3. **146/147 ev 改写核验**：两行 ev 均已为 (乙) 生产链表述（`routes.js:39 commitAction → human-actions.js:40 → :16 initialPlan → probe-plan.js:18 stageIntervalMs`），旧注记豁免句（「按原文不做调度器即满足」）已删，正则复验通过。
4. **尾句模板化**：quote 逐行来自各自原文（互不相同）；judge_basis 由 quote+carrier+登记三段构成，carrier 取自各行 loc（内容各异）。5 种模板句不复存在。

## §4 阻断 4：O4 关键词可复算

- 脚本：`D:\tmp\r10_kw.mjs`（仓外）；输出文件：`artifacts/B03/fillback-keyword-scan.txt`（UTF-8，含生成命令、计算时刻、**扫描范围声明：`artifacts/B03/_r6_exhaust.json` 的 `rows[].rule` 字段——B03 归属 196 行的规则原文，`rows[].rule` 逐字来自 `ledger/rules.jsonl`**）。
- 关键词 **21 个**（9 个判定分支 D 甲类判定词 + 12 个同类穷尽筛查词），逐词命中数（节选，全文在输出文件）：不新增 21 / 不增加 7 / 不移动 0 / 不猜测 2 / 不改写 2 / 不得 82 / 维持 9 / 保留 83 / 继续有效 12 / 禁止 22 / 不修改 11 / 不允许 11…（其余见文件）。
- 输出文件附 196 行 rule 字段拼接 SHA256 供一审同源复核。r9 报告中不可复算的 16 个数字**全部废弃**，以本文件为准。

## §5 同类穷尽筛查（命令 + 计数）

命令与逐词命中数见 `artifacts/B03/fillback-keyword-scan.txt`（§4）。判定落地：原文命中 9 判定词的 129 行中，甲/甲+乙 终态 18 行（甲 12：11/12/45/56/63/67/161/170/538/547/573/584；甲+乙 6：10/26/129/555/587/1013），逐行命中词在归类表 quote+9 词校验中可回查；其余命中行因义务主体为正向行为（乙）或已按 (乙) 无生产链判未实现，不因出现否定短句而改判——与判据 D 的「每一项义务满足 (甲) 或 (乙)」逐行对应。

## §6 改动清单、统计与自验

**改动文件**（本单授权范围，全部为账目层）：

| 文件 | 改动 | SHA256（全文） |
|---|---|---|
| `artifacts/B03/fill.json` | seq 10/169 状态、89 处 loc/ev 修正、notes 计数补记 | `7209c09a040a2a5da38aad3786e9bb36d5bf5ffcebfc61f938a18057b6a3e558` |
| `artifacts/B03/fillback-196-classification.csv` | 全量重写（196 行新列结构） | `f0d43250712bf98770d54d1a03f37c15d494fb50f542a94ccfa0e1d160cc9c6f` |
| `artifacts/B03/rule-table.md` | 重生成（mtime 2026-11-09 09:48:09） | `9e36fc2915e8cf9a95da16a8db63d0fd435d8a8dc6ec33fe387373c03b5787c8` |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 撤勾 G-CAND-14/177（上一轮已完成，本轮核验） | `4b072ea2c16cd917f12af0fa73bafc42c141ee25660c3fd14e1ca9d7f08f1f1e` |
| `artifacts/B03/fillback-fix-report-r9.md` | 仅 :35 载体登记行更正（主控授权） | `0f5d4f469185e18e4ecab95be57337cc53776eb416a5eace68e3e2fe946596a3` |
| `artifacts/B03/fillback-keyword-scan.txt` | 新建（阻断 4 输出） | `a490e9aa9ee4e9b51c4d69c8fd2883401e7996ef03f9a3cb0be5b473f8a76bf1` |

**统计（四者同值，核对命令在 §6.1）**：fill.json `已实现 41 / 待依赖 21 / 未实现 134 / 不涉及 0`（=196）＝ rule-table.md 统计行 ＝ 归类表 status_now 逐行 0 不一致；CSV 勾选 26 = 24 个 fill 已实现 G-CAND 行 + 2 个后发裁决行（REQ-D019-2/3，后发通道账目，不在 fill 196 行内，S6 守卫 PASS 佐证）。

**自验末行**（实跑）：

```
node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → 统计：待依赖 21 / 已实现 41 / 未实现 134 … PASS BATCH-TABLE B03
node tools/verify-readers.mjs      → FAIL ZERO-READER hits=1（见 §8-1，并行会话在途域）
node --test …                      → ℹ tests 396 / pass 394 / fail 2（见 §8-1）
归类表自检（D:\tmp\r10_check.mjs）  → PASS CLASSIFICATION 196
```

**§6.1 一致性核对命令**（可复跑）：fill 分布 `node -e "const f=require('./artifacts/B03/fill.json');const d={};for(const r of Object.values(f.rows))d[r.status]=(d[r.status]??0)+1;console.log(JSON.stringify(d))"`；rule-table 统计行 `grep 统计 artifacts/B03/rule-table.md`；归类表逐行对 fill `D:\tmp\r10_check.mjs`（status_now 与 fill.rows[seq].status 不一致计数 0）。

## §8 未决与移交

1. **verify-readers FAIL ZERO-READER hits=1 与 node --test 2 例失败均非本单引入**：hits 键为 `createLibraryRepository.listFiles`（TEST_ONLY，`library/repository.js:90`）与 `createAccountLogin.verifyStored`（`platform/accounts/login.js` 域）；2 例失败为 `tests/integration/server/db.test.js` m0 迁移用例与「platform 基础层无 import」架构守卫。三者全部位于并行会话（M4/library）的**未提交**改动域（`git status` 中 src/tests 15+ 文件在途修改，HEAD=`dacec4e`）；本单零 src/tests 改动，r9 轮同命令 368/368 全绿可证基线。
2. 归类表 `quote` 取句策略（关键句优先、首句兜底、子串断言）已在生成器固定，如一审要求换策略（如强制全条原文）另案。

## §7 五项表态

1. **功能完整**：seq 10/169 改判消除两处夸大；196 行归类全覆盖、quote 全部原文子串、CSV 勾选与 fill 严格对应（24 G-CAND 全勾、0 虚勾）；`verify-batch-table`/`verify-schedule`/归类自检全 PASS，未丢覆盖。
2. **模块化**：本轮零代码改动；所有依赖指向均单向（待依赖行 depends 只含他批、跨批引用按 §6 三列、归属批与证据批分离表述）。
3. **禁止补丁套补丁**：归类表重写是**重建同一产物**（同一路径同一职责），不是旁路；fill 修正用统一映射规则（域前缀/符号行）一次清完，未引入覆写层；r9 报告 :35 为主控授权的单点更正并留标注。
4. **禁止给不存在的东西加判定**：169/10 的改判正是删掉「不存在的行为」的已实现判定；carrier_expect 全部来自真实行内容机械提取，无虚指；未实现行 carrier_kind=none 不做链断言。
5. **必须留下良好的修改空间**：状态唯一权威在 fill.json，rule-table/归类表/CSV 均可由其+固定命令派生复算；89 处 loc 修正按统一规则可回放；同一事实（生产链/缺席证明）在 fill 与归类表间同值。
