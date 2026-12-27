//! The read connection takes one WAL snapshot. Only the ephemeral session
//! envelope is handed back to the writer, never a table scan or network call.
use super::{Connection, Result, Value, Writer, commit, json, rows};
use rusqlite::OptionalExtension;

const IMPORTANT: [&str; 5] = ["A02", "A01", "A15", "A09", "G499"];

fn rank(code: &str) -> usize {
    IMPORTANT
        .iter()
        .position(|v| *v == code)
        .unwrap_or(IMPORTANT.len())
}

fn group(cards: &mut Vec<Value>, code: &str, title: &str, items: Vec<Value>) {
    if items.is_empty() {
        return;
    }
    let zone = if rank(code) < IMPORTANT.len() {
        "important"
    } else {
        "normal"
    };
    cards.push(json!({"code":code,"key":code,"title":title,"zone":zone,
        "count":items.len(),"items":items,"resolved":false,"unread":true}))
}

fn snapshot(db: &Connection, previous: &[Value]) -> Result<(Vec<Value>, &'static str)> {
    let mut out = Vec::new();
    group(&mut out,"A02","登录已失效，需要重新登录",rows(db,
        "SELECT json_object('id',upper(platform),'platform',upper(platform),'lastAt',max(checked_at))
         FROM platform_account a JOIN gallery_account_health h ON h.account_id=a.id
         WHERE a.status='active' AND upper(platform) IN ('P','D') AND login_state='lapsed'
         GROUP BY upper(platform)",[])?);
    let watched: Vec<_> = previous
        .iter()
        .filter(|v| v["code"] == "A01")
        .flat_map(items)
        .map(|v| &v["id"])
        .collect();
    let mut states=rows(db,"WITH artists AS (
        SELECT artist_id FROM artist_selection UNION SELECT artist_id FROM similarity_round WHERE status='running'
        UNION SELECT value FROM json_each(?)
    ), facts AS (SELECT artist_id,
        EXISTS(SELECT 1 FROM artist_selection s WHERE s.artist_id=a.artist_id) selected,
        EXISTS(SELECT 1 FROM similarity_round r WHERE r.artist_id=a.artist_id AND r.status='running') running,
        EXISTS(SELECT 1 FROM similarity_pair p WHERE p.artist_id=a.artist_id AND p.pair_state='failed') failed,
        EXISTS(SELECT 1 FROM crawl_work w WHERE w.artist_id=a.artist_id
                AND (w.release_state='gate_pending' OR (w.release_state='partial_released'
                AND NOT EXISTS(SELECT 1 FROM similarity_round r WHERE r.artist_id=a.artist_id
                    AND r.related_round_id=w.round_id AND r.status='completed')))) partial,
        (SELECT id FROM similarity_round r WHERE r.artist_id=a.artist_id AND status='completed'
         AND completed_seq IS NOT NULL AND completed_at IS NOT NULL ORDER BY completed_seq DESC LIMIT 1) last
        FROM artists a)
        SELECT json_object('id',artist_id,'selected',selected,'running',running,
            'state',CASE WHEN failed THEN 'failed' WHEN running THEN 'running'
             WHEN partial OR last IS NULL THEN 'pending' ELSE 'completed' END,
            'roundId',last,'reordered',coalesce((SELECT reordered FROM similarity_round WHERE id=last),0))
        FROM facts",[serde_json::to_string(&watched)?])?;
    let mut color = "empty";
    for item in &mut states {
        if item["selected"] == 1 && color != "red" {
            color = if item["state"] == "completed" {
                "green"
            } else {
                "red"
            };
        }
        item["title"] = json!(match item["state"].as_str() {
            Some("completed") if item["reordered"] == 1 => "相似度检索完成，瀑布流顺序已重排",
            Some("completed") => "相似度检索完成",
            Some("failed") => "相似度检索待重试",
            Some("running") => "相似度检索中",
            _ => "相似度待检索",
        });
    }
    // A completed round is shown only when this run actually observed it.
    group(&mut out, "A01", "相似度检索", states);
    group(
        &mut out,
        "A15",
        "历史标记点计算部分失败",
        rows(
            db,
            "SELECT json_object('id',artist_id||':'||platform,'artistId',artist_id,
        'platform',platform,'state',status) FROM dpy_target t WHERE status IN ('partial','failed')
        AND EXISTS(SELECT 1 FROM artist a WHERE a.id=t.artist_id)
        AND NOT EXISTS(SELECT 1 FROM dpy_target n WHERE n.artist_id=t.artist_id
         AND n.platform=t.platform
         AND (n.decision_seq,n.computation_id)>(t.decision_seq,t.computation_id))",
            [],
        )?,
    );
    group(
        &mut out,
        "A03",
        "有待处理的注销账号",
        rows(
            db,
            "SELECT json_object('id',id,'artistId',artist_id,'platform',platform,'uid',account_uid,
        'displayName',display_name) FROM account WHERE status='pending_archive' ORDER BY id DESC",
            [],
        )?,
    );
    group(
        &mut out,
        "A04",
        "账号关联待确认",
        rows(
            db,
            "SELECT json_object('id',id,'artistId',artist_id,'platform',platform,'uid',account_uid,
        'displayName',display_name,'evidence',json(evidence))
        FROM binding_candidate WHERE status='pending' ORDER BY id DESC",
            [],
        )?,
    );
    group(&mut out,"A06","可疑图片待审核",rows(db,
        "SELECT json_object('id',id,'workId',work_id,'artistId',artist_id,'page',page_key,'reason',reason)
        FROM restore_pending WHERE status='pending'",[])?);
    group(&mut out,"G174","账号主页故障待处理",rows(db,
        "SELECT json_object('id',f.id,'accountId',f.account_id,'artistId',a.artist_id,'uid',a.account_uid,'platform',a.platform,
        'kind',f.kind,'occurrences',count(e.id),
        'lastAt',max(at)) FROM account_fault f LEFT JOIN account a ON a.id=f.account_id LEFT JOIN fault_event e
        ON f.id=e.account_fault_id AND voided=0 AND event_type='404' WHERE state='open' GROUP BY f.id",[])?);
    let (important, normal) = super::moderation::pending(db)?.into_iter().partition(|v| {
        matches!(
            v["kind"].as_str(),
            Some("source_conflict" | "work_owner_pending")
        )
    });
    group(&mut out, "G499", "作品归属／来源冲突待核", important);
    group(&mut out, "S10-2", "人工审核待办", normal);
    group(&mut out,"B04","抓取失败",rows(db,
        "WITH failures AS (
         SELECT t.id task,t.artist_id artist,t.status state,e.ts,
           coalesce(json_extract(e.detail_json,'$.type'),json_extract(e.detail_json,'$.reason'),'unknown') reason
         FROM crawl_task t JOIN crawl_task_event e ON e.task_id=t.id
         WHERE t.status<>'done' AND e.kind='failure' AND NOT EXISTS(
             SELECT 1 FROM crawl_task_event r WHERE r.task_id=t.id AND r.kind='recovery' AND r.id>e.id)
        ), ranked AS (SELECT *,count(*) OVER(PARTITION BY artist,reason) n,
          row_number() OVER(PARTITION BY artist,reason ORDER BY ts DESC,task DESC) rn FROM failures)
        SELECT json_object('id',artist||':'||reason,'taskId',task,'artistId',artist,'state',state,
            'reason',reason,'occurrences',n,'lastAt',ts) FROM ranked WHERE rn=1
        UNION ALL SELECT json_object('id','task:'||id,'taskId',id,'artistId',artist_id,
            'state',status,'occurrences',fail_count,'lastAt',updated_at) FROM crawl_task t
        WHERE status IN ('failed_retryable','failed_terminal') AND NOT EXISTS(
            SELECT 1 FROM crawl_task_event e WHERE e.task_id=t.id AND e.kind IN ('failure','recovery'))",[])?);
    group(&mut out,"C04","下载等待网络恢复",rows(db,
        "SELECT json_object('id',work_id||':'||page_index,'state',status,'occurrences',attempts)
        FROM download_task WHERE status='failed' AND (last_error IN ('download_connection','download_timeout',
        'download_idle_timeout','download_read_failed','download_http_connection','download_http_timeout')
        OR last_error GLOB 'download_http_2[0-9][0-9]')",[])?);
    let (failed,unconfirmed)=rows(db,
        "SELECT json_object('id',id,'batchId',batch_id,'state',status,'reason',failure_reason)
        FROM misc_search_image WHERE status IN ('failed','conflict','no_match') ORDER BY updated_at DESC",[])?
        .into_iter().partition(|v|v["state"]=="failed");
    group(
        &mut out,
        "misc_search_source_failed",
        "杂图反查来源失败",
        failed,
    );
    group(
        &mut out,
        "misc_search_no_evidence",
        "杂图反查待核实",
        unconfirmed,
    );
    Ok((out, color))
}

fn items(card: &Value) -> &[Value] {
    card["items"]
        .as_array()
        .map(Vec::as_slice)
        .unwrap_or_default()
}

// @state-holder temp.review_feed lives for this Writer session only. Keep
// card order across refreshes. Resolved rows never modify business evidence.
fn merge(
    mut cards: Vec<Value>,
    mut live: Vec<Value>,
    visible: &[&str],
    clear: Option<&str>,
) -> Vec<Value> {
    if let Some(group) = live.iter_mut().find(|v| v["code"] == "A01") {
        let old = cards.iter().find(|v| v["code"] == "A01");
        let fresh = group["items"].as_array_mut().unwrap();
        fresh.retain(|v| {
            v["state"] != "completed"
                || old.is_some_and(|g| items(g).iter().any(|i| i["id"] == v["id"]))
        });
        group["count"] = json!(fresh.len());
        live.retain(|v| v["count"] != 0);
    }
    for card in &mut cards {
        let old = items(card);
        let Some(index) = live.iter().position(|v| v["key"] == card["key"]) else {
            if card["resolved"] != true {
                card["resolved"] = json!(true);
                card["unread"] = json!(true);
                card["count"] = json!(0);
                card["items"] = json!([]);
            }
            continue;
        };
        let mut next = live.remove(index);
        let changed = items(&next).iter().any(|n| {
            !old.iter().any(|o| {
                n["id"] == o["id"]
                    && n["state"] == o["state"]
                    && n["lastVerdict"] == o["lastVerdict"]
            })
        });
        next["unread"] = json!(changed || card["unread"] == true);
        *card = next;
    }
    live.append(&mut cards);
    for card in &mut live {
        if card["code"] == "A01" && items(card).iter().all(|v| v["state"] == "completed") {
            card["resolved"] = json!(true);
        }
        if visible.contains(&card["key"].as_str().unwrap()) {
            card["unread"] = json!(false);
        }
    }
    live.retain(|c| c["resolved"] != true || !(clear == Some("all") || clear == c["key"].as_str()));
    live.sort_by_key(|c| rank(c["code"].as_str().unwrap()));
    live
}

pub(super) fn read(
    writer: &Writer,
    db: &Connection,
    visible: &[&str],
    clear: Option<&str>,
) -> Result<Value> {
    let old: Option<String> = commit(writer, |db| {
        db.execute_batch(
            "CREATE TEMP TABLE IF NOT EXISTS review_feed(id INTEGER PRIMARY KEY,cards TEXT)",
        )?;
        Ok(db
            .query_row("SELECT cards FROM temp.review_feed WHERE id=1", [], |r| {
                r.get(0)
            })
            .optional()?)
    })?;
    let previous: Vec<Value> = old
        .as_deref()
        .map(serde_json::from_str)
        .transpose()?
        .unwrap_or_default();
    let tx = db.unchecked_transaction()?;
    let (live, similarity) = snapshot(&tx, &previous)?;
    tx.commit()?;
    let cards = merge(previous, live, visible, clear);
    let raw = serde_json::to_string(&cards)?;
    if old.as_ref() != Some(&raw) {
        commit(writer, move |db| {
            if db.execute(
                "INSERT INTO temp.review_feed VALUES(1,?)
                ON CONFLICT(id) DO UPDATE SET cards=excluded.cards WHERE cards IS ?",
                rusqlite::params![raw, old],
            )? != 1
            {
                return Err("通知已更新，请刷新".into());
            }
            Ok(())
        })?;
    }
    let unread = cards.iter().filter(|v| v["unread"] == true).count();
    Ok(json!({"cards":cards,"unread":unread,"similarity":similarity}))
}

// Positive selection only. Messages, request URLs, actor IDs, paths, raw
// details and arbitrary exception strings cannot enter this diagnostic bundle.
pub(super) fn diagnostics(db: &Connection) -> Result<Value> {
    let errors = rows(
        db,
        "SELECT json_object('ts',ts,'category',category,'level',lower(level))
        FROM log_entry WHERE lower(level) IN ('error','warn','warning','fatal')
        ORDER BY ts DESC LIMIT 200",
        [],
    )?;
    let tasks = rows(
        db,
        "SELECT json_object('status',status,'count',count(*),'failures',sum(fail_count))
        FROM crawl_task GROUP BY status",
        [],
    )?;
    let requests=rows(db,"SELECT json_object('ts',ts,'kind',kind,'taskId',task_id,
        'http',CASE WHEN json_valid(detail_json) THEN CASE WHEN json_extract(detail_json,'$.result')
         GLOB 'http_[1-5][0-9][0-9]' THEN cast(substr(json_extract(detail_json,'$.result'),6) AS INTEGER) END END)
        FROM crawl_task_event WHERE kind IN ('native_http','failure','recovery') ORDER BY id DESC LIMIT 200",[])?;
    Ok(json!({"errors":errors,"tasks":tasks,"requests":requests}))
}
