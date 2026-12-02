B12_M6_SECOND_R1: FAIL/6

# B12 M6 二审 r1

范围为 835（R-02／R-10）、920（R-04）和 946⑤（R-07／DEBT-11⑤）。946 作品级已有实现仅核对账目与直接回归。

## 候选与验证

独立按 `m6-r6.md` §5 的拼接算法扫描 `src/`、`tests/`、`tools/`，得到 `files=1385 totalBytes=6868120 fingerprint=3b064f55b7b9d54446f73b9f2648daaf669c9bc1092af50062b34c7a3ed9c4d9`，与派单一致。Node `v24.21.0`。

| 命令 | 实际结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，已实现 158 / 待依赖 3 / 未实现 1 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子后缀及 `Length -gt 20000` 过滤 | `CODE_COUNT=0`，`src/server/main.js=19763 B` |

### 独立运行记录

构建和测试在临时镜像执行。复核 1364 个 `src/`、`tests/`、`package.json` 和 `vite.config.js` 文件，`different=0`。依赖沿用当前 `node_modules`。测试输出、构建产物及归属快照均落在临时目录。取证通过本地回环、内存库或拦截的站点响应运行。

```powershell
node --test --test-concurrency=1 'tests/unit/b12/835-*.test.mjs' 'tests/unit/web/920-operation-notice.test.mjs' 'tests/unit/b12/946-debt11-production-baseurl.test.mjs' 'tests/integration/b12/831-*.test.mjs' 'tests/integration/b12/946-profile-homepage.test.mjs' 'tests/integration/cover/743-purge-artist-only.test.js' 'tests/unit/account-health/probe-verdict.test.js'
```

`TARGETED_EXIT=0`，`tests 79 / pass 79 / fail 0 / skipped 0`。包括真实 `main.js` 默认 Pixiv 恢复用例。

```powershell
node --test --test-concurrency=1 'tests/unit/b12/*.test.mjs' 'tests/integration/b12/*.test.mjs' 'tests/integration/account-health/*.test.js' 'tests/integration/identity/*.test.js' 'tests/integration/cover/*.test.js' 'tests/integration/notifications/*.test.js' 'tests/unit/account-health/*.test.js' 'tests/unit/platform/*.test.js' 'tests/unit/web/920-operation-notice.test.mjs' 'tests/integration/waterfall/*dpy*.test.*'
node --test --test-concurrency=1 'tests/integration/dpy/*.test.js'
npm.cmd run build
```

- `REGRESSION_EXIT=0`，`tests 711 / pass 710 / fail 0 / skipped 1`。跳过项为 `r5 B1 监听不过`，用例报告环境无法构造监听故障。
- `DPY_EXIT=0`，`tests 7 / pass 7 / fail 0 / skipped 0`。包含逐目标 `partial` 与 `completed` 独立结算。
- `BUILD_EXIT=0`，`✓ 747 modules transformed.`，`✓ built in 17.97s`。构建日志含 Sass 弃用和 chunk 大小提示。
- 补充观测执行 `node --test <临时镜像>/review-probe.mjs`。脚本打印实际端点、绑定、提示和探活结果。F-01 至 F-05 给出输入、实际输出和对应调用链。

## 835 · 添加画师

`tests/unit/b12/835-input-kinds.test.mjs:19-62` 经真实 HTTP 路由和适配器覆盖八类基础输入，并确认同一 P 账号重复提交只留一条绑定。多候选套件实测排入人工队列，账号表为空。查无、非 2xx、403 挑战与网络失败的既有用例通过。`835-homepage-evidence.test.mjs` 和 `831-member-php-p-api-verification.test.mjs` 覆盖无自报头的 Pixiv 正常主页，以及旧式入口或终点带匹配自报头时的权威查询。旧反向守卫 `Test-Path tests/unit/b12/835-deny-work-pid-as-p-homepage.test.mjs` 输出 `False`。

### F-01 · 可信作品短链到达终点后丢失作品身份

