use crate::sample::CardId;
use eframe::egui::{self, ColorImage, TextureHandle};
use std::{
    collections::{HashMap, VecDeque},
    sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
        mpsc,
    },
    thread,
};

type Frame = std::result::Result<Option<Arc<ColorImage>>, String>;
type Batch = (usize, u32, Vec<CardId>);

pub(crate) const CAP: usize = 10 * 1024 * 1024;
fn directory() -> crate::Result<()> {
    use std::os::windows::fs::MetadataExt;
    let meta=std::fs::symlink_metadata("covers")?;
    if !meta.is_dir() || meta.file_attributes() & 0x400 != 0 {
        return Err("unsafe cover directory".into());
    }
    Ok(())
}

pub(crate) fn clear(owner:i64) -> crate::Result<()> {
    let db=crate::sample::reader()?;
    db.query_row("SELECT id FROM artist WHERE id=?", [owner], |_|Ok(()))?;
    directory()?;
    // Never remove a file still referenced by another owner. Resolve the
    // complete set of authorized paths before touching the first thumbnail.
    let mut query=db.prepare("WITH owned AS (
        SELECT DISTINCT work_id FROM crawl_work w WHERE artist_id=?1 AND NOT EXISTS
            (SELECT 1 FROM crawl_work b WHERE b.work_id=w.work_id AND b.artist_id<>?1))
        SELECT work_id,NULL FROM owned UNION SELECT work_id,page_key
        FROM work_version JOIN owned USING(work_id) WHERE page_key IS NOT NULL")?;
    let paths=query.query_map([owner],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,Option<String>>(1)?)))?
        .map(|row| {let (work,page)=row?; r275_lab::media::cover_path(work,page.as_deref())})
        .collect::<crate::Result<Vec<_>>>()?;
    let mut removed=0;
    for path in paths {
        match std::fs::remove_file(path) {
            Ok(())=>removed+=1,
            Err(e) if e.kind()==std::io::ErrorKind::NotFound=>(),
            Err(e)=>return Err(e.into()),
        }
    }
    println!("{}",serde_json::json!({"artist":owner,"removed":removed}));
    Ok(())
}

// Runs only on the decoder thread after a visible card misses disk cache.
// Failure to cache must not make a readable original inaccessible.
fn recover(id:CardId,path:&str) -> Option<image::DynamicImage> {
    use std::io::Write;
    let db=crate::sample::reader().ok()?;
    let original=r275_lab::download::original(&db,id.work,id.page.unwrap_or(0)).ok()??;
    let thumb=original.thumbnail(240,240);
    if directory().is_ok() {
        let mut bytes=std::io::Cursor::new(Vec::new());
        if thumb.write_to(&mut bytes,image::ImageFormat::WebP).is_ok()
            && let Ok(mut file)=std::fs::File::create_new(path)
            && file.write_all(bytes.get_ref()).is_err() {
                drop(file);
                let _=std::fs::remove_file(path);
        }
    }
    Some(thumb)
}

fn decode(id: CardId, edge: u32) -> Frame {
    let path =
        r275_lab::media::cover_path(id.work.into(), id.page.map(|n| format!("p{n}")).as_deref())
            .map_err(|e| e.to_string())?;
    let frame = match r275_lab::media::load(&path, 2048) {
        Ok(frame) => frame,
        Err(e)
            if e.downcast_ref::<std::io::Error>()
                .is_some_and(|e| e.kind() == std::io::ErrorKind::NotFound) =>
        {
            let Some(thumb)=recover(id,&path) else {return Ok(None)};
            thumb
        }
        Err(e) => return Err(e.to_string()),
    };
    let pixels = if frame.width() > edge || frame.height() > edge {
        frame.thumbnail(edge, edge)
    } else {
        frame
    }
    .into_rgba8();
    Ok(Some(Arc::new(ColorImage::from_rgba_unmultiplied(
        [pixels.width() as _, pixels.height() as _],
        &pixels,
    ))))
}

// @state-holder Texture residency belongs to one immutable snapshot and one device.
// Only sync() mutates it. Dropping the receiver releases the bounded worker.
pub struct Cache {
    handles: HashMap<CardId, (TextureHandle, u64)>,
    request: mpsc::Sender<Batch>,
    recent: VecDeque<(CardId, Arc<ColorImage>)>,
    hits: VecDeque<(CardId, Arc<ColorImage>)>,
    ready: mpsc::Receiver<(usize, CardId, Frame)>,
    generation: Arc<AtomicUsize>,
    pub absent: std::collections::HashSet<CardId>,
    wanted: Vec<CardId>,
    edge: u32,
    tick: u64,
    pub bytes: usize,
    pub uploads: usize,
    pub peak: usize,
    pub memory_hits: usize,
}

