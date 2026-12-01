B12_M1_FIRST_R3: PASS

# B12 M1 整改后一审 r3（增量，只判 seq 878）

## 1. 范围与取证

- 范围：只判 seq 878（`tests/unit/b12/878-login-fault-vs-network.test.mjs`）。不重开其余 8 条守卫，不判账目、`971`、12 条未实现、2 条待依赖。
- 单跑（第 1 次）：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/878-login-fault-vs-network.test.mjs` → `EXIT=0`，末行 `# tests 2 / # pass 2 / # fail 0 / # skipped 0`（duration 2016 ms）。
- 单跑（第 2 次）：同命令 → `EXIT=0`，末行 `# tests 2 / # pass 2 / # fail 0 / # skipped 0`（duration 2028 ms）。
- 汇总：`node --test --test-concurrency=1 --test-reporter=tap <21 份 B12 守卫文件>` → `GUARD_FILES=21 / EXIT=0`，末行 `# tests 23 / # pass 23 / # fail 0 / # skipped 0`。
- 未跑全量 `node --test`、build、四校验器（派单 §4 明确不在本轮范围）。
- 改动面核对：`tests/unit/b12/878-login-fault-vs-network.test.mjs` mtime `2026/11/29 15:21:42`（11208 B）；`src/` 最新 mtime 为 `2026/11/28 20:05:16`（`src/server/identity/names.js`），本轮无产品源码改动。

## 2. 逐行判定

| seq | 判定 | 三问结果 | 实测末行 |
|---|---|---|---|
| 878 | PASS | ①成立：三类结果与「可信主页 404」对照都由真实请求取得。平台桩是真 `http.Server`＋真 socket，只给字节与响应头（`tests/unit/b12/878-login-fault-vs-network.test.mjs:31-63`）；三类观测经生产唯一出网点 `httpGet`（`:123-125`，实现 `src/server/platform/http-get.js:29-52`、`:82-90`，头采集 `:182-191`）；连接不可达取真实释放端口（`:65-67`）得真实 `ECONNREFUSED`；探活链走真 `src/server/main.js` 子进程＋真临时 SQLite（`:69-107`，库名 `r275.db` 见 `src/server/config.js:32`），`createAccountHealthServices` 未注入 `fetchGet`，故 `runProbe` 用默认 `httpGet`（`src/server/account-health/probe-runner.js:14`、`:52-76`）；标签经唯一映射 `outcomeFromResponse`（`src/server/platform/failure.js:26-34`），判定经唯一分类器 `classifyObservation`（`src/server/account-health/probe-verdict.js:6-27`）。无假 `fetch`、无手写响应对象当证据。②成立：反证点落在真实主待办读面——真库状态经 `openIssuesFor`／`countOpenFaults`（`:155-156`）与真进程 `GET /api/accounts/:id/faults`（`:109-113`、`:157`，路由 `src/server/account-health/routes.js:62-69`）读；若 403／连接／需登录任一被误判为 `still_not_recovered`，`recordTrusted404(trusted:true)` 即建 `homepage_404`，`openIssuesFor` 与 `/api` 断言必红；三类标签互异断言（`:145-146`）落在真实响应映射值上，改错映射必红；可信 404 对照（`:185-208`）同样由真响应驱动，若 404 不建账或三类混入同一故障，`:194`、`:202`、`:204-208` 必红。③成立：两次单跑 `EXIT=0`、`fail 0`，21 份汇总 `fail 0`。 | 单跑 ×2：`# tests 2 / # pass 2 / # fail 0 / # skipped 0`（EXIT=0）；汇总：`# tests 23 / # pass 23 / # fail 0`（EXIT=0） |

## 3. 与上一轮 FAIL 的对照

- 上一轮 FAIL 根因：旧用例把 `{ status, headers }` 手写对象喂 `outcomeFromResponse`、手写 `state()` 调 `recordTrusted404`，无真实 HTTP 出面。
- 本轮现状：三类观测改为 `httpGet` 真请求（`:123-125`），探活改走真 `runProbe`→真 SQLite（`:152-154`、`:197-199`），主待办读面改为真库＋真 `/api`（`:155-157`、`:204-208`），可信 404 对照改为真响应（`:185-190`）。手写对象已不作为任何结论的证据来源。
- 残余补充块 `:159-174` 只做「非可信结论交给唯一归并入口也不建账」的附加核对：其 verdict 由真观测经真 `classifyObservation` 得出，state 取自真库；未用合成响应对象替代判定链。

## 4. 备注（非阻断）

- 用例父进程另开一条 SQLite 连接读同一库文件（`:119`、`:181`），与子进程并存；`src/server/db.js:18-21` 已设 `journal_mode=WAL`＋`busy_timeout=5000`，两次单跑稳定通过，不构成缺陷。

## 5. 结论

- seq 878 三问全部成立，本轮加固已闭合上一轮唯一 FAIL。
- 21 份 B12 守卫汇总 `fail 0`，878 改动未波及其它守卫。

closed=1/1 FAIL=0
