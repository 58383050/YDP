use super::*;
use super::editor::edit as apply;
use crate::contracts::clipboard::{COPY, SAVE, SELECT, edit};
use crate::contracts::placement::order;

const TOGGLE: &str = "label=按来源版本筛选分辨率";

fn preferences(db: &Connection) -> [String; 2] {
    ["waterfall_blacklist","waterfall_resolution_filter"].map(|key| {
        db.query_row("SELECT value FROM ui_pref WHERE key=?", [key], |r| r.get(0)).unwrap()
    })
}

fn tagged() -> TempDir {
    let d = filtered(cmp("width", "gte", 1700));
    inject(
        d.path(),
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 7;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES
        (3,'["rain"]','Y',1),(4,'["rain"]','Y',1),
        (5,'["fog"]','Y',1),(7,'["fog"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["rain"]');"#,
    );
    d
}

#[test]
fn one_save_replaces_the_list_and_axis_without_reusing_either_old_value() {
    let d = tagged();
    order(&d, &[7]);
    apply(&d, &[SELECT, "paste=fog", "label=高"], &[4]);
    apply(&d, &[COPY, "copied=fog", "label=宽"], &[3]);
}

#[test]
fn cancelling_both_drafts_restores_the_saved_list_and_comparison() {
    let d = tagged();
    edit(
        &d,
        &[SELECT, "paste=fog", "label=高", COPY, "copied=fog", "back"],
        &["panel=None", "count=1 first=7 "],
    );
    apply(&d, &[COPY, "copied=rain"], &[7]);
}

#[test]
fn disabling_size_leaves_the_new_exclusion_live_and_restores_the_edited_axis() {
    let d = tagged();
    apply(&d, &["label=高", TOGGLE, SELECT, "paste=fog"], &[3, 4, 6]);
    apply(&d, &[COPY, "copied=fog", TOGGLE], &[4]);
}

#[test]
fn clearing_only_the_list_does_not_reenable_a_disabled_size_filter() {
    let d = tagged();
    apply(&d, &[TOGGLE], &[5, 6, 7]);
    apply(&d, &[SELECT, "paste=  "], &[3, 4, 5, 6, 7]);
    apply(&d, &[TOGGLE], &[3, 7]);
}

#[test]
fn negation_complements_only_the_size_result_inside_the_unblocked_set() {
    let d = tagged();
    apply(&d, &["label=反选"], &[5, 6]);
    apply(&d, &["visible=排除以下条件", SELECT, "paste=fog"], &[4, 6]);
    apply(&d, &["label=反选"], &[3]);
}

#[test]
fn an_empty_intersection_keeps_both_preferences_editable_after_restart() {
    let d = tagged();
    edit(
        &d,
        &[SELECT, "paste=rain\nfog", SAVE],
        &["panel=None", "page=0/0 count=0 first=0 "],
    );
    frame(d.path(), &[], &["page=0/0 count=0 first=0 "]);
    apply(&d, &[COPY, "copied=rain\nfog", "label=≤"], &[6]);
    apply(&d, &[SELECT, "paste=rain"], &[5, 6, 7]);
}

#[test]
fn disabled_comparison_survives_replacing_the_list_and_reopening_settings() {
    let d = tagged();
    apply(&d, &["label=启用条件"], &[5, 6, 7]);
    apply(&d, &[SELECT, "paste=fog"], &[3, 4, 6]);
    apply(&d, &["label=启用条件"], &[3]);
}

#[test]
fn discarding_a_toggle_does_not_reveal_hidden_versions_or_erase_a_saved_negation() {
    let d = tagged();
    apply(&d, &["label=反选"], &[5, 6]);
    let db = Connection::open(d.path().join("sample.db")).unwrap();
    let saved = preferences(&db);
    let (summary, cards) = crate::contracts::layout::geometry(
        d.path(),
        &[
            "viewport=1200x2200", "next", "settings", "label=标签与分辨率筛选",
            TOGGLE, "absent=排除以下条件", SELECT, "paste=  ", "back",
        ],
    );
    assert!(summary.contains("panel=None") && summary.contains("count=2 first=5 "), "{summary}");
    assert_eq!(cards.iter().map(|card| card.id).collect::<Vec<_>>(), [5, 6]);
    assert_eq!(preferences(&db), saved);
    apply(&d, &["visible=排除以下条件", COPY, "copied=rain"], &[5, 6]);
}

