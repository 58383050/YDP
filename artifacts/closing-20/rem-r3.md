# CLOSING-20 整改 r3 · B04 / seq 239

依据 `artifacts/closing-20/review-r3.md` 的 F-01.a.1、F-01.b.1，以及 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1529` 的 G-CAND-251。

| 审核指纹 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| F-01.a.1 | `src/server/platform/clash-node.js:44` 共用末端节点判定。`:49`、`:65` 在已选成员的全局查询返回 404 后，从订阅集记录确认节点，沿用现有别名生成。 | `tests/integration/crawl/1098-catalog-start.test.mjs:207` 以回环控制器提供仅存在于订阅集的 Shadowsocks 末端。真实 `main.js` 启动后，7911 出口为 `8.8.8.8`、`verified=1`、已写节点别名，S04 API 与库内别名一致，查新完成 1 项。 |
| F-01.b.1 | `src/server/crawl/port-observer.js:257` 用组合根注入的凭据账号 UID 和端口池出口登记结果确定节点比较范围。 | `tests/integration/crawl/1098-catalog-start.test.mjs:222` 两个样本均只绑定 7911。7912 的出口分别未验证和已验证，两口均观测到相同节点。7911 两次均完成查新，7912 均为待确认并保留当前节点观测。`:194` 的双绑定对照仍暂停两口，保留不同出口下的同节点冲突约束。 |

[选择] 使用 Mihomo 的 `/providers/proxies` 查询订阅集节点，因为组响应的 `now` 提供成员名，单节点接口还需要订阅集名。目录出现多个同名成员时保留待确认，因为组响应未能指明选中的是哪一条记录。可选做法是逐个请求已枚举的订阅集单节点接口，会增加请求而且仍需要消解同名。控制器请求继续使用原鉴权和同一次解析的超时。 [Mihomo API](https://wiki.metacubex.one/en/api/#proxy-sets) · [Mihomo 订阅集路由](https://github.com/MetaCubeX/mihomo/blob/Meta/hub/route/provider.go#L15-L41)

## 红绿证据

运行时用 `R275_CLASH_RUNTIME_FILE=NUL` 隔离宿主控制器。启动集成夹具为子进程单独指定回环控制器和临时 SQLite 库。

```powershell
$env:R275_CLASH_RUNTIME_FILE = 'NUL'
node --test --test-concurrency=1 --test-name-pattern='239 (provider-only|unbound Pixiv port with a verified exit)' tests/integration/crawl/1098-catalog-start.test.mjs
```

实现修改前执行上述命令，退出码 `1`，2 项均失败。两条诊断均为 `completed=0 pending=1 catalogRequests=0 statuses=["pending","pending"]`。两个用例都在 `[completed, pending]` 断言处实得 `[0,1]`，期望 `[1,0]`。

```powershell
node --test --test-concurrency=1 tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/port-observer.test.js tests/integration/crawl/dashboard-routes.test.js tests/integration/platform/1098-port-credentials.test.mjs tests/unit/crawl/port-observer.test.js tests/unit/crawl/port-observer-query.test.js tests/unit/platform/port-qualification.test.js
```

修复后的定向串测为 58 项，57 通过、0 失败、1 跳过，退出码 `0`。两条新用例分别实得 `completed=1 pending=0 catalogRequests=2 statuses=["running","pending"]`。双绑定同末端对照实得 `completed=0 pending=1 catalogRequests=0 statuses=["pending","pending"]`。跳过项是宿主候选端口全被占用导致无法构造的监听失败用例。

另用 `node --input-type=module` 对真实读取器执行回环边界验证，退出码 `0`。同名末端分别来自全局代理表和订阅集时别名相等。订阅集存在多条同名记录或只返回同名策略组时，结果均为 `null`。全局成员返回 401 或外层组返回 404 时均返回 `null`，订阅集请求次数为 0。每个控制器请求都携带夹具配置的鉴权头。

## 门禁

| 命令 | 实测 |
| --- | --- |
| `node --test --test-concurrency=1` | 2692 项，2691 通过、0 失败、1 跳过，`duration_ms=526514.0759`，`NODE_EXIT=0`。跳过项与定向串测相同。 |
| `Get-ChildItem src,tests -Recurse -File`，按提交钩子代码后缀筛选并检查 `Length -gt 20000` | `src` 481 个代码文件，最大 19,957 B，`CODE_COUNT=0`。`tests` 938 个代码文件，最大 19,926 B，`CODE_COUNT=0`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true` |

`node tools/export-contract.mjs --seqs 239 --out <临时文件>` 实得 `modules=477 state=28 seqMissing=[239]`。生成器以文件名前缀建立索引，本轮按派单指定路径扩展现有文件，seq 239 的证据由上表用例名和运行输出定位。S04 通过真实 GET 接口验证，订阅集取证通过回环夹具验证。

全量结束后复跑体积机检，两目录均为 `CODE_COUNT=0`。四个代码和测试文件的 SHA-256 与全量运行期间采样一致。整改保留于工作树，HEAD 为 `e84470a7a728949754cddcb21720818f3e3348ec`。

## 最高要求第 2—5 项自证

| 条款 | F-01.a.1 | F-01.b.1 |
| --- | --- | --- |
| 2 · 模块化 | 控制器 HTTP 读取、成员解析与别名生成归原节点读取器。公开入口保持 `createClashNodeReader`。无新增继承或模块级可变状态。 | 观察器通过 `isolationAccountUid` 读取授权域凭据事实，通过池导出方法读取出口事实。无新增继承或状态持有者。两个代码目录的体积机检均为 0 超限。 |
| 3 · 禁止补丁套补丁 | 全局和订阅集节点共用 `getControllerJson`、`isUpstreamLeaf` 及同一别名生成点。 | `comparableNodeRefs` 统一提供节点比较集合，端口资格、冲突撤销和 S04 继续沿用 `nodeIsolationOf`。 |
| 4 · 禁止给不存在的东西加判定、校验 | 订阅集查询由真实的选中成员 404 触发，控制器返回的具体记录提供末端证据。无新增公开接口。 | 新条件直接消费已经存在的凭据解析结果。回归分别覆盖无凭据口有、无已验证出口的路径。 |
| 5 · 必须留下良好的修改空间 | 查找订阅集成员和确认末端均集中在原读取器；订阅集记录与全局记录同名时使用同一别名规则。 | 凭据与出口登记的参与条件只定义在 `comparableNodeRefs`。落库与 S04 节点展示继续消费观测事实。 |
