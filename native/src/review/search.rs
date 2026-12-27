use super::{
    Connection, Result, Value, Writer, commit, files, json, misc, now,
    protocol::{SOURCES, Transport},
};
use rusqlite::params;
use std::{path::Path, time::Duration};

fn queryable(row: &Value) -> bool {
    row["rel"] == row["evidence"]["representative"]
        && row["reason"] != "invalid_image"
        && matches!(row["status"].as_str(), Some("pending" | "failed"))
}

fn save(
    writer: &Writer,
    row: &Value,
    state: &str,
    reason: Option<&str>,
    evidence: &Value,
    rel: &str,
) -> Result<()> {
    let id = row["id"].as_i64().unwrap();
    let hash = row["sha256"].as_str().unwrap().to_owned();
    let state = state.to_owned();
    let reason = reason.map(str::to_owned);
    let evidence = evidence.clone();
    let rel = rel.to_owned();
    let hit = if state == "verified" {
        evidence["attempts"]
            .as_array()
            .and_then(|a| a.iter().find(|v| v["verdict"] == "verified"))
            .cloned()
            .ok_or("missing proof")?
    } else {
        Value::Null
    };
    commit(writer, move |db| {
        if db.execute("UPDATE misc_search_image SET status=?,failure_reason=?,evidence=?,
            verified_source_id=?,verified_artist_id=?,verified_artist_name=?,original_url=?,rel_path=?,updated_at=?
            WHERE id=? AND content_sha256=?",
            params![state,reason,evidence.to_string(),hit["sourceId"].as_str(),hit["hit"]["artistId"].as_str(),
                hit["hit"]["artistName"].as_str(),hit["hit"]["originalUrl"].as_str(),rel,now(),id,hash])?!=1{
            return Err("stale image".into())
        }
        Ok(())
    })
}

fn attempts(evidence: &Value) -> &[Value] {
    evidence["attempts"]
        .as_array()
        .map(Vec::as_slice)
        .unwrap_or_default()
}

fn outcome(evidence: &Value) -> (&'static str, Option<&'static str>) {
    let list = attempts(evidence);
    if list.iter().any(|v| v["verdict"] == "conflict") {
        return ("conflict", Some("author_conflict"));
    }
    if list.iter().any(|v| v["verdict"] == "verified") {
        return ("verified", None);
    }
    if list.len() != SOURCES.len()
        || list
            .iter()
            .zip(SOURCES)
            .any(|(v, s)| v["status"] != "ok" || v["sourceId"] != s)
    {
        return ("failed", Some("source_failed"));
    }
    if list
        .iter()
        .any(|v| v["verdict"] != "none" || v["candidates"] != json!([]))
    {
        return ("no_match", Some("unverified_candidates"));
    }
    ("no_match", Some("empty"))
}

fn query(
    writer: &Writer,
    transport: &Transport,
    row: &Value,
    data: &[u8],
    deadlines: &mut [i64; 3],
) -> Result<Value> {
    let mut evidence = row["evidence"].clone();
    let mut list = attempts(&evidence).to_vec();
    let rel = row["rel"].as_str().unwrap();
    for (index, source) in SOURCES.iter().enumerate() {
        if list.iter().any(|v| v["verdict"] == "verified") {
            break;
        }
        if list.get(index).is_some_and(|v| v["status"] == "ok") {
            continue;
        }
        let delay = deadlines[index] - now();
        let item = if delay > 1000 {
            if list.get(index).is_some_and(|v| v["reason"] == "quota") {
                continue;
            }
            json!({"sourceId":source,"status":"skipped","reason":"cooldown","until":deadlines[index]})
        } else {
            if delay > 0 {
                std::thread::sleep(Duration::from_millis(delay as u64))
            }
            let response = transport.query(source, data);
            deadlines[index] = now()
                + if response["reason"] == "quota" {
                    60_000
                } else {
                    1_000
                };
            response
        };
        if index < list.len() {
            list[index] = item
        } else {
            list.push(item)
        }
        let reason = if list[index]["verdict"] == "verified" {
            "stopped_after_verified"
        } else {
            "pending"
        };
        evidence["attempts"] = json!(list);
        evidence["notQueried"] = json!(
            SOURCES[list.len().min(SOURCES.len())..]
                .iter()
                .map(|s| json!({"sourceId":s,"reason":reason}))
                .collect::<Vec<_>>()
        );
        save(writer, row, "pending", None, &evidence, rel)?;
    }
    Ok(evidence)
}

