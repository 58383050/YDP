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
    Accounts,
    Exit,
}

// @state-holder The edit buffer and composition outlive frames, never the active gallery.
#[derive(Default)]
pub struct Bar {
    pub panel: Option<Panel>,
    pub tiers: Option<(CardId, Rect)>,
    draft: String,
    page_field: Option<egui::Id>,
    hidden: bool,
    travel: f32,
    composing: bool,
    pub(super) pending: Option<(usize, u64)>,
    pub fullscreen: bool,
    pub exit: bool,
    pub opener: Option<egui::Id>,
}

impl Bar {
    pub(super) fn typing(&self, ctx: &egui::Context) -> bool {
        self.page_field
            .is_some_and(|id| ctx.memory(|m| m.has_focus(id)))
    }

    pub(super) fn cancel_page_edit(&mut self, ctx: &egui::Context) -> bool {
        // egui releases focus on Escape before paint. The editor that received
        // the key owns it, and pager restores the committed page on blur.
        let editing = self
            .page_field
            .is_some_and(|id| ctx.memory(|m| m.had_focus_last_frame(id)));
        if editing {
            self.composing = false;
            self.pending = None;
        }
        editing
    }
}

fn jump(g: &mut Gallery, target: usize) {
    g.bar.pending = None;
    if g.ids().is_empty() {
        return;
    }
    let index = target.min(g.data.pages.len() - 1);
    g.bar.draft = (index + 1).to_string();
    if index != g.page || g.window.first != index {
        g.window.first = index;
        g.bar.tiers = None;
        g.page = index;
        g.detail = None;
        g.offset = 0.;
    }
}

