use super::*;
use rusqlite::Connection;

#[derive(Default)]
pub(super) struct Selection {
    group: Option<usize>,
    last: Option<i64>,
    progress: Option<String>,
    card: Option<String>,
    pub(super) prior: HashSet<i64>,
    failures: HashSet<String>,
    event: Option<i64>,
    hide_sources: bool,
    more: bool,
    other: HashSet<String>,
}

fn site(row:&Value)->&str { row["site"].as_str().unwrap() }

pub(super) fn index(db:&Connection,now:i64)->Result<Vec<Value>> {
    let mut q=db.prepare("SELECT t.id,t.artist_id,t.status,r.ended_at,r.status
        FROM crawl_task t LEFT JOIN crawl_round r ON r.id=t.round_id ORDER BY t.updated_at DESC,t.id DESC")?;
    let rows=q.query_map([],|r|{
        let status=r.get::<_,String>(2)?;
        let end=r.get::<_,Option<i64>>(3)?;
        let recent=status!="done" || (r.get::<_,Option<String>>(4)?.as_deref()==Some("closed")
            && end.is_some_and(|v|(now-86_400_000..=now).contains(&v)));
        Ok(json!({"id":r.get::<_,i64>(0)?,"artist":r.get::<_,i64>(1)?,"state":status,"recent":recent}))
    })?;
    Ok(rows.collect::<rusqlite::Result<Vec<_>>>()?)
}

pub(super) fn load(db:&Connection,id:&str,open:&HashSet<i64>)->Result<Value> {
    let tx=db.unchecked_transaction()?;
    let row=tx.query_row("SELECT artist_id,status,fail_count,updated_at,round_id FROM crawl_task WHERE id=?",
        [id],|r|Ok(json!({"artist":r.get::<_,Option<i64>>(0)?,"state":r.get::<_,String>(1)?,
        "failures":r.get::<_,i64>(2)?,"updated":r.get::<_,i64>(3)?,"round":r.get::<_,Option<i64>>(4)?})))?;
    let artist=row["artist"].as_i64();
    let round=row["round"].as_i64();
    let mut q=tx.prepare("SELECT DISTINCT r.id,r.started_at,r.status FROM crawl_round r JOIN crawl_task t
        ON t.round_id=r.id WHERE t.artist_id=? AND (r.started_at,r.id) <
        (SELECT started_at,id FROM crawl_round WHERE id=?) ORDER BY r.started_at DESC,r.id DESC")?;
    let mut history=q.query_map((artist,round),|r|Ok(json!({"id":r.get::<_,i64>(0)?,
        "start":r.get::<_,i64>(1)?,"state":r.get::<_,String>(2)?})))?.collect::<rusqlite::Result<Vec<_>>>()?;
    if !open.is_empty() {
        let mut works=tx.prepare("SELECT source,work_id,release_state FROM crawl_work
            WHERE round_id=? AND artist_id=? ORDER BY source,work_id")?;
        for entry in &mut history {
            let n=entry["id"].as_i64().unwrap();
            if open.contains(&n) {
                let records=works.query_map((n,artist),|r|Ok(json!([r.get::<_,String>(0)?,
                    r.get::<_,i64>(1)?,r.get::<_,String>(2)?])))?.collect::<rusqlite::Result<Vec<_>>>()?;
                entry["works"]=Value::Array(records);
            }
        }
    }
    let mut q=tx.prepare("SELECT id,json_extract(progress_json,'$.site'),status,fail_count FROM crawl_task
        WHERE artist_id=? AND round_id=? AND json_extract(progress_json,'$.site') IS NOT NULL
        ORDER BY id=? DESC,updated_at DESC,id DESC")?;
    let tasks=q.query_map((artist,round,id),|r|Ok(json!({"task":r.get::<_,i64>(0)?,
        "site":r.get::<_,String>(1)?,"state":r.get::<_,String>(2)?,"failures":r.get::<_,i64>(3)?})))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut q=tx.prepare("SELECT source,count(DISTINCT work_id),count(DISTINCT CASE WHEN release_state='released' THEN work_id END),
        count(DISTINCT CASE WHEN release_state='partial_released' THEN work_id END) FROM crawl_work
        WHERE artist_id=? AND round_id=? GROUP BY source")?;
    let works=q.query_map((artist,round),|r|Ok((r.get::<_,String>(0)?,[r.get::<_,i64>(1)?,r.get::<_,i64>(2)?,r.get::<_,i64>(3)?])))?
        .collect::<rusqlite::Result<std::collections::HashMap<_,_>>>()?;
    let mut sites=vec![];
    for key in r275_lab::SITES.lines().filter_map(|s|s.split_once('\t').map(|v|v.0)) {
        let task=tasks.iter().find(|t|site(t)==key);
        if task.is_none() && !works.contains_key(key) {continue;}
        let mut item=task.cloned().unwrap_or_else(||json!({"site":key}));
        let [total,full,partial]=works.get(key).copied().unwrap_or_default();
        item["works"]=json!(total);
        item["full"]=json!(full);
        item["partial"]=json!(partial);
        sites.push(item);
    }
    let mut q=tx.prepare("SELECT rowid,ts,kind FROM crawl_task_event WHERE task_id=? AND kind IN ('failure','recovery') ORDER BY ts DESC,rowid DESC")?;
    let events=q.query_map([id],|r|Ok(json!({"id":r.get::<_,i64>(0)?,"at":r.get::<_,i64>(1)?,
        "kind":r.get::<_,String>(2)?})))?.collect::<rusqlite::Result<Vec<_>>>()?;
    let totals=if artist.is_some() && round.is_some() {
        tx.query_row("SELECT count(DISTINCT CASE WHEN release_state='released' THEN work_id END),
            count(DISTINCT CASE WHEN release_state='partial_released' THEN work_id END)
            FROM crawl_work WHERE round_id=? AND artist_id=?",(round,artist),
            |r|Ok(json!([null,r.get::<_,i64>(0)?,r.get::<_,i64>(1)?])))?
    } else {Value::Null};
    Ok(json!({"task":row,"id":id,"history":history,"sites":sites,"metrics":totals,"events":events}))
}

fn toggle(selected:&mut Option<String>,key:&str) {
    *selected=(selected.as_deref()!=Some(key)).then(||key.into());
}

fn problem(row:&Value)->bool {
    matches!(row["state"].as_str(),Some("failed_retryable"|"failed_terminal")) && row["failures"].as_i64().is_some_and(|n|n>0)
}

fn progress(ui:&mut egui::Ui,s:&mut Selection,sites:&[Value]) {
    if ui.rect_contains_pointer(ui.clip_rect()) {
        let delta=ui.input(|i|i.smooth_scroll_delta.y);
        if delta!=0. {s.hide_sources=delta<0. && s.progress.is_some();}
    }
    for item in sites {
        let key=site(item);
        let status=item["state"].as_str().unwrap_or("未知");
        let alert=if problem(item) {" · 异常"} else {""};
        if !s.hide_sources && ui.selectable_label(s.progress.as_deref()==Some(key),format!("{key} · {status}{alert}")).clicked() {
            toggle(&mut s.progress,key);
        }
        if s.progress.as_deref()==Some(key) {
            if let Some(task)=item["task"].as_i64() {
                ui.label(format!("{key} 任务 #{task} · 失败 {} 次",item["failures"]));
            } else {ui.weak("暂无任务进度");}
        }
    }
}

fn recent(ui:&mut egui::Ui,s:&mut Selection,row:&Value,sites:&[Value]) {
    let primary=|item:&Value|matches!(site(item),"Y"|"P"|"D");
    let cards:Vec<_>=sites.iter().filter(|x|primary(x)).collect();
    results::connected(ui,cards.len(),|ui,i| {
        let item=cards[i];
        let key=site(item);
        let active=s.card.as_deref()==Some(key);
        let title=ui.selectable_label(active,format!("{key}ID"));
        ui.label(format!("{} 个作品",item["works"]));
        ui.label(item["state"].as_str().unwrap_or("进度未知"));
        let action=ui.button(if active {"收起"} else {"查看详情"});
        if title.clicked() || action.clicked() {toggle(&mut s.card,key);}
    });
    let detail=|ui:&mut egui::Ui,item:&Value,title:String| {
        ui.label(format!("{title} · 本轮 {} 个作品",item["works"]));
        ui.label(format!("完整收录 {} 个 · 部分收录 {} 个",item["full"],item["partial"]));
    };
    if let Some(item)=cards.iter().find(|x|Some(site(x))==s.card.as_deref()) {
        detail(ui,item,format!("{}ID",site(item)));
    }
    if sites.len()>cards.len() {
        if ui.selectable_label(s.more,"其他来源").clicked() {s.more=!s.more;}
        if s.more {
            for item in sites.iter().filter(|x|!primary(x)) {
                let key=site(item);
                if ui.selectable_label(s.other.contains(key),key).clicked() && !s.other.remove(key) {
                    s.other.insert(key.into());
                }
                if s.other.contains(key) {detail(ui,item,key.into());}
            }
        }
    } else {s.more=false;}
    ui.strong("整轮可信抓取成果汇总");
    results::metrics(ui,&row["metrics"]);
}

pub(super) fn groups(ui:&mut egui::Ui,s:&mut Selection,row:&Value) {
    let history=row["history"].as_array().unwrap();
    let sites=row["sites"].as_array().unwrap();
    let task=row["id"].as_str().unwrap().parse::<i64>().unwrap();
    let switched=s.last.is_some_and(|old|old!=task);
    let fresh=sites.iter().filter(|x|problem(x)).map(site).find(|k|switched || !s.failures.contains(*k));
    if switched {
        s.prior.clear();
        s.hide_sources=false;
        s.event=None;
        s.other.clear();
        for selected in [&mut s.card,&mut s.progress] {
            if !sites.iter().any(|x|Some(site(x))==selected.as_deref()) { *selected=None; }
        }
    }
    if s.last.is_some() && s.group==Some(3) && (switched || s.progress.is_none()) && let Some(key)=fresh {
        s.progress=Some(key.into());
    }
    s.last=Some(task);
    s.failures=sites.iter().filter(|x|problem(x)).map(|x|site(x).into()).collect();
    for (i,title) in [(3,"当前任务及来源进度"),(0,"最近一轮抓取成果"),(1,"失败与恢复情况"),(2,"更早抓取历史")] {
        if i==2 && history.is_empty() {ui.weak("更早抓取历史 · 暂无记录");continue;}
        if ui.selectable_label(s.group==Some(i),title).clicked() {
            s.group=(s.group!=Some(i)).then_some(i);
            if s.group==Some(3) {
                s.hide_sources=false;
                s.progress=sites.iter().find(|x|problem(x)).map(|x|site(x).into());
            }
            s.prior.clear();
        }
        if s.group!=Some(i) {continue;}
        match i {
            0=>recent(ui,s,row,sites),
            1=>{
                ui.label(format!("失败次数 {}",row["task"]["failures"]));
                for event in row["events"].as_array().unwrap() {
                    let id=event["id"].as_i64().unwrap();
                    if ui.selectable_label(s.event==Some(id),format!("事件 #{id}")).clicked() {
                        s.event=(s.event!=Some(id)).then_some(id);
                    }
                    if s.event==Some(id) {ui.label(format!("{} · {}",event["kind"].as_str().unwrap(),event["at"]));}
                }
            }
            2=>for item in history {
                let id=item["id"].as_i64().unwrap();
                if ui.selectable_label(s.prior.contains(&id),format!("轮次 #{id}")).clicked() && !s.prior.remove(&id) {
                    s.prior.insert(id);
                }
                if s.prior.contains(&id) {
                    ui.label(format!("{} · 开始 {}",item["state"].as_str().unwrap(),item["start"]));
                    if item["works"].is_null() {ui.weak("正在加载历史作品");}
                    for work in item["works"].as_array().into_iter().flatten() {
                        ui.label(format!("{} · 作品 #{} · {}",work[0].as_str().unwrap(),work[1],work[2].as_str().unwrap()));
                    }
                }
            },
            _=>progress(ui,s,sites),
        }
    }
}
