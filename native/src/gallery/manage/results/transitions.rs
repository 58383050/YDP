//! Measure actual painted bounds and physical input outcomes.
use super::{
    behavior::{draw, pointer},
    *,
};
use egui::Event;

fn data(n: i64) -> Value {
    let rows = (1..=n)
        .map(|id| {
            json!({"id":id,"name":format!("Artist {id}"),
        "names":[],"sites":["Y"],"first":id})
        })
        .collect::<Vec<_>>();
    json!({"batch":"observed","owners":rows,"metrics":[null,0,0]})
}

#[test]
fn addition_grows_inline_without_recentring_the_first_label_or_resetting_its_clock() {
    let ctx = egui::Context::default();
    let mut page = View::default();
    let frame = |page: &mut View, t| draw(&ctx, t, 540., vec![], |ui| page.show(ui));
    page.update(data(0), 0.);
    frame(&mut page, 0.);
    page.update(data(1), 1.);
    frame(&mut page, 1.);
    let first = frame(&mut page, 1.2);
    let x = first.rect("Artist 1已加入").center().x;
    let before = first.rect("Artist 1").top();
    page.update(data(2), 2.);
    frame(&mut page, 2.);
    let mid = frame(&mut page, 2.075).rect("Artist 1").top();
    let after = frame(&mut page, 2.16).rect("Artist 1").top();
    assert!(before < mid && mid < after && mid - before > after - mid);
    page.update(data(4), 3.);
    frame(&mut page, 3.);
    let full = frame(&mut page, 3.16);
    assert!((full.rect("Artist 1已加入").center().x - x).abs() < 1.);
    full.absent("Artist 4已加入");
    frame(&mut page, 5.99).rect("Artist 1已加入");
    let end = frame(&mut page, 6.01);
    end.absent("Artist 1已加入");
    end.rect("Artist 2已加入");
}

#[test]
fn removing_the_first_row_invalidates_it_before_the_survivor_finishes_moving() {
    let ctx = egui::Context::default();
    let mut page = View::default();
    page.update(data(0), 0.);
    page.update(data(2), 1.);
    let mut frame = |t, events| draw(&ctx, t, 500., events, |ui| page.show(ui));
    frame(1., vec![]);
    let painted = frame(1.2, vec![]);
    let top = painted.rect("Artist 1已加入").center();
    let bottom = painted.rect("Artist 2已加入").center().y;
    frame(2., vec![Event::PointerMoved(top), pointer(top, true)]);
    frame(2.01, vec![pointer(top, false)]);
    let start = frame(2.02, vec![Event::PointerGone]);
    start.absent("Artist 1已加入");
    let mid = frame(2.095, vec![]).rect("Artist 2已加入").center().y;
    assert!(top.y < mid && mid < bottom);
    let end = frame(2.18, vec![]);
    assert!((end.rect("Artist 2已加入").center().y - top.y).abs() < 1.);
    end.absent("YID");
}

fn background(frame: &super::behavior::Paint, title: &str) -> (egui::Rect, egui::Color32) {
    let at = frame.rect(title).center();
    frame
        .boxes
        .iter()
        .filter(|b| b.rect.contains(at) && b.fill != egui::Color32::TRANSPARENT)
        .min_by(|a, b| a.rect.area().total_cmp(&b.rect.area()))
        .map(|b| (b.rect, b.fill))
        .unwrap()
}

