mod bridge;
mod foreground;
mod reader;

use axum::Router;
use bridge::{dispatch, Domain};
use foreground::Foreground;
use napi::{Error, Result};
use napi_derive::napi;
use std::{
    net::{Ipv4Addr, TcpListener},
    thread,
    time::Duration,
};
use tokio::{runtime::Builder, sync::oneshot, time::timeout};

// @state-holder Exactly one public listener and one I/O thread per server.
#[napi]
pub struct Listener {
    port: u16,
    foreground: Foreground,
    shutdown: Option<oneshot::Sender<()>>,
    worker: Option<thread::JoinHandle<()>>,
}

fn io_error(error: std::io::Error) -> Error {
    Error::from_reason(error.to_string())
}

#[napi]
impl Listener {
    #[napi(constructor)]
    pub fn listen(port: u32, pipe: String) -> Result<Self> {
        let port = u16::try_from(port).map_err(|_| Error::from_reason("Invalid port"))?;
        let socket = TcpListener::bind((Ipv4Addr::LOCALHOST, port)).map_err(io_error)?;
        socket.set_nonblocking(true).map_err(io_error)?;
        let port = socket.local_addr().map_err(io_error)?.port();
        let runtime = Builder::new_current_thread()
            .enable_all()
            .build()
            .map_err(io_error)?;
        let listener = {
            let _context = runtime.enter();
            tokio::net::TcpListener::from_std(socket).map_err(io_error)?
        };
        let foreground = Foreground::default();
        let domain = Domain {
            pipe: pipe.into(),
            foreground: foreground.clone(),
        };
        let (shutdown, stop) = oneshot::channel();
        let worker = thread::Builder::new()
            .name("r275-http".into())
            .spawn(move || {
                runtime.block_on(async move {
                    let app = Router::new().fallback(dispatch).with_state(domain);
                    let (close, signal) = oneshot::channel();
                    let serving = axum::serve(listener, app).with_graceful_shutdown(async {
                        let _ = signal.await;
                    });
                    let task = tokio::spawn(async move { serving.await });
                    let _ = stop.await;
                    let _ = close.send(());
                    // A client stalled on static bytes cannot hold process exit open.
                    let _ = timeout(Duration::from_secs(2), task).await;
                });
            })
            .map_err(io_error)?;
        Ok(Self {
            port,
            foreground,
            shutdown: Some(shutdown),
            worker: Some(worker),
        })
    }

    #[napi(getter)]
    pub fn port(&self) -> u16 {
        self.port
    }

    #[napi]
    pub fn busy(&self) -> bool {
        self.foreground.busy()
    }

    #[napi]
    pub fn stop(&mut self) {
        if let Some(tx) = self.shutdown.take() {
            let _ = tx.send(());
        }
    }

    #[napi]
    pub fn drain(&mut self) {
        if let Some(worker) = self.worker.take() {
            let _ = worker.join();
        }
    }
}
