//! Contract tests drive the desktop using physical pointer/key events and
//! inspect its exported frame or the next process's committed projection.
use rusqlite::Connection;
use std::{path::Path, process::Command};
use tempfile::TempDir;

fn run(dir: &Path, args: &[&str]) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8(out.stdout).unwrap()
}
fn fixture() -> TempDir {
    let dir = tempfile::tempdir().unwrap();
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    run(dir.path(), &["seed", migrations.to_str().unwrap()]);
    dir
}

#[test]
fn mouse_opens_actual_work_and_back_marks_it_visited() {
    let dir = fixture();
    let text = run(
        dir.path(),
        &["headless", "click=110,155", "back", "fullscreen", "back"],
    );
    let rows: Vec<_> = text.lines().collect();
    assert!(rows[1].contains("detail=1 similar=2"));
    assert!(!rows[2].contains("detail="));
    assert!(rows[2].contains("visited=1"));
    assert!(rows[3].contains("fullscreen=true"));
    assert!(rows[4].contains("fullscreen=false"));
}

#[test]
fn editor_scopes_arrows_rejects_whole_mixed_paste_and_clamps_oversized_integer() {
    let dir = fixture();
    let log = run(
        dir.path(),
        &[
            "headless",
            "down",
            "click=162,25",
            "down",
            "right",
            "left",
            "up",
            "paste=8z",
            "open",
            "paste=99999999999999999999999999999999",
            "open",
            "down",
        ],
    );
    let rows: Vec<_> = log.lines().collect();
    for (row, page) in rows.iter().zip([1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 4, 4]) {
        assert!(row.contains(&format!("page={page}/4")), "{row}");
        assert!(!row.contains("detail="));
    }
    assert_eq!(rows.len(), 12);
}

#[test]
fn toolbar_buttons_open_and_dismiss_distinct_panels() {
    let dir = fixture();
    for (pointer, name) in [
        ("click=856,32", "Misc"),
        ("click=1170,415", "Notices"),
        ("click=900,32", "Artists"),
        ("click=944,32", "Downloads"),
        ("click=988,32", "Crawl"),
        ("click=1120,32", "Settings"),
        ("click=1164,32", "Exit"),
    ] {
        let text = run(dir.path(), &["headless", pointer, "back"]);
        assert!(text.contains(&format!("panel=Some({name})")), "{text}");
        assert!(
            text.lines().last().unwrap().contains("panel=None"),
            "{text}"
        );
    }
}

#[test]
fn selection_changes_published_scope_without_losing_other_artists() {
    let dir = fixture();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Another','current');
        INSERT INTO artist_selection(artist_id) VALUES(2);
        UPDATE crawl_work SET artist_id=2 WHERE work_id IN(41,42,161);
        UPDATE work_source SET posted_at=1 WHERE work_id=42;",
    )
    .unwrap();
    let first = run(dir.path(), &["headless", "toggle", "open"]);
    assert!(first.contains("artist=Studio 01,Another"), "{first}");
    assert!(first.contains("page=1/1 count=2 first=42"), "{first}");
    assert!(!first.contains("detail=161"));
    let after = run(dir.path(), &["headless"]);
    assert!(after.contains("artist=Another"));
    assert!(after.contains("page=1/1 count=2 first=42"));
}

#[test]
fn stored_theme_and_justified_layout_change_output_and_preserve_page_capacity() {
    let dir = fixture();
    let frame = dir.path().join("view.png");
    run(dir.path(), &["render"]);
    let dark = image::open(&frame).unwrap().into_rgb8();
    std::fs::rename(&frame, dir.path().join("dark.png")).unwrap();
    let log = run(dir.path(), &["render", "theme", "layout"]);
    assert!(log.contains("theme=light layout=justified"), "{log}");
    let light = image::open(&frame).unwrap().into_rgb8();
    assert!(dark.get_pixel(520, 28)[0] < 70);
    assert!(light.get_pixel(520, 28)[0] > 220);
    assert!(dark.get_pixel(10, 67) != dark.get_pixel(50, 120));
    assert!(dark.get_pixel(50, 120)[2] > dark.get_pixel(50, 120)[0] + 30);
    assert_ne!(dark.get_pixel(204, 100), light.get_pixel(204, 100));
    let after = run(dir.path(), &["headless", "next"]);
    assert!(
        after
            .lines()
            .all(|r| r.contains("theme=light layout=justified") && r.contains("count=40"))
    );
    assert!(after.contains("page=2/4 count=40 first=41"));
}

