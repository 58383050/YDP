FIRST_REVIEW_PASS

## 一、身份与实测

- **审核身份**：R275 B03 **G2 prove-it 验收 一审**，只读独立复算（方案 §8.3 gate-6 要求一审对五项独立复算）。审核对象：`artifacts/B03/tidy-g2-report.md`（含 §六 收口补单）、`artifacts/B03/prove-it-验收.md`、`tests/e2e/fixtures/proof.js`、三份 spec、`artifacts/B03/screenshots/`、`g2b-*.log` 与 `g2b-reverse-*`。判据 = 项目最高要求五项原文 + 审核对原件（预置单 §4 / P2 / P3 / P4、方案 §8.3），**不以报告自洽为判据**；报告与测量不一致时以测量为准。
- **HEAD**：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（与 G1 两审、G2 开工基线一致，未变）。
- **git 面（实测）**：`git diff HEAD --stat` = `20 files changed, 101 insertions(+), 1931 deletions(-)`；`git status --short --untracked-files=no` = 20 项（16 M / 4 D）。G1 二审 r2 基线为 20 项 / `99 insertions / 1931 deletions` → 本轮唯一净变化 **+2 insertions**，全部落在 `tests/e2e/smoke.spec.js`（`git diff HEAD -- tests/e2e/smoke.spec.js`：`-1` import / `+1` import + `+1` 空行 + `+1` 指路注释），属授权 3 份 spec 面；`src/` 6 个 M（`probe-verdict.js`、`repository.js`、`repair.js`、`scanner.js`、`SourceButtons.vue`、`index.html`）为 G1 tidy B1—B5 既有、本轮零新增（numstat `14+/21-` 与 G2 开工基线一致）；`ledger/` 仅 `README.md`（B5 既有）；`rules.jsonl`、`BATCH_PLAN.csv`、`SCHEDULE.md`、`DECISION_LEDGER.md`、`fill.json`、验收矩阵 CSV 均不在 diff → **零改动**。`.gitignore` 仅 `*.log` 一条，故 `.log` 不入库、`g2b-*.raw.out/.err` 为可入库证据（`prove-it-验收.md` §6.4 已登记）。

- **实测 SHA256**（`Get-FileHash`）：

