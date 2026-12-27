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
        assert_ne!(first["artistId"], second["artistId"]);
        assert!(!command(root, &["review","binding","17","split"]).status.success());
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
