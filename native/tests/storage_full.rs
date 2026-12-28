use r275_lab::{Grant, Identity, Sessions, Target, Vault};
use rusqlite::Connection;
use std::{fs, path::Path, process::Command, time::Instant};

const VAULT: &str = "r275-authorization.sqlite3";
const SAMPLE: &[u8] = b"synthetic-only-vault-roundtrip";

fn synthetic_credential(key: &[u8]) -> String {
    use sha2::{Digest, Sha256};
    use std::ptr::null_mut;
    use windows_sys::Win32::Security::Cryptography::*;
    let secret = Sha256::digest(key);
    let mut nonce = [0; 12];
    let mut encrypted = vec![0; SAMPLE.len() + 16];
    let (body, tag) = encrypted.split_at_mut(SAMPLE.len());
    let mut mode = BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO {
        cbSize: std::mem::size_of::<BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO>() as u32,
        dwInfoVersion: BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO_VERSION,
        pbNonce: nonce.as_mut_ptr(),
        cbNonce: 12,
        pbTag: tag.as_mut_ptr(),
        cbTag: 16,
        ..Default::default()
    };
    let mut handle = null_mut();
    let mut size = 0;
    // Synthetic, single-use fixture. Buffers are kept alive for synchronous CNG calls.
    unsafe {
        assert_eq!(
            BCryptGenerateSymmetricKey(
                BCRYPT_AES_GCM_ALG_HANDLE,
                &mut handle,
                null_mut(),
                0,
                secret.as_ptr(),
                32,
                0
            ),
            0
        );
        let status = BCryptEncrypt(
            handle,
            SAMPLE.as_ptr(),
            SAMPLE.len() as u32,
            (&mut mode as *mut BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO).cast(),
            null_mut(),
            0,
            body.as_mut_ptr(),
            body.len() as u32,
            &mut size,
            0,
        );
        BCryptDestroyKey(handle);
        assert_eq!(status, 0);
        let mut out = vec![0u8; 256];
        size = out.len() as u32;
        assert_ne!(
            CryptBinaryToStringA(
                encrypted.as_ptr(),
                encrypted.len() as u32,
                CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
                out.as_mut_ptr(),
                &mut size
            ),
            0
        );
        out.truncate(size as usize);
        String::from_utf8(out).unwrap()
    }
}

#[test]
fn legacy_aes_gcm_key_is_dpapi_wrapped_and_must_authenticate() {
    let fixture = fixture();
    let root = fixture.path();
    let key = "2".repeat(64);
    fs::write(root.join("credential.key"), &key).unwrap();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at) VALUES(1,'P','a','offline',7)").unwrap();
    db.execute(
        "INSERT INTO platform_credential VALUES(1,?,'AAAAAAAAAAAAAAAA',1)",
        [synthetic_credential(key.as_bytes())],
    )
    .unwrap();
    call(root, &["storage", "backup-full", "safe"], true);
    assert!(!root.join("safe/credential.key").exists());
    fs::write(root.join("credential.key"), "3".repeat(64)).unwrap();
    call(root, &["storage", "backup-full", "wrong"], false);
    assert!(!root.join("wrong").exists());
    call(root, &["storage", "restore-full", "safe", "ok"], true);
    assert_eq!(
        fs::read_to_string(root.join("ok/credential.key")).unwrap(),
        key
    );
    assert_eq!(
        fs::read_to_string(root.join("credential.key")).unwrap(),
        "3".repeat(64)
    );
}

fn call(dir: &Path, args: &[&str], ok: bool) -> String {
    let o = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    let err = String::from_utf8_lossy(&o.stderr);
    assert_eq!(o.status.success(), ok, "{args:?}: {err}");
    for bytes in [&o.stderr, &o.stdout] {
        assert!(!bytes.windows(SAMPLE.len()).any(|w| w == SAMPLE));
    }
    String::from_utf8(o.stdout).unwrap()
}

fn target() -> Target {
    Target {
        site: "BILIBILI",
        uid: 572,
        port: None,
    }
}

fn fixture() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    call(
        root,
        &[
            "seed",
            Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("../src/server/db/migrations")
                .to_str()
                .unwrap(),
        ],
        true,
    );
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO library_config(id,library_root,package_root) VALUES(1,'originals','packages');
        INSERT INTO local_file(artist_id,rel_path,present,owned) VALUES(1,'studio/1/old.jpg',1,1),(1,'gone.png',0,1);
        INSERT INTO crawl_task(round_id,artist_id,created_at,updated_at) VALUES(1,1,1,1)").unwrap();
    for name in ["originals/studio/1", "packages/studio/1"] {
        fs::create_dir_all(root.join(name)).unwrap();
    }
    for name in [
        "originals/studio/1/old.jpg",
        "originals/studio/1/old.jpg.rot",
        "packages/studio/1/old.mpkg",
        "packages/studio/1/old.bin",
    ] {
        fs::write(root.join(name), name).unwrap();
    }
    let mut sessions = Sessions::default();
    let ticket = sessions.begin(target(), Instant::now()).unwrap();
    sessions
        .accept(
            Grant {
                ticket,
                kind: "Cookie",
                bytes: SAMPLE,
            },
            Instant::now(),
            &Vault(root.join(VAULT)),
            |t, _| {
                Ok(Identity {
                    uid: t.uid,
                    read_allowed: true,
                })
            },
        )
        .unwrap();
    dir
}

