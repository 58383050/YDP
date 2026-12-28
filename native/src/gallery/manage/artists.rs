use super::*;
use std::collections::HashMap;

// @state-holder Stable IDs survive scrolling, filter changes and republished snapshots.
#[derive(Default)]
pub(super) struct List {
    term: String,
    result: Option<(String, HashSet<i64>)>,
    date: bool,
    mode: u8,
    anchor: Option<i64>,
    index: HashMap<i64, Value>,
    focus: Option<i64>,
    history: Option<i64>,
    reset_scroll: bool,
    hidden: bool,
    top: f32,
}

pub(super) fn search_keys(row: &mut Value) {
    use pinyin::ToPinyin;
    let mut keys = Vec::new();
    for name in names(row) {
        let mut full = String::new();
        let mut initials = String::new();
        for ch in name.chars() {
            if let Some(py) = ch.to_pinyin() {
                full.push_str(py.plain());
                initials.push(py.plain().as_bytes()[0] as char);
            } else {
                full.extend(ch.to_lowercase());
                initials.extend(ch.to_lowercase());
            }
        }
        if full != name.to_lowercase() {
            keys.extend([full, initials]);
        }
    }
    row["phonetic"] = json!(keys);
}

pub(super) fn ranks(names: Vec<(i64, String)>) -> HashMap<i64, usize> {
    let mut names = names
        .into_iter()
        .map(|(id, name)| (id, name.encode_utf16().chain([0]).collect::<Vec<_>>()))
        .collect::<Vec<_>>();
    // Same logical filename order as the server. Both UTF-16 buffers remain live and terminated.
    names.sort_by(|a, b| {
        unsafe { windows_sys::Win32::UI::Shell::StrCmpLogicalW(a.1.as_ptr(), b.1.as_ptr()) }.cmp(&0)
    });
    names
        .iter()
        .enumerate()
        .map(|(rank, (id, _))| (*id, rank))
        .collect()
}

pub(super) fn index(names: Vec<(i64, String)>) -> Result<Value> {
    let ranks = ranks(names);
    let db = crate::sample::reader()?;
    let mut q=db.prepare("SELECT a.id,f.rel_path,
        (SELECT json_group_array(name) FROM artist_name WHERE artist_id=a.id AND is_falsified=0),
        (SELECT group_concat(platform||':'||account_uid,' ') FROM account WHERE artist_id=a.id AND status!='archived'),
        EXISTS(SELECT 1 FROM account c WHERE c.artist_id=a.id AND (c.status='pending_archive'
            OR EXISTS(SELECT 1 FROM account_fault h WHERE h.account_id=c.id AND h.state='open'))),
        (SELECT max(i.id) FROM account c JOIN review_item i ON i.subject_key='identity:'||lower(c.platform)||':'||c.account_uid
            WHERE c.artist_id=a.id AND i.status='open')
        FROM artist a LEFT JOIN artist_folder f ON f.artist_id=a.id")?;
    let mut data = HashMap::new();
    let rows = q
        .query_map([], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, Option<String>>(1)?,
                r.get::<_, String>(2)?,
                json!({
                    "accounts":r.get::<_,Option<String>>(3)?,
                    "issue":r.get::<_,bool>(4)?,"todo":r.get::<_,Option<i64>>(5)?
                }),
            ))
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    for (id, path, raw_names, mut row) in rows {
        row["names"] = serde_json::from_str(&raw_names)?;
        search_keys(&mut row);
        if let Some(path) =
            path.filter(|s| !s.is_empty() && !s.contains(['/', '\\', ':']) && s != "." && s != "..")
            && let Ok(meta) =
                std::fs::symlink_metadata(std::path::Path::new("originals").join(path))
            && meta.is_dir()
            && let Ok(time) = meta.modified()
            && let Ok(duration) = time.duration_since(std::time::UNIX_EPOCH)
        {
            row["date"] = json!(duration.as_millis() as u64);
        }
        row["rank"] = json!(ranks.get(&id));
        data.insert(id, row);
    }
    Ok(json!({"directory":data}))
}

