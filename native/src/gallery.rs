use crate::{Result, cache::Cache, sample::Snapshot};
use eframe::egui::{self, Color32, Key, Pos2, Rect, vec2};

// @state-holder Per-window navigation, updated by paint from native or replayed input.
// The immutable catalog and texture owner expire with the root window.
pub struct Gallery {
    data: Snapshot,
    pub cache: Cache,
    page: usize,
    selected: bool,
    detail: Option<u32>,
    offset: f32,
    pub visible: usize,
    pub painted: usize,
}

impl Gallery {
    pub fn new(ctx: &egui::Context, data: Snapshot) -> Self {
        Self {
            data,
            cache: Cache::new(ctx.clone()),
            page: 0,
            selected: true,
            detail: None,
            offset: 0.,
            visible: 0,
            painted: 0,
        }
    }
    fn ids(&self) -> &[u32] {
        if self.selected {
            self.data.pages.get(self.page).map_or(&[], Vec::as_slice)
        } else {
            &[]
        }
    }
    pub fn ready(&self) -> bool {
        self.ids().iter().all(|&id| self.cache.get(id).is_some())
    }
    fn peers(&self, id: u32) -> Vec<u32> {
        self.data
            .groups
            .get(&id)
            .into_iter()
            .flatten()
            .copied()
            .filter(|&p| p != id)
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
        line
    }
    pub fn paint(&mut self, ctx: &egui::Context, scroll: Option<f32>) -> Result<()> {
        let key = |k| ctx.input(|i| i.key_pressed(k));
        let last = self.data.pages.len().saturating_sub(1);
        egui::TopBottomPanel::top("navigation").show(ctx, |ui| {
            ui.add_space(6.);
            ui.horizontal(|ui| {
                ui.heading("R275");
                ui.separator();
                let changed = ui.checkbox(&mut self.selected, "Studio 01").changed();
                if key(Key::Space) {
                    self.selected = !self.selected
                }
                let old = self.page;
                if ui
                    .add_enabled(
                        self.selected && self.page > 0,
                        egui::Button::new("Previous"),
                    )
                    .clicked()
                    || key(Key::PageUp)
                {
                    self.page = self.page.saturating_sub(1);
                }
                ui.label(format!(
                    "{} / {}",
                    if self.ids().is_empty() {
                        0
                    } else {
                        self.page + 1
                    },
                    if self.selected {
                        self.data.pages.len()
                    } else {
                        0
                    }
                ));
                if self.selected
                    && (ui
                        .add_enabled(self.page < last, egui::Button::new("Next"))
                        .clicked()
                        || key(Key::PageDown))
                {
                    self.page = (self.page + 1).min(last);
                }
                if changed || key(Key::Space) {
                    self.page = 0
                }
                if changed || key(Key::Space) || old != self.page {
                    self.detail = None;
                    self.offset = 0.;
                }
                if key(Key::Enter) {
                    self.detail = self.ids().first().copied()
                }
                if key(Key::Escape) {
                    self.detail = None
                }
                ui.separator();
                if let Some(id) = self.detail {
                    if ui.button("Back").clicked() {
                        self.detail = None
                    }
                    ui.label(format!("Work {id}   /   Similar"));
                    for peer in self.peers(id) {
                        if ui.button(peer.to_string()).clicked() {
                            self.detail = Some(peer)
                        }
                    }
                } else {
                    ui.label(format!("{} works", self.ids().len()));
                }
            });
            ui.add_space(6.);
        });
        let ids = if self.selected {
            self.data
                .pages
                .get(self.page)
                .map_or(&[][..], Vec::as_slice)
        } else {
            &[]
        };
        self.cache.sync(ctx, ids)?;
        self.painted = 0;
        self.visible = 0;
        egui::CentralPanel::default().show(ctx, |ui| {
            let area = ui.available_rect_before_wrap();
            if ids.is_empty() {
                ui.centered_and_justified(|ui| ui.label("No works selected"));
                return;
            }
            if let Some(id) = self.detail {
                if let Some(tex) = self.cache.get(id) {
                    let size = tex.size_vec2();
                    let scale = (area.width() / size.x).min(area.height() / size.y);
                    ui.put(
                        Rect::from_center_size(area.center(), size * scale),
                        egui::Image::new(tex).fit_to_exact_size(size * scale),
                    );
                    self.painted = 1;
                }
                self.visible = 1;
                return;
            }
            let cols = (area.width() / 185.).floor().max(1.) as usize;
            let width = (area.width() + 8.) / cols as f32 - 8.;
            let mut heights = vec![0f32; cols];
            let mut cards = Vec::with_capacity(ids.len());
            for &id in ids {
                let Some(tex) = self.cache.get(id) else {
                    continue;
                };
                let (col, &y) = heights
                    .iter()
                    .enumerate()
                    .min_by(|a, b| a.1.total_cmp(b.1))
                    .unwrap();
                let size = tex.size_vec2();
                let h = width * size.y / size.x;
                cards.push((
                    id,
                    Rect::from_min_size(Pos2::new(col as f32 * (width + 8.), y), vec2(width, h)),
                ));
                heights[col] += h + 8.;
            }
            let limit = (heights.into_iter().fold(0., f32::max) - area.height()).max(0.);
            self.offset = scroll.map_or_else(
                || (self.offset - ctx.input(|i| i.smooth_scroll_delta.y)).clamp(0., limit),
                |fraction| fraction * limit,
            );
            for (id, rect) in cards {
                let rect = rect.translate(area.min.to_vec2() - vec2(0., self.offset));
                if !area.intersects(rect) {
                    continue;
                }
                self.visible += 1;
                let tex = self.cache.get(id).unwrap();
                ui.painter().image(
                    tex.id(),
                    rect,
                    Rect::from_min_max(Pos2::ZERO, Pos2::new(1., 1.)),
                    Color32::WHITE,
                );
                self.painted += 1;
                let response = ui.interact(rect, ui.id().with(id), egui::Sense::click());
                if response.clicked() {
                    self.detail = Some(id)
                }
            }
        });
        Ok(())
    }
}

