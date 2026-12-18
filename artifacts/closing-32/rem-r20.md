# CLOSING-32 整改 r20（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r20.md`，只处理其 **F-12** 的两个缺口与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

口径来自用户 2026-12-09 熔断裁决：**账号 404/停用后的定期探活中，只要页面出现维护/不可用提示，一律判不确定（不恢复），不再从维护/不可用提示中抠接稿例外。**

本轮写入：

- 实现 2 个文件：`src/server/account-health/html-document.js`（新增 `visibleText`，与 `documentElements` 共用同一遍扫描）、`src/server/account-health/page-notice.js`（可见文本改由 `visibleText` 取；`unavailable` 两族加词尾 `\b`）。
- 未改 `page-identity.js`、`probe-verdict.js`：三个告示消费点（可信 404/410、P 解析分支、已保存主页）与身份结构判定都不动。
- 用例 5 个文件（3 单元、2 集成，均在原文件内增补）。
- 三份账目：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`（seq 148/156/158 的 `loc`/`plan`/`ev` 锚点与措辞；义务段与状态不变）。
- 本报告与 `rows-update-r20.json`、`build-rows-update-r20.py`、`_check-carriers-r20.mjs`、`contract-snapshot-rem-r20.json`、`_repro-r20-review.ps1`（审核原脚本逐字副本）、`_repro-r20-matrix.mjs`、`rem-r20-*.log`。

## 两个缺口、根因与修法

| 缺口 | 整改前实测（审核 r20 / 本轮红态） | 根因 | 修法 | 落点 |
| --- | --- | --- | --- | --- |
| 1. 省略显式 `<body>` 时读不到维护告示（P 站与可信 404 两条路径） | `saved404ImplicitBody`：`still_not_recovered / disabled / 1707776000000`；`pixivImplicitBody`：`success / active / 0`，画师接口 1 次 | `page-notice.js` 只取 `documentElements(...).get('body')[0]` 的文本；`html-document.js` 只在 `<body>` 开标签处建立记录并累积文本，省略标签即空串 | 可见正文改为「文档级可见文本」：同一遍词法在 `collectText` 下另收正文（标题内容不重复计入），省略 `<body>` 时其后的内容仍计入；告示模块改消费该函数 | `html-document.js:269-346`、`page-notice.js:72-81` |
| 2. `unavailable` 无词尾边界，账号名前缀被当成告示 | `savedUsernameStartsWithUnavailable`：`uncertain / disabled / 1703196800000`（期望 `success`） | 无主语族以 `...unavailable` 结尾且无 `\b`，行首账号名 `unavailablealice` 命中；`page-identity` 在核验标题与一级标题前就被告示拦下 | 两族状态词都加词尾边界 `\b`：`unavailable` 后接字母/数字/下划线即不是告示词 | `page-notice.js:49-64` |

两条缺口同属一个入口链：`page-notice.js` 的可见文本与告示词边界 → `probe-verdict.js` 三个判定点 → `probe-runner.js` 落库。

## 红态（先于实现，实际运行输出）

用例先改、实现未动时：

- `node --test --test-concurrency=1 tests/unit/account-health/155-trusted-404-notice.test.mjs tests/unit/account-health/155-pixiv-homepage-notice.test.mjs tests/unit/account-health/155-page-failure-notice.test.mjs` → 退出 1，`tests 21 / pass 18 / fail 3`（`rem-r20-red-unit.log`）：
  - `155/F-12 省略 <body> 标签的可信 404/410 仍读到维护告示`：`implicitBodyMaintenance404` 实测 `still_not_recovered`，期望 `uncertain`（缺口 1）；
  - `155/F-12 省略 <body> 的 P 站主页仍读到维护告示且不调用画师接口`：实测 `success`，期望 `uncertain`（缺口 1）；
  - `155/F-12 以告示词开头的账号名不当作页面告示`：`unavailablealice` 实测 `uncertain`，期望 `success`（缺口 2）。
- `node --test --test-concurrency=1 tests/integration/b03/155-trusted-404-notice.test.mjs tests/integration/b03/155-pixiv-homepage-probe.test.mjs` → 退出 1，`tests 2 / pass 0 / fail 2`（`rem-r20-red-integration.log`）：
  - `implicitBody404`：实测 `still_not_recovered`，期望 `uncertain`（缺口 1）；
  - `implicitBodyMaintenance`：实测 `success`，期望 `uncertain`（缺口 1）。

## 修复

### 可见正文（隐式 body）

- `html-document.js` 新增 `visibleText(html)`（`:344-346`）：返回「浏览器标签页标题＋正文渲染文本」。正文由 `scanDocument(html, ['title'], true)` 的同一遍扫描累积（`:269-334`），因此：
  - 省略 `<body>` 时其后的内容照样计入正文（隐式 body）；
  - 隐藏元素（含祖先 hidden／内联隐藏样式）、`script`/`style`/`textarea`、`template`、`svg`/`math`、注释与属性引号区间仍由原词法排除，没有第二套可见性判定；
  - 标题内容不重复计入正文（`title` 是 RCDATA，扫描越过其内容）；
  - 块级元素与 `br` 仍产生换行边界，行内元素仍不断行。
- `documentElements` 的签名与行为不变（`body` 记录仍只在显式标签处建立），改为 `scanDocument(..., false).found`。`page-identity.isNormalHomepage` 的「必须有显式 `<body>`」结构门槛因此保持原样：省略 `<body>` 的 200 已保存主页仍判不确定（安全方向）；本轮缺口只影响「读到告示」这一件事。
- `page-notice.js` 删除本地 `visibleText(elements)`，改由 `hasPageNotice` 直接取 `visibleText(obs.body)`（`:78-81`）。同一事实（什么算用户可见文本）只由文本模型回答一次。

### 告示词词尾边界

- `DOCUMENT_UNAVAILABLE`（`:49-54`）与 `SUBJECTLESS_UNAVAILABLE`（`:61-64`）的状态词都改为 `unavailable\b`。
- 效果：`unavailablealice`、`unavailable_alice` 不再命中（`\b` 要求后接非词字符）；`Unavailable.`、`Temporarily unavailable.`、`Unavailable for maintenance.`、`Unavailable, please…` 与块级换行后的同句仍是告示。
- 只加词尾边界，不加「后接 `.`/`-` 即不算告示」的额外规则：那会把 `Unavailable.<a>Retry</a>` 这类无空格的相邻行内内容判成非告示，反向造成「维护页被误恢复」，与本裁决的优先方向相反。

### 未改动项

`probe-verdict.js` 三个判定点、`page-identity.js` 身份结构判定均未改：本轮两个缺口都在告示输入（文本取值、词边界），不在消费端。

## 可运行复现

**审核 r20「可运行复现」脚本逐字副本**：`artifacts/closing-32/_repro-r20-review.ps1` 与 `review-r20.md` 代码块逐行相等（脚本核对 `IDENTICAL=true`，65 行）。退出 0，`tests 7 / pass 7 / fail 0`（`rem-r20-repro-review.log`）：

| 样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 | 画师接口调用 |
| --- | --- | --- | --- |
| `saved404ImplicitBody` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404ExplicitBodyControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404NoNoticeControl` | `still_not_recovered` | `still_not_recovered / disabled / 1707776000000` | 0 |
| `pixivImplicitBody` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `pixivExplicitBodyControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedUsernameStartsWithUnavailable` | `success` | `success / active / 0` | 0 |
| `savedNormalUsernameControl` | `success` | `success / active / 0` | 0 |

