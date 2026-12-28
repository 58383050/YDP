//! 781 and new-site-release: restore from each package without the source library.
use super::*;
use std::fs;

// tests/integration/backup/6-managed-tags-evidence.test.mjs — GM-246.
#[test]
fn daily_and_manual_artifacts_keep_exact_typed_tag_evidence_and_its_source() {
    let tags = r#"{"tags":["Orchid","Garden","blue_sky","青空"],"types":{"Orchid":"artist","Garden":"copyright","blue_sky":"general","青空":"general"}}"#;
    let source = seeded(&format!(
        "UPDATE crawl_work SET settlement='settled' WHERE release_state='released';
         INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
         VALUES(3,'{tags}','Y',1700000001234);"
    ));
    let root = source.path();
    let daily = backup::daily(root);
    run(root, &["storage", "export", "tags.db"]);
    for path in [daily, root.join("tags.db")] {
        let db = Connection::open_with_flags(&path, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)
            .unwrap();
        let row: (String, String) = db.query_row(
            "SELECT tags_json,meta_source FROM work_meta WHERE work_id=3",
            [],
            |r| Ok((r.get(0)?, r.get(1)?)),
        ).unwrap();
        assert_eq!(row, (tags.to_owned(), "Y".to_owned()), "{path:?}");
    }
}

#[test]
fn a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths() {
    // Both backup paths retain only settled releases. Keep all four gallery pages.
    let source = seeded(
        "UPDATE crawl_work SET settlement='settled' WHERE release_state='released';
         UPDATE crawl_work SET initial_site=1,released_at=80 WHERE work_id=45;",
    );
    let root = source.path();
    frame(
        root,
        &["next", "label=显示全部", "absent=只看新站"],
        &["page=2/4 "],
    );
    inject(
        root,
        "UPDATE crawl_work SET initial_site=1,released_at=80 WHERE work_id=46;
        UPDATE crawl_work SET initial_site=1,released_at=81 WHERE work_id=47;",
    );
    let daily = backup::daily(root);
    run(root, &["storage", "export", "manual.db"]);
    let packages = [daily, root.join("manual.db")].map(|path| fs::read(path).unwrap());
    drop(source);
    for bytes in packages {
        let d = tempfile::tempdir().unwrap();
        let path = d.path().join("only.db");
        fs::write(&path, &bytes).unwrap();
        run(d.path(), &["storage", "restore", "only.db", "sample.db"]);
        frame(
            d.path(),
            &[
                "next",
                "visible=新站（Y）刚入流 1 张作品",
                "label=只看新站",
                "open",
                "visible=Y 47",
            ],
            &["count=1 first=47 ", "detail=47 "],
        );
        frame(
            d.path(),
            &["next", "label=显示全部", "absent=只看新站"],
            &["page=2/4 "],
        );
        frame(d.path(), &["next", "absent=只看新站"], &["page=2/4 "]);
        assert_eq!(fs::read(path).unwrap(), bytes);
    }
}

// LAT-M04-05: a single original-size action, including a coverless record.
#[test]
fn combined_zoom_returns_to_the_same_detail_without_a_second_download_action() {
    let d = sample();
    image::RgbImage::new(200, 200).save(d.path().join("covers/1.webp")).unwrap();
    fs::remove_file(d.path().join("covers/41.webp")).unwrap();
    for (steps, id) in [(vec!["open"], 1), (vec!["next", "open"], 41)] {
        let mut actions = vec!["headless"];
        actions.extend(steps);
        let label = format!("visible=Y {id}");
        for (input, mode) in [
            (None, "absent=缩小"),
            (Some("label=查看大图"), "unique=缩小"),
            (Some("right"), "unique=缩小"),
            (Some("scroll=-100"), "unique=缩小"),
            (Some("label=缩小"), "absent=缩小"),
        ] {
            let texture = match (id, mode) {
                (41, _) => "texture=",
                (_, "unique=缩小") => "texture=200x200@200x200",
                _ => "texture=200x200@800x800",
            };
            actions.extend(input);
            actions.extend([&label, mode, texture, "unique=查看大图", "unique=下载原图",
                "absent=重新下载", "absent=原始大小"]);
        }
        let log = run(d.path(), &actions);
        let frames = log.lines().filter(|line| line.starts_with("peak=") && line.contains(" detail="))
            .collect::<Vec<_>>();
        assert_eq!(frames.len(), 5, "{log}");
        for line in frames {
            assert!(line.contains(&format!("detail={id} ")) && line.contains("visited=1 "), "{line}");
        }
    }
}
