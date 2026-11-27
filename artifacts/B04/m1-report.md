# B04 · M1 交付报告（引擎与队列，30 条 seq）

> 由主控从执行 Agent 输出（`D:/tmp/b04m1b.out` 的 `result` 字段）原样落盘，UTF-8。
> 执行：cn1 / 会话 `r275-b04-m1b` / 370 turns / 2730.1s / subtype `success` / permission_denials []。

全部出口 gate 绿。交付报告如下（整改 r1—r6 历轮改判已并入；判定口径以整改 r4/E01 规则为准，整改 r5 统一回执唯一表示，整改 r6 统一轮次关闭前置）。

---

# B04 · M1 交付报告（引擎与队列，30 条 seq）

## 1. 新增/改动文件清单（字节数，整改 r6 后当前值）

**新增（12）**

| 文件 | 字节 |
|---|---:|
| `src/server/db/migrations/010_crawl.sql` | 3742 |
| `src/server/crawl/repository.js`（010 五表唯一写者） | 10483 |
| `src/server/crawl/rounds.js` | 2358 |
| `src/server/crawl/scheduler.js` | 4169 |
| `src/server/crawl/scope.js` | 1029 |
| `src/server/crawl/gates.js` | 4678 |
| `src/server/crawl/queue.js` | 1537 |
| `src/server/crawl/engine.js` | 8604 |
| `src/server/crawl/routes.js` | 1306 |
| `tests/unit/crawl/`（_crawl-fixture 2602 + scheduler 6015 + gates 10269 + scope 1627 + queue 4474 + engine 15939） | 40926 |
| `tests/integration/crawl/`（rounds 7227 + rescan-queue 9804 + gates-flow 14444 + engine-egress 4676） | 36151 |
| `artifacts/B04/evidence/m1-node.txt`（机器原文，整改 r6 重跑覆盖） | 166982 |

**改动既有文件（3）**

| 文件 | 改什么 |
|---|---|
| `src/server/main.js`（15511 B） | crawl 域装配（import 六行 `./crawl/{repository,rounds,scheduler,queue,routes,scope}.js`；构造 `const crawlRepo = createCrawlRepository(db)`／`crawlRounds`／`crawlScheduler`／`crawlQueue`／`crawlStartup`；routes 行 `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })` 插于 `createPanelRoutes` 后（整改 r4/E02：消费 `scope.isManaged` 单一实现）；启动链 `.then(() => crawlStartup.register())`）。§2.4 锚 `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())` 保持唯一命中 |
| `tests/unit/platform/egress-whitelist.test.js` | `EGRESS_WHITELIST` +1：`src/server/crawl/engine.js`（方案 §2.4；port-observer 未加，属 M3） |
| `tests/integration/server/db.test.js` | 全表期望清单登记 010 五表（迁移机检的既有文件增量） |

超 20000 B 文件：**0 个**（`find src tests -type f -size +20000c` count=0；最大新文件 repository.js 10483 B）。

## 2. 30 条 seq 落点表（后续记账出口唯一输入）

证据文件一律 `artifacts/B04/evidence/m1-node.txt`（整改 r6 重跑机器原文）。缩写：`R`=rounds `S`=scheduler `SC`=scope `Q`=queue `G`=gates `E`=engine `REPO`=repository `CR`=routes `M10`=010_crawl.sql `MJ`=main.js（**共享文件：按 `ledger/BATCH_PLAN.md` §6.1 L223—225 不以裸行号作锚，凡引 main.js 一律给唯一可 grep 的符号字面，该文件内 `grep -c` = 1**）。整改 r5 起回执唯一表示＝`crawl_task_event kind='pair'` 最新一条 `similarityOk`（跨轮）：engine 复用跳过与 gates 发布输入同口径（E03）。

**判定口径（整改 r4/E01 规则，取代此前一切豁免表述，逐行三选一）**：凡本行义务段含任一段无生产调用链（`入口 → … → 承载符号` 的 `文件:行` 链，`ledger/BATCH_PLAN.md` §6.1 L218「只有规格函数 + 单测而无生产调用方，不算 (乙) 成立」）→ 整行「未实现（欠账）」（L219/L247）；仅当本行义务段全部为否定型（缺席可证，L217 甲）或全部段均有生产链时才可「已实现」；`待依赖 @Bxx`＝本 M 交付部分有生产调用链、完整功能依赖他批/他里程碑。全局事实：`createEngine`/`createGates` 在 `src/` 无生产调用方，`runTasks`/`enqueueRescan` 无生产触发源——engine/gates 的生产触发接线是本 M 功能欠账（§5-1 与欠账清单第 1 条）。

