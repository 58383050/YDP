use super::*;

fn homepage(site: &str, uid: &str) -> Option<String> {
    let id = uid.parse::<u64>().ok().filter(|n| *n > 0)?;
    Some(match site {
        "P" => format!("https://www.pixiv.net/users/{id}"),
        "Y" => format!("https://yande.re/user/show/{id}"),
        "D" => format!("https://danbooru.donmai.us/users/{id}"),
        _ => return None,
    })
}

fn buttons(ui: &mut egui::Ui, links: &[Value]) -> Option<i64> {
    let mut manage = None;
    for site in ["Y", "P", "D"] {
        let mut accounts = links.iter().filter(|item| item["site"] == site).peekable();
        let mut number = 0;
        while let Some(link) = accounts.next() {
            number += 1;
            if link["state"] == "disabled" {
                continue;
            }
            let Some(url) = homepage(site, link["uid"].as_str().unwrap()) else {
                continue;
            };
            let text = if number > 1 || accounts.peek().is_some() {
                format!("{site}{number}")
            } else {
                site.to_owned()
            };
            let response = ui
                .push_id(link["account"].as_i64().unwrap(), |ui| {
                    crate::theme::pointer_present(ui);
                    ui.add_sized([28., 24.], egui::Button::new(text))
                })
                .inner;
            if response.clicked() {
                ui.ctx().open_url(egui::OpenUrl::new_tab(url));
            }
            if response.secondary_clicked() {
                manage = link["account"].as_i64();
            }
        }
    }
    manage
}

fn others(ui: &mut egui::Ui, links: &[Value]) {
    let mut items = links
        .iter()
        .filter(|a| {
            a["state"] != "disabled"
                && a["active"] == true
                && !matches!(a["site"].as_str(), Some("Y" | "P" | "D"))
        })
        .peekable();
    if items.peek().is_none() {
        return;
    }
    let height = (ui.ctx().screen_rect().height() - ui.cursor().top() - 56.).max(40.);
    let button = ui.button("其他来源");
    let popup = button.id.with("accounts");
    if button.clicked() {
        ui.memory_mut(|m| m.toggle_popup(popup));
    }
    egui::popup_below_widget(ui, popup, &button, egui::PopupCloseBehavior::CloseOnClickOutside, |ui| {
        ui.set_max_width(260.);
        egui::ScrollArea::vertical()
            .max_height(height)
            .show(ui, |ui| {
                for account in items {
                    let site = account["site"].as_str().unwrap();
                    let uid = account["uid"].as_str().unwrap();
                    ui.label(format!("{site} / {uid}"));
                }
            });
    });
}

