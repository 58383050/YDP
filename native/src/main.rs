mod cache;
mod desktop;
mod gallery;
mod sample;
mod simulation;
mod windows;

use r275_lab::Result;

fn main() -> Result<()> {
    let start = std::time::Instant::now();
    let args: Vec<_> = std::env::args().skip(1).collect();
    let mode = args.first().map_or("browse", String::as_str);
    match mode {
        "sites" => print!("{}", r275_lab::SITES),
        "rehearse" | "restore" => simulation::run(mode == "restore")?,
        "auth-sweep" | "accounts" => desktop::launch(mode.into(), start)?,
        "seed" => sample::seed(std::path::Path::new(
            args.get(1).ok_or("migration directory required")?,
        ))?,
        "headless" => gallery::replay(sample::Snapshot::open()?, &args[1..])?,
        "browse" | "bench" | "flash" | "long" => desktop::launch(mode.into(), start)?,
        _ => return Err("unknown mode".into()),
    }
    Ok(())
}
