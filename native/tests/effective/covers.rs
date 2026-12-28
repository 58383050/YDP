use super::fixtures::*;
use std::fs;

#[test]
fn clear_only_owned_covers_and_recover_on_demand_without_a_download() {
    let dir = seed(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Neighbor','current');
        UPDATE crawl_work SET artist_id=2 WHERE work_id=160;
        INSERT INTO local_file(artist_id,rel_path,present,owned,content_key) VALUES
        (1,'studio/1.png',1,1,'key0'), (1,'studio/81.png',1,1,'key1');
        INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
            status,attempts,run_epoch,created_at,updated_at,completed_at,source,content_key)
        VALUES (1,1,0,'','png','studio/1.png','completed',1,1,1,2,2,'Y','key0'),
        (1,81,0,'','png','studio/81.png','completed',1,1,1,2,2,'Y','key1')",
    );
    let root = dir.path();
    let cover = |id: u32| root.join(format!("covers/{id}.webp"));
    let other = fs::read(cover(160)).unwrap();
    let original = root.join("originals/studio");
    fs::create_dir_all(&original).unwrap();
    for id in [1, 81] {
        let pixels = image::RgbImage::from_fn(120, 80, |x, _| {
            if x < 60 {
                image::Rgb([245, 10, 5])
            } else {
                image::Rgb([2, 30, 230])
            }
        });
        pixels.save(original.join(format!("{id}.png"))).unwrap();
    }
    let saved = fs::read(original.join("1.png")).unwrap();
    assert!(
        !command(root, &["covers", "clear", "987654"])
            .status
            .success()
    );
    assert!(cover(1).exists());
    assert_eq!(
        cli(root, &["covers", "clear", "1"]),
        json!({"artist":1,"removed":159})
    );
    assert_eq!(cli(root, &["covers", "clear", "1"])["removed"], 0);
    assert!(!cover(1).exists() && !cover(81).exists());
    assert_eq!(fs::read(cover(160)).unwrap(), other);
    frame(
        root,
        &["open", "visible=Y 1", "visible=下载原图", "back"],
        &["page=1/4 count=40 first=1 ", "artist=Studio 01 "],
    );
    let decoded = image::open(cover(1)).unwrap().into_rgb8();
    let y = decoded.height() / 2;
    assert_eq!(decoded.get_pixel(2, y).0, [245, 10, 5]);
    assert_eq!(decoded.get_pixel(decoded.width() - 3, y).0, [2, 30, 230]);
    assert!(!cover(81).exists());
    frame(
        root,
        &["next", "next", "open", "visible=Y 81"],
        &["detail=81 "],
    );
    assert!(cover(81).exists());
    assert_eq!(fs::read(original.join("1.png")).unwrap(), saved);
    assert_eq!(fs::read(cover(160)).unwrap(), other);
    assert_eq!(
        db(root)
            .query_row("SELECT count(*) FROM download_task", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        2
    );
}

#[test]
fn card_reveals_only_a_present_owned_original_and_never_the_cover() {
    let d = seed(
        "INSERT INTO local_file(artist_id,rel_path,present,owned,content_key) VALUES
        (1,'studio/a b.png',1,1,'key0');
        INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
            status,attempts,run_epoch,created_at,updated_at,completed_at,source,content_key)
        VALUES (1,1,0,'','png','studio/a b.png','completed',1,1,1,2,2,'Y','key0')",
    );
    let root = d.path();
    let locate = |expected| {
        frame(
            root,
            &[
                "right-click=110,155",
                "label=在资源管理器中定位原图",
                expected,
            ],
            &["page=1/4 count=40 first=1 "],
        )
    };
    locate("located=");
    fs::create_dir_all(root.join("originals/studio")).unwrap();
    image::RgbImage::new(40, 40)
        .save(root.join("originals/studio/a b.png"))
        .unwrap();
    locate("located=originals/studio/a b.png");
    db(root)
        .execute("UPDATE local_file SET owned=0 WHERE artist_id=1", [])
        .unwrap();
    locate("located=");
    assert!(root.join("originals/studio/a b.png").exists());
    assert_eq!(
        db(root)
            .query_row("SELECT count(*) FROM download_task", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        1
    );
}

