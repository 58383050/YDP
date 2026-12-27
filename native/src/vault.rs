use crate::Result;
use rusqlite::{Connection, OptionalExtension, params};
use std::ptr::{null, null_mut};
use windows_sys::Win32::{Foundation::LocalFree, Security::Cryptography::*};

fn protect(input: &[u8], binding: &str, seal: bool) -> Result<Vec<u8>> {
    fn blob(data: &[u8]) -> CRYPT_INTEGER_BLOB {
        CRYPT_INTEGER_BLOB {
            cbData: data.len() as u32,
            pbData: data.as_ptr().cast_mut(),
        }
    }
    let mut out = CRYPT_INTEGER_BLOB::default();
    let entropy = blob(binding.as_bytes());
    // DPAPI reads the two borrowed buffers synchronously and allocates output with LocalAlloc.
    unsafe {
        let ok = if seal {
            CryptProtectData(
                &blob(input),
                null(),
                &entropy,
                null(),
                null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        } else {
            CryptUnprotectData(
                &blob(input),
                null_mut(),
                &entropy,
                null(),
                null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        };
        if ok == 0 {
            return Err(std::io::Error::last_os_error().into());
        }
        let result = std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec();
        if !seal {
            for index in 0..out.cbData as usize {
                out.pbData.add(index).write_volatile(0);
            }
        }
        LocalFree(out.pbData.cast());
        Ok(result)
    }
}

// @state-holder One vault per file. The original table name preserves offline
// databases. The login command and the simulator never share a database.
pub struct Vault(pub std::path::PathBuf);

impl Vault {
    pub(crate) fn commit(&self, binding: &str, grant: &[u8], prior: Option<&[u8]>) -> Result<()> {
        let sealed = protect(grant, binding, true)?;
        let db = Connection::open(&self.0)?;
        db.execute_batch(
            "CREATE TABLE IF NOT EXISTS simulation(binding TEXT PRIMARY KEY,sealed BLOB NOT NULL)",
        )?;
        let changed = match prior {
            None => db.execute(
                "INSERT OR IGNORE INTO simulation VALUES(?,?)",
                params![binding, sealed],
            )?,
            Some(old) => db.execute(
                "UPDATE simulation SET sealed=? WHERE binding=? AND sealed=?",
                params![sealed, binding, old],
            )?,
        };
        if changed != 1 {
            return Err("authorization changed during verification".into());
        }
        Ok(())
    }

    pub(crate) fn sealed(&self, binding: &str) -> Result<Option<Vec<u8>>> {
        if !self.0.try_exists()? {
            return Ok(None);
        }
        let db = Connection::open_with_flags(&self.0, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        let row: Option<Vec<u8>> = db
            .query_row(
                "SELECT sealed FROM simulation WHERE binding=?1",
                [binding],
                |r| r.get(0),
            )
            .optional()?;
        Ok(row)
    }

    pub(crate) fn restore(&self, binding: &str) -> Result<Option<Vec<u8>>> {
        self.sealed(binding)?
            .map(|bytes| protect(&bytes, binding, false))
            .transpose()
    }

    pub(crate) fn forget(&self, binding: &str, expected: Option<&str>) -> Result<bool> {
        let db = Connection::open_with_flags(&self.0, rusqlite::OpenFlags::SQLITE_OPEN_READ_WRITE)?;
        let Some(old) = self.sealed(binding)? else {
            return Ok(false);
        };
        if expected.is_some_and(|revision| revision != Self::revision(&old)) {
            return Ok(false);
        }
        Ok(db.execute(
            "DELETE FROM simulation WHERE binding=? AND sealed=?",
            params![binding, old],
        )? == 1)
    }

    pub(crate) fn revision(bytes: &[u8]) -> String {
        use sha2::{Digest, Sha256};
        Sha256::digest(bytes)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect()
    }

    pub fn matches(&self, binding: &str, expected: &[u8]) -> Result<bool> {
        Ok(self.restore(binding)?.as_deref() == Some(expected))
    }
}
