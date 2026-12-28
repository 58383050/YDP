//! Provenance and selected public behavior. Never infer runtime success from registration.
mod desktop_fixture;
mod loopback;
#[path = "contracts/transport.rs"]
mod transport;
#[path = "ledger/reader.rs"]
mod reader;
#[path = "ledger/surfaces.rs"]
mod surfaces;
#[path = "ledger/arrivals.rs"]
mod arrivals;
#[path = "ledger/dashboard.rs"]
mod dashboard;
#[path = "ledger/handoff_diff.rs"]
mod handoff_diff;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{collections::HashSet, fs, path::Path};

mod handoff;
const ROOT: &str = "_intake/extracted/R275_D018";
const ORIGINAL: &str = "02_现行规则原件_已修正";
const CURRENT: &str = "G_CURRENT_EFFECTIVE_CLEAN.json";
const POLICY: &str = "RULE_PRECEDENCE_G557.json";

fn read(path: impl AsRef<Path>) -> String {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap().join(path);
    fs::read_to_string(&path).unwrap_or_else(|e| panic!("{}: {e}", path.display()))
}

fn document(file: impl AsRef<Path>) -> Value {
    let input = read(Path::new(ROOT).join(file));
    serde_json::from_str(input.trim_start_matches('\u{feff}')).unwrap()
}

fn source(file: &str) -> Value {
    document(Path::new(ORIGINAL).join(file))
}

fn dashboard_index(target: &Value, ea: &str) {
    const JSON: &str = "03_按模块检索当前规则/M05_S04仪表盘与抓取.json";
    const CSV: &str = "03_按模块检索当前规则/M05_S04二级检索索引.csv";
    let records = document(JSON);
    let id = target["id"].as_str().unwrap();
    let mut matches = records.as_array().unwrap().iter().filter(|item| item["id"] == id);
    assert_eq!(matches.next(), Some(target), "{ea} M05");
    assert!(matches.next().is_none(), "{ea} duplicate {id}");
    let csv = read(Path::new(ROOT).join(CSV));
    let mut lines = csv.lines().filter(|line| line.split_once(',').unwrap().0 == id);
    let fields: Vec<_> = lines.next().unwrap().split(',').collect();
    assert_eq!(fields.len(), 5, "{ea}");
    assert_eq!(target["topic"], fields[1], "{ea}");
    assert!(!fields[2].is_empty(), "{ea}");
    assert_eq!(fields[3], JSON, "{ea}");
    assert!(lines.next().is_none(), "{ea} duplicate CSV key");
}

// Immutable input shared by the independent read-only cases.
fn delivery() -> &'static [Value] {
    static ROWS: std::sync::LazyLock<Vec<Value>> = std::sync::LazyLock::new(|| {
        read("ledger/rules.jsonl").trim_start_matches('\u{feff}').lines()
            .map(|line| serde_json::from_str(line).unwrap()).collect()
    });
    &ROWS
}

fn forbidden(ea: &str) {
    let original = source("DO_NOT_REASK.json");
    let entries = original.as_array().unwrap();
    let csv = read("ledger/FORBIDDEN_LEDGER.csv");
    let rows: Vec<_> = csv.lines().skip(1).collect();
    assert_eq!(entries.len(), 123, "{ea}");
    assert_eq!(rows.len(), entries.len(), "{ea}");
    for (i, (entry, row)) in entries.iter().zip(rows).enumerate() {
        let quote = |s: &str| format!("\"{}\"", s.replace('"', "\"\""));
        let start = format!("\"{}\",{},{},", i+1,
            quote(entry["forbidden"].as_str().unwrap()), quote(entry["refs"].as_str().unwrap()));
        assert!(row.starts_with(&start), "{ea} forbidden #{}: {row}", i+1);
    }
}

