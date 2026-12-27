//! Cluster identity uses UTF-16 sorted page keys, independent of database ids.
use super::{
    Page,
    admit::{Inventory, Scope},
};
use crate::Result;
use rusqlite::{Connection, params};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, HashMap, HashSet};

fn signature(artist: i64, members: impl Iterator<Item = Page>) -> String {
    let mut keys = members
        .map(|p| format!("{}|{}", p.0, p.key()))
        .collect::<Vec<_>>();
    keys.sort_by(|a, b| a.encode_utf16().cmp(b.encode_utf16()));
    let digest = Sha256::digest(json!([artist, keys]).to_string().as_bytes());
    const ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut id = String::from("c");
    let (mut bits, mut count) = (0u32, 0);
    for byte in digest {
        bits = (bits << 8) | u32::from(byte);
        count += 8;
        while count >= 6 {
            count -= 6;
            id.push(ALPHABET[((bits >> count) & 63) as usize] as char);
        }
    }
    id.push(ALPHABET[((bits << (6 - count)) & 63) as usize] as char);
    id
}

fn root(parent: &mut [usize], mut i: usize) -> usize {
    while parent[i] != i {
        parent[i] = parent[parent[i]];
        i = parent[i];
    }
    i
}

fn components(
    db: &Connection,
    scope: Scope,
    inv: &Inventory,
) -> Result<BTreeMap<usize, Vec<usize>>> {
    let mut parent: Vec<_> = (0..inv.pages.len()).collect();
    let mut q = db.prepare(
        "SELECT work_id,page_key,peer_work_id,peer_page_key FROM similarity_pair
        WHERE artist_id=? AND pair_state='completed' AND pair_result='match' ORDER BY rowid",
    )?;
    let mut rows = q.query([scope.artist])?;
    let mut matched = HashSet::new();
    while let Some(row) = rows.next()? {
        let left = inv.pages.binary_search(&Page(row.get(0)?, row.get(1)?));
        let right = inv.pages.binary_search(&Page(row.get(2)?, row.get(3)?));
        if let (Ok(a), Ok(b)) = (left, right) {
            let i = root(&mut parent, a);
            let j = root(&mut parent, b);
            if i != j {
                parent[j] = i;
                matched.extend([a, b]);
            }
        }
    }
    let mut groups = BTreeMap::<usize, Vec<usize>>::new();
    for i in 0..parent.len() {
        if matched.contains(&i) {
            groups.entry(root(&mut parent, i)).or_default().push(i);
        }
    }
    Ok(groups)
}

pub(super) struct Projection {
    pub reordered: bool,
    pub ids: Vec<String>,
    pub changed: Vec<Value>,
}

pub(super) fn materialize(
    db: &Connection,
    scope: Scope,
    inv: &Inventory,
    complete: bool,
) -> Result<Projection> {
    let mut prior = BTreeMap::<i64, Vec<Page>>::new();
    let mut q = db.prepare(
        "SELECT c.id,m.work_id,m.page_key FROM similarity_cluster c
        JOIN similarity_cluster_member m ON m.cluster_id=c.id WHERE c.round_id=?",
    )?;
    let mut rows = q.query([scope.round])?;
    while let Some(r) = rows.next()? {
        prior
            .entry(r.get(0)?)
            .or_default()
            .push(Page(r.get(1)?, r.get(2)?));
    }
    let old = prior
        .into_values()
        .map(|g| signature(scope.artist, g.into_iter()))
        .collect::<HashSet<_>>();
    let groups = components(db, scope, inv)?;
    db.execute(
        "DELETE FROM similarity_cluster_member WHERE cluster_id IN
        (SELECT id FROM similarity_cluster WHERE round_id=?)",
        [scope.round],
    )?;
    db.execute(
        "DELETE FROM similarity_cluster WHERE round_id=?",
        [scope.round],
    )?;
    let mut add=db.prepare_cached("INSERT INTO similarity_cluster(round_id,artist_id,anchor_work_id,anchor_page_key) VALUES(?,?,?,?)")?;
    let mut member=db.prepare_cached("INSERT INTO similarity_cluster_member(cluster_id,work_id,page_key,qualified_new) VALUES(?,?,?,?)")?;
    let mut ids = vec![];
    let mut changed = vec![];
    for (&anchor, group) in &groups {
        let page = &inv.pages[anchor];
        add.execute(params![scope.round, scope.artist, page.0, page.1])?;
        let cluster = db.last_insert_rowid();
        for &i in group {
            let p = &inv.pages[i];
            member.execute(params![cluster, p.0, p.1, inv.required[i]])?;
        }
        let id = signature(scope.artist, group.iter().map(|&i| inv.pages[i].clone()));
        if !old.contains(&id) {
            changed.push(
                json!({"kind":"similarity-group","artistId":scope.artist,"roundId":scope.round,
                "clusterId":id,"clusterCount":groups.len()}),
            );
        }
        ids.push(id);
    }
    let reordered = if complete {
        let mut stream = visible(db, scope.artist)?;
        let aliases = super::dedup::representatives(db, Some(scope.artist), &stream)?;
        stream.retain(|(p, _)| !aliases.contains_key(p));
        order(db, scope.artist, None, &stream, &aliases)?
            != order(db, scope.artist, Some(scope.round), &stream, &aliases)?
    } else {
        false
    };
    Ok(Projection {
        ids,
        reordered,
        changed,
    })
}

