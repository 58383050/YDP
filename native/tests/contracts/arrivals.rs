use super::*;

const NEW: &str = "UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=45;";
const OTHER: &str = "INSERT INTO artist(id,status) VALUES(2,'confirmed');
    INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');
    UPDATE crawl_work SET artist_id=2 WHERE work_id=45;";

#[test]
fn first_page_stays_quiet_and_later_pages_offer_both_choices() {
    let dir = seeded(NEW);
    frame(
        dir.path(),
        &[
            "absent=只看新站",
            "next",
            "visible=新站（Y）刚入流 1 张作品",
            "visible=只看新站",
            "visible=显示全部",
            "previous",
            "absent=显示全部",
        ],
        &["page=1/4 count=40 first=1 "],
    );
}

#[test]
fn reading_the_subset_does_not_silently_acknowledge_it_on_exit() {
    let dir = seeded(NEW);
    frame(
        dir.path(),
        &[
            "next",
            "label=只看新站",
            "visible=仅看新站（Y）",
            "visible=返回全部",
        ],
        &["page=1/1 count=1 first=45 "],
    );
    frame(dir.path(), &["next", "visible=只看新站"], &["page=2/4 "]);
}

#[test]
fn dismissing_in_place_keeps_the_later_page_and_clears_the_artist_badge() {
    let dir = seeded(NEW);
    frame(
        dir.path(),
        &["next", "next", "label=显示全部", "absent=只看新站"],
        &["page=3/4 count=40 first=81 "],
    );
    frame(
        dir.path(),
        &[
            "next",
            "absent=只看新站",
            "artists",
            "visible=Studio 01",
            "absent=Y +1",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn acknowledged_timestamp_excludes_equal_releases_but_not_a_later_batch() {
    let dir = seeded(NEW);
    frame(dir.path(), &["next", "label=显示全部"], &["page=2/4 "]);
    inject(
        dir.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=CASE work_id
        WHEN 47 THEN 89 WHEN 48 THEN 90 ELSE 91 END WHERE work_id IN (47,48,49);",
    );
    frame(
        dir.path(),
        &["next", "visible=新站（Y）刚入流 1 张作品", "label=只看新站"],
        &["page=1/1 count=1 first=49 "],
    );
}

#[test]
fn rediscovered_old_posts_contribute_neither_a_banner_nor_an_artist_badge() {
    let dir = seeded(
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,
        release_state,initial_site,released_at) VALUES(1,'D',45,1,1,'released',1,98);",
    );
    frame(
        dir.path(),
        &[
            "next",
            "absent=只看新站",
            "artists",
            "absent=D +1",
            "visible=Studio 01",
        ],
        &["page=2/4 count=40 first=41 "],
    );
}

#[test]
fn pending_unstamped_and_ordinary_releases_stay_out_of_the_subset() {
    let dir = seeded(NEW);
    inject(
        dir.path(),
        "UPDATE crawl_work SET initial_site=1 WHERE work_id=46;
        UPDATE crawl_work SET released_at=99 WHERE work_id=47;
        UPDATE crawl_work SET initial_site=1,released_at=98 WHERE work_id=161;",
    );
    frame(
        dir.path(),
        &["next", "visible=新站（Y）刚入流 1 张作品", "label=只看新站"],
        &["count=1 first=45 "],
    );
}

#[test]
fn partial_release_is_visible_without_exposing_the_remainder() {
    let dir = seeded(NEW);
    inject(dir.path(), "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=45;
        UPDATE crawl_work SET initial_site=1,released_at=90,release_state='gate_pending' WHERE work_id=46;");
    frame(
        dir.path(),
        &["next", "label=只看新站", "visible=返回全部"],
        &["count=1 first=45 "],
    );
}

#[test]
fn multi_site_summary_lists_each_source_once_and_sorts_by_upload_date() {
    let dir = seeded(NEW);
    inject(
        dir.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=85 WHERE work_id IN (46,47);
        UPDATE crawl_work SET source='D' WHERE work_id=47;
        UPDATE work_source SET source='D',posted_at=2 WHERE work_id=47;",
    );
    frame(
        dir.path(),
        &[
            "next",
            "visible=新站（D/Y）刚入流 3 张作品",
            "label=只看新站",
            "visible=仅看新站（D/Y）",
            "open",
            "visible=D 47",
            "label=›",
            "visible=Y 45",
            "label=›",
            "visible=Y 46",
        ],
        &["count=3 first=47 ", "detail=46 ", "visited=3 "],
    );
}

#[test]
fn a_large_subset_has_its_own_pages_and_restores_the_original_page() {
    let dir = seeded(
        "UPDATE crawl_work SET initial_site=1,released_at=81 WHERE work_id BETWEEN 10 AND 51;",
    );
    frame(
        dir.path(),
        &["next", "next", "next", "label=只看新站", "next"],
        &["page=2/2 count=2 first=50 "],
    );
    frame(
        dir.path(),
        &[
            "next",
            "next",
            "next",
            "label=只看新站",
            "next",
            "label=返回全部",
            "absent=只看新站",
        ],
        &["page=4/4 count=40 first=121 "],
    );
}

#[test]
fn multiple_selected_artists_suppress_the_single_artist_banner_without_marking_read() {
    let dir = seeded(NEW);
    inject(dir.path(), OTHER);
    inject(dir.path(), "INSERT INTO artist_selection VALUES(2);");
    frame(
        dir.path(),
        &["next", "absent=只看新站", "artists", "visible=Y +1"],
        &["page=2/4 count=40 first=41 "],
    );
    inject(
        dir.path(),
        "DELETE FROM artist_selection WHERE artist_id=1;",
    );
    frame(
        dir.path(),
        &["artists", "visible=Y +1"],
        &["count=1 first=45 "],
    );
}

#[test]
fn unread_artist_filter_does_not_select_the_matching_row_or_change_the_page() {
    let dir = seeded(NEW);
    inject(dir.path(), OTHER);
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            "label=有新站图",
            "visible=Y +1",
            // The selected name stays in the navigation bar above the drawer.
            // A second occurrence in the list would fall below the counter.
            "visible=Studio 01|已选总数 1 · 当前筛选内已选 0|Second",
        ],
        &["artist=Studio 01 ", "page=2/4 count=40 first=41 "],
    );
}

#[test]
fn artist_badge_opens_only_the_chosen_artists_fresh_posts() {
    let dir = seeded(NEW);
    inject(dir.path(), OTHER);
    inject(
        dir.path(),
        "UPDATE crawl_work SET artist_id=2 WHERE work_id=46;",
    );
    frame(
        dir.path(),
        &["artists", "label=Y +1"],
        &["artist=Second ", "count=1 first=45 "],
    );
    frame(
        dir.path(),
        &["artists", "visible=Y +1"],
        &["artist=Second ", "count=2 first=45 "],
    );
}
