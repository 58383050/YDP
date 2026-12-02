B12_M6_FIRST_R8: FAIL/1

# B12 M6 一审 r8

复核基线为 `artifacts/B12/review/B12-m6-r7-second.md`。按 `REVIEW.md` §4.2 只核查 F-05、F-07、F-08 的根因闭合、r8 Diff 及直接消费方回归；F-05 仍存在同一根因的可复现漏口。

## 候选与门禁

候选指纹按 `src/`、`tests/`、`tools/` 相对路径默认排序，逐项拼接路径、NUL、单文件 SHA-256 原始 32 字节及 LF 后复算：

```text
files=1392 totalBytes=6894523 fingerprint=2d980612b4af131ecfb064ac28a7d6b3eed4d7646e8776301e95d3fb8fa4cf2b
```

与派单一致；Node `v24.21.0`。测试与构建后再次复算不变。

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子后缀过滤 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js=19763 B` |

本轮改动文件体积：`page-identity.js=4737 B`、`input-resolve.js=12961 B`、`failure.js=4935 B`，均未接近 20 KB。

定向域回归：

```text
node --test --test-concurrency=1 tests/unit/b12/946-meta-attr-lexer.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/integration/b12/835-homepage-work-endpoint.test.mjs tests/integration/b12/835-short-link-work.test.mjs tests/integration/b12/835-work-challenge.test.mjs tests/integration/platform/refresh-challenge.test.js 'tests/unit/platform/*.test.js' 'tests/integration/platform/*.test.js'
tests 212 / pass 211 / fail 0 / skipped 1
EXIT=0
```

跳过项为既有 `r5 B1 监听不过`：本机候选口被外部进程占用，环境无法构造监听失败，不是本轮回归。前端构建同轮记录 `npm.cmd run build` → `BUILD_EXIT=0`、`✓ built in 21.39s`。

## 逐项复核

| 编号 | 状态 | 本轮证据 |
| --- | --- | --- |
| F-05 | **OPEN** | 新增用例覆盖 `data-template` 引号内伪结构及 `preload-data-debug` 两例并通过，但 `page-identity.js:34-63` 的 `metaTagBodies` 仍只从全文任意 `<meta` 起扫描，未先判断该位置是否位于外层元素的引号属性值内。外层属性内嵌 `<meta>` 仍被判为真实主页结构，并可经真实归档复查路径恢复停用账号。见下。 |
| F-07 | **CLOSED** | `src/server/platform/failure.js:56-60` 先判 2xx，仅 `2xx + cf-mitigated: challenge` 映射 `http_403`；非 2xx 的 403/429 保留原分类。`refresh-challenge.test.js` 三例通过：403 挑战保留 `http_403`、会话不清、无 `login_invalidated`；429 挑战保留 `http_429`、冷却 2000ms、不重发；200 挑战映射 `http_403` 且作品识别 uncertain、零绑定。 |
| F-08 | **CLOSED** | `src/server/identity/input-resolve.js:75` 先解析入口；`:83-88` 仅在入口非主页形态时允许短链终点转作品，主页入口跳到作品页直接 uncertain；`:60-69` 对 `input.accountUid` 做唯一作者核对，`:88` 与 `:259` 两个作品分派点共用。`835-homepage-work-endpoint.test.mjs` 四例通过，覆盖 member.php 主页跳作品页不符约束、短链正例、直接作品 URL 正反例。 |

### F-05 · 外层属性值内的 `<meta>` 仍可伪造主页证据

**类别** `REVIEW.md` §1.1（需求义务失真）并触发 §1.5（真实可复现的状态恢复缺陷）。**依据** 派单 F-05「HTML 属性词法解析，不穿透引号内部」及 `artifacts/B12/m6-r8.md` 对 `page-identity.js:23-100` 的整改声明。

`src/server/account-health/page-identity.js:34-63` 的 `metaTagBodies` 使用：

```js
const start = lower.indexOf('<meta', at);
```

该查找不知道 `start` 是否落在外层元素的属性值内；随后才从 `<meta` 之后开始跟踪引号。因此下面这种外层 `data-x` 属性值中的 `<meta>` 会被当成真实元素，`parseAttributes` 再接受其 `name=preload-data`：

```html
<html><body>
<div data-x="<meta name=preload-data content='{&quot;user&quot;:{&quot;18026&quot;:{&quot;userId&quot;:&quot;18026&quot;}}}'>"></div>
</body></html>
```

用生产 `classifyObservation` 回放同一 UID 的主页响应，实际输出：

```text
outer-div-attr {"verdict":"success","reason":"same_account_homepage"} calls=1
quote-inside-single {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
debug-prefix {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
positive {"verdict":"success","reason":"same_account_homepage"} calls=1
```

这不是仅分类层的理论问题。用真实 `createAccountHealthServices`、临时 SQLite、已置 `disabled` 的 P 账号和同一响应体运行 `reviewArchivedAccounts()`，实际输出：

```text
seeded {"applied":true,"state":"disabled"}
result {"checked":1,"restored":1}
state active
requests ["https://www.pixiv.net/users/18026","https://www.pixiv.net/ajax/user/18026?full=1"]
```

即伪造的主页结构成功触发 `/ajax/user/18026?full=1`，并经 `probe-runner.js:121-136` 的唯一恢复写回路径把账号从 `disabled` 恢复为 `active`。这与二审 r2 点名的 `data-template` 引号内伪结构属于同一根因：非真实 `<meta>` 元素被当作主页正向证据。新增 `946-meta-attr-lexer.test.mjs` 只覆盖了「`<meta>` 标签自身属性值内」和「无引号前缀」两例，未覆盖「外层元素属性值内出现完整 `<meta>`」。

F-05 未闭合；需让 `metaTagBodies` 在寻找 `<meta` 前跳过外层标签的属性引号区间，或等价地先完成 HTML 标签/属性词法扫描，只从真实元素起点识别 `<meta>`。整改后应补一条外层属性内嵌 `<meta>` 的负例，并断言 `confirmHomepageIdentity` 的 `fetchGet` 为 0 次、归档账号保持 `disabled`。

## 账目与结构

`fill.json` 与 `rule-table.md` 的 835、946 行 `loc`、`ev`、`status` 逐字一致；两行锚点均无 `MISSING`、无 `OUT_OF_RANGE`。`946` 的账面仍为 `已实现`，但 F-05 使该行⑤项的主页结构证据暂不成立，整改后需复核账目。

本轮 Diff 未新增 `extends`、未新增未登记模块级可变状态、未发现深引用内部私有字段；F-07 与 F-08 的直接消费方回归通过。F-05 的结构问题仍位于 `page-identity.js` 的既有唯一实现点，没有发现第二套主页结构判定。

B12_M6_FIRST_R8_END: closed=2/3 fail=1 warn=0
