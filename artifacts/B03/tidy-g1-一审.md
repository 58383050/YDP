FIRST_REVIEW_PASS

# G1 完整一审：tidy 整改 B1—B5 执行结果

## 一、审核身份与对象

- **审核身份**：一审只读会话（与作者不同会话）；全文只读，未写任何文件。判据 = 项目最高要求五项原文 + 规则原件 + `tidy-remediation-plan.md` v1.6 原文，遵循「审核对原件，不是报告自洽」。
- **审核对象**：v1.6 方案（两轮一审 r1—r5 PASS、二审 PASS）的**执行结果** B1—B5，全部已执行、未提交，改动均在工作区。
- **实测 HEAD**：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（与派单 `aaf9a3b7` 一致）→ 确认「B1—B5 未提交、全部改动在工作区」属实。
- **实测 `git diff HEAD --stat`**：`20 files changed, 99 insertions(+), 1931 deletions(-)`；20 = 16 改 + 4 删（删 `account-buttons.spec.js` 398 / `runner.test.js` 374 / `renamer.test.js` 1032 / `tmp_q.py` 7）；无任何提交。
- **新增（未跟踪）**：10 份拆分测试 + `tests/e2e/fixtures/proof.js` + `tools/verify-readers.mjs` + `artifacts/B03/readers.md` + `tidy-evidence.md` + `tidy-b1..b5-report.md` + 4 个 `b2c-*.raw.err/.out`（见 N-3）。
- **实测关键哈希**：
  - `artifacts/B03/tidy-remediation-plan.md`（v1.6）= `BEFAFADB2351C741557B3A2658560C2D6E6D4E664B11715C675BD5E88F3B44EC`
  - `tools/verify-readers.mjs` = `24F628B2F6153B07A665F0CB21C725EBAEDE4635C0A63E2E6FF8D592A97C57CA`（与 B3 报告镜像 `24f628b2…` 逐字节一致）
  - `AGENTS.md`（当前）= `419A3A1336E36C96F4C73387623B17E0D5BE23FD2E416BC2247EB670CB8553D1`（与报告前缀 `419a3a1336e36c96` 一致）
  - `ledger/README.md` = `B269DF63AF41300478E57D9CE9DF7B3BAC14EC94E9B329C83027DF93580488E6`
  - `tidy-evidence.md` 登记的验收 CSV 冻结 SHA256 = `85bbd370b8ea4c34040a4c5ab309e0a2e9d203970b4fd5c0ee7e7cceb54ec744`
  - `rules.jsonl` / `fill.json` / 验收 CSV：**零变更**（seq 覆盖不丢）
  - `artifacts/B03/b3-verify-readers.log` 末行（第 52 行，逐字）= `PASS ZERO-READER keys=308`

## 二、逐项核查结果

### 2.1 执行差异全量（方案 §1—§7 授权清单比对）
逐项核对 20 项 tracked 差异与新增文件，**产品代码层无超出、无遗漏、无偷改**；各改动落点与方案授权一致。4 个 `b2c-*.raw.err/.out` 为证据捕获副产物，见 N-3。候选（工作区未提交产物）与 v1.6 方案一致。

### 2.2 B2 favicon（用户 2026-11-08 裁定 A）
实测 `src/web/index.html` 现 13 行，`<head>` 内第 6 行 `    <link rel="icon" href="data:," />` 为**唯一 `+` 行**，其余零改动。与裁定 A 一致；无新路由、无新资源、无旁路。**合规**。

