use super::{
    naming::Page,
    route::Route,
    transfer::{Job, Task},
    *,
};
use rusqlite::OptionalExtension;

const ACTIVE: &str = "('pending','running','failed')";

impl Manager {
    pub(super) fn recover(&self) -> Result<()> {
        let mut rows = self
            .db
            .prepare("SELECT id FROM download_task WHERE status='running'")?;
        let ids = rows
            .query_map([], |r| r.get::<_, i64>(0))?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        if !ids.is_empty() {
            for id in ids {
                files::cleanup(id)?
            }
            write(&self.writer, |db| {
                db.execute(
                    "UPDATE download_task SET status='pending' WHERE status='running'",
                    [],
                )?;
                Ok(())
            })?;
        }
        Ok(())
    }

    pub(super) fn panel(&self, persistent: bool) -> Result<Value> {
        let filter = if persistent {
            "status='completed'".to_owned()
        } else {
            format!(
                "status IN {ACTIVE} OR (status='completed' AND run_epoch={})",
                self.epoch
            )
        };
        let mut stmt=self.db.prepare(&format!("SELECT id,work_id,page_index,status,attempts,last_error,lossy,target_rel_path,file_size,source,angle,
            CASE WHEN status='completed' THEN (SELECT present FROM local_file f
                WHERE f.artist_id=t.artist_id AND f.rel_path=t.target_rel_path AND f.owned) END
            FROM download_task t WHERE {filter} ORDER BY id"))?;
        let mut rows = stmt.query([])?;
        let (mut running, mut history, mut failed) = (vec![], vec![], 0usize);
        while let Some(row) = rows.next()? {
            let id: i64 = row.get(0)?;
            let status: String = row.get(3)?;
            let path: String = row.get(7)?;
            let (received, total) = self.jobs.get(&id).map(Job::bytes).unwrap_or_default();
            let mut view = json!({"id":id,"workId":row.get::<_,i64>(1)?,"pageIndex":row.get::<_,i64>(2)?,
                "status":status,"attempts":row.get::<_,i64>(4)?,"error":row.get::<_,Option<String>>(5)?,
                "lossy":row.get::<_,bool>(6)?,"fileRelPath":path,"receivedBytes":received,"totalBytes":total,
                "fileSize":row.get::<_,Option<i64>>(8)?,"source":row.get::<_,Option<String>>(9)?,"angle":row.get::<_,i32>(10)?});
            if status == "completed" {
                if persistent {
                    view["present"] = json!(files::present(&path)?)
                } else if let Some(present) = row.get::<_, Option<bool>>(11)? {
                    view["present"] = json!(present)
                }
                history.push(view)
            } else {
                failed += usize::from(status == "failed");
                running.push(view)
            }
        }
        if !persistent {
            let mut waiting=self.db.prepare("SELECT work_id,angle FROM download_deferred WHERE active=1 AND page_key='' ORDER BY rowid")?;
            for row in waiting.query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, i32>(1)?)))? {
                let (work, angle) = row?;
                running.push(json!({"id":-work,"workId":work,"pageIndex":0,"status":"pending","error":"waiting_for_source",
                    "attempts":0,"receivedBytes":0,"totalBytes":null,"fileRelPath":"","angle":angle}));
            }
        }
        Ok(
            json!({"badge":{"failed":failed,"completed":history.len(),"running":running.len()-failed},
            "running":running,"history":history}),
        )
    }

    pub(super) fn dispatch(&self) -> Result<(i64, Vec<Task>)> {
        let waiting = self.resume_waiting()?;
        let mut stmt=self.db.prepare("SELECT id,url,ext,target_rel_path,angle,content_key,original_size,expected_width,expected_height,coalesce(source,''),work_id,page_index
            FROM download_task WHERE status='pending' OR (status='failed' AND updated_at<=?)
            ORDER BY id LIMIT ?")?;
        let tasks = stmt
            .query_map(params![now(), 2 - self.jobs.len() as i64], |r| {
                Ok(Task {
                    page: (r.get(10)?, r.get(11)?),
                    id: r.get(0)?,
                    site: r.get(9)?,
                    url: r.get(1)?,
                    ext: r.get(2)?,
                    path: r.get(3)?,
                    angle: r.get(4)?,
                    key: r.get(5)?,
                    original_size: r.get(6)?,
                    dimensions: r.get::<_, Option<u32>>(7)?.zip(r.get(8)?),
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        for task in &tasks {
            let id = task.id;
            write(&self.writer, move |db| {
                if db.execute("UPDATE download_task SET status='running',attempts=attempts+1,updated_at=?,last_error=NULL
                    WHERE id=? AND status IN ('pending','failed')",params![now(),id])?!=1{return Err("claim lost".into())}
                Ok(())
            })?;
        }
        let next:i64=self.db.query_row("SELECT coalesce(min(updated_at),9223372036854775807) FROM download_task WHERE status='failed'",[],|r|r.get(0))?;
        Ok((
            if waiting {
                next.min(now() + 1000)
            } else {
                next
            },
            tasks,
        ))
    }

    // Single-page clicks without an address retain the user's intent. The
    // resolver still enforces priority when a URL appears at a lower source.
    fn resume_waiting(&self) -> Result<bool> {
        let mut query=self.db.prepare("SELECT d.work_id,d.angle,d.tier FROM download_deferred d
            WHERE d.page_key='' AND d.active=1 AND EXISTS(SELECT 1 FROM work_source s WHERE s.work_id=d.work_id
            AND s.status='available' AND s.origin_url IS NOT NULL) ORDER BY d.rowid")?;
        let rows = query
            .query_map([], |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, i32>(1)?,
                    r.get::<_, Option<u8>>(2)?,
                ))
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        for &(work, angle, tier) in &rows {
            let mut args = vec![format!("angle={angle}")];
            if let Some(tier) = tier {
                args.push(format!("tier={tier}"))
            }
            if let Ok(item) = self.add(work, &args) {
                if item["status"] == "completed" {
                    self.clear_waiting(work)?;
                }
            }
        }
        Ok(self.db.query_row(
            "SELECT EXISTS(SELECT 1 FROM download_deferred WHERE page_key='' AND active=1)",
            [],
            |r| r.get(0),
        )?)
    }

    pub(super) fn clear_waiting(&self, work: i64) -> Result<()> {
        write(&self.writer, move |db| {
            if db.execute(
                "DELETE FROM download_deferred WHERE work_id=? AND page_key='' AND active=1",
                [work],
            )? != 1
            {
                return Err("no waiting download".into());
            }
            Ok(())
        })
    }

    fn defer(&self, work: i64, angle: i32, tier: Option<u8>) -> Result<Value> {
        let existing:bool=self.db.query_row("SELECT EXISTS(SELECT 1 FROM download_deferred WHERE work_id=? AND page_key='' AND active=1 AND angle=? AND tier IS ?)",
            params![work,angle,tier],|r|r.get(0))?;
        if !existing {
            write(&self.writer, move |db| {
                db.execute("INSERT INTO download_deferred(work_id,angle,tier) VALUES(?,?,?)
                    ON CONFLICT(work_id,page_key) DO UPDATE SET active=1,angle=excluded.angle,tier=excluded.tier,revision=revision+1",
                    params![work,angle,tier])?;
                Ok(())
            })?;
        }
        Ok(json!({"id":-work,"status":"pending","error":"waiting_for_source","fileRelPath":""}))
    }

    pub(super) fn fail(&self, task: &Task, error: &str) -> Result<()> {
        let id = task.id;
        let why = error.to_owned();
        let delay = why
            .strip_prefix("http_429:")
            .and_then(|s| s.parse::<i64>().ok())
            .unwrap_or(0);
        let fallback =
            task.dimensions.is_some() && !why.starts_with("http_") && why != "download_connection";
        write(&self.writer, move |db| {
            if fallback {
                db.execute("UPDATE download_task SET url=original_url,ext=original_ext,target_rel_path=original_rel_path,
                    expected_width=NULL,expected_height=NULL,lossy=0,stream=1,status='pending',last_error=?,updated_at=?
                    WHERE id=? AND status='running'",params![why,now(),id])?;
            } else {
                db.execute(
                    "UPDATE download_task SET status='failed',last_error=?,
                    updated_at=?+1000*max(?,1<<min(attempts,6)) WHERE id=? AND status='running'",
                    params![why, now(), delay, id],
                )?;
            }
            Ok(())
        })
    }

    fn result(&self, id: i64) -> Result<Value> {
        Ok(self.db.query_row("SELECT status,target_rel_path FROM download_task WHERE id=?",[id],
            |r|Ok(json!({"id":id,"status":r.get::<_,String>(0)?,"fileRelPath":r.get::<_,String>(1)?})))?)
    }

    fn insert(
        &self,
        job: impl FnOnce(&Connection) -> Result<()> + Send + 'static,
    ) -> Result<Value> {
        let (send, recv) = mpsc::channel();
        write(&self.writer, move |db| {
            job(db)?;
            send.send(db.last_insert_rowid())?;
            Ok(())
        })?;
        self.result(recv.recv()?)
    }

    pub(super) fn redownload(&self, id: i64) -> Result<Value> {
        let path: String = self.db.query_row(
            "SELECT target_rel_path FROM download_task WHERE id=? AND status='completed'",
            [id],
            |r| r.get(0),
        )?;
        if self.reserved(&path)? {
            return Err("already queued".into());
        }
        let epoch = self.epoch;
        self.insert(move|db|{
            db.execute("INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,status,run_epoch,
                created_at,updated_at,version_id,content_key,angle,source,page_key,tier,stream)
                SELECT artist_id,work_id,page_index,url,ext,target_rel_path,'pending',?1,?2,?2,version_id,content_key,
                angle,source,page_key,tier,1 FROM download_task WHERE id=?3",params![epoch,now(),id])?;
            Ok(())
        })
    }

    pub(super) fn reserved(&self, path: &str) -> Result<bool> {
        Ok(self.db.query_row(
            &format!(
                "SELECT EXISTS(SELECT 1 FROM download_task WHERE
            (target_rel_path=?1 OR original_rel_path=?1) AND status IN {ACTIVE})"
            ),
            [path],
            |r| r.get(0),
        )?)
    }

    pub(super) fn add(&self, work: i64, args: &[String]) -> Result<Value> {
        let mut url = None;
        let (mut page, mut tier, mut angle) = (0, None, 0);
        let mut options = None;
        for arg in args {
            if let Some(v) = arg.strip_prefix("page=") {
                page = v.parse()?
            } else if let Some(v) = arg.strip_prefix("tier=") {
                tier = Some(v.parse::<u8>()?)
            } else if let Some(v) = arg.strip_prefix("angle=") {
                angle = v.parse::<i32>()?
            } else if let Some(v) = arg.strip_prefix("versions=") {
                options = Some(serde_json::from_str::<Value>(v)?)
            } else if url.replace(arg.clone()).is_some() {
                return Err("duplicate URL".into());
            }
        }
        if !matches!(angle, 0 | 90 | 180 | 270) || !matches!(tier, None | Some(2..=5)) {
            return Err("invalid angle or tier".into());
        }
        let p = Page::read(&self.db, work, page, None)?;
        if self.db.query_row("SELECT EXISTS(SELECT 1 FROM artist_folder WHERE artist_id<>? AND rel_path=? COLLATE NOCASE)",
            params![p.owner,p.folder],|r|r.get::<_,bool>(0))?{
            return Err("archive belongs to another artist".into())
        }
        let mut existing=self.db.prepare(&format!("SELECT id,status,target_rel_path FROM download_task WHERE artist_id=?1 AND
            ((work_id=?2 AND page_index=?3 AND (version_id IS ?4 OR (?4 IS NULL AND status!='completed'))) OR content_key=?5)
            AND (status IN {ACTIVE} OR status='completed') ORDER BY status='completed',id DESC"))?;
        let mut rows = existing.query(params![p.owner, work, page, p.version, p.key])?;
        while let Some(r) = rows.next()? {
            let id = r.get(0)?;
            let path: String = r.get(2)?;
            if r.get::<_, String>(1)? != "completed" {
                return self.result(id);
            }
            if files::present(&path)? {
                drop(rows);
                drop(existing);
                if let Some(t) = tier {
                    files::relocate(self, &p, &path, Some(t))?;
                }
                return self.result(id);
            }
        }
        if let Some(path) = self
            .db
            .query_row(
                "SELECT rel_path FROM local_file WHERE artist_id=? AND owned=1 AND
            (version_id=? OR content_key=?) ORDER BY present DESC LIMIT 1",
                params![p.owner, p.version, p.key],
                |r| r.get::<_, String>(0),
            )
            .optional()?
        {
            if files::present(&path)? {
                let path = if tier.is_some() {
                    files::relocate(self, &p, &path, tier)?
                } else {
                    path
                };
                return Ok(json!({"status":"completed","fileRelPath":path}));
            }
        }
        if page == 0 && url.is_none() && (!p.available || p.origin.is_none()) {
            return self.defer(work, angle, tier);
        }
        if !p.available {
            return Err("source temporarily unavailable".into());
        }
        let original = url.or_else(|| p.original_url()).ok_or(if page > 0 {
            "explicit page URL required"
        } else {
            "original URL unavailable"
        })?;
        let original_ext = Route::read(&self.db, &original, &p.site)?.ext;
        if page > 0 && p.origin.as_deref() == Some(&original) {
            return Err("explicit page URL required".into());
        }
        let original_path = files::free(self, &p.path(&original_ext, tier), None)?;
        let size = options
            .as_ref()
            .and_then(|v| v["size"].as_i64())
            .filter(|&n| n > 0);
        let smaller = options.as_ref().and_then(|v| smaller(v, &self.db, &p.site));
        let (url, ext, path, width, height) = if let Some((url, w, h, ext)) = smaller {
            let target = if ext == original_ext {
                original_path.clone()
            } else {
                files::free(self, &p.path(&ext, tier), None)?
            };
            (url.to_owned(), ext, target, Some(w), Some(h))
        } else {
            (
                original.clone(),
                original_ext.clone(),
                original_path.clone(),
                None,
                None,
            )
        };
        let epoch = self.epoch;
        self.insert(move|db|{
            if page==0 {db.execute("DELETE FROM download_deferred WHERE work_id=? AND page_key=''",[work])?;}
            let page_key=(p.site=="P").then(||format!("p{page}"));
            db.execute("INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,status,run_epoch,
                created_at,updated_at,version_id,content_key,angle,source,page_key,tier,stream,lossy,
                original_url,original_ext,original_rel_path,original_size,expected_width,expected_height)
                VALUES(?,?,?,?,?,?,'pending',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                params![p.owner,work,page,url,ext,path,epoch,now(),now(),p.version,p.key,angle,p.site,page_key,tier,
                    width.is_none(),width.is_some(),original,original_ext,original_path,size,width,height])?;
            Ok(())
        })
    }
}

fn smaller<'a>(v: &'a Value, db: &Connection, site: &str) -> Option<(&'a str, i64, i64, String)> {
    let size = v["size"].as_i64()?;
    let (w, h) = (v["width"].as_i64()?, v["height"].as_i64()?);
    if size <= 33554432
        || u32::try_from(w).unwrap_or_default() == 0
        || u32::try_from(h).unwrap_or_default() == 0
    {
        return None;
    }
    let choice = v["alternatives"]
        .as_array()?
        .iter()
        .filter(|c| {
            c["type"] == "static"
                && c["width"] == w
                && c["height"] == h
                && c["size"].as_i64().is_some_and(|n| n > 0 && n < size)
        })
        .filter_map(|c| {
            let url = c["url"].as_str()?;
            let route = Route::read(db, url, site).ok()?;
            Some((url, c["size"].as_i64()?, route.ext))
        })
        .min_by_key(|c| c.1)?;
    Some((choice.0, w, h, choice.2))
}
