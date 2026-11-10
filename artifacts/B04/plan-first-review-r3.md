# B04 施工方案 · 一审 r3（续会话 r275-b04-plan-review1，只读）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定；PASS 须五项同时成立）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

受审候选：`artifacts/B04/construction-plan.md`（84981 B / SHA-256 `ce685ea6d967503311e1afe7bb25ec60382832d865178492eedc9416eacab4cd`）。整改报告：`artifacts/B04/plan-remediation-r2.md`（19007 B / `2f74c8a14f915daa60434d52d4aaaa666cdb16692c12bf2c0fde0315250ed482`）。二审 r1：`D:\tmp\b04planSR1-last.md`（FAIL/9，B04S-E01…E09）。本席 r2 结论 `PASS/0`（对 72550 B 版）；本轮候选＝该版＋九条整改。判据源：`fill.json`、`rule-table.md`、CSV 工作副本、`ledger/BATCH_PLAN.md` §6.1、`ledger/SCHEDULE.md`、`02_现行规则原件_已修正/`（经 `ledger/rules.jsonl` 逐字导出）、`ledger/README.md:92`、`.git/hooks/pre-commit`、`src/`（接口／接线实况）、`artifacts/B03/fill.json`（seq 558）、`artifacts/B03/construction-plan.md` §13.1。禁读路径（`pre-redo-2026-11-03`、旧工程、旧补丁链、`05_`、`07_`、`08_`、`10_`）未触碰。

纪律：只读，唯一可写为本报告；临时脚本／输出 `D:/tmp/b04_r3_checks.py`、`b04_r3_regression.py`、`b04_r3_originals.py`、`b04_r3_originals.out`，本轮新增 `D:/tmp/` 下的内联复算。判据不是方案自洽：凡「规则是什么」一律回 `02_` 原件逐字；方案里未标 `[选择]` 的取舍按越权记；**接口／接线是否存在一律回 `src/` 实况**；九锚用内容检索（`grep -rF … src/`），不用 `git grep`（对 untracked 文件搜不到）。

---

## 一、结论速览表

| 须核实项 | 判定 | 一句实产 |
|---|---|---|
| 0 候选完整性 / 守恒 | 成立 | 五件哈希逐一等于派单值；`src/+tests/` 聚合＝r2 登记基线 `90ade807…97`（202 文件）；三支校验器末行 PASS |
| 1 九条整改是否真改净（E01—E09） | **九条全改净** | 逐条回 `src/` 实核接口／接线真实性，详见二.1；E01 的「返回面无快照／setExitMapping 无生产调用方／三态链承载暂停／无第二套判定」四点全部有源码实产 |
| 2 回归 | 成立 | §7 315 行／315 唯一／0 重复／行序＝fill 键序；§9 六段两两不交、30/17/56/86/121/5、并集 315＝fill 集＝§7 集、210 只在 M2；七子项 271/26/5/4/4/3/2＝315；SUP 十项、B04-R1…R6、P1—P11 未丢；老 E01—E04 改净面未回退 |
| 3 新引入问题 | 无（阻断级） | 整改新增内容回 `02_` 原件逐字核无越原文；无新增未标 `[选择]`；RS/SM/AQP、端口登记与池判定、error-report 与 LJ 三处重点边界均无第二实现；新增非阻断观察 3 条（B04P-N10—N12） |
| 4 守恒 | 成立 | 五件逐一相同；`fill.json`／`rule-table.md`／CSV／`src/**`／`tests/**` 零改动；`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B04` |
| 5 五项逐条认定 | **1/2/3/4/5 全成立** | 见四；与 r2 相比新发现的问题（阻断级）：**无** |
| 6 末行 | `FINAL: PASS/0` | — |

---

## 二、逐项实产

### 2.0 候选完整性与守恒（自算，不引用整改报告数字）

```
84981  ce685ea6d967503311e1afe7bb25ec60382832d865178492eedc9416eacab4cd  artifacts/B04/construction-plan.md
19007  2f74c8a14f915daa60434d52d4aaaa666cdb16692c12bf2c0fde0315250ed482  artifacts/B04/plan-remediation-r2.md
222563 603c7d1c06cdc92d18d05a3aec9b97d66aabdb976ff754a7f1710eb60e5cd151  artifacts/B04/fill.json
776043 5dc3cf6fd1266d810e50d707c915748907fca48370e00330215d6d956620b20d  artifacts/B04/rule-table.md
280299 a589ce6abdd00e3c3024766cab1fcd5e7e95e639216c175920a3bd527052e1c4  artifacts/acceptance/G_需求到新实现_验收矩阵.csv
90ade807bc425087208b2ec2576112be5a9ba2099cc133b64215c122619e4097  files = 202   # src/+tests/ 聚合（路径＋内容 sha256）
```

