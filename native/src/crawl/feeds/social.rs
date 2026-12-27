//! Image posts only. Pagination follows raw entries, even on pages with no images.
use super::{Post, image, number, offset, owner, required, tags};
use serde_json::{Value, json};
use std::collections::HashMap;

pub(super) fn twitter(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if data.get("errors").is_some() || data.get("error").is_some() {
        return None;
    }
    if cursor == 1 {
        let account = &data["data"];
        owner(&account["username"], uid)?;
        let user = number(&account["id"])?;
        return Some(Some(json!({"user":user})));
    }
    let user = number(&cursor["user"])?;
    let total = data["meta"]["result_count"].as_u64()?;
    let rows = match data.get("data") {
        None if total == 0 => &[][..],
        Some(list) => list.as_array()?.as_slice(),
        _ => return None,
    };
    if rows.len() as u64 != total || total > 100 {
        return None;
    }
    let mut media = HashMap::new();
    if let Some(list) = data["includes"].get("media") {
        for item in list.as_array()? {
            let key = required(&item["media_key"])?;
            if media.insert(key, required(&item["type"])?).is_some() {
                return None;
            }
        }
    }
    for row in rows {
        if number(&row["author_id"])? != user {
            return None;
        }
        let id = number(&row["id"])?;
        if let Some(refs) = row.get("referenced_tweets") {
            if refs.as_array()?.iter().any(|r| r["type"] == "retweeted") {
                continue;
            }
        }
        let Some(keys) = row["attachments"].get("media_keys") else {
            continue;
        };
        let mut count = 0;
        for key in keys.as_array()? {
            if *media.get(required(key)?)? == "photo" {
                count += 1;
            }
        }
        if count == 0 {
            continue;
        }
        let mut tags = vec![];
        if let Some(list) = row["entities"].get("hashtags") {
            for tag in list.as_array()? {
                tags.push(required(&tag["tag"])?.to_owned());
            }
        }
        posts.push(Post {
            published: None,
            pid: id.to_string(),
            origin: format!("https://x.com/i/status/{id}"),
            count: Some(count),
            tags,
        });
    }
    let Some(token) = data["meta"].get("next_token") else {
        return Some(None);
    };
    let token = required(token)?;
    if rows.is_empty() || token.len() > 4096 {
        return None;
    }
    Some(Some(json!({"user":user,"token":token})))
}

pub(super) fn weibo(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if data["ok"] != 1 {
        return None;
    }
    let rows = data["data"]["list"].as_array()?;
    for row in rows {
        let id = number(&row["id"])?;
        if !row["retweeted_status"].is_null()
            || !row["ori_mid"].is_null()
            || row["title"]["text"]
                .as_str()
                .is_some_and(|s| s.contains("赞过"))
        {
            continue;
        }
        let user = &row["user"];
        if number(user.get("idstr").unwrap_or(&user["id"]))?.to_string() != uid {
            return None;
        }
        let count = if let Some(mix) = row.get("mix_media_info") {
            mix["items"]
                .as_array()?
                .iter()
                .filter(|v| v["type"] == "pic")
                .count()
        } else if let Some(ids) = row.get("pic_ids") {
            let ids = ids.as_array()?;
            for key in ids {
                required(key)?;
            }
            ids.len()
        } else {
            0
        };
        if count == 0 {
            continue;
        }
        let pid = match row.get("mblogid") {
            Some(v) => required(v)?.to_owned(),
            None => id.to_string(),
        };
        if !pid.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_') {
            return None;
        }
        posts.push(Post {
            published: None,
            origin: format!("https://weibo.com/status/{pid}"),
            pid,
            tags: vec![],
            count: Some(count as i64),
        });
    }
    let Some(last) = rows.last() else {
        return Some(None);
    };
    let since = number(&last["id"])? - 1;
    if since == 0 {
        return Some(None);
    }
    if cursor != 1 && since >= number(&cursor["since"])? {
        return None;
    }
    Some(Some(json!({"since":since})))
}

fn tumblr_images(row: &Value) -> Option<i64> {
    if let Some(blocks) = row.get("content") {
        let mut count = 0;
        for block in blocks.as_array()? {
            if required(&block["type"])? == "image" {
                // Multiple media sizes belong to a single content block.
                count += i64::from(image(required(&block["media"][0]["url"])?)?);
            }
        }
        return Some(count);
    }
    let Some(photos) = row.get("photos") else {
        return Some(0);
    };
    let photos = photos.as_array()?;
    let mut count = 0;
    for photo in photos {
        count += i64::from(image(required(&photo["original_size"]["url"])?)?);
    }
    Some(count)
}

pub(super) fn tumblr(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if data["meta"]["status"] != 200 || data.get("errors").is_some() {
        return None;
    }
    let body = &data["response"];
    owner(&body["blog"]["name"], uid)?;
    let total = body["total_posts"].as_u64()?;
    let rows = body["posts"].as_array()?;
    if rows.len() > 20 {
        return None;
    }
    for row in rows {
        owner(&row["blog_name"], uid)?;
        let id = number(row.get("id_string").unwrap_or(&row["id"]))?;
        if !row["reblogged_from_id"].is_null()
            || !row["reblogged_root_id"].is_null()
            || row["type"] == "video"
        {
            continue;
        }
        let count = tumblr_images(row)?;
        if count == 0 {
            continue;
        }
        posts.push(Post {
            published: None,
            pid: format!("{uid}~{id}"),
            origin: format!("https://{uid}.tumblr.com/post/{id}"),
            tags: tags(&row["tags"])?,
            count: Some(count),
        });
    }
    let start = offset(cursor)?;
    let end = start.checked_add(rows.len() as u64)?;
    if end < total && rows.is_empty() {
        return None;
    }
    Some((end < total).then(|| json!({"offset":end})))
}
