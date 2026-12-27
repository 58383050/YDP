//! Full instance snapshots. Source paths come only from the selected instance.
//! Restore derives the file allowlist from the copied catalog, never the manifest.
use super::{
    credentials,
    package::{hex, reader},
    records::relative,
    schema, snapshot,
};
use crate::Result;
use rusqlite::{Connection, OptionalExtension, params};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, HashSet},
    fs::{self, File},
    io::{ErrorKind, Read, Write},
    os::windows::fs::{MetadataExt, OpenOptionsExt},
    path::{Path, PathBuf},
};

type Manifest = BTreeMap<String, String>;
const MANIFEST: &str = "manifest-v1.json";
const DB: &str = "sample.db";

fn checked(root: &Path, name: &str) -> Result<Option<PathBuf>> {
    let mut path = root.to_owned();
    let name = relative(name)?;
    let mut parts = name.split('/').peekable();
    while let Some(part) = parts.next() {
        path.push(part);
        match fs::symlink_metadata(&path) {
            Ok(m) if m.file_attributes() & 0x400 != 0 || m.is_dir() != parts.peek().is_some() => {
                return Err("unsafe history entry".into());
            }
            Ok(_) => (),
            Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
            Err(e) => return Err(e.into()),
        }
    }
    Ok(Some(path))
}

fn stream(path: &Path, mut to: impl Write) -> Result<String> {
    let mut input = File::options().read(true).share_mode(1).open(path)?;
    let mut sha = Sha256::new();
    let mut buffer = vec![0; 128 * 1024];
    loop {
        let n = input.read(&mut buffer)?;
        if n == 0 {
            break;
        }
        sha.update(&buffer[..n]);
        to.write_all(&buffer[..n])?;
    }
    Ok(hex(&sha.finalize()))
}

fn copy(path: &Path, stage: &Path, name: &str) -> Result<String> {
    let target = stage.join(name);
    fs::create_dir_all(target.parent().ok_or("no target parent")?)?;
    let mut out = File::create_new(&target)?;
    let digest = stream(path, &mut out)?;
    out.sync_all()?;
    drop(out);
    if stream(&target, std::io::sink())? != digest {
        return Err("file verification failed".into());
    }
    Ok(digest)
}

fn configured(root: &Path, setting: &str, default: &str) -> Result<PathBuf> {
    if setting.is_empty() {
        return Ok(root.join(default));
    }
    let value = Path::new(setting);
    let rel = if value.is_absolute() {
        value
            .strip_prefix(root)
            .map_err(|_| "library outside isolated instance")?
    } else {
        value
    };
    let name = relative(rel.to_str().ok_or("non-UTF8 path")?)?;
    let mut path = root.to_owned();
    for part in name.split('/') {
        path.push(part);
        let meta = fs::symlink_metadata(&path)?;
        if !meta.is_dir() || meta.file_attributes() & 0x400 != 0 {
            return Err("unsafe library directory".into());
        }
    }
    Ok(path)
}

fn history(
    db: &Connection,
    root: &Path,
    stage: &Path,
    restore: bool,
    files: &mut Manifest,
) -> Result<()> {
    let config = db
        .query_row(
            "SELECT library_root,package_root,migration_state FROM library_config WHERE id=1",
            [],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, String>(2)?,
                ))
            },
        )
        .optional()?;
    let (mut library, mut packages) = (root.join("originals"), root.join("packages"));
    if let Some((l, p, state)) = config {
        if state != "idle" {
            return Err("library migration in progress".into());
        }
        if !restore {
            library = configured(root, &l, "originals")?;
            packages = configured(root, &p, "packages")?;
        }
    }
    // Only include cache entries named by a known work/page. Recompute
    // the same allowlist from the verified database during restore.
    let mut keys=db.prepare("SELECT id,NULL FROM work UNION SELECT work_id,page_key FROM work_version WHERE page_key IS NOT NULL")?;
    for item in keys.query_map([], |r| {
        Ok((r.get::<_, i64>(0)?, r.get::<_, Option<String>>(1)?))
    })? {
        let (id, page) = item?;
        let name = crate::media::cover_path(id, page.as_deref())?;
        if let Some(path) = checked(root, &name)? {
            files.insert(name.clone(), copy(&path, stage, &name)?);
        }
    }
    let mut owners = HashSet::new();
    let mut q = db.prepare("SELECT id,rel_path,present FROM local_file ORDER BY id")?;
    let mut rows = q.query([])?;
    while let Some(row) = rows.next()? {
        let rel = relative(&row.get::<_, String>(1)?)?;
        let present = row.get::<_, bool>(2)?;
        if !owners.insert(rel.to_lowercase()) {
            return Err("conflicting local history".into());
        }
        let stem = Path::new(&rel).with_extension("");
        let stem = stem.to_str().ok_or("invalid file stem")?;
        for (base, prefix, name, required) in [
            (&library, "originals", rel.clone(), present),
            (&library, "originals", format!("{rel}.rot"), false),
            (&packages, "packages", format!("{stem}.mpkg"), false),
            (&packages, "packages", format!("{stem}.bin"), false),
        ] {
            let key = format!("{prefix}/{name}");
            if files.contains_key(&key) {
                continue;
            }
            // Validate the directory chain from the instance root, including the configured root.
            let src = base.join(&name);
            let path = src.strip_prefix(root)?.to_str().ok_or("invalid path")?;
            if let Some(path) = checked(root, path)? {
                if name == rel && !present {
                    return Err("history changed, rescan needed".into());
                }
                files.insert(key.clone(), copy(&path, stage, &key)?);
            } else if required {
                return Err(
                    format!("missing original at local_file {}", row.get::<_, i64>(0)?).into(),
                );
            }
        }
    }
    Ok(())
}

