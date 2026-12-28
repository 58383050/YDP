use egui::Event;
use super::behavior::*;
use super::*;

fn drive(ctx:&egui::Context,width:f32,action:Option<&str>,mut render:impl FnMut(&mut egui::Ui))->Paint {
    let t=ctx.input(|i|i.time)+0.1;
    let p=draw(ctx,t,width,vec![],&mut render);
    if let Some(label)=action {
        let point=p.rect(label).center();
        draw(ctx,t,width,vec![Event::PointerMoved(point),pointer(point,true)],&mut render);
        draw(ctx,t,width,vec![pointer(point,false)],&mut render);
        return draw(ctx,t,width,vec![Event::PointerGone],render);
    }
    p
}

#[test]
fn enabled_ports_two_slots_manual_close_and_disappearance() {
    let ctx=egui::Context::default();
    let mut open=vec![];
    let ports=[json!("Y · 7911"),json!("Y · 7912"),json!("P · 7913")];
    let mut step=|width,action,n|drive(&ctx,width,action,|ui|catalog::port_cards(ui,&mut open,&ports[..n]));
    let p=step(640.,None,3);
    p.absent("连接状态待核实");
    assert_eq!(p.rect("Y · 7911").top(),p.rect("Y · 7912").top());
    step(640.,Some("Y · 7911"),3);
    let p=step(640.,Some("Y · 7912"),3);
    p.rect("Y · 7911 · 已启用");
    p.rect("Y · 7912 · 已启用");
    p.absent("连接正常");
    let p=step(300.,Some("P · 7913"),3);
    p.absent("Y · 7911 · 已启用");
    p.rect("Y · 7912 · 已启用");
    p.rect("P · 7913 · 已启用");
    assert!(p.rect("Y · 7911").bottom()<p.rect("Y · 7912").top());
    step(640.,Some("Y · 7912"),3);
    step(640.,None,2).absent("P · 7913");
    let p=step(640.,None,3);
    p.absent("连接状态待核实");
}

fn fixture()->Connection {
    let db=Connection::open_in_memory().unwrap();
    db.execute_batch(r#"
        CREATE TABLE crawl_task(id INTEGER PRIMARY KEY,artist_id,round_id,status,updated_at,fail_count,progress_json);
        CREATE TABLE crawl_task_event(task_id INTEGER,ts,kind);
        CREATE TABLE crawl_round(id INTEGER PRIMARY KEY,started_at,status,ended_at);
        CREATE TABLE crawl_work(artist_id,round_id,source,work_id,release_state);
        INSERT INTO crawl_round VALUES(1,10,'closed',12),(2,20,'closed',22),(3,30,'running',NULL);
        INSERT INTO crawl_task VALUES
            (10,1,1,'done',12,0,'{"site":"D"}'),(20,1,2,'done',22,0,'{"site":"Y"}'),
            (30,1,3,'running',31,0,'{"site":"D"}'),(31,1,3,'running',31,0,'{"site":"P"}'),
            (32,1,3,'running',31,0,'{"site":"Y"}'),(33,1,3,'done',31,0,'{"site":"S"}'),
            (34,1,3,'done',31,0,'{"site":"G"}'),(40,2,3,'running',31,0,'{"site":"D"}'),
            (50,3,3,'failed_retryable',32,2,'{"site":"Y"}');
        INSERT INTO crawl_work VALUES (1,3,'Y',1,'released'),(1,3,'P',1,'released'),
            (1,3,'P',2,'partial_released'),(1,1,'Y',3,'released'),(2,3,'D',4,'released');
        INSERT INTO crawl_task_event VALUES (30,12,'failure'),(30,13,'recovery'),(40,14,'failure'),(30,15,'unrelated');
    "#).unwrap();
    db
}

fn panel(db:&Connection)->impl FnMut(&str,Option<&str>,f32)->Paint + '_ {
    let ctx=egui::Context::default();
    let mut selection=task_detail::Selection::default();
    move |id,action,width| {
        let data=task_detail::load(db,id,&selection.prior).unwrap();
        drive(&ctx,width,action,|ui|task_detail::groups(ui,&mut selection,&data))
    }
}