- 五件逐字节等于本轮派单值，也等于 r2 登记值 → 受锁文件零改动。
- 聚合哈希 `90ade807…97`／202 文件与 r2 §二.0 登记的基线**完全相同** → `src/**`／`tests/**` 本轮零写入；`git status --short -- src/` 仅显示 B04 前既有的 ` M` 行。
- 校验器末行：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（含 `PASS S6 后发需求对应 — 19 条`）；`PASS BATCH-TABLE B04`（`统计：未实现 315`）。
- 口径披露：CSV 核对的是**工作副本** `artifacts/acceptance/…`（280299 B）；只读原件 `_intake/…/04_开发执行与验收/…` 是另一份 207090 B 文件，不作为本轮对账对象。

### 2.1 九条整改逐条（自己读 `src/` 验证接口／接线真实性）

**E01 端口观测建立在不存在的接口和未成立的约束上 → 改净。**

| 四点 | 实产（命令／源码） | 判定 |
|---|---|---|
| 返回面无快照 | `sed -n '323p' src/server/platform/port-pool.js` → `return { setQualification, setExitMapping, exitSharedWithOtherAccount, markRateLimited, acquire, switchPort, run };`；全 `src/server/platform/` 搜 `snapshot` 仅 `accounts/login.js` 的登录流快照（4 命中），**无池快照函数** | 成立 |
| `setExitMapping` 无生产调用方 | `grep -rn "setExitMapping(" src/ tests/` → `src/` 仅 `port-pool.js:86 function setExitMapping(port, exitKey) {` 一处定义；14 处调用全在 `tests/`（其中 `port-qualification.test.js:149` 注「生产供给方＝B04 观测」） | 成立：B04 确为其首个生产调用方 |
| 三态＋既有链承载「不登记即暂停」 | `port-pool.js:93—97` `exitSharedWithOtherAccount` 三态，`if (!s \|\| s.exitKey == null) return null;`（头注「null＝出口未登记（未知，不得读成已确认不共享）」）；`port-qualification.js:82—83` `const exitShared = pool.exitSharedWithOtherAccount(port, accountUid); const isolation = exitShared == null ? null : !exitShared;` → `port-qualification.js:95` `pool.setQualification(port, evidence)` → `port-pool.js:76` `if (!evidence.isolation) failedItems.push('isolation');` → 整口不合格 | 成立：不登记→isolation=null→不合格→暂停，是**既有链**，非新建判定 |
| 方案没建第二套判定 | §8.6 L601—L605：登记走池既有 `setExitMapping` 唯一登记口、约束执行＝既有资格链、明写「**不建第二套资格判定，不新增池读取面**」；切换只在 qualified 口选（池 `switchPort` 既有判定）排除同 exitKey；冲突证据落 `port_observation`。§3.2 L118／§17.3／P8／P10 同步 | 成立 |

- 二审所引「L126／L594／P8 既有只读快照」：现版 L128（「`platform/port-pool.js` **既有 API**：登记走 `setExitMapping`…**不新增池读取面、不改池**」）、§8.6（L598—L607）、P8（L709「池事实经既有 API…**不新增池读取面**」）三处**已无「既有只读快照」字样**；§17 L798 明写「**不把不存在的池快照接口当作前提**（P8/P10 改经既有 API 与本批观测记录，§8.6）」。原文 seq 239（G-CAND-251）逐字要求「节点/IP 不足，端口必须标为不可用或待确认并暂停相关请求，不能假装满足 8 口」「路由切换前后必须验证不会制造 IP 冲突，保存冲突证据」，`fill.json` 239 plan 三条断言与 §8.6 L606 三条断言逐条对应，不越原文。
- 遗留字样见观察项 **B04P-N10**（§5.1 L159 表内「池快照」），非阻断。

