use super::*;

pub(super) fn verify_split(root: &Path, site: &str, name: &str) {
    let args = ["review", "binding", "17", "split"];
    let result = json(root, &args);
    let owner = result["artistId"].as_i64().unwrap();
    let account = result["accountId"].as_i64().unwrap();
    assert!(owner > 1 && account > 0);
    assert!(!command(root, &args).status.success());
    run(root, &["storage", "backup", "split.db"]);
    let db = Connection::open(root.join("split.db")).unwrap();
    let mut accounts = db.prepare("SELECT id,artist_id,platform FROM account
        WHERE account_uid='812'").unwrap();
    let rows = accounts.query_map([], |r| Ok((r.get::<_,i64>(0)?, r.get::<_,i64>(1)?,
        r.get::<_,String>(2)?))).unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
    assert_eq!(rows, [(account, owner, site.to_owned())]);
    let names: String = db.query_row("SELECT group_concat(name) FROM artist_name
        WHERE artist_id=? AND kind='current'", [owner], |r| r.get(0)).unwrap();
    assert_eq!(names, name);
    let consumed: bool = db.query_row("SELECT status='denied' FROM binding_candidate
        WHERE id=17 AND artist_id=1 AND platform=? AND account_uid='812'",
        [site], |r| r.get(0)).unwrap();
    assert!(consumed);
}

pub(super) fn verify_pixiv(db: &Connection, owner: i64, competing: bool) {
    let mut bound = db.prepare("SELECT artist_id,account_uid FROM account
        WHERE platform='P' AND account_uid IN ('9368614','75736365')").unwrap();
    let rows = bound.query_map([], |r| Ok((r.get::<_,i64>(0)?, r.get::<_,String>(1)?)))
        .unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
    if competing {
        assert!(rows.is_empty());
    } else {
        assert_eq!(rows, [(owner, "9368614".to_owned())]);
    }
}
