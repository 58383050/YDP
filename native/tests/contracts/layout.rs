use super::*;

#[derive(Debug, PartialEq)]
pub(super) struct Card {
    pub(super) id: u32,
    pub(super) x: f32,
    pub(super) y: f32,
    pub(super) w: f32,
    pub(super) h: f32,
}

pub(super) fn boxes(root: &Path, steps: &[&str]) -> Vec<Card> {
    geometry(root, steps).1
}

pub(super) fn geometry(root: &Path, steps: &[&str]) -> (String, Vec<Card>) {
    let mut args = vec!["headless"];
    args.extend_from_slice(steps);
    args.push("geometry");
    let result = run(root, &args);
    read_geometry(&result)
}

pub(super) fn read_geometry(result: &str) -> (String, Vec<Card>) {
    let cards: Vec<_> = result
        .lines()
        .filter_map(|line| line.strip_prefix("card="))
        .map(|line| {
            let mut fields = line.split_whitespace();
            let id = fields.next().unwrap().parse().unwrap();
            let mut number = || fields.next().unwrap().parse::<f32>().unwrap();
            let c = Card {
                id,
                x: number(),
                y: number(),
                w: number(),
                h: number(),
            };
            assert!(
                [c.x, c.y, c.w, c.h]
                    .iter()
                    .all(|n| n.is_finite() && *n >= 0.)
            );
            assert!(c.w > 0. && c.h > 0., "{c:?}");
            c
        })
        .collect();
    assert!(!cards.is_empty(), "{result}");
    let frame = result
        .lines()
        .rev()
        .find(|line| line.starts_with("peak="))
        .unwrap();
    (frame.to_owned(), cards)
}

pub(super) fn card_ids(log: &str) -> Vec<u32> {
    read_geometry(log).1.into_iter().map(|c| c.id).collect()
}

fn sized(values: &[&str]) -> TempDir {
    let mut sql = format!(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>{};",
        values.len()
    );
    for (i, size) in values.iter().enumerate() {
        let id = i + 1;
        sql += &format!(
            "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
            VALUES({id},'Y','{id}','{size}',1);"
        );
    }
    seeded(&sql)
}

fn near(a: f32, b: f32) {
    assert!((a - b).abs() < 0.01, "{a} vs {b}");
}

#[test]
fn masonry_preserves_both_orientations_to_one_pixel() {
    let d = sized(&["1700x770", "770x1700", "800x800"]);
    let cards = boxes(d.path(), &[]);
    assert_eq!(cards.len(), 3);
    for (c, ratio) in cards.iter().zip([770. / 1700., 1700. / 770., 1.]) {
        assert!((c.h - c.w * ratio).abs() <= 1., "{c:?}");
    }
}

#[test]
fn shortest_column_wins_and_equal_heights_choose_the_leftmost() {
    let d = sized(&["100x400", "400x300", "400x300", "400x300", "400x300"]);
    inject(
        d.path(),
        "UPDATE ui_pref SET value='3' WHERE key='waterfall_columns';",
    );
    let c = boxes(d.path(), &[]);
    near(c[3].x, c[1].x);
    near(c[4].x, c[2].x);
    near(c[3].y, c[1].h + 8.);
    near(c[4].y, c[3].y);
}

#[test]
fn tall_cover_stays_visible_while_following_cards_are_below_the_viewport() {
    let d = sized(&["100x2000", "400x300", "400x300", "400x300"]);
    // Contain centers the actual texture. Its aspect must match the declared work.
    image::RgbImage::from_pixel(100, 2000, image::Rgb([28, 83, 145]))
        .save(d.path().join("covers/1.webp"))
        .unwrap();
    inject(
        d.path(),
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_columns','1');",
    );
    frame(
        d.path(),
        &["scroll=-2500"],
        &["visible=1 ", "painted=true", "count=4 "],
    );
}

#[test]
fn narrow_justified_view_shrinks_oversize_landscape_without_distorting_it() {
    let d = sized(&["1600x400", "400x400"]);
    let c = boxes(d.path(), &["layout", "viewport=300x800"]);
    assert!(c[0].w <= 300.);
    near(c[0].w, 4. * c[0].h);
    near(c[1].y, c[0].h + 8.);
    near(c[1].w, c[1].h);
}

#[test]
fn completed_row_fills_width_and_last_portrait_keeps_base_scale() {
    let d = sized(&["800x400", "400x400", "400x800"]);
    inject(
        d.path(),
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_justified_base_width','200');",
    );
    let c = boxes(d.path(), &["layout", "viewport=710x800"]);
    near(c[0].w, 2. * c[0].h);
    near(c[1].w, c[1].h);
    near(c[1].y, 0.);
    near(c[1].x, c[0].w + 8.);
    near(c[1].x + c[1].w, 710. - 2. * 8.);
    near(c[2].y, c[0].h + 8.);
    near(c[2].w, 100.);
    near(c[2].h, 200.);
}

#[test]
fn missing_dimensions_have_positive_equal_placeholders() {
    let d = seeded("UPDATE ui_pref SET value='3' WHERE key='waterfall_columns';");
    let c = boxes(d.path(), &[]);
    near(c[0].h, c[1].h);
    near(c[3].y, c[0].h + 8.);
}

#[test]
fn changing_layout_keeps_all_forty_ids_in_publication_order() {
    let d = sample();
    for steps in [vec![], vec!["layout"], vec!["layout", "viewport=900x800"]] {
        let ids: Vec<_> = boxes(d.path(), &steps).iter().map(|c| c.id).collect();
        assert_eq!(ids, (1..=40).collect::<Vec<_>>());
    }
}

