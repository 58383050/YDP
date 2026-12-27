mod card;
mod hotkeys;
mod icons;
mod manage;
mod navigation;
mod notices;
mod preview;
mod replay;
use crate::{
    Result,
    cache::Cache,
    interaction::Request,
    sample::{CardId, Snapshot},
    waterfall,
};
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
    runtime: std::sync::Arc<crate::runtime::Runtime>,
    page: usize,
    return_page: usize,
    window: waterfall::Window,
    detail: Option<CardId>,
    viewer: preview::Viewer,
    keys: hotkeys::Bindings,
    offset: f32,
    visited: HashSet<CardId>,
    turns: std::collections::HashMap<CardId, u8>,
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
        Self::window(ctx, data, runtime.into())
    }

    fn window(
        ctx: &egui::Context,
        data: Snapshot,
        runtime: std::sync::Arc<crate::runtime::Runtime>,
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
            return_page: 0,
            window: Default::default(),
            detail: None,
            viewer: Default::default(),
            keys: hotkeys::Bindings::load()?,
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
        let owner = std::sync::Arc::into_inner(self.runtime);
        if let Some(runtime) = &owner {
            runtime.busy.send_replace(false);
            runtime.writer.close_imports();
        }
        let management = self.management.finish();
        let view = self.actions.finish();
        let drained = owner.map_or(Ok(()), crate::runtime::Runtime::finish);
        management.and(view).and(drained)
    }
    fn ids(&self) -> &[CardId] {
        self.data.pages.get(self.page).map_or(&[], Vec::as_slice)
    }
    pub fn ready(&self) -> bool {
        self.actions.ready() && self.cache.ready()
    }
    fn sequence(&self) -> Vec<CardId> {
        self.data
            .pages
            .iter()
            .take(self.page + 1)
            .skip(self.window.first)
            .flatten()
            .copied()
            .collect()
    }
    fn peers(&self, id: CardId) -> Vec<CardId> {
        self.actions
            .detail
            .as_ref()
            .filter(|data| data.id == id)
            .map(|data| &data.peers)
            .into_iter()
            .flatten()
            .copied()
            .filter(|p| self.viewer.contains(*p))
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
            ids.first().map_or(0, |id| id.work),
            self.painted > 0
        );
        if let Some(id) = self.detail {
            line += &format!(
                " detail={id} similar={}",
                self.peers(id)
                    .iter()
                    .map(CardId::to_string)
                    .collect::<Vec<_>>()
                    .join(",")
            );
        }
        if let Some(detail) = &self.actions.detail {
            line += &format!(
                " image={} tags={} original={}",
                self.data
                    .cards
                    .get(&detail.id)
                    .and_then(|c| c.source.as_deref())
                    .unwrap_or("-"),
                detail.tag_source,
                self.actions.hd.image.is_some()
            );
            if let Some(image) = &self.actions.hd.image {
                let [w, h] = image.size();
                line += &format!(" pixels={w}x{h}");
            }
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

    fn select(&mut self, changes: Vec<(i64, bool)>, only: Option<i64>) -> Result<()> {
        self.return_page = 0;
        self.reset();
        if changes.is_empty() && self.data.only == only {
            return Ok(());
        }
        let values = changes
            .iter()
            .copied()
            .collect::<std::collections::HashMap<_, _>>();
        self.actions.queue(Request::Select(changes, only))?;
        for (id, _, selected) in &mut self.data.artists {
            if let Some(value) = values.get(id) {
                *selected = *value;
            }
        }
        Ok(())
    }

    fn reset(&mut self) {
        self.bar.tiers = None;
        self.window.first = 0;
        self.page = 0;
        self.detail = None;
        self.offset = 0.;
    }

    fn sync_view(&mut self) -> Result<()> {
        if self.detail.is_some() && self.viewer.sequence.is_empty() {
            self.viewer.sequence = self.sequence();
        }
        let following = self.viewer.following(self.detail, self.data.display);
        let prior = self.data.only;
        self.actions
            .update(&mut self.data, self.detail, following, &mut self.status)?;
        if prior.is_some() && self.data.only.is_none() {
            self.page =
                std::mem::take(&mut self.return_page).min(self.data.pages.len().saturating_sub(1));
            self.window.first = self.page;
            self.offset = 0.;
        }
        Ok(())
    }

    pub fn paint(&mut self, ctx: &egui::Context, scroll: Option<f32>) -> Result<()> {
        self.sync_view()?;
        self.page = self.page.min(self.data.pages.len().saturating_sub(1));
        let old = self.data.display;
        let key = |k| ctx.input(|i| i.key_pressed(k));
        let recording = self.bar.panel == Some(Panel::Settings) && self.keys.capture(ctx);
        let escape = !recording && key(Key::Escape);
        if escape && self.detail.is_some() && (self.bar.panel.is_some() || self.bar.tiers.is_some())
        {
            preview::consume_escape(self);
        }
        let popup = ctx.memory(|m| m.any_popup_open());
        if escape && !popup && self.bar.tiers.take().is_none() {
            if self.bar.panel.is_some() {
                manage::dismiss(self, ctx);
            } else if self.detail.is_none() {
                if self.bar.cancel_page_edit(ctx) {
                    self.status.clear();
                } else {
                    self.bar.fullscreen = false;
                }
            }
        }
        if !recording
            && !escape
            && !popup
            && !self.bar.typing(ctx)
            && self.detail.is_none()
            && !ctx.input(|i| i.modifiers.any())
        {
            if key(Key::F11) {
                self.bar.fullscreen = !self.bar.fullscreen
            } else if self.bar.panel.is_none() && self.bar.tiers.is_none() {
                // A dismissed drawer restores button focus. Enter belongs to that
                // button, but letter shortcuts still work outside the page editor.
                if key(Key::Enter) && !ctx.wants_keyboard_input() {
                    self.detail = self.ids().first().copied();
                    self.viewer.sequence = self.sequence();
                    self.viewer.opened_by_enter = true;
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
        let zoom = ctx.input(|i| i.zoom_delta());
        if zoom != 1. && self.detail.is_none() {
            ctx.set_zoom_factor((ctx.zoom_factor() * zoom).clamp(0.5, 3.));
        }
        let dy = if self.bar.panel.is_none()
            && self.detail.is_none()
            && !popup
            && !ctx.input(|i| i.modifiers.ctrl)
        {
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
        if dy != 0. || self.bar.panel.is_some() {
            self.bar.tiers = None;
        }
        navigation::track(self, ctx, dy);
        let inset = navigation::show(self, ctx);
        navigation::new_site(self, ctx)?;
        if self.detail.is_none() {
            self.viewer = Default::default();
        }
        self.painted = 0;
        self.visible = 0;
        let mut download = None;
        egui::CentralPanel::default()
            .show(ctx, |ui| -> Result<()> {
                if let Some(id) = self.detail {
                    self.cache.sync(ctx, &[id])?;
                    self.visited.insert(id);
                    self.visible = 1;
                    ui.set_clip_rect(ctx.screen_rect());
                    download = preview::show(self, ui);
                    return Ok(());
                }
                let ids = self
                    .data
                    .pages
                    .get(self.page)
                    .map_or(&[][..], Vec::as_slice);
                if self.bar.panel.is_some() {
                    ui.disable();
                }
                let mut area = ui.available_rect_before_wrap();
                let top = area.top() + inset;
                area.min.y = area.top() - 8.;
                area.max.y += 8.;
                if ids.is_empty() {
                    self.cache.sync(ctx, &[])?;
                    ui.centered_and_justified(|ui| {
                        ui.label(if self.actions.ready() {
                            "暂无作品 · 打开画师列表调整选择"
                        } else {
                            "正在准备作品…"
                        })
                    });
                    return Ok(());
                }
                let total = self.window.position(
                    &self.data,
                    self.page,
                    self.actions.revision,
                    area.width(),
                    ctx.screen_rect().width(),
                );
                let more = self.page + 1 < self.data.pages.len();
                let limit = (total + top - area.bottom() + if more { 52. } else { 0. }).max(0.);
                self.offset = scroll.map_or_else(
                    || (self.offset + dy).clamp(0., limit),
                    |fraction| fraction * limit,
                );
                let from = self.offset + area.top() - top;
                let to = from + area.height();
                let cards = self.window.visible(from, to);
                let wanted =
                    if self.page == self.window.first && ids.len() <= crate::sample::PAGE_SIZE {
                        ids.to_vec()
                    } else {
                        self.window
                            .visible(from - 96., to + 96.)
                            .map(|(id, _)| id)
                            .collect()
                    };
                self.cache.sync(ctx, &wanted)?;
                if more {
                    let button = Rect::from_center_size(
                        egui::pos2(area.center().x, total + top - self.offset + 20.),
                        vec2(112., 34.),
                    );
                    let clicked = area.intersects(button)
                        && ui.put(button, egui::Button::new("加载更多")).clicked();
                    if clicked || (scroll.is_none() && dy > 0. && total - to <= 640.) {
                        self.page += 1;
                        ctx.request_repaint();
                    }
                }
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
                        self.data
                            .downloads
                            .get(&(id.work, id.page.unwrap_or(0)))
                            .map(String::as_str),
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
                Ok(())
            })
            .inner?;
        if self.detail.is_none() && self.bar.panel.is_none() {
            card::floating(self, ctx);
        }
        let chosen = card::tier_menu(self, ctx);
        if let Some(id) = chosen.map(|t| t.0).or(download) {
            self.bar.tiers = None;
            self.bar.panel = Some(Panel::Downloads);
            let angle = u16::from(self.turns.get(&id).copied().unwrap_or_default()) * 90;
            let mut args = vec![
                "add".into(),
                id.work.to_string(),
                format!("angle={angle}"),
                format!("page={}", id.page.unwrap_or(0)),
            ];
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
        self.sync_view()?;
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
