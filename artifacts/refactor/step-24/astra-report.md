# Step 24 · Tauri v2 桌面薄壳与 1098 竞态

2026-12-26 · Astra High · 基线 `a5e706b` · B03 / B05 / B11，关联 B02 / B04

**代码整改、隔离构建、定向红绿与 L0 完成。** 桌面契约 5/5，1098 最终连续十轮 70/70。L1 按指令暂停，Astra 未执行 L2/L3。Group 负责最终 L3。未整体验收、未发布、未提交。

## 交付方式与影响边界

- [同步清单与字节数](scope.txt)共 14 个路径。[影响矩阵摘录](impact.csv)按原始规则、当前台账、有效矩阵和本轮指令核对。重点为 seq 78、80、109、640、773、822–824、994、1105、1106 及 239、594、617、624、625。文件名中的 1098 对应 Pixiv 辅助登录，本次第 66 行实际失败的是 Danbooru 未管理画师重扫负例。未改登录、适配器、来源序、限速、抓取调度或图库业务逻辑。未对全部 2313 条义务作验收。
- [只读核对](verify.txt)确认现有 `启动瀑布流.lnk` 指向本仓库 `启动R275.bat`。未修改或双击生产快捷方式。隔离测试从相同 BAT 入口启动。装有桌面包时，BAT 校验现有资源指纹，失败时沿用原构建及失败拦截。校验通过后当前 Node 进程以 `--desktop` 装载原服务。普通、恢复分支均由 `main.js` 返回本次实际监听地址。保留原 IPC 宣告和 `--await-assets`。等完整首页 HTTP 200 后才把地址交给薄壳，直接加载根路径，沿用原瀑布流、恢复入口和前台优先调度。没有增加轮询、额外端口或第二份 Web 资源。
- 本次桌面打包采用**现有工程内的 Windows x64 便携组件**。执行 `npm.cmd run build:desktop` 会先构建后端和 Web，再将 Tauri 二进制及 GNU 所需的加载器放入 `dist/desktop/`。系统提供 WebView2 运行时。没有捆绑 Chromium、自动安装运行时、注册自启或建立托盘。配置中关闭独立安装器，薄壳必须和现有工程、Node 24+、依赖、JXL 解码器一起使用。直接启动 EXE 缺少服务传入的地址与生命周期管道。未装桌面包的源码环境保留 seq 824 的浏览器入口。测试构建位于 `tmp/step24-astra/final`，未将测试二进制放进工作树的默认 dist，未切换现有生产入口。
- `src/desktop/src/main.rs` 仅接收规范的 `http://127.0.0.1:<非零端口>/`。主窗口只允许同源导航，保留网页经新窗口打开 HTTP(S) 链接的能力。没有额外 Tauri 命令、文件接口或远程权限。导航限制不保证浏览器不会预先发出请求。网页仍由现有服务提供 CSP。
- S12 仍由前端确认及 `POST /api/exit` 排空逻辑负责。服务拥有薄壳唯一的 stdin 写端，退出时 EOF 释放窗口，无进程名扫描、无守护拉起。依据 seq 78/823，普通关窗和断开 SSE 不执行应用级退出。关窗后服务继续运行，控制台保留访问地址。窗口启动失败也会报告错误，已监听服务仍可从该地址访问。服务异常终止同样关闭管道，EOF 本身不作为 S12 成功证据。

## 1098 定位及修复

