use super::*;

fn published(dir: &TempDir) -> (Session, Vec<u8>) {
    let png = image_bytes(image::ImageFormat::Png);
    let (url, server) = serve(vec![png.clone()]);
    let mut app = Session::open(dir);
    let task = app.send(json!(["add", "1", format!("{url}/a.png"), "angle=90"]));
    assert_eq!(task["status"], "pending", "{task}");
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["history"][0]["fileSize"], png.len(), "EA-LAT-M03-03");
    assert_eq!(board["history"][0]["present"], true, "EA-652");
    server.join().unwrap();
    (app, png)
}

const INITIAL: &str = "Studio 01/yande.re 1 Studio_01.png";

macro_rules! relocation {
    ($($name:ident, $ea:literal, $tier:literal, $raw:literal, $folder:literal, $tag:literal;)+) => {$(
        #[test]
        fn $name() {
            relocate($ea,$tier,$raw,$folder,$tag);
        }
    )+};
}

relocation! {
    preserve_page_identity, "EA-565", 2, "Merged", "Merged", "Merged";
    replace_previous_tag, "EA-566", 3, "New Alias", "New Alias", "New_Alias";
    prefer_current_name, "EA-567", 4, "NUL", "_NUL", "_NUL";
    next_save_directory, "EA-589", 5, "Next", "Next", "Next";
    sanitize_only_on_disk, "EA-592", 2, "A:B?", "A_B_", "A_B_";
    history_tracks_rename, "EA-593", 3, "Leaf", "Leaf", "Leaf";
    paired_package_roots, "EA-518-03", 4, "Aux", "_Aux", "_Aux";
    portable_pair, "EA-518-04", 5, "Ink Lab", "Ink Lab", "Ink_Lab";
    one_level_receipt, "EA-REQ-D019-2", 2, "Second", "Second", "Second";
    keep_numeric_folder, "EA-REQ-D019-3", 5, "Fifth", "Fifth", "Fifth";
    tier_moves_one_copy, "EA-LAT-M03-01", 4, "Solo", "Solo", "Solo";
    classified_rescan, "EA-LAT-M03-04", 3, "Pen", "Pen", "Pen";
}

fn relocate(ea: &str, tier: u8, raw: &str, folder: &str, tag: &str) {
    let dir = seed();
    let root = dir.path();
    let (mut app, png) = published(&dir);
    let files = |rel: &str| {
        let file = root.join("originals").join(rel);
        let pkg = root.join("packages").join(rel);
        [
            file.clone(),
            file.with_added_extension("rot"),
            pkg.with_extension("mpkg"),
            pkg.with_extension("bin"),
        ]
    };
    let old = files(INITIAL);
    fs::create_dir_all(old[2].parent().unwrap()).unwrap();
    fs::write(&old[2], b"metadata").unwrap();
    fs::write(&old[3], b"index").unwrap();
    let unknown = old[0].with_file_name("unrelated.png");
    fs::write(&unknown, b"other").unwrap();
    let moved = app.send(json!(["add", "1", format!("tier={tier}")]));
    let intermediate = INITIAL.replace('/', &format!("/{tier}/"));
    assert_eq!(moved["fileRelPath"], intermediate, "{ea}");
    assert!(old.iter().all(|p| !p.exists()), "{ea}");
    db(&dir)
        .execute("UPDATE artist_name SET name=? WHERE id=1", [raw])
        .unwrap();
    assert_eq!(app.send(json!(["sync"]))["renamed"], 1, "{ea}");
    let target = format!("{folder}/{tier}/yande.re 1 {tag}.png");
    assert!(files(&intermediate).iter().all(|p| !p.exists()), "{ea}");
    for (path, expected) in
        files(&target)
            .iter()
            .zip([png.as_slice(), b"90", b"metadata", b"index"])
    {
        assert_eq!(fs::read(path).unwrap(), expected, "{ea} {path:?}");
    }
    assert_eq!(fs::read(unknown).unwrap(), b"other", "EA-573");
    assert_eq!(
        app.send(json!(["sync"])),
        json!({"missing":0,"renamed":0}),
        "{ea}"
    );
    app.close();
    let mut reopened = Session::open(&dir);
    let history = reopened.send(json!(["history"]));
    assert_eq!(history["history"].as_array().unwrap().len(), 1, "{ea}");
    assert_eq!(history["history"][0]["fileRelPath"], target, "{ea}");
    assert_eq!(history["history"][0]["present"], true, "{ea}");
    assert_eq!(
        db(&dir)
            .query_row(
                "SELECT rel_path FROM artist_folder WHERE artist_id=1",
                [],
                |r| r.get::<_, String>(0)
            )
            .unwrap(),
        folder,
        "EA-832"
    );
    assert_eq!(
        db(&dir)
            .query_row("SELECT name FROM artist_name WHERE id=1", [], |r| r
                .get::<_, String>(0))
            .unwrap(),
        raw,
        "EA-592"
    );
    reopened.close();
}

