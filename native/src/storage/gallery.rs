//! Bound session checks. Only a conclusive response for the same binding
//! can change the verdict. Never forward credentials across a redirect.
use super::{Writer, credentials};
use crate::{Result, crawl::{clock, now}};
use reqwest::{blocking::Client, header::{HeaderMap, HeaderValue, COOKIE, AUTHORIZATION}};
use rusqlite::{Connection, OpenFlags};
use serde_json::Value;
use std::{
    collections::HashMap,
    sync::{Arc, LazyLock, Mutex, OnceLock, Weak},
    time::Duration,
};

type Flight = OnceLock<std::result::Result<bool, String>>;
type Key = (std::path::PathBuf, i64, String, u16, String);
// @state-holder In-flight checks share their outcome only while callers overlap.
static CHECKS: LazyLock<Mutex<HashMap<Key, Weak<Flight>>>> = LazyLock::new(Default::default);

pub fn verify_gallery(writer: &Writer, id: i64) -> Result<()> {
    verify_bound(writer, id, None).map(|_| ())
}

pub(crate) fn verify_bound(writer: &Writer, id: i64, wanted: Option<u16>) -> Result<bool> {
    let db = Connection::open_with_flags(&writer.path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let (site, port, cipher, iv): (String, u16, String, String) = db.query_row(
        "SELECT upper(a.platform),p.port,c.cipher,c.iv FROM platform_account a
         JOIN platform_credential c ON c.account_id=a.id
         JOIN site_port p ON p.gallery_account_id=a.id AND p.source=upper(a.platform)
         JOIN gallery_account_health h ON h.account_id=a.id
         WHERE a.id=?1 AND a.status='active' AND p.enabled=1 AND (?2 IS NULL OR p.port=?2)
         ORDER BY p.port LIMIT 1",
        (id, wanted), |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
    )?;
    drop(db);
    let key = (writer.path.clone(), id, site.clone(), port, iv.clone());
    let flight = {
        let mut checks = CHECKS.lock().unwrap();
        checks.retain(|_, weak| weak.strong_count() != 0);
        let weak = checks.entry(key).or_default();
        weak.upgrade().unwrap_or_else(|| {
            let value = Arc::new(OnceLock::new());
            *weak = Arc::downgrade(&value);
            value
        })
    };
    flight.get_or_init(|| {
        let check = || -> Result<bool> {
            let auth = credentials::session(&writer.path, &cipher, &iv, |raw| Ok(serde_json::from_slice(raw)?))?;
            let verdict = probe(&site, port, auth)?;
            writer.submit(true, move |db| {
                let changed = db.execute(
                    "UPDATE gallery_account_health SET login_state=?1,checked_at=unixepoch()
                     WHERE account_id=?2 AND EXISTS(
                       SELECT 1 FROM platform_account a JOIN platform_credential c ON c.account_id=a.id
                       JOIN site_port p ON p.gallery_account_id=a.id AND p.source=upper(a.platform)
                       WHERE a.id=?2 AND a.status='active' AND c.iv=?3 AND p.port=?4
                       AND p.enabled=1 AND p.source=?5)",
                    (verdict, id, iv, port, site),
                )?;
                if changed != 1 {
                    return Err("gallery binding changed".into());
                }
                Ok(())
            })?.recv()??;
            Ok(verdict == "valid")
        };
        check().map_err(|e| e.to_string())
    }).clone().map_err(Into::into)
}

fn probe(site: &str, port: u16, auth: Value) -> Result<&'static str> {
    if matches!(port, 3001 | 7907 | 7911..=7918 | 8377) {
        return Err("reserved gallery port".into());
    }
    let url = match site {
        "WEIBO" => "https://weibo.com/ajax/config/get_config",
        "DEVIANTART" => "https://www.deviantart.com/settings",
        "SKEB" => "https://skeb.jp/api/following_users?limit=1",
        _ => return Err("unsupported gallery probe".into()),
    };
    let mut builder = Client::builder().no_proxy().timeout(Duration::from_secs(8))
        .redirect(reqwest::redirect::Policy::none()).retry(reqwest::retry::never());
    if port != 0 {
        builder = builder.proxy(reqwest::Proxy::https(format!("http://127.0.0.1:{port}"))?);
    }
    let client = builder.build()?;
    let mut request = client.get(url).headers(headers(site, &auth)?);
    if site == "WEIBO" {
        request = request.header("Referer", "https://weibo.com/")
            .header("X-Requested-With", "XMLHttpRequest");
    }
    let lane = clock::key(site, port, false);
    let pool = crate::crawl::pool::pool(format!("{lane}/verify"), None, 2);
    let _permit = pool.try_acquire().map_err(|_| "gallery verification busy")?;
    let spacing = clock::interval(site, false)?;
    if clock::try_admit(&lane, spacing).is_err() {
        return Err("gallery route cooling down".into());
    }
    let follow = (site == "WEIBO").then(|| request.try_clone()).flatten();
    let reply = request.send()?;
    let code = reply.status().as_u16();
    if code == 401 {
        return Ok("lapsed");
    }
    clock::observe_limit(&lane, &reply);
    if matches!(code, 301 | 302 | 303 | 307 | 308) {
        let target = reply.headers().get("location").and_then(|v| v.to_str().ok())
            .unwrap_or_default().to_ascii_lowercase();
        let markers: &[&str] = match site {
            "WEIBO" => &["login.sina.com", "passport.weibo.com", "/login"],
            "DEVIANTART" => &["/users/login", "/_sisu/", "/join"],
            _ => &[],
        };
        if markers.iter().any(|m| target.contains(m)) {
            return Ok("lapsed");
        }
    }
    if code != 200 {
        return Err(format!("inconclusive gallery probe: http_{code}").into());
    }
    use std::io::Read;
    let mut body = String::new();
    reply.take(2_097_153).read_to_string(&mut body)?;
    if body.len() > 2_097_152 || body.contains("Request blocked.") ||
        body.contains("Access to this page has been denied") {
        return Err("inconclusive gallery response".into());
    }
    let data: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
    if site == "WEIBO" && data["ok"] == 1 && weibo(&data).is_none() {
        let mut request = follow.ok_or("missing timeline request")?.build()?;
        *request.url_mut() = "https://weibo.com/ajax/feed/friendstimeline?count=1".parse()?;
        if let Err(due) = clock::try_admit(&lane, spacing) {
            let wait = (due - now()).max(0);
            if wait > spacing {
                return Err("gallery route cooling down".into());
            }
            std::thread::sleep(Duration::from_millis(wait as u64));
            clock::try_admit(&lane, spacing).map_err(|_| "gallery route busy")?;
        }
        let timeline = client.execute(request)?;
        clock::observe_limit(&lane, &timeline);
        if timeline.status().as_u16() == 200 {
            let feed: Value = serde_json::from_reader(timeline.take(2_097_152))?;
            if feed["ok"] == 1 && feed["statuses"].is_array() {
                return Ok("valid");
            }
        }
        return Err("inconclusive timeline response".into());
    }
    let valid = match site {
        "SKEB" => data.is_array().then_some(true),
        "WEIBO" => weibo(&data),
        _ => deviantart(&data, &body),
    };
    match valid {
        Some(true) => Ok("valid"),
        Some(false) => Ok("lapsed"),
        None => Err("inconclusive gallery response".into()),
    }
}

