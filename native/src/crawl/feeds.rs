//! Public, unauthenticated image feeds. Each lookup or page consumes its own
//! scheduler permit and persists the next cursor in the normal task transaction.
mod galleries;
mod social;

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
        "TWITTER" => "https://api.x.com",
        "DEVIANTART" => "https://www.deviantart.com",
        "NEWGROUNDS" => "https://newgrounds.com",
        "WEIBO" => "https://weibo.com",
        "LOFTER" => "https://api.lofter.com",
        "TUMBLR" => "https://api.tumblr.com",
        "SKEB" => "https://skeb.jp",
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
        "WEIBO" => decimal(uid).is_some(),
        "BILIBILI" => uid.parse::<u64>().is_ok_and(|n| n > 0),
        "TWITTER" => {
            slug(uid)
                && uid.len() <= 15
                && !uid.contains('-')
                && !matches!(
                    uid.to_ascii_lowercase().as_str(),
                    "login"
                        | "search"
                        | "settings"
                        | "explore"
                        | "home"
                        | "notifications"
                        | "messages"
                        | "i"
                        | "intent"
                        | "share"
                        | "logout"
                        | "danboorubot"
                )
        }
        "TUMBLR" => {
            slug(uid)
                && !matches!(
                    uid.to_ascii_lowercase().as_str(),
                    "dashboard" | "login" | "search" | "explore"
                )
        }
        "DEVIANTART" => {
            slug(uid)
                && !matches!(
                    uid.to_ascii_lowercase().as_str(),
                    "watch" | "search" | "deviation" | "tag"
                )
        }
        "PAWOO" => slug(uid) && !uid.contains('-'),
        _ => slug(uid),
    };
    if !valid || uid.eq_ignore_ascii_case("www") {
        return Err("invalid first party account".into());
    }
    Ok(())
}

fn decimal(s: &str) -> Option<u64> {
    if s.starts_with(['0', '+']) {
        return None;
    }
    s.parse().ok()
}

fn number(v: &Value) -> Option<u64> {
    match v {
        Value::String(s) => decimal(s),
        _ => v.as_u64().filter(|&n| n > 0),
    }
}

fn owner(name: &Value, uid: &str) -> Option<()> {
    name.as_str()?.eq_ignore_ascii_case(uid).then_some(())
}

fn offset(cursor: &Value) -> Option<u64> {
    if cursor == 1 {
        Some(0)
    } else {
        cursor["offset"].as_u64()
    }
}

fn image_extension(ext: &str) -> bool {
    matches!(
        ext.to_ascii_lowercase().as_str(),
        "jpg" | "jpeg" | "png" | "webp" | "gif" | "bmp" | "avif" | "jxl"
    )
}

fn image(src: &str) -> Option<bool> {
    let url = Url::parse(src).ok()?;
    if !matches!(url.scheme(), "http" | "https")
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return None;
    }
    if url.path_segments()?.any(|s| {
        matches!(
            s,
            "thumb"
                | "thumbs"
                | "thumbnail"
                | "thumbnails"
                | "preview"
                | "previews"
                | "sample"
                | "samples"
                | "small"
                | "video_thumb"
        )
    }) {
        return Some(false);
    }
    Some(
        url.path()
            .rsplit_once('.')
            .is_some_and(|(_, ext)| image_extension(ext)),
    )
}

fn tags(list: &Value) -> Option<Vec<String>> {
    if list.is_null() {
        return Some(vec![]);
    }
    list.as_array()?
        .iter()
        .map(|v| required(v).map(str::to_owned))
        .collect()
}

