use super::*;

const WIDE: &str = "viewport=1500x960";
const SMALL: &str = "viewport=850x900";
const RESET: &str = "viewport=1200x800";
const TITLE: &str = "visible=任务 #73 · 画师 #1";
const STATE: &str = "visible=状态 failed_retryable · 失败 3 次";
const OTHER: &str = "visible=任务 #82 · 画师 #2";
const HIDE: &str = "label=收起详情";
const CLOSED: &str = "absent=任务 #73 · 画师 #1";
const JOB: &str = "visible=目录任务";
const SUMMARY: &str = "visible=Y   failed_retryable   1 项   失败 3 次";
const RECENT: &str = "visible=D   done   1 项   失败 0 次";
const NO_PANEL: &str = "absent=全局抓取历史";
const A: &str = "label=查看任务 #73";
const B: &str = "label=查看任务 #82";
const RETURN: &str = "visible=查看任务 #73";
const TOGGLE: &str = "click=988,32";
const SCROLL: &str = "hover=730,340";

// Two owners in one round plus a different round for the same owner.
// Neither an aggregate nor the latest task for the artist identifies the link.
fn targets() -> TempDir {
    let dir = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');");
    start_observed_round(dir.path());
    inject(dir.path(), r#"INSERT INTO crawl_task
        (id,round_id,artist_id,status,created_at,updated_at,fail_count,progress_json) VALUES
        (73,25,1,'failed_retryable',1,13,3,'{"site":"Y"}'),
        (82,25,2,'failed_retryable',1,14,5,'{"site":"P"}'),
        (93,1,1,'done',1,15,0,'{"site":"D"}');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (73,13,'native_http','{"result":"http_429"}'),
        (82,14,'native_http','{"result":"http_503"}');"#);
    dir
}

macro_rules! detail {
    ($($case:ident, $ea:literal, [$($part:expr),+];)+) => {$(
        #[test]
        fn $case() {
            let dir = targets();
            let root = dir.path();
            let before = observed_round(root);
            let events = json(root, &["review","diagnostics"]);
            for (index, id, owner, code) in [(0,73,1,"http_429"),(1,82,2,"http_503")] {
                let row = &before["tasks"][index as usize];
                assert_eq!(row["task"], id, "{}", $ea);
                assert_eq!(row["artist"], owner, "{}", $ea);
                assert_eq!(row["last"]["result"], code, "{}", $ea);
            }
            let actions = ["next",BELL,A,TITLE,STATE,SUMMARY,$($part),+,JOB,"url="];
            eprintln!("{} {actions:?}", $ea);
            let last = gui(root, &actions);
            assert!(last.contains("panel=Some(Crawl)"), "{} {last}", $ea);
            assert!(last.contains("page=2/4 count=40 first=41 "), "{} {last}", $ea);
            assert_eq!(observed_round(root), before, "{}", $ea);
            assert_eq!(json(root, &["review","diagnostics"]), events, "{}", $ea);
            // D014 limits task memory to the current process.
            let reopened = gui(root, &["crawl",SUMMARY,RECENT,CLOSED,"absent=任务 #82 · 画师 #2"]);
            assert!(reopened.contains("panel=Some(Crawl)"), "{} {reopened}", $ea);
        }
    )+};
}

detail! {
    current_and_recent, "EA-1015", [RECENT,"visible=P   failed_retryable   1 项   失败 5 次",HIDE,SUMMARY,RECENT];
    no_restart_target, "EA-276-05", ["idle",TITLE,STATE,RECENT];
    reopened_identity, "EA-277-01", [TOGGLE,CLOSED,TOGGLE,TITLE,STATE,"absent=任务 #93 · 画师 #1"];
    session_boundary, "EA-277-05", [WIDE,"idle",TITLE,RESET,TOGGLE,CLOSED,TOGGLE,STATE];
    exact_round, "EA-278-04", [RECENT,"absent=任务 #93 · 画师 #1","back",B,OTHER,TOGGLE,"absent=?? #82 ? ?? #2",TOGGLE,OTHER];
    resize_identity, "EA-279-01", [WIDE,TITLE,STATE,SUMMARY,SMALL,TITLE,STATE,RESET,RECENT];
    controls_reachable, "EA-279-03", [SMALL,TITLE,STATE,HIDE,CLOSED,SUMMARY,"visible=完整重扫"];
    width_and_selection, "EA-279-04", [SMALL,TITLE,WIDE,STATE,RESET,TOGGLE,CLOSED,TOGGLE,TITLE];
    scroll_target, "EA-280-01", [WIDE,SCROLL,"scroll=-140",TITLE,STATE,SUMMARY];
    return_after_wheel, "EA-280-03", [SCROLL,"scroll=120",TOGGLE,CLOSED,TOGGLE,TITLE,STATE];
    same_link_resized, "EA-281-03", [WIDE,"back",RETURN,A,TITLE,SMALL,STATE];
    compact_return, "EA-283-01", [SMALL,TITLE,STATE,HIDE,CLOSED,SUMMARY,RECENT];
    compact_selection, "EA-283-03", [SMALL,"back",RETURN,A,TITLE,STATE,HIDE,CLOSED];
    readable_controls, "EA-284-01", [WIDE,STATE,SMALL,TITLE,SUMMARY,STATE,HIDE,CLOSED,RECENT];
    wide_summary, "EA-284-02", [WIDE,SUMMARY,RECENT,TITLE,STATE,HIDE,CLOSED,SUMMARY];
    narrower_summary, "EA-284-03", [SMALL,STATE,HIDE,CLOSED,RECENT,"back",B,OTHER];
    height_change, "EA-285-01", [WIDE,RECENT,RESET,TITLE,STATE,HIDE,SUMMARY];
    reachable_actions, "EA-285-02", [RESET,TITLE,"visible=抓取 / 继续","visible=完整重扫",HIDE,CLOSED,RECENT];
    wheel_and_back, "EA-285-03", [SMALL,SCROLL,"scroll=160",STATE,"back",A,TITLE];
    independent_summary, "EA-285-04", [SMALL,STATE,WIDE,RECENT,HIDE,CLOSED,SUMMARY];
    compact_recovery, "EA-286-05", [SMALL,STATE,"absent=手动重试",NO_PANEL,HIDE,CLOSED,SUMMARY];
    no_extra_tabs, "EA-287-01", [TITLE,"absent=任务子页","absent=历史子页",HIDE,CLOSED,SUMMARY];
    no_stale_owner, "EA-288-03", ["back",B,OTHER,CLOSED,"absent=状态 failed_retryable · 失败 3 次","visible=状态 failed_retryable · 失败 5 次"];
    user_collapse, "EA-289-04", [HIDE,CLOSED,TOGGLE,"absent=目录任务",TOGGLE,"label=抓取任务",CLOSED,SUMMARY,RECENT];
    parent_not_forced, "EA-290-04", [HIDE,CLOSED,"idle","absent=收起详情",SUMMARY];
    no_automatic_takeover, "EA-295-04", [HIDE,CLOSED,SCROLL,"scroll=80","idle",CLOSED,"visible=P   failed_retryable   1 项   失败 5 次"];
    source_identity, "EA-298-04", ["back",B,OTHER,CLOSED,"visible=状态 failed_retryable · 失败 5 次","back",A,TITLE,STATE,"absent=任务 #82 · 画师 #2"];
    no_automatic_event, "EA-302-02", [TITLE,STATE,"absent=http_503","absent=http_429",HIDE,CLOSED,"idle",SUMMARY];
    unrelated_event, "EA-303-03", ["back",B,OTHER,"absent=http_429",CLOSED,HIDE,"absent=任务 #82 · 画师 #2",RECENT];
    no_global_rounds, "EA-327-05", [NO_PANEL,RECENT,"back",B,OTHER,CLOSED,NO_PANEL,"absent=任务 #93 · 画师 #1"];
    legal_task_identity, "EA-444-03", [RECENT,TITLE,STATE,"absent=本批次成果","absent=任务 #93 · 画师 #1"];
}

// Exercise the available task surface. A return via a notification is an
// explicit selection, whereas toggling the dashboard must keep the old ID.
detail! {
    remembered_link, "EA-270-04", [TOGGLE,CLOSED,TOGGLE,TITLE,STATE,NO_PANEL];
    no_retarget, "EA-272-01", [TOGGLE,CLOSED,TOGGLE,TITLE,"absent=任务 #82 · 画师 #2",RECENT];
    wheel_before_return, "EA-274-04", [SCROLL,"scroll=-140",TOGGLE,CLOSED,TOGGLE,TITLE,STATE];
    repeated_return, "EA-275-05", [TOGGLE,CLOSED,TOGGLE,TITLE,TOGGLE,CLOSED,TOGGLE,TITLE,STATE];
    chosen_artist, "EA-276-02", ["back",B,OTHER,TOGGLE,CLOSED,TOGGLE,OTHER,CLOSED,"visible=状态 failed_retryable · 失败 5 次"];
    same_artist_other_round, "EA-277-03", [SMALL,RECENT,RESET,TOGGLE,CLOSED,TOGGLE,TITLE,"absent=任务 #93 · 画师 #1"];
    task_after_resize, "EA-282-03", [WIDE,TITLE,SMALL,STATE,RESET,TOGGLE,CLOSED,TOGGLE,TITLE,SUMMARY];
    selection_not_a_preference, "EA-282-04", ["back",B,OTHER,WIDE,OTHER,SMALL,OTHER,CLOSED];
    retained_wide_target, "EA-283-04", [SMALL,STATE,WIDE,TITLE,RECENT,HIDE,CLOSED,SUMMARY];
    compact_list_return, "EA-283-05", [SMALL,HIDE,CLOSED,SUMMARY,"back",RETURN,A,TITLE,STATE];
    usable_controls, "EA-284-05", [SMALL,"visible=抓取 / 继续",HIDE,CLOSED,"visible=完整重扫",WIDE,SUMMARY];
    local_controls, "EA-286-04", [SCROLL,"scroll=80",TITLE,"absent=主导航",TOGGLE,"absent=主导航",TOGGLE,TITLE];
    switch_then_reopen, "EA-288-04", ["back",B,OTHER,CLOSED,TOGGLE,"absent=任务 #82 · 画师 #2",TOGGLE,OTHER,CLOSED,RECENT];
    collapsed_events, "EA-302-01", ["absent=http_429","back",B,OTHER,"absent=http_503","absent=http_429",CLOSED];
    stable_facts, "EA-SUP-07", [SCROLL,"scroll=160",HIDE,CLOSED,RECENT,TOGGLE,TOGGLE,"label=抓取任务",CLOSED,SUMMARY];
    owner_round_isolation, "EA-SUP-15", ["back",B,OTHER,CLOSED,HIDE,"absent=任务 #82 · 画师 #2","back",A,TITLE,STATE,RECENT];
}

// Check only observable task/source boundaries. These are not result-page gestures.
detail! {
    history_identity, "EA-SUP-12", [HIDE,CLOSED,"back",B,OTHER,CLOSED,TOGGLE,TOGGLE,OTHER,"back",BELL,RETURN,A,TITLE,STATE,RECENT];
    local_priority, "EA-333-03", [RECENT,"back",B,OTHER,CLOSED,"visible=状态 failed_retryable · 失败 5 次",SUMMARY];
    owner_change, "EA-339-01", ["back",B,OTHER,CLOSED,"absent=状态 failed_retryable · 失败 3 次",TOGGLE,TOGGLE,OTHER,CLOSED];
    independent_round, "EA-432-01", [WIDE,RECENT,TITLE,"absent=任务 #93 · 画师 #1",SMALL,STATE,"absent=本批次成果"];
    separate_sources, "EA-433-01", [SUMMARY,"visible=P   failed_retryable   1 项   失败 5 次",RECENT,"back",B,OTHER,CLOSED,SUMMARY,RECENT];
    retain_detail, "EA-435-04", [HIDE,CLOSED,RECENT,"back",A,TITLE,STATE,SUMMARY,"visible=P   failed_retryable   1 项   失败 5 次"];
}