fn precedence(rows: &[Value], ea: &str) {
    let rules = source(POLICY);
    let policy: Vec<_> = rows.iter().filter(|r| r["file"] == POLICY).collect();
    assert_eq!(policy.len(), 12, "{ea}");
    for (key, value) in rules.as_object().unwrap() {
        assert_eq!(policy.iter().filter(|r| r["record"].get(key) == Some(value)).count(),
            1, "{ea} {key}");
    }
    assert_eq!(rules["user_final_choice"], "R273-ARB-01=A", "{ea}");
    assert_eq!(rules["historical_GRILL_ONLY"], "non_binding_development_phase_note", "{ea}");
    assert_eq!(rules["implementation_state"], "NOT_VERIFIED_NOT_PASSED", "{ea}");
    let active: HashSet<_> = rows.iter().filter(|r| r["file"] == CURRENT)
        .map(|r| r["id"].as_str().unwrap()).collect();
    assert_eq!(active.len(), 536, "{ea}");
    for id in rules["fully_invalid_G_not_in_active_set"].as_array().unwrap() {
        assert!(!active.contains(id.as_str().unwrap()), "{ea} {id}");
    }
    for id in rules["partially_effective_examples"].as_object().unwrap().keys() {
        assert!(active.contains(id.as_str()), "{ea} {id}");
    }
    for id in [265,272,391,392,393,442,443,444,445] {
        assert!(!active.contains(format!("G-CAND-{id}").as_str()), "{ea} G{id}");
    }
    assert!(rows[410]["record"]["rule"][0].as_str().unwrap().starts_with("【R182后发修正优先】"), "{ea}");
    assert!(rows[429]["record"]["rule"][0].as_str().unwrap().starts_with("S04-PG171=A"), "{ea}");
    forbidden(ea);
}

// The clause index is part of the EA, while the G number can jump after withdrawals.
// Compare the complete inherited prefix, including structure and all sibling clauses.
fn inherited(ea: &str, number: usize, anchor: &str) {
    let (seq, part) = ea.strip_prefix("EA-").unwrap().split_once('-').unwrap();
    let seq: usize = seq.parse().unwrap();
    let part: usize = part.parse().unwrap();
    let rows = delivery();
    let original = source(CURRENT);
    let target = &rows[seq-1];
    assert_eq!(target["id"], format!("G-CAND-{number}"), "{ea}");
    let clause = target["record"]["rule"][part-1].as_str().unwrap();
    let text = target["text"].as_str().unwrap();
    assert!(clause.contains(anchor), "{ea} missing {anchor}");
    if (264..=455).contains(&seq) {
        dashboard_index(&target["record"], ea);
        let exported: Vec<_> = text.lines().filter_map(|s| s.strip_prefix("  - ")).collect();
        assert_eq!(json!(exported), original[seq-1]["rule"], "{ea} ordered clauses");
    } else {
        assert!(text.contains(clause), "{ea} incomplete export");
    }
    for (i, row) in rows[..seq].iter().enumerate() {
        assert_eq!(row["seq"], i+1, "{ea}");
        assert_eq!(row["file"], CURRENT, "{ea}");
        assert_eq!(row["index"], i+1, "{ea}");
        assert_eq!(row["id"], original[i]["id"], "{ea}");
        assert_eq!(row["record"], original[i], "{ea} inherited #{}", i+1);
    }
    precedence(rows, ea);
}

macro_rules! inherited_rules {
    ($($name:ident, $ea:literal, $number:literal, $anchor:literal $(=> $probe:ident)?;)+) => {$(
        #[test]
        fn $name() {
            inherited($ea, $number, $anchor);
            $(reader::$probe();)?
        }
    )+};
}

#[test]
fn handoff_preserves_every_original_record_and_text_digest() {
    let rows = delivery();
    assert_eq!(rows.len(), 1120);
    let mut seq = 0;
    let gm: Vec<_> = (1..=15).map(|i| format!("GM_F{i:02}.json")).collect();
    let files = std::iter::once(CURRENT).chain(gm.iter().map(String::as_str)).chain([
        "PF_CURRENT.json", "FS_CURRENT_EFFECTIVE.json", "UI_CHOICES_EFFECTIVE.json",
        "GENERAL_LOCKED.json", "DOMAIN_LOCKED.json", "S_CURRENT.json"
    ]);
    for file in files {
        let records = source(file);
        for (i, record) in records.as_array().unwrap().iter().enumerate() {
            let row = &rows[seq];
            seq += 1;
            assert_eq!(row["file"], file, "seq {seq}");
            assert_eq!(row["index"], i+1, "seq {seq}");
            assert_eq!(row["record"], *record, "seq {seq}");
        }
    }
    assert_eq!(seq, 1108);
    for (i,row) in rows.iter().enumerate() {
        assert_eq!(row["seq"], i+1);
        let digest = Sha256::digest(row["text"].as_str().unwrap().as_bytes());
        let hex: String = digest.iter().map(|byte| format!("{byte:02x}")).collect();
        assert_eq!(row["textSha256"], hex, "seq {}", i+1);
    }
    precedence(rows, "R275");
}

