use super::{icons::Icon, *};
use crate::sample::Card;
use egui::{Align2, CornerRadius, FontId, TextureHandle};

fn badge(p: &egui::Painter, corner: Pos2, label: &str, dark: bool, alignment: Align2) {
    let size = alignment == Align2::LEFT_BOTTOM;
    let color = if dark || size {
        Color32::WHITE
    } else {
        Color32::from_gray(28)
    };
    let mask = if dark || size {
        Color32::from_black_alpha(102)
    } else {
        Color32::from_rgba_premultiplied(102, 102, 102, 102)
    };
    let text = p.layout_no_wrap(
        label.into(),
        FontId::proportional(if size { 14. } else { 12. }),
        color,
    );
    let rect = alignment.anchor_rect(Rect::from_min_size(
        corner,
        vec2(
            text.size().x.ceil() + if size { 16. } else { 8. },
            if size { 21. } else { 22. },
        ),
    ));
    p.rect_filled(
        rect,
        CornerRadius {
            nw: 0,
            ne: 4,
            sw: 4,
            se: 0,
        },
        mask,
    );
    p.galley(rect.center() - text.size() * 0.5, text, color);
}

fn short(site: &str) -> &str {
    match site {
        "TWITTER" => "X",
        "BLUESKY" => "BS",
        "ARTSTATION" => "AS",
        "DEVIANTART" => "DA",
        "BILIBILI" => "B站",
        "WEIBO" => "WB",
        "NEWGROUNDS" => "NG",
        "LOFTER" => "LOF",
        "TUMBLR" => "T",
        "MISSKEY" => "MK",
        "SKEB" => "Skeb",
        "PAWOO" => "PW",
        s => s,
    }
}

pub(super) fn image(
    p: &egui::Painter,
    rect: Rect,
    tex: &TextureHandle,
    horizontal: bool,
    turn: u8,
) {
    let size = tex.size_vec2();
    let scale = rect.size() / size;
    // The rasterizer center-crops to the image plane. For contain, shrink
    // the plane first so only the card background occupies the letterbox.
    let fitted = if horizontal {
        rect.size()
    } else {
        size * scale.min_elem()
    };
    let exact = (rect.size() - fitted).abs().max_elem() < 1.;
    let bounds = if exact {
        rect
    } else {
        Rect::from_center_size(rect.center(), fitted)
    };
    if !exact || turn % 2 == 1 {
        p.rect_filled(rect, 4, Color32::from_gray(220));
    }
    draw_rotated(p, bounds, tex, turn);
}

pub(super) fn draw_rotated(p: &egui::Painter, bounds: Rect, tex: &TextureHandle, turn: u8) {
    let mut mesh = egui::Mesh::with_texture(tex.id());
    mesh.add_rect_with_uv(
        bounds,
        Rect::from_min_max(Pos2::ZERO, Pos2::new(1., 1.)),
        Color32::WHITE,
    );
    for v in &mut mesh.vertices {
        let d = v.pos - bounds.center();
        v.pos = bounds.center()
            + match turn {
                1 => vec2(-d.y, d.x),
                2 => -d,
                3 => vec2(d.y, -d.x),
                _ => d,
            };
    }
    p.add(mesh);
}

pub(super) fn overlay(
    p: &egui::Painter,
    rect: Rect,
    card: &Card,
    style: crate::theme::Display,
    status: Option<&str>,
) {
    if let Some(status) = status {
        let (label, color) = match status {
            "completed" => ("已保存", Color32::from_rgb(31, 122, 77)),
            "deleted" => ("图片已删除", Color32::from_rgb(100, 100, 100)),
            "failed" => ("下载失败", Color32::from_rgb(192, 57, 43)),
            other => (
                match other {
                    "running" => "下载中…",
                    "waiting" => "等待自动重试…",
                    _ => "排队中…",
                },
                Color32::from_rgb(184, 134, 11),
            ),
        };
        let text = p.layout_no_wrap(label.into(), FontId::proportional(11.), Color32::WHITE);
        let badge = Rect::from_min_size(rect.min + vec2(4., 4.), vec2(text.size().x + 16., 20.));
        p.rect_filled(badge, 8, color);
        p.galley(badge.center() - text.size() * 0.5, text, Color32::WHITE);
    }
    if let Some(site) = &card.source {
        badge(
            p,
            rect.right_top(),
            short(site),
            style.dark,
            Align2::RIGHT_TOP,
        );
    }
    if card.group > 1 {
        badge(
            p,
            rect.right_bottom(),
            &card.group.to_string(),
            style.dark,
            Align2::RIGHT_BOTTOM,
        );
    }
    if style.resolution
        && let Some(label) = &card.resolution
    {
        badge(p, rect.left_bottom(), label, true, Align2::LEFT_BOTTOM);
    }
}