**E02 客户端搜索 × 服务端分页 → 改净。** §8.9 L625—L630 指定 `crawl/results.js`（RS）为「先筛后分页」唯一执行体：来源 OR（364/378）→ 与文本 AND（365/G379）→ 多词逐词 AND（361/G375）→ 连续包含（350/351）→ 大小写折叠（353）→ 字段＋拼音形式（354/355 经 SM）→ 筛后集合按 CR=20 分页，载荷 `total/page/pageSize`；端点 `GET /dashboard/results?sources=&q=&page=`（§5.1 L161）；客户端「不本地匹配、不本地切页（P1/P11）」（L627）、`ResultsPage.vue`「只消费服务端载荷 `total/page/pageSize`，不本地切页」（L211）。全表扫 `客户端匹配|本地切页|本地匹配` 仅出现在**否定句**与 P1 被否决的替代方案（L702），无残留正向表述。原文 seq 366（G-CAND-380）逐字「D012=B 规定先对现行来源与名称筛选后的真实画师集合做每页 20 位的页码分页」→ 服务端化与原文一致。

**E03 画师列表匹配权威定位 → 改净。** `query.js` 锚 `const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId));` 全 `src/` 1 命中（`src/server/artist-panel/query.js:64` 附近，E09 九锚之一）。`PanelHeader.vue` 已从 §2.4 改动面移除（现表 L84—L96 无该行），§8.9 L628 明写「`PanelHeader.vue` 无需改动（其职责仅输入与提交事件，匹配全在服务端链）」——实读 `src/web/artist-panel/PanelHeader.vue` 仅 emit `input/submit/close/exception`，无过滤函数，判定属实。拼音派生（SM）收窄为纯函数：§8.9 L629「中文显示名 → 全拼候选串与逐字首字母候选集合」，**不含匹配组合逻辑**；「多词 AND 不引入画师列表」（365 原文明令，L628）。`search-match.js` 由 `web/shell` 移到 `src/server/`，不另建匹配实现。

**E04 P5「常用字表」缩减范围 → 改净。** P5（L706）重写为「仓内**全量**拼音映射数据文件 `src/server/pinyin-table.json`：覆盖 CJK 统一表意文字基本区＋扩展A 全部有标准读音的汉字；数据来源为开源拼音字典（MIT 许可，如 mozillazg/pinyin-data），**新来源先登记 `sources/SOURCE_RECORD.json`**」；「常用字表」全文仅 1 命中，且出现在 P5 理由中作为**被否决的降级**（「用常用字表属功能降级，不能用 `[选择]` 授权」）。P7（L708）新增「多音字读音组合口径」`[选择]`，标 `[选择]` 且 6 格齐全（取舍／理由／替代方案：仅每字主读音，覆盖面窄漏真实读法），组合数有界并登记边界。数据源登记要求写明：实读 `sources/SOURCE_RECORD.json` 顶层键为 `record_version/created_at/project/project_root/purpose/requirement_authority/code_authority/user_engineering_decisions/visual_reference/excluded_sources/verification`，当前无「数据源」专节——按 `AGENTS.md` §1「新来源先登记」新增一节即可，属**登记行为**（非越权的产品结构改动），精确记于此、不列问题。

**E05 任务跳转注册名不符 → 改净。** `routes.js` 实况：`parseHash` 只解析三种精确 hash 形态（头注「只解析三种精确 hash 形态」），`TARGETS = { review: … }`（L25—L27），`openTarget(kind,id)` 走 `TARGETS[kind]` 精确查（L29—L32）→ 增 `task: (id) => '#/dashboard/task/' + encodeURIComponent(id)` 一行与 `/^\/dashboard\/task\/([^&]+)$/` 一个精确形态，符合 499「仅精确形态，非精确回 home」纪律。`grep -rn "openTarget(" src/web/` → 仅 `RowStatus.vue:57 const href = openTarget(error ? 'notification' : 'task', task.id);` 一处调用（另 `routes.js:29` 为定义）→ `task` 仍是唯一调用方。`notification` 归 B08 有双重账目依据：`artifacts/B03/fill.json` seq 558 plan 尾「深链目标随 B08，本批不据此判不符」、`src/web/shell/routes.js:1—2` 头注「task/notification 由 B04/B08 各加一行，不在这里预置页面或成功态」；§2.4 L88／§5.4／§14.1 均写「**不注册 `notification`**（归 B08）」。B03 账目 seq 123「待依赖 @B04：S04 任务详情目标（task）与任务标识字段」亦一致。

