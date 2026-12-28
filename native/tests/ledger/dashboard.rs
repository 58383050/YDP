use super::{desktop_fixture::sample, reader::frame};
use rusqlite::Connection;

fn detail(steps: &[&str]) {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(r#"INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Other','current');
        INSERT INTO crawl_round(id,batch_id,kind,status,started_at,ended_at) VALUES
        (40,'early','incremental','closed',20,22),(30,'later','incremental','closed',30,32),
        (50,'current','full-rescan','running',40,NULL);
        INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at,fail_count,progress_json)
        VALUES(71,1,40,'done',20,22,0,'{"site":"P"}'),(72,1,30,'done',30,32,0,'{"site":"Y"}'),
        (73,1,50,'failed_retryable',40,55,2,'{"site":"Y"}'),
        (74,1,50,'running',40,53,0,'{"site":"P"}'),
        (75,2,50,'running',40,51,0,'{"site":"D"}');
        INSERT INTO crawl_task_event(id,task_id,ts,kind) VALUES
        (31,73,41,'failure'),(33,73,42,'recovery'),(32,73,43,'failure'),(34,75,44,'failure');"#).unwrap();
    let mut input = vec![
        "viewport=1450x1450",
        "next",
        "crawl",
        "label=抓取任务",
        "wait-visible=任务 #73 · 1 · failed_retryable",
        "absent=任务 #71 · 1 · done",
        "label=任务 #73 · 1 · failed_retryable",
        "wait-visible=任务 #73 · 画师 #1",
        "visible=状态 failed_retryable · 失败 2 次",
        "absent=任务 #75 · 画师 #2",
    ];
    input.extend_from_slice(steps);
    frame(
        root,
        &input,
        &["page=2/4 count=40 first=41 ", "panel=Some(Crawl)"],
    );
    assert_eq!(
        db.query_row(
            "SELECT group_concat(task_id||':'||kind,',' ORDER BY ts)
        FROM crawl_task_event",
            [],
            |r| r.get::<_, String>(0)
        )
        .unwrap(),
        "73:failure,73:recovery,73:failure,75:failure"
    );
    assert_eq!(
        db.query_row("SELECT sum(fail_count) FROM crawl_task", [], |r| r
            .get::<_, i64>(0))
            .unwrap(),
        2
    );
}

#[test]
fn switching_progress_and_round_cards_never_mixes_another_owner_or_stale_source() {
    detail(&[
        "label=当前任务及来源进度",
        "visible=Y · failed_retryable · 异常",
        "visible=P · running",
        "absent=D · running",
        "label=P · running",
        "visible=P 任务 #74 · 失败 0 次",
        "label=Y · failed_retryable · 异常",
        "absent=P 任务 #74 · 失败 0 次",
        "visible=Y 任务 #73 · 失败 2 次",
        "label=Y · failed_retryable · 异常",
        "absent=Y 任务 #73 · 失败 2 次",
        "label=最近一轮抓取成果",
        "absent=P · running",
        "label=YID",
        "visible=YID · 本轮 0 个作品",
        "absent=DID",
        "viewport=680x1450",
        "label=PID",
        "absent=YID · 本轮 0 个作品",
        "visible=PID · 本轮 0 个作品|整轮可信抓取成果汇总",
        "visible=待核实",
        "label=PID",
        "absent=PID · 本轮 0 个作品",
        "visible=完整收录作品",
        "viewport=1450x1450",
        "label=任务 #75 · 2 · running",
        "wait-visible=任务 #75 · 画师 #2",
        "visible=DID",
        "absent=PID",
        "absent=YID",
    ]);
}

#[test]
fn events_sort_by_occurrence_and_only_one_expands_while_history_allows_siblings() {
    detail(&[
        "label=失败与恢复情况",
        "visible=事件 #32|事件 #33|事件 #31",
        "absent=事件 #34",
        "label=事件 #33",
        "visible=recovery · 42",
        "label=事件 #31",
        "absent=recovery · 42",
        "visible=failure · 41",
        "label=事件 #31",
        "absent=failure · 41",
        "label=更早抓取历史",
        "absent=事件 #31",
        "visible=轮次 #30|轮次 #40",
        "absent=轮次 #50",
        "absent=closed · 开始 30",
        "label=轮次 #30",
        "label=轮次 #40",
        "visible=closed · 开始 30|closed · 开始 20",
        "label=轮次 #30",
        "absent=closed · 开始 30",
        "visible=closed · 开始 20",
        "label=更早抓取历史",
        "absent=轮次 #40",
        "label=更早抓取历史",
        "visible=轮次 #40",
        "absent=closed · 开始 20",
    ]);
}

#[test]
fn broadening_history_preserves_detail_and_reset_excludes_closed_tasks() {
    detail(&[
        "label=包括历史完成任务",
        "visible=任务 #71 · 1 · done",
        "visible=任务 #73 · 画师 #1",
        "viewport=680x1450",
        "visible=任务 #73 · 画师 #1",
        "label=收起详情",
        "absent=任务 #73 · 画师 #1",
        "visible=任务 #71 · 1 · done",
        "label=包括历史完成任务",
        "absent=任务 #71 · 1 · done",
        "visible=任务 #75 · 2 · running",
    ]);
}