#[test]
fn full_roundtrip_retains_pending_tasks_history_packages_and_reusable_bound_grant() {
    let fixture = fixture();
    let dir = fixture.path();
    call(dir, &["storage", "backup-full", "archive"], true);
    call(dir, &["storage", "backup-full", "archive"], false);
    call(dir, &["storage", "restore-full", "archive", "copy"], true);
    call(dir, &["storage", "restore-full", "archive", "copy"], false);
    let copy = dir.join("copy");
    call(&copy, &["storage", "check"], true);
    let vault = Vault(copy.join(VAULT));
    assert!(vault.matches(&target().binding(), SAMPLE).unwrap());
    assert!(!vault.matches("BILIBILI:573:0", SAMPLE).unwrap());
    assert!(!copy.join("credential.key").exists());
    for name in [
        "originals/studio/1/old.jpg",
        "originals/studio/1/old.jpg.rot",
        "packages/studio/1/old.mpkg",
        "packages/studio/1/old.bin",
    ] {
        assert_eq!(fs::read(copy.join(name)).unwrap(), name.as_bytes());
        assert_eq!(fs::read(dir.join(name)).unwrap(), name.as_bytes());
    }
    let db = Connection::open(copy.join("sample.db")).unwrap();
    assert_eq!(
        db.query_row("SELECT library_root FROM library_config", [], |r| r
            .get::<_, String>(0))
            .unwrap(),
        copy.join("originals").to_str().unwrap()
    );
    assert_eq!(
        db.query_row("SELECT count(*) FROM crawl_task", [], |r| r
            .get::<_, u32>(0))
            .unwrap(),
        1
    );
    assert_eq!(
        db.query_row(
            "SELECT present FROM local_file WHERE rel_path='gone.png'",
            [],
            |r| r.get::<_, u32>(0)
        )
        .unwrap(),
        0
    );
    call(&copy, &["storage", "backup-full", "second"], true);
}

#[test]
fn changed_missing_and_traversal_history_leave_no_partial_publication() {
    let fixture = fixture();
    let root = fixture.path();
    call(root, &["storage", "backup-full", "archive"], true);
    fs::write(root.join("archive/packages/studio/1/old.bin"), b"tampered").unwrap();
    call(
        root,
        &["storage", "restore-full", "archive", "restored"],
        false,
    );
    assert!(!root.join("restored").exists());
    fs::remove_file(root.join("originals/studio/1/old.jpg")).unwrap();
    call(root, &["storage", "backup-full", "missing"], false);
    assert!(!root.join("missing").exists());
    let db = Connection::open(root.join("sample.db")).unwrap();
    for bad in [
        "../sample.db",
        "studio/../old.jpg",
        "C:/secret",
        "//server/share",
        "studio/a:secret",
        "CON.jpg",
        "studio/a. ",
    ] {
        db.execute("UPDATE local_file SET rel_path=? WHERE present=1", [bad])
            .unwrap();
        call(root, &["storage", "backup-full", "bad"], false);
        assert!(!root.join("bad").exists());
    }
    assert!(!fs::read_dir(root).unwrap().any(|e| {
        e.unwrap()
            .file_name()
            .to_string_lossy()
            .starts_with(".full-")
    }));
}

#[test]
fn dpapi_binding_mismatch_and_unreadable_legacy_credentials_fail_closed() {
    let fixture = fixture();
    let root = fixture.path();
    let vault = Connection::open(root.join(VAULT)).unwrap();
    vault
        .execute("UPDATE simulation SET binding='BILIBILI:573:0'", [])
        .unwrap();
    call(root, &["storage", "backup-full", "bad"], false);
    assert!(!root.join("bad").exists());
    vault
        .execute("UPDATE simulation SET binding='BILIBILI:572:0'", [])
        .unwrap();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at) VALUES(1,'P','a','offline',7);
        INSERT INTO platform_credential VALUES(1,'broken','broken',1)").unwrap();
    call(root, &["storage", "backup-full", "missing"], false);
    fs::write(root.join("credential.key"), "1".repeat(64)).unwrap();
    call(root, &["storage", "backup-full", "invalid"], false);
    assert!(!root.join("invalid").exists() && !root.join("missing").exists());
    assert_eq!(
        fs::read_to_string(root.join("credential.key")).unwrap(),
        "1".repeat(64)
    );
}

#[test]
fn restored_instance_can_browse_and_detects_tampered_covers() {
    let fixture = fixture();
    let root = fixture.path();
    call(root, &["storage", "backup-full", "portable"], true);
    call(
        root,
        &["storage", "restore-full", "portable", "recovered"],
        true,
    );
    let copy = root.join("recovered");
    let log = call(
        &copy,
        &["headless", "open", "back", "next", "previous"],
        true,
    );
    let frames: Vec<_> = log.lines().filter(|line| line.starts_with("peak=")).collect();
    assert_eq!(frames.len(), 5, "{log}");
    for (frame, (page, first, detail)) in frames.iter().zip([
        (1, 1, false), (1, 1, true), (1, 1, false), (2, 41, false), (1, 1, false),
    ]) {
        let summary = format!("page={page}/4 count=40 first={first} painted=true ");
        assert!(frame.contains(&summary), "{frame}");
        assert_eq!(frame.contains(" detail="), detail, "{frame}");
        if detail {
            assert!(frame.contains(" detail=1 "), "{frame}");
        }
    }
    assert_eq!(
        fs::read(root.join("covers/1.webp")).unwrap(),
        fs::read(copy.join("covers/1.webp")).unwrap()
    );
    fs::write(root.join("portable/covers/1.webp"), b"broken").unwrap();
    call(
        root,
        &["storage", "restore-full", "portable", "broken"],
        false,
    );
    assert!(!root.join("broken").exists());
}
