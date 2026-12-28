//! Persist manual decisions before beginning a new eligibility window.
//! Network waits never occupy the writer. The receipt rechecks identity,
//! manual version and the exact scheduled attempt inside one transaction.
use super::*;
use reqwest::blocking::Client;
use std::io::Read;
use std::time::Duration;

const DAY: i64 = 86_400_000;
fn interval(stage: i64) -> i64 {
    (30 * DAY) << stage.min(2)
}

fn record(db: &Connection, account: i64) -> Result<Value> {
    let (site, uid, state, version, plan): (String, String, String, i64, String) = db.query_row(
        "SELECT a.platform,a.account_uid,coalesce(c.state,'active'),coalesce(c.version,0),
            coalesce(c.plan,'{}') FROM account a LEFT JOIN account_check c
            ON c.account_id=a.id AND c.kind='homepage_probe' WHERE a.id=? AND a.status='active'",
        [account],
        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?)),
    )?;
    Ok(
        json!({"site":site,"uid":uid,"state":state,"version":version,
        "plan":serde_json::from_str::<Value>(&plan)?}),
    )
}

fn save(db: &Connection, account: i64, row: &Value) -> Result<()> {
    db.execute(
        "INSERT INTO account_check(account_id,kind,state,version,plan)
        VALUES(?,'homepage_probe',?,?,?) ON CONFLICT(account_id,kind) DO UPDATE SET
        state=excluded.state,version=excluded.version,plan=excluded.plan",
        (
            account,
            row["state"].as_str().unwrap(),
            row["version"].as_i64().unwrap(),
            row["plan"].to_string(),
        ),
    )?;
    if row["state"] != "disabled" {
        db.execute(
            "UPDATE account_fault SET state='resolved' WHERE account_id=?
            AND kind='homepage_404' AND state='open'",
            [account],
        )?;
    }
    Ok(())
}

pub(super) fn manual(writer: &Writer, account: i64, disable: bool) -> Result<Value> {
    let at = now();
    commit(writer, move |db| {
        let mut row = record(db, account)?;
        let state = if disable { "disabled" } else { "normal" };
        if row["state"] == state && (disable || !db.query_row(
            "SELECT EXISTS(SELECT 1 FROM account_fault WHERE account_id=? AND state='open')",
            [account], |r| r.get::<_,bool>(0))?) {
            return Ok(json!({"applied":false,"record":row}));
        }
        row["state"] = json!(state);
        row["version"] = json!(row["version"].as_i64().unwrap() + 1);
        if disable {
            row["plan"] = json!({"version":1,"anchorAt":at,"disabledAt":at,"stage":0,
                "nextDueAt":at+interval(0),"normalSince":0,"lastVerdict":"","pending":0});
        } else {
            row["plan"]["normalSince"] = json!(now());
            row["plan"]["nextDueAt"] = json!(0);
            row["plan"]["lastVerdict"] = json!("");
            row["plan"]["pending"] = json!(0);
        }
        save(db, account, &row)?;
        db.execute(
            "INSERT INTO account_action(account_id,action,at) VALUES(?,?,?)",
            (account, if disable { "disable" } else { "normal" }, at),
        )?;
        Ok(json!({"applied":true,"record":row}))
    })
}

