# B03 / M1 地基前置核对（只读，非审核）

- 日期：2026-11-04
- 范围：`src/`、`tests/`、`package.json`、`vite.config.js`、`playwright.config.js`，对照
  `artifacts/B03/construction-plan.md` §2.5 / §3 / §5.3 / §5.5 / §10.1 与 `artifacts/B03/evidence/m1-deferred.md`。
- 性质：只核工程纪律与可执行性，不判规则对错；不是一审，不产生审核结论。
- 写入：仅本文件。未改源码、未改 `construction-plan.md` / `fill.json` / `rule-table.md`、未提交 git。
  `npm run build` 按指令重建了 `dist/web/`（`.gitignore` 已忽略，不入库）。
- 搜索口径：产品代码限 `src/`、`tests/`；`_intake/`、`sources/frozen/` 为只读原件，不计入。

## 1. 依赖单向（web → /api → routes → 领域 → repository → db）

**结论：PASS**

证据：

- `src/web` 不 import 服务端模块、不 import `node:sqlite`、不拼外部 URL：
  - `src/web/main.js:1-4`、`src/web/App.vue:16`、`src/web/shell/AppBar.vue:8`、`src/web/shell/theme.js:1-3`、
    `src/web/shell/store.js:1` 的 import 全部是 `vue`/`vuetify` 或 `web/` 内部相对路径。
  - `src/web/shell/api.js:2` `BASE = '/api'`；`src/web/shell/api.js:5` 只 `fetch(BASE + path)`。
- `identity/routes.js` 只解包/校验/调用，无判定：`src/server/identity/routes.js:22-35`（`requireFields`/`requireId`）、
  `:42-52`（selection）、`:57`（confirm）、`:62-65`（deny）、`:70-80`（accounts）、`:85-101`（PATCH 分派）、
  `:106`（unbind）、`:111`（conflicts）。PATCH 的 `status` 分支是端点动作映射，不含阈值/仲裁判定。
- `repository` 不被反向依赖：`src/server/identity/repository.js:1-8` 无任何 import，仅接收注入的 `db`；
  全仓 import `identity/repository.js` 的只有组合根 `src/server/main.js:5` 与测试夹具
  `tests/integration/identity/_fixture.js:5`。
- 组合根装配：`src/server/main.js:12-21`（`createIdentityRepository` → `createIdentityRoutes` → `createHandler`）。
- 跨域只读一处：`src/server/artist-panel/query.js:3` 调 `identity/names.js#hoverNames`，属 §3.3 已登记的只读查询。

处置建议：**建议改（非阻断）**。`routes.js:44`、`:50-51`、`:87`、`:106` 直调 `repo.getArtist/getAccount/setSelection/isSelected`，
方向仍向下、也无判定，但字面跳过了 §3.2 的「routes → 服务/纯函数 → repository」一层。可在 M2 起统一经域用例函数，
或在方案 §3.3 登记为允许的直调；不建议为此改现有行为。

## 2. 写表唯一入口

**结论：PASS（产品代码）**

证据：

- 全仓 `src/` 的 SQL 写语句只出现在 `src/server/identity/repository.js`：
  `:13`、`:23`、`:47`、`:59`、`:69`、`:71`、`:77`、`:95`、`:135`、`:136`、`:140`、`:143`、`:148`、`:157`、
  `:160`、`:165`、`:166`、`:185`、`:204`、`:209`。
- 迁移 SQL 为 DDL：`src/server/db/migrations/001-005`；005 只有 `ALTER/CREATE`（`005_identity_columns.sql:5-56`）。
- `routes.js`、`names.js`、`binding.js`、`conflicts.js`、`artist-panel/query.js`、`src/web/**` 无 SQL 写入；
  `src/server/identity/routes.js:104` 的 `DELETE` 是 HTTP 方法字符串，处理体 `:106` 调 `unbindAccount`。
- 账号行插入只有一处：`src/server/identity/binding.js:104` 调 `repo.addAccount`；调用方为 `writeBinding`（`:62-114`）。

处置建议：**建议改（非阻断）**。测试侧有两类直接写库：
`tests/integration/server/db.test.js:69`、`:75`、`:81` 直接 `INSERT`（M0 唯一键/CHECK 约束测试，非产品写路径，建议保留并在方案登记豁免）；
`tests/integration/identity/conflicts.test.js:15-28`、`:50`、`:53` 与 `tests/integration/identity/names.test.js:94-95`
直调 `repo.addAccount` 造夹具，绕过 `writeBinding`，与 §9.1「夹具一律经真实 API 建立」不一致。建议后续夹具改走
`writeBinding`（冲突样本可用 `writeBinding` 两次到不同画师），不在本轮改。

## 3. 出网

**结论：PASS（M1 零出网）**

证据：

- `src/` 全量搜索 `fetch(` / `http.request` / `https.request` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `node:https`：
  命中仅 `src/web/shell/api.js:5`（浏览器端 fetch 相对 `/api`）与 `src/server/main.js:1`（`node:http` 建服务，非客户端）。
