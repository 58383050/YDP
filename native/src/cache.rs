use eframe::egui::{self, ColorImage, TextureHandle};
use std::{
    collections::HashMap,
    sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
        mpsc,
    },
    thread,
};

type Frame = std::result::Result<ColorImage, String>;

fn decode(id: u32) -> Frame {
    let bytes = std::fs::read(format!("covers/{id}.webp")).map_err(|e| e.to_string())?;
    let mut reader = image::ImageReader::new(std::io::Cursor::new(bytes))
        .with_guessed_format()
        .map_err(|e| e.to_string())?;
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(2048);
    limits.max_image_height = Some(2048);
    limits.max_alloc = Some(32 * 1024 * 1024);
    reader.limits(limits);
    let pixels = reader.decode().map_err(|e| e.to_string())?.into_rgba8();
    Ok(ColorImage::from_rgba_unmultiplied(
        [pixels.width() as _, pixels.height() as _],
        &pixels,
    ))
}

// @state-holder Texture residency belongs to one immutable snapshot and one device.
// Only sync() mutates it. Dropping the receiver releases the bounded worker.
pub struct Cache {
    handles: HashMap<u32, (TextureHandle, u64)>,
    request: mpsc::Sender<(usize, Vec<u32>)>,
    ready: mpsc::Receiver<(usize, u32, Frame)>,
    generation: Arc<AtomicUsize>,
    wanted: Vec<u32>,
    tick: u64,
    pub bytes: usize,
    pub uploads: usize,
    pub peak: usize,
}

impl Cache {
    pub fn new(ctx: egui::Context) -> Self {
        let (request, rx) = mpsc::channel::<(usize, Vec<u32>)>();
        let (tx, ready) = mpsc::sync_channel(6);
        let generation = Arc::new(AtomicUsize::new(0));
        let latest = generation.clone();
        thread::spawn(move || {
            for (epoch, ids) in rx {
                for id in ids {
                    if latest.load(Ordering::Acquire) != epoch {
                        break;
                    }
                    if tx.send((epoch, id, decode(id))).is_err() {
                        return;
                    }
                    ctx.request_repaint();
                }
            }
        });
        Self {
            handles: HashMap::new(),
            request,
            ready,
            generation,
            wanted: vec![],
            tick: 0,
            bytes: 0,
            uploads: 0,
            peak: 0,
        }
    }

    pub fn get(&self, id: u32) -> Option<&TextureHandle> {
        self.handles.get(&id).map(|t| &t.0)
    }

    pub fn sync(&mut self, ctx: &egui::Context, ids: &[u32]) -> crate::Result<()> {
        self.tick += 1;
        if ids != self.wanted {
            let epoch = self.generation.fetch_add(1, Ordering::AcqRel) + 1;
            self.wanted = ids.to_vec();
            let missing = ids
                .iter()
                .copied()
                .filter(|id| !self.handles.contains_key(id))
                .collect();
            self.request.send((epoch, missing))?;
        }
        for id in ids {
            if let Some(t) = self.handles.get_mut(id) {
                t.1 = self.tick
            }
        }
        // One 192x240 RGBA tile at most, eleven per paint stay below 2 MiB.
        for _ in 0..11 {
            let Ok((epoch, id, pixels)) = self.ready.try_recv() else {
                break;
            };
            if epoch != self.generation.load(Ordering::Relaxed) {
                continue;
            }
            let pixels = pixels?;
            let cost = pixels.pixels.len() * 4;
            const CAP: usize = 10 * 1024 * 1024;
            while self.bytes + cost > CAP {
                let victim = *self
                    .handles
                    .iter()
                    .filter(|(_, (_, tick))| *tick != self.tick)
                    .min_by_key(|(_, (_, tick))| *tick)
                    .ok_or("page exceeds texture budget")?
                    .0;
                self.bytes -= self.handles.remove(&victim).unwrap().0.byte_size();
            }
            let tex = ctx.load_texture(id.to_string(), pixels, egui::TextureOptions::LINEAR);
            self.handles.insert(id, (tex, self.tick));
            self.bytes += cost;
            self.peak = self.peak.max(self.bytes);
            self.uploads += 1;
        }
        Ok(())
    }
}
