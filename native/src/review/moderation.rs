use super::{attribution, Connection, Result, Value, Writer, commit, json, now, rows};
use rusqlite::{OptionalExtension, params};

pub(super) fn pending(db: &Connection) -> Result<Vec<Value>> {
    rows(
        db,
        "SELECT json_object('id',id,'kind',kind,'subjectKey',subject_key,'note',note,
        'evidence',json(evidence),'lastVerdict',(SELECT verdict FROM review_decision
        WHERE item_id=review_item.id AND status='applied' ORDER BY id DESC LIMIT 1))
        FROM review_item WHERE status='open' ORDER BY id DESC",
        [],
    )
}

pub(super) fn decide(db: &Connection, id: i64, action: &str, mut payload: Value) -> Result<Value> {
    let (kind, key, raw): (String, String, String) = db.query_row(
        "SELECT kind,subject_key,evidence FROM review_item WHERE id=? AND status='open'",
        [id],
        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
    )?;
    let evidence: Vec<Value> = serde_json::from_str(&raw)?;
    let mut before = json!({"itemStatus":"open"});
    if !payload.is_object() {
        return Err("invalid decision payload".into());
    }
    let verdict = match action {
        "defer" => "pause",
        "reject" => "reject",
        "confirm" => {
            match kind.as_str() {
                "source_link" => attribution::link(db,&key,&evidence,&payload,&mut before)?,
                "society_tag_conflict" => attribution::society(db,&key,&evidence,&payload,&mut before)?,
                "source_conflict" if !evidence.is_empty() => {}
                "work_owner_pending" | "work_coop" => {
                    if kind == "work_owner_pending"
                        && !evidence.iter().any(|e| {
                            (e.get("type").is_none() || e["type"] == "source")
                                && ["sourceId", "authorUid"]
                                    .iter()
                                    .any(|k| e[*k].as_str().is_some_and(|s| !s.trim().is_empty()))
                        })
                    {
                        return Err("missing source evidence".into());
                    }
                    let pid = key.parse::<i64>()?;
                    attribution::allowed(db,pid)?;
                    let artist = payload["mainArtistId"]
                        .as_i64()
                        .ok_or("mainArtistId required")?;
                    before["ownership"]=attribution::capture(db,&[pid])?;
                    let mut participants = match payload.get("participants") {
                        None => vec![],
                        Some(v) => serde_json::from_value::<Vec<i64>>(v.clone())?,
                    };
                    participants.push(artist);
                    for member in participants {
                        db.query_row("SELECT 1 FROM artist WHERE id=?", [member], |_| Ok(()))?;
                        db.execute("INSERT INTO work_participant(pid,artist_id) VALUES(?,?) ON CONFLICT DO NOTHING",[pid,member])?;
                    }
                    db.execute(
                        "INSERT INTO work_attribution(pid,main_artist_id) VALUES(?,?)
                        ON CONFLICT(pid) DO UPDATE SET main_artist_id=excluded.main_artist_id",
                        [pid, artist],
                    )?;
                }
                _ => return Err("需专项核实，不能直接确认".into()),
            }
            "confirm"
        }
        _ => return Err("invalid verdict".into()),
    };
    let status = if verdict == "pause" {
        "open"
    } else {
        "resolved"
    };
    db.execute(
        "UPDATE review_item SET status=? WHERE id=?",
        params![status, id],
    )?;
    let reversible=before.get("ownership").is_some();
    if reversible {
        before["appliedOwnership"]=attribution::current(db,&before)?;
    }
    payload["operator"] = json!("local");
    db.execute("INSERT INTO review_decision(item_id,verdict,payload,\"before\",supersedes)
        VALUES(?1,?2,?3,?4,(SELECT max(id) FROM review_decision WHERE item_id=?1 AND status='applied'))",
        params![id,verdict,payload.to_string(),before.to_string()])?;
    let decision=db.last_insert_rowid();
    let mut receipt=json!({"id":id,"decisionId":decision,"status":status,"verdict":verdict});
    if reversible { receipt["undo"]=json!(["review","undo",decision.to_string()]); }
    Ok(receipt)
}

