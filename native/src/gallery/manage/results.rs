use super::*;
use rusqlite::Connection;

mod arrivals;
mod overview;
#[cfg(test)]
mod behavior;
#[cfg(test)]
mod tasks;
#[cfg(test)]
mod transitions;

const SIZE: usize = 20;

pub(super) fn snapshot(db: &Connection) -> Result<Value> {
    let tx = db.unchecked_transaction()?;
    let batch: Option<String> = tx.query_row(
        "SELECT (SELECT batch_id FROM crawl_round ORDER BY started_at DESC,id DESC LIMIT 1)",
        [], |r| r.get(0))?;
    let policy = crate::catalog::Policy::read(&tx)?;
    let mut q = tx.prepare("SELECT artist_id,json_group_array(source),min(first_at),
        (SELECT json_group_array(name) FROM artist_name WHERE artist_id=p.artist_id AND is_falsified=0),
        (SELECT group_concat(platform||':'||account_uid,' ') FROM account
            WHERE artist_id=p.artist_id AND status!='archived')
        FROM crawl_participation p WHERE batch_id=? GROUP BY artist_id ORDER BY artist_id")?;
    let mut rows = q.query([&batch])?;
    let mut owners = vec![];
    let mut names = vec![];
    while let Some(row) = rows.next()? {
        let id = row.get::<_,i64>(0)?;
        let name = policy.display_name(&tx,id)?;
        let mut owner = json!({"id":id,"name":name,"first":row.get::<_,i64>(2)?,
            "sites":serde_json::from_str::<Value>(&row.get::<_,String>(1)?)?,
            "names":serde_json::from_str::<Value>(&row.get::<_,String>(3)?)?,
            "accounts":row.get::<_,Option<String>>(4)?});
        artists::search_keys(&mut owner);
        owners.push(owner);
        names.push((id,name));
    }
    let order = artists::ranks(names);
    owners.sort_by_key(|o| order[&o["id"].as_i64().unwrap()]);
    Ok(json!({"batch":batch,"owners":owners,"metrics":counts(&tx,batch)?}))
}

fn counts(db: &Connection, batch: Option<String>) -> Result<Value> {
    // Work release states contain no evidence of how many pages were newly added.
    Ok(db.query_row("SELECT count(DISTINCT CASE WHEN release_state='released' THEN work_id END),
        count(DISTINCT CASE WHEN release_state='partial_released' THEN work_id END)
        FROM crawl_work w JOIN crawl_round r ON r.id=w.round_id
        WHERE r.batch_id=?",
        [batch], |r| Ok(json!([null,r.get::<_,i64>(0)?,r.get::<_,i64>(1)?])))?)
}

pub(super) fn connected(ui:&mut egui::Ui,n:usize,mut render:impl FnMut(&mut egui::Ui,usize)) {
    if n==0 {return;}
    let wide=ui.available_width()>=470.;
    ui.scope(|ui| {
        let gap=ui.spacing().item_spacing;
        let line=ui.visuals().widgets.noninteractive.bg_stroke;
        ui.spacing_mut().item_spacing=egui::Vec2::ZERO;
        if wide {
            ui.columns(n,|columns|{
                for (i,col) in columns.iter_mut().enumerate() {
                    col.spacing_mut().item_spacing=gap;
                    let start=col.cursor().min;
                    col.vertical_centered(|ui|render(ui,i));
                    if i>0 {col.painter().vline(start.x,start.y..=col.min_rect().bottom(),line);}
                }
            });
        } else {
            for i in 0..n {
                if i>0 {ui.painter().hline(ui.max_rect().x_range(),ui.cursor().top(),line);}
                ui.vertical_centered(|ui| {
                    ui.spacing_mut().item_spacing=gap;
                    render(ui,i);
                });
            }
        }
    });
}

pub(super) fn metrics(ui:&mut egui::Ui, values:&Value) {
    connected(ui,3,|ui,i| {
        if let Some(n)=values[i].as_i64() {
            ui.strong(format!("{n} {}",if i==0 {"页"} else {"个"}));
        } else {ui.weak("待核实");}
        ui.label(["新收录图片页","完整收录作品","部分收录作品"][i]);
    });
}

// @state-holder Only the current results view owns filters, paging and transient arrivals.
#[derive(Default)]
pub(super) struct View {
    data: Value,
    term: String,
    sources: HashSet<String>,
    page: usize,
    expanded: HashSet<i64>,
    notices: arrivals::Strip,
    seen: HashSet<i64>,
    highlights: [f64;3],
    anchor: Option<(i64,usize)>,
    returning: bool,
    previous_batch: Value,
    hidden: bool,
}

fn id(row: &Value) -> i64 { row["id"].as_i64().unwrap() }

fn qualifies(o: &Value, term: &str, sources: &HashSet<String>) -> bool {
    term.split_whitespace().all(|part| artists::matches(o,o["name"].as_str().unwrap(),part))
        && (sources.is_empty() || o["sites"].as_array().unwrap().iter()
            .any(|s| sources.contains(s.as_str().unwrap())))
}

impl View {
    pub(super) fn leave(&mut self) {
        self.notices=Default::default();
        self.highlights=[0.;3];
        self.returning=self.anchor.is_some();
        self.hidden=false;
        self.seen.clear();
        if !self.data.is_null() { self.previous_batch=self.data["batch"].take(); }
        self.data=Value::Null;
    }

    pub(super) fn update(&mut self, data: Value, now: f64) {
        let changed = self.data["batch"] != data["batch"];
        if changed {
            self.notices=Default::default();
            self.highlights=[0.;3];
            if !self.data.is_null() || self.previous_batch!=data["batch"] { self.expanded.clear(); }
        } else {
            for (i,end) in self.highlights.iter_mut().enumerate() {
                let before=&self.data["metrics"][i];
                let after=&data["metrics"][i];
                if before.is_number() && after.is_number() && before!=after && *end<=now {
                    *end=now+0.15;
                }
            }
        }
        if !self.data.is_null() {
            if changed { self.seen.clear(); }
            let mut new: Vec<_> = data["owners"].as_array().unwrap().iter()
                .filter(|o| self.seen.insert(id(o))).collect();
            new.sort_by_key(|o| o["first"].as_i64());
            let term=self.term.to_lowercase();
            self.notices.entries.extend(new.into_iter().filter(|o| qualifies(o,&term,&self.sources))
                .map(|o| arrivals::Entry {
                    owner:id(o), name:o["name"].as_str().unwrap().to_owned(),
                    deadline:None, paused:None, pointed:false, failed:false,
                    slot:None, fade:None,
                }));
        } else {
            self.seen.extend(data["owners"].as_array().unwrap().iter().map(id));
        }
        self.data = data;
    }

    pub(super) fn show(&mut self, ui: &mut egui::Ui) {
        if ui.input(|i|!i.focused || i.viewport().minimized==Some(true)) {
            self.notices=Default::default();
        }
        if self.data.is_null() {
            ui.weak("正在加载抓取成果");
            return;
        }
        overview::show(ui,&self.data["metrics"],self.highlights);
        let mut changed=false;
        if !self.hidden {
            ui.horizontal(|ui| {
                changed=ui.add(egui::TextEdit::singleline(&mut self.term)
                    .desired_width((ui.available_width()-90.).max(50.)).hint_text("画师名 / 别名 / UID")).changed();
                if ui.button("清空搜索").clicked() { changed|=!self.term.is_empty(); self.term.clear(); }
            });
            ui.horizontal_wrapped(|ui| {
                ui.label("抓取来源");
                let status=if self.sources.is_empty() {"全部来源".to_owned()}
                    else {format!("已选 {} 个来源",self.sources.len())};
                ui.add(egui::Label::new(status).extend());
            });
            ui.horizontal_wrapped(|ui| {
                if ui.selectable_label(self.sources.is_empty(),"全部来源").clicked() {
                    changed|=!self.sources.is_empty();
                    self.sources.clear();
                }
                for site in r275_lab::SITES.lines().filter_map(|line| line.split_once('\t').map(|v|v.0))
                    .filter(|site| matches!(*site,"Y"|"P"|"D") || self.data["owners"].as_array()
                        .into_iter().flatten().any(|o|o["sites"].as_array().unwrap().iter().any(|s|s==*site))) {
                    if ui.selectable_label(self.sources.contains(site),site).clicked() {
                        changed=true;
                        if !self.sources.remove(site) {self.sources.insert(site.into());}
                    }
                }
            });
        }
        let term=self.term.to_lowercase();
        let rows: Vec<_>=self.data["owners"].as_array().unwrap().iter()
            .filter(|o|qualifies(o,&term,&self.sources)).collect();
        let old = self.page;
        let pages = rows.len().div_ceil(SIZE);
        self.page = self.page.min(pages.saturating_sub(1));
        let mut locate=None;
        if self.returning && !rows.is_empty() {
            let (owner,index)=self.anchor.unwrap();
            let pos=rows.iter().position(|o|id(o)==owner).unwrap_or(index.min(rows.len()-1));
            self.page=pos/SIZE;
            locate=Some(id(rows[pos]));
        }
        self.returning=false;
        // Filtering discards mismatches immediately. A missing live target
        // retains its already painted notice until the original deadline.
        if changed {ui.ctx().request_repaint();}
        let owners=self.data["owners"].as_array().unwrap();
        if let Some(pos)=arrivals::show(&mut self.notices,ui,&rows,owners,changed) {
            self.page=pos/SIZE;
            locate=Some(id(rows[pos]));
        }
        let scroll=ui.input(|i|i.smooth_scroll_delta.y);
        if ui.rect_contains_pointer(ui.clip_rect()) && scroll!=0. {
            self.hidden=scroll<0. && !rows.is_empty();
            ui.ctx().request_repaint();
        }
        if rows.is_empty() { ui.weak("本批次没有匹配的画师"); }
        if pages > 1 {
            ui.horizontal_wrapped(|ui| {
                for p in 0..pages { ui.selectable_value(&mut self.page,p,(p+1).to_string()); }
            });
        }
        if old != self.page && !changed { self.expanded.clear(); }
        let mut first=None;
        for (index,row) in rows.into_iter().enumerate().skip(self.page*SIZE).take(SIZE) {
            let owner = id(row);
            ui.push_id(owner,|ui| {
                let button = ui.selectable_label(self.expanded.contains(&owner),row["name"].as_str().unwrap());
                if first.is_none() && ui.is_rect_visible(button.rect) { first=Some((owner,index)); }
                if locate == Some(owner) { button.scroll_to_me(Some(egui::Align::Center)); }
                if button.clicked() && !self.expanded.remove(&owner) { self.expanded.insert(owner); }
                if self.expanded.contains(&owner) {
                    for source in row["sites"].as_array().unwrap() {
                        ui.label(match source.as_str().unwrap() {
                            "Y"=>"YID", "P"=>"PID", "D"=>"DID", site=>site,
                        });
                    }
                }
            });
        }
        if first.is_some() { self.anchor=first; }
    }
}
