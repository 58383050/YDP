//! Resolve a published page and derive a single, Windows-safe archive name.
use super::*;
use rusqlite::OptionalExtension;

pub(super) fn local(name: &str) -> String {
    let end = name.trim_end_matches(['.', ' ']).len();
    let mut clean: String = name
        .char_indices()
        .map(|(i, c)| {
            if i >= end || c < ' ' || "<>:\"/\\|?*".contains(c) {
                '_'
            } else {
                c
            }
        })
        .collect();
    let device = clean
        .split('.')
        .next()
        .unwrap()
        .trim_end()
        .to_ascii_lowercase();
    if matches!(
        device.as_str(),
        "aux" | "nul" | "con" | "prn" | "conin$" | "conout$"
    ) || ["com", "lpt"]
        .iter()
        .filter_map(|s| device.strip_prefix(s))
        .any(|v| v.chars().count() == 1 && "123456789¹²³".contains(v))
    {
        clean.insert(0, '_');
    }
    clean
}

fn label(s: &str) -> String {
    local(s).split_whitespace().collect::<Vec<_>>().join("_")
}

pub(super) struct Page {
    pub owner: i64,
    pub available: bool,
    pub site: String,
    pub origin: Option<String>,
    pub index: u32,
    pub version: Option<i64>,
    pub key: Option<String>,
    pub folder: String,
    pid: String,
    tags: Vec<String>,
}

fn owner(db: &Connection, work: i64) -> Result<(i64, String)> {
    let artist: i64 = db.query_row(
        "SELECT artist_id FROM crawl_work WHERE work_id=? AND
        release_state IN ('released','partial_released') ORDER BY id LIMIT 1",
        [work],
        |r| r.get(0),
    )?;
    let assignment=db.query_row("SELECT a.main_artist_id,a.archive_society_id,
        EXISTS(SELECT 1 FROM review_item WHERE kind='source_conflict' AND subject_key=cast(a.pid AS TEXT) AND status='open')
        FROM work_source s JOIN work_attribution a ON
        (s.source='P' AND s.status!='unavailable_confirmed' AND s.source_pid=cast(a.pid AS TEXT))
        OR (s.source='Y' AND s.source_pid=a.yid)
        WHERE s.work_id=? AND a.p_link_state!='disputed' ORDER BY s.source='P' DESC,s.id LIMIT 1",
        [work],|r|Ok((r.get::<_,Option<i64>>(0)?,r.get::<_,Option<i64>>(1)?,r.get::<_,bool>(2)?))).optional()?;
    let id = match assignment {
        Some((_, _, true)) => return Err("ownership disputed".into()),
        Some((Some(person), _, _)) => person,
        Some((None, Some(circle), _)) => {
            let name: String = db.query_row(
                "SELECT name FROM society WHERE id=? AND length(name)>0",
                [circle],
                |r| r.get(0),
            )?;
            return Ok((artist, local(&name)));
        }
        _ => artist,
    };
    let name = crate::catalog::Policy::read(db)?.display_name(db, id)?;
    Ok((id, local(&name)))
}

