// A marker applies to its own platform, even if another source supplies the cover.
// Keep the boundary itself. A later site release is protected until the next mark.
pub(super) const STRICT: &str = "
    WHERE (
        NOT EXISTS (
            SELECT 1 FROM dpy_marker d
            JOIN work_source b ON b.work_id=d.boundary_work_id AND b.source=d.platform
            JOIN work_source s ON s.work_id=e.work_id AND s.source=d.platform
            WHERE d.artist_id=e.artist_id AND e.work_id<>d.boundary_work_id
            AND s.posted_at<=b.posted_at
            AND NOT EXISTS (SELECT 1 FROM first_site f WHERE f.artist_id=e.artist_id
                AND f.work_id=e.work_id AND f.released_at>d.updated_at)
        ) OR EXISTS (
            SELECT 1 FROM crawl_work w JOIN crawl_round r ON r.id=w.round_id
            JOIN work_source s ON s.work_id=w.work_id AND s.source=w.source
            WHERE w.work_id=e.work_id AND w.artist_id=e.artist_id
            AND w.release_state IN ('released','partial_released')
            AND r.kind IN ('full-rescan','mixed')
            AND (
                WITH earlier AS (
                    SELECT DISTINCT t.round_id FROM crawl_task t JOIN crawl_round old ON old.id=t.round_id
                    WHERE t.artist_id=w.artist_id AND old.started_at<r.started_at
                )
                SELECT max(h.release_state IN ('released','partial_released'))=0
                    AND NOT coalesce((SELECT json_extract(ev.detail_json,'$.similarityOk')
                        FROM crawl_task_event ev JOIN crawl_task t ON t.id=ev.task_id
                        WHERE t.round_id IN earlier AND ev.kind='pair'
                        AND json_extract(ev.detail_json,'$.source')=w.source
                        AND json_extract(ev.detail_json,'$.sourcePid')=s.source_pid
                        ORDER BY ev.id DESC LIMIT 1),0)
                FROM crawl_work h WHERE h.round_id IN earlier AND h.work_id=w.work_id AND h.source=w.source
            )
        )
    )";
