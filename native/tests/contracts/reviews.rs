use super::*;
use serde_json::json;
use std::fs;

const BELL: &str = "click=1170,415";
const CONFLICT: &str = r#"INSERT INTO review_item(id,kind,subject_key,evidence)
    VALUES(31,'source_conflict','22','[{"sourceId":"D23"}]');"#;

fn pending(root: &Path) -> Value {
    json(root, &["review", "pending"])["items"].take()
}

#[test]
fn opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation() {
    let dir = seeded(CONFLICT);
    let root = dir.path();
    let before = pending(root);
    frame(
        root,
        &[
            BELL,
            "label=定位审核项",
            "visible=source_conflict · 22",
            "label=查看依据",
            r#"visible=[{"sourceId":"D23"}]"#,
            "label=暂缓",
            "visible=确认",
        ],
        &["panel=Some(Notices)"],
    );
    let paused = pending(root);
    assert_eq!(paused[0]["id"], 31);
    assert_eq!(paused[0]["lastVerdict"], "pause");
    assert_eq!(paused[0]["evidence"], before[0]["evidence"]);
    frame(
        root,
        &[
            BELL,
            "label=定位审核项",
            "label=确认",
            "visible=暂无待处理项目",
            "label=通知",
            "absent=定位审核项",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(pending(root), json!([]));
    assert!(
        !command(root, &["review", "decide", "31", "reject"])
            .status
            .success()
    );
}

#[test]
fn rejecting_one_conflict_does_not_decide_a_different_record() {
    let dir = seeded(CONFLICT);
    let root = dir.path();
    let first = pending(root);
    Connection::open(root.join("sample.db")).unwrap().execute(
        "INSERT INTO review_item(id,kind,subject_key,evidence) VALUES(57,'source_conflict','222','[]')",[]).unwrap();
    let rejected = json(root, &["review", "decide", "57", "reject"]);
    assert_eq!(rejected["verdict"], "reject");
    assert_eq!(pending(root), first);
    frame(
        root,
        &[
            BELL,
            "label=定位审核项",
            "visible=source_conflict · 22",
            "absent=source_conflict · 222",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(pending(root), first);
}

#[test]
fn unresolved_conflict_prevents_ownership_until_explicit_decisions() {
    let dir = seeded(CONFLICT);
    let root = dir.path();
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute(
            r#"INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(32,'work_owner_pending','22','[{"sourceId":"Y22"}]')"#,
            [],
        )
        .unwrap();
    let both = pending(root);
    let claim = ["review", "decide", "32", "confirm", r#"{"mainArtistId":1}"#];
    let blocked = command(root, &claim);
    assert!(!blocked.status.success());
    assert!(String::from_utf8_lossy(&blocked.stderr).contains("ownership blocked"));
    assert_eq!(pending(root), both);
    json(root, &["review", "decide", "31", "confirm"]);
    assert_eq!(pending(root), json!([both[0]]));
    assert_eq!(json(root, &claim)["status"], "resolved");
    assert_eq!(pending(root), json!([]));
}

#[test]
fn missing_source_evidence_or_an_unknown_artist_cannot_settle_ownership() {
    let dir = seeded(
        r#"INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(41,'work_owner_pending','42','[]'),
              (42,'work_owner_pending','43','[{"authorUid":"777"}]');"#,
    );
    let root = dir.path();
    let before = pending(root);
    for (id, payload) in [
        ("41", r#"{"mainArtistId":1}"#),
        ("42", r#"{"mainArtistId":999}"#),
        ("42", r#"{"mainArtistId":1,"participants":[1,999]}"#),
    ] {
        assert!(
            !command(root, &["review", "decide", id, "confirm", payload])
                .status
                .success()
        );
        assert_eq!(pending(root), before);
    }
}

fn inbox() -> TempDir {
    let dir = sample();
    fs::create_dir(dir.path().join("mixed")).unwrap();
    dir
}

#[test]
fn failed_image_notice_opens_its_batch_and_resolution_leaves_the_file_alone() {
    let dir = inbox();
    let root = dir.path();
    let file = root.join("mixed/reject.png");
    fs::write(&file, b"not an image").unwrap();
    let batch = json(root, &["review", "scan", "mixed"]);
    assert_eq!(batch["items"][0]["reason"], "invalid_image");
    frame(
        root,
        &[
            BELL,
            "visible=invalid_image",
            "label=查看反查批次",
            "visible=反查批次 #1|reject.png",
            "visible=failed",
            "label=标为已处理",
            "visible=暂无待处理项目",
            "back",
            "absent=查看反查批次",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(json(root, &["review", "batches"])["items"], json!([]));
    assert_eq!(fs::read(file).unwrap(), b"not an image");
}

#[test]
fn replaced_input_hides_stale_evidence_and_blocks_resolution_from_the_drawer() {
    let dir = inbox();
    let root = dir.path();
    let path = root.join("mixed/stale.png");
    fs::write(&path, b"bad png").unwrap();
    json(root, &["review", "scan", "mixed"]);
    fs::write(&path, b"different file").unwrap();
    let changed = json(root, &["review", "batch", "1"]);
    assert_eq!(changed["items"][0]["reason"], "changed_or_missing");
    assert_eq!(changed["items"][0]["evidence"], json!({}));
    frame(
        root,
        &[
            BELL,
            "label=查看反查批次",
            "visible=stale.png",
            "absent=标为已处理",
        ],
        &["panel=Some(Misc)"],
    );
    assert_eq!(json(root, &["review", "batch", "1"]), changed);
}

#[test]
fn misc_toolbar_only_opens_the_drawer_and_never_scans_a_default_folder() {
    let dir = inbox();
    let root = dir.path();
    json(root, &["review", "folder", "mixed"]);
    fs::write(root.join("mixed/unrequested.png"), b"unreadable").unwrap();
    frame(
        root,
        &[
            "next",
            "click=856,32",
            "visible=扫描源目录杂图",
            "visible=暂无待处理项目",
        ],
        &["panel=Some(Misc)", "page=2/4 "],
    );
    assert_eq!(json(root, &["review", "batches"])["items"], json!([]));
    assert!(
        !command(root, &["review", "folder", "missing-folder"])
            .status
            .success()
    );
    assert_eq!(json(root, &["review", "folder"])["source"], "custom");
}
