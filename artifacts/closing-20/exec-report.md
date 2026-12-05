# CLOSING-20 执行报告

B02 · seq 1098 · Danbooru 修复通过隔离验证。实机抓取目标为空，Pixiv 7911 的上游节点证据仍缺失。

## 实机诊断

以 SQLite URI `file:.data/r275.db?mode=ro` 读取本地库。事实日志只统计事件类型和计数。

| 核查项 | 实测 |
| --- | --- |
| `SELECT status,count(*) FROM artist GROUP BY status` | `pending_identity=916` |
| `account`、`binding_candidate`、`artist_fetch_scope` | 各 0 行 |
| `platform_account` 与 `port_account` 按已保存账号关联 | Pixiv 7911、Danbooru 7907 各 1 条 active 账号绑定 |
| `crawl_round` | 1 条 open incremental |
| `crawl_task`、`crawl_work`、`rescan_queue`、`work`、`download_task` | 各 0 行 |
| `port_observation` | 7911 有 1 条成功并已验证的出口观测，`node_ref` 为空 |
| `platform-facts.jsonl` | 本次采样有 1,144 条 `refresh_round_completed`，全部为 `completed=0, pending=0`，涵盖用户报告的五轮现象 |

`src/server/platform/refresh.js:46` 枚举活跃 Pixiv **画师来源**，`src/server/crawl/startup.js:12` 按抓取范围登记任务。两个目标集合在实机均为空，因而启动能开轮但不会发目录请求或建抓取任务。页面刷新和进入 S04 不触发抓取。

画师来源管理提交 `POST /api/accounts`（`src/web/artist-panel/SourceManagerModal.vue:228`），候选确认提交 `POST /api/binding-candidates/:id/confirm`（`src/web/artist-panel/SearchCandidates.vue:106`）。绑定后的历史补捞经 `src/server/platform/authorization.js:38` 执行，结果写平台事实日志。已管理画师可用「全量重扫」确认提交 `POST /api/crawl/rescan`（`src/web/artist-panel/ArtistRescanMenu.vue:57`），由同一抓取引擎实际执行。绑定补捞与 S04 抓取任务是两条有各自记录的既有入口。

Pixiv 的后续门槛是节点证据。当前生产装配从 `port_observation.node_ref` 读取节点别名（`src/server/main.js:162`），现有出口探针只测公网出口，生产代码中未找到当前上游节点映射供给方。`src/server/platform/port-qualification.js:99` 将未知节点保留为未核验，`src/server/platform/port-pool.js:95` 因而不会授予该口。真实代理侧可验证的端口到当前上游节点映射是接通 7911 所缺的输入。G-CAND-251 要求节点或可验证出口不足时暂停相关请求。

## 修复与可运行证据

手工绑定 Danbooru 时，表单提交稳定数字 UID，可填显示名只负责展示。旧取数将 UID 用作作品标签，正常空响应因此被记成补捞 0 件。现在同一个记录获取入口把数字 UID 交给 Danbooru 适配器，适配器用 `GET /artists/:id.json` 核对返回身份并取真实标签，再走原有作品请求。站点失败或身份数据不符时沿既有失败链落盘。已有识别标签继续作为目录键。在绑定补捞、启动调度和手动重扫之间共用同一取数路径。实现见 `src/server/platform/works/record-fetcher.js:79`、`src/server/platform/adapters/danbooru.js:46`。上游接口参见 [Danbooru 路由](https://github.com/danbooru/danbooru/blob/master/config/routes.rb) 和 [画师控制器](https://github.com/danbooru/danbooru/blob/master/app/controllers/artists_controller.rb)。

| seq | 用例与结果 |
| --- | --- |
| 1098 | `tests/integration/crawl/611-normal-visit-tags.test.mjs:145` 红态 SQL 实得 `[]`，预期 `[[2,"141"]]`。修复后，手填显示名指向另一位画师时，补捞与正常抓取仍按已绑定 UID 取得并落盘正确作品。 |
| 1098 | `tests/integration/crawl/1098-catalog-start.test.mjs:20` 启动真实 `main.js`，使用临时数据库及回环 Danbooru HTTP 夹具。实测 `tasks 0 → 1 (done), backfill total=1, persisted Danbooru crawl works=1`。未绑定时重扫返回 400，夹具收到 0 请求。绑定后补捞写 JSONL，重扫写 `crawl_task`、`crawl_work`、`work_source`。错误 UID 写 `backfill_failed`，最后一个出站请求停在 UID 查询。 |
| 1098 | `tests/integration/platform/1098-port-credentials.test.mjs:115` 测试端口绑定、真实资格器、真实池与回环 Pixiv 响应。无节点证据时实际目录请求数为 0，事实计数 `0/1` 且原因为 `no_eligible_port`。夹具提供节点证据后，池授予 7911，画师目录请求命中回环站，查新计数 `1/0`，缓存写入 1 项。 |

规约与实测使用本地库汇总和隔离夹具。生产平台会话、真实图片字节传输和实机 7911 合格未在本轮验证。

## 验证

- 定向 Node 回归 19 通过，0 失败。覆盖上述用例、来源适配器、出口冲突、端口核验与凭据隔离。
- `npm.cmd run build` 退出码 0，已更新 `dist/web`。构建输出有 Sass 弃用与包体积提示。
- Chromium 2 通过，退出码 0。验收用例为「625 画师行全量重扫经确认提交」和「126(5)/513 添加来源」。复跑使用 `artifacts/closing-20/browser.config.mjs`，两个用例各自启动隔离服务，截图在 `artifacts/closing-20/screenshots/`。
- 串行 Node 单元与集成全量（`node --test --test-concurrency=1 "tests/unit/**/*.test.js" "tests/unit/**/*.test.mjs" "tests/integration/**/*.test.js" "tests/integration/**/*.test.mjs"`）共 2,569 项，2,568 通过、0 失败、1 跳过，退出码 0。实际输出见 `node-tests.log`。另跑 `node --test tests/tools/scope-gate.test.mjs`，24 通过、0 失败。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 输出 `PASS_PACKAGE_CHECKS_ONLY`。
- 四校验器输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1973`。源码和测试代码体积机检 `CODE_COUNT=0`。
- `node tools/export-contract.mjs --out artifacts/closing-20/contract-snapshot.json --seqs 1098` 输出 `modules=476 seq=274/1 missing=0 state=28`。

## 最高要求 2—5 自证

2. 模块化。记录获取器通过现有 `fetchPosts` 接口传递目录查询条件。Danbooru 适配器持有站点请求及响应解释。新增逻辑使用请求内局部变量，采用既有注入关系，源码与测试代码体积机检 `CODE_COUNT=0`。
3. 单一实现。绑定补捞和抓取任务共用 `fetchAccountRecords`，Danbooru 的目录查询汇入原有 `fetchPosts` 请求及解析。Pixiv 延续既有资格和分配出口。
4. 判定对象可达。数字 UID 来自实际绑定表单。上游响应可能失败、缺失或返回错误身份，只有响应提供预期画师与单标签时才发送作品列表查询。隔离测试覆盖了空响应落失败事实的路径。
5. 修改空间。Danbooru 路径及响应契约集中在适配器。身份表继续保存稳定 UID，展示名和已有的识别证据沿用各自既有数据来源。修复适用于现存的数字 UID 绑定与新绑定。
