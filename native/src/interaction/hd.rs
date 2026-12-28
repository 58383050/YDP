use super::*;
use tokio::sync::watch;
type Target = (CardId, String);
type Plan = (u64, u64, usize, Vec<Target>);
type Frame = (u64, Option<egui::TextureHandle>, &'static str);

// @state-holder This worker never queues an obsolete network request behind a new click.
pub(crate) struct Loader {
    target: Option<Target>,
    epoch: u64,
    send: Option<watch::Sender<Plan>>,
    revision: u64,
    limit: usize,
    frames: mpsc::Receiver<Frame>,
    worker: Option<thread::JoinHandle<Result<()>>>,
    pub image: Option<egui::TextureHandle>,
    pub pending: bool,
    pub message: &'static str,
}

impl Loader {
    pub(super) fn new(ctx: egui::Context, original: r275_lab::download::PreviewCache) -> Self {
        let (send, jobs) = watch::channel::<Plan>((0, 0, 0, Vec::new()));
        let (tx, frames) = mpsc::channel();
        let worker = thread::spawn(move || -> Result<()> {
            let rt = tokio::runtime::Builder::new_current_thread()
                .enable_all()
                .build()?;
            rt.block_on(load(ctx, jobs, tx, original))
        });
        Self {
            target: None,
            revision: 0,
            limit: 0,
            epoch: 0,
            send: Some(send),
            frames,
            worker: Some(worker),
            image: None,
            pending: false,
            message: "",
        }
    }

    pub(super) fn update(
        &mut self,
        snapshot: &Snapshot,
        id: Option<CardId>,
        following: &[CardId],
        revision: u64,
    ) -> Result<()> {
        let lookup = |n: CardId| {
            snapshot
                .cards
                .get(&n)
                .and_then(|c| c.source.as_deref().map(|site| (n, site)))
        };
        let target = id.and_then(lookup);
        let cap = snapshot.display.cache_bytes;
        if self.target.as_ref().map(|(id, site)| (*id, site.as_str())) != target
            || self.revision != revision
            || self.limit != cap
        {
            self.target = target.map(|(id, site)| (id, site.to_owned()));
            self.limit = cap;
            self.revision = revision;
            self.image = None;
            self.pending = target.is_some();
            self.message = "";
            self.epoch += 1;
            let mut plan = Vec::new();
            if let Some(item) = self.target.clone() {
                plan.push(item);
                plan.extend(
                    following
                        .iter()
                        .copied()
                        .filter_map(lookup)
                        .map(|(id, s)| (id, s.to_owned())),
                );
            }
            self.send
                .as_ref()
                .unwrap()
                .send((self.epoch, revision, cap, plan))
                .map_err(|_| "预览线程已停止")?;
        }
        for (epoch, image, message) in self.frames.try_iter() {
            if epoch == self.epoch {
                self.image = image;
                self.message = message;
                self.pending = false;
            }
        }
        Ok(())
    }

    pub(super) fn finish(&mut self) -> Result<()> {
        self.send.take();
        if let Some(worker) = self.worker.take() {
            worker.join().map_err(|_| "预览线程中断")??;
        }
        Ok(())
    }
}

async fn load(
    ctx: egui::Context,
    mut jobs: watch::Receiver<Plan>,
    tx: mpsc::Sender<Frame>,
    original: r275_lab::download::PreviewCache,
) -> Result<()> {
    let mut cache = std::collections::VecDeque::<(Target, egui::TextureHandle)>::new();
    let mut revision = 0;
    'latest: loop {
        let (epoch, rev, cap, targets) = jobs.borrow_and_update().clone();
        if rev != revision {
            cache.clear();
            revision = rev;
        }
        while cache.iter().map(|(_, v)| v.byte_size()).sum::<usize>() > cap {
            cache.pop_front();
        }
        for (index, (id, site)) in targets.into_iter().enumerate() {
            match jobs.has_changed() {
                Err(_) => break 'latest,
                Ok(true) => continue 'latest,
                Ok(false) => {}
            }
            if let Some(at) = cache.iter().position(|((n, s), _)| *n == id && s == &site) {
                let entry = cache.remove(at).unwrap();
                if index == 0 {
                    tx.send((epoch, Some(entry.1.clone()), ""))
                        .map_err(|_| "预览窗口已关闭")?;
                    ctx.request_repaint();
                }
                cache.push_back(entry);
                continue;
            }
            let request = async {
                let db = reader()?;
                r275_lab::download::preview(&db, id.work, id.page.unwrap_or(0), &site,
                    (index == 0).then_some(&original)).await
            };
            let reply = tokio::select! {
                biased;
                change = jobs.changed() => {
                    if change.is_err() { break 'latest; }
                    continue 'latest;
                },
                reply = request => reply,
            };
            let (tex, msg) = match reply {
                Ok(Some(frame)) => {
                    let pixels = frame.into_rgba8();
                    let image = egui::ColorImage::from_rgba_unmultiplied(
                        [pixels.width() as usize, pixels.height() as usize],
                        pixels.as_raw(),
                    );
                    (
                        Some(ctx.load_texture(
                            format!("original-{id}"),
                            image,
                            egui::TextureOptions::LINEAR,
                        )),
                        "",
                    )
                }
                Ok(None) => (None, "暂无高清原图，已保留封面"),
                Err(e) if e.to_string() == "animatable_excluded" => {
                    (None, "动画类图片已排除，不提供预览")
                }
                Err(_) => (None, "高清原图获取失败，已保留占位"),
            };
            if let Some(handle) = &tex
                && handle.byte_size() <= cap
            {
                while cache.iter().map(|(_, v)| v.byte_size()).sum::<usize>() + handle.byte_size()
                    > cap
                {
                    cache.pop_front();
                }
                cache.push_back(((id, site), handle.clone()));
            }
            if index == 0 {
                tx.send((epoch, tex, msg)).map_err(|_| "预览窗口已关闭")?;
                ctx.request_repaint();
            }
        }
        if jobs.changed().await.is_err() {
            break;
        }
    }
    Ok(())
}
