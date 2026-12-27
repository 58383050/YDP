#![windows_subsystem = "windows"]

use std::{env, io, process, thread};
use tauri::{webview::NewWindowResponse, Url, WebviewUrl, WebviewWindowBuilder};

// Only the canonical root announced by our loopback listener. Never load a
// caller-supplied path, fragment, remote origin or credentials into the shell.
fn homepage(input: String) -> Option<Url> {
    let url = Url::parse(&input).ok()?;
    let port = url.port_or_known_default()?;
    (port != 0 && input == format!("http://127.0.0.1:{port}/")).then_some(url)
}

fn main() {
    let Some(url) = env::args().nth(1).and_then(homepage) else {
        eprintln!("Expected the R275 loopback homepage");
        process::exit(2);
    };
    let origin = url.origin();
    let result = tauri::Builder::default()
        .setup(move |app| {
            WebviewWindowBuilder::new(app, "waterfall", WebviewUrl::External(url))
                .title("R275")
                .inner_size(1280.0, 840.0)
                .maximized(true)
                .disable_drag_drop_handler()
                .on_navigation(move |target| target.origin() == origin)
                .on_new_window(|target, _| match target.scheme() {
                    "https" | "http" => NewWindowResponse::Allow,
                    _ => NewWindowResponse::Deny,
                })
                .build()?;

            // The sole writer is the owning server. Its process exit closes
            // the pipe after S12 drain, including exits initiated in another tab.
            let owner = app.handle().clone();
            thread::spawn(move || {
                let _ = io::copy(&mut io::stdin().lock(), &mut io::sink());
                owner.exit(0);
            });
            Ok(())
        })
        .run(tauri::generate_context!());
    if let Err(error) = result {
        eprintln!("R275 WebView2 startup failed: {error}");
        process::exit(1);
    }
}
