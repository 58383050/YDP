# CLOSING-32 独立审核 r14

## 候选与范围

`BATCH=B03`，`SEQ=25`。以本席 `review-r13.md` 为基线，核 `rem-r13.md`、本轮改动与直接调用方。Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 `5814e58c116927e9248113e4eb2dc8dc67b0164923464d29bd1e673e350aca17`。`src/`、`tests/` 和三份账目共 1791 个文件，按路径排序，每行以文件 SHA-256、两个空格、路径和 LF 组成清单，清单 SHA-256 `96bf0a2f10d59f01af921a68cc414c4a5a4bb5efb1ce3b345561fb8dba30ee2e`。

## F-12 仍阻断

**类别：需求义务失真（`REVIEW.md` §1.1），已保存主页探活对页面告示和画师个人说明的归属判错。** G-CAND-155（R02=B）、163（H02=A）、165（H04=B）要求从同一账号的真实正常主页取得可靠恢复证据，排除错误和拦截页。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

### 上轮样本与共享解码器

- 原样运行 `review-r13.md` 第一段脚本，D 站 6/6 通过。`API requests` 告示和 `Access&Tab;denied` 均为 `uncertain / disabled / 1703196800000`，`custom illustration commissions` 所在真实资料页为 `success / active / 0`。三个原样本均已修正。另跑 `node artifacts/closing-32/_repro-r13-matrix.mjs`，31 例 `BAD=0`，退出 0。
- 运行 `review-r12.md` 两段脚本，D 站 6/6、P 站 6/6，均退出 0。运行 `review-r13.md` 第二段脚本，P 站 8/8，退出 0。合法大小写、无分号属性引用的后继字符、双层编码与 SVG 状态仍按原预期判定。以 Python `html.entities.html5` 对照 `decodeEntities` 的 17 个命名空白写法，17/17 相符。

### 本轮同类回归

使用真实停用路由、临时库和回环 HTTP。各例停用 D 站账号 `db-3`，将 `/users/123` 登记为可信保存主页，推进 30 天后由 `runDueProbes()` 访问该路径。各页均返回 HTTP 200，保留同一个账号标题与 `<h1>`。表中结果依次为 verdict、实际账号状态、下次复检时间。

| 独立样本 | 预期 | 实际 |
| --- | --- | --- |
| `artistRequestsFromNewClients`，画师暂不接新客户请求，现有客户仍可联系 | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `artistRequestsFromNewClientsControl`，只把 `requests` 换成 `commissions` | 恢复 | `success / active / 0` |
| `artistPortraitRequestsUppercase`，画师暂不接 `PORTRAIT requests` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `artistPortraitRequestsLowercase`，只把 `PORTRAIT` 换成 `portrait` | 恢复 | `success / active / 0` |
| `siteRequestsFromNetwork`，站点暂不接受此网络发来的请求 | 复检 | `uncertain / disabled / 1703196800000` |
| `siteApiRequests`，站点暂不接受 API 请求 | 复检 | `uncertain / disabled / 1703196800000` |
| `siteApiRequestsForWork`，站点暂不接受此作品的 API 请求 | 复检 | **`success / active / 0`** |
| `siteApiRequestsForWorkExplicitSubject`，同一告示加 `This site is` | 复检 | `uncertain / disabled / 1703196800000` |

- `src/server/account-health/page-identity.js:120–136` 单凭 `requests` 后接 `from` 就认定为站点接口请求，对 `from new clients` 和 `from this network` 得到同一否定结论。另以至少两个大写字母判接口名，普通画师说明只改变大小写就改变主页判定。两例经 `probe-verdict.js:94–98` 落入 `not_normal_homepage`，正常账号保持停用。
- `page-identity.js:102–106,129–136` 的前置修饰词量词贪婪消耗 `API requests for this `，将第 2 组捕获成 `work`。实际捕获为 `["API requests for this ","work",""]`，`isArtistScope` 为 `true`。去掉 `for this work` 时捕获 `["API ","requests",""]`，`isArtistScope` 为 `false`。两种传达相同服务故障的告示走不同分支。错误页经 `page-identity.js:162–173`、`probe-verdict.js:94–105` 得到 `success`，再经 `probe-runner.js:57–67,204–209` 恢复账号并取消复检。
- 三个结果都经过本轮 `ARTIST_SCOPE` 与条件分支。将任意 `from` 补语归为站点请求的判断在 r12 已出现，本轮继续生效。大小写推断与贪婪捕获问题由本轮实现直接触发。需按 `REVIEW.md` §4.1 对同一归属根因熔断，重看可用于归属的上下文及证据边界，或由主控提请用户裁定。连续补充词表无法处理已实测的捕获组错位和介词归属冲突。

