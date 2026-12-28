//! A user-requested preference transfer has no database or credential payload.
use super::*;
use crate::catalog::Policy;
use r275_lab::storage::Writer;
use std::{fs, io::Write};

pub(super) fn priorities(db: &rusqlite::Connection, raw: &str) -> Result<()> {
    let orders: [Vec<String>; 2] = serde_json::from_str(raw)?;
    let policy = Policy::read(db)?;
    for ((dimension, order), current) in ["image", "name"]
        .into_iter()
        .zip(orders)
        .zip(policy.priorities())
    {
        let fixed = |site: &&String| !Policy::movable(site);
        if order.len() != current.len()
            || order.iter().collect::<HashSet<_>>() != current.iter().collect()
            || order.iter().filter(fixed).ne(current.iter().filter(fixed))
        {
            return Err("来源准入或固定顺序不一致".into());
        }
        for (position, site) in order.into_iter().enumerate() {
            db.execute(
                "UPDATE source_priority SET position=? WHERE dimension=? AND source=?",
                (position as i64, dimension, site),
            )?;
        }
    }
    Ok(())
}

const FORMAT: &str = "r275-preferences-1";
type Entries = Vec<(String, String)>;

fn validate(entries: &Entries) -> Result<()> {
    let mut keys = HashSet::new();
    for (key, value) in entries {
        let supported = match key.as_str() {
            "hd_preview_cache_max_bytes" => value.parse::<usize>().is_ok_and(|n| n > 0),
            "source_priority" => true,
            "waterfall_theme" => matches!(value.as_str(), "dark" | "light"),
            "waterfall_hotkeys" => hotkeys::portable(value),
            _ => false,
        };
        if !supported || !keys.insert(key) {
            return Err("unknown, conflicting or invalid preference".into());
        }
    }
    Ok(())
}

pub(crate) fn preferences(args: &[String]) -> Result<()> {
    let [action, path] = args else {
        return Err("preferences export|import FILE".into());
    };
    match action.as_str() {
        "export" => {
            let db = crate::sample::reader()?;
            let mut query=db.prepare("SELECT key,value FROM ui_pref
                WHERE key IN ('waterfall_theme','waterfall_hotkeys','hd_preview_cache_max_bytes') ORDER BY key")?;
            let mut entries = query
                .query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?
                .collect::<rusqlite::Result<Entries>>()?;
            let policy = Policy::read(&db)?;
            let orders = policy.priorities();
            if orders
                .iter()
                .any(|sites| sites.iter().any(|site| Policy::movable(site)))
            {
                entries.push(("source_priority".into(), serde_json::to_string(&orders)?));
            }
            validate(&entries)?;
            let encoded = serde_json::to_vec_pretty(&(FORMAT, entries))?;
            let mut file = fs::File::create_new(path)?;
            file.write_all(&encoded)?;
            file.sync_all()?;
        }
        "import" => {
            let (version, entries): (String, Entries) = serde_json::from_slice(&fs::read(path)?)?;
            if version != FORMAT {
                return Err("unsupported preference package".into());
            }
            validate(&entries)?;
            let writer = Writer::open("sample.db".as_ref())?;
            let result = writer
                .import(move |db| {
                    for (key, value) in entries {
                        if key == "source_priority" {
                            priorities(db, &value)?;
                            continue;
                        }
                        db.execute(
                            "INSERT INTO ui_pref(key,value) VALUES(?,?)
                        ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                            (key, value),
                        )?;
                    }
                    Ok(())
                })?
                .recv()?;
            writer.shutdown()?;
            result?;
        }
        _ => return Err("unknown preference operation".into()),
    }
    Ok(())
}