**类别** `REVIEW.md:11` 需求义务缺失。**依据** `artifacts/B12/rulings.md:26-35,244-248,278`（R-02、R-10）。

`src/server/platform/source-url.js:229-237` 将 `/i/<PID>` 留给出网核实。`src/server/identity/input-resolve.js:231-241` 将未解析的 URL 交给 `resolveHomepage`。该入口取得完整的 200 最终响应后，在 `input-resolve.js:65-66` 只反解主页，终点 `/en/artworks/<PID>` 落入 `UNCERTAIN`。作品作者查询因此没有发出。

用真实 `POST /api/identify`、临时 SQLite 和 `MockAgent` 回放 R-10 原样例 `/i/1107960` → 302 → `/en/artworks/1107960` → 200，并准备同 PID 的正常作者响应。实际得到 HTTP 200、`{"outcome":"uncertain","candidates":[]}`，`/ajax/illust/1107960` 拦截仍待消费，账号绑定数为 0。裁决要求在这个已取得可信终点的入口提取 PID，并据此识别作者。

### F-02 · 作品证据忽略显式挑战信号并写入绑定

**类别** `REVIEW.md:11-12` 需求失真与传输契约断裂。**依据** `artifacts/B12/rulings.md:130,149,231`（R-07 首先判断受限，R-10 挑战保留未知）及派单 835 的失败零绑定断言。

`src/server/platform/http-get.js:209-215` 采集 `cfMitigated`。`src/server/platform/failure.js:49-58` 在 2xx 路径仍给 `ok`，`src/server/platform/adapters/pixiv.js:89-101` 将作品正文投影成成功记录。`src/server/identity/input-resolve.js:137-151` 随即把作者外键变成强证据，交 `identify.js:11-13,27-34` 自动关联。现有 403 挑战用例由 HTTP 状态挡住。

在同一个真实路由夹具用 `{pid:"555",artistId}`，将 `/ajax/illust/555` 回放为 HTTP 200、`cf-mitigated: challenge`，正文含匹配 PID 和 `userId:"9001"`。实际返回 `outcome=ok`、`strength=strong`、`binding_origin=auto`，账号表新增 `P:9001`。显式挑战信号应让写路径保持关闭。

### F-03 · 旧式主页分支忽略终点自报身份冲突

**类别** `REVIEW.md:11-12` 证据闸失真与既有调用行为回归。**依据** `artifacts/B12/rulings.md:32-34,219-224`（R-02 强证据须明确指向唯一画师，R-10 旧式 UID 须核验），以及当前通用主页门槛 `src/server/identity/input-resolve.js:78-82`。

`src/server/identity/input-resolve.js:73-82` 在检查自报账号之前提前分派旧式页。`input-resolve.js:119-131` 查询 URL 所指 UID 是否存在，随后直接生成 `homepage_link`。画师接口确认 UID 存在，终点响应自报身份冲突仍然存在。同一请求在现代主页分支因冲突返回 `uncertain`。

实测 `POST /api/identify` 提交 `/member.php?id=18026` 和目标画师 ID。终点 HTTP 200、自报 `x-account-uid: 999`，画师接口返回 `error:false`、`body.userId:"18026"`。实际得到 `strength=strong`、`account_uid=18026`、`binding_origin=auto`。该输入应保持未绑定，旧式接口核验仍须覆盖自报头匹配的情形。

## 920 · 全局操作提示