#[test]
fn fresh_failure_priority_manual_override_and_switch() {
    let db=fixture();
    let mut step=panel(&db);
    let title=Some("当前任务及来源进度");
    step("30",None,600.).absent("Y · running");
    let p=step("30",title,600.);
    assert!(p.rect("Y · running").bottom()<p.rect("P · running").top());
    p.absent("Y 任务 #32 · 失败 0 次");
    db.execute_batch("UPDATE crawl_task SET status='failed_retryable',fail_count=1 WHERE id IN(31,32)").unwrap();
    let p=step("30",None,600.);
    p.rect("Y 任务 #32 · 失败 1 次");
    p.rect("P · failed_retryable · 异常");
    p.absent("P 任务 #31 · 失败 1 次");
    let p=step("30",Some("P · failed_retryable · 异常"),600.);
    p.absent("Y 任务 #32 · 失败 1 次");
    db.execute_batch("UPDATE crawl_task SET status='failed_retryable',fail_count=3 WHERE id=30").unwrap();
    let p=step("30",None,600.);
    p.rect("P 任务 #31 · 失败 1 次");
    p.rect("D · failed_retryable · 异常");
    p.absent("D 任务 #30 · 失败 3 次");
    let p=step("40",None,600.);
    p.rect("D · running");
    p.absent("D 任务 #40 · 失败 0 次");
    p.absent("P · failed_retryable · 异常");
    let p=step("50",None,600.);
    p.rect("Y 任务 #50 · 失败 2 次");
    step("50",Some("Y · failed_retryable · 异常"),600.).absent("Y 任务 #50 · 失败 2 次");
    step("50",None,600.).absent("Y 任务 #50 · 失败 2 次");
    let mut restart=panel(&db);
    restart("50",title,600.).rect("Y 任务 #50 · 失败 2 次");
}

#[test]
fn round_cards_replace_without_mutating_evidence() {
    let db=fixture();
    let before=db.total_changes();
    let mut step=panel(&db);
    let p=step("30",Some("最近一轮抓取成果"),680.);
    assert!(p.rect("YID").right()<p.rect("PID").left() && p.rect("PID").right()<p.rect("DID").left());
    p.absent("YID · 本轮 1 个作品");
    let dividers=|p:&Paint|p.lines.iter().filter(|(pts,_)|pts[0].x==pts[1].x).count();
    assert_eq!(dividers(&p),4);
    let p=step("30",Some("YID"),680.);
    assert!(p.rect("YID · 本轮 1 个作品").top()>p.rect("DID").bottom());
    let p=step("30",Some("PID"),310.);
    p.absent("YID · 本轮 1 个作品");
    assert!(p.rect("PID · 本轮 2 个作品").bottom()<p.rect("整轮可信抓取成果汇总").top());
    assert!(p.rect("新收录图片页").bottom()<p.rect("完整收录作品").top());
    assert!(p.rect("完整收录作品").bottom()<p.rect("部分收录作品").top());
    assert_eq!(p.lines.iter().filter(|(pts,_)|pts[0].y==pts[1].y).count(),4);
    assert!(p.rect("YID").bottom()<p.rect("PID").top() && p.rect("PID").bottom()<p.rect("DID").top());
    p.rect("完整收录 1 个 · 部分收录 1 个");
    p.absent("G");
    let closed=step("30",Some("PID"),310.);
    closed.absent("PID · 本轮 2 个作品");
    assert!(closed.rect("整轮可信抓取成果汇总").top()<p.rect("整轮可信抓取成果汇总").top());
    step("30",Some("其他来源"),310.);
    step("30",Some("G"),310.);
    let p=step("30",Some("S"),310.);
    assert!(p.rect("S").bottom()<p.rect("G").top());
    p.rect("G · 本轮 0 个作品");
    p.rect("S · 本轮 0 个作品");
    let p=step("30",Some("G"),310.);
    p.absent("G · 本轮 0 个作品");
    p.rect("S · 本轮 0 个作品");
    let p=step("40",None,680.);
    p.absent("PID");
    p.absent("S");
    p.rect("DID");
    p.absent("DID · 本轮 1 个作品");
    assert_eq!(db.total_changes(),before);
}

