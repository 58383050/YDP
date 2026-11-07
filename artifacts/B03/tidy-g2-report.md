# G2 prove-it 验收执行报告（P2 截图 / 四条命令 / gate-4 反向验证 / SUP-01…15）

- 执行席：r275-b03-exec2 ｜ 日期：2026-11-07 ｜ 判据 = 项目最高要求（五项原文见派单）。
- 对照物：`prove-it-tidy-接入-预置.md` 原文 + `ledger/DECISION_LEDGER.md` §2 + `artifacts/rule-ledger/grill-coverage-r1.md` §4/§10。
- 开工基线：HEAD `aaf9a3b762e199619dba238e039ed76bc0e56f9d`（收工未变）。G1 两审 PASS 后执行；**产品代码（`src/`）零改动**。

## 一、P2 截图（27 张，全部 >0 B；PNG 签名与 1280×720 尺寸程序核 27/27 有效）

> SN-TIDY-G2-03 据实注：本节接线方式与字节为 **G2 首轮（收拢前）快照**——收拢后实现已移入 `proof.js`（§6）；字节收拢后复跑实测区间 5544—25183 B，二审整改（s1 左键点击实测）复跑实测区间 5544—25456 B（s1 更名重拍所致，最新对照表见 §7）。步骤 1 的落点/标签经二审整改一改为真实左键点击后画面（§7.1）。

接线方式：三份 spec 各 1 个 `test.afterEach`（断言通过后拍，slug = `testInfo.title` 中文安全化 `/[\\/:*?"<>|\s]+/g → '-'`，fullPage）；interaction 另加 `shot(testInfo, page, tag)` 助手，6 个交互步骤截图只落在既有断言/等待点之后（4 个用例签名加 `testInfo` 形参，断言/等待/交互顺序零改动）。

| 步骤（预置单 P2 六处） | 落点用例 | 截图 |
|---|---|---|
| 1 左键面打开（seq 144 不可跳转） | interaction `144 真实记录输入…`（title 断言后） | `…interaction/02-…-s1-左键面.png`（12550 B） |
| 2 右键菜单·正常态 | 同上（菜单枚举断言后） | `…interaction/03-…-s2-右键菜单-正常态.png`（14469 B） |
| 3 右键菜单·停用态 | interaction `144/145 右键「停用」…`（右键后、点停用前） | `…interaction/05-…-s3-右键菜单-停用项待选.png`（15313 B） |
| 4 保存成功后的按钮态 | 同上（持久化断言后） | `…interaction/06-…-s4-保存成功后按钮态.png`（12550 B） |
| 5 保存失败后的按钮态 | interaction `162 保存失败如实反馈…`（失败断言后） | `…interaction/08-…-s5-保存失败后按钮态.png`（16132 B） |
| 6 恢复后的按钮态 | interaction `145 恢复后按钮变化…`（恢复断言后） | `…interaction/11-…-s6-恢复后按钮态.png`（13374 B） |

- 口径登记：停用账号按钮经 G152 隐藏，不存在「停用账号的右键菜单」可拍；步骤 3 取**菜单内「停用」动作可见的待选态**（seq 144 菜单项枚举断言所在族），文件名如实标 `停用项待选`。
- 全量清单：interaction 15（9 afterEach + 6 步骤，5544—25224 B 区间见目录）、visual 11、smoke 1；文件名 = `NN-<标题 slug>[-<步骤标签>].png`，NN 为该 spec 内完成序（2 workers 并行下 afterEach 完成序非严格确定，对照以本表与文件名内嵌标题为准）。
- 用例级截图未改任何断言/等待/交互顺序；`src/` 零改动（grep `screenshot` src/ = 0）。
- **slug 实现登记**：slug 规则以同一行内实现出现在 3 份 spec（各 1 处）。曾评估新建 slug 工具文件——G2 git 面授权仅 `tests/e2e/*.spec.js`，新 fixture 文件属「先报告再动」项；为避免授权面扩散取 spec 内单行实现。若主控裁定应收拢为单一工具，2 行 diff 另批处理。

## 二、四条命令 + gate-4 反向验证

