use super::*;

// @state-holder The form belongs to the crawl panel. Only a submitted batch
// can issue a request, using the same eligibility and checkpoint rules as CLI.
#[derive(Default)]
pub(super) struct Form {
    pub(super) tab: usize,
    pub(super) details: task_detail::Selection,
    pub(super) hide_tabs: bool,
    ports: Vec<String>,
    split: Option<u8>,
    all_tasks: bool,
    task_query: String,
    status: Option<String>,
    hide_filter: bool,
    pub(super) request: Option<String>,
    batch: String,
    accounts: String,
    route: String,
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    if !m.catalog.hide_tabs {
        let old=m.catalog.tab;
        tabs(ui,&mut m.catalog.tab);
        if old!=m.catalog.tab {m.results.leave();m.next=None;}
        ui.separator();
    }
    let tab=m.catalog.tab;
    // Each wide pane owns its scroll offset. An enclosing reader would
    // scroll both panes when a wheel gesture reaches either boundary.
    if tab==1 && ui.available_width()>=720. {
        tasks(g,ui);
        return;
    }
    let response=egui::ScrollArea::vertical().id_salt(("dashboard",tab)).auto_shrink([false,false])
        .show(ui,|ui|body(g,ui));
    if ui.rect_contains_pointer(response.inner_rect) {
        let wheel=ui.input(|i|i.raw_scroll_delta.y);
        if wheel>0. || (response.state.offset.y==0. && tab!=1) {
            g.management.catalog.hide_tabs=false;
        } else if wheel<0. && response.state.offset.y>0. {
            g.management.catalog.hide_tabs=true;
        }
    }
}

pub(super) fn tabs(ui:&mut egui::Ui,tab:&mut usize) {
    ui.horizontal_wrapped(|ui| {
        for (i, label) in ["端口监控", "抓取任务", "抓取成果", "运行状态"].iter().enumerate() {
            ui.selectable_value(tab,i,*label);
        }
    });
}

fn body(g:&mut Gallery,ui:&mut egui::Ui) {
    let m=&mut g.management;
    match m.catalog.tab {
        0 => {
            ui.strong("已启用端口");
            if let Some(ports) = m.ports.as_array() {
                if ports.is_empty() {
                    ui.weak("暂无已启用端口");
                }
                port_cards(ui,&mut m.catalog.ports,ports);
            }
        }
        1 => {
            task_filter(ui,&mut m.catalog);
            detail(g,ui);
            list(g,ui);
        }
        2 => return m.results.show(ui),
        _ => {
            ui.strong("抓取进度");
            cache_status(ui,g.cache.bytes,g.data.display.cache_bytes,g.cache.memory_hits);
        }
    }
    summary(ui,&g.management);
}

fn summary(ui:&mut egui::Ui,m:&Management) {
    if let Some(rows) = m.crawl.as_array() {
        if rows.is_empty() {
            ui.weak("暂无抓取任务");
        }
        for row in rows {
            ui.label(format!(
                "{}   {}   {} 项   失败 {} 次",
                row["site"].as_str().unwrap_or("-"),
                row["state"].as_str().unwrap_or("-"),
                row["tasks"],
                row["failed"]
            ));
        }
    }
}

fn tasks(g:&mut Gallery,ui:&mut egui::Ui) {
    let available=ui.available_height();
    let panes=split(ui,available,&mut g.management.catalog.split,&mut g.data.display.task_split);
    let mut panes=panes;
    if !g.management.catalog.hide_filter {
        let mut toolbar=ui.new_child(egui::UiBuilder::new().max_rect(panes[0]));
        task_filter(&mut toolbar,&mut g.management.catalog);
        panes[0].min.y=toolbar.min_rect().bottom()+ui.spacing().item_spacing.y;
    }
    let direction=task_panes(ui,panes,|ui,side| {
        if side {detail(g,ui);} else {list(g,ui);summary(ui,&g.management);}
    });
    if let Some((side,down))=direction {
        g.management.catalog.hide_tabs=down;
        if !side {g.management.catalog.hide_filter=down;}
    }
}

pub(super) fn task_panes(ui:&mut egui::Ui,panes:[egui::Rect;2],mut render:impl FnMut(&mut egui::Ui,bool))->Option<(bool,bool)> {
    let mut direction=None;
    for (side,rect) in [false,true].into_iter().zip(panes) {
        let mut pane=ui.new_child(egui::UiBuilder::new().max_rect(rect));
        pane.set_clip_rect(rect.intersect(ui.clip_rect()));
        let out=egui::ScrollArea::vertical().id_salt(("task pane",side)).auto_shrink([false,false]).show(&mut pane,|ui|{
            render(ui,side);
        });
        let wheel=pane.input(|i|i.raw_scroll_delta.y);
        if pane.rect_contains_pointer(rect) && wheel!=0. {
            direction=Some((side,wheel<0. && out.state.offset.y>0.));
        }
    }
    direction
}

pub(super) fn split(ui:&mut egui::Ui,available:f32,preview:&mut Option<u8>,saved:&mut Option<u8>)->[egui::Rect;2] {
    let width=ui.available_width()-8.;
    let ratio=preview.or(*saved).unwrap_or(35);
    let left=(width*f32::from(ratio)/100.).clamp(245.,width-300.);
    let (area,_)=ui.allocate_exact_size(egui::vec2(width+8.,available.max(120.)),egui::Sense::hover());
    let mut divider=area;
    divider.min.x+=left;
    divider.max.x=divider.min.x+8.;
    let drag=ui.interact(divider,ui.id().with("task split"),egui::Sense::drag())
        .on_hover_cursor(egui::CursorIcon::ResizeHorizontal);
    ui.painter().vline(divider.center().x,divider.y_range(),ui.visuals().widgets.noninteractive.bg_stroke);
    if drag.dragged() && let Some(p)=drag.interact_pointer_pos() {
        let x=(p.x-area.left()-4.).clamp(245.,width-300.);
        *preview=Some((100.*x/width).round() as u8);
    }
    if drag.drag_stopped() && let Some(value)=preview.take() {
        *saved=Some(value);
    }
    let mut panes=[area;2];
    panes[0].max.x=divider.left();
    panes[1].min.x=divider.right();
    panes
}

