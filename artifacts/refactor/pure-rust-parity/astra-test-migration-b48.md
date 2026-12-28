# B48 · B1–B31 弱断言加固 W51–W100

2026-12-28 · 基线 b5f40a13。沿用[审计表](audit-b1-b31-weak-assertions.md)的 W 行顺序及 [B47](astra-test-migration-b47.md) 编号。以下记录断言预期，未执行行为用例，未验收、未发布。

[范围清单](scope-b48.txt)列 50 个目标测试文件和 W64、W76 共用递归文件清单的 contracts/mod.rs，单位为字节。最大文件 storage_package.rs 为 19,093 字节。只改测试及记录，未修改产品、生产服务或数据库。

## 逐项变更

|序号|原批次|原审计定位（相对 native/tests）|新增或收紧的行为判据|
|---|---|---|---|
|W51|B16（8）|contracts/portable_snapshots.rs:160|日备损坏后手动恢复，唯一选中画师 1、别名 ArchiveAlias 与 P/907123 同属。|
|W52|B17（12）|contracts/scope_changes.rs:15|同次回放从几何输出前的帧核实起始页 2/4，操作后核回首页。|
|W53|B18（12）|contracts/fresh_filter.rs:178|徽标打开的完整 ID 为 42、43，另一画师仍有 +1 且能打开 41。|
|W54|B19\*（11）|contracts/dimensions/editor.rs:16|筛选应用当帧逐卡核完整 ID 顺序，另保留重启验证。|
|W55|B19（8）|contracts/dimensions/pages.rs:106|从第二页应用更严格的条件，剩 44 张仍回第一页，核两页所有偶数 ID。|
|W56|B20（9）|contracts/hotkeys.rs:128|保存后同会话确认第 3 页首图 81，保留重启核对。|
|W57|B20（13）|contracts/hotkeys/persisted.rs:170|非法快捷键表下 ArrowUp 不改变选择，Ctrl+A 选中全部四人。|
|W58|B21\*（8）|contracts/dimensions/combined.rs:91|取消后当帧仅 5、6，重新应用前比对两项设置。|
|W59|B21（9）|contracts/dimensions/measurements.rs:67|补测前详情为 Y 3、1700x，排除备用版本提前接管。|
|W60|B22（36）|contracts/inventory.rs:98|用纹理绘制尺寸验证适高与缩小，1200×600 → 1600×800 → 1200×600。|
|W61|B22（19）|contracts/inventory/operations.rs:171|停止前确认任务，重开后运行列表为空、角标清零、历史不变。|
|W62|B22（24）|contracts/inventory/ownership.rs:112|人工归属拆分核对冲突原因和快照，另验可拆分候选回执。|
|W63|B22（21）|contracts/inventory/reading.rs:250|三卡逐一核 ID、宽高比、边界、换行及无重叠。|
|W64|B23（8）|contracts/inventory/archives.rs:46|递归比对前后文件清单，不限后缀，保留备份字节核对。|
|W65|B24（24）|contracts/inventory/adjudication.rs:40|五个拒绝场景分别匹配主画师缺失或来源证据缺失。|
|W66|B24（20）|contracts/inventory/artist_scope.rs:82|首次处理后另一账号仍待审，两名画师均在且计数正确。|
|W67|B24（18）|contracts/inventory/toolbar.rs:60|首次点击即核画师列表、下载和监控各自地标，再返回。|
|W68|B24（19）|reverse_search/handoff.rs:60|扫描和打开前后比较完整画师、账号、平台与 UID 关联。|
|W69|B25（72）|contracts/inventory/separation.rs:72|仅允许作品 3 第 0 页一个失败任务，核错误与尝试次数。|
|W70|B26（31）|contracts/inventory/directory.rs:25|逐查询检查命中顺序、全部非目标缺席、空态和筛选内选中数。|
|W71|B26\*（40）|contracts/inventory/incident.rs:128|构造 200 和 207 条请求事件，核最新 200 条倒序及累计总数。|
|W72|B27（33）|contracts/catalog/endpoints.rs:183|两个本地 CONNECT 监听器制造同站失败，核各自错误次数、冷却及单路重试。|
|W73|B27\*（34）|contracts/catalog/participants.rs:140|解析 tags 精确匹配单一 UID，P 站核完整请求路径。|
|W74|B27（18）|contracts/catalog/pid_receipts.rs:98|跨批转移后旧任务为 done，重放快照不变，核请求总数。|
|W75|B27（27）|contracts/catalog/snapshots.rs:18|按站点和 PID 回读同一作品，标签从 first 更新为 updated。|
|W76|B28\*（30）|contracts/attribution.rs:151|逐次递归比较原图目录，只增加目标文件并核内容。|
|W77|B28（22）|contracts/fault_history.rs:124|核对唯一剩余 A03 的完整条目、账号和画师身份。|
|W78|B29（23）|contracts/preview_lifetime.rs:21|往返两页依次核纹理 192×240、192×144、192×240 和最终解码尺寸。|
|W79|B29（24）|contracts/source_integrity.rs:256|离线查看后同时检查运行队列及历史为空。|
|W80|B29（24）|contracts/task_history.rs:45|恢复后仅余任务 10 的完整 B04 条目，排除 20 残留。|
|W81|B30（47）|contracts/inventory/surface_boundaries.rs:30|560 宽度核主题、全屏开启及设置返回。|
|W82|B30\*（19）|contracts/priority_boundaries.rs:69|水位关联已发布作品，核唯一画师 1、来源 Y、时间 90。|
|W83|B31\*（22）|contracts/catalog/batch_evidence.rs:74|窄屏核成果待核实和单位，另用同值失败次数验证长整数显示。|
|W84|B31（12）|contracts/catalog/checkpoints.rs:96|Y/D/G 逐次比对七次请求的完整路径和实际页码。|
|W85|B31\*（19）|contracts/catalog/ownership.rs:103|按顺序核实两个参与账号和第三站的完整请求路径。|
|W86|B31\*（18）|contracts/inventory/dashboard.rs:47|同会话比对返回前后卡片、位置及上传量，另验逐卡渲染像素。|
|W87|B1（0）|combined.rs:33|两次导入及失败回滚后核手工账号仍属画师 1、Y、manual。|
|W88|B1（0）|desktop.rs:98|逐站核对 17 个站点演练与重启恢复状态。|
|W89|B1（0）|gate.rs:14|增加未登记持有者拒绝用例，与已登记 view 及无标记对照。|
|W90|B1（0）|latency.rs:180|在回放检查点等待请求，末帧后放行，每轮核采样期备份进度，六项分别判忙闲 P95。|
|W91|B1（0）|login.rs:30|独立列出 18 站授权主机与限制原因，核 CLI 身份、HTTPS 和拒绝输出。|
|W92|B1（0）|matrix.rs:257|verify 和 migrate 每次拒绝后分别比对所有游标与上界。|
|W93|B1\*（0）|pairs_pixels.rs:37|灰度 PNG 核四段 dHash 固定值和顺序。|
|W94|B1\*（0）|pairs_round.rs:353|逐对核强重复关系，再经公开投影接口核折叠后的可见作品集合。|
|W95|B1（0）|projection.rs:37|重启后逐页核 1–160，排除未发布的 161。|
|W96|B1（0）|review_misc.rs:327|中断恢复后目标文件逐字节匹配源图。|
|W97|B1（0）|review.rs:228|冲突及审计失败后核归属、参与者、待审状态与决策残留。|
|W98|B1（0）|scale.rs:65|逐行比对对角线、全部有效位和尾部填充位。|
|W99|B1（0）|storage_full.rs:297|恢复实例五帧逐一核绘制、详情 1、前后翻页与首图。|
|W100|B1（0）|storage_package.rs:374|四类非法包使用独立源库及目标库，分别核原因、库字节、数据版本及画师数。|

