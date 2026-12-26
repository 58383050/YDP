use crate::{Result, gallery::Gallery, sample::Snapshot};
use eframe::{egui, egui_wgpu};
use std::time::{Duration, Instant};

// @state-holder The event loop owns a single view and capture timeline until close.
struct Desktop {
    gallery: Gallery,
    start: Instant,
    capture: bool,
    visible: Option<Instant>,
    timings: Vec<u64>,
    finished: bool,
    mode: String,
}

impl eframe::App for Desktop {
    fn update(&mut self, ctx: &egui::Context, _: &mut eframe::Frame) {
        let now = Instant::now();
        if self.finished {
            return;
        }
        if self.mode == "browse" {
            if let Err(e) = self.gallery.paint(ctx, None) {
                eprintln!("{e}");
                ctx.send_viewport_cmd(egui::ViewportCommand::Close)
            }
            return;
        }
        let shot = ctx.input(|i| {
            i.events.iter().find_map(|e| match e {
                egui::Event::Screenshot { image, .. } => Some(image.clone()),
                _ => None,
            })
        });
        if let Some(image) = shot {
            let color = image
                .pixels
                .iter()
                .filter(|c| c.b().saturating_sub(c.r()) > 40)
                .count();
            assert!(color > 10000, "cover readback failed");
            println!(
                "gpu_readback_us={} size={:?} cover_pixels={color}",
                self.start.elapsed().as_micros(),
                image.size
            );
            self.visible = Some(Instant::now());
        }
        let mut position = None;
        if let Some(start) = self.visible {
            let elapsed = start.elapsed().as_secs_f32();
            let (idle, rolling) = match self.mode.as_str() {
                "flash" => (0.3, 0.),
                "long" => (360., 60.),
                _ => (75., 60.),
            };
            if elapsed >= idle * 2. + rolling {
                self.finished = true;
                let c = &self.gallery.cache;
                println!(
                    "uploads={} peak_bytes={} scroll_frames={}",
                    c.uploads,
                    c.peak,
                    self.timings.len()
                );
                for t in &self.timings {
                    println!("frame_us={t}")
                }
                ctx.send_viewport_cmd(egui::ViewportCommand::Close);
                return;
            }
            if elapsed >= idle && elapsed < idle + rolling {
                let t = elapsed - idle;
                position = Some(1. - ((t / 1.5) % 2. - 1.).abs());
                self.timings
                    .push(now.duration_since(start).as_micros() as u64);
                ctx.request_repaint();
            } else {
                let next = if elapsed < idle {
                    idle
                } else {
                    idle * 2. + rolling
                };
                ctx.request_repaint_after(Duration::from_secs_f32(next - elapsed));
            }
        }
        self.gallery.paint(ctx, position).expect("isolated sample");
        if position.is_some() {
            // A visible sequence number in an eight-point square for external sampling.
            let n = self.timings.len();
            let code = egui::Color32::from_rgb(
                16 + ((n & 15) as u8) * 14,
                16 + (((n >> 4) & 15) as u8) * 14,
                187,
            );
            ctx.debug_painter().rect_filled(
                egui::Rect::from_min_size(egui::Pos2::ZERO, egui::Vec2::splat(8.)),
                0.,
                code,
            );
        }
        if self.visible.is_none() {
            if self.start.elapsed().as_secs() > 12 {
                panic!("readback timeout")
            }
            if self.gallery.ready() && !self.capture {
                println!(
                    "layout_us={} visible={} {}",
                    self.start.elapsed().as_micros(),
                    self.gallery.visible,
                    self.gallery.description()
                );
                self.capture = true;
                ctx.send_viewport_cmd(egui::ViewportCommand::Screenshot(Default::default()));
            }
            ctx.request_repaint();
        }
    }
}

pub fn launch(mode: String, start: Instant) -> Result<()> {
    let auth = mode == "auth-sweep" || mode == "accounts";
    let catalog = (!auth).then(|| std::thread::spawn(Snapshot::open));
    let mut setup = egui_wgpu::WgpuSetupCreateNew::default();
    setup.instance_descriptor.backends = wgpu::Backends::DX12;
    let descriptor = setup.device_descriptor;
    setup.device_descriptor = std::sync::Arc::new(move |adapter| wgpu::DeviceDescriptor {
        memory_hints: wgpu::MemoryHints::MemoryUsage,
        ..descriptor(adapter)
    });
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default().with_inner_size([1160., 720.]),
        renderer: eframe::Renderer::Wgpu,
        wgpu_options: egui_wgpu::WgpuConfiguration {
            wgpu_setup: egui_wgpu::WgpuSetup::CreateNew(setup),
            present_mode: wgpu::PresentMode::Fifo,
            ..Default::default()
        },
        vsync: true,
        persist_window: false,
        ..Default::default()
    };
    eframe::run_native(
        "R275 Native Lab",
        options,
        Box::new(move |cc| {
            let info = cc.wgpu_render_state.as_ref().unwrap().adapter.get_info();
            println!(
                "device_us={} backend={:?} adapter={}",
                start.elapsed().as_micros(),
                info.backend,
                info.name
            );
            let Some(catalog) = catalog else {
                return Ok(Box::new(crate::windows::Rehearsal::new(
                    mode == "auth-sweep",
                )));
            };
            let gallery = Gallery::new(&cc.egui_ctx, catalog.join().unwrap()?);
            Ok(Box::new(Desktop {
                gallery,
                start,
                capture: false,
                visible: None,
                timings: vec![],
                finished: false,
                mode,
            }))
        }),
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}