// One inventory at completion. Both projections include the selected artists
// and the owner even if the owner has since been deselected.
type Stream = Vec<(Page, Option<i64>)>;

fn visible(db: &Connection, artist: i64) -> Result<Stream> {
    let mut q=db.prepare("WITH shown AS (
        SELECT DISTINCT work_id FROM crawl_work WHERE (artist_id=?1 OR artist_id IN artist_selection)
            AND release_state IN ('released','partial_released')
    ), source AS (
        SELECT s.work_id,s.posted_at,s.source_pid,p.position,row_number() OVER
            (PARTITION BY s.work_id ORDER BY p.position,s.id) AS rank
        FROM shown JOIN work_source s USING(work_id)
        JOIN source_adapter a ON a.source=s.source AND a.state='active'
        JOIN source_priority p ON p.source=s.source AND p.dimension='image'
        WHERE s.status!='unavailable_confirmed'
    ), pages AS (
        SELECT DISTINCT w.work_id,v.page_key FROM shown w LEFT JOIN work_version v
        ON w.work_id=v.work_id AND v.page_key IS NOT NULL AND v.page_key!=''
        WHERE NOT EXISTS(SELECT 1 FROM work_version t JOIN local_file f ON f.version_id=t.id
            WHERE t.work_id=w.work_id AND t.page_key IS v.page_key AND f.owned AND (f.present OR
            NOT EXISTS(SELECT 1 FROM ui_pref WHERE key='waterfall_strict' AND value='strict')))
    )
    SELECT p.work_id,p.page_key,s.posted_at FROM pages p LEFT JOIN source s ON s.work_id=p.work_id AND s.rank=1
    ORDER BY s.posted_at IS NULL,s.posted_at,s.position IS NULL,s.position,CAST(s.source_pid AS INTEGER),
        p.work_id,CAST(substr(p.page_key,2) AS INTEGER),p.page_key")?;
    Ok(
        q.query_map([artist], |r| Ok((Page(r.get(0)?, r.get(1)?), r.get(2)?)))?
            .collect::<rusqlite::Result<_>>()?,
    )
}

