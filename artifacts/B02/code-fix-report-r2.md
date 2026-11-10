# B02 一审整改报告 r2（文档级）

- 时点：2026-11-09。整改对象：`artifacts/B02/code-first-review-r2.md` §8 唯一阻断（`plan-errata-r1.md` 第 2、6 项及 `code-fix-report-r1.md` §1.4 同句摘要 import 实测事实错误）。
- 判据＝项目最高要求五项（原文照抄见派单/整改单头部）；本报告 §4 逐条表态。

## §0 开工核验

- git 状态：本轮开工前工作区仅含 B02 账目文档既有改动（r1 遗留，未提交属主控收口节奏），`src/`、`tests/`、`ledger/`、`artifacts/B03/`、`artifacts/acceptance/` 均无本轮触碰。
- 冻结件核验：`artifacts/B02/construction-plan.md` 未编辑（本轮只改 `plan-errata-r1.md`、`code-fix-report-r1.md`、`fill.json`、`rule-table.md`（重生成））。
- 一审口径采信并独立复跑成立：见 §1 证据命令与实测输出。

## §1 两项事实更正（原表述｜更正后｜证据命令与实测输出）

### 1.1 failure.js（plan-errata-r1.md #2；code-fix-report-r1.md §1.4 同句）

- **原表述**：「failure.js **0 生产 import**。priority 与 availability 均不 import failure……判定谓词当前仅测试消费」。
- **更正后**：failure.js 有 **6 个生产 import 方**。符号级分层：`outcomeFromResponse` 有生产消费方（4 个适配器＋network-health）；`isConfirmedDeletion` / `classifyOutcome` 的唯一 import 方 `works/availability.js` 自身无调用链，`previewFallbackPermitted` 无生产调用方（仅测试消费）——分类谓词的生产触发面仍在承接批，595/598 缺口结论不变。
- **证据命令与实测输出**（2026-11-09）：

```
grep -rn "from '\.\./failure\.js'\|from '\./failure\.js'" src/server --include=*.js
→ src/server/platform/adapters/danbooru.js:6:import { outcomeFromResponse } from '../failure.js';
→ src/server/platform/adapters/pixiv.js:12:import { outcomeFromResponse } from '../failure.js';
→ src/server/platform/adapters/registry.js:13:import { outcomeFromResponse } from '../failure.js';
→ src/server/platform/adapters/yandere.js:9:import { outcomeFromResponse } from '../failure.js';
→ src/server/platform/network-health.js:12:import { outcomeFromResponse } from './failure.js';
→ src/server/platform/works/availability.js:8:import { isConfirmedDeletion, classifyOutcome } from '../failure.js';
（6 行；previewFallbackPermitted 生产面 grep → 0 命中，仅 failure.js:58 定义与单元测试）
```

- 错因：r1 用 `grep -rln "platform/failure"` 按路径段匹配，漏掉同级相对路径 `../failure.js` / `./failure.js` 的 import 行。

### 1.2 network-health.js（plan-errata-r1.md #6）

- **原表述**：「network-health.js **0 生产 import**……（port-pool.run 的换口判定用内部 `isLineFault` 谓词，不 import 本模块）」。
- **更正后**：network-health.js 有 **1 个生产 import 方**：`port-pool.js:30` `import { isLineFault } from './network-health.js'`（消费点 port-pool.js:232/:280 换口判定）。1094 的「健康判定/故障分类」两件分类链成立；「线路验证与切换」「失败安全回退」两件无生产调用链——S06 缺口结论收窄但不变。
- **证据命令与实测输出**（2026-11-09）：

```
grep -rn "from '\./network-health\.js'\|from '\.\./network-health\.js'" src/server --include=*.js
→ src/server/platform/port-pool.js:30:import { isLineFault } from './network-health.js';
（1 行；isLineFault 消费点 port-pool.js:232、:280）
```

- r1 原句「port-pool 用内部谓词不 import 本模块」为反事实结论，已作废。

### 1.3 同步更正（r2 时点复测主动闭合，r1 未点名）

- `plan-errata-r1.md` #1 行内「adapters 与 refresh 均 import priority」句与同格「0 生产 import」自相矛盾，实测为假：`grep -rn "import [^;]*from '[^']*priority\.js'" src/server --include=*.js` → **0 命中**（仅 failure.js:8 注释、metadata.js:11 形参引用 priority 名）。已按实测更正该行（「0 生产 import」结论保留，矛盾分句删除）。
- `plan-errata-r1.md` 头部引言与第 1 项「实测基准」段中「六模块生产 import 均 0」同步改为四模块（priority/registry/availability/metadata）为 0 ＋ failure/network-health 符号级分述。

