//! Only cross-platform similarity hits are eligible for automatic visual review.
use super::{
    Page, Pair,
    round::{commit, cover, now},
    strong,
};
use crate::{Result, storage::Writer};
use rusqlite::{Connection, params};
use std::collections::{HashMap, HashSet};

fn platforms(db: &Connection, p: &Page) -> Result<HashSet<String>> {
    let mut query = db.prepare_cached(
        "WITH scoped AS (
        SELECT s.source,s.status,EXISTS(SELECT 1 FROM work_version v WHERE v.work_id=s.work_id
            AND v.source=s.source AND v.source_pid=s.source_pid AND v.page_key IS ?2) AS own
        FROM work_source s WHERE s.work_id=?1)
        SELECT source FROM scoped WHERE status!='unavailable_confirmed'
        AND (own OR NOT EXISTS(SELECT 1 FROM scoped WHERE own))",
    )?;
    Ok(query
        .query_map(params![p.0, p.1], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?)
}

fn disjoint(a: &HashSet<String>, b: &HashSet<String>) -> bool {
    !a.is_empty() && !b.is_empty() && a.is_disjoint(b)
}

pub(super) fn reconcile(writer: &Writer, artist: i64, pages: &[Page]) -> Result<usize> {
    let db = super::reader()?;
    let mut query=db.prepare("SELECT p.work_id,p.page_key,p.peer_work_id,p.peer_page_key
        FROM similarity_pair p WHERE p.artist_id=? AND p.pair_state='completed' AND p.pair_result='match'
        AND NOT EXISTS(SELECT 1 FROM work_dedup_pair d WHERE d.work_id=p.work_id
            AND ifnull(d.page_key,'')=ifnull(p.page_key,'') AND d.peer_work_id=p.peer_work_id
            AND ifnull(d.peer_page_key,'')=ifnull(p.peer_page_key,''))")?;
    let pairs = query
        .query_map([artist], |r| {
            Ok(Pair(Page(r.get(0)?, r.get(1)?), Page(r.get(2)?, r.get(3)?)))
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut sources = HashMap::new();
    let mut count = 0;
    for Pair(a, b) in pairs {
        if pages.binary_search(&a).is_err() || pages.binary_search(&b).is_err() {
            continue;
        }
        for p in [&a, &b] {
            if !sources.contains_key(p) {
                sources.insert(p.clone(), platforms(&db, p)?);
            }
        }
        let left = &sources[&a];
        let right = &sources[&b];
        if !disjoint(left, right) {
            continue;
        }
        let (Ok(x), Ok(y)) = (cover(&a), cover(&b)) else {
            continue;
        };
        let metrics = strong::verify(&x, &y);
        let decision = if metrics["strong"] == true {
            "strong_dup"
        } else {
            "not_dup"
        };
        count += commit(writer, move |db| {
            Ok(db.execute("INSERT INTO work_dedup_pair
            (artist_id,work_id,page_key,peer_work_id,peer_page_key,decision,basis,metrics_json,updated_at)
            VALUES(?,?,?,?,?,?,'strong_visual_v1',?,?) ON CONFLICT DO NOTHING",
            params![artist,a.0,a.1,b.0,b.1,decision,metrics.to_string(),now()])?)
        })?;
    }
    Ok(count)
}

// Strong edges are evidence, not equivalence. A Y-D-Y path cannot silently
// fold two Y pages. Resolve exact/manual links before descending visual score.
pub(super) fn representatives(
    db: &Connection,
    artist: Option<i64>,
    stream: &[(Page, Option<i64>)],
) -> Result<HashMap<Page, Page>> {
    let mut q=db.prepare("SELECT work_id,page_key,peer_work_id,peer_page_key,decision
        FROM work_dedup_pair WHERE (artist_id=? OR artist_id IN artist_selection) AND decision!='not_dup'
        ORDER BY decision='strong_dup',CASE WHEN json_valid(metrics_json)
            THEN json_extract(metrics_json,'$.score') ELSE 0 END DESC,
            work_id,page_key,peer_work_id,peer_page_key")?;
    let mut rows = q.query([artist])?;
    let mut visible = None;
    let mut edges = vec![];
    let mut separate = HashSet::new();
    let mut sources = HashMap::new();
    while let Some(r) = rows.next()? {
        let (a, b) = (Page(r.get(0)?, r.get(1)?), Page(r.get(2)?, r.get(3)?));
        let visible =
            visible.get_or_insert_with(|| stream.iter().map(|(p, _)| p).collect::<HashSet<_>>());
        if !visible.contains(&a) || !visible.contains(&b) {
            continue;
        }
        let decision: String = r.get(4)?;
        if decision == "manual_separated" {
            separate.insert((a.clone(), b.clone()));
            separate.insert((b, a));
        } else {
            for p in [&a, &b] {
                if !sources.contains_key(p) {
                    sources.insert(p.clone(), platforms(db, p)?);
                }
            }
            edges.push((a, b, decision == "strong_dup"));
        }
    }
    let mut owner = HashMap::new();
    let mut groups = HashMap::new();
    for (i, (p, s)) in sources.iter().enumerate() {
        owner.insert(p, i);
        groups.insert(i, (vec![p], s.clone()));
    }
    for (a, b, visual) in edges {
        let (mut i, mut j) = (owner[&a], owner[&b]);
        if i == j {
            continue;
        }
        let (left, right) = (&groups[&i], &groups[&j]);
        if visual
            && (!disjoint(&left.1, &right.1)
                || left.0.iter().any(|&x| {
                    right
                        .0
                        .iter()
                        .any(|&y| separate.contains(&(x.clone(), y.clone())))
                }))
        {
            continue;
        }
        if left.0.len() < right.0.len() {
            std::mem::swap(&mut i, &mut j);
        }
        let (members, sites) = groups.remove(&j).unwrap();
        let target = groups.get_mut(&i).unwrap();
        for key in members {
            owner.insert(key, i);
            target.0.push(key);
        }
        target.1.extend(sites);
    }
    let mut result = HashMap::new();
    for (members, _) in groups.into_values().filter(|g| g.0.len() > 1) {
        let rank = |p: &Page| {
            sources[p]
                .iter()
                .map(|s| match s.as_str() {
                    "P" => 0,
                    "Y" => 1,
                    "D" => 2,
                    "G" => 4,
                    "R34" => 5,
                    "S" => 6,
                    _ => 3,
                })
                .min()
                .unwrap_or(7)
        };
        let &winner = members.iter().min_by_key(|&&p| (rank(p), p)).unwrap();
        for p in members {
            if p != winner {
                result.insert(p.clone(), winner.clone());
            }
        }
    }
    Ok(result)
}
