mod bilibili;
mod window;

use crate::{Grant, Identity, Result, SITES, Sessions, Target, Vault};
use bilibili::Scan;
use std::time::{Duration, Instant};
use tokio::time::{sleep, timeout};
use window::Window;

const INTERVAL: Duration = Duration::from_millis(crate::crawl::clock::BILIBILI_MS);
const USAGE: &str =
    "login SITE [UID] | login check SITE UID | login forget SITE UID | login info SITE";
const CANCEL: &str = "已取消授权";

fn target(uid: u64) -> Target {
    Target {
        site: "BILIBILI",
        uid,
        port: None,
    }
}

fn uid(raw: &str) -> Result<u64> {
    Ok(raw
        .parse::<u64>()
        .ok()
        .filter(|v| *v > 0 && v.to_string() == raw)
        .ok_or("需要有效的数字 UID")?)
}

fn vault() -> Vault {
    Vault("r275-authorization.sqlite3".into())
}

/// Only identifiers are returned. Credentials remain in the per-instance vault.
pub fn bindings() -> Result<Vec<(u64, String)>> {
    let vault = vault();
    if !vault.0.try_exists()? {
        return Ok(Vec::new());
    }
    let db =
        rusqlite::Connection::open_with_flags(vault.0, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    let mut q = db.prepare(
        "SELECT binding,sealed FROM simulation WHERE binding LIKE 'BILIBILI:%:0' ORDER BY binding",
    )?;
    let mut ids = vec![];
    for binding in q.query_map([], |r| {
        Ok((r.get::<_, String>(0)?, r.get::<_, Vec<u8>>(1)?))
    })? {
        let (binding, sealed) = binding?;
        if let Some(id) = binding
            .strip_prefix("BILIBILI:")
            .and_then(|s| s.strip_suffix(":0"))
        {
            ids.push((uid(id)?, Vault::revision(&sealed)));
        }
    }
    Ok(ids)
}

pub fn command(args: &[String]) -> crate::Result<()> {
    execute(args).map(|_| ())
}

pub fn execute(args: &[String]) -> Result<Option<u64>> {
    let (site, expected, action) = match args {
        [action, site] if action == "info" => {
            println!("{}", entry(site)?);
            return Ok(None);
        }
        [site] => (site, None, "scan"),
        [site, id] => (site, Some(uid(id)?), "scan"),
        [action, site, id, _] if action == "forget" => (site, Some(uid(id)?), "forget"),
        [action, site, id] if matches!(action.as_str(), "check" | "forget") => {
            (site, Some(uid(id)?), action.as_str())
        }
        _ => return Err(USAGE.into()),
    };
    let row = entry(site)?;
    if site != "BILIBILI" {
        return Err(format!("该站暂不支持原生自动授权，限制见 {row}").into());
    }
    let vault = vault();
    if let ("forget", Some(id)) = (action, expected) {
        if !vault
            .forget(&target(id).binding(), args.get(3).map(String::as_str))
            .map_err(|_| "无法移除本地授权")?
        {
            return Err("未找到本地授权".into());
        }
        println!("BILIBILI local binding removed");
        return Ok(None);
    }
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    if let ("check", Some(id)) = (action, expected) {
        let saved = vault
            .restore(&target(id).binding())
            .map_err(|_| "无法读取本地授权库")?
            .ok_or("此账号没有可用的本地授权")?;
        runtime
            .block_on(async { bilibili::verify(&bilibili::client()?, &saved, Some(id)).await })?;
        println!("BILIBILI verified");
        return Ok(Some(id));
    }
    let endpoint = row.split('\t').nth(3).ok_or("站点入口缺失")?;
    let id = runtime.block_on(authorize(&vault, endpoint, expected))?;
    println!("BILIBILI verified committed closed");
    Ok(Some(id))
}

fn entry(site: &str) -> Result<&'static str> {
    SITES
        .lines()
        .find(|row| row.split_once('\t').is_some_and(|(name, _)| name == site))
        .ok_or_else(|| "未知授权站点".into())
}

// One fresh client and challenge per attempt. No detached worker can commit
// after cancellation. Approval bytes only leave the flow after both probes.
async fn scan(
    window: &Window,
    endpoint: &str,
    expected: Option<u64>,
) -> Result<(Identity, Vec<u8>)> {
    window.status("正在请求本次登录二维码…");
    let client = bilibili::client()?;
    let (qr, key) = bilibili::generate(&client, endpoint).await?;
    window.present(&qr)?;
    window.status("请用哔哩哔哩客户端扫码\r\n仅本人确认后，R275 才会保存读取会话");
    let session = loop {
        sleep(INTERVAL).await;
        match bilibili::poll(&client, &key).await? {
            Scan::Waiting => {}
            Scan::Scanned => {
                window.clear();
                window.status("已扫码，请在手机上确认登录");
            }
            Scan::Approved(bytes) => break bytes,
        }
    };
    window.clear();
    window.status("正在核验账号身份与动态读取权限…");
    sleep(INTERVAL).await;
    let identity = bilibili::verify(&client, &session, expected).await?;
    Ok((identity, session))
}

async fn cancelled(window: &Window) {
    while window.active() {
        sleep(Duration::from_millis(16)).await;
    }
}

async fn authorize(vault: &Vault, endpoint: &str, expected: Option<u64>) -> Result<u64> {
    let window = Window::open()?;
    loop {
        let previous = expected
            .map(|uid| vault.sealed(&target(uid).binding()))
            .transpose()?;
        let result = tokio::select! {
            biased;
            _ = cancelled(&window) => return Err(CANCEL.into()),
            done = timeout(Duration::from_secs(120), scan(&window, endpoint, expected)) => {
                done.unwrap_or_else(|_| Err("本次授权超时，请重新扫码".into()))
            }
        };
        if !window.active() {
            return Err(CANCEL.into());
        }
        let result = result.and_then(|(identity, bytes)| {
            let account = target(expected.unwrap_or(identity.uid));
            let mut sessions = Sessions::default();
            let ticket = sessions.begin(account, Instant::now())?;
            let grant = Grant {
                ticket,
                kind: "Cookie",
                bytes: &bytes,
            };
            sessions
                .accept(grant, Instant::now(), vault, |_, _| {
                    if let Some(old) = previous
                        && vault.sealed(&account.binding())? != old
                    {
                        return Err("authorization changed during login".into());
                    }
                    Ok(identity)
                })
                .map_err(|_| "无法加密或提交授权，原账号未更改".into())
        });
        match result {
            Ok(account) => {
                window.close()?;
                return Ok(account.uid);
            }
            Err(error) if window.retry(&error.to_string()) => continue,
            Err(error) => return Err(error),
        }
    }
}
