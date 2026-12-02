B12_M6_FIRST_R6: PASS

# B12 M6 一审 r6

基线为 `artifacts/B12/review/B12-m6-r5-first.md`。复核范围为 F-02 的两个边界、本轮 Diff 及其直接调用方。

## F-02 · CLOSED

- **按 UID 索引的预载数据。** `src/server/account-health/page-identity.js:35`–`:40` 在目标 UID 是 `user` 自有键时读取该条目并核对身份。`:50` 把结构验证放在画师接口调用前，`:66`–`:75` 继续通过权威 `pixivUserVerdict` 接受正向身份。`tests/unit/b12/_946-pixiv-intercept.mjs:13` 已改用按 UID 索引的正文。`tests/unit/b12/946-debt11-production-baseurl.test.mjs:381` 的默认配置真实 `main.js` 子进程用例独立通过，断言请求 `/users/18026` 后恢复 `{checked:1, restored:1}`。上游响应由夹具回放。
- **注释边界。** `src/server/account-health/page-identity.js:24` 先移除 HTML 注释再匹配标签。`tests/unit/b12/946-debt11-production-baseurl.test.mjs:296` 通过。独立回放确认仅有注释标签时判不确定，注释在有效标签前时仍使用有效标签。
- **身份边界。** `tests/unit/b12/946-debt11-production-baseurl.test.mjs:305` 的错误键及错误条目 UID 均通过。独立回放另将正确 `userId` 放在错误键下，仍返回 `uncertain/not_normal_homepage`，查询数为 0。

补充回放用 `node --input-type=module` 导入实际 `classifyObservation`，传入同源 `/users/18026`、HTTP 200、`text/html`、空身份头以及下表正文，注入可记录请求且返回 `error:false` 与匹配 UID 的画师接口。实际输出如下。

| 正文 | 判定 | 画师接口请求 |
| --- | --- | --- |
| 正确 UID 键与 `userId` | `success/same_account_homepage` | `/ajax/user/18026?full=1` 一次 |
| 正确 meta 仅在 HTML 注释中 | `uncertain/not_normal_homepage` | 0 |
| 键为 999、条目 `userId` 为 18026 | `uncertain/not_normal_homepage` | 0 |
| 键为 18026、条目 `userId` 为 999 | `uncertain/not_normal_homepage` | 0 |
| 被注释的错误 UID 标签之后有有效标签 | `success/same_account_homepage` | `/ajax/user/18026?full=1` 一次 |

本轮改动集中在私有 `hasProfileStructure`，唯一生产入口仍经 `probe-verdict.js:44` 转入。正向结构、同一账号的接口证据与三态分类各沿现有职责。直接消费方回归通过。两份 B12 账的 `page-identity.js:22-66` 仍落在实际文件内。

## 独立运行记录

| 命令 | 实际输出 |
| --- | --- |
| `node --test tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/account-health/probe-verdict.test.js "tests/integration/account-health/*.test.js"` | `tests 75 / pass 75 / fail 0 / skipped 0`，退出码 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，158 已实现、3 待依赖、1 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | `SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests,tools -Recurse -File` 按钩子扩展名过滤 `Length -gt 20000`，`(Get-Item src/server/main.js).Length` | `CODE_COUNT=0`、`main.js=19763` |

用 `node --input-type=module` 遍历 `src`、`tests`、`tools`，按正斜杠相对路径排序，将每条路径、NUL、文件 SHA-256 原始 32 字节、LF 拼接后整体取 SHA-256。输出 `files=1385 totalBytes=6868120 fingerprint=3b064f55b7b9d54446f73b9f2648daaf669c9bc1092af50062b34c7a3ed9c4d9`，与派单一致。

B12_M6_FIRST_R6_END: closed=1/1 fail=0 warn=0
