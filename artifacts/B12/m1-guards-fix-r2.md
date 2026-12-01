B12_M1_FIX_R2: PASS

# B12 M1 加固整改 r2（单行 seq 878 / PF-050）

## 1 范围与产物

- 只动 seq 878：重写 `tests/unit/b12/878-login-fault-vs-network.test.mjs`（11208 B，两个用例，未新增文件）；
  本报告 `artifacts/B12/m1-guards-fix-r2.md`。
- 未改任何产品源码、未改其它用例、未提交。
- 一审 r2 的 FAIL 只有一条（`artifacts/B12/review/m1-first-r2.md` §3）：三问第①问「新断言落在真实出面」不成立，
  旧用例 `:12-14` 手写 `{ status, headers }` 喂 `outcomeFromResponse`、`:24-28` 手写 `state()` 调 `recordTrusted404`，
  既无真实 HTTP 响应，也无真实进程/真实 SQLite。本次整改只解决这一根因，并把原断言逐条保留在真实数据上。

## 2 真实出面证据

### 2.1 真实服务怎么起

| 面 | 实现 | 位置 |
|---|---|---|
| 平台桩（真实 socket） | `http.createServer` + `listenFree` 取真实回环端口；只提供状态行/响应头/正文字节，不替换任何被测判定 | `tests/unit/b12/878-login-fault-vs-network.test.mjs:37-70` |
| 登录/鉴权端点 | `/ajax/user/777/profile`（与 `src/server/platform/accounts/login.js:29-31` 的 `PROTOCOLS.P.verifyPath` 同一路径） | `:40-45` |
| 上游 403 | `/profile/P/restricted` 真实 403 | `:51-55` |
| 可信主页 404 | `/profile/P/777` 真实 404 + `x-homepage: 1` | `:56-60` |
| 连接不可达 | 先 `listenFree` 再 `close` 同一回环端口，真实请求得到 ECONNREFUSED | `:72-75` |
| 真实应用进程 | `spawn(process.execPath, [src/server/main.js])`，`R275_DATA_DIR` 临时目录、`R275_PORT` 真实端口，等 stdout `访问地址` 行（与 862 同一启动方式） | `:77-116` |
| 真实 SQLite | `openDatabase(<dataDir>/r275.db)`：子进程 migrate 后打开同一库文件（WAL） | `:129`、`:196` |
| 主待办读面 | 真实进程 `GET /api/accounts/1/faults` → `createAccountHealthRoutes` → `faultsForAccount` → 真实库 | `:118-123` |

出网不经任何假 `fetch`：三类请求都直接调生产唯一出网点 `httpGet`（`src/server/platform/http-get.js:47`），
由它做真实 `fetch` 与真实响应头采集（`collectHeaders`，`:206-217`）。

### 2.2 三类结果如何制造 + 真实响应关键字段实测值

同一批真实响应先过唯一映射 `outcomeFromResponse`，再进账号健康域真实探活链
`runProbe → classifyObservation → recordTrusted404 → 真实库`。

| 结果 | 真实请求 | 真实响应实测（关键字段） | `outcomeFromResponse` | `classifyOutcome` |
|---|---|---|---|---|
| 凭据失效/需登录 | `GET {stub}/ajax/user/777/profile` | `status=200`、`headers.requiresLogin=true`、`errorKind=null`、`body={"error":"login_required"}` | `requires_login` | `temporary` |
| 上游访问受限 | `GET {stub}/profile/P/restricted` | `status=403`、`headers.requiresLogin=false`、`body=forbidden` | `http_403` | `temporary` |
| 连接不可达 | `GET {已关闭端口}/profile/P/777` | `ok=false`、`status=0`、`errorKind=connection`、`body=''` | `connection` | `temporary` |
| （对照）可信主页失败 | `GET {stub}/profile/P/777` | `status=404`、`headers.isHomepage=true`、`body=not found` | `http_404` | 不适用（走探活判定） |

实测输出（复现脚本见 §4 第 5 条）：

```
LABELS requires_login http_403 connection
CLASSES temporary,temporary,temporary
AFTER_THREE openIssues []
AFTER_THREE api []
HOME404 http_404 404 true not found
AFTER_404 openIssues ["acct:1:homepage_404"]
AFTER_404 api [{"id":1,"issue":"acct:1:homepage_404","accountId":1,"kind":"homepage_404","state":"open"}]
AFTER_404_THEN_THREE api [{"id":1,"issue":"acct:1:homepage_404","accountId":1,"kind":"homepage_404","state":"open"}]
```

### 2.3 断言与真实面的对应

- 三标签互异 + 都属临时故障、都不进永久置失效：`:152-163`（输入是 `httpGet` 的真实返回对象）。
- 三路都不立主待办：`:165-171` —— 真实探活链写真实库后，`openIssuesFor` 为空、`countOpenFaults=0`，
  且真实进程 `/api` 读面返回 `[]`。
- 原断言「非可信结果不建主待办、`created=false`」保留：`:173-189`，输入状态取自真实库，
  `trusted` 取自真实响应的真实判定（`verdict === 'still_not_recovered'`，与 `probe-runner.js:49-52` 同一口径）。
- 对照与不混入：`:200-226` —— 真实 404 经同一链立且只立一条 `acct:1:homepage_404`（证明断言有牙），
  三路故障再来一次后主待办集合不变、故障种类仍只有 `homepage_404`、404 事件仍为 1 条，
  真实进程读面仍只有这一条。

## 3 实测命令与结果

