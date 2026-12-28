//! Required surfaces are positive assertions. No skipping missing controls.
//! Historical handoff checks remain independently selectable.
use super::{desktop_fixture::sample, reader::frame, transport};
use rusqlite::Connection;
use std::path::Path;

#[test]
fn reopening_starts_on_ports_without_global_tabs() {
    let dir = sample();
    frame(dir.path(), &["next","absent=端口监控","absent=抓取成果","crawl",
        "visible=端口监控","visible=抓取任务","visible=抓取成果","visible=运行状态",
        "absent=抓取来源","absent=目录任务","label=抓取任务","visible=目录任务",
        "absent=抓取来源","label=抓取成果","visible=抓取来源","absent=目录任务",
        "back","absent=抓取来源","crawl",
        "visible=端口监控","absent=抓取来源","absent=目录任务","absent=主导航"],
        &["panel=Some(Crawl)","page=2/4 count=40 first=41 "]);
}

#[test]
fn empty_history_cannot_expand_or_borrow_another_artist() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Other','current');
        INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at,fail_count)
        VALUES(73,1,1,'failed_retryable',1,9,3),(82,2,1,'done',1,8,0);").unwrap();
    frame(root, &["click=1170,415","label=查看任务 #73","visible=任务 #73 · 画师 #1",
        "visible=更早抓取历史 · 暂无记录","label=更早抓取历史 · 暂无记录",
        "visible=更早抓取历史 · 暂无记录","absent=任务 #82 · 画师 #2","absent=下一页历史"],
        &["panel=Some(Crawl)"]);
    assert_eq!(db.query_row("SELECT COUNT(*) FROM crawl_task",[],|r|r.get::<_,i64>(0)).unwrap(),2);
}

#[test]
fn ordinary_chinese_name_matches_full_pinyin_and_initials_without_aliases() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind)
        VALUES(2,'小明','current'),(3,'小红','current');").unwrap();
    for (text,hit) in [("小明",true),("xiaoming",true),("xm",true),("xmx",false)] {
        frame(root, &["next","artists","label=画师名 / 别名 / UID",&format!("paste={text}"),
            if hit {"visible=小明"} else {"visible=暂无匹配的画师"},
            "absent=小红","label=重置筛选","visible=小红","visible=小明","back"],
            &["page=2/4 count=40 first=41 ","artist=Studio 01 "]);
    }
    assert_eq!(db.query_row("SELECT count(*) FROM artist_name WHERE artist_id=2",
        [],|r|r.get::<_,i64>(0)).unwrap(),1);
}

fn participants(root: &Path) -> Vec<(i64,String)> {
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.prepare("SELECT artist_id,source FROM crawl_participation
        WHERE batch_id='native/surface' ORDER BY artist_id").unwrap()
        .query_map([], |r| Ok((r.get(0)?,r.get(1)?))).unwrap()
        .collect::<rusqlite::Result<_>>().unwrap()
}

// Both owners have a real completed request and no new works. The third
// owner is registered but did not participate in this batch.
fn results(steps: &[&str]) {
    batch(false, steps);
}

fn batch(live: bool, steps: &[&str]) {
    let dir = sample();
    let root = dir.path();
    Connection::open(root.join("sample.db")).unwrap().execute_batch(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed'),(4,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
            (2,'North','current'),(3,'Outside','current'),
            (4,'South','current'),(2,'BlueLake','alias');
        INSERT INTO artist_fetch_scope VALUES(4),(2);
        INSERT INTO account(id,artist_id,platform,account_uid)
            VALUES(11,4,'Y','ink'),(12,2,'D','paper');").unwrap();
    let calls = transport::observe(move |_,_| {
        if live {
            // Allow the active view to change before the first HTTP completion.
            std::thread::sleep(std::time::Duration::from_millis(300));
        }
        (200,b"[]".to_vec())
    }, |port| {
        let mut actions = vec!["next","crawl","label=抓取任务", "label=输入批次名","paste=surface",
            "label=多个编号用空格分开","paste=11 12",
            "label=public:代理端口 或 local:测试端口"];
        let route = format!("paste=local:{port}");
        actions.push(route.as_str());
        if live {
            // Switch in the very next frame, before waiting for a settled job.
            actions.extend(["first-frame=label=完整重扫","label=抓取成果","visible=抓取来源",
                "wait-visible=North已加入","wait-visible=South已加入",
                "advance-ms=180","absent=Outside已加入"]);
        } else {
            actions.extend(["label=完整重扫","visible=Y   done   1 项   失败 0 次",
                "visible=D   done   1 项   失败 0 次","label=抓取成果","visible=抓取来源",
                "visible=全部来源","visible=South","visible=North","absent=Outside"]);
        }
        actions.extend_from_slice(steps);
        frame(root,&actions,&["panel=Some(Crawl)","page=2/4 count=40 first=41 "]);
    });
    assert_eq!(calls.len(),2);
    assert!(calls.iter().any(|s|s.contains("tags=ink")));
    assert!(calls.iter().any(|s|s.contains("tags=paper")));
    assert_eq!(participants(root),[(2,"D".into()),(4,"Y".into())]);
}

#[test]
fn source_count_tracks_or_selection_and_last_removal_restores_all() {
    results(&["label=Y","visible=已选 1 个来源","visible=South","absent=North",
        "label=D","visible=已选 2 个来源","visible=North","visible=South",
        "viewport=850x900","visible=已选 2 个来源","label=抓取任务","label=抓取成果",
        "visible=已选 2 个来源","label=Y","visible=已选 1 个来源","absent=South",
        "visible=North","label=D","visible=全部来源","visible=South","visible=North",
        "absent=已选 0 个来源","absent=匹配 2 位"]);
}

#[test]
fn returning_to_results_never_backfills_offscreen_arrivals() {
    results(&["absent=North已加入","absent=South已加入","label=运行状态",
        "absent=抓取来源","label=抓取成果","visible=North","visible=South",
        "absent=North已加入","absent=South已加入","absent=Outside"]);
}

#[test]
fn priority_editor_exposes_explicit_save_and_cancel_without_writing_on_open() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    let rows = || db.prepare("SELECT dimension,source,position FROM source_priority
        ORDER BY dimension,position,source").unwrap()
        .query_map([],|r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?,r.get::<_,i64>(2)?)))
        .unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
    let before = rows();
    frame(root,&["viewport=1200x2200","settings","label=来源优先级",
        "visible=保存更改","visible=取消更改","absent=自动保存","back","open","visible=Y 1"],
        &["detail=1 "]);
    assert_eq!(rows(),before);
}


