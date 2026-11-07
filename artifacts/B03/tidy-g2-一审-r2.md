Verification complete. All checks were read-only (no edits, no non-readonly tools, no writes) — consistent with both the dispatch and the active plan-mode constraint. The report follows in the reply body per the dispatch; `ExitPlanMode` is unavailable in this session and the task is a read-only review whose deliverable is this report, so no plan file is created (主控 handles 落盘).

---

FIRST_REVIEW_PASS

# G2 一审 r2 —— 复审报告（B01 补真实左键动作 + SN-01/02/03 整改）

**判据 = 项目最高要求（五项原文照抄）**：1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 一、审核身份与对象（实测 HEAD / 哈希 / git 面）

- 身份：与作者不同会话的**只读一审 r2**（内容层复审）。对照物取原件而非报告自洽：`tidy-g2-二审.md`（SR-TIDY-G2-B01 + SN-01/02/03 原文）、`prove-it-tidy-接入-预置.md` §4/§8.3（P2 六步、gate-6）、AGENTS.md §5「内容层必须回一审」。
- 范围：仅复审 `tidy-g2-report.md` §七 派生的五项整改；其余沿用 G2 一审 PASS 与二审除 B01/SN 外已认可的结论。
- 实测 HEAD：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（`git log -1` = `aaf9a3b M3 收口…`），与二审 :10 一致，未变。
- git 面：`git status --short` 104 行；tracked **20 项（16 M / 4 D）**，`git diff HEAD --stat` = **101 insertions(+) / 1931 deletions(−)**，与二审 :11「累计 101 / 1931」逐字一致 → **本轮零新增 tracked 改动**。untracked 84 项含 `g2c-*` 17 个、`screenshots/`、两份文档、拆分 spec。
- **`src/` 零改动澄清（重要）**：`git diff HEAD -- src/` 列出 6 路径，numstat 合计 **14+ / 21−**，与 G2 一审实测「6 M 为 G1 基线、14+/21−」完全相同——这是 **B1—B5 tidy 相对 M3 标签的既有基线**，二审 §5 已按「还原观察调用后指纹与上轮基线一致」接受，非 r2 新改动。全部整改落在 untracked 文件（interaction spec、两份文档、27 张截图、`g2c-*` 日志）。按「相对候选基线」口径，`src/` 本轮零改动成立。

实测哈希 / 字节（6 份，SHA256）：

| 对象 | 字节 | SHA256 |
|---|---|---|
| `tidy-g2-report.md`（§七 新增） | 17665 | `7E7973EFA1F383A47B68104CB17EF2A78A18D7BF1A7DC296964F6F0D54E1BF9D` |
| `prove-it-验收.md`（整改后） | 8484 | `500D33DBFDEFA21C07B05E77F82707290774001600AE43EC57C7EB6760CE41B9` |
| `tidy-g2-二审.md`（对照物，未变） | 9901 | `DAB824D6FF5A6B8987B319813EC07F481FE23BAD7B2A1D635C5E315D608DBCB0` |
| `account-buttons-interaction.spec.js`（r2 改） | 13643 | `AF4B6476C69F66C2ADB3CEB51B3A70B4F5586C346D30EA6CAFAF90ABEE74FAC2` |
| `fixtures/proof.js` | 2399 | `E6ADE41F77C7FFEF918ADB60734551533273A3F5D22D702E2DD96ECC12675189` |
| `smoke.spec.js` | 631 | `A9FC64BDE39B121860BC8F73CF31CC7A8F97CC00A01214DC77C55A26644C6202` |

- 交叉锚点：`proof.js` = 二审 :21 `e6ade41f…`（守卫/截图单一实现未削弱）；`smoke.spec.js` = 二审 :22 及 §6.3/§7.5 注入前基线 `a9fc64bd…`（无探针残留）；interaction spec 由二审 :24 `f61ca2d5…` 变为 `AF4B6476…`、两份文档由二审 :18/19 `bab15dbf…`/`6c459561…` 变化 → 内容层已落地。
- 工具边界：主会话 Bash/PowerShell 被拒；哈希/字节/日志/PNG 经只读子代理实测，文本与文件名经 Read/Glob/Grep 直读（UTF-8 原样）。子代理 CP936 把中文文件名误读为「初始态/停用项已选/登录失败/复位」，已用 Glob 原名逐一纠正。未现场重跑 node / Playwright / `verify-*.mjs` / `核查R275.py`（沿用 `g2c-*` 留档与二审 §5 现场结果）。

## 二、逐项复审结果

