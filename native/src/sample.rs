use crate::Result;
use image::{Rgb, RgbImage};
use rusqlite::{Connection, OpenFlags};
use std::{fs, path::Path};

pub fn seed(migrations: &Path) -> Result<()> {
    fs::create_dir("covers")?;
    fs::File::create_new("sample.db")?;
    let mut db = Connection::open("sample.db")?;
    db.execute_batch("PRAGMA journal_mode=WAL;")?;
    let mut files = fs::read_dir(migrations)?.collect::<std::io::Result<Vec<_>>>()?;
    files.sort_by_key(|f| f.file_name());
    for file in files {
        let path = file.path();
        if path.extension().is_none_or(|ext| ext != "sql") {
            continue;
        }
        let version: i32 = file.file_name().to_string_lossy()[..3].parse()?;
        let tx = db.transaction()?;
        tx.execute_batch(&fs::read_to_string(path)?)?;
        tx.pragma_update(None, "user_version", version)?;
        tx.commit()?;
    }
    let tx = db.transaction()?;
    crate::catalog::seed(&tx)?;
    tx.execute_batch(
        "
        INSERT INTO ui_pref(key,value) VALUES('waterfall_columns','6');
        INSERT INTO artist(id,status) VALUES(1,'confirmed');
        INSERT INTO artist_name(id,artist_id,name,source) VALUES(1,1,'Studio 01','Y');
        UPDATE artist SET source_names=json_object('y',1) WHERE id=1;
        INSERT INTO artist_selection(artist_id) VALUES(1);
        INSERT INTO crawl_round(id,batch_id,kind,status,started_at,ended_at)
            VALUES(1,'synthetic','incremental','closed',1,162);
        INSERT INTO similarity_round(id,artist_id,status,created_at,completed_at,completed_seq)
            VALUES(1,1,'completed',1,162,1);
        INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES(1,1,1,1);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(1,1),(1,2);",
    )?;
    for id in 1..=161u32 {
        tx.execute("INSERT INTO work(id,created_at) VALUES(?1,?1)", [id])?;
        tx.execute(
            "INSERT INTO work_source(work_id,source,source_pid) VALUES(?1,'Y',?1)",
            [id],
        )?;
        tx.execute(
            "INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,release_state)
            VALUES(1,'Y',?1,1,?1,CASE WHEN ?1=161 THEN 'candidate' ELSE 'released' END)",
            [id],
        )?;
        if id <= 160 {
            let height = 144 + 32 * (id % 4);
            let pixels = RgbImage::from_fn(192, height, |x, y| {
                let band = (x + id * 7) % 192;
                let ridge = (band as i32 - 96).unsigned_abs() / 2;
                let sky = y * 128 / height;
                let color =
                    if (x as i32 - 60 - (id % 5) as i32 * 14).pow(2) + (y as i32 - 50).pow(2) < 576
                    {
                        [255, 225, 162]
                    } else if y > height * 2 / 3 + ridge / 2 {
                        [20, 37 + id % 36, 62 + id % 45]
                    } else if y > height / 3 + ridge {
                        [45 + id % 40, 93 + sky / 3, 130 + id % 64]
                    } else {
                        [72 + sky + id % 40, 98 + sky, 155 + sky / 2]
                    };
                Rgb(color.map(|c| c as u8))
            });
            pixels.save(format!("covers/{id}.webp"))?;
        }
    }
    tx.commit()?;
    let snapshot = Snapshot::open()?;
    println!(
        "schema=65 published={}",
        snapshot.pages.iter().map(Vec::len).sum::<usize>()
    );
    Ok(())
}

pub struct Snapshot {
    pub converting: bool,
    pub artists: Vec<(i64, String, bool)>,
    pub filters: r275_lab::filters::Filters,
    pub display: crate::theme::Display,
    pub pages: Vec<Vec<u32>>,
}

pub fn reader() -> Result<Connection> {
    Ok(Connection::open_with_flags(
        "sample.db",
        OpenFlags::SQLITE_OPEN_READ_ONLY,
    )?)
}

