//! Filesystem work stays on the service thread, outside Writer transactions.
//! Publish by linking a complete file under a free name. Undo links and restore
//! staged originals if the SQLite receipt fails.
use super::{
    naming::Page,
    transfer::{Image, Task},
    *,
};
use rusqlite::OptionalExtension;
use std::{
    fs::{self, File},
    io::ErrorKind,
    os::windows::fs::MetadataExt,
    path::{Path, PathBuf},
};

pub(super) const ROOT: &str = "originals";

pub(super) fn checked(root: &str, rel: &str, create: bool) -> Result<PathBuf> {
    let mut full = PathBuf::new();
    let mut parts = std::iter::once(root).chain(rel.split('/')).peekable();
    while let Some(name) = parts.next() {
        if name.is_empty() || name != naming::local(name) {
            return Err("invalid archive path".into());
        }
        full.push(name);
        let dir = parts.peek().is_some();
        match fs::symlink_metadata(&full) {
            Ok(m) if m.file_attributes() & 0x400 != 0 || m.is_dir() != dir => {
                return Err("unsafe archive entry".into());
            }
            Ok(_) => (),
            Err(e) if e.kind() == ErrorKind::NotFound => {
                if dir && create {
                    fs::create_dir(&full)?
                }
            }
            Err(e) => return Err(e.into()),
        }
    }
    Ok(full)
}
pub(super) fn prepare() -> Result<()> {
    checked(ROOT, ".partial/check", true)?;
    Ok(())
}
pub(super) fn part(id: i64) -> PathBuf {
    Path::new(ROOT).join(".partial").join(format!("{id}.part"))
}
pub(super) fn cleanup(id: i64) -> Result<()> {
    match fs::remove_file(part(id)) {
        Err(e) if e.kind() != ErrorKind::NotFound => Err(e.into()),
        _ => Ok(()),
    }
}
pub(super) fn present(rel: &str) -> Result<bool> {
    let path = checked(ROOT, rel, false)?;
    Ok(path.try_exists()? && path.metadata()?.len() > 0)
}

pub(super) fn free(m: &Manager, path: &str, own: Option<&str>) -> Result<String> {
    let (stem, ext) = path.rsplit_once('.').ok_or("missing extension")?;
    let mark = if stem.rsplit('/').next().unwrap().starts_with("yande.re ") {
        "--dup-"
    } else {
        "-"
    };
    for i in 0u32.. {
        let candidate = if i == 0 {
            path.to_string()
        } else {
            format!("{stem}{mark}{i}.{ext}")
        };
        if Some(candidate.as_str()) == own {
            return Ok(candidate);
        }
        if !checked(ROOT, &candidate, false)?.try_exists()?
            && !checked(ROOT, &format!("{candidate}.rot"), false)?.try_exists()?
            && !m.reserved(&candidate)?
        {
            return Ok(candidate);
        }
    }
    Err("no free name".into())
}

// @state-holder Undo log for a single image, rotation and matching package.
#[derive(Default)]
pub(super) struct Changes {
    added: Vec<PathBuf>,
    saved: Vec<(PathBuf, PathBuf)>,
}

impl Changes {
    fn stage(&mut self, source: &Path) -> Result<()> {
        let backup = source.with_added_extension(format!("{}.bak", std::process::id()));
        fs::hard_link(source, &backup)?;
        if let Err(e) = fs::remove_file(source) {
            fs::remove_file(backup)?;
            return Err(e.into());
        }
        self.saved.push((source.to_owned(), backup));
        Ok(())
    }

    fn link(&mut self, from: &Path, to: PathBuf) -> Result<()> {
        fs::hard_link(from, &to)?;
        self.added.push(to);
        Ok(())
    }

    fn move_if_present(&mut self, root: &str, from: &str, to: &str) -> Result<()> {
        let src = checked(root, from, false)?;
        if src.try_exists()? {
            self.link(&src, checked(root, to, true)?)?;
            self.stage(&src)?;
        }
        Ok(())
    }

    pub(super) fn create(&mut self,path:&Path,bytes:&[u8])->Result<()> {
        use std::io::Write;
        let mut file=File::create_new(path)?;
        self.added.push(path.to_owned());
        file.write_all(bytes)?;
        file.sync_all()?;
        Ok(())
    }

