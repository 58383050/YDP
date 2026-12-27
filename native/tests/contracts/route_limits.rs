use super::*;
use serde_json::json;

pub(super) fn timeline(events: Value, expected: &[bool]) {
    let dir = tempfile::tempdir().unwrap();
    let rows = json(dir.path(), &["crawl", "timeline", &events.to_string()]);
    let grants = rows
        .as_array()
        .unwrap()
        .iter()
        .map(|r| r["granted"].as_bool().unwrap())
        .collect::<Vec<_>>();
    assert_eq!(grants, expected, "{events} -> {rows}");
}

fn start(site: &str, port: u16, at: i64) -> Value {
    json!({"site":site,"port":port,"at":at})
}
fn response(site: &str, port: u16, at: i64, code: &str) -> Value {
    json!({"site":site,"port":port,"at":at,"result":code})
}
fn limited(site: &str, port: u16, at: i64, after: &str) -> Value {
    json!({"site":site,"port":port,"at":at,"result":"http_429","after":after})
}

// tests/integration/platform/239-node-429-failover.test.mjs
// tests/unit/platform/239-node-429-cooldown.test.mjs (route scope only).
#[test]
fn all_ports_cooling_reopen_independently_without_shortening_a_repeated_limit() {
    for site in ["Y", "P", "D", "WEIBO", "DEVIANTART"] {
        timeline(
            json!([
                limited(site, 7911, 0, "5"),
                start(site, 7912, 1),
                limited(site, 7912, 2, "8"),
                limited(site, 7912, 3, "1"),
                start(site, 7911, 4999),
                start(site, 7912, 4999),
                start(site, 7911, 5000),
                start(site, 7912, 8001),
                start(site, 7912, 8002)
            ]),
            &[false, true, false, false, false, false, true, false, true],
        );
    }
}

#[test]
fn non_rate_errors_do_not_impose_a_node_cooldown_or_cancel_an_existing_one() {
    for code in ["http_401", "http_403", "http_404", "requires_login", "http_500"] {
        timeline(
            json!([
                start("P", 7911, 0),
                response("P", 7911, 1, code),
                start("P", 7911, 1599),
                start("P", 7911, 1600),
                limited("P", 7911, 1700, "4"),
                response("P", 7911, 1701, code),
                start("P", 7911, 5699),
                start("P", 7911, 5700)
            ]),
            &[true, false, false, true, false, false, false, true],
        );
    }
}

#[test]
fn first_party_deadlines_are_inclusive_and_denials_do_not_move_them() {
    let mut events = vec![];
    let mut grants = vec![];
    for (site, ms) in [
        ("TWITTER", 3000),
        ("DEVIANTART", 3000),
        ("WEIBO", 2000),
        ("TUMBLR", 2000),
        ("BILIBILI", 3000),
        ("BLUESKY", 1500),
        ("SKEB", 1500),
        ("MISSKEY", 1500),
        ("PAWOO", 1500),
        ("ARTSTATION", 1500),
        ("NEWGROUNDS", 1500),
        ("LOFTER", 1500),
    ] {
        for delta in [0, ms - 1, ms, ms + 1, 2 * ms] {
            events.push(start(site, 8010, 100 + delta));
        }
        grants.extend([true, false, true, false, true]);
    }
    timeline(Value::Array(events), &grants);
}

#[test]
fn shared_proxy_keeps_independent_gallery_start_windows() {
    let mut events = vec![];
    for (site, ms) in [
        ("G", 400),
        ("R34", 1000),
        ("Y", 800),
        ("D", 800),
        ("S", 800),
        ("P", 1600),
    ] {
        events.extend([
            start(site, 8010, 100),
            start(site, 8010, 99 + ms),
            start(site, 8010, 100 + ms),
        ]);
    }
    timeline(Value::Array(events), &[true, false, true].repeat(6));
}

// tests/integration/platform/phase6-supplemental-scheduling.test.mjs
#[test]
fn a_limited_supplement_never_delays_the_other_site_on_the_same_physical_port() {
    for (limited_site, peer) in [("G", "R34"), ("R34", "G")] {
        timeline(
            json!([
                start(limited_site, 7897, 10000),
                limited(limited_site, 7897, 10000, "2"),
                start(peer, 7897, 10000),
                start("Y", 8377, 10000),
                start(peer, 7897, 11000),
                start(limited_site, 7897, 11999),
                start(limited_site, 7897, 12000)
            ]),
            &[true, false, true, true, true, false, true],
        );
    }
}

#[test]
fn r34_ports_start_together_and_only_the_limited_proxy_waits() {
    timeline(
        json!([
            start("R34", 8010, 0),
            start("R34", 8011, 0),
            limited("R34", 8010, 50, "12"),
            start("R34", 8010, 1000),
            start("R34", 8011, 1000),
            start("R34", 8010, 12049),
            start("R34", 8010, 12050)
        ]),
        &[true, true, false, false, true, false, true],
    );
}

#[test]
fn first_party_cooldown_does_not_pause_a_second_proxy_or_a_peer_site() {
    timeline(
        json!([
            limited("TWITTER", 8010, 10, "9"),
            start("TWITTER", 8011, 11),
            start("WEIBO", 8010, 11),
            start("TWITTER", 8010, 9009),
            start("TWITTER", 8010, 9010)
        ]),
        &[false, true, true, false, true],
    );
}

