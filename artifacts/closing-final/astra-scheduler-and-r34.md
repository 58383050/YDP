# 调度认领、R34 建表和相似轮次执行报告

2026-12-16，基线 `fa2af4d3b2d47d878905ae6e44084deb7040f2dd`，Node v24.21.0。执行席已完成工作树修改及回归，待独立审核。生产 SQLite 仅以 `readOnly:true` 打开，未更新任何凭证、轮次、任务或游标。生产服务 PID 28784 仍在运行旧代码。未提交、推送、重启或进行发布后的三轮观测。

## 1. 对 group/group 线索的核验

### 615、637 · 认领和发布

- 生产快照 `SELECT status,count(*) FROM crawl_task GROUP BY status` 得 done 185、failed_retryable 6、queued 1977、running 15。queued 全为档 3，进度文本合计 390455 字符。`curl.exe --noproxy '*' -m 4 -o NUL -sS -w '%{response_code} %{time_total}' http://127.0.0.1:3001/api/health` 得 `200 3.752259`。本次单次请求没有复现 8–20 秒超时。
- 原认领每次拉取 queued 和 yielding 全行。已有可执行同档首项后，短路条件会跳过同档后续的 eligible。没有空位时才可能逐项查账号并解析所有未跳过的进度。生产只读抽样，全量读取 1972 行用 5.36 ms。不能把秒级超时全部归因于 SQLite 读队列。
- `src/server/crawl/repository.js:173`、`scheduler.js:73`、`task-drain.js:62` 实现勾选差异投影、按档和 id 的键集分页、阻塞站点复查。只记阻塞站点，释放后重新读账号和进度，外部唤醒清掉阻塞记录。`scheduler.js:108` 的作品边界只取可能竞争的排队优先级。`gates.js:25` 按画师取候选，避免每位画师都读整轮 33195 行，原全量单次抽样 78.59 ms。`src/server/db/migrations/044_crawl_claim_indexes.sql:1` 只增加两个访问索引，不改业务行。
- [选择] 每档每页 32 行，整页无可认领项则 `setImmediate` 让出事件循环，收到唤醒即重算。固定截断会饿死尾部空闲站点。真实进度只读投影至内存任务库，取前 1977 条活动任务，使用真实画师账号并模拟全站无容量。`createTaskDrain` 加同进程 HTTP 心跳实测 `rows 1977 segments 62 longest ms 14.29 elapsed ms 255.93 artist reads 882`，心跳 `ok 90 ms`，回复时仅读过 93 位画师。此为隔离压力样本，不能当作新版生产健康接口延迟。

### 594、1098 · R34

- 生产 `artist_profile_error` 为 `R34 / 2 / read_failed`。游标 2 是 artist_name 的起查 ID，对应 `1s44c`。启用端口 7897 已绑定账号。只读解密确认 `user-id` 匹配、`api-key` 非空。用安装的 gallery-dl 通过该端口请求 `all` 和 `1s44c`，两次均得 `key_match True uid_match True`、`response True`。没有证据表明密钥失效或字段名错误。
- 原 worker 完整提取实测 `ChallengeError missing_auth False`，调用栈 `emit → items → _html → request`。鉴权探针只读帖子 API，开启 tags 的提取还会访问 HTML。建表原先也没走绑定站点出口。另用真实提取器和模拟 XML 验证，`AuthRequired` 的 Missing authentication 确会丢失分类。两种失败需分开判断。
- `src/server/wiring/platform-clients.js:54` 和 `site-network.js:12` 使未指定出口的建表取用站点池，已带路由的抓取不重复占口。`src/server/platform/accounts/gallery-accounts.js:89` 阻止 R34 无账号匿名尝试。`src/server/platform/gallery-worker.py:193` 用同一提取器和原鉴权字段读取标签 API，按返回的精确标签名和类型分组，保留多画师判断。`:289` 识别缺失鉴权，沿用退出码 30 和 `auth_invalid`；受保护推文等其他 AuthRequired 不一概判失效。
- [选择] 同次提取内按不同标签复用类型，避免对受挑战的 HTML 重试，也不把搜索词猜成画师。代价是首次遇到的标签各需一次请求。真实站点 `extractGallery` 得 `cursor2 true jpeg true`。将生产密文及绑定关系仅复制到内存库，运行 `createPlatformAccess → profileRequester → createProfileCache` 单页实测 `cursor '3', profiles 1, errors 0, ms 22827`。未下载图片，未打印密钥。大目录的标签请求耗时仍需上线观察。

### 684 · 零页轮次

