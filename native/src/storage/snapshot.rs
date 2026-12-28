use crate::Result;
use rusqlite::{
    Connection, OpenFlags, TransactionBehavior,
    backup::{Backup, StepResult},
};
use std::{
    fs::{self, File},
    path::{Path, PathBuf},
    time::Duration,
};

const MIGRATION: &str = include_str!("../../../src/server/db/migrations/065_similarity_matrix.sql");

pub(super) fn sibling(path: &Path, suffix: &str) -> PathBuf {
    let mut name = path.as_os_str().to_owned();
    name.push(suffix);
    name.into()
}

fn existing(path: &Path) -> Result<Connection> {
    Ok(Connection::open_with_flags(
        path,
        OpenFlags::SQLITE_OPEN_READ_WRITE,
    )?)
}

fn schema(db: &Connection, accepted: &[i32]) -> Result<i32> {
    let version: i32 = db.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    if !accepted.contains(&version) {
        return Err(format!("expected schema {accepted:?}, found {version}").into());
    }
    db.prepare("SELECT artist_id, work_id, peer_work_id, pair_state FROM similarity_pair")?;
    if version == 65 {
        db.prepare("SELECT artist_id, ordinal, work_id, page_key FROM similarity_page")?;
        db.prepare(
            "SELECT artist_id, block, digest, bits, history, last_time, last_round
                    FROM similarity_tile",
        )?;
        db.prepare("SELECT cursor, ceiling FROM similarity_conversion")?;
    }
    Ok(version)
}

pub(super) fn exclusive(path: &Path, version: i32, desktop: bool) -> Result<(Connection, File)> {
    let path = path.canonicalize()?;
    let lease = writer_lock(&path)?;
    let clean = super::lifecycle::consume(&path)?;
    if desktop && !clean {
        // End the entire inspection session before changing the journal mode.
        let db = existing(&path)?;
        let result: String = db.query_row("PRAGMA quick_check", [], |row| row.get(0))?;
        if result != "ok" {
            return Err(format!("quick_check failed: {result}").into());
        }
    }
    let db = existing(&path)?;
    schema(&db, &[version])?;
    db.busy_timeout(Duration::from_secs(5))?;
    let mode: String = db.query_row("PRAGMA journal_mode=WAL", [], |r| r.get(0))?;
    if mode != "wal" {
        return Err("WAL unavailable".into());
    }
    db.execute_batch(
        "PRAGMA synchronous=NORMAL;
         PRAGMA foreign_keys=ON;
         PRAGMA cache_size=-4096;",
    )?;
    db.pragma_update(None, "journal_size_limit", super::lifecycle::WAL_TARGET as i64)?;
    if desktop && !clean {
        super::lifecycle::checkpoint(&path, false)?;
    }
    Ok((db, lease))
}

fn writer_lock(path: &Path) -> Result<File> {
    // Lock a stable sidecar, never SQLite's own byte-range locking area.
    let lease = File::options()
        .create(true)
        .truncate(false)
        .write(true)
        .open(sibling(path, ".writer.lock"))?;
    lease.try_lock()?;
    Ok(lease)
}

// Explicit offline startup selection. Stage beside the old files and never
// overwrite a previous safety directory. The old DB can be unreadable.
pub fn switch_library(selected: &Path, safety: &Path) -> Result<()> {
    let live = Path::new("sample.db");
    let _lease = writer_lock(&live.canonicalize()?)?;
    fs::create_dir(safety)?;
    let staged = safety.join("selected.db");
    restore(selected, &staged)?;
    super::inspect(&staged, None)?;
    let mut moved = Vec::new();
    let result = (|| -> Result<()> {
        for suffix in [".clean", "-journal", "-shm", "-wal", ""] {
            let source = sibling(live, suffix);
            if source.try_exists()? {
                let saved = safety.join(&source);
                fs::rename(&source, &saved)?;
                moved.push((source, saved));
            }
        }
        fs::rename(&staged, live)?;
        Ok(())
    })();
    if result.is_err() {
        for (source, saved) in moved.into_iter().rev() {
            fs::rename(saved, source)?;
        }
    }
    result
}

pub(super) fn verify(db: &Connection, version: i32) -> Result<()> {
    schema(db, &[version])?;
    let result: String = db.query_row("PRAGMA integrity_check", [], |r| r.get(0))?;
    if result != "ok" {
        return Err(format!("integrity check failed: {result}").into());
    }
    if db.prepare("PRAGMA foreign_key_check")?.exists([])? {
        return Err("foreign key violation".into());
    }
    Ok(())
}

pub(super) fn check(path: &Path) -> Result<()> {
    // A READ_ONLY connection can omit CHECK violations. Use a normal handle
    // with SQL writes disabled, pinning the same view for both checks.
    let db = existing(path)?;
    db.execute_batch("PRAGMA trusted_schema=OFF; PRAGMA query_only=ON; BEGIN")?;
    verify(&db, 65)?;
    super::relations::validate(&db)
}

