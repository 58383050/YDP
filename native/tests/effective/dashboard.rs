// The ordinary bell feed is not the independent S04 results page.
// Keep provenance-only rows separate from observable product contracts.
clauses! { "B04";
    expand_card, "EA-225", "G-CAND-233";
    regular_width, "EA-240", "G-CAND-252";
    narrow_width, "EA-245", "G-CAND-257";
    footer_area, "EA-253", "G-CAND-266";
    footer_content, "EA-254", "G-CAND-267";
    interview_gate, "EA-256", "G-CAND-269";
    defer_html, "EA-257", "G-CAND-270";
    no_close, "EA-420-01", "G-CAND-437";
    expiry, "EA-420-02", "G-CAND-437";
    filters, "EA-420-03", "G-CAND-437";
    container, "EA-420-04", "G-CAND-437";
    close_scope, "EA-420-06", "G-CAND-437";
    locate_failure, "EA-421-01", "G-CAND-438";
    click_required, "EA-421-02", "G-CAND-438";
    original_clock, "EA-421-03", "G-CAND-438";
    visible_only, "EA-421-04", "G-CAND-438";
    failure_controls, "EA-421-05", "G-CAND-438";
    feedback_scope, "EA-421-07", "G-CAND-438";
    replace_text, "EA-422-01", "G-CAND-439";
    one_line, "EA-422-02", "G-CAND-439";
    nonblocking, "EA-422-03", "G-CAND-439";
    preserve_lifetime, "EA-422-04", "G-CAND-439";
    layout_scope, "EA-422-05", "G-CAND-439";
    motion, "EA-422-06", "G-CAND-439";
    hold_failure, "EA-423-01", "G-CAND-440";
    three_seconds, "EA-423-02", "G-CAND-440";
    validity, "EA-423-03", "G-CAND-440";
    success_only, "EA-423-04", "G-CAND-440";
    long_names, "EA-423-05", "G-CAND-440";
    no_restore, "EA-423-06", "G-CAND-440";
    retry_target, "EA-424-01", "G-CAND-441";
    recheck, "EA-424-02", "G-CAND-441";
    retry_success, "EA-424-03", "G-CAND-441";
    no_reset, "EA-424-04", "G-CAND-441";
    expired, "EA-424-05", "G-CAND-441";
    retry_scope, "EA-424-06", "G-CAND-441";
    hover_target, "EA-425-01", "G-CAND-446";
    contrast, "EA-425-02", "G-CAND-446";
    no_shift, "EA-425-03", "G-CAND-446";
    hover_pause, "EA-425-04", "G-CAND-446";
    highlight_motion, "EA-425-06", "G-CAND-446";
    fade_out, "EA-426-01", "G-CAND-447";
    immediate_removal, "EA-426-02", "G-CAND-447";
    reading_anchor, "EA-426-03", "G-CAND-447";
    last_notice, "EA-426-04", "G-CAND-447";
    removal_scope, "EA-426-07", "G-CAND-447";
    fade_in, "EA-427-01", "G-CAND-448";
    independent_start, "EA-427-02", "G-CAND-448";
    no_steal, "EA-427-03", "G-CAND-448";
    first_notice, "EA-427-04", "G-CAND-448";
    hover_isolation, "EA-427-05", "G-CAND-448";
    insertion_scope, "EA-427-07", "G-CAND-448";
    grow, "EA-428-01", "G-CAND-449";
    parallel_motion, "EA-428-02", "G-CAND-449";
    real_time, "EA-428-03", "G-CAND-449";
    preserve_scroll, "EA-428-04", "G-CAND-449";
    thin_thumb, "EA-428-05", "G-CAND-449";
    withdrawals, "EA-428-06", "G-CAND-449";
    height_scope, "EA-428-07", "G-CAND-449";
    reserve_track, "EA-429-01", "G-CAND-450";
    hidden_thumb, "EA-429-02", "G-CAND-450";
    geometry, "EA-429-03", "G-CAND-450";
    ellipsis, "EA-429-04", "G-CAND-450";
    existing_height, "EA-429-05", "G-CAND-450";
    result_scope, "EA-430-01", "G-CAND-451";
    tab_boundary, "EA-430-02", "G-CAND-451";
    reading_position, "EA-430-04", "G-CAND-451";
    overview_limits, "EA-430-06", "G-CAND-451";
    rescan_confirmation, "EA-625", "GM-219";
    shared_fifo, "EA-633", "GM-241";
    overlapping_scans, "EA-634", "GM-242";
    retention, "EA-825", "GM-164";
    log_search, "EA-827", "GM-166";
}

