use super::{Post, decimal, image, image_extension, number, offset, owner, required, slug, tags};
use serde_json::{Value, json};
use url::Url;

pub(super) fn deviantart(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if data.get("error").is_some() {
        return None;
    }
    let rows = data["results"].as_array()?;
    if rows.len() > 24 {
        return None;
    }
    for row in rows {
        owner(&row["author"]["username"], uid)?;
        if row["content"].is_null()
            || row["videos"].as_array().is_some_and(|v| !v.is_empty())
            || row["is_deleted"] == true
        {
            continue;
        }
        if !image(required(&row["content"]["src"])?)? {
            continue;
        }
        // The API deviationid is a UUID. Public links and existing work keys use the numeric suffix.
        let link = Url::parse(required(&row["url"])?).ok()?;
        if link.scheme() != "https"
            || !matches!(link.host_str()?, "www.deviantart.com" | "deviantart.com")
            || !link.username().is_empty()
            || link.password().is_some()
            || link.port().is_some()
        {
            return None;
        }
        let path = link.path_segments()?.collect::<Vec<_>>();
        let id = match path.as_slice() {
            ["deviation", id] => decimal(id)?,
            [name, "art", title] if name.eq_ignore_ascii_case(uid) => {
                decimal(title.rsplit_once('-')?.1)?
            }
            _ => return None,
        };
        posts.push(Post {
            published: None,
            pid: id.to_string(),
            origin: format!("https://www.deviantart.com/deviation/{id}"),
            count: Some(1),
            tags: vec![],
        });
    }
    if !data["has_more"].as_bool()? {
        return Some(None);
    }
    let next = data["next_offset"].as_u64()?;
    if next <= offset(cursor)? || rows.is_empty() {
        return None;
    }
    Some(Some(json!({"offset":next})))
}

// Read one quoted attribute from the site's fragments. Never resolve or fetch links from a page.
fn attribute<'a>(mut tag: &'a str, name: &str) -> Option<&'a str> {
    while !tag.is_empty() {
        let (key, value) = tag.split_once('=')?;
        let value = value.trim_start();
        let quote = value.chars().next().filter(|c| matches!(c, '\'' | '"'))?;
        let (raw, rest) = value[1..].split_once(quote)?;
        if key.trim().eq_ignore_ascii_case(name) {
            return Some(raw);
        }
        tag = rest;
    }
    None
}

pub(super) fn newgrounds(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if data.get("errors").is_some() || data.get("error").is_some() {
        return None;
    }
    let years = match &data["items"] {
        Value::Array(empty) if empty.is_empty() => None,
        v => Some(v.as_object()?),
    };
    for items in years.into_iter().flat_map(|y| y.values()) {
        for item in items.as_array()? {
            let tag = required(item)?.split_once("<a ")?.1.split_once('>')?.0;
            let href = attribute(tag, "href")?;
            let path = href
                .strip_prefix("https://www.newgrounds.com")
                .unwrap_or(href);
            let (artist, slug_id) = path.strip_prefix("/art/view/")?.split_once('/')?;
            if !artist.eq_ignore_ascii_case(uid) || !slug(slug_id) {
                return None;
            }
            posts.push(Post {
                published: None,
                pid: format!("{uid}~{slug_id}"),
                origin: format!("https://www.newgrounds.com/art/view/{uid}/{slug_id}"),
                tags: vec![],
                count: None,
            });
        }
    }
    let more = match &data["load_more"] {
        Value::Null => false,
        Value::Bool(b) => *b,
        Value::String(s) => !s.trim().is_empty(),
        _ => return None,
    };
    if more && posts.is_empty() {
        return None;
    }
    let page = cursor.as_u64()?.checked_add(1)?;
    Some(more.then(|| json!(page)))
}

