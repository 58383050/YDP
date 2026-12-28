//! Fixed directory origins. A bound session is restricted to one site and port.
use super::{Job, feeds};
use crate::Result;
use reqwest::{Client, Proxy, redirect, retry};
use serde_json::{Value, json};
use std::time::Duration;
use url::Url;

pub(super) struct Page {
    pub posts: Vec<Post>,
    pub next: Option<Value>,
}

pub(super) struct Post {
    pub pid: String,
    pub origin: String,
    pub tags: Vec<String>,
    pub count: Option<i64>,
    pub published: Option<String>,
}

pub(super) struct Reply {
    pub code: String,
    pub retry: Option<String>,
    pub page: Option<Page>,
}

fn failure(code: impl Into<String>) -> Reply {
    Reply {
        code: code.into(),
        retry: None,
        page: None,
    }
}

pub(super) fn client(proxy: Option<u16>, headers: reqwest::header::HeaderMap) -> Result<Client> {
    let mut builder = Client::builder()
        .no_proxy()
        .default_headers(headers)
        .user_agent("R275/0.1 (public catalog)")
        .redirect(redirect::Policy::none())
        .retry(retry::never())
        .connect_timeout(Duration::from_secs(8))
        .timeout(Duration::from_secs(25));
    if let Some(port) = proxy {
        builder = builder.proxy(Proxy::https(format!("http://127.0.0.1:{port}"))?);
    }
    Ok(builder.build()?)
}

fn domain(site: &str) -> Result<&'static str> {
    Ok(match site {
        "Y" => "https://yande.re",
        "D" => "https://danbooru.donmai.us",
        "P" => "https://www.pixiv.net",
        "S" => "https://www.sakugabooru.com",
        "G" => "https://gelbooru.com",
        "R34" => "https://api.rule34.xxx",
        _ => feeds::domain(site).ok_or("unsupported public catalog")?,
    })
}

pub(super) fn validate(site: &str, uid: &str) -> Result<()> {
    domain(site)?;
    if feeds::domain(site).is_some() {
        return feeds::validate(site, uid);
    }
    if uid.is_empty()
        || uid
            .chars()
            .any(|c| c.is_control() || c.is_whitespace() || ":*".contains(c))
        || uid.starts_with(['-', '~'])
        || (site == "P" && uid.parse::<u64>().unwrap_or(0) == 0)
    {
        return Err("expected one artist tag or Pixiv uid".into());
    }
    Ok(())
}

fn url(job: &Job, fixture: Option<u16>) -> Result<Url> {
    let site = job.site.as_str();
    let mut url = match fixture {
        Some(p) => Url::parse(&format!("http://127.0.0.1:{p}"))?,
        None => Url::parse(domain(site)?)?,
    };
    let cursor = &job.progress["cursor"];
    if feeds::domain(site).is_some() {
        return feeds::url(job, url);
    }
    if site == "P" {
        let ids = cursor.as_array();
        let path = if ids.is_some() { "illusts" } else { "all" };
        url.set_path(&format!("/ajax/user/{}/profile/{path}", job.uid));
        if let Some(ids) = ids {
            let mut q = url.query_pairs_mut();
            for id in ids.iter().take(48) {
                q.append_pair("ids[]", id.as_str().ok_or("invalid PID")?);
            }
            q.append_pair("work_category", "illustManga")
                .append_pair("is_first_page", "0");
        }
    } else {
        let page = cursor.as_u64().ok_or("invalid page")?;
        if matches!(site, "G" | "R34") {
            url.set_path("/index.php");
            url.query_pairs_mut()
                .extend_pairs([
                    ("page", "dapi"),
                    ("s", "post"),
                    ("q", "index"),
                    ("json", "1"),
                ])
                .append_pair("pid", &(page - 1).to_string());
        } else {
            url.set_path(if site == "D" {
                "/posts.json"
            } else {
                "/post.json"
            });
            url.query_pairs_mut().append_pair("page", &page.to_string());
        }
        url.query_pairs_mut()
            .append_pair("limit", "100")
            .append_pair("tags", &job.uid);
    }
    Ok(url)
}

