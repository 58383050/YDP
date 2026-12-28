use super::*;
use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};

// N5
#[test]
fn diagnostic_http_range_is_inclusive_and_rejects_extra_digits() {
    let dir = sample();
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at)
        VALUES(10,1,1,'queued',1,2);
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,1,'native_http','{"result":"http_99"}'),
        (10,2,'native_http','{"result":"http_100"}'),
        (10,3,'native_http','{"result":"http_599"}'),
        (10,4,'native_http','{"result":"http_1000"}');"#,
    );
    assert_eq!(
        json(root, &["review", "diagnostics"])["requests"],
        serde_json::json!([
            {"ts":4,"kind":"native_http","taskId":10,"http":null},
            {"ts":3,"kind":"native_http","taskId":10,"http":599},
            {"ts":2,"kind":"native_http","taskId":10,"http":100},
            {"ts":1,"kind":"native_http","taskId":10,"http":null}
        ])
    );
}

// N6
#[test]
fn missing_tag_domain_leaves_the_original_artwork_link_clickable() {
    let dir = sample();
    inject(
        dir.path(),
        r#"UPDATE source_adapter SET target_domain=NULL WHERE source='Y';
        UPDATE work_source SET origin_url='https://www.pixiv.net/artworks/55' WHERE work_id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["ink"]','Y',1);"#,
    );
    let frame = gui(
        dir.path(),
        &[
            "open",
            "absent=Y 1",
            "label=ink",
            "url=",
            "label=原站",
            "url=https://www.pixiv.net/artworks/55",
        ],
    );
    assert!(frame.contains("detail=1 "), "{frame}");
}

