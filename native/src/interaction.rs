use crate::{
    Result,
    catalog::Policy,
    sample::{CardId, Snapshot, reader},
    theme::Display,
};
use eframe::egui;
mod hd;
use r275_lab::{matrix, storage::Writer};
use std::{sync::mpsc, thread};

pub struct Detail {
    pub id: CardId,
    pub tag_source: String,
    pub tags: Vec<(String, Option<String>, Option<&'static str>)>,
    pub artist: String,
    pub peers: Vec<CardId>,
}

// Parse the registered read-only glossary once, on the inspection worker.
// Deliver original text and translation together so a live selection never reflows.
fn translation(tag:&str)->Option<&'static str> {
    static TERMS:std::sync::LazyLock<std::collections::HashMap<String,String>>=
        std::sync::LazyLock::new(||serde_json::from_str(include_str!("../../src/server/tag-cn.json"))
            .unwrap_or_default());
    TERMS.get(tag).map(String::as_str).filter(|s|*s!=tag)
}

fn detail(connection: &mut rusqlite::Connection, card: CardId) -> Result<Detail> {
    let id = card.work;
    let key = card.page.map(|n| format!("p{n}")).unwrap_or_default();
    let db = connection.transaction()?;
    let policy = Policy::read(&db)?;
    let tag_source = policy.tag_source(&db, id)?;
    let mut names = vec![];
    let mut stmt=db.prepare("SELECT DISTINCT w.artist_id FROM crawl_work w JOIN artist_selection s ON w.artist_id=s.artist_id WHERE w.work_id=? AND w.release_state IN ('released','partial_released')")?;
    let mut peers = std::collections::BTreeSet::new();
    for artist in stmt.query_map([id], |r| r.get(0))? {
        let artist = artist?;
        names.push(policy.display_name(&db, artist)?);
        for (work, page) in matrix::related_pages(&db, artist, id.into(), Some(&key))? {
            peers.insert(CardId::from_key(work.try_into()?, &page));
        }
    }
    let peers = peers.into_iter().collect();
    drop(stmt);
    let mut tags = vec![];
    let mut query=db.prepare("SELECT DISTINCT t.value,m.meta_source,a.target_domain
        FROM work_meta m LEFT JOIN source_adapter a ON a.source=m.meta_source AND a.state='active'
        JOIN json_each(CASE WHEN json_valid(m.tags_json) THEN coalesce(json_extract(m.tags_json,'$.tags'),m.tags_json) END) t
        WHERE m.work_id=? AND t.type='text' AND length(t.value)>0
        AND NOT EXISTS (SELECT 1 FROM json_each(m.tags_json,'$.types') category
            WHERE category.key=t.value AND (category.value='general'
                OR (m.meta_source='D' AND category.value='artist' AND ?2)))")?;
    for row in query.query_map((id,!names.is_empty()), |r| {
        Ok((
            r.get::<_, String>(0)?,
            r.get::<_, Option<String>>(1)?,
            r.get::<_, Option<String>>(2)?,
        ))
    })? {
        let (tag, site, domain) = row?;
        let href = tag_url(site.as_deref(), domain.as_deref(), &tag);
        if site.as_deref()==Some("D") && names.contains(&tag) {continue;}
        let chinese=translation(&tag);
        tags.push((tag, href, chinese));
    }
    Ok(Detail {
        id: card,
        tag_source,
        peers,
        artist: names.join(" · "),
        tags,
    })
}

fn tag_url(site: Option<&str>, domain: Option<&str>, tag: &str) -> Option<String> {
    let mut url = url::Url::parse(domain?).ok()?;
    if url.scheme() != "https" {
        return None;
    }
    match site? {
        "Y" | "S" | "D" => {
            url.set_path(if site == Some("D") { "/posts" } else { "/post" });
            url.query_pairs_mut().append_pair("tags", tag);
        }
        "P" => {
            url.path_segments_mut()
                .ok()?
                .clear()
                .extend(["tags", tag, "artworks"]);
        }
        "G" | "R34" => {
            url.set_path("/index.php");
            url.query_pairs_mut()
                .extend_pairs([("page", "post"), ("s", "list"), ("tags", tag)]);
        }
        _ => return None,
    }
    Some(url.into())
}

pub enum Request {
    Select(Vec<(i64, bool)>, Option<i64>),
    Ack(i64, i64),
    Hotkeys(String),
    Bookmark(String, Option<u32>),
    Display(Display, bool),
    Filter(r275_lab::filters::Filters),
    Refresh,
    Inspect(CardId, u64),
}

impl Request {
    fn reloads(&self) -> bool {
        matches!(
            self,
            Self::Ack(..)
                | Self::Filter(..)
                | Self::Select(..)
                | Self::Refresh
                | Self::Display(_, true)
        )
    }
}

enum Reply {
    Saved,
    View(Snapshot),
    Detail(Detail, u64),
}

fn serve(
    shared: &Writer,
    connection: &mut rusqlite::Connection,
    request: Request,
    only: &mut Option<i64>,
) -> Result<Reply> {
    match request {
        Request::Inspect(id, epoch) => return detail(connection, id).map(|d| Reply::Detail(d, epoch)),
        Request::Ack(id, at) => {
            shared
                .submit(true, move |db| {
                    crate::sample::new_site::acknowledge(db, id, at)
                })?
                .recv()??;
            *only = None;
        }
        Request::Select(changes, scope) => {
            if !changes.is_empty() {
                shared
                    .submit(true, move |db| {
                        let mut select = db.prepare_cached(
                            "INSERT OR IGNORE INTO artist_selection(artist_id) VALUES(?)",
                        )?;
                        let mut remove =
                            db.prepare_cached("DELETE FROM artist_selection WHERE artist_id=?")?;
                        for (id, selected) in changes {
                            if selected {
                                select.execute([id])?;
                            } else {
                                remove.execute([id])?;
                            }
                        }
                        Ok(())
                    })?
                    .recv()??;
            }
            *only = scope;
        }
        Request::Bookmark(key, work) => {
            shared.submit(true, move |db| {
                if let Some(work) = work {
                    db.prepare_cached(
                        "INSERT INTO ui_pref(key,value) VALUES(?,?)
                         ON CONFLICT(key) DO UPDATE SET value=excluded.value
                         WHERE ui_pref.value IS NOT excluded.value",
                    )?.execute((key, work.to_string()))?;
                } else {
                    db.prepare_cached("DELETE FROM ui_pref WHERE key=?")?.execute([key])?;
                }
                Ok(())
            })?.recv()??;
            return Ok(Reply::Saved);
        }
        Request::Hotkeys(raw) => {
            shared.submit(true,move |db|{
                db.execute("INSERT INTO ui_pref(key,value) VALUES('waterfall_hotkeys',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[raw])?;
                Ok(())
            })?.recv()??;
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
    Snapshot::scoped(connection, *only).map(Reply::View)
}

// @state-holder One foreground mailbox per gallery. Its worker shares the
// writer with the scheduler. Receipts survive navigation and close.
pub struct Actions {
    send: Option<mpsc::Sender<Request>>,
    done: mpsc::Receiver<(usize, bool, bool, Result<Reply>)>,
    worker: Option<thread::JoinHandle<Result<()>>>,
    outstanding: usize,
    views: usize,
    pub revision: u64,
    pub detail: Option<Detail>,
    pub hd: hd::Loader,
    requested: Option<CardId>,
    epoch: u64,
}

impl Actions {
    pub fn new(ctx: egui::Context, shared: std::sync::Arc<Writer>, original: r275_lab::download::PreviewCache) -> Self {
        let hd = hd::Loader::new(ctx.clone(), original);
        let (send, rx) = mpsc::channel::<Request>();
        let (tx, done) = mpsc::channel();
        let worker = thread::spawn(move || {
            // Retain the schema and page cache, never the WAL read snapshot.
            // Each view/detail transaction drops before its receipt is sent.
            let mut connection = reader()?;
            let mut only = None;
            let mut buffered = None;
            while let Some(mut request) = buffered.take().or_else(|| rx.recv().ok()) {
                let mut count = 1;
                // Only adjacent selection intents may share a commit. Reads and
                // preferences form ordering boundaries, including at shutdown.
                if let Request::Select(changes, scope) = &mut request {
                    while let Ok(next) = rx.try_recv() {
                        if let Request::Select(more, latest) = next {
                            *scope = latest;
                            changes.extend(more);
                            count += 1;
                        } else {
                            buffered = Some(next);
                            break;
                        }
                    }
                }
                let reload = request.reloads();
                let refresh = matches!(request, Request::Refresh);
                let result = serve(&shared, &mut connection, request, &mut only);
                tx.send((count, reload, refresh, result))
                    .map_err(|_| "view closed")?;
                ctx.request_repaint();
            }
            Ok(())
        });
        Self {
            hd,
            send: Some(send),
            worker: Some(worker),
            done,
            outstanding: 0,
            views: 0,
            revision: 0,
            detail: None,
            requested: None,
            epoch: 0,
        }
    }

    pub fn queue(&mut self, request: Request) -> Result<()> {
        let reload = request.reloads();
        self.send
            .as_ref()
            .unwrap()
            .send(request)
            .map_err(|_| "foreground queue unavailable")?;
        self.outstanding += 1;
        self.views += reload as usize;
        Ok(())
    }

    pub fn update(
        &mut self,
        snapshot: &mut Snapshot,
        id: Option<CardId>,
        following: &[CardId],
        status: &mut String,
    ) -> Result<()> {
        self.hd.update(snapshot, id, following, self.revision)?;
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
                Ok((count, reload, refresh, reply)) => {
                    self.outstanding -= count;
                    if reload {
                        self.views -= count;
                    }
                    let reply = match reply {
                        Ok(reply) => reply,
                        Err(error) => {
                            *status = format!("操作失败 · {error}");
                            if reload && !refresh && self.views == 0 {
                                // The last optimistic checkboxes may not have committed.
                                // Re-read the authoritative selection without retrying the write.
                                self.queue(Request::Refresh)?;
                            }
                            continue;
                        }
                    };
                    match reply {
                        Reply::Detail(data, epoch)
                            if epoch == self.epoch && Some(data.id) == id =>
                        {
                            self.detail = Some(data)
                        }
                        Reply::View(view) => {
                            if self.views > 0 {
                                continue;
                            }
                            // A newer theme/layout may already be visible while this read was pending.
                            self.revision += 1;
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

    pub fn reading_view(&self) -> bool {
        self.views != 0
    }

    pub fn ready(&self) -> bool {
        self.outstanding == 0 && !self.hd.pending
    }
    pub fn finish(&mut self) -> Result<()> {
        self.hd.finish()?;
        self.send.take();
        if let Some(worker) = self.worker.take() {
            worker.join().map_err(|_| "foreground worker failed")??;
            for (_, _, _, result) in self.done.try_iter() {
                result?;
            }
        }
        Ok(())
    }
}
