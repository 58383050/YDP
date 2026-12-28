use super::super::transport;
use super::*;
use serde_json::json;

// tests/unit/platform/821-start-rate.test.mjs and docs/site-rate-limits.md.
// Split at lane boundaries to stay inside the Windows command line limit.
#[test]
fn five_minute_pixiv_window_without_releasing_any_response() {
    let dir = tempfile::tempdir().unwrap();
    for port in 7911..=7918 {
        for (image, step, count) in [(false, 1600, 188), (true, 1000, 300)] {
            let events = (0..300000)
                .step_by(step)
                .map(|at| json!({"site":"P","at":at,"port":port,"image":image}))
                .collect::<Vec<_>>();
            let output = json(
                dir.path(),
                &["crawl", "timeline", &json!(events).to_string()],
            );
            let rows = output.as_array().unwrap();
            assert_eq!(rows.len(), count, "821 {port} {image}");
            for (i, row) in rows.iter().enumerate() {
                assert_eq!(row["granted"], true, "821 {port} {image} {i}");
                assert_eq!(
                    row["clock"]["next"],
                    (i + 1) * step,
                    "821 {port} {image} {i}"
                );
            }
        }
    }
}

#[test]
fn shared_proxy_starts_g_and_rule34_while_prior_responses_are_pending() {
    let dir = tempfile::tempdir().unwrap();
    let attempts = [
        ("G", 0, true),
        ("R34", 0, true),
        ("G", 399, false),
        ("G", 400, true),
        ("G", 800, true),
        ("R34", 999, false),
        ("R34", 1000, true),
        ("G", 1200, true),
    ];
    let events = attempts.map(|(site, at, _)| json!({"site":site,"at":at,"port":8010}));
    let output = json(
        dir.path(),
        &["crawl", "timeline", &json!(events).to_string()],
    );
    assert_eq!(output.as_array().unwrap().len(), attempts.len());
    for (i, (site, at, grant)) in attempts.into_iter().enumerate() {
        assert_eq!(output[i]["granted"], grant, "212/821 {site} {at}");
    }
}

// Logical port numbers are timeline inputs only. Never connect to a configured proxy.
fn clocks(ea: &str, affected: u16, delay: i64) {
    let dir = tempfile::tempdir().unwrap();
    let mut events = vec![];
    let mut expected = vec![];
    for port in 7911..=7918 {
        for (image, step, kind) in [(false, 1600, "api"), (true, 1000, "image")] {
            for n in 0..5 {
                let at = 1 + n * step;
                for time in [at - 1, at] {
                    if time == 0 {
                        continue;
                    }
                    events.push(json!({"site":"P","port":port,"image":image,"at":time}));
                    expected.push((format!("P/{port}/{kind}"), time == at, 0));
                }
            }
        }
    }
    let until = 10000 + delay * 1000;
    for event in [
        json!({"result":"http_429","after":delay.to_string(),"at":10000}),
        json!({"result":"ok","at":10001}),
        json!({"result":"http_429","after":"1","at":10002}),
    ] {
        let mut e = event;
        e["site"] = json!("P");
        e["port"] = json!(affected);
        events.push(e);
        expected.push((format!("P/{affected}/api"), false, until));
    }
    for port in 7911..=7918 {
        for (image, kind) in [(false, "api"), (true, "image")] {
            events.push(json!({"site":"P","port":port,"image":image,"at":until-1}));
            let held = port == affected && !image;
            expected.push((
                format!("P/{port}/{kind}"),
                !held,
                if held { until } else { 0 },
            ));
        }
    }
    events.push(json!({"site":"P","port":affected,"at":until}));
    expected.push((format!("P/{affected}/api"), true, until));
    let out = json(
        dir.path(),
        &["crawl", "timeline", &json!(events).to_string()],
    );
    assert_eq!(out.as_array().unwrap().len(), expected.len(), "{ea}");
    for (i, (lane, grant, cool)) in expected.iter().enumerate() {
        let row = &out[i];
        assert_eq!(row["lane"], lane.as_str(), "{ea} {i}");
        assert_eq!(row["granted"], *grant, "{ea} {i}");
        assert_eq!(row["clock"]["cool"], *cool, "{ea} {i}");
    }
}

