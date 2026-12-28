//! Qualification for explicitly bound Pixiv listeners. Keep the anonymous
//! catalog independent; a saved account must prove both exit and identity.
use super::{Writer, credentials};
use crate::{Result, crawl::clock};
use reqwest::{blocking::Client, header::{HeaderValue, COOKIE}};
use rusqlite::{Connection, OpenFlags, OptionalExtension};
use serde_json::Value;
use std::{collections::HashMap, io::Read, net::Ipv4Addr, path::PathBuf,
    sync::{Mutex, LazyLock}, time::{Duration, Instant}};

type Binding = (i64, String);
type Key = (PathBuf, u16);
struct Evidence {
    revision: Binding,
    exit: Option<Ipv4Addr>,
    started: Instant,
}

// @state-holder One generation per library and listener. Publishing stale
// observations must not revoke a newer manual qualification.
static EXITS: LazyLock<Mutex<HashMap<Key, Evidence>>> = LazyLock::new(Default::default);

fn binding(db: &Connection, port: u16) -> Result<Option<Binding>> {
    Ok(db.query_row(
        "SELECT a.id,c.iv FROM port_account p
         JOIN platform_account a ON a.id=p.saved_account_id
         JOIN platform_credential c ON c.account_id=a.id
         JOIN site_port s ON s.source='P' AND s.port=p.port AND s.enabled=1
         WHERE p.port=? AND upper(a.platform)='P' AND a.status='active'",
        [port], |r| Ok((r.get(0)?,r.get(1)?)),
    ).optional()?)
}

// @state-holder Background refresh and first-use admission can race. Keep manual checks
// independent: the generation comparison below protects their results.
static AUTOMATIC: Mutex<()> = Mutex::new(());

pub(crate) fn eligible(path: &std::path::Path, ports: Vec<u16>) -> Result<Vec<u16>> {
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let mut selected = ready_ports(&db, &ports)?;
    if selected.is_empty() {
        automatic(path, None)?;
        selected = ready_ports(&db, &ports)?;
    }
    if selected.is_empty() {
        return Err("no independent verified Pixiv listener".into());
    }
    Ok(selected)
}

fn ready_ports(db: &Connection, ports: &[u16]) -> Result<Vec<u16>> {
    let root = std::path::Path::new(db.path().ok_or("missing database path")?).canonicalize()?;
    let mut selected = Vec::new();
    for &port in ports.iter() {
        let Some(revision) = binding(db, port)? else { continue };
        let exits = EXITS.lock().unwrap();
        if exits.get(&(root.clone(), port)).is_some_and(|e|
            e.revision == revision && e.exit.is_some()
                && e.started.elapsed() < Duration::from_secs(1800)) {
            selected.push(port);
        }
    }
    Ok(selected)
}

fn public_ip(raw: &str) -> Result<Ipv4Addr> {
    let ip: Ipv4Addr = raw.trim().parse()?;
    if matches!(ip.octets(),
        [0 | 10 | 127 | 224..=255, ..] | [100,64..=127,..] | [169,254,..] |
        [172,16..=31,..] | [192,0,0 | 2,_] | [192,88,99,_] | [192,168,..] |
        [198,18 | 19,..] | [198,51,100,_] | [203,0,113,_]) {
        return Err("unverified public exit".into());
    }
    Ok(ip)
}

fn signed_in(page: &str, uid: &str) -> Result<()> {
    let script = page.split("<script").find_map(|s| {
        let (attrs, body) = s.split_once('>')?;
        if !attrs.split_ascii_whitespace().any(|a| matches!(a,
            "id=\"__NEXT_DATA__\"" | "id='__NEXT_DATA__'")) {
            return None;
        }
        Some(body.split_once("</script>")?.0)
    }).ok_or("Pixiv session unverified")?;
    let v: Value = serde_json::from_str(script)?;
    let state: Value = serde_json::from_str(v["props"]["pageProps"]["serverSerializedPreloadedState"]
        .as_str().ok_or("missing Pixiv state")?)?;
    let user = &state["userData"]["self"];
    let id = user.get("userId").or_else(|| user.get("id")).ok_or("login required")?;
    if uid.parse::<u64>().is_ok_and(|n| n > 0 && n.to_string() == uid)
        && (id == uid || id.as_u64().is_some_and(|n| n.to_string() == uid)) {
        return Ok(());
    }
    Err("Pixiv identity mismatch".into())
}

fn observe(client: &Client, cookie: HeaderValue, uid: &str, port: u16) -> Result<Ipv4Addr> {
    let mut raw = String::new();
    client.get("https://api.ipify.org").send()?.error_for_status()?.take(64).read_to_string(&mut raw)?;
    let ip = public_ip(&raw)?;
    let lane = clock::key("P", port, false);
    clock::try_admit(&lane, clock::interval("P", false)?)
        .map_err(|_| "Pixiv listener cooling down")?;
    let page = client.get("https://www.pixiv.net/").header(COOKIE, cookie).send()?;
    clock::observe_limit(&lane, &page);
    page.error_for_status_ref()?;
    if page.status().as_u16() != 200 || page.headers().contains_key("cf-mitigated") {
        return Err("Pixiv homepage unavailable".into());
    }
    let mut body = String::new();
    page.take(8 << 20).read_to_string(&mut body)?;
    signed_in(&body, uid)?;
    Ok(ip)
}

pub fn verify_pixiv(writer: &Writer, account: i64) -> Result<Vec<u16>> {
    let (ready, _) = qualify(&writer.path, Some(account), None)?;
    if ready.is_empty() {
        return Err("no independent verified Pixiv listener".into());
    }
    Ok(ready)
}