#[test]
fn late_sidecar_collision_rolls_back_all_prior_links() {
    let dir = seed();
    let root = dir.path();
    let (mut app, png) = published(&dir);
    let before = root.join("originals").join(INITIAL);
    let after = root.join("originals").join(INITIAL.replace('/', "/2/"));
    let source = root.join("packages").join(INITIAL);
    let target = root.join("packages").join(INITIAL.replace('/', "/2/"));
    fs::create_dir_all(target.parent().unwrap()).unwrap();
    fs::write(source.with_extension("mpkg"), b"owned").unwrap();
    fs::write(source.with_extension("bin"), b"source").unwrap();
    fs::write(target.with_extension("bin"), b"occupied").unwrap();
    let result = app.send(json!(["add", "1", "tier=2"]));
    assert!(result["error"].is_string(), "EA-519-03 {result}");
    assert_eq!(
        fs::read(target.with_extension("bin")).unwrap(),
        b"occupied",
        "EA-520-02"
    );
    assert_eq!(
        fs::read(source.with_extension("mpkg")).unwrap(),
        b"owned",
        "EA-519-02"
    );
    assert_eq!(
        fs::read(source.with_extension("bin")).unwrap(),
        b"source",
        "EA-520-03"
    );
    assert!(!target.with_extension("mpkg").exists(), "EA-518-02");
    assert!(
        !after.exists() && !after.with_added_extension("rot").exists(),
        "EA-LAT-M03-01"
    );
    assert_eq!(fs::read(&before).unwrap(), png, "EA-519-04");
    assert_eq!(
        fs::read(before.with_added_extension("rot")).unwrap(),
        b"90",
        "EA-566"
    );
    assert_eq!(
        app.send(json!(["history"]))["history"][0]["fileRelPath"],
        INITIAL,
        "EA-520-04"
    );
    app.close();
}

#[test]
fn moved_original_is_missing_until_returned_and_rescanned() {
    let dir = seed();
    let (mut app, png) = published(&dir);
    let file = dir.path().join("originals").join(INITIAL);
    let outside = dir.path().join("external.png");
    fs::rename(&file, &outside).unwrap();
    let panel = |s: &mut Session| s.send(json!(["panel"]))["history"][0].clone();
    assert_eq!(panel(&mut app)["present"], true, "EA-585");
    assert_eq!(app.send(json!(["sync"]))["missing"], 1, "EA-575");
    let row = panel(&mut app);
    assert_eq!(row["present"], false, "EA-586");
    assert_eq!(row["status"], "completed", "EA-569");
    assert_eq!(row["workId"], 1, "EA-1035");
    assert_eq!(row["fileRelPath"], INITIAL, "EA-804");
    assert_eq!(
        app.send(json!(["panel"]))["running"],
        json!([]),
        "EA-503-03"
    );
    assert_eq!(
        app.send(json!(["history"]))["history"][0]["workId"],
        1,
        "EA-503-03"
    );
    assert_eq!(fs::read(&outside).unwrap(), png, "EA-569");
    fs::write(&file, []).unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 1, "EA-586");
    fs::write(&file, png).unwrap();
    assert_eq!(panel(&mut app)["present"], false, "EA-575");
    assert_eq!(app.send(json!(["sync"]))["missing"], 0, "EA-572");
    assert_eq!(panel(&mut app)["present"], true, "EA-572");
    app.close();
}

