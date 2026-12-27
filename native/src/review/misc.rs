use super::{Connection, Result, Value, Writer, commit, files, json, now, rows};
use rusqlite::{OptionalExtension, params};
use std::{collections::BTreeMap, path::Path};

pub(super) fn folder(db: &Connection) -> Result<Value> {
    let root: Option<String> = db
        .query_row(
            "SELECT value FROM ui_pref WHERE key='misc_search_root'",
            [],
            |r| r.get(0),
        )
        .optional()?;
    let source = if root.is_some() { "custom" } else { "default" };
    Ok(json!({"source":source,"root":root.as_deref().unwrap_or(r"D:\1uid备份\新建文件夹")}))
}

pub(super) fn set_folder(writer: &Writer, path: &str) -> Result<Value> {
    let dir = if path == "-" {
        None
    } else {
        Some(files::directory(path)?)
    };
    commit(writer, move |db| {
        if let Some(dir) = dir {
            db.execute(
                "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('misc_search_root',?)",
                [dir.to_str().ok_or("invalid path")?],
            )?;
        } else {
            db.execute("DELETE FROM ui_pref WHERE key='misc_search_root'", [])?;
        }
        folder(db)
    })
}

pub(super) fn list(db: &Connection) -> Result<Value> {
    let items = rows(
        db,
        "SELECT json_object('id',b.id,'root',root_path,'count',count(*))
        FROM misc_search_batch b JOIN misc_search_image i ON b.id=i.batch_id
        WHERE i.status<>'verified' GROUP BY b.id ORDER BY b.id DESC",
        [],
    )?;
    Ok(json!({"items":items}))
}

pub(super) fn root(db: &Connection, id: i64) -> Result<String> {
    Ok(db.query_row(
        "SELECT root_path FROM misc_search_batch WHERE id=?",
        [id],
        |r| r.get(0),
    )?)
}

pub(super) fn records(db: &Connection, id: i64) -> Result<Vec<Value>> {
    rows(
        db,
        "SELECT json_object('id',id,'rel',rel_path,'sha256',content_sha256,
        'status',status,'reason',failure_reason,'artistId',verified_artist_id,
        'artistName',verified_artist_name,'originalUrl',original_url,'source',verified_source_id,
        'evidence',json(coalesce(evidence,'{}')))
        FROM misc_search_image WHERE batch_id=? ORDER BY status<>'pending',ordinal,id",
        [id],
    )
}

fn checked(root: &Path, item: &Value) -> bool {
    let Some(rel) = item["rel"].as_str() else {
        return false;
    };
    files::bytes(root, rel.as_ref()).is_ok_and(|v| item["sha256"] == files::digest(&v))
}

pub(super) fn batch(db: &Connection, id: i64) -> Result<Value> {
    let root = root(db, id)?;
    let mut items = records(db, id)?;
    let mut groups = BTreeMap::<String, Value>::new();
    let dir = files::directory(&root).ok();
    for item in &mut items {
        let rel = item["rel"].as_str().unwrap();
        let path = Path::new(&root).join(rel);
        if !dir.as_ref().is_some_and(|dir| checked(dir, item)) {
            *item = json!({"id":item["id"],"rel":rel,"path":Value::Null,"status":"failed",
                "reason":"changed_or_missing","evidence":{}});
            continue;
        }
        item["path"] = json!(path);
        if item["status"] == "verified" {
            let uid = item["artistId"].as_str().unwrap();
            let group = groups.entry(uid.to_owned()).or_insert_with(|| {
                json!({
                "artistId":uid,"artistName":item["artistName"],"imageIds":[]})
            });
            let ids = group["imageIds"].as_array_mut().unwrap();
            ids.push(item["id"].clone());
            group["count"] = json!(ids.len());
        }
    }
    Ok(json!({"id":id,"root":root,"groups":groups.into_values().collect::<Vec<_>>(),"items":items}))
}

