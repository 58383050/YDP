use super::{
    Job, Options,
    clock::{self, Clock},
    now,
    protocol::{self, Post, Reply},
};
use crate::{Result, catalog::Policy, storage::Writer};
use rusqlite::{Connection, OptionalExtension, params};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::sync::mpsc;

pub(super) fn write<T: Send + 'static>(
    writer: &Writer,
    op: impl FnOnce(&Connection) -> Result<T> + Send + 'static,
) -> Result<T> {
    let (send, recv) = mpsc::channel();
    writer
        .submit(false, move |db| {
            send.send(op(db)?).map_err(|_| "crawl receiver closed")?;
            Ok(())
        })?
        .recv()??;
    Ok(recv.recv()?)
}

fn account(db: &Connection, id: i64) -> Result<(i64, String, String, bool, bool)> {
    Ok(db
        .query_row(
            "SELECT a.artist_id,a.platform,a.account_uid,a.first_full_done,s.artist_id IS NOT NULL
        FROM account a JOIN artist_fetch_scope f ON f.artist_id=a.artist_id
        LEFT JOIN artist_selection s ON s.artist_id=a.artist_id
        WHERE a.id=? AND a.status='active'",
            [id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?)),
        )
        .optional()?
        .ok_or("400 unmanaged artist or inactive account")?)
}

pub(crate) fn public_ports(db: &Connection, site: &str, wanted: Option<u16>) -> Result<Vec<u16>> {
    let mut ports = Vec::new();
    let mut stmt=db.prepare("SELECT port FROM site_port WHERE source=?1 AND enabled=1 AND gallery_account_id IS NULL AND (?2 IS NULL OR port=?2) ORDER BY port")?;
    for p in stmt.query_map(params![site, wanted], |r| r.get::<_, u16>(0))? {
        let port = p?;
        if match site {
            "Y" => port == 8377,
            "D" => port == 7907,
            "P" => (7911..=7918).contains(&port),
            _ => !matches!(port, 0 | 3001 | 7907 | 7911..=7918 | 8377),
        } {
            ports.push(port);
        }
    }
    if ports.is_empty() {
        return Err("public port not enabled for anonymous catalog".into());
    }
    Ok(ports)
}

fn session(db: &Connection, site: &str, port: u16) -> Result<Option<(i64, String, bool)>> {
    if matches!(site, "WEIBO" | "DEVIANTART" | "SKEB")
        && !matches!(port, 0 | 3001 | 7907 | 7911..=7918 | 8377)
    {
        let bound = db.query_row(
            "SELECT a.id,c.iv,h.login_state!='valid' OR coalesce(h.checked_at,0)<unixepoch()-1800
             FROM site_port p JOIN platform_account a ON a.id=p.gallery_account_id
             JOIN platform_credential c ON c.account_id=a.id
             JOIN gallery_account_health h ON h.account_id=a.id
             WHERE p.enabled=1 AND p.source=? AND p.port=? AND upper(a.platform)=p.source
             AND a.status='active' AND h.login_state!='lapsed'",
            (site,port), |r| Ok((r.get(0)?,r.get(1)?,r.get(2)?)),
        ).optional()?;
        if bound.is_some() {
            return Ok(bound);
        }
    }
    public_ports(db, site, Some(port))?;
    Ok(None)
}

fn same_binding(progress: &Value, expected: &Value) -> bool {
    ["site", "uid", "lane", "local", "port"]
        .iter()
        .all(|key| progress[*key] == expected[*key])
}

