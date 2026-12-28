use super::{Connection, Result, Value, json, rows};
use rusqlite::params;

fn snapshot(db: &Connection, pid: i64) -> Result<Value> {
    let attribution = rows(
        db,
        "SELECT json_object('yid',yid,'mainArtistId',main_artist_id,
        'archiveSocietyId',archive_society_id,'pLinkState',p_link_state)
        FROM work_attribution WHERE pid=?",
        [pid],
    )?;
    let participants = rows(
        db,
        "SELECT json(artist_id) FROM work_participant
        WHERE pid=? ORDER BY artist_id",
        [pid],
    )?;
    Ok(json!({"pid":pid,"attribution":attribution.first(),"participants":participants}))
}

pub(super) fn capture(db: &Connection, pids: &[i64]) -> Result<Value> {
    Ok(Value::Array(
        pids.iter()
            .map(|&pid| snapshot(db, pid))
            .collect::<Result<_>>()?,
    ))
}

pub(super) fn allowed(db: &Connection, pid: i64) -> Result<()> {
    if pid <= 0
        || db.query_row(
            "SELECT EXISTS(SELECT 1 FROM review_item
        WHERE kind='source_conflict' AND subject_key=? AND status='open')",
            [pid.to_string()],
            |r| r.get::<_, bool>(0),
        )?
    {
        return Err("ownership blocked".into());
    }
    Ok(())
}

pub(super) fn link(
    db: &Connection,
    key: &str,
    evidence: &[Value],
    input: &Value,
    before: &mut Value,
) -> Result<()> {
    let pid = input["pid"].as_i64().ok_or("missing pid")?;
    let mut affected = vec![pid];
    let replacement = match input["action"].as_str() {
        Some("unlink") => None,
        Some("relink") => {
            let target = input["correctPid"].as_i64().ok_or("missing correctPid")?;
            if target == pid
                || input["yid"] != key
                || !evidence.iter().any(|e| {
                    e["type"] == "source"
                        && e["platform"] == "p"
                        && e["sourceWorkId"] == target.to_string()
                })
            {
                return Err("missing matching source evidence".into());
            }
            allowed(db, pid)?;
            allowed(db, target)?;
            affected.push(target);
            Some(target)
        }
        _ => return Err("expected unlink or relink".into()),
    };
    before["ownership"] = capture(db, &affected)?;
    if db.execute(
        "UPDATE work_attribution SET yid=NULL,p_link_state='none'
        WHERE pid=? AND yid=?",
        params![pid, key],
    )? != 1
    {
        return Err("source link changed".into());
    }
    if let Some(target) = replacement {
        if db.execute(
            "INSERT INTO work_attribution(pid,yid,p_link_state) VALUES(?,?,'linked')
            ON CONFLICT(pid) DO UPDATE SET yid=excluded.yid,p_link_state='linked'
            WHERE yid IS NULL AND p_link_state='none'",
            params![target, key],
        )? != 1
        {
            return Err("target already linked".into());
        }
    }
    Ok(())
}

pub(super) fn society(
    db: &Connection,
    key: &str,
    evidence: &[Value],
    input: &Value,
    before: &mut Value,
) -> Result<()> {
    let pid = key.parse::<i64>()?;
    let society = input["societyId"].as_i64().ok_or("missing society")?;
    let name: String = db.query_row(
        "SELECT name FROM society WHERE id=? AND status='confirmed'",
        [society],
        |r| r.get(0),
    )?;
    if pid <= 0
        || !evidence.iter().any(|fact| {
            fact["type"] == "source"
                && fact["sourceWorkId"] == key
                && fact["tags"]
                    .as_array()
                    .is_some_and(|tags| tags.iter().any(|tag| tag == &name))
        })
    {
        return Err("missing society evidence".into());
    }
    before["ownership"] = capture(db, &[pid])?;
    db.execute(
        "INSERT INTO work_attribution(pid,archive_society_id) VALUES(?,?)
        ON CONFLICT(pid) DO UPDATE SET archive_society_id=excluded.archive_society_id",
        [pid, society],
    )?;
    before["closedConflict"] = json!(
        db.execute(
            "UPDATE review_item SET status='resolved'
        WHERE kind='source_conflict' AND subject_key=? AND status='open'",
            [key]
        )? == 1
    );
    Ok(())
}

pub(super) fn current(db: &Connection, before: &Value) -> Result<Value> {
    let mut state = vec![];
    for row in before["ownership"].as_array().ok_or("missing snapshot")? {
        state.push(snapshot(db, row["pid"].as_i64().ok_or("missing pid")?)?);
    }
    Ok(json!(state))
}

pub(super) fn undo(db: &Connection, id: i64) -> Result<Value> {
    let (item, key, raw): (i64, String, String) = db.query_row(
        "SELECT i.id,i.subject_key,d.\"before\" FROM review_decision d JOIN review_item i
         ON d.item_id=i.id WHERE d.id=? AND d.status='applied' AND i.status='resolved'
         AND d.verdict='confirm' AND NOT EXISTS(SELECT 1 FROM review_decision n
         WHERE n.item_id=i.id AND n.id>d.id)",
        [id],
        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
    )?;
    let before: Value = serde_json::from_str(&raw)?;
    if current(db, &before)? != before["appliedOwnership"] {
        return Err("归属已变更，不能撤销".into());
    }
    if before["closedConflict"] == true
        && db.execute(
            "UPDATE review_item SET status='open'
        WHERE kind='source_conflict' AND subject_key=? AND status='resolved'
        AND NOT EXISTS(SELECT 1 FROM review_decision WHERE item_id=review_item.id AND id>?)",
            params![key, id],
        )? != 1
    {
        return Err("冲突已变更".into());
    }
    for row in before["ownership"].as_array().unwrap() {
        let pid = row["pid"].as_i64().unwrap();
        let old = &row["attribution"];
        if old.is_null() {
            db.execute("DELETE FROM work_attribution WHERE pid=?", [pid])?;
        } else {
            db.execute(
                "UPDATE work_attribution SET yid=?,main_artist_id=?,archive_society_id=?,
                p_link_state=? WHERE pid=?",
                params![
                    old["yid"].as_str(),
                    old["mainArtistId"].as_i64(),
                    old["archiveSocietyId"].as_i64(),
                    old["pLinkState"].as_str(),
                    pid
                ],
            )?;
        }
        db.execute("DELETE FROM work_participant WHERE pid=?", [pid])?;
        for member in row["participants"]
            .as_array()
            .ok_or("missing participants")?
        {
            db.execute(
                "INSERT INTO work_participant(pid,artist_id) VALUES(?,?)",
                [pid, member.as_i64().ok_or("invalid participant")?],
            )?;
        }
    }
    db.execute("UPDATE review_item SET status='open' WHERE id=?", [item])?;
    db.execute(
        "UPDATE review_decision SET status='undone' WHERE id=?",
        [id],
    )?;
    db.execute(
        "INSERT INTO review_decision(item_id,verdict,payload,supersedes)
        VALUES(?,'undo',?,?)",
        params![
            item,
            json!({"undoOf":id,"operator":"local"}).to_string(),
            id
        ],
    )?;
    Ok(json!({"undoOf":id,"status":"open","decisionId":db.last_insert_rowid()}))
}
