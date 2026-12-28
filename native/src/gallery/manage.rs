use super::*;
use r275_lab::{download::Service, storage};
use serde_json::{Value, json};
use std::{
    sync::mpsc,
    thread,
    time::{Duration, Instant},
};

mod accounts;
mod artists;
mod sources;
mod catalog;
mod drawer;
mod filters;
mod marker;
pub(crate) mod reveal;
pub(super) use reveal::button as locate;
mod settings;
mod results;
mod task_detail;
mod library;
pub(super) use library::submit_original;
type Reply = mpsc::Receiver<Result<Value>>;

// @state-holder One pending administrative action per window. Workers borrow
// the session writer through Arc, and are joined before the session drains.
#[derive(Default)]
pub(super) struct Management {
    service: Option<Service>,
    downloads: Vec<Reply>,
    recovery: std::collections::VecDeque<CardId>,
    pub(super) awaiting: Option<(CardId,Vec<String>)>,
    board: Value,
    history: bool,
    next: Option<(Panel, Instant)>,
    job: Option<thread::JoinHandle<Result<Value>>>,
    outcome: Value,
    input: String,
    output: String,
    comparison: String,
    draft: Option<r275_lab::filters::Filters>,
    artists: artists::List,
    sources: Option<i64>,
    source_owner: Option<i64>,
    source_account: Option<i64>,
    links: std::collections::HashMap<i64,Vec<Value>>,
    accounts: accounts::Accounts,
    drawer: drawer::State,
    pub(super) target: notices::Target,
    notices_due: Option<f64>,
    pub(super) unread: u64,
    diagnostics: Value,
    journal: Value,
    log_term: String,
    location: Option<std::path::PathBuf>,
    safety: String,
    review: Value,
    review_panel: Option<Panel>,
    folder: String,
    reminders: Value,
    due: Option<Instant>,
    owner: Option<(i64, String)>,
    crawl: Value,
    ports: Value,
    tasks: Value,
    results: results::View,
    library: library::Editor,
    catalog: catalog::Form,
    scan: Option<thread::JoinHandle<Result<()>>>,
    error: String,
}

