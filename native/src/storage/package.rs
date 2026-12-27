use super::{
    relations,
    schema::{self, TABLES},
    snapshot,
};
use crate::Result;
use rusqlite::{Connection, OpenFlags, params_from_iter, types::ValueRef};
use sha2::{Digest, Sha256};
use std::{
    path::Path,
    time::{SystemTime, UNIX_EPOCH},
};

pub(super) fn hex(input: &[u8]) -> String {
    use std::fmt::Write;
    let mut out = String::with_capacity(input.len() * 2);
    for b in input {
        write!(out, "{b:02x}").unwrap();
    }
    out
}

pub(super) fn reader(file: &Path) -> Result<Connection> {
    let db = Connection::open_with_flags(file, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    db.execute_batch("PRAGMA trusted_schema=OFF; BEGIN")?;
    Ok(db)
}

// Preserve SQLite column order (JSON.stringify's property order) and hash
// matrix binary streams as bytes. Empty matrix extensions keep v1 digests.
pub(super) fn hash(db: &Connection) -> Result<String> {
    let (base, extra) = digests(db)?;
    Ok(base + &extra)
}

fn digests(db: &Connection) -> Result<(String, String)> {
    let mut tables = TABLES.to_vec();
    tables.sort_unstable();
    let mut base = Sha256::new();
    let mut extra = Sha256::new();
    for (table, _) in tables {
        let sum = if schema::extension(table) {
            &mut extra
        } else {
            &mut base
        };
        let tile = matches!(
            table,
            "similarity_page" | "similarity_tile" | "similarity_conversion"
        );
        let mut q = db.prepare(&schema::select(table, false))?;
        let columns = q.column_names().map(|n| n.to_string()).collect::<Vec<_>>();
        let mut rows = q.query([])?;
        if !tile {
            sum.update(format!("{table}\0["));
        }
        let mut first = true;
        let mut buffer = Vec::new();
        while let Some(row) = rows.next()? {
            buffer.clear();
            if tile {
                sum.update(format!("{table}\0"));
            } else if !first {
                sum.update(b",");
            }
            first = false;
            buffer.push(b'{');
            for (i, key) in columns.iter().enumerate() {
                if table == "similarity_tile" && matches!(key.as_str(), "bits" | "history") {
                    continue;
                }
                if i > 0 {
                    buffer.push(b',');
                }
                serde_json::to_writer(&mut buffer, key)?;
                buffer.push(b':');
                match row.get_ref(i)? {
                    ValueRef::Null => buffer.extend(b"null"),
                    ValueRef::Integer(n) => serde_json::to_writer(&mut buffer, &n)?,
                    ValueRef::Text(s) => {
                        serde_json::to_writer(&mut buffer, std::str::from_utf8(s)?)?
                    }
                    ValueRef::Real(n) if n.is_finite() => buffer.extend(n.to_string().bytes()),
                    _ => return Err(format!("invalid managed field {table}.{key}").into()),
                }
            }
            buffer.push(b'}');
            sum.update(&buffer);
            if tile {
                sum.update(b"\n");
            }
            if table == "similarity_tile" {
                sum.update(row.get_ref("bits")?.as_blob()?);
                sum.update(row.get_ref("history")?.as_blob()?);
            }
        }
        if !tile {
            sum.update(b"]\n");
        }
    }
    Ok((hex(&base.finalize()), hex(&extra.finalize())))
}

fn transfer(source: &Connection, out: &Connection) -> Result<()> {
    for &(table, _) in TABLES {
        let mut read = source.prepare(&schema::select(table, true))?;
        let n = read.column_count();
        let fields = read
            .column_names()
            .map(|s| format!("\"{s}\""))
            .collect::<Vec<_>>()
            .join(",");
        let mut write = out.prepare(&format!(
            "INSERT INTO {table} ({fields}) VALUES({})",
            vec!["?"; n].join(",")
        ))?;
        let mut rows = read.query([])?;
        let mut count = 0;
        while let Some(row) = rows.next()? {
            let values = (0..n)
                .map(|i| row.get_ref(i))
                .collect::<rusqlite::Result<Vec<_>>>()?;
            write.execute(params_from_iter(values))?;
            count += 1;
        }
        if source.table_exists(None, "_backup_meta")?
            && count
                != source.query_row(&format!("SELECT count(*) FROM {table}"), [], |r| {
                    r.get::<_, i64>(0)
                })?
        {
            return Err(format!("unexpected unmanaged data in {table}").into());
        }
    }
    Ok(())
}

pub(super) fn export(source: &Connection, output: &Path, kind: &str) -> Result<()> {
    snapshot::publish(output, |partial| {
        let db = Connection::open(partial)?;
        schema::initialize(&db)?;
        schema::compatible(&source, &db)?;
        snapshot::verify(&source, 65)?;
        db.execute_batch("BEGIN; DELETE FROM source_adapter")?;
        transfer(&source, &db)?;
        let (hash, extra) = digests(&db)?;
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)?
            .as_millis()
            .to_string();
        db.execute_batch("CREATE TABLE _backup_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL)")?;
        db.execute("INSERT INTO _backup_meta VALUES('format_version','1'),('schema_version','65'),('kind',?),('created_at',?),('data_hash',?)",[kind,&stamp,&hash])?;
        db.execute(
            "INSERT INTO _backup_meta VALUES('native_relations_hash',?)",
            [extra],
        )?;
        db.execute_batch("COMMIT; BEGIN")?;
        snapshot::verify(&db, 65)?;
        relations::validate(&db)?;
        Ok(())
    })
}

