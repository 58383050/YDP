//! Single-page original downloads for the isolated 065 desktop.
//! GUI callers share Runtime's writer and poll receipts without blocking a frame.
mod files;
pub(crate) mod folders;
pub use files::{original,original_path};
mod naming;
pub(crate) mod pending;
mod queue;
mod route;
mod transfer;
pub use transfer::{PreviewCache, preview};

use crate::{Result, storage::Writer};
use rusqlite::{Connection, OpenFlags, params};
use serde_json::{Value, json};
use std::{
    collections::HashMap,
    io::{self, BufRead, Write},
    sync::{Arc, mpsc},
    thread::{self, JoinHandle},
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::{runtime::Runtime, sync::watch};

type Reply = mpsc::Sender<Result<Value>>;
type Request = (Vec<String>, Reply);

// @state-holder One service per desktop session. Only the manager owns queue transitions.
pub struct Service {
    input: mpsc::SyncSender<Request>,
    thread: JoinHandle<Result<()>>,
}

impl Service {
    pub fn start(writer: Arc<Writer>, busy: watch::Receiver<bool>, cache: PreviewCache) -> Result<Self> {
        let (input, rx) = mpsc::sync_channel(64);
        let thread = thread::Builder::new()
            .name("download-manager".into())
            .spawn(move || Manager::open(writer, busy, cache)?.serve(rx))?;
        Ok(Self { input, thread })
    }

    pub fn submit(&self, args: Vec<String>) -> Result<mpsc::Receiver<Result<Value>>> {
        let (reply, rx) = mpsc::channel();
        self.input
            .try_send((args, reply))
            .map_err(|_| "download service busy or closed")?;
        Ok(rx)
    }

    pub fn shutdown(self) -> Result<()> {
        drop(self.input);
        self.thread
            .join()
            .map_err(|_| "download manager panicked")?
    }
}

fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

fn write(
    writer: &Writer,
    job: impl FnOnce(&Connection) -> Result<()> + Send + 'static,
) -> Result<()> {
    writer.submit(false, job)?.recv()?
}

// @state-holder Jobs are claimed and settled here. Workers never publish files or touch SQL.
struct Manager {
    writer: Arc<Writer>,
    db: Connection,
    busy: watch::Receiver<bool>,
    epoch: i64,
    runtime: Runtime,
    jobs: HashMap<i64, transfer::Job>,
    cache: PreviewCache,
}

impl Manager {
    fn open(writer: Arc<Writer>, busy: watch::Receiver<bool>, cache: PreviewCache) -> Result<Self> {
        let db = Connection::open_with_flags("sample.db", OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        let epoch = db.query_row(
            "SELECT max(?1,coalesce(max(run_epoch),0)+1) FROM download_task",
            [now()],
            |r| r.get(0),
        )?;
        let runtime = tokio::runtime::Builder::new_multi_thread()
            .worker_threads(2)
            .max_blocking_threads(2)
            .enable_all()
            .build()?;
        files::prepare()?;
        let state = Self {
            writer,
            db,
            busy,
            epoch,
            runtime,
            jobs: HashMap::new(),
            cache,
        };
        state.recover()?;
        Ok(state)
    }

    fn serve(&mut self, rx: mpsc::Receiver<Request>) -> Result<()> {
        let result = self.event_loop(rx);
        for id in self.jobs.keys().copied().collect::<Vec<_>>() {
            self.stop(id)?;
        }
        self.recover()?;
        result
    }

    fn event_loop(&mut self, rx: mpsc::Receiver<Request>) -> Result<()> {
        let mut due = 0;
        loop {
            for id in self
                .jobs
                .iter()
                .filter(|(_, j)| j.handle.is_finished())
                .map(|(&id, _)| id)
                .collect::<Vec<_>>()
            {
                let job = self.jobs.remove(&id).unwrap();
                let outcome = self.runtime.block_on(job.handle)?;
                let task = job.task;
                let result = outcome.and_then(|image| files::publish(self, &task, image));
                if let Err(error) = result {
                    self.fail(&task, &error.to_string())?;
                }
                files::cleanup(id)?;
                due = 0;
            }
            if now() >= due && self.jobs.len() < 2 && !*self.busy.borrow() {
                let (next, tasks) = self.dispatch()?;
                due = next;
                for task in tasks {
                    self.jobs.insert(
                        task.id,
                        transfer::Job::start(&self.db, &self.runtime, task, self.busy.clone(), &self.cache),
                    );
                }
            }
            let delay = if self.jobs.is_empty() && due > now() {
                250
            } else {
                20
            };
            match rx.recv_timeout(Duration::from_millis(delay)) {
                Ok((args, tx)) => {
                    let response = self.request(&args);
                    if args
                        .first()
                        .is_some_and(|op| op != "panel" && op != "history")
                    {
                        due = 0
                    }
                    let _ = tx.send(response);
                }
                Err(mpsc::RecvTimeoutError::Disconnected) => return Ok(()),
                Err(mpsc::RecvTimeoutError::Timeout) => {}
            }
        }
    }

    fn stop(&mut self, id: i64) -> Result<()> {
        if let Some(job) = self.jobs.remove(&id) {
            job.handle.abort();
            let _ = self.runtime.block_on(job.handle);
        }
        files::cleanup(id)
    }

    fn request(&mut self, args: &[String]) -> Result<Value> {
        match args {
            [op,work,rest @ ..] if op=="add"=>self.add(work.parse()?,rest),
            [op] if op=="panel" || op=="history"=>self.panel(op=="history"),
            [op,id] if op=="cancel"=>{
                let id=id.parse::<i64>()?;
                if id<0 {
                    self.clear_waiting(id.checked_neg().ok_or("bad waiting id")?)?;
                    return Ok(json!({"id":id,"status":"aborted"}))
                }
                write(&self.writer,move |db|{
                    if db.execute("UPDATE download_task SET status='aborted',updated_at=?,last_error=NULL
                          WHERE id=? AND status IN ('pending','running','failed')",params![now(),id])?!=1{
                        return Err("no active download".into());
                    }
                    Ok(())
                })?;
                self.stop(id)?;
                Ok(json!({"id":id,"status":"aborted"}))
            }
            [op,id] if op=="retry"=>self.redownload(id.parse()?),
            [op] if op=="sync"=>files::sync(self),
            _=>Err("download add WORK [URL] [page=N] [angle=N] [tier=N] | panel | history | cancel ID | retry ID | sync | serve".into())
        }
    }
}

fn cli(service: &Service, args: &[String]) -> Result<()> {
    let run = |args: Vec<String>| -> Result<Value> { service.submit(args)?.recv()? };
    if args == ["serve"] {
        for line in io::stdin().lock().lines() {
            let response = serde_json::from_str(&line?)
                .map_err(Into::into)
                .and_then(run)
                .unwrap_or_else(|e| json!({"error":e.to_string()}));
            println!("{response}");
            io::stdout().flush()?;
        }
    } else {
        let mut value = run(args.to_vec())?;
        if value["error"].is_null()
            && matches!(value["status"].as_str(), Some("pending" | "running"))
        {
            let id = value["id"].clone();
            loop {
                let board = run(vec!["panel".into()])?;
                let row = ["running", "history"]
                    .into_iter()
                    .flat_map(|key| board[key].as_array().unwrap())
                    .find(|v| v["id"] == id)
                    .ok_or("download disappeared")?;
                if !matches!(row["status"].as_str(), Some("running" | "pending")) {
                    value = row.clone();
                    break;
                }
                thread::sleep(Duration::from_millis(25));
            }
        }
        println!("{value}");
    }
    Ok(())
}

pub fn command(args: &[String]) -> Result<()> {
    let writer = Arc::new(Writer::open("sample.db".as_ref())?);
    let (_active, busy) = watch::channel(false);
    let service = Service::start(writer.clone(), busy, PreviewCache::default())?;
    let result = cli(&service, args);
    let done = service.shutdown();
    Arc::try_unwrap(writer)
        .map_err(|_| "download writer still held")?
        .shutdown()?;
    result.and(done)
}