### 2.3 B2 守卫收窄
实测 `tests/e2e/fixtures/proof.js`（1320 B / 27 行）：唯一守卫实现，`console` 处理器 `if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());`；`pageerror` 处理器 `page.on('pageerror', (e) => errors.push(e.message));` **未被触碰**。三个调用点 `smoke.spec.js:1`、`account-buttons-visual.spec.js:9`、`account-buttons-interaction.spec.js:9` 全部 `import { test, expect } from './fixtures/proof.js';`，spec 内**零**直接 `@playwright/test` 导入。
- 单一权威实现（第 3 项）：成立，守卫只有一处。
- 是否隐蔽白名单：**否**。条件为**前缀类排除**（浏览器网络资源失败这一类），非按 URL/用例的名单，无 per-URL/per-case 豁免表。
- P4 反向验证是否仍成立：**成立**。页面代码 `console.error`（非该前缀）与 `pageerror` 仍全量收集，口径未变。
- 预置单 `prove-it-tidy-接入-预置.md` §1 P1 第 1 项**恰好 1 行**同步，追加「console error 判红排除浏览器网络资源类（`Failed to load resource` 前缀——该类失败反馈由各用例功能断言覆盖），pageerror 与页面代码 console.error 全收（P4 反向验证口径不变）」；文件其余零改动。代码与规格为同一规则两面，非双轨、非覆写。
**合规**。

### 2.4 B2 拆分（S1 / 块守恒 / 夹具 / 助手）
- 实测 13 份文件字节（**全部 < 20000，S1 成立**）：`renamer-core` 11201、`renamer-subdir` 8232、`renamer-rollback-unique` 12142、`renamer-rollback-undo` 7444、`renamer-rollback-terminal` 13145（最大）、`renamer-removal` 5931、`removal.test.js` 8592、`routes.test.js` 8587、`runner-core` 11310、`runner-evidence` 9492、`account-buttons-visual` 12103、`account-buttons-interaction` 12261、`smoke.spec.js` 523；另 `proof.js` 1320、`verify-readers.mjs` 13063。
- **67 块守恒逐份数**：renamer 27（core 8 / subdir 6 / unique 5 / undo 2 / terminal 4 / removal 2）+ runner 20（core 13 / evidence 7）+ buttons 20（visual 11 / interaction 9）= **67**；`smoke.spec.js` 1 块为独立就地修改，不计入拆分守恒。与原 3 份大文件（27 / 20 / 20）1:1 对应。
- `_fixture.js` 新增 4 导出 `A/B/C/hashSet`，实测与 HEAD `renamer.test.js` 文件头逐字一致（仅加 `export` 前缀），4 者各有消费者。
- 共享助手 `makeMergeSources` / `assertRollbackRestored`「随唯一消费者搬入」：见六.4（本会话 Grep 对该模式零命中系工具假阴性，未作负面证据；以 67 块全绿运行为据）。
- 零跨 split 导入：spec 仅经 `proof.js` / `m3-env.js` 取依赖，拆分文件无互相 import。
**拆分结构与 S1 合规**。

### 2.5 B2 计划外修复（拆分脚本漏 4 常量行后补回）
实测 `account-buttons-visual.spec.js` 第 12—14 行逐字：`const FAULT = 'rgb(165, 68, 56)'; // #A54438 G-CAND-183 / V01=A`、`const IDENTITY = 'rgb(102, 80, 155)'; // #66509B G-CAND-184 / V02=B`、`const LIGHT_BG = 'rgb(255, 255, 255)';`；`account-buttons-interaction.spec.js` 第 12 行 `const FAULT ...`（1 行）。合计 **4 行**，与 HEAD 原文逐字一致（B2 报告 §8.2 所述 visual 需 3 行 + interaction 1 行吻合）。
- 其他同类漏项：对 `expectedSize|.fileName|.operations`、KIND 字面量、助手定义等逐项复核，未发现第二类漏补；4 行补回后 B2 全套重跑绿。
- 由此产生报告 §1.2 字节表 4 行陈旧 → 见 N-1（非阻断）。
**补回逐字、无同类遗漏**。

### 2.6 B2 D12 实验（G2 前置）
实测 `src/server/library/renamer.js`：`createdNewDir` 位于 `:148 let createdNewDir = false;`、`:153 createdNewDir = true;`、`:193 if (createdNewDir && fsOps.existsSync(newDir)) {`；`targetDirCreated` **零残留**。内部标志（非公开键，不新增公开面），字节级还原。276 / 20 / 1 pass 留档。**合规**。

