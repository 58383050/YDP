//! Daily management packages stay separate from explicit recovery copies.
//! Paths are instance-local, including after importing another library.
use super::package;
use crate::Result;
use rusqlite::OptionalExtension;
use std::{fs, os::windows::fs::MetadataExt, path::Path};

fn owned(file: &Path) -> Result<bool> {
    let m = fs::symlink_metadata(file)?;
    if !m.is_file() || m.file_attributes() & 0x400 != 0 {
        return Ok(false);
    }
    let db = package::reader(file)?;
    Ok(db
        .prepare("SELECT 1 FROM _backup_meta WHERE key='kind' AND value='daily'")?
        .exists([])?)
}

// Only this private directory and these date names participate in rotation.
// Never prune a caller-specified export, import snapshot or migration copy.
pub fn maintain(path: &Path) -> Result<&'static str> {
    let source = package::reader(path)?;
    let keep = daily_keep(&source)?;
    let day = source.query_row("SELECT strftime('%Y%m%d','now','localtime')", [], |r| {
        r.get::<_, String>(0)
    })?;
    let dir = path.parent().unwrap().join("backups");
    if !dir.try_exists()? {
        fs::create_dir(&dir)?
    }
    if fs::symlink_metadata(&dir)?.file_attributes() & 0x400 != 0 {
        return Err("unsafe backup directory".into());
    }
    let target = dir.join(format!("daily-{day}.sqlite"));
    let mut history = Vec::new();
    for entry in fs::read_dir(&dir)? {
        let item = entry?;
        let name = item.file_name();
        let Some(date) = name
            .to_str()
            .and_then(|s| s.strip_prefix("daily-"))
            .and_then(|s| s.strip_suffix(".sqlite"))
        else {
            continue;
        };
        if date.len() == 8
            && date.bytes().all(|b| b.is_ascii_digit())
            && date <= day.as_str()
            && owned(&item.path()).unwrap_or(false)
        {
            history.push(item.path())
        }
    }
    history.sort_unstable();
    let last = history.last();
    let published = if last == Some(&target) {
        "already_saved"
    } else if let Some(previous) = last
        && package::load(previous).is_ok_and(|(_, h)| package::hash(&source).is_ok_and(|v| h == v))
    {
        "unchanged"
    } else {
        package::export(&source, &target, "daily")?;
        history.push(target);
        "saved"
    };
    if history.len() > keep {
        package::load(history.last().unwrap())?;
        for old in &history[..history.len() - keep] {
            if owned(old)? && package::load(old).is_ok() {
                fs::remove_file(old)?;
            }
        }
    }
    Ok(published)
}
pub fn daily_keep(source: &rusqlite::Connection) -> Result<usize> {
    Ok(source
        .query_row(
            "SELECT value FROM ui_pref WHERE key='managed_backup_keep_daily'",
            [],
            |r| r.get::<_, String>(0),
        )
        .optional()?
        .and_then(|s| s.parse::<usize>().ok())
        .filter(|n| (1..=365).contains(n))
        .unwrap_or(7))
}