fn inspect(ea: &str, code: u16, size: &str, forbidden: &str) {
    let dir = library();
    let root = dir.path();
    let paths = transport::observe(
        move |_, _| (code, vec![]),
        |port| {
            let route = format!("local:{port}");
            let batch = json(root, &["crawl", "rescan", "history", &route, "1", "5"]);
            let row = &batch["tasks"][0];
            let last = &row["last"];
            assert_eq!(last["lane"], "P/1/api", "{ea}");
            assert_eq!(last["result"], format!("http_{code}"), "{ea}");
            assert_eq!(row["requests"], 1, "{ea}");
            assert_eq!(row["failures"], 1, "{ea}");
            assert_eq!(row["updated"], last["end"], "{ea}");
            let end = last["end"].as_i64().unwrap();
            assert!(end >= last["start"].as_i64().unwrap(), "{ea}");
            let cool = match code {
                429 => end + 60000,
                502 => end + 15000,
                _ => 0,
            };
            assert_eq!(last["clock"]["cool"], cool, "{ea}");
            let requests = || json(root, &["review", "diagnostics"])["requests"].take();
            let log = requests();
            assert_eq!(
                log,
                json!([{"kind":"native_http","ts":end,
            "taskId":row["task"],"http":code}]),
                "{ea}"
            );
            let summary = "visible=P   failed_retryable   1 项   失败 1 次";
            let screen = gui(
                root,
                &[
                    "next",
                    "crawl",
                    size,
                    summary,
                    "idle",
                    "idle",
                    forbidden,
                    "absent=已恢复 · 最近出现429",
                    "absent=切换已完成",
                    "back",
                    "crawl",
                    summary,
                    "url=",
                ],
            );
            assert!(screen.contains("panel=Some(Crawl)"), "{ea} {screen}");
            assert!(
                screen.contains("page=2/4 count=40 first=41 "),
                "{ea} {screen}"
            );
            assert_eq!(monitor(root), batch, "{ea}");
            assert_eq!(requests(), log, "{ea}");
        },
    );
    assert_eq!(paths.len(), 1, "{ea} {paths:?}");
    assert!(paths[0].contains("/ajax/user/77/profile/all"), "{ea}");
}

