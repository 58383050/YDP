//! Eligibility is scoped to the crawl and artist. Never invent a Pixiv page.
use super::{Page, round::now};
use crate::Result;
use rusqlite::{Connection, OptionalExtension, params};
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashSet};

#[derive(Clone, Copy)]
pub(super) struct Scope {
    pub artist: i64,
    pub crawl: i64,
    pub round: i64,
}

pub(super) enum Start {
    Wait(Value),
    Ready(Scope),
}

fn scan_complete(db: &Connection, artist: i64, crawl: i64) -> Result<bool> {
    Ok(db.query_row("SELECT NOT EXISTS(SELECT 1 FROM crawl_task
          WHERE round_id=?1 AND artist_id=?2 AND status!='done')
        AND NOT EXISTS(SELECT 1 FROM rescan_queue q LEFT JOIN rescan_execution_round e ON e.rescan_id=q.id
          WHERE (e.round_id=?1 OR q.origin_round_id=?1) AND q.artist_id=?2 AND q.status!='done')",
        [crawl,artist],|r|r.get(0))?)
}

pub(super) fn start(db: &Connection, artist: i64, crawl: i64) -> Result<Start> {
    let existing = db
        .query_row(
            "SELECT id,status FROM similarity_round WHERE artist_id=? AND related_round_id=?",
            [artist, crawl],
            |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?)),
        )
        .optional()?;
    if let Some((id, status)) = &existing {
        if status == "completed" {
            return Ok(Start::Wait(
                json!({"roundId":id,"state":"completed","reusedRound":true,"event":null}),
            ));
        }
    }
    let status: String = db.query_row(
        "SELECT status FROM crawl_round WHERE id=?1 AND
        (EXISTS(SELECT 1 FROM crawl_work WHERE round_id=?1 AND artist_id=?2)
         OR EXISTS(SELECT 1 FROM crawl_task WHERE round_id=?1 AND artist_id=?2))",
        [crawl, artist],
        |r| r.get(0),
    )?;
    // A discovery made during a running history scan belongs to that scan.
    // Only transfer unpublished discoveries. Existing pending retries retain
    // their own round and must not delay a later independent batch.
    if existing.is_none() && status != "closed" {
        let active = db
            .query_row(
                "SELECT t.round_id FROM crawl_task t JOIN crawl_round r ON r.id=t.round_id
            WHERE t.artist_id=?1 AND t.status IN ('running','yielding')
            AND r.kind IN ('full-rescan','mixed') AND r.status!='closed'
            AND (SELECT kind FROM crawl_round WHERE id=?2)='incremental'
            ORDER BY t.id LIMIT 1",
                [artist, crawl],
                |r| r.get::<_, i64>(0),
            )
            .optional()?;
        if let Some(target) = active {
            db.execute("INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at,initial_site)
                SELECT ?3,source,work_id,artist_id,release_state,created_at,initial_site FROM crawl_work
                WHERE artist_id=?1 AND round_id=?2 AND release_state='candidate'
                ON CONFLICT(round_id,source,work_id) DO UPDATE SET release_state='candidate',
                initial_site=max(initial_site,excluded.initial_site) WHERE release_state='checked' AND artist_id=?1",
                [artist,crawl,target])?;
            db.execute("UPDATE crawl_work AS w SET release_state='checked' WHERE w.artist_id=?1 AND w.round_id=?2
                AND w.release_state='candidate' AND EXISTS(SELECT 1 FROM crawl_work x WHERE x.round_id=?3
                    AND x.artist_id=?1 AND x.work_id=w.work_id AND x.source=w.source)",[artist,crawl,target])?;
            return Ok(Start::Wait(
                json!({"state":"scanning","mergedInto":target,"event":null}),
            ));
        }
    }
    if !scan_complete(db, artist, crawl)?
        || status == "open"
        || (status == "running"
            && !db.query_row(
                "SELECT EXISTS(SELECT 1 FROM crawl_task
            WHERE round_id=? AND artist_id=? AND status='done')",
                [crawl, artist],
                |r| r.get::<_, bool>(0),
            )?)
    {
        return Ok(Start::Wait(json!({"state":"scanning","event":null})));
    }
    if status != "closed" {
        db.execute("UPDATE crawl_work SET release_state='gate_pending' WHERE round_id=? AND artist_id=? AND release_state='candidate'",[crawl,artist])?;
    }
    let round = if let Some((id, _)) = existing {
        id
    } else {
        db.execute(
            "INSERT INTO similarity_round(artist_id,related_round_id,created_at) VALUES(?,?,?)",
            [artist, crawl, now()],
        )?;
        db.last_insert_rowid()
    };
    Ok(Start::Ready(Scope {
        artist,
        crawl,
        round,
    }))
}

pub(super) struct Pending {
    id: i64,
    crawl: i64,
    pub work: i64,
    source: String,
    initial: bool,
}

pub(super) struct Inventory {
    pub pages: Vec<Page>,
    pub required: Vec<bool>,
    pub pending: Vec<Pending>,
}

