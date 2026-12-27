use super::{
    records::{self, Fields, int, text},
    relations,
    schema::TABLES,
};
use crate::{
    Result,
    identities::{self, Ids},
    matrix::Snapshot,
};
use rusqlite::{Connection, OptionalExtension, params, types::Value};
use serde_json::{Value as Json, json};
use std::collections::{HashMap, HashSet};

// @state-holder Disposable per-import namespace. Nothing survives rollback.
#[derive(Default)]
pub(super) struct Maps {
    ids: HashMap<&'static str, Ids>,
    pub batches: HashMap<String, String>,
    pub finalized: HashSet<i64>,
    discarded: HashSet<i64>,
}

impl Maps {
    pub fn id(&self, t: &str, old: i64) -> Result<i64> {
        self.ids
            .get(t)
            .and_then(|ids| ids.get(&old))
            .copied()
            .ok_or_else(|| format!("missing {t} reference {old}").into())
    }
}

fn work(db: &Connection, src: &Connection, id: i64) -> Result<Option<i64>> {
    let mut q = src.prepare_cached("SELECT source,source_pid FROM work_source WHERE work_id=?")?;
    let mut rows = q.query([id])?;
    let mut dest = None;
    while let Some(r) = rows.next()? {
        let found = db
            .prepare_cached("SELECT work_id FROM work_source WHERE source=? AND source_pid=?")?
            .query_row(params![r.get_ref(0)?, r.get_ref(1)?], |r| r.get(0))
            .optional()?;
        if dest.is_some() && found.is_some() && dest != found {
            return Err("work source conflict".into());
        }
        dest = dest.or(found);
    }
    Ok(dest)
}

fn by_file(
    db: &Connection,
    src: &Connection,
    m: &Maps,
    id: i64,
    r: &Fields,
) -> Result<Option<i64>> {
    let mut q =
        src.prepare_cached("SELECT artist_id,rel_path FROM local_file WHERE version_id=?")?;
    let mut rows = q.query([id])?;
    let mut matched = None;
    while let Some(row) = rows.next()? {
        let owner = m.id("artist", row.get(0)?)?;
        let rel = records::relative(&row.get::<_, String>(1)?)?;
        let existing=db.prepare_cached("SELECT v.* FROM work_version v JOIN local_file f ON f.version_id=v.id WHERE f.artist_id=? AND f.rel_path=?")?
            .query_row(params![owner,rel],|v|{
                for (key,value) in r{
                    if v.get::<_,Value>(key.as_str())?!=*value{return Ok(None);}
                }
                v.get::<_,i64>("id").map(Some)
            }).optional()?.flatten();
        if let Some(dest) = existing {
            if matched.is_some_and(|prior| prior != dest)
                || m.ids
                    .get("work_version")
                    .is_some_and(|map| map.values().any(|&v| v == dest))
            {
                return Err("ambiguous version reference".into());
            }
            matched = Some(dest);
        }
    }
    Ok(matched)
}

fn count(db: &Connection, t: &str) -> Result<i64> {
    Ok(db.query_row(&format!("SELECT count(*) FROM {t}"), [], |r| r.get(0))?)
}