pub(super) async fn fetch(client: &Client, job: &Job, fixture: Option<u16>) -> Result<Reply> {
    let target = url(job, fixture)?;
    let request = feeds::request(client, target, job)?;
    let response = request.header("Accept", "application/json").send().await;
    let mut response = match response {
        Ok(r) => r,
        Err(e) => {
            return Ok(failure(if e.is_timeout() {
                "timeout"
            } else {
                "connection"
            }));
        }
    };
    let headers = response.headers();
    if response.status().as_u16() != 200 {
        let mut result = failure(format!("http_{}", response.status().as_u16()));
        result.retry = headers
            .get("retry-after")
            .and_then(|v| v.to_str().ok())
            .map(str::to_owned);
        return Ok(result);
    }
    if headers.contains_key("x-requires-login")
        || headers
            .get("cf-mitigated")
            .is_some_and(|v| v == "challenge")
    {
        return Ok(failure("restricted"));
    }
    let mut bytes = Vec::new();
    loop {
        match response.chunk().await {
            Ok(None) => break,
            Ok(Some(buf)) if bytes.len() + buf.len() <= 8 * 1024 * 1024 => {
                bytes.extend_from_slice(&buf)
            }
            Ok(_) => return Ok(failure("oversize")),
            Err(e) => {
                return Ok(failure(if e.is_timeout() {
                    "timeout"
                } else {
                    "read_failed"
                }));
            }
        }
    }
    let page = serde_json::from_slice(&bytes)
        .ok()
        .and_then(|data| decode(job, &data));
    Ok(Reply {
        code: if page.is_some() {
            "ok"
        } else {
            "invalid_catalog"
        }
        .into(),
        retry: None,
        page,
    })
}

fn post(site: &str, row: &Value) -> Option<Post> {
    let pid = match &row["id"] {
        Value::String(v) => v.parse::<u64>().ok()?,
        v => v.as_u64()?,
    };
    if pid == 0 {
        return None;
    }
    let origin = match site {
        "D" => format!("{}/posts/{pid}", domain(site).ok()?),
        "P" => format!("https://www.pixiv.net/artworks/{pid}"),
        "G" => format!("https://gelbooru.com/index.php?page=post&s=view&id={pid}"),
        "R34" => format!("https://rule34.xxx/index.php?page=post&s=view&id={pid}"),
        _ => format!("{}/post/show/{pid}", domain(site).ok()?),
    };
    let tags = match &row[if site == "D" { "tag_string" } else { "tags" }] {
        Value::Array(list) => list
            .iter()
            .map(|v| v.as_str().map(str::to_owned))
            .collect::<Option<_>>()?,
        Value::String(s) => s.split_whitespace().map(str::to_owned).collect(),
        _ => return None,
    };
    Some(Post {
        pid: pid.to_string(),
        origin,
        tags,
        count: row["pageCount"].as_i64(),
        published: match site {
            "P" => row["uploadDate"].as_str().map(str::to_owned),
            "D" => row["created_at"].as_str().map(str::to_owned),
            "Y" => row["created_at"].as_i64().map(|n| n.to_string()),
            _ => None,
        },
    })
}

fn decode(job: &Job, data: &Value) -> Option<Page> {
    if feeds::domain(&job.site).is_some() {
        let page = feeds::decode(job, data)?;
        if page
            .next
            .as_ref()
            .is_some_and(|v| v == &job.progress["cursor"])
        {
            return None;
        }
        return Some(page);
    }
    let cursor = &job.progress["cursor"];
    if job.site != "P" {
        let rows = if job.site == "G" && data.is_object() {
            if data["@attributes"]["count"].as_u64() == Some(0) && data.get("post").is_none() {
                return Some(Page {
                    posts: vec![],
                    next: None,
                });
            }
            data["post"].as_array()?
        } else {
            data.as_array()?
        };
        if rows.len() > 100 {
            return None;
        }
        let posts = rows
            .iter()
            .map(|r| post(&job.site, r))
            .collect::<Option<Vec<_>>>()?;
        if posts.first().is_some_and(|p| job.progress["head"] == p.pid) {
            return None;
        }
        return Some(Page {
            posts,
            next: if rows.is_empty() {
                None
            } else {
                Some(json!(cursor.as_u64()? + 1))
            },
        });
    }
    if data["error"] != false {
        return None;
    }
    let body = &data["body"];
    if let Some(ids) = cursor.as_array() {
        let mut posts = vec![];
        for id in ids.iter().take(48) {
            let row = &body["works"][id.as_str()?];
            let item = post("P", row)?;
            if item.pid != *id || row["userId"] != job.uid {
                return None;
            }
            posts.push(item);
        }
        return Some(Page {
            posts,
            next: (ids.len() > 48).then(|| json!(&ids[48..])),
        });
    }
    let mut ids = vec![];
    for kind in ["illusts", "manga"] {
        match &body[kind] {
            Value::Object(map) => {
                for id in map.keys() {
                    ids.push(id.parse::<u64>().ok()?);
                }
            }
            Value::Array(empty) if empty.is_empty() => (),
            _ => return None,
        }
    }
    ids.sort_unstable_by(|a, b| b.cmp(a));
    ids.dedup();
    let next = (!ids.is_empty()).then(|| json!(ids.iter().map(u64::to_string).collect::<Vec<_>>()));
    Some(Page {
        posts: vec![],
        next,
    })
}
