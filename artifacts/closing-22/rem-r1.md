# CLOSING-22 整改 r1

B02 · seq 1098 · F-01 至 F-05。执行席整改及自测记录，待独立复核。

## 红绿取证

`node --test tests/integration/identity/1098-startup-source-discovery.test.mjs`

- 红态退出码 1，9 项中 4 通过、5 失败，失败项正好是 F-01 至 F-05。首跑发现夹具漏注入 S04 的 `artistName`，补齐依赖后重跑得到这组有效红态。
- 绿态退出码 0，9 项通过、0 失败。

| 发现 | 实现 | 用例及结果 |
| --- | --- | --- |
| F-01 | `src/server/wiring/startup-identity.js:14` 从既有辅助出口登记导出 D/Y 端口索引。作品和画师查证经各站适配器走固定出口。 `src/server/main.js:425` 在图库扫描后启动发现，仅 P 路径等待 Pixiv 资格初始化。 | `tests/integration/identity/1098-startup-source-discovery.test.mjs:229`。红态 D/Y 进入退避。绿态无 P 资格与凭据，状态均为 `confirmed`，D 两次请求选 7907、Y 两次请求选 8377，Pixiv 池调用 0 次。测试在适配器入口记录端口选择，再把传输导向回环站点。 |
| F-02 | `src/server/identity/startup-discovery.js:25` 归并本轮已取得的证据。任一取样需重试时，本轮仅能写候选，失败来源继续重试，成功作品复用已取得的结果。 | 同一测试文件第 243 行。红态退避时候选为 0。绿态退避前已可读取 D/101、D/102，画师仍为 `pending_identity`，抓取范围为空。P 第二次成功后补入 P/610，D 作品端点只请求 1 次。 |
| F-03 | `src/server/identity/binding.js:253` 沿身份仓储记录解绑。 `src/server/identity/repository.js:421` 提供同一事件的写入与查询。发现事务在 `src/server/identity/startup-discovery.js:41` 使用现存解绑记录限制自动确认，仍可由用户处理候选。 | 同一测试文件第 265 行。由现有手动绑定和解绑路由建立记录。红态发现把 P/777 恢复为绑定。绿态画师保持 `pending_identity`，账号和抓取范围均为空。 |
| F-04 | `src/server/crawl/startup.js:30` 在实际插入晚到任务后发事件。 `src/server/crawl/engine.js:249` 在任务执行结算后通知抓取页。 `src/server/main.js:332` 经现有组合根装配到单一 SSE 发布入口。 | 同一测试文件第 280 行。红态 S04 只取得初始空列表。绿态候选确认后的两次事件经前端现有处理器触发任务读取，列表状态依次为 `[] → [queued] → [done]`。 |
| F-05 | `src/server/wiring/startup-identity.js:54` 经既有 `parseRetryAfterMs` 解析 503 的重试提示，暂停该来源并采用提示与本地退避中较长的等待。 | 同一测试文件第 294 行。回环站点实际返回 `503 Retry-After: 300`，红态等待 `30000 ms`，绿态计划等待 `300000 ms`，测试等待回调返回后第二次查证成功。 |

F-03 的既有解绑事件以画师 ID 指向人工决定、以已删除的账号行 ID 标记操作对象。发现据此把有解绑历史的画师交回人工核对。这也适用于已经存在的解绑事件。

F-04 补充实测运行真实 `main.js`、回环 D 站点及 Chrome。启动轮登记后打开 S04 任务页，通过 HTTP 确认发现候选。临时探针 `node --test D:/tmp/closing22-r1-449de0cee4454ceba79513679eb69360/production-s04-chrome.test.mjs` 退出码 0，1 项通过。SSE 与任务 API 输出 `{"before":[],"events":["task-enrolled","crawl-status"],"afterEnroll":["running"],"afterSettlement":["done"]}`。已打开的 Chrome 页面自动发出两次列表请求，输出 `{"browser":"Chrome","beforeFetches":1,"afterFetches":3,"pageErrors":[]}`。

## 门禁

- `node --test --test-concurrency=1` 退出码 0，2703 项，2702 通过、0 失败、1 跳过，用时 596582.5011 ms。跳过的是 r5 B1 监听失败夹具，候选端口环境无法构造。五个 F 项均在全仓输出中通过。
- 代码文件体积 `CODE_COUNT=0`，最大 20,000 B，`src/server/main.js` 为 19,924 B。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B02` → `PASS BATCH-TABLE B02`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1984`。
- 需求包核查 → `PASS_PACKAGE_CHECKS_ONLY`。归属快照 → `modules=480 seq=274/1 missing=0 state=28`。
- `git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出码 0。
- 串测中途与结束后两次核对 `src/`、`tests/` 文件清单均为 1577 件，按绝对路径排序的逐文件 SHA-256 清单总指纹一致，为 `1b404ebfcdffb9186344f85a73c4ccd64f21e0af5f186ab132f02e3dd294e16e`。Git HEAD 保持 `4967394509cd78ddbaed279062ec895e0530ac03`。

## 最高要求第 2—5 项自证

| 发现 | 2 模块化 | 3 权威实现 | 4 实际读点与判定 | 5 修改空间 |
| --- | --- | --- | --- | --- |
| F-01 | 接线层选择出口，适配器负责来源请求。 | 端口事实继续由 `egress-ports.js` 维护，Pixiv 仍经既有池。 | 辅助出口索引由 D/Y 请求消费，P 等待只服务 P 查证。 | 增减辅助端口配置仍在原登记点。 |
| F-02 | 发现域归并证据，身份仓储负责持久化。 | 候选仍经 `autoAssociate`，重试仍由原发现循环负责。 | 重试标志决定本轮能否自动确认和后续是否重查。 | 候选归并和绑定判断共用同一证据集合。 |
| F-03 | 身份仓储封装持久事件，自动确认门在发现事务内读取。 | 采用同一个 `binding_removed` 事件与既有解绑事务。 | 两个仓储方法均有生产调用方，事件在删除账号后仍能读取。 | 事件类型和存取集中在身份仓储。 |
| F-04 | 启动登记和引擎结算发布各自状态，组合根注入发布函数。 | 两处复用同一个 `crawl-changed` 事件和 S04 订阅。 | 登记通知以任务实际插入为条件，完成通知来自执行路径。 | 任务执行结果的事件载荷构造一次，供抓取页和画师面板使用。 |
| F-05 | 适配器提供响应事实，发现接线层管理本次作业退避。 | 复用既有报头解析及等待入口。 | 503 报头直接决定是否暂停来源和等待多久。 | 重试等待统一在既有调度点合并。 |

新增模块级索引是冻结常量。可变发现状态仍归属每次作业。未新增继承。
