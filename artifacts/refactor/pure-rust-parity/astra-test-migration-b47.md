# B47 · B1–B31 弱断言加固

2026-12-28 · 基线 b5f40a13。按[审计表](audit-b1-b31-weak-assertions.md)中 W 行自上而下编号，保留原批次及定位行号。W01–W50 已修改，W51–W100 未改。未执行行为测试，未验收、未发布。

[范围清单](scope-b47.txt)按路径和字节数列出 50 个目标文件及共享的 contracts/layout.rs。列布局、滚动锚点和追加场景共用几何解析与卡片类型。未改产品、生产库及服务。

## 已修改

|序号|原批次|审计定位（相对 native/tests）|断言内容|
|---|---|---|---|
|W01|B1（5）|contracts/accounts.rs:37|A02 用校验时间 700 和停用 UID 200 前后告警变化定位失效账号。|
|W02|B1（7）|contracts/artists.rs:177|反向 Shift 后回读选中 ID 2、3、4，再完整回放过滤锚点。|
|W03|B1（6）|contracts/notices.rs:96|展开审核依据，检查界面中的 D23。|
|W04|B1（7）|contracts/packages.rs:280|预览、导入、恢复逐次检查摘要错误、无输出和目标库零差异。|
|W05|B1（6）|contracts/preview.rs:38|按详情浏览顺序检查 Y 42、43、44。|
|W06|B1（3）|download.rs:184|取消下载后在限时内仅接受 EOF 或连接重置。|
|W07|B1（2）|static_formats.rs:95|解析两种格式的指纹，按固定采样窗口独立算出 pHash 与四段 dHash，另验纯色 AVIF 零边缘和零方差。|
|W08|B1（3）|storage.rs:326|重试前后比对副本字节，再恢复核对库版本和表结构。|
|W09|B3（11）|archive/mod.rs:249|核对归档请求的 GET 路径为 /match.jpg。|
|W10|B3（9）|contracts/decisions.rs:140|验证 P:701 唯一归属画师 1。|
|W11|B3（7）|contracts/reminders.rs:61|按自然月校验三个阶段的剩余时间，允许两小时误差。|
|W12|B4（15）|contracts/focus.rs:101|对前进、后退分别核对页码。|
|W13|B4（15）|contracts/sources.rs:274|验证有效任务 ID、队列长度和面板内容。|
|W14|B5（17）|contracts/albums.rs:281|以不同原图尺寸区分相册内往返显示的纹理。|
|W15|B5（9）|contracts/barrier.rs:127|写入器关闭后重新连接，回读预加载偏好。|
|W16|B5\*（9）|contracts/chronology.rs:191|核对首页末两项 39、41 和第二页首项 40。|
|W17|B5（12）|contracts/continuations.rs:182|全量重扫后续跑原批次，检查任务身份及请求页序 1、1、2。|
|W18|B5（10）|contracts/gestures.rs:74|恢复适应页面后使用同一滚轮动作翻页。|
|W19|B5（10）|contracts/hd.rs:153|两图容量下访问 4、5、4、3、4、5，预期仅请求 4、5、3、5。|
|W20|B5\*（15）|contracts/identity.rs:258|区分 accountId 缺键和显式 null。|
|W21|B6（12）|contracts/arrivals.rs:143|检查完整顺序 D47、Y45、Y46。|
|W22|B6\*（12）|contracts/dimensions.rs:134|排除另一合格尺寸 2200x900 串显。|
|W23|B6（15）|contracts/placement.rs:231|检查两页 39+4 项的逐张身份和访问数。|
|W24|B6（12）|receipts/mod.rs:189|核对唯一历史回执、复用 ID 及实际文件数。|
|W25|B7（12）|contracts/blocklist.rs:71|补字面量 fog* 标签正命中，保留通配误判反例。|
|W26|B7（12）|contracts/groups.rs:45|检查新锚点后的第二张为 Y 2。|
|W27|B7（13）|contracts/selection.rs:30|检查两名画师各出现一次。|
|W28|B8（7）|contracts/clipboard.rs:107|空粘贴后不重新全选，直接替换并复制核验。|
|W29|B8（15）|contracts/closure.rs:27|逐例比较完整可达作品集合及首项。|
|W30|B8\*（21）|contracts/dpy.rs:71|检查末页 126–160 后接作品 3。|
|W31|B8\*（13）|contracts/local_image.rs:62|按真实封面尺寸检查绘制纹理。|
|W32|B9\*（15）|contracts/columns.rs:8|检查列横坐标、左右边界、无重叠及后续卡片归列。|
|W33|B9（7）|contracts/display.rs:113|详情切换和返回时检查尺寸更新与旧尺寸消失。|
|W34|B9（11）|contracts/receipts.rs:188|核对新增、合并回执数及预览与导入的一致性。|
|W35|B11（18）|contracts/folding.rs:147|对 40、41 构造跨页重复对，核对折叠后两页全部 ID。|
|W36|B11（32）|contracts/live_view.rs:31|刷新前后检查锚点 53 和屏幕横纵坐标。|
|W37|B11（13）|contracts/seeking.rs:162|取消跳页后排除草稿 9999，追加输入验证原页码恢复。|
|W38|B12（13）|contracts/append.rs:147|逐项比较追加前后原卡片的 ID、坐标及宽高。|
|W39|B12（10）|contracts/frozen_views.rs:137|回首页前核对冻结快照末页 41–45。|
|W40|B13（8）|contracts/inflight.rs:109|续跑核对 iris 的实际第二页请求。|
|W41|B13（11）|contracts/marker_events.rs:172|关闭通知前后导出比较标记、计算、目标与账号结果四表。|
|W42|B13（10）|contracts/shell_state.rs:128|检查编辑期间按 F11 和主题键后、退出编辑前的窗口态。|
|W43|B14（23）|contracts/marker_actions.rs:318|为画师 2 分配边界作品 5，检查重试完成、A15 消退及禁止重放。|
|W44|B14（10）|contracts/recovery.rs:5|检查退出码 1、各类库损坏或路径冲突的具体诊断，保留原件及无输出检查。|
|W45|B14（4）|contracts/revoke.rs:47|检查端口与保存账号 ID、Y UID 的完整映射。|
|W46|B15\*（10）|contracts/catalog_restart.rs:241|核对 alice 在 Y 和 D 各请求一次。|
|W47|B15（14）|contracts/remote_boundary.rs:182|要求 boundaryWorkId 键存在且显式为 null。|
|W48|B15（9）|contracts/startup_switch.rs:58|损坏主库切换后核对 Studio 01 和下次启动的 40 张页面。|
|W49|B15（5）|interrupted/mod.rs:97|回环 429 写入 90 秒期限，同伴任务完成后原期限不变，模拟到期后原 ID 第四次尝试成功。|
|W50|B16（15）|contracts/live_search.rs:14|对四名画师逐人核对唯一命中或排除，同时保留结果顺序。|

