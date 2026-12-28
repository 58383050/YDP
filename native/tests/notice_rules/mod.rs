//! S04 handoff. Only the explicit product probes below exercise native behavior.
use super::inherited;
mod b42_0;

// Keep the original audit keys. These cases also exercise observable boundaries
// of join events. The task drawer is not the results view.
#[test]
fn entity_not_task() {
    inherited("EA-387-03", 404, "“每位一条”以同一次真实更新中新进入本批次成果画师集合的");
    b42_0::same_owner();
}

#[test]
fn separate_notices() {
    inherited("EA-387-01", 404, "每位新增画师各一条独立提示");
    b42_0::separate_owners();
}

#[test]
fn excluded_source() {
    inherited("EA-392-02", 409, "新增画师D只有P来源可信参与");
    b42_0::pixiv_only();
}

#[test]
fn preserve_records() {
    inherited("EA-395-04", 412, "提示移除不删除真实本批次抓取参与记录、已取得的合法成果和画师分组");
    b42_0::repeated_page();
}

#[test]
fn joined_away() {
    inherited("EA-412-02", 429, "例如用户在S04「抓取任务」内页时后台首次新增画师D");
    b42_0::task_view_join();
}

#[test]
fn no_match_total() {
    inherited("EA-385-03", 402, "提示只涉及「抓取成果」内页后台新增真实画师的事实");
    b42_0::failed_then_empty();
}