// Rebuild from trusted DDL. Never execute a supplied CREATE statement, trigger
// or view, even on a disposable target. CHECK constraints run on every insert.
fn unpack(file: &Path, out: &Connection) -> Result<String> {
    let source = reader(file)?;
    let version: i32 = source.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    if !matches!(version, 64 | 65) {
        return Err("incompatible package".into());
    }
    let meta = |key: &str| {
        source.query_row("SELECT value FROM _backup_meta WHERE key=?", [key], |r| {
            r.get::<_, String>(0)
        })
    };
    if meta("format_version")? != "1"
        || meta("schema_version")? != version.to_string()
        || !matches!(
            meta("kind")?.as_str(),
            "daily" | "manual" | "import" | "migration" | "restore"
        )
    {
        return Err("invalid package metadata".into());
    }
    let expected = meta("data_hash")?;
    snapshot::verify(&source, version)?;
    if source
        .prepare("SELECT 1 FROM sqlite_schema WHERE type IN ('view','trigger')")?
        .exists([])?
    {
        return Err("executable package schema".into());
    }
    if version == 64 {
        source.execute_batch("CREATE TEMP TABLE similarity_page(artist_id,ordinal,work_id,page_key);
            CREATE TEMP TABLE similarity_tile(artist_id,block,digest,bits,history,last_time,last_round);
            CREATE TEMP TABLE similarity_conversion(cursor,ceiling)")?;
    }
    schema::initialize(out)?;
    schema::compatible(&source, out)?;
    out.execute_batch("BEGIN")?;
    transfer(&source, out)?;
    let (actual, extra) = digests(out)?;
    let extended = source
        .prepare("SELECT 1 FROM _backup_meta WHERE key='native_relations_hash'")?
        .exists([])?;
    if actual != expected || (extended && extra!=meta("native_relations_hash")?)
        || (!extended && out.prepare("SELECT 1 FROM work_dedup_pair UNION ALL SELECT 1 FROM artist_profile_external_link")?.exists([])?) {
        return Err("management package digest mismatch".into());
    }
    if version == 64 {
        out.execute_batch("INSERT INTO similarity_conversion SELECT 0,max(rowid) FROM similarity_pair HAVING max(rowid)>0")?;
    }
    out.execute_batch("COMMIT; BEGIN")?;
    snapshot::verify(out, 65)?;
    super::records::catalog(out)?;
    relations::validate(out)?;
    Ok(expected + &extra)
}

pub(super) fn load(file: &Path) -> Result<(Connection, String)> {
    let db = Connection::open("")?;
    let digest = unpack(file, &db)?;
    Ok((db, digest))
}

pub(super) fn restore(source: &Path, destination: &Path) -> Result<()> {
    snapshot::publish(destination, |partial| {
        let db = Connection::open(partial)?;
        unpack(source, &db)?;
        db.execute_batch("INSERT INTO source_priority(dimension,source,position)
            VALUES('image','Y',0),('image','P',1),('image','D',2),('name','Y',0),('name','D',1),('name','P',2);
            UPDATE local_file SET present=0,scan_stamp=NULL;
            COMMIT")?;
        snapshot::verify(&db, 65)
    })
}
