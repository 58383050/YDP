# CLOSING-32 整改 r22（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r22.md`，只处理其 **F-12** 一个阻断项：`unavailable` 族的词尾边界 `\b(?!-)` 把「连字符后接空白/标点/行尾」的可见告示一起排除，导致 `Unavailable- please try again later.` 一类页面告示被当成正常主页。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

口径不变（用户 2026-12-09 熔断裁决）：**账号 404/停用后的定期探活中，只要页面出现维护/不可用提示，一律判不确定（不恢复）。**

本轮写入：

- 实现 1 个文件：`src/server/account-health/page-notice.js`（词尾常量由 `\b(?!-)` 改为 `\b(?!-\w)`；两族正则共用的仍是同一个常量，锚点行号不变）。
- 用例 4 个文件（先红后绿）：`tests/unit/account-health/155-page-failure-notice.test.mjs`（新增连字符后接空白/行尾的不可用告示）、`155-trusted-404-notice.test.mjs`（可信 404/410 两例）、`155-pixiv-homepage-notice.test.mjs`（P 站两例）、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（真实停用链两例）。
- 三份账目：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`（seq 148/156/158 的 `loc`/`plan`/`ev` 措辞；义务段与 `status` 不变，行号锚点不变）。
- 本轮产物：`rows-update-r22.json`、`build-rows-update-r22.py`、`_check-carriers-r22.mjs`、`contract-snapshot-rem-r22.json`、`_repro-r22.ps1`（审核 r22 原脚本逐字提取）、`_repro-r22.log`、`_repro-r22-red.ps1`（红态取证）、`_repro-r22-wordend.mjs`（词尾差分）、`rem-r22-*.log`。

## 回归、根因与修法

| 样本（审核 r22 表） | 整改前实测 | 根因 | 修法 | 落点 |
| --- | --- | --- | --- | --- |
| D 站已保存主页 200，`Unavailable- please try again later.` | `success / active / 0`（期望 `uncertain`） | 词尾 `\b(?!-)` 无条件排除连字符 | 只在连字符紧接标识符字符时排除：`\b(?!-\w)` | `page-notice.js:47-52`、`:56-61`、`:66-69` |
| D 站已保存主页 200，`This page is unavailable- please try again later.` | `success / active / 0` | 同上 | 同上 | 同上 |
| D 站可信 404，`Unavailable- please try again later.` | `still_not_recovered / disabled / 1707776000000` | 同上（告示未命中，落到可信 404 结算） | 同上 | 同上 |
| P 站 200，`Unavailable- please try again later.`，含同 UID 主页结构 | `success / active / 0`，画师接口 1 次 | 同上（告示未命中，进入画师接口确认） | 同上 | 同上 |
| 以上四例各在连字符前加空格 | `uncertain / disabled / 1703196800000` | — | 保持 | 同上 |
| 正常账号 `unavailable-alice` | `success / active / 0` | — | 保持（`-a` 是标识延续） | 同上 |

判据仍是同一处：`UNAVAILABLE_WORD_END` 一个常量供 `DOCUMENT_UNAVAILABLE` 与 `SUBJECTLESS_UNAVAILABLE` 两族共用；三个消费点（可信 404/410、P 站解析分支、已保存主页）继续共用 `hasPageNotice`，消费端未改。

## 红态（先于实现，实际运行输出）

用例先改、实现仍是 r21 的 `\b(?!-)` 时（`_repro-r22-red.ps1` 临时还原常量，跑完按 SHA-256 校验还原，`RESTORED=True`）：

- 三个单元用例文件：退出 1，`tests 23 / pass 20 / fail 3`（`rem-r22-red-unit.log`）：
  - `155/F-12 连字符后接空白或行尾的不可用告示不判恢复`：`subjectlessDashSpace` 实测 `success`，期望 `uncertain`；
  - `155/F-12 P 站主页的连字符分隔告示不判恢复且不调用画师接口`：`<p>Unavailable- please try again later.</p>` 实测 `success`；
  - `155/F-12 带维护告示的可信 404/410 保持不确定`：`dashSpace404` 实测 `still_not_recovered`，期望 `uncertain`（即审核 r22 记的「晚 53 天复检」）。
- 真实停用链集成用例：退出 1，`tests 7 / pass 6 / fail 1`（`rem-r22-red-integration.log`）：`dashSpaceNotice` 实测 `success`，期望 `uncertain`。
- 同一批用例在实现后重跑：三个单元文件 `tests 23 / pass 23 / fail 0`；全部 `155-*` 用例 `tests 75 / pass 75 / fail 0`。

## 修复

- `page-notice.js:52`：`UNAVAILABLE_WORD_END = '\\b(?!-\\w)'`。字母、数字、下划线仍由 `\b` 排除；连字符仅在紧接标识符字符（`\w` ＝ ASCII 字母、数字、下划线）时才算账号标识延续。连字符后接空白、标点或行尾时，连字符只是排版分隔，告示照旧成立；句号不在 `\w` 内，`Unavailable.Retry` 仍按紧凑告示拦截。
- `page-notice.js:47-51` 注释同步改写，登记 r22 的边界语义；行数不变，`loc` 里既有的 `page-notice.js:47-52`、`:56-69`、`:20-86`、`:83-86` 锚点全部仍然成立。
- 句号仍不作标识延续：`Unavailable.<a>Retry</a>` 渲染成 `Unavailable.Retry`，紧凑告示照旧拦截（r21 对照保持）。
- 未改动：`page-identity.js`、`probe-verdict.js`、`probe-runner.js`、`html-document.js`。两个告示族、三个消费点与身份结构判定都未动。

## 可运行复现

**审核 r22「可运行复现」脚本逐字提取**：`_repro-r22.ps1` 由 `review-r22.md` 的 powershell 代码块原样导出（`Get-Content -Raw` 提取，未改一行）。退出 0，`tests 9 / pass 9 / fail 0`（`_repro-r22.log`）：

| 样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 | P 站画师接口调用 |
| --- | --- | --- | --- |
| `savedUnavailableDashNotice` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedUnavailableSpacedDashControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedPageUnavailableDashNotice` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedPageUnavailableSpacedDashControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404UnavailableDashNotice` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404UnavailableSpacedDashControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `pixivUnavailableDashNotice` | `uncertain`，画师接口 0 次 | `uncertain / disabled / 1703196800000` | 0 |
| `pixivUnavailableSpacedDashControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedHyphenatedUsernameControl` | `success` | `success / active / 0` | 0 |

可信 404 的 `saved404UnavailableDashNotice` 从整改前的 `still_not_recovered / 1707776000000` 回到 `uncertain / 1703196800000`：既保留停用，也回到不确定复检计划。

**词尾差分** `_repro-r22-wordend.mjs`（同一模块，内存中把常量切回 r21 的 `\b(?!-)`）：9 例 `BAD=0`（`rem-r22-wordend.log`）。四个连字符分隔告示 r21 `false` → r22 `true`；`unavailable-alice`、`unavailable_alice`、`unavailablealice` 两侧都是 `false`；`Unavailable.`、`Unavailable - …` 两侧都是 `true`。

**定向串行**：`tests/unit/account-health` ＋ `tests/integration/b03` 共 48 个文件，退出 0，`tests 232 / pass 232 / fail 0 / skipped 0`（`rem-r22-targeted.log`）。

## 账目

- `rows-update-r22.json`（`build-rows-update-r22.py` 生成，每条替换断言命中 1 处）→ `python artifacts/closing-32/apply-rows.py rows-update-r22.json` 同步写回 `fill.json` 与验收矩阵（`OK fill=3 csv=3`），再由 `node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165），`rule-table.md:38,46,48`。义务段与 `status`（已实现）不变：`loc` 的词尾措辞改为「连字符只在紧接标识符字符时才算标识延续（`unavailable-alice`），后接空白/标点/行尾仍是告示」；`plan` 补「r22 一个回归：词尾只在连字符后紧接标识符字符时排除」；`ev` 增补本轮四个用例文件，历史指针改为 `rem-r10.md…rem-r22.md`。行号锚点未变（`page-notice.js:20-86`、`:47-52`、`:56-69`、`:83-86`）。
- 三载体逐字段核对：`_check-carriers-r22.mjs` 实跑 `CARRIERS=PASS rows=3 bad=0`（fill 与 rows-update、fill 与 CSV 的 `loc`/`plan`/`ev`/`status` 全等；`rule-table.md` 含新措辞，旧措辞「连字符由负向前瞻排除」与旧指针 `rem-r10.md…rem-r21.md` 已清零）。
- B03 分布不变：151 已实现 / 30 未实现 / 15 待依赖（`PASS BATCH-TABLE B03`，196 行）。验收矩阵 555 个数据行，BOM 与 CRLF 保留。
- 归属快照 `contract-snapshot-rem-r22.json`：522 模块、31 个状态持有者、seq 373/30（缺 124、125，与 r21 同）。与 r21 快照逐模块比对只有 `page-notice.js` 变化：导出仍为 `hasPageNotice`，import 仍只有 `html-document.js:5`，5591→5659 B；模块集合与状态持有者集合不变。

