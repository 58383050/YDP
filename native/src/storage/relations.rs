//! Portable matrix interchange. Snapshot verifies the dictionary, each tile and
//! its history. Replay the validated records through the existing 065 writer.
use super::merge::Maps;
use crate::{
    Result,
    matrix::{Snapshot, migrate_slice},
};
use rusqlite::{Connection, params};
use std::collections::HashMap;

pub(super) fn validate(db: &Connection) -> Result<()> {
    if db
        .prepare(
            "SELECT 1 FROM similarity_conversion WHERE cursor<0 OR cursor>ceiling
        UNION ALL SELECT 1 FROM similarity_conversion LIMIT 1 OFFSET 1",
        )?
        .exists([])?
    {
        return Err("invalid conversion".into());
    }
    let mut q = db.prepare(
        "SELECT artist_id FROM similarity_page UNION SELECT artist_id FROM similarity_tile",
    )?;
    for artist in q.query_map([], |r| r.get(0))? {
        Snapshot::open(db, artist?)?;
    }
    Ok(())
}

type Page = (i64, Option<String>);

pub(super) fn order(a: &Page, b: &Page) -> Result<bool> {
    let x = a.1.as_deref().unwrap_or_default();
    let y = b.1.as_deref().unwrap_or_default();
    if a.0 == b.0 && x == y {
        return Err("self pair".into());
    }
    let left = format!("{}|{}|{}|{}", a.0, x, b.0, y);
    let right = format!("{}|{}|{}|{}", b.0, y, a.0, x);
    Ok(left.encode_utf16().cmp(right.encode_utf16()).is_gt())
}

fn delta(input: &mut &[u8]) -> Result<i64> {
    let mut n = 0;
    for shift in (0..=49).step_by(7) {
        let (byte, tail) = input.split_first().ok_or("missing delta")?;
        *input = tail;
        n |= i64::from(byte & 127) << shift;
        if *byte < 128 {
            return Ok((n >> 1) ^ -(n & 1));
        }
    }
    Err("invalid history".into())
}

fn flush(db: &Connection, after: i64) -> Result<()> {
    db.execute("INSERT INTO similarity_conversion SELECT ?,max(rowid) FROM similarity_pair HAVING max(rowid)>?",[after,after])?;
    while migrate_slice(db)? {}
    Ok(())
}