#[test]
fn hover_changes_only_the_pointed_background_and_the_fourth_row_never_steals_width() {
    for dark in [true, false] {
        let ctx = egui::Context::default();
        ctx.set_visuals(if dark {
            egui::Visuals::dark()
        } else {
            egui::Visuals::light()
        });
        ctx.style_mut(|s| s.visuals.widgets.hovered.expansion = 0.);
        let mut page = View::default();
        let paint = |page: &mut View, t, events| draw(&ctx, t, 580., events, |ui| page.show(ui));
        let first = "Artist 1已加入";
        let second = "Artist 2已加入";
        page.update(data(0), 0.);
        page.update(data(3), 1.);
        paint(&mut page, 1., vec![]);
        let base = paint(&mut page, 1.2, vec![]);
        let (bounds, fill) = background(&base, first);
        let hover = paint(&mut page, 1.3, vec![Event::PointerMoved(bounds.center())]);
        let (held, tint) = background(&hover, first);
        assert_eq!(held, bounds);
        assert_ne!(tint, fill);
        assert_eq!(background(&base, second), background(&hover, second));
        assert_eq!(base.rect("Artist 1"), hover.rect("Artist 1"));
        let normal = paint(&mut page, 1.4, vec![Event::PointerGone]);
        assert_eq!(background(&normal, first), (bounds, fill));
        let thumb = |p: &super::behavior::Paint| {
            p.boxes
                .iter()
                .find(|b| b.rect.width() == 5. && b.rect.height() >= 32.)
                .map(|b| b.rect)
        };
        assert_eq!(thumb(&normal), None);
        page.update(data(4), 2.);
        let full = paint(&mut page, 2., vec![]);
        assert_eq!(background(&full, first), (bounds, fill));
        let handle = thumb(&full).unwrap();
        assert!((handle.center().x - bounds.right() - 7.).abs() <= 1.);
        full.absent("Artist 4已加入");
        let gone = paint(&mut page, 6.1, vec![]);
        gone.absent(first);
        assert_eq!(thumb(&gone), None);
    }
}

#[test]
fn overview_scrolls_out_of_view_without_a_sticky_duplicate() {
    let ctx = egui::Context::default();
    let mut page = View::default();
    page.update(data(20), 0.);
    let mut frame = |t, dy| {
        draw(
            &ctx,
            t,
            620.,
            vec![
                Event::PointerMoved(egui::pos2(120., 125.)),
                Event::MouseWheel {
                    unit: egui::MouseWheelUnit::Point,
                    delta: egui::vec2(0., dy),
                    modifiers: Default::default(),
                },
            ],
            |ui| {
                egui::ScrollArea::vertical()
                    .max_height(260.)
                    .show(ui, |ui| page.show(ui));
            },
        )
    };
    let title = "当前批次总览";
    frame(0., 0.).rect(title);
    for n in 1..=48 {
        frame(n as f64 / 60., -7.);
    }
    let below = frame(1., 0.);
    below.absent(title);
    below.absent("新收录图片页");
    below.absent("抓取来源");
    for n in 1..=80 {
        frame(1. + n as f64 / 60., 7.);
    }
    let top = frame(3., 0.);
    assert!(top.rect(title).bottom() < top.rect("抓取来源").top());
}

#[test]
fn only_the_new_label_fades_and_the_original_deadline_stays_in_force() {
    let ctx = egui::Context::default();
    let mut page = View::default();
    page.update(data(0), 0.);
    page.update(data(1), 1.);
    let frame = |page: &mut View, t| draw(&ctx, t, 580., vec![], |ui| page.show(ui));
    frame(&mut page, 1.);
    frame(&mut page, 1.2);
    page.update(data(2), 2.);
    frame(&mut page, 2.);
    frame(&mut page, 2.04);
    let start = frame(&mut page, 2.05);
    let mid = frame(&mut page, 2.115);
    let end = frame(&mut page, 2.20);
    let alpha = |p: &super::behavior::Paint| background(p, "Artist 2已加入").1.a();
    assert!(alpha(&start) < alpha(&mid) && alpha(&mid) < alpha(&end));
    assert!(alpha(&mid) - alpha(&start) > alpha(&end) - alpha(&mid));
    assert_eq!(
        background(&start, "Artist 1已加入"),
        background(&end, "Artist 1已加入")
    );
    let later = frame(&mut page, 6.01);
    later.absent("Artist 1已加入");
    later.rect("Artist 2已加入");
}