#[test]
fn independent_history_and_exclusive_event_rows() {
    let db=fixture();
    let mut step=panel(&db);
    let p=step("30",Some("更早抓取历史"),600.);
    p.absent("轮次 #3");
    p.absent("closed · 开始 20");
    assert!(p.rect("轮次 #2").top()<p.rect("轮次 #1").top());
    step("30",Some("轮次 #2"),600.);
    step("30",Some("轮次 #1"),600.);
    let p=step("30",None,600.);
    p.rect("closed · 开始 10");
    p.rect("Y · 作品 #3 · released");
    p.absent("Y · 作品 #1 · released");
    p.rect("closed · 开始 20");
    let p=step("30",Some("轮次 #2"),600.);
    p.absent("closed · 开始 20");
    p.rect("closed · 开始 10");
    let p=step("30",Some("失败与恢复情况"),600.);
    p.absent("轮次 #1");
    p.absent("failure · 12");
    p.absent("事件 #3");
    p.absent("事件 #4");
    let p=step("30",Some("事件 #2"),600.);
    assert!(p.rect("recovery · 13").bottom()<p.rect("事件 #1").top());
    let p=step("30",Some("事件 #1"),600.);
    p.absent("recovery · 13");
    p.rect("failure · 12");
    let p=step("40",None,600.);
    p.absent("failure · 12");
    p.rect("事件 #3");
    p.rect("更早抓取历史 · 暂无记录");
}

#[test]
fn rolling_day_uses_closed_round_not_updates_or_midnight() {
    let db=fixture();
    db.execute_batch("UPDATE crawl_task SET updated_at=86400020 WHERE id=10;").unwrap();
    let index=|t| task_detail::index(&db,t).unwrap();
    let recent=|t|index(t).into_iter().filter(|r|r["recent"]==true)
        .map(|r|r["id"].as_i64().unwrap()).collect::<HashSet<_>>();
    let today=recent(86_400_022);
    assert!(!today.contains(&10));
    assert!(today.contains(&20));
    assert!(!recent(86_400_023).contains(&20));
    assert!(today.contains(&30) && today.contains(&50));
    assert!(!today.contains(&33));
    assert!(index(86_400_023).iter().any(|r|r["id"]==10));
    db.execute_batch("UPDATE crawl_round SET ended_at=NULL WHERE id=2").unwrap();
    assert!(!recent(42).contains(&20));
}

#[test]
fn capacity_is_not_a_request_or_download() {
    for (used,limit) in [(0,2048),(3456,65536)] {
        let p=drive(&egui::Context::default(),650.,None,|ui|catalog::cache_status(ui,used,limit,7));
        p.rect(&format!("封面纹理缓存 {used} / 10485760 B"));
        p.rect(&format!("高清临时预览缓存上限 {limit} B"));
        p.rect("缩略图内存缓存命中 7 次");
        p.absent("调用本地文件");
        p.absent("调用本地封面");
        p.absent("已收录图片");
        p.absent("下载成功");
        p.absent("HTTP 200");
        p.absent("本地封面命中");
    }
}

#[test]
fn split_drag_persists_only_on_release() {
    let db=Connection::open_in_memory().unwrap();
    db.execute_batch("CREATE TABLE ui_pref(key TEXT PRIMARY KEY,value TEXT)").unwrap();
    let mut prefs=crate::theme::Display::read(&db).unwrap();
    let ctx=egui::Context::default();
    let mut preview=None;
    let mut render=|t,events,prefs:&mut crate::theme::Display| {
        let mut rects=[egui::Rect::NOTHING;2];
        draw(&ctx,t,1024.,events,|ui|{
            rects=catalog::split(ui,900.,&mut preview,&mut prefs.task_split);
        });
        rects
    };
    let [left,right]=render(0.,vec![],&mut prefs);
    assert!((left.width()/right.width()-35./65.).abs()<0.01);
    assert_eq!(left.height(),900.);
    assert_eq!(left.top(),right.top());
    assert_eq!(left.height(),right.height());
    let divider=left.right_center()+egui::vec2(4.,0.);
    render(1.,vec![Event::PointerMoved(divider),pointer(divider,true)],&mut prefs);
    let end=divider+egui::vec2(150.,0.);
    render(1.1,vec![Event::PointerMoved(end)],&mut prefs);
    prefs.save(&db).unwrap();
    let saved=||db.query_row("SELECT count(*) FROM ui_pref WHERE key='crawl_task_split'",[],|r|r.get::<_,i64>(0)).unwrap();
    assert_eq!(saved(),0);
    render(1.2,vec![pointer(end,false)],&mut prefs);
    prefs.save(&db).unwrap();
    assert_eq!(saved(),1);
    let before=render(1.4,vec![],&mut prefs);
    drive(&ctx,640.,Some("抓取成果"),|ui|catalog::tabs(ui,&mut 1));
    let resumed=render(1.9,vec![],&mut prefs);
    assert_eq!(before,resumed);
    let mut restart=crate::theme::Display::read(&db).unwrap();
    let panes=render(2.,vec![],&mut restart);
    assert!((panes[0].width()-panes[1].width()).abs()<2.);
}

