use super::*;
use std::fs;

const SETTINGS: &str = "viewport=1200x2200";
const DONOR: &str = "UPDATE artist_name SET name='Incoming';
    INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','incoming');
    UPDATE crawl_work SET settlement='settled' WHERE work_id=1;
    UPDATE work_source SET source_pid='from-package' WHERE work_id=1;
    INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(1,'P','300','PrivateUser',1);
    INSERT INTO platform_credential VALUES(1,'private-b1-marker','iv',1);
    INSERT INTO crawl_task(round_id,artist_id,created_at,updated_at) VALUES(1,1,1,1);";

fn target() -> TempDir {
    let source = seeded(DONOR);
    let dest = seeded("INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','local');");
    let file = dest.path().join("incoming.sqlite");
    run(
        source.path(),
        &["storage", "export", file.to_str().unwrap()],
    );
    dest
}

fn plan(root: &Path) -> Value {
    json(root, &["storage", "preview", "incoming.sqlite"])
}

#[test]
fn confirmed_counts_match_preview_and_old_confirmation_cannot_be_replayed() {
    let dir = target();
    let root = dir.path();
    let proposed = plan(root);
    let token = proposed["token"].as_str().unwrap();
    let apply = [
        "storage",
        "import",
        "incoming.sqlite",
        token,
        "first-safety.db",
    ];
    let merged = json(root, &apply);
    assert_eq!(merged["counts"], proposed["counts"]);
    assert_eq!(merged["conflicts"], serde_json::json!([]));
    let after = plan(root);
    assert_eq!(after["counts"]["work"]["added"], 0);
    let replay = command(
        root,
        &["storage", "import", "incoming.sqlite", token, "again.db"],
    );
    assert!(!replay.status.success());
    assert!(String::from_utf8_lossy(&replay.stderr).contains("stale import preview"));
    assert!(!root.join("again.db").exists());
    assert_eq!(plan(root), after);
}

#[test]
fn mid_merge_write_failure_rolls_back_management_data_and_keeps_a_recoverable_copy() {
    let dir = target();
    let root = dir.path();
    let proposed = plan(root);
    run(root, &["storage", "export", "before.db"]);
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(
        "CREATE TRIGGER reject_new_work BEFORE INSERT ON work
        BEGIN SELECT RAISE(ABORT,'blocked new work'); END;",
    )
    .unwrap();
    let attempt = command(
        root,
        &[
            "storage",
            "import",
            "incoming.sqlite",
            proposed["token"].as_str().unwrap(),
            "recovery.db",
        ],
    );
    assert!(!attempt.status.success());
    assert!(String::from_utf8_lossy(&attempt.stderr).contains("blocked new work"));
    db.execute_batch("DROP TRIGGER reject_new_work").unwrap();
    drop(db);
    run(root, &["storage", "export", "after.db"]);
    assert_eq!(
        json(root, &["storage", "inspect", "before.db", "after.db"])["differences"],
        serde_json::json!({})
    );
    assert_eq!(plan(root), proposed);
    let backup = root.join("recovery.db");
    let recovered = tempfile::tempdir().unwrap();
    run(
        recovered.path(),
        &["storage", "restore", backup.to_str().unwrap(), "sample.db"],
    );
    frame(
        recovered.path(),
        &["artists", "visible=Studio 01", "absent=Incoming"],
        &["count=40 "],
    );
}

#[test]
fn settings_export_excludes_credentials_and_jobs_and_never_overwrites() {
    let dir = seeded(DONOR);
    let root = dir.path();
    frame(
        root,
        &[
            SETTINGS,
            "settings",
            "label=输出路径",
            "paste=portable.sqlite",
            "label=导出管理包",
            "visible=操作完成",
        ],
        &["panel=Some(Settings)"],
    );
    let file = root.join("portable.sqlite");
    let bytes = fs::read(&file).unwrap();
    for marker in ["private-b1-marker", "PrivateUser"] {
        assert!(!bytes.windows(marker.len()).any(|b| b == marker.as_bytes()));
    }
    assert!(
        !command(root, &["storage", "export", "portable.sqlite"])
            .status
            .success()
    );
    assert_eq!(fs::read(&file).unwrap(), bytes);
    let restored = tempfile::tempdir().unwrap();
    run(
        restored.path(),
        &["storage", "restore", file.to_str().unwrap(), "sample.db"],
    );
    frame(
        restored.path(),
        &[
            "artists",
            "visible=Incoming",
            "back",
            "crawl",
            "visible=暂无抓取任务",
        ],
        &["panel=Some(Crawl)"],
    );
    frame(
        restored.path(),
        &["settings", "label=平台账号管理", "absent=300  PrivateUser"],
        &["panel=Some(Accounts)"],
    );
}

