//! Drive real egui frames. Only painted text, clip rectangles, strokes and
//! pointer outcomes are observations. Time is supplied via RawInput.
use super::*;
use egui::{Event, Pos2, Rect, Shape, vec2};

#[derive(Default)]
pub(super) struct Paint {
    labels: Vec<(String,Rect,egui::Color32)>,
    pub(super) lines: Vec<([Pos2;2],egui::Stroke)>,
    pub(super) boxes: Vec<egui::epaint::RectShape>,
}

impl Paint {
    pub(super) fn rect(&self, label: &str) -> Rect {
        self.labels.iter().find(|x|x.0==label).unwrap_or_else(||panic!("missing {label}: {:?}",self.labels)).1
    }
    pub(super) fn absent(&self,label:&str) {
        assert!(!self.labels.iter().any(|x|x.0==label),"unexpected {label}");
    }
    fn color(&self,label:&str) -> egui::Color32 {
        self.labels.iter().find(|x|x.0==label).unwrap().2
    }
    fn thumb(&self,width:f32) -> Option<Rect> {
        self.boxes.iter().find(|b|b.rect.width()==width && b.rect.height()>10.).map(|b|b.rect)
    }
}

fn collect(out:&mut Paint, clip:Rect, shape:&Shape) {
    match shape {
        Shape::Text(t) => {
            let hit=t.visual_bounding_rect().intersect(clip);
            if hit.is_positive() {
                out.labels.push((t.galley.text().into(),hit,t.override_text_color.unwrap_or(t.fallback_color)));
            }
        }
        Shape::Vec(v)=>for s in v {collect(out,clip,s);},
        Shape::LineSegment {points,stroke}=>out.lines.push((*points,*stroke)),
        Shape::Rect(r)=>out.boxes.push(r.clone()),
        _=>{}
    }
}

pub(super) fn draw(ctx:&egui::Context, time:f64, width:f32, events:Vec<Event>,mut view:impl FnMut(&mut egui::Ui))->Paint {
    let focused=!events.iter().any(|e|matches!(e,Event::WindowFocused(false)));
    let input=egui::RawInput {time:Some(time),events,focused,
        screen_rect:Some(Rect::from_min_size(Pos2::ZERO,vec2(width,1600.))),..Default::default()};
    let frame=ctx.run(input,|ctx| {egui::CentralPanel::default().show(ctx,|ui|view(ui));});
    let mut out=Paint::default();
    for item in frame.shapes {collect(&mut out,item.clip_rect,&item.shape);}
    out
}

pub(super) fn pointer(pos:Pos2,pressed:bool)->Event {
    Event::PointerButton {pos,button:egui::PointerButton::Primary,pressed,modifiers:Default::default()}
}

fn batch(ids:&[i64])->Value {
    let owners=ids.iter().map(|&n|json!({"id":n,"name":format!("Owner {n}"),"first":n,
        "sites":[if n%2==0 {"Y"} else {"D"}],"names":[format!("Alias{n}")],
        "accounts":format!("P:{}",100+n)})).collect::<Vec<_>>();
    json!({"batch":"private-id","owners":owners,"metrics":[null,12345,2]})
}

// @state-holder view
#[derive(Default)]
struct Screen {
    view:View,
    ctx:egui::Context,
    width:f32,
}
impl Screen {
    fn new()->Self {
        let mut s=Self {width:680.,..Default::default()};
        s.view.update(batch(&[]),0.);
        s.frame(0.);
        s
    }
    fn input(&mut self,t:f64,events:Vec<Event>)->Paint {
        draw(&self.ctx,t,self.width,events,|ui|self.view.show(ui))
    }
    fn frame(&mut self,t:f64)->Paint {self.input(t,vec![])}
    fn click(&mut self,t:f64,label:&str)->Paint {
        let p=self.frame(t).rect(label).center();
        self.input(t,vec![Event::PointerMoved(p),pointer(p,true)]);
        self.input(t,vec![pointer(p,false)]);
        self.input(t,vec![Event::PointerGone])
    }
    fn arrive(&mut self,t:f64,ids:&[i64])->Paint {
        self.view.update(batch(ids),t);
        self.frame(t);
        self.frame(t+0.16)
    }
}