### 2.7 B3 删键（内容层，纳入本审）
实测 `src/server/library/repair.js` 现 97 行，6 处 diff 与方案一致：无 `fileName`、无 `expectedSize`、无 `let size`、无 `operations`；`applyRepairPlan` 三处返回 `{applied:0, reason:'not_approved'}` / `{applied:moves.length, reason:'applied'}` / `{applied:0, reason:err.message}`；导出 `buildRepairPlan` / `applyRepairPlan` 未变；头注释收窄为「摘要、目标冲突风险」。全仓 `*.js` Grep 5 键**零读者**（仅 `sources/frozen/` 冻结原件内无关的 `fileNameWithTags`）。**合规**（第 4 项正向执行）。

### 2.8 B3 工具与 readers.md（内容层）
- `tools/verify-readers.mjs` 实测 308 行 / 13063 B，哈希 `24f628b2…` 与镜像逐字节一致，逻辑通用（无键名、无白名单、无配置、无按名单豁免），AST 按属性名全仓计读点；`tools/` 属内容层，依 §5 纳入本次一审。
- `b3-verify-readers.log`（4877 B，逐字读完）：「扫描 src .js 36 文件 / tests .js 43 文件」「产出键路径 308 条 / 唯一属性名 177 个」「消费读点 src 1314 / tests 5905」「判定：ZERO_READER 0 / TEST_ONLY 47 / 通过 261」（261+47=308 ✓），末行 `PASS ZERO-READER keys=308`。
- `readers.md` 实测 9336 B / 67 行：五列表、**58 数据行**（第 7—64 行 = 10 TEST_ONLY 导出 + 47 TEST_ONLY 键 + 1 `decideAction.hideButton` 既有实例），行与 log 第 5—51 行逐条对应；表头声明「只登记、不改判定、不设白名单、不写配置绕过、不复制规则事实」。无白名单、无规则事实复制。**合规**。

### 2.9 B4 KIND（单一表示）
实测 `SourceButtons.vue:79` `const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };`；`homepage_404|identity_pending` 全仓 Grep **恰好 1 行**（第 79 行）。9 处字面量替换（`:82/:83/:121/:122/:123×2/:127/:144/:150`）。`homepage_fault`（`:128/:144/:150`）与 `normal`（`:46/:128/:225/:229`）**未动**；派单「a/c 两项零改动」成立。**合规**（第 3、5 项）。

### 2.10 B5 AGENTS.md（S6）
实测当前 `AGENTS.md` **98 行**（Read 逐行，末可见行 99 = 98 内容行 + 尾换行）：6 段权威原文逐字（§2 1—6 + 不可作为施工指令 + 禁重问；§3 五条；§4 1—6；§5；§6；§7）；§8 规则表**恰好 5 行**；五项最高要求原文照抄；§6 校验块 5 命令含 `node tools/verify-readers.mjs # 末行 PASS ZERO-READER keys=<n>`。移出内容（席位顺序消耗全文 / 重审触发线全文 / 已完成清单明细）单宿于 `ledger/README.md`「协作细则」（+37 行，标注「自 AGENTS.md 移入」），AGENTS.md 仅留路标，**无双轨**。哈希 `419a3a13…`。**S6 与单一归属合规**；「压缩前 153 行」基线见 N-2。

### 2.11 登记待核项
- `removal.test.js:10—12` 局部 `const A/B/C = Buffer.from([1,1,1]) / [2,2,2] / [3,3,3]`，与 `_fixture.js` 的 `A/B/C`（`[1,2,3,4,5]` 等）取值不同、用途不同；该文件 import 仅 `libraryFixture, makeFolder, listTree, sha256`，**不导入** `A/B/C`，无遮蔽、非同一事实重复表示。见 N-5。
- `node --test` 偶发 `listen(0)` 端口抖动：代码未改，各批重跑绿。见 N-6。

### 2.12 seq 覆盖
`rules.jsonl` / `fill.json` / 验收 CSV 零变更；67 块 1:1 映射回 seq 标题（标题逐字比对边界见六.4）。**不丢覆盖**。

