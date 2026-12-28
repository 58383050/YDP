use super::artists::{SEARCH, artists, dated_artists};
use super::filtered_counts::selected;
use super::*;

const TWO: &str = "click=20,@Artist 2";
const FIVE: &str = "click=20,@Artist 5";
const TEN: &str = "click=20,@Artist 10";
const TO_TWO: &str = "shift-click=20,@Artist 2";
const TO_FIVE: &str = "shift-click=20,@Artist 5";
const TO_TEN: &str = "shift-click=20,@Artist 10";
const DATE: &str = "label=文件夹修改日期";

fn check(d: &TempDir, actions: &[&str], ids: &[i64]) {
    let mut steps = vec!["artists"];
    steps.extend_from_slice(actions);
    gui(d.path(), &steps);
    selected(d, ids);
}

#[test]
fn first_shift_without_anchor_adds_only_the_target() {
    check(&artists(), &[TO_FIVE, "visible=已选 2"], &[1, 4]);
}

#[test]
fn forward_range_includes_both_endpoints_and_the_natural_middle() {
    check(&artists(), &[TWO, TO_TEN, "visible=已选 4"], &[1, 2, 3, 4]);
}

#[test]
fn reverse_range_stops_before_the_lower_neighbour() {
    check(&artists(), &[TEN, TO_FIVE, "visible=已选 3"], &[1, 2, 4]);
}

#[test]
fn shift_on_the_anchor_keeps_its_check() {
    check(&artists(), &[FIVE, TO_FIVE, "visible=已选 2"], &[1, 4]);
}

#[test]
fn a_checked_endpoint_still_fills_the_unchecked_gap() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2);");
    check(&d, &[TWO, TO_TEN, "visible=已选 4"], &[1, 2, 3, 4]);
}

#[test]
fn removing_a_check_moves_the_anchor_before_the_next_range() {
    check(&artists(), &[TWO, FIVE, TWO, TO_FIVE], &[1, 3, 4]);
}

#[test]
fn date_order_places_two_between_ten_and_five() {
    check(&dated_artists(), &[DATE, TEN, TO_FIVE], &[1, 2, 3, 4]);
}

#[test]
fn resort_preserves_anchor_identity_and_uses_the_new_interval() {
    check(&dated_artists(), &[TEN, DATE, TO_TWO], &[1, 2, 3]);
}

#[test]
fn returning_to_name_order_recomputes_the_middle_row() {
    check(
        &dated_artists(),
        &[DATE, TWO, "label=用户名", TO_TEN],
        &[1, 2, 3, 4],
    );
}

#[test]
fn hidden_anchor_does_not_expand_to_an_unrelated_visible_neighbour() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Pair','alias'),(4,'Pair','alias');",
    );
    check(
        &d,
        &[
            TWO,
            SEARCH,
            "paste=Pair",
            TO_TEN,
            "visible=已选总数 3 · 当前筛选内已选 1",
        ],
        &[1, 2, 3],
    );
}

#[test]
fn a_filtered_range_skips_the_hidden_middle_owner() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Pair','alias'),(3,'Pair','alias');",
    );
    check(
        &d,
        &[
            TWO,
            SEARCH,
            "paste=Pair",
            TO_TEN,
            "visible=已选总数 3 · 当前筛选内已选 2",
        ],
        &[1, 2, 3],
    );
}

pub(super) fn long_list() -> TempDir {
    let d = artists();
    inject(
        d.path(),
        "WITH RECURSIVE n(i) AS (SELECT 5 UNION ALL SELECT i+1 FROM n WHERE i<84)
        INSERT INTO artist(id,status) SELECT i,'confirmed' FROM n;
        INSERT INTO artist_name(artist_id,name,kind)
        SELECT id,printf('Batch %03d',id),'current' FROM artist WHERE id>=5;",
    );
    d
}

#[test]
fn shortcut_includes_matching_rows_beyond_the_viewport() {
    let ids = std::iter::once(1).chain(5..=84).collect::<Vec<_>>();
    check(
        &long_list(),
        &[
            SEARCH,
            "paste=Batch",
            "visible=Batch 005",
            "absent=Batch 084",
            "label=用户名",
            "select-all",
            "visible=已选总数 81 · 当前筛选内已选 80",
        ],
        &ids,
    );
}

#[test]
fn cancel_visible_scope_also_clears_offscreen_matches() {
    let d = long_list();
    inject(
        d.path(),
        "INSERT INTO artist_selection VALUES(3),(5),(44),(84);",
    );
    check(
        &d,
        &[
            SEARCH,
            "paste=Batch",
            "visible=已选总数 5 · 当前筛选内已选 3",
            "label=取消当前筛选内勾选",
            "visible=已选总数 2 · 当前筛选内已选 0",
        ],
        &[1, 3],
    );
}

#[test]
fn narrower_query_after_select_all_preserves_the_other_pages() {
    let ids = std::iter::once(1).chain(5..=79).collect::<Vec<_>>();
    check(
        &long_list(),
        &[
            SEARCH,
            "paste=Batch",
            "label=全选",
            "label=重置筛选",
            SEARCH,
            "paste=Batch 08",
            "visible=已选总数 81 · 当前筛选内已选 5",
            "label=取消当前筛选内勾选",
            "visible=已选总数 76 · 当前筛选内已选 0",
        ],
        &ids,
    );
}

#[test]
fn scrolling_while_typing_keeps_the_query_and_intersection_live() {
    let d = long_list();
    inject(d.path(), "INSERT INTO artist_selection VALUES(5),(84);");
    check(
        &d,
        &[
            SEARCH,
            "paste=Batch",
            "visible=Batch 005",
            "hover=200,450",
            "scroll=-850",
            "absent=Batch 005",
            "visible=已选总数 3 · 当前筛选内已选 2",
            "paste= 084",
            "visible=Batch 084",
            "visible=已选总数 3 · 当前筛选内已选 1",
        ],
        &[1, 5, 84],
    );
}

#[test]
fn returning_to_the_top_restores_counts_including_a_distant_owner() {
    let d = long_list();
    inject(d.path(), "INSERT INTO artist_selection VALUES(84);");
    check(
        &d,
        &[
            SEARCH,
            "paste=Batch",
            "label=用户名",
            "hover=200,450",
            "scroll=-850",
            "absent=Batch 005",
            // Smooth wheel input spans frames. The contract starts once the first row returns.
            "scroll=1200",
            "scroll=1200",
            "visible=Batch 005",
            "visible=已选总数 2 · 当前筛选内已选 1",
            "label=取消当前筛选内勾选",
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        &[1],
    );
}

#[test]
fn smaller_viewport_keeps_filtered_counts_and_selection_controls_usable() {
    let d = long_list();
    check(
        &d,
        &[
            "viewport=840x600",
            SEARCH,
            "paste=Batch 08",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=全选",
            "visible=已选总数 6 · 当前筛选内已选 5",
            "label=重置筛选",
            "visible=已选 6",
        ],
        &[1, 80, 81, 82, 83, 84],
    );
}
