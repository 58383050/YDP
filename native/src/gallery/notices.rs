use super::CardId;
use eframe::egui;
use serde_json::Value;

// @state-holder Focus is always a stable domain ID, never a sorted row index.
#[derive(Default)]
pub(super) struct Target {
    candidate: Option<(String,egui::TextureHandle)>,
    pub marker: Option<Marker>,
    pub jump: Option<Jump>,
    pub review: Option<i64>,
    pub task: Value,
    pub batch: Option<i64>,
    pub download: Option<String>,
    pub collapsed: std::collections::HashSet<String>,
}
pub(super) enum Marker {
    Set(u32, String, String),
    Retry(i64),
}
pub(super) enum Jump {
    Artist(i64),
    Account(String),
    Task(i64),
    Batch(i64),
    Download(String),
    Work(CardId),
}

pub(super) fn show(
    ui: &mut egui::Ui,
    view: &Value,
    misc: bool,
    target: &mut Target,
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
    if let Some(id)=view["candidate"].as_i64() {
        let token=view["token"].as_str().unwrap();
        if target.candidate.as_ref().is_none_or(|c| c.0!=token) {
            let size=["width","height"].map(|k|view[k].as_u64().unwrap() as usize);
            let rgba=view["pixels"].as_array().unwrap().iter()
                .map(|v|v.as_u64().unwrap() as u8).collect::<Vec<_>>();
            let image=egui::ColorImage::from_rgba_unmultiplied(size,&rgba);
            target.candidate=Some((token.into(),ui.ctx().load_texture("待确认",image,egui::TextureOptions::LINEAR)));
        }
        let tex=&target.candidate.as_ref().unwrap().1;
        ui.label(format!("待确认图片 #{id}"));
        ui.image((tex.id(),tex.size_vec2()));
        ui.label(view["reason"].as_str().unwrap());
        if ui.button("确认保存该图片").clicked() {
            action=Some(vec!["approve-image".into(),id.to_string(),token.into()]);
        }
        if ui.button("暂不保存").clicked() {action=Some(vec!["feed".into()]);}
    } else {target.candidate=None;}
    let mut visible = vec!["feed".to_string()];
    if let Some(rows) = view["cards"].as_array() {
        if rows.iter().any(|c| c["resolved"] == true) && ui.button("清除全部已解决").clicked()
        {
            action = Some(vec!["clear".into(), "all".into()]);
        }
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
            let key = card["key"].as_str().unwrap();
            let resolved = card["resolved"] == true;
            let unread = card["unread"] == true;
            ui.horizontal_wrapped(|ui| {
                let title = ui.selectable_label(
                    false,
                    format!(
                        "{} {} · {} {}",
                        if unread { "●" } else { "" },
                        card["title"].as_str().unwrap_or(""),
                        card["count"],
                        if resolved { "已解决" } else { "" }
                    ),
                );
                if title.clicked() && !target.collapsed.remove(key) {
                    target.collapsed.insert(key.into());
                }
                if unread
                    && ui.is_enabled()
                    && title.rect.intersect(ui.clip_rect()).is_positive()
                    && title.rect.intersect(ui.clip_rect()).area() >= title.rect.area() * 0.5
                {
                    visible.push(key.into());
                }
                if resolved && ui.button("清除").clicked() {
                    action = Some(vec!["clear".into(), key.into()]);
                }
            });
            if target.collapsed.contains(key) {
                continue;
            }
            for item in card["items"].as_array().into_iter().flatten() {
                let artist = if key == "A01" {
                    item["id"].as_i64()
                } else {
                    item["artistId"].as_i64()
                };
                let name = artist
                    .and_then(|n| artists.iter().find(|a| a.0 == n))
                    .map(|a| a.1.as_str());
                let site = item["platform"].as_str().unwrap_or_default();
                let id = item["id"].as_i64();
                ui.push_id((key, item["id"].to_string()), |ui| {
                    ui.horizontal_wrapped(|ui| {
                        if let Some(name) = name {
                            ui.label(name);
                        }
                        if !site.is_empty() {
                            ui.label(site);
                        }
                        for field in [
                            "title",
                            "displayName",
                            "uid",
                            "reason",
                            "kind",
                            "subjectKey",
                        ] {
                            if let Some(v) = item[field].as_str() {
                                ui.label(v);
                            }
                        }
                        if let Some(count) = item["occurrences"].as_u64() {
                            ui.weak(format!("发生 {count} 次"));
                        }
                        if resolved {
                            return;
                        }
                        match key {
                            "A15" if item["retryable"] == 1 => {
                                if ui.button("重试该批失败项").clicked() {
                                    target.marker = item["batch"].as_i64().map(Marker::Retry);
                                }
                            }
                            "A02" => {
                                if ui.button("前往账号管理").clicked() {
                                    target.jump = Some(Jump::Account(site.into()));
                                }
                            }
                            "G499" | "S10-2" => {
                                if ui.button("定位审核项").clicked() {
                                    target.review = id;
                                    action = Some(vec!["pending".into()]);
                                }
                            }
                            "A03" | "A04" => {
                                let archive = key == "A03";
                                if !archive && ui.button("拒绝并独立建档").clicked() {
                                    action = Some(vec![
                                        "binding".into(),
                                        item["id"].to_string(),
                                        "split".into(),
                                    ]);
                                }
                                for (label, op) in [
                                    (
                                        if archive {
                                            "确认归档"
                                        } else {
                                            "确认关联"
                                        },
                                        "confirm",
                                    ),
                                    (
                                        if archive {
                                            "保留账号"
                                        } else {
                                            "拒绝关联"
                                        },
                                        "reject",
                                    ),
                                ] {
                                    if ui.button(label).clicked() {
                                        action = Some(vec![
                                            if archive {
                                                "archive".into()
                                            } else {
                                                "binding".into()
                                            },
                                            item["id"].to_string(),
                                            op.into(),
                                        ]);
                                    }
                                }
                            }
                            "B04" => {
                                if let Some(task) = item["taskId"].as_i64()
                                    && ui.button(format!("查看任务 #{task}")).clicked()
                                {
                                    target.jump = Some(Jump::Task(task));
                                }
                            }
                            "C04" => {
                                if let Some(k) = item["id"].as_str()
                                    && ui.button(format!("下载 {k}")).clicked()
                                {
                                    target.jump = Some(Jump::Download(k.into()));
                                }
                            }
                            "A06" => {
                                if let Some(id)=id && ui.button(format!("审核图片 #{id}")).clicked(){
                                    action=Some(vec!["candidate".into(),id.to_string()]);
                                }
                                if let Some(n) = item["workId"].as_u64()
                                    && ui.button(format!("查看作品 #{n}")).clicked()
                                {
                                    target.jump = Some(Jump::Work(CardId::from_key(
                                        n as u32,
                                        item["page"].as_str().unwrap_or_default(),
                                    )));
                                }
                            }
                            _ => {
                                if let Some(batch) = item["batchId"].as_i64()
                                    && ui.button("查看反查批次").clicked()
                                {
                                    target.jump = Some(Jump::Batch(batch));
                                }
                            }
                        }
                        if let Some(n) = artist
                            && ui.button("定位画师").clicked()
                        {
                            target.jump = Some(Jump::Artist(n));
                        }
                    })
                });
            }
        }
        if action.is_none() && visible.len() > 1 && target.jump.is_none() {
            action = Some(visible);
        }
    }
    if let Some(rows) = view["items"].as_array() {
        if rows.is_empty() {
            ui.weak("暂无待处理项目");
        }
        if misc && let Some(batch) = view["id"].as_i64() {
            ui.horizontal_wrapped(|ui| {
                ui.strong(format!("反查批次 #{batch}"));
                if rows.iter().any(|row| row["status"] == "verified")
                    && ui.button("清理已核实项").clicked()
                {
                    action = Some(vec!["close".into(), batch.to_string()]);
                }
            });
        }
        if let Some(id) = target.review
            && !rows.iter().any(|v| v["id"] == id)
        {
            ui.label("该审核项已不在待处理列表中");
            target.review = None;
        }
        for row in rows {
            let id = row["id"].to_string();
            ui.separator();
            if let Some(kind) = row["kind"].as_str() {
                let subject = row["subjectKey"].as_str().unwrap();
                let title = ui.strong(format!("{kind} · {subject}"));
                if target.review.is_some_and(|n| row["id"] == n) {
                    title.scroll_to_me(Some(egui::Align::Center));
                    target.review = None;
                }
                if let Some(note) = row["note"].as_str() {
                    ui.label(note);
                }
                egui::CollapsingHeader::new("查看依据")
                    .id_salt(("evidence", &id))
                    .show(ui, |ui| {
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
                    if matches!(
                        row["status"].as_str(),
                        Some("no_match" | "conflict" | "failed")
                    ) && row["reason"] != "changed_or_missing"
                        && ui.button("标为已处理").clicked()
                    {
                        action = Some(vec!["resolve".into(), view["id"].to_string(), id])
                    }
                });
            }
        }
    }
    action
}
