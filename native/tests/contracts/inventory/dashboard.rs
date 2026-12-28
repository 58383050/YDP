use super::*;

const DASH: &str = "click=988,32";
const RUN: &str = "visible=抓取 / 继续";
const SCAN: &str = "visible=完整重扫";
const JOB: &str = "visible=目录任务";
const PAGE: &str = "visible=40 Posts - Page [";
const LIST: &str = "visible=异常筛选";
const EMPTY: &str = "visible=暂无下载任务";
const NO_MENU: &str = "absent=主导航";
const STAY: &str = "label=继续浏览";
const DATA: &str = "visible=数据管理";
const TASK: &str = operations::TASK;
const ATTENTION: &str = "visible=-   failed_retryable   1 项   失败 3 次";
const NO_BATCH: &str = "absent=本批次成果";

// The later dashboard cover-retention contract has no separate matrix row.
// Compare settled frames in one process, after the top strip has returned.
#[test]
fn scrolled_covers_survive_both_dashboard_exits_without_reupload() {
    let dir = sample();
    let log = run(dir.path(), &[
        "headless", "viewport=1200x440", "next", "hover=500,300", "scroll=-600",
        "hover=988,4", "idle", PAGE, "geometry",
        DASH, "label=抓取任务", JOB, DASH, PAGE, "geometry",
        DASH, "label=抓取任务", JOB, "back", PAGE, "geometry",
    ]);
    retained_covers(&log, 2);
}

fn visible_cards(frame: &str) -> Vec<super::super::layout::Card> {
    let (line, cards) = super::super::layout::read_geometry(frame);
    let offset = super::super::live_view::offset(&line);
    // The 440 px viewport has a 64 px navigation strip and 8 px content padding.
    let visible: Vec<_> = cards.into_iter().filter(|c|
        c.y + c.h >= offset - 8. && c.y <= offset + 368.
    ).collect();
    assert!(!visible.is_empty() && visible.iter().all(|c| (41..=80).contains(&c.id)));
    assert!(line.split_whitespace().any(|s| s == format!("visible={}", visible.len())), "{line}");
    visible
}

// Render exports only the last frame. Replay each prefix in a fresh library
// with an identifiable color for every work, including both routes back.
#[test]
fn dashboard_exits_restore_the_image_of_each_visible_work() {
    let mut steps = vec!["render", "viewport=1200x440", "next", "hover=500,300",
        "scroll=-600", "hover=988,4", "idle", PAGE];
    let mut baseline = None;
    for exit in [None, Some(DASH), Some("back")] {
        if let Some(exit) = exit {
            steps.extend([DASH, "label=抓取任务", JOB, exit, PAGE]);
        }
        let dir = sample();
        let color = |id: u32| image::Rgb([id as u8 * 3, 211u8, 37u8]);
        for id in 41..=80 {
            image::RgbImage::from_pixel(192, 240, color(id))
                .save(dir.path().join(format!("covers/{id}.webp"))).unwrap();
        }
        steps.push("geometry");
        let log = run(dir.path(), &steps);
        steps.pop();
        let cards = visible_cards(&log);
        let scroll = super::super::live_view::offset(
            log.lines().rev().find(|l| l.starts_with("peak=")).unwrap()
        );
        let pixels = image::open(dir.path().join("view.png")).unwrap().into_rgb8();
        let mut samples = Vec::new();
        for card in cards {
            let x = 8. + card.x + card.w / 2.;
            let top = 72. + card.y - scroll;
            let y = (top.max(64.) + (top + card.h).min(440.)) / 2.;
            let pixel = *pixels.get_pixel(x as u32, y as u32);
            assert_eq!(pixel, color(card.id), "{exit:?} {card:?}");
            samples.push((card.id, pixel));
        }
        if let Some(before) = &baseline {
            assert_eq!(&samples, before, "{exit:?}");
        } else {
            baseline = Some(samples);
        }
    }
}

