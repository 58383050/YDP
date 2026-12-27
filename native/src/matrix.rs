//! Schema 065. Tiles are authoritative in SQLite. Only disposable projections live outside WAL.
mod admit;
mod clusters;
pub use clusters::visit_publications;
mod dedup;
mod fingerprint;
pub(crate) use fingerprint::Print;
mod round;
mod strong;
mod tile;
mod view;
mod write;

use crate::{Result, storage::Writer};
use rusqlite::{Connection, OpenFlags};
use std::path::Path;
pub use view::Snapshot;
pub use write::migrate_slice;
use write::{Negative, Page, Pair};

pub fn migrate_when_idle(writer: &Writer, mut permit: impl FnMut() -> Result<()>) -> Result<()> {
    loop {
        permit()?;
        let (send, recv) = std::sync::mpsc::channel();
        writer
            .submit(false, move |db| {
                send.send(migrate_slice(db)?)?;
                Ok(())
            })?
            .recv()??;
        if !recv.recv()? {
            return Ok(());
        }
    }
}

/// Work-level detail projection. Keep the graph page-granular until the last
/// SELECT so unrelated pages in a multi-page peer do not bridge two clusters.
pub fn related(db: &Connection, artist_id: i64, work_id: i64) -> Result<Vec<i64>> {
    Ok(related_pages(db, artist_id, work_id, None)?
        .into_iter()
        .map(|(id, _)| id)
        .collect::<std::collections::BTreeSet<_>>()
        .into_iter()
        .collect())
}

/// A missing filter requests all starting pages. The empty key means a single-image post.
pub fn related_pages(
    db: &Connection,
    artist_id: i64,
    work_id: i64,
    key: Option<&str>,
) -> Result<Vec<(i64, String)>> {
    let mut q = db.prepare_cached("
        WITH RECURSIVE latest AS (
            SELECT id FROM similarity_round WHERE artist_id=?1 AND status='completed'
            ORDER BY completed_seq DESC LIMIT 1
        ), edges(a,k,b,l) AS (
            SELECT anchor_work_id,ifnull(anchor_page_key,''),m.work_id,ifnull(m.page_key,'')
            FROM latest JOIN similarity_cluster c ON c.round_id=latest.id
            JOIN similarity_cluster_member m ON m.cluster_id=c.id WHERE c.artist_id=?1
            UNION ALL
            SELECT work_id,ifnull(page_key,''),peer_work_id,ifnull(peer_page_key,'')
            FROM similarity_pair WHERE artist_id=?1 AND pair_state='completed' AND pair_result='match'
        ), links(a,k,b,l) AS (
            SELECT a,k,b,l FROM edges UNION ALL SELECT b,l,a,k FROM edges
        ), connected(id,key) AS (
            SELECT b,l FROM links WHERE a=?2 AND (?3 IS NULL OR k=?3)
            UNION
            SELECT b,l FROM connected JOIN links ON a=id AND k=key
        )
        SELECT id,key FROM connected WHERE id<>?2 ORDER BY id,key")?;
    Ok(q.query_map((artist_id, work_id, key), |row| {
        Ok((row.get(0)?, row.get(1)?))
    })?
    .collect::<rusqlite::Result<_>>()?)
}

fn page(id: &str, key: &str) -> Result<Page> {
    Ok(Page(id.parse()?, (key != "-").then(|| key.to_owned())))
}

fn reader() -> Result<Connection> {
    let db = Connection::open_with_flags("sample.db", OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    if db.query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))? != 65 {
        return Err("requires isolated schema 065".into());
    }
    Ok(db)
}

