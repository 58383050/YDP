//! R7. GUI calls run on a service thread using its live Writer.
//! The CLI owns one short-lived session in the isolated working directory.
mod attribution;
mod feed;
mod health;
mod files;
mod marker;
mod misc;
mod moderation;
mod protocol;
mod search;

use crate::{Result, storage::Writer};
use rusqlite::{Connection, OpenFlags, Params};
use serde_json::{Value, json};
use std::{path::Path, sync::mpsc, time::SystemTime};

fn now() -> i64 {
    SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap()
        .as_millis() as i64
}

fn commit<T: Send + 'static>(
    writer: &Writer,
    op: impl FnOnce(&Connection) -> Result<T> + Send + 'static,
) -> Result<T> {
    let (tx, rx) = mpsc::channel();
    writer
        .submit(false, move |db| {
            tx.send(op(db)?).map_err(|_| "review receiver closed")?;
            Ok(())
        })?
        .recv()??;
    Ok(rx.recv()?)
}

fn rows(db: &Connection, sql: &str, args: impl Params) -> Result<Vec<Value>> {
    let mut query = db.prepare(sql)?;
    let mut values = vec![];
    let mut data = query.query(args)?;
    while let Some(row) = data.next()? {
        values.push(serde_json::from_str(row.get_ref(0)?.as_str()?)?);
    }
    Ok(values)
}

pub fn command(args: &[String]) -> crate::Result<()> {
    let writer = Writer::open(Path::new("sample.db"))?;
    let output = run(&writer, args);
    writer.shutdown()?;
    println!("{}", output?);
    Ok(())
}

pub fn run(writer: &Writer, args: &[String]) -> Result<Value> {
    let path = commit(writer, |db| {
        Ok(db.path().ok_or("database path required")?.to_owned())
    })?;
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let args: Vec<_> = args.iter().map(String::as_str).collect();
    if matches!(
        args.first(),
        Some(&"advance" | &"close" | &"resolve" | &"scan")
    ) {
        // @state-holder One search mutation per desktop Writer. No transaction
        // stays open across decoding, network checks or a filesystem move.
        commit(writer, |db| {
            db.execute_batch(
                "CREATE TEMP TABLE IF NOT EXISTS review_busy(id INTEGER PRIMARY KEY)",
            )?;
            if db.execute("INSERT OR IGNORE INTO temp.review_busy VALUES(1)", [])? == 0 {
                return Err("杂图任务正在执行".into());
            }
            Ok(())
        })?;
        let output = dispatch(writer, &db, &args);
        commit(writer, |db| {
            db.execute("DELETE FROM temp.review_busy", [])?;
            Ok(())
        })?;
        return output;
    }
    dispatch(writer, &db, &args)
}

fn dispatch(writer: &Writer, db: &Connection, args: &[&str]) -> Result<Value> {
    match args {
        ["mark", work, site, pid, "confirm"] => {
            marker::mark(writer, work.parse()?, site.to_string(), pid.to_string())
        }
        ["retry-marker", batch, "confirm"] => marker::retry(writer, batch.parse()?),
        ["feed", visible @ ..] => feed::read(writer, db, visible, None),
        ["clear", key] => feed::read(writer, db, &[], Some(key)),
        ["undo", id] => {
            let id=id.parse()?;
            commit(writer,move |db|attribution::undo(db,id))
        }
        ["discover-folders"] => crate::download::folders::discover(writer),
        ["journal", term, category] => {
            let cutoff=now()-30*86_400_000i64;
            commit(writer,move |conn| {
                conn.execute("DELETE FROM log_entry WHERE ts < ?",[cutoff])?;
                Ok(())
            })?;
            let items=rows(db,"SELECT json_object('id',id,'ts',ts,'category',category,
                'level',level,'message',message) FROM log_entry WHERE ts>=?1
                AND (?2='' OR category=?2) AND (instr(lower(message),lower(?3))>0
                OR instr(lower(detail_json),lower(?3))>0) ORDER BY ts DESC,id DESC LIMIT 200",
                (cutoff,category,term))?;
            Ok(json!({"journal":items}))
        }
        ["candidate",id] => crate::download::pending::review(writer,db,id.parse()?,None),
        ["approve-image",id,token] => crate::download::pending::review(writer,db,id.parse()?,Some(token)),
        ["pending"] => Ok(json!({"items":moderation::pending(db)?})),
        ["decide", id, action, rest @ ..] if rest.len() <= 1 => {
            let id = id.parse()?;
            let action = action.to_string();
            let payload = rest
                .first()
                .map(|v| serde_json::from_str(v))
                .transpose()?
                .unwrap_or(json!({}));
            commit(writer, move |db| {
                moderation::decide(db, id, &action, payload)
            })
        }
        ["health", id, action @ ("disable" | "normal")] =>
            health::manual(writer, id.parse()?, *action == "disable"),
        ["health", id, "probe", route] => health::probe(writer, db, id.parse()?, route),
        ["archive", id, "probe", route] => health::archived(writer, db, id.parse()?, route),
        ["archive", id, action] => moderation::archive(writer, id.parse()?, action),
        ["binding", id, action] => moderation::binding(writer, id.parse()?, action),
        ["reminders", artist] => moderation::reminders(db, artist.parse()?),
        ["snooze", artist, site] => moderation::snooze(writer, artist.parse()?, site),
        ["diagnostics"] => feed::diagnostics(db),
        ["folder"] => misc::folder(db),
        ["folder", path] => misc::set_folder(writer, path),
        ["batches"] => misc::list(db),
        ["scan", path] => misc::scan(writer, db, path),
        ["batch", id] => misc::batch(db, id.parse()?),
        ["close", id] => misc::close(writer, id.parse()?),
        ["resolve", batch, image] => misc::resolve(writer, batch.parse()?, image.parse()?),
        ["artist", batch, image] => misc::artist(db, batch.parse()?, image.parse()?),
        ["advance", id, endpoint, rest @ ..] if rest.len() <= 1 => {
            let limit = rest.first().map(|v| v.parse()).transpose()?.unwrap_or(1);
            search::advance(writer, db, id.parse()?, endpoint, limit)
        }
        _ => Err("unknown review operation or invalid arguments".into()),
    }
}
