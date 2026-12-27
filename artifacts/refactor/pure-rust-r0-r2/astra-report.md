# Astra High · 纯 Rust 桌面 R0–R2 原型实测

2026-12-26，Windows x64，main@33a3d60。[本轮边界](plan.md) · [17 路径同步清单](scope.txt) · [输入 SHA-256](inputs.txt) · [逐站结论](login.md)

**原型可运行，定向测试 10/10，L0 通过。R0–R2 未达到路线图退出条件。** 冷启动和内存明显超预算，短时可见滚动超过 120 帧/秒但尾延迟超标。17 组离线授权均触发真实独立窗口销毁，实站授权成功 0/18。保持现有产品与启动入口不变。L1 暂停，待 Group 独立 L2，未整体验收、未发布、未提交。

## 首要结果

| 同一最终构建的观测 | 结果 | 判断 |
|---|---|---|
| 进程创建前至三处封面像素可见 | 10 个独立新进程 P50 531.831 ms，P95/P99/最大 578.351 ms，10/10 ≥200 ms | 未达标。未清 OS、驱动缓存，不能签收重启冷机 |
| 长采首启 | 首次发起该构建的长采，外部 1695.918 ms，进程内 GPU 回读 536.428 ms | 单列慢样本，不从评估中剔除。首个外部内存样本到 1181 ms 才取得，未定位进程外延迟 |
| 静止总工作集 / Private Bytes | 滚前中位 126.680 / 193.305 MiB，P95 和最大 126.695 / 193.332。回闲中位、P95、最大 127.129 / 193.602 | 两项均超过 80 MiB。全程工作集峰值 136.723 MiB |
| 60 s 匀速往返 | 8,619 次更新，143.649 次/s。间隔 P50/P95/P99 6.981 / 9.655 / 10.510 ms，最大 14.869 ms | 生产端统计，P99 超过 8.33 ms |
| 外采窗口帧序号 | 5 s 内观测到 715 个变化样本，首尾间 143.187 次/s。间隔 P50/P95/P99 7.011 / 8.863 / 9.642 ms，最大 14.703 ms | 短采平均超过 120，P99 超标。两种测量均未观测到 >16.67 ms 长帧 |
| 单进程 | 独立 .lnk 直达原型 PID 178492，退出 0。抽样 78 个模块含 D3D12、DXGI，未见 Node、WebView2、Chrome、Python 模块 | 外部测量器与 cargo 为测试工具。未用 ETW 证明全生命周期零瞬时子进程 |
| 登录 | 提交到确认原 HWND 无效的 P50 12.488 ms，P95/最大 14.426 ms，17/17 可跨进程解密复核 | 仅模拟身份、权限与授权载荷。真实站点无成功交付，S 无账号适配器 |

原始证据见[新进程 10 次](flashes.txt)、[启动与窗口分位数](launch-and-close-ms.json)、[优化前](bench-r1.txt)、[最终长采](bench-r2.txt)、[性能汇总](bench-summary.json)、[快捷方式](shortcut.csv)与[模块清单](modules.txt)。分位数采用最近秩，FPS 按相邻间隔数除以首尾时间差计算。十次进程启动与长采分开报告。

## R0　可追溯基线

