//! Public, unauthenticated image feeds. Each lookup or page consumes its own
//! scheduler permit and persists the next cursor in the normal task transaction.
use super::{
    Job,
    protocol::{Page, Post},
};
use crate::Result;
use reqwest::{Client, RequestBuilder};
use serde_json::{Value, json};
use url::Url;

pub(super) fn domain(site: &str) -> Option<&'static str> {
    Some(match site {
        "BLUESKY" => "https://public.api.bsky.app",
        "PAWOO" => "https://pawoo.net",
        "MISSKEY" => "https://misskey.io",
        "ARTSTATION" => "https://www.artstation.com",
        "BILIBILI" => "https://api.bilibili.com",
        _ => return None,
    })
}

fn slug(id: &str) -> bool {
    !id.is_empty()
        && id
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-')
}

pub(super) fn validate(site: &str, uid: &str) -> Result<()> {
    let valid = match site {
        "BLUESKY" => {
            uid.contains('.') && uid.split('.').all(slug)
                || ["did:plc:", "did:web:"].into_iter().any(|prefix| {
                    uid.strip_prefix(prefix)
                        .is_some_and(|s| s.split('.').all(slug))
                })
        }
        "BILIBILI" => uid.parse::<u64>().is_ok_and(|n| n > 0),
        "PAWOO" => slug(uid) && !uid.contains('-'),
        _ => slug(uid),
    };
    if !valid || uid == "www" {
        return Err("invalid first party account".into());
    }
    Ok(())
}

pub(super) fn url(job: &Job, mut url: Url) -> Result<Url> {
    let cursor = &job.progress["cursor"];
    let uid = &job.uid;
    match job.site.as_str() {
        "BLUESKY" => {
            url.set_path("/xrpc/app.bsky.feed.getAuthorFeed");
            let mut q = url.query_pairs_mut();
            q.append_pair("actor", uid)
                .append_pair("filter", "posts_with_media")
                .append_pair("limit", "50");
            if let Some(next) = cursor.as_str() {
                q.append_pair("cursor", next);
            }
        }
        "BILIBILI" => {
            url.set_path("/x/polymer/web-dynamic/v1/feed/space");
            url.query_pairs_mut()
                .append_pair("host_mid", uid)
                .append_pair("offset", cursor.as_str().unwrap_or(""));
        }
        "ARTSTATION" => {
            url.set_path(&format!("/users/{uid}/projects.json"));
            url.query_pairs_mut()
                .append_pair("page", &cursor.as_u64().ok_or("invalid page")?.to_string());
        }
        "MISSKEY" => url.set_path(if cursor.is_object() {
            "/api/users/notes"
        } else {
            "/api/users/show"
        }),
        "PAWOO" => {
            if let Some(id) = cursor["user"].as_str() {
                if !slug(id) {
                    return Err("invalid account cursor".into());
                }
                url.set_path(&format!("/api/v1/accounts/{id}/statuses"));
                let mut q = url.query_pairs_mut();
                q.append_pair("only_media", "true")
                    .append_pair("limit", "40");
                if let Some(last) = cursor["last"].as_str() {
                    q.append_pair("max_id", last);
                }
            } else {
                url.set_path("/api/v1/accounts/lookup");
                url.query_pairs_mut().append_pair("acct", uid);
            }
        }
        _ => return Err("unsupported feed".into()),
    }
    Ok(url)
}

pub(super) fn misskey(client: &Client, target: Url, job: &Job) -> RequestBuilder {
    let cursor = &job.progress["cursor"];
    let body = if let Some(id) = cursor["user"].as_str() {
        let mut body = json!({"userId":id,"withFiles":true,"limit":40});
        if let Some(last) = cursor["last"].as_str() {
            body["untilId"] = json!(last)
        }
        body
    } else {
        json!({"username":job.uid})
    };
    client.post(target).json(&body)
}

fn required(value: &Value) -> Option<&str> {
    value.as_str().filter(|s| !s.is_empty())
}

