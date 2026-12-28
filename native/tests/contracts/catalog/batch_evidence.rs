use super::super::transport;
use super::admissions::records;
use super::*;
use serde_json::json;

// A list is evidence of IDs only. Reject a malformed detail response
// atomically, then accept exactly the requested works on retry. Inspect
// the portable output after each step, including a second desktop session.
fn evidence(ea: &str, pages: Option<i64>, other: i64, wide: bool, fault: &str) {
    let dir = library();
    let root = dir.path();
    inject(root, "UPDATE account SET first_full_done=0 WHERE id=5;");
    let mut valid = json!({"error":false,"body":{"works":{
        "901":{"id":"901","userId":"77","tags":["sky"]},
        "902":{"id":"902","userId":"77","tags":["leaf"],"pageCount":other}
    }}});
    if let Some(n) = pages {
        valid["body"]["works"]["901"]["pageCount"] = json!(n);
    }
    let mut bad = valid.clone();
    bad["body"]["works"]["902"][fault] = match fault {
        "userId" => json!("78"),
        "tags" => json!([false]),
        _ => unreachable!(),
    };
    let paths = transport::observe(move |i,_| {
        let body = match i {
            0 => json!({"error":false,"body":{"illusts":{"901":{},"902":{}},"manga":{"901":{}}}}),
            1 => bad.clone(),
            _ => valid.clone(),
        };
        (200, body.to_string().into_bytes())
    }, |port| {
        let endpoint = format!("local:{port}");
        let step = || json(root, &["crawl","rescan","history",&endpoint,"1","5","5"]);
        let list = step();
        let first = &list["tasks"][0];
        assert_eq!(first["last"]["count"], 0, "{ea}");
        assert_eq!(first["status"], "queued", "{ea}");
        assert!(records(root, "history").is_empty(), "{ea}");
        let error = step();
        let stalled = &error["tasks"][0];
        assert_eq!(stalled["last"]["result"], "invalid_catalog", "{ea}");
        assert!(stalled["last"].get("count").is_none(), "{ea}");
        assert!(records(root, "history").is_empty(), "{ea}");
        let screen = if wide { "viewport=1500x960" } else { "viewport=850x900" };
        let failed = gui(root, &[screen, "crawl",
            "visible=P   failed_retryable   1 项   失败 1 次",
            "absent=最近核实","absent=完整收录作品 0","absent=已全部收录","back"]);
        assert!(failed.contains("panel=None"), "{ea} {failed}");
        assert_eq!(monitor(root), error, "{ea}");
        let success = step();
        let done = &success["tasks"][0];
        assert_eq!(done["task"], first["task"], "{ea}");
        assert_eq!(done["artist"], 1, "{ea}");
        assert_eq!(done["requests"], 3, "{ea}");
        assert_eq!(done["last"]["count"], 2, "{ea}");
        assert_eq!(done["status"], "done", "{ea}");
        let output = records(root,"history");
        assert_eq!(output.len(), 2, "{ea}");
        assert_ne!(output[0].2, output[1].2, "{ea}");
        for ((site,owner,_,count,state), expected) in output.iter().zip([pages,Some(other)]) {
            assert_eq!((site.as_str(),*owner,*count,state.as_str()),
                ("P",1,expected,"candidate"), "{ea}");
        }
        let diagnostics = || json(root, &["review","diagnostics"])["requests"].take();
        let log = diagnostics();
        assert_eq!(log.as_array().unwrap().len(), 3, "{ea}");
        for (index, task) in [done,stalled,first].iter().enumerate() {
            assert_eq!(log[index]["ts"], task["last"]["end"], "{ea}");
            assert_eq!(log[index]["taskId"], first["task"], "{ea}");
        }
        let after = gui(root, &[screen,"theme","next","crawl",
            "visible=P   done   1 项   失败 0 次","absent=最近核实",
            "absent=刚刚核实","absent=已全部收录","idle","back","open","visible=Y 41"]);
        assert!(after.contains("detail=41 "), "{ea} {after}");
        assert_eq!(monitor(root), success, "{ea}");
        assert_eq!(step(), success, "{ea}");
        assert_eq!(diagnostics(), log, "{ea}");
        assert_eq!(records(root,"history"), output, "{ea}");
        assert!(records(root,"unknown").is_empty(), "{ea}");
        if !wide && let Some(n @ 10_000_000..) = pages {
            // Candidate pages are not released works. Exercise the long integer
            // separately as a known failure count, which the monitor does expose.
            let absent = format!("absent={n} 个");
            gui(root, &[screen, "crawl", "label=抓取成果", "visible=当前批次总览",
                "visible=待核实", "visible=新收录图片页", "visible=0 个",
                "visible=完整收录作品", "visible=部分收录作品", &absent]);
            let fixture = seeded(&format!(
                "INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,fail_count)
                 VALUES(73,1,1,'failed_retryable',1,7,{n});"
            ));
            let exact = format!("unique=-   failed_retryable   1 项   失败 {n} 次");
            gui(fixture.path(), &[screen, "crawl", &exact, "label=抓取任务", &exact]);
        }
    });
    assert_eq!(paths.len(), 3, "{ea} {paths:?}");
    assert_eq!(paths[0], "/ajax/user/77/profile/all", "{ea}");
    assert_eq!(paths[1], paths[2], "{ea}");
    assert_eq!(paths[1].matches("ids%5B%5D=").count(), 2, "{ea}");
}