#[test]
fn discovery_selects_new_top_level_folders_once_without_inferring_an_account() {
    let d = seed(
        "INSERT INTO artist_folder(artist_id,rel_path) VALUES(1,'studio');
        INSERT INTO society(id,name,status) VALUES(1,'Circle','confirmed')",
    );
    let root = d.path();
    for sub in ["studio/nested", "Circle", "Unknown 42/child", ".partial"] {
        fs::create_dir_all(root.join("originals").join(sub)).unwrap();
    }
    let old = root.join("originals/Unknown 42/keep.txt");
    fs::write(&old, b"untouched").unwrap();
    frame(
        root,
        &[
            "viewport=1200x2200",
            "settings",
            "label=发现新画师文件夹",
            "wait-visible=发现 1 个待识别画师文件夹",
            "back",
            "artists",
            "visible=Unknown 42",
            "absent=child",
            "absent=nested",
            "absent=Circle",
            "absent=.partial",
        ],
        &["panel=Some(Artists)"],
    );
    assert_eq!(
        cli(root, &["review", "discover-folders"])["pending"],
        json!([])
    );
    let conn = db(root);
    let row = conn
        .query_row(
            "SELECT a.status,EXISTS(SELECT 1 FROM artist_selection s WHERE s.artist_id=a.id),
        (SELECT count(*) FROM account WHERE artist_id=a.id),
        (SELECT count(*) FROM crawl_task WHERE artist_id=a.id)
        FROM artist a JOIN artist_folder f ON f.artist_id=a.id WHERE f.rel_path='Unknown 42'",
            [],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, bool>(1)?,
                    r.get::<_, i64>(2)?,
                    r.get::<_, i64>(3)?,
                ))
            },
        )
        .unwrap();
    assert_eq!(row, ("pending_identity".into(), true, 0, 0));
    assert_eq!(fs::read(old).unwrap(), b"untouched");
    assert_eq!(
        conn.query_row("SELECT count(*) FROM artist", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        2
    );
}

#[test]
fn split_creates_an_empty_library_folder_without_claiming_existing_files() {
    let d = seed(
        "INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
        VALUES(17,1,'P','812','Orchid','[]'),(18,1,'P','813','Other','[]'),
              (19,1,'P','814','Denied','[]')",
    );
    let root = d.path();
    let library = root.join("originals");
    fs::create_dir_all(library.join("Other")).unwrap();
    let original = library.join("Other/keep.png");
    fs::write(&original, b"untouched").unwrap();
    let split = cli(root, &["review", "binding", "17", "split"]);
    assert_eq!(split["folder"], "Orchid");
    assert_eq!(fs::read_dir(library.join("Orchid")).unwrap().count(), 0);
    let existing = cli(root, &["review", "binding", "18", "split"]);
    assert!(existing["folderWarning"].is_string());
    assert_eq!(fs::read(original).unwrap(), b"untouched");
    assert!(
        !command(root, &["review", "binding", "17", "split"])
            .status
            .success()
    );
    let conn = db(root);
    let pair = conn
        .query_row("SELECT artist_id,rel_path FROM artist_folder", [], |r| {
            Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?))
        })
        .unwrap();
    assert_eq!(pair, (split["artistId"].as_i64().unwrap(), "Orchid".into()));
    assert_eq!(
        conn.query_row("SELECT count(*) FROM artist_folder", [], |r| r
            .get::<_, i64>(0))
            .unwrap(),
        1
    );
    cli(root, &["review", "binding", "19", "reject"]);
    assert!(!library.join("Denied").exists());
    no_download(root);
}
