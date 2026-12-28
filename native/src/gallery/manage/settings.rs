use super::*;

pub(super) fn preview(source:&str)->Result<Value> {
    let mut plan=storage::preview("sample.db".as_ref(),source.as_ref())?;
    plan["source"]=json!(source);
    Ok(plan)
}
pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) {
    let style = &mut g.data.display;
    let m = &mut g.management;
    ui.horizontal_wrapped(|ui| {
        if ui.button("平台账号管理").clicked() {
            m.accounts.open(None);
            g.bar.panel = Some(Panel::Accounts);
        }
        if ui.button("日志").clicked() {
            m.run(&g.runtime, vec!["logs".into()]);
        }
    });
    ui.horizontal_wrapped(|ui| {
        if ui.add(egui::TextEdit::singleline(&mut m.log_term).hint_text("搜索日志内容")).changed(){
            m.journal=Value::Null;
        }
        if ui.add_enabled(m.job.is_none(),egui::Button::new("搜索日志")).clicked(){
            m.run(&g.runtime,vec!["journal".into(),m.log_term.clone(),String::new()]);
        }
    });
    if let Some(entries)=m.journal.as_array(){
        ui.label(format!("近 30 天 · {} 条（最多 200 条）",entries.len()));
        egui::ScrollArea::vertical().id_salt("journal").max_height(200.).show(ui,|ui|{
            for item in entries{
                ui.label(format!("{} · {} · {}",item["ts"],item["category"].as_str().unwrap(),
                    item["level"].as_str().unwrap()));
                ui.label(item["message"].as_str().unwrap());
            }
        });
    }
    if let Some(log) = m.diagnostics.as_object() {
        ui.collapsing("运行日志", |ui| {
            for (section, items) in log {
                ui.strong(section);
                for item in items.as_array().into_iter().flatten() {
                    ui.label(item.to_string());
                }
            }
        });
    }
    ui.heading("浏览");
    ui.horizontal_wrapped(|ui| {
        ui.selectable_value(&mut style.horizontal, false, "纵向瀑布流");
        ui.selectable_value(&mut style.horizontal, true, "横向排列");
        ui.checkbox(&mut style.dark, "深色主题");
        ui.checkbox(&mut style.resolution, "显示图片尺寸");
    });
    ui.horizontal_wrapped(|ui| {
        ui.checkbox(&mut style.preload, "详情页预加载");
        if style.preload {
            ui.add(
                egui::DragValue::new(&mut style.ahead)
                    .range(0..=5)
                    .suffix(" 张"),
            );
        }
    });
    ui.horizontal_wrapped(|ui| {
        ui.label("高清临时预览缓存上限");
        let mut mib = style.cache_bytes.div_ceil(1 << 20);
        if ui
            .add(
                egui::DragValue::new(&mut mib)
                    .range(1..=(usize::MAX >> 20))
                    .suffix(" MiB"),
            )
            .changed()
        {
            style.cache_bytes = mib << 20;
        }
    });
    if style.horizontal {
        ui.add(egui::Slider::new(&mut style.base, 100..=1200).text("基准宽度"));
    } else {
        ui.horizontal_wrapped(|ui| {
            ui.label("列数");
            for n in crate::theme::COLUMNS {
                ui.selectable_value(
                    &mut style.columns,
                    n,
                    if n == 0 {
                        "自动".into()
                    } else {
                        n.to_string()
                    },
                );
            }
        });
    }
    let mut action = None;
    ui.separator();
    ui.heading("数据管理");
    if ui.add_enabled(m.job.is_none(),egui::Button::new("发现新画师文件夹")).clicked() {
        action=Some(vec!["discover-folders".into()]);
    }
    if let Some(request) = library::show(ui, &mut m.library, &g.cache) {
        action = Some(request);
    }
    if let Some(pages) = library::recovery(ui, &mut m.library) {
        m.recovery.extend(pages);
        g.bar.panel = Some(Panel::Downloads);
    }
    ui.label("源文件或备份目录");
    ui.add(egui::TextEdit::singleline(&mut m.input).hint_text("源路径"));
    ui.label("新文件或目录（不覆盖已有内容）");
    ui.add(egui::TextEdit::singleline(&mut m.output).hint_text("输出路径"));
    ui.horizontal_wrapped(|ui| {
        for (op, title) in [
            ("backup", "备份数据库"),
            ("export", "导出管理包"),
            ("restore", "还原到新库"),
            ("preview", "预览导入"),
        ] {
            let mut args = vec![op.into()];
            if op.starts_with("restore") || op == "preview" {
                args.push(m.input.clone())
            }
            if op != "preview" {
                args.push(m.output.clone())
            }
            if ui
                .add_enabled(args.iter().all(|s| !s.is_empty()), egui::Button::new(title))
                .clicked()
            {
                action = Some(args)
            }
        }
    });
    ui.collapsing("只读检查与比较", |ui| {
        ui.label("上方源文件为第一份备份");
        if ui
            .add(egui::TextEdit::singleline(&mut m.comparison).hint_text("第二份备份文件"))
            .changed()
        {
            m.outcome = Value::Null;
        }
        ui.horizontal_wrapped(|ui| {
            if ui
                .add_enabled(!m.input.is_empty(), egui::Button::new("检查第一份"))
                .clicked()
            {
                action = Some(vec!["inspect".into(), m.input.clone()]);
            }
            if ui
                .add_enabled(
                    !m.input.is_empty() && !m.comparison.is_empty(),
                    egui::Button::new("比较两份"),
                )
                .clicked()
            {
                action = Some(vec![
                    "inspect".into(),
                    m.input.clone(),
                    m.comparison.clone(),
                ]);
            }
        });
        if let Some(rows) = m.outcome["differences"].as_object() {
            if rows.is_empty() {
                ui.weak("管理记录相同");
            }
            for (name, d) in rows {
                ui.label(format!(
                    "{name}   新增 {}   删除 {}   变更 {}",
                    d["added"], d["removed"], d["changed"]
                ));
            }
        }
    });
    ui.horizontal_wrapped(|ui| {
        ui.label("每日管理备份保留份数");
        ui.add(egui::DragValue::new(&mut style.keep).range(1..=365));
    });
    ui.collapsing("隔离实例迁移", |ui| {
        ui.weak("包含原件、缓存和本机绑定的授权文件。保留原目录，目标必须为空且未创建。");
        ui.horizontal_wrapped(|ui| {
            if ui
                .add_enabled(!m.output.is_empty(), egui::Button::new("复制实例"))
                .clicked()
            {
                action = Some(vec!["backup-full".into(), m.output.clone()]);
            }
            if ui
                .add_enabled(
                    !m.output.is_empty() && !m.input.is_empty(),
                    egui::Button::new("验证并还原实例"),
                )
                .clicked()
            {
                action = Some(vec![
                    "restore-full".into(),
                    m.input.clone(),
                    m.output.clone(),
                ]);
            }
        });
    });
    ui.collapsing("标签与分辨率筛选", |ui| {
        let draft = m.draft.get_or_insert_with(|| g.data.filters.clone());
        if super::filters::editor(ui, draft) {
            match g.actions.queue(Request::Filter(draft.clone())) {
                Ok(()) => g.bar.panel = None,
                Err(e) => m.error = e.to_string(),
            }
        }
    });
    if let Some(token) = m.outcome["token"].as_str() {
        let source=m.outcome["source"].as_str().unwrap();
        if source!=m.input {
            if ui.button("返回上次有效预览").clicked() {m.input=source.to_owned();}
        } else {
        ui.label(format!("待合并文件 · {source}"));
        if let Some(counts) = m.outcome["counts"].as_object() {
            for (name, c) in counts {
                if c["added"] != 0 || c["merged"] != 0 {
                    ui.label(format!("{name}  新增 {}  合并 {}", c["added"], c["merged"]));
                }
            }
        }
        ui.label("导入前安全副本路径");
        ui.add(egui::TextEdit::singleline(&mut m.safety).hint_text("安全副本路径"));
        if ui
            .add_enabled(!m.safety.is_empty(), egui::Button::new("确认合并"))
            .clicked()
        {
            action = Some(vec![
                "import".into(),
                m.input.clone(),
                token.into(),
                m.safety.clone(),
            ])
        }
        }
    }
    if let Some(msg) = m.outcome["saved"].as_str() {
        ui.label(msg);
    }
    ui.separator();
    ui.label("可将文件拖入窗口填写源路径。导入前先预览并指定安全副本。");
    if let Some(file) = ui.input(|i| i.raw.dropped_files.first().and_then(|f| f.path.clone())) {
        m.input = file.to_string_lossy().into_owned();
        action = None;
    }
    if let Some(args) = action {
        m.run(&g.runtime, args)
    }
    ui.collapsing("快捷键", |ui| hotkeys::editor(g, ui));
    let zoom = ui.ctx().zoom_factor();
    ui.horizontal_wrapped(|ui| {
        ui.label(format!("缩放 {:.0}%", zoom * 100.));
        for (label, value) in [("−", zoom - 0.1), ("+", zoom + 0.1), ("重置缩放", 1.)] {
            if ui.button(label).clicked() {
                ui.ctx().set_zoom_factor(value.clamp(0.5, 3.));
            }
        }
    });
}
