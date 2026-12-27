use super::super::grant_scope::{store, target};
use r275_lab::{Grant, Identity, Sessions};
use std::time::Instant;

// docs/isolated-oauth-account-login-requirement-20261225.md §3
// The provider verification boundary is synthetic. The vault and ticket
// lifecycle are real, including a stale callback after the next login.
macro_rules! switch {
    ($($name:ident, $ea:literal, $site:literal, $kind:literal, $first:literal, $second:literal;)+) => {$(
        #[test]
        fn $name() {
            let dir = tempfile::tempdir().unwrap();
            let vault = store(dir.path());
            let mut auth = Sessions::default();
            let now = Instant::now();
            let a = target($site, 101, None);
            let b = target($site, 102, None);
            let old = auth.begin(a, now).unwrap();
            let grant = |ticket, bytes| Grant { ticket, kind:$kind, bytes };
            let verify = |owner: r275_lab::Target, _: &[u8]| {
                Ok(Identity { uid:owner.uid, read_allowed:true })
            };
            assert_eq!(auth.accept(grant(old,$first),now,&vault,verify).unwrap(), a, $ea);
            let wrong = auth.begin(b, now).unwrap();
            assert!(auth.accept(grant(wrong,$first),now,&vault,|_,_| {
                Ok(Identity { uid:a.uid, read_allowed:true })
            }).is_err(), $ea);
            assert!(!vault.matches(&b.binding(),$first).unwrap(), $ea);
            let next = auth.begin(b, now).unwrap();
            assert!(auth.accept(grant(old,$second),now,&vault,|_,_| panic!($ea)).is_err(), $ea);
            assert_eq!(auth.accept(grant(next,$second),now,&vault,verify).unwrap(), b, $ea);
            let reopened = store(dir.path());
            for (owner, expected, forbidden) in [(a,$first.as_slice(),$second.as_slice()),
                (b,$second.as_slice(),$first.as_slice())] {
                assert!(reopened.matches(&owner.binding(),expected).unwrap(), $ea);
                assert!(!reopened.matches(&owner.binding(),forbidden).unwrap(), $ea);
            }
        }
    )+};
}

switch! {
    tumblr_pair, "EA-1099", "TUMBLR", "OAuth1Pair", b"one secret1", b"two secret2";
    misskey, "EA-1099", "MISSKEY", "ApiToken", b"token1", b"token2";
    pawoo, "EA-1099", "PAWOO", "AccessToken", b"access1", b"access2";
    skeb, "EA-1099", "SKEB", "Bearer", b"bearer1", b"bearer2";
    bluesky, "EA-1099", "BLUESKY", "AppPassword", b"pass1", b"pass2";
    pixiv, "EA-1099", "P", "Cookie", b"session=1", b"session=2";
    booru, "EA-1099", "R34", "ApiKeyUid", b"key1 101", b"key2 102";
}

#[test]
fn retired_site_cannot_start_a_session() {
    let mut auth = Sessions::default();
    let now = Instant::now();
    assert!(auth.begin(target("P", 101, None), now).is_ok(), "EA-LAT-NO-KONA");
    for site in ["K", "KONACHAN", "Konachan"] {
        assert!(auth.begin(target(site, 101, None), now).is_err(), "EA-LAT-NO-KONA {site}");
    }
}
