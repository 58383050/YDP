use super::*;
use r275_lab::{Grant, Identity, Sessions, Target, Vault};
use std::{fs, time::Instant};

// N1
#[test]
fn invalid_first_snapshot_cannot_be_masked_by_a_valid_second_snapshot() {
    let dir = sample();
    let root = dir.path();
    run(root, &["storage", "backup", "good.db"]);
    let good = fs::read(root.join("good.db")).unwrap();
    fs::write(root.join("broken.db"), b"truncated").unwrap();
    fs::write(root.join("future.db"), &good).unwrap();
    Connection::open(root.join("future.db"))
        .unwrap()
        .execute_batch("PRAGMA user_version=999")
        .unwrap();
    for first in ["broken.db", "future.db"] {
        let before = fs::read(root.join(first)).unwrap();
        let out = command(root, &["storage", "inspect", first, "good.db"]);
        assert!(!out.status.success(), "{first}");
        assert_eq!(fs::read(root.join(first)).unwrap(), before);
        assert_eq!(fs::read(root.join("good.db")).unwrap(), good);
    }
    fs::write(root.join("copy.db"), &good).unwrap();
    let comparison = json(root, &["storage", "inspect", "copy.db", "good.db"]);
    assert_eq!(comparison["differences"], serde_json::json!({}));
}

fn ids(root: &Path, query: &str) -> Vec<i64> {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let mut stmt = db.prepare(query).unwrap();
    stmt.query_map([], |r| r.get(0))
        .unwrap()
        .collect::<rusqlite::Result<_>>()
        .unwrap()
}