pub(super) fn dense(db: &Connection, src: &Connection, maps: &Maps) -> Result<[u64; 2]> {
    let mut count = [0, 0];
    let mut artists = src.prepare("SELECT DISTINCT artist_id FROM similarity_page")?;
    for old in artists.query_map([], |r| r.get::<_, i64>(0))? {
        let old = old?;
        let artist = maps.id("artist", old)?;
        let view = Snapshot::open(src, old)?;
        let existing = Snapshot::open(db, artist)?;
        let mut pages = src.prepare(
            "SELECT work_id,page_key FROM similarity_page WHERE artist_id=? ORDER BY ordinal",
        )?;
        let original = pages
            .query_map([old], |r| Ok((r.get(0)?, r.get(1)?)))?
            .collect::<rusqlite::Result<Vec<Page>>>()?;
        let mapped = original
            .iter()
            .map(|(id, key)| Ok((maps.id("work", *id)?, key.clone())))
            .collect::<Result<Vec<Page>>>()?;
        let mut q = src.prepare(
            "SELECT block,history FROM similarity_tile WHERE artist_id=? ORDER BY block",
        )?;
        let mut rows = q.query([old])?;
        let mut sparse=db.prepare_cached("SELECT 1 FROM similarity_pair WHERE work_id=? AND ifnull(page_key,'')=ifnull(?,'') AND peer_work_id=? AND ifnull(peer_page_key,'')=ifnull(?,'')")?;
        let mut put=db.prepare_cached("INSERT INTO similarity_pair(artist_id,round_id,work_id,page_key,peer_work_id,peer_page_key,pair_origin,created_at,pair_result,pair_state)
            VALUES(?,?,?,?,?,?,?,?,'no_match','completed')")?;
        while let Some(row) = rows.next()? {
            let block = row.get::<_, i64>(0)?;
            let mut history = row.get_ref(1)?.as_blob()?;
            let (mut time, mut round) = (0, 0);
            let after = db.query_row(
                "SELECT coalesce(max(rowid),0) FROM similarity_pair",
                [],
                |r| r.get::<_, i64>(0),
            )?;
            while !history.is_empty() {
                let cell = block * 4096 + delta(&mut history)?;
                time += delta(&mut history)?;
                round += delta(&mut history)?;
                let target = if round == 0 {
                    None
                } else {
                    let id = maps.id("similarity_round", round - 1)?;
                    if maps.finalized.contains(&(round - 1)) {
                        continue;
                    }
                    Some(id)
                };
                let high = ((1 + 8 * cell).isqrt() + 1) / 2;
                let low = (cell - high * (high - 1) / 2) as usize;
                let high = high as usize;
                let (a, b) = (&original[low], &original[high]);
                let origin = view
                    .origin(a.0, a.1.as_deref(), b.0, b.1.as_deref())
                    .ok_or("unmapped origin")?;
                let (a, b) = (&mapped[low], &mapped[high]);
                let (a, b) = if order(a, b)? { (b, a) } else { (a, b) };
                if existing
                    .origin(a.0, a.1.as_deref(), b.0, b.1.as_deref())
                    .is_some()
                    || sparse.exists(params![a.0, a.1, b.0, b.1])?
                {
                    count[1] += 1;
                    continue;
                }
                put.execute(params![artist, target, a.0, a.1, b.0, b.1, origin, time])?;
                count[0] += 1;
            }
            flush(db, after)?;
        }
    }
    Ok(count)
}

pub(super) fn compact(db: &Connection) -> Result<()> {
    while migrate_slice(db)? {}
    Ok(())
}
pub(super) fn compact_new(db: &Connection, after: i64) -> Result<()> {
    flush(db, after)
}

type Members = std::collections::HashSet<Page>;
fn members(db: &Connection, id: i64, maps: Option<&Maps>) -> Result<Members> {
    let mut q =
        db.prepare_cached("SELECT work_id,page_key FROM similarity_round_page WHERE round_id=?")?;
    let mut out = Members::new();
    for row in q.query_map([id], |r| Ok((r.get(0)?, r.get(1)?)))? {
        let (work, page) = row?;
        out.insert((
            match maps {
                Some(m) => m.id("work", work)?,
                None => work,
            },
            page,
        ));
    }
    Ok(out)
}

// Reserve exact page sets before considering a later, larger projection.
pub(super) fn detached(
    db: &Connection,
    src: &Connection,
    maps: &Maps,
) -> Result<HashMap<i64, i64>> {
    let mut q = src.prepare(
        "SELECT id,artist_id,created_at,status,completed_at FROM similarity_round
        WHERE related_round_id IS NULL ORDER BY status='completed' DESC,id",
    )?;
    let mut rows = q.query([])?;
    let mut used = std::collections::HashSet::new();
    let mut found = HashMap::new();
    let mut pending = Vec::new();
    while let Some(r) = rows.next()? {
        let id = r.get(0)?;
        let artist = maps.id("artist", r.get(1)?)?;
        let set = members(src, id, Some(maps))?;
        let mut candidates=db.prepare_cached("SELECT id FROM similarity_round WHERE artist_id=? AND related_round_id IS NULL AND created_at=?
            AND (?<>'completed' OR (status='completed' AND completed_at IS ?)) ORDER BY id")?;
        let mut larger = vec![];
        for dest in candidates.query_map(
            params![artist, r.get_ref(2)?, r.get_ref(3)?, r.get_ref(4)?],
            |r| r.get::<_, i64>(0),
        )? {
            let dest = dest?;
            if used.contains(&dest) {
                continue;
            }
            let other = members(db, dest, None)?;
            if set == other {
                used.insert(dest);
                found.insert(id, dest);
                break;
            }
            if set.is_subset(&other) {
                larger.push(dest);
            }
        }
        if !found.contains_key(&id) {
            pending.push((id, larger));
        }
    }
    for (id, choices) in pending {
        for dest in choices.into_iter().filter(|d| !used.contains(d)) {
            if found.values().any(|&v| v == dest) || found.insert(id, dest).is_some() {
                return Err("ambiguous similarity round".into());
            }
        }
    }
    Ok(found)
}