### 可运行复现

在仓库根目录运行以下 PowerShell。只替换 r9 已验证夹具里的样本，停用、探活、入库和断言均使用原代码。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@"
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['artistRequestsFromNewClients', profile('Artist profile. Temporarily unavailable for requests from new clients. Existing clients can still contact me.'), 'success'],
  ['artistRequestsFromNewClientsControl', profile('Artist profile. Temporarily unavailable for commissions from new clients. Existing clients can still contact me.'), 'success'],
  ['artistPortraitRequestsUppercase', profile('Artist profile. Temporarily unavailable for PORTRAIT requests.'), 'success'],
  ['artistPortraitRequestsLowercase', profile('Artist profile. Temporarily unavailable for portrait requests.'), 'success'],
  ['siteRequestsFromNetwork', profile('Temporarily unavailable for requests from this network. Please try again later.'), 'uncertain'],
  ['siteApiRequests', profile('Temporarily unavailable for API requests. Please try again later.'), 'uncertain'],
  ['siteApiRequestsForWork', profile('Temporarily unavailable for API requests for this work. Please try again later.'), 'uncertain'],
  ['siteApiRequestsForWorkExplicitSubject', profile('This site is temporarily unavailable for API requests for this work. Please try again later.'), 'uncertain'],
];
"@
$program=[regex]::Replace($section.Groups['program'].Value, '(?s)const cases = \[.*?\];', [System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

实际退出 1，`tests 8 / pass 5 / fail 3`。三项失败的实测状态见上表。

## 账目与结构

- 三载体逐字段核对 3/3。`148 → G-CAND-155`、`156 → G-CAND-163`、`158 → G-CAND-165` 的实现位置、验收计划、实际证据、状态，与 `rows-update-r13.json` 一致，`rule-table.md:38,46,48` 对齐。`fill.json` 与批次表均为 151 已实现 / 30 未实现 / 15 待依赖。矩阵 555 行，其中原件 536 行前六列逐行一致。按批次口径核验证据和 seq 覆盖，终局 G 行判定依收口判据第二段执行。
- `html-document.js` 的 `decodeEntities` / `documentElements` 只由生产端 `page-identity.js:6` 调用，两者共同提供 HTML 文档证据抽取所需的字符解码和元素记录。`page-identity.js` 的 `isNormalHomepage` / `confirmHomepageIdentity` 由 `probe-verdict.js:8,87,98` 使用，分别提供保存页结构证据和 P 站身份核验。测试通过 `probe-verdict.js` 的公开分类入口以及 `confirmHomepageIdentity` 直接复验两条消费路径。职责各自随其对应问题一并消失。依赖方向、函数注入和导出面保持原有契约。相较 r12，归属快照 521 模块、31 个状态持有者，持有者与覆盖集合相同。查表仅初始化后读，带 `g` 的告示表达式在调用内创建。无新增 `extends` 或模块级可变状态。
- 字符解码仍由 `decodeEntities` 提供，告示判定集中于 `pageUnavailable` 和其内部归属函数。无新增公开面、第二套实现、覆写链或迁移。`requests` 的语义同时受到名词捕获位置、后接介词与字母大小写支配，独立改动一个文案形态即可能改变另一形态结果。最高要求第 1 项仍不成立，F-12 保持阻断。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3280 / pass 3279 / fail 0 / cancelled 0 / skipped 1`，`938108.7953 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`；`page-identity.js` 10888 B，`html-document.js` 15776 B |
| 定向串行复验（B03 和 account-health 单元、集成目录，另加 B12 的 835、946 两文件、831 以及 599 所在平台否定用例文件） | 84 个测试文件，退出 0，`tests 429 / pass 429 / fail 0 / skipped 0` |

体积检查按派单列明的代码后缀：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。同时记录 `AGENTS.md` §6 无后缀过滤示例原样口径，共 103 个超限文件，均为测试夹具（101 PNG、2 JSON）。全仓使用 Node v24.21.0、ripgrep 15.2.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过为 `r5 B1 监听不过`，候选端口 7911–7918 已被本机现有代理占用。Windows 沙箱对本轮自建短命子进程的 `taskkill /T /F` 复验为退出 1、拒绝访问，同样的清理调用使 `80 npm start 在解码器缺失时仍能进入数据库恢复模式` 在收尾停留。核实进程链归属、回环监听和临时库的 `/api/health` 实际返回 `200 / db_corrupt` 后，只结束该用例启动的临时服务。原测试进程继续，JXL 用例实报通过（`181764.4455 ms`），全仓命令退出 0。

收尾复核 1791 个候选文件与整改报告指纹一致。本轮仅写审核报告，未提交。

CLOSING32_AUDIT_R14: FAIL
