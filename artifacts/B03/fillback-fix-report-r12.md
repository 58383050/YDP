# B03 账目回填 r12 整改报告(二审 r7 FAIL / 2 项阻断闭合)

日期:2026-11-09。范围:二审 r7 阻断 B-1(同类承载定位漏改)+ B-2(权威勾选表残留反向说明)+ 穷尽扫描 + 观察项 1。判定口径(判定分支 D、待依赖三条件、跨批三列)未重开。

## §0 开工核验

开工时四文件 SHA256(与派单候选逐一相符,核不上即停——已核上,未停):

```
8ba5d6019b1f0c97126ebc1810a2032a1bf6b4c991711703d3e3d246521d378f  fill.json
4b072ea2c16cd917f12af0fa73bafc42c141ee25660c3fd14e1ca9d7f08f1f1e  G_需求到新实现_验收矩阵.csv
96bc788c1e4a986a2cfa3e38d1ebfe9aaef35a6793a400b54f6eab3a759d338c  rule-table.md
39a0b75794c278b208995f02e1ea8699c28c6ac35b9a84c1b1da7c78d72bd866  fillback-196-classification.csv
```

开工三命令末行:`PASS BATCH-TABLE B03` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS V1–V7`。现状:fill rows=196,41/21/134;矩阵 557 行。

**行号口径声明**:以 LF 切分计数(与 rg -n / grep -n / sed -n 一致)。实测 `wc -l` 给 83/36/69(account-health/routes.js、App.vue、identity/routes.js)比派单少 1,原因是文件末行无换行符,不影响中段行号;本轮引用行号全部经 `sed -n`/`grep -n` 实测。

**与派单的两处偏差(实测为准,均已在改写中落实)**:
1. 派单 §2 B-2.1 说「第 146 行 = G-CAND-153」、B-2.2 说「第 147 行 = G-CAND-154」;实测矩阵第 146 行是 G-CAND-152、**第 147 行才是 G-CAND-153、第 148 行是 G-CAND-154**(行号与 G-CAND 编号错位 1)。按 G-CAND 编号定位执行。
2. fill seq 144 loc 旧文「main.js:55-56 登记移交 B12」实测不符(:55 `publish: publishLoginFact,`、:56 `dataDir: config.dataDir,`);「144(B12 已登记移交):读取面不再拼装主页 URL」注释在 **main.js:78**,其下装配承载为 **:79** `...createPanelRoutes(...)`。属同一重写单元内的实测修正(见 §1 B-1.1)。

## §1 B-1 逐项闭合

**B-1.1 fill.json seq 144 loc 整段重写**(status=待依赖、depends=["B02","B12"] 未动)

| 旧文(节选) | 新文(节选) | 依据(本轮实测) |
|---|---|---|
| `SourceButtons.vue:76，挂载 src/web/App.vue:9；处置端点 src/server/account-health/routes.js:24` | `标色 src/web/artist-panel/SourceButtons.vue:64 FAULT（:132 mainColor 返回、:139 故障底色）；右键 src/web/artist-panel/SourceButtons.vue:17 @contextmenu.prevent（openMenu :151 定义、菜单项 :46 正常/:47 停用）；提交 src/web/artist-panel/SourceButtons.vue:164 fetch /api/accounts/:id/action → 端点 src/server/account-health/routes.js:29（method :28、handler :30）→ commitAction 调用 src/server/account-health/routes.js:39 → 领域 src/server/account-health/human-actions.js:39；挂载 src/web/App.vue:10` | routes.js:24=`const now = () => (clock ? clock() : Date.now());`(时钟,证实阻断);:28 method / :29 path '/api/accounts/:id/action' / :30 handler / :39 `const result = commitAction(record, action, {`;human-actions.js:39 `export function commitAction(...)`;SourceButtons :64 `const FAULT = AB.fault.main;`、:132-133 mainColor 返回 FAULT、:139 dark 故障底色、:17 contextmenu、:46/:47 菜单按钮、:151 openMenu、:164 fetch;App.vue:9=AccountPanel(平台面)、:10=`<SourceButtons v-else ...>` |
| `main.js:55-56 登记移交 B12` | `读取面不拼装 URL（装配 src/server/main.js:79 createPanelRoutes，登记 :78 注释移交 B12）` | main.js:55/:56 为 publish/dataDir(证伪);:78 为登记注释(登记语义所在)、:79 为装配承载行(归类表自检拒绝注释行 ref,故 ref 取 :79 代码行) |

**B-1.2 归类表 seq 144 行(1-based 行 24)**:carrier 改为与上表 fill loc 同文;expect 由 `export default | <AccountPanel | Date.now( | publish` 改为 `AB.fault.main | openMenu | fetch( | /api/accounts/:id/action | commitAction(record | export function commitAction | <SourceButtons | createPanelRoutes`(8 refs 1:1 配对,`Date.now(` 不再作为处置入口证明;每个 expect 项经 r10_check 行内子串断言逐一通过)。同行的 `depends_or_target` 列未动(不在本轮授权,见 §7)。

**B-1.3 矩阵第 11 行(G-CAND-14 / seq 10)实现位置列**:`identity/routes.js:24/:45 ← binding.js:169/:84` → `identity/routes.js:31/:44-45 ← binding.js:169/:84`。依据:confirm 端点 :29 method / :30 path / :31 handler(实测,r11 已证);入库 `:44 handler: ({ body }) =>` + `:45 writeBinding(repo, {` ← binding.js:84(实测)。status 列(未设计/未实现/未验收)未动。

**B-1.4 矩阵第 145 行(G-CAND-151 / seq 144)实现位置列**:`（SourceButtons.vue:75 ← App.vue:9；routes.js:24）` → `（SourceButtons.vue:64/:132-133/:17/:46-47/:164 ← App.vue:10；routes.js:28-30 → human-actions.js:39）`。依据同 B-1.1;另实测 :75 为空行、:76 为 `export default {`(证实阻断)。

**B-1.5 同类穷尽**:扫描命令与命中清单见 §3;七端点区间/枚举按实测表更正:

```
:24 POST /api/artists/:id/selection      :29 POST /api/binding-candidates/:id/confirm
:34 POST /api/binding-candidates/:id/deny :42 POST /api/accounts
:54 PATCH /api/accounts/:id              :59 DELETE /api/accounts/:id
:64 GET  /api/identity/conflicts         （对象 :22 起、handler 至 :66，:67 起收尾）
```

- fill seq 45 loc:`identity/routes.js:24-56` → `:24-66`(结论不变:缺席可证)。
- fill seq 63 loc:`（:24/:29/:34/:42/:45/:53/:56）` → `（:24/:29/:34/:42/:54/:59/:64）`;seq 63 ev 末句 `routes.js:24-56` → `:24-66`(结论不变:主控已核 :22-66 七端点无风险提醒,本轮 grep "风险提醒|riskNotice" 语义不变未重跑判定)。
- 归类表 seq 45/63 行 carrier 同步同值修改(§5 交付物清单未列,但 B-1.5「一并改正」覆盖,且与 fill 同一事实必须同值);rule-table.md 派生重生成闭合。

## §2 B-2 逐项闭合

| 项 | 矩阵行(1-based) | 旧文(节选) | 新文(节选) | 判定 |
|---|---|---|---|---|
| B-2.1 | 147(G-CAND-153/seq 146,派单误写 146) | `…routes.js:39）+ 用例 3 例；调度器为原文显式排除（「不修改或启动任何原始源码」），按原文不做即满足` | `…routes.js:39）+ 用例 3 例；原文末句「不修改或启动任何原始源码」为写作状态注记，不豁免亦不阻断` | 改写。生产链(probe-plan.js:18 → initialPlan:40 → human-actions.js:16 → :39 commitAction → routes.js:39)该列已有且逐环实测,保留;仅去掉以末尾注记当豁免的句子。status 保持已实现/已验收 |
| B-2.2 | 148(G-CAND-154/seq 147,派单误写 147) | `（stageIntervalMs …:18 ← initialPlan:40 ← routes.js:39）+ 用例；调度器为原文显式排除（「只记录需求，不实施调度器」），按原文不做即满足` | `（stageIntervalMs …:18 ← initialPlan:40 ← decideAction human-actions.js:16 ← commitAction:39 ← routes.js:39）+ 用例；原文末句「只记录需求，不实施调度器」为写作状态注记，不豁免亦不阻断` | 改写。链按 fill seq 147 loc 补全 human-actions 中间环;豁免句改为「注记不豁免亦不阻断」(照 fill seq 147 ev 口径)。status 保持已实现/已验收 |
| §3.3 | 145 | 尾 `；fill.json 对应 seq status=未实现` | `；fill.json 对应 seq status=待依赖（r7 改判）` | 改写(fill 当前待依赖,残留反向) |
| §3.3 | 146(G-CAND-152/seq 145) | `回退勾选（status=未实现）`→`回退勾选（历史；r7 改判待依赖）`;尾句同上改 | | 改写(runProbe 调用方 0 等事实文字保留未删) |
| §3.3 | 167(G-CAND-174/seq 166) | 同 146 两处 | | 改写 |
| §3.3 | 173(G-CAND-180/seq 172) | 尾句同改 | | 改写 |
| §3.3 | 174(G-CAND-181/seq 173) | 尾句同改 | | 改写 |

**保留判定(否定型「不做即满足」是正确写法,不删)**:本轮扫描中「按原文不做即满足」仅 147/148 两行命中且均为正向行为行(错用),已改;矩阵其余行(fill=未实现)的「fill.json 对应 seq status=未实现」与 fill 一致,合法保留(见 §3)。fill.json 内甲型行(如 seq 63 ev)的「按原文不做即满足」属缺席可证正确用法,不在扫描范围、未动。

## §3 同类穷尽扫描与命中处理

**扫描 1(B-1.5,定位类)**:`grep -n -E "24-56|:42/:45/:53/:56|routes\.js:24" artifacts/B03/fill.json artifacts/B03/fillback-196-classification.csv artifacts/B03/rule-table.md artifacts/acceptance/G_需求到新实现_验收矩阵.csv`
命中 12 处 → 改写 11、派生闭合 1、保留 0:

| 命中 | 判定 |
|---|---|
| fill.json:48(seq 45 loc)区间 | 改 24-66 |
| fill.json:69(seq 63 loc)枚举 | 改七真实行号 |
| fill.json:71(seq 63 ev)区间 | 改 24-66 |
| fill.json:167(seq 144 loc)处置端点 :24 | B-1.1 整段重写 |
| 归类表行 7(seq 45)区间 | 改 24-66 |
| 归类表行 10(seq 63)枚举 | 改七真实行号 |
| 归类表行 24(seq 144) | B-1.2 改 |
| rule-table.md:17/20/34(派生自旧 fill) | 重生成闭合 |
| 矩阵行 11(`routes.js:24/:45`) | B-1.3 改 |
| 矩阵行 64(G-CAND-69)`routes.js:24-56` | 改 24-66 |
| 矩阵行 145 `routes.js:24` | B-1.4 改 |

改后复扫:`grep -o "routes\.js:24[-0-9]*"` 三文件仅剩 `routes.js:24-66`(4 处,合法区间引用,起点 :24 是路由数组首个端点);`24-56` 与旧枚举 `:42/:45/:53/:56` 全部 0 残留。**本轮没有出现「:24 确为 selection 端点本身」的合法保留项。**

**扫描 2(§3.3,句式类)**:对矩阵 556 数据行扫四句式(调度器为原文显式排除 / 只记录需求,不实施调度器 / fill.json 对应 seq status=未实现 / 按原文不做即满足),命中 11 行:

| 行 | G-CAND(seq) | fill 当前 | 命中句式 | 处理 |
|---|---|---|---|---|
| 145 | 151(144) | 待依赖 | ③ | 改写(§2) |
| 146 | 152(145) | 待依赖 | ③ | 改写(§2) |
| 147 | 153(146) | 已实现 | ①③ | 改写(B-2.1) |
| 148 | 154(147) | 已实现 | ①②③ | 改写(B-2.2) |
| 151 | 157 | 未实现 | ③ | **保留**——句式与 fill 当前一致 |
| 154 | 160 | 未实现 | ③ | **保留**(同上) |
| 159 | 165 | 未实现 | ③ | **保留**(同上) |
| 167 | 174(166) | 待依赖 | ③ | 改写(§2) |
| 173 | 180(172) | 待依赖 | ③ | 改写(§2) |
| 174 | 181(173) | 待依赖 | ③ | 改写(§2) |
| 185 | 192 | 未实现 | ③ | **保留**(同上) |

计数:命中 11,改写 7,保留 4。

## §4 未改动声明

- **归类表 seq 144 行 `depends_or_target` 列**(含 `depends=[B02,B12]` 三次重复拼接的 r10 期历史缺陷):不在 B-1.2 授权列(仅 carrier/expect),未动,见 §7 移交。
- **r2/r3/r6 回退句的历史叙述**(行 145/146/167 的「回填整改 rN 回退…」开头):属证据文字,未删;仅其中作为当前状态断言的 `(status=未实现)` 括号改为「历史;r7 改判待依赖」。
- **矩阵行 151/154/159/185**:句式与 fill 一致,合法保留(§3)。
- **fill.json 其余 193 行、矩阵全部状态列值、ledger/、src/、tests/、tools/、_intake/**:未动。本轮未改任何 status 值、depends 值、判定口径。
- **观察项 1**:不改旧报告(证据只增不改)。r11 报告 §2 文末「其余 4 处保留」为笔误,正确计数:命中 **9** 处 = 改 **4**(fill.json:17、fill.json:293、归类表 seq 10 行、seq 161 行)+ 保留 **5**(fill.json:48、:71、:167,归类表 seq 45 行、seq 144 行——当时保留理由:区间枚举语义 ×2、他文件端点 ×2;其中 seq 144 行的保留在本轮被 r7 二审判为漏改,已按本轮 B-1 闭合)。

## §5 收尾命令原始末行 + 结束哈希

```
node tools/verify-batch-table.mjs B03   → PASS BATCH-TABLE B03（统计：待依赖 21 / 已实现 41 / 未实现 134）
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs        → PASS V1–V7
node D:/tmp/r10_check.mjs               → PASS CLASSIFICATION 196（196/196）
```

| 文件 | 改前 | 改后 |
|---|---|---|
| artifacts/B03/fill.json | 8ba5d601…521d378f | `87ec9bf88a5b98dd1afb6c6cd67c8a9aabff0e345ec1403b9c0be42d531674ef` |
| artifacts/B03/fillback-196-classification.csv | 39a0b757…78d72bd866 | `8437e96785937bff56da8127bc374dcd33a13387e9a0a85624a8efec89f55a21` |
| artifacts/B03/rule-table.md | 96bc788c…a759d338c | `caa7cf9aed618dca3d5496b8237198476c22c1f89ee6f37f411b53a229f100b3` |
| artifacts/acceptance/G_需求到新实现_验收矩阵.csv | 4b072ea2…f08f1f1e | `729b07102b4143fa68557083765e9f47e37f5301835199301313c5a82d6a5ec8` |

rule-table.md 由 `node tools/export-batch-table.mjs B03` 重生成,未手写。临时脚本 `D:\tmp\r12_apply.mjs`(仓外一次性)。

## §6 五项表态

1. **功能完整**:本轮只修定位与说明,seq 覆盖、状态值、depends、判定口径零变化;勾选表矩阵的状态列值未动。定位可回查性已恢复——本轮报告与账目中的每个 `文件:行` 均经 sed/grep 实测(含纠正派单自身两处偏差与 main.js:55-56→:78/:79),「把非承载行当承载」的引用在四文件中 0 残留。**达成。**
2. **模块化**:零代码改动;定位修正使账目准确反映既有分层(UI 承载 → 端点 → 领域 → 装配),依赖方向未变。**不违反。**
3. **禁止补丁套补丁**:未新建文件、未加旁路;同一错误引用在 fill/归类表/矩阵三处按同一事实同值修正,rule-table 由导出器派生。**不违反。**
4. **禁止给不存在的东西加判定**:expect 全部改为真实行内子串断言(8 项逐一经 r10_check 行内断言);`Date.now(` 时钟函数不再充当处置入口证明;两轮自检各拦下一次不成立的断言(见 §1 B-1.1 注释行拒收、§1 B-1.2 expect 重构),未保留任何对不上行的校验项。**不违反。**
5. **必须留下良好的修改空间**:改动集中于 3 个 fill 行、3 个归类表行、9 个矩阵行,均为定点串替换;历史叙述保留未删,未为机检通过删证据。**不违反。**

## §7 未决/移交

1. **归类表 seq 144 行 `depends_or_target` 列**含 `depends=[B02,B12]；三条件：…` 三次重复拼接(r10 期生成缺陷),不在本轮授权列,未动;建议下一轮定点去重(纯文字,一行)。
2. **fill.json seq 45 loc 的 `SourceButtons.vue:46-53、:48-53` 区间**(入口枚举,seq 45 自述右键菜单三项):本轮未在扫描命令覆盖内(不含 routes.js:24/24-56 模式),未逐行核;如需穷尽 UI 区间引用,建议下一轮独立扫描 `SourceButtons.vue:\d+(-\d+)?` 全账目核对。
3. **矩阵行 145/146 的 r2/r6 回退历史叙述**:已按当前口径标注「历史;r7 改判」,叙述本体保留;如审核认为历史叙述应整体上移到专门历史段,请裁示。
