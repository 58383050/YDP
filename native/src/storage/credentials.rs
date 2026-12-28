//! DPAPI-bound native grants and the legacy local key. Only the restored
//! instance gets a credential.key file. No ambient keys, logging or network.
use super::{package::reader, snapshot::pages};
use crate::{Result, Vault};
use rusqlite::Connection;
use sha2::{Digest, Sha256};
use std::{fs, io::Write, path::Path, ptr::null_mut};
use windows_sys::Win32::Security::Cryptography::*;

pub(super) const AUTH: &str = "r275-authorization.sqlite3";
pub(super) const SEALED: &str = "credential-key.sqlite3";
const BINDING: &str = "r275:credential.key:v1";

fn decode(s: &str) -> Result<Vec<u8>> {
    let mut n = u32::try_from(s.len())?;
    if s.is_empty() || !s.is_ascii() || s.contains('\0') {
        return Err("invalid credential field".into());
    }
    let mut buf = vec![0; s.len()];
    // Crypt32 accepts explicit ASCII input and returns at most input.len() bytes.
    if unsafe {
        CryptStringToBinaryA(
            s.as_ptr(),
            n,
            CRYPT_STRING_BASE64,
            buf.as_mut_ptr(),
            &mut n,
            null_mut(),
            null_mut(),
        )
    } == 0
    {
        return Err("invalid credential encoding".into());
    }
    buf.truncate(n as usize);
    Ok(buf)
}

fn decrypt(key: &[u8], cipher: &str, iv: &str) -> Result<Vec<u8>> {
    let mut bytes = decode(cipher)?;
    let mut nonce = decode(iv)?;
    if bytes.len() <= 16 || nonce.len() != 12 {
        return Err("invalid credential envelope".into());
    }
    let offset = bytes.len() - 16;
    let (body, tag) = bytes.split_at_mut(offset);
    let mut output = vec![0u8; body.len()];
    let mut mode = BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO {
        cbSize: std::mem::size_of::<BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO>() as u32,
        dwInfoVersion: BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO_VERSION,
        pbNonce: nonce.as_mut_ptr(),
        cbNonce: 12,
        pbTag: tag.as_mut_ptr(),
        cbTag: 16,
        ..Default::default()
    };
    let mut length = 0;
    let mut handle = null_mut();
    // CNG owns the key object. Borrowed slices live across the synchronous
    // authenticated decrypt, and the handle is destroyed on both outcomes.
    let status = unsafe {
        if BCryptGenerateSymmetricKey(
            BCRYPT_AES_GCM_ALG_HANDLE,
            &mut handle,
            null_mut(),
            0,
            key.as_ptr(),
            key.len() as u32,
            0,
        ) != 0
        {
            return Err("credential verification unavailable".into());
        }
        let status = BCryptDecrypt(
            handle,
            body.as_ptr(),
            body.len() as u32,
            (&mut mode as *mut BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO).cast(),
            null_mut(),
            0,
            output.as_mut_ptr(),
            output.len() as u32,
            &mut length,
            0,
        );
        BCryptDestroyKey(handle);
        status
    };
    if status != 0 || length as usize != body.len() {
        wipe(&mut output);
        return Err("credential authentication failed".into());
    }
    Ok(output)
}

pub(super) fn session<T>(path: &Path, cipher: &str, iv: &str, read: impl FnOnce(&[u8]) -> Result<T>) -> Result<T> {
    let mut raw = fs::read(path.with_file_name("credential.key"))?;
    let key = Sha256::digest(&raw);
    wipe(&mut raw);
    let mut bytes = decrypt(&key, cipher, iv)?;
    let auth = read(&bytes);
    wipe(&mut bytes);
    auth
}

fn wipe(bytes: &mut [u8]) {
    for byte in bytes {
        // A unique live byte is overwritten before freeing the grant buffer.
        unsafe {
            std::ptr::write_volatile(byte, 0);
        }
    }
}

fn legacy(db: &Connection, raw: &[u8]) -> Result<()> {
    if raw.len() != 64
        || !raw
            .iter()
            .all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase())
    {
        return Err("invalid credential key".into());
    }
    let key = Sha256::digest(raw);
    let mut q=db.prepare("SELECT cipher,iv FROM platform_credential
        UNION ALL SELECT cipher,iv FROM port_account WHERE cipher IS NOT NULL
        UNION ALL SELECT json_extract(email,'$.cipher'),json_extract(email,'$.iv') FROM port_account WHERE email IS NOT NULL AND email<>''")?;
    let mut rows = q.query([])?;
    while let Some(row) = rows.next()? {
        wipe(&mut decrypt(&key, &row.get::<_, String>(0)?, &row.get::<_, String>(1)?)?);
    }
    Ok(())
}

pub(super) fn capture(root: &Path, stage: &Path, db: &Connection) -> Result<()> {
    if root.join(AUTH).try_exists()? {
        let mut out = Connection::open(stage.join(AUTH))?;
        pages(&reader(&root.join(AUTH))?, &mut out)?;
        out.execute_batch("PRAGMA journal_mode=DELETE")?;
    }
    if db.prepare("SELECT 1 FROM platform_credential UNION ALL SELECT 1 FROM port_account WHERE cipher IS NOT NULL OR email IS NOT NULL")?.exists([])?{
        let mut raw=fs::read(root.join("credential.key"))?;
        let result=Vault(stage.join(SEALED)).commit(BINDING,&raw,None);
        wipe(&mut raw);
        result?;
    }
    Ok(())
}

pub(super) fn check(stage: &Path, db: &Connection, restore: bool) -> Result<()> {
    let auth = stage.join(AUTH);
    if auth.try_exists()? {
        let vault = Vault(auth);
        let conn = reader(&vault.0)?;
        if conn.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))? != "ok" {
            return Err("damaged vault".into());
        }
        let mut q = conn.prepare("SELECT binding FROM simulation")?;
        for binding in q.query_map([], |r| r.get::<_, String>(0))? {
            let mut grant = vault
                .restore(&binding?)?
                .filter(|g| !g.is_empty())
                .ok_or("unreadable grant")?;
            wipe(&mut grant);
        }
    }
    let sealed = stage.join(SEALED);
    if sealed.try_exists()?{
        let mut raw=Vault(sealed.clone()).restore(BINDING)?.ok_or("missing credential key")?;
        let result=legacy(db,&raw).and_then(|()|{
            if restore{
                let mut key=fs::File::create_new(stage.join("credential.key"))?;
                key.write_all(&raw)?;
                key.sync_all()?;
                fs::remove_file(sealed)?;
            }
            Ok(())
        });
        wipe(&mut raw);
        result?;
    }else if db.prepare("SELECT 1 FROM platform_credential UNION ALL SELECT 1 FROM port_account WHERE cipher IS NOT NULL OR email IS NOT NULL")?.exists([])?{
        return Err("credential key missing".into());
    }
    Ok(())
}
