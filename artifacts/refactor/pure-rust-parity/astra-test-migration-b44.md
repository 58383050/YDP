# B44 · B37–B41 弱断言加固

[审计清单](audit-b37-b41-weak-assertions.md)的 19 项 A 类已补断言，18 项在原测试内加固，1 项新增配套测试。只完成静态验证，行为尚未验收。

[改动清单](scope-b44.txt)列出 14 个 Rust 文件及字节数，与 B42-fix2、B43 禁改清单无交集。最大文件 identity.rs 为 19,650 B。回放器增加 unique= 和 texture= 只读探针，分别检查可见标签数量和实际非字体网格的纹理尺寸，可选核绘制尺寸。未调整生产调度或渲染规则。

|审计项与测试入口|seq / 来源|新增行为和反例|
|---|---|---|
|[B37-11](../../../native/tests/contracts/restored_reader.rs#L79)|LAT-M04-05|有封面及缺封面均核五帧的详情 ID、唯一入口和禁用入口。200×200 纹理从适屏 800×800 切到原尺寸，右键导航与滚轮后保持，缩小后复原。|
|[B37-22](../../../native/tests/contracts/version_choice.rs#L62)|LAT-ADJ-09 LAT-ADJ-10 LAT-M04-01|双未知、各自未知、双低于阈值、P 与 Y 分别达 1900。点击赢家并核外链，未知时排除其他来源的尺寸。|
|[B38-07](../../../native/tests/contracts/catalog_restart.rs#L40)|615 619 628 632|Y、D、P 各限流一次。核三个正且唯一的任务号、429 原因和 60 秒期限。仅解除普通间隔仍无请求，解除冷却后只发失败站。|
|[B38-24](../../../native/tests/contracts/live_view.rs#L168)|650 651 664 746|B43 锁定 layout.rs。在 live_view.rs 新增配套测试，逐段核 41–80、非零偏移、900 宽重排、1200 宽复原和两种布局差异。|
|[B38-28](../../../native/tests/reverse_search/resume.rs#L8)|phase4|第二目录有独立批次和文件。两次失败及转未核实都反查正整数批次、图片、文件名、状态和唯一通知，旁批保持原样。|
|[B39-01](../../../native/tests/contracts/album_sources.rs#L90)|hist-backfill-2|备份核页键、来源、判定依据和手工例外。逐条解除再恢复两条 p1 关联，另将 p1 换成 p2，验证两来源同时重现。|
|[B39-07](../../../native/tests/contracts/foreground_catalog.rs#L371)|P25-02/746|目录响应前分别核 41、42 实际纹理。仅移除 42 时，41 仍须显示，42 必须无图。|
|[B39-08](../../../native/tests/contracts/foreground_catalog.rs#L380)|P25-02|取消选择后核空画师、空页和无绘制。恢复后逐卡核 1–40，核邻图、第二页、任务号与唯一诊断回执。|
|[B39-10](../../../native/tests/contracts/identity.rs#L344)|551|逐站核 Y、D、P 的 812 只属于返回的新账号和新人，核当前名、原候选消费与重复拆分拒绝。|
|[B39-11](../../../native/tests/contracts/identity.rs#L366)|549/551 延伸|空白姓名拒绝后复用 17，核 Recovered 当前名、唯一 P/812、有效新 ID 和重放拒绝。|
|[B39-17](../../../native/tests/originals/mod.rs#L256)|dedup-step2|回环端点按路径返回不同的 PNG 和 JPEG。核唯一 GET、原样落盘、有损标记及原件摘要为空，保留原件正对照。|
|[B39-20](../../../native/tests/pairs_round/history.rs#L123)|hist-backfill-3|重叠来源有效时保留相似关系且无归并。确认失效后仅允许指定画师、作品对和空页键的 strong_dup。|
|[B40-04](../../../native/tests/contracts/catalog.rs#L413)|F256:291|四种错误均核同一 Y 路由及前后请求时间顺序。再开一批只请求 second 一次并完成。|
|[B40-12](../../../native/tests/contracts/foreground_catalog.rs#L396)|F039:103 F462:7|目录在途时核 121→122→121 各帧。切走前挂起作品 3 的高清请求，回送旧图后再核 121。|
|[B40-15](../../../native/tests/contracts/identity.rs#L431)|F179:41 F179:51|单候选确认后 9368614 只归新人。双候选时两 UID 在所有画师中均未绑定，并保留两条待审记录。|
|[B41-02](../../../native/tests/contracts/catalog/proxy_routes.rs#L78)|F303:273 F303:140|同端口核两站各自完整路由、微博第二次失败后 15 秒冷却、窗内 DA 首连，再换微博账号核零拨号。|
|[B41-08](../../../native/tests/contracts/foreground_catalog.rs#L416)|F039:51 F039:103|重扫和普通抓取下核相似图 2、41、42 的纹理，另移除 42 验证不复用邻图。|
|[B41-09](../../../native/tests/contracts/foreground_catalog.rs#L430)|F039:103 F462:7|核 41→81→1→2，挂起旧页作品 82 的高清请求，切到相似目标后回送，再核目标纹理。|
|[B41-15](../../../native/tests/pairs_round/history.rs#L142)|F331:172 F332:89|G 与 R34 各固定同一无页提示 URL 和图库像素，交换 P 两页像素。两轮核唯一强匹配随像素移动，第二轮不重算。|

## 验证与剩余事项

- 在 native 下使用隔离目录 D:/tmp/r275-astra-b44 执行 [cargo check --tests --offline --locked -j 4](astra-b44/check.txt)，通过。
- native-l0 要求完整包清单，另存[检查输入](astra-b44/native-manifest.txt)和[输出](astra-b44/native-l0.txt)，306/306 OK。仓库 [L0 记录](astra-b44/l0/validation.json)通过，覆盖上述改动、报告、范围及台账。通用尺寸扫描 checked=0，Rust 文件大小以 native-l0 为准。
- 未运行行为、全量或 release 测试。旧请求允许被客户端取消，延迟回送验证的是当前帧不被覆盖，不能证明客户端接收了旧响应。纹理用不同固有尺寸区分，未逐像素比较截图。
- 后续获授权后隔离复验以上入口，尤其是双布局、延迟响应及缺图对照。未提交、未验收、未发布。