| 对象 | SHA256 |
|---|---|
| `tests/e2e/fixtures/proof.js` | `E6ADE41F77C7FFEF918ADB60734551533273A3F5D22D702E2DD96ECC12675189` |
| `tests/e2e/smoke.spec.js` | `A9FC64BDE39B121860BC8F73CF31CC7A8F97CC00A01214DC77C55A26644C6202` |
| `account-buttons-visual.spec.js` | `864233E5DEB5D64D357467FA57E168F69B708D506EFBD07AAA7FBDB26484E538` |
| `account-buttons-interaction.spec.js` | `F61CA2D5504B5F9E638E34A5DECDB3BC286954A81FC61F5B0ACFA0269CA59A01` |
| `prove-it-验收.md` | `6C459561349E6EE7DDF1186B628DB72271B876E83FE4B0AD0074C99FA570FEEF` |
| `tidy-g2-report.md` | `BAB15DBF111326CDC03041F3AEBB4AF274B6BB0A475BF9C9C4BA38B794B208BE` |
| `prove-it-tidy-接入-预置.md` | `DA116E8641AAE6BD89F6EB17A30AEB23FD9362A4A1FA11179546BE1672063B0F`（= G1 二审 r2 值，未动） |
| `ledger/rules.jsonl` | `CCCC08E2839AA17F45E8E4A169F4A1BB91B410FCB180E851D380447C64911538` |
| `artifacts/B03/fill.json` | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` |

`smoke.spec.js` 当前哈希 **逐字等于** `tidy-g2-report.md` §6.3 :91 所记「注入前 SHA256 `a9fc64bde39b…6202`」→ **还原哈希相等，实测成立**。

## 二、逐项复算（1—7）

**1. 截图（全部实测，未引用报告结论）**
- 文件数 `artifacts/B03/screenshots/**` = **27 张**（visual 11 + interaction 15 + smoke 1；21 afterEach〔11+9+1〕+ 6 交互步骤 = 27），≥27 ✓。
- 逐个字节 >0 B：**27/27**，min `5544`、max `25183`、sum `397460` B ✓。
- PNG 签名：`Format-Hex` 逐文件读前 24 字节，**27/27** = `89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52 …`，0 mismatch；IHDR 宽高字节 `00 00 05 00 / 00 00 02 D0` → 唯一尺寸对 **1280×720**，27/27 一致 ✓。
- s1—s6 齐全（实测文件名）：`02-…-s1-左键面`、`03-…-s2-右键菜单-正常态`、`05-…-s3-右键菜单-停用项待选`、`06-…-s4-保存成功后按钮态`、`08-…-s5-保存失败后按钮态`、`11-…-s6-恢复后按钮态`；与 interaction spec 六处 `shot()` 调用（:72/:80/:89/:95/:108/:161）一一对应 ✓。
- 目录/命名：3 个子目录 = spec 名（`account-buttons-visual` / `account-buttons-interaction` / `smoke`），文件名 `NN-<testInfo.title slug>[-<tag>].png`，与 `proof.js:23` 的 `${padStart(2,'0')}-${title.replace(...)}${tag?…}` 及预置单 P2 :53 一致 ✓。
- **未执行项**：预置单 P4「抽 3 张实际打开看」本席无法完成——Read 三张 PNG 均返回「Use the ViewImage tool」，而 `ViewImage` 在本会话不可用（ToolSearch 无匹配）。见 N-03。

**2. 四条命令末段原文（逐条从日志实测）**

| 命令 | 实测末段原文 | 来源 |
|---|---|---|
| build | `✓ built in 3.50s`（前段 `vite v5.4.21 … 84 modules transformed`；`.raw.err` 全为 Sass DEPRECATION WARNING，无 error） | `g2b-build.raw.out:9`（549 B）/ `g2b-build.raw.err`（10755 B） |
| node | `tests 276` / `pass 276` / `fail 0` / `cancelled 0` / `skipped 0` / `todo 0` | `g2b-node2.log` 末段（26981 B） |
| buttons | `20 passed (8.1s)` | `g2b-buttons.log:25`（3925 B） |
| smoke | `1 passed (2.6s)` | `g2b-smoke.log:6`（134 B） |

- 独立计数 `^test(` 于全部 `tests/**/*.test.js` = **276**（integration 169 + unit 107），与 `pass 276` 及派单「276」三向相符；预置单 §4 :138 的 **277 在当前树不可复现**，报告按实测 276 并留审核复核，成立（见 N-02）。
- `g2b-node.log`（29106 B，首轮）末段实测为 `bad port` / undici `makeNetworkError` / `routes.test.js:116`，报告 §6.2 :85 已如实登记为已知 flaky `listen(0)` 并行时序、复跑 `g2b-node2.log` 即绿；本席仅核到尾段，未全量计数首轮 274/2（见 N-05）。
- **异常**：`g2b-build.log` **不存在**（Glob `**/g2b-build*` 仅返回 `g2b-build.raw.err` / `.raw.out`；直接 Read 报「File does not exist. Did you mean `g2-build.log`?」；目录枚举确认）。全仓 Grep `build-exit|exit=0|EXITCODE` 于 `artifacts/B03` 仅命中 `prove-it-验收.md:18` 的**声明本身**，任何日志无 `build-exit=0` 串；`g2-build.log`（补单前，11304 B = 549+10755）尾部亦为 Sass 警告、无 `exit` 字样。其余 6 个 `g2b-*.log`（node/node2/buttons/smoke/reverse-fail/reverse-restore）均存在且 `*.log` = 同名 `.raw.out` 合并（+ `.raw.err` 0 B），build 是唯一未合并者。见 **N-01**。

**3. gate-4 反向验证（实测成立）**
- 注入日志 `g2b-reverse-fail.log`（1138 B）：`1 failed`，错误 `控制台/页面错误 1 条（URL: http://127.0.0.1:3199/）：- g2b-reverse-probe`，抛出点 `fixtures\proof.js:41` → **FAIL 且报出探针文本** ✓。
- 还原日志 `g2b-reverse-restore.log`（134 B）：`1 passed (2.5s)` ✓。
- 还原哈希相等：`smoke.spec.js` 当前 `A9FC64BD…6202` = §6.3 注入前 `a9fc64bde39b…6202` ✓（逐字节还原实证）。
- 守卫位置核对：`proof.js:39-42` 的 `if (errors.length > 0) throw` 与失败日志的 `:41` 一致；`consoleGuard` 为 `{ auto: true }`（:44），三份 spec 经 import 生效 ✓。

