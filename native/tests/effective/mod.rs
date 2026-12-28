//! Compare the public handoff and the effective acceptance export, clause by clause.
//! Only cases that also drive the executable probe product behavior.
#[path = "b42_3.rs"]
mod fixtures;
#[path = "b42_4.rs"]
mod probes;
use super::{delivery, read, source};
use serde_json::Value;
use std::{collections::HashMap, sync::LazyLock};

fn field(s: &str) -> String {
    if s.contains([',', '"']) {
        format!("\"{}\"", s.replace('"', "\"\""))
    } else {
        s.to_owned()
    }
}

// The first seven fields are single-line. Plans and historical evidence after
// them may span multiple lines and are deliberately outside this contract.
fn exported(ea: &str, seq: &str, id: &str, origin: &str, area: &str, rule: &str, basis: &str) {
    static MATRIX: LazyLock<HashMap<String, Vec<String>>> = LazyLock::new(|| {
        let mut rows = HashMap::<String, Vec<String>>::new();
        for line in read("artifacts/acceptance/effective-acceptance.csv").lines() {
            if let Some((key, _)) = line.split_once(',') {
                if key.starts_with("EA-") {
                    rows.entry(key.to_owned()).or_default().push(line.to_owned());
                }
            }
        }
        rows
    });
    let rows = MATRIX.get(ea).unwrap_or_else(|| panic!("missing {ea}"));
    assert_eq!(rows.len(), 1, "{ea} duplicate");
    let prefix = [ea, seq, id, origin, area, rule, basis].map(field).join(",") + ",";
    assert!(rows[0].starts_with(&prefix), "{ea} expected {prefix}, got {}", rows[0]);
}

fn record(seq: usize, id: &str, ea: &str) -> (&'static Value, String) {
    let row = &delivery()[seq - 1];
    let file = row["file"].as_str().unwrap();
    let index = row["index"].as_u64().unwrap() as usize;
    assert_eq!(row["seq"], seq, "{ea}");
    assert_eq!(row["id"], id, "{ea}");
    assert_eq!(row["record"]["id"], id, "{ea}");
    assert_eq!(row["record"], source(file)[index - 1], "{ea}");
    (row, format!("{file}#index={index}（seq {seq}）"))
}

fn basis(seq: usize) -> String {
    let direct = "无（原始规则原文直接生效）";
    let excluded = "；LAT-NO-KONA（Konachan/K 已排除，不作为来源、候选或待验收项）";
    let priority = "；LAT-PRIORITY（图片来源/标签优先级由 P>Y>D 更新为 Y>P>D）";
    let order = "；LAT-PRIORITY（图片/标签来源优先级统一为 Y>P>D，名称保持 Y>D>P）";
    match seq {
        124 | 125 => "历史交接裁决（2026-12-19 复核：非 V5 两 RAR 清单与逐字节对照证据缺口）".into(),
        126 => format!("{direct}；LAT-ACCT-01（新增/更新账号统一走唯一名称重算入口；本项来源管理界面不复制第二套顺序）。"),
        467..=471 => format!("{direct}{excluded}"),
        515 => format!("{direct}{priority}{excluded}"),
        516 => format!("{direct}{priority}{order}"),
        552 => format!("{direct}{priority}"),
        598 => format!("{direct}{order}"),
        _ => direct.into(),
    }
}

fn effective(ea: &str, text: &str) -> String {
    match ea {
        "EA-124-02" => text.split_once('；').unwrap().1.split_inclusive('。').next().unwrap().into(),
        "EA-125-01" => format!("{}。", text.split_once('，').unwrap().0),
        "EA-468-03" => text.replace("K/Q账号或跨来源合并", "其他来源账号或跨来源合并（Konachan/K 已排除）"),
        "EA-470-03" => text.replace("G82/K403新源正式接入门槛不变", "G82新源正式接入门槛不变，Konachan/K 已排除"),
        "EA-471-04" => text.replace("K403真实验收门槛", "Konachan/K 已排除"),
        "EA-552" => text.replace("P>Y>D", "Y>P>D"),
        "EA-598" => text.replace("P＞Y＞D", "Y＞P＞D"),
        _ => text.lines().filter(|s| !s.is_empty()).collect::<Vec<_>>().join("；"),
    }
}

fn original(ea: &str, area: &str, id: &str) {
    let mut parts = ea.strip_prefix("EA-").unwrap().split('-');
    let number = parts.next().unwrap();
    let seq = number.parse().unwrap();
    let (row, origin) = record(seq, id, ea);
    let rule = &row["record"]["rule"];
    let text = match parts.next() {
        Some(_) if matches!(seq, 124 | 125) => rule.as_str().unwrap(),
        Some(n) => rule[n.parse::<usize>().unwrap() - 1].as_str().unwrap(),
        None if rule.is_string() => rule.as_str().unwrap(),
        None => {
            let fields = row["fields"].as_array().unwrap();
            let lines: Vec<_> = fields.iter().filter_map(|name| {
                let key = name.as_str().unwrap();
                if key == "id" {
                    return None;
                }
                row["record"][key].as_str().map(|value| format!("{key}: {value}"))
            }).collect();
            assert_eq!(row["text"], lines.join("\n"), "{ea} field order");
            row["text"].as_str().unwrap()
        }
    };
    let full = effective(ea, text);
    if seq == 97 {
        let other = "R09-DETAIL-BG-01";
        let (domain, second) = record(1085, other, ea);
        assert_eq!(domain["record"]["rule"], full, "{ea}");
        exported(ea, "97；1085", &format!("{id}；{other}"), &format!("{origin}；{second}"),
            area, &full, &basis(seq));
    } else {
        exported(ea, number, id, &origin, area, &full, &basis(seq));
    }
}

macro_rules! clauses {
    ($area:literal; $($name:ident, $ea:literal, $id:literal;)+) => {$(
        #[test]
        fn $name() {
            super::original($ea, $area, $id);
        }
    )+};
}

mod artists;
mod health;
mod controls;
mod attribution;
mod portability;
mod covers;
mod pending;
mod dashboard;
mod gallery;
mod governance;
mod rulings;