#[test]
fn delayed_paint_and_distinct_clocks() {
    let mut s=Screen::new();
    s.view.update(batch(&[1]),0.2);
    s.frame(2.);
    s.frame(2.2);
    let p=s.arrive(4.,&[2,1]);
    assert!(p.rect("Owner 1已加入").bottom()<p.rect("Owner 2已加入").top());
    s.frame(6.99).rect("Owner 1已加入");
    let p=s.frame(7.01);
    p.absent("Owner 1已加入");
    p.rect("Owner 2已加入");
    s.frame(9.15).rect("Owner 2已加入");
    s.frame(9.17).absent("Owner 2已加入");
    s.arrive(10.,&[1,2]).absent("Owner 1已加入");
}

#[test]
fn hover_only_freezes_one_remainder() {
    let mut s=Screen::new();
    let a=s.arrive(1.,&[1,2]).rect("Owner 1已加入").center();
    s.input(4.,vec![Event::PointerMoved(a)]);
    let p=s.frame(8.);
    p.rect("Owner 1已加入");
    p.absent("Owner 2已加入");
    s.input(9.,vec![Event::PointerGone]);
    s.frame(10.98).rect("Owner 1已加入");
    s.frame(11.02).absent("Owner 1已加入");
}

#[test]
fn click_locates_only_its_owner_and_keeps_filters() {
    let mut s=Screen::new();
    s.click(0.3,"Y");
    let p=s.arrive(1.,&[3,2,4]);
    p.absent("Owner 3已加入");
    let p=s.click(2.,"Owner 2已加入");
    p.absent("Owner 2已加入");
    p.rect("Owner 4已加入");
    p.rect("已选 1 个来源");
    p.absent("YID");
    let p=s.click(3.,"全部来源");
    p.rect("Owner 3");
    p.absent("Owner 3已加入");
    s.click(4.,"D").absent("Owner 4已加入");
    s.click(4.5,"全部来源").absent("Owner 4已加入");
}

#[test]
fn missing_target_and_away_events_never_replay() {
    let mut s=Screen::new();
    s.arrive(1.,&[1,2]);
    let p=s.arrive(2.,&[2]);
    p.rect("Owner 1已加入");
    let p=s.click(2.3,"Owner 1已加入");
    p.rect("该画师暂不可定位");
    p.rect("Owner 2已加入");
    s.view.leave();
    let p=s.frame(3.);
    p.rect("正在加载抓取成果");
    p.absent("Owner 2已加入");
    let p=s.arrive(4.,&[2,3]);
    for n in [2,3] {
        p.rect(&format!("Owner {n}"));
        p.absent(&format!("Owner {n}已加入"));
    }
}

#[test]
fn inline_cap_and_ease_out() {
    let mut s=Screen::new();
    s.view.leave();
    s.arrive(0.1,&[1]);
    let y=|p:Paint|p.rect("Owner 1").top();
    let base=y(s.frame(0.5));
    s.view.update(batch(&[1,2,3,4,5,6,7]),1.);
    s.frame(1.);
    let mid=y(s.frame(1.075));
    let p=s.frame(1.16);
    let end=p.rect("Owner 1").top();
    assert!(mid>base+(end-base)*0.5 && mid<end);
    assert!(p.rect("Y").bottom()<p.rect("Owner 2已加入").top());
    assert!(p.rect("Owner 4已加入").bottom()<end);
    p.absent("Owner 5已加入");
    p.absent("关闭");
    p.absent("关闭全部");
    assert!(p.thumb(5.).unwrap().height()>=32.);
    s.click(1.8,"Owner 3已加入");
    let p=s.click(2.,"D");
    assert!(p.thumb(5.).is_none());
    let two=y(p);
    assert!(base<two && two<end);
    s.click(2.5,"Owner 5已加入");
    s.click(3.,"Owner 7已加入");
    s.frame(3.);
    let mid=y(s.frame(3.075));
    assert!(mid>base && mid<base+(two-base)*0.5);
    assert!((y(s.frame(3.16))-base).abs()<1.);
}