pub(super) fn actions(
    ui: &mut egui::Ui,
    p: &egui::Painter,
    rect: Rect,
    id: CardId,
    link: Option<&str>,
    turn: &mut u8,
    menu: &mut Option<(CardId, Rect)>,
) -> bool {
    let mut download = false;
    let strip = Rect::from_min_size(rect.left_bottom() - vec2(0., 40.), vec2(rect.width(), 40.));
    p.rect_filled(strip, 4, Color32::from_black_alpha(102));
    let step = (rect.width() / if link.is_some() { 3. } else { 2. }).min(40.);
    for (i, (icon, title)) in [
        (Icon::Launch, "新建标签打开"),
        (Icon::Rotate, "旋转"),
        (Icon::Download, "下载原图"),
    ]
    .into_iter()
    .enumerate()
    {
        if i == 0 && link.is_none() {
            continue;
        }
        let center = strip.center()
            + vec2(
                step * (i as f32 - if link.is_some() { 1. } else { 1.5 }),
                0.,
            );
        let button = Rect::from_center_size(center, egui::Vec2::splat(step.min(36.)));
        let r = ui.interact(
            button.intersect(p.clip_rect()),
            ui.id().with((id, i)),
            egui::Sense::click(),
        );
        if matches!(icon, Icon::Download)
            && ((ui.rect_contains_pointer(button)
                && ui.input(|i| i.pointer.delta() != egui::Vec2::ZERO))
                || r.secondary_clicked()
                || (r.has_focus() && ui.input(|i| i.key_pressed(Key::ArrowDown))))
        {
            *menu = Some((id, button));
        }
        if r.hovered() {
            p.circle_filled(center, 18., Color32::from_black_alpha(102));
        }
        icons::paint(p, center, icon, Color32::WHITE);
        let clicked = if matches!(icon, Icon::Download) {
            r.clicked()
        } else {
            r.on_hover_text(title).clicked()
        };
        if clicked {
            match icon {
                Icon::Launch => ui.ctx().open_url(egui::OpenUrl::new_tab(link.unwrap())),
                Icon::Rotate => *turn = (*turn + 1) % 4,
                _ => download = true,
            }
        }
    }
    download
}

pub(super) fn floating(g: &mut Gallery, ctx: &egui::Context) {
    let screen = ctx.screen_rect();
    let strict = g.data.display.strict;
    let label = if strict {
        "仅看未下载"
    } else {
        "仅排除已下载"
    };
    let color = if strict {
        Color32::from_rgb(198, 40, 40)
    } else {
        Color32::from_gray(97)
    };
    for (id, title, rect, fill, text, radius) in [
        (
            "notices",
            "通知",
            Rect::from_min_size(
                egui::pos2(screen.right() - 46., screen.center().y),
                vec2(46., 36.),
            ),
            if g.data.display.dark {
                Color32::from_rgba_premultiplied(131, 73, 140, 179)
            } else {
                Color32::from_rgb(194, 231, 255)
            },
            if g.data.display.dark {
                Color32::WHITE
            } else {
                Color32::from_rgb(0, 29, 53)
            },
            10,
        ),
        (
            "filter",
            label,
            Align2::RIGHT_BOTTOM.anchor_rect(Rect::from_min_size(
                screen.max - vec2(16., 16.),
                vec2(if strict { 89. } else { 102. }, 28.),
            )),
            color,
            Color32::WHITE,
            14,
        ),
    ] {
        egui::Area::new(id.into())
            .fixed_pos(rect.min)
            .movable(false)
            .show(ctx, |ui| {
                let (r, response) = ui.allocate_exact_size(rect.size(), egui::Sense::click());
                ui.painter().rect_filled(r, radius, fill);
                if id == "notices" && g.management.unread > 0 {
                    ui.painter().circle_filled(
                        r.left_top() + vec2(6., 6.),
                        4.,
                        Color32::from_rgb(198, 40, 40),
                    );
                }
                ui.painter().text(
                    r.center(),
                    Align2::CENTER_CENTER,
                    title,
                    FontId::proportional(13.),
                    text,
                );
                if response.clicked()
                    || (id == "notices"
                        && response.hovered()
                        && ctx.input(|i| i.pointer.delta() != egui::Vec2::ZERO))
                {
                    if id == "filter" {
                        g.data.display.strict = !strict
                    } else {
                        g.bar.opener = Some(response.id);
                        g.bar.panel = Some(Panel::Notices)
                    }
                }
            });
    }
}

pub(super) fn tier_menu(g: &mut Gallery, ctx: &egui::Context) -> Option<(CardId, u8)> {
    let (id, button) = g.bar.tiers?;
    let above = button.top() - navigation::BAR;
    let below = ctx.screen_rect().bottom() - button.bottom();
    let up = above >= 202. || above > below;
    let height = 202.0f32.min(above.max(below).max(1.));
    let top = if up {
        button.top() - height
    } else {
        button.bottom()
    };
    let x = (button.center().x - 29.).clamp(0., (ctx.screen_rect().width() - 58.).max(0.));
    let bounds = Rect::from_min_size(egui::pos2(x, top), vec2(58., height));
    if ctx
        .pointer_hover_pos()
        .is_some_and(|p| !bounds.union(button).contains(p))
    {
        g.bar.tiers = None;
        return None;
    }
    let mut selected = None;
    egui::Area::new("tiers".into())
        .fixed_pos(bounds.min)
        .movable(false)
        .order(egui::Order::Foreground)
        .show(ctx, |ui| {
            let rect = ui
                .allocate_exact_size(bounds.size(), egui::Sense::hover())
                .0;
            ui.painter()
                .rect_filled(rect.shrink(4.), 24, Color32::from_black_alpha(140));
            for i in 0..4 {
                let tier = if up { 5 - i } else { 2 + i };
                let step = (height - 18.).max(1.) / 4.;
                let center = egui::pos2(rect.center().x, rect.top() + 9. + (i as f32 + 0.5) * step);
                let area = Rect::from_center_size(center, vec2(36., step.min(36.)));
                let response = ui.interact(area, ui.id().with(tier), egui::Sense::click());
                if response.hovered() {
                    ui.painter()
                        .circle_filled(center, 18., Color32::from_black_alpha(102));
                }
                ui.painter().text(
                    center,
                    Align2::CENTER_CENTER,
                    tier.to_string(),
                    FontId::proportional(14.),
                    Color32::WHITE,
                );
                if response.clicked() {
                    selected = Some((id, tier));
                }
            }
        });
    selected
}