## 证据边界与 WARNING

- W75 在 EA-609 复扫同一 PID。静态阅读发现入库流程只在新作品分支写 work_meta，已有作品可能仍保留旧标签。W89 构造未登记的 @state-holder，当前门禁只检查标记是否存在。这两项预计可能失败，未改产品，未执行用例。
- W72 用两个不转发的回环代理验证真实失败，八路时钟仍由原时间线验证。W82 水位没有来源列，通过画师及发布时间关联已发布记录核来源。
- W83 成果界面未直接展示候选页数。原场景核待核实状态并排除把候选数当作收录数，另以相同长整数核对窄屏失败次数。仍缺原候选页数的直接显示证据。
- W86 单次回放检查卡片与上传，渲染接口仅输出末帧，像素核对使用独立库分别重放各段。W90 沿用[同一回放的 20% P95 退化线](../pure-rust-r3-r5/astra-report.md)，最大延迟仅记录。计时含管道与调度开销，不能代表实屏延迟。

## 静态验证

- [cargo check --tests](astra-b48/check-1.txt) 通过，3 分 33 秒。native 下使用 --offline --locked -j 6，临时文件及构建目录隔离在 D:/tmp/r275-astra-b48。
- [native-l0](astra-b48/native-l0.txt) 按[全包清单](astra-b48/native-manifest.txt)检查 308/308 OK。
- 仓库 L0 覆盖清单所列 51 个路径及报告、清单、台账。未执行任何行为测试、全量测试或 release 测试。后续获准后优先隔离复验 W75、W83、W89、W90。
- [仓库 L0](astra-b48/l0/validation.json) 通过，54 个路径。通用大小扫描 checked=0，Rust 大小由 native-l0 核验。[汇总后复查](astra-b48/l0-final/validation.json)。
