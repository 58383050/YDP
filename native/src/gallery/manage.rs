use super::*;
use r275_lab::{download::Service, storage};
use serde_json::{Value, json};
use std::{
    sync::mpsc,
    thread,
    time::{Duration, Instant},
};

mod catalog;
mod filters;
mod settings;
type Reply = mpsc::Receiver<Result<Value>>;

// @state-holder One pending administrative action per window. Workers borrow
// the session writer through Arc, and are joined before the session drains.
#[derive(Default)]
pub(super) struct Management {
    service: Option<Service>,
    downloads: Vec<Reply>,
    board: Value,
    history: bool,
    next: Option<(Panel, Instant)>,
    job: Option<thread::JoinHandle<Result<Value>>>,
    outcome: Value,
    input: String,
    output: String,
    comparison: String,
    draft: Option<r275_lab::filters::Filters>,
    search: String,
    safety: String,
    review: Value,
    review_panel: Option<Panel>,
    folder: String,
    reminders: Value,
    due: Option<Instant>,
    owner: Option<(i64, String)>,
    crawl: Value,
    catalog: catalog::Form,
    error: String,
}

impl Management {
    pub(super) fn ready(&self) -> bool {
        self.job.is_none() && self.downloads.is_empty()
    }
    pub fn finish(self) -> Result<()> {
        let work = self
            .job
            .map(|h| h.join().map_err(|_| "management stopped"))
            .transpose()?;
        let service = self.service.map(Service::shutdown).transpose();
        if let Some(reply) = work {
            reply?;
        }
        service?;
        Ok(())
    }
    pub fn download(&mut self, rt: &crate::runtime::Runtime, args: Vec<String>) -> Result<()> {
        if self.service.is_none() {
            self.service = Some(Service::start(rt.writer.clone(), rt.busy.subscribe())?);
        }
        self.downloads
            .push(self.service.as_ref().unwrap().submit(args)?);
        Ok(())
    }
    fn run(&mut self, rt: &crate::runtime::Runtime, args: Vec<String>) {
        let writer = rt.writer.clone();
        let foreground = rt.busy.subscribe();
        if args[0] == "preview" || args[0] == "import" || args[0] == "inspect" {
            self.outcome = Value::Null;
        }
        if args[0] != "monitor" {
            self.error.clear();
        }
        self.job = Some(thread::spawn(move || {
            let a = args.iter().map(String::as_str).collect::<Vec<_>>();
            match a.as_slice() {
                ["inspect", path, other @ ..] => {
                    storage::inspect(path.as_ref(), other.first().map(std::path::Path::new))
                }
                ["preview", source] => storage::preview("sample.db".as_ref(), source.as_ref()),
                ["import", source, token, safety] => {
                    storage::import_package(&writer, source.as_ref(), token, safety.as_ref())?;
                    Ok(json!({"saved":"管理包已导入，作品已刷新","refresh":true}))
                }
                ["login"] => {
                    r275_lab::login::command(&["BILIBILI".into()])?;
                    Ok(json!({"saved":"账号已验证"}))
                }
                ["catalog", ..] => {
                    r275_lab::crawl::run(&writer, &args[1..], foreground)?;
                    Ok(json!({"catalog":true}))
                }
                ["monitor"] => {
                    let db = crate::sample::reader()?;
                    let mut q=db.prepare("SELECT coalesce(json_extract(progress_json,'$.site'),'-'),status,count(*),sum(fail_count) FROM crawl_task GROUP BY 1,2 ORDER BY 1")?;
                    let rows=q.query_map([],|r|Ok(json!({"site":r.get::<_,String>(0)?,"state":r.get::<_,String>(1)?,"tasks":r.get::<_,i64>(2)?,"failed":r.get::<_,i64>(3)?})))?
                        .collect::<rusqlite::Result<Vec<_>>>()?;
                    Ok(json!({"crawl":rows}))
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
                    if *op == "decide" {
                        view = invoke(&["pending".into()])?;
                    }
                    Ok(json!({"review":view}))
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
        if ui
            .selectable_value(&mut m.history, false, "本次任务")
            .clicked()
            | ui.selectable_value(&mut m.history, true, "历史记录")
                .clicked()
        {
            m.next = None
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
        .flat_map(|k| m.board[k].as_array().into_iter().flatten())
    {
        count += 1;
        ui.separator();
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
    if count == 0 {
        ui.weak("暂无下载任务");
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
    if m.job.as_ref().is_some_and(|h| h.is_finished()) {
        match m
            .job
            .take()
            .unwrap()
            .join()
            .map_err(|_| "management failed")?
        {
            Err(e) => m.error = e.to_string(),
            Ok(v) if v["reminders"].is_object() => {
                m.due = v["reminders"]["nextDueInMs"]
                    .as_u64()
                    .map(|ms| Instant::now() + Duration::from_millis(ms.min(86400000)));
                m.reminders = v
            }
            Ok(v) if v["catalog"] == true => m.next = None,
            Ok(v) if v["crawl"].is_array() => m.crawl = v["crawl"].clone(),
            Ok(v) if !v["review"].is_null() => m.review = v["review"].clone(),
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
                if !m.history {
                    g.data.downloads.clear();
                    for item in ["history", "running"]
                        .into_iter()
                        .flat_map(|k| v[k].as_array().into_iter().flatten())
                    {
                        if item["pageIndex"] == 0
                            && let Some(id) = item["workId"].as_u64()
                            && let Some(status) = item["status"].as_str()
                        {
                            let state = if item["error"] == "waiting_for_source" {
                                "waiting"
                            } else {
                                status
                            };
                            g.data.downloads.insert(id as u32, state.into());
                        }
                    }
                    ctx.request_repaint();
                }
                m.board = v;
            }
            Ok(Ok(_)) => m.next = None,
            Ok(Err(e)) => m.error = e.to_string(),
            Err(mpsc::TryRecvError::Empty) => return true,
            Err(_) => m.error = "下载服务已关闭".into(),
        }
        false
    });
    let watching = m.service.is_some()
        && g.bar.panel.is_none()
        && (m.history
            || m.board["running"].as_array().is_some_and(|v| !v.is_empty())
            || m.board.is_null());
    let poll = if watching {
        Some(Panel::Downloads)
    } else {
        g.bar.panel
    };
    if let Some(panel @ (Panel::Downloads | Panel::Crawl)) = poll {
        if m.next
            .is_none_or(|(p, t)| p != panel || t <= Instant::now())
            && m.ready()
        {
            if panel == Panel::Downloads {
                if watching {
                    m.history = false;
                }
                m.download(
                    &g.runtime,
                    vec![if m.history {
                        "history".into()
                    } else {
                        "panel".into()
                    }],
                )?
            } else {
                m.run(&g.runtime, vec!["monitor".into()])
            }
            m.next = Some((panel, Instant::now() + Duration::from_millis(500)));
        }
        ctx.request_repaint_after(Duration::from_millis(if watching { 500 } else { 100 }));
    }

    let Some(panel) = g.bar.panel else {
        m.review_panel = None;
        m.draft = None;
        if !m.ready() {
            ctx.request_repaint_after(Duration::from_millis(50))
        }
        if !watching {
            m.next = None;
        }
        return Ok(());
    };
    if panel == Panel::Artists
        && let Some(t) = m.due
    {
        if t <= Instant::now() && m.ready() {
            m.due = Some(Instant::now() + Duration::from_secs(60));
            m.run(
                &g.runtime,
                vec![
                    "review".into(),
                    "reminders".into(),
                    m.reminders["artist"].as_str().unwrap().into(),
                ],
            );
        } else if t > Instant::now() {
            ctx.request_repaint_after(t.saturating_duration_since(Instant::now()));
        }
    }
    let opening = m.review_panel != Some(panel);
    if !matches!(panel, Panel::Misc | Panel::Notices) {
        m.review_panel = None;
    } else if opening && m.ready() {
        m.review_panel = Some(panel);
        m.review = Value::Null;
        let op = if panel == Panel::Misc {
            "batches"
        } else {
            "feed"
        };
        m.run(&g.runtime, vec!["review".into(), op.into()]);
    }
    let title = match panel {
        Panel::Misc => "杂图反查",
        Panel::Notices => "通知",
        Panel::Artists => "画师列表",
        Panel::Downloads => "下载任务与进度",
        Panel::Settings => "软件设置",
        Panel::Crawl => "仪表盘 · 抓取状态",
        Panel::Exit => "安全退出",
    };
    let mut open = true;
    let mut toggle = None;
    let mut cancel = false;
    let notice = panel == Panel::Notices;
    let height = (ctx.screen_rect().height() - 150.).max(80.);
    let window = egui::Window::new(title)
        .open(&mut open)
        .resizable(false)
        .collapsible(false)
        .default_width(470.)
        .default_height(height)
        .max_height(height)
        .anchor(
            egui::Align2::RIGHT_TOP,
            if notice {
                vec2(0., navigation::BAR)
            } else {
                vec2(-14., navigation::BAR)
            },
        )
        .vscroll(true)
        .show(ctx, |ui| {
            if !g.management.error.is_empty() {
                ui.colored_label(ui.visuals().hyperlink_color, &g.management.error);
            }
            if g.management.job.is_some() {
                ui.label("处理中…");
            }
            match panel {
                Panel::Artists => {
                    ui.add(
                        egui::TextEdit::singleline(&mut g.management.search).hint_text("搜索画师"),
                    );
                    let m = &mut g.management;
                    let word = m.search.to_lowercase();
                    let mut action = None;
                    for (id, name, value) in &mut g.data.artists {
                        if !name.to_lowercase().contains(&word) {
                            continue;
                        }
                        ui.horizontal(|ui| {
                            if ui.checkbox(value, name.as_str()).changed() {
                                toggle = Some((*id, *value))
                            }
                            if ui
                                .add_enabled(m.job.is_none(), egui::Button::new("缺失来源"))
                                .clicked()
                            {
                                action =
                                    Some(vec!["review".into(), "reminders".into(), id.to_string()])
                            }
                        });
                        if m.reminders["artist"] == id.to_string()
                            && let Some(rows) = m.reminders["reminders"]["items"].as_array()
                        {
                            if rows.is_empty() {
                                ui.weak("暂无到期提醒");
                            }
                            for row in rows {
                                if let Some(source) = row["platform"].as_str() {
                                    ui.horizontal(|ui| {
                                        ui.label(format!("{source} · 暂无来源"));
                                        if ui
                                            .add_enabled(
                                                m.job.is_none(),
                                                egui::Button::new("暂缓提醒"),
                                            )
                                            .clicked()
                                        {
                                            action = Some(vec![
                                                "review".into(),
                                                "snooze".into(),
                                                id.to_string(),
                                                source.into(),
                                            ])
                                        }
                                    });
                                }
                            }
                        }
                    }
                    if let Some(args) = action {
                        m.run(&g.runtime, args)
                    }
                }
                Panel::Misc | Panel::Notices => {
                    let m = &mut g.management;
                    ui.add_enabled_ui(m.job.is_none() && m.review_panel == Some(panel), |ui| {
                        let mut action = None;
                        if panel == Panel::Misc {
                            ui.label("源目录");
                            ui.text_edit_singleline(&mut m.folder);
                            if ui
                                .add_enabled(
                                    !m.folder.is_empty(),
                                    egui::Button::new("扫描源目录杂图"),
                                )
                                .clicked()
                            {
                                action = Some(vec!["scan".into(), m.folder.clone()]);
                            }
                        }
                        if let Some(mut args) = action.or_else(|| {
                            notices::show(
                                ui,
                                &m.review,
                                panel == Panel::Misc,
                                &g.data.artists,
                                &mut m.owner,
                            )
                        }) {
                            args.insert(0, "review".into());
                            m.run(&g.runtime, args)
                        }
                    });
                }
                Panel::Crawl => catalog::show(g, ui),
                Panel::Settings => {
                    ui.add_enabled_ui(g.management.job.is_none(), |ui| settings::show(g, ui));
                }
                Panel::Downloads => board(g, ui),
                Panel::Exit => {
                    ui.label("等待写入结束并退出程序？");
                    ui.horizontal(|ui| {
                        cancel = ui.button("继续浏览").clicked();
                        g.bar.exit = ui.button("安全退出").clicked();
                    });
                }
            }
        });
    if notice && !opening && window.is_some_and(|w| w.response.clicked_elsewhere()) {
        cancel = true;
    }
    if !g.management.ready() {
        ctx.request_repaint_after(Duration::from_millis(50));
    }
    if panel == Panel::Settings && g.bar.panel.is_none() {
        g.reset();
    }
    if !open || cancel {
        g.bar.panel = None
    }
    if let Some((id, selected)) = toggle {
        g.actions.queue(Request::Select(id, selected))?;
        g.reset();
    }
    Ok(())
}
