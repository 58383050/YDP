# B03 极限性能优化 Step 3 r3 · Rust 原生相似度与前台调度

## 结论

修复了 Group r2 全仓 Node 唯一失败。现有 80 入口、P25 和 diagnostics 全通过。Windows x64 生产比较器已使用 Rust Node-API 扩展。隔离启动探针、缓存详情阻塞复现和真实封面配对对照均有改善。**未验收、未发布**。512 图计算的峰值 RSS 中位数上升，冷启动仍有接近一秒的事件循环停顿。网络未命中长尾尚无同口径复测。

依据为同目录的 `report-group-perf-step4-l2-l3-r2.md` 与 `perf-step4-r2-gates/performance/`。下列对照以 r2 快照作为起点。保留 Step 2、Step 4 及 r2 的历史证据。

## 定位与改动

- **80、773 恢复入口**。原来在 recovery 分支把 JXL 结果改成 null，随后无条件读取 available。直接使用并行探测结果，先短路数据库恢复。正常库缺解码器仍拒绝就绪。监听前装配失败时显式启动幂等核验，避免等待一个未启动的 Promise。
- **594、601、602 回链索引**。首轮隔离 SQL 计数看到监听前执行 143,967 次 Pixiv 临时索引写入。改为先建立空的连接级临时表。桌面快速启动先监听，库核验成功后按每批 256 个来源预热，批间让出事件循环。已有访问按需扫描到第一个可信匹配。游标与索引同库回滚，沿用 pixivBacklinkOf 裁决，未改业务表和迁移。后台任务在索引预热后放行。
- **614、638、649 发布与瀑布流**。一次探针中 10 次唤醒共执行 38,510 次按轮查画师，SQL 累计约 4.96 秒。暂停期不做补发枚举，恢复后一次联表按轮和画师去重排序，仍由 artistScanComplete 判定资格。按连接复用元数据及 pid、yid 两条归属热点查询语句，不缓存查询结果。
- **95、104、1088 详情**。Group r2 两份 s4-summary.json 中各有 12、10 项停在 waiting_current。原先两个准入名额耗尽后，连缓存检查也要排队。现在队列饱和时先经 get 的 cachedOnly 参数读取缓存，保留作用域、作品、页、版本、TTL 和 LRU 检查。未命中仍按原优先级走网络，已开始的请求不被中断。
- **746、747 封面**。r2 低缓存样本中 922 有 920 张卡，首 40 项为零命中。视口外任务原可无限建立在途请求。默认每站限制提前准备的后台任务及重试为 24，取 8 个候选端口乘每口 3 个图片槽。实际准入仍受站点授权、速率和冷却约束。前台和即将可见项不受该提前准备窗口限制。取消同一调度项完成时的重复唤醒。封面和详情响应直接发送现有字节数组，避免整图再复制。
- **681、683 原生比较**。Rust 对固定长度的灰度、梯度、RGB 和 pHash 数据计算整数点积、相邻梯度差、颜色绝对差和汉明距离。每图保留一份紧凑指纹、均值和方差。每次原生调用只处理一对，不持有 JS 指针，不创建线程和子进程。JS 继续负责 sharp 解码、阈值裁决及原有批间让行。摘要缓存按长度和中部四字节定位后逐字节确认，命中刷新 LRU。每项最多 512 KiB，最多 1,024 项和 24 MiB。旧版仅按长度保留 16 项。512 图样本共 21,346,234 字节，只有 469 种长度。

## 测量与限制

证据在 `perf-step3-r3-evidence/`。对照代码为 `D:/tmp/r275-step4-r2-snapshot-20261221-154500` 和 r3 工作树。表中启动、详情对照采于 L1 接口整改前，文后另列最终工作树复验。每侧 3 轮，顺序 r2、r3、r3、r2、r2、r3。下表使用各自中位数，保留全部样本。L1 也在本机运行，有并行负载。没有据此推算桌面 p95。

