use super::*;
use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};

const INITIAL: &str = "UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=45;";
const MORE: &str = "UPDATE crawl_work SET initial_site=1,released_at=200 WHERE work_id=46;";

// Keep the older reader alive with its actual painted snapshot. No clock sleeps.
fn during_view(
    dir: &TempDir,
    subset: bool,
    concurrent: impl FnOnce(&Path, &mut dyn FnMut(&[&str])),
) {
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_r275-lab"));
    cmd.current_dir(dir.path())
        .args(["headless", "next", "visible=只看新站"]);
    if subset {
        cmd.args([
            "label=只看新站",
            "visible=返回全部",
            "checkpoint",
            "label=返回全部",
        ]);
    } else {
        cmd.args(["checkpoint", "label=显示全部"]);
    }
    let mut reader = cmd
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut output = BufReader::new(reader.stdout.take().unwrap());
    let mut checkpoint = || {
        let mut last = String::new();
        loop {
            let mut line = String::new();
            assert_ne!(
                output.read_line(&mut line).unwrap(),
                0,
                "reader exited before checkpoint"
            );
            if line.trim() == "checkpoint" {
                return last;
            }
            if line.starts_with("peak=") {
                last = line;
            }
        }
    };
    checkpoint();
    concurrent(dir.path(), &mut |steps| {
        writeln!(
            reader.stdin.as_mut().unwrap(),
            "{}",
            serde_json::to_string(steps).unwrap()
        )
        .unwrap();
        let last = checkpoint();
        assert!(last.contains("page=2/4 "), "{last}");
    });
    writeln!(reader.stdin.take().unwrap(), "continue").unwrap();
    let final_frame = output
        .lines()
        .map(Result::unwrap)
        .filter(|s| s.starts_with("peak="))
        .last()
        .unwrap();
    assert!(reader.wait().unwrap().success());
    assert!(final_frame.contains("page=2/4 "), "{final_frame}");
}

fn remaining(root: &Path, work: u32) {
    frame(
        root,
        &["next", "visible=新站（Y）刚入流 1 张作品", "label=只看新站"],
        &[&format!("count=1 first={work} ")],
    );
}

#[test]
fn returning_from_an_open_subset_never_consumes_a_concurrent_release() {
    let d = seeded(INITIAL);
    during_view(&d, true, |root, _| inject(root, MORE));
    remaining(d.path(), 46);
}

#[test]
fn dismissing_an_old_banner_uses_its_painted_timestamp() {
    let d = seeded(INITIAL);
    during_view(&d, false, |root, _| inject(root, MORE));
    remaining(d.path(), 46);
}

#[test]
fn an_older_reader_finishing_last_cannot_move_the_watermark_backwards() {
    let d = seeded(INITIAL);
    during_view(&d, true, |root, other| {
        inject(root, MORE);
        other(&["next", "visible=新站（Y）刚入流 2 张作品", "label=显示全部"]);
    });
    frame(d.path(), &["next", "absent=只看新站"], &["page=2/4 "]);
}

#[test]
fn a_third_batch_remains_visible_after_out_of_order_confirmations() {
    let d = seeded(INITIAL);
    during_view(&d, false, |root, other| {
        inject(root, MORE);
        other(&["next", "label=只看新站", "label=返回全部"]);
        inject(
            root,
            "UPDATE crawl_work SET initial_site=1,released_at=201 WHERE work_id=47;",
        );
    });
    remaining(d.path(), 47);
}

#[test]
fn concurrent_acknowledgements_of_the_same_snapshot_are_idempotent() {
    let d = seeded(INITIAL);
    during_view(&d, true, |_, other| {
        other(&["next", "label=显示全部"]);
    });
    frame(d.path(), &["next", "absent=只看新站"], &["page=2/4 "]);
    inject(d.path(), MORE);
    remaining(d.path(), 46);
}

#[test]
fn an_equal_timestamp_is_inside_the_confirmed_batch() {
    let d = seeded(INITIAL);
    during_view(&d, false, |root, _| {
        inject(
            root,
            "UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=46;",
        )
    });
    frame(d.path(), &["next", "absent=只看新站"], &["page=2/4 "]);
}

#[test]
fn a_second_window_reading_the_banner_does_not_acknowledge_newer_work() {
    let d = seeded(INITIAL);
    during_view(&d, true, |root, other| {
        inject(root, MORE);
        other(&["next", "visible=新站（Y）刚入流 2 张作品"]);
    });
    remaining(d.path(), 46);
}

#[test]
fn later_window_sees_the_intermediate_receipt_before_the_old_reader_returns() {
    let d = seeded(INITIAL);
    during_view(&d, true, |root, other| {
        other(&["next", "label=显示全部"]);
        inject(root, MORE);
        other(&["next", "visible=新站（Y）刚入流 1 张作品", "label=显示全部"]);
    });
    frame(d.path(), &["next", "absent=只看新站"], &["page=2/4 "]);
}

#[test]
fn acknowledgement_on_both_paths_does_not_consume_a_later_arrival() {
    let d = seeded(INITIAL);
    during_view(&d, false, |root, other| {
        other(&["next", "label=只看新站", "label=返回全部"]);
        inject(root, MORE);
    });
    remaining(d.path(), 46);
}