**E06 S11 前端异常持久化无接线 → 改净。** `new Vue({` 全 `src/` 1 命中（`src/web/main.js:17`，E09 九锚之一）。实况：`src/` 全树 `grep -rn "window.onerror|unhandledrejection|Vue.config.errorHandler|error-report"` **0 命中**，`grep -rn "脱敏|redact|sanitize"` **0 命中** → `web/shell/error-report.js` 与 `LJ` 唯一脱敏器均为本批待建的新面、无既有第二实现可冲突。§8.7 L613「写入前过滤函数唯一实现于 `LJ`」、L615「服务端复用 `LJ` 唯一脱敏器过滤后落 `log_entry`（category='ui'，同表同写者、同 30 天保留 825）」→ 单一写者／单一脱敏器成立。1104 负向仍保留：L614「无独立技术日志页（1104 负向：路由枚举 0 命中）」、L615「查看（仅 827 模态，无独立页）」；原文 seq 1104（S11）逐字「不保留独立运行错误日志/技术诊断页面……前端异常采集……继续由后台持久化，不能因用户界面整合而丢失」，正负两段均落地。

**E07 seq 1033 预判「未实现」与完整交付承诺冲突 → 改净。** §8.2 L578「1033/1038 承担链」三段可执行：(1) 准入获取＝engine 引用 `platform/works/admission` 判定结果；(2) 逐对进行＝每作品处理序「封面候选处理 → 相似度匹配投递」逐对落队（unit 顺序断言），不先攒一批再匹配；(3) 复用＝配对记录已存在不重算不重投（integration 断言）。§10.4 L694 明写「方案阶段记账保持『未实现』（不预支）；回填按 (a)(b)(c) 对三段实际产物判『已实现/未实现』，**不无条件预判**」，B05 本体 683/686、B06 本体 740—750 只作跨批三列登记、不充当依赖点。§13 L734 与 §0 L18 同步对齐。原文 seq 1033（G05）逐字「按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行；旧作品已完成配对可复用」，三段逐字对应，不越原文。

**E08 施工流程漏「每 M 两审后立即记账」 → 改净。** `ledger/README.md:92` 逐字「**二审 PASS 即记账**：一个 M 阶段的代码通过二审后，立即把该阶段涉及的 seq 行填进本批 `fill.json`……不攒到批次末尾一次性倒填」。方案 §9 L645「每个里程碑的出口分两层：技术出口＋**记账出口**（技术出口过一审、二审 PASS 后**立即**回填本 M 全部 seq……）→ 才进下一 M；`ledger/README.md`「二审 PASS 即记账」即此」；§10.4 L688「执行时机＝每里程碑二审 PASS 后立即回填本 M 的 seq（§9/§15.3），非全批末尾一次性」；§15.3 L782「**二审 PASS 后立即回填本 M 的 seq**……再进下一里程碑」；§15.4 L784「各 M 的 seq 已在 §15.3 逐里程碑回填，M6 不再集中补做」。四处口径一致。

**E09 九锚逐一 `grep -c` =1 → 改净。** 用内容检索（`grep -rF -c <字面> src/`），非 `git grep`；九锚全部 `hits=1` 且命中文件＝目标文件：

| # | 目标文件 | 唯一字面 | 全 `src/` 命中 |
|---|---|---|---:|
| 1 | `src/server/main.js` | `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())` | 1 |
| 2 | `src/server/artist-panel/stream.js` | `export const PANEL_CHANGED = 'panel-changed';` | 1 |
| 3 | `src/server/artist-panel/stream.js` | `export const REVIEW_CHANGED = 'review-changed';` | 1 |
| 4 | `src/web/App.vue` | `<SourceButtons v-else :accounts="accounts" :refresh="refresh" />` | 1 |
| 5 | `src/web/shell/routes.js` | `if (h === '/platform') return { page: 'platform' };` | 1 |
| 6 | `src/web/shell/routes.js` | `const TARGETS = {` | 1 |
| 7 | `src/web/shell/AppBar.vue` | `<v-btn text data-testid="panel-toggle" @click="togglePanel">画师</v-btn>` | 1 |
| 8 | `src/server/artist-panel/query.js` | `const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId));` | 1 |
| 9 | `src/web/main.js` | `new Vue({` | 1 |

二审原指 `startupRefresh.startRound()` 2 命中、`stream.js` 合并导出行 0 命中，现分别换为整行链与两行独立导出，均唯一。

