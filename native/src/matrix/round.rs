//! One resumable traversal. All decoding runs outside Writer transactions.
use super::{
    Page, Pair, Snapshot,
    admit::{Inventory, Scope, Start},
    clusters, dedup,
    fingerprint::{self, Print},
    reader,
    write::{self, Finding},
};
use crate::{Result, storage::Writer};
use rusqlite::Connection;
use serde_json::{Value, json};
use std::{
    collections::{HashMap, HashSet},
    sync::mpsc,
    time::{SystemTime, UNIX_EPOCH},
};

pub(super) fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

pub(super) fn commit<T: Send + 'static>(
    writer: &Writer,
    op: impl FnOnce(&Connection) -> Result<T> + Send + 'static,
) -> Result<T> {
    let (send, recv) = mpsc::channel();
    writer
        .submit(false, move |db| {
            send.send(op(db)?).map_err(|_| "round receiver closed")?;
            Ok(())
        })?
        .recv()??;
    Ok(recv.recv()?)
}

pub(super) fn cover(page: &Page) -> Result<image::RgbImage> {
    fingerprint::load(crate::media::cover_path(page.0, page.1.as_deref())?)
}

#[derive(Default)]
struct Stats {
    candidates: usize,
    reused: usize,
    comparisons: usize,
    failures: usize,
    decoded: usize,
    blocked: HashSet<i64>,
}

fn sparse(db: &Connection, artist: i64, pages: &[Page]) -> Result<HashSet<(usize, usize)>> {
    let ord: HashMap<_, _> = pages.iter().enumerate().map(|(i, p)| (p, i)).collect();
    let mut saved = HashSet::new();
    let mut q = db.prepare(
        "SELECT work_id,page_key,peer_work_id,peer_page_key FROM similarity_pair
        WHERE artist_id=? AND pair_state='completed'",
    )?;
    let mut rows = q.query([artist])?;
    while let Some(r) = rows.next()? {
        if let (Some(&a), Some(&b)) = (
            ord.get(&Page(r.get(0)?, r.get(1)?)),
            ord.get(&Page(r.get(2)?, r.get(3)?)),
        ) {
            saved.insert((a.min(b), a.max(b)));
        }
    }
    Ok(saved)
}

fn traverse(writer: &Writer, scope: Scope, inv: &Inventory, focus: Option<Page>) -> Result<Stats> {
    let db = reader()?;
    let mut stats = Stats::default();
    let pages = &inv.pages;
    let mut required = inv.required.clone();
    let pending: HashSet<_> = inv.pending.iter().map(|p| p.work).collect();
    for (i, p) in pages.iter().enumerate() {
        required[i] |= pending.contains(&p.0);
    }
    let mut rows: Vec<_> = (0..pages.len()).filter(|&i| required[i]).collect();
    let first = focus
        .map(|p| {
            pages
                .iter()
                .position(|k| k == &p)
                .ok_or("focus page not admitted")
        })
        .transpose()?;
    if let Some(i) = first {
        rows.retain(|&n| i != n);
        rows.insert(0, i);
    }
    if rows.is_empty() {
        return Ok(stats);
    }
    let sparse = sparse(&db, scope.artist, pages)?;
    let snapshot = Snapshot::open(&db, scope.artist)?;
    let peers: Vec<_> = pages.iter().map(|p| (p.0, p.1.as_deref())).collect();
    let stride = pages.len().div_ceil(32);
    let mut seen = vec![false; pages.len()];
    let mut prints = HashMap::new();
    let mut batch = Vec::new();
    let flush = |batch: &mut Vec<Finding>, foreground| -> Result<()> {
        if !batch.is_empty() {
            let values = std::mem::take(batch);
            writer
                .submit(foreground, move |db| {
                    write::record(db, scope.artist, scope.round, now(), values)
                })?
                .recv()??;
        }
        Ok(())
    };
    let mut slice = std::time::Instant::now();
    for band in rows.chunks((65536 / pages.len()).max(1)) {
        let left = band.iter().map(|&i| peers[i]).collect::<Vec<_>>();
        let bits = snapshot.project(&left, &peers)?;
        for (n, &i) in band.iter().enumerate() {
            seen[i] = true;
            for (j, other) in pages.iter().enumerate() {
                if first != Some(i) && slice.elapsed() >= std::time::Duration::from_millis(4) {
                    std::thread::yield_now();
                    slice = std::time::Instant::now();
                }
                if seen[j] || (!required[i] && !required[j]) {
                    continue;
                }
                stats.candidates += 1;
                if bits[n * stride + j / 32] & (1 << (j % 32)) != 0
                    || sparse.contains(&(i.min(j), i.max(j)))
                {
                    stats.reused += 1;
                    continue;
                }
                for index in [i, j] {
                    prints.entry(index).or_insert_with(|| {
                        stats.decoded += 1;
                        cover(&pages[index]).ok().map(|rgb| Print::new(&rgb))
                    });
                }
                let a = &prints[&i];
                let b = &prints[&j];
                let hit = if let (Some(a), Some(b)) = (a, b) {
                    stats.comparisons += 1;
                    Some(a.compare(b).hit())
                } else {
                    stats.failures += 1;
                    // Only the unavailable work fails admission. Its usable peer
                    // may enter the partial release, but the round stays running.
                    if a.is_none() {
                        stats.blocked.insert(pages[i].0);
                    }
                    if b.is_none() {
                        stats.blocked.insert(other.0);
                    }
                    None
                };
                batch.push(Finding {
                    pair: Pair(pages[i].clone(), other.clone()).ordered()?,
                    hit,
                });
                if batch.len() == 32 {
                    flush(&mut batch, first == Some(i))?;
                }
            }
            if first == Some(i) {
                flush(&mut batch, true)?;
            }
        }
    }
    flush(&mut batch, false)?;
    Ok(stats)
}

