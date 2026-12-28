use super::tile::{Tile, address, code, digest, origin};
use crate::Result;
use rusqlite::{Connection, OptionalExtension, params};
use std::collections::BTreeMap;

#[derive(Clone, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub(super) struct Page(pub i64, pub Option<String>);

impl Page {
    pub(super) fn key(&self) -> &str {
        self.1.as_deref().unwrap_or_default()
    }

    fn assign(&self, db: &Connection, artist: i64) -> Result<u32> {
        let existing = db
            .prepare_cached(
                "SELECT ordinal FROM similarity_page
            WHERE work_id=? AND ifnull(page_key,'')=? AND artist_id=?",
            )?
            .query_row(params![self.0, self.key(), artist], |r| r.get(0))
            .optional()?;
        if let Some(id) = existing {
            return Ok(id);
        }
        let id:u32 = db.prepare_cached("INSERT INTO similarity_page(artist_id,ordinal,work_id,page_key)
            VALUES(?1,(SELECT coalesce(max(ordinal),-1)+1 FROM similarity_page WHERE artist_id=?1),?2,?3)
            RETURNING ordinal")?.query_row(params![artist,self.0,self.1],|r|r.get(0))?;
        if id >= 1 << 27 {
            return Err("unsafe JS triangle address".into());
        }
        Ok(id)
    }
}

pub(super) struct Pair(pub Page, pub Page);

impl Pair {
    pub fn ordered(self) -> Result<Self> {
        let Self(a, b) = &self;
        if a.0 == b.0 && a.key() == b.key() {
            return Err("self pair".into());
        }
        // JS compares the complete pair keys as UTF-16, including delimiters.
        let x = format!("{}|{}|{}|{}", a.0, a.key(), b.0, b.key());
        let y = format!("{}|{}|{}|{}", b.0, b.key(), a.0, a.key());
        if x.encode_utf16().cmp(y.encode_utf16()).is_gt() {
            return Ok(Self(self.1, self.0));
        }
        Ok(self)
    }

    fn sparse(&self, db: &Connection) -> Result<Option<Existing>> {
        let Self(a, b) = self;
        Ok(db
            .query_row(
                "SELECT rowid,artist_id,round_id,created_at,pair_state,pair_result,pair_origin
            FROM similarity_pair WHERE work_id=? AND ifnull(page_key,'')=?
            AND peer_work_id=? AND ifnull(peer_page_key,'')=?",
                params![a.0, a.key(), b.0, b.key()],
                |r| {
                    Ok(Existing {
                        row: r.get(0)?,
                        artist: r.get(1)?,
                        round: r.get(2)?,
                        time: r.get(3)?,
                        state: r.get(4)?,
                        result: r.get(5)?,
                        source: r.get(6)?,
                    })
                },
            )
            .optional()?)
    }

    fn dense(&self, db: &Connection, artist: Option<i64>) -> Result<Option<&'static str>> {
        let Self(a, b) = self;
        let mut q = db.prepare_cached("SELECT a.artist_id,a.ordinal,b.ordinal FROM similarity_page a
          JOIN similarity_page b ON b.artist_id=a.artist_id
          WHERE a.work_id=? AND ifnull(a.page_key,'')=? AND b.work_id=? AND ifnull(b.page_key,'')=?")?;
        let mut rows = q.query(params![a.0, a.key(), b.0, b.key()])?;
        while let Some(row) = rows.next()? {
            let id = row.get(0)?;
            if artist.is_some_and(|wanted| wanted != id) {
                continue;
            }
            let (block, index) = address(row.get(1)?, row.get(2)?).ok_or("self pair")?;
            if let Some(tile) = read_tile(db, id, block)? {
                if let Some(source) = origin(&tile.bits, index) {
                    return Ok(Some(source));
                }
            }
        }
        Ok(None)
    }

