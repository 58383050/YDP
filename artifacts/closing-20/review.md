# CLOSING-20 独立二审 r1

审核范围为 B02／seq 1098 派单所列的 Danbooru 手工 UID 取数、抓取启动诊断与用户入口、直接消费方、`dist/web` 及全仓门禁。

## 候选与原件

候选为工作树，HEAD `e84470a7a728949754cddcb21720818f3e3348ec`。执行报告 SHA-256 `5e2584981a238346336701e690f6b02d276b1e853a6757e3c7b57f6b90e04832`。取数两文件 SHA-256 分别为 `faf11a5188c7d146bed13ab949d64233d4432ac15f6a766d90bc937200470ef7`（`record-fetcher.js`）和 `e313c87f2b094384641cdf17bcdfd23a9c30c17f13337d685d8133344c357d1f`（`danbooru.js`）。工作树还含 CLOSING-18/19 的改动，全仓门禁覆盖当前工作树。

权威规则来自需求包 `02_现行规则原件_已修正`。seq 1098 对应 `S_CURRENT.json` 的 `S08-3/Pixiv`，义务是受控浏览器辅助登录、自动提取校验、加密、复用和隔离。本轮的 Danbooru 测试虽带 1098 前缀，实际验证的是 `GM_F03.json` 的 GM-012（seq 594）和 `GM_F04.json` 的 GM-059（seq 617）、GM-219（seq 625）；Pixiv 启动查新及节点资格分别对照 G-CAND-96（seq 90、1081）和 G-CAND-251（seq 239）。`S09`、`S13` 保留启动自动查新与已确认的历史全量重扫。此次裁决限于派单覆盖的启动与取数义务。

## 取数与启动链

### 已复核的行为与实机汇总