#[test]
fn pixiv_image_cooldown_keeps_api_and_other_ports_available() {
    let image = |mut v: Value| {
        v["image"] = json!(true);
        v
    };
    timeline(
        json!([
            image(start("P", 8010, 0)),
            start("P", 8010, 0),
            image(limited("P", 8010, 20, "4")),
            image(start("P", 8010, 1000)),
            image(start("P", 8011, 1000)),
            start("P", 8010, 1600),
            image(start("P", 8010, 4020)),
            image(start("P", 8010, 5019)),
            image(start("P", 8010, 5020))
        ]),
        &[true, true, false, false, true, true, true, false, true],
    );
}

#[test]
fn a_short_retry_after_cannot_cut_short_the_start_interval() {
    timeline(
        json!([
            start("P", 1, 100),
            limited("P", 1, 101, "1"),
            start("P", 1, 1101),
            start("P", 1, 1700)
        ]),
        &[true, false, false, true],
    );
}

#[test]
fn late_success_and_shorter_429_cannot_reopen_a_cooling_route() {
    timeline(
        json!([
            limited("Y", 1, 10, "90"),
            response("Y", 1, 20, "ok"),
            limited("Y", 1, 30, "5"),
            start("Y", 1, 90009),
            start("Y", 1, 90010)
        ]),
        &[false, false, false, false, true],
    );
}

#[test]
fn longer_retry_after_extends_an_existing_deadline() {
    timeline(
        json!([
            limited("D", 2, 1, "5"),
            limited("D", 2, 100, "10"),
            start("D", 2, 5001),
            start("D", 2, 10099),
            start("D", 2, 10100)
        ]),
        &[false, false, false, false, true],
    );
}

#[test]
fn zero_past_and_malformed_deadlines_fall_back_to_one_minute() {
    for raw in [
        "0",
        "-4",
        "1.5",
        "Thu, 01 Jan 1970 00:00:01 GMT",
        "Fri, 29 Feb 2030 00:00:00 GMT",
    ] {
        timeline(
            json!([
                limited("G", 1, 2000, raw),
                start("G", 1, 61999),
                start("G", 1, 62000)
            ]),
            &[false, false, true],
        );
    }
}

#[test]
fn leap_day_http_date_is_utc_and_releases_exactly_on_time() {
    let end = 1709164800000_i64;
    timeline(
        json!([
            limited("D", 1, end - 120000, "Thu, 29 Feb 2024 00:00:00 GMT"),
            start("D", 1, end - 1),
            start("D", 1, end)
        ]),
        &[false, false, true],
    );
}

#[test]
fn success_interrupts_a_sequence_of_gateway_failures() {
    timeline(
        json!([
            response("S", 4, 10, "http_503"),
            response("S", 4, 20, "ok"),
            response("S", 4, 30, "http_504"),
            start("S", 4, 31),
            response("S", 4, 40, "connection"),
            start("S", 4, 15039),
            start("S", 4, 15040)
        ]),
        &[false, false, false, true, false, false, true],
    );
}

#[test]
fn direct_connections_skip_proxy_fault_penalty_but_respect_429() {
    timeline(
        json!([
            response("BILIBILI", 0, 0, "http_502"),
            response("BILIBILI", 0, 1, "http_503"),
            start("BILIBILI", 0, 2),
            limited("BILIBILI", 0, 10, "8"),
            start("BILIBILI", 0, 3002),
            start("BILIBILI", 0, 8010)
        ]),
        &[false, false, true, false, false, true],
    );
}

#[test]
fn missing_retry_after_blocks_only_the_originating_route() {
    timeline(
        json!([
            response("Y", 1, 10, "http_429"),
            start("Y", 2, 11),
            start("D", 1, 11),
            start("Y", 1, 60009),
            start("Y", 1, 60010)
        ]),
        &[false, true, true, false, true],
    );
}

// F303:140. Observable route eligibility, independent of the external controller.
#[test]
fn consecutive_transport_faults_isolate_only_the_affected_proxy() {
    for (a,b) in [("timeout","connection"), ("http_503","timeout"), ("connection","http_504")] {
        timeline(json!([
            response("WEIBO",8800,0,a), response("WEIBO",8800,1,b),
            start("WEIBO",8801,2), start("D",8800,2), start("WEIBO",0,2),
            start("WEIBO",8800,15000), start("WEIBO",8800,15001),
            start("WEIBO",8800,17000), start("WEIBO",8800,17001)
        ]), &[false,false,true,true,true,false,true,false,true]);
    }
}

#[test]
fn a_success_or_origin_refusal_interrupts_the_proxy_fault_streak() {
    for code in ["ok","http_401","http_403","http_404"] {
        timeline(json!([
            response("WEIBO",8800,0,"timeout"), response("WEIBO",8800,1,code),
            response("WEIBO",8800,2,"connection"), start("WEIBO",8800,3),
            response("WEIBO",0,4,"timeout"), response("WEIBO",0,5,"connection"),
            start("WEIBO",0,6)
        ]), &[false,false,false,true,false,false,true]);
    }
}

// F256:273,305,371 and F480:36. A late proxy error cannot shorten a rate limit.
#[test]
fn overlapping_gateway_and_rate_limits_keep_the_later_deadline_on_each_port() {
    for port in [7911,7912] {
        for (seconds, end) in [("9",15010), ("30",30000)] {
            timeline(json!([
                limited("P",port,0,seconds),response("P",port,10,"http_502"),
                start("P",7913,11), start("Y",port,11),
                start("P",port,end-1), start("P",port,end)
            ]), &[false,false,true,true,false,true]);
        }
    }
}
