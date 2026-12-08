# CLOSING-30 · B04 整改 r4

派单标记 `BATCH=B04 / SEQ=239`。本轮只处理 `artifacts/closing-30/review-r4.md` 的 **F-01**；
F-11 已由 r4 关闭，未改动。未提交 git。

## F-01 · seq 135 · 非作品 ID 仍可写库、成为 Y 游标并报遍历结束

根因在 `src/server/platform/adapters/yandere.js` 的身份判定：先用 `Number(post.id)` 转换、
再用 `String(post.id)` 作身份键。`true` 经 `Number()` 得 1、`[9021]` 得 9021，两者都通过
正整数判定；适配器随后把 `"true"` / `"9021"` 交给记录层，engine 写 `work_source`、Y 游标与
完成状态。同一身份在映射处又算了一次（修复前 `:129-131`），两处口径相同地接受损坏值。

### 改法

- **身份规则只留一处**：新增 `src/server/platform/adapters/booru-work-id.js:4` `workIdOf(rawId)`。
  只认响应里**原始值**是正整数（`typeof rawId === 'number' && Number.isSafeInteger(rawId) && rawId > 0`），
  返回统一十进制身份键；布尔、数组、数字字符串、小数、缺失一律返回 `null`。不做 `Number()` 转换。
- **Y 目录**：`src/server/platform/adapters/yandere.js:107-117` 每页逐条先算 `sourcePid`，
  `fullCatalog` 下 `null` 即整轮 `read_failed`（`:111`），并把身份键随条目一起保存；
  映射直接使用保存值（`:132`），删除第二次判定。短页只在「每条都可解析」时成立。
- **Y 单条核实**：`src/server/platform/adapters/yandere.js:168` `verifyId` 改用同一 `workIdOf`，
  响应 `id` 不是正整数时不再能冒充被请求作品。
- **D 目录（同类）**：`src/server/platform/adapters/danbooru.js:66-75` 同样逐条校验；
  分页游标改用已校验的身份键（`:77-80`），只判「必须严格变小」，不再对末条重复一次身份校验；
  映射使用保存值（`:86-87`）。
- 记录层与 engine 不改：`record-fetcher.js:108-109` 仍以 `ok` 决定成败，
  `engine.js:197-201` 的取数失败路径已落为 `failed_retryable`，不写作品、不写游标、不报完成。
  不在下游重复校验上游已保证的身份不变量。

### 证据

- `tests/integration/crawl/135-y-resume-boundary.test.mjs:238` 新用例（第 1 页 20 条合法，
  第 2 页分别给 `id: true`、`[9421]`、`"9421"`、`9421.5`、缺 id 五种损坏条目）：
  `:287-288` 适配器 `ok=false / works=0`；`:290-294` 记录层拒绝为 `posts_failed:read_failed`；
  `:306-315` 真库 + 真 engine 为 `failed_retryable / done=unfinished / checked=null /
  cursor=null / work_source count=0`。
- `tests/integration/crawl/135-d-catalog-damaged.test.mjs:34` D 同类用例：
  `:69-77` 适配器与记录层拒绝；`:89-97` 任务 `failed_retryable / unfinished / checked=null /
  work_source count=0`。
- `tests/integration/crawl/135-y-post-identity.test.mjs:9` `verifyId` 用例：
  `:30-34` 数组与布尔 id 均 `ok=false / identity_mismatch`；`:35-37` 正整数 id 仍按原契约匹配。
- review-r4 的独立回环反例原样重跑（进程内替换探针夹具，生产模块按候选加载）：
  `true` 与 `[9021]` 两组 `malformed` 均为
  `adapterOK=false / workCount=0 / status=failed_retryable / done=unfinished /
  checked=null / cursor=null / invalidPidStored=false / saved=null`。
  同一探针的合法对照 `wrapped` 仍为 `finished / checked=21 / cursor="9021"`，证明修复未伤及正常目录。

## 同类检索

- **D**：修复前实测 `{"ok":true,"count":21,"last":"true"}`——短页的 `id:true` 同样被写成作品身份。
  本轮一并修复，用例见上。
- **K**：`src/server/platform/adapters/konachan.js:18` 复用 `createMoebooruClient`，同一修复生效，无第二套解析。
- **Y `verifyId`**：同一 `String(post.id)` 比较，一并改为 `workIdOf`。
- **P**：作品号来自 profile/all 与用户输入的字符串，协议不同；`pRecord` 未改，不在本规则范围。
- **下游**：`record-fetcher.js`、`engine.js`、`source-progress.js` 未新增身份判定；
  完成/游标只消费适配器 `ok` 与已处理的记录。

## 红 → 绿

先跑新用例取红态（修复前）：

