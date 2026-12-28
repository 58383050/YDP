use super::*;
// Public replay targets are the actual visible labels in the previous painted frame.
// They still send physical clicks, so a clipped or covered button cannot run its handler.
fn collect(shape: &egui::Shape, clip: Rect, labels: &mut Vec<(String, Pos2)>) {
    match shape {
        egui::Shape::Text(text) => {
            let hit = text.visual_bounding_rect().intersect(clip);
            if hit.is_positive() {
                labels.push((text.galley.text().to_owned(), hit.center()));
            }
        }
        egui::Shape::Vec(shapes) => {
            for child in shapes {
                collect(child, clip, labels);
            }
        }
        _ => {}
    }
}

pub fn replay(
    data: (Snapshot, crate::runtime::Runtime),
    actions: &[String],
    render: bool,
) -> Result<()> {
    window(data.0, data.1.into(), actions, render)
}

fn window(
    snapshot: Snapshot,
    runtime: std::sync::Arc<crate::runtime::Runtime>,
    actions: &[String],
    render: bool,
) -> Result<()> {
    let ctx = egui::Context::default();
    // Coalesce immediate repaint requests from the view and image workers.
    // A receipt arriving during paint must also wake the next frame.
    let (wake, repaint) = std::sync::mpsc::sync_channel(1);
    ctx.set_request_repaint_callback(move |request| {
        if request.delay.is_zero() {
            let _ = wake.try_send(());
        }
    });
    crate::theme::fonts(&ctx)?;
    let (mut width, mut height) = (1200, 800);
    let mut pixels = if render {
        vec![0; 1200 * 800 * 4]
    } else {
        vec![]
    };
    let mut surface = crate::raster::Raster::default();
    let mut gallery = Gallery::window(&ctx, snapshot, runtime)?;
    ctx.style_mut(|style| style.animation_time = 0.0);
    let mut labels: Vec<(String, Pos2)> = vec![];
    let mut links = Vec::new();
    let mut copied = None;
    // Last painted image meshes only. Control text uses the default font atlas.
    let mut textures: Vec<(egui::TextureId, egui::Vec2)> = Vec::new();
    let clock = std::time::Instant::now();
    let mut skipped = 0.;
    for action in std::iter::once("start").chain(actions.iter().map(String::as_str)) {
        let first_frame = action.strip_prefix("first-frame=");
        let action = first_frame.unwrap_or(action);
        let locate = |text: &str| {
            labels
                .iter()
                .rev()
                .find(|(name, _)| name == text)
                .map(|(_, p)| *p)
                .ok_or_else(|| format!("没有可见控件 {text}"))
        };
        // Probe the last frame without delivering another input or advancing its timers.
        if let Some(names) = action.strip_prefix("visible=") {
            let mut previous = f32::NEG_INFINITY;
            for name in names.split('|') {
                let y = locate(name)?.y;
                if y <= previous {
                    return Err(format!("显示顺序不符 {names}").into());
                }
                previous = y;
            }
            continue;
        }
        if let Some(name) = action.strip_prefix("unique=") {
            let count = labels.iter().filter(|(label, _)| label == name).count();
            if count != 1 {
                return Err(format!("控件 {name} 出现 {count} 次").into());
            }
            continue;
        }
        if let Some(size) = action.strip_prefix("texture=") {
            let manager = ctx.tex_manager();
            let atlas = manager.read();
            let mut sizes = Vec::new();
            for &(id, drawn) in &textures {
                let [w, h] = atlas.meta(id).ok_or("missing texture")?.size;
                sizes.push(if size.contains('@') {
                    format!("{w}x{h}@{:.0}x{:.0}", drawn.x, drawn.y)
                } else {
                    format!("{w}x{h}")
                });
            }
            let actual = sizes.join(",");
            if actual != size {
                return Err(format!("预期纹理 {size}，实际 {actual}").into());
            }
            continue;
        }
        if let Some(name) = action.strip_prefix("absent=") {
            if locate(name).is_ok() {
                return Err(format!("意外显示 {name}").into());
            }
            continue;
        }
        // Observe the same outbound commands as the desktop host, without
        // launching a browser or printing private destinations in replay logs.
        if let Some(expected) = action.strip_prefix("url=") {
            let matches = if expected.is_empty() {
                links.is_empty()
            } else {
                links == [expected]
            };
            if !matches {
                return Err(format!("外链目标不符，收到 {} 个打开请求", links.len()).into());
            }
            continue;
        }
        if action == "geometry" {
            for (id, rect) in gallery.window.visible(0., f32::MAX) {
                println!(
                    "card={id} {} {} {} {}",
                    rect.left(),
                    rect.top(),
                    rect.width(),
                    rect.height()
                );
            }
            continue;
        }
        if action == "checkpoint" {
            use std::io::{self, Write};
            // Keep this frame frozen while another view uses the same single writer.
            loop {
                println!("checkpoint");
                io::stdout().flush()?;
                let mut line = String::new();
                if io::stdin().read_line(&mut line)? == 0 {
                    return Err("replay input closed".into());
                }
                if line.trim() == "continue" {
                    break;
                }
                let steps: Vec<String> = serde_json::from_str(&line)?;
                window(Snapshot::open()?, gallery.runtime.clone(), &steps, false)?;
            }
            continue;
        }
        if let Some(expected)=action.strip_prefix("located=") {
            let wanted=if expected.is_empty(){None}else{Some(std::env::current_dir()?.join(expected))};
            if manage::reveal::take_location(&mut gallery)!=wanted {return Err("原图定位目标不符".into());}
            continue;
        }
        if let Some(expected) = action.strip_prefix("copied=") {
            if copied.take().as_deref() != Some(expected) {
                return Err("clipboard output differs".into());
            }
            continue;
        }
        links.clear();
        let mut input = egui::RawInput {
            max_texture_side: Some(crate::raster::MAX_SIDE),
            screen_rect: Some(Rect::from_min_size(
                Pos2::ZERO,
                vec2(width as _, height as _),
            )),
            ..Default::default()
        };
        let key = match action {
            "start" => None,
            s if s.starts_with("wait-visible=") || s.starts_with("painted=") => None,
            "idle" => {
                skipped += 4.;
                None
            }
            _ if action.starts_with("viewport=") => {
                let (w, h) = action[9..].split_once('x').ok_or("viewport=WxH")?;
                width = w.parse()?;
                height = h.parse()?;
                if !(1..=8192).contains(&width) || !(1..=8192).contains(&height) {
                    return Err("invalid viewport".into());
                }
                if render {
                    pixels.resize(width * height * 4, 0)
                }
                input.screen_rect = Some(Rect::from_min_size(
                    Pos2::ZERO,
                    vec2(width as _, height as _),
                ));
                None
            }
            _ if action.starts_with("hover-label=") => {
                input.events.push(egui::Event::PointerMoved(locate(&action[12..])?));
                None
            }
            _ if action.starts_with("advance-ms=") => {
                skipped += f64::from(action[11..].parse::<u32>()?) / 1000.;
                None
            }
            _ if action.starts_with("hover=") => {
                let (x, y) = action[6..].split_once(',').ok_or("hover=x,y")?;
                input.events.push(egui::Event::PointerMoved(egui::pos2(
                    x.parse()?,
                    y.parse()?,
                )));
                None
            }
            _ if action.starts_with("scroll=") => {
                input.events.push(egui::Event::MouseWheel {
                    unit: egui::MouseWheelUnit::Point,
                    delta: vec2(0., action[7..].parse()?),
                    modifiers: Default::default(),
                });
                None
            }
            "ime-start" | "ime-end" => {
                let event = if action == "ime-start" {
                    egui::ImeEvent::Enabled
                } else {
                    egui::ImeEvent::Disabled
                };
                input.events.push(egui::Event::Ime(event));
                None
            }
            _ if action.starts_with("preedit=") => {
                input.events.push(egui::Event::Ime(egui::ImeEvent::Preedit(
                    action[8..].to_owned(),
                )));
                None
            }
            _ if action.starts_with("commit=") => {
                input.events.push(egui::Event::Ime(egui::ImeEvent::Commit(
                    action[7..].to_owned(),
                )));
                None
            }
            "refresh+open" | "open" => Some(Key::Enter),
            "hold-down" => Some(Key::ArrowDown),
            "back" => Some(Key::Escape),
            "next" => Some(Key::PageDown),
            "previous" => Some(Key::PageUp),
            "theme" => Some(Key::T),
            "layout" => Some(Key::L),
            "settings" => Some(Key::S),
            "artists" => Some(Key::A),
            "downloads" => Some(Key::D),
            "crawl" => Some(Key::C),
            "refresh" => Some(Key::F5),
            "fullscreen" => Some(Key::F11),
            "up" => Some(Key::ArrowUp),
            "down" => Some(Key::ArrowDown),
            "left" => Some(Key::ArrowLeft),
            "right" => Some(Key::ArrowRight),
            "select-all" => {
                input.modifiers = egui::Modifiers::CTRL | egui::Modifiers::COMMAND;
                Some(Key::A)
            }
            "toggle" => {
                if let Some(&(id, _, value)) = gallery.data.artists.first() {
                    gallery.select(vec![(id, !value)], None)?;
                }
                None
            }
            _ if action.starts_with("paste=") => {
                input
                    .events
                    .push(egui::Event::Paste(action[6..].to_string()));
                None
            }
            _ if action.starts_with("press-label=") || action.starts_with("release-label=") => {
                let (kind,label)=action.split_once('=').unwrap();
                let pos=locate(label)?;
                input.events.push(egui::Event::PointerMoved(pos));
                input.events.push(egui::Event::PointerButton {
                    pos,button:egui::PointerButton::Primary,pressed:kind=="press-label",
                    modifiers:input.modifiers,
                });
                None
            }
            _ if action.starts_with("click=")
                || action.starts_with("shift-click=")
                || action.starts_with("right-click=")
                || action.starts_with("right-label=")
                || action.starts_with("label=") =>
            {
                let pos = if let Some(text) = action.strip_prefix("label=").or_else(||action.strip_prefix("right-label=")) {
                    locate(text)?
                } else {
                    let click = if let Some(click) = action.strip_prefix("shift-") {
                        input.modifiers = egui::Modifiers::SHIFT;
                        click
                    } else {
                        action.strip_prefix("right-").unwrap_or(action)
                    };
                    let (x, y) = click[6..].split_once(',').ok_or("click=x,y")?;
                    let y = match y.strip_prefix('@') {
                        Some(row) => locate(row)?.y,
                        None => y.parse()?,
                    };
                    egui::pos2(x.parse()?, y)
                };
                input.events.push(egui::Event::PointerMoved(pos));
                for pressed in [true, false] {
                    input.events.push(egui::Event::PointerButton {
                        pos,
                        button: if action.starts_with("right-") {
                            egui::PointerButton::Secondary
                        } else {
                            egui::PointerButton::Primary
                        },
                        pressed,
                        modifiers: input.modifiers,
                    });
                }
                None
            }
            _ => return Err("unknown action".into()),
        };
        let refresh = (action == "refresh+open").then_some(Key::F5);
        for key in refresh.into_iter().chain(key) {
            for pressed in [true, false] {
                if !pressed && action == "hold-down" {
                    break;
                }
                input.events.push(egui::Event::Key {
                    key,
                    physical_key: None,
                    pressed,
                    repeat: false,
                    modifiers: input.modifiers,
                });
            }
        }
        let clicked = input.events.iter().any(|event| {
            matches!(event, egui::Event::PointerButton { pressed: false, .. })
        });
        let start = std::time::Instant::now();
        let mut settled = false;
        loop {
            // A detail receipt can land at the end of paint, after the bottom
            // panel was laid out. Only count frames painted with that detail.
            let before = gallery.actions.detail.as_ref().map(|d| d.id);
            let _ = repaint.try_recv();
            let mut result = Ok(());
            // Worker receipts can drive many paints per millisecond. Advancing
            // by the default 1/60 s per paint would accelerate periodic jobs.
            input.time = Some(clock.elapsed().as_secs_f64() + skipped);
            let output = ctx.run(input.take(), |ctx| result = gallery.paint(ctx, None));
            result?;
            for command in &output.platform_output.commands {
                if let egui::OutputCommand::OpenUrl(link) = command {
                    links.push(link.url.clone());
                } else if let egui::OutputCommand::CopyText(text) = command {
                    copied = Some(text.clone());
                }
            }
            if render {
                surface.paint(&ctx, output.clone(), &mut pixels, width, height)?
            }
            // A click can start a disclosure animation. Follow immediate paints
            // for its duration, without waiting for periodic jobs or spinners.
            let animating = clicked
                && output.viewport_output[&egui::ViewportId::ROOT].repaint_delay.is_zero()
                && start.elapsed().as_secs_f32() < ctx.style().animation_time;
            if first_frame.is_some() || action.starts_with("painted=")
                || gallery.ready()
                    && gallery.management.ready()
                    && before == gallery.actions.detail.as_ref().map(|d| d.id)
                    && !animating
                    // ScrollArea consumes the frame delta. The input timestamp
                    // still records each smoothed step before widgets run.
                    && ctx.input(|i| i.time_since_last_scroll() > 0.)
            {
                if !settled && first_frame.is_none() {
                    settled = true;
                    continue;
                }
                labels.clear();
                for item in &output.shapes {
                    collect(&item.shape, item.clip_rect, &mut labels);
                }
                if let Some(name) = action.strip_prefix("wait-visible=").or_else(|| action.strip_prefix("painted="))
                    && !labels.iter().any(|(label,_)| label == name)
                {
                    if start.elapsed().as_secs() > 4 {
                        return Err(format!("等待可见控件超时 {name}").into());
                    }
                    std::thread::sleep(std::time::Duration::from_millis(10));
                    continue;
                }
                textures.clear();
                let meshes = ctx.tessellate(output.shapes, output.pixels_per_point);
                for item in meshes {
                    if let egui::epaint::Primitive::Mesh(mesh) = item.primitive
                        && mesh.texture_id != egui::TextureId::default()
                        && !mesh.indices.is_empty()
                    {
                        textures.push((mesh.texture_id, mesh.calc_bounds().size()));
                    }
                }
                if first_frame.is_some() {
                    println!("first {}", gallery.description());
                    break;
                }
                if gallery.painted > 0 && textures.is_empty() {
                    return Err("missing textured mesh".into());
                }
                println!(
                    "peak={} uploads={} offset={} {}",
                    gallery.cache.peak,
                    gallery.cache.uploads,
                    gallery.offset,
                    gallery.description()
                );
                break;
            }
            // Opening a nested panel can start an async load on the next paint.
            // Its first ready frame must settle again before we sample controls.
            settled = false;
            if start.elapsed().as_secs() > 4 {
                return Err("decode timeout".into());
            }
            // Timers and management jobs can advance without a notification.
            let _ = repaint.recv_timeout(std::time::Duration::from_millis(1));
        }
    }
    if render {
        for pixel in pixels.chunks_exact_mut(4) {
            pixel.swap(0, 2);
            pixel[3] = 255
        }
        let mut file = std::fs::File::create_new("view.png")?;
        image::write_buffer_with_format(
            &mut file,
            &pixels,
            width as _,
            height as _,
            image::ExtendedColorType::Rgba8,
            image::ImageFormat::Png,
        )?;
    }
    gallery.finish()
}
