//! tests/unit/platform/821-start-rate.test.mjs (93, 212, 819, 821).
use super::*;
use serde_json::json;

use super::route_limits::timeline;

// 239, step11-15: route admission only. Physical exit switching is
// outside the timeline interface.
#[test]
fn staggered_faults_reopen_only_the_due_port_and_leave_a_peer_site_live() {
    for (site, peer) in [("WEIBO", "DEVIANTART"), ("DEVIANTART", "WEIBO")] {
        timeline(
            json!([
                {"site":site,"port":8800,"at":10,"result":"http_502"},
                {"site":site,"port":8800,"at":11},
                {"site":peer,"port":8800,"at":11},
                {"site":site,"port":8801,"at":12,"result":"timeout"},
                {"site":site,"port":8801,"at":13},
                {"site":site,"port":8801,"at":110,"result":"connection"},
                {"site":site,"port":8800,"at":15009},
                {"site":site,"port":8800,"at":15010},
                {"site":site,"port":8801,"at":15010},
                {"site":site,"port":8801,"at":15109},
                {"site":site,"port":8801,"at":15110}
            ]),
            &[
                false, false, true, false, true, false, false, true, false, false, true,
            ],
        );
    }
}

#[test]
fn gateway_recovery_cannot_shorten_a_longer_rate_limit_in_either_order() {
    for (first, second, due) in [
        ("http_502", "http_429", 40100),
        ("http_429", "http_502", 40000),
    ] {
        timeline(
            json!([
                {"site":"WEIBO","port":8800,"at":0,"result":first,"after":"40"},
                {"site":"WEIBO","port":8800,"at":100,"result":second,"after":"40"},
                {"site":"WEIBO","port":8800,"at":15100},
                {"site":"WEIBO","port":8801,"at":15100},
                {"site":"WEIBO","port":8800,"at":due-1},
                {"site":"WEIBO","port":8800,"at":due}
            ]),
            &[false, false, false, true, false, true],
        );
    }
}

// Keep each timeline within the Windows command line limit. Every port
// sees a full uninterrupted five-minute window, with no returned requests.
fn window(image: bool, step: u32, count: usize) {
    for port in 7911..=7918 {
        let mut events: Vec<_> = (0..300_000)
            .step_by(step as usize)
            .map(|at| json!({"site":"P","port":port,"at":at,"image":image}))
            .collect();
        let due = count as u32 * step;
        for at in [due - 1, due] {
            events.push(json!({"site":"P","port":port,"at":at,"image":image}));
        }
        let mut allowed = vec![true; count];
        allowed.extend([false, true]);
        timeline(Value::Array(events), &allowed);
    }
}

#[test]
fn pixiv_ajax_five_minutes() {
    window(false, 1600, 188);
}

#[test]
fn pixiv_batch_five_minutes() {
    window(true, 1000, 300);
}

#[test]
fn simultaneous_eight_port_waves_do_not_share_slots_or_require_completion() {
    let mut events = vec![];
    let mut expected = vec![];
    for at in [
        0, 999, 1000, 1599, 1600, 2000, 3000, 3200, 4000, 4800, 5000, 6400,
    ] {
        for port in 7911..=7918 {
            for image in [false, true] {
                events.push(json!({"site":"P","port":port,"at":at,"image":image}));
                expected.push(if image {
                    at % 1000 == 0 || at == 6400
                } else {
                    at % 1600 == 0
                });
            }
        }
    }
    timeline(Value::Array(events), &expected);
}

#[test]
fn image_and_catalog_compete_for_one_clock_except_on_pixiv() {
    for (site, ms) in [
        ("Y", 800),
        ("S", 800),
        ("D", 800),
        ("G", 400),
        ("R34", 1000),
        ("TWITTER", 3000),
        ("DEVIANTART", 3000),
        ("BILIBILI", 3000),
        ("WEIBO", 2000),
        ("TUMBLR", 2000),
        ("BLUESKY", 1500),
        ("SKEB", 1500),
        ("MISSKEY", 1500),
        ("PAWOO", 1500),
        ("ARTSTATION", 1500),
        ("NEWGROUNDS", 1500),
        ("LOFTER", 1500),
    ] {
        let mut events = vec![];
        for (at, port, image) in [
            (0, 7911, false),
            (1, 7912, true),
            (ms - 1, 7911, true),
            (ms, 7911, true),
            (ms, 7912, false),
            (ms + 1, 7912, false),
            (2 * ms - 1, 7911, false),
            (2 * ms, 7911, false),
        ] {
            events.push(json!({"site":site,"port":port,"at":at,"image":image}));
        }
        timeline(
            Value::Array(events),
            &[true, true, false, true, false, true, false, true],
        );
    }
}
