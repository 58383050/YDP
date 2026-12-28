//! Read-only comparison of a proposed handoff with a reviewed baseline.
//! Emit all changed clauses so a single rejection does not mask later drift.
use r275_lab::Result;
use serde_json::{Value, json};
use std::{fs, path::Path, process::ExitCode};

fn read(root: &Path, name: &str) -> Result<String> {
    let raw = fs::read_to_string(root.join(name))?;
    Ok(raw.trim_start_matches('\u{feff}').to_owned())
}

fn ledger(root: &Path) -> Result<Vec<Value>> {
    read(root, "rules.jsonl")?
        .lines()
        .map(|line| Ok(serde_json::from_str(line)?))
        .collect()
}

fn main() -> Result<ExitCode> {
    let args = std::env::args_os().skip(1).collect::<Vec<_>>();
    let [base, candidate] = args.as_slice() else {
        return Err("handoff-diff REVIEWED_LEDGER CANDIDATE_LEDGER".into());
    };
    let a = ledger(base.as_ref())?;
    let b = ledger(candidate.as_ref())?;
    let mut changes = vec![];
    for i in 0..a.len().max(b.len()) {
        let (Some(left), Some(right)) = (a.get(i), b.get(i)) else {
            changes.push(json!({"seq":i+1,"kind":if i<a.len() {"missing"} else {"extra"}}));
            continue;
        };
        if left == right {
            continue;
        }
        let kind = if ["seq", "file", "index", "id"]
            .iter()
            .any(|k| left[*k] != right[*k])
        {
            "identity"
        } else if left["record"] != right["record"] {
            "record"
        } else {
            "export"
        };
        let mut clauses = vec![];
        if let (Some(x), Some(y)) = (
            left["record"]["rule"].as_array(),
            right["record"]["rule"].as_array(),
        ) {
            for n in 0..x.len().max(y.len()) {
                if x.get(n) != y.get(n) {
                    clauses.push(n + 1);
                }
            }
        }
        changes.push(json!({"seq":i+1,"id":left["id"],"kind":kind,"clauses":clauses}));
    }
    let bans = read(base.as_ref(), "FORBIDDEN_LEDGER.csv")?;
    let proposed = read(candidate.as_ref(), "FORBIDDEN_LEDGER.csv")?;
    let forbidden_changed = !bans.lines().eq(proposed.lines());
    let same = changes.is_empty() && !forbidden_changed;
    println!(
        "{}",
        json!({"records":a.len(),"changes":changes,"forbiddenChanged":forbidden_changed})
    );
    Ok(if same {
        ExitCode::SUCCESS
    } else {
        ExitCode::from(1)
    })
}