| seq | 实现位置（file:line） | 本 M 验证用例名 | 判定（整改 r4/E01） |
|---:|---|---|---|
| 614 | R:15 `ensureStartupRound`＋MJ 授权分支 `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound()).then(() => crawlStartup.register())`／无授权分支 `Promise.resolve(startupRefresh.startRound()).then(() => crawlStartup.register())` 启动链登记（两分支字面各 grep -c=1，唯一开轮位） | `614 已收录画师的新作品自动检查仅在应用启动时按既有调度触发：启动登记创建增量轮；无定时器注册（S09/1100）` | **已实现**：生产已接线（main.js 启动链调用，义务段全部有生产链） |
| 615 | S:71 `failRetryable`＋E:88—91 失败隔离＋E:122—131 drain 重试 | `615 批量抓取多位画师时某一画师失败不能卡住其余画师；失败任务之后再重试成功`（integration）、`615/632 失败任务独立自动重试：失败事件落账…`（unit） | **未实现（欠账）**（整改 r4/E01 改判）：隔离与重试在 `runTasks`/`executeTask`（`createEngine` 内）无生产调用链（L218 测试调用不算）。去向＝组合根接线（随 B05/B06），欠账清单第 1 条 |
| 616 | R:15＋S:78 `recover`＋MJ `register() {` 方法体（内含 `crawlScheduler.recover()`／`crawlQueue.recover()`，各 grep -c=1） | `616/621 后台重启后恢复未完成的画师抓取管理状态和任务…` | **未实现（欠账）**（整改 r4/E01 改判）：回队半区已生产接线（crawlStartup.register 方法体内调用）；「恢复后接续执行」的 drain 触发无生产调用链，按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 617 | SC:7 `decideFetchMode`（依据 account.first_full_done）；E/S ensureTask 落任务 scope | `617 日常抓取已有画师优先增量…`／`617 新增画师首次全量获取历史…`／`617 判定依据为账号收录状态而非硬编码名单…`（unit）、`619 启动登记重复执行…；617 范围判定…`（integration） | **未实现（欠账）**（记账整改 r1/E01 改判，原「已实现」撤销）：decideFetchMode 生产接线已交付（main.js 启动登记 → scope.js:7 → 落任务 scope）；按 scope 的实际取数执行段在 engine（fetchRecordsFor）、engine 无生产装配（§5-1）；按 L218/L247 整行未实现。去向＝组合根接线（随 B05/B06），欠账清单第 1 条 |
| 618 | 本 M 无代码（主落点 TP UI 负向，M4）；服务侧无通知端点（CR 仅 1 端点） | 归属 M4；M1 侧证＝`627 负向…路由枚举 0 命中` | **未实现（欠账）**（整改 r2 改判维持）：负向证据属缺席可证（甲类）；UI 主落点未交付，按 L247 整行判未实现。去向见欠账清单第 3 条 |
| 619 | S:26 `ensureTask` 进行中不重复建 | `619 抓取任务正在进行时连续触发刷新不重复创建相同抓取任务`（unit）、`619 启动登记重复执行（连续触发）…`（integration） | **已实现**：ensureTask 生产接线（启动登记路径，义务段全部有生产链） |
| 620 | G:30—47 `applySimilarity`（未过门槛不入流，引用 636 单一实现） | `620/636 未过 GM-324 必要相似度门槛不入流…`（unit）、`620 同画师作品入流必经 GM-324 门槛…`（unit） | **未实现（欠账）**（整改 r4/E01 改判）：门槛判定在 `createGates` 内、无生产调用方。去向＝组合根接线（随 B05/B06），欠账清单第 1 条 |
| 621 | E:94—99 进度先持久化再步进＋M10 `crawl_task.progress_json`＋S:78 `recover` | `621 异常中断的批次从合法持久化进度恢复：续跑不重抓已完成作品…`（unit）、`616/621 后台重启后恢复…`（integration）、`SUP-05/D019-3 一次 runTasks 内完成插队与接续…`（unit）、`SUP-05/D019-3 高档结束后立即接续让位任务：档3仍在排队时档2让位任务先于档3接续，非零游标续跑不重算`（unit，整改 r5/E04） | **未实现（欠账）**（整改 r4/E01 改判）：进度持久化与续跑在 engine 执行链内、无生产调用链。去向＝组合根接线，欠账清单第 1 条 |
| 622 | 本 M 无 UI 代码（主落点 TSP，M4）；引擎半区＝失败不阻塞批次（E:88—91 事件与隔离） | 归属 M4；M1 引擎半区证＝615 用例 | **未实现（欠账）**（整改 r2 改判维持）：引擎半区在 `createEngine` 内、无生产调用方；UI 主落点未交付。去向见欠账清单第 3 条 |
| 623 | G:63—67 `routeDiscovery`→merge_current | `623 同画师一轮正在处理时发现的同期新图并入该轮…`（unit＋integration） | **未实现（欠账）**（整改 r4/E01 改判）：`routeDiscovery` 分派判定无生产调用方（生产调用方＝B02 链组合根接缝，方案 §14.1 随 M3 落地）。去向＝M3 组合根接缝，欠账清单第 4 条 |
| 624 | SC:14 `isManaged`（单一实现）＋CR:18 拒绝未管理；只补缺漏＝E:34—40 revisited 未成功回执不跳过（整改 r4/r5/E03） | `624 全量重扫限已管理画师…`（unit）、625 integration 用例、`639 手动重扫运行中…`（integration，revisited 只补缺漏） | **未实现（欠账）**（整改 r4/E01 改判）：「限已管理画师」段经整改 r4/E02 后有生产链（MJ routes 行→routes.js:18→scope.js:14 单一实现）；「历史扫描/revisited 补缺漏执行」段在 engine 执行链内、无生产调用链；按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 625 | CR:10 `POST /api/crawl/rescan`＋MJ `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })` 装配（右键 UI 半区 M4） | `625 画师全量重扫提交经 rescan_queue 落账…；624 未管理画师被拒` | **待依赖 @M4**：服务半区（路由＋落账＋单一管理判定）生产接线并有证据；右键菜单与确认 UI 随 M4 |
| 626 | Q:12 `submit`＋REPO:185 `enqueueRescan` 合并＋E:138 增量进行中不启动 | `626/634 同画师重复提交合并为一项…`（unit）、`626 增量进行中不启动重扫；完成后由调用方 kick 才按队列执行（kick 接线 M1 未接组合根）`（integration，用例名整改 r1/B3 改） | **未实现（欠账）**：缺「增量完成后自动执行重扫」的 kick 触发半区（测试以手工第二次 `enqueueRescan()` 驱动，生产面无此动作）；已有半区（合并入队、增量进行中不启动、重扫执行编排）有证据。去向＝组合根接线（随 B05/B06），欠账清单第 1 条 |
| 627 | Q/CR/REPO 无取消导出与端点＋REPO:200 claim 防重复执行 | `627 已确认排队与旧任务归并、防重复执行…`（unit）、`627 负向：已确认排队无取消入口…`（unit＋integration） | **未实现（欠账）**（整改 r4/E01 改判）：负向半区（无取消入口，甲类缺席可证）成立；claim 防重复执行段在 engine 执行链内、无生产调用链，按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 628 | Q:18 `recover`＋M10 rescan_queue 持久 | `628 等待中的全量重扫在后端重启后自动恢复排队执行并保持队列顺序`（unit）、`628/631 等待中的画师全量重扫在后端重启后…`（integration） | **未实现（欠账）**（整改 r4/E01 改判）：`crawlQueue.recover()` 回队半区已接线（MJ `crawlQueue.recover()`）；「恢复排队执行」执行段无生产调用链，按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 629 | 本 M 无代码（主落点 ROWST，M4） | 归属 M4 | **未实现（欠账）**（整改 r2 改判维持）：本 M 无该条义务段交付。去向见欠账清单第 3 条 |
| 630 | Q 半区＝E:147—159 done 结算（画师任务正常结束）；LJ 半区 M2 | `630 队列半区：全量重扫完成置 done…` | **未实现（欠账）**（整改 r2 改判维持）：done 结算半区在 `createEngine` 内、无生产调用方；LJ 半区未交付，按 L247 整行判未实现。去向见欠账清单第 3 条 |
| 631 | REPO:200 `claimNextRescan`（id 序＝确认先后） | `631 多画师按用户确认提交先后 FIFO 执行序`（unit）、`631 多画师乱序提交按确认提交先后 FIFO 执行…`（integration） | **未实现（欠账）**（整改 r4/E01 改判）：FIFO 认领在 engine 重扫执行链内、无生产调用链。去向＝组合根接线，欠账清单第 1 条 |
| 632 | REPO:209 `promoteFailedRescan`＋E:143—144 独立回队重试 | `632 重扫失败独立回队、不阻塞其他画师；再次被调用方 kick 时自动重试成功（持续重试触发 M1 未接组合根）`（integration，用例名整改 r1/B3 改） | **未实现（欠账）**：缺「持续失败自动重试」的重复触发源（测试以手工第二次 `enqueueRescan()` 驱动，生产面无持续触发）；已有半区（失败独立回队 `promoteFailedRescan`、不阻塞他画师、再次 kick 后重试成功）有证据。去向＝组合根接线（随 B05/B06），欠账清单第 1 条 |
| 633 | Q:12 单一提交口＋结构核（rescan_queue 唯一队列表） | `633 自动恢复账号补扫与用户手动全量重扫共用同一 FIFO 队列…`（unit）、`633/634 自动恢复账号补扫与人工全量重扫共用 FIFO…`（integration） | **未实现（欠账）**（整改 r4/E01 改判）：队列唯一结构成立（结构核）；「共用同一 FIFO 队列执行」段在 engine 执行链内、无生产调用链，按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 634 | REPO:185—199 合并保留最早位、不漏范围 | `626/634 同画师重复提交合并为一项、保留最早排队位`（unit）、`633/634 …同画师范围交集自动合并、保留最早位、不漏范围`（integration） | **未实现（欠账）**（整改 r4/E01 改判）：合并半区有生产链（MJ routes 行→queue.submit→repository.enqueueRescan）；「不漏范围」的执行承载段（重扫任务 full_history 范围实际执行）无生产调用链，按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 635 | E 半区＝E:47—50 尺寸/准入前置＋G:30 失败不入流＋无排除/跳过写路径 | `635 服务器半区：入流时机遵守 GM-324/325 单一门槛；无人工排除/跳过…接口（枚举 0 命中）` | **未实现（欠账）**（整改 r2 改判维持）：门槛半区在 `createGates` 内、无生产调用方；「封面失败可点击占位＋重试成功后原位补齐」执行本体＝seq 747—749（B06）未交付，按 L247 整行判未实现。去向见欠账清单第 3 条 |
| 636 | G:12—47（候选→gate_pending→released 唯一权威）＋M10 crawl_work | `636 全链：扫描期只存候选不成卡 → 扫描完毕统一待发布 → …同一发布时点入流`（integration）、unit 4 例（636 候选/统一入流/620/637 前置） | **未实现（欠账）**（整改 r4/E01 改判）：统一入流判定在 `createGates` 内、无生产调用方（发布触发＝engine afterTask 执行链）。去向＝组合根接线（随 B05/B06），欠账清单第 1 条 |
| 637 | G:30—47 partial_released 与扫描完毕前置＋E:34—40 revisited 未成功回执重试（整改 r4/r5/E03） | `637 部分发布例外…`、`637 前置：本轮历史重扫未扫描完毕…任何行都不入流`（unit）、`637/GM-325 相似度失败的内容未变作品必须自动重试：revisited 仍进配对、成功后落回执入流；已成功配对不重算（D019-2）`（unit）、`637/GM-325 配对记录存在但相似度失败的内容未变作品仍必须重试：记录命中不构成跳过、成功后落回执入流`（unit，整改 r5/E03①③）、`637/GM-325 跨轮回执同口径：R2 同作品重试成功兑现 R1 失败残留入流（复用判定与发布输入同为跨轮最新回执）`（integration，整改 r5/E03②） | **未实现（欠账）**（整改 r4/E01 改判）：GM-325 重试语义已交付（E03 三断言实测：①记录非空不短路重试、②跨轮成功兑现旧轮残留、③已成功不重算）但发布判定在 `createGates` 内、无生产调用方，按 L247 整行未实现。去向＝组合根接线，欠账清单第 1 条 |
| 638 | G:63—67 independent_new_round＋R:30 `closeIfIdle`（关闭前置唯一＝`roundHasUnsettledTasks`，含 failed_retryable 不关闭；整改 r6/BSR3-E01） | `638 旧轮存在失败残留时，新一轮作品独立开展检索与发布…`（unit）、`638 旧轮失败残留时新一轮独立开展并发布…`（integration）、`GM-325/638 三阶段反例：全轮关闭前置唯一（roundHasUnsettledTasks）——含 failed_retryable 任务的轮不得被跨轮成功回执关闭`（integration，整改 r6） | **未实现（欠账）**（整改 r4/E01 改判）：分派判定无生产调用方（随 M3 接缝），开轮动作由调用方执行。去向＝M3 组合根接缝＋组合根接线，欠账清单第 1、4 条 |
| 639 | G:63—65 merge_into_rescan＋E 执行并入重扫轮 | `639 手动历史重扫运行中同期增量新作品并入该重扫轮…`（unit）、`639 手动重扫运行中：同期增量新作品并入该重扫轮次…`（integration） | **未实现（欠账）**（整改 r4/E01 改判）：并入分派（gates）与执行（engine）均无生产调用方。去向＝组合根接线，欠账清单第 1 条 |
| 1032 | E 取数链 P 走池 `tier:'background'`（注入 recordFetcher→池→adapter→http-get） | `1032 抓取任务的请求一律以 background tier 过池…` | **未实现（欠账）**（整改 r4/E01＋P2 改判）：验证以注入替身承载请求 tier 参数传递，不证明真实池仲裁在本用例运行；抓取任务取数链无生产调用链。去向＝组合根接线，欠账清单第 1 条 |
| 1033 | E:30—74（逐对串行＋回执落账＋复用判定＝跨轮最新成功回执，`findRecord` 命中不单独跳过（整改 r5/E03）＋revisited 未成功回执重试） | `1033 封面缓存与相似度匹配逐对进行：执行序＋回执序…`、`1033 旧作品已完成配对可复用：已有成功回执的记录跳过重算（复用判定＝最新回执成功），第二次运行被调方计算调用计数为 0`（unit，整改 r5 改口径）、`1033 复用（integration）…` | **未实现（欠账）**（整改 r2 改判维持＋E01）：(a) 逐对串行编排＋回执落账在 `createEngine` 内、无生产调用方；(b)「可运行交付与生产调用链」缺 B05 相似检索本体／B06 封面缓存本体＋组合根注入 `pairs`，按方案 §10.4 L707 记未实现，编排落地不改判；按 L247 整行判未实现。去向见欠账清单第 2 条 |
| 1038 | E:47—50（真实尺寸＋统一准入后才进配对） | `1038 确认作品真实尺寸并通过统一准入后才处理封面候选…` | **未实现（欠账）**（整改 r4/E01 改判）：尺寸/准入前置判定在 engine 执行链内、无生产调用链。去向＝组合根接线，欠账清单第 1 条 |
| 1067 | 跟随 636—639（G 全体），不另建第二套判定 | `1067 运行口径汇总…四行为可观察`（unit＋integration） | **未实现（欠账）**（整改 r4/E01 改判）：四行为观察有测试证据，但全部经 engine/gates 执行链、无生产调用方。去向＝组合根接线，欠账清单第 1 条 |