#[test]
fn preview_is_read_only_and_changing_the_source_discards_confirmation() {
    let dir = target();
    let root = dir.path();
    let bytes = fs::read(root.join("incoming.sqlite")).unwrap();
    let before = plan(root);
    assert_eq!(before["counts"]["work"]["added"], 1);
    frame(
        root,
        &[
            SETTINGS,
            "settings",
            "absent=确认合并",
            "label=源路径",
            "paste=incoming.sqlite",
            "label=预览导入",
            "visible=安全副本路径",
            "label=确认合并",
            "visible=安全副本路径",
            "label=incoming.sqlite",
            "paste=x",
            "absent=确认合并",
            "back",
            "artists",
            "visible=Studio 01",
            "absent=Incoming",
        ],
        &["artist=Studio 01 "],
    );
    assert_eq!(fs::read(root.join("incoming.sqlite")).unwrap(), bytes);
    assert_eq!(plan(root), before);
}

#[test]
fn confirmed_merge_refreshes_the_list_and_safety_copy_restores_the_premerge_view() {
    let dir = target();
    let root = dir.path();
    frame(
        root,
        &[
            SETTINGS,
            "settings",
            "label=源路径",
            "paste=incoming.sqlite",
            "label=预览导入",
            "label=安全副本路径",
            "paste=before.db",
            "label=确认合并",
            "visible=管理包已导入，作品已刷新",
            "back",
            "artists",
            "visible=Incoming|Studio 01",
        ],
        &["panel=Some(Artists)"],
    );
    assert_eq!(plan(root)["counts"]["work"]["added"], 0);
    let restored = tempfile::tempdir().unwrap();
    let safety = root.join("before.db");
    // EA-502-02: compare actual persisted names, including the pre-existing account.
    let names = |path: &Path| {
        let db = Connection::open_with_flags(path, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).unwrap();
        let mut q = db.prepare("SELECT a.account_uid,n.name FROM account a
            JOIN artist_name n USING(artist_id) WHERE a.platform='Y'
            ORDER BY a.account_uid").unwrap();
        q.query_map([], |r| Ok((r.get::<_,String>(0)?, r.get::<_,String>(1)?)))
            .unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap()
    };
    let old = ("local".to_owned(), "Studio 01".to_owned());
    assert_eq!(names(&safety), [old.clone()]);
    assert_eq!(names(&root.join("sample.db")), [("incoming".into(), "Incoming".into()), old]);
    run(
        restored.path(),
        &["storage", "restore", safety.to_str().unwrap(), "sample.db"],
    );
    frame(
        restored.path(),
        &["artists", "visible=Studio 01", "absent=Incoming"],
        &["page=1/4 count=40 first=1 "],
    );
}

#[test]
fn stale_preview_and_occupied_safety_path_each_block_all_writes() {
    let dir = target();
    let root = dir.path();
    let first = plan(root);
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute("UPDATE artist_name SET name='New local name'", [])
        .unwrap();
    let current = plan(root);
    assert_ne!(current["token"], first["token"]);
    let apply = |plan: &Value| {
        command(
            root,
            &[
                "storage",
                "import",
                "incoming.sqlite",
                plan["token"].as_str().unwrap(),
                "safety.db",
            ],
        )
    };
    let stale = apply(&first);
    assert!(!stale.status.success());
    assert!(String::from_utf8_lossy(&stale.stderr).contains("stale import preview"));
    let safety = root.join("safety.db");
    assert!(!safety.exists());
    fs::write(&safety, b"existing data").unwrap();
    assert!(!apply(&current).status.success());
    assert_eq!(fs::read(&safety).unwrap(), b"existing data");
    assert_eq!(plan(root), current);
    frame(
        root,
        &["artists", "visible=New local name", "absent=Incoming"],
        &["artist=New local name "],
    );
}

#[test]
fn altered_package_cannot_be_previewed_confirmed_or_restored() {
    let dir = target();
    let root = dir.path();
    let preview = plan(root);
    run(root, &["storage", "export", "before.db"]);
    Connection::open(root.join("incoming.sqlite"))
        .unwrap()
        .execute("UPDATE artist_name SET name='Unexpected'", [])
        .unwrap();
    for (args, after) in [
        (vec!["storage", "preview", "incoming.sqlite"], "after-preview.db"),
        (vec![
            "storage",
            "import",
            "incoming.sqlite",
            preview["token"].as_str().unwrap(),
            "backup.db",
        ], "after-import.db"),
        (vec!["storage", "restore", "incoming.sqlite", "other.db"], "after-restore.db"),
    ] {
        let result = command(root, &args);
        let error = String::from_utf8_lossy(&result.stderr);
        assert!(!result.status.success(), "{args:?}");
        assert!(error.contains("management package digest mismatch"), "{args:?} {error}");
        assert!(!root.join("backup.db").exists() && !root.join("other.db").exists(), "{args:?}");
        run(root, &["storage", "export", after]);
        assert_eq!(
            json(root, &["storage", "inspect", "before.db", after])["differences"],
            serde_json::json!({}),
            "{args:?}"
        );
    }
    frame(
        root,
        &[
            "artists",
            "visible=Studio 01",
            "absent=Incoming",
            "absent=Unexpected",
        ],
        &["artist=Studio 01 "],
    );
}