    pub(super) fn commit(mut self) {
        self.added.clear();
        for (_, backup) in self.saved.drain(..) {
            if let Err(e) = fs::remove_file(backup) {
                eprintln!("download staging cleanup: {e}")
            }
        }
    }
}
impl Drop for Changes {
    fn drop(&mut self) {
        for path in self.added.iter().rev() {
            let _ = fs::remove_file(path);
        }
        for (original, backup) in self.saved.iter().rev() {
            if fs::hard_link(backup, original).is_ok() {
                let _ = fs::remove_file(backup);
            }
        }
    }
}

pub(super) fn publish(m: &Manager, task: &Task, image: Image) -> Result<()> {
    if let Some(size) = task.dimensions {
        if image.dimensions != size || task.original_size.is_none_or(|s| image.size >= s as u64) {
            return Err("invalid smaller version".into());
        }
    } else if task
        .key
        .as_ref()
        .is_some_and(|k| !image.key.eq_ignore_ascii_case(k))
    {
        return Err("version content mismatch".into());
    }
    let id = task.id;
    let path = task.path.clone();
    let target = checked(ROOT, &path, true)?;
    let side = checked(ROOT, &format!("{path}.rot"), false)?;
    let mut changes = Changes::default();
    if target.try_exists()? || side.try_exists()? {
        let known:bool=m.db.query_row("SELECT EXISTS(SELECT 1 FROM local_file f JOIN download_task t
            ON t.artist_id=f.artist_id AND t.target_rel_path=f.rel_path AND t.content_key=f.content_key
            WHERE t.id=? AND f.owned=1 AND f.present=1)",[id],|r|r.get(0))?;
        if !known {
            return Err("archive conflict".into());
        }
        if target.try_exists()? {
            changes.stage(&target)?
        }
        if side.try_exists()? {
            changes.stage(&side)?
        }
    }
    changes.link(&part(id), target)?;
    if task.angle != 0 {
        let mut f = File::create_new(&side)?;
        changes.added.push(side);
        write!(f, "{}", task.angle)?;
        f.sync_all()?;
    }
    let epoch = m.epoch;
    write(&m.writer, move |db| {
        if db.execute("UPDATE download_task SET status='completed',file_size=?1,completed_at=?2,updated_at=?2,run_epoch=?3,
            content_key=?4,last_error=NULL WHERE id=?5 AND status='running'",params![i64::try_from(image.size)?,now(),epoch,image.key,id])?!=1{
            return Err("download no longer active".into())
        }
        db.execute("INSERT INTO local_file(artist_id,rel_path,present,owned,version_id,content_key)
            SELECT artist_id,target_rel_path,1,1,version_id,content_key FROM download_task WHERE id=?
            ON CONFLICT(artist_id,rel_path) DO UPDATE SET present=1,owned=1,version_id=excluded.version_id,
            content_key=excluded.content_key,scan_stamp=NULL",[id])?;
        db.execute("INSERT INTO artist_folder(artist_id,rel_path)
            SELECT artist_id,substr(target_rel_path,1,instr(target_rel_path,'/')-1) FROM download_task WHERE id=?
            ON CONFLICT(artist_id) DO NOTHING",[id])?;
        db.execute(
            "UPDATE work_version SET content_key=? WHERE content_key IS NULL AND
            id=(SELECT version_id FROM download_task WHERE id=? AND lossy=0)",
            params![image.key, id],
        )?;
        Ok(())
    })?;
    changes.commit();
    Ok(())
}

pub(super) fn relocate(m: &Manager, page: &Page, old: &str, tier: Option<u8>) -> Result<String> {
    if m.reserved(old)? {
        return Err("file busy".into());
    }
    let (old_stem, ext) = old.rsplit_once('.').ok_or("missing extension")?;
    let path = free(m, &page.path(ext, tier), Some(old))?;
    if old == path {
        return Ok(path);
    }
    let mut changes = Changes::default();
    let from = checked(ROOT, old, false)?;
    changes.link(&from, checked(ROOT, &path, true)?)?;
    changes.stage(&from)?;
    changes.move_if_present(ROOT, &format!("{old}.rot"), &format!("{path}.rot"))?;
    let stem = path.rsplit_once('.').unwrap().0;
    for ext in ["mpkg", "bin"] {
        changes.move_if_present(
            "packages",
            &format!("{old_stem}.{ext}"),
            &format!("{stem}.{ext}"),
        )?;
    }
    let src = old.to_owned();
    let target = path.clone();
    let owner = page.owner;
    let folder = page.folder.clone();
    write(&m.writer, move |db| {
        if db.execute(
            "UPDATE local_file SET rel_path=?,present=1 WHERE artist_id=? AND rel_path=?",
            params![target, owner, src],
        )? != 1
        {
            return Err("local file changed".into());
        }
        db.execute(
            "UPDATE download_task SET target_rel_path=?1,tier=?2,
            original_rel_path=CASE WHEN original_rel_path=?4 THEN ?1 ELSE original_rel_path END
            WHERE artist_id=?3 AND target_rel_path=?4 AND status='completed'",
            params![target, tier, owner, src],
        )?;
        db.execute(
            "UPDATE artist_folder SET rel_path=? WHERE artist_id=?",
            params![folder, owner],
        )?;
        Ok(())
    })?;
    changes.commit();
    Ok(path)
}

pub(super) fn sync(m: &Manager) -> Result<Value> {
    let mut stmt = m.db.prepare(
        "SELECT max(id),target_rel_path FROM download_task WHERE status='completed'
        GROUP BY artist_id,target_rel_path",
    )?;
    let rows = stmt
        .query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?)))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let (mut missing, mut renamed) = (0, 0);
    for (id, path) in rows {
        let details=m.db.query_row("SELECT t.work_id,t.page_index,t.source,f.present,f.id FROM download_task t
            JOIN local_file f ON t.artist_id=f.artist_id AND t.target_rel_path=f.rel_path WHERE t.id=?",
            [id],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,u32>(1)?,r.get::<_,Option<String>>(2)?,r.get::<_,bool>(3)?,r.get::<_,i64>(4)?))).optional()?;
        let Some((work, index, site, was, file_id)) = details else {
            continue;
        };
        let exists = present(&path)?;
        if was != exists {
            write(&m.writer, move |db| {
                db.execute(
                    "UPDATE local_file SET present=? WHERE id=?",
                    params![exists, file_id],
                )?;
                Ok(())
            })?;
        }
        if !exists {
            missing += 1;
            continue;
        }
        if m.reserved(&path)? {
            continue;
        }
        let page = Page::read(&m.db, work, index, site.as_deref())?;
        let parts = path.split('/').collect::<Vec<_>>();
        let tier = match &parts[..] {
            [_, _] => None,
            [_, t @ ("2" | "3" | "4" | "5"), _] => Some(t.parse()?),
            _ => continue,
        };
        if relocate(m, &page, &path, tier)? != path {
            renamed += 1
        }
    }
    Ok(json!({"missing":missing,"renamed":renamed}))
}

