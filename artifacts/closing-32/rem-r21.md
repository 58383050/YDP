# CLOSING-32 整改 r21（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r21.md`，只处理其 **F-12** 的两个误判（`<head><noscript>` 文本被当成可见告示、`unavailable-alice` 一类连字符账号名被当成告示）与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

口径不变（用户 2026-12-09 熔断裁决）：**账号 404/停用后的定期探活中，只要页面出现维护/不可用提示，一律判不确定（不恢复），不再从维护/不可用提示中抠接稿例外。**

本轮写入：

- 实现 2 个文件：`src/server/account-health/html-document.js`（`noscript` 归入原始文本元素集合）、`src/server/account-health/page-notice.js`（`unavailable` 两族共用一个词尾边界，排除连字符）。
- 用例 2 个文件：新增 `tests/unit/account-health/155-noscript-visible-text.test.mjs`；扩 `tests/unit/account-health/155-page-failure-notice.test.mjs`（连字符账号名 + 紧凑告示对照）。
- 三份账目：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`（seq 148/156/158 的 `loc`/`plan`/`ev` 锚点与措辞；义务段与状态不变）。
- 本报告与 `rows-update-r21.json`、`build-rows-update-r21.py`、`_check-carriers-r21.mjs`、`contract-snapshot-rem-r21.json`、`_repro-r21-review.ps1`（审核原脚本逐字副本）、`_repro-r21-matrix.mjs`、`_noscript-probe.html` 与 `_edge-dump.txt`（浏览器渲染实测）、`rem-r21-*.log`。

## 两个误判、根因与修法

| 误判 | 整改前实测（审核 r21 / 本轮红态） | 根因 | 修法 | 落点 |
| --- | --- | --- | --- | --- |
| 1. `<head><noscript>` 里的告示句被当成可见正文 | `savedHeadNoscript`：`uncertain / disabled / 1703196800000`（期望 `success`）；项目 `visibleText()` 含 `Unavailable. Please enable JavaScript.` | `noscript` 既不在原始文本集合也不在跳过集合，`collectText` 把它当普通元素文本累加进正文 | `noscript` 归入原始文本元素集合：内容不渲染、也不进入正文证据（启用脚本的解析；`<head>` 内永不渲染） | `html-document.js:184-188`、`:326` |
| 2. `unavailable-alice` 被当成页面告示 | `savedHyphenatedUsername`：`uncertain / disabled / 1703196800000`（期望 `success`） | `unavailable\b` 在连字符前成立（`-` 是非词字符）；账号名开头因此命中 | 两族共用一个词尾边界 `\b(?!-)`：字母/数字/下划线由 `\b` 排除，连字符由负向前瞻排除 | `page-notice.js:47-52`、`:56-61`、`:66-69` |

两例仍由同一条入口链结算：`page-notice.js` 的可见文本与告示词边界 → `page-identity.js` 身份结构 → `probe-verdict.js` 三处判定 → `probe-runner.js` 落库；本轮只改入口链的两个输入事实，消费端未改。

## 红态（先于实现，实际运行输出）

用例先改、实现未动时：

- `node --test --test-concurrency=1 tests/unit/account-health/155-noscript-visible-text.test.mjs tests/unit/account-health/155-page-failure-notice.test.mjs` → 退出 1，`tests 17 / pass 15 / fail 2`（`rem-r21-red-unit.log`）：
  - `155/F-12 noscript 内的告示句不是用户可见正文`：`headNoscript` 的 `visibleText()` 含 `Unavailable`（断言 `true !== false`）；
  - `155/F-12 以告示词开头的账号名不当作页面告示`：`unavailable-alice` 实测 `uncertain`，期望 `success`。
- 同一命令在实现后重跑：退出 0，`tests 17 / pass 17 / fail 0`（`rem-r21-green-unit.log`）。

## 修复

### noscript 不进入可见正文

- `html-document.js:184-188`：`noscript` 加入 `RAW_TEXT_ELEMENTS`（与 `script`/`style`/`title`/`textarea` 同一集合）。`scanDocument:326` 既有分支整段越过其内容，不新增第二套可见性判定，也不新增扫描状态。
- 为什么是全局而不是只判 `<head>`：启用脚本时，`noscript` 在 `<head>` 与 `<body>` 都是原始文本且不渲染（`<head>` 内永不渲染）。实测启用 JavaScript 的 Edge（`_noscript-probe.html` → `_edge-dump.txt`）：`document.body.innerText` 为 `db-3\n\nGallery and profile.`，head 与 body 两处 noscript 文本都不在其中。这与既有「隐藏的维护告示不参与页面判定」同向：不渲染的文本不是用户所见。
- 不引入 head 状态跟踪：没有新增扫描状态，也没有为省略 `</head>` 等畸形写法写分支；规则与元素位置无关，body 内 noscript 同样按「启用脚本不渲染」处理。
- `visibleText` 的注释（`:344-346`）同步登记 noscript 属于被排除的不可见文本。

### 告示词尾同时排除连字符

- `page-notice.js:47-52` 新增 `UNAVAILABLE_WORD_END = '\b(?!-)'`；`DOCUMENT_UNAVAILABLE`（`:56-61`）与 `SUBJECTLESS_UNAVAILABLE`（`:66-69`）共用。
- 效果：字母、数字、下划线由 `\b` 排除（r20 已成立），连字符由负向前瞻排除 → `unavailable-alice`、`unavailable_alice`、`unavailablealice` 都不再命中；句号、逗号、空白、块级换行仍是边界，`Unavailable.`、`Temporarily unavailable.`、`Unavailable for maintenance.` 照旧判告示。
- 保留句号作句末标点（r21 对照）：`Unavailable.<a href="#retry">Retry</a>` 渲染成 `Unavailable.Retry`，紧凑告示必须照旧拦截，因此不把 `.` 纳入排除集。带点账号名在纯文本模型里与句末句号不可区分（`unavailable.alice` 与 `Unavailable.Retry` 的字符序列同形）；本轮按审核给出的两个输入——账号身份与真实告示——取「紧凑告示优先拦截」的一侧，不新增账号名解析，属已登记取舍。
- 两族共用一个常量：同一事实（什么算告示词尾）只表示一次。

### 未改动项

`page-identity.js`、`probe-verdict.js`、`probe-runner.js` 均未改：两个误判都在告示输入（可见文本范围、词尾边界），不在身份结构或分类消费端。三个告示消费点（可信 404/410、P 解析分支、已保存主页）继续共用 `hasPageNotice`。

## 可运行复现

**审核 r21「可运行复现」脚本逐字副本**：`artifacts/closing-32/_repro-r21-review.ps1` 与 `review-r21.md` 代码块逐行相等（脚本核对 `IDENTICAL=true`，17 行）。退出 0，`tests 6 / pass 6 / fail 0`（`rem-r21-repro-review.log`）：

| 样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 | 画师接口调用 |
| --- | --- | --- | --- |
| `savedHeadNoscript` | `success` | `success / active / 0` | 0 |
| `savedHeadWithoutNoscriptControl` | `success` | `success / active / 0` | 0 |
| `savedHeadNoticeMovedToBodyControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedHyphenatedUsername` | `success` | `success / active / 0` | 0 |
| `savedUnderscoredUsernameControl` | `success` | `success / active / 0` | 0 |
| `savedCompactNoticeControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |

