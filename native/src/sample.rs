mod boundary;
pub(crate) mod new_site;
use crate::Result;
use image::{Rgb, RgbImage};
use rusqlite::{Connection, OpenFlags};
use std::{fs, path::Path};

pub const PAGE_SIZE: usize = 40;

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
            "INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(?1,'Y',?1,?1)",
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

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Debug)]
pub struct CardId {
    pub work: u32,
    pub page: Option<u32>,
}

impl CardId {
    pub fn from_key(work: u32, key: &str) -> Self {
        Self {
            work,
            page: key.strip_prefix('p').and_then(|n| n.parse().ok()),
        }
    }
}

impl std::fmt::Display for CardId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.work)?;
        if let Some(index) = self.page {
            write!(f, ":p{index}")?;
        }
        Ok(())
    }
}

pub struct Card {
    pub total: Option<u32>,
    pub source: Option<String>,
    pub resolution: Option<String>,
    pub link: Option<String>,
    pub pid: Option<String>,
    pub backlink: Option<String>,
    pub group: usize,
}

pub struct Snapshot {
    pub completed: i64,
    pub new_site: std::collections::HashMap<i64, new_site::Summary>,
    pub only: Option<i64>,
    pub downloads: std::collections::HashMap<(u32, u32), String>,
    pub cards: std::collections::HashMap<CardId, Card>,
    pub converting: bool,
    pub artists: Vec<(i64, String, bool)>,
    pub filters: r275_lab::filters::Filters,
    pub display: crate::theme::Display,
    pub pages: Vec<Vec<CardId>>,
}

pub fn reader() -> Result<Connection> {
    Ok(Connection::open_with_flags(
        "sample.db",
        OpenFlags::SQLITE_OPEN_READ_ONLY,
    )?)
}

impl Snapshot {
    pub fn reading_key(&self) -> String {
        let ids = self.artists.iter().filter(|a| a.2).map(|a| a.0.to_string())
            .collect::<Vec<_>>().join(",");
        format!("reader_anchor/{ids}")
    }

    pub fn reading_page(&self) -> Result<usize> {
        let work: Option<u32> = reader()?.query_row(
            "SELECT (SELECT value FROM ui_pref WHERE key=?)", [self.reading_key()],
            |r| r.get::<_,Option<String>>(0))?.and_then(|s|s.parse().ok());
        Ok(work.and_then(|w|self.pages.iter().position(|page|
            page.iter().any(|id|id.work==w))).unwrap_or_default())
    }

