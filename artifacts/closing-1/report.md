# B04 跨批后端接线执行报告

## 逐项证据

| 义务 | 实现位置 | 已运行的用例 |
|---|---|---|
| 标签写入 604/609/610/611/613、514/515/516、1039/1080 | `platform/works/backfill.js` 转发实际响应字段。抓取和补捞经 `platform/works/metadata.js:13` 共用准入与标签写入事务，按数据库当前 `tag` 序调用 `applyTagsFromVisit`。 | `tests/integration/crawl/611-normal-visit-tags.test.mjs` 经真实 HTTP POST、抓取供方和 SQLite 验证调序后换成最高优先源标签，总作品数及下载任务数不变。 |
| 1033 封面与相似度回执 | `main.js:327` 注入封面连接与相似准入，`wiring/crawl-engine.js` 接入两者。`wiring/cover-domain.js:21` 使用准入范围的页事实，后台取图使用同一封面生成器和缓存。配对回执由抓取引擎落库。 | `tests/integration/crawl/1033-connected-pairs.test.mjs` 通过真封面装配、本地 HTTP 图片源、SQLite 与真实相似计算，证实候选阶段取得两张封面、写成一条相似度配对事实并放行两件作品。已有 `engine-egress.test.js` 核对跨轮回执复用。 |
| 199 / G-CAND-207 | `platform/works/backfill.js:64` 核对 Pixiv 详情声明页数和每页必要字段，适配器核对响应 PID。`crawl/engine.js:142` 落本轮联网事实，`crawl/task-event-repository.js:43` 按 PID 去重。计数投影进入任务详情、轮次统计与成果页来源数据。 | `tests/unit/crawl/199-valid-detail-facts.test.mjs` 核对单条详情事实资格。`tests/integration/crawl/199-valid-detail.test.mjs` 使用本地 HTTP Pixiv 夹具，覆盖有效详情、无联网缓存、同 PID 重取、页元数据缺失和作品声明页数不符。 |
| 629、74、465、120、121、123 侧栏读面 | `crawl/artist-panel-read.js:9` 按实际任务和重扫队列读状态。调度器在成功结算时记录完成时间。`http/routes.js:156` 注入抓取读面和启用来源枚举。 | `tests/integration/crawl/629-panel-crawl-facts.test.mjs` 经真实 SQLite 和 HTTP GET 验证重扫排队、终止失败、成功时间保持及其他来源分组。 |
| 1053/1054、105/1089、SUP-01、SUP-02 | `notifications/cards.js:53` 合并 A09，正常模式读备份恢复标记，损坏模式读启动健康事实，统一排序。勾选写入成功后经身份事件刷新；相似度执行按持久轮次推进，重复进入时可复用同抓取范围内页集合相同的完成轮。 | `1053-live-recovery-order.test.mjs`、`1053-recovery-feed.test.mjs`、`1053-similarity-important-order.test.js`、`sup-01-deselection-badge.test.mjs`、`sup-01-background-completion.test.mjs`、`sup-02-reselection-completed.test.mjs`。 |

首轮先运行 7 个新用例，结果 1 通过、6 失败。已有 SUP-01 聚合行为通过。1033、611、A09 和 SUP-02 明确报出缺失行为。199 的首轮夹具漏装结算读面，629 引用的产品读面当时尚未创建。后续修正夹具并补充本地 HTTP、持久化与详情资格断言。定向集成及通知、Web 单测合计 9 项通过，独立详情资格单测 1 项通过。

## 验证

- `node --test --test-concurrency=1` 退出 0，共 2,606 项，2,605 通过、0 失败、1 跳过，用时 457.29 秒。完整日志位于 `D:/tmp/closing-1-delivery-tests.log`。
- 归属快照由 `node tools/export-contract.mjs --out D:/tmp/r275-closing1-contract-final.json --seqs 199,629,1033,611,1053` 生成，实际输出 `modules=453 seq=260/5 missing=0 state=21`。SHA-256 为 `42B98B9D8060741FF6BEECDCB52E904973D2513587A2FC9CA26FAF5F39D71070`。临时目录承载工具输出，以满足仓库写入范围。
- 四条校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1850`。需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。
- `npm.cmd run build -- --outDir D:/tmp/r275-closing1-build-25296` 退出 0，Vite 转换 747 个模块，用时 22.90 秒。输出目录设在临时区。构建输出包含 Sass 弃用和资源块体积提示。
- 代码文件 `CODE_COUNT=0`，`src/server/main.js` 为 19,936 B。派单的全文件命令实测两条，分别是历史数据字典 `pinyin-table.json`（266,981 B）与 `tag-cn.json`（388,749 B）。因此按该命令的字面全文件门槛计数为 2，按 AGENTS.md 钩子的代码扩展名门槛计数为 0。

## 口径与核验边界

- [选择] 调序测试启用本地夹具中的扩展来源 X，按既有合法调序接口把 X 移到 Y 之前。原有 Y、D、P 相对顺序按项目规则固定。现有 PUT 与本次要求的 POST 共用同一个保存处理器。
- [选择] 旧任务在库的更新时间若仍等于创建时间，视为缺少成功完成时间的证据。侧栏成功日期从可信完成时间读取。有队列条目但尚未建立任务时使用 `rescan:<id>` 标识队列条目。
- [选择] 后台封面供方使用准入作品的页身份，候选封面通过后台生成与缓存。公开取图按已发布页事实判断，后台配对仍走同一个缓存实例。
- 本报告为执行取证，外部站点请求使用本地测试服务，独立审核由项目审核席执行。

## 最高要求第 2—5 项自证

2. **模块化**。抓取、封面和相似度经组合根注入公开调用面。画师面板只调用抓取域只读投影，抓取统计、侧栏与通知聚合均可脱离 UI 测试。此次代码无新增继承或全局可变状态。封面连接沿用已登记供方。代码体积见上。
3. **禁止补丁套补丁**。两条作品访问路径共用同一标签写入事务。封面候选与公开预览共用页事实投影，调用方分别给定查询范围。轮次与回执均经既有单一持久化入口推进。
4. **禁止给不存在的东西加判定、校验**。新增的连通判断由真实封面连接状态驱动，源字段完整性由在线响应核验，侧栏状态由已持久化任务和队列驱动。
5. **必须留下良好的修改空间**。标签优先级继续只由数据库的该维序列决定，P 有效详情按同类事件统一计数，A09 位次只由重要度表给出。备份恢复标记的解析由恢复域提供同一读取函数。