### 2.2 回归自解析（自写脚本 + 本轮内联复算，不引用整改报告数字）

```
fill rows 315  notes 19
§7   rows 315 unique 315 dupes []   order == fill keys? True   union == fill set? True
§9   M1 declared 30 parsed 30 / M2 17/17 / M3 56/56 / M4 86/86 / M5 121/121 / M6 5/5
     declared sum 315 parsed sum 315 union 315   union == fill set? True   union == §7 set? True
     210 in milestones: ['M2 统计口径与日志']   （M4 为 208—209、211，不含 210）
§1.1 B04-01 271/271 · B04-02 26/26 · B04-03 5/5 · B04-04 4/4 · B04-05 4/4 · B04-06 3/3 · B04-07 2/2
     sum declared 315 union 315   union == fill set? True   diff []
SUP  @B04 十项（SCHEDULE.md:250—262 实产）= SUP-03/04/05/07/08/09/10/12/14/15；§10.3 恰 10 行逐项落位
B 块 B04-R1…R6 全在；§11 P1—P11 共 11 行，每行 6 格、理由＋替代方案齐备
```

- 注：`D:/tmp/b04_r3_regression.py` 盘上副本的 §1.1 解析器未strip 括注（输出 12/0/0…），本轮用内联修正版（`re.sub(r'[（(].*','',spec)` 并兼容 `/` 分隔）复算得 271/26/5/4/4/3/2＝315、并集＝fill 集，脚本缺陷不影响结论，已如实披露。
- 老 E01—E04（r1/r2 编号）改净面未回退：`GM_F06` 0 命中；`depends=` 仅 3 处合法行（L588／L690／L692，依赖点分别为 seq 674、747—749 具体 seq，非册名）；622「不进待依赖」（L18／L693／L752）；「需你裁定」仅 §0 L17 表头「0 项功能未决」；§2.4 无裸行号（r2 N09(b) 记的 L86 `:230/:231` 属叙述层，本轮未扩散）；`[选择]` 全表 11 处全为 §11 P# 交叉引用或表内散文提及，无新增未标取舍。
- 上轮 r2 修净面亦未回退：§18-1「无需用户裁定、无开工前置」、§14.2「`.json` 从不被拦截，无需裁定」、§5.1「没有端点」清单、§13 负向清单均在。

### 2.3 新引入问题（越原文／未标 `[选择]`／新的两处表示）

**(1) 越原文：无。** 整改新增内容逐条回 `02_` 原件（经 `ledger/rules.jsonl` 逐字导出）核：

| 新增内容 | 回原件 | 判定 |
|---|---|---|
| E01 观测→登记→既有链暂停→切换留证 | seq 239 G-CAND-251「不得共享同一上游节点/真实出口公网 IP…节点数/可验证 IP 不足，端口必须标为不可用或待确认并暂停相关请求…路由切换前后必须验证不会制造 IP 冲突，保存冲突证据」；`fill.json` 239 loc 明记「将来落 B04/M05 抓取轮次域的端口分配约束校核」 | 逐条对应，不越 |
| E01 公网出口回显端点 | 原件未写具体端点，标 `[选择]` P8（理由＋替代：复用平台校验路径不回显 IP、无法满足 239「可验证」前提） | 已标，非越权 |
| E02 先筛后分页＋`total/page/pageSize` | seq 366 G-CAND-380「D012=B 规定先对现行来源与名称筛选后的真实画师集合做每页 20 位的页码分页」、364 G-CAND-378「不修改 G375 画师搜索空格多词 AND、不套用到原画师列表」、361 G-CAND-375「仅在 S04 独立『抓取成果』内页…全部关键词均满足（AND）」 | 边界（多词 AND 不进画师列表）按原文钉死 |
| E04 全量字表＋多音字组合 | seq 354 G-CAND-368「支持从真实已登记中文画师显示名称得到的拼音进行匹配…不写入新别名、不新增账号、不修改原身份数据」、355 G-CAND-369「同时支持拼音串与每个汉字拼音首字母组成的缩写」 | 覆盖边界＝有标准读音汉字全覆盖，无「仅常用字」缩减；派生不落库（354 负向）保留 |
| E05 `task` 目标＋精确路由 | B03 账目 seq 123／1008「待依赖 @B04：S04 任务详情目标（task）与任务标识字段」；seq 558「深链目标随 B08」；499 精确形态纪律 | 只注册有真实调用方的目标 |
| E06 采集→传输→脱敏→持久化 | seq 1104 S11「前端异常采集…继续由后台持久化，不能因用户界面整合而丢失」 | 正向义务＋负向边界并存 |
| E07 三段承担链 | seq 1033 G05 逐字三段 | 逐段对应 |
| E08 每 M 两审后立即回填 | `ledger/README.md:92` 项目协作裁定（非 `02_` 规则原文，属工程流程） | 一致 |
| E09 九锚换真实唯一字面 | 纯定位维护，无规则主张 | 无 |