## 静态验证与限制

- [cargo check --tests](astra-b47/check-final.txt) 通过。使用本地 GNU 工具链，在 native 下追加 --offline --locked -j 6，构建与临时文件隔离在 D:/tmp/r275-astra-b47。
- [native-l0](astra-b47/native-l0.txt) 按[全包清单](astra-b47/native-manifest.txt)检查 308/308 OK。改动文件最大为 download.rs，19,768 字节。
- [仓库 L0](astra-b47/l0/validation.json) 使用 51 个测试路径、报告、范围清单及维护台账共 54 个 --path。
- WARNING · W01 的 A02 接口按平台聚合，未直接返回 UID。W07 使用解码像素作参考输入，未取得两种格式的固定 pHash 常量，无法排除解码同步偏差。W49 只调整隔离夹具的到期时间，未等待真实 90 秒。
- 本轮仅静态检查。获准后需隔离复验上述行为，优先核对 W07 指纹、W19 淘汰顺序、W36–37 几何和输入焦点、W44 SQLite 诊断及 W49 重启退避。未运行全量或 release 测试。

## 剩余 W51–W100

|序号|批次|原审计定位|
|---|---|---|
|W51|B16（8）|contracts/portable_snapshots.rs:160|
|W52|B17（12）|contracts/scope_changes.rs:15|
|W53|B18（12）|contracts/fresh_filter.rs:178|
|W54|B19\*（11）|contracts/dimensions/editor.rs:16|
|W55|B19（8）|contracts/dimensions/pages.rs:106|
|W56|B20（9）|contracts/hotkeys.rs:128|
|W57|B20（13）|contracts/hotkeys/persisted.rs:170|
|W58|B21\*（8）|contracts/dimensions/combined.rs:91|
|W59|B21（9）|contracts/dimensions/measurements.rs:67|
|W60|B22（36）|contracts/inventory.rs:98|
|W61|B22（19）|contracts/inventory/operations.rs:171|
|W62|B22（24）|contracts/inventory/ownership.rs:112|
|W63|B22（21）|contracts/inventory/reading.rs:250|
|W64|B23（8）|contracts/inventory/archives.rs:46|
|W65|B24（24）|contracts/inventory/adjudication.rs:40|
|W66|B24（20）|contracts/inventory/artist_scope.rs:82|
|W67|B24（18）|contracts/inventory/toolbar.rs:60|
|W68|B24（19）|reverse_search/handoff.rs:60|
|W69|B25（72）|contracts/inventory/separation.rs:72|
|W70|B26（31）|contracts/inventory/directory.rs:25|
|W71|B26\*（40）|contracts/inventory/incident.rs:128|
|W72|B27（33）|contracts/catalog/endpoints.rs:183|
|W73|B27\*（34）|contracts/catalog/participants.rs:140|
|W74|B27（18）|contracts/catalog/pid_receipts.rs:98|
|W75|B27（27）|contracts/catalog/snapshots.rs:18|
|W76|B28\*（30）|contracts/attribution.rs:151|
|W77|B28（22）|contracts/fault_history.rs:124|
|W78|B29（23）|contracts/preview_lifetime.rs:21|
|W79|B29（24）|contracts/source_integrity.rs:256|
|W80|B29（24）|contracts/task_history.rs:45|
|W81|B30（47）|contracts/inventory/surface_boundaries.rs:30|
|W82|B30\*（19）|contracts/priority_boundaries.rs:69|
|W83|B31\*（22）|contracts/catalog/batch_evidence.rs:74|
|W84|B31（12）|contracts/catalog/checkpoints.rs:96|
|W85|B31\*（19）|contracts/catalog/ownership.rs:103|
|W86|B31\*（18）|contracts/inventory/dashboard.rs:47|
|W87|B1（0）|combined.rs:33|
|W88|B1（0）|desktop.rs:98|
|W89|B1（0）|gate.rs:14|
|W90|B1（0）|latency.rs:180|
|W91|B1（0）|login.rs:30|
|W92|B1（0）|matrix.rs:257|
|W93|B1\*（0）|pairs_pixels.rs:37|
|W94|B1\*（0）|pairs_round.rs:353|
|W95|B1（0）|projection.rs:37|
|W96|B1（0）|review_misc.rs:327|
|W97|B1（0）|review.rs:228|
|W98|B1（0）|scale.rs:65|
|W99|B1（0）|storage_full.rs:297|
|W100|B1（0）|storage_package.rs:374|

仓库 L0 通过，54 个路径均已纳入。通用大小扫描 checked=0，Rust 字节上限由 native-l0 核验。[汇总后复查](astra-b47/l0-final/validation.json)。
