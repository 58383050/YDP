use super::*;
pub fn replay(
    data: (Snapshot, crate::runtime::Runtime),
    actions: &[String],
    render: bool,
) -> Result<()> {
    let ctx = egui::Context::default();
    crate::theme::fonts(&ctx)?;
    let (mut width, mut height) = (1200, 800);
    let mut pixels = if render {
        vec![0; 1200 * 800 * 4]
    } else {
        vec![]
    };
    let mut surface = crate::raster::Raster::default();
    let mut gallery = Gallery::new(&ctx, data)?;
    ctx.style_mut(|style| style.animation_time = 0.0);
    for action in std::iter::once("start").chain(actions.iter().map(String::as_str)) {
        let mut input = egui::RawInput {
            screen_rect: Some(Rect::from_min_size(
                Pos2::ZERO,
                vec2(width as _, height as _),
            )),
            ..Default::default()
        };
        let key = match action {
            "start" => None,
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
            "open" => Some(Key::Enter),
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
            "toggle" => Some(Key::Space),
            _ if action.starts_with("paste=") => {
                input
                    .events
                    .push(egui::Event::Paste(action[6..].to_string()));
                None
            }
            _ if action.starts_with("click=") => {
                let (x, y) = action[6..].split_once(',').ok_or("click=x,y")?;
                let pos = egui::pos2(x.parse()?, y.parse()?);
                input.events.push(egui::Event::PointerMoved(pos));
                for pressed in [true, false] {
                    input.events.push(egui::Event::PointerButton {
                        pos,
                        button: egui::PointerButton::Primary,
                        pressed,
                        modifiers: Default::default(),
                    });
                }
                None
            }
            _ => return Err("unknown action".into()),
        };
        if let Some(key) = key {
            for pressed in [true, false] {
                input.events.push(egui::Event::Key {
                    key,
                    physical_key: None,
                    pressed,
                    repeat: false,
                    modifiers: Default::default(),
                });
            }
        }
        let start = std::time::Instant::now();
        let mut settled = false;
        loop {
            let mut result = Ok(());
            let output = ctx.run(input.take(), |ctx| result = gallery.paint(ctx, None));
            result?;
            if render {
                surface.paint(&ctx, output.clone(), &mut pixels, width, height)?
            }
            if gallery.ready()
                && gallery.management.ready()
                && ctx.input(|i| i.smooth_scroll_delta.y == 0.)
            {
                if !settled {
                    settled = true;
                    continue;
                }
                let meshes = ctx.tessellate(output.shapes, output.pixels_per_point);
                let textured = meshes.iter().any(|p| match &p.primitive {
                    egui::epaint::Primitive::Mesh(m) => {
                        m.texture_id != egui::TextureId::default() && !m.indices.is_empty()
                    }
                    _ => false,
                });
                if gallery.painted > 0 && !textured {
                    return Err("missing textured mesh".into());
                }
                println!(
                    "peak={} uploads={} {}",
                    gallery.cache.peak,
                    gallery.cache.uploads,
                    gallery.description()
                );
                break;
            }
            if start.elapsed().as_secs() > 4 {
                return Err("decode timeout".into());
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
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
