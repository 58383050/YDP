use super::filtered_counts::selected;
use super::*;
use serde_json::json;

fn bind(ea: &str, site: &str, uid: &str, split: bool, picked: bool) {
    let d = seeded(&format!(
        r#"
        INSERT INTO account(id,artist_id,platform,account_uid,binding_origin)
            VALUES(9,1,'Y','manual','manual');
        INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
            VALUES(21,1,'{site}','{uid}','Other','[{{"source":"Y","authorUid":"{uid}"}}]'),
                  (22,1,'{site}','{uid}0','Similar','[]');
        INSERT INTO society(id,name,source_url,status)
            VALUES(7,'Other','https://example.invalid/unit','confirmed');
        INSERT INTO society_relation(society_id,artist_id,kind) VALUES(7,1,'verified_member');
    "#
    ));
    let root = d.path();
    if !picked {
        inject(root, "DELETE FROM artist_selection;");
    }
    let due = || json(root, &["review", "reminders", "1"])["items"].take();
    let feed = || json(root, &["review", "feed"])["cards"][0]["items"].take();
    let pending = feed();
    assert_eq!(pending[1]["uid"], uid, "{ea}");
    assert_eq!(
        pending[1]["evidence"],
        json!([{"source":"Y","authorUid":uid}]),
        "{ea}"
    );
    let missing = json!({"platform":site});
    assert!(due().as_array().unwrap().contains(&missing), "{ea}");
    assert_eq!(pending, feed(), "{ea}");
    let action = if split { "split" } else { "confirm" };
    let applied = json(root, &["review", "binding", "21", action]);
    let owner = applied["artistId"].as_i64().unwrap();
    assert_eq!(owner != 1, split, "{ea}");
    assert_eq!(due().as_array().unwrap().contains(&missing), split, "{ea}");
    assert_eq!(feed(), json!([pending[0]]), "{ea}");
    let id = applied["accountId"].as_i64().unwrap().to_string();
    // The same stable account cannot subsequently be assigned to a different owner.
    inject(
        root,
        &format!(
            "INSERT INTO artist(id,status) VALUES(20,'confirmed');
         INSERT INTO artist_name(artist_id,name,kind) VALUES(20,'Unrelated','current');
         INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
         VALUES(23,20,'{site}','{uid}','Other','[]');"
        ),
    );
    let disputed = feed();
    assert_eq!(disputed[0]["artistId"], 20, "{ea}");
    assert_eq!(disputed[0]["uid"], uid, "{ea}");
    assert!(
        !command(root, &["review", "binding", "23", "confirm"])
            .status
            .success(),
        "{ea}"
    );
    assert_eq!(feed(), disputed, "{ea}");
    assert_eq!(
        json(root, &["review", "binding", "23", "reject"])["status"],
        "denied",
        "{ea}"
    );
    assert!(
        !command(root, &["review", "binding", "21", "reject"])
            .status
            .success(),
        "{ea}"
    );
    let calls = transport::observe(
        move |_, url| {
            if url.contains("/profile/all") {
                (
                    200,
                    br#"{"error":false,"body":{"illusts":{},"manga":{}}}"#.to_vec(),
                )
            } else {
                (200, b"[]".to_vec())
            }
        },
        |port| {
            let route = format!("local:{port}");
            let run = || json(root, &["crawl", "run", "fresh", &route, "1", &id]);
            let first = run();
            let task = &first["tasks"][0];
            assert_eq!(task["artist"], owner, "{ea}");
            assert_eq!(task["site"], site, "{ea}");
            assert_eq!(task["status"], "done", "{ea}");
            assert_eq!(task["requests"], 1, "{ea}");
            assert_eq!(run(), first, "{ea}");
            assert_eq!(feed(), json!([pending[0]]), "{ea}");
        },
    );
    assert_eq!(calls.len(), 1, "{ea}");
    let query = if site == "P" {
        format!("/ajax/user/{uid}/profile/all")
    } else {
        format!("tags={uid}")
    };
    assert!(calls[0].contains(&query), "{ea} {calls:?}");
    selected(&d, if picked { &[1] } else { &[] });
    let db = Connection::open(root.join("sample.db")).unwrap();
    let state: (i64, String, i64) = db
        .query_row(
            "SELECT artist_id,account_uid,first_full_done FROM account WHERE id=?",
            [&id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .unwrap();
    assert_eq!(state, (owner, uid.to_owned(), 1), "{ea}");
    let original: (i64, String, String) = db
        .query_row(
            "SELECT artist_id,account_uid,binding_origin FROM account WHERE id=9",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .unwrap();
    assert_eq!(original, (1, "manual".into(), "manual".into()), "{ea}");
    let members: Vec<i64> = db
        .prepare("SELECT artist_id FROM society_relation WHERE society_id=7")
        .unwrap()
        .query_map([], |r| r.get(0))
        .unwrap()
        .collect::<rusqlite::Result<_>>()
        .unwrap();
    assert_eq!(members, [1], "{ea}");
}

macro_rules! bindings {
    ($($name:ident, $ea:literal, $site:literal, $uid:literal, $split:literal, $picked:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            bind($ea,$site,$uid,$split,$picked);
        }
    )+};
}

bindings! {
    evidence_not_membership, "EA-476-03", "D", "member", true, true;
    manual_import_protected, "EA-LAT-ADJ-02", "P", "899", false, true;
    stable_display_collision, "EA-58", "P", "811", true, true;
    person_and_collective, "EA-472-03", "D", "unit", true, false;
    no_membership_by_name, "EA-477-01", "P", "813", true, false;
    no_new_membership, "EA-479-03", "D", "ink", false, true;
    retained_relation, "EA-480-02", "P", "815", true, true;
    confirmed_identity, "EA-484-01", "P", "816", false, true;
    candidate_not_installed, "EA-484-03", "D", "draft", false, false;
    inherited_account, "EA-489-03", "P", "818", false, false;
    manual_origin, "EA-538", "D", "changed", false, true;
    checked_new_site, "EA-543", "P", "820", false, true;
    confirmed_before_scan, "EA-554", "D", "known", false, false;
    supplement_scope, "EA-845", "P", "822", false, false;
    separate_creator, "EA-LAT-M02-03", "P", "823", true, false;
    remaining_candidate, "EA-LAT-M02-04", "D", "peer", false, true;
}

#[test]
fn late_1046_rejected_candidate_cannot_start_a_catalog_or_remove_the_reminder() {
    let d = seeded(
        "INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
        VALUES(51,1,'P','710','Declined','[]');",
    );
    let root = d.path();
    let before = json(root, &["review", "reminders", "1"])["items"].take();
    assert_eq!(before.as_array().unwrap().iter().filter(|r| r["platform"] == "P").count(), 1);
    let row = json(root, &["review", "binding", "51", "reject"]);
    assert_eq!(row["status"], "denied");
    assert!(row["accountId"].is_null());
    assert!(
        !command(root, &["review", "binding", "51", "confirm"])
            .status
            .success()
    );
    assert_eq!(json(root, &["review", "reminders", "1"])["items"], before);
    assert_eq!(json(root, &["review", "feed"])["cards"], json!([]));
}