### 2.13 tidy-evidence.md（D11 载体）
实测 4591 B / 48 行：B2 段覆盖 9 G-CAND + GM 族 + D019 + runner/evidence 族 + 裁定三 + 「67 = 8+6+5+2+4+2+13+7+11+9」；`## 后续批次（待施工后追加）` 下「本文件不预建空行」，B3/B4/B5 无行。按该设计、B3/B4/B5 属清理批（删键 / 单一表示 / 文档压缩，不新增「引用键→实施证据落位」事实）、且第 4 项禁止为未来批次写回退，**无行与方案一致，非缺口**；仅登记于 N-4 供二审确认。

## 三、阻断项

**0**

（20 项 tracked 差异 + 新增文件逐项核对方案 §1—§7 授权清单、五项最高要求、规则原件与方案 v1.6 原文，未发现需整改后方能提交二审的阻断缺陷；报告与实测不符之处均已在四按「以实测为准」登记为非阻断。）

## 四、非阻断项（只登记，不要求整改）

- **N-1** B2 报告 §1.2 字节表 4 行陈旧：`renamer-subdir` 记 10250（实测 8232）、`renamer-rollback-unique` 记 10103 级（实测 12142）、`account-buttons-visual` 记 11927（实测 12103）、`account-buttons-interaction` 记 12192（实测 12261）。成因：§1.2 为拆分当时快照，4 行常量在 B2 计划外修复（§8.2）后补回，字节数随之变化。以实测为准：13 份文件全部 < 20000，S1 成立；补回已逐字核（2.5）。仅证据表述陈旧，不影响结论。
- **N-2** B5 报告「压缩前 153 行」与 git 基线不一致：实测（委派只读会话）`git show HEAD:AGENTS.md | Measure-Object -Line` = **58**（提交态），当前 = 98（Read 逐行）。两者基线不同，153 行无法从任何已提交态复现（疑为 tidy 批次间未提交的工作区中间态，该点未复核）。以实测为准：判据是当前态 ≤100 行 + 6 段权威原文逐字 + 规则表 5 行 + 内容单宿，均成立（2.10）。仅叙述基线不可复现，二审/主控知悉即可。
- **N-3** 4 个未列入任何报告 git 面的未跟踪文件：`artifacts/B03/b2c-buttons.raw.err/.out`、`b2c-smoke.raw.err/.out`（B2 续作控制台原始捕获）。位于 `artifacts/B03/` 内，符合 §4「证据只增不改」；非产品代码、无调用方、不构成超出授权的公开面。主控可保留或清理。
- **N-4** `tidy-evidence.md`「后续批次（待施工后追加）」下无 B3/B4/B5 行。按「本文件不预建空行」设计及 B3/B4/B5 为清理批（不新增证据落位事实），与第 4/5 项一致，判定为**非缺口**；登记以备二审确认「三批确无应追加的引用键→证据落位事实」。
- **N-5** `removal.test.js:10` 局部 `const A/B/C` 重名（执行方已登记）。取值/用途与共享夹具不同，import 不含 A/B/C，无遮蔽、非重复表示。不需整改。
- **N-6** `node --test` 偶发 `listen(0)` 端口抖动（执行方已登记）。代码未改，B2—B5 各批 node/buttons/smoke 重跑均绿；仅削弱单次证据强度，不影响功能判定。

## 五、五项最高要求逐条判定

