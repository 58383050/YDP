use super::{Gallery, Panel, egui, notices::Marker};

pub(super) fn confirm(g: &mut Gallery, ctx: &egui::Context) {
    let m = &mut g.management;
    let (title, mut args) = match &m.target.marker {
        Some(Marker::Retry(batch)) => (
            format!("重试批次 #{batch} 中仍失败的历史标记点？"),
            vec!["review".into(), "retry-marker".into(), batch.to_string()],
        ),
        Some(Marker::Set(work, site, pid)) => (
            format!("以作品 #{work} 为当前勾选画师设置历史标记点？"),
            vec![
                "review".into(),
                "mark".into(),
                work.to_string(),
                site.clone(),
                pid.clone(),
            ],
        ),
        None => return,
    };
    let mut submit = false;
    let mut cancel = false;
    let response = egui::Modal::new("marker-confirm".into()).show(ctx, |ui| {
        ui.heading(title);
        ui.label("确认后不可撤销，当前页面保持不变。");
        ui.horizontal(|ui| {
            submit = ui
                .add_enabled(m.job.is_none(), egui::Button::new("确认更新"))
                .clicked();
            cancel = ui.button("取消").clicked();
        });
    });
    if cancel || response.should_close() || submit {
        m.target.marker = None;
        if submit {
            args.push("confirm".into());
            g.bar.panel = Some(Panel::Notices);
            m.run(&g.runtime, args);
        }
    }
}