fn decision(action: &str) -> Result<bool> {
    match action {
        "confirm" => Ok(true),
        "reject" => Ok(false),
        _ => Err("invalid decision".into()),
    }
}

pub(super) fn archive(writer: &Writer, id: i64, action: &str) -> Result<Value> {
    let archive = decision(action)?;
    commit(writer, move |db| {
        let status = if archive { "archived" } else { "active" };
        let artist: i64 = db.query_row(
            "UPDATE account SET status=? WHERE id=? AND status='pending_archive'
            RETURNING artist_id",
            params![status, id],
            |r| r.get(0),
        )?;
        if archive
            && !db.query_row(
                "SELECT EXISTS(SELECT 1 FROM account WHERE artist_id=? AND status<>'archived')",
                [artist],
                |r| r.get::<_, bool>(0),
            )?
        {
            db.execute(
                "UPDATE artist SET status='pending_identity' WHERE id=?",
                [artist],
            )?;
            db.execute("DELETE FROM artist_fetch_scope WHERE artist_id=?", [artist])?;
        }
        db.execute(
            "INSERT INTO identity_event(kind,subject,detail) VALUES('archive_review',?,?)",
            params![format!("account:{id}"), status],
        )?;
        Ok(json!({"id":id,"status":status}))
    })
}

pub(super) fn binding(writer: &Writer, id: i64, action: &str) -> Result<Value> {
    let split = action == "split";
    let confirm = !split && decision(action)?;
    let mut receipt = commit(writer, move |db| {
        let status = if confirm { "confirmed" } else { "denied" };
        let (artist, site, uid): (i64, String, String) = db.query_row(
            "UPDATE binding_candidate SET status=? WHERE id=? AND status='pending'
            RETURNING artist_id,platform,account_uid",
            params![status, id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )?;
        let (account, owner) = if confirm || split {
            crate::identities::registered(&site)?;
            if uid.trim().is_empty()
                || db.query_row(
                    "SELECT EXISTS(SELECT 1 FROM account WHERE upper(platform)=upper(?)
                AND (account_uid=? OR (artist_id=? AND status<>'archived')))",
                    params![site, uid, (!split).then_some(artist)],
                    |r| r.get::<_, bool>(0),
                )?
            {
                return Err("账号已关联或同站身份冲突".into());
            }
            let owner = if split {
                let name: String = db.query_row(
                    "SELECT trim(display_name) FROM binding_candidate WHERE id=?",
                    [id],
                    |r| r.get(0),
                )?;
                if name.is_empty() || db.query_row(
                    "SELECT EXISTS(SELECT 1 FROM society_account WHERE platform=? AND account_uid=?)",
                    params![site,uid], |r| r.get::<_,bool>(0))? {
                    return Err("缺少个人身份或账号属于社团".into());
                }
                db.execute("INSERT INTO artist(status) VALUES('confirmed')", [])?;
                let owner = db.last_insert_rowid();
                db.execute(
                    "INSERT INTO artist_name(artist_id,name,kind,source) VALUES(?,?,'current',?)",
                    params![owner, name, site],
                )?;
                let select_only: bool = db.query_row(
                    "SELECT EXISTS(SELECT 1 FROM ui_pref WHERE key='import_select_only_new_artist' AND value='true')",
                    [], |r| r.get(0))?;
                if select_only {
                    db.execute("DELETE FROM artist_selection", [])?;
                    db.execute("INSERT INTO artist_selection(artist_id) VALUES(?)", [owner])?;
                }
                owner
            } else {
                artist
            };
            let account: i64 = db.query_row(
                "INSERT INTO account(artist_id,platform,account_uid,display_name,binding_evidence)
                SELECT ?1,platform,account_uid,display_name,evidence FROM binding_candidate
                WHERE id=?2 AND EXISTS(SELECT 1 FROM artist WHERE id=artist_id) RETURNING id",
                [owner, id],
                |r| r.get(0),
            )?;
            if confirm {
                db.execute("UPDATE artist SET status='confirmed' WHERE id=?", [owner])?;
            }
            db.execute(
                "INSERT OR IGNORE INTO artist_fetch_scope(artist_id) VALUES(?)",
                [owner],
            )?;
            (Some(account), Some(owner))
        } else {
            (None, None)
        };
        db.execute(
            "INSERT INTO identity_event(kind,subject,detail) VALUES('binding_review',?,?)",
            params![
                format!("candidate:{id}"),
                if split { "split" } else { status }
            ],
        )?;
        let mut receipt = json!({"id":id,"status":status,"accountId":account,"artistId":owner});
        if let Some(artist) = owner {
            receipt["displayName"] = json!(crate::catalog::Policy::read(db)?.display_name(db,artist)?);
        }
        Ok(receipt)
    })?;
    if split {
        let artist = receipt["artistId"].as_i64().ok_or("missing artist")?;
        let name = receipt["displayName"].as_str().ok_or("missing name")?;
        match crate::download::folders::create(writer, artist, name) {
            Ok(folder) => receipt["folder"] = json!(folder),
            Err(error) => receipt["folderWarning"] = json!(format!("身份已保存，目录未创建 {error}")),
        }
    }
    Ok(receipt)
}

