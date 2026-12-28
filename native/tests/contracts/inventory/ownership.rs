use super::super::artists::{SEARCH, artists};
use super::super::grant_scope::{save, store, target};
use super::*;
use r275_lab::{Grant, Identity, Sessions};
use std::time::Instant;

#[test]
fn local_only() {
    let dir = sample();
    let root = dir.path();
    let v = store(root);
    let account = target("BILIBILI", 72, None);
    let peer = target("P", 72, None);
    save(&v, account, b"synthetic-local");
    let last = gui(
        root,
        &[
            TALL,
            "settings",
            MANAGE,
            "label=移除授权",
            "label=取消",
            "absent=确认移除",
        ],
    );
    assert!(
        last.contains("panel=Some(Accounts)")
            && v.matches(&account.binding(), b"synthetic-local").unwrap(),
        "EA-838"
    );
    save(&v, peer, b"synthetic-peer");
    let out = run(root, &["login", "forget", "BILIBILI", "72"]);
    assert!(!out.contains("synthetic-local"), "EA-838");
    assert!(
        !v.matches(&account.binding(), b"synthetic-local").unwrap(),
        "EA-838"
    );
    assert!(
        v.matches(&peer.binding(), b"synthetic-peer").unwrap(),
        "EA-838"
    );
}

#[test]
fn isolated_login_format() {
    let dir = tempfile::tempdir().unwrap();
    let v = store(dir.path());
    let first = target("P", 201, None);
    let second = target("P", 202, None);
    save(&v, first, b"previous");
    let mut sessions = Sessions::default();
    let at = Instant::now();
    let a = sessions.begin(first, at).unwrap();
    let b = sessions.begin(second, at).unwrap();
    let wrong = Grant {
        ticket: a,
        kind: "ApiToken",
        bytes: b"wrong-format",
    };
    assert!(
        sessions
            .accept(wrong, at, &v, |_, _| panic!(
                "wrong format reached verification"
            ))
            .is_err(),
        "EA-954"
    );
    let valid = Grant {
        ticket: b,
        kind: "Cookie",
        bytes: b"second",
    };
    sessions
        .accept(valid, at, &v, |_, _| {
            Ok(Identity {
                uid: 202,
                read_allowed: true,
            })
        })
        .unwrap();
    assert!(v.matches(&first.binding(), b"previous").unwrap(), "EA-954");
    assert!(v.matches(&second.binding(), b"second").unwrap(), "EA-954");
    assert!(
        !v.matches(&second.binding(), b"previous").unwrap(),
        "EA-954"
    );
}

fn pending(root: &Path) -> Value {
    json(root, &["review", "pending"])["items"].take()
}
fn due(root: &Path) -> Value {
    json(root, &["review", "reminders", "1"])["items"].take()
}
fn cards(root: &Path) -> Value {
    json(root, &["review", "feed"])["cards"].take()
}

#[test]
fn manual_owner() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO account(artist_id,platform,account_uid,binding_origin)
        VALUES(2,'P','701','manual');",
    );
    let before = cards(root);
    run(root, &["storage", "export", "before.db"]);
    let split = ["review", "binding", "12", "split"];
    let refused = command(root, &split);
    let error = String::from_utf8_lossy(&refused.stderr);
    assert!(!refused.status.success(), "EA-829");
    assert!(error.contains("账号已关联或同站身份冲突"), "EA-829 {error}");
    run(root, &["storage", "export", "after.db"]);
    assert_eq!(
        json(root, &["storage", "inspect", "before.db", "after.db"])["differences"],
        json!({}),
        "EA-829"
    );
    assert_eq!(cards(root), before, "EA-829");

    let free = seeded(CANDIDATE);
    let receipt = json(free.path(), &split);
    assert_eq!(receipt["status"], "denied", "EA-829");
    assert!(receipt["artistId"].as_i64().unwrap() > 1, "EA-829");
    assert!(receipt["accountId"].as_i64().unwrap() > 0, "EA-829");
}

#[test]
fn unproved_claim() {
    let dir = seeded(
        "INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(41,'work_owner_pending','42','[]'),
        (42,'work_owner_pending','43','[{\"type\":\"participant_update\",\"sourceId\":\"D43\"}]'),
        (43,'work_owner_pending','44','[{\"type\":\"source\",\"authorUid\":\"   \"}]');",
    );
    let root = dir.path();
    let before = pending(root);
    for id in ["41", "42", "43"] {
        let failure = command(
            root,
            &["review", "decide", id, "confirm", r#"{"mainArtistId":1}"#],
        );
        assert!(
            !failure.status.success()
                && String::from_utf8_lossy(&failure.stderr).contains("missing source evidence"),
            "EA-833 {id}"
        );
        assert_eq!(pending(root), before, "EA-833 {id}");
    }
}

#[test]
fn candidate_evidence() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    let before = cards(root);
    assert_eq!(
        before[0]["items"][0]["evidence"],
        json!([{"source":"Y"}]),
        "EA-834"
    );
    frame(
        root,
        &[BELL, "visible=701", "visible=Candidate", "back"],
        &["panel=None"],
    );
    assert_eq!(cards(root), before, "EA-834");
}