1. 基线副本仅添加请求方法、路径和绑定前时点诊断。[第 2 次](crawl-probe-2.txt)全站目录请求在断言后出现，[第 5 次](crawl-probe-5.txt)在断言前出现，复现 `1 !== 0`。请求为 `GET /artists.json?only=id,name,other_names,urls,url_string&search[is_deleted]=false&limit=200&page=1`。对应 `identity/profile-cache.js` 的启动资料索引分页。此时尚未提交画师账号绑定，不能归为 UID 41 的绑定补捞。原断言把共享夹具的所有流量归给了重扫。
2. 夹具单独响应全站目录 GET 分页，并且限定查询键和未删除条件。按名反查、单画师路径、作品请求、未知参数均保持可见。重扫必须返回 400 和 `artist_not_managed`，该画师在 `rescan_queue`、`crawl_task` 都没有行，夹具未收到任何其余请求。保留 21 件作品、两页游标、首次全量、显式重扫独立轮次和失效画师的失败事实断言。没有清空请求、延时避让或重试失败用例。另对测试副本在重扫前主动注入真实 HTTP 请求。[全站分页对照](crawl-control-directory.txt)通过，[加上名称查询的负控](crawl-control-lookup.txt)准确报出额外路径。
3. 初修六轮中上述负例全通过。[第 4 轮](1098-full-4.txt)另一个 seq 239 的 Pixiv 单可用出口场景未在原 200 次 × 25 ms 轮询内看到 `refresh_round_completed`。多个请求共用限速出口，现有记录不能证明哪一次等待耗尽了预算。仅此完成事件采用进程夹具同级 15 秒上限，按单调时钟计时，有证据立即返回。仍核对完成数、待定数、真实请求和端口状态。其余等待保留 5 秒上限。
4. [最终十轮明细](1098-results.csv)对应 `1098-final-1.txt` 至 `1098-final-10.txt`。每次单独运行整个文件，每轮 7/7，零失败、跳过或取消，耗时 38.60–42.17 秒。五轮有后台目录请求，五轮没有。前八轮在竞态修复副本，后两轮在包含桌面入口修改的副本。结果覆盖两种时序，无法保证未来任意资源压力下绝无超时。

## 桌面红绿与测量

- [初始红测](desktop-red.txt)缺少桌面组件。[首轮](native-r1.txt)发现 WebView2 在取消导航前可能已向另一端口发送请求。[第二轮](native-r2.txt)未得到 Navigation API 的拒绝回调。最终由两个回环页面分别通过脚本回报哪个文档在运行，并验证原页面可继续进行同源跳转。[去掉主窗口导航限制的隔离负控](control-red.txt)检出外来文档执行，原工作树未移除限制。[未优化版](native-r4.txt)五项通过。
- [优化构建](build-final.txt)及[优化版实测](native-final.txt)使用独立 WebView2 用户目录和动态回环端口。断流后正常浏览和明确退出、非法启动地址、跨源文档拦截与所有者 EOF、缺失解码器拒绝启动、快捷方式目标冷启动均通过。最后一项在读取任何测试端瀑布流接口前观察真实页面的 `desktop.listening → desktop.waterfall → desktop.frame`，再核对 40 项首页、可读缩略图、退出 200 且 `ok=true`、进程正常关闭及原端口不可达。

## 轻量化与进程实测

[未优化文件](unoptimized-files.txt) · [体积优化编译](size-build.txt) · [文件哈希、工作集及退出核对](sizes-and-exit.txt) · [未优化采样](desktop-sample-unoptimized.txt) · [优化后采样](desktop-sample.txt)

Tauri 仅启用 wry 和 custom-protocol，使用 `opt-level = "s"` 和符号剥离。EXE 从未优化的 52,477,440 B 降至 9,964,032 B，加载器 160,880 B，合计约 9.66 MiB。这里仅计算新增桌面组件。运行时仍需要 Node、原生后端和系统 WebView2。

用 160 件合成作品和两档预置封面，分别新建后复用 WebView2 资料目录，各启动一个新进程。计时从 BAT 入口到服务诊断事件，工作集在首帧后约 1.2 秒起采样。测试命令没有 Rust 或 MinGW 临时 PATH。

| 构建与资料目录 | 监听 ms | 瀑布流 ms | 首帧 ms | Node MiB | Tauri MiB | WebView2 各进程工作集之和 MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 未优化，首次 | 372 | 2032 | 2378 | 184.15 | 72.83 | 384.29 |
| 未优化，复用 | 464 | 1685 | 1767 | 184.34 | 72.56 | 385.12 |
| 优化后，首次 | 313 | 1814 | 2102 | 183.65 | 69.04 | 385.82 |
| 优化后，复用 | 386 | 1476 | 1562 | 178.30 | 68.95 | 392.76 |

