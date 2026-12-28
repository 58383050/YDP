//! Single writer per canonical database path. Submit short SQL operations only.
//! Put causally related changes in one closure, or await their commit receipts.
mod credentials;
mod gallery;
mod pixiv;
mod listener;
pub use listener::listener_alias;
pub use pixiv::{verify_pixiv, refresh_pixiv};
pub(crate) use pixiv::eligible;
pub use gallery::verify_gallery;
pub(crate) use gallery::{catalog_headers, verify_bound};
mod daily;
pub use daily::{daily_keep, maintain};
mod full;
mod inspect;
pub use inspect::inspect;
mod merge;
mod package;
mod records;
mod relations;
mod schema;
mod snapshot;
mod worker;
mod lifecycle;

use crate::Result;
use rusqlite::Connection;
use std::{
    collections::VecDeque,
    path::Path,
    sync::{Arc, Condvar, Mutex, mpsc},
    thread::{self, JoinHandle},
    time::Duration,
};

#[derive(Debug)]
pub struct ImportCancelled;

impl std::fmt::Display for ImportCancelled {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("409 import cancelled on exit")
    }
}

impl std::error::Error for ImportCancelled {}

type Receipt = mpsc::Receiver<Result<()>>;
type Job = Box<dyn FnOnce(&Connection) -> Result<()> + Send>;

struct Entry {
    run: Job,
    reply: mpsc::Sender<Result<()>>,
}

// @state-holder A FIFO epoch ends at an import. Only Queue advances epochs.
#[derive(Default)]
struct Epoch {
    foreground: VecDeque<Entry>,
    background: VecDeque<Entry>,
    import: Option<Entry>,
}

#[derive(Default, PartialEq, Eq)]
enum Phase {
    #[default]
    Open,
    Draining,
    Closed,
}

// @state-holder Queue admission and S12 transitions share one short critical
// section. Outstanding includes in-flight work until its transaction settles.
#[derive(Default)]
struct Queue {
    epochs: VecDeque<Epoch>,
    outstanding: usize,
    phase: Phase,
    imports_closed: bool,
    drained: bool,
}

enum Work {
    Single(Entry),
    Background(Entry),
}

impl Queue {
    fn next(&mut self) -> Option<Work> {
        while self.epochs.front().is_some_and(|e| {
            e.foreground.is_empty() && e.background.is_empty() && e.import.is_none()
        }) {
            self.epochs.pop_front();
        }
        let epoch = self.epochs.front_mut()?;
        if let Some(entry) = epoch.foreground.pop_front() {
            return Some(Work::Single(entry));
        }
        if let Some(entry) = epoch.background.pop_front() {
            return Some(Work::Background(entry));
        }
        self.epochs.pop_front()?.import.map(Work::Single)
    }

    fn extend_batch(&mut self) -> Option<Entry> {
        let epoch = self.epochs.front_mut()?;
        if epoch.foreground.is_empty() {
            return epoch.background.pop_front();
        }
        None
    }
}

#[derive(Default)]
struct Shared {
    queue: Mutex<Queue>,
    changed: Condvar,
}

// @state-holder One owner per open database. Worker owns the connection and
// file lease. Explicit shutdown joins it, dropping the handle also seals input.
pub struct Writer {
    pub(crate) path: std::path::PathBuf,
    shared: Arc<Shared>,
    worker: Option<JoinHandle<Result<Option<std::fs::File>>>>,
}

impl Writer {
    pub fn open(path: &Path) -> Result<Self> {
        Self::start(path, false)
    }

    pub fn open_desktop(path: &Path) -> Result<Self> {
        Self::start(path, true)
    }