1. 单文件：
   `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/878-login-fault-vs-network.test.mjs`
   → `EXIT=0`，`# tests 2 / # pass 2 / # fail 0 / # skipped 0`（两条用例名见下）。
   - `878 真实登录失效／上游 403／连接不可达三类响应标签互异，且都不立主待办`
   - `878 真实可信主页 404 才立账号主待办；登录/403/连接三路不混入同一故障`
2. B12 守卫全量（21 文件）：
   `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/*.test.mjs" "tests/integration/b12/*.test.mjs"`
   → `EXIT=0`，`# tests 23 / # pass 23 / # fail 0 / # skipped 0`（与一审 r2 基线 23/23 一致，无回归）。
3. 单文件体积（钩子同口径：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）：
   `Get-ChildItem src,tests -Recurse -File` 过滤上述扩展名 → `CODE_FILES=1224`、`CODE_COUNT=0`；
   本用例 11208 B ≤ 20000。
4. 四校验器：
   `node tools/verify-batch-plan.mjs` → `PASS V1–V7`；
   `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；
   `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1743`；
   `node tools/verify-batch-table.mjs B12` → `PASS BATCH-TABLE B12`。
5. 证据复现脚本（临时目录，非仓库文件）：`node %TEMP%/b12-878-evidence.mjs`，输出即 §2.2 的 `LABELS/CLASSES/AFTER_*` 各行；
   反证脚本 `node %TEMP%/b12-878-teeth.mjs`、`node %TEMP%/b12-878-teeth-c.mjs`，输出见 §4。

失败 0。

## 4 反证点（改错哪里会让用例变红）

| 改错 | 实测（反证脚本输出） | 变红位置 |
|---|---|---|
| `collectHeaders` 头名写错（如 `x-require-login`），登录响应 `requiresLogin=false` | `反证A 标签 = ok，断言 requires_login 是否成立 = false` | `:158`（labels deepEqual） |
| `httpGet` 的 fetch catch 分支不写 `errorKind`（按状态码返回） | `反证B 标签 = http_500` | `:149`（`errorKind=connection`）、`:158` |
| `recordTrusted404` 忽略 `trusted`（把临时故障当可信主页 404） | `反证C created = true，openIssues = ["acct:1:homepage_404"]` | `:169-171`、`:187-188`、`:219` |
| `runProbe` 只返回不落库（`putFaultState` 缺失） | 真实库与 `/api` 读面恒为空 | `:211`（404 未立待办）、`:222-226` |
| `/api` 读面改读内存态/缓存而非同一份库 | 子进程读面与父进程库不一致 | `:171`、`:222-226` |
| `classifyObservation` 把 403/需登录判成 `still_not_recovered` | 三路各立一条主待办 | `:169`、`:219-220` |

## 5 §3 同类检索结果（b12 两目录）

检索命令：对 `tests/unit/b12`、`tests/integration/b12` 全部 `*.test.mjs` 检索
`outcomeFromResponse|classifyObservation|httpGet|fetchGet|errorKind|redirectedOffDomain|finalUrl|requiresLogin|isHomepage|headers: {`。

- **同根因（手写响应对象充当「真实响应」证据）：0 例**。两目录内只有 878 使用
  `outcomeFromResponse` / `classifyObservation`，且本次已改为真实 `httpGet` 返回对象。
- 近邻已核、不属同根因（只列不改）：
  - `tests/unit/b12/883-cover-reuses-local-original.test.mjs:13`：`clients: () => ({ fetchPosts: async () => { remoteCalls += 1; return { ok: false }; } })`
    —— 是注入的客户端端口替身，用途是计数「零远端调用」，该断言不声称是 HTTP 响应证据。
  - `tests/unit/b12/919-error-keeps-current-content.test.mjs:56`：`assert.deepEqual(stale, { ok: false, reason: 'stale_view' })`
    —— 是域函数返回值，不是响应对象。
  - `835:15`、`841:39/45`、`846:24`、`861:35` 的 `headers: { 'content-type': ... }` 都是**请求头**（真实 `fetch` 的参数），非响应。

## 6 对最高要求第 2—5 项逐条表态

- **第 2 项 模块化（含四子条与 20 KB）**：只调用各模块导出面（`httpGet`、`outcomeFromResponse`、
  `classifyOutcome`、`isConfirmedDeletion`、`classifyObservation`、`createAccountHealthServices` 及其导出的
  `repo`/`runner`、`faults.js` 导出、`openDatabase`、`listenFree`），未深引用内部路径或内部字段；
  本文件只承载一个问题（seq 878 三路可判别且只有可信主页 404 立待办），移走该问题则两条用例全部断言共灭；
  未新增 `extends`，复用既有夹具/组合根；无模块级可变状态（仅常量与用例内局部句柄），无需 `@state-holder`；
  文件 11208 B < 20000 B，未压缩、未生成绕过。
- **第 3 项 禁止补丁套补丁**：未改产品源码，判定链仍是唯一实现（`failure.js` / `probe-verdict.js` /
  `faults.js`），未加覆写、旁路或兼容层；旧用例整体替换，未保留第二套判定。
- **第 4 项 禁止给不存在的东西加判定**：未新增无调用方的公开面、未对上层已保证的不变量重复校验；
  反证表里的「改错」只是说明敏感性，代码里没有为它们写分支或回退。
- **第 5 项 修改空间**：改动只落在单个用例文件；同一事实（三类标签、主待办）各自只有一处断言来源，
  未在报告中复制规则文本作为第二表示。

closed=1/1 FAIL=0