pub(super) fn load(names: Vec<(i64, String)>) -> Result<Value> {
    let mut directory = artists::index(names)?;
    let db = crate::sample::reader()?;
    let mut data = std::collections::HashMap::<i64, Vec<Value>>::new();
    let mut q = db.prepare(
        "SELECT a.artist_id,a.id,a.platform,a.account_uid,
        coalesce(c.state,'active'),EXISTS(SELECT 1 FROM source_adapter s
        WHERE s.source=a.platform AND s.state='active') FROM account a LEFT JOIN account_check c
        ON c.account_id=a.id AND c.kind='homepage_probe'
        WHERE a.status='active' ORDER BY a.artist_id,a.platform,a.id",
    )?;
    let mut accounts = q.query([])?;
    while let Some(item) = accounts.next()? {
        let owner = item.get::<_, i64>(0)?;
        data.entry(owner)
            .or_default()
            .push(json!({"account":item.get::<_,i64>(1)?,
                "site":item.get::<_,String>(2)?,"uid":item.get::<_,String>(3)?,
                "state":item.get::<_,String>(4)?,"active":item.get::<_,bool>(5)?}));
    }

    directory["links"] = json!(data);
    Ok(directory)
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    let rows = &g.data.artists;
    let mut command = None;
    let selected = m
        .source_owner
        .or_else(|| rows.iter().find(|r| r.2).map(|r| r.0));
    let Some((id, name, _)) = rows
        .iter()
        .find(|r| Some(r.0) == selected)
        .or_else(|| rows.first())
    else {
        return;
    };
    ui.horizontal_wrapped(|ui| {
        egui::ComboBox::from_id_salt("source-owner")
            .selected_text(format!("来源 · {name}"))
            .show_ui(ui, |ui| {
                for (owner, title, _) in rows {
                    ui.selectable_value(&mut m.source_owner, Some(*owner), title);
                }
            });
        let links = m.links.get(id).map(Vec::as_slice).unwrap_or_default();
        if let Some(account) = buttons(ui, links) {
            m.sources = Some(*id);
            m.source_account = Some(account);
        }
        others(ui, links);
        if ui.button("＋").clicked() {
            m.sources = Some(*id);
            m.source_account = None;
        }
    });
    if let Some(owner) = m.sources {
        if let Some((_, name, _)) = rows.iter().find(|r| r.0 == owner) {
            let links = m.links.get(&owner).map(Vec::as_slice).unwrap_or_default();
            let modal = egui::Modal::new(egui::Id::new(("sources", owner))).show(ui.ctx(), |ui| {
                ui.heading(format!("来源管理 · {name}"));
                if links.is_empty() {
                    ui.label("暂无已关联账号");
                }
                for link in links
                    .iter()
                    .filter(|link| m.source_account.is_none_or(|id| link["account"] == id))
                {
                    ui.horizontal(|ui| {
                        ui.label(format!(
                            "{} / {}",
                            link["site"].as_str().unwrap(),
                            link["uid"].as_str().unwrap()
                        ));
                        let disabled = link["state"] == "disabled";
                        if ui
                            .add_enabled(
                                m.job.is_none(),
                                egui::Button::new(if disabled {
                                    "确认正常"
                                } else {
                                    "确认停用"
                                }),
                            )
                            .clicked()
                        {
                            command = Some(vec![
                                "review".into(),
                                "health".into(),
                                link["account"].to_string(),
                                if disabled {
                                    "normal".into()
                                } else {
                                    "disable".into()
                                },
                            ]);
                        }
                    });
                }
                ui.button("关闭来源管理").clicked()
            });
            if modal.inner || modal.should_close() {
                m.sources = None;
            }
        } else {
            m.sources = None;
        }
    }

    if let Some(args) = command {
        m.run(&g.runtime, args);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use egui::{Event, Pos2, Shape};

    #[test]
    fn actual_link_hover_press_release_and_cancel_do_not_latch_or_move_neighbors() {
        let accounts = [
            json!({"account":1,"site":"P","uid":"732"}),
            json!({"account":2,"site":"P","uid":"733"}),
        ];
        for visuals in [egui::Visuals::light(), egui::Visuals::dark()] {
            let ctx = egui::Context::default();
            ctx.set_visuals(visuals);
            ctx.style_mut(|style| {
                style.visuals.widgets.hovered.expansion = 0.;
                style.visuals.widgets.active.expansion = 0.;
            });
            let paint = |events: Vec<Event>| {
                let mut boxes = vec![];
                let output = ctx.run(
                    egui::RawInput {
                        events,
                        ..Default::default()
                    },
                    |ctx| {
                        egui::CentralPanel::default().show(ctx, |ui| {
                            ui.horizontal(|ui| {
                                buttons(ui, &accounts);
                            });
                        });
                    },
                );
                for item in output.shapes {
                    if let Shape::Rect(shape) = item.shape
                        && (shape.rect.width() - 28.).abs() < 1.
                    {
                        boxes.push((shape.rect, shape.fill));
                    }
                }
                let links = output
                    .platform_output
                    .commands
                    .into_iter()
                    .filter_map(|op| {
                        if let egui::OutputCommand::OpenUrl(url) = op {
                            Some(url.url)
                        } else {
                            None
                        }
                    })
                    .collect::<Vec<_>>();
                assert_eq!(boxes.len(), 2);
                (boxes, links)
            };
            let (base, _) = paint(vec![]);
            let pos = base[0].0.center();
            let press = |pos: Pos2, pressed| Event::PointerButton {
                pos,
                pressed,
                button: egui::PointerButton::Primary,
                modifiers: Default::default(),
            };
            let (hover, links) = paint(vec![Event::PointerMoved(pos)]);
            assert!(links.is_empty());
            let (held, links) = paint(vec![press(pos, true)]);
            assert!(links.is_empty());
            assert_ne!(base[0].1, hover[0].1);
            assert_ne!(held[0].1, hover[0].1);
            for state in [hover, held] {
                assert_eq!(state[0].0, base[0].0);
                assert_eq!(state[1], base[1]);
            }
            let (_, links) = paint(vec![press(pos, false)]);
            assert_eq!(links, ["https://www.pixiv.net/users/732"]);
            assert_eq!(paint(vec![Event::PointerGone]).0, base);
            paint(vec![Event::PointerMoved(pos), press(pos, true)]);
            let away = egui::pos2(200., 200.);
            let (_, links) = paint(vec![Event::PointerMoved(away), press(away, false)]);
            assert!(links.is_empty());
            assert_eq!(paint(vec![]).0, base);
        }
    }
}
