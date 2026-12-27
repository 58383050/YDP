use super::*;

fn original(site: &str, pid: &str, filename: &str) {
    let dir = seed();
    db(&dir)
        .execute(
            "UPDATE work_source SET source=?,source_pid=? WHERE work_id=1",
            (site, pid),
        )
        .unwrap();
    db(&dir)
        .execute("UPDATE artist_name SET name='Old:Name' WHERE id=1", [])
        .unwrap();
    saved(&dir, &format!("Old_Name/{filename}.png"));
}

fn first_party(site: &str, prefix: &str, account: &str) {
    original(
        site,
        &format!("{account}~post42!2"),
        &format!("{prefix} {account}~post42 p1 Old_Name"),
    );
    original(site, "9988", &format!("{prefix} 9988 p0 Old_Name"));
}

#[test]
fn twitter_preserves_the_account_and_defaults_to_page_zero() {
    first_party("TWITTER", "twitter", "acct");
}

#[test]
fn artstation_keeps_alphanumeric_post_keys() {
    first_party("ARTSTATION", "artstation", "acct");
}

#[test]
fn deviantart_keeps_the_author_scope() {
    first_party("DEVIANTART", "deviantart", "acct");
}

#[test]
fn newgrounds_preserves_the_gallery_owner() {
    first_party("NEWGROUNDS", "newgrounds", "acct");
}

#[test]
fn bilibili_keeps_numeric_account_prefixes() {
    first_party("BILIBILI", "bilibili", "0087");
}

#[test]
fn weibo_keeps_the_uid_separate_from_the_post_key() {
    first_party("WEIBO", "weibo", "123456");
}

#[test]
fn lofter_keeps_hyphens_in_blog_names() {
    first_party("LOFTER", "lofter", "ink-blue");
}

#[test]
fn tumblr_keeps_the_blog_scope_and_normalizes_the_page() {
    first_party("TUMBLR", "tumblr", "artist-blog");
}

#[test]
fn misskey_keeps_the_instance_in_the_account() {
    first_party("MISSKEY", "misskey", "ink@example.test");
}

#[test]
fn pawoo_keeps_the_account_handle() {
    first_party("PAWOO", "pawoo", "ink_5");
}

#[test]
fn skeb_keeps_the_creator_and_request_key() {
    first_party("SKEB", "skeb", "creator");
}

#[test]
fn bluesky_keeps_the_full_dotted_handle() {
    first_party("BLUESKY", "bluesky", "acct.bsky.social");
}

#[test]
fn pixiv_omits_site_prefix_and_keeps_the_sanitized_artist() {
    original("P", "810001", "810001 p0 Old_Name");
}

#[test]
fn explicit_first_image_and_unsuffixed_post_share_the_page_convention() {
    original("TWITTER", "9988!1", "twitter 9988 p0 Old_Name");
}

#[test]
fn two_digit_image_ordinal_is_converted_as_a_whole() {
    original("BLUESKY", "a.test~p!10", "bluesky a.test~p p9 Old_Name");
}
