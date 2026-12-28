use super::seeking::change;
use super::*;

// Keep the lower edge outside the load-more zone while reading the second page.
const DEEP: &[&str] = &["viewport=1200x440", "next", "hover=500,300", "scroll=-600"];
const START: &str = "INSERT INTO similarity_round(id,artist_id,created_at) VALUES(2,1,200);";
const FINISH: &str = "UPDATE similarity_round SET status='completed',completed_at=250,
    completed_seq=2 WHERE id=2;";
const GROUP: &str = "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
    VALUES(2,2,1,3);
    INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,3),(2,41);";

pub(super) fn offset(line: &str) -> f32 {
    line.split_whitespace()
        .find_map(|s| s.strip_prefix("offset="))
        .unwrap()
        .parse()
        .unwrap()
}

fn anchor(log: &str, scroll: f32) -> (u32, f32, f32) {
    let card = layout::read_geometry(log).1.into_iter()
        .find(|card| card.y + card.h >= scroll)
        .expect("no visible anchor");
    (card.id, card.x, card.y - scroll)
}

fn update(sql: &str, steps: &[&str], expected: &str, shift: Option<f32>) -> String {
    let d = seeded(START);
    let mut start = DEEP.to_vec();
    let mut end = steps.to_vec();
    if shift.is_some() {
        start.push("geometry");
        end.push("geometry");
    }
    let log = change(&d, &start, sql, &end);
    let frames: Vec<_> = log.lines().filter(|s| s.starts_with("peak=")).collect();
    let before = frames[DEEP.len()];
    assert!(
        before.contains("page=2/4 count=40 first=41 ") && offset(before) > 500.,
        "{log}"
    );
    let after = frames.last().unwrap();
    assert!(after.contains(expected), "{log}");
    let target = shift.map_or(0., |delta| offset(before) + delta);
    assert!((offset(after) - target).abs() < 0.1, "{log}");
    if shift.is_some() {
        let (initial, final_view) = log.split_at(log.rfind("peak=").unwrap());
        let (id, x, y) = anchor(initial, offset(before));
        assert_eq!(id, 53, "{log}");
        let (current, left, top) = anchor(final_view, offset(after));
        assert_eq!(current, id, "{log}");
        assert!((left - x).abs() < 0.1 && (top - y).abs() < 0.1, "{log}");
    }
    log
}

const SECOND: &str = "page=2/4 count=40 first=41 ";
const TOP: &str = "page=1/4 count=40 first=1 ";

#[test]
fn refresh_without_publication_keeps_page_and_pixel_position() {
    update("", &["refresh"], SECOND, Some(0.));
}

#[test]
fn removing_a_row_above_the_anchor_preserves_its_screen_position() {
    update(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id BETWEEN 41 AND 46;",
        &["refresh"],
        "page=2/4 count=40 first=47 ",
        Some(-248.),
    );
}

#[test]
fn inserting_a_row_before_the_anchor_moves_the_scroll_origin_once() {
    update(
        "UPDATE work_source SET posted_at=40 WHERE work_id BETWEEN 91 AND 96;",
        &["refresh", "refresh"],
        "page=2/4 count=40 first=91 ",
        Some(248.),
    );
}

#[test]
fn a_change_below_the_viewport_does_not_move_the_anchor() {
    update(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id=80;",
        &["refresh"],
        SECOND,
        Some(0.),
    );
}

#[test]
fn unfinished_membership_never_reorders_the_visible_stream() {
    update(GROUP, &["refresh"], SECOND, Some(0.));
}

#[test]
fn a_partial_release_is_not_a_completion_signal() {
    update(
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=41;",
        &["refresh"],
        SECOND,
        Some(0.),
    );
}

#[test]
fn completion_without_reorder_still_returns_to_the_stream_origin() {
    update(FINISH, &["idle"], TOP, None);
}

#[test]
fn completion_rebuilds_members_across_the_old_page_cut() {
    let sql = format!("{GROUP}{FINISH} UPDATE similarity_round SET reordered=1 WHERE id=2;");
    let log = update(&sql, &["idle", "geometry"], TOP, None);
    let ids = super::layout::card_ids(&log);
    let expected = [1, 2, 3, 41].into_iter().chain(4..=39).collect::<Vec<_>>();
    assert_eq!(ids, expected);
}

