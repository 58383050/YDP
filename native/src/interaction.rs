use crate::{
    Result,
    catalog::Policy,
    sample::{Snapshot, reader},
    theme::Display,
};
use eframe::egui;
use r275_lab::{matrix, storage::Writer};
use std::{sync::mpsc, thread};

pub struct Detail {
    pub id: u32,
    pub sources: String,
    pub image: Option<egui::TextureHandle>,
    pub peers: Vec<u32>,
}

fn detail(ctx: &egui::Context, id: u32) -> Result<Detail> {
    let db = reader()?;
    db.execute_batch("BEGIN")?;
    let sources = Policy::read(&db)?.sources(&db, id)?;
    let mut stmt=db.prepare("SELECT DISTINCT w.artist_id FROM crawl_work w JOIN artist_selection s ON w.artist_id=s.artist_id WHERE w.work_id=? AND w.release_state IN ('released','partial_released')")?;
    let mut peers = std::collections::BTreeSet::new();
    for artist in stmt.query_map([id], |r| r.get(0))? {
        peers.extend(matrix::related(&db, artist?, id.into())?);
    }
    let peers = peers
        .into_iter()
        .map(u32::try_from)
        .collect::<std::result::Result<_, _>>()?;
    drop(stmt);
    db.execute_batch("COMMIT")?;
    let image = r275_lab::download::original(&db, id)?.map(|frame| {
        let pixels = frame.into_rgba8();
        let data = egui::ColorImage::from_rgba_unmultiplied(
            [pixels.width() as usize, pixels.height() as usize],
            pixels.as_raw(),
        );
        ctx.load_texture(format!("original-{id}"), data, egui::TextureOptions::LINEAR)
    });
    Ok(Detail {
        id,
        sources,
        peers,
        image,
    })
}

pub enum Request {
    Select(i64, bool),
    Display(Display, bool),
    Filter(r275_lab::filters::Filters),
    Refresh,
    Inspect(u32, u64),
}

enum Reply {
    Saved,
    View(Snapshot),
    Detail(Detail, u64),
}

fn serve(ctx: &egui::Context, shared: &Writer, request: Request) -> Result<Reply> {
    match request {
        Request::Inspect(id, epoch) => return detail(ctx, id).map(|d| Reply::Detail(d, epoch)),
        Request::Select(id, selected) => {
            shared
                .submit(true, move |db| {
                    let sql = if selected {
                        "INSERT OR IGNORE INTO artist_selection VALUES(?)"
                    } else {
                        "DELETE FROM artist_selection WHERE artist_id=?"
                    };
                    db.execute(sql, [id])?;
                    Ok(())
                })?
                .recv()??;
        }
        Request::Display(style, reload) => {
            shared.submit(true, move |db| style.save(db))?.recv()??;
            if !reload {
                return Ok(Reply::Saved);
            }
        }
        Request::Filter(filter) => {
            shared.submit(true, move |db| filter.save(db))?.recv()??;
        }
        Request::Refresh => {}
    }
    Snapshot::open().map(Reply::View)
}

// @state-holder One foreground mailbox per gallery. Its worker shares the
// writer with the scheduler. Receipts survive navigation and close.
pub struct Actions {
    send: Option<mpsc::SyncSender<Request>>,
    done: mpsc::Receiver<Result<Reply>>,
    worker: Option<thread::JoinHandle<Result<()>>>,
    outstanding: usize,
    views: usize,
    pub detail: Option<Detail>,
    requested: Option<u32>,
    epoch: u64,
}

impl Actions {
    pub fn new(ctx: egui::Context, shared: std::sync::Arc<Writer>) -> Self {
        let (send, rx) = mpsc::sync_channel(64);
        let (tx, done) = mpsc::channel();
        let worker = thread::spawn(move || {
            for request in rx {
                tx.send(serve(&ctx, &shared, request))
                    .map_err(|_| "view closed")?;
                ctx.request_repaint();
            }
            Ok(())
        });
        Self {
            send: Some(send),
            worker: Some(worker),
            done,
            outstanding: 0,
            views: 0,
            detail: None,
            requested: None,
            epoch: 0,
        }
    }

    pub fn queue(&mut self, request: Request) -> Result<()> {
        let reload = matches!(
            request,
            Request::Filter(..)
                | Request::Select(..)
                | Request::Refresh
                | Request::Display(_, true)
        );
        self.send
            .as_ref()
            .unwrap()
            .try_send(request)
            .map_err(|_| "foreground queue unavailable")?;
        self.outstanding += 1;
        self.views += reload as usize;
        Ok(())
    }

    pub fn update(&mut self, snapshot: &mut Snapshot, id: Option<u32>) -> Result<()> {
        if self.requested != id {
            self.requested = id;
            self.epoch += 1;
            self.detail = None;
            if let Some(id) = id {
                self.queue(Request::Inspect(id, self.epoch))?
            }
        }
        while self.outstanding > 0 {
            match self.done.try_recv() {
                Ok(reply) => {
                    self.outstanding -= 1;
                    match reply? {
                        Reply::Detail(data, epoch)
                            if epoch == self.epoch && Some(data.id) == id =>
                        {
                            self.detail = Some(data)
                        }
                        Reply::View(view) => {
                            self.views -= 1;
                            if self.views > 0 {
                                continue;
                            }
                            // A newer theme/layout may already be visible while this read was pending.
                            *snapshot = Snapshot {
                                display: snapshot.display,
                                ..view
                            };
                        }
                        _ => {}
                    }
                }
                Err(mpsc::TryRecvError::Empty) => break,
                Err(_) => return self.finish(),
            }
        }
        Ok(())
    }

    pub fn ready(&self) -> bool {
        self.outstanding == 0
    }
    pub fn finish(&mut self) -> Result<()> {
        self.send.take();
        if let Some(worker) = self.worker.take() {
            worker.join().map_err(|_| "foreground worker failed")??;
            for result in self.done.try_iter() {
                result?;
            }
        }
        Ok(())
    }
}