## 改法对第 2—5 项的自证

- **第 2 项（模块化）**：只改 `page-notice.js` 的一个模块内常量，无新增模块、无新增导出、无新增状态持有者；`hasPageNotice` 仍是唯一导出，依赖仍只有 `page-notice → html-document` 单向一条；无 `extends`，无跨模块内部字段读写。
- **第 3 项（禁止补丁套补丁）**：不是给某句文案加特例，而是把「什么算告示词尾」这一条判据改准；两族正则共用同一个常量，旧写法 `\b(?!-)` 不保留为并存分支，无覆写、无旁路、无兼容层。
- **第 4 项（禁止给不存在的东西加判定、校验）**：没有新增公开面或校验；`\w` 的排除面由「连字符后紧接标识符字符」这一真实输入（`unavailable-alice`）定义，不是「以后可能」；未写不可达分支，未解析账号名。
- **第 5 项（留下修改空间）**：词尾事实仍只表示一次（`UNAVAILABLE_WORD_END` 一行）；将来再调词尾语义只改这一行，两族与三个消费点自动跟随；本轮调用链、身份判定、可见文本模型均未动。

## 五项逐条表态

1. **功能完整**：F-12 的四个失败样本各有红→绿证据——saved 200：`tests/unit/account-health/155-page-failure-notice.test.mjs` 的 `155/F-12 连字符后接空白或行尾的不可用告示不判恢复`（四个子例，含行尾 `Unavailable-`）；可信 404/410：`155-trusted-404-notice.test.mjs` 的 `155/F-12 带维护告示的可信 404/410 保持不确定`（`dashSpace404`、`dashSpace410`）；P 站：`155-pixiv-homepage-notice.test.mjs` 的 `155/F-12 P 站主页的连字符分隔告示不判恢复且不调用画师接口`（断言画师接口 0 次）；真实停用链：`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 的 `155/F-12 无主语维护告示与字符引用拦截页不误恢复…`（`dashSpaceNotice`、`dashSpaceNoticeControl`，核对 verdict、落库状态与复检排程）。连字符账号名的恢复由 `155/F-12 以告示词开头的账号名不当作页面告示`（含 `unavailable-alice`）保持绿。审核 r22 原脚本 9/9、词尾差分 9 例 `BAD=0`、定向 232 例 0 fail、全仓 0 fail。seq 148/156/158 的 `loc`/`plan`/`ev` 已同步；G 行终态仍随全批次收口第二段执行。
2. **模块化**：无新增模块、导出与状态（快照 522 模块 / 31 个状态持有者不变）；`page-notice.js` 仍只导出 `hasPageNotice`，仍只 import `html-document.js`；依赖单向、无环、无深引用。无新增 `extends`。`page-notice.js` 5659 B，用例 19496 / 3866 / 4659 / 19082 B，全部 < 20000 B。
3. **禁止补丁套补丁**：词尾判据只有一处权威实现（`UNAVAILABLE_WORD_END`），两族共用；旧边界不并存；账目只改措辞与用例指针，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：没有新增公开面、没有账号名解析、没有重复的主页身份校验；只把「连字符后是否紧接标识符字符」这一真实输入写进既有常量。
5. **必须留下良好的修改空间**：改动面 1 个实现文件 + 4 个用例文件 + 三份账目；调用链与消费点未动；将来新增词尾规则仍只改 `UNAVAILABLE_WORD_END` 一行，新增用例可继续落在既有 seq 用例文件。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3300 / pass 3299 / fail 0 / cancelled 0 / skipped 1`，`759676.9248 ms`（`rem-r22-full-test.log`、`rem-r22-full-test-exit.txt`＝`EXIT=0`） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_FILES=1639`，`CODE_COUNT=0` |
| 定向串行复验 | 48 个文件，退出 0，`tests 232 / pass 232 / fail 0 / skipped 0` |
| 三载体核对 | `CARRIERS=PASS rows=3 bad=0` |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。Node v24.21.0。全仓运行前把本机 ripgrep 目录（`C:\Users\24964\.cache\codeartsdoer\bin`）补进 `PATH`（`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 直接 `execFileSync('rg', …)`），并在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

## 全仓结果

`node --test --test-concurrency=1` 退出 0：`tests 3300 / pass 3299 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`759676.9248 ms`（`rem-r22-full-test.log`、`rem-r22-full-test-exit.txt`）。相对 r22 审核基线 3298 例增加 2 例，即本轮新增的两个用例函数（`155/F-12 连字符后接空白或行尾的不可用告示不判恢复`、`155/F-12 P 站主页的连字符分隔告示不判恢复且不调用画师接口`）；另两处是在既有用例的样本表里加例（可信 404/410、真实停用链），不增加用例函数。

唯一跳过项与 r21/r22 基线相同：`r5 B1 监听不过：不发起探测、整口不合格`（候选口 7911–7918 被本机代理占用，环境不可构造；日志含 `[r5 B1] 环境诊断：候选口全部被外部占用，监听不过分支跳过`）。全仓运行在源码、用例、账目与快照定稿后执行；之后只写本报告。

## 未提交

Git HEAD 仍为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`；本轮未执行 `git add`/`commit`/`push`，工作树改动留待主控提交。