**(2) 新增未标 `[选择]` 取舍：无。** 全表 `[选择]` 11 处（L17／L190→P4／L577→P2／L602→P8／L612→P6／L629→P7、P5／L698 表头／L706 P5 理由散文／L708 P7 散文／L804），全部落在 §11 P1—P11 且每行 6 格（事项／取舍／理由／替代方案／影响文件）齐全；E04 新增的 P7 是唯一新取舍，已按 `AGENTS.md` §4.4 标注并给替代方案。

**(3) 新的两处表示：无。** 派单点名的三处边界逐条核：

- **RS／SM／AQP 三链**：§3.2 L118 单点名「成果页先筛后分页只经 `crawl/results.js`；画师列表名称匹配只经既有 `artist-panel/query.js` 链（`searchArtists` SQL 为包含执行体，拼音命中由 query.js 并集，多词 AND 不引入画师列表）；拼音派生只经 `server/search-match.js`」；§8.9 三链各自定义（RS＝成果页组合＋分页、AQP＝画师列表既有链、SM＝纯派生无匹配组合逻辑）；SM 为两消费面共用的单一纯函数，非第二实现。§12 L725「匹配规则｜拼音派生只改 SM｜RS/AQP 两调用方回归；成果页筛选组合只改 RS」。
- **端口登记与池判定**：登记唯一口 `setExitMapping`（池既有），判定唯一链 `exitSharedWithOtherAccount` 三态 → `port-qualification` 既有 `isolation` → `setQualification` → 不合格暂停；§8.6 L604「**不建第二套资格判定，不新增池读取面**」；观测事实单一存储 `port_observation`。
- **error-report 与 LJ**：`error-report.js` 只采集／缓冲传输（`POST /api/logs/ui`），`LJ` 唯一脱敏器过滤后落 `log_entry`（同表同写者同 30 天保留），查看仅 827 模态；无第二脱敏器、无第二写者、无独立页。

**(4) 新增观察 3 条（非阻断、不计入 n）：B04P-N10—N12，见三。**

---

## 三、问题清单

**阻断级问题：无。** 九条整改全改净，回归／守恒／五项均成立，故 `n=0`。

**B04P-N10（本轮新增，非阻断，叙述层残留）**：§5.1 L159 端点表仍写「端口监控只读（**池快照** + `port_observation` 聚合；seq 212—247）」。二审 E01 所据的假前提「既有只读快照」三处（现 L128／§8.6／P8）已全部改净、§17 L798 明写「不把不存在的池快照接口当作前提」、§8.6/P8 给出真实数据路径（既有 API 事实＋本批观测记录，**不新增池读取面**）；实核 `src/` 全树无池快照函数（`port-pool.js:323` 返回面无快照，`snapshot` 仅 `accounts/login.js` 登录流）。故「池快照」在此只能读作端点所呈现的「池状态瞬时视图」，不能读作池函数——但字样与 §17 的自述并列易被误读为 E01 前提残留。**Why**：精确性，避免二审／施工方把表内标签当成接口前提。**How to apply**：下次记录维护时把该格改为「池状态视图（既有 API 事实＋`port_observation` 聚合）」即可；本轮不构成阻断，因为假前提短语已消失、真实数据路径已写明、无任何实现／判定／公开面建立在该标签之上。

**B04P-N11（本轮新增，非阻断，同一事实两处表示且数值不一致）**：`pinyin-table.json` 体量在 §14.2 L764 记「全量字表 **100—300 KB 量级**」，在 §18-1 L803 记「预估 **40—60 KB**」；而 L803 同句又写「数据文件体量本身记录于 §14.2」——自述把体量归到 §14.2，自己却又给出一个不同量级的数。两处皆为预估（非业务事实），不参与任何判定、状态、分支、文件结构或校验器；E04 把 §14.2 由常用字表口径改为全量字表 100—300 KB 时未同步 §18-1，属同一预估的两处表示（第 5 项级轻微）。**Why**：单一表示口径。**How to apply**：维护时删去 §18-1 的数值或对齐 §14.2；本轮不阻断五项认定。