- 借由 SQLite URI `file:.data/r275.db?mode=ro` 加 `PRAGMA query_only = ON` 进行聚合查询。`SELECT status,count(*) FROM artist GROUP BY status` 得 `pending_identity=916`；`account`、`binding_candidate`、`artist_fetch_scope`、`crawl_task`、`crawl_work`、`rescan_queue`、`work`、`download_task` 分别为零。`crawl_round` 有一条 `incremental/open`。按 `p.saved_account_id=a.id` 联结 `port_account p` 与 `platform_account a`，得 `(7907,D,active,1)`、`(7911,P,active,1)`，这里是保存状态。`SELECT outcome,verified,node_ref IS NOT NULL,count(*) FROM port_observation WHERE port=7911 GROUP BY 1,2,3` 得 `(ok,1,0,1)`。JSONL 仅汇总事件类型及计数，`refresh_round_completed` 共 1,144 条，均为 `completed=0,pending=0`。
- `main.js:427–430` 串接启动查新、任务登记、运行与恢复重扫。`refresh.js:46–51` 按活动的 Pixiv 画师来源取目标，`crawl/startup.js:10–16` 按抓取范围登记。两组均空足以解释本次零任务，符合 GM-073（seq 547）。`identity/routes.js:34–58` 的候选确认与来源管理是两个人工绑定入口；`identity/binding.js:36–42,153–164` 确认身份并写入抓取范围。绑定后自动补捞经 `authorization.js:38–52`，全量重扫经 `ArtistRescanMenu.vue:49–65` → `crawl/routes.js:27–43` → `wiring/crawl-engine.js:69–75`。S04 的 GET 与普通刷新维持只读。
- Danbooru 数字 UID 正常路径通过。`record-fetcher.js:68–84` 接既有客户端接口，`danbooru.js:46–59` 承担站点 UID 校验与标签转换。显式识别标签保持优先，封面、高清预览和下载的直接调用仍用 `{tags: "id:…",limit:1}`。用 Node `registerHooks` 在内存中仅替换为 HEAD 版 `record-fetcher.js`，复跑 `611-normal-visit-tags.test.mjs:145` 的 1098 用例，红态 `[]` 对 `[[2,"141"]]`，退出 1。候选定向用例复得 `tasks 0 → 1 (done), backfill total=1, persisted Danbooru crawl works=1`，错误 UID 落 `backfill_failed`。另在生产 `main.js` 的临时库预先完成 UID 绑定并启动，未提交重扫，实得 `scope=full_history,status=done,dashboardAllTasks=1,crawl_work=1`，目录请求顺序为 `/artists/41.json`、`/posts.json?tags=fixture_artist&limit=20`。适配器协议与官方接口一致。[Danbooru Artists API](https://shima.donmai.us/wiki_pages/api%3Aartists)
- 系统 Chrome 驱动真实 `main.js` 与回环 Danbooru 夹具。待识别画师右键确认重扫得 HTTP 400、底部「全量重扫提交失败」；画师行「＋」打开来源管理显示「该画师暂无已绑定账号」；填写 D 和 UID 41 后返回 HTTP 200；同一画师再次确认重扫得 HTTP 200、底部「全量重扫已提交」，数据库任务为 `done`。S04 任务列表空态为「暂无匹配任务」。端口卡的「当前节点未知」可见，端口使用状态存在下述独立断点。

### 阻断问题

**F-01 · Pixiv 生产启动缺上游节点证据接线（REVIEW.md §1.1，功能完整）**  
`main.js:159–162,421–429` 从 `crawlRepo.latestNodeRefPerPort()` 注入节点证据并先探测出口。`port-observer.js:165–169,187–216` 的生产探针只取得并写入公网 IP，唯一写入面 `port-observer.js:75–85` 默认把缺失的节点写为 NULL。扫描全部生产写入调用方后，未发现把可验证的当前上游节点写入该字段的路径。可达调用链为「保存账号 → 启动出口观测及资格核验 → 节点证据为空 → `port-qualification.js:97–115` 得 `nodeIsolation=null` → `port-pool.js:95–100,327–329` 拒绝授予 → `refresh.js:78–79,124–131` 待处理」。这解释已绑定 Pixiv 画师后仍会遇到的后续阻断。G-CAND-251 的暂停守卫成立，生产证据供给未接通。`1098-port-credentials.test.mjs:132–164` 在夹具中直接向 `Map` 写入节点后证明了资格器和消费者可用，生产接线仍无通过证据。

**F-02 · Danbooru 历史查询只取第一页并结算为完成（REVIEW.md §1.1，功能完整）**  
`authorization.js:38–52` 的绑定补捞和 `crawl/engine.js:34–40,130–182` 的抓取共用 `record-fetcher.js:79–84`。数字 UID 成功解到画师标签后，`danbooru.js:46–59` 只发一次默认 `limit=20` 的列表请求。用同一生产 `main.js` 临时库和回环 Danbooru 夹具复核，夹具对该标签提供 21 条有尺寸的记录，按请求 `limit/page` 分页。走 `POST /api/accounts` 再走 `POST /api/crawl/rescan`，实得 `{"firstStatus":200,"backfill":20,"queued":true,"task":{"scope":"full_history","status":"done"},"workCount":20,"oldestPersisted":0}`。目录请求两次均为 `/posts.json?tags=fixture_artist&limit=20`、均无翻页，最旧的 PID 201 未入库。该上限沿自既有请求，但本轮恰以此路径承担 UID 绑定后的历史补捞和全量重扫验收。首次历史全量义务见 GM-059，手动历史重扫的扫描完毕条件见 GM-324。[Danbooru 分页契约](https://shima.donmai.us/wiki_pages/help%3Aapi#queries)

**F-03 · S04 端口使用状态漏报节点资格不足（REVIEW.md §1.1、§1.2，功能完整及跨层契约）**  
G-CAND-251 要求证据不足的端口标为「不可用」或「待确认」并暂停相关请求。池确实因 `nodeIsolation=null` 拒绝授予。`port-observer-query.js:197–209,274–294` 仅传入 `exitRegistered` 决定待确认，零请求分支还可先返回 `idle`；`PortCard.vue:20–33,166–168` 原样显示该状态。`PortCardStatus.vue:71–74` 的节点栏单独显示当前节点未知。独立复现使用临时库启动 `main.js`，经 `appendPortObservation` 添加 7911 的成功出口观测（`verified=1,nodeRef=null`），再访问真实 `GET /api/dashboard/ports` 并以系统 Chrome 打开该进程托管的 `dist/web/#/dashboard`，实得 `{"status":"unknown","nodeRef":null,"badge":"未知","node":"当前节点未知"}`。推进相同观测的聚合时间到五分钟窗口之后，零请求样本输出 `status=idle`。用户可以看到节点证据为空，仍缺端口因资格不足而暂停的使用状态。

### 其余核查

- 最高要求 2—5 核对取数两模块的导出与生产读点。Danbooru 适配器只输出该站读数和身份查询，查无该站时这些输出一起失效。记录获取器只把受管账号目录、Pixiv 页数据统一成下游记录，移除这项职责后两个方法均无消费目的。新分支走已导出的 `fetchPosts` 参数，无深引用、无继承、无新增可变状态。上游 ID 和名称检查消费实际 HTTP 响应。三条取数路径共享同一适配器和解析，无并行目录实现。F-03 归因于资格与 S04 各自持有不同的使用状态判定输入。
- 观察：在隔离夹具中，人工输入 `00041` 可成功写绑定，站点回传规范 ID `41` 时按字符串比较记为 `posts_failed:read_failed`。绑定 UI 使用稳定 UID 字符串，现有任务未声明前置零等价义务。空任务提示及未管理画师重扫失败提示较泛，规则已锁定 S04 只读及普通刷新行为。
- 证据边界：本次查询本地 SQLite 汇总与日志计数，HTTP、Chrome 和抓取反证均用回环服务与临时库。真实平台会话、真实原图字节和实机 7911 合格仍待取证。

## 构建及门禁

Vite 按 `vite.config.js` 以 `build.write=false` 在内存中重新构建。产物与现有 `dist/web` 三个文件逐字节相等，输出组合 SHA-256 `f931573ea3a5b854892ce7d5630bb56d7b24cc2335f4b8e5a29d79227ec782ba`。Sass 弃用提示未影响构建。

| 独立命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/611-normal-visit-tags.test.mjs tests/integration/platform/1098-port-credentials.test.mjs` | 8 tests / 8 pass / 0 fail |
| `src/`、`tests/` 遍历，按钩子规定的 12 种代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，含 JSON 与截图的未过滤计数为 103 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true`，exit 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1973`，exit 0 |
| `node --test --test-concurrency=1` | 2,685 tests / 2,684 pass / 0 fail / 1 skipped，exit 0 |
| Playwright 使用 `artifacts/closing-20/browser.config.mjs`，单 worker 重跑 `625-rescan-context-menu.spec.js` 和 `source-manager.spec.js` 中「126(5)/513 添加来源」 | 系统 Chrome 2 passed，exit 0 |

## 裁决

阻断 3 项。Danbooru 数字 UID 在单页样本的绑定、启动和重扫路径通过，历史目录仍被首 20 件截断。Pixiv 生产启动仍缺当前上游节点事实，S04 也未将节点资格不足投影为用户可见的「待确认」或「不可用」。独立全仓门禁与 `dist/web` 校验均通过。

CLOSING20_AUDIT_R1: FAIL