| # | 命令 | 结果 | 日志（`artifacts/B03/`） |
|---|---|---|---|
| 1 | `vite build` | exit 0 | `g2-build.log` |
| 2 | `node --test tests/unit/**/*.test.js tests/integration/**/*.test.js` | **pass 276 / fail 0** | `g2-node.log` |
| 3 | playwright buttons（visual+interaction） | **20 passed / 0 failed** | `g2-buttons.log`（PowerShell 原生环境） |
| 4 | playwright smoke | **1 passed / 0 failed** | `g2-smoke.log` |

计数口径注：预置单 §4 写 277（M3 时点）；本批实测 276，且 HEAD 与工作区 unit/integration `test(` 块计数均为 276（块数守恒），277 当前树不可复现——按实测 276（AGENTS.md §6 / 派单同口径），出入留审核复核。（277/276 差异沿方案 §0.3 偏差 **D10** 口径登记：预置单 277 vs r17h 实测 276，待一审/用户裁定。）

**gate-4 反向验证**（守卫收窄后捕获力实证）：

1. 注入前 SHA256：`tests/e2e/smoke.spec.js` = `98e423ece7be5e8db263792188b7a579acdcd89aa8bb00f102b51c8226876708`；
2. 临时注入 1 行 `await page.evaluate(() => console.error('g2-reverse-probe'));` → 复跑 smoke：**1 failed**，守卫报「控制台/页面错误 1 条（URL: http://127.0.0.1:3199/）：- g2-reverse-probe」（`g2-reverse-fail.log`，exit 1）；
3. 逐字节还原（备份复制回写）→ SHA256 与注入前**相等**（逐字节同一）；
4. 复跑 smoke：**1 passed**（`g2-reverse-restore.log`，exit 0）。

## 三、SUP-01…15 载体核对（逐条 ✅）

- `node tools/verify-decision-ledger.mjs` 末行 **PASS DECISION-LEDGER（15 项）**（D0—D5：原文逐字比对、批次归属在 SCHEDULE、不入 1120）。
- 执行席另做：§2 各条点名承载键共 52 个唯一 ID 全部在 `ledger/rules.jsonl`；18 处显式 seq 逐一相符（G-CAND-111 双记录 105/1089 与账注一致；`G30` = ledger `G30` seq 1054）；载体批次 B03-01/B04-01/B08-02 均在 `SCHEDULE.md`（校验器 D4）。
- tidy 未削弱：`ledger/rules.jsonl`、`02_现行规则原件_已修正/`、`DECISION_LEDGER.md`、`grill-coverage-r1.md`、`SCHEDULE.md` 在 git 面零改动（唯一 `ledger/` 改动 = B5 授权的 `README.md` 协作细则移入，不含规则内容）。
- SUP 断言随各自批次（B03-01/B04-01/B08-02）施工验收，**本批不提前宣称功能验收**。逐条表见 `prove-it-验收.md` §SUP。

## 四、git 状态与编码

- tracked：M 仅 `tests/e2e/smoke.spec.js`（G2 前已 M，本批加 afterEach）；D 仅 `account-buttons.spec.js`（B2 既有）；其余 tracked M/D 列表与 G2 开工前一致（`src/`、`tools/`、`ledger/` 零新增变化）。
- untracked 新增：`artifacts/B03/screenshots/`（27 张）、`g2-*.raw.out/.err`（`g2-*.log` 按 .gitignore 不入库）、`prove-it-验收.md`、本报告；tests/e2e 两份拆分 spec（B2 起已 untracked）内容更新。
- 编码：3 份 spec 与两份文档均 UTF-8 无 BOM / LF。spec SHA256：visual `48954edfd6d8871f…`、interaction `9bd1142cbb954898…`、smoke `98e423ece7be5e8d…`（= 注入前基线，反向验证已还原）。

## 五、五项最高要求逐条表态

