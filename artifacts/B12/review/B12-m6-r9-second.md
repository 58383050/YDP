B12_M6_SECOND_R3: FAIL/2

# B12 M6 二审 r3

以 `artifacts/B12/review/B12-m6-r7-second.md` 为基线。范围为 F-05、F-07、F-08、r8／r9 改动及直接消费方。

## 候选与门禁

按相对路径排序扫描 `src/`、`tests/`、`tools/`，逐项拼接路径、NUL、文件 SHA-256 原始字节及 LF。复算得到 `files=1392 totalBytes=6899348 fingerprint=5aa711b2ac257722142996753873002e4cd5d9d5c583b8eabcd9a19df7aea271`，与派单一致。Node `v24.21.0`。

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| 按钩子后缀过滤 `src/` 和 `tests/` 中 `Length -gt 20000` 的文件 | `CODE_COUNT=0`，`src/server/main.js=19763 B` |

## 复核结论

| 编号 | 状态 | 本轮结果 |
| --- | --- | --- |
| F-05 | **OPEN** | 外层属性和属性值前缀的原反例通过。文档扫描在原始文本元素中把带连字符的结束标签前缀当成完整结束标签，仍可误恢复停用账号。 |
| F-07 | **CLOSED** | `failure.js:49-60` 保留真实 403、429 分支，把带挑战标记的 2xx 映射为临时 `http_403`。查新会话保留，429 冷却恢复，三站作品识别均零写入。 |
| F-08 | **OPEN** | 旧式主页转作品页的错误绑定已修复，单作者匹配／不匹配及有效短链通过。新共享 UID 检查只看第一位作者，多作者场景仍受上游排列顺序影响。 |

### F-05 · 原始文本元素提前结束，文本内 meta 可触发恢复

**类别** `REVIEW.md` §1.1，主页结构正向证据失真。**依据** DEBT-11⑤（`artifacts/B12/debt.md:19`）、R-07（`artifacts/B12/rulings.md:130,149-150`）及派单要求完整跳过 `script`、`style`、`title`、`textarea` 原始文本，仅采真实 meta 元素。

`src/server/account-health/page-identity.js:23-30,38-85,103-120` 已按文档起点扫描，在标签体中跟踪引号，按独立属性读取 `name === 'preload-data'`。`hasProfileStructure` 已移除旧的三次正则替换。外层 `div data-x`、`data-template`、`preload-data-debug` 及普通的 `script`、`style`、`title`、`textarea` 复跑均为 `uncertain/not_normal_homepage`，画师查询 0 次。外层属性的归档复查用例与四类原始文本的独立复查均为 `{checked:1,restored:0}`，账号保持 `disabled`。

`page-identity.js:88-97` 用 `</${name}\\b` 搜索结束标签。`-` 满足该字符边界，导致扫描在 `</textarea-note>` 或 `</script-note>` 后提前回到查找元素的状态。以 HTTP 200、可信 `/users/18026`、无夹具身份头，分别回放以下局部 HTML，并给画师 API 提供正常匹配 UID 响应：

```html
<textarea></textarea-note><meta name="preload-data" content='{"user":{"18026":{"userId":"18026"}}}'></textarea>
<script type="text/plain"></script-note><meta name="preload-data" content='{"user":{"18026":{"userId":"18026"}}}'></script>
```

本机 Chrome `DOMParser` 两例均输出 `metaCount=0 textContainsMeta=true`。候选的 `classifyObservation` 两例均实得 `success/same_account_homepage`，画师查询 1 次。经真实 `createAccountHealthServices.reviewArchivedAccounts()`、迁移后的 SQLite 和保存的停用账号，两例均实得 `{checked:1,restored:1}`，状态 `disabled` → `active`，调用路径为 `page-identity.js:134-160` → `probe-verdict.js:44-52` → `probe-runner.js:119-136`。应保持 `uncertain/not_normal_homepage`，查询 0 次并保持停用。

### F-07 · 挑战分类、会话和冷却复核通过

`src/server/platform/failure.js:49-62` 保留通道错误、确切登录失效与 HTTP 状态的分流。`2xx + cf-mitigated: challenge` 落入既有临时 `http_403`。按 r2 相同夹具独立复跑启动查新，403 和 429 挑战均保留可用会话，`login_invalidated` 为 0。429 的实际结果是 `http_429` 和 `cooled:[{port:0,ms:2000}]`。冷却记录由既有端口池夹具采集，产品分支为 `src/server/platform/port-pool.js:336-343`。`835-work-challenge.test.mjs` 经真实识别路由检验三站 2xx 挑战，全部 `uncertain`、零候选、零绑定。`refresh-challenge.test.js` 和平台集成套件通过。

