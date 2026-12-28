# B42-fix2 回归定位与整改

依据 [Group 门禁](../group-rust-b42-fix-report.md)、[原失败日志](../group-rust-b42-fix-20261228/logs/rust-test-no-fail-fast.stdout.log) 和当前公开回放。原门禁 3259/3291，ledger 884/884。以下为代码追踪与整改，未执行行为复验。

| 失败组 | 观察与根因 | 本轮处理 |
| --- | --- | --- |
| desktop 1 | 首张 Y 1 关闭时写入冗余 ui_pref，导致 sample.db 字节变化。 | 第一张以无锚点表示，回到首张时删除本选择集旧锚点。其余卡片继续记录作品，保留 GM-052 重启恢复和原库字节断言。 |
| catalog::snapshots 27 | 共用 rounds 先关闭 Y 41，重开恢复第二页，旧脚本直接找 Y 1。 | 先验证 Y 41，再上一页核对 Y 1，再翻页核对 first=41。保留轮次、请求和历史断言。 |
| dpy 1、marker_events 1 | 严格模式的首页从 Y 6 开始，关闭详情后分别恢复到 first=126 和 first=46。阅读位置与 GM-040 的 DPY 标记独立。 | 两组均对比导出前后的四张 DPY 表，核对恢复页，再显式回首页检查 first=6。dpy 还检查首张关闭后重启回到 Y 6。纯滚动仍要求重开直接在首页。 |
| inventory::surface_boundaries 2 | EA-457-01、EA-462-03 的窄屏坐标已打开 Crawl，默认端口监控不含完整重扫和目录任务。 | 保留命中坐标与原断言，显式点击抓取任务，与 B42 仪表盘入口一致。 |

[本轮原生范围](../scope-b42-fix2.txt)为 6 项，未修改 ledger 或 B43 并行文件。另写本记录、检查证据和维护台账。使用独立构建缓存 D:/tmp/r275-astra-b42/check-target 和临时目录 D:/tmp/r275-astra-b42/fix2-temp。

- [cargo check --tests](check.txt) 通过。
- [native-l0](native-l0.txt) 按[完整清单](package.txt)通过 298/298。本轮最大文件 gallery.rs 19,600 B。
- [仓库 L0](l0/validation.json) 6 路径通过，通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 检查。

未运行行为、全量或 release 测试。原 FAIL 未关闭。待授权后隔离复验 32 项及 ledger 884 项。未提交、未验收、未发布。
