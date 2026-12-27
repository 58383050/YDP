//! Binding of late paging decisions to the public decision register.
use super::super::read;

macro_rules! decision {
    ($($name:ident, $ea:literal, $rule:literal, $scenario:literal, $limit:literal;)+) => {$(
        #[test]
        fn $name() {
            let ledger = read("ledger/DECISION_LEDGER.md");
            let key = $ea.strip_prefix("EA-").unwrap();
            let mut entries = ledger.split("### ").filter(|s| s.starts_with(key));
            let section = entries.next().expect($ea);
            assert!(entries.next().is_none(), "duplicate {}", $ea);
            let decision = $rule.split_once(' ').unwrap().0;
            let header = section.lines().next().unwrap();
            assert!(header.contains(decision) && header.ends_with("B04-01"), "{}", $ea);
            let mut rules = section.lines().filter_map(|s| s.strip_prefix("- 原文（逐字）："));
            assert_eq!(rules.next(), Some($rule), "{}", $ea);
            assert_eq!(rules.next(), None, "{}", $ea);
            for (field, text) in [("- 验收断言：", $scenario), ("- 约束（回 02，不新增裁决）：", $limit)] {
                assert!(section.lines().any(|s| s.starts_with(field) && s.contains(text)),
                    "{} missing {text}", $ea);
            }
        }
    )+};
}

decision! {
    fold_on_page_return, "EA-SUP-08", "D020-1 在独立「抓取成果」页，同一实际批次、同一画师筛选范围内，翻到其他画师分页后再返回原页，之前在该页展开的画师组全部收起，不恢复展开状态。", "A、B 均为收起态", "不改批次、排序、每页 20 位与筛选保留";
    restart_on_first, "EA-SUP-09", "D020-2 程序重启后，独立「抓取成果」页不恢复上次选中的画师页码，回到第 1 页。", "不出现上次的页码残留", "分栏比例仍照旧跨重启保存";
    clamp_reduced_batch, "EA-SUP-10", "D020-3 可信当前批次变化使画师数量或最大页号减少、原选中页码超出有效范围时，钳到最后一页；不显示不存在的页码，不伪造该页内容。", "页码条不出现 4—15", "不得为保住页码而保留已不属于当前批次的画师";
}
