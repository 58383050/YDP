# 纯 Rust 契约迁移 B4

2026-12-27 · Astra High · `ece8050` 加当前未提交的 parity 与 B1–B3 工作树

**已针对 B3 三条失败修正产品代码，新增 60 条契约。编译检查和两项 L0 通过。三条原失败与新增行为均待 Group 运行复验。** [Group B3](group-rust-b3-report.md) 的 242/245 仍是最近一次全量结果，原两条 reviews 已通过。

## 失败归因与修正

| 保留的原测试 | 原因和处理 | 新增回归 |
| --- | --- | --- |
| [feed::repeated_failures_choose_the_newest_target_per_artist_and_cause](../../../native/tests/contracts/feed.rs#L19) | B04 已按画师和原因分组，输出 JSON 遗漏了分组原因，按原因无法找到行。[返回既有 reason](../../../native/src/review/feed.rs#L141)，沿用原次数、时间和最新目标计算。 | 同消息分类型、抽屉显示原因与次数并打开最新目标 |
| [feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen](../../../native/tests/contracts/feed.rs#L52) | 同一遗漏使显式类型 save 读为 null。沿用 type 优先于 reason 的原查询和恢复截断，单处修正两例。 | 同时间戳按事件先后截断，恢复不跨任务，完成后保留另一项未解决失败 |
| [reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen](../../../native/tests/contracts/reader.rs#L73) | egui 0.31.1 在绘制前已因 Esc 释放焦点。[页码栏](../../../native/src/gallery/navigation.rs#L38)用上一帧焦点识别接收者，失焦后按当前实页重置草稿。[窗口](../../../native/src/gallery.rs#L219)清除编辑提示并保留全屏，维持弹层和详情优先级。 | 提交后再编辑、零页错误、自然失焦、第二次 Esc、滚动和快捷键 |

原三例断言与动作未放宽。`contracts/feed.rs` 只向同级契约共享两个现有测试辅助函数，原 `reader.rs` 保持不变。

迁移原版 [seq 666](../../../tests/integration/waterfall/view-ordering.test.js) 和 [667](../../../tests/unit/waterfall/sort-key.test.js) 时发现额外差异。同一时间、同一图源下，瀑布流此前按本地入库编号打破并列。[现在先比较平台作品 ID 数值](../../../native/src/sample.rs#L173)，再用本地编号稳定排序。保留簇锚点和来源顺位。新例以 1000、900、200 反向入库，并另测跨站同时间的 Y>P>D。未改缺失发布时间时的既有回退，缺日期排序仍需核对。

## 新增行为契约

全部计入 `parity`。[逐例表](astra-b4/contracts.csv)列出测试 ID、代码位置、原版参考、EA、断言范围和运行状态。参考文件去重后共 46 个。输入使用隔离样本和合成状态，断言来自公开 CLI、会话接口、回放界面、桌面外链请求或文件字节。原版 `tests/` 未修改。

| 新模块 | 数量 | 主要判据与边界 |
| --- | ---: | --- |
| [diagnostics](../../../native/tests/contracts/diagnostics.rs) | 8 | 故障日志、任务统计和请求脱敏，审核证据不泄露，B04 合并、恢复和跳转。未验证原版诊断包全部字段及上传边界。 |
| [focus](../../../native/tests/contracts/focus.rs) | 15 | 页码草稿、滚动显隐、全屏与退出确认、筛选重启、仪表盘、预览按键和旋转下载。旋转断言读任务角度，未判成品像素。 |
| [links](../../../native/tests/contracts/links.rs) | 9 | P/Y/D 作品链接、内容回链、标签来源和编码、缺站点与停用负例。[回放的 url= 探针](../../../native/src/gallery/replay.rs#L68)核对一次输入产生的全部 OpenUrl 请求，只接受指定单个地址或零请求。未启动外部浏览器。 |
| [similarity](../../../native/tests/contracts/similarity.rs) | 13 | 勾选范围、发布门槛、失败重试、完成凭据、并行轮次、重排文案、页对复用与跨画师隔离。颜色取 feed 返回值，重排前后分别打开视图，未验证桌面徽标像素或实时推送。 |
| [sources](../../../native/tests/contracts/sources.rs) | 15 | YWiki 及名称、图片和标签优先级，失效回退、版本筛选、黑名单、分页、平台排序和下载状态。外部资料变化以夹具注入，未执行实站抓取或 DPY 全链。 |

[累计索引](astra-b4/ea-index.csv)沿用 [B3 索引](astra-b3/ea-index.csv)各列，与[有效矩阵](../../acceptance/effective-acceptance.csv)的 2313 个条款 ID 同序。本批部分关联 89 条，其中新增 63 条。四批累计部分关联 213 条，仍有 2100 条未映射。历史列保留批次编写时状态，关联数不计作通过数。

## 限定实测

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 两次退出 0，最终 1.76 秒 | [首次](astra-b4/cargo-check.log) · [最终](astra-b4/cargo-check-final.log) · [退出码](astra-b4/cargo-check-final.exit.txt) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b4.txt` | 退出 0，134/134 OK。按既有规则豁免 Cargo.lock，最大非豁免文件为 native/tests/download.rs，19,621 B | [日志](astra-b4/native-l0.log) · [退出码](astra-b4/native-l0.exit.txt) |
| `node tools/validate.mjs l0 --path <清单全路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b4/l0` | 退出 0，PASS。通用尺寸检查 checked=0，Rust 尺寸由 native-l0 检查 | [报告](astra-b4/l0/report.md) · [日志](astra-b4/l0.log) · [退出码](astra-b4/l0.exit.txt) |

复用 Astra 隔离缓存 `D:/tmp/r275-parity-astra-check-20261227/target`、GNU 离线工具链和 Group 已有 native-l0。数据及临时目录位于 `D:/tmp/r275-parity-b4-20261227/`。未执行 cargo test、单例、Node 行为测试、业务 EXE、发布构建或压测。未触及生产服务、生产数据库、快捷方式和凭据。未暂存、未提交、未验收、未发布。

## Group 交接

按 [scope-b4.txt](scope-b4.txt) 的相对路径和字节数增量同步固定隔离 runner。相对 B3 新增上表 5 个契约文件，更新 `native/src/gallery.rs`、`native/src/gallery/navigation.rs`、`native/src/gallery/replay.rs`、`native/src/review/feed.rs`、`native/src/sample.rs`、`native/tests/contracts/feed.rs` 和 `native/tests/contracts/mod.rs`。预计 Rust 全量 305 项，其中 parity 162 项，实际以 Group 发现为准。请单列三条原失败及 B4 新增用例的运行结果。

**阻塞**　B3 三条失败的修复后运行证据尚缺。**WARNING**　保留历史相似成员按钮偶发缺失和 Node 并发记录。**进行中**　剩余契约迁移、多页独立卡片、全站高清、实站授权、跨轮续扫、导入停发及端到端视觉仍待后续处理。无新增待裁决项。
