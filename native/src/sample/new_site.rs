use super::*;
use std::collections::HashMap;

pub struct Summary {
    pub count: i64,
    pub watermark: i64,
    pub sources: String,
}

// Same first-release predicate for the artist badge and the frozen gallery.
pub(super) const FIRST_SITE: &str = "SELECT w.id,w.work_id,w.artist_id,w.source,w.released_at
    FROM crawl_work w
    WHERE w.initial_site=1 AND w.release_state IN ('released','partial_released')
    AND w.released_at IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM crawl_work prior WHERE prior.artist_id=w.artist_id
        AND prior.work_id=w.work_id AND prior.release_state IN ('released','partial_released')
        AND (prior.round_id,prior.id)<(w.round_id,w.id))";

pub(super) const UNREAD: &str = "SELECT f.* FROM first_site f
    LEFT JOIN artist_new_site_ack a ON a.artist_id=f.artist_id
    WHERE f.released_at>coalesce(a.ack_released_at,0)";

// Page keys and group hubs use disjoint identities. UNION visits each once,
// including cycles through live matches, published clusters and owned files.
pub(super) const CLUSTER_SCOPE: &str = "
    WITH RECURSIVE pages AS MATERIALIZED (
        SELECT *,json_array(work_id,page_key) AS node,
            fits AND NOT downloaded AND work_id IN
                (SELECT work_id FROM unread WHERE artist_id=?5) AS seed
        FROM eligible
    ), local AS (
        SELECT p.node,lower(v.content_key) AS digest
        FROM pages p JOIN work_version v ON v.work_id=p.work_id AND v.page_key IS p.page_key
        JOIN local_file f ON f.version_id=v.id
        WHERE f.artist_id=?5 AND f.present AND f.owned
    ), links(a,b) AS (
        SELECT node,'cluster:'||cluster_id FROM pages WHERE cluster_id IS NOT NULL
        UNION ALL SELECT node,'file:'||digest FROM local WHERE digest<>''
        UNION ALL SELECT a.node,b.node FROM similarity_pair s
            JOIN pages a ON a.work_id=s.work_id AND a.page_key IS s.page_key
            JOIN pages b ON b.work_id=s.peer_work_id AND b.page_key IS s.peer_page_key
            LEFT JOIN similarity_round r ON r.id=s.round_id AND r.artist_id=s.artist_id
            WHERE s.artist_id=?5 AND s.pair_state='completed' AND s.pair_result='match'
            AND (r.status='running' OR (s.round_id IS NULL AND s.pair_origin='admission'))
    ), edges(a,b) AS (
        SELECT a,b FROM links UNION ALL SELECT b,a FROM links
    ), reached(node) AS (
        SELECT node FROM pages WHERE seed
        UNION SELECT b FROM reached JOIN edges ON edges.a=reached.node
    )
    SELECT p.*,NOT fits AS original FROM pages p JOIN reached USING(node)
    WHERE fits OR node IN (SELECT node FROM local)";

pub(super) fn summaries(db: &Connection) -> Result<HashMap<i64, Summary>> {
    let mut query = db.prepare(&format!(
        "WITH first_site AS ({FIRST_SITE}) SELECT artist_id,count(*),max(released_at),group_concat(DISTINCT source)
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
