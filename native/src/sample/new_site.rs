use super::*;
use std::collections::HashMap;

pub struct Summary {
    pub count: i64,
    pub watermark: i64,
    pub sources: String,
}

// Same first-release predicate for the artist badge and the frozen gallery.
pub(super) const UNREAD: &str = "SELECT w.id,w.work_id,w.artist_id,w.source,w.released_at
    FROM crawl_work w LEFT JOIN artist_new_site_ack a ON a.artist_id=w.artist_id
    WHERE w.initial_site=1 AND w.release_state IN ('released','partial_released')
    AND w.released_at IS NOT NULL AND w.released_at>coalesce(a.ack_released_at,0)
    AND NOT EXISTS (SELECT 1 FROM crawl_work prior WHERE prior.artist_id=w.artist_id
        AND prior.work_id=w.work_id AND prior.release_state IN ('released','partial_released')
        AND (prior.round_id,prior.id)<(w.round_id,w.id))";

// A page belongs to one cluster in the published round. Only admitted unread
// pages seed it. A present original can accompany a seed even below the size limit.
pub(super) const CLUSTER_SCOPE: &str = "
    WITH pages AS (
        SELECT *,fits AND NOT downloaded AND work_id IN
            (SELECT work_id FROM unread WHERE artist_id=?5) AS seed
        FROM eligible
    )
    SELECT e.*,NOT fits AS original FROM pages e
    WHERE seed
       OR (cluster_id IN (SELECT cluster_id FROM pages WHERE seed AND cluster_id IS NOT NULL)
           AND (fits OR EXISTS (
               SELECT 1 FROM work_version v JOIN local_file f ON f.version_id=v.id
               WHERE v.work_id=e.work_id AND v.page_key IS e.page_key
               AND f.artist_id=?5 AND f.owned AND f.present)))";

pub(super) fn summaries(db: &Connection) -> Result<HashMap<i64, Summary>> {
    let mut query = db.prepare(&format!(
        "SELECT artist_id,count(*),max(released_at),group_concat(DISTINCT source)
        FROM ({UNREAD}) GROUP BY artist_id"
    ))?;
    let rows = query.query_map([], |r| {
        let csv: String = r.get(3)?;
        let mut sites = csv.split(',').collect::<Vec<_>>();
        sites.sort_unstable();
        Ok((
            r.get(0)?,
            Summary {
                count: r.get(1)?,
                watermark: r.get(2)?,
                sources: sites.join("/"),
            },
        ))
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

pub(crate) fn acknowledge(db: &Connection, id: i64, at: i64) -> Result<()> {
    db.execute("INSERT INTO artist_new_site_ack(artist_id,ack_released_at) VALUES(?,?)
        ON CONFLICT(artist_id) DO UPDATE SET ack_released_at=max(ack_released_at,excluded.ack_released_at)",(id,at))?;
    Ok(())
}
