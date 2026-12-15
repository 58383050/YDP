# P 端口隔离与相似度轮次

基线 `7ac0f9a`。范围为 239、1098、747、683、684。改前需求包与四校验器通过。

## 生产现状与边界

2026-12-16 使用 Node `DatabaseSync('.data/r275.db', { readOnly: true })` 读取运行库。7911 最近一次 `exit-check` 为 `136.0.5.187`、`verified=1`、`node_ref IS NULL`，7912 至 7918 为 `network no_unique_candidate`。控制器没有给出候选时，本次改为核验空闲端口当前的公网出口，仍按口序去重。核验途中改选、切换中断或实测漂移保留保护。

**生产的 12 轮还有独立阻塞条件。** 读取时 918 轮 completed、12 轮 running。12 轮都关联抓取轮 1，每轮已冻结页数 0、直接关联的失败对 0、未结算抓取任务 1 至 3。相关画师共有 24 条 `cover_unavailable`，其 `round_id` 全为 NULL。同期抓取任务 22 queued、2 running、1 failed_retryable、17 done，作品 1773 candidate、1459 gate_pending。不能据此把 12 轮都归因于缺图。`src/server/wiring/similarity.js:50` 的画师抓取、待发布和重扫条件继续生效。未改生产数据，未提交、推送、重启。旧进程 `/api/health` 在 4 秒内未响应，未验证部署后 12 轮的最终状态。

```sql
SELECT r.id, r.related_round_id,
 (SELECT count(*) FROM similarity_round_page WHERE round_id=r.id) AS pages,
 (SELECT count(*) FROM similarity_pair WHERE round_id=r.id AND pair_state='failed') AS failed,
 (SELECT count(*) FROM crawl_work WHERE round_id=r.related_round_id AND artist_id=r.artist_id
    AND release_state IN ('candidate','gate_pending')) AS pending,
 (SELECT count(*) FROM crawl_task WHERE round_id=r.related_round_id AND artist_id=r.artist_id
    AND status IN ('queued','running','yielding','failed_retryable')) AS tasks
FROM similarity_round r WHERE status='running';
```

## 交付与证据

| seq | 实现 | 可运行证据 |
|---|---|---|
| 239 | `src/server/crawl/port-observer.js:169` 按实测 IP 判占用，`:220` 读取缓存，`:271` 核验无候选口。`src/server/platform/port-qualification.js:90` 和 `port-pool.js:73` 不再要求别名 | `tests/integration/platform/239-live-recovery.test.mjs:26`、`:87`、`:115`、`:133`、`:145` 覆盖缺别名、冲突、过期、切换、强制复查失败和空计划。`tests/integration/crawl/1098-catalog-start.test.mjs:247` 覆盖同别名异 IP 的启动、目录请求与 S04 |
| 1098 | `src/server/crawl/port-observer.js:349` 保留账号条件，资格链继续核验本口凭据、资源访问、健康和冷却 | `tests/integration/platform/1098-port-credentials.test.mjs:115` 从无出口到可抓取。`tests/integration/crawl/port-observer.test.js:85` 改账号重测后拒绝冲突口 |
| 747 | `src/server/cover/fetcher.js:205` 汇总来源响应，只有明确缺图 404/410 才按缺图终止，混合网络错误保持可重试。既有动图排除独立保留。`src/server/cover/generator.js:136` 分开自动重试预算和永久失败 | `tests/unit/cover/747-failed-retry-yields.test.js:23` 连接失败后连续超时，3 次自动重试后无永久事件，第 5 次按需请求取图成功。`:169` 验证 404/410 与 403/503 |
| 683、684 | `src/server/similarity/runner.js:78`、`:124`、`:141` 按本次推进收集两类缺图页对，`src/server/similarity/pairing.js:81` 按规范键过滤，初始和扩展页集同一口径 | `tests/unit/similarity/683-extension-settle.test.js:90` 两类缺图均能收尾，只持久化真正完成的比对并只通知一次。`:105` 其他异常继续阻断。`tests/unit/similarity/683-round-cover-skip.test.mjs:5` 验证跨页隔离与下次可重试 |

[选择] `src/server/platform/exit-ip.js:42` 使用实例内 30 分钟缓存，按首次测量计时，覆盖两个后续 10 分钟刷新周期。候选扫描按节点名缓存，正式口按端口和可选别名缓存，两类独立，候选 IP 不充当正式口证据。单口强制复核、已知切换及到期均重测。无别名时无法立即识别外部静默切换，最长存在一个有效期的陈旧窗口。重启冷启动，不使用跨进程旧观测，避免把历史线路带入新进程。替代方案是跨启动持久化并在启动时重新确认线路身份。

## 红态与绿态

先改用例再改实现。首轮 4 文件共 30 项，12 通过、17 失败、1 跳过，含别名门槛、重复探测、超时耗尽、404/410 及初始和扩展页对阻塞。补测空计划与缺组实测时 10 项中 2 失败。页对计划单测先出现多余 p0，修正后 1/1 通过。

```powershell
node --test --test-reporter=spec tests/unit/platform/port-qualification.test.js tests/unit/cover/747-failed-retry-yields.test.js tests/unit/similarity/683-extension-settle.test.js tests/integration/platform/239-live-recovery.test.mjs
node --test --test-reporter=spec --test-concurrency=3 'tests/unit/{cover,similarity,crawl,platform}/**/*.test.*' 'tests/integration/{cover,similarity,crawl,platform}/**/*.test.*'
$related = @(rg -l 'createPortQualifier|createPortObserver|createSimilarityRunner|createCoverGenerator|createPixivPreference|createPortPool\(' tests/unit tests/integration -g '*.test.*' | Where-Object { $_ -notmatch '\\(cover|platform|similarity|crawl)\\' })
node --test --test-reporter=spec --test-concurrency=2 $related
```

四目录最终回归 865 项，863 通过、0 失败、2 跳过（504 真实 X Cookie 用例和候选端口全被占用时无法构造的无监听用例）。跨目录直接调用方 28 个文件 112/112 通过。两组合计 977 项，975 通过、0 失败、2 跳过。未跑全仓。校验结果为 `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE` B02 至 B06、`PASS ZERO-READER keys=2310`。`git diff --check -- src tests` 无输出。按 pre-commit 的代码扩展名核查 `CODE_COUNT=0`，不筛扩展名时有 101 个 PNG 和 2 个 JSON 超过 20000 B。最终归属快照 `astra-port-ip-and-sim-contract-final.json`，`modules=557 missing=0 state=36`。

## 第 2 至 5 项自证

- 2 模块化。出口缓存仅管理测量值寿命，观测负责登记、池负责资格与占用。封面来源归取图器，重试归调度器。轮次持有本次跳过集合，配对计划只做集合运算。通过导出函数组合，无新增继承、跨模块字段读取或模块级可变状态。缓存持有者已登记 `@state-holder exit-ip-cache`。
- 3 无补丁链。移除别名否决及其读取接线，沿用 `exitOwner`、`setExitMapping`、`canonicalPairKey` 和原有完成事务。未改表、未批量置完成。
- 4 判定有实际调用。控制器断开、空计划、冲突、超时、404/410、比较异常均有反例。已删除无消费方的 `nodeRefs` 和 `nodeIsolationOf`。
- 5 修改空间。有效期集中在缓存工厂，自动次数集中在生成器，缺图响应集中在取图器。跳过的页对不进入复用集合，不会污染未来轮次。
