# CLOSING-30 · B04 整改 r3

派单标记 `BATCH=B04 / SEQ=239`。本轮只处理 `artifacts/closing-30/review-r3.md` 的
F-01 与 F-11；F-02、F-03、F-04、F-09、F-10 已闭合，未改动。未提交 git。

## F-01 · seq 135 · 后续页不可解析条目仍被当作遍历结束

根因在 `src/server/platform/adapters/yandere.js` 的目录循环：接收后续页时以原始数组长度
判短页（修复前 `:111-113`），先断页再过滤无效条目；修复前 `:117-148` 过滤 `null`/非对象并输出
`invalidPost=true`，而 `src/server/platform/works/record-fetcher.js:109` 只查 `ok`，
`src/server/crawl/engine.js` 因取数成功与记录耗尽进入完成路径。第 2 页
`{"posts":[null],"tags":{}}` 因此被记成遍历结束。

改法（单一权威仍在适配器：`ok=true` 才表示目录已取全）：

- `src/server/platform/adapters/yandere.js:105-114` 逐条先解析正整数 id；`fullCatalog`
  下任一条目不可解析（`null`/非对象/无正整数 id）即返回
  `{ok:false, outcome:'read_failed', works:[]}`，不再以该页短页结束遍历。
  短页只对「每一条都可解析」的页成立。
- 单页查询（非目录）保持既有 `shape:'invalid'` 与 `invalidPost` 语义
  （`src/server/platform/adapters/yandere.js:153`），由调用方结构化拒绝，不新增第二套判定。

证据：

- `tests/integration/crawl/135-y-resume-boundary.test.mjs:168` 新用例：第 1 页 20 条合法，
  第 2 页分别返回 `[null]` 与 `[合法条目, null]` 两种损坏页。
  `:205-207` 适配器 `ok=false / works.length=0`；
  `:210-214` 记录获取器拒绝为 `posts_failed:read_failed`；
  `:226-234` 真库 + 真引擎为 `failed_retryable / done=unfinished / checked=null`，
  且 `work_source` 为 0（损坏页不留下部分目录）。
- 回环探针 `artifacts/closing-30/probe-rem-r3.log`（脚本
  `artifacts/closing-30/probe-rem-r3.mjs`，复刻 review-r3 的样本）：
  `malformed.adapterOK=false / workCount=0 / run.status=failed_retryable /
  run.done=unfinished / run.checked=null / run.saved=null`。

## F-11 · GM-209 seq 604 / GM-309 seq 609 · 跨页标签分类归属

根因：`src/server/platform/adapters/yandere.js` 在分页循环内每页重置 `queryTypes`，
循环结束后用**末页**分类表解析全部作品。第 1 页作品的标签名字仍在，分类被末页表覆盖；
当末页是合法空页且分类表为 `{}` 时，第 1 页分类被清成 `{}`。

改法：

- `src/server/platform/adapters/yandere.js:75,98,114,125` 收集项改为
  `{ post, types }`：每页 `tags` 分类表随该页作品一起保存，映射时按各自页表解析。
  分类归属只由响应事实决定，无跨页合并、无默认 `general` 补写。
- 下游不变：`src/server/platform/works/record-fetcher.js:110-115` 原样透传
  `tags/tagTypes`；`src/server/platform/works/metadata.js:22,64-85` 仍经同一
  `work_meta` 单列写入，没有第二写入口。

证据：

- `tests/integration/crawl/609-page-tag-types.test.mjs:74` 两页目录（21 条）：
  `:79-80` 记录层第 1 页/末页各自的 `tagTypes`；
  `:84-91` 真适配器 + 真记录获取器 + 真 engine + 真 visit admission 后，
  库中 9001 为 `{audit_artist:artist, first_character:character}`，
  9021 为 `{audit_artist:artist, second_copyright:copyright}`。
- `:94` 合法空末页：`:98-101` 9001 分类保留、未被空页 `{}` 覆盖；`:102` 作品数 20。
- 回环探针 `artifacts/closing-30/probe-rem-r3.log`：
  `wrapped.saved.types` 含 `first_character:character`；
  `emptyShort.saved.types` 相同；`recordLast.tagTypes` 为
  `{audit_artist:artist, second_copyright:copyright}`。

## 同类检索

