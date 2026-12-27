use super::icons::{self, Icon};
use super::*;
use egui::{Align, Align2, FontId, pos2};

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Panel {
    Misc,
    Notices,
    Artists,
    Downloads,
    Crawl,
    Settings,
    Exit,
}

// @state-holder The edit buffer and composition outlive frames, never the active gallery.
#[derive(Default)]
pub struct Bar {
    pub panel: Option<Panel>,
    pub tiers: Option<(u32, Rect)>,
    draft: String,
    hidden: bool,
    travel: f32,
    composing: bool,
    pub fullscreen: bool,
    pub exit: bool,
}

fn jump(g: &mut Gallery, target: usize) {
    if g.ids().is_empty() {
        return;
    }
    let index = target.min(g.data.pages.len() - 1);
    g.bar.draft = (index + 1).to_string();
    if index != g.page {
        g.bar.tiers = None;
        g.page = index;
        g.detail = None;
        g.offset = 0.;
    }
}

fn pager(g: &mut Gallery, ui: &mut egui::Ui, field: Rect) {
    let ctx = ui.ctx().clone();
    let key = |k| ctx.input(|i| i.key_pressed(k));
    let current = g.page + 1;
    let id = ui.make_persistent_id("page");
    let focused = ui.memory(|m| m.has_focus(id));
    if !focused {
        g.bar.draft = current.to_string()
    }
    let prior = g.bar.draft.clone();
    let mut ime = g.bar.composing;
    ui.input(|input| {
        for event in &input.events {
            if let egui::Event::Ime(e) = event {
                ime = true;
                g.bar.composing = matches!(e, egui::ImeEvent::Enabled | egui::ImeEvent::Preedit(_));
            }
        }
    });
    let field = ui.put(
        field,
        egui::TextEdit::singleline(&mut g.bar.draft)
            .id(id)
            .frame(false)
            .font(FontId::proportional(16.))
            .desired_width(48.)
            .horizontal_align(Align::Center)
            .margin(egui::Margin::symmetric(4, 4)),
    );
    let invalid = !g.bar.draft.bytes().all(|b| b.is_ascii_digit());
    if invalid {
        g.bar.draft = prior
    }
    if focused && !ime && (key(Key::Enter) || key(Key::ArrowUp) || key(Key::ArrowDown)) {
        let value = g.bar.draft.bytes().fold(0usize, |n, b| {
            n.saturating_mul(10).saturating_add((b - b'0') as usize)
        });
        let value = if g.bar.draft.is_empty() && !key(Key::Enter) {
            current
        } else {
            value
        };
        if value == 0 || invalid {
            g.status = "请输入正整数页码".into();
        } else {
            let target = if key(Key::ArrowUp) {
                value.saturating_sub(2)
            } else if key(Key::ArrowDown) {
                value
            } else {
                value - 1
            };
            jump(g, target);
            g.status.clear();
        }
        field.request_focus();
    }
}

pub(super) const BAR: f32 = 64.;

pub(super) fn track(g: &mut Gallery, ctx: &egui::Context, delta: f32) {
    let bar = &mut g.bar;
    let pointer = ctx
        .pointer_hover_pos()
        .map(|p| p.y)
        .unwrap_or(f32::INFINITY);
    if g.offset <= 24.
        || pointer <= 12.
        || bar.panel.is_some()
        || g.detail.is_some()
        || ctx.wants_keyboard_input()
    {
        bar.hidden = false;
        bar.travel = 0.;
    } else {
        if delta != 0. && delta.signum() != bar.travel.signum() {
            bar.travel = 0.;
        }
        bar.travel += delta;
        if bar.travel > 8. && g.offset > 80. {
            if pointer > BAR {
                bar.hidden = true;
            }
            bar.travel = 0.;
        } else if bar.travel < -8. {
            bar.hidden = false;
            bar.travel = 0.;
        }
    }
}