    pub fn open() -> Result<Self> {
        Self::scoped(&mut reader()?, None)
    }
    pub(crate) fn scoped(connection: &mut Connection, only: Option<i64>) -> Result<Self> {
        connection.execute_batch("PRAGMA cache_size=-4096")?;
        let db = connection.transaction()?;
        let version: i32 = db.query_row("PRAGMA user_version", [], |r| r.get(0))?;
        if version != 65 {
            return Err("requires isolated schema 065".into());
        }
        let display = crate::theme::Display::read(&db)?;
        let filters = r275_lab::filters::Filters::read(&db)?;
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
        let new_site = new_site::summaries(&db)?;
        let mut active=db.prepare(
            "SELECT work_id,page_index,status FROM download_task WHERE status IN ('pending','running','failed')
            UNION ALL SELECT work_id,0,'waiting' FROM download_deferred WHERE active=1 AND page_key=''")?;
        let downloads = active
            .query_map([], |r| Ok(((r.get(0)?, r.get(1)?), r.get(2)?)))?
            .collect::<rusqlite::Result<_>>()?;
        let converting = db.query_row(
            "SELECT EXISTS(SELECT 1 FROM similarity_conversion)",
            [],
            |r| r.get(0),
        )?;
        let completed = completed_sequence(&db)?;
        // The release query starts from artist_selection. Keep metadata fresh
        // but avoid compiling the waterfall and cluster queries for an empty scope.
        let (cards, pages) = if artists.iter().any(|&(id, _, selected)| {
            selected && only.is_none_or(|v| v == id)
        }) {
            Self::load_pages(&db, only, display.strict, &filters, policy.image_order()?)?
        } else {
            Default::default()
        };
        Ok(Self {
            completed,
            new_site,
            only,
            cards,
            downloads,
            pages,
            artists,
            display,
            converting,
            filters,
        })
    }

    fn load_pages(
        db: &Connection,
        only: Option<i64>,
        strict: bool,
        filters: &r275_lab::filters::Filters,
        order: String,
    ) -> Result<(std::collections::HashMap<CardId, Card>, Vec<Vec<CardId>>)> {
        let (sizes, blocked) = filters.install(db)?;
        let boundary = if only.is_none() && strict {
            boundary::STRICT
        } else {
            ""
        };
        let scope = if only.is_some() {
            new_site::CLUSTER_SCOPE
        } else {
            "SELECT *,0 AS original FROM eligible WHERE NOT downloaded AND fits"
        };
        let mut query = db.prepare(&format!(
            "WITH first_site AS ({}), unread AS ({}), current AS (
                SELECT s.artist_id,(SELECT id FROM similarity_round r
                WHERE r.artist_id=s.artist_id AND status='completed'
                ORDER BY completed_seq DESC LIMIT 1) AS id FROM artist_selection s
            ), released AS (
                SELECT DISTINCT w.work_id,w.artist_id
                FROM artist_selection s JOIN crawl_work w ON w.artist_id=s.artist_id
                WHERE w.release_state IN ('released','partial_released')
                AND (?5 IS NULL OR w.artist_id=?5)
                AND (NOT ?4 OR NOT EXISTS(SELECT 1 FROM work_meta m WHERE m.work_id=w.work_id AND blocked(m.tags_json)))
            ), admitted AS (SELECT * FROM released e {boundary}), members AS (
                SELECT m.work_id,m.page_key,c.artist_id,c.id AS cluster_id,m.qualified_new,
                    m.work_id=c.anchor_work_id AND m.page_key IS c.anchor_page_key AS is_anchor
                FROM similarity_cluster_member m JOIN similarity_cluster c ON c.id=m.cluster_id
                JOIN current ON current.id=c.round_id
            ), eligible AS (
                SELECT w.work_id,v.page_key,min(m.cluster_id) AS cluster_id,m.qualified_new,m.is_anchor,
                    sum(NOT ?3 OR allowed_size(v.resolution) AND v.id IS NOT NULL)>0 AS fits,
                    EXISTS(SELECT 1 FROM work_version ver JOIN local_file f ON f.version_id=ver.id
                        WHERE ver.work_id=w.work_id AND ver.page_key IS v.page_key AND f.owned
                        AND (NOT ?1 OR f.present)) AS downloaded
                FROM admitted w LEFT JOIN work_version v ON v.work_id=w.work_id
                LEFT JOIN members m ON m.work_id=w.work_id AND m.artist_id=w.artist_id AND m.page_key IS v.page_key
                GROUP BY w.work_id,v.page_key
            ), shown AS ({scope}), picked AS MATERIALIZED (
                SELECT k.*,src.source,src.source_pid,src.origin_url,src.posted_at,src.image_count,
                    site.target_domain,pr.key AS priority
                FROM shown k LEFT JOIN work_source src ON src.id=(
                SELECT t.id FROM work_source t JOIN json_each(?2) p ON p.value=t.source
                WHERE t.work_id=k.work_id AND t.status='available'
                AND ((NOT ?3 AND k.page_key IS NULL) OR EXISTS(SELECT 1 FROM work_version v
                    WHERE v.work_id=t.work_id AND v.source=t.source AND v.source_pid=t.source_pid
                    AND v.page_key IS k.page_key AND (NOT ?3 OR k.original OR allowed_size(v.resolution))))
                ORDER BY p.key,t.id LIMIT 1)
            LEFT JOIN json_each(?2) pr ON pr.value=src.source
            LEFT JOIN source_adapter site ON site.source=src.source)
            SELECT card.work_id,card.cluster_id,card.source,card.source_pid,card.target_domain,
                (SELECT resolution FROM work_version v WHERE v.work_id=card.work_id
                 AND v.source=card.source AND v.source_pid=card.source_pid AND v.page_key IS card.page_key
                 AND (NOT ?3 OR card.original OR allowed_size(v.resolution)) ORDER BY v.id LIMIT 1),card.origin_url,
                 card.page_key,card.posted_at,card.image_count,card.qualified_new,card.is_anchor
            FROM picked card WHERE ?6 IS NULL OR card.source=?6
            ORDER BY card.posted_at IS NULL,card.posted_at,card.priority,
                CAST(card.source_pid AS INTEGER),card.work_id,card.page_key IS NULL,
                CAST(substr(card.page_key,2) AS INTEGER)",new_site::FIRST_SITE,new_site::UNREAD))?;
        let mut cards = std::collections::HashMap::new();
        let mut stream = Vec::new();
        for row in query.query_map(
            rusqlite::params![strict, order, sizes, blocked, only, filters.displayed_source],
            |r| {
                let source: Option<String> = r.get(2)?;
                let pid: Option<String> = r.get(3)?;
                let link = post_url(source.as_deref(), pid.as_deref(), r.get(4)?);
                let backlink = r
                    .get::<_, Option<String>>(6)?
                    .filter(|s| s.starts_with("https://"));
                let raw: Option<String> = r.get(7)?;
                let membership = match r.get::<_, Option<i64>>(1)? {
                    Some(cluster) => Some((cluster, r.get(10)?, r.get(11)?)),
                    None => None,
                };
                Ok((
                    CardId::from_key(r.get(0)?, raw.as_deref().unwrap_or_default()),
                    r.get::<_, Option<i64>>(8)?,
                    membership,
                    Card {
                        total: r.get(9)?,
                        source,
                        link,
                        pid,
                        backlink,
                        resolution: r.get(5)?,
                        group: 1,
                    },
                ))
            },
        )? {
            let (id, date, membership, card) = row?;
            cards.insert(id, card);
            stream.push((id, date, membership));
        }
        let mut pages: Vec<Vec<CardId>> = vec![];
        r275_lab::matrix::visit_publications(
            db,
            stream.len(),
            |i| {
                let (id, date, membership) = stream[i];
                (
                    i64::from(id.work),
                    id.page.map(|n| format!("p{n}")),
                    date,
                    membership,
                )
            },
            |block| {
                if pages
                    .last()
                    .is_none_or(|p| p.len() + block.len() > PAGE_SIZE)
                {
                    pages.push(Vec::with_capacity(PAGE_SIZE));
                }
                let page = pages.last_mut().unwrap();
                for &i in block {
                    let id = stream[i].0;
                    if block.len() > 1 {
                        cards.get_mut(&id).unwrap().group = block.len();
                    }
                    page.push(id);
                }
            },
        )?;
        Ok((cards, pages))
    }
}

fn post_url(site: Option<&str>, pid: Option<&str>, domain: Option<String>) -> Option<String> {
    let id = pid.filter(|v| !v.is_empty())?;
    let mut url = url::Url::parse(&domain?).ok()?;
    if url.scheme() != "https" || !url.username().is_empty() || url.password().is_some() {
        return None;
    }
    let path = match site? {
        "Y" | "S" => "post/show",
        "P" => "artworks",
        "D" => "posts",
        "G" | "R34" => {
            url.set_path("/index.php");
            url.query_pairs_mut()
                .extend_pairs([("page", "post"), ("s", "list")])
                .append_pair("tags", &format!("id:{id}"));
            return Some(url.into());
        }
        _ => return None,
    };
    url.path_segments_mut()
        .ok()?
        .clear()
        .extend(path.split('/'))
        .push(id);
    Some(url.into())
}

pub(crate) fn completed_sequence(db: &Connection) -> rusqlite::Result<i64> {
    db.query_row(
        "SELECT coalesce(max(completed_seq),0) FROM similarity_round
         JOIN artist_selection USING(artist_id) WHERE status='completed'",
        [],
        |row| row.get(0),
    )
}
