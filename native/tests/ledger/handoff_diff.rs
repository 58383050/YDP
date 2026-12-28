//! Historical handoff obligations use the CLI's rejection contract.
//! A clean comparison never certifies a product feature.
use super::{delivery, read};
use serde_json::{Value, json};
use std::{fs, path::Path, process::Command};

fn compare(records: &[Value], bans: &str, success: bool) -> Value {
    let root = tempfile::tempdir().unwrap();
    let candidate = root.path();
    let baseline = Path::new(env!("CARGO_MANIFEST_DIR")).join("../ledger");
    let lines = records
        .iter()
        .map(Value::to_string)
        .collect::<Vec<_>>()
        .join("\r\n");
    fs::write(candidate.join("rules.jsonl"), &lines).unwrap();
    fs::write(candidate.join("FORBIDDEN_LEDGER.csv"), bans).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_handoff-diff"))
        .current_dir(candidate)
        .arg(&baseline)
        .arg(candidate)
        .output()
        .unwrap();
    assert_eq!(
        out.status.code(),
        Some(if success { 0 } else { 1 }),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    assert_eq!(
        fs::read_to_string(candidate.join("rules.jsonl")).unwrap(),
        lines
    );
    assert_eq!(
        fs::read_to_string(candidate.join("FORBIDDEN_LEDGER.csv")).unwrap(),
        bans
    );
    serde_json::from_slice(&out.stdout).unwrap()
}

#[test]
fn every_inherited_clause_rejects_loss_even_when_the_export_still_claims_the_old_digest() {
    let bans = read("ledger/FORBIDDEN_LEDGER.csv");
    let original = delivery();
    assert_eq!(
        compare(original, &bans, true),
        json!({"records":1120,"changes":[],"forbiddenChanged":false})
    );
    // A single comparison must report every changed paragraph, including siblings.
    let mut expected = vec![];
    let mut rows = original.to_vec();
    for seq in (264..=455).chain([465, 505, 507, 512, 515, 516, 527, 535]) {
        let record = &mut rows[seq - 1];
        let Some(clauses) = record["record"]["rule"].as_array_mut() else {
            continue;
        };
        let indices = (1..=clauses.len()).collect::<Vec<_>>();
        for clause in clauses {
            *clause = Value::Null;
        }
        expected.push(json!({"seq":seq,"id":record["id"],"kind":"record","clauses":indices}));
    }
    let result = compare(&rows, &bans, false);
    assert_eq!(result["changes"], json!(expected));
    assert_eq!(result["forbiddenChanged"], false);
}

#[test]
fn withdrawn_candidates_cannot_replace_a_sibling_or_mask_a_missing_ban() {
    let bans = read("ledger/FORBIDDEN_LEDGER.csv");
    let mut rows = delivery().to_vec();
    let mut expected = vec![];
    for (index, id) in [265, 272, 391, 392, 393, 442, 443, 444, 445]
        .into_iter()
        .enumerate()
    {
        let row = &mut rows[263 + index];
        expected.push(json!({"seq":264+index,"id":row["id"],"kind":"identity","clauses":[]}));
        row["id"] = json!(format!("G-CAND-{id}"));
        row["record"]["id"] = row["id"].clone();
    }
    let result = compare(&rows, &bans, false);
    assert_eq!(result["changes"], json!(expected));
    assert_eq!(result["forbiddenChanged"], false);
    let lost = bans.lines().take(123).collect::<Vec<_>>().join("\n");
    let result = compare(delivery(), &lost, false);
    assert_eq!(result["changes"], json!([]));
    assert_eq!(result["forbiddenChanged"], true);
}

#[test]
fn retaining_counts_cannot_hide_a_reversal_or_a_fabricated_release() {
    let bans = read("ledger/FORBIDDEN_LEDGER.csv");
    let mut rows = delivery().to_vec();
    rows.swap(410, 429);
    rows[1118]["record"]["historical_GRILL_ONLY"] = json!("veto");
    rows[1119]["record"]["implementation_state"] = json!("PASSED");
    let result = compare(&rows, &bans, false);
    let sequence = result["changes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| row["seq"].as_u64().unwrap())
        .collect::<Vec<_>>();
    assert_eq!(sequence, [411, 430, 1119, 1120]);
    let result = compare(&delivery()[..1119], &bans, false);
    assert_eq!(result["changes"], json!([{"seq":1120,"kind":"missing"}]));
}

#[test]
fn deferred_sections_and_open_candidates_cannot_be_reissued_as_accepted() {
    let bans = read("ledger/FORBIDDEN_LEDGER.csv");
    let mut rows = delivery().to_vec();
    let mut expected = vec![];
    for seq in [
        124, 125, 253, 256, 257, 420, 421, 426, 427, 428, 493, 506, 1095,
    ] {
        let row = &mut rows[seq - 1];
        row["record"]["implementation_state"] = json!("PASSED");
        expected.push(json!({"seq":seq,"id":row["id"],"kind":"record","clauses":[]}));
    }
    let rejected = compare(&rows, &bans, false);
    assert_eq!(rejected["changes"], json!(expected));
    assert_eq!(rejected["forbiddenChanged"], false);
}