#[test]
fn drag_hit_band_no_track_jump_and_append() {
    let mut s=Screen::new();
    let ids=(1..=12).collect::<Vec<_>>();
    let p=s.arrive(1.,&ids);
    let thumb=p.thumb(5.).unwrap();
    let blank=thumb.center_bottom()+vec2(0.,8.);
    s.input(1.2,vec![Event::PointerMoved(blank),pointer(blank,true)]);
    s.input(1.3,vec![pointer(blank,false)]).rect("Owner 1已加入");
    let edge=thumb.center()+vec2(-6.,0.);
    let p=s.input(1.4,vec![Event::PointerMoved(edge)]);
    assert_eq!(p.thumb(8.).unwrap().height(),thumb.height());
    s.input(2.,vec![pointer(edge,true)]);
    let down=edge+vec2(0.,50.);
    let p=s.input(2.1,vec![Event::PointerMoved(down)]);
    p.absent("Owner 1已加入");
    let p=s.frame(8.);
    p.rect("Owner 12已加入");
    s.input(8.1,vec![pointer(down,false)]);
    s.input(8.2,vec![Event::PointerGone]);
    let p=s.arrive(8.3,&(1..=13).collect::<Vec<_>>());
    p.rect("Owner 12已加入");
    p.absent("Owner 13已加入");
    p.absent("YID");
}

#[test]
fn search_intersection_and_group_memory() {
    let mut s=Screen::new();
    s.arrive(1.,&[1,2,3]);
    s.click(1.3,"Owner 2").rect("YID");
    s.click(1.4,"Owner 1").rect("DID");
    s.click(1.5,"画师名 / 别名 / UID");
    let p=s.input(2.,vec![Event::Paste("Alias2 102".into())]);
    p.rect("Owner 2");
    p.absent("Owner 1");
    p.absent("DID");
    p.rect("12,345 个");
    let p=s.click(3.,"D");
    p.rect("本批次没有匹配的画师");
    p.absent("Owner 2");
    let p=s.click(3.5,"清空搜索");
    p.rect("DID");
    p.absent("YID");
    let p=s.click(4.,"全部来源");
    p.rect("YID");
    p.rect("DID");
    p.absent("匹配 3 位");
}

#[test]
fn overview_geometry_and_theme() {
    let mut s=Screen::new();
    s.arrive(1.,&[1]);
    for width in [660.,350.] {
        s.width=width;
        let mut colors=vec![];
        for style in [egui::Visuals::dark(),egui::Visuals::light()] {
            s.ctx.set_visuals(style);
            let p=s.frame(2.);
            p.absent("private-id");
            p.absent("最近核实");
            let titles=["新收录图片页","完整收录作品","部分收录作品"].map(|l|p.rect(l));
            for (i,v) in ["待核实","12,345 个","2 个"].iter().enumerate() {
                let r=p.rect(v);
                assert!(r.bottom()<=titles[i].top()+2.);
                assert!((r.center().x-titles[i].center().x).abs()<3.);
            }
            let frame=p.boxes.iter().find(|b|b.stroke.width>0. && b.rect.contains(titles[0].center())
                && b.rect.contains(titles[2].center())).unwrap();
            let lines=p.lines.iter().filter(|(points,_)|frame.rect.contains(points[0])
                && frame.rect.contains(points[1])).collect::<Vec<_>>();
            assert_eq!(lines.len(),2);
            assert!(frame.corner_radius.nw>0);
            for (pts,stroke) in lines {
                assert_eq!(stroke.width,1.);
                assert!(stroke.color.a()<frame.stroke.color.a());
                assert_eq!(pts[0].x==pts[1].x,width>470.);
            }
            colors.push(frame.stroke.color);
            let centers=titles.map(|r|if width>470. {r.center().x} else {r.center().y});
            assert!((centers[1]*2.-centers[0]-centers[2]).abs()<3.);
        }
        assert_ne!(colors[0],colors[1]);
    }
}