// A new incremental batch may take over an unfinished directory scan.
// Keep previous HTTP observations in their original rounds. The compare
// and hand-off run in the same writer transaction as creation of the new task.
fn resume_pending(
    db: &Connection,
    artist: i64,
    scope: &str,
    next: &mut Value,
) -> Result<(u32, bool)> {
    let previous = db
        .query_row(
            "SELECT t.id,t.status,t.scope,t.progress_json,t.fail_count FROM crawl_task t
         JOIN crawl_round r ON r.id=t.round_id WHERE t.artist_id=? AND r.kind='incremental'
         AND r.batch_id LIKE 'native/%' AND json_extract(t.progress_json,'$.account')=?
         ORDER BY t.id DESC LIMIT 1",
            params![artist, next["account"].as_i64()],
            |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, String>(2)?,
                    r.get::<_, String>(3)?,
                    r.get::<_, u32>(4)?,
                ))
            },
        )
        .optional()?;
    let Some((task, status, kind, raw, fails)) = previous else {
        return Ok((0, false));
    };
    if !matches!(status.as_str(), "queued" | "running" | "failed_retryable") || kind != scope {
        return Ok((0, false));
    }
    let mut prior: Value = serde_json::from_str(&raw)?;
    if !same_binding(&prior, next) {
        return Ok((0, false));
    }
    ensure_free(db, task)?;
    db.execute("UPDATE crawl_task SET status='yielding' WHERE id=?", [task])?;
    prior["previous"] = json!(task);
    *next = prior;
    Ok((fails, status == "running"))
}

fn ensure_free(db: &Connection, task: i64) -> Result<()> {
    if db
        .prepare("SELECT 1 FROM catalog_claim WHERE id=?")?
        .exists([task])?
    {
        return Err("catalog request in flight".into());
    }
    Ok(())
}