macro_rules! receipts {
    ($($case:ident, $ea:literal, $n:expr, $other:literal, $wide:literal, $fault:literal;)+) => {$(
        #[test]
        fn $case() {
            eprintln!("{}", $ea);
            evidence($ea, $n, $other, $wide, $fault);
        }
    )+};
}

receipts! {
    round_inputs, "EA-321-01", Some(2), 4, true, "tags";
    verified_counts_only, "EA-322-01", None, 5, false, "userId";
    retained_unknown, "EA-322-03", None, 6, true, "tags";
    raw_round_details, "EA-323-04", Some(10), 2, false, "tags";
    example_not_a_default, "EA-324-02", None, 42, false, "userId";
    keep_retry_steps, "EA-324-05", None, 8, false, "tags";
    complete_records, "EA-325-01", Some(8), 3, true, "userId";
    remaining_detail, "EA-325-03", Some(12), 4, false, "tags";
    preserve_recovery, "EA-335-04", Some(4), 2, true, "userId";
    no_rounded_candidate, "EA-432-04", None, 19, true, "tags";
    no_inferred_zero, "EA-438-02", None, 11, false, "userId";
    only_known_pages, "EA-442-02", None, 1, true, "tags";
    integer_storage, "EA-443-02", Some(12345), 1000, true, "userId";
    no_verification_from_end, "EA-445-02", Some(2), 11, false, "tags";
    no_polling, "EA-445-03", None, 7, true, "userId";
    no_refresh_writes, "EA-446-03", Some(6), 2, true, "tags";
    no_fake_clock, "EA-447-01", None, 3, false, "userId";
    missing_time_keeps_data, "EA-447-03", Some(3), 2, false, "tags";
    no_inferred_zone, "EA-448-02", None, 12, true, "userId";
    no_extra_request, "EA-448-03", Some(5), 11, false, "tags";
    long_exact_count, "EA-449-02", Some(123456789), 1001, false, "userId";
    no_placeholder_timestamp, "EA-451-02", None, 14, false, "tags";
}

receipts! {
    no_units_inferred, "EA-439-03", None, 15, true, "userId";
    unknown_not_zero, "EA-440-02", None, 12345, false, "tags";
    settled_snapshot, "EA-441-02", Some(6), 17, true, "userId";
    verified_integer, "EA-443-01", Some(1000), 999, true, "tags";
    no_synthetic_clock, "EA-445-01", None, 9, true, "tags";
    no_time_from_request, "EA-446-02", Some(9), 3, false, "userId";
    omit_untrusted_line, "EA-448-01", Some(12), 7, true, "userId";
    exact_narrow_value, "EA-449-01", Some(12345678), 9999, false, "tags";
    no_unverified_footer, "EA-453-03", None, 21, false, "userId";
}
