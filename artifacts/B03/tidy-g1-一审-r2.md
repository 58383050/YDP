FIRST_REVIEW_PASS

## 一、审核身份与对象

**审核身份**：G1 一审 r2（内容层复审），与作者不同会话的只读审核；范围为**本轮内容层改动**（4 份文件 + 合规面），其余结论沿用 G1 一审。判据 = 项目最高要求（五项原文照抄）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对原件：判据为 `ledger/rules.jsonl` seq 原文与 `tidy-remediation-plan.md` 方案文字，**不是整改报告自洽**；报告与实测不一致时以实测为准。

**审核对象**：二审 `SECOND_REVIEW_FAIL`（`artifacts/B03/tidy-g1-二审.md`）两项阻断 SR-TIDY-G1-B01（`tidy-evidence.md` 4 处规则 ID/seq 错配 G-CAND-159/169/183/184）、SR-TIDY-G1-B02（B4 实施证据未登记）+ SN-01（措辞须如实）、SN-02（登记原始捕获文件）→ 执行席产出 `artifacts/B03/tidy-g1-整改.md` → 本轮复审。

**实测 HEAD**：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（与 G1 一审一致，未变）。

**四份文件哈希 / 字节**（SHA256 全部复现派单值）：

| 文件 | 字节 | SHA256 |
|---|---|---|
| `artifacts/B03/tidy-evidence.md` | 7725 B | `3A9F033E6FB610C32731A1B4E53CAAE6124B25985303EC870E7F72DCCF46B5F3` |
| `artifacts/B03/tidy-b2-report.md` | 17322 B | `148ECBEDAC7019A4C99193F5C7FF3F2355046FEEFDA472A3E62EAA1E607A4DA3` |
| `tests/e2e/fixtures/proof.js` | 1357 B | `692C281AF88380F88D950F6FF35BEDDBC84D0E684631D571DCA8C3FB31DCC55B` |
| `artifacts/B03/prove-it-tidy-接入-预置.md` | 12386 B | `DA116E8641AAE6BD89F6EB17A30AEB23FD9362A4A1FA11179546BE1672063B0F` |

**git 面**：`git diff HEAD --stat` = **20 files changed, 99 insertions(+), 1931 deletions(-)**，与 G1 一审完全一致 → 本轮无新增 tracked 改动；`git status --short` = 20 tracked（16 M / 4 D）+ 39 untracked，新增 untracked 仅 `tidy-g1-一审.md` / `tidy-g1-二审.md` / `tidy-g1-整改.md` 三份评审文档，属证据类，非产品面。

**工具边界**：本会话 Bash / PowerShell / DeferExecuteTool 在非交互模式被拒（permission prompts 不可用）；以上哈希、字节、HEAD、diff-stat 均由只读 Explore 会话 + Read/Glob/Grep 实测取得。

## 二、逐项核查结果

### 2.1 四份内容层改动逐项

**(1) `artifacts/B03/tidy-evidence.md`（7725 B / `3A9F033E…B5F3`）**

- **4 处映射更正与 `ledger/rules.jsonl` seq 原文逐条一致**：G-CAND-159 → seq 152（矩阵第 153 行，R06=A）、G-CAND-169 → seq 162（第 163 行，M04=B）、G-CAND-183 → seq 175（第 176 行，V01=A）、G-CAND-184 → seq 176（第 177 行，V02=B）。更正记录「原值 162/175/176/177 → 更正为 152/162/175/176」与当前 B2 表一致，依据列逐条引 seq 原文；:64 语义归位说明「两个 162 保存失败反馈用例由 G-CAND-159 行移归 G-CAND-169 行、159 行改指 seq 152 落位」与实测标题一致。
- **全表 20 行双向核对成立、键值无新错**：ID→seq 经 `rules.jsonl`、seq→ID 反向唯一，G-CAND 行另对照验收矩阵 CSV 行原文；其余 16 行抽核无误——`BATCH_PLAN.csv` 145/146/180/183/185 → G-CAND-151/152/187/190/192；GM 8 键 565/567/589/590/591/593/570/581；D019:36/42/43 → G-CAND-41/47/48；runner 两族所列唯一 seq 均存在且唯一对应；裁定三 `fill.json notes[13]` 在。:65 自述「核 20 行，改 4 行，其余 16 行键值无误」与实测相符。
- **B4 行覆盖 §3.3 引用键且不复制规则正文**：新增 `## B4（S3-b KIND 常量收拢）` 一行复现 `tidy-remediation-plan.md` §3.3:227 验收锚点两组键（`seq 144/145/152/162/175/176/179/182/184 → G-CAND-151/152/159/169/183/184/187/190/192`；`seq 1019/1020/1023/1026 → F17-UI04-ACCOUNT-COLOR-V01/V02/V05/V09`，四选择项经 `rules.jsonl` 1019/1020/1023/1026 实存）。证据列只写「引用键 → 落位」：`SourceButtons.vue` :79 `const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };`（2 键）+ 9 处替换 :82/:83/:121/:122/:123(×2)/:127/:144/:150 + 四份回归日志 + verify×4 PASS，无规则正文。实测 :79 恰 2 键、九处与方案一致（:144/:150 保留 `homepage_fault` 字面量，§3.3 已明确排除）→ **B02 的合法性由方案文字本身支持**（§3.3:227 明定「实施证据写入 `artifacts/B03/tidy-evidence.md` 对照列（D11，SR-TIDY-P14-B01）」）。
- **更正记录章节 append-only**：`## 更正记录（G1 二审整改一，SR-TIDY-G1-B01；2026-11-07）` 为文件末尾新增章节，无旧更正记录被覆写；:66 声明「验收矩阵 CSV、代码、断言零改动（本更正只落本文件）」。`## 后续批次` :53 补一句说明 B4 本批追加、B3/B5 不机械造空行，属说明性补充而非规则事实改写。注：B2 表 4 行系**原地更正**（非纯追加），见 N-2。