- K 经 `src/server/platform/adapters/konachan.js:11` 复用同一 `createMoebooruClient`，
  两处修复一并生效，无第二套解析。
- D 的 `tagTypes` 由每条 post 自带的 `tag_string_*` 派生
  （`src/server/platform/adapters/danbooru.js:16-33`），不存在跨页分类表覆盖；
  其目录尾页由 before-ID 游标校验（`:67-74`）拒绝不可用尾页。
- P 为独立协议，不经本适配器。

## 红 → 绿

红态只在测试子进程内把两处修复临时改回候选行为，测试文件保持当前版本
（`artifacts/closing-30/rem-r3-red.mjs`，`node:module.registerHooks`）：

```text
node --import ./artifacts/closing-30/rem-r3-red.mjs --test --test-concurrency=1 --test-reporter=tap `
  tests/integration/crawl/135-y-resume-boundary.test.mjs `
  tests/integration/crawl/609-page-tag-types.test.mjs
# tests 6 / pass 3 / fail 3
not ok 4  135 Y 目录后续页含不可解析条目：短页不得作为遍历结束依据
not ok 5  609/604 分页目录逐页标签分类：上页作品的分类不被后续页覆盖
not ok 6  609/604 合法空末页：上一页作品的分类保留，不被空页分类表清空
```

全文 `artifacts/closing-30/rem-r3-red.log`。恢复修复后同一组：

```text
# tests 6 / pass 6 / fail 0 / duration_ms 2099.2686
```

全文 `artifacts/closing-30/rem-r3-green.log`。两处修复未改动既有用例的绿态：
`tests/integration/platform/adapters.test.js` 9/9 通过（含 R-13 单页分类用例）。

## 门禁实测

| 门禁 | 实际输出 |
| --- | --- |
| 全量串行 `node --test --test-concurrency=1 --test-reporter=tap` | `tests 2955 / pass 2954 / fail 0 / cancelled 0 / skipped 1`，`duration_ms 933765.6778`，退出 0；全文 `artifacts/closing-30/rem-r3-full-tap.log` |
| 单文件体积（受限代码后缀） | `CODE_COUNT=0 / CODE_FILES=1524 / MAX=19926` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0（290 已实现 / 24 待依赖 / 1 未实现） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2079`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0，102 文件 / 536 G / 572 nonG，`zip_compared=true` |
| `git status --porcelain -- src tests` | 只有本轮与 r2 的候选改动；无测试运行残留 |

## 未做与注意

- F-02、F-03、F-04、F-09、F-10 未改动，其 r2/r3 证据继续有效。
- 未提交 git（按派单）。
- `probe-rem-r3.mjs`、`rem-r3-red.mjs` 只是取证脚本，不承载产品逻辑，不被 `src/` 引用。
- 本轮不改 `artifacts/B04/fill.json`、`rule-table.md` 与验收矩阵：F-01 的 seq 135 证据锚点
  （`135-source-progress-facts.test.mjs:44`）未被触碰；F-11 的规则归属是 B02 的 seq 604/609，
  新增用例是证据增量，不改其 loc/status。

## 五项表态（逐条）

| 最高要求 | 本轮结论 |
| --- | --- |
| 1 功能完整 | 成立。F-01 的后续页反例（全坏、一好一坏两种）与 F-11 的跨页分类（两页、合法空末页）均有可运行用例；红态 3/3 复现、绿态 6/6 通过；全量 0 fail。 |
| 2 模块化 | 成立。改动只在来源适配器的分页解析：条目有效性判定与分类归属随页收集，记录获取器/准入/元数据仍经既有导出面；未新增 `extends`、未新增状态持有者，单文件 0 件超限。 |
| 3 禁止补丁套补丁 | 成立。`ok=true` 仍只表示目录可证明取全，判定留在适配器唯一实现；分类归属直接来自响应页事实，没有旁路、兼容层或第二套解析（K 复用同一实现）。 |
| 4 禁止给不存在的东西加判定、校验 | 成立。新增判定只针对实测出现的损坏条目（review-r3 样本 `posts:[null]`）与真实跨页分类表；单页查询语义未改，无新增公开面或不可达分支。 |
| 5 良好修改空间 | 成立。一条「目录页条目必须可解析」规则、一条「分类随页归属」规则，各自只有一处实现；后续改动只需动适配器分页循环。 |