#[test]
fn a_completed_round_is_consumed_once_across_idle_intervals() {
    update(
        FINISH,
        &["idle", "next", "scroll=-600", "idle"],
        SECOND,
        Some(0.),
    );
}

#[test]
fn completion_by_an_unselected_artist_keeps_the_readers_position() {
    update(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO similarity_round(id,artist_id,status,created_at,completed_at,completed_seq)
        VALUES(3,2,'completed',201,250,2);",
        &["refresh"],
        SECOND,
        Some(0.),
    );
}

#[test]
fn opening_and_closing_detail_restores_the_same_scrolled_page() {
    update("", &["open", "back"], SECOND, Some(0.));
}

#[test]
fn keyboard_seek_returns_to_the_top_of_the_destination() {
    update("", &["next"], "page=3/4 count=40 first=81 ", None);
}

#[test]
fn idle_publication_without_completion_keeps_frozen_page_members() {
    update(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id BETWEEN 41 AND 46;",
        &["idle"],
        SECOND,
        Some(0.),
    );
}

#[test]
fn a_running_round_cannot_move_a_member_across_the_seam_on_idle() {
    update(GROUP, &["idle"], SECOND, Some(0.));
}

#[test]
fn related_completion_also_resets_on_explicit_refresh() {
    update(FINISH, &["refresh"], TOP, None);
}

#[test]
fn ordinary_refresh_follows_the_visible_work_across_a_full_page_boundary() {
    update(
        "UPDATE work_source SET posted_at=0 WHERE work_id BETWEEN 101 AND 140;",
        &["refresh"],
        "page=3/4 count=40 first=41 ",
        Some(0.),
    );
}

// B38-24 / 650,651,664,746. Sample the intermediate frames as well as the return.
#[test]
fn second_page_scroll_and_reflow_are_observable_in_each_layout() {
    let mut wide = Vec::new();
    for mode in ["masonry", "justified"] {
        let d = sample();
        if mode == "justified" {
            frame(d.path(), &["layout"], &["layout=justified "]);
        }
        let log = run(d.path(), &[
            "headless", "viewport=1200x440", "next", "geometry",
            "hover=500,300", "scroll=-350", "geometry",
            "viewport=900x440", "idle", "geometry",
            "viewport=1200x440", "hover=500,300", "scroll=1200", "idle", "geometry",
        ]);
        let mut frames = Vec::new();
        let mut section = String::new();
        for line in log.lines() {
            if line.starts_with("peak=") {
                section.clear();
            }
            section.push_str(line);
            section.push('\n');
            if line.starts_with("card=80 ") {
                let (last, cards) = layout::read_geometry(&section);
                assert!(last.contains("page=2/4 count=40 first=41 painted=true"), "{last}");
                assert!(last.contains(&format!("layout={mode} ")), "{last}");
                assert_eq!(cards.iter().map(|c| c.id).collect::<Vec<_>>(), (41..=80).collect::<Vec<_>>());
                let rects = section.lines().filter(|l| l.starts_with("card="))
                    .map(str::to_owned).collect::<Vec<_>>();
                frames.push((offset(&last), rects));
            }
        }
        let [start, scroll, narrow, back] = frames.as_slice() else { panic!("{log}") };
        assert!(start.0.abs() < 0.1 && scroll.0 > 0. && back.0.abs() < 0.1);
        assert_eq!(scroll.1, start.1);
        assert_ne!(narrow.1, start.1);
        for row in &narrow.1 {
            let mut fields = row.split_whitespace().skip(1);
            let left = fields.next().unwrap().parse::<f32>().unwrap();
            let width = fields.nth(1).unwrap().parse::<f32>().unwrap();
            assert!(left + width <= 900.1, "{row}");
        }
        assert_eq!(back.1, start.1);
        wide.push(start.1.clone());
    }
    assert_ne!(wide[0], wide[1]);
}
