use super::*;
use crate::catalog::Policy;

// @state-holder Settings drafts and recovery selections expire with the drawer.
#[derive(Default)]
pub(super) struct Editor {
    data: Value,
    selected: HashSet<i64>,
    term: String,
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
    let mut q = db.prepare("SELECT DISTINCT v.id,v.work_id,v.source,v.source_pid,v.page_key
        FROM work_version v JOIN local_file f ON f.version_id=v.id
        WHERE f.owned AND NOT f.present AND NOT EXISTS(
            SELECT 1 FROM local_file other WHERE other.version_id=v.id AND other.present)
        ORDER BY v.work_id,v.id")?;
    let rows = q.query_map([], |r| Ok(json!({
        "id":r.get::<_,i64>(0)?, "work":r.get::<_,u32>(1)?,
        "label":format!("{} {}",r.get::<_,String>(2)?,r.get::<_,String>(3)?),
        "page":r.get::<_,Option<String>>(4)?
    })))?.collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(json!({"library":view,"rows":rows}))
}

pub(super) fn save(writer: &storage::Writer, draft: &str) -> Result<Value> {
    let orders: [Vec<String>;2] = serde_json::from_str(draft)?;
    writer.submit(true,move |db| {
        for (dimension,order) in ["image","name"].into_iter().zip(orders) {
            for (position,site) in order.into_iter().enumerate() {
                db.execute("UPDATE source_priority SET position=? WHERE dimension=? AND source=?",
                    (position as i64,dimension,site))?;
            }
        }
        Ok(())
    })?.recv()??;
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
            for i in 0..sites.len() {
                ui.push_id((title,i),|ui| {
                    ui.horizontal(|ui| {
                        let site = sites[i].as_str().unwrap();
                        ui.label(site);
                        if Policy::movable(site) {
                            if i > 0 && ui.button("上移").clicked() { sites.swap(i,i-1); }
                            if i+1 < sites.len() && ui.button("下移").clicked() { sites.swap(i,i+1); }
                        }
                    });
                });
            }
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
                selected.extend(visible.iter().map(|r| r["id"].as_i64().unwrap()));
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
                    if ui.checkbox(&mut checked,row["label"].as_str().unwrap()).changed() {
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

pub(super) fn recovery(ui: &mut egui::Ui, editor: &Editor) -> Option<Vec<CardId>> {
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
