//! Lifetime of a desktop session, including optional catalog work.
use crate::{Result, sample::Snapshot};
use r275_lab::{crawl, matrix, storage::Writer};
use std::{
    path::Path,
    sync::Arc,
    thread::{self, JoinHandle},
    time::Duration,
};
use tokio::sync::watch;

// @state-holder The UI publishes demand. Only the service threads wait for
// permits and receipts. Closing the view releases the hold and drains work.
pub struct Runtime {
    pub writer: Arc<Writer>,
    pub busy: watch::Sender<bool>,
    services: Vec<JoinHandle<Result<()>>>,
}

impl Runtime {
    pub fn open(args: Vec<String>) -> Result<(Snapshot, Self)> {
        let data = Snapshot::open()?;
        let writer = Arc::new(Writer::open(Path::new("sample.db"))?);
        let (busy, rx) = watch::channel(true);
        let mut services = Vec::new();
        if !args.is_empty() {
            let shared = writer.clone();
            services.push(thread::spawn(move || crawl::run(&shared, &args, rx)));
        }
        if data.converting {
            let shared = writer.clone();
            let mut rx = busy.subscribe();
            services.push(thread::spawn(move || {
                let runtime = tokio::runtime::Builder::new_current_thread().build()?;
                matrix::migrate_when_idle(&shared, || {
                    runtime
                        .block_on(rx.wait_for(|busy| !*busy))
                        .map_err(|_| "view gone")?;
                    Ok(())
                })
            }));
        }
        Ok((
            data,
            Self {
                writer,
                busy,
                services,
            },
        ))
    }
    pub fn finish(self) -> Result<()> {
        self.busy.send_replace(false);
        let mut result = Ok(());
        for service in self.services {
            let completed = service.join().map_err(|_| "service worker failed")?;
            result = result.and(completed);
        }
        let writer = Arc::try_unwrap(self.writer).map_err(|_| "outstanding writer owner")?;
        writer.drain(Duration::from_secs(5))?;
        writer.shutdown()?;
        result
    }
}
