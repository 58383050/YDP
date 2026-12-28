use super::*;

pub(super) fn check(root: &Path, owner: i64, origin: &str, error: &[u8]) {
    assert!(String::from_utf8_lossy(error).contains("账号已关联或同站身份冲突"));
    let db = Connection::open(root.join("sample.db")).unwrap();
    let mut pending = db.prepare("SELECT artist_id,platform,account_uid,id FROM binding_candidate
        WHERE status='pending'").unwrap();
    let item: (i64,String,String,i64) = pending.query_one([], |r|
        Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?))).unwrap();
    assert_eq!(item, (owner,"P".into(),"812".into(),17));
    let mut account = db.prepare("SELECT artist_id,binding_origin FROM account
        WHERE platform='P' AND account_uid='812'").unwrap();
    let found: (i64,String) = account.query_one([], |r| Ok((r.get(0)?,r.get(1)?))).unwrap();
    assert_eq!(found, (1,origin.to_owned()));
}

pub(super) fn roster(root: &Path, size: i64) {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let count: i64 = db.query_row("SELECT count(*) FROM artist", [], |r| r.get(0)).unwrap();
    assert_eq!(count, size);
    let mut q = db.prepare("SELECT artist_id FROM artist_selection").unwrap();
    assert_eq!(q.query_one([], |r| r.get::<_,i64>(0)).unwrap(), 1);
}

pub(super) fn reject_split(root: &Path) -> Vec<u8> {
    run(root, &["storage", "export", "before.db"]);
    let result = command(root, &["review", "binding", "17", "split"]);
    assert!(!result.status.success());
    assert_eq!(diff(root), json!({}));
    assert_eq!(
        json(root, &["review", "feed"])["cards"][0]["items"][0]["uid"],
        "812"
    );
    result.stderr
}
