use super::{Phase, Shared, Work};
use crate::Result;
use rusqlite::{Connection, TransactionBehavior};
use std::{
    panic::{AssertUnwindSafe, catch_unwind},
    time::{Duration, Instant},
};

fn take(shared: &Shared) -> Option<Work> {
    let mut queue = shared.queue.lock().unwrap();
    loop {
        if let Some(work) = queue.next() {
            return Some(work);
        }
        if queue.phase == Phase::Closed {
            return None;
        }
        queue = shared.changed.wait(queue).unwrap();
    }
}

fn batch(db: &mut Connection, shared: &Shared, first: Work) -> usize {
    let background = matches!(&first, Work::Background(_));
    let (Work::Background(mut entry) | Work::Single(mut entry)) = first;
    let mut replies = Vec::with_capacity(if background { 32 } else { 1 });
    let mut outcomes = Vec::new();
    let result = (|| -> Result<()> {
        replies.push(entry.reply);
        let mut tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let start = Instant::now();
        loop {
            let item = tx.savepoint()?;
            let outcome = catch_unwind(AssertUnwindSafe(|| (entry.run)(&item)))
                .unwrap_or_else(|_| Err("write job panicked".into()));
            match outcome {
                Ok(()) => {
                    item.commit()?;
                    outcomes.push(Ok(()));
                }
                // SQLITE_FULL can already have rolled back the outer transaction.
                // Keep its original diagnostic instead of a missing savepoint error.
                Err(error) if item.is_autocommit() => return Err(error),
                Err(error) => {
                    item.finish()?;
                    outcomes.push(Err(error));
                }
            }
            if !background || replies.len() == 32 || start.elapsed() >= Duration::from_millis(2) {
                break;
            }
            let Some(next) = shared.queue.lock().unwrap().extend_batch() else {
                break;
            };
            entry = next;
            replies.push(entry.reply);
        }
        tx.commit()?;
        Ok(())
    })();
    let count = replies.len();
    match result {
        Ok(()) => {
            for (reply, outcome) in replies.into_iter().zip(outcomes) {
                let _ = reply.send(outcome);
            }
        }
        Err(error) => {
            for reply in replies {
                let _ = reply.send(Err(format!("transaction aborted: {error}").into()));
            }
        }
    }
    count
}

pub(super) fn serve(mut db: Connection, shared: &Shared) -> Result<bool> {
    let path = std::path::PathBuf::from(db.path().ok_or("missing database path")?);
    let (stop, rx) = std::sync::mpsc::channel::<()>();
    let maintenance = std::thread::Builder::new().name("wal-maintenance".into()).spawn(move || {
        while let Err(std::sync::mpsc::RecvTimeoutError::Timeout) =
            rx.recv_timeout(Duration::from_secs(1))
        {
            if let Err(error) = super::lifecycle::maintain(&path) {
                eprintln!("WAL maintenance: {error}");
            }
        }
    })?;
    while let Some(first) = take(shared) {
        let completed = batch(&mut db, shared, first);
        let mut queue = shared.queue.lock().unwrap();
        queue.outstanding -= completed;
        if queue.outstanding == 0 {
            shared.changed.notify_all();
        }
    }
    drop(stop);
    maintenance.join().map_err(|_| "WAL maintenance panicked")?;
    let drained = super::lifecycle::truncate(&db)?;
    db.close().map_err(|(_, error)| error)?;
    Ok(drained)
}