**自查矩阵** `_repro-r20-matrix.mjs`（只走公开分类入口）：19 例，`BAD=0`（`rem-r20-matrix.log`）。覆盖：隐式 body 的可信 404/410 与显式对照、隐式 body 的已保存 200、以告示词开头的账号名 3 例、r19 现行判据回归 7 例、P 站隐式/显式/正常/隐藏 4 例（含画师接口调用次数）。

**定向串行**：`tests/unit/account-health`＋`tests/integration/b03` 共 47 个文件，退出 0，`tests 228 / pass 228 / fail 0 / skipped 0`（`rem-r20-targeted.log`）。

## 账目

- `rows-update-r20.json`（`build-rows-update-r20.py` 生成，每条替换断言命中数）→ `apply-rows.py rows-update-r20.json` 同步写回 `fill.json` 与验收矩阵（`OK fill=3 csv=3`），再由 `node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165）。义务段与 `status`（已实现）不变，只更新：`html-document.js:264-332`→`:264-346`、`page-notice.js:20-82`→`:20-81`，新增 `page-notice.js:78-81`、`html-document.js:337-346` 锚点与「省略 `<body>` 的正文读取与告示词词尾边界」措辞；`ev` 增补 r20 三组用例，历史指针改为 `rem-r10.md…rem-r20.md`。
- 三载体逐字段核对：`_check-carriers-r20.mjs` 实跑 `CARRIERS=PASS rows=3 bad=0`（fill 与 rows-update、fill 与 CSV 的 `loc`/`plan`/`ev`/`status` 全等；`rule-table.md` 含新锚点、无旧锚点）。
- B03 分布不变：151 已实现 / 30 未实现 / 15 待依赖（`PASS BATCH-TABLE B03`）。
- 归属快照 `contract-snapshot-rem-r20.json`：522 模块、seq 373/30、31 个状态持有者；与 r19 快照逐模块比对只有两个模块变化——`html-document.js`（导出面新增 `visibleText`，16657 B）、`page-notice.js`（import 由 `decodeEntities, documentElements` 改为 `visibleText`，5219 B）；状态持有者集合与 seq 覆盖不变。

## 五项逐条表态

1. **功能完整**：两个缺口各有红→绿证据——缺口 1：`tests/unit/account-health/155-trusted-404-notice.test.mjs:52`（隐式 body 的 404/410 维护告示判 uncertain，无告示仍 `still_not_recovered`）、`tests/unit/account-health/155-pixiv-homepage-notice.test.mjs:70`（隐式 body 的 P 站主页判 uncertain 且画师接口 0 次）、`tests/integration/b03/155-trusted-404-notice.test.mjs:24`（真实停用链 `implicitBody404`：保持停用、7 天复检、不记可信故障）、`tests/integration/b03/155-pixiv-homepage-probe.test.mjs:23`（真实停用链 `implicitBodyMaintenance`：保持停用、画师接口 0 次）；缺口 2：`tests/unit/account-health/155-page-failure-notice.test.mjs:272`（`unavailablealice`、`unavailable_alice` 恢复，`availablealice` 对照）。审核原脚本 7/7、自查矩阵 19 例 `BAD=0`、定向 228 例 0 fail。seq 148/156/158 的 `loc`/`plan`/`ev` 已同步；G 行终态仍随全批次收口第二段执行。
2. **模块化**：可见文本与告示词判定仍在两个既有模块内，无新增模块、无留给未来的公开面——`visibleText` 的唯一生产调用是 `page-notice.js:79`；`documentElements` 的第三个参数是内部实现，不导出。依赖单向：`page-notice → html-document`、`page-identity → html-document/page-notice`、`probe-verdict → page-identity/page-notice`，无环（`tests/unit/account-health/dependency-direction.test.js` 全绿）。无新增 `extends`、无新增状态持有者（快照 31 个不变）。单文件 16657 / 5219 / 5125 / 7445 B，均 < 20000 B。
3. **禁止补丁套补丁**：不是给 P 站与 404 各加一条特例，而是把「用户可见文本」收成文本模型的一个出口，三条路径继续共用 `hasPageNotice`；旧的本地 `visibleText(elements)` 被删除而不是与新函数并存；词边界是同一正则族的写法修正，不是旁路或兼容层。账目只更新锚点与措辞，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：`visibleText` 有唯一生产调用方；没有为「省略 `<body>` 的 200 已保存主页」新增判定（该分支仍按既有显式正文结构门槛判不确定）；没有为假想的账号名分隔符加规则（理由见「只加词尾边界」）；`documentElements` 签名与行为不变，无不可达分支。
5. **必须留下良好的修改空间**：同一事实只表示一次——「什么算用户可见文本」只在 `html-document.visibleText`，「什么算页面级告示」只在 `page-notice` 两族正则。改动面 2 个实现文件、5 个用例文件；将来新增告示写法只改 `page-notice` 的词汇表，新增文本可见性规则只改 `html-document` 的词法，调用链不动。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3296 / pass 3295 / fail 0 / cancelled 0 / skipped 1`，`811183.1559 ms`（`rem-r20-full-test.log`、`rem-r20-full-test-exit.txt`＝`EXIT=0`） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 16657 / 5219 / 5125 / 7445 B，用例 3615 / 3887 / 18117 / 3611 / 4017 B |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。运行使用 Node v24.21.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`（本机代理，未清除时出网用例会经代理失败）。全仓运行把本机已有的 ripgrep 目录（`C:\Users\24964\.cache\codeartsdoer\bin`）补进 `PATH`，原因同 r18/r19：`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 首条语句直接 `execFileSync('rg', …)`。

全仓首轮即 0 fail（无审核 r20 记录的 `sse.test.js` `bad port` 复现）。唯一跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`（候选口 7911—7918 被本机代理内核占用，环境不可构造，日志内含 `[r5 B1] 环境诊断` 行），与 r19 基线一致。全仓运行在源码与用例定稿后执行，之后只改了账目（`fill.json`/CSV/`rule-table.md`）与本报告，`src/`、`tests/` 未再变动。
