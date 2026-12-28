use super::*;

pub(super) fn show(
    ui: &mut egui::Ui,
    strip: Rect,
    bg: Color32,
    snap: &mut Option<(f64, f32, f32)>,
    buttons: impl FnOnce(&mut egui::Ui),
) {
    let moving = ui.input(|i| i.pointer.any_down() || i.smooth_scroll_delta.x.abs() > 0.01);
    let now = ui.input(|i| i.time);
    let mut scroll = egui::ScrollArea::horizontal()
        .scroll_bar_visibility(egui::scroll_area::ScrollBarVisibility::AlwaysHidden)
        .show(ui, buttons);
    let offset = scroll.state.offset.x;
    let end = (scroll.content_size.x - strip.width()).max(0.);
    if moving || end <= 0. {
        *snap = None;
    } else {
        let step = 40. + ui.spacing().item_spacing.x;
        let target = if end - offset < step / 2. {
            end
        } else {
            (offset / step).round() * step
        };
        if snap.is_none()
            && (offset - target).abs() > 0.5
            && (ui.style().animation_time == 0. || reduced_motion())
        {
            *snap = None;
            scroll.state.offset.x = target.min(end);
            scroll.state.store(ui.ctx(), scroll.id);
            ui.ctx().request_repaint();
        } else if let Some((start, from, to)) = *snap {
            let t = ((now - start) / 0.15).clamp(0., 1.) as f32;
            scroll.state.offset.x = (from + (to - from) * (1. - (1. - t).powi(3))).clamp(0., end);
            scroll.state.store(ui.ctx(), scroll.id);
            if t >= 1. {
                *snap = None;
            }
            ui.ctx().request_repaint();
        } else if (target - offset).abs() > 0.5 {
            *snap = Some((now, offset, target));
            ui.ctx().request_repaint();
        }
    }
    let remaining = scroll.content_size.x - strip.width() - offset;
    for (x, sign, overflow) in [(strip.left(), 1., offset), (strip.right(), -1., remaining)] {
        if end > 0. && overflow > 1. {
            for i in 0..24 {
                let tint = bg.gamma_multiply(1. - i as f32 / 24.);
                ui.painter().vline(
                    x + sign * (i as f32 + 0.5),
                    strip.y_range(),
                    egui::Stroke::new(1.0f32, tint),
                );
            }
        }
    }
}

#[test]
fn overflow_tracks_real_edges_and_snaps_without_activating_a_button() {
    use egui::{Event, Modifiers, MouseWheelUnit, Shape};
    for bg in [Color32::WHITE, Color32::DARK_GRAY] {
        let ctx = egui::Context::default();
        let mut snap = None;
        let mut paint = |time, width, delta: f32| {
            let mut left = 0.;
            let events = vec![
                Event::PointerMoved(pos2(60., 25.)),
                Event::MouseWheel {
                    unit: MouseWheelUnit::Point,
                    delta: vec2(delta, 0.),
                    modifiers: Modifiers::NONE,
                },
            ];
            let result = ctx.run(
                egui::RawInput {
                    time: Some(time),
                    events,
                    ..Default::default()
                },
                |ctx| {
                    egui::CentralPanel::default().show(ctx, |ui| {
                        let rect = Rect::from_min_size(ui.cursor().min, vec2(width, 40.));
                        ui.scope_builder(egui::UiBuilder::new().max_rect(rect), |ui| {
                            ui.spacing_mut().item_spacing.x = 4.;
                            show(ui, rect, bg, &mut snap, |ui| {
                                ui.horizontal(|ui| {
                                    for n in 0..7 {
                                        let (r, response) = ui.allocate_exact_size(
                                            vec2(40., 40.),
                                            egui::Sense::click(),
                                        );
                                        if n == 0 {
                                            left = r.left() - rect.left();
                                        }
                                        assert!(!response.clicked());
                                    }
                                });
                            });
                        });
                    });
                },
            );
            let mut edges = [false, false];
            for item in result.shapes {
                if let Shape::LineSegment { points, stroke } = item.shape
                    && stroke.color == bg
                {
                    edges[usize::from(points[0].x > width / 2.)] = true;
                }
            }
            (left, edges)
        };
        assert_eq!(paint(0., 400., 0.), (0., [false, false]));
        assert_eq!(paint(1., 132., 0.), (0., [false, true]));
        for n in 0..5 {
            paint(1.05 + n as f64 / 100., 132., -7.);
        }
        let (first, edges) = paint(1.12, 132., 0.);
        assert_eq!(edges, [true, true]);
        assert!(first < -22. && first > -44.);
        paint(1.195, 132., 0.);
        let mid = paint(1.2, 132., 0.).0;
        paint(1.28, 132., 0.);
        let end = paint(1.3, 132., 0.).0;
        assert!((end + 44.).abs() < 1.);
        if reduced_motion() {
            assert_eq!(mid, end);
        } else {
            assert!(first > mid && mid > end && first - mid > mid - end);
        }
        for n in 0..30 {
            paint(2. + n as f64 / 40., 132., -7.);
        }
        assert_eq!(paint(3., 132., 0.).1, [true, false]);
        assert_eq!(paint(4., 400., 0.).1, [false, false]);
    }
}

fn reduced_motion() -> bool {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        SPI_GETCLIENTAREAANIMATION, SystemParametersInfoW,
    };
    let mut enabled = 1i32;
    // SAFETY: SPI_GETCLIENTAREAANIMATION writes one BOOL to the supplied pointer.
    let ok = unsafe {
        SystemParametersInfoW(
            SPI_GETCLIENTAREAANIMATION,
            0,
            std::ptr::addr_of_mut!(enabled).cast(),
            0,
        )
    };
    ok != 0 && enabled == 0
}
