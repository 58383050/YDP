use super::fixtures::*;
use crate::transport;
use std::path::Path;

const DAY: i64 = 86_400_000;
const PROFILE: &str = r#"<html><head><meta name="preload-data" content="{&quot;user&quot;:{&quot;id&quot;:&quot;732&quot;}}"></head><body></body></html>"#;
const USER: &str = r#"{"error":false,"body":{"userId":"732","name":"Owner"}}"#;

fn accounts() -> tempfile::TempDir {
    seed(
        "INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(41,1,'P','732'),(42,1,'D','732')",
    )
}

fn act(root: &Path, action: &str) -> Value {
    cli(root, &["review", "health", "41", action])
}

fn due(root: &Path, days: i64) {
    // Backdate committed state instead of changing the machine clock.
    assert_eq!(
        db(root)
            .execute(
                "UPDATE account_check SET plan=json_set(plan,
        '$.disabledAt',unixepoch()*1000-?1,'$.nextDueAt',unixepoch()*1000-?2)
        WHERE account_id=41 AND state='disabled'",
                (days * DAY, (days - 30) * DAY)
            )
            .unwrap(),
        1
    );
}

fn probe(root: &Path, port: u16) -> Value {
    cli(
        root,
        &["review", "health", "41", "probe", &format!("local:{port}")],
    )
}

#[test]
fn persisted_confirmation_stage_and_cooldown_are_account_local() {
    let dir = accounts();
    let root = dir.path();
    let first = act(root, "disable");
    let plan = &first["record"]["plan"];
    assert_eq!(plan["anchorAt"], plan["disabledAt"]);
    assert_eq!(
        plan["nextDueAt"],
        plan["disabledAt"].as_i64().unwrap() + 30 * DAY
    );
    assert_eq!(
        act(root, "disable"),
        json!({"applied":false,"record":first["record"]})
    );
    let calls = transport::observe(
        |_, _| (200, vec![]),
        |port| {
            assert_eq!(probe(root, port)["status"], "not_due");
            let normal = act(root, "normal");
            assert_eq!(normal["record"]["version"], 2);
            assert_eq!(act(root, "normal")["applied"], false);
            let route = format!("local:{port}");
            assert_eq!(
                cli(root, &["review", "health", "42", "probe", &route])["status"],
                "not_due"
            );
            for (hours, status) in [(23, "cooldown"), (24, "not_due")] {
                db(root)
                    .execute(
                        "UPDATE account_check SET plan=json_set(plan,
                '$.normalSince',unixepoch()*1000-?) WHERE account_id=41",
                        [hours * 3_600_000i64],
                    )
                    .unwrap();
                assert_eq!(probe(root, port)["status"], status);
            }
        },
    );
    assert!(calls.is_empty());
    assert_eq!(
        db(root)
            .query_row(
                "SELECT group_concat(action,',' ORDER BY id)
        FROM account_action",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        "disable,normal"
    );
}

#[test]
fn credible_absence_advances_once_and_offline_catchup_uses_total_age() {
    for (days, expected) in [
        (30, vec![(1, 60), (2, 120), (3, 120), (4, 120)]),
        (240, vec![(3, 120)]),
    ] {
        let d = accounts();
        let root = d.path();
        act(root, "disable");
        due(root, days);
        let calls = transport::observe(
            |i, _| (if i % 2 == 0 { 404 } else { 410 }, vec![]),
            |port| {
                for &(stage, interval) in &expected {
                    db(root)
                        .execute_batch(
                            "UPDATE account_check SET plan=json_set(plan,
                    '$.nextDueAt',min(json_extract(plan,'$.nextDueAt'),unixepoch()*1000))",
                        )
                        .unwrap();
                    let reply = probe(root, port);
                    assert_eq!(reply["status"], "still_not_recovered");
                    let p = &reply["record"]["plan"];
                    assert_eq!(p["stage"], stage);
                    assert_eq!(
                        p["nextDueAt"],
                        p["anchorAt"].as_i64().unwrap() + interval * DAY
                    );
                    assert_eq!(probe(root, port)["status"], "not_due");
                }
            },
        );
        assert_eq!(calls, vec!["/users/732"; expected.len()]);
    }
}