fn settle(writer: &Writer, dir: &Path, row: &Value, proof: &Value, leader: bool) -> Result<()> {
    let rel = row["rel"].as_str().unwrap();
    let hash = row["sha256"].as_str().unwrap();
    let (status, reason) = outcome(proof);
    let mut evidence = row["evidence"].clone();
    evidence["attempts"] = proof["attempts"].clone();
    evidence["notQueried"] = proof["notQueried"].clone();
    evidence["queriedDirectly"] = json!(leader);
    if reason == Some("empty") && evidence["same"] == true {
        // Durable intent precedes the no-replace move. Interrupted settlement
        // can recognize a missing source by the destination's saved digest.
        save(writer, row, "pending", Some("moving"), &evidence, rel)?;
        return match files::move_empty(dir, rel, hash) {
            Ok(path) => save(writer, row, status, reason, &evidence, &path),
            Err(_) => save(writer, row, "failed", Some("move_blocked"), &evidence, rel),
        };
    }
    if !files::bytes(dir, rel.as_ref()).is_ok_and(|v| files::digest(&v) == hash) {
        return save(
            writer,
            row,
            "failed",
            Some("changed_or_missing"),
            &row["evidence"],
            rel,
        );
    }
    if leader || status == "failed" {
        save(writer, row, status, reason, &evidence, rel)
    } else {
        save(
            writer,
            row,
            "no_match",
            Some("representative_only"),
            &evidence,
            rel,
        )
    }
}

pub(super) fn advance(
    writer: &Writer,
    db: &Connection,
    id: i64,
    endpoint: &str,
    limit: usize,
) -> Result<Value> {
    if !(1..=100).contains(&limit) {
        return Err("invalid representative limit".into());
    }
    let dir = files::directory(&misc::root(db, id)?)?;
    let transport = Transport::local(endpoint)?;
    let items = misc::records(db, id)?;
    let mut deadlines = [0; 3];
    for (index, source) in SOURCES.iter().enumerate() {
        deadlines[index] = db.query_row(
            "SELECT coalesce(max(json_extract(a.value,'$.at')+
            CASE json_extract(a.value,'$.reason') WHEN 'quota' THEN 60000 ELSE 1000 END),0)
            FROM misc_search_image i,json_each(i.evidence,'$.attempts') a
            WHERE i.updated_at>? AND json_extract(a.value,'$.sourceId')=?",
            params![now() - 60_000, source],
            |r| r.get(0),
        )?;
    }
    for row in &items {
        if row["reason"] == "moving" || row["reason"] == "move_blocked" {
            settle(
                writer,
                &dir,
                row,
                &row["evidence"],
                row["evidence"]["queriedDirectly"] == true,
            )?;
        }
    }
    for row in items
        .iter()
        .filter(|v| queryable(v) && v["reason"] != "moving" && v["reason"] != "move_blocked")
        .take(limit)
    {
        let rel = row["rel"].as_str().unwrap();
        let Ok(data) = files::bytes(&dir, rel.as_ref()) else {
            save(
                writer,
                row,
                "failed",
                Some("file_missing"),
                &row["evidence"],
                rel,
            )?;
            continue;
        };
        if row["sha256"] != files::digest(&data) {
            save(
                writer,
                row,
                "failed",
                Some("changed_or_missing"),
                &row["evidence"],
                rel,
            )?;
            continue;
        }
        let proof = query(writer, &transport, row, &data, &mut deadlines)?;
        for other in &items {
            if other["id"] != row["id"]
                && other["evidence"]["representative"] == rel
                && other["evidence"]["representativeHash"] == row["sha256"]
                && matches!(other["status"].as_str(), Some("pending" | "failed"))
                && other["reason"] != "moving"
                && other["reason"] != "move_blocked"
            {
                settle(writer, &dir, other, &proof, false)?;
            }
        }
        settle(writer, &dir, row, &proof, true)?;
    }
    misc::batch(db, id)
}