// N7
#[test]
fn confirming_a_tied_release_does_not_consume_the_next_tick() {
    let dir = sample();
    let root = dir.path();
    inject(root, "UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=45;");
    let mut reader = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root)
        .args([
            "headless",
            "next",
            "visible=新站（Y）刚入流 1 张作品",
            "checkpoint",
            "label=显示全部",
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut lines = BufReader::new(reader.stdout.take().unwrap()).lines();
    assert!(lines.by_ref().any(|line| line.unwrap().trim() == "checkpoint"));
    inject(root, "UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=46;");
    writeln!(reader.stdin.take().unwrap(), "continue").unwrap();
    let last = lines.map(Result::unwrap).filter(|s| s.starts_with("peak=")).last().unwrap();
    assert!(reader.wait().unwrap().success());
    assert!(last.contains("page=2/4 "), "{last}");
    gui(root, &["next", "absent=只看新站"]);

    inject(root, "UPDATE crawl_work SET initial_site=1,released_at=101 WHERE work_id=47;");
    let frame = gui(
        root,
        &["next", "visible=新站（Y）刚入流 1 张作品", "label=只看新站"],
    );
    assert!(frame.contains("count=1 first=47 "), "{frame}");
}

// N17
#[test]
fn invalid_image_ordinals_remain_part_of_the_archived_post_id() {
    for pid in ["9988!0", "9988!2x", "9988!"] {
        let dir = sample();
        Connection::open(dir.path().join("sample.db"))
            .unwrap()
            .execute(
                "UPDATE work_source SET source='TWITTER',source_pid=? WHERE work_id=1",
                [pid],
            )
            .unwrap();
        saved(&dir, &format!("Studio 01/twitter {pid} p0 Studio 01.png"));
    }
}

fn pending_sites() -> TempDir {
    let dir = sample();
    inject(
        dir.path(),
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Artist 10','current'),(3,'Artist 2','current');
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES
        (2,'P','7301','pending_archive'),(2,'D','921','pending_archive'),
        (3,'P','73012','active');
        UPDATE crawl_work SET artist_id=2 WHERE work_id IN (42,161);
        UPDATE crawl_work SET artist_id=3 WHERE work_id=41;",
    );
    dir
}

fn review_cards(root: &Path) -> Vec<Value> {
    let mut feed = json(root, &["review", "feed"]);
    let cards = feed["cards"].as_array_mut().unwrap();
    // A01 reflects selection, which changes intentionally in N32.
    cards.retain(|card| card["code"] != "A01");
    std::mem::take(cards)
}

// N19
#[test]
fn both_pending_site_identities_belong_to_the_single_filtered_owner() {
    let dir = pending_sites();
    gui(
        dir.path(),
        &[
            "artists",
            "label=异常筛选",
            "visible=待人工确认 1 位画师",
            "visible=Artist 10",
            "absent=Artist 2",
        ],
    );
    let cards = review_cards(dir.path());
    let card = cards.iter().find(|c| c["code"] == "A03").unwrap();
    assert_eq!(card["count"], 2);
    let mut identities: Vec<_> = card["items"]
        .as_array()
        .unwrap()
        .iter()
        .map(|item| {
            (
                item["artistId"].as_i64().unwrap(),
                item["platform"].as_str().unwrap(),
                item["uid"].as_str().unwrap(),
            )
        })
        .collect();
    identities.sort_unstable();
    assert_eq!(identities, [(2, "D", "921"), (2, "P", "7301")]);
}

// N32 / EA-389-04
#[test]
fn two_idle_intervals_after_selection_preserve_manual_review_and_selection() {
    let dir = pending_sites();
    let root = dir.path();
    inject(root, "UPDATE account SET status='pending_archive' WHERE artist_id=3;");
    let before = review_cards(root);
    let archive = before.iter().find(|c| c["code"] == "A03").unwrap();
    assert_eq!(archive["items"].as_array().unwrap().len(), 3);
    let frame = gui(
        root,
        &[
            "artists",
            "label=异常筛选",
            "visible=待人工确认 2 位画师",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "idle",
            "click=20,@Artist 2",
            "idle",
            "idle",
            "visible=待人工确认 2 位画师",
            "visible=Artist 2|Artist 10",
            "visible=已选总数 2 · 当前筛选内已选 1",
        ],
    );
    assert!(frame.contains("panel=Some(Artists)"), "{frame}");
    assert_eq!(review_cards(root), before);
    let db = Connection::open(root.join("sample.db")).unwrap();
    let selected = db
        .prepare("SELECT artist_id FROM artist_selection ORDER BY artist_id")
        .unwrap()
        .query_map([], |row| row.get::<_, i64>(0))
        .unwrap()
        .collect::<Result<Vec<_>, _>>()
        .unwrap();
    assert_eq!(selected, [1, 3]);
}

// N34
#[test]
fn disabling_from_the_lapse_notice_preserves_the_valid_same_site_neighbor() {
    let dir = sample();
    let root = dir.path();
    inject(
        root,
        "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(9,'P','100','Valid',1),(10,'P','200','Expired',1);
        INSERT INTO gallery_account_health(account_id,login_state)
        VALUES(9,'valid'),(10,'lapsed');",
    );
    let feed = json(root, &["review", "feed"]);
    let notice = feed["cards"].as_array().unwrap().iter().find(|c| c["code"] == "A02").unwrap();
    assert_eq!(notice["count"], 1);
    assert_eq!(notice["items"][0]["platform"], "P");
    let log = run(
        root,
        &[
            "headless",
            "click=1170,415",
            "label=前往账号管理",
            "visible=100  Valid|200  Expired",
            "visible=上次校验有效|登录已失效",
            "label=停用",
            "visible=上次校验有效|已停用",
            "back",
            "label=清除全部已解决",
            "back",
        ],
    );
    let frames: Vec<_> = log.lines().filter(|line| line.starts_with("peak=")).collect();
    assert!(frames[2].contains("panel=Some(Accounts)"), "{log}");
    assert!(frames[4].contains("panel=Some(Notices)"), "{log}");
    assert!(frames[6].contains("panel=None"), "{log}");
    let db = Connection::open(root.join("sample.db")).unwrap();
    for (id, expected) in [(9, "P/100/Valid/active/valid"), (10, "P/200/Expired/disabled/lapsed")] {
        let actual: String = db.query_row(
            "SELECT a.platform||'/'||a.account_uid||'/'||a.platform_username||'/'||
             a.status||'/'||h.login_state FROM platform_account a
             JOIN gallery_account_health h ON h.account_id=a.id WHERE a.id=?",
            [id],
            |row| row.get(0),
        ).unwrap();
        assert_eq!(actual, expected);
    }
}
