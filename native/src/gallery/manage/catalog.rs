use super::*;

// @state-holder The form belongs to the crawl panel. Only a submitted batch
// can issue a request, using the same eligibility and checkpoint rules as CLI.
#[derive(Default)]
pub(super) struct Form {
    pub(super) tab: usize,
    pub(super) group: Option<usize>,
    batch: String,
    accounts: String,
    route: String,
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    ui.horizontal_wrapped(|ui| {
        for (i, label) in ["端口监控", "抓取任务", "抓取成果", "运行状态"].iter().enumerate() {
            if ui.selectable_value(&mut m.catalog.tab, i, *label).changed() {
                m.results.leave();
                if i == 2 { m.next = None; }
            }
        }
    });
    ui.separator();
    match m.catalog.tab {
        0 => {
            ui.strong("已启用端口");
            if let Some(ports) = m.ports.as_array() {
                if ports.is_empty() {
                    ui.weak("暂无已启用端口");
                }
                for port in ports {
                    ui.label(port.as_str().unwrap());
                }
            }
        }
        1 => tasks(g, ui),
        2 => return m.results.show(ui),
        _ => {
            ui.strong("抓取进度");
        }
    }
    let m = &g.management;
    if let Some(rows) = m.crawl.as_array() {
        if rows.is_empty() {
            ui.weak("暂无抓取任务");
        }
        for row in rows {
            ui.label(format!(
                "{}   {}   {} 项   失败 {} 次",
                row["site"].as_str().unwrap_or("-"),
                row["state"].as_str().unwrap_or("-"),
                row["tasks"],
                row["failed"]
            ));
        }
    }
}

fn tasks(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    if let Some(task) = m.target.task["task"].as_object() {
        ui.strong(format!(
            "任务 #{} · 画师 #{}",
            m.target.task["id"].as_str().unwrap_or_default(),
            task["artist"]
        ));
        ui.label(format!(
            "状态 {} · 失败 {} 次",
            task["state"].as_str().unwrap_or_default(),
            task["failures"]
        ));
        results::groups(ui, &mut m.catalog.group, &m.target.task);
        if ui.button("收起详情").clicked() {
            m.target.task = Value::Null;
        }
    }
    let form = &mut m.catalog;
    ui.strong("目录任务");
    ui.weak("使用同一批次、账号和端口继续断点。只处理已纳入抓取范围的画师。");
    ui.horizontal(|ui| {
        ui.label("批次名");
        ui.add(egui::TextEdit::singleline(&mut form.batch).hint_text("输入批次名"));
    });
    ui.horizontal(|ui| {
        ui.label("账号 ID");
        ui.add(egui::TextEdit::singleline(&mut form.accounts).hint_text("多个编号用空格分开"));
    });
    ui.horizontal(|ui| {
        ui.label("出口");
        ui.add(
            egui::TextEdit::singleline(&mut form.route)
                .hint_text("public:代理端口 或 local:测试端口"),
        );
    });
    let mut command = None;
    let allowed = m.scan.is_none()
        && [&form.batch, &form.accounts, &form.route]
            .iter()
            .all(|s| !s.trim().is_empty());
    ui.horizontal(|ui| {
        for (label, op) in [("抓取 / 继续", "run"), ("完整重扫", "rescan")] {
            if ui.add_enabled(allowed, egui::Button::new(label)).clicked() {
                let mut args = vec![
                    op.into(),
                    form.batch.trim().into(),
                    form.route.trim().into(),
                    usize::MAX.to_string(),
                ];
                args.extend(form.accounts.split_whitespace().map(str::to_string));
                command = Some(args);
            }
        }
    });
    if let Some(args) = command {
        let writer = g.runtime.writer.clone();
        let foreground = g.runtime.busy.subscribe();
        m.error.clear();
        m.scan = Some(thread::spawn(move || r275_lab::crawl::run(&writer,&args,foreground)));
    }
    ui.separator();
}