use super::fixtures::{db, frame, cli as reply};
use crate::desktop_fixture::sample;
use serde_json::json;

fn scans() -> tempfile::TempDir {
    let d = sample();
    db(d.path()).execute_batch(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
         INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES
             (2,'history','full-rescan','running',200),(3,'delta','incremental','settling',201);
         INSERT INTO crawl_task(artist_id,round_id,status,created_at,updated_at)
             VALUES(2,2,'running',200,200),(2,3,'done',201,202);
         UPDATE crawl_work SET artist_id=2,round_id=2,release_state='candidate' WHERE work_id=8;
         UPDATE crawl_work SET artist_id=2,round_id=3,release_state='candidate' WHERE work_id=9;"
    ).unwrap();
    d
}

#[test]
fn concurrent_discovery() {
    super::original("EA-639", "B04", "GM-327");
    let d = scans();
    let root = d.path();
    let sql = db(root);
    let settle = |round: &str| reply(root, &["matrix", "settle", "2", round]);
    let merged = settle("3");
    assert_eq!(merged["mergedInto"], 2);
    assert_eq!(merged["state"], "scanning");
    assert_eq!(settle("2")["state"], "scanning");
    let count = |q| sql.query_row(q, [], |r| r.get::<_, i64>(0)).unwrap();
    assert_eq!(count("SELECT count(*) FROM crawl_work WHERE round_id=3
        AND work_id=9 AND release_state='checked'"), 1);
    sql.execute_batch("UPDATE crawl_task SET status='done' WHERE round_id=2;
        INSERT INTO rescan_queue(artist_id,status,origin_round_id,created_at,updated_at)
        VALUES(2,'queued',2,203,203)").unwrap();
    assert_eq!(settle("2")["state"], "scanning");
    assert_eq!(count("SELECT count(*) FROM crawl_work WHERE round_id=2
        AND artist_id=2 AND release_state='candidate' AND released_at IS NULL"), 2);
    sql.execute_batch("UPDATE rescan_queue SET status='done'").unwrap();
    assert_eq!(settle("2")["released"], json!([8,9]));
    assert_eq!(count("SELECT count(DISTINCT released_at) FROM crawl_work WHERE artist_id=2
        AND release_state='released'"), 1);
    assert_eq!(settle("2")["reusedRound"], true);
}

#[test]
fn admission_pipeline() {
    super::original("EA-1033", "B04", "G05");
    let d = scans();
    let root = d.path();
    db(root).execute_batch("UPDATE crawl_task SET status='done';
        UPDATE crawl_round SET status='settling' WHERE id=2;
        UPDATE crawl_work SET round_id=2 WHERE work_id=9;
        UPDATE crawl_work SET round_id=2,artist_id=2,release_state='candidate' WHERE work_id=161;"
    ).unwrap();
    let partial = reply(root, &["matrix","settle","2","2","9","-"]);
    assert_eq!(partial["released"], json!([8,9]));
    assert_eq!(partial["failed"], 2);
    assert_eq!(partial["state"], "running");
    assert!(partial["event"].is_null());
    std::fs::copy(root.join("covers/8.webp"), root.join("covers/161.webp")).unwrap();
    let resumed = reply(root, &["matrix","resume"]);
    assert_eq!(resumed[0]["compared"], 2);
    assert_eq!(resumed[0]["reused"], 1);
    assert_eq!(resumed[0]["released"], json!([161]));
    assert_eq!(resumed[0]["state"], "completed");
    assert_eq!(reply(root, &["matrix","resume"]), json!([]));
}

#[test]
fn dimensions_first() {
    super::original("EA-1038", "B04", "G11");
    let d = sample();
    let root = d.path();
    let sql = db(root);
    sql.execute_batch(r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id<>5;
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(5,'Y','5','1699x900',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":1700}}');"#).unwrap();
    let cover = root.join("covers/5.webp");
    let bytes = std::fs::read(&cover).unwrap();
    frame(root, &[], &["page=0/0 count=0 first=0 "]);
    sql.execute_batch("UPDATE work_version SET resolution='1700x900' WHERE work_id=5").unwrap();
    frame(root, &["open","visible=1700x900"], &["page=1/1 count=1 first=5 "]);
    sql.execute_batch("UPDATE work_version SET resolution='1699x900' WHERE work_id=5").unwrap();
    frame(root, &[], &["page=0/0 count=0 first=0 "]);
    assert_eq!(std::fs::read(cover).unwrap(), bytes);
}
