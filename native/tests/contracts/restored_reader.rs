//! 781 and new-site-release: restore from each package without the source library.
use super::*;
use std::fs;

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
    fs::remove_file(d.path().join("covers/41.webp")).unwrap();
    for (steps, id) in [(vec!["open"], 1), (vec!["next", "open"], 41)] {
        let mut actions = steps;
        actions.extend([
            "absent=原始大小",
            "absent=重新下载",
            "visible=下载原图",
            "label=查看大图",
            "visible=缩小",
            "absent=原始大小",
            "right",
            "scroll=-100",
            "label=缩小",
            "absent=缩小",
            "visible=查看大图",
            "absent=重新下载",
        ]);
        frame(
            d.path(),
            &actions,
            &[&format!("detail={id} "), "visited=1 "],
        );
    }
}
