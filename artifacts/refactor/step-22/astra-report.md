# Step 22 · Rust HTTP 入口和前台读路径

2026-12-26，Astra High，基线 `2deda98`。Step 21 已由 Group 通过 L2 并提交。

**桥接代码、单任务编译和 L0 完成。新增契约 5/5，关联测试 69/69，HTTP 差分 27/27。** 暂停 L1。待 Group 全量 L2，未跑 L3，未整体验收、未发布、未提交。工作区保留用户原有修改和未跟踪文件。

**交付边界**　本轮采用目标允许的进程内桥接。Axum/Tokio 持有唯一对外 TCP 监听和前台请求生命周期。rusqlite 承担面板、瀑布流和详情快照查询。Node 24 进程仍负责启动、领域路由、事件发布、写连接及微批事务。业务调度仍有 JS 参与。没有交付脱离 Node 的独立 Rust 可执行文件。实测未证明静态内存下降，也未穷尽全部 HTTP/SSE 输入。

## 影响范围和权威实现

[21 个代码、测试、构建路径及最终字节数](scope-final.txt)。按原始规则台账、当前维护台账、有效矩阵及本轮指示核对影响范围。重点涉及 seq 109/994/1105 退出，128/521/697 偏好，640/649 选择与重启，637/681/683/685 相似读面，773/774 恢复与启动，780 WAL 快照，822 回环限制，GM-303/304 进页和恢复。保留来源优先级、标签序和禁 K 裁决。未调整任何来源、适配器、账号、名称、标签、去重判定或图片算法。未对 2313 条作全量验收。

| 边界 | 实现、直接消费方与负例 |
| --- | --- |
| 监听与桥接 | `main.js` 等桌面构建通知后装载 N-API 模块，正常态及损坏恢复态使用同一监听入口。Rust 仅绑定 127.0.0.1，端口来自既有配置，端口 0 回报实际值。Node HTTP 仅监听随机命名的 Windows 管道。Axum 用 Hyper 单请求管道流转发，保留方法、路径、查询、头、状态和流式字节。连接驱动随响应丢弃而取消，断开的 SSE 不必等下一次业务事件。管道连接或上游协议失败时可能返回 502。 |
| HTTP/SSE 与退出 | 继续由 `http.js`、`http/routes.js`、快速壳和恢复路由定义 HTTP 业务行为。事件载荷仍由 `artist-panel/stream.js` 生成。保留退出重入 409、排空超时 503、失败后继续服务。成功时停接、写响应，再等待 Rust 发送完成。为防滞留静态连接阻止退出，原生收尾上限 2 秒，与业务排空 3 秒分别计算。 |
| 前台优先 | 前台分类由 Rust `foreground.rs` 独占，涵盖画师面板、勾选、瀑布流、封面、预览和相似请求，排除常驻 SSE。生命周期覆盖管道等待及响应体，退出或取消都释放。JS 维护队列读取 busy，沿用 16 ms 绘制余量、8 ms 复查和单次 64 ms 让行预算。已进入的同步操作仍不可抢占。 |
| 数据路径 | `db.js` 的 openReader 通过 `backend/index.js` 使用只读 rusqlite 连接、128 条预编译缓存和现有 mmap/cache 设置。保留 BEGIN/ROLLBACK 快照、面板独立 worker、瀑布流独立 worker、详情懒连接。视图 worker 立即并行加载模块，在第一条消息才打开只读连接，确保身份域建表已结束。Step 18–20 的 2-bit mmap、WAL 块及稀疏命中继续共用现有实现。JS 调用 iterate 时当前适配器会物化该次查询的行集，大结果仍需观察峰值。 |
| 微批 | 不增设第二写者。偏好 PUT/PATCH、历史去重游标、资料刷新成功与失败记录及旧代回收接入原 enqueueWrite。保留 FIFO、事务内保存点、分片及忙等上限，成功提交后才执行偏好副作用。未把全部历史同步写调用改成异步。 |

## 编译及复现

[最终编译与无编译器复用](build-final.txt) · [原生编译](build.txt) · [版本、加载、格式和语法](verify.txt)。Windows x64，Node 24.21.0，Rust/Cargo 1.100.1 GNU，Axum 0.8.9，Tokio 1.55.0，rusqlite 0.37.0 bundled，napi 2.16.17。依赖固定于 Cargo.lock。

- 用户报告并行构建分配 34,078,720 B 失败。后续设 `CARGO_BUILD_JOBS=1`，构建脚本固定 `--jobs 1`，release 禁用 LTO。本机另设 Rust 优化级别 1 和 CFLAGS=-O1。GNU 默认链接后出现 DLL 初始化错误。隔离探针分别验证 rusqlite、Tokio 和 N-API，改用 Rust 随附 LLD 后真实模块加载通过。候选模块经独立 Node 进程加载才替换输出。未在失败时切回 Node TCP 入口。
- `npm run build:backend` 单独构建。普通 `npm run build` 先按平台、架构、构建脚本、Rust 源码、清单、锁文件及二进制内容校验复用，再启动 Vite。仅验证了后端构建和无 rustc PATH 时的命中复用，未执行整套 Vite 构建。工具链更换时应显式运行 build:backend。
- 隔离样本使用 `tmp/step22-astra/target/release/r275_backend.node`，所有定向测试使用独立临时数据目录和动态回环端口。另生成默认构建物 `dist/backend/r275_backend.node` 和校验记录，默认产物与测试产物 SHA-256 均为 `90C2E496D33DF54530DB2CEF01FDA346144468474D911808D8572861EE3AFF58`，4,419,584 B。二进制在忽略的构建目录，不进入源码清单。未启动或重启生产服务，未操作生产数据库。
- 本机没有全局 cargo。临时工具链取自 Rust 官方发行包并按清单核对，SQLite C 编译使用 ziglang 0.14.1。以下命令供 **Group 在同机独立 runner 根目录**复现。默认模块进入该 runner 的 dist，不指向生产目录。若在其他机器上构建，需要独立的 Windows x64 Rust/C 工具链。本轮只实测 GNU。

