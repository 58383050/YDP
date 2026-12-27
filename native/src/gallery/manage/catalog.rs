use super::*;

// @state-holder The form belongs to the crawl panel. Only a submitted batch
// can issue a request, using the same eligibility and checkpoint rules as CLI.
#[derive(Default)]
pub(super) struct Form {
    batch: String,
    accounts: String,
    route: String,
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) {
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
    let allowed = m.job.is_none()
        && [&form.batch, &form.accounts, &form.route]
            .iter()
            .all(|s| !s.trim().is_empty());
    ui.horizontal(|ui| {
        for (label, op) in [("抓取 / 继续", "run"), ("完整重扫", "rescan")] {
            if ui.add_enabled(allowed, egui::Button::new(label)).clicked() {
                let mut args = vec![
                    "catalog".into(),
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
        m.run(&g.runtime, args)
    }
    ui.separator();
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