fn weibo(data: &Value) -> Option<bool> {
    let info = &data["data"];
    let user = &info["user"];
    let known = [&info["uid"], &user["id"], &user["idstr"]].into_iter().any(|id| {
        id.as_u64().or_else(|| id.as_str()?.parse().ok()).is_some_and(|n| n > 0)
    });
    if data["ok"] == -100 || info["login"] == false {
        Some(false)
    } else {
        (data["ok"] == 1 && (known || info["login"] == true)).then_some(true)
    }
}

fn deviantart(data: &Value, body: &str) -> Option<bool> {
    if data.is_object() {
        return data["isLoggedIn"].as_bool().or_else(|| data["loggedIn"].as_bool());
    }
    let html = body.to_ascii_lowercase();
    for part in html.split('<').skip(1) {
        let tag = part.split_once('>')?.0;
        let attr = if tag.starts_with("form ") { "action=" }
            else if tag.starts_with("a ") { "href=" }
            else { continue };
        let Some((_, tail)) = tag.split_once(attr) else { continue };
        let Some(quote @ ('"' | '\'')) = tail.chars().next() else { continue };
        let path = tail[1..].split(quote).next()?;
        let base = url::Url::parse("https://www.deviantart.com/settings").ok()?;
        let Ok(target) = base.join(path) else { continue };
        if target.origin() != base.origin() {
            continue;
        }
        let path = target.path().trim_end_matches('/');
        if attr == "action=" && matches!(path, "/_sisu/do/signin" | "/users/login") {
            return Some(false);
        }
        if matches!(path.rsplit('/').next()?, "logout" | "log-out" | "log_out" |
            "signout" | "sign-out" | "sign_out") {
            return Some(true);
        }
    }
    None
}

fn headers(site: &str, auth: &Value) -> Result<HeaderMap> {
    let mut headers = HeaderMap::new();
    if site == "SKEB" {
        let token = auth["access-token"].as_str().ok_or("missing token")?;
        let mut header = HeaderValue::from_str(&format!("Bearer {token}"))?;
        header.set_sensitive(true);
        headers.insert(AUTHORIZATION, header);
    } else {
        let cookies = auth["cookies"].as_object().ok_or("missing cookies")?.iter()
            .map(|(k,v)| Ok(format!("{k}={}", v.as_str().ok_or("invalid cookie")?)))
            .collect::<Result<Vec<_>>>()?;
        if cookies.is_empty() {
            return Err("missing cookies".into());
        }
        let mut header = HeaderValue::from_str(&cookies.join("; "))?;
        header.set_sensitive(true);
        headers.insert(COOKIE, header);
    }
    Ok(headers)
}

pub(crate) fn catalog_headers(path: &std::path::Path, site: &str, id: i64, iv: &str) -> Result<HeaderMap> {
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let cipher: String = db.query_row(
        "SELECT cipher FROM platform_credential WHERE account_id=? AND iv=?",
        (id,iv), |r| r.get(0))?;
    credentials::session(path, &cipher, iv, |bytes| headers(site, &serde_json::from_slice(bytes)?))
}
