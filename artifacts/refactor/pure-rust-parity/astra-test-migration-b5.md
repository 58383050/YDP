# 纯 Rust 契约迁移 B5

2026-12-27 · Astra High · 基线 `ee9a834`

**新增 82 个 parity 测试，编译检查和两项 L0 通过。B5 行为结果待 Group 全量运行。** [Group B4 的 305/305](group-rust-b4-report.md) 仅适用于基线，其中 parity 162/162。

## 迁移和产品改动

[逐例清单](astra-b5/contracts.csv)记录了 82 个测试的完整 ID、Rust 行号、原版参考、EA、断言范围和运行状态。参考文件去重后为 52 个，原版 `tests/` 未改动。测试通过隔离数据、公开 CLI、桌面回放、回环 HTTP、文件字节、导出包及 Writer 接口观察行为。

| 模块 | 数量 | 新契约和产品处理 |
| --- | ---: | --- |
| [chronology](../../../native/tests/contracts/chronology.rs) | 9 | [目录入库](../../../native/src/crawl/store.rs)解析 Y 时间戳和 D/P 时间字段，复查缺值保留已知日期。[瀑布流](../../../native/src/sample.rs)按选中来源的实际上传日期排，缺值排在已知日期后，不借其他来源或本地入库时间。另测补录跨页、同站数值 PID、失效来源和簇锚点。 |
| [albums](../../../native/tests/contracts/albums.rs) | 17 | 用作品和页标识定位卡片，按已准入版本去重，不能仅凭总页数生成卡片。筛选、封面、预览、旋转、下载、相似页与补回提醒按页定位。覆盖 p0/p1/p10、同页多版本、缺页、重启和文件内容。[原图地址](../../../native/src/download/naming.rs)只从匹配该 PID 的编号首图推导后续页，拒绝以通用首图代替。 |
| [hd](../../../native/tests/contracts/hd.rs) | 10 | [回环 HTTP](../../../native/tests/contracts/transport.rs)逐个使用 18 个登记站点，检查 WebP 请求、高清替换、封面保留和无正式下载。另测损坏内容、403、本地原图、容量与淘汰、刷新、动画及关闭预取。 |
| [continuations](../../../native/tests/contracts/continuations.rs) | 12 | [跨轮交接](../../../native/src/crawl/store.rs)限定同画师、账号、UID、站点、通道、端口、运行模式和任务范围，仅承接排队或可重试进度。原轮让出后不能重复派发，终态沿前序任务结算。覆盖冷却、重试、Pixiv 剩余 PID、首次全量标记、批量回滚、账号变更及手动重扫隔离。 |
| [barrier](../../../native/tests/contracts/barrier.rs) | 9 | [Writer](../../../native/src/storage.rs)在桌面退出时关闭管理导入准入，撤销未开始的导入，保留普通写入并允许已开始事务完成。覆盖导入前后写入次序、回滚、迟到确认、真实管理包安全副本前拒绝及未确认预览重启。 |
| [identity](../../../native/tests/contracts/identity.rs) | 15 | 谨慎合并、成员关系去重、社团和手动绑定保护。[候选审核](../../../native/src/review/moderation.rs)及[通知操作](../../../native/src/gallery/notices.rs)增加“拒绝并独立建档”，同一事务完成否认、个人建档、绑定、抓取范围和审计。普通拒绝不建档。另测归属冲突和分别确认后的个人、社团下载目录。 |
| [gestures](../../../native/tests/contracts/gestures.rs) | 10 | 图片点击显隐、隐藏控件导航、边距退出、缩放滚轮、视口变化、布局重启、后续页刷新、清空勾选、空搜索和单卡导航边界。 |

## 裁决与覆盖边界

- seq 642/643 采用实际展示来源时间。seq 644 已撤题，异常缺值排尾沿用[原版排序参考](../../../tests/unit/waterfall/sort-key.test.js)，不把它作为新增业务裁决。种子和三处既有测试夹具补充可比较的来源时间，原断言保留。
- seq 549 按[拒绝后保留勾选](../../../tests/integration/identity/549-deny-selection-preserved.test.mjs)处理，默认保留原选择，仅在显式开启 `import_select_only_new_artist` 时只选新画师。候选独立建档不搬迁已绑定账号或旧文件。个人作品归属另经人工确认，自动认领、既有账号手动拆分迁图及 mpkg 尚未覆盖。
- 18 站覆盖限于注入合法回环地址后的共用预览路径。未放宽远程地址限制，未验证实站授权、CDN、网络竞争或完整高清调度。未证明仅有页数时能发现全部页或取得每页真实地址。
- 跨轮续扫以显式提供账号的新批次为入口，未证明无参数启动恢复和完整队列顺序。导入停发覆盖单写者和桌面退出，仍需核对抓取、下载、相似检索等调度器及网络请求的整体暂停与恢复。回放未验证实机像素、启动速度或互动延迟。

[五批索引](astra-b5/ea-index.csv)保留 [B4 索引](astra-b4/ea-index.csv) 的历史列和全部 2313 个条款，追加 B5、B5TestIds。本批部分关联 64 条，其中 37 条首次关联。累计部分关联 250 条，尚余 2063 条未映射。映射仅用于追踪，不能计为验收通过。

## 限定实测

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 三次退出 0，最终 6.29 秒 | [首次](astra-b5/cargo-check.log) · [修订](astra-b5/cargo-check-revision.log) · [最终](astra-b5/cargo-check-final.log) · [退出码](astra-b5/cargo-check-final.exit.txt) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b5.txt` | 142/142 OK，退出 0。Cargo.lock 按现行规则豁免，最大非豁免文件 native/tests/download.rs 为 19,621 B | [日志](astra-b5/native-l0.log) · [退出码](astra-b5/native-l0.exit.txt) |
| `node tools/validate.mjs l0 --path <清单路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b5/l0` | PASS，退出 0。工作树与暂存区差异检查通过，通用尺寸检查 checked=0，Rust 尺寸由 native-l0 检查 | [报告](astra-b5/l0/report.md) · [日志](astra-b5/l0.log) · [退出码](astra-b5/l0.exit.txt) |

复用隔离目录 `D:/tmp/r275-parity-astra-check-20261227/target` 和 Group 现有 native-l0。数据和临时目录位于 `D:/tmp/r275-parity-b5-20261227/`。未执行 cargo test、单例、Node 行为测试、业务程序、发布构建或压测。未启停生产服务，未操作生产数据库、凭据或快捷方式。

## Group 交接

按 [scope-b5.txt](scope-b5.txt) 的相对路径及字节数同步 142 项到固定隔离 runner。相对 B4，修改 25 个产品文件、4 个既有测试文件，新增 7 个契约模块和 1 个回环辅助模块。预计 Rust 全量 387 项，其中 parity 244 项，以 Group 实际发现和运行结果为准。请分别记录新增 82 项和基线回归结果，重点留意旧单页、来源切换、断点恢复、导入退出和人工绑定保护。

**待验证**　B5 尚无运行证据。**进行中**　剩余契约迁移及上述端到端场景。**WARNING**　保留历史相似成员按钮偶发缺失、Node 并发记录，本轮未复测。无新增待裁决项。未验收、未发布、未暂存、未提交。