**1. `account-buttons-interaction.spec.js` `144` 用例（:63—88）**
- `:64—65` 新增 `requests = []` + `page.on('request')`，**沿用同文件「裁定三」用例 :47—48 既有机制**，未新增抽象/机制。
- `:72—73` 保留属性断言（href=null、title=主页地址待平台核实）；`:74—75` `urlBefore = page.url()` / `reqBefore = requests.length`。
- `:76` **`await btn.click(); // 真实左键动作`**（Playwright 默认左键）——真实动作。
- `:77` `expect(page.url()).toBe(urlBefore)`；`:78` `expect(requests.length).toBe(reqBefore)`——不跳转 / 无新增请求**双断言**。
- `:79` `shot(testInfo, page, 's1-左键点击后不可跳转')`——**移到点击之后**；Grep 实测 6 处 `shot()` 标签 :79/:87/:96/:102/:115/:168 与 Glob 实际文件名逐字相符，其余 5 步零改动。
- 判：**动作真实 ✓ / 断言成立 ✓**（`g2c-buttons.log` = `20 passed (7.7s)` 含本例）**/ 无产品改动 ✓ / 与用例标题一致 ✓**（:63「左键面不可跳转（主页待平台核实）… r6 / B12 已登记移交」）。
- **SR-TIDY-G2-B01 关闭判定：关闭。** 二审 B01 的核心是 :140「没有左键操作，也没有打开后的界面断言」；现 :76 有真实 `btn.click()`、:77—78 有点击后状态断言、:79 有点击后截图，走的是二审 :146 第一条路径（采集实际动作及其结果、保留有效断言与截图），**不再是「静态图等同交互」**；二审 :148 三条禁止项（擅自增加产品界面 / 伪造主页 / 改写已锁定规则）均未触碰。
- 边界（据实）：步骤 1 现语义为「左键点击后不可跳转的**后状态**」，不是「左键面/主页已打开」；真实主页打开仍随 B12/B02 移交（:63 标题、:70—71 注释、验收单 :11「没验证到的」均登记）。这是口径**收窄**，非强于证据。

**2. `prove-it-验收.md`（8484 B / `500D33DB…`）**
- gate-1 `:18` → `g2c-build.raw.out` 末段原文 `✓ built in 3.59s`，无 `g2b-build.log`、无 `build-exit=0` 标签 → **SN-01 关闭**；实测 raw.out 549 B = `✓ built in 3.59s`、raw.err 仅 Sass 弃用警告，`Test-Path g2b-build.log`=False、`g2c-build.log`=False → 只贴存在载体原文，未补造退出码记录。
- gate-2 `:19` → `g2c-node/buttons/smoke` + D10 口径（277 vs r17h 实测 276）+ bad-port「未确证根因的偶发并行时序问题（SN-TIDY-G2-03 措辞）」→ **SN-03**。
- gate-3 `:20` → 步骤 1 = 「**左键点击实测不可跳转**」（`btn.click()` 后 `page.url()` 不变 + 无新增请求断言，截图为点击后画面；真实主页打开随 B12 移交，用例标题已登记 r6/B12），其余 5 步不变。
- gate-4 `:21` → `g2c-reverse-fail.log` / `g2c-reverse-restore.log`；P2 `:28` → 步骤 1 改为真实左键点击后拍、标签 `s1-左键点击后不可跳转`。
- S3 `:38` → KIND「恰 1 行」限定 `SourceButtons.vue` 内，不作全仓表述（**SN-03**）；S5 `:40` → captured=10 / 恢复 10/10；cOk=9、无效实验 #3（改到公开键）；D12 已补有效内部改名实验，三项各有其义不相互顶替（**SN-02**）；D12 `:30` 补「S5 总口径见 S5 行」。
- 四行交付 `:9—11` → 「没验证到的」列性能 / 断电恢复 / 真实平台 / seq 144 真实主页打开 / M4 入口 / Q14，各有批次归属；「S5 第 10 项工具选点失当」失实条目**已删除**（**SN-02**）。
- 我 G2 一审的 N-01（错引 + `build-exit=0`）、N-02（277/276）、N-04（S3 作用域 / S5 ✅ vs 9/10 / 快照尺寸）三项均已在 SN-01/02/03 名下据实关闭。

