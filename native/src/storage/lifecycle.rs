use super::snapshot::sibling;
use crate::Result;
use rusqlite::{Connection, OpenFlags};
use std::{fs::{self, File}, io::Write, path::Path, time::Duration};

fn fingerprint(path: &Path) -> Result<String> {
    use std::os::windows::io::AsRawHandle;
    use windows_sys::Win32::Storage::FileSystem::*;
    let file = File::open(path)?;
    let mut id: BY_HANDLE_FILE_INFORMATION = unsafe { std::mem::zeroed() };
    let mut times: FILE_BASIC_INFO = unsafe { std::mem::zeroed() };
    let handle = file.as_raw_handle();
    unsafe {
        if GetFileInformationByHandle(handle, &mut id) == 0 ||
            GetFileInformationByHandleEx(handle, FileBasicInfo,
                (&mut times as *mut FILE_BASIC_INFO).cast(),
                std::mem::size_of_val(&times) as u32) == 0 {
            return Err(std::io::Error::last_os_error().into());
        }
    }
    Ok(format!("{}/{}/{}/{}/{}/{}/{}\n", id.dwVolumeSerialNumber,
        id.nFileIndexHigh, id.nFileIndexLow, times.CreationTime,
        file.metadata()?.len(), times.LastWriteTime, times.ChangeTime))
}

fn wal_size(path: &Path) -> Result<u64> {
    match fs::metadata(sibling(path, "-wal")) {
        Ok(meta) => Ok(meta.len()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(0),
        Err(e) => Err(e.into()),
    }
}

// Consume under the writer lease, before SQLite can replay a journal.
pub(super) fn consume(path: &Path) -> Result<bool> {
    let marker = sibling(path, ".clean");
    if !marker.try_exists()? {
        return Ok(false);
    }
    let bytes = fs::read(&marker)?;
    fs::remove_file(marker)?;
    Ok(!sibling(path, "-journal").try_exists()? && wal_size(path)? == 0
        && bytes == fingerprint(path)?.as_bytes())
}

pub(super) fn certify(path: &Path) -> Result<()> {
    if wal_size(path)? == 0 && !sibling(path, "-journal").try_exists()? {
        let value = fingerprint(path)?;
        let mut file = File::create_new(sibling(path, ".clean"))?;
        file.write_all(value.as_bytes())?;
        file.sync_all()?;
    }
    Ok(())
}

pub(super) fn truncate(db: &Connection) -> Result<bool> {
    db.busy_timeout(Duration::ZERO)?;
    Ok(db.query_row("PRAGMA main.wal_checkpoint(TRUNCATE)", [], |row| {
        Ok(row.get::<_, i64>(0)? == 0 && row.get::<_, i64>(1)? == 0)
    })?)
}

// A checkpoint cannot run on a b-tree with a local read transaction.
// Use a private handle and finish opening main's pager before checkpointing.
pub(super) fn checkpoint(path: &Path, reclaim: bool) -> Result<()> {
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_WRITE)?;
    db.busy_timeout(Duration::ZERO)?;
    db.execute_batch("PRAGMA main.user_version")?;
    let drained = db.query_row("PRAGMA main.wal_checkpoint(PASSIVE)", [], |row| {
        Ok(row.get::<_, i64>(0)? == 0 && row.get::<_, i64>(1)? == row.get::<_, i64>(2)?)
    })?;
    if drained && reclaim {
        truncate(&db)?;
    }
    Ok(())
}

pub(super) fn maintain(path: &Path) -> Result<()> {
    let size = wal_size(path)?;
    if size > 0 {
        checkpoint(path, size > WAL_TARGET)?;
    }
    Ok(())
}

pub(super) const WAL_TARGET: u64 = 64 << 20;