pub(super) fn prepare(
    db: &Connection,
    opt: &Options,
) -> Result<(Vec<Job>, HashMap<String, Clock>)> {
    // @state-holder A writer can serve the dashboard and startup concurrently. Its TEMP
    // table dies with the connection, unlike the durable running status.
    db.execute_batch("CREATE TEMP TABLE IF NOT EXISTS catalog_claim(id INTEGER PRIMARY KEY)")?;
    // Include events committed between the final page and this transaction.
    let mut tail = clock::advance(db, None)?;
    while tail.is_some() {
        tail = clock::advance(db, tail)?;
    }
    let at = now();
    let kind = if opt.rescan {
        "full-rescan"
    } else {
        "incremental"
    };
    db.execute(
        "INSERT INTO crawl_round(batch_id,kind,status,started_at) VALUES(?,?,'running',?)
        ON CONFLICT(batch_id) DO NOTHING",
        params![opt.batch, kind, at],
    )?;
    let round: i64 = db.query_row(
        "SELECT id FROM crawl_round WHERE batch_id=? AND kind=?",
        params![opt.batch, kind],
        |r| r.get(0),
    )?;
    let mut existing = HashMap::new();
    let mut query = db.prepare(
        "SELECT id,progress_json,status,fail_count,artist_id FROM crawl_task WHERE round_id=?",
    )?;
    let mut rows = query.query([round])?;
    while let Some(r) = rows.next()? {
        let progress: Value = serde_json::from_str(&r.get::<_, String>(1)?)?;
        let id = progress["account"].as_i64().ok_or("unknown checkpoint")?;
        existing.insert(
            id,
            (
                r.get::<_, i64>(0)?,
                progress,
                r.get::<_, String>(2)?,
                r.get::<_, u32>(3)?,
                r.get::<_, i64>(4)?,
            ),
        );
    }
    let resume = !existing.is_empty();
    let mut seen = HashMap::new();
    let mut jobs = vec![];
    let mut clocks = HashMap::new();
    for &(id, port) in &opt.accounts {
        if let Some(previous) = seen.insert(id, port) {
            if previous != port {
                return Err("conflicting account ports".into());
            }
            continue;
        }
        let (artist, site, uid, full, selected) = account(db, id)?;
        protocol::validate(&site, &uid)?;
        let session = if opt.fixture.is_none() {
            session(db, &site, port)?
        } else {
            None
        };
        let lane = clock::key(&site, port, false);
        let spacing = clock::interval(&site, false)?;
        let binding = json!({"account":id,"site":site,"uid":uid,"lane":lane,
            "local":opt.fixture.is_some(),"port":port});
        let (task, progress, fails, running) = if resume {
            let (task, p, status, fails, owner) =
                existing.remove(&id).ok_or("batch accounts changed")?;
            if owner != artist || !same_binding(&p, &binding) {
                return Err("checkpoint binding changed".into());
            }
            if matches!(status.as_str(), "done" | "failed_terminal" | "yielding") {
                continue;
            }
            ensure_free(db, task)?;
            (task, p, fails, status == "running")
        } else {
            let mut p = binding;
            p["cursor"] = json!(1);
            let scope = if opt.rescan || !full {
                "full_history"
            } else {
                "incremental"
            };
            let (fails, interrupted) = if opt.rescan {
                (0, false)
            } else {
                resume_pending(db, artist, scope, &mut p)?
            };
            db.execute("INSERT INTO crawl_task(round_id,artist_id,tier,scope,progress_json,fail_count,created_at,updated_at)
                VALUES(?,?,?,?,?,?,?,?)",params![round,artist,if selected{1}else{2},scope,p.to_string(),fails,at,at])?;
            (db.last_insert_rowid(), p, fails, interrupted)
        };
        if !clocks.contains_key(&lane) {
            let clock = super::clock::restore_lane(db, &lane)?;
            clocks.insert(lane.clone(), clock);
        }
        if running {
            let clock = clocks.get_mut(&lane).unwrap();
            clock.next = clock.next.max(at + spacing)
        }
        jobs.push(Job {
            session,
            task,
            round,
            artist,
            site,
            uid,
            progress,
            fails,
            lane,
            spacing,
            selected,
            port,
        });
    }
    if !existing.is_empty() {
        return Err("batch accounts changed".into());
    }
    jobs.sort_by_key(|j| j.task);
    Ok((jobs, clocks))
}

fn check_binding(db: &Connection, j: &Job, public: bool) -> Result<()> {
    let (artist, site, uid, _, _) = account(db, j.progress["account"].as_i64().ok_or("account")?)?;
    if (artist, &site, &uid) != (j.artist, &j.site, &j.uid) {
        return Err("binding changed".into());
    }
    if public {
        let current = session(db, &site, j.port)?;
        if current.as_ref().map(|(id, iv, _)| (id, iv)) !=
            j.session.as_ref().map(|(id, iv, _)| (id, iv)) {
            return Err("catalog session changed".into());
        }
    }
    Ok(())
}

pub(super) fn claim(db: &Connection, j: &Job, public: bool) -> Result<()> {
    check_binding(db, j, public)?;
    db.execute("INSERT INTO catalog_claim VALUES(?)", [j.task])?;
    if db.execute(
        "UPDATE crawl_task SET status='running',updated_at=?,tier=? WHERE id=? AND status IN ('queued','running','failed_retryable') AND progress_json=?",
        params![now(), if j.selected { 1 } else { 2 }, j.task, j.progress.to_string()],
    )? != 1 { return Err("checkpoint transferred".into()); }
    Ok(())
}

fn admit(db: &Connection, policy: &Policy, j: &Job, p: &Post, at: i64) -> Result<Option<i64>> {
    let prior = db
        .query_row(
            "SELECT work_id FROM work_source WHERE source=? AND source_pid=?",
            params![j.site, p.pid],
            |r| r.get::<_, i64>(0),
        )
        .optional()?;
    let (work, state) = if let Some(w) = prior {
        (w, "checked")
    } else {
        db.execute("INSERT INTO work(created_at) VALUES(?)", [at])?;
        let w = db.last_insert_rowid();
        db.execute("INSERT INTO work_source(work_id,source,source_pid,origin_url,image_count) VALUES(?,?,?,?,?)",
            params![w,j.site,p.pid,p.origin,p.count])?;
        (w, "candidate")
    };
    if prior.is_none() || policy.tag_source(db, work.try_into()?)? == j.site {
        db.execute(
            "INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES(?,?,?,?)
             ON CONFLICT(work_id) DO UPDATE SET tags_json=excluded.tags_json,
                 meta_source=excluded.meta_source, updated_at=excluded.updated_at",
            params![work, json!(p.tags).to_string(), j.site, at],
        )?;
    }
    let published = match &p.published {
        Some(raw) if j.site == "Y" => raw.parse::<i64>().ok().and_then(|s| s.checked_mul(1000)),
        Some(raw) => db.query_row(
            "SELECT CAST(round(unixepoch(?,'subsec')*1000) AS INTEGER)",
            [raw],
            |r| r.get(0),
        )?,
        None => None,
    };
    if let Some(date) = published {
        db.execute(
            "UPDATE work_source SET posted_at=? WHERE work_id=? AND source=? AND source_pid=?",
            params![date, work, j.site, p.pid],
        )?;
    }
    db.execute(
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(round_id,source,work_id) DO NOTHING",
        params![j.round, j.site, work, j.artist, state, at],
    )?;
    Ok(published)
}

pub(super) fn finish(
    db: &Connection,
    mut j: Job,
    reply: Reply,
    mut event: Value,
    at: i64,
) -> Result<Option<Job>> {
    check_binding(db, &j, j.progress["local"] == false)?;
    let current: bool = db.query_row(
        "SELECT EXISTS(SELECT 1 FROM crawl_task
        WHERE id=? AND status='running' AND progress_json=?)",
        params![j.task, j.progress.to_string()],
        |r| r.get(0),
    )?;
    if !current {
        return Err("stale catalog response".into());
    }
    db.execute("DELETE FROM catalog_claim WHERE id=?", [j.task])?;
    let status = if let Some(page) = reply.page {
        let policy = Policy::read(db)?;
        for p in &page.posts {
            // Only a timestamp from this response proves remote coverage.
            if let Some(date) = admit(db, &policy, &j, p, at)?
                && j.progress["oldest"].as_i64().is_none_or(|old| date < old)
            {
                j.progress["oldest"] = json!(date);
            }
        }
        event["count"] = json!(page.posts.len());
        j.fails = 0;
        j.progress["retryAt"] = Value::Null;
        if let Some(next) = page.next {
            j.progress["cursor"] = next;
            j.progress["head"] = json!(page.posts.first().map(|p| &p.pid));
            "queued"
        } else {
            j.progress["cursor"] = Value::Null;
            "done"
        }
    } else {
        j.fails += 1;
        if j.fails >= 2 && j.fails < 5 {
            j.progress["retryAt"] = json!(at + (30000_i64 << j.fails.saturating_sub(3)));
        }
        if j.fails >= 5 {
            "failed_terminal"
        } else {
            "failed_retryable"
        }
    };
    event["status"] = json!(status);
    db.execute(
        "INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
        SELECT batch_id,?,?,? FROM crawl_round WHERE id=? ON CONFLICT DO NOTHING",
        params![j.artist, j.site, event["start"].as_i64(), j.round],
    )?;
    db.execute(
        "INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES(?,?,'native_http',?)",
        params![j.task, at, event.to_string()],
    )?;
    db.execute(
        "UPDATE crawl_task SET status=?,progress_json=?,fail_count=?,updated_at=? WHERE id=?",
        params![status, j.progress.to_string(), j.fails, at, j.task],
    )?;
    if matches!(status, "done" | "failed_terminal") {
        let mut previous = j.progress["previous"].as_i64();
        while let Some(id) = previous {
            let (round, parent) = db.query_row(
                "UPDATE crawl_task SET status=?,updated_at=? WHERE id=? AND status='yielding'
                RETURNING round_id,json_extract(progress_json,'$.previous')",
                params![status, at, id],
                |r| Ok((r.get::<_, i64>(0)?, r.get(1)?)),
            )?;
            settle(db, round)?;
            previous = parent;
        }
        if status == "done" {
            db.execute(
                "UPDATE account SET first_full_done=1 WHERE id=? AND first_full_done=0",
                [j.progress["account"].as_i64()],
            )?;
        }
        settle(db, j.round)?;
    }
    Ok(matches!(status, "queued" | "failed_retryable").then_some(j))
}

fn settle(db: &Connection, round: i64) -> Result<()> {
    db.execute(
        "UPDATE crawl_round SET status='settling' WHERE id=?1 AND NOT EXISTS
        (SELECT 1 FROM crawl_task WHERE round_id=?1 AND status NOT IN ('done','failed_terminal'))",
        [round],
    )?;
    Ok(())
}

// A failed drain may leave several requests in flight. Release just its
// temporary ownership after cancellation, preserving durable running cursors
// so prepare applies the normal interrupted-request spacing on the next wake.
pub(super) fn release(db: &Connection, claims: std::collections::HashSet<i64>) -> Result<()> {
    let mut delete = db.prepare_cached("DELETE FROM catalog_claim WHERE id=?")?;
    for task in claims {
        delete.execute([task])?;
    }
    Ok(())
}