fn inspect(uid: &str, route: &str) -> Result<(u16, i64, bool)> {
    let mut builder = Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(12))
        .redirect(reqwest::redirect::Policy::none())
        .retry(reqwest::retry::never());
    let (mode, port) = route
        .split_once(':')
        .ok_or("expected local:port or public:port")?;
    let port: u16 = port.parse()?;
    let origin = match mode {
        "local" => format!("http://127.0.0.1:{port}"),
        "public" => {
            builder = builder.proxy(reqwest::Proxy::https(format!("http://127.0.0.1:{port}"))?);
            "https://www.pixiv.net".to_string()
        }
        _ => return Err("invalid probe route".into()),
    };
    let client = builder.build()?;
    let fetch = |path: &str| -> Result<(u16, i64, String)> {
        let response = client.get(format!("{origin}{path}")).send()?;
        let code = response.status().as_u16();
        let retry = response
            .headers()
            .get("retry-after")
            .and_then(|h| h.to_str().ok())
            .and_then(|s| s.parse::<u32>().ok())
            .unwrap_or(0);
        if response.headers().contains_key("cf-mitigated") {
            return Ok((403, i64::from(retry) * 1000, String::new()));
        }
        let mut body = String::new();
        response.take(2_000_001).read_to_string(&mut body)?;
        if body.len() > 2_000_000 {
            return Err("profile too large".into());
        }
        Ok((code, i64::from(retry) * 1000, body))
    };
    let (code, retry, body) = fetch(&format!("/users/{uid}"))?;
    let lower = body.to_lowercase();
    if [
        "password",
        "maintenance",
        "captcha",
        "メンテナンス",
        "维护",
        "challenge",
        "unavailable",
    ]
    .iter()
    .any(|word| lower.contains(word))
    {
        return Ok((code, retry, false));
    }
    if code != 200 {
        return Ok((
            code,
            retry,
            matches!(code, 404 | 410) && body.trim().is_empty(),
        ));
    }
    let Some(head) = body.split_once("</head>").map(|p| p.0) else {
        return Ok((code, retry, false));
    };
    if head.contains("<!--") || head.contains("<script") {
        return Ok((code, retry, false));
    }
    let profile = head
        .split("<meta ")
        .skip(1)
        .filter_map(|s| s.split_once('>'))
        .map(|p| p.0)
        .find(|tag| tag.contains("name=\"preload-data\""))
        .and_then(|tag| tag.split_once("content=\""))
        .and_then(|(_, v)| v.split_once('"'))
        .and_then(|(v, _)| serde_json::from_str::<Value>(&v.replace("&quot;", "\"")).ok());
    let Some(data) = profile else {
        return Ok((code, retry, false));
    };
    let user = &data["user"];
    if ![
        &user[uid]["userId"],
        &user[uid]["id"],
        &user["id"],
        &user["userId"],
    ]
    .iter()
    .any(|v| v.as_str() == Some(uid) || v.as_u64().is_some_and(|n| n.to_string() == uid))
    {
        return Ok((code, retry, false));
    }
    let (status, retry, body) = fetch(&format!("/ajax/user/{uid}?full=1"))?;
    let response = serde_json::from_str::<Value>(&body).unwrap_or(Value::Null);
    let verified = response["error"] == false && response["body"]["userId"] == uid;
    Ok((status, retry, status == 200 && verified))
}

