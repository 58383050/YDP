use super::{merge::Maps, package::hex, relations};
use crate::{Result, identities::registered};
use rusqlite::{Connection, OptionalExtension, params, params_from_iter, types::Value};
use serde_json::Value as Json;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;

pub(super) type Fields = BTreeMap<String, Value>;
pub(super) fn int(v: &Value) -> Result<i64> {
    if let Value::Integer(n) = v {
        Ok(*n)
    } else {
        Err("invalid integer reference".into())
    }
}
pub(super) fn text(v: &Value) -> Result<&str> {
    if let Value::Text(s) = v {
        Ok(s)
    } else {
        Err("invalid text".into())
    }
}

pub(super) fn relative(path: &str) -> Result<String> {
    let s = path.replace('\\', "/");
    for part in s.split('/') {
        let base = part
            .split('.')
            .next()
            .unwrap()
            .trim_end()
            .to_ascii_uppercase();
        if part.is_empty()
            || part.ends_with([' ', '.'])
            || part.contains([':', '*', '?', '"', '<', '>', '|'])
            || part.chars().any(char::is_control)
            || matches!(base.as_str(), "CON" | "PRN" | "AUX" | "NUL")
            || (base.len() == 4
                && (base.starts_with("LPT") || base.starts_with("COM"))
                && base.as_bytes()[3].is_ascii_digit())
        {
            return Err("invalid library relative path".into());
        }
    }
    Ok(s)
}

fn review(value: &mut Json, field: &str, m: &Maps) -> Result<()> {
    match value {
        Json::Array(a) => {
            for v in a {
                review(v, field, m)?;
            }
        }
        Json::Object(o) => {
            for (k, v) in o {
                review(v, k, m)?;
            }
        }
        Json::Number(n) if n.is_i64() => {
            let target = match field {
                "artistId" | "mainArtistId" | "wrongArtistId" | "participants" => "artist",
                "societyId" | "archiveSocietyId" => "society",
                "workId" | "peerWorkId" => "work",
                "undoOf" => "review_decision",
                _ => return Ok(()),
            };
            *value = Json::from(m.id(target, n.as_i64().unwrap())?);
        }
        _ => (),
    }
    Ok(())
}

fn reference(t: &str, key: &str) -> Option<&'static str> {
    Some(match key {
        "artist_id" | "main_artist_id" => "artist",
        "society_id" | "archive_society_id" => "society",
        "work_id" | "peer_work_id" | "anchor_work_id" | "boundary_work_id" => "work",
        "round_id" if t.starts_with("similarity_") => "similarity_round",
        "related_round_id" | "round_id" => "crawl_round",
        "computation_id" => "dpy_computation",
        "item_id" => "review_item",
        "supersedes" => "review_decision",
        "cluster_id" => "similarity_cluster",
        "version_id" => "work_version",
        _ => return None,
    })
}

// Most cross-domain links in 065 are intentionally not SQLite foreign keys.
pub(super) fn catalog(db: &Connection) -> Result<()> {
    for &(t, _) in super::schema::TABLES {
        for key in super::schema::columns(db, t)? {
            if let Some(parent) = reference(t, &key) {
                let sql = format!(
                    "SELECT rowid FROM {t} s WHERE s.{key} IS NOT NULL AND NOT EXISTS
                    (SELECT 1 FROM {parent} p WHERE p.id=s.{key}) LIMIT 1"
                );
                if let Some(id) = db.query_row(&sql, [], |r| r.get::<_, i64>(0)).optional()? {
                    return Err(format!("{t} row {id}: unresolved {key}").into());
                }
            }
            if matches!(key.as_str(), "platform" | "source" | "meta_source" | "site")
                && t != "artist_name"
            {
                let mut q = db.prepare(&format!(
                    "SELECT DISTINCT {key} FROM {t} WHERE {key} IS NOT NULL"
                ))?;
                for site in q.query_map([], |r| r.get::<_, String>(0))? {
                    registered(&site?)?;
                }
            }
        }
    }
    if db
        .prepare(
            "SELECT 1 FROM artist a,json_each(a.source_names) m WHERE NOT EXISTS
        (SELECT 1 FROM artist_name n WHERE n.artist_id=a.id AND n.id=m.value)",
        )?
        .exists([])?
    {
        return Err("unresolved artist name".into());
    }
    let mut paths=db.prepare("SELECT rel_path FROM artist_folder WHERE rel_path<>'' UNION ALL SELECT rel_path FROM local_file")?;
    for path in paths.query_map([], |r| r.get::<_, String>(0))? {
        relative(&path?)?;
    }
    Ok(())
}

