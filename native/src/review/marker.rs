use super::{Connection, Result, Value, Writer, commit, json, now};
use rusqlite::params;

// Both A15 and the retry command must see the same newest failed attempt.
pub(super) const PENDING: &str = "FROM dpy_target t WHERE status IN ('partial','failed')
    AND EXISTS(SELECT 1 FROM artist a WHERE a.id=t.artist_id)
    AND NOT EXISTS(SELECT 1 FROM dpy_target n WHERE n.artist_id=t.artist_id
    AND n.platform=t.platform
    AND (n.decision_seq,n.computation_id)>(t.decision_seq,t.computation_id))";

struct Target {
    artist: i64,
    site: String,
    work: i64,
    date: i64,
    seq: i64,
}

fn target(row: &rusqlite::Row<'_>) -> rusqlite::Result<Target> {
    Ok(Target {
        artist: row.get(0)?,
        site: row.get(1)?,
        work: row.get(2)?,
        date: row.get(3)?,
        seq: row.get(4)?,
    })
}

pub(super) fn mark(writer: &Writer, work: i64, site: String, pid: String) -> Result<Value> {
    commit(writer, move |db| {
        let date:Option<i64>=db.query_row("SELECT posted_at FROM work_source
            WHERE work_id=? AND source=? AND source_pid=? AND status='available'
            AND EXISTS(SELECT 1 FROM crawl_work w JOIN artist_selection USING(artist_id)
            WHERE w.work_id=work_source.work_id AND release_state IN ('released','partial_released'))",
            params![work,site,pid],|r|r.get(0))?;
        let date = date.ok_or("anchor_date_unavailable")?;
        let mut q = db.prepare(
            "SELECT DISTINCT artist_id,platform,?1,?2,
            (SELECT coalesce(max(decision_seq),0)+1 FROM dpy_computation)
            FROM artist_selection JOIN account USING(artist_id)
            WHERE status!='archived' ORDER BY artist_id,platform",
        )?;
        let targets = q
            .query_map([work, date], target)?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        if targets.is_empty() {
            return Err("dpy_account_provider_unavailable".into());
        }
        settle(db, targets)
    })
}

pub(super) fn retry(writer: &Writer, batch: i64) -> Result<Value> {
    commit(writer, move |db| {
        let mut q = db.prepare(&format!(
            "SELECT artist_id,platform,anchor_work_id,anchor_posted_at,
            decision_seq {PENDING} AND computation_id=? ORDER BY artist_id,platform"
        ))?;
        let targets = q
            .query_map([batch], target)?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        if targets.is_empty() {
            return Err("no_failed_targets".into());
        }
        settle(db, targets)
    })
}

fn outcome(good: usize, total: usize) -> &'static str {
    if good == 0 {
        "failed"
    } else if good == total {
        "completed"
    } else {
        "partial"
    }
}

// Use the latest matching catalog checkpoint. Imported accounts without
// native receipts still carry their original full-history completion flag.
fn settle(db: &Connection, targets: Vec<Target>) -> Result<Value> {
    let seq = targets[0].seq;
    let at = now();
    db.execute(
        "INSERT INTO dpy_computation(decision_seq,created_at) VALUES(?,?)",
        [seq, at],
    )?;
    let batch = db.last_insert_rowid();
    let mut results = vec![];
    let mut complete = 0;
    for Target {
        artist,
        site,
        work,
        date,
        seq,
    } in targets
    {
        let total=db.execute("INSERT INTO dpy_account_result(computation_id,artist_id,platform,account_uid,ok,reason)
            SELECT ?1,artist_id,platform,account_uid,ok,
            CASE WHEN NOT ok THEN 'full_crawl_pending' END FROM (
              SELECT a.*,coalesce((
                SELECT json_extract(t.progress_json,'$.site') IS a.platform
                    AND json_extract(t.progress_json,'$.uid') IS a.account_uid
                    AND (t.status='done' OR coalesce(json_extract(t.progress_json,'$.oldest')<=?4,0))
                FROM crawl_task t JOIN crawl_round r ON r.id=t.round_id
                WHERE t.artist_id=a.artist_id AND r.batch_id LIKE 'native/%'
                AND json_extract(t.progress_json,'$.account')=a.id
                ORDER BY t.id DESC LIMIT 1),a.first_full_done) ok
              FROM account a WHERE artist_id=?2 AND platform=?3 AND status!='archived'
            )",params![batch,artist,site,date])?;
        let failed = db
            .prepare(
                "SELECT account_uid FROM dpy_account_result
             WHERE computation_id=? AND artist_id=? AND platform=? AND ok=0 ORDER BY account_uid",
            )?
            .query_map(params![batch, artist, site], |r| r.get::<_, String>(0))?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        let state = outcome(total - failed.len(), total);
        let mut boundary: Option<i64> = None;
        if state == "completed" {
            complete += 1;
            boundary=db.query_row("SELECT (SELECT s.work_id FROM work_source s
                JOIN crawl_work w ON w.work_id=s.work_id WHERE w.artist_id=? AND s.source=?
                AND s.status='available' AND s.posted_at<=? AND w.release_state IN ('released','partial_released')
                ORDER BY s.posted_at DESC,s.work_id,s.id LIMIT 1)",params![artist,site,date],|r|r.get(0))?;
            if let Some(id) = boundary {
                db.execute(
                    "INSERT INTO dpy_marker(artist_id,platform,boundary_work_id,updated_at)
                    VALUES(?,?,?,?) ON CONFLICT(artist_id,platform) DO UPDATE SET
                    boundary_work_id=excluded.boundary_work_id,updated_at=excluded.updated_at",
                    params![artist, site, id, at],
                )?;
            }
        }
        db.execute(
            "INSERT INTO dpy_target(computation_id,artist_id,platform,anchor_work_id,
            anchor_posted_at,boundary_work_id,status,decision_seq) VALUES(?,?,?,?,?,?,?,?)",
            params![batch, artist, site, work, date, boundary, state, seq],
        )?;
        results.push(
            json!({"artistId":artist,"platform":site,"status":state,"boundaryWorkId":boundary,"failedAccountUids":failed}),
        );
    }
    let status = outcome(complete, results.len());
    db.execute(
        "UPDATE dpy_computation SET status=? WHERE id=?",
        params![status, batch],
    )?;
    Ok(json!({"computationId":batch,"decisionSeq":seq,"status":status,"results":results}))
}