**4. 四行交付（非空话）**
`prove-it-验收.md` §交付四行 :5—12 齐备：`做了什么` / `测试` / `截图` / `没验证到的`。「没验证到的」:11 实列 7 项且各有归属——性能（无性能基准）、断电/磁盘级恢复、真实 500px 平台（e2e 全程本地假平台 socket）、seq 144 左键主页路径（B12 移交 B02）、详细记录入口实跳（M4 提供 / B14 移交）、§3.3 项 a/c 合并裁定（Q14 待用户）、S5 体检第 10 变异（D7 登记）；并明写「无一属于本批 silently 跳过」。**性能/恢复/真实平台三项均如实列明**，未写「无」、未跳过 PENDING ✓。

**5. P2 实现唯一性（实测成立）**
- Grep `testInfo\.title` 于 `tests/e2e` 全目录：**2 命中，均在 `fixtures/proof.js`**（:6 注释、:23 代码）；按派单 glob `tests/e2e/*.spec.js` 为 **0 命中** ✓。
- 三份 spec 仅 import：smoke `:1`、visual `:9`、interaction `:9`（`{ test, expect, shot }`）；`console`、`afterEach` 在 `*.spec.js` 中 **0 实现命中**（仅 3 行指路注释）✓。
- 实现只在 `proof.js`：`SN` Map（:15）、`specName()`（:17）、`shot()`（:19—26）、单一 `test.afterEach`（:48—50）；interaction 的 6 处 `shot()` 为调用非实现 ✓。
- **afterEach 断言数组为空的守卫仍在**：`proof.js:39—42` `errors.map(...)` / `throw new Error(控制台/页面错误 ${errors.length} 条 …)`，配合 `:35` 排除 `Failed to load resource` 前缀、`:37` pageerror 全收，与 G1 两审版本逐字一致 ✓。

**6. §5 S1—S6 与 SUP-01…15 勾选的证据支撑**
- 逐项核到可实测锚点：S1 → `^test(` 276 = `pass 276` ✓；S2 → 直接读 `b3-verify-readers.log:52` = `PASS ZERO-READER keys=308` ✓；S3(b) → `SourceButtons.vue` 内 `homepage_404|identity_pending` Grep **恰 1 行**（:79 KIND 声明）✓；S6 → AGENTS.md Grep `^` 计数 **98 行**（≤100）+ 规则表表头 `:90` + 5 行 `:92—96` ✓；S4/S5 证据锚点为 B1 报告、`tidy-block-rescan.*`、D12（`tidy-b2-report.md` §8.5）、D7 登记，文件均在（见 N-04、N-05）。
- **SUP 只证载体完好、不得提前宣称已验收**：`prove-it-验收.md` :45 标题明写「逐条 ✅；断言随各自批次验收，**本批不提前宣称功能验收**」，`tidy-g2-report.md` §三 :48 重复该边界；SUP 表 :51—61 十行覆盖 SUP-01…15，证明列全为「账目原文/断言未动、承载键在账」；`verify-decision-ledger.mjs`（4531 B）源码含 `wantIds` 15 项、末行 `PASS DECISION-LEDGER（${blocks.length} 项）`、D2/D3/D3b/D4/D5 检查均在。git 面实测 `rules.jsonl` / `DECISION_LEDGER.md` / `SCHEDULE.md` / `02_现行规则原件_已修正/` 零改动 → 载体未被削弱，勾选**未越界** ✓。
- 三处措辞张力见 N-04（S3 作用域、S5 ✅ 与 9/10、§一 尺寸表），均为记录层、非证据缺失。

**7. git 面与授权范围（实测成立）**
本轮授权变化限于 `proof.js`（untracked，B2 起）、3 份 spec（smoke M、visual/interaction untracked 自 B2）、`screenshots/`（27 PNG）、`prove-it-验收.md`、`tidy-g2-report.md`、`g2-*/g2b-*` raw/log、`readers.md`、各批报告与评审文档——与 `git status --short` 实测 untracked 列表一致；`src/` **本轮零新增改动**（6 个 M 全为 G1 tidy 基线，track 列表与 G2 开工前一致，20 项零新增）；`ledger/fill/矩阵` **零改动**（`git status --short -- ledger/ tools/ artifacts/B03/fill.json` 仅 `M ledger/README.md`、`?? tools/verify-readers.mjs`，均为 G1 既有）✓。

