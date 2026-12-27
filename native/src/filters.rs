//! View-only predicates shared by the published page and its source picker.
use crate::Result;
use rusqlite::{Connection, OptionalExtension, functions::FunctionFlags};
use serde_json::{Value, json};
use std::collections::HashSet;

#[derive(Clone)]
pub struct Filters {
    pub words: String,
    pub tree: Value,
}

pub fn comparison() -> Value {
    json!({"enabled":true,"kind":"cmp","axis":"width","op":"gte","value":0})
}

fn matches(node: &Value, size: Option<[u64; 2]>) -> bool {
    if node["enabled"] == false {
        return true;
    }
    match node["kind"].as_str() {
        Some("not") => !matches(&node["child"], size),
        Some("group") => {
            let mut children = node["children"]
                .as_array()
                .into_iter()
                .flatten()
                .filter(|v| v["enabled"] != false)
                .peekable();
            if children.peek().is_none() {
                return true;
            }
            if node["op"] == "or" {
                children.any(|c| matches(c, size))
            } else {
                children.all(|c| matches(c, size))
            }
        }
        Some("cmp") => {
            let Some(pair) = size else { return true };
            let value = pair[usize::from(node["axis"] == "height")];
            let limit = node["value"].as_u64().unwrap_or_default();
            match node["op"].as_str() {
                Some("gte") => value >= limit,
                Some("lte") => value <= limit,
                _ => value == limit,
            }
        }
        _ => true,
    }
}

impl Filters {
    pub fn read(db: &Connection) -> Result<Self> {
        let pref = |key: &str| {
            db.query_row("SELECT value FROM ui_pref WHERE key=?", [key], |r| {
                r.get::<_, String>(0)
            })
            .optional()
        };
        let words: Vec<String> =
            serde_json::from_str(&pref("waterfall_blacklist")?.unwrap_or_else(|| "[]".into()))?;
        let tree = match pref("waterfall_resolution_filter")? {
            Some(s) => serde_json::from_str(&s)?,
            None => {
                json!({"enabled":false,"root":{"enabled":true,"kind":"group","op":"and","children":[]}})
            }
        };
        Ok(Self {
            words: words.join("\n"),
            tree,
        })
    }
    pub fn save(&self, db: &Connection) -> Result<()> {
        let mut seen = HashSet::new();
        let words = self
            .words
            .lines()
            .map(str::trim)
            .filter(|s| !s.is_empty() && seen.insert(*s))
            .collect::<Vec<_>>();
        for (key, value) in [
            ("waterfall_blacklist", serde_json::to_string(&words)?),
            ("waterfall_resolution_filter", self.tree.to_string()),
        ] {
            db.execute("INSERT INTO ui_pref(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[key,&value])?;
        }
        Ok(())
    }

    fn admits(&self, raw: Option<&str>) -> bool {
        let size = raw.and_then(|s| {
            let (w, h) = s.split_once(['x', 'X'])?;
            Some([w.parse().ok()?, h.parse().ok()?])
        });
        matches(&self.tree["root"], size)
    }

    pub fn image(&self, db: &Connection, id: u32, source: &str) -> Result<bool> {
        if self.tree["enabled"] != true {
            return Ok(true);
        }
        let mut q =
            db.prepare_cached("SELECT resolution FROM work_version WHERE work_id=? AND source=?")?;
        for row in q.query_map((id, source), |r| r.get::<_, Option<String>>(0))? {
            if self.admits(row?.as_deref()) {
                return Ok(true);
            }
        }
        Ok(false)
    }
    pub fn install(&self, db: &Connection) -> Result<(bool, bool)> {
        let excluded = self
            .words
            .lines()
            .map(str::to_lowercase)
            .collect::<HashSet<_>>();
        let has_words = !excluded.is_empty();
        let rules = self.clone();
        let flags = FunctionFlags::SQLITE_DETERMINISTIC
            | FunctionFlags::SQLITE_UTF8
            | FunctionFlags::SQLITE_DIRECTONLY;
        db.create_scalar_function("allowed_size", 1, flags, move |ctx| {
            Ok(rules.admits(ctx.get::<Option<String>>(0)?.as_deref()))
        })?;
        db.create_scalar_function("blocked", 1, flags, move |ctx| {
            let raw = ctx.get::<Option<String>>(0)?;
            let data: Value = serde_json::from_str(raw.as_deref().unwrap_or("[]"))
                .map_err(|e| rusqlite::Error::UserFunctionError(Box::new(e)))?;
            Ok(data
                .get("tags")
                .unwrap_or(&data)
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
                .any(|s| excluded.contains(&s.to_lowercase())))
        })?;
        Ok((self.tree["enabled"] == true, has_words))
    }
}
