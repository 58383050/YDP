B12_M6_SECOND_R2: FAIL/3

# B12 M6 二审 r2

复核基线为 `artifacts/B12/review/B12-m6-second.md`。按 `REVIEW.md` §4.2 核查 F-01 至 F-06、r7 改动及直接消费方。

## 候选与门禁

`src/`、`tests/`、`tools/` 按相对路径排序，逐项拼接路径、NUL、单文件 SHA-256 原始字节及 LF 后复算。`files=1389 totalBytes=6882565 fingerprint=657189c734f0aa77850f637da9ceef7c5900ac5cb8ada36c69a2f8c18d57b836`，与派单一致。Node `v24.21.0`。

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子后缀过滤 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js=19763 B` |

## 复核结论

| 编号 | 状态 | 本轮证据 |
| --- | --- | --- |
| F-01 | **CLOSED** | `src/server/identity/input-resolve.js:59-64,73-80,249-252` 将可信 `/i/<PID>` 跳转终点解析成作品，并与直接作品 URL 共用 `resolveWork`。`835-short-link-work.test.mjs` 的成功绑定、平台不符、作品查无三例通过。新增跳转分支的身份回归另列 F-08。 |
| F-02 | **CLOSED** | `src/server/platform/failure.js:49-59` 在 2xx 成功前识别显式挑战。`835-work-challenge.test.mjs` 真路由回放 P/Y/D 三站 2xx 挑战，均 `uncertain`、零候选、零绑定。共享分类器对既有查新调用的回归另列 F-07。 |
| F-03 | **CLOSED** | `src/server/identity/input-resolve.js:88-94` 将终点自报 UID 冲突闸前移。`835-declared-uid-conflict.test.mjs` 的现代页及 302 后旧式页冲突用例通过，均无绑定、旧式冲突未触发画师查询。`831-*` 与 `835-homepage-evidence.test.mjs` 继续覆盖旧式自报头匹配仍需权威核验。 |
| F-04 | **CLOSED** | `src/web/waterfall/DpyAction.vue:33-39` 按实收结算结果选择提示。有目标而全部未完成时发失败提示。`920-dpy-failed-notice.test.js` 经真实 DPY 计算、路由和 UI 回执通过单目标 `failed`；`920-operation-notice.test.mjs` 覆盖空结果、全部失败、部分目标完成和异常。 |
| F-05 | **OPEN** | `src/server/account-health/page-identity.js:23-30` 已拒绝注释、`script`／`style` 以及 `data-name`／`data-content` 旧反例。同一字符匹配仍可把属性值内的文本或未加引号的近似属性值当作主页证据，见下。 |
| F-06 | **CLOSED** | `src/server/account-health/probe-verdict.js:33-50` 一次核对平台与稳定 UID，再给唯一消费者 `page-identity.js:48-50` 传入已确认的 `{origin,uid}`。原重复解析与不可达比较已移除。源码回归和无合成头的 `main.js` 子进程恢复用例通过。 |

### F-05 · 真实主页结构判据仍接受非匹配的 meta

**类别** `REVIEW.md` §1.1，主页正向证据失真。**依据** `artifacts/B12/debt.md:19`（DEBT-11⑤）、`artifacts/B12/rulings.md:130,149-150`（R-07）和派单的 `hasProfileStructure` 正向结构要求。

`src/server/account-health/page-identity.js:28-30` 用字符模式寻找名字和值。空白分隔允许从另一个属性的引号内开始匹配，未加引号的 `preload-data` 备选也缺少值终点约束。对生产 `classifyObservation` 输入 HTTP 200、`text/html`、可信 `/users/18026`、无夹具头的错误页，再提供同 UID 的真实格式画师接口夹具。分别置入以下片段：

```html
<meta name="description" data-template=" name='preload-data' content='{&quot;user&quot;:{&quot;18026&quot;:{&quot;userId&quot;:&quot;18026&quot;}}}' ">
<meta name=preload-data-debug content='{"user":{"18026":{"userId":"18026"}}}'>
```

第一例的真实 `name` 是 `description`，第二例是 `preload-data-debug`。两例在 r6 和 r7 均实得 `verdict=success reason=same_account_homepage apiCalls=1`，与正常主页的任意同 UID 查询结果相同。已归档账号经 `src/server/account-health/probe-runner.js:119-136` 可据此恢复。两例应为 `uncertain` 且不查询画师接口。旧反例已绿，根因仍在同一结构判据。

### F-07 · 共享失败分类把站点挑战写成账号登录失效

**类别** `REVIEW.md` §1.2、§1.5，r7 分类器的直接消费方回归。**依据** `artifacts/B12/rulings.md:130,149,231`（受限保留状态），既有启动查新契约 `src/server/platform/refresh.js:10-14,101-107` 和 `src/server/platform/port-pool.js:12-14`（429 冷却）。派单 F-02 要求对 2xx 挑战关闭绑定写入。

`src/server/platform/failure.js:54-57` 在状态码分支前把所有挑战归为 `requires_login`。真实 `pixiv.js:31-59,80-84` 传递分类，`port-pool.js:336-343` 因而绕过 `http_429` 冷却分支。`refresh.js:69-74,101-103` 把分类解释成凭据失效，并经 `accounts/login.js:324-327` 清除会话、发布 `login_invalidated`。r7 只有 `failure.js:54` 改变了这条路径。

用现有 `tests/integration/platform/_refresh-helpers.js` 的真实适配器、启动查新、登录域和内存会话，先完成夹具登录。然后只拦 `/ajax/user/777/profile/all`，分别回放 `403`、`429`，两例都有 `cf-mitigated: challenge` 和 `Retry-After: 2`，均无 `x-requires-login`。结果如下，冷却记录由既有端口池替身采集，生产分支见上方行号。

| 响应 | r6 | r7 |
| --- | --- | --- |
| 403 挑战 | `http_403`，会话保留，失效事件 0 | `requires_login`，会话由可用变空，失效事件 1 |
| 429 挑战 | `http_429`，会话保留，失效事件 0，冷却 2000ms | `requires_login`，会话由可用变空，失效事件 1，冷却 0 次 |

### F-08 · 新作品终点分支覆盖了已知主页账号身份

**类别** `REVIEW.md` §1.1、§1.2，r7 跳转分支回归。**依据** `artifacts/B12/rulings.md:32-34,219-224`（R-02 明确证据、R-10 旧式主页须核对身份）以及 `src/server/identity/input-resolve.js:81-86` 的现行账号约束。

在真实 `POST /api/identify` 提交 `{url:"https://www.pixiv.net/member.php?id=18026",platform:"P",accountUid:"18026",artistId}`。拦截请求为 302 到 `/en/artworks/555`，该页 200，随后 `/ajax/illust/555` 返回有效记录 `id=555,userId=9001`。r6 返回 `uncertain` 且绑定表为空。r7 返回 `ok`、`P:9001` 强候选，并实际写入 `P:9001` 的自动绑定。

`src/server/identity/input-resolve.js:73-80` 是本轮新增路径：终点匹配作品时只比平台，然后在 `:81-86` 核对显式 `accountUid` 和原主页身份之前调用 `resolveWork`。真实写入沿 `input-resolve.js:145-158` → `identify.js:10-13,27-34`。已声明账号 18026 的旧式主页请求不能以另一位作者的作品记录完成自动绑定。

## 独立取证

逐字节比较 r6 审核镜像与 r7，发现 5 个产品文件、2 个既有测试有改动，新增 4 个测试。r7 构建和验证使用临时镜像，复核 `src/`、`tests/`、`package.json`、`vite.config.js` 共 1368 件，`different=0`。验证使用本地回环或拦截的站点响应，构建与归属输出写入临时目录。

```powershell
node --test --test-concurrency=1 'tests/integration/b12/835-*.test.mjs' 'tests/unit/b12/835-*.test.mjs' 'tests/integration/b12/831-*.test.mjs' 'tests/unit/b12/831-*.test.mjs' 'tests/unit/platform/*.test.js' 'tests/unit/web/920-operation-notice.test.mjs' 'tests/integration/waterfall/920-dpy-failed-notice.test.js' 'tests/integration/dpy/*.test.js' 'tests/unit/b12/946-debt11-production-baseurl.test.mjs' 'tests/unit/account-health/probe-verdict.test.js' 'tests/integration/account-health/*.test.js' 'tests/integration/b12/946-profile-homepage.test.mjs'
node --test --test-concurrency=1 'tests/integration/platform/adapters.test.js' 'tests/integration/platform/refresh.test.js' 'tests/integration/platform/refresh-verify.test.js' 'tests/integration/platform/port-pool.test.js' 'tests/integration/platform/network-health.test.js'
npm.cmd run build
```

- `TARGETED_EXIT=0`，`260 tests / 259 pass / 0 fail / 1 skipped`。跳过项为 `r5 B1 监听不过`，用例报告环境无法构造监听失败。
- `PLATFORM_CONSUMERS_EXIT=0`，`27 tests / 27 pass / 0 fail / 0 skipped`。既有登录失效、单独 429 冷却与网络故障用例通过。
- `BUILD_EXIT=0`，`✓ 747 modules transformed.`，`✓ built in 25.12s`，日志含 Sass 弃用和 chunk 大小提示。
- 临时脚本 `node --test <临时目录>/mirror/r2-probe.mjs` 分别以 `R275_REVIEW_SOURCE` 指向 r6、r7 镜像。输出两套相同输入的实际分类、绑定、会话和冷却状态，见 F-05、F-07、F-08。

## 账目与结构

| seq | `artifacts/B12/fill.json` | `artifacts/B12/rule-table.md` | 实核 |
| --- | --- | --- | --- |
| 835 | 50–55 | 18 | `loc`、`ev`、`status` 相同，锚点与新增三组集成证据均有效，账面 `已实现` |
| 920 | 650–655 | 103 | `loc`、`ev`、`status` 相同，锚点与新增 DPY 回执证据有效，账面 `已实现` |
| 946 | 833–838 | 129 | `loc`、`ev`、`status` 相同，⑤ 的 `page-identity.js:23-75` 及对应测试有效，M5 作品级证据保留，账面 `已实现` |

r7 共用作品分派函数，`identify.js` 仍负责绑定。解析器与探活域通过已核验的 `{origin,uid}` 传参，`pixivUserVerdict` 继续承载站点存在性口径。新改动无 `extends`、新增跨域内部字段访问或新增模块级可变状态。操作提示状态的 `@state-holder`、唯一读取方与两处写入组件仍对应。归属与体积门禁通过。功能和直接消费方回归判定见三条未通过项。

B12_M6_SECOND_R2_END: closed=5/6 fail=3 warn=0