**(2) `artifacts/B03/tidy-b2-report.md`（17322 B / `148ECBED…4DA3`）**

- **§1.2 四行实测字节补齐**：`renamer-subdir.test.js` 8232 / `renamer-rollback-unique.test.js` 12142 / `account-buttons-visual.spec.js` 12103 / `account-buttons-interaction.spec.js` 12261，脚注「为 §8.2 补常量后实测，原表为拆分时快照」——如实区分实测值与快照值，落实 SN-01「措辞须如实」。
- **§8.3（:103）/ §8.7（:127）措辞收窄**：口径统一为「pageerror 全收不变；console error 为排除 `Failed to load resource` 前缀后的范围全收（P4 反向验证口径不变）；不设按 URL/按用例豁免名单」，不再出现绝对化「全收」。
- **§8.8 新增「原始捕获文件登记（G1 二审整改四；证据只增不改）」**：登记 `b2c-buttons.raw.out`(5213 B) / `.err`(0 B)、`b2c-smoke.raw.out`(134 B) / `.err`(0 B)，含 19 passed / 1 failed、唯一失败为 #162 abort 注入的 `Failed to load resource: net::ERR_FAILED`、smoke 1 passed，写明保留决定「保留为守卫收窄前捕获力的原始证据…只增不改」（SN-02 落实）。
- :104 说明预置单 §1 P1 第 1 条同步 1 行并注明「预置单原件该行的同表述属内容层，本批未动」，与实测一致。

**(3) `tests/e2e/fixtures/proof.js`（1357 B / `692C281A…C55B`）**

- **仅 :15 注释行收窄，零代码改动**：guard 条件 `m.type() === 'error' && !m.text().startsWith('Failed to load resource')` 与 `page.on('pageerror', (e) => errors.push(e.message))` 与 G1 一审逐字一致；全文 27 行，无新增判定、分支或回退。

**(4) `artifacts/B03/prove-it-tidy-接入-预置.md`（12386 B / `DA116E86…3B0F`）**

- **§1 P1 第 1 条（:35）仅该一句收窄**为同一口径：「console error 判红排除浏览器网络资源类（`Failed to load resource` 前缀——该类失败反馈由各用例功能断言覆盖），pageerror 全收、console error 为排除该前缀后的范围全收（P4 反向验证口径不变）」。
- 四处旧绝对化措辞在该文件零残留；限定四份现存文档的全仓 Grep 均无旧措辞，仅存在于整改报告引文与二审批评文字内。
- 「仅一行变化」由三重印证：G1 一审实测该处 diff `2 ±`、当前 :35 逐字、旧措辞零残留（本会话未取得新的逐字 `git diff`，见 N-3）。

### 2.2 四项闭环判定

| 项 | 判定 | 依据 |
|---|---|---|
| **SR-TIDY-G1-B01** | **已闭环** | 4 处 seq 归位与原件逐条一致；20 行双向核对成立、键值无新错；更正记录为新增 append-only 章节且完整保留原值→更正为→依据。 |
| **SR-TIDY-G1-B02** | **已闭环** | B4 行落在既有 D11 载体（方案 §3.3:227 明定），覆盖两组引用键、不复制规则正文；:53 说明 B3/B5 不机械造空行。 |
| **SN-01** | **已闭环** | 4 行实测字节 + 3 处措辞收窄 + `proof.js:15` + 预置单 :35，口径单一且如实。 |
| **SN-02** | **已闭环** | §8.8 登记 4 份原始捕获文件的字节数、内容要点、19/1 事实、`net::ERR_FAILED` 与保留决定。 |

### 2.3 合规面（派单第 5 项）

- git 面仍 **20 tracked items**（16 M / 4 D），无新增 tracked 改动；
- `src/` / `tests/` 逻辑**零新改动**（仅 `proof.js` 注释行）；
- `ledger/rules.jsonl`、`ledger/BATCH_PLAN.*`、`ledger/SCHEDULE.*`、`artifacts/B03/fill.json`、`BATCH_TABLE*`、验收矩阵 CSV 均不在 diff → **零改动**；`fill.json` 判定字段本轮未动，未触发额外内容层回审。

