use super::*;

fn switch(ea: &str, a: &str, b: &str, n: i64, action: &str) {
    let dir = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');");
    let root = dir.path();
    start_observed_round(root);
    inject(root, &format!(r#"INSERT INTO crawl_task
        (id,round_id,artist_id,status,created_at,updated_at,fail_count,progress_json) VALUES
        (73,25,1,'failed_retryable',1,13,1,'{{"site":"{a}"}}'),
        (74,25,2,'failed_retryable',1,14,{n},'{{"site":"{b}"}}'),
        (75,1,1,'queued',1,15,0,'{{"site":"{b}"}}');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (73,13,'native_http','{{"result":"http_429"}}'),
        (74,14,'native_http','{{"result":"http_503"}}');"#));
    let read = || json(root, &["review","diagnostics"])["requests"].take();
    let log = read();
    assert_eq!(log, json!([
        {"taskId":74,"kind":"native_http","ts":14,"http":503},
        {"taskId":73,"kind":"native_http","ts":13,"http":429}
    ]), "{ea}");
    let monitor = observed_round(root);
    assert_eq!(monitor["tasks"].as_array().unwrap().len(), 2, "{ea}");
    for (i, site, failures, result) in [(0usize,a,1,"http_429"),(1,b,n,"http_503")] {
        let task = &monitor["tasks"][i];
        assert_eq!(task["task"], 73+i, "{ea}");
        assert_eq!(task["artist"], 1+i, "{ea}");
        assert_eq!(task["site"], site, "{ea}");
        assert_eq!(task["failures"], failures, "{ea}");
        assert_eq!(task["last"]["result"], result, "{ea}");
        assert_eq!(task["requests"], 1, "{ea}");
    }
    let source_a = format!("visible={a}   failed_retryable   1 项   失败 1 次");
    let source_b = format!("visible={b}   failed_retryable   1 项   失败 {n} 次");
    let state = format!("visible=状态 failed_retryable · 失败 {n} 次");
    let mut steps = vec!["next", BELL, "label=查看任务 #73", "visible=任务 #73 · 画师 #1",
        "visible=状态 failed_retryable · 失败 1 次", &source_a, "absent=任务 #74 · 画师 #2"];
    match action {
        "collapse" => steps.extend(["label=收起详情","absent=任务 #73 · 画师 #1",&source_a]),
        "scroll" => steps.extend(["scroll=-100","scroll=100","visible=任务 #73 · 画师 #1"]),
        "wide" => steps.extend(["viewport=1500x960","visible=任务 #73 · 画师 #1"]),
        "compact" => steps.extend(["viewport=850x900","visible=任务 #73 · 画师 #1"]),
        "refresh" => {
            for _ in 0..2 {
                steps.extend(["idle", "visible=任务 #73 · 画师 #1",
                    "visible=状态 failed_retryable · 失败 1 次", &source_a, "absent=任务 #74 · 画师 #2"]);
            }
        }
        _ => unreachable!(),
    }
    steps.extend(["back","visible=查看任务 #73","label=查看任务 #74",
        "visible=任务 #74 · 画师 #2",&state,"absent=任务 #73 · 画师 #1",
        "absent=状态 failed_retryable · 失败 1 次",&source_b,&source_a,
        "absent=全局抓取历史","absent=人工审核","absent=手动重试","absent=主动探活",
        "label=收起详情","absent=任务 #74 · 画师 #2",&source_b,
        "back","label=查看任务 #74","visible=任务 #74 · 画师 #2",&state,"url="]);
    let frame = gui(root, &steps);
    assert!(frame.contains("panel=Some(Crawl)"), "{ea} {frame}");
    assert!(frame.contains("page=2/4 count=40 first=41 "), "{ea} {frame}");
    assert_eq!(observed_round(root), monitor, "{ea}");
    assert_eq!(read(), log, "{ea}");
}

macro_rules! routes {
    ($($name:ident, $ea:literal, $a:literal, $b:literal, $n:literal, $action:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            switch($ea, $a, $b, $n, $action);
        }
    )+};
}

routes! {
    current_batch, "EA-248", "Y", "P", 2, "refresh";
    selected_detail, "EA-278-01", "D", "Y", 3, "wide";
    no_global_history, "EA-278-03", "P", "Y", 4, "collapse";
    unchanged_identity, "EA-279-02", "Y", "D", 3, "wide";
    scrolling_owner, "EA-280-02", "P", "D", 2, "scroll";
    wide_owner, "EA-281-02", "Y", "P", 4, "wide";
    compact_owner, "EA-283-02", "D", "P", 5, "compact";
    summary_identity, "EA-284-04", "P", "Y", 3, "compact";
    progress_survives, "EA-285-05", "D", "Y", 2, "scroll";
    retained_target, "EA-286-02", "Y", "P", 3, "scroll";
    selected_task, "EA-287-04", "Y", "D", 5, "compact";
    second_owner, "EA-288-01", "D", "P", 2, "refresh";
    no_stale_detail, "EA-288-02", "P", "D", 4, "refresh";
    collapsed_switch, "EA-289-01", "D", "Y", 5, "collapse";
    open_switch, "EA-289-02", "P", "Y", 2, "refresh";
    close_only, "EA-289-03", "Y", "P", 4, "collapse";
    no_probe, "EA-290-03", "D", "P", 4, "collapse";
    no_parallel_review, "EA-291-05", "Y", "D", 2, "refresh";
    source_preserved, "EA-292-02", "Y", "P", 5, "collapse";
    read_only_close, "EA-293-02", "P", "D", 3, "collapse";
    fault_source, "EA-294-02", "D", "Y", 4, "refresh";
    fault_evidence, "EA-296-02", "P", "Y", 5, "scroll";
    fault_on_new_artist, "EA-297-01", "P", "D", 2, "refresh";
    parent_target, "EA-297-04", "Y", "D", 3, "collapse";
    new_source_only, "EA-298-03", "D", "P", 3, "wide";
    no_new_classification, "EA-298-05", "D", "Y", 2, "compact";
    reopen_target, "EA-300-02", "P", "Y", 5, "collapse";
    switch_incident, "EA-303-01", "Y", "P", 2, "wide";
    distinct_progress, "EA-303-05", "D", "P", 4, "scroll";
    changed_owner, "EA-304-04", "Y", "D", 4, "refresh";
    scroll_does_not_retarget, "EA-305-05", "P", "D", 5, "scroll";
}

#[test]
fn second_task_closes_to_page_two_and_reopens_with_its_own_failures() {
    let d = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');");
    let root = d.path();
    start_observed_round(root);
    inject(root, r#"INSERT INTO crawl_task
        (id,round_id,artist_id,status,created_at,updated_at,fail_count,progress_json) VALUES
        (73,25,1,'failed_retryable',1,13,3,'{"site":"Y"}'),
        (82,25,2,'failed_retryable',1,14,5,'{"site":"P"}'),
        (93,1,1,'done',1,15,0,'{"site":"D"}');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (73,13,'native_http','{"result":"http_429"}'),
        (82,14,'native_http','{"result":"http_503"}');"#);
    let title = "visible=任务 #82 · 画师 #2";
    let state = "visible=状态 failed_retryable · 失败 5 次";
    let last = gui(root, &[
        "next", BELL, "label=查看任务 #73", "visible=任务 #73 · 画师 #1", "back",
        "label=查看任务 #82", title, state, "click=988,32",
        "absent=任务 #82 · 画师 #2", "absent=目录任务", "visible=40 Posts - Page [",
        "click=988,32", title, state, "absent=任务 #73 · 画师 #1", "visible=目录任务",
    ]);
    assert!(last.contains("page=2/4 count=40 first=41 ") && last.contains("panel=Some(Crawl)"),
        "EA-278-04 {last}");
}
