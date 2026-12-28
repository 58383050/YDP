//! Supplement the repository's L0 for the isolated Rust package.
use std::{
    collections::BTreeSet,
    fs,
    path::{Component, Path, PathBuf},
};

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

// A named owner is portable. For prose annotations the registration is the
// module and concrete type, so copying a comment cannot register another type.
fn registered(path: &Path, ty: &str, annotation: &str) -> bool {
    if !annotation.contains(char::is_whitespace) {
        return annotation == "view";
    }
    let module = path.to_string_lossy().replace('\\', "/");
    matches!(
        (module.as_str(), ty),
        ("native/examples/observe.rs", "Reader")
            | ("native/src/cache.rs", "Cache")
            | ("native/src/crawl/clock.rs", "Clock")
            | ("native/src/desktop.rs", "Desktop")
            | ("native/src/dib.rs", "Dib")
            | ("native/src/download.rs", "Manager")
            | ("native/src/download/files.rs", "Changes")
            | ("native/src/gallery.rs", "Gallery")
            | ("native/src/gallery/hotkeys.rs", "Bindings")
            | ("native/src/gallery/manage.rs", "Management")
            | ("native/src/gallery/manage/accounts.rs", "Accounts")
            | ("native/src/gallery/manage/artists.rs", "List")
            | ("native/src/gallery/manage/results.rs", "View")
            | ("native/src/gallery/navigation.rs", "Bar")
            | ("native/src/interaction.rs", "Actions")
            | ("native/src/interaction/hd.rs", "Loader")
            | ("native/src/lib.rs", "Sessions")
            | ("native/src/login/window.rs", "Window")
            | ("native/src/matrix/tile.rs", "Tile")
            | ("native/src/present.rs", "Chain")
            | ("native/src/raster.rs", "Raster")
            | ("native/src/storage.rs", "Queue" | "Writer")
            | ("native/src/surface.rs", "Surface")
            | ("native/src/waterfall.rs", "Window")
            | ("native/src/windows.rs", "Rehearsal")
            | ("native/tests/download.rs", "Session")
    )
}

fn check(path: &Path, source: &str) -> Result<()> {
    let allowed = matches!(
        path.file_name().and_then(|v| v.to_str()),
        Some("Cargo.toml" | "Cargo.lock" | "sites.tsv")
    ) || path.extension().is_some_and(|e| e == "rs");
    if !path.starts_with("native")
        || !allowed
        || !path.components().all(|c| matches!(c, Component::Normal(_)))
    {
        return Err(format!("out of scope: {}", path.display()).into());
    }
    if path.ends_with("Cargo.lock") {
        return Ok(());
    }
    if source.len() > 20_000 {
        return Err(format!("size: {}", path.display()).into());
    }
    if source.lines().any(|l| l.trim_end() != l) {
        return Err("trailing whitespace".into());
    }
    if path.extension().is_some_and(|e| e == "rs") {
        for declaration in source.split("\nimpl ").skip(1) {
            let block = declaration.split("\n}").next().unwrap();
            if block.contains("&mut self") {
                let ty = block
                    .split('{')
                    .next()
                    .unwrap()
                    .split_whitespace()
                    .last()
                    .unwrap();
                let marker = format!("struct {ty}");
                let prefix = source
                    .split_once(&marker)
                    .ok_or("missing state declaration")?
                    .0;
                if !prefix
                    .lines()
                    .rev()
                    .take(5)
                    .find_map(|l| l.trim().strip_prefix("// @state-holder "))
                    .is_some_and(|owner| registered(path, ty, owner.trim()))
                {
                    return Err(format!("unregistered owner {ty}").into());
                }
            }
        }
        if path.starts_with("native/src") && !path.starts_with("native/src/bin") {
            for blocked in [
                "std::process::Command",
                "include_bytes!",
                "static mut ",
                ".data/",
                "#[path",
                "extends ",
                "konachan",
            ] {
                if source.to_lowercase().contains(&blocked.to_lowercase()) {
                    return Err(format!("forbidden boundary in {}", path.display()).into());
                }
            }
        }
    }
    Ok(())
}

fn collect(dir: &Path, files: &mut BTreeSet<PathBuf>) -> Result<()> {
    for item in fs::read_dir(dir)? {
        let item = item?;
        let path = item.path();
        if item.file_type()?.is_symlink() {
            return Err("symlink in package".into());
        }
        if path.is_dir() {
            collect(&path, files)?
        } else {
            files.insert(path);
        }
    }
    Ok(())
}

fn main() -> Result<()> {
    let manifest = std::env::args().nth(1).ok_or("scope.txt required")?;
    let mut actual = BTreeSet::new();
    collect(Path::new("native"), &mut actual)?;
    for row in fs::read_to_string(manifest)?.lines() {
        let (name, bytes) = row
            .trim_start_matches('\u{feff}')
            .rsplit_once(' ')
            .ok_or("bad manifest")?;
        let path = Path::new(name);
        if !actual.remove(path) {
            return Err(format!("unexpected or duplicate path {name}").into());
        }
        let body = fs::read_to_string(path)?;
        if body.len() != bytes.parse::<usize>()? {
            return Err(format!("changed {name}").into());
        }
        check(path, &body)?;
        println!("{name} {bytes} OK");
    }
    if !actual.is_empty() {
        return Err(format!("unlisted {actual:?}").into());
    }
    Ok(())
}
