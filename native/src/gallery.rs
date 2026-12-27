mod card;
mod icons;
mod manage;
mod navigation;
mod notices;
mod replay;
use crate::{Result, cache::Cache, interaction::Request, sample::Snapshot, waterfall};
use eframe::egui::{self, Color32, Key, Pos2, Rect, vec2};
use navigation::{Bar, Panel};
pub use replay::replay;
use std::collections::HashSet;

// @state-holder Each window owns one snapshot and its transient navigation.
pub struct Gallery {
    data: Snapshot,
    pub cache: Cache,
    actions: crate::interaction::Actions,
    status: String,
    runtime: crate::runtime::Runtime,
    page: usize,
    detail: Option<u32>,
    offset: f32,
    visited: HashSet<u32>,
    turns: std::collections::HashMap<u32, u8>,
    pub visible: usize,
    pub painted: usize,
    pub bar: Bar,
    management: manage::Management,
}
impl Gallery {
    pub fn new(
        ctx: &egui::Context,
        (data, runtime): (Snapshot, crate::runtime::Runtime),
    ) -> Result<Self> {
        let mut cache = Cache::new(ctx.clone());
        cache.request(data.pages.first().map_or(&[], Vec::as_slice))?;
        data.display.apply(ctx);
        Ok(Self {
            data,
            actions: crate::interaction::Actions::new(ctx.clone(), runtime.writer.clone()),
            runtime,
            status: String::new(),
            cache,
            page: 0,
            detail: None,
            offset: 0.,
            visited: HashSet::new(),
            turns: Default::default(),
            visible: 0,
            painted: 0,
            bar: Bar::default(),
            management: Default::default(),
        })
    }
    pub fn finish(mut self) -> Result<()> {
        self.runtime.busy.send_replace(false);
        let management = self.management.finish();
        let view = self.actions.finish();
        let drained = self.runtime.finish();
        management.and(view).and(drained)
    }
    fn ids(&self) -> &[u32] {
        self.data.pages.get(self.page).map_or(&[], Vec::as_slice)
    }
    pub fn ready(&self) -> bool {
        self.actions.ready()
            && self
                .ids()
                .iter()
                .all(|&id| self.cache.get(id).is_some() || self.cache.absent.contains(&id))
    }
    fn peers(&self, id: u32) -> Vec<u32> {
        self.actions
            .detail
            .as_ref()
            .filter(|data| data.id == id)
            .map(|data| &data.peers)
            .into_iter()
            .flatten()
            .copied()
            .filter(|p| self.ids().contains(p))
            .collect()
    }
    pub fn description(&self) -> String {
        let ids = self.ids();
        let (p, n) = if ids.is_empty() {
            (0, 0)
        } else {
            (self.page + 1, self.data.pages.len())
        };
        let mut line = format!(
            "page={p}/{n} count={} first={} painted={}",
            ids.len(),
            ids.first().unwrap_or(&0),
            self.painted > 0
        );
        if let Some(id) = self.detail {
            line += &format!(
                " detail={id} similar={}",
                self.peers(id)
                    .iter()
                    .map(u32::to_string)
                    .collect::<Vec<_>>()
                    .join(",")
            );
        }
        if let Some(detail) = &self.actions.detail {
            line += &format!(" {} original={}", detail.sources, detail.image.is_some())
        }
        let name = self
            .data
            .artists
            .iter()
            .filter(|a| a.2)
            .map(|a| a.1.as_str())
            .collect::<Vec<_>>()
            .join(",");
        line += &format!(
            " artist={name} theme={} layout={} panel={:?} fullscreen={} visible={} visited={} {}",
            if self.data.display.dark {
                "dark"
            } else {
                "light"
            },
            if self.data.display.horizontal {
                "justified"
            } else {
                "masonry"
            },
            self.bar.panel,
            self.bar.fullscreen,
            self.visible,
            self.visited.len(),
            self.status
        );
        line
    }

    fn reset(&mut self) {
        self.bar.tiers = None;
        self.page = 0;
        self.detail = None;
        self.offset = 0.;
    }

