use super::*;
use crate::theme::{ROSE, VISITED};
use egui::{Align, Button, RichText, Stroke};

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Panel {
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
    draft: String,
    composing: bool,
    pub fullscreen: bool,
    pub exit: bool,
}

fn brand(ui: &mut egui::Ui) {
    let (rect, _) = ui.allocate_exact_size(vec2(24., 26.), egui::Sense::hover());
    for (i, (h, c)) in [
        (14., ROSE),
        (23., Color32::from_rgb(255, 126, 179)),
        (18., VISITED),
    ]
    .into_iter()
    .enumerate()
    {
        let center = rect.center() + vec2((i as f32 - 1.) * 8., 0.);
        ui.painter()
            .rect_filled(Rect::from_center_size(center, vec2(5., h)), 3, c);
    }
    ui.label(RichText::new("R275").strong().size(18.));
    ui.add_space(4.);
}

fn jump(g: &mut Gallery, target: usize) {
    if g.ids().is_empty() {
        return;
    }
    let index = target.min(g.data.pages.len() - 1);
    g.bar.draft = (index + 1).to_string();
    if index != g.page {
        g.page = index;
        g.detail = None;
        g.offset = 0.;
    }
}

fn pager(g: &mut Gallery, ui: &mut egui::Ui) {
    let total = g.data.pages.len();
    let shortcut = !ui.ctx().wants_keyboard_input() && g.bar.panel.is_none();
    let ctx = ui.ctx().clone();
    let key = |k| ctx.input(|i| i.key_pressed(k));
    let prev = ui
        .add_enabled(g.page > 0, Button::new("‹"))
        .on_hover_text("上一页")
        .clicked();
    let current = if total == 0 { 0 } else { g.page + 1 };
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
    let field = ui.add_enabled(
        total > 0,
        egui::TextEdit::singleline(&mut g.bar.draft)
            .id(id)
            .desired_width(38.)
            .horizontal_align(Align::Center)
            .margin(egui::Margin::symmetric(5, 6)),
    );
    let invalid = !g.bar.draft.bytes().all(|b| b.is_ascii_digit());
    if invalid {
        g.bar.draft = prior
    }
    ui.weak(format!("/  {total}"));
    let next = ui
        .add_enabled(current < total, Button::new("›"))
        .on_hover_text("下一页")
        .clicked();
    if prev || shortcut && key(Key::PageUp) {
        jump(g, g.page.saturating_sub(1))
    }
    if next || shortcut && key(Key::PageDown) {
        jump(g, g.page + 1)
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

pub(super) fn show(g: &mut Gallery, ctx: &egui::Context) {
    let panel = egui::Frame::new()
        .fill(ctx.style().visuals.window_fill)
        .inner_margin(egui::Margin::symmetric(14, 10));
    egui::TopBottomPanel::top("navigation")
        .frame(panel)
        .show(ctx, |ui| {
            ui.horizontal(|ui| {
                if ui.available_width() > 850. {
                    brand(ui);
                    ui.separator();
                }
                if let Some(id) = g.detail {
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
                                g.detail = Some(p)
                            }
                        }
                    }
                } else {
                    pager(g, ui);
                    if ui.available_width() > 640. {
                        ui.weak(format!("{} 张", g.ids().len()));
                    }
                }
                let narrow = ui.available_width() < 506.;
                ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                    let width = ui.available_width().min(if narrow { 280. } else { 490. });
                    ui.allocate_ui_with_layout(
                        vec2(width, 30.),
                        egui::Layout::left_to_right(Align::Center),
                        |ui| {
                            egui::ScrollArea::horizontal()
                                .auto_shrink([false, true])
                                .show(ui, |ui| {
                                    ui.horizontal(|ui| {
                                        let entries = [
                                            ("画师列表", "画", Some(Panel::Artists)),
                                            ("下载任务", "下", Some(Panel::Downloads)),
                                            ("抓取状态", "抓", Some(Panel::Crawl)),
                                            (
                                                if g.data.display.dark {
                                                    "浅色"
                                                } else {
                                                    "深色"
                                                },
                                                "◐",
                                                None,
                                            ),
                                            (
                                                if g.bar.fullscreen { "还原" } else { "全屏" },
                                                "窗",
                                                None,
                                            ),
                                            ("设置", "设", Some(Panel::Settings)),
                                            ("退出", "离", Some(Panel::Exit)),
                                        ];
                                        for (i, (label, short, open)) in
                                            entries.into_iter().enumerate()
                                        {
                                            let mut button =
                                                Button::new(if narrow { short } else { label });
                                            if i == 0 {
                                                button = Button::new(
                                                    RichText::new(if narrow {
                                                        short
                                                    } else {
                                                        label
                                                    })
                                                    .strong()
                                                    .color(Color32::from_rgb(57, 17, 34)),
                                                )
                                                .fill(ROSE)
                                            } else if i == 6 {
                                                button = button
                                                    .stroke(Stroke::new(
                                                        1.0f32,
                                                        ui.visuals().hyperlink_color,
                                                    ))
                                                    .fill(Color32::TRANSPARENT)
                                            }
                                            if ui.add(button).on_hover_text(label).clicked() {
                                                match i {
                                                    3 => g.data.display.dark = !g.data.display.dark,
                                                    4 => g.bar.fullscreen = !g.bar.fullscreen,
                                                    _ => {
                                                        g.bar.panel = if open == g.bar.panel {
                                                            None
                                                        } else {
                                                            open
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    })
                                });
                        },
                    );
                });
            });
            if !g.status.is_empty() {
                ui.label(&g.status);
            }
            ui.painter().hline(
                ui.max_rect().x_range(),
                ui.max_rect().bottom() + 9.,
                ui.visuals().window_stroke,
            );
        });
}