fn verify(artist: Option<i64>) -> Result<()> {
    let db = reader()?;
    let _pinned = db.unchecked_transaction()?;
    if let Some((cursor, ceiling)) = write::conversion(&db)? {
        println!("cursor={cursor} ceiling={ceiling}");
    }
    let artists = if let Some(id) = artist {
        vec![id]
    } else {
        db.prepare(
            "SELECT artist_id FROM similarity_page UNION SELECT artist_id FROM similarity_tile",
        )?
        .query_map([], |r| r.get(0))?
        .collect::<rusqlite::Result<Vec<_>>>()?
    };
    let mut pairs = 0;
    for id in &artists {
        let view = Snapshot::open(&db, *id)?;
        pairs += view.pairs;
        println!(
            "artist={id} pairs={} mapped={}",
            view.pairs,
            view.is_mapped()
        );
    }
    println!("matrix ok artists={} pairs={pairs}", artists.len());
    Ok(())
}

fn write(job: impl FnOnce(&Writer) -> Result<()>) -> Result<()> {
    let writer = Writer::open(Path::new("sample.db"))?;
    let outcome = job(&writer);
    let closed = writer.shutdown();
    outcome.and(closed)
}

pub fn command(args: &[String]) -> Result<()> {
    match args {
        [op,artist,crawl,rest @ ..] if op=="settle" => {
            let focus=match rest{
                []=>None,
                [id,key]=>Some(page(id,key)?),
                _=>return Err("matrix settle ARTIST CRAWL [WORK PAGE]".into())
            };
            write(|writer|{
                println!("{}",round::settle(writer,artist.parse()?,crawl.parse()?,focus)?);
                Ok(())
            })?;
        }
        [op] if op=="resume" => write(|writer|{
            println!("{}",round::resume(writer)?);
            Ok(())
        })?,
        [op,file] if op=="fingerprint" => {
            let image=fingerprint::load(file)?;
            println!("{}",fingerprint::Print::new(&image).description());
        }
        [op,left,right] if op=="compare" => {
            let a=fingerprint::load(left)?;
            let b=fingerprint::load(right)?;
            let metrics=fingerprint::Print::new(&a).compare(&fingerprint::Print::new(&b));
            let mut result=metrics.description();
            if metrics.hit(){
                result["duplicate"]=strong::verify(&a,&b);
            }
            println!("{result}");
        }
        [] => verify(None)?,
        [op] if op=="verify" => verify(None)?,
        [op,id] if op=="verify" => verify(Some(id.parse()?))?,
        [op] if op=="migrate" => write(|writer|migrate_when_idle(writer,||Ok(())))?,
        [op,artist,work] if op=="related" => {
            println!("{:?}",related(&reader()?,artist.parse()?,work.parse()?)?);
        }
        [op,artist,work,key,others @ ..] if op=="project" && !others.is_empty() && others.len()%2==0=>{
            let view=Snapshot::open(&reader()?,artist.parse()?)?;
            let right=others.chunks_exact(2).map(|p|page(&p[0],&p[1])).collect::<Result<Vec<_>>>()?;
            let left=page(work,key)?;
            let pages=right.iter().map(|p|(p.0,p.1.as_deref())).collect::<Vec<_>>();
            let words=view.project(&[(left.0,left.1.as_deref())],&pages)?;
            println!("dense_negatives={words:?} mapped={}",view.is_mapped());
        }
        [op,artist,a,k,b,l] if op=="get" => {
            let pair = Pair(page(a,k)?,page(b,l)?).ordered()?;
            println!("{}",pair.lookup(&reader()?,artist.parse()?)?);
        }
        [op,artist,a,k,b,l,source,round,time] if op=="put" => {
            let fact = Negative {
                artist:artist.parse()?,
                pair:Pair(page(a,k)?,page(b,l)?).ordered()?,
                source:source.clone(),
                round:if round=="-" {None} else {Some(round.parse()?)},
                time:time.parse()?,
            };
            write(move |w| w.submit(true,move |db|fact.save(db))?.recv()?)?;
        }
        _ => return Err("matrix fingerprint FILE | compare LEFT RIGHT | settle ARTIST CRAWL [WORK PAGE] | resume | verify [ARTIST] | migrate | related ARTIST WORK | project ARTIST WORK PAGE (PEER PAGE)+ | get ARTIST WORK PAGE PEER PAGE | put ARTIST WORK PAGE PEER PAGE ORIGIN ROUND TIME (use - for null)".into()),
    }
    Ok(())
}