impl Cache {
    pub fn new(ctx: egui::Context) -> Self {
        let (request, rx) = mpsc::channel::<Batch>();
        let (tx, ready) = mpsc::sync_channel(11);
        let generation = Arc::new(AtomicUsize::new(0));
        let latest = generation.clone();
        thread::spawn(move || {
            for (epoch, edge, ids) in rx {
                for id in ids {
                    if latest.load(Ordering::Acquire) != epoch {
                        break;
                    }
                    if tx.send((epoch, id, decode(id, edge))).is_err() {
                        return;
                    }
                    ctx.request_repaint();
                }
            }
        });
        Self {
            handles: HashMap::new(),
            recent: VecDeque::new(),
            hits: VecDeque::new(),
            request,
            ready,
            generation,
            absent: Default::default(),
            wanted: vec![],
            edge: 240,
            tick: 0,
            bytes: 0,
            uploads: 0,
            peak: 0,
            memory_hits: 0,
        }
    }

    pub fn get(&self, id: CardId) -> Option<&TextureHandle> {
        self.handles.get(&id).map(|t| &t.0)
    }

    pub fn refresh(&mut self) {
        self.wanted.clear();
        self.absent.clear();
        self.handles.clear();
        self.bytes = 0;
        self.generation.fetch_add(1, Ordering::AcqRel);
        self.recent.clear();
        self.hits.clear();
    }
    pub fn ready(&self) -> bool {
        self.wanted
            .iter()
            .all(|id| self.handles.contains_key(id) || self.absent.contains(id))
    }
    pub fn request(&mut self, ids: &[CardId]) -> crate::Result<()> {
        if ids.len() * 4 * (self.edge as usize).pow(2) > CAP {
            self.edge = ((CAP / 4 / ids.len()) as f64).sqrt().floor().max(1.) as u32;
            self.refresh();
        } else if self.edge < 240 && ids.len() <= crate::sample::PAGE_SIZE / 2 {
            self.edge = 240;
            self.refresh();
        }
        if ids != self.wanted {
            let epoch = self.generation.fetch_add(1, Ordering::AcqRel) + 1;
            self.wanted = ids.to_vec();
            self.absent.retain(|id| ids.contains(id));
            // Restore decoded thumbnails locally. Only cold misses need a worker.
            self.hits.clear();
            let mut missing = Vec::new();
            for &id in ids {
                if self.handles.contains_key(&id) || self.absent.contains(&id) {
                    continue;
                }
                if let Some(index) = self.recent.iter().position(|(key, _)| *key == id) {
                    let hit = self.recent.remove(index).unwrap();
                    self.hits.push_back(hit.clone());
                    self.recent.push_back(hit);
                } else {
                    missing.push(id);
                }
            }
            if !missing.is_empty() {
                self.request.send((epoch, self.edge, missing))?;
            }
        }
        Ok(())
    }
    pub fn sync(&mut self, ctx: &egui::Context, ids: &[CardId]) -> crate::Result<()> {
        self.tick += 1;
        self.request(ids)?;
        for id in ids {
            if let Some(t) = self.handles.get_mut(id) {
                t.1 = self.tick
            }
        }
        // Bound each upload batch to eleven thumbnails.
        for _ in 0..11 {
            let (id, pixels) = if let Some(hit) = self.hits.pop_front() {
                self.memory_hits+=1;
                hit
            } else {
                let Ok((epoch, id, pixels)) = self.ready.try_recv() else {
                    return Ok(());
                };
                if epoch != self.generation.load(Ordering::Relaxed) {
                    continue;
                }
                let Some(pixels) = pixels? else {
                    self.absent.insert(id);
                    continue;
                };
                // Two pages, each thumbnail at most 240 x 240 RGBA.
                if self.recent.len() == 2 * crate::sample::PAGE_SIZE {
                    self.recent.pop_front();
                }
                self.recent.push_back((id, pixels.clone()));
                (id, pixels)
            };
            let cost = pixels.pixels.len() * 4;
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
            let tex = ctx.load_texture(
                id.to_string(),
                egui::ImageData::Color(pixels),
                egui::TextureOptions::LINEAR,
            );
            self.handles.insert(id, (tex, self.tick));
            self.bytes += cost;
            self.peak = self.peak.max(self.bytes);
            self.uploads += 1;
        }
        // A full batch can leave local hits or queued receipts without a new wake.
        if !self.ready() {
            ctx.request_repaint();
        }
        Ok(())
    }
}
