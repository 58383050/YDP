//! Drive one live view across committed participation changes. Synchronize on
//! painted labels, never on guessed worker completion times.
use crate::desktop_fixture::sample;
use rusqlite::Connection;
use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};

const ADD: &str = "INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
    VALUES('native/live',2,'Y',1),('native/live',3,'D',2)";
const LOSE: &str = "DELETE FROM crawl_participation WHERE artist_id=2;
    UPDATE artist_name SET name='Birch' WHERE artist_id=3";
const RESTORE: &str = "INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
    VALUES('native/live',2,'Y',3)";

fn live(phases: &[(&str, &[&str])]) {
    let dir = sample();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
        VALUES(25,'native/live','incremental','running',9999999999999);
        INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed'),(4,'confirmed'),(5,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Ash','current'),(3,'Beech','current'),(4,'Cedar','current'),(5,'Elm','current')").unwrap();
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_r275-lab"));
    cmd.current_dir(dir.path())
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .args([
            "headless",
            "viewport=1200x1600",
            "crawl",
            "label=抓取成果",
            "wait-visible=本批次没有匹配的画师",
            "absent=Ash已加入",
            "hover=1,1",
        ]);
    for (_, steps) in phases {
        cmd.arg("checkpoint").args(*steps);
    }
    let mut child = cmd.spawn().unwrap();
    let mut out = BufReader::new(child.stdout.take().unwrap());
    let mut line = String::new();
    for (sql, steps) in phases {
        loop {
            line.clear();
            assert_ne!(
                out.read_line(&mut line).unwrap(),
                0,
                "stopped before {steps:?}"
            );
            if line.trim() == "checkpoint" {
                break;
            }
        }
        db.execute_batch(sql).unwrap();
        writeln!(child.stdin.as_mut().unwrap(), "continue").unwrap();
    }
    let last = out
        .lines()
        .map(Result::unwrap)
        .filter(|s| s.starts_with("peak="))
        .last()
        .unwrap();
    assert!(child.wait().unwrap().success(), "{last}");
    assert!(
        last.contains("panel=Some(Crawl)") && last.contains("page=1/4 count=40 "),
        "{last}"
    );
    assert_eq!(
        db.query_row("SELECT count(*) FROM artist_selection", [], |r| r
            .get::<_, i64>(0))
            .unwrap(),
        1
    );
}

const PAIR: &[&str] = &[
    "wait-visible=Beech已加入",
    "advance-ms=180",
    "visible=抓取来源|Ash已加入|Beech已加入|Ash|Beech",
    "absent=Cedar已加入",
    "unique=Ash已加入",
];
const FAILURE: &[&str] = &[
    "wait-visible=Birch",
    "absent=Ash",
    "label=Ash已加入",
    "hover=1,1",
    "unique=该画师暂不可定位",
    "absent=Ash已加入",
    "visible=该画师暂不可定位|Birch",
    "absent=关闭通知",
    "absent=确定",
    "absent=×",
    "url=",
];

#[test]
fn stale_target_retries_same_identity_without_a_second_notice() {
    live(&[
        (ADD, PAIR),
        (LOSE, FAILURE),
        (
            RESTORE,
            &[
                "wait-visible=Ash",
                "unique=该画师暂不可定位",
                "absent=Ash已加入",
                "label=该画师暂不可定位",
                "absent=该画师暂不可定位",
                "visible=Ash|Birch",
                "visible=全部来源",
                "absent=YID",
                "absent=DID",
                "url=",
            ],
        ),
    ]);
}

#[test]
fn repeated_failures_do_not_replenish_five_seconds() {
    live(&[
        (ADD, PAIR),
        (LOSE, FAILURE),
        (
            "",
            &[
                "advance-ms=2200",
                "label=该画师暂不可定位",
                "hover=1,1",
                "unique=该画师暂不可定位",
                "advance-ms=3000",
                "absent=该画师暂不可定位",
                "absent=Ash已加入",
                "visible=Birch",
            ],
        ),
    ]);
}

#[test]
fn filter_discards_failure_and_reset_never_replays_it() {
    live(&[
        (ADD, PAIR),
        (LOSE, FAILURE),
        (
            "",
            &[
                "label=D",
                "visible=Birch",
                "absent=该画师暂不可定位",
                "label=全部来源",
                "visible=Birch",
                "absent=该画师暂不可定位",
                "absent=Ash已加入",
            ],
        ),
    ]);
}

#[test]
fn hover_pauses_only_one_owner_and_leaving_resumes_the_remaining_time() {
    live(&[
        (ADD, PAIR),
        (
            "",
            &[
                "hover-label=Ash已加入",
                "advance-ms=5200",
                "visible=Ash已加入",
                "absent=Beech已加入",
                "hover=1,1",
                "advance-ms=3400",
                "visible=Ash已加入",
                "advance-ms=1700",
                "absent=Ash已加入",
                "visible=Ash|Beech",
            ],
        ),
    ]);
}

#[test]
fn fourth_owner_waits_for_visible_space_and_scroll_preserves_order() {
    live(&[
        (ADD, PAIR),
        (
            "INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
        VALUES('native/live',4,'Y',3),('native/live',5,'D',4)",
            &[
                "wait-visible=Cedar已加入",
                "advance-ms=180",
                "visible=Ash已加入|Beech已加入|Cedar已加入",
                "absent=Elm已加入",
                "hover-label=Beech已加入",
                "scroll=-60",
                "visible=Beech已加入|Cedar已加入|Elm已加入",
                "hover=1,1",
                "advance-ms=5300",
                "absent=Elm已加入",
                "visible=Ash|Beech|Cedar|Elm",
            ],
        ),
    ]);
}

#[test]
fn removal_closes_gap_and_navigation_clears_instead_of_replaying() {
    live(&[
        (ADD, PAIR),
        (
            "",
            &[
                "label=Ash已加入",
                "advance-ms=180",
                "absent=Ash已加入",
                "visible=抓取来源|Beech已加入|Ash|Beech",
                "label=运行状态",
                "absent=Beech已加入",
                "label=抓取成果",
                "wait-visible=Beech",
                "absent=Beech已加入",
                "absent=Ash已加入",
            ],
        ),
    ]);
}
