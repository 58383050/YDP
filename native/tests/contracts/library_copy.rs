use super::*;
use std::fs;

const PAIRS: [(&str, &str); 4] = [
    ("art/Ink/5/old.jpg", "originals/Ink/5/old.jpg"),
    ("art/Ink/5/old.jpg.rot", "originals/Ink/5/old.jpg.rot"),
    ("side/Ink/5/old.mpkg", "packages/Ink/5/old.mpkg"),
    ("side/Ink/5/old.bin", "packages/Ink/5/old.bin"),
];

fn library() -> TempDir {
    let d=seeded("INSERT INTO library_config(id,library_root,package_root) VALUES(1,'art','side');
      INSERT INTO local_file(artist_id,rel_path,present,owned) VALUES(1,'Ink/5/old.jpg',1,1),(1,'lost.jpg',0,1);
      INSERT INTO crawl_task(round_id,artist_id,created_at,updated_at) VALUES(1,1,1,1);");
    for (name, _) in PAIRS {
        let p = d.path().join(name);
        fs::create_dir_all(p.parent().unwrap()).unwrap();
        fs::write(p, name).unwrap();
    }
    d
}

#[test]
fn restore_rebases_both_roots_and_the_default_backup_directory() {
    let d = library();
    let root = d.path();
    let daily = backup::daily(root);
    let before = fs::read(&daily).unwrap();
    fs::write(root.join("art/Ink/5/unknown.png"), b"unclaimed").unwrap();
    run(root, &["storage", "backup-full", "snapshot"]);
    run(root, &["storage", "restore-full", "snapshot", "copy"]);
    let copy = root.join("copy");
    for (name, rel) in PAIRS {
        assert_eq!(
            fs::read(root.join(name)).unwrap(),
            name.as_bytes(),
            "EA-519-03"
        );
        assert_eq!(
            fs::read(copy.join(rel)).unwrap(),
            name.as_bytes(),
            "EA-519-01"
        );
    }
    assert_eq!(
        fs::read(root.join("art/Ink/5/unknown.png")).unwrap(),
        b"unclaimed",
        "EA-573"
    );
    assert!(!copy.join("originals/Ink/5/unknown.png").exists(), "EA-573");
    assert!(!copy.join("originals/lost.jpg").exists(), "EA-795");
    let db = Connection::open(copy.join("sample.db")).unwrap();
    assert_eq!(
        db.query_row("SELECT count(*) FROM account", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        0,
        "EA-938"
    );
    let (library, packages, backups): (String, String, String) = db
        .query_row(
            "SELECT library_root,package_root,backup_dir FROM library_config WHERE id=1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .unwrap();
    assert_eq!(Path::new(&library), copy.join("originals"), "EA-578");
    assert_eq!(Path::new(&packages), copy.join("packages"), "EA-519-02");
    assert_eq!(Path::new(&backups), copy.join("backups"), "EA-579");
    assert_eq!(
        Path::new(&backups).parent(),
        Path::new(&library).parent(),
        "EA-769"
    );
    assert_eq!(
        db.query_row("SELECT count(*) FROM crawl_task", [], |r| r
            .get::<_, i64>(0))
            .unwrap(),
        1,
        "EA-776"
    );
    drop(db);
    assert_eq!(fs::read(daily).unwrap(), before, "EA-579");
    let frame = gui(&copy, &["open", "back", "next", "previous"]);
    assert!(frame.contains("artist=Studio 01 "), "EA-578 {frame}");
    assert!(
        frame.contains("page=1/4 count=40 first=1 "),
        "EA-37 {frame}"
    );
}

macro_rules! corrupt {
    ($($name:ident,$ea:literal,$index:literal;)+)=>{$(
        #[test]
        fn $name() {
            let d=library();
            let root=d.path();
            run(root,&["storage","backup-full","snapshot"]);
            let (original,rel)=PAIRS[$index];
            let file=root.join("snapshot").join(rel);
            let before=fs::read(&file).unwrap();
            let mut changed=before.clone();
            changed[0]^=1;
            fs::write(&file,&changed).unwrap();
            let restore=||command(root,&["storage","restore-full","snapshot","new"]);
            let result=restore();
            assert!(!result.status.success() && !result.stderr.is_empty(),"{}", $ea);
            assert!(!root.join("new").exists(),"{}", $ea);
            assert_eq!(fs::read(root.join(original)).unwrap(),before,"{}", $ea);
            assert_eq!(fs::read(&file).unwrap(),changed,"{}", $ea);
            fs::write(file,&before).unwrap();
            assert!(restore().status.success(),"{}", $ea);
            assert_eq!(fs::read(root.join("new").join(rel)).unwrap(),before,"{}", $ea);
        }
    )+};
}
corrupt! {
    reject_changed_original,"EA-520-02",0;
    reject_changed_rotation,"EA-520-03",1;
    reject_changed_package,"EA-520-04",2;
    reject_changed_index,"EA-519-04",3;
}

#[test]
fn unavailable_roots_cannot_turn_an_existing_library_into_an_empty_snapshot() {
    let d = library();
    let root = d.path();
    for name in ["art", "side"] {
        let path = root.join(name);
        let offline = root.join("offline");
        fs::rename(&path, &offline).unwrap();
        assert!(
            !command(root, &["storage", "backup-full", "lost"])
                .status
                .success(),
            "EA-577"
        );
        assert!(!root.join("lost").exists() && !path.exists(), "EA-937");
        let db = Connection::open(root.join("sample.db")).unwrap();
        let count = |sql| db.query_row(sql, [], |r| r.get::<_, i64>(0)).unwrap();
        assert_eq!(count("SELECT count(*) FROM artist WHERE id=1"), 1, "EA-577");
        assert_eq!(
            count("SELECT count(*) FROM local_file WHERE present=1"),
            1,
            "EA-577"
        );
        assert_eq!(
            count("SELECT count(*) FROM crawl_task WHERE artist_id=1"),
            1,
            "EA-937"
        );
        fs::rename(offline, path).unwrap();
    }
    run(root, &["storage", "backup-full", "available"]);
    assert!(
        root.join("available/originals/Ink/5/old.jpg").is_file(),
        "EA-937"
    );
}

#[test]
fn settings_offers_explicit_copy_and_restore_without_acting_on_a_draft() {
    let d = library();
    let root = d.path();
    run(root, &["storage", "backup-full", "source"]);
    run(root, &["storage", "restore-full", "source", "control"]);
    assert_eq!(fs::read(root.join("control").join(PAIRS[0].1)).unwrap(), PAIRS[0].0.as_bytes());
    let last = gui(
        root,
        &[
            "viewport=1200x2200",
            "settings",
            "visible=数据管理",
            "visible=平台账号管理",
            "visible=源文件或备份目录",
            "label=源路径",
            "paste=source",
            "label=输出路径",
            "paste=unused",
            "label=隔离实例迁移",
            "visible=复制实例",
            "visible=验证并还原实例",
            "absent=确认合并",
            "back",
        ],
    );
    assert!(last.contains("artist=Studio 01 "), "EA-514-05 {last}");
    assert!(last.contains("panel=None"), "EA-518-01 {last}");
    assert!(!root.join("unused").exists(), "EA-518-02");
    assert_eq!(
        fs::read(root.join(PAIRS[0].0)).unwrap(),
        PAIRS[0].0.as_bytes(),
        "EA-519-03"
    );
}