// Local catalog fixtures share logical port 1. Two non-forwarding CONNECT
// listeners give the same site distinct real lanes without touching live proxies.
#[test]
fn independent_cooldown_after_real_proxy_failures() {
    let dir = library();
    let root = dir.path();
    let primary = loopback::listen().unwrap();
    let peer = loopback::listen().unwrap();
    let a = primary.local_addr().unwrap().port();
    let b = peer.local_addr().unwrap().port();
    inject(root, &format!("INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (6,1,'WEIBO','100001'),(7,2,'WEIBO','100002'),(8,1,'WEIBO','100003');
        INSERT INTO site_port(source,port,enabled) VALUES('WEIBO',{a},1),('WEIBO',{b},1);"));
    let route = format!("public:{a}");
    let other = format!("7@{b}");
    let reject = |listener: &TcpListener| {
        let (line, socket) = accept(listener);
        assert!(line.starts_with("CONNECT weibo.com:443 "), "EA-434-03 {line}");
        reply(socket, "502 Bad Gateway", "");
    };
    let warm = thread::scope(|s| {
        let job = s.spawn(|| json(root, &["crawl","rescan","warm",&route,"1","8"]));
        reject(&primary);
        job.join().unwrap()
    });
    assert_eq!(warm["tasks"][0]["last"]["clock"]["faults"], 1, "EA-434-03");
    let run = || json(root, &["crawl","rescan","history",&route,"2","6",&other]);
    let batch = thread::scope(|s| {
        let job = s.spawn(run);
        s.spawn(|| reject(&peer));
        reject(&primary);
        job.join().unwrap()
    });
    let rows = batch["tasks"].as_array().unwrap();
    assert_eq!(rows.len(), 2, "EA-434-03");
    for (row, port, faults) in [(&rows[0], a, 0), (&rows[1], b, 1)] {
        let last = &row["last"];
        assert_eq!(row["status"], "failed_retryable", "EA-434-03");
        assert_eq!(row["requests"], 1, "EA-434-03");
        assert_eq!(last["lane"], format!("WEIBO/{port}/api"), "EA-434-03");
        assert_eq!(last["result"], "connection", "EA-434-03");
        assert_eq!(last["clock"]["faults"], faults, "EA-434-03");
        let until = if port == a { last["end"].as_i64().unwrap() + 15000 } else { 0 };
        assert_eq!(last["clock"]["cool"], until, "EA-434-03");
    }
    let retry = thread::scope(|s| {
        let job = s.spawn(run);
        reject(&peer);
        job.join().unwrap()
    });
    assert_eq!(retry["tasks"][0], rows[0], "EA-434-03");
    let retried = &retry["tasks"][1];
    assert_eq!(retried["requests"], 2, "EA-434-03");
    let last = &retried["last"];
    assert_eq!(last["clock"]["cool"], last["end"].as_i64().unwrap() + 15000, "EA-434-03");
    assert_eq!(monitor(root), retry, "EA-434-03");
    for listener in [&primary, &peer] {
        assert_eq!(listener.accept().unwrap_err().kind(), std::io::ErrorKind::WouldBlock);
    }
}

macro_rules! ports {
    ($($name:ident, $ea:literal, $port:literal, $code:literal, $view:literal, $negative:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            clocks($ea, $port, $port - 7900);
            inspect($ea, $code, $view, $negative);
        }
    )+};
}

ports! {
    eight_lanes, "EA-92", 7918, 429, "viewport=1200x900", "absent=仅前三个端口";
    candidate_range, "EA-213", 7911, 502, "viewport=1500x960", "absent=全部在线";
    compare_ports, "EA-214", 7914, 503, "viewport=850x900", "absent=全部空闲";
    actual_cooldown, "EA-215", 7912, 429, "viewport=1200x900", "absent=全部可用";
    fixed_identity, "EA-216", 7917, 502, "viewport=1500x960", "absent=自动换口";
    passive_details, "EA-217", 7916, 429, "viewport=1200x900", "absent=主动探测";
    passive_updates, "EA-218", 7913, 503, "viewport=1200x900", "absent=重新探测";
    last_observation, "EA-219", 7915, 504, "viewport=850x900", "absent=实时在线";
    single_failure, "EA-220", 7912, 503, "viewport=1500x960", "absent=近5分钟0次抓取请求";
    http_record, "EA-221", 7911, 504, "viewport=1200x900", "absent=无请求";
    throttle_stage, "EA-222", 7912, 429, "viewport=1200x900", "absent=已解除限流";
    no_heartbeat, "EA-224", 7914, 504, "viewport=850x900", "absent=心跳正常";
    retired_diagnosis, "EA-226", 7918, 429, "viewport=1500x960", "absent=抓取频率诊断";
    online_unproven, "EA-228", 7915, 429, "viewport=1200x900", "absent=节点在线";
    no_global_alarm, "EA-229", 7917, 429, "viewport=1200x900", "absent=异常端口数量";
    no_recovery, "EA-230", 7911, 429, "viewport=850x900", "absent=已恢复";
    not_idle, "EA-232", 7912, 502, "viewport=1200x900", "absent=近5分钟0次抓取请求";
    error_code, "EA-233", 7916, 503, "viewport=1500x960", "absent=无错误";
    no_switch_proof, "EA-234", 7912, 429, "viewport=850x900", "absent=节点切换成功";
    unverified_route, "EA-236", 7913, 429, "viewport=1200x900", "absent=新节点已验证";
    unconfirmed_destination, "EA-237", 7912, 429, "viewport=1500x960", "absent=已切至节点";
    network_section, "EA-241", 7914, 502, "viewport=1500x960", "absent=Pixiv访问正常";
    no_peer_claim, "EA-247", 7918, 503, "viewport=1200x900", "absent=其他来源全部正常";
    compact_error, "EA-246", 7915, 504, "viewport=850x900", "absent=展开本端口详情";
    no_bottom_button, "EA-255", 7913, 502, "viewport=1500x960", "absent=展开本端口详情";
    unchanged_route, "EA-261-06", 7911, 429, "viewport=1200x900", "absent=已切换节点";
    no_false_login, "EA-878", 7916, 503, "viewport=1200x900", "absent=登录已失效";
    list_missing_is_not_deletion, "EA-141", 7911, 404, "viewport=1200x900", "absent=账号已注销";
    more_than_two_routes, "EA-223", 7913, 429, "viewport=1500x960", "absent=最多只能使用两个端口";
    third_keeps_history, "EA-231", 7911, 503, "viewport=850x900", "absent=已停止监控";
    no_fictitious_peer, "EA-242", 7917, 502, "viewport=1500x960", "absent=其他来源全部在线";
    current_evidence, "EA-273-02", 7918, 504, "viewport=1200x900", "absent=已恢复";
    independent_cooldown, "EA-434-03", 7914, 429, "viewport=850x900", "absent=全部端口冷却";
}
