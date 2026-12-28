use super::artists::{SEARCH, artists};
use super::filtered_counts::selected;
use super::*;

const ISSUE: &str = "label=异常筛选";
const TWO: &str = "visible=待人工确认 2 位画师";
const ORDER: &str = "visible=Artist 2|Artist 10";
const NO_MATCH: &str = "visible=暂无匹配的画师";
const ZERO: &str = "visible=已选总数 1 · 当前筛选内已选 0";
const ALL: &str = "label=全选";
const RESET: &str = "label=重置筛选";
const CLEAR: &str = "label=取消当前筛选内勾选";
const CHECK: &str = "click=20,@Artist 2";
const NO_JOIN: &str = "absent=Artist 2 已加入";

// Three unresolved accounts, two owners and a third artist with a new
// release but no manual work. Never infer acknowledgement from presentation.
fn pending() -> TempDir {
    let d = artists();
    inject(
        d.path(),
        "UPDATE account SET status='pending_archive' WHERE artist_id IN (2,3);
        INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(2,'D','921','pending_archive');
        UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=43;",
    );
    d
}

macro_rules! isolate {
    ($($case:ident, $ea:literal, [$($step:expr),+], $expected:expr;)+) => {$(
        #[test]
        fn $case() {
            let d = pending();
            let root = d.path();
            let before = pending_cards(root);
            let archive = before.iter().find(|c| c["code"]=="A03").unwrap();
            assert_eq!(archive["items"].as_array().unwrap().len(), 3, "{}", $ea);
            assert_eq!(archive["count"], 3, "{}", $ea);
            let actions = ["artists", ISSUE, TWO, ORDER, "absent=Artist 5", $($step),+];
            eprintln!("{} {actions:?}", $ea);
            let last = gui(root, &actions);
            assert!(last.contains("panel=Some(Artists)"), "{} {last}", $ea);
            assert_eq!(pending_cards(root), before, "{} pending items changed", $ea);
            selected(&d, &$expected);
        }
    )+};
}

isolate! {
    distinct_owners, "EA-385-04", [ZERO, ALL, TWO, "visible=已选总数 3 · 当前筛选内已选 2"], [1,2,3];
    no_drawer_redirect, "EA-386-04", [CHECK, "absent=保留账号", TWO, ORDER], [1,3];
    manual_order, "EA-387-04", ["label=文件夹修改日期", TWO, ORDER, NO_JOIN], [1];
    separate_badges, "EA-388-01", ["label=有新站图","visible=Artist 5","absent=Artist 10",ISSUE,TWO], [1];
    no_auto_dismiss, "EA-388-04", ["idle","idle",TWO,ORDER], [1];
    five_seconds_not_a_deadline, "EA-389-04", ["idle",CHECK,"idle",TWO,ORDER], [1,3];
    pointer_exit, "EA-390-04", ["hover=100,240","idle","hover=450,600","idle","idle",TWO], [1];
    manual_click_is_not_consumption, "EA-391-05", [CHECK,CHECK,TWO,ORDER], [1];
    no_source_gate, "EA-392-06", [ISSUE,SEARCH,"paste=D/921","visible=Artist 10","absent=Artist 2",ISSUE,TWO,ORDER], [1];
    late_entry, "EA-393-05", [ISSUE,"idle","idle",ISSUE,TWO,ORDER], [1];
    return_from_empty, "EA-394-06", [SEARCH,"paste=nobody",NO_MATCH,ISSUE,TWO,ORDER], [1];
    hidden_does_not_expire, "EA-395-06", [SEARCH,"paste=MyAlias","absent=Artist 10","idle","idle",ISSUE,TWO,ORDER], [1];
    no_global_message, "EA-396-05", ["back",NO_JOIN,"artists","visible=画师名 / 别名 / UID"], [1];
    no_result_filters, "EA-397-04", ["absent=抓取来源","absent=本批次可信总览",TWO,ORDER], [1];
    focus_survives, "EA-398-04", [SEARCH,"paste=My","idle","paste=Alias","visible=Artist 2","absent=Artist 10",ISSUE,TWO], [1];
    explicit_count, "EA-399-04", [ALL,TWO,CLEAR,TWO,ZERO], [1];
    independent_lifetime, "EA-400-04", ["idle",RESET,"idle",ISSUE,ORDER,TWO], [1];
    reading_preserved, "EA-401-05", ["back","next","artists",RESET,ISSUE,TWO,ORDER], [1];
    port_alerts_separate, "EA-402-04", ["absent=抓取频率异常","back","crawl","label=抓取任务", "visible=完整重扫","absent=待人工确认 2 位画师","back","artists",RESET,ISSUE,TWO], [1];
    immediate_interaction, "EA-403-04", [ALL,CLEAR,CHECK,TWO], [1,3];
    reopen_without_delay, "EA-404-04", [ISSUE,ISSUE,CHECK,ORDER], [1,3];
    no_expiry_after_theme, "EA-405-05", ["back","theme","idle","idle","artists",RESET,ISSUE,TWO], [1];
    scroll_keeps_members, "EA-406-05", ["hover=140,240","scroll=-120","idle","idle",TWO,ORDER], [1];
    reader_navigation, "EA-409-06", ["back","next","previous","artists",RESET,ISSUE,TWO,ORDER], [1];
    no_scroll_lock, "EA-410-06", ["hover=150,260","scroll=90",ALL,TWO], [1,2,3];
    switch_away, "EA-411-07", ["back","crawl","label=抓取任务", "visible=目录任务","back","artists",RESET,ISSUE,ORDER,TWO], [1];
    hidden_session, "EA-412-05", ["back","settings","idle","idle","back","artists",RESET,ISSUE,TWO,ORDER], [1];
    alias_is_not_display_name, "EA-413-06", [SEARCH,"paste=myalias","visible=Artist 2","absent=Artist 10",ISSUE,ORDER], [1];
    no_filter_coupling, "EA-414-05", [RESET,"absent=待人工确认 2 位画师","visible=Artist 5",ISSUE,TWO], [1];
    wheel_below_rows, "EA-415-05", ["hover=420,650","scroll=-70",TWO,ORDER,CHECK], [1,3];
    still_dismissible, "EA-420-05", ["back","absent=待人工确认 2 位画师","artists",RESET,ISSUE,TWO], [1];
    hover_is_not_selection, "EA-421-06", ["hover=190,220","idle",ZERO,ORDER], [1];
    select_without_join, "EA-423-07", ["click=20,@Artist 10",NO_JOIN,TWO], [1,2];
    repeat_after_reset, "EA-424-07", [CHECK,RESET,ISSUE,CHECK,ORDER,ZERO], [1];
    keyboard_retained, "EA-425-05", ["select-all",TWO,"visible=已选总数 3 · 当前筛选内已选 2"], [1,2,3];
    no_destructive_press, "EA-426-05", [CHECK,"idle","visible=已选总数 2 · 当前筛选内已选 1",TWO], [1,3];
    editor_owns_shortcut, "EA-426-06", [SEARCH,"paste=MyAlias","select-all",ZERO,"absent=Artist 10"], [1];
    keyboard_after_edit, "EA-427-06", [SEARCH,"paste=MyAlias","label=用户名","select-all","visible=已选总数 2 · 当前筛选内已选 1"], [1,3];
}

fn pending_cards(root: &Path) -> Vec<Value> {
    // A01 follows artist selection. Every other card must survive unchanged.
    let mut feed = json(root, &["review", "feed"]);
    let cards = feed["cards"].as_array_mut().unwrap();
    cards.retain(|card| card["code"] != "A01");
    std::mem::take(cards)
}
