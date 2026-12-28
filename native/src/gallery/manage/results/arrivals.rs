use super::*;

pub(super) struct Entry {
    pub owner: i64,
    pub name: String,
    pub failed: bool,
    pub slot: Option<(usize,f64,f32)>,
    pub fade: Option<f64>,
    pub deadline: Option<f64>,
    pub paused: Option<f64>,
    pub pointed: bool,
}

#[derive(Default)]
pub(super) struct Strip {
    pub entries: Vec<Entry>,
    offset: f32,
    quiet: f64,
    drag: Option<f32>,
    transition: Option<(f64, f32, bool)>,
    height: f32,
    growth: Option<(f64,f32)>,
}

fn ease(now: f64, start: f64) -> f32 {
    1. - (1. - ((now-start)/0.15).clamp(0.,1.) as f32).powi(3)
}

pub(super) fn show(s: &mut Strip, ui: &mut egui::Ui, rows: &[&Value],
    owners: &[Value], filter_changed: bool) -> Option<usize> {
    if s.entries.is_empty() && s.height==0. { return None; }
    let visible_by_id: std::collections::HashMap<_,_>=rows.iter().enumerate()
        .map(|(pos,row)|(id(row),pos)).collect();
    let active: HashSet<_>=owners.iter().map(id).collect();
    let now = ui.input(|i|i.time);
    let line = ui.spacing().interact_size.y + ui.spacing().item_spacing.y;
    let first = (s.offset/line).floor() as usize;
    let mut removed = 0;
    let mut index = 0;
    let mut positions = Vec::new();
    s.entries.retain_mut(|e| {
        if let Some(start) = e.paused {
            let until = if e.pointed || s.drag.is_some() { now } else { s.quiet.clamp(start,now) };
            if until > start {
                *e.deadline.as_mut().unwrap() += until-start;
                e.paused = Some(until);
            }
        }
        let pos=visible_by_id.get(&e.owner).copied();
        let lost= !filter_changed && !active.contains(&e.owner) && e.deadline.is_some();
        let live = (pos.is_some() || lost) && e.deadline.is_none_or(|end| end > now);
        if live { positions.push(pos); }
        else if index<first { removed+=1; }
        index+=1;
        live
    });
    s.offset = (s.offset-removed as f32*line).max(0.);
    let count = positions.len();
    let open = count>0;
    let visible = count.min(3) as f32*line;
    let (start,from,_) = *s.transition.get_or_insert((now,0.,false));
    let fraction = 1. - ease(now,start);
    let was_open = s.transition.unwrap().2;
    let mut opacity = if was_open { 1.-(1.-from)*fraction } else { from*fraction };
    if open != was_open {
        s.transition = Some((now,opacity,open));
        ui.ctx().request_repaint();
    }
    if open {
        if was_open && !filter_changed && s.height != visible {
            s.growth=Some((now,s.height));
        } else if !was_open || s.height > visible {
            s.growth=None;
        }
        s.height=visible;
    }
    let mut height=s.height;
    if let Some((at,from))=s.growth {
        let t=ease(now,at);
        height=from+(s.height-from)*t;
        if t<1. { ui.ctx().request_repaint(); } else { s.growth=None; }
    }
    if !open && opacity<=0. { *s=Strip::default(); return None; }
    if opacity!=(if open {1.} else {0.}) { ui.ctx().request_repaint(); }
    // The first painted row starts its own clock, including during expansion.
    opacity=opacity.max(0.01);
    let (area,_) = ui.allocate_exact_size(egui::vec2(ui.available_width(),height*opacity),egui::Sense::hover());
    if !open { return None; }
    let clip=area.intersect(ui.clip_rect());
    let max=(count.saturating_sub(3)) as f32*line;
    s.offset=s.offset.min(max);
    let right=area.right()-14.;
    if max>0. {
        if ui.rect_contains_pointer(clip) {
            ui.input_mut(|i| {
                let dy=i.smooth_scroll_delta.y;
                let requested=s.offset-dy;
                let next=requested.clamp(0.,max);
                if next!=s.offset {
                    i.smooth_scroll_delta.y=next-requested;
                    s.offset=next;
                    if i.raw_scroll_delta.y!=0. { s.quiet=now+0.3; }
                }
            });
        }
        let h=area.height();
        let length=(h*3./count as f32).max(32.).min(h);
        let track=h-length;
        let top=area.top()+track*s.offset/max;
        let grip=egui::Rect::from_min_size(egui::pos2(right,top),egui::vec2(14.,length));
        let response=ui.interact(grip,ui.id().with("notice-thumb"),egui::Sense::drag());
        if response.drag_started() { s.drag=Some(s.offset); }
        if let Some(base)=s.drag {
            if response.dragged() && track>0. {
                s.offset=(base+response.drag_delta().y*max/track).clamp(0.,max);
                s.drag=Some(s.offset);
            } else { s.drag=None; }
        }
        let active=response.hovered() || response.dragged();
        let width=if active {8.} else {5.};
        let ink=ui.visuals().text_color().gamma_multiply(if active {0.65} else {0.35});
        ui.painter().with_clip_rect(clip).rect_filled(grip.shrink2(egui::vec2((14.-width)/2.,0.)),4.,ink);
    } else { s.drag=None; }

    if now<s.quiet { ui.ctx().request_repaint_after(Duration::from_secs_f64(s.quiet-now)); }
    let mut target=None;
    let mut content=ui.new_child(egui::UiBuilder::new().max_rect(area));
    content.set_clip_rect(clip);
    content.set_opacity(opacity);
    let present=crate::theme::pointer_present(&mut content);
    for (i,(entry,pos)) in s.entries.iter_mut().zip(positions).enumerate() {
        // Do not animate across a scroll anchor or create duplicate hit areas.
        let mut y=area.top()+i as f32*line-s.offset;
        if let Some((old,_,_))=entry.slot && old!=i {
            let delta=if first==0 && s.offset==0. && max==0. {
                old.saturating_sub(i) as f32*line
            } else {0.};
            entry.slot=Some((i,now,delta));
        }
        // The strip already fades its initial rows together. Only subsequent
        // arrivals animate separately, starting with their layout expansion.
        if entry.slot.is_none() && was_open && i<3 {
            entry.fade=Some(now);
        }
        let (_,start,delta)=*entry.slot.get_or_insert((i,now,0.));
        let shift=delta*(1.-ease(now,start));
        if shift>0. { ui.ctx().request_repaint(); y+=shift; }
        let row=egui::Rect::from_min_max(egui::pos2(area.left(),y),egui::pos2(right,y+line-ui.spacing().item_spacing.y));
        let mut hover=false;
        if row.intersect(clip).is_positive() {
            let title = if entry.failed {
                "该画师暂不可定位".to_owned()
            } else {
                format!("{}已加入",entry.name)
            };
            let button=content.push_id(entry.owner, |ui| {
                if let Some(start)=entry.fade {
                    let t=ease(now,start);
                    ui.multiply_opacity(t.max(0.01));
                    if t<1. { ui.ctx().request_repaint(); }
                }
                let response=ui.put(row,egui::Button::new(&title).truncate());
                if ui.painter().layout_no_wrap(title.clone(),egui::TextStyle::Button.resolve(ui.style()),
                    ui.visuals().text_color()).size().x>row.width()-2.*ui.spacing().button_padding.x {
                    response.on_hover_text(title)
                } else { response }
            }).inner;
            hover=present && button.hovered();
            if button.clicked() {
                if pos.is_some() {
                    target=pos;
                } else {
                    entry.failed=true;
                    ui.ctx().request_repaint();
                }
            }
            entry.deadline.get_or_insert(now+5.);
        }
        let pause=hover || now<s.quiet || s.drag.is_some();
        entry.pointed=hover;
        entry.paused=if pause && entry.deadline.is_some() { Some(now) } else { None };
        if let Some(end)=entry.deadline {
            if !pause { ui.ctx().request_repaint_after(Duration::from_secs_f64((end-now).max(0.))); }
        }
    }
    if let Some(p)=target {
        let at=s.entries.iter().position(|e|e.owner==id(rows[p])).unwrap();
        if at<first { s.offset=(s.offset-line).max(0.); }
        s.entries.remove(at);
        ui.ctx().request_repaint();
    }
    target
}
