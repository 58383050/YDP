use super::*;

#[test]
fn paused_hover_outlives_scroll_without_extending_siblings() {
    let mut s=Screen::new();
    s.arrive(1.,&[1]);
    s.arrive(2.,&[1,2]);
    let p=s.arrive(3.,&[1,2,3,4,5,6]);
    let at=p.rect("Owner 2已加入").center();
    s.input(4.,wheel(at,-3.));
    s.frame(4.35);
    let p=s.frame(6.27);
    p.rect("Owner 1已加入");
    p.rect("Owner 2已加入");
    // The first row expires even though the second is still hovered.
    let p=s.frame(6.32);
    p.absent("Owner 1已加入");
    p.rect("Owner 2已加入");
    s.input(6.35,vec![Event::PointerGone]);
    let p=s.frame(8.5);
    p.rect("Owner 2已加入");
    p.absent("Owner 3已加入");
    s.frame(9.6).absent("Owner 2已加入");
}

#[test]
fn theme_and_short_track_clipping() {
    let mut fills=vec![];
    for theme in [egui::Visuals::dark(),egui::Visuals::light()] {
        let mut s=Screen::new();
        s.ctx.set_visuals(theme);
        s.view.update(batch(&(1..=24).collect::<Vec<_>>()),1.);
        s.frame(1.);
        let small=s.frame(1.016);
        let short=small.thumb(5.).unwrap();
        assert!(short.height()<32.);
        assert!(short.bottom()<small.rect("Owner 1").top());
        let p=s.frame(1.16);
        let bar=p.thumb(5.).unwrap();
        assert_eq!(bar.height(),32.);
        let fill=|paint:&Paint,r:Rect|paint.boxes.iter().find(|x|x.rect==r).unwrap().fill;
        fills.push(fill(&p,bar));
        let p=s.input(1.2,vec![Event::PointerMoved(bar.center())]);
        let hovered=p.thumb(8.).unwrap();
        assert_eq!(hovered.height(),32.);
        assert_ne!(fill(&p,hovered),*fills.last().unwrap());
        p.absent("A");
        p.absent("0-9");
        p.absent("定位到首字母");
        p.absent("Owner 4已加入");
    }
    assert_ne!(fills[0],fills[1]);
}

#[test]
fn count_wraps_as_one_label_and_keeps_source_buttons_below() {
    let mut s=Screen::new();
    s.arrive(1.,&[1,2]);
    s.click(1.3,"Y");
    s.click(1.4,"D");
    let wide=s.frame(1.6);
    let status="已选 2 个来源";
    assert!(wide.rect(status).left()>wide.rect("抓取来源").right());
    s.width=wide.rect(status).width()+33.;
    s.frame(1.7);
    let p=s.frame(1.8);
    assert!(p.rect(status).top()>=p.rect("抓取来源").bottom());
    assert!(p.rect(status).bottom()<=p.rect("Y").top());
    assert!((p.rect(status).height()-wide.rect(status).height()).abs()<1.);
    p.absent("共 3 个来源");
    p.rect("Owner 1");
    p.rect("Owner 2");
}

#[test]
fn long_integer_and_read_only_metrics_keep_filter_and_page() {
    let mut s=Screen::new();
    s.view.leave();
    let mut data=batch(&(1..=42).collect::<Vec<_>>());
    data["metrics"]=json!([123456789012345_i64,1200,5]);
    s.view.update(data,0.);
    s.frame(0.1);
    s.click(0.2,"Y");
    s.click(0.4,"2");
    s.width=250.;
    let p=s.frame(1.);
    let value="123,456,789,012,345 页";
    assert!(p.rect(value).right()<s.width);
    assert!(p.rect(value).bottom()<p.rect("新收录图片页").top()+2.);
    p.rect("1,200 个");
    p.rect("5 个");
    for name in ["完整收录作品","部分收录作品",value] {
        let p=s.click(1.5,name);
        p.rect("Owner 42");
        p.absent("Owner 40");
        p.rect("已选 1 个来源");
        p.absent("目录任务");
        assert!(!p.labels.iter().any(|(text,_,_)|text.contains("最近核实") || text.contains("private-id")));
    }
}

