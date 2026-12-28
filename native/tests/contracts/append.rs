use super::layout::geometry;
use super::live_view::offset;
use super::paging::published;

fn stream(n: u32, steps: &[&str], summary: &str, range: std::ops::RangeInclusive<u32>, y: f32) {
    let d = published(n);
    let (last, cards) = geometry(d.path(), steps);
    assert!(
        last.contains(summary) && last.contains("painted=true"),
        "{last}"
    );
    assert!((offset(&last) - y).abs() < 0.1, "{last}");
    assert_eq!(
        cards.iter().map(|c| c.id).collect::<Vec<_>>(),
        range.collect::<Vec<_>>()
    );
}

#[test]
fn short_viewport_scrolls_inside_the_second_page() {
    stream(
        160,
        &["viewport=1200x440", "next", "hover=500,300", "scroll=-600"],
        "page=2/4 count=40 first=41 ",
        41..=80,
        600.,
    );
}

#[test]
fn taller_viewport_appends_from_the_same_second_page_origin() {
    stream(
        160,
        &["next", "hover=500,300", "scroll=-600"],
        "page=3/4 count=40 first=81 ",
        41..=120,
        600.,
    );
}

#[test]
fn automatic_append_and_idle_preserve_the_partial_tail_exactly_once() {
    stream(
        45,
        &["scroll=-600", "idle", "absent=加载更多"],
        "page=2/2 count=5 first=41 ",
        1..=45,
        600.,
    );
}

#[test]
fn single_terminal_card_is_reachable_from_a_scrolled_second_page() {
    stream(
        81,
        &["next", "scroll=-600", "absent=加载更多"],
        "page=3/3 count=1 first=81 ",
        41..=81,
        600.,
    );
}

#[test]
fn scrolling_back_to_the_origin_retains_appended_cards() {
    stream(
        96,
        &["scroll=-600", "scroll=700"],
        "page=2/3 count=40 first=41 ",
        1..=80,
        0.,
    );
}

#[test]
fn small_downward_motion_after_append_does_not_skip_to_the_tail() {
    stream(
        121,
        &["scroll=-600", "scroll=-120"],
        "page=2/4 count=40 first=41 ",
        1..=80,
        720.,
    );
}

#[test]
fn a_second_approach_to_the_bottom_extends_the_existing_interval() {
    stream(
        93,
        &["scroll=-600", "scroll=-800", "scroll=-800"],
        "page=3/3 count=13 first=81 ",
        1..=93,
        2200.,
    );
}

#[test]
fn previous_after_automatic_append_restores_the_seek_origin() {
    stream(
        160,
        &["next", "scroll=-600", "previous"],
        "page=2/4 count=40 first=41 ",
        41..=80,
        0.,
    );
}

#[test]
fn next_after_automatic_append_skips_no_unseen_page() {
    stream(
        137,
        &["next", "scroll=-600", "next"],
        "page=4/4 count=17 first=121 ",
        121..=137,
        0.,
    );
}

#[test]
fn resizing_without_wheel_input_does_not_chain_appends() {
    stream(
        160,
        &["scroll=-600", "viewport=1200x2400", "idle"],
        "page=2/4 count=40 first=41 ",
        1..=80,
        600.,
    );
}

#[test]
fn a_full_terminal_page_has_no_phantom_following_page() {
    stream(
        80,
        &["scroll=-600", "absent=加载更多", "scroll=-500"],
        "page=2/2 count=40 first=41 ",
        1..=80,
        1100.,
    );
}

#[test]
fn appending_preserves_every_previously_visible_card_origin() {
    let d = published(90);
    let log = super::run(
        d.path(),
        &["headless", "next", "geometry", "scroll=-600", "geometry"],
    );
    let (initial, appended) = log.split_at(log.rfind("peak=").unwrap());
    let before = super::layout::read_geometry(initial).1;
    let after = super::layout::read_geometry(appended).1;
    assert_eq!((before.len(), after.len()), (40, 50));
    assert_eq!(before, after[..before.len()]);
}

#[test]
fn appending_pages_does_not_paint_the_whole_loaded_interval() {
    let d = published(160);
    let (last, cards) = geometry(d.path(), &["next", "hover=500,400", "scroll=-600"]);
    assert_eq!(cards.len(), 80);
    // Six columns, four intersecting rows. The first and last are clipped.
    assert!(
        last.contains("visible=24 ") && last.contains("painted=true"),
        "{last}"
    );
}
