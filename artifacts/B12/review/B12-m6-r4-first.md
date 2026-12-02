B12_M6_FIRST_R4: FAIL/2

# B12 M6 一审 r4

基线为 `artifacts/B12/review/B12-m6-r3-first.md`。本轮限于 F-02、F-03、F-06 和 r4 Diff 的直接回归。

## F-02 · OPEN · 主页自身结构仍可被画师资料查询替代

类别为需求义务缺失（`REVIEW.md` §1.1）。`G_CURRENT_EFFECTIVE_CLEAN.json:986,1034`（G-CAND-155、G-CAND-163）要求证实正常主页结构，排除错误、登录、验证码或拦截页；`artifacts/B12/rulings.md:148`–`:150` 要求受限保持原状态。

`src/server/account-health/probe-verdict.js:29`–`:33` 已把带标记的 HTTP 200 挑战页、错误页及已声明非 HTML 的响应挡在核验前。独立向真实分类器输入上述三类响应，得到 `uncertain/not_normal_homepage` 且画师接口调用数均为 0。正常无合成头的默认配置子进程用例继续通过。

同文件 `:35`–`:52` 不检查无标记 HTML 是否为正常主页。一旦同账号 URL 反解成功，`:40`–`:42` 允许画师资料接口成功直接满足恢复判定。将主页正文分别设为错误页、登录表单，保留同一最终 URL、HTTP 200、`text/html` 和空身份头，离线分类器均返回 `success/same_account_homepage`，各发出 1 次画师查询。

独立复现到生产组合根：临时副本只将 `tests/unit/b12/_946-pixiv-intercept.mjs` 的主页正文 `<html>profile</html>` 换为 `<html><title>Service unavailable</title><h1>Temporary error</h1></html>`，并限制未匹配请求只准回环。运行 `node --test --test-name-pattern='无 baseUrl 覆盖' tests/unit/b12/946-debt11-production-baseurl.test.mjs`，结果 `tests 1 / pass 1 / fail 0`，说明真实 `main.js` 子进程在错误正文下仍满足 `:330` 的 `{checked:1, restored:1}` 断言。该反例保留 r3 熔断结论，画师存在性与正常主页结构仍需各有成立证据。

## F-03 · CLOSED · 946 两账锚点同步

`artifacts/B12/fill.json:835` 和 `artifacts/B12/rule-table.md:129` 均为 `page-identity.js:8-35`，独立对照 946 的 `loc`、`ev`、`status` 得 `sync=true`。实际文件 40 行，所列区间位于实现内。`verify-batch-table.mjs B12` 通过。派单所述 37 行是描述层偏差，实际锚点有效。

## F-06 · CLOSED · 画师证据复用唯一规则

`src/server/account-health/page-identity.js:4,24`–`:39` 将传输响应解包后交给平台的 `pixivUserVerdict`。本模块仅消费 `present`，自身没有继续独立判定画师 UID 与成功标记。独立向真实分类器提供正常类型的无头主页和 HTTP 200 的 `{body:{userId:18026}}` 画师响应，实际发出 1 次查询并返回 `uncertain/uid_not_confirmable`。对应定向用例通过。

## F-07 · 新增 FAIL · 仅匹配 UID 头即可绕过主页结构

类别为直接联动回归（`REVIEW.md` §1.1、§4.2）。依据 G-CAND-163（`G_CURRENT_EFFECTIVE_CLEAN.json:1034`），主页结构不可核实时保持不确定。r3 的 `probe-verdict.js` 在 `hasFixtures` 成立后还拒绝 `pageKind !== 'profile'`。r4 把检查移到 `src/server/account-health/probe-verdict.js:29`–`:33`，允许空 `pageKind`，随后 `:39`–`:44` 只要账号头存在且匹配即可放行。

独立离线调用 `classifyObservation`，输入 `{status:200,finalUrl:'https://www.pixiv.net/users/18026',headers:{pageKind:'',accountUid:'18026',contentType:'text/html'},body:'<html><title>Temporary error</title></html>'}`，期望身份为同站 P:18026。实得 `success/same_account_homepage`，注入的画师查询函数调用数为 0。`tests/unit/account-health/probe-verdict.test.js:151`–`:153` 同轮将原先只清空 `pageKind` 的断言改成同时清空 `accountUid`，新断言没有覆盖这项行为变化。F-02 的无头分支会进行画师查询，本项在查询前已放行，两者需分别回归。

## 独立运行记录

| 命令 | 实际输出 |
| --- | --- |
| `node --test tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/account-health/probe-verdict.test.js tests/unit/b12/878-login-fault-vs-network.test.mjs "tests/integration/account-health/*.test.js"` | `tests 70 / pass 70 / fail 0 / skipped 0`，退出码 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，158 已实现、3 待依赖、1 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | `SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests,tools -Recurse -File` 按钩子扩展名过滤 `Length -gt 20000`，`(Get-Item src/server/main.js).Length` | `CODE_COUNT=0`、`main.js=19763` |

通过 `node --input-type=module` 对 `src`、`tests`、`tools` 文件按正斜杠相对路径排序，将各路径、NUL、文件 SHA-256 原始 32 字节、LF 拼接后整体取 SHA-256。输出 `files=1385 totalBytes=6863025 fingerprint=b6627f40416bfb44b14ed1b1fa874e68232a886bac6c98810af05bbcbb9b3afa`，与派单一致。反例夹具只改于临时副本。

B12_M6_FIRST_R4_END: closed=2/3 fail=2 warn=0