impl Snapshot {
    pub fn open() -> Result<Self> {
        let db = reader()?;
        db.execute_batch("PRAGMA cache_size=-4096; BEGIN")?;
        let version: i32 = db.query_row("PRAGMA user_version", [], |r| r.get(0))?;
        if version != 65 {
            return Err("requires isolated schema 065".into());
        }
        let display = crate::theme::Display::read(&db)?;
        let filters = r275_lab::filters::Filters::read(&db)?;
        let (sizes, blocked) = filters.install(&db)?;
        let policy = crate::catalog::Policy::read(&db)?;
        let mut artists = Vec::new();
        let mut names = db.prepare(
            "SELECT a.id,s.artist_id IS NOT NULL FROM artist a
            LEFT JOIN artist_selection s ON s.artist_id=a.id ORDER BY a.id",
        )?;
        for row in names.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))? {
            let (id, selected) = row?;
            artists.push((id, policy.display_name(&db, id)?, selected));
        }
        let mut query = db.prepare(
            "WITH current AS (
                SELECT s.artist_id,(SELECT id FROM similarity_round r
                WHERE r.artist_id=s.artist_id AND status='completed'
                ORDER BY completed_seq DESC LIMIT 1) AS id FROM artist_selection s
            ), members AS (
                SELECT m.work_id,c.artist_id,c.anchor_work_id FROM similarity_cluster_member m
                JOIN similarity_cluster c ON c.id=m.cluster_id JOIN current ON current.id=c.round_id
            ), shown AS (
                SELECT w.work_id,coalesce(min(m.anchor_work_id),w.work_id) AS anchor
                FROM artist_selection s JOIN crawl_work w ON w.artist_id=s.artist_id
                LEFT JOIN members m ON m.work_id=w.work_id AND m.artist_id=w.artist_id
                WHERE w.release_state IN ('released','partial_released')
                AND (NOT ?3 OR EXISTS(SELECT 1 FROM work_version v WHERE v.work_id=w.work_id AND allowed_size(v.resolution)))
                AND (NOT ?4 OR NOT EXISTS(SELECT 1 FROM work_meta m WHERE m.work_id=w.work_id AND blocked(m.tags_json)))
                AND NOT EXISTS(SELECT 1 FROM work_version v JOIN local_file f ON f.version_id=v.id
                    WHERE v.work_id=w.work_id AND f.owned AND (NOT ?1 OR f.present))
                GROUP BY w.work_id
            )
            SELECT a.work_id,a.anchor FROM shown a JOIN work u ON u.id=a.anchor
            LEFT JOIN work_source src ON src.id=(
                SELECT t.id FROM work_source t JOIN json_each(?2) p ON p.value=t.source
                WHERE t.work_id=a.anchor AND t.status='available'
                AND (NOT ?3 OR EXISTS(SELECT 1 FROM work_version v WHERE v.work_id=t.work_id AND v.source=t.source AND allowed_size(v.resolution))) ORDER BY p.key,t.id LIMIT 1)
            LEFT JOIN json_each(?2) pr ON pr.value=src.source
            ORDER BY coalesce(src.posted_at,u.created_at),pr.key,a.anchor,a.work_id",
        )?;
        let mut chunks: Vec<(u32, Vec<u32>)> = vec![];
        for row in query.query_map(
            rusqlite::params![display.strict, policy.image_order()?, sizes, blocked],
            |r| Ok((r.get::<_, u32>(0)?, r.get::<_, u32>(1)?)),
        )? {
            let (id, anchor) = row?;
            if chunks.last().is_none_or(|(key, _)| *key != anchor) {
                chunks.push((anchor, vec![]))
            }
            chunks.last_mut().unwrap().1.push(id);
        }
        let mut pages: Vec<Vec<u32>> = vec![];
        for (_, ids) in chunks {
            if pages.last().is_none_or(|p| p.len() + ids.len() > 40) {
                pages.push(vec![])
            }
            pages.last_mut().unwrap().extend(ids);
        }
        let converting = db.query_row(
            "SELECT EXISTS(SELECT 1 FROM similarity_conversion)",
            [],
            |r| r.get(0),
        )?;
        Ok(Self {
            pages,
            artists,
            display,
            converting,
            filters,
        })
    }
}