fn pager(g: &mut Gallery, ui: &mut egui::Ui, field: Rect) {
    let ctx = ui.ctx().clone();
    let current = g.page + 1;
    let id = ui.make_persistent_id("page");
    g.bar.page_field = Some(id);
    let focused = ui.memory(|m| m.has_focus(id));
    if !focused {
        g.bar.composing = false;
        g.bar.pending = None;
        g.bar.draft = current.to_string()
    }
    let prior = g.bar.draft.clone();
    let mut ime = g.bar.composing;
    ui.input(|input| {
        for event in &input.events {
            if focused && let egui::Event::Ime(e) = event {
                ime = true;
                g.bar.composing = matches!(e, egui::ImeEvent::Enabled | egui::ImeEvent::Preedit(_));
            }
        }
    });
    let action = if focused && !ime {
        g.keys.pressed(&ctx, "pageInput.")
    } else {
        None
    };
    if let Some(action) = action {
        let mapped = match action {
            "pageInput.caretLeft" => Some((Key::ArrowLeft, egui::Modifiers::NONE)),
            "pageInput.caretRight" => Some((Key::ArrowRight, egui::Modifiers::NONE)),
            "pageInput.selectText" => Some((Key::A, egui::Modifiers::COMMAND)),
            _ => None,
        };
        ctx.input_mut(|input| {
            input.events.retain_mut(|e| match e {
                egui::Event::Key {
                    key,
                    modifiers,
                    pressed: true,
                    ..
                } if g.keys.resolve("pageInput.", *key, *modifiers) == Some(action) => {
                    if let Some((k, m)) = mapped {
                        *key = k;
                        *modifiers = m;
                        true
                    } else {
                        false
                    }
                }
                egui::Event::Text(_) => false,
                _ => true,
            })
        });
    }
    if action.is_some()
        || ctx.input(|i| {
            i.events.iter().any(|event| {
                matches!(
                    event,
                    egui::Event::Paste(_) | egui::Event::Text(_) | egui::Event::Ime(_)
                )
            })
        })
    {
        g.bar.pending = None;
    }
    if !g.actions.reading_view()
        && let Some((target, revision)) = g.bar.pending.take()
    {
        if g.actions.revision != revision {
            jump(g, target);
        } else {
            g.bar.draft = current.to_string();
        }
    }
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
    if field.lost_focus() {
        g.bar.pending = None;
    }
    if invalid {
        g.bar.draft = prior
    }
    if matches!(
        action,
        Some("pageInput.submit" | "pageInput.prev" | "pageInput.next")
    ) {
        let value = g.bar.draft.bytes().fold(0usize, |n, b| {
            n.saturating_mul(10).saturating_add((b - b'0') as usize)
        });
        let value = if value == 0 && action != Some("pageInput.submit") {
            current
        } else {
            value
        };
        if value == 0 || invalid {
            g.status = "请输入正整数页码".into();
        } else {
            let target = if action == Some("pageInput.prev") {
                value.saturating_sub(2)
            } else if action == Some("pageInput.next") {
                value
            } else {
                value - 1
            };
            g.status.clear();
            // A normal seek stays on the frozen view. Only an in-flight
            // view replacement can make the destination boundary unknown.
            if g.actions.reading_view() {
                g.bar.pending = Some((target, g.actions.revision));
            } else {
                jump(g, target);
            }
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
        || bar.typing(ctx)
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
    let typing = g.bar.typing(ctx);
    if g.bar.panel.is_none() && g.detail.is_none() && !typing && !ctx.memory(|m| m.any_popup_open())
    {
        if ctx.input(|i| i.key_pressed(Key::PageDown)) {
            jump(g, g.page + 1)
        }
        if ctx.input(|i| i.key_pressed(Key::PageUp)) {
            jump(g, g.page.saturating_sub(1))
        }
    }
    if g.detail.is_some() {
        return 0.;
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
        Color32::from_gray(37)
    } else {
        Color32::from_rgb(246, 248, 252)
    };
    egui::TopBottomPanel::top("navigation")
        .exact_height(BAR)
        .frame(egui::Frame::new().fill(bg))
        .show(ctx, |ui| {
            if matches!(
                g.bar.panel,
                Some(Panel::Settings | Panel::Exit | Panel::Accounts)
            ) {
                ui.disable();
            }
            let w = ui.max_rect().width();
            let area = |x, y, w, h| Rect::from_min_size(pos2(x, y), vec2(w, h));
            let ink = if dark {
                Color32::WHITE
            } else {
                Color32::from_gray(24)
            };
            let mut left = 16.;
            {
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
                                let trigger = response.id;
                                if response.on_hover_text(label).clicked() {
                                    match glyph {
                                        Icon::Theme => g.data.display.dark = !dark,
                                        Icon::Full(active) => g.bar.fullscreen = !active,
                                        _ => {
                                            g.bar.opener = Some(trigger);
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
            let status = if g.bar.pending.is_some() {
                "正在准备目标页"
            } else {
                &g.status
            };
            if !status.is_empty() {
                ui.painter().text(
                    pos2(16., 60.),
                    Align2::LEFT_BOTTOM,
                    status,
                    FontId::proportional(12.),
                    ink,
                );
            }
        });
    0.
}

pub(super) fn new_site(g: &mut Gallery, ctx: &egui::Context) -> Result<()> {
    if g.detail.is_some() {
        return Ok(());
    }
    let mut selected = g.data.artists.iter().filter(|r| r.2);
    let Some(&(id, _, _)) = selected.next() else {
        return Ok(());
    };
    if selected.next().is_some() {
        return Ok(());
    }
    let active = g.data.only == Some(id);
    let summary = g.data.new_site.get(&id);
    if !active && (g.page == 0 || summary.is_none()) {
        return Ok(());
    }
    let mut enter = false;
    let mut leave = false;
    egui::TopBottomPanel::top("new-site").show(ctx, |ui| {
        ui.add_enabled_ui(g.bar.panel.is_none() && g.actions.ready(), |ui| {
            ui.horizontal_wrapped(|ui| {
                if active {
                    ui.strong(summary.map_or_else(
                        || "仅看新站".into(),
                        |s| format!("仅看新站（{}）", s.sources),
                    ));
                    leave = ui.button("返回全部").clicked();
                } else if let Some(info) = summary {
                    ui.label(format!(
                        "新站（{}）刚入流 {} 张作品",
                        info.sources, info.count
                    ));
                    enter = ui.button("只看新站").clicked();
                    leave = ui.button("显示全部").clicked();
                }
            });
        });
    });
    if enter {
        g.return_page = g.page;
        g.reset();
        g.actions.queue(Request::Select(vec![], Some(id)))?;
    } else if leave {
        g.actions.queue(match summary {
            Some(info) => Request::Ack(id, info.watermark),
            None => Request::Select(vec![], None),
        })?;
    }
    Ok(())
}

pub(super) fn shortcuts(g: &mut Gallery, ctx: &egui::Context) -> Result<()> {
    let key = |k| ctx.input(|i| i.key_pressed(k));
    if key(Key::F5) && g.bar.panel.is_none() && g.bar.tiers.is_none() {
        g.bar.pending = None;
        g.cache.refresh();
        g.actions.queue(Request::Refresh)?;
    }
    if !g.bar.typing(ctx) {
        if key(Key::F11) {
            g.bar.fullscreen = !g.bar.fullscreen
        } else if g.bar.panel.is_none() && g.bar.tiers.is_none() {
            // A dismissed drawer restores button focus. Enter belongs to that
            // button, but letter shortcuts still work outside the page editor.
            if key(Key::Enter) && !ctx.wants_keyboard_input() {
                g.detail = g.ids().first().copied();
                g.viewer.sequence = g.sequence();
                g.viewer.opened_by_enter = true;
            }
            if key(Key::T) {
                g.data.display.dark = !g.data.display.dark
            }
            if key(Key::L) {
                g.data.display.horizontal = !g.data.display.horizontal
            }
            for (k, p) in [
                (Key::A, Panel::Artists),
                (Key::D, Panel::Downloads),
                (Key::C, Panel::Crawl),
                (Key::S, Panel::Settings),
            ] {
                if key(k) {
                    g.bar.panel = Some(p)
                }
            }
        }
    }
    Ok(())
}