    fn start(path: &Path, desktop: bool) -> Result<Self> {
        let (db, lease) = snapshot::exclusive(path, 65, desktop)?;
        let path = std::path::PathBuf::from(db.path().ok_or("missing database path")?);
        let shared = Arc::new(Shared::default());
        let queue = shared.clone();
        let worker = thread::Builder::new()
            .name("sqlite-writer".into())
            .spawn(move || {
                let drained = worker::serve(db, &queue)?;
                Ok((desktop && drained).then_some(lease))
            })?;
        Ok(Self {
            path,
            shared,
            worker: Some(worker),
        })
    }

    /// Never waits for queue capacity, SQLite or job completion. A full queue
    /// rejects admission explicitly. Jobs must leave transaction control to us.
    pub fn submit(
        &self,
        foreground: bool,
        job: impl FnOnce(&Connection) -> Result<()> + Send + 'static,
    ) -> Result<Receipt> {
        self.enqueue(Some(foreground), Box::new(job))
    }

    /// Run the complete import in its own transaction after all preceding
    /// receipts, before any subsequent command regardless of priority.
    pub fn import(
        &self,
        job: impl FnOnce(&Connection) -> Result<()> + Send + 'static,
    ) -> Result<Receipt> {
        self.enqueue(None, Box::new(job))
    }

    fn enqueue(&self, lane: Option<bool>, run: Job) -> Result<Receipt> {
        let (reply, receipt) = mpsc::channel();
        let mut queue = self.shared.queue.lock().unwrap();
        if queue.phase != Phase::Open {
            return Err("409 writer draining or closed".into());
        }
        if lane.is_none() && queue.imports_closed {
            return Err(ImportCancelled.into());
        }
        let capacity = if lane == Some(false) { 1024 } else { 1152 };
        if queue.outstanding >= capacity {
            return Err("503 write queue full".into());
        }
        if queue.epochs.back().is_none_or(|e| e.import.is_some()) {
            queue.epochs.push_back(Epoch::default());
        }
        let epoch = queue.epochs.back_mut().unwrap();
        let entry = Entry { run, reply };
        match lane {
            Some(true) => epoch.foreground.push_back(entry),
            Some(false) => epoch.background.push_back(entry),
            None => epoch.import = Some(entry),
        }
        queue.outstanding += 1;
        self.shared.changed.notify_one();
        Ok(receipt)
    }

    /// Stop management admission before joining the desktop worker. Imports
    /// already taken by the writer finish under their existing transaction.
    pub fn close_imports(&self) {
        let mut queue = self.shared.queue.lock().unwrap();
        queue.imports_closed = true;
        let cancelled: Vec<_> = queue
            .epochs
            .iter_mut()
            .filter_map(|e| e.import.take())
            .collect();
        queue.outstanding -= cancelled.len();
        self.shared.changed.notify_all();
        drop(queue);
        for entry in cancelled {
            let _ = entry.reply.send(Err(ImportCancelled.into()));
        }
    }

    /// S12 after explicit confirmation and submission of progress writes.
    /// On timeout the same handle resumes service. On success call shutdown.
    pub fn drain(&self, timeout: Duration) -> Result<()> {
        let mut queue = self.shared.queue.lock().unwrap();
        if queue.phase != Phase::Open {
            return Err("409 drain already requested".into());
        }
        queue.phase = Phase::Draining;
        let (mut queue, _) = self
            .shared
            .changed
            .wait_timeout_while(queue, timeout, |q| q.outstanding != 0)
            .unwrap();
        if queue.outstanding != 0 {
            queue.phase = Phase::Open;
            return Err("503 drain timed out".into());
        }
        queue.drained = true;
        queue.phase = Phase::Closed;
        self.shared.changed.notify_one();
        Ok(())
    }

    fn seal(&self) {
        self.shared.queue.lock().unwrap().phase = Phase::Closed;
        self.shared.changed.notify_one();
    }

    pub fn shutdown(mut self) -> Result<()> {
        self.seal();
        let lease = self.worker
            .take()
            .unwrap()
            .join()
            .map_err(|_| "writer panicked")??;
        if let Some(_lease) = lease && self.shared.queue.lock().unwrap().drained {
            lifecycle::certify(&self.path)?;
        }
        Ok(())
    }
}