- 只读核对 `similarity_round` 与按 round_id 关联的页和 pair。12 个 running ID 为 `917,918,920,921,922,923,924,925,926,928,929,930`，创建于 12 月 6–14 日，仅前两条为 6 日。均关联抓取轮 1，各有 1–3 条未定任务及 188–422 件 candidate/gate_pending。零轮内 pair 不表示没有画师历史配对。画师 582 有 52498 条完成配对，空页读取约 102 ms，`planPairs` 又用 109 ms，待配对仍为 0。此工作原会随后台配对反复发生。
- `src/server/similarity/runner.js:38` 不足两页不读历史，空页不做中间簇替换。`src/server/crawl/engine.js:232`、`gates.js:57` 经 `src/server/main.js:334`、`wiring/crawl-engine.js:31` 通知 `similarity/drive.js:20`，任务完成及后续发布均能唤醒该画师已有轮次。原三项结算条件、补页配对、事务完成和唯一通知保持生效。按 GM-319/320，不以年龄或空页强制关轮。
- 仅将上述 12 个轮次身份及时间复制至内存库，模拟每人一项未定任务及另一位无关画师，执行 `drive.resume → engine.executeTask → drive.resume` 得 `completed_waiting 0`、`completed_after_own_tasks 12 events 12 unrelated_queued 1`。另以两条待发布作品逐件兑现 `gates.applySimilarity` 得 `pending 1 state running notifications 0` 和 `pending 0 state completed notifications 1`。实库尚未结清，隔离回放不替代生产验收。

## 2. 红绿证据和门禁

首轮 `node --test tests/unit/crawl/615-bounded-claim.test.mjs tests/integration/platform/1098-r34-missing-auth.test.mjs tests/integration/similarity/684-empty-artist-settlement.test.mjs` 得 3 tests、0 pass、3 fail。后续定位到附加开销与 HTML 请求后，分别先加失败断言再修改对应实现。

| seq | 可复跑用例 | 红态观察 | 终验 |
|---|---|---|---|
| 615 | `tests/unit/crawl/615-bounded-claim.test.mjs:7`、`:38`、`:55` | 同一满载站点读 3 次，查询仅按 rowid，心跳前扫描到底 | 3 通过 |
| 637 | `tests/unit/crawl/637-publication-scan.test.mjs:5` | 既有发布去重回归 | 通过 |
| 594、1098 | `tests/integration/platform/594-gallery-native.test.mjs:103`、`1098-gallery-booru-worker.test.mjs:5`、`1098-r34-missing-auth.test.mjs:5` | 匿名尝试，触发 HTML 断言，XML 拒绝未判 lapsed | 通过 |
| 684 | `tests/integration/similarity/684-empty-artist-settlement.test.mjs:10`、`:29` | 两次推进读历史 9 次，任务结清仍 running | 通过 |
| 773、789、1098 | `tests/integration/backup/773-corrupt-recovery-mode.test.js:199`、`tests/integration/import/789-readonly-prepare.test.js:33`、`tests/integration/platform/1098-unified-ports.test.mjs:54` | 旧库模拟残留 044 索引，首轮全仓 2 fail | 夹具还原旧版索引集合，11/11 通过，含 G 与 R34 密文逐字节相等 |

- 专项 `node --test --test-concurrency=3` 覆盖 615、调度、637、R34、gallery、端口、683/684、备份及导入，`astra-scheduler-r34-focused.log` 84/84 通过。全仓 `node --test --test-concurrency=5 --test-reporter=spec` 见 `astra-scheduler-r34-final.log`，3757 tests、3755 pass、0 fail、2 skipped、301005 ms。跳过真实 X Cookie 和环境无法构造的监听失败场景。两轮 Windows npm 恢复模式均在核对 db_corrupt、临时目录和 PID 后结束该测试残留服务。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 得 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2349`。
- `src` 和 `tests` 按钩子扩展名加 Python、SQL 扫描，`CODE_COUNT=0`，最大 19926 B。未按代码过滤时超过 20000 B 的是 2 个 JSON 和 101 个 PNG。`git diff --check -- src tests` 无输出。`node tools/export-contract.mjs --out artifacts/closing-final/astra-scheduler-and-r34-contract.json --seqs 594,615,637,684,773,789,1098` 得 `modules=565 seq=424/7 missing=0 state=36`。

## 3. 第 2–5 项自证

2. 模块化。队列查询归仓储，认领次序归调度，容量与让出执行权归 drain。标签提取归 worker，路由由组合根注入。抓取只发画师进展，相似域独立判终态。新增 map 随 drain 或单次提取创建，无新增模块级可变状态、继承或跨域内部字段调用。
3. 单一实现。分页取代原全量任务认领。R34 只走签名 API，凭证仍由原加密仓库提供。轮次继续由 runPending 和 completeRound 提交，无补写、批量改状态或凭证迁移。
4. 真实调用。生产接线消费分页、站点路由、画师推进三个入口。未设超龄判定、匿名补抓或空页自动成功分支。
5. 修改空间。分页大小在调度器一处，站点阻塞与重试使用同一容量判断，认证失败沿用原映射，结算条件仍在相似域组合根一处。索引由正常版本升级建立，未改历史迁移文件。
