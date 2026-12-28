use super::*;
use serde_json::json;

const SHARED: &str = "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','501');";

fn due(root: &Path, artist: &str) -> Value {
    json(root, &["review", "reminders", artist])
}

fn pause(root: &Path, site: &str) -> Value {
    json(root, &["review", "snooze", "1", site])
}

fn assert_remaining(live: &Value, min_days: u64, max_days: u64) {
    const DAY: u64 = 86_400_000;
    // Calendar months vary in length. Allow for DST and elapsed CLI time.
    let margin = 2 * 3_600_000;
    let remaining = live["nextDueInMs"].as_u64().unwrap();
    assert!((min_days * DAY - margin..=max_days * DAY + margin).contains(&remaining), "{live}");
}

#[test]
fn artist_drawer_hides_only_the_paused_source_even_after_reopening() {
    let dir = seeded(SHARED);
    let root = dir.path();
    frame(
        root,
        &[
            "artists",
            "label=缺失来源",
            "absent=暂缓 Y 提醒",
            "visible=P · 暂无来源",
            "visible=D · 暂无来源",
            "label=暂缓 P 提醒",
            "absent=P · 暂无来源",
            "visible=暂缓 D 提醒",
        ],
        &["panel=Some(Artists)"],
    );
    frame(
        root,
        &[
            "artists",
            "label=缺失来源",
            "absent=暂缓 P 提醒",
            "label=暂缓 D 提醒",
            "visible=暂无到期提醒",
        ],
        &["panel=Some(Artists)", "page=1/4 "],
    );
    assert_eq!(due(root, "1")["items"], json!([]));
    assert_eq!(pause(root, "P")["count"], 1);
    assert_eq!(pause(root, "D")["count"], 1);
}

#[test]
fn the_same_missing_site_is_independent_for_two_artists() {
    let dir = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');");
    let root = dir.path();
    let other = due(root, "2");
    assert_eq!(
        other["items"],
        json!([{"platform":"Y"},{"platform":"P"},{"platform":"D"}])
    );
    let first = pause(root, "P");
    assert_eq!(due(root, "2"), other);
    let live = due(root, "1");
    assert_eq!(live["items"], json!([{"platform":"Y"},{"platform":"D"}]));
    assert_eq!(first["count"], 1);
    assert_remaining(&live, 28, 31);
    assert_eq!(pause(root, "P"), first);
}

#[test]
fn expired_sources_reappear_but_found_and_archived_accounts_stay_silent() {
    let dir = seeded(
        "INSERT INTO source_reminder_snooze VALUES(1,'P',2,1),(1,'D',1,1);
        INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(1,'D','51','archived'),(1,'Y','52','active');",
    );
    let root = dir.path();
    assert_eq!(
        due(root, "1"),
        json!({"items":[{"platform":"P"}],"nextDueInMs":null})
    );
    assert_eq!(pause(root, "P")["count"], 3);
    assert_remaining(&due(root, "1"), 120, 123);
    inject(
        root,
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','56');",
    );
    assert_eq!(due(root, "1"), json!({"items":[],"nextDueInMs":null}));
    inject(root, "UPDATE source_reminder_snooze SET until_at=1;");
    assert_eq!(due(root, "1")["items"], json!([]));
}

#[test]
fn invalid_artist_unregistered_site_and_known_account_never_start_a_timer() {
    let dir = seeded(SHARED);
    let root = dir.path();
    let before = due(root, "1");
    for (artist, site) in [("1", "Y"), ("1", "unknown"), ("300", "D")] {
        assert!(
            !command(root, &["review", "snooze", artist, site])
                .status
                .success()
        );
    }
    assert!(
        !command(root, &["review", "reminders", "300"])
            .status
            .success()
    );
    assert_eq!(due(root, "1"), before);
    assert_eq!(pause(root, "D")["count"], 1);
}

#[test]
fn database_snapshot_restores_exact_pause_deadline_and_stage() {
    let dir = seeded(SHARED);
    let root = dir.path();
    let first = pause(root, "D");
    run(root, &["storage", "backup", "snapshot.db"]);
    let dest = tempfile::tempdir().unwrap();
    run(
        dest.path(),
        &[
            "storage",
            "restore",
            root.join("snapshot.db").to_str().unwrap(),
            "sample.db",
        ],
    );
    assert_eq!(due(dest.path(), "1")["items"], json!([{"platform":"P"}]));
    assert_eq!(pause(dest.path(), "D"), first);
}

fn import_pause(root: &Path, added: u32) {
    let proposed = json(root, &["storage", "preview", "incoming.db"]);
    assert_eq!(
        proposed["counts"]["source_reminder_snooze"],
        json!({"added":added,"merged":1-added})
    );
    let result = json(
        root,
        &[
            "storage",
            "import",
            "incoming.db",
            proposed["token"].as_str().unwrap(),
            "safety.db",
        ],
    );
    assert_eq!(result["counts"], proposed["counts"]);
}

#[test]
fn import_matches_the_shared_identity_and_preserves_the_snooze_receipt() {
    let dir = seeded(SHARED);
    let root = dir.path();
    let donor = seeded(SHARED);
    let receipt = pause(donor.path(), "P");
    run(
        donor.path(),
        &[
            "storage",
            "export",
            root.join("incoming.db").to_str().unwrap(),
        ],
    );
    import_pause(root, 1);
    assert_eq!(due(root, "1")["items"], json!([{"platform":"D"}]));
    assert_eq!(pause(root, "P"), receipt);
}

#[test]
fn importing_an_older_pause_cannot_shorten_the_local_deadline_or_reset_the_stage() {
    let dir = seeded(SHARED);
    let root = dir.path();
    pause(root, "P");
    run(root, &["storage", "export", "incoming.db"]);
    inject(root, "UPDATE source_reminder_snooze SET until_at=1;");
    let later = pause(root, "P");
    assert_eq!(later["count"], 2);
    assert_remaining(&due(root, "1"), 59, 62);
    import_pause(root, 0);
    assert_eq!(pause(root, "P"), later);
}