#[test]
fn same_platform_collision() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','700');",
    );
    let before = cards(root);
    let out = command(root, &["review", "binding", "12", "confirm"]);
    assert!(
        !out.status.success() && String::from_utf8_lossy(&out.stderr).contains("同站身份冲突"),
        "EA-836"
    );
    assert_eq!(cards(root), before, "EA-836");
}

#[test]
fn explicit_binding() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    let missing = json!({"platform":"P"});
    assert!(due(root).as_array().unwrap().contains(&missing), "EA-852");
    run(root, &["review", "binding", "12", "confirm"]);
    assert!(!due(root).as_array().unwrap().contains(&missing), "EA-852");
    assert!(
        !command(root, &["review", "binding", "12", "reject"])
            .status
            .success(),
        "EA-852"
    );
}

#[test]
fn source_rejection() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    let before = due(root);
    assert_eq!(
        json(root, &["review", "decide", "31", "reject"])["verdict"],
        "reject",
        "EA-849"
    );
    assert_eq!(pending(root), json!([]), "EA-849");
    assert_eq!(due(root), before, "EA-849");
}

const LABEL: &str =
    "INSERT INTO review_item(id,kind,subject_key) VALUES(7,'artist_label','Y:032');";

#[test]
fn bad_label() {
    let dir = seeded(LABEL);
    let root = dir.path();
    let before = due(root);
    assert!(
        !command(root, &["review", "decide", "7", "confirm"])
            .status
            .success(),
        "EA-850"
    );
    run(root, &["review", "decide", "7", "reject"]);
    assert_eq!(due(root), before, "EA-850");
    assert_eq!(pending(root), json!([]), "EA-850");
}

#[test]
fn ambiguous_author() {
    let dir = seeded(LABEL);
    let last = gui(
        dir.path(),
        &[
            BELL,
            "label=定位审核项",
            "visible=artist_label · Y:032",
            "absent=确认",
            "visible=暂缓",
        ],
    );
    assert!(last.contains("panel=Some(Notices)"), "EA-949 {last}");
    assert_eq!(pending(dir.path())[0]["id"], 7, "EA-949");
}

#[test]
fn defer_conflict() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    let before = pending(root);
    run(root, &["review", "decide", "31", "defer"]);
    let after = pending(root);
    assert_eq!(after[0]["lastVerdict"], "pause", "EA-853");
    assert_eq!(after[0]["evidence"], before[0]["evidence"], "EA-853");
    assert_eq!(cards(root)[0]["items"], after, "EA-853");
}

#[test]
fn pause_only_one_site() {
    let dir = sample();
    let root = dir.path();
    for (site, remaining) in [
        ("D", json!([{"platform":"Y"},{"platform":"P"}])),
        ("Y", json!([{"platform":"P"}])),
    ] {
        let receipt = json(root, &["review", "snooze", "1", site]);
        assert_eq!(due(root), remaining, "EA-855 {site}");
        assert_eq!(
            json(root, &["review", "snooze", "1", site]),
            receipt,
            "EA-855 {site}"
        );
    }
}

#[test]
fn successive_deadlines() {
    let dir = sample();
    let root = dir.path();
    for (stage, low, high) in [(1, 28, 31), (2, 59, 62), (3, 120, 123), (4, 120, 123)] {
        let receipt = json(root, &["review", "snooze", "1", "P"]);
        let ms = json(root, &["review", "reminders", "1"])["nextDueInMs"]
            .as_i64()
            .unwrap();
        assert_eq!(receipt["count"], stage, "EA-856");
        assert!(
            (low * 86_400_000_i64 - 3_600_000..=high * 86_400_000_i64 + 3_600_000).contains(&ms),
            "EA-856 stage={stage} {ms}"
        );
        inject(root, "UPDATE source_reminder_snooze SET until_at=1;");
    }
}

#[test]
fn snooze_preserves_scope() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    inject(root, "INSERT INTO artist_fetch_scope(artist_id) VALUES(1);");
    let before = pending(root);
    run(root, &["storage", "export", "before.db"]);
    run(root, &["review", "snooze", "1", "P"]);
    run(root, &["storage", "export", "after.db"]);
    let delta = json(root, &["storage", "inspect", "before.db", "after.db"]);
    assert_eq!(
        delta["differences"]["source_reminder_snooze"]["added"], 1,
        "EA-857"
    );
    assert_eq!(
        delta["differences"].as_object().unwrap().len(),
        1,
        "EA-857 {delta}"
    );
    assert_eq!(pending(root), before, "EA-857");
}