impl Management {
    pub(super) fn ready(&self) -> bool {
        self.scan.is_none() && self.job.is_none() && self.downloads.is_empty() && self.recovery.is_empty() && self.awaiting.is_none()
    }
    pub fn finish(self) -> Result<()> {
        let work = self
            .job
            .map(|h| h.join().map_err(|_| "management stopped"))
            .transpose()?;
        let scan = self.scan.map(|h| h.join().map_err(|_| "catalog stopped")).transpose()?;
        let service = self.service.map(Service::shutdown).transpose();
        if let Some(result) = scan { result?; }
        if let Some(Err(error)) = work
            && !error.is::<storage::ImportCancelled>()
        {
            return Err(error);
        }
        service?;
        Ok(())
    }
    pub fn download(&mut self, rt: &crate::runtime::Runtime, args: Vec<String>) -> Result<()> {
        if self.service.is_none() {
            self.service = Some(Service::start(rt.writer.clone(), rt.busy.subscribe(), rt.original.clone())?);
        }
        self.downloads
            .push(self.service.as_ref().unwrap().submit(args)?);
        Ok(())
    }
    fn run(&mut self, rt: &crate::runtime::Runtime, args: Vec<String>) {
        let writer = rt.writer.clone();
        if args[0] == "import" || args[0] == "inspect" {
            self.outcome = Value::Null;
        }
        if args[0] != "monitor" && args.get(1).is_none_or(|op| op != "feed") {
            self.error.clear();
        }
        self.job = Some(thread::spawn(move || {
            let a = args.iter().map(String::as_str).collect::<Vec<_>>();
            match a.as_slice() {
                ["inspect", path, other @ ..] => {
                    storage::inspect(path.as_ref(), other.first().map(std::path::Path::new))
                }
                ["preview", source] => settings::preview(source),
                ["import", source, token, safety] => {
                    storage::import_package(&writer, source.as_ref(), token, safety.as_ref())?;
                    Ok(json!({"saved":"管理包已导入，作品已刷新","refresh":true}))
                }
                ["badge"] => {
                    let feed = r275_lab::review::run(&writer, &["feed".into()])?;
                    let completed = crate::sample::completed_sequence(&crate::sample::reader()?)?;
                    Ok(json!({"badge_only":true,"unread":feed["unread"],"completed":completed}))
                }
                ["locate",id,page] => reveal::lookup(id,page),
                ["journal", ..] | ["discover-folders"] => r275_lab::review::run(&writer,&args),
                ["library", view] => library::load(view),
                ["priorities", draft] => library::save(&writer,draft),
                ["find", term] => artists::find(term),
                ["accounts", ..] => accounts::read(&writer, &args[1..]),
                ["logs"] => Ok(
                    json!({"diagnostics":r275_lab::review::run(&writer,&["diagnostics".into()])?}),
                ),
                ["task", id] => {
                    let db = crate::sample::reader()?;
                    task_detail::load(&db,id,&HashSet::new())
                }
                ["monitor", pages @ ..] => {
                    let db = crate::sample::reader()?;
                    let mut q=db.prepare("SELECT coalesce(json_extract(progress_json,'$.site'),'-'),status,count(*),sum(fail_count) FROM crawl_task GROUP BY 1,2 ORDER BY 1")?;
                    let rows=q.query_map([],|r|Ok(json!({"site":r.get::<_,String>(0)?,"state":r.get::<_,String>(1)?,"tasks":r.get::<_,i64>(2)?,"failed":r.get::<_,i64>(3)?})))?
                        .collect::<rusqlite::Result<Vec<_>>>()?;
                    let mut ports = db.prepare("SELECT DISTINCT source,port FROM site_port
                        WHERE enabled=1 ORDER BY source,port")?;
                    let enabled = ports.query_map([], |r| Ok(format!("{} · {}",
                        r.get::<_,String>(0)?, r.get::<_,i64>(1)?)))?
                        .collect::<rusqlite::Result<Vec<_>>>()?;
                    let mut snapshot=json!({"crawl":rows,"ports":enabled});
                    match pages {
                        ["results"]=>snapshot["results"]=results::snapshot(&db)?,
                        ["tasks", selected @ ..]=>{
                            let now=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)?.as_millis() as i64;
                            let list=task_detail::index(&db,now)?;
                            if let [id,rounds @ ..]=selected && list.iter().any(|r|r["id"].to_string()==*id) {
                                let open=rounds.iter().map(|r|r.parse()).collect::<std::result::Result<HashSet<i64>,_>>()?;
                                snapshot["selected"]=task_detail::load(&db,id,&open)?;
                            }
                            snapshot["tasks"]=Value::Array(list);
                        }
                        _=>{}
                    }
                    Ok(snapshot)
                }
                ["review", op, ..] => {
                    let invoke = |cmd: &[String]| r275_lab::review::run(&writer, cmd);
                    let mut view = invoke(&args[1..])?;
                    if matches!(*op, "reminders" | "snooze") {
                        if *op == "snooze" {
                            view = invoke(&["reminders".into(), args[2].clone()])?;
                        }
                        return Ok(json!({"reminders":view,"artist":args[2]}));
                    }
                    if *op=="health" { return Ok(json!({"health":view})); }
                    if matches!(*op, "resolve" | "close") {
                        view = invoke(&["batches".into()])?;
                    }
                    if *op == "decide" {
                        view = invoke(&["pending".into()])?;
                    }
                    let changed = matches!(*op, "archive" | "binding" | "decide" | "approve-image");
                    if matches!(*op, "mark" | "retry-marker") {
                        let feed = invoke(&["feed".into()])?;
                        return Ok(json!({"review":feed,"marker":view["status"]}));
                    }
                    let warn = view.get("folderWarning").cloned();
                    if matches!(*op, "archive" | "binding" | "approve-image") {
                        view = invoke(&["feed".into()])?;
                    }
                    Ok(json!({"review":view,"refresh":changed,"warn":warn}))
                }
                _ => {
                    storage::command(&args)?;
                    Ok(json!({"saved":"操作完成"}))
                }
            }
        }));
    }
}