macro_rules! redirects {
    ($($name:ident, $ea:literal, $id:literal;)+) => {$(
        #[test]
        fn $name() {
            let seq: usize = $ea[3..].parse().unwrap();
            let rows = delivery();
            reader::ordinary_tag($ea);
            let gm = source("GM_F03.json");
            for (n,id) in [(seq, $id), (606,"GM-216")] {
                let row = &rows[n-1];
                assert_eq!(row["seq"], n, "{}", $ea);
                assert_eq!(row["file"], "GM_F03.json", "{}", $ea);
                assert_eq!(row["id"], id, "{}", $ea);
                assert_eq!(row["index"], n-593, "{}", $ea);
                assert_eq!(row["record"], gm[n-594], "{}", $ea);
            }
            assert_eq!(rows[seq-1]["record"]["rule"], "本题为旧规则；以Q216最新规则为准。", "{}", $ea);
            assert_eq!(rows[605]["record"], json!({"id":"GM-216","choice":"B",
                "rule":"不对AI生成图片作特殊自动识别、排除或人工AI筛选；是否留存下载由用户自己决定；覆盖此前AI专门规则。"}), "{}", $ea);
        }
    )+};
}

redirects! {
    old_ai_detection, "EA-596", "GM-068";
    old_ai_filter, "EA-597", "GM-069";
    old_ai_exclusion, "EA-600", "GM-084";
}

inherited_rules! {
    invalid_branches, "EA-264-06", 278, "G265已撤销";
    scope_correction, "EA-265-07", 279, "G265的误读已撤销";
    planning_only, "EA-266-06", 280, "仅登记规划原则";
    rolling_package, "EA-266-07", 280, "SHA256";
    prior_decisions, "EA-268-07", 282, "G279";
    rolling_decisions, "EA-271-07", 285, "MD/JSON";
    unused_branch, "EA-272-06", 286, "G-CAND-272";
    withdrawn_reading, "EA-273-07", 287, "G265撤销";
    card_handoff, "EA-273-08", 287, "交接文件";
    related_collections, "EA-274-07", 288, "PF121";
    tab_baseline, "EA-275-07", 289, "R19";
    content_closed, "EA-276-06", 290, "G279";
    reopening, "EA-277-07", 291, "R21" => reopen;
    split_layout, "EA-278-07", 292, "R22";
    split_width, "EA-279-06", 293, "R23" => resize;
    independent_scroll, "EA-280-06", 294, "R24";
    unresolved_risks, "EA-281-05", 295, "17项";
    session_ratio, "EA-281-06", 295, "R25";
    saved_ratio, "EA-282-06", 296, "GM292";
    narrow_layout, "EA-283-07", 297, "R27";
    drag_boundary, "EA-284-06", 298, "G265撤销";
    height_scope, "EA-285-06", 299, "947";
    task_filters, "EA-286-06", 300, "PG21";
    task_groups, "EA-287-06", 301, "G262";
    group_inheritance, "EA-288-06", 302, "PG23=B";
    source_switch, "EA-292-06", 306, "PG27=A";
    source_collapse, "EA-293-06", 307, "G307";
    manual_source, "EA-294-06", 308, "PAGING_LAYOUT_GRILL";
    new_problem, "EA-295-06", 309, "PG30=B";
    priority_order, "EA-296-06", 310, "R40";
    next_task, "EA-297-07", 311, "R41";
    absent_source, "EA-298-06", 312, "R42";
    timeline, "EA-299-05", 313, "R43";
    timeline_summary, "EA-300-05", 314, "R44";
    exclusive_event, "EA-301-06", 315, "R45";
    first_event, "EA-302-06", 316, "R46";
    change_owner, "EA-303-06", 317, "R47";
    live_event, "EA-304-06", 318, "R48";
    event_anchor, "EA-305-06", 319, "R49";
    recovery_chain, "EA-306-07", 320, "R50";
    merged_event, "EA-307-06", 321, "R51";
    recovery_steps, "EA-308-05", 322, "PG43=A";
    technical_summary, "EA-309-05", 323, "PG44=A";
    step_expansion, "EA-310-05", 324, "PG45=A";
    event_rank, "EA-311-06", 325, "R55";
    recovery_summary, "EA-312-06", 326, "R56";
    source_before_round, "EA-313-06", 327, "R58";
    card_reflow, "EA-314-06", 328, "R59";
    card_density, "EA-315-07", 329, "R60";
    spanning_details, "EA-316-08", 330, "R61";
    exclusive_detail, "EA-317-07", 331, "R62" => collapse;
    repeated_click, "EA-318-07", 332, "R63";
    inherited_detail, "EA-319-07", 333, "R64";
    round_scope, "EA-320-07", 334, "R65";
    metrics_stage, "EA-321-06", 335, "NOT_RUN";
    unknown_metrics, "EA-322-06", 336, "NOT_TESTED";
    metric_order, "EA-323-06", 337, "PG58";
    metric_reflow, "EA-324-06", 338, "PG59=A";
    metric_groups, "EA-325-06", 339, "PG60=B";
    history_sort, "EA-326-06", 340, "PG61=A";
    history_closed, "EA-327-06", 341, "PG62=A";
    history_parallel, "EA-328-06", 342, "R73";
    history_collapse, "EA-329-06", 343, "R74";
}