#[test]
fn status_alone_wrong_identity_and_offsite_redirect_do_not_restore() {
    for (code, body) in [
        (403, ""),
        (429, ""),
        (302, ""),
        (410, "maintenance"),
        (200, "login"),
        (200, "<input type=password>"),
        (200, &PROFILE.replace("732", "733")[..]),
        (200, PROFILE),
    ] {
        let d = accounts();
        let root = d.path();
        act(root, "disable");
        due(root, 30);
        let bytes = body.as_bytes().to_vec();
        let calls = transport::observe(
            move |i, _| {
                if i == 0 {
                    (code, bytes.clone())
                } else {
                    (200, USER.replace("732", "733").into_bytes())
                }
            },
            |port| {
                let response = probe(root, port);
                assert_eq!(response["status"], "uncertain");
                let plan = &response["record"]["plan"];
                assert_eq!(plan["stage"], 0);
                assert_eq!(response["record"]["state"], "disabled");
                let delta = plan["nextDueAt"].as_i64().unwrap()
                    - plan["lastObservation"]["at"].as_i64().unwrap();
                assert!((7 * DAY..7 * DAY + 60_000).contains(&delta));
                assert_eq!(probe(root, port)["status"], "not_due");
            },
        );
        assert_eq!(calls[0], "/users/732");
        assert_eq!(calls.len(), if body == PROFILE { 2 } else { 1 });
    }
}