## §2 7 条部分缺链行三列登记（fill.json，状态不变）

按一审 §9.1 裁决「须补，随收口记账一次落」，7 行 ev 追加「r2 一审整改（2026-11-09）判定分支 D（乙）跨批引用三列」，`status` 均维持「未实现」：

| seq | 目标 seq（承接批） | 依赖点 |
|---|---|---|
| 65 | seq 6、4（B05） | 与 604/609 同一实现点；触发面 B04 正常抓取再次访问 |
| 603 | seq 71（B06） | G-CAND-77 正式下载按来源优先级与可用性判定；608 GM-296（确认删除才置失效）/ 595 GM-060（换源判定；GM-208 为本条 603）对象分工 |
| 608 | seq 71（B06） | 「只有P经可靠确认永久下架/删除，才可按现行较低有效来源继续」→ confirmSourceDeletion 生产触发 |
| 1036 | seq 514、515、516、84、534（B10） | 设置→来源优先级解析入口＋实例登记启用门控 |
| 1090 | seq 514、515、516、84、534（B10） | 适配器启用默认态的设置入口与实例登记 |
| 1091 | seq 514、515、516（B10） | 三序列独立可配设置入口；标签维消费另见 seq 610/611（B02 同批，未实现；其最终验收证据所在批为 B05 的 seq 4/6） |
| 1094 | seq 71（B06） | 四件整合入下载重试（GM_F08）与任务恢复（GM_F12）链路；符号级分写：isLineFault 件有生产消费方 port-pool.js:30，验证切换/安全回退两件无链 |

计数闭合（可复算）：

```bash
node -e "const f=require('./artifacts/B02/fill.json');const k=Object.keys(f.rows);
const N=k.filter(x=>/一审整改（2026-11-09）判定分支 D（乙）/.test(f.rows[x].ev||'')).length;
const MV=k.filter(x=>((f.rows[x].loc||'')+(f.rows[x].ev||'')).includes('B05-03')).length;
const NI=k.filter(x=>f.rows[x].status==='不涉及').length;
console.log(N,MV,NI,75-N-MV-NI);"
# → 16 14 5 40
```

- **口径演进**：r1 报告 §10 实数（N=9＋M=47＋14＋5）在 r2 补登记后演进为 **N=16（未实现＋三列登记，r1 的 9＋r2 的 7）＋M=40（已实现且无登记）＋移交 14＋不涉及 5＝75**。`construction-report.md` §10 不在本轮授权改动清单内，其 r1 口径以本件演进数为准接续。
- `rule-table.md` 已重生成（75 条，r2 标记 7 处）。

## §3 未改动声明

- 产品代码（`src/`）：零改动。
- 测试（`tests/`）：零改动——按一审「本轮只改文档与 fill 三列，不要求重跑全量测试」，未触发三连全量补跑条件。
- 冻结件（`artifacts/B02/construction-plan.md` 及三卷候选）：未编辑。
- `artifacts/B03/fill.json`、`artifacts/acceptance/`、`ledger/`：未触碰。

## §4 五项表态（逐条自证第 2—5 项）

1. **功能完整**：不涉及产品功能面——本轮为账目/文档层事实更正与缺口登记，75 行覆盖不变、全部可判定；16 条三列登记使缺口承接路径完整可回查。
2. **模块化**：不涉依赖关系改动；三列登记的承接批划分以消费规则原文实测定位，维持依赖单向。
3. **禁止补丁套补丁**：更正是改正错误陈述本身（符号级口径），不是用新段落覆盖旧结论；`isLineFault` 件链成立与 S06 缺口收窄同句如实陈述，不造第二套口径。
4. **禁止给不存在的东西加判定、校验**：未新增任何代码判定；更正方向恰是删除反事实断言（「port-pool 不 import 本模块」）。
5. **必须留下良好的修改空间**：r2 标记与 r1 标记同源同格式可 grep 计数；口径演进在 §2 显式登记，后续批接链按登记即可定位。

## §5 未决

1. 本轮仍属内容层变更（fill.json 三列＋两份文档更正），按流程**回一审重审**（同一任务同一一审会话续办）。
2. `construction-report.md` §10 的 r1 分类数（9/47/14/5）未就地改写（不在授权清单），已按 §2 口径演进说明由 r2 接续；若一审要求就地更新，r3 补改。
3. fill.json 全表回填（40 条已实现的 loc/ev/status 回填）仍按方案 §9.3 流程随收口进行。