#[test]
fn damaged_download_does_not_block_or_erase_a_healthy_sibling() {
    let dir = seed();
    let good = image_bytes(image::ImageFormat::Png);
    let (base, server) = serve(vec![b"<html>not an image</html>".to_vec(), good.clone()]);
    let mut app = Session::open(&dir);
    let bad = app.send(json!(["add", "1", format!("{base}/broken.png")]));
    let failed = app.until(|b| b["badge"]["failed"] == 1);
    assert!(failed["running"][0]["error"].is_string(), "EA-797");
    assert_eq!(failed["history"], json!([]), "EA-802");
    assert!(
        !dir.path().join("originals").join(INITIAL).exists(),
        "EA-802"
    );
    app.send(json!(["add", "2", format!("{base}/good.png")]));
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["history"][0]["workId"], 2, "EA-797");
    assert_eq!(board["running"][0]["id"], bad["id"], "EA-797");
    let path = dir
        .path()
        .join("originals")
        .join(board["history"][0]["fileRelPath"].as_str().unwrap());
    assert_eq!(
        app.send(json!(["cancel", bad["id"].to_string()]))["status"],
        "aborted",
        "EA-LAT-M03-02"
    );
    assert_eq!(fs::read(path).unwrap(), good, "EA-797");
    assert_empty_stage(&dir);
    app.close();
    server.join().unwrap();
}

#[test]
fn foreign_folder_reservation_blocks_case_alias_before_queueing() {
    let dir = seed();
    db(&dir)
        .execute_batch(
            "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_folder(artist_id,rel_path) VALUES(2,'studio 01');",
        )
        .unwrap();
    let mut app = Session::open(&dir);
    let response = app.send(json!(["add", "1"]));
    assert!(
        response["error"]
            .as_str()
            .unwrap()
            .contains("another artist"),
        "EA-LAT-ADJ-01"
    );
    assert_eq!(
        app.send(json!(["panel"]))["running"],
        json!([]),
        "EA-LAT-ADJ-01"
    );
    assert!(
        !dir.path().join("originals/Studio 01").exists(),
        "EA-LAT-ADJ-01"
    );
    app.close();
}

#[test]
fn retry_rejects_wrong_version_and_keeps_the_requested_file() {
    let dir = seed();
    let first = image_bytes(image::ImageFormat::Png);
    let mut replacement = Cursor::new(Vec::new());
    image::RgbImage::new(9, 7)
        .write_to(&mut replacement, image::ImageFormat::Png)
        .unwrap();
    let second = replacement.into_inner();
    let (url, server) = serve(vec![first.clone(), second.clone()]);
    let mut app = Session::open(&dir);
    app.send(json!(["add", "1", format!("{url}/a.png")]));
    app.until(|b| b["badge"]["completed"] == 1);
    let file = dir.path().join("originals").join(INITIAL);
    assert_eq!(fs::read(&file).unwrap(), first, "EA-LAT-ADJ-06");
    let reply = app.send(json!(["retry", "1"]));
    assert_eq!(reply["status"], "pending", "EA-588");
    let end = app.until(|b| b["badge"]["failed"] == 1);
    assert_eq!(end["running"][0]["fileRelPath"], INITIAL, "EA-907");
    assert_eq!(
        end["running"][0]["error"], "version content mismatch",
        "EA-LAT-ADJ-06"
    );
    assert_eq!(end["badge"]["completed"], 1, "EA-LAT-M03-05");
    assert_eq!(fs::read(&file).unwrap(), first, "EA-LAT-M03-05");
    assert_eq!(
        app.send(json!(["cancel", reply["id"].to_string()]))["status"],
        "aborted",
        "EA-LAT-M03-02"
    );
    assert_eq!(
        fs::read_dir(file.parent().unwrap()).unwrap().count(),
        1,
        "EA-LAT-M03-01"
    );
    assert_empty_stage(&dir);
    app.close();
    server.join().unwrap();
}

