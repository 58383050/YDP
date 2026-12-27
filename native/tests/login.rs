use r275_lab::{Grant, Identity, Result, Sessions, Target, Vault};
use std::{
    fs,
    path::Path,
    process::{Command, Output},
    time::Instant,
};

fn login(dir: &Path, args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .arg("login")
        .args(args)
        .current_dir(dir)
        .output()
        .unwrap()
}

#[test]
fn every_site_exposes_its_limit_without_starting_authorization() -> Result<()> {
    let temp = tempfile::tempdir()?;
    let rows: Vec<_> = r275_lab::SITES.lines().collect();
    assert_eq!(rows.len(), 18);
    for row in rows {
        let fields: Vec<_> = row.split('\t').collect();
        let [name, _, status, url, reason] = fields[..] else {
            panic!("incomplete entry")
        };
        let info = login(temp.path(), &["info", name]);
        assert!(info.status.success());
        assert_eq!(String::from_utf8(info.stdout)?.trim(), row);
        assert_eq!(status, "blocked");
        assert!(url.starts_with("https://") && !reason.is_empty());
        if name == "BILIBILI" {
            assert_eq!(
                url,
                "https://passport.bilibili.com/x/passport-login/web/qrcode/generate"
            );
            assert_eq!(reason, "native-qr-live-unverified");
        } else {
            let rejected = login(temp.path(), &[name]);
            assert!(!rejected.status.success());
            assert!(String::from_utf8(rejected.stderr)?.contains(reason));
            assert!(rejected.stdout.is_empty());
        }
    }
    assert_eq!(fs::read_dir(temp.path())?.count(), 0);
    Ok(())
}

#[test]
fn no_arbitrary_credentials_callbacks_or_egress_on_command_line() -> Result<()> {
    let temp = tempfile::tempdir()?;
    let marker = "synthetic-input-must-not-be-echoed";
    for args in [
        vec![],
        vec!["K"],
        vec!["info", "K"],
        vec![marker],
        vec!["BILIBILI", marker],
        vec!["BILIBILI", "0"],
        vec!["BILIBILI", "01"],
        vec!["BILIBILI", "-1"],
        vec!["BILIBILI", "18446744073709551616"],
        vec!["BILIBILI", "1", "7911"],
        vec!["BILIBILI", "1", marker],
        vec!["check", "BILIBILI"],
        vec!["check", "BILIBILI", marker],
        vec!["check", "BILIBILI", "1"],
    ] {
        let out = login(temp.path(), &args);
        assert!(!out.status.success());
        assert!(out.stdout.is_empty());
        assert!(!String::from_utf8(out.stderr)?.contains(marker));
    }
    assert_eq!(fs::read_dir(temp.path())?.count(), 0);
    Ok(())
}

#[test]
fn restart_check_does_not_consume_an_offline_or_different_binding() -> Result<()> {
    let temp = tempfile::tempdir()?;
    let target = Target {
        site: "BILIBILI",
        uid: 71,
        port: None,
    };
    let sample = b"opaque-offline-fixture";
    let mut pending = Sessions::default();
    for (file, query) in [
        ("simulation.db", "71"),
        ("r275-authorization.sqlite3", "72"),
    ] {
        let vault = Vault(temp.path().join(file));
        let ticket = pending.begin(target, Instant::now())?;
        pending.accept(
            Grant {
                ticket,
                kind: "Cookie",
                bytes: sample,
            },
            Instant::now(),
            &vault,
            |_, _| {
                Ok(Identity {
                    uid: target.uid,
                    read_allowed: true,
                })
            },
        )?;
        let before = fs::read(&vault.0)?;
        let output = login(temp.path(), &["check", "BILIBILI", query]);
        assert!(!output.status.success());
        assert!(output.stdout.is_empty());
        assert!(!String::from_utf8(output.stderr)?.contains("opaque-offline-fixture"));
        assert_eq!(fs::read(&vault.0)?, before);
        assert!(vault.matches(&target.binding(), sample)?);
    }
    let invalid = login(temp.path(), &["check", "BILIBILI", "71"]);
    assert!(!invalid.status.success());
    assert!(!String::from_utf8(invalid.stderr)?.contains("opaque-offline-fixture"));
    let auth = Vault(temp.path().join("r275-authorization.sqlite3"));
    let offline = Vault(temp.path().join("simulation.db"));
    let wrong = login(temp.path(), &["forget", "BILIBILI", "72"]);
    assert!(!wrong.status.success());
    assert!(auth.matches(&target.binding(), sample)?);
    let removed = login(temp.path(), &["forget", "BILIBILI", "71"]);
    assert!(removed.status.success());
    assert!(!auth.matches(&target.binding(), sample)?);
    assert!(offline.matches(&target.binding(), sample)?);
    assert!(
        !login(temp.path(), &["check", "BILIBILI", "71"])
            .status
            .success()
    );
    Ok(())
}