- `src/server/platform/http-get.js` 未建；`src/server` 内无任何客户端出网调用。
- `tests/` 内 `fetch`/`http.request` 仅访问 `127.0.0.1` 本地测试服务（`routes.test.js:14,20,86`、`http.test.js:14,20,28,64`）；
  `https://example.test/1`（`binding.test.js:20`、`repository.test.js:17`）只是证据对象字符串，未被请求。
- `identity/identify.js` 未建（方案 §2.5 第 118 行）；M1 的 33 条（seq 11、12、56、58、67、72、537—559、561—564）
  在 `construction-plan.md` §7 的对应行（序号 3、4、7、8、11、12 与 122—149）中，主落点均为
  `identity/{binding,names,repository,conflicts}.js` 或负向核验，**没有一条以 identify.js 为主落点——无**。seq 10（唯一指向 identify.js 的行）在 §8 归 M5
  （`construction-plan.md:583`）；seq 539 的规则主落点仍是 `binding.js`，identify.js 只是将来的触发面。
- 与 §5.3 一致：`tests/unit/platform/egress-whitelist.test.js` 未建；§5.3 第 294 行明写「M0 阶段无文件时的空通过不计证据」，
  等 `platform/http-get.js` 建立时同建即可，本轮不补。

处置建议：**不改**。补一条登记建议见「发现但非本轮职责」第 3 项（539 触发面）。

## 4. 绑定入口

**结论：PASS**

证据（服务端全部端点，`src/server/identity/routes.js:37-113` + `src/server/main.js:14-19`）：

| 方法 | 路径 | 性质 | 绑定写入 |
|---|---|---|---|
| POST | `/api/artists/:id/selection` | 勾选写 | 否（`repo.setSelection`） |
| POST | `/api/binding-candidates/:id/confirm` | 绑定入口① | 是，`confirmCandidate` → `writeBinding`（`binding.js:134`） |
| POST | `/api/binding-candidates/:id/deny` | 否认候选 | 默认否；`createIndependentArtist` 分支才 `writeBinding`（`binding.js:156`，549 已登记于 `m1-deferred.md:46`） |
| POST | `/api/accounts` | 绑定入口② | 是，`routes.js:72` → `writeBinding` |
| PATCH | `/api/accounts/:id` | 入口②内改显示名/标无效/归档/恢复 | 否（状态机，不新增账号行） |
| DELETE | `/api/accounts/:id` | 入口②内删除账号（解绑） | 否（`unbindAccount`，`binding.js:168-176`） |
| GET | `/api/identity/conflicts` | 只读 | 否 |

- 账号新建只有 `POST /api/accounts` 与候选确认两条；无 `POST /api/artists`、无 `/api/bindings|links|merges`。
  `tests/integration/identity/routes.test.js:28-44` 已把该端点集固化为断言。
- 所有绑定写入都汇到 `identity/binding.js#writeBinding`：`routes.js:72`、`binding.js:125`（强证据自动）、`:134`（确认）、`:156`（否认后独立建档）；
  `repo.addAccount` 仅 `binding.js:104` 调用。与 §5.5 第 319 行「所有绑定写入只经 `writeBinding`」一致。
- 对照裁定一（§5.5 第 317-324 行）：人工绑定入口只有候选确认与来源管理弹窗两处；`PATCH/DELETE` 是入口②内的来源管理编辑，
  不是第三条入口。`DELETE` 是解绑写口，但 §5.1 第 266 行已明列为入口②内动作，不构成「平行解绑口」。
- `main.js` 仅额外挂 `GET /api/health`（`:14-19`），不涉及绑定。

处置建议：**不改**。`deny + createIndependentArtist` 会在入口①内写一条 account（549 分支），已登记，不视为新入口；
建议 M5 建面时 `SearchCandidates.vue` 只暴露该分支于候选上下文，不再另设独立建档按钮（属 M5 验收，非本轮）。

## 5. 无多余物

**结论：FAIL**（一项仓库杂物 + 若干未登记项；无定时器、无假数据、无缺 seq 支撑的字段）

证据：

- 定时器/轮询：`src/` 搜索 `setInterval|setTimeout|setImmediate|requestAnimationFrame|poll|轮询` **0 命中**。
- 占位假数据：`src/` 搜索 `TODO|FIXME|mock|fake|dummy|lorem|placeholder|临时|占位|待补|stub` **0 命中**；
  `App.vue:5-11` 的 content/panel/modal 宿主是空容器，属方案 §6.1 的 M5 挂载点，不是假数据。
- 字段：`005_identity_columns.sql` 每列均有 seq 注释（`:5,9,12,14,18,20,23,26,30,33-41`），未发现无 seq 支撑的列。
- 多余文件：仓库根 `tmp_scan.py`（262 B，2026-11-04 18:24，未跟踪、未被 `.gitignore` 覆盖）为一次性读 `fill.json` 的脚本，
  含绝对路径，不属 §2.5 任何条目。