#[test]
fn no_background_open_while_parent_closed_or_reading_history() {
    let db=fixture();
    let mut step=panel(&db);
    step("30",Some("更早抓取历史"),600.);
    let y=step("30",Some("轮次 #2"),600.).rect("closed · 开始 20").top();
    db.execute_batch("UPDATE crawl_task SET status='failed_terminal',fail_count=3 WHERE id=32").unwrap();
    let p=step("30",None,600.);
    assert_eq!(p.rect("closed · 开始 20").top(),y);
    p.absent("Y 任务 #32 · 失败 3 次");
    let p=step("30",Some("当前任务及来源进度"),600.);
    p.rect("Y · failed_terminal · 异常");
    p.rect("Y 任务 #32 · 失败 3 次");
    p.absent("closed · 开始 20");
    let p=step("30",Some("更早抓取历史"),600.);
    p.absent("closed · 开始 20");
}

#[test]
fn independent_pane_wheels_preserve_the_other_reader() {
    let ctx=egui::Context::default();
    let paint=|time,events|draw(&ctx,time,1024.,events,|ui|{
        let panes=catalog::split(ui,280.,&mut None,&mut None);
        catalog::task_panes(ui,panes,|ui,right|{
            let column=if right {"History"} else {"Task"};
            for i in 0..60 {ui.label(format!("{column} {i}"));}
        });
    });
    let scroll=|point|vec![Event::PointerMoved(point),Event::MouseWheel {
        unit:egui::MouseWheelUnit::Point,delta:egui::vec2(0.,-160.),modifiers:Default::default()
    }];
    let first=paint(0.,vec![]);
    let left=first.rect("Task 3").center();
    let right=first.rect("History 3").center();
    paint(0.1,scroll(left));
    for i in 2..20 {paint(i as f64/10.,vec![]);}
    let p=paint(2.,vec![]);
    p.absent("Task 0");
    assert_eq!(p.rect("History 3").center(),right);
    let saved=p.rect("Task 12");
    paint(2.1,scroll(right));
    for i in 22..40 {paint(i as f64/10.,vec![]);}
    let p=paint(4.,vec![]);
    p.absent("History 0");
    assert_eq!(p.rect("Task 12"),saved);
}

#[test]
fn compatible_progress_follows_site_but_never_copies_old_task() {
    let db=fixture();
    let mut step=panel(&db);
    step("30",Some("当前任务及来源进度"),600.);
    step("30",Some("D · running"),600.).rect("D 任务 #30 · 失败 0 次");
    let p=step("40",None,600.);
    p.rect("D 任务 #40 · 失败 0 次");
    p.absent("D 任务 #30 · 失败 0 次");
    step("40",Some("D · running"),600.);
    step("30",None,600.).absent("D 任务 #30 · 失败 0 次");
    let p=step("30",Some("当前任务及来源进度"),600.);
    p.absent("P · running");
    let p=step("50",None,600.);
    p.absent("Y · failed_retryable · 异常");
    p.absent("Y 任务 #50 · 失败 2 次");
}

#[test]
fn port_order_and_gaps_do_not_inherit_metric_dividers() {
    let ports=(7911..=7918).map(|n|json!(format!("P · {n}"))).collect::<Vec<_>>();
    let p=drive(&egui::Context::default(),700.,None,|ui|catalog::port_cards(ui,&mut vec![],&ports));
    let mut bottom=0.;
    for pair in ports.chunks(2) {
        let a=p.rect(pair[0].as_str().unwrap());
        let b=p.rect(pair[1].as_str().unwrap());
        assert!(a.top()>bottom && a.right()<b.left());
        assert_eq!(a.top(),b.top());
        let border=|r:egui::Rect|p.boxes.iter().find(|shape|shape.stroke.width>0. &&
            shape.rect.contains(r.center()) && shape.rect.width()<400.).unwrap().rect;
        assert!(border(a).right()<border(b).left());
        bottom=border(a).bottom();
    }
    p.absent("新收录图片页");
    p.absent("连接状态待核实");
}