// N2
#[test]
fn refused_claims_neither_create_credits_nor_replace_existing_participants() {
    let dir = sample();
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO work_attribution(pid,main_artist_id) VALUES(43,2);
        INSERT INTO work_participant(pid,artist_id) VALUES(43,2);
        INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(41,'work_owner_pending','42','[]'),
              (42,'work_owner_pending','43','[{"authorUid":"777"}]');"#,
    );
    let pending = || json(root, &["review", "pending"])["items"].take();
    let before = pending();
    assert_eq!(before.as_array().unwrap().len(), 2);
    for (id, payload) in [
        ("41", r#"{"mainArtistId":1,"participants":[1]}"#),
        ("42", r#"{"mainArtistId":999}"#),
        ("42", r#"{"mainArtistId":1,"participants":[1,999]}"#),
    ] {
        let out = command(root, &["review", "decide", id, "confirm", payload]);
        assert!(!out.status.success(), "{payload}");
        assert_eq!(pending(), before);
        for table in ["work_attribution", "work_participant"] {
            let query = format!("SELECT pid FROM {table} WHERE pid IN (42,43)");
            assert_eq!(ids(root, &query), [43], "{table} {payload}");
        }
        assert_eq!(ids(root, "SELECT main_artist_id FROM work_attribution WHERE pid=43"), [2]);
        assert_eq!(ids(root, "SELECT artist_id FROM work_participant WHERE pid=43"), [2]);
    }
}

// N14
#[test]
fn refreshing_one_uid_preserves_a_concurrent_peer_revocation_after_reopen() {
    let dir = sample();
    let root = dir.path();
    let open = || Vault(root.join("r275-authorization.sqlite3"));
    let vault = open();
    let target = |uid| Target { site: "BILIBILI", uid, port: None };
    let forget = ["login", "forget", "BILIBILI", "73"];
    let grant = |uid, bytes: &[u8]| {
        let mut sessions = Sessions::default();
        let now = Instant::now();
        let ticket = sessions.begin(target(uid), now).unwrap();
        sessions.accept(
            Grant { ticket, kind: "Cookie", bytes },
            now,
            &vault,
            |t, _| {
                if bytes == b"refreshed" {
                    run(root, &forget);
                }
                Ok(Identity { uid: t.uid, read_allowed: true })
            },
        ).unwrap();
    };
    grant(72, b"initial");
    grant(73, b"peer");
    assert!(vault.matches(&target(73).binding(), b"peer").unwrap());
    grant(72, b"refreshed");
    let reopened = open();
    assert!(reopened.matches(&target(72).binding(), b"refreshed").unwrap());
    assert!(!reopened.matches(&target(73).binding(), b"peer").unwrap());
    assert!(!command(root, &forget).status.success());
}

// N16
#[test]
fn shift_across_viewports_selects_the_exact_inclusive_interval() {
    let dir = sample();
    let root = dir.path();
    inject(
        root,
        "WITH RECURSIVE n(i) AS (SELECT 5 UNION ALL SELECT i+1 FROM n WHERE i<84)
         INSERT INTO artist(id,status) SELECT i,'confirmed' FROM n;
         INSERT INTO artist_name(artist_id,name,kind)
         SELECT id,printf('Batch %03d',id),'current' FROM artist WHERE id>=5;",
    );
    gui(
        root,
        &[
            "artists",
            "label=画师名 / 别名 / UID",
            "paste=Batch",
            "label=用户名",
            "visible=Batch 005",
            "absent=Batch 083",
            "click=20,@Batch 006",
            "hover=200,450",
            "scroll=-5000",
            "scroll=-5000",
            "idle",
            "absent=Batch 006",
            "visible=Batch 084",
            "shift-click=20,@Batch 083",
        ],
    );
    let expected = std::iter::once(1).chain(6..=83).collect::<Vec<_>>();
    assert_eq!(
        ids(root, "SELECT artist_id FROM artist_selection ORDER BY artist_id"),
        expected
    );
}

// N30
#[test]
fn changing_only_the_destination_membership_invalidates_the_import_token() {
    let src = sample();
    let dst = sample();
    let root = dst.path();
    inject(
        src.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','incoming')",
    );
    run(src.path(), &["storage", "export", "bundle.sqlite"]);
    let file = src.path().join("bundle.sqlite");
    let input = file.to_str().unwrap();
    inject(
        root,
        "INSERT INTO society(id,name) VALUES(7,'First'),(8,'Second');
         INSERT INTO society_relation(artist_id,society_id) VALUES(1,7);",
    );
    let preview = || json(root, &["storage", "preview", input]);
    let first = preview();
    let token = first["token"].as_str().unwrap();
    inject(root, "UPDATE society_relation SET society_id=8 WHERE artist_id=1");
    assert_ne!(preview()["token"].as_str().unwrap(), token);
    let out = command(root, &["storage", "import", input, token, "stale.db"]);
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("stale import preview"));
    assert!(!root.join("stale.db").exists());
    assert_eq!(ids(root, "SELECT society_id FROM society_relation WHERE artist_id=1"), [8]);
    assert!(ids(root, "SELECT artist_id FROM account WHERE account_uid='incoming'").is_empty());
}

// N31
#[test]
fn sidecar_collision_survives_restart_and_sync_without_moving_the_owned_file() {
    let dir = sample();
    let root = dir.path();
    let initial = "Studio 01/yande.re 1 Studio_01.png";
    saved(&dir, initial);
    let tier = initial.replace('/', "/2/");
    let original = root.join("originals").join(initial);
    let moved = root.join("originals").join(&tier);
    let source = root.join("packages").join(initial);
    let target = root.join("packages").join(&tier);
    let png = fs::read(&original).unwrap();
    fs::create_dir_all(target.parent().unwrap()).unwrap();
    assert_eq!(fs::read(original.with_added_extension("rot")).unwrap(), b"90");
    fs::write(source.with_extension("mpkg"), b"metadata").unwrap();
    fs::write(source.with_extension("bin"), b"index").unwrap();
    fs::write(target.with_extension("bin"), b"occupied").unwrap();
    let conflict = command(root, &["download", "add", "1", "tier=2"]);
    assert!(!conflict.status.success());

    // Each invocation opens a fresh download service against the same library.
    let sync = json(root, &["download", "sync"]);
    assert_eq!(sync, serde_json::json!({"missing":0,"renamed":0}));
    let board = json(root, &["download", "history"]);
    let history = board["history"].as_array().unwrap();
    assert_eq!(history.len(), 1);
    let row = &history[0];
    assert_eq!(row["workId"], 1);
    assert_eq!(row["pageIndex"], 0);
    assert_eq!(row["angle"], 90);
    assert_eq!(row["fileRelPath"], initial);
    assert_eq!(row["present"], true);
    assert_eq!(row["status"], "completed");
    assert_eq!(row["fileSize"], png.len());
    let db = Connection::open(root.join("sample.db")).unwrap();
    let owned: i64 = db.query_row(
        "SELECT count(*) FROM local_file WHERE artist_id=1 AND rel_path=? AND owned=1 AND present=1",
        [initial],
        |r| r.get(0),
    ).unwrap();
    assert_eq!(owned, 1);
    assert_eq!(db.query_row("SELECT count(*) FROM local_file WHERE rel_path=?", [&tier],
        |r| r.get::<_, i64>(0)).unwrap(), 0);
    assert_eq!(fs::read(&original).unwrap(), png);
    assert_eq!(fs::read(original.with_added_extension("rot")).unwrap(), b"90");
    assert_eq!(fs::read(source.with_extension("mpkg")).unwrap(), b"metadata");
    assert_eq!(fs::read(source.with_extension("bin")).unwrap(), b"index");
    assert_eq!(fs::read(target.with_extension("bin")).unwrap(), b"occupied");
    assert!(!target.with_extension("mpkg").exists());
    assert!(!moved.exists());
    assert!(!moved.with_added_extension("rot").exists());
}
