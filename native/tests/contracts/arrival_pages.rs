//! docs/new-site-banner-selection-and-split-diagnostics-20261225.md §1.
//! tests/integration/waterfall/new-site-release.test.mjs
use super::paging::page;
use super::*;

const ENTER: &str = "label=只看新站";
const RETURN: &str = "label=返回全部";
const QUIET: &str = "absent=只看新站";

fn batch(n: u32) -> TempDir {
    seeded(&format!(
        "UPDATE crawl_work SET initial_site=1,released_at=100
        WHERE work_id BETWEEN 10 AND {};",
        n + 9
    ))
}

#[test]
fn every_card_in_exact_and_partial_pages_belongs_to_the_announced_batch() {
    for n in [39, 40, 41, 80, 81] {
        let d = batch(n);
        let banner = format!("visible=新站（Y）刚入流 {n} 张作品");
        let mut steps = vec![QUIET, "next", &banner, ENTER, "visible=仅看新站（Y）"];
        let ids: Vec<u32> = (10..10 + n).collect();
        for (i, chunk) in ids.chunks(40).enumerate() {
            page(&d, &steps, i + 1, ids.len().div_ceil(40), chunk);
            steps.push("next");
        }
    }
}

#[test]
fn returning_from_each_subset_page_restores_all_card_ids_and_commits_the_watermark() {
    for original in 2..=4 {
        let d = batch(81);
        let mut actions = vec!["next"; original - 1];
        actions.push(ENTER);
        actions.extend(vec!["next"; original - 2]);
        actions.extend([RETURN, QUIET]);
        let first = (original as u32 - 1) * 40 + 1;
        page(
            &d,
            &actions,
            original,
            4,
            &(first..first + 40).collect::<Vec<_>>(),
        );
        frame(
            d.path(),
            &["next", QUIET, "artists", "absent=Y +81"],
            &["page=2/4 "],
        );
        inject(
            d.path(),
            "UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=91;
            UPDATE crawl_work SET initial_site=1,released_at=101 WHERE work_id=92;",
        );
        page(
            &d,
            &["next", "visible=新站（Y）刚入流 1 张作品", ENTER],
            1,
            1,
            &[92],
        );
    }
}

#[test]
fn repeated_sources_and_an_ordinary_first_release_do_not_inflate_the_badge_or_subset() {
    let d = batch(2);
    inject(
        d.path(),
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,
        release_state,initial_site,released_at) VALUES
        (1,'D',10,1,2,'released',1,120),(1,'P',11,1,2,'partial_released',1,121),
        (1,'D',12,1,2,'released',1,122);",
    );
    // Five initial-site records, including repeated works and an ordinary debut.
    let mut probes = vec!["artists".to_owned()];
    for source in ["Y", "P", "D", "新站"] {
        for count in 0..=5 {
            let check = if (source, count) == ("Y", 2) { "unique" } else { "absent" };
            probes.push(format!("{check}={source} +{count}"));
        }
    }
    frame(d.path(), &probes.iter().map(String::as_str).collect::<Vec<_>>(),
        &["artist=Studio 01 "]);
    page(
        &d,
        &["next", "visible=新站（Y）刚入流 2 张作品", ENTER],
        1,
        1,
        &[10, 11],
    );
    frame(d.path(), &["next", "label=显示全部", QUIET], &["page=2/4 "]);
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=101 WHERE work_id=13;",
    );
    page(&d, &["next", ENTER], 1, 1, &[13]);
}
