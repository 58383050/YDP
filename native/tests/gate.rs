use std::{fs, path::Path, process::Command};

#[test]
fn manifest_rejects_overflow_unknown_owner_and_escapes() {
    for (name, body, ok) in [
        ("native/a.rs", " ".repeat(20_001), false),
        (
            "native/a.rs",
            "struct Model;\nimpl Model {fn tick(&mut self){}}".into(),
            false,
        ),
        (
            "native/a.rs",
            "// @state-holder unregistered_owner\nstruct Model;\nimpl Model {fn tick(&mut self){}}".into(),
            false,
        ),
        (
            "native/a.rs",
            "// @state-holder view\nstruct Model;\nimpl Model {fn tick(&mut self){}}".into(),
            true,
        ),
        ("native/../b.rs", "fn main() {}".into(), false),
        ("native/a.rs", "a".repeat(20_000), true),
    ] {
        let temp = tempfile::tempdir().unwrap();
        let at = temp.path();
        fs::create_dir(at.join("native")).unwrap();
        fs::write(at.join(Path::new(name)), &body).unwrap();
        fs::write(at.join("scope.txt"), format!("{name} {}", body.len())).unwrap();
        let status = Command::new(env!("CARGO_BIN_EXE_native-l0"))
            .current_dir(at)
            .arg("scope.txt")
            .output()
            .unwrap();
        assert_eq!(
            status.status.success(),
            ok,
            "{name} first line: {:.64} {}",
            body.lines().next().unwrap(),
            String::from_utf8_lossy(&status.stderr)
        );
    }
}
