mod cache;
use r275_lab::catalog;
mod desktop;
mod dib;
mod gallery;
mod interaction;
mod present;
mod raster;
mod runtime;
mod sample;
mod simulation;
mod surface;
mod theme;
mod waterfall;
mod windows;

use r275_lab::Result;

fn main() -> Result<()> {
    let start = std::time::Instant::now();
    let args: Vec<_> = std::env::args().skip(1).collect();
    let args = if let [entry, flag, source, safety, rest @ ..] = args.as_slice()
        && matches!(entry.as_str(), "headless" | "browse")
        && flag == "--restore"
    {
        r275_lab::storage::switch_library(source.as_ref(), safety.as_ref())?;
        let mut launch = vec![entry.clone()];
        launch.extend_from_slice(rest);
        launch
    } else {
        args
    };
    let mode = args.first().map_or("browse", String::as_str);
    match mode {
        "sites" => print!("{}", r275_lab::SITES),
        "rehearse" | "restore" => simulation::run(mode == "restore")?,
        "auth-sweep" | "accounts" => desktop::accounts(mode == "auth-sweep")?,
        "seed" => sample::seed(std::path::Path::new(
            args.get(1).ok_or("migration directory required")?,
        ))?,
        "headless" | "render" => {
            let mut split = args[1..].splitn(2, |s| s == "--crawl");
            let actions = split.next().unwrap();
            let input = runtime::Runtime::open(split.next().unwrap_or_default().to_vec())?;
            gallery::replay(input, actions, mode == "render")?
        }
        "covers" => match &args[1..] {
            [op,owner] if op=="clear" => cache::clear(owner.parse()?)?,
            _=>return Err("covers clear ARTIST_ID".into()),
        },
        "preferences" => gallery::preferences(&args[1..])?,
        "storage" => match &args[1..] {
            [op, input] if op == "import-identities" => {
                let writer = r275_lab::storage::Writer::open("sample.db".as_ref())?;
                let result = r275_lab::identities::import(&writer, input.as_ref());
                writer.shutdown()?;
                result?;
            }
            [op, safety] if op == "migrate" => {
                r275_lab::migrate("sample.db".as_ref(), safety.as_ref())?
            }
            ops => r275_lab::storage::command(ops)?,
        },
        "matrix" => r275_lab::matrix::command(&args[1..])?,
        "login" => r275_lab::login::command(&args[1..])?,
        "download" => r275_lab::download::command(&args[1..])?,
        "review" => r275_lab::review::command(&args[1..])?,
        "crawl" => r275_lab::crawl::command(&args[1..])?,
        "browse" | "bench" | "flash" | "long" | "quick" => {
            if mode != "browse" {
                println!(
                    "entry_unix_us={}",
                    std::time::SystemTime::now()
                        .duration_since(std::time::UNIX_EPOCH)?
                        .as_micros()
                )
            }
            surface::run(
                mode.into(),
                start,
                args.get(1..).unwrap_or_default().to_vec(),
            )?
        }
        _ => return Err("unknown mode".into()),
    }
    Ok(())
}
