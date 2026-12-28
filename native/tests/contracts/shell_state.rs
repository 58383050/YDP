use super::*;

const PAGE: &str = "page=2/4 count=40 first=41 ";
const WINDOW: &str = "panel=None fullscreen=false ";
const FULL: &str = "panel=None fullscreen=true ";

#[test]
fn fullscreen_round_trip_does_not_undo_the_theme_or_turn_the_page() {
    let d = sample();
    frame(
        d.path(),
        &["next", "fullscreen", "theme", "fullscreen"],
        &[PAGE, WINDOW, "theme=dark "],
    );
    frame(d.path(), &[], &[WINDOW, "theme=dark "]);
}

#[test]
fn restart_restores_explicit_theme_but_drops_window_fullscreen() {
    let d = sample();
    frame(
        d.path(),
        &["theme", "next", "fullscreen"],
        &[PAGE, FULL, "theme=dark "],
    );
    frame(d.path(), &[], &["page=1/4 ", WINDOW, "theme=dark "]);
}

#[test]
fn settings_can_restore_light_after_a_keyboard_change() {
    let d = sample();
    frame(
        d.path(),
        &["theme", "fullscreen", "settings", "label=深色主题", "back"],
        &[FULL, "theme=light layout=masonry"],
    );
    frame(d.path(), &[], &[WINDOW, "theme=light "]);
}

#[test]
fn last_explicit_choice_replaces_an_invalid_saved_value() {
    let d =
        seeded("INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_theme','missing');");
    frame(
        d.path(),
        &["settings", "label=深色主题", "back"],
        &["theme=dark ", WINDOW],
    );
    frame(
        d.path(),
        &["artists"],
        &["theme=dark ", "panel=Some(Artists)"],
    );
    frame(d.path(), &["theme"], &["theme=light "]);
    frame(d.path(), &[], &["theme=light ", WINDOW]);
}

#[test]
fn drawer_blocks_letter_shortcuts_but_allows_f11() {
    let d = sample();
    frame(
        d.path(),
        &[
            "next",
            "settings",
            "theme",
            "layout",
            "artists",
            "fullscreen",
        ],
        &[
            PAGE,
            "theme=light layout=masonry panel=Some(Settings) fullscreen=true ",
        ],
    );
}

#[test]
fn closing_artist_panel_restores_fullscreen_keyboard_navigation() {
    let d = sample();
    frame(
        d.path(),
        &["fullscreen", "artists", "back", "next"],
        &[PAGE, FULL],
    );
}

#[test]
fn escape_closes_detail_before_leaving_fullscreen() {
    let d = sample();
    let last = gui(
        d.path(),
        &["next", "fullscreen", "open", "visible=Y 41", "back"],
    );
    assert!(
        last.contains(FULL) && last.contains(PAGE) && !last.contains("detail="),
        "{last}"
    );
}

#[test]
fn settings_layout_survives_window_exit_and_theme_toggle() {
    let d = sample();
    frame(
        d.path(),
        &[
            "fullscreen",
            "settings",
            "label=横向排列",
            "back",
            "back",
            "theme",
        ],
        &[WINDOW, "theme=dark layout=justified"],
    );
    frame(
        d.path(),
        &["settings", "visible=基准宽度", "absent=列数", "back"],
        &["theme=dark layout=justified", WINDOW],
    );
}

#[test]
fn page_editor_owns_f11_and_theme_until_cancelled() {
    let d = sample();
    let mut steps = vec!["next", "click=162,25", "fullscreen", "theme"];
    frame(d.path(), &steps, &[PAGE, WINDOW, "theme=light "]);
    steps.push("back");
    frame(d.path(), &steps, &[PAGE, WINDOW, "theme=light "]);
}

#[test]
fn fullscreen_and_theme_survive_refresh_on_the_current_page() {
    let d = sample();
    frame(
        d.path(),
        &["next", "theme", "fullscreen", "refresh"],
        &[PAGE, FULL, "theme=dark "],
    );
}
