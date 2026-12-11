# CLOSING-32 独立审核 r21

## 候选与裁决

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r20.md` 为基线，审核 `rem-r20.md` 对应工作树、直接调用方及 B03 三份账目。按用户 2026-12-09 裁决，账号 404/停用后的定期探活出现维护或不可用提示即判不确定、保持停用。G-CAND-155、163、165 要求可靠确认同一账号的真实正常主页，权威原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，整改报告 SHA-256 `5ba2c9de728a058cd779de9e3089608104f4bec45520d62ba76349a721b17456`。将 `src/`、`tests/` 和三份账目的 1797 个文件按路径排序，每行记录文件 SHA-256、两个空格、路径和 LF。清单 SHA-256 `13efcff49281bbd7e21531e955860b4d8b0d4df560131ff63713805c8f05f7d3`。

## F-12 仍阻断

**类型为需求义务失真（`REVIEW.md` §1.1）。** r20 原脚本 7/7 通过、退出 0。P 站隐式正文和可信 404 隐式正文两个样本均为 `uncertain / disabled / 1703196800000`，P 站画师接口调用 0 次。账号 `unavailablealice` 恢复为 `success / active / 0`。r19 原脚本 7/7，r19 和 r20 整改矩阵分别 `CASES=26 BAD=0`、`CASES=19 BAD=0`。

### 正文收集与词尾判断仍有两项错误

沿用 r20 的真实停用路由、独立临时库与回环 HTTP。各例定期探活均命中已保存主页 `/users/123`，响应 HTTP 200。断言分类、账号状态及复检时间。

| 样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `savedHeadNoscript`，正常主页的 `<head>` 含 `<noscript>Unavailable. Please enable JavaScript.</noscript>` | `success` | **`uncertain / disabled / 1703196800000`** |
| `savedHeadWithoutNoscriptControl`，同页移除 `<noscript>` | `success` | `success / active / 0` |
| `savedHeadNoticeMovedToBodyControl`，同一句作为正文可见段落 | `uncertain` | `uncertain / disabled / 1703196800000` |
| `savedHyphenatedUsername`，账号、页面标题和一级标题均使用 `unavailable-alice`，资料正文正常 | `success` | **`uncertain / disabled / 1703196800000`** |
| `savedUnderscoredUsernameControl`，同布局，账号为 `unavailable_alice` | `success` | `success / active / 0` |
| `savedCompactNoticeControl`，`Unavailable.<a href="#retry">Retry</a>` | `uncertain` | `uncertain / disabled / 1703196800000` |

- **把不可见的 head 内容当正文。** `src/server/account-health/html-document.js:269–283,299–303,317–332,344–346` 在 `collectText` 中累加整个文档的文本。`<noscript>` 既不在跳过集合内，收集也没有确认文本进入正文的条件。实际用离线、启用 JavaScript 的 Edge 读取首个样本 `body.innerText`，结果是 `db-3\n\nGallery and profile.`。项目 `visibleText()` 含 `Unavailable. Please enable JavaScript.`，`hasPageNotice()` 为 `true`。按前轮显式正文输入取同一页面的标题和 `documentElements(...).get('body')[0].text`，其中无该告示，确认本轮扩大正文收集引入回归。
- **告示词尾边界与现有身份标识的边界不同。** `page-notice.js:59–64` 的 `unavailable\b` 在连字符前成立，标题及一级标题开头的 `unavailable-alice` 因而被判告示。项目身份识别 `page-identity.js:48–54` 明确将连字符视为账号标识延续，且本例通过既有绑定 API 建档。这个账号的全文没有不可用提示。`rem-r20.md` 记载了保留简单词边界的取舍，紧凑告示对照实测也必须拦截。两个输入分别提供账号身份与真实告示，裁决要求按实际告示判断。

两例均由 `page-notice.js:78–81` → `page-identity.js:61–69` → `probe-verdict.js:105` → `probe-runner.js:101–145` 落入不确定流程。第一例是本轮扫描范围扩大引起的回归，第二例是原词尾缺口在现有账号标识字符内仍然存在。

### 可运行复现

从仓库根目录执行。以下脚本只替换 `review-r20.md` 的样本，沿用原停用、调度、复检和入库断言。实测 `tests 6 / pass 4 / fail 2`，退出 1。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r20.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const cases = [
  { name: 'savedHeadNoscript', body: '<!doctype html><html><head><title>db-3 - Danbooru</title><noscript>Unavailable. Please enable JavaScript.</noscript></head><body><main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>', expected: 'success' },
  { name: 'savedHeadWithoutNoscriptControl', body: '<!doctype html><html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>', expected: 'success' },
  { name: 'savedHeadNoticeMovedToBodyControl', body: '<!doctype html><html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1><p>Unavailable. Please enable JavaScript.</p></main></body></html>', expected: 'uncertain' },
  { name: 'savedHyphenatedUsername', uid: 'unavailable-alice', body: '<html><title>unavailable-alice - Danbooru</title><body><h1>unavailable-alice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
  { name: 'savedUnderscoredUsernameControl', uid: 'unavailable_alice', body: '<html><title>unavailable_alice - Danbooru</title><body><h1>unavailable_alice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
  { name: 'savedCompactNoticeControl', body: '<html><title>db-3 - Danbooru</title><body><h1>db-3</h1><p>Unavailable.<a href="#retry">Retry</a></p></body></html>', expected: 'uncertain' },
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足，见 F-12 两项实测。三份账目的 `loc`、`plan`、`ev`、`status` 与 `rows-update-r20.json` 逐字段一致。seq 148、156、158 对应 G-CAND-155、163、165，`rule-table.md:38,46,48`。现行证据路径存在。工作矩阵 555 个数据行，原件 536 行前六列逐行一致。B03 为 151 已实现、30 未实现、15 待依赖，G 行终态随全批次收口第二段执行。
2. 依赖经导出函数单向。`html-document.js` 的 `decodeEntities`、`documentElements` 由 `page-identity.js:7,14,29,62,67–69` 消费，`visibleText` 由 `page-notice.js:5,79` 消费。移走 HTML 文档证据读取时三项输出均失去用途。`page-notice.js:78` 只提供页面告示结果，生产消费点为 `probe-verdict.js:65,93` 与 `page-identity.js:65`。移走告示判断时这些调用一并失去用途。无新增继承。扫描结果、栈与文本累加器均在调用内创建；告示正则无 `g`、`y`。快照对照为 522 模块、31 个状态持有者，seq 覆盖集合一致。代码超限数为 0。
3. `documentElements` 和 `visibleText` 复用 `scanDocument`，告示定义仍在 `page-notice.js`，未出现第二套持久化、迁移或覆写。
4. 新导出 `visibleText` 有实际生产调用。`scanDocument` 的 `collectText` 两个取值分别有公开消费者，均可运行。告示模块未重新核验平台、UID 或保存 URL。
5. 文档扫描和告示词匹配各有一个实现点。上述缺口分别源于正文证据收集的范围和词尾边界，复检状态仍由既有探活路径写入。

## 独立门禁

| 命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3296 / pass 3295 / fail 0 / cancelled 0 / skipped 1`，`850030.355 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | 1638 个代码文件，`CODE_COUNT=0`。`html-document.js` 16657 B，`page-notice.js` 5219 B |
| 定向串行复验 | 89 个文件，退出 0，`tests 445 / pass 445 / fail 0 / skipped 0` |

体积按派单所列代码后缀。无后缀过滤时共 103 个超限文件（101 PNG、2 JSON）。Node v24.21.0、ripgrep 15.2.0。运行测试的子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机现有代理占用。Windows 对本轮自建短命子进程执行 `taskkill /T /F` 返回拒绝访问。JXL 恢复用例卡在清理阶段，核对本轮测试进程链、回环监听和临时库的健康响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务，原测试继续并报告通过（37635.7809 ms）。

收尾复核 1797 个候选文件、整改报告和 Git HEAD 与起始记录一致。仅写本审核报告，未提交。

CLOSING32_AUDIT_R21: FAIL
