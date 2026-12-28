//! Directory drain for the isolated 065 sample. Credentials never enter CLI arguments.
pub(crate) mod clock;
mod feeds;
mod protocol;
pub(crate) mod pool;
mod store;
pub(crate) use store::public_ports;

use crate::{Result, storage::Writer};
use rusqlite::{Connection, OpenFlags};
use serde_json::{Value, json};
use std::{
    collections::HashMap,
    path::Path,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::{
    sync::watch,
    task::JoinSet,
    time::{Instant, sleep},
};

pub(crate) fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

#[derive(Clone)]
struct Options {
    batch: String,
    rescan: bool,
    fixture: Option<u16>,
    accounts: Vec<(i64, u16)>,
    limit: usize,
}

#[derive(Clone)]
struct Job {
    task: i64,
    session: Option<(i64, String, bool)>,
    round: i64,
    artist: i64,
    site: String,
    uid: String,
    selected: bool,
    progress: Value,
    fails: u32,
    lane: String,
    spacing: i64,
    port: u16,
}

fn options(args: &[String]) -> Result<Options> {
    let [verb, batch, route, count, accounts @ ..] = args else {
        return Err(
            "crawl run|rescan batch local:PORT|public:PROXY maxRequests accountId...".into(),
        );
    };
    let (mode, num) = route.split_once(':').ok_or("explicit route required")?;
    let port = num.parse::<u16>()?;
    let limit = count.parse()?;
    if !matches!(verb.as_str(), "run" | "rescan")
        || !matches!(mode, "public" | "local")
        || matches!(port, 0 | 3001)
        || limit == 0
        || accounts.is_empty()
        || batch.is_empty()
        || batch.len() > 80
    {
        return Err("invalid catalog arguments".into());
    }
    let fixture = (mode == "local").then_some(port);
    Ok(Options {
        batch: format!("native/{batch}"),
        rescan: verb == "rescan",
        fixture,
        limit,
        accounts: accounts
            .iter()
            .map(|id| -> Result<_> {
                match id.split_once('@') {
                    Some((account, p)) if fixture.is_none() => Ok((account.parse()?, p.parse()?)),
                    _ => Ok((id.parse()?, if fixture.is_some() { 1 } else { port })),
                }
            })
            .collect::<Result<_>>()?,
    })
}

fn monitor(path: &Path, batch: &str) -> Result<()> {
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let mut q = db.prepare(
        "SELECT t.id,t.artist_id,json_extract(t.progress_json,'$.site'),t.status,t.fail_count,
        t.updated_at,(SELECT detail_json FROM crawl_task_event e WHERE e.task_id=t.id
        AND kind='native_http' ORDER BY e.id DESC LIMIT 1),r.status,
        (SELECT count(*) FROM crawl_task_event e WHERE e.task_id=t.id AND e.kind='native_http')
        FROM crawl_round r JOIN crawl_task t ON r.id=t.round_id WHERE r.batch_id=? ORDER BY t.id",
    )?;
    let mut rows = q.query([batch])?;
    let mut tasks = vec![];
    while let Some(r) = rows.next()? {
        let last = r
            .get::<_, Option<String>>(6)?
            .map(|s| serde_json::from_str::<Value>(&s))
            .transpose()?;
        tasks.push(json!({"task":r.get::<_,i64>(0)?,"artist":r.get::<_,i64>(1)?,
            "site":r.get::<_,String>(2)?,"status":r.get::<_,String>(3)?,"failures":r.get::<_,i64>(4)?,
            "updated":r.get::<_,i64>(5)?,"last":last,"round":r.get::<_,String>(7)?,"requests":r.get::<_,i64>(8)?}));
    }
    println!("{}", json!({"batch":batch,"tasks":tasks}));
    Ok(())
}

async fn drain<'scope, 'env: 'scope>(
    scope: &'scope std::thread::Scope<'scope, 'env>,
    writer: &'env Writer,
    opt: &Options,
    mut foreground: watch::Receiver<bool>,
) -> Result<()> {
    let deadline = Instant::now() + Duration::from_secs(420);
    let mut ceiling = None;
    loop {
        foreground.wait_for(|busy| !busy).await.map_err(|_| "scheduler closed")?;
        ceiling = store::write(writer, move |db| clock::advance(db, ceiling))?;
        if ceiling.is_none() {
            break;
        }
    }
    let config = opt.clone();
    let (mut pending, mut clocks) = store::write(writer, move |db| store::prepare(db, &config))?;
    let (checked, mut checks) = tokio::sync::mpsc::unbounded_channel();
    let mut probing = std::collections::HashSet::new();
    let mut unavailable = std::collections::HashSet::new();
    let mut clients = HashMap::new();
    for job in &pending {
        let key = job.lane.clone();
        if unavailable.contains(&key) { continue; }
        if let std::collections::hash_map::Entry::Vacant(slot) = clients.entry(key) {
            let capacity = match job.site.as_str() {
                "P" => tokio::sync::Semaphore::MAX_PERMITS,
                "BILIBILI" | "DEVIANTART" => 2,
                "WEIBO" | "SKEB" => 6,
                _ => ((3000 + job.spacing - 1) / job.spacing).max(3) as usize,
            };
            let permits = pool::pool(job.lane.clone(), opt.fixture, capacity);
            let headers = if let Some((id, iv, stale)) = &job.session {
                let Ok(headers) = crate::storage::catalog_headers(&writer.path, &job.site, *id, iv) else {
                    unavailable.insert(job.lane.clone());
                    eprintln!("gallery credentials unavailable for {}", job.lane);
                    continue;
                };
                if *stale {
                    let (id, port, lane) = (*id, job.port, job.lane.clone());
                    probing.insert(lane.clone());
                    let checked = checked.clone();
                    scope.spawn(move || {
                        let result = crate::storage::verify_bound(writer, id, Some(port));
                        let _ = checked.send((lane, result));
                    });
                }
                headers
            } else {
                Default::default()
            };
            let client = protocol::client(opt.fixture.is_none().then_some(job.port), headers)?;
            slot.insert((client, permits));
        }
    }
    pending.retain(|j| !unavailable.contains(&j.lane));
    drop(checked);
    let mut workers = JoinSet::new();
    let mut claimed = std::collections::HashSet::new();
    let outcome = async {
        let mut remaining = opt.limit;
        let mut slice = Instant::now();
        let reader = Connection::open_with_flags(&writer.path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        let mut selection = reader.prepare("SELECT artist_id FROM artist_selection")?;
        loop {
            if slice.elapsed() >= Duration::from_millis(4) {
                tokio::task::yield_now().await;
                slice = Instant::now();
            }
            let at = now();
            let held = *foreground.borrow_and_update() && !pending.is_empty() && remaining > 0;
            let allowed = !held && remaining > 0 && Instant::now() < deadline;
            let mut delay = i64::MAX;
            let mut choice = None;
            let mut saturated = HashMap::new();
            if allowed {
                let selected = selection
                    .query_map([], |r| r.get::<_, i64>(0))?
                    .collect::<rusqlite::Result<std::collections::HashSet<_>>>()?;
                for (index, j) in pending.iter_mut().enumerate() {
                    if probing.contains(&j.lane) {
                        continue;
                    }
                    j.selected = selected.contains(&j.artist);
                    let lane = &clocks[&j.lane];
                    // A cooling lane yields back to the caller. Other lanes continue independently.
                    if lane.cool > at || j.progress["retryAt"].as_i64().is_some_and(|v| v > at) {
                        continue;
                    }
                    if clients[&j.lane].1.available_permits() == 0 {
                        saturated.entry(&j.lane).or_insert_with(|| clients[&j.lane].1.clone());
                        continue;
                    }
                    if lane.next > at {
                        delay = delay.min(lane.next - at);
                        continue;
                    }
                    if choice.is_none() || j.selected {
                        choice = Some(index);
                        if j.selected {
                            break;
                        }
                    }
                }
            }
            if let Some(index) = choice {
                let Ok(lease) = clients[&pending[index].lane].1.clone().try_acquire_owned() else {
                    continue;
                };
                let job = pending.remove(index);
                if opt.fixture.is_none()
                    && let Err(until) = clock::try_admit(&job.lane, job.spacing)
                {
                    clocks.get_mut(&job.lane).unwrap().next = until;
                    pending.push(job);
                    continue;
                }
                let claim = job.clone();
                let public = opt.fixture.is_none();
                store::write(writer, move |db| store::claim(db, &claim, public))?;
                claimed.insert(job.task);
                remaining -= 1;
                let fixture = opt.fixture;
                let lane = job.lane.clone();
                let spacing = job.spacing;
                let client = clients[&job.lane].0.clone();
                let (signal, started) = tokio::sync::oneshot::channel();
                workers.spawn(async move {
                    let start = now();
                    if public {
                        clock::cooldown(&job.lane, start + spacing);
                    }
                    let _ = signal.send(start);
                    let reply = protocol::fetch(&client, &job, fixture).await;
                    (job, start, now(), reply, lease)
                });
                clocks.get_mut(&lane).unwrap().next = started.await? + spacing;
                continue;
            }
            if !held && saturated.is_empty() && workers.is_empty() && delay == i64::MAX
                && (!allowed || probing.is_empty()) {
                break;
            }
            let wait = Duration::from_millis(delay.min(420000) as u64);
            let wait = if allowed {
                wait.min(deadline.saturating_duration_since(Instant::now()))
            } else {
                wait
            };
            let completed = tokio::select! {
                biased;
                done=workers.join_next(),if !workers.is_empty()=>done.unwrap()?,
                change=foreground.changed()=>{ change.map_err(|_|"scheduler closed")?; continue; }
                result=checks.recv(),if !probing.is_empty()=>{
                    let (lane, result) = result.ok_or("gallery probe stopped")?;
                    probing.remove(&lane);
                    if !matches!(result, Ok(true)) {
                        eprintln!("gallery verification pending for {lane}");
                        pending.retain(|j| j.lane != lane);
                    }
                    continue;
                }
                _=pool::available(saturated.into_values().collect())=>continue,
                _=sleep(wait)=>continue,
            };
            let (job, start, end, reply, _lease) = completed;
            let reply = reply?;
            let lane = clocks.get_mut(&job.lane).unwrap();
            lane.finish(job.port, &reply.code, reply.retry.as_deref(), end);
            let key = job.lane.clone();
            let task = job.task;
            let event = json!({"lane":job.lane,"start":start,"end":end,"result":reply.code,"clock":lane.snapshot()});
            if let Some(job) =
                store::write(writer, move |db| store::finish(db, job, reply, event, end))?
            {
                pending.push(job)
            }
            claimed.remove(&task);
            if opt.fixture.is_none() {
                clock::cooldown(&key, lane.cool);
            }
        }
        Ok(())
    }.await;
    if !claimed.is_empty() {
        workers.shutdown().await;
        store::write(writer, move |db| store::release(db, claimed))?;
    }
    outcome
}

pub fn command(args: &[String]) -> Result<()> {
    let path = Path::new("sample.db");
    if let [verb, raw] = args {
        match verb.as_str() {
            "monitor" => return monitor(path, &format!("native/{raw}")),
            "timeline" => return clock::replay(raw),
            _ => (),
        }
    }
    let (_keep, rx) = watch::channel(false);
    let writer = Writer::open(path)?;
    let result = run(&writer, args, rx);
    writer.shutdown()?;
    result
}

pub fn run(writer: &Writer, args: &[String], foreground: watch::Receiver<bool>) -> Result<()> {
    let opt = options(args)?;
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    std::thread::scope(|scope| runtime.block_on(drain(scope, writer, &opt, foreground)))?;
    monitor(&writer.path, &opt.batch)
}