impl List {
    pub(super) fn load(&mut self, value: Value) -> Result<()> {
        self.index = serde_json::from_value(value)?;
        Ok(())
    }
    pub(super) fn found(&mut self, mut data: Value) -> Result<()> {
        self.result = Some((
            data["term"].as_str().unwrap().to_owned(),
            serde_json::from_value(data["found"].take())?,
        ));
        self.reset_scroll = true;
        Ok(())
    }
    pub(super) fn locate(&mut self, id: i64) {
        self.mode = 0;
        self.term.clear();
        self.hidden = false;
        self.focus = Some(id);
    }
}

fn names(row: &Value) -> impl Iterator<Item = &str> {
    row["names"].as_array().into_iter().flatten().filter_map(Value::as_str)
}

pub(super) fn matches(row: &Value, name: &str, term: &str) -> bool {
    if term.is_empty()
        || name.to_lowercase().contains(term)
        || row["phonetic"].as_array().into_iter().flatten()
            .any(|s| s.as_str().is_some_and(|s| s.contains(term)))
        || names(row).any(|s| s.to_lowercase().contains(term))
    {
        return true;
    }
    row["accounts"]
        .as_str()
        .unwrap_or_default()
        .split_whitespace()
        .any(|pair| {
            pair.eq_ignore_ascii_case(&term.replace('/', ":"))
                || pair.split_once(':').is_some_and(|(_, uid)| uid == term)
        })
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) -> Result<()> {
    let m = &mut g.management;
    let list = &mut m.artists;
    let rows = &g.data.artists;
    let total = rows.iter().filter(|a| a.2).count();
    let mut editing = false;
    let mut command = None;
    let mut changes = vec![];
    let mut solo = None;
    let mut all = false;
    let mut search = false;
    if !list.hidden {
        ui.horizontal_wrapped(|ui| {
            let field = ui.add(
                egui::TextEdit::singleline(&mut list.term)
                    .desired_width((ui.available_width() - 280.).max(90.))
                    .hint_text("画师名 / 别名 / UID"),
            );
            editing = field.has_focus();
            let enter = field.lost_focus()
                && ui.input(|i| {
                    i.key_pressed(Key::Enter)
                        && !i.events.iter().any(|e| matches!(e, egui::Event::Ime(_)))
                });
            search = ui
                .add_enabled(m.job.is_none(), egui::Button::new("搜索"))
                .on_hover_text("可输入 pid、yid、did、uid 或作品链接")
                .clicked()
                || (enter && m.job.is_none());
            if field.changed() {
                list.mode = 0;
                list.result = None;
                list.reset_scroll = true;
            }
            if ui
                .selectable_value(&mut list.date, false, "用户名")
                .changed()
                | ui.selectable_value(&mut list.date, true, "文件夹修改日期")
                    .changed()
            {
                list.reset_scroll = true;
            }
        });
        ui.horizontal_wrapped(|ui| {
            for (mode, text) in [(0, "全部"), (1, "异常筛选"), (2, "有新站图"), (3, "已选")]
            {
                if ui.selectable_label(list.mode == mode, text).clicked() {
                    list.mode = if list.mode == mode { 0 } else { mode };
                    list.reset_scroll = true;
                }
            }
            if ui.button("重置筛选").clicked() {
                list.mode = 0;
                list.term.clear();
                list.date = false;
                list.reset_scroll = true;
            }
        });
    }
    let term = list.term.trim().to_lowercase();
    if search && !term.is_empty() {
        list.mode = 0;
        command = Some(vec!["find".into(), term.clone()]);
    }
    let found = list.result.as_ref().filter(|(q, _)| q == &term);
    let mut shown = vec![];
    for (id, name, selected) in rows {
        let row = list.index.get(id).unwrap_or(&Value::Null);
        let include = match list.mode {
            1 => row["issue"] == true || row["todo"].is_number(),
            2 => g.data.new_site.contains_key(id),
            3 => *selected,
            _ => matches(row, name, &term) || found.is_some_and(|(_, ids)| ids.contains(id)),
        };
        if include {
            let rank = if list.mode == 1 {
                row["todo"].as_u64()
            } else if list.date {
                row["date"].as_u64()
            } else {
                None
            };
            shown.push((*id, name, *selected, rank, row["rank"].as_u64()));
        }
    }
    shown.sort_by(|a, b| b.3.cmp(&a.3).then_with(|| a.4.cmp(&b.4)));
    if !list.hidden {
        if list.mode == 1 {
            ui.label(format!("待人工确认 {} 位画师", shown.len()));
        }
        ui.horizontal_wrapped(|ui| {
            if list.mode == 0 && term.is_empty() {
                ui.label(format!("已选 {total}"));
            } else {
                ui.label(format!(
                    "已选总数 {total} · 当前筛选内已选 {}",
                    shown.iter().filter(|r| r.2).count()
                ));
            }
            all = ui.button("全选").clicked();
            if ui.button("取消当前筛选内勾选").clicked() {
                changes.extend(shown.iter().filter(|a| a.2).map(|a| (a.0, false)));
            }
            if ui.button("重置勾选").clicked() {
                changes.extend(rows.iter().filter(|a| a.2).map(|a| (a.0, false)));
            }
        });
    }
    if !editing
        && !ui.input(|i| i.events.iter().any(|e| matches!(e, egui::Event::Ime(_))))
        && g.keys.pressed(ui.ctx(), "list.") == Some("list.selectAll")
    {
        all = true;
    }
    if all {
        changes.extend(shown.iter().filter(|a| !a.2).map(|a| (a.0, true)));
    }
    if let Some(id) = list.history
        && let Some(row) = list.index.get(&id)
    {
        ui.horizontal_wrapped(|ui| {
            ui.label(names(row).collect::<Vec<_>>().join(" / "));
            ui.label(row["accounts"].as_str().unwrap_or_default());
            if ui.button("收起").clicked() {
                list.history = None;
            }
        });
    }
    if let Some(id) = m.reminders["artist"].as_str()
        && let Some(items) = m.reminders["reminders"]["items"].as_array()
    {
        ui.horizontal_wrapped(|ui| {
            if let Some(row) = rows.iter().find(|r| r.0.to_string() == id) {
                ui.strong(&row.1);
            }
            if items.is_empty() {
                ui.weak("暂无到期提醒");
            }
            for item in items {
                if let Some(site) = item["platform"].as_str() {
                    ui.label(format!("{site} · 暂无来源"));
                    if ui
                        .add_enabled(
                            m.job.is_none(),
                            egui::Button::new(format!("暂缓 {site} 提醒")),
                        )
                        .clicked()
                    {
                        command = Some(vec![
                            "review".into(),
                            "snooze".into(),
                            id.into(),
                            site.into(),
                        ]);
                    }
                }
            }
        });
    }
    let mut area = egui::ScrollArea::vertical()
        .id_salt("artist-rows")
        .auto_shrink([false, false]);
    if std::mem::take(&mut list.reset_scroll) {
        area = area.vertical_scroll_offset(0.);
    }
    if m.job.is_none()
        && let Some(id) = list.focus.take()
    {
        if let Some(at) = shown.iter().position(|r| r.0 == id) {
            area = area.vertical_scroll_offset(at as f32 * (36. + ui.spacing().item_spacing.y));
        } else {
            ui.label("画师已不在当前列表中");
        }
    }
    if shown.is_empty() {
        ui.weak("暂无匹配的画师");
    }
    // ScrollArea consumes the wheel delta when it moves the list.
    let scrolling_down = ui.input(|i| i.smooth_scroll_delta.y < 0.);
    let scroll = area.show_rows(ui, 36., shown.len(), |ui, range| {
        for pos in range {
            let (id, name, selected, _, _) = &shown[pos];
            let id = *id;
            ui.push_id(id, |ui| {
                ui.horizontal(|ui| {
                    ui.set_height(36.);
                    let mut value = *selected;
                    let check = ui
                        .checkbox(&mut value, "")
                        .on_hover_text(format!("勾选 {name}"));
                    if check.changed() {
                        if ui.input(|i| i.modifiers.shift) {
                            let a = shown
                                .iter()
                                .position(|r| Some(r.0) == list.anchor)
                                .unwrap_or(pos);
                            changes.extend(
                                shown[a.min(pos)..=a.max(pos)]
                                    .iter()
                                    .filter(|r| !r.2)
                                    .map(|r| (r.0, true)),
                            );
                        } else {
                            changes.push((id, value));
                        }
                        list.anchor = Some(id);
                    }
                    let fresh = g.data.new_site.get(&id);
                    let width =
                        (ui.available_width() - if fresh.is_some() { 205. } else { 105. }).max(40.);
                    let label = ui
                        .add_sized(
                            [width, 34.],
                            egui::Button::new(name.as_str())
                                .truncate()
                                .selected(*selected && total == 1),
                        )
                        .on_hover_text(format!("{name} · 单独查看 · F2 名称历史"));
                    if label.clicked() {
                        solo = Some((id, false));
                    }
                    if let Some(info) = fresh {
                        let site = if info.sources.contains('/') {
                            "新站"
                        } else {
                            info.sources.as_str()
                        };
                        if ui
                            .button(format!("{site} +{}", info.count))
                            .on_hover_text("只看该画师新站点刚入流的作品")
                            .clicked()
                        {
                            solo = Some((id, true));
                        }
                    }
                    if (label.has_focus() || label.hovered())
                        && ui.input(|i| i.key_pressed(Key::F2))
                    {
                        list.history = (list.history != Some(id)).then_some(id);
                    }
                    if ui
                        .add_enabled(m.job.is_none(), egui::Button::new("缺失来源"))
                        .clicked()
                    {
                        command = Some(vec!["review".into(), "reminders".into(), id.to_string()]);
                    }
                })
            });
        }
    });
    let top = scroll.state.offset.y;
    if top <= 0. || top < list.top - 8. || editing {
        list.hidden = false;
    } else if top > list.top + 8. && scrolling_down {
        list.hidden = true;
    }
    list.top = top;
    if let Some((id, new)) = solo {
        changes.extend(
            rows.iter()
                .filter(|r| r.2 != (r.0 == id))
                .map(|r| (r.0, r.0 == id)),
        );
        list.anchor = Some(id);
        g.select(changes, new.then_some(id))?;
        if new {
            // The badge navigates into the filtered gallery, including from notices.
            g.bar.opener = None;
            g.bar.panel = None;
            ui.memory_mut(|mem| {
                if let Some(id) = mem.focused() {
                    mem.surrender_focus(id);
                }
            });
        }
        return Ok(());
    }
    if let Some(args) = command {
        m.run(&g.runtime, args);
    }
    if changes.is_empty() {
        Ok(())
    } else {
        g.select(changes, None)
    }
}