- 未使用导出/无消费者（均能对到 §2.5 文件与 seq，故不判为「将来可能用」的字段，但当前无生产调用方）：
  `repository.js:153 listFetchScope`（全仓无调用）、`theme.js:29 setDark`（无调用）、`shell/routes.js:8 openTarget`（无调用）、
  `shell/api.js:19 api`（无调用）、`binding.js:7,9,26,35,43,53`（`STRONG_EVIDENCE_KINDS`/`classifyEvidence`/`resolveBinding`/
  `registerArtist`/`confirmArtist`/`resumeIdentification`）、`names.js:14,57,67,80`（`applyArtistNames`/`searchArtists`/
  `falsifyAlias`/`restoreAlias`）——除 `classifyEvidence` 为内部使用外，其余仅测试调用，生产触发面在 M2/M5。
  `store.js:5 panelOpen` 被 `AppBar.vue:3` 切换但当前无组件消费（M5 面板未建）。
- 方案外结构：`005_identity_columns.sql:50-56` 新建 `identity_event` 表，有 seq 支撑（72/537/538/539/548），但
  `construction-plan.md` §4 表清单（第 224-246 行）未列该表；`main.js:14-19` 的 `GET /api/health` 也不在 §5.1 端点表（第 256-281 行）。

处置建议：
- **必须改**：删除根目录 `tmp_scan.py`（或移出仓库；如确需保留，纳入 `.gitignore` 的临时规则并在方案登记）。
- **建议改**：`identity_event` 补登方案 §4（归属 identity）；`GET /api/health` 补登 §5.1（标注运维探针，Playwright
  `playwright.config.js:11-13` 依赖它做就绪探测）。
- **不改**：上述无消费者导出与空宿主；它们各自对应 §2.5 文件与 seq，属 M1 域层/ M0 壳，删除反而破坏 M2/M5 接缝。
  建议在 `m1-deferred.md` 增一行「已建但当前无生产调用方」清单，避免 M6 误当端到端已通。

## 测试与校验器实跑

| 命令 | 结果（末行/关键行） |
|---|---|
| `npm test` | `tests 47` / `pass 47` / `fail 0` / `duration_ms 1076.703`（末行） |
| `npm run build` | `✓ built in 3.43s`；`dist/web/index.html 0.40 kB`、`assets/index-*.css 702.08 kB`、`assets/index-*.js 97.68 kB`；`EXIT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条）` |
| `node tools/verify-batch-table.mjs B03` | `PASS BATCH-TABLE B03`（统计：未实现 196） |

说明：首次用 `2>&1` 捕获 build 时 PowerShell 把 stderr 的 sass 弃用告警计成 `Exit Code 1`；改为不重定向复跑得
`EXIT=0`，产物已生成。告警为 Vuetify 自带 SCSS 的 `map-get` 弃用（`node_modules/vuetify/src/styles/settings/_variables.scss:75`），
非构建失败，也与本批代码无关。

## 发现但非本轮职责的问题

1. **552（GM-131）归属不一致**：`construction-plan.md:579` 的 M1 行写「537—559」（含 552），而 §7 第 511 行把 552 的主落点定为
   `attribution/ownership.js`（M4 产物）。`m1-deferred.md:10` 已登记移交 M4。
   **判断：不需要提前处理**——552 的判据全在「作品原图主记录与来源关联」，M1 无观察面，提前写 attribution 会破坏「M1 不写他域」。
   建议 M6 回填前把 §8 的 M1 文字改为「33 条，其中 552 移交 M4（M1 实做 32 条）」；这属方案内容层，需回一审，不与 M1 代码同批。
2. **§8 M1 产物行提到 societies，实际未建**：`construction-plan.md:579` 与 `:583` 的表述不一致，`m1-deferred.md:44` 已登记
   （472/474/476/477 属 M4）。同第 1 条，建议一次文字修正，不改代码。
3. **539 的触发面未登记**：`autoAssociate`（`binding.js:117`）生产侧无调用方，唯一调用方 `identify.js` 归 M5；
   `m1-deferred.md` 第 2 节只登记了 555/558/564/58，未登记 539。建议补一行「539 写入路径已测，触发面 identify.js 归 M5」，
   与 555 的口径一致，避免 M6 把 539 写成端到端已通。
4. **`artist-panel/routes.js` 未建**：`m1-deferred.md:45` 已登记（`GET /api/artist-panel` 归 M5），本里程碑以 `query.js` 用例取证，
   与方案一致，不提前建空路由。
5. **事务性观察（非阻断）**：`writeBinding` 的「建账号 + 改状态 + 入抓取集合 + 留痕」是多次独立写（`binding.js:104-112`），
   未包事务；549 分支先 `createArtist` 再 `writeBinding`（`binding.js:155-163`），后者失败会留下空画师。当前约束下触发概率低，
   不影响 M1 通过；建议 M2 开工前决定是否在 repository 层包事务，不改变任何规则判定。
6. **出网守卫未建**：`tests/unit/platform/egress-whitelist.test.js` 属 §5.3/§11 的工程守卫，等 `platform/http-get.js` 建立时同建；
   §5.3 已声明 M0 空通过不计证据，本轮不补、不据此判 FAIL。
