# 纯 Rust 契约迁移 B1 与目录表单修复

2026-12-27 · Astra High · 基线 `ece8050` 加当前未提交 parity 工作树

**代码已修改，类型检查和两项 L0 通过。原 L3 阻断项仍待 Group 复测。** 本轮新增 29 个迁移用例和 1 个目录表单负例，修订 1 个既有失败用例。未运行任何行为测试、全量门禁、性能压测、桌面程序或实站授权。

[Group 同步清单](scope-b1.txt) · [逐测试对应表](astra-b1/contracts.csv) · [全部有效义务的 B1 索引](astra-b1/ea-index.csv) · [上轮失败记录](group-l3-recheck-report.md)

## 回环请求缺失

上轮 Rust 120/121，单线程复跑同样失败。监听器每 5 ms 非阻塞轮询，6 秒后把最后一次 WouldBlock 当作异常抛出。Windows 10035 表示当次没有连接可取，单凭它无法判定网络故障。同套件通过 `--crawl` 发起的同类 Y 请求当时成功。

静态对照定位到表单驱动失配。旧测试依赖 (770,192)、(771,231)、(768,267)、(741,306) 四个点。基线界面使用宽 470、右侧偏移 14 的 Window。当前 [抽屉](../../../native/src/gallery/manage/drawer.rs) 使用贴右宽 500 的 Area、自绘标题、可滚动正文和新的控件间距。旧用例只确认面板打开，无法确认文本进入对应输入框或提交按钮命中。任何一项留空都会禁用提交。未取得上轮逐帧录制，具体未命中的控件尚不能从日志确定。