pub(super) fn find(term: &str) -> Result<Value> {
    let db = crate::sample::reader()?;
    let mut ids = HashSet::new();
    let (kind, n) = if let Ok(url) = url::Url::parse(term) {
        let parts = url.path().trim_matches('/').split('/').collect::<Vec<_>>();
        let kind = match (url.host_str(), parts.as_slice()) {
            (Some("www.pixiv.net" | "pixiv.net"), [.., "users", _]) => "uid",
            (Some("www.pixiv.net" | "pixiv.net"), [.., "artworks", _]) => "pid",
            (Some("yande.re"), ["post", "show", _]) => "yid",
            (Some("danbooru.donmai.us"), ["posts", _]) => "did",
            _ => "unknown",
        };
        (kind, parts.last().copied().unwrap_or_default().to_string())
    } else {
        let (prefix, id) = term.split_at(
            term.find(|c: char| c.is_ascii_digit())
                .unwrap_or(term.len()),
        );
        (prefix, id.to_owned())
    };
    if !n.is_empty() && n.bytes().all(|c| c.is_ascii_digit()) {
        if kind == "uid" {
            let mut q=db.prepare("SELECT artist_id FROM account WHERE upper(platform)='P' AND account_uid=? AND status!='archived'")?;
            for row in q.query_map([n], |r| r.get::<_, i64>(0))? {
                ids.insert(row?);
            }
        } else if let Some(site) = match kind {
            "" | "pid" => Some("P"),
            "yid" => Some("Y"),
            "did" => Some("D"),
            _ => None,
        } {
            let mut q=db.prepare("SELECT DISTINCT w.artist_id FROM work_source s JOIN crawl_work w ON w.work_id=s.work_id
                WHERE s.source=? AND s.source_pid=? AND w.release_state IN ('released','partial_released')")?;
            for row in q.query_map((site, n), |r| r.get::<_, i64>(0))? {
                ids.insert(row?);
            }
        }
    }
    Ok(json!({"term":term,"found":ids}))
}
