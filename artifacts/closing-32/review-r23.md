# CLOSING-32 独立审核 r23

## 候选与判据

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r22.md` 为基线，核查 `rem-r22.md` 的词尾改动、四份用例、直接消费方与 B03 三份账目。按用户 2026-12-09 裁决，账号 404/停用后定期探活遇到页面维护或不可用告示，一律判不确定、保持停用。原件 G-CAND-155、163、165 要求确认同一账号的正常主页，见 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`rem-r22.md` SHA-256 `db89018cf8543207f3faf2492fc27b8eb4e147e62b132bee9c29264b317d1b36`。受 Git 跟踪及未忽略的 `src/`、`tests/` 文件和三份账目合计 1798 个文件，按路径排序，每行写文件 SHA-256、两个空格、路径和 LF，清单 SHA-256 为 `f91a6da8a8308a403d2f9a2172945b6977c95f21bc1342d901e0c5ed1893079a`。

## F-12 仍阻断

逐字运行 `review-r22.md` 的 PowerShell 复现，`9 tests / 9 pass / 0 fail`，退出 0。原四个失败样本均为 `uncertain / disabled / 1703196800000`，P 站画师接口 0 次。带空格的四个对照同判，`unavailable-alice` 正常资料页仍为 `success / active / 0`。r19、r20、r21 原脚本各 7/7、7/7、6/6 通过，分类矩阵分别 26、19、28 例，均 `BAD=0`。r22 词尾差分 9 例 `BAD=0`。

**同一根因残余，属于需求义务失真（`REVIEW.md` §1.1）。** `src/server/account-health/page-notice.js:47–52` 将词尾排除条件收窄为连字符后紧跟 `\w`。这仍会排除 `Unavailable-<a href="#retry">Retry</a>`，因为 `visibleText` 输出连续的 `Unavailable-Retry`。重试链接与状态词都是可见正文，和既有单测 `155-page-failure-notice.test.mjs:263` 中已要求拦截的 `Unavailable.<a>Retry</a>` 仅差标点。`This page is unavailable-please try again later.` 也明确告知当前页面不可用，连字符后的 `p` 同样触发排除。两个样本各加一个空格即被候选正确拦截。保留同一正文输入、在内存中仅移除负向前瞻，两类紧凑告示的 `hasPageNotice` 均从 `false` 变为 `true`，定位到共用词尾。原排除全部连字符的版本也漏判这两类输入。

两族正则在 `page-notice.js:56–69` 共用词尾。可信 404 和 P 站分支在 `probe-verdict.js:65,93` 消费该结果，已保存主页由 `page-identity.js:61–69` 消费。沿用 r20 的真实停用路由、隔离临时库，推进 30 天执行 `runDueProbes()`。D 站使用回环 HTTP，P 站使用注入响应。下表按已落库账号状态和下次复检核对。

| 样本 | 期望 verdict | 实测 verdict / 账号状态 / 下次复检 | P 站画师接口调用 |
| --- | --- | --- | --- |
| D 站已保存主页 HTTP 200，`Unavailable-<a href="#retry">Retry</a>` | `uncertain` | **`success / active / 0`** | 0 |
| D 站已保存主页 HTTP 200，`This page is unavailable-please try again later.` | `uncertain` | **`success / active / 0`** | 0 |
| D 站已保存主页可信 HTTP 404，同一紧凑重试链接 | `uncertain` | **`still_not_recovered / disabled / 1707776000000`** | 0 |
| P 站 HTTP 200，含同 UID 主页结构及同一紧凑重试链接 | `uncertain`，画师接口 0 次 | **`success / active / 0`** | 1 |
| 上述四例各在连字符后加一个空格 | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `unavailable-alice` 正常资料页 | `success` | `success / active / 0` | 0 |

可信 404 仍保持停用，但比不确定分支晚 53 天复检。四个失败归于 F-12 同一阻断。按 `REVIEW.md` §4.1 对同一词尾根因熔断，整改验收需同时保留账号名对照、紧凑告示和带空格告示，并验证三条现有消费路径。

### 可运行复现

在仓库根目录的独立 PowerShell 进程执行。下段复用 r20 的停用、调度和落库断言，只替换样本。实测 `9 tests / 5 pass / 4 fail`，退出 1。

```powershell
$rr22=Get-Content -Raw -Encoding UTF8 'artifacts/closing-32/review-r20.md'
$section=[regex]::Match($rr22, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const savedPage = (content, uid = 'db-3') => '<html><head><title>' + uid + ' - Danbooru</title>'
  + '</head><body><h1>' + uid + '</h1>' + content + '</body></html>';
const pixivPage = (content) => '<title>18026 - pixiv</title><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>' + content;
const compactLink = '<p>Unavailable-<a href="#retry">Retry</a></p>';
const spacedLink = '<p>Unavailable- <a href="#retry">Retry</a></p>';
const cases = [
  { name: 'savedCompactRetryLink', body: savedPage(compactLink), expected: 'uncertain' },
  { name: 'savedSpacedRetryLinkControl', body: savedPage(spacedLink), expected: 'uncertain' },
  { name: 'savedCompactPageNotice', body: savedPage('<p>This page is unavailable-please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedSpacedPageNoticeControl', body: savedPage('<p>This page is unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'saved404CompactRetryLink', body: savedPage(compactLink), status: 404, expected: 'uncertain' },
  { name: 'saved404SpacedRetryLinkControl', body: savedPage(spacedLink), status: 404, expected: 'uncertain' },
  { name: 'pixivCompactRetryLink', pixiv: true, body: pixivPage(compactLink), expected: 'uncertain' },
  { name: 'pixivSpacedRetryLinkControl', pixiv: true, body: pixivPage(spacedLink), expected: 'uncertain' },
  { name: 'savedHyphenatedUsernameControl', uid: 'unavailable-alice', body: savedPage('<p>Gallery and profile.</p>', 'unavailable-alice'), expected: 'success' },
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. **功能完整未满足。** 原四个样本已恢复预期，见 `155-page-failure-notice.test.mjs:275`、`155-trusted-404-notice.test.mjs:42–43`、`155-pixiv-homepage-notice.test.mjs:70`、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs:219–224`。紧凑告示仍可触发误恢复或延后复检。seq 148、156、158 对应 G-CAND-155、163、165，`artifacts/B03/rule-table.md:38,46,48`。三份账目与 `rows-update-r22.json` 的 `loc`、`plan`、`ev`、`status` 一致，引用的代码和用例路径存在。工作矩阵 555 个数据行，原件 536 行前六列逐行一致。B03 共 196 行，151 已实现、30 未实现、15 待依赖。G 行逐行判终态在全批次第二段执行。
2. **模块化。** `page-notice.js:83` 唯一导出是 `hasPageNotice`，上述三处是全仓生产消费者，移走告示判定时它们一起失去用途。该模块经 `html-document.js:347` 的 `visibleText` 接口取得文档证据。`html-document.js` 的另两个输出 `decodeEntities`、`documentElements` 由 `page-identity.js` 消费，三项输出同属 HTML 文档证据读取。未新增跨层私有引用、继承或模块级可变业务状态。告示正则无 `g`、`y`，代码体积门禁为零。两轮快照为 522 模块、31 个状态持有者，seq 覆盖集合一致。
3. **同一规则由一处实现。** 两族共用 `UNAVAILABLE_WORD_END`，三个消费点共用 `hasPageNotice`。审阅本轮改动未见覆写、旁路或迁移。
4. **本轮公开面与校验。** 本轮调整仍在被实际消费的词尾规则内，保留 `unavailable-alice` 对照支持的可达排除条件；未新增公开函数、重复身份校验或不可达分支。
5. **修改空间。** 告示词尾集中于 `page-notice.js:52`，调用方沿用同一个契约。账目本轮同步实际证据位置；两族与持久化路径未各自复制词尾规则。

## 独立门禁

| 命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，实测 `R23_GATE_EXIT=0` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03` |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 pre-commit 代码后缀查 `>20000 B` | 1639 个代码文件，`CODE_COUNT=0`。`page-notice.js` 5659 B。四份改动用例文件为 19496、3866、4659、19082 B |
| `src/`、`tests/` 全后缀查 `>20000 B` | 103 个超限文件，其中 PNG 101 个、JSON 2 个。代码门禁按 `PLAYBOOK.md` §13 的后缀口径判定 |
| `tests/unit/account-health` 和 `tests/integration/b03` 定向串行复验 | 48 个文件，`232 tests / 232 pass / 0 fail / 0 skipped`，退出 0 |

离线需求包校验 `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。

Node v24.21.0，ripgrep 15.2.0。测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

全仓测试捕获的跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`，候选端口 7911–7918 均被本机代理占用。记录器经 PowerShell 传入时，Node 汇总行的非 ASCII 标记被替换，实际保留了退出码及该跳过行，合计数字未留存。

JXL 恢复用例卡在 Windows 清理阶段。核对本轮测试进程链、回环服务 `127.0.0.1:5174`、`/api/health` 返回 `HTTP 200 / db_corrupt`，且备份目录归属 `r275-jxl-npm-6dvprm` 后，仅结束该用例启动的临时服务。原测试进程继续并完成整套测试。

收尾复核 1798 个候选文件、整改报告和 Git HEAD 与起始指纹一致。仅写入本审核报告，未提交。

CLOSING32_AUDIT_R23: FAIL
