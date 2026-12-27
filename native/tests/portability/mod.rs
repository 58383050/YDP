use super::*;

#[test]
fn same_day_disk_repair_publishes_one_complete_snapshot() {
    let d = fixture();
    let root = d.path();
    let folder = root.join("backups");
    fs::write(&folder, b"not a directory").unwrap();
    for _ in 0..2 {
        cli(root, &["storage", "daily"], false);
        assert_eq!(fs::read(&folder).unwrap(), b"not a directory", "EA-771");
    }
    fs::remove_file(&folder).unwrap();
    sql(root, "UPDATE artist_name SET name='Recovered' WHERE id=1");
    let daily = || cli(root, &["storage", "daily"], true);
    assert_eq!(daily().trim(), "saved", "EA-772");
    let snapshot = fs::read_dir(&folder)
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path();
    assert_eq!(
        query(
            &snapshot,
            "SELECT count(*) FROM artist_name WHERE name='Recovered'"
        ),
        1,
        "EA-782"
    );
    let bytes = fs::read(&snapshot).unwrap();
    sql(root, "UPDATE artist_name SET name='Later' WHERE id=1");
    assert_eq!(daily().trim(), "already_saved", "EA-772");
    assert_eq!(fs::read(&snapshot).unwrap(), bytes, "EA-772");
    assert_eq!(fs::read_dir(folder).unwrap().count(), 1, "EA-772");
}

#[test]
fn daily_rotation_preserves_an_independent_safety_export() {
    let d = fixture();
    let root = d.path();
    sql(
        root,
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('managed_backup_keep_daily','1')",
    );
    let daily = || cli(root, &["storage", "daily"], true);
    assert_eq!(daily().trim(), "saved");
    let folder = root.join("backups");
    let current = fs::read_dir(&folder)
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path();
    let earlier = folder.join("daily-20010101.sqlite");
    fs::rename(&current, &earlier).unwrap();
    cli(
        root,
        &["storage", "export", "backups/daily-20010102.sqlite"],
        true,
    );
    let manual = folder.join("daily-20010102.sqlite");
    let bytes = fs::read(&manual).unwrap();
    assert_eq!(daily().trim(), "unchanged", "EA-LAT-M05-02");
    assert!(!current.exists(), "EA-LAT-M05-02");
    sql(root, "UPDATE artist_name SET name='Tomorrow' WHERE id=1");
    assert_eq!(daily().trim(), "saved", "EA-782");
    assert!(!earlier.exists(), "EA-LAT-M05-01");
    assert_eq!(fs::read(manual).unwrap(), bytes, "EA-766");
    assert_eq!(
        query(
            &current,
            "SELECT count(*) FROM artist_name WHERE name='Tomorrow'"
        ),
        1,
        "EA-LAT-M05-02"
    );
}

#[test]
fn foreign_library_does_not_override_local_roots_or_claim_missing_bytes() {
    let src = fixture();
    let dst = fixture();
    package(src.path());
    let file = src.path().join("bundle.sqlite");
    let input = file.to_str().unwrap();
    let bytes = fs::read(&file).unwrap();
    let root = dst.path();
    sql(
        root,
        "INSERT INTO library_config(id,library_root,package_root) VALUES(1,'my-art','my-packages');
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','local');
        INSERT INTO society(id,name) VALUES(1,'local');
        INSERT INTO work_version(id,work_id,source,source_pid,created_at) VALUES(1,1,'Y','1',1);
        INSERT INTO review_item(id,kind,subject_key) VALUES(1,'note','local');
        INSERT INTO review_decision(id,item_id) VALUES(1,1);
        INSERT INTO dpy_computation(id,decision_seq,created_at) VALUES(1,1,1);
        UPDATE crawl_round SET started_at=0;",
    );
    let db = root.join("sample.db");
    let count = || {
        query(
            &db,
            "SELECT count(*) FROM account WHERE account_uid='incoming'",
        )
    };
    let p = plan(root, input);
    assert_eq!(p["skipped"]["library_config"], 1, "EA-778");
    assert_eq!(count(), 0, "EA-LAT-M05-01");
    fs::write(root.join("busy"), b"protected").unwrap();
    let apply = |safety: &str, ok| {
        cli(
            root,
            &[
                "storage",
                "import",
                input,
                p["token"].as_str().unwrap(),
                safety,
            ],
            ok,
        )
    };
    apply("busy", false);
    assert_eq!(count(), 0, "EA-771");
    assert_eq!(fs::read(root.join("busy")).unwrap(), b"protected", "EA-777");
    apply("before.db", true);
    assert_eq!(count(), 1, "EA-775");
    let safety = root.join("before.db");
    assert_eq!(
        query(
            &safety,
            "SELECT count(*) FROM account WHERE account_uid='incoming'"
        ),
        0,
        "EA-788"
    );
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM library_config WHERE library_root='my-art' AND package_root='my-packages'"
        ),
        1,
        "EA-778"
    );
    assert_eq!(query(&db,"SELECT count(*) FROM local_file f JOIN work_version v ON f.version_id=v.id
        WHERE f.rel_path='incoming/2/old.jpg' AND v.source_pid='imported' AND f.present=0 AND f.owned=1"),1,"EA-795");
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM artist_profile_external_link WHERE site='Y' AND uid='incoming'"
        ),
        1,
        "EA-795"
    );
    assert_eq!(query(&db, "SELECT count(*) FROM crawl_task"), 0, "EA-928");
    assert_eq!(fs::read(file).unwrap(), bytes, "EA-LAT-M05-01");
    let prior = fs::read(&safety).unwrap();
    cli(root, &["storage", "daily"], true);
    assert_eq!(fs::read(safety).unwrap(), prior, "EA-766");
}

#[test]
fn changed_destination_rejects_previous_plan_before_any_write() {
    let src = fixture();
    let dst = fixture();
    package(src.path());
    let file = src.path().join("bundle.sqlite");
    let input = file.to_str().unwrap();
    let root = dst.path();
    let first = plan(root, input);
    sql(
        root,
        "UPDATE artist_name SET name='New local value' WHERE id=1",
    );
    let next = plan(root, input);
    assert_ne!(first["token"], next["token"], "EA-LAT-M05-01");
    cli(
        root,
        &[
            "storage",
            "import",
            input,
            first["token"].as_str().unwrap(),
            "stale.db",
        ],
        false,
    );
    assert!(!root.join("stale.db").exists(), "EA-LAT-M05-01");
    let db = root.join("sample.db");
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM artist_name WHERE name='New local value'"
        ),
        1,
        "EA-775"
    );
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM account WHERE account_uid='incoming'"
        ),
        0,
        "EA-776"
    );
}
