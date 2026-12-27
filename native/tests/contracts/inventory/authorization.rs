use super::super::grant_scope::{store, target};
use super::*;
use r275_lab::{Grant, Identity, Sessions};
use std::time::Instant;

// docs/isolated-oauth-account-login-requirement-20261225.md §2.1
// The verifier is synthetic. These checks cover the handoff and durable
// binding only, not browser storage isolation or parsing by a live provider.
macro_rules! credentials {
    ($($name:ident, $site:literal, $kind:literal, $wrong:literal, $bytes:literal;)+) => {$(
        #[test]
        fn $name() {
            let d = tempfile::tempdir().unwrap();
            let v = store(d.path());
            let now = Instant::now();
            let mut sessions = Sessions::default();
            let a = target($site, 101, None);
            let b = target($site, 102, None);
            let first = sessions.begin(a, now).unwrap();
            let peer = sessions.begin(b, now).unwrap();
            let rejected = Grant {ticket:first, kind:$wrong, bytes:b"foreign"};
            assert!(sessions.accept(rejected, now, &v,
                |_,_| panic!("{} wrong credential reached verification", $site)).is_err(),
                "EA-1099 {}", $site);
            let valid = Grant {ticket:peer, kind:$kind, bytes:$bytes};
            sessions.accept(valid, now, &v, |owner, bytes| {
                assert_eq!(owner.uid, 102, "EA-1099 {}", $site);
                assert_eq!(bytes, $bytes, "EA-1099 {}", $site);
                Ok(Identity {uid:102, read_allowed:true})
            }).unwrap();
            let reopened = store(d.path());
            assert!(reopened.matches(&b.binding(), $bytes).unwrap(), "EA-1099 {}", $site);
            assert!(!reopened.matches(&a.binding(), $bytes).unwrap(), "EA-1099 {}", $site);
            assert!(!reopened.matches(&a.binding(), b"foreign").unwrap(), "EA-1099 {}", $site);
        }
    )+};
}

credentials! {
    api_key_g, "G", "ApiKeyUid", "Cookie", b"fixture-key 102";
    api_key_r34, "R34", "ApiKeyUid", "Cookie", b"fixture-key 102";
    oauth_pair, "TUMBLR", "OAuth1Pair", "AccessToken", b"fixture-token fixture-secret";
    access_token, "PAWOO", "AccessToken", "OAuth1Pair", b"fixture-access";
    app_password, "BLUESKY", "AppPassword", "Cookie", b"fixture-pass";
    api_token, "MISSKEY", "ApiToken", "Cookie", b"fixture-api";
    bearer, "SKEB", "Bearer", "Cookie", b"fixture-bearer";
    pixiv, "P", "Cookie", "Bearer", b"session=fixture";
    danbooru, "D", "Cookie", "ApiToken", b"session=fixture";
    bilibili, "BILIBILI", "Cookie", "ApiToken", b"SESSDATA=a=b";
    twitter, "TWITTER", "Cookie", "ApiToken", b"auth_token=fixture";
    artstation, "ARTSTATION", "Cookie", "ApiToken", b"session=fixture";
    deviantart, "DEVIANTART", "Cookie", "ApiToken", b"session=fixture";
    newgrounds, "NEWGROUNDS", "Cookie", "ApiToken", b"session=fixture";
    weibo, "WEIBO", "Cookie", "ApiToken", b"session=fixture";
    lofter, "LOFTER", "Cookie", "ApiToken", b"session=fixture";
}

#[test]
fn classified_failure_spares_other_routes() {
    let d = tempfile::tempdir().unwrap();
    let events = json!([
        {"site":"D","port":7911,"at":1,"result":"connection"},
        {"site":"D","port":7911,"at":2,"result":"http_503"},
        {"site":"D","port":7911,"at":3},
        {"site":"D","port":7912,"at":3},
        {"site":"D","port":7911,"at":15001},
        {"site":"D","port":7911,"at":15002}
    ]);
    let rows = json(d.path(), &["crawl","timeline",&events.to_string()]);
    assert_eq!(rows.as_array().unwrap().len(), 6, "EA-1094");
    assert_eq!(rows[2]["granted"], false, "EA-1094");
    assert_eq!(rows[3]["granted"], true, "EA-982");
    assert_eq!(rows[4]["granted"], false, "EA-982");
    assert_eq!(rows[5]["granted"], true, "EA-1094");
}
