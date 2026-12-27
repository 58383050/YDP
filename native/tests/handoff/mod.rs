use super::*;

// R275 ships one approved baseline. The exclusions are provenance records,
// not permission to read old projects or proof of the two historical RARs.
const BASE: &str = "01_唯一授权代码基底/Yande.re 瀑布流浏览-0.37.5.user.js";
const FROZEN: &str = "sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js";

fn freeze(ea: &str) {
    let identity = document("08_来源与校验/来源身份.json");
    let sums = document("SHA256SUMS.json");
    let bytes = read(Path::new(ROOT).join(BASE));
    let digest = Sha256::digest(bytes.as_bytes());
    let hex: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    assert_eq!(identity["original_script_sha256"], hex, "{ea}");
    assert_eq!(identity["original_script_bytes"], bytes.len(), "{ea}");
    assert_eq!(sums[BASE]["sha256"], hex, "{ea}");
    assert_eq!(sums[BASE]["bytes"], bytes.len(), "{ea}");
    assert!(read(FROZEN) == bytes, "{ea} frozen source changed");
}

fn inventory(ea: &str) {
    let kept = document("08_来源与校验/R274_保留来源.json");
    let omitted = document("08_来源与校验/R274_排除条目.json");
    let identity = document("08_来源与校验/来源身份.json");
    let prefix = "01_真实项目源码_只读947份/";
    let mut names = HashSet::new();
    for path in omitted.as_array().unwrap() {
        let name = path.as_str().unwrap();
        if name.starts_with(prefix) {
            assert!(names.insert(name), "{ea} duplicate exclusion");
        }
    }
    assert_eq!(names.len(), 946, "{ea}");
    for entry in kept.as_array().unwrap() {
        let name = entry["source_entry"].as_str().unwrap();
        if name.starts_with(prefix) {
            assert!(names.insert(name), "{ea} ambiguous origin");
            assert_eq!(entry["source_entry"], identity["original_script_source_entry"], "{ea}");
            assert_eq!(entry["target_entry"], BASE, "{ea}");
            assert_eq!(entry["mode"], "byte_preserved", "{ea}");
            assert_eq!(entry["sha256"], identity["original_script_sha256"], "{ea}");
        }
    }
    assert_eq!(names.len(), 947, "{ea}");
}

fn boundary(ea: &str) {
    let boundary = document("08_来源与校验/打包边界.json");
    assert_eq!(boundary["business_code_files"], json!([BASE]), "{ea}");
    assert_eq!(boundary["old_implementation_files"], 0, "{ea}");
    assert_eq!(boundary["functional_tests_executed"], false, "{ea}");
    let sums = document("SHA256SUMS.json");
    let paths: Vec<_> = sums.as_object().unwrap().keys()
        .filter(|path| path.starts_with("01_")).map(String::as_str).collect();
    assert_eq!(paths, [BASE], "{ea}");
}

macro_rules! packages {
    ($($name:ident, $ea:literal, $anchor:literal, [$($check:ident),+];)+) => {$(
        #[test]
        fn $name() {
            let seq: usize = $ea[3..6].parse().unwrap();
            let item = &delivery()[seq-1];
            assert_eq!(item["record"], source(CURRENT)[seq-1], "{}", $ea);
            assert!(item["record"]["rule"].as_str().unwrap().contains($anchor), "{}", $ea);
            $($check($ea);)+
        }
    )+};
}

packages! {
    excluded_shell, "EA-124-01", "旧版外壳", [boundary, inventory];
    frozen_origin, "EA-124-03", "不在需求访谈阶段修改", [freeze];
    preserved_bytes, "EA-125-02", "原Yande.re JS", [inventory, freeze];
    same_reading_copy, "EA-125-03", "不得擅改", [freeze, boundary];
    separate_acceptance, "EA-125-04", "另作实施验收", [boundary];
}