fn base(value: &str, expected: f32) {
    let d = sized(&["100x200"]);
    inject(
        d.path(),
        &format!(
            "INSERT OR REPLACE INTO ui_pref(key,value) VALUES
        ('waterfall_masonry_layout','justified'),('waterfall_justified_base_width','{value}');"
        ),
    );
    let c = boxes(d.path(), &[]);
    near(c[0].h, expected);
    near(c[0].w, expected / 2.);
}

#[test]
fn inclusive_minimum_width_is_restored() {
    base("100", 100.);
}

#[test]
fn inclusive_maximum_width_is_restored() {
    base("1200", 1200.);
}

#[test]
fn zero_width_cannot_collapse_the_gallery() {
    base("0", 340.);
}

#[test]
fn undersized_width_restores_default() {
    base("99", 340.);
}

#[test]
fn oversized_width_restores_default() {
    base("1201", 340.);
}

#[test]
fn fractional_width_restores_default() {
    base("100.5", 340.);
}

#[test]
fn proportional_height_uses_the_inner_grid_and_rounds_up() {
    let d = sized(&["800x600", "600x900", "800x16000"]);
    inject(
        d.path(),
        "UPDATE ui_pref SET value='3' WHERE key='waterfall_columns';",
    );
    image::RgbImage::new(12, 240)
        .save(d.path().join("covers/3.webp"))
        .unwrap();
    let c = boxes(d.path(), &["viewport=1280x900"]);
    assert_eq!(c.len(), 3);
    for (card, height) in c.iter().zip([312., 624., 8320.]) {
        near(card.w, 416.);
        near(card.h, height);
    }
    let narrow = boxes(d.path(), &["viewport=1001x900"]);
    near(narrow[0].h, 243.);
    near(narrow[1].h, 485.);
}

#[test]
fn malformed_and_zero_dimensions_use_the_same_placeholder_as_missing_metadata() {
    let d = sized(&["bad", "0x100", "100x0", "400x400"]);
    let c = boxes(d.path(), &[]);
    assert_eq!(c.len(), 4);
    for card in &c[..3] {
        near(card.h, 240.);
    }
    assert!((c[3].h - c[3].w).abs() < 1.);
}

#[test]
fn masonry_gaps_are_eight_pixels_on_both_axes_even_with_fractional_tracks() {
    let d = sample();
    let c = boxes(d.path(), &["viewport=1199x900"]);
    assert_eq!(c.iter().map(|card| card.id).collect::<Vec<_>>(), (1..=40).collect::<Vec<_>>());
    for pair in c[..6].windows(2) {
        near(pair[1].x - pair[0].x - pair[0].w, 8.);
    }
    for (upper, lower) in c.iter().zip(&c[6..]) {
        near(upper.x, lower.x);
        near(lower.y - upper.y - upper.h, 8.);
    }
}

#[test]
fn a_justified_row_that_exactly_fits_does_not_wrap_early() {
    let d = sized(&["400x400", "400x400", "400x800"]);
    let c = boxes(d.path(), &["layout", "viewport=704x900"]);
    near(c[0].w, 340.);
    near(c[1].x, 348.);
    near(c[1].y, 0.);
    near(c[2].y, 348.);
    near(c[2].w, 170.);
}

#[test]
fn a_single_oversize_last_row_shrinks_to_the_available_width() {
    let d = sized(&["1600x400"]);
    let c = boxes(d.path(), &["layout", "viewport=316x800"]);
    near(c[0].w, 300.);
    near(c[0].h, 75.);
}

#[test]
fn a_sparse_last_row_does_not_stretch_to_fill_a_wide_window() {
    let d = sized(&["100x200", "200x200"]);
    let c = boxes(d.path(), &["layout", "viewport=1600x900"]);
    near(c[0].w, 170.);
    near(c[1].x, 178.);
    near(c[1].w, 340.);
    near(c[0].h, 340.);
    near(c[1].h, 340.);
}

#[test]
fn switching_back_to_masonry_restores_every_card_rectangle() {
    let d = sized(&["200x300", "300x200", "100x100", "400x300"]);
    let initial = boxes(d.path(), &[]);
    let restored = boxes(d.path(), &["layout", "layout"]);
    for cards in [&initial, &restored] {
        assert_eq!(cards.iter().map(|c| c.id).collect::<Vec<_>>(), [1, 2, 3, 4]);
    }
    for (a, b) in initial.iter().zip(restored) {
        assert_eq!(a.id, b.id);
        near(a.x, b.x);
        near(a.y, b.y);
        near(a.w, b.w);
        near(a.h, b.h);
    }
}

// tests/integration/web/step23-virtual-scroll.test.mjs 650/651, 664/746.
#[test]
fn both_layouts_keep_the_second_page_through_scroll_resize_and_return() {
    for mode in [false, true] {
        let d = sample();
        let mut steps = vec!["viewport=1200x440"];
        if mode {
            steps.push("layout");
        }
        steps.push("next");
        let before = boxes(d.path(), &steps);
        assert_eq!(before.len(), 40);
        // Each headless launch persists layout. Use the saved mode on restart.
        let (last, after) = geometry(d.path(), &[
            "viewport=1200x440", "next", "hover=500,300", "scroll=-350",
            "viewport=900x440", "idle", "viewport=1200x440", "hover=500,300",
            "scroll=1200", "idle",
        ]);
        assert!(last.contains("page=2/4 count=40 first=41 painted=true"), "{last}");
        assert!(live_view::offset(&last).abs() < 0.1, "{last}");
        assert_eq!(after.len(), before.len());
        for (i, (a, b)) in before.iter().zip(after).enumerate() {
            assert_eq!((a.id, b.id), (41 + i as u32, 41 + i as u32));
            near(a.x, b.x);
            near(a.y, b.y);
            near(a.w, b.w);
            near(a.h, b.h);
        }
    }
}