inherited_rules! {
    search_once, "EA-349-01", 363, "仅登记一次";
    filter_height, "EA-372-04", 386, "仅登记Grill";
    filter_count, "EA-373-04", 387, "仅登记Grill";
    filter_title, "EA-374-04", 388, "仅登记Grill";
    filter_wrap, "EA-375-04", 389, "G375";
    per_artist_notice, "EA-387-06", 404, "PG122=B";
    expiry, "EA-388-06", 405, "PG123=A";
    five_seconds, "EA-389-06", 406, "PG124=A";
    hover_pause, "EA-390-06", 407, "PG125=A";
    successful_jump, "EA-391-07", 408, "PG126=A";
    visible_only, "EA-392-08", 409, "PG127=A";
    clock_origin, "EA-393-07", 410, "PG128=A";
    no_backfill, "EA-394-08", 411, "PG129=A";
    hidden_target, "EA-395-07", 412, "PG130=A";
    notice_position, "EA-396-06", 413, "PG131=A";
    notice_limit, "EA-398-05", 415, "PG133=B";
    three_notices, "EA-399-05", 416, "PG134=A";
    notice_resize, "EA-400-05", 417, "PG135=A";
    independent_notice, "EA-414-06", 431, "无新覆盖";
    notice_name, "EA-415-06", 432, "PG150=A";
    scrollbar_scope, "EA-416-07", 433, "PG151=B";
    scrollbar_width, "EA-419-07", 436, "PG154=B";
    scrollbar_interaction, "EA-420-07", 437, "PG155=B";
    manual_move, "EA-421-08", 438, "PG156=A";
    notice_activation, "EA-422-07", 439, "PG157=A";
    post_withdrawal, "EA-425-07", 446, "PG165=A";
    retained_bans, "EA-425-08", 446, "DO_NO";
    untouched_sources, "EA-426-08", 447, "947";
    next_notice, "EA-427-08", 448, "PG167=A";
    handoff_metadata, "EA-428-08", 449, "PG168=A";
    no_extra_keys, "EA-429-06", 450, "R176";
    canceled_question, "EA-429-07", 450, "PG170";
    notice_end, "EA-429-08", 450, "PG169=A";
    overview_override, "EA-430-05", 451, "R182";
    permanent_ban, "EA-431-06", 452, "PG164";
    round_override, "EA-432-07", 453, "G442";
    task_override, "EA-433-06", 454, "R182";
    correction_preserved, "EA-435-06", 456, "R176";
    historical_ban, "EA-441-04", 462, "PG164";
}