inherited_rules! {
    no_delivery_claim, "EA-385-05", 402, "不得将尚未验收的技术实现称为已交付";

    click_only, "EA-386-01", 403, "才将成果页画师列表滚动定位";
    within_results, "EA-386-02", 403, "主动定位只作用于当前S04「抓取成果」页面的画师列表";
    preserve_terms, "EA-386-03", 403, "点击提示不自动清空/修改画师文本搜索关键词";
    locate_scope, "EA-386-05", 403, "本题只决定“是否支持用户主动点击提示以定位新画师”";

    linked_owner, "EA-387-02", 404, "点D的提示不应跳到E或F";
    organization, "EA-387-05", 404, "本轮只决定多位真实新加入画师的提示组织方式为B逐人独立";

    independent_clock, "EA-388-02", 405, "依G404仍分别产生D/E/F三条提示";
    no_forced_scroll, "EA-388-03", 405, "提示出现、存续、消失均不强制滚动、自动定位";
    expiry_scope, "EA-388-05", 405, "禁止补发和不设手动关闭";

    five_seconds, "EA-389-01", 406, "显示5秒后自动消失";
    no_jump, "EA-389-03", 406, "提示出现、5秒存续、自动消失均不得强制滚动";
    duration_only, "EA-389-05", 406, "仅锁定“5秒”这一时间长度";

    hover_pause, "EA-390-01", 407, "剩余时间";
    remaining_seconds, "EA-390-02", 407, "例如某条“画师D已加入”提示进入悬停前仅余2秒";
    hover_scope, "EA-390-05", 407, "本轮只锁定【鼠标悬停暂停、移开从剩余时间继续";

    consume_one, "EA-391-01", 408, "仅该位画师所对应的提示";
    siblings_survive, "EA-391-02", 408, "E、F提示继续各自的自动消失倒计时（G405/G406）";
    missing_target, "EA-391-03", 408, "不能以【已成功定位】为由立即删除提示";
    success_scope, "EA-391-04", 408, "其他提示5秒规则不受影响";
    success_only, "EA-391-06", 408, "保留原剩余生命期并允许再次点击";

    visible_at_join, "EA-392-01", 409, "当前生效的来源筛选与文本搜索条件";
    combined_filters, "EA-392-03", 409, "G395跨S04内页返回保留来源选择";
    preserve_batch, "EA-392-04", 409, "G355整批次可信总览不因提示可见性改变";
    individual_match, "EA-392-05", 409, "G408仅点击且成功定位后立即移除对应提示";
    visibility_scope, "EA-392-07", 409, "只Locked「新增事件发生时";

    first_paint, "EA-393-01", 410, "提示在UI首次实际展示";
    delayed_paint, "EA-393-02", 410, "若用户不点击、不悬停、提示始终在可见UI中";
    separate_starts, "EA-393-03", 410, "不统一使用本轮后台批量确认时间";
    current_filters, "EA-393-04", 410, "G409仅新增时满足当前来源筛选与文本搜索且实际可见的画师产生初次普通提示";
    clock_scope, "EA-393-06", 410, "本轮仅决定S04新画师提示的计时起点";

    no_backfill, "EA-394-01", 411, "没有生成相应加入提示";
    hidden_then_visible, "EA-394-02", 411, "但只有P来源参与记录";
    never_emitted, "EA-394-04", 411, "只对过往在新加入时被G409筛掉且从未生成该次普通轻提示的画师禁止历史补发";
    preserve_lifecycle, "EA-394-05", 411, "G402首次真实新画师轻提示、G403用户主动点击定位当前筛选可见画师";
    past_events, "EA-394-07", 411, "本轮只处理【历史被筛选隐藏而未显示的旧加入提示是否补发";

    filter_removal, "EA-395-01", 412, "包括G407悬停暂停";
    change_source, "EA-395-02", 412, "用户将来源切换到仅P而D没有P成果";
    user_filter_only, "EA-395-03", 412, "本条仅基于【现有提示目标因后来主动改变来源或文本筛选而不可见";
    locate_precedence, "EA-395-05", 412, "G403主动点击提示定位与G408点击并成功定位后立即仅移除本条保持有效";

    inline, "EA-396-01", 413, "不采用成果列表右上角覆盖内容";
    hierarchy, "EA-396-02", 413, "所谓“列表内”不是新建顶级内页、覆盖整体批次汇总或移动原有控件";
    two_visible, "EA-396-03", 413, "依G404仍各自显示「画师D已加入」「画师E已加入」独立可点击轻提示";
    controls, "EA-396-04", 413, "保留G371搜索栏与G383来源区的各";

    append_order, "EA-397-01", 414, "后加入的新提示追加在下";
    chronological, "EA-397-02", 414, "且三条提示仍在各自有效显示时段内";
    independent_clicks, "EA-397-03", 414, "G403/G408各自成功主动定位时仅移除其本人提示";
    tie_unresolved, "EA-397-05", 414, "本轮只Lock G-CAND-414（PG132=A）";

    bounded_height, "EA-398-01", 415, "超出部分通过提示区域内部滚动查看";
    overflow_example, "EA-398-02", 415, "依G404仍为每位生成各自独立提示、依G414旧上新下保持真实加入先后";
    offscreen_clock, "EA-398-03", 415, "保持G405/G406/G410每位提示从实际出现起独立5秒自动消失";

    three_rows, "EA-399-01", 416, "最多完整显示3条独立提示";
    six_entries, "EA-399-02", 416, "超出部分仍保留在可滚动内容中";
    timer_scope, "EA-399-03", 416, "G404的逐画师独立提示不变";

    append_preserves_position, "EA-400-01", 417, "保持用户当前的内部滚动";
    older_reading, "EA-400-02", 417, "但可见内容不突然跳到I";
    append_only, "EA-400-03", 417, "本题只限定“新有效提示加入时”通知区域内部滚动位置";

    shrink_to_content, "EA-401-01", 418, "实际高度随剩余提示内容自动收缩";
    two_left, "EA-401-02", 418, "之后只剩画师G、H的2条";
    nonempty_only, "EA-401-03", 418, "本题仅决定“仍有至少1条有效提示时”的动态内容贴合高度";
    retained_limits, "EA-401-04", 418, "不将此解释为新提示到来时自动滚动";

    reclaim_space, "EA-402-01", 419, "完全回收其原占位";
    zero_only, "EA-402-02", 419, "本题只决定有效普通新增画师提示数为0时的空容器显隐和占位";
    keep_small, "EA-402-03", 419, "G418仍剩1—2条时容器按内容缩小、G416最多同时完整显示3条";

    enter_and_exit, "EA-403-01", 420, "平滑的显示/展开过渡";
    immediate_start, "EA-403-02", 420, "短暂动画完成后容器必须完全退出布局、不保留空框";
    reading_anchor, "EA-403-03", 420, "通知区高度的视觉变化不得抢焦点、触发整页自动跳转";

    transition_duration, "EA-404-01", 421, "动画也持续150毫秒";
    region_only, "EA-404-02", 421, "只固定整块新增提示区域的显示和隐藏过渡时长";
    keep_position, "EA-404-03", 421, "不能因150毫秒容器变化抢焦点、滚动主列表或破坏搜索筛选";

    ease_out, "EA-405-01", 422, "不选Ease-in-out";
    future_default, "EA-405-02", 422, "今后只要在后续Grill或实现中真正决定新增一段有始有终的UI过渡动画";
    prior_exceptions, "EA-405-03", 422, "必须把例外和后发覆盖来源显式登记再处理";
    preserve_reading, "EA-405-04", 422, "G400成果阅读位置与G396—G399跨页恢复保护不受影响";

    always_if_overflow, "EA-406-01", 423, "滚动条应当保持可见";
    hide_if_short, "EA-406-02", 423, "当有效提示数量不足以造成内部溢出（例如只有1";
    retain_order, "EA-406-03", 423, "滚动条显隐不触发自动滚到底、不强制改变主成果阅读位置或已有通知锚点";
    visibility_only, "EA-406-04", 423, "仅选择“有溢出时常显";

    delete_before_anchor, "EA-407-01", 424, "当前可见目标之前的旧提示";
    older_expiry, "EA-407-02", 424, "只要G、H仍有效且可见";
    anchor_removed, "EA-407-03", 424, "若被用户当作锚点的画师提示本身也到期、被合法移除或不满足筛选";
    append_distinction, "EA-407-04", 424, "本题区别G417（新的有效提示追加时保留当前通知区滚动位置）";
    keep_timers, "EA-407-05", 424, "继续遵守G404逐画师独立通知、G406/G410实际显示后5秒各自计时";

    next_anchor, "EA-408-01", 425, "下方紧邻的下一条仍有效画师提示";
    successor_example, "EA-408-02", 425, "F合法消失时优先让G占据F原先所在的可见阅读区域";
    position_only, "EA-408-03", 425, "本规则的“接替阅读位置”只代表内部滚动位置和仍有效通知的视线锚点";
    deletion_scope, "EA-408-04", 425, "G424处理被删的是当前锚点上方的旧通知且当前锚点仍有效";
    retain_independence, "EA-408-05", 425, "保留G404逐人独立通知、G406/G410实际显示后各自5秒";

    pause_group, "EA-409-01", 426, "全部仍有效的独立新增画师提示";
    separate_remainders, "EA-409-02", 426, "D/E/F以及该区域其他仍有效提示的剩余时间均暂时冻结";
    override_scroll, "EA-409-03", 426, "G415仅这一句在该限定范围内部分失效";
    hover_still_applies, "EA-409-04", 426, "G407单条鼠标悬停暂停仍有效";
    basic_duration, "EA-409-05", 426, "单条提示的基础5秒、自真正显示起算";

    quiet_period, "EA-410-01", 427, "连续【300毫秒】";
    renewed_input, "EA-410-02", 427, "前段200毫秒仍属持续滚动期间";
    drag_release, "EA-410-03", 427, "不强行附加本条的300毫秒滚轮防抖延迟";
    nested_pause, "EA-410-04", 427, "恢复时仍要分别遵守G407单条鼠标悬停暂停";
    debounce_only, "EA-410-05", 427, "不与G422全项目未来新增过渡动画150ms Ease-out标准冲突";

    hidden_view, "EA-411-01", 428, "切到其他S04页、切换应用、最小化等使成果结果视图不再可见场景";
    leave_page, "EA-411-02", 428, "不能继续保留其剩余倒计时或在返回时恢复显示同一旧提示";
    no_resume, "EA-411-03", 428, "不重新显示D那条旧提示、也不把原剩余3秒或补足5秒作为恢复展示理由";
    paused_exit, "EA-411-04", 428, "仍须在离开成果内页时清除这些已有提示";
    retained_state, "EA-411-05", 428, "离开与返回继续遵守G395来源筛选保留";
    away_scope, "EA-411-06", 428, "本轮没有决定【用户不在成果内页期间后台新加入的真实画师";

    no_replay, "EA-412-01", 429, "不为这段离页期间已经发生的新画师加入事件补发任何普通加入轻提示";
    prior_vs_away, "EA-412-03", 429, "G428处理离开成果页之前【已经显示】的旧提示在切页瞬间清除";
    preserve_search, "EA-412-04", 429, "继续遵守G395—G399";
    other_pages_only, "EA-412-06", 429, "本轮仅定离开「抓取成果」且仍处于其他S";

    single_line, "EA-413-01", 430, "视觉上使用省略号";
    long_example, "EA-413-02", 430, "例如真实画师显示名Very_Long_";
    full_on_hover, "EA-413-03", 430, "不要求点击才能知道全名";
    name_click, "EA-413-04", 430, "继续遵守G403/G408";
    inline_name, "EA-413-05", 430, "提示区仍按G413位于画师搜索与来源筛选之后";
    truncation_only, "EA-413-07", 430, "本轮只确定超长真实画师名【单行省略+鼠标悬停查看完整名称";

    independent_visibility, "EA-414-01", 431, "不跟随";
    placement, "EA-414-02", 431, "批次可信总览 → 成果页画师搜索 → 来源筛选 → 新增画师提示区";
    synchronized_controls, "EA-414-03", 431, "保留搜索词、来源选择及所有相关筛选结果";
    lifecycle, "EA-414-04", 431, "提示本身的状态和生命周期继续仅按原有效规则决定";

    bottom_chain, "EA-415-01", 432, "允许滚动链传递给外层主抓取成果页面";
    top_chain, "EA-415-02", 432, "用户仍继续向上滚动时";
    cap_preserved, "EA-415-03", 432, "不改变G415通知区域限高且内部滚动、G416空间允许时最多完整显示3条";
    consumed_only, "EA-415-04", 432, "G426/G427仍仅按其原本限定的实";

    custom_thumb, "EA-416-01", 433, "不是系统默认宽滚动条";
    shared_style, "EA-416-02", 433, "通知区仅【借用其柔和配色体系、精简细滑块视觉";
    excluded_track, "EA-416-03", 433, "明确不移植G129针对500px画师列表的专用";
    no_alphabet, "EA-416-04", 433, "本轮不照搬G129的500px画师列表轨道长度";
    overflow_scope, "EA-416-05", 433, "与G414提示旧上新下、G416最多完整3条";
    transition_scope, "EA-416-06", 433, "不强制给原本无动画的滚动行为添加动画";

    compact_width, "EA-417-01", 434, "常态可视宽度5px、鼠标悬停可视宽度8px";
    shared_palette, "EA-417-02", 434, "视觉继续按G433借鉴G129的柔和配色";
    hit_vs_length, "EA-417-03", 434, "轨道与布局仍须保持可用、不可直接移植F17全部交互";
    no_track_jump, "EA-417-04", 434, "严格保留G433禁止移植F17 G129的点击空白轨道按比例快跳";
    artist_width_unchanged, "EA-417-05", 434, "G129原画师列表滑块8px常态/12";
    width_record, "EA-417-06", 434, "本轮只登记G-CAND-434（S04-PG152=B）";

    hit_width, "EA-418-01", 435, "宽度14px";
    visual_only, "EA-418-02", 435, "严格保留G434锁定的【常态可视宽度5px";
    separate_hit, "EA-418-03", 435, "但其常态8px/悬停12px可视宽、至少40px纵向滑块长度及轨道快跳";
    no_accidental_click, "EA-418-04", 435, "S04通知区G433只复用G129柔和配色";
    overflow_only, "EA-418-05", 435, "继续保留G423有溢出时滚动条常显、无溢出隐藏";
    touch_open, "EA-418-06", 435, "本轮不Lock鼠标命中区如何处理触控端";
    hit_record, "EA-418-07", 435, "本轮只登记G-CAND-435（S04-PG153=B）";

    minimum_length, "EA-419-01", 436, "纵向最短长度32px";
    short_track, "EA-419-02", 436, "轨道有效纵向可用长度不足32px时";
    retain_width, "EA-419-03", 436, "G433仅复用G129的柔和视觉、悬停及普通滚动/拖动";
    internal_limit, "EA-419-04", 436, "保留G415/G416提示区域限高、内部滚动及最多完整显示3条";
    duration_preserved, "EA-419-05", 436, "已有Locked旧动画不擅自覆盖";
    no_close, "EA-419-06", 436, "不提供单条手动关闭按钮";
}