#[test]
fn verified_change_highlights_once_per_card() {
    let mut s=Screen::new();
    let base=s.frame(0.5).color("2 个");
    for (t,n,lit) in [(1.,3,true),(1.1,4,true),(1.16,4,false),(1.2,5,true),(1.36,5,false)] {
        let mut data=batch(&[]);
        data["metrics"][2]=json!(n);
        s.view.update(data,t);
        let p=s.frame(t);
        assert_eq!(p.color(&format!("{n} 个"))!=base,lit);
        assert_eq!(p.color("12,345 个"),base);
    }
    let mut next=batch(&[]);
    next["batch"]=json!("replacement");
    s.view.update(next,2.);
    assert_eq!(s.frame(2.).color("2 个"),base);
}

fn wheel(pos:Pos2,dy:f32)->Vec<Event> {
    vec![Event::PointerMoved(pos),Event::MouseWheel {
        unit:egui::MouseWheelUnit::Point,delta:vec2(0.,dy),modifiers:Default::default()
    }]
}

#[test]
fn wheel_quiet_period_renews_without_resetting_clocks() {
    let mut s=Screen::new();
    let p=s.arrive(1.,&[1,2,3,4,5,6]);
    let at=p.rect("Owner 2已加入").center();
    let p=s.input(4.,wheel(at,-4.));
    assert!(p.rect("Owner 1已加入").top()<at.y);
    s.input(4.2,wheel(at,-4.));
    s.input(4.25,vec![Event::PointerGone]);
    s.frame(6.45).rect("Owner 1已加入");
    s.frame(6.52).absent("Owner 1已加入");
    s.frame(6.70);
    s.frame(6.88);
    let p=s.frame(6.92);
    p.rect("Owner 5已加入");
    p.absent("Owner 2已加入");
}

#[test]
fn wheel_at_limit_chains_but_interior_keeps_toolbar() {
    let mut s=Screen::new();
    let p=s.arrive(1.,&(1..=20).collect::<Vec<_>>());
    let at=p.rect("Owner 2已加入").center();
    s.input(1.3,wheel(at,-4.));
    let p=s.frame(1.4);
    p.rect("清空搜索");
    p.rect("抓取来源");
    let p=s.input(1.5,wheel(at,6.));
    p.rect("Owner 1已加入");
    let grip=p.thumb(5.).unwrap().center();
    s.input(1.51,vec![Event::PointerMoved(grip),pointer(grip,true)]);
    let bottom=grip+vec2(0.,48.);
    s.input(1.52,vec![Event::PointerMoved(bottom)]);
    s.input(1.53,vec![pointer(bottom,false)]);
    let p=s.input(1.54,vec![Event::PointerGone]);
    let at=p.rect("Owner 19已加入").center();
    s.input(1.6,wheel(at,-5.));
    let p=s.frame(1.7);
    p.absent("清空搜索");
    p.absent("抓取来源");
    p.rect("Owner 19已加入");
    let outside=p.rect("Owner 5").center();
    s.input(1.8,wheel(outside,5.));
    let p=s.frame(1.9);
    p.rect("抓取来源");
    p.rect("清空搜索");
    p.rect("Owner 19已加入");
}

#[test]
fn filtered_arrival_uses_all_terms_and_exact_account() {
    let mut s=Screen::new();
    s.click(0.1,"画师名 / 别名 / UID");
    s.input(0.2,vec![Event::Paste("Alias2 P/102".into())]);
    s.click(0.3,"Y");
    let p=s.arrive(1.,&[2,20,21,22]);
    p.rect("Owner 2已加入");
    p.absent("Owner 20已加入");
    p.absent("Owner 21已加入");
    p.absent("Owner 22已加入");
    let p=s.click(1.3,"Owner 2已加入");
    p.rect("Alias2 P/102");
    p.rect("已选 1 个来源");
    p.absent("Owner 22");
    let p=s.click(1.4,"清空搜索");
    p.rect("Owner 22");
    p.absent("Owner 22已加入");
    p.absent("Owner 21");
    s.click(1.6,"画师名 / 别名 / UID");
    let p=s.input(1.7,vec![Event::Paste("P/10".into())]);
    p.rect("本批次没有匹配的画师");
    p.absent("Owner 2");
}