impl Drop for Writer {
    fn drop(&mut self) {
        if self.worker.is_some() {
            self.seal();
        }
    }
}

pub(crate) use snapshot::upgrade;
pub use snapshot::{backup, restore, switch_library};

fn token(db: &Connection, source: &str) -> Result<String> {
    use sha2::{Digest, Sha256};
    let mut digest = Sha256::new();
    digest.update(source);
    digest.update(package::hash(db)?);
    Ok(package::hex(&digest.finalize()))
}

pub fn preview(file: &Path, source: &Path) -> Result<serde_json::Value> {
    let (src, hash) = package::load(source)?;
    let mut copy = Connection::open("")?;
    snapshot::pages(&package::reader(file)?, &mut copy)?;
    copy.execute_batch("PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; BEGIN")?;
    let token = token(&copy, &hash)?;
    let mut result = merge::apply(&copy, &src)?;
    result["token"] = token.into();
    Ok(result)
}

/// Caller waits off the UI thread. The write barrier pins the same destination
/// state for confirmation, the mandatory safety copy and the actual merge.
pub fn import_package(
    writer: &Writer,
    source: &Path,
    confirmation: &str,
    safety: &Path,
) -> Result<serde_json::Value> {
    let source = source.to_owned();
    let safety = safety.to_owned();
    let confirmation = confirmation.to_owned();
    let (send, receive) = mpsc::channel();
    writer
        .import(move |db| {
            let (src, hash) = package::load(&source)?;
            if token(db, &hash)? != confirmation {
                return Err("stale import preview".into());
            }
            backup(
                Path::new(db.path().ok_or("missing database path")?),
                &safety,
            )?;
            send.send(merge::apply(db, &src)?)?;
            Ok(())
        })?
        .recv()??;
    Ok(receive.recv()?)
}

/// Lab commands operate on sample.db in the isolated working directory.
pub fn command(args: &[String]) -> Result<()> {
    let db = Path::new("sample.db");
    match args {
        [] => {
            let writer = Writer::open(db)?;
            writer.drain(Duration::from_secs(5))?;
            writer.shutdown()?;
        }
        [op] if op == "check" => snapshot::check(db)?,
        [op, input, other @ ..] if op == "inspect" && other.len() <= 1 => {
            println!("{}", inspect(input.as_ref(), other.first().map(Path::new))?);
            return Ok(());
        }
        [op, out] if op == "backup-full" => full::backup(Path::new(out))?,
        [op, input, out] if op == "restore-full" => {
            full::restore(Path::new(input), Path::new(out))?
        }
        [op, output] if op == "export" => {
            package::export(&package::reader(db)?, Path::new(output), "manual")?
        }
        [op] if op == "daily" => {
            println!("{}", maintain(db)?);
            return Ok(());
        }
        [op, input] if op == "preview" => {
            println!("{}", preview(db, Path::new(input))?);
            return Ok(());
        }
        [op, input, token, safety] if op == "import" => {
            let writer = Writer::open(db)?;
            let result = import_package(&writer, Path::new(input), token, Path::new(safety));
            writer.shutdown()?;
            println!("{}", result?);
            return Ok(());
        }
        [op, output] if op == "backup" => backup(db, Path::new(output))?,
        [op, source, output] if op == "restore" => restore(Path::new(source), Path::new(output))?,
        _ => {
            return Err(
                "storage check | daily | inspect SOURCE [SECOND] | backup NEW | migrate SAFETY | restore SOURCE NEW | export NEW | preview SOURCE | import SOURCE TOKEN SAFETY | backup-full NEW_DIR | restore-full SOURCE_DIR NEW_DIR".into(),
            );
        }
    }
    println!("storage ok sqlite={}", rusqlite::version());
    Ok(())
}