/// Resolve only a completed local download. A URL or an arbitrary relative
/// path supplied by the view is never a valid source for the detail viewer.
pub fn original(
    db: &Connection,
    work: u32,
    index: u32,
) -> Result<Option<image::DynamicImage>> {
    let Some(absolute)=original_path(db,work,index)? else {return Ok(None)};
    Ok(Some(crate::media::load(&absolute,8192)?))
}

pub fn original_path(db:&Connection,work:u32,index:u32)->Result<Option<PathBuf>>{
    let path: Option<String> = db
        .query_row(
            "SELECT path FROM (
        SELECT t.target_rel_path AS path,0 AS priority,t.id AS seq FROM download_task t
        JOIN local_file f ON t.artist_id=f.artist_id AND f.rel_path=t.target_rel_path
        WHERE t.work_id=?1 AND t.page_index=?2 AND t.status='completed'
        AND f.present AND f.owned AND f.content_key=t.content_key
        UNION ALL
        SELECT f.rel_path,1,v.id FROM work_version v JOIN local_file f ON f.version_id=v.id
        WHERE v.work_id=?1 AND coalesce(v.page_key,'p0')='p'||?2 AND f.present AND f.owned
        AND EXISTS (SELECT 1 FROM crawl_work w WHERE w.work_id=v.work_id AND w.artist_id=f.artist_id
            AND w.release_state IN ('released','partial_released'))
        ) ORDER BY priority,seq DESC LIMIT 1",
            [work, index],
            |r| r.get(0),
        )
        .optional()?;
    let Some(path) = path else { return Ok(None) };
    let absolute = checked(ROOT, &path, false)?;
    if !absolute.is_file() {return Err("本地原图已不存在".into());}
    Ok(Some(std::env::current_dir()?.join(absolute)))
}
