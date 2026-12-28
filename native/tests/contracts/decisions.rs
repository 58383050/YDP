use super::*;
use serde_json::json;

const BELL: &str = "click=1170,415";
const CANDIDATE: &str = r#"INSERT INTO binding_candidate
    (id,artist_id,platform,account_uid,display_name,evidence)
    VALUES(12,1,'P','701','Candidate','[{"source":"Y"}]');"#;
const ARCHIVE: &str = "INSERT INTO account(id,artist_id,platform,account_uid,status)
    VALUES(51,1,'P','771','pending_archive'),(52,1,'D','772','pending_archive');";

fn cards(root: &Path) -> Value {
    json(root, &["review", "feed"])["cards"].take()
}

#[test]
fn distinct_subjects_have_separate_evidence_and_expansion_state() {
    let dir = seeded(
        r#"INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(8,'source_conflict','0022','[{"sourceId":"Y8"}]'),
              (9,'source_conflict','22','[{"sourceId":"D9"}]');"#,
    );
    let root = dir.path();
    let before = json(root, &["review", "pending"]);
    frame(
        root,
        &[
            BELL,
            "label=待审核",
            "visible=source_conflict · 22|source_conflict · 0022",
            "label=查看依据",
            r#"visible=[{"sourceId":"Y8"}]"#,
            r#"absent=[{"sourceId":"D9"}]"#,
            "label=查看依据",
            r#"absent=[{"sourceId":"Y8"}]"#,
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(json(root, &["review", "pending"]), before);
}

#[test]
fn unsupported_review_requires_special_handling_and_survives_a_refused_confirmation() {
    let dir =
        seeded("INSERT INTO review_item(id,kind,subject_key) VALUES(7,'artist_label','P:032');");
    let root = dir.path();
    let before = cards(root);
    assert_eq!(before[0]["zone"], "normal");
    assert!(
        !command(root, &["review", "decide", "7", "confirm"])
            .status
            .success()
    );
    assert_eq!(cards(root), before);
    frame(
        root,
        &[
            BELL,
            "label=定位审核项",
            "visible=artist_label · P:032",
            "absent=确认",
            "visible=暂缓",
            "label=拒绝",
            "visible=暂无待处理项目",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(cards(root), json!([]));
}

#[test]
fn empty_conflict_cannot_be_confirmed_and_does_not_erase_a_prior_pause() {
    let dir = seeded(
        "INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(42,'source_conflict','33','[]');",
    );
    let root = dir.path();
    json(root, &["review", "decide", "42", "defer"]);
    let paused = json(root, &["review", "pending"]);
    assert_eq!(paused["items"][0]["lastVerdict"], "pause");
    assert!(
        !command(root, &["review", "decide", "42", "confirm"])
            .status
            .success()
    );
    assert_eq!(json(root, &["review", "pending"]), paused);
    assert_eq!(cards(root)[0]["items"], paused["items"]);
}

#[test]
fn candidate_preview_keeps_artist_and_account_distinct_and_is_read_only() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    let before = cards(root);
    let card = &before[0];
    assert_eq!(card["code"], "A04");
    assert_eq!(card["zone"], "normal");
    assert_eq!(card["items"][0]["artistId"], 1);
    assert_eq!(card["items"][0]["uid"], "701");
    assert_eq!(card["items"][0]["evidence"], json!([{"source":"Y"}]));
    frame(
        root,
        &[
            BELL,
            "visible=Studio 01",
            "visible=Candidate",
            "visible=701",
            "visible=确认关联",
            "visible=拒绝关联",
            "back",
        ],
        &["artist=Studio 01 ", "panel=None"],
    );
    assert_eq!(cards(root), before);
}

#[test]
fn confirming_a_candidate_removes_its_missing_source_and_disallows_reversal_by_replay() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    let reminders = || json(root, &["review", "reminders", "1"])["items"].take();
    let pixiv = json!({"platform":"P"});
    assert!(reminders().as_array().unwrap().contains(&pixiv));
    frame(
        root,
        &[
            BELL,
            "label=确认关联",
            "absent=确认关联",
            "visible=清除",
            "label=清除",
            "visible=暂无通知",
        ],
        &["panel=Some(Notices)"],
    );
    assert!(
        !command(root, &["review", "binding", "12", "reject"])
            .status
            .success()
    );
    assert!(!reminders().as_array().unwrap().contains(&pixiv));
    let db = Connection::open(root.join("sample.db")).unwrap();
    let owners = db
        .prepare("SELECT artist_id FROM account WHERE platform='P' AND account_uid='701'")
        .unwrap()
        .query_map([], |row| row.get::<_, i64>(0))
        .unwrap()
        .collect::<rusqlite::Result<Vec<_>>>()
        .unwrap();
    assert_eq!(owners, [1]);
    assert_eq!(cards(root), json!([]));
}

#[test]
fn rejecting_one_candidate_keeps_the_other_pending_without_binding_either() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    let remaining = cards(root);
    let due = json(root, &["review", "reminders", "1"]);
    inject(
        root,
        "INSERT INTO binding_candidate(id,artist_id,platform,account_uid)
        VALUES(14,1,'D','702');",
    );
    assert_eq!(cards(root)[0]["count"], 2);
    assert_eq!(
        json(root, &["review", "binding", "14", "reject"])["status"],
        "denied"
    );
    assert_eq!(cards(root), remaining);
    assert_eq!(json(root, &["review", "reminders", "1"]), due);
    assert!(
        !command(root, &["review", "binding", "14", "confirm"])
            .status
            .success()
    );
}

#[test]
fn same_site_conflict_preserves_candidate_and_original_binding() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','700');",
    );
    let before = cards(root);
    run(root, &["storage", "export", "before.db"]);
    let failed = command(root, &["review", "binding", "12", "confirm"]);
    assert!(!failed.status.success());
    assert!(String::from_utf8_lossy(&failed.stderr).contains("同站身份冲突"));
    run(root, &["storage", "export", "after.db"]);
    assert_eq!(
        json(root, &["storage", "inspect", "before.db", "after.db"])["differences"],
        json!({})
    );
    assert_eq!(cards(root), before);
}