每次 BAT 所属 cmd 下均观察到 1 个 Node、1 个 Tauri、6 个 WebView2 进程。四次均通过 HTTP 退出，返回码为 0，事后核对所记录的 PID 无残留。优化版另一次契约运行的首帧为 1890 ms。

**WARNING**　系统运行时自行管理渲染、GPU 等进程。工作集有共享页，简单求和无法表示私有内存。数据仅为单机小样本，未清除 Windows 文件缓存，未与旧版浏览器测量对比，不能据此宣称总内存显著下降或真实图库的启动延迟达标。

## 构建与 Group 交接

依赖由 Cargo.lock 固定，Tauri 2.13.1、tauri-build 2.8.1、Wry 0.58.2。Windows x64、Node 24.21.0、Rust 1.100.1 GNU。使用单任务编译。[初次 GNU 默认链接的 Tauri 构建脚本](gnu-initial-error.txt)出现 `0xc0000005`，改为随 Rust 分发的 LLD 后完成编译。原始构建记录仅保存在隔离目录，精简的末轮构建记录见上文。保留 Vuetify/Sass 弃用及 Vite 大分块告警。

以下为本机 Group 在**独立副本**复现的 PowerShell 配置。将清单同步到独立 runner，使用该副本的构建物、临时目录及端口。保留 Step 21 的未跟踪图像依赖，确保 ffmpeg 支持 JXL。可复用本轮 Cargo 缓存，target 应归 runner 独占。标准 Windows Rust MSVC 环境无需本机 GNU 辅助目录，本轮未实测 MSVC。

```powershell
$s = 'D:\program files\tools\codeg-YDP\tmp\step22-astra'
$env:PATH = "D:\tmp\r275-astra24-bin;$s\bin;$s\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;$env:PATH"
$env:CARGO_HOME = "$s\cache"
$env:CARGO_TARGET_DIR = Join-Path (Get-Location) 'tmp\step24-group-target'
$env:CC = "$s\zigcc.cmd"
$env:AR = "$s\zigar.cmd"
$env:ZIG_CC_PATH = "$s\cc\ziglang\zig.exe"
$env:CARGO_ENCODED_RUSTFLAGS = "-Cdlltool=$s/llvm-dlltool.cmd" + [char]31 + "-Clinker=rust-lld" + [char]31 + "-Clinker-flavor=ld.lld"
$env:CARGO_BUILD_JOBS = '1'
npm.cmd run build:desktop
npm.cmd run test:desktop
node --test --test-reporter=tap tests/integration/crawl/1098-catalog-start.test.mjs
```

- `D:\tmp\r275-astra24-bin` 为本轮临时 MSYS2 GNU windres 2.47 和转发给 Zig CC 的资源预处理入口。GNU windres 直接使用带空格的预处理器路径会失败。未改全局 PATH，未将工具链放进交付源码。独立机器需自行具备相应工具链。
- `test:desktop` 强制要求 Windows 构建物存在。仅运行通用 Node 全量时，未安装薄壳会跳过 4 项原生测试，断流契约仍运行。Group 需明确检查桌面五项无跳过，并保留普通浏览器路径的回归证据。快捷方式实际双击、真实数据冷启动、后台扫描并发下交互尾延迟、登录和外链弹窗、恢复与退出失败路径仍待 Group 与用户验收。
- [L0](l0/validation.json) 14 路径，2500 ms。工作树和暂存区 diff 检查通过，代码门禁自动计入 5 个 JS 类文件，`verify-readers` 2678 键通过。另行[核验](verify.txt)全部路径与末轮隔离副本哈希、Rust 格式、Node 语法、BAT ASCII/CRLF 与源码字节数。最大代码文件为 1098 测试 17,706 B。Cargo 自动生成的依赖锁文件 92,071 B 属于非代码元数据，见清单。未压缩源码、提高阈值或增加 extends、共享状态持有者。
- 保留既有 B10 图片差异及并行未跟踪文件。未暂存或清理其他工作，未操作生产服务、默认生产库或原始需求包。历史全核计时 WARNING 保留。本次未作全量审计，无发布结论。