- [表单](../../../native/src/gallery/manage/catalog.rs#L34) 为批次名增加可见输入提示，账号和出口复用既有提示。未改提交条件、抓取调度、目标地址或网络超时。
- [回放](../../../native/src/gallery/replay.rs#L39) 读取上一稳定帧裁剪范围内的文字。`visible=A|B` 检查显示及从上到下的顺序，`absent=A` 检查未绘制该文字。查询不推进帧。支持按行文字确定鼠标纵坐标及 Shift 点击。嵌套抽屉异步加载未就绪时重新等待连续就绪帧。点击仍投递真实指针按下和松开事件。文字存在无法单独证明未被其他层遮挡，用后续动作、页面状态和持久化结果交叉验证。
- [修订用例](../../../native/tests/combined.rs#L135) 用提示文字命中输入框，提交前确认批次、账号、动态回环端口与按钮顺序，点击“抓取 / 继续”。保留 6 秒接入、3 秒读超时、真实 `tags=seed` 请求与 HTTP 200 空目录响应。退出后独立进程通过 `crawl monitor panel` 核对批次、唯一任务、画师 1、一次请求和 done。区分无请求超时与监听器自身异常。
- [新增负例](../../../native/tests/combined.rs#L112) 在 960×720 下留空出口并尝试提交，要求面板无任务，重启查询该批次仍为空。

## B1 范围

原版 `tests/` 保留。按[有效矩阵](../../acceptance/effective-acceptance.csv)逐 ID 建立 2,313 行索引，53 条与本批部分断言有关，2,260 条本批未映射。关联数不计入通过数。逐测试表列出 Rust 测试名、文件行号、EA、原版参考路径和负例边界，同一 EA 允许多条用例互补。目录表单两例作为原生回归单列，未计入 29 项映射。

| 测试模块 | 新增 | 主要契约与边界 |
| --- | ---: | --- |
| [画师](../../../native/tests/contracts/artists.rs) | 7 | 名称自然序、登记目录修改时间、同时间排序、别名与 UID、作品链接、异常筛选、双计数、Ctrl+A 编辑域、Shift 反选方向闭区间、独占、回顶与重启 |
| [通知](../../../native/tests/contracts/notices.rs) | 6 | B04 指定任务、A03 恢复被过滤画师、A06 当前范围内外作品、审核、A01 进行中优先及取消勾选不终止、A02 返回和已解决清理 |
| [账号](../../../native/tests/contracts/accounts.rs) | 5 | 多 UID 和三种健康状态、停启持久性、离线协议拒绝、移除二次确认、重登身份和读权限、另一账号保持 |
| [详情、相似度与下载](../../../native/tests/contracts/preview.rs) | 6 | 首尾停住、展示顺序与返回、四档缩放、传递匹配和排除、不自动下载、仅当前成员、角度、缺源等待、重启停止与任务隔离 |
| [管理包](../../../native/tests/contracts/packages.rs) | 5 | 界面导出与排除项、同名拒绝、只读预览、换源、确认刷新、安全副本异库还原、旧预览失效、路径冲突与改包拒绝 |

[入口](../../../native/tests/parity.rs) 和 [共用夹具](../../../native/tests/desktop_fixture/mod.rs) 使用独立 TempDir、合成库和公开 CLI。SQL 仅用于构造输入，断言读取 GUI 帧、命令回执、文件及公开授权接口。排序用例按项目 Windows 目标设置真实目录时间。授权使用本机隔离 Vault 和合成数据，不发起扫码或外部校验。下载覆盖缺源等待，不代表真实传输成功。

## 验证与隔离

使用项目既有 Windows GNU 工具链及离线缓存，复用 Astra 独立编译缓存 `D:/tmp/r275-parity-astra-check-20261227/target`。本轮临时和数据目录位于 `D:/tmp/r275-parity-b1-20261227/`。未改生产库、服务、快捷方式、原版测试或依赖。未暂存、提交、验收或发布。

| 唯一执行的验证 | 结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 最终退出 0，1.79 秒 | [日志](astra-b1/cargo-check-final.log) · [退出码](astra-b1/cargo-check-final.exit.txt) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b1.txt` | 退出 0，118/118 | [逐文件结果](astra-b1/native-l0.log) · [退出码](astra-b1/native-l0.exit.txt) |
| `node tools/validate.mjs l0 --path <清单路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b1/l0` | 退出 0，PASS，通用尺寸 checked=0 | [报告](astra-b1/l0/report.md) · [退出码](astra-b1/l0.exit.txt) |

首次 [cargo check](astra-b1/cargo-check.log) 退出 101。误将 Zig C 编译脚本设为 Rust 链接器，脚本改写了 GNU sysroot 路径，找不到 crt2.o。按 Group 工具链记录恢复 rust-lld 与 llvm-dlltool 后[再次检查](astra-b1/cargo-check-lld.log)退出 0，最后调整断言后又执行了表中最终检查。Rust 文件 20,000 B 上限由 native-l0 检查，锁文件按既有规则豁免。未执行 cargo test、Node 测试、L1/L2/L3 或压测。

## 交接与剩余事项

1. Group 以 [scope-b1.txt](scope-b1.txt) 向固定隔离 runner 增量同步完整 native 目录，含 8 个新增文件。旧 110 项清单不含新测试入口、子模块和夹具。保留原始 L3 失败及 Node 并发 WARNING，另建复核证据。重点记录 combined 两个表单用例和 parity 的 29 个用例，再按授权完成 L3。只有运行证据可解除阻断。
2. 画师姓名点击遵从原版 [panel-shell 的 R-22](../../../tests/e2e/artist-panel/panel-shell.spec.js) 及维护台账的独占勾选裁决。保留 EA-511-02 早期措辞差异，不将普通点击、通知定位和姓名独占合并。未验收轮廓、IME、虚拟长列表、并发写入失败或完整搜索。
3. A06 原生查看作品与原版集中补回审核有差异，尚缺原版集中处理闭环。审核多目标定位、遮挡、可见已读阈值、完整键轮计时、相似度完整轮次和重排、多页原图、网络重试、事务中段回滚及快照保留仍待补齐。合成授权与导入账号启停不能证明 P/D 或其他平台实站登录、清凭据和续期。沿用既有实站授权阻塞，未新增裁决。