// 84 rollback and 04-01 save failure. The trigger refuses only a real
// attempted replacement. A fresh view must still see both old settings.
#[test]
fn rejected_filter_write_never_publishes_half_a_settings_change() {
    for key in ["waterfall_blacklist","waterfall_resolution_filter"] {
        let d = tagged();
        let db = Connection::open(d.path().join("sample.db")).unwrap();
        let read = || preferences(&db);
        let before = read();
        inject(d.path(), &format!("CREATE TRIGGER refuse_pref BEFORE UPDATE ON ui_pref
            WHEN NEW.key='{key}' BEGIN SELECT RAISE(ABORT,'save refused'); END;"));
        edit(&d, &[SELECT,"paste=fog","label=高",SAVE], &["panel=None","count=1 first=7 ","操作失败","save refused"]);
        assert_eq!(read(), before);
        order(&d, &[7]);
        inject(d.path(), "DROP TRIGGER refuse_pref");
        apply(&d, &[COPY,"copied=rain",SELECT,"paste=fog","label=高"], &[4]);
        let after = read();
        assert_ne!(after[0], before[0]);
        assert_ne!(after[1], before[1]);
        apply(&d, &[COPY,"copied=fog","label=宽"], &[3]);
    }
}

#[test]
fn closed_drawer_receives_the_new_list_and_axis_without_an_explicit_refresh() {
    let d = tagged();
    let log = run(d.path(), &["headless","viewport=1200x2200","settings",
        "label=标签与分辨率筛选",SELECT,"paste=fog","label=高",
        "first-frame=label=应用筛选并返回首页","idle","open","visible=Y 4"]);
    let first = log.lines().find(|line| line.starts_with("first ")).unwrap();
    assert!(first.contains("panel=None"), "{log}");
    let last = log.lines().filter(|line| line.starts_with("peak=")).next_back().unwrap();
    assert!(last.contains("count=1 first=4 ") && last.contains("detail=4 "), "{log}");
    order(&d, &[4]);
    apply(&d, &[COPY,"copied=fog","label=宽"], &[3]);
}

#[test]
fn cancelling_a_stale_two_field_draft_keeps_both_external_values() {
    let d = tagged();
    let log = crate::contracts::seeking::checkpoint(&d,
        &["viewport=1200x2200","settings","label=标签与分辨率筛选",
            SELECT,"paste=snow","label=反选"],
        r#"BEGIN;
        UPDATE ui_pref SET value='["fog"]' WHERE key='waterfall_blacklist';
        UPDATE ui_pref SET value='{"enabled":true,"root":{"kind":"cmp","axis":"height","op":"gte","value":1700}}'
            WHERE key='waterfall_resolution_filter';
        COMMIT;"#,
        Some(&["open","visible=Y 4"]), &[COPY,"copied=snow","visible=排除以下条件","back"]);
    let (other, local) = log.split_once("checkpoint").unwrap();
    assert!(other.contains("detail=4 "), "{log}");
    assert!(local.contains("panel=None"), "{log}");
    order(&d, &[4]);
    apply(&d, &[COPY,"copied=fog","absent=排除以下条件","label=宽"], &[3]);
}

// B41-10 / 84H:74,195. Full snapshots across a committed settings change.
// Both views must see a complete pair, including the exact comparison.
#[test]
fn snapshots_before_and_after_filter_commit_restore_distinct_complete_views() {
    let d = tagged();
    run(d.path(), &["storage","backup","before.db"]);
    apply(&d, &[SELECT,"paste=fog","label=高"], &[4]);
    run(d.path(), &["storage","backup","after.db"]);
    for (file, word, axis, id) in [
        ("before.db","rain","width",7), ("after.db","fog","height",4),
    ] {
        let dst = tempfile::tempdir().unwrap();
        let source = d.path().join(file);
        run(dst.path(), &["storage","restore",source.to_str().unwrap(),"sample.db"]);
        order(&dst, &[id]);
        edit(&dst, &[COPY,&format!("copied={word}"),"back"], &["panel=None"]);
        run(dst.path(), &["storage","backup","observed.db"]);
        let db = Connection::open(dst.path().join("observed.db")).unwrap();
        let raw: String = db.query_row("SELECT value FROM ui_pref
            WHERE key='waterfall_resolution_filter'", [], |r| r.get(0)).unwrap();
        let saved: Value = serde_json::from_str(&raw).unwrap();
        assert_eq!(saved["enabled"], true);
        assert_eq!(saved["root"]["axis"], axis);
        assert_eq!(saved["root"]["op"], "gte");
        assert_eq!(saved["root"]["value"], 1700);
    }
}

// B41-11 / F024:80, 84U:203. Capture even redundant same-value writes.
#[test]
fn closing_an_unchanged_editor_after_external_commit_emits_no_preference_write() {
    let d = tagged();
    let mut expected = preferences(&Connection::open(d.path().join("sample.db")).unwrap());
    expected[0] = r#"["fog"]"#.into();
    let log = crate::contracts::seeking::checkpoint(&d,
        &["viewport=1200x2200","settings","label=标签与分辨率筛选",COPY,"copied=rain"],
        r#"BEGIN;
        UPDATE ui_pref SET value='["fog"]' WHERE key='waterfall_blacklist';
        CREATE TABLE pref_writes(k TEXT);
        CREATE TRIGGER removed BEFORE DELETE ON ui_pref
            BEGIN INSERT INTO pref_writes VALUES(OLD.key); END;
        CREATE TRIGGER watched BEFORE INSERT ON ui_pref
            BEGIN INSERT INTO pref_writes VALUES(NEW.key); END;
        CREATE TRIGGER changed BEFORE UPDATE ON ui_pref
            BEGIN INSERT INTO pref_writes VALUES(NEW.key); END;
        COMMIT;"#,
        Some(&["open","visible=Y 3"]), &["back"]);
    assert!(log.contains("detail=3 "), "{log}");
    order(&d, &[3]);
    run(d.path(), &["storage","backup","observed.db"]);
    let db = Connection::open(d.path().join("observed.db")).unwrap();
    let writes: i64 = db.query_row("SELECT count(*) FROM pref_writes
        WHERE k IN ('waterfall_blacklist','waterfall_resolution_filter')", [], |r| r.get(0)).unwrap();
    assert_eq!(writes, 0);
    assert_eq!(preferences(&db), expected);
    db.execute_batch("DELETE FROM ui_pref WHERE key='waterfall_blacklist';
        UPDATE ui_pref SET value='{}' WHERE key='waterfall_resolution_filter';
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','[]')").unwrap();
    for (key, count) in [("waterfall_blacklist",2), ("waterfall_resolution_filter",1)] {
        assert_eq!(db.query_row("SELECT count(*) FROM pref_writes WHERE k=?", [key],
            |r| r.get::<_,i64>(0)).unwrap(), count);
    }
}