    pub fn lookup(&self, db: &Connection, artist: i64) -> Result<String> {
        let tx = db.unchecked_transaction()?;
        if let Some(source) = self.dense(&tx, Some(artist))? {
            return Ok(format!("completed no_match {source}"));
        }
        if let Some(old) = self.sparse(&tx)?.filter(|old| old.artist == artist) {
            return Ok(format!(
                "{} {} {}",
                old.state,
                old.result.as_deref().unwrap_or("-"),
                old.source
            ));
        }
        Ok("missing".into())
    }
}

struct Existing {
    row: i64,
    artist: i64,
    round: Option<i64>,
    time: i64,
    state: String,
    result: Option<String>,
    source: String,
}

fn read_tile(db: &Connection, artist: i64, block: u64) -> Result<Option<Tile>> {
    let old = db
        .prepare_cached("SELECT * FROM similarity_tile WHERE artist_id=? AND block=?")?
        .query_row(params![artist, i64::try_from(block)?], |r| {
            Ok((Tile::load(r)?, r.get::<_, String>("digest")?))
        })
        .optional()?;
    if let Some((tile, hash)) = old {
        let pages = db
            .prepare_cached("SELECT max(ordinal)+1 FROM similarity_page WHERE artist_id=?")?
            .query_row([artist], |r| r.get(0))?;
        tile.validate(block, &hash, pages)?;
        return Ok(Some(tile));
    }
    Ok(None)
}

pub(super) struct Negative {
    pub artist: i64,
    pub pair: Pair,
    pub source: String,
    pub time: i64,
    pub round: Option<i64>,
}

type Dirty = BTreeMap<(i64, u64), Tile>;

impl Negative {
    fn add(self, db: &Connection, dirty: &mut Dirty) -> Result<()> {
        let a = self.pair.0.assign(db, self.artist)?;
        let b = self.pair.1.assign(db, self.artist)?;
        let (block, index) = address(a, b).ok_or("self pair")?;
        let tile = match dirty.entry((self.artist, block)) {
            std::collections::btree_map::Entry::Occupied(e) => e.into_mut(),
            std::collections::btree_map::Entry::Vacant(e) => {
                e.insert(read_tile(db, self.artist, block)?.unwrap_or_else(Tile::empty))
            }
        };
        tile.add(index, code(&self.source)?, self.time, self.round)
    }

    pub fn save(self, db: &Connection) -> Result<()> {
        let mut dirty = Dirty::new();
        self.stage(db, &mut dirty)?;
        flush(db, dirty)
    }