type Retry = HashMap<u16, Instant>;

pub fn refresh_pixiv(writer: &Writer, mut busy: tokio::sync::watch::Receiver<bool>,
    stop: std::sync::mpsc::Receiver<()>) -> Result<()> {
    let mut pending = None;
    const DELAYS: [u64; 3] = [15, 30, 30];
    let mut delay = DELAYS.into_iter();
    loop {
        while *busy.borrow_and_update() {
            if stop.recv_timeout(Duration::from_millis(100)) !=
                Err(std::sync::mpsc::RecvTimeoutError::Timeout) {
                return Ok(());
            }
        }
        if stop.try_recv() != Err(std::sync::mpsc::TryRecvError::Empty) {
            return Ok(());
        }
        let retry = automatic(&writer.path, pending.as_ref())?;
        let seconds = match delay.next() {
            Some(seconds) if !retry.is_empty() => {
                pending = Some(retry);
                seconds
            }
            _ => {
                pending = None;
                delay = DELAYS.into_iter();
                600
            }
        };
        if stop.recv_timeout(Duration::from_secs(seconds)) !=
            Err(std::sync::mpsc::RecvTimeoutError::Timeout) {
            return Ok(());
        }
    }
}

fn automatic(path: &std::path::Path, pending: Option<&Retry>) -> Result<Retry> {
    let _guard = AUTOMATIC.lock().unwrap();
    Ok(qualify(path, None, pending)?.1)
}

fn qualify(path: &std::path::Path, account: Option<i64>, pending: Option<&Retry>) -> Result<(Vec<u16>, Retry)> {
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let root = path.canonicalize()?;
    let mut query = db.prepare(
        "SELECT p.port,a.account_uid,c.cipher,c.iv,a.id FROM port_account p
         JOIN platform_account a ON a.id=p.saved_account_id
         JOIN platform_credential c ON c.account_id=a.id
         JOIN site_port s ON s.port=p.port AND s.source='P' AND s.enabled=1
         WHERE (?1 IS NULL OR a.id=?1) AND upper(a.platform)='P' AND a.status='active'
         AND p.port BETWEEN 7911 AND 7918 ORDER BY p.port")?;
    let rows = query.query_map([account], |r| Ok((r.get::<_,u16>(0)?,r.get::<_,String>(1)?,
        r.get::<_,String>(2)?,r.get::<_,String>(3)?,r.get::<_,i64>(4)?)))?.collect::<rusqlite::Result<Vec<_>>>()?;
    let mut probes = Vec::new();
    for (port, uid, cipher, iv, account_id) in rows {
        let key = (root.clone(), port);
        let revision = (account_id, iv.clone());
        let started = {
            let mut exits = EXITS.lock().unwrap();
            let previous = exits.get(&key);
            if let Some(retry) = pending {
                let Some(expected) = retry.get(&port) else { continue };
                if previous.is_none_or(|e| e.started != *expected || e.revision != revision) {
                    continue;
                }
            } else if account.is_none() && previous.is_some_and(|e|
                e.revision == revision && e.started.elapsed() < Duration::from_secs(600)) {
                continue;
            }
            let started = Instant::now();
            exits.insert(key.clone(), Evidence { revision: revision.clone(), exit: None, started });
            started
        };
        let path = root.clone();
        let probe = std::thread::spawn(move || -> Result<Ipv4Addr> {
            let header = credentials::session(&path, &cipher, &iv, |raw| {
                let mut value = HeaderValue::from_bytes(raw)?;
                value.set_sensitive(true);
                Ok(value)
            })?;
            let client = Client::builder().no_proxy().redirect(reqwest::redirect::Policy::none())
                .retry(reqwest::retry::never()).timeout(Duration::from_secs(8))
                .proxy(reqwest::Proxy::https(format!("http://127.0.0.1:{port}"))?).build()?;
            let runtime = std::env::var_os("R275_CLASH_RUNTIME_FILE").map(PathBuf::from);
            let alias = || runtime.as_deref().map(|file| super::listener_alias(file, port)).transpose();
            let before = alias()?;
            let ip = observe(&client, header, &uid, port)?;
            if alias()? != before {
                return Err("Pixiv listener changed during qualification".into());
            }
            Ok(ip)
        });
        probes.push((key, started, revision, probe));
    }
    let mut ready = Vec::new();
    let mut retry = Retry::new();
    for (key, started, revision, probe) in probes {
        let ip = match probe.join() {
            Ok(Ok(ip)) => ip,
            Ok(Err(error)) => {
                if error.downcast_ref::<reqwest::Error>().is_some_and(|e|
                    e.is_timeout() || e.is_connect() || e.is_body() ||
                    e.status().is_some_and(|s| matches!(s.as_u16(), 502..=504))) {
                    retry.insert(key.1, started);
                }
                continue;
            }
            Err(_) => return Err("Pixiv probe thread failed".into()),
        };
        if binding(&db, key.1)?.as_ref() != Some(&revision) { continue }
        let mut exits = EXITS.lock().unwrap();
        if exits.get(&key).is_none_or(|e| e.started != started) { continue }
        if exits.iter().any(|((path,other),e)| path == &root && *other != key.1
            && e.started.elapsed() < Duration::from_secs(1800) && e.exit == Some(ip)) {
            continue;
        }
        ready.push(key.1);
        exits.insert(key, Evidence { revision, exit: Some(ip), started });
    }
    Ok((ready, retry))
}
