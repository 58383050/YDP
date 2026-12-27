# CLOSING-32 整改 r18（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r18.md`，只处理其 **F-12** 的两项反例与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

口径来自用户 2026-12-09 熔断裁决：**账号 404/停用后的定期探活中，只要页面出现维护/不可用提示，一律判不确定（不恢复），不再从维护/不可用提示中抠接稿例外。**

本轮写入：实现 1 个（`src/server/account-health/page-identity.js`）；用例 4 个（新增 `tests/unit/account-health/155-notice-fail-safe.test.mjs`，取代已删除的 `155-notice-attribution.test.mjs`；扩 `tests/unit/account-health/155-page-failure-notice.test.mjs`、`tests/integration/b03/155-homepage-notice-vocabulary.test.mjs`、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs`）；三份账目（`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`）；本报告与 `rows-update-r18.json`、`build-rows-update-r18.py`、`contract-snapshot-rem-r18.json`、`_repro-r18-review.ps1`、`_repro-r18-matrix.mjs`、`rem-r18-*.log`。

## F-12 的两项反例与根因

| 独立样本 | 期望 | 整改前实际 | 根因 |
| --- | --- | --- | --- |
| `siteMaintenanceQueuedRequests`：`Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.` | 复检 | `success / active / 0` | r17 版 `startsNewClause()` 用「服务名词后面还能接什么」判新子句：逗号后 `work` 的下一词是 `will`，本可判新子句，但末句 `words.slice(index + 1).some(isServiceNoun)`（原 `:153`）因更远处还有 `requests` 而否决切分，补语保留为 ` for maintenance, work will resume after we process queued requests`，`head=work`，告示被归给画师 |
| `siteCoordinatedApiMobileBrowser`：`Temporarily unavailable for API, mobile, and browser requests. Please try again later.` | 复检 | `success / active / 0` | `headsModifierChunk()` 只认「紧邻名词」或「后面紧跟并列连词」的接口词：`API, mobile, and browser requests` 里 `api` 的后继词是 `mobile`（逗号在 `wordsOf()` 里已被丢弃），两个条件都不成立，唯一接口词位于首个逗号前的并列块首项时证据丢失，`head=requests`、`namesInterfaceTarget=false` |

两项同属一条链：`page-identity.js` 告示归属 → `probe-verdict.js:98`（`isNormalHomepage` 不通过即 `not_normal_homepage`）→ `probe-runner.js` 恢复账号或保持停用。

两例的控制组（`after we clear the queue`、`for API and browser requests`）整改前即正确，说明缺口正是这两处补语判据本身。

**本轮按用户裁决取消整条归属判定**：这两例不该靠「补语里接口词的语法位置」区分，而应回答一个更简单的问题——页面有没有出现维护/不可用提示。有即不确定，补语说什么都不改变结论。

## 红态（先于实现，实际运行输出）

用例先改、实现未动时：

- `node --test --test-concurrency=1 tests/unit/account-health/155-notice-fail-safe.test.mjs tests/unit/account-health/155-page-failure-notice.test.mjs` → 退出 1，`tests 16 / pass 10 / fail 6`。首两项断言即 r18 的两项反例：`queuedRequests` 实测 `success`、期望 `uncertain`；`apiMobileBrowser` 实测 `success`、期望 `uncertain`（`rem-r18-red-unit.log`）。
- `node --test --test-concurrency=1 tests/integration/b03/155-homepage-notice-vocabulary.test.mjs tests/integration/b03/155-saved-homepage-maintenance.test.mjs` → 退出 1，`tests 8 / pass 6 / fail 2`：`illustrationCommissions` 与 `customCommissions` 实测 `success`、期望 `uncertain`（`rem-r18-red-integration.log`）。
- 同期失败项还有「接稿措辞不再作为维护告示的例外」「无主语的不可用提示不再按接稿措辞放行」等：它们断言的是裁决后的统一口径，整改前因接稿例外而放行。

## 修复

**`src/server/account-health/page-identity.js`（告示判定的唯一实现点）**

1. **删除归属判定整条链**：`CLIENT_SCOPE`、`FOR_COMPLEMENT`、`ARTIST_SERVICE_NOUN`、`AMBIGUOUS_NOUN`、`INTERFACE_WORDS`、`wordsOf()`、`isServiceNoun()`、`PP_PREPOSITION`、`MODIFIER_JOIN`、`startsNewClause()`、`clauseComplement()`、`headsModifierChunk()`、`namesInterfaceTarget()`、`isArtistScope()` 全部移除（7 个私有函数与 7 张词表/常量）。这些函数只服务「告示说的是站点还是画师的接稿状态」，裁决后不再需要。
2. **`pageUnavailable()` 只回答两族**（`:106-108`）：主语是当前文档（`DOCUMENT_UNAVAILABLE`，`:89-95`），或无主语独立告示（`SUBJECTLESS_UNAVAILABLE`，`:99-102`）。命中即判不确定。
3. **无主语告示不再捕获补语**（`:99-102`）：r17 的 `([^CLAUSE_BREAK]*)` 捕获组与后续补语解析一并删除，正则只回答「这一句是不是在报不可用」。子句边界（`:83`）保留：`This page shows my work; requests are unavailable` 的 `unavailable` 仍属于后一子句，不归给 `This page`（审核 r11 反例）。
4. **账号本人作主语的句子不在此族**：`I am currently unavailable for commissions`、`My commission page is temporarily unavailable` 的子句起点不是状态词，仍是资料内容（`155-notice-fail-safe.test.mjs:94`、`155-normal-homepage-structure.test.mjs:343` 守卫）。
5. 文件由 280 行 / 15533 B 降到 163 行 / 8463 B；`isNormalHomepage` 由 `:238-249` 上移到 `:121-132`，三份账目的锚点同步。

**已知取舍（裁决的直接后果，如实登记）**：资料正文若以无主语形式写接稿状态（`Temporarily unavailable for commissions.`），探活期间会一直判不确定、保持停用并继续复检；只有主语是人的写法（`I am currently unavailable for commissions`）仍恢复。这是「不误恢复优先」的代价：复检排程不清零（`nextDueAt` 非 0），措辞消失后的下一次探活即可恢复。按 G-CAND-155「证据不足时保持不确定」与 2026-12-09 裁决，此处不另设例外。

## 可运行复现（`review-r18.md` 原脚本）

`artifacts/closing-32/_repro-r18-review.ps1` 即审核 r18「可运行复现」段的原样脚本（真实停用路由、回环 HTTP、逐例独立临时库、30 天推进、访问已保存主页 `/users/123`），退出 0，`tests 5 / pass 5 / fail 0`（`rem-r18-repro-review.log`）：

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `siteMaintenanceQueuedRequests` | 复检 | `uncertain / disabled / 1703196800000` |
| `siteMaintenanceQueueControl`（`clear the queue`） | 复检 | `uncertain / disabled / 1703196800000` |
| `siteCoordinatedApiMobileBrowser` | 复检 | `uncertain / disabled / 1703196800000` |
| `siteCoordinatedApiBrowserControl` | 复检 | `uncertain / disabled / 1703196800000` |
| `artistDiscordServerIconDesignControl`（画师接稿措辞） | 复检 | `uncertain / disabled / 1703196800000` |

> [!IMPORTANT]
> 与 `review-r18.md` 脚本的唯一差异是最后一项的期望：r18 脚本沿用 r17 口径把它记为 `success`，用户 2026-12-09 裁决已推翻该口径（页面出现不可用提示即不确定）。**原样运行 r18 脚本会在该项如实失败，属期望口径变更，不是回归。** 同理，`review-r17.md` 脚本、`_repro-r13/r14/r15/r17-matrix.mjs` 中所有「接稿措辞判恢复」的期望都已失效，见下节。

## 同类排查与定向复验

- 自查矩阵 `_repro-r18-matrix.mjs`（只走公开分类入口）：57 例，`BAD=0`（`rem-r18-matrix.log`）。覆盖 r18 两项反例与各自控制组、维护告示的词汇谓语（`resumes`/`returned`/`will resume`/`the site will be back`）、并列项（`API, mobile, and browser`、`browser and API`、`REST, GraphQL and gRPC`）、介词短语（`to our server`、`from this network`、`from Discord servers`）、全部接稿措辞（`commissions`/`custom illustration commissions`/`detailed, full color portrait commissions`/`commissions, orders and trades`/`to new clients`/`while I …`/`requests from new clients`/`PORTRAIT requests`/`Discord server icon commissions`/`Discord server icon design requests`/`API icon design requests`）、当前文档作主语的四类、原因与时段补语、`access denied`、子句边界（分号/冒号后另一主语）、隐藏告示不参与判定，以及账号本人作主语的五个正向守卫。
- 历史矩阵逐条核对（均为「接稿措辞放行」的旧期望，被裁决推翻，无其他差异）：`_repro-r17-matrix.mjs` 22 项（`BAD=22`）、`_repro-r15-matrix.mjs` 34 项、`_repro-r14-matrix.mjs` 23 项、`_repro-r13-matrix.mjs` 12 项，逐行 `FAIL ... (expected success)` 全部是接稿措辞样本，无一条是维护/错误页样本。这些脚本是各轮的历史证据，按「证据只增不改」保留原样，不再作为本轮判据。
- 定向串行：`tests/unit/account-health`（9 文件）＋`tests/integration/b03`（34 文件），共 43 个文件，退出 0，`tests 217 / pass 217 / fail 0`（`rem-r18-targeted.log`）。
- 无残留引用：`src/`、`tests/`、`tools/`、`ledger/` 内已无 `155-notice-attribution`、`isArtistScope`、`namesInterfaceTarget`、`headsModifierChunk`、`startsNewClause`、`clauseComplement`、`INTERFACE_WORDS`、`ARTIST_SERVICE_NOUN`。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3285 / pass 3284 / fail 0 / cancelled 0 / skipped 1`，`800991.7699 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 8463 B，四份用例 5802 / 15508 / 9935 / 18722 B |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。运行使用 Node v24.21.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`（本机 127.0.0.1:7897 代理，未清除时 b12 出网用例会经代理失败）。

