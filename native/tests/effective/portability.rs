use super::fixtures::*;
use std::fs;

#[test]
fn independent_settings_transfer_rejects_ambiguous_packages_before_any_write() {
    let source = seed(
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES
        ('waterfall_theme','dark'),('hd_preview_cache_max_bytes','7340032'),
        ('private_token','dummy-secret');
        UPDATE artist_name SET name='PrivateOwner'",
    );
    let root = source.path();
    let export = ["preferences", "export", "settings.json"];
    run(root, &export);
    let path = root.join("settings.json");
    let bytes = fs::read(&path).unwrap();
    let package: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(
        package,
        json!([
            "r275-preferences-1",
            [
                ["hd_preview_cache_max_bytes", "7340032"],
                ["waterfall_theme", "dark"]
            ]
        ])
    );
    assert!(!command(root, &export).status.success());
    assert_eq!(fs::read(&path).unwrap(), bytes);
    let dest = sample();
    let target = dest.path();
    run(target, &["preferences", "import", path.to_str().unwrap()]);
    frame(
        target,
        &["artists", "visible=Studio 01", "absent=PrivateOwner"],
        &["theme=dark "],
    );
    for bad in [
        json!(["r275-preferences-2", [["waterfall_theme", "light"]]]),
        json!([
            "r275-preferences-1",
            [["waterfall_theme", "light"], ["unknown", "a"]]
        ]),
        json!([
            "r275-preferences-1",
            [["waterfall_theme", "light"], ["waterfall_theme", "dark"]]
        ]),
        json!([
            "r275-preferences-1",
            [["waterfall_theme", "light"], ["waterfall_hotkeys", "{}"]]
        ]),
        json!([
            "r275-preferences-1",
            [
                ["waterfall_theme", "light"],
                ["hd_preview_cache_max_bytes", "0"]
            ]
        ]),
    ] {
        fs::write(target.join("bad.json"), bad.to_string()).unwrap();
        assert!(
            !command(target, &["preferences", "import", "bad.json"])
                .status
                .success()
        );
        let db = db(target);
        assert_eq!(
            db.query_row(
                "SELECT value FROM ui_pref WHERE key='waterfall_theme'",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
            "dark"
        );
        assert_eq!(
            db.query_row(
                "SELECT value FROM ui_pref WHERE key='hd_preview_cache_max_bytes'",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
            "7340032"
        );
        assert_eq!(
            db.query_row(
                "SELECT count(*) FROM ui_pref WHERE key IN ('private_token','unknown')",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
            0
        );
    }
}

#[test]
fn missing_originals_submit_only_checked_files_and_never_duplicate_a_present_neighbor() {
    let dir = seed(
        "INSERT INTO work_version(id,work_id,source,source_pid,created_at)
        VALUES(3,3,'Y','3',1),(4,4,'Y','4',1),(5,5,'Y','5',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'old/3.png',0,1,3),(1,'old/4.png',1,1,4),(1,'old/5.png',0,1,5)",
    );
    let root = dir.path();
    db(root)
        .execute(
            "INSERT INTO restore_pending(artist_id,work_id,target_rel_path,temp_path,reason)
        VALUES(1,5,'studio/5.png','waiting','unreadable')",
            [],
        )
        .unwrap();
    let image = fs::read(root.join("covers/3.webp")).unwrap();
    let calls = crate::transport::observe(
        move |_, _| (200, image.clone()),
        |port| {
            db(root)
                .execute(
                    "UPDATE work_source SET origin_url=?||work_id||'.webp'
            WHERE work_id IN (3,4,5)",
                    [format!("http://127.0.0.1:{port}/")],
                )
                .unwrap();
            frame(
                root,
                &[
                    "viewport=1200x2200",
                    "settings",
                    "label=无本地原图",
                    "visible=已选 0",
                    "label=下载已选图片",
                    "visible=已选 0",
                    "absent=Y 4",
                    "visible=Y 5 · 待确认",
                    "visible=单独重试",
                    "label=全选",
                    "visible=已选 1",
                    "label=下载已选图片",
                    "absent=确认下载",
                    "wait-visible=本次下载已完成",
                ],
                &["artist=Studio 01 "],
            );
        },
    );
    assert_eq!(calls, ["/3.webp"]);
    let history = cli(root, &["download", "history"]);
    let items = history["history"].as_array().unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0]["workId"], 3);
    assert_eq!(items[0]["present"], true);
    assert_eq!(
        db(root)
            .query_row(
                "SELECT status FROM restore_pending WHERE work_id=5",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        "pending"
    );
    let image = fs::read(root.join("covers/5.webp")).unwrap();
    let calls = crate::transport::observe(
        move |_, _| (200, image.clone()),
        |port| {
            db(root)
                .execute(
                    "UPDATE work_source SET origin_url=? WHERE work_id=5",
                    [format!("http://127.0.0.1:{port}/5.webp")],
                )
                .unwrap();
            frame(
                root,
                &[
                    "viewport=1200x2200",
                    "settings",
                    "label=无本地原图",
                    "visible=已选 0",
                    "label=单独重试",
                    "wait-visible=本次下载已完成",
                ],
                &["artist=Studio 01 "],
            );
        },
    );
    assert_eq!(calls, ["/5.webp"]);
    assert_eq!(
        cli(root, &["download", "history"])["history"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
}

#[test]
fn journal_filters_literal_terms_without_pruning_management_history() {
    let d = seed(
        "INSERT INTO log_entry(ts,category,level,message,detail_json) VALUES
        ((unixepoch()-31*86400)*1000,'task','info','expired',NULL),
        ((unixepoch()-29*86400)*1000,'task','info','literal %_','{}'),
        (unixepoch()*1000,'ui','warn','detail match','{\"text\":\"%_\"}'),
        (unixepoch()*1000,'ui','info','unrelated',NULL);
        INSERT INTO review_item(kind,subject_key) VALUES('source_link','y:71')",
    );
    let root = d.path();
    frame(
        root,
        &[
            "settings",
            "label=搜索日志内容",
            "paste=%_",
            "label=搜索日志",
            "wait-visible=detail match",
            "visible=detail match|literal %_",
            "absent=expired",
            "absent=unrelated",
        ],
        &["panel=Some(Settings)"],
    );
    let db = db(root);
    assert_eq!(
        db.query_row(
            "SELECT count(*) FROM log_entry WHERE message='expired'",
            [],
            |r| r.get::<_, i64>(0)
        )
        .unwrap(),
        0
    );
    assert_eq!(
        db.query_row(
            "SELECT status FROM review_item WHERE subject_key='y:71'",
            [],
            |r| r.get::<_, String>(0)
        )
        .unwrap(),
        "open"
    );
    let result = cli(root, &["review", "journal", "%_", "task"]);
    assert_eq!(result["journal"].as_array().unwrap().len(), 1);
    assert_eq!(result["journal"][0]["message"], "literal %_");
    assert_eq!(
        cli(root, &["review", "journal", "%_", "port"])["journal"],
        json!([])
    );
}

#[test]
fn failed_replacement_preserves_the_previous_import_but_a_valid_one_supersedes_it() {
    let d = sample();
    let root = d.path();
    run(root, &["storage", "export", "first.db"]);
    let second = seed(
        "UPDATE artist_name SET name='Imported'; INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','second')",
    );
    run(
        second.path(),
        &[
            "storage",
            "export",
            root.join("second.db").to_str().unwrap(),
        ],
    );
    frame(
        root,
        &[
            "viewport=1200x2200",
            "settings",
            "label=源路径",
            "paste=first.db",
            "label=预览导入",
            "visible=待合并文件 · first.db",
            "label=first.db",
            "select-all",
            "paste=missing.db",
            "absent=确认合并",
            "label=预览导入",
            "absent=确认合并",
            "label=返回上次有效预览",
            "visible=待合并文件 · first.db",
            "visible=确认合并",
            "label=first.db",
            "select-all",
            "paste=second.db",
            "label=预览导入",
            "visible=待合并文件 · second.db",
            "absent=待合并文件 · first.db",
            "label=second.db",
            "select-all",
            "paste=first.db",
            "absent=确认合并",
            "label=返回上次有效预览",
            "visible=待合并文件 · second.db",
            "label=安全副本路径",
            "paste=safety.db",
            "label=确认合并",
            "visible=管理包已导入，作品已刷新",
        ],
        &["panel=Some(Settings)"],
    );
    assert!(root.join("safety.db").is_file());
    assert_eq!(
        db(root)
            .query_row(
                "SELECT count(*) FROM account WHERE account_uid='second'",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        1
    );
}

#[test]
fn portable_order_needs_matching_active_sites_and_preserves_fixed_subsequences() {
    let sites = "INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','active','https://www.sakugabooru.com');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','S',3)";
    let source = seed(sites);
    db(source.path())
        .execute_batch(
            "UPDATE source_priority SET position=-1 WHERE source='S';
        INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_theme','dark')",
        )
        .unwrap();
    run(source.path(), &["preferences", "export", "priorities.json"]);
    let dest = sample();
    let root = dest.path();
    let path = source.path().join("priorities.json");
    let args = ["preferences", "import", path.to_str().unwrap()];
    assert!(!command(root, &args).status.success());
    assert_eq!(
        db(root)
            .query_row(
                "SELECT count(*) FROM ui_pref WHERE key='waterfall_theme'
        AND value='dark'",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        0
    );
    db(root).execute_batch(sites).unwrap();
    run(root, &args);
    let mut package: Value = serde_json::from_slice(&fs::read(&path).unwrap()).unwrap();
    let entry = package[1]
        .as_array_mut()
        .unwrap()
        .iter_mut()
        .find(|v| v[0] == "source_priority")
        .unwrap();
    entry[1] = json!(json!([["Y", "P", "D", "S"], ["P", "D", "Y"]]).to_string());
    fs::write(&path, package.to_string()).unwrap();
    assert!(!command(root, &args).status.success());
    for (dimension, expected) in [("image", "S,Y,P,D"), ("name", "Y,D,P")] {
        assert_eq!(
            db(root)
                .query_row(
                    "SELECT group_concat(source,',' ORDER BY position)
            FROM source_priority WHERE dimension=?",
                    [dimension],
                    |r| r.get::<_, String>(0)
                )
                .unwrap(),
            expected
        );
    }
}
