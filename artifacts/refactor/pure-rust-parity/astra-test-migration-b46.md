# B46 · B37–B41 的 46 项 B 类断言加固

2026-12-28 · 已完成测试修改，行为未验收，未发布。

[原审计](audit-b37-b41-weak-assertions.md)中的 B 类按批次为 12、14、7、8、5 项。沿用原 46 个测试入口，修改 24 个测试文件，新增目录回执与账号占用检查两个子模块。[范围清单](scope-b46.txt)按既有格式列出 26 个 Rust 路径及字节数。未改产品代码、生产数据或启动服务，未暂存和提交。

## 逐项对照

下表记录预期行为，序号和规则标识沿用原审计。链接定位到本轮工作区，两个 Pixiv 长窗口共用 window 断言。

|审计项|原规则或来源|新增反例及边界|
|---|---|---|
|[B37-01](../../../native/tests/contracts/album_sources.rs#L23 "qualifying_source_is_chosen_per_page_without_splitting_or_copying_siblings")|LAT-M04-01 LAT-ADJ-10 LAT-PRIORITY|点击 p0、p1、p10 的实际赢家并核对外链。p1 三站均低于阈值时只剩 p0、p10，下一张直达 p10。|
|[B37-02](../../../native/tests/contracts/album_sources.rs#L65 "saving_a_lower_priority_version_excludes_exactly_that_page_across_sites")|LAT-M04-01|本地文件消失后保持宽松模式仍隐藏 p1，切严格重显，再恢复在盘后仅隐藏 p1。|
|[B37-05](../../../native/tests/contracts/arrival_pages.rs#L69 "repeated_sources_and_an_ordinary_first_release_do_not_inflate_the_badge_or_subset")|补充|对五条首站记录穷举 Y、P、D、混合新站的 0–5 角标，要求 Y +2 唯一。保留子集和水位检查。|
|[B37-07](../../../native/tests/contracts/failure_groups.rs#L66 "recovery_and_recurrence_change_only_the_affected_group")|1054 LAT-ADJ-13 LAT-ADJ-14 LAT-M05-03|完成最后一个任务 20 后重读，B04 卡、抓取失败标题和查看任务入口均消失。|
|[B37-08](../../../native/tests/contracts/login_formats.rs#L57 "same_port_account_switch_and_return_preserve_the_other_uid")|补充|所有站写完后统一重开，逐站核对 47、48 的正向内容并交叉拒绝另一 UID。|
|[B37-12](../../../native/tests/reverse_search/resume.rs#L113 "every_nonempty_failure_subset_retries_only_missing_evidence_before_moving")|LAT-ADJ-08 LAT-M04-02|七种失败组合均检查首轮三个请求体和路径，重试前目标目录不得有文件。|
|[B37-13](../../../native/tests/reverse_search/resume.rs#L150 "verification_on_any_source_stops_before_the_next_upload")|LAT-M04-02|按停止位置比较未查站的完整有序对象及停止原因，包括空尾部。|
|[B37-14](../../../native/tests/reverse_search/resume.rs#L181 "equal_pixel_ties_ignore_creation_order_and_only_exact_copies_move")|LAT-ADJ-07 LAT-ADJ-08 LAT-M04-03|同像素 RGB、RGBA 编码字节不同，逆序创建也仅上传 b，两份移动结果按原文件逐字节比较。|
|[B37-17](../../../native/tests/contracts/sustained.rs#L72 "pixiv_ajax_five_minutes")|93 821|八口各保留 188 次 Ajax，末次后 1599 ms 拒绝、1600 ms 放行。|
|[B37-18](../../../native/tests/contracts/sustained.rs#L77 "pixiv_batch_five_minutes")|93 821|八口各保留 300 次批图，末次后 999 ms 拒绝、1000 ms 放行。|
|[B37-21](../../../native/tests/contracts/version_choice.rs#L31 "all_eight_source_subsets_filter_before_priority_and_deduplication")|LAT-ADJ-10 LAT-M04-01 LAT-PRIORITY|七个非空掩码核赢家链接，全拒时按打开键检查空页、无详情及无下载入口。|
|[B37-24](../../../native/tests/pairs_pixels/reencoding.rs#L53 "expression_caption_crop_and_mirror_are_never_strong_duplicates")|681|在原四类差分外加入局部色块，双向要求普通相似命中且强同图为假。|
|[B38-01](../../../native/tests/contracts/dimensions/nested.rs#L18 "a_saved_nested_exclusion_survives_global_disable_and_reactivation")|04-01|保留原五张并加 769×770 第六张，使 OR 两支皆假。禁用、取消、再启用后比完整顺序。|
|[B38-02](../../../native/tests/contracts/dimensions/nested.rs#L35 "removing_the_nested_branch_preserves_its_sibling_then_clears_the_root")|04-01|重新添加条件后设零上限，重开全拒，再令四张尺寸未知，仅排除已知尺寸的一张，删除后恢复。|
|[B38-04](../../../native/tests/pairs_round/recovery.rs#L25 "missing_pixiv_pages_hold_only_pixiv_until_the_page_list_arrives")|637 83-85|重复 p1 后核四页、六对、一对复用、五对实比及零失败，分别查 p0、p1 的结果。|
|[B38-05](../../../native/tests/pairs_round/recovery.rs#L52 "a_missing_cover_holds_siblings_only_for_the_first_site_batch")|637 83-85|另一失败对 2↔3 补图后转为命中，重试只比两对并复用一对。|
|[B38-08](../../../native/tests/contracts/import_selection.rs#L31 "a_split_uses_the_preference_at_commit_time_and_never_accumulates_selections")|549|两个新 ID 均须超过原有上界，核 P/812、813 唯一归属及重复拆分前后完整选择集。|
|[B38-10](../../../native/tests/pairs_pixels/decoding.rs#L29 "concurrent_lossless_formats_preserve_each_distinct_fingerprint")|681|保留三幅原样本，增加反向竖图。核横竖梯度 dHash、各图均值及指纹互异、异图双向拒绝。|
|[B38-11](../../../native/tests/pairs_pixels/decoding.rs#L78 "rejected_content_never_poisons_a_replacement_at_the_same_path")|681 695|截断或不支持格式要求正常错误退出、空标准输出及分类诊断，再写有效内容恢复。|
|[B38-12](../../../native/tests/pairs_pixels/decoding.rs#L6 "same_length_and_midpoint_do_not_identify_a_replaced_image")|681|同路径等长且中点相同的 A/B/A 采用平坦公共中心行，四段 dHash 均须依次全零、全一、全零。|
|[B38-13](../../../native/tests/reverse_search/resume.rs#L61 "undecided_results_survive_reopen_without_another_upload_until_explicit_resolution")|526|核冲突双方作品、作者及核实状态，逐项比较上传与查证请求。解决后旧批不可读，批次和通知均空。|
|[B38-16](../../../native/tests/contracts/similarity.rs#L10 "cold_badge_waits_for_every_older_active_round_in_either_completion_order")|105 D004|两种完成顺序都核冷启动无 A01，再加入另一活动画师，只有该画师报告 running。|
|[B38-17](../../../native/tests/pairs_round/history.rs#L43 "reversed_history_leaves_only_word_boundary_holes_and_retries_the_missing_page")|683 302 320 83-85|67 页反向历史在 31/32、63/64 置四个命中，双向读取并核相邻非命中。2196 个映射负对加四个稀疏正对共复用 2200 对。|
|[B38-23](../../../native/tests/pairs_round/history.rs#L14 "historical_matches_wait_for_both_covers_and_verify_only_cross_site_once")|hist-backfill-3/4|缺图和同站均无裁决，跨站补齐后唯一强同图记录的画师、两端、空页键和时间跨轮保持。|
|[B38-25](../../../native/tests/contracts/lookup.rs#L27 "artist_drawer_has_no_local_import_action_through_search_reset_and_theme_change")|画师面板|主题切换后四种搜索均核唯一结果、其余未选人缺席和已选交集。重置恢复全体并增加无命中。|
|[B38-26](../../../native/tests/contracts/chronology.rs#L9 "fallback_date_and_click_target_switch_together_as_each_site_disappears")|R02|P 失效后核无旧入口及三张全序。全部来源失效时作品保留在末位，来源为空且无旧链接。|
|[B39-03](../../../native/tests/contracts/catalog.rs#L339 "a_forty_artist_rescan_rechecks_selection_before_claiming_the_next_slot")|631|逐次比较完整请求路径、40 人唯一任务映射、累计完成集合与未服务状态。|
|[B39-09](../../../native/tests/contracts/identity.rs#L321 "existing_owner_bindings_are_not_detached_when_the_candidate_is_already_linked")|551|两种来源的占用拒绝必须明确报错，保留唯一待审人、P/812 原归属和来源，导出无差异。|
|[B39-16](../../../native/tests/originals/mod.rs#L255 "original_digest_belongs_only_to_the_latest_clicked_page_version")|dedup-step2|逐页下载保留兄弟旧摘要，损坏下载失败时同页两版均不得写摘要。|
|[B39-18](../../../native/tests/pairs_round/history.rs#L111 "a_visual_rejection_is_final_even_when_the_historical_match_remains_related")|hist-backfill-3|反转输入后复核和比较均为零，唯一裁决、两端键、时间及关联保持。|
|[B39-19](../../../native/tests/pairs_round/history.rs#L135 "a_corrupt_history_cover_can_be_replaced_without_losing_the_match")|hist-backfill-4 延伸|任一侧损坏后修复，检查唯一强同图的两端、关联及第三轮时间，禁止重比。|
|[B39-21](../../../native/tests/reconciliation/mod.rs#L303 "incomplete_credit_preserves_the_multi_account_owner_and_tier_three_package")|551|连续同步比五个账号的原主、平台、UID、来源、证据和状态。递归核对配套文件只有预期路径。|
|[B39-22](../../../native/tests/reconciliation/mod.rs#L356 "a_missing_historical_original_cannot_supply_a_version_digest_on_rescan")|hist-backfill-1|先证实旧回执含 32 位十六进制摘要且与原版本相同。清空版本摘要后，同一文件在盘与缺失各同步一次，两次均不得复制回执摘要。|
|[B40-02](../../../native/tests/contracts/album_sources.rs#L178 "a_status_without_a_photo_number_does_not_choose_a_sibling")|F331:172|同状态无序号、有效 1/2、越界 3 的裸链接均不自行折叠。分别写入有效页的同图裁决，核另一张始终独立。|
|[B40-03](../../../native/tests/contracts/catalog.rs#L372 "live_selection_claims_the_first_released_slot_in_the_same_rescan")|F099:148 F462:90|验证 40 人和任务号一一对应，仅 1–4、40 完成，其他均排队且零请求。|
|[B40-05](../../../native/tests/contracts/catalog.rs#L433 "a_rate_limited_route_defers_even_a_newly_selected_peer_across_reopen")|F256:224 F256:273|429 后核选择集和第二人排队状态。模拟期限已到，重开同批仅给一个名额，第二人原任务优先完成。|
|[B40-06](../../../native/tests/contracts/catalog/proxy_routes.rs#L34 "repeated_proxy_tunnel_failures_cool_only_the_faulting_listener")|F303:140 F303:273|两个通道键均须对应实际监听端口，冷却到期后原端口可再次建立 CONNECT 请求。|
|[B40-08](../../../native/tests/contracts/dimensions/combined.rs#L105 "rejected_filter_write_never_publishes_half_a_settings_change")|F024:128 84H:195|任一键拒写时核失败状态和触发器诊断，立即读取两项原文。解除故障后两键均须改变。|
|[B40-11](../../../native/tests/contracts/foreground_catalog.rs#L389 "similarity_jumps_stay_interactive_while_the_catalog_is_waiting")|F039:51 F039:153|目录未返回时按 1→2→1 核各帧独有纹理尺寸和双向相似入口。|
|[B40-13](../../../native/tests/contracts/foreground_catalog.rs#L410 "cancelling_a_marker_prompt_during_rescan_restores_page_navigation")|F039:51|取消后重开同库，计算批次与标记均空。补齐账号抓取前提后确认，核唯一标记和目标锚点。|
|[B40-14](../../../native/tests/contracts/identity.rs#L391 "two_same_name_credits_keep_distinct_owners_and_the_manual_catalog_account")|F180:143 F180:185|两种拆分顺序下，重复拒绝前后均只有两人，第二次成功后恰三人，三次完整选择集均仅原主。|
|[B41-04](../../../native/tests/contracts/identity.rs#L462 "a_new_catalog_artist_cannot_take_over_a_shared_pixiv_uid")|F180:185 F179:41|新画师确认已占 P/812 必须报占用，唯一待审行仍指向新人，原主及手工或自动来源不变。|
|[B41-11](../../../native/tests/contracts/dimensions/combined.rs#L188 "closing_an_unchanged_editor_after_external_commit_emits_no_preference_write")|F024:80 84U:203|增加 DELETE 记录，核外部提交后的两项最终原文。备份副本真实删改插，验证逐键审计计数。|
|[B41-13](../../../native/tests/contracts/catalog/admissions.rs#L267 "reselected_d_owner_finishes_while_all_y_slots_are_still_busy")|F099:148|首八次请求按站和标签去重并对照在途身份。D10 插队后逐项核 11 行，仅 Y5 和 D9 待处理。|
|[B41-16](../../../native/tests/pairs_round/history.rs#L216 "a_manual_decision_during_the_missing_cover_gap_stops_automatic_reconciliation")|F332:205 F331:172|两轮均核手工分离的唯一性、画师、作品与空页键、依据及原时间，保留相似关联。|
|[B41-17](../../../native/tests/contracts/catalog/proxy_routes.rs#L173 "a_persisted_rate_limit_spares_the_other_site_on_the_same_endpoint")|F480:36 F480:206 F256:224|Y/D 互换 429 时核两批路径、标签、账号与站别、120 秒期限。按站找行，限流站零重发。|

## 验证和边界

- [最终编译检查](astra-b46/check-final.txt)通过。在 native 目录执行 cargo check --tests --offline --locked -j 4，构建和临时目录位于 D:/tmp/r275-astra-b46。
- [native-l0](astra-b46/native-l0.txt) 对[全包清单](astra-b46/native-manifest.txt)检查 308/308 OK。本轮 Rust 文件最大 19,616 字节。仓库 [L0](astra-b46/l0/validation.json) 按范围清单、报告、范围文件和维护台账逐个传入 --path。
- B40-02 只检验已存链接和页级裁决的展示，不证明 URL 自动识别。B40-05、06 在隔离库调整已验证的通道期限，不等待真实 90 或 15 秒。B40-11 检查纹理尺寸，不做截图像素比对。
- WARNING · 按授权未执行行为、变异、全量或 release 测试。后续获准后需隔离复验全部 46 项，优先关注 Windows 解码诊断、界面标签和纹理、冷却恢复及历史矩阵双向查询。

仓库 L0 首轮 29 个路径均纳入检查，结果 PASS。通用代码大小扫描 checked=0，Rust 大小依据 native-l0。汇总更新后的[最终 L0 结果](astra-b46/l0-final/validation.json)单独留存。