pub fn replay(data: Snapshot, actions: &[String]) -> Result<()> {
    let ctx = egui::Context::default();
    let mut gallery = Gallery::new(&ctx, data);
    for action in std::iter::once("start").chain(actions.iter().map(String::as_str)) {
        let mut input = egui::RawInput {
            screen_rect: Some(Rect::from_min_size(Pos2::ZERO, vec2(1200., 800.))),
            ..Default::default()
        };
        let key = match action {
            "start" => None,
            "open" => Some(Key::Enter),
            "back" => Some(Key::Escape),
            "next" => Some(Key::PageDown),
            "previous" => Some(Key::PageUp),
            "toggle" => Some(Key::Space),
            _ => return Err("unknown action".into()),
        };
        if let Some(key) = key {
            for pressed in [true, false] {
                input.events.push(egui::Event::Key {
                    key,
                    physical_key: None,
                    pressed,
                    repeat: false,
                    modifiers: Default::default(),
                });
            }
        }
        let start = std::time::Instant::now();
        loop {
            let mut result = Ok(());
            let output = ctx.run(input.take(), |ctx| result = gallery.paint(ctx, None));
            result?;
            if gallery.ready() {
                let meshes = ctx.tessellate(output.shapes, output.pixels_per_point);
                let textured = meshes.iter().any(|p| match &p.primitive {
                    egui::epaint::Primitive::Mesh(m) => {
                        m.texture_id != egui::TextureId::default() && !m.indices.is_empty()
                    }
                    _ => false,
                });
                if gallery.painted > 0 && !textured {
                    return Err("missing textured mesh".into());
                }
                println!(
                    "peak={} uploads={} {}",
                    gallery.cache.peak,
                    gallery.cache.uploads,
                    gallery.description()
                );
                break;
            }
            if start.elapsed().as_secs() > 4 {
                return Err("decode timeout".into());
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
    }
    Ok(())
}