pub(super) fn apply(db: &Connection, src: &Connection) -> Result<Json> {
    let mut counts = json!({});
    let mut m = Maps::default();
    let split = TABLES
        .iter()
        .position(|&(t, _)| t == "binding_candidate")
        .unwrap();
    let mut before = HashMap::new();
    for &(t, _) in &TABLES[..split] {
        before.insert(t, count(db, t)?);
    }
    let (owners, groups) = identities::merge(db, src)?;
    m.ids.insert("artist", owners);
    m.ids.insert("society", groups);
    for &(t, _) in &TABLES[..split] {
        let added = count(db, t)? - before[t];
        counts[t] = json!({"added":added,"merged":count(src,t)?-added});
    }
    for &(t, key) in &TABLES[split..] {
        if t == "library_config" {
            break;
        }
        let mut added = 0u64;
        let mut merged = 0u64;
        let mut views = HashMap::new();
        let detached = if t == "similarity_round" {
            relations::detached(db, src, &m)?
        } else {
            HashMap::new()
        };
        let mut after = 0;
        if t == "similarity_pair" {
            relations::compact(db)?;
            after = db.query_row(
                "SELECT coalesce(max(rowid),0) FROM similarity_pair",
                [],
                |r| r.get(0),
            )?;
        }
        let mut q = src.prepare(&format!("SELECT * FROM {t} ORDER BY rowid"))?;
        let columns = q.column_names().map(|s| s.to_string()).collect::<Vec<_>>();
        let mut rows = q.query([])?;
        let mut n = 0;
        while let Some(row) = rows.next()? {
            n += 1;
            let mut fields = Fields::new();
            for (i, name) in columns.iter().enumerate() {
                fields.insert(name.clone(), row.get(i)?);
            }
            let id = fields.get("id").map(int).transpose()?;
            if t != "library_repair" {
                fields.remove("id");
            }
            let outcome = (|| -> Result<()> {
                let skip = match t {
                    "similarity_round_page" | "similarity_pair" | "similarity_cluster" => {
                        matches!(&fields["round_id"],Value::Integer(k) if m.finalized.contains(k))
                    }
                    "similarity_cluster_member" => {
                        m.discarded.contains(&int(&fields["cluster_id"])?)
                    }
                    _ => false,
                };
                records::transform(db, t, &mut fields, &mut m)?;
                if skip {
                    if let Some(old) = id {
                        m.discarded.insert(old);
                        m.ids.entry(t).or_default().insert(old, 0);
                    }
                    return Ok(());
                }
                if t == "similarity_pair" {
                    let artist = int(&fields["artist_id"])?;
                    let (a, b) = records::pair(&fields)?;
                    if let std::collections::hash_map::Entry::Vacant(slot) = views.entry(artist) {
                        slot.insert(Snapshot::open(db, artist)?);
                    }
                    if views[&artist]
                        .origin(a.0, a.1.as_deref(), b.0, b.1.as_deref())
                        .is_some()
                    {
                        merged += 1;
                        return Ok(());
                    }
                }
                let found = match t {
                    "work" => work(db, src, id.unwrap())?,
                    "work_version"
                        if fields["resolution"] == Value::Null
                            && fields["content_key"] == Value::Null =>
                    {
                        by_file(db, src, &m, id.unwrap(), &fields)?
                    }
                    "similarity_round" if fields["related_round_id"] == Value::Null => {
                        detached.get(&id.unwrap()).copied()
                    }
                    _ => records::lookup(db, t, key, &fields)?,
                };
                let dest = if let Some(dest) = found {
                    if t == "similarity_round"
                        && text(&fields["status"])? == "running"
                        && db
                            .prepare_cached(
                                "SELECT 1 FROM similarity_round WHERE id=? AND status='completed'",
                            )?
                            .exists([dest])?
                    {
                        m.finalized.insert(id.unwrap());
                    }
                    records::reconcile(db, t, &fields, dest)?;
                    merged += 1;
                    dest
                } else {
                    added += 1;
                    records::insert(db, t, &fields)?
                };
                if let Some(old) = id {
                    m.ids.entry(t).or_default().insert(old, dest);
                }
                Ok(())
            })();
            outcome.map_err(|e| format!("{t} row {}: {e}", id.unwrap_or(n)))?;
        }
        if t == "similarity_pair" {
            relations::compact_new(db, after)?;
            let [a, b] = relations::dense(db, src, &m)?;
            added += a;
            merged += b;
        }
        counts[t] = json!({"added":added,"merged":merged});
    }
    relations::validate(db)?;
    Ok(
        json!({"counts":counts,"skipped":{"library_config":count(src,"library_config")?},"conflicts":[]}),
    )
}
