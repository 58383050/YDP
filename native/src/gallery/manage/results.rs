use super::*;
use rusqlite::Connection;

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
    Ok(json!({"batch":batch,"owners":owners,"metrics":counts(&tx,batch,None)?}))
}

fn counts(db: &Connection, batch: Option<String>, artist: Option<i64>) -> Result<Value> {
    // Work release states contain no evidence of how many pages were newly added.
    Ok(db.query_row("SELECT count(DISTINCT CASE WHEN release_state='released' THEN work_id END),
        count(DISTINCT CASE WHEN release_state='partial_released' THEN work_id END)
        FROM crawl_work w JOIN crawl_round r ON r.id=w.round_id
        WHERE r.batch_id=?1 AND (?2 IS NULL OR w.artist_id=?2)",
        (batch,artist), |r| Ok(json!([null,r.get::<_,i64>(0)?,r.get::<_,i64>(1)?])))?)
}

pub(super) fn task(db: &Connection, id: &str) -> Result<Value> {
    let (artist,batch) = db.query_row("SELECT t.artist_id,r.batch_id FROM crawl_task t
        LEFT JOIN crawl_round r ON t.round_id=r.id WHERE t.id=?", [id],
        |r| Ok((r.get::<_,Option<i64>>(0)?,r.get::<_,Option<String>>(1)?)))?;
    let mut q = db.prepare("SELECT DISTINCT r.id,r.started_at FROM crawl_round r JOIN crawl_task t
        ON t.round_id=r.id WHERE t.artist_id=? AND (r.started_at,r.id) <
        (SELECT started_at,round_id FROM crawl_task JOIN crawl_round ON crawl_round.id=round_id
        WHERE crawl_task.id=?) ORDER BY r.started_at DESC,r.id DESC")?;
    let history = q.query_map((artist,id),|r|r.get::<_,i64>(0))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let totals = if artist.is_some() && batch.is_some() { counts(db,batch,artist)? } else { Value::Null };
    Ok(json!({"history":history,"metrics":totals}))
}

fn metrics(ui: &mut egui::Ui, values: &Value) {
    let card = |ui: &mut egui::Ui, i: usize| {
        ui.vertical_centered(|ui| {
            if let Some(n) = values[i].as_i64() {
                ui.strong(format!("{n} 件"));
            } else {
                ui.weak("待核实");
            }
            ui.label(["新收录图片页","完整收录作品","部分收录作品"][i]);
        });
    };
    if ui.available_width() < 470. {
        for i in 0..3 { card(ui,i); }
    } else {
        ui.columns(3, |cols| {
            for (i,col) in cols.iter_mut().enumerate() { card(col,i); }
        });
    }
}

pub(super) fn groups(ui: &mut egui::Ui, open: &mut Option<usize>, row: &Value) {
    let history = row["details"]["history"].as_array().unwrap();
    for (i,title) in ["最近一轮抓取成果","失败与恢复情况","更早抓取历史"].iter().enumerate() {
        if i == 2 && history.is_empty() {
            ui.weak("更早抓取历史 · 暂无记录");
            continue;
        }
        if ui.selectable_label(*open == Some(i),*title).clicked() {
            *open = (*open != Some(i)).then_some(i);
        }
        if *open == Some(i) {
            match i {
                0 => metrics(ui,&row["details"]["metrics"]),
                1 => { ui.label(format!("失败次数 {}",row["task"]["failures"])); }
                _ => for round in history { ui.label(format!("轮次 #{round}")); }
            }
        }
    }
}

// @state-holder Only the current results view owns filters, paging and transient arrivals.
#[derive(Default)]
pub(super) struct View {
    data: Value,
    term: String,
    sources: HashSet<String>,
    page: usize,
    expanded: HashSet<i64>,
    notices: Vec<(i64,f64,Option<f64>)>,
    scrolling_until: f64,
}

fn id(row: &Value) -> i64 { row["id"].as_i64().unwrap() }

impl View {
    pub(super) fn leave(&mut self) {
        self.notices.clear();
        self.data = Value::Null;
        self.scrolling_until = 0.;
    }

    pub(super) fn update(&mut self, data: Value, now: f64) {
        let changed = self.data["batch"] != data["batch"];
        if changed {
            self.notices.clear();
            self.expanded.clear();
        }
        if !self.data.is_null() {
            let prior: HashSet<_> = self.data["owners"].as_array().unwrap().iter().map(id).collect();
            let mut new: Vec<_> = data["owners"].as_array().unwrap().iter()
                .filter(|o| changed || !prior.contains(&id(o))).collect();
            new.sort_by_key(|o| o["first"].as_i64());
            self.notices.extend(new.into_iter().map(|o| (id(o),now+5.,None)));
        }
        self.data = data;
    }

    pub(super) fn show(&mut self, ui: &mut egui::Ui) {
        ui.strong("当前批次总览");
        metrics(ui,&self.data["metrics"]);
        ui.horizontal(|ui| {
            ui.add(egui::TextEdit::singleline(&mut self.term).hint_text("画师名 / 别名 / UID"));
            if ui.button("清空搜索").clicked() { self.term.clear(); }
        });
        ui.horizontal_wrapped(|ui| {
            ui.label("抓取来源");
            if ui.selectable_label(self.sources.is_empty(),"全部来源").clicked() {
                self.sources.clear();
            }
            for site in r275_lab::SITES.lines().filter_map(|line| line.split_once('\t').map(|v|v.0))
                .filter(|site| matches!(*site,"Y"|"P"|"D") || self.data["owners"].as_array()
                    .into_iter().flatten().any(|o|o["sites"].as_array().unwrap().iter().any(|s|s==*site))) {
                if ui.selectable_label(self.sources.contains(site),site).clicked()
                    && !self.sources.remove(site) {
                    self.sources.insert(site.into());
                }
            }
            if !self.sources.is_empty() {
                ui.label(format!("已选 {} 个来源",self.sources.len()));
            }
        });
        let term = self.term.trim().to_lowercase();
        let rows: Vec<_> = self.data["owners"].as_array().into_iter().flatten().filter(|o| {
            artists::matches(o,o["name"].as_str().unwrap(),&term) &&
                (self.sources.is_empty() || o["sites"].as_array().unwrap().iter()
                    .any(|s| self.sources.contains(s.as_str().unwrap())))
        }).collect();
        let old = self.page;
        let pages = rows.len().div_ceil(SIZE);
        self.page = self.page.min(pages.saturating_sub(1));
        let mut locate = None;
        let now = ui.input(|i| i.time);
        if !self.notices.is_empty() {
            let height = 3. * (ui.spacing().interact_size.y + ui.spacing().item_spacing.y);
            egui::ScrollArea::vertical().id_salt("arrivals").max_height(height).show(ui,|ui| {
                if ui.rect_contains_pointer(ui.clip_rect())
                    && ui.input(|i| i.raw_scroll_delta.y != 0.) {
                    self.scrolling_until = now + 0.3;
                }
                self.notices.retain_mut(|(owner,until,pause)| {
                    let Some(pos) = rows.iter().position(|o| id(o)==*owner) else { return false };
                    if let Some(since) = pause.take() { *until += now-since; }
                    if now >= *until { return false; }
                    let title = format!("{}已加入",rows[pos]["name"].as_str().unwrap());
                    let button = ui.add(egui::Button::new(&title).truncate()).on_hover_text(title);
                    if button.hovered() || now < self.scrolling_until { *pause = Some(now); }
                    if button.clicked() {
                        self.page = pos / SIZE;
                        locate = Some(*owner);
                        return false;
                    }
                    true
                });
            });
        }
        if rows.is_empty() { ui.weak("本批次没有匹配的画师"); }
        if pages > 1 {
            ui.horizontal_wrapped(|ui| {
                for p in 0..pages { ui.selectable_value(&mut self.page,p,(p+1).to_string()); }
            });
        }
        if old != self.page { self.expanded.clear(); }
        for row in rows.into_iter().skip(self.page*SIZE).take(SIZE) {
            let owner = id(row);
            ui.push_id(owner,|ui| {
                let button = ui.selectable_label(self.expanded.contains(&owner),row["name"].as_str().unwrap());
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
    }
}