#[test]
fn detail_enqueues_once_and_stopping_from_board_persists_across_restart() {
    let dir = fixture();
    let panel = || {
        serde_json::from_str::<serde_json::Value>(&run(dir.path(), &["download", "panel"])).unwrap()
    };
    let text = run(dir.path(), &["headless", "open", "click=1140,765"]);
    assert!(
        text.lines()
            .last()
            .unwrap()
            .contains("panel=Some(Downloads)"),
        "{text}"
    );
    let queued = panel();
    assert_eq!(queued["running"][0]["workId"], 1);
    assert_eq!(queued["running"][0]["error"], "waiting_for_source");
    run(dir.path(), &["headless", "open", "click=1140,765"]);
    assert_eq!(panel()["badge"]["running"], 1);
    run(dir.path(), &["headless", "downloads", "click=804,201"]);
    assert_eq!(panel()["running"], serde_json::json!([]));
}

#[test]
fn export_from_settings_produces_previewable_package_and_never_overwrites() {
    let dir = fixture();
    let root = dir.path();
    let command = [
        "headless",
        "settings",
        "click=756,402",
        "paste=pack.db",
        "click=834,432",
    ];
    run(root, &command);
    let path = root.join("pack.db");
    let data = std::fs::read(&path).unwrap();
    assert!(data.starts_with(b"SQLite format 3"));
    let preview = run(root, &["storage", "preview", "pack.db"]);
    assert!(preview.contains("\"token\""), "{preview}");
    run(root, &command);
    assert_eq!(data, std::fs::read(path).unwrap());
}

#[test]
fn absent_portable_cover_keeps_navigation_without_inventing_an_image() {
    let dir = fixture();
    let root = dir.path();
    std::fs::rename(root.join("covers/1.webp"), root.join("outside.webp")).unwrap();
    let text = run(root, &["headless", "open", "back", "next"]);
    let lines = text.lines().collect::<Vec<_>>();
    assert!(lines[1].contains("painted=false detail=1"), "{text}");
    assert!(lines[3].contains("page=2/4 count=40"), "{text}");
}

#[test]
fn artist_panel_snoozes_only_the_chosen_source_across_restart() {
    let dir = fixture();
    let root = dir.path();
    run(
        root,
        &["headless", "artists", "click=820,180", "click=805,250"],
    );
    let view: serde_json::Value =
        serde_json::from_str(&run(root, &["review", "reminders", "1"])).unwrap();
    let rows = view["items"].as_array().unwrap();
    assert_eq!(rows.len(), 2, "{view}");
    assert_eq!(rows[0]["platform"], "Y");
    assert_eq!(rows[1]["platform"], "D");
    assert!(view["nextDueInMs"].as_i64().unwrap() > 0);
}

#[test]
fn six_columns_and_justified_use_original_sizes_even_for_square_thumbnails() {
    let dir = fixture();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        SELECT id,'Y',id,CASE (id-1)%3 WHEN 0 THEN '800x600' WHEN 1 THEN '600x900'
        ELSE '900x500' END,1 FROM work WHERE id<=40;",
    )
    .unwrap();
    for id in 1..=40 {
        image::RgbImage::from_pixel(40, 40, image::Rgb([192u8, 56, 35]))
            .save(root.join(format!("covers/{id}.webp")))
            .unwrap();
    }
    let frame = root.join("view.png");
    run(root, &["render", "viewport=1280x720", "theme"]);
    let vertical = image::open(&frame).unwrap().into_rgb8();
    assert_eq!(vertical.dimensions(), (1280, 720));
    let red = |x, y| vertical.get_pixel(x, y)[1] < 80;
    // Width 204. First card 153 high, second 306. Next two choose the tied shortest lanes.
    assert!(!red(80, 71) && red(80, 72) && red(80, 224) && !red(80, 225));
    assert!(!red(18, 100) && red(42, 100));
    assert!(!red(310, 118) && red(310, 124) && !red(310, 330));
    for x in [530, 1166] {
        assert!(red(x, 185) && !red(x, 186) && red(x, 250));
    }
    assert!(run(root, &["headless", "viewport=1280x720", "click=530,208"]).contains("detail=7 "));
    std::fs::rename(&frame, root.join("columns.png")).unwrap();
    run(root, &["render", "viewport=1280x720", "layout"]);
    let horizontal = image::open(frame).unwrap().into_rgb8();
    for (x, y, inside) in [
        (8, 200, true),
        (844, 200, true),
        (845, 200, false),
        (852, 200, false),
        (853, 200, true),
        (121, 699, true),
        (121, 700, false),
        (121, 708, true),
    ] {
        assert_eq!(horizontal.get_pixel(x, y)[1] < 80, inside, "{x},{y}");
    }
}