#[test]
fn only_matching_profile_and_api_restore_without_works_or_manual_cooldown() {
    let d = accounts();
    let root = d.path();
    act(root, "disable");
    due(root, 30);
    let calls = transport::observe(
        |i, _| (200, if i == 0 { PROFILE } else { USER }.as_bytes().to_vec()),
        |port| {
            let result = probe(root, port);
            assert_eq!(result["status"], "success");
            assert_eq!(result["record"]["state"], "active");
            assert_eq!(result["record"]["plan"]["normalSince"], 0);
            assert_eq!(probe(root, port)["status"], "not_due");
        },
    );
    assert_eq!(calls, ["/users/732", "/ajax/user/732?full=1"]);
    assert_eq!(
        db(root)
            .query_row(
                "SELECT group_concat(platform||account_uid,',' ORDER BY id)
        FROM account",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        "P732,D732"
    );
    no_download(root);
}

#[test]
fn human_override_during_get_invalidates_the_old_result() {
    let d = accounts();
    let root = d.path();
    act(root, "disable");
    due(root, 30);
    let path = root.join("sample.db");
    let calls = transport::observe(
        move |_, _| {
            rusqlite::Connection::open(&path)
                .unwrap()
                .execute_batch(
                    "UPDATE account_check SET version=version+2,plan=json_set(plan,'$.stage',0,
             '$.nextDueAt',unixepoch()*1000+2592000000) WHERE account_id=41",
                )
                .unwrap();
            (404, vec![])
        },
        |port| {
            assert_eq!(probe(root, port)["status"], "voided");
            assert_eq!(probe(root, port)["status"], "not_due");
        },
    );
    assert_eq!(calls, ["/users/732"]);
    assert_eq!(
        db(root)
            .query_row("SELECT count(*) FROM fault_event WHERE voided=1", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        1
    );
}

#[test]
fn archived_owner_returns_once_and_only_its_next_catalog_run_needs_full_history() {
    let d = accounts();
    let root = d.path();
    db(root)
        .execute_batch(
            "UPDATE account SET first_full_done=1;
        UPDATE account SET status='pending_archive' WHERE id=41;
        UPDATE account SET status='archived' WHERE id=42;
        INSERT OR IGNORE INTO artist_fetch_scope(artist_id) VALUES(1)",
        )
        .unwrap();
    cli(root, &["review", "archive", "41", "confirm"]);
    let calls = transport::observe(
        |i, _| {
            let body = match i {
                0 | 2 => PROFILE.to_string(),
                1 => USER.replace("732", "733"),
                3 => USER.to_string(),
                _ => r#"{"error":false,"body":{"illusts":{},"manga":{}}}"#.to_string(),
            };
            (200, body.into_bytes())
        },
        |port| {
            let route = format!("local:{port}");
            let check = || cli(root, &["review", "archive", "41", "probe", &route]);
            assert_eq!(check()["status"], "unconfirmed");
            let state = || {
                db(root)
                    .query_row(
                        "SELECT group_concat(id||':'||status||':'||first_full_done,',' ORDER BY id)
            FROM account WHERE artist_id=1",
                        [],
                        |r| r.get::<_, String>(0),
                    )
                    .unwrap()
            };
            assert_eq!(state(), "41:archived:1,42:archived:1");
            assert_eq!(
                check(),
                json!({"status":"restored","artist":1,"account":41})
            );
            assert_eq!(check()["status"], "ineligible");
            assert_eq!(state(), "41:active:0,42:archived:1");
            for batch in ["return", "next"] {
                let monitor = cli(root, &["crawl", "run", batch, &route, "1", "41"]);
                assert_eq!(monitor["tasks"][0]["status"], "done");
                assert_eq!(state(), "41:active:1,42:archived:1");
            }
        },
    );
    assert_eq!(
        calls,
        [
            "/users/732",
            "/ajax/user/732?full=1",
            "/users/732",
            "/ajax/user/732?full=1",
            "/ajax/user/732/profile/all",
            "/ajax/user/732/profile/all"
        ]
    );
    assert_eq!(
        db(root)
            .query_row(
                "SELECT group_concat(scope,',' ORDER BY id) FROM crawl_task
        WHERE json_extract(progress_json,'$.account')=41",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        "full_history,incremental"
    );
    no_download(root);
}

#[test]
fn new_same_site_account_finds_older_work_without_moving_the_artist_marker() {
    let dir = seed(
        "INSERT INTO account(id,artist_id,platform,account_uid,first_full_done)
        VALUES(31,1,'Y','old_author',1),(32,1,'Y','second_author',0);
        INSERT OR IGNORE INTO artist_fetch_scope(artist_id) VALUES(1);
        UPDATE work_source SET posted_at=1700000000000 WHERE work_id=100;
        INSERT INTO dpy_marker(artist_id,platform,boundary_work_id,updated_at)
            VALUES(1,'Y',100,1700000000001)",
    );
    let root = dir.path();
    let calls = transport::observe(
        |_, url| {
            let body = if url.contains("page=1") {
                r#"[{"id":777,"tags":"second_author sky","created_at":1600000000}]"#
            } else {
                "[]"
            };
            (200, body.as_bytes().to_vec())
        },
        |port| {
            let route = format!("local:{port}");
            let run = || cli(root, &["crawl", "run", "second", &route, "2", "32"]);
            let report = run();
            assert_eq!(report["tasks"][0]["status"], "done");
            assert_eq!(report["tasks"][0]["artist"], 1);
            assert_eq!(run(), report);
        },
    );
    assert_eq!(calls.len(), 2);
    assert!(calls.iter().all(|path| path.contains("tags=second_author")));
    let conn = db(root);
    let count: i64 = conn
        .query_row(
            "SELECT count(*) FROM crawl_work c
        JOIN work_source w ON w.work_id=c.work_id AND w.source=c.source
        JOIN dpy_marker m ON m.artist_id=c.artist_id AND m.platform=c.source
        JOIN work_source anchor ON anchor.work_id=m.boundary_work_id
        JOIN crawl_task t ON t.round_id=c.round_id AND t.artist_id=c.artist_id
        WHERE w.source_pid='777' AND w.posted_at=1600000000000 AND w.posted_at<anchor.posted_at
        AND m.boundary_work_id=100 AND m.updated_at=1700000000001 AND t.scope='full_history'
        AND c.artist_id=1 AND json_extract(t.progress_json,'$.account')=32",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(count, 1);
    assert_eq!(
        conn.query_row(
            "SELECT count(*) FROM account WHERE first_full_done=1 AND artist_id=1",
            [],
            |r| r.get::<_, i64>(0)
        )
        .unwrap(),
        2
    );
    no_download(root);
}

#[test]
fn startup_incremental_keeps_cached_navigation_live_and_never_replays_a_closed_batch() {
    use std::{
        io::{BufRead, BufReader, Write},
        process::{Command, Stdio},
        sync::mpsc,
        time::Duration,
    };
    let dir = seed(
        "INSERT INTO account(id,artist_id,platform,account_uid,first_full_done)
        VALUES(51,1,'Y','startup',1);
        INSERT OR IGNORE INTO artist_fetch_scope(artist_id) VALUES(1)",
    );
    let root = dir.path();
    let (started, ready) = mpsc::channel();
    let (release, waiting) = mpsc::channel();
    let calls = transport::observe(
        move |i, _| {
            if i == 0 {
                started.send(()).unwrap();
                waiting.recv_timeout(Duration::from_secs(15)).unwrap();
                (
                    200,
                    br#"[{"id":889,"tags":"startup sky","created_at":1700000000}]"#.to_vec(),
                )
            } else {
                (200, b"[]".to_vec())
            }
        },
        |port| {
            let route = format!("local:{port}");
            let startup = ["--crawl", "run", "launch", &route, "2", "51"];
            let mut child = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
                .current_dir(root)
                .args([
                    "headless",
                    "checkpoint",
                    "next",
                    "previous",
                    "open",
                    "back",
                    "checkpoint",
                ])
                .args(startup)
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .spawn()
                .unwrap();
            let mut lines = BufReader::new(child.stdout.take().unwrap()).lines();
            for (index, expected) in [
                "page=1/4 count=40 first=1 ",
                "checkpoint",
                "page=2/4 count=40 first=41 ",
                "page=1/4 count=40 first=1 ",
                "detail=1 similar=2",
                "page=1/4 count=40 first=1 ",
                "checkpoint",
            ]
            .into_iter()
            .enumerate()
            {
                let line = lines.next().unwrap().unwrap();
                assert!(line.contains(expected), "{line}");
                if line == "checkpoint" {
                    if index == 1 {
                        ready.recv_timeout(Duration::from_secs(10)).unwrap();
                        writeln!(child.stdin.as_mut().unwrap(), "continue").unwrap();
                    } else {
                        release.send(()).unwrap();
                        writeln!(child.stdin.as_mut().unwrap(), "continue").unwrap();
                    }
                }
            }
            for line in lines {
                line.unwrap();
            }
            assert!(child.wait_with_output().unwrap().status.success());
            let mut restart = vec!["headless", "idle"];
            restart.extend(startup);
            run(root, &restart);
        },
    );
    assert_eq!(
        calls,
        [
            "/post.json?page=1&limit=100&tags=startup",
            "/post.json?page=2&limit=100&tags=startup"
        ]
    );
    let conn = db(root);
    let count: i64 = conn
        .query_row(
            "SELECT count(*) FROM crawl_round r JOIN crawl_task t ON t.round_id=r.id
        JOIN crawl_work c ON c.round_id=r.id JOIN work_source s ON s.work_id=c.work_id
        WHERE r.batch_id='native/launch' AND r.kind='incremental' AND t.scope='incremental'
        AND t.status='done' AND s.source_pid='889' AND c.artist_id=1",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(count, 1);
}