## 三、阻断项

**0**。

## 四、非阻断项

- **N-01（记录层证据错指，须在拆新主干前更正，请二审重点复核）**：`prove-it-验收.md` :18 gate-1 证据列 `g2b-build.log`（末段 build-exit=0）与 `tidy-g2-report.md` §6.2 :84 同名引用，实测该文件**不存在**；`build-exit=0` 串在全仓日志中亦**不存在**（仅见于该声明本身）；四行「测试」:9 的「以上均为…复跑结果（`g2b-*.log`）」对 build 不成立。**实测判定**：build 本身成功且可复现——`g2b-build.raw.out` 末段 `✓ built in 3.50s`、`.raw.err` 无 error，且 `g2b-*.raw.out/.err` 已在 §6.4 :99 登记为可入库证据，故 gate-1 的**实质（exit 0）与证据实体俱在**，缺陷限于引用名与标签（记录层，类比 G1 二审 SN-01 措辞须如实，不阻断）。**修法**：把 gate-1 与 §6.2 的证据改指 `g2b-build.raw.out`（末段原文 `✓ built in 3.50s`）/ `g2b-build.raw.err`，或按其余 6 个 g2b 命令同法生成合并 `.log`；同时删除非原文标签 `build-exit=0`、把四行的 `（g2b-*.log）` 收窄为 `g2b-*.raw.out/.err`。不得凭空补写 exit-code 行。
- **N-02（277/276 口径）**：预置单 §4 :138 写 277（M3 时点）；实测 `^test(` 计数 276、`g2b-node2.log` `tests 276 / pass 276 / fail 0`、派单亦为 276 → 277 当前树不可复现。报告按实测 276 并明写「出入处留一审/二审对预置单原文复核」，本席独立复算确认 276，预置单原文未擅改，成立；建议把该出入在报告内做成显式登记行，而非散落在两处注中。
- **N-03（P4 抽 3 张人工核对未由本席执行）**：预置单 P4 :69 / §4 gate-3 要求「抽 3 张实际打开看，与断言态一致」，`prove-it-验收.md` :20 声明「执行席无图像查看工具，按 P4 归一审/二审现场执行」。本席尝试打开 3 张（s1/s4/s6）均被导向 `ViewImage`，该工具在本会话不可用 → **该项仍未完成**。程序级已核 27/27 签名 + 1280×720 + 字节 >0，但不得以程序核替代 P4 的人工目检；请二审或主控现场补齐并留痕，或书面裁定替代口径。
- **N-04（§5/§一 三处措辞口径）**：① S3 :38「`grep -n "homepage_404\|identity_pending"` 恰 1 行」未标作用域——实测仅 `SourceButtons.vue` 为 1 行（:79），全 `src/` 为 4 行（`faults.js:12` `HOMEPAGE_FAULT_KIND`、`probe-verdict.js:19` `'not_homepage_404'`、`006_account_health_columns.sql:9` DEFAULT），按方案 §3.3 Q5 跨层不合并属不同层、不构成重复表示，建议勾选补「限 SourceButtons.vue」。② S5 :40 判据（预置单 §5 S5 :176）为 10/10，报告标 ✅ 而实测 9/10，第 10 项为工具选点失当（D7 登记）且已在四行「没验证到的」如实列出、G1 两审已收口，建议状态改「9/10 + D7 已登记」以免勾选强于证据。③ `tidy-g2-report.md` §一 :13—18 六步尺寸表与 :21「5544—25224 B 区间」为补单前快照（§6.2 :87 说明旧截图整目录删除后重跑生成），实测当前 27 张 min `5544` / max `25183`（上界差 41 B），建议给 §一 标注「补单前快照」以免误读。
- **N-05（工具受限与未复跑项）**：本会话 Bash 全部被拒、PowerShell 部分 cmdlet（`Select-String`、脚本块、`[IO.File]::ReadAllBytes`、`git -C`、`git check-ignore`）被拒；`node tools/verify-decision-ledger.mjs`、`node tools/verify-readers.mjs`、`核查R275.py`、Playwright 均**未现场重跑**（前者仅核工具源码与 `wantIds` 15 项，后者以直接读取 `b3-verify-readers.log:52` 末行替代）；`g2b-node.log` 首轮 274/2 仅核到 `bad port` 尾段、未全量计数；`git diff` 逐字全文未取（仅 `--stat` / `--numstat` / `--name-status` / 单文件 diff）。另 PS 5.1 `Measure-Object -Line` 对 AGENTS.md 返回 44、对两份报告返回 42/52，与 Grep `^` 计数 98 及 Read 行号不符，属 PS 计数差异，**不采信**，AGENTS.md 行数以 Grep 实测 98 为准。