| 指标 | r2 | r3 |
| --- | ---: | ---: |
| Node 启动到监听 ms | 4,286.04 | 1,149.57 |
| 启动到 health 正常 ms | 9,657.65 | 1,212.11 |
| 首个 waterfall 请求 ms | 1,100.65 | 795.82 |
| 随后切换画师 922 请求 ms | 963.40 | 765.85 |
| 主线程 10 ms 定时器最大超期 ms | 5,204.30 | 932.18 |
| 上述窗口进程峰值 RSS KiB | 334,040 | 275,544 |
| 512 图全部配对耗时 ms | 17,915.23 | 8,289.25 |
| 配对进程 CPU 时间 ms | 25,906 | 10,031 |
| 配对进程峰值 RSS KiB | 196,608 | 205,532 |
| 配对结束减起始 RSS MiB | 78.64 | 116.62 |

1. 启动使用 Step 2 pristine DB/WAL/SHM 逐轮重拷到独立临时目录，改副本图库和备份路径，独立回环端口 42875，关闭外部访问和 Python，运行 main.js --desktop。两次请求每轮都返回 40 张卡片。测到第二次请求后约 60 ms，包含的后台工作量不同。探针没有启动真实快捷方式或浏览器，未覆盖长时稳态。见 `launch.cjs`、`measure.cjs`、`startup.ndjson`。
2. 配对使用 Group r2 资产中按 workId 和页排序的前 512 份画师 922 sample 封面。测试 metricsOfPair 和 comparePair，排除读取文件与落库。130,816 对共 224 次命中。每对的方差下限、四项 direct 度量和结论串行化后，六轮及最终重建版的 SHA-256 均为 `3226CB0BEF4EDFCFF90FD3CA9E660637956AD3986EC876DEBB3020870B76C41E`。见 `bench.mjs`、`s6.ndjson`、`s6-rebuild.json` 和 `median.json`。
3. 计算端的时间改善同时来自 Rust、紧凑指纹和摘要复用。额外控制组使用同一 24 MiB 摘要缓存，只切换旧 JS 比较器和 Rust 紧凑指纹比较器，各 3 轮。中位耗时 9,102.45 → 8,313.88 ms（降 8.7%），进程 CPU 时间 11,266 → 10,297 ms（降 8.6%），峰值 RSS 225,624 → 207,932 KiB（降 17.3 MiB）。六轮摘要与命中数全部一致，见 `s6-control.json`。这组数据表明整体耗时下降 53.7% 中，主要收益来自减少重复摘要计算。尝试 8 和 16 MiB 窗口时分别约 15,612 和 11,996 ms，峰值 RSS 没有同步下降。选择 24 MiB 的代价是三轮峰值中位数增加约 8.7 MiB。进程 CPU 时间包含原生线程，不能解释为系统 CPU 百分比。
4. `queue.mjs` 在两个准入名额被占 2 秒时，每 50 ms 打开一张已缓存 1 MiB 详情。16 次中 50 ms 内完成数为 0 → 16，p50 为 1,532.16 → 0.10 ms。见 `queue.ndjson`。封面负例修复前一次启动全部 96 项，修复后 24 项在途、72 项排队，新可见项先执行，全部 96 项仅执行一次。这两个验证均不含真实外网耗时。

5. 两处 L1 接口整改后，再跑单轮隔离复验。监听 1,053.59 ms，health 1,108.47 ms，两个瀑布流请求分别 1,289.35 和 864.01 ms，各 40 张卡，峰值 RSS 259,556 KiB，定时器最大超期 1,276.56 ms。详情 16/16 在 50 ms 内完成，p50 0.091 ms，p95 0.179 ms。见 `startup-final.json`、`queue-final.json`。单轮首个瀑布流请求慢于 r2 三轮中位数，启动收益不能直接推及每次请求。独立 SQL 探针显示构建冻结视图时仍逐件读取 7,486 个作品的来源和元数据，按 3,851 轮取已发布行，仍有同步阻塞。
6. 复现实验请在隔离临时目录放置探针脚本、数据副本和临时输出。启动时先按本节第 1 项改写副本路径。配对脚本需在目标源码根目录运行，原始封面来自本机 Group 隔离资产。控制组 JS 取 r2 comparator.js，复用 r3 content-cache.js。NDJSON 原始输出使用 PowerShell UTF-16LE。未将数据库、图片、凭据或配对结果二进制写入仓库。

## 构建与变更清单

Windows x64，Node v24.21.0，临时工具链 rustc 1.100.1。运行 `node tools/build-similarity-native.mjs` 可从源码重建，使用 rustc 自带 LLD，无第三方 Rust crate。初次重建发现 PE 调试标识有 8 字节差异，最终构建关闭 PDB 调试目录，独立目录重建结果逐字节一致。随源码提供 3,584 字节的 pair.node，SHA-256 见 `verification-final.json`。当前只交付 Windows x64 的 node.exe 目标，其他系统和架构未适配。