`src/web/App.vue:20-23` 在 `v-main` 外挂载提示条。`src/web/dashboard/ResultsPage.vue:39` 仍独立挂载 `NewArtistToasts`。`OperationNotice.vue:4-11,32-51` 使用固定视口底部，文案集中于 `operation-labels.js:3-12`，组件只读 `currentOperationNotice`。冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:10037-10053` 的 `v-snackbar` 提供成功／错误配色、160px 最小宽度和 2000ms 超时，Vuetify 2.7 本地样式提供 8px 外距、14px × 16px 内距和圆角。清封面链经 `CardContextMenu.vue:83-87` 和 `cover-api.js:38-51` 对 HTTP 结果发成功或失败提示。`920-operation-notice.test.mjs` 的定时器实测 1999ms 仍可见，2000ms 状态归空。

### F-04 · DPY 全部失败时显示成功提示

**类别** `REVIEW.md:11-12` 业务结果与 UI 回执断裂。**依据** `artifacts/B12/rulings.md:62-70`（R-04 只报操作已完成或失败）及派单要求按 DPY 提交结果触发提示。

`src/server/dpy/computation.js:48-61,105-109` 将已结算的 `failed`／`partial` 结果与 `computationId` 一起返回，`src/server/dpy/routes.js:14-18` 正常回包。`src/web/waterfall/dpy-api.js:10-15` 保留 `results`。`src/web/waterfall/DpyAction.vue:33-39` 无条件发成功键，只有抛异常才发失败键。对话框自身会读取失败状态并显示重试入口（`DpyConfirmDialog.vue:7-12,30`）。

用内存迁移库、真实 DPY 计算与路由处理器、真实前端 API 及 SFC `confirm()` 回放单目标取数失败。实际回执含 `results:[{artistId:1,platform:"P",status:"failed",failedAccountUids:["18026"]}]`，同一次操作的提示为 `{"text":"DPY 标记已提交","type":"success"}`。既有 `920-operation-notice.test.mjs:120-141` 只测返回空结果和抛错，漏掉了这个正常业务响应分支。

## 946⑤ · 生产探活恢复

`src/server/main.js:82-88` 注入 `config.platformBaseUrl`，`src/server/config.js:34` 缺省指向 `https://www.pixiv.net`。`src/server/platform/profile.js:10-15` 构造 `/users/<uid>`，`src/server/account-health/probe-runner.js:119-136` 用分类结果决定恢复。测试 `946-debt11-production-baseurl.test.mjs:381-397` 启动真实 `main.js` 子进程，拦截默认 Pixiv 请求，在无 `x-page-kind`／`x-account-uid` 的情况下取得 `POST /api/account-health/archived-review` 200 和 `{checked:1,restored:1}`。按 UID 索引、错键／错 UID、注释内标签的既有用例全过。`probe-verdict.js:35-45` 的夹具头分支要求 `pageKind === 'profile'` 和精确匹配的 `accountUid`。`page-identity.js:66-75` 复用 `pixivUserVerdict`，缺少 `error:false` 的反例仍为 `uncertain`。

### F-05 · 非真实 meta 结构可触发恢复

**类别** `REVIEW.md:11` 主页正向证据失真。**依据** `artifacts/B12/debt.md:19`（DEBT-11⑤）、`artifacts/B12/rulings.md:130,149-150`（R-07）和派单对正常主页正向结构的要求。

`src/server/account-health/page-identity.js:23-27,35-40` 剔除 HTML 注释后在整段页面匹配字符模式，`\bname` 和 `\bcontent` 也接受 `data-name` 和 `data-content`。因此错误页中的非主页数据也会通过 `page-identity.js:50`，随后只需画师存在即可返回成功。生产调用 `probe-runner.js:121-136` 会据此恢复被停用账号。

直接调用生产 `classifyObservation`，保持可信 `/users/18026`、HTTP 200、`text/html`、无夹具头，使用错误页正文。把可通过的 UID 索引 JSON 放在两种位置分别运行。第一种是 `<script type="text/plain">` 内的 `<meta name="preload-data" ...>` 字符串。第二种是 `<meta name="description" data-name="preload-data" data-content='{"user":{"18026":{"userId":"18026"}}}'>`。两例实测均查询 `/ajax/user/18026?full=1` 一次，并返回 `{"verdict":"success","reason":"same_account_homepage"}`。在实际 HTML 结构中，第一例没有 meta 元素，第二例没有所需的真实 `name` 和 `content` 属性。两例应保留不确定且不触发画师查询。

### F-06 · 主页身份核验重复校验上层已保证的不变量

**类别** `REVIEW.md:14` 不可达校验分支。**依据** `AGENTS.md:13` 最高要求 4。