pub(super) fn pages(source: &Connection, out: &mut Connection) -> Result<()> {
    {
        let copier = Backup::new(source, out)?;
        loop {
            match copier.step(128)? {
                StepResult::Done => break,
                StepResult::More => std::thread::yield_now(),
                state => return Err(format!("snapshot interrupted: {state:?}").into()),
            }
        }
    }
    Ok(())
}

fn copy_pages(source: Connection, path: &Path, version: i32) -> Result<()> {
    let mut out = existing(path)?;
    // Defer the fresh partial file's flush to publish(), after verification
    // and before linking. The live source retains its durability settings.
    out.execute_batch("PRAGMA journal_mode=MEMORY; PRAGMA synchronous=OFF")?;
    pages(&source, &mut out)?;
    drop(source);
    // Publish a self-contained file. No live -wal or -shm may be required.
    out.execute_batch("PRAGMA journal_mode=DELETE; PRAGMA query_only=ON; BEGIN")?;
    verify(&out, version)?;
    if version == 65 {
        super::relations::validate(&out)?;
    }
    out.close().map_err(|(_, e)| e)?;
    Ok(())
}

fn snapshot(source: &Path, destination: &Path, accepted: &[i32]) -> Result<()> {
    let input = Connection::open_with_flags(source, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    input.execute_batch("BEGIN")?;
    let version = schema(&input, accepted)?;
    publish(destination, |partial| copy_pages(input, partial, version))
}

pub(super) fn publish(destination: &Path, write: impl FnOnce(&Path) -> Result<()>) -> Result<()> {
    let partial = sibling(destination, ".partial");
    for file in [destination, &partial] {
        for suffix in ["", "-wal", "-shm", "-journal"] {
            if sibling(file, suffix).try_exists()? {
                return Err("snapshot path already occupied".into());
            }
        }
    }
    File::create_new(&partial)?;
    let result = write(&partial).and_then(|()| {
        File::options().write(true).open(&partial)?.sync_all()?;
        // Same directory, atomic publication without replacing existing data.
        fs::hard_link(&partial, destination)?;
        Ok(())
    });
    let _ = fs::remove_file(partial);
    result
}

// Yield CPU to interactive workers without putting snapshot writes and flushes
// in Windows' very-low-priority I/O queue. Preserve any lower caller priority.
#[cfg(windows)]
mod background {
    use windows_sys::Win32::System::Threading::{
        GetCurrentThread, GetThreadPriority, SetThreadPriority, THREAD_PRIORITY_BELOW_NORMAL,
    };

    pub(super) struct Guard(i32);

    pub(super) fn enter() -> Option<Guard> {
        let thread = unsafe { GetCurrentThread() };
        let old = unsafe { GetThreadPriority(thread) };
        // GetThreadPriority returns MAXLONG on error.
        if old == i32::MAX || old <= THREAD_PRIORITY_BELOW_NORMAL {
            return None;
        }
        let changed = unsafe { SetThreadPriority(thread, THREAD_PRIORITY_BELOW_NORMAL) };
        (changed != 0).then(|| Guard(old))
    }

    impl Drop for Guard {
        fn drop(&mut self) {
            unsafe { SetThreadPriority(GetCurrentThread(), self.0) };
        }
    }
}

/// Online, caller-thread operation. Use a maintenance thread, never the GUI.
/// The source read transaction fixes a committed WAL snapshot before copying.
pub fn backup(source: &Path, destination: &Path) -> Result<()> {
    #[cfg(windows)]
    let _priority = background::enter();
    snapshot(source, destination, &[65])
}

/// Restore only an explicitly selected snapshot into a fresh database. Keep
/// the damaged database and sidecars intact for investigation or rollback.
pub fn restore(selected: &Path, fresh: &Path) -> Result<()> {
    if super::package::reader(selected)?.table_exists(None, "_backup_meta")? {
        return super::package::restore(selected, fresh);
    }
    snapshot(selected, fresh, &[64, 65])
}

/// Offline upgrade. The writer reservation protects the interval between
/// the safety snapshot and commit, including against an ordinary SQL writer.
pub(crate) fn upgrade(
    path: &Path,
    safety: &Path,
    first_slice: fn(&Connection) -> Result<bool>,
) -> Result<()> {
    let (mut db, _lease) = exclusive(path, 64, false)?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    snapshot(path, safety, &[64])?;
    tx.execute_batch(MIGRATION)?;
    first_slice(&tx)?;
    tx.pragma_update(None, "user_version", 65)?;
    verify(&tx, 65)?;
    tx.commit()?;
    Ok(())
}
