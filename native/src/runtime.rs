//! Lifetime of a desktop session, including optional catalog work.
use crate::{Result, sample::Snapshot};
use r275_lab::{crawl, matrix, storage::Writer};
use std::{
    path::Path,
    sync::{Arc, mpsc},
    thread::{self, JoinHandle},
    time::Duration,
};
use tokio::sync::watch;

// @state-holder The UI publishes demand. Only the service threads wait for
// permits and receipts. Closing the view releases the hold and drains work.
pub struct Runtime {
    pub writer: Arc<Writer>,
    pub original: r275_lab::download::PreviewCache,
    pub busy: watch::Sender<bool>,
    services: Vec<JoinHandle<Result<()>>>,
    close: [mpsc::Sender<()>; 2],
}

impl Runtime {
    pub fn open(args: Vec<String>) -> Result<(Snapshot, Self)> {
        let writer = Arc::new(Writer::open_desktop(Path::new("sample.db"))?);
        r275_lab::media::check_jxl()?;
        let data = Snapshot::open()?;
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
        let (end_probes, stop_probes) = mpsc::channel();
        let shared = writer.clone();
        let demand = busy.subscribe();
        services.push(thread::spawn(move || {
            r275_lab::storage::refresh_pixiv(&shared, demand, stop_probes)
        }));
        let (close, stop) = mpsc::channel();
        let idle = busy.subscribe();
        services.push(thread::spawn(move || {
            let mut interval = 30;
            while let Err(mpsc::RecvTimeoutError::Timeout) =
                stop.recv_timeout(Duration::from_secs(interval))
            {
                if *idle.borrow() {
                    continue;
                }
                interval = match r275_lab::storage::maintain(Path::new("sample.db")) {
                    Ok("already_saved" | "saved") => 1800,
                    Ok(_) => 300,
                    Err(error) => {
                        eprintln!("管理备份未完成，稍后重试：{error}");
                        60
                    }
                }
            }
            Ok(())
        }));
        Ok((
            data,
            Self {
                writer,
                original: Default::default(),
                busy,
                services,
                close: [close, end_probes],
            },
        ))
    }
    pub fn finish(self) -> Result<()> {
        drop(self.close);
        self.busy.send_replace(false);
        let mut result = Ok(());
        for service in self.services {
            let completed = service.join().map_err(|_| "service worker failed")?;
            result = result.and(completed);
        }
        let writer = Arc::try_unwrap(self.writer).map_err(|_| "outstanding writer owner")?;
        if result.is_ok() {
            writer.drain(Duration::from_secs(5))?;
        }
        writer.shutdown()?;
        result
    }
}