#[test]
fn narrow_metrics_are_vertical_and_clicks_leave_the_selected_source_intact() {
    results(&["label=D","visible=North","absent=South","viewport=480x1300",
        "visible=新收录图片页|完整收录作品|部分收录作品",
        "label=新收录图片页","visible=已选 1 个来源","absent=South",
        "label=完整收录作品","visible=North","absent=目录任务",
        "label=部分收录作品","visible=抓取来源","visible=North","absent=South",
        "viewport=1500x960","visible=已选 1 个来源","url="]);
}

#[test]
fn search_intersects_sources_and_clear_preserves_the_selected_site() {
    results(&["label=画师名 / 别名 / UID","paste=uelak","visible=North","absent=South",
        "label=Y","visible=本批次没有匹配的画师","absent=North","absent=South",
        "visible=已选 1 个来源","label=清空搜索","visible=South","absent=North",
        "visible=已选 1 个来源","label=全部来源","visible=North",
        "label=画师名 / 别名 / UID","paste=Outside","visible=本批次没有匹配的画师",
        "absent=Outside已加入","label=清空搜索","visible=North","visible=South"]);
}

#[test]
fn offscreen_arrivals_stay_silent_after_filter_changes_and_view_switches() {
    results(&["label=Y","absent=North","visible=South","label=运行状态",
        "absent=North已加入","label=抓取成果","visible=已选 1 个来源","absent=North",
        "label=全部来源","visible=North","absent=North已加入","idle","absent=North已加入",
        "visible=South","absent=South已加入","absent=Outside"]);
}

// The replay clock advances four seconds per idle. This brackets expiry,
// it does not distinguish exactly five seconds from six.
#[test]
fn visible_arrival_expires_without_removing_the_artist() {
    batch(true, &["hover=1,1","idle","visible=North已加入","idle","absent=North已加入",
        "visible=North","visible=South","visible=全部来源","absent=Outside"]);
}

#[test]
fn leaving_results_discards_a_previously_visible_notice() {
    batch(true, &["label=运行状态","absent=North已加入","label=抓取成果",
        "visible=North","absent=North已加入","idle","absent=North已加入"]);
}

#[test]
fn excluding_an_announced_owner_removes_the_notice_without_backfill() {
    batch(true, &["label=Y","visible=South","absent=North","absent=North已加入",
        "label=全部来源","visible=North","absent=North已加入","visible=South"]);
}

#[test]
fn task_groups_are_exclusive_and_can_all_close() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at,fail_count)
        VALUES(73,1,1,'failed_retryable',1,9,3);").unwrap();
    frame(root, &["click=1170,415","label=查看任务 #73","visible=任务 #73 · 画师 #1",
        "label=最近一轮抓取成果","visible=新收录图片页","visible=完整收录作品",
        "visible=部分收录作品","label=失败与恢复情况","absent=新收录图片页",
        "label=最近一轮抓取成果","visible=完整收录作品","label=最近一轮抓取成果",
        "absent=完整收录作品","visible=任务 #73 · 画师 #1"], &["panel=Some(Crawl)"]);
    assert_eq!(db.query_row("SELECT fail_count FROM crawl_task WHERE id=73",
        [],|r|r.get::<_,i64>(0)).unwrap(),3);
}


#[test]
fn successful_notice_click_removes_only_the_addressed_owner() {
    batch(true,&["visible=South已加入","visible=North已加入","absent=关闭全部",
        "label=North已加入","absent=North已加入","visible=North","visible=South已加入",
        "visible=全部来源","label=South已加入","absent=South已加入","visible=South",
        "visible=North","absent=Outside","url="]);
}

#[test]
fn embedded_notices_have_no_extra_close_or_read_controls() {
    batch(true,&["visible=South已加入","absent=×","absent=关闭通知","absent=全部已读",
        "hover=1,1","visible=North已加入","visible=South已加入","visible=抓取来源"]);
}
