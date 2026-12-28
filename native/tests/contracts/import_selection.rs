//! tests/integration/settings/import-select-only-new-artist.test.mjs
//! tests/integration/identity/549-deny-selection-preserved.test.mjs
use super::artists::{SEARCH, artists};
use super::*;

fn roster(pref: Option<bool>) -> TempDir {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(3);
        INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
        VALUES(17,1,'P','812','Orchid','[]'),(18,1,'P','813','Violet','[]');");
    if let Some(value) = pref {
        inject(d.path(), &format!("INSERT INTO ui_pref(key,value)
            VALUES('import_select_only_new_artist','{value}')"));
    }
    d
}

fn intersection(d: &TempDir, query: &str, total: usize, selected: usize) {
    let count = format!("visible=已选总数 {total} · 当前筛选内已选 {selected}");
    gui(d.path(), &["artists", SEARCH, &format!("paste={query}"), &count]);
}

fn original(d: &TempDir) {
    for query in ["Studio 01", "P/73012"] {
        intersection(d, query, 2, 1);
    }
    intersection(d, "Artist 10", 2, 0);
}

#[test]
fn a_split_uses_the_preference_at_commit_time_and_never_accumulates_selections() {
    for pref in [None, Some(false), Some(true)] {
        let d = roster(pref);
        let root = d.path();
        let split = |id| json(root, &["review", "binding", id, "split"]);
        let first = split("17");
        assert!(first["artistId"].as_i64().unwrap() > 4);
        if pref == Some(true) {
            intersection(&d, "P/812", 1, 1);
            intersection(&d, "Studio 01", 1, 0);
        } else {
            original(&d);
            intersection(&d, "P/812", 2, 0);
        }
        let next = pref != Some(true);
        inject(root, &format!("INSERT OR REPLACE INTO ui_pref(key,value)
            VALUES('import_select_only_new_artist','{next}')"));
        let second = split("18");
        let a = first["artistId"].as_i64().unwrap();
        let b = second["artistId"].as_i64().unwrap();
        assert!(b > 4 && a != b);
        let check = || {
            let db = Connection::open(root.join("sample.db")).unwrap();
            for (uid, owner) in [("812", a), ("813", b)] {
                let mut query = db.prepare("SELECT artist_id FROM account WHERE platform='P'
                    AND account_uid=?").unwrap();
                assert_eq!(query.query_one([uid], |r| r.get::<_,i64>(0)).unwrap(), owner);
            }
            let mut selected = db.prepare("SELECT artist_id FROM artist_selection").unwrap();
            assert_eq!(selected.query_one([], |r| r.get::<_,i64>(0)).unwrap(), if next { b } else { a });
        };
        check();
        assert!(!command(root, &["review","binding","17","split"]).status.success());
        check();
        intersection(&d, "P/812", 1, usize::from(!next));
        intersection(&d, "P/813", 1, usize::from(next));
    }
}

#[test]
fn rejecting_or_linking_a_candidate_never_triggers_exclusive_creation() {
    for pref in [None, Some(false), Some(true)] {
        let d = roster(pref);
        let root = d.path();
        let rejected = json(root, &["review","binding","17","reject"]);
        assert_eq!(rejected["status"], "denied");
        original(&d);
        let linked = json(root, &["review","binding","18","confirm"]);
        assert_eq!(linked["artistId"], 1);
        original(&d);
        intersection(&d, "P/813", 2, 1);
    }
}

// B41-14 / 551. Exercise the review handoff with real catalog-tag evidence.
#[test]
fn catalog_split_carries_only_the_chosen_credit_into_the_new_fetch_scope() {
    for (site, uid, name) in [("Y","43532","loran"),("D","33499","laoan")] {
        let d = seeded(&format!(r#"INSERT INTO account(artist_id,platform,account_uid,binding_origin)
            VALUES(1,'Y','27459','manual'),(1,'TWITTER','niliuchahui','auto');
            INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
            VALUES(17,1,'{site}','{uid}','{name}','[{{"kind":"catalog_tag","tag":"{name}"}}]'),
                  (18,1,'Y','70000','other','[]')"#));
        let root = d.path();
        let split = json(root, &["review","binding","17","split"]);
        let owner = split["artistId"].as_i64().unwrap();
        assert_ne!(owner, 1);
        run(root, &["storage","backup","observed.db"]);
        let db = Connection::open(root.join("observed.db")).unwrap();
        let (platform, account, evidence): (String,String,String) = db.query_row(
            "SELECT platform,account_uid,binding_evidence FROM account
             JOIN artist_fetch_scope USING(artist_id) WHERE artist_id=?",
            [owner], |r| Ok((r.get(0)?,r.get(1)?,r.get(2)?))).unwrap();
        assert_eq!((platform.as_str(), account.as_str()), (site,uid));
        assert_eq!(serde_json::from_str::<Value>(&evidence).unwrap(),
            serde_json::json!([{"kind":"catalog_tag","tag":name}]));
        let count = |sql| db.query_row(sql, [], |r| r.get::<_,i64>(0)).unwrap();
        assert_eq!(count("SELECT count(*) FROM account"), 3);
        assert_eq!(count("SELECT count(*) FROM account WHERE artist_id=1 AND
            ((platform='Y' AND account_uid='27459' AND binding_origin='manual')
            OR (platform='TWITTER' AND account_uid='niliuchahui' AND binding_origin='auto'))"),2);
        assert_eq!(count("SELECT count(*) FROM binding_candidate
            WHERE id=18 AND artist_id=1 AND status='pending'"),1);
    }
}