**3. `screenshots/`（Glob 实测 27 个）**
- 分布 visual 11 + interaction 15 + smoke 1 = **27**（≥27）；全部 >0 B，min 5544 / max **25456**，与 §一 :9 据实注「二审整改复跑 5544—25456 B」及 §7.5 一致。
- s1 文件名 = `02-144-…-s1-左键点击后不可跳转.png`（12554 B，点击后画面）；旧标签 `s1-左键面` **Glob 零命中**；s2—s6 标签与 spec :87/:96/:102/:115/:168 逐字一致（`-s2-右键菜单-正常态` … `-s6-恢复后按钮态`）。
- PNG 签名 `89 50 4E 47 0D 0A 1A 0A` + IHDR `00 00 05 00 00 00 02 D0`（1280×720）：抽 s1/visual/smoke 三张实测 3/3 有效、24 字节前缀一致；执行席报程序核 27/27。本会话无 ViewImage，P4「抽 3 张人工目检」沿用二审 §二.1 已目检 6 张的结论（见 N-3）。

**4. `g2c-*.log` / `g2c-reverse-*.log`（17 个）**
- 四条命令：build `✓ built in 3.59s`；node `tests 276 / pass 276 / fail 0 / skipped 0 / todo 0`；buttons `20 passed (7.7s)`；smoke `1 passed (2.5s)` ✓。
- 反向验证两段：`g2c-reverse-fail.log` = `1 failed`，守卫 `proof.js:41` 逐条列出 `g2c-reverse-probe`（`控制台/页面错误 1 条（URL: http://127.0.0.1:3199/）`）；`g2c-reverse-restore.log` = `1 passed (2.5s)` ✓。
- 还原哈希：实测 `smoke.spec.js` = `A9FC64BD…C6202` = §7.5 / §6.3 注入前基线 = 二审 :22 实测值 → 当前处于还原基线、无探针残留 ✓。
- §7.5 如实登记「首轮注入因 PowerShell 引号错误未生效、该次不采信为 FAIL 证据，改用编辑工具注入后完整重做」，未自抬证据 ✓。

**5. git 面 / 产品零改动 / P2 唯一性**
- tracked diff 与二审基线逐字一致（20 项 / 101+ / 1931−）→ 零新增 tracked 改动 ✓；`src/` 6 路径为 G1/B1—B5 基线（14+/21−），非 r2 新改动 ✓；`proof.js`、`smoke.spec.js` 哈希与二审一致 → 守卫与截图单一实现未被削弱 ✓。
- `ledger/rules.jsonl`、`fill.json`、验收矩阵、`SCHEDULE.md`、`DECISION_LEDGER.md` 零改动（沿用二审 §5 逐字节确认；本轮 `git diff --name-only` 无这些路径）✓。
- P2 唯一性：Grep `testInfo\.title` 全 e2e → 仅 `proof.js:6`（注释）、`proof.js:23`（实现）2 命中，**spec 内 0 命中**（二审 :85 要求）✓；afterEach 非空即抛错守卫仍在（proof.js 哈希未变）✓。

**6. 四项闭环 + 六步勾选强度**
- SR-TIDY-G2-B01 → **关闭**（见 1）；SN-TIDY-G2-01 → **关闭**（gate-1 / §7.2）；SN-TIDY-G2-02 → **关闭**（S5 / 四行 / §7.3）；SN-TIDY-G2-03 → **关闭**（S3 作用域 / D10 / bad-port / §一 据实注 / §7.4）。
- **六步勾选是否强于证据：否。** 步骤 1 由「左键面打开」收窄为「左键点击实测不可跳转」，配真实动作 + 双断言 + 点击后截图；真实主页打开明列「没验证到的」且带 B12/B02 移交；s2—s6 沿用二审已目检确认的既有步骤。勾选强度 ≤ 证据，二审 :175「功能完整尚不成立」的唯一缺口已补。

## 三、阻断项 B-n

**0。** 二审唯一阻断 SR-TIDY-G2-B01 经 :64—79 真实左键动作 + URL/请求双断言 + 点击后截图关闭；未发现新阻断；五项最高要求无一条因本轮整改转为不成立。

## 四、非阻断项 N-n

