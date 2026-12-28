use super::*;

fn formatted(n: i64) -> String {
    let digits=n.to_string();
    let mut result=String::new();
    for (i,c) in digits.chars().enumerate() {
        if i>0 && (digits.len()-i)%3==0 { result.push(','); }
        result.push(c);
    }
    result
}

pub(super) fn show(ui: &mut egui::Ui, values: &Value, highlights: [f64;3]) {
    ui.strong("当前批次总览");
    let width=ui.available_width();
    let stacked=width<470.;
    let height=ui.text_style_height(&egui::TextStyle::Body)*2.+16.;
    let (area,_)=ui.allocate_exact_size(egui::vec2(width,if stacked {height*3.} else {height}),egui::Sense::hover());
    let paint=ui.painter();
    let ink=ui.visuals().text_color();
    let stroke=|opacity| egui::Stroke::new(1_f32,ink.linear_multiply(opacity));
    paint.rect_stroke(area,ui.visuals().widgets.noninteractive.corner_radius,stroke(0.36),egui::StrokeKind::Inside);
    let now=ui.input(|i|i.time);
    for (i,label) in ["新收录图片页","完整收录作品","部分收录作品"].iter().enumerate() {
        let size=egui::vec2(if stacked {width} else {width/3.},height);
        let step=if stacked {egui::vec2(0.,height)} else {egui::vec2(size.x,0.)};
        let cell=egui::Rect::from_min_size(area.min+step*i as f32,size);
        if i>0 {
            paint.line_segment([cell.min,if stacked {cell.right_top()} else {cell.left_bottom()}],stroke(0.18));
        }
        let text=values[i].as_i64().map(|n|format!("{} {}",formatted(n),if i==0 {"页"} else {"个"}));
        let mut font=egui::TextStyle::Heading.resolve(ui.style());
        let value=text.as_deref().unwrap_or("待核实");
        let natural=paint.layout_no_wrap(value.into(),font.clone(),ink).size().x;
        font.size*=((size.x-6.)/natural).clamp(0.65,1.);
        let color=if highlights[i]>now {
            ui.ctx().request_repaint_after(Duration::from_secs_f64(highlights[i]-now));
            ui.visuals().hyperlink_color
        } else if text.is_some() {ink} else {ui.visuals().weak_text_color()};
        let center=cell.center();
        let mut job=egui::text::LayoutJob::default();
        job.wrap.max_rows=1;
        if let Some((number,unit))=value.split_once(' ') {
            let small=egui::FontId::new(font.size*0.78,font.family.clone());
            job.append(number,0.,egui::TextFormat::simple(font,color));
            job.append(&format!(" {unit}"),0.,egui::TextFormat::simple(small,color));
        } else {
            job.append(value,0.,egui::TextFormat::simple(font,color));
        }
        let galley=paint.layout_job(job);
        let origin=center-egui::vec2(0.,height*0.2)-galley.size()/2.;
        paint.galley(origin,galley,color);
        paint.text(center+egui::vec2(0.,height*0.23),egui::Align2::CENTER_CENTER,*label,
            egui::TextStyle::Body.resolve(ui.style()),ink);
    }
}