#[test]
fn shared_timestamp_is_never_derived_from_one_metric_or_poll() {
    let mut s=Screen::new();
    let before=s.frame(1.).rect("抓取来源");
    for (i,values) in [json!([null,3,5]),json!([20,4,6]),json!([20,4,6])].into_iter().enumerate() {
        let mut data=batch(&[1,2]);
        data["metrics"]=values;
        s.view.update(data,2000.+i as f64);
        let p=s.frame(2000.+i as f64);
        assert_eq!(p.rect("抓取来源"),before);
        assert!(!p.labels.iter().any(|(text,_,_)|text.starts_with("最近核实") || text.contains("刚刚")));
        assert_eq!(p.lines.iter().filter(|(points,_)|points[0].y<p.rect("清空搜索").top()).count(),2);
    }
}

#[test]
fn source_and_text_visibility_survive_a_reader_round_trip() {
    let mut s=Screen::new();
    s.view.leave();
    let ids=(1..=50).collect::<Vec<_>>();
    s.arrive(0.1,&ids);
    s.click(0.4,"画师名 / 别名 / UID");
    s.input(0.5,vec![Event::Paste("Owner".into())]);
    s.click(0.6,"Y");
    s.click(0.7,"D");
    s.click(0.8,"Owner 2");
    let first=s.frame(1.);
    let at=first.rect("Owner 4").center();
    s.input(1.1,wheel(at,-6.));
    let hidden=s.frame(1.2);
    hidden.absent("清空搜索");
    hidden.absent("抓取来源");
    hidden.rect("YID");
    s.input(1.3,wheel(at,6.));
    let shown=s.frame(1.4);
    shown.rect("Owner");
    shown.rect("已选 2 个来源");
    shown.rect("YID");
    shown.absent("DID");
    s.click(1.5,"2");
    s.view.leave();
    s.frame(2.).rect("正在加载抓取成果");
    let p=s.arrive(2.3,&ids);
    p.rect("Owner 21");
    p.absent("Owner 1");
    p.rect("已选 2 个来源");
    p.rect("Owner");
    let mut restart=Screen::new();
    restart.view.leave();
    let p=restart.arrive(0.1,&ids);
    p.rect("Owner 1");
    p.rect("全部来源");
    p.absent("Owner 21");
    p.absent("YID");
}

#[test]
fn simultaneous_ties_keep_distinct_targets_and_ignore_duplicate_updates() {
    let mut s=Screen::new();
    let mut data=batch(&[3,1,2]);
    for row in data["owners"].as_array_mut().unwrap() {row["first"]=json!(42);}
    s.view.update(data.clone(),1.);
    s.frame(1.);
    s.view.update(data,1.2);
    let p=s.frame(1.3);
    for n in [1,2,3] {
        let label=format!("Owner {n}已加入");
        assert_eq!(p.labels.iter().filter(|r|r.0==label).count(),1);
    }
    let p=s.click(2.,"Owner 1已加入");
    p.absent("Owner 1已加入");
    p.rect("Owner 2已加入");
    p.rect("Owner 3已加入");
    p.absent("DID");
    s.frame(6.35).absent("Owner 2已加入");
}

#[test]
fn new_failure_below_fold_does_not_scroll_the_task_reader() {
    let ctx=egui::Context::default();
    let mut selection=task_detail::Selection::default();
    let mut data=json!({"id":"301","history":[],"events":[],"sites":[
        {"site":"Y","task":301,"state":"running","failures":0},
        {"site":"P","task":302,"state":"running","failures":0},
        {"site":"D","task":303,"state":"running","failures":0}
    ]});
    let mut frame=|t,events,row:&Value|draw(&ctx,t,600.,events,|ui|{
        egui::ScrollArea::vertical().min_scrolled_height(0.).max_height(48.).show(ui,|ui|{
            task_detail::groups(ui,&mut selection,row);
        });
    });
    let header="当前任务及来源进度";
    let at=frame(0.,vec![],&data).rect(header).center();
    frame(0.1,vec![Event::PointerMoved(at),pointer(at,true)],&data);
    frame(0.2,vec![pointer(at,false)],&data);
    let p=frame(0.3,vec![Event::PointerGone],&data);
    p.absent("D · running");
    let top=p.rect(header);
    data["sites"][2]["state"]=json!("failed_retryable");
    data["sites"][2]["failures"]=json!(2);
    for t in [1.,1.2,1.6] {
        let p=frame(t,vec![],&data);
        assert_eq!(p.rect(header),top);
        p.absent("D 任务 #303 · 失败 2 次");
    }
    let p=draw(&ctx,2.,600.,vec![],|ui|task_detail::groups(ui,&mut selection,&data));
    p.rect("D 任务 #303 · 失败 2 次");
    p.absent("Y 任务 #301 · 失败 0 次");
}

