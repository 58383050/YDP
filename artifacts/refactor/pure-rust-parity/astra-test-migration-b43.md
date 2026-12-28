# B43 缺陷测试加固

2026-12-28 · 基线 b42d18a9 · 已完成断言修改和静态检查。行为未运行，未验收，未发布。

[审计](audit-b1-b31-weak-assertions.md) 的 21 个 V 项均有对应测试改动。[范围](scope-b43.txt) 按前批格式记录 19 个 Rust 测试文件和字节数，最大 19,566 B。与 [B42-fix](scope-b42-fix.txt) 的 44 个路径无交集。未修改产品、生产库、生产服务或暂存区。保留 admissions.rs 中原有并行改动。B42-fix 已更新共享业务台账，按本轮禁改要求，B43 状态只记录在本报告中。

## 逐项对应

路径相对 native/tests/。第 1、10、13、19 项由相邻用例覆盖，原文件和其中的弱断言均保留。后续定向运行需包含这些相邻用例。

|序号|审计位置|加固行为及可识别的错误|
|---|---|---|
|1|contracts/catalog.rs|catalog/admissions.rs 的 resumed_selection_finishes_each_artist_once 核首批和续批画师 2、1 各一次、任务 ID 延续、各请求一次且 done、settling。rescan_with_old_and_new_posts_leaves_no_download_history 同时排除活动下载和历史。|
|2|contracts/settings.rs|冲突后直接退出，重开核 Escape 和冲突提示消失，再验证右键翻图与 Escape 关闭。|
|3|contracts/feed.rs|清理前精确核 G499、S10-2 各一张且均解决，清理后只有已解决的 S10-2，重启无卡且未读为零。|
|4|contracts/similarity.rs|保留三角环，再删除 3–5 并确认直边缺失，双向核经 4 的同页传递和跨页隔离。|
|5|contracts/progress.rs|回环下载作品 1，核单次请求和持久记录，展开、收起、再展开分别核当次成功显隐，同时保留失败并排除旧成功。|
|6|contracts/viewer.rs|用双色封面，读取 0 至 4 次点击各自的渲染帧，按两色重心方向核顺时针四分之一圈及复位，保留字节、旁文件和队列检查。|
|7|contracts/lookup.rs|提交 yid42 后直接改为 yid43，再改回 yid42，重新提交前均无旧结果，提交后恢复正确画师。|
|8|contracts/layout.rs|锁定 1 至 40 全部 ID，再检查横向和列间距。切换恢复前后分别锁定 1 至 4 再比矩形。|
|9|contracts/transfer.rs|空粘贴后保存，重开复制核青空，核实际跳过 Y 2，再替换 rain。|
|10|contracts/foreground_catalog.rs|scheduler_hold.rs 的 cached_second_page_navigation_completes_both_background_sites 保留 Y 41 到 Y 42 和返回第二页，核两请求及 Y、D 各一项完成。|
|11|contracts/scheduler_hold.rs|同步通道确认工作线程到达调用点，忙时持续检查无线程退出和无连接，释放后核两个不同站点。另在保持忙且关闭通道时核 scheduler closed、零任务、零请求。|
|12|contracts/inventory/original_files.rs|EA-903 对已归属本地 PNG 复用五帧方向检查，核文件内容、目录和下载记录。|
|13|contracts/inventory/preferences.rs|EA-502-02 在 packages.rs 的 confirmed_merge_refreshes_the_list_and_safety_copy_restores_the_premerge_view 中实际合并，只读查询安全副本仅有 local / Studio 01，库中另有 incoming / Incoming，再恢复验证。|
|14|contracts/inventory/targeting.rs|两次刷新各自核 #73 标题、失败 1 次和来源，排除 #74 提前出现。|
|15|contracts/binding_scope.rs|拒绝前要求 P 提醒恰一项，拒绝和非法确认后核完整集合未变。|
|16|contracts/catalog/admissions.rs|按批次独立计候选总数，逐候选要求匹配来源恰一条，再与返回行数比较，防孤立和重复相抵。|
|17|contracts/library_copy.rs|先完整备份并实际还原到对照目录核原件字节，再将有效源填入草稿，退出后禁止生成目标。|
|18|contracts/artist_boundaries.rs|EA-506-01 复用 range_selection.rs 长列表，向下滚到首行和工具栏消失，回顶核首行、排序和搜索控件。|
|19|contracts/inventory/selected_task.rs|EA-278-04 在 inventory/targeting.rs 的 second_task_closes_to_page_two_and_reopens_with_its_own_failures 中先从 #73 切到 #82，关闭当帧排除真实标题和目录任务，核分页栏，重开核 #82 和失败 5 次。|
|20|crawl_catalog.rs|完成轮精确核七站集合，逐站匹配首轮任务 ID 和画师，再核完成态、轮次及请求量。|
|21|crawl.rs|两组完成态分别核 Y 两画师、P 和 D 两站的身份和请求数。五站按完整来源、PID 和归属逐行比较，额外或错配记录均失败。|

## 静态验证和剩余事项

- [首次编译](b43/check.txt) 发现 SQLite 计数类型和线程借用错误。改用 i64 并调整同步通道生命周期后[通过](b43/check2.txt)。复核样本名称默认类型为 alias，移除不适用的 current 条件后，[最终 cargo check --tests](b43/check3.txt) 通过。构建和临时目录隔离在 tmp/b43-check-1228 下。
- [native-l0](b43/native-l0-final.txt) 按[完整清单](b43/package2.txt) 通过 298/298。[仓库 L0](b43/l0-final/validation.json) 通过，19 个 --path。通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 核验。
- **WARNING**　未运行任何行为、全量或 release 测试。线程握手可证明到达调用点，公开接口不暴露内部等待时刻，另以关闭通道的可观察结果验证忙时拒绝。后续获准后重点复核调度、渲染方向、回环下载及重开状态。未对 W、N 分类作验收结论。
