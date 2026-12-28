use rusqlite::Connection;
use serde_json::{Value, json};
use std::{path::Path, process::Command};

fn cli(root: &Path, args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root)
        .args(args)
        .output()
        .unwrap()
}

fn seed() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let out = cli(
        dir.path(),
        &[
            "seed",
            concat!(env!("CARGO_MANIFEST_DIR"), "/../src/server/db/migrations"),
        ],
    );
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    dir
}

fn call(root: &Path, args: &[&str]) -> Value {
    let out = cli(root, &[&["review"][..], args].concat());
    assert!(
        out.status.success(),
        "{args:?}: {}",
        String::from_utf8_lossy(&out.stderr)
    );
    serde_json::from_slice(&out.stdout).unwrap()
}

#[test]
fn decisions_preserve_evidence_and_defer_stays_pending() {
    let root = seed();
    let db = Connection::open(root.path().join("sample.db")).unwrap();
    db.execute_batch(
        r#"INSERT INTO review_item(kind,subject_key,evidence)
        VALUES('source_conflict','22','[{"sourceId":"D23"}]')"#,
    )
    .unwrap();
    assert_eq!(
        call(root.path(), &["pending"])["items"][0]["evidence"],
        json!([{"sourceId":"D23"}])
    );
    assert_eq!(
        call(root.path(), &["decide", "1", "defer"])["status"],
        "open"
    );
    assert_eq!(call(root.path(), &["feed"])["cards"][0]["code"], "G499");
    assert_eq!(
        call(root.path(), &["decide", "1", "confirm"])["status"],
        "resolved"
    );
    assert_eq!(call(root.path(), &["pending"])["items"], json!([]));
    assert!(
        !cli(root.path(), &["review", "decide", "1", "reject"])
            .status
            .success()
    );
    let chain:String=db.query_row("SELECT group_concat(verdict,',') FROM (SELECT verdict FROM review_decision ORDER BY id)",[],|r|r.get(0)).unwrap();
    assert_eq!(chain, "pause,confirm");
}

fn live(writer: &r275_lab::storage::Writer, args: &[&str]) -> Value {
    r275_lab::review::run(
        writer,
        &args.iter().map(|s| s.to_string()).collect::<Vec<_>>(),
    )
    .unwrap()
}

