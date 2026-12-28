use super::*;

fn page(root: &Path, number: usize, total: usize, expected: &[u32]) {
    let mut args = vec!["headless"];
    args.extend(std::iter::repeat_n("next", number - 1));
    args.push("geometry");
    let log = run(root, &args);
    let frame = log.lines().rev().find(|s| s.starts_with("peak=")).unwrap();
    let summary = format!(
        "page={number}/{total} count={} first={} painted=true",
        expected.len(), expected[0]
    );
    assert!(frame.contains(&summary), "expected {summary} in {frame}");
    let ids: Vec<u32> = log
        .lines()
        .filter_map(|s| s.strip_prefix("card="))
        .map(|s| s.split_whitespace().next().unwrap().parse().unwrap())
        .collect();
    assert_eq!(ids, expected, "{frame}");
}

// N4
#[test]
fn clustered_peers_appear_only_on_the_page_that_received_the_group() {
    let d = sample();
    inject(
        d.path(),
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
         VALUES(2,1,1,40);
         INSERT INTO similarity_cluster_member(cluster_id,work_id)
         VALUES(2,40),(2,80),(2,100);",
    );
    let second: Vec<_> = [40, 80, 100].into_iter().chain(41..=77).collect();
    let third: Vec<_> = (78..=79).chain(81..=99).chain(101..=119).collect();
    page(d.path(), 1, 5, &(1..=39).collect::<Vec<_>>());
    page(d.path(), 2, 5, &second);
    page(d.path(), 3, 5, &third);
    page(d.path(), 4, 5, &(120..=159).collect::<Vec<_>>());
    page(d.path(), 5, 5, &[160]);
}

// N8
#[test]
fn invalid_paste_preserves_a_selected_unsubmitted_target() {
    let d = sample();
    for invalid in ["paste=+1", "paste=1.0", "paste=1e1", "paste=４", "paste=4 "] {
        let frame = gui(
            d.path(),
            &[
                "next", "click=162,25", "select-all", "paste=3", "visible=3",
                "select-all", invalid, "visible=3", "open", "visible=3",
            ],
        );
        assert!(frame.contains("page=3/4 count=40 first=81 "), "{invalid} {frame}");
        assert!(frame.contains("visited=0 "), "{invalid} {frame}");
    }
}

// N9
#[test]
fn tied_dates_preserve_the_full_order_on_both_sides_of_the_cut() {
    let d = sample();
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>43;
         UPDATE work_source SET posted_at=39 WHERE work_id>=39;",
    );
    page(d.path(), 1, 2, &(1..=40).collect::<Vec<_>>());
    page(d.path(), 2, 2, &[41, 42, 43]);
}

// N10
#[test]
fn page_editor_accepts_a_fresh_down_press_after_repeat_and_release() {
    let d = sample();
    let frame = gui(
        d.path(),
        &[
            "next", "click=162,25", "select-all", "hold-down", "visible=3",
            "down", "visible=3", "down", "visible=4",
        ],
    );
    assert!(frame.contains("page=4/4 count=40 first=121 "), "{frame}");
    assert!(frame.contains("visited=0 "), "{frame}");
}

// N21
#[test]
fn abandoning_a_conflicting_swap_keeps_both_preview_keys_in_the_same_session() {
    let d = sample();
    let frame = gui(
        d.path(),
        &[
            "viewport=1200x2200",
            "settings",
            "label=快捷键",
            "label=ArrowLeft",
            "right",
            "visible=同一区域内的按键不能重复",
            "absent=保存快捷键",
            "back",
            "open",
            "label=›",
            "visible=Y 2",
            "idle",
            "left",
            "visible=1 / 40",
            "idle",
            "right",
            "visible=2 / 40",
            "idle",
            "right",
            "visible=3 / 40",
        ],
    );
    assert!(frame.contains("detail=3 "), "{frame}");
    assert!(frame.contains("panel=None"), "{frame}");
}

// N22
#[test]
fn losing_the_last_eligible_version_removes_only_its_card_from_the_tail() {
    let d = sample();
    inject(
        d.path(),
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
           '{"enabled":true,"root":{"kind":"group","op":"and","children":[
           {"kind":"group","op":"or","children":[
           {"kind":"cmp","axis":"width","op":"gte","value":1700},
           {"kind":"cmp","axis":"height","op":"gte","value":1700}]},
           {"kind":"cmp","axis":"width","op":"gte","value":770},
           {"kind":"cmp","axis":"height","op":"gte","value":770}]}}');
           INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
           SELECT work_id,source,source_pid,
             CASE work_id WHEN 1 THEN '769x' WHEN 41 THEN '2000x769' ELSE '1700x770' END,1
           FROM work_source WHERE work_id<=43;
           INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
           VALUES(41,'Y','41','770x1700',2);"#,
    );
    page(d.path(), 2, 2, &[41, 42, 43]);
    let frame = gui(d.path(), &["next", "open", "visible=770x1700", "absent=2000x769"]);
    assert!(frame.contains("detail=41 "), "{frame}");
    inject(
        d.path(),
        "UPDATE work_version SET resolution='769x1700' WHERE work_id=41 AND created_at=2;",
    );
    page(d.path(), 2, 2, &[42, 43]);
}

// N24
#[test]
fn height_alone_excludes_a_wide_card_until_it_reaches_the_minimum() {
    let d = sample();
    inject(
        d.path(),
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4,5);
           INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
           '{"enabled":true,"root":{"kind":"group","op":"and","children":[
           {"kind":"cmp","axis":"width","op":"gte","value":770},
           {"kind":"cmp","axis":"height","op":"gte","value":770}]}}');
           INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) VALUES
           (3,'Y','3','1700x769',1),(4,'Y','4','770x1700',1),(5,'Y','5','1700x770',1);"#,
    );
    page(d.path(), 1, 1, &[4, 5]);
    inject(d.path(), "UPDATE work_version SET resolution='1700x770' WHERE work_id=3;");
    page(d.path(), 1, 1, &[3, 4, 5]);
}
