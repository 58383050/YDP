//! Only explicit loopback fixtures and public image hosts from the selected
//! source may supply a file. Public access requires a configured anonymous port.
use super::*;
use crate::crawl::{clock, public_port};
use url::Url;

pub(super) struct Route {
    pub ext: String,
    proxy: Option<u16>,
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
            Some(public_port(db, site, None)?)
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
        if let Some(port) = self.proxy {
            builder = builder.proxy(reqwest::Proxy::https(format!("http://127.0.0.1:{port}"))?);
        }
        let mut request = builder.build()?.get(url);
        let lane = if let Some(port) = self.proxy {
            if self.site == "P" {
                request = request.header("Referer", "https://www.pixiv.net/")
            }
            let lane = clock::key(&self.site, port, true);
            let spacing = clock::interval(&self.site, true)?;
            loop {
                busy.wait_for(|v| !*v).await.map_err(|_| "view closed")?;
                match clock::try_admit(&lane, spacing) {
                    Ok(()) => break,
                    Err(until) => {
                        tokio::time::sleep(Duration::from_millis(
                            (until - now()).clamp(1, 60000) as u64
                        ))
                        .await
                    }
                }
            }
            Some(lane)
        } else {
            None
        };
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
            let until = response
                .headers()
                .get("retry-after")
                .and_then(|s| s.to_str().ok())
                .and_then(|s| clock::deadline(s.trim(), at))
                .filter(|t| *t > at)
                .unwrap_or(at + if code == 429 { 60000 } else { 0 });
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