- 依据[有效矩阵](../../acceptance/effective-acceptance.csv)、[来源表](../../acceptance/source-coverage.csv)、ledger 原件和台账，核对 1,120 原始 seq、1,187 唯一来源、2,313 唯一有效 ID 与映射并集相等。[统计与缺失文件](baseline.json)及[27 项影响索引](impact.csv)保留原文，不能升级为逐条验收。新增性能和关窗要求单列在本报告，未改共享矩阵。浏览器恢复、后台常驻、S12、Pixiv 旧体验及门禁替代仍保留。
- 在 D:/tmp/r275-native/astra-r02-1226/baseline 固化选定 src、tools、tests、ledger、矩阵与配置共 2,337 项，[散列](baseline-hashes.csv)全部回读一致。其中 7 项不在 HEAD，包含 Step 21 栅格依赖和 Step 24 桌面工具。纯净 HEAD 缺现有构建输入，未将旧版视为独立可构建，未启动旧服务。本轮原型在 replay 副本只同步清单及现有 65 份迁移 SQL，使用独占 target 和已缓存依赖。
- [历史 Node 逐例索引](legacy-node.csv)来自 Step 24 原始全量日志，4,302 通过、10 失败、1 跳过，全部保留。当前 Playwright 仅做 --list，得到 [98 文件、376 用例](legacy-e2e-list.txt)。[101 个接口路径字面量](routes.txt)不覆盖动态拼接和完整方法语义。没有退役旧测试、重跑全量或完成逐项替代签收。
- 现有 065 SQLite 只读快照、WebP 合成缓存和独立模拟凭证库各自隔离。未接生产库、原启动器、.data、共享 dist 或 3001。工作树原有 B10 六张图片及其他未跟踪项未动。撤回本实验只需停止使用隔离入口，无生产数据迁移。

## R1–R2　实现与实测口径

[原型](../../../native/)基于 eframe/egui 0.31.1、winit 0.30.13、wgpu 24.0.5 强制 DX12。Rust 1.100.1 GNU，release，SQLite 使用 rusqlite 0.37 bundled，含 SQLite C 和 Windows 系统 FFI。设备为 Ryzen 7 4800H，系统报告 7 核，约 31.9 GiB 可见内存，Windows 10 19045，RTX 2060 驱动 32.0.15.8097。系统报告物理输出 1920×1080 143 Hz，另有虚拟 144 Hz，实际交换图像 1438×893。最终 EXE SHA-256 为 B5D0A59028958B3ADC106F5EB6983A72FAF0D56C8CBFF073293CF97FA8379B1E。

- 隔离逻辑数据为一个画师、160 张已发布的单图 Y 作品和一个候选反例。seed 执行迁移 SQL 到 065，未复刻旧版完整业务初始化。读取最近完成轮次相似簇，按该夹具的时间顺序与稳定编号整簇切分每页 40 件。支持勾选、滚轮、翻页、详情、相似跳转与返回。详情复用封面，未接原图。测试专用目录以编号关联 WebP，非生产缓存布局。
- 建窗并行读取目录。无头和原生窗口共用 egui 绘制入口。解码线程按世代丢弃旧页，像素队列容量 6，最多每帧上传 11 张该规格纹理。按不可变快照单一尺寸和色彩档以 ID 缓存，当前页固定，其他按最近使用回收，10 MiB 上限。只画可见卡片，当前页仍预解码 40 张。首屏可见 24 张，整页 RGBA 5,898,240 B，滚动共上传 40 张。空闲按需唤醒。
- 初版默认内存策略、无垂直同步，30 s 得 1266.246 次更新/s，滚前工作集 250.719 MiB，私有提交 556.047 MiB。改为 MemoryUsage 与 FIFO 同步，滚前两项分别降约 49.5% 和 65.2%。两个变量一起变更，不能单独归因。首次启动阶段设备就绪 P50 406.732 ms，已单独超预算，整页布局 P50 505.630 ms，GPU 回读 P50 531.779 ms。计时起点不同，不能相加。GPU 回读校验实际蓝色封面像素，外部采样仅在被测窗口拥有三个目标点时读屏。未断言首次可交互的最晚时刻。
- 最终 bench 为 75 s 静置、60 s 上下往返、75 s 回闲，1 Hz 共 211 个内存样本。取外部第 62–75、197–210 秒各 14 个样本。非 5 分钟签收。Windows [拒绝 ETW](presentmon.txt)，提升执行权限后仍拒绝，未更改系统权限。以可见帧序号单像素差分补测，可能漏帧或扰动，不能给出 ETW 掉帧结论。未测重启冷机 100 次、全量 3×60 s 各场景、真实图库、各显存项、UIA/IME、多 DPI 和全负载尾延迟。
- 压力测试在独立文件上读 WebP 和写 WAL。29 个连续无头视图，空闲 464.9851 ms，压力下 446.691 ms，后台完成 594 块。单次小样只证明双方前进。未判定 20% 退化线。未完成 D3D11/其他 GUI 对照，JXL、AVIF、ICC、有损编码及指纹差分仍待验证。