// Retain the historical sentence for audit without treating it as the current decision.
#[test]
fn scrolling_supersedes_only_the_conflicting_timer_clause() {
    let rows = super::delivery();
    let clause = |seq: usize, part: usize| rows[seq - 1]["record"]["rule"][part - 1].as_str().unwrap();
    let old = "不因为区内滚动自动停止其他提示的计时";
    assert!(clause(398, 3).contains(old), "EA-398-03");
    let decision = clause(409, 3);
    for phrase in [old, "用户主动实际滚动通知容器期间", "以本G426为准", "非可见提示不重启5秒"] {
        assert!(decision.contains(phrase), "EA-409-03 {phrase}");
    }
    assert!(clause(410, 1).contains("连续【300毫秒】没有新的同区滚动输入"), "EA-410-01");
    assert!(clause(410, 3).contains("须等对应滚动暂停条件全部解除后才恢复"), "EA-410-03");
}

#[test]
fn visibility_correction_and_away_events_are_distinct() {
    let rows = super::delivery();
    assert_eq!(
        rows[1115]["record"]["partially_effective_examples"]["G-CAND-428"],
        "R182 visibility correction overrides old wording", "EA-411-01"
    );
    let scope = rows[410]["record"]["rule"][0].as_str().unwrap();
    for phrase in ["切到其他S04页", "切换应用", "最小化", "返回不恢复旧提示", "其余限定仍有效"] {
        assert!(scope.contains(phrase), "EA-411-01 {phrase}");
    }
    let away = rows[411]["record"]["rule"][0].as_str().unwrap();
    assert!(away.contains("不为这段离页期间已经发生的新画师加入事件补发"), "EA-412-01");
    assert!(away.contains("仍须正常进入真实抓取成果集合"), "EA-412-01");
}