fn board(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    ui.horizontal(|ui| {
        ui.label("本次任务");
        ui.toggle_value(&mut m.history, "本次完成记录");
        if let Some(total) = m.board["badge"]["completed"].as_u64() {
            ui.label(total.to_string());
        }
        if ui.button("同步文件名").clicked()
            && let Err(e) = m.download(&g.runtime, vec!["sync".into()])
        {
            m.error = e.to_string()
        }
    });
    let mut action = None;
    let mut count = 0;
    for task in ["running", "history"]
        .into_iter()
        .filter(|k| *k == "running" || m.history)
        .flat_map(|k| m.board[k].as_array().into_iter().flatten())
    {
        count += 1;
        let top = ui.separator();
        if m.target
            .download
            .as_ref()
            .is_some_and(|key| key == &format!("{}:{}", task["workId"], task["pageIndex"]))
        {
            top.scroll_to_me(Some(egui::Align::Center));
            m.target.download = None;
        }
        ui.horizontal_wrapped(|ui| {
            ui.strong(format!(
                "#{} · {}",
                task["workId"],
                task["source"].as_str().unwrap_or("")
            ));
            let state = task["status"].as_str().unwrap_or("");
            ui.label(match state {
                "running" => "下载中",
                "pending" => "排队中",
                "completed" if task["present"] == false => "图片已删除",
                "completed" => "已完成",
                "failed" => "失败",
                _ => state,
            });
            if let Some(total) = task["totalBytes"].as_u64().filter(|n| *n > 0) {
                ui.add(
                    egui::ProgressBar::new(
                        task["receivedBytes"].as_u64().unwrap_or(0) as f32 / total as f32,
                    )
                    .desired_width(90.)
                    .show_percentage(),
                );
            }
            let id = task["id"].to_string();
            if matches!(state, "running" | "pending" | "failed") && ui.button("停止").clicked() {
                action = Some(vec!["cancel".into(), id.clone()])
            }
            if state == "completed" && task["present"] == false && ui.button("补回").clicked() {
                action = Some(vec!["retry".into(), id])
            }
        });
        if let Some(path) = task["fileRelPath"].as_str().filter(|s| !s.is_empty()) {
            ui.weak(path);
        }
        if let Some(reason) = task["error"].as_str() {
            ui.weak(match reason {
                "waiting_for_source" => "正在等待可用的原图来源",
                "download_connection" => "连接失败，稍后自动重试",
                "download_timeout" => "请求超时，稍后自动重试",
                _ => reason,
            });
        }
    }
    if let Some((id,_))=&m.awaiting {
        ui.label(format!("作品 #{id} · 等待高清原图"));
    } else if count == 0 {
        ui.weak(if m.board["badge"]["completed"].as_u64().unwrap_or_default() > 0 {
            "本次下载已完成"
        } else {
            "暂无下载任务"
        });
    }
    if let Some(args) = action
        && let Err(e) = m.download(&g.runtime, args)
    {
        m.error = e.to_string()
    }
}

