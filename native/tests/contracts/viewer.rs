use super::*;
use serde_json::json;
use std::fs;

fn missing() -> TempDir {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(3,'Y','3','960x720',1);",
    );
    fs::remove_file(dir.path().join("covers/3.webp")).unwrap();
    dir
}

#[test]
fn a_clickable_missing_cover_opens_metadata_without_a_blocking_dialog() {
    let dir = missing();
    frame(
        dir.path(),
        &[
            "visible=暂无封面",
            "click=110,155",
            "visible=Y 3",
            "visible=960x720",
            "visible=暂无封面或本地原图",
            "visible=下载原图",
            "absent=跳过检索",
        ],
        &["detail=3 ", "panel=None", "visited=1 "],
    );
}

#[test]
fn a_missing_cover_does_not_displace_or_blank_the_next_preview() {
    let dir = missing();
    frame(
        dir.path(),
        &[
            "open",
            "visible=暂无封面或本地原图",
            "label=›",
            "visible=Y 4",
            "absent=暂无封面或本地原图",
            "absent=960x720",
            "label=‹",
            "visible=Y 3",
            "visible=暂无封面或本地原图",
        ],
        &["count=2 first=3 ", "detail=3 ", "visited=2 "],
    );
}

#[test]
fn the_source_link_still_works_on_a_placeholder_without_starting_a_download() {
    let dir = missing();
    frame(
        dir.path(),
        &[
            "open",
            "label=Y 3",
            "url=https://yande.re/post/show/3",
            "visible=1 / 2",
        ],
        &["detail=3 ", "visited=1 "],
    );
    assert_eq!(
        json(dir.path(), &["download", "panel"])["running"],
        json!([])
    );
}

#[test]
fn a_repaired_cover_replaces_the_placeholder_at_the_same_rank_on_reopen() {
    let dir = missing();
    frame(dir.path(), &["visible=暂无封面"], &["count=2 first=3 "]);
    fs::copy(
        dir.path().join("covers/7.webp"),
        dir.path().join("covers/3.webp"),
    )
    .unwrap();
    frame(
        dir.path(),
        &[
            "absent=暂无封面",
            "open",
            "visible=Y 3",
            "absent=暂无封面或本地原图",
        ],
        &["count=2 first=3 ", "painted=true detail=3 "],
    );
}

#[test]
fn closing_zoom_resets_rotation_for_the_clicked_download() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "open",
            "label=适应宽度",
            "label=旋转",
            "label=缩小",
            "absent=缩小",
            "label=下载原图",
            "visible=停止",
        ],
        &["detail=1 ", "visited=1 "],
    );
    let board = json(dir.path(), &["download", "panel"]);
    assert_eq!(board["running"][0]["angle"], 0);
    assert_eq!(board["running"][0]["workId"], 1);
}

// A split colour field makes clockwise direction observable even when a
// square preview has identical bounds at all four orientations.
pub(super) fn check_turns(root: &Path, source: &Path, (w,h): (u32,u32), open: &[&str]) {
    let left = [241u8, 13, 207];
    let right = [13u8, 241, 91];
    image::RgbImage::from_fn(w, h, |x,_| image::Rgb(if x < w/2 { left } else { right }))
        .save(source).unwrap();
    let original = fs::read(source).unwrap();
    let mut steps = vec!["render"];
    steps.extend_from_slice(open);
    for (turn, (dx,dy)) in [(1,0),(0,1),(-1,0),(0,-1),(1,0)].into_iter().enumerate() {
        run(root, &steps);
        let file = root.join("view.png");
        let pixels = image::open(&file).unwrap().into_rgb8();
        let center = |color: [u8;3]| {
            let (mut x,mut y,mut count) = (0i64,0i64,0i64);
            for (i,j,p) in pixels.enumerate_pixels() {
                if p.0.iter().zip(color).all(|(a,b)| a.abs_diff(b) <= 5) {
                    x += i64::from(i);
                    y += i64::from(j);
                    count += 1;
                }
            }
            assert!(count > 20, "turn {turn}: missing {color:?}");
            (x/count,y/count)
        };
        let (x,y) = center(left);
        let (u,v) = center(right);
        let along = (u-x)*dx + (v-y)*dy;
        let across = (u-x)*dy - (v-y)*dx;
        assert!(along > 2*across.abs(), "turn {turn}: ({x},{y}) -> ({u},{v})");
        assert_eq!(fs::read(source).unwrap(), original);
        fs::remove_file(file).unwrap();
        steps.push("label=旋转");
    }
}

#[test]
fn a_full_turn_keeps_the_original_cover_and_creates_no_sidecar_or_task() {
    let dir = sample();
    let path = dir.path().join("covers/1.webp");
    check_turns(dir.path(), &path, (192, 144), &["open", "visible=Y 1"]);
    let before = fs::read(&path).unwrap();
    frame(
        dir.path(),
        &[
            "open",
            "label=旋转",
            "label=旋转",
            "label=旋转",
            "label=旋转",
            "visible=Y 1",
            "visible=下载原图",
            "label=关闭",
        ],
        &["page=1/4 count=40 first=1 ", "visited=1 "],
    );
    assert_eq!(fs::read(&path).unwrap(), before);
    assert!(!path.with_added_extension("rot").exists());
    assert_eq!(
        json(dir.path(), &["download", "panel"])["running"],
        json!([])
    );
}

#[test]
fn page_fit_survives_a_keyboard_step_and_an_independent_wheel_step() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "open",
            "label=适应页面",
            "right",
            "visible=Y 2",
            "visible=缩小",
            "scroll=-120",
            "visible=Y 3",
            "visible=缩小",
            "label=缩小",
            "absent=缩小",
        ],
        &["detail=3 ", "visited=3 "],
    );
}

fn remap_next() -> TempDir {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "viewport=1200x2200",
            "settings",
            "label=快捷键",
            "label=ArrowRight",
            "visible=按下新组合键",
            "down",
            "absent=同一区域内的按键不能重复",
            "label=保存快捷键",
            "back",
        ],
        &["panel=None"],
    );
    dir
}

#[test]
fn a_saved_next_binding_works_in_preview_without_taking_over_the_page_editor() {
    let dir = remap_next();
    frame(
        dir.path(),
        &["open", "down", "visible=Y 2"],
        &["detail=2 ", "visited=2 "],
    );
    frame(
        dir.path(),
        &["click=162,25", "down"],
        &["page=2/4 count=40 first=41 ", "visited=0 "],
    );
}

#[test]
fn remapping_next_releases_the_old_key_and_keeps_the_fixed_letter_alias() {
    let dir = remap_next();
    frame(
        dir.path(),
        &["open", "right", "visible=1 / 40"],
        &["detail=1 ", "visited=1 "],
    );
    frame(
        dir.path(),
        &["open", "downloads", "visible=2 / 40"],
        &["detail=2 ", "panel=None"],
    );
}

#[test]
fn invalid_saved_tables_fall_back_as_a_unit_instead_of_partially_rebinding() {
    for raw in [r#"{"preview.next":"ArrowDown"}"#, "invalid-json"] {
        let dir = seeded(&format!(
            "INSERT INTO ui_pref(key,value) VALUES('waterfall_hotkeys','{raw}');"
        ));
        frame(
            dir.path(),
            &["open", "right", "visible=Y 2"],
            &["detail=2 ", "visited=2 "],
        );
        frame(
            dir.path(),
            &["open", "down", "visible=Y 1"],
            &["detail=1 ", "visited=1 "],
        );
    }
}
