use super::*;

// Centre hits at a fixed 1200x800 logical viewport. Keep each hit tied to
// its effect so swapping two glyphs or losing their handlers is observable.
const PAGE: &str = "visible=40 Posts - Page [";
const ART: &str = "click=900,32";
const JOBS: &str = "click=944,32";
const DASH: &str = "click=988,32";
const THEME: &str = "click=1032,32";
const FULL: &str = "click=1076,32";
const PREF: &str = "click=1120,32";
const QUIT: &str = "click=1164,32";
const LIST: &str = "visible=画师名 / 别名 / UID";
const EMPTY: &str = "visible=暂无下载任务";
const SCAN: &str = "visible=完整重扫";
const STAY: &str = "label=继续浏览";

screens! {
    review_at_right, "EA-108-04", ISSUE,
    [PAGE,BELL,"label=定位审核项","visible=source_conflict · 22","back",PAGE], "panel=None";
    page_and_shortcuts, "EA-110-01", "",
    [PAGE,"click=162,25","select-all","paste=2","open","visible=2","back",JOBS,EMPTY,"back",DASH,"label=抓取任务", SCAN], "page=2/4 count=40 first=41 ";
    old_hot_zone, "EA-110-02", "",
    ["hover=1,300","idle",PAGE,"absent=主导航",ART,LIST,"back","next"], "page=2/4 count=40 first=41 ";
    overlay_keeps_reader, "EA-119", "",
    ["next",ART,LIST,"visible=已选 1","back","absent=画师名 / 别名 / UID","click=110,155","visible=Y 41"], "detail=41 ";
    left_edge_has_no_menu, "EA-129", "",
    ["next","hover=2,400","idle","absent=主导航","absent=画师名 / 别名 / UID",PAGE], "panel=None";
    no_global_subtabs, "EA-130-02", "",
    [PAGE,"absent=端口监控","absent=抓取成果","absent=运行状态",DASH,"label=抓取任务", SCAN,"back",QUIT,STAY], "panel=None";
    dashboard_after_download, "EA-456-01", "",
    [JOBS,EMPTY,"back",DASH,"label=抓取任务", SCAN], "panel=Some(Crawl)";
    adjacency_after_paging, "EA-456-02", "",
    ["next",DASH,"label=抓取任务", SCAN,"back",JOBS,EMPTY], "panel=Some(Downloads)";
    direct_controls, "EA-456-03", "",
    [ART,LIST,"back",THEME,FULL,PREF,"visible=浏览","back",QUIT,STAY], "panel=None fullscreen=true";
    desktop_row, "EA-457-03", "",
    [PAGE,JOBS,EMPTY,"back",DASH,"label=抓取任务", SCAN,"back",PREF,"visible=数据管理"], "panel=Some(Settings)";
    ordered_hits, "EA-458-01", "",
    ["click=856,32","visible=杂图反查","visible=扫描源目录杂图","back",ART,LIST,"back",JOBS,EMPTY,"back",DASH,"label=抓取任务", SCAN,"back",THEME,FULL,PREF,"visible=浏览","back",QUIT,"visible=等待写入结束并退出程序？",STAY], "panel=None fullscreen=true";
    retained_order, "EA-458-02", "",
    [JOBS,EMPTY,"back",THEME,FULL,PREF,"visible=浏览","absent=语言","back",QUIT,STAY], "theme=dark ";
    dark_adjacency, "EA-458-03", "",
    [THEME,JOBS,EMPTY,"back",DASH,"label=抓取任务", SCAN,"back",PAGE], "theme=dark ";
    left_and_right, "EA-995", "",
    ["next",PAGE,FULL,ART,LIST,"back",PAGE], "page=2/4 count=40 first=41 ";
    only_artist_drawer, "EA-1013", "",
    ["hover=1,180","idle","absent=主菜单",ART,LIST,"absent=主导航","back","hover=1,180","idle"], "panel=None";
    account_entry, "EA-504-05", D,
    [THEME,PREF,"absent=登录浏览器",MANAGE,"visible=73  Account D","absent=登录浏览器管理"], "theme=dark ";
    settings_hit, "EA-527-01", "",
    ["next",PREF,"visible=纵向瀑布流","visible=详情页预加载","back"], "page=2/4 count=40 first=41 ";
}

#[test]
fn navigation_does_not_submit_jobs() {
    let dir = sample();
    let root = dir.path();
    for (action, landmark) in [(ART, LIST), (JOBS, EMPTY), (DASH, "visible=已启用端口")] {
        let last = gui(root, &[action, landmark, "back", PAGE, JOBS, EMPTY]);
        assert!(last.contains("panel=Some(Downloads)"), "EA-458-04 {action}");
        assert_eq!(json(root, &["review", "diagnostics"])["tasks"], json!([]),
            "EA-458-04 {action}");
    }
}