pub(super) fn settle(
    writer: &Writer,
    artist: i64,
    crawl: i64,
    focus: Option<Page>,
) -> Result<Value> {
    let start = commit(writer, move |db| super::admit::start(db, artist, crawl))?;
    let scope = match start {
        Start::Wait(v) => return Ok(v),
        Start::Ready(scope) => scope,
    };
    let inventory = commit(writer, move |db| scope.inventory(db))?;
    let stats = traverse(writer, scope, &inventory, focus)?;
    let verified = dedup::reconcile(writer, artist, &inventory.pages)?;
    commit(writer, move |db| {
        let released = scope.publish(db, &inventory, &stats.blocked)?;
        let pending = inventory.pending.len() - released.len();
        let complete = pending == 0 && stats.failures == 0;
        let result = clusters::materialize(db, scope, &inventory, complete)?;
        let mut event = Value::Null;
        if complete {
            let time = now();
            let changed=db.execute("UPDATE similarity_round SET status='completed',completed_at=?,
                completed_seq=(SELECT ifnull(max(completed_seq),0)+1 FROM similarity_round),reordered=?
                WHERE id=? AND status='running'",rusqlite::params![time,result.reordered,scope.round])?;
            if changed != 1 {
                return Err("stale similarity round".into());
            }
            db.execute("UPDATE crawl_round SET status='closed',ended_at=?1 WHERE id=?2 AND status!='closed'
                AND NOT EXISTS(SELECT 1 FROM crawl_work WHERE round_id=?2 AND release_state IN ('candidate','gate_pending'))
                AND NOT EXISTS(SELECT 1 FROM crawl_task WHERE round_id=?2 AND status!='done')",[time,crawl])?;
            event = json!({"kind":"similarity-complete","artistId":artist,"roundId":scope.round,"reordered":result.reordered});
        }
        Ok(
            json!({"roundId":scope.round,"state":if complete{"completed"}else{"running"},
            "pages":inventory.pages.len(),"candidates":stats.candidates,"reused":stats.reused,
            "compared":stats.comparisons,"decoded":stats.decoded,"failed":stats.failures,
            "verified":verified,"pending":pending,"released":released,"event":event,
            "clusterIds":result.ids,"groups":result.changed}),
        )
    })
}

pub(super) fn resume(writer: &Writer) -> Result<Value> {
    let db = reader()?;
    let mut jobs = db.prepare(
        "SELECT artist_id,related_round_id FROM similarity_round
        WHERE status='running' AND related_round_id IS NOT NULL
        ORDER BY artist_id IN artist_selection DESC,id",
    )?;
    let rows = jobs
        .query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut results = vec![];
    for (artist, crawl) in rows {
        results.push(settle(writer, artist, crawl, None)?);
    }
    Ok(Value::Array(results))
}