fn retained_covers(log: &str, expected_returns: usize) {
    use super::super::live_view::offset;

    let frames: Vec<_> = log.lines().filter(|line| line.starts_with("peak=")).collect();
    let uploads = |line: &str| {
        line.split_whitespace().find_map(|s| s.strip_prefix("uploads="))
            .unwrap().parse::<usize>().unwrap()
    };
    let before = frames.windows(2)
        .find(|pair| pair[0].contains("panel=None") && pair[1].contains("panel=Some(Crawl)"))
        .unwrap_or_else(|| panic!("no dashboard entry: {log}"))[0];
    assert!(offset(before) > 500. && uploads(before) > 0, "{log}");
    let mut returns = 0;
    for pair in frames.windows(2) {
        if pair[0].contains("panel=Some(Crawl)") && pair[1].contains("panel=None") {
            let after = pair[1];
            assert!(after.contains("page=2/4 count=40 first=41 painted=true"), "{log}");
            assert!((offset(after) - offset(before)).abs() < 80., "{log}");
            assert_eq!(uploads(after), uploads(before), "{log}");
            returns += 1;
        }
    }
    assert_eq!(returns, expected_returns, "{log}");
    let views: Vec<_> = log.split("peak=").skip(1)
        .filter(|s| s.contains("card="))
        .map(|s| visible_cards(&format!("peak={s}"))).collect();
    assert_eq!(views.len(), expected_returns + 1, "{log}");
    for view in &views[1..] {
        assert_eq!(view, &views[0], "{log}");
    }
}

#[test]
fn scrolled_page_keeps_textures_during_two_site_rescan() {
    rescan_returns(&["back", DASH]);
}

screens! {
    seven_targets, "EA-266-05", "",
    [PAGE,"click=900,32",LIST,"back","click=944,32",EMPTY,"back",DASH,"label=抓取任务", JOB,"back","click=1032,32","click=1076,32","click=1120,32",DATA,"back","click=1164,32",STAY], "panel=None fullscreen=true";
    global_order_after_close, "EA-269-04", "",
    [DASH,"label=抓取任务", SCAN,"back",PAGE,"absent=抓取任务","absent=运行状态","click=900,32",LIST,"back","click=944,32",EMPTY,"back",DASH,"label=抓取任务", RUN], "panel=Some(Crawl)";
    dark_global_targets, "EA-269-06", "",
    ["theme","next",DASH,"label=抓取任务", JOB,"back","click=1120,32",DATA,"back","click=1164,32",STAY], "page=2/4 count=40 first=41 ";
    split_from_top, "EA-270-03", "",
    ["next",PAGE,"absent=端口监控","absent=抓取成果",DASH,"label=抓取任务", SCAN,"back","click=1032,32","click=1076,32","click=1120,32",DATA,"back","click=1164,32",STAY], "theme=dark ";
    exit_remains_last, "EA-270-06", "",
    ["click=900,32",LIST,"back","click=944,32",EMPTY,"back",DASH,"label=抓取任务", RUN,"back","click=1164,32",STAY,PAGE], "panel=None";
    settings_not_status, "EA-271-05", "",
    ["theme",DASH,"label=抓取任务", JOB,"back","click=1120,32",DATA,"absent=抓取成果","back","click=1164,32",STAY], "theme=dark ";
    local_switches_only, "EA-275-02", "",
    ["hover=1,245","idle",NO_MENU,PAGE,"absent=端口监控","absent=运行状态",DASH,"label=抓取任务", JOB,NO_MENU,"back",PAGE], "panel=None";
    no_left_rail_on_reopen, "EA-276-03", "",
    [DASH,"label=抓取任务", RUN,"back","next","hover=1,200","idle",NO_MENU,DASH,"label=抓取任务", SCAN,NO_MENU,"back","absent=抓取成果"], "page=2/4 count=40 first=41 ";
    dashboard_returns_to_detail, "EA-277-06", "",
    ["next","click=900,32",LIST,"back","click=944,32",EMPTY,"back",DASH,"label=抓取任务", JOB,DASH,PAGE,"open","visible=Y 41","back",DASH,"label=抓取任务", RUN,"back",PAGE,
     // Escape restores focus to the dashboard button. Click the first cover on page two.
     "click=110,155","visible=Y 41"], "detail=41 ";
    unchanged_global_entry, "EA-289-06", "",
    ["next","click=900,32",LIST,"back",DASH,"label=抓取任务", JOB,"back","absent=抓取任务","absent=抓取成果","click=944,32",EMPTY], "panel=Some(Downloads)";
    no_renamed_tabs, "EA-269-01", TASK,
    ["crawl",ATTENTION,"absent=网络监控","absent=任务进度","absent=收录成果","absent=程序状态"], "panel=Some(Crawl)";
    health_is_separate, "EA-269-03", TASK,
    ["crawl",ATTENTION,"absent=本地存储","absent=后台运行健康","absent=封面缓存容量",NO_BATCH], "panel=Some(Crawl)";
    history_is_not_global, "EA-270-02", TASK,
    ["theme","crawl",ATTENTION,"absent=全局抓取历史",NO_BATCH,"absent=当前批次成果"], "theme=dark ";
    jobs_not_port_cards, "EA-266-02", TASK,
    ["next","crawl",ATTENTION,"absent=Pixiv 端口监控","absent=整批次成果","absent=后台运行健康","back"], "page=2/4 count=40 first=41 ";
    no_cover_summary, "EA-268-04", TASK,
    ["crawl",ATTENTION,"absent=封面缓存","absent=Pixiv 信息缓存","absent=缓存命中率"], "panel=Some(Crawl)";
    no_mixed_statistics, "EA-274-05", TASK,
    [DASH,ATTENTION,NO_BATCH,"absent=完整收录作品","absent=缓存容量","back",PAGE], "panel=None";
    scoped_on_reentry, "EA-275-06", TASK,
    ["crawl",ATTENTION,"back","downloads",EMPTY,"back",DASH,ATTENTION,NO_BATCH,"absent=全局抓取历史"], "panel=Some(Crawl)";
    concise_state, "EA-264-01", TASK,
    [DASH,"label=抓取任务", JOB,RUN,SCAN,ATTENTION,"absent=detail_json","absent=progress_json","absent=last_error"], "panel=Some(Crawl)";
}