    pub fn paint(&mut self, ctx: &egui::Context, scroll: Option<f32>) -> Result<()> {
        self.actions.update(&mut self.data, self.detail)?;
        self.page = self.page.min(self.data.pages.len().saturating_sub(1));
        let old = self.data.display;
        let key = |k| ctx.input(|i| i.key_pressed(k));
        if !ctx.wants_keyboard_input() {
            if key(Key::Escape) {
                if self.bar.tiers.take().is_none() && self.bar.panel.take().is_none() {
                    if self.detail.take().is_none() {
                        self.bar.fullscreen = false
                    }
                }
            } else if key(Key::F11) {
                self.bar.fullscreen = !self.bar.fullscreen
            } else if self.bar.panel.is_none() {
                if key(Key::Space)
                    && let Some((id, _, value)) = self.data.artists.first_mut()
                {
                    *value = !*value;
                    self.actions.queue(Request::Select(*id, *value))?;
                    self.reset();
                }
                if key(Key::Enter) {
                    self.detail = self.ids().first().copied()
                }
                if key(Key::F5) && self.detail.is_none() {
                    self.cache.refresh();
                    self.actions.queue(Request::Refresh)?
                }
                if key(Key::T) {
                    self.data.display.dark = !self.data.display.dark
                }
                if key(Key::L) {
                    self.data.display.horizontal = !self.data.display.horizontal
                }
                for (k, p) in [
                    (Key::A, Panel::Artists),
                    (Key::D, Panel::Downloads),
                    (Key::C, Panel::Crawl),
                    (Key::S, Panel::Settings),
                ] {
                    if key(k) {
                        self.bar.panel = Some(p)
                    }
                }
            }
        }
        let dy = if self.bar.panel.is_none() && self.detail.is_none() {
            -ctx.input(|i| i.smooth_scroll_delta.y)
        } else {
            0.
        };
        if self.detail.is_none()
            && self.bar.panel.is_none()
            && ctx.input(|i| {
                i.pointer.hover_pos().is_some_and(|pos| {
                    pos.x >= i.screen_rect().right() - 4.
                        && pos.x - i.pointer.delta().x < i.screen_rect().right() - 4.
                })
            })
        {
            self.bar.panel = Some(Panel::Notices);
        }
        if dy != 0. || self.detail.is_some() || self.bar.panel.is_some() {
            self.bar.tiers = None;
        }
        navigation::track(self, ctx, dy);
        let inset = navigation::show(self, ctx);
        let ids = self
            .data
            .pages
            .get(self.page)
            .map_or(&[][..], Vec::as_slice);
        self.cache.sync(ctx, ids)?;
        self.painted = 0;
        self.visible = 0;
        let mut download = None;
        egui::CentralPanel::default().show(ctx, |ui| {
            let mut area = ui.available_rect_before_wrap();
            let top = area.top() + inset;
            area.min.y = area.top() - 8.;
            area.max.y += 8.;
            if ids.is_empty() {
                ui.centered_and_justified(|ui| {
                    ui.label(if self.actions.ready() {
                        "暂无作品 · 打开画师列表调整选择"
                    } else {
                        "正在准备作品…"
                    })
                });
                return;
            }
            if let Some(id) = self.detail {
                self.visited.insert(id);
                if let Some(tex) = self
                    .actions
                    .detail
                    .as_ref()
                    .filter(|d| d.id == id)
                    .and_then(|d| d.image.as_ref())
                    .or_else(|| self.cache.get(id))
                {
                    let turn = self.turns.get(&id).copied().unwrap_or_default();
                    let size = tex.size_vec2();
                    let dims = if turn % 2 == 1 {
                        vec2(size.y, size.x)
                    } else {
                        size
                    };
                    let scale = (area.size() / dims).min_elem();
                    card::image(
                        ui.painter(),
                        Rect::from_center_size(area.center(), size * scale),
                        tex,
                        false,
                        turn,
                    );
                    self.painted = 1;
                } else if self.cache.absent.contains(&id) {
                    ui.centered_and_justified(|ui| ui.label("暂无封面或本地原图"));
                }
                self.visible = 1;
                return;
            }
            let (cards, total) =
                waterfall::layout(&self.data, ctx.screen_rect().width(), area.width(), ids);
            let limit = (total + top - area.bottom()).max(0.);
            self.offset = scroll.map_or_else(
                || (self.offset + dy).clamp(0., limit),
                |fraction| fraction * limit,
            );
            let painter = ui.painter().with_clip_rect(area);
            for (id, rect) in cards {
                let rect = rect.translate(vec2(area.left(), top - self.offset));
                if !area.intersects(rect) {
                    continue;
                }
                self.visible += 1;

                for (spread, alpha) in [(3., 10), (2., 18), (1., 28)] {
                    painter.rect_stroke(
                        rect.translate(vec2(0., 1.)).expand(spread),
                        5,
                        egui::Stroke::new(1.0f32, Color32::from_black_alpha(alpha)),
                        egui::StrokeKind::Inside,
                    );
                }
                let response =
                    ui.interact(rect.intersect(area), ui.id().with(id), egui::Sense::click());
                let p = painter.with_clip_rect(rect.intersect(area));
                let data = &self.data.cards[&id];
                let turn = self.turns.get(&id).copied().unwrap_or_default();
                if let Some(tex) = self.cache.get(id) {
                    self.painted += 1;
                    card::image(&p, rect, tex, self.data.display.horizontal, turn);
                } else {
                    p.rect_filled(rect, 4, Color32::from_gray(220));
                    if self.cache.absent.contains(&id) {
                        p.text(
                            rect.center(),
                            egui::Align2::CENTER_CENTER,
                            "暂无封面",
                            egui::FontId::proportional(13.),
                            Color32::DARK_GRAY,
                        );
                    }
                }
                card::overlay(
                    &p,
                    rect,
                    data,
                    self.data.display,
                    self.data.downloads.get(&id).map(String::as_str),
                );
                if self.bar.panel.is_none()
                    && (response.contains_pointer()
                        || response.has_focus()
                        || self.bar.tiers.is_some_and(|t| t.0 == id))
                {
                    let angle = self.turns.entry(id).or_default();
                    if card::actions(
                        ui,
                        &p,
                        rect,
                        id,
                        data.link.as_deref(),
                        angle,
                        &mut self.bar.tiers,
                    ) {
                        download = Some(id);
                    }
                }
                if self.visited.contains(&id) {
                    painter.hline(
                        rect.shrink(5.).x_range(),
                        rect.bottom() + 2.,
                        egui::Stroke::new(2.0f32, crate::theme::VISITED),
                    );
                }
                if response.clicked() && self.bar.panel.is_none() {
                    self.detail = Some(id)
                }
                response.context_menu(|ui| {
                    ui.label(format!("作品 #{id}"));
                    if ui.button("下载原图").clicked() {
                        download = Some(id);
                        ui.close_menu()
                    }
                });
            }
        });
        if self.bar.panel.is_none() {
            if self.detail.is_none() {
                card::floating(self, ctx);
            } else {
                egui::Area::new("detail-download".into())
                    .anchor(egui::Align2::RIGHT_BOTTOM, vec2(-16., -16.))
                    .show(ctx, |ui| {
                        if ui.button("下载原图").clicked() {
                            download = self.detail;
                        }
                    });
            }
        }
        let chosen = card::tier_menu(self, ctx);
        if let Some(id) = chosen.map(|t| t.0).or(download) {
            self.bar.tiers = None;
            self.bar.panel = Some(Panel::Downloads);
            let angle = u16::from(self.turns.get(&id).copied().unwrap_or_default()) * 90;
            let mut args = vec!["add".into(), id.to_string(), format!("angle={angle}")];
            if let Some((_, tier)) = chosen {
                args.push(format!("tier={tier}"));
            }
            self.management.download(&self.runtime, args)?;
        }
        manage::show(self, ctx)?;
        if old != self.data.display {
            let reload = old.strict != self.data.display.strict;
            if reload {
                self.reset()
            }
            self.data.display.apply(ctx);
            self.actions
                .queue(Request::Display(self.data.display, reload))?;
            ctx.request_repaint();
        }
        self.actions.update(&mut self.data, self.detail)?;
        let busy =
            !self.ready() || scroll.is_some() || ctx.input(|i| i.smooth_scroll_delta.y.abs() > 0.);
        self.runtime.busy.send_if_modified(|v| {
            let changed = *v != busy;
            *v = busy;
            changed
        });
        Ok(())
    }
}
