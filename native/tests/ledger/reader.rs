use super::desktop_fixture::{run, sample};
use rusqlite::Connection;
use std::path::Path;

pub(super) fn frame(root: &Path, steps: &[&str], facts: &[&str]) {
    let mut args = vec!["headless"];
    args.extend_from_slice(steps);
    let log = run(root, &args);
    let last = log.lines().rev().find(|s| s.starts_with("peak=")).unwrap();
    for fact in facts {
        assert!(last.contains(fact), "{steps:?} expected {fact} in {last}");
    }
}

pub(super) fn ordinary_tag(ea: &str) {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id>3;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES
        (1,'["rain","ai_generated"]','Y',1),(2,'["ai_generated_extra"]','Y',1);"#).unwrap();
    frame(root, &["viewport=1200x1600","settings","label=标签与分辨率筛选",
        "visible=应用筛选并返回首页","absent=排除 AI","absent=仅 AI","back","open",
        "visible=ai_generated","visible=下载原图"], &["page=1/1 count=3 first=1 ", "detail=1 "]);
    let (words, count, first, visible) = match ea {
        "EA-596" => (r#"["AI_GENERATED"]"#, 2, 2, "visible=ai_generated_extra"),
        "EA-597" => (r#"["ai"]"#, 3, 1, "visible=rain"),
        "EA-600" => (r#"["ai_generated_extra"]"#, 2, 1, "visible=ai_generated"),
        _ => unreachable!(),
    };
    db.execute("INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_blacklist',?)",
        [words]).unwrap();
    frame(root, &["open",visible,"visible=下载原图"],
        &[&format!("page=1/1 count={count} first={first} "), &format!("detail={first} ")]);
    db.execute("DELETE FROM ui_pref WHERE key='waterfall_blacklist'", []).unwrap();
    frame(root, &["open","visible=rain","label=›","visible=ai_generated_extra","label=›","visible=Y 3"],
        &["page=1/1 count=3 first=1 ", "detail=3 "]);
}

pub(super) fn toolbar() {
    let dir = sample();
    frame(dir.path(), &["next","click=900,32","visible=画师名 / 别名 / UID","back",
        "click=944,32","visible=暂无下载任务","back","click=988,32","label=抓取任务", "visible=完整重扫",
        "absent=暂无下载任务","back","click=1032,32","click=1076,32","click=1120,32",
        "visible=浏览","back","click=1164,32","visible=等待写入结束并退出程序？",
        "label=继续浏览"], &["theme=dark ", "panel=None fullscreen=true","page=2/4 count=40 first=41 "]);
}

pub(super) fn data() {
    let dir = sample();
    frame(dir.path(), &["viewport=1200x2200","next","settings","visible=数据管理",
        "visible=备份数据库","visible=预览导入","label=还原到新库","label=预览导入",
        "absent=操作完成","absent=确认合并","back","open","visible=Y 41"], &["detail=41 "]);
    frame(dir.path(), &["open","visible=Y 1"], &["page=1/4 count=40 first=1 "]);
}

pub(super) fn theme() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute("DELETE FROM ui_pref WHERE key='waterfall_theme'", []).unwrap();
    frame(root, &["absent=选择主题"], &["theme=light ", "panel=None", "painted=true"]);
    frame(root, &["settings","label=深色主题","back"], &["theme=dark "]);
    assert_eq!(db.query_row("SELECT value FROM ui_pref WHERE key='waterfall_theme'", [],
        |r| r.get::<_,String>(0)).unwrap(), "dark");
    frame(root, &["next"], &["theme=dark ", "page=2/4 count=40 first=41 "]);
}

pub(super) fn drawer() {
    let dir = sample();
    frame(dir.path(), &["viewport=1200x1600","next","settings","visible=数据管理",
        "label=平台账号管理","visible=全平台账号","absent=备份数据库","next",
        "back","visible=备份数据库","back","open","visible=Y 41"], &["detail=41 "]);
}

pub(super) fn return_to_reader() {
    let dir = sample();
    frame(dir.path(), &["next","click=1120,32","visible=数据管理","back",
        "click=944,32","visible=暂无下载任务","back","click=988,32","label=抓取任务", "visible=目录任务",
        "absent=预览导入","back","click=110,155","visible=Y 41"], &["detail=41 "]);
}

// Observe identity across layout and session transitions, not the split ratio itself.
fn task(steps: &[&str]) {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,fail_count)
        VALUES(73,1,1,'failed_retryable',1,7,3);").unwrap();
    let history = || run(root, &["review","diagnostics"]);
    let before = history();
    let mut actions = vec!["next","click=1170,415","label=查看任务 #73",
        "visible=任务 #73 · 画师 #1","visible=状态 failed_retryable · 失败 3 次"];
    actions.extend_from_slice(steps);
    frame(root, &actions, &["page=2/4 count=40 first=41 ","panel=Some(Crawl)"]);
    frame(root, &["crawl","label=抓取任务", "visible=目录任务","absent=任务 #73 · 画师 #1"],
        &["panel=Some(Crawl)"]);
    assert_eq!(history(), before);
}

pub(super) fn reopen() {
    task(&["click=988,32","absent=任务 #73 · 画师 #1","click=988,32","visible=任务 #73 · 画师 #1"]);
}

pub(super) fn resize() {
    task(&["viewport=850x900","visible=任务 #73 · 画师 #1","viewport=1500x960",
        "visible=状态 failed_retryable · 失败 3 次","absent=任务 #74 · 画师 #1"]);
}

pub(super) fn collapse() {
    task(&["label=收起详情","absent=任务 #73 · 画师 #1","visible=目录任务",
        "back","label=查看任务 #73","visible=任务 #73 · 画师 #1"]);
}