pub(super) fn show(g: &mut Gallery, ctx: &egui::Context) -> Result<()> {
    let mut refresh = false;
    let m = &mut g.management;
    if m.scan.as_ref().is_some_and(|h| h.is_finished()) {
        if let Err(e) = m.scan.take().unwrap().join().map_err(|_| "catalog stopped")? {
            m.error = e.to_string();
        }
        m.next = None;
    }
    if m.job.as_ref().is_some_and(|h| h.is_finished()) {
        match m
            .job
            .take()
            .unwrap()
            .join()
            .map_err(|_| "management failed")?
        {
            Err(e) => m.error = e.to_string(),
            Ok(v) if v["reveal"].is_string() => m.location=v["reveal"].as_str().map(Into::into),
            Ok(v) if v["library"].is_string() => {
                if g.bar.panel == Some(Panel::Settings) {
                    m.library = library::Editor::from(v);
                }
            }
            Ok(v) if v["journal"].is_array() => m.journal = v["journal"].clone(),
            Ok(v) if v["health"].is_object() => m.drawer.loaded=false,
            Ok(v) if v["found"].is_array() => m.artists.found(v)?,
            Ok(mut v) if v["directory"].is_object() => {
                m.links=serde_json::from_value(v["links"].take())?;
                m.artists.load(v["directory"].take())?;
            }
            Ok(v) if v["accounts"].is_array() => m.accounts.loaded(v),
            Ok(v) if v["diagnostics"].is_object() => m.diagnostics = v["diagnostics"].clone(),
            Ok(v) if v["task"].is_object() => m.target.task = v,
            Ok(v) if v["reminders"].is_object() => {
                m.due = v["reminders"]["nextDueInMs"]
                    .as_u64()
                    .map(|ms| Instant::now() + Duration::from_millis(ms.min(86400000)));
                m.reminders = v
            }
            Ok(v) if v["badge_only"] == true => {
                m.unread = v["unread"].as_u64().unwrap_or(0);
                if v["completed"]
                    .as_i64()
                    .is_some_and(|seq| seq > g.data.completed)
                    && g.detail.is_none()
                    && !g.actions.reading_view()
                {
                    g.actions.queue(Request::Refresh)?;
                }
            }
            Ok(mut v) if v["crawl"].is_array() => {
                m.crawl = v["crawl"].take();
                m.ports = v["ports"].take();
                if v["tasks"].is_array() {
                    m.tasks=v["tasks"].take();
                    if !m.target.task.is_null() && v["selected"]["id"]==m.target.task["id"] {
                        m.target.task=v["selected"].take();
                    }
                }
                if g.bar.panel == Some(Panel::Crawl) && m.catalog.tab == 2 && v["results"].is_object() {
                    m.results.update(v["results"].take(), ctx.input(|i| i.time));
                }
            }
            Ok(mut v) if !v["review"].is_null() => {
                refresh = v["refresh"] == true;
                if let Some(n) = v["review"]["unread"].as_u64() {
                    m.unread = n;
                    m.notices_due = Some(ctx.input(|i| i.time) + 0.5);
                }
                if let Some(state) = v["marker"].as_str() {
                    m.error = match state {
                        "completed" => "历史标记点计算完成",
                        "partial" => "历史标记点部分失败，请在通知中重试",
                        _ => "历史标记点计算失败，请在通知中重试",
                    }.into();
                }
                if let Some(w) = v["warn"].as_str() { m.error = w.into(); }
                m.review = v["review"].take();
            }
            Ok(v) => {
                if v["refresh"] == true {
                    refresh = true;
                }
                m.outcome = v;
            }
        }
    }
    if refresh {
        g.reset();
        g.cache.refresh();
        g.actions.queue(Request::Refresh)?;
    }
    let m = &mut g.management;
    m.downloads.retain(|rx| {
        match rx.try_recv() {
            Ok(Ok(v)) if v["running"].is_array() => {
                g.data.downloads.clear();
                for item in ["history", "running"]
                    .into_iter()
                    .flat_map(|k| v[k].as_array().into_iter().flatten())
                {
                    if let Some(page) = item["pageIndex"].as_u64()
                        && let Some(id) = item["workId"].as_u64()
                        && let Some(status) = item["status"].as_str()
                    {
                        let state = if item["error"] == "waiting_for_source" {
                            "waiting"
                        } else if item["present"] == false {
                            "deleted"
                        } else {
                            status
                        };
                        g.data.downloads.insert((id as u32, page as u32), state.into());
                    }
                }
                ctx.request_repaint();
                m.board = v;
            }
            Ok(Ok(_)) => m.next = None,
            Ok(Err(e)) => m.error = e.to_string(),
            Err(mpsc::TryRecvError::Empty) => return true,
            Err(_) => m.error = "下载服务已关闭".into(),
        }
        false
    });
    if m.awaiting.as_ref().is_some_and(|(id,_)|g.detail!=Some(*id) || !g.actions.hd.pending) {
        let (_,args)=m.awaiting.take().unwrap();
        m.download(&g.runtime,args)?;
    }
    // Feed the same bounded service as a detail click, without filling its channel.
    while m.downloads.len() < 8 && let Some(card) = m.recovery.pop_front() {
        m.download(&g.runtime,vec!["add".into(),card.work.to_string(),
            format!("page={}",card.page.unwrap_or(0))])?;
    }
    if m.job.is_none() && let Some(id)=m.catalog.request.take() {
        if g.bar.panel==Some(Panel::Crawl) {m.run(&g.runtime,vec!["task".into(),id]);}
    }
    let watching = m.service.is_some()
        && g.bar.panel.is_none()
        && (m.board["running"].as_array().is_some_and(|v| !v.is_empty())
            || m.board.is_null());
    let poll = if watching {
        Some(Panel::Downloads)
    } else {
        g.bar.panel
    };
    if let Some(panel @ (Panel::Downloads | Panel::Crawl)) = poll {
        if m.next
            .is_none_or(|(p, t)| p != panel || t <= Instant::now())
            && m.job.is_none() && m.downloads.is_empty()
        {
            if panel == Panel::Downloads {
                m.download(&g.runtime, vec!["panel".into()])?
            } else {
                let mut args = vec!["monitor".into()];
                if m.catalog.tab == 2 { args.push("results".into()); }
                if m.catalog.tab == 1 {
                    args.push("tasks".into());
                    if let Some(id)=m.target.task["id"].as_str() {
                        args.push(id.into());
                        args.extend(m.catalog.details.prior.iter().map(i64::to_string));
                    }
                }
                m.run(&g.runtime, args)
            }
            m.next = Some((panel, Instant::now() + Duration::from_millis(500)));
        }
        ctx.request_repaint_after(Duration::from_millis(if watching { 500 } else { 100 }));
    }

    if g.bar.panel.is_none() && g.detail.is_none() && g.actions.ready() && m.ready() {
        let now = ctx.input(|i| i.time);
        let due = *m.notices_due.get_or_insert(now + 2.);
        if due <= now && !ctx.input(|i| i.pointer.any_down() || i.smooth_scroll_delta.y != 0.) {
            m.notices_due = Some(now + 3.);
            m.run(&g.runtime, vec!["badge".into()]);
        } else {
            ctx.request_repaint_after(Duration::from_secs_f64((due - now).max(0.1)));
        }
    }
    drawer::show(g, ctx)?;
    marker::confirm(g, ctx);
    Ok(())
}

pub(super) use drawer::dismiss;
