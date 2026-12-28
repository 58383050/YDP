use crate::*;
use r275_lab::{matrix, storage::Writer};

#[test]
fn maintenance_releases_writer_between_slices_and_preserves_later_rows() -> Result<()> {
    let temp = sample()?;
    let path = temp.path().join("sample.db");
    let db = Connection::open(&path)?;
    db.execute_batch("WITH RECURSIVE n(x) AS (VALUES(2) UNION ALL SELECT x+1 FROM n WHERE x<302)
        INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
        SELECT 1,1,x,'completed','no_match','new',1 FROM n;
        INSERT INTO similarity_conversion SELECT 0,max(rowid) FROM similarity_pair")?;
    let writer = Writer::open(&path)?;
    let mut slices = 0;
    matrix::migrate_when_idle(&writer, || {
        slices += 1;
        if slices == 2 {
            writer.submit(true, |db| {
                db.execute_batch("INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
                    VALUES(1,1,999,'completed','no_match','new',1)")?;
                Ok(())
            })?.recv_timeout(Duration::from_secs(5))??;
        }
        Ok(())
    })?;
    assert!(slices >= 3);
    let remaining = db.query_row("SELECT count(*),max(peer_work_id) FROM similarity_pair", [],
        |r| Ok((r.get::<_,i64>(0)?, r.get::<_,i64>(1)?)))?;
    assert_eq!(remaining, (1,999));
    assert!(!db.prepare("SELECT 1 FROM similarity_conversion")?.exists([])?);
    writer.shutdown()
}
