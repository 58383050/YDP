use super::artists::{SEARCH, artists};
use super::filtered_counts::selected;
use super::*;

// One number denotes three posts and a separate Pixiv account. The Y post
// already exists in the sample. None of the three works belong to Studio 01.
fn collision() -> TempDir {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO work_source(work_id,source,source_pid)
        VALUES(41,'P','42'),(43,'D','42');
        INSERT INTO account(artist_id,platform,account_uid) VALUES(4,'P','42');",
    );
    d
}

const TWO: &str = "Artist 2";
const FIVE: &str = "Artist 5";
const TEN: &str = "Artist 10";

fn owners(d: &TempDir, query: &str, expected: &[&str]) {
    let input = format!("paste={query}");
    let mut steps = vec![
        "next",
        "artists",
        SEARCH,
        &input,
        "label=搜索",
        "visible=已选总数 1 · 当前筛选内已选 0",
    ];
    let hit = if expected.is_empty() {
        "visible=暂无匹配的画师".to_owned()
    } else {
        format!("visible={}", expected.join("|"))
    };
    steps.push(&hit);
    let excluded = [TWO, FIVE, TEN]
        .into_iter()
        .filter(|name| !expected.contains(name))
        .map(|name| format!("absent={name}"))
        .collect::<Vec<_>>();
    steps.extend(excluded.iter().map(String::as_str));
    steps.extend(["label=重置筛选", "visible=已选 1", "back"]);
    frame(
        d.path(),
        &steps,
        &["artist=Studio 01 ", "page=2/4 count=40 first=44 "],
    );
    selected(d, &[1]);
}

#[test]
fn compact_pid_ignores_an_equal_account_and_two_foreign_posts() {
    owners(&collision(), "PiD42", &[TWO]);
}

#[test]
fn compact_uid_ignores_an_equal_artwork_number() {
    owners(&collision(), "UiD42", &[FIVE]);
}

#[test]
fn bare_number_retains_the_live_account_alongside_the_submitted_pixiv_post() {
    let d = collision();
    gui(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=42",
            "visible=Artist 5",
            "absent=Artist 2",
            "absent=Artist 10",
            "label=搜索",
            "visible=Artist 2|Artist 5",
            "absent=Artist 10",
        ],
    );
    selected(&d, &[1]);
}

#[test]
fn localized_artwork_link_uses_the_path_instead_of_tracking_digits() {
    owners(
        &collision(),
        "https://www.pixiv.net/zh/artworks/42?uid=7301#43",
        &[TWO],
    );
}

#[test]
fn profile_link_does_not_follow_a_post_in_the_query_string() {
    owners(&collision(), "https://pixiv.net/users/42?pid=42", &[FIVE]);
}

#[test]
fn danbooru_permalink_resolves_only_the_danbooru_owner() {
    owners(
        &collision(),
        "https://danbooru.donmai.us/posts/42?tags=41",
        &[FIVE],
    );
}

#[test]
fn yande_link_ignores_fragment_and_an_equal_pixiv_id() {
    owners(&collision(), "https://yande.re/post/show/42#41", &[TEN]);
}

#[test]
fn archived_profile_does_not_suppress_a_released_post_with_the_same_number() {
    let d = collision();
    inject(
        d.path(),
        "UPDATE account SET status='archived' WHERE account_uid='42';",
    );
    owners(&d, "uid42", &[]);
    owners(&d, "42", &[TWO]);
}

#[test]
fn pending_pixiv_work_does_not_fall_through_to_the_yande_owner() {
    let d = collision();
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=41;",
    );
    owners(&d, "pid42", &[]);
    owners(&d, "yId42", &[TEN]);
}

#[test]
fn partial_danbooru_release_and_candidate_are_distinguished() {
    let d = collision();
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=43;
        INSERT INTO work_source(work_id,source,source_pid) VALUES(161,'D','4242');",
    );
    owners(&d, "dId42", &[FIVE]);
    owners(&d, "did4242", &[]);
}

#[test]
fn a_missing_danbooru_post_cannot_borrow_the_yande_id() {
    owners(&artists(), "did42", &[]);
}

#[test]
fn unsupported_post_prefix_does_not_become_a_bare_pixiv_number() {
    owners(&collision(), "post42", &[]);
}

#[test]
fn account_suffix_is_not_a_second_identifier() {
    owners(&collision(), "uid42pid42", &[]);
}

#[test]
fn foreign_profile_host_cannot_claim_an_existing_uid() {
    owners(
        &collision(),
        "https://pixiv.net.example.invalid/users/42",
        &[],
    );
}

#[test]
fn a_danbooru_subresource_is_not_a_post_permalink() {
    owners(
        &collision(),
        "https://danbooru.donmai.us/posts/42/comments/42",
        &[],
    );
}

#[test]
fn selecting_the_result_of_a_post_replaces_scope_with_the_actual_owner() {
    let d = collision();
    frame(
        d.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=pid42",
            "label=搜索",
            "label=Artist 2",
            "visible=已选总数 1 · 当前筛选内已选 1",
            "back",
        ],
        &["artist=Artist 2 ", "page=1/1 count=1 first=41 "],
    );
    selected(&d, &[3]);
    frame(
        d.path(),
        &[],
        &["artist=Artist 2 ", "page=1/1 count=1 first=41 "],
    );
}
