# B37–B41 断言强度与负例只读审计

2026-12-28 · Astra · 静态审阅，未运行测试、构建或门禁。仅新增本报告，无产品、测试或台账修改。

**106 条新增测试中，19 条优先补强，46 条有局部盲点，41 条在声明范围内已有较强对照。** 未发现整条测试无条件通过的确定证据。主要风险是局部断言在目标行为失效时仍能通过。以下反例均为静态推演，未执行变异验证，也不代表产品已出现故障。

## 范围与复核办法

以 B36 的 `3654bf5e` 为基线，逐提交比对 `native/tests/` 的新增函数、修改块和模块注册，再将五份 contracts.csv 与当前函数名、路径及行号逐条对齐。按测试去重，33 个测试主体文件，另有 5 个仅注册模块的文件。B41 按 B40 后的 10 份工作区文件取样，排除并行 B42 的 notice_rules、result_rules、task_rules 及其他批次。目标暂存差异为空。无隔离库或端口需求。

|批次与契约表|版本|变动文件|新增测试|A 优先|B 局部|C 已有对照|
|---|---|---:|---:|---:|---:|---:|
|[B37](astra-b37/contracts.csv)|f45c265e|13|24|2|12|10|
|[B38](astra-b38/contracts.csv)|513e2823|20|28|3|14|11|
|[B39](astra-b39/contracts.csv)|4b6ec185|9|22|7|7|8|
|[B40](astra-b40/contracts.csv)|b42d18a9|6|15|3|8|4|
|[B41](astra-b41/contracts.csv)|b42d18a9 后工作区|10|17|4|5|8|

修改回查包括 B37 将 timeline 放宽为同层可见，仍比较完整布尔向量；B39 将 B38-23 夹具提取为 historical_pair；B40 将 B39-01 的两次卡集比较提取为 reopened_cards，并将 B39-03 的 40 人夹具提取为 forty_artists。原有断言随当前主体一并计入，未因提取重复计数。reopened_cards 会排序，适合验证成员和重数，不能证明展示次序。

[维护台账](../../B03/circle-y123-20261218/pending-user-requirements-20261219.md)及各批迁移报告用于界定声明范围。历史运行数字未作为本次通过依据。表中 seq、规则或来源键沿用契约表，可由 ID 回查原文件行号。未重新裁决 2313 条义务、585 份原测试的整体等价性、实机速率、自动发现、代理节点治理或偏好包协议。B41 按工作区快照审阅，未作验收或发布判断。

## 需补强清单

先处理以下 19 条 A 项。每项应能区分指定错误输出与正常输出。B 项按下文逐行排入对应模块，C 项末尾为可选扩展，不计为整改要求。

|顺序|用例|应当使测试失败的对照|
|---|---|---|
|1 前台显示|B39-07、08，B40-12，B41-08、09|保留正确标题和背景卡片，只让目标详情图缺失或迟到。另让勾选往返成为无操作。|
|2 交互与筛选|B37-11、22，B38-24|重复入口、放大中换图、未知 Y 被跳过、滚动或缩窄完全无效。|
|3 调度和真实请求|B38-07，B39-17，B40-04，B41-02|移除任务标识、选错下载路径、两侧缺少通道字段、冷却截止早于当前请求。|
|4 身份与通知|B38-28，B39-10、11，B40-15|通知指向另一项，返回虚构编号或把正确数量的账号挂到错误 UID。|
|5 页级归并|B39-01、20，B41-15|折叠到错误兄弟页、写入相反裁决、按站或 URL 猜页而忽略像素。|

### 共享断言的证据边界

