use super::*;

fn columns(root: &Path, steps: &[&str], expected: usize) -> Vec<u32> {
    let viewport = steps
        .iter()
        .rev()
        .find_map(|step| step.strip_prefix("viewport="))
        .map(|size| size.split_once('x').unwrap().0.parse::<f32>().unwrap())
        .unwrap_or(1200.);
    let content_width = viewport - 2. * 8.;
    let cards = layout::boxes(root, steps);
    assert_eq!(cards.len(), 40);
    let mut tracks: Vec<(f32, f32)> = Vec::new();
    for card in &cards {
        let x = card.x;
        let right = x + card.w;
        assert!(right <= content_width + 0.01, "{steps:?} {card:?}");
        if card.y == 0. {
            tracks.push((x, right));
        } else {
            assert!(tracks.contains(&(x, right)), "{steps:?} {card:?}");
        }
    }
    tracks.sort_by(|a, b| a.0.total_cmp(&b.0));
    assert_eq!(tracks.len(), expected, "{steps:?} {tracks:?}");
    assert_eq!(tracks[0].0, 0.);
    assert!((tracks.last().unwrap().1 - content_width).abs() < 0.01, "{steps:?} {tracks:?}");
    for pair in tracks.windows(2) {
        assert!(pair[0].1 <= pair[1].0, "{steps:?} {pair:?}");
    }
    cards.iter().map(|card| card.id).collect()
}

#[test]
fn automatic_tracks_follow_the_viewport_across_breakpoints() {
    let d = seeded("DELETE FROM ui_pref WHERE key='waterfall_columns';");
    for (w, n) in [(280, 1), (1000, 2), (1280, 3), (1600, 4), (2000, 4)] {
        columns(d.path(), &[&format!("viewport={w}x900")], n);
    }
}

#[test]
fn resizing_back_to_a_narrow_window_reflows_the_existing_page() {
    let d = seeded("UPDATE ui_pref SET value='0' WHERE key='waterfall_columns';");
    columns(
        d.path(),
        &["next", "viewport=1920x900", "viewport=1000x900"],
        2,
    );
}

#[test]
fn every_original_column_choice_is_reachable_in_the_drawer() {
    let d = sample();
    let mut steps = vec![
        "viewport=1200x420",
        "settings",
        "visible=列数",
        "visible=自动",
    ];
    let labels =
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20].map(|n| format!("visible={n}"));
    steps.extend(labels.iter().map(String::as_str));
    steps.extend(["absent=11", "absent=19", "absent=基准宽度"]);
    frame(d.path(), &steps, &["layout=masonry"]);
}

#[test]
fn twelve_columns_apply_immediately_and_survive_restart() {
    let d = sample();
    columns(d.path(), &["settings", "label=12", "back"], 12);
    columns(d.path(), &["viewport=1280x900"], 12);
}

// The later restart fixture writes waterfall_columns, not the dashboard split.
#[test]
fn five_columns_survive_dashboard_close_and_process_restart_without_a_new_request() {
    let d = seeded("DELETE FROM ui_pref WHERE key='waterfall_columns';");
    let root = d.path();
    let history = json(root, &["review", "diagnostics"]);
    columns(root, &["settings", "label=5", "back", "crawl", "label=抓取任务", "visible=目录任务", "back"], 5);
    columns(root, &["viewport=1280x900", "settings", "absent=11", "back"], 5);
    assert_eq!(json(root, &["review", "diagnostics"]), history);
}

#[test]
fn switching_back_to_auto_removes_the_persisted_override() {
    let d = seeded("INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_columns','12');");
    columns(d.path(), &["settings", "label=自动", "back"], 3);
    columns(d.path(), &["viewport=1600x900"], 4);
}

#[test]
fn manual_six_columns_override_a_wide_screen() {
    let d = sample();
    columns(
        d.path(),
        &["settings", "label=6", "back", "viewport=1920x900"],
        6,
    );
}

#[test]
fn switching_layouts_keeps_the_previous_masonry_choice() {
    let d = sample();
    columns(
        d.path(),
        &[
            "settings",
            "label=8",
            "label=横向排列",
            "absent=列数",
            "label=纵向瀑布流",
            "back",
        ],
        8,
    );
    columns(d.path(), &[], 8);
}

#[test]
fn max_columns_do_not_expand_logical_pages() {
    let d = sample();
    columns(d.path(), &["settings", "label=20", "back"], 20);
    frame(
        d.path(),
        &["next", "next", "next"],
        &["page=4/4 count=40 first=121 "],
    );
}

#[test]
fn invalid_legacy_column_count_uses_automatic_tracks() {
    let d = seeded("INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_columns','11');");
    columns(d.path(), &["viewport=1280x900"], 3);
}

#[test]
fn explicit_single_column_survives_a_theme_change_and_resize() {
    let d = sample();
    columns(
        d.path(),
        &["settings", "label=1", "back", "theme", "viewport=1600x900"],
        1,
    );
}

#[test]
fn automatic_breakpoints_include_the_first_pixel_of_each_wider_band() {
    let d = seeded("DELETE FROM ui_pref WHERE key='waterfall_columns';");
    for (width, count) in [
        (299, 1),
        (300, 2),
        (1049, 2),
        (1050, 3),
        (1499, 3),
        (1500, 4),
    ] {
        columns(d.path(), &[&format!("viewport={width}x900")], count);
    }
}

#[test]
fn manual_count_survives_crossing_multiple_breakpoints_in_both_directions() {
    let d = seeded("UPDATE ui_pref SET value='5' WHERE key='waterfall_columns';");
    columns(d.path(), &["viewport=1600x900", "viewport=299x900"], 5);
    columns(d.path(), &["viewport=299x900", "viewport=1600x900"], 5);
}

#[test]
fn automatic_reflow_keeps_the_second_page_members() {
    let d = seeded("DELETE FROM ui_pref WHERE key='waterfall_columns';");
    let ids = columns(d.path(), &["next", "viewport=1500x900", "viewport=300x900"], 2);
    assert_eq!(ids, (41..=80).collect::<Vec<_>>());
}