impl Scope {
    pub fn inventory(&self, db: &Connection) -> Result<Inventory> {
        let args = [self.artist, self.crawl];
        let pending = db
            .prepare(
                "SELECT id,round_id,work_id,source,initial_site FROM crawl_work
            WHERE artist_id=?1 AND release_state='gate_pending' AND
              (round_id=?2 OR (initial_site=1 AND source IN
               (SELECT source FROM crawl_work WHERE artist_id=?1 AND round_id=?2
                AND initial_site=1 AND release_state='gate_pending'))) ORDER BY id",
            )?
            .query_map(args, |r| {
                Ok(Pending {
                    id: r.get(0)?,
                    crawl: r.get(1)?,
                    work: r.get(2)?,
                    source: r.get(3)?,
                    initial: r.get(4)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        let mut works: BTreeMap<i64, bool> = BTreeMap::new();
        for row in db
            .prepare(
                "SELECT DISTINCT work_id,source FROM crawl_work WHERE artist_id=?
            AND release_state IN ('released','partial_released')",
            )?
            .query_map([self.artist], |r| {
                Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?))
            })?
        {
            let (id, source) = row?;
            *works.entry(id).or_default() |= source != "P";
        }
        for p in &pending {
            *works.entry(p.work).or_default() |= p.source != "P";
        }
        let mut keys = BTreeMap::<i64, Vec<String>>::new();
        for row in db.prepare("SELECT DISTINCT work_id,page_key FROM work_version WHERE page_key IS NOT NULL
            AND page_key!='' AND work_id IN (SELECT work_id FROM crawl_work WHERE artist_id=?) ORDER BY work_id,page_key")?
            .query_map([self.artist],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?)))?{
            let (id,key)=row?;
            keys.entry(id).or_default().push(key);
        }
        let mut known = HashSet::new();
        let mut frozen = BTreeMap::new();
        for row in db.prepare("SELECT p.work_id,p.page_key,r.id,p.qualified_new FROM similarity_round r
            JOIN similarity_round_page p ON p.round_id=r.id WHERE r.artist_id=? AND (r.status='completed' OR r.id=?)")?
            .query_map([self.artist,self.round],|r|Ok((Page(r.get(0)?,r.get(1)?),r.get::<_,i64>(2)?,r.get::<_,bool>(3)?)))?{
            let (p,id,new)=row?;
            if id==self.round{frozen.insert(p,new);}else{known.insert(p);}
        }
        let mut insert=db.prepare_cached("INSERT INTO similarity_round_page(round_id,work_id,page_key,qualified_new) VALUES(?,?,?,?)")?;
        for (work, single) in works {
            let mut names = keys
                .remove(&work)
                .unwrap_or_default()
                .into_iter()
                .map(Some)
                .collect::<Vec<_>>();
            if names.is_empty() && single {
                names.push(None);
            }
            for key in names {
                let page = Page(work, key);
                if !frozen.contains_key(&page) {
                    let new = !known.contains(&page);
                    insert.execute(params![self.round, work, page.1, new])?;
                    frozen.insert(page, new);
                }
            }
        }
        let (pages, required) = frozen.into_iter().unzip();
        Ok(Inventory {
            pages,
            required,
            pending,
        })
    }

    pub fn publish(
        &self,
        db: &Connection,
        inventory: &Inventory,
        failed: &HashSet<i64>,
    ) -> Result<Vec<i64>> {
        if !scan_complete(db, self.artist, self.crawl)? {
            return Err("scan changed".into());
        }
        let known: HashSet<_> = inventory
            .pages
            .iter()
            .filter(|p| p.1.is_some())
            .map(|p| p.0)
            .collect();
        let ok =
            |p: &Pending| (p.source != "P" || known.contains(&p.work)) && !failed.contains(&p.work);
        let mut blocked = HashSet::new();
        for p in inventory.pending.iter().filter(|p| p.initial) {
            if !ok(p) || !scan_complete(db,self.artist,p.crawl)? || db.query_row("SELECT
                EXISTS(SELECT 1 FROM account WHERE artist_id=?1 AND platform=?2 AND status!='archived' AND first_full_done=0)
                OR EXISTS(SELECT 1 FROM crawl_work WHERE artist_id=?1 AND source=?2 AND initial_site=1 AND release_state='candidate')",
                params![self.artist,p.source],|r|r.get::<_,bool>(0))?{
                blocked.insert(&p.source);
            }
        }
        let allowed = |p: &Pending| ok(p) && (!p.initial || !blocked.contains(&p.source));
        let partial: HashSet<_> = inventory
            .pending
            .iter()
            .filter(|p| !allowed(p))
            .map(|p| p.crawl)
            .collect();
        let time = now();
        let mut released = vec![];
        let mut release=db.prepare_cached("UPDATE crawl_work SET release_state=?,released_at=? WHERE id=? AND release_state='gate_pending'")?;
        let mut receipt=db.prepare_cached("INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
            SELECT t.id,?1,'pair',json_object('source',s.source,'sourcePid',s.source_pid,'workId',s.work_id,'similarityOk',json(?2))
            FROM crawl_task t JOIN work_source s ON s.work_id=?3 AND s.source=?4
            WHERE t.artist_id=?5 AND t.round_id=?6 AND (json_extract(t.progress_json,'$.site') IS NULL OR json_extract(t.progress_json,'$.site')=?4)
            ORDER BY t.id,s.id LIMIT 1")?;
        for p in &inventory.pending {
            receipt.execute(params![
                time,
                ok(p).to_string(),
                p.work,
                p.source,
                self.artist,
                p.crawl
            ])?;
            if allowed(p) {
                let state = if partial.contains(&p.crawl) {
                    "partial_released"
                } else {
                    "released"
                };
                release.execute(params![state, time, p.id])?;
                released.push(p.work);
            }
        }
        Ok(released)
    }
}
