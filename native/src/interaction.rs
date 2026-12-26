use crate::{Result, catalog::Policy, sample::reader};
use eframe::egui;
use r275_lab::{matrix, storage::Writer};
use std::{sync::mpsc, thread};

pub struct Detail {
    pub id: u32,
    pub sources: String,
    pub peers: Vec<u32>,
}

fn detail(id: u32) -> Result<Detail> {
    let db = reader()?;
    db.execute_batch("BEGIN")?;
    let sources = Policy::read(&db)?.sources(&db, id)?;
    let peers = matrix::related(&db, 1, id.into())?
        .into_iter()
        .map(u32::try_from)
        .collect::<std::result::Result<_, _>>()?;
    Ok(Detail { id, sources, peers })
}

enum Request {
    Select(bool),
    Inspect(u32),
}

// @state-holder One foreground mailbox per gallery. Its worker shares the
// writer with the scheduler. Receipts survive navigation and close.
pub struct Actions {
    send: Option<mpsc::SyncSender<Request>>,
    done: mpsc::Receiver<Result<Option<Detail>>>,
    worker: Option<thread::JoinHandle<Result<()>>>,
    outstanding: usize,
    pub detail: Option<Detail>,
    requested: Option<u32>,
}

impl Actions {
    pub fn new(ctx: egui::Context, shared: std::sync::Arc<Writer>) -> Self {
        let (send, rx) = mpsc::sync_channel(64);
        let (tx, done) = mpsc::channel();
        let worker = thread::spawn(move || {
            for request in rx {
                let outcome = match request {
                    Request::Select(selected) => {
                        let receipt = shared.submit(true, move |db| {
                            let sql = if selected {
                                "INSERT OR IGNORE INTO artist_selection VALUES(1)"
                            } else {
                                "DELETE FROM artist_selection WHERE artist_id=1"
                            };
                            db.execute(sql, [])?;
                            Ok(())
                        })?;
                        receipt.recv()?.map(|_| None)
                    }
                    Request::Inspect(id) => detail(id).map(Some),
                };
                tx.send(outcome).map_err(|_| "view closed")?;
                ctx.request_repaint();
            }
            Ok(())
        });
        Self {
            send: Some(send),
            worker: Some(worker),
            done,
            outstanding: 0,
            detail: None,
            requested: None,
        }
    }

    fn queue(&mut self, request: Request) -> Result<()> {
        self.send
            .as_ref()
            .unwrap()
            .try_send(request)
            .map_err(|_| "foreground queue unavailable")?;
        self.outstanding += 1;
        Ok(())
    }

    pub fn update(&mut self, selection: Option<bool>, id: Option<u32>) -> Result<()> {
        if let Some(value) = selection {
            self.queue(Request::Select(value))?
        }
        if self.requested != id {
            self.requested = id;
            self.detail = None;
            if let Some(id) = id {
                self.queue(Request::Inspect(id))?
            }
        }
        while self.outstanding > 0 {
            match self.done.try_recv() {
                Ok(reply) => {
                    self.outstanding -= 1;
                    if let Some(data) = reply?
                        && Some(data.id) == id
                    {
                        self.detail = Some(data)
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
