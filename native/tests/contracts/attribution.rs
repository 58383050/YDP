use super::*;
use serde_json::json;
use std::fs;

fn credits(root: &Path, pid: i64) -> (Option<i64>, Option<i64>, Vec<i64>) {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let (owner, society) = db
        .query_row(
            "SELECT main_artist_id,archive_society_id FROM work_attribution WHERE pid=?",
            [pid],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap();
    let members = db
        .prepare("SELECT artist_id FROM work_participant WHERE pid=? ORDER BY artist_id")
        .unwrap()
        .query_map([pid], |r| r.get(0))
        .unwrap()
        .collect::<rusqlite::Result<_>>()
        .unwrap();
    (owner, society, members)
}

fn claim(ea: &str, pid: i64, source: &str, owner: i64, blocked: bool, download: bool) {
    let d = seeded(&format!(
        r#"
        INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current'),(3,'Third','current');
        INSERT INTO society(id,name,source_url,status)
            VALUES(7,'Collective','https://example.invalid/group','confirmed');
        INSERT INTO work_attribution(pid,yid,archive_society_id)
            VALUES({pid},'3',7),(999,'4',7);
        INSERT INTO review_item(id,kind,subject_key,evidence,note) VALUES
            (31,'work_owner_pending','{pid}','[{{"type":"source","{source}":"712"}}]','credit'),
            (32,'work_owner_pending','999','[{{"type":"tag","authorUid":"712"}}]','independent');
    "#
    ));
    let root = d.path();
    let old = root.join("originals").join("Prior");
    fs::create_dir_all(&old).unwrap();
    let file = old.join("old.webp");
    let bytes = fs::read(root.join("covers/8.webp")).unwrap();
    fs::write(&file, &bytes).unwrap();
    let pending = || json(root, &["review", "pending"])["items"].take();
    let original = pending();
    let payload = json!({"mainArtistId":owner,"participants":[2,1,2,owner]}).to_string();
    let confirm = ["review", "decide", "31", "confirm", &payload];
    let wrong = command(root, &["review", "decide", "32", "confirm", &payload]);
    assert!(!wrong.status.success(), "{ea}");
    assert_eq!(pending(), original, "{ea}");
    if blocked {
        inject(
            root,
            &format!(
                "INSERT INTO review_item(id,kind,subject_key,evidence)
            VALUES(33,'source_conflict','{pid}','[]');"
            ),
        );
        let before = pending();
        let denied = command(root, &confirm);
        assert!(!denied.status.success(), "{ea}");
        assert!(
            String::from_utf8_lossy(&denied.stderr).contains("ownership blocked"),
            "{ea}"
        );
        assert_eq!(pending(), before, "{ea}");
        assert_eq!(credits(root, pid), (None, Some(7), vec![]), "{ea}");
        let calls = transport::observe(
            |_, _| (503, vec![]),
            |port| {
                let url = format!("http://127.0.0.1:{port}/blocked.webp");
                let denied = command(root, &["download", "add", "3", &url]);
                assert!(!denied.status.success(), "{ea}");
                assert!(
                    String::from_utf8_lossy(&denied.stderr).contains("ownership disputed"),
                    "{ea}"
                );
            },
        );
        assert!(calls.is_empty(), "{ea} {calls:?}");
        assert_eq!(
            json(root, &["review", "decide", "33", "reject"])["status"],
            "resolved",
            "{ea}"
        );
    }
    let invalid = json!({"mainArtistId":owner,"participants":[1,2,8888]});
    assert!(
        !command(
            root,
            &["review", "decide", "31", "confirm", &invalid.to_string()]
        )
        .status
        .success(),
        "{ea}"
    );
    assert_eq!(credits(root, pid), (None, Some(7), vec![]), "{ea}");
    let receipt = json(root, &confirm);
    assert_eq!(receipt["status"], "resolved", "{ea}");
    let expected = if owner == 3 {
        vec![1, 2, 3]
    } else {
        vec![1, 2]
    };
    assert_eq!(credits(root, pid), (Some(owner), Some(7), expected), "{ea}");
    assert_eq!(credits(root, 999), (None, Some(7), vec![]), "{ea}");
    assert!(
        !command(root, &["review", "decide", "31", "reject"])
            .status
            .success(),
        "{ea}"
    );
    assert_eq!(pending(), json!([original[0]]), "{ea}");
    let db = Connection::open(root.join("sample.db")).unwrap();
    let relations: i64 = db
        .query_row(
            "SELECT count(*) FROM society_relation WHERE society_id=7",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(relations, 0, "{ea}");
    let audit: (String, String) = db
        .query_row(
            "SELECT verdict,payload FROM review_decision WHERE id=?",
            [receipt["decisionId"].as_i64().unwrap()],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap();
    assert_eq!(audit.0, "confirm", "{ea}");
    let saved: Value = serde_json::from_str(&audit.1).unwrap();
    assert_eq!(saved["mainArtistId"], owner, "{ea}");
    assert_eq!(saved["operator"], "local", "{ea}");
    drop(db);
    assert_eq!(
        json(root, &["download", "history"])["history"],
        json!([]),
        "{ea}"
    );
    if download {
        let originals = root.join("originals");
        let mut expected_files = file_list(&originals);
        let image = bytes.clone();
        let calls = transport::observe(
            move |_, _| (200, image.clone()),
            |port| {
                let folder = if owner == 2 { "Second/" } else { "Third/" };
                for (id, prefix) in [("3", folder), ("4", "Collective/")] {
                    let url = format!("http://127.0.0.1:{port}/{id}.webp");
                    let out = json(root, &["download", "add", id, &url]);
                    assert_eq!(out["status"], "completed", "{ea} {out}");
                    let path = out["fileRelPath"].as_str().unwrap();
                    assert!(path.starts_with(prefix), "{ea} {path}");
                    let target = originals.join(path);
                    assert_eq!(fs::read(&target).unwrap(), bytes, "{ea}");
                    assert!(expected_files.insert(target), "{ea} {path}");
                    assert_eq!(file_list(&originals), expected_files, "{ea}");
                }
            },
        );
        assert_eq!(calls, ["/3.webp", "/4.webp"], "{ea}");
    }
    assert_eq!(fs::read(file).unwrap(), bytes, "{ea}");
}

macro_rules! assignments {
    ($($name:ident, $ea:literal, $pid:literal, $key:literal, $owner:literal, $conflict:literal, $save:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            claim($ea,$pid,$key,$owner,$conflict,$save);
        }
    )+};
}

assignments! {
    unapproved_original, "EA-497-01", 124, "authorUid", 3, true, false;
    future_download_only, "EA-497-03", 125, "sourceId", 2, false, true;
    disputed_folder, "EA-497-04", 126, "authorUid", 3, true, true;
    single_credit, "EA-473-03", 101, "authorUid", 2, false, true;
    project_only, "EA-477-03", 102, "sourceId", 3, false, false;
    first_person, "EA-479-01", 103, "authorUid", 3, false, true;
    one_destination, "EA-479-02", 104, "sourceId", 2, false, true;
    pending_dispute, "EA-480-03", 105, "sourceId", 3, true, false;
    whole_work, "EA-481-01", 106, "authorUid", 2, false, false;
    insufficient_tag, "EA-481-02", 107, "sourceId", 2, true, false;
    participant_rollback, "EA-481-03", 108, "authorUid", 3, true, false;
    no_inferred_owner, "EA-482-02", 109, "sourceId", 2, true, false;
    existing_file, "EA-482-03", 110, "authorUid", 2, true, false;
    corrected_artist, "EA-483-01", 111, "authorUid", 3, false, true;
    local_correction, "EA-483-03", 112, "sourceId", 2, false, false;
    separate_society, "EA-486-03", 113, "authorUid", 3, true, true;
    pid_participants, "EA-487-01", 114, "authorUid", 2, false, false;
    independent_pid, "EA-487-03", 115, "sourceId", 3, false, false;
    no_guessed_replacement, "EA-488-02", 116, "sourceId", 3, true, false;
    manual_finality, "EA-491-03", 117, "authorUid", 2, true, false;
    operator_trace, "EA-491-04", 118, "sourceId", 2, false, false;
    disputed_archive, "EA-496-02", 119, "authorUid", 2, true, false;
    single_folder, "EA-496-03", 120, "sourceId", 3, true, true;
    existing_original, "EA-496-04", 121, "authorUid", 2, true, true;
    no_implicit_move, "EA-497-02", 122, "sourceId", 3, false, true;
    distinct_review, "EA-498-04", 123, "authorUid", 3, false, false;
}

fn note(ea: &str, kind: &str, message: &str) {
    let d = seeded(&format!(
        r#"
        INSERT INTO review_item(id,kind,subject_key,evidence,note)
        VALUES(31,'{kind}','71','[]','{message}');"#
    ));
    let root = d.path();
    let pending = || json(root, &["review", "pending"])["items"].take();
    assert_eq!(pending()[0]["note"], message, "{ea}");
    let receipt = json(root, &["review", "decide", "31", "defer"]);
    assert_eq!(receipt["status"], "open", "{ea}");
    let before = pending();
    assert_eq!(before[0]["lastVerdict"], "pause", "{ea}");
    let payload = json!({"note":message,"mainArtistId":1});
    assert!(
        !command(
            root,
            &["review", "decide", "31", "confirm", &payload.to_string()]
        )
        .status
        .success(),
        "{ea}"
    );
    assert_eq!(pending(), before, "{ea}");
    let feed = json(root, &["review", "feed"]);
    assert_eq!(feed["cards"][0]["items"], before, "{ea}");
    assert_eq!(
        json(root, &["download", "history"])["history"],
        json!([]),
        "{ea}"
    );
}

macro_rules! notes {
    ($($name:ident, $ea:literal, $kind:literal, $message:literal;)+) => {$(
        #[test]
        fn $name() {
            note($ea,$kind,$message);
        }
    )+};
}

notes! {
    blank_unresolved, "EA-485-01", "work_owner_pending", "   ";
    text_no_binding, "EA-485-02", "work_owner_pending", "另一账号 712";
    pause_no_apply, "EA-485-03", "source_conflict", "先核对链接";
    task_text, "EA-490-01", "source_conflict", "验证真实署名";
    keep_open, "EA-490-03", "work_owner_pending", "待补作者 UID";
    no_unapproved_assignment, "EA-491-01", "work_owner_pending", "建议归入画师 1";
    free_text, "EA-854", "source_conflict", "其他，见备注：不确定 / 待核";
}