**B04P-N12（本轮新增，非阻断，接线表措辞／锚精度；为 r1 N02 的精化，非新问题升级）**：§2.4 L92 写「`src/web/artist-panel/ArtistRow.vue`｜画师行右键菜单增『全量重扫』项＋确认（seq 625；B03 只渲染、触发落 B04）｜**既有行右键菜单挂载点（施工时以该文件内 `contextmenu` 处理器字面为准）**」。实核：`src/web/` 全树 `contextmenu` 仅 1 命中（`SourceButtons.vue:25`，属 seq 144 账号「正常/停用」右键，非画师行）；`ArtistRow.vue` 现只 emit `solo/other/manage`，**无 `contextmenu` 处理器、无右键菜单挂载点**；`fill.json` 625 loc 明写「将来落 B04/S04 仪表盘域：web 画师列表右键菜单模块」、plan 要求「右键菜单含全量重扫入口且执行前有确认」——该菜单是本批**新建**交付面，不是既有面；且该格未给字面，与 §2.4 表头「唯一可 grep 字面（禁裸行号锚定）」自述不符（r1 B04P-N02 已记「ArtistRow/RowStatus/PanelHeader 三行写『施工时 grep』，方案阶段未给字面（非跨批可变文件，不强制）」，本轮维持「不阻断」）。**Why**：`src/` 实况优先，避免施工时按不存在的字面找锚。**How to apply**：维护时改为「新建画师行右键菜单（seq 625；`src/` 无既有 `contextmenu` 处理器，按 GM-219 原文新建并给唯一字面锚）」；本轮不阻断，因为 §7 行 625 主落点 `AR` 正确、M4 产物已列「AR 右键」为待建交付、无实现／判定建立在「既有」这一措辞上。

**B04P-N01—N09**：r1 八条＋r2 一条的处置判定见各轮报告；本轮复扫未回退（见二.2），不再重列。

---

## 四、五项逐条认定（结论 + 依据）

| # | 认定 | 依据（本轮实产） |
|---|---|---|
| 1 功能完整 | **成立** | §7 315/315 每条一处主落点、行序＝fill 键序、无重复无缺行；§9 六段两两不交、解析＝声明（30/17/56/86/121/5）、合计 315＝并集＝fill 集；七子项 271/26/5/4/4/3/2＝315；SUP 十项逐条落位（§10.3，SCHEDULE @B04 十项逐一对应）、B04-R1…R6 全在；E01 的 seq 239 链与 E02 的先筛后分页链均有生产调用链与断言闭环（§8.6/§8.9）；待依赖预期逐条给具体依赖 seq（674、747—749）与 (c) 条款，622/1033 不设待依赖；收口判据回原始 grill 勾选表工作副本，方案不预支（`统计：未实现 315`） |
| 2 模块化 | **成立** | 服务端两新域各自拥有表与唯一写者（§3.1/§4）；领域（计数器／调度／门槛／匹配／计时／拼音派生）全部纯函数化可脱离 UI 测试（§8/§10.1）；依赖单向 web→`/api`→域，跨域调用逐行登记（§3.3）；SM 为共用纯函数、RS/AQP 两消费面各自唯一（E02/E03） |
| 3 禁止补丁套补丁 | **成立** | §3.2 L118 单一权威逐一点名；E01 登记／暂停全走池既有 API 与既有判定链、明写不建第二套资格判定；出口事实单一存储 `port_observation`；脱敏单一实现复用 `LJ`；拼音派生 `SM` 唯一、成果页筛选 `RS` 唯一、画师列表 `AQP` 既有链唯一；`PanelHeader.vue 无需改动`；B02 权威（准入／分配／池）只引用不复制；整改为既有章节就地改写，未新建旁路／兼容层／后置迁移（`src/**`＋`tests/**` 聚合零变化） |
| 4 禁止给不存在的东西加判定 | **成立** | §5.1「没有端点」清单、§13 负向清单、S04 只读纪律逐条对应原文负向断言；无调用方不建（`notification` 归 B08 不预置、无第五内页、无取消排队端点、无未接入来源占位卡）；未知如实标未知不代 0（§8.5/§8.6/P10）；不把不存在的池快照接口当前提（§17.4，三处假前提短语已删，N10 仅剩表内标签残留）；拼音全量覆盖不做范围缩减（P5，常用字表仅作被否决项出现）；`.json` 不受钩子拦截为实核事实（§18-1），全文无为其预留的裁定分支／停工条件；1033「不无条件预判」 |
| 5 必须留下良好的修改空间 | **成立** | §12 影响面表逐项「只动＋连带」；页尺寸常量只在 `CR` 定义一次、前端只消费（P11）；tokens/labels/format/拼音派生/滚动显隐各自单一表示；三链（RS/SM/AQP）、端口登记与池判定、error-report 与 LJ 均无第二实现（二.3）；20 KB 风险文件按功能预拆（§14.2）；跨批可变文件只留唯一 grep 字面锚且九锚实核 `grep -c=1`（E09）；迁移只追加；每 M 两审后立即回填、账目不积压（E08，与 `README.md:92` 一致）。N11 的预估两处表示、N12 的「既有」措辞均为叙述层，不改事实表示、不改结构 |