#[test]
fn paging_and_identity_on_return() {
    let mut s=Screen::new();
    s.view.leave();
    let ids=(1..=42).collect::<Vec<_>>();
    s.arrive(0.2,&ids);
    let p=s.click(1.,"2");
    p.rect("Owner 21");
    p.absent("Owner 1");
    s.view.leave();
    s.frame(1.2).rect("正在加载抓取成果");
    let p=s.arrive(1.5,&ids[1..]);
    p.rect("Owner 21");
    p.absent("Owner 22");
    p.absent("Owner 2已加入");
    s.click(2.,"2");
    s.view.leave();
    let p=s.arrive(2.5,&ids[..20]);
    p.rect("Owner 20");
    p.absent("Owner 22");
    p.absent("2");
    s.view.leave();
    let p=s.arrive(3.,&[]);
    p.rect("本批次没有匹配的画师");
    p.absent("Owner 20");
}

#[test]
fn insertion_preserves_reader_until_explicit_jump() {
    let mut s=Screen::new();
    s.view.leave();
    s.arrive(0.1,&(1..=20).collect::<Vec<_>>());
    s.click(0.5,"Owner 1").rect("DID");
    let p=s.arrive(1.,&(1..=22).collect::<Vec<_>>());
    p.rect("Owner 21已加入");
    p.rect("Owner 22已加入");
    p.absent("Owner 21");
    p.rect("DID");
    let p=s.click(1.5,"Owner 22已加入");
    p.rect("Owner 22");
    p.absent("Owner 22已加入");
    p.rect("Owner 21已加入");
    p.absent("Owner 1");
    s.click(2.,"1").absent("DID");
}

#[test]
fn controls_wrap_before_groups_without_artist_badges() {
    let mut s=Screen::new();
    s.view.leave();
    let mut data=batch(&[1]);
    let sites=r275_lab::SITES.lines().filter_map(|s|s.split_once('\t').map(|v|v.0)).collect::<Vec<_>>();
    data["owners"][0]["sites"]=json!(sites);
    s.view.update(data,1.);
    for width in [680.,240.] {
        s.width=width;
        s.frame(1.1);
        let p=s.frame(1.2);
        assert!(p.rect("清空搜索").bottom()<p.rect("抓取来源").top());
        assert!(p.rect("抓取来源").right()<p.rect("全部来源").left());
        for site in &sites {
            let r=p.rect(site);
            assert!(r.left()>=0. && r.right()<width);
            assert!(r.top()>p.rect("抓取来源").bottom() && r.bottom()<p.rect("Owner 1").top());
        }
        if width<300. {assert!(p.rect(sites.last().unwrap()).top()>p.rect("Y").top());}
        assert!(!p.labels.iter().any(|(name,_,_)|name.contains("位画师") || name.contains("匹配 1")));
    }
    s.click(2.,"Y");
    let p=s.click(2.2,"P");
    p.rect("已选 2 个来源");
    p.rect("12,345 个");
    p.absent("已选 3 个来源");
}

#[test]
fn long_name_single_row_and_hover_reveal() {
    let mut s=Screen::new();
    s.width=340.;
    let mut data=batch(&[1,2]);
    let name="VeryLongOwnerName".repeat(5);
    data["owners"][0]["name"]=json!(name);
    s.view.update(data,1.);
    s.frame(1.);
    let title=format!("{name}已加入");
    let p=s.frame(1.3);
    let row=p.rect(&title);
    assert!(row.height()<28. && row.bottom()<p.rect("Owner 2已加入").top());
    s.input(1.4,vec![Event::PointerMoved(row.center())]);
    s.frame(2.1);
    let p=s.frame(2.4);
    assert!(p.labels.iter().filter(|x|x.0==title).count()>=2);
    s.click(3.,&title);
    let p=s.frame(3.6);
    p.absent(&title);
    p.rect("Owner 2已加入");
}

