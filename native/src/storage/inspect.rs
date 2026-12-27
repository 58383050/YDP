//! Read-only management inspection. Open each file independently of sample.db.
//! Packages are checked and rebuilt from trusted migrations before comparison.
use super::{package, relations, schema, snapshot};
use crate::Result;
use rusqlite::{Connection, Row, Rows};
use serde_json::{Value, json};
use std::path::Path;

fn load(path: &Path) -> Result<Connection> {
    let source = package::reader(path)?;
    if source.table_exists(None, "_backup_meta")? {
        return Ok(package::load(path)?.0);
    }
    let reference = Connection::open("")?;
    schema::initialize(&reference)?;
    schema::compatible(&source, &reference)?;
    if source
        .prepare("SELECT 1 FROM sqlite_schema WHERE type IN ('trigger','view')")?
        .exists([])?
    {
        return Err("unexpected executable backup objects".into());
    }
    snapshot::verify(&source, 65)?;
    relations::validate(&source)?;
    Ok(source)
}

fn same(a: &Row, b: &Row, cols: usize) -> Result<bool> {
    for i in 1..cols {
        if a.get_ref(i)? != b.get_ref(i)? {
            return Ok(false);
        }
    }
    Ok(true)
}

// Keys are encoded by SQLite, which sorts their JSON representation in
// byte order. Both cursors advance monotonically even for very large tables.
fn delta(mut before: Rows, mut after: Rows, cols: usize) -> Result<Value> {
    let (mut added, mut removed, mut changed) = (0u64, 0u64, 0u64);
    let mut left = before.next()?;
    let mut right = after.next()?;
    while left.is_some() || right.is_some() {
        match (left, right) {
            (Some(a), Some(b)) if a.get_ref(0)? == b.get_ref(0)? => {
                if !same(a, b, cols)? {
                    changed += 1
                }
                left = before.next()?;
                right = after.next()?;
            }
            (Some(a), Some(b)) if a.get_ref(0)?.as_str()? < b.get_ref(0)?.as_str()? => {
                removed += 1;
                left = before.next()?;
            }
            (_, Some(_)) => {
                added += 1;
                right = after.next()?;
            }
            _ => {
                removed += 1;
                left = before.next()?;
            }
        }
    }
    Ok(json!({"added":added,"removed":removed,"changed":changed}))
}

pub fn inspect(path: &Path, second: Option<&Path>) -> Result<Value> {
    let a = load(path)?;
    let Some(second) = second else {
        return Ok(
            json!({"saved":"完整性与结构检查通过。恢复时仍需核对目标环境。","compatible":true}),
        );
    };
    let b = load(second)?;
    let reference = Connection::open("")?;
    schema::initialize(&reference)?;
    let mut result = json!({"differences":{}});
    for &(table, _) in schema::TABLES {
        let mut q =
            reference.prepare("SELECT name FROM pragma_table_info(?) WHERE pk>0 ORDER BY pk")?;
        let keys = q
            .query_map([table], |r| r.get::<_, String>(0))?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        let pk = if keys.is_empty() {
            "rowid".into()
        } else {
            keys.join(",")
        };
        let sql = format!("SELECT json_array({pk}), * FROM {table} ORDER BY 1");
        let mut left = a.prepare(&sql)?;
        let mut right = b.prepare(&sql)?;
        let cols = left.column_count();
        let row = delta(left.query([])?, right.query([])?, cols)?;
        if row["added"] != 0 || row["removed"] != 0 || row["changed"] != 0 {
            result["differences"][table] = row;
        }
    }
    Ok(result)
}
