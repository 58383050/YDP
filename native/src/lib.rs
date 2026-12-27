//! Native services for the isolated schema 065 desktop.
pub mod catalog;
pub mod crawl;
pub mod download;
pub mod filters;
pub mod identities;
pub mod login;
pub mod matrix;
pub mod media;
pub mod review;
pub mod storage;
mod vault;
use std::{
    collections::HashMap,
    time::{Duration, Instant},
};
pub use vault::Vault;
pub fn migrate(path: &std::path::Path, safety: &std::path::Path) -> Result<()> {
    storage::upgrade(path, safety, matrix::migrate_slice)
}
use windows_sys::Win32::Security::Cryptography::{
    BCRYPT_USE_SYSTEM_PREFERRED_RNG, BCryptGenRandom,
};
pub type Result<T> = std::result::Result<T, Box<dyn std::error::Error + Send + Sync>>;

pub const SITES: &str = include_str!("../sites.tsv");

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Target {
    pub site: &'static str,
    pub uid: u64,
    pub port: Option<u16>,
}

impl Target {
    pub fn binding(self) -> String {
        format!(
            "{}:{}:{}",
            self.site,
            self.uid,
            self.port.unwrap_or_default()
        )
    }

    pub fn kind(self) -> Result<&'static str> {
        let kind = SITES
            .lines()
            .map(|line| line.split('\t'))
            .find_map(|mut row| {
                if row.next() == Some(self.site) {
                    row.next()
                } else {
                    None
                }
            })
            .ok_or("unknown site")?;
        if kind == "Unavailable"
            || (self.site == "Y" && self.port.is_none())
            || self.port == Some(0)
        {
            return Err("授权范围不可用".into());
        }
        Ok(kind)
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub struct Ticket {
    pub target: Target,
    nonce: [u8; 32],
}

pub struct Grant<'a> {
    pub ticket: Ticket,
    pub kind: &'a str,
    pub bytes: &'a [u8],
}

pub struct Identity {
    pub uid: u64,
    pub read_allowed: bool,
}

// @state-holder One in-flight challenge per account and egress in the dedicated lab.
// A terminal event consumes exactly one ticket. Closing the window drops the owner.
#[derive(Default)]
pub struct Sessions(HashMap<Target, (Ticket, Instant)>);

impl Sessions {
    pub fn begin(&mut self, target: Target, now: Instant) -> Result<Ticket> {
        target.kind()?;
        self.expire(now);
        if let Some((ticket, _)) = self.0.get(&target) {
            return Ok(*ticket);
        }
        let mut nonce = [0; 32];
        // CNG fills the entire stack buffer or reports an error.
        if unsafe {
            BCryptGenRandom(
                std::ptr::null_mut(),
                nonce.as_mut_ptr(),
                32,
                BCRYPT_USE_SYSTEM_PREFERRED_RNG,
            )
        } != 0
        {
            return Err("无法初始化授权".into());
        }
        let ticket = Ticket { target, nonce };
        self.0
            .insert(target, (ticket, now + Duration::from_secs(120)));
        Ok(ticket)
    }

    pub fn expire(&mut self, now: Instant) {
        self.0.retain(|_, (_, deadline)| *deadline > now);
    }

    pub fn cancel(&mut self, ticket: Ticket) -> bool {
        if self
            .0
            .get(&ticket.target)
            .is_some_and(|entry| entry.0 == ticket)
        {
            self.0.remove(&ticket.target);
            return true;
        }
        false
    }

    pub fn accept(
        &mut self,
        grant: Grant<'_>,
        now: Instant,
        vault: &Vault,
        verify: impl FnOnce(Target, &[u8]) -> Result<Identity>,
    ) -> Result<Target> {
        self.expire(now);
        let target = grant.ticket.target;
        if !self.cancel(grant.ticket) {
            return Err("回调无效或已过期".into());
        }
        if grant.kind != target.kind()? || grant.bytes.is_empty() {
            return Err("凭证类型不符".into());
        }
        let prior = vault.sealed(&target.binding())?;
        let identity = verify(target, grant.bytes)?;
        if identity.uid != target.uid || !identity.read_allowed {
            return Err("身份或读取权限不符".into());
        }
        vault.commit(&target.binding(), grant.bytes, prior.as_deref())?;
        Ok(target)
    }
}