#[test]
fn expiration_above_reader_and_successor_keep_anchor() {
    let mut s=Screen::new();
    s.arrive(1.,&[1,2,3]);
    let p=s.arrive(3.,&(1..=12).collect::<Vec<_>>());
    let thumb=p.thumb(5.).unwrap();
    let row=p.rect("Owner 2已加入").center().y-p.rect("Owner 1已加入").center().y;
    let travel=(row*3.-thumb.height())/3.+0.1;
    let start=thumb.center();
    let end=start+vec2(0.,travel);
    s.input(3.3,vec![Event::PointerMoved(start),pointer(start,true)]);
    s.input(3.4,vec![Event::PointerMoved(end)]);
    s.input(3.5,vec![pointer(end,false)]);
    let p=s.input(3.6,vec![Event::PointerGone]);
    let anchor=p.rect("Owner 4已加入").center().y;
    p.absent("Owner 1已加入");
    let p=s.frame(6.6);
    assert!((p.rect("Owner 4已加入").center().y-anchor).abs()<2.);
    s.click(7.,"Owner 4已加入");
    let p=s.frame(7.17);
    assert!((p.rect("Owner 5已加入").center().y-anchor).abs()<2.);
    p.absent("Owner 4已加入");
    p.rect("Owner 4");
}

#[test]
fn fresh_data_does_not_force_expansion_or_replay() {
    let mut s=Screen::new();
    s.view.leave();
    s.arrive(0.1,&[1,2]);
    s.click(0.2,"画师名 / 别名 / UID");
    s.input(0.25,vec![Event::Paste("Alias1 101".into())]);
    s.click(0.3,"Y");
    s.click(0.32,"D");
    s.click(0.4,"Owner 1");
    let mut data=batch(&[1,2]);
    data["owners"][0]["sites"]=json!(["Y","P"]);
    s.view.update(data,1.);
    let p=s.frame(1.);
    p.rect("YID");
    p.rect("PID");
    p.rect("Alias1 101");
    p.rect("已选 2 个来源");
    p.absent("手动更新");
    p.absent("DID");
    p.absent("Owner 1已加入");
    let p=s.click(1.2,"Owner 1");
    p.absent("YID");
    p.absent("PID");
    p.absent("Owner 2");
    s.click(1.4,"清空搜索").rect("Owner 2");
}

#[test]
fn no_uid_or_name_cross_owner_fallback() {
    let mut s=Screen::new();
    s.view.leave();
    s.arrive(0.1,&[1,2]);
    s.click(0.4,"画师名 / 别名 / UID");
    let p=s.input(0.5,vec![Event::Paste("Alias1 P/102".into())]);
    p.rect("本批次没有匹配的画师");
    p.absent("Owner 1");
    p.absent("Owner 2");
    let p=s.click(0.8,"清空搜索");
    p.rect("Owner 1");
    p.rect("Owner 2");
    p.absent("DID");
    p.absent("YID");
}

#[test]
fn focus_loss_clears_even_paused_entries_without_resetting_filters() {
    let mut s=Screen::new();
    s.click(0.1,"Y");
    let p=s.arrive(1.,&[1,2,4,6,8]);
    let at=p.rect("Owner 2已加入").center();
    s.input(1.4,vec![Event::PointerMoved(at)]);
    s.input(1.6,wheel(at,-3.));
    let p=s.input(1.7,vec![Event::WindowFocused(false)]);
    p.absent("Owner 2已加入");
    let p=s.input(1.8,vec![Event::WindowFocused(true),Event::PointerGone]);
    p.rect("已选 1 个来源");
    p.rect("Owner 2");
    p.absent("Owner 1");
    p.absent("Owner 4已加入");
    s.arrive(2.,&[1,2,4,6,8,10]).rect("Owner 10已加入");
}

mod more;
