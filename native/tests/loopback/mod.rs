use std::{
    io,
    net::{Ipv4Addr, TcpListener},
};

// This host's ephemeral range includes the reserved application port 3001.
// Bind directly in the high range and hold the listener until the test ends.
pub fn listen() -> io::Result<TcpListener> {
    for offset in 0..16384 {
        let port = 49152 + ((std::process::id() + offset) % 16384) as u16;
        match TcpListener::bind((Ipv4Addr::LOCALHOST, port)) {
            Err(e) if e.kind() == io::ErrorKind::AddrInUse => continue,
            result => return result,
        }
    }
    Err(io::ErrorKind::AddrInUse.into())
}