    fn stage(mut self, db: &Connection, dirty: &mut Dirty) -> Result<()> {
        let old = self.pair.sparse(db)?;
        if old.as_ref().is_some_and(|v| v.state == "completed")
            || self.pair.dense(db, None)?.is_some()
        {
            return Ok(());
        }
        if let Some(old) = old {
            self.artist = old.artist;
            self.time = old.time;
            self.round = old.round;
            db.execute("DELETE FROM similarity_pair WHERE rowid=?", [old.row])?;
        }
        self.add(db, dirty)
    }
}

pub(super) struct Finding {
    pub pair: Pair,
    pub hit: Option<bool>,
}

// The CLI owns the database writer lease from the planning snapshot through
// the final receipt. Each missing unordered pair appears once per invocation.
pub(super) fn record(
    db: &Connection,
    artist: i64,
    round: i64,
    time: i64,
    batch: Vec<Finding>,
) -> Result<()> {
    let mut dirty = Dirty::new();
    let mut save=db.prepare_cached("INSERT INTO similarity_pair
        (artist_id,round_id,work_id,page_key,peer_work_id,peer_page_key,pair_state,pair_result,reason,pair_origin,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,'new',?)
        ON CONFLICT DO UPDATE SET pair_state=excluded.pair_state,pair_result=excluded.pair_result,
            reason=excluded.reason,pair_origin=excluded.pair_origin WHERE pair_state='failed'")?;
    for Finding { pair, hit } in batch {
        if hit == Some(false) {
            Negative {
                artist,
                round: Some(round),
                time,
                pair,
                source: "new".into(),
            }
            .stage(db, &mut dirty)?;
        } else {
            let Pair(a, b) = pair;
            let (state, result, reason) = if hit.is_some() {
                ("completed", Some("match"), None)
            } else {
                ("failed", None, Some("cover_unavailable"))
            };
            save.execute(params![
                artist, round, a.0, a.1, b.0, b.1, state, result, reason, time
            ])?;
        }
    }
    flush(db, dirty)
}

fn flush(db: &Connection, dirty: Dirty) -> Result<()> {
    let mut write = db.prepare_cached(
        "INSERT INTO similarity_tile
        (artist_id,block,digest,bits,history,last_time,last_round) VALUES(?,?,?,?,?,?,?)
        ON CONFLICT(artist_id,block) DO UPDATE SET digest=excluded.digest,bits=excluded.bits,
        history=excluded.history,last_time=excluded.last_time,last_round=excluded.last_round",
    )?;
    for ((artist, block), t) in dirty {
        write.execute(params![
            artist,
            i64::try_from(block)?,
            digest(&t.bits),
            t.bits.as_slice(),
            t.history,
            t.time,
            t.round
        ])?;
    }
    Ok(())
}

/// Invoke in a schema transaction or in Writer::submit. True means another slice remains.
pub fn migrate_slice(db: &Connection) -> Result<bool> {
    if db.is_autocommit() {
        return Err("matrix migration requires a writer transaction".into());
    }
    let Some((mut cursor, ceiling)) = conversion(db)? else {
        return Ok(false);
    };
    let mut dirty = Dirty::new();
    let mut remove = vec![];
    let start = std::time::Instant::now();
    let mut scanned = 0;
    let mut paused = false;
    {
        let mut q = db.prepare_cached(
            "SELECT rowid,*,pair_state='completed' AND pair_result='no_match'
            AND reason IS NULL AS dense FROM similarity_pair
            WHERE rowid>? AND rowid<=? ORDER BY rowid LIMIT 128",
        )?;
        let mut rows = q.query([cursor, ceiling])?;
        while let Some(r) = rows.next()? {
            if scanned > 0 && start.elapsed() >= std::time::Duration::from_millis(4) {
                paused = true;
                break;
            }
            cursor = r.get("rowid")?;
            scanned += 1;
            if r.get::<_, Option<bool>>("dense")? != Some(true) {
                continue;
            }
            let pair = Pair(
                Page(r.get("work_id")?, r.get("page_key")?),
                Page(r.get("peer_work_id")?, r.get("peer_page_key")?),
            )
            .ordered()?;
            Negative {
                artist: r.get("artist_id")?,
                pair,
                source: r.get("pair_origin")?,
                time: r.get("created_at")?,
                round: r.get("round_id")?,
            }
            .add(db, &mut dirty)?;
            remove.push(cursor);
        }
    }
    flush(db, dirty)?;
    let mut delete = db.prepare_cached("DELETE FROM similarity_pair WHERE rowid=?")?;
    for row in remove {
        delete.execute([row])?;
    }
    let more = paused || (scanned == 128 && cursor < ceiling);
    if more {
        db.execute("UPDATE similarity_conversion SET cursor=?", [cursor])?;
    } else {
        db.execute("DELETE FROM similarity_conversion", [])?;
    }
    Ok(more)
}

pub(super) fn conversion(db: &Connection) -> Result<Option<(i64, i64)>> {
    let mut state = db.prepare("SELECT cursor,ceiling FROM similarity_conversion")?;
    let mut states = state.query([])?;
    let Some(row) = states.next()? else {
        return Ok(None);
    };
    let (cursor, ceiling): (i64, i64) = (row.get(0)?, row.get(1)?);
    if cursor < 0 || cursor > ceiling || states.next()?.is_some() {
        return Err("invalid similarity conversion cursor".into());
    }
    Ok(Some((cursor, ceiling)))
}
