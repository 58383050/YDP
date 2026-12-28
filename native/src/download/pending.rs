//! Review a staged image. Never let a later file replace the image the user saw.
use super::*;
use crate::media;
use sha2::{Digest, Sha256};
use std::fs;

const VISIBLE:&str="FROM restore_pending p WHERE p.status='pending'
    AND NOT EXISTS (SELECT 1 FROM restore_batch_member mine
        JOIN restore_batch_member sibling USING(batch_id)
        WHERE ((mine.work_id=p.work_id AND mine.page_key=p.page_key) OR mine.task_id=p.task_id)
        AND (EXISTS(SELECT 1 FROM download_task t WHERE
          (t.id=sibling.task_id OR (t.work_id=sibling.work_id AND coalesce(t.page_key,'')=sibling.page_key))
          AND t.status IN ('pending','running','failed'))
        OR EXISTS(SELECT 1 FROM download_deferred d WHERE d.work_id=sibling.work_id
            AND d.page_key=sibling.page_key AND d.active=1)))";

pub(crate) fn list(db: &Connection) -> Result<Vec<Value>> {
    let mut q = db.prepare(&format!(
        "SELECT id,work_id,artist_id,page_key,reason {VISIBLE} ORDER BY id"
    ))?;
    Ok(q.query_map([], |row| {
        Ok(json!({"id":row.get::<_,i64>(0)?,
        "workId":row.get::<_,i64>(1)?,"artistId":row.get::<_,i64>(2)?,
        "page":row.get::<_,String>(3)?,"reason":row.get::<_,String>(4)?}))
    })?
    .collect::<rusqlite::Result<_>>()?)
}

fn read(db: &Connection, id: i64) -> Result<Value> {
    let raw: String = db.query_row(
        &format!(
            "SELECT json_object('id',id,'artist',artist_id,
        'work',work_id,'task',task_id,'path',target_rel_path,'temp',temp_path,'angle',angle,
        'page',page_key,'version',version_id,'reason',reason) {VISIBLE} AND p.id=?"
        ),
        [id],
        |row| row.get(0),
    )?;
    Ok(serde_json::from_str(&raw)?)
}

pub(crate) fn review(
    writer: &Writer,
    db: &Connection,
    id: i64,
    confirm: Option<&str>,
) -> Result<Value> {
    let row = read(db, id)?;
    let name = row["temp"].as_str().ok_or("missing candidate")?;
    if name.contains('/') || !name.ends_with(".bin") {
        return Err("invalid staged filename".into());
    }
    let input = files::checked("restore-pending", name, false)?;
    let rel = row["path"]
        .as_str()
        .ok_or("missing original target")?
        .to_owned();
    let ext = rel.rsplit_once('.').ok_or("missing format")?.1;
    if input.metadata()?.len() > 128 << 20 {
        return Err("candidate too large".into());
    }
    let bytes = fs::read(&input)?;
    let decoded = media::decode(&bytes, 8192, Some(media::kind(ext)?))?;
    let token = Sha256::new()
        .chain_update(row.to_string())
        .chain_update(&bytes)
        .finalize()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>();
    let Some(expected) = confirm else {
        let thumb = decoded.thumbnail(240, 180).into_rgba8();
        return Ok(
            json!({"candidate":id,"token":token,"width":thumb.width(),"height":thumb.height(),
            "pixels":thumb.as_raw(),"reason":row["reason"]}),
        );
    };
    if expected != token {
        return Err("待审核图片已变更".into());
    }
    let artist = row["artist"].as_i64().unwrap();
    let work = row["work"].as_i64().unwrap();
    let folder = rel.split_once('/').ok_or("missing artist folder")?.0;
    db.query_row(
        "SELECT 1 FROM artist_folder WHERE artist_id=? AND rel_path=?",
        params![artist, folder],
        |_| Ok(()),
    )?;
    let target = files::checked("originals", &rel, true)?;
    let side = files::checked("originals", &format!("{rel}.rot"), false)?;
    if side.try_exists()? {
        return Err("rotation conflict".into());
    }
    let mut files = files::Changes::default();
    files.create(&target, &bytes)?;
    let angle = row["angle"].as_i64().unwrap();
    if angle != 0 {
        files.create(&side, angle.to_string().as_bytes())?;
    }
    let size = bytes.len() as i64;
    write(writer, move |db| {
        if read(db, id)? != row {
            return Err("待审核图片已变更".into());
        }
        db.query_row(
            "SELECT 1 FROM artist_folder WHERE artist_id=? AND rel_path=?
            AND EXISTS(SELECT 1 FROM crawl_work WHERE work_id=? AND artist_id=?)",
            params![artist, rel.split_once('/').unwrap().0, work, artist],
            |_| Ok(()),
        )?;
        let version = row["version"].as_i64();
        db.query_row("INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
            VALUES(?,?,1,1,?) ON CONFLICT(artist_id,rel_path) DO UPDATE SET
            present=1,version_id=excluded.version_id,content_key=NULL,scan_stamp=NULL
            WHERE local_file.owned AND NOT local_file.present AND local_file.version_id IS excluded.version_id
            RETURNING id",params![artist,rel,version],|_|Ok(()))?;
        if let Some(task) = row["task"].as_i64() {
            if db.execute(
                "UPDATE download_task SET status='completed',file_size=?1,completed_at=?2,
                updated_at=?2,last_error=NULL,target_rel_path=?3,content_key=NULL WHERE id=?4
                AND artist_id=?5 AND work_id=?6 AND status='aborted' AND coalesce(page_key,'')=?7",
                params![size, now(), rel, task, artist, work, row["page"].as_str()],
            )? != 1
            {
                return Err("download changed".into());
            }
        }
        db.execute(
            "UPDATE restore_pending SET status='confirmed',resolved_at=? WHERE id=?",
            [now(), id],
        )?;
        Ok(())
    })?;
    files.commit();
    Ok(json!({"confirmed":id,"fileSize":size}))
}
