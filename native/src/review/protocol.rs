//! Explicit loopback transport. No external adapter or credential is implied
//! by a successful protocol run. Do not follow candidate links or redirects.
use super::{Result, Value, json, now};
use reqwest::{
    blocking::{Client, RequestBuilder},
    redirect, retry,
};
use std::{io::Read, time::Duration};

pub(super) const SOURCES: [&str; 3] = ["yande", "iqdb", "saucenao"];

pub(super) fn numeric(value: &str) -> Option<&str> {
    (value
        .parse::<u64>()
        .is_ok_and(|n| n > 0 && n.to_string() == value))
    .then_some(value)
}

pub(super) struct Transport {
    client: Client,
    base: String,
}

fn response(request: RequestBuilder) -> std::result::Result<Value, &'static str> {
    let mut response = request
        .send()
        .map_err(|e| if e.is_timeout() { "timeout" } else { "network" })?;
    if response.status().as_u16() == 429 {
        return Err("quota");
    }
    if response.status().as_u16() != 200 {
        return Err("http_error");
    }
    let mut body = Vec::new();
    response
        .by_ref()
        .take(1_048_577)
        .read_to_end(&mut body)
        .map_err(|_| "network")?;
    if body.len() > 1_048_576 {
        return Err("oversize_response");
    }
    serde_json::from_slice(&body).map_err(|_| "invalid_response")
}

fn checked_url(input: &Value) -> Option<String> {
    let url = url::Url::parse(input.as_str()?).ok()?;
    if url.scheme() != "https"
        || !url.username().is_empty()
        || url.password().is_some()
        || url.port().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return None;
    }
    Some(url.to_string())
}

impl Transport {
    pub(super) fn local(endpoint: &str) -> Result<Self> {
        let port: u16 = endpoint
            .strip_prefix("local:")
            .ok_or("only local:port allowed")?
            .parse()?;
        if port < 1024 || port == 3001 {
            return Err("reserved port".into());
        }
        let client = Client::builder()
            .no_proxy()
            .redirect(redirect::Policy::none())
            .retry(retry::never())
            .timeout(Duration::from_secs(8))
            .build()?;
        Ok(Self {
            client,
            base: format!("http://127.0.0.1:{port}"),
        })
    }

    fn verify(&self, c: &Value) -> std::result::Result<Value, &'static str> {
        let Some(pid) = c["originalUrl"]
            .as_str()
            .and_then(|s| s.strip_prefix("https://www.pixiv.net/artworks/"))
            .and_then(numeric)
        else {
            return Ok(Value::Null);
        };
        let Some(uid) = c["artist"]["id"].as_str().and_then(numeric) else {
            return Ok(Value::Null);
        };
        let result = response(self.client.get(format!("{}/ajax/illust/{pid}", self.base)))?;
        let work = &result["body"];
        if result["error"] != false
            || work["illustId"] != pid
            || work["userId"] != uid
            || !work["userName"]
                .as_str()
                .is_some_and(|s| !s.trim().is_empty())
        {
            return Err("author_mismatch");
        }
        Ok(
            json!({"artistId":format!("P:{uid}"),"artistName":work["userName"],"originalUrl":c["originalUrl"]}),
        )
    }

    pub(super) fn query(&self, source: &str, data: &[u8]) -> Value {
        let mut candidates = vec![];
        let mut confirmed = vec![];
        let mut problem = None;
        let result = response(
            self.client
                .post(format!("{}/{source}", self.base))
                .header("Content-Type", "application/octet-stream")
                .body(data.to_vec()),
        );
        match result {
            Err(reason) => problem = Some(reason),
            Ok(reply) => {
                if reply["status"] == "ok"
                    && let Some(list) = reply["candidates"].as_array()
                {
                    for c in list {
                        let mut candidate = json!({"kind":c["kind"].as_str(),"url":checked_url(&c["url"]),
                            "originalUrl":checked_url(&c["originalUrl"]),
                            "artist":{"id":c["artist"]["id"].as_str(),"name":c["artist"]["name"].as_str()}});
                        if c["kind"] == "original" && c["match"] == "exact" {
                            match self.verify(&candidate) {
                                Ok(hit) if !hit.is_null() => {
                                    candidate["authorChecked"] = json!(true);
                                    confirmed.push(hit);
                                }
                                Err(reason) => problem = Some(reason),
                                _ => {}
                            }
                        }
                        candidates.push(candidate);
                    }
                } else {
                    problem = Some("invalid_response")
                }
            }
        }
        let mut attempt = json!({"sourceId":source,"status":if problem.is_some(){"error"}else{"ok"},
            "reason":problem,"candidates":candidates,"at":now(),"verdict":"none"});
        if problem.is_none()
            && let Some(first) = confirmed.first()
        {
            if confirmed.iter().all(|c| c["artistId"] == first["artistId"]) {
                attempt["verdict"] = json!("verified");
                attempt["hit"] = first.clone();
            } else {
                attempt["verdict"] = json!("conflict");
            }
        }
        attempt
    }
}
