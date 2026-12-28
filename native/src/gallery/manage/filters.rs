use super::*;
use r275_lab::filters::{Filters, comparison};

fn condition(ui: &mut egui::Ui, node: &mut Value) {
    let mut enabled = node["enabled"] != false;
    if ui.checkbox(&mut enabled, "启用条件").changed() {
        node["enabled"] = enabled.into()
    }
    match node["kind"].as_str() {
        Some("group") => {
            ui.horizontal(|ui| {
                ui.selectable_value(&mut node["op"], json!("and"), "全部满足");
                ui.selectable_value(&mut node["op"], json!("or"), "任一满足");
            });
            let Some(children) = node["children"].as_array_mut() else {
                return;
            };
            let mut remove = None;
            for (index, child) in children.iter_mut().enumerate() {
                ui.push_id(index, |ui| {
                    egui::Frame::group(ui.style()).show(ui, |ui| {
                        condition(ui, child);
                        if ui.button("移除此条件").clicked() {
                            remove = Some(index)
                        }
                    });
                });
            }
            if let Some(i) = remove {
                children.remove(i);
            }
            ui.horizontal_wrapped(|ui| {
                if ui.button("加宽高条件").clicked() {
                    children.push(comparison())
                }
                if ui.button("加条件组").clicked() {
                    children.push(json!({"enabled":true,"kind":"group","op":"and","children":[]}))
                }
            });
        }
        Some("not") => {
            ui.label("排除以下条件");
            ui.indent("child", |ui| condition(ui, &mut node["child"]));
        }
        _ => {
            ui.horizontal_wrapped(|ui| {
                ui.selectable_value(&mut node["axis"], json!("width"), "宽");
                ui.selectable_value(&mut node["axis"], json!("height"), "高");
                for (op, title) in [("gte", "≥"), ("lte", "≤"), ("eq", "=")] {
                    ui.selectable_value(&mut node["op"], json!(op), title);
                }
                let mut n = node["value"].as_u64().unwrap_or_default();
                if ui.add(egui::DragValue::new(&mut n).suffix(" px")).changed() {
                    node["value"] = n.into()
                }
            });
        }
    }
    if ui.button("反选").clicked() {
        *node = if node["kind"] == "not" {
            node["child"].take()
        } else {
            json!({"kind":"not","enabled":true,"child":node.take()})
        };
    }
}

pub(super) fn editor(ui: &mut egui::Ui, filters: &mut Filters) -> bool {
    ui.label("隐藏标签 · 每行一个，忽略大小写，整词匹配");
    let mut edit = egui::TextEdit::multiline(&mut filters.words).show(ui);
    ui.horizontal(|ui| {
        if ui.button("全选名单").clicked() {
            edit.response.request_focus();
            edit.state
                .cursor
                .set_char_range(Some(egui::text::CCursorRange::two(
                    egui::text::CCursor::new(0),
                    egui::text::CCursor::new(filters.words.chars().count()),
                )));
            edit.state.store(ui.ctx(), edit.response.id);
        }
        if ui.button("复制名单").clicked() {
            ui.ctx().copy_text(filters.tags().join("\n"));
        }
    });
    ui.horizontal_wrapped(|ui|{
        ui.label("已展示图片来源");
        ui.selectable_value(&mut filters.displayed_source,None,"不限来源");
        for site in ["Y","P","D"] {
            ui.selectable_value(&mut filters.displayed_source,Some(site.into()),format!("仅 {site}"));
        }
    });
    let tree = &mut filters.tree;
    let mut enabled = tree["enabled"] == true;
    if ui.checkbox(&mut enabled, "按来源版本筛选分辨率").changed() {
        tree["enabled"] = enabled.into()
    }
    if enabled {
        condition(ui, &mut tree["root"])
    }
    ui.button("应用筛选并返回首页").clicked()
}
