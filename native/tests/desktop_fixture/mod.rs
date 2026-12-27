use std::{path::Path, process::Command};

pub fn command(root: &Path, args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root)
        .args(args)
        .output()
        .unwrap()
}
pub fn run(root: &Path, args: &[&str]) -> String {
    let r = command(root, args);
    assert!(
        r.status.success(),
        "{}\n{}",
        String::from_utf8_lossy(&r.stdout),
        String::from_utf8_lossy(&r.stderr)
    );
    String::from_utf8(r.stdout).unwrap()
}
pub fn sample() -> tempfile::TempDir {
    let root = tempfile::tempdir().unwrap();
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    run(root.path(), &["seed", dir.to_str().unwrap()]);
    root
}