// F180:34,143,185. Reopening and reconciling a library with incomplete credit
// must not detach accounts or move the paired package based on names alone.
#[test]
fn incomplete_credit_preserves_the_multi_account_owner_and_tier_three_package() {
    let dir = seed();
    let (mut app, png) = published(&dir);
    let moved = app.send(json!(["add","1","tier=3"]));
    let rel = moved["fileRelPath"].as_str().unwrap();
    assert_eq!(rel, INITIAL.replace('/', "/3/"));
    app.close();
    let package = dir.path().join("packages").join(rel).with_extension("mpkg");
    fs::create_dir_all(package.parent().unwrap()).unwrap();
    fs::write(&package, b"catalog package").unwrap();
    let con = db(&dir);
    con.execute_batch(r#"INSERT INTO account(artist_id,platform,account_uid,display_name,
        binding_origin,binding_evidence) VALUES
        (1,'Y','27459','Studio 01','manual','[]'),
        (1,'Y','43532','Guest','auto','[{"kind":"catalog_tag","tag":"Guest"}]'),
        (1,'Y','33499','Other','manual','[]'),
        (1,'TWITTER','shared','Studio 01','auto','[{"kind":"cross_link","url":"https://x.com/shared"}]'),
        (1,'P','12345','Studio 01','manual','[]')"#).unwrap();
    let accounts = || {
        let mut q = con.prepare("SELECT artist_id,platform,account_uid,binding_origin,
            binding_evidence,status FROM account ORDER BY platform,account_uid").unwrap();
        q.query_map([], |r| Ok((r.get::<_,i64>(0)?, r.get::<_,String>(1)?,
            r.get::<_,String>(2)?, r.get::<_,String>(3)?, r.get::<_,String>(4)?,
            r.get::<_,String>(5)?))).unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap()
    };
    let expected = accounts();
    for _ in 0..2 {
        let mut reopened = Session::open(&dir);
        assert_eq!(reopened.send(json!(["sync"])), json!({"missing":0,"renamed":0}));
        assert_eq!(reopened.send(json!(["history"]))["history"][0]["fileRelPath"], rel);
        reopened.close();
        assert_eq!(fs::read(dir.path().join("originals").join(rel)).unwrap(), png);
        assert_eq!(accounts(), expected);
        let mut todo = vec![dir.path().join("packages")];
        let mut files = vec![];
        while let Some(folder) = todo.pop() {
            for entry in fs::read_dir(folder).unwrap() {
                let path = entry.unwrap().path();
                if path.is_dir() { todo.push(path); } else { files.push(path); }
            }
        }
        assert_eq!(files, [package.clone()]);
        assert_eq!(fs::read(&package).unwrap(), b"catalog package");
        assert!(!dir.path().join("originals/Guest").exists());
        let count = |query| con.query_row(query, [], |r| r.get::<_,i64>(0)).unwrap();
        assert_eq!(count("SELECT count(*) FROM artist"), 1);
        assert_eq!(count("SELECT count(*) FROM account WHERE artist_id=1 AND status='active'"), 5);
        assert_eq!(count("SELECT count(*) FROM binding_candidate WHERE status='pending'"), 0);
    }
}

// F331:68. The old receipt still contains a digest but the actual file is gone.
#[test]
fn a_missing_historical_original_cannot_supply_a_version_digest_on_rescan() {
    let dir = seed();
    let con = db(&dir);
    con.execute_batch("INSERT INTO work_version(work_id,source,source_pid,created_at)
        VALUES(1,'Y','1',1)").unwrap();
    let (app, _) = published(&dir);
    app.close();
    let has_key = || con.query_row("SELECT content_key IS NOT NULL FROM work_version
        WHERE work_id=1", [], |r| r.get::<_,bool>(0)).unwrap();
    assert!(has_key());
    let receipt = || con.query_row("SELECT content_key FROM download_task
        WHERE work_id=1 AND status='completed'", [], |r| r.get::<_,String>(0)).unwrap();
    let digest = receipt();
    assert_eq!(digest.len(), 32);
    assert!(digest.bytes().all(|b| b.is_ascii_hexdigit()));
    assert_eq!(con.query_row("SELECT content_key FROM work_version WHERE work_id=1",
        [], |r| r.get::<_,String>(0)).unwrap(), digest);
    con.execute_batch("UPDATE work_version SET content_key=NULL WHERE work_id=1").unwrap();
    let mut present = Session::open(&dir);
    assert_eq!(present.send(json!(["sync"]))["missing"], 0);
    assert_eq!(present.send(json!(["history"]))["history"][0]["present"], true);
    present.close();
    assert!(!has_key());
    assert_eq!(receipt(), digest);
    fs::rename(dir.path().join("originals").join(INITIAL), dir.path().join("outside.png")).unwrap();
    let mut reopened = Session::open(&dir);
    assert_eq!(reopened.send(json!(["sync"]))["missing"], 1);
    assert_eq!(reopened.send(json!(["history"]))["history"][0]["present"], false);
    reopened.close();
    assert!(!has_key());
    assert_eq!(receipt(), digest);
}
