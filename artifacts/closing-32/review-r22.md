# CLOSING-32 独立审核 r22

## 候选与裁决

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r21.md` 为基线，审核 `rem-r21.md` 对应候选、直接调用方和 B03 账目。按用户 2026-12-09 裁决，账号 404/停用后的定期探活出现维护或不可用提示时，一律判不确定并保持停用。原件 G-CAND-155、163、165 的正常主页要求见 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`rem-r21.md` SHA-256 `4729e0e8b0be67db563295da054af2422487059475a2b9f6ffec9fcb7edba8b6`。`src/`、`tests/` 下受 Git 跟踪及未忽略的文件加三份账目，共 1798 个。按路径排序，各行记录文件 SHA-256、两个空格、路径和 LF，清单 SHA-256 为 `a7c3377b3ed883741bae0bc415655e5ab86e7675267facc8840da1df2e0760b6`。

## F-12 仍阻断

r21 的两个误判已修复。逐字运行 `review-r21.md` 的原脚本，6/6 通过，退出 0。含 `<head><noscript>` 的正常主页和 `unavailable-alice` 账号主页均为 `success / active / 0`。把同一句移到可见正文或使用紧凑链接告示，仍为 `uncertain / disabled / 1703196800000`。r19、r20 原脚本分别 7/7 通过。重跑 r19、r20、r21 的分类矩阵，分别 `CASES=26 BAD=0`、`CASES=19 BAD=0`、`CASES=28 BAD=0`。离线 Edge 检查启用脚本时的 `body.innerText`，head 和 body 的 `noscript` 告示均不可见，候选的 `visibleText` 也排除了二者。

**本轮新增回归，类型为需求义务失真（`REVIEW.md` §1.1）。** `src/server/account-health/page-notice.js:47–52` 将词尾设为 `\\b(?!-)`，两个不可用告示正则在 `:56–69` 共用该边界。它会排除贴在 `unavailable` 后面的连字符，即使连字符后有空格并跟着明确的稍后重试提示。`Unavailable- please try again later.` 和 `This page is unavailable- please try again later.` 都是可见的页面不可用告示。在内存中仅移除本轮的负向前瞻，两个样本的 `hasPageNotice` 都从 `false` 回到 `true`。离线 Edge 的 `body.innerText` 显示紧贴和带空格两种写法都保留了完整告示。

该告示判断由 `probe-verdict.js:65,93` 用于可信 404 和 P 站确认，由 `page-identity.js:61–69` 用于已保存主页确认。独立复现通过真实停用接口建档，推进 30 天执行 `runDueProbes()`，核对分类、落库状态及复检计划。D 站使用回环 HTTP，P 站响应经注入，无真实外站请求。

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 | P 站画师接口调用 |
| --- | --- | --- | --- |
| D 站已保存主页 HTTP 200，`Unavailable- please try again later.` | `uncertain` | **`success / active / 0`** | 0 |
| D 站已保存主页 HTTP 200，`This page is unavailable- please try again later.` | `uncertain` | **`success / active / 0`** | 0 |
| D 站已保存主页可信 HTTP 404，`Unavailable- please try again later.` | `uncertain` | **`still_not_recovered / disabled / 1707776000000`** | 0 |
| P 站 HTTP 200，`Unavailable- please try again later.`，含同 UID 主页结构 | `uncertain`，画师接口调用 0 次 | **`success / active / 0`** | 1 |
| 以上四例各在连字符前加一个空格 | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| 正常账号 `unavailable-alice` | `success` | `success / active / 0` | 0 |

可信 404 尽管保持停用，仍走了「仍未恢复」的复检计划，实测比不确定复检晚 53 天。r22 因此保留 F-12 一个阻断项，四个失败样本均归于同一词尾边界。后续整改须同时保留连字符账号名的恢复，以及上述可见告示的拦截，两类告示共用一处判据。按 `REVIEW.md` §4.1 同根因持续未收口，应由主控先复核词尾判据与样本，再安排整改。

### 可运行复现

从仓库根目录在单独的 PowerShell 进程执行。脚本沿用 r20 的停用路由与探活断言，只替换样本。实测 `tests 9 / pass 5 / fail 4`，退出 1。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r20.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const html = (content, uid = 'db-3') => '<html><head><title>' + uid + ' - Danbooru</title>'
  + '</head><body><h1>' + uid + '</h1>' + content + '</body></html>';
const cases = [
  { name: 'savedUnavailableDashNotice', body: html('<p>Unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedUnavailableSpacedDashControl', body: html('<p>Unavailable - please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedPageUnavailableDashNotice', body: html('<p>This page is unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedPageUnavailableSpacedDashControl', body: html('<p>This page is unavailable - please try again later.</p>'), expected: 'uncertain' },
  { name: 'saved404UnavailableDashNotice', status: 404, body: html('<p>Unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'saved404UnavailableSpacedDashControl', status: 404, body: html('<p>Unavailable - please try again later.</p>'), expected: 'uncertain' },
  { name: 'pixivUnavailableDashNotice', pixiv: true, body: '<title>18026 - pixiv</title><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'><p>Unavailable- please try again later.</p>', expected: 'uncertain' },
  { name: 'pixivUnavailableSpacedDashControl', pixiv: true, body: '<title>18026 - pixiv</title><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'><p>Unavailable - please try again later.</p>', expected: 'uncertain' },
  { name: 'savedHyphenatedUsernameControl', uid: 'unavailable-alice', body: html('<p>Gallery and profile.</p>', 'unavailable-alice'), expected: 'success' },
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足。`155-noscript-visible-text.test.mjs:37,54` 和 `155-page-failure-notice.test.mjs:263,275` 保留两项已修复误判及对照，新缺口见 F-12。seq 148、156、158 对应 G-CAND-155、163、165，`artifacts/B03/rule-table.md:38,46,48`。三份账目的 `loc`、`plan`、`ev`、`status` 与 `rows-update-r21.json` 一致，实验用例路径均存在。工作矩阵为 555 个数据行，原件 536 行的前六列逐行一致。B03 共 196 行，151 已实现、30 未实现、15 待依赖。逐行判终态在全批次第二段执行。
2. 本轮依赖单向。`html-document.js:57,340,347` 的导出服务于 HTML 文档证据读取，移走该职责时三项输出均失去用途。生产调用是 `page-identity.js:7,14,29,62,67–69` 的解码与元素读取以及 `page-notice.js:5,84` 的可见正文读取。`page-notice.js:83` 仅导出告示判断，移走该职责时 `probe-verdict.js:65,93` 与 `page-identity.js:65` 的调用一起失去用途。新增用例从既有签名取结果。本轮无新增继承、跨模块内部字段写入或模块级可变业务状态。只在调用内累加扫描状态，告示正则无 `g`、`y`。快照核对为 522 模块、31 个状态持有者，seq 集合无退化。体积结果见门禁。
3. `documentElements` 和 `visibleText` 继续共用 `scanDocument`，`noscript` 复用原始文本元素路径。告示词尾在 `page-notice.js:52` 统一定义，三处消费者共用 `hasPageNotice`。本轮无覆写、旁路或迁移。
4. 两个改动均有真实输入和可运行消费方。`noscript` 由扫描器既有路径处理，词尾边界进入两族可达正则。无新增公开面或重复的主页身份校验。
5. 文档可见性和告示词边界各有一个实现点。修正词尾语义可在现有定义与用例处完成，三个消费者可继续使用同一判定。

## 独立门禁

| 命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3298 / pass 3297 / fail 0 / cancelled 0 / skipped 1`，`821197.8396 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 pre-commit 后缀检查 `>20000 B` | 1639 个代码文件，`CODE_COUNT=0`。`html-document.js` 17020 B，`page-notice.js` 5591 B。两份用例为 2920 B、18473 B |
| `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 未过滤后缀的原命令查到 103 个超限文件，其中 PNG 101 个、JSON 2 个。代码门禁按 `PLAYBOOK.md` §13 的后缀口径判定 |
| 定向串行复验 | 90 个文件，退出 0，`tests 447 / pass 447 / fail 0 / skipped 0` |

Node v24.21.0，ripgrep 15.2.0。测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`。候选端口 7911–7918 被本机代理占用，用例按环境不可构造跳过。

JXL 恢复用例卡在 Windows 清理阶段。核对本轮测试进程链、回环监听 `127.0.0.1:13147` 与临时库 `/api/health` 返回 `HTTP 200 / db_corrupt`，确认备份目录属于 `r275-jxl-npm-m2ohKZ` 后，只结束该用例的临时服务。原测试继续，`80 npm start 在解码器缺失时仍能进入数据库恢复模式` 报告通过（51360.7406 ms）。

收尾复核 1798 个候选文件、整改报告和 Git HEAD 均与起始指纹一致。仅写入本审核报告，未提交。

CLOSING32_AUDIT_R22: FAIL
