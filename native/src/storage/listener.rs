//! Read-only Clash observation. Return only the alias used in port evidence.
use crate::Result;
use reqwest::blocking::Client;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::{collections::HashSet, fs, net::SocketAddr, path::Path, time::Duration};

pub fn listener_alias(file: &Path, port: u16) -> Result<String> {
    let client = Client::builder().no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .retry(reqwest::retry::never())
        .timeout(Duration::from_secs(4)).build()?;
    read(&client, file, port).or_else(|_| read(&client, file, port))
}

fn upstream(value: &str) -> bool {
    !value.is_empty() && !matches!(value.to_ascii_uppercase().as_str(),
        "DIRECT" | "REJECT" | "REJECT-DROP" | "PASS" | "COMPATIBLE")
}

fn read(client: &Client, file: &Path, port: u16) -> Result<String> {
    let text = fs::read_to_string(file)?;
    let text = text.trim_start_matches('\u{feff}');
    let json: Option<Value> = text.trim_start().starts_with('{')
        .then(|| serde_json::from_str(text)).transpose()?;
    let field = |name: &str| {
        if let Some(data) = &json {
            return data[name].as_str().map(str::to_owned);
        }
        text.lines().find_map(|line| {
            let (key, raw) = line.split_once(':')?;
            if key != name { return None; }
            let raw = raw.trim();
            let value = match raw.chars().next() {
                Some(c @ ('"' | '\'')) => raw[1..].split_once(c)?.0,
                _ => raw.split('#').next()?.trim(),
            };
            Some(value.to_owned())
        })
    };
    let addr: SocketAddr = field("external-controller").ok_or("missing local controller")?.parse()?;
    if !addr.ip().is_loopback() || matches!(addr.port(), 0 | 3001) {
        return Err("controller must be local".into());
    }
    let secret = field("secret").filter(|s| !s.is_empty());
    let mut name = format!("PX-{port}");
    let mut seen = HashSet::new();
    for depth in 0..16 {
        if !seen.insert(name.clone()) || !upstream(&name) {
            break;
        }
        let mut url = url::Url::parse(&format!("http://{addr}/proxies"))?;
        url.path_segments_mut().unwrap().push(&name);
        let mut request = client.get(url);
        if let Some(secret) = &secret {
            request = request.bearer_auth(secret);
        }
        let node: Value = request.send()?.error_for_status()?.json()?;
        if node["name"] != name { break; }
        if depth > 0 && node.get("all").is_none() && node.get("now").is_none()
            && node["type"].as_str().is_some_and(upstream) {
            let digest = Sha256::digest(name.as_bytes());
            return Ok(format!("node-{}", super::package::hex(&digest[..8])));
        }
        let Some(next) = node["now"].as_str() else { break };
        if next.is_empty() || !node["all"].as_array().is_some_and(|all| all.contains(&node["now"])) {
            break;
        }
        name = next.to_owned();
    }
    Err("unverified controller listener".into())
}