pub(super) fn scan(writer: &Writer, db: &Connection, path: &str) -> Result<Value> {
    let dir = files::directory(path)?;
    let paths = files::enumerate(&dir)?;
    if paths.is_empty() {
        return Err("没有可检索的杂图".into());
    }
    let images: Vec<_> = paths
        .into_iter()
        .map(|rel| files::inspect(&dir, rel))
        .collect();
    let clusters = files::clusters(&images);
    let id = commit(writer, move |db| {
        let path = dir.to_str().ok_or("invalid directory")?;
        if let Some(id) = db
            .query_row(
                "SELECT id FROM misc_search_batch
            WHERE root_path=? COLLATE NOCASE AND status='open' ORDER BY id DESC LIMIT 1",
                [path],
                |r| r.get::<_, i64>(0),
            )
            .optional()?
        {
            return Ok(id);
        }
        db.execute(
            "INSERT INTO misc_search_batch(root_path,created_at) VALUES(?,?)",
            params![path, now()],
        )?;
        Ok(db.last_insert_rowid())
    })?;
    for (chunk, leaders) in images.chunks(32).zip(clusters.chunks(32)).enumerate() {
        let list: Vec<_> = leaders
            .0
            .iter()
            .zip(leaders.1)
            .enumerate()
            .map(|(i, (image, cluster))| {
                (
                    chunk * 32 + i,
                    image.rel.clone(),
                    image.hash.clone(),
                    cluster.to_string(),
                    image.print.is_some(),
                )
            })
            .collect();
        commit(writer, move |db| {
            let mut q=db.prepare_cached("INSERT INTO misc_search_image(batch_id,ordinal,rel_path,
                content_sha256,status,failure_reason,evidence,updated_at) VALUES(?,?,?,?,?,?,?,?)
                ON CONFLICT(batch_id,rel_path) DO UPDATE SET ordinal=excluded.ordinal,
                content_sha256=excluded.content_sha256,status=excluded.status,evidence=excluded.evidence,
                verified_artist_id=NULL,verified_artist_name=NULL,verified_source_id=NULL,original_url=NULL,
                failure_reason=excluded.failure_reason,updated_at=excluded.updated_at
                WHERE content_sha256<>excluded.content_sha256 OR
                (status IN ('pending','failed','no_match') AND
                (json_extract(evidence,'$.representative') IS NOT json_extract(excluded.evidence,'$.representative')
                 OR json_extract(evidence,'$.representativeHash') IS NOT json_extract(excluded.evidence,'$.representativeHash')))")?;
            for (ordinal, rel, hash, cluster, ok) in list {
                let (status, reason) = if ok {
                    ("pending", None)
                } else {
                    ("failed", Some("invalid_image"))
                };
                q.execute(params![
                    id,
                    ordinal as i64,
                    rel,
                    hash,
                    status,
                    reason,
                    cluster,
                    now()
                ])?;
            }
            Ok(())
        })?;
    }
    batch(db, id)
}

pub(super) fn close(writer: &Writer, id: i64) -> Result<Value> {
    commit(writer, move |db| {
        root(db, id)?;
        let removed = db.execute(
            "DELETE FROM misc_search_image WHERE batch_id=? AND status='verified'",
            [id],
        )?;
        let left: i64 = db.query_row(
            "SELECT count(*) FROM misc_search_image WHERE batch_id=?",
            [id],
            |r| r.get(0),
        )?;
        if left == 0 {
            db.execute("DELETE FROM misc_search_batch WHERE id=?", [id])?;
        }
        Ok(json!({"id":id,"removed":removed,"remaining":left}))
    })
}

pub(super) fn resolve(writer: &Writer, id: i64, image: i64) -> Result<Value> {
    commit(writer, move |db| {
        if db.execute("DELETE FROM misc_search_image WHERE batch_id=? AND id=? AND status IN ('no_match','conflict','failed')",
            [id,image])?!=1{return Err("no undecided image".into())}
        db.execute(
            "DELETE FROM misc_search_batch WHERE id=?1 AND NOT EXISTS(
            SELECT 1 FROM misc_search_image WHERE batch_id=?1)",
            [id],
        )?;
        Ok(json!({"id":image,"resolved":true}))
    })
}

pub(super) fn artist(db: &Connection, id: i64, image: i64) -> Result<Value> {
    let dir = files::directory(&root(db, id)?)?;
    let row = records(db, id)?
        .into_iter()
        .find(|v| v["id"] == image && v["status"] == "verified")
        .ok_or("no verified identity")?;
    if !checked(&dir, &row) {
        return Err("image changed".into());
    }
    let uid = row["artistId"]
        .as_str()
        .and_then(|s| s.strip_prefix("P:"))
        .ok_or("identity requires review")?;
    let uid = super::protocol::numeric(uid).ok_or("invalid identity")?;
    let existing = rows(
        db,
        "SELECT json(artist_id) FROM account WHERE upper(platform)='P' AND account_uid=?
        AND status='active'",
        [uid],
    )?;
    Ok(
        json!({"platform":"P","accountUid":uid,"home":format!("https://www.pixiv.net/users/{uid}"),
        "action":if existing.len()==1{"view"}else{"verify"},
        "artistId":if existing.len()==1{existing.first()}else{None}}),
    )
}