## 3. 测试输出原文摘录（全文见 `artifacts/B04/evidence/m1-node.txt`，整改 r6 重跑覆盖）

- unit+integration 子集：`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → **tests 608 / pass 607 / fail 0 / skipped 1（既有用例）**；其中 crawl 域 **57 用例全 pass**。P1 计数（整改 r6 实测，较整改 r5 增 1＝GM-325/638 三阶段反例）：计数命令 `grep -c "^test(" tests/unit/crawl/*.test.js tests/integration/crawl/*.test.js` → **unit 35（engine 10＋gates 9＋queue 7＋scheduler 5＋scope 4）＋ integration 22（engine-egress 3＋gates-flow 8＋rescan-queue 6＋rounds 5）＝57**，用例名均含 seq 号。注：裸 `node --test`（全仓自发现）为 699 例（tests 699 / pass 698 / skipped 1），M1 出口按方案 §10 gate 口径跑的是 unit+integration 子集（整改 r1/B3 措辞更正）。
- e2e：`npx.cmd playwright test --reporter=line`（本会话 shell PATH 为 POSIX 形态致 cmd 子进程找不到 node，改经 node 编排以 Windows PATH 实跑，命令与输出原文见证据文件 §1c）→ **83 passed (37.2s)**。
- 体积机检：`find src tests -type f -size +20000c` → **count=0**。
- `node tools/verify-readers.mjs` → **PASS ZERO-READER keys=634**（整改 r5/E03：新增 `listLatestPairReceipts`（消费方＝gates.applySimilarity）、`listRoundsByStatus`（消费方＝engine.afterTask）、删除 `listPairReceipts` 与 `scheduler.resumeYielded`；**整改 r6/BSR3-E01：删除 `countActiveTasks`（唯一调用方 rounds.closeIfIdle 改用 `roundHasUnsettledTasks` 后无调用方，按第 4 项回收）**——键数 635→634，新 key 集合非新孤儿）。
- `node tools/verify-batch-table.mjs B04` → **PASS BATCH-TABLE B04**；`verify-batch-plan` → **PASS V1–V7**；`verify-schedule` → **PASS SCHEDULE（55 项 / 1120 条 / 后发 19）**。
- `核查R275.py` → **PASS_PACKAGE_CHECKS_ONLY**（G 536 / 覆盖 536）。

## 4. 五项逐条自证

1. **功能完整**：上表 30 条逐行判定（整改 r4/E01 规则重判；整改 r5 复核：E03/E04 新交付段均在 `createEngine`/`createGates` 内、仍无生产调用链，三态按 L218/L247 不变）＝**已实现 2（614、619）、未实现（欠账）27、待依赖 1（625 @M4，服务半区生产链 MJ `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })`→routes.js:23 提交→queue.js:12→repository.js:185 成立；routes.js:18 为资格检查）**（记账整改 r1/E01：617 撤销「已实现」改判未实现，见 §2 与 §5-1），与 §2 逐行一致；每行有落点与对应证据，不丢 seq 覆盖；gate 全绿（607 pass/0 fail＋e2e 83 passed、size count=0、四校验器末行 PASS）；欠账与待依赖项的去向见第 5 节与整改欠账清单，符合第一段「未交付项有归属」；G 行终态随第二段统一执行，本 M 不做勾选表判定。
2. **模块化**：依赖单向 `routes → crawl/* → repository → db`，gates 只调用 admission 导出（不改其文件）、engine 不出网（守卫测试断言 crawl 域零直接网络原语）；领域全部脱离 UI 可测（57 例均 `node --test`）；单文件最大 repository.js 10483 B，全部 ≤20000 B（整改 r6 改后逐一 `wc -c` 复核）。
3. **禁止补丁套补丁**：010 五表唯一写者＝repository.js；门槛唯一＝gates.js（620/1067 只引用）；三档唯一＝scheduler.js 内部 tierFor；**「已管理」判定单一实现＝scope.isManaged（整改 r4/E02：main.js 删除重复闭包 `!= null`，改为消费 scope 导出注入路由）**；**回执唯一表示＝`crawl_task_event kind='pair'` 最新一条 `similarityOk`（整改 r5/E03：engine 复用跳过与 gates 发布输入同用跨轮最新查询，不建第二套回执/状态表示）**；**轮次关闭前置唯一＝`roundHasUnsettledTasks`（整改 r6/BSR3-E01：rounds.closeIfIdle 改用该判定——含 failed_retryable 的轮不得关闭，`countActiveTasks` 无调用方已删除，不在 engine 重复判定）**；准入复用 works/admission 不复制；队列唯一＝rescan_queue（633 结构核）；统计/结算/PID 未建（M2）；不复制 B02 90/594 判定。
4. **禁止给不存在的东西加判定**：verify-readers PASS keys=634——新增导出各有消费方：`hasSuccessfulPairReceipt`（engine revisited 复用判定）、`listLatestPairReceipts`（gates.applySimilarity 发布输入）、`listRoundsByStatus`（engine.afterTask 发布兑现循环）；**`scheduler.resumeYielded` 因 yielding 参与优先级选择后无调用方已删除、`countActiveTasks` 因 closeIfIdle 前置唯一化后无调用方已删除（整改 r6/BSR3-E01，第 4 项回收，不为保留旧 API 加兼容）**；tierFor 为内部函数（判定经 claimNext/atBoundary 行为承载）；无取消/暂停/排除入口（627/635 枚举 0）；无定时器（614 负向枚举断言）；未为缺席被调方造 stub／开关／回退（修法形态合规）；**`createEngine`／`createGates` 的生产接线缺位是 §5-1 登记的功能欠账，不以第 4 项自证覆盖**；真实生产调用方各有去向（route→queue.submit、MJ→rounds/scheduler/recover/decideFetchMode/isManaged、repository 被各域与 route 调用）。
5. **必须留下良好的修改空间**：每列每表每端点有 seq 指到（010 头注逐条标注）；同一事实单处表示（tier、release_state、queue status 各一处；**回执唯一表示＝最新一条 pair 回执，复用与发布同消费（整改 r5/E03）**，进度游标唯一持久化点 E:96/99；E02 消除「已管理」判定的双表示）；E04 接续落在 `claimNext` 既有候选集合内（yielding 参选，未新增对外方法、未加触发器、`resumeYielded` 回收）；既有文件最小改动，方案 §2.4 的 grep 锚保持唯一命中；迁移只追加不改 001—009。

## 5. 未完成/有疑问项（不自行改判「已实现」）

1. **engine/gates 生产接线未落地＝本 M 功能欠账（整改 r1/B2 定性，整改 r4/E01 据此重判 27 行（其中 617 为记账整改 r1/E01 补登））**：`createEngine`/`createGates` 现状为 `src/` 内无生产调用方的公开面，`runTasks`/`enqueueRescan` 无生产触发源——功能缺口，不是合规选择。归属：完整接线依赖 **B05（相似检索本体）/B06（封面缓存本体）**交付后由组合根注入 `pairs` 构造 engine，并接 `runTasks`/`enqueueRescan`/gates 发布的生产触发（含 626 增量完成后 kick、632 持续重试触发源），届时按内容层回一审。受影响 seq＝615/616/617（按 scope 取数执行段，记账整改 r1/E01 补登）/620/621/623/624（执行半区）/626/627（执行半区）/628（执行半区）/630/631/632/633（执行半区）/634（执行半区）/636/637/639/1032/1033(a)/1038/1067；623/638 的分派接缝随 M3。补充说明（仅为修法形态说明，不作为缺口合规依据）：未为缺席被调方造 stub/开关/回退。当前生产面＝启动登记（轮次＋任务＋恢复回队）＋`POST /api/crawl/rescan` 入队；engine 模块头注已登记此接缝。
2. **seq 1033**：整行未实现（欠账）：(a) 编排半区 `engine.js:30—74` 有测试证据（注入替身；复用判定已改口径＝跨轮最新成功回执，`findRecord` 命中不单独构成跳过——B05/B06 注入面语义不可预支，`pairs` 注入面收敛为 cover/similarity）；(b) 缺 B05 相似检索本体／B06 封面缓存本体＋组合根注入 `pairs`，按方案 §10.4 L707 记未实现，回填时按该条判，不由编排落地改判。
3. **UI/统计半区**：618/622/629 @M4（TP/TSP/ROWST）；630 LJ 半区 @M2；625 右键菜单与确认 UI @M4；635 执行本体＝seq 747—749（B06）。
4. **seq 623/638 分派接缝**：`routeDiscovery` 生产调用方＝B02 链组合根接缝（方案 §14.1，随 M3）；638 开轮动作由调用方执行——M1 生产开轮位仅启动链与重扫执行，测试以 repository.createRound 模拟调用方划分。
5. **SUP-05/D019-3**：插队接续已交付（整改 r4/E04 初版；整改 r5 收紧：让位任务由 `claimNext` 候选集合（queued＋yielding，档位升序、同档 id 序）直接参与优先级选择——高档结束后下一次认领即接续，先于更低档排队任务；`resumeYielded` 归队中转删除；新用例实测档3排队下档2让位任务先于档3接续、非零游标续跑不重算）；降档重算时机＝下一次调度判定（claimNext/atBoundary），不新增勾选变更事件面。
6. **出网白名单登记 vs import 事实**：方案 §2.4/§3.3 登记 engine 为 http-get 调用方，已照登记（+1）；但 M1 的 engine 取数经注入 recordFetcher→adapters→http-get（同一唯一通道），engine.js 本身暂无直接 import（其直接出网点在 M3 请求回路）。此点请审核裁定；如要求 M1 即直接 import，需先有真实出网用途，否则构成死导入。
7. **前置残留（非本任务产物，未触碰）**：工作区有 `M HANDOFF.md` 与未跟踪 `test-results/`，均为会话前已存在状态。本任务未 `git add/commit/tag`，未改 fill.json/rule-table/CSV/ledger/port-pool/001—009。
8. 测试套件中 1 个 skipped 为既有用例（非本批文件）。
