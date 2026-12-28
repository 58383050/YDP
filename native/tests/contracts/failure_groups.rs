//! 1054, EA-LAT-ADJ-13/14: the actionable unit is an artist and a cause.
use super::*;

fn alerts() -> TempDir {
    seeded(
        r#"INSERT INTO artist(id,status) VALUES(2,'confirmed');
    INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at) VALUES
        (10,1,1,'queued',1,1),(20,2,1,'queued',1,1),
        (30,1,1,'queued',1,1),(40,1,1,'queued',1,1),(50,1,1,'queued',1,1);
    INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (40,400,'failure','{"reason":"reset"}'),
        (20,200,'failure','{"reason":"reset"}'),
        (30,300,'failure','{"type":"fetch","reason":"reset"}'),
        (50,500,'failure','{"reason":"disk"}'),
        (10,100,'failure','{"reason":"reset"}');"#,
    )
}

fn verify(d: &TempDir, expected: &[(i64, &str, i64, i64, i64)]) {
    let feed = json(d.path(), &["review", "feed"]);
    let card = feed["cards"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["code"] == "B04")
        .unwrap();
    let rows = card["items"].as_array().unwrap();
    assert_eq!(rows.len(), expected.len(), "{card}");
    for &(artist, reason, task, at, count) in expected {
        let item = rows
            .iter()
            .find(|r| r["artistId"] == artist && r["reason"] == reason)
            .unwrap();
        assert_eq!(item["taskId"], task, "{item}");
        assert_eq!(item["lastAt"], at, "{item}");
        assert_eq!(item["occurrences"], count, "{item}");
    }
}

#[test]
fn late_delivery_never_displaces_the_newest_target_or_merges_a_peer_artist() {
    let d = alerts();
    verify(
        &d,
        &[
            (1, "reset", 40, 400, 2),
            (2, "reset", 20, 200, 1),
            (1, "fetch", 30, 300, 1),
            (1, "disk", 50, 500, 1),
        ],
    );
    frame(
        d.path(),
        &[
            "click=1170,415",
            "visible=发生 2 次",
            "absent=查看任务 #10",
            "label=查看任务 #40",
            "visible=任务 #40 · 画师 #1",
        ],
        &["panel=Some(Crawl)"],
    );
}

#[test]
fn recovery_and_recurrence_change_only_the_affected_group() {
    let d = alerts();
    inject(
        d.path(),
        "INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(40,501,'recovery','{}'); UPDATE crawl_task SET status='done' WHERE id=30;",
    );
    verify(
        &d,
        &[
            (1, "reset", 10, 100, 1),
            (2, "reset", 20, 200, 1),
            (1, "disk", 50, 500, 1),
        ],
    );
    inject(
        d.path(),
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(40,502,'failure','{"reason":"reset"}');"#,
    );
    verify(
        &d,
        &[
            (1, "reset", 40, 502, 2),
            (2, "reset", 20, 200, 1),
            (1, "disk", 50, 500, 1),
        ],
    );
    inject(
        d.path(),
        "UPDATE crawl_task SET status='done' WHERE artist_id=1;",
    );
    verify(&d, &[(2, "reset", 20, 200, 1)]);
    frame(
        d.path(),
        &[
            "click=1170,415",
            "absent=查看任务 #40",
            "absent=查看任务 #10",
            "label=查看任务 #20",
            "visible=任务 #20 · 画师 #2",
        ],
        &["panel=Some(Crawl)"],
    );
    inject(d.path(), "UPDATE crawl_task SET status='done' WHERE id=20");
    let feed = json(d.path(), &["review", "feed"]);
    assert!(feed["cards"].as_array().unwrap().iter().all(|c| c["code"] != "B04"));
    frame(d.path(), &["click=1170,415", "absent=抓取失败", "absent=查看任务 #20"], &["panel=Some(Notices)"]);
}
