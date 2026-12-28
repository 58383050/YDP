use super::*;
use crate::catalog::Policy;

// @state-holder Settings drafts and recovery selections expire with the drawer.
#[derive(Default)]
pub(super) struct Editor {
    data: Value,
    selected: HashSet<i64>,
    term: String,
    retry: Option<CardId>,
}

impl From<Value> for Editor {
    fn from(data: Value) -> Self {
        Self { data, ..Default::default() }
    }
}

pub(super) fn load(view: &str) -> Result<Value> {
    let db = crate::sample::reader()?;
    if view == "priority" {
        let order = Policy::read(&db)?;
        return Ok(json!({"library":view,"orders":order.priorities()}));
    }
    let mut q = db.prepare("SELECT DISTINCT v.id,v.work_id,v.source,v.source_pid,v.page_key,
        EXISTS(SELECT 1 FROM restore_pending p WHERE p.work_id=v.work_id AND p.artist_id=f.artist_id
            AND p.page_key=coalesce(v.page_key,'') AND p.status='pending')
        FROM work_version v JOIN local_file f ON f.version_id=v.id
        WHERE f.owned AND NOT f.present AND NOT EXISTS(
            SELECT 1 FROM local_file other WHERE other.version_id=v.id AND other.present)
        ORDER BY v.work_id,v.id")?;
    let rows = q.query_map([], |r| Ok(json!({
        "id":r.get::<_,i64>(0)?, "work":r.get::<_,u32>(1)?,
        "label":format!("{} {}",r.get::<_,String>(2)?,r.get::<_,String>(3)?),
        "page":r.get::<_,Option<String>>(4)?,"pending":r.get::<_,bool>(5)?
    })))?.collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(json!({"library":view,"rows":rows}))
}

pub(super) fn save(writer: &storage::Writer, draft: &str) -> Result<Value> {
    let draft=draft.to_owned();
    writer.submit(true,move |db| super::super::preferences::priorities(db,&draft))?.recv()??;
    Ok(json!({"saved":"来源优先级已保存","refresh":true}))
}

pub(super) fn show(ui: &mut egui::Ui, editor: &mut Editor, cache: &crate::cache::Cache)
    -> Option<Vec<String>> {
    let mut action = None;
    ui.horizontal(|ui| {
        for (view,title) in [("priority","来源优先级"),("missing","无本地原图")] {
            if ui.button(title).clicked() {
                action = Some(vec!["library".into(),view.into()]);
            }
        }
    });
    if let Some(orders) = editor.data["orders"].as_array_mut() {
        for (title,order) in ["图片","名称"].into_iter().zip(orders.iter_mut()) {
            ui.strong(title);
            let sites = order.as_array_mut().unwrap();
            let mut movement=None;
            for i in 0..sites.len() {
                ui.push_id((title,sites[i].as_str().unwrap()),|ui| {
                    ui.horizontal(|ui| {
                        let site = sites[i].as_str().unwrap();
                        if !Policy::movable(site) {
                            ui.label(site);
                            return;
                        }
                        // Auto IDs follow row positions. Keyboard focus belongs to the source.
                        let id=ui.make_persistent_id("priority");
                        let font=egui::TextStyle::Button.resolve(ui.style());
                        let label=ui.painter().layout_no_wrap(site.into(),font,ui.visuals().text_color());
                        let size=label.size()+2.*ui.spacing().button_padding;
                        let (_,rect)=ui.allocate_space(size.max(ui.spacing().interact_size));
                        let focus=ui.interact(rect,id,egui::Sense::click())
                            .on_hover_text("聚焦后用上下方向键移动");
                        let visuals=ui.style().interact(&focus);
                        ui.painter().rect_filled(rect,visuals.corner_radius,visuals.weak_bg_fill);
                        ui.painter().galley_with_override_text_color(
                            rect.center()-label.size()*0.5,label,visuals.text_color());
                        if focus.clicked() { focus.request_focus(); }
                        ui.memory_mut(|m|m.set_focus_lock_filter(focus.id,egui::EventFilter{
                            vertical_arrows:true,..Default::default()
                        }));
                        let up=i>0 && (ui.button("上移").clicked() ||
                            focus.has_focus() && ui.input_mut(|i| i.consume_key(egui::Modifiers::NONE,Key::ArrowUp)));
                        let down=i+1<sites.len() && (ui.button("下移").clicked() ||
                            focus.has_focus() && ui.input_mut(|i| i.consume_key(egui::Modifiers::NONE,Key::ArrowDown)));
                        if up || down {
                            movement=Some((i,if up {i-1} else {i+1}));
                            focus.request_focus();
                        }
                    });
                });
            }
            if let Some((a,b))=movement { sites.swap(a,b); }
        }
        ui.weak("标签先分类图站，后第一手站，同类沿用图片顺序。");
        if ui.button("保存更改").clicked() {
            action = Some(vec!["priorities".into(),json!(orders).to_string()]);
            *editor = Editor::default();
        } else if ui.button("取消更改").clicked() {
            *editor = Editor::default();
        }
    } else if let Some(rows) = editor.data["rows"].as_array() {
        let selected = &mut editor.selected;
        ui.add(egui::TextEdit::singleline(&mut editor.term).hint_text("筛选来源或编号"));
        let filter = editor.term.trim().to_lowercase();
        let visible: Vec<_> = rows.iter().filter(|row|
            row["label"].as_str().unwrap().to_lowercase().contains(&filter)).collect();
        ui.horizontal_wrapped(|ui| {
            if ui.button("全选").clicked() {
                selected.extend(visible.iter().filter(|r|r["pending"]!=true).map(|r| r["id"].as_i64().unwrap()));
            }
            if ui.button("取消当前选择").clicked() {
                for r in &visible { selected.remove(&r["id"].as_i64().unwrap()); }
            }
            if ui.button("清空所有选择").clicked() { selected.clear(); }
            ui.label(format!("已选 {}",selected.len()));
        });
        egui::ScrollArea::vertical().max_height(320.).show_rows(ui,48.,visible.len(),|ui,range| {
            for row in &visible[range] {
                let id = row["id"].as_i64().unwrap();
                let card = card_id(row);
                ui.horizontal(|ui| {
                    let mut checked = selected.contains(&id);
                    if row["pending"]==true {
                        ui.label(format!("{} · 待确认",row["label"].as_str().unwrap()));
                        if ui.button("单独重试").clicked() {editor.retry=Some(card);}
                    } else if ui.checkbox(&mut checked,row["label"].as_str().unwrap()).changed() {
                        if checked { selected.insert(id); } else { selected.remove(&id); }
                    }
                    if let Some(tex) = cache.get(card) {
                        ui.image((tex.id(),vec2(44.,44.)));
                    } else {
                        ui.weak("无可用缩略图");
                    }
                });
            }
        });
    }
    action
}

pub(super) fn recovery(ui: &mut egui::Ui, editor: &mut Editor) -> Option<Vec<CardId>> {
    if let Some(card)=editor.retry.take() {return Some(vec![card]);}
    let rows = editor.data["rows"].as_array()?;
    if !ui.add_enabled(!editor.selected.is_empty(), egui::Button::new("下载已选图片")).clicked() {
        return None;
    }
    let pages = rows.iter().filter(|r|editor.selected.contains(&r["id"].as_i64().unwrap()))
        .map(card_id).collect::<std::collections::BTreeSet<_>>();
    Some(pages.into_iter().collect())
}

fn card_id(row: &Value) -> CardId {
    CardId::from_key(row["work"].as_u64().unwrap() as u32,
        row["page"].as_str().unwrap_or_default())
}

pub(in crate::gallery) fn submit_original(g:&mut Gallery,id:CardId,tier:Option<u8>) -> Result<()> {
    let angle=u16::from(g.turns.get(&id).copied().unwrap_or_default())*90;
    let mut args=vec!["add".into(),id.work.to_string(),format!("angle={angle}"),
        format!("page={}",id.page.unwrap_or(0))];
    if let Some(value)=tier { args.push(format!("tier={value}")); }
    if g.detail==Some(id) && g.actions.hd.pending {
        if let Some((prior,request))=&g.management.awaiting {
            if *prior==id && *request==args { return Ok(()); }
            g.management.download(&g.runtime,request.clone())?;
        }
        g.management.awaiting=Some((id,args));
        Ok(())
    } else {
        g.management.download(&g.runtime,args)
    }
}
