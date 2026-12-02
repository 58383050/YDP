B12_M6_FIRST_R5: FAIL/1

# B12 M6 一审 r5

基线为 `artifacts/B12/review/B12-m6-r4-first.md`。范围为 F-02、F-07、本轮主页结构解析和其直接消费方。

## F-02 · OPEN · 预载数据结构识别仍未闭合

类别为需求义务失真（`REVIEW.md` §1.1）。以 `G_CURRENT_EFFECTIVE_CLEAN.json:986,1034`（G-CAND-155、G-CAND-163）和 `artifacts/B12/debt.md:19` 为依据，须有可信的同账号正常主页结构证据。

已有进展。`src/server/account-health/page-identity.js:44` 在发画师查询前检查正文。独立复跑错误页、登录表单、空或占位 HTML 三例，均得 `uncertain/not_normal_homepage` 且查询数为 0。原候选的默认配置 `main.js` 子进程绿，使用 `tests/unit/b12/_946-pixiv-intercept.mjs:13` 的扁平 `user.id` 夹具。结构通过后由 `page-identity.js:60`–`:69` 复用 `pixivUserVerdict`，缺失 `error:false` 仍不确认。

同一新解析器有两个可复现的边界问题。

1. **按 UID 索引的数据被拒绝。** `page-identity.js:34` 只读 `data.user.id` 或 `data.user.userId`。公开的 Pixiv 客户端实现读取 `#meta-preload-data` 后从 `preloadData.user` 的键取画师 UID，可据此构造按 UID 索引的回放；该来源说明的是客户端支持的结构。此次未取得当前 Pixiv 官方页面原始 HTML。 [PixivUserBatchDownload 源码](https://greasyfork.org/ja/scripts/17879-pixivuserbatchdownload/code#L325)
   - 临时副本只将正向主页夹具的预载 JSON 换为 `{"user":{"18026":{"userId":"18026"}}}`，保留最终 URL、响应状态和画师接口响应，未匹配请求限制为回环。执行 `node --test --test-name-pattern='无 baseUrl 覆盖' tests/unit/b12/946-debt11-production-baseurl.test.mjs`，真实子进程在 `:366` 实得 `{checked:1, restored:0}`，退出码 1。直接分类器回放得 `uncertain/not_normal_homepage`，查询数 0。现有正例只能证明扁平夹具与代码吻合，实际页面格式仍缺可核对的原始样本。
2. **HTML 注释中的文字被当成有效标签。** `page-identity.js:23`–`:30` 在全文搜 `<meta>`，所以注释中的预载标签也通过。离线向真实 `classifyObservation` 提交同账号 URL、HTTP 200、`text/html`、空身份头以及 `<html><head><!-- <meta name="preload-data" content='{"user":{"id":"18026"}}'> --></head><body><h1>Temporary error</h1></body></html>`，画师接口使用 `{error:false,body:{userId:18026}}`。实得 `success/same_account_homepage`、查询数 1。该正文没有有效 meta 元素，不能作为正常主页结构证据。这条回放只验证解析行为，不推断生产错误页出现该正文的频率。

两项均来自 r5 新增的同一结构判定。F-02 保持 OPEN，沿用 r3 的熔断登记。验收需以可核对的主页响应样本证明正向结构，并确认注释文本不产生结构证据。

## F-07 · CLOSED · 夹具头严格门槛恢复

`src/server/account-health/probe-verdict.js:36`–`:45` 有夹具身份头时先要求 `pageKind === 'profile'`，再要求 `accountUid` 精确一致。`probe-verdict.test.js` 原边界与 `946-debt11-production-baseurl.test.mjs:284` 新例均通过。独立回放空 `pageKind` 加匹配 UID，实得 `uncertain/not_profile_page`，画师查询 0 次。

## 独立运行记录

| 命令 | 实际输出 |
| --- | --- |
| `node --test tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/account-health/probe-verdict.test.js tests/unit/b12/878-login-fault-vs-network.test.mjs "tests/integration/account-health/*.test.js"` | `tests 74 / pass 74 / fail 0 / skipped 0`，退出码 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，158 已实现、3 待依赖、1 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | `SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests,tools -Recurse -File` 按钩子扩展名过滤 `Length -gt 20000`，`(Get-Item src/server/main.js).Length` | `CODE_COUNT=0`，`main.js=19763` |

候选指纹使用 `node --input-type=module` 遍历 `src`、`tests`、`tools`，按正斜杠相对路径排序，逐项拼接路径、NUL、单文件 SHA-256 原始 32 字节、LF 后整体取 SHA-256。实得 `files=1385 totalBytes=6866308 fingerprint=aed97185ef34626c8b0e0d02e6226e919250e38d42705136df29ecde7ed4bb34`，与派单一致。946 的 `loc`、`ev`、`status` 对照 `fill.json:835`、`rule-table.md:129` 一致，`page-identity.js:22-66` 位于实际 70 行源码内。

B12_M6_FIRST_R5_END: closed=1/2 fail=1 warn=0
