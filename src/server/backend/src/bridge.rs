use crate::foreground::{Foreground, Lease};
use axum::{
    body::Body,
    extract::{Request, State},
    http::StatusCode,
    response::Response,
};
use hyper::{
    body::{Body as HttpBody, Bytes, Frame, Incoming, SizeHint},
    client::conn::http1,
};
use hyper_util::rt::TokioIo;
use std::{
    pin::Pin,
    sync::Arc,
    task::{Context, Poll},
    time::Duration,
};
use tokio::{
    net::windows::named_pipe::{ClientOptions, NamedPipeClient},
    task::JoinHandle,
    time::sleep,
};

#[derive(Clone)]
pub struct Domain {
    pub pipe: Arc<str>,
    pub foreground: Foreground,
}

// Each request owns its pipe driver through the last frame. In particular,
// cancelling an idle SSE stream must immediately notify the publisher.
struct Driver {
    task: JoinHandle<()>,
    _lease: Option<Lease>,
}

impl Drop for Driver {
    fn drop(&mut self) {
        self.task.abort();
    }
}

struct Stream {
    body: Incoming,
    _driver: Driver,
}

impl HttpBody for Stream {
    type Data = Bytes;
    type Error = hyper::Error;

    fn poll_frame(
        mut self: Pin<&mut Self>,
        cx: &mut Context<'_>,
    ) -> Poll<Option<Result<Frame<Bytes>, hyper::Error>>> {
        Pin::new(&mut self.body).poll_frame(cx)
    }

    fn is_end_stream(&self) -> bool {
        self.body.is_end_stream()
    }
    fn size_hint(&self) -> SizeHint {
        self.body.size_hint()
    }
}

async fn connect(pipe: &str) -> std::io::Result<NamedPipeClient> {
    // Windows returns ERROR_PIPE_BUSY until libuv posts another accept.
    loop {
        match ClientOptions::new().open(pipe) {
            Err(e) if e.raw_os_error() == Some(231) => sleep(Duration::from_millis(1)).await,
            result => return result,
        }
    }
}

pub async fn dispatch(State(domain): State<Domain>, req: Request) -> Result<Response, StatusCode> {
    let lease = domain.foreground.enter(req.uri().path());
    let io = connect(&domain.pipe)
        .await
        .map_err(|_| StatusCode::BAD_GATEWAY)?;
    let (mut sender, connection) = http1::handshake(TokioIo::new(io))
        .await
        .map_err(|_| StatusCode::BAD_GATEWAY)?;
    let driver = Driver {
        task: tokio::spawn(async move {
            let _ = connection.await;
        }),
        _lease: lease,
    };
    let response = sender
        .send_request(req)
        .await
        .map_err(|_| StatusCode::BAD_GATEWAY)?;
    Ok(response.map(|body| {
        Body::new(Stream {
            body,
            _driver: driver,
        })
    }))
}