- 启动与数据库访问改动在 `src/server/main.js`、`platform/works/{admission,backlink-index,metadata}.js`、`attribution/repository.js`、`crawl/{publishing,repository,task-drain}.js`。后续产品路径均相对 `src/server/`。
- 交互改动在 `http/routes.js`、`preview/{cache,detail-queue,routes}.js` 和 `cover/{generator,routes}.js`。
- 图像与原生模块改动在 `image/content-cache.js`、`similarity/comparator.js`、`similarity/native/{pair.rs,pair.node}` 和仓库根目录下的 `tools/build-similarity-native.mjs`。
- 测试为 `tests/unit/perf/r3-native.test.mjs` 和 `tests/unit/cover/747-site-queues.test.mjs`。既有 JXL、P25、diagnostics 用例及其阈值未修改。

## 验证

首轮定向命令为 `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs tests/integration/b03/perf-step25-red.test.js tests/unit/perf/diagnostics.test.mjs tests/unit/perf/r3-native.test.mjs tests/unit/cover/747-site-queues.test.mjs`，21/21 通过。分别为 3、8、2、5、3。见 `perf-step3-r3-evidence/target-native.log`。

首次主 L1 为 1,603 项，1,600 通过、2 失败、1 跳过。保留 `perf-step3-r3-l1/validation.json`。其中 703 校验发现预览缓存多暴露了 readCached，归属域第 3 项校验发现跨域导入 db/statements。缓存取值现在由 get 统一实现，保持 get、prefetch、clear 三个公开键。归属仓储在域内预编译两条热点语句。没有放宽接口及依赖测试。以上定向集合再加 `tests/integration/preview/preview-cache.test.js`、`tests/unit/attribution/dependency-direction.test.js`，最终 **39/39 PASS**，见 `perf-step3-r3-evidence/target-final.log`。

L1 通过 `node tools/validate.mjs l1 --path … --evidence …` 在隔离副本中运行。路径列表、映射测试及构建结果见下列子目录的 `validation.json`。各组存在重叠，不累计用例数。

| 证据子目录 | 测试文件 | 通过 / 总计 | 失败 | 跳过 | Node 用时 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| perf-step3-r3-l1-fixed-a | 292 | 1,166 / 1,167 | 0 | 1 | 421,079 |
| perf-step3-r3-l1-fixed-b | 165 | 510 / 510 | 0 | 0 | 351,400 |
| perf-step3-r3-l1-cover（先期补充） | 33 | 146 / 146 | 0 | 0 | 240,541 |
| perf-step3-r3-l1-native（先期补充） | 72 | 222 / 222 | 0 | 0 | 62,255 |

最终两组 fixed-a、fixed-b 去重覆盖 449 个测试文件，包含首轮全部 444 个及两组补充测试。核对见 `perf-step3-r3-evidence/l1-coverage.json`。唯一跳过为 504 真实 X Cookie 用例。**WARNING** 四组均超 60 秒目标，均等待实际退出后取结果。两组最终隔离构建通过。

**L0 PASS**。共检查 2,058 个代码文件，0 超限。运行 `node tools/validate.mjs l0`，扫描 src、tests、tools、两份根配置及本轮脚本，显式列出本轮路径以触发 B03 表、读者、平台与 JXL 检查。证据为 `perf-step3-r3-l0-final/validation.json`。本轮代码单文件最大 19,639 字节。未改生产库，DB、WAL、SHM 的 SHA-256 与 Group r2 末次记录一致，见 `perf-step3-r3-evidence/source-integrity-final.json`。未启动或重启生产服务，未暂存、提交或推送。

## 待复验

本轮未重跑完整 L2/L3、正式浏览器全量门禁、真实桌面长时四轮或真实外网 S2/S3/S4/S7。当前结果不能覆盖 Group r2 的 L2/L3 失败状态。后续需复测低缓存 10 张封面的 30 秒长尾、快速切换未命中详情、后台满载和 Python 进程数。同步构建冻结视图及较大的摘要缓存仍是主线程延迟与内存风险，需继续观察并分别定位。