- **N-1（记录层·历史快照残留标签）**：`tidy-g2-report.md` §一 表 :15 仍写「1 左键面打开（seq 144 不可跳转）」、`s1-左键面.png`（12550 B）、落点「title 断言后」。但 :9 已加据实注（首轮/收拢前快照、最新对照表见 §7、步骤 1 标签经二审整改一改），§7.1 给出现值——按二审 SN-03「历史快照与检查作用域须区分」已满足，不升阻断；主控落盘时若顺手可给 :15 加「（历史，见 §7.1）」角标。
- **N-2（记录层·首轮表）**：`tidy-g2-report.md` :31 四条命令表仍引 `g2-build.log`（该文件存在，11304 B）与「exit 0」结果列；SN-01 整改范围是 gate-1 与 §6.2，二者已更正，首轮表保留原貌属「证据只增不改」。另 bad-port 措辞「未确证根因的偶发并行时序问题」仍带候选因描述，但已显式挂「未确证根因」，未写「已证实」，符合二审 :167 禁止项。
- **N-3（工具边界·P4 人工目检）**：无 ViewImage，未对重生成 27 张重做「抽 3 张人眼核对」；程序核（签名/IHDR/字节）抽 3 张实测 3/3 有效，二审 §二.1 已目检 6 张。本轮 s1「点击后画面」由代码顺序（:76→:79）+ 文件名标签证明，未做人眼复核画面内容。
- **N-4（工具边界·哈希等式）**：g2c 轮 SHA256 相等的可核层级为「文档记载 + 当前实测文件哈希 = 注入前基线」；g2c 日志本身不含哈希字面串，未枚举独立备份文件（二审 §3 对 g2b 轮曾做备份逐字节比对）。无残留探针可证，不升阻断。
- **N-5（工具边界·未现场重跑）**：node / Playwright / `node tools/verify-*.mjs` / `核查R275.py` 本会话未现场执行（Bash 被拒、plan mode 只读）；四条命令与 gate-4 采用 `g2c-*` 留档复算，verify-* 沿用二审 §5 现场结果（`verify-readers` `PASS ZERO-READER keys=308`、`verify-decision-ledger` `PASS DECISION-LEDGER（15 项）`）。与 G2 一审 N-05 同源，非本轮新增。

## 五、五项最高要求逐条判定

1. **功能完整：不违反。** 276/20/1 全绿（g2c 留档）、gate-4 两段闭合、27 张重生成且 s1 现有真实左键动作 + 双断言背书、六步勾选强度 ≤ 证据；seq 覆盖零变动（用例标题零改动、`testInfo.title` spec 内 0 命中）。
2. **模块化：不违反。** 整改只在 e2e spec 观测层（:64—79）；`requests` 复用同文件既有机制；`src/` 零新改动，依赖方向 spec → proof 不变；proof.js / smoke.spec.js 哈希与二审一致。
3. **禁止补丁套补丁：不违反。** 给既有「不可跳转」语义补动作证据（属性断言 + 真实点击 + 结果断言 + 点击后截图），非旁路 / 非覆写 / 非新权威实现；反向验证注入已逐字节还原（当前哈希 = 注入前基线，无残留）。
4. **禁止给不存在的东西加判定、校验：不违反。** `page.url()` 不变、`requests.length` 不变断言的是真实存在的实现行为（无 href 的按钮点击不导航、不发请求），有真实调用方（本例通过）；未新设公开面、未对上层不变量重复校验、无不可达分支、无「以后可能」回退；文档只改表述不改判定面。
5. **必须留下良好的修改空间：不违反。** 改动集中在单用例 :64—79（3 处既有结构间的落点调整：requests 数组 / urlBefore / shot 标签），一处改动不牵涉他处；文档三处口径修正各自独立可回溯；同一事实（截图路径/slug/序号）仍只在 `proof.js` 一处表示。

## 六、结论边界

- 本轮为**内容层复审**（interaction spec `144` 用例、两份验收文档、27 张截图、`g2c-*` 日志均变化），按 AGENTS.md §5「内容层必须回一审」执行；仅复审整改内容，其余沿用 G2 一审 PASS 与二审除 B01/SN 外的结论。
- **FIRST_REVIEW_PASS，待二审确认。** 不调用二审（按派单）；`prove-it-验收.md` gate-6 `:23` 仍为 ⏳，由主控在一审 PASS 且候选一致后转二审（单一 `gpt-6.1-sol / ultra` 只读会话）。
- 结论条件：N-1 / N-2 属记录层可选修饰，N-3 / N-4 / N-5 属本会话工具边界（非证据缺口）；若二审要求 P4 人眼复核 s1 画面或 g2c 备份逐字节比对，属二审现场可补项，不改变本轮「B01 已关闭」判定。
- 未重开 D001—D018 / 已 Locked 规则；未扩写 B12/B14 产品功能；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。
- 本轮全程只读（与 plan mode 约束一致）：未写任何文件、未改配置、未提交；`ExitPlanMode` 在本会话不可用，且本任务为只读审核、交付物即本报告，故未创建 plan 文件。报告按派单写在最终回复正文，**落盘由主控负责**。