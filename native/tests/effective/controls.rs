use super::fixtures::*;
use crate::transport;
use std::{fs, time::Duration};

#[test]
fn source_shortcuts_use_the_numbered_identity_without_selecting_or_visiting_on_hover() {
    let d = seed(
        "INSERT INTO account(id,artist_id,platform,account_uid,status) VALUES
        (21,1,'P','732','active'),(22,1,'P','733','active'),(23,1,'P','734','archived'),
        (24,1,'Y','111','active'),(25,1,'D','222','active')",
    );
    let root = d.path();
    frame(
        root,
        &[
            "next",
            "artists",
            "visible=已选 1",
            "absent=P3",
            "hover-label=P2",
            "url=",
            "visible=已选 1",
            "absent=来源管理 · Studio 01",
            "right-label=P2",
            "visible=P / 733",
            "absent=P / 732",
            "visible=确认停用",
            "url=",
            "back",
            "absent=确认停用",
            "visible=P2",
            "label=P2",
            "url=https://www.pixiv.net/users/733",
            "hover=2,210",
            "url=",
            "label=P1",
            "url=https://www.pixiv.net/users/732",
            "label=Y",
            "url=https://yande.re/user/show/111",
            "label=D",
            "url=https://danbooru.donmai.us/users/222",
            "visible=已选 1",
            "back",
        ],
        &["page=2/4 count=40 first=41 ", "panel=None"],
    );
    assert_eq!(
        db(root)
            .query_row("SELECT count(*) FROM account_action", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        0
    );
    no_download(root);
}

#[test]
fn source_modal_closes_before_sidebar_and_disable_only_hides_that_link() {
    let d = seed(
        "INSERT INTO account(id,artist_id,platform,account_uid) VALUES(21,1,'P','732');
        INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Outside','current');
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES(22,2,'P','733')",
    );
    let root = d.path();
    frame(
        root,
        &[
            "next",
            "artists",
            "label=画师名 / 别名 / UID",
            "paste=Studio",
            "label=＋",
            "visible=来源管理 · Studio 01",
            "visible=P / 732",
            "absent=P / 733",
            "back",
            "absent=关闭来源管理",
            "visible=已选总数 1 · 当前筛选内已选 1",
            "label=＋",
            "label=确认停用",
            "wait-visible=确认正常",
            "label=关闭来源管理",
            "absent=P",
            "label=重置筛选",
            "visible=Outside",
            "label=来源 · Studio 01",
            "label=Outside",
            "unique=P",
            "url=",
        ],
        &["page=2/4 count=40 first=41 ", "panel=Some(Artists)"],
    );
    frame(
        root,
        &[
            "artists",
            "label=画师名 / 别名 / UID",
            "paste=Studio",
            "absent=P",
            "label=＋",
            "label=确认正常",
            "wait-visible=确认停用",
            "label=关闭来源管理",
            "label=P",
            "url=https://www.pixiv.net/users/732",
        ],
        &["artist=Studio 01 "],
    );
    assert_eq!(
        db(root)
            .query_row(
                "SELECT group_concat(account_id||action,',' ORDER BY id)
        FROM account_action",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        "21disable,21normal"
    );
}

#[test]
fn keyboard_priority_edits_are_drafts_until_explicit_commit() {
    let d = seed(
        "INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','active','https://www.sakugabooru.com');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','S',3);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'S','999',1)",
    );
    let root = d.path();
    let order = |dimension: &str| {
        db(root)
            .query_row(
                "SELECT group_concat(source,',' ORDER BY position)
        FROM source_priority WHERE dimension=?",
                [dimension],
                |r| r.get::<_, String>(0),
            )
            .unwrap()
    };
    for save in [false, true] {
        frame(
            root,
            &[
                "viewport=1200x2200",
                "settings",
                "label=来源优先级",
                "unique=S",
                "label=S",
                "up",
                "up",
                "up",
                "up",
                "down",
                "up",
                "absent=自动保存",
                if save {
                    "label=保存更改"
                } else {
                    "label=取消更改"
                },
            ],
            &["panel=Some(Settings)"],
        );
        assert_eq!(order("image"), if save { "S,Y,P,D" } else { "Y,P,D,S" });
        assert_eq!(order("name"), "Y,D,P");
        frame(
            root,
            &[
                "open",
                if save { "visible=S 999" } else { "visible=Y 1" },
                if save { "absent=Y 1" } else { "absent=S 999" },
            ],
            &["detail=1 "],
        );
    }
    no_download(root);
}

#[test]
fn four_successful_bindings_survive_a_conflict_and_retry_uses_the_committed_name() {
    let d = seed(
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','805');
        WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<5)
        INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
        SELECT i,1,'P',800+i,printf('Author %d',i),'[]' FROM n",
    );
    let root = d.path();
    let count = || {
        db(root)
            .query_row("SELECT count(*) FROM account WHERE artist_id<>1", [], |r| {
                r.get::<_, i64>(0)
            })
            .unwrap()
    };
    let mut owners = std::collections::HashSet::new();
    for id in 1..=5 {
        let key = id.to_string();
        let args = ["review", "binding", &key, "split"];
        if id == 5 {
            let fail = command(root, &args);
            assert!(!fail.status.success());
            assert!(String::from_utf8_lossy(&fail.stderr).contains("账号已关联"));
            assert_eq!(count(), 4);
            db(root)
                .execute_batch(
                    "UPDATE binding_candidate SET account_uid='806',
                display_name='Author 5' WHERE id=5 AND status='pending'",
                )
                .unwrap();
        }
        let result = cli(root, &args);
        assert_eq!(result["displayName"], format!("Author {id}"));
        assert_ne!(result["displayName"], "Studio 01");
        assert!(owners.insert(result["artistId"].as_i64().unwrap()));
        assert!(!command(root, &args).status.success());
        assert_eq!(count(), id);
    }
    assert_eq!(owners.len(), 5);
    assert_eq!(
        db(root)
            .query_row(
                "SELECT count(*) FROM artist_fetch_scope
        WHERE artist_id<>1",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        5
    );
}

#[test]
fn enabled_ports_expand_in_place_and_disabled_neighbors_stay_hidden() {
    let d = seed(
        "DELETE FROM site_port;
        INSERT INTO site_port(source,port,enabled)
        VALUES('Y',48111,1),('P',48112,1),('D',48113,1),('Y',48114,0)",
    );
    let root = d.path();
    frame(
        root,
        &[
            "next",
            "crawl",
            "visible=已启用端口",
            "absent=Y · 48114",
            "label=Y · 48111",
            "visible=Y · 48111|Y · 48111 · 已启用",
            "absent=P · 48112 · 已启用",
            "label=P · 48112",
            "visible=P · 48112 · 已启用",
            "visible=Y · 48111 · 已启用",
            "label=D · 48113",
            "absent=Y · 48111 · 已启用",
            "visible=D · 48113 · 已启用",
            "viewport=390x970",
            "visible=D · 48113|P · 48112|Y · 48111",
            "label=D · 48113",
            "absent=D · 48113 · 已启用",
            "visible=P · 48112 · 已启用",
            "label=抓取成果",
            "absent=已启用端口",
            "visible=当前批次总览",
            "back",
        ],
        &["panel=None", "page=2/4 count=40 first=41 "],
    );
    assert_eq!(
        db(root)
            .query_row("SELECT sum(enabled) FROM site_port", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        3
    );
}

#[test]
fn formal_download_joins_an_inflight_preview_and_preserves_the_cover() {
    let d = seed("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3");
    let root = d.path();
    let original = fs::read(root.join("covers/8.webp")).unwrap();
    let thumb = fs::read(root.join("covers/3.webp")).unwrap();
    let bytes = original.clone();
    let calls = transport::observe(
        move |_, _| {
            std::thread::sleep(Duration::from_millis(650));
            (200, bytes.clone())
        },
        |port| {
            db(root)
                .execute(
                    "UPDATE work_source SET origin_url=? WHERE work_id=3",
                    [format!("http://127.0.0.1:{port}/full.webp")],
                )
                .unwrap();
            frame(
                root,
                &[
                    "first-frame=open",
                    "painted=下载原图",
                    "first-frame=label=下载原图",
                    "painted=作品 #3 · 等待高清原图",
                    "absent=本次下载已完成",
                    "wait-visible=本次下载已完成",
                    "back",
                    "visible=Y 3",
                ],
                &["detail=3 ", "original=true"],
            );
        },
    );
    assert_eq!(calls, ["/full.webp"]);
    let history = cli(root, &["download", "history"]);
    let saved = history["history"].as_array().unwrap();
    assert_eq!(saved.len(), 1);
    assert_eq!(saved[0]["workId"], 3);
    let path = saved[0]["fileRelPath"].as_str().unwrap();
    assert_eq!(
        fs::read(root.join("originals").join(path)).unwrap(),
        original
    );
    assert_eq!(fs::read(root.join("covers/3.webp")).unwrap(), thumb);
}

#[test]
fn additional_sources_require_admission_and_close_without_changing_the_owner() {
    let d = seed(
        "INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','pending_verification','https://www.sakugabooru.com');
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES(25,1,'S','721')",
    );
    let root = d.path();
    frame(
        root,
        &["artists", "absent=其他来源", "absent=S / 721"],
        &["artist=Studio 01 "],
    );
    db(root)
        .execute_batch(
            "UPDATE source_adapter SET state='active' WHERE source='S';
        WITH RECURSIVE n(i) AS (SELECT 722 UNION ALL SELECT i+1 FROM n WHERE i<761)
        INSERT INTO account(artist_id,platform,account_uid) SELECT 1,'S',i FROM n",
        )
        .unwrap();
    frame(
        root,
        &[
            "viewport=930x580",
            "next",
            "artists",
            "label=其他来源",
            "visible=S / 721",
            "absent=S / 760",
            "hover-label=S / 723",
            "scroll=-420",
            "absent=S / 721",
            "visible=已选 1",
            "url=",
            "back",
            "absent=S / 723",
            "visible=其他来源",
            "label=其他来源",
            "label=其他来源",
            "absent=S / 721",
            "visible=Studio 01",
            "url=",
        ],
        &["artist=Studio 01 ", "page=2/4 count=40 first=41 "],
    );
    db(root)
        .execute(
            "UPDATE source_adapter SET state='disabled' WHERE source='S'",
            [],
        )
        .unwrap();
    frame(
        root,
        &["artists", "absent=其他来源"],
        &["artist=Studio 01 "],
    );
    no_download(root);
}

#[test]
fn source_filter_uses_the_visible_winner_without_promoting_a_lower_priority_copy() {
    let d = seed(
        "INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(1,'D','901',1),(2,'D','902',2);
        DELETE FROM work_source WHERE work_id=2 AND source='Y'",
    );
    let root = d.path();
    frame(
        root,
        &[
            "viewport=1200x1900",
            "settings",
            "label=标签与分辨率筛选",
            "label=仅 D",
            "label=应用筛选并返回首页",
        ],
        &["page=1/1 count=1 first=2 "],
    );
    frame(
        root,
        &[
            "open",
            "visible=D 902",
            "absent=D 901",
            "back",
            "viewport=1200x1900",
            "settings",
            "label=标签与分辨率筛选",
            "label=不限来源",
            "label=应用筛选并返回首页",
        ],
        &["page=1/4 count=40 first=1 "],
    );
    frame(
        root,
        &["open", "visible=Y 1", "absent=D 901"],
        &["detail=1 "],
    );
    no_download(root);
}

#[test]
fn restart_recovers_the_unfinished_marker_without_creating_a_second_decision() {
    let d = seed(
        "INSERT INTO account(artist_id,platform,account_uid,first_full_done)
        VALUES(1,'Y','owner',0)",
    );
    let root = d.path();
    let mark = cli(root, &["review", "mark", "6", "Y", "6", "confirm"]);
    assert_eq!(mark["status"], "failed");
    let batch = mark["computationId"].to_string();
    let lookup = || cli(root, &["review", "feed"])["cards"][0]["items"][0]["batch"].clone();
    assert_eq!(lookup(), mark["computationId"]);
    frame(root, &["next", "back"], &["artist=Studio 01 "]);
    assert_eq!(lookup(), mark["computationId"]);
    db(root)
        .execute(
            "UPDATE account SET first_full_done=1 WHERE platform='Y'",
            [],
        )
        .unwrap();
    let args = ["review", "retry-marker", &batch, "confirm"];
    let done = cli(root, &args);
    assert_eq!(done["decisionSeq"], mark["decisionSeq"]);
    assert_eq!(done["status"], "completed");
    assert!(!command(root, &args).status.success());
    assert_eq!(
        db(root)
            .query_row(
                "SELECT count(*) FROM dpy_marker WHERE artist_id=1 AND platform='Y'",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        1
    );
}

#[test]
fn asynchronous_glosses_stay_beside_originals_through_a_text_drag() {
    let d = seed(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["blue_eyes","unmapped_b50","rain"]','Y',1)"#,
    );
    let root = d.path();
    frame(
        root,
        &[
            "open",
            "visible=blue_eyes",
            "unique=蓝眼",
            "visible=unmapped_b50",
            "visible=rain",
            "unique=雨",
            "absent=翻译失败",
            "press-label=蓝眼",
            "hover-label=雨",
            "advance-ms=450",
            "unique=蓝眼",
            "visible=blue_eyes",
            "visible=rain",
            "url=",
            "release-label=雨",
            "unique=雨",
            "url=",
            "back",
            "open",
            "unique=蓝眼",
        ],
        &["detail=1 ", "image=Y tags=Y"],
    );
    assert_eq!(
        db(root)
            .query_row("SELECT tags_json FROM work_meta WHERE work_id=1", [], |r| r
                .get::<_, String>(0))
            .unwrap(),
        r#"["blue_eyes","unmapped_b50","rain"]"#
    );
    no_download(root);
}

#[test]
fn danbooru_profile_suppresses_duplicate_and_conflicting_artist_tags_only() {
    let d = seed(
        r#"UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'D','1234',1);
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'{"tags":["Studio 01","Wrong","Blue","Blue"],"types":{"Studio 01":"artist",
        "Wrong":"artist","Blue":"character"}}','D',1)"#,
    );
    frame(
        d.path(),
        &[
            "open",
            "visible=D 1234",
            "unique=Studio 01",
            "absent=Wrong",
            "unique=Blue",
            "absent=Y 1",
        ],
        &["detail=1 ", "image=D tags=D"],
    );
    assert_eq!(
        db(d.path())
            .query_row(
                "SELECT json_array_length(tags_json,'$.tags')
        FROM work_meta WHERE work_id=1",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        4
    );
}