**与 r2 相比新发现的问题（阻断级）：无。** 新增 3 条观察（B04P-N10—N12），均非阻断、不计入 `n`；其中 N10 是二审 E01 假前提的**字样残留**（前提本身已删净）、N12 是 r1 N02 已登记事项的**精度精化**，均非九条整改新引入的缺陷。

---

## 五、本席「没验证到的」

1. **未逐行复读 315 条 `02_` 原件**：r1 已抽查 ≥15 条回原件，本轮针对九条整改落点另取 10 条关键原件（239／625／1033／1104／350／354／355／361／364／366，经 `ledger/rules.jsonl` 逐字导出）复认；其余行以 `fill.json`／`rule-table.md`（两审 PASS 账目）与 `verify-batch-table.mjs B04` 为据，未逐条再对原件。
2. **未逐字复读 `D:\tmp\b04planSR1-last.md` 全文**：只读了结论行、E01—E09、60 条抽查表、五项行；其余段落未作判据。
3. **未复读 03_／06_／09_／冻结原件样式块**：本轮无 UI 视觉基线判定、无规则效力裁决判定；`AGENTS.md` §0 的 `prepareStyle/ydStyle/customStyle` 未复读（本批方案无新增视觉体系主张，§11 P4 仅复用同类构件）。
4. **`src/**`／`tests/**` 未做跨轮逐文件字节比对**：r1 未登记逐文件哈希；本轮以聚合哈希 `90ade807…97`（202 文件）＝r2 登记基线＋`git status --short -- src/` 仅既有 ` M` 行＋mtime 窗口三重佐证零改动，严格「逐一相同」不可字面执行，已披露。
5. **未实跑 `node --test`／Playwright／提交钩子**：方案阶段无本批产品代码可跑（测试分层在 §10.1 已列、验收在 §10 已给断言）；20 KB 钩子仅实核到 `.git/hooks/pre-commit` L14—L20 白名单（`case` 仅代码后缀、`*) continue` 兜底 → `.json` 不入 size-check），未实跑一次超限提交（r1/r2 已核）。
6. **未核 CSV 工作副本 536＋19 行勾选现状**：方案阶段零账目变更；只记工作副本现值哈希 `a589ce6a…`。收口判据另案按 `AGENTS.md` 最高要求 1／§6 逐行回填。
7. **未核 §14.2 预拆清单 22 个前端文件是否真会超 20 KB**：那是方案预估与「落地时补登」的施工期事项；本轮只核预拆表在、`.json` 不受拦截为实核事实。
8. **未核整改报告与二审报告的自证数字**：派单明令「不引用整改报告数字」；本席全部结论来自自解析脚本、`02_` 原件、`src/` 实况、校验器与 `grep` 实产；整改报告仅用于了解处置意图，未作判据。
9. **未核九条整改后 `fill.json` 三列登记内容在回填期是否真写入**：回填为内容层、另案回一审；本轮按派单保持 `fill.json` 零改动，§10.4 的「跨批三列登记」为回填预期，非现存账目。
10. **`sources/SOURCE_RECORD.json` 的数据源登记**：已核实其顶层键无「数据源」专节、P5 写明「新来源先登记」；但未预演新增一节的具体键名（属施工期登记行为，非方案判据）。

---

FINAL: PASS/0