#[test]
fn archive_queue_is_one_normal_card_and_each_decision_reduces_it_once() {
    let dir = seeded(ARCHIVE);
    let root = dir.path();
    let before = cards(root);
    assert_eq!(before.as_array().unwrap().len(), 1);
    assert_eq!(before[0]["code"], "A03");
    assert_eq!(before[0]["zone"], "normal");
    assert_eq!(before[0]["count"], 2);
    assert_eq!(
        json(root, &["review", "archive", "52", "confirm"])["status"],
        "archived"
    );
    let remaining = cards(root);
    assert_eq!(remaining[0]["count"], 1);
    assert_eq!(remaining[0]["items"][0]["uid"], "771");
    assert!(
        !command(root, &["review", "archive", "52", "reject"])
            .status
            .success()
    );
    assert_eq!(cards(root), remaining);
    frame(
        root,
        &[
            BELL,
            "visible=771",
            "absent=772",
            "label=保留账号",
            "absent=确认归档",
            "visible=清除全部已解决",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(cards(root), json!([]));
    assert_eq!(
        json(root, &["review", "reminders", "1"])["items"],
        json!([{"platform":"Y"}])
    );
}

#[test]
fn failed_identity_audit_cannot_consume_the_archive_or_binding_request() {
    let dir = seeded(ARCHIVE);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO binding_candidate(id,artist_id,platform,account_uid)
        VALUES(19,1,'Y','55');
        CREATE TRIGGER block_event BEFORE INSERT ON identity_event
        BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;",
    );
    let before = cards(root);
    let due = json(root, &["review", "reminders", "1"]);
    for (op, id) in [("archive", "52"), ("binding", "19")] {
        let failed = command(root, &["review", op, id, "confirm"]);
        assert!(!failed.status.success());
        assert!(String::from_utf8_lossy(&failed.stderr).contains("audit unavailable"));
        assert_eq!(cards(root), before);
        assert_eq!(json(root, &["review", "reminders", "1"]), due);
    }
}
