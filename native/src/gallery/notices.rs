use eframe::egui;
use serde_json::Value;

pub(super) fn show(
    ui: &mut egui::Ui,
    view: &Value,
    misc: bool,
    artists: &[(i64, String, bool)],
    owner: &mut Option<(i64, String)>,
) -> Option<Vec<String>> {
    let mut action = None;
    ui.horizontal_wrapped(|ui| {
        for (name, op) in [
            ("通知", "feed"),
            ("待审核", "pending"),
            ("杂图批次", "batches"),
        ] {
            if (op == "batches") == misc && ui.button(name).clicked() {
                action = Some(vec![op.into()])
            }
        }
    });
    if let Some(rows) = view["cards"].as_array() {
        if rows.is_empty() {
            ui.weak("暂无通知");
        }
        let mut zone = None;
        for card in rows {
            let current = card["zone"].as_str();
            if zone != current {
                zone = current;
                ui.separator();
                ui.weak(if zone == Some("important") {
                    "重要通知"
                } else {
                    "普通通知"
                });
            }
            ui.horizontal_wrapped(|ui| {
                let total = card["count"].as_u64().unwrap_or(0);
                ui.strong(format!(
                    "{}  ·  {total}",
                    card["title"].as_str().unwrap_or("")
                ));
                if card["resolved"] == true && ui.button("清除").clicked() {
                    action = Some(vec!["clear".into(), card["key"].as_str().unwrap().into()])
                }
            });
            if card["code"] == "A01"
                && let Some(items) = card["items"].as_array()
            {
                for item in items {
                    if let Some((_, name, _)) = artists
                        .iter()
                        .find(|(id, ..)| Some(*id) == item["id"].as_i64())
                    {
                        ui.label(format!(
                            "{}　{}",
                            name,
                            item["title"].as_str().unwrap_or_default()
                        ));
                    }
                }
            }
        }
    }
    if let Some(rows) = view["items"].as_array() {
        if rows.is_empty() {
            ui.weak("暂无待处理项目");
        }
        for row in rows {
            let id = row["id"].to_string();
            ui.separator();
            if let Some(kind) = row["kind"].as_str() {
                ui.strong(format!("{kind} · {}", row["subjectKey"]));
                if let Some(note) = row["note"].as_str() {
                    ui.label(note);
                }
                ui.collapsing("查看依据", |ui| {
                    ui.label(row["evidence"].to_string());
                });
                if matches!(kind, "work_owner_pending" | "work_coop") {
                    egui::ComboBox::from_id_salt(("owner", &id))
                        .selected_text(
                            owner
                                .as_ref()
                                .filter(|(_, key)| key == &id)
                                .and_then(|(n, _)| artists.iter().find(|(i, ..)| i == n))
                                .map_or("选择主画师", |a| a.1.as_str()),
                        )
                        .show_ui(ui, |ui| {
                            for (artist, name, _) in artists {
                                ui.selectable_value(owner, Some((*artist, id.clone())), name);
                            }
                        });
                    if let Some((artist, key)) = owner
                        && *key == id
                        && ui.button("确认归属").clicked()
                    {
                        action = Some(vec![
                            "decide".into(),
                            id.clone(),
                            "confirm".into(),
                            serde_json::json!({"mainArtistId":artist}).to_string(),
                        ])
                    }
                }
                ui.horizontal(|ui| {
                    for (label, op) in [("暂缓", "defer"), ("拒绝", "reject"), ("确认", "confirm")]
                    {
                        if (op != "confirm" || kind == "source_conflict")
                            && ui.button(label).clicked()
                        {
                            action = Some(vec!["decide".into(), id.clone(), op.into()])
                        }
                    }
                });
            } else if let Some(root) = row["root"].as_str() {
                if ui
                    .button(format!("{root}  ·  {} 张", row["count"]))
                    .clicked()
                {
                    action = Some(vec!["batch".into(), id])
                }
            } else {
                ui.horizontal_wrapped(|ui| {
                    ui.label(row["rel"].as_str().unwrap_or(""));
                    ui.weak(row["status"].as_str().unwrap_or(""));
                    if let Some(name) = row["artistName"].as_str() {
                        ui.strong(name);
                    }
                    if row["status"] != "verified" && ui.button("标为已处理").clicked() {
                        action = Some(vec!["resolve".into(), view["id"].to_string(), id])
                    }
                });
            }
        }
    }
    action
}
