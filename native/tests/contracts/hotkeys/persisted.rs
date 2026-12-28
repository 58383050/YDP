use super::*;
use crate::contracts::artists::{SEARCH, artists};
use crate::contracts::filtered_counts::selected;
use serde_json::json;

// Stored user input with one key shared across three different scopes.
fn bindings() -> Value {
    json!({
        "list.selectAll":"ArrowUp",
        "pageInput.prev":"ArrowUp", "pageInput.next":"PageDown",
        "pageInput.caretLeft":"ArrowLeft", "pageInput.caretRight":"ArrowRight",
        "pageInput.selectText":"Ctrl+A", "pageInput.submit":"Enter",
        "preview.prev":"ArrowLeft", "preview.next":"ArrowUp", "preview.close":"Escape"
    })
}

fn load(d: &TempDir, table: Value) {
    Connection::open(d.path().join("sample.db"))
        .unwrap()
        .execute(
            "INSERT INTO ui_pref(key,value) VALUES('waterfall_hotkeys',?)",
            [table.to_string()],
        )
        .unwrap();
}

fn list(actions: &[&str], ids: &[i64]) {
    let d = artists();
    load(&d, bindings());
    let mut steps = vec!["artists"];
    steps.extend_from_slice(actions);
    gui(d.path(), &steps);
    selected(&d, ids);
}

#[test]
fn shared_arrow_selects_all_only_inside_the_artist_drawer() {
    let d = artists();
    load(&d, bindings());
    frame(
        d.path(),
        &["up", "artists", "visible=已选 1", "up", "visible=已选 4"],
        &["visited=0 "],
    );
    selected(&d, &[1, 2, 3, 4]);
}

#[test]
fn remapped_select_all_releases_ctrl_a_in_the_list() {
    list(&["select-all", "visible=已选 1"], &[1]);
}

#[test]
fn remapped_select_all_leaves_search_editing_alone() {
    list(
        &[
            SEARCH,
            "paste=7301",
            "up",
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        &[1],
    );
}

#[test]
fn remapped_select_all_uses_exact_uid_and_keeps_the_hidden_selection() {
    list(
        &[
            SEARCH,
            "paste=7301",
            "absent=Artist 2",
            "visible=Artist 10",
            "label=用户名",
            "up",
            "visible=已选总数 2 · 当前筛选内已选 1",
        ],
        &[1, 2],
    );
}

#[test]
fn empty_search_cannot_turn_the_new_shortcut_into_global_select_all() {
    list(
        &[
            SEARCH,
            "paste=no-match-9988",
            "visible=暂无匹配的画师",
            "label=用户名",
            "up",
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        &[1],
    );
}

#[test]
fn page_and_preview_resolve_a_shared_arrow_in_opposite_directions() {
    let d = sample();
    load(&d, bindings());
    page(&d, &["up"], 1);
    frame(
        d.path(),
        &["open", "up", "visible=Y 2"],
        &["detail=2 ", "page=1/4 "],
    );
}

#[test]
fn saved_list_key_replaces_the_previous_binding_immediately_and_after_restart() {
    let d = artists();
    let mut table = bindings();
    table["list.selectAll"] = "PageUp".into();
    load(&d, table);
    settings(
        &d,
        &["label=PageUp", "down", VALID, SAVE],
        &[
            "artists",
            "previous",
            "visible=已选 1",
            "down",
            "visible=已选 4",
            "back",
        ],
    );
    selected(&d, &[1, 2, 3, 4]);
    gui(
        d.path(),
        &[
            "artists",
            "label=重置勾选",
            "visible=已选 0",
            "down",
            "visible=已选 4",
        ],
    );
    selected(&d, &[1, 2, 3, 4]);
}

#[test]
fn grid_ignores_list_and_preview_keys_without_selecting_or_downloading() {
    let d = artists();
    load(&d, bindings());
    let result = gui(d.path(), &["select-all", "up", "left"]);
    assert!(!result.contains("detail="), "{result}");
    selected(&d, &[1]);
    no_downloads(&d);
}

fn no_downloads(d: &TempDir) {
    let panel = json(d.path(), &["download", "panel"]);
    assert_eq!(panel["running"], json!([]));
    assert_eq!(panel["history"], json!([]));
}

#[test]
fn shift_click_on_a_cover_opens_only_that_work_without_a_batch_download() {
    let d = artists();
    load(&d, bindings());
    frame(
        d.path(),
        &["shift-click=110,155", "visible=Y 1"],
        &["detail=1 ", "visited=1 "],
    );
    selected(&d, &[1]);
    no_downloads(&d);
}

fn rejected(table: Value) {
    let d = sample();
    load(&d, table.clone());
    page(&d, &["down"], 3);
    page(&d, &["next"], 2);
    frame(d.path(), &["open", "up"], &["detail=1 "]);
    frame(d.path(), &["open", "right"], &["detail=2 "]);

    let list = artists();
    load(&list, table);
    gui(list.path(), &["artists", "up", "visible=已选 1"]);
    selected(&list, &[1]);
    gui(list.path(), &["artists", "select-all", "visible=已选 4"]);
    selected(&list, &[1, 2, 3, 4]);
}

#[test]
fn duplicate_preview_keys_discard_the_custom_pager_too() {
    let mut table = bindings();
    table["preview.close"] = "ArrowLeft".into();
    rejected(table);
}

#[test]
fn duplicate_page_keys_discard_the_custom_preview_too() {
    let mut table = bindings();
    table["pageInput.submit"] = "ArrowUp".into();
    rejected(table);
}

#[test]
fn modifier_only_list_binding_invalidates_the_otherwise_complete_table() {
    let mut table = bindings();
    table["list.selectAll"] = "Shift".into();
    rejected(table);
}

#[test]
fn equivalent_modifier_orders_still_conflict_in_one_scope() {
    let mut table = bindings();
    table["pageInput.caretLeft"] = "Shift+Ctrl+ArrowLeft".into();
    table["pageInput.caretRight"] = "Ctrl+Shift+ArrowLeft".into();
    rejected(table);
}