1. **功能完整：不违反。** 276/20/1 全绿 + 反向验证闭合；27 张截图与 6 步骤齐全；seq 覆盖零变动（test 块计数 HEAD=工作区=276，标题零改动）。
2. **模块化：不违反。** 截图调用全部在 e2e spec 层（观测面），`src/` 零改动、零新输出；依赖方向不变（spec → proof/m3-env）。
3. **禁止补丁套补丁：不违反。** 截图为预置单 P1—P3 既有职责的落地，非旁路；反向验证临时注入已逐字节还原（哈希相等），无残留、无豁免名单、不以截图替代断言。
4. **禁止给不存在的东西加判定：不违反。** 截图/afterEach 是纯观测调用（无新断言、无新校验面）；gate-4 反向验证恰是证明既有守卫（已两审的判定）真实有效，未新设判定。
5. **良好修改空间：不违反。** 每 spec 仅 +1 个 afterEach 块与 6 处带注释的观测调用；步骤标签与 P2 六处一一对应，后续增删用例只需随其文件走。遗留登记：slug 单行实现 ×3（§一末条，已报待裁）。

## 六、收口补单：截图逻辑收拢到 proof.js 单一实现（主控裁定 2026-11-07）

G2 报告 §一末条登记的「slug 单行实现 ×3」获裁定收拢（理由 = 第 5 项：同一截图事实不得在 3 份 spec 各表示一次）。proof.js 变更后四条命令、截图、gate-4 全部重做。

### 6.1 收拢前后结构对比

| 事实 | 收拢前 | 收拢后 |
|---|---|---|
| afterEach 截图 | 3 份 spec 各 1 个 afterEach 块（3 处实现） | `proof.js` 内 1 个 afterEach（单一实现，三 spec 经 import 生效） |
| slug 正则 | visual/smoke 内联 ×2 + interaction `slug()` ×1 | `proof.js` `shot()` 内 ×1 |
| 序号 `sn` | 每 spec 各 1 个模块变量 | `proof.js` `SN` Map（按 `testInfo.file` 分文件累计，步骤与 afterEach 共用） |
| 截图目录推导 | 每 spec 硬编码 `SHOT_DIR` ×3 | `proof.js` `specName()` 由 `path.basename(testInfo.file)` 推导 ×1 |
| 步骤截图 6 处 | interaction 本地 `shot()` | 从 `proof.js` 导入的 `shot(testInfo, page, tag)`（调用≠实现，6 处调用保留） |
| spec 内 `testInfo.title` 出现次数 | 3 | **0**（grep -c 全零命中） |

- proof.js 职责现为「守卫 + 截图设施」两条；文件头注释同步。三份 spec 各留 1 行指路注释（「实现在 fixtures/proof.js」）。
- 同一事实（截图路径规则）由 3 处表示收敛为 1 处；目录结构与文件名规则不变（`artifacts/B03/screenshots/<spec 名>/<序号>-<slug>[-<标签>].png`）。

### 6.2 四条命令复跑（g2b-*.log）与截图重生成

- `vite build` → **exit 0**（`g2b-build.raw.out`，末段原文：`✓ built in 3.50s`；SN-TIDY-G2-01 整改：不存在的 `g2b-build.log` 引用更正为实际存在的原始输出，不补造退出码记录）。
- `node --test` → 首轮 274/2（`g2b-node.log`：`163`、`555` 两例 `listen(0)` bad-port fetch failed——未确证根因的偶发并行时序问题（SN-TIDY-G2-03 措辞），与 B2/G2 既有登记同源，非本批改动面）；复跑 **pass 276 / fail 0**（`g2b-node2.log`）。
- e2e buttons → **20 passed**（`g2b-buttons.log`）；smoke → **1 passed**（`g2b-smoke.log`）。
- 旧截图整目录删除后重跑生成：**27/27 张**（interaction 15 = 9 afterEach + 6 步骤、visual 11、smoke 1），全部 >0 B、PNG 签名与 1280×720 程序核 27/27 有效；文件名规则与收拢前一致（proof.js 内 afterEach 注册经 Playwright 每 spec 独立模块注册表逐 spec 生效，27 张计数即实证）。

### 6.3 gate-4 反向验证重做（proof.js 已变，必重做）

