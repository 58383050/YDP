//! Explicit identity-only import from a separately selected native snapshot.
//! Read-only source and destination never share a writable connection.
use crate::{Result, SITES, storage::Writer};
use rusqlite::{Connection, OpenFlags, OptionalExtension, params};
use std::{
    collections::{HashMap, HashSet},
    path::Path,
};

pub(crate) fn registered(name: &str) -> Result<()> {
    if !SITES
        .lines()
        .any(|line| line.split_once('\t').is_some_and(|(s, _)| s == name))
    {
        return Err("unknown identity platform".into());
    }
    Ok(())
}

pub(crate) type Ids = HashMap<i64, i64>;
pub(crate) fn merge(db: &Connection, source: &Connection) -> Result<(Ids, Ids)> {
    let mut owners = HashMap::new();
    let mut ids = source.prepare("SELECT id,status,source_names FROM artist ORDER BY id")?;
    let mut artists = ids.query([])?;
    while let Some(artist) = artists.next()? {
        let old = artist.get::<_, i64>(0)?;
        let mut accounts=source.prepare("SELECT platform,account_uid,display_name,status,binding_origin,first_full_done,binding_evidence
            FROM account WHERE artist_id=? ORDER BY id")?;
        let mut target = HashSet::new();
        let mut rows = accounts.query([old])?;
        while let Some(row) = rows.next()? {
            let site = row.get::<_, String>(0)?;
            registered(&site)?;
            let mut lookup = db.prepare_cached(
                "SELECT artist_id FROM account WHERE platform=? AND account_uid=?",
            )?;
            for owner in lookup.query_map(params![site, row.get::<_, String>(1)?], |r| {
                r.get::<_, i64>(0)
            })? {
                target.insert(owner?);
            }
        }
        drop(rows);
        if target.len() > 1 {
            return Err("import_conflict".into());
        }
        let fresh = target.is_empty();
        let dest = match target.into_iter().next() {
            Some(id) => id,
            None => {
                db.execute(
                    "INSERT INTO artist(status) VALUES(?)",
                    [artist.get::<_, String>(1)?],
                )?;
                db.last_insert_rowid()
            }
        };
        owners.insert(old, dest);
        let mut names = HashMap::new();
        let mut stmt=source.prepare("SELECT id,name,kind,source,is_falsified FROM artist_name WHERE artist_id=? ORDER BY id")?;
        let mut rows = stmt.query([old])?;
        while let Some(row) = rows.next()? {
            let name = row.get::<_, String>(1)?;
            let source = row.get::<_, String>(3)?;
            if !matches!(source.as_str(), "manual" | "ywiki") {
                registered(&source.to_ascii_uppercase())?
            }
            db.execute("INSERT INTO artist_name(artist_id,name,kind,source,is_falsified)
                VALUES(?1,?2,CASE WHEN ?3='current' AND EXISTS(SELECT 1 FROM artist_name WHERE artist_id=?1 AND kind='current')
                THEN 'alias' ELSE ?3 END,?4,?5) ON CONFLICT(artist_id,name) DO NOTHING",
                params![dest,name,row.get::<_,String>(2)?,source,row.get::<_,bool>(4)?])?;
            let id: i64 = db.query_row(
                "SELECT id FROM artist_name WHERE artist_id=? AND name=?",
                params![dest, name],
                |r| r.get(0),
            )?;
            names.insert(row.get::<_, i64>(0)?, id);
        }
        let mut map: HashMap<String, i64> = serde_json::from_str(&artist.get::<_, String>(2)?)?;
        for (key, id) in &mut map {
            if key != "ywiki" {
                registered(&key.to_ascii_uppercase())?
            }
            *id = *names.get(id).ok_or("unresolved artist name")?;
        }
        if fresh {
            db.execute(
                "UPDATE artist SET source_names=? WHERE id=?",
                params![serde_json::to_string(&map)?, dest],
            )?;
        }
        let mut rows = accounts.query([old])?;
        while let Some(r) = rows.next()? {
            let text = |i: usize| r.get::<_, String>(i);
            db.execute("INSERT INTO account(artist_id,platform,account_uid,display_name,status,binding_origin,first_full_done,binding_evidence)
                VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(artist_id,platform,account_uid) DO NOTHING",
                params![dest,text(0)?,text(1)?,text(2)?,text(3)?,text(4)?,r.get::<_,bool>(5)?,text(6)?])?;
        }
    }
    for table in ["artist_selection", "artist_fetch_scope"] {
        let mut q = source.prepare(&format!("SELECT artist_id FROM {table}"))?;
        for old in q.query_map([], |r| r.get::<_, i64>(0))? {
            let dest = owners.get(&old?).ok_or("missing identity reference")?;
            db.execute(
                &format!("INSERT OR IGNORE INTO {table}(artist_id) VALUES(?)"),
                [dest],
            )?;
        }
    }
    let groups = societies(db, source, &owners)?;
    Ok((owners, groups))
}

fn societies(db: &Connection, source: &Connection, owners: &Ids) -> Result<Ids> {
    let mut groups = HashMap::new();
    let mut query = source.prepare("SELECT id,name,source_url,status FROM society ORDER BY id")?;
    let mut rows = query.query([])?;
    while let Some(row) = rows.next()? {
        let name = row.get::<_, Option<String>>(1)?;
        let url = row.get::<_, Option<String>>(2)?;
        let existing = db
            .query_row(
                "SELECT id FROM society WHERE name IS ? AND source_url IS ?",
                params![name, url],
                |r| r.get::<_, i64>(0),
            )
            .optional()?;
        let dest = match existing {
            Some(id) => id,
            None => {
                db.execute(
                    "INSERT INTO society(name,source_url,status) VALUES(?,?,?)",
                    params![name, url, row.get::<_, String>(3)?],
                )?;
                db.last_insert_rowid()
            }
        };
        groups.insert(row.get::<_, i64>(0)?, dest);
    }
    let mut query =
        source.prepare("SELECT society_id,platform,account_uid FROM society_account")?;
    let mut rows = query.query([])?;
    while let Some(row) = rows.next()? {
        let group = groups
            .get(&row.get::<_, i64>(0)?)
            .ok_or("missing society")?;
        let site = row.get::<_, String>(1)?;
        registered(&site)?;
        db.execute(
            "INSERT INTO society_account(society_id,platform,account_uid) VALUES(?,?,?)
            ON CONFLICT(society_id,platform,account_uid) DO NOTHING",
            params![group, site, row.get::<_, String>(2)?],
        )?;
    }
    let mut query=source.prepare("SELECT society_id,artist_id,kind,status,started_at,ended_at,evidence FROM society_relation")?;
    let mut rows = query.query([])?;
    while let Some(row) = rows.next()? {
        let group = groups
            .get(&row.get::<_, i64>(0)?)
            .ok_or("missing society")?;
        let owner = owners.get(&row.get::<_, i64>(1)?).ok_or("missing artist")?;
        db.execute("INSERT INTO society_relation(society_id,artist_id,kind,status,started_at,ended_at,evidence)
            SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE NOT EXISTS(SELECT 1 FROM society_relation
            WHERE society_id=?1 AND artist_id=?2 AND kind=?3 AND started_at IS ?5)",
            params![group,owner,row.get::<_,String>(2)?,row.get::<_,String>(3)?,row.get::<_,Option<String>>(4)?,
                row.get::<_,Option<String>>(5)?,row.get::<_,String>(6)?])?;
    }
    Ok(groups)
}

pub fn import(writer: &Writer, path: &Path) -> Result<()> {
    let source = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    source.execute_batch("PRAGMA trusted_schema=OFF;BEGIN")?;
    if source.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0))? != 65 {
        return Err("expected schema 065".into());
    }
    if source.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))? != "ok" {
        return Err("invalid identity snapshot".into());
    }
    writer
        .import(move |db| merge(db, &source).map(|_| ()))?
        .recv()?
}