## 登录与安全边界

逐站入口、响应码和缺口见[登录表](login.md)。[真实窗口演练](windows.txt)和[重启解密](restore.txt)仅在明确标识为模拟的 accounts 或 auth-sweep 入口运行。真实网络只读取匿名入口 HTTP 状态。未读取日常浏览器数据，未捕获密码，未绕过 MFA，未使用真实账号。专用窗口为本程序的测试窗口。没有证明第三方页面可在单进程内渲染、回传、销毁或自动更新真实账号行。普通网页、HTTP 200 和模拟通过均不构成实站登录。各站实际分支冻结。

## 定向红绿与 L0

[空入口 0/4](red-complete.txt)验证了缺少命令和行为时会失败。[最终 10/10](green.txt)含授权 3、桌面与压力 6、门禁 1。红态为首批四项，后加六项没有独立修前红态。异常覆盖跨站、错号、端口隔离、重放、重复、取消、过期、匿名权限、断网、写失败、错类型、跨页簇及反向翻页。无头使用真实 egui 按键与纹理网格，未做离屏逐像素金图对照。PowerShell 将 Cargo 的 stderr 进度标为 NativeCommandError，实际最终 cargo 退出 0，无跳过。

[现行 L0](l0/validation.json) 17 路径 270 ms 通过。自带体积检查 checked=0，另跑 [Rust L0](native-l0.txt) 检查范围、大小、状态登记和禁用边界，[冻结原件和需求包](frozen.json)相符。代码最大 gallery.rs 10,289 B。Cargo.lock 79,269 B 是依赖元数据。Rust 补检是本包的词法检查，不等同全库结构审计。cargo fmt --check 和 Git diff 检查通过。

## Group 复核入口

按 [scope.txt](scope.txt) 的相对路径和字节数同步至独立副本，保留仓库 src/server/db/migrations。使用 [Step 24 工具链说明](../step-24/astra-report.md) 中的 GNU Rust、LLD、Zig CC 环境。另设独占 CARGO_TARGET_DIR、TEMP、TMP，锁定 Cargo.lock。本机使用四个编译任务。以下命令在副本仓库根运行，最后一组在全新样本目录运行。

```powershell
cargo fmt --manifest-path native/Cargo.toml -- --check
cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe
cargo test --release --locked --manifest-path native/Cargo.toml --test authorization --test desktop --test gate -- --nocapture
$bin = Join-Path $env:CARGO_TARGET_DIR release
& "$bin/native-l0.exe" artifacts/refactor/pure-rust-r0-r2/scope.txt
$m = (Resolve-Path src/server/db/migrations).Path
$case = New-Item -ItemType Directory (Join-Path $env:TEMP ([guid]::NewGuid()))
Push-Location $case.FullName
& "$bin/r275-lab.exe" seed $m
& "$bin/r275-lab.exe" headless open back next previous toggle toggle
& "$bin/r275-lab.exe" auth-sweep
& "$bin/r275-lab.exe" restore
& "$bin/examples/observe.exe" flash
& "$bin/examples/observe.exe" bench
Pop-Location
```

同目录 browse 和 accounts 分别打开交互图库与离线授权实验。long 为每段静止 360 秒的复测入口。无测试账号时保持实站阻塞。Group 仍需按指令独立运行全量 L2 并额外调用上述 Rust 入口，旧门禁不会自动发现这些测试。后续优先分离建窗、设备初始化和驱动驻留成本，核实官方授权交付与受管窗口边界，再决定是否推进全面移植。