pub(super) fn show(g: &mut Gallery, ctx: &egui::Context) -> f32 {
    if g.bar.panel.is_none() && g.detail.is_none() && !ctx.wants_keyboard_input() {
        if ctx.input(|i| i.key_pressed(Key::PageDown)) {
            jump(g, g.page + 1)
        }
        if ctx.input(|i| i.key_pressed(Key::PageUp)) {
            jump(g, g.page.saturating_sub(1))
        }
    }
    if g.bar.hidden && g.offset > 0. {
        return BAR;
    }
    let dark = g.data.display.dark;
    let icon = if dark {
        Color32::WHITE
    } else {
        Color32::from_rgb(95, 99, 104)
    };
    let field = if dark {
        Color32::from_gray(54)
    } else {
        Color32::from_rgb(234, 241, 251)
    };
    let bg = if dark {
        Color32::from_gray(30)
    } else {
        Color32::from_rgb(246, 248, 252)
    };
    egui::TopBottomPanel::top("navigation")
        .exact_height(BAR)
        .frame(egui::Frame::new().fill(bg))
        .show(ctx, |ui| {
            let w = ui.max_rect().width();
            let area = |x, y, w, h| Rect::from_min_size(pos2(x, y), vec2(w, h));
            let ink = if dark {
                Color32::WHITE
            } else {
                Color32::from_gray(24)
            };
            let mut left = 16.;
            if let Some(id) = g.detail {
                ui.scope_builder(
                    egui::UiBuilder::new()
                        .max_rect(area(12., 12., (w - 380.).max(90.), 40.))
                        .layout(egui::Layout::left_to_right(Align::Center)),
                    |ui| {
                        if ui.button("‹  返回").clicked() {
                            g.detail = None
                        }
                        ui.strong(format!("#{id}"));
                        if let Some(info) = &g.actions.detail
                            && info.id == id
                        {
                            ui.weak(
                                info.sources
                                    .replace("image=", "图源 ")
                                    .replace("tags=", "标签 "),
                            );
                            for p in g.peers(id).into_iter().take(5) {
                                if ui.button(format!("相似  #{p}")).clicked() {
                                    g.detail = Some(p);
                                }
                            }
                        }
                    },
                );
                left = (w - 364.).max(110.);
            } else {
                if !g.ids().is_empty() {
                    let rect = area(147., 18., 48., 28.);
                    ui.painter().text(
                        pos2(16., 32.),
                        Align2::LEFT_CENTER,
                        format!("{} Posts - Page [", crate::sample::PAGE_SIZE),
                        FontId::proportional(16.),
                        ink,
                    );
                    ui.painter().rect_filled(rect, 14, field);
                    pager(g, ui, rect);
                    ui.painter().text(
                        pos2(199., 32.),
                        Align2::LEFT_CENTER,
                        "]",
                        FontId::proportional(16.),
                        ink,
                    );
                    left = 208.;
                }
                let width = (w - left - 368.).clamp(0., 480.);
                if width > 0. {
                    let rect = area(left, 8., width, 48.);
                    let p = ui.painter().with_clip_rect(rect);
                    p.rect_filled(rect, 24, field);
                    icons::paint(&p, pos2(left + 20., 32.), Icon::Search, icon);
                    let mut selected = g.data.artists.iter().filter(|a| a.2);
                    if let Some(a) = selected.next()
                        && selected.next().is_none()
                    {
                        p.text(
                            pos2(left + 36., 32.),
                            Align2::LEFT_CENTER,
                            &a.1,
                            FontId::proportional(16.),
                            icon,
                        );
                    }
                    left += width + 4.;
                }
            }
            let x = (w - 364.).max(left);
            let strip = area(x, 12., (w - 16. - x).max(1.), 40.);
            ui.scope_builder(egui::UiBuilder::new().max_rect(strip), |ui| {
                ui.set_clip_rect(strip);
                ui.spacing_mut().item_spacing.x = 4.;
                let scroll = egui::ScrollArea::horizontal()
                    .scroll_bar_visibility(egui::scroll_area::ScrollBarVisibility::AlwaysHidden)
                    .show(ui, |ui| {
                        ui.horizontal(|ui| {
                            for (glyph, label, panel) in [
                                (Icon::Misc, "杂图反查", Some(Panel::Misc)),
                                (Icon::Artists, "画师列表", Some(Panel::Artists)),
                                (Icon::Download, "下载", Some(Panel::Downloads)),
                                (Icon::Split, "仪表盘", Some(Panel::Crawl)),
                                (Icon::Theme, if dark { "亮色" } else { "暗色" }, None),
                                (
                                    Icon::Full(g.bar.fullscreen),
                                    if g.bar.fullscreen {
                                        "退出全屏"
                                    } else {
                                        "全屏"
                                    },
                                    None,
                                ),
                                (Icon::Settings, "设置", Some(Panel::Settings)),
                                (Icon::Exit, "退出", Some(Panel::Exit)),
                            ] {
                                let (rect, response) =
                                    ui.allocate_exact_size(vec2(40., 40.), egui::Sense::click());
                                if response.hovered()
                                    || response.has_focus()
                                    || panel.is_some() && panel == g.bar.panel
                                {
                                    ui.painter().circle_filled(
                                        rect.center(),
                                        20.,
                                        if dark {
                                            Color32::from_gray(58)
                                        } else {
                                            Color32::from_rgb(226, 232, 242)
                                        },
                                    );
                                }
                                icons::paint(ui.painter(), rect.center(), glyph, icon);
                                if response.on_hover_text(label).clicked() {
                                    match glyph {
                                        Icon::Theme => g.data.display.dark = !dark,
                                        Icon::Full(active) => g.bar.fullscreen = !active,
                                        _ => {
                                            g.bar.panel =
                                                if panel == g.bar.panel { None } else { panel }
                                        }
                                    }
                                }
                            }
                        });
                    });
                let remaining = scroll.content_size.x - strip.width() - scroll.state.offset.x;
                for (x, sign, overflow) in [
                    (strip.left(), 1., scroll.state.offset.x),
                    (strip.right(), -1., remaining),
                ] {
                    if overflow > 1. {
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
            });
            if !g.status.is_empty() {
                ui.painter().text(
                    pos2(16., 60.),
                    Align2::LEFT_BOTTOM,
                    &g.status,
                    FontId::proportional(12.),
                    ink,
                );
            }
        });
    0.
}