fn lofter_count(row: &Value) -> Option<i64> {
    let mut count = 0;
    let field = match row["type"].as_u64()? {
        1 => {
            for part in row["content"].as_str()?.split("<img ").skip(1) {
                let tag = part.split_once('>')?.0;
                if let Some(url) = attribute(tag, "src") {
                    count += i64::from(image(url)?);
                }
            }
            return Some(count);
        }
        2 => "photoLinks",
        5 => "images",
        _ => return Some(0),
    };
    let photos: Value = serde_json::from_str(row[field].as_str()?).ok()?;
    for photo in photos.as_array()? {
        count += i64::from(image(required(&photo["orign"])?)?);
    }
    Some(count)
}

pub(super) fn lofter(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if data["meta"]["status"] != 200 {
        return None;
    }
    let body = &data["response"];
    let rows = body["posts"].as_array()?;
    if rows.len() > 200 {
        return None;
    }
    for item in rows {
        let row = item.get("post").unwrap_or(item);
        let info = &row["blogInfo"];
        owner(&info["blogName"], uid)?;
        let blog = number(info.get("blogId").unwrap_or(&row["blogId"]))?;
        let id = number(&row["id"])?;
        let count = lofter_count(row)?;
        if count == 0 {
            continue;
        }
        let key = format!("{blog:x}_{id:x}");
        posts.push(Post {
            published: None,
            pid: format!("{uid}~{key}"),
            origin: format!("https://{uid}.lofter.com/post/{key}"),
            tags: vec![],
            count: Some(count),
        });
    }
    let next = body["offset"].as_i64()?;
    if next < 0 {
        return Some(None);
    }
    let start = offset(cursor)?;
    if next as u64 <= start || next as u64 - start > rows.len() as u64 {
        return None;
    }
    Some(Some(json!({"offset":next})))
}

fn skeb_id(uid: &str, row: &Value) -> Option<u64> {
    let (name, id) = required(&row["path"])?
        .strip_prefix("/@")?
        .split_once("/works/")?;
    if !name.eq_ignore_ascii_case(uid) {
        return None;
    }
    decimal(id)
}

pub(super) fn skeb(
    uid: &str,
    cursor: &Value,
    data: &Value,
    posts: &mut Vec<Post>,
) -> Option<Option<Value>> {
    if let Some(ids) = cursor.get("works") {
        let (first, rest) = ids.as_array()?.split_first()?;
        let id = number(first)?;
        owner(&data["creator"]["screen_name"], uid)?;
        if skeb_id(uid, data)? != id {
            return None;
        }
        if data["private"] != true {
            let mut count = 0;
            for preview in data["previews"].as_array()? {
                let info = &preview["information"];
                if !info["is_movie"].as_bool()? && image_extension(required(&info["extension"])?) {
                    count += 1;
                }
            }
            if count > 0 {
                posts.push(Post {
                    published: None,
                    pid: format!("{uid}~{id}"),
                    origin: format!("https://skeb.jp/@{uid}/works/{id}"),
                    count: Some(count),
                    tags: tags(&data["tag_list"])?,
                });
            }
        }
        if !rest.is_empty() {
            return Some(Some(json!({"works":rest,"offset":cursor["offset"]})));
        }
        return Some(cursor["offset"].as_u64().map(|n| json!({"offset":n})));
    }

    // List entries only carry paths and thumbnails. Resolve at most one work per subsequent permit.
    let rows = data.as_array()?;
    if rows.len() > 30 {
        return None;
    }
    let mut ids = vec![];
    for row in rows {
        if row["private"] == true {
            continue;
        }
        let id = skeb_id(uid, row)?;
        if !ids.contains(&id) {
            ids.push(id);
        }
    }
    let next = if rows.len() == 30 {
        Some(offset(cursor)?.checked_add(30)?)
    } else {
        None
    };
    if ids.is_empty() {
        return Some(next.map(|n| json!({"offset":n})));
    }
    Some(Some(json!({"works":ids,"offset":next})))
}