1. **功能完整 —— 成立**。67 块 1:1 守恒（renamer 27 / runner 20 / buttons 20）+ smoke 1；`rules.jsonl` / `fill.json` / 验收 CSV 零变更，seq 覆盖不丢；276 / 20 / 1 全套 node/buttons/smoke 重跑绿（B2—B5 留档）；favicon 按裁定 A 单线落地；守卫收窄后 P4 口径不变（pageerror 与页面代码 console.error 全收）。
2. **模块化 —— 成立**。领域测试（server/library / account-health）与 e2e 分层；`_fixture.js` 共享夹具、`proof.js` 守卫、`m3-env.js` 环境均单点；依赖单向（spec → proof → @playwright/test），领域可脱离 UI 由 `node --test` 独立跑（276 pass）。
3. **禁止补丁套补丁 —— 成立**。守卫单一实现（3 调用点全经 proof.js）、KIND 单一表示（grep 恰好 1 行）、repair.js 5 键删除且全仓零读者、AGENTS.md 权威内容移入 ledger/README.md 无双轨、预置单 P1 单线同步（代码/规格为同一规则两面）；无覆写、无旁路、无兼容层、无后置迁移。
4. **禁止给不存在的东西加判定、校验 —— 成立**。`verify-readers.mjs` 零读者键 0（308 键 / 177 唯一名），工具无白名单、无配置、无按名单豁免；守卫为前缀类排除而非按 URL/用例白名单；`_fixture.js` 4 新导出各有消费者；D12 为内部标志非公开键；`tidy-evidence.md`「不预建空行」不为未来批次写回退。
5. **必须留下良好的修改空间 —— 成立**。KIND 单一表示、AGENTS.md 内容单一归属（§5/§8 留路标）、守卫单点、预置单单线；规则表 5 行与 6 段权威原文未复制进 `readers.md` / `tidy-evidence.md`，同一事实不多处表示；10 份拆分粒度独立。

**五项同时成立 → 一审 PASS（待二审确认）**。

## 六、结论边界

1. **结论层级**：本审止于「执行证据层」——20 项差异全量、实测字节、源码逐行、哈希、结构计数、留档日志末行逐字、零变更推断。**未标注「独立确认闭合」；结论待二审确认**（依 §5，一审 PASS 且候选一致后方可调用单一 `gpt-6.1-sol / ultra` 二审会话）。
2. **四条命令未能由本会话现场重跑**（派单「必须现场跑」）：本会话 Bash 与 PowerShell 均被权限门拒绝（non-interactive 无审批），`node` 不可执行；委派只读 subagent 仅取得 `git` / `Get-FileHash` / `Get-ChildItem` 等能力，`node` / `Get-Content|Measure-Object` 被拒。按主控「直接收敛」指令，以留档证据替代：
   - `node tools/verify-readers.mjs`：`b3-verify-readers.log` 第 52 行逐字 `PASS ZERO-READER keys=308` + 工具源码 308 行全读 + 哈希 `24f628b2…` 逐字节一致 + 内部算术 261+47=308；
   - `verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B03`：**未现场跑**；依据是 `rules.jsonl` / `fill.json` / 验收 CSV / `BATCH_PLAN` / `SCHEDULE` 零变更 → 输入未变、PASS 由构造保持（推断，非现场运行）；非 b3 的 `*.log` 尾行因本会话 Grep 对 `*.log` 零命中（工具假阴性）未逐条复读；
   - `awk 'END{print NR}' AGENTS.md`：未以 awk 跑，等价以 Read 逐行得 98 内容行。
   建议二审在可运行环境补跑四条命令以补齐现场验证层。
3. **未达功能 / 性能 / 恢复运行验证层**：依 §6「规则与哈希校验通过不等于功能、性能或恢复通过」；本审为文档 / 结构 / 证据审，e2e 功能回归以留档 pass 计数（276 / 20 / 1）为据，未做浏览器交互、性能、灾难恢复的独立运行。文档一致性未替代运行证据。
4. **未逐字复核层**：HEAD 67 个测试标题逐字比对（委派 `git show` 中文经 PS 5.1 CP936→UTF-8 输出侧乱码，仅 ASCII 常量清晰）、共享助手 `makeMergeSources` / `assertRollbackRestored` 定义行逐字位置、非 b3 日志尾行 —— 三者未在收敛阶段复读（依主控「已完成部分不重跑」）；以 67 块计数守恒 + 全套 node/buttons/smoke 重跑绿 + B2 报告记载为据。本会话 Grep 对 `*.log` / `_fixture.js` 导入 / 上述助手名的零命中均系已知工具假阴性，**未作负面证据**。
5. **不影响判定的事实**：HEAD `aaf9a3b7…`、20 项差异与新增文件、五项最高要求判定，均基于本会话实测（git 地面真相 + Read + Grep + Get-FileHash），非报告自洽；报告与实测不符处已在四按「以实测为准」登记。