`src/server/account-health/probe-verdict.js:33-44` 先解析 `(obs.finalUrl, expected.baseUrl)` 并以 `sameAccount` 核对精确平台和 UID，失败立即返回。`src/server/platform/profile.js:80-85` 明确保证 `parsed` 非空和两字段对应。全仓调用检索只有该处使用 `confirmHomepageIdentity`。调用前没有异步间隙，`src/server/account-health/page-identity.js:45-49` 却用相同参数重新解析并再次处理 `parsed === null`、解析平台不符、UID 不符。进入 P 分支后，这三类失败在该调用契约下不可达。P 站专属分派、独立的主页正文证据和站点画师裁决各有实际义务。

## 账目与结构

| seq | `fill.json` | `rule-table.md` | 实核 |
| --- | --- | --- | --- |
| 835 | L50–55 | L18 | `loc`／`ev`／`status` 逐值相等，4 个实现路径的行号和证据文件有效，账面 `已实现` |
| 920 | L650–655 | L103 | `loc`／`ev`／`status` 逐值相等，6 个实现路径的行号和证据文件有效，账面 `已实现` |
| 946 | L833–838 | L129 | `loc`／`ev`／`status` 逐值相等，8 个实现路径的行号和证据文件有效，账面 `已实现`。M5 作品级证据保留，⑤ 的实现和测试已附入 |

表同步及锚点通过。F-01 至 F-05 是功能与证据覆盖缺口，表校验通过仍须按实际行为复核这三行的交付判定。

- **依赖与职责。** `http/routes.js` 装配平台客户端，`identity/identify.js` 处理 HTTP 与绑定，`identity/input-resolve.js` 解析输入证据。移走身份输入分辨，`input-resolve.js` 唯一导出及子流程一起失效。`account-health/page-identity.js` 的唯一导出服务于主页身份证据。移走该证据核验，HTML 和 API 观测转换一起失效。域用例可离开 UI 运行。核对新 import 和调用面，未见反向依赖或跨域读取内部字段。
- **组合、状态、体积。** 改动未新增 `extends`。`operation-notice.js:1,7-24` 登记持有可观察提示与定时器。唯一生产读方是 `OperationNotice.vue:16-23`，写方是 `CardContextMenu.vue:85` 与 `DpyAction.vue:36,39`，与快照一致。`CODE_COUNT=0`，`main.js=19763 B`。
- **权威与公开面。** 绑定沿 `identify.js:27-34` → `binding.js#autoAssociate` → `writeBinding`，Pixiv 画师存在口径共用 `pixivUserVerdict`，提示文案表保持私有。`workLinkOf`、`resolveIdentifyInput`、`confirmHomepageIdentity` 和新增提示导出均有生产消费者。F-06 给出重复校验的精确路径，F-02 给出同一挑战事实未传递到作品适配器的路径。

## WARNING

- **W-01 · 835 桌面调用范围。** `src/web/misc-search/artist-search.js:108-121,150-155` 只给完整 URL 调用 `/api/identify`，裸编号和标签仍走本地检索。`src/web/artist-panel/SourceManagerModal.vue:220-236` 走单独的人工绑定入口。本轮 835 派单指明审核 `/api/identify`，因此把 UI 调用覆盖记作观察。
- **W-02 · 920 覆盖层值。** `src/web/shell/OperationNotice.vue:37` 的 `z-index: 1100` 未在冻结样式块找到来源，原 snackbar 对应的本地 Vuetify 样式默认 `1000`（`node_modules/vuetify/src/components/VSnackbar/_variables.scss:31`）。底部、配色、圆角和间距的已核取值见 920 节，按 `REVIEW.md` §2 记录覆盖层样式差异。

## 审核结论

r6 候选指纹复算吻合。定向、相关域回归、构建、校验器、体积与账目同步均通过。功能证据和结构核查共发现 6 条阻断，涉及作品短链、挑战与身份冲突、DPY 结果提示、主页正向证据和重复身份校验。

B12_M6_SECOND_R1_END: fail=6 warn=2