inherited_rules! {
    toolbar_order, "EA-458-05", 479, "UI-GLOBAL-7-ORDER" => toolbar;
    artist_exceptions, "EA-465-04", 486, "R182";
    alias_stage, "EA-505-05", 526, "未实施声明";
    long_name_exception, "EA-507-04", 528, "G126";
    long_name_stage, "EA-507-05", 528, "仅文档锁定";
    society_question, "EA-512-05", 533, "F17-LIST-11-Q1";
    explicit_save, "EA-515-05", 536, "R238";
    editing_closed, "EA-516-06", 537, "OLD-UI-05-Q1";
    retained_order, "EA-518-05", 539, "G479" => return_to_reader;
    settings_scope, "EA-519-05", 540, "G-CAND-538" => data;
    theme_closed, "EA-521-05", 542, "R246" => theme;
    settings_stage, "EA-527-05", 548, "需求Locked";
    drawer_limits, "EA-534-05", 555, "G523" => drawer;
    settings_gate, "EA-535-05", 556, "23个字段";
    final_authority, "EA-536-01", 557, "2026-10-29";
    no_guessed_removals, "EA-536-02", 557, "禁止猜测删除";
    stage_not_veto, "EA-536-03", 557, "旧文字";
    protected_features, "EA-536-04", 557, "合法旧功能保护";
    uncertain_scope, "EA-536-05", 557, "不能判明";
    settled_policy, "EA-536-06", 557, "禁止重复问";
    implementation_gate, "EA-536-07", 557, "实施门控";
}

macro_rules! visual_choices {
    ($($name:ident, $ea:literal, $origin:literal, $choice:literal, $topic:literal;)+) => {$(
        #[test]
        fn $name() {
            let seq: usize = $ea[3..].parse().unwrap();
            let rows = delivery();
            let item = &rows[seq-1];
            let parent = &rows[$origin-1];
            let decision = &item["record"];
            assert_eq!(item["file"], "UI_CHOICES_EFFECTIVE.json", "{}", $ea);
            assert_eq!(item["index"], seq-990, "{}", $ea);
            assert_eq!(*decision, source("UI_CHOICES_EFFECTIVE.json")[seq-991], "{}", $ea);
            assert_eq!(parent["record"], source(CURRENT)[$origin-1], "{}", $ea);
            assert_eq!(decision["decision_ref"], parent["id"], "{}", $ea);
            assert_eq!(parent["record"]["choice"], $choice, "{}", $ea);
            let (version, answer) = $choice.split_once('=').unwrap();
            assert_eq!(decision["id"], format!("F17-UI04-ACCOUNT-COLOR-{version}"), "{}", $ea);
            assert_eq!(decision["choice"], answer, "{}", $ea);
            assert_eq!(decision["topic"], $topic, "{}", $ea);
            assert_eq!(decision["effective_status"], "LOCKED_REQUIREMENT_ONLY_NOT_IMPLEMENTED", "{}", $ea);
        }
    )+};
}

visual_choices! {
    fault_color, "EA-1019", 175, "V01=A", "主页故障陶土红#A54438";
    identity_color, "EA-1020", 176, "V02=B", "关联待确认深紫#66509B";
    light_surface, "EA-1021", 177, "V03=B", "浅底+各自彩色边框+同色文字";
    combined_signals, "EA-1022", 178, "V04=A", "双问题主体陶土红+第二紫色标记";
    border_width, "EA-1023", 179, "V05=B", "2px彩色状态边框";
    shared_palette, "EA-1024", 180, "V06=A", "暗色主题主色保持不变";
    dot_position, "EA-1025", 181, "V07=A", "双问题第二紫色圆点右上角";
    dot_bounds, "EA-1026", 182, "V09=A", "双问题按钮紫点固定6px并置于右上角内侧";
    dark_surface, "EA-1027", 183, "V10=B", "深色主题按钮采用低饱和状态相近暗底";
}

mod task_rules;
mod result_rules;
mod notice_rules;
mod effective;
