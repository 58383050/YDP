# B03 · seq 25 启动关联确认提速

## 现场与结论

2026-12-13 用 Node SQLite DatabaseSync 以 readOnly 打开 .data/r275.db，在读事务里按 identity/repository.js 的 pendingArtistIds 查询、library/repository.js 的 listFiles 顺序调用 directArtists。没有写生产库、启动生产服务或请求真实外站。

- 取样时 binding_candidate 有 Y pending 115 行、115 位画师，Y confirmed 297 行、D confirmed 19 行。113 位待办只有 P 文件，110 位取三件、3 位取两件，共 336 件。另两位各取两件 Y，其中一位已有 Y 绑定，优先阶段跳过该来源。113 位中 109 位的历史 Y 候选覆盖一件 P 样本、4 位覆盖两件。候选尚未确证，不能直接复用为本轮证据。
- identity_event 中 522 次 binding_auto。按事件 id 对相邻自动绑定时间做差，account:510 至 524 的间隔为 5.8–547 秒，均是 Y 绑定。间隔包含其间未确认的画师及其他等待。log_entry 只有 task 和 ui 两类，未记录逐请求流水。无法据此还原用户观察的半小时内每位画师的实发次数、超时比例或耗时分布。pending 减少量也不等于处理量。
- 启动优先阶段逐画师串行。P-only 的 Y 待办在此阶段跳过 P 本站查询，先对每件请求一次 Y source 搜索。按此快照，若无暂停、取消和重复 PID，合计 336 次来源搜索。每件再按命中分支计数，直接回链未命中时最多再提交一次 IQDB，逐个不同 Y 目标查详情，每个作者标签查精确记录。短链另查终点，反搜结果 MD5 不同且有文件地址时还须下载并逐像素比对。多目标可超过下表。已有 Y 绑定仍可能在完整阶段读 Y 作品以查 P 冲突，不能全跳过。
- src/server/wiring/startup-identity.js、platform/adapters/yandere.js、misc-search/iqdb.js 的 Y 请求和 P 短链各限 10 秒，IQDB 与 Y 原图各限 15 秒。三个来源搜索各耗近 10 秒后都转入近 15 秒的搜图，原串行路径仅这两步就可接近 75 秒。没有每件失败立即循环重试。完整阶段末才对待重试画师退避 30 秒、120 秒、480 秒、上限 1800 秒，服从更长 Retry-After。P 大批量超过 100 时的 1800 ms 间隔只作用于相应 P 查询。

## 请求基线与改动

下表为本地 HTTP 假站实测，IQDB 由夹具计调用次数。前两行各三件、每件反搜命中一个不同 Y 目标且 MD5 一致，仅跑优先阶段。第三行跑优先和完整两段。

| 情形 | 修改前 | 修改后 | 仲裁 |
| --- | --- | --- | --- |
| 同作者 | Y 9 + IQDB 3 | Y 7 + IQDB 3 | confirmed |
| 第三件异作者 | Y 9 + IQDB 3 | Y 8 + IQDB 3 | pending |
| 反搜一件有结果、一件错误、一件成功空集 | IQDB 6 | IQDB 4 | pending，仅错误重查 |

[选择] 保持画师之间、每个站点内部串行，让 IQDB 与独立 Y 出口重叠。提高同站并发会增加限流风险，提前在两件一致时结束则会漏掉第三件冲突。src/server/identity/cross-source-evidence.js:59–119 按样本顺序核验，搜图期间依次处理前一件的命中和后一件的来源查询，结束前收完最后一件。保留所有目标详情、独立性、作者冲突、人工决定、生命周期和图片核验。Y 暂停后连缓存目标引出的 CDN 请求也停止（wiring/startup-identity.js:175）。

[选择] startup-discovery.js:377–383 每位画师每次处理各建一个作者查询表。input-resolve.js:208–218 只在查作者时传精确名，wiring/startup-identity.js:84–111 按来源与名字复用成功记录，各作品仍独立构造证据。原有作品键、来源查询缓存已跨两段复用，缺口是作者和反搜。wiring/startup-identity.js:20–30 在一次发现调用内按已核内容键复用成功 IQDB 结果，包括成功空集，失败不缓存。未采用跨启动持久化，避免旧事实长期遮住变化。仍可能重复核对短链和下载需要像素核实的原图，也仍会等待单个慢画师。

### 受控耗时对照

Node 24.21.0 对本轮基线 HEAD 20f5471 与工作树的 yandeBacklinks 分别跑三件 P 样本。findYande 每件等待 100 ms 返回空作品集，searchYandeImages 等 200 ms，分别返回空集或一个独立目标，lookup 等 100 ms 返回相同内容键。两组各跑一次，记录 performance.now 差值及各站在途峰值。

| 反搜 | 基线 | 工作树 | Y / IQDB 峰值（前后相同） | 返回证据对（前后相同） |
| --- | ---: | ---: | --- | ---: |
| 全空 | 939 ms | 713 ms | 1 / 1 | 0 |
| 全命中 | 1263 ms | 837 ms | 1 / 1 | 3 |

以上为注入延迟的本地对照。没有生产复跑数据，不能据此承诺每半小时确认数量。

## 运行证据

- node --test tests/integration/identity/25-discovery-speed.test.mjs。先跑三例红态，作者请求 3/3、overlap=false，上传序列 61,62,63,61,62,63。另补空搜和 429 用例，修改前第二次 Y 请求没有重叠。改后 4 pass / 0 fail，作者请求 1/2、overlap=true，上传 61,62,63,62。第二次 Y 返回 429 后未发第三次外站请求。最终用适配器调用计数和事件循环让步判断重叠，避免依赖毫秒阈值。
- node --test --test-concurrency=1 "tests/unit/identity/*.test.mjs" "tests/integration/identity/*.test.mjs" "tests/unit/platform/*.test.mjs" → 134 tests / 134 pass / 0 fail / 0 skipped，48262.3184 ms。含真实启动夹具、限流、Retry-After、独立回链、冲突、像素比对与生命周期。范围为定向回归。
- 改动前后均运行 AGENTS.md §6 五条入口，PASS_PACKAGE_CHECKS_ONLY（102 文件）、PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2153。
- node tools/export-contract.mjs --seqs 25 --out 临时快照 → modules=524 seq=379/1 missing=0 state=33，命中新测试，变更模块无模块级状态持有者。临时文件已删除。git diff --check -- src tests 无输出。
- Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000 按钩子代码后缀统计 CODE_COUNT=0。未过滤时含 2 JSON、101 PNG。cross-source-evidence.js 5657 B、input-resolve.js 15068 B、startup-discovery.js 19709 B、startup-identity.js 9073 B、25-discovery-speed.test.mjs 4317 B。

## 第 2–5 项自查

2. 调度、身份解析、网络装配各守原职责。无新增 import、继承或模块级可变状态，缓存随调用释放。
3. 共用既有作者解析、图像核对与事务仲裁，没有第二套绑定逻辑。
4. 作者名参数与两处缓存均有实际调用方。无新增公开入口，失败仍按原分类处理。
5. 取样阈值、出口、退避和证据规则保持单一来源。仅调整独立请求的等待顺序与复用范围。未提交 Git。