两条环境事实，均为本机状态、与本轮改动无关，按实登记：

- **`rg` 不在默认 PATH**：首次全仓运行在 `artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 报 `spawnSync rg ENOENT`（`tests 3285 / pass 3283 / fail 1`，`rem-r18-full-test.log`）。该用例第一条语句就调 `execFileSync('rg', …)`，异常发生在任何断言之前；补上本机已有的 `C:\Users\24964\.cache\codeartsdoer\bin`（ripgrep 14.1.1）后单文件复跑通过，再按同一命令全仓复跑得上表 0 fail（`rem-r18-full-test2.log`）。同一模式用 PowerShell 等价核对为 0 命中，`src/server/download/occupancy.js` 存在。
- **唯一跳过项**为 `r5 B1 监听不过：不发起探测、整口不合格`：候选口 7911—7918 被本机 verge-mihomo 代理内核占用，环境不可构造（日志内含该诊断行），与基线一致。

## 账目

- `rows-update-r18.json`（`build-rows-update-r18.py` 生成，幂等：判据段已换新、锚点已新、r18 证据已登记即跳过）→ `apply-rows.py rows-update-r18.json` 同步写回 `artifacts/B03/fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（556 行，数据 555 行），再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165）。`loc`/`plan` 里转述该判据的整段（从「无主语告示后接账号主人的服务范围」到「原因与时段补语说的是当前页面」）改写为「补语不参与判定——用户 2026-12-09 裁决：…页面只要出现维护/不可用提示一律判不确定，不再从这类提示里抠接稿例外…」，`ev` 追加 F-12 r18 的单元与集成用例、两项反例与用例更名。
- 锚点：`isNormalHomepage` 由 `page-identity.js:238-249` 上移到 `:121-132`，三行 `loc` 同步；`fill.json`、`rule-table.md` 与矩阵中已无 `238-249` 残留。
- 三载体逐字段核对（脚本实跑）：`fill.json` 与 `rows-update-r18.json` 的 `id`/`loc`/`plan`/`ev`/`status` 全等；CSV 三行含同一文本与锚点；`rule-table.md` 含新判据与 `155-notice-fail-safe`，无旧锚点。B03 分布不变（151/30/15）。
- 归属快照：`contract-snapshot-rem-r18.json`，521 模块、seq 373/30、31 个状态持有者，与 r17 快照逐模块比对只有 `page-identity.js` 的 `bytes` 变化（15533 → 8463），导出面、import 边与状态持有者不变。

