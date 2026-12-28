use super::*;

// Same cause on two tasks. An HTTP success alone is not a recovery event.
#[derive(Clone, Copy)]
enum End { Pending, SuccessOnly, Resolved, Relapse }
use End::*;

fn verify(ea: &str, site: &str, other: &str, code: u16, retries: i64, end: End) {
    let dir = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');");
    let root = dir.path();
    start_observed_round(root);
    inject(root, &format!(r#"INSERT INTO crawl_task
        (id,artist_id,round_id,status,created_at,updated_at,progress_json) VALUES
        (61,1,25,'queued',1,2,'{{"site":"{site}"}}'),
        (62,2,25,'queued',1,2,'{{"site":"{other}"}}');"#));

    let history = || json(root, &["review","diagnostics"])["requests"].take();
    let alerts = || {
        let feed = json(root, &["review","feed"]);
        assert_eq!(feed["cards"][0]["code"], "B04", "{ea}");
        feed["cards"][0]["items"].as_array().unwrap().clone()
    };
    let mut events = Vec::new();
    let mut record = |task: i64, ts: i64, kind: &str, http: Option<u16>| {
        let result = http.map(|n| format!("http_{n}")).unwrap_or_default();
        let detail = json!({"reason":"timeout","result":result,"note":"private-fixture"});
        inject(root, &format!("INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
            VALUES({task},{ts},'{kind}','{detail}');"));
        events.insert(0, json!({"taskId":task,"ts":ts,"kind":kind,"http":http}));
    };
    record(61, 10, "failure", None);
    record(62, 11, "failure", None);
    for i in 0..retries {
        record(61, 20+i*2, "native_http", Some(code));
        record(61, 21+i*2, "failure", Some(code));
    }
    let initial = alerts();
    assert_eq!(initial.len(), 2, "{ea}");
    let first = initial.iter().find(|v| v["taskId"] == 61).unwrap();
    assert_eq!(first["occurrences"], 1+retries, "{ea}");
    assert_eq!(first["lastAt"], 19+2*retries, "{ea}");
    let before = history();
    let success = !matches!(end, Pending);
    if success {
        record(61, 60, "native_http", Some(200));
    }
    if matches!(end, Resolved | Relapse) {
        record(61, 70, "recovery", None);
    }
    if matches!(end, Relapse) {
        record(61, 80, "failure", None);
    }

    let active = alerts();
    let neighbor = initial.iter().find(|v| v["taskId"] == 62).unwrap();
    assert_eq!(neighbor["artistId"], 2, "{ea}");
    assert_eq!(neighbor["lastAt"], 11, "{ea}");
    assert!(active.contains(neighbor), "{ea}");
    match end {
        Resolved => assert_eq!(active, [neighbor.clone()], "{ea}"),
        Pending | SuccessOnly => assert_eq!(active, initial, "{ea}"),
        Relapse => {
            assert_eq!(active.len(), 2, "{ea}");
            let new = active.iter().find(|v| v["taskId"] == 61).unwrap();
            assert_eq!(new["lastAt"], 80, "{ea}");
            assert_eq!(new["occurrences"], 1, "{ea}");
        }
    }
    let snapshot = observed_round(root);
    let tasks = &snapshot["tasks"];
    assert_eq!(tasks[0]["site"], site, "{ea}");
    assert_eq!(tasks[0]["requests"], retries + i64::from(success), "{ea}");
    assert_eq!(tasks[1]["site"], other, "{ea}");
    assert_eq!(tasks[1]["requests"], 0, "{ea}");
    assert_eq!(tasks[1]["last"], Value::Null, "{ea}");
    let after = history();
    assert_eq!(after, json!(events), "{ea}");
    assert!(events.ends_with(before.as_array().unwrap()), "{ea}");
    let timeline: Vec<_> = after.as_array().unwrap().iter().rev()
        .filter(|v| v["taskId"] == 61).collect();
    assert_eq!(timeline[0]["ts"], 10, "{ea}");
    assert_eq!(timeline[1]["http"], code, "{ea}");
    if matches!(end, Resolved | Relapse) {
        let restored = timeline.iter().find(|v| v["kind"] == "recovery").unwrap();
        assert_eq!(restored["ts"], 70, "{ea}");
        assert_eq!(restored["ts"].as_i64().unwrap()-timeline[0]["ts"].as_i64().unwrap(), 60, "{ea}");
    }
    assert_eq!(alerts(), active, "{ea}");
    assert_eq!(history(), after, "{ea}");
}

#[test]
fn bounded_history() {
    verify("EA-309-04", "P", "D", 502, 4, Resolved);
    let dir = sample();
    let root = dir.path();
    start_observed_round(root);
    inject(root, r#"INSERT INTO crawl_task
        (id,artist_id,round_id,status,created_at,updated_at,progress_json)
        VALUES(61,1,25,'queued',1,2,'{"site":"P"}');"#);
    for (start, end) in [(1, 200), (201, 207)] {
        inject(root, &format!(r#"WITH RECURSIVE seq(n) AS (
            VALUES({start}) UNION ALL SELECT n+1 FROM seq WHERE n<{end})
            INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
            SELECT 61,n,'native_http','{{"result":"http_502"}}' FROM seq ORDER BY n;"#));
        let expected: Vec<_> = (end-199..=end).rev().map(|ts|
            json!({"taskId":61,"ts":ts,"kind":"native_http","http":502})
        ).collect();
        assert_eq!(json(root, &["review","diagnostics"])["requests"], json!(expected), "EA-309-04");
        assert_eq!(observed_round(root)["tasks"][0]["requests"], end, "EA-309-04");
    }
}

macro_rules! histories {
    ($($name:ident, $ea:literal, $site:literal, $other:literal, $code:literal, $n:literal, $end:ident;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            verify($ea, $site, $other, $code, $n, $end);
        }
    )+};
}

histories! {
    interleaved_sources, "EA-299-01", "Y", "D", 503, 2, Resolved;
    genuine_detail, "EA-300-03", "P", "Y", 429, 3, Pending;
    separate_outer_events, "EA-301-03", "D", "P", 502, 2, Relapse;
    latest_first, "EA-302-03", "D", "Y", 403, 3, Resolved;
    distinct_targets, "EA-303-02", "P", "P", 503, 2, Pending;
    source_chronology, "EA-303-04", "Y", "P", 429, 4, Relapse;
    inserted_failure, "EA-304-01", "P", "D", 504, 1, Relapse;
    old_evidence, "EA-304-02", "Y", "Y", 429, 3, Relapse;
    recovery_update, "EA-304-03", "D", "P", 503, 2, Resolved;
    prepend_without_loss, "EA-305-01", "P", "Y", 502, 3, Relapse;
    earlier_history, "EA-305-02", "Y", "D", 403, 4, Relapse;
    retained_steps, "EA-305-03", "D", "Y", 429, 1, Relapse;
    cross_site, "EA-305-04", "P", "D", 503, 3, Resolved;
    retired_failure, "EA-306-01", "Y", "P", 504, 1, Resolved;
    restored_order, "EA-306-04", "P", "Y", 403, 2, Resolved;
    no_merge_without_proof, "EA-306-05", "D", "D", 429, 1, SuccessOnly;
    before_and_after, "EA-307-01", "P", "P", 502, 1, Resolved;
    independent_neighbor, "EA-307-03", "Y", "D", 429, 2, Resolved;
    subsequent_fault, "EA-307-04", "D", "P", 504, 3, Relapse;
    inner_steps, "EA-308-01", "P", "D", 429, 4, Resolved;
    both_directions, "EA-308-02", "Y", "P", 503, 4, Resolved;
    same_cause_other_owner, "EA-308-03", "D", "D", 403, 2, Resolved;
    all_attempts, "EA-308-04", "Y", "Y", 502, 3, Resolved;
    exact_step_times, "EA-309-01", "D", "Y", 504, 2, Resolved;
    safe_step_payload, "EA-309-02", "Y", "P", 403, 1, Resolved;
    nested_records, "EA-310-01", "D", "P", 429, 4, Resolved;
    repeated_reads, "EA-310-02", "P", "P", 504, 2, Resolved;
    incident_identity, "EA-310-03", "Y", "D", 502, 4, Resolved;
    recover_after_retries, "EA-310-04", "D", "Y", 503, 3, Resolved;
    confirmation_time, "EA-311-01", "Y", "P", 502, 2, Resolved;
    later_failure_first, "EA-311-02", "P", "D", 403, 1, Relapse;
    preserved_timestamps, "EA-311-03", "D", "P", 403, 4, Resolved;
    no_inferred_time, "EA-311-04", "Y", "Y", 504, 3, SuccessOnly;
    restoration_record, "EA-311-05", "P", "Y", 504, 4, Resolved;
    elapsed_inputs, "EA-312-01", "Y", "D", 504, 3, Resolved;
    missing_endpoint, "EA-312-02", "P", "Y", 429, 2, SuccessOnly;
    recovery_not_first_failure, "EA-312-03", "D", "D", 502, 4, Resolved;
    no_cross_task_resolution, "EA-312-04", "P", "P", 429, 1, Resolved;
    summary_inputs, "EA-312-05", "Y", "Y", 503, 1, Resolved;
    original_rate_limit, "EA-264-02", "D", "P", 429, 3, SuccessOnly;
    independent_source_evidence, "EA-290-01", "P", "D", 502, 2, Pending;
    unknown_is_not_success, "EA-291-01", "D", "Y", 504, 1, SuccessOnly;
    latest_proven_failure, "EA-295-01", "Y", "P", 503, 2, Relapse;
    real_event_chain, "EA-300-01", "D", "P", 429, 4, Resolved;
    reverse_chronology, "EA-301-01", "Y", "Y", 504, 2, Relapse;
    new_entry_keeps_previous, "EA-304-05", "P", "D", 403, 3, Relapse;
    steps_remain_distinct, "EA-309-03", "Y", "D", 429, 5, SuccessOnly;
}
