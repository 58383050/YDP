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

type Frame = std::result::Result<Option<ColorImage>, String>;

fn decode(id: u32) -> Frame {
    let path = r275_lab::media::cover_path(id.into(), None).map_err(|e| e.to_string())?;
    let frame = match r275_lab::media::load(path, 2048) {
        Ok(frame) => frame,
        Err(e)
            if e.downcast_ref::<std::io::Error>()
                .is_some_and(|e| e.kind() == std::io::ErrorKind::NotFound) =>
        {
            return Ok(None);
        }
        Err(e) => return Err(e.to_string()),
    };
    let pixels = if frame.width() > 240 || frame.height() > 240 {
        frame.thumbnail(240, 240)
    } else {
        frame
    }
    .into_rgba8();
    Ok(Some(ColorImage::from_rgba_unmultiplied(
        [pixels.width() as _, pixels.height() as _],
        &pixels,
    )))
}

// @state-holder Texture residency belongs to one immutable snapshot and one device.
// Only sync() mutates it. Dropping the receiver releases the bounded worker.
pub struct Cache {
    handles: HashMap<u32, (TextureHandle, u64)>,
    request: mpsc::Sender<(usize, Vec<u32>)>,
    ready: mpsc::Receiver<(usize, u32, Frame)>,
    generation: Arc<AtomicUsize>,
    pub absent: std::collections::HashSet<u32>,
    wanted: Vec<u32>,
    tick: u64,
    pub bytes: usize,
    pub uploads: usize,
    pub peak: usize,
}

impl Cache {
    pub fn new(ctx: egui::Context) -> Self {
        let (request, rx) = mpsc::channel::<(usize, Vec<u32>)>();
        let (tx, ready) = mpsc::sync_channel(11);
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
            absent: Default::default(),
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

    pub fn refresh(&mut self) {
        self.wanted.clear();
        self.absent.clear();
        self.handles.clear();
        self.bytes = 0;
        self.generation.fetch_add(1, Ordering::AcqRel);
    }
    pub fn request(&mut self, ids: &[u32]) -> crate::Result<()> {
        if ids != self.wanted {
            let epoch = self.generation.fetch_add(1, Ordering::AcqRel) + 1;
            self.wanted = ids.to_vec();
            self.absent.clear();
            let missing = ids
                .iter()
                .copied()
                .filter(|id| !self.handles.contains_key(id))
                .collect();
            self.request.send((epoch, missing))?;
        }
        Ok(())
    }
    pub fn sync(&mut self, ctx: &egui::Context, ids: &[u32]) -> crate::Result<()> {
        self.tick += 1;
        self.request(ids)?;
        for id in ids {
            if let Some(t) = self.handles.get_mut(id) {
                t.1 = self.tick
            }
        }
        // Bound each upload batch to eleven thumbnails.
        for _ in 0..11 {
            let Ok((epoch, id, pixels)) = self.ready.try_recv() else {
                break;
            };
            if epoch != self.generation.load(Ordering::Relaxed) {
                continue;
            }
            let Some(pixels) = pixels? else {
                self.absent.insert(id);
                continue;
            };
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