impl Page {
    pub fn read(db: &Connection, work: i64, index: u32, site: Option<&str>) -> Result<Self> {
        let (owner, folder) = owner(db, work)?;
        let (site, pid, origin, available, count) = db.query_row(
            "SELECT s.source,source_pid,origin_url,status='available',image_count
            FROM work_source s LEFT JOIN json_each(?3) p ON p.value=s.source
            WHERE work_id=?1 AND ((?2 IS NULL AND status!='unavailable_confirmed') OR s.source=?2)
            AND (?4=0 OR s.source='P')
            ORDER BY coalesce(p.key,999),status!='available',s.id LIMIT 1",
            params![
                work,
                site,
                crate::catalog::Policy::read(db)?.image_order()?,
                index
            ],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, Option<String>>(2)?,
                    r.get::<_, bool>(3)?,
                    r.get::<_, Option<u32>>(4)?,
                ))
            },
        )?;
        if !crate::SITES
            .lines()
            .any(|line| line.split('\t').next() == Some(&site))
            || count.is_some_and(|n| index >= n)
        {
            return Err("unsupported page or source".into());
        }
        let version=db.query_row("SELECT id,content_key FROM work_version WHERE work_id=? AND source=? AND source_pid=?
            AND coalesce(page_key,'p0')=? ORDER BY created_at DESC,id DESC LIMIT 1",
            params![work,site,pid,format!("p{index}")],|r|Ok((Some(r.get::<_,i64>(0)?),r.get::<_,Option<String>>(1)?))).optional()?.unwrap_or_default();
        if index > 0 && count.is_none() && version.0.is_none() {
            return Err("unknown page".into());
        }
        let facts: Option<String> = db
            .query_row(
                "SELECT tags_json FROM work_meta WHERE work_id=?",
                [work],
                |r| r.get(0),
            )
            .optional()?
            .flatten();
        let data: Value = serde_json::from_str(facts.as_deref().unwrap_or("[]"))?;
        let mut tags = Vec::new();
        for tag in data
            .get("tags")
            .unwrap_or(&data)
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(Value::as_str)
        {
            if matches!(
                tag.to_ascii_lowercase().as_str(),
                "animated" | "animated_png" | "animated_gif" | "animated_webp" | "apng" | "ugoira"
            ) {
                return Err("animatable_excluded".into());
            }
            if data["types"][tag] != "general" && !tag.trim().is_empty() {
                tags.push(label(tag))
            }
        }
        Ok(Self {
            owner,
            site,
            pid,
            index,
            folder,
            tags,
            available,
            origin,
            version: version.0,
            key: version.1,
        })
    }

    // Only a page-specific Pixiv filename identifies a sibling original.
    // A post link or arbitrary p0 URL cannot supply another page.
    pub fn original_url(&self) -> Option<String> {
        let raw = self.origin.as_ref().filter(|_| self.available)?;
        if self.index == 0 {
            return Some(raw.clone());
        }
        let mut url = url::Url::parse(raw).ok()?;
        let (folder, name) = url.path().rsplit_once('/')?;
        let (stem, ext) = name.rsplit_once('.')?;
        if stem != format!("{}_p0", self.pid) {
            return None;
        }
        url.set_path(&format!("{folder}/{}_p{}.{ext}", self.pid, self.index));
        Some(url.into())
    }

    pub fn path(&self, ext: &str, tier: Option<u8>) -> String {
        let folder = &self.folder;
        let directory = match tier {
            Some(t) => format!("{folder}/{t}"),
            None => folder.clone(),
        };
        let pid = local(&self.pid);
        let prefix = match self.site.as_str() {
            "Y" => "yande.re",
            "D" => "danbooru",
            "S" => "sakugabooru",
            "G" => "gelbooru",
            "R34" => "rule34",
            "P" => return format!("{directory}/{pid} p{} {folder}.{ext}", self.index),
            _ => {
                let (base, page) = pid
                    .rsplit_once('!')
                    .and_then(|(base, n)| Some((base, n.parse::<u32>().ok()?.checked_sub(1)?)))
                    .unwrap_or((&pid, self.index));
                return format!(
                    "{directory}/{} {base} p{page} {folder}.{ext}",
                    self.site.to_ascii_lowercase()
                );
            }
        };
        let mut stem = format!("{prefix} {pid}");
        let required = label(folder);
        let mut size = stem.len() + ext.len() + 2 + required.len();
        if size <= 240 {
            let mut tags = self.tags.clone();
            tags.sort_by(|a, b| a.encode_utf16().cmp(b.encode_utf16()));
            tags.dedup();
            let mut chosen = vec![required.as_str()];
            for tag in &tags {
                if tag == &required {
                    continue;
                }
                size += tag.len() + 1;
                if size > 240 {
                    break;
                }
                chosen.push(tag);
            }
            chosen.sort_by(|a, b| a.encode_utf16().cmp(b.encode_utf16()));
            stem.push(' ');
            stem.push_str(&chosen.join(" "));
        }
        format!("{directory}/{stem}.{ext}")
    }
}
