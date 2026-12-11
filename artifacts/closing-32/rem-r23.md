# CLOSING-32 整改 r23（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r23.md`，只处理其 **F-12** 一个阻断项：`unavailable` 族的词尾 `\b(?!-\w)` 把「连字符紧接链接或紧接重试文案」的可见告示一起排除，导致 `Unavailable-<a href="#retry">Retry</a>`（渲染成连续的 `Unavailable-Retry`）与 `This page is unavailable-please try again later.` 被判成正常主页。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

口径不变（用户 2026-12-09 熔断裁决）：**账号 404/停用后的定期探活中，只要页面出现维护/不可用提示，一律判不确定（不恢复）。**

本轮写入：

- 实现 3 个文件：`src/server/account-health/page-notice.js`（词尾由「按名字形状猜」改为「按已核实账号标识排除」，见下）、`src/server/account-health/page-identity.js:65`、`src/server/account-health/probe-verdict.js:65,93`（三个消费点传入已核实的账号标识）。
- 用例 4 个文件（先红后绿）：新增 `tests/unit/account-health/155-page-notice-tight-hyphen.test.mjs`（2 个用例函数）；`155-trusted-404-notice.test.mjs`（`tightLink404`、`tightCopy410` 两例）、`155-pixiv-homepage-notice.test.mjs`（紧凑重试链接一例）、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（真实停用链 `tightRetryLink`、`tightRetryCopy` 两例）。
- 三份账目：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`（seq 148/156/158 的 `loc`/`plan`/`ev`；义务段与 `status` 不变）。
- 本轮产物：`rows-update-r23.json`、`build-rows-update-r23.py`、`_check-carriers-r23.mjs`、`contract-snapshot-rem-r23.json`、`_repro-r23.ps1`（审核 r23 原脚本逐字提取）、`_repro-r23-wordend.mjs`（词尾差分）、`_extract-r23-repro.py`（逐字提取与比对）、`rem-r23-*.log`。

## 根因与重设计（REVIEW.md §4.1 熔断）

r20 排除全部连字符、r21 把告示词收窄为独立成词、r22 把连字符排除收窄到「紧跟标识符字符」——三轮改的都是同一处：**在文本里猜「连字符后面是不是名字」**。同一根因第三轮复现，按 §4.1 停止再加条件，改为重读上下文重设计：

- 连字符在渲染结果里不携带任何结构信息。`Unavailable-Retry`（链接）、`unavailable-please`（重试文案）、`unavailable-alice`（账号名）在 `visibleText` 里是同一个形状，**按形状永远分不开**。这就是 r20—r22 反复留缺口的原因。
- 三者真正不同的是事实，不是形状：前两个是页面在报不可用，第三个是**这一页主人的名字**。名字由调用方持有且已核实（`expected.accountUid` / `isNormalHomepage(obs, accountUid)`），不需要在文本里猜。
- 新判据：`unavailable` 只要求独立成词（`\b` 排除 `unavailablealice`、`unavailable_alice` 这类标识符延续）；**唯一不是告示的连字符组合是账号自己的名字**，其名字延续段（`unavailable-alice` 的 `-alice`）由已核实标识按出现位置排除。排除是逐次出现的负向前瞻，不是整页豁免——同一页既有名字又有真告示时，真告示照旧命中。

| 样本（审核 r23 表） | 整改前实测 | 根因 | 修法 | 落点 |
| --- | --- | --- | --- | --- |
| D 站已保存主页 200，`Unavailable-<a href="#retry">Retry</a>` | `success / active / 0`（期望 `uncertain`） | 词尾按形状排除 `-\w`，`-R` 命中 | 连字符不参与词尾；只排除账号名延续段 | `page-notice.js:49-75`、`:101-106` |
| D 站已保存主页 200，`This page is unavailable-please try again later.` | `success / active / 0` | 同上（`-p` 命中） | 同上 | 同上 |
| D 站可信 404，同一紧凑重试链接 | `still_not_recovered / disabled / 1707776000000` | 同上（告示未命中，落到可信 404 结算） | 同上 | `page-notice.js` ＋ `probe-verdict.js:65` |
| P 站 200，含同 UID 主页结构及同一紧凑重试链接 | `success / active / 0`，画师接口 1 次 | 同上（告示未命中，进入画师接口确认） | 同上 | `page-notice.js` ＋ `probe-verdict.js:93` |
| 上述四例各加一个空格 | `uncertain / disabled / 1703196800000` | — | 保持（连字符后是空白，本来就不是标识延续） | 同上 |
| `unavailable-alice` 正常资料页 | `success / active / 0` | — | 保持（名字延续段由已核实标识排除） | `page-identity.js:65` |

判据仍只有一处：`noticeWordEnd()` 产出词尾断言，`documentUnavailable()` 与 `subjectlessUnavailable()` 两族共用同一个 `wordEnd` 参数；三个消费点继续共用 `hasPageNotice`。

## 红态（先于实现，实际运行输出）

用例先改、实现仍是 r22 的 `\b(?!-\w)` 时：

- 三个单元用例文件：退出 1，`tests 9 / pass 5 / fail 4`（`rem-r23-red-unit.log`）：
  - `155/F-12 连字符紧接链接或重试文案的不可用告示不判恢复`：`tightRetryLink` 实测 `success`，期望 `uncertain`；
  - `155/F-12 以告示词开头的账号名不判告示，同页真告示仍拦截`：同页真告示实测 `success`（名字被排除后，`-Retry` 仍被旧词尾排除）；
  - `155/F-12 带维护告示的可信 404/410 保持不确定`：`tightLink404` 实测 `still_not_recovered`，期望 `uncertain`（即审核 r23 记的「晚 53 天复检」）；
  - `155/F-12 P 站主页的连字符分隔告示不判恢复且不调用画师接口`：`<p>Unavailable-<a href="#retry">Retry</a></p>` 实测 `success`。
- 真实停用链集成用例：退出 1，`tests 7 / pass 6 / fail 1`（`rem-r23-red-integration.log`）：`tightRetryLink` 实测 `success`，期望 `uncertain`。
- 同一批用例在实现后重跑：三个单元文件 `tests 25 / pass 25 / fail 0`（`rem-r23-green-unit.log`）；集成 `tests 7 / pass 7 / fail 0`（`rem-r23-green-integration.log`）。

## 修复

- `page-notice.js:49-58`：`UNAVAILABLE_WORD_END = '\\b'`；连字符不再参与词尾判定。注释登记熔断结论与「按形状猜不出名字」的理由。
- `page-notice.js:60-75`：`ownNameTail(accountUid)` 取账号名里告示词之后的那一段；`noticeWordEnd(accountUid)` 在该段非空时追加负向前瞻 `(?!<延续段>)`（正则元字符转义）。排除按出现位置生效。
- `page-notice.js:77-99`：两族由 `documentUnavailable(wordEnd)` / `subjectlessUnavailable(wordEnd)` 构造，词尾作为参数传入——「告示词怎么算结尾」只写一次；词尾依赖已核实账号名，故按调用构造（每次探活一次），不在模块级缓存可变状态。
- `page-notice.js:108-118`：`hasPageNotice(obs, accountUid)`，`accountUid` 是调用方已核实的账号标识；模块仍不判身份（不核实、不解析，只把「名字」从「告示」里排除）。
- `page-identity.js:65`：`hasPageNotice(obs, accountUid)`；`probe-verdict.js:65,93`：`hasPageNotice(obs, expected.accountUid)`。三个消费点全部更新，无遗漏调用（全仓 `hasPageNotice(` 只有这 4 处：1 处定义、3 处调用）。
- 未改动：`html-document.js`（可见文本模型）、`probe-runner.js`、身份结构判定本身、两族的子句边界与主语判据。

## 可运行复现

**审核 r23「可运行复现」脚本逐字提取**：`_repro-r23.ps1` 与 `review-r23.md` 的 powershell 代码块比对 `IDENTICAL`（`_extract-r23-repro.py`，正行归一后逐字节相等）。独立 PowerShell 进程执行，退出 0，`tests 9 / pass 9 / fail 0`（`rem-r23-repro.log`）：

| 样本 | 期望 verdict | 实测 verdict / 账号状态 / 下次复检 | P 站画师接口调用 |
| --- | --- | --- | --- |
| `savedCompactRetryLink` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedSpacedRetryLinkControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedCompactPageNotice` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedSpacedPageNoticeControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404CompactRetryLink` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404SpacedRetryLinkControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `pixivCompactRetryLink` | `uncertain`，画师接口 0 次 | `uncertain / disabled / 1703196800000` | 0 |
| `pixivSpacedRetryLinkControl` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedHyphenatedUsernameControl` | `success` | `success / active / 0` | 0 |

可信 404 的 `saved404CompactRetryLink` 从整改前的 `still_not_recovered / 1707776000000` 回到 `uncertain / 1703196800000`：既保留停用，也回到不确定复检计划。

**词尾差分** `_repro-r23-wordend.mjs`（同一模块，直接调 `hasPageNotice`）：11 例 `BAD=0`（`rem-r23-wordend.log`）。紧凑链接、紧凑重试文案、无主语紧凑文案、带空格、句号分隔两侧都是 `true`；`unavailable-alice`／`unavailable_alice`／`unavailablealice` 作本人名字时 `false`；同一页另有真告示时 `true`；同一名字出现在他人页时 `true`（见下「方向」）。

**定向串行**：`tests/unit/account-health` ＋ `tests/integration/b03` 共 49 个文件（r22 为 48，新增 1 个），退出 0，`tests 234 / pass 234 / fail 0 / skipped 0`（`rem-r23-targeted.log`；r22 为 232，新增 2 个用例函数）。

## 账目

- `rows-update-r23.json`（`build-rows-update-r23.py` 生成，每条替换断言命中 1 处）→ `python artifacts/closing-32/apply-rows.py rows-update-r23.json` 同步写回 `fill.json` 与验收矩阵（`OK fill=3 csv=3`），再由 `node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165），`rule-table.md` 同行。义务段与 `status`（已实现）不变：`loc` 的行号锚点随重设计移到 `page-notice.js:21-118`、`:49-75`、`:108-118`，词尾措辞改为「连字符不参与词尾判定…唯一例外是账号自己的名字，由已核实标识按出现位置排除」；`plan` 补「r23 熔断重设计」；`ev` 增补本轮四个用例文件，历史指针改为 `rem-r10.md…rem-r23.md`。
- 三载体逐字段核对：`_check-carriers-r23.mjs` 实跑 `CARRIERS=PASS rows=3 bad=0`（fill 与 rows-update、fill 与 CSV 的 `loc`/`plan`/`ev`/`status` 全等；`rule-table.md` 含新措辞；旧措辞「连字符只在紧接标识符字符时才算标识延续」与旧锚点 `page-notice.js:20-86`/`:47-52`/`:83-86`、旧指针 `rem-r10.md…rem-r22.md` 已清零）。
- B03 分布不变：151 已实现 / 30 未实现 / 15 待依赖（`PASS BATCH-TABLE B03`，196 行）。验收矩阵 555 个数据行，BOM 与 CRLF 保留。
- 归属快照 `contract-snapshot-rem-r23.json`：522 模块、31 个状态持有者、seq 373/30（缺 124、125，与 r22 同）。与 r22 快照逐模块比对只有三个文件变化，且都在同一条消费链上：`page-notice.js` 5659→7353 B（导出仍只有 `hasPageNotice`，import 仍只有 `html-document.js` 一条）、`page-identity.js` 5125→5137 B、`probe-verdict.js` 7445→7487 B（两者导出与 import 数不变）。模块集合与状态持有者集合不变。

## 改法对第 2—5 项的自证

- **第 2 项（模块化）**：无新增模块、无新增导出、无新增状态持有者（快照 522/31 不变）；`hasPageNotice` 仍是唯一导出，`page-notice → html-document` 仍是唯一依赖边，方向不变。新增的第二个参数是既有调用方本来就持有的已核实账号标识，不引入新依赖、无深引用、无跨层私有字段读写；无 `extends`。`page-notice.js` 7353 B，四个用例文件 2968 / 4143 / 4837 / 19445 B，全部 < 20000 B。
- **第 3 项（禁止补丁套补丁）**：本轮不是给旧词尾再叠一层条件（r20→r22 正是在做这件事），而是把「什么算告示词尾」的判据换成事实：形状不参与，名字由已核实标识排除。旧写法 `\b(?!-\w)` 不保留为并存分支，无覆写、无旁路、无兼容层；两族仍共用同一个 `wordEnd`。
- **第 4 项（禁止给不存在的东西加判定、校验）**：没有新增公开函数，`hasPageNotice` 的第二个参数有 3 个真实调用方；没有账号名解析、没有重复的主页身份校验（模块不核身份，只接收已核实标识）；`ownNameTail` 的两个分支都由真实输入（`db-3` 与 `unavailable-alice`）触达，无不可达分支，无「以后可能」的回退。
- **第 5 项（留下良好的修改空间）**：词尾事实仍只表示一次（`UNAVAILABLE_WORD_END` ＋ `noticeWordEnd()` 一处），将来再调词尾语义只改这一处，两族与三个消费点自动跟随；可见文本模型、身份结构判定、子句边界判据均未动；调用链与契约（`hasPageNotice(obs, accountUid)`）在各消费点保持一致，不再各自复制词尾规则。

## 方向（本轮唯一的取舍，需登记）

按形状保护改为按事实保护后，**他人名字**出现在本页时（如 `db-3` 的页面正文写着 `unavailable-alice`）会判 `uncertain`，而 r22 会放过。这是「不知道这个名字是谁的」时唯一可站住的方向：用户 2026-12-09 裁决要求出现不可用提示即保持停用，`uncertain` 保持停用与 7 天复检，不推进档位、不记可信故障；反方向（漏判告示）才会误恢复账号。名字属于本人时由已核实标识精确排除，不受此取舍影响。

## 五项逐条表态

1. **功能完整**：F-12 的四个失败样本各有红→绿证据——saved 200 紧凑链接／紧凑文案：`tests/unit/account-health/155-page-notice-tight-hyphen.test.mjs` 的 `155/F-12 连字符紧接链接或重试文案的不可用告示不判恢复`（四个子例）；可信 404/410：`155-trusted-404-notice.test.mjs` 的 `155/F-12 带维护告示的可信 404/410 保持不确定`（`tightLink404`、`tightCopy410`）；P 站：`155-pixiv-homepage-notice.test.mjs` 的 `155/F-12 P 站主页的连字符分隔告示不判恢复且不调用画师接口`（断言画师接口 0 次）；真实停用链：`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 的 `155/F-12 无主语维护告示与字符引用拦截页不误恢复…`（`tightRetryLink`、`tightRetryCopy`，核对 verdict、落库状态与复检排程）。账号名对照由 `155/F-12 以告示词开头的账号名不判告示，同页真告示仍拦截` 与既有 `155/F-12 以告示词开头的账号名不当作页面告示`（`unavailable-alice` 等四名）保持绿。审核 r23 原脚本 9/9、词尾差分 11 例 `BAD=0`、定向 234 例 0 fail、全仓 0 fail。seq 148/156/158 的 `loc`/`plan`/`ev` 已同步；G 行终态仍随全批次收口第二段执行。
2. **模块化**：无新增模块、导出与状态（快照 522 模块 / 31 个状态持有者不变）；`page-notice.js` 仍只导出 `hasPageNotice`，仍只 import `html-document.js`；依赖单向、无环、无深引用。无新增 `extends`。体积门禁 `CODE_COUNT=0`。
3. **禁止补丁套补丁**：词尾判据只有一处权威实现（`noticeWordEnd()`），两族共用；旧形状判据不并存；账目只改措辞与锚点，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：没有新增公开面、没有账号名解析、没有重复的主页身份校验；第二个参数由三个真实消费点使用，排除规则只对「账号名以告示词开头」这一真实输入生效。
5. **必须留下良好的修改空间**：改动面 3 个实现文件 + 4 个用例文件 + 三份账目；词尾语义仍集中在一处，消费点契约统一；新增用例可继续落在既有 seq 用例文件或新的 `155-` 文件。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3302 / pass 3301 / fail 0 / cancelled 0 / skipped 1`，`756531.4579 ms`（`rem-r23-full-test.log`、`rem-r23-full-test-exit.txt`＝`EXIT=0`） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_FILES=1640`，`CODE_COUNT=0` |
| 定向串行复验 | 49 个文件，退出 0，`tests 234 / pass 234 / fail 0 / skipped 0` |
| 三载体核对 | `CARRIERS=PASS rows=3 bad=0` |

离线需求包校验 `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 退出 0，`PASS_PACKAGE_CHECKS_ONLY`（`files 102`、`G 536`、`nonG 572`、`do_not_reask 123`、`module_G_coverage 536`、`old_implementation_payloads 0`）。

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。Node v24.21.0。全仓运行前把本机 ripgrep 目录（`C:\Users\24964\.cache\codeartsdoer\bin`）补进 `PATH`（`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 直接 `execFileSync('rg', …)`），并在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

## 全仓结果

（见上表；唯一跳过项与 r22 基线相同：`r5 B1 监听不过：不发起探测、整口不合格`（候选口 7911–7918 被本机代理占用，环境不可构造；日志行 `﹣ r5 B1 监听不过… # SKIP`）。相对 r22 记的 3300 例增加 2 例，即新增用例文件的两个用例函数；其余三处是在既有用例的样本表里加例（可信 404/410、P 站、真实停用链），不增加用例函数。

## 未提交

Git HEAD 仍为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`；本轮未执行 `git add`/`commit`/`push`，工作树改动留待主控提交。
