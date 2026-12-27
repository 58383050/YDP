use crate::loopback;
use std::{
    io::{BufRead, BufReader, Write},
    sync::mpsc,
    thread,
    time::Duration,
};

// Each fixture owns one high loopback port. Record the actual request targets,
// including duplicates and speculative requests, without waiting for a fixed count.
pub(super) fn observe(
    reply: impl Fn(usize, &str) -> (u16, Vec<u8>) + Send + 'static,
    drive: impl FnOnce(u16),
) -> Vec<String> {
    let listener = loopback::listen().unwrap();
    let port = listener.local_addr().unwrap().port();
    listener.set_nonblocking(true).unwrap();
    let (end, stop) = mpsc::channel();
    let worker = thread::spawn(move || {
        let mut paths = vec![];
        loop {
            let mut socket = match listener.accept() {
                Ok((stream, _)) => stream,
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    if !matches!(
                        stop.recv_timeout(Duration::from_millis(2)),
                        Err(mpsc::RecvTimeoutError::Timeout)
                    ) {
                        return paths;
                    }
                    continue;
                }
                Err(e) => panic!("{e}"),
            };
            socket.set_nonblocking(false).unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut lines = BufReader::new(&socket).lines();
            let Some(Ok(line)) = lines.next() else {
                continue;
            };
            assert!(line.starts_with("GET "));
            for header in lines {
                let header = header.unwrap().to_lowercase();
                if header.is_empty() {
                    break;
                }
                assert!(!header.starts_with("cookie:") && !header.starts_with("authorization:"));
            }
            let path = line.split_whitespace().nth(1).unwrap();
            let (status, bytes) = reply(paths.len(), path);
            paths.push(path.to_owned());
            // Closing the desktop can cancel an in-flight download after the GET.
            if write!(
                socket,
                "HTTP/1.1 {status} Fixture\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                bytes.len()
            )
            .is_ok()
            {
                let _ = socket.write_all(&bytes);
            }
        }
    });
    drive(port);
    end.send(()).unwrap();
    worker.join().unwrap()
}