pub(super) fn decode(job: &Job, data: &Value) -> Option<Page> {
    let mut posts = Vec::new();
    let cursor = &job.progress["cursor"];
    let uid = &job.uid;
    let mut add = |pid: String, origin: String, count: i64| {
        posts.push(Post {
            pid,
            origin,
            tags: vec![],
            count: Some(count),
        });
    };
    let next = match job.site.as_str() {
        "PAWOO" | "MISSKEY" => {
            let pawoo = job.site == "PAWOO";
            let Some(user) = cursor["user"].as_str() else {
                let name = required(&data[if pawoo { "acct" } else { "username" }])?;
                let id = required(&data["id"])?;
                if !name.eq_ignore_ascii_case(uid)
                    || !slug(id)
                    || (!pawoo && !data["host"].is_null())
                {
                    return None;
                }
                return Some(Page {
                    posts,
                    next: Some(json!({"user":id})),
                });
            };
            let rows = data.as_array()?;
            for item in rows {
                let id = required(&item["id"])?;
                let author = if pawoo {
                    &item["account"]["id"]
                } else {
                    &item["userId"]
                };
                if !slug(id) || author != user {
                    return None;
                }
                let files = item[if pawoo { "media_attachments" } else { "files" }].as_array()?;
                let count = files
                    .iter()
                    .filter(|f| {
                        f["type"]
                            .as_str()
                            .is_some_and(|s| s == "image" || s.starts_with("image/"))
                    })
                    .count();
                if count == 0 {
                    continue;
                }
                let origin = if pawoo {
                    format!("https://pawoo.net/statuses/{id}")
                } else {
                    format!("https://misskey.io/notes/{id}")
                };
                add(id.to_owned(), origin, count as i64);
            }
            rows.last()
                .map(|item| json!({"user":user,"last":item["id"]}))
        }
        "BLUESKY" => {
            for row in data["feed"].as_array()? {
                let post = &row["post"];
                let author = &post["author"];
                let did = required(&author["did"])?;
                if did != uid && !required(&author["handle"])?.eq_ignore_ascii_case(uid) {
                    if row["reason"].is_object() {
                        continue;
                    }
                    return None;
                }
                let key = required(&post["uri"])?
                    .strip_prefix(&format!("at://{did}/app.bsky.feed.post/"))?;
                if !slug(key) {
                    return None;
                }
                let embed = &post["embed"];
                let Some(images) = embed["images"]
                    .as_array()
                    .or_else(|| embed["media"]["images"].as_array())
                else {
                    continue;
                };
                if !images.is_empty() {
                    add(
                        format!("{uid}~{key}"),
                        format!("https://bsky.app/profile/{uid}/post/{key}"),
                        images.len() as _,
                    );
                }
            }
            if data["cursor"].is_null() {
                None
            } else {
                Some(json!(required(&data["cursor"])?))
            }
        }
        "BILIBILI" => {
            if data["code"] != 0 {
                return None;
            }
            let body = &data["data"];
            for row in body["items"].as_array()? {
                let modules = &row["modules"];
                if modules["module_author"]["mid"].as_u64()? != uid.parse::<u64>().ok()? {
                    return None;
                }
                let Some(images) = modules["module_dynamic"]["major"]["draw"]["items"].as_array()
                else {
                    continue;
                };
                let id = required(&row["id_str"])?;
                if !slug(id) || images.is_empty() {
                    return None;
                }
                add(
                    id.to_owned(),
                    format!("https://www.bilibili.com/opus/{id}"),
                    images.len() as _,
                );
            }
            if body["has_more"].as_bool()? {
                Some(json!(required(&body["offset"])?))
            } else {
                None
            }
        }
        "ARTSTATION" => {
            let rows = data["data"].as_array()?;
            for item in rows {
                let id = required(&item["hash_id"])?;
                if !slug(id) || !required(&item["user"]["username"])?.eq_ignore_ascii_case(uid) {
                    return None;
                }
                posts.push(Post {
                    pid: id.into(),
                    origin: format!("https://www.artstation.com/artwork/{id}"),
                    tags: vec![],
                    count: None,
                });
            }
            if rows.is_empty() {
                None
            } else {
                Some(json!(cursor.as_u64()?.checked_add(1)?))
            }
        }
        _ => return None,
    };
    if posts.first().is_some_and(|p| job.progress["head"] == p.pid) {
        return None;
    }
    Some(Page { posts, next })
}
