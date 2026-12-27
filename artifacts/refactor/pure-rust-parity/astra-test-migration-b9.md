# 纯 Rust 测试迁移 B9 · Astra Medium

2026-12-27 · 基线 849396d 加 B8 工作区。**新增 44 条，编译检查及 L0 通过，行为待 Group 复验。** 未验收、未发布。

## B8 三项失败

[Group B8](group-rust-b8-report.md) 全量 568/571，新增 59/62。[复跑日志](group-rust-b8-20261227/logs/rust-test-watermark.stderr.log) 中三项均先报 WouldBlock，随后旧窗口报 replay input closed。

- an_older_reader_finishing_last_cannot_move_the_watermark_backwards
- a_third_batch_remains_visible_after_out_of_order_confirmations
- concurrent_acknowledgements_of_the_same_snapshot_are_idempotent

[旧夹具所在文件](../../../native/tests/contracts/watermark.rs) 在首个进程停于 checkpoint 时又调用 frame 启动第二个 headless。两个 Runtime 都打开同一个 sample.db 的 Writer，第二个在 [独占租约](../../../native/src/storage/snapshot.rs) 的 try_lock 处失败。父测试断言退出关闭了首个进程的输入管道。

[回放](../../../native/src/gallery/replay.rs) 现在在检查点读取一组 JSON 动作，建立独立的 egui 上下文和新 Snapshot，执行后重新发出 checkpoint。旧窗口保留原画面，收到 continue 才继续。[窗口](../../../native/src/gallery.rs) 共享同一 Runtime，最后一个窗口负责关闭服务和写者。保持原锁、真实按钮、确认写入路径、两个窗口的页码断言和重启后的未读检查。未修改水位算法。样本发布仍由独立连接注入。此处覆盖窗口交错，不支持两个进程同时独占同一库。

## 本批迁移

| 模块 | 新增 | 实际断言 | 原版来源 |
| --- | ---: | --- | --- |
| watermark | 3 | 新窗口仅浏览、中间回执对下一窗口可见、双路径确认后新到作品保留 | [新站集成](../../../tests/integration/waterfall/new-site-release.test.mjs) |
| receipts | 11 | 跨画师同时间、延迟放行、部分发布、旧图重抓、上传与发布时间逆序、退出未确认、备份还原与导入合并 | [集成](../../../tests/integration/waterfall/new-site-release.test.mjs) · [交互](../../../tests/e2e/waterfall/new-site-release.spec.js) |
| columns | 10 | 自动断点、原版档位、12/20 列、切换与重启、40 张逻辑分页 | [697](../../../tests/e2e/waterfall/697-column-preference.spec.js) |
| layout | 13 | 卡片比例和坐标、最短列、长图可见性、末行、顺序、基准宽度边界 | [布局](../../../tests/unit/waterfall/layout-model.test.js) · [横排](../../../tests/unit/web/532-justified-layout.test.mjs) · [偏好](../../../tests/integration/settings/532-display-prefs.test.mjs) |
| display | 7 | 尺寸角标开关、跨页、重启、主题与布局、详情来源和异常偏好 | [532](../../../tests/e2e/settings/532-display-prefs.spec.js) |

geometry 输出当前排版窗口的作品 ID、左上坐标与宽高，不读取 JS 实现。可见性使用实际绘制帧计数。依据 seq 532 的原版偏好边界，[读取显示偏好](../../../native/src/theme.rs) 时将 100–1200 以外的旧横排基准宽度回退到 340，避免零宽产生无效几何。未改写原始配置文件。

[逐项对应](astra-b9/contracts.csv) 共 50 行，含 B8 的 6 条复验项。[九批索引](astra-b9/ea-index.csv) 延续 2313 条有效义务，部分关联 EA-532-01/02/03/05、656、664、697，首次关联 6 条。累计有测试 ID 的义务 287 条，2026 条仍未映射。无确切 EA 的后发新站规则及布局细节仅列原版来源。映射不计为通过。

## 验证与交接

| 最终入口 | 证据 |
| --- | --- |
| cargo check --manifest-path native/Cargo.toml --tests --offline --locked | [退出 0，1.77 秒](astra-b9/cargo-check-final.log) |
| native-l0.exe artifacts/refactor/pure-rust-parity/scope-b9.txt | [退出 0，162/162](astra-b9/native-l0.log)，Cargo.lock 豁免，最大非豁免文件 tests/download.rs 19,635 B |
| node tools/validate.mjs l0 --path <清单全部路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b9/l0 | [PASS](astra-b9/l0/report.md)，通用尺寸 checked=0，Rust 尺寸由 native-l0 检查 |

[初次编译检查](astra-b9/cargo-check.log) 后调整卡片点击和几何断言，以上均为最终版。隔离目录 D:/tmp/r275-parity-b9-20261227，复用 D:/tmp/r275-parity-astra-check-20261227/target 和 Group 既有 native-l0。没有执行行为用例、全量测试或性能压测，未操作生产服务及数据库。

Group 按 [scope-b9.txt](scope-b9.txt) 同步 162 项，较 B8 修改 5 项、新增 4 项。预计全量 615、parity 460，以实际发现为准。请单列 B8 三项、watermark 全部 9 项及 B9 新增 44 项，重点关注窗口释放、导入合并、点击命中和窄屏几何。B8 失败在复验前仍为阻塞。滚动锚点、跨平台折叠、实时重排、DPY 人工确认与重试、系统剪贴板、实机视觉及前批余项仍待验证。保留相似成员按钮偶发缺失及 Node 并发 WARNING。无新增待裁决。未暂存、未提交、未发布。
