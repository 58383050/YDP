//! Projection of active 065 sources and names for a single published snapshot.
use crate::Result;
use rusqlite::{Connection, params};
use std::collections::{HashMap, HashSet};

const FIXED: [(&str, [&str; 3]); 2] = [("image", ["Y", "P", "D"]), ("name", ["Y", "D", "P"])];

pub fn seed(db: &Connection) -> Result<()> {
    for (dimension, order) in FIXED {
        for (pos, source) in order.into_iter().enumerate() {
            db.execute(
                "INSERT INTO source_priority(dimension,source,position) VALUES(?1,?2,?3)",
                params![dimension, source, pos as i64],
            )?;
        }
    }
    Ok(())
}

pub struct Policy {
    images: Vec<String>,
    names: Vec<String>,
    tags: Vec<String>,
}

impl Policy {
    pub fn read(db: &Connection) -> Result<Self> {
        let registered: HashSet<_> = crate::SITES
            .lines()
            .filter_map(|s| s.split_once('\t').map(|pair| pair.0))
            .collect();
        let mut classified = HashSet::new();
        let mut orders = [Vec::new(), Vec::new()];
        let mut query = db.prepare(
            "SELECT p.source,a.target_domain FROM source_priority p
             JOIN source_adapter a ON a.source=p.source AND a.state='active'
             WHERE dimension=?1 ORDER BY position,p.id",
        )?;
        for ((dimension, fixed), order) in FIXED.into_iter().zip(orders.iter_mut()) {
            let mut rows = query.query([dimension])?;
            while let Some(row) = rows.next()? {
                let source: String = row.get(0)?;
                if !registered.contains(source.as_str()) {
                    continue;
                }
                let domain: Option<String> = row.get(1)?;
                if matches!(source.as_str(), "Y" | "D" | "S" | "G" | "R34")
                    || matches!(
                        domain.as_deref(),
                        Some(
                            "https://sakugabooru.com"
                                | "https://www.sakugabooru.com"
                                | "https://yande.re"
                        )
                    )
                {
                    classified.insert(source.clone());
                }
                order.push(source);
            }
            let available: Vec<_> = fixed
                .into_iter()
                .filter(|s| order.iter().any(|v| v == s))
                .collect();
            for (slot, source) in order
                .iter_mut()
                .filter(|s| fixed.contains(&s.as_str()))
                .zip(available)
            {
                *slot = source.to_owned();
            }
        }
        let [images, names] = orders;
        let mut tags = images.clone();
        tags.sort_by_key(|s| !classified.contains(s));
        Ok(Self {
            images,
            names,
            tags,
        })
    }

    pub fn display_name(&self, db: &Connection, artist: i64) -> Result<String> {
        let json: String = db.query_row(
            "SELECT source_names FROM artist WHERE id=?1",
            [artist],
            |r| r.get(0),
        )?;
        let ids: HashMap<String, i64> = serde_json::from_str(&json)?;
        let mut lookup = HashMap::new();
        let mut current = None;
        let mut stmt = db.prepare(
            "SELECT id,name,kind FROM artist_name WHERE artist_id=?1 AND is_falsified=0",
        )?;
        let mut rows = stmt.query([artist])?;
        while let Some(row) = rows.next()? {
            let name: String = row.get(1)?;
            if row.get::<_, String>(2)? == "current" {
                current = Some(name.clone())
            }
            lookup.insert(row.get::<_, i64>(0)?, name);
        }
        let source_name = std::iter::once("ywiki")
            .chain(self.names.iter().map(String::as_str))
            .find_map(|s| {
                ids.get(&s.to_ascii_lowercase())
                    .or_else(|| ids.get(s))
                    .and_then(|id| lookup.get(id))
            });
        Ok(current
            .or_else(|| source_name.cloned())
            .unwrap_or_else(|| format!("#{artist}")))
    }

    pub fn priorities(&self) -> [&[String]; 2] {
        [&self.images, &self.names]
    }

    pub fn movable(site: &str) -> bool {
        !FIXED[0].1.contains(&site)
    }

    pub fn image_order(&self) -> Result<String> {
        Ok(serde_json::to_string(&self.images)?)
    }

    pub fn tag_source(&self, db: &Connection, work: u32) -> Result<String> {
        let valid = db
            .prepare("SELECT source FROM work_source WHERE work_id=?1 AND status='available'")?
            .query_map([work], |r| r.get::<_, String>(0))?
            .collect::<rusqlite::Result<HashSet<_>>>()?;
        Ok(self
            .tags
            .iter()
            .find(|s| valid.contains(*s))
            .cloned()
            .unwrap_or_else(|| "-".into()))
    }
}

// Materialize the SQL snapshot before filesystem work. Only dates, never
// local paths, cross the desktop worker boundary.
pub fn directory(db: &Connection) -> Result<HashMap<i64, serde_json::Value>> {
    use serde_json::json;
    let mut q=db.prepare("SELECT a.id,f.rel_path,
        (SELECT json_group_array(name) FROM artist_name WHERE artist_id=a.id AND is_falsified=0),
        (SELECT group_concat(platform||':'||account_uid,' ') FROM account WHERE artist_id=a.id AND status!='archived'),
        EXISTS(SELECT 1 FROM account c WHERE c.artist_id=a.id AND (c.status='pending_archive'
            OR EXISTS(SELECT 1 FROM account_fault h WHERE h.account_id=c.id AND h.state='open'))),
        (SELECT max(i.id) FROM account c JOIN review_item i ON i.subject_key='identity:'||lower(c.platform)||':'||c.account_uid
            WHERE c.artist_id=a.id AND i.status='open')
        FROM artist a LEFT JOIN artist_folder f ON f.artist_id=a.id")?;
    let mut data = HashMap::new();
    let rows = q
        .query_map([], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, Option<String>>(1)?,
                r.get::<_, String>(2)?,
                json!({
                    "accounts":r.get::<_,Option<String>>(3)?,
                    "issue":r.get::<_,bool>(4)?,"todo":r.get::<_,Option<i64>>(5)?
                }),
            ))
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    drop(q);
    let root = std::path::Path::new(db.path().ok_or("missing database path")?)
        .with_file_name("originals");
    let mut slice = std::time::Instant::now();
    for (id, path, raw_names, mut row) in rows {
        if slice.elapsed() >= std::time::Duration::from_millis(4) {
            std::thread::yield_now();
            slice = std::time::Instant::now();
        }
        row["names"] = serde_json::from_str(&raw_names)?;
        if let Some(path) =
            path.filter(|s| !s.is_empty() && !s.contains(['/', '\\', ':']) && s != "." && s != "..")
            && let Ok(meta) =
                std::fs::symlink_metadata(root.join(path))
            && meta.is_dir()
            && let Ok(time) = meta.modified()
            && let Ok(duration) = time.duration_since(std::time::UNIX_EPOCH)
        {
            row["date"] = json!(duration.as_millis() as u64);
        }
        data.insert(id, row);
    }
    Ok(data)
}