## 五项逐条表态

1. **功能完整**：两项反例各有可运行证据——单元 `tests/unit/account-health/155-notice-fail-safe.test.mjs:49`（`queued requests` 与 `clear the queue` 控制组）与 `:63`（`API, mobile, and browser` 与 `API and browser` 控制组），集成 `tests/integration/b03/155-homepage-notice-vocabulary.test.mjs:125,133`（真实停用链：回环 HTTP、临时库、30 天推进、访问 `/users/123`、状态与复检断言）；`review-r18.md` 原脚本 5/5（`uncertain / disabled / 非 0 复检`）；自查矩阵 57 例 `BAD=0`。seq 148/156/158 的 `ev` 已登记本轮用例；G 行终态仍随全批次收口第二段执行。
2. **模块化**：只改 `page-identity.js` 一个模块内部的私有判据，删除的全是私有辅助函数（无一导出），导出面仍为 `isNormalHomepage` 与 `confirmHomepageIdentity`；无新增 `extends`、模块或状态持有者（快照 31 个不变），`pageUnavailable()` 是纯函数（文本 → 布尔），不碰外部状态。依赖方向未变：仍只消费 `pixivUserVerdict` 与 `html-document.js` 的两个公开导出。单文件 8463 B < 20000 B。
3. **禁止补丁套补丁**：不是给 r17 的两处判据再叠一层例外，而是按裁决删除整条归属判定链（7 个私有函数与 7 张词表/常量），页面告示只剩一处权威实现 `pageUnavailable()`；没有覆写、旁路或兼容层，旧分支已不存在而非被遮蔽。账目是判据转述改写与证据追加，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：删除后无任何无调用方的函数（已核 `src/`、`tests/`、`tools/`、`ledger/` 无残留标识符）；`pageUnavailable()` 只被 `isNormalHomepage` 调用一次，两族正则各只回答一个问题，无不可达分支、无「以后可能」的回退；平台与 UID 仍由上层传入，本模块不重复解析。
5. **必须留下良好的修改空间**：判据收成两族正则＋一个布尔函数，同一事实只有一处表示——「什么算页面级告示」只在 `DOCUMENT_UNAVAILABLE`/`SUBJECTLESS_UNAVAILABLE` 定义一次，「告示出现即不确定」只在 `pageUnavailable()` 表达一次；将来若某平台需要新的告示写法，只加正则分支，不动调用链。用例侧把原来四份文件里反复出现的接稿放行断言收成一份 `155-notice-fail-safe.test.mjs` 的四个测试块，三份账目文本由 `build-rows-update-r18.py` 单点生成、三载体一次同步。