fn stage_dir(out: &Path, action: impl FnOnce(&Path) -> Result<()>) -> Result<()> {
    let parent = out.parent().ok_or("missing destination parent")?;
    if out.try_exists()? || out.file_name().is_none() {
        return Err("occupied destination".into());
    }
    let stage = parent.join(format!(
        ".full-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)?
            .as_nanos()
    ));
    fs::create_dir(&stage)?;
    let result = action(&stage).and_then(|()| {
        // On Windows an existing directory cannot be replaced by rename.
        fs::rename(&stage, out)?;
        Ok(())
    });
    if result.is_err() {
        fs::remove_dir_all(&stage)?;
    }
    result
}

fn inspect(db: &Connection) -> Result<()> {
    let reference = Connection::open_in_memory()?;
    schema::initialize(&reference)?;
    schema::compatible(db, &reference)?;
    super::records::catalog(db)?;
    if db
        .prepare(
            "SELECT 1 FROM sqlite_schema WHERE type IN ('trigger','view') OR name='_backup_meta'",
        )?
        .exists([])?
    {
        return Err("untrusted full archive schema".into());
    }
    Ok(())
}

pub(super) fn backup(out: &Path) -> Result<()> {
    let root = std::env::current_dir()?;
    checked(&root, DB)?.ok_or("missing database")?;
    stage_dir(out, |stage| {
        let path = stage.join(DB);
        snapshot::backup(&root.join(DB), &path)?;
        let mut files = Manifest::new();
        {
            let db = reader(&path)?;
            inspect(&db)?;
            for name in [credentials::AUTH, "credential.key"] {
                checked(&root, name)?;
            }
            credentials::capture(&root, stage, &db)?;
            credentials::check(stage, &db, false)?;
            history(&db, &root, stage, false, &mut files)?;
        }
        for name in [DB, credentials::AUTH, credentials::SEALED] {
            let path = stage.join(name);
            if path.try_exists()? {
                files.insert(name.into(), stream(&path, std::io::sink())?);
            }
        }
        let mut manifest = File::create_new(stage.join(MANIFEST))?;
        serde_json::to_writer(&mut manifest, &files)?;
        manifest.sync_all()?;
        Ok(())
    })
}

pub(super) fn restore(root: &Path, out: &Path) -> Result<()> {
    let index = checked(root, MANIFEST)?.ok_or("missing full manifest")?;
    let expected: Manifest = serde_json::from_reader(File::open(index)?)?;
    let final_dir = std::path::absolute(out)?;
    stage_dir(out, |stage| {
        let mut files = Manifest::new();
        for name in [DB, credentials::AUTH, credentials::SEALED] {
            if let Some(path) = checked(root, name)? {
                let digest = copy(&path, stage, name)?;
                if expected.get(name) != Some(&digest) {
                    return Err("archive digest mismatch".into());
                }
                files.insert(name.into(), digest);
            }
        }
        if !files.contains_key(DB) {
            return Err("missing catalog".into());
        }
        let path = stage.join(DB);
        snapshot::check(&path)?;
        let db = Connection::open(&path)?;
        db.execute_batch("PRAGMA trusted_schema=OFF; BEGIN")?;
        inspect(&db)?;
        history(&db, root, stage, true, &mut files)?;
        if expected != files {
            return Err("archive inventory mismatch".into());
        }
        credentials::check(stage, &db, true)?;
        for name in ["originals", "packages", "backups"] {
            fs::create_dir_all(stage.join(name))?;
        }
        db.execute("UPDATE library_config SET library_root=?,package_root=?,backup_dir=?,pending_root='',backup_dir_source='default'",
            params![final_dir.join("originals").to_str(),final_dir.join("packages").to_str(),final_dir.join("backups").to_str()])?;
        db.execute_batch(
            "UPDATE local_file SET rel_path=replace(rel_path,char(92),'/'),scan_stamp=NULL; COMMIT",
        )?;
        drop(db);
        snapshot::check(&path)
    })
}
