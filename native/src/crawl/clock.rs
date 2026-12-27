use crate::{Result, SITES};
use serde_json::{Value, json};
use std::collections::HashMap;

pub(crate) const BILIBILI_MS: u64 = 3000;
pub(crate) fn interval(site: &str, image: bool) -> Result<i64> {
    if !SITES
        .lines()
        .any(|line| line.split_once('\t').is_some_and(|(s, _)| s == site))
    {
        return Err("unknown site".into());
    }
    Ok(match site {
        "P" if image => 1000,
        "P" => 1600,
        "D" | "Y" | "S" => 800,
        "G" => 400,
        "R34" => 1000,
        "BILIBILI" => BILIBILI_MS as i64,
        "TWITTER" | "DEVIANTART" => 3000,
        "TUMBLR" | "WEIBO" => 2000,
        _ => 1500,
    })
}

pub(crate) fn key(site: &str, port: u16, image: bool) -> String {
    let port = if site == "R34" { 0 } else { port };
    let kind = if site == "P" && image { "image" } else { "api" };
    format!("{site}/{port}/{kind}")
}

// @state-holder Per-drain route clock. Starts and completed responses advance it.
// SQLite events retain the latest deadlines when the drain is dropped.
#[derive(Default)]
pub(super) struct Clock {
    pub next: i64,
    pub cool: i64,
    faults: u32,
}

impl Clock {
    pub fn restore(v: &Value) -> Self {
        Self {
            next: v["next"].as_i64().unwrap_or_default(),
            cool: v["cool"].as_i64().unwrap_or_default(),
            faults: v["faults"].as_u64().unwrap_or_default() as u32,
        }
    }
    pub fn snapshot(&self) -> Value {
        json!({"next":self.next,"cool":self.cool,"faults":self.faults})
    }
    pub fn finish(&mut self, port: u16, code: &str, after: Option<&str>, at: i64) {
        let fault = matches!(
            code,
            "http_502" | "http_503" | "http_504" | "timeout" | "connection"
        );
        if port != 0 && fault {
            self.faults += 1;
            if code == "http_502" || self.faults >= 2 {
                self.cool = self.cool.max(at.saturating_add(15000));
                self.faults = 0;
            }
        } else {
            self.faults = 0;
        }
        if code == "http_429" {
            let until = after
                .and_then(|v| deadline(v.trim(), at))
                .filter(|t| *t > at)
                .unwrap_or_else(|| at.saturating_add(60000));
            self.cool = self.cool.max(until);
        }
    }
}

// Retry-After accepts delta-seconds and IMF-fixdate in UTC.
pub(crate) fn deadline(raw: &str, at: i64) -> Option<i64> {
    if raw.bytes().all(|b| b.is_ascii_digit()) {
        return Some(at.saturating_add(raw.parse::<i64>().ok()?.saturating_mul(1000)));
    }
    let fields: Vec<_> = raw.split_ascii_whitespace().collect();
    let [_, day, month, year, time, "GMT"] = fields.as_slice() else {
        return None;
    };
    let y = year.parse::<i64>().ok()?;
    let d = day.parse::<i64>().ok()?;
    let m = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
        .split(' ')
        .position(|s| s == *month)?;
    let leap = i64::from(y % 4 == 0 && (y % 100 != 0 || y % 400 == 0));
    let days = [31, 28 + leap, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let parts = time
        .split(':')
        .map(str::parse::<i64>)
        .collect::<std::result::Result<Vec<_>, _>>()
        .ok()?;
    let [h @ 0..=23, min @ 0..=59, s @ 0..=59] = parts.as_slice() else {
        return None;
    };
    if !(1970..=9999).contains(&y) || !(1..=days[m]).contains(&d) {
        return None;
    }
    let prev = y - 1;
    let elapsed = (y - 1970) * 365 + prev / 4 - prev / 100 + prev / 400 - 477
        + days[..m].iter().sum::<i64>()
        + d
        - 1;
    Some((((elapsed * 24 + h) * 60 + min) * 60 + s) * 1000)
}

pub(super) fn replay(raw: &str) -> Result<()> {
    let events: Vec<Value> = serde_json::from_str(raw)?;
    let mut lanes = HashMap::<String, Clock>::new();
    let mut result = vec![];
    for e in events {
        let site = e["site"].as_str().ok_or("site")?;
        let port = u16::try_from(e["port"].as_u64().ok_or("port")?)?;
        let at = e["at"].as_i64().ok_or("at")?;
        let image = e["image"] == true;
        let spacing = interval(site, image)?;
        let lane = key(site, port, image);
        let clock = lanes.entry(lane.clone()).or_default();
        let granted = if let Some(code) = e["result"].as_str() {
            clock.finish(port, code, e["after"].as_str(), at);
            false
        } else if at >= clock.next.max(clock.cool) {
            clock.next = at.checked_add(spacing).ok_or("timestamp overflow")?;
            true
        } else {
            false
        };
        result.push(json!({"lane":lane,"granted":granted,"clock":clock.snapshot()}));
    }
    println!("{}", json!(result));
    Ok(())
}

// @state-holder Cross-service HTTP permits for this desktop process. The
// catalog owns durable checkpoints. Only public requests compete for a port.
static PERMITS: std::sync::LazyLock<std::sync::Mutex<HashMap<String, i64>>> =
    std::sync::LazyLock::new(Default::default);

pub(crate) fn try_admit(lane: &str, spacing: i64) -> std::result::Result<(), i64> {
    let mut map = PERMITS.lock().unwrap();
    let due = map.entry(lane.into()).or_default();
    let now = super::now();
    if *due > now {
        return Err(*due);
    }
    *due = now + spacing;
    Ok(())
}
pub(crate) fn cooldown(lane: &str, until: i64) {
    let mut map = PERMITS.lock().unwrap();
    let due = map.entry(lane.into()).or_default();
    *due = (*due).max(until);
}
