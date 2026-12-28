//! Only explicit loopback fixtures and public image hosts from the selected
//! source may supply a file. Public access requires a configured anonymous port.
use super::*;
use crate::crawl::{clock, public_ports};
use url::Url;

pub(super) struct Route {
    pub ext: String,
    proxy: Option<(std::path::PathBuf, Vec<u16>)>,
    site: String,
}

impl Route {
    pub fn read(db: &Connection, raw: &str, site: &str) -> Result<Self> {
        let url = Url::parse(raw).map_err(|_| "invalid original URL")?;
        if !url.username().is_empty() || url.password().is_some() || url.fragment().is_some() {
            return Err("invalid original URL".into());
        }
        let ext = url
            .path()
            .rsplit('/')
            .next()
            .and_then(|s| s.rsplit_once('.'))
            .filter(|(base, _)| !base.is_empty())
            .ok_or("missing original extension")?
            .1
            .to_ascii_lowercase();
        crate::media::kind(&ext)?;
        let host = url.host_str().ok_or("missing image host")?;
        let proxy = if url.scheme() == "http"
            && host == "127.0.0.1"
            && !matches!(url.port(), None | Some(0 | 3001))
        {
            None
        } else {
            let allowed = match site {
                "P" => {
                    host.ends_with(".pximg.net")
                        || host == "pixiv.net"
                        || host.ends_with(".pixiv.net")
                }
                "Y" => host == "yande.re" || host.ends_with(".yande.re"),
                "D" => matches!(host, "danbooru.donmai.us" | "cdn.donmai.us"),
                _ => false,
            };
            if !allowed || url.scheme() != "https" || url.port().is_some() {
                return Err("original host does not match source".into());
            }
            Some((db.path().ok_or("missing database path")?.into(), public_ports(db, site, None)?))
        };
        Ok(Self {
            ext,
            proxy,
            site: site.into(),
        })
    }

    pub async fn send(
        self,
        url: &str,
        mut busy: watch::Receiver<bool>,
    ) -> Result<reqwest::Response> {
        let mut builder = reqwest::Client::builder()
            .no_proxy()
            .redirect(reqwest::redirect::Policy::none())
            .retry(reqwest::retry::never())
            .connect_timeout(Duration::from_secs(10))
            .read_timeout(Duration::from_secs(30));
        let lane = if let Some((path, ports)) = self.proxy {
            let ports = if self.site == "P" {
                tokio::task::spawn_blocking(move || crate::storage::eligible(&path, ports)).await??
            } else {
                ports
            };
            let spacing = clock::interval(&self.site, true)?;
            let port = loop {
                busy.wait_for(|v| !*v).await.map_err(|_| "view closed")?;
                let routes = ports.iter().map(|&p| (p, clock::key(&self.site, p, true)));
                match clock::reserve(routes, spacing) {
                    Ok(port) => break port,
                    Err(until) => tokio::time::sleep(Duration::from_millis(
                        (until - now()).clamp(1, 60000) as u64
                    )).await,
                }
            };
            builder = builder.proxy(reqwest::Proxy::https(format!("http://127.0.0.1:{port}"))?);
            Some(clock::key(&self.site, port, true))
        } else {
            None
        };
        let mut request = builder.build()?.get(url);
        if lane.is_some() && self.site == "P" {
            request = request.header("Referer", "https://www.pixiv.net/");
        }
        let response = request.send().await.map_err(|e| {
            if e.is_timeout() {
                "download_timeout"
            } else {
                "download_connection"
            }
        })?;
        let code = response.status().as_u16();
        if code != 200 {
            let at = now();
            let after = response.headers().get("retry-after").and_then(|s| s.to_str().ok());
            let until = clock::retry_at(after, at, code);
            if let Some(key) = lane
                && code == 429
            {
                clock::cooldown(&key, until)
            }
            return Err(format!("http_{code}:{}", (until - at).div_euclid(1000)).into());
        }
        Ok(response)
    }
}
