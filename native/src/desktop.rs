use crate::{Result, gallery::Gallery, sample::Snapshot};
use eframe::{egui, egui_wgpu};
use std::{
    thread,
    time::{Duration, Instant},
};

// @state-holder The gallery owns the navigation state. This clock starts only
// after the first textured surface, and terminates with the event loop.
pub struct Desktop {
    catalog: Option<thread::JoinHandle<Result<(Snapshot, crate::runtime::Runtime)>>>,
    gallery: Option<Gallery>,
    start: Instant,
    visible: Option<Instant>,
    timings: Vec<u64>,
    pub finished: bool,
    pub rolling: bool,
    mode: String,
}

impl Desktop {
    pub fn finish(&mut self) -> Result<()> {
        if let Some(g) = self.gallery.take() {
            g.finish()?
        }
        if let Some(h) = self.catalog.take() {
            h.join().map_err(|_| "startup failed")??.1.finish()?
        }
        Ok(())
    }
    pub fn new(mode: String, start: Instant, args: Vec<String>) -> Self {
        Self {
            catalog: Some(thread::spawn(move || crate::runtime::Runtime::open(args))),
            gallery: None,
            start,
            visible: None,
            timings: vec![],
            finished: false,
            rolling: false,
            mode,
        }
    }

    pub fn update(&mut self, ctx: &egui::Context) -> Result<()> {
        if let Some(handle) = &self.catalog {
            if !handle.is_finished() {
                ctx.request_repaint();
                return Ok(());
            }
            let data = self
                .catalog
                .take()
                .unwrap()
                .join()
                .map_err(|_| "catalog failed")??;
            self.gallery = Some(Gallery::new(ctx, data));
            println!("catalog_us={}", self.start.elapsed().as_micros());
        }
        let gallery = self.gallery.as_mut().unwrap();
        if self.mode == "browse" {
            return gallery.paint(ctx, None);
        }
        let mut position = None;
        if let Some(start) = self.visible {
            let elapsed = start.elapsed().as_secs_f32();
            let (idle, rolling) = match self.mode.as_str() {
                "flash" => (0.3, 0.),
                "quick" => (2., 10.),
                "long" => (360., 60.),
                _ => (75., 60.),
            };
            if elapsed >= idle * 2. + rolling {
                self.finished = true;
                println!(
                    "uploads={} peak_bytes={} scroll_frames={}",
                    gallery.cache.uploads,
                    gallery.cache.peak,
                    self.timings.len()
                );
                for t in &self.timings {
                    println!("frame_us={t}")
                }
                return Ok(());
            }
            if elapsed >= idle && elapsed < idle + rolling {
                let t = elapsed - idle;
                position = Some(1. - ((t / 1.5) % 2. - 1.).abs());
                self.timings.push(start.elapsed().as_micros() as _);
            } else {
                let next = if elapsed < idle {
                    idle
                } else {
                    idle * 2. + rolling
                };
                ctx.request_repaint_after(Duration::from_secs_f32(next - elapsed));
            }
        }
        self.rolling = position.is_some();
        gallery.paint(ctx, position)?;
        if self.rolling {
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
                return Err("presentation timeout".into());
            }
            ctx.request_repaint();
        }
        Ok(())
    }

    pub fn presented(&mut self, pixels: &[u8]) -> Result<()> {
        if self.mode != "browse"
            && self.visible.is_none()
            && let Some(g) = &self.gallery
            && g.ready()
        {
            let blue = pixels
                .chunks_exact(4)
                .filter(|p| p[0].saturating_sub(p[2]) > 40)
                .count();
            if blue < 10000 {
                return Err("no cover pixels".into());
            }
            self.visible = Some(Instant::now());
            println!(
                "dib_us={} visible={} cover_pixels={blue} {}",
                self.start.elapsed().as_micros(),
                g.visible,
                g.description()
            );
        }
        Ok(())
    }
}

pub fn accounts(automatic: bool) -> Result<()> {
    let mut setup = egui_wgpu::WgpuSetupCreateNew::default();
    setup.instance_descriptor.backends = wgpu::Backends::DX12;
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default().with_inner_size([1160., 720.]),
        wgpu_options: egui_wgpu::WgpuConfiguration {
            wgpu_setup: egui_wgpu::WgpuSetup::CreateNew(setup),
            ..Default::default()
        },
        ..Default::default()
    };
    eframe::run_native(
        "R275 Native Lab",
        options,
        Box::new(move |_| Ok(Box::new(crate::windows::Rehearsal::new(automatic)))),
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}