pub(super) fn transform(db: &Connection, t: &str, row: &mut Fields, m: &mut Maps) -> Result<()> {
    for (key, value) in row.iter_mut() {
        if *value == Value::Null {
            continue;
        }
        if let Some(target) = reference(t, key) {
            *value = Value::Integer(m.id(target, int(value)?)?);
            continue;
        }
        match key.as_str() {
            "rel_path" => {
                if t != "artist_folder" || !text(value)?.is_empty() {
                    *value = Value::Text(relative(text(value)?)?);
                }
                continue;
            }
            "evidence" | "payload" | "before" | "proposal"
                if matches!(t, "review_item" | "review_decision" | "ai_proposal") =>
            {
                let mut json: Json = serde_json::from_str(text(value)?)?;
                review(&mut json, "", m)?;
                *value = Value::Text(json.to_string());
                continue;
            }
            "batch_id" if t == "crawl_participation" => {
                *value = Value::Text(m.batches.get(text(value)?).ok_or("missing batch")?.clone());
                continue;
            }
            _ => continue,
        };
    }
    if t == "crawl_round" {
        let batch = text(&row["batch_id"])?;
        let conflict=db.prepare_cached("SELECT 1 FROM crawl_round WHERE batch_id=? AND NOT(kind=? AND status=? AND started_at=? AND ended_at IS ?)")?
            .exists(params![batch,row["kind"],row["status"],row["started_at"],row["ended_at"]])?;
        let dest = if conflict {
            let raw: String = db.query_row(
                "SELECT json_array(?,?,?,?,?)",
                params![
                    batch,
                    row["kind"],
                    row["status"],
                    row["started_at"],
                    row["ended_at"]
                ],
                |r| r.get(0),
            )?;
            format!("import-{}", hex(&Sha256::digest(raw.as_bytes())))
        } else {
            batch.to_owned()
        };
        m.batches.insert(batch.to_owned(), dest.clone());
        row.insert("batch_id".into(), dest.into());
    }
    if matches!(t, "similarity_pair" | "work_dedup_pair") {
        let (a, b) = pair(row)?;
        if relations::order(&a, &b)? {
            for (left, right) in [("work_id", "peer_work_id"), ("page_key", "peer_page_key")] {
                let x = row.remove(left).unwrap();
                let y = row.insert(right.into(), x).unwrap();
                row.insert(left.into(), y);
            }
        }
    }
    if t == "local_file" {
        row.insert("present".into(), 0.into());
        row.insert("scan_stamp".into(), Value::Null);
    }
    Ok(())
}

type Page = (i64, Option<String>);
pub(super) fn pair(row: &Fields) -> Result<(Page, Page)> {
    let page = |id: &str, key: &str| -> Result<Page> {
        Ok((
            int(&row[id])?,
            match &row[key] {
                Value::Null => None,
                v => Some(text(v)?.to_string()),
            },
        ))
    };
    Ok((
        page("work_id", "page_key")?,
        page("peer_work_id", "peer_page_key")?,
    ))
}

pub(super) fn lookup(db: &Connection, t: &str, key: &str, row: &Fields) -> Result<Option<i64>> {
    let keys = key.split_whitespace().collect::<Vec<_>>();
    let clause = keys
        .iter()
        .map(|k| format!("\"{k}\" IS ?"))
        .collect::<Vec<_>>()
        .join(" AND ");
    let query = format!("SELECT rowid FROM {t} WHERE {clause}");
    Ok(db
        .prepare_cached(&query)?
        .query_row(params_from_iter(keys.iter().map(|k| &row[*k])), |r| {
            r.get(0)
        })
        .optional()?)
}

pub(super) fn insert(db: &Connection, t: &str, row: &Fields) -> Result<i64> {
    if t=="work_version" && db.prepare_cached("SELECT 1 FROM (SELECT created_at FROM work_version WHERE work_id=? AND source=? AND source_pid=? AND page_key IS ? ORDER BY id DESC LIMIT 1) WHERE created_at>?")?
        .exists(params![row["work_id"],row["source"],row["source_pid"],row["page_key"],row["created_at"]])? {
        return Err("historical version promotion".into());
    }
    if matches!(t, "artist_folder" | "local_file")
        && row["rel_path"] != Value::Text(String::new())
        && db
            .prepare_cached(&format!(
                "SELECT 1 FROM {t} WHERE rel_path=? COLLATE NOCASE"
            ))?
            .exists([&row["rel_path"]])?
    {
        return Err("file ownership conflict".into());
    }
    let fields = row
        .keys()
        .map(|k| format!("\"{k}\""))
        .collect::<Vec<_>>()
        .join(",");
    let sql = format!(
        "INSERT INTO {t}({fields}) VALUES({})",
        vec!["?"; row.len()].join(",")
    );
    db.prepare_cached(&sql)?
        .execute(params_from_iter(row.values()))?;
    Ok(db.last_insert_rowid())
}

pub(super) fn reconcile(db: &Connection, t: &str, r: &Fields, id: i64) -> Result<()> {
    match t{
        "local_file"=>{
            if db.execute("UPDATE local_file SET owned=max(owned,?1),version_id=coalesce(version_id,?2),content_key=coalesce(content_key,?3)
                WHERE id=?4 AND (version_id IS NULL OR ?2 IS NULL OR version_id=?2) AND (content_key IS NULL OR ?3 IS NULL OR content_key=?3)",
                params![r["owned"],r["version_id"],r["content_key"],id])?!=1{return Err("file version conflict".into());}
        }
        "artist_folder" if !db.prepare_cached("SELECT 1 FROM artist_folder WHERE artist_id=? AND rel_path=?")?.exists(params![id,r["rel_path"]])?=>return Err("folder conflict".into()),
        "dpy_marker"=>{
            db.execute("UPDATE dpy_marker SET boundary_work_id=?1, updated_at=?2 WHERE rowid=?3 AND updated_at<?2
              AND (SELECT posted_at FROM work_source WHERE work_id=?1 AND source=dpy_marker.platform)>
                  (SELECT posted_at FROM work_source WHERE work_id=dpy_marker.boundary_work_id AND source=dpy_marker.platform)",
              params![r["boundary_work_id"],r["updated_at"],id])?;
        }
        "source_reminder_snooze"=>{
            db.execute("UPDATE source_reminder_snooze SET snooze_count=max(snooze_count,?),until_at=max(until_at,?) WHERE rowid=?",
                params![r["snooze_count"],r["until_at"],id])?;
        }
        "artist_new_site_ack"=>{
            db.execute("UPDATE artist_new_site_ack SET ack_released_at=max(ack_released_at,?) WHERE rowid=?",params![r["ack_released_at"],id])?;
        }
        _=>()
    }
    Ok(())
}
