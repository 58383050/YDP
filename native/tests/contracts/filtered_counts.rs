use super::artists::{SEARCH, artists};
use super::*;

fn shared() -> TempDir {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Shared','alias'),(2,'SharedOld','former'),(4,'Shared','alias');",
    );
    d
}

fn filter(d: &TempDir, actions: &[&str]) {
    // A sole selection also appears in the top bar. Check the intersection
    // count in each case instead of asserting global absence of Studio 01.
    let mut steps = vec![
        "artists",
        SEARCH,
        "paste=shared",
        "visible=Artist 5|Artist 10",
        "absent=Artist 2",
    ];
    steps.extend_from_slice(actions);
    gui(d.path(), &steps);
}

pub(super) fn selected(d: &TempDir, ids: &[i64]) {
    let db = Connection::open(d.path().join("sample.db")).unwrap();
    let mut q = db
        .prepare("SELECT artist_id FROM artist_selection ORDER BY artist_id")
        .unwrap();
    let saved = q
        .query_map([], |r| r.get::<_, i64>(0))
        .unwrap()
        .collect::<rusqlite::Result<Vec<_>>>()
        .unwrap();
    assert_eq!(saved, ids);
}

#[test]
fn multiple_matching_names_count_one_checked_owner() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2);");
    filter(&d, &["visible=已选总数 2 · 当前筛选内已选 1"]);
    selected(&d, &[1, 2]);
}

#[test]
fn hidden_checked_artist_does_not_raise_the_visible_count() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(3);");
    filter(&d, &["visible=已选总数 2 · 当前筛选内已选 0"]);
    selected(&d, &[1, 3]);
}

#[test]
fn select_all_preserves_two_hidden_checks_and_counts_distinct_matches() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(3);");
    filter(
        &d,
        &[
            "visible=已选总数 2 · 当前筛选内已选 0",
            "label=全选",
            "visible=已选总数 4 · 当前筛选内已选 2",
        ],
    );
    selected(&d, &[1, 2, 3, 4]);
}

#[test]
fn shortcut_after_leaving_editor_only_adds_missing_visible_artist() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(4);");
    filter(
        &d,
        &[
            "visible=已选总数 2 · 当前筛选内已选 1",
            "label=用户名",
            "select-all",
            "visible=已选总数 3 · 当前筛选内已选 2",
        ],
    );
    selected(&d, &[1, 2, 4]);
}

#[test]
fn shortcut_inside_editor_leaves_partial_selection_untouched() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(4);");
    filter(
        &d,
        &[
            "visible=已选总数 2 · 当前筛选内已选 1",
            "select-all",
            "visible=已选总数 2 · 当前筛选内已选 1",
        ],
    );
    selected(&d, &[1, 4]);
}

#[test]
fn cancel_visible_preserves_two_hidden_people_on_restart() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3),(4);");
    filter(
        &d,
        &[
            "visible=已选总数 4 · 当前筛选内已选 2",
            "label=取消当前筛选内勾选",
            "visible=已选总数 2 · 当前筛选内已选 0",
        ],
    );
    selected(&d, &[1, 3]);
    gui(
        d.path(),
        &[
            "artists",
            "label=已选",
            "visible=Artist 2|Studio 01",
            "absent=Artist 5",
            "absent=Artist 10",
        ],
    );
}

#[test]
fn repeated_all_and_cancel_are_idempotent_with_overlapping_aliases() {
    let d = shared();
    filter(
        &d,
        &[
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=全选",
            "label=全选",
            "visible=已选总数 3 · 当前筛选内已选 2",
            "label=取消当前筛选内勾选",
            "label=取消当前筛选内勾选",
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
    );
    selected(&d, &[1]);
}

#[test]
fn reset_filter_only_removes_the_dual_count() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3);");
    filter(
        &d,
        &[
            "visible=已选总数 3 · 当前筛选内已选 1",
            "label=重置筛选",
            "visible=已选 3",
            "absent=已选总数 3 · 当前筛选内已选 1",
        ],
    );
    selected(&d, &[1, 2, 3]);
}

#[test]
fn empty_result_cancel_cannot_clear_hidden_people() {
    let d = shared();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(4);");
    gui(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=NoSuchAlias",
            "visible=暂无匹配的画师",
            "label=取消当前筛选内勾选",
            "visible=已选总数 3 · 当前筛选内已选 0",
        ],
    );
    selected(&d, &[1, 2, 4]);
}

#[test]
fn replacing_scope_by_name_does_not_select_the_alias_peer() {
    let d = shared();
    filter(
        &d,
        &[
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=Artist 5",
            "visible=已选总数 1 · 当前筛选内已选 1",
        ],
    );
    selected(&d, &[4]);
    frame(d.path(), &[], &["artist=Artist 5 "]);
}
