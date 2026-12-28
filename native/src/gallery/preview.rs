use super::*;
use egui::{Align2, Sense, Vec2};

#[derive(Clone, Copy, PartialEq, Debug)]
enum Mode {
    Page,
    Width,
    Height,
    Original,
}

// @state-holder The list order and input gates belong to this opening of the preview.
#[derive(Default)]
pub(super) struct Viewer {
    pub(super) sequence: Vec<CardId>,
    mode: Option<Mode>,
    pan: Vec2,
    hidden: bool,
    wheel: Option<f64>,
    key: Option<f64>,
    ignore_escape: bool,
    pub(super) opened_by_enter: bool,
    return_focus: Option<egui::Id>,
}

impl Viewer {
    pub(super) fn following(&self, id: Option<CardId>, style: crate::theme::Display) -> &[CardId] {
        if !style.preload {
            return &[];
        }
        let Some(i) = self.sequence.iter().position(|n| Some(*n) == id) else {
            return &[];
        };
        &self.sequence[i + 1..(i + 1 + style.ahead).min(self.sequence.len())]
    }
    pub(super) fn contains(&self, id: CardId) -> bool {
        self.sequence.contains(&id)
    }
}

fn admit(last: &mut Option<f64>, now: f64) -> bool {
    last.replace(now).is_none_or(|t| now - t >= 0.5)
}