pub(super) fn url(job: &Job, mut url: Url) -> Result<Url> {
    let cursor = &job.progress["cursor"];
    let uid = &job.uid;
    match job.site.as_str() {
        "TWITTER" => {
            if cursor == 1 {
                url.set_path(&format!("/2/users/by/username/{uid}"));
            } else {
                let id = number(&cursor["user"]).ok_or("invalid X user")?;
                url.set_path(&format!("/2/users/{id}/tweets"));
                let mut q = url.query_pairs_mut();
                q.extend_pairs([
                    ("max_results", "100"),
                    ("exclude", "retweets"),
                    (
                        "tweet.fields",
                        "author_id,attachments,entities,referenced_tweets",
                    ),
                    ("expansions", "attachments.media_keys"),
                    ("media.fields", "type"),
                ]);
                if let Some(token) = cursor["token"].as_str() {
                    q.append_pair("pagination_token", token);
                }
            }
        }
        "DEVIANTART" => {
            url.set_path("/api/v1/oauth2/gallery/all");
            url.query_pairs_mut()
                .append_pair("username", uid)
                .append_pair("limit", "24")
                .append_pair(
                    "offset",
                    &offset(cursor).ok_or("invalid gallery offset")?.to_string(),
                );
        }
        "NEWGROUNDS" => {
            if url.scheme() == "https" {
                url.set_host(Some(&format!("{uid}.newgrounds.com")))?;
            }
            url.set_path("/art");
            url.query_pairs_mut()
                .append_pair("page", &cursor.as_u64().ok_or("invalid page")?.to_string())
                .append_pair("isAjaxRequest", "1");
        }
        "WEIBO" => {
            url.set_path("/ajax/statuses/mymblog");
            let mut q = url.query_pairs_mut();
            q.append_pair("uid", uid).append_pair("feature", "0");
            if cursor != 1 {
                q.append_pair(
                    "since_id",
                    &number(&cursor["since"])
                        .ok_or("invalid status cursor")?
                        .to_string(),
                );
            }
        }
        "LOFTER" => {
            url.set_path("/v2.0/blogHomePage.api");
            url.query_pairs_mut()
                .append_pair("product", "lofter-android-7.9.10");
        }
        "TUMBLR" => {
            url.set_path(&format!("/v2/blog/{uid}.tumblr.com/posts"));
            url.query_pairs_mut()
                .append_pair("limit", "20")
                .append_pair("reblog_info", "true")
                .append_pair(
                    "offset",
                    &offset(cursor).ok_or("invalid blog offset")?.to_string(),
                );
        }
        "SKEB" => {
            if let Some(ids) = cursor.get("works") {
                let id = number(&ids[0]).ok_or("invalid work cursor")?;
                url.set_path(&format!("/api/users/{uid}/works/{id}"));
            } else {
                url.set_path(&format!("/api/users/{uid}/works"));
                url.query_pairs_mut()
                    .append_pair("role", "creator")
                    .append_pair("sort", "date")
                    .append_pair(
                        "offset",
                        &offset(cursor).ok_or("invalid works offset")?.to_string(),
                    );
            }
        }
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

pub(super) fn request(client: &Client, target: Url, job: &Job) -> Result<RequestBuilder> {
    Ok(match job.site.as_str() {
        "MISSKEY" => misskey(client, target, job),
        "NEWGROUNDS" | "WEIBO" => {
            let referer = if job.site == "WEIBO" {
                format!("https://weibo.com/u/{}", job.uid)
            } else {
                format!("https://{}.newgrounds.com/art", job.uid)
            };
            client
                .get(target)
                .header("X-Requested-With", "XMLHttpRequest")
                .header("Referer", referer)
        }
        "LOFTER" => {
            let start = offset(&job.progress["cursor"]).ok_or("invalid Lofter offset")?;
            client.post(target).form(&[
                ("method", "getPostLists"),
                ("limit", "200"),
                ("blogdomain", &format!("{}.lofter.com", job.uid)),
                ("offset", &start.to_string()),
            ])
        }
        _ => client.get(target),
    })
}

fn misskey(client: &Client, target: Url, job: &Job) -> RequestBuilder {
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
    // Scoped work keys use the canonical profile spelling even if the account was imported.
    let canonical;
    let uid = match job.site.as_str() {
        "NEWGROUNDS" | "LOFTER" | "TUMBLR" | "SKEB" => {
            canonical = job.uid.to_ascii_lowercase();
            &canonical
        }
        _ => &job.uid,
    };
    let mut add = |pid: String, origin: String, count: i64| {
        posts.push(Post {
            published: None,
            pid,
            origin,
            tags: vec![],
            count: Some(count),
        });
    };
    let next = match job.site.as_str() {
        "TWITTER" => social::twitter(uid, cursor, data, &mut posts)?,
        "WEIBO" => social::weibo(uid, cursor, data, &mut posts)?,
        "TUMBLR" => social::tumblr(uid, cursor, data, &mut posts)?,
        "NEWGROUNDS" => galleries::newgrounds(uid, cursor, data, &mut posts)?,
        "DEVIANTART" => galleries::deviantart(uid, cursor, data, &mut posts)?,
        "LOFTER" => galleries::lofter(uid, cursor, data, &mut posts)?,
        "SKEB" => galleries::skeb(uid, cursor, data, &mut posts)?,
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
                    published: None,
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