```text
not ok 5 - 135 Y 目录条目 id 不是正整数…
  boolean: 非作品 ID 的目录页不可信
  true !== false
# tests 5 / pass 4 / fail 1
```

再用仅测试子进程生效的回退钩子（`artifacts/closing-30/rem-r4-red.mjs`：删除两处目录守卫、
恢复 `String(post.id) === String(id)`）复现全部红态：

```text
node --import ./artifacts/closing-30/rem-r4-red.mjs --test --test-concurrency=1 --test-reporter=tap `
  tests/integration/crawl/135-y-resume-boundary.test.mjs `
  tests/integration/crawl/135-d-catalog-damaged.test.mjs `
  tests/integration/crawl/135-y-post-identity.test.mjs
# tests 7 / pass 3 / fail 4
not ok 1  135 D 目录条目 id 不是正整数…
not ok 2  135 Y 单条核实 verifyId…
not ok 6  135 Y 目录后续页含不可解析条目…（r3 守卫被同一钩子移除）
not ok 7  135 Y 目录条目 id 不是正整数…
```

去掉钩子后同一组：`# tests 7 / pass 7 / fail 0`。

## 测试夹具同步

`tests/integration/identity/1098-startup-source-discovery.test.mjs:104` 的假站点原来把查询号
原样作为 JSON 字符串 id 回包（`{ id: '62' }`）。真实 `/post.json` 的作品 id 是 JSON 数字，
故改为 `Number(id)`；用例断言未改，该文件 17/17 通过。

## 门禁实测

| 门禁 | 实际输出 |
| --- | --- |
| 定向：Y 续跑/分页、D 目录、Y 单条核实 | `7 tests / 7 pass / 0 fail`，退出 0 |
| 定向：`tests/integration/platform`、`crawl`、`identity` 全部用例 | `450 tests / 450 pass / 0 fail`，退出 0 |
| 定向：`tests/integration/download`、`waterfall`、`tests/unit/platform`、`crawl`、`b12` | `641 tests / 640 pass / 0 fail / 1 skipped`，退出 0 |
| 全量串行 `node --test --test-concurrency=1` | `2958 tests / 2957 pass / 0 fail / 1 skipped`，`duration_ms 1008698.0574`，退出 0 |
| 单文件体积（钩子受限后缀） | `CODE_COUNT=0 / CODE_FILES=1527 / MAX=19926`（`tests/integration/waterfall/view.test.js`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0（290 已实现 / 24 待依赖 / 1 未实现） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2079`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0（102 文件 / 536 G / 572 nonG / `zip_compared=true`） |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B04 artifacts/acceptance` | 退出 0 |

全量测试数由 r4 的 2955 增至 2958，对应本轮新增的 3 条用例（Y 目录、D 目录、Y verifyId）。

## 未做与注意

- 未提交 git（按派单）。
- 未改 `artifacts/B04/fill.json`、`rule-table.md` 与验收矩阵：seq 135 的既有证据锚点仍有效，
  本轮新增用例是证据增量；终局勾选按最高要求 1 第二段统一执行。
- `artifacts/closing-30/rem-r4-red.mjs` 只是红态取证脚本，不承载产品逻辑，不被 `src/` 引用。

## 五项表态（逐条）

| 最高要求 | 本轮结论 |
| --- | --- |
| 1 功能完整 | 成立。F-01 的五个损坏 id 样本（布尔、数组、数字字符串、小数、缺失）在 Y 与 D 两条目录链上均有可运行用例；红态 4 例复现、绿态 7/7 通过；review-r4 的独立回环反例两组均不再写库/写游标/报完成；全量 0 fail。 |
| 2 模块化 | 成立。身份规则集中在一个纯函数模块，Y/D 经导出函数使用；目录循环只在适配器内，记录层/engine/进度投影经既有导出面消费 `ok` 与记录；未新增 `extends`、未新增 `@state-holder`、无新增模块级可变状态；单文件 0 件超限（新模块 475 B）。 |
| 3 禁止补丁套补丁 | 成立。修复落在原解析循环内：身份只算一次并随条目传递，映射与分页游标消费同一结果；没有覆写、旁路、兼容层或第二套解析（K 复用同一客户端）。 |
| 4 禁止给不存在的东西加判定、校验 | 成立。判定只覆盖实测出现的损坏条目（`true`、`[9021]`、数字字符串、小数、缺 id）；下游不重复校验适配器已保证的身份；未新增公开面（`workIdOf` 仅适配器内部使用），未写不可达分支。 |
| 5 良好修改空间 | 成立。一条「作品 id 必须是响应里的正整数」规则只有一处实现；Y/D 的目录与单条核实都指向它；后续调整身份口径只改 `booru-work-id.js`。 |