pub(super) fn consume_escape(g: &mut Gallery) {
    g.viewer.ignore_escape = true;
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) -> Option<CardId> {
    let id = g.detail?;
    let ctx = ui.ctx().clone();
    let screen = ctx.screen_rect();
    let active = g.bar.panel.is_none();
    if g.viewer.return_focus.is_none() {
        g.viewer.return_focus = Some(ui.id().with(id));
        ctx.memory_mut(|m| {
            if let Some(id) = m.focused() {
                m.surrender_focus(id)
            }
        });
    }
    let peers = g.peers(id);
    let view = &mut g.viewer;
    let index = view.sequence.iter().position(|n| *n == id)?;
    let mut next = index;
    let mut close = false;
    let mut download = None;
    let mut step = 0isize;
    let navigate = matches!(view.mode, None | Some(Mode::Page));
    if active && g.bar.tiers.is_none() {
        ctx.input(|i| {
            for e in &i.events {
                match e {
                    egui::Event::Key {
                        key,
                        pressed: false,
                        modifiers,
                        ..
                    } => {
                        if *key == Key::Enter && std::mem::take(&mut view.opened_by_enter) {
                            continue;
                        }
                        if *key == Key::Escape && std::mem::take(&mut view.ignore_escape) {
                            continue;
                        }
                        let action = g.keys.resolve("preview.", *key, *modifiers);
                        if action == Some("preview.close") {
                            close = true;
                            continue;
                        }
                        if admit(&mut view.key, i.time) && navigate {
                            step = match action {
                                Some("preview.prev") => -1,
                                Some("preview.next") => 1,
                                _ if *key == Key::A => -1,
                                _ if *key == Key::D => 1,
                                _ => 0,
                            }
                        }
                    }
                    egui::Event::MouseWheel {
                        delta, modifiers, ..
                    } if !modifiers.ctrl && delta.y != 0. => {
                        if admit(&mut view.wheel, i.time) && navigate {
                            step = if delta.y < 0. { 1 } else { -1 };
                        }
                    }
                    _ => {}
                }
            }
            if !navigate {
                view.pan += i.smooth_scroll_delta;
            }
        });
    }
    let turn = g.turns.entry(id).or_default();
    let image = g.actions.hd.image.as_ref().or_else(|| g.cache.get(id));
    let response = ui.interact(
        screen,
        ui.id().with("preview"),
        if active {
            Sense::click_and_drag()
        } else {
            Sense::hover()
        },
    );
    if let Some(texture) = image {
        let size = texture.size_vec2();
        let dims = if *turn % 2 == 0 {
            size
        } else {
            vec2(size.y, size.x)
        };
        let fit = screen.size() / dims;
        let scale = match view.mode {
            None if g.actions.hd.image.is_none() => fit.min_elem(),
            Some(Mode::Page) | None => fit.min_elem().min(1.),
            Some(Mode::Width) => fit.x,
            Some(Mode::Height) => fit.y,
            Some(Mode::Original) => 1.,
        };
        // Raster stores a whole scaled surface. Bound extreme panoramas before allocating.
        let limit = (32_000_000. / (dims.x * dims.y)).sqrt() / ctx.pixels_per_point();
        let scale = scale.min(limit);
        let shown = dims * scale;
        if response.dragged() && view.mode.is_some() {
            view.pan += response.drag_delta();
        }
        let extent = (shown - screen.size()).max(Vec2::ZERO) * 0.5;
        view.pan = view.pan.clamp(-extent, extent);
        let center = screen.center() + view.pan;
        let bounds = Rect::from_center_size(center, shown);
        card::draw_rotated(
            ui.painter(),
            Rect::from_center_size(center, size * scale),
            texture,
            *turn,
        );
        g.painted = 1;
        if response.clicked()
            && let Some(pos) = response.interact_pointer_pos()
        {
            if bounds.contains(pos) {
                view.hidden = !view.hidden;
            } else {
                close = true;
            }
        }
    } else {
        ui.centered_and_justified(|ui| {
            ui.label(if g.actions.hd.pending {
                "正在加载高清原图…"
            } else {
                "暂无封面或本地原图"
            })
        });
        close |= response.clicked();
    }
    if !active {
        return None;
    }
    for (align, x, dir, label) in [
        (Align2::LEFT_CENTER, 10., -1, "‹"),
        (Align2::RIGHT_CENTER, -10., 1, "›"),
    ] {
        egui::Area::new(egui::Id::new(("preview-step", dir)))
            .movable(false)
            .anchor(align, vec2(x, 0.))
            .show(&ctx, |ui| {
                if ui
                    .add_sized(
                        [40., 40.],
                        egui::Button::new(egui::RichText::new(label).size(22.)).corner_radius(20),
                    )
                    .clicked()
                {
                    step = dir;
                }
            });
    }
    if !view.hidden {
        let info = g.actions.detail.as_ref().filter(|d| d.id == id);
        egui::Area::new("preview-actions".into())
            .anchor(Align2::CENTER_TOP, vec2(0., 8.))
            .movable(false)
            .show(&ctx, |ui| {
                ui.set_max_width((screen.width() - 16.).max(1.));
                egui::Frame::popup(ui.style()).show(ui, |ui| {
                    ui.horizontal_wrapped(|ui| {
                        ui.label(format!("{} / {}", index + 1, view.sequence.len()));
                        if let Some(card) = g.data.cards.get(&id) {
                            if let Some(url) = &card.link {
                                let source = card.source.as_deref().unwrap_or_default();
                                let pid = card.pid.as_deref().unwrap_or_default();
                                ui.hyperlink_to(format!("{source} {pid}"), url);
                            }
                            if let (Some(index), Some(total)) = (id.page, card.total)
                                && total > 1
                            {
                                ui.label(format!("第 {} / {} 张", index + 1, total));
                            }
                            if let Some(size) = &card.resolution {
                                ui.label(size);
                            }
                        }
                        if let Some(url) = g
                            .data
                            .cards
                            .get(&id)
                            .and_then(|card| card.backlink.as_ref())
                            && url::Url::parse(url).is_ok_and(|link| {
                                link.username().is_empty() && link.password().is_none()
                            })
                        {
                            ui.hyperlink_to("原站", url);
                        }
                        for (mode, label) in [
                            (Mode::Page, "适应页面"),
                            (Mode::Width, "适应宽度"),
                            (Mode::Height, "适应高度"),
                            (Mode::Original, "查看大图"),
                        ] {
                            if ui
                                .selectable_label(view.mode == Some(mode), label)
                                .clicked()
                            {
                                view.mode = Some(mode);
                                view.pan = Vec2::ZERO;
                            }
                        }
                        if view.mode.is_some() && ui.button("缩小").clicked() {
                            view.mode = None;
                            view.pan = Vec2::ZERO;
                            *turn = 0;
                        }
                        if ui.button("旋转").clicked() {
                            *turn = (*turn + 1) % 4;
                            if view.mode.is_some() {
                                view.mode = Some(Mode::Page);
                            }
                        }
                        if ui.button("关闭").clicked() {
                            close = true;
                        }
                    });
                });
            });
        egui::Area::new("detail-download".into())
            .anchor(Align2::RIGHT_BOTTOM, vec2(-16., -16.))
            .movable(false)
            .show(&ctx, |ui| {
                let button = ui.add_sized([88., 38.], egui::Button::new("下载原图"));
                if button.clicked() {
                    download = Some(id);
                }
                if button.hovered() && ui.input(|i| i.pointer.delta() != Vec2::ZERO)
                    || button.has_focus() && ui.input(|i| i.key_pressed(Key::ArrowDown))
                {
                    g.bar.tiers = Some((id, button.rect));
                }
            });
        egui::Area::new("preview-tags".into())
            .anchor(Align2::LEFT_BOTTOM, vec2(10., -10.))
            .movable(false)
            .show(&ctx, |ui| {
                ui.set_max_width((screen.width() - 130.).max(1.));
                egui::Frame::popup(ui.style()).show(ui, |ui| {
                    if !g.actions.hd.message.is_empty() {
                        ui.label(g.actions.hd.message);
                    }
                    if let Some(info) = info {
                        egui::ScrollArea::vertical()
                            .max_height(screen.height() * 0.22)
                            .show(ui, |ui| {
                                ui.horizontal_wrapped(|ui| {
                                    ui.strong(&info.artist);
                                    for peer in peers {
                                        if ui.button(format!("相似 #{peer}")).clicked()
                                            && let Some(at) =
                                                view.sequence.iter().position(|n| *n == peer)
                                        {
                                            next = at;
                                        }
                                    }
                                    for (tag, link, chinese) in &info.tags {
                                        if let Some(url) = link {
                                            ui.hyperlink_to(tag, url);
                                        } else {
                                            ui.label(tag);
                                        }
                                        if let Some(cn)=chinese {
                                            ui.add(egui::Label::new(*cn).selectable(true));
                                        }
                                    }
                                });
                            });
                    }
                });
            });
    }
    if step != 0 {
        next = index
            .saturating_add_signed(step)
            .min(view.sequence.len() - 1);
    }
    if close || next != index {
        g.bar.tiers = None;
        if close {
            g.detail = None;
            if let Some(id) = view.return_focus {
                ctx.memory_mut(|m| m.request_focus(id));
            }
        } else {
            view.pan = Vec2::ZERO;
            g.detail = Some(view.sequence[next]);
        }
        ctx.request_repaint();
    }
    download
}