**自查矩阵** `_repro-r21-matrix.mjs`（只走公开分类入口）：28 例，`BAD=0`（`rem-r21-matrix.log`）。覆盖：noscript 范围 5 例（head 告示、head 访问拒绝、body 告示、无 noscript 对照、同一句进入正文）、账号名词尾 6 例（四种前缀 + 连字符账号名配真实告示/紧凑告示）、r19/r20 回归 12 例（隐式 body 的 404/410、无告示 404、200 隐式 body、`Unavailable.`、紧凑行内链接、当前文档主语、错误页文案、账号本人状态句、隐藏告示、正常资料页）、P 站分支 5 例（隐式/显式维护告示、正常、隐藏告示、head noscript + 正常主页，画师接口调用次数分别为 0/0/1/1/1）。

**定向串行**：`tests/unit/account-health`＋`tests/integration/b03` 共 48 个文件（`.test.js` 与 `.test.mjs`），退出 0，`tests 230 / pass 230 / fail 0 / skipped 0`（`rem-r21-targeted.log`）。

## 账目

- `rows-update-r21.json`（`build-rows-update-r21.py` 生成，每条替换断言命中数）→ `python artifacts/closing-32/apply-rows.py rows-update-r21.json` 同步写回 `fill.json` 与验收矩阵（`OK fill=3 csv=3`），再由 `node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165），`rule-table.md:38,46,48`。义务段与 `status`（已实现）不变，只更新锚点与措辞：`page-notice.js:20-81`→`:20-86`、`:78-81`→`:83-86`，新增 `page-notice.js:47-52`（词尾边界）；`html-document.js:264-346`→`:272-350`、`:337-346`→`:340-350`，新增 `html-document.js:184-188`（原始文本元素集合含 noscript）；`loc` 补「连字符账号名不算告示」「noscript 启用脚本时不渲染」；`plan` 补 r21 两个缺口与 noscript 不可见；`ev` 增补本轮两个用例文件，历史指针改为 `rem-r10.md…rem-r21.md`。
- 三载体逐字段核对：`_check-carriers-r21.mjs` 实跑 `CARRIERS=PASS rows=3 bad=0`（fill 与 rows-update、fill 与 CSV 的 `loc`/`plan`/`ev`/`status` 全等；`rule-table.md` 含新锚点、旧锚点 `html-document.js:264-346`、`html-document.js:337-346`、`page-notice.js:20-81`、`page-notice.js:78-81` 已清零）。
- B03 分布不变：151 已实现 / 30 未实现 / 15 待依赖（`PASS BATCH-TABLE B03`，196 行）。验收矩阵 556 行（数据 555 行），行数与原件前六列不变。
- 归属快照 `contract-snapshot-rem-r21.json`：522 模块、seq 373/30（缺 124、125，与 r20 同）、31 个状态持有者；与 r20 快照逐模块比对只有两个模块变化——`html-document.js`（导出面仍为 `decodeEntities`/`documentElements`/`visibleText`，16657→17020 B）、`page-notice.js`（导出仍只有 `hasPageNotice`，import 仍只有 `html-document.js:5`，5219→5591 B）；模块集合、状态持有者集合与 seq 覆盖不变。

## 改法对第 2—5 项的自证

- **noscript 入原始文本集合**：第 2 项——没有新增模块、导出或状态，`html-document` 继续只回答「什么算用户可见文本」，依赖方向不变；第 3 项——不是给 `<head>` 加特例分支，而是把 `noscript` 归入既有元素类别，与 `script`/`style` 同一处定义，无覆写或兼容层；第 4 项——没有新增公开面，规则有审核给出的真实输入，也没有为「脚本禁用」写不可达分支（探活按启用脚本建模，不引入 scripting 参数）；第 5 项——不可见元素事实只在 `RAW_TEXT_ELEMENTS` 一处，将来新增不可见元素只改这个集合。
- **词尾常量排除连字符**：第 2 项——仍是 `page-notice` 一个模块、一个正则族，常量只供两族使用，无新导出；第 3 项——把 r20 的 `\b` 与 r21 的 `(?!-)` 合成一个共用常量，不是给某个账号名加特例（没有 uid 判断）；第 4 项——没有账号名解析、没有新增校验；不排除点号是因为紧凑告示有真实输入，不是「以后可能」；第 5 项——词尾事实只表示一次，新增词尾规则只改这一行。

## 五项逐条表态

1. **功能完整**：两个误判各有红→绿证据——缺口 1：`tests/unit/account-health/155-noscript-visible-text.test.mjs:37`（head/body noscript 文本不进入 `visibleText`，分类为 `success`；无 noscript 对照同判）、`:54`（同一句作为正文可见段落仍是 `uncertain / not_normal_homepage`）；缺口 2：`tests/unit/account-health/155-page-failure-notice.test.mjs:275`（`unavailablealice`、`unavailable_alice`、`unavailable-alice` 三种写法均恢复，`availablealice` 对照）、`:263`（`Unavailable.<a>Retry</a>` 紧凑告示照旧拦截）。审核原脚本 6/6、自查矩阵 28 例 `BAD=0`、定向 230 例 0 fail、全仓 3298 例 0 fail。seq 148/156/158 的 `loc`/`plan`/`ev` 已同步；G 行终态仍随全批次收口第二段执行。
2. **模块化**：可见文本与告示词判定仍在两个既有模块内，无新增模块、无新增导出——`visibleText` 的唯一生产调用仍是 `page-notice.js:84`；`UNAVAILABLE_WORD_END` 是模块内常量，不导出。依赖单向：`page-notice → html-document`、`page-identity → html-document/page-notice`、`probe-verdict → page-identity/page-notice`，无环、无深引用。无新增 `extends`、无新增状态持有者（快照 31 个不变）。单文件 17020 / 5591 B，均 < 20000 B。
3. **禁止补丁套补丁**：不是给 `<head>` 或某个账号名各加一条特例，而是把「什么算不可见文本」收进既有元素集合、把「什么算告示词尾」收成一个共用常量；两族正则共用同一词尾，旧写法 `\b` 不保留为并存分支；无覆写、旁路或兼容层。账目只更新锚点与措辞，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：没有新增公开面；noscript 规则有审核样本这一真实输入，且与浏览器实测一致；词尾负向前瞻只排除连字符，点号仍作句末标点（紧凑告示对照是真实输入）；没有为「脚本禁用」写分支，没有账号名解析，没有不可达分支。
5. **必须留下良好的修改空间**：「什么算用户可见文本」只在 `html-document`，「什么算页面级告示」只在 `page-notice` 两族正则；本轮改动面 2 个实现文件、2 个用例文件，调用链未动。将来新增不可见元素只改 `RAW_TEXT_ELEMENTS`，新增告示词尾规则只改 `UNAVAILABLE_WORD_END` 一行。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3298 / pass 3297 / fail 0 / cancelled 0 / skipped 1`，`767814.9314 ms`（`rem-r21-full-test.log`、`rem-r21-full-test-exit.txt`＝`EXIT=0`） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`（`rem-r21-verify-plan.log`） |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（`rem-r21-verify-schedule.log`） |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`；`rem-r21-verify-table.log`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141`（`rem-r21-verify-readers.log`） |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_FILES=1639`，`CODE_COUNT=0`；实现 17020 / 5591 B，用例 18473 / 2920 B |
| 定向串行复验 | 48 个文件，退出 0，`tests 230 / pass 230 / fail 0 / skipped 0` |
| 三载体核对 | `CARRIERS=PASS rows=3 bad=0` |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。Node v24.21.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`（本机代理，未清除时出网用例会经代理失败）。全仓运行把本机已有的 ripgrep 目录（`C:\Users\24964\.cache\codeartsdoer\bin`）补进 `PATH`，原因同 r18—r20：`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 首条语句直接 `execFileSync('rg', …)`。

唯一跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`（候选口 7911—7918 被本机代理内核占用，环境不可构造，日志内含 `[r5 B1] 环境诊断` 行），与 r20 基线一致。全仓运行在源码与用例定稿后执行，之后只改了账目（`fill.json`/CSV/`rule-table.md`）与本报告，`src/`、`tests/` 未再变动。

## 未提交

Git HEAD 仍为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`；本轮未执行 `git add`/`commit`/`push`，工作树改动留待主控提交。
