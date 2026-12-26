use crate::{Identity, Result};
use qrcode::QrCode;
use reqwest::{
    Client, RequestBuilder, StatusCode,
    header::{COOKIE, HeaderMap, HeaderValue, SET_COOKIE},
    redirect::Policy,
};
use serde_json::Value;
use std::time::Duration;
use url::Url;

const POLL: &str = "https://passport.bilibili.com/x/passport-login/web/qrcode/poll";
const NAV: &str = "https://api.bilibili.com/x/web-interface/nav";
const FEED: &str = "https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all";
const INVALID: &str = "哔哩哔哩返回的数据不符合授权协议";
const OFFLINE: &str = "连接哔哩哔哩失败，请检查网络后重试";

pub(super) fn client() -> Result<Client> {
    // Direct egress only. No implicit cookie store, OS proxy, redirect or retry.
    Ok(Client::builder()
        .https_only(true)
        .redirect(Policy::none())
        .retry(reqwest::retry::never())
        .no_proxy()
        .user_agent("R275 Native")
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(|_| OFFLINE)?)
}

async fn request(req: RequestBuilder) -> Result<(Value, HeaderMap)> {
    let mut response = req.send().await.map_err(|_| OFFLINE)?;
    match response.status() {
        StatusCode::OK => {}
        StatusCode::TOO_MANY_REQUESTS => return Err("站点限流，请稍后再试".into()),
        _ => return Err("站点拒绝请求或要求额外验证".into()),
    }
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| OFFLINE)? {
        if body.len() + chunk.len() > 2 * 1024 * 1024 {
            return Err(INVALID.into());
        }
        body.extend_from_slice(&chunk);
    }
    let mut reply: Value = serde_json::from_slice(&body).map_err(|_| INVALID)?;
    match reply["code"].as_i64() {
        Some(0) => Ok((reply["data"].take(), std::mem::take(response.headers_mut()))),
        Some(-101) => Err("登录已失效，请重新授权".into()),
        _ => Err("站点未批准操作，请稍后重试".into()),
    }
}

pub(super) async fn generate(client: &Client, endpoint: &str) -> Result<(QrCode, String)> {
    let (data, _) = request(client.get(endpoint)).await?;
    let raw = data["url"].as_str().ok_or(INVALID)?;
    let key = data["qrcode_key"]
        .as_str()
        .filter(|s| !s.is_empty())
        .ok_or(INVALID)?;
    let url = Url::parse(raw).map_err(|_| INVALID)?;
    let mut keys = url.query_pairs().filter(|(name, _)| name == "qrcode_key");
    if !raw.starts_with("https://passport.bilibili.com/h5-app/passport/login/scan?")
        || url.fragment().is_some()
        || keys.next().is_none_or(|(_, value)| value != key)
        || keys.next().is_some()
    {
        return Err("站点二维码地址或本次授权标识不符".into());
    }
    Ok((
        QrCode::new(raw.as_bytes()).map_err(|_| INVALID)?,
        key.to_owned(),
    ))
}

// Only use the read session issued in this poll response. Never follow the
// cross-domain login URL or retain the refresh token, CSRF token or QR key.
fn read_session(headers: &HeaderMap) -> Result<Vec<u8>> {
    let mut session = None;
    for field in headers.get_all(SET_COOKIE) {
        let mut parts = field
            .to_str()
            .map_err(|_| INVALID)?
            .split(';')
            .map(str::trim);
        let Some(value) = parts.next().and_then(|pair| pair.strip_prefix("SESSDATA=")) else {
            continue;
        };
        let mut domain = false;
        let mut root = false;
        for attr in parts {
            if let Some((name, value)) = attr.split_once('=') {
                if name.eq_ignore_ascii_case("domain") {
                    domain = value
                        .strip_prefix('.')
                        .unwrap_or(value)
                        .eq_ignore_ascii_case("bilibili.com");
                } else if name.eq_ignore_ascii_case("path") {
                    root = value == "/";
                }
            }
        }
        if !domain || !root || session.is_some() {
            return Err(INVALID.into());
        }
        session = Some(format!("SESSDATA={value}").into_bytes());
    }
    session.ok_or_else(|| "本次扫码未返回可供读取的站点会话".into())
}

pub(super) enum Scan {
    Waiting,
    Scanned,
    Approved(Vec<u8>),
}

pub(super) async fn poll(client: &Client, key: &str) -> Result<Scan> {
    let (data, headers) = request(client.get(POLL).query(&[("qrcode_key", key)])).await?;
    match data["code"].as_i64() {
        Some(86101) => Ok(Scan::Waiting),
        Some(86090) => Ok(Scan::Scanned),
        Some(86038) => Err("二维码已过期，请重新扫码".into()),
        Some(0) => Ok(Scan::Approved(read_session(&headers)?)),
        _ => Err("本次授权未获确认".into()),
    }
}

pub(super) async fn verify(
    client: &Client,
    bytes: &[u8],
    expected: Option<u64>,
) -> Result<Identity> {
    // Apply the same single-cookie contract on initial grant and on restart.
    let value = bytes.strip_prefix(b"SESSDATA=").ok_or(INVALID)?;
    if value.is_empty()
        || !value
            .iter()
            .all(|&b| b.is_ascii_graphic() && !matches!(b, b';' | b',' | b'"' | b'\\'))
    {
        return Err(INVALID.into());
    }
    let mut cookie = HeaderValue::from_bytes(bytes).map_err(|_| INVALID)?;
    cookie.set_sensitive(true);
    let (nav, _) = request(client.get(NAV).header(COOKIE, cookie.clone())).await?;
    let uid = nav["mid"].as_u64().filter(|id| *id > 0).ok_or(INVALID)?;
    if nav["isLogin"] != true || expected.is_some_and(|id| id != uid) {
        return Err("登录身份与目标账号不符".into());
    }
    tokio::time::sleep(super::INTERVAL).await;
    let (feed, _) = request(client.get(FEED).header(COOKIE, cookie)).await?;
    if !feed["items"].is_array() {
        return Err("未能核验动态读取权限".into());
    }
    Ok(Identity {
        uid,
        read_allowed: true,
    })
}
