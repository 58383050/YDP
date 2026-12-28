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
    let handoff = "no-session-handoff";
    let expected = [
        ("Y", "yande.re", "port-only"),
        ("P", "accounts.pixiv.net", "controlled-session-required"),
        ("D", "danbooru.donmai.us", handoff),
        ("S", "www.sakugabooru.com", "no-account-adapter"),
        ("G", "gelbooru.com", "manual-key"),
        ("R34", "rule34.xxx", "manual-key"),
        ("TWITTER", "x.com", handoff),
        ("ARTSTATION", "www.artstation.com", handoff),
        ("DEVIANTART", "www.deviantart.com", handoff),
        ("NEWGROUNDS", "www.newgrounds.com", handoff),
        ("BILIBILI", "passport.bilibili.com", "native-qr-live-unverified"),
        ("WEIBO", "passport.weibo.com", handoff),
        ("LOFTER", "www.lofter.com", handoff),
        ("TUMBLR", "www.tumblr.com", "request-token-required"),
        ("MISSKEY", "misskey.io", "session-id-required"),
        ("PAWOO", "pawoo.net", "registered-client-required"),
        ("SKEB", "skeb.jp", "no-bearer-grant"),
        ("BLUESKY", "bsky.app", "app-password-required"),
    ];
    assert_eq!(r275_lab::SITES.lines().count(), expected.len());
    for (name, host, reason) in expected {
        let info = login(temp.path(), &["info", name]);
        assert!(info.status.success());
        let output = String::from_utf8(info.stdout)?;
        let row = output.trim();
        assert!(r275_lab::SITES.lines().any(|site| site == row));
        let fields: Vec<_> = row.split('\t').collect();
        let [site, _, status, url, limit] = fields[..] else {
            panic!("incomplete entry")
        };
        assert_eq!((site, status, limit), (name, "blocked", reason));
        assert!(url.starts_with(&format!("https://{host}/")), "{url}");
        if name == "BILIBILI" {
            assert_eq!(
                url,
                "https://passport.bilibili.com/x/passport-login/web/qrcode/generate"
            );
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
