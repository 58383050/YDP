//! 24-point paths in the same coordinate space as the web toolbar.
use eframe::egui::{self, Color32, Pos2, Rect, Shape, Stroke, vec2};

#[derive(Clone, Copy)]
pub(super) enum Icon {
    Search,
    Misc,
    Artists,
    Download,
    Split,
    Theme,
    Full(bool),
    Settings,
    Exit,
    Launch,
    Rotate,
}

pub(super) fn paint(p: &egui::Painter, center: Pos2, icon: Icon, c: Color32) {
    let at = |x: f32, y: f32| center + vec2(x - 12., y - 12.);
    let line = |a, b| {
        p.line_segment([a, b], Stroke::new(2.0f32, c));
    };
    let fill = |x, y, w, h| {
        p.rect_filled(Rect::from_min_size(at(x, y), vec2(w, h)), 0, c);
    };
    let poly = |v| {
        p.add(Shape::convex_polygon(v, c, Stroke::NONE));
    };
    let ring = |x, y, r| {
        p.circle_stroke(at(x, y), r, Stroke::new(2.0f32, c));
    };
    let arc = |start: f32, end: f32| {
        let points = (0..=32)
            .map(|i| center + egui::Vec2::angled(start + (end - start) * i as f32 / 32.) * 9.)
            .collect();
        p.add(Shape::line(points, Stroke::new(2.0f32, c)));
    };
    match icon {
        Icon::Search => {
            ring(10., 10., 4.6);
            line(at(13.5, 13.5), at(19., 19.));
        }
        Icon::Artists => {
            for y in [6., 11., 16.] {
                fill(3., y, 18., 2.);
            }
        }
        Icon::Misc | Icon::Launch => {
            fill(2., 5., 2., 16.);
            fill(2., 19., 18., 2.);
            fill(2., 4., 9., 2.);
            fill(18., 14., 2., 6.);
            if matches!(icon, Icon::Misc) {
                ring(16., 6.5, 3.5);
                line(at(18.5, 9.), at(22., 12.5));
                for x in [5., 10.] {
                    poly(vec![at(x, 17.), at(x + 3.5, 12.5), at(x + 7., 17.)]);
                }
            } else {
                fill(14., 3., 7., 2.);
                fill(19., 3., 2., 7.);
                line(at(8., 16.), at(20., 4.));
            }
        }
        Icon::Download => {
            fill(5., 18., 14., 2.);
            fill(9., 3., 6., 6.);
            poly(vec![at(5., 9.), at(19., 9.), at(12., 16.)]);
        }
        Icon::Split => {
            for y in [4., 18.] {
                fill(3., y, 18., 2.);
            }
            for x in [3., 19.] {
                for y in [4., 14.] {
                    fill(x, y, 2., 6.);
                }
            }
            for d in [-1., 1.] {
                line(at(12. + d, 12.), at(12. + 4. * d, 12.));
                poly(vec![
                    at(12. + 7. * d, 12.),
                    at(12. + 4. * d, 9.),
                    at(12. + 4. * d, 15.),
                ]);
            }
        }
        Icon::Full(active) => {
            for dx in [-1., 1.] {
                for dy in [-1., 1.] {
                    let corner = center + vec2(dx, dy) * if active { 3. } else { 6. };
                    let k = if active { 4. } else { -4. };
                    line(
                        corner + vec2(dx * k, 0.),
                        corner - vec2(dx * k.signum(), 0.),
                    );
                    line(
                        corner + vec2(0., dy * k),
                        corner - vec2(0., dy * k.signum()),
                    );
                }
            }
        }
        Icon::Settings => {
            p.circle_stroke(center, 5.55, Stroke::new(4.1f32, c));
            for i in 0..6 {
                let d = egui::Vec2::angled(std::f32::consts::TAU * i as f32 / 6.0).rot90();
                let side = d.rot90();
                poly(vec![
                    center + d * 6. - side * 3.,
                    center + d * 10. - side * 2.4,
                    center + d * 10. + side * 2.4,
                    center + d * 6. + side * 3.,
                ]);
            }
        }
        Icon::Theme => {
            p.circle_stroke(center, 7., Stroke::new(2.5f32, c));
            for i in 0..8 {
                let d = egui::Vec2::angled(std::f32::consts::FRAC_PI_4 * i as f32);
                poly(vec![
                    center + d * 11.31,
                    center + d * 6.5 + d.rot90() * 4.8,
                    center + d * 6.5 - d.rot90() * 4.8,
                ]);
            }
            poly(
                (0..=16)
                    .map(|i| {
                        center
                            + egui::Vec2::angled(std::f32::consts::PI * (0.5 + i as f32 / 16.)) * 6.
                    })
                    .collect(),
            );
        }
        Icon::Exit => {
            arc(0.72, 5.56);
            fill(10., 11., 9., 2.);
            poly(vec![at(18., 8.), at(22., 12.), at(18., 16.)]);
        }
        Icon::Rotate => {
            arc(-1.57, 3.55);
            poly(vec![at(8., 3.), at(14., 0.), at(14., 6.)]);
            fill(9., 9., 7., 7.);
        }
    }
}