1. 注入前 SHA256：`tests/e2e/smoke.spec.js` = `a9fc64bde39b121860bc8f73cf31cc7a8f97cc00a01214dc77c55a26644c6202`；
2. 临时注入 1 行 `await page.evaluate(() => console.error('g2b-reverse-probe'));` → 复跑 smoke：**1 failed**，守卫报「控制台/页面错误 1 条（URL: http://127.0.0.1:3199/）：- g2b-reverse-probe」（`g2b-reverse-fail.log`，exit 1）；
3. 逐字节还原（备份复制回写）→ SHA256 与注入前**相等**；
4. 复跑 smoke：**1 passed**（`g2b-reverse-restore.log`，exit 0）。

### 6.4 git 状态与编码

- tracked M/D 列表与补单前一致（20 项，零新增）：`proof.js`、`account-buttons-visual.spec.js`、`account-buttons-interaction.spec.js` 本就 untracked；`smoke.spec.js` 本就 M（反向验证已逐字节还原）。
- untracked 新增：`g2b-*.raw.out/.err`（`g2b-*.log` 按 .gitignore 不入库）；`screenshots/` 27 张重生成（旧 27 张已按补单指令删除）；`prove-it-验收.md` 更新 gate 行日志引用（g2-* → g2b-*）与 P2 表述（实现位置 = proof.js）。
- 编码：4 份 js 与两份文档均 UTF-8 无 BOM / LF。

### 6.5 五项最高要求逐条表态（截图收拢）

1. **功能完整：不违反。** 四条命令 276/20/1 全绿、27 张截图重生成、反向验证重做闭合；seq 覆盖零变动（spec 标题零改动）。
2. **模块化：不违反。** 截图设施与守卫同属 e2e 夹具层（proof.js），依赖方向不变（spec → proof），`src/` 零改动。
3. **禁止补丁套补丁：不违反。** 收拢是消除 3 处重复表示（根因修正），非新增旁路；反向验证注入已逐字节还原，无残留。
4. **禁止给不存在的东西加判定：不违反。** 未新增任何判定/校验；`SN` Map 按 `testInfo.file` 分文件是截图序号语义本身（步骤与 afterEach 共用计数），非防御式冗余。
5. **良好修改空间：不违反。** 同一事实由 3 处表示收敛为 1 处；后续增删用例或改目录规则只动 proof.js 一处；spec 侧仅剩 6 处纯观测调用 + 1 行指路注释。

## 七、二审整改（SR-TIDY-G2-B01 + SN-01/02/03，2026-11-07）

二审 `tidy-g2-二审.md` FAIL 判定的整改：1 阻断 + 3 非阻断，复验全部重做（g2c-\* 日志）。

### 7.1 整改一（SR-TIDY-G2-B01）：P2 步骤 1 补真实左键动作

- `tests/e2e/account-buttons-interaction.spec.js` `144 真实记录输入…` 用例（现 :63—79）：
  - 原：仅属性断言（href 为 null、title 提示）后即拍 `s1-左键面`——左键「动作」无对应证据；
  - 改：沿用本文件「裁定三」用例既有 requests 记录方式（:64，不新增机制）→ 保留属性断言（:71—72）→ 记 `urlBefore`/`reqBefore`（:74—75）→ **`await btn.click()` 真实左键动作**（:76）→ 断言 `page.url()` 不变（:77）+ `requests.length` 不变（:78，无新增请求即无跨源出网）→ 截图挪到点击之后，标签 `s1-左键点击后不可跳转`（:79，画面如实：按钮列表 + 提示，未打开主页）。
- 不新增任何产品界面/路由/伪造主页；用例标题零改动（真实主页打开随 B12 移交，标题已登记 r6/B12）；其余 5 步零改动。

### 7.2 整改二（SN-TIDY-G2-01）：构建证据引用更正

- `prove-it-验收.md` gate-1 与本报告 §6.2：不存在的 `g2b-build.log` 引用改为实际存在的 `g2b-build.raw.out`；删除 `build-exit=0` 非原文标签，只贴 raw 末段原文（`✓ built in 3.50s`）。gate-1 现指向最新 `g2c-build.raw.out`（末段原文 `✓ built in 3.59s`），同样只贴原文。