#[test]
fn grouped_visibility_recurrence_selection_and_restart() {
    use r275_lab::storage::Writer;
    let root = seed();
    let file = root.path().join("sample.db");
    let db = Connection::open(&file).unwrap();
    db.execute_batch("INSERT INTO platform_account(platform,account_uid,platform_username,created_at)
        VALUES('P','2','abc',1),('Y','3','def',1);
        INSERT INTO gallery_account_health(account_id,login_state) VALUES(1,'lapsed'),(2,'lapsed');
        INSERT INTO similarity_round(artist_id,created_at) VALUES(1,201);
        INSERT INTO dpy_computation(decision_seq,created_at) VALUES(10,11);
        INSERT INTO dpy_target(computation_id,artist_id,platform,status,decision_seq)
        VALUES(1,1,'P','partial',10);
        INSERT INTO review_item(kind,subject_key) VALUES('artist_label','23'),('artist_label','24');").unwrap();
    let writer = Writer::open(&file).unwrap();
    let feed = live(&writer, &["feed", "S10-2"]);
    let cards = feed["cards"].as_array().unwrap();
    assert_eq!(
        cards.iter().map(|c| &c["code"]).collect::<Vec<_>>(),
        vec!["A02", "A01", "A15", "S10-2"]
    );
    assert_eq!(cards[0]["count"], 1);
    assert_eq!(cards[3]["count"], 2);
    assert_eq!(feed["unread"], 3);
    assert_eq!(feed["similarity"], "red");
    assert_eq!(
        live(&writer, &["clear", "all"])["cards"]
            .as_array()
            .unwrap()
            .len(),
        4
    );
    live(&writer, &["decide", "1", "reject"]);
    let after = live(&writer, &["feed"]);
    assert_eq!(after["cards"][3]["count"], 1);
    assert_eq!(after["cards"][3]["unread"], false);
    live(&writer, &["decide", "2", "reject"]);
    assert_eq!(live(&writer, &["feed"])["cards"][3]["resolved"], true);
    db.execute_batch(
        "INSERT INTO review_item(kind,subject_key) VALUES('artist_label','25');
        DELETE FROM artist_selection;",
    )
    .unwrap();
    let recurrence = live(&writer, &["feed"]);
    assert_eq!(recurrence["similarity"], "empty");
    assert_eq!(recurrence["cards"][3]["unread"], true);
    assert_eq!(recurrence["cards"][3]["resolved"], false);
    db.execute_batch("UPDATE similarity_round SET status='completed',completed_at=301,completed_seq=2,reordered=1 WHERE id=2;").unwrap();
    let completion = live(&writer, &["feed", "A01"]);
    assert_eq!(completion["similarity"], "empty");
    db.execute_batch("INSERT INTO artist_selection VALUES(1)")
        .unwrap();
    assert_eq!(live(&writer, &["feed"])["similarity"], "green");
    assert_eq!(completion["cards"][1]["unread"], false);
    assert_eq!(completion["cards"][1]["resolved"], true);
    assert!(
        completion["cards"][1]["items"][0]["title"]
            .as_str()
            .unwrap()
            .contains("重排")
    );
    assert_eq!(live(&writer, &["clear", "A01"])["cards"][1]["code"], "A15");
    live(&writer, &["decide", "3", "reject"]);
    writer.shutdown().unwrap();
    let restart = call(root.path(), &["feed"]);
    assert_eq!(restart["unread"], 2);
    db.execute(
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=2",
        [],
    )
    .unwrap();
    assert_eq!(call(root.path(), &["feed"])["similarity"], "red");
}

#[test]
fn missing_source_snooze_is_idempotent_and_archived_sources_are_not_missing() {
    let root = seed();
    let dir = root.path();
    let db = Connection::open(dir.join("sample.db")).unwrap();
    for (i, months) in [1, 2, 4, 4].iter().enumerate() {
        let result = call(dir, &["snooze", "1", "P"]);
        assert_eq!(result["count"], i + 1);
        let diff: i64 = db
            .query_row(
                "SELECT (strftime('%Y',?1/1000,'unixepoch','localtime')-
            strftime('%Y','now','localtime'))*12+strftime('%m',?1/1000,'unixepoch','localtime')-
            strftime('%m','now','localtime')",
                [result["until"].as_i64().unwrap()],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(diff, *months);
        assert_eq!(call(dir, &["snooze", "1", "P"]), result);
        assert_eq!(
            call(dir, &["reminders", "1"])["items"]
                .as_array()
                .unwrap()
                .len(),
            2
        );
        db.execute("UPDATE source_reminder_snooze SET until_at=1", [])
            .unwrap();
    }
    db.execute_batch("INSERT INTO account(artist_id,platform,account_uid,status) VALUES(1,'P','3','pending_archive')").unwrap();
    assert_eq!(
        call(dir, &["archive", "1", "confirm"])["status"],
        "archived"
    );
    assert!(!cli(dir, &["review", "snooze", "1", "P"]).status.success());
}

#[test]
fn binding_protects_existing_owner_and_confirmation_does_not_finish_first_crawl() {
    let root = seed();
    let dir = root.path();
    let db = Connection::open(dir.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO artist(id) VALUES(2);
        INSERT INTO binding_candidate(artist_id,platform,account_uid) VALUES(1,'P','501'),(2,'P','501');").unwrap();
    assert_eq!(call(dir, &["feed"])["cards"][0]["count"], 2);
    assert_eq!(call(dir, &["binding", "1", "confirm"])["accountId"], 1);
    assert!(
        !cli(dir, &["review", "binding", "2", "confirm"])
            .status
            .success()
    );
    assert_eq!(call(dir, &["binding", "2", "reject"])["status"], "denied");
    let owner: (i64, String, i64) = db
        .query_row(
            "SELECT artist_id,binding_origin,first_full_done FROM account WHERE account_uid='501'",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .unwrap();
    assert_eq!(owner, (1, "manual".to_owned(), 0));
}

#[test]
fn audit_failure_rolls_back_ownership_and_conflict_gates_confirmation() {
    let dir = seed();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(r#"INSERT INTO review_item(kind,subject_key,evidence) VALUES
        ('work_owner_pending','11','[{"sourceId":"22"}]'),('source_conflict','11','[{"authorUid":"1"}]');"#).unwrap();
    let args = ["review", "decide", "1", "confirm", r#"{"mainArtistId":1}"#];
    let blocked = cli(root, &args);
    assert!(!blocked.status.success());
    assert!(String::from_utf8_lossy(&blocked.stderr).contains("ownership blocked"));
    call(root, &["decide", "2", "reject"]);
    db.execute_batch("CREATE TRIGGER stop_audit BEFORE INSERT ON review_decision BEGIN SELECT RAISE(ABORT,'audit failure'); END;").unwrap();
    let failed = cli(root, &args);
    assert!(!failed.status.success());
    assert!(String::from_utf8_lossy(&failed.stderr).contains("audit failure"));
    let state = db.query_row(
        "SELECT status, (SELECT count(*) FROM work_attribution WHERE pid=11),
            (SELECT count(*) FROM review_decision WHERE item_id=1)
         FROM review_item WHERE id=1",
        [],
        |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?, r.get::<_, i64>(2)?)),
    ).unwrap();
    assert_eq!(state, ("open".to_owned(), 0, 0));
    assert_eq!(
        db.query_row("SELECT count(*) FROM work_participant", [], |r| r
            .get::<_, i64>(0))
            .unwrap(),
        0
    );
    db.execute_batch("DROP TRIGGER stop_audit").unwrap();
    assert_eq!(call(root, &args[1..])["status"], "resolved");
    assert_eq!(
        db.query_row(
            "SELECT main_artist_id FROM work_attribution WHERE pid=11",
            [],
            |r| r.get::<_, i64>(0)
        )
        .unwrap(),
        1
    );
}

#[test]
fn diagnostics_do_not_echo_messages_credentials_or_decisions() {
    let dir = seed();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch(
        r#"INSERT INTO log_entry(ts,category,level,message,detail_json)
        VALUES(17,'crawl','ERROR','D:\private\cookie=sensitive','{"password":"sensitive"}');
        INSERT INTO crawl_task(round_id,artist_id,status,created_at,updated_at,fail_count)
        VALUES(1,1,'failed_retryable',10,17,1);
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(1,17,'native_http','{"result":"http_429","token":"sensitive"}');"#,
    )
    .unwrap();
    let result = call(dir.path(), &["diagnostics"]);
    assert!(!result.to_string().contains("sensitive"));
    assert_eq!(result["errors"][0]["ts"], 17);
    assert_eq!(result["tasks"][0]["failures"], 1);
    assert_eq!(result["requests"][0]["http"], 429);
    assert_eq!(call(dir.path(), &["feed"])["cards"][0]["code"], "B04");
}