pub(super) fn probe(writer: &Writer, db: &Connection, account: i64, route: &str) -> Result<Value> {
    let before = record(db, account)?;
    let at = now();
    let plan = &before["plan"];
    if before["state"] == "normal"
        && at
            - plan["normalSince"]
                .as_i64()
                .ok_or("missing manual timestamp")?
            < DAY
    {
        return Ok(json!({"status":"cooldown"}));
    }
    if before["state"] != "disabled" || plan["nextDueAt"].as_i64().ok_or("missing deadline")? > at {
        return Ok(json!({"status":"not_due"}));
    }
    let uid = before["uid"].as_str().unwrap();
    if before["site"] != "P" || uid.parse::<u64>().unwrap_or(0) == 0 {
        return Err("unsupported homepage identity".into());
    }
    let (code, retry, verified) = match inspect(uid, route) {
        Ok(result) => result,
        Err(e) if e.is::<reqwest::Error>() || e.is::<std::io::Error>() => (0, 0, false),
        Err(e) => return Err(e),
    };
    commit(writer, move |db| {
        let mut row = record(db, account)?;
        if row != before {
            db.execute(
                "INSERT INTO fault_event(event_type,at,voided,detail)
                VALUES('voided_audit',?,1,?)",
                (
                    at,
                    json!({"accountId":account,
                    "fromVersion":before["version"],"currentVersion":row["version"]})
                    .to_string(),
                ),
            )?;
            return Ok(json!({"status":"voided"}));
        }
        let done = now();
        let verdict = if !verified {
            row["plan"]["nextDueAt"] = json!(done + retry.max(7 * DAY));
            row["plan"]["lastObservation"] = json!({"status":code,"at":at});
            "uncertain"
        } else if code == 200 {
            row["state"] = json!("active");
            row["version"] = json!(row["version"].as_i64().unwrap() + 1);
            row["plan"]["nextDueAt"] = json!(0);
            "success"
        } else {
            let plan = &mut row["plan"];
            let stage = plan["stage"].as_i64().ok_or("missing stage")?;
            let days = (done - plan["disabledAt"].as_i64().ok_or("missing anchor")?) / DAY;
            let next = if done - plan["nextDueAt"].as_i64().unwrap() >= interval(stage) {
                if days < 90 { 1 } else { 2 + (days - 90) / 120 }
            } else {
                stage + 1
            };
            plan["stage"] = json!(next);
            plan["anchorAt"] = json!(done);
            plan["nextDueAt"] = json!(done + interval(next));
            "still_not_recovered"
        };
        row["plan"]["lastVerdict"] = json!(verdict);
        save(db, account, &row)?;
        Ok(json!({"status":verdict,"record":row}))
    })
}

// Reuse the normal catalog scheduler: only this account needs full history
// on its next run. Archiving and manual disable are independent decisions.
pub(super) fn archived(
    writer: &Writer,
    db: &Connection,
    account: i64,
    route: &str,
) -> Result<Value> {
    use rusqlite::OptionalExtension;
    let candidate = move |db: &Connection| {
        db.query_row(
            "SELECT a.artist_id,a.account_uid,coalesce(c.version,0),
            (SELECT max(id) FROM identity_event WHERE subject='account:'||a.id)
            FROM account a JOIN artist ar ON ar.id=a.artist_id
            LEFT JOIN account_check c ON c.account_id=a.id AND c.kind='homepage_probe'
            WHERE a.id=? AND a.platform='P' AND a.status='archived'
            AND coalesce(c.state,'active')<>'disabled'
            AND NOT EXISTS(SELECT 1 FROM account b WHERE b.platform=a.platform
                AND b.account_uid=a.account_uid AND b.id<>a.id)",
            [account],
            |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, i64>(2)?,
                    r.get::<_, Option<i64>>(3)?,
                ))
            },
        )
        .optional()
    };
    let Some(snapshot) = candidate(db)? else {
        return Ok(json!({"status":"ineligible"}));
    };
    let uid = &snapshot.1;
    if uid.parse::<u64>().unwrap_or(0) == 0 || !uid.bytes().all(|b| b.is_ascii_digit()) {
        return Err("unsupported homepage identity".into());
    }
    if !matches!(inspect(uid, route)?, (200, _, true)) {
        return Ok(json!({"status":"unconfirmed"}));
    }
    commit(writer, move |db| {
        let artist = snapshot.0;
        if candidate(db)? != Some(snapshot) {
            return Ok(json!({"status":"voided"}));
        }
        db.execute(
            "UPDATE account SET status='active',first_full_done=0 WHERE id=?",
            [account],
        )?;
        db.execute("UPDATE artist SET status='confirmed' WHERE id=?", [artist])?;
        db.execute(
            "INSERT OR IGNORE INTO artist_fetch_scope(artist_id) VALUES(?)",
            [artist],
        )?;
        db.execute(
            "INSERT INTO identity_event(kind,subject,detail)
            VALUES('archive_recovered',?,'full_history')",
            [format!("account:{account}")],
        )?;
        Ok(json!({"status":"restored","artist":artist,"account":account}))
    })
}
