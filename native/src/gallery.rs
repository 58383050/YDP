use crate::{Result, cache::Cache, sample::Snapshot};
use eframe::egui::{self, Color32, Key, Pos2, Rect, vec2};

// @state-holder Per-window navigation, updated by paint from native or replayed input.
// The immutable catalog and texture owner expire with the root window.
pub struct Gallery {
    data: Snapshot,
    pub cache: Cache,
    actions: crate::interaction::Actions,
    login: Option<std::thread::JoinHandle<Result<()>>>,
    status: String,
    runtime: crate::runtime::Runtime,
    page: usize,
    selected: bool,
    detail: Option<u32>,
    offset: f32,
    pub visible: usize,
    pub painted: usize,
}

impl Gallery {
    pub fn new(ctx: &egui::Context, (data, runtime): (Snapshot, crate::runtime::Runtime)) -> Self {
        Self {
            selected: data.selected,
            data,
            actions: crate::interaction::Actions::new(ctx.clone(), runtime.writer.clone()),
            runtime,
            login: None,
            status: String::new(),
            cache: Cache::new(ctx.clone()),
            page: 0,
            detail: None,
            offset: 0.,
            visible: 0,
            painted: 0,
        }
    }
    pub fn finish(mut self) -> Result<()> {
        let view = self.actions.finish();
        let drained = self.runtime.finish();
        if let Some(login) = self.login {
            login.join().map_err(|_| "login worker failed")??
        }
        view.and(drained)
    }
    fn ids(&self) -> &[u32] {
        if self.selected {
            self.data.pages.get(self.page).map_or(&[], Vec::as_slice)
        } else {
            &[]
        }
    }
    pub fn ready(&self) -> bool {
        self.actions.ready() && self.ids().iter().all(|&id| self.cache.get(id).is_some())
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
            line += &format!(" {}", detail.sources)
        }
        line += &format!(" artist={}", self.data.name);
        line
    }
    pub fn paint(&mut self, ctx: &egui::Context, scroll: Option<f32>) -> Result<()> {
        let key = |k| ctx.input(|i| i.key_pressed(k));
        let last = self.data.pages.len().saturating_sub(1);
        let before = self.selected;
        if self.login.as_ref().is_some_and(|task| task.is_finished()) {
            self.status = match self.login.take().unwrap().join() {
                Ok(Ok(())) => "Bilibili verified".into(),
                Ok(Err(e)) => {
                    eprintln!("{e}");
                    "Bilibili sign-in incomplete".into()
                }
                Err(_) => "Bilibili sign-in failed".into(),
            };
        }
        self.actions.update(None, self.detail)?;
        egui::TopBottomPanel::top("navigation").show(ctx, |ui| {
            ui.add_space(6.);
            ui.horizontal(|ui| {
                ui.heading("R275");
                ui.separator();
                let changed = ui.checkbox(&mut self.selected, &self.data.name).changed();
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
                    if let Some(detail) = &self.actions.detail
                        && detail.id == id
                    {
                        ui.label(&detail.sources);
                    }
                    for peer in self.peers(id) {
                        if ui.button(peer.to_string()).clicked() {
                            self.detail = Some(peer)
                        }
                    }
                } else {
                    ui.label(format!("{} works", self.ids().len()));
                    if ui
                        .add_enabled(
                            self.login.is_none(),
                            egui::Button::new("Sign in to Bilibili"),
                        )
                        .clicked()
                    {
                        self.status = "Waiting for mobile confirmation".into();
                        self.login = Some(std::thread::spawn(|| {
                            r275_lab::login::command(&["BILIBILI".into()])
                        }));
                    }
                    if self.login.is_some() {
                        ctx.request_repaint_after(std::time::Duration::from_millis(100))
                    }
                    ui.label(&self.status);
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
        self.actions.update(
            (before != self.selected).then_some(self.selected),
            self.detail,
        )?;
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

pub fn replay(
    data: (Snapshot, crate::runtime::Runtime),
    actions: &[String],
    render: bool,
) -> Result<()> {
    let ctx = egui::Context::default();
    let mut surface = crate::raster::Raster::default();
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
            if render {
                surface.paint(&ctx, output.clone(), 1200, 800)?
            }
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
    if render {
        for pixel in surface.pixels.chunks_exact_mut(4) {
            pixel.swap(0, 2);
            pixel[3] = 255
        }
        let mut file = std::fs::File::create_new("view.png")?;
        image::write_buffer_with_format(
            &mut file,
            &surface.pixels,
            1200,
            800,
            image::ExtendedColorType::Rgba8,
            image::ImageFormat::Png,
        )?;
    }
    gallery.finish()
}
