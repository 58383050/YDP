use super::fixtures::*;
use std::path::Path;

const ITEMS:&str="INSERT INTO work_attribution(pid,yid,main_artist_id,p_link_state)
    VALUES(501,'y:42',1,'linked'),(503,'y:99',1,'linked');
    INSERT INTO review_item(id,kind,subject_key,evidence) VALUES
    (91,'source_link','y:42','[{\"type\":\"source\",\"platform\":\"p\",\"sourceWorkId\":\"502\"}]'),
    (92,'source_conflict','502','[{\"sourceId\":\"d:72\"}]'),
    (93,'society_tag_conflict','502','[{\"type\":\"source\",\"sourceWorkId\":\"502\",\"tags\":[\"a\",\"b\"]}]');";

fn links(root: &Path) -> String {
    db(root)
        .query_row(
            "SELECT group_concat(pid||':'||coalesce(yid,'-')||':'||p_link_state,
        ',' ORDER BY pid) FROM work_attribution WHERE pid IN (501,502,503)",
            [],
            |r| r.get(0),
        )
        .unwrap()
}

fn undo(root: &Path, receipt: &Value) -> Vec<String> {
    let args: Vec<String> = serde_json::from_value(receipt["undo"].clone()).unwrap();
    let reply = cli(root, &args.iter().map(String::as_str).collect::<Vec<_>>());
    assert_eq!(reply["undoOf"], receipt["decisionId"]);
    assert_eq!(reply["status"], "open");
    assert!(reply["decisionId"].as_i64().unwrap() > receipt["decisionId"].as_i64().unwrap());
    args
}

#[test]
fn conflict_blocks_replacement_but_never_requires_a_new_pid_to_unlink() {
    let d = seed(ITEMS);
    let root = d.path();
    let original = links(root);
    let evidence = || {
        cli(root, &["review", "pending"])["items"]
            .as_array()
            .unwrap()
            .iter()
            .find(|v| v["id"] == 91)
            .unwrap()["evidence"]
            .clone()
    };
    let facts = evidence();
    let replace = r#"{"action":"relink","pid":501,"yid":"y:42","correctPid":502}"#;
    let decide = |payload: &str| command(root, &["review", "decide", "91", "confirm", payload]);
    for bad in [
        replace,
        r#"{"action":"relink","pid":501,"yid":"y:42"}"#,
        r#"{"action":"unlink","pid":503}"#,
    ] {
        assert!(!decide(bad).status.success());
        assert_eq!(links(root), original);
    }
    let removed = cli(
        root,
        &[
            "review",
            "decide",
            "91",
            "confirm",
            r#"{"action":"unlink","pid":501}"#,
        ],
    );
    assert_eq!(links(root), "501:-:none,503:y:99:linked");
    let args = undo(root, &removed);
    assert!(
        !command(root, &args.iter().map(String::as_str).collect::<Vec<_>>())
            .status
            .success()
    );
    assert_eq!(links(root), original);
    assert_eq!(evidence(), facts);
    cli(root, &["review", "decide", "92", "reject"]);
    assert!(
        !decide(r#"{"action":"relink","pid":501,"yid":"y:42","correctPid":504}"#)
            .status
            .success()
    );
    let changed = cli(root, &["review", "decide", "91", "confirm", replace]);
    assert_eq!(links(root), "501:-:none,502:y:42:linked,503:y:99:linked");
    undo(root, &changed);
    assert_eq!(links(root), original);
    assert_eq!(evidence(), facts);
    assert_eq!(
        db(root)
            .query_row(
                "SELECT group_concat(verdict||':'||status,',' ORDER BY id)
        FROM review_decision WHERE item_id=91",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        "confirm:undone,undo:applied,confirm:undone,undo:applied"
    );
}

#[test]
fn society_ruling_restores_the_conflict_too_and_never_overwrites_later_changes() {
    let d = seed(ITEMS);
    let root = d.path();
    db(root)
        .execute_batch(
            "INSERT INTO society(id,name,status)
        VALUES(8,'a','confirmed'),(9,'b','pending_evidence'),(10,'c','confirmed')",
        )
        .unwrap();
    let open = || {
        cli(root, &["review", "pending"])["items"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v["id"].as_i64().unwrap())
            .collect::<Vec<_>>()
    };
    let apply = || {
        cli(
            root,
            &["review", "decide", "93", "confirm", r#"{"societyId":8}"#],
        )
    };
    assert!(
        !command(
            root,
            &["review", "decide", "93", "confirm", r#"{"societyId":9}"#]
        )
        .status
        .success()
    );
    assert!(
        !command(
            root,
            &["review", "decide", "93", "confirm", r#"{"societyId":10}"#]
        )
        .status
        .success()
    );
    assert_eq!(open(), [93, 92, 91]);
    let first = apply();
    assert_eq!(open(), [91]);
    assert_eq!(
        db(root)
            .query_row(
                "SELECT archive_society_id FROM work_attribution WHERE pid=502",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        8
    );
    undo(root, &first);
    assert_eq!(open(), [93, 92, 91]);
    assert_eq!(links(root), "501:y:42:linked,503:y:99:linked");
    let second = apply();
    db(root)
        .execute(
            "UPDATE work_attribution SET main_artist_id=1 WHERE pid=502",
            [],
        )
        .unwrap();
    let stale = command(root, &["review", "undo", &second["decisionId"].to_string()]);
    assert!(!stale.status.success());
    assert!(String::from_utf8_lossy(&stale.stderr).contains("已变更"));
    assert_eq!(open(), [91]);
    assert_eq!(
        db(root)
            .query_row(
                "SELECT main_artist_id FROM work_attribution WHERE pid=502",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        1
    );
    no_download(root);
}