### 7.3 整改三（SN-TIDY-G2-02）：S5 统计口径据实

- `prove-it-验收.md` S5 行改为：破坏性变异 **captured=10 / 恢复 10/10**；原改名相位 **cOk=9，无效实验为 #3（改到公开键）**；D12 已补有效内部改名实验（276/20/1 通过、逐字节还原）。三项数据各有其义，不相互顶替。
- 同步删除「没验证到」清单中的「S5 第 10 项工具选点失当」失实条目（十项全部捕获，不存在未验证的第 10 项）；D12 行补指向 S5 行的总口径。

### 7.4 整改四（SN-TIDY-G2-03）：快照与作用域措辞

- 本报告 §一：加据实注——接线方式与字节为收拢前快照；收拢后实测 5544—25183 B；二审整改复跑实测 5544—25456 B。
- `prove-it-验收.md` S3 行：KIND「恰 1 行」限定为 `SourceButtons.vue` 内，不作全仓表述。
- 277/276：本报告 §二计数注与 `prove-it-验收.md` gate-2 注均补「沿方案 §0.3 偏差 D10 口径登记（预置单 277 vs r17h 实测 276，待一审/用户裁定）」。
- `bad port`：两文档均改为「未确证根因的偶发并行时序问题」，不写已证实根因。

### 7.5 复验（g2c-\*，spec 已改后全量重做）

- `vite build` → exit 0（`g2c-build.raw.out`，末段原文 `✓ built in 3.59s`）；`node --test` → **pass 276 / fail 0**（`g2c-node.log`，本轮首跑即绿无 flaky）；buttons → **20 passed**（`g2c-buttons.log`）；smoke → **1 passed**（`g2c-smoke.log`）。
- 截图：旧 27 张删除后重生成 **27/27 张**，全部 >0 B、PNG 签名 + 1280×720 程序核 27/27 有效；实测区间 5544—25456 B；步骤 1 为 `…interaction/02-…-s1-左键点击后不可跳转.png`（12554 B，点击后画面）。
- gate-4 反向验证重做：注入前 `tests/e2e/smoke.spec.js` SHA256 = `a9fc64bde39b121860bc8f73cf31cc7a8f97cc00a01214dc77c55a26644c6202` → 注入 1 行 `console.error('g2c-reverse-probe')` → **1 failed**（守卫逐条列出，`g2c-reverse-fail.log`，exit 1）→ 逐字节还原 → SHA256 与注入前**相等** → 复跑 **1 passed**（`g2c-reverse-restore.log`，exit 0）。备注：首轮注入曾因 PowerShell 内联脚本的引号错误未生效（文件未被改动即跑了 1 次正常通过），该次不采信为 FAIL 证据，改用编辑工具注入后按上序完整重做。

### 7.6 git 状态

- tracked M/D 列表与整改前一致（20 项，零新增）；`src/` 零改动。interaction spec 本就 untracked；smoke.spec.js 本就 M（反向验证已逐字节还原）；本批新增 `g2c-*` 日志/原始输出与重生成 `screenshots/`；两份文档更新。

### 7.7 五项最高要求逐条表态（二审整改）

1. **功能完整：不违反。** 276/20/1 全绿 + gate-4 重做闭合；27 张重生成且步骤 1 现有真实左键动作与 URL/请求双重断言背书；seq 覆盖零变动（用例标题零改动）。
2. **模块化：不违反。** s1 断言复用本文件既有 requests 记录方式，未新增机制；`src/` 零改动，依赖方向不变。
3. **禁止补丁套补丁：不违反。** 整改是给既有「不可跳转」语义补上动作证据（原为属性断言 + 观测截图），非旁路/非新判定；反向验证注入已逐字节还原。
4. **禁止给不存在的东西加判定：不违反。** URL 不变与 requests 不变断言的都是真实存在的实现行为（无 href 的按钮点击不导航、不发请求）；文档只改表述不改判定面。
5. **良好修改空间：不违反。** 单用例内 3 处既有结构间的落点调整（requests 数组 / urlBefore / shot 标签），一处改动不牵涉他处；文档三处口径修正各自独立、可单独回溯。