## 五、五项最高要求逐条判定

1. **功能完整 — 不违反**：`^test(` 独立计数 276 = `g2b-node2.log` `tests 276 / pass 276 / fail 0`，seq 覆盖零变动（spec 标题逐字未改、本轮唯一 tracked 净变化为 smoke.spec.js 2 行）；build/276/20/1 四条末段、gate-4 三段、27 张截图均可由现存产物复现（build 经 `g2b-build.raw.out` 复现，引用名缺陷见 N-01，属记录层，不改变可验证性）。
2. **模块化 — 不违反**：守卫与截图设施同属 `tests/e2e/fixtures/proof.js` 单一夹具层，三份 spec 仅 import 与 6 处纯观测 `shot()` 调用；`src/` 本轮零新增变化，依赖方向 spec → proof / m3-env 不变，领域可脱离 UI 测试结构未被触碰。
3. **禁止补丁套补丁 — 不违反**：收口补单把 3 处 slug/afterEach/序号/目录重复实现收敛为 proof.js 1 处（根因修正，非新增旁路、兼容层或后置迁移）；gate-4 注入 1 行已逐字节还原（SHA256 实测相等）、无残留；`g2b-node.log` 首轮 flaky 复跑即绿且已登记，未以兼容层遮掩。
4. **禁止给不存在的东西加判定、校验 — 不违反**：本轮未新增判定、校验、公开面、不可达分支或回退；`SN` Map 按 `testInfo.file` 分文件计数是截图序号语义本身，非防御式冗余；SUP 勾选只证载体完好、明写不提前宣称功能验收；B3/B5 不机械造空行。
5. **必须留下良好的修改空间 — 不违反**：同一截图事实由 3 处表示收敛为 1 处，后续改目录/命名只动 proof.js；KIND 2 键在 `SourceButtons.vue` 仅 1 处声明（实测 1 行）；本轮唯一 tracked 净变化为 smoke.spec.js 的 import + 1 行注释，牵涉面最小。

## 六、结论边界

- 本结论**仅覆盖 G2 prove-it 验收的本轮内容层与证据面**；M3、tidy B1—B5、G1 两审结论按 AGENTS.md §7.1 与 `tidy-g1-二审-r2.md`（`SECOND_REVIEW_PASS`）沿用，不重审。
- 判据为五项原文 + 审核对原件（预置单 §4/P2/P3/P4、方案 §8.3 gate-6、规则原件），报告自洽不构成判据；**N-01 是报告与实测的不一致，按「以实测为准」如实记录，本席按五项判据判其为记录层缺陷、不升格为阻断**——若主控或二审判定该错指属内容层阻断，可据本席所列实测值改判，本席不自行升降级。
- **不调用二审**；本报告为 G2 一审结论：**PASS，待二审独立复算确认**。gate-6（「PASS 后方可拆分为新主干」）在满足以下条件后成立：N-01 更正完成、N-03 的 P4 人工目检补齐或获书面裁定、N-02/N-04 的登记收口；请二审重点复核 gate-1 证据与 P4 目检。
- 本会话 `ExitPlanMode` / `AskUserQuestion` / `ViewImage` 不可用，Bash 与部分 PowerShell 被拒；所有哈希、字节、PNG 签名/IHDR、日志末段、git 面数据均由只读 Explore 会话（`Get-FileHash` / `Get-ChildItem` / `Get-Content -Tail` / `Format-Hex` / plain `git`）与 Read / Glob / Grep 实测取得，未运行级重跑项已在 N-05 逐条列明。
- **全程只读，未写入、修改或删除任何文件；报告全文在此正文，由主控落盘。**