```powershell
$s = 'D:\program files\tools\codeg-YDP\tmp\step22-astra'
$env:PATH = "$s\bin;$s\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;$env:PATH"
$env:CARGO_HOME = "$s\cache"
$env:CARGO_TARGET_DIR = Join-Path (Get-Location) 'tmp\step22-group-target'
$env:CC = "$s\zigcc.cmd"
$env:AR = "$s\zigar.cmd"
$env:CARGO_ENCODED_RUSTFLAGS = "-Cdlltool=$s/llvm-dlltool.cmd"
$env:CARGO_BUILD_JOBS = '1'
$env:CARGO_PROFILE_RELEASE_LTO = 'off'
$env:CARGO_PROFILE_RELEASE_OPT_LEVEL = '1'
$env:CFLAGS = '-O1'
npm.cmd run build:backend
node --test tests/integration/server/step22-rust-backend.test.mjs
```

## 红绿与回归

1. [旧版首轮红测](red.txt) 3/4。外部 BEGIN IMMEDIATE 后提交偏好 PUT，面板和瀑布流未在释放锁前的 2.5 秒内全部返回。[第一次整改](green-r1.txt)仍失败。隔离追踪发现启动去重 savePhase 和资料刷新错误落库也会同步等锁。统一走微批后[第二轮](green-r2.txt) 4/4。验证锁内看到原值、解锁后写入成功且读回新值。
2. [旧版空库对照](bench-r1.txt)与[新增首请求红测](red-cold.txt)均发现只读库写入错误 500。延后仓储装配但提前打开连接[仍失败](green-cold.txt)。延后整个 worker [通过](cold-r2.txt)，但[重启首个瀑布流中位数](bench-r2.txt)从 496 ms 上升到 695 ms。最终并行加载、延迟开连接，[首请求复测](cold-r3.txt)通过。
3. [最终新增契约](green-final.txt) 5/5，无跳过。只用通用进程夹具、公开 HTTP/SSE 和临时 SQLite 真实输入输出。包含正常与恢复态、首次请求、HEAD 与 Content-Length、CSP、编码路径、错误 JSON、旧值可见、SSE 首帧与断开重连、勾选事件及重启持久化。
4. [关联测试清单](related-files.txt) 15 个文件，`node --test --test-concurrency=1 --test-reporter=tap` [69/69](related.txt)，无失败、取消或跳过。覆盖 gzip、并发快照、160 卡片与详情、微批回滚、历史回补、mmap 重开、资料刷新、退出超时与重入、桌面 quick_check 期间封面和翻页、损坏后同端口下线业务。早期子集 [59/59](related-r1.txt) 不重复计数。
5. [差分](compare.txt) 使用 2deda98 导出的 src/server、src/shared 和 package.json，补入工作树中 Step 21 的 raster.js 与 raster.node，使用同一份静态文件副本。两端隔离启动，27 组逐字节比响应体，同时核对状态码及 Content-Length、Content-Type、CSP、Cache-Control、Content-Encoding、Vary、Connection、Transfer-Encoding。全部一致，含 388749 B 标签响应和旧版畸形转义 500。SSE 单独按事件和流行为验，不宣称任意报文、异常传输或所有路由完全等价。
6. [最终 L0](l0-final/validation.json) 2120 ms PASS，21 路径，工作树及暂存区 diff 检查通过，verify-readers 为 2672 键，门禁自动计入 14 个代码文件。另人工脚本逐项核对 21 个文件，最大 main.js 17226 B。无新增 extends，状态归属已在模块内标注。复跑时按 scope-final.txt 每行首列逐个传入 `node tools/validate.mjs l0 --path ... --evidence <新目录>`。

## 性能和未验收项

[原始六次采样](bench.txt)。旧、新、新、旧、旧、新，各自新建空库，先初始化面板、正常退出，再以 --desktop 重启新进程。计时从夹具 restart 调用至地址公告和 HTTP 首次瀑布流返回。首屏工作集在首次响应后用 Get-Process 采样，完整工作集在面板、通知均返回并等待 1.2 秒后采样。每次串行 25 个空面板请求。下表取每版本三个样本的中位数。无浏览器渲染时间，未清除系统文件缓存。

| 指标 | 2deda98 | Step 22 |
| --- | ---: | ---: |
| 宣告地址 ms | 220.54 | 211.20 |
| 首个瀑布流响应 ms | 516.78 | 506.59 |
| 首屏工作集 MiB | 122.74 | 124.38 |
| 完整装配工作集 MiB | 172.24 | 174.34 |
| 面板 p50 / p95 ms | 1.14 / 2.12 | 1.55 / 2.38 |

**WARNING**　首屏中位数略降，样本有波动。完整工作集增加 2.10 MiB，空面板 p95 增加 0.26 ms。单请求管道、中间对象、Node 运行时和多个 worker 仍有成本，不能宣称极低内存或真实图库全面加速。后台同步事务、持久外锁、超大读集、慢客户端与传输异常仍需压力验证。

**交接**　Group 同步最终清单，确认 Step 21 遗留未跟踪的图像源文件和模块在独立 runner 中齐全。执行全量 L2，保留原全核计时 WARNING。重点复核旧库、重扫叠加勾选、缓存封面、详情首图与相似检索尾延迟、SSE 高频断连、管道饱和及空闲工作集。未做 L1、L2、L3、真实桌面验收或发布。