fn order(
    db: &Connection,
    artist: i64,
    replace: Option<i64>,
    stream: &Stream,
    aliases: &HashMap<Page, Page>,
) -> Result<Vec<usize>> {
    let mut q=db.prepare("WITH artists AS (SELECT artist_id FROM artist_selection UNION SELECT ?1),
        latest AS (SELECT CASE WHEN artist_id=?1 AND ?2 IS NOT NULL THEN ?2 ELSE
            (SELECT id FROM similarity_round WHERE artist_id=a.artist_id AND status='completed'
             ORDER BY completed_seq DESC LIMIT 1) END AS id FROM artists a)
        SELECT c.id,m.work_id,m.page_key,m.qualified_new,
            m.work_id=c.anchor_work_id AND m.page_key IS c.anchor_page_key FROM latest
        JOIN similarity_cluster c ON c.round_id=latest.id JOIN similarity_cluster_member m ON m.cluster_id=c.id
        ORDER BY c.id")?;
    let mut rows = q.query(params![artist, replace])?;
    let mut members = Vec::new();
    while let Some(r) = rows.next()? {
        members.push((
            Page(r.get(1)?, r.get(2)?),
            (r.get(0)?, r.get(3)?, r.get(4)?),
        ));
    }
    let mut out = Vec::with_capacity(stream.len());
    project(stream, aliases, members, |block| {
        out.extend_from_slice(block)
    });
    Ok(out)
}

// Use the same representative and cluster projection as the round comparison.
// Return original input indices so the gallery retains the selected card's assets.
pub fn visit_publications(
    db: &Connection,
    len: usize,
    row: impl Fn(usize) -> (i64, Option<String>, Option<i64>, Option<(i64, bool, bool)>),
    mut emit: impl FnMut(&[usize]),
) -> Result<()> {
    let mut stream = Vec::with_capacity(len);
    let mut members = Vec::new();
    for i in 0..len {
        let (work, page, time, membership) = row(i);
        let key = Page(work, page);
        if let Some(m) = membership {
            members.push((key.clone(), m));
        }
        stream.push((key, time));
    }
    let aliases = super::dedup::representatives(db, None, &stream)?;
    if aliases.is_empty() {
        project(&stream, &aliases, members, emit);
    } else {
        let kept: Vec<_> = (0..len)
            .filter(|&i| !aliases.contains_key(&stream[i].0))
            .collect();
        stream.retain(|(p, _)| !aliases.contains_key(p));
        let mut indices = Vec::new();
        project(&stream, &aliases, members, |block| {
            indices.clear();
            indices.extend(block.iter().map(|&i| kept[i]));
            emit(&indices);
        });
    }
    Ok(())
}

fn project(
    stream: &Stream,
    aliases: &HashMap<Page, Page>,
    members: Vec<(Page, (i64, bool, bool))>,
    emit: impl FnMut(&[usize]),
) {
    let mut membership = HashMap::new();
    let mut ids = HashMap::new();
    let mut parent = Vec::new();
    for (p, (cluster, qualified, is_anchor)) in members {
        let id = *ids.entry(cluster).or_insert_with(|| {
            let i = parent.len();
            parent.push(i);
            i
        });
        let key = aliases.get(&p).unwrap_or(&p);
        let (prior, new, anchor) = membership.entry(key.clone()).or_insert((id, false, false));
        let other = root(&mut parent, *prior);
        parent[other] = root(&mut parent, id);
        *new |= key == &p && qualified;
        *anchor |= key == &p && is_anchor;
    }
    visit_blocks(
        stream.len(),
        |i| stream[i].1,
        |i| {
            membership
                .get(&stream[i].0)
                .map(|&(id, new, anchor)| (root(&mut parent, id), new, anchor))
        },
        emit,
    );
}

/// Consume the visible, chronological stream as indivisible blocks. Membership
/// gives the cluster, new-image qualification and explicit anchor for this page.
fn visit_blocks<K: Eq + std::hash::Hash>(
    len: usize,
    date: impl Fn(usize) -> Option<i64>,
    mut membership: impl FnMut(usize) -> Option<(K, bool, bool)>,
    mut emit: impl FnMut(&[usize]),
) {
    let mut groups = HashMap::<K, (Vec<usize>, Option<i64>, Option<usize>)>::new();
    let mut singles = vec![];
    for i in 0..len {
        if let Some((id, new, anchor)) = membership(i) {
            let (block, time, position) = groups.entry(id).or_default();
            if anchor {
                *position = Some(block.len());
            }
            block.push(i);
            if new {
                *time = (*time).max(date(i));
            }
        } else {
            singles.push(i);
        }
    }
    groups.retain(|_, (block, _, _)| {
        if block.len() == 1 {
            singles.push(block[0]);
            false
        } else {
            true
        }
    });
    singles.sort_unstable();
    // Place timed blocks before the next newer single. Undated groups
    // keep their visible anchor. A filtered anchor cannot supply a sort key.
    let mut timed = vec![];
    let mut at = BTreeMap::new();
    for (mut block, time, anchor) in groups.into_values() {
        if let Some(time) = time {
            let gap = singles.partition_point(|&i| date(i).is_some_and(|t| t <= time));
            timed.push((gap, time, block));
        } else {
            if let Some(offset) = anchor {
                block[..=offset].rotate_right(1);
            }
            at.insert(block[0], block);
        }
    }
    timed.sort_unstable_by_key(|(gap, time, block)| (*gap, *time, block[0]));
    let mut timed = timed.into_iter().peekable();
    let mut gap = 0;
    for i in 0..len {
        if singles.get(gap) == Some(&i) {
            while timed.peek().is_some_and(|t| t.0 == gap) {
                emit(&timed.next().unwrap().2);
            }
            emit(&[i]);
            gap += 1;
        } else if let Some(block) = at.remove(&i) {
            emit(&block);
        }
    }
    for (_, _, block) in timed {
        emit(&block);
    }
}
