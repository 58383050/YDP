# G1 二审阻断整改执行报告（SR-TIDY-G1-B01/B02 + SN-01/02）

- 执行席：r275-b03-exec2 ｜ 日期：2026-11-07 ｜ 判据 = 项目最高要求（五项原文见派单）。
- 依据：`artifacts/B03/tidy-g1-二审.md`（SECOND_REVIEW_FAIL）。两项阻断均在证据层，**产品代码/测试/工具/账本零改动**，不需要重跑测试（零代码改动）。
- 开工基线：HEAD `aaf9a3b762e199619dba238e039ed76bc0e56f9d`（收工未变）。

## 一、整改一：SR-TIDY-G1-B01 — tidy-evidence.md 规则 ID/seq 错配

四处映射按原件纠正（`artifacts/B03/tidy-evidence.md` 表内 :21—:24 行，改后行号 :21—:24）：

| 文件:行（改前） | 引用键 | 原值 | 新值 |
|---|---|---|---|
| tidy-evidence.md:21 | G-CAND-159 | seq 162 | seq 152 |
| tidy-evidence.md:22 | G-CAND-169 | seq 175 | seq 162 |
| tidy-evidence.md:23 | G-CAND-183 | seq 176 | seq 175 |
| tidy-evidence.md:24 | G-CAND-184 | seq 177 | seq 176 |

- 依据：`ledger/rules.jsonl` seq 原文（seq 152 = G-CAND-159「经可信核对的账号主页404/410可算本轮有效『仍未恢复』」R06=A；seq 162 = G-CAND-169「人工正常或停用先成功持久保存，再更新账号按钮与计划视觉」M04=B；seq 175 = G-CAND-183 V01=A；seq 176 = G-CAND-184 V02=B）；验收矩阵 CSV 第 153/163/176/177 行同原文（逐行实测，矩阵行号本就正确，仅 seq 值错位）。
- 语义归位：G-CAND-159 行证据改指 seq 152 原文对应落位（`tests/unit/account-health/probe-verdict.test.js` `152` 标题 4 块 :87/:93/:99/:107，另 runner-core `152/166` 块 :10）；两个「162 保存失败反馈」用例（interaction :91/:107）移归 G-CAND-169 行。
- 按「证据只增不改」：文件末尾追加「更正记录」段（4 行原值→新值→依据 seq 原文）；只读矩阵、代码、断言零改动。

### 全表同类检查（不止修点名的 4 处）

B2 表 20 行（改前 :19—:38）逐行双向核对：ID→seq 经 `ledger/rules.jsonl`；seq→ID 反向唯一性；G-CAND 行另对照验收矩阵 CSV 行原文（L145/146/153/163/176/177/180/183/185 共 9 处逐行实测）。结果：**核 20 行，改 4 行，其余 16 行键值无误**：

- G-CAND 9 行：5 行原值正确（151→144、152→145、187→179、190→182、192→184）。
- GM 8 键（006/008/289/290/291/293/061/175）：= seq 565/567/589/590/591/593/570/581，全对。
- D019:36/42/43：= ledger seq 36/42/43 → G-CAND-41/47/48，键存在且唯一对应。
- runner 两族：所列 20 个唯一 seq（152/166/148/165/149/151/173/159/160/164/168/167/169/171/150/155/158/560/172/144）全部存在、seq→ID 唯一；并与 `runner-core.test.js` 13 块、`runner-evidence.test.js` 7 块标题逐块吻合（13+7=20 块实测）。
- 裁定三：`fill.json` notes[13] 在（含三条裁定原文）。

## 二、整改二：SR-TIDY-G1-B02 — B4 实施证据登记

- `tidy-evidence.md` 新增「## B4（S3-b KIND 常量收拢，2026-11-07）」节 1 行：引用键 = 方案 §3.3 验收锚点所列 seq 144/145/152/162/175/176/179/182/184 → G-CAND-151/152/159/169/183/184/187/190/192 + UI 选择项 seq 1019/1020/1023/1026 → F17-UI04-ACCOUNT-COLOR-V01/V02/V05/V09（4 键均经 rules.jsonl 实测存在）｜实施证据 = `SourceButtons.vue` KIND 定义行（:79，2 键）+ 9 处替换落位（:82/:83/:121/:122/:123×2/:127/:144/:150，逐处前后对照 `tidy-b4-report.md` §一）+ 回归日志（b4-node 276/276、b4-buttons 20 passed、b4-smoke 1 passed、b4-build exit 0、verify×4 PASS）｜实施状态 =「已实施；B4 收拢后落位」。
- 不复制规则正文、不充当新权威；B3/B5 不机械造空行（其改动无「引用键→证据落位」事实，已在「后续批次」段记明，证据落各批报告）。

## 三、整改三：SN-TIDY-G1-01 表述据实（tidy-b2-report.md）

字节表四行改实测值（§1.2；实测 `wc -c` 与派单给定值逐项一致）：

| 文件:行 | 原值 | 新值 |
|---|---|---|
| tidy-b2-report.md §1.2 表 renamer-subdir 行 | 10250 | 8232 |
| §1.2 表 renamer-rollback-unique 行 | 10103+助手 | 12142 |
| §1.2 表 account-buttons-visual 行 | 11927 | 12103 |
| §1.2 表 account-buttons-interaction 行 | 12192 | 12261 |