fn missing(db: &Connection, artist: i64) -> Result<Vec<String>> {
    db.query_row("SELECT 1 FROM artist WHERE id=?", [artist], |_| Ok(()))?;
    let mut q = db.prepare(
        "SELECT source FROM source_priority WHERE dimension='image' AND source IN ('Y','P','D')
        AND NOT EXISTS(SELECT 1 FROM account WHERE artist_id=? AND upper(platform)=source)
        ORDER BY position",
    )?;
    Ok(q.query_map([artist], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?)
}

fn snoozed(db: &Connection, artist: i64, site: &str) -> Result<(i64, i64)> {
    Ok(db
        .query_row(
            "SELECT snooze_count,until_at FROM source_reminder_snooze
        WHERE artist_id=? AND platform=?",
            params![artist, site],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?
        .unwrap_or_default())
}

pub(super) fn reminders(db: &Connection, artist: i64) -> Result<Value> {
    let at = now();
    let mut due = None;
    let mut items = vec![];
    for site in missing(db, artist)? {
        let (_, until) = snoozed(db, artist, &site)?;
        if until <= at {
            items.push(json!({"platform":site}))
        } else {
            due = Some(due.unwrap_or(i64::MAX).min(until - at))
        }
    }
    Ok(json!({"items":items,"nextDueInMs":due}))
}

pub(super) fn snooze(writer: &Writer, artist: i64, site: &str) -> Result<Value> {
    let site = site.to_owned();
    commit(writer, move |db| {
        if !missing(db, artist)?.contains(&site) {
            return Err("not a missing source".into());
        }
        let (count, until) = snoozed(db, artist, &site)?;
        let at = now();
        if until > at {
            return Ok(json!({"count":count,"until":until}));
        }
        let months = match count {
            0 => 1,
            1 => 2,
            _ => 4,
        };
        let next: i64 = db.query_row(
            "SELECT unixepoch(?1/1000,'unixepoch','localtime',
                '+'||?2||' months','floor','utc')*1000+?1%1000",
            [at, months],
            |r| r.get(0),
        )?;
        db.execute(
            "INSERT INTO source_reminder_snooze(artist_id,platform,snooze_count,until_at)
            VALUES(?,?,?,?) ON CONFLICT(artist_id,platform) DO UPDATE SET
            snooze_count=excluded.snooze_count,until_at=excluded.until_at",
            params![artist, site, count + 1, next],
        )?;
        Ok(json!({"count":count+1,"until":next}))
    })
}
