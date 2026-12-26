//! Single writer per canonical database path. Submit short SQL operations only.
//! Put causally related changes in one closure, or await their commit receipts.
mod snapshot;
mod worker;

use crate::Result;
use rusqlite::Connection;
use std::{
    collections::VecDeque,
    path::Path,
    sync::{Arc, Condvar, Mutex, mpsc},
    thread::{self, JoinHandle},
    time::Duration,
};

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
}

enum Work {
    Single(Entry),
    Background(Entry),
}

impl Queue {
    fn next(&mut self) -> Option<Work> {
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
    shared: Arc<Shared>,
    worker: Option<JoinHandle<Result<()>>>,
}

impl Writer {
    pub fn open(path: &Path) -> Result<Self> {
        let (db, lease) = snapshot::exclusive(path, 65)?;
        let shared = Arc::new(Shared::default());
        let queue = shared.clone();
        let worker = thread::Builder::new()
            .name("sqlite-writer".into())
            .spawn(move || {
                let _lease = lease;
                worker::serve(db, &queue)
            })?;
        Ok(Self {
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
        self.worker
            .take()
            .unwrap()
            .join()
            .map_err(|_| "writer panicked")?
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
pub use snapshot::{backup, restore};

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
        [op, output] if op == "backup" => backup(db, Path::new(output))?,
        [op, source, output] if op == "restore" => restore(Path::new(source), Path::new(output))?,
        _ => {
            return Err(
                "storage [check | backup NEW | migrate SAFETY | restore SOURCE NEW]".into(),
            );
        }
    }
    println!("storage ok sqlite={}", rusqlite::version());
    Ok(())
}
