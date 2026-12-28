//! Real executable, schema migrations and disposable DB. No internal view access.
mod desktop_fixture;
use desktop_fixture::{sample,run};
use rusqlite::Connection;
use std::path::Path;

fn dashboard(root:&Path,actions:&[&str]) {
    let mut args=vec!["headless","viewport=1500x1350","crawl","visible=端口监控",
        "visible=抓取任务","visible=抓取成果","visible=运行状态","visible=已启用端口"];
    args.extend_from_slice(actions);
    args.extend(["back","absent=抓取来源","absent=目录任务","url="]);
    let output=run(root,&args);
    let last=output.lines().rev().find(|s|s.starts_with("peak=")).unwrap();
    assert!(last.contains("panel=None") && last.contains("page=1/4"),"{output}");
}

#[test]
fn tabs_retain_two_enabled_ports_and_explicit_closure_only_in_session() {
    let dir=sample();
    let db=Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO site_port(source,port,enabled) VALUES
        ('Y',17911,1),('P',17912,1),('D',17913,0);").unwrap();
    dashboard(dir.path(),&["label=Y · 17911","label=P · 17912","absent=D · 17913",
        "visible=Y · 17911 · 已启用","visible=P · 17912 · 已启用","label=抓取任务",
        "visible=目录任务","absent=已启用端口","label=运行状态","visible=抓取进度",
        "absent=目录任务","absent=抓取来源","label=端口监控","visible=Y · 17911 · 已启用",
        "visible=P · 17912 · 已启用","label=Y · 17911","label=抓取成果","visible=抓取来源",
        "absent=已启用端口","label=端口监控","absent=Y · 17911 · 已启用",
        "visible=P · 17912 · 已启用","absent=连接正常"]);
    dashboard(dir.path(),&["visible=P · 17912","absent=P · 17912 · 已启用","absent=D · 17913"]);
    assert_eq!(db.query_row("SELECT sum(enabled) FROM site_port WHERE port BETWEEN 17911 AND 17913",
        [],|r|r.get::<_,i64>(0)).unwrap(),2);
}

#[test]
fn registered_pinyin_and_alias_conjunction_remain_read_only() {
    let dir=sample();
    let db=Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'小明','current'),(3,'小红','current');
        INSERT INTO account(id,artist_id,platform,account_uid,first_full_done) VALUES
            (10,2,'P','102',1),(11,3,'P','1020',1);
        INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(25,'b49','incremental','running',100);
        INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
            VALUES('b49',2,'P',1),('b49',3,'Y',2);").unwrap();
    for term in ["xiaoming P/102","xm 102","小明 102"] {
        dashboard(dir.path(),&["label=抓取成果","visible=小明","visible=小红","label=小明",
            "visible=PID","label=画师名 / 别名 / UID",&format!("paste={term}"),
            "visible=小明","visible=PID","absent=小红","absent=匹配 1 位",
            "label=Y","visible=本批次没有匹配的画师","absent=PID","visible=已选 1 个来源",
            "label=抓取任务","visible=目录任务","label=抓取成果","visible=本批次没有匹配的画师",
            "label=全部来源","visible=小明","visible=PID","absent=小红",
            "label=清空搜索","visible=小红","visible=PID","absent=YID",
            "absent=最近核实","absent=小明已加入"]);
    }
    assert_eq!(db.query_row("SELECT COUNT(*) FROM artist_name WHERE artist_id IN(2,3)",[],
        |r|r.get::<_,i64>(0)).unwrap(),2);
    assert_eq!(db.query_row("SELECT COUNT(*) FROM crawl_participation WHERE batch_id='b49'",[],
        |r|r.get::<_,i64>(0)).unwrap(),2);
}

#[test]
fn selected_task_detail_switch_keeps_group_but_not_old_progress() {
    let dir=sample();
    let db=Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch(r#"INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at,progress_json,fail_count)
        VALUES(71,1,1,'queued',1,8,'{"site":"Y"}',0),
            (72,2,1,'failed_retryable',2,9,'{"site":"P"}',1);"#).unwrap();
    dashboard(dir.path(),&["label=抓取任务","visible=目录任务","label=任务 #71 · 1 · queued",
        "visible=任务 #71 · 画师 #1","absent=Y · queued","label=当前任务及来源进度",
        "label=Y · queued","visible=Y 任务 #71 · 失败 0 次","label=任务 #72 · 2 · failed_retryable",
        "visible=任务 #72 · 画师 #2","absent=Y 任务 #71 · 失败 0 次",
        "visible=P 任务 #72 · 失败 1 次","label=抓取成果","absent=P 任务 #72 · 失败 1 次",
        "label=抓取任务","visible=P 任务 #72 · 失败 1 次","label=收起详情",
        "absent=任务 #72 · 画师 #2","visible=目录任务"]);
    assert_eq!(db.query_row("SELECT sum(fail_count) FROM crawl_task WHERE id IN(71,72)",
        [],|r|r.get::<_,i64>(0)).unwrap(),1);
}

#[test]
fn upward_scroll_restores_tabs_and_port_reader_is_independent() {
    let dir=sample();
    let db=Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch("WITH RECURSIVE n(i) AS (VALUES(17001) UNION ALL SELECT i+1 FROM n WHERE i<17160)
        INSERT INTO site_port(source,port,enabled) SELECT 'P',i,1 FROM n;").unwrap();
    dashboard(dir.path(),&["viewport=1200x620","visible=P · 17001","hover=945,400",
        "scroll=-750","absent=P · 17001","absent=抓取成果","scroll=7","visible=抓取成果",
        "absent=P · 17001","label=抓取任务","visible=目录任务","label=端口监控",
        "absent=P · 17001","hover=945,400","scroll=5000","visible=P · 17001",
        "absent=P · 17160","absent=目录任务"]);
}

#[test]
fn wheel_in_left_task_list_never_moves_selected_history() {
    let dir=sample();
    let db=Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch("WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<100)
        INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at)
        SELECT i,1,1,'queued',i,i FROM n;").unwrap();
    dashboard(dir.path(),&["viewport=1500x840","label=抓取任务","label=任务 #100 · 1 · queued",
        "visible=任务 #100 · 画师 #1","label=更早抓取历史 · 暂无记录","hover=600,400",
        "scroll=-800","absent=目录任务","absent=搜索任务或画师编号","absent=全部状态","absent=端口监控","visible=任务 #100 · 画师 #1",
        "scroll=6","visible=端口监控","visible=搜索任务或画师编号","visible=全部状态","absent=目录任务","visible=更早抓取历史 · 暂无记录",
        "label=运行状态","visible=抓取进度","label=抓取任务","visible=任务 #100 · 画师 #1",
        "absent=目录任务","hover=600,400","scroll=5000","visible=目录任务"]);
}

#[test]
fn sort_rank_does_not_change_with_expansion_or_join_time() {
    let dir=sample();
    let db=Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed'),(4,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind)
        VALUES(2,'Zulu','current'),(3,'Beta','current'),(4,'Alpha','current');
        INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(25,'b49','incremental','running',100);
        INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
            VALUES('b49',2,'P',1),('b49',4,'Y',2),('b49',3,'D',3);").unwrap();
    dashboard(dir.path(),&["label=抓取成果","visible=当前批次总览|Alpha|Beta|Zulu","absent=YID",
        "absent=DID","absent=PID","label=Alpha","label=Beta",
        "visible=Alpha|YID|Beta|DID|Zulu","absent=PID","label=Alpha",
        "visible=Alpha|Beta|DID|Zulu","absent=YID","absent=Alpha已加入"]);
}