fn detail(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    if let Some(task) = m.target.task["task"].as_object() {
        ui.strong(format!(
            "任务 #{} · 画师 #{}",
            m.target.task["id"].as_str().unwrap_or_default(),
            task["artist"]
        ));
        ui.label(format!(
            "状态 {} · 失败 {} 次",
            task["state"].as_str().unwrap_or_default(),
            task["failures"]
        ));
        task_detail::groups(ui, &mut m.catalog.details, &m.target.task);
        if ui.button("收起详情").clicked() {
            m.target.task = Value::Null;
        }
    }
}

fn list(g:&mut Gallery,ui:&mut egui::Ui) {
    let m=&mut g.management;
    let form = &mut m.catalog;
    ui.strong("目录任务");
    ui.weak("使用同一批次、账号和端口继续断点。只处理已纳入抓取范围的画师。");
    ui.horizontal(|ui| {
        ui.label("批次名");
        ui.add(egui::TextEdit::singleline(&mut form.batch).hint_text("输入批次名"));
    });
    ui.horizontal(|ui| {
        ui.label("账号 ID");
        ui.add(egui::TextEdit::singleline(&mut form.accounts).hint_text("多个编号用空格分开"));
    });
    ui.horizontal(|ui| {
        ui.label("出口");
        ui.add(
            egui::TextEdit::singleline(&mut form.route)
                .hint_text("public:代理端口 或 local:测试端口"),
        );
    });
    let mut command = None;
    let allowed = m.scan.is_none()
        && [&form.batch, &form.accounts, &form.route]
            .iter()
            .all(|s| !s.trim().is_empty());
    ui.horizontal(|ui| {
        for (label, op) in [("抓取 / 继续", "run"), ("完整重扫", "rescan")] {
            if ui.add_enabled(allowed, egui::Button::new(label)).clicked() {
                let mut args = vec![
                    op.into(),
                    form.batch.trim().into(),
                    form.route.trim().into(),
                    usize::MAX.to_string(),
                ];
                args.extend(form.accounts.split_whitespace().map(str::to_string));
                command = Some(args);
            }
        }
    });
    if let Some(args) = command {
        let writer = g.runtime.writer.clone();
        let foreground = g.runtime.busy.subscribe();
        m.error.clear();
        m.scan = Some(thread::spawn(move || r275_lab::crawl::run(&writer,&args,foreground)));
    }
    ui.separator();
    let mut chosen=None;
    if let Some(items)=m.tasks.as_array() {

        let query=form.task_query.trim();
        for row in items.iter().filter(|row|(form.all_tasks || row["recent"]==true)
            && form.status.as_ref().is_none_or(|state|row["state"]==*state)
            && (query.is_empty() || row["id"].to_string()==query || row["artist"].to_string()==query)) {
            let id=row["id"].to_string();
            let title=format!("任务 #{id} · {} · {}",row["artist"],row["state"].as_str().unwrap());
            if ui.selectable_label(m.target.task["id"]==id,title).clicked() {chosen=Some(id);}
        }
    }
    if let Some(id)=chosen {
        m.catalog.request=Some(id);
    }
}

fn task_filter(ui:&mut egui::Ui,form:&mut Form) {
    ui.add(egui::TextEdit::singleline(&mut form.task_query).hint_text("搜索任务或画师编号"));
    ui.horizontal_wrapped(|ui| {
        egui::ComboBox::from_id_salt("task status")
            .selected_text(form.status.as_deref().unwrap_or("全部状态"))
            .show_ui(ui,|ui|{
                ui.selectable_value(&mut form.status,None,"全部状态");
                for state in ["queued","running","yielding","failed_retryable","failed_terminal","done"] {
                    ui.selectable_value(&mut form.status,Some(state.into()),state);
                }
            });
        ui.checkbox(&mut form.all_tasks,"包括历史完成任务");
    });
}

pub(super) fn cache_status(ui:&mut egui::Ui,bytes:usize,limit:usize,hits:usize) {
    ui.label(format!("缩略图内存缓存命中 {hits} 次"));
    ui.label(format!("封面纹理缓存 {bytes} / {} B",crate::cache::CAP));
    ui.label(format!("高清临时预览缓存上限 {limit} B"));
}

pub(super) fn port_cards(ui:&mut egui::Ui, open:&mut Vec<String>, ports:&[Value]) {
    open.retain(|key|ports.iter().any(|p|p==key));
    let columns=if ui.available_width()>=400. {2} else {1};
    for pair in ports.chunks(columns) {
        ui.columns(columns,|cols| {
            for (cell,port) in cols.iter_mut().zip(pair) {
                egui::Frame::group(cell.style()).show(cell,|cell| {
                cell.set_min_width(cell.available_width());
                let key=port.as_str().unwrap();
                let index=open.iter().position(|p|p==key);
                if cell.selectable_label(index.is_some(),key).clicked() {
                    if let Some(i)=index {open.remove(i);}
                    else {
                        if open.len()==2 {open.remove(0);}
                        open.push(key.to_owned());
                    }
                }
                if open.iter().any(|p|p==key) {
                    cell.label(format!("{key} · 已启用"));
                    cell.weak("连接状态待核实");
                }
                });
            }
        });
    }
}