// Repeated exits in a single session must not accumulate cover uploads or requests.
#[test]
fn alternating_exits_keep_the_scrolled_gallery_and_request_history() {
    let dir = sample();
    let root = dir.path();
    let before = json(root, &["review", "diagnostics"]);
    let mut actions = vec![
        "headless", "viewport=1200x440", "next", "hover=500,300", "scroll=-600",
        "hover=988,4", "idle", PAGE, "geometry",
    ];
    for exit in [DASH, "back", DASH, "back", DASH, "back"] {
        actions.extend([DASH, "label=抓取任务", JOB, exit, PAGE, "geometry", "idle"]);
    }
    let log = run(root, &actions);
    retained_covers(&log, 6);
    assert_eq!(json(root, &["review", "diagnostics"]), before);
}

#[test]
fn repeated_dashboard_returns_during_rescan_keep_covers_and_single_requests() {
    rescan_returns(&["back", DASH, "back", DASH, "back", DASH]);
}

fn rescan_returns(exits: &[&str]) {
    use super::super::{catalog_restart::library, transport};

    let dir = library();
    let paths = transport::observe(
        |_, _| (200, b"[]".to_vec()),
        |port| {
            let route = format!("local:{port}");
            let mut actions = vec![
                "headless", "viewport=1200x440", "next", "hover=500,300", "scroll=-600",
                "hover=988,4", "idle", PAGE, "geometry",
            ];
            for &exit in exits {
                actions.extend([DASH, "label=抓取任务", JOB, exit, PAGE, "geometry"]);
            }
            actions.extend(["--crawl", "rescan", "textures", &route, "4", "11", "12"]);
            retained_covers(&run(dir.path(), &actions), exits.len());
        },
    );
    assert_eq!(paths.len(), 2);
    for prefix in ["/post.json?", "/posts.json?"] {
        assert_eq!(paths.iter().filter(|p| p.starts_with(prefix)).count(), 1);
    }
}
