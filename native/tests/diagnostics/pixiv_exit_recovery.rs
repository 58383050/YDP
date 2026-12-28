use crate::*;

#[test]
fn rate_limited_api_does_not_block_another_exit_or_the_image_lane() -> Result<()> {
    let temp = sample()?;
    let events = serde_json::json!([
        {"site":"P","port":7911,"at":100},
        {"site":"P","port":7911,"at":110,"result":"http_429","after":"5"},
        {"site":"P","port":7911,"at":1800},
        {"site":"P","port":7912,"at":1800},
        {"site":"P","port":7911,"at":1800,"image":true},
        {"site":"P","port":7911,"at":5109},
        {"site":"P","port":7911,"at":5110}
    ]);
    let output = crawl(temp.path(), &["timeline",&events.to_string()])?;
    assert_eq!(output[1]["clock"]["cool"],5110);
    let grants: Vec<_> = output.as_array().unwrap().iter().map(|e| e["granted"].as_bool().unwrap()).collect();
    assert_eq!(grants,[true,false,false,true,true,false,true]);
    Ok(())
}

#[test]
fn an_enabled_listener_without_credentials_is_not_qualified() -> Result<()> {
    let temp = sample()?;
    let path = temp.path().join("sample.db");
    let db = Connection::open(&path)?;
    db.execute_batch("INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(1,'P','71','fixture',1);
        INSERT OR REPLACE INTO site_port(source,port,enabled) VALUES('P',7911,1);
        INSERT INTO port_account(port,saved_account_id) VALUES(7911,1)")?;
    let writer = r275_lab::storage::Writer::open(&path)?;
    let error = r275_lab::storage::verify_pixiv(&writer,1).unwrap_err();
    assert!(error.to_string().contains("no independent verified Pixiv listener"));
    writer.shutdown()
}

#[test]
fn interrupted_controller_read_re_resolves_selector_without_writing() -> Result<()> {
    let dir = tempfile::tempdir()?;
    let config = dir.path().join("runtime.yaml");
    let listener = loopback::listen()?;
    fs::write(&config, format!("external-controller: {}\n", listener.local_addr()?))?;
    let server = thread::spawn(move || -> Result<Vec<String>> {
        let mut calls = Vec::new();
        for body in [None, Some(r#"{"name":"PX-7911","type":"Selector","now":"leaf","all":["leaf"]}"#),
            Some(r#"{"name":"leaf","type":"Shadowsocks"}"#)] {
            let (mut socket, _) = listener.accept()?;
            socket.set_read_timeout(Some(Duration::from_secs(4)))?;
            let mut lines = BufReader::new(&socket).lines();
            calls.push(lines.next().ok_or("missing controller request")??);
            for line in lines {
                if line?.is_empty() { break; }
            }
            if let Some(body) = body {
                write!(socket,"HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",body.len())?;
            }
        }
        Ok(calls)
    });
    let alias = r275_lab::storage::listener_alias(&config,7911)?;
    assert!(alias.starts_with("node-") && alias.len() == 21 && !alias.contains("leaf"));
    assert_eq!(server.join().unwrap()?, [
        "GET /proxies/PX-7911 HTTP/1.1",
        "GET /proxies/PX-7911 HTTP/1.1",
        "GET /proxies/leaf HTTP/1.1",
    ]);
    Ok(())
}