#[test]
fn low_frequency_parent_persists_but_children_reset() {
    let db=fixture();
    db.execute_batch(r#"INSERT INTO crawl_task VALUES(41,2,3,'done',31,0,'{"site":"S"}');"#).unwrap();
    let mut step=panel(&db);
    step("30",Some("最近一轮抓取成果"),650.);
    step("30",Some("其他来源"),650.);
    step("30",Some("S"),650.).rect("S · 本轮 0 个作品");
    let p=step("40",None,650.);
    p.rect("S");
    p.absent("G");
    p.absent("S · 本轮 0 个作品");
    p.absent("PID");
    let p=step("50",None,650.);
    p.absent("其他来源");
    p.rect("YID");
    let p=step("30",None,650.);
    p.rect("其他来源");
    p.absent("S");
    p.absent("G");
}

#[test]
fn opening_prefers_proven_faults_before_manual_choice() {
    let db=fixture();
    db.execute_batch("UPDATE crawl_task SET status='failed_terminal',fail_count=1 WHERE id IN (30,31,32)").unwrap();
    for (id,key) in [(32,"Y"),(31,"P"),(30,"D")] {
        let mut step=panel(&db);
        let p=step("30",Some("当前任务及来源进度"),620.);
        p.rect(&format!("{key} 任务 #{id} · 失败 1 次"));
        for (other,site) in [(32,"Y"),(31,"P"),(30,"D")] {
            if other!=id {p.absent(&format!("{site} 任务 #{other} · 失败 1 次"));}
        }
        db.execute("UPDATE crawl_task SET status='running' WHERE id=?",[id]).unwrap();
    }
    let mut step=panel(&db);
    let p=step("30",Some("当前任务及来源进度"),620.);
    p.absent("Y 任务 #32 · 失败 1 次");
    p.absent("Y · running · 异常");
    p.absent("状态正常");
}

#[test]
fn history_switch_never_inherits_round_or_card_detail() {
    let db=fixture();
    db.execute_batch(r#"INSERT INTO crawl_task VALUES(12,2,1,'done',10,0,'{"site":"D"}');"#).unwrap();
    let mut step=panel(&db);
    step("30",Some("更早抓取历史"),680.);
    step("30",Some("轮次 #2"),680.);
    let p=step("40",None,680.);
    p.rect("轮次 #1");
    p.absent("轮次 #2");
    p.absent("closed · 开始 20");
    step("40",Some("最近一轮抓取成果"),680.);
    step("40",Some("DID"),680.).rect("DID · 本轮 1 个作品");
    let p=step("30",None,680.);
    p.rect("DID · 本轮 0 个作品");
    p.absent("DID · 本轮 1 个作品");
    p.absent("轮次 #1");
    let mut restart=panel(&db);
    restart("30",Some("最近一轮抓取成果"),680.).absent("DID · 本轮 0 个作品");
}

#[test]
fn tab_order_and_compact_width_preserve_all_four_entries() {
    let ctx=egui::Context::default();
    let mut tab=0;
    for width in [650.,240.] {
        let p=drive(&ctx,width,Some("抓取成果"),|ui|catalog::tabs(ui,&mut tab));
        let rects=["端口监控","抓取任务","抓取成果","运行状态"].map(|name|p.rect(name));
        for pair in rects.windows(2) {
            assert!(pair[0].right()<pair[1].left() || pair[0].bottom()<pair[1].top());
            if width>500. {assert_eq!(pair[0].top(),pair[1].top());}
        }
        p.absent("全局抓取历史");
        p.absent("来源设置");
    }
}

#[test]
fn source_header_visibility_does_not_close_progress() {
    let db=fixture();
    let ctx=egui::Context::default();
    let mut selection=task_detail::Selection::default();
    let data=task_detail::load(&db,"30",&HashSet::new()).unwrap();
    let mut show=|ui:&mut egui::Ui|task_detail::groups(ui,&mut selection,&data);
    drive(&ctx,650.,Some("当前任务及来源进度"),&mut show);
    let p=drive(&ctx,650.,Some("P · running"),&mut show);
    let at=p.rect("P 任务 #31 · 失败 0 次").center();
    let events=|delta|vec![Event::PointerMoved(at),Event::MouseWheel {
        unit:egui::MouseWheelUnit::Point,delta:egui::vec2(0.,delta),modifiers:Default::default()
    }];
    let t=ctx.input(|i|i.time);
    let p=draw(&ctx,t+0.1,650.,events(-5.),&mut show);
    p.absent("P · running");
    p.rect("P 任务 #31 · 失败 0 次");
    let p=draw(&ctx,t+0.2,650.,events(5.),&mut show);
    p.rect("P · running");
    p.rect("P 任务 #31 · 失败 0 次");
    p.absent("Y 任务 #32 · 失败 0 次");
}