- 表下追加一句：「字节列 renamer-subdir（8232）/ renamer-rollback-unique（12142）/ account-buttons-visual（12103）/ account-buttons-interaction（12261）为 §8.2 补常量后实测，原表为拆分时快照。」结论（10 份全部 < 20000 B、最大 13145）未改。
- 守卫表述收窄（凡「页面代码 console.error 全收」→「排除该前缀后的范围全收」），本报告内 3 处：
  - §8.3 :102「pageerror 全收不变；页面代码 console.error 仍全收」→「pageerror 全收不变；console error 为排除该前缀后的范围全收」；
  - §8.3 :103 引文内同句 →「pageerror 全收、console error 为排除该前缀后的范围全收」，并注明预置单原件该行同表述属内容层、本批未动；
  - §8.7 :126「pageerror 与页面 console.error 全收不变」→「pageerror 全收不变、console error 收集范围为排除该前缀后的范围（口径不变）」。

### 授权外残留（登记，不在本批动）

- `tests/e2e/fixtures/proof.js:15` 注释「页面代码产生的 console.error 与 pageerror 全收」——位于 `tests/`，本批纪律禁改；
- `artifacts/B03/prove-it-tidy-接入-预置.md` §1 P1 第 1 条同表述——属内容层文档，本批 git 面只允许两文件变化。
- 两处均按二审 :110 口径（「应理解为排除该前缀后的范围，不能作无条件保证」）留待下一内容层批次一并收窄，先在此登记防丢。

**↑ 已在口径收窄补单（用户 2026-11-07）收窄**：proof.js:15 注释改为「pageerror 全收；console error 为排除 \`Failed to load resource\` 前缀后的范围全收（P4 反向验证口径不变）」（仅注释，代码零变化）；预置单 §1 P1 第 1 条同句收窄为相同口径（仅此一句）。复核：`grep -n "console.error 全收\|仍全收"` 于 `tests/e2e/fixtures/` 与预置单 0 命中；`node --input-type=module --check`（stdin，sanity 验证过检出力）通过；改后 SHA256：`proof.js` = `692c281af88380f88d950f6ff35beddbc84d0e684631d571dca8c3fb31dcc55b`（1357 B），`prove-it-tidy-接入-预置.md` = `da116e8641aae6bd89f6eb17a30aeb23fd9362a4a1fa11179546be1672063b0f`（12386 B）；均 UTF-8 无 BOM / LF。三处口径（proof.js 注释 / 预置单 / b2 报告）现一致。

## 四、整改四：SN-TIDY-G1-02 raw 捕获文件登记

`tidy-b2-report.md` 追加 §8.8 一条（续办节末）：`b2c-buttons.raw.out`（5213 B）/ `.err`（0 B）、`b2c-smoke.raw.out`（134 B）/ `.err`（0 B）为续办轮 PowerShell 原始字节捕获；buttons 份 19 passed / 1 failed（#162 abort 注入被守卫捕获 `Failed to load resource: net::ERR_FAILED`，即促成守卫收窄裁定的实测）、smoke 份 1 passed；保留决定 = 收窄前捕获力的原始证据，只增不改。

## 五、改后 SHA256 与 git 状态

| 文件 | 改后 SHA256 | 字节 | 编码 |
|---|---|---|---|
| artifacts/B03/tidy-evidence.md | `3a9f033e6fb610c32731a1b4e53caae6124b25985303ec870e7f72dccf46b5f3` | 7725 | UTF-8 无 BOM / LF |
| artifacts/B03/tidy-b2-report.md | `148ecbedac7019a4c99193f5c7ff3f2355046feefda472a3e62eaa1e607a4da3` | 17322 | UTF-8 无 BOM / LF |

- git 状态：tracked M/D 列表改前改后均为 20 项、零新增（本批未触碰 `src/`、`tests/`、`tools/`、`ledger/`、`fill.json`、验收矩阵、方案 v1.6）；untracked 仅 +1（本报告文件本身）。residual 见 §三授权外残留。
- 残留表述 grep 复核：两文件内「console.error 全收 / 仍全收 / 与页面 console」0 命中。

## 六、五项最高要求逐条表态

1. **功能完整：不违反。** 4 处映射与 4 处字节值均改为与原件/实测一致，全表 20 行双向核对补齐，B4 证据登记补齐；seq 覆盖零变动（本批零代码改动，276/20/1 基线不变）。
2. **模块化：不违反。** 更正落在既有证据载体（tidy-evidence.md / tidy-b2-report.md）内，未新建平行载体、未引入新的依赖方向。
3. **禁止补丁套补丁：不违反。** 错配在唯一权威对照表内就地纠正，且以「更正记录」段保留原值→新值轨迹（增不改历史、不另设旁路文件）；授权外两处表述如实登记而非绕开。
4. **禁止给不存在的东西加判定：不违反。** 未新增任何校验/判定；守卫表述收窄是把既有描述改到与实现一致（排除前缀后的范围），不虚化保证。
5. **良好修改空间：不违反。** 只动两个证据文件：表内 4 行 + 4 处字节值 + 3 处表述 + 2 段追加（B4 行、更正记录/§8.8）；后续再审可按更正记录直接对原件复核，无需重推。
