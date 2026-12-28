use super::catalog_restart::{fetch, library};
use super::*;
use serde_json::json;

fn owner() -> TempDir {
    let d = library();
    inject(
        d.path(),
        "DELETE FROM account WHERE id<>11;
        UPDATE work_source SET posted_at=posted_at*1000;
        INSERT INTO ui_pref(key,value) VALUES('waterfall_strict','strict');",
    );
    d
}

fn page(_: &str) -> (u16, &'static str) {
    (200, r#"[{"id":501,"tags":"alice","created_at":6}]"#)
}

fn mark(d: &TempDir, id: &str) -> Value {
    json(d.path(), &["review", "mark", id, "Y", id, "confirm"])["results"][0].clone()
}

#[test]
fn same_remote_page_can_prove_one_anchor_but_not_an_older_one() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", page);
    assert_eq!(mark(&d, "6")["boundaryWorkId"], 6);
    assert_eq!(mark(&d, "5")["failedAccountUids"], json!(["alice"]));
    frame(d.path(), &[], &["first=6 "]);
}

#[test]
fn newer_anchor_uses_released_work_and_never_the_remote_candidate() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", page);
    assert_eq!(mark(&d, "9")["boundaryWorkId"], 9);
    frame(d.path(), &[], &["first=9 "]);
}

#[test]
fn oldest_dated_post_in_an_unordered_page_controls_coverage() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", |_| {
        (
            200,
            r#"[{"id":900,"tags":"a","created_at":20},{"id":800,"tags":"a","created_at":3},{"id":700,"tags":"a","created_at":15}]"#,
        )
    });
    assert_eq!(mark(&d, "3")["status"], "completed");
    assert_eq!(mark(&d, "2")["status"], "failed");
}

#[test]
fn undated_remote_page_cannot_prove_any_anchor_before_end_of_history() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", |_| {
        (200, r#"[{"id":501,"tags":"a"}]"#)
    });
    assert_eq!(mark(&d, "60")["status"], "failed");
}

#[test]
fn failed_probe_cannot_reuse_an_older_full_history_flag() {
    let d = owner();
    inject(d.path(), "UPDATE account SET first_full_done=1;");
    fetch(d.path(), "scan", &["11"], "1", |_| (503, "[]"));
    assert_eq!(mark(&d, "6")["status"], "failed");
}

#[test]
fn a_new_page_allows_retry_of_the_original_older_anchor() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", page);
    assert_eq!(mark(&d, "4")["status"], "failed");
    let (_, paths) = fetch(d.path(), "next", &["11"], "1", |_| {
        (200, r#"[{"id":502,"tags":"a","created_at":2}]"#)
    });
    assert!(paths[0].contains("page=2&"));
    let retry = json(d.path(), &["review", "retry-marker", "1", "confirm"]);
    assert_eq!(retry["results"][0]["boundaryWorkId"], 4);
    frame(d.path(), &[], &["first=4 "]);
}

#[test]
fn peer_account_without_coverage_blocks_only_its_platform() {
    let d = owner();
    inject(
        d.path(),
        "INSERT INTO account(id,artist_id,platform,account_uid) VALUES(13,1,'Y','bob'),(14,1,'D','alice');",
    );
    fetch(d.path(), "scan", &["11", "14"], "2", |path| {
        if path.contains("posts.json") {
            (200, "[]")
        } else {
            page(path)
        }
    });
    let r = json(d.path(), &["review", "mark", "6", "Y", "6", "confirm"]);
    assert_eq!(r["status"], "partial");
    assert_eq!(r["results"][0]["status"], "completed");
    assert_eq!(r["results"][1]["failedAccountUids"], json!(["bob"]));
    assert!(r["results"][1]["boundaryWorkId"].is_null());
}

#[test]
fn uid_change_invalidates_remote_anchor_receipt() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", |_| (200, "[]"));
    inject(
        d.path(),
        "UPDATE account SET account_uid='new-owner' WHERE id=11;",
    );
    assert_eq!(mark(&d, "6")["failedAccountUids"], json!(["new-owner"]));
}

#[test]
fn malformed_sibling_item_invalidates_the_entire_remote_page() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", |_| {
        (
            200,
            r#"[{"id":501,"tags":"a","created_at":2},{"id":0,"tags":"b"}]"#,
        )
    });
    assert_eq!(mark(&d, "6")["status"], "failed");
}

#[test]
fn remote_end_of_directory_covers_an_anchor_older_than_all_posts() {
    let d = owner();
    fetch(d.path(), "scan", &["11"], "1", page);
    fetch(d.path(), "continue", &["11"], "1", |_| (200, "[]"));
    assert_eq!(mark(&d, "1")["boundaryWorkId"], 1);
}
fn danbooru() -> TempDir {
    let d = owner();
    inject(
        d.path(),
        "UPDATE account SET platform='D';
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(3,'D','33',3000);",
    );
    d
}

#[test]
fn timezone_offset_is_normalized_before_cross_site_boundary_comparison() {
    let d = danbooru();
    fetch(d.path(), "remote", &["11"], "1", |_| {
        (
            200,
            r#"[{"id":502,"tag_string":"alice","created_at":"1970-01-01T09:00:06+09:00"}]"#,
        )
    });
    assert_eq!(mark(&d, "5")["status"], "failed");
    assert_eq!(mark(&d, "6")["boundaryWorkId"], 3);
}

#[test]
fn invalid_remote_date_cannot_borrow_a_known_posts_local_timestamp() {
    let d = danbooru();
    fetch(d.path(), "remote", &["11"], "1", |_| {
        (
            200,
            r#"[{"id":33,"tag_string":"alice","created_at":"bad"}]"#,
        )
    });
    assert_eq!(mark(&d, "6")["status"], "failed");
}

#[test]
fn partial_scan_with_no_released_peer_before_anchor_reports_no_boundary() {
    let d = danbooru();
    fetch(d.path(), "remote", &["11"], "1", |_| {
        (
            200,
            r#"[{"id":502,"tag_string":"alice","created_at":"1970-01-01T00:00:01Z"}]"#,
        )
    });
    let r = mark(&d, "2");
    assert_eq!(r["status"], "completed");
    assert_eq!(r.get("boundaryWorkId"), Some(&Value::Null));
}

#[test]
fn pixiv_index_alone_cannot_prove_the_date_of_an_unfetched_work() {
    let d = owner();
    inject(
        d.path(),
        "UPDATE account SET platform='P',account_uid='77';",
    );
    fetch(d.path(), "index", &["11"], "1", |_| {
        (
            200,
            r#"{"error":false,"body":{"illusts":{"9":null},"manga":[]}}"#,
        )
    });
    assert_eq!(mark(&d, "60")["failedAccountUids"], json!(["77"]));
}