**沿用 G1 一审（本轮未重跑、仍有效）**：13 文件 < 20000 B；67 块守恒（27+20+20 + smoke 1）；KIND 2 键 / 9 处替换；`repair.js` 5 键零读者；D12 `createdNewDir` 3 处；`readers.md` 58 行；`AGENTS.md` 98 行 / 规则表 5 行 / 6 段权威原文；回归 `b4-node.log` 276/276、`b4-buttons.log` 20 passed、`b4-smoke.log` 1 passed、`b4-build.log` exit 0、verify×4 PASS。

## 三、阻断项

**0**。SR-TIDY-G1-B01、SR-TIDY-G1-B02 均已闭环；本轮未发现新的内容层阻断项。

## 四、非阻断项

- **N-1 行号锚点漂移**：B2 表 6 处行号与本次实测差 +2/+4——G-CAND-151 `:58/:172`→`:60/:174`；152 `:76/:129`→`:78/:131`；187 `:126`→`:130`；190 `:173`→`:177`；192 visual `:210`→`:214`、interaction `:153/:184`→`:155/:186`；裁定三 `:41`→`:43`；另 5 处精确（`:91/:107`、visual `:84`、`:95`、interaction `:131`、runner-core `:10`）。所有引用**标题与实测 test 标题一致**；载体 :40 已声明「行号为 B2 时点定位参考；后续漂移以 test 标题为准（Q3 口径）」，且本轮未改动任何行号 → 属沿用 B2 时点锚点，**非本轮新错、不阻断**。
- **N-2 原地更正性质**：4 行 B2 表系表内更正而非纯追加（「证据只增不改」的字面例外）。但更正记录完整保留原值、冻结的验收矩阵 CSV（SHA256 `85bbd370…b5f3`）字节未动、载体为非权威对照（D11）、更正记录本身为新增章节无旧记录被覆写 → 无证据灭失，不构成补丁套补丁，记为观察项。
- **N-3 工具受限边界**：本会话 Bash / PowerShell / DeferExecuteTool 在非交互模式被拒（permission prompts 不可用），未能重跑 `node tools/verify-*.mjs`、逐字 `git diff`、Playwright；所有哈希/字节/HEAD/diff-stat 由只读 Explore 会话 + Read/Glob/Grep 实测；「预置单仅一行变化」由一审实测 diff、当前逐字、旧措辞零残留三重印证，未取得本轮新的 `git diff` 逐字输出。

## 五、五项最高要求逐条判定

1. 功能完整 — **不违反**：4 处 seq 归位 + B4 行补齐 §3.3 两组引用键后，B2 表 20 行 ID↔seq 双向唯一、无丢 seq 覆盖，回归证据（276/276、20 passed、1 passed、exit 0、verify×4 PASS）沿用一审且未因本轮改动失效。
2. 模块化 — **不违反**：本轮零产品代码/测试/工具逻辑改动，仅证据载体与报告文字；`proof.js` 仅注释行，守卫条件与 pageerror 行字节不变；依赖单向、领域可脱离 UI 的结构未被触碰。
3. 禁止补丁套补丁 — **不违反**：4 处错配在既有 D11 载体原地归位并附更正记录保留原值，属根因修正而非新增覆写/旁路/兼容层；B4 行落在方案 §3.3:227 明定的既有载体、未新建补缀文件，无后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验 — **不违反**：本轮未新增任何判定、校验、公开面、不可达分支或回退；B4 行只做「引用键→证据落位」对照、不复制规则正文；:53 明定 B3/B5 不机械造空行，恰为该原则的体现。
5. 必须留下良好的修改空间 — **不违反**：更正记录单一处保留「原值→更正为→依据」，同一事实不在多处重复表示；B4 行复现 §3.3 引用键为 D11 对照职责且方案明定，非重复事实；措辞收窄在 4 份文档各 1 处、口径单一（排除前缀后范围全收 / pageerror 全收 / P4 口径不变），未扩散。

## 六、结论边界

- 本结论**仅覆盖本轮内容层改动**（4 份文件 + 合规面），其余沿用 G1 一审；按改动层判定，本轮 `fill.json` 判定字段、`ledger/`、`BATCH_PLAN.*`、`tools/` 逻辑、表格原文列均未动。
- 判据为 `ledger/rules.jsonl` 原件与 `tidy-remediation-plan.md` 方案文字（审核对原件），非整改报告自洽；`tidy-evidence.md` 为非权威对照载体（D11），不作新权威；冻结的验收矩阵 CSV 字节不动。
- 本会话工具受限（N-3），结论以只读实测为准，不含运行级复跑证据；行号锚点按 Q3 口径以 test 标题为准。
- **不调用二审**；本报告为 G1 一审 r2 结论：**待二审确认**。