### F-08 · 显式 UID 只校验首位作者，人工确认随作者顺序变化

**类别** `REVIEW.md` §1.1、§1.2，r8 新增 UID 检查与多候选契约不一致。**依据** R-02（`artifacts/B12/rulings.md:26,32-34`）要求多作者进入人工确认，派单要求两个 URL 入口共同核对显式 `accountUid`。

`src/server/identity/input-resolve.js:75-95` 会挡住已识别主页转作品页。上轮 `member.php?id=18026` 跳到另一作者的作品复跑得到 `uncertain`、绑定表为空。`835-homepage-work-endpoint.test.mjs` 和 `835-short-link-work.test.mjs` 验证了正常短链、单作者 UID 匹配与冲突分支。

两个 URL 入口（`input-resolve.js:88,259`）共用的 `resolveWork` 在 `:65-69` 只比较 `result.candidates[0]`。D 站的 `:235-243` 按作品作者标签顺序查询，`:199-218` 保留候选顺序。若首位通过，整个数组交给 `identify.js:18-36` 入队，数组中其余 UID 未核对。

经真实 `POST /api/identify`、适配器和 SQLite 复测，目标画师为新登记项，请求均带 `platform:"D",accountUid:"601",artistId`。两件夹具作品只有同一组作者标签的排列不同：

| 作品响应 `tag_string_artist` | 实际结果 | 自动绑定 |
| --- | --- | --- |
| `alpha beta`（UID 601、602） | `ok`，601 和 602 都有 `queued:true` 与实际候选 ID | 0 |
| `beta alpha`（UID 602、601） | `uncertain`，空候选、无人工复核项 | 0 |

同样的作者集合和显式 UID 产生了不同的持久化结果。第一例把显式 UID 之外的候选写入人工队列，第二例丢掉整个多作者复核入口。单作者通过项尚不能关闭这条共享约束。

## 实测

逐字节比较 r7 复核镜像与工作区，r8／r9 累计修改 `page-identity.js`、`input-resolve.js`、`failure.js` 及一个平台夹具，新增三个测试。复核 r9 临时镜像的 `src/`、`tests/`、`package.json` 和 `vite.config.js` 共 1371 个文件，`different=0`。用本地临时库、假平台和拦截响应取证。

```powershell
node --test --test-concurrency=1 'tests/unit/b12/946-meta-attr-lexer.test.mjs' 'tests/unit/b12/946-debt11-production-baseurl.test.mjs' 'tests/integration/b12/835-*.test.mjs' 'tests/unit/b12/835-*.test.mjs' 'tests/integration/b12/831-*.test.mjs' 'tests/integration/platform/*.test.js' 'tests/unit/platform/*.test.js' 'tests/integration/account-health/*.test.js' 'tests/unit/account-health/*.test.js' 'tests/integration/b12/946-profile-homepage.test.mjs'
npm.cmd run build
node --test --test-concurrency=1 <临时镜像>/r3-probe.mjs
```

- `TARGETED_EXIT=0`，368 条，367 通过、0 失败、1 跳过。跳过为既有 `r5 B1 监听不过`，用例报告环境无法构造监听失败。真实 `main.js` 默认 Pixiv 请求与正向恢复用例通过。
- `BUILD_EXIT=0`，`747 modules transformed`，18.57 秒。日志含既有 Sass 弃用及 bundle 块大小提示。
- 独立探针打印 7 个主页输入的分类、查询次数和归档结果，以及两个多作者作品请求的真实候选 ID。F-05、F-08 列出输入和输出。另用本机 Chrome `DOMParser` 复核 F-05 两段 HTML 的元素结构，`DOM_EXIT=0`。

## 账目与结构

- `fill.json:50-55,833-838` 与 `rule-table.md:18,129` 的 835、946 `loc`／`ev`／`status` 逐项相等。核对 `input-resolve.js:74,255`、`page-identity.js:23-162`、`failure.js:57` 和三个新增证据文件。三行机械核对同时覆盖现存 920 行，账面均为 `已实现`。
- 改动继续使用公开函数和现有依赖注入。主页词法处理只服务于画师主页身份证据。作品分派只服务于输入证据解析，写绑定仍归现有识别路由。分类器继续输出既有临时故障名。差异中未见新增继承、未登记可变状态或新增公用 API。F-05、F-08 的运行结果决定本轮未通过。
- 唯一工作区写入为本报告。构建产物、临时库、探针及归属快照在临时目录。

B12_M6_SECOND_R3_END: closed=1/3 fail=2 warn=0
