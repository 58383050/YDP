use rusqlite::Connection;
use std::{
    path::Path,
    process::{Command, Output},
};

fn call(dir: &Path, args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .args(args)
        .current_dir(dir)
        .output()
        .unwrap()
}
fn run(dir: &Path, args: &[&str]) -> String {
    let output = call(dir, args);
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8(output.stdout).unwrap()
}
fn fixture() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    run(dir.path(), &["seed", migrations.to_str().unwrap()]);
    dir
}

#[test]
fn selection_survives_restart_and_excludes_unpublished_works() {
    let dir = fixture();
    let root = dir.path();
    run(root, &["headless", "toggle"]);
    assert!(run(root, &["headless"]).contains("page=0/0 count=0"));
    run(root, &["headless", "toggle"]);
    let log = run(root, &[
        "headless", "geometry", "next", "geometry", "next", "geometry", "next", "geometry",
    ]);
    assert!(log.contains("page=1/4 count=40 "));
    let visible: Vec<u32> = log.lines()
        .filter_map(|line| line.strip_prefix("card="))
        .map(|card| card.split_whitespace().next().unwrap().parse().unwrap())
        .collect();
    assert_eq!(visible, (1..=160).collect::<Vec<u32>>());
}

#[test]
fn source_projection_filters_inactive_and_disproved_names_and_keeps_fixed_subsequence() {
    let dir = fixture();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("
        UPDATE artist SET source_names='{\"D\":3,\"d\":2,\"y\":1,\"p\":3}' WHERE id=1;
        DELETE FROM artist_name;
        INSERT INTO artist_name(id,artist_id,name,source,is_falsified) VALUES
            (1,1,'stale','Y',1),(2,1,'Dan','D',0),(3,1,'Pix','P',0);
        DELETE FROM source_priority;
        INSERT INTO source_adapter(source,state) VALUES('S','active'),('G','disabled');
        INSERT INTO source_priority(dimension,source,position) VALUES
         ('image','D',0),('image','G',1),('image','P',2),('image','S',3),('image','Y',4),
         ('name','P',0),('name','D',1),('name','Y',2);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'D','d',1),(1,'P','p',1),(1,'S','s',1);
        UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1 AND source='Y';
    ").unwrap();
    let projection = run(root, &["headless", "open"]);
    assert!(projection.contains("artist=Dan"), "{projection}");
    assert!(projection.contains("image=P tags=S"), "{projection}");
    db.execute(
        "UPDATE source_adapter SET state='disabled' WHERE source='S'",
        [],
    )
    .unwrap();
    assert!(run(root, &["headless", "open"]).contains("image=P tags=D"));
}

#[test]
fn headless_compositor_draws_decoded_jpeg_and_rejects_bad_bytes() {
    let dir = fixture();
    let root = dir.path();
    let cover = root.join("covers/1.webp");
    image::RgbImage::from_pixel(192, 176, image::Rgb([204, 46, 89]))
        .save_with_format(&cover, image::ImageFormat::Jpeg)
        .unwrap();
    run(root, &["headless", "open"]);
    let shot = run(root, &["render", "open"]);
    assert!(shot.contains("detail=1"));
    let img = image::open(root.join("view.png")).unwrap().into_rgb8();
    let p = img.get_pixel(600, 400);
    assert!(p[0].abs_diff(204) <= 3 && p[1].abs_diff(46) <= 3 && p[2].abs_diff(89) <= 3);
    std::fs::write(cover, b"invalid").unwrap();
    assert!(!call(root, &["render", "open"]).status.success());
}

#[test]
fn hidden_tags_and_version_filters_change_projection_without_deleting_work() {
    let dir = fixture();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(r#"
      INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'D','d1',1);
      INSERT INTO work_meta(work_id,tags_json,updated_at) VALUES(1,'["Springtime"]',1),(2,'{"tags":["SPRING"]}',1);
      INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
      VALUES (1,'Y','1','800x600',1),(1,'D','d1','1600x900',1),(2,'Y','2','1800x600',1),(3,'Y','3',NULL,1),
             (4,'Y','4','1920x1080',1),(5,'Y','5','700x1000',1);
      INSERT INTO ui_pref(key,value) VALUES ('waterfall_blacklist','["spring"]'),
        ('waterfall_resolution_filter','{"enabled":true,"root":{"enabled":true,"kind":"group","op":"and","children":[
            {"kind":"cmp","axis":"width","op":"gte","value":1200},
            {"kind":"cmp","axis":"height","op":"lte","value":900},
            {"kind":"cmp","axis":"width","op":"eq","value":1,"enabled":false}]}}');
    "#).unwrap();
    let text = run(root, &["headless", "open"]);
    assert!(text.contains("page=1/1 count=2 first=1"), "{text}");
    assert!(text.contains("image=D tags=Y"), "{text}");
    db.execute("UPDATE ui_pref SET value=json_set(value,'$.enabled',json('false')) WHERE key='waterfall_resolution_filter'",[]).unwrap();
    let text = run(root, &["headless", "open"]);
    assert!(text.contains("page=1/4 count=40 first=1"), "{text}");
    assert!(text.contains("image=Y tags=Y"), "{text}");
    assert!(run(root, &["headless", "next"]).contains("first=42"));
    db.execute("DELETE FROM ui_pref WHERE key='waterfall_blacklist'", [])
        .unwrap();
    assert!(run(root, &["headless"]).contains("page=1/4 count=40"));
    assert!(run(root, &["headless", "next"]).contains("first=41"));
}
