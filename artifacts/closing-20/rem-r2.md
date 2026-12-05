# CLOSING-20 整改 r2 · B04 seq 239

依据 `G_CURRENT_EFFECTIVE_CLEAN.json:1528`（G-CAND-251）及 `artifacts/closing-20/review-r2.md` 的 F-01.a、F-01.b、F-03.a。

| 审核项 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| F-01.a | `src/server/platform/clash-node.js:43` 逐跳查询选中成员并核对响应名称，确认末端后由 `:74` 生成别名。循环、超深、缺失响应和无有效选中成员均返回空证据。 | `tests/integration/crawl/port-observer.test.js:161` 验证两条嵌套链与直达同一末端的别名相等，覆盖含空格、斜线、中文和问号的名称。`:173` 验证循环、超深和缺失成员。`:117` 验证带鉴权的单层读链及落库。 |
| F-01.b | `src/server/crawl/port-observer.js:257` 通过端口池既有的出口隔离三态接口筛选参与比较的别名。出口未登记时接口返回 `null`。S04 的节点名称和过期标志仍依据节点观测本身。 | `tests/integration/crawl/1098-catalog-start.test.mjs:204` 启动实际 `main.js`。库内 7911 出口为 `8.8.8.8`、`verified=1`，7912 出口为 `null`、`verified=0`，两口节点别名相同。实际查新 `completed=1 pending=0`，两次目录请求抵达回环服务，S04 状态为 `running/pending`，7912 的 `nodeStale=false`。 |
| F-03.a | `src/server/crawl/port-observer.js:309` 的现有投影消费解析后的末端别名与互异判据。 | `tests/integration/crawl/1098-catalog-start.test.mjs:191` 绑定两口并使用不同的可验证出口。两口落库别名相同，`GET /api/dashboard/ports` 返回 `pending/pending`，启动查新 `completed=0 pending=1`，目录请求为 0。 |

[选择] 沿用 Mihomo 的逐节点查询接口，每次解析共用原 4 秒请求预算，最多读取 16 项（含入口组和末端节点）。逐端口读取可以限定取数范围，另一可行方式是读取 `/proxies` 全表后在响应内追踪。组使用 `now` 和 `all`，末端使用具名代理记录。 [Mihomo 代理 API](https://wiki.metacubex.one/en/api/#proxies)

## 红态

施工前设置 `R275_CLASH_RUNTIME_FILE=NUL`，执行以下命令。用例通过各自的临时配置访问回环控制器。

```powershell
node --test --test-concurrency=1 --test-name-pattern='239 (Clash|nested Pixiv|unbound Pixiv)' tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/port-observer.test.js
```

实际输出 `tests 4 / pass 0 / fail 4`，退出码 1。

- F-01.a 实得 `node-32a26fb30feb8ba6` 和 `node-6bcd7f972dbbb66c`，预期均为与直达末端相同的别名。循环、超深和缺失成员也各误返回了别名。
- F-03.a 实得 `completed=1 pending=0 catalogRequests=2 statuses=["running","unknown"]`。
- F-01.b 实得 `completed=0 pending=1 catalogRequests=0 statuses=["pending","pending"]`。修正后首次定向运行实得 `completed=1 pending=0 catalogRequests=2 statuses=["running","pending"]`。据此将正例的目录请求断言调整为至少一次，精确断言查新完成数和待处理数。
- 复核初稿时，以 `--test-name-pattern='239 unbound Pixiv'` 单跑目录启动用例，新增的节点过期断言实得 `true !== false`。把参与资格比较的节点集合用于路由状态判定后，S04 的 `nodeStale=false` 断言通过。

## 门禁

```powershell
node --test --test-concurrency=1 tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/port-observer.test.js tests/unit/crawl/port-observer.test.js tests/unit/crawl/port-observer-query.test.js tests/integration/platform/1098-port-credentials.test.mjs
```

定向实测 `tests 39 / pass 39 / fail 0 / skipped 0`，退出码 0。两条生产入口用例、节点解析用例、资格与观测回归均通过。

| 命令 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1`，最终版自启动起保持不变，`R275_CLASH_RUNTIME_FILE=NUL` | `tests 2690 / pass 2689 / fail 0 / skipped 1`，`NODE_EXIT=0`。跳过项为旧的监听失败用例，当前八个候选口均被占用，无法构造空监听口。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子 12 种代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。四个改动的代码文件为 3376、16022、11397、16362 B |

运行以临时数据库和回环夹具取证。现有 Danbooru 分页用例随定向测试通过。工作树交付，未提交 Git。

## 最高要求第 2—5 项自证

2. **模块化**。末端解析和别名生成共属节点读取器。观察器通过仓储查询节点事实，通过端口池公开接口读取出口登记状态。资格器和 S04 继续共用节点互异判据。访问集合和时限仅存于单次调用，无继承或新增模块级可变状态。
3. **禁止补丁套补丁**。末端解析在原读取器内替换单跳散列。参与比较的范围在原 `nodeRefs()` 读面收束，出口登记和节点互异仍各由现有实现裁决。
4. **禁止给不存在的东西加判定、校验**。响应失败、缺失节点、循环和超深均有回环用例。无登记出口的候选口来自实际失败路径。解析函数只在模块内部调用，现有读写接口保持原签名。
5. **必须留下良好的修改空间**。调整链上限只需修改读取器。调整参与比较的范围只需修改观察器读面，资格结果和 S04 投影共享该范围。
