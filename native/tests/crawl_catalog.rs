mod loopback;

use rusqlite::Connection;
use serde_json::{Value, json};
use std::{
    fs,
    io::{BufRead, BufReader, Read, Write},
    net::TcpStream,
    path::Path,
    process::{Command, Output},
    thread,
    time::Duration,
};
use tempfile::TempDir;
use url::Url;

struct Lab {
    dir: TempDir,
    route: String,
    server: thread::JoinHandle<Vec<String>>,
}

const ALL: &[&str] = &["1", "2", "3", "4", "5", "6", "7"];

fn lab(reply: fn(&Url) -> (&'static str, Value)) -> Lab {
    let dir = tempfile::tempdir().unwrap();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    let mut sql = fs::read_dir(migrations)
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.extension().is_some_and(|ext| ext == "sql"))
        .collect::<Vec<_>>();
    sql.sort();
    for file in sql {
        db.execute_batch(&fs::read_to_string(file).unwrap())
            .unwrap();
    }
    db.execute_batch(
        "PRAGMA user_version=65;
        INSERT INTO artist(id,status) VALUES(1,'confirmed'),(2,'confirmed');
        INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (1,1,'TWITTER','iris'),(2,1,'DEVIANTART','rain'),(3,1,'NEWGROUNDS','Sketch'),
        (4,1,'WEIBO','31'),(5,1,'LOFTER','leaf'),(6,1,'TUMBLR','mist'),(7,1,'SKEB','sky'),
        (8,1,'TWITTER','home'),(9,1,'NEWGROUNDS','a.site'),(10,1,'WEIBO','not_numeric'),
        (11,1,'SKEB','../x'),(12,2,'TUMBLR','outside'),(13,1,'TUMBLR','another');",
    )
    .unwrap();

    let listener = loopback::listen().unwrap();
    let route = format!("local:{}", listener.local_addr().unwrap().port());
    let server = thread::spawn(move || {
        let mut calls = vec![];
        for socket in listener.incoming() {
            let mut socket = socket.unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut reader = BufReader::new(&socket);
            let mut line = String::new();
            if reader.read_line(&mut line).unwrap() == 0 {
                break;
            }
            let mut size = 0;
            let mut form = false;
            let mut xhr = false;
            for header in reader.by_ref().lines() {
                let h = header.unwrap().to_ascii_lowercase();
                if h.is_empty() {
                    break;
                }
                assert!(!h.starts_with("cookie:") && !h.starts_with("authorization:"));
                if let Some(len) = h.strip_prefix("content-length: ") {
                    size = len.parse().unwrap()
                }
                form |= h == "content-type: application/x-www-form-urlencoded";
                xhr |= h == "x-requested-with: xmlhttprequest";
            }
            let mut url = Url::parse(&format!(
                "http://127.0.0.1{}",
                line.split_whitespace().nth(1).unwrap()
            ))
            .unwrap();
            if url.path() == "/v2.0/blogHomePage.api" {
                assert!(line.starts_with("POST ") && form && size > 0);
                let mut body = vec![0; size];
                reader.read_exact(&mut body).unwrap();
                url.query_pairs_mut()
                    .extend_pairs(url::form_urlencoded::parse(&body));
            } else {
                assert!(line.starts_with("GET ") && size == 0);
            }
            if url.path() == "/art" {
                assert!(xhr)
            }
            let (status, data) = reply(&url);
            let body = data.to_string();
            calls.push(url[url::Position::BeforePath..].to_string());
            write!(socket,"HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
        }
        calls
    });
    Lab { dir, route, server }
}

impl Lab {
    fn db(&self) -> Connection {
        Connection::open(self.dir.path().join("sample.db")).unwrap()
    }
    fn invoke(&self, batch: &str, budget: &str, accounts: &[&str]) -> Output {
        Command::new(env!("CARGO_BIN_EXE_r275-lab"))
            .current_dir(self.dir.path())
            .args(["crawl", "rescan", batch, &self.route, budget])
            .args(accounts)
            .output()
            .unwrap()
    }
    fn run(&self, batch: &str, budget: &str, accounts: &[&str]) -> Value {
        let output = self.invoke(batch, budget, accounts);
        assert!(
            output.status.success(),
            "{}",
            String::from_utf8_lossy(&output.stderr)
        );
        serde_json::from_slice(&output.stdout).unwrap()
    }
    fn stop(self) -> Vec<String> {
        drop(TcpStream::connect(("127.0.0.1", self.route[6..].parse::<u16>().unwrap())).unwrap());
        self.server.join().unwrap()
    }
}

fn param(url: &Url, key: &str) -> String {
    url.query_pairs()
        .find(|(k, _)| k == key)
        .unwrap()
        .1
        .into_owned()
}

fn catalog(url: &Url) -> (&'static str, Value) {
    let data = match url.path() {
        "/2/users/by/username/iris" => json!({"data":{"username":"Iris","id":"42"}}),
        "/2/users/42/tweets" => {
            assert_eq!(param(url, "expansions"), "attachments.media_keys");
            if url.query_pairs().any(|(k, _)| k == "pagination_token") {
                assert_eq!(param(url, "pagination_token"), "a+b&=2");
                json!({"meta":{"result_count":0}})
            } else {
                json!({"data":[{"id":"9007199254740993","author_id":"42","attachments":{"media_keys":["a","b","c"]},
                    "entities":{"hashtags":[{"tag":"blue"}]}},
                    {"id":"7","author_id":"42","referenced_tweets":[{"type":"retweeted"}],"attachments":{"media_keys":["a"]}}],
                    "includes":{"media":[{"media_key":"b","type":"video"},{"media_key":"a","type":"photo"},{"media_key":"c","type":"photo"}]},
                    "meta":{"result_count":2,"next_token":"a+b&=2"}})
            }
        }
        "/api/v1/oauth2/gallery/all" => {
            assert_eq!(param(url, "username"), "rain");
            match param(url, "offset").as_str() {
                "0" => {
                    json!({"results":[{"author":{"username":"Rain"},"url":"https://www.deviantart.com/rain/art/Cloud-73",
                    "content":{"src":"https://cdn.invalid/cloud.jpg"}},{"author":{"username":"rain"},"videos":[{}]}],
                    "has_more":true,"next_offset":2})
                }
                "2" => json!({"results":[],"has_more":false}),
                _ => panic!(),
            }
        }
        "/art" => {
            assert_eq!(param(url, "isAjaxRequest"), "1");
            match param(url, "page").as_str() {
                "1" => {
                    json!({"items":{"2026":["<a data-href='/art/view/other/decoy' href=\"/art/view/sketch/sky-1\"><img src=\"thumb.png\"></a>"]},"load_more":"<button>more</button>"})
                }
                "2" => json!({"items":{},"load_more":false}),
                _ => panic!(),
            }
        }
        "/ajax/statuses/mymblog" => {
            assert_eq!(param(url, "uid"), "31");
            if url.query_pairs().any(|(k, _)| k == "since_id") {
                assert_eq!(param(url, "since_id"), "53");
                json!({"ok":1,"data":{"list":[]}})
            } else {
                json!({"ok":1,"data":{"list":[{"id":55,"mblogid":"AbC","user":{"idstr":"31"},
                    "mix_media_info":{"items":[{"type":"pic"},{"type":"video"}]}},
                    {"id":54,"user":{"id":31},"retweeted_status":{},"pic_ids":["p"]}]}})
            }
        }
        "/v2.0/blogHomePage.api" => {
            assert_eq!(param(url, "method"), "getPostLists");
            assert_eq!(param(url, "blogdomain"), "leaf.lofter.com");
            match param(url, "offset").as_str() {
                "0" => {
                    json!({"meta":{"status":200},"response":{"posts":[{"post":{"blogInfo":{"blogName":"Leaf","blogId":10},
                    "type":2,"id":255,"photoLinks":r#"[{"orign":"https://cdn.invalid/1.jpg"},{"orign":"https://cdn.invalid/2.png"}]"#}},
                    {"type":4,"id":254,"blogInfo":{"blogName":"leaf","blogId":10}}],"offset":2}})
                }
                "2" => json!({"meta":{"status":200},"response":{"posts":[],"offset":-1}}),
                _ => panic!(),
            }
        }
        "/v2/blog/mist.tumblr.com/posts" => match param(url, "offset").as_str() {
            "0" => {
                json!({"meta":{"status":200},"response":{"blog":{"name":"mist"},"total_posts":3,"posts":[
                {"blog_name":"mist","id":45,"photos":[{"original_size":{"url":"https://cdn.invalid/s.jpg"}}],"tags":["cloud"]},
                {"blog_name":"mist","id":46,"reblogged_from_id":"40","photos":[{}]}]}})
            }
            "2" => {
                json!({"meta":{"status":200},"response":{"blog":{"name":"mist"},"total_posts":3,"posts":[
                {"blog_name":"mist","id":47,"content":[{"type":"text"},{"type":"video"},
                    {"type":"image","media":[{"url":"https://cdn.invalid/thumbs/a.jpg"}]}]}]}})
            }
            _ => panic!(),
        },
        "/api/users/sky/works" => {
            assert_eq!(param(url, "role"), "creator");
            assert_eq!(param(url, "offset"), "0");
            json!([{"path":"/@Sky/works/8","private":false},{"path":"/@Sky/works/9","private":true}])
        }
        "/api/users/sky/works/8" => json!({"creator":{"screen_name":"sky"},"path":"/@sky/works/8",
            "previews":[{"information":{"is_movie":false,"extension":"png"}},{"information":{"is_movie":true,"extension":"mp4"}}],
            "tag_list":["star"]}),
        _ => panic!("unexpected request {url}"),
    };
    ("200 OK", data)
}

#[test]
fn seven_catalogs_resume_each_http_step_and_store_unpublished_work_keys() {
    let app = lab(catalog);
    let first = app.run("seven", "7", ALL);
    let tasks = first["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), 7);
    for t in tasks {
        assert_eq!(t["requests"], 1, "{t}");
        assert_eq!(t["status"], "queued", "{t}");
    }
    let done = app.run("seven", "20", ALL);
    let finished = done["tasks"].as_array().unwrap();
    let mut sites: Vec<_> = finished.iter()
        .map(|t| t["site"].as_str().unwrap()).collect();
    sites.sort_unstable();
    assert_eq!(sites, ["DEVIANTART", "LOFTER", "NEWGROUNDS", "SKEB", "TUMBLR", "TWITTER", "WEIBO"]);
    for t in finished {
        let id = t["task"].as_i64().unwrap();
        assert!(tasks.iter().any(|old| old["site"] == t["site"] && old["task"] == id));
        assert_eq!(t["artist"], 1);
        assert_eq!(t["status"], "done", "{t}");
        assert_eq!(t["round"], "settling");
        assert_eq!(t["requests"], if t["site"] == "TWITTER" { 3 } else { 2 });
    }
    assert_eq!(app.run("seven", "1", ALL), done);
    let db = app.db();
    let expected = [
        (
            "TWITTER",
            "9007199254740993",
            "x.com/i/status/9007199254740993",
            Some(2),
            "blue",
            3000,
        ),
        (
            "DEVIANTART",
            "73",
            "www.deviantart.com/deviation/73",
            Some(1),
            "",
            3000,
        ),
        (
            "NEWGROUNDS",
            "sketch~sky-1",
            "www.newgrounds.com/art/view/sketch/sky-1",
            None,
            "",
            1500,
        ),
        ("WEIBO", "AbC", "weibo.com/status/AbC", Some(1), "", 2000),
        (
            "LOFTER",
            "leaf~a_ff",
            "leaf.lofter.com/post/a_ff",
            Some(2),
            "",
            1500,
        ),
        (
            "TUMBLR",
            "mist~45",
            "mist.tumblr.com/post/45",
            Some(1),
            "cloud",
            2000,
        ),
        (
            "SKEB",
            "sky~8",
            "skeb.jp/@sky/works/8",
            Some(1),
            "star",
            1500,
        ),
    ];
    assert_eq!(
        db.query_row("SELECT count(*) FROM work", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        7
    );
    for (site, pid, url, count, tag, ms) in expected {
        let actual:(String,String,Option<i64>,String)=db.query_row(
            "SELECT source_pid,origin_url,image_count,coalesce(json_extract(tags_json,'$[0]'),'')
             FROM work_source s JOIN crawl_work c USING(work_id,source) JOIN work_meta m USING(work_id)
             WHERE source=?1 AND meta_source=?1 AND artist_id=1 AND release_state='candidate'",
             [site],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?))).unwrap();
        assert_eq!(
            actual,
            (
                pid.to_owned(),
                format!("https://{url}"),
                count,
                tag.to_owned()
            ),
            "{site}"
        );
        let gap=db.query_row("SELECT min(gap) FROM (
            SELECT json_extract(detail_json,'$.start')-lag(json_extract(detail_json,'$.start')) OVER (ORDER BY id) gap
            FROM crawl_task_event WHERE kind='native_http' AND json_extract(detail_json,'$.lane')=?1)",
            [format!("{site}/1/api")],|r|r.get::<_,i64>(0)).unwrap();
        assert!(gap >= ms, "{site} gap {gap}");
    }
    drop(db);
    assert_eq!(app.stop().len(), 15);
}

#[test]
fn invalid_or_unmanaged_accounts_roll_back_the_whole_batch_before_http() {
    let app = lab(catalog);
    for bad in ["8", "9", "10", "11", "12"] {
        let output = app.invoke("denied", "2", &["1", bad]);
        assert!(!output.status.success());
    }
    assert_eq!(
        app.db()
            .query_row("SELECT count(*) FROM crawl_round", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        0
    );
    assert!(app.stop().is_empty());
}

#[test]
fn wrong_owners_offsite_links_error_envelopes_and_stalled_offsets_reject_entire_pages() {
    let app = lab(|url| {
        let bad = match url.path() {
            "/2/users/by/username/iris" => json!({"data":{"id":"22","username":"elsewhere"}}),
            "/api/v1/oauth2/gallery/all" => json!({"results":[
                {"author":{"username":"rain"},"url":"https://www.deviantart.com/rain/art/Valid-1","content":{"src":"https://cdn.invalid/1.png"}},
                {"author":{"username":"rain"},"url":"https://www.deviantart.com.invalid/rain/art/Other-2","content":{"src":"https://cdn.invalid/2.png"}}],"has_more":false}),
            "/art" => {
                json!({"items":{"2026":["<a href='/art/view/sketch/one'>","<a href='/art/view/other/two'>"]}})
            }
            "/ajax/statuses/mymblog" => json!({"ok":-100,"data":{"list":[]}}),
            "/v2.0/blogHomePage.api" => json!({"meta":{"status":200},"response":{"posts":[
                {"blogInfo":{"blogName":"leaf","blogId":10},"type":1,"id":3,"content":"<img src='https://cdn.invalid/1.jpg'>"}],"offset":0}}),
            "/v2/blog/mist.tumblr.com/posts" => {
                json!({"meta":{"status":200},"response":{"blog":{"name":"mist"},
                "total_posts":1,"posts":[{"blog_name":"other","id":6,"content":[{"type":"image","media":[{"url":"https://cdn.invalid/p.png"}]}]}]}})
            }
            "/api/users/sky/works" => {
                json!([{"path":"/@sky/works/2"},{"path":"/@elsewhere/works/3"}])
            }
            _ => panic!("untrusted follow-up"),
        };
        ("200 OK", bad)
    });
    let report = app.run("reject", "7", ALL);
    assert_eq!(report["tasks"].as_array().unwrap().len(), 7);
    for t in report["tasks"].as_array().unwrap() {
        assert_eq!(t["status"], "failed_retryable", "{t}");
        assert_eq!(t["last"]["result"], "invalid_catalog");
        assert_eq!(t["requests"], 1);
    }
    assert_eq!(
        app.db()
            .query_row("SELECT count(*) FROM work", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        0
    );
    assert_eq!(app.stop().len(), 7);
}

#[test]
fn tumblr_429_blocks_same_lane_across_processes_but_weibo_completes() {
    let app = lab(|url| match url.path() {
        "/v2/blog/mist.tumblr.com/posts" => {
            ("429 Too Many Requests\r\nRetry-After: 120", json!({}))
        }
        "/ajax/statuses/mymblog" => ("200 OK", json!({"ok":1,"data":{"list":[]}})),
        _ => panic!("cooldown bypass"),
    });
    let first = app.run("limited", "8", &["6", "13", "4"]);
    let last = &first["tasks"][0]["last"];
    assert_eq!(last["result"], "http_429");
    assert_eq!(
        last["clock"]["cool"].as_i64().unwrap() - last["end"].as_i64().unwrap(),
        120000
    );
    assert_eq!(first["tasks"][1]["requests"], 0);
    assert_eq!(first["tasks"][2]["status"], "done");
    assert_eq!(app.run("limited", "8", &["6", "13", "4"]), first);
    assert_eq!(app.run("new", "1", &["13"])["tasks"][0]["requests"], 0);
    assert_eq!(app.stop().len(), 2);
}

#[test]
fn skeb_resolution_is_budgeted_and_a_bad_detail_cannot_replace_prior_work() {
    let app = lab(|url| match url.path() {
        "/api/users/sky/works" => (
            "200 OK",
            json!([{"path":"/@sky/works/8"},{"path":"/@sky/works/9"}]),
        ),
        "/api/users/sky/works/9" => (
            "200 OK",
            json!({"path":"/@sky/works/8","creator":{"screen_name":"sky"},
            "previews":[{"information":{"is_movie":false,"extension":"png"}}]}),
        ),
        _ => catalog(url),
    });
    let db = app.db();
    db.execute_batch(
        "INSERT INTO work(id,created_at) VALUES(91,0);
        INSERT INTO work_source(work_id,source,source_pid) VALUES(91,'SKEB','sky~8');",
    )
    .unwrap();
    let first = app.run("detail", "2", &["7"]);
    assert_eq!(first["tasks"][0]["status"], "queued");
    let next = app.run("detail", "1", &["7"]);
    assert_eq!(next["tasks"][0]["last"]["result"], "invalid_catalog");
    let rows: (i64, i64, String) = db
        .query_row(
            "SELECT count(*),work_id,release_state FROM crawl_work",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .unwrap();
    assert_eq!(rows, (1, 91, "checked".into()));
    drop(db);
    assert_eq!(app.stop().len(), 3);
}

#[test]
fn seven_site_clocks_share_neither_neighbor_ports_nor_other_sites() {
    let mut cases = vec![];
    let mut expected = vec![];
    for (ms, sites) in [
        (3000, "TWITTER DEVIANTART"),
        (2000, "WEIBO TUMBLR"),
        (1500, "NEWGROUNDS LOFTER SKEB"),
    ] {
        for site in sites.split_whitespace() {
            for (port, at, granted) in [
                (8800, 0, true),
                (8800, ms - 1, false),
                (8801, ms - 1, true),
                (8800, ms, true),
            ] {
                cases.push(json!({"site":site,"at":at,"port":port}));
                expected.push(granted);
            }
        }
    }
    let dir = tempfile::tempdir().unwrap();
    let output = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir.path())
        .args(["crawl", "timeline", &json!(cases).to_string()])
        .output()
        .unwrap();
    assert!(output.status.success());
    let report: Vec<Value> = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(report.len(), expected.len());
    for ((actual, granted), input) in report.iter().zip(expected).zip(cases) {
        assert_eq!(actual["granted"], granted, "{input}");
    }
}
