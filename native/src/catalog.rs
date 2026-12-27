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

    pub fn image_order(&self) -> Result<String> {
        Ok(serde_json::to_string(&self.images)?)
    }

    pub fn sources(&self, db: &Connection, work: u32) -> Result<String> {
        let valid = db
            .prepare("SELECT source FROM work_source WHERE work_id=?1 AND status='available'")?
            .query_map([work], |r| r.get::<_, String>(0))?
            .collect::<rusqlite::Result<HashSet<_>>>()?;
        let pick = |order: &[String]| {
            order
                .iter()
                .find(|s| valid.contains(*s))
                .cloned()
                .unwrap_or_else(|| "-".into())
        };
        let filters = crate::filters::Filters::read(db)?;
        let mut image = "-";
        for site in &self.images {
            if valid.contains(site) && filters.image(db, work, site)? {
                image = site;
                break;
            }
        }
        Ok(format!("image={} tags={}", image, pick(&self.tags)))
    }
}