- `native/tests/contracts/foreground_catalog.rs::during_request` 确实在释放 GET 前检查第二个 checkpoint、running 和零回执。问题在画面判据。[gallery.rs](../../../native/src/gallery.rs#L126) 输出的 painted 只要求计数大于零，[计数位置](../../../native/src/gallery.rs#L403) 是可见卡片取得纹理。详情 ID 与 visible 文字无法单独证明对应图片已显示。建议用可区分的合成图片检查详情区域截图或公开的目标图就绪结果。保留请求屏障，给检查点读取加有界失败和进程回收。该组只能证明动作顺序，不能据此关闭实机延迟 WARNING。
- `contracts/mod.rs::gui` 取最后一个 peak 行，frame 按子串核事实。回放的 visible/absent 则按控件名精确查找，存在性不能计数。placement::order 会实际打开并逐张查看，paging::page 比完整卡序，不能把它们误判为只查首项。B41-07 的 back 会发 Escape。
- `serde_json::Value` 下标缺失得到 Null。两端相等、单边不等和只核总数都需结合字段类型、非空标识及完整归属验证。B38-22、B41-13 的 all 前已有长度或完整序列约束，未按空数组误报。
- `contracts/route_limits.rs::timeline` 逐项取布尔值并比较完整向量。B37-17/18 的窗口只有准入时刻，B37-19 已补短时拒绝，仍不能据此声称实网持续吞吐。下载回环 [respond](../../../native/tests/download.rs#L88) 只检查读到字节，未解析请求路径。
- 后续只通过公开 CLI、回环 HTTP、导出快照、真实文件和界面输出核对。对备份表的检查限定于持久化事实，不能替代用户可见行为。新增反例应先明确哪一条错误输出必须被拒绝，保留正常对照和重开检查。

## 逐项审计

定位相对 `native/tests/`，链接取审计时当前函数首行。A 表示核心条件可被错误实现绕过，B 表示主要行为已有约束但缺少局部负例、边界或身份检查，C 表示本项声明范围内未见明显弱断言。

### [B37 迁移说明](astra-test-migration-b37.md)

|编号|级别|seq / 规则 / 来源键|当前测试位置|声明范围|判据与补强动作|
|---|---|---|---|---|---|
|B37-01|B|LAT-M04-01 LAT-ADJ-10 LAT-PRIORITY|[contracts/album_sources.rs:23](../../../native/tests/contracts/album_sources.rs#L23 "qualifying_source_is_chosen_per_page_without_splitting_or_copying_siblings")|同作品三来源分镜逐页独立回退，页序与真实宽高|页键、宽高和来源文字均有检查。补 p1 三站全拒，核仅剩 p0/p10，点击原站核赢家。|
|B37-02|B|LAT-M04-01|[contracts/album_sources.rs:54](../../../native/tests/contracts/album_sources.rs#L54 "saving_a_lower_priority_version_excludes_exactly_that_page_across_sites")|低优先级版本已保存只隐藏同页，删除后严格模式重显|在盘到缺失同时切换模式。先保持宽松确认仍隐藏，再切严格确认恢复，最后恢复在盘再隐藏。|
|B37-03|C|补充|[contracts/arrival_pages.rs:19](../../../native/tests/contracts/arrival_pages.rs#L19 "every_card_in_exact_and_partial_pages_belongs_to_the_announced_batch")|39/40/41/80/81 张逐页核对所有卡片与横幅|逐页完整 ID 向量和 40/80 两侧边界齐全。可追加 0 张无入口。|
|B37-04|C|补充|[contracts/arrival_pages.rs:33](../../../native/tests/contracts/arrival_pages.rs#L33 "returning_from_each_subset_page_restores_all_card_ids_and_commits_the_watermark")|第 2–4 页往返恢复、相等水位排除和新水位重开|返回页全序列、同水位和下一水位均有对照。可加尾页不足 40 项。|
|B37-05|B|补充|[contracts/arrival_pages.rs:69](../../../native/tests/contracts/arrival_pages.rs#L69 "repeated_sources_and_an_ordinary_first_release_do_not_inflate_the_badge_or_subset")|首发、重复、部分发布混排，角标、子集和水位一致|禁止 D +1 不排除错误 D +2。枚举所有来源角标并核只有 Y +2。|
|B37-06|C|1054 LAT-ADJ-13 LAT-ADJ-14 LAT-M05-03|[contracts/failure_groups.rs:41](../../../native/tests/contracts/failure_groups.rs#L41 "late_delivery_never_displaces_the_newest_target_or_merges_a_peer_artist")|乱序同因、跨画师和分类分组，最新任务跳转与累计数|feed 逐组核数、最新任务和 UI 跳转。可补同时间戳并列。|
|B37-07|B|1054 LAT-ADJ-13 LAT-ADJ-14 LAT-M05-03|[contracts/failure_groups.rs:66](../../../native/tests/contracts/failure_groups.rs#L66 "recovery_and_recurrence_change_only_the_affected_group")|恢复后旧因、复发和其他画师独立，已完成入口消失|最后仍留画师 2。再完成任务 20，核 B04 整卡与入口消失。|
|B37-08|B|补充|[contracts/login_formats.rs:57](../../../native/tests/contracts/login_formats.rs#L57 "same_port_account_switch_and_return_preserve_the_other_uid")|17 站同口 A/B/A 轮换后重新打开凭证库|逐站轮换立即重读，后站覆盖前站仍可能通过。全部写完再逐站核两 UID，拒绝串读。|
|B37-09|C|补充|[contracts/login_formats.rs:82](../../../native/tests/contracts/login_formats.rs#L82 "unrelated_protocols_never_reach_the_verifier_or_overwrite_the_saved_grant")|17 站各拒 6 种错协议、回放及覆盖，验证器不得收到错类型|错协议、验证器禁入、回放和旧值均有断言。可补同票据重放后再开合法会话。|
|B37-10|C|781 LAT-M05-02|[contracts/restored_reader.rs:30](../../../native/tests/contracts/restored_reader.rs#L30 "a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths")|自动与手动包各自独立恢复已读和未读，原包字节不变|两种包脱离源库恢复且核原包字节。可补未结算记录排除。|
|B37-11|A|LAT-M04-05|[contracts/restored_reader.rs:79](../../../native/tests/contracts/restored_reader.rs#L79 "combined_zoom_returns_to_the_same_detail_without_a_second_download_action")|有无封面均合并查看大图，无独立重下和原始大小入口，缩小留在原图|文字存在不能证明入口唯一，最终回原图也可能中途换图。计数入口并在放大、按右键、滚动后各核当前 ID 与缩放。|
|B37-12|B|LAT-ADJ-08 LAT-M04-02|[reverse_search/resume.rs:76](../../../native/tests/reverse_search/resume.rs#L76 "every_nonempty_failure_subset_retries_only_missing_evidence_before_moving")|7 种失败集合重启仅重查失败站，三站明确空才移动且不重发|重试体逐字节正确，首轮只核路径。补首轮三次请求体和失败时目标目录为空。|
|B37-13|B|LAT-M04-02|[reverse_search/resume.rs:110](../../../native/tests/reverse_search/resume.rs#L110 "verification_on_any_source_stops_before_the_next_upload")|三站各位置核实即停，实际上传和作者证据|实际请求链精确，但 notQueried 只数长度。逐项比未访问站名及顺序，拒绝重复或已查询站。|
|B37-14|B|LAT-ADJ-07 LAT-ADJ-08 LAT-M04-03|[reverse_search/resume.rs:139](../../../native/tests/reverse_search/resume.rs#L139 "equal_pixel_ties_ignore_creation_order_and_only_exact_copies_move")|等像素逆序建文件、只发稳定代表、仅移动确定同图|b/c 同字节，上传体无法区分实际读谁。用同像素不同编码字节且仍同组的样本，核代表文件和各自移动字节。|
|B37-15|C|239 LAT-M06-02|[contracts/sustained.rs:10](../../../native/tests/contracts/sustained.rs#L10 "staggered_faults_reopen_only_the_due_port_and_leave_a_peer_site_live")|微博与 DA 的 502、超时再断连、错峰恢复及共口隔离|双站双口和两次故障的临界点完整。可补重复成功清零。|
|B37-16|C|239 LAT-M06-02|[contracts/sustained.rs:34](../../../native/tests/contracts/sustained.rs#L34 "gateway_recovery_cannot_shorten_a_longer_rate_limit_in_either_order")|429 和 502 两种顺序均保留长期限|两种顺序均核长期限前一毫秒与到期。短期限反转见 B39-15。|
|B37-17|B|93 821|[contracts/sustained.rs:66](../../../native/tests/contracts/sustained.rs#L66 "pixiv_ajax_five_minutes")|P 八口逐口五分钟 Ajax 各 188 次|188 次全 true。保留原窗口，另在后段插入距上次 1599ms 的拒绝，1600ms 应放行。|
|B37-18|B|93 821|[contracts/sustained.rs:71](../../../native/tests/contracts/sustained.rs#L71 "pixiv_batch_five_minutes")|P 八口逐口五分钟批图各 300 次|300 次全 true。另在末段加 999ms 拒绝和 1000ms 放行，确认拒绝不推迟下一次。|
|B37-19|C|93 821 LAT-M06-02|[contracts/sustained.rs:76](../../../native/tests/contracts/sustained.rs#L76 "simultaneous_eight_port_waves_do_not_share_slots_or_require_completion")|八口并发波次，两类时钟且无完成响应|八口混合时刻有拒绝和放行，能挡全放行。可加非零起点防绝对时钟取模。|
|B37-20|C|212 819 821 LAT-M06-02|[contracts/sustained.rs:97](../../../native/tests/contracts/sustained.rs#L97 "image_and_catalog_compete_for_one_clock_except_on_pixiv")|非 P 的 17 站图与目录共用每口时钟、双口错峰|17 站跨类型竞争与双口错峰明确。可补反向首发的同口连续抢占。|
|B37-21|B|LAT-ADJ-10 LAT-M04-01 LAT-PRIORITY|[contracts/version_choice.rs:31](../../../native/tests/contracts/version_choice.rs#L31 "all_eight_source_subsets_filter_before_priority_and_deduplication")|Y/P/D 全部 8 种准入组合，单卡或全拒绝|八掩码和尺寸强。补点击赢家原站及全拒后不可打开旧详情。|
|B37-22|A|LAT-ADJ-09 LAT-ADJ-10 LAT-M04-01|[contracts/version_choice.rs:62](../../../native/tests/contracts/version_choice.rs#L62 "unknown_preferred_versions_resolve_independently_and_can_reclaim_the_card")|两站未知尺寸分别补全，回退至 D 和恢复等号边界|首次观察前已把 Y 从 NULL 改为 1899，未验 Y 未知。先看双未知，再分别仅保留一个未知，核实际赢家链接和已知尺寸。|
|B37-23|C|681|[pairs_pixels/reencoding.rs:34](../../../native/tests/pairs_pixels/reencoding.rs#L34 "recompression_and_half_size_webp_keep_a_bidirectional_duplicate")|JPEG Q70、半尺寸 WebP 双向判定强同图|两种转码双向强匹配，反例见下一项。可补临界缩放比例。|
|B37-24|B|681|[pairs_pixels/reencoding.rs:53](../../../native/tests/pairs_pixels/reencoding.rs#L53 "expression_caption_crop_and_mirror_are_never_strong_duplicates")|表情、字幕、等比裁切、镜像双向不误合并|matched 为假会短路 strong。若仅要求不强合并已满足，另选已知普通相似但非强同图样本，双向断言 match 真且 strong 假。|

### [B38 迁移说明](astra-test-migration-b38.md)

|编号|级别|seq / 规则 / 来源键|当前测试位置|声明范围|判据与补强动作|
|---|---|---|---|---|---|
|B38-01|B|04-01|[contracts/dimensions/nested.rs:18](../../../native/tests/contracts/dimensions/nested.rs#L18 "a_saved_nested_exclusion_survives_global_disable_and_reactivation")|嵌套与或非，停用保存、取消重开及恢复原序列|OR 分支预期全收，恒真也能通过该分支。加宽 769 高 770 使两支皆假，重开仍须排除。|
|B38-02|B|04-01|[contracts/dimensions/nested.rs:33](../../../native/tests/contracts/dimensions/nested.rs#L33 "removing_the_nested_branch_preserves_its_sibling_then_clears_the_root")|删除整支保留同级，再清空、加回和重开|清空和加回均全收。加回后设排除一张的条件并重开，防只画空控件。|
|B38-03|C|6 GM-246|[contracts/restored_reader.rs:7](../../../native/tests/contracts/restored_reader.rs#L7 "daily_and_manual_artifacts_keep_exact_typed_tag_evidence_and_its_source")|从两种备份文件只读核对标签分类原文和来源|两种包均核分类原文和来源。可加无标签邻作防串写，未验证还原流程。|
|B38-04|B|637 83-85|[pairs_round/recovery.rs:24](../../../native/tests/pairs_round/recovery.rs#L24 "missing_pixiv_pages_hold_only_pixiv_until_the_page_list_arrives")|P 缺页期间 Y/D 放行，重复页去重，回补后仅释放 P|释放集合精确，重复 p1 未直接核唯一页数。补恢复页键集合和比较对数。|
|B38-05|B|637 83-85|[pairs_round/recovery.rs:43](../../../native/tests/pairs_round/recovery.rs#L43 "a_missing_cover_holds_siblings_only_for_the_first_site_batch")|缺封面只阻挡首次同站批次或普通单作，补图重启后重试|两个失败对仅查一对。补 2↔3 的失败和恢复结果，核已完成对未重算。|
|B38-06|C|637 615|[pairs_round/recovery.rs:62](../../../native/tests/pairs_round/recovery.rs#L62 "another_sites_unfinished_account_does_not_hold_the_healthy_first_batch")|首轮账号未齐只拦本站，完成后仅补发剩余项|对换站点、未齐时重启、齐后只发余项齐全。可加其他画师同站未齐。|
|B38-07|A|615 619 628 632|[contracts/catalog_restart.rs:40](../../../native/tests/contracts/catalog_restart.rs#L40 "each_site_can_be_the_only_remaining_request_after_a_three_site_restart")|三站分别遇 429，暂停无请求，期限到后仅恢复失败站，保留任务号|task 两端缺键也相等，首次不核 429 原因，改写两个时钟不能区分阻塞来源。逐站核非空唯一任务号、错误及冷却截止，单独放开普通时钟再查零请求。|
|B38-08|B|549|[contracts/import_selection.rs:31](../../../native/tests/contracts/import_selection.rs#L31 "a_split_uses_the_preference_at_commit_time_and_never_accumulates_selections")|两次拆分之间切换偏好，重启后核对勾选交集与重复提交|第二次拆分只比较 ID 不等，缺字段也可能通过。核正整数、UID 归属和重复拒绝前后完整选择集。|
|B38-09|C|549|[contracts/import_selection.rs:57](../../../native/tests/contracts/import_selection.rs#L57 "rejecting_or_linking_a_candidate_never_triggers_exclusive_creation")|拒绝或关联既有画师不改变两个原勾选|三种偏好均查原两人和未选对照。可补被拒 UID 不可检索为已绑定。|
|B38-10|B|681|[pairs_pixels/decoding.rs:27](../../../native/tests/pairs_pixels/decoding.rs#L27 "concurrent_lossless_formats_preserve_each_distinct_fingerprint")|并发 PNG/WebP 指纹相等、各图相互独立，固定灰度散列|PNG 与 WebP 共用同一指纹实现，仅首图固定 pHash。补横竖图独立基准、两两不同和异图比较负例。|
|B38-11|B|681 695|[pairs_pixels/decoding.rs:64](../../../native/tests/pairs_pixels/decoding.rs#L64 "rejected_content_never_poisons_a_replacement_at_the_same_path")|截断及无效内容失败后原路径恢复有效文件|非零退出也可能是崩溃。核明确解码错误、无成功载荷和有效文件恢复。|
|B38-12|B|681|[pairs_pixels/decoding.rs:6](../../../native/tests/pairs_pixels/decoding.rs#L6 "same_length_and_midpoint_do_not_identify_a_replaced_image")|相同路径、长度和中点字节下替换像素再还原|A/B/A 有差异但缺字段也可能产生不等。核三次 dHash 格式和独立预期。|
|B38-13|B|526|[reverse_search/resume.rs:41](../../../native/tests/reverse_search/resume.rs#L41 "undecided_results_survive_reopen_without_another_upload_until_explicit_resolution")|未命中与冲突同目录重开，不重传，显式解决一次，文件未动|请求只核总数，解决只核布尔值与拒绝。核冲突证据双方、请求顺序和解决后重开无待办。|
|B38-14|C|239|[contracts/route_limits.rs:29](../../../native/tests/contracts/route_limits.rs#L29 "all_ports_cooling_reopen_independently_without_shortening_a_repeated_limit")|双端口同时冷却、短回执不缩短、边界分别再准入|两口期限、重复短限和逐毫秒放行完整。可加同刻长短响应交换顺序。|
|B38-15|C|239|[contracts/route_limits.rs:49](../../../native/tests/contracts/route_limits.rs#L49 "non_rate_errors_do_not_impose_a_node_cooldown_or_cancel_an_existing_one")|五种非限流响应既不触发也不清除 429 冷却|五种响应均有基础间隔和已有冷却对照。可加到期同刻返回。|
|B38-16|B|105 D004|[contracts/similarity.rs:10](../../../native/tests/contracts/similarity.rs#L10 "cold_badge_waits_for_every_older_active_round_in_either_completion_order")|新完成轮之前的双活动轮，两种完成次序均最后才绿|最后只查 green。再核 A01 不残留活动提示，其他画师有活动时保持相应告警。|
|B38-17|B|683 302 320 83-85|[pairs_round/history.rs:28](../../../native/tests/pairs_round/history.rs#L28 "reversed_history_leaves_only_word_boundary_holes_and_retries_the_missing_page")|67 页反向历史迁移，字边界缺口、失败重启仅补一对|缺口逐对核对强，但 2200 个历史项全为 no_match，互换不可见。边界两侧放少量 match 并双向读取。|
|B38-18|C|653 R18|[contracts/dpy.rs:5](../../../native/tests/contracts/dpy.rs#L5 "strict_and_lenient_distinguish_a_missing_original_on_each_marker_platform")|三站边界与在盘、已删除原件的宽严切换|三站各核宽严切换完整顺序。可补非自有文件不排除。|
|B38-19|C|后发|[contracts/mixed_arrivals.rs:13](../../../native/tests/contracts/mixed_arrivals.rs#L13 "badge_and_banner_open_the_same_mixed_source_set_without_acknowledging")|多站合并徽标与横幅打开相同作品，退出不确认|同库两入口依次核三张完整列表，第二次还能看见。可反序再走一次。|
|B38-20|C|后发|[contracts/mixed_arrivals.rs:26](../../../native/tests/contracts/mixed_arrivals.rs#L26 "both_acknowledgement_routes_use_the_latest_release_across_sites")|两种确认入口均取多站最高水位，早于、等于、晚于|两种确认入口均核 119/120/121 和双入口结果。可补其他画师独立水位。|
|B38-21|C|后发|[contracts/mixed_arrivals.rs:41](../../../native/tests/contracts/mixed_arrivals.rs#L41 "an_unreleased_site_cannot_leak_into_the_source_list_or_advance_the_receipt")|候选和门禁等待不进入来源集合，放行后独立提示|两种隐藏态、确认和晚释放均有精确集合。可补相同水位的晚释放。|
|B38-22|C|性能诊断|[contracts/diagnostics.rs:13](../../../native/tests/contracts/diagnostics.rs#L13 "diagnostics_bound_both_histories_and_drop_inline_secrets_before_export")|199/200/201 条双历史上限、倒序、嵌套敏感字段与内联凭证排除|两数组先核完整时间序列再 all，非空有保证。可补无敏感值的正常消息保留。|
|B38-23|B|hist-backfill-3/4|[pairs_round/history.rs:7](../../../native/tests/pairs_round/history.rs#L7 "historical_matches_wait_for_both_covers_and_verify_only_cross_site_once")|历史命中缺封面不提前复核，跨站补齐一次，同站始终跳过|verified 计数不证明实际裁决。按站核目标对、裁决及下轮未重写，参照 B39-18。|
|B38-24|A|650 651 664 746|[contracts/layout.rs:303](../../../native/tests/contracts/layout.rs#L303 "both_layouts_keep_the_second_page_through_scroll_resize_and_return")|双布局滚动、缩窄、恢复，逐卡核对第二页位置尺寸|只比较起终点。滚动、缩窄全被忽略也能回到相同几何。分段取非零偏移、窄屏重排及布局差异，再验复原。|
|B38-25|B|画师面板|[contracts/lookup.rs:27](../../../native/tests/contracts/lookup.rs#L27 "artist_drawer_has_no_local_import_action_through_search_reset_and_theme_change")|切主题后按别名、UID、作品号、链接搜索与重置，无本地目录导入|命中人可见和选中交集为零不能排除其他未选人混入。核完整结果、无命中和重置恢复。|
|B38-26|B|R02|[contracts/chronology.rs:9](../../../native/tests/contracts/chronology.rs#L9 "fallback_date_and_click_target_switch_together_as_each_site_disappears")|Y、P 依次失效，顺序与 P、D 实际点击链接同步变化|第二轮只核首项和 D 链接。补 P 失效入口不可点、余下两项全序及全部失效场景。|
|B38-27|C|phase6|[contracts/route_limits.rs:115](../../../native/tests/contracts/route_limits.rs#L115 "a_limited_supplement_never_delays_the_other_site_on_the_same_physical_port")|G/R34 同物理端口双向独立冷却，Y 同时放行，毫秒边界回归|双向同口跨站与精确到期均有断言。可补双站错峰都冷却。|
|B38-28|A|phase4|[reverse_search/resume.rs:8](../../../native/tests/reverse_search/resume.rs#L8 "retry_changes_the_notice_kind_without_losing_or_duplicating_its_target")|同图失败两次只一张通知，重试转未核实后批次与图片目标一致|id/batchId 直接与 JSON 下标比，双方缺失可相等，单样本无法识别错指。先核有效 ID，加入第二文件或批次并逐一定位。|

### [B39 迁移说明](astra-test-migration-b39.md)

|编号|级别|seq / 规则 / 来源键|当前测试位置|声明范围|判据与补强动作|
|---|---|---|---|---|---|
|B39-01|A|hist-backfill-2|[contracts/album_sources.rs:90](../../../native/tests/contracts/album_sources.rs#L90 "historical_gallery_links_fold_only_the_linked_pixiv_page_and_keep_manual_exceptions")|既有页级证据下 G/R34 归入 P 的 p1，手动分离、兄弟页及旧编号保留|折叠后剩余卡相同不能区分归到 p0 或 p1。只解除 p1 的一条关联，核对应来源重现，逐页检查关联出处和手工例外。|
|B39-02|C|821|[contracts/catalog.rs:310](../../../native/tests/contracts/catalog.rs#L310 "pixiv_profile_uses_the_response_deadline_without_replaying_a_limited_lookup")|P 用户目录真实回环 HTTP 429，默认 60 秒与显式 9 秒，重开不重放|实际 429、默认与显式期限、重开快照和空监听器均有断言。可补到期后一次成功。|
|B39-03|B|631|[contracts/catalog.rs:338](../../../native/tests/contracts/catalog.rs#L338 "a_forty_artist_rescan_rechecks_selection_before_claiming_the_next_slot")|40 人重扫断点切换 1→40→2，逐次检查请求及完成数|tags 子串及累计数不足以排除错人。解析完整参数，逐步比较 40 人任务映射及已完成集合。|
|B39-04|C|04-01|[contracts/dimensions/editor.rs:140](../../../native/tests/contracts/dimensions/editor.rs#L140 "cancelling_a_dirty_filter_does_not_overwrite_the_external_replacement")|另一窗口采用新偏好，取消原草稿后重开仍用新值|外部窗口、取消和重开结果齐全。可补相同值关闭无写，参照 B41-11。|
|B39-05|C|04-01|[contracts/dimensions/editor.rs:147](../../../native/tests/contracts/dimensions/editor.rs#L147 "applying_after_an_external_change_uses_the_entire_local_draft")|外部替换后应用原草稿，重开切轴仍保留原像素值|保存后重开与切轴区分两种阈值。可加外部提交另一轴。|
|B39-06|C|04-01|[contracts/dimensions/editor.rs:154](../../../native/tests/contracts/dimensions/editor.rs#L154 "a_hidden_dirty_exclusion_survives_reactivation_before_apply")|未提交反选在关闭及恢复总开关后保存，两种轴重开核序|两轴反选的开关往返与保存重开齐全。可补中途取消。|
|B39-07|A|P25-02/746|[contracts/foreground_catalog.rs:315](../../../native/tests/contracts/foreground_catalog.rs#L315 "cached_detail_and_its_neighbor_paint_before_the_catalog_response")|目录 GET 未返回时第二页详情及邻图已绘制|GET 在途与 42 的详情状态成立，41/42 纹理未证。各停一帧核对应图像，加入仅邻图缺失对照。|
|B39-08|A|P25-02|[contracts/foreground_catalog.rs:321](../../../native/tests/contracts/foreground_catalog.rs#L321 "cached_page_survives_selection_and_detail_round_trips_while_rescan_is_held")|重扫 GET 未返回时勾选往返、详情与翻页，结束仅一份回执|两次 toggle 均无效仍可到第二页。第一次后核选择和列表变化，恢复后核原集合，再核详情实际画面与唯一回执。|
|B39-09|B|551|[contracts/identity.rs:330](../../../native/tests/contracts/identity.rs#L330 "existing_owner_bindings_are_not_detached_when_the_candidate_is_already_linked")|已挂靠的手工和自动 P 不被重复拆出，拒绝后快照与候选保留|拒绝、差异为空和 UID 有检查。核明确占用原因、候选状态和既有账号来源未变。|
|B39-10|A|551|[contracts/identity.rs:341](../../../native/tests/contracts/identity.rs#L341 "a_new_person_leaves_the_original_catalog_social_and_pixiv_accounts_in_place")|显式拆出 Y/D/P 后原目录、手工 P 和社交账号仍可定位|只验新增数量及旧账号搜索。错站或错 UID 的新账号可漏过。逐站核 812、新主 ID、候选消费和旧主无新增。|
|B39-11|A|549/551 延伸|[contracts/identity.rs:363](../../../native/tests/contracts/identity.rs#L363 "unresolved_personal_name_blocks_separation_without_consuming_the_candidate")|空白姓名拒绝建档，补名后原候选可继续|补名成功仅 is_number。核正整数对应新账号、Recovered 当前名和 P/812 归属，重放拒绝。|
|B39-12|C|549|[contracts/identity.rs:374](../../../native/tests/contracts/identity.rs#L374 "a_fileless_catalog_split_initializes_the_name_and_leaves_the_next_candidate_pending")|无图 Y 的标准名和账号一致，不建目录，旁支仍能单独裁决|账号、标准名、无目录和旁支独立裁决均有证据。可加主候选重放。|
|B39-13|C|代理传输故障|[contracts/route_limits.rs:305](../../../native/tests/contracts/route_limits.rs#L305 "consecutive_transport_faults_isolate_only_the_affected_proxy")|超时、断连及网关连续错误仅冻结本出口，精确到期和后续限速|组合错误、异站异口、直连和冷却后间隔均有拒放对照。可加同刻错误。|
|B39-14|C|代理传输故障/239|[contracts/route_limits.rs:317](../../../native/tests/contracts/route_limits.rs#L317 "a_success_or_origin_refusal_interrupts_the_proxy_fault_streak")|成功或源站拒绝中断故障串，直连不受代理惩罚|四种打断与直连有对照，连续故障见上一条。可加打断后重新累计两次。|
|B39-15|C|239 延伸|[contracts/route_limits.rs:330](../../../native/tests/contracts/route_limits.rs#L330 "overlapping_gateway_and_rate_limits_keep_the_later_deadline_on_each_port")|固定口和候选口 429 与 502 重叠取较晚截止，其他站口放行|长短期限两侧和其他站口都核。可再交换错误顺序。|
|B39-16|B|dedup-step2|[originals/mod.rs:236](../../../native/tests/originals/mod.rs#L236 "original_digest_belongs_only_to_the_latest_clicked_page_version")|落盘字节匹配独立摘要，仅所点 p0/p1/p2 最新版本获得 MD5|固定摘要和最新页精确。补有旧摘要的兄弟页保持原值，以及失败下载不写入。|
|B39-17|A|dedup-step2|[originals/mod.rs:243](../../../native/tests/originals/mod.rs#L243 "a_completed_lossy_download_cannot_supply_an_original_digest")|已完成等尺寸有损替代图不写原件摘要|响应器不分路径，误取 full.png 仍可收到 JPEG。分别记录路径并返回不同内容，核只请求 full.jpg、字节一致且原件摘要未写。|
|B39-18|B|hist-backfill-3|[pairs_round/history.rs:85](../../../native/tests/pairs_round/history.rs#L85 "a_visual_rejection_is_final_even_when_the_historical_match_remains_related")|历史命中区分同图与差分，反转输入后仍复用裁决并保留关联|裁决和关联有核，第二轮仅 verified=0。补 compared=0、唯一目标对和原裁决时间不变。|
|B39-19|B|hist-backfill-4 延伸|[pairs_round/history.rs:105](../../../native/tests/pairs_round/history.rs#L105 "a_corrupt_history_cover_can_be_replaced_without_losing_the_match")|任一侧损坏不落裁决，补图只复核一次|修复后只统计 strong_dup 总数。核具体两端键、related 仍在、第三轮记录保持。|
|B39-20|A|hist-backfill-3|[pairs_round/history.rs:123](../../../native/tests/pairs_round/history.rs#L123 "overlapping_secondary_sources_disqualify_a_historical_cross_site_hit")|副来源重叠禁止强合并，确认失效后允许|允许分支只数一条，not_dup 也满足。核唯一目标对的 strong_dup，禁止分支原相似关系保留。|
|B39-21|B|551|[reconciliation/mod.rs:303](../../../native/tests/reconciliation/mod.rs#L303 "incomplete_credit_preserves_the_multi_account_owner_and_tier_three_package")|无完整署名时连续同步保留五个账号、三级目录原件和配套包|五个 active 总数允许换绑。逐个比站、UID、来源、证据与原主，核无多余配套包。|
|B39-22|B|hist-backfill-1|[reconciliation/mod.rs:338](../../../native/tests/reconciliation/mod.rs#L338 "a_missing_historical_original_cannot_supply_a_version_digest_on_rescan")|历史原件缺失时同步标记缺失，不以旧回执填充版本摘要|缺文件与空摘要成立。加同回执文件仍在的对照，按同步契约核结果，确认旧回执确实含摘要。|

### [B40 迁移说明](astra-test-migration-b40.md)

|编号|级别|seq / 规则 / 来源键|当前测试位置|声明范围|判据与补强动作|
|---|---|---|---|---|---|
|B40-01|C|940:147 940:179|[contracts/album_sources.rs:120](../../../native/tests/contracts/album_sources.rs#L120 "unresolved_short_links_and_site_aliases_do_not_absorb_album_pages")|短链及 Y/D 别名独立，重开保留三页和来源原串|逐串核来源且两次完整卡集。可加已解析的有效关联作对照，避免推断解析能力。|
|B40-02|B|F331:172|[contracts/album_sources.rs:143](../../../native/tests/contracts/album_sources.rs#L143 "a_status_without_a_photo_number_does_not_choose_a_sibling")|无 photo 序号的 Y 回链与两张推文图片均独立|无序号负例有效。补相同状态号带有效 photo 序号和越界号，分别检查对应页与邻页。|
|B40-03|B|F099:148 F462:90|[contracts/catalog.rs:372](../../../native/tests/contracts/catalog.rs#L372 "live_selection_claims_the_first_released_slot_in_the_same_rescan")|40 人同轮占满四个 Y 请求，切换后下一位为 40，前五项各一次|逐行按是否已服务核次数，但重复行替代漏人仍可能满足。先核 1–40 唯一，未服务者明确待处理。|
|B40-04|A|F256:291|[contracts/catalog.rs:413](../../../native/tests/contracts/catalog.rs#L413 "origin_errors_leave_the_next_catalog_owner_eligible_on_the_same_route")|401/403/404/500 不冻结同路下一人|lane 缺键可两空相等，接收第二条的时刻不能证明它在错误后才发出。核非空同路、请求起止顺序及后续同路新批可用。|
|B40-05|B|F256:224 F256:273|[contracts/catalog.rs:438](../../../native/tests/contracts/catalog.rs#L438 "a_rate_limited_route_defers_even_a_newly_selected_peer_across_reopen")|429 后改选同路另一人，重开仍无请求|冷却与零拨号明确。核改选确实生效，第二人任务存在且到期优先恢复。|
|B40-06|B|F303:140 F303:273|[contracts/catalog/proxy_routes.rs:34](../../../native/tests/contracts/catalog/proxy_routes.rs#L34 "repeated_proxy_tunnel_failures_cool_only_the_faulting_listener")|两次 CONNECT 故障后冷却该端口，显式另选端口仍可连接|端口实连与冷却强，lane 不等可单边缺失。核两侧有效键和端口对应，冷却结束再试原口。|
|B40-07|C|F260:223 F256:273|[contracts/catalog/proxy_routes.rs:59](../../../native/tests/contracts/catalog/proxy_routes.rs#L59 "a_live_listener_cannot_replace_a_disabled_unbound_or_reserved_route")|禁用、未绑定和违反固定端口规则均无连接和任务|错配、禁用、固定口均核错误、空队列和静默。合法代理对照见上一项。|
|B40-08|B|F024:128 84H:195|[contracts/dimensions/combined.rs:99](../../../native/tests/contracts/dimensions/combined.rs#L99 "rejected_filter_write_never_publishes_half_a_settings_change")|标签或分辨率保存失败，两值回滚，重开后可重试|两个触发器均核旧结果及重试。补失败后立即读取两项原值、失败信号和无局部提交，防只靠等价筛选结果。|
|B40-09|C|F024:102|[contracts/dimensions/combined.rs:113](../../../native/tests/contracts/dimensions/combined.rs#L113 "closed_drawer_receives_the_new_list_and_axis_without_an_explicit_refresh")|提交首帧关窗，空闲后详情与重开名单一致|关窗首帧和空闲后详情、重开相符。可补空闲前不得短显混合值。|
|B40-10|C|F024:80 84U:161|[contracts/dimensions/combined.rs:127](../../../native/tests/contracts/dimensions/combined.rs#L127 "cancelling_a_stale_two_field_draft_keeps_both_external_values")|另一窗口读取外部提交，本地保留两项草稿，取消不覆盖|双窗口草稿、取消和重开有对照。补分段核本地最后帧，防早期 panel=None 命中。|
|B40-11|B|F039:51 F039:153|[contracts/foreground_catalog.rs:329](../../../native/tests/contracts/foreground_catalog.rs#L329 "similarity_jumps_stay_interactive_while_the_catalog_is_waiting")|目录响应未放行时完成相似详情往返|相似往返文字和最终 ID 有效。中途单独核 2 的图像、相似关系和回到 1 后的图像。|
|B40-12|A|F039:103 F462:7|[contracts/foreground_catalog.rs:337](../../../native/tests/contracts/foreground_catalog.rs#L337 "leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor")|切走旧详情后尾页及邻图可画出|121→122→121 只验文字和终态。逐帧核内容，旧图延迟到达不得覆盖目标。|
|B40-13|B|F039:51|[contracts/foreground_catalog.rs:346](../../../native/tests/contracts/foreground_catalog.rs#L346 "cancelling_a_marker_prompt_during_rescan_restores_page_navigation")|重扫未返回时取消标记确认后翻页进详情|取消后能翻页，但未核标记未写。重开比标记前后值，同库另做确认可写对照。|
|B40-14|B|F180:143 F180:185|[contracts/identity.rs:396](../../../native/tests/contracts/identity.rs#L396 "two_same_name_credits_keep_distinct_owners_and_the_manual_catalog_account")|同名两人两种显式拆分次序，原主手工账号、社交账号及选中保持|新旧归属有核，重复拆分仅失败码。核拒绝前后无孤儿画师及完整选择集，避免多选漏报。|
|B40-15|A|F179:41 F179:51|[contracts/identity.rs:428](../../../native/tests/contracts/identity.rs#L428 "reviewing_a_new_persons_pixiv_candidates_never_confirms_a_competing_uid")|拆分后双 P 候选留待审核，单 P 显式确认后归新人|单候选只数 P 账号，错 UID 也能过。核 9368614 仅归新人且原主无该号，双候选均未绑定。|

### [B41 迁移说明](astra-test-migration-b41.md)

|编号|级别|seq / 规则 / 来源键|当前测试位置|声明范围|判据与补强动作|
|---|---|---|---|---|---|
|B41-01|C|F462:90 F099:148|[contracts/catalog.rs:461](../../../native/tests/contracts/catalog.rs#L461 "live_reselection_drains_all_forty_owners_once_in_one_rescan")|同轮第5位接纳40号，40个标签各请求一次，全部完成并重读监控|40 个唯一标签、完整画师序列、第五位和监控一致。可补第 40 次后监听器静默。|
|B41-02|A|F303:273 F303:140|[contracts/catalog/proxy_routes.rs:78](../../../native/tests/contracts/catalog/proxy_routes.rs#L78 "weibo_quarantine_does_not_disable_deviantart_on_the_same_listener")|同监听器微博连续两次CONNECT失败后DA仍独立发起首次连接|cool>0 可能已经过期，lane 不等可能缺键。核微博截止相对 end 为 15000ms，DA 启动仍在窗内，再试微博无拨号。|
|B41-03|C|F256:273 F256:339|[contracts/catalog/proxy_routes.rs:107](../../../native/tests/contracts/catalog/proxy_routes.rs#L107 "disabling_a_failed_proxy_prevents_retry_even_with_a_live_alternate")|显式路由在重试前被禁用，拒绝请求，监控不变且不碰备用口|撤销、拒绝、监控不变及两口静默完整。可补重新启用后恢复一次。|
|B41-04|B|F180:185 F179:41|[contracts/identity.rs:463](../../../native/tests/contracts/identity.rs#L463 "a_new_catalog_artist_cannot_take_over_a_shared_pixiv_uid")|新人确认已被占用的P被拒，原手工或自动归属不变，候选仍待审|差异为空和候选指向有效。再核占用错误、原主 P/812 来源和唯一 pending 行。|
|B41-05|C|F331:172|[contracts/album_sources.rs:156](../../../native/tests/contracts/album_sources.rs#L156 "recorded_non_pixiv_pairs_spare_the_sibling_and_reopen_after_separation")|五种非P组合按已有同图裁决归并，邻图保留，手工分离后恢复|五组赢家和手工分离前后完整卡集。可补交换其余组合的左右顺序。|
|B41-06|C|940:70 940:88 940:106 940:124|[contracts/album_sources.rs:178](../../../native/tests/contracts/album_sources.rs#L178 "archived_url_forms_survive_reopening_with_their_exact_page_and_size")|已分配页号的三种链接逐页筛选，核对原站跳转、原串、尺寸和页键|预分配页的链接、尺寸、详情和快照逐键对应。自动 URL 推页另案。|
|B41-07|C|84U:130|[contracts/hotkeys/preview.rs:158](../../../native/tests/contracts/hotkeys/preview.rs#L158 "conflicting_close_binding_cannot_replace_the_saved_preview_controls")|关闭键与左右任一方向重复时显示冲突、无保存入口，重开仍可使用旧键|左右冲突、无法保存、旧方向及 Escape 均实走。可补改为合法键后冲突解除。|
|B41-08|A|F039:51 F039:103|[contracts/foreground_catalog.rs:354](../../../native/tests/contracts/foreground_catalog.rs#L354 "leaving_a_similarity_result_allows_page_and_detail_changes_before_network_completion")|目录请求在途时从相似图退出并翻页，邻图先完成绘制|相似返回与 42 状态有核。分别核 2、41、42 实图在放行前可见，缺失 42 时不能误认。|
|B41-09|A|F039:103 F462:7|[contracts/foreground_catalog.rs:364](../../../native/tests/contracts/foreground_catalog.rs#L364 "returning_to_the_first_page_reloads_the_similarity_target_while_catalog_is_held")|目录请求在途时切换两页详情后回首页，相似目标先绘制|回首页后的相似目标仅凭文字和卡片绘制。核 81→1→2 实图，迟到旧页不能覆盖。|
|B41-10|C|84H:74 F024:102|[contracts/dimensions/combined.rs:148](../../../native/tests/contracts/dimensions/combined.rs#L148 "snapshots_before_and_after_filter_commit_restore_distinct_complete_views")|完整数据库快照恢复保存前后两组筛选，核名单、方向、精确阈值及详情|前后快照均验精确筛选值、名单和详情。可补损坏包恢复失败保持原偏好。|
|B41-11|B|F024:80 84U:203|[contracts/dimensions/combined.rs:175](../../../native/tests/contracts/dimensions/combined.rs#L175 "closing_an_unchanged_editor_after_external_commit_emits_no_preference_write")|外部提交后关闭未改筛选，另一窗口立即读取，审计两键无重复写入|触发器仅记 INSERT/UPDATE。补 DELETE 和两键最终原值，另在副本上真写一次证明记录器生效。|
|B41-12|C|F260:189 F260:223|[contracts/catalog/proxy_routes.rs:128](../../../native/tests/contracts/catalog/proxy_routes.rs#L128 "one_revoked_listener_prevents_partial_dispatch_in_either_argument_order")|启用与停用端口混合提交，正反序均整批拒绝且零连接|混排双向拒绝、无任务和双口静默齐全。可补全启用的同批正例。|
|B41-13|B|F099:148|[contracts/catalog/admissions.rs:256](../../../native/tests/contracts/catalog/admissions.rs#L256 "reselected_d_owner_finishes_while_all_y_slots_are_still_busy")|Y和D各占四槽，仅释放D，改选尾部D先完成，Y仍在途|首八条只数站别，最终只数完成。按站和画师核唯一八个在途、D10 插队、两条剩余任务精确身份。|
|B41-14|C|F180:34 F180:143 F179:41|[contracts/import_selection.rs:73](../../../native/tests/contracts/import_selection.rs#L73 "catalog_split_carries_only_the_chosen_credit_into_the_new_fetch_scope")|显式拆分Y或D后核目录署名证据、抓取范围、原主手工与社交账号及旁支待审|新主账号、署名 JSON、范围、总数、旧主和旁支均已核。可补同 UID 异站对照。|
|B41-15|A|F331:172 F332:89|[pairs_round/history.rs:138](../../../native/tests/pairs_round/history.rs#L138 "a_gallery_cover_matches_only_its_pixiv_sibling_and_is_not_reverified")|G或R34封面与P两页逐对比较，自动产生唯一正确强同图页，下一轮不重复比较|站点、URL 页和像素同步改变，按站猜页也能过。每站固定无页提示 URL，交换两页像素，逐对核唯一强匹配随像素移动。|
|B41-16|B|F332:205 F331:172|[pairs_round/history.rs:172](../../../native/tests/pairs_round/history.rs#L172 "a_manual_decision_during_the_missing_cover_gap_stops_automatic_reconciliation")|缺封面期间手工分离，补齐后两轮保持分离和原相似关系|手工裁决只数类型及总数。两轮逐次核画师、两端作品页键和时间未变。|
|B41-17|B|F480:36 F480:206 F256:224|[contracts/catalog/proxy_routes.rs:154](../../../native/tests/contracts/catalog/proxy_routes.rs#L154 "a_persisted_rate_limit_spares_the_other_site_on_the_same_endpoint")|同一回环端点Y和D互换429来源，下一批仅另一站发请求|第一条请求未验路径，下一批按数组位置认人。核首站及标签、120 秒期限、两批站和账号映射、失败站无重发。|