#[test]
fn snoozed_artist_still_crawls() {
    use super::super::catalog::{accept, reply};
    let dir = seeded(
        "INSERT INTO artist_fetch_scope(artist_id) VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid,first_full_done)
        VALUES(1,1,'Y','picked',1);",
    );
    let root = dir.path();
    run(root, &["review", "snooze", "1", "P"]);
    let listener = crate::loopback::listen().unwrap();
    let route = format!("local:{}", listener.local_addr().unwrap().port());
    std::thread::scope(|scope| {
        let server = scope.spawn(|| {
            let (line, socket) = accept(&listener);
            reply(socket, "200 OK", "[]");
            line
        });
        let batch = json(root, &["crawl", "rescan", "eligible", &route, "1", "1"]);
        assert!(server.join().unwrap().contains("tags=picked"), "EA-857");
        assert_eq!(batch["tasks"][0]["status"], "done", "EA-857");
    });
    inject(root, "DELETE FROM artist_fetch_scope WHERE artist_id=1;");
    let blocked = command(root, &["crawl", "rescan", "excluded", &route, "1", "1"]);
    assert!(
        !blocked.status.success()
            && String::from_utf8_lossy(&blocked.stderr).contains("unmanaged artist"),
        "EA-857"
    );
    assert_eq!(
        json(root, &["crawl", "monitor", "excluded"])["tasks"],
        json!([]),
        "EA-857"
    );
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock,
        "EA-857"
    );
}

#[test]
fn hidden_reminder_keeps_candidate() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    let before = cards(root);
    assert_eq!(before[0]["code"], "A04", "EA-926");
    run(root, &["review", "snooze", "1", "P"]);
    assert!(
        !due(root)
            .as_array()
            .unwrap()
            .contains(&json!({"platform":"P"})),
        "EA-926"
    );
    assert_eq!(cards(root), before, "EA-926");
}

#[test]
fn blocked_owner() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(32,'work_owner_pending','22','[{"sourceId":"P22"}]');"#,
    );
    let before = pending(root);
    let result = command(
        root,
        &["review", "decide", "32", "confirm", r#"{"mainArtistId":1}"#],
    );
    assert!(
        !result.status.success()
            && String::from_utf8_lossy(&result.stderr).contains("ownership blocked"),
        "EA-942"
    );
    assert_eq!(pending(root), before, "EA-942");
}

#[test]
fn failed_write() {
    let dir = seeded(CANDIDATE);
    let root = dir.path();
    inject(
        root,
        "CREATE TRIGGER refuse BEFORE INSERT ON identity_event
        BEGIN SELECT raise(ABORT,'synthetic failure'); END;",
    );
    let before = cards(root);
    let missing = due(root);
    let out = command(root, &["review", "binding", "12", "confirm"]);
    assert!(
        !out.status.success() && String::from_utf8_lossy(&out.stderr).contains("synthetic failure"),
        "EA-948"
    );
    assert_eq!(cards(root), before, "EA-948");
    assert_eq!(due(root), missing, "EA-948");
    inject(root, "DROP TRIGGER refuse;");
    run(root, &["review", "binding", "12", "confirm"]);
    assert!(
        !due(root)
            .as_array()
            .unwrap()
            .contains(&json!({"platform":"P"})),
        "EA-931"
    );
}

#[test]
fn conflict_drawer() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    let before = pending(root);
    let last = gui(
        root,
        &[
            BELL,
            "label=定位审核项",
            "label=查看依据",
            r#"visible=[{"sourceId":"Y22"}]"#,
            "back",
        ],
    );
    assert!(last.contains("panel=None"), "EA-953");
    assert_eq!(pending(root), before, "EA-953");
}

#[test]
fn scoped_lookup() {
    let dir = artists();
    for (key, expected, excluded) in [
        ("UID7301", "Artist 10", "Artist 2"),
        (
            "https://www.pixiv.net/en/users/73012?ref=test",
            "Artist 2",
            "Artist 10",
        ),
    ] {
        let last = gui(
            dir.path(),
            &[
                "artists",
                SEARCH,
                &format!("paste={key}"),
                "label=搜索",
                &format!("visible={expected}"),
                &format!("absent={excluded}"),
            ],
        );
        assert!(last.contains("artist=Studio 01 "), "EA-952 {key}");
    }
}

#[test]
fn numeric_names() {
    let dir = artists();
    let last = gui(
        dir.path(),
        &["artists", "visible=Artist 2|Artist 5|Artist 10|Studio 01"],
    );
    assert!(last.contains("panel=Some(Artists)"), "EA-944");
}

#[test]
fn select_filtered() {
    let dir = artists();
    let last = gui(
        dir.path(),
        &[
            "artists",
            SEARCH,
            "paste=artist",
            "select-all",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=用户名",
            "select-all",
            "visible=已选总数 4 · 当前筛选内已选 3",
            "label=取消当前筛选内勾选",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "back",
        ],
    );
    assert!(last.contains("artist=Studio 01 "), "EA-918");
    assert!(last.contains("page=1/4 count=40 first=1 "), "EA-951");
}
