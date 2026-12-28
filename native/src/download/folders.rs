//! Explicit discovery of top-level artist folders in the current native library.
//! A folder name alone never verifies an account or resumes an old identity.
use super::*;
use std::{fs, os::windows::fs::MetadataExt};

pub(crate) fn discover(writer: &Writer) -> Result<Value> {
    let root = files::ROOT;
    let meta = fs::symlink_metadata(root)?;
    if !meta.is_dir() || meta.file_attributes() & 0x400 != 0 {
        return Err("unsafe library root".into());
    }
    let mut names = Vec::new();
    for entry in fs::read_dir(root)? {
        let entry = entry?;
        let meta = fs::symlink_metadata(entry.path())?;
        if !meta.is_dir() || meta.file_attributes() & 0x400 != 0 {
            continue;
        }
        let Ok(name) = entry.file_name().into_string() else {
            continue;
        };
        if !name.starts_with('.') && naming::local(&name) == name {
            names.push(name);
        }
    }
    names.sort();
    let (tx, rx) = mpsc::channel();
    writer.submit(false,move |db|{
        let mut added=vec![];
        let mut known=known(db)?;
        for name in names {
            if !known.insert(name.to_lowercase()) {continue;}
            db.execute("INSERT INTO artist(status) VALUES('pending_identity')",[])?;
            let artist=db.last_insert_rowid();
            db.execute("INSERT INTO artist_name(artist_id,name,kind) VALUES(?,?,'current')",params![artist,name])?;
            db.execute("INSERT INTO artist_folder(artist_id,rel_path) VALUES(?,?)",params![artist,name])?;
            db.execute("INSERT INTO artist_selection(artist_id) VALUES(?)",[artist])?;
            db.execute("INSERT INTO identity_event(kind,subject,detail) VALUES('folder_discovered',?,'pending_identity')",
                [format!("artist:{artist}")])?;
            added.push(artist);
        }
        tx.send(json!({"saved":format!("发现 {} 个待识别画师文件夹",added.len()),
            "pending":added,"refresh":!added.is_empty()}))?;
        Ok(())
    })?.recv()??;
    Ok(rx.recv()?)
}

fn known(db: &Connection) -> Result<std::collections::HashSet<String>> {
    let mut query=db.prepare("SELECT rel_path FROM artist_folder
            UNION ALL SELECT substr(rel_path,1,instr(rel_path,'/')-1) FROM local_file
            UNION ALL SELECT substr(target_rel_path,1,instr(target_rel_path,'/')-1) FROM download_task
            UNION ALL SELECT name FROM society WHERE name IS NOT NULL")?;
    let known = query
        .query_map([], |r| Ok(r.get::<_, String>(0)?.to_lowercase()))?
        .collect::<rusqlite::Result<std::collections::HashSet<_>>>()?;

    Ok(known)
}

// The identity has already committed. Never adopt a pre-existing directory
// merely because its name matches a newly approved candidate.
pub(crate) fn create(writer: &Writer, artist: i64, display: &str) -> Result<String> {
    let name = naming::local(display);
    if name.is_empty() || name.starts_with('.') {
        return Err("画师目录名称无效".into());
    }
    let path = files::checked(files::ROOT, &name, true)?;
    fs::create_dir(&path)?;
    let folder = name.clone();
    let result = write(writer, move |db| {
        if known(db)?.contains(&folder.to_lowercase()) {
            return Err("目录已有归属".into());
        }
        db.execute(
            "INSERT INTO artist_folder(artist_id,rel_path) VALUES(?,?)",
            params![artist, folder],
        )?;
        Ok(())
    });
    if let Err(error) = result {
        // Only remove our empty directory. No recursive cleanup or file moves.
        let _ = fs::remove_dir(path);
        return Err(error);
    }
    Ok(name)